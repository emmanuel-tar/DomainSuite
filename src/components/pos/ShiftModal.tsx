import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { DollarSign, Clock, CheckCircle2, AlertTriangle, X, Lock, Unlock } from 'lucide-react';

export const ShiftModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { activeShift, startShift, closeShift, currentCashier, currentBranch } = useStore();
  const [openingFloatInput, setOpeningFloatInput] = useState('200.00');
  const [actualCashCountInput, setActualCashCountInput] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');

  if (!isOpen) return null;

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(openingFloatInput) || 0;
    startShift(amount);
    onClose();
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    const actual = parseFloat(actualCashCountInput) || 0;
    closeShift(actual, shiftNotes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Cash Drawer & Shift Management</h3>
              <p className="text-xs text-slate-400">Float reconciliation & cash tracking</p>
            </div>
          </div>
          <button
            id="close-shift-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {activeShift ? (
            /* Active Shift Info & Close Shift Form */
            <form onSubmit={handleCloseShift} className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <Unlock className="w-4 h-4 text-emerald-600" />
                    <span>Shift Currently Open</span>
                  </div>
                  <span className="bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                    ACTIVE
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-slate-700 pt-2 border-t border-emerald-200/60">
                  <div>
                    <span className="text-slate-500 block">Cashier:</span>
                    <strong className="text-slate-900">{activeShift.cashierName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Branch:</span>
                    <strong className="text-slate-900">{currentBranch.name.split(' - ')[0]}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Opened At:</span>
                    <span>{new Date(activeShift.openedAt).toLocaleTimeString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Starting Float:</span>
                    <strong className="text-slate-900">${activeShift.openingFloat.toFixed(2)}</strong>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-emerald-100 flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Expected Cash in Drawer:</span>
                  <span className="text-base font-extrabold text-emerald-700">
                    ${activeShift.expectedCash.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  End of Shift: Actual Cash Count in Drawer ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">$</span>
                  <input
                    type="number"
                    step="0.01"
                    id="actual-cash-input"
                    required
                    placeholder="e.g. 245.50"
                    value={actualCashCountInput}
                    onChange={(e) => setActualCashCountInput(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                {actualCashCountInput && (
                  <div className="mt-2 text-xs flex items-center justify-between px-2">
                    <span className="text-slate-500">Calculated Variance:</span>
                    {parseFloat(actualCashCountInput) - activeShift.expectedCash === 0 ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Perfect Match ($0.00)
                      </span>
                    ) : (
                      <span
                        className={`font-bold ${
                          parseFloat(actualCashCountInput) - activeShift.expectedCash > 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {parseFloat(actualCashCountInput) - activeShift.expectedCash > 0 ? '+' : ''}$
                        {(parseFloat(actualCashCountInput) - activeShift.expectedCash).toFixed(2)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shift Notes / Reconciliation Remarks (Optional)
                </label>
                <textarea
                  id="shift-notes-input"
                  rows={2}
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  placeholder="Notes about cash drops or coin shortage..."
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Keep Shift Open
                </button>
                <button
                  type="submit"
                  id="submit-close-shift-btn"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Reconcile & Close Shift</span>
                </button>
              </div>
            </form>
          ) : (
            /* Open New Shift Form */
            <form onSubmit={handleOpenShift} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                <div className="font-semibold text-slate-800">Ready to start a new cashier session:</div>
                <p className="text-slate-500 text-[11px]">
                  Cashier: <strong>{currentCashier.name}</strong> • Terminal #01 ({currentBranch.name})
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Opening Float Amount ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">$</span>
                  <input
                    type="number"
                    step="0.01"
                    id="opening-float-input"
                    required
                    value={openingFloatInput}
                    onChange={(e) => setOpeningFloatInput(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  {['100.00', '150.00', '200.00', '300.00'].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setOpeningFloatInput(val)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium"
                    >
                      ${val}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="submit-open-shift-btn"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Open Cash Drawer Shift</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
