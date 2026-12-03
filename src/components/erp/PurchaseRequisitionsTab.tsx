import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { PurchaseRequisition, PurchaseRequisitionItem } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  FileCheck2,
  Plus,
  Zap,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  X,
  Send,
  Layers,
  Filter,
  DollarSign,
  Package,
} from 'lucide-react';

export const PurchaseRequisitionsTab: React.FC = () => {
  const {
    purchaseRequisitions,
    createPurchaseRequisition,
    approvePurchaseRequisition,
    convertRequisitionToPO,
    autoGenerateRequisitionsFromMinMax,
    suppliers,
    products,
    activeBranchId,
    currentCashier,
  } = useStore();

  const [filterStatus, setFilterStatus] = useState('All');
  const [isNewPRModalOpen, setIsNewPRModalOpen] = useState(false);
  const [selectedPRDetails, setSelectedPRDetails] = useState<PurchaseRequisition | null>(null);

  // New Requisition Form State
  const [branchId, setBranchId] = useState(activeBranchId);
  const [priority, setPriority] = useState<PurchaseRequisition['priority']>('High');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<PurchaseRequisitionItem[]>([
    {
      sku: products[0]?.sku || 'SKU-7721',
      name: products[0]?.name || 'Organic Whole Milk 1L',
      currentStock: products[0]?.stockByBranch[activeBranchId] || 15,
      minLevel: products[0]?.reorderLevel || 20,
      maxLevel: 100,
      suggestedQty: 50,
      requestedQty: 50,
      unitCost: products[0]?.costPrice || 2.4,
      estimatedTotal: 50 * (products[0]?.costPrice || 2.4),
      preferredSupplierId: suppliers[0]?.id,
      preferredSupplierName: suppliers[0]?.name,
    },
  ]);

  const handleAddItem = () => {
    const prod = products[0];
    if (!prod) return;
    const curStock = prod.stockByBranch[branchId] || 0;
    const reqQty = 30;
    setItems((prev) => [
      ...prev,
      {
        sku: prod.sku,
        name: prod.name,
        currentStock: curStock,
        minLevel: prod.reorderLevel || 20,
        maxLevel: 100,
        suggestedQty: reqQty,
        requestedQty: reqQty,
        unitCost: prod.costPrice,
        estimatedTotal: reqQty * prod.costPrice,
        preferredSupplierId: suppliers[0]?.id,
        preferredSupplierName: suppliers[0]?.name,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemSkuChange = (index: number, sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    const curStock = prod.stockByBranch[branchId] || 0;
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        return {
          ...item,
          sku: prod.sku,
          name: prod.name,
          currentStock: curStock,
          unitCost: prod.costPrice,
          estimatedTotal: item.requestedQty * prod.costPrice,
        };
      })
    );
  };

  const handleQtyChange = (index: number, qty: number) => {
    const safeQty = Math.max(1, qty);
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              requestedQty: safeQty,
              estimatedTotal: safeQty * item.unitCost,
            }
          : item
      )
    );
  };

  const totalEstimatedCost = items.reduce((sum, item) => sum + item.estimatedTotal, 0);

  const handleCreatePRSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    createPurchaseRequisition({
      branchId,
      items,
      totalEstimatedCost,
      priority,
      createdBy: currentCashier.name,
      notes,
    });

    setIsNewPRModalOpen(false);
    setNotes('');
  };

  const filteredPRs = purchaseRequisitions.filter((pr) => {
    if (filterStatus === 'All') return true;
    return pr.status === filterStatus;
  });

  const getBranchName = (id: string) =>
    INITIAL_BRANCHES.find((b) => b.id === id)?.name.split(' - ')[0] || id;

  const pendingApprovalCount = purchaseRequisitions.filter((pr) => pr.status === 'pending_approval').length;
  const approvedReadyCount = purchaseRequisitions.filter((pr) => pr.status === 'approved').length;

  return (
    <div className="space-y-4">
      {/* Top Banner with AI Generator */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Requisitions</div>
            <div className="text-xl font-extrabold text-slate-900">{purchaseRequisitions.length} PRs</div>
            <div className="text-[10px] text-slate-500">Internal restocking demand</div>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <FileCheck2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Pending Review</div>
            <div className="text-xl font-extrabold text-amber-700">{pendingApprovalCount} Requests</div>
            <div className="text-[10px] text-slate-500">Requires manager sign-off</div>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Approved & Ready for PO</div>
            <div className="text-xl font-extrabold text-emerald-700">{approvedReadyCount} Ready</div>
            <div className="text-[10px] text-slate-500">1-click conversion to PO</div>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Status:
          </span>
          {['All', 'pending_approval', 'approved', 'converted_to_po', 'rejected'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                filterStatus === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => autoGenerateRequisitionsFromMinMax()}
            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors"
          >
            <Zap className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600" />
            <span>AI Min/Max Auto-PR</span>
          </button>

          <button
            id="btn-create-pr"
            onClick={() => setIsNewPRModalOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Requisition</span>
          </button>
        </div>
      </div>

      {/* Requisitions List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPRs.map((pr) => {
          const isPending = pr.status === 'pending_approval';
          const isApproved = pr.status === 'approved';
          const isConverted = pr.status === 'converted_to_po';

          return (
            <div
              key={pr.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3 hover:border-indigo-200 transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{pr.prNumber}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          pr.priority === 'Critical'
                            ? 'bg-rose-100 text-rose-800'
                            : pr.priority === 'High'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {pr.priority} Priority
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Created {new Date(pr.createdAt).toLocaleDateString()} by {pr.createdBy} &bull; {getBranchName(pr.branchId)}
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      isPending
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : isApproved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isConverted
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isPending && <Clock className="w-3 h-3" />}
                    {isApproved && <CheckCircle2 className="w-3 h-3" />}
                    {isConverted && <Zap className="w-3 h-3" />}
                    {pr.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </div>

                {/* Items Summary Table */}
                <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-50 text-xs">
                  {pr.items.map((item, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between bg-slate-50/40">
                      <div>
                        <div className="font-bold text-slate-800">{item.name}</div>
                        <div className="text-[10px] text-slate-400">
                          SKU: {item.sku} &bull; Stock: {item.currentStock} / Min: {item.minLevel}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-slate-900">{item.requestedQty} Units</div>
                        <div className="text-[10px] text-slate-500">${item.estimatedTotal.toFixed(2)} est.</div>
                      </div>
                    </div>
                  ))}
                </div>

                {pr.notes && (
                  <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                    "{pr.notes}"
                  </p>
                )}
              </div>

              {/* Footer Total & Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Estimated Total</span>
                  <div className="text-base font-extrabold text-slate-900">${pr.totalEstimatedCost.toFixed(2)}</div>
                </div>

                <div className="flex items-center gap-2">
                  {isPending && (
                    <button
                      onClick={() => approvePurchaseRequisition(pr.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve PR</span>
                    </button>
                  )}

                  {isApproved && (
                    <button
                      onClick={() => convertRequisitionToPO(pr.id)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1 transition-colors"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Convert to PO</span>
                    </button>
                  )}

                  {isConverted && (
                    <span className="text-xs font-bold text-indigo-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Converted to PO
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* New PR Modal */}
      {isNewPRModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-extrabold text-sm">Create Purchase Requisition (PR)</h3>
                  <p className="text-[11px] text-slate-400">
                    Internal store replenishment request for approval before issuing PO to supplier
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsNewPRModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePRSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Destination Branch</label>
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    {INITIAL_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority Level</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="Critical">Critical (Immediate stockout risk)</option>
                    <option value="High">High (Approaching Min buffer)</option>
                    <option value="Standard">Standard (Regular replenishment)</option>
                    <option value="Low">Low (Buffer accumulation)</option>
                  </select>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Requisition Items ({items.length})</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Another Item
                  </button>
                </div>

                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  {items.map((item, idx) => {
                    const prod = products.find((p) => p.sku === item.sku);
                    const curStock = prod?.stockByBranch[branchId] || 0;
                    return (
                      <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                        <div className="flex-1">
                          <select
                            value={item.sku}
                            onChange={(e) => handleItemSkuChange(idx, e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.sku}>
                                {p.sku} - {p.name} (Unit Cost: ${p.costPrice.toFixed(2)})
                              </option>
                            ))}
                          </select>
                          <div className="text-[10px] text-slate-500 mt-1">
                            Branch stock: <span className="font-bold text-slate-700">{curStock} units</span> &bull; Min: {item.minLevel}
                          </div>
                        </div>

                        <div className="w-24">
                          <label className="block text-[9px] uppercase text-slate-400 font-bold text-center">Req Qty</label>
                          <input
                            type="number"
                            min="1"
                            value={item.requestedQty}
                            onChange={(e) => handleQtyChange(idx, parseInt(e.target.value) || 1)}
                            className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-xs font-bold text-center"
                          />
                        </div>

                        <div className="w-24 text-right">
                          <label className="block text-[9px] uppercase text-slate-400 font-bold">Est Cost</label>
                          <div className="text-xs font-extrabold text-slate-900 pt-1">
                            ${item.estimatedTotal.toFixed(2)}
                          </div>
                        </div>

                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Requisition Justification / Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Replenishment for seasonal promotion demand surges"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              {/* Total & Submit */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Total Est. Cost</span>
                  <div className="text-lg font-extrabold text-slate-900">${totalEstimatedCost.toFixed(2)}</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewPRModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit PR for Approval</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
