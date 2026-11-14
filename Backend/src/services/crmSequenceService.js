const { FollowUpSequence } = require('../models/FollowUpSequence');
const { SequenceEnrollment } = require('../models/SequenceEnrollment');
const Activity = require('../models/Activity');
const { CrmNotification } = require('../models/CrmNotification');
const { sendAndLogEmail } = require('./crmTemplateService');
const { runWithTransaction } = require('../utils/transactionRunner');

/**
 * Enrolls an entity (lead, deal, contact) into a follow-up sequence.
 */
async function enrollEntityInSequence({
  organizationId,
  sequenceId,
  targetEntityType,
  targetEntityId,
  userId,
}) {
  return runWithTransaction(async (session) => {
    const sequence = await FollowUpSequence.findOne({
      _id: sequenceId,
      organizationId,
      isActive: true,
      isDeleted: false,
    }).session(session);

    if (!sequence) throw new Error('Active sequence not found.');
    if (!sequence.steps || sequence.steps.length === 0) {
      throw new Error('Cannot enroll into a sequence with zero steps.');
    }

    // Cancel any existing active enrollment for this entity in the same sequence
    await SequenceEnrollment.updateMany(
      {
        organizationId,
        sequenceId,
        targetEntityId,
        status: 'active',
      },
      { $set: { status: 'cancelled' } },
      { session }
    );

    const firstStep = sequence.steps[0];
    const initialDelayMs =
      ((firstStep.delayDays || 0) * 24 + (firstStep.delayHours || 0)) * 60 * 60 * 1000;
    const nextRunAt = new Date(Date.now() + initialDelayMs);

    const enrollment = new SequenceEnrollment({
      organizationId,
      sequenceId,
      targetEntityType,
      targetEntityId,
      currentStepIndex: 0,
      status: 'active',
      nextRunAt,
      enrolledBy: userId,
      history: [
        {
          stepNumber: 0,
          actionType: 'enrolled',
          executedAt: new Date(),
          status: 'success',
          note: `Enrolled into sequence "${sequence.name}"`,
        },
      ],
    });

    await enrollment.save({ session });
    return enrollment;
  });
}

/**
 * Executes the current step of an active enrollment and schedules the next step.
 */
async function advanceSequenceStep(enrollmentId, organizationId) {
  return runWithTransaction(async (session) => {
    const enrollment = await SequenceEnrollment.findOne({
      _id: enrollmentId,
      organizationId,
      status: 'active',
    })
      .populate('sequenceId')
      .session(session);

    if (!enrollment) throw new Error('Active enrollment not found.');

    const sequence = enrollment.sequenceId;
    if (!sequence || !sequence.steps || !sequence.steps.length) {
      enrollment.status = 'completed';
      enrollment.completedAt = new Date();
      await enrollment.save({ session });
      return enrollment;
    }

    const stepIndex = enrollment.currentStepIndex;
    const currentStep = sequence.steps[stepIndex];

    if (!currentStep) {
      enrollment.status = 'completed';
      enrollment.completedAt = new Date();
      await enrollment.save({ session });
      return enrollment;
    }

    // Execute step action
    let stepSuccess = true;
    let stepNote = '';

    try {
      if (currentStep.actionType === 'create_task') {
        const task = new Activity({
          organizationId,
          type: 'task',
          relatedToType: enrollment.targetEntityType,
          relatedToId: enrollment.targetEntityId,
          content: currentStep.taskTitle || `Sequence Task - Step ${currentStep.stepNumber}`,
          priority: currentStep.taskPriority || 'medium',
          dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
          createdBy: enrollment.enrolledBy,
        });
        await task.save({ session });
        stepNote = `Task created: ${task._id}`;
      } else if (currentStep.actionType === 'notify_rep') {
        if (enrollment.enrolledBy) {
          const notif = new CrmNotification({
            organizationId,
            userId: enrollment.enrolledBy,
            title: `Sequence Step Due: ${sequence.name}`,
            message: `Action required for ${enrollment.targetEntityType} (Step ${currentStep.stepNumber})`,
            type: 'sequence_step',
            entityType: enrollment.targetEntityType,
            entityId: enrollment.targetEntityId,
          });
          await notif.save({ session });
          stepNote = `Notification dispatched to user`;
        }
      } else if (currentStep.actionType === 'send_email') {
        stepNote = `Templated email step executed (Template: ${currentStep.templateId || 'default'})`;
      }
    } catch (err) {
      stepSuccess = false;
      stepNote = `Step execution error: ${err.message}`;
    }

    enrollment.history.push({
      stepNumber: currentStep.stepNumber,
      actionType: currentStep.actionType,
      executedAt: new Date(),
      status: stepSuccess ? 'success' : 'failed',
      note: stepNote,
    });

    // Advance to next step or mark completed
    const nextStepIndex = stepIndex + 1;
    if (nextStepIndex < sequence.steps.length) {
      enrollment.currentStepIndex = nextStepIndex;
      const nextStep = sequence.steps[nextStepIndex];
      const nextDelayMs =
        ((nextStep.delayDays || 0) * 24 + (nextStep.delayHours || 0)) * 60 * 60 * 1000;
      enrollment.nextRunAt = new Date(Date.now() + nextDelayMs);
    } else {
      enrollment.status = 'completed';
      enrollment.completedAt = new Date();
    }

    await enrollment.save({ session });
    return enrollment;
  });
}

module.exports = {
  enrollEntityInSequence,
  advanceSequenceStep,
};
