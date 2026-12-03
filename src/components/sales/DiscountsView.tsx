import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { Tag, Plus, X, CheckCircle2, PauseCircle } from 'lucide-react';

export const DiscountsView: React.FC = () => {
  const { discountRules, addDiscountRule, toggleDiscountRule } = useStore();
  const [isNewOpen, setIsNewOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    code: '',
    discountPercent: 10,
    category: 'All',
    branchId: 'all',
    startsAt: new Date().toISOString().slice(0, 10),
    endsAt: '2026-12-31',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.code) return;
    addDiscountRule({
      ...form,
      code: form.code.trim().toUpperCase(),
      active: true,
    });
    setForm({
      name: '',
      code: '',
      discountPercent: 10,
      category: 'All',
      branchId: 'all',
      startsAt: new Date().toISOString().slice(0, 10),
      endsAt: '2026-12-31',
    });
    setIsNewOpen(false);
  };

  return (
    <div className="flex-1 p-6 space-y-5 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Discounts &amp; Promotional Campaigns
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure promo codes and category-wide discounts active in POS checkout
          </p>
        </div>
        <button
          onClick={() => setIsNewOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Add Promotion</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4 font-semibold">Campaign Name</th>
              <th className="py-3 px-4 font-semibold">Promo Code</th>
              <th className="py-3 px-4 font-semibold text-right">Discount</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold">Location Scope</th>
              <th className="py-3 px-4 font-semibold">Validity</th>
              <th className="py-3 px-4 font-semibold text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {discountRules.map((rule) => {
              const branchLabel =
                rule.branchId === 'all'
                  ? 'All Branches'
                  : INITIAL_BRANCHES.find((b) => b.id === rule.branchId)?.code || rule.branchId;
              return (
                <tr key={rule.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-[#3097D1]" />
                    <span>{rule.name}</span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-700 dark:text-indigo-400">
                    {rule.code}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums dark:text-white">
                    {rule.discountPercent}%
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{rule.category}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{branchLabel}</td>
                  <td className="py-3 px-4 text-slate-500 tabular-nums">
                    {rule.startsAt} to {rule.endsAt}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => toggleDiscountRule(rule.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold ${
                        rule.active
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {rule.active ? <CheckCircle2 className="w-3 h-3" /> : <PauseCircle className="w-3 h-3" />}
                      <span>{rule.active ? 'Active' : 'Paused'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isNewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">New Discount Campaign</h3>
              <button onClick={() => setIsNewOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Campaign Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekend Flash Sale"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Promo Code</label>
                  <input
                    type="text"
                    required
                    placeholder="WEEKEND15"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Discount (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={form.discountPercent}
                    onChange={(e) => setForm({ ...form, discountPercent: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Starts At</label>
                  <input
                    type="date"
                    value={form.startsAt}
                    onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ends At</label>
                  <input
                    type="date"
                    value={form.endsAt}
                    onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 rounded-lg font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#3097D1] text-white rounded-lg font-semibold"
                >
                  Save Promotion
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
