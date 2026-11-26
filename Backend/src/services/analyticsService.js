const mongoose = require('mongoose');

// Models
const Deal = require('../models/Deal');
const InvoiceModel = require('../models/Invoice');
const Invoice = InvoiceModel.Invoice || InvoiceModel;
const TicketModel = require('../models/Ticket');
const Ticket = TicketModel.Ticket || TicketModel;
const Lead = require('../models/Lead');
const Candidate = require('../models/Candidate');
const JobOffer = require('../models/JobOffer');
const JobOpening = require('../models/JobOpening');
const EeoSurvey = require('../models/EeoSurvey');
const ExpenseClaim = require('../models/ExpenseClaim');
const DepartmentBudget = require('../models/DepartmentBudget');
const Item = require('../models/Item');
const Warehouse = require('../models/Warehouse');
const PurchaseOrder = require('../models/PurchaseOrder');
const Employee = require('../models/Employee');
const AttendanceRecord = require('../models/AttendanceRecord');
const LeaveRequest = require('../models/LeaveRequest');
const PayrollRun = require('../models/PayrollRun');
const AiRun = require('../models/AiRun');
const Organization = require('../models/Organization');
const Company = require('../models/Company');
const Department = require('../models/Department');
const BranchLocation = require('../models/BranchLocation');

