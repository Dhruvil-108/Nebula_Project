import ThemedSelect from '../../components/ui/ThemedSelect';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ListOrdered,
  Mail,
  Plus,
  Trash2,
  Clock,
  Send,
  Play,
  CheckCircle2,
  Search,
  Sparkles,
  Layers,
  Calendar,
  X,
  Copy,
  Check,
  ChevronRight,
  UserCheck,
  Tag,
  AlertCircle,
  FileText,
  Activity as ActivityIcon,
} from 'lucide-react';
import {
  useSequences,
  useCreateSequence,
  useUpdateSequence,
  useDeleteSequence,
  useEnrollSequence,
  useEmailTemplates,
  useCreateEmailTemplate,
  useUpdateEmailTemplate,
  useDeleteEmailTemplate,
  useSendTemplatedEmail,
} from '../../hooks/useCrm';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import {
  FollowUpSequence,
  SequenceStep,
  EmailTemplate,
  TemplateCategory,
} from '../../types/crm';

const MERGE_FIELDS = [
  { field: '{{contact.fullName}}', label: 'Contact Name', group: 'Contact' },
  { field: '{{contact.email}}', label: 'Contact Email', group: 'Contact' },
  { field: '{{contact.jobTitle}}', label: 'Job Title', group: 'Contact' },
  { field: '{{contact.phone}}', label: 'Phone', group: 'Contact' },
  { field: '{{company.name}}', label: 'Company Name', group: 'Company' },
  { field: '{{company.industry}}', label: 'Industry', group: 'Company' },
  { field: '{{company.domain}}', label: 'Domain', group: 'Company' },
  { field: '{{deal.dealName}}', label: 'Deal Name', group: 'Deal' },
  { field: '{{deal.amount}}', label: 'Deal Amount', group: 'Deal' },
  { field: '{{deal.stage}}', label: 'Deal Stage', group: 'Deal' },
  { field: '{{lead.leadName}}', label: 'Lead Name', group: 'Lead' },
  { field: '{{lead.company}}', label: 'Lead Company', group: 'Lead' },
  { field: '{{sender.fullName}}', label: 'Sender Name', group: 'Sender' },
  { field: '{{sender.email}}', label: 'Sender Email', group: 'Sender' },
];

const TEMPLATE_CATEGORIES: { value: TemplateCategory; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'lead_nurture', label: 'Lead Nurture' },
  { value: 'follow_up', label: 'Follow-Up' },
  { value: 'proposal', label: 'Proposal & Pricing' },
  { value: 'contract_renewal', label: 'Contract Renewal' },
  { value: 'support_ticket', label: 'Support & Escalation' },
  { value: 'onboarding', label: 'Customer Onboarding' },
];

export const SequencesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sequences' | 'templates'>('sequences');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Queries
  const { data: sequencesData, isLoading: sequencesLoading } = useSequences();
  const { data: templatesData, isLoading: templatesLoading } = useEmailTemplates({
    category: categoryFilter === 'all' ? undefined : categoryFilter,
  });

  const sequences = sequencesData?.sequences || [];
  const templates = templatesData?.templates || [];

  // Mutations
  const createSequenceMutation = useCreateSequence();
  const updateSequenceMutation = useUpdateSequence();
  const deleteSequenceMutation = useDeleteSequence();
  const enrollMutation = useEnrollSequence();

  const createTemplateMutation = useCreateEmailTemplate();
  const updateTemplateMutation = useUpdateEmailTemplate();
  const deleteTemplateMutation = useDeleteEmailTemplate();
  const sendEmailMutation = useSendTemplatedEmail();

  // Modals
  const [sequenceModalOpen, setSequenceModalOpen] = useState(false);
  const [editingSequence, setEditingSequence] = useState<FollowUpSequence | null>(null);

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);

  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [selectedSequence, setSelectedSequence] = useState<FollowUpSequence | null>(null);
  const [enrollEntityType, setEnrollEntityType] = useState<'lead' | 'contact' | 'deal'>('lead');
  const [enrollEntityId, setEnrollEntityId] = useState('');

  const [sendTestModalOpen, setSendTestModalOpen] = useState(false);
  const [sendTemplate, setSendTemplate] = useState<EmailTemplate | null>(null);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [relatedType, setRelatedType] = useState('contact');
  const [relatedId, setRelatedId] = useState('');

  // Sequence Form
  const [seqName, setSeqName] = useState('');
  const [seqDescription, setSeqDescription] = useState('');
  const [seqTarget, setSeqTarget] = useState<'lead' | 'contact' | 'deal'>('lead');
  const [seqTrigger, setSeqTrigger] = useState<'manual' | 'stage_change' | 'lead_created'>('manual');
  const [seqSteps, setSeqSteps] = useState<SequenceStep[]>([
    {
      stepNumber: 1,
      delayDays: 0,
      delayHours: 0,
      actionType: 'send_email',
      isAutomated: true,
    },
    {
      stepNumber: 2,
      delayDays: 2,
      delayHours: 0,
      actionType: 'create_task',
      taskTitle: 'Check in on sent proposal',
      taskPriority: 'medium',
      isAutomated: false,
    },
  ]);
  const [seqIsActive, setSeqIsActive] = useState(true);

  // Template Form
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState<TemplateCategory>('follow_up');
  const [tplSubject, setTplSubject] = useState('');
  const [tplBody, setTplBody] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const openCreateSequence = () => {
    setEditingSequence(null);
    setSeqName('');
    setSeqDescription('');
    setSeqTarget('lead');
    setSeqTrigger('manual');
    setSeqSteps([
      {
        stepNumber: 1,
        delayDays: 0,
        delayHours: 0,
        actionType: 'send_email',
        isAutomated: true,
      },
      {
        stepNumber: 2,
        delayDays: 3,
        delayHours: 0,
        actionType: 'create_task',
        taskTitle: 'Follow-up discovery call',
        taskPriority: 'high',
        isAutomated: false,
      },
    ]);
    setSeqIsActive(true);
    setSequenceModalOpen(true);
  };

  const openEditSequence = (seq: FollowUpSequence) => {
    setEditingSequence(seq);
    setSeqName(seq.name);
    setSeqDescription(seq.description || '');
    setSeqTarget(seq.targetEntityType);
    setSeqTrigger(seq.triggerType);
    setSeqSteps(seq.steps || []);
    setSeqIsActive(seq.isActive);
    setSequenceModalOpen(true);
  };

  const handleSaveSequence = async () => {
    if (!seqName.trim()) return;
    const payload = {
      name: seqName.trim(),
      description: seqDescription.trim(),
      targetEntityType: seqTarget,
      triggerType: seqTrigger,
      steps: seqSteps.map((s, idx) => ({ ...s, stepNumber: idx + 1 })),
      isActive: seqIsActive,
    };
    if (editingSequence) {
      await updateSequenceMutation.mutateAsync({ id: editingSequence._id, patch: payload });
    } else {
      await createSequenceMutation.mutateAsync(payload);
    }
    setSequenceModalOpen(false);
  };

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTplName('');
    setTplCategory('follow_up');
    setTplSubject('Follow-up regarding {{company.name}} partnership');
    setTplBody(
      'Hi {{contact.fullName}},\n\nI wanted to follow up on our previous conversation regarding {{company.name}}.\n\nPlease let me know when you might have 15 minutes this week.\n\nBest regards,\n{{sender.fullName}}'
    );
    setTemplateModalOpen(true);
  };

  const openEditTemplate = (tpl: EmailTemplate) => {
    setEditingTemplate(tpl);
    setTplName(tpl.name);
    setTplCategory(tpl.category);
    setTplSubject(tpl.subject);
    setTplBody(tpl.bodyHtml);
    setTemplateModalOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!tplName.trim() || !tplSubject.trim()) return;

    // Extract merge fields present in subject or body
    const foundFields = MERGE_FIELDS.map((m) => m.field).filter(
      (f) => tplSubject.includes(f) || tplBody.includes(f)
    );

    const payload = {
      name: tplName.trim(),
      category: tplCategory,
      subject: tplSubject.trim(),
      bodyHtml: tplBody,
      mergeFields: foundFields,
      isActive: true,
    };

    if (editingTemplate) {
      await updateTemplateMutation.mutateAsync({ id: editingTemplate._id, patch: payload });
    } else {
      await createTemplateMutation.mutateAsync(payload);
    }
    setTemplateModalOpen(false);
  };

  const insertMergeField = (field: string) => {
    setTplBody((prev) => `${prev} ${field} `);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleEnroll = async () => {
    if (!selectedSequence || !enrollEntityId.trim()) return;
    await enrollMutation.mutateAsync({
      sequenceId: selectedSequence._id,
      targetEntityType: enrollEntityType,
      targetEntityId: enrollEntityId.trim(),
    });
    setEnrollModalOpen(false);
  };

  const handleSendTestEmail = async () => {
    if (!sendTemplate || !recipientEmail.trim()) return;
    await sendEmailMutation.mutateAsync({
      templateId: sendTemplate._id,
      recipientEmail: recipientEmail.trim(),
      relatedToType: relatedType,
      relatedToId: relatedId.trim() || undefined,
    });
    setSendTestModalOpen(false);
  };

  return (
    <div className="crm-page space-y-6 p-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 border border-orange-200/60 text-[#f97316] shadow-xs">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1A1A1A]">Sequences & Email Templates</h1>
              <p className="text-xs text-[#7C756D]">
                Multi-step timed sales follow-ups, merge fields personalization, and timeline Activity logging
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Dual Tab Switcher */}
          <div className="flex rounded-xl bg-[#FAF6F0] p-1 border border-[#ECE0D6]">
            <button
              onClick={() => setActiveTab('sequences')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'sequences'
                  ? 'bg-white text-[#1A1A1A] shadow-xs'
                  : 'text-[#7C756D] hover:text-[#1A1A1A]'
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5 text-[#f97316]" />
              Follow-Up Sequences ({sequences.length})
            </button>
            <button
              onClick={() => setActiveTab('templates')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'templates'
                  ? 'bg-white text-[#1A1A1A] shadow-xs'
                  : 'text-[#7C756D] hover:text-[#1A1A1A]'
              }`}
            >
              <Mail className="h-3.5 w-3.5 text-blue-500" />
              Email Templates ({templates.length})
            </button>
          </div>

          {activeTab === 'sequences' ? (
            <button
              onClick={openCreateSequence}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Create Sequence</span>
            </button>
          ) : (
            <button
              onClick={openCreateTemplate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>New Email Template</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Tab 1: Follow-Up Sequences ── */}
      {activeTab === 'sequences' && (
        <div className="space-y-4">
          {sequencesLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
            </div>
          ) : sequences.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECE0D6] bg-white p-8 text-center">
              <ListOrdered className="h-10 w-10 text-[#A8A199] mb-3" />
              <h3 className="text-sm font-semibold text-[#1A1A1A]">No Follow-Up Sequences Built</h3>
              <p className="text-xs text-[#7C756D] mt-1 max-w-sm">
                Automate multi-touch sales sequences with scheduled delays, auto-sent emails, and rep task reminders.
              </p>
              <button
                onClick={openCreateSequence}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Follow-Up Sequence</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {sequences.map((seq) => (
                <div
                  key={seq._id}
                  className="rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-xs hover:border-[#f97316]/40 transition-all space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ea580c]">
                          Target: {seq.targetEntityType}
                        </span>
                        <h3 className="text-sm font-bold text-[#1A1A1A]">{seq.name}</h3>
                      </div>
                      {seq.description && (
                        <p className="text-xs text-[#7C756D] mt-1">{seq.description}</p>
                      )}
                    </div>

                    <button
                      onClick={() =>
                        updateSequenceMutation.mutate({
                          id: seq._id,
                          patch: { isActive: !seq.isActive },
                        })
                      }
                      className={`flex h-6 w-11 items-center rounded-full p-1 transition-colors ${
                        seq.isActive ? 'bg-[#f97316]' : 'bg-slate-200'
                      }`}
                    >
                      <div
                        className={`h-4 w-4 rounded-full bg-white shadow-md transform transition-transform ${
                          seq.isActive ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Multi-Step Timeline */}
                  <div className="rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-3 space-y-2.5">
                    <span className="text-[11px] font-bold text-[#7C756D] uppercase tracking-wider block">
                      Sequence Steps ({seq.steps.length})
                    </span>
                    <div className="relative pl-4 space-y-3 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#ECE0D6]">
                      {seq.steps.map((st: SequenceStep, i: number) => (
                        <div key={i} className="relative flex items-start gap-2.5 text-xs">
                          <div className="absolute -left-4 top-1 h-3 w-3 rounded-full bg-[#f97316] ring-2 ring-white" />
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#1A1A1A]">
                                Step {st.stepNumber}:{' '}
                                {st.actionType === 'send_email'
                                  ? 'Send Automated Email'
                                  : st.actionType === 'create_task'
                                  ? `Task: ${st.taskTitle || 'Follow-up'}`
                                  : 'Notify Sales Rep'}
                              </span>
                              <span className="text-[11px] text-[#7C756D] font-mono">
                                {st.delayDays === 0 && st.delayHours === 0
                                  ? 'Immediate'
                                  : `+${st.delayDays}d ${st.delayHours}h`}
                              </span>
                            </div>
                            {st.actionType === 'create_task' && (
                              <span className="inline-block mt-0.5 text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded">
                                Priority: {st.taskPriority || 'medium'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer Action buttons */}
                  <div className="flex items-center justify-between border-t border-[#ECE0D6] pt-3">
                    <span className="text-xs text-[#7C756D]">
                      Trigger: <strong className="capitalize">{seq.triggerType.replace('_', ' ')}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedSequence(seq);
                          setEnrollEntityType(seq.targetEntityType);
                          setEnrollEntityId('');
                          setEnrollModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-white bg-[#f97316] hover:bg-[#ea580c] transition-colors"
                      >
                        <UserCheck className="h-3 w-3" />
                        <span>Enroll Record</span>
                      </button>

                      <button
                        onClick={() => openEditSequence(seq)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#1A1A1A] bg-[#FAF6F0] border border-[#ECE0D6] hover:bg-white"
                      >
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => {
                          if (confirm(`Delete sequence "${seq.name}"?`)) {
                            deleteSequenceMutation.mutate(seq._id);
                          }
                        }}
                        className="p-1 text-[#A8A199] hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Tab 2: Email Templates & Merge Fields ── */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setCategoryFilter('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                categoryFilter === 'all'
                  ? 'bg-[#f97316] text-white shadow-xs'
                  : 'bg-white border border-[#ECE0D6] text-[#7C756D] hover:text-[#1A1A1A]'
              }`}
            >
              All Categories
            </button>
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  categoryFilter === cat.value
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'bg-white border border-[#ECE0D6] text-[#7C756D] hover:text-[#1A1A1A]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {templatesLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
            </div>
          ) : templates.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECE0D6] bg-white p-8 text-center">
              <Mail className="h-10 w-10 text-[#A8A199] mb-3" />
              <h3 className="text-sm font-semibold text-[#1A1A1A]">No Templates Found</h3>
              <p className="text-xs text-[#7C756D] mt-1 max-w-sm">
                Create reusable email templates with merge fields that automatically populate contact & deal details.
              </p>
              <button
                onClick={openCreateTemplate}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Email Template</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {templates.map((tpl) => (
                <div
                  key={tpl._id}
                  className="flex flex-col justify-between rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-xs hover:border-[#f97316]/40 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="rounded-lg bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                        {tpl.category.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] text-[#A8A199]">
                        {tpl.mergeFields?.length || 0} merge fields
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#1A1A1A]">{tpl.name}</h3>
                    <p className="text-xs text-[#7C756D] mt-1 font-medium italic truncate">
                      Subject: {tpl.subject}
                    </p>

                    <div className="mt-3 rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-2.5 text-xs text-[#7C756D] line-clamp-3 font-mono">
                      {tpl.bodyHtml}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#ECE0D6] pt-3 mt-4">
                    <button
                      onClick={() => {
                        setSendTemplate(tpl);
                        setRecipientEmail('');
                        setRelatedType('contact');
                        setRelatedId('');
                        setSendTestModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#f97316] bg-orange-50 border border-orange-200 hover:bg-orange-100"
                    >
                      <Send className="h-3 w-3" />
                      <span>Send & Log Activity</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditTemplate(tpl)}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-[#1A1A1A] hover:bg-[#FAF6F0]"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete template "${tpl.name}"?`)) {
                            deleteTemplateMutation.mutate(tpl._id);
                          }
                        }}
                        className="p-1 text-[#A8A199] hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Sequence Builder Modal ── */}
      <AnimatePresence>
        {sequenceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex h-[85vh] w-full max-w-2xl flex-col rounded-3xl border border-[#ECE0D6] bg-white shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#ECE0D6] px-6 py-4 bg-[#FAF6F0]">
                <h3 className="text-base font-bold text-[#1A1A1A]">
                  {editingSequence ? 'Edit Sequence' : 'Create Follow-Up Sequence'}
                </h3>
                <button onClick={() => setSequenceModalOpen(false)}>
                  <X className="h-5 w-5 text-[#7C756D]" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Sequence Name *</label>
                    <input
                      type="text"
                      value={seqName}
                      onChange={(e) => setSeqName(e.target.value)}
                      placeholder="e.g. Inbound Demo Follow-Up"
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Target Entity</label>
                    <FloatingDropdown
                      value={seqTarget}
                      onChange={(value) => setSeqTarget(value as any)}
                      options={[
                        { value: 'lead', label: 'Lead' },
                        { value: 'contact', label: 'Contact' },
                        { value: 'deal', label: 'Deal' },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Description</label>
                  <input
                    type="text"
                    value={seqDescription}
                    onChange={(e) => setSeqDescription(e.target.value)}
                    placeholder="Sequence description and goals"
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                {/* Steps List */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1A1A1A]">Timeline Steps</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSeqSteps((prev) => [
                          ...prev,
                          {
                            stepNumber: prev.length + 1,
                            delayDays: 3,
                            delayHours: 0,
                            actionType: 'send_email',
                            isAutomated: true,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#f97316]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Step</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {seqSteps.map((step, idx) => (
                      <div key={idx} className="rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1A1A1A]">Step {idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setSeqSteps((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className="text-[10px] text-[#7C756D] block">Delay (Days)</label>
                            <input
                              type="number"
                              value={step.delayDays}
                              onChange={(e) => {
                                const updated = [...seqSteps];
                                updated[idx].delayDays = Number(e.target.value);
                                setSeqSteps(updated);
                              }}
                              className="w-full rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-[#7C756D] block">Delay (Hours)</label>
                            <input
                              type="number"
                              value={step.delayHours}
                              onChange={(e) => {
                                const updated = [...seqSteps];
                                updated[idx].delayHours = Number(e.target.value);
                                setSeqSteps(updated);
                              }}
                              className="w-full rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[10px] text-[#7C756D] block">Action Type</label>
                            <ThemedSelect
                              value={step.actionType}
                              onChange={(e) => {
                                const updated = [...seqSteps];
                                updated[idx].actionType = e.target.value as any;
                                setSeqSteps(updated);
                              }}
                              className="w-full rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 text-xs"
                            >
                              <option value="send_email">Send Email Template</option>
                              <option value="create_task">Create Follow-Up Task</option>
                              <option value="notify_rep">In-App Notification</option>
                            </ThemedSelect>
                          </div>
                        </div>

                        {step.actionType === 'create_task' && (
                          <div>
                            <label className="text-[10px] text-[#7C756D] block">Task Title</label>
                            <input
                              type="text"
                              value={step.taskTitle || ''}
                              onChange={(e) => {
                                const updated = [...seqSteps];
                                updated[idx].taskTitle = e.target.value;
                                setSeqSteps(updated);
                              }}
                              placeholder="e.g. Call client about proposal"
                              className="w-full rounded-lg border border-[#ECE0D6] bg-white px-2 py-1 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#ECE0D6] px-6 py-4 bg-[#FAF6F0]">
                <button
                  type="button"
                  onClick={() => setSequenceModalOpen(false)}
                  className="rounded-xl border border-[#ECE0D6] bg-white px-4 py-2 text-xs font-semibold text-[#7C756D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSequence}
                  disabled={!seqName.trim()}
                  className="rounded-xl bg-[#f97316] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] disabled:opacity-50"
                >
                  Save Sequence
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Template Editor Modal with Merge Field Chips ── */}
      <AnimatePresence>
        {templateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex h-[90vh] w-full max-w-3xl flex-col rounded-3xl border border-[#ECE0D6] bg-white shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#ECE0D6] px-6 py-4 bg-[#FAF6F0]">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-[#f97316]" />
                  <h3 className="text-base font-bold text-[#1A1A1A]">
                    {editingTemplate ? 'Edit Email Template' : 'Create Email Template'}
                  </h3>
                </div>
                <button onClick={() => setTemplateModalOpen(false)}>
                  <X className="h-5 w-5 text-[#7C756D]" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Template Name *</label>
                    <input
                      type="text"
                      value={tplName}
                      onChange={(e) => setTplName(e.target.value)}
                      placeholder="e.g. Discovery Call Follow-Up"
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Category</label>
                    <ThemedSelect
                      value={tplCategory}
                      onChange={(e) => setTplCategory(e.target.value as TemplateCategory)}
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    >
                      {TEMPLATE_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </ThemedSelect>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Subject Line *</label>
                  <input
                    type="text"
                    value={tplSubject}
                    onChange={(e) => setTplSubject(e.target.value)}
                    placeholder="e.g. Following up on {{company.name}} discovery"
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                {/* Merge Field Toolbar */}
                <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-3">
                  <div className="flex items-center gap-1.5 mb-2 text-xs font-bold text-[#ea580c]">
                    <Sparkles className="h-4 w-4" />
                    <span>Click to Insert Dynamic Merge Fields:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MERGE_FIELDS.map((mf) => (
                      <button
                        key={mf.field}
                        type="button"
                        onClick={() => insertMergeField(mf.field)}
                        className="flex items-center gap-1 rounded-lg bg-white border border-orange-200 px-2 py-1 text-xs font-mono font-medium text-[#1A1A1A] hover:bg-orange-100 hover:border-orange-300 transition-colors shadow-xs"
                      >
                        <span>{mf.field}</span>
                        {copiedField === mf.field && <Check className="h-3 w-3 text-emerald-600" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Email Body Content *</label>
                  <textarea
                    rows={10}
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                    placeholder="Type email body here..."
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-3 text-xs font-sans text-[#1A1A1A] focus:border-[#f97316] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#ECE0D6] px-6 py-4 bg-[#FAF6F0]">
                <button
                  type="button"
                  onClick={() => setTemplateModalOpen(false)}
                  className="rounded-xl border border-[#ECE0D6] bg-white px-4 py-2 text-xs font-semibold text-[#7C756D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTemplate}
                  disabled={!tplName.trim() || !tplSubject.trim()}
                  className="rounded-xl bg-[#f97316] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] disabled:opacity-50"
                >
                  Save Email Template
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Enroll Record Modal ── */}
      <AnimatePresence>
        {enrollModalOpen && selectedSequence && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-[#ECE0D6] bg-white p-6 shadow-2xl"
            >
              <h3 className="text-base font-bold text-[#1A1A1A] mb-1">
                Enroll Record in Sequence
              </h3>
              <p className="text-xs text-[#7C756D] mb-4">
                Sequence: <strong className="text-[#f97316]">{selectedSequence.name}</strong>
              </p>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Target Entity Type</label>
                  <ThemedSelect
                    value={enrollEntityType}
                    onChange={(e) => setEnrollEntityType(e.target.value as any)}
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  >
                    <option value="lead">Lead</option>
                    <option value="contact">Contact</option>
                    <option value="deal">Deal</option>
                  </ThemedSelect>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Target Record ID *</label>
                  <input
                    type="text"
                    placeholder="Enter MongoDB _id of candidate lead, contact, or deal"
                    value={enrollEntityId}
                    onChange={(e) => setEnrollEntityId(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setEnrollModalOpen(false)}
                    className="rounded-xl border border-[#ECE0D6] px-4 py-2 text-xs font-medium text-[#7C756D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={!enrollEntityId.trim() || enrollMutation.isPending}
                    className="rounded-xl bg-[#f97316] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#ea580c]"
                  >
                    {enrollMutation.isPending ? 'Enrolling...' : 'Confirm Enrollment'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Test Send & Log Activity Modal ── */}
      <AnimatePresence>
        {sendTestModalOpen && sendTemplate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl border border-[#ECE0D6] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#ECE0D6] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Send className="h-5 w-5 text-[#f97316]" />
                  <h3 className="text-base font-bold text-[#1A1A1A]">Send & Log as Activity</h3>
                </div>
                <button onClick={() => setSendTestModalOpen(false)}>
                  <X className="h-4 w-4 text-[#7C756D]" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-3 text-xs space-y-1">
                  <span className="font-bold text-[#1A1A1A]">Template: {sendTemplate.name}</span>
                  <p className="text-[11px] text-[#7C756D]">Subject: {sendTemplate.subject}</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Recipient Email *</label>
                  <input
                    type="email"
                    placeholder="client@example.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Link Activity To</label>
                    <ThemedSelect
                      value={relatedType}
                      onChange={(e) => setRelatedType(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    >
                      <option value="contact">Contact</option>
                      <option value="lead">Lead</option>
                      <option value="deal">Deal</option>
                      <option value="company">Company</option>
                    </ThemedSelect>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Record ID (Optional)</label>
                    <input
                      type="text"
                      placeholder="MongoDB _id"
                      value={relatedId}
                      onChange={(e) => setRelatedId(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-xs text-blue-800 flex items-start gap-2">
                  <ActivityIcon className="h-4 w-4 mt-0.5 text-blue-600 flex-shrink-0" />
                  <span>
                    When sent, this email will automatically record an <strong>Activity</strong> on the entity's timeline with type <code>email</code>.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setSendTestModalOpen(false)}
                    className="rounded-xl border border-[#ECE0D6] px-4 py-2 text-xs font-medium text-[#7C756D]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSendTestEmail}
                    disabled={!recipientEmail.trim() || sendEmailMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#ea580c]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{sendEmailMutation.isPending ? 'Sending...' : 'Send & Log Activity'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
