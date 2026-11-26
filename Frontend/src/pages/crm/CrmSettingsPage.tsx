import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Save,
  Sparkles,
  AlertCircle,
  Plus,
  Trash2,
  DollarSign,
  ShieldAlert,
  GitBranch,
  Layers,
  Tag,
  Users,
  Globe,
  Code,
  CheckCircle2,
  Copy,
  ExternalLink,
  Percent,
  Check,
  Package,
} from 'lucide-react';
import { ProductsPricingTab } from '../../components/crm/ProductsPricingTab';
import {
  useCrmSettings,
  useUpdateCrmSettings,
  usePipelines,
  useCreatePipeline,
  useUpdatePipeline,
  useDeletePipeline,
  useCustomFields,
  useCreateCustomField,
  useDeleteCustomField,
  useSalesTeams,
  useCreateSalesTeam,
  useDeleteSalesTeam,
  useTerritories,
  useCreateTerritory,
  useDeleteTerritory,
  useAssignmentRules,
  useCreateAssignmentRule,
  useDeleteAssignmentRule,
} from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { useAuth } from '../../contexts/AuthContext';
import type { CustomFieldEntityType, CustomFieldType, PipelineStageConfig } from '../../types/crm';
import { toast } from 'react-toastify';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';

type SettingsTab = 'general' | 'pipelines' | 'custom-fields' | 'assignment' | 'web-to-lead' | 'products-pricing';

