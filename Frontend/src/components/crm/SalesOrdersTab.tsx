import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Receipt,
  Search,
  Plus,
  Building2,
  Calendar,
  X,
  Check,
  Ban,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  useSalesOrders,
  useConfirmSalesOrder,
  useCancelSalesOrder,
  useCreateInvoice,
} from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import { Drawer } from './Drawer';
import { InfoTile } from './InfoTile';
import type { SalesOrder } from '../../types/crm';

export const SalesOrdersTab: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canEdit = can('edit');

  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [invoiceModalOrderId, setInvoiceModalOrderId] = useState<string | null>(null);
  const [invoiceDueDate, setInvoiceDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  const { data: ordersData, isLoading, isError } = useSalesOrders();
  const orders: SalesOrder[] = ordersData?.orders || [];
  const confirmMutation = useConfirmSalesOrder();
  const cancelMutation = useCancelSalesOrder();
  const createInvoiceMutation = useCreateInvoice();

  const selectedOrder = orders.find((o: SalesOrder) => o._id === selectedOrderId) || null;

  const filteredOrders = orders.filter((o: SalesOrder) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(s) ||
      o.companyId?.name?.toLowerCase().includes(s) ||
      o.dealId?.dealName?.toLowerCase().includes(s)
    );
  });

  const handleConfirm = (orderId: string) => {
    confirmMutation.mutate(orderId);
  };

  const handleCancel = (orderId: string) => {
    if (window.confirm('Cancel this Sales Order? Any reserved inventory will be automatically released back to stock.')) {
      cancelMutation.mutate({ id: orderId, reason: 'Order cancelled by user' });
    }
  };

  const handleCreateInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceModalOrderId) return;
    createInvoiceMutation.mutate(
      { salesOrderId: invoiceModalOrderId, dueDate: invoiceDueDate },
      {
        onSuccess: () => {
          setInvoiceModalOrderId(null);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Inventory Reservation Info Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-blue-900">
              Automated Inventory Stock Reservation Engine
            </h3>
            <p className="text-xs text-blue-800/85 mt-1 leading-relaxed">
              When a quote is accepted, a Sales Order is created. Confirming an order creates real-time stock reservations in the <strong>Inventory Module</strong>. If the order is cancelled, reservations are automatically released.
            </p>
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order #, account or deal..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] placeholder-[#6B6B6B]/60 focus:outline-none focus:border-[#f97316]"
          />
        </div>
        <span className="text-xs text-[#6B6B6B]">
          {filteredOrders.length} order{filteredOrders.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                <th className="px-5 py-3 font-semibold">Order #</th>
                <th className="px-5 py-3 font-semibold">Account / Deal</th>
                <th className="px-5 py-3 font-semibold">Order Date</th>
                <th className="px-5 py-3 font-semibold">Inventory Status</th>
                <th className="px-5 py-3 font-semibold">Order Status</th>
                <th className="px-5 py-3 font-semibold text-right">Grand Total</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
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
                    Failed to load sales orders.
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <Package className="w-10 h-10 text-[#E8DCCE] mx-auto mb-2" />
                    <p className="text-sm font-medium text-[#1A1A1A]">No Sales Orders yet</p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      Orders are generated when quotes are accepted by clients.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((so) => (
                  <tr
                    key={so._id}
                    onClick={() => setSelectedOrderId(so._id)}
                    className="hover:bg-[#FBF8F4] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#f97316]">
                      {so.orderNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#1A1A1A]">{so.companyId?.name || '—'}</p>
                      <p className="text-xs text-[#6B6B6B]">{so.dealId?.dealName || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#6B6B6B] font-mono">
                      {new Date(so.orderDate).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          so.stockReserved
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        {so.stockReserved ? 'Stock Reserved' : 'Not Reserved'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          so.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : so.status === 'fulfilled'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : so.status === 'cancelled'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {so.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-[#1A1A1A]">
                      ${so.grandTotal.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {so.status === 'draft' && canEdit && (
                          <button
                            type="button"
                            onClick={() => handleConfirm(so._id)}
                            disabled={confirmMutation.isPending}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                            title="Confirm order & reserve stock"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </button>
                        )}

                        {so.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => setInvoiceModalOrderId(so._id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white transition-colors"
                            title="Issue Invoice"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Invoice</span>
                          </button>
                        )}

                        {['draft', 'confirmed'].includes(so.status) && canEdit && (
                          <button
                            type="button"
                            onClick={() => handleCancel(so._id)}
                            disabled={cancelMutation.isPending}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Cancel order & release stock"
                          >
                            <Ban className="w-3.5 h-3.5" />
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

      {/* Order Detail Drawer */}
      <Drawer
        open={!!selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder?.orderNumber || 'Sales Order'}
        subtitle={selectedOrder?.companyId?.name}
        width="lg"
      >
        {selectedOrder && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FBF8F4] border border-[#ECE0D6]">
              <div>
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Status</p>
                <p className="text-sm font-bold text-[#1A1A1A] capitalize mt-0.5">{selectedOrder.status}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase tracking-wider">Total Value</p>
                <p className="text-xl font-bold font-mono text-[#f97316]">
                  ${selectedOrder.grandTotal.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Inventory Reservation Card */}
            <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/50 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                Inventory Stock Status
              </div>
              <p className="text-xs text-blue-800">
                {selectedOrder.stockReserved
                  ? `Active inventory reservation logged (IDs: ${selectedOrder.reservationIds?.length ?? 0}). Stock is committed.`
                  : 'No active stock reservations. Confirm order to reserve items.'}
              </p>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider">Order Items</h4>
              <div className="border border-[#ECE0D6] rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-[#FBF8F4] border-b border-[#ECE0D6] text-[10px] uppercase text-[#6B6B6B]">
                    <tr>
                      <th className="p-2.5">Item</th>
                      <th className="p-2.5 text-center">Qty</th>
                      <th className="p-2.5 text-right">Price</th>
                      <th className="p-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EDE4]">
                    {selectedOrder.lineItems.map((li, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 font-medium text-[#1A1A1A]">{li.description}</td>
                        <td className="p-2.5 text-center font-mono">{li.quantity}</td>
                        <td className="p-2.5 text-right font-mono">${li.unitPrice.toLocaleString()}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-[#1A1A1A]">
                          ${li.lineTotal.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Invoice Modal */}
      <AnimatePresence>
        {invoiceModalOrderId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setInvoiceModalOrderId(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10"
            >
              <h3 className="text-base font-bold text-[#1A1A1A]">Issue Commercial Invoice</h3>
              <p className="text-xs text-[#6B6B6B] mt-1">
                Generates a formal billing invoice with partial payment tracking.
              </p>

              <form onSubmit={handleCreateInvoiceSubmit} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={invoiceDueDate}
                    onChange={(e) => setInvoiceDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setInvoiceModalOrderId(null)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createInvoiceMutation.isPending}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c]"
                  >
                    {createInvoiceMutation.isPending ? 'Generating...' : 'Create Invoice'}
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
