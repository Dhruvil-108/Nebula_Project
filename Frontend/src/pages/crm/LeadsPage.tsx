import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import {
  UserPlus,
  Search,
  RefreshCw,
  Trash2,
  ArrowRightLeft,
  Loader2,
  Mail,
  Phone,
  Building2 as BuildingIcon,
  DollarSign,
  X,
  Sparkles,
  Download,
  UploadCloud,
  Tag,
  Megaphone,
  CheckCircle2,
  Copy,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import {
  useLeads,
  useCreateLead,
  useDeleteLead,
  useConvertLead,
  useExportCrmData,
  useLeadAiEnrichment,
  useLeadAiScore,
  useNextBestAction,
  useSubmitInsightFeedback,
  useUpdateLead,
  useCustomFields,
  useCampaigns,
} from '../../hooks/useCrm';
import { StagePill } from '../../components/crm/StagePill';
import { Drawer } from '../../components/crm/Drawer';
import { ActivityTimeline } from '../../components/crm/ActivityTimeline';
import { InfoTile } from '../../components/crm/InfoTile';
import { AiSuggestionBadge } from '../../components/crm/AiSuggestionBadge';
import { SalesCopilotDrawer } from '../../components/crm/SalesCopilotDrawer';
import { CsvImportModal } from '../../components/crm/CsvImportModal';
import { CustomFieldRenderer } from '../../components/crm/CustomFieldRenderer';
import { AskCrmSearchBar } from '../../components/crm/AskCrmSearchBar';
import { DuplicateMergeModal } from '../../components/crm/DuplicateMergeModal';
import { MeetingNotesAiModal } from '../../components/crm/MeetingNotesAiModal';
import { EmailAssistModal } from '../../components/crm/EmailAssistModal';
import { crmApi } from '../../lib/crmApi';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import {
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  LEAD_SOURCES,
  SOURCE_LABELS,
  type Lead,
  type LeadStatus,
  type LeadSource,
} from '../../types/crm';

interface OwnerOption {
  id: string;
  fullName: string;
  email?: string;
  role?: string;
}

const initialForm = {
  leadName: '',
  company: '',
  email: '',
  phone: '',
  source: 'other' as LeadSource,
  industry: '',
  status: 'new' as LeadStatus,
  owner: '',
  notes: '',
  campaignId: '',
  tags: '',
  customFields: {} as Record<string, any>,
};

export const LeadsPage: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canCreate = can('create');
  const canEdit = can('edit');
  const canDelete = can('delete');
  const canExport = can('export');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showMeetingNotesModal, setShowMeetingNotesModal] = useState(false);
  const [showEmailAssistModal, setShowEmailAssistModal] = useState(false);
  const [dismissedAi, setDismissedAi] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);

  const exportMutation = useExportCrmData();
  const updateMutation = useUpdateLead();
  const { data: aiEnrichment, isLoading: aiLoading } = useLeadAiEnrichment(selectedLeadId);
  const { data: leadScoreData } = useLeadAiScore(selectedLeadId);
  const { data: nbaData } = useNextBestAction('lead', selectedLeadId);
  const feedbackMutation = useSubmitInsightFeedback();
  const { data: customFieldDefs } = useCustomFields('lead');
  const { data: campaigns } = useCampaigns();

  // Owner dropdown options — org user list
  const { data: owners } = useQuery<OwnerOption[]>({
    queryKey: ['crm', 'owners'],
    queryFn: async () => {
      const res = await apiClient.get<{ users: OwnerOption[] }>('/users');
      return res.data.users.filter((user) => user.id && user.fullName);
    },
    staleTime: 1000 * 60 * 5,
  });

  const { data: leads, isLoading, isError, refetch } = useLeads({
    search: search || undefined,
    status: statusFilter || undefined,
    owner: ownerFilter || undefined,
    campaignId: campaignFilter || undefined,
  });

  const { data: leadDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['crm', 'lead', selectedLeadId],
    queryFn: () => crmApi.getLead(selectedLeadId!),
    enabled: !!selectedLeadId,
  });

  const createMutation = useCreateLead();
  const deleteMutation = useDeleteLead();
  const convertMutation = useConvertLead();

  const ownerName = (owner: Lead['owner']) => owner?.fullName || 'Unassigned';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.leadName.trim()) return;

    const parsedTags = form.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    createMutation.mutate(
      {
        leadName: form.leadName,
        company: form.company,
        email: form.email,
        phone: form.phone,
        source: form.source,
        industry: form.industry,
        status: form.status,
        owner: form.owner || undefined,
        campaignId: form.campaignId || undefined,
        tags: parsedTags,
        customFields: form.customFields,
        notes: form.notes,
      },
      {
        onSuccess: () => {
          setShowCreate(false);
          setForm(initialForm);
        },
      }
    );
  };

  const handleConvert = (lead: Lead) => {
    const amountStr = window.prompt(
      `Convert "${lead.leadName}" to Contact + Deal.\nEnter opening deal amount (USD):`,
      '0'
    );
    if (amountStr === null) return;
    const amount = Number(amountStr) || 0;
    convertMutation.mutate({ id: lead._id, dealAmount: amount });
    setSelectedLeadId(null);
  };

  const inputCls =
    'w-full rounded-lg border border-[#ECE0D6] bg-white px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#9B9B9B] focus:outline-none focus:ring-2 focus:ring-[#f97316]/25 focus:border-[#f97316] transition-all';

  return (
    <div className="crm-submodule-page p-6 md:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Leads</h2>
          <p className="text-sm text-[#6B6B6B] mt-1">
            {isLoading
              ? 'Loading leads...'
              : isError
                ? 'Unable to load leads'
                : `${leads?.length ?? 0} lead${(leads?.length ?? 0) === 1 ? '' : 's'} in your workspace`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed] border border-[#ECE0D6] transition-colors"
              title="Import leads from CSV"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Import CSV
            </button>
          )}
          {canExport && (
            <button
              type="button"
              onClick={() => exportMutation.mutate('leads')}
              disabled={exportMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed] border border-[#ECE0D6] transition-colors disabled:opacity-50"
              title="Export leads to CSV"
            >
              {exportMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCopilot(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#fff7ed] text-[#ea580c] hover:bg-[#ffedd5] border border-[#fed7aa] transition-colors"
            title="Open Sales AI Copilot"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#ea580c]" />
            Sales Copilot
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 rounded-xl text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed] border border-[#ECE0D6] transition-colors"
            title="Refresh leads"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white shadow-md shadow-[#f97316]/20 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Add Lead
            </button>
          )}
        </div>
      </motion.div>

      {/* Ask CRM Natural-Language Search */}
      <AskCrmSearchBar
        onSelectRecord={(entity, id) => {
          if (entity === 'lead') setSelectedLeadId(id);
        }}
      />

      {/* ── Filter bar ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#9B9B9B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search name, company, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} pl-9`}
          />
        </div>
        <FloatingDropdown
          value={statusFilter}
          onChange={(val) => setStatusFilter(val)}
          options={[
            { value: '', label: 'All statuses' },
            ...LEAD_STATUSES.map((s) => ({
              value: s,
              label: LEAD_STATUS_LABELS[s],
            })),
          ]}
          fullWidth={false}
          className="sm:w-44"
        />
        <FloatingDropdown
          value={campaignFilter}
          onChange={(val) => setCampaignFilter(val)}
          options={[
            { value: '', label: 'All campaigns' },
            ...(campaigns || []).map((c) => ({
              value: c._id,
              label: c.name,
            })),
          ]}
          fullWidth={false}
          className="sm:w-44"
        />
        <FloatingDropdown
          value={ownerFilter}
          onChange={(val) => setOwnerFilter(val)}
          options={[
            { value: '', label: 'All owners' },
            ...(owners || []).map((o) => ({
              value: o.id,
              label: o.fullName,
              sublabel: o.email,
            })),
          ]}
          fullWidth={false}
          className="sm:w-48"
          searchable
          searchPlaceholder="Search employees..."
        />
      </div>

      {/* ── Table ── */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Campaign</th>
                <th className="px-5 py-3 font-semibold">Source</th>
                <th className="px-5 py-3 font-semibold">Owner</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE4]">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-5 py-4">
                      <div className="h-5 rounded bg-[#fff7ed] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-[#1A1A1A]">Leads could not be loaded</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">Check your connection and try again.</p>
                    <button
                      type="button"
                      onClick={() => refetch()}
                      className="mt-4 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#f97316] border border-[#ECE0D6] hover:bg-[#fff7ed]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  </td>
                </tr>
              ) : (leads || []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    <UserPlus className="w-10 h-10 text-[#E8DCCE] mx-auto mb-3" />
                    <p className="text-sm font-medium text-[#1A1A1A]">No leads found</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      {search || statusFilter || ownerFilter || campaignFilter
                        ? 'Try adjusting your filters.'
                        : 'Add your first lead or import from CSV to start building your pipeline.'}
                    </p>
                  </td>
                </tr>
              ) : (
                (leads || []).map((lead, idx) => (
                  <motion.tr
                    key={lead._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.3), duration: 0.25 }}
                    className="hover:bg-[#FBF8F4] cursor-pointer transition-colors"
                    onClick={() => {
                      setSelectedLeadId(lead._id);
                      setDismissedAi(false);
                    }}
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#1A1A1A]">{lead.leadName}</div>
                      {lead.email && <div className="text-xs text-[#6B6B6B]">{lead.email}</div>}
                    </td>
                    <td className="px-5 py-3.5 text-[#6B6B6B]">{lead.company || '—'}</td>
                    <td className="px-5 py-3.5">
                      <StagePill stage={lead.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#6B6B6B]">
                      {lead.campaignId && typeof lead.campaignId === 'object' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#fff7ed] text-[#ea580c] font-medium border border-[#fed7aa]">
                          <Megaphone className="w-3 h-3" />
                          {lead.campaignId.name}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#6B6B6B] capitalize">
                      {SOURCE_LABELS[lead.source] || lead.source}
                    </td>
                    <td className="px-5 py-3.5 text-[#6B6B6B]">{ownerName(lead.owner)}</td>
                    <td className="px-5 py-3.5 text-xs text-[#6B6B6B] font-mono">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {canEdit && lead.status !== 'converted' && lead.status !== 'disqualified' && (
                          <button
                            type="button"
                            onClick={() => handleConvert(lead)}
                            disabled={convertMutation.isPending}
                            className="p-1.5 rounded-lg text-[#6B6B6B] hover:text-[#f97316] hover:bg-[#fff7ed] transition-colors"
                            title="Convert to Deal"
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(lead._id)}
                            disabled={deleteMutation.isPending}
                            className="p-1.5 rounded-lg text-[#6B6B6B] hover:text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors disabled:opacity-50"
                            title="Delete lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Create modal ── */}
      <AnimatePresence>
        {canCreate && showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setShowCreate(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-lg rounded-2xl bg-white border border-[#ECE0D6] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECE0D6]">
                <h3 className="text-base font-semibold text-[#1A1A1A]">Add Lead</h3>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="p-1.5 rounded-lg text-[#6B6B6B] hover:bg-[#fff7ed] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                    Lead name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    required
                    value={form.leadName}
                    onChange={(e) => setForm({ ...form, leadName: e.target.value })}
                    className={inputCls}
                    placeholder="e.g. Sarah Chen"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Company</label>
                    <input
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className={inputCls}
                      placeholder="e.g. Acme Corp"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Industry</label>
                    <input
                      value={form.industry}
                      onChange={(e) => setForm({ ...form, industry: e.target.value })}
                      className={inputCls}
                      placeholder="e.g. SaaS"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={inputCls}
                      placeholder="sarah@acme.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Phone</label>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={inputCls}
                      placeholder="+1 555 000 1234"
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Source"
                      value={form.source}
                      onChange={(val) => setForm({ ...form, source: val as LeadSource })}
                      options={LEAD_SOURCES.map((s) => ({
                        value: s,
                        label: SOURCE_LABELS[s],
                      }))}
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Campaign"
                      value={form.campaignId}
                      onChange={(val) => setForm({ ...form, campaignId: val })}
                      options={[
                        { value: '', label: 'None' },
                        ...(campaigns || []).map((c) => ({
                          value: c._id,
                          label: c.name,
                        })),
                      ]}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FloatingDropdown
                      label="Owner (Leave blank for auto-assignment)"
                      value={form.owner}
                      onChange={(val) => setForm({ ...form, owner: val })}
                      options={[
                        { value: '', label: 'Auto-Assign (Rules / Territory)' },
                        ...(owners || []).map((o) => ({
                          value: o.id,
                          label: o.fullName,
                          sublabel: o.email,
                        })),
                      ]}
                      searchable
                      searchPlaceholder="Search employees..."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Tags (comma separated)</label>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    className={inputCls}
                    placeholder="enterprise, high-priority, q4"
                  />
                </div>

                {/* Dynamic Custom Fields */}
                <CustomFieldRenderer
                  definitions={customFieldDefs || []}
                  values={form.customFields}
                  onChange={(k, val) =>
                    setForm({ ...form, customFields: { ...form.customFields, [k]: val } })
                  }
                />

                <div>
                  <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className={`${inputCls} resize-none`}
                    placeholder="Context, pain points, next steps…"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || !form.leadName.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white transition-colors disabled:opacity-50"
                  >
                    {createMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Create Lead
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Detail drawer ── */}
      <Drawer
        open={!!selectedLeadId}
        onClose={() => setSelectedLeadId(null)}
        title={leadDetail?.leadName || 'Lead'}
        subtitle={leadDetail ? [leadDetail.company, leadDetail.email].filter(Boolean).join(' · ') : undefined}
      >
        {detailLoading || !leadDetail ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-20 rounded-xl bg-[#fff7ed]" />
            <div className="h-32 rounded-xl bg-[#fff7ed]" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* If lead has been converted, display summary card */}
            {leadDetail.status === 'converted' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold">Successfully Converted</span>
                </div>
                <p className="text-xs text-emerald-700">
                  Converted on{' '}
                  {leadDetail.convertedAt
                    ? new Date(leadDetail.convertedAt).toLocaleDateString()
                    : 'record history'}
                </p>
                {leadDetail.convertedDealId && typeof leadDetail.convertedDealId === 'object' && (
                  <p className="text-xs text-emerald-900 font-medium">
                    Deal: {leadDetail.convertedDealId.dealName} (${leadDetail.convertedDealId.amount?.toLocaleString()})
                  </p>
                )}
              </div>
            )}

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-3">
              <InfoTile icon={<BuildingIcon className="w-3.5 h-3.5" />} label="Company" value={leadDetail.company || '—'} />
              <InfoTile icon={<Mail className="w-3.5 h-3.5" />} label="Email" value={leadDetail.email || '—'} />
              <InfoTile icon={<Phone className="w-3.5 h-3.5" />} label="Phone" value={leadDetail.phone || '—'} />
              <InfoTile icon={<UserPlus className="w-3.5 h-3.5" />} label="Owner" value={ownerName(leadDetail.owner)} />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <StagePill stage={leadDetail.status} />
              <span className="text-xs text-[#6B6B6B]">Source: {SOURCE_LABELS[leadDetail.source]}</span>
              {leadDetail.campaignId && typeof leadDetail.campaignId === 'object' && (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-[#fff7ed] text-[#ea580c] border border-[#fed7aa]">
                  <Megaphone className="w-3 h-3" />
                  {leadDetail.campaignId.name}
                </span>
              )}
            </div>

            {/* Tags */}
            {leadDetail.tags && leadDetail.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3.5 h-3.5 text-[#6B6B6B]" />
                {leadDetail.tags.map((tg, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium border border-slate-200"
                  >
                    #{tg}
                  </span>
                ))}
              </div>
            )}

            {/* AI Action Assist Toolbar */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setShowDuplicateModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 shadow-2xs transition-all"
              >
                <Copy className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                <span className="truncate">Duplicates</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMeetingNotesModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 shadow-2xs transition-all"
              >
                <FileText className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                <span className="truncate">Notes</span>
              </button>
              <button
                type="button"
                onClick={() => setShowEmailAssistModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 shadow-2xs transition-all"
              >
                <Mail className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                <span className="truncate">Outreach</span>
              </button>
            </div>

            {/* AI Lead Scoring with Reasons */}
            {leadScoreData && (
              <AiSuggestionBadge
                title={`Lead Qualification Grade: ${leadScoreData.grade} (${leadScoreData.qualificationScore}/100)`}
                whyExplanation={leadScoreData.whyExplanation}
                isRulesFallback={leadScoreData.isRulesFallback}
                onAccept={() => {
                  if (leadScoreData.insightId) {
                    feedbackMutation.mutate({
                      id: leadScoreData.insightId,
                      feedback: { action: 'accepted' },
                    });
                  }
                }}
                onDismiss={() => {
                  if (leadScoreData.insightId) {
                    feedbackMutation.mutate({
                      id: leadScoreData.insightId,
                      feedback: { action: 'dismissed' },
                    });
                  }
                }}
                acceptLabel="Confirm Score"
              >
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                    <span className="text-slate-600 font-medium">Recommended Urgency:</span>
                    <span className="capitalize font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-md text-[11px] border border-orange-200">
                      {leadScoreData.recommendedUrgency}
                    </span>
                  </div>

                  {leadScoreData.positiveFactors && leadScoreData.positiveFactors.length > 0 && (
                    <div>
                      <span className="font-bold text-emerald-800 text-[11px] block mb-1">Positive Drivers:</span>
                      <ul className="space-y-1">
                        {leadScoreData.positiveFactors.map((f, i) => (
                          <li key={i} className="text-[11px] text-emerald-700 flex items-start gap-1.5 font-medium">
                            <span className="text-emerald-600 font-bold leading-none mt-0.5">+</span>
                            <span className="leading-tight">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {leadScoreData.negativeFactors && leadScoreData.negativeFactors.length > 0 && (
                    <div>
                      <span className="font-bold text-rose-800 text-[11px] block mb-1">Risk / Incomplete Signals:</span>
                      <ul className="space-y-1">
                        {leadScoreData.negativeFactors.map((f, i) => (
                          <li key={i} className="text-[11px] text-rose-700 flex items-start gap-1.5 font-medium">
                            <span className="text-rose-600 font-bold leading-none mt-0.5">-</span>
                            <span className="leading-tight">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </AiSuggestionBadge>
            )}

            {/* AI Next Best Action */}
            {nbaData && (
              <AiSuggestionBadge
                title="Next Best Action (NBA)"
                suggestion={nbaData.title}
                whyExplanation={nbaData.rationale}
                confidence={nbaData.confidence}
                isRulesFallback={nbaData.isRulesFallback}
                onAccept={() => {
                  if (nbaData.insightId) {
                    feedbackMutation.mutate({
                      id: nbaData.insightId,
                      feedback: { action: 'accepted' },
                    });
                  }
                }}
                onDismiss={() => {
                  if (nbaData.insightId) {
                    feedbackMutation.mutate({
                      id: nbaData.insightId,
                      feedback: { action: 'dismissed' },
                    });
                  }
                }}
                acceptLabel="Adopt Action"
              >
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 text-xs text-slate-700 space-y-2">
                  <p className="leading-relaxed font-medium text-slate-800">{nbaData.suggestedContent}</p>
                  <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500 border-t border-slate-200/60">
                    <span className="font-bold text-orange-600 uppercase tracking-wide">{nbaData.actionType}</span>
                    <span>·</span>
                    <span className="capitalize font-bold text-amber-700">Priority: {nbaData.priority}</span>
                    <span>·</span>
                    <span>Due: {new Date(nbaData.suggestedDueDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </AiSuggestionBadge>
            )}

            {/* AI Lead Enrichment */}
            {aiLoading ? (
              <div className="p-3.5 rounded-xl border border-dashed border-[#fed7aa] bg-[#fff7ed]/50 flex items-center gap-2 text-xs text-[#ea580c]">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing lead intelligence with AI...</span>
              </div>
            ) : aiEnrichment && !dismissedAi ? (
              <AiSuggestionBadge
                title={`AI Lead Qualification (${aiEnrichment.qualificationScore}/100)`}
                suggestion={`${aiEnrichment.summary || ''}\n• Strategy: ${aiEnrichment.suggestedStrategy || 'Engage'}${
                  aiEnrichment.talkingPoints?.length
                    ? '\n• ' + aiEnrichment.talkingPoints.join('\n• ')
                    : ''
                }`}
                whyExplanation={aiEnrichment.whyExplanation || 'Lead evaluated based on source, company profile, and engagement history.'}
                onAccept={() => {
                  const points = aiEnrichment.talkingPoints?.length
                    ? `\n\n[AI Talking Points]:\n• ${aiEnrichment.talkingPoints.join('\n• ')}`
                    : '';
                  const updatedNotes = (leadDetail.notes || '') + points;
                  updateMutation.mutate({ id: leadDetail._id, patch: { notes: updatedNotes } });
                  setDismissedAi(true);
                }}
                onDismiss={() => setDismissedAi(true)}
              />
            ) : null}

            {leadDetail.notes && (
              <div className="rounded-xl bg-[#fff7ed] border border-[#fed7aa] p-3">
                <p className="text-xs font-semibold text-[#ea580c] mb-1">Notes</p>
                <p className="text-xs text-[#1A1A1A] whitespace-pre-wrap">{leadDetail.notes}</p>
              </div>
            )}

            {/* Dynamic Custom Fields in Drawer */}
            {leadDetail.customFields && Object.keys(leadDetail.customFields).length > 0 && (
              <div className="rounded-xl border border-[#ECE0D6] p-3 space-y-2 bg-[#FBF8F4]">
                <p className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider">Custom Fields</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(leadDetail.customFields).map(([k, val]) => (
                    <div key={k} className="p-2 rounded-lg bg-white border border-[#ECE0D6]">
                      <span className="text-[#6B6B6B] block capitalize">{k.replace(/_/g, ' ')}</span>
                      <span className="font-semibold text-[#1A1A1A]">{String(val)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Convert CTA */}
            {canEdit && leadDetail.status !== 'converted' && leadDetail.status !== 'disqualified' && (
              <button
                type="button"
                onClick={() => handleConvert(leadDetail)}
                disabled={convertMutation.isPending}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white transition-colors disabled:opacity-50"
              >
                {convertMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <DollarSign className="w-4 h-4" />
                )}
                Convert to Deal
              </button>
            )}

            {/* Timeline */}
            <ActivityTimeline
              relatedToType="lead"
              relatedToId={leadDetail._id}
              activities={leadDetail.activities}
            />
          </div>
        )}
      </Drawer>

      {/* ── Sales Copilot Drawer ── */}
      <SalesCopilotDrawer
        isOpen={showCopilot}
        onClose={() => setShowCopilot(false)}
      />

      {/* ── CSV Import Modal ── */}
      <CsvImportModal
        isOpen={showImport}
        entityType="lead"
        onClose={() => setShowImport(false)}
        onSuccess={() => refetch()}
      />

      {/* ── AI Duplicate & Merge Modal ── */}
      <DuplicateMergeModal
        isOpen={showDuplicateModal}
        onClose={() => setShowDuplicateModal(false)}
        entityType="lead"
        entityId={selectedLeadId}
        onMerged={() => refetch()}
      />

      {/* ── AI Meeting Notes Extractor Modal ── */}
      <MeetingNotesAiModal
        isOpen={showMeetingNotesModal}
        onClose={() => setShowMeetingNotesModal(false)}
        leadId={selectedLeadId || undefined}
        currentStage={leadDetail?.status}
      />

      {/* ── AI Email Assist Modal ── */}
      <EmailAssistModal
        isOpen={showEmailAssistModal}
        onClose={() => setShowEmailAssistModal(false)}
        defaultRecipient={leadDetail?.leadName || ''}
        defaultCompany={leadDetail?.company || ''}
        defaultContext={`Inbound lead interested in ${leadDetail?.industry || 'enterprise solutions'}`}
      />
    </div>
  );
};

export default LeadsPage;
