const CrmSettings = require('../models/CrmSettings');
const { scopedFilter } = require('../middleware/tenant');
const { createAuditLog } = require('../utils/audit');

/**
 * GET /api/v1/crm/settings — Retrieve tenant CRM settings
 */
const getCrmSettings = async (req, res) => {
  try {
    let settings = await CrmSettings.findOne({ organizationId: req.organizationId }).lean();
    if (!settings) {
      settings = await CrmSettings.create({
        organizationId: req.organizationId,
      });
    }
    return res.json(settings);
  } catch (err) {
    console.error('[crmSettingsController.getCrmSettings] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve CRM settings.' });
  }
};

/**
 * PATCH /api/v1/crm/settings — Update tenant CRM settings
 */
const updateCrmSettings = async (req, res) => {
  try {
    const allowed = [
      'currency',
      'quoteDiscountApprovalThreshold',
      'defaultPaymentTermsDays',
      'dealLossReasons',
      'aiEnabled',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const settings = await CrmSettings.findOneAndUpdate(
      { organizationId: req.organizationId },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    createAuditLog({
      organizationId: req.organizationId,
      actor: req.user._id,
      action: 'crm_settings_updated',
      entity: 'crm_settings',
      entityId: settings._id,
      metadata: updates,
      ip: req.ip,
    });

    return res.json({ message: 'CRM settings updated successfully.', settings });
  } catch (err) {
    console.error('[crmSettingsController.updateCrmSettings] Error:', err);
    return res.status(500).json({ error: 'Failed to update CRM settings.' });
  }
};

module.exports = {
  getCrmSettings,
  updateCrmSettings,
};
