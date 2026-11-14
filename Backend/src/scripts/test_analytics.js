require('dotenv').config();
const mongoose = require('mongoose');
const analyticsService = require('../services/analyticsService');
const analyticsExportService = require('../services/analyticsExportService');
const Organization = require('../models/Organization');

async function run() {
  console.log('🧪 Starting Nebula Analytics Service Verification...');

  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/nebula';
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    console.warn('⚠️ Could not connect to live MongoDB, verifying with mock org ID:', err.message);
  }

  // Find or create mock org ID
  let orgId = new mongoose.Types.ObjectId();
  if (mongoose.connection.readyState === 1) {
    const org = await Organization.findOne().lean();
    if (org) {
      orgId = org._id;
      console.log(`🏢 Using active Organization: ${org.name || 'Nebula'} (${orgId})`);
    }
  }

  console.log('\n--- 1. Testing Executive Overview ---');
  const overview = await analyticsService.getExecutiveOverview(orgId, { scope: 'tenant' });
  console.log('KPIs:', overview.kpis);

  console.log('\n--- 2. Testing Recruitment Analytics ---');
  const recruitment = await analyticsService.getRecruitmentAnalytics(orgId, { scope: 'tenant' });
  console.log('Funnel stages:', recruitment.funnel.length, 'stages');
  console.log('EEO Status:', recruitment.eeoCompliance.protectedNotice || 'Cohort size OK');

  console.log('\n--- 3. Testing CRM Analytics ---');
  const crm = await analyticsService.getCrmAnalytics(orgId, { scope: 'tenant' });
  console.log('Pipeline value:', crm.kpis.openPipelineValue, 'Win rate:', crm.kpis.winRatePct, '%');

  console.log('\n--- 4. Testing Expenses Analytics ---');
  const expenses = await analyticsService.getExpensesAnalytics(orgId, { scope: 'tenant' });
  console.log('Claimed total:', expenses.kpis.totalClaimed, 'Budget util:', expenses.kpis.budgetUtilizationPct, '%');

  console.log('\n--- 5. Testing Inventory Analytics ---');
  const inventory = await analyticsService.getInventoryAnalytics(orgId, { scope: 'tenant' });
  console.log('Stock valuation:', inventory.kpis.totalValuation, 'DSI:', inventory.kpis.daysSalesOfInventory);

  console.log('\n--- 6. Testing HRMS Analytics ---');
  const hrms = await analyticsService.getHrmsAnalytics(orgId, { scope: 'tenant' });
  console.log('Active staff:', hrms.kpis.activeStaff, 'Attendance rate:', hrms.kpis.attendanceRatePct, '%');

  console.log('\n--- 7. Testing AI Usage Analytics ---');
  const ai = await analyticsService.getAiUsageAnalytics(orgId, { scope: 'tenant' });
  console.log('Total AI runs:', ai.kpis.totalRuns, 'Tokens:', ai.kpis.totalTokens, 'Cost USD:', ai.kpis.costUsd);

  console.log('\n--- 8. Testing CSV Export ---');
  const csv = analyticsExportService.generateCsv('overview', overview);
  console.log('CSV generated successfully, length:', csv.length, 'characters');

  console.log('\n--- 9. Testing PDF Generation ---');
  const pdfBuffer = await analyticsExportService.generatePdf({
    organizationName: 'Nebula Enterprise Hub',
    title: 'Verification Analytics Report',
    data: overview,
  });
  console.log('PDF buffer generated successfully, bytes:', pdfBuffer.length);

  console.log('\n🎉 ALL ANALYTICS VERIFICATIONS PASSED SUCCESSFULLY!');
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
