import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { X, Delete, Clock, DollarSign, CheckCircle2 } from 'lucide-react';

export const CalculatorModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const [display, setDisplay] = useState<string>('0');
  const [expr, setExpr] = useState<string>('');

  if (!isOpen) return null;

  const pressKey = (val: string) => {
    if (val === 'AC') {
      setDisplay('0');
      setExpr('');
      return;
    }
    if (val === 'CE') {
      setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
      return;
    }
    if (val === '=') {
      try {
        const sanitized = (expr + display).replace(/[^0-9+\-*/.%()]/g, '');
        const result = Function(`"use strict"; return (${sanitized})`)();
        setDisplay(String(Number(Number(result).toFixed(4))));
        setExpr('');
      } catch {
        setDisplay('Error');
        setExpr('');
      }
      return;
    }
    if (['+', '-', '*', '/', '%'].includes(val)) {
      setExpr((prev) => prev + display + val);
      setDisplay('0');
      return;
    }
    setDisplay((prev) => (prev === '0' || prev === 'Error' ? (val === '.' ? '0.' : val) : prev + val));
  };

  const keys = [
    ['AC', 'CE', '%', '/'],
    ['7', '8', '9', '*'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '='],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white w-full max-w-xs rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="bg-[#152c4d] text-white px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs font-bold">RetailMan Calculator</span>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-right">
            <div className="text-[11px] font-mono text-slate-400 h-4 truncate">{expr}</div>
            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums truncate">
              {display}
            </div>
          </div>
          <div className="space-y-1.5">
            {keys.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-4 gap-1.5">
                {row.map((k) => {
                  const isOp = ['/', '*', '-', '+', '%'].includes(k);
                  const isEq = k === '=';
                  const isClear = k === 'AC' || k === 'CE';
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => pressKey(k)}
                      className={`py-2.5 rounded-lg text-xs font-bold transition-colors ${
                        isEq
                          ? 'col-span-2 bg-[#3097D1] hover:bg-[#2580b5] text-white'
                          : isOp
                          ? 'bg-slate-800 hover:bg-slate-900 text-white'
                          : isClear
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                      }`}
                    >
                      {k === '*' ? '×' : k === '/' ? '÷' : k}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const TodaysProfitModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { transactions, purchaseOrders, expenses, returns, products } = useStore();

  if (!isOpen) return null;

  const totalSales = transactions.reduce((s, t) => s + t.total, 0);
  const totalTax = transactions.reduce((s, t) => s + t.taxAmount, 0);
  const totalDiscount = transactions.reduce((s, t) => s + t.discountAmount, 0);
  const totalPurchases = purchaseOrders.reduce((s, p) => s + p.totalAmount, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalReturns = returns.reduce((s, r) => s + r.totalRefundAmount, 0);
  const openingStock = products.reduce(
    (sum, p) => sum + Object.values(p.stockByBranch).reduce((a, b) => a + b, 0) * p.costPrice,
    0
  );
  const estimatedCogs = totalSales * 0.52;
  const grossProfit = totalSales - totalTax - estimatedCogs;
  const netProfit = grossProfit - totalExpenses - totalReturns;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white w-full max-w-lg rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold">Today&apos;s Profit</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
              <div className="flex justify-between">
                <span className="text-slate-500">Opening Stock:</span>
                <span className="font-mono font-semibold tabular-nums">${openingStock.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Purchase:</span>
                <span className="font-mono font-semibold tabular-nums">${totalPurchases.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Expense:</span>
                <span className="font-mono font-semibold text-rose-700 tabular-nums">${totalExpenses.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Sale Return:</span>
                <span className="font-mono font-semibold text-rose-700 tabular-nums">${totalReturns.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Sales (Inc. Tax):</span>
                <span className="font-mono font-semibold tabular-nums">${totalSales.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Tax Collected:</span>
                <span className="font-mono font-semibold tabular-nums">${totalTax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Discounts:</span>
                <span className="font-mono font-semibold tabular-nums">${totalDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Estimated COGS:</span>
                <span className="font-mono font-semibold tabular-nums">${estimatedCogs.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 flex items-center justify-between">
            <div>
              <div className="text-slate-500">Gross Profit</div>
              <div className="text-base font-bold font-mono text-slate-900 tabular-nums">
                ${grossProfit.toFixed(2)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-slate-500">Net Profit</div>
              <div
                className={`text-xl font-bold font-mono tabular-nums ${
                  netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                ${netProfit.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ClockInOutModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { currentCashier, toggleEmployeeClockIn, addNotification } = useStore();
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  const isClockedIn = currentCashier.status === 'clocked_in';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toggleEmployeeClockIn(currentCashier.id);
    addNotification(
      isClockedIn ? 'Clocked Out' : 'Clocked In',
      `${currentCashier.name} ${isClockedIn ? 'ended shift' : 'started shift'}${note ? ` — "${note}"` : ''}.`,
      'success'
    );
    setNote('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white w-full max-w-sm rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sky-300" />
            <h3 className="text-sm font-bold">{isClockedIn ? 'Clock Out' : 'Clock In'}</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-bold text-slate-900">{currentCashier.name}</div>
            <div className="text-slate-500">
              {currentCashier.role} · Status:{' '}
              <span className={isClockedIn ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {isClockedIn ? 'Clocked In' : 'Clocked Out'}
              </span>
            </div>
            {currentCashier.lastClockIn && (
              <div className="text-[11px] text-slate-500">Last punch: {currentCashier.lastClockIn}</div>
            )}
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {isClockedIn ? 'Clock out note' : 'Clock in note'}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional shift handover or register note..."
              className="w-full p-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-100 rounded-lg font-semibold text-slate-700"
            >
              Close
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-lg font-semibold text-white flex items-center gap-1.5 ${
                isClockedIn ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isClockedIn ? 'Confirm Clock Out' : 'Confirm Clock In'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
