import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  BookOpen,
  Percent,
  Plus,
  Search,
  DollarSign,
  Tag,
  CheckCircle2,
  Trash2,
  X,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  useProducts,
  useCreateProduct,
  useDeleteProduct,
  usePriceBooks,
  useCreatePriceBook,
  useDeletePriceBook,
  useTaxCodes,
} from '../../hooks/useCrm';
import { useModuleAccess } from '../../hooks/useModuleAccess';
import type { Product, PriceBook, TaxCode } from '../../types/crm';

export const ProductsPricingTab: React.FC = () => {
  const { can } = useModuleAccess('crm');
  const canManage = can('manage_settings');

  const [subTab, setSubTab] = useState<'products' | 'pricebooks' | 'taxes'>('products');
  const [search, setSearch] = useState('');

  // Modals
  const [showProductModal, setShowProductModal] = useState(false);
  const [showPriceBookModal, setShowPriceBookModal] = useState(false);

  // Product Form
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState(100);
  const [costPrice, setCostPrice] = useState(60);
  const [currency, setCurrency] = useState('USD');
  const [taxPercent, setTaxPercent] = useState(10);
  const [description, setDescription] = useState('');

  // PriceBook Form
  const [pbName, setPbName] = useState('');
  const [isStandard, setIsStandard] = useState(false);

  const { data: products, isLoading: prodLoading } = useProducts();
  const { data: priceBooks, isLoading: pbLoading } = usePriceBooks();
  const { data: taxCodes, isLoading: taxLoading } = useTaxCodes();

  const createProductMutation = useCreateProduct();
  const deleteProductMutation = useDeleteProduct();
  const createPriceBookMutation = useCreatePriceBook();
  const deletePriceBookMutation = useDeletePriceBook();

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;

    createProductMutation.mutate(
      {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        unitPrice: Number(unitPrice),
        costPrice: Number(costPrice),
        currency,
        taxRatePercent: Number(taxPercent),
        description,
      },
      {
        onSuccess: () => {
          setShowProductModal(false);
          setSku('');
          setName('');
          setDescription('');
        },
      }
    );
  };

  const handleCreatePriceBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pbName.trim()) return;

    createPriceBookMutation.mutate(
      {
        name: pbName.trim(),
        isStandard,
        currency: 'USD',
        entries: [],
      },
      {
        onSuccess: () => {
          setShowPriceBookModal(false);
          setPbName('');
          setIsStandard(false);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Subtab Navigation */}
      <div className="flex items-center gap-2 border-b border-[#ECE0D6] pb-3">
        <button
          type="button"
          onClick={() => setSubTab('products')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            subTab === 'products'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Product Catalog ({products?.length ?? 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('pricebooks')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            subTab === 'pricebooks'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Price Books ({priceBooks?.length ?? 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('taxes')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            subTab === 'taxes'
              ? 'bg-[#f97316] text-white shadow-xs'
              : 'text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-[#fff7ed]'
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>Tax Configuration ({taxCodes?.length ?? 0})</span>
        </button>
      </div>

      {/* ── SubTab 1: Product Catalog ── */}
      {subTab === 'products' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B6B6B]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products by SKU or name..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#ECE0D6] bg-white text-[#1A1A1A] focus:outline-none focus:border-[#f97316]"
              />
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowProductModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-[#ECE0D6] bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECE0D6] bg-[#FBF8F4] text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                    <th className="px-5 py-3 font-semibold">SKU</th>
                    <th className="px-5 py-3 font-semibold">Product Name</th>
                    <th className="px-5 py-3 font-semibold text-right">Unit Price</th>
                    <th className="px-5 py-3 font-semibold text-right">Cost Price</th>
                    <th className="px-5 py-3 font-semibold text-center">Tax %</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE4]">
                  {prodLoading ? (
                    [...Array(3)].map((_, i) => (
                      <tr key={i}>
                        <td colSpan={6} className="px-5 py-4">
                          <div className="h-6 rounded bg-[#fff7ed] animate-pulse" />
                        </td>
                      </tr>
                    ))
                  ) : (products || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-xs text-[#6B6B6B]">
                        No catalog products created yet.
                      </td>
                    </tr>
                  ) : (
                    (products || []).map((p) => (
                      <tr key={p._id} className="hover:bg-[#FBF8F4]">
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#f97316]">{p.sku}</td>
                        <td className="px-5 py-3.5 font-medium text-[#1A1A1A]">{p.name}</td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold text-[#1A1A1A]">
                          ${p.unitPrice.toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-[#6B6B6B]">
                          ${p.costPrice.toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-center font-mono text-xs">{p.taxRatePercent || 0}%</td>
                        <td className="px-5 py-3.5 text-right">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => deleteProductMutation.mutate(p._id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete Product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── SubTab 2: Price Books ── */}
      {subTab === 'pricebooks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
            <span className="text-xs text-[#6B6B6B]">Configure standard and tier-discounted price books</span>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowPriceBookModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Price Book</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(priceBooks || []).map((pb) => (
              <div
                key={pb._id}
                className="p-4 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#f97316]" />
                    <h4 className="text-sm font-bold text-[#1A1A1A]">{pb.name}</h4>
                  </div>
                  {pb.isStandard && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      Standard Default
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B6B6B]">
                  Currency: <span className="font-mono font-semibold">{pb.currency}</span> · {pb.entries.length} customized pricing tier{pb.entries.length === 1 ? '' : 's'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── SubTab 3: Taxes ── */}
      {subTab === 'taxes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(taxCodes || []).map((tc) => (
              <div key={tc._id} className="p-4 rounded-2xl bg-white border border-[#ECE0D6] shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-sm text-[#f97316]">{tc.code}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                    {tc.ratePercent}%
                  </span>
                </div>
                <h5 className="text-xs font-semibold text-[#1A1A1A] mt-2">{tc.name}</h5>
                <p className="text-[11px] text-[#6B6B6B] mt-0.5">{tc.active ? 'Active rate' : 'Inactive'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      <AnimatePresence>
        {showProductModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setShowProductModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]">
                <h3 className="text-base font-bold text-[#1A1A1A]">Add Catalog Product</h3>
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateProduct} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">SKU *</label>
                    <input
                      type="text"
                      required
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="e.g. PRD-CLOUD-01"
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Cloud Compute Tier"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A1A] mb-1">Unit Price ($)</label>
                    <input
                      type="number"
                      required
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A1A] mb-1">Cost Price ($)</label>
                    <input
                      type="number"
                      value={costPrice}
                      onChange={(e) => setCostPrice(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1A1A1A] mb-1">Tax %</label>
                    <input
                      type="number"
                      value={taxPercent}
                      onChange={(e) => setTaxPercent(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono rounded-xl border border-[#ECE0D6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short product or service summary"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setShowProductModal(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createProductMutation.isPending}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white"
                  >
                    {createProductMutation.isPending ? 'Saving...' : 'Add to Catalog'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add PriceBook Modal */}
      <AnimatePresence>
        {showPriceBookModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setShowPriceBookModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-[#ECE0D6] p-6 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#ECE0D6]">
                <h3 className="text-base font-bold text-[#1A1A1A]">Create Price Book</h3>
                <button
                  type="button"
                  onClick={() => setShowPriceBookModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreatePriceBook} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A1A] mb-1">Book Name *</label>
                  <input
                    type="text"
                    required
                    value={pbName}
                    onChange={(e) => setPbName(e.target.value)}
                    placeholder="e.g. Enterprise Tier 2026"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#ECE0D6]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isStd"
                    checked={isStandard}
                    onChange={(e) => setIsStandard(e.target.checked)}
                    className="w-4 h-4 text-[#f97316] rounded border-[#ECE0D6]"
                  />
                  <label htmlFor="isStd" className="text-xs font-semibold text-[#1A1A1A]">
                    Set as Standard Organization Book
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ECE0D6]">
                  <button
                    type="button"
                    onClick={() => setShowPriceBookModal(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[#ECE0D6]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createPriceBookMutation.isPending}
                    className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#f97316] hover:bg-[#ea580c] text-white"
                  >
                    {createPriceBookMutation.isPending ? 'Saving...' : 'Create Book'}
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
