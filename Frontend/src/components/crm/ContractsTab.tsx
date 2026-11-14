import ThemedSelect from '../ui/ThemedSelect';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileCheck,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Search,
  Plus,
  RefreshCw,
  Building2,
  Handshake,
  DollarSign,
  X,
  Check,
} from 'lucide-react';
import { useContracts, useCreateContract, useUpdateContract, useCompanies, useDeals } from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { Drawer } from './Drawer';
import { InfoTile } from './InfoTile';
import type { Contract } from '../../types/crm';

export const ContractsTab: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canCreate = can('create');
  const canEdit = can('edit');

  const [search, setSearch] = useState('');
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form State
  const [dealId, setDealId] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [value, setValue] = useState(25000);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [renewalDate, setRenewalDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [noticePeriodDays, setNoticePeriodDays] = useState(30);
  const [autoRenew, setAutoRenew] = useState(true);
  const [terms, setTerms] = useState('Annual enterprise SaaS agreement with standard SLA.');

  const { data: contracts, isLoading, isError } = useContracts();
  const { data: companies } = useCompanies();
  const { data: deals } = useDeals();

  const createMutation = useCreateContract();
  const updateMutation = useUpdateContract();

  const selectedContract = (contracts || []).find((c) => c._id === selectedContractId) || null;

  const filteredContracts = (contracts || []).filter((c) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      c.contractNumber.toLowerCase().includes(s) ||
      c.companyId?.name?.toLowerCase().includes(s) ||
      c.dealId?.dealName?.toLowerCase().includes(s)
    );
  });

  const handleToggleAutoRenew = (contract: Contract) => {
    updateMutation.mutate({
      id: contract._id,
      patch: { autoRenew: !contract.autoRenew },
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    createMutation.mutate(
      {
        dealId: dealId ? ({ _id: dealId } as any) : null,
        companyId: { _id: companyId } as any,
        value: Number(value),
        startDate,
        endDate,
        renewalDate,
        noticePeriodDays: Number(noticePeriodDays),
        autoRenew,
        terms,
      },
      {
        onSuccess: () => {
          setShowCreateModal(false);
        },
      }
    );
  };

  const getRenewalBadge = (renewalDateStr: string) => {
    const today = new Date();
    const renDate = new Date(renewalDateStr);
    const diffDays = Math.ceil((renDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          Expired ({Math.abs(diffDays)}d ago)
        </span>
      );
    }
    if (diffDays <= 30) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          Renewal Due ({diffDays}d)
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        Active ({diffDays}d left)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contract #, account..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] placeholder-[#6B6B6B]/60 focus:outline-none focus:border-[#f97316]"
          />
        </div>

        <div className="flex items-center gap-2">
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Contract</span>
            </button>
          )}
        </div>
      </div>

      {/* Contracts Table */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                <th className="px-5 py-3 font-semibold">Contract #</th>
                <th className="px-5 py-3 font-semibold">Account / Deal</th>
                <th className="px-5 py-3 font-semibold">Renewal Date</th>
                <th className="px-5 py-3 font-semibold">Notice Period</th>
                <th className="px-5 py-3 font-semibold text-center">Auto-Renew</th>
                <th className="px-5 py-3 font-semibold text-center">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Annual Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE4]">
              {isLoading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-5 py-4">
                      <div className="h-6 rounded bg-[#fff7ed] animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-rose-600">
                    Failed to load contracts.
                  </td>
                </tr>
              ) : filteredContracts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <FileCheck className="w-10 h-10 text-[#E8DCCE] mx-auto mb-2" />
                    <p className="text-sm font-medium text-[#1A1A1A]">No Contracts registered</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      Register service agreements and recurring contracts to track renewals.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredContracts.map((c) => (
                  <tr
                    key={c._id}
                    onClick={() => setSelectedContractId(c._id)}
                    className="hover:bg-[#FBF8F4] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#f97316]">
                      {c.contractNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#1A1A1A]">{c.companyId?.name || '—'}</p>
                      <p className="text-xs text-[#6B6B6B]">{c.dealId?.dealName || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="space-y-1">
                        <span className="font-mono text-xs text-[#1A1A1A] block">
                          {new Date(c.renewalDate).toLocaleDateString()}
                        </span>
                        {getRenewalBadge(c.renewalDate)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#6B6B6B] font-mono">
                      {c.noticePeriodDays} days
                    </td>
                    <td className="px-5 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleToggleAutoRenew(c)}
                        disabled={!canEdit}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                          c.autoRenew
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.autoRenew ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-[#1A1A1A]">
                      ${c.value.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contract Detail Drawer */}
      <Drawer
        open={!!selectedContract}
        onClose={() => setSelectedContractId(null)}
        title={selectedContract?.contractNumber || 'Contract Details'}
        subtitle={selectedContract?.companyId?.name}
        width="md"
      >
        {selectedContract && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FBF8F4] border border-[#ECE0D6]">
              <div>
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Status</p>
                <p className="text-sm font-bold text-emerald-700 capitalize mt-0.5">{selectedContract.status}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Value</p>
                <p className="text-xl font-bold font-mono text-[#f97316]">
                  ${selectedContract.value.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <InfoTile icon={<Calendar className="w-3.5 h-3.5" />} label="Start Date" value={new Date(selectedContract.startDate).toLocaleDateString()} />
              <InfoTile icon={<Calendar className="w-3.5 h-3.5" />} label="End Date" value={new Date(selectedContract.endDate).toLocaleDateString()} />
              <InfoTile icon={<Clock className="w-3.5 h-3.5" />} label="Renewal Date" value={new Date(selectedContract.renewalDate).toLocaleDateString()} />
              <InfoTile icon={<AlertTriangle className="w-3.5 h-3.5" />} label="Notice Period" value={`${selectedContract.noticePeriodDays} days`} />
            </div>

            {selectedContract.terms && (
              <div className="p-3.5 rounded-xl border border-[#ECE0D6] bg-white space-y-1">
                <span className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Terms & SLA</span>
                <p className="text-xs text-[#1A1A1A] leading-relaxed">{selectedContract.terms}</p>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Create Contract Modal */}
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
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]">
                <h3 className="text-base font-bold text-[#1A1A1A]">Create Client Contract</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Company *</label>
                    <ThemedSelect
                      required
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                    >
                      <option value="">Select Company</option>
                      {(companies || []).map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </ThemedSelect>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Linked Deal</label>
                    <ThemedSelect
                      value={dealId}
                      onChange={(e) => setDealId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                    >
                      <option value="">None</option>
                      {(deals || []).map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.dealName}
                        </option>
                      ))}
                    </ThemedSelect>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Contract Value ($) *</label>
                  <input
                    type="number"
                    required
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A1A] mb-1">Start Date</label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A1A] mb-1">End Date</label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A1A] mb-1">Renewal Date</label>
                    <input
                      type="date"
                      required
                      value={renewalDate}
                      onChange={(e) => setRenewalDate(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Notice Period (Days)</label>
                    <input
                      type="number"
                      value={noticePeriodDays}
                      onChange={(e) => setNoticePeriodDays(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-4">
                    <input
                      type="checkbox"
                      id="autoRenew"
                      checked={autoRenew}
                      onChange={(e) => setAutoRenew(e.target.checked)}
                      className="w-4 h-4 text-[#f97316] rounded border-[#ECE0D6]"
                    />
                    <label htmlFor="autoRenew" className="text-xs font-semibold text-[#1A1A1A]">
                      Auto-renew at expiry
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Commercial Terms</label>
                  <textarea
                    rows={2}
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                  />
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
                    {createMutation.isPending ? 'Creating...' : 'Register Contract'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
