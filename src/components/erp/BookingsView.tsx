import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { Calendar, Plus, Clock, MapPin, Phone, X } from 'lucide-react';

export const BookingsView: React.FC = () => {
  const { bookings, addBooking, updateBookingStatus, customers, activeBranchId } = useStore();
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [isNewOpen, setIsNewOpen] = useState(false);

  const [form, setForm] = useState({
    customerId: customers[0]?.id || '',
    serviceOrTable: 'Wholesale Pickup Bay A',
    startTime: '2026-12-04 11:00',
    endTime: '2026-12-04 11:45',
    notes: '',
  });

  const filtered = bookings.filter((b) =>
    statusFilter === 'All' ? true : b.status === statusFilter
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === form.customerId) || customers[0];
    addBooking({
      customerId: cust?.id || 'walk-in',
      customerName: cust?.name || 'Walk-in Client',
      customerPhone: cust?.phone || '+1 (555) 000-0000',
      branchId: activeBranchId,
      serviceOrTable: form.serviceOrTable,
      startTime: form.startTime,
      endTime: form.endTime,
      status: 'Confirmed',
      notes: form.notes,
    });
    setIsNewOpen(false);
  };

  return (
    <div className="flex-1 p-6 space-y-5 overflow-y-auto bg-[#e8ecf0]/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Bookings &amp; Pickup Reservations</h1>
          <p className="text-xs text-slate-500">
            Schedule wholesale loading bay slots, consultation counters, and curbside pickup bookings
          </p>
        </div>
        <button
          onClick={() => setIsNewOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Booking</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 w-fit">
        {['All', 'Confirmed', 'Pending', 'Completed', 'Cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              statusFilter === st ? 'bg-[#3097D1] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Booking #</th>
              <th className="py-3 px-4 font-semibold">Customer</th>
              <th className="py-3 px-4 font-semibold">Location</th>
              <th className="py-3 px-4 font-semibold">Service / Bay</th>
              <th className="py-3 px-4 font-semibold">Time Slot</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((bk) => {
              const branch = INITIAL_BRANCHES.find((b) => b.id === bk.branchId);
              return (
                <tr key={bk.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900">{bk.bookingNumber}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{bk.customerName}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {bk.customerPhone}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{branch?.name.split(' - ')[0] || bk.branchId}</td>
                  <td className="py-3 px-4 font-medium text-slate-800">{bk.serviceOrTable}</td>
                  <td className="py-3 px-4 text-slate-600 tabular-nums">
                    <div>{bk.startTime}</div>
                    <div className="text-[10px] text-slate-400">to {bk.endTime}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-xs font-semibold ${
                        bk.status === 'Confirmed'
                          ? 'text-sky-700'
                          : bk.status === 'Completed'
                          ? 'text-emerald-700'
                          : bk.status === 'Pending'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {bk.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    {bk.status !== 'Completed' && bk.status !== 'Cancelled' && (
                      <>
                        <button
                          onClick={() => updateBookingStatus(bk.id, 'Completed')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => updateBookingStatus(bk.id, 'Cancelled')}
                          className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  No bookings found for the selected filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isNewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white w-full max-w-md rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Schedule New Booking</h3>
              <button onClick={() => setIsNewOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer</label>
                <select
                  value={form.customerId}
                  onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Service / Counter / Bay</label>
                <input
                  type="text"
                  required
                  value={form.serviceOrTable}
                  onChange={(e) => setForm({ ...form, serviceOrTable: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="text"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Time</label>
                  <input
                    type="text"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional preparation notes..."
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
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
                  Create Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
