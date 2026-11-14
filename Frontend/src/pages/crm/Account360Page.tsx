import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  ArrowLeft,
  Phone,
  Globe,
  Mail,
  MapPin,
  TrendingUp,
  FileText,
  CreditCard,
  FileCheck2,
  LifeBuoy,
  Receipt,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Activity as ActivityIcon,
  ChevronRight,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useCompany360, useAccount360AiSummary, useSubmitInsightFeedback } from '../../hooks/useCrm';
import { AiSuggestionBadge } from '../../components/crm/AiSuggestionBadge';

export const Account360Page: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'deals' | 'quotes' | 'invoices' | 'contracts' | 'tickets' | 'expenses' | 'activities'>('overview');

  const { data: c360, isLoading, isError } = useCompany360(id || null);
  const { data: ai360 } = useAccount360AiSummary(id || null);
  const feedbackMutation = useSubmitInsightFeedback();

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
          <p className="text-sm font-medium text-[#7C756D]">Loading Account 360 intelligence...</p>
        </div>
      </div>
    );
  }

  if (isError || !c360) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#1A1A1A]">Account Not Found</h2>
          <p className="text-sm text-[#7C756D]">The requested company record could not be loaded.</p>
        </div>
        <button
          onClick={() => navigate('/dashboard/crm/companies')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#ea580c]"
        >
          <ArrowLeft className="h-4 w-4" /> Return to Companies
        </button>
      </div>
    );
  }

  const { company, hierarchy, healthScore = 100, healthStatus = 'healthy', healthScoreBreakdown, kpis, contacts, deals, quotes, orders, invoices, contracts, tickets = [], billableExpenses, activities } = c360;

  const getHealthBadgeStyle = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'neutral':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'at_risk':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'critical':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Breadcrumb & Navigation Bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard/crm/companies')}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ECE0D6] bg-white text-[#7C756D] hover:bg-[#F3ECE4] hover:text-[#1A1A1A] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#7C756D]">
              <Link to="/dashboard/crm/companies" className="hover:underline">Companies</Link>
              <span>/</span>
              <span>Account 360</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1A1A1A] flex items-center gap-3">
              {company.name}
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${getHealthBadgeStyle(healthStatus)}`}>
                <ShieldCheck className="h-3 w-3" />
                {healthStatus.replace('_', ' ')} ({healthScore}/100)
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {company.website && (
            <a
              href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECE0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#4A453E] hover:bg-[#F3ECE4]"
            >
              <Globe className="h-3.5 w-3.5 text-[#7C756D]" /> Website
            </a>
          )}
          {company.phone && (
            <a
              href={`tel:${company.phone}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECE0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#4A453E] hover:bg-[#F3ECE4]"
            >
              <Phone className="h-3.5 w-3.5 text-[#7C756D]" /> Call
            </a>
          )}
        </div>
      </div>

      {/* ── Top Grid: Health Score Composite & Financial KPIs ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        {/* Health Score Composite Widget */}
        <div className="rounded-2xl border border-[#ECE0D6] bg-[#FBF8F4] p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]/60">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#7C756D] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#f97316]" /> Health Score
            </span>
            <span className="text-xl font-bold text-[#1A1A1A]">{healthScore}<span className="text-xs text-[#7C756D] font-normal">/100</span></span>
          </div>

          <div className="mt-4 space-y-2.5 text-xs">
            <div>
              <div className="flex justify-between text-[#4A453E] mb-1">
                <span>Payment Regularity</span>
                <span className="font-semibold">{healthScoreBreakdown?.paymentScore.score || 40}/{healthScoreBreakdown?.paymentScore.max || 40}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#ECE0D6]">
                <div
                  className="h-1.5 rounded-full bg-emerald-500"
                  style={{ width: `${((healthScoreBreakdown?.paymentScore.score || 40) / (healthScoreBreakdown?.paymentScore.max || 40)) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[#4A453E] mb-1">
                <span>Support Stability</span>
                <span className="font-semibold">{healthScoreBreakdown?.supportScore.score || 30}/{healthScoreBreakdown?.supportScore.max || 30}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#ECE0D6]">
                <div
                  className="h-1.5 rounded-full bg-blue-500"
                  style={{ width: `${((healthScoreBreakdown?.supportScore.score || 30) / (healthScoreBreakdown?.supportScore.max || 30)) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[#4A453E] mb-1">
                <span>Commercial Vitality</span>
                <span className="font-semibold">{healthScoreBreakdown?.commercialScore.score || 30}/{healthScoreBreakdown?.commercialScore.max || 30}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#ECE0D6]">
                <div
                  className="h-1.5 rounded-full bg-[#f97316]"
                  style={{ width: `${((healthScoreBreakdown?.commercialScore.score || 30) / (healthScoreBreakdown?.commercialScore.max || 30)) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Total Invoiced & Paid */}
        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#7C756D] text-xs font-semibold uppercase tracking-wider">
            <span>Invoiced / Collections</span>
            <CreditCard className="h-4 w-4 text-[#f97316]" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#1A1A1A]">
              ${kpis.totalPaid.toLocaleString()}
            </span>
            <span className="text-xs text-[#7C756D] ml-2">collected</span>
          </div>
          <div className="mt-2 text-xs text-[#7C756D] flex justify-between">
            <span>Total Invoiced: ${kpis.totalInvoiced.toLocaleString()}</span>
            <span className={kpis.outstandingReceivables > 0 ? 'text-amber-600 font-semibold' : 'text-emerald-600'}>
              Due: ${kpis.outstandingReceivables.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Won Deals & Pipeline */}
        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#7C756D] text-xs font-semibold uppercase tracking-wider">
            <span>Won Revenue / Pipeline</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-emerald-600">
              ${kpis.totalWonRevenue.toLocaleString()}
            </span>
            <span className="text-xs text-[#7C756D] ml-2">won</span>
          </div>
          <div className="mt-2 text-xs text-[#7C756D]">
            Active Pipeline: <span className="font-semibold text-[#1A1A1A]">${kpis.totalPipelineValue.toLocaleString()}</span> across {deals.length} deals
          </div>
        </div>

        {/* Support & Billable Expenses */}
        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-[#7C756D] text-xs font-semibold uppercase tracking-wider">
            <span>Support & Expenses</span>
            <LifeBuoy className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#1A1A1A]">{tickets.length}</span>
            <span className="text-xs text-[#7C756D]">tickets ({kpis.openTicketsCount || 0} open)</span>
          </div>
          <div className="mt-2 text-xs text-[#7C756D]">
            Billable Expenses: <span className="font-semibold text-[#1A1A1A]">${kpis.totalBillableExpenses.toLocaleString()}</span> ({billableExpenses.items.length} items)
          </div>
        </div>
      </div>

      {/* ── Hierarchy Card (Parent Company & Subsidiaries) ── */}
      {(hierarchy?.parentCompany || (hierarchy?.subsidiaries && hierarchy.subsidiaries.length > 0)) && (
        <div className="rounded-2xl border border-[#ECE0D6] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C756D] mb-3">
            <Layers className="h-4 w-4 text-[#f97316]" /> Corporate Account Hierarchy
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {hierarchy.parentCompany && (
              <div className="flex items-center gap-2 rounded-xl bg-[#F3ECE4] px-3 py-1.5 font-medium text-[#1A1A1A]">
                <Building2 className="h-3.5 w-3.5 text-[#7C756D]" />
                <span>Parent:</span>
                <Link to={`/dashboard/crm/companies/${hierarchy.parentCompany._id}/360`} className="font-semibold hover:underline">
                  {hierarchy.parentCompany.name}
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-[#7C756D]" />
              </div>
            )}
            <div className="rounded-xl border border-[#f97316] bg-orange-50/50 px-3 py-1.5 font-semibold text-[#f97316]">
              {company.name} (Current Account)
            </div>
            {hierarchy.subsidiaries && hierarchy.subsidiaries.map((sub) => (
              <Link
                key={sub._id}
                to={`/dashboard/crm/companies/${sub._id}/360`}
                className="flex items-center gap-1.5 rounded-xl border border-[#ECE0D6] bg-white px-3 py-1.5 text-[#4A453E] hover:bg-[#F3ECE4] transition-colors"
              >
                <span>Subsidiary:</span>
                <span className="font-semibold text-[#1A1A1A]">{sub.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Interactive Hub Navigation Tabs ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#ECE0D6] pb-2">
        {[
          { key: 'overview', label: 'Overview & Contacts', count: contacts.length, icon: Users },
          { key: 'deals', label: 'Deals Pipeline', count: deals.length, icon: TrendingUp },
          { key: 'quotes', label: 'Quotes & Orders', count: quotes.length + orders.length, icon: FileText },
          { key: 'invoices', label: 'Invoices & Collections', count: invoices.length, icon: CreditCard },
          { key: 'contracts', label: 'Contracts', count: contracts.length, icon: FileCheck2 },
          { key: 'tickets', label: 'Support Tickets', count: tickets.length, icon: LifeBuoy },
          { key: 'expenses', label: 'Tagged Expenses', count: billableExpenses.items.length, icon: Receipt },
          { key: 'activities', label: 'Timeline & History', count: activities.length, icon: ActivityIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                isActive
                  ? 'bg-[#1A1A1A] text-white shadow-sm'
                  : 'bg-white text-[#7C756D] border border-[#ECE0D6] hover:bg-[#F3ECE4] hover:text-[#1A1A1A]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              <span className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${isActive ? 'bg-white/20 text-white' : 'bg-[#F3ECE4] text-[#4A453E]'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Active Tab Contents ── */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white p-6 shadow-sm min-h-[360px]">
        {/* Overview & Contacts */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* AI Account 360 Executive Intelligence */}
            {ai360 && (
              <AiSuggestionBadge
                title={`Account 360 Intelligence — Health: ${ai360.accountHealthScore}/100 (${ai360.relationshipTier.toUpperCase()})`}
                whyExplanation={ai360.whyExplanation}
                isRulesFallback={ai360.isRulesFallback}
                onAccept={() => {
                  if (ai360.insightId) {
                    feedbackMutation.mutate({
                      id: ai360.insightId,
                      feedback: { action: 'accepted' },
                    });
                  }
                }}
                onDismiss={() => {
                  if (ai360.insightId) {
                    feedbackMutation.mutate({
                      id: ai360.insightId,
                      feedback: { action: 'dismissed' },
                    });
                  }
                }}
                acceptLabel="Adopt Strategy"
              >
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-3 text-xs">
                  <div>
                    <h4 className="font-bold text-slate-900">Executive Summary:</h4>
                    <p className="text-slate-700 mt-1 leading-relaxed font-medium">{ai360.executiveSummary}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {/* Expansion Opportunities */}
                    {ai360.expansionOpportunities && ai360.expansionOpportunities.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-emerald-200/80 shadow-2xs space-y-1.5">
                        <span className="font-bold text-emerald-800 text-[11px] block uppercase tracking-wider">Expansion Opportunities:</span>
                        <ul className="space-y-1">
                          {ai360.expansionOpportunities.map((op, i) => (
                            <li key={i} className="text-[11px] text-emerald-700 flex items-start gap-1.5 font-medium">
                              <span className="text-emerald-500 font-bold leading-none mt-0.5">•</span>
                              <span className="leading-tight">{op}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Risk Factors */}
                    {ai360.riskFactors && ai360.riskFactors.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-rose-200/80 shadow-2xs space-y-1.5">
                        <span className="font-bold text-rose-800 text-[11px] block uppercase tracking-wider">Risk Factors:</span>
                        <ul className="space-y-1">
                          {ai360.riskFactors.map((rf, i) => (
                            <li key={i} className="text-[11px] text-rose-700 flex items-start gap-1.5 font-medium">
                              <span className="text-rose-500 font-bold leading-none mt-0.5">•</span>
                              <span className="leading-tight">{rf}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Recommended Next Step */}
                  <div className="p-3 rounded-xl bg-orange-50/80 border border-orange-200/80 text-xs text-orange-950">
                    <span className="font-bold text-orange-800">Recommended Next Step: </span>
                    <span className="font-medium text-slate-800">{ai360.recommendedNextStep}</span>
                  </div>
                </div>
              </AiSuggestionBadge>
            )}

            <div>
              <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">Key Stakeholders & Contacts</h3>
              {contacts.length === 0 ? (
                <p className="text-xs text-[#7C756D]">No contacts linked to this account yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {contacts.map((c) => (
                    <div key={c._id} className="rounded-xl border border-[#ECE0D6] bg-[#FBF8F4] p-3.5 text-xs">
                      <div className="font-semibold text-[#1A1A1A]">{c.fullName}</div>
                      <div className="text-[11px] text-[#7C756D]">{c.jobTitle || 'Executive'}</div>
                      <div className="mt-2.5 space-y-1 text-[#4A453E]">
                        {c.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3 w-3 text-[#7C756D]" />
                            <a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a>
                          </div>
                        )}
                        {c.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3 w-3 text-[#7C756D]" />
                            <a href={`tel:${c.phone}`} className="hover:underline">{c.phone}</a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#ECE0D6] pt-5">
              <h3 className="text-sm font-semibold text-[#1A1A1A] mb-2">Company Details</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[#7C756D]">Industry:</span>
                  <p className="font-medium text-[#1A1A1A] mt-0.5">{company.industry || 'Not specified'}</p>
                </div>
                <div>
                  <span className="text-[#7C756D]">Annual Revenue:</span>
                  <p className="font-medium text-[#1A1A1A] mt-0.5">${(company.annualRevenue || 0).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-[#7C756D]">Employees:</span>
                  <p className="font-medium text-[#1A1A1A] mt-0.5">{company.employeesCount || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-[#7C756D]">Address:</span>
                  <p className="font-medium text-[#1A1A1A] mt-0.5">{company.address || 'Not specified'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Deals Pipeline */}
        {activeTab === 'deals' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1A1A1A]">Deals Pipeline ({deals.length})</h3>
            {deals.length === 0 ? (
              <p className="text-xs text-[#7C756D]">No deals recorded for this account.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#ECE0D6] text-[#7C756D] font-semibold">
                    <tr>
                      <th className="pb-2">Deal Name</th>
                      <th className="pb-2">Amount</th>
                      <th className="pb-2">Stage</th>
                      <th className="pb-2">Probability</th>
                      <th className="pb-2">Expected Close</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE0D6]/60">
                    {deals.map((d) => (
                      <tr key={d._id} className="hover:bg-[#FBF8F4]/50">
                        <td className="py-2.5 font-medium text-[#1A1A1A]">{d.dealName}</td>
                        <td className="py-2.5 font-bold">${d.amount.toLocaleString()}</td>
                        <td className="py-2.5">
                          <span className="rounded-full bg-[#F3ECE4] px-2 py-0.5 font-medium text-[#4A453E] uppercase text-[10px]">
                            {d.stage}
                          </span>
                        </td>
                        <td className="py-2.5">{d.probability}%</td>
                        <td className="py-2.5 text-[#7C756D]">
                          {d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Invoices & Collections */}
        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1A1A1A]">Invoices & Billing History ({invoices.length})</h3>
            {invoices.length === 0 ? (
              <p className="text-xs text-[#7C756D]">No invoices generated for this account.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#ECE0D6] text-[#7C756D] font-semibold">
                    <tr>
                      <th className="pb-2">Invoice #</th>
                      <th className="pb-2">Total Amount</th>
                      <th className="pb-2">Paid Amount</th>
                      <th className="pb-2">Remaining</th>
                      <th className="pb-2">Status</th>
                      <th className="pb-2">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE0D6]/60">
                    {invoices.map((inv) => (
                      <tr key={inv._id} className="hover:bg-[#FBF8F4]/50">
                        <td className="py-2.5 font-semibold text-[#1A1A1A]">{inv.invoiceNumber}</td>
                        <td className="py-2.5 font-bold">${inv.grandTotal.toLocaleString()}</td>
                        <td className="py-2.5 text-emerald-600 font-medium">${inv.paidAmount.toLocaleString()}</td>
                        <td className="py-2.5 text-amber-600 font-medium">${inv.remainingAmount.toLocaleString()}</td>
                        <td className="py-2.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : inv.status === 'overdue' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-[#7C756D]">{new Date(inv.dueDate).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Support Tickets with SLA Countdown Timers */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1A1A1A]">Customer Support Tickets ({tickets.length})</h3>
              <Link
                to="/dashboard/crm/tickets"
                className="text-xs font-medium text-[#f97316] hover:underline flex items-center gap-1"
              >
                Go to Ticket Desk <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#7C756D]">No support tickets filed for this account.</p>
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => {
                  const isBreached = t.slaBreached || (t.status !== 'resolved' && t.status !== 'closed' && new Date() > new Date(t.slaDueAt));
                  const hoursLeft = Math.round((new Date(t.slaDueAt).getTime() - Date.now()) / (1000 * 60 * 60));

                  return (
                    <div key={t._id} className="rounded-xl border border-[#ECE0D6] bg-[#FBF8F4] p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#1A1A1A]">{t.ticketNumber}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            t.priority === 'urgent' ? 'bg-red-100 text-red-700' : t.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {t.priority}
                          </span>
                          <span className="rounded-full bg-[#ECE0D6] px-2 py-0.5 text-[10px] font-medium text-[#4A453E] uppercase">
                            {t.status.replace('_', ' ')}
                          </span>
                        </div>
                        <h4 className="font-medium text-[#1A1A1A] mt-1">{t.title}</h4>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-[11px] text-[#7C756D]">Resolution SLA</div>
                          {t.status === 'resolved' || t.status === 'closed' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                              <CheckCircle2 className="h-3 w-3" /> Resolved
                            </span>
                          ) : isBreached ? (
                            <span className="inline-flex items-center gap-1 text-red-600 font-bold text-[11px] animate-pulse">
                              <AlertTriangle className="h-3 w-3" /> SLA Breached
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                              <Clock className="h-3 w-3" /> {hoursLeft}h remaining
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tagged Billable Expenses */}
        {activeTab === 'expenses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1A1A1A]">Tagged Billable Expenses ({billableExpenses.items.length})</h3>
              <span className="text-xs font-bold text-[#f97316]">Total: ${billableExpenses.totalAmount.toLocaleString()}</span>
            </div>
            {billableExpenses.items.length === 0 ? (
              <p className="text-xs text-[#7C756D]">No expenses tagged to this account from the Expenses module.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#ECE0D6] text-[#7C756D] font-semibold">
                    <tr>
                      <th className="pb-2">Claim #</th>
                      <th className="pb-2">Merchant</th>
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Description</th>
                      <th className="pb-2">Amount</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE0D6]/60">
                    {billableExpenses.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#FBF8F4]/50">
                        <td className="py-2.5 font-medium text-[#1A1A1A]">{item.claimNumber}</td>
                        <td className="py-2.5 font-semibold text-[#4A453E]">{item.merchant}</td>
                        <td className="py-2.5 text-[#7C756D]">{new Date(item.expenseDate).toLocaleDateString()}</td>
                        <td className="py-2.5 max-w-xs truncate text-[#7C756D]">{item.description}</td>
                        <td className="py-2.5 font-bold text-[#1A1A1A]">${item.amount.toLocaleString()}</td>
                        <td className="py-2.5">
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 uppercase">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Contracts */}
        {activeTab === 'contracts' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1A1A1A]">Contracts & Agreements ({contracts.length})</h3>
            {contracts.length === 0 ? (
              <p className="text-xs text-[#7C756D]">No contracts recorded for this account.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {contracts.map((c) => (
                  <div key={c._id} className="rounded-xl border border-[#ECE0D6] bg-[#FBF8F4] p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1A1A1A]">{c.contractNumber}</span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 uppercase">
                        {c.status}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[#1A1A1A]">${c.value.toLocaleString()}</div>
                    <div className="text-[#7C756D] flex justify-between text-[11px]">
                      <span>Renewal Date:</span>
                      <span className="font-medium text-[#1A1A1A]">{new Date(c.renewalDate).toLocaleDateString()}</span>
                    </div>
                    {c.autoRenew && (
                      <span className="inline-block rounded bg-[#ECE0D6]/60 px-2 py-0.5 text-[10px] font-medium text-[#4A453E]">
                        Auto-Renew Enabled ({c.noticePeriodDays}d Notice)
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quotes & Orders */}
        {activeTab === 'quotes' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1A1A1A]">Proposals, Quotes & Sales Orders</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#7C756D] mb-2">Quotes ({quotes.length})</h4>
                <div className="space-y-2">
                  {quotes.map((q) => (
                    <div key={q._id} className="rounded-xl border border-[#ECE0D6] p-3 text-xs flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-[#1A1A1A]">{q.quoteNumber} (v{q.version})</div>
                        <div className="text-[11px] text-[#7C756D]">{q.title}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#1A1A1A]">${q.grandTotal.toLocaleString()}</div>
                        <span className="rounded-full bg-[#F3ECE4] px-1.5 py-0.2 text-[9px] font-semibold uppercase">{q.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#7C756D] mb-2">Sales Orders ({orders.length})</h4>
                <div className="space-y-2">
                  {orders.map((o) => (
                    <div key={o._id} className="rounded-xl border border-[#ECE0D6] p-3 text-xs flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-[#1A1A1A]">{o.orderNumber}</div>
                        <div className="text-[11px] text-[#7C756D]">{o.stockReserved ? '✓ Stock Reserved' : 'Unreserved'}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#1A1A1A]">${o.grandTotal.toLocaleString()}</div>
                        <span className="rounded-full bg-[#F3ECE4] px-1.5 py-0.2 text-[9px] font-semibold uppercase">{o.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Timeline & Activities */}
        {activeTab === 'activities' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1A1A1A]">Timeline Activities ({activities.length})</h3>
            {activities.length === 0 ? (
              <p className="text-xs text-[#7C756D]">No logged activities for this account.</p>
            ) : (
              <div className="space-y-3">
                {activities.map((a) => (
                  <div key={a._id} className="rounded-xl border border-[#ECE0D6] bg-[#FBF8F4] p-3.5 text-xs">
                    <div className="flex items-center justify-between text-[#7C756D] mb-1">
                      <span className="font-semibold uppercase text-[10px] text-[#f97316]">{a.type}</span>
                      <span>{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-[#1A1A1A] whitespace-pre-wrap">{a.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
