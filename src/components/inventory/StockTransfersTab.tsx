import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { StockTransferItem, StockTransferOrder } from '../../types';
import {
  ArrowRightLeft,
  Plus,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Building2,
  Package,
  Calendar,
  Send,
  Download,
  Filter,
} from 'lucide-react';

export const StockTransfersTab: React.FC = () => {
  const {
    transferOrders,
    createTransferOrder,
    dispatchTransferOrder,
    receiveTransferOrder,
    cancelTransferOrder,
    products,
    activeBranchId,
    currentCashier,
  } = useStore();

  const [isNewTransferModalOpen, setIsNewTransferModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<StockTransferOrder | null>(null);

  // New Transfer Modal Form
  const [fromBranchId, setFromBranchId] = useState(activeBranchId);
  const [toBranchId, setToBranchId] = useState(
    INITIAL_BRANCHES.find((b) => b.id !== activeBranchId)?.id || INITIAL_BRANCHES[1]?.id || ''
  );
  const [carrier, setCarrier] = useState('Apex Express Fleet');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<StockTransferItem[]>([
    {
      sku: products[0]?.sku || 'SKU-7721',
      name: products[0]?.name || 'Organic Whole Milk 1L',
      quantity: 10,
      unitCost: products[0]?.costPrice || 2.4,
    },
  ]);

  const handleAddItem = () => {
    const prod = products[0];
    if (!prod) return;
    setItems((prev) => [
      ...prev,
      {
        sku: prod.sku,
        name: prod.name,
        quantity: 5,
        unitCost: prod.costPrice,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemSkuChange = (index: number, sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              sku: prod.sku,
              name: prod.name,
              unitCost: prod.costPrice,
            }
          : item
      )
    );
  };

  const handleItemQtyChange = (index: number, qty: number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, quantity: Math.max(1, qty) } : item))
    );
  };

  const handleCreateTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromBranchId === toBranchId || items.length === 0) return;

    createTransferOrder({
      fromBranchId,
      toBranchId,
      items,
      requestedBy: currentCashier.name,
      carrier,
      notes,
    });

    setIsNewTransferModalOpen(false);
    // Reset form
    setItems([
      {
        sku: products[0]?.sku || 'SKU-7721',
        name: products[0]?.name || 'Organic Whole Milk 1L',
        quantity: 10,
        unitCost: products[0]?.costPrice || 2.4,
      },
    ]);
    setNotes('');
  };

  const filteredOrders = transferOrders.filter((order) => {
    if (filterStatus === 'all') return true;
    return order.status === filterStatus;
  });

  const getBranchName = (id: string) =>
    INITIAL_BRANCHES.find((b) => b.id === id)?.name.split(' - ')[0] || id;

  const totalTransferItems = transferOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const inTransitCount = transferOrders.filter((o) => o.status === 'in_transit').length;
  const pendingCount = transferOrders.filter((o) => o.status === 'pending_approval').length;

  return (
    <div className="space-y-4">
      {/* Top Controls & Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Transfers</div>
            <div className="text-xl font-extrabold text-slate-900">{transferOrders.length} Orders</div>
            <div className="text-[10px] text-slate-500">{totalTransferItems} items reallocated</div>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <ArrowRightLeft className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Pending Dispatch</div>
            <div className="text-xl font-extrabold text-amber-700">{pendingCount} Orders</div>
            <div className="text-[10px] text-slate-500">Awaiting manager approval</div>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">In Transit Fleet</div>
            <div className="text-xl font-extrabold text-blue-700">{inTransitCount} Shipments</div>
            <div className="text-[10px] text-slate-500">Live on road with couriers</div>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Truck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {['all', 'pending_approval', 'in_transit', 'received', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                filterStatus === status
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>

        <button
          id="btn-new-transfer-order"
          onClick={() => setIsNewTransferModalOpen(true)}
          className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Transfer Order</span>
        </button>
      </div>

      {/* Transfers Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Transfer # / Date</th>
                <th className="py-3 px-4">Origin & Destination</th>
                <th className="py-3 px-4">Items / SKUs</th>
                <th className="py-3 px-4">Carrier & Tracking</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No stock transfer orders found for selected criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-slate-900">{order.transferNumber}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(order.createdAt).toLocaleDateString()} by {order.requestedBy}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-medium">
                          <span className="text-slate-800 font-bold">{getBranchName(order.fromBranchId)}</span>
                          <ArrowRightLeft className="w-3 h-3 text-indigo-500" />
                          <span className="text-indigo-700 font-bold">{getBranchName(order.toBranchId)}</span>
                        </div>
                        {order.notes && <div className="text-[10px] text-slate-400 truncate max-w-xs">{order.notes}</div>}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {itemCount} units ({order.items.length} line items)
                        </div>
                        <div className="text-[10px] text-slate-500 truncate max-w-xs">
                          {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {order.carrier ? (
                          <div>
                            <div className="font-medium text-slate-800">{order.carrier}</div>
                            {order.trackingNumber && (
                              <div className="text-[10px] font-mono text-indigo-600 font-bold">
                                {order.trackingNumber}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        {order.status === 'pending_approval' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending Approval
                          </span>
                        )}
                        {order.status === 'in_transit' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 animate-pulse">
                            <Truck className="w-3 h-3" /> In Transit
                          </span>
                        )}
                        {order.status === 'received' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Received & Stocked
                          </span>
                        )}
                        {order.status === 'cancelled' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                            Cancelled
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {order.status === 'pending_approval' && (
                            <>
                              <button
                                onClick={() => dispatchTransferOrder(order.id)}
                                title="Approve and Dispatch Transfer Order"
                                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                              >
                                <Send className="w-3 h-3" />
                                <span>Dispatch</span>
                              </button>
                              <button
                                onClick={() => cancelTransferOrder(order.id)}
                                title="Cancel Order"
                                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {order.status === 'in_transit' && (
                            <button
                              onClick={() => receiveTransferOrder(order.id)}
                              title="Confirm Goods Receipt at Destination Branch"
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Confirm Receipt</span>
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedOrderDetails(order)}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-medium transition-colors"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Transfer Modal */}
      {isNewTransferModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-extrabold text-sm">Create Inter-Branch Transfer Order</h3>
                  <p className="text-[11px] text-slate-400">
                    Reallocate stock safely between physical branches & fulfillment hubs
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsNewTransferModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTransferSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Source & Destination */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Source Branch (Dispatching)
                  </label>
                  <select
                    value={fromBranchId}
                    onChange={(e) => setFromBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    {INITIAL_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Destination Branch (Receiving)
                  </label>
                  <select
                    value={toBranchId}
                    onChange={(e) => setToBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    {INITIAL_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id} disabled={b.id === fromBranchId}>
                        {b.name} {b.id === fromBranchId ? '(Source)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Carrier Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fleet Carrier</label>
                  <select
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Apex Express Fleet">Apex Express Fleet (Internal Dedicated)</option>
                    <option value="DHL Freight">DHL Freight Express</option>
                    <option value="FedEx Ground">FedEx Ground Priority</option>
                    <option value="CityCourier Local">CityCourier Local Van</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Internal Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Urgent stock out rebalance for weekend promo"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Transfer Line Items ({items.length})</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Another SKU
                  </button>
                </div>

                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  {items.map((item, idx) => {
                    const product = products.find((p) => p.sku === item.sku);
                    const sourceStock = product?.stockByBranch[fromBranchId] || 0;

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
                                {p.sku} - {p.name} (${p.price.toFixed(2)})
                              </option>
                            ))}
                          </select>
                          <div className="text-[10px] text-slate-500 mt-1">
                            Available at source: <span className="font-bold text-slate-700">{sourceStock} units</span>
                          </div>
                        </div>

                        <div className="w-24">
                          <input
                            type="number"
                            min="1"
                            max={sourceStock > 0 ? sourceStock : 1}
                            value={item.quantity}
                            onChange={(e) => handleItemQtyChange(idx, parseInt(e.target.value) || 1)}
                            className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-bold text-center"
                          />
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

              {/* Submit & Cancel */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewTransferModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Transfer Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Drawer / Modal */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">Transfer Order Details</h3>
                <p className="text-[11px] font-mono text-indigo-300">{selectedOrderDetails.transferNumber}</p>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Source</div>
                  <div className="font-bold text-slate-900">{getBranchName(selectedOrderDetails.fromBranchId)}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Destination</div>
                  <div className="font-bold text-indigo-700">{getBranchName(selectedOrderDetails.toBranchId)}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Carrier</div>
                  <div className="font-bold text-slate-900">{selectedOrderDetails.carrier || 'N/A'}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Tracking Number</div>
                  <div className="font-mono font-bold text-indigo-600">{selectedOrderDetails.trackingNumber || 'Pending'}</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">Item Manifest</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                  {selectedOrderDetails.items.map((item, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{item.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">SKU: {item.sku}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-slate-900">{item.quantity} Units</div>
                        <div className="text-[10px] text-slate-500">${(item.quantity * item.unitCost).toFixed(2)} est.</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setSelectedOrderDetails(null)}
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
