import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { RepairTicket } from '../../types';
import {
  Wrench,
  Plus,
  Search,
  CheckCircle2,
  X,
  ArrowRight,
  User,
  Cpu,
} from 'lucide-react';

const REPAIR_STAGES: RepairTicket['status'][] = [
  'Received',
  'Diagnosing',
  'In Repair',
  'Ready',
  'Delivered',
];

export const RepairsView: React.FC = () => {
  const {
    repairTickets,
    addRepairTicket,
    updateRepairStatus,
    customers,
    products,
    employees,
    activeBranchId,
    businessSettings,
  } = useStore();

  const currency = businessSettings.currencySymbol || '$';

  const [statusFilter, setStatusFilter] = useState<'All' | RepairTicket['status']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // New Ticket Form
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [deviceModel, setDeviceModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [technician, setTechnician] = useState(employees[0]?.name || 'Service Tech');
  const [laborFee, setLaborFee] = useState<number>(45);
  const [selectedPartSku, setSelectedPartSku] = useState<string>('');
  const [selectedPartQty, setSelectedPartQty] = useState<number>(1);

  const filteredTickets = repairTickets.filter((t) => {
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      t.ticketNumber.toLowerCase().includes(q) ||
      t.customerName.toLowerCase().includes(q) ||
      t.deviceModel.toLowerCase().includes(q) ||
      t.serialNumber.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === selectedCustomerId);
    if (!cust || !deviceModel.trim()) return;

    const partProd = products.find((p) => p.sku === selectedPartSku);
    const partsUsed = partProd
      ? [
          {
            sku: partProd.sku,
            name: partProd.name,
            quantity: selectedPartQty,
            unitPrice: partProd.price,
          },
        ]
      : [];

    const partsTotal = partsUsed.reduce((s, p) => s + p.quantity * p.unitPrice, 0);

    addRepairTicket({
      customerId: cust.id,
      customerName: cust.name,
      customerPhone: cust.phone,
      branchId: activeBranchId,
      deviceModel: deviceModel.trim(),
      serialNumber: serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
      issueDescription: issueDescription.trim() || 'Hardware inspection requested',
      technician,
      partsUsed,
      laborFee,
      totalCost: Number((laborFee + partsTotal).toFixed(2)),
      status: 'Received',
    });

    setIsNewModalOpen(false);
    setDeviceModel('');
    setSerialNumber('');
    setIssueDescription('');
    setSelectedPartSku('');
  };

  const getNextStage = (current: RepairTicket['status']): RepairTicket['status'] | null => {
    const idx = REPAIR_STAGES.indexOf(current);
    return idx >= 0 && idx < REPAIR_STAGES.length - 1 ? REPAIR_STAGES[idx + 1] : null;
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Repairs, Diagnostics &amp; Service Jobs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track device intake, serial numbers, spare parts stock deduction &amp; technician repair status
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Repair Job</span>
        </button>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {REPAIR_STAGES.map((stage) => {
          const count = repairTickets.filter((t) => t.status === stage).length;
          return (
            <button
              key={stage}
              onClick={() => setStatusFilter(statusFilter === stage ? 'All' : stage)}
              className={`p-3.5 rounded-xl border text-left transition-colors ${
                statusFilter === stage
                  ? 'bg-[#152c4d] text-white border-[#152c4d]'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white hover:border-[#3097D1]'
              }`}
            >
              <div className="text-[11px] font-semibold opacity-75">{stage}</div>
              <div className="text-xl font-bold tabular-nums mt-0.5">{count}</div>
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search job #, customer, device model, serial #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
          />
        </div>
        {statusFilter !== 'All' && (
          <button
            onClick={() => setStatusFilter('All')}
            className="text-xs font-semibold text-[#3097D1] hover:underline"
          >
            Clear Stage Filter ({statusFilter})
          </button>
        )}
      </div>

      {/* Repair Jobs Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
              <tr>
                <th className="py-3 px-4">Job #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Device &amp; Serial</th>
                <th className="py-3 px-4">Issue &amp; Parts</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4 text-right">Estimate</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTickets.map((ticket) => {
                const nextStage = getNextStage(ticket.status);
                return (
                  <tr key={ticket.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                      <div>{ticket.ticketNumber}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{ticket.createdAt}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{ticket.customerName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{ticket.customerPhone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{ticket.deviceModel}</div>
                      <div className="text-[11px] font-mono text-slate-400">{ticket.serialNumber}</div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="text-slate-700 dark:text-slate-300 truncate">{ticket.issueDescription}</div>
                      {ticket.partsUsed.length > 0 && (
                        <div className="text-[10px] text-[#3097D1] font-medium mt-0.5">
                          Parts: {ticket.partsUsed.map((p) => `${p.quantity}x ${p.name}`).join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" /> {ticket.technician}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {currency}{ticket.totalCost.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          ticket.status === 'Delivered'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ticket.status === 'Ready'
                            ? 'text-[#3097D1]'
                            : ticket.status === 'In Repair'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {ticket.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {nextStage ? (
                        <button
                          onClick={() => updateRepairStatus(ticket.id, nextStage)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 dark:bg-[#3097D1] text-white rounded-lg text-[11px] font-semibold hover:opacity-90"
                        >
                          <span>Move to {nextStage}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Handed Over
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredTickets.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No repair tickets matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Repair Ticket Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#5cc0ff]" />
                <span>Log New Service / Repair Job</span>
              </h3>
              <button onClick={() => setIsNewModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Customer *
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assigned Technician
                  </label>
                  <select
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>
                        {emp.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Device / Hardware Model *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Zebra DS2208 / POS Printer"
                    value={deviceModel}
                    onChange={(e) => setDeviceModel(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Serial Number
                  </label>
                  <input
                    type="text"
                    placeholder="SN-884012"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Diagnostic Issue Description *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Describe fault or repair scope..."
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Spare Part / Inventory Item (Optional)
                  </label>
                  <select
                    value={selectedPartSku}
                    onChange={(e) => setSelectedPartSku(e.target.value)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                  >
                    <option value="">No spare part (Labor only)</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.sku}>
                        {p.name} ({currency}{p.price.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Labor Fee ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={laborFee}
                    onChange={(e) => setLaborFee(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
              </div>

              {selectedPartSku && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Spare Part Qty (Deducts Stock)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={selectedPartQty}
                    onChange={(e) => setSelectedPartQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-28 p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
              )}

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
                  className="px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold flex items-center gap-1.5"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Create Repair Ticket</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
