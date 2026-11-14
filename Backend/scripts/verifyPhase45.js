require('dotenv').config();
const mongoose = require('mongoose');

// Models
const Organization = require('../src/models/Organization');
const User = require('../src/models/User');
const Company = require('../src/models/Company');
const Contact = require('../src/models/Contact');
const Deal = require('../src/models/Deal');
const Activity = require('../src/models/Activity');
const { EmailTemplate } = require('../src/models/EmailTemplate');
const { FollowUpSequence } = require('../src/models/FollowUpSequence');
const { SequenceEnrollment } = require('../src/models/SequenceEnrollment');
const { CrmWorkflow } = require('../src/models/CrmWorkflow');
const { CrmWorkflowRunLog } = require('../src/models/CrmWorkflowRunLog');
const { Ticket } = require('../src/models/Ticket');
const { CrmNotification } = require('../src/models/CrmNotification');

// Services
const crmTemplateService = require('../src/services/crmTemplateService');
const crmWorkflowService = require('../src/services/crmWorkflowService');
const crmSequenceService = require('../src/services/crmSequenceService');
const crmTicketService = require('../src/services/crmTicketService');
const crmSlaEscalationService = require('../src/services/crmSlaEscalationService');
const { getCompany360 } = require('../src/controllers/crmAccount360Controller');

