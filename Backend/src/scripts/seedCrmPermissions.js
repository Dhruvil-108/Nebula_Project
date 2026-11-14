require('dotenv').config();
const mongoose = require('mongoose');
const { Permission, VALID_ROLES } = require('../models/Permission');
const Organization = require('../models/Organization');

/**
 * Idempotent seed/migration script for CRM permissions.
 * Ensures every organization has the updated permission actions for the CRM module:
 * - admin: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings']
 * - manager: ['view', 'create', 'edit', 'approve', 'export', 'manage_settings']
 * - sales: ['view', 'create', 'edit', 'export']
 */
async function seedCrmPermissions() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nebula_hub';
  let standaloneConnection = false;

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
    standaloneConnection = true;
    console.log('[seedCrmPermissions] Connected to MongoDB.');
  }

  try {
    const orgs = await Organization.find({}, '_id name').lean();
    console.log(`[seedCrmPermissions] Found ${orgs.length} organizations.`);

    const roleActionsMap = {
      admin: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'],
      manager: ['view', 'create', 'edit', 'approve', 'export', 'manage_settings'],
      sales: ['view', 'create', 'edit', 'export'],
    };

    let updatedCount = 0;

    for (const org of orgs) {
      for (const [role, actions] of Object.entries(roleActionsMap)) {
        const existing = await Permission.findOne({
          organizationId: org._id,
          role,
          module: 'crm',
        });

        if (existing) {
          // Merge actions union
          const mergedActions = Array.from(new Set([...(existing.actions || []), ...actions]));
          existing.actions = mergedActions;
          existing.enabled = true;
          await existing.save();
          updatedCount++;
        } else {
          await Permission.create({
            organizationId: org._id,
            role,
            module: 'crm',
            enabled: true,
            actions,
          });
          updatedCount++;
        }
      }
    }

    console.log(`[seedCrmPermissions] Successfully synchronized ${updatedCount} CRM permission records.`);
  } catch (err) {
    console.error('[seedCrmPermissions] Migration error:', err.message);
    throw err;
  } finally {
    if (standaloneConnection) {
      await mongoose.disconnect();
      console.log('[seedCrmPermissions] Disconnected from MongoDB.');
    }
  }
}

if (require.main === module) {
  seedCrmPermissions()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedCrmPermissions };
