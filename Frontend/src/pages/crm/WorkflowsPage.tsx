import ThemedSelect from '../../components/ui/ThemedSelect';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Play,
  Plus,
  Trash2,
  Clock,
  ArrowRight,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Eye,
  Settings2,
  ChevronDown,
  ChevronRight,
  Layers,
  Sparkles,
  RefreshCw,
  X,
  Mail,
  CheckSquare,
  Bell,
  UserCheck,
  Edit3,
} from 'lucide-react';
import {
  useCrmWorkflows,
  useCreateWorkflow,
  useUpdateWorkflow,
  useDeleteWorkflow,
  useTestRunWorkflow,
  useWorkflowRunLogs,
  useEmailTemplates,
  useSalesTeams,
} from '../../hooks/useCrm';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import {
  CrmWorkflow,
  WorkflowTargetEntity,
  WorkflowTriggerType,
  WorkflowConditionOperator,
  WorkflowCondition,
  WorkflowAction,
  CrmWorkflowRunLog,
} from '../../types/crm';

const ENTITY_OPTIONS: { value: WorkflowTargetEntity; label: string }[] = [
  { value: 'lead', label: 'Lead' },
  { value: 'deal', label: 'Deal' },
  { value: 'contact', label: 'Contact' },
  { value: 'company', label: 'Company' },
  { value: 'quote', label: 'Quote' },
  { value: 'sales_order', label: 'Sales Order' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'ticket', label: 'Support Ticket' },
];

const TRIGGER_TYPE_OPTIONS: { value: WorkflowTriggerType; label: string; desc: string }[] = [
  { value: 'record_created', label: 'Record Created', desc: 'Fires immediately when a new record is added' },
  { value: 'record_updated', label: 'Record Updated', desc: 'Fires whenever any field is modified' },
  { value: 'stage_changed', label: 'Stage Changed', desc: 'Fires when stage or status progresses' },
  { value: 'time_based', label: 'Time-Based Delay', desc: 'Fires X hours after record creation or update' },
];

const OPERATOR_OPTIONS: { value: WorkflowConditionOperator; label: string }[] = [
  { value: 'equals', label: 'Equals (=)' },
  { value: 'not_equals', label: 'Does Not Equal (≠)' },
  { value: 'greater_than', label: 'Greater Than (>)' },
  { value: 'less_than', label: 'Less Than (<)' },
  { value: 'contains', label: 'Contains Text' },
  { value: 'in', label: 'Is In List (comma-separated)' },
  { value: 'is_not_empty', label: 'Is Not Empty' },
];

const ACTION_TYPE_OPTIONS: { value: WorkflowAction['type']; label: string; icon: React.ReactNode }[] = [
  { value: 'create_task', label: 'Create Task', icon: <CheckSquare className="h-4 w-4 text-amber-500" /> },
  { value: 'send_email', label: 'Send Email', icon: <Mail className="h-4 w-4 text-blue-500" /> },
  { value: 'notify', label: 'In-App Notification', icon: <Bell className="h-4 w-4 text-purple-500" /> },
  { value: 'assign_owner', label: 'Assign Owner / Team', icon: <UserCheck className="h-4 w-4 text-emerald-500" /> },
  { value: 'update_field', label: 'Update Field Value', icon: <Edit3 className="h-4 w-4 text-orange-500" /> },
];