async function testPhase45() {
  console.log('\n========================================');
  console.log('  TESTING CRM PHASE 4 + 5 INTEGRATION');
  console.log('========================================\n');

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB');

  // 1. Setup Tenant & User
  let org = await Organization.findOne();
  if (!org) {
    org = await Organization.create({ name: 'Enterprise Corp', slug: 'enterprise-corp' });
  }
  const orgId = org._id;

  let user = await User.findOne({ organizationId: orgId });
  if (!user) {
    user = await User.create({
      organizationId: orgId,
      email: 'alex@enterprisecorp.com',
      fullName: 'Alex Morgan',
      role: 'admin',
    });
  }
  console.log(`✓ Tenant: ${org.name} | User: ${user.fullName}`);

  // 2. Setup Company (Parent & Subsidiary for hierarchy testing)
  const parentCompany = await Company.create({
    organizationId: orgId,
    name: 'Global MegaCorp Holding ' + Date.now(),
    industry: 'Financial Services',
    annualRevenue: 50000000,
    employeesCount: 1200,
    domain: 'megacorp.global',
    createdBy: user._id,
  });

  const subsidiaryCompany = await Company.create({
    organizationId: orgId,
    name: 'MegaCorp Cloud Solutions ' + Date.now(),
    parentCompanyId: parentCompany._id,
    industry: 'Technology',
    annualRevenue: 12000000,
    employeesCount: 150,
    domain: 'cloud.megacorp.global',
    createdBy: user._id,
  });
  console.log(`✓ Corporate Hierarchy created: Parent "${parentCompany.name}" -> Subsidiary "${subsidiaryCompany.name}"`);

  const contact = await Contact.create({
    organizationId: orgId,
    companyId: subsidiaryCompany._id,
    fullName: 'Sarah Connor',
    email: 'sarah@megacorp.global',
    phone: '+1-555-0199',
    jobTitle: 'VP Infrastructure',
    createdBy: user._id,
  });

  const deal = await Deal.create({
    organizationId: orgId,
    companyId: subsidiaryCompany._id,
    contactId: contact._id,
    dealName: 'Cloud Transformation Deal ' + Date.now(),
    amount: 75000,
    stage: 'proposal',
    probability: 60,
    salesperson: user._id,
    createdBy: user._id,
  });
  console.log(`✓ Account & Deal Setup: ${subsidiaryCompany.name} | Contact: ${contact.fullName} | Deal: $${deal.amount}`);

  // 3. Email Template with Merge Fields test
  const template = await EmailTemplate.create({
    organizationId: orgId,
    name: 'Enterprise Proposal Introduction',
    category: 'proposal',
    subject: 'Proposal for {{company.name}} - {{deal.dealName}}',
    bodyHtml: '<p>Dear {{contact.fullName}},</p><p>We have prepared a proposal of ${{deal.amount}} for {{company.name}}.</p><p>Best regards,<br>{{user.fullName}}</p>',
    bodyText: 'Dear {{contact.fullName}}, Proposal of ${{deal.amount}} prepared.',
    createdBy: user._id,
  });
  console.log(`✓ Email Template created: "${template.name}" with merge fields`);

  // Render merge fields
  const rendered = crmTemplateService.renderEmailTemplate(template, {
    contact,
    company: subsidiaryCompany,
    deal,
    user,
  });
  console.log(`✓ Rendered Merge Fields Subject: "${rendered.subject}"`);
  console.log(`✓ Rendered Merge Fields Body: "${rendered.bodyHtml.slice(0, 80)}..."`);
  if (!rendered.subject.includes(subsidiaryCompany.name) || !rendered.bodyHtml.includes(contact.fullName)) {
    throw new Error('Merge field replacement failed!');
  }

  // 4. Send & Log Email as Activity test
  const emailLogResult = await crmTemplateService.sendAndLogEmail({
    organizationId: orgId,
    userId: user._id,
    templateId: template._id,
    recipientEmail: contact.email,
    relatedToType: 'deal',
    relatedToId: deal._id,
    context: { contact, company: subsidiaryCompany, deal, user },
  });
  console.log(`✓ Email sent and logged as Activity (Activity ID: ${emailLogResult.activityId}, Recipient: ${emailLogResult.recipientEmail})`);

  const loggedActivity = await Activity.findById(emailLogResult.activityId);
  if (!loggedActivity || loggedActivity.type !== 'email' || loggedActivity.subject !== rendered.subject) {
    throw new Error('Email was not correctly recorded in Activity timeline!');
  }

  // 5. Follow-Up Sequence test
  const sequence = await FollowUpSequence.create({
    organizationId: orgId,
    name: 'Enterprise Discovery Nurture',
    targetEntityType: 'deal',
    triggerType: 'stage_change',
    steps: [
      {
        stepNumber: 1,
        delayDays: 0,
        delayHours: 0,
        actionType: 'create_task',
        taskTitle: 'Schedule initial architectural deep-dive call',
        taskPriority: 'high',
      },
      {
        stepNumber: 2,
        delayDays: 3,
        actionType: 'notify_rep',
      },
    ],
    createdBy: user._id,
  });
  console.log(`✓ Follow-up Sequence created: "${sequence.name}" (${sequence.steps.length} steps)`);

  const enrollment = await crmSequenceService.enrollEntityInSequence({
    organizationId: orgId,
    sequenceId: sequence._id,
    targetEntityType: 'deal',
    targetEntityId: deal._id,
    userId: user._id,
  });
  console.log(`✓ Entity enrolled in Sequence: Deal ${deal._id} (Status: ${enrollment.status}, Step: ${enrollment.currentStepIndex})`);

  // Advance step 1
  const advancedEnrollment = await crmSequenceService.advanceSequenceStep(enrollment._id, orgId);
  console.log(`✓ Sequence step advanced: Next Step Index=${advancedEnrollment.currentStepIndex}, History entries=${advancedEnrollment.history.length}`);
  if (advancedEnrollment.currentStepIndex !== 1) {
    throw new Error('Sequence failed to advance to next step index!');
  }

  // 6. Workflow Engine test
  // Workflow: When a Deal moves to 'negotiation' AND amount > 50000 -> Create task & Notify
  const workflow = await CrmWorkflow.create({
    organizationId: orgId,
    name: 'High-Value Deal Negotiation Task Generator',
    description: 'Auto-create executive review task when a large deal enters negotiation',
    targetEntity: 'deal',
    trigger: {
      type: 'stage_changed',
      field: 'stage',
      toValue: 'negotiation',
    },
    conditions: [
      {
        field: 'amount',
        operator: 'greater_than',
        value: 50000,
      },
    ],
    actions: [
      {
        type: 'create_task',
        taskTitle: 'Executive Legal & Pricing Review',
        taskPriority: 'urgent',
        taskDueDays: 1,
        taskAssignedTo: user._id,
      },
      {
        type: 'notify',
        notifyTitle: 'High Value Negotiation Alert',
        notifyMessage: 'Deal has entered negotiation exceeding $50k threshold.',
        notifyTarget: 'specific_user',
        notifyUserId: user._id,
      },
    ],
    isActive: true,
    createdBy: user._id,
  });
  console.log(`✓ Workflow created: "${workflow.name}" (Trigger: ${workflow.trigger.type}, Actions: ${workflow.actions.length})`);

  // Simulate deal stage change to trigger workflow
  const previousDealState = { ...deal.toObject() };
  deal.stage = 'negotiation';
  await deal.save();

  const workflowResults = await crmWorkflowService.triggerWorkflowExecution(
    orgId,
    'stage_changed',
    'deal',
    deal,
    previousDealState
  );
  console.log(`✓ Workflow Engine evaluated: ${workflowResults.length} workflow(s) executed`);
  if (!workflowResults.length || workflowResults[0].status !== 'success') {
    throw new Error('Workflow execution failed or condition did not match!');
  }

  // Verify run log
  const runLog = await CrmWorkflowRunLog.findOne({ workflowId: workflow._id, targetId: deal._id });
  console.log(`✓ Workflow Run Log recorded: status=${runLog.status}, actions executed=${runLog.actionsExecuted.length}`);
  if (!runLog || runLog.status !== 'success') {
    throw new Error('Workflow run log missing or failed!');
  }

  // 7. Support Ticket with SLA Timers test
  const ticket = await crmTicketService.createTicket(
    {
      title: 'Production API Gateway 502 Outage',
      description: 'API gateway cluster reporting intermittent bad gateway responses under high concurrency.',
      companyId: subsidiaryCompany._id,
      contactId: contact._id,
      dealId: deal._id,
      priority: 'urgent', // Urgent SLA: 1h response, 4h resolution target
      category: 'technical',
      assignedTo: user._id,
      initialMessage: 'Engineering team has been paged and incident room opened.',
    },
    user._id,
    orgId
  );
  console.log(`✓ Support Ticket created: ${ticket.ticketNumber} (${ticket.title})`);
  console.log(`   - Priority: ${ticket.priority.toUpperCase()}`);
  console.log(`   - First Response Due: ${ticket.firstResponseDueAt.toISOString()}`);
  console.log(`   - SLA Resolution Due: ${ticket.slaDueAt.toISOString()}`);
  console.log(`   - Messages in thread: ${ticket.messages.length}`);

  if (!ticket.slaDueAt || !ticket.firstResponseDueAt) {
    throw new Error('Ticket SLA timers were not automatically calculated!');
  }

  // Add conversation message and attachment
  await crmTicketService.addTicketMessage(
    ticket._id,
    { content: 'Diagnostic heap dumps and VPC flow logs collected.', isInternalNote: true },
    user._id,
    orgId
  );

  const ticketWithAttachment = await crmTicketService.addTicketAttachment(
    ticket._id,
    {
      fileName: 'gateway_dump.log',
      fileUrl: '/uploads/crm/gateway_dump.log',
      fileSize: 450210,
      fileType: 'text/plain',
    },
    user._id,
    orgId
  );
  console.log(`✓ Ticket attachments verified: ${ticketWithAttachment.attachments.length} attachment(s)`);

  // 8. SLA and Overdue-Task Escalation test
  // Create an artificially overdue task
  const overdueTask = await Activity.create({
    organizationId: orgId,
    type: 'task',
    relatedToType: 'ticket',
    relatedToId: ticket._id,
    content: 'Urgent incident post-mortem writeup',
    dueDate: new Date(Date.now() - 3600000), // 1 hour in the past!
    assignedTo: user._id,
    isOverdue: false,
    priority: 'medium',
    createdBy: user._id,
  });

  const escalationReport = await crmSlaEscalationService.checkAndEscalateOverdueTasks(orgId);
  console.log(`✓ Overdue Task Escalation check executed: ${escalationReport.escalatedCount} task(s) escalated to Urgent`);

  const refreshedOverdueTask = await Activity.findById(overdueTask._id);
  if (!refreshedOverdueTask.isOverdue || refreshedOverdueTask.priority !== 'urgent') {
    throw new Error('Overdue task was not properly escalated!');
  }

  // 9. Notification Centre test
  const notificationCount = await CrmNotification.countDocuments({ organizationId: orgId, userId: user._id });
  console.log(`✓ Notification Centre: ${notificationCount} in-app notification(s) generated`);
  if (notificationCount === 0) throw new Error('No notifications generated in notification centre!');

  // 10. Account 360 with Corporate Hierarchy and Algorithmic Health Score test
  let captured360 = null;
  const mockReq = {
    organizationId: orgId,
    params: { id: subsidiaryCompany._id.toString() },
  };
  const mockRes = {
    json: (data) => { captured360 = data; },
    status: () => mockRes,
  };
  await getCompany360(mockReq, mockRes);

  console.log(`\n✓ Account 360 Aggregation for "${captured360.company.name}":`);
  console.log(`   - Parent Company: ${captured360.hierarchy.parentCompany?.name || 'None'}`);
  console.log(`   - Health Score: ${captured360.healthScore} / 100 (${captured360.healthStatus.toUpperCase()})`);
  console.log(`   - Payment Score: ${captured360.healthScoreBreakdown.paymentScore.score} / ${captured360.healthScoreBreakdown.paymentScore.max}`);
  console.log(`   - Support Score: ${captured360.healthScoreBreakdown.supportScore.score} / ${captured360.healthScoreBreakdown.supportScore.max}`);
  console.log(`   - Commercial Vitality: ${captured360.healthScoreBreakdown.commercialScore.score} / ${captured360.healthScoreBreakdown.commercialScore.max}`);
  console.log(`   - Associated Tickets: ${captured360.tickets.length}`);
  console.log(`   - Associated Deals: ${captured360.deals.length}`);

  if (captured360.hierarchy.parentCompany?.name !== parentCompany.name) {
    throw new Error('Account 360 corporate hierarchy failed to link parent company!');
  }
  if (captured360.healthScore === undefined || captured360.healthScore === null) {
    throw new Error('Account 360 composite health score calculation missing!');
  }

  console.log('\n========================================');
  console.log('  ALL PHASE 4 + 5 TESTS PASSED PERFECTLY!');
  console.log('========================================\n');

  await mongoose.disconnect();
}

testPhase45().catch((err) => {
  console.error('\n✗ Phase 4 + 5 test failed with error:', err);
  process.exit(1);
});
