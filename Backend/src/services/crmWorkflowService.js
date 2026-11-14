const mongoose = require('mongoose');
const { CrmWorkflow } = require('../models/CrmWorkflow');
const { CrmWorkflowRunLog } = require('../models/CrmWorkflowRunLog');
const { CrmNotification } = require('../models/CrmNotification');
const Activity = require('../models/Activity');
const User = require('../models/User');
const { sendAndLogEmail, renderMergeFields } = require('./crmTemplateService');
const { runWithTransaction } = require('../utils/transactionRunner');

/**
 * Evaluates a single condition against the target document.
 */
function evaluateCondition(doc, condition) {
  const { field, operator, value } = condition;
  const actualValue = doc[field];

  let matched = false;
  switch (operator) {
    case 'equals':
      matched = String(actualValue ?? '') === String(value ?? '');
      break;
    case 'not_equals':
      matched = String(actualValue ?? '') !== String(value ?? '');
      break;
    case 'greater_than':
      matched = Number(actualValue) > Number(value);
      break;
    case 'less_than':
      matched = Number(actualValue) < Number(value);
      break;
    case 'contains':
      matched = String(actualValue ?? '').toLowerCase().includes(String(value ?? '').toLowerCase());
      break;
    case 'in':
      const list = Array.isArray(value) ? value : String(value || '').split(',').map((s) => s.trim());
      matched = list.map(String).includes(String(actualValue ?? ''));
      break;
    case 'not_in':
      const notList = Array.isArray(value) ? value : String(value || '').split(',').map((s) => s.trim());
      matched = !notList.map(String).includes(String(actualValue ?? ''));
      break;
    case 'is_empty':
      matched = actualValue === null || actualValue === undefined || String(actualValue).trim() === '';
      break;
    case 'is_not_empty':
      matched = actualValue !== null && actualValue !== undefined && String(actualValue).trim() !== '';
      break;
    default:
      matched = false;
  }

  return {
    field,
    operator,
    expectedValue: value,
    actualValue,
    matched,
  };
}

/**
 * Executes a single workflow action on the document.
 */
async function executeAction(action, doc, workflow, organizationId, session) {
  const result = {
    actionType: action.type,
    status: 'success',
    resultDetails: null,
    error: null,
  };

  try {
    switch (action.type) {
      case 'create_task': {
        const dueDays = action.taskDueDays || 2;
        const dueDate = new Date(Date.now() + dueDays * 24 * 60 * 60 * 1000);
        const assignedTo = action.taskAssignedTo || doc.assignedTo || doc.salesperson || doc.createdBy || null;

        const taskActivity = new Activity({
          organizationId,
          type: 'task',
          relatedToType: workflow.targetEntity,
          relatedToId: doc._id,
          content: renderMergeFields(action.taskTitle || 'Follow-up Task', { doc }),
          priority: action.taskPriority || 'medium',
          dueDate,
          assignedTo,
          createdBy: assignedTo,
        });

        await taskActivity.save({ session });
        result.resultDetails = { taskId: taskActivity._id, dueDate, assignedTo };
        break;
      }

      case 'notify': {
        let recipientId = action.notifyUserId;
        if (action.notifyTarget === 'owner' || action.notifyTarget === 'assigned_rep') {
          recipientId = doc.assignedTo || doc.salesperson || doc.createdBy;
        }

        if (recipientId) {
          const notification = new CrmNotification({
            organizationId,
            userId: recipientId,
            title: renderMergeFields(action.notifyTitle || `Workflow Alert: ${workflow.name}`, { doc }),
            message: renderMergeFields(action.notifyMessage || 'A workflow condition was triggered.', { doc }),
            type: 'workflow',
            entityType: workflow.targetEntity,
            entityId: doc._id,
            linkUrl: `/dashboard/crm/${workflow.targetEntity}s`,
          });
          await notification.save({ session });
          result.resultDetails = { notificationId: notification._id, userId: recipientId };
        }
        break;
      }

      case 'assign_owner': {
        const newOwnerId = action.assignedUserId;
        if (newOwnerId) {
          if ('assignedTo' in doc) doc.assignedTo = newOwnerId;
          if ('salesperson' in doc) doc.salesperson = newOwnerId;
          await doc.save({ session });
          result.resultDetails = { assignedUserId: newOwnerId };
        }
        break;
      }

      case 'update_field': {
        if (action.updateField) {
          doc[action.updateField] = action.updateValue;
          await doc.save({ session });
          result.resultDetails = { field: action.updateField, value: action.updateValue };
        }
        break;
      }

      case 'send_email': {
        let recipientEmail = action.customRecipientEmail;
        if (action.recipientType === 'contact') {
          recipientEmail = doc.email || (doc.contactId && doc.contactId.email);
        } else if (action.recipientType === 'owner') {
          const ownerId = doc.assignedTo || doc.salesperson || doc.createdBy;
          if (ownerId) {
            const ownerUser = await User.findById(ownerId).session(session);
            recipientEmail = ownerUser?.email;
          }
        }

        if (recipientEmail) {
          const emailRes = await sendAndLogEmail({
            organizationId,
            userId: doc.assignedTo || doc.createdBy,
            templateId: action.emailTemplateId,
            recipientEmail,
            subject: action.emailSubject || `Notice regarding ${workflow.targetEntity}`,
            bodyHtml: action.emailBody || '<p>Automated notification triggered by workflow.</p>',
            relatedToType: workflow.targetEntity,
            relatedToId: doc._id,
            context: { doc },
          });
          result.resultDetails = emailRes;
        } else {
          result.status = 'failed';
          result.error = 'No valid recipient email could be resolved for workflow email action.';
        }
        break;
      }

      default:
        result.status = 'skipped';
        result.error = `Unsupported action type "${action.type}".`;
    }
  } catch (err) {
    result.status = 'failed';
    result.error = err.message;
  }

  return result;
}

