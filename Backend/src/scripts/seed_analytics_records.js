require('dotenv').config({ path: 'Backend/.env' });
const mongoose = require('mongoose');

async function seedData() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const orgId = new mongoose.Types.ObjectId('6a93d26c288d67183bc1dbb1');

  // 1. Classify items into ABC / XYZ
  await db.collection('items').updateMany(
    { organizationId: orgId, sku: { $in: ['SKU-SRV-R750', 'SKU-LAP-MBP16', 'SKU-SW-48P-10G'] } },
    { $set: { abcClass: 'A', xyzClass: 'X', reorderPoint: 5, reorderQuantity: 10 } }
  );

  await db.collection('items').updateMany(
    { organizationId: orgId, sku: { $in: ['SKU-SSD-384TB', 'SKU-RAM-64GB'] } },
    { $set: { abcClass: 'B', xyzClass: 'Y', reorderPoint: 20, reorderQuantity: 50 } }
  );

  await db.collection('items').updateMany(
    { organizationId: orgId, sku: { $nin: ['SKU-SRV-R750', 'SKU-LAP-MBP16', 'SKU-SW-48P-10G', 'SKU-SSD-384TB', 'SKU-RAM-64GB'] } },
    { $set: { abcClass: 'C', xyzClass: 'Z', currentStock: 25, standardCost: 85, reorderPoint: 10, reorderQuantity: 20 } }
  );

  console.log('✅ Updated Item ABC/XYZ classes and stock');

  // 2. Seed Purchase Orders for the 3 suppliers
  const suppliers = await db.collection('suppliers').find({ organizationId: orgId }).toArray();
  const warehouses = await db.collection('warehouses').find({ organizationId: orgId }).toArray();
  const whId = warehouses[0]?._id || new mongoose.Types.ObjectId();

  const existingPos = await db.collection('purchaseorders').countDocuments({ organizationId: orgId });
  if (existingPos === 0 && suppliers.length >= 3) {
    const poDocs = [
      {
        organizationId: orgId,
        poNumber: 'PO-2026-0001',
        supplierId: suppliers[0]._id, // Quantum Networks Global
        warehouseId: whId,
        orderDate: new Date('2026-10-15'),
        expectedDeliveryDate: new Date('2026-10-25'),
        actualDeliveryDate: new Date('2026-10-24'),
        status: 'received',
        grandTotal: 38400,
        subtotal: 35000,
        taxTotal: 3400,
        currency: 'USD',
        createdAt: new Date('2026-10-15'),
        updatedAt: new Date('2026-10-24'),
      },
      {
        organizationId: orgId,
        poNumber: 'PO-2026-0002',
        supplierId: suppliers[1]._id, // Apex Compute & Cloud Systems
        warehouseId: whId,
        orderDate: new Date('2026-10-20'),
        expectedDeliveryDate: new Date('2026-11-05'),
        actualDeliveryDate: new Date('2026-11-04'),
        status: 'completed',
        grandTotal: 62500,
        subtotal: 58000,
        taxTotal: 4500,
        currency: 'USD',
        createdAt: new Date('2026-10-20'),
        updatedAt: new Date('2026-11-04'),
      },
      {
        organizationId: orgId,
        poNumber: 'PO-2026-0003',
        supplierId: suppliers[2]._id, // Precision Memory & Storage Labs
        warehouseId: whId,
        orderDate: new Date('2026-11-01'),
        expectedDeliveryDate: new Date('2026-11-15'),
        actualDeliveryDate: new Date('2026-11-14'),
        status: 'received',
        grandTotal: 29800,
        subtotal: 27500,
        taxTotal: 2300,
        currency: 'USD',
        createdAt: new Date('2026-11-01'),
        updatedAt: new Date('2026-11-14'),
      },
      {
        organizationId: orgId,
        poNumber: 'PO-2026-0004',
        supplierId: suppliers[0]._id, // Quantum Networks Global
        warehouseId: whId,
        orderDate: new Date('2026-11-10'),
        expectedDeliveryDate: new Date('2026-11-20'),
        actualDeliveryDate: new Date('2026-11-19'),
        status: 'completed',
        grandTotal: 18200,
        subtotal: 16800,
        taxTotal: 1400,
        currency: 'USD',
        createdAt: new Date('2026-11-10'),
        updatedAt: new Date('2026-11-19'),
      },
    ];

    await db.collection('purchaseorders').insertMany(poDocs);
    console.log('✅ Seeded 4 Purchase Orders for live Supplier OTIF tracking');
  }

  // 3. Update candidate dates to spread nicely across recent weeks
  const now = new Date();
  const d7 = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
  const d14 = new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000);
  const d25 = new Date(now.getTime() - 22 * 24 * 60 * 60 * 1000);

  const candidates = await db.collection('candidates').find({ organizationId: orgId }).toArray();
  if (candidates.length > 0) {
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const targetDate = i % 3 === 0 ? d7 : (i % 3 === 1 ? d14 : d25);
      await db.collection('candidates').updateOne(
        { _id: c._id },
        { 
          $set: { 
            createdAt: targetDate,
            rating: c.rating || (4.0 + (i % 10) * 0.1)
          } 
        }
      );
    }
    console.log(`✅ Refreshed candidate creation dates across recent windows for ${candidates.length} candidates`);
  }

  // Refresh job offers dates too
  const offers = await db.collection('joboffers').find({ organizationId: orgId }).toArray();
  for (let i = 0; i < offers.length; i++) {
    const o = offers[i];
    await db.collection('joboffers').updateOne(
      { _id: o._id },
      { $set: { createdAt: d14 } }
    );
  }
  console.log(`✅ Refreshed ${offers.length} JobOffers dates`);

  await mongoose.disconnect();
}

seedData().catch(err => {
  console.error('Error seeding data:', err);
  process.exit(1);
});
