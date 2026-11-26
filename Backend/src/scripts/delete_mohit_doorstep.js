const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function deleteTenant() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nebula_hub';
  console.log('Connecting to MongoDB...');
  await mongoose.connect(uri);
  console.log('Connected to MongoDB.');

  const db = mongoose.connection.db;

  // Find the organization
  const orgCollection = db.collection('organizations');
  const org = await orgCollection.findOne({ name: { $regex: /Mohit Doorstep/i } });

  if (!org) {
    console.log('No organization found matching "Mohit Doorstep".');
    await mongoose.disconnect();
    return;
  }

  console.log(`Found organization: "${org.name}" (ID: ${org._id})`);
  const orgId = org._id;

  // List all collections in DB
  const collections = await db.listCollections().toArray();
  const summary = {};

  for (const collInfo of collections) {
    const collName = collInfo.name;
    const coll = db.collection(collName);

    try {
      // Delete documents with matching organizationId (both ObjectId and string representations)
      const res = await coll.deleteMany({
        $or: [
          { organizationId: orgId },
          { organizationId: orgId.toString() },
        ],
      });

      if (res.deletedCount > 0) {
        summary[collName] = res.deletedCount;
      }
    } catch (err) {
      console.warn(`Error deleting from ${collName}:`, err.message);
    }
  }

  // Delete the organization document itself
  const orgDelRes = await orgCollection.deleteOne({ _id: orgId });
  summary['organizations'] = orgDelRes.deletedCount;

  console.log('\n--- Deletion Summary ---');
  for (const [coll, count] of Object.entries(summary)) {
    console.log(`- ${coll}: ${count} document(s) deleted`);
  }

  // Verification
  const verifyOrg = await orgCollection.findOne({ _id: orgId });
  console.log('\nVerification:', verifyOrg ? 'FAILED: Org still exists' : 'SUCCESS: Organization completely removed.');

  await mongoose.disconnect();
  console.log('Done.');
}

deleteTenant().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
