require('dotenv').config({ path: 'Backend/.env' });
const mongoose = require('mongoose');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  const orgId = new mongoose.Types.ObjectId('6a93d26c288d67183bc1dbb1');

  // Check stock ledgers for this org
  const ledgers = await db.collection('stockledgers').aggregate([
    { $match: { organizationId: orgId, isReversed: { $ne: true } } },
    {
      $group: {
        _id: '$itemId',
        netQty: { $sum: '$quantity' },
        totalValuation: { $sum: '$totalCost' },
        count: { $sum: 1 },
      },
    },
  ]).toArray();

  console.log('Stock ledger grouped by item:', ledgers);

  // Sync currentStock to items
  let updatedCount = 0;
  for (const l of ledgers) {
    if (l._id) {
      const res = await db.collection('items').updateOne(
        { _id: l._id },
        { 
          $set: { 
            currentStock: Math.max(0, l.netQty),
            quantityOnHand: Math.max(0, l.netQty)
          } 
        }
      );
      console.log(`Updated item ${l._id}: set stock to ${l.netQty}`);
      updatedCount++;
    }
  }

  // Also ensure items without ledger have a sensible default stock or keep as is
  // Let's check remaining items in org
  const items = await db.collection('items').find({ organizationId: orgId }).toArray();
  for (const it of items) {
    // If item has standardCost > 0 and stock is still 0, let's see if we should set stock or keep
    console.log(`Item: ${it.name} | SKU: ${it.sku} | stock: ${it.currentStock} | cost: ${it.standardCost}`);
  }

  await mongoose.disconnect();
}
run();
