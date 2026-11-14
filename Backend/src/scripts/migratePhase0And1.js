require('dotenv').config();
const mongoose = require('mongoose');
const Organization = require('../models/Organization');
const Lead = require('../models/Lead');
const Deal = require('../models/Deal');
const Pipeline = require('../models/Pipeline');
const PipelineStage = require('../models/PipelineStage');

const DEFAULT_STAGES = [
  { key: 'new', name: 'New', order: 0, probability: 10, isWon: false, isLost: false },
  { key: 'contacted', name: 'Contacted', order: 1, probability: 20, isWon: false, isLost: false },
  { key: 'qualified', name: 'Qualified', order: 2, probability: 40, isWon: false, isLost: false },
  { key: 'proposal', name: 'Proposal', order: 3, probability: 60, isWon: false, isLost: false },
  { key: 'negotiation', name: 'Negotiation', order: 4, probability: 80, isWon: false, isLost: false },
  { key: 'won', name: 'Won', order: 5, probability: 100, isWon: true, isLost: false },
  { key: 'lost', name: 'Lost', order: 6, probability: 0, isWon: false, isLost: true },
];

async function migratePhase0And1() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nebula_hub';
  let standaloneConnection = false;

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
    standaloneConnection = true;
    console.log('[migratePhase0And1] Connected to MongoDB.');
  }

  try {
    const orgs = await Organization.find({}, '_id name').lean();
    console.log(`[migratePhase0And1] Processing ${orgs.length} organizations...`);

    // 1. Migrate Leads to restricted statuses: new, contacted, qualified, converted, disqualified
    const wonToConverted = await Lead.updateMany(
      { status: 'won' },
      { $set: { status: 'converted' } }
    );
    const lostToDisqualified = await Lead.updateMany(
      { status: 'lost' },
      { $set: { status: 'disqualified' } }
    );
    const midToQualified = await Lead.updateMany(
      { status: { $in: ['proposal', 'negotiation'] } },
      { $set: { status: 'qualified' } }
    );
    console.log(
      `[migratePhase0And1] Lead statuses migrated: won->converted: ${wonToConverted.modifiedCount}, lost->disqualified: ${lostToDisqualified.modifiedCount}, proposal/neg->qualified: ${midToQualified.modifiedCount}`
    );

    // 2. Seed Default Pipeline & Stages per Organization
    for (const org of orgs) {
      let pipeline = await Pipeline.findOne({
        organizationId: org._id,
        isDefault: true,
        isDeleted: false,
      });

      if (!pipeline) {
        pipeline = await Pipeline.create({
          organizationId: org._id,
          name: 'Standard Sales Pipeline',
          isDefault: true,
          description: 'Primary default sales pipeline',
        });
        console.log(`[migratePhase0And1] Created default pipeline for org "${org.name || org._id}"`);
      }

      for (const stg of DEFAULT_STAGES) {
        const existingStage = await PipelineStage.findOne({
          organizationId: org._id,
          pipelineId: pipeline._id,
          key: stg.key,
          isDeleted: false,
        });

        if (!existingStage) {
          await PipelineStage.create({
            organizationId: org._id,
            pipelineId: pipeline._id,
            name: stg.name,
            key: stg.key,
            order: stg.order,
            probability: stg.probability,
            isWon: stg.isWon,
            isLost: stg.isLost,
          });
        }
      }

      // Link any deals missing pipelineId to this default pipeline
      await Deal.updateMany(
        { organizationId: org._id, pipelineId: null },
        { $set: { pipelineId: pipeline._id } }
      );
    }

    console.log('[migratePhase0And1] Seeding and migration completed successfully.');
  } catch (err) {
    console.error('[migratePhase0And1] Migration error:', err);
    throw err;
  } finally {
    if (standaloneConnection) {
      await mongoose.disconnect();
      console.log('[migratePhase0And1] Disconnected from MongoDB.');
    }
  }
}

if (require.main === module) {
  migratePhase0And1()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { migratePhase0And1 };
