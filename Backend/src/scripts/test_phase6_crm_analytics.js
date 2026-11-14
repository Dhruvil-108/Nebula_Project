require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Organization = require('../models/Organization');
const User = require('../models/User');
const SalesTeam = require('../models/SalesTeam');
const SalesTarget = require('../models/SalesTarget');
const Deal = require('../models/Deal');
const Lead = require('../models/Lead');
const Company = require('../models/Company');
const CrmSavedReport = require('../models/CrmSavedReport');
const crmAnalyticsService = require('../services/crmAnalyticsService');

async function runPhase6Tests() {
  console.log('══════════════════════════════════════════════════════════════');
  console.log('   PHASE 6 CRM MODULE: ANALYTICS, FORECAST & VELOCITY SUITE   ');
  console.log('══════════════════════════════════════════════════════════════\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  await connectDB();

  const orgId = new mongoose.Types.ObjectId();
  const testTenantSlug = `test-org-crm-p6-${Date.now()}`;

  const rep1Id = new mongoose.Types.ObjectId();
  const rep2Id = new mongoose.Types.ObjectId();
  const managerId = new mongoose.Types.ObjectId();
  const teamId = new mongoose.Types.ObjectId();
  const company1Id = new mongoose.Types.ObjectId();
  const company2Id = new mongoose.Types.ObjectId();

  try {
    // ── 1. Create Organization & Users ──
    await Organization.create({
      _id: orgId,
      name: 'Phase 6 CRM Analytics Enterprise',
      slug: testTenantSlug,
      branding: { primaryColor: '#f97316' },
    });

    const manager = await User.create({
      _id: managerId,
      organizationId: orgId,
      fullName: 'Sarah Vance',
      email: `sarah.vance.${Date.now()}@example.com`,
      role: 'manager',
      isActive: true,
      passwordHash: 'HashPassword123!',
    });

    const rep1 = await User.create({
      _id: rep1Id,
      organizationId: orgId,
      fullName: 'Alex Miller',
      email: `alex.miller.${Date.now()}@example.com`,
      role: 'sales',
      isActive: true,
      passwordHash: 'HashPassword123!',
    });

    const rep2 = await User.create({
      _id: rep2Id,
      organizationId: orgId,
      fullName: 'Elena Rostova',
      email: `elena.rostova.${Date.now()}@example.com`,
      role: 'sales',
      isActive: true,
      passwordHash: 'HashPassword123!',
    });

    // ── 2. Create Sales Team ──
    await SalesTeam.create({
      _id: teamId,
      organizationId: orgId,
      name: 'North America Enterprise Sales',
      leaderId: managerId,
      memberIds: [rep1Id, rep2Id],
    });

    // ── 3. Create Companies & Lead Sources ──
    await Company.create([
      { _id: company1Id, organizationId: orgId, name: 'Acme Cloud Corp', industry: 'SaaS' },
      { _id: company2Id, organizationId: orgId, name: 'Globex Logistics', industry: 'Logistics' },
    ]);

    await Lead.create([
      { organizationId: orgId, leadName: 'Acme Inbound Lead', company: 'Acme Cloud Corp', source: 'website', status: 'converted' },
      { organizationId: orgId, leadName: 'Globex Partner Lead', company: 'Globex Logistics', source: 'referral', status: 'converted' },
    ]);

    // ── 4. Create Sales Targets (Quotas) ──
    const currentPeriod = `${new Date().getFullYear()}-Q1`;
    await SalesTarget.create([
      {
        organizationId: orgId,
        employeeId: rep1Id,
        period: currentPeriod,
        targetAmount: 100000,
        currency: 'USD',
        commissionTiers: [
          { minAttainmentPercent: 100, commissionPercent: 5 },
          { minAttainmentPercent: 120, commissionPercent: 8 },
        ],
      },
      {
        organizationId: orgId,
        employeeId: rep2Id,
        period: currentPeriod,
        targetAmount: 80000,
        currency: 'USD',
      },
    ]);

    // ── 5. Create Deals with StageHistory, LostReasons & Competitors ──
    const now = new Date();
    const twoDaysAgo = new Date(Date.now() - 2 * 86400 * 1000);
    const tenDaysAgo = new Date(Date.now() - 10 * 86400 * 1000);
    const twentyDaysAgo = new Date(Date.now() - 20 * 86400 * 1000);

    // Won Deal 1 (Rep 1: $120,000 - Exceeds quota!)
    await Deal.create({
      organizationId: orgId,
      dealName: 'Acme Cloud Enterprise License',
      companyId: company1Id,
      salesperson: rep1Id,
      salesTeamId: teamId,
      amount: 120000,
      probability: 100,
      stage: 'won',
      wonAt: now,
      tags: ['website', 'inbound'],
      createdAt: twentyDaysAgo,
      stageHistory: [
        { fromStage: '', toStage: 'new', changedAt: twentyDaysAgo, durationSeconds: 86400 * 2 },
        { fromStage: 'new', toStage: 'qualified', changedAt: tenDaysAgo, durationSeconds: 86400 * 4 },
        { fromStage: 'qualified', toStage: 'proposal', changedAt: twoDaysAgo, durationSeconds: 86400 * 5 },
        { fromStage: 'proposal', toStage: 'won', changedAt: now, durationSeconds: 86400 * 2 },
      ],
    });

    // Commit Deal (Rep 1: $50,000, Stage: negotiation, Prob: 80%)
    await Deal.create({
      organizationId: orgId,
      dealName: 'Acme Security Addon',
      companyId: company1Id,
      salesperson: rep1Id,
      salesTeamId: teamId,
      amount: 50000,
      probability: 80,
      stage: 'negotiation',
      expectedCloseDate: new Date(Date.now() + 5 * 86400 * 1000),
      createdAt: tenDaysAgo,
      stageHistory: [
        { fromStage: '', toStage: 'new', changedAt: tenDaysAgo, durationSeconds: 86400 * 3 },
        { fromStage: 'new', toStage: 'proposal', changedAt: twoDaysAgo, durationSeconds: 86400 * 4 },
        { fromStage: 'proposal', toStage: 'negotiation', changedAt: now, durationSeconds: 86400 * 1 },
      ],
    });

    // Best Case Deal (Rep 2: $40,000, Stage: proposal, Prob: 50%)
    await Deal.create({
      organizationId: orgId,
      dealName: 'Globex Logistics Integration',
      companyId: company2Id,
      salesperson: rep2Id,
      salesTeamId: teamId,
      amount: 40000,
      probability: 50,
      stage: 'proposal',
      expectedCloseDate: new Date(Date.now() + 10 * 86400 * 1000),
      createdAt: tenDaysAgo,
      tags: ['referral'],
      stageHistory: [
        { fromStage: '', toStage: 'new', changedAt: tenDaysAgo, durationSeconds: 86400 * 5 },
        { fromStage: 'new', toStage: 'qualified', changedAt: twoDaysAgo, durationSeconds: 86400 * 3 },
        { fromStage: 'qualified', toStage: 'proposal', changedAt: now, durationSeconds: 86400 * 2 },
      ],
    });

    // Lost Deal (Rep 2: $30,000, lost to Competitor)
    await Deal.create({
      organizationId: orgId,
      dealName: 'Globex Cold Outreach Deal',
      companyId: company2Id,
      salesperson: rep2Id,
      salesTeamId: teamId,
      amount: 30000,
      probability: 0,
      stage: 'lost',
      lostReason: 'Competitor selected',
      competitor: 'Salesforce',
      createdAt: twentyDaysAgo,
      tags: ['cold_call'],
      stageHistory: [
        { fromStage: '', toStage: 'new', changedAt: twentyDaysAgo, durationSeconds: 86400 * 2 },
        { fromStage: 'new', toStage: 'contacted', changedAt: tenDaysAgo, durationSeconds: 86400 * 6 },
        { fromStage: 'contacted', toStage: 'lost', changedAt: twoDaysAgo, durationSeconds: 86400 * 2 },
      ],
    });

    console.log('--- TEST 1: WEIGHTED FORECAST (COMMIT / BEST CASE / PIPELINE) ---');
    const forecast = await crmAnalyticsService.getWeightedForecast(orgId, { period: 'all' });
    assert(forecast && forecast.summary, 'Forecast summary returned');
    assert(forecast.summary.closedWonAmount === 120000, `Closed won amount correct ($120,000, got: $${forecast.summary.closedWonAmount})`);
    assert(forecast.summary.totalCommitAmount === 50000, `Total commit amount correct ($50,000, got: $${forecast.summary.totalCommitAmount})`);
    assert(forecast.summary.totalWeightedCommit === 40000, `Weighted commit correct ($40,000, got: $${forecast.summary.totalWeightedCommit})`);
    assert(forecast.summary.totalBestCaseAmount === 90000, `Total best case includes negotiation + proposal ($90,000, got: $${forecast.summary.totalBestCaseAmount})`);
    assert(forecast.summary.pipelineCount === 2, `Pipeline count is 2 open deals (got: ${forecast.summary.pipelineCount})`);
    assert(forecast.summary.totalWeightedPipeline === 60000, `Total weighted pipeline correct (40k + 20k = 60k, got: $${forecast.summary.totalWeightedPipeline})`);
    assert(forecast.byRep.length === 2, `Breakdown by 2 reps generated (got: ${forecast.byRep.length})`);
    assert(forecast.byTeam.length >= 1, `Breakdown by sales team generated (got: ${forecast.byTeam.length})`);

    console.log('\n--- TEST 2: QUOTA VS ATTAINMENT PER REP & TEAM ---');
    const quotaData = await crmAnalyticsService.getQuotaVsAttainment(orgId, { period: currentPeriod });
    assert(quotaData && quotaData.summary, 'Quota data summary returned');
    assert(quotaData.repAttainment.length === 2, `Two reps evaluated in quota attainment (got: ${quotaData.repAttainment.length})`);

    const rep1Quota = quotaData.repAttainment.find((r) => r.employeeId === String(rep1Id));
    assert(rep1Quota && rep1Quota.quota === 100000, `Rep 1 quota is $100,000 (got: $${rep1Quota?.quota})`);
    assert(rep1Quota && rep1Quota.achieved === 120000, `Rep 1 achieved is $120,000 (got: $${rep1Quota?.achieved})`);
    assert(rep1Quota && rep1Quota.attainmentPercent === 120, `Rep 1 attainment is 120% (got: ${rep1Quota?.attainmentPercent}%)`);
    assert(rep1Quota && rep1Quota.status === 'exceeded', `Rep 1 status is 'exceeded' (got: ${rep1Quota?.status})`);

    assert(quotaData.teamAttainment.length >= 1, 'Team attainment aggregated');
    const teamAtt = quotaData.teamAttainment[0];
    assert(teamAtt.quota === 180000, `Team total quota is $180,000 (got: $${teamAtt.quota})`);
    assert(teamAtt.achieved === 120000, `Team achieved is $120,000 (got: $${teamAtt.achieved})`);

    console.log('\n--- TEST 3: FUNNEL CONVERSION & STAGE VELOCITY (FROM STAGEHISTORY) ---');
    const funnelData = await crmAnalyticsService.getFunnelAndVelocity(orgId, { period: 'all' });
    assert(Array.isArray(funnelData.funnel) && funnelData.funnel.length === 6, `Funnel has 6 pipeline stages (got: ${funnelData.funnel.length})`);

    const newStage = funnelData.funnel.find((f) => f.stage === 'new');
    const wonStage = funnelData.funnel.find((f) => f.stage === 'won');
    assert(newStage && newStage.count === 4, `All 4 deals entered or touched 'new' stage (got: ${newStage?.count})`);
    assert(wonStage && wonStage.count === 1, `1 deal reached 'won' stage (got: ${wonStage?.count})`);

    assert(Array.isArray(funnelData.stageVelocity) && funnelData.stageVelocity.length >= 4, 'Stage velocity metrics calculated');
    const qualifiedVel = funnelData.stageVelocity.find((s) => s.stage === 'qualified');
    assert(qualifiedVel && qualifiedVel.averageDays > 0, `Average days in qualified stage calculated (${qualifiedVel?.averageDays} days)`);
    assert(funnelData.summary.bottleneckStage, `Bottleneck stage identified (${funnelData.summary.bottleneckStage})`);

    console.log('\n--- TEST 4: WIN / LOSS BY REASON, SOURCE & COMPETITOR ---');
    const winLoss = await crmAnalyticsService.getWinLossAnalysis(orgId, { period: 'all' });
    assert(winLoss && winLoss.summary, 'Win/Loss summary returned');
    assert(winLoss.summary.wonCount === 1, `1 deal won (got: ${winLoss.summary.wonCount})`);
    assert(winLoss.summary.lostCount === 1, `1 deal lost (got: ${winLoss.summary.lostCount})`);
    assert(winLoss.summary.winRate === 50, `Win rate is 50% (got: ${winLoss.summary.winRate}%)`);

    const competitorEntry = winLoss.byCompetitor.find((c) => c.competitor === 'Salesforce');
    assert(competitorEntry && competitorEntry.count === 1, `Competitor 'Salesforce' identified with 1 loss (got: ${competitorEntry?.count})`);

    const reasonEntry = winLoss.byReason.find((r) => r.reason === 'Competitor selected');
    assert(reasonEntry && reasonEntry.count === 1, `Lost reason 'Competitor selected' recorded (got: ${reasonEntry?.count})`);

    console.log('\n--- TEST 5: SALES LEADERBOARD ---');
    const leaderboard = await crmAnalyticsService.getLeaderboard(orgId, { period: 'all' });
    assert(Array.isArray(leaderboard) && leaderboard.length >= 2, `Leaderboard contains ranked reps (got: ${leaderboard.length})`);
    assert(leaderboard[0].rank === 1 && leaderboard[0].fullName === 'Alex Miller', `Rank #1 is Alex Miller with highest revenue won (got: ${leaderboard[0].fullName})`);
    assert(leaderboard[0].revenueWon === 120000, `Rank #1 revenue won is $120,000 (got: $${leaderboard[0].revenueWon})`);

    console.log('\n--- TEST 6: SAVED REPORTS CRUD & RUNNER ---');
    const report = await CrmSavedReport.create({
      organizationId: orgId,
      name: 'Executive Enterprise Forecast',
      description: 'Weekly forecast for North America Enterprise sales team',
      reportType: 'forecast',
      filters: {
        dateRange: { period: 'this_quarter' },
        salesTeamId: teamId,
      },
      frequency: 'weekly',
      recipients: ['exec@example.com'],
      createdBy: managerId,
    });
    assert(report && report._id, `Saved report created successfully (${report.name})`);

    const fetchedReports = await CrmSavedReport.find({ organizationId: orgId }).lean();
    assert(fetchedReports.length === 1, `Fetched 1 saved report for organization`);

    // Test running the saved report
    const runResult = await crmAnalyticsService.getWeightedForecast(orgId, report.filters);
    assert(runResult && runResult.summary, 'Successfully ran saved report using stored filters');

    console.log('\n--- TEST 7: CSV EXPORT ENGINE ---');
    const forecastCsv = await crmAnalyticsService.exportAnalyticsCsv(orgId, 'forecast');
    assert(forecastCsv.filename.includes('crm_analytics_forecast'), `Forecast CSV filename generated (${forecastCsv.filename})`);
    assert(forecastCsv.csvContent.includes('Forecast Category / Month'), 'Forecast CSV contains correct headers');

    const leaderboardCsv = await crmAnalyticsService.exportAnalyticsCsv(orgId, 'leaderboard');
    assert(leaderboardCsv.csvContent.includes('Alex Miller'), 'Leaderboard CSV contains rep name');

    console.log('\n--- TEST 8: WEEKLY DIGEST EMAIL GENERATOR & PREVIEW ---');
    const digestData = await crmAnalyticsService.generateWeeklyDigestData(orgId);
    assert(digestData && digestData.kpis, 'Weekly digest data compiled');
    assert(digestData.topPerformer?.fullName === 'Alex Miller', `Top performer of the week is Alex Miller`);

    const digestHtml = crmAnalyticsService.generateWeeklyDigestHtml(digestData);
    assert(digestHtml.includes('Nebula CRM Weekly Sales Executive Digest'), 'Digest HTML contains title');
    assert(digestHtml.includes('#f97316'), 'Digest HTML uses Nebula Solar Orange theme color');
    assert(digestHtml.includes('Alex Miller'), 'Digest HTML features top performer name');

    // Test sending weekly digest (runs with dev simulated email transport)
    const sendResult = await crmAnalyticsService.sendWeeklyDigest(orgId, ['exec-test@nebula.com']);
    assert(sendResult.success === true, `Weekly digest dispatched successfully (${sendResult.recipientsSent} recipients)`);

  } catch (err) {
    console.error('Unhandled error during test run:', err);
    failed++;
  } finally {
    // ── Cleanup Test Data ──
    await Promise.all([
      Organization.deleteOne({ _id: orgId }),
      User.deleteMany({ organizationId: orgId }),
      SalesTeam.deleteMany({ organizationId: orgId }),
      SalesTarget.deleteMany({ organizationId: orgId }),
      Deal.deleteMany({ organizationId: orgId }),
      Lead.deleteMany({ organizationId: orgId }),
      Company.deleteMany({ organizationId: orgId }),
      CrmSavedReport.deleteMany({ organizationId: orgId }),
    ]);
    console.log('\n🧹 Test data cleaned up.');
    await mongoose.disconnect();
  }

  console.log('\n══════════════════════════════════════════════════════════════');
  console.log(`  RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('══════════════════════════════════════════════════════════════\n');

  if (failed > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  runPhase6Tests()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = runPhase6Tests;
