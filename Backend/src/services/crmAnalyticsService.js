const mongoose = require('mongoose');
const Deal = require('../models/Deal');
const Lead = require('../models/Lead');
const User = require('../models/User');
const SalesTarget = require('../models/SalesTarget');
const SalesTeam = require('../models/SalesTeam');
const emailService = require('./emailService');

class CrmAnalyticsService {
  /**
   * Helper: Resolve Date Range from period string or custom dates
   */
  resolveDateRange(period = 'this_month', customStart = null, customEnd = null) {
    const now = new Date();
    let startDate = null;
    let endDate = null;

    switch (period) {
      case 'this_week': {
        const dayOfWeek = now.getUTCDay();
        const diffToMonday = (dayOfWeek + 6) % 7;
        startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diffToMonday, 0, 0, 0));
        endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diffToMonday + 7, 23, 59, 59, 999));
        break;
      }
      case 'this_month': {
        startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
        endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
        break;
      }
      case 'this_quarter': {
        const quarterMonth = Math.floor(now.getUTCMonth() / 3) * 3;
        startDate = new Date(Date.UTC(now.getUTCFullYear(), quarterMonth, 1, 0, 0, 0));
        endDate = new Date(Date.UTC(now.getUTCFullYear(), quarterMonth + 3, 0, 23, 59, 59, 999));
        break;
      }
      case 'this_year': {
        startDate = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0));
        endDate = new Date(Date.UTC(now.getUTCFullYear(), 11, 31, 23, 59, 59, 999));
        break;
      }
      case 'custom': {
        if (customStart) startDate = new Date(customStart);
        if (customEnd) endDate = new Date(customEnd);
        break;
      }
      case 'all':
      default: {
        startDate = null;
        endDate = null;
        break;
      }
    }

    return { startDate, endDate, period };
  }

  /**
   * Helper: Build Base Match Query for Deals
   */
  buildDealFilter(organizationId, filters = {}) {
    const orgOid = typeof organizationId === 'string' ? new mongoose.Types.ObjectId(organizationId) : organizationId;
    const match = {
      organizationId: orgOid,
      isDeleted: false,
    };

    if (filters.salesperson) {
      match.salesperson = typeof filters.salesperson === 'string' ? new mongoose.Types.ObjectId(filters.salesperson) : filters.salesperson;
    }

    if (filters.salesTeamId) {
      match.salesTeamId = typeof filters.salesTeamId === 'string' ? new mongoose.Types.ObjectId(filters.salesTeamId) : filters.salesTeamId;
    }

    if (filters.pipelineId) {
      match.pipelineId = typeof filters.pipelineId === 'string' ? new mongoose.Types.ObjectId(filters.pipelineId) : filters.pipelineId;
    }

    if (filters.stages && Array.isArray(filters.stages) && filters.stages.length > 0) {
      match.stage = { $in: filters.stages };
    }

    if (filters.minAmount !== undefined && filters.minAmount !== null && filters.minAmount !== '') {
      match.amount = match.amount || {};
      match.amount.$gte = Number(filters.minAmount);
    }

    if (filters.maxAmount !== undefined && filters.maxAmount !== null && filters.maxAmount !== '') {
      match.amount = match.amount || {};
      match.amount.$lte = Number(filters.maxAmount);
    }

    return match;
  }

  // ─────────────────────────────────────────────────────────────
  // 1. WEIGHTED FORECAST (COMMIT / BEST CASE / PIPELINE)
  // ─────────────────────────────────────────────────────────────
  async getWeightedForecast(organizationId, filters = {}) {
    const match = this.buildDealFilter(organizationId, filters);
    const { startDate, endDate } = this.resolveDateRange(filters.period, filters.startDate, filters.endDate);

    const deals = await Deal.find(match)
      .populate('salesperson', 'fullName email')
      .populate('salesTeamId', 'name')
      .populate('companyId', 'name')
      .lean();

    // Categorization rules:
    // commit: stage === 'negotiation' || probability >= 70
    // best_case: stage in ['proposal', 'negotiation'] || probability >= 40
    // pipeline: open deals (not in ['won', 'lost'])
    // closed_won: stage === 'won' (optionally filtered by wonAt within date range)
    let totalPipelineAmount = 0;
    let totalWeightedPipeline = 0;
    let pipelineCount = 0;

    let totalCommitAmount = 0;
    let totalWeightedCommit = 0;
    let commitCount = 0;

    let totalBestCaseAmount = 0;
    let totalWeightedBestCase = 0;
    let bestCaseCount = 0;

    let totalWonAmount = 0;
    let wonCount = 0;

    const timelineMap = {};
    const repMap = {};
    const teamMap = {};

    deals.forEach((deal) => {
      const amount = Number(deal.amount) || 0;
      const prob = Number(deal.probability) || 0;
      const weighted = Math.round(amount * (prob / 100) * 100) / 100;
      const stage = deal.stage;

      // Check date bounds for closed deals
      let inDateRange = true;
      if (startDate || endDate) {
        const checkDate = stage === 'won' ? (deal.wonAt || deal.updatedAt) : (deal.expectedCloseDate || deal.createdAt);
        if (checkDate) {
          const d = new Date(checkDate);
          if (startDate && d < startDate) inDateRange = false;
          if (endDate && d > endDate) inDateRange = false;
        }
      }

      if (!inDateRange) return;

      // Extract month key (YYYY-MM)
      const targetDate = stage === 'won' ? (deal.wonAt || deal.updatedAt) : (deal.expectedCloseDate || deal.createdAt);
      const monthKey = targetDate ? new Date(targetDate).toISOString().substring(0, 7) : 'Unscheduled';

      if (!timelineMap[monthKey]) {
        timelineMap[monthKey] = {
          month: monthKey,
          commit: 0,
          bestCase: 0,
          pipeline: 0,
          weightedTotal: 0,
          closedWon: 0,
          dealCount: 0,
        };
      }
      timelineMap[monthKey].dealCount++;

      // Rep grouping
      const repKey = deal.salesperson?._id ? String(deal.salesperson._id) : 'unassigned';
      if (!repMap[repKey]) {
        repMap[repKey] = {
          repId: repKey,
          repName: deal.salesperson?.fullName || 'Unassigned',
          repEmail: deal.salesperson?.email || '',
          dealCount: 0,
          commitAmount: 0,
          bestCaseAmount: 0,
          pipelineAmount: 0,
          weightedAmount: 0,
          closedWonAmount: 0,
        };
      }
      repMap[repKey].dealCount++;

      // Team grouping
      const teamKey = deal.salesTeamId?._id ? String(deal.salesTeamId._id) : 'unassigned_team';
      if (!teamMap[teamKey]) {
        teamMap[teamKey] = {
          teamId: teamKey,
          teamName: deal.salesTeamId?.name || 'General / No Team',
          dealCount: 0,
          pipelineAmount: 0,
          weightedAmount: 0,
          closedWonAmount: 0,
        };
      }
      teamMap[teamKey].dealCount++;

      if (stage === 'won') {
        totalWonAmount += amount;
        wonCount++;
        timelineMap[monthKey].closedWon += amount;
        repMap[repKey].closedWonAmount += amount;
        teamMap[teamKey].closedWonAmount += amount;
      } else if (stage !== 'lost') {
        // Open deal in pipeline
        totalPipelineAmount += amount;
        totalWeightedPipeline += weighted;
        pipelineCount++;

        timelineMap[monthKey].pipeline += amount;
        timelineMap[monthKey].weightedTotal += weighted;
        repMap[repKey].pipelineAmount += amount;
        repMap[repKey].weightedAmount += weighted;
        teamMap[teamKey].pipelineAmount += amount;
        teamMap[teamKey].weightedAmount += weighted;

        // Check commit
        if (stage === 'negotiation' || prob >= 70) {
          totalCommitAmount += amount;
          totalWeightedCommit += weighted;
          commitCount++;
          timelineMap[monthKey].commit += amount;
          repMap[repKey].commitAmount += amount;
        }

        // Check best case
        if (['proposal', 'negotiation'].includes(stage) || prob >= 40) {
          totalBestCaseAmount += amount;
          totalWeightedBestCase += weighted;
          bestCaseCount++;
          timelineMap[monthKey].bestCase += amount;
          repMap[repKey].bestCaseAmount += amount;
        }
      }
    });

    const timeline = Object.values(timelineMap).sort((a, b) => a.month.localeCompare(b.month));
    const byRep = Object.values(repMap).sort((a, b) => b.weightedAmount - a.weightedAmount);
    const byTeam = Object.values(teamMap).sort((a, b) => b.weightedAmount - a.weightedAmount);

    return {
      summary: {
        totalPipelineAmount: Math.round(totalPipelineAmount * 100) / 100,
        totalWeightedPipeline: Math.round(totalWeightedPipeline * 100) / 100,
        pipelineCount,
        totalCommitAmount: Math.round(totalCommitAmount * 100) / 100,
        totalWeightedCommit: Math.round(totalWeightedCommit * 100) / 100,
        commitCount,
        totalBestCaseAmount: Math.round(totalBestCaseAmount * 100) / 100,
        totalWeightedBestCase: Math.round(totalWeightedBestCase * 100) / 100,
        bestCaseCount,
        closedWonAmount: Math.round(totalWonAmount * 100) / 100,
        wonCount,
        totalProjectedRevenue: Math.round((totalWonAmount + totalWeightedPipeline) * 100) / 100,
      },
      timeline,
      byRep,
      byTeam,
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 2. QUOTA VS ATTAINMENT PER REP / TEAM
  // ─────────────────────────────────────────────────────────────
  async getQuotaVsAttainment(organizationId, filters = {}) {
    const orgOid = typeof organizationId === 'string' ? new mongoose.Types.ObjectId(organizationId) : organizationId;
    const { period = 'this_month' } = filters;

    const targetFilter = { organizationId: orgOid, isDeleted: false };
    if (filters.period && filters.period !== 'all') {
      targetFilter.period = filters.period;
    }

    const [targets, teams, deals] = await Promise.all([
      SalesTarget.find(targetFilter).populate('employeeId', 'fullName email role').lean(),
      SalesTeam.find({ organizationId: orgOid, isDeleted: false })
        .populate('leaderId', 'fullName email')
        .populate('memberIds', 'fullName email')
        .lean(),
      Deal.find({ organizationId: orgOid, isDeleted: false }).lean(),
    ]);

    // Build open pipeline & won amount per rep
    const repPerformance = {};
    deals.forEach((d) => {
      const repId = d.salesperson ? String(d.salesperson) : 'unassigned';
      if (!repPerformance[repId]) {
        repPerformance[repId] = { won: 0, pipeline: 0, wonCount: 0, pipelineCount: 0 };
      }
      const amount = Number(d.amount) || 0;
      if (d.stage === 'won') {
        repPerformance[repId].won += amount;
        repPerformance[repId].wonCount++;
      } else if (d.stage !== 'lost') {
        repPerformance[repId].pipeline += amount;
        repPerformance[repId].pipelineCount++;
      }
    });

    let totalOrgQuota = 0;
    let totalOrgAchieved = 0;
    let repsOnTrackCount = 0;

    const repAttainmentList = targets.map((t) => {
      const repId = t.employeeId?._id ? String(t.employeeId._id) : '';
      const perf = repPerformance[repId] || { won: 0, pipeline: 0, wonCount: 0, pipelineCount: 0 };
      const quota = Number(t.targetAmount) || 0;
      const achieved = perf.won || Number(t.achievedAmount) || 0;
      const attainmentPercent = quota > 0 ? Math.round((achieved / quota) * 1000) / 10 : 0;
      const gap = Math.max(0, quota - achieved);

      let status = 'behind';
      if (attainmentPercent >= 100) {
        status = 'exceeded';
        repsOnTrackCount++;
      } else if (attainmentPercent >= 75) {
        status = 'on_track';
        repsOnTrackCount++;
      } else if (attainmentPercent >= 40) {
        status = 'at_risk';
      }

      totalOrgQuota += quota;
      totalOrgAchieved += achieved;

      return {
        targetId: t._id,
        employeeId: repId,
        fullName: t.employeeId?.fullName || 'Sales Rep',
        email: t.employeeId?.email || '',
        period: t.period,
        quota,
        achieved,
        attainmentPercent,
        gap,
        openPipeline: perf.pipeline,
        status,
        commissionEarned: t.commissionEarned || 0,
        currency: t.currency || 'USD',
      };
    });

    // Team Rollup
    const teamAttainmentList = teams.map((team) => {
      const memberIdStrs = (team.memberIds || []).map((m) => String(m._id || m));
      let teamQuota = 0;
      let teamAchieved = 0;
      let teamPipeline = 0;

      memberIdStrs.forEach((mId) => {
        const repTarget = targets.find((t) => String(t.employeeId?._id || t.employeeId) === mId);
        if (repTarget) teamQuota += Number(repTarget.targetAmount) || 0;
        const perf = repPerformance[mId];
        if (perf) {
          teamAchieved += perf.won;
          teamPipeline += perf.pipeline;
        }
      });

      // Also account for deals assigned directly to salesTeamId
      deals.forEach((d) => {
        if (d.salesTeamId && String(d.salesTeamId) === String(team._id)) {
          if (!memberIdStrs.includes(String(d.salesperson))) {
            const amount = Number(d.amount) || 0;
            if (d.stage === 'won') teamAchieved += amount;
            else if (d.stage !== 'lost') teamPipeline += amount;
          }
        }
      });

      const teamAttainmentPercent = teamQuota > 0 ? Math.round((teamAchieved / teamQuota) * 1000) / 10 : 0;
      const teamGap = Math.max(0, teamQuota - teamAchieved);

      return {
        teamId: team._id,
        teamName: team.name,
        leaderName: team.leaderId?.fullName || 'Unassigned',
        memberCount: team.memberIds?.length || 0,
        quota: teamQuota,
        achieved: teamAchieved,
        attainmentPercent: teamAttainmentPercent,
        gap: teamGap,
        openPipeline: teamPipeline,
        status: teamAttainmentPercent >= 100 ? 'exceeded' : teamAttainmentPercent >= 75 ? 'on_track' : 'at_risk',
      };
    });

    const overallAttainment = totalOrgQuota > 0 ? Math.round((totalOrgAchieved / totalOrgQuota) * 1000) / 10 : 0;

    return {
      summary: {
        totalQuota: totalOrgQuota,
        totalAchieved: totalOrgAchieved,
        overallAttainmentPercent: overallAttainment,
        totalRepsCount: repAttainmentList.length,
        repsOnTrackCount,
      },
      repAttainment: repAttainmentList.sort((a, b) => b.attainmentPercent - a.attainmentPercent),
      teamAttainment: teamAttainmentList.sort((a, b) => b.attainmentPercent - a.attainmentPercent),
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 3. FUNNEL CONVERSION & STAGE VELOCITY (FROM STAGEHISTORY)
  // ─────────────────────────────────────────────────────────────
  async getFunnelAndVelocity(organizationId, filters = {}) {
    const match = this.buildDealFilter(organizationId, filters);
    const deals = await Deal.find(match).lean();

    const STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won'];

    // Stage order mapping
    const stageOrderMap = {};
    STAGES.forEach((s, idx) => { stageOrderMap[s] = idx; });

    // Funnel counts and values
    const funnelStageMap = {};
    STAGES.forEach((stage) => {
      funnelStageMap[stage] = {
        stage,
        count: 0,
        totalAmount: 0,
        dropOffCount: 0,
      };
    });

    // Velocity metrics per stage
    const velocityMap = {};
    STAGES.forEach((stage) => {
      velocityMap[stage] = {
        stage,
        totalDurationSeconds: 0,
        sampleCount: 0,
        stalledCount: 0,
      };
    });

    let totalWonCycleDays = 0;
    let wonCycleSampleCount = 0;
    let totalLostCycleDays = 0;
    let lostCycleSampleCount = 0;

    const now = Date.now();

    deals.forEach((deal) => {
      const currentStage = deal.stage;
      const history = Array.isArray(deal.stageHistory) ? deal.stageHistory : [];
      const amount = Number(deal.amount) || 0;

      // Determine which stages this deal touched
      const stagesReached = new Set();
      if (stageOrderMap[currentStage] !== undefined) {
        // Add all stages up to currentStage in linear progression
        for (let i = 0; i <= stageOrderMap[currentStage]; i++) {
          stagesReached.add(STAGES[i]);
        }
      }

      // Also inspect historical transitions
      history.forEach((h) => {
        if (h.fromStage && stageOrderMap[h.fromStage] !== undefined) stagesReached.add(h.fromStage);
        if (h.toStage && stageOrderMap[h.toStage] !== undefined) stagesReached.add(h.toStage);
      });

      // Always at least touched 'new'
      stagesReached.add('new');

      stagesReached.forEach((stg) => {
        if (funnelStageMap[stg]) {
          funnelStageMap[stg].count++;
          funnelStageMap[stg].totalAmount += amount;
        }
      });

      if (currentStage === 'lost') {
        // Last recorded stage before loss
        const lastStg = history.length > 0 ? (history[history.length - 1].fromStage || 'new') : 'new';
        if (funnelStageMap[lastStg]) {
          funnelStageMap[lastStg].dropOffCount++;
        }
      }

      // Compute velocity per stage from stageHistory
      history.forEach((entry) => {
        const fromStg = entry.fromStage;
        const dur = Number(entry.durationSeconds) || 0;
        if (fromStg && velocityMap[fromStg] && dur > 0) {
          velocityMap[fromStg].totalDurationSeconds += dur;
          velocityMap[fromStg].sampleCount++;
        }
      });

      // Measure current stage dwell time
      if (velocityMap[currentStage] && currentStage !== 'won' && currentStage !== 'lost') {
        const lastChange = history.length > 0 ? new Date(history[history.length - 1].changedAt).getTime() : new Date(deal.createdAt).getTime();
        const currentDwellSec = Math.max(0, Math.floor((now - lastChange) / 1000));
        velocityMap[currentStage].totalDurationSeconds += currentDwellSec;
        velocityMap[currentStage].sampleCount++;
        // If in stage for > 14 days, mark as stalled
        if (currentDwellSec > 14 * 86400) {
          velocityMap[currentStage].stalledCount++;
        }
      }

      // End-to-end sales cycle duration
      const createdAtMs = new Date(deal.createdAt).getTime();
      if (currentStage === 'won') {
        const wonAtMs = deal.wonAt ? new Date(deal.wonAt).getTime() : new Date(deal.updatedAt).getTime();
        const cycleDays = Math.max(0, (wonAtMs - createdAtMs) / (1000 * 86400));
        totalWonCycleDays += cycleDays;
        wonCycleSampleCount++;
      } else if (currentStage === 'lost') {
        const lostAtMs = new Date(deal.updatedAt).getTime();
        const cycleDays = Math.max(0, (lostAtMs - createdAtMs) / (1000 * 86400));
        totalLostCycleDays += cycleDays;
        lostCycleSampleCount++;
      }
    });

    // Assemble funnel array with conversion rates
    const initialCount = funnelStageMap['new']?.count || (deals.length > 0 ? deals.length : 1);
    const funnel = STAGES.map((stg, idx) => {
      const item = funnelStageMap[stg];
      const prevCount = idx === 0 ? item.count : (funnelStageMap[STAGES[idx - 1]]?.count || item.count);
      const conversionFromPrevious = prevCount > 0 ? Math.round((item.count / prevCount) * 1000) / 10 : 100;
      const conversionFromFirst = initialCount > 0 ? Math.round((item.count / initialCount) * 1000) / 10 : 0;
      const dropOffRate = item.count > 0 ? Math.round((item.dropOffCount / item.count) * 1000) / 10 : 0;

      return {
        stage: stg,
        count: item.count,
        totalAmount: Math.round(item.totalAmount * 100) / 100,
        conversionFromPrevious,
        conversionFromFirst,
        dropOffCount: item.dropOffCount,
        dropOffRate,
      };
    });

    // Assemble velocity array
    let maxAvgDurationDays = 0;
    let bottleneckStage = 'qualification';

    const stageVelocity = STAGES.filter((s) => s !== 'won').map((stg) => {
      const v = velocityMap[stg];
      const avgSeconds = v.sampleCount > 0 ? v.totalDurationSeconds / v.sampleCount : 0;
      const avgDays = Math.round((avgSeconds / 86400) * 10) / 10;
      const avgHours = Math.round((avgSeconds / 3600) * 10) / 10;

      if (avgDays > maxAvgDurationDays) {
        maxAvgDurationDays = avgDays;
        bottleneckStage = stg;
      }

      return {
        stage: stg,
        averageDays: avgDays,
        averageHours: avgHours,
        sampleCount: v.sampleCount,
        stalledCount: v.stalledCount,
      };
    });

    const avgSalesCycleDays = wonCycleSampleCount > 0 ? Math.round((totalWonCycleDays / wonCycleSampleCount) * 10) / 10 : 0;
    const avgTimeToLossDays = lostCycleSampleCount > 0 ? Math.round((totalLostCycleDays / lostCycleSampleCount) * 10) / 10 : 0;
    const wonCount = funnelStageMap['won']?.count || 0;
    const overallFunnelConversionRate = initialCount > 0 ? Math.round((wonCount / initialCount) * 1000) / 10 : 0;

    return {
      funnel,
      stageVelocity,
      summary: {
        totalDealsAnalyzed: deals.length,
        overallFunnelConversionRate,
        avgSalesCycleDays,
        avgTimeToLossDays,
        bottleneckStage,
        bottleneckDurationDays: maxAvgDurationDays,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 4. WIN / LOSS BY REASON / SOURCE / COMPETITOR
  // ─────────────────────────────────────────────────────────────
  async getWinLossAnalysis(organizationId, filters = {}) {
    const match = this.buildDealFilter(organizationId, filters);
    const deals = await Deal.find(match).populate('companyId', 'name').lean();

    // Query leads to get acquisition sources
    const leads = await Lead.find({ organizationId: match.organizationId, isDeleted: false })
      .select('leadName source')
      .lean();
    const leadSourceMap = {};
    leads.forEach((l) => {
      if (l.leadName) leadSourceMap[l.leadName.toLowerCase()] = l.source || 'other';
    });

    let wonCount = 0;
    let wonRevenue = 0;
    let lostCount = 0;
    let lostRevenue = 0;

    const reasonMap = {};
    const competitorMap = {};
    const sourceMap = {};
    const sizeTierMap = {
      small: { tier: 'Under $10k', wonCount: 0, lostCount: 0, wonRevenue: 0, lostRevenue: 0 },
      mid: { tier: '$10k - $50k', wonCount: 0, lostCount: 0, wonRevenue: 0, lostRevenue: 0 },
      enterprise: { tier: 'Above $50k', wonCount: 0, lostCount: 0, wonRevenue: 0, lostRevenue: 0 },
    };

    deals.forEach((d) => {
      const stage = d.stage;
      if (stage !== 'won' && stage !== 'lost') return;

      const amount = Number(d.amount) || 0;
      const isWon = stage === 'won';

      // Infer source from company, tags, or default
      let source = 'other';
      if (d.tags && Array.isArray(d.tags)) {
        const found = d.tags.find((t) => ['website', 'referral', 'cold_call', 'social', 'event', 'inbound'].includes(t.toLowerCase()));
        if (found) source = found.toLowerCase();
      }
      if (source === 'other' && d.dealName) {
        const key = d.dealName.toLowerCase();
        for (const [leadName, src] of Object.entries(leadSourceMap)) {
          if (key.includes(leadName)) {
            source = src;
            break;
          }
        }
      }

      if (!sourceMap[source]) {
        sourceMap[source] = { source, wonCount: 0, lostCount: 0, wonRevenue: 0, lostRevenue: 0 };
      }

      // Size tier classification
      let sizeKey = 'small';
      if (amount >= 50000) sizeKey = 'enterprise';
      else if (amount >= 10000) sizeKey = 'mid';

      if (isWon) {
        wonCount++;
        wonRevenue += amount;
        sourceMap[source].wonCount++;
        sourceMap[source].wonRevenue += amount;
        sizeTierMap[sizeKey].wonCount++;
        sizeTierMap[sizeKey].wonRevenue += amount;
      } else {
        lostCount++;
        lostRevenue += amount;
        sourceMap[source].lostCount++;
        sourceMap[source].lostRevenue += amount;
        sizeTierMap[sizeKey].lostCount++;
        sizeTierMap[sizeKey].lostRevenue += amount;

        // Reason breakdown
        const reason = d.lostReason?.trim() || 'Unspecified / Stalled';
        if (!reasonMap[reason]) {
          reasonMap[reason] = { reason, count: 0, totalAmount: 0 };
        }
        reasonMap[reason].count++;
        reasonMap[reason].totalAmount += amount;

        // Competitor breakdown
        const competitor = d.competitor?.trim() || 'None / Unknown';
        if (!competitorMap[competitor]) {
          competitorMap[competitor] = { competitor, count: 0, totalAmount: 0 };
        }
        competitorMap[competitor].count++;
        competitorMap[competitor].totalAmount += amount;
      }
    });

    const totalClosed = wonCount + lostCount;
    const winRate = totalClosed > 0 ? Math.round((wonCount / totalClosed) * 1000) / 10 : 0;

    const byReason = Object.values(reasonMap)
      .map((r) => ({
        ...r,
        percentOfLost: lostCount > 0 ? Math.round((r.count / lostCount) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const byCompetitor = Object.values(competitorMap)
      .map((c) => ({
        ...c,
        percentOfLostRevenue: lostRevenue > 0 ? Math.round((c.totalAmount / lostRevenue) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    const bySource = Object.values(sourceMap)
      .map((s) => {
        const closed = s.wonCount + s.lostCount;
        return {
          ...s,
          totalClosed: closed,
          winRate: closed > 0 ? Math.round((s.wonCount / closed) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.wonRevenue - a.wonRevenue);

    const bySizeTier = Object.values(sizeTierMap).map((st) => {
      const closed = st.wonCount + st.lostCount;
      return {
        ...st,
        totalClosed: closed,
        winRate: closed > 0 ? Math.round((st.wonCount / closed) * 1000) / 10 : 0,
      };
    });

    return {
      summary: {
        wonCount,
        wonRevenue: Math.round(wonRevenue * 100) / 100,
        lostCount,
        lostRevenue: Math.round(lostRevenue * 100) / 100,
        totalClosed,
        winRate,
      },
      byReason,
      byCompetitor,
      bySource,
      bySizeTier,
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 5. SALES LEADERBOARD
  // ─────────────────────────────────────────────────────────────
  async getLeaderboard(organizationId, filters = {}) {
    const orgOid = typeof organizationId === 'string' ? new mongoose.Types.ObjectId(organizationId) : organizationId;
    const match = this.buildDealFilter(organizationId, filters);

    const [deals, targets, users] = await Promise.all([
      Deal.find(match).populate('salesperson', 'fullName email avatar').lean(),
      SalesTarget.find({ organizationId: orgOid, isDeleted: false }).lean(),
      User.find({ organizationId: orgOid, isActive: true }).select('fullName email avatar role').lean(),
    ]);

    const targetMap = {};
    targets.forEach((t) => {
      const empId = String(t.employeeId);
      targetMap[empId] = Number(t.targetAmount) || 0;
    });

    const repMap = {};

    // Initialize all users in organization with sales/manager roles
    users.forEach((u) => {
      const uId = String(u._id);
      repMap[uId] = {
        userId: uId,
        fullName: u.fullName,
        email: u.email,
        avatar: u.avatar || '',
        role: u.role,
        dealsWon: 0,
        revenueWon: 0,
        dealsLost: 0,
        dealsOpen: 0,
        activePipelineValue: 0,
        quota: targetMap[uId] || 0,
      };
    });

    deals.forEach((d) => {
      const repId = d.salesperson?._id ? String(d.salesperson._id) : (d.salesperson ? String(d.salesperson) : 'unassigned');
      if (!repMap[repId]) {
        repMap[repId] = {
          userId: repId,
          fullName: d.salesperson?.fullName || 'Unassigned Rep',
          email: d.salesperson?.email || '',
          avatar: d.salesperson?.avatar || '',
          role: 'sales',
          dealsWon: 0,
          revenueWon: 0,
          dealsLost: 0,
          dealsOpen: 0,
          activePipelineValue: 0,
          quota: targetMap[repId] || 0,
        };
      }

      const amount = Number(d.amount) || 0;
      if (d.stage === 'won') {
        repMap[repId].dealsWon++;
        repMap[repId].revenueWon += amount;
      } else if (d.stage === 'lost') {
        repMap[repId].dealsLost++;
      } else {
        repMap[repId].dealsOpen++;
        repMap[repId].activePipelineValue += amount;
      }
    });

    // Calculate win rates, average deal size, attainment, and rank
    const leaderboard = Object.values(repMap)
      .filter((r) => r.dealsWon > 0 || r.dealsLost > 0 || r.dealsOpen > 0 || r.quota > 0)
      .map((r) => {
        const totalClosed = r.dealsWon + r.dealsLost;
        const winRate = totalClosed > 0 ? Math.round((r.dealsWon / totalClosed) * 1000) / 10 : 0;
        const avgDealSize = r.dealsWon > 0 ? Math.round((r.revenueWon / r.dealsWon) * 100) / 100 : 0;
        const attainmentPercent = r.quota > 0 ? Math.round((r.revenueWon / r.quota) * 1000) / 10 : null;

        return {
          ...r,
          winRate,
          avgDealSize,
          attainmentPercent,
        };
      })
      .sort((a, b) => b.revenueWon - a.revenueWon || b.dealsWon - a.dealsWon)
      .map((entry, idx) => ({
        rank: idx + 1,
        ...entry,
      }));

    return leaderboard;
  }

  // ─────────────────────────────────────────────────────────────
  // 6. WEEKLY DIGEST EMAIL (GENERATION & SENDING)
  // ─────────────────────────────────────────────────────────────
  async generateWeeklyDigestData(organizationId) {
    const orgOid = typeof organizationId === 'string' ? new mongoose.Types.ObjectId(organizationId) : organizationId;
    const now = new Date();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAhead = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const [allDeals, leaderboard, targets] = await Promise.all([
      Deal.find({ organizationId: orgOid, isDeleted: false })
        .populate('salesperson', 'fullName email')
        .populate('companyId', 'name')
        .lean(),
      this.getLeaderboard(organizationId),
      SalesTarget.find({ organizationId: orgOid, isDeleted: false }).lean(),
    ]);

    let createdCountThisWeek = 0;
    let createdValueThisWeek = 0;
    let wonCountThisWeek = 0;
    let wonValueThisWeek = 0;
    let lostCountThisWeek = 0;
    let lostValueThisWeek = 0;
    let totalPipelineValue = 0;
    let totalPipelineCount = 0;

    const imminentDeals = [];
    const stalledDeals = [];

    allDeals.forEach((d) => {
      const amount = Number(d.amount) || 0;
      const created = new Date(d.createdAt);
      if (created >= sevenDaysAgo) {
        createdCountThisWeek++;
        createdValueThisWeek += amount;
      }

      if (d.stage === 'won') {
        const wonDate = d.wonAt ? new Date(d.wonAt) : new Date(d.updatedAt);
        if (wonDate >= sevenDaysAgo) {
          wonCountThisWeek++;
          wonValueThisWeek += amount;
        }
      } else if (d.stage === 'lost') {
        const lostDate = new Date(d.updatedAt);
        if (lostDate >= sevenDaysAgo) {
          lostCountThisWeek++;
          lostValueThisWeek += amount;
        }
      } else {
        // Open pipeline
        totalPipelineCount++;
        totalPipelineValue += amount;

        // Check if closing soon
        if (d.expectedCloseDate) {
          const closeDate = new Date(d.expectedCloseDate);
          if (closeDate >= now && closeDate <= fourteenDaysAhead) {
            imminentDeals.push({
              id: d._id,
              name: d.dealName,
              companyName: d.companyId?.name || 'Individual',
              amount,
              stage: d.stage,
              probability: d.probability,
              expectedCloseDate: d.expectedCloseDate,
              salesperson: d.salesperson?.fullName || 'Unassigned',
            });
          }
        }

        // Check if stalled (> 14 days in current stage)
        const lastChange = d.stageHistory?.length > 0 ? new Date(d.stageHistory[d.stageHistory.length - 1].changedAt) : created;
        if (now - lastChange > 14 * 86400 * 1000) {
          stalledDeals.push({
            id: d._id,
            name: d.dealName,
            companyName: d.companyId?.name || 'Individual',
            amount,
            stage: d.stage,
            daysInStage: Math.floor((now - lastChange) / (1000 * 86400)),
            salesperson: d.salesperson?.fullName || 'Unassigned',
          });
        }
      }
    });

    const topPerformer = leaderboard.length > 0 ? leaderboard[0] : null;

    let totalQuota = 0;
    targets.forEach((t) => { totalQuota += Number(t.targetAmount) || 0; });
    const quotaPace = totalQuota > 0 ? Math.round((wonValueThisWeek / totalQuota) * 1000) / 10 : 0;

    return {
      period: {
        start: sevenDaysAgo.toISOString().split('T')[0],
        end: now.toISOString().split('T')[0],
      },
      kpis: {
        createdCountThisWeek,
        createdValueThisWeek: Math.round(createdValueThisWeek * 100) / 100,
        wonCountThisWeek,
        wonValueThisWeek: Math.round(wonValueThisWeek * 100) / 100,
        lostCountThisWeek,
        lostValueThisWeek: Math.round(lostValueThisWeek * 100) / 100,
        totalPipelineValue: Math.round(totalPipelineValue * 100) / 100,
        totalPipelineCount,
        quotaPace,
      },
      topPerformer,
      imminentDeals: imminentDeals.sort((a, b) => b.amount - a.amount).slice(0, 5),
      stalledDeals: stalledDeals.sort((a, b) => b.daysInStage - a.daysInStage).slice(0, 5),
    };
  }

  /**
   * Generates Nebula Theme HTML template for weekly digest
   */
  generateWeeklyDigestHtml(digestData) {
    const { period, kpis, topPerformer, imminentDeals, stalledDeals } = digestData;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Nebula CRM Weekly Sales Executive Digest</title>
</head>
<body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #faf5f0; color: #1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #ECE0D6; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 32px 28px; text-align: left;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 800; color: #ffedd5; margin-bottom: 6px;">Nebula CRM Intelligence</div>
        <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #ffffff; line-height: 1.2;">Weekly Sales Velocity & Executive Digest</h1>
        <p style="margin: 8px 0 0; font-size: 13px; color: #fed7aa;">Performance Snapshot for ${period.start} to ${period.end}</p>
      </td>
    </tr>

    <!-- KPI Grid -->
    <tr>
      <td style="padding: 24px 28px 12px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="48%" style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 16px; text-align: left; vertical-align: top;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #c2410c;">Won This Week</div>
              <div style="font-size: 24px; font-weight: 800; color: #9a3412; margin: 4px 0;">$${kpis.wonValueThisWeek.toLocaleString()}</div>
              <div style="font-size: 12px; color: #ea580c;">${kpis.wonCountThisWeek} closed deals</div>
            </td>
            <td width="4%"></td>
            <td width="48%" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; text-align: left; vertical-align: top;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569;">Active Pipeline</div>
              <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 4px 0;">$${kpis.totalPipelineValue.toLocaleString()}</div>
              <div style="font-size: 12px; color: #64748b;">${kpis.totalPipelineCount} opportunities in flight</div>
            </td>
          </tr>
          <tr><td height="12"></td></tr>
          <tr>
            <td width="48%" style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; text-align: left; vertical-align: top;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #15803d;">New Opportunities</div>
              <div style="font-size: 24px; font-weight: 800; color: #166534; margin: 4px 0;">${kpis.createdCountThisWeek}</div>
              <div style="font-size: 12px; color: #16a34a;">$${kpis.createdValueThisWeek.toLocaleString()} new value added</div>
            </td>
            <td width="4%"></td>
            <td width="48%" style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 16px; text-align: left; vertical-align: top;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #b91c1c;">Lost Opportunities</div>
              <div style="font-size: 24px; font-weight: 800; color: #991b1b; margin: 4px 0;">${kpis.lostCountThisWeek}</div>
              <div style="font-size: 12px; color: #dc2626;">$${kpis.lostValueThisWeek.toLocaleString()} lost value</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Top Performer Spotlight -->
    ${
      topPerformer
        ? `
    <tr>
      <td style="padding: 12px 28px;">
        <div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 1px solid #fde68a; border-radius: 12px; padding: 18px; display: flex; align-items: center;">
          <div style="font-size: 32px; margin-right: 14px;">🏆</div>
          <div>
            <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #b45309; letter-spacing: 0.5px;">Top Performer of the Week</div>
            <div style="font-size: 16px; font-weight: 800; color: #78350f; margin: 2px 0;">${topPerformer.fullName}</div>
            <div style="font-size: 12px; color: #92400e;">
              Won <strong>$${topPerformer.revenueWon.toLocaleString()}</strong> (${topPerformer.dealsWon} deals) • Win Rate: <strong>${topPerformer.winRate}%</strong>
            </div>
          </div>
        </div>
      </td>
    </tr>
    `
        : ''
    }

    <!-- Imminent Closures -->
    <tr>
      <td style="padding: 16px 28px 8px;">
        <h3 style="margin: 0 0 10px; font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #334155;">
          🎯 Imminent Closures (Next 14 Days)
        </h3>
        ${
          imminentDeals.length > 0
            ? `
        <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0; color: #475569; text-align: left;">
              <th>Deal Name</th>
              <th>Account</th>
              <th>Value</th>
              <th>Probability</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            ${imminentDeals
              .map(
                (d) => `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="font-weight: 600; color: #0f172a;">${d.name}</td>
                <td style="color: #475569;">${d.companyName}</td>
                <td style="font-weight: 700; color: #ea580c;">$${d.amount.toLocaleString()}</td>
                <td><span style="background: #ffedd5; color: #c2410c; padding: 2px 6px; border-radius: 4px; font-weight: 600;">${d.probability}%</span></td>
                <td style="color: #64748b;">${d.salesperson}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
        `
            : '<p style="font-size: 12px; color: #64748b; margin: 0;">No deals scheduled to close in the next 14 days.</p>'
        }
      </td>
    </tr>

    <!-- Stalled Deals Watchlist -->
    ${
      stalledDeals.length > 0
        ? `
    <tr>
      <td style="padding: 16px 28px 24px;">
        <h3 style="margin: 0 0 10px; font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #b91c1c;">
          ⚠️ Stalled Deals Watchlist (> 14 days in stage)
        </h3>
        <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #fef2f2; border-bottom: 2px solid #fecaca; color: #991b1b; text-align: left;">
              <th>Deal</th>
              <th>Stage</th>
              <th>Amount</th>
              <th>Dwell Time</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            ${stalledDeals
              .map(
                (d) => `
              <tr style="border-bottom: 1px solid #fee2e2;">
                <td style="font-weight: 600; color: #7f1d1d;">${d.name}</td>
                <td style="text-transform: capitalize; color: #991b1b;">${d.stage}</td>
                <td style="font-weight: 700; color: #b91c1c;">$${d.amount.toLocaleString()}</td>
                <td style="font-weight: 700; color: #dc2626;">${d.daysInStage} days</td>
                <td style="color: #7f1d1d;">${d.salesperson}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </td>
    </tr>
    `
        : ''
    }

    <!-- Footer -->
    <tr>
      <td style="background: #f8fafc; border-top: 1px solid #ECE0D6; padding: 20px 28px; text-align: center; font-size: 11px; color: #94a3b8;">
        This automated weekly executive sales digest was generated by <strong>Nebula HUB CRM Module</strong>.<br/>
        Nebula Enterprise Platform • All Rights Reserved.
      </td>
    </tr>
  </table>
</body>
</html>
    `;
  }

  /**
   * Send Weekly Digest via Email
   */
  async sendWeeklyDigest(organizationId, recipientEmails = []) {
    const orgOid = typeof organizationId === 'string' ? new mongoose.Types.ObjectId(organizationId) : organizationId;
    let recipients = Array.isArray(recipientEmails) && recipientEmails.length > 0 ? recipientEmails : [];

    if (recipients.length === 0) {
      // Find admin and manager users in this organization
      const admins = await User.find({
        organizationId: orgOid,
        role: { $in: ['admin', 'manager', 'super_admin'] },
        isActive: true,
      })
        .select('email')
        .lean();
      recipients = admins.map((u) => u.email).filter(Boolean);
    }

    if (recipients.length === 0) {
      throw new Error('No valid recipient emails found for CRM weekly digest.');
    }

    const digestData = await this.generateWeeklyDigestData(organizationId);
    const html = this.generateWeeklyDigestHtml(digestData);
    const subject = `[Nebula CRM] Weekly Sales Executive Digest (${digestData.period.start} to ${digestData.period.end})`;

    const sendResults = [];
    for (const to of recipients) {
      try {
        const res = await emailService.sendMail({
          to,
          subject,
          html,
          text: `Nebula CRM Weekly Digest for ${digestData.period.start} - ${digestData.period.end}. Won this week: $${digestData.kpis.wonValueThisWeek}. Pipeline: $${digestData.kpis.totalPipelineValue}.`,
        });
        sendResults.push({ to, success: true, messageId: res?.messageId || 'sent' });
      } catch (err) {
        sendResults.push({ to, success: false, error: err.message });
      }
    }

    return {
      success: true,
      recipientsSent: sendResults.filter((r) => r.success).length,
      totalRecipients: recipients.length,
      details: sendResults,
      digestData,
    };
  }

  // ─────────────────────────────────────────────────────────────
  // 7. CSV EXPORT ENGINE
  // ─────────────────────────────────────────────────────────────
  async exportAnalyticsCsv(organizationId, type = 'forecast', filters = {}) {
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    let headers = [];
    let rows = [];
    let filename = `crm_analytics_${type}_${new Date().toISOString().split('T')[0]}.csv`;

    switch (type) {
      case 'forecast': {
        const data = await this.getWeightedForecast(organizationId, filters);
        headers = ['Forecast Category / Month', 'Commit Value ($)', 'Best Case Value ($)', 'Pipeline Value ($)', 'Weighted Total ($)', 'Closed Won ($)', 'Deal Count'];
        rows = data.timeline.map((t) => [
          t.month,
          t.commit,
          t.bestCase,
          t.pipeline,
          t.weightedTotal,
          t.closedWon,
          t.dealCount,
        ]);
        break;
      }
      case 'quota': {
        const data = await this.getQuotaVsAttainment(organizationId, filters);
        headers = ['Salesperson', 'Email', 'Period', 'Quota ($)', 'Achieved ($)', 'Attainment %', 'Gap ($)', 'Open Pipeline ($)', 'Status', 'Commission Earned ($)'];
        rows = data.repAttainment.map((r) => [
          r.fullName,
          r.email,
          r.period,
          r.quota,
          r.achieved,
          `${r.attainmentPercent}%`,
          r.gap,
          r.openPipeline,
          r.status,
          r.commissionEarned,
        ]);
        break;
      }
      case 'funnel': {
        const data = await this.getFunnelAndVelocity(organizationId, filters);
        headers = ['Sales Stage', 'Deals Count', 'Total Volume ($)', 'Stage-to-Stage Conversion %', 'Overall Conversion %', 'Drop-Off Count', 'Drop-Off %'];
        rows = data.funnel.map((f) => [
          f.stage,
          f.count,
          f.totalAmount,
          `${f.conversionFromPrevious}%`,
          `${f.conversionFromFirst}%`,
          f.dropOffCount,
          `${f.dropOffRate}%`,
        ]);
        break;
      }
      case 'win_loss': {
        const data = await this.getWinLossAnalysis(organizationId, filters);
        headers = ['Lost Reason', 'Lost Deals Count', 'Lost Revenue ($)', '% of Lost Deals'];
        rows = data.byReason.map((r) => [
          r.reason,
          r.count,
          r.totalAmount,
          `${r.percentOfLost}%`,
        ]);
        break;
      }
      case 'leaderboard': {
        const data = await this.getLeaderboard(organizationId, filters);
        headers = ['Rank', 'Salesperson', 'Email', 'Role', 'Deals Won', 'Revenue Won ($)', 'Deals Lost', 'Win Rate %', 'Average Deal Size ($)', 'Quota ($)', 'Attainment %', 'Active Pipeline ($)'];
        rows = data.map((l) => [
          `#${l.rank}`,
          l.fullName,
          l.email,
          l.role,
          l.dealsWon,
          l.revenueWon,
          l.dealsLost,
          `${l.winRate}%`,
          l.avgDealSize,
          l.quota || '—',
          l.attainmentPercent !== null ? `${l.attainmentPercent}%` : '—',
          l.activePipelineValue,
        ]);
        break;
      }
      default:
        throw new Error(`Unsupported analytics export type: ${type}`);
    }

    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => r.map(escapeCsv).join(',')),
    ].join('\n');

    return { filename, csvContent };
  }
}

module.exports = new CrmAnalyticsService();