export const CrmSettingsPage: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canManage = can('manage_settings');
  const { organization } = useAuth();

  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  // ─────────────────────────────────────────────────────────
  // Tab 1: General Settings
  // ─────────────────────────────────────────────────────────
  const { data: settings, isLoading: isSettingsLoading } = useCrmSettings();
  const updateSettingsMutation = useUpdateCrmSettings();

  const [currency, setCurrency] = useState(organization?.baseCurrency || 'USD');
  const [discountThreshold, setDiscountThreshold] = useState(15);
  const [paymentTerms, setPaymentTerms] = useState(30);
  const [dealLossReasons, setDealLossReasons] = useState<string[]>([]);
  const [newReason, setNewReason] = useState('');
  const [aiEnabled, setAiEnabled] = useState(true);

  useEffect(() => {
    if (settings) {
      setCurrency(settings.currency || organization?.baseCurrency || 'USD');
      setDiscountThreshold(settings.quoteDiscountApprovalThreshold ?? 15);
      setPaymentTerms(settings.defaultPaymentTermsDays ?? 30);
      setDealLossReasons(settings.dealLossReasons || []);
      setAiEnabled(settings.aiEnabled ?? true);
    }
  }, [settings]);

  const handleAddReason = () => {
    if (!newReason.trim()) return;
    if (dealLossReasons.includes(newReason.trim())) return;
    setDealLossReasons([...dealLossReasons, newReason.trim()]);
    setNewReason('');
  };

  const handleRemoveReason = (index: number) => {
    setDealLossReasons(dealLossReasons.filter((_, i) => i !== index));
  };

  const handleSaveGeneral = () => {
    updateSettingsMutation.mutate({
      currency,
      quoteDiscountApprovalThreshold: Number(discountThreshold),
      defaultPaymentTermsDays: Number(paymentTerms),
      dealLossReasons,
      aiEnabled,
    });
  };

  // ─────────────────────────────────────────────────────────
  // Tab 2: Pipelines & Stages
  // ─────────────────────────────────────────────────────────
  const { data: pipelines = [], isLoading: isPipelinesLoading } = usePipelines();
  const createPipelineMutation = useCreatePipeline();
  const updatePipelineMutation = useUpdatePipeline();
  const deletePipelineMutation = useDeletePipeline();

  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('');
  const [isNewPipelineModalOpen, setIsNewPipelineModalOpen] = useState(false);
  const [newPipelineName, setNewPipelineName] = useState('');
  const [newPipelineDesc, setNewPipelineDesc] = useState('');

  useEffect(() => {
    if (pipelines.length > 0 && !selectedPipelineId) {
      const defaultP = pipelines.find((p) => p.isDefault) || pipelines[0];
      setSelectedPipelineId(defaultP._id);
    }
  }, [pipelines, selectedPipelineId]);

  const activePipeline = pipelines.find((p) => p._id === selectedPipelineId);

  const handleCreatePipeline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPipelineName.trim()) return;
    createPipelineMutation.mutate(
      {
        name: newPipelineName.trim(),
        description: newPipelineDesc.trim(),
        isDefault: pipelines.length === 0,
      },
      {
        onSuccess: () => {
          setIsNewPipelineModalOpen(false);
          setNewPipelineName('');
          setNewPipelineDesc('');
        },
      }
    );
  };

  const handleSetDefaultPipeline = (id: string) => {
    updatePipelineMutation.mutate({ id, patch: { isDefault: true } });
  };

  // ─────────────────────────────────────────────────────────
  // Tab 3: Custom Field Definitions
  // ─────────────────────────────────────────────────────────
  const [selectedEntityForCustomFields, setSelectedEntityForCustomFields] = useState<string>('lead');
  const { data: customFields = [], isLoading: isCustomFieldsLoading } = useCustomFields(selectedEntityForCustomFields);
  const createCustomFieldMutation = useCreateCustomField();
  const deleteCustomFieldMutation = useDeleteCustomField();

  const [isNewFieldModalOpen, setIsNewFieldModalOpen] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('text');
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldOptionsRaw, setNewFieldOptionsRaw] = useState('');

  const handleCreateCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldLabel.trim()) return;
    const computedName = (newFieldName.trim() || newFieldLabel.trim())
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/^_+|_+$/g, '');

    const options = newFieldType === 'select'
      ? newFieldOptionsRaw.split(',').map((o) => o.trim()).filter(Boolean)
      : [];

    createCustomFieldMutation.mutate(
      {
        entityType: selectedEntityForCustomFields as CustomFieldEntityType,
        name: computedName,
        label: newFieldLabel.trim(),
        type: newFieldType,
        required: newFieldRequired,
        options,
      },
      {
        onSuccess: () => {
          setIsNewFieldModalOpen(false);
          setNewFieldName('');
          setNewFieldLabel('');
          setNewFieldType('text');
          setNewFieldRequired(false);
          setNewFieldOptionsRaw('');
        },
      }
    );
  };

  // ─────────────────────────────────────────────────────────
  // Tab 4: Teams, Territories & Assignment Rules
  // ─────────────────────────────────────────────────────────
  const { data: salesTeams = [], isLoading: isTeamsLoading } = useSalesTeams();
  const { data: territories = [], isLoading: isTerritoriesLoading } = useTerritories();
  const { data: assignmentRules = [], isLoading: isRulesLoading } = useAssignmentRules();

  const createTeamMutation = useCreateSalesTeam();
  const deleteTeamMutation = useDeleteSalesTeam();
  const createTerritoryMutation = useCreateTerritory();
  const deleteTerritoryMutation = useDeleteTerritory();
  const createRuleMutation = useCreateAssignmentRule();
  const deleteRuleMutation = useDeleteAssignmentRule();

  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [newTerritoryName, setNewTerritoryName] = useState('');
  const [newTerritoryCountries, setNewTerritoryCountries] = useState('');
  const [newTerritoryIndustries, setNewTerritoryIndustries] = useState('');

  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleType, setNewRuleType] = useState<'round_robin' | 'territory' | 'team'>('round_robin');
  const [newRuleEntity, setNewRuleEntity] = useState<'lead' | 'deal'>('lead');

  // ─────────────────────────────────────────────────────────
  // Tab 5: Web-to-Lead Public Form
  // ─────────────────────────────────────────────────────────
  const orgId = organization?.id || 'YOUR_ORG_ID';
  const apiBaseUrl = window.location.origin.includes('localhost')
    ? 'http://localhost:5000/api/v1'
    : `${window.location.origin}/api/v1`;
  const webToLeadEndpoint = `${apiBaseUrl}/crm/public/web-to-lead/${orgId}`;

  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const htmlEmbedSnippet = `<!-- Nebula HUB Web-to-Lead Capture Form -->
<form action="${webToLeadEndpoint}" method="POST" class="nebula-lead-form">
  <!-- Honeypot spam trap (Leave hidden from real users) -->
  <div style="display:none;" aria-hidden="true">
    <input type="text" name="website_url_hp" tabindex="-1" autocomplete="off" />
  </div>

  <div>
    <label for="first_name">First Name *</label>
    <input type="text" id="first_name" name="first_name" required />
  </div>

  <div>
    <label for="last_name">Last Name *</label>
    <input type="text" id="last_name" name="last_name" required />
  </div>

  <div>
    <label for="email">Work Email *</label>
    <input type="email" id="email" name="email" required />
  </div>

  <div>
    <label for="company">Company</label>
    <input type="text" id="company" name="company" />
  </div>

  <div>
    <label for="phone">Phone Number</label>
    <input type="tel" id="phone" name="phone" />
  </div>

  <div>
    <label for="notes">Requirement / Message</label>
    <textarea id="notes" name="notes" rows="3"></textarea>
  </div>

  <button type="submit">Submit Enquiry</button>
</form>`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(true);
    toast.success('Embed HTML snippet copied to clipboard!');
    setTimeout(() => setCopiedSnippet(false), 3000);
  };

  return (
    <div className="crm-page mx-auto max-w-[1600px] space-y-6 p-6 pb-16 md:p-8">
      {/* ── Page Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">CRM Configuration</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fff7ed] text-[#f97316] border border-[#fed7aa]">
              Settings & Rules
            </span>
          </div>
          <p className="text-sm text-[#6B6B6B] mt-1">
            Configure sales pipelines, custom fields, assignment automation, web capture forms, and commercial policies.
          </p>
        </div>

        {activeTab === 'general' && canManage && (
          <button
            type="button"
            onClick={handleSaveGeneral}
            disabled={updateSettingsMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-xs transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {updateSettingsMutation.isPending ? 'Saving...' : 'Save Policies'}
          </button>
        )}
      </div>

      {!canManage && (
        <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          You have view-only access to CRM settings. Modifications require the "manage_settings" role.
        </div>
      )}

      {/* ── Navigation Tabs ── */}
      <div className="flex items-center gap-1 p-1 bg-white border border-[#ECE0D6] rounded-2xl shadow-2xs overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'general'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          General Policies
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pipelines')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'pipelines'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5" />
          Sales Pipelines ({pipelines.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('custom-fields')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'custom-fields'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          Custom Fields
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('assignment')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'assignment'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Teams & Routing Rules
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('web-to-lead')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'web-to-lead'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Web-to-Lead Embed
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('products-pricing')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 'products-pricing'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Products & Price Books
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────── */}
      {/* Tab 1: General Policies */}
      {/* ───────────────────────────────────────────────────────── */}
      {activeTab === 'general' && (
        <div className="space-y-6">
          {/* Section: Commercial & Pricing Policies */}
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-5">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-orange-600" />
              Commercial & Discount Policies
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <FloatingDropdown
                  label="Base Operating Currency"
                  disabled={!canManage}
                  value={currency}
                  onChange={setCurrency}
                  options={[
                    { value: 'USD', label: 'USD ($) — US Dollar' },
                    { value: 'EUR', label: 'EUR (€) — Euro' },
                    { value: 'GBP', label: 'GBP (£) — British Pound' },
                    { value: 'INR', label: 'INR (₹) — Indian Rupee' },
                    { value: 'CAD', label: 'CAD ($) — Canadian Dollar' },
                    { value: 'AUD', label: 'AUD ($) — Australian Dollar' },
                  ]}
                />
                <p className="text-[11px] text-[#6B6B6B] mt-1">
                  Default currency stamped on new quotes, proposals, and deal valuations.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quote Discount Approval Threshold (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  disabled={!canManage}
                  value={discountThreshold}
                  onChange={(e) => setDiscountThreshold(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] font-mono focus:outline-none focus:border-[#f97316]"
                />
                <p className="text-[11px] text-[#6B6B6B] mt-1">
                  Quotes with any line discount exceeding this percentage automatically require manager approval before sending.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Payment Terms (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  disabled={!canManage}
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] font-mono focus:outline-none focus:border-[#f97316]"
                />
                <p className="text-[11px] text-[#6B6B6B] mt-1">
                  Default validity and net payment duration for newly generated commercial invoices.
                </p>
              </div>
            </div>
          </div>

          {/* Section: Deal Loss Reasons */}
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-orange-600" />
              Deal Disqualification & Loss Reasons
            </h3>
            <p className="text-xs text-[#6B6B6B]">
              Standardized dropdown reasons sales reps must select when moving deals into the "Lost" stage.
            </p>

            <div className="space-y-2">
              {dealLossReasons.map((reason, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
                >
                  <span>{reason}</span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => handleRemoveReason(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canManage && (
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="Add new disqualification reason..."
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] focus:outline-none focus:border-[#f97316]"
                />
                <button
                  type="button"
                  onClick={handleAddReason}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            )}
          </div>

          {/* Section: Sales AI Suite */}
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Sales AI Assistant Suite</h3>
                  <p className="text-xs text-[#6B6B6B]">
                    Enables deal win scoring, lead enrichment insights, email drafting, and the natural language Sales Copilot.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600" />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* Tab 2: Sales Pipelines & Stages */}
      {/* ───────────────────────────────────────────────────────── */}
      {activeTab === 'pipelines' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#6B6B6B]">
              Configure custom pipelines with designated probabilities auto-applied to deals when transitioning between stages.
            </p>
            {canManage && (
              <button
                type="button"
                onClick={() => setIsNewPipelineModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] transition-all shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                New Pipeline
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pipelines List Sidebar */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Available Pipelines</h4>
              {pipelines.map((p) => {
                const isSelected = p._id === selectedPipelineId;
                return (
                  <div
                    key={p._id}
                    onClick={() => setSelectedPipelineId(p._id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/50 shadow-xs'
                        : 'border-[#ECE0D6] bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-sm text-slate-900">{p.name}</div>
                      {p.isDefault && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Default
                        </span>
                      )}
                    </div>
                    {p.description && <p className="text-xs text-slate-500 mt-1 line-clamp-1">{p.description}</p>}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                      <span>{p.stages?.length || 0} Stages</span>
                      {canManage && !p.isDefault && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetDefaultPipeline(p._id);
                          }}
                          className="text-orange-600 hover:underline font-medium"
                        >
                          Make Default
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Stages Inspector */}
            <div className="md:col-span-2 p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{activePipeline?.name || 'Pipeline Stages'}</h3>
                  <p className="text-xs text-slate-500">{activePipeline?.description || 'Configured sales velocity stages'}</p>
                </div>
                {activePipeline?.isDefault && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Active Default Pipeline
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {activePipeline?.stages && activePipeline.stages.length > 0 ? (
                  activePipeline.stages
                    .sort((a, b) => a.order - b.order)
                    .map((stage: PipelineStageConfig, idx: number) => (
                      <div
                        key={stage._id || stage.key || idx}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs font-mono font-bold text-slate-600">
                            {stage.order}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                              {stage.name}
                              <code className="text-[10px] text-slate-400 font-mono">({stage.key})</code>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {stage.isWon ? (
                                <span className="text-emerald-600 font-medium">Terminal Won Stage</span>
                              ) : stage.isLost ? (
                                <span className="text-rose-600 font-medium">Terminal Lost Stage</span>
                              ) : (
                                <span>Active Funnel Stage</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-mono font-semibold">
                            {stage.probability}% Probability
                          </span>
                        </div>
                      </div>
                    ))
                ) : (
                  <div className="p-8 text-center text-slate-400 text-xs">No stages configured for this pipeline.</div>
                )}
              </div>
            </div>
          </div>

          {/* New Pipeline Modal */}
          {isNewPipelineModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
              <div className="w-full max-w-md rounded-2xl bg-white border border-[#ECE0D6] shadow-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900">Create New Sales Pipeline</h3>
                <form onSubmit={handleCreatePipeline} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pipeline Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Enterprise Sales, Renewal Pipeline"
                      value={newPipelineName}
                      onChange={(e) => setNewPipelineName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      placeholder="Short summary of target sales process"
                      value={newPipelineDesc}
                      onChange={(e) => setNewPipelineDesc(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsNewPipelineModalOpen(false)}
                      className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createPipelineMutation.isPending}
                      className="px-4 py-1.5 text-xs font-semibold bg-orange-600 text-white rounded-xl hover:bg-orange-700 disabled:opacity-50"
                    >
                      {createPipelineMutation.isPending ? 'Creating...' : 'Create Pipeline'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* Tab 3: Custom Field Definitions */}
      {/* ───────────────────────────────────────────────────────── */}
      {activeTab === 'custom-fields' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Select Entity:</span>
              {(['lead', 'deal', 'contact', 'company'] as const).map((ent) => (
                <button
                  key={ent}
                  type="button"
                  onClick={() => setSelectedEntityForCustomFields(ent)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                    selectedEntityForCustomFields === ent
                      ? 'bg-orange-50 text-orange-700 border border-orange-200'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {ent}
                </button>
              ))}
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => setIsNewFieldModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] transition-all shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Field
              </button>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 capitalize">
              {selectedEntityForCustomFields} Custom Fields ({customFields.length})
            </h3>
            <p className="text-xs text-slate-500">
              Custom fields dynamically appear in creation drawers, detail modals, and CSV imports for this entity.
            </p>

            {customFields.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
                No custom fields defined for {selectedEntityForCustomFields}s yet. Click "Add Custom Field" to create one.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {customFields.map((field) => (
                  <div key={field._id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                        {field.label}
                        <code className="text-[10px] text-slate-400 font-mono">({field.name})</code>
                        {field.required && (
                          <span className="text-[10px] text-rose-600 font-semibold uppercase">Required</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                        <span className="capitalize font-medium text-slate-600">Type: {field.type}</span>
                        {field.options && field.options.length > 0 && (
                          <span>• Options: {field.options.join(', ')}</span>
                        )}
                      </div>
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => deleteCustomFieldMutation.mutate(field._id)}
                        disabled={deleteCustomFieldMutation.isPending}
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* New Custom Field Modal */}
          {isNewFieldModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
              <div className="w-full max-w-md rounded-2xl bg-white border border-[#ECE0D6] shadow-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 capitalize">
                  Add {selectedEntityForCustomFields} Custom Field
                </h3>
                <form onSubmit={handleCreateCustomField} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Field Label *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Budget Cycle, Region Code"
                      value={newFieldLabel}
                      onChange={(e) => setNewFieldLabel(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Field Name (Key)</label>
                    <input
                      type="text"
                      placeholder="auto_generated_from_label"
                      value={newFieldName}
                      onChange={(e) => setNewFieldName(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Data Type</label>
                    <FloatingDropdown
                      value={newFieldType}
                      onChange={(value) => setNewFieldType(value as CustomFieldType)}
                      options={[
                        { value: 'text', label: 'Text (Single Line)' },
                        { value: 'number', label: 'Number' },
                        { value: 'date', label: 'Date' },
                        { value: 'select', label: 'Dropdown Select' },
                        { value: 'boolean', label: 'Yes / No (Boolean)' },
                      ]}
                    />
                  </div>

                  {newFieldType === 'select' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Dropdown Options (Comma separated)</label>
                      <input
                        type="text"
                        placeholder="Option 1, Option 2, Option 3"
                        value={newFieldOptionsRaw}
                        onChange={(e) => setNewFieldOptionsRaw(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="field_required"
                      checked={newFieldRequired}
                      onChange={(e) => setNewFieldRequired(e.target.checked)}
                      className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                    />
                    <label htmlFor="field_required" className="text-xs font-medium text-slate-700">
                      Required field on form submission
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsNewFieldModalOpen(false)}
                      className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createCustomFieldMutation.isPending}
                      className="px-4 py-1.5 text-xs font-semibold bg-orange-600 text-white rounded-xl hover:bg-orange-700 disabled:opacity-50"
                    >
                      {createCustomFieldMutation.isPending ? 'Saving...' : 'Add Field'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* Tab 4: Teams, Territories & Assignment Rules */}
      {/* ───────────────────────────────────────────────────────── */}
      {activeTab === 'assignment' && (
        <div className="space-y-6">
          {/* Sales Teams */}
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Users className="w-4 h-4 text-orange-600" />
                  Sales Teams ({salesTeams.length})
                </h3>
                <p className="text-xs text-slate-500">Group representatives under squad leaders for quota tracking and pooled lead routing.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {salesTeams.map((team) => (
                <div key={team._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">{team.name}</h4>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => deleteTeamMutation.mutate(team._id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {team.description && <p className="text-[11px] text-slate-500">{team.description}</p>}
                  <div className="flex items-center gap-4 text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                    <span>Leader: {team.leaderId?.fullName || 'Not assigned'}</span>
                    <span>Members: {team.memberIds?.length || 0}</span>
                  </div>
                </div>
              ))}
            </div>

            {canManage && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="Team Name..."
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="Description..."
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newTeamName.trim()) return;
                    createTeamMutation.mutate(
                      { name: newTeamName.trim(), description: newTeamDesc.trim() },
                      {
                        onSuccess: () => {
                          setNewTeamName('');
                          setNewTeamDesc('');
                        },
                      }
                    );
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-600 text-white hover:bg-orange-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Team
                </button>
              </div>
            )}
          </div>

          {/* Territories */}
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Globe className="w-4 h-4 text-orange-600" />
                Territories ({territories.length})
              </h3>
              <p className="text-xs text-slate-500">Geographic & industry boundaries that auto-route incoming inbound leads.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {territories.map((terr) => (
                <div key={terr._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">{terr.name}</h4>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => deleteTerritoryMutation.mutate(terr._id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 space-y-1">
                    {terr.criteria.countries && terr.criteria.countries.length > 0 && (
                      <div>Countries: {terr.criteria.countries.join(', ')}</div>
                    )}
                    {terr.criteria.industries && terr.criteria.industries.length > 0 && (
                      <div>Industries: {terr.criteria.industries.join(', ')}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {canManage && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="Territory Name (e.g. EMEA Enterprise)..."
                  value={newTerritoryName}
                  onChange={(e) => setNewTerritoryName(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="Countries (e.g. US, UK, DE)..."
                  value={newTerritoryCountries}
                  onChange={(e) => setNewTerritoryCountries(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Industries (e.g. Tech, Finance)..."
                    value={newTerritoryIndustries}
                    onChange={(e) => setNewTerritoryIndustries(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTerritoryName.trim()) return;
                      const countries = newTerritoryCountries.split(',').map((c) => c.trim()).filter(Boolean);
                      const industries = newTerritoryIndustries.split(',').map((i) => i.trim()).filter(Boolean);
                      createTerritoryMutation.mutate(
                        {
                          name: newTerritoryName.trim(),
                          criteria: { countries, industries },
                        },
                        {
                          onSuccess: () => {
                            setNewTerritoryName('');
                            setNewTerritoryCountries('');
                            setNewTerritoryIndustries('');
                          },
                        }
                      );
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-600 text-white hover:bg-orange-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Auto-Assignment Rules */}
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-orange-600" />
                Auto-Assignment Rules ({assignmentRules.length})
              </h3>
              <p className="text-xs text-slate-500">Automated lead and deal routing rules executed immediately on inbound creation.</p>
            </div>

            <div className="space-y-2">
              {assignmentRules.map((rule) => (
                <div key={rule._id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      {rule.name}
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                        {rule.entityType}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Routing Type: <span className="font-semibold text-slate-700">{rule.assignToType}</span> • Priority: {rule.priority}
                    </div>
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => deleteRuleMutation.mutate(rule._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canManage && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="Rule Name (e.g. Inbound Round Robin)..."
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] focus:outline-none focus:border-orange-500"
                />
                <FloatingDropdown
                  value={newRuleEntity}
                  onChange={(value) => setNewRuleEntity(value as 'lead' | 'deal')}
                  options={[
                    { value: 'lead', label: 'Leads' },
                    { value: 'deal', label: 'Deals' },
                  ]}
                  size="sm"
                  fullWidth={false}
                />
                <FloatingDropdown
                  value={newRuleType}
                  onChange={(value) => setNewRuleType(value as any)}
                  options={[
                    { value: 'round_robin', label: 'Round Robin' },
                    { value: 'territory', label: 'By Territory' },
                    { value: 'team', label: 'By Team' },
                  ]}
                  size="sm"
                  fullWidth={false}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newRuleName.trim()) return;
                    createRuleMutation.mutate(
                      {
                        name: newRuleName.trim(),
                        entityType: newRuleEntity,
                        assignToType: newRuleType,
                        priority: assignmentRules.length + 1,
                        isActive: true,
                      },
                      {
                        onSuccess: () => {
                          setNewRuleName('');
                        },
                      }
                    );
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-600 text-white hover:bg-orange-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Rule
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* Tab 5: Web-to-Lead Public Form Embed */}
      {/* ───────────────────────────────────────────────────────── */}
      {activeTab === 'web-to-lead' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Globe className="w-4 h-4 text-orange-600" />
                Public Web-to-Lead Capture Form
              </h3>
              <p className="text-xs text-[#6B6B6B] mt-1">
                Embed this form anywhere on your external marketing websites, Webflow, WordPress, or landing pages. Inbound submissions automatically create CRM Leads with auto-assignment rules applied.
              </p>
            </div>

            {/* Public Endpoint Banner */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Public HTTP Endpoint</span>
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-800 break-all">
                <span>{webToLeadEndpoint}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex-shrink-0">
                  POST (Public)
                </span>
              </div>
            </div>

            {/* Spam Protection Notice */}
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 text-emerald-900 text-xs space-y-1.5">
              <div className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-emerald-700" />
                Automated Honeypot Spam Protection Included
              </div>
              <p className="text-emerald-800 text-[11px]">
                The embed snippet includes a hidden trap field <code className="font-mono bg-emerald-100 px-1 rounded">website_url_hp</code>. Web crawlers and spambots automatically fill this hidden input, which allows Nebula HUB to silently drop bot spam without bothering legitimate prospects with captcha friction.
              </p>
            </div>

            {/* Embed Snippet */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-orange-600" />
                  Ready-to-Embed HTML Snippet
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(htmlEmbedSnippet)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 transition-colors"
                >
                  {copiedSnippet ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSnippet ? 'Copied' : 'Copy HTML'}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
                <code>{htmlEmbedSnippet}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* Tab 6: Products & Price Books */}
      {/* ───────────────────────────────────────────────────────── */}
      {activeTab === 'products-pricing' && <ProductsPricingTab />}
    </div>
  );
};
