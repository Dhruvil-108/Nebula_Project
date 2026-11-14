const mongoose = require('mongoose');
const Pipeline = require('../models/Pipeline');
const PipelineStage = require('../models/PipelineStage');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const getPipelines = async (req, res) => {
  try {
    const pipelines = await Pipeline.find(scopedFilter(req, { isDeleted: false }))
      .sort({ isDefault: -1, createdAt: 1 })
      .lean();

    const pipelineIds = pipelines.map((p) => p._id);
    const stages = await PipelineStage.find({
      organizationId: req.organizationId,
      pipelineId: { $in: pipelineIds },
      isDeleted: false,
    })
      .sort({ order: 1 })
      .lean();

    const stagesByPipeline = {};
    for (const stage of stages) {
      const pid = stage.pipelineId.toString();
      stagesByPipeline[pid] = stagesByPipeline[pid] || [];
      stagesByPipeline[pid].push(stage);
    }

    const result = pipelines.map((p) => ({
      ...p,
      stages: stagesByPipeline[p._id.toString()] || [],
    }));

    return res.json(result);
  } catch (err) {
    console.error('[pipelineController.getPipelines] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve pipelines.' });
  }
};

const createPipeline = async (req, res) => {
  try {
    const { name, description, isDefault, stages } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Pipeline name is required.' });
    }

    // If making default, unset other defaults
    if (isDefault) {
      await Pipeline.updateMany(
        scopedFilter(req, { isDeleted: false }),
        { $set: { isDefault: false } }
      );
    }

    const pipeline = await Pipeline.create({
      organizationId: req.organizationId,
      name: String(name).trim(),
      description: description ? String(description).trim() : '',
      isDefault: Boolean(isDefault),
    });

    // Create stages
    const defaultStages = [
      { key: 'new', name: 'New', order: 0, probability: 10, isWon: false, isLost: false },
      { key: 'contacted', name: 'Contacted', order: 1, probability: 20, isWon: false, isLost: false },
      { key: 'qualified', name: 'Qualified', order: 2, probability: 40, isWon: false, isLost: false },
      { key: 'proposal', name: 'Proposal', order: 3, probability: 60, isWon: false, isLost: false },
      { key: 'negotiation', name: 'Negotiation', order: 4, probability: 80, isWon: false, isLost: false },
      { key: 'won', name: 'Won', order: 5, probability: 100, isWon: true, isLost: false },
      { key: 'lost', name: 'Lost', order: 6, probability: 0, isWon: false, isLost: true },
    ];

    const inputStages = Array.isArray(stages) && stages.length > 0 ? stages : defaultStages;
    const stageDocs = inputStages.map((stg, idx) => ({
      organizationId: req.organizationId,
      pipelineId: pipeline._id,
      name: stg.name || `Stage ${idx + 1}`,
      key: (stg.key || stg.name || `stage_${idx}`).toLowerCase().replace(/\s+/g, '_'),
      order: idx,
      probability: Math.min(100, Math.max(0, Number(stg.probability) || 0)),
      isWon: Boolean(stg.isWon),
      isLost: Boolean(stg.isLost),
    }));

    const createdStages = await PipelineStage.insertMany(stageDocs);

    createAuditLog(req, {
      action: 'crm_pipeline_create',
      entityId: pipeline._id,
      entityType: 'Pipeline',
      details: { name: pipeline.name, stageCount: createdStages.length },
    });

    return res.status(201).json({
      ...pipeline.toObject(),
      stages: createdStages,
    });
  } catch (err) {
    console.error('[pipelineController.createPipeline] Error:', err);
    return res.status(500).json({ error: 'Failed to create pipeline.' });
  }
};

const updatePipeline = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid pipeline id.' });
    }

    const { name, description, isDefault, stages } = req.body;
    const pipeline = await Pipeline.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!pipeline) {
      return res.status(404).json({ error: 'Pipeline not found.' });
    }

    if (name) pipeline.name = String(name).trim();
    if (description !== undefined) pipeline.description = String(description).trim();

    if (isDefault) {
      await Pipeline.updateMany(
        scopedFilter(req, { isDeleted: false }),
        { $set: { isDefault: false } }
      );
      pipeline.isDefault = true;
    }
    await pipeline.save();

    // Update or sync stages if provided
    if (Array.isArray(stages)) {
      for (let i = 0; i < stages.length; i++) {
        const s = stages[i];
        if (s._id && mongoose.Types.ObjectId.isValid(s._id)) {
          await PipelineStage.findOneAndUpdate(
            { _id: s._id, pipelineId: pipeline._id, organizationId: req.organizationId },
            {
              $set: {
                name: s.name,
                order: i,
                probability: Math.min(100, Math.max(0, Number(s.probability) || 0)),
                isWon: Boolean(s.isWon),
                isLost: Boolean(s.isLost),
              },
            }
          );
        } else {
          await PipelineStage.create({
            organizationId: req.organizationId,
            pipelineId: pipeline._id,
            name: s.name || `Stage ${i + 1}`,
            key: (s.key || s.name || `stage_${i}`).toLowerCase().replace(/\s+/g, '_'),
            order: i,
            probability: Math.min(100, Math.max(0, Number(s.probability) || 0)),
            isWon: Boolean(s.isWon),
            isLost: Boolean(s.isLost),
          });
        }
      }
    }

    const updatedStages = await PipelineStage.find({
      organizationId: req.organizationId,
      pipelineId: pipeline._id,
      isDeleted: false,
    }).sort({ order: 1 });

    return res.json({
      ...pipeline.toObject(),
      stages: updatedStages,
    });
  } catch (err) {
    console.error('[pipelineController.updatePipeline] Error:', err);
    return res.status(500).json({ error: 'Failed to update pipeline.' });
  }
};

const deletePipeline = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid pipeline id.' });
    }

    const pipeline = await Pipeline.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!pipeline) {
      return res.status(404).json({ error: 'Pipeline not found.' });
    }
    if (pipeline.isDefault) {
      return res.status(400).json({ error: 'Default sales pipeline cannot be deleted.' });
    }

    pipeline.isDeleted = true;
    pipeline.deletedAt = new Date();
    pipeline.deletedBy = req.user._id;
    await pipeline.save();

    await PipelineStage.updateMany(
      { organizationId: req.organizationId, pipelineId: pipeline._id },
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id } }
    );

    return res.json({ message: 'Pipeline deleted successfully.' });
  } catch (err) {
    console.error('[pipelineController.deletePipeline] Error:', err);
    return res.status(500).json({ error: 'Failed to delete pipeline.' });
  }
};

module.exports = {
  getPipelines,
  createPipeline,
  updatePipeline,
  deletePipeline,
};
