const Lead = require('../models/Lead');
const Deal = require('../models/Deal');
const { scopedFilter } = require('../middleware/tenant');

/**
 * GET /api/v1/crm/summary
 * KPI payload shaped for the existing Dashboard KPI-card contract:
 *  - active leads (new, contacted, qualified; not converted/disqualified)
 *  - deals in pipeline (count + total value of non-closed stages)
 *  - deals won this month (count + value)
 *  - conversion rate (recomputed from deal outcomes: won deals / total closed deals)
 */
const getCrmSummary = async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const [
      activeLeadsCount,
      convertedLeadsCount,
      disqualifiedLeadsCount,
      wonDealsCount,
      lostDealsCount,
      pipelineAgg,
      wonThisMonthAgg,
    ] = await Promise.all([
      Lead.countDocuments(scopedFilter(req, { status: { $nin: ['converted', 'disqualified'] }, isDeleted: false })),
      Lead.countDocuments(scopedFilter(req, { status: 'converted', isDeleted: false })),
      Lead.countDocuments(scopedFilter(req, { status: 'disqualified', isDeleted: false })),
      Deal.countDocuments(scopedFilter(req, { stage: 'won', isDeleted: false })),
      Deal.countDocuments(scopedFilter(req, { stage: 'lost', isDeleted: false })),
      Deal.aggregate([
        {
          $match: {
            organizationId: req.organizationId,
            isDeleted: false,
            stage: { $nin: ['won', 'lost'] },
          },
        },
        { $group: { _id: null, count: { $sum: 1 }, totalValue: { $sum: '$amount' } } },
      ]),
      Deal.aggregate([
        {
          $match: {
            organizationId: req.organizationId,
            isDeleted: false,
            stage: 'won',
            $or: [
              { wonAt: { $gte: monthStart, $lt: monthEnd } },
              { wonAt: null, updatedAt: { $gte: monthStart, $lt: monthEnd } },
            ],
          },
        },
        { $group: { _id: null, count: { $sum: 1 }, totalValue: { $sum: '$amount' } } },
      ]),
    ]);

    const pipeline = pipelineAgg[0] || { count: 0, totalValue: 0 };
    const wonThisMonth = wonThisMonthAgg[0] || { count: 0, totalValue: 0 };

    // Recompute conversion rate from deal outcomes (won / (won + lost))
    const totalClosedDeals = wonDealsCount + lostDealsCount;
    let conversionRate = null;
    if (totalClosedDeals > 0) {
      conversionRate = Math.round((wonDealsCount / totalClosedDeals) * 1000) / 10;
    } else {
      // Fallback to lead conversion rate if no deals closed yet
      const totalClosedLeads = convertedLeadsCount + disqualifiedLeadsCount;
      if (totalClosedLeads > 0) {
        conversionRate = Math.round((convertedLeadsCount / totalClosedLeads) * 1000) / 10;
      }
    }

    return res.json({
      activeLeads: activeLeadsCount,
      pipelineDeals: pipeline.count,
      pipelineValue: pipeline.totalValue,
      wonThisMonth: wonThisMonth.count,
      wonThisMonthValue: wonThisMonth.totalValue,
      conversionRate,
    });
  } catch (err) {
    console.error('[crmSummaryController.getCrmSummary] Error:', err);
    return res.status(500).json({ error: 'Failed to retrieve CRM summary.' });
  }
};

module.exports = { getCrmSummary };
