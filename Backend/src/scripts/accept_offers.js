require('dotenv').config({ path: 'Backend/.env' });
const mongoose = require('mongoose');

async function updateOffers() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const orgId = new mongoose.Types.ObjectId('6a93d26c288d67183bc1dbb1');

  const offers = await db.collection('joboffers').find({ organizationId: orgId }).toArray();
  if (offers.length >= 2) {
    await db.collection('joboffers').updateOne(
      { _id: offers[0]._id },
      { $set: { status: 'accepted' } }
    );
    await db.collection('joboffers').updateOne(
      { _id: offers[1]._id },
      { $set: { status: 'accepted' } }
    );

    // Also update one candidate to 'hired'
    const candidates = await db.collection('candidates').find({ organizationId: orgId }).toArray();
    if (candidates.length >= 2) {
      const now = new Date();
      const hiredDate = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);
      const applyDate = new Date(now.getTime() - 22 * 24 * 60 * 60 * 1000);

      await db.collection('candidates').updateOne(
        { _id: candidates[0]._id },
        { 
          $set: { 
            stage: 'hired', 
            hiredAt: hiredDate,
            createdAt: applyDate,
          } 
        }
      );
      await db.collection('candidates').updateOne(
        { _id: candidates[1]._id },
        { 
          $set: { 
            stage: 'hired', 
            hiredAt: hiredDate,
            createdAt: applyDate,
          } 
        }
      );
    }
  }

  console.log('✅ Updated accepted offers and hired candidates');
  await mongoose.disconnect();
}

updateOffers().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
