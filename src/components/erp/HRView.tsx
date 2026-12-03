import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ShiftRoster } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { CashierPerformanceTab } from './CashierPerformanceTab';
import {
  UserCheck,
  DollarSign,
  Calendar,
  Play,
  Square,
  BarChart3,
} from 'lucide-react';

export const HRView: React.FC = () => {
  const { employees, toggleEmployeeClockIn, transactions, businessSettings } = useStore();

  const [activeTab, setActiveTab] = useState<'performance' | 'attendance' | 'roster' | 'payroll'>('performance');

  // Sample weekly shifts
  const [shifts] = useState<ShiftRoster[]>([
    {
      id: 'sh-1',
      employeeId: 'emp-1',
      employeeName: 'Alex Rivera',
      branchId: 'branch-1',
      date: '2026-08-28',
      startTime: '08:00 AM',
      endTime: '04:00 PM',
      role: 'Cashier (Terminal 1)',
      status: 'in_progress',
    },
    {
      id: 'sh-2',
      employeeId: 'emp-2',
      employeeName: 'Sophia Lindqvist',
      branchId: 'branch-1',
      date: '2026-08-28',
      startTime: '07:30 AM',
      endTime: '05:30 PM',
      role: 'Store Manager',
      status: 'in_progress',
    },
    {
      id: 'sh-3',
      employeeId: 'emp-4',
      employeeName: 'Rachel Green',
      branchId: 'branch-1',
      date: '2026-08-28',
      startTime: '08:15 AM',
      endTime: '04:15 PM',
      role: 'Inventory Specialist',
      status: 'in_progress',
    },
    {
      id: 'sh-4',
      employeeId: 'emp-3',
      employeeName: 'Carlos Mendez',
      branchId: 'branch-2',
      date: '2026-08-28',
      startTime: '09:00 AM',
      endTime: '05:00 PM',
      role: 'Cashier (Westside)',
      status: 'scheduled',
    },
  ]);

  // Compute live cashier sales for commission calculation
  const getCashierSales = (employeeName: string) => {
    return transactions
      .filter((t) => t.cashierName === employeeName)
      .reduce((sum, t) => sum + t.total, 0);
  };

  const totalPayrollEst = employees.reduce((sum, emp) => {
    const sales = getCashierSales(emp.name);
    const commission = sales * emp.salesCommissionRate;
    return sum + emp.baseSalary + commission;
  }, 0);

  const currency = businessSettings.currencySymbol || '$';

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            HR, Cashier Performance &amp; Attendance Roster
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track cashier checkout speed, basket value, terminal clock-ins, shift attendance &amp; sales commissions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-mono tabular-nums">
            Monthly Payroll Pool: {currency}{totalPayrollEst.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {[
          { id: 'performance', label: 'Cashier Performance Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
          { id: 'attendance', label: 'Terminal Attendance & Clock-In', icon: <UserCheck className="w-4 h-4" /> },
          { id: 'roster', label: 'Weekly Shift Schedule Roster', icon: <Calendar className="w-4 h-4" /> },
          { id: 'payroll', label: 'Automated Salary & Commissions', icon: <DollarSign className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as 'performance' | 'attendance' | 'roster' | 'payroll')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
              activeTab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 0: Visual Cashier Performance Dashboard */}
      {activeTab === 'performance' && <CashierPerformanceTab />}

      {/* TAB 1: Attendance & Clock In */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((emp) => {
            const isClockedIn = emp.status === 'clocked_in';
            const branch = INITIAL_BRANCHES.find((b) => b.id === emp.branchId);

            return (
              <div
                key={emp.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-700 dark:text-slate-200 text-sm">
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">{emp.name}</h4>
                        <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{emp.role}</p>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-bold uppercase ${
                        isClockedIn ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      {isClockedIn ? 'Clocked In' : 'Off Duty'}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex justify-between">
                      <span>Branch:</span>
                      <span className="font-semibold text-slate-800">{branch?.name.split(' - ')[0]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Hourly Rate:</span>
                      <span className="font-mono font-bold">${emp.hourlyRate.toFixed(2)}/hr</span>
                    </div>
                    {isClockedIn && emp.lastClockIn && (
                      <div className="flex justify-between text-emerald-800 font-semibold">
                        <span>Active Since:</span>
                        <span>{new Date(emp.lastClockIn).toLocaleTimeString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => toggleEmployeeClockIn(emp.id)}
                  className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all ${
                    isClockedIn
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {isClockedIn ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>Clock Out for Break / Day</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>Clock In at Terminal</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Shift Roster */}
      {activeTab === 'roster' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
              Active Weekly Shift Allocations
            </h3>
            <span className="text-[11px] text-slate-400">Roster for Week 35 (Aug 2026)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Role Assignment</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Scheduled Hours</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shifts.map((sh) => {
                  const branch = INITIAL_BRANCHES.find((b) => b.id === sh.branchId);
                  return (
                    <tr key={sh.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-slate-900">{sh.employeeName}</td>
                      <td className="py-3 px-4 text-slate-700">{sh.role}</td>
                      <td className="py-3 px-4 text-slate-500">{branch?.name.split(' - ')[0]}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{sh.date}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {sh.startTime} - {sh.endTime} (8.0 hrs)
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            sh.status === 'in_progress'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {sh.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Payroll & Commissions */}
      {activeTab === 'payroll' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                Staff Payroll & Performance Commission Calculator
              </h3>
              <p className="text-[11px] text-slate-400">Automated incentives based on live POS sales throughput</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4 text-right">Base Salary ($)</th>
                  <th className="py-3 px-4 text-right">POS Sales Handled ($)</th>
                  <th className="py-3 px-4 text-right">Commission Rate</th>
                  <th className="py-3 px-4 text-right">Incentive ($)</th>
                  <th className="py-3 px-4 text-right">Total Net Pay ($)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => {
                  const sales = getCashierSales(emp.name);
                  const commission = sales * emp.salesCommissionRate;
                  const totalPay = emp.baseSalary + commission;

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-slate-900">{emp.name}</td>
                      <td className="py-3 px-4 text-slate-600">{emp.role}</td>
                      <td className="py-3 px-4 text-right font-mono">${emp.baseSalary.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700">
                        ${sales.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500">
                        {(emp.salesCommissionRate * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                        +${commission.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-extrabold text-slate-900">
                        ${totalPay.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
