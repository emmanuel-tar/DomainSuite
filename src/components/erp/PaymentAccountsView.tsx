import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { PaymentAccount } from '../../types';
import {
  Landmark,
  ArrowRightLeft,
  Plus,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  X,
} from 'lucide-react';

export const PaymentAccountsView: React.FC = () => {
  const {
    paymentAccounts,
    accountTransactions,
    addPaymentAccount,
    transferAccountFunds,
    activeBranchId,
  } = useStore();

  const [activeSubTab, setActiveSubTab] = useState<'accounts' | 'cashflow'>('accounts');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const [newAcc, setNewAcc] = useState({
    name: '',
    accountNumber: '',
    accountType: 'Bank' as PaymentAccount['accountType'],
    openingBalance: 1000,
    note: '',
  });

  const [transferForm, setTransferForm] = useState({
    fromId: paymentAccounts[0]?.id || '',
    toId: paymentAccounts[1]?.id || '',
    amount: 250,
    note: 'Inter-account treasury transfer',
  });

  const totalLiquidity = paymentAccounts.reduce((sum, a) => sum + a.balance, 0);

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAcc.name || !newAcc.accountNumber) return;
    addPaymentAccount({
      name: newAcc.name,
      accountNumber: newAcc.accountNumber,
      accountType: newAcc.accountType,
      branchId: activeBranchId,
      balance: newAcc.openingBalance,
      openingBalance: newAcc.openingBalance,
      note: newAcc.note,
    });
    setNewAcc({ name: '', accountNumber: '', accountType: 'Bank', openingBalance: 1000, note: '' });
    setIsAddModalOpen(false);
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (transferAccountFunds(transferForm.fromId, transferForm.toId, transferForm.amount, transferForm.note)) {
      setIsTransferModalOpen(false);
    }
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-[#e8ecf0]/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Payment Accounts &amp; Cash Flow</h1>
          <p className="text-xs text-slate-500">
            Manage store cash drawers, bank operating accounts, merchant clearing &amp; fund transfers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsTransferModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-lg text-xs font-semibold"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#3097D1]" />
            <span>Transfer Funds</span>
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Total Consolidated Balance</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            ${totalLiquidity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">{paymentAccounts.length} active accounts</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Cash on Hand (Drawers)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            $
            {paymentAccounts
              .filter((a) => a.accountType === 'Cash')
              .reduce((s, a) => s + a.balance, 0)
              .toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Across store registers</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500">Bank &amp; Merchant Clearing</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            $
            {paymentAccounts
              .filter((a) => a.accountType !== 'Cash')
              .reduce((s, a) => s + a.balance, 0)
              .toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Checking &amp; card settlement</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 w-fit">
        <button
          onClick={() => setActiveSubTab('accounts')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
            activeSubTab === 'accounts' ? 'bg-[#3097D1] text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Accounts List
        </button>
        <button
          onClick={() => setActiveSubTab('cashflow')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
            activeSubTab === 'cashflow' ? 'bg-[#3097D1] text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Cash Flow &amp; Account Ledger
        </button>
      </div>

      {activeSubTab === 'accounts' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Account Name</th>
                <th className="py-3 px-4 font-semibold">Account No.</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Note</th>
                <th className="py-3 px-4 font-semibold text-right">Opening Bal</th>
                <th className="py-3 px-4 font-semibold text-right">Current Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paymentAccounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-[#3097D1]" />
                    <span>{acc.name}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">{acc.accountNumber}</td>
                  <td className="py-3 px-4 text-slate-700">{acc.accountType}</td>
                  <td className="py-3 px-4 text-slate-500">{acc.note || '-'}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                    ${acc.openingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                    ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeSubTab === 'cashflow' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Account</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Reference</th>
                <th className="py-3 px-4 font-semibold">Description</th>
                <th className="py-3 px-4 font-semibold text-right">Credit</th>
                <th className="py-3 px-4 font-semibold text-right">Debit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accountTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-600 tabular-nums">{tx.date}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{tx.accountName}</td>
                  <td className="py-3 px-4 text-slate-600">{tx.subType}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">{tx.reference}</td>
                  <td className="py-3 px-4 text-slate-700">{tx.description}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                    {tx.type === 'credit' ? `+$${tx.amount.toFixed(2)}` : '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700 tabular-nums">
                    {tx.type === 'debit' ? `-$${tx.amount.toFixed(2)}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Account Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Create Payment Account</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddAccount} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Reserve Treasury Savings"
                  value={newAcc.name}
                  onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                  <input
                    type="text"
                    required
                    placeholder="BNK-8820"
                    value={newAcc.accountNumber}
                    onChange={(e) => setNewAcc({ ...newAcc, accountNumber: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={newAcc.accountType}
                    onChange={(e) => setNewAcc({ ...newAcc, accountType: e.target.value as PaymentAccount['accountType'] })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  >
                    <option value="Bank">Bank</option>
                    <option value="Cash">Cash</option>
                    <option value="Mobile Money">Mobile Money</option>
                    <option value="Merchant Settlement">Merchant Settlement</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Opening Balance ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={newAcc.openingBalance}
                  onChange={(e) => setNewAcc({ ...newAcc, openingBalance: parseFloat(e.target.value) || 0 })}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Note</label>
                <input
                  type="text"
                  value={newAcc.note}
                  onChange={(e) => setNewAcc({ ...newAcc, note: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 rounded-lg font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#3097D1] text-white rounded-lg font-semibold"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fund Transfer Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Inter-Account Fund Transfer</h3>
              <button onClick={() => setIsTransferModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleTransfer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">From Account</label>
                <select
                  value={transferForm.fromId}
                  onChange={(e) => setTransferForm({ ...transferForm, fromId: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                >
                  {paymentAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} (${a.balance.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">To Account</label>
                <select
                  value={transferForm.toId}
                  onChange={(e) => setTransferForm({ ...transferForm, toId: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                >
                  {paymentAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} (${a.balance.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={transferForm.amount}
                  onChange={(e) => setTransferForm({ ...transferForm, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Note</label>
                <input
                  type="text"
                  value={transferForm.note}
                  onChange={(e) => setTransferForm({ ...transferForm, note: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 rounded-lg font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#3097D1] text-white rounded-lg font-semibold"
                >
                  Execute Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