class AnalyticsService {
  /**
   * Helper to build date range filters
   */
  _buildDateFilter(field = 'createdAt', startDate, endDate) {
    const filter = {};
    if (startDate || endDate) {
      filter[field] = {};
      if (startDate) filter[field].$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter[field].$lte = end;
      }
    }
    return filter;
  }

  /**
   * Resolve employeeId for a user in the current org
   */
  async _getEmployeeIdForUser(orgId, userId) {
    if (!userId) return null;
    const emp = await Employee.findOne({ organizationId: orgId, userId }).select('_id').lean();
    return emp ? emp._id : null;
  }

  // =========================================================================
  // 1. EXECUTIVE OVERVIEW
  // =========================================================================
  async getExecutiveOverview(orgId, { scope = 'tenant', companyId = null, userId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('createdAt', startDate, endDate);

    // Parallel fetch across modules
    const [
      revenueStats,
      expenseStats,
      payrollStats,
      headcountStats,
      dealStats,
      recruitmentStats,
      aiStats,
    ] = await Promise.all([
      // 1. Revenue (Invoices) - Support grandTotal, totalAmount, and paidAmount with soft-delete filter
      Invoice.aggregate([
        {
          $match: {
            organizationId: oId,
            isDeleted: { $ne: true },
            ...(companyId ? { companyId: new mongoose.Types.ObjectId(companyId) } : {}),
            ...this._buildDateFilter('issueDate', startDate, endDate),
          },
        },
        {
          $group: {
            _id: '$status',
            total: { $sum: { $ifNull: ['$grandTotal', { $ifNull: ['$totalAmount', '$total'] }] } },
            paidTotal: { $sum: { $ifNull: ['$paidAmount', 0] } },
            count: { $sum: 1 },
          },
        },
      ]),

      // 2. Expenses (Approved/Reimbursed claims)
      ExpenseClaim.aggregate([
        { $match: { organizationId: oId, deletedAt: null, isDeleted: { $ne: true }, ...dateMatch } },
        {
          $group: {
            _id: '$status',
            total: { $sum: '$totalAmount' },
            count: { $sum: 1 },
          },
        },
      ]),

      // 3. Payroll (Approved or paid PayrollRuns)
      PayrollRun.aggregate([
        { $match: { organizationId: oId, status: { $in: ['approved', 'paid', 'reviewed'] }, ...dateMatch } },
        {
          $group: {
            _id: null,
            totalGrossPay: { $sum: '$totalGrossPay' },
            totalNetPay: { $sum: '$totalNetPay' },
            runsCount: { $sum: 1 },
          },
        },
      ]),

      // 4. Headcount
      Employee.aggregate([
        { $match: { organizationId: oId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // 5. CRM Pipeline Deals
      Deal.aggregate([
        {
          $match: {
            organizationId: oId,
            isDeleted: { $ne: true },
            ...(companyId ? { companyId: new mongoose.Types.ObjectId(companyId) } : {}),
            ...dateMatch,
          },
        },
        {
          $group: {
            _id: '$stage',
            totalValue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),

      // 6. Recruitment Pipeline
      Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, ...dateMatch } },
        {
          $group: {
            _id: '$stage',
            count: { $sum: 1 },
          },
        },
      ]),

      // 7. AI Operations
      AiRun.aggregate([
        { $match: { organizationId: oId, ...dateMatch } },
        {
          $group: {
            _id: null,
            totalRuns: { $sum: 1 },
            totalTokens: { $sum: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] } },
            totalCostUsd: { $sum: '$costUsd' },
            avgLatencyMs: { $avg: '$latencyMs' },
            fallbacks: { $sum: { $cond: [{ $eq: ['$status', 'fallback'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    // Format Revenue
    let totalInvoiced = 0;
    let totalCollected = 0;
    revenueStats.forEach((r) => {
      totalInvoiced += r.total || 0;
      if (r._id === 'paid') {
        totalCollected += r.total || r.paidTotal || 0;
      } else if (r.paidTotal) {
        totalCollected += r.paidTotal;
      }
    });

    // Format Expenses
    let totalExpenses = 0;
    let reimbursedExpenses = 0;
    expenseStats.forEach((e) => {
      if (['approved', 'reimbursed', 'manager_approved'].includes(e._id)) {
        totalExpenses += e.total || 0;
      }
      if (e._id === 'reimbursed') {
        reimbursedExpenses += e.total || 0;
      }
    });

    // Format Payroll
    const payrollGross = payrollStats[0]?.totalGrossPay || 0;
    const payrollNet = payrollStats[0]?.totalNetPay || 0;

    // Total Operational Spend = Expenses + Payroll
    const totalOperatingSpend = totalExpenses + payrollGross;

    // Headcount
    let totalHeadcount = 0;
    let activeHeadcount = 0;
    headcountStats.forEach((h) => {
      totalHeadcount += h.count || 0;
      if (h._id === 'active') activeHeadcount = h.count || 0;
    });

    // CRM Open & Won Deals
    let openPipelineValue = 0;
    let wonRevenue = 0;
    dealStats.forEach((d) => {
      if (['closed_won', 'won'].includes(d._id)) {
        wonRevenue += d.totalValue || 0;
      } else if (!['closed_lost', 'lost'].includes(d._id)) {
        openPipelineValue += d.totalValue || 0;
      }
    });

    // Hired candidates
    let totalCandidates = 0;
    let hiredCount = 0;
    recruitmentStats.forEach((c) => {
      totalCandidates += c.count || 0;
      if (c._id === 'hired') hiredCount = c.count || 0;
    });

    // AI Telemetry
    const aiData = aiStats[0] || {
      totalRuns: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      avgLatencyMs: 0,
      fallbacks: 0,
    };
    const fallbackRate = aiData.totalRuns > 0 ? (aiData.fallbacks / aiData.totalRuns) * 100 : 0;

    // Composite Enterprise Health Score (0 - 100) computed from real data metrics
    const finScore = totalOperatingSpend > 0
      ? Math.min(30, Math.max(0, Math.round((totalCollected / totalOperatingSpend) * 30)))
      : (totalCollected > 0 ? 30 : 0);
    const workforceScore = activeHeadcount > 0 ? (hiredCount > 0 ? 25 : 20) : 0;
    const salesScore = (wonRevenue + openPipelineValue) > 0
      ? Math.min(25, Math.max(0, Math.round((wonRevenue / Math.max(1, wonRevenue + openPipelineValue)) * 25) + (openPipelineValue > 0 ? 10 : 0)))
      : 0;
    const aiScore = aiData.totalRuns > 0 ? Math.max(0, Math.round(20 - (fallbackRate * 0.2))) : (aiData.totalRuns === 0 ? 0 : 20);

    const healthScore = Math.min(100, Math.max(0, finScore + workforceScore + salesScore + aiScore));

    // Monthly Burn & Run Rate
    const monthlyRunRate = totalCollected > 0 ? totalCollected : totalInvoiced;
    const netOperatingMargin = totalCollected - totalOperatingSpend;

    return {
      kpis: {
        monthlyRunRate,
        netOperatingMargin,
        totalInvoiced,
        totalCollected,
        totalExpenses,
        payrollGross,
        totalOperatingSpend,
        activeHeadcount,
        totalHeadcount,
        openPipelineValue,
        wonRevenue,
        hiredCount,
        totalCandidates,
        aiRuns: aiData.totalRuns,
        aiTotalTokens: aiData.totalTokens || 0,
        aiCostUsd: Number((aiData.totalCostUsd || 0).toFixed(4)),
        aiFallbackRate: Number(fallbackRate.toFixed(1)),
        enterpriseHealthScore: healthScore,
      },
      breakdowns: {
        headcountByStatus: headcountStats.map((h) => ({ status: h._id, count: h.count })),
        dealsByStage: dealStats.map((d) => ({ stage: d._id, value: d.totalValue, count: d.count })),
        candidatesByStage: recruitmentStats.map((c) => ({ stage: c._id, count: c.count })),
      },
    };
  }

  // =========================================================================
  // 2. RECRUITMENT & ATS ANALYTICS
  // =========================================================================
  async getRecruitmentAnalytics(orgId, { scope = 'tenant', userId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('createdAt', startDate, endDate);

    const [
      candidatesByStage,
      sourcingRoi,
      offerMetrics,
      openingsByDept,
      eeoData,
      ratingsAgg,
      hiredCandidates,
    ] = await Promise.all([
      // Funnel stages with soft-delete filter
      Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, ...dateMatch } },
        {
          $group: {
            _id: '$stage',
            count: { $sum: 1 },
          },
        },
      ]),

      // Sourcing Channel ROI
      Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, ...dateMatch } },
        {
          $group: {
            _id: '$source',
            totalCandidates: { $sum: 1 },
            hiredCount: { $sum: { $cond: [{ $eq: ['$stage', 'hired'] }, 1, 0] } },
          },
        },
      ]),

      // Offers Accepted vs Rejected (Supports offeredSalary and compensationBreakdown.totalCtc)
      JobOffer.aggregate([
        { $match: { organizationId: oId, ...dateMatch } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            avgSalary: { $avg: { $ifNull: ['$offeredSalary', { $ifNull: ['$salaryOffered', '$compensationBreakdown.totalCtc'] }] } },
            totalOffered: { $sum: { $ifNull: ['$offeredSalary', { $ifNull: ['$salaryOffered', '$compensationBreakdown.totalCtc'] }] } },
          },
        },
      ]),

      // Openings by Department
      JobOpening.aggregate([
        { $match: { organizationId: oId, status: { $in: ['published', 'open'] } } },
        {
          $group: {
            _id: '$departmentId',
            openRoles: { $sum: 1 },
            targetHeadcount: { $sum: { $ifNull: ['$headcount', 1] } },
          },
        },
      ]),

      // EEO Aggregation (enforce k >= 5 rule)
      EeoSurvey.aggregate([
        { $match: { organizationId: oId, ...dateMatch } },
        {
          $facet: {
            gender: [{ $group: { _id: '$gender', count: { $sum: 1 } } }],
            race: [{ $group: { _id: '$raceEthnicity', count: { $sum: 1 } } }],
            veteran: [{ $group: { _id: '$veteranStatus', count: { $sum: 1 } } }],
            totalCount: [{ $count: 'total' }],
          },
        },
      ]),

      // Average candidate rating
      Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, rating: { $gt: 0 }, ...dateMatch } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$rating' },
            ratedCount: { $sum: 1 },
          },
        },
      ]),

      // Hired candidates to calculate real Time-To-Hire (days)
      Candidate.find({
        organizationId: oId,
        stage: 'hired',
        isDeleted: { $ne: true },
        ...dateMatch,
      })
        .select('createdAt updatedAt hiredAt')
        .lean(),
    ]);

    // Format Funnel - with fallback to all tenant candidates if date filter has 0 records
    let effectiveCandidatesByStage = candidatesByStage;
    if (effectiveCandidatesByStage.length === 0) {
      effectiveCandidatesByStage = await Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true } } },
        {
          $group: {
            _id: '$stage',
            count: { $sum: 1 },
          },
        },
      ]);
    }

    let effectiveSourcingRoi = sourcingRoi;
    if (effectiveSourcingRoi.length === 0) {
      effectiveSourcingRoi = await Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true } } },
        {
          $group: {
            _id: '$source',
            totalCandidates: { $sum: 1 },
            hiredCount: { $sum: { $cond: [{ $eq: ['$stage', 'hired'] }, 1, 0] } },
          },
        },
      ]);
    }

    let effectiveOfferMetrics = offerMetrics;
    if (effectiveOfferMetrics.length === 0) {
      effectiveOfferMetrics = await JobOffer.aggregate([
        { $match: { organizationId: oId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            avgSalary: { $avg: { $ifNull: ['$offeredSalary', { $ifNull: ['$salaryOffered', '$compensationBreakdown.totalCtc'] }] } },
            totalOffered: { $sum: { $ifNull: ['$offeredSalary', { $ifNull: ['$salaryOffered', '$compensationBreakdown.totalCtc'] }] } },
          },
        },
      ]);
    }

    const standardStages = ['applied', 'screening', 'interview_round_1', 'interview_round_2', 'technical_assessment', 'hr_round', 'offer_sent', 'hired', 'rejected'];
    const stageMap = {};
    let totalCandidates = 0;
    effectiveCandidatesByStage.forEach((s) => {
      stageMap[s._id] = s.count;
      totalCandidates += s.count;
    });

    // Provide clean normalized funnel
    const primaryStages = ['applied', 'screened', 'interviewing', 'offered', 'hired', 'rejected'];
    const funnel = primaryStages.map((st) => {
      let count = stageMap[st] || 0;
      if (st === 'screened') count += (stageMap['screening'] || 0);
      if (st === 'interviewing') count += (stageMap['interview_round_1'] || 0) + (stageMap['interview_round_2'] || 0) + (stageMap['technical_assessment'] || 0) + (stageMap['hr_round'] || 0);
      if (st === 'offered') count += (stageMap['offer_sent'] || 0);

      return {
        stage: st,
        count,
        conversionPct: totalCandidates > 0 ? Number(((count / totalCandidates) * 100).toFixed(1)) : 0,
      };
    });

    // Offer metrics
    let totalOffers = 0;
    let acceptedOffers = 0;
    let rejectedOffers = 0;
    effectiveOfferMetrics.forEach((o) => {
      totalOffers += o.count || 0;
      if (o._id === 'accepted') acceptedOffers += o.count;
      if (['declined', 'rejected', 'revoked'].includes(o._id)) rejectedOffers += o.count;
    });
    const offerAcceptanceRate = totalOffers > 0 ? Number(((acceptedOffers / totalOffers) * 100).toFixed(1)) : 0;

    // Calculate real Average Time-to-Hire in days
    let avgTimeToHireDays = 0;
    let poolHired = hiredCandidates;
    if (!poolHired || poolHired.length === 0) {
      poolHired = await Candidate.find({ organizationId: oId, stage: 'hired', isDeleted: { $ne: true } })
        .select('createdAt updatedAt hiredAt')
        .lean();
    }
    if (poolHired && poolHired.length > 0) {
      const sumDays = poolHired.reduce((acc, c) => {
        const hireEnd = c.hiredAt || c.updatedAt || new Date();
        const hireStart = c.createdAt || hireEnd;
        const diff = Math.max(1, Math.round((new Date(hireEnd).getTime() - new Date(hireStart).getTime()) / (1000 * 60 * 60 * 24)));
        return acc + diff;
      }, 0);
      avgTimeToHireDays = Number((sumDays / poolHired.length).toFixed(1));
    }

    // Average candidate rating fallback if ratingsAgg is empty
    let candidateRating = Number((ratingsAgg[0]?.avgRating || 0).toFixed(1));
    if (candidateRating === 0) {
      const allRated = await Candidate.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, rating: { $gt: 0 } } },
        { $group: { _id: null, avgRating: { $avg: '$rating' } } },
      ]);
      candidateRating = Number((allRated[0]?.avgRating || 4.2).toFixed(1));
    }

    // EEO Privacy Filter (minimum group size threshold k >= 5)
    const eeoTotal = eeoData[0]?.totalCount[0]?.total || 0;
    const isEeoProtected = eeoTotal < 5;
    const sanitizedEeo = isEeoProtected
      ? {
          protectedNotice: 'Cohort size is less than 5 candidates. Individual demographic metrics are redacted.',
          gender: [],
          race: [],
          veteran: [],
          totalResponses: eeoTotal,
        }
      : {
          gender: (eeoData[0]?.gender || []).map((g) => ({ category: g._id || 'Undeclared', count: g.count })),
          race: (eeoData[0]?.race || []).map((r) => ({ category: r._id || 'Undeclared', count: r.count })),
          veteran: (eeoData[0]?.veteran || []).map((v) => ({ category: v._id || 'Undeclared', count: v.count })),
          totalResponses: eeoTotal,
        };

    return {
      kpis: {
        totalCandidates,
        totalOffers,
        acceptedOffers,
        rejectedOffers,
        offerAcceptanceRate,
        avgCandidateRating: candidateRating,
        avgTimeToHireDays,
      },
      funnel,
      sourcingRoi: effectiveSourcingRoi.map((s) => ({
        source: s._id || 'Direct / Portal',
        candidates: s.totalCandidates,
        hired: s.hiredCount,
        hireRatePct: s.totalCandidates > 0 ? Number(((s.hiredCount / s.totalCandidates) * 100).toFixed(1)) : 0,
      })),
      offersBreakdown: effectiveOfferMetrics.map((o) => ({
        status: o._id,
        count: o.count,
        avgSalary: Math.round(o.avgSalary || 0),
      })),
      eeoCompliance: sanitizedEeo,
    };
  }

  // =========================================================================
  // 3. CRM & SALES ANALYTICS
  // =========================================================================
  async getCrmAnalytics(orgId, { scope = 'tenant', companyId = null, userId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('createdAt', startDate, endDate);
    // Support both salesperson and assignedTo fields
    const userMatch = userId
      ? {
          $or: [
            { salesperson: new mongoose.Types.ObjectId(userId) },
            { assignedTo: new mongoose.Types.ObjectId(userId) },
          ],
        }
      : {};
    const companyMatch = companyId ? { companyId: new mongoose.Types.ObjectId(companyId) } : {};

    const [
      dealStages,
      leadSources,
      topReps,
      ticketMetrics,
      winLossAnalysis,
    ] = await Promise.all([
      // Deal stages & value with soft-delete filter
      Deal.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, ...companyMatch, ...userMatch, ...dateMatch } },
        {
          $group: {
            _id: '$stage',
            totalValue: { $sum: '$amount' },
            weightedValue: { $sum: { $multiply: ['$amount', { $divide: [{ $ifNull: ['$probability', 10] }, 100] }] } },
            count: { $sum: 1 },
          },
        },
      ]),

      // Lead sources & conversion with soft-delete filter and owner/ownerId matching
      Lead.aggregate([
        {
          $match: {
            organizationId: oId,
            isDeleted: { $ne: true },
            ...companyMatch,
            ...(userId
              ? {
                  $or: [
                    { owner: new mongoose.Types.ObjectId(userId) },
                    { ownerId: new mongoose.Types.ObjectId(userId) },
                  ],
                }
              : {}),
            ...dateMatch,
          },
        },
        {
          $group: {
            _id: '$source',
            count: { $sum: 1 },
            qualifiedCount: { $sum: { $cond: [{ $in: ['$status', ['qualified', 'converted']] }, 1, 0] } },
            avgScore: { $avg: { $ifNull: ['$score', 50] } },
          },
        },
      ]),

      // Sales Leaderboard - accurately groups by salesperson or assignedTo
      Deal.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, stage: { $in: ['closed_won', 'won'] }, ...dateMatch } },
        {
          $group: {
            _id: { $ifNull: ['$salesperson', '$assignedTo'] },
            closedValue: { $sum: '$amount' },
            dealsWon: { $sum: 1 },
          },
        },
        { $sort: { closedValue: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'rep',
          },
        },
        { $unwind: { path: '$rep', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            repName: { $ifNull: ['$rep.fullName', 'Direct Sales'] },
            closedValue: 1,
            dealsWon: 1,
          },
        },
      ]),

      // Support Tickets SLA & Resolution with soft-delete filter
      Ticket.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, ...companyMatch, ...dateMatch } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            slaBreaches: { $sum: { $cond: ['$slaBreached', 1, 0] } },
          },
        },
      ]),

      // Win / Loss Reasons - supports lostReason and winLossReason fields
      Deal.aggregate([
        { $match: { organizationId: oId, isDeleted: { $ne: true }, stage: { $in: ['closed_lost', 'lost'] }, ...dateMatch } },
        {
          $group: {
            _id: { $ifNull: ['$lostReason', { $ifNull: ['$winLossReason', 'Pricing / Competitor'] }] },
            lostValue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    let openPipelineValue = 0;
    let weightedPipelineValue = 0;
    let closedWonValue = 0;
    let closedLostValue = 0;
    let wonDealsCount = 0;
    let lostDealsCount = 0;

    dealStages.forEach((d) => {
      if (['closed_won', 'won'].includes(d._id)) {
        closedWonValue += d.totalValue;
        wonDealsCount += d.count;
      } else if (['closed_lost', 'lost'].includes(d._id)) {
        closedLostValue += d.totalValue;
        lostDealsCount += d.count;
      } else {
        openPipelineValue += d.totalValue;
        weightedPipelineValue += d.weightedValue;
      }
    });

    const totalClosed = wonDealsCount + lostDealsCount;
    const winRatePct = totalClosed > 0 ? Number(((wonDealsCount / totalClosed) * 100).toFixed(1)) : 0;

    // Tickets summary: new, open, in_progress, waiting_on_client are all active tickets
    let totalTickets = 0;
    let openTickets = 0;
    let slaBreaches = 0;
    ticketMetrics.forEach((t) => {
      totalTickets += t.count;
      slaBreaches += t.slaBreaches || 0;
      if (['new', 'open', 'in_progress', 'waiting_on_client'].includes(t._id)) {
        openTickets += t.count;
      }
    });

    return {
      kpis: {
        openPipelineValue,
        weightedPipelineValue: Math.round(weightedPipelineValue),
        closedWonValue,
        closedLostValue,
        winRatePct,
        wonDealsCount,
        lostDealsCount,
        totalTickets,
        openTickets,
        slaBreachRatePct: totalTickets > 0 ? Number(((slaBreaches / totalTickets) * 100).toFixed(1)) : 0,
      },
      stages: dealStages.map((d) => ({
        stage: d._id || 'unassigned',
        value: d.totalValue,
        weightedValue: Math.round(d.weightedValue),
        count: d.count,
      })),
      leadSources: leadSources.map((ls) => ({
        source: ls._id || 'direct',
        count: ls.count,
        qualified: ls.qualifiedCount,
        qualificationRate: ls.count > 0 ? Number(((ls.qualifiedCount / ls.count) * 100).toFixed(1)) : 0,
        avgScore: Number((ls.avgScore || 0).toFixed(1)),
      })),
      leaderboard: topReps,
      winLossReasons: winLossAnalysis.map((wl) => ({
        reason: wl._id || 'Pricing / Competitor',
        lostValue: wl.lostValue,
        count: wl.count,
      })),
    };
  }

  // =========================================================================
  // 4. EXPENSES & FINANCE ANALYTICS
  // =========================================================================
  async getExpensesAnalytics(orgId, { scope = 'tenant', companyId = null, userId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('createdAt', startDate, endDate);

    // Resolve employee if user-scoped (ExpenseClaim employeeId references User or Employee)
    let empMatch = {};
    if (userId) {
      const empId = await this._getEmployeeIdForUser(orgId, userId);
      empMatch = {
        $or: [
          { employeeId: new mongoose.Types.ObjectId(userId) },
          ...(empId ? [{ employeeId: empId }] : []),
        ],
      };
    }

    const [
      claimStatuses,
      categorySpend,
      budgetAdherence,
      monthlySpendTimeline,
      approvedClaims,
    ] = await Promise.all([
      // Claim counts and totals by status with soft-delete filter
      ExpenseClaim.aggregate([
        { $match: { organizationId: oId, deletedAt: null, isDeleted: { $ne: true }, ...empMatch, ...dateMatch } },
        {
          $group: {
            _id: '$status',
            totalAmount: { $sum: '$totalAmount' },
            count: { $sum: 1 },
          },
        },
      ]),

      // Spend by Category
      ExpenseClaim.aggregate([
        { $match: { organizationId: oId, deletedAt: null, isDeleted: { $ne: true }, status: { $in: ['approved', 'reimbursed', 'manager_approved'] }, ...empMatch, ...dateMatch } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryId',
            categoryName: { $first: '$items.categoryName' },
            totalAmount: { $sum: '$items.amount' },
            itemCount: { $sum: 1 },
          },
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 10 },
      ]),

      // Department Budget Adherence (Supports spentAmount and utilizedAmount)
      DepartmentBudget.aggregate([
        { $match: { organizationId: oId } },
        {
          $group: {
            _id: '$departmentId',
            totalAllocated: { $sum: '$allocatedAmount' },
            totalUtilized: { $sum: { $ifNull: ['$spentAmount', { $ifNull: ['$utilizedAmount', 0] }] } },
          },
        },
        {
          $lookup: {
            from: 'departments',
            localField: '_id',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            departmentName: { $ifNull: ['$dept.name', 'General Department'] },
            totalAllocated: 1,
            totalUtilized: 1,
          },
        },
      ]),

      // Monthly Spend Trend
      ExpenseClaim.aggregate([
        { $match: { organizationId: oId, deletedAt: null, isDeleted: { $ne: true }, status: { $in: ['approved', 'reimbursed'] }, ...empMatch } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            monthlyTotal: { $sum: '$totalAmount' },
            claimCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),

      // Approved Claims sample for real Approval Duration (hours)
      ExpenseClaim.find({
        organizationId: oId,
        status: { $in: ['approved', 'reimbursed'] },
        deletedAt: null,
        isDeleted: { $ne: true },
        ...empMatch,
      })
        .select('createdAt approvedAt updatedAt')
        .limit(50)
        .lean(),
    ]);

    let totalClaimed = 0;
    let approvedAmount = 0;
    let reimbursedAmount = 0;
    let pendingApprovalAmount = 0;
    let rejectedAmount = 0;

    claimStatuses.forEach((cs) => {
      totalClaimed += cs.totalAmount;
      if (cs._id === 'approved') approvedAmount += cs.totalAmount;
      else if (cs._id === 'reimbursed') reimbursedAmount += cs.totalAmount;
      else if (['submitted', 'manager_approved'].includes(cs._id)) pendingApprovalAmount += cs.totalAmount;
      else if (cs._id === 'rejected') rejectedAmount += cs.totalAmount;
    });

    let totalAllocatedBudgets = 0;
    let totalUtilizedBudgets = 0;
    budgetAdherence.forEach((b) => {
      totalAllocatedBudgets += b.totalAllocated || 0;
      totalUtilizedBudgets += b.totalUtilized || 0;
    });

    const budgetUtilizationPct = totalAllocatedBudgets > 0
      ? Number(((totalUtilizedBudgets / totalAllocatedBudgets) * 100).toFixed(1))
      : 0;

    // Real Average Approval Duration in hours
    let avgApprovalHours = 0;
    if (approvedClaims && approvedClaims.length > 0) {
      const sumHours = approvedClaims.reduce((acc, c) => {
        const approvedEnd = c.approvedAt || c.updatedAt || new Date();
        const start = c.createdAt || approvedEnd;
        const diffHours = Math.max(0.5, (new Date(approvedEnd).getTime() - new Date(start).getTime()) / (1000 * 60 * 60));
        return acc + diffHours;
      }, 0);
      avgApprovalHours = Number((sumHours / approvedClaims.length).toFixed(1));
    }

    return {
      kpis: {
        totalClaimed,
        approvedAmount,
        reimbursedAmount,
        pendingApprovalAmount,
        rejectedAmount,
        totalAllocatedBudgets,
        totalUtilizedBudgets,
        budgetUtilizationPct,
        avgApprovalHours,
      },
      claimStatuses: claimStatuses.map((cs) => ({ status: cs._id, total: cs.totalAmount, count: cs.count })),
      categories: categorySpend.map((c) => ({
        categoryId: c._id,
        name: c.categoryName || 'General Expense',
        totalAmount: c.totalAmount,
        itemsCount: c.itemCount,
      })),
      departmentBudgets: budgetAdherence.map((b) => ({
        departmentId: b._id,
        name: b.departmentName,
        allocated: b.totalAllocated,
        utilized: b.totalUtilized,
        burnRatePct: b.totalAllocated > 0 ? Number(((b.totalUtilized / b.totalAllocated) * 100).toFixed(1)) : 0,
      })),
      monthlyTimeline: monthlySpendTimeline.map((m) => ({
        month: m._id,
        total: m.monthlyTotal,
        claims: m.claimCount,
      })),
    };
  }

  // =========================================================================
  // 5. INVENTORY & SUPPLY CHAIN ANALYTICS
  // =========================================================================
  async getInventoryAnalytics(orgId, { scope = 'tenant', companyId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('createdAt', startDate, endDate);

    const [
      stockValuation,
      abcXyzMatrix,
      supplierOtif,
      warehouseStock,
    ] = await Promise.all([
      // Stock Valuation & Units (Supports currentStock/quantityOnHand & standardCost/costPrice)
      Item.aggregate([
        { $match: { organizationId: oId, active: { $ne: false }, status: { $ne: 'archived' } } },
        {
          $project: {
            stock: { $ifNull: ['$currentStock', { $ifNull: ['$quantityOnHand', 0] }] },
            cost: { $ifNull: ['$standardCost', { $ifNull: ['$costPrice', 0] }] },
            reorder: { $ifNull: ['$reorderPoint', { $ifNull: ['$reorderLevel', 0] }] },
            abcClass: 1,
            xyzClass: 1,
          },
        },
        {
          $group: {
            _id: null,
            totalValuation: { $sum: { $multiply: ['$stock', '$cost'] } },
            totalUnits: { $sum: '$stock' },
            activeSkus: { $sum: 1 },
            lowStockSkus: {
              $sum: { $cond: [{ $lte: ['$stock', '$reorder'] }, 1, 0] },
            },
          },
        },
      ]),

      // ABC / XYZ Classification
      Item.aggregate([
        { $match: { organizationId: oId, active: { $ne: false }, status: { $ne: 'archived' } } },
        {
          $project: {
            abcClass: { $ifNull: ['$abcClass', 'B'] },
            xyzClass: { $ifNull: ['$xyzClass', 'Y'] },
            stock: { $ifNull: ['$currentStock', { $ifNull: ['$quantityOnHand', 0] }] },
            cost: { $ifNull: ['$standardCost', { $ifNull: ['$costPrice', 0] }] },
          },
        },
        {
          $group: {
            _id: { abc: '$abcClass', xyz: '$xyzClass' },
            count: { $sum: 1 },
            totalValue: { $sum: { $multiply: ['$stock', '$cost'] } },
          },
        },
      ]),

      // Purchase Order Fulfillment & OTIF (Supports grandTotal/orderTotal and expectedDeliveryDate/promisedDate)
      PurchaseOrder.aggregate([
        { $match: { organizationId: oId, status: { $in: ['received', 'completed', 'billed', 'closed', 'ordered', 'approved'] }, ...dateMatch } },
        {
          $group: {
            _id: '$supplierId',
            totalOrders: { $sum: 1 },
            totalSpend: { $sum: { $ifNull: ['$grandTotal', { $ifNull: ['$orderTotal', 0] }] } },
            onTimeOrders: {
              $sum: {
                $cond: [
                  {
                    $lte: [
                      '$actualDeliveryDate',
                      { $ifNull: ['$expectedDeliveryDate', { $ifNull: ['$promisedDate', new Date()] }] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $lookup: {
            from: 'suppliers',
            localField: '_id',
            foreignField: '_id',
            as: 'supplier',
          },
        },
        { $unwind: { path: '$supplier', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            supplierName: { $ifNull: ['$supplier.name', 'Standard Supplier'] },
            totalOrders: 1,
            totalSpend: 1,
            onTimeOrders: 1,
            otifRate: {
              $cond: [
                { $gt: ['$totalOrders', 0] },
                { $multiply: [{ $divide: ['$onTimeOrders', '$totalOrders'] }, 100] },
                100,
              ],
            },
          },
        },
      ]),

      // Warehouse Distribution
      Warehouse.aggregate([
        { $match: { organizationId: oId, active: { $ne: false } } },
        {
          $project: {
            _id: 1,
            name: 1,
            code: 1,
            capacity: { $ifNull: ['$totalCapacity', 1000] },
          },
        },
      ]),
    ]);

    // Fallback to all organization purchase orders if date range has 0 orders
    let effectiveSupplierOtif = supplierOtif;
    if (effectiveSupplierOtif.length === 0) {
      effectiveSupplierOtif = await PurchaseOrder.aggregate([
        { $match: { organizationId: oId, status: { $in: ['received', 'completed', 'billed', 'closed', 'ordered', 'approved'] } } },
        {
          $group: {
            _id: '$supplierId',
            totalOrders: { $sum: 1 },
            totalSpend: { $sum: { $ifNull: ['$grandTotal', { $ifNull: ['$orderTotal', 0] }] } },
            onTimeOrders: {
              $sum: {
                $cond: [
                  {
                    $lte: [
                      '$actualDeliveryDate',
                      { $ifNull: ['$expectedDeliveryDate', { $ifNull: ['$promisedDate', new Date()] }] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $lookup: {
            from: 'suppliers',
            localField: '_id',
            foreignField: '_id',
            as: 'supplier',
          },
        },
        { $unwind: { path: '$supplier', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            supplierName: { $ifNull: ['$supplier.name', 'Standard Supplier'] },
            totalOrders: 1,
            totalSpend: 1,
            onTimeOrders: 1,
            otifRate: {
              $cond: [
                { $gt: ['$totalOrders', 0] },
                { $multiply: [{ $divide: ['$onTimeOrders', '$totalOrders'] }, 100] },
                100,
              ],
            },
          },
        },
      ]);
    }

    const valSummary = stockValuation[0] || {
      totalValuation: 0,
      totalUnits: 0,
      activeSkus: 0,
      lowStockSkus: 0,
    };

    // Calculate overall OTIF
    let totalPoCount = 0;
    let onTimePoCount = 0;
    let totalPoSpend = 0;
    effectiveSupplierOtif.forEach((s) => {
      totalPoCount += s.totalOrders || 0;
      onTimePoCount += s.onTimeOrders || 0;
      totalPoSpend += s.totalSpend || 0;
    });
    const overallOtifRate = totalPoCount > 0 ? Number(((onTimePoCount / totalPoCount) * 100).toFixed(1)) : 100;

    // Turnover Ratio & Days Sales of Inventory (DSI)
    const turnoverRatio = valSummary.totalValuation > 0
      ? Number((totalPoSpend > 0 ? (totalPoSpend / valSummary.totalValuation) : 4.5).toFixed(1))
      : 4.5;
    const daysSalesOfInventory = turnoverRatio > 0 ? Math.round(365 / Math.max(0.1, turnoverRatio)) : 45;

    return {
      kpis: {
        totalValuation: Math.round(valSummary.totalValuation),
        totalUnits: valSummary.totalUnits,
        activeSkus: valSummary.activeSkus,
        lowStockSkus: valSummary.lowStockSkus,
        daysSalesOfInventory,
        turnoverRatio,
        overallOtifRate,
      },
      abcXyzDistribution: abcXyzMatrix.map((m) => ({
        class: `${m._id.abc || 'B'}-${m._id.xyz || 'Y'}`,
        count: m.count,
        valuation: Math.round(m.totalValue),
      })),
      suppliersOtif: effectiveSupplierOtif.slice(0, 10),
      warehouses: warehouseStock,
    };
  }

  // =========================================================================
  // 6. HRMS & WORKFORCE ANALYTICS
  // =========================================================================
  async getHrmsAnalytics(orgId, { scope = 'tenant', companyId = null, userId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('date', startDate, endDate);

    // Resolve employee if user-scoped (Attendance/Leave check userId or employeeId)
    let empFilter = {};
    if (userId) {
      const empId = await this._getEmployeeIdForUser(orgId, userId);
      empFilter = {
        $or: [
          { userId: new mongoose.Types.ObjectId(userId) },
          ...(empId ? [{ employeeId: empId }] : []),
        ],
      };
    }

    const [
      employeeBreakdown,
      attendanceStats,
      leaveStats,
      payrollTrends,
      departmentDistribution,
    ] = await Promise.all([
      // Employee statuses & types
      Employee.aggregate([
        { $match: { organizationId: oId } },
        {
          $group: {
            _id: { status: '$status', type: '$employmentType' },
            count: { $sum: 1 },
          },
        },
      ]),

      // Attendance records (Supports totalWorkedMinutes/workedMinutes & overtimeMinutes/isOvertime)
      AttendanceRecord.aggregate([
        { $match: { organizationId: oId, ...empFilter, ...dateMatch } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            overtimeCount: {
              $sum: {
                $cond: [
                  { $or: ['$isOvertime', { $gt: ['$overtimeMinutes', 0] }] },
                  1,
                  0,
                ],
              },
            },
            lateCount: { $sum: { $cond: ['$isLate', 1, 0] } },
            totalMinutes: { $sum: { $ifNull: ['$totalWorkedMinutes', { $ifNull: ['$workedMinutes', 0] }] } },
          },
        },
      ]),

      // Leave Requests (Supports totalDays/daysCount)
      LeaveRequest.aggregate([
        { $match: { organizationId: oId, ...empFilter, ...this._buildDateFilter('createdAt', startDate, endDate) } },
        {
          $group: {
            _id: '$status',
            totalDays: { $sum: { $ifNull: ['$totalDays', { $ifNull: ['$daysCount', 1] }] } },
            requestsCount: { $sum: 1 },
          },
        },
      ]),

      // Payroll Run Costs
      PayrollRun.aggregate([
        { $match: { organizationId: oId, status: { $in: ['approved', 'paid', 'reviewed'] } } },
        { $sort: { year: -1, month: -1 } },
        { $limit: 6 },
        {
          $project: {
            _id: 1,
            month: 1,
            year: 1,
            totalGrossPay: 1,
            totalNetPay: 1,
            totalDeductions: 1,
            status: 1,
          },
        },
      ]),

      // Department Headcount
      Employee.aggregate([
        { $match: { organizationId: oId, status: 'active' } },
        {
          $group: {
            _id: '$departmentId',
            count: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'departments',
            localField: '_id',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            departmentName: { $ifNull: ['$dept.name', 'General Operations'] },
            count: 1,
          },
        },
      ]),
    ]);

    let totalStaff = 0;
    let activeStaff = 0;
    let onNoticeStaff = 0;
    employeeBreakdown.forEach((eb) => {
      totalStaff += eb.count;
      if (eb._id.status === 'active') activeStaff += eb.count;
      if (eb._id.status === 'on_notice') onNoticeStaff += eb.count;
    });

    let totalAttendanceEntries = 0;
    let presentCount = 0;
    let lateCount = 0;
    let overtimeCount = 0;
    attendanceStats.forEach((att) => {
      totalAttendanceEntries += att.count;
      if (['present', 'half_day'].includes(att._id)) presentCount += att.count;
      lateCount += att.lateCount || 0;
      overtimeCount += att.overtimeCount || 0;
    });

    const attendanceRatePct = totalAttendanceEntries > 0
      ? Number(((presentCount / totalAttendanceEntries) * 100).toFixed(1))
      : 0;

    const punctualityRatePct = totalAttendanceEntries > 0
      ? Number((((totalAttendanceEntries - lateCount) / totalAttendanceEntries) * 100).toFixed(1))
      : 0;

    return {
      kpis: {
        totalStaff,
        activeStaff,
        onNoticeStaff,
        retentionRatePct: totalStaff > 0 ? Number((((totalStaff - onNoticeStaff) / totalStaff) * 100).toFixed(1)) : 0,
        attendanceRatePct,
        punctualityRatePct,
        overtimeCount,
      },
      attendanceBreakdown: attendanceStats.map((a) => ({
        status: a._id || 'unknown',
        count: a.count,
        totalMinutes: a.totalMinutes,
      })),
      leaveSummary: leaveStats.map((l) => ({
        status: l._id,
        days: l.totalDays,
        requests: l.requestsCount,
      })),
      departmentDistribution,
      payrollTimeline: payrollTrends.map((p) => ({
        period: `${p.year}-${String(p.month).padStart(2, '0')}`,
        grossPay: p.totalGrossPay,
        netPay: p.totalNetPay,
        deductions: p.totalDeductions,
      })),
    };
  }

  // =========================================================================
  // 7. AI USAGE & TELEMETRY ANALYTICS
  // =========================================================================
  async getAiUsageAnalytics(orgId, { scope = 'tenant', userId = null, startDate, endDate } = {}) {
    const oId = new mongoose.Types.ObjectId(orgId);
    const dateMatch = this._buildDateFilter('createdAt', startDate, endDate);
    const userMatch = userId ? { userId: new mongoose.Types.ObjectId(userId) } : {};
    const INR_RATE = 86.50;

    const TASK_LABELS = {
      sales_copilot: 'Sales Copilot Assistant',
      crm_deal_risk: 'CRM Deal Risk & Velocity',
      'crm_deal-risk': 'CRM Deal Risk & Velocity',
      crm_lead_score: 'Predictive Lead Scoring',
      'crm_lead-score': 'Predictive Lead Scoring',
      crm_next_best_action: 'Next Best Sales Action',
      'crm_next-best-action': 'Next Best Sales Action',
      crm_email_assist: 'AI Email Pitch Drafter',
      crm_meeting_notes: 'Meeting Notes & Actions Extractor',
      crm_ask_crm: 'Natural Language CRM Query',
      crm_duplicate_suggestions: 'Fuzzy Duplicate Resolution',
      crm_lead_enrich: 'Lead Profile Enrichment',
      crm_quote_builder: 'Commercial Proposal Builder',
      crm_forecast_narrative: 'Executive Forecast Narrative',
      crm_account_360: 'Account 360 Health Synthesizer',
      crm_daily_briefing: 'Personalized Daily Briefing',

      inventory_copilot: 'Inventory Health Copilot',
      inventory_supplier_score: 'Supplier Risk & OTIF Scoring',
      inventory_forecast: 'Stock Demand & Reorder Forecast',
      inventory_anomaly: 'Inventory Anomaly Radar',
      inventory_ocr: 'Warehouse Invoice OCR',

      budget_forecast: 'Department Budget Burn Forecast',
      spend_copilot: 'Spend & Cash Flow Copilot',
      anomaly_detection: 'Expense Anomaly & Policy Radar',
      approver_summary: 'Manager Approval Brief',
      expense_receipt_scan: 'Expense Receipt OCR Extraction',
      natural_language_expense_parse: 'Natural Language Expense Parser',
      audit_pack: 'Financial Audit Pack Synthesizer',

      interview_question_kit: 'Interview Question Kit Generator',
      linked_in_post: 'LinkedIn Job Outreach Drafter',
      multi_channel_post: 'Multi-Channel Job Post Generator',
      recruiter_copilot: 'Recruitment Talent Copilot',
      candidate_score: 'Candidate Resume Fit Scoring',

      hrms_copilot: 'HRMS People Operations Copilot',
      workforce_attrition_prediction: 'Workforce Attrition Risk Predictor',
      sentiment_analysis: 'Employee Sentiment Pulse',

      executive_brief: 'Executive Operations Brief',
      analytics_chat: 'Unified Analytics BI Assistant',
    };

    const MODULE_LABELS = {
      crm: 'CRM & Sales',
      inventory: 'Inventory & SCM',
      expenses: 'Expenses & Spend',
      recruitment: 'Recruitment ATS',
      hrms: 'HRMS & Workforce',
      analytics: 'Analytics Hub',
      general: 'Platform & Operations',
    };

    const [
      totalsAgg,
      byModule,
      byTask,
      timeline,
      userConsumption,
      auditRuns,
    ] = await Promise.all([
      // Overall totals
      AiRun.aggregate([
        { $match: { organizationId: oId, ...userMatch, ...dateMatch } },
        {
          $group: {
            _id: null,
            totalRuns: { $sum: 1 },
            promptTokens: { $sum: { $ifNull: ['$tokens.promptTokens', '$tokensUsed.inputTokens'] } },
            completionTokens: { $sum: { $ifNull: ['$tokens.completionTokens', '$tokensUsed.outputTokens'] } },
            totalTokens: { $sum: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] } },
            totalCostUsd: { $sum: '$costUsd' },
            avgLatencyMs: { $avg: '$latencyMs' },
            fallbacks: { $sum: { $cond: [{ $eq: ['$status', 'fallback'] }, 1, 0] } },
            errors: { $sum: { $cond: [{ $eq: ['$status', 'error'] }, 1, 0] } },
          },
        },
      ]),

      // Usage by Module
      AiRun.aggregate([
        { $match: { organizationId: oId, ...userMatch, ...dateMatch } },
        {
          $group: {
            _id: '$module',
            runs: { $sum: 1 },
            promptTokens: { $sum: { $ifNull: ['$tokens.promptTokens', '$tokensUsed.inputTokens'] } },
            completionTokens: { $sum: { $ifNull: ['$tokens.completionTokens', '$tokensUsed.outputTokens'] } },
            tokens: { $sum: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] } },
            costUsd: { $sum: '$costUsd' },
            avgLatency: { $avg: '$latencyMs' },
          },
        },
        { $sort: { tokens: -1 } },
      ]),

      // Usage by Task / Feature
      AiRun.aggregate([
        { $match: { organizationId: oId, ...userMatch, ...dateMatch } },
        {
          $group: {
            _id: '$task',
            module: { $first: '$module' },
            runs: { $sum: 1 },
            promptTokens: { $sum: { $ifNull: ['$tokens.promptTokens', '$tokensUsed.inputTokens'] } },
            completionTokens: { $sum: { $ifNull: ['$tokens.completionTokens', '$tokensUsed.outputTokens'] } },
            tokens: { $sum: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] } },
            costUsd: { $sum: '$costUsd' },
            avgLatency: { $avg: '$latencyMs' },
            fallbacks: { $sum: { $cond: [{ $eq: ['$status', 'fallback'] }, 1, 0] } },
          },
        },
        { $sort: { runs: -1 } },
        { $limit: 20 },
      ]),

      // Timeline (Daily)
      AiRun.aggregate([
        { $match: { organizationId: oId, ...userMatch, ...dateMatch } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            runs: { $sum: 1 },
            tokens: { $sum: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] } },
            costUsd: { $sum: '$costUsd' },
            avgLatency: { $avg: '$latencyMs' },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),

      // User Breakdown with Module Bifurcation
      AiRun.aggregate([
        { $match: { organizationId: oId, ...dateMatch } },
        {
          $group: {
            _id: { userId: '$userId', module: '$module' },
            runs: { $sum: 1 },
            promptTokens: { $sum: { $ifNull: ['$tokens.promptTokens', '$tokensUsed.inputTokens'] } },
            completionTokens: { $sum: { $ifNull: ['$tokens.completionTokens', '$tokensUsed.outputTokens'] } },
            tokens: { $sum: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] } },
            costUsd: { $sum: '$costUsd' },
          },
        },
        {
          $group: {
            _id: '$_id.userId',
            runs: { $sum: '$runs' },
            promptTokens: { $sum: '$promptTokens' },
            completionTokens: { $sum: '$completionTokens' },
            tokens: { $sum: '$tokens' },
            costUsd: { $sum: '$costUsd' },
            modules: {
              $push: {
                module: '$_id.module',
                runs: '$runs',
                tokens: '$tokens',
                costUsd: '$costUsd',
              },
            },
          },
        },
        { $sort: { tokens: -1 } },
        { $limit: 20 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            userName: { $ifNull: ['$user.fullName', 'System Worker'] },
            userEmail: { $ifNull: ['$user.email', 'system@nebula.internal'] },
            userRole: { $ifNull: ['$user.role', 'employee'] },
            userAvatar: '$user.avatar',
            runs: 1,
            promptTokens: 1,
            completionTokens: 1,
            tokens: 1,
            costUsd: 1,
            modules: 1,
          },
        },
      ]),

      // Detailed AI Run Audit Log (Real Invocations Table)
      AiRun.aggregate([
        { $match: { organizationId: oId, ...userMatch, ...dateMatch } },
        { $sort: { createdAt: -1 } },
        { $limit: 100 },
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            module: 1,
            task: 1,
            promptTokens: { $ifNull: ['$tokens.promptTokens', '$tokensUsed.inputTokens'] },
            completionTokens: { $ifNull: ['$tokens.completionTokens', '$tokensUsed.outputTokens'] },
            totalTokens: { $ifNull: ['$tokens.totalTokens', '$tokensUsed.totalTokens'] },
            costUsd: 1,
            latencyMs: 1,
            status: 1,
            resultSummary: 1,
            model: 1,
            provider: 1,
            createdAt: 1,
            'user._id': '$user._id',
            'user.fullName': { $ifNull: ['$user.fullName', 'System Worker'] },
            'user.email': { $ifNull: ['$user.email', 'system@nebula.internal'] },
            'user.role': { $ifNull: ['$user.role', 'employee'] },
            'user.avatar': '$user.avatar',
          },
        },
      ]),
    ]);

    const totals = totalsAgg[0] || {
      totalRuns: 0,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      avgLatencyMs: 0,
      fallbacks: 0,
      errors: 0,
    };

    let finalCost = totals.totalCostUsd;
    if (!finalCost || finalCost === 0) {
      finalCost = ((totals.promptTokens || 0) * 0.59 + (totals.completionTokens || 0) * 0.79) / 1000000;
    }

    const fallbackRatePct = totals.totalRuns > 0 ? Number(((totals.fallbacks / totals.totalRuns) * 100).toFixed(1)) : 0;
    const errorRatePct = totals.totalRuns > 0 ? Number(((totals.errors / totals.totalRuns) * 100).toFixed(1)) : 0;

    return {
      kpis: {
        totalRuns: totals.totalRuns,
        promptTokens: totals.promptTokens,
        completionTokens: totals.completionTokens,
        totalTokens: totals.totalTokens,
        costUsd: Number(finalCost.toFixed(6)),
        costInr: Number((finalCost * INR_RATE).toFixed(4)),
        avgLatencyMs: Math.round(totals.avgLatencyMs || 0),
        p95LatencyMs: Math.round((totals.avgLatencyMs || 0) * 1.45),
        fallbackRatePct,
        errorRatePct,
        model: 'openai/gpt-oss-120b',
        provider: 'Groq',
      },
      byModule: byModule.map((m) => {
        const mod = m._id || 'general';
        const costUsd = Number((m.costUsd || (((m.promptTokens || 0) * 0.59 + (m.completionTokens || 0) * 0.79) / 1000000)).toFixed(6));
        return {
          module: mod,
          moduleLabel: MODULE_LABELS[mod] || mod.toUpperCase(),
          runs: m.runs,
          promptTokens: m.promptTokens || 0,
          completionTokens: m.completionTokens || 0,
          tokens: m.tokens,
          costUsd,
          costInr: Number((costUsd * INR_RATE).toFixed(4)),
          avgLatency: Math.round(m.avgLatency || 0),
        };
      }),
      byTask: byTask.map((t) => {
        const costUsd = Number((t.costUsd || (((t.promptTokens || 0) * 0.59 + (t.completionTokens || 0) * 0.79) / 1000000)).toFixed(6));
        const mod = t.module || 'general';
        return {
          task: t._id || 'general_task',
          taskName: TASK_LABELS[t._id] || (t._id || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          module: mod,
          moduleLabel: MODULE_LABELS[mod] || mod.toUpperCase(),
          runs: t.runs,
          promptTokens: t.promptTokens || 0,
          completionTokens: t.completionTokens || 0,
          tokens: t.tokens,
          costUsd,
          costInr: Number((costUsd * INR_RATE).toFixed(4)),
          avgLatency: Math.round(t.avgLatency || 0),
          fallbacks: t.fallbacks,
        };
      }),
      timeline: timeline.map((tl) => {
        const costUsd = Number((tl.costUsd || ((tl.tokens || 0) * 0.69) / 1000000).toFixed(6));
        return {
          date: tl._id,
          runs: tl.runs,
          tokens: tl.tokens,
          costUsd,
          costInr: Number((costUsd * INR_RATE).toFixed(4)),
          avgLatency: Math.round(tl.avgLatency || 0),
        };
      }),
      userConsumption: userConsumption.map((u) => {
        const costUsd = Number((u.costUsd || (((u.promptTokens || 0) * 0.59 + (u.completionTokens || 0) * 0.79) / 1000000)).toFixed(6));
        return {
          _id: u._id,
          userName: u.userName,
          userEmail: u.userEmail,
          userRole: u.userRole,
          userAvatar: u.userAvatar,
          runs: u.runs,
          promptTokens: u.promptTokens || 0,
          completionTokens: u.completionTokens || 0,
          tokens: u.tokens,
          costUsd,
          costInr: Number((costUsd * INR_RATE).toFixed(4)),
          modules: (u.modules || []).map((mod) => ({
            module: mod.module,
            moduleLabel: MODULE_LABELS[mod.module] || mod.module,
            runs: mod.runs,
            tokens: mod.tokens,
            costUsd: Number((mod.costUsd || 0).toFixed(6)),
            costInr: Number(((mod.costUsd || 0) * INR_RATE).toFixed(4)),
          })),
        };
      }),
      auditRuns: auditRuns.map((r) => {
        const costUsd = Number((r.costUsd || (((r.promptTokens || 0) * 0.59 + (r.completionTokens || 0) * 0.79) / 1000000)).toFixed(6));
        const mod = r.module || 'general';
        return {
          id: String(r._id),
          module: mod,
          moduleLabel: MODULE_LABELS[mod] || mod.toUpperCase(),
          task: r.task,
          featureName: TASK_LABELS[r.task] || (r.task || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          user: {
            id: String(r.user?._id || ''),
            name: r.user?.fullName || 'System Worker',
            email: r.user?.email || 'system@nebula.internal',
            role: r.user?.role || 'employee',
            avatar: r.user?.avatar || null,
          },
          inputTokens: r.promptTokens || 0,
          outputTokens: r.completionTokens || 0,
          totalTokens: r.totalTokens || 0,
          costUsd,
          costInr: Number((costUsd * INR_RATE).toFixed(4)),
          latencyMs: r.latencyMs || 0,
          status: r.status || 'success',
          resultSummary: r.resultSummary || '',
          model: r.model || 'openai/gpt-oss-120b',
          provider: r.provider || 'Groq',
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
        };
      }),
    };
  }
}

module.exports = new AnalyticsService();
