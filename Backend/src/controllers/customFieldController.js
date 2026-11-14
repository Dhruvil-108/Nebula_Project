const mongoose = require('mongoose');
const CustomFieldDef = require('../models/CustomFieldDef');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

const getCustomFields = async (req, res) => {
  try {
    const { entityType } = req.query;
    const filter = { isDeleted: false };
    if (entityType) {
      filter.entityType = entityType;
    }

    const fields = await CustomFieldDef.find(scopedFilter(req, filter))
      .sort({ entityType: 1, order: 1, createdAt: 1 })
      .lean();

    return res.json(fields);
  } catch (err) {
    console.error('[customFieldController.getCustomFields] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve custom fields.' });
  }
};

const createCustomField = async (req, res) => {
  try {
    const { entityType, name, label, type, options, required, order } = req.body;

    if (!entityType || !name || !label) {
      return res.status(400).json({ error: 'entityType, name, and label are required.' });
    }

    const cleanName = String(name).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');

    // Check unique name for this entityType within the tenant
    const existing = await CustomFieldDef.findOne({
      organizationId: req.organizationId,
      entityType,
      name: cleanName,
      isDeleted: false,
    });
    if (existing) {
      return res.status(400).json({ error: `A field with key "${cleanName}" already exists for ${entityType}.` });
    }

    const field = await CustomFieldDef.create({
      organizationId: req.organizationId,
      entityType,
      name: cleanName,
      label: String(label).trim(),
      type: type || 'text',
      options: Array.isArray(options) ? options : [],
      required: Boolean(required),
      order: Number(order) || 0,
    });

    createAuditLog(req, {
      action: 'crm_custom_field_create',
      entityId: field._id,
      entityType: 'CustomFieldDef',
      details: { entityType, name: cleanName, label },
    });

    return res.status(201).json(field);
  } catch (err) {
    console.error('[customFieldController.createCustomField] Error:', err);
    return res.status(500).json({ error: 'Failed to create custom field.' });
  }
};

const updateCustomField = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid custom field id.' });
    }

    const { label, options, required, order } = req.body;
    const updates = {};
    if (label !== undefined) updates.label = String(label).trim();
    if (options !== undefined && Array.isArray(options)) updates.options = options;
    if (required !== undefined) updates.required = Boolean(required);
    if (order !== undefined) updates.order = Number(order);

    const field = await CustomFieldDef.findOneAndUpdate(
      scopedFilter(req, { _id: id, isDeleted: false }),
      { $set: updates },
      { new: true }
    );

    if (!field) {
      return res.status(404).json({ error: 'Custom field not found.' });
    }

    return res.json(field);
  } catch (err) {
    console.error('[customFieldController.updateCustomField] Error:', err);
    return res.status(500).json({ error: 'Failed to update custom field.' });
  }
};

const deleteCustomField = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid custom field id.' });
    }

    const field = await CustomFieldDef.findOne(scopedFilter(req, { _id: id, isDeleted: false }));
    if (!field) {
      return res.status(404).json({ error: 'Custom field not found.' });
    }

    field.isDeleted = true;
    field.deletedAt = new Date();
    field.deletedBy = req.user._id;
    await field.save();

    return res.json({ message: 'Custom field deleted successfully.' });
  } catch (err) {
    console.error('[customFieldController.deleteCustomField] Error:', err);
    return res.status(500).json({ error: 'Failed to delete custom field.' });
  }
};

module.exports = {
  getCustomFields,
  createCustomField,
  updateCustomField,
  deleteCustomField,
};
