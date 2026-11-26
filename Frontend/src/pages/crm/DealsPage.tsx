import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import {
  Handshake,
  Search,
  RefreshCw,
  Trash2,
  Loader2,
  ArrowUpDown,
  CalendarDays,
  X,
  Building2,
  Percent,
  Sparkles,
  Download,
  UploadCloud,
  Megaphone,
  Tag,
  AlertCircle,
  History,
} from 'lucide-react';
import {
  useDeals,
  useCreateDeal,
  useDeleteDeal,
  useUpdateDeal,
  useCompanies,
  useExportCrmData,
  useDealAiScore,
  usePipelines,
  useCustomFields,
  useCampaigns,
} from '../../hooks/useCrm';
import { useAuth } from '../../contexts/AuthContext';
import { formatMoney } from '../../lib/currency';
import { crmApi, stageOrder } from '../../lib/crmApi';
import { Drawer } from '../../components/crm/Drawer';
import { ActivityTimeline } from '../../components/crm/ActivityTimeline';
import { StagePill } from '../../components/crm/StagePill';
import { InfoTile } from '../../components/crm/InfoTile';
import { AiSuggestionBadge } from '../../components/crm/AiSuggestionBadge';
import { SalesCopilotDrawer } from '../../components/crm/SalesCopilotDrawer';
import { CsvImportModal } from '../../components/crm/CsvImportModal';
import { CustomFieldRenderer } from '../../components/crm/CustomFieldRenderer';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import {
  PIPELINE_STAGES,
  STAGE_LABELS,
  type Deal,
} from '../../types/crm';

type SortKey = 'amount' | 'expectedCloseDate';

interface UserOption {
  _id: string;
  fullName: string;
  email?: string;
  role?: string;
}

const initialDealForm = {
  dealName: '',
  companyId: '',
  contactId: '',
  amount: '',
  probability: '50',
  expectedCloseDate: '',
  stage: 'new',
  pipelineId: '',
  campaignId: '',
  salesperson: '',
  tags: '',
  customFields: {} as Record<string, any>,
};

