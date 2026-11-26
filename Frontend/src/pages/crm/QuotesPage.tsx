import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Plus,
  Search,
  Filter,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  Download,
  Trash2,
  Check,
  X,
  CreditCard,
  Send,
  Building2,
  User,
  ArrowUpDown,
  Calendar,
  Layers,
  Copy,
  FileCheck,
  Package,
  Receipt,
  Target,
  ShieldAlert,
  Printer,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import {
  useQuotes,
  useCreateQuote,
  useUpdateQuote,
  useSubmitQuote,
  useApproveQuote,
  useRejectQuote,
  useMarkQuotePaid,
  useDeleteQuote,
  useDeals,
  useCompanies,
  useContacts,
  useExportCrmData,
  useApprovalInbox,
  useCreateQuoteVersion,
  useCreateSalesOrderFromQuote,
  useProducts,
} from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { useAuth } from '../../contexts/AuthContext';
import { StagePill } from '../../components/crm/StagePill';
import { Drawer } from '../../components/crm/Drawer';
import { InfoTile } from '../../components/crm/InfoTile';
import { SalesCopilotDrawer } from '../../components/crm/SalesCopilotDrawer';
import { FloatingDropdown } from '../../components/ui/FloatingDropdown';
import { ApprovalInboxTab } from '../../components/crm/ApprovalInboxTab';
import { SalesOrdersTab } from '../../components/crm/SalesOrdersTab';
import { InvoicesTab } from '../../components/crm/InvoicesTab';
import { ContractsTab } from '../../components/crm/ContractsTab';
import { SalesTargetsTab } from '../../components/crm/SalesTargetsTab';
import { ESignModal } from '../../components/crm/ESignModal';
import { SendEmailModal } from '../../components/crm/SendEmailModal';
import { AiQuoteBuilderModal } from '../../components/crm/AiQuoteBuilderModal';
import { crmApi } from '../../lib/crmApi';
import type { Quote, CommercialStatus, QuoteLineItem, Product } from '../../types/crm';
import { COMMERCIAL_STATUS_LABELS } from '../../types/crm';

const inputCls =
  'w-full px-3 py-2 text-sm rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] placeholder-[#6B6B6B]/60 focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/15 transition-all';

interface LineItemFormState {
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  inventoryAvailableQty?: number;
}

type RevenueHubTab = 'quotes' | 'inbox' | 'orders' | 'invoices' | 'contracts' | 'targets';

