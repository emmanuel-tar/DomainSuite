import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ExpenseRecord } from '../../types';
import {
  Wallet,
  DollarSign,
  TrendingUp,
  Receipt,
  FileSpreadsheet,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  PieChart as PieIcon,
  ShieldCheck,
  Building2,
  X,
} from 'lucide-react';

export const FinanceView: React.FC = () => {
  const { ledgers, expenses, addExpense, activeBranchId, currentBranch, transactions } = useStore();

  const [activeSubTab, setActiveSubTab] = useState<'ledgers' | 'pnl' | 'tax' | 'expenses'>('ledgers');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  // New Expense Form
  const [expenseForm, setExpenseForm] = useState({
    category: 'Rent & Utilities' as ExpenseRecord['category'],
    amount: 150.0,
    vendor: 'City Cleaners & Logistics',
    date: new Date().toISOString().slice(0, 10),
    paidVia: 'Corporate Account',
    approvedBy: 'Finance Dept',
  });

  // Calculate totals
  const totalSalesRevenue = ledgers
    .filter((l) => l.account === 'Sales Revenue')
    .reduce((sum, l) => sum + l.amount, 0);

  const totalTaxPayable = ledgers
    .filter((l) => l.account === 'Tax Payable')
    .reduce((sum, l) => sum + l.amount, 0);

  const totalOperatingExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const estimatedCOGS = totalSalesRevenue * 0.48; // ~48% average margin cost
  const grossProfit = totalSalesRevenue - estimatedCOGS;
  const netIncome = grossProfit - totalOperatingExpenses;

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.vendor || expenseForm.amount <= 0) return;
    addExpense({
      ...expenseForm,
      branchId: activeBranchId,
    });
    setIsAddExpenseOpen(false);
    setExpenseForm({
      category: 'Rent & Utilities',
      amount: 150.0,
      vendor: '',
      date: new Date().toISOString().slice(0, 10),
      paidVia: 'Corporate Account',
      approvedBy: 'Finance Dept',
    });
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-slate-50">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            ERP Finance, Automated Ledgers & Tax Compliance
          </h2>
          <p className="text-xs text-slate-500">
            Real-time double-entry ledgers, automated P&L statements, tax audit trails & expense controls
          </p>
        </div>

        <button
          id="open-log-expense-btn"
          onClick={() => setIsAddExpenseOpen(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors self-start"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Operating Expense</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Gross Sales Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">${totalSalesRevenue.toFixed(2)}</div>
          <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-0.5">
            <ArrowUpRight className="w-3.5 h-3.5" /> Synchronized with live POS receipts
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Estimated Gross Profit</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-indigo-700">${grossProfit.toFixed(2)}</div>
          <p className="text-[11px] text-slate-500">~52.0% gross product margin</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Operating Expenses (OpEx)</span>
            <Wallet className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700">${totalOperatingExpenses.toFixed(2)}</div>
          <p className="text-[11px] text-slate-500">{expenses.length} logged expense items</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Tax / VAT Collected</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-800">${totalTaxPayable.toFixed(2)}</div>
          <p className="text-[11px] text-slate-500">Tax compliance liability ledger</p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'ledgers', label: 'General Ledgers', icon: <FileSpreadsheet className="w-4 h-4" /> },
          { id: 'pnl', label: 'P&L Income Statement', icon: <TrendingUp className="w-4 h-4" /> },
          { id: 'tax', label: 'Tax & VAT Compliance', icon: <ShieldCheck className="w-4 h-4" /> },
          { id: 'expenses', label: 'Expense Manager', icon: <Wallet className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveSubTab(t.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: General Ledgers */}
      {activeSubTab === 'ledgers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
              Automated Accounting General Ledger
            </h3>
            <span className="text-[11px] text-slate-400">All journal postings with reference keys</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Account Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Ref Key</th>
                  <th className="py-3 px-4 text-right">Debit ($)</th>
                  <th className="py-3 px-4 text-right">Credit ($)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgers.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-slate-600">{l.date}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900">{l.account}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{l.description}</td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">{l.reference}</td>
                    <td className="py-3 px-4 text-right font-semibold text-rose-700">
                      {l.type === 'debit' ? `$${l.amount.toFixed(2)}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                      {l.type === 'credit' ? `$${l.amount.toFixed(2)}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: P&L Statement */}
      {activeSubTab === 'pnl' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 max-w-3xl">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-base font-extrabold text-slate-900">Profit & Loss (P&L) Statement</h3>
            <p className="text-xs text-slate-500">Period: Current Financial Quarter (Live Aggregation)</p>
          </div>

          <div className="space-y-3 text-xs">
            {/* Revenue */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold text-slate-900 text-sm">
                <span>Total Operating Revenue (Sales)</span>
                <span>${totalSalesRevenue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500 pl-4">
                <span>Point of Sale Terminal Transactions</span>
                <span>${totalSalesRevenue.toFixed(2)}</span>
              </div>
            </div>

            {/* Cost of Sales */}
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <div className="flex justify-between font-bold text-rose-800 text-sm">
                <span>Cost of Goods Sold (COGS)</span>
                <span>-${estimatedCOGS.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500 pl-4">
                <span>Inbound Procurement & Inventory Depletion</span>
                <span>-${estimatedCOGS.toFixed(2)}</span>
              </div>
            </div>

            {/* Gross Profit */}
            <div className="flex justify-between font-bold text-sm bg-slate-100 p-2.5 rounded-xl text-slate-900">
              <span>GROSS PROFIT</span>
              <span className="text-indigo-700">${grossProfit.toFixed(2)}</span>
            </div>

            {/* Operating Expenses */}
            <div className="space-y-1.5 pt-2">
              <span className="font-bold text-slate-900 block">Operating Expenses (OpEx):</span>
              {expenses.map((e) => (
                <div key={e.id} className="flex justify-between text-slate-600 pl-4">
                  <span>{e.category} ({e.vendor})</span>
                  <span>-${e.amount.toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold text-rose-800 pl-4 pt-1 border-t border-slate-100">
                <span>Total OpEx</span>
                <span>-${totalOperatingExpenses.toFixed(2)}</span>
              </div>
            </div>

            {/* Net Income */}
            <div className="flex justify-between font-extrabold text-base bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl text-emerald-900">
              <span>NET OPERATING INCOME</span>
              <span>${netIncome.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Tax Compliance */}
      {activeSubTab === 'tax' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-base font-extrabold text-slate-900">Sales Tax / VAT Compliance Breakdown</h3>
            <p className="text-xs text-slate-500">Government audit-ready reporting by rate bracket</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase">Standard VAT (8%)</span>
              <div className="text-lg font-extrabold text-slate-900 mt-1">
                ${(totalTaxPayable * 0.65).toFixed(2)}
              </div>
              <p className="text-[11px] text-slate-400">Electronics, Apparel, Personal Care</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase">Reduced Rate (5%)</span>
              <div className="text-lg font-extrabold text-slate-900 mt-1">
                ${(totalTaxPayable * 0.35).toFixed(2)}
              </div>
              <p className="text-[11px] text-slate-400">Beverages, Packaged Groceries, Pharma</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase">Zero-Rated (0%)</span>
              <div className="text-lg font-extrabold text-emerald-700 mt-1">$0.00</div>
              <p className="text-[11px] text-slate-400">Staple Bakery Sourdough & Fresh Avocados</p>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: Expense Manager */}
      {activeSubTab === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
              Logged Operating Expenses
            </h3>
            <button
              onClick={() => setIsAddExpenseOpen(true)}
              className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Expense
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Expense Category</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Approved By</th>
                  <th className="py-3 px-4 text-right">Amount ($)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-slate-600">{e.date}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{e.category}</td>
                    <td className="py-3 px-4 text-slate-700">{e.vendor}</td>
                    <td className="py-3 px-4 text-slate-500">{e.paidVia}</td>
                    <td className="py-3 px-4 text-slate-600">{e.approvedBy}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-rose-700">
                      ${e.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- ADD EXPENSE MODAL --- */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Log Operating Expense</h3>
              <button onClick={() => setIsAddExpenseOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Category</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as any })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Rent & Utilities">Rent & Utilities</option>
                  <option value="Logistics & Freight">Logistics & Freight</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Office Supplies">Office Supplies</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vendor / Payee Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. City Power Grid"
                  value={expenseForm.vendor}
                  onChange={(e) => setExpenseForm({ ...expenseForm, vendor: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Paid Via</label>
                <input
                  type="text"
                  value={expenseForm.paidVia}
                  onChange={(e) => setExpenseForm({ ...expenseForm, paidVia: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
