import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Wifi,
  WifiOff,
  Database,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Trash2,
  HardDrive,
  ShieldCheck,
  X,
  ArrowUpRight,
  Receipt,
  Server,
  Radio,
} from 'lucide-react';

export const OfflineSyncModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const {
    isOnline,
    setIsOnline,
    offlineTransactions,
    offlineQueueCount,
    syncOfflineQueue,
    isSyncing,
    lastSyncTimestamp,
    syncAuditLogs,
    storageInfo,
    deleteOfflineTransaction,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'queue' | 'history' | 'diagnostics'>('queue');
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedTx = offlineTransactions.find((t) => t.id === selectedTxId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm ${
                isOnline ? 'bg-emerald-600' : 'bg-amber-600'
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  POS Offline Engine & Sync Center
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                    isOnline
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                    }`}
                  />
                  {isOnline ? 'Online / Connected' : 'Outage Mode / Local DB Active'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                IndexedDB storage & Service Worker caching for zero-downtime retail checkout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="offline-modal-toggle-net-btn"
              onClick={() => setIsOnline(!isOnline)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isOnline
                  ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
              }`}
            >
              {isOnline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>Simulate Internet Outage</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Restore Network Connection</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick KPI stats bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-100/70 border-b border-slate-200 text-xs">
          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[11px] block">Pending Sync Queue</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-extrabold text-slate-900">{offlineQueueCount}</span>
              <span className="text-slate-500 font-medium">orders</span>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[11px] block">Local DB Storage</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-extrabold text-slate-900">
                {storageInfo ? `${storageInfo.usageKB} KB` : 'IndexedDB'}
              </span>
              <span className="text-emerald-600 font-bold">Ready</span>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[11px] block">Service Worker</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-base font-extrabold text-emerald-700">Active (v1)</span>
              <span className="text-[10px] text-slate-400">PWA Cache</span>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200">
            <span className="text-slate-500 text-[11px] block">Last Reconciled</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xs font-bold text-slate-800">
                {lastSyncTimestamp || 'No sync yet this session'}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-slate-200 bg-white">
          <button
            onClick={() => setActiveTab('queue')}
            className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'queue'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Pending Offline Transactions ({offlineQueueCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'history'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Sync Audit Logs ({syncAuditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'diagnostics'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Architecture & Resiliency Specs</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4 bg-slate-50/50">
          {/* TAB 1: PENDING QUEUE */}
          {activeTab === 'queue' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">IndexedDB Outage Queue</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transactions recorded during outages are safely buffered in local IndexedDB and will auto-sync once connectivity is restored.
                  </p>
                </div>
                <button
                  id="modal-force-sync-btn"
                  onClick={syncOfflineQueue}
                  disabled={isSyncing || offlineQueueCount === 0 || !isOnline}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-xs transition-all ${
                    isSyncing
                      ? 'bg-indigo-400 text-white cursor-not-allowed'
                      : offlineQueueCount === 0
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      : !isOnline
                      ? 'bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-200'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>
                    {isSyncing
                      ? 'Syncing to Cloud ERP...'
                      : !isOnline
                      ? 'Cannot Sync (Device Offline)'
                      : `Force Sync Now (${offlineQueueCount})`}
                  </span>
                </button>
              </div>

              {offlineTransactions.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">All Transactions Synchronized</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                    No transactions are currently awaiting synchronization in IndexedDB. New transactions processed while offline will automatically queue here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Transaction List */}
                  <div className="lg:col-span-2 space-y-2">
                    {offlineTransactions.map((tx) => {
                      const isSelected = selectedTxId === tx.id;
                      return (
                        <div
                          key={tx.id}
                          onClick={() => setSelectedTxId(tx.id)}
                          className={`p-3.5 rounded-xl border cursor-pointer transition-all bg-white ${
                            isSelected
                              ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-sm'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Receipt className="w-4 h-4 text-indigo-600" />
                              <span className="font-bold text-slate-800 text-xs">
                                {tx.receiptNumber}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-extrabold text-[10px]">
                                PENDING SYNC
                              </span>
                            </div>
                            <span className="font-extrabold text-slate-900 text-sm">
                              ${tx.total.toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-slate-500 text-[11px] mt-2 pt-2 border-t border-slate-100">
                            <span>
                              {tx.items.length} items • Cashier: {tx.cashierName}
                            </span>
                            <span>{new Date(tx.timestamp).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Selected Transaction Inspector */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Stored Payload Details</span>
                    </h5>

                    {selectedTx ? (
                      <div className="space-y-3 text-xs">
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Receipt:</span>
                            <span className="font-mono font-bold text-slate-800">{selectedTx.receiptNumber}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Branch:</span>
                            <span className="text-slate-800">{selectedTx.branchId}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Cashier:</span>
                            <span className="text-slate-800">{selectedTx.cashierName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Customer:</span>
                            <span className="text-slate-800">{selectedTx.customerName || 'Walk-in'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Total:</span>
                            <span className="font-bold text-slate-900">${selectedTx.total.toFixed(2)}</span>
                          </div>
                        </div>

                        <div>
                          <span className="text-slate-500 text-[11px] block font-semibold mb-1">Items in Payload:</span>
                          <div className="space-y-1 max-h-36 overflow-y-auto">
                            {selectedTx.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between py-1 border-b border-slate-100 text-[11px]">
                                <span className="text-slate-700 truncate max-w-[140px]">
                                  {item.quantity}x {item.name}
                                </span>
                                <span className="font-semibold text-slate-900">${item.total.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2">
                          <button
                            onClick={() => {
                              deleteOfflineTransaction(selectedTx.id);
                              setSelectedTxId(null);
                            }}
                            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove from Local Queue</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 py-6 text-center">
                        Select a pending transaction on the left to inspect its IndexedDB document.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SYNC AUDIT HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-800">Reconciliation & Audit Trail</h4>
                <span className="text-xs text-slate-500">Historical auto-sync batches</span>
              </div>

              {syncAuditLogs.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-xl border border-slate-200">
                  <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">No sync events logged in this session yet.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {syncAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">
                              Reconciled {log.syncedCount} offline transaction(s)
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              {log.status.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{log.message}</p>
                          {log.receiptNumbers && log.receiptNumbers.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {log.receiptNumbers.map((rcpt, i) => (
                                <span key={i} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {rcpt}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-slate-900 text-sm block">
                          ${log.totalAmount.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DIAGNOSTICS & SPECS */}
          {activeTab === 'diagnostics' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-indigo-600">
                    <HardDrive className="w-4 h-4" />
                    <h5 className="font-bold text-slate-900 text-xs">IndexedDB Storage Layout</h5>
                  </div>
                  <ul className="text-xs space-y-1.5 text-slate-600">
                    <li className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span className="font-mono text-slate-800">offline_transactions</span>
                      <span className="text-[11px] text-slate-500">Key: id • Indexed by timestamp, status</span>
                    </li>
                    <li className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span className="font-mono text-slate-800">cached_products</span>
                      <span className="text-[11px] text-slate-500">Full catalog cached for barcode scans</span>
                    </li>
                    <li className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span className="font-mono text-slate-800">cached_customers</span>
                      <span className="text-[11px] text-slate-500">Loyalty tiers & phone numbers</span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="font-mono text-slate-800">sync_logs</span>
                      <span className="text-[11px] text-slate-500">Full audit log of synced batches</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-indigo-600">
                    <Radio className="w-4 h-4" />
                    <h5 className="font-bold text-slate-900 text-xs">Service Worker & Background Sync</h5>
                  </div>
                  <ul className="text-xs space-y-1.5 text-slate-600">
                    <li className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span>Service Worker Script</span>
                      <span className="font-mono text-emerald-600 font-bold">/sw.js (Active)</span>
                    </li>
                    <li className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span>Cache Strategy</span>
                      <span className="text-[11px] text-slate-500">Network-First with Cache Fallback</span>
                    </li>
                    <li className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <span>Background Sync Tag</span>
                      <span className="font-mono text-slate-700">sync-offline-transactions</span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Automatic Wakeup</span>
                      <span className="text-emerald-600 font-semibold">Triggers on network online event</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="bg-indigo-50/70 border border-indigo-200 p-4 rounded-xl text-xs text-indigo-950 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-indigo-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Outage Resilience Guarantee</span>
                </div>
                <p className="leading-relaxed text-indigo-900/80">
                  If the retail store loses internet during rush hours, cashiers can continue scanning items, applying discounts, and finalizing orders without interruption. Transactions are cryptographically keyed, stored locally in IndexedDB, and automatically transmitted to the central ERP ledger the instant connection is restored.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {offlineQueueCount} offline transaction(s) held in device storage
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Close Sync Center
          </button>
        </div>
      </div>
    </div>
  );
};