export const DealsPage: React.FC = () => {
  const { organization } = useAuth();
  const { can } = useModuleAccess('crm');
  const canCreate = can('create');
  const canDelete = can('delete');
  const canExport = can('export');

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [pipelineFilter, setPipelineFilter] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('amount');
  const [sortAsc, setSortAsc] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);
  const [dismissedAi, setDismissedAi] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [form, setForm] = useState(initialDealForm);

  const exportMutation = useExportCrmData();
  const updateMutation = useUpdateDeal();
  const { data: aiScore, isLoading: aiScoreLoading } = useDealAiScore(selectedDealId);
  const { data: pipelines } = usePipelines();
  const { data: customFieldDefs } = useCustomFields('deal');
  const { data: campaigns } = useCampaigns();

  const { data: deals, isLoading, refetch } = useDeals({
    search: search || undefined,
    stage: stageFilter || undefined,
    pipelineId: pipelineFilter || undefined,
    campaignId: campaignFilter || undefined,
  });
  const { data: companies } = useCompanies();

  const { data: allContacts } = useQuery({
    queryKey: ['crm', 'contacts', 'options'],
    queryFn: () => crmApi.getContacts(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: salespeople } = useQuery<UserOption[]>({
    queryKey: ['crm', 'salespeople'],
    queryFn: async () => {
      const res = await apiClient.get<{ users: UserOption[] }>('/users');
      return res.data.users;
    },
    staleTime: 1000 * 60 * 5,
  });

  const { data: dealDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['crm', 'deal', selectedDealId],
    queryFn: () => crmApi.getDeal(selectedDealId!),
    enabled: !!selectedDealId,
  });

  const createMutation = useCreateDeal();
  const deleteMutation = useDeleteDeal();

  const sortedDeals = useMemo(() => {
    const list = [...(deals || [])];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount') {
        cmp = (a.amount || 0) - (b.amount || 0);
      } else {
        const av = a.expectedCloseDate ? new Date(a.expectedCloseDate).getTime() : 0;
        const bv = b.expectedCloseDate ? new Date(b.expectedCloseDate).getTime() : 0;
        cmp = av - bv;
      }
      if (cmp === 0) cmp = stageOrder(a.stage) - stageOrder(b.stage);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [deals, sortKey, sortAsc]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dealName.trim() || !form.amount) return;

    const parsedTags = form.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    createMutation.mutate(
      {
        dealName: form.dealName,
        companyId: form.companyId || null,
        contactId: form.contactId || null,
        amount: Number(form.amount),
        probability: Number(form.probability) || 0,
        expectedCloseDate: form.expectedCloseDate || null,
        stage: form.stage,
        pipelineId: form.pipelineId || undefined,
        campaignId: form.campaignId || undefined,
        salesperson: form.salesperson || undefined,
        tags: parsedTags,
        customFields: form.customFields,
      },
      {
        onSuccess: () => {
          setShowCreate(false);
          setForm(initialDealForm);
        },
      }
    );
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds <= 0) return 'Just moved';
    const hours = Math.floor(seconds / 3600);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d in stage`;
    if (hours > 0) return `${hours}h in stage`;
    return `${Math.floor(seconds / 60)}m in stage`;
  };

  const inputCls =
    'w-full rounded-lg border border-[#ECE0D6] bg-white px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#9B9B9B] focus:outline-none focus:ring-2 focus:ring-[#f97316]/25 focus:border-[#f97316] transition-all';

  return (
    <div className="crm-submodule-page p-6 md:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A1A] tracking-tight">Deals</h2>
          <p className="text-sm text-[#6B6B6B] mt-1">
            {isLoading
              ? 'Loading deals…'
              : `${deals?.length ?? 0} deal${(deals?.length ?? 0) === 1 ? '' : 's'} · ${formatMoney((deals || []).reduce((s, d) => s + (d.amount || 0), 0), organization?.baseCurrency, { decimals: 0 })} total value`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed] border border-[#ECE0D6] transition-colors"
              title="Import deals from CSV"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Import CSV
            </button>
          )}
          {canExport && (
            <button
              type="button"
              onClick={() => exportMutation.mutate('deals')}
              disabled={exportMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed] border border-[#ECE0D6] transition-colors disabled:opacity-50"
              title="Export deals to CSV"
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
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white shadow-md shadow-[#f97316]/20 transition-colors"
            >
              <Handshake className="w-4 h-4" />
              Add Deal
            </button>
          )}
        </div>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#9B9B9B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search deal name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} pl-9`}
          />
        </div>
        <FloatingDropdown
          value={pipelineFilter}
          onChange={(val) => setPipelineFilter(val)}
          options={[
            { value: '', label: 'All Pipelines' },
            ...(pipelines || []).map((p) => ({
              value: p._id,
              label: p.isDefault ? `${p.name} (Default)` : p.name,
            })),
          ]}
          fullWidth={false}
          className="sm:w-48"
        />
        <FloatingDropdown
          value={stageFilter}
          onChange={(val) => setStageFilter(val)}
          options={[
            { value: '', label: 'All stages' },
            ...PIPELINE_STAGES.map((s) => ({
              value: s,
              label: STAGE_LABELS[s],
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
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                <th className="px-5 py-3 font-semibold">Deal</th>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th
                  className="px-5 py-3 font-semibold cursor-pointer select-none hover:text-[#f97316]"
                  onClick={() => toggleSort('amount')}
                >
                  <span className="inline-flex items-center gap-1">
                    Amount
                    <ArrowUpDown className={sortKey === 'amount' ? 'w-3 h-3 text-[#f97316]' : 'w-3 h-3 opacity-40'} />
                  </span>
                </th>
                <th className="px-5 py-3 font-semibold">Stage</th>
                <th className="px-5 py-3 font-semibold">Probability</th>
                <th
                  className="px-5 py-3 font-semibold cursor-pointer select-none hover:text-[#f97316]"
                  onClick={() => toggleSort('expectedCloseDate')}
                >
                  <span className="inline-flex items-center gap-1">
                    Close Date
                    <ArrowUpDown className={sortKey === 'expectedCloseDate' ? 'w-3 h-3 text-[#f97316]' : 'w-3 h-3 opacity-40'} />
                  </span>
                </th>
                <th className="px-5 py-3 font-semibold">Campaign</th>
                <th className="px-5 py-3 font-semibold">Salesperson</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE4]">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={9} className="px-5 py-4">
                      <div className="h-5 rounded bg-[#fff7ed] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : (sortedDeals || []).length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-14 text-center">
                    <Handshake className="w-10 h-10 text-[#E8DCCE] mx-auto mb-3" />
                    <p className="text-sm font-medium text-[#1A1A1A]">No deals found</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      {search || stageFilter || pipelineFilter
                        ? 'Try adjusting your filters.'
                        : 'Create your first deal or import from CSV to start tracking revenue.'}
                    </p>
                  </td>
                </tr>
              ) : (
                sortedDeals.map((deal, idx) => (
                  <motion.tr
                    key={deal._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.3), duration: 0.25 }}
                    className="hover:bg-[#FBF8F4] cursor-pointer transition-colors"
                    onClick={() => {
                      setSelectedDealId(deal._id);
                      setDismissedAi(false);
                    }}
                  >
                    <td className="px-5 py-3.5 font-medium text-[#1A1A1A]">{deal.dealName}</td>
                    <td className="px-5 py-3.5 text-[#6B6B6B]">{deal.companyId?.name || '—'}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#f97316] font-mono">
                      {formatMoney(deal.amount, organization?.baseCurrency)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StagePill stage={deal.stage} />
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs text-[#6B6B6B]">
                        <Percent className="w-3 h-3" />
                        {deal.probability}%
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#6B6B6B] font-mono">
                      {deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#6B6B6B]">
                      {deal.campaignId && typeof deal.campaignId === 'object' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#fff7ed] text-[#ea580c] font-medium border border-[#fed7aa]">
                          <Megaphone className="w-3 h-3" />
                          {deal.campaignId.name}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#6B6B6B]">{deal.salesperson?.fullName || 'Unassigned'}</td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(deal._id)}
                          disabled={deleteMutation.isPending}
                          className="p-1.5 rounded-lg text-[#6B6B6B] hover:text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors disabled:opacity-50"
                          title="Delete deal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create modal */}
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
                <h3 className="text-base font-semibold text-[#1A1A1A]">Add Deal</h3>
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
                    Deal name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    required
                    value={form.dealName}
                    onChange={(e) => setForm({ ...form, dealName: e.target.value })}
                    className={inputCls}
                    placeholder="e.g. Acme Enterprise Expansion"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FloatingDropdown
                      label="Company"
                      value={form.companyId}
                      onChange={(val) => setForm({ ...form, companyId: val })}
                      options={[
                        { value: '', label: 'Select company' },
                        ...(companies || []).map((c) => ({ value: c._id, label: c.name })),
                      ]}
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Contact"
                      value={form.contactId}
                      onChange={(val) => setForm({ ...form, contactId: val })}
                      options={[
                        { value: '', label: 'Select contact' },
                        ...(allContacts || []).map((c) => ({ value: c._id, label: c.fullName })),
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                      Amount (USD) <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      className={inputCls}
                      placeholder="10000"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Probability (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={form.probability}
                      onChange={(e) => setForm({ ...form, probability: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Pipeline"
                      value={form.pipelineId}
                      onChange={(val) => setForm({ ...form, pipelineId: val })}
                      options={[
                        { value: '', label: 'Standard Pipeline' },
                        ...(pipelines || []).map((p) => ({ value: p._id, label: p.name })),
                      ]}
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Stage"
                      value={form.stage}
                      onChange={(val) => setForm({ ...form, stage: val })}
                      options={PIPELINE_STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Expected Close</label>
                    <input
                      type="date"
                      value={form.expectedCloseDate}
                      onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Campaign"
                      value={form.campaignId}
                      onChange={(val) => setForm({ ...form, campaignId: val })}
                      options={[
                        { value: '', label: 'None' },
                        ...(campaigns || []).map((c) => ({ value: c._id, label: c.name })),
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <FloatingDropdown
                    label="Salesperson (Owner)"
                    value={form.salesperson}
                    onChange={(val) => setForm({ ...form, salesperson: val })}
                    options={[
                      { value: '', label: 'Auto-Assign / Me' },
                      ...(salespeople || []).map((s) => ({ value: s._id, label: s.fullName })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6B6B6B] mb-1">Tags (comma separated)</label>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    className={inputCls}
                    placeholder="tier1, multi-year, strategic"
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
                    disabled={createMutation.isPending || !form.dealName.trim() || !form.amount}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white transition-colors disabled:opacity-50"
                  >
                    {createMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Create Deal
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail drawer */}
      <Drawer
        open={!!selectedDealId}
        onClose={() => setSelectedDealId(null)}
        title={dealDetail?.dealName || 'Deal'}
        subtitle={dealDetail ? [dealDetail.companyId?.name, formatMoney(dealDetail.amount, organization?.baseCurrency)].filter(Boolean).join(' · ') : undefined}
      >
        {detailLoading || !dealDetail ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-20 rounded-xl bg-[#fff7ed]" />
            <div className="h-32 rounded-xl bg-[#fff7ed]" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Closed Lost Intelligence Banner */}
            {dealDetail.stage === 'lost' && dealDetail.lostReason && (
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Closed Lost Intelligence</span>
                </div>
                <p className="text-rose-700">
                  <span className="font-semibold">Reason:</span> {dealDetail.lostReason}
                </p>
                {dealDetail.competitor && (
                  <p className="text-rose-700">
                    <span className="font-semibold">Winning Competitor:</span> {dealDetail.competitor}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <InfoTile
                icon={<Building2 className="w-3.5 h-3.5" />}
                label="Company"
                value={dealDetail.companyId?.name || '—'}
              />
              <InfoTile
                icon={<Handshake className="w-3.5 h-3.5" />}
                label="Contact"
                value={dealDetail.contactId?.fullName || '—'}
              />
              <InfoTile
                icon={<CalendarDays className="w-3.5 h-3.5" />}
                label="Expected close"
                value={
                  dealDetail.expectedCloseDate
                    ? new Date(dealDetail.expectedCloseDate).toLocaleDateString()
                    : '—'
                }
              />
              <InfoTile
                icon={<Percent className="w-3.5 h-3.5" />}
                label="Probability"
                value={`${dealDetail.probability}%`}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#fff7ed] border border-[#fed7aa] p-4">
              <div>
                <p className="text-[10px] font-semibold text-[#ea580c] uppercase tracking-wider">Amount</p>
                <p className="text-xl font-bold text-[#f97316] font-mono">
                  {formatMoney(dealDetail.amount, organization?.baseCurrency)}
                </p>
              </div>
              <StagePill stage={dealDetail.stage} />
            </div>

            {/* Tags */}
            {dealDetail.tags && dealDetail.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3.5 h-3.5 text-[#6B6B6B]" />
                {dealDetail.tags.map((tg, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium border border-slate-200"
                  >
                    #{tg}
                  </span>
                ))}
              </div>
            )}

            {/* AI Win Probability & Health Score */}
            {aiScoreLoading ? (
              <div className="p-3.5 rounded-xl border border-dashed border-[#fed7aa] bg-[#fff7ed]/50 flex items-center gap-2 text-xs text-[#ea580c]">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>Evaluating deal win probability & risk factors...</span>
              </div>
            ) : aiScore && !dismissedAi ? (
              <AiSuggestionBadge
                title={`AI Deal Score: ${aiScore.winProbability ?? dealDetail.probability}% Win Probability (${aiScore.healthScore ?? 70}/100 Health)`}
                suggestion={`Sentiment: ${(aiScore.sentiment || 'neutral').toUpperCase()} · Recommended Action: ${aiScore.nextBestAction || 'Schedule next milestone'}${
                  aiScore.riskFlags?.length
                    ? '\n• Risks: ' + aiScore.riskFlags.join(', ')
                    : ''
                }${
                  aiScore.keyStrengths?.length
                    ? '\n• Strengths: ' + aiScore.keyStrengths.join(', ')
                    : ''
                }`}
                whyExplanation={aiScore.whyExplanation || 'Evaluated deal value, stage progression velocity, and engagement activity.'}
                onAccept={() => {
                  if (aiScore.winProbability !== undefined) {
                    updateMutation.mutate({
                      id: dealDetail._id,
                      patch: { probability: aiScore.winProbability },
                    });
                  }
                  setDismissedAi(true);
                }}
                onDismiss={() => setDismissedAi(true)}
              />
            ) : null}

            {dealDetail.salesperson && (
              <p className="text-xs text-[#6B6B6B]">
                Salesperson: <span className="font-medium text-[#1A1A1A]">{dealDetail.salesperson.fullName}</span>
              </p>
            )}

            {/* Stage Progression History */}
            {dealDetail.stageHistory && dealDetail.stageHistory.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider">
                  <History className="w-3.5 h-3.5" />
                  <span>Stage Progression History</span>
                </div>
                <div className="rounded-xl border border-[#ECE0D6] bg-white divide-y divide-[#F3EDE4]">
                  {dealDetail.stageHistory.map((sh, idx) => (
                    <div key={idx} className="p-3 text-xs flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[#1A1A1A] capitalize">{sh.toStage}</span>
                        {sh.fromStage && (
                          <span className="text-[#6B6B6B] block text-[11px]">from {sh.fromStage}</span>
                        )}
                      </div>
                      <div className="text-right text-[11px] text-[#6B6B6B]">
                        <span>{new Date(sh.changedAt).toLocaleDateString()}</span>
                        <span className="block font-mono text-[10px] text-[#ea580c]">
                          {formatDuration(sh.durationSeconds)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Custom Fields in Drawer */}
            {dealDetail.customFields && Object.keys(dealDetail.customFields).length > 0 && (
              <div className="rounded-xl border border-[#ECE0D6] p-3 space-y-2 bg-[#FBF8F4]">
                <p className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-wider">Custom Fields</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(dealDetail.customFields).map(([k, val]) => (
                    <div key={k} className="p-2 rounded-lg bg-white border border-[#ECE0D6]">
                      <span className="text-[#6B6B6B] block capitalize">{k.replace(/_/g, ' ')}</span>
                      <span className="font-semibold text-[#1A1A1A]">{String(val)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ActivityTimeline
              relatedToType="deal"
              relatedToId={dealDetail._id}
              activities={dealDetail.activities}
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
        entityType="deal"
        onClose={() => setShowImport(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
};

export default DealsPage;
