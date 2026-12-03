import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { RotateCcw, X, Search, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export const ReturnsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { transactions, processReturn, addNotification } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [returnItems, setReturnItems] = useState<
    { sku: string; name: string; maxQty: number; returnQty: number; unitPrice: number; reason: string; condition: 'resellable' | 'damaged' | 'expired' }[]
  >([]);
  const [refundMethod, setRefundMethod] = useState<'cash' | 'card_reversal' | 'store_credit'>('card_reversal');
  const [returnReasonGlobal, setReturnReasonGlobal] = useState('Customer changed mind');

  if (!isOpen) return null;

  const handleSelectTransaction = (txId: string) => {
    const tx = transactions.find((t) => t.id === txId || t.receiptNumber === txId);
    if (!tx) return;
    setSelectedTxId(tx.id);
    setReturnItems(
      tx.items.map((i) => ({
        sku: i.sku,
        name: i.name,
        maxQty: i.quantity,
        returnQty: 0,
        unitPrice: i.total / i.quantity,
        reason: 'Customer returned item',
        condition: 'resellable',
      }))
    );
  };

  const handleQtyChange = (sku: string, qty: number) => {
    setReturnItems((prev) =>
      prev.map((item) => {
        if (item.sku !== sku) return item;
        const validQty = Math.max(0, Math.min(item.maxQty, qty));
        return { ...item, returnQty: validQty };
      })
    );
  };

  const handleConditionChange = (sku: string, condition: 'resellable' | 'damaged' | 'expired') => {
    setReturnItems((prev) =>
      prev.map((item) => (item.sku === sku ? { ...item, condition } : item))
    );
  };

  const totalRefund = returnItems.reduce((acc, item) => acc + item.returnQty * item.unitPrice, 0);
  const hasItemsToReturn = returnItems.some((i) => i.returnQty > 0);

  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTxId || !hasItemsToReturn) {
      addNotification('Return Incomplete', 'Please select at least one item quantity to refund.', 'warning');
      return;
    }

    const itemsToReturn = returnItems
      .filter((i) => i.returnQty > 0)
      .map((i) => ({
        sku: i.sku,
        quantity: i.returnQty,
        reason: returnReasonGlobal,
        condition: i.condition,
      }));

    processReturn({
      transactionId: selectedTxId,
      itemsToReturn,
      refundMethod,
    });

    onClose();
    setSelectedTxId(null);
    setReturnItems([]);
    setSearchQuery('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Returns, Exchanges & Credit Notes</h3>
              <p className="text-xs text-slate-400">Restock resellable items & issue refunds</p>
            </div>
          </div>
          <button
            id="close-return-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmitReturn} className="p-6 space-y-5">
          {/* Lookup Receipt */}
          {!selectedTxId ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Scan Receipt Barcode or Search Receipt #
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    id="search-receipt-return-input"
                    placeholder="e.g. REC-20260828-001 or Customer Name"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-500">Recent Completed Transactions:</span>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {transactions
                    .filter((t) =>
                      searchQuery
                        ? t.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (t.customerName && t.customerName.toLowerCase().includes(searchQuery.toLowerCase()))
                        : true
                    )
                    .map((tx) => (
                      <div
                        key={tx.id}
                        onClick={() => handleSelectTransaction(tx.id)}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all cursor-pointer text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-800">{tx.receiptNumber}</div>
                          <div className="text-slate-500 text-[11px]">
                            {tx.customerName || 'Walk-In Customer'} • {new Date(tx.timestamp).toLocaleTimeString()} ({tx.items.length} items)
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">${tx.total.toFixed(2)}</div>
                          <span
                            className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                              tx.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Selected Tx Banner */}
              <div className="flex items-center justify-between bg-slate-100 p-3 rounded-xl">
                <div>
                  <span className="text-[11px] text-slate-500">Original Invoice:</span>
                  <div className="font-bold text-xs text-slate-900">
                    {transactions.find((t) => t.id === selectedTxId)?.receiptNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTxId(null)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                >
                  Change Invoice
                </button>
              </div>

              {/* Items List to choose quantities and condition */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select Items & Quantities to Return
                </label>
                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50 max-h-52 overflow-y-auto">
                  {returnItems.map((item) => (
                    <div
                      key={item.sku}
                      className="bg-white p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex-1">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-slate-500 text-[11px]">
                          Price: ${item.unitPrice.toFixed(2)} | Purchased: {item.maxQty}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between">
                        {/* Condition selector */}
                        <select
                          id={`condition-${item.sku}`}
                          value={item.condition}
                          onChange={(e) =>
                            handleConditionChange(item.sku, e.target.value as 'resellable' | 'damaged' | 'expired')
                          }
                          className="text-xs bg-slate-50 border border-slate-200 rounded-md p-1 font-medium text-slate-700 focus:outline-hidden"
                        >
                          <option value="resellable">Resellable (Restock)</option>
                          <option value="damaged">Damaged (Write-off)</option>
                          <option value="expired">Expired (Disposal)</option>
                        </select>

                        {/* Qty Counter */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.sku, item.returnQty - 1)}
                            disabled={item.returnQty <= 0}
                            className="w-6 h-6 rounded bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 flex items-center justify-center disabled:opacity-30"
                          >
                            -
                          </button>
                          <span className="font-bold text-xs w-6 text-center">{item.returnQty}</span>
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.sku, item.returnQty + 1)}
                            disabled={item.returnQty >= item.maxQty}
                            className="w-6 h-6 rounded bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 flex items-center justify-center disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Refund Method & Reason */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Refund Method</label>
                  <select
                    id="refund-method-select"
                    value={refundMethod}
                    onChange={(e) => setRefundMethod(e.target.value as any)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="card_reversal">Original Card Reversal</option>
                    <option value="cash">Cash Tender Out</option>
                    <option value="store_credit">Store Credit / Gift Voucher</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Return Reason</label>
                  <select
                    id="return-reason-select"
                    value={returnReasonGlobal}
                    onChange={(e) => setReturnReasonGlobal(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Customer changed mind">Customer changed mind</option>
                    <option value="Defective / Quality issue">Defective / Quality issue</option>
                    <option value="Wrong item purchased">Wrong item purchased</option>
                    <option value="Expired date found">Expired date found</option>
                  </select>
                </div>
              </div>

              {/* Refund Summary Banner */}
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs text-rose-700 font-medium">Total Refund Due:</span>
                  <div className="text-xl font-extrabold text-rose-900">${totalRefund.toFixed(2)}</div>
                </div>
                <div className="text-right text-[11px] text-rose-600">
                  Resellable items will be automatically restored to inventory.
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="confirm-return-submit-btn"
                  disabled={!hasItemsToReturn}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs disabled:opacity-50 transition-all"
                >
                  Process ${totalRefund.toFixed(2)} Refund
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
