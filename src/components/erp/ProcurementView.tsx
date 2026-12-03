import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { PurchaseOrder, Supplier, PurchaseOrderItem } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { PurchaseRequisitionsTab } from './PurchaseRequisitionsTab';
import { MinMaxForecastTab } from '../inventory/MinMaxForecastTab';
import { VendorPortalTab } from './VendorPortalTab';
import {
  Truck,
  Building2,
  FileCheck2,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  PackagePlus,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  X,
  Zap,
  Sparkles,
  Layers,
  FileText,
  Printer,
  KeyRound,
} from 'lucide-react';

export const ProcurementView: React.FC = () => {
  const {
    suppliers,
    purchaseOrders,
    purchaseRequisitions,
    forecastData,
    createPurchaseOrder,
    updatePOStatus,
    receivePurchaseOrder,
    products,
    activeBranchId,
    currentBranch,
    paymentDues,
    businessSettings,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'prs' | 'pos' | 'forecast' | 'suppliers' | 'vendor_portal'>('pos');
  const [selectedSupplierFilter, setSelectedSupplierFilter] = useState('All');
  const [isCreatePOOpen, setIsCreatePOOpen] = useState(false);
  const [statementSupplier, setStatementSupplier] = useState<Supplier | null>(null);

  // New PO State
  const [selectedSupplierId, setSelectedSupplierId] = useState(suppliers[0]?.id || '');
  const [poItems, setPoItems] = useState<{ sku: string; name: string; quantity: number; unitCost: number }[]>([
    {
      sku: products[0]?.sku || '',
      name: products[0]?.name || '',
      quantity: 50,
      unitCost: products[0]?.costPrice || 2.50,
    },
  ]);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [poNotes, setPoNotes] = useState('Standard stock replenishment order');

  const handleAddItemToPO = () => {
    const defaultProd = products[0];
    setPoItems((prev) => [
      ...prev,
      {
        sku: defaultProd.sku,
        name: defaultProd.name,
        quantity: 25,
        unitCost: defaultProd.costPrice,
      },
    ]);
  };

  const handleRemoveItemFromPO = (index: number) => {
    setPoItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    setPoItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, sku: prod.sku, name: prod.name, unitCost: prod.costPrice } : item
      )
    );
  };

  const handleQtyChange = (index: number, quantity: number) => {
    setPoItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, quantity: Math.max(1, quantity) } : item))
    );
  };

  const totalPOAmount = poItems.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);

  const handleCreatePOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === selectedSupplierId);
    if (!sup || poItems.length === 0) return;

    createPurchaseOrder({
      supplierId: sup.id,
      supplierName: sup.name,
      branchId: activeBranchId,
      items: poItems.map((i) => ({ ...i, totalCost: i.quantity * i.unitCost })),
      totalAmount: totalPOAmount,
      expectedDeliveryDate,
      notes: poNotes,
    });

    setIsCreatePOOpen(false);
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-slate-50">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Procurement, Supplier Logistics & Inbound POs
          </h2>
          <p className="text-xs text-slate-500">
            Supplier management, 4-stage PO approval lifecycle, auto-restocking & automated ledger accounting
          </p>
        </div>

        <button
          id="open-create-po-btn"
          onClick={() => setIsCreatePOOpen(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors self-start"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Purchase Order (PO)</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('prs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
            activeTab === 'prs'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-indigo-400" />
          <span>Purchase Requisitions (PR)</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-700 font-extrabold">
            {purchaseRequisitions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('pos')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
            activeTab === 'pos'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Purchase Orders Queue (PO)</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-700 font-extrabold">
            {purchaseOrders.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('forecast')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
            activeTab === 'forecast'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-500" />
          <span>AI Min/Max & Demand Planning</span>
        </button>

        <button
          onClick={() => setActiveTab('suppliers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
            activeTab === 'suppliers'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Approved Suppliers ({suppliers.length})</span>
        </button>

        <button
          id="open-vendor-portal-tab-btn"
          onClick={() => setActiveTab('vendor_portal')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
            activeTab === 'vendor_portal'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <KeyRound className="w-4 h-4 text-indigo-500" />
          <span>Vendor Login Portal</span>
        </button>
      </div>

      {/* TAB 0: Purchase Requisitions */}
      {activeTab === 'prs' && <PurchaseRequisitionsTab />}

      {/* TAB: Vendor Login Portal */}
      {activeTab === 'vendor_portal' && <VendorPortalTab />}

      {/* TAB 1: Purchase Orders */}
      {activeTab === 'pos' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {purchaseOrders.map((po) => {
              const isPending = po.status === 'pending_approval';
              const isApproved = po.status === 'approved';
              const isInTransit = po.status === 'in_transit';
              const isReceived = po.status === 'received';

              return (
                <div
                  key={po.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {po.poNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          isReceived
                            ? 'bg-emerald-100 text-emerald-800'
                            : isInTransit
                            ? 'bg-sky-100 text-sky-800'
                            : isApproved
                            ? 'bg-indigo-100 text-indigo-800'
                            : isPending
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {po.status.replace('_', ' ')}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-slate-900">{po.supplierName}</h4>
                    <p className="text-[11px] text-slate-500">
                      Destination: {INITIAL_BRANCHES.find((b) => b.id === po.branchId)?.name.split(' - ')[0]}
                      {po.expectedDeliveryDate ? ` · ETA ${po.expectedDeliveryDate}` : ''}
                    </p>

                    {po.vendorDeliveryStatus && (
                      <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 space-y-0.5">
                        <div className="font-semibold text-slate-800">
                          Vendor Status: {po.vendorDeliveryStatus}
                        </div>
                        {(po.carrier || po.trackingNumber) && (
                          <div className="font-mono text-[10px] text-slate-500">
                            {[po.carrier, po.trackingNumber].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Line Items */}
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1 text-xs">
                      {po.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-slate-700 text-[11px] tabular-nums">
                          <span className="truncate max-w-[180px]">{item.quantity}x {item.name}</span>
                          <span className="font-semibold text-slate-900">${item.totalCost.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex justify-between items-center text-xs tabular-nums">
                      <span className="text-slate-500">Total PO Value:</span>
                      <span className="text-base font-extrabold text-slate-900">
                        ${po.totalAmount.toFixed(2)}
                      </span>
                    </div>

                    {/* Stage Approval Buttons */}
                    <div className="flex items-center gap-2">
                      {isPending && (
                        <button
                          onClick={() => updatePOStatus(po.id, 'approved')}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Approve PO</span>
                        </button>
                      )}

                      {(isApproved || isInTransit) && (
                        <button
                          onClick={() => receivePurchaseOrder(po.id)}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          <span>Receive & Restock Goods</span>
                        </button>
                      )}

                      {isReceived && (
                        <div className="w-full py-2 bg-slate-100 text-emerald-800 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Goods In Stock & Ledgered</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: AI Min/Max & Demand Planning */}
      {activeTab === 'forecast' && <MinMaxForecastTab />}

      {/* TAB 3: Approved Suppliers Directory */}
      {activeTab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {suppliers.map((s) => (
            <div key={s.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                  {s.code}
                </span>
                <span className="text-amber-500 font-bold text-xs flex items-center gap-0.5">
                  ★ {s.rating}
                </span>
              </div>

              <div>
                <h4 className="font-extrabold text-sm text-slate-900">{s.name}</h4>
                <p className="text-xs text-slate-500 mt-0.5">Contact: {s.contactPerson}</p>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">{s.phone}</p>
              </div>

              <div className="space-y-1 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-slate-600">
                <div className="flex justify-between">
                  <span>Lead Time:</span>
                  <span className="font-bold text-slate-800">{s.leadTimeDays} Business Days</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Terms:</span>
                  <span className="font-bold text-slate-800">{s.paymentTerms}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {s.categories.map((c) => (
                  <span key={c} className="text-[10px] bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded">
                    {c}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStatementSupplier(s)}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[#5cc0ff]" />
                <span>Ledger Statement</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* --- CREATE PURCHASE ORDER MODAL --- */}
      {isCreatePOOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Issue Inbound Purchase Order (PO)</h3>
              <button onClick={() => setIsCreatePOOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePOSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Supplier</label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expected Delivery Date</label>
                  <input
                    type="date"
                    required
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Items in PO */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                    Order Line Items ({poItems.length})
                  </label>
                  <button
                    type="button"
                    onClick={handleAddItemToPO}
                    className="text-indigo-600 hover:text-indigo-800 font-bold text-xs flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {poItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2"
                    >
                      <div className="flex-1">
                        <select
                          value={item.sku}
                          onChange={(e) => handleItemChange(idx, e.target.value)}
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.sku}>
                              {p.name} (Cost: ${p.costPrice.toFixed(2)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="w-20">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleQtyChange(idx, parseInt(e.target.value) || 1)}
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-bold"
                        />
                      </div>

                      <div className="w-20 text-right font-bold text-slate-900">
                        ${(item.quantity * item.unitCost).toFixed(2)}
                      </div>

                      {poItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemFromPO(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Banner */}
              <div className="bg-indigo-50 border border-indigo-200 p-3.5 rounded-xl flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-900">Estimated Inbound PO Total:</span>
                <span className="text-lg font-extrabold text-indigo-900">${totalPOAmount.toFixed(2)}</span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreatePOOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Generate PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- PRINTABLE SUPPLIER LEDGER STATEMENT MODAL --- */}
      {statementSupplier && (() => {
        const currency = businessSettings.currencySymbol || '$';
        const supplierPOs = purchaseOrders.filter((p) => p.supplierId === statementSupplier.id);
        const supplierDues = paymentDues.filter(
          (d) =>
            (d.type === 'purchase_due' || d.type === 'purchase_pdc') &&
            d.partyName.toLowerCase().includes(statementSupplier.name.split(' ')[0].toLowerCase())
        );
        const payableBalance = supplierDues
          .filter((d) => d.status !== 'Cleared')
          .reduce((s, d) => s + (d.amount - d.paidAmount), 0);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
                <h3 className="font-bold text-sm">Supplier Payable Statement — {statementSupplier.name}</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Statement</span>
                  </button>
                  <button onClick={() => setStatementSupplier(null)} className="text-slate-300 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div id="printable-statement" className="p-6 space-y-5 text-xs text-slate-800 bg-white">
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-base font-bold text-slate-900">{businessSettings.businessName}</div>
                    <div className="text-slate-500">{businessSettings.address}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-[#152c4d] uppercase">Supplier Ledger Statement</div>
                    <div className="text-slate-500">Date: {new Date().toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-400">Vendor Details</div>
                    <div className="font-bold text-slate-900 text-sm">{statementSupplier.name}</div>
                    <div className="text-slate-600">{statementSupplier.contactPerson} · {statementSupplier.phone}</div>
                    <div className="text-slate-500">Terms: {statementSupplier.paymentTerms}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Accounts Payable Balance</div>
                    <div className="text-base font-bold text-amber-700">
                      Payable Due: {currency}{payableBalance.toFixed(2)}
                    </div>
                  </div>
                </div>

                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-300 text-[11px] uppercase text-slate-500">
                      <th className="py-2">Date</th>
                      <th className="py-2">Reference</th>
                      <th className="py-2">Description</th>
                      <th className="py-2 text-right">PO Amount</th>
                      <th className="py-2 text-right">Settled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {supplierPOs.map((po) => (
                      <tr key={po.id}>
                        <td className="py-2 font-mono">{po.createdAt.slice(0, 10)}</td>
                        <td className="py-2 font-mono font-semibold">{po.poNumber}</td>
                        <td className="py-2">Purchase Order ({po.status.replace('_', ' ')})</td>
                        <td className="py-2 text-right">{currency}{po.totalAmount.toFixed(2)}</td>
                        <td className="py-2 text-right text-emerald-700">
                          {po.status === 'received' ? `${currency}${po.totalAmount.toFixed(2)}` : '-'}
                        </td>
                      </tr>
                    ))}
                    {supplierDues.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 font-mono">{d.dueDate}</td>
                        <td className="py-2 font-mono font-semibold">{d.referenceNo}</td>
                        <td className="py-2">Supplier Due ({d.status})</td>
                        <td className="py-2 text-right">{currency}{d.amount.toFixed(2)}</td>
                        <td className="py-2 text-right text-emerald-700">{currency}{d.paidAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
