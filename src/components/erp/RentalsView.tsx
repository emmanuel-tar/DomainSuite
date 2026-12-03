import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { RentalOrder } from '../../types';
import {
  KeyRound,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  X,
} from 'lucide-react';

export const RentalsView: React.FC = () => {
  const {
    rentalOrders,
    addRentalOrder,
    returnRentalOrder,
    customers,
    activeBranchId,
    businessSettings,
  } = useStore();

  const currency = businessSettings.currencySymbol || '$';

  const [statusFilter, setStatusFilter] = useState<'All' | RentalOrder['status']>('All');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Form
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [assetName, setAssetName] = useState('');
  const [assetSerial, setAssetSerial] = useState('');
  const [dailyRate, setDailyRate] = useState<number>(25);
  const [depositAmount, setDepositAmount] = useState<number>(100);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');

  const filteredRentals = rentalOrders.filter(
    (r) => statusFilter === 'All' || r.status === statusFilter
  );

  const activeCount = rentalOrders.filter((r) => r.status === 'Active').length;
  const overdueCount = rentalOrders.filter((r) => r.status === 'Overdue').length;
  const depositsHeld = rentalOrders
    .filter((r) => r.status !== 'Returned')
    .reduce((s, r) => s + r.depositAmount, 0);

  const handleCreateRental = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === customerId);
    if (!cust || !assetName.trim()) return;

    addRentalOrder({
      customerId: cust.id,
      customerName: cust.name,
      branchId: activeBranchId,
      assetName: assetName.trim(),
      assetSerial: assetSerial.trim() || `AST-${Date.now().toString().slice(-5)}`,
      dailyRate,
      startDate,
      dueDate,
      depositAmount,
      status: 'Active',
      notes,
    });

    setIsNewModalOpen(false);
    setAssetName('');
    setAssetSerial('');
    setNotes('');
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Rentals, Equipment &amp; Asset Hire
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage serialized equipment hires, daily billing rates, security deposits &amp; overdue returns
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Rental Agreement</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Active Hires</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {activeCount}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Overdue Assets</div>
          <div className="text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums mt-1">
            {overdueCount}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Security Deposits Held</div>
          <div className="text-2xl font-bold text-[#3097D1] tabular-nums mt-1">
            {currency}{depositsHeld.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2">
        {(['All', 'Active', 'Overdue', 'Returned'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              statusFilter === st
                ? 'bg-[#152c4d] text-white border-[#152c4d]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Rental Orders Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
              <tr>
                <th className="py-3 px-4">Rental #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Asset &amp; Serial</th>
                <th className="py-3 px-4">Hire Window</th>
                <th className="py-3 px-4 text-right">Daily Rate</th>
                <th className="py-3 px-4 text-right">Deposit</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRentals.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                    {r.rentalNumber}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {r.customerName}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{r.assetName}</div>
                    <div className="text-[11px] font-mono text-slate-400">{r.assetSerial}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {r.startDate} → {r.dueDate}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {currency}{r.dailyRate.toFixed(2)}/day
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {currency}{r.depositAmount.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-semibold">
                    {r.status === 'Overdue' ? (
                      <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                        <AlertTriangle className="w-3.5 h-3.5" /> Overdue
                      </span>
                    ) : r.status === 'Returned' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Returned
                      </span>
                    ) : (
                      <span className="text-[#3097D1]">Active</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {r.status !== 'Returned' ? (
                      <button
                        onClick={() => returnRentalOrder(r.id)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold"
                      >
                        Mark Returned
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Deposit Released</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Rental Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#5cc0ff]" />
                <span>Create Asset Rental Agreement</span>
              </h3>
              <button onClick={() => setIsNewModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRental} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Customer *
                </label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Asset / Equipment Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Portable POS Terminal Kit"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Asset Serial #
                  </label>
                  <input
                    type="text"
                    placeholder="AST-4402"
                    value={assetSerial}
                    onChange={(e) => setAssetSerial(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Daily Rate ({currency})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Security Deposit ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Due Return Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold"
                >
                  Issue Rental
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