/**
 * Triggers and evaluates all active workflows matching an event on a document.
 *
 * @param {ObjectId} organizationId
 * @param {String} eventType - 'record_created' | 'record_updated' | 'stage_changed' | 'time_based'
 * @param {String} entityType - 'lead' | 'deal' | 'ticket' | 'quote' | 'invoice' | 'company' | 'contact'
 * @param {Object} doc - Document instance
 * @param {Object} previousDoc - State before update (optional, for stage/field change comparison)
 * @param {Object} context - Optional metadata
 */
async function triggerWorkflowExecution(organizationId, eventType, entityType, doc, previousDoc = null, context = {}) {
  if (!doc || !doc._id) return [];

  // Find all active workflows for this entity and trigger type
  const matchingWorkflows = await CrmWorkflow.find({
    organizationId,
    targetEntity: entityType,
    'trigger.type': eventType,
    isActive: true,
    isDeleted: false,
  });

  if (!matchingWorkflows.length) return [];

  const executionResults = [];

  for (const workflow of matchingWorkflows) {
    const startTime = Date.now();

    // 1. Check trigger specific requirements (e.g. stage_changed from/to)
    if (eventType === 'stage_changed') {
      const targetField = workflow.trigger.field || 'stage';
      const fromVal = workflow.trigger.fromValue;
      const toVal = workflow.trigger.toValue;

      const currentStage = doc[targetField];
      const prevStage = previousDoc ? previousDoc[targetField] : null;

      if (toVal && currentStage !== toVal) continue;
      if (fromVal && prevStage !== fromVal) continue;
    }

    // 2. Evaluate all conditions
    const conditionResults = (workflow.conditions || []).map((cond) => evaluateCondition(doc, cond));
    const allConditionsPassed = conditionResults.every((c) => c.matched);

    if (!allConditionsPassed) {
      // Record skipped run log
      await CrmWorkflowRunLog.create({
        organizationId,
        workflowId: workflow._id,
        workflowName: workflow.name,
        targetEntity: entityType,
        targetId: doc._id,
        triggerType: eventType,
        status: 'skipped',
        conditionsEvaluated: conditionResults,
        actionsExecuted: [],
        executionDurationMs: Date.now() - startTime,
        errorMessage: 'One or more workflow conditions were not met.',
      });
      continue;
    }

    // 3. Execute actions inside transaction runner
    const runResult = await runWithTransaction(async (session) => {
      const executedActions = [];
      let overallSuccess = true;

      for (const action of workflow.actions) {
        const actionResult = await executeAction(action, doc, workflow, organizationId, session);
        executedActions.push(actionResult);
        if (actionResult.status === 'failed') overallSuccess = false;
      }

      // Update workflow metrics
      workflow.runCount = (workflow.runCount || 0) + 1;
      workflow.lastRunAt = new Date();
      await workflow.save({ session });

      // Save execution log
      const log = new CrmWorkflowRunLog({
        organizationId,
        workflowId: workflow._id,
        workflowName: workflow.name,
        targetEntity: entityType,
        targetId: doc._id,
        triggerType: eventType,
        status: overallSuccess ? 'success' : 'failed',
        conditionsEvaluated: conditionResults,
        actionsExecuted: executedActions,
        executionDurationMs: Date.now() - startTime,
      });

      await log.save({ session });
      return { workflowId: workflow._id, logId: log._id, status: log.status, actions: executedActions };
    });

    executionResults.push(runResult);
  }

  return executionResults;
}

module.exports = {
  evaluateCondition,
  executeAction,
  triggerWorkflowExecution,
};