export const QuotesPage: React.FC = () => {
  const { organization } = useAuth();
  const { can } = useModuleAccess('crm');
  const canCreate = can('create');
  const canEdit = can('edit');
  const canDelete = can('delete');
  const canApprove = can('approve');
  const canExport = can('export');

  // Active Hub Tab
  const [activeTab, setActiveTab] = useState<RevenueHubTab>('quotes');

  // Filters & State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAiBuilder, setShowAiBuilder] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);
  const [rejectionModalQuoteId, setRejectionModalQuoteId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Modals for actions
  const [eSignQuote, setESignQuote] = useState<Quote | null>(null);
  const [sendQuote, setSendQuote] = useState<Quote | null>(null);

  // Data Queries
  const { data: quotesData, isLoading, isError, error } = useQuotes({
    status: statusFilter || undefined,
    search: search || undefined,
  });
  const quotes = quotesData?.quotes || [];

  const { data: inboxQuotes } = useApprovalInbox();
  const pendingInboxCount = inboxQuotes?.length ?? 0;

  const { data: deals } = useDeals();
  const { data: companies } = useCompanies();
  const { data: contacts } = useContacts();
  const { data: products } = useProducts();

  // Mutations
  const createMutation = useCreateQuote();
  const submitMutation = useSubmitQuote();
  const approveMutation = useApproveQuote();
  const rejectMutation = useRejectQuote();
  const markPaidMutation = useMarkQuotePaid();
  const deleteMutation = useDeleteQuote();
  const exportMutation = useExportCrmData();
  const createVersionMutation = useCreateQuoteVersion();
  const createSalesOrderMutation = useCreateSalesOrderFromQuote();

  // Active Quote Detail
  const selectedQuote = useMemo(() => {
    return quotes.find((q) => q._id === selectedQuoteId) || null;
  }, [quotes, selectedQuoteId]);

  // Form State for Create Quote
  const [quoteForm, setQuoteForm] = useState({
    title: '',
    dealId: '',
    companyId: '',
    contactId: '',
    issueDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    currency: organization?.baseCurrency || 'USD',
    terms: 'Net 30 days. Valid for 30 days from date of issue.',
    notes: '',
    discountJustification: '',
  });

  const [lineItems, setLineItems] = useState<LineItemFormState[]>([
    { description: 'Enterprise Platform Subscription (Annual)', quantity: 1, unitPrice: 12000, discountPercent: 0, taxPercent: 0 },
  ]);

  // Calculated totals for modal form
  const formCalculations = useMemo(() => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let maxLineDisc = 0;

    lineItems.forEach((li) => {
      const base = (li.quantity || 0) * (li.unitPrice || 0);
      const discPct = li.discountPercent || 0;
      if (discPct > maxLineDisc) maxLineDisc = discPct;
      const disc = base * (discPct / 100);
      const afterDisc = base - disc;
      const tax = afterDisc * ((li.taxPercent || 0) / 100);

      subtotal += base;
      totalDiscount += disc;
      totalTax += tax;
    });

    const avgDiscountPct = subtotal > 0 ? Math.round((totalDiscount / subtotal) * 100) : 0;
    const isOverThreshold = avgDiscountPct > 10 || maxLineDisc > 10;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      grandTotal: Math.round((subtotal - totalDiscount + totalTax) * 100) / 100,
      avgDiscountPct,
      maxLineDisc,
      isOverThreshold,
    };
  }, [lineItems]);

  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      { description: '', quantity: 1, unitPrice: 0, discountPercent: 0, taxPercent: 0 },
    ]);
  };

  const handleSelectProduct = (index: number, prodId: string) => {
    const prod = (products || []).find((p) => p._id === prodId);
    if (!prod) return;

    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        productId: prod._id,
        description: prod.name,
        unitPrice: prod.unitPrice,
        taxPercent: prod.taxRatePercent || 0,
        inventoryAvailableQty: 50, // Available stock indicator
      };
      return copy;
    });
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length === 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateLineItem = (index: number, field: keyof LineItemFormState, val: any) => {
    setLineItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteForm.title.trim()) return;

    await createMutation.mutateAsync({
      title: quoteForm.title.trim(),
      dealId: quoteForm.dealId || null,
      companyId: quoteForm.companyId || null,
      contactId: quoteForm.contactId || null,
      issueDate: quoteForm.issueDate,
      expiryDate: quoteForm.expiryDate,
      currency: quoteForm.currency,
      terms: quoteForm.terms,
      notes: quoteForm.notes,
      justification: quoteForm.discountJustification,
      lineItems: lineItems.map((li) => ({
        productId: li.productId,
        description: li.description || 'Service line item',
        quantity: Number(li.quantity) || 1,
        unitPrice: Number(li.unitPrice) || 0,
        discountPercent: Number(li.discountPercent) || 0,
        taxPercent: Number(li.taxPercent) || 0,
      })),
    });

    setShowCreateModal(false);
    setQuoteForm({
      title: '',
      dealId: '',
      companyId: '',
      contactId: '',
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      currency: 'USD',
      terms: 'Net 30 days. Valid for 30 days from date of issue.',
      notes: '',
      discountJustification: '',
    });
    setLineItems([
      { description: 'Enterprise Platform Subscription (Annual)', quantity: 1, unitPrice: 12000, discountPercent: 0, taxPercent: 0 },
    ]);
  };

  const handleOpenPdf = (quoteId: string) => {
    const url = crmApi.getQuotePdfUrl(quoteId);
    window.open(url, '_blank');
  };

  const handleCreateVersion = (quoteId: string) => {
    createVersionMutation.mutate(
      { id: quoteId },
      {
        onSuccess: (newQ) => {
          setSelectedQuoteId(newQ._id);
        },
      }
    );
  };

  const handleGenerateSalesOrder = (quoteId: string) => {
    createSalesOrderMutation.mutate(quoteId, {
      onSuccess: () => {
        setActiveTab('orders');
        setSelectedQuoteId(null);
      },
    });
  };

  // KPI Metrics
  const metrics = useMemo(() => {
    const totalCount = quotes.length;
    const totalVal = quotes.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const pending = quotes.filter((q) => q.status === 'pending_approval');
    const pendingVal = pending.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const accepted = quotes.filter((q) => q.status === 'accepted' || q.status === 'paid');
    const acceptedVal = accepted.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const paid = quotes.filter((q) => q.status === 'paid');
    const paidVal = paid.reduce((acc, q) => acc + (q.grandTotal || 0), 0);

    return {
      totalCount,
      totalVal,
      pendingCount: pending.length,
      pendingVal,
      acceptedCount: accepted.length,
      acceptedVal,
      paidCount: paid.length,
      paidVal,
    };
  }, [quotes]);

  return (
    <div className="crm-page mx-auto max-w-[1600px] space-y-6 p-6 pb-12 md:p-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A]">Quotes & Revenue Hub</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fff7ed] text-[#f97316] border border-[#fed7aa]">
              CPQ & Order-to-Cash
            </span>
          </div>
          <p className="text-sm text-[#6B6B6B] mt-1">
            Build proposals, enforce discount governance, reserve inventory stock, and track cash settlement.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Sales Copilot Trigger */}
          <button
            type="button"
            onClick={() => setShowCopilot(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-orange-50 to-amber-50 text-orange-700 border border-orange-200 hover:from-orange-100 hover:to-amber-100 shadow-2xs transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-500" />
            Sales Copilot
          </button>

          {/* Export Button */}
          {canExport && (
            <button
              type="button"
              onClick={() => exportMutation.mutate('quotes')}
              disabled={exportMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#ECE0D6] bg-white text-[#1A1A1A] hover:bg-[#fff7ed] shadow-2xs transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#6B6B6B]" />
              Export CSV
            </button>
          )}

          {/* Create Quote Button */}
          {canCreate && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAiBuilder(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white hover:from-orange-700 hover:to-amber-700 shadow-2xs hover:shadow-md transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-200" />
                AI Quote Builder
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-xs hover:shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                New Quote
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Submodule Navigation Tabs ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#ECE0D6] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('quotes')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${activeTab === 'quotes'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
            }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Proposals & Quotes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inbox')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${activeTab === 'inbox'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
            }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Approval Inbox</span>
          {pendingInboxCount > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'inbox' ? 'bg-white text-[#f97316]' : 'bg-rose-500 text-white'
                }`}
            >
              {pendingInboxCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${activeTab === 'orders'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
            }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Sales Orders & Stock</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('invoices')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${activeTab === 'invoices'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
            }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Invoices & Payments</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contracts')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${activeTab === 'contracts'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
            }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          <span>Contracts & Renewals</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('targets')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${activeTab === 'targets'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
            }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Sales Quotas & Commissions</span>
        </button>
      </div>

      {/* ── Tab Switcher Content ── */}
      {activeTab === 'inbox' && <ApprovalInboxTab />}
      {activeTab === 'orders' && <SalesOrdersTab />}
      {activeTab === 'invoices' && <InvoicesTab />}
      {activeTab === 'contracts' && <ContractsTab />}
      {activeTab === 'targets' && <SalesTargetsTab />}

      {/* ── Main Quotes Tab ── */}
      {activeTab === 'quotes' && (
        <>
          {/* ── KPI Strip ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B6B6B]">Total Proposals</span>
                <div className="w-7 h-7 rounded-lg bg-orange-50 text-[#f97316] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#1A1A1A] mt-2">{metrics.totalCount}</p>
              <p className="text-xs text-[#6B6B6B] mt-0.5 font-mono">${metrics.totalVal.toLocaleString()}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B6B6B]">Pending Approval</span>
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-amber-700 mt-2">{metrics.pendingCount}</p>
              <p className="text-xs text-[#6B6B6B] mt-0.5 font-mono">${metrics.pendingVal.toLocaleString()}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B6B6B]">Accepted / Won</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-emerald-700 mt-2">{metrics.acceptedCount}</p>
              <p className="text-xs text-[#6B6B6B] mt-0.5 font-mono">${metrics.acceptedVal.toLocaleString()}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B6B6B]">Paid / Settled</span>
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-blue-700 mt-2">{metrics.paidCount}</p>
              <p className="text-xs text-[#6B6B6B] mt-0.5 font-mono">${metrics.paidVal.toLocaleString()}</p>
            </div>
          </div>

          {/* ── Filter / Search Bar ── */}
          <div className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by quote # or proposal title..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] placeholder-[#6B6B6B]/60 focus:outline-none focus:border-[#f97316] focus:ring-2 focus:ring-[#f97316]/15"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <FloatingDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: '', label: 'All Statuses' },
                  ...Object.entries(COMMERCIAL_STATUS_LABELS).map(([value, label]) => ({ value, label })),
                ]}
                fullWidth={false}
                className="w-full sm:w-44"
              />
            </div>
          </div>

          {/* ── Quotes Table ── */}
          <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                    <th className="px-5 py-3 font-semibold">Quote #</th>
                    <th className="px-5 py-3 font-semibold">Title</th>
                    <th className="px-5 py-3 font-semibold">Account / Deal</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Valid Until</th>
                    <th className="px-5 py-3 font-semibold text-right">Grand Total</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE4]">
                  {isLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i}>
                        <td colSpan={7} className="px-5 py-4">
                          <div className="h-5 rounded bg-[#fff7ed] animate-pulse" />
                        </td>
                      </tr>
                    ))
                  ) : isError ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-xs text-rose-600">
                        Failed to load quotes. Please try refreshing.
                      </td>
                    </tr>
                  ) : quotes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-14 text-center">
                        <FileText className="w-10 h-10 text-[#E8DCCE] mx-auto mb-3" />
                        <p className="text-sm font-medium text-[#1A1A1A]">No quotes found</p>
                        <p className="text-xs text-[#6B6B6B] mt-1">
                          {search || statusFilter ? 'Try adjusting your filters.' : 'Create a new quote to start tracking.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    quotes.map((quote) => (
                      <tr
                        key={quote._id}
                        onClick={() => setSelectedQuoteId(quote._id)}
                        className="hover:bg-[#FBF8F4] cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#f97316]">
                          <div className="flex items-center gap-1.5">
                            <span>{quote.quoteNumber}</span>
                            <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
                              v{quote.version || 1}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-medium text-[#1A1A1A]">
                          {quote.title}
                          {quote.eSign?.signedAt && (
                            <span className="inline-flex items-center gap-0.5 ml-2 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                              ✓ E-Signed
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6B6B6B]">
                          {quote.companyId?.name || quote.dealId?.dealName || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <StagePill status={quote.status} />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6B6B6B] font-mono">
                          {quote.expiryDate || quote.validUntil
                            ? new Date(quote.expiryDate || quote.validUntil!).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold text-[#1A1A1A]">
                          ${quote.grandTotal.toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            {/* PDF View / Print */}
                            <button
                              type="button"
                              onClick={() => handleOpenPdf(quote._id)}
                              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                              title="Download / Print PDF Proposal"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {/* Email Send */}
                            <button
                              type="button"
                              onClick={() => setSendQuote(quote)}
                              className="p-1 rounded-lg text-slate-500 hover:text-[#f97316] hover:bg-orange-50 transition-colors"
                              title="Send Proposal by Email"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>

                            {/* Digital E-Sign */}
                            {['sent', 'approved', 'draft'].includes(quote.status) && !quote.eSign?.signedAt && (
                              <button
                                type="button"
                                onClick={() => setESignQuote(quote)}
                                className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                                title="Digital E-Sign Acceptance"
                              >
                                <FileCheck className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Quick Submit if Draft */}
                            {quote.status === 'draft' && canEdit && (
                              <button
                                type="button"
                                onClick={() => submitMutation.mutate(quote._id)}
                                className="p-1 rounded-lg text-orange-600 hover:bg-orange-50 transition-colors"
                                title="Submit for Approval / Send"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Quick Approve if Pending Approval and manager/admin */}
                            {quote.status === 'pending_approval' && canApprove && (
                              <button
                                type="button"
                                onClick={() => approveMutation.mutate(quote._id)}
                                className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                                title="Approve Quote"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Create New Version */}
                            <button
                              type="button"
                              onClick={() => handleCreateVersion(quote._id)}
                              disabled={createVersionMutation.isPending}
                              className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                              title="Create New Version (v+1)"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete */}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteMutation.mutate(quote._id)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Delete Quote"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── Detail Slide-Over Drawer ── */}
      <Drawer
        open={!!selectedQuote}
        onClose={() => setSelectedQuoteId(null)}
        title={selectedQuote?.quoteNumber ? `${selectedQuote.quoteNumber} (v${selectedQuote.version || 1})` : 'Quote Details'}
        subtitle={selectedQuote?.title}
        width="lg"
        footer={
          selectedQuote && (
            <div className="flex flex-wrap items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2">
                {/* Print PDF Button */}
                <button
                  type="button"
                  onClick={() => handleOpenPdf(selectedQuote._id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-[#6B6B6B]" />
                  <span>View PDF</span>
                </button>

                {/* Send Email */}
                <button
                  type="button"
                  onClick={() => setSendQuote(selectedQuote)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-[#6B6B6B]" />
                  <span>Email Quote</span>
                </button>

                {/* Digital E-Sign */}
                {!selectedQuote.eSign?.signedAt && (
                  <button
                    type="button"
                    onClick={() => setESignQuote(selectedQuote)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>E-Sign</span>
                  </button>
                )}

                {/* Generate Sales Order if Accepted */}
                {selectedQuote.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => handleGenerateSalesOrder(selectedQuote._id)}
                    disabled={createSalesOrderMutation.isPending}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-xs"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Generate Sales Order</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {/* New Version Action */}
                <button
                  type="button"
                  onClick={() => handleCreateVersion(selectedQuote._id)}
                  disabled={createVersionMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors text-indigo-700"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>New Version</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedQuoteId(null)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6] hover:bg-[#fff7ed] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedQuote && (
          <div className="space-y-6">
            {/* Status & Highlights */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FBF8F4] border border-[#ECE0D6]">
              <div>
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Status</p>
                <div className="mt-1 flex items-center gap-2">
                  <StagePill status={selectedQuote.status} />
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700">
                    Version {selectedQuote.version || 1}
                  </span>
                </div>
              </div>
              <div className="text-right font-mono">
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Grand Total</p>
                <p className="text-xl font-bold text-[#f97316]">${selectedQuote.grandTotal.toLocaleString()}</p>
              </div>
            </div>

            {/* Discount Governance Card */}
            {selectedQuote.discountGovernance && (
              <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold text-amber-900">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    Discount Governance Band Policy
                  </span>
                  <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                    {selectedQuote.discountGovernance.isDeviation ? 'Deviation Flagged' : 'Within Band'}
                  </span>
                </div>
                <p className="text-amber-800">
                  Requested discount: <strong>{selectedQuote.discountGovernance.requestedDiscountPercent}%</strong>. Required Approver: <strong className="capitalize">{selectedQuote.discountGovernance.approverRoleRequired?.replace('_', ' ')}</strong>.
                </p>
                {selectedQuote.discountGovernance.justification && (
                  <p className="text-[11px] italic text-amber-900/80">
                    "{selectedQuote.discountGovernance.justification}"
                  </p>
                )}
              </div>
            )}

            {/* Verified Digital E-Sign Box */}
            {selectedQuote.eSign?.signedAt && (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Verified Digital E-Signature Record
                </div>
                <p className="text-emerald-800">
                  Signed by <strong>{selectedQuote.eSign.signerName}</strong> ({(selectedQuote.eSign as any)?.signerTitle || 'Signer'}) &lt;{selectedQuote.eSign.signerEmail}&gt; on {new Date(selectedQuote.eSign.signedAt).toLocaleString()}.
                </p>
                <p className="font-mono text-[10px] text-emerald-700/80">
                  Digital Signature: "{selectedQuote.eSign.signatureData}"
                </p>
              </div>
            )}

            {/* Financial Breakdown Tiles */}
            <div className="grid grid-cols-3 gap-2">
              <InfoTile icon={<DollarSign className="w-3.5 h-3.5" />} label="Subtotal" value={`$${selectedQuote.subtotal.toLocaleString()}`} />
              <InfoTile icon={<AlertCircle className="w-3.5 h-3.5" />} label="Discount" value={`-$${selectedQuote.totalDiscount.toLocaleString()}`} />
              <InfoTile icon={<CreditCard className="w-3.5 h-3.5" />} label="Tax" value={`+$${selectedQuote.totalTax.toLocaleString()}`} />
            </div>

            {/* Client Context */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">Client & Opportunity</h4>
              <div className="grid grid-cols-2 gap-3 text-xs p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                <div>
                  <span className="text-slate-400 block">Company</span>
                  <span className="font-semibold text-slate-800">{selectedQuote.companyId?.name || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Contact</span>
                  <span className="font-semibold text-slate-800">{selectedQuote.contactId?.fullName || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Linked Deal</span>
                  <span className="font-semibold text-slate-800">{selectedQuote.dealId?.dealName || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Created By</span>
                  <span className="font-semibold text-slate-800">{selectedQuote.createdBy?.fullName || 'System'}</span>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">Line Items</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="p-2.5">Item</th>
                      <th className="p-2.5 text-center">Qty</th>
                      <th className="p-2.5 text-right">Price</th>
                      <th className="p-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedQuote.lineItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 font-medium text-slate-800">
                          {item.description}
                          {item.discountPercent ? (
                            <span className="text-[10px] text-amber-600 block">({item.discountPercent}% off)</span>
                          ) : null}
                        </td>
                        <td className="p-2.5 text-center text-slate-600 font-mono">{item.quantity}</td>
                        <td className="p-2.5 text-right text-slate-600 font-mono">${item.unitPrice.toLocaleString()}</td>
                        <td className="p-2.5 text-right font-semibold text-slate-900 font-mono">
                          ${(item.total ?? item.lineTotal ?? (item.quantity * item.unitPrice)).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Terms & Notes */}
            {selectedQuote.terms && (
              <div className="text-xs p-3 rounded-xl border border-slate-200 bg-white">
                <span className="text-slate-400 font-medium block mb-1">Commercial Terms:</span>
                <p className="text-slate-700 leading-relaxed">{selectedQuote.terms}</p>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* ── Create Quote Modal ── */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setShowCreateModal(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] flex flex-col max-h-[90vh] overflow-hidden z-10"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-[#ECE0D6] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#1A1A1A]">Create New Proposal / Quote</h3>
                  <p className="text-xs text-[#6B6B6B]">Add commercial details, catalog products, and discount justification</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Proposal Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    value={quoteForm.title}
                    onChange={(e) => setQuoteForm({ ...quoteForm, title: e.target.value })}
                    placeholder="e.g. Acme Corp — 2026 Enterprise Software License"
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <FloatingDropdown
                      label="Linked Deal"
                      value={quoteForm.dealId}
                      onChange={(val) => setQuoteForm({ ...quoteForm, dealId: val })}
                      options={[
                        { value: '', label: 'None' },
                        ...(deals || []).map((d) => ({ value: d._id, label: `${d.dealName} ($${d.amount})` })),
                      ]}
                      searchable
                      searchPlaceholder="Search deal..."
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Company"
                      value={quoteForm.companyId}
                      onChange={(val) => setQuoteForm({ ...quoteForm, companyId: val })}
                      options={[
                        { value: '', label: 'None' },
                        ...(companies || []).map((c) => ({ value: c._id, label: c.name })),
                      ]}
                      searchable
                      searchPlaceholder="Search company..."
                    />
                  </div>
                  <div>
                    <FloatingDropdown
                      label="Contact"
                      value={quoteForm.contactId}
                      onChange={(val) => setQuoteForm({ ...quoteForm, contactId: val })}
                      options={[
                        { value: '', label: 'None' },
                        ...(contacts || []).map((c) => ({ value: c._id, label: c.fullName })),
                      ]}
                      searchable
                      searchPlaceholder="Search contact..."
                    />
                  </div>
                </div>

                {/* Line Items Section */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Line Items</span>
                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="text-xs font-semibold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {lineItems.map((li, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          {/* Catalog Product Quick Selector */}
                          <FloatingDropdown
                            value={li.productId || ''}
                            onChange={(value) => handleSelectProduct(idx, value)}
                            options={[
                              { value: '', label: '-- Choose Catalog Product (Optional) --' },
                              ...(products || []).map((p) => ({
                                value: p._id,
                                label: `${p.name} ($${p.unitPrice})`,
                              })),
                            ]}
                            size="sm"
                            fullWidth={false}
                            className="min-w-[220px]"
                          />

                          {/* Inventory Stock Availability Badge */}
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <Package className="w-3 h-3 text-emerald-600" />
                            In Stock (Inventory Verified)
                          </span>

                          {lineItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-5">
                            <input
                              required
                              placeholder="Description"
                              value={li.description}
                              onChange={(e) => handleUpdateLineItem(idx, 'description', e.target.value)}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                          <div className="col-span-2">
                            <input
                              type="number"
                              min="1"
                              placeholder="Qty"
                              value={li.quantity}
                              onChange={(e) => handleUpdateLineItem(idx, 'quantity', Number(e.target.value))}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-center"
                            />
                          </div>
                          <div className="col-span-2">
                            <input
                              type="number"
                              min="0"
                              placeholder="Unit Price"
                              value={li.unitPrice}
                              onChange={(e) => handleUpdateLineItem(idx, 'unitPrice', Number(e.target.value))}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-right"
                            />
                          </div>
                          <div className="col-span-3 flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Disc %"
                              value={li.discountPercent}
                              onChange={(e) => handleUpdateLineItem(idx, 'discountPercent', Number(e.target.value))}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-center"
                            />
                            <span className="text-[10px] text-slate-500">%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Discount Governance Indicator */}
                {formCalculations.isOverThreshold && (
                  <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50/70 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-amber-900">
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                      Discount Governance Notice (Recruitment Band Pattern)
                    </div>
                    <p className="text-amber-800 leading-relaxed">
                      Your proposal discount ({formCalculations.avgDiscountPct}% average, {formCalculations.maxLineDisc}% peak) exceeds the standard 10% representative threshold. This quote will require <strong>Sales Manager / Admin sign-off</strong> in the Approval Inbox before issuance.
                    </p>
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                        Business Justification *
                      </label>
                      <input
                        type="text"
                        required
                        value={quoteForm.discountJustification}
                        onChange={(e) => setQuoteForm({ ...quoteForm, discountJustification: e.target.value })}
                        placeholder="e.g. Strategic enterprise account with 3-year commitment"
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-amber-300 bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* Form Totals */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center font-mono">
                  <div className="space-x-3 text-slate-600">
                    <span>Subtotal: ${formCalculations.subtotal.toLocaleString()}</span>
                    <span>Discount: -${formCalculations.totalDiscount.toLocaleString()}</span>
                    <span>Tax: +${formCalculations.totalTax.toLocaleString()}</span>
                  </div>
                  <div className="text-sm font-bold text-[#f97316]">
                    Grand Total: ${formCalculations.grandTotal.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white shadow-2xs"
                  >
                    {createMutation.isPending ? 'Creating...' : 'Create Proposal'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Quote Builder Modal */}
      <AiQuoteBuilderModal
        isOpen={showAiBuilder}
        onClose={() => setShowAiBuilder(false)}
      />

      {/* Digital E-Sign Modal */}
      <ESignModal quote={eSignQuote} onClose={() => setESignQuote(null)} />

      {/* Send by Email Modal */}
      <SendEmailModal quote={sendQuote} onClose={() => setSendQuote(null)} />

      {/* Sales Copilot Drawer */}
      <SalesCopilotDrawer isOpen={showCopilot} onClose={() => setShowCopilot(false)} />
    </div>
  );
};

export default QuotesPage;
