const mongoose = require('mongoose');
const { CrmWorkflow } = require('../models/CrmWorkflow');
const { CrmWorkflowRunLog } = require('../models/CrmWorkflowRunLog');
const { triggerWorkflowExecution } = require('../services/crmWorkflowService');
const { createAuditLog } = require('../utils/audit');

const scopedFilter = (req, base = {}) => ({
  organizationId: req.organizationId,
  ...base,
});

const escapeRegex = (string) => string.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');

const getWorkflows = async (req, res) => {
  try {
    const { targetEntity, isActive, search } = req.query;
    const filter = { isDeleted: false };
    if (targetEntity) filter.targetEntity = targetEntity;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.name = rx;
    }

    const workflows = await CrmWorkflow.find(scopedFilter(req, filter))
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ workflows });
  } catch (err) {
    console.error('[crmWorkflowController.getWorkflows] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch workflows.' });
  }
};

const getWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid workflow ID.' });
    }

    const workflow = await CrmWorkflow.findOne(scopedFilter(req, { _id: id, isDeleted: false }))
      .populate('actions.emailTemplateId', 'name subject')
      .populate('actions.taskAssignedTo', 'fullName email')
      .populate('actions.assignedUserId', 'fullName email')
      .lean();

    if (!workflow) return res.status(404).json({ error: 'Workflow not found.' });

    return res.json(workflow);
  } catch (err) {
    console.error('[crmWorkflowController.getWorkflow] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch workflow.' });
  }
};

const createWorkflow = async (req, res) => {
  try {
    const { name, description, targetEntity, trigger, conditions, actions, isActive } = req.body;
    if (!name || !targetEntity || !trigger || !trigger.type) {
      return res.status(400).json({ error: 'Name, targetEntity, and trigger type are required.' });
    }

    const workflow = new CrmWorkflow({
      organizationId: req.organizationId,
      name: String(name).trim(),
      description: description || '',
      targetEntity,
      trigger,
      conditions: conditions || [],
      actions: actions || [],
      isActive: isActive !== undefined ? !!isActive : true,
      createdBy: req.user._id,
    });

    await workflow.save();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'workflow_created',
      entity: 'workflow',
      entityId: workflow._id,
      metadata: { name: workflow.name, targetEntity: workflow.targetEntity },
      ip: req.ip,
    });

    return res.status(201).json({ message: 'Workflow created successfully.', workflow });
  } catch (err) {
    console.error('[crmWorkflowController.createWorkflow] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create workflow.' });
  }
};

const updateWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid workflow ID.' });
    }

    const workflow = await CrmWorkflow.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!workflow) return res.status(404).json({ error: 'Workflow not found.' });

    const allowed = ['name', 'description', 'targetEntity', 'trigger', 'conditions', 'actions', 'isActive'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) workflow[key] = req.body[key];
    }

    await workflow.save();
    return res.json({ message: 'Workflow updated successfully.', workflow });
  } catch (err) {
    console.error('[crmWorkflowController.updateWorkflow] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update workflow.' });
  }
};

const deleteWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    const workflow = await CrmWorkflow.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!workflow) return res.status(404).json({ error: 'Workflow not found.' });

    workflow.isDeleted = true;
    workflow.deletedAt = new Date();
    await workflow.save();

    return res.json({ message: 'Workflow deleted successfully.' });
  } catch (err) {
    console.error('[crmWorkflowController.deleteWorkflow] Error:', err);
    return res.status(500).json({ error: 'Failed to delete workflow.' });
  }
};

const getWorkflowRunLogs = async (req, res) => {
  try {
    const { workflowId, status, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (workflowId && mongoose.Types.ObjectId.isValid(workflowId)) filter.workflowId = workflowId;
    if (status && ['success', 'failed', 'skipped'].includes(status)) filter.status = status;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      CrmWorkflowRunLog.find(scopedFilter(req, filter))
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CrmWorkflowRunLog.countDocuments(scopedFilter(req, filter)),
    ]);

    return res.json({
      logs,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    console.error('[crmWorkflowController.getWorkflowRunLogs] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch workflow run logs.' });
  }
};

const testRunWorkflow = async (req, res) => {
  try {
    const { id } = req.params;
    const { targetId } = req.body;

    const workflow = await CrmWorkflow.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!workflow) return res.status(404).json({ error: 'Workflow not found.' });

    // Fetch entity doc
    let entityModel = null;
    switch (workflow.targetEntity) {
      case 'deal': entityModel = require('../models/Deal'); break;
      case 'lead': entityModel = require('../models/Lead'); break;
      case 'ticket': entityModel = require('../models/Ticket').Ticket; break;
      case 'quote': entityModel = require('../models/Quote').Quote; break;
      case 'company': entityModel = require('../models/Company'); break;
      case 'contact': entityModel = require('../models/Contact'); break;
      default: entityModel = require('../models/Deal');
    }

    const doc = targetId
      ? await entityModel.findOne(scopedFilter(req, { _id: targetId }))
      : await entityModel.findOne(scopedFilter(req, {})).sort({ createdAt: -1 });

    if (!doc) {
      return res.status(400).json({ error: `No test record found for target entity "${workflow.targetEntity}".` });
    }

    const executionResults = await triggerWorkflowExecution(
      req.organizationId,
      workflow.trigger.type || 'record_created',
      workflow.targetEntity,
      doc
    );

    return res.json({
      message: `Workflow test-run evaluated against ${workflow.targetEntity} (${doc._id}).`,
      executionResults,
    });
  } catch (err) {
    console.error('[crmWorkflowController.testRunWorkflow] Error:', err);
    return res.status(500).json({ error: err.message || 'Failed to test run workflow.' });
  }
};

module.exports = {
  getWorkflows,
  getWorkflow,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
  getWorkflowRunLogs,
  testRunWorkflow,
};