export const WorkflowsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'workflows' | 'logs'>('workflows');
  const [entityFilter, setEntityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [builderOpen, setBuilderOpen] = useState<boolean>(false);
  const [editingWorkflow, setEditingWorkflow] = useState<CrmWorkflow | null>(null);
  const [testRunModalOpen, setTestRunModalOpen] = useState<boolean>(false);
  const [testWorkflow, setTestWorkflow] = useState<CrmWorkflow | null>(null);
  const [testTargetId, setTestTargetId] = useState<string>('');
  const [testResult, setTestResult] = useState<any>(null);

  // Queries & Mutations
  const { data: workflowsData, isLoading: workflowsLoading } = useCrmWorkflows({
    targetEntity: entityFilter === 'all' ? undefined : entityFilter,
  });
  const { data: logsData, isLoading: logsLoading, refetch: refetchLogs } = useWorkflowRunLogs({ limit: 50 });
  const { data: templatesData } = useEmailTemplates();
  const { data: teamsData } = useSalesTeams();

  const createWorkflowMutation = useCreateWorkflow();
  const updateWorkflowMutation = useUpdateWorkflow();
  const deleteWorkflowMutation = useDeleteWorkflow();
  const testRunMutation = useTestRunWorkflow();

  const workflows = workflowsData?.workflows || [];
  const logs = logsData?.logs || [];
  const templates = templatesData?.templates || [];
  const teams = teamsData || [];

  const filteredWorkflows = workflows.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.description && w.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  // Builder Form State
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formTargetEntity, setFormTargetEntity] = useState<WorkflowTargetEntity>('deal');
  const [formTriggerType, setFormTriggerType] = useState<WorkflowTriggerType>('stage_changed');
  const [formTriggerField, setFormTriggerField] = useState('stage');
  const [formTriggerFrom, setFormTriggerFrom] = useState('');
  const [formTriggerTo, setFormTriggerTo] = useState('won');
  const [formTriggerHoursAfter, setFormTriggerHoursAfter] = useState<number>(24);
  const [formConditions, setFormConditions] = useState<WorkflowCondition[]>([]);
  const [formActions, setFormActions] = useState<WorkflowAction[]>([
    {
      type: 'create_task',
      taskTitle: 'Follow up on automated workflow trigger',
      taskPriority: 'high',
      taskDueDays: 2,
    },
  ]);
  const [formIsActive, setFormIsActive] = useState(true);

  const openCreateBuilder = () => {
    setEditingWorkflow(null);
    setFormName('');
    setFormDescription('');
    setFormTargetEntity('deal');
    setFormTriggerType('stage_changed');
    setFormTriggerField('stage');
    setFormTriggerFrom('');
    setFormTriggerTo('won');
    setFormTriggerHoursAfter(24);
    setFormConditions([{ field: 'amount', operator: 'greater_than', value: 1000 }]);
    setFormActions([
      {
        type: 'notify',
        notifyTitle: 'Deal Reached Won Stage!',
        notifyMessage: 'High-value deal marked as won. Please review kickoff items.',
        notifyTarget: 'owner',
      },
      {
        type: 'create_task',
        taskTitle: 'Execute Customer Kickoff Call',
        taskPriority: 'urgent',
        taskDueDays: 1,
      },
    ]);
    setFormIsActive(true);
    setBuilderOpen(true);
  };

  const openEditBuilder = (wf: CrmWorkflow) => {
    setEditingWorkflow(wf);
    setFormName(wf.name);
    setFormDescription(wf.description || '');
    setFormTargetEntity(wf.targetEntity);
    setFormTriggerType(wf.trigger.type);
    setFormTriggerField(wf.trigger.field || '');
    setFormTriggerFrom(wf.trigger.fromValue || '');
    setFormTriggerTo(wf.trigger.toValue || '');
    setFormTriggerHoursAfter(wf.trigger.hoursAfter || 24);
    setFormConditions(wf.conditions || []);
    setFormActions(wf.actions || []);
    setFormIsActive(wf.isActive);
    setBuilderOpen(true);
  };

  const handleSaveWorkflow = async () => {
    if (!formName.trim()) return;

    const payload: Partial<CrmWorkflow> = {
      name: formName.trim(),
      description: formDescription.trim(),
      targetEntity: formTargetEntity,
      trigger: {
        type: formTriggerType,
        field: formTriggerType === 'stage_changed' ? (formTriggerField || 'stage') : formTriggerField,
        fromValue: formTriggerFrom || undefined,
        toValue: formTriggerTo || undefined,
        hoursAfter: formTriggerType === 'time_based' ? Number(formTriggerHoursAfter) : undefined,
      },
      conditions: formConditions.map((c) => ({
        field: c.field,
        operator: c.operator,
        value: !isNaN(Number(c.value)) && c.value !== '' ? Number(c.value) : c.value,
      })),
      actions: formActions,
      isActive: formIsActive,
    };

    if (editingWorkflow) {
      await updateWorkflowMutation.mutateAsync({ id: editingWorkflow._id, patch: payload });
    } else {
      await createWorkflowMutation.mutateAsync(payload);
    }
    setBuilderOpen(false);
  };

  const handleAddCondition = () => {
    setFormConditions((prev) => [...prev, { field: 'status', operator: 'equals', value: 'active' }]);
  };

  const handleRemoveCondition = (index: number) => {
    setFormConditions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddAction = (type: WorkflowAction['type'] = 'notify') => {
    if (type === 'create_task') {
      setFormActions((prev) => [
        ...prev,
        { type, taskTitle: 'New Task from Automation', taskPriority: 'medium', taskDueDays: 3 },
      ]);
    } else if (type === 'send_email') {
      setFormActions((prev) => [
        ...prev,
        { type, recipientType: 'contact', emailSubject: 'Automated Update', emailBody: 'Hello {{contact.fullName}}' },
      ]);
    } else if (type === 'assign_owner') {
      setFormActions((prev) => [
        ...prev,
        { type, assignMethod: 'specific_user' },
      ]);
    } else if (type === 'update_field') {
      setFormActions((prev) => [
        ...prev,
        { type, updateField: 'status', updateValue: 'qualified' },
      ]);
    } else {
      setFormActions((prev) => [
        ...prev,
        { type: 'notify', notifyTitle: 'Workflow Notification', notifyMessage: 'Action triggered automatically', notifyTarget: 'owner' },
      ]);
    }
  };

  const handleRemoveAction = (index: number) => {
    setFormActions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTestRun = async () => {
    if (!testWorkflow) return;
    try {
      const res = await testRunMutation.mutateAsync({
        id: testWorkflow._id,
        targetId: testTargetId.trim() || undefined,
      });
      setTestResult(res);
    } catch {
      // handled by mutation
    }
  };

  return (
    <div className="crm-page space-y-6 p-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 border border-orange-200/60 text-[#f97316] shadow-xs">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1A1A1A]">CRM Workflow Engine</h1>
              <p className="text-xs text-[#7C756D]">
                Visual multi-action event triggers, conditional logic branches, and automated execution logs
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab Switcher */}
          <div className="flex rounded-xl bg-[#FAF6F0] p-1 border border-[#ECE0D6]">
            <button
              onClick={() => setActiveTab('workflows')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'workflows'
                  ? 'bg-white text-[#1A1A1A] shadow-xs'
                  : 'text-[#7C756D] hover:text-[#1A1A1A]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#f97316]" />
              Automations ({workflows.length})
            </button>
            <button
              onClick={() => {
                setActiveTab('logs');
                refetchLogs();
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'logs'
                  ? 'bg-white text-[#1A1A1A] shadow-xs'
                  : 'text-[#7C756D] hover:text-[#1A1A1A]'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-blue-500" />
              Execution Run Logs
            </button>
          </div>

          <button
            onClick={openCreateBuilder}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] transition-all hover:scale-102 active:scale-98"
          >
            <Plus className="h-4 w-4" />
            <span>Create Workflow</span>
          </button>
        </div>
      </div>

      {/* ── KPI Summary Cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Total Workflows</span>
            <Layers className="h-4 w-4 text-[#f97316]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1A1A1A]">{workflows.length}</span>
            <span className="text-xs text-emerald-600 font-medium">
              {workflows.filter((w) => w.isActive).length} active
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Total Runs Logged</span>
            <Play className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1A1A1A]">
              {workflows.reduce((acc, w) => acc + (w.runCount || 0), 0)}
            </span>
            <span className="text-xs text-[#7C756D]">executions</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Success Rate</span>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1A1A1A]">
              {logs.length > 0
                ? `${Math.round((logs.filter((l) => l.status === 'success').length / logs.length) * 100)}%`
                : '100%'}
            </span>
            <span className="text-xs text-[#7C756D]">real-time</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7C756D]">
            <span>Trigger Types</span>
            <Sparkles className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1 text-xs font-semibold text-[#1A1A1A]">
            <span className="rounded-md bg-purple-50 px-2 py-0.5 text-purple-700">Events</span>
            <span className="rounded-md bg-orange-50 px-2 py-0.5 text-orange-700">Stages</span>
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-blue-700">Time-delay</span>
          </div>
        </div>
      </div>

      {/* ── Main Tab Content ── */}
      {activeTab === 'workflows' ? (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#ECE0D6] bg-white p-3 shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#A8A199]" />
              <input
                type="text"
                placeholder="Search workflows by name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] py-2 pl-9 pr-3 text-xs text-[#1A1A1A] placeholder-[#A8A199] focus:border-[#f97316] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#7C756D]">Target Entity:</span>
              <FloatingDropdown
                value={entityFilter}
                onChange={setEntityFilter}
                options={[
                  { value: 'all', label: 'All Entities' },
                  ...ENTITY_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
                ]}
                size="sm"
                fullWidth={false}
              />
            </div>
          </div>

          {/* Workflows Grid */}
          {workflowsLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
            </div>
          ) : filteredWorkflows.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[#ECE0D6] bg-white p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#f97316] mb-3">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-[#1A1A1A]">No Workflows Found</h3>
              <p className="text-xs text-[#7C756D] mt-1 max-w-sm">
                Create your first automated workflow rule to trigger emails, assign sales reps, and escalate overdue tasks.
              </p>
              <button
                onClick={openCreateBuilder}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c]"
              >
                <Plus className="h-4 w-4" />
                <span>Build New Workflow</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredWorkflows.map((wf) => (
                <div
                  key={wf._id}
                  className="group relative rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-xs transition-all hover:border-[#f97316]/40 hover:shadow-md"
                >
                  {/* Top Bar: Title, Target Badge, Active Toggle */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-orange-50 border border-orange-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ea580c]">
                          {wf.targetEntity}
                        </span>
                        <h3 className="text-sm font-bold text-[#1A1A1A] truncate">{wf.name}</h3>
                      </div>
                      {wf.description && (
                        <p className="text-xs text-[#7C756D] mt-1 line-clamp-2">{wf.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateWorkflowMutation.mutate({
                            id: wf._id,
                            patch: { isActive: !wf.isActive },
                          })
                        }
                        className={`flex h-6 w-11 items-center rounded-full p-1 transition-colors ${
                          wf.isActive ? 'bg-[#f97316]' : 'bg-slate-200'
                        }`}
                        title={wf.isActive ? 'Disable Workflow' : 'Activate Workflow'}
                      >
                        <div
                          className={`h-4 w-4 rounded-full bg-white shadow-md transform transition-transform ${
                            wf.isActive ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Visual Flow Representation Node Diagram */}
                  <div className="my-4 rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] p-3 space-y-2">
                    {/* Trigger Step */}
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-100 text-purple-700 text-[10px] font-bold">
                        1
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1A1A]">
                        <span className="text-purple-600">Trigger:</span>
                        <span className="capitalize">{wf.trigger.type.replace('_', ' ')}</span>
                        {wf.trigger.type === 'stage_changed' && (
                          <span className="font-normal text-[#7C756D]">
                            ({wf.trigger.fromValue || 'any'} → {wf.trigger.toValue || 'any'})
                          </span>
                        )}
                        {wf.trigger.type === 'time_based' && (
                          <span className="font-normal text-[#7C756D]">
                            ({wf.trigger.hoursAfter}h delay)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Conditions Step */}
                    <div className="flex items-center gap-2 pl-3 border-l-2 border-purple-200">
                      <div className="flex h-5 w-5 items-center justify-center rounded-lg bg-blue-100 text-blue-700 text-[10px] font-bold">
                        2
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-xs">
                        <span className="text-blue-600 font-semibold">Conditions ({wf.conditions.length}):</span>
                        {wf.conditions.length === 0 ? (
                          <span className="text-[#7C756D] italic">Always executes</span>
                        ) : (
                          wf.conditions.map((c: WorkflowCondition, i: number) => (
                            <span key={i} className="rounded-md bg-white border border-[#ECE0D6] px-1.5 py-0.5 text-[11px] font-medium text-[#1A1A1A]">
                              {c.field} {c.operator.replace('_', ' ')} {String(c.value)}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Actions Step */}
                    <div className="flex items-center gap-2 pl-3 border-l-2 border-blue-200">
                      <div className="flex h-5 w-5 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        3
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-emerald-600 font-semibold">Actions ({wf.actions.length}):</span>
                        {wf.actions.map((act: WorkflowAction, i: number) => (
                          <span key={i} className="flex items-center gap-1 rounded-md bg-white border border-[#ECE0D6] px-2 py-0.5 text-[11px] font-medium text-[#1A1A1A]">
                            {act.type === 'create_task' && <CheckSquare className="h-3 w-3 text-amber-500" />}
                            {act.type === 'send_email' && <Mail className="h-3 w-3 text-blue-500" />}
                            {act.type === 'notify' && <Bell className="h-3 w-3 text-purple-500" />}
                            {act.type === 'assign_owner' && <UserCheck className="h-3 w-3 text-emerald-500" />}
                            {act.type === 'update_field' && <Edit3 className="h-3 w-3 text-orange-500" />}
                            <span className="capitalize">{act.type.replace('_', ' ')}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Footer Meta & Controls */}
                  <div className="flex items-center justify-between border-t border-[#ECE0D6] pt-3 text-xs text-[#7C756D]">
                    <div className="flex items-center gap-3">
                      <span>Runs: <strong className="text-[#1A1A1A]">{wf.runCount || 0}</strong></span>
                      {wf.lastRunAt && (
                        <span>Last run: {new Date(wf.lastRunAt).toLocaleDateString()}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setTestWorkflow(wf);
                          setTestTargetId('');
                          setTestResult(null);
                          setTestRunModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                      >
                        <Play className="h-3 w-3" />
                        <span>Test Run</span>
                      </button>

                      <button
                        onClick={() => openEditBuilder(wf)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#1A1A1A] bg-[#FAF6F0] border border-[#ECE0D6] hover:bg-white transition-colors"
                      >
                        <Settings2 className="h-3 w-3 text-[#f97316]" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => {
                          if (confirm(`Delete workflow "${wf.name}"?`)) {
                            deleteWorkflowMutation.mutate(wf._id);
                          }
                        }}
                        className="rounded-lg p-1 text-[#A8A199] hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete Workflow"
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
      ) : (
        /* ── Execution Run Logs Tab ── */
        <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-xs">
          <div className="flex items-center justify-between border-b border-[#ECE0D6] px-4 py-3 bg-[#FAF6F0]">
            <div>
              <h3 className="text-xs font-bold text-[#1A1A1A]">Real-Time Workflow Run Audit Trail</h3>
              <p className="text-[11px] text-[#7C756D]">
                Detailed conditions evaluated, actions executed, duration (ms), and payload outcomes
              </p>
            </div>
            <button
              onClick={() => refetchLogs()}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#7C756D] bg-white border border-[#ECE0D6] hover:text-[#1A1A1A]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {logsLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="h-8 w-8 text-[#A8A199] mx-auto mb-2" />
              <p className="text-xs font-semibold text-[#1A1A1A]">No Execution Logs Yet</p>
              <p className="text-[11px] text-[#7C756D] mt-0.5">Logs will automatically populate when workflows trigger</p>
            </div>
          ) : (
            <div className="divide-y divide-[#ECE0D6]">
              {logs.map((log: CrmWorkflowRunLog) => (
                <div key={log._id} className="p-4 hover:bg-[#FAF6F0]/40 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold ${
                          log.status === 'success'
                            ? 'bg-emerald-100 text-emerald-700'
                            : log.status === 'failed'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {log.status === 'success' ? '✓' : log.status === 'failed' ? '✕' : '–'}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#1A1A1A]">{log.workflowName}</span>
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                            {log.targetEntity}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#7C756D]">
                          Trigger: {log.triggerType} · Target ID: {log.targetId}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#7C756D]">
                      <span className="font-mono text-[11px] bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                        {log.executionDurationMs} ms
                      </span>
                      <span>{new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </div>

                  {/* Conditions & Actions breakdown */}
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-[#ECE0D6] bg-white p-2.5">
                      <span className="text-[11px] font-bold text-[#7C756D] uppercase tracking-wider block mb-1">
                        Conditions Evaluated ({log.conditionsEvaluated?.length || 0})
                      </span>
                      {log.conditionsEvaluated?.length === 0 ? (
                        <span className="text-[11px] text-[#A8A199] italic">No conditions (unconditional)</span>
                      ) : (
                        <div className="space-y-1">
                          {log.conditionsEvaluated?.map((c, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span>
                                {c.field} {c.operator} {String(c.expectedValue)}
                              </span>
                              <span
                                className={`font-semibold ${
                                  c.matched ? 'text-emerald-600' : 'text-red-500'
                                }`}
                              >
                                {c.matched ? 'MATCHED' : `FAILED (${String(c.actualValue)})`}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#ECE0D6] bg-white p-2.5">
                      <span className="text-[11px] font-bold text-[#7C756D] uppercase tracking-wider block mb-1">
                        Actions Executed ({log.actionsExecuted?.length || 0})
                      </span>
                      {log.actionsExecuted?.length === 0 ? (
                        <span className="text-[11px] text-[#A8A199] italic">None executed (conditions not met)</span>
                      ) : (
                        <div className="space-y-1">
                          {log.actionsExecuted?.map((act, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span className="capitalize">{act.actionType.replace('_', ' ')}</span>
                              <span
                                className={`font-semibold ${
                                  act.status === 'success' ? 'text-emerald-600' : 'text-red-500'
                                }`}
                              >
                                {act.status.toUpperCase()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Visual Builder Drawer / Modal ── */}
      <AnimatePresence>
        {builderOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative flex h-[90vh] w-full max-w-4xl flex-col rounded-3xl border border-[#ECE0D6] bg-white shadow-2xl overflow-hidden"
            >
              {/* Builder Header */}
              <div className="flex items-center justify-between border-b border-[#ECE0D6] px-6 py-4 bg-[#FAF6F0]">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-[#f97316]">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#1A1A1A]">
                      {editingWorkflow ? 'Edit Workflow Automation' : 'Visual Workflow Builder'}
                    </h2>
                    <p className="text-xs text-[#7C756D]">
                      Configure event trigger, evaluate criteria, and chain automated actions
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setBuilderOpen(false)}
                  className="rounded-xl p-1.5 text-[#7C756D] hover:bg-white hover:text-[#1A1A1A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Builder Canvas Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* 1. Basic Metadata */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Workflow Rule Name *</label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. High-Value Deal Kickoff Automation"
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs text-[#1A1A1A] focus:border-[#f97316] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Target Entity *</label>
                    <FloatingDropdown
                      value={formTargetEntity}
                      onChange={(value) => setFormTargetEntity(value as WorkflowTargetEntity)}
                      options={ENTITY_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">Description (Optional)</label>
                    <input
                      type="text"
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder="Explain what this automation accomplishes..."
                      className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs text-[#1A1A1A] focus:border-[#f97316] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. Visual Flow Node: Trigger */}
                <div className="rounded-2xl border-2 border-purple-200 bg-purple-50/40 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white">
                      1
                    </span>
                    <h3 className="text-sm font-bold text-purple-900">Trigger Event</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-purple-900 block mb-1">Trigger Type</label>
                      <FloatingDropdown
                        value={formTriggerType}
                        onChange={(value) => setFormTriggerType(value as WorkflowTriggerType)}
                        options={TRIGGER_TYPE_OPTIONS.map((t) => ({ value: t.value, label: t.label }))}
                      />
                    </div>

                    {formTriggerType === 'stage_changed' && (
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs font-medium text-purple-900 block mb-1">From Stage</label>
                          <input
                            type="text"
                            placeholder="any"
                            value={formTriggerFrom}
                            onChange={(e) => setFormTriggerFrom(e.target.value)}
                            className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs text-[#1A1A1A]"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs font-medium text-purple-900 block mb-1">To Stage *</label>
                          <input
                            type="text"
                            placeholder="won"
                            value={formTriggerTo}
                            onChange={(e) => setFormTriggerTo(e.target.value)}
                            className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs text-[#1A1A1A]"
                          />
                        </div>
                      </div>
                    )}

                    {formTriggerType === 'time_based' && (
                      <div>
                        <label className="text-xs font-medium text-purple-900 block mb-1">Delay (Hours after event)</label>
                        <input
                          type="number"
                          value={formTriggerHoursAfter}
                          onChange={(e) => setFormTriggerHoursAfter(Number(e.target.value))}
                          className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs text-[#1A1A1A]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Arrow connector */}
                <div className="flex justify-center -my-3">
                  <div className="h-6 w-0.5 bg-[#ECE0D6]" />
                </div>

                {/* 3. Visual Flow Node: Conditions */}
                <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/40 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        2
                      </span>
                      <h3 className="text-sm font-bold text-blue-900">Decision Criteria & Conditions (All Must Match)</h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCondition}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Condition</span>
                    </button>
                  </div>

                  {formConditions.length === 0 ? (
                    <p className="text-xs text-blue-800 italic bg-white/60 p-3 rounded-xl border border-blue-100">
                      No criteria added. This workflow will unconditionally execute whenever the trigger event occurs.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {formConditions.map((cond, index) => (
                        <div key={index} className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-2.5 border border-blue-100 shadow-xs">
                          <input
                            type="text"
                            placeholder="Field (e.g. amount)"
                            value={cond.field}
                            onChange={(e) => {
                              const updated = [...formConditions];
                              updated[index].field = e.target.value;
                              setFormConditions(updated);
                            }}
                            className="flex-1 min-w-[120px] rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                          />
                          <ThemedSelect
                            value={cond.operator}
                            onChange={(e) => {
                              const updated = [...formConditions];
                              updated[index].operator = e.target.value as WorkflowConditionOperator;
                              setFormConditions(updated);
                            }}
                            className="rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                          >
                            {OPERATOR_OPTIONS.map((op) => (
                              <option key={op.value} value={op.value}>{op.label}</option>
                            ))}
                          </ThemedSelect>
                          <input
                            type="text"
                            placeholder="Value (e.g. 1000)"
                            value={cond.value}
                            onChange={(e) => {
                              const updated = [...formConditions];
                              updated[index].value = e.target.value;
                              setFormConditions(updated);
                            }}
                            className="flex-1 min-w-[120px] rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveCondition(index)}
                            className="p-1 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Arrow connector */}
                <div className="flex justify-center -my-3">
                  <div className="h-6 w-0.5 bg-[#ECE0D6]" />
                </div>

                {/* 4. Visual Flow Node: Actions Execution Chain */}
                <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                        3
                      </span>
                      <h3 className="text-sm font-bold text-emerald-900">Action Execution Chain (In Order)</h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-emerald-800 font-medium">Add Action:</span>
                      {ACTION_TYPE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleAddAction(opt.value)}
                          className="flex items-center gap-1 rounded-lg bg-white border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors shadow-xs"
                        >
                          {opt.icon}
                          <span className="hidden sm:inline">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {formActions.map((action, index) => (
                      <div key={index} className="rounded-xl border border-emerald-200 bg-white p-3 shadow-xs space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800">
                              {index + 1}
                            </span>
                            <span className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">
                              Action: {action.type.replace('_', ' ')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAction(index)}
                            className="p-1 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Action Specific Fields */}
                        {action.type === 'create_task' && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className="sm:col-span-2">
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Task Title *</label>
                              <input
                                type="text"
                                value={action.taskTitle || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].taskTitle = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Priority</label>
                              <ThemedSelect
                                value={action.taskPriority || 'medium'}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].taskPriority = e.target.value as any;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                              </ThemedSelect>
                            </div>
                          </div>
                        )}

                        {action.type === 'notify' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Notification Title *</label>
                              <input
                                type="text"
                                value={action.notifyTitle || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].notifyTitle = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Recipient Role</label>
                              <ThemedSelect
                                value={action.notifyTarget || 'owner'}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].notifyTarget = e.target.value as any;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              >
                                <option value="owner">Record Owner</option>
                                <option value="assigned_rep">Assigned Rep</option>
                                <option value="manager">Sales Manager</option>
                              </ThemedSelect>
                            </div>
                            <div className="sm:col-span-2">
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Message Content</label>
                              <input
                                type="text"
                                value={action.notifyMessage || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].notifyMessage = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {action.type === 'send_email' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Choose Template</label>
                              <ThemedSelect
                                value={action.emailTemplateId || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].emailTemplateId = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              >
                                <option value="">-- Custom Email / No Template --</option>
                                {templates.map((tpl) => (
                                  <option key={tpl._id} value={tpl._id}>{tpl.name}</option>
                                ))}
                              </ThemedSelect>
                            </div>
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Recipient Target</label>
                              <ThemedSelect
                                value={action.recipientType || 'contact'}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].recipientType = e.target.value as any;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              >
                                <option value="contact">Contact Email</option>
                                <option value="owner">Record Owner</option>
                                <option value="manager">Manager</option>
                                <option value="custom_email">Custom Specific Email</option>
                              </ThemedSelect>
                            </div>
                          </div>
                        )}

                        {action.type === 'assign_owner' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Assignment Method</label>
                              <ThemedSelect
                                value={action.assignMethod || 'round_robin_team'}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].assignMethod = e.target.value as any;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              >
                                <option value="round_robin_team">Round Robin Team</option>
                                <option value="territory_rule">Territory Rule</option>
                              </ThemedSelect>
                            </div>
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Target Team</label>
                              <ThemedSelect
                                value={action.assignedTeamId || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].assignedTeamId = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              >
                                <option value="">-- Default Sales Team --</option>
                                {teams.map((t) => (
                                  <option key={t._id} value={t._id}>{t.name}</option>
                                ))}
                              </ThemedSelect>
                            </div>
                          </div>
                        )}

                        {action.type === 'update_field' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">Field Name</label>
                              <input
                                type="text"
                                placeholder="e.g. status"
                                value={action.updateField || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].updateField = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-[#7C756D] block mb-0.5">New Value</label>
                              <input
                                type="text"
                                placeholder="e.g. qualified"
                                value={action.updateValue || ''}
                                onChange={(e) => {
                                  const updated = [...formActions];
                                  updated[index].updateValue = e.target.value;
                                  setFormActions(updated);
                                }}
                                className="w-full rounded-lg border border-[#ECE0D6] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Builder Footer */}
              <div className="flex items-center justify-between border-t border-[#ECE0D6] px-6 py-4 bg-[#FAF6F0]">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isActiveCheck"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="h-4 w-4 rounded text-[#f97316] focus:ring-[#f97316]"
                  />
                  <label htmlFor="isActiveCheck" className="text-xs font-semibold text-[#1A1A1A]">
                    Enable this workflow rule immediately
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBuilderOpen(false)}
                    className="rounded-xl border border-[#ECE0D6] bg-white px-4 py-2 text-xs font-semibold text-[#7C756D] hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveWorkflow}
                    disabled={!formName.trim() || createWorkflowMutation.isPending || updateWorkflowMutation.isPending}
                    className="rounded-xl bg-[#f97316] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea580c] disabled:opacity-50"
                  >
                    {editingWorkflow ? 'Update Workflow' : 'Save & Deploy Workflow'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Test Run Workflow Modal ── */}
      <AnimatePresence>
        {testRunModalOpen && testWorkflow && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl border border-[#ECE0D6] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#ECE0D6] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Play className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-[#1A1A1A]">Test Run Workflow</h3>
                </div>
                <button onClick={() => setTestRunModalOpen(false)}>
                  <X className="h-4 w-4 text-[#7C756D]" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#1A1A1A]">
                    Workflow: <span className="font-bold text-[#f97316]">{testWorkflow.name}</span>
                  </p>
                  <p className="text-[11px] text-[#7C756D] mt-0.5">
                    Target Entity: <span className="font-semibold uppercase">{testWorkflow.targetEntity}</span>
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1A1A1A] block mb-1">
                    Specific Target Record ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Leave blank to automatically evaluate sample active record"
                    value={testTargetId}
                    onChange={(e) => setTestTargetId(e.target.value)}
                    className="w-full rounded-xl border border-[#ECE0D6] bg-[#FAF6F0] px-3 py-2 text-xs text-[#1A1A1A] focus:border-[#f97316] focus:bg-white focus:outline-none"
                  />
                </div>

                {testResult && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{testResult.message}</span>
                    </div>
                    <p className="text-[11px] text-emerald-700">
                      Evaluated {testResult.executionResults?.length || 0} candidate records. Audit logs recorded!
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setTestRunModalOpen(false)}
                    className="rounded-xl border border-[#ECE0D6] px-4 py-2 text-xs font-medium text-[#7C756D]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleTestRun}
                    disabled={testRunMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{testRunMutation.isPending ? 'Executing...' : 'Execute Test Run'}</span>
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
