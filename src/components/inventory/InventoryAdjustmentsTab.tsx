import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { InventoryAdjustment } from '../../types';
import {
  SlidersHorizontal,
  Plus,
  AlertTriangle,
  FileSpreadsheet,
  TrendingDown,
  TrendingUp,
  RotateCcw,
  Building2,
  Calendar,
  X,
  Filter,
  ShieldAlert,
} from 'lucide-react';

export const InventoryAdjustmentsTab: React.FC = () => {
  const {
    inventoryAdjustments,
    recordStockAdjustment,
    products,
    activeBranchId,
    currentCashier,
  } = useStore();

  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [reasonFilter, setReasonFilter] = useState('All');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('All');

  // Adjustment Form
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [branchId, setBranchId] = useState(activeBranchId);
  const [deltaQty, setDeltaQty] = useState<number>(-2);
  const [reason, setReason] = useState<InventoryAdjustment['reason']>('Theft / Shrinkage');
  const [notes, setNotes] = useState('');

  const selectedProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const currentBranchStock = selectedProduct?.stockByBranch[branchId] || 0;
  const newProjectedStock = Math.max(0, currentBranchStock + deltaQty);
  const unitCost = selectedProduct?.costPrice || 0;
  const totalVarianceValue = deltaQty * unitCost;

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || deltaQty === 0) return;

    recordStockAdjustment({
      productId: selectedProduct.id,
      sku: selectedProduct.sku,
      productName: selectedProduct.name,
      branchId,
      previousQty: currentBranchStock,
      newQty: newProjectedStock,
      deltaQty,
      unitCost,
      totalValueVariance: totalVarianceValue,
      reason,
      adjustedBy: currentCashier.name,
      notes,
    });

    setIsAdjustmentModalOpen(false);
    setDeltaQty(-1);
    setNotes('');
  };

  const filteredAdjustments = inventoryAdjustments.filter((adj) => {
    const matchesReason = reasonFilter === 'All' || adj.reason === reasonFilter;
    const matchesBranch = selectedBranchFilter === 'All' || adj.branchId === selectedBranchFilter;
    return matchesReason && matchesBranch;
  });

  // KPI Calculations
  const totalShrinkageValue = inventoryAdjustments
    .filter((a) => a.reason === 'Theft / Shrinkage' || a.reason === 'Expired Write-Off' || a.reason === 'Damaged in Warehouse')
    .reduce((sum, a) => sum + Math.abs(a.totalValueVariance), 0);

  const netVarianceValue = inventoryAdjustments.reduce((sum, a) => sum + a.totalValueVariance, 0);
  const totalAdjustedUnits = inventoryAdjustments.reduce((sum, a) => sum + Math.abs(a.deltaQty), 0);

  const getBranchName = (id: string) =>
    INITIAL_BRANCHES.find((b) => b.id === id)?.name.split(' - ')[0] || id;

  return (
    <div className="space-y-4">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Adjustments</div>
            <div className="text-xl font-extrabold text-slate-900">{inventoryAdjustments.length} Audits</div>
            <div className="text-[10px] text-slate-500">{totalAdjustedUnits} net units adjusted</div>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Total Loss & Shrinkage</div>
            <div className="text-xl font-extrabold text-rose-700">${totalShrinkageValue.toFixed(2)}</div>
            <div className="text-[10px] text-rose-500 font-medium">Theft, spoilage & damages</div>
          </div>
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Net Valuation Variance</div>
            <div className={`text-xl font-extrabold ${netVarianceValue < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {netVarianceValue < 0 ? '-' : '+'}${Math.abs(netVarianceValue).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">Auto-synced to General Ledger</div>
          </div>
          <div className="p-2.5 bg-slate-50 text-slate-600 rounded-xl">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Header & Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Reason:
          </span>
          {[
            'All',
            'Theft / Shrinkage',
            'Damaged in Warehouse',
            'Cycle Count Discrepancy',
            'Expired Write-Off',
          ].map((cat) => (
            <button
              key={cat}
              onClick={() => setReasonFilter(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                reasonFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          id="btn-log-stock-adjustment"
          onClick={() => setIsAdjustmentModalOpen(true)}
          className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Stock Adjustment</span>
        </button>
      </div>

      {/* Adjustments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Audit ID / Timestamp</th>
                <th className="py-3 px-4">Product & SKU</th>
                <th className="py-3 px-4">Branch Location</th>
                <th className="py-3 px-4 text-center">Stock Change</th>
                <th className="py-3 px-4 text-right">Value Variance</th>
                <th className="py-3 px-4">Reason & Notes</th>
                <th className="py-3 px-4 text-right">Auditor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAdjustments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No inventory adjustments recorded matching the current filter.
                  </td>
                </tr>
              ) : (
                filteredAdjustments.map((adj) => (
                  <tr key={adj.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-extrabold text-slate-900">{adj.adjustmentNumber}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(adj.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{adj.productName}</div>
                      <div className="text-[10px] font-mono text-indigo-600 font-semibold">{adj.sku}</div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-800">{getBranchName(adj.branchId)}</span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 font-mono">
                        <span className="text-slate-400">{adj.previousQty}</span>
                        <span className="text-slate-300">&rarr;</span>
                        <span className="font-bold text-slate-900">{adj.newQty}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            adj.deltaQty < 0
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {adj.deltaQty > 0 ? `+${adj.deltaQty}` : adj.deltaQty}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div
                        className={`font-bold ${
                          adj.totalValueVariance < 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {adj.totalValueVariance < 0 ? '-' : '+'}${Math.abs(adj.totalValueVariance).toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400">@ ${adj.unitCost.toFixed(2)}/unit</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{adj.reason}</div>
                      {adj.notes && <div className="text-[10px] text-slate-500 italic truncate max-w-xs">{adj.notes}</div>}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <span className="font-medium text-slate-700">{adj.adjustedBy}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjustment Modal */}
      {isAdjustmentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-extrabold text-sm">Log Inventory Stock Adjustment</h3>
                  <p className="text-[11px] text-slate-400">
                    Direct cycle count reconciliation, damaged goods or shrinkage write-off
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAdjustmentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="p-5 space-y-4">
              {/* Product Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Product</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} - {p.name} (Unit Cost: ${p.costPrice.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Branch */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Branch / Warehouse Location</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  {INITIAL_BRANCHES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} (Current: {selectedProduct?.stockByBranch[b.id] || 0} units)
                    </option>
                  ))}
                </select>
              </div>

              {/* Delta & Reason */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stock Change (Delta)
                  </label>
                  <input
                    type="number"
                    value={deltaQty}
                    onChange={(e) => setDeltaQty(parseInt(e.target.value) || 0)}
                    placeholder="-1, -5, +10"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-center"
                  />
                  <div className="text-[10px] text-slate-500 mt-1">
                    New Stock: <span className="font-bold text-slate-800">{newProjectedStock} units</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Adjustment Reason</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Theft / Shrinkage">Theft / Shrinkage</option>
                    <option value="Damaged in Warehouse">Damaged in Warehouse</option>
                    <option value="Cycle Count Discrepancy">Cycle Count Discrepancy</option>
                    <option value="Expired Write-Off">Expired Write-Off</option>
                    <option value="Supplier Shortage">Supplier Shortage</option>
                    <option value="Manual Reconciliation">Manual Reconciliation</option>
                  </select>
                </div>
              </div>

              {/* Financial Impact Box */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Financial Ledger Impact</div>
                  <div className="text-slate-600 font-medium">Automatic accounting journal entry</div>
                </div>
                <div className="text-right">
                  <div className={`font-extrabold text-sm ${totalVarianceValue < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {totalVarianceValue < 0 ? '-' : '+'}${Math.abs(totalVarianceValue).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-slate-400">@ ${unitCost.toFixed(2)} unit cost</div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Audit Notes / Explanation</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Broken carton discovered during shelf restock"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              {/* Submit */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjustmentModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Commit Audit Adjustment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
