const mongoose = require('mongoose');
const { CrmNotification } = require('../models/CrmNotification');
const { checkAndEscalateOverdueTasks, checkAndFlagTicketSlas } = require('../services/crmSlaEscalationService');

const scopedFilter = (req, base = {}) => ({
  organizationId: req.organizationId,
  ...base,
});

const getNotifications = async (req, res) => {
  try {
    const { isRead, limit = 50 } = req.query;
    const filter = { userId: req.user._id };
    if (isRead !== undefined) filter.isRead = isRead === 'true';

    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

    const [notifications, unreadCount] = await Promise.all([
      CrmNotification.find(scopedFilter(req, filter))
        .sort({ createdAt: -1 })
        .limit(limitNum)
        .lean(),
      CrmNotification.countDocuments(scopedFilter(req, { userId: req.user._id, isRead: false })),
    ]);

    return res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('[crmNotificationController.getNotifications] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid notification ID.' });
    }

    const notification = await CrmNotification.findOneAndUpdate(
      scopedFilter(req, { _id: id, userId: req.user._id }),
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );

    if (!notification) return res.status(404).json({ error: 'Notification not found.' });

    return res.json({ message: 'Notification marked as read.', notification });
  } catch (err) {
    console.error('[crmNotificationController.markNotificationRead] Error:', err);
    return res.status(500).json({ error: 'Failed to update notification.' });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    await CrmNotification.updateMany(
      scopedFilter(req, { userId: req.user._id, isRead: false }),
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    console.error('[crmNotificationController.markAllNotificationsRead] Error:', err);
    return res.status(500).json({ error: 'Failed to mark all as read.' });
  }
};

const runSlaAndEscalationCheck = async (req, res) => {
  try {
    const taskResult = await checkAndEscalateOverdueTasks(req.organizationId);
    const ticketResult = await checkAndFlagTicketSlas(req.organizationId);

    return res.json({
      message: 'SLA and task escalation scan completed.',
      tasksEscalated: taskResult.escalatedCount,
      ticketsBreached: ticketResult.breachedCount,
    });
  } catch (err) {
    console.error('[crmNotificationController.runSlaAndEscalationCheck] Error:', err);
    return res.status(500).json({ error: 'Failed to run escalation check.' });
  }
};

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  runSlaAndEscalationCheck,
};
