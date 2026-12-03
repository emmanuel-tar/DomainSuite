import React, { useMemo, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { Employee, ShiftAttendanceRecord } from '../../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Activity,
  ShoppingBag,
  CalendarCheck,
  Award,
  Search,
  ArrowUpDown,
  Clock,
  Play,
  Square,
  Plus,
  X,
  UserCheck,
  Receipt,
} from 'lucide-react';

type PeriodFilter = 'today' | '7d' | '30d' | 'all';
type ChartMetric = 'tph' | 'basket' | 'attendance';
type SortField = 'tph' | 'basket' | 'attendance' | 'revenue';

interface CashierMetricsRow {
  employee: Employee;
  branchShort: string;
  transactionsCount: number;
  returnedCount: number;
  totalRevenue: number;
  totalItems: number;
  workedHours: number;
  scheduledHours: number;
  transactionsPerHour: number;
  itemsPerHour: number;
  avgBasketSize: number;
  avgItemsPerBasket: number;
  totalShifts: number;
  attendedShifts: number;
  onTimeShifts: number;
  lateShifts: number;
  absentShifts: number;
  shiftAttendanceRate: number;
  punctualityRate: number;
}

export const CashierPerformanceTab: React.FC = () => {
  const {
    employees,
    transactions,
    shiftAttendance,
    toggleEmployeeClockIn,
    logShiftAttendance,
    businessSettings,
  } = useStore();

  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('7d');
  const [staffScope, setStaffScope] = useState<'cashiers' | 'all_pos'>('cashiers');
  const [searchQuery, setSearchQuery] = useState('');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('tph');
  const [sortField, setSortField] = useState<SortField>('tph');
  const [sortDesc, setSortDesc] = useState<boolean>(true);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('emp-1');

  // Manual Attendance Log Modal
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logForm, setLogForm] = useState<{
    employeeId: string;
    date: string;
    shiftWindow: string;
    workedHours: number;
    status: ShiftAttendanceRecord['status'];
    lateMinutes: number;
    notes: string;
  }>({
    employeeId: 'emp-1',
    date: new Date().toISOString().slice(0, 10),
    shiftWindow: '08:00 - 16:00',
    workedHours: 8,
    status: 'on_time',
    lateMinutes: 0,
    notes: '',
  });

  // Determine date cutoff anchored on current date (2026-12-03 in runtime or latest timestamp)
  const { periodStartIso, todayStr } = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    if (periodFilter === 'today') {
      return { periodStartIso: today, todayStr: today };
    }
    if (periodFilter === '7d') {
      const d = new Date(now.getTime() - 7 * 86400000);
      return { periodStartIso: d.toISOString().slice(0, 10), todayStr: today };
    }
    if (periodFilter === '30d') {
      const d = new Date(now.getTime() - 30 * 86400000);
      return { periodStartIso: d.toISOString().slice(0, 10), todayStr: today };
    }
    return { periodStartIso: '1970-01-01', todayStr: today };
  }, [periodFilter]);

  const scopedEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (branchFilter !== 'all' && emp.branchId !== branchFilter) return false;
      if (staffScope === 'cashiers') {
        return emp.role === 'Cashier';
      }
      return emp.role === 'Cashier' || emp.role === 'Store Manager' || emp.role === 'Supervisor';
    });
  }, [employees, branchFilter, staffScope]);

  const scopedTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (branchFilter !== 'all' && tx.branchId !== branchFilter) return false;
      const txDate = tx.timestamp.slice(0, 10);
      if (periodFilter === 'today') return txDate === todayStr;
      return txDate >= periodStartIso;
    });
  }, [transactions, branchFilter, periodFilter, periodStartIso, todayStr]);

  const scopedAttendance = useMemo(() => {
    return shiftAttendance.filter((rec) => {
      if (branchFilter !== 'all' && rec.branchId !== branchFilter) return false;
      if (periodFilter === 'today') return rec.date === todayStr;
      return rec.date >= periodStartIso;
    });
  }, [shiftAttendance, branchFilter, periodFilter, periodStartIso, todayStr]);

  // Build per-cashier performance rows
  const cashierRows: CashierMetricsRow[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const rows = scopedEmployees
      .filter((emp) => {
        if (!q) return true;
        const branchName = INITIAL_BRANCHES.find((b) => b.id === emp.branchId)?.name || '';
        return emp.name.toLowerCase().includes(q) || branchName.toLowerCase().includes(q);
      })
      .map((emp) => {
        const branchShort =
          INITIAL_BRANCHES.find((b) => b.id === emp.branchId)?.name.split(' - ')[0] || emp.branchId;

        const empTxs = scopedTransactions.filter(
          (t) => t.cashierId === emp.id || t.cashierName === emp.name
        );
        const validTxs = empTxs.filter((t) => t.status !== 'returned');
        const returnedCount = empTxs.filter((t) => t.status === 'returned').length;

        const transactionsCount = validTxs.length;
        const totalRevenue = validTxs.reduce((sum, t) => sum + t.total, 0);
        const totalItems = validTxs.reduce(
          (sum, t) => sum + t.items.reduce((itemSum, it) => itemSum + it.quantity, 0),
          0
        );

        const empAttendance = scopedAttendance.filter((a) => a.employeeId === emp.id);
        const nonFutureShifts = empAttendance.filter((a) => a.status !== 'scheduled');
        const attendedShifts = nonFutureShifts.filter(
          (a) => a.status === 'on_time' || a.status === 'late' || a.status === 'in_progress'
        );
        const onTimeShifts = nonFutureShifts.filter(
          (a) => a.status === 'on_time' || (a.status === 'in_progress' && a.lateMinutes === 0)
        ).length;
        const lateShifts = nonFutureShifts.filter(
          (a) => a.status === 'late' || (a.status === 'in_progress' && a.lateMinutes > 0)
        ).length;
        const absentShifts = nonFutureShifts.filter((a) => a.status === 'absent').length;

        const workedHours = empAttendance.reduce((sum, a) => sum + a.workedHours, 0);
        const scheduledHours = empAttendance.reduce((sum, a) => sum + a.scheduledHours, 0);

        const effectiveHours = workedHours > 0 ? workedHours : emp.status === 'clocked_in' ? 4 : 0;
        const transactionsPerHour =
          effectiveHours > 0 ? transactionsCount / effectiveHours : transactionsCount;
        const itemsPerHour = effectiveHours > 0 ? totalItems / effectiveHours : totalItems;
        const avgBasketSize = transactionsCount > 0 ? totalRevenue / transactionsCount : 0;
        const avgItemsPerBasket = transactionsCount > 0 ? totalItems / transactionsCount : 0;

        const shiftAttendanceRate =
          nonFutureShifts.length > 0
            ? (attendedShifts.length / nonFutureShifts.length) * 100
            : emp.status === 'clocked_in'
            ? 100
            : 0;
        const punctualityRate =
          attendedShifts.length > 0 ? (onTimeShifts / attendedShifts.length) * 100 : 100;

        return {
          employee: emp,
          branchShort,
          transactionsCount,
          returnedCount,
          totalRevenue,
          totalItems,
          workedHours: effectiveHours,
          scheduledHours,
          transactionsPerHour,
          itemsPerHour,
          avgBasketSize,
          avgItemsPerBasket,
          totalShifts: nonFutureShifts.length,
          attendedShifts: attendedShifts.length,
          onTimeShifts,
          lateShifts,
          absentShifts,
          shiftAttendanceRate,
          punctualityRate,
        };
      });

    rows.sort((a, b) => {
      const valA =
        sortField === 'tph'
          ? a.transactionsPerHour
          : sortField === 'basket'
          ? a.avgBasketSize
          : sortField === 'attendance'
          ? a.shiftAttendanceRate
          : a.totalRevenue;
      const valB =
        sortField === 'tph'
          ? b.transactionsPerHour
          : sortField === 'basket'
          ? b.avgBasketSize
          : sortField === 'attendance'
          ? b.shiftAttendanceRate
          : b.totalRevenue;
      return sortDesc ? valB - valA : valA - valB;
    });

    return rows;
  }, [scopedEmployees, scopedTransactions, scopedAttendance, searchQuery, sortField, sortDesc]);

  // Keep selected employee valid
  const activeDetailRow = useMemo(() => {
    return (
      cashierRows.find((r) => r.employee.id === selectedEmployeeId) ||
      cashierRows[0] ||
      null
    );
  }, [cashierRows, selectedEmployeeId]);

  // Team KPI Summaries
  const teamSummary = useMemo(() => {
    const totalTx = cashierRows.reduce((s, r) => s + r.transactionsCount, 0);
    const totalRev = cashierRows.reduce((s, r) => s + r.totalRevenue, 0);
    const totalItems = cashierRows.reduce((s, r) => s + r.totalItems, 0);
    const totalHrs = cashierRows.reduce((s, r) => s + r.workedHours, 0);
    const totalShifts = cashierRows.reduce((s, r) => s + r.totalShifts, 0);
    const attendedShifts = cashierRows.reduce((s, r) => s + r.attendedShifts, 0);
    const onTimeShifts = cashierRows.reduce((s, r) => s + r.onTimeShifts, 0);

    const avgTph = totalHrs > 0 ? totalTx / totalHrs : 0;
    const avgBasket = totalTx > 0 ? totalRev / totalTx : 0;
    const avgItemsPerTx = totalTx > 0 ? totalItems / totalTx : 0;
    const attendanceRate = totalShifts > 0 ? (attendedShifts / totalShifts) * 100 : 100;
    const punctualityRate = attendedShifts > 0 ? (onTimeShifts / attendedShifts) * 100 : 100;

    const topLeader = [...cashierRows].sort(
      (a, b) =>
        b.transactionsPerHour * 40 +
        b.avgBasketSize * 0.4 +
        b.shiftAttendanceRate * 0.5 -
        (a.transactionsPerHour * 40 + a.avgBasketSize * 0.4 + a.shiftAttendanceRate * 0.5)
    )[0];

    return {
      totalTx,
      totalRev,
      totalHrs,
      avgTph,
      avgBasket,
      avgItemsPerTx,
      attendanceRate,
      punctualityRate,
      attendedShifts,
      totalShifts,
      topLeader,
    };
  }, [cashierRows]);

  // Comparison chart data
  const comparisonChartData = useMemo(() => {
    return cashierRows.map((r) => ({
      name: r.employee.name.split(' ')[0],
      fullName: r.employee.name,
      tph: Number(r.transactionsPerHour.toFixed(2)),
      basket: Number(r.avgBasketSize.toFixed(2)),
      attendance: Number(r.shiftAttendanceRate.toFixed(1)),
      onTime: r.onTimeShifts,
      late: r.lateShifts,
      absent: r.absentShifts,
    }));
  }, [cashierRows]);

  // Hourly throughput & basket trend (for selected cashier or team)
  const hourlyTrendData = useMemo(() => {
    const targetId = activeDetailRow?.employee.id;
    const bucketMap = new Map<number, { txCount: number; revenue: number }>();
    for (let h = 7; h <= 18; h++) {
      bucketMap.set(h, { txCount: 0, revenue: 0 });
    }

    scopedTransactions.forEach((tx) => {
      if (targetId && tx.cashierId !== targetId && tx.cashierName !== activeDetailRow?.employee.name) {
        return;
      }
      const hour = new Date(tx.timestamp).getUTCHours();
      const clampedHour = Math.min(18, Math.max(7, hour));
      const cur = bucketMap.get(clampedHour) || { txCount: 0, revenue: 0 };
      cur.txCount += 1;
      cur.revenue += tx.total;
      bucketMap.set(clampedHour, cur);
    });

    return Array.from(bucketMap.entries()).map(([hour, data]) => ({
      hour: `${String(hour).padStart(2, '0')}:00`,
      transactions: data.txCount,
      avgBasket: data.txCount > 0 ? Number((data.revenue / data.txCount).toFixed(2)) : 0,
    }));
  }, [scopedTransactions, activeDetailRow]);

  const activeDetailAttendance = useMemo(() => {
    if (!activeDetailRow) return [];
    return scopedAttendance
      .filter((a) => a.employeeId === activeDetailRow.employee.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [scopedAttendance, activeDetailRow]);

  const activeDetailTransactions = useMemo(() => {
    if (!activeDetailRow) return [];
    return scopedTransactions
      .filter(
        (t) =>
          t.cashierId === activeDetailRow.employee.id ||
          t.cashierName === activeDetailRow.employee.name
      )
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [scopedTransactions, activeDetailRow]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDesc((prev) => !prev);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  };

  const handleSaveManualAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((em) => em.id === logForm.employeeId);
    if (!emp) return;
    logShiftAttendance({
      employeeId: emp.id,
      employeeName: emp.name,
      branchId: emp.branchId,
      date: logForm.date,
      shiftWindow: logForm.shiftWindow,
      scheduledHours: 8,
      workedHours: logForm.status === 'absent' ? 0 : logForm.workedHours,
      clockInTime: logForm.status === 'absent' ? undefined : '08:00 AM',
      clockOutTime:
        logForm.status === 'on_time' || logForm.status === 'late' ? '04:00 PM' : undefined,
      status: logForm.status,
      lateMinutes: logForm.status === 'late' ? Math.max(1, logForm.lateMinutes) : 0,
      notes: logForm.notes.trim() || undefined,
    });
    setIsLogModalOpen(false);
  };

  const currency = businessSettings.currencySymbol || '$';
  const isDark = Boolean(businessSettings.darkMode);
  const axisTickColor = isDark ? '#94a3b8' : '#64748b';
  const gridStrokeColor = isDark ? '#1e293b' : '#e2e8f0';

  return (
    <div className="space-y-5">
      {/* Control & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Period Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: '30 Days' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriodFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  periodFilter === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Staff Scope Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setStaffScope('cashiers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                staffScope === 'cashiers'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Cashiers Only
            </button>
            <button
              type="button"
              onClick={() => setStaffScope('all_pos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                staffScope === 'all_pos'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Include Managers
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-label="Filter cashiers by branch"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Branches ({INITIAL_BRANCHES.length})</option>
            {INITIAL_BRANCHES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name.split(' - ')[0]} ({b.code})
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search cashier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs w-44 text-slate-800 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setLogForm((prev) => ({
                ...prev,
                employeeId: activeDetailRow?.employee.id || employees[0]?.id || 'emp-1',
              }));
              setIsLogModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-[#3097D1] dark:hover:bg-[#2580b5] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Shift Attendance</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Transactions per Hour</span>
            <Activity className="w-4 h-4 text-[#3097D1]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
            {teamSummary.avgTph.toFixed(2)} <span className="text-xs font-semibold text-slate-400">tx/hr</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {teamSummary.totalTx} checkouts · {teamSummary.totalHrs.toFixed(1)} register hrs
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Average Basket Size</span>
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
            {currency}{teamSummary.avgBasket.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {teamSummary.avgItemsPerTx.toFixed(1)} units/basket · {currency}{teamSummary.totalRev.toFixed(2)} gross
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Shift Attendance</span>
            <CalendarCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
            {teamSummary.attendanceRate.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {teamSummary.attendedShifts}/{teamSummary.totalShifts} shifts worked · {teamSummary.punctualityRate.toFixed(0)}% on-time
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Leading Cashier</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          {teamSummary.topLeader ? (
            <>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {teamSummary.topLeader.employee.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {teamSummary.topLeader.branchShort} · {teamSummary.topLeader.shiftAttendanceRate.toFixed(0)}% attendance
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-400">No cashier data in scope</div>
          )}
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 1: Cashier KPI Benchmark Comparison */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cashier Performance Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Compare throughput speed, basket value, and attendance across active cashiers
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
              {(
                [
                  { id: 'tph', label: 'Tx / Hour' },
                  { id: 'basket', label: 'Avg Basket' },
                  { id: 'attendance', label: 'Attendance %' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMetric(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    chartMetric === m.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            {comparisonChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No cashiers match the active filters.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: axisTickColor }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    unit={chartMetric === 'attendance' ? '%' : ''}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => {
                      if (chartMetric === 'basket') return [`${currency}${value.toFixed(2)}`, 'Avg Basket'];
                      if (chartMetric === 'attendance') return [`${value.toFixed(1)}%`, 'Shift Attendance'];
                      return [`${value.toFixed(2)} tx/hr`, 'Transactions / Hr'];
                    }}
                  />
                  <ReferenceLine
                    y={
                      chartMetric === 'tph'
                        ? Number(teamSummary.avgTph.toFixed(2))
                        : chartMetric === 'basket'
                        ? Number(teamSummary.avgBasket.toFixed(2))
                        : Number(teamSummary.attendanceRate.toFixed(1))
                    }
                    stroke="#64748b"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Team Avg',
                      position: 'right',
                      fill: axisTickColor,
                      fontSize: 10,
                    }}
                  />
                  <Bar
                    dataKey={chartMetric}
                    name={
                      chartMetric === 'tph'
                        ? 'Transactions / Hr'
                        : chartMetric === 'basket'
                        ? 'Avg Basket Size'
                        : 'Shift Attendance %'
                    }
                    fill={
                      chartMetric === 'tph'
                        ? '#3097D1'
                        : chartMetric === 'basket'
                        ? '#16a34a'
                        : '#4f46e5'
                    }
                    radius={[6, 6, 0, 0]}
                    maxBarSize={54}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Hourly Checkout Throughput & Basket Size */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Hourly Pace · {activeDetailRow ? activeDetailRow.employee.name : 'Team'}
            </h3>
            <p className="text-xs text-slate-500">
              Checkout count and average basket value by shift hour
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={hourlyTrendData} margin={{ top: 10, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: axisTickColor }} />
                <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11, fill: axisTickColor }} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: axisTickColor }}
                  tickFormatter={(v) => `${currency}${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="transactions"
                  name="Checkouts"
                  fill="#3097D1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgBasket"
                  name={`Avg Basket (${currency})`}
                  stroke="#d97706"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Shift Attendance & Punctuality Stacked Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Shift Attendance &amp; Punctuality Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              On-time shifts, late arrivals, and absences recorded across scheduled shifts
            </p>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Overall Team Punctuality: <span className="font-bold text-slate-900 dark:text-white">{teamSummary.punctualityRate.toFixed(1)}%</span>
          </div>
        </div>

        <div className="h-52 w-full">
          {comparisonChartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No shift attendance data available for this selection.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: axisTickColor }} />
                <YAxis type="category" dataKey="fullName" width={120} tick={{ fontSize: 12, fill: axisTickColor }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="onTime" stackId="shifts" name="On-Time Shifts" fill="#16a34a" barSize={20} />
                <Bar dataKey="late" stackId="shifts" name="Late Arrivals" fill="#d97706" barSize={20} />
                <Bar
                  dataKey="absent"
                  stackId="shifts"
                  name="Absent / Missed"
                  fill="#dc2626"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Cashier Performance Scorecard Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Cashier Performance Scorecard
            </h3>
            <p className="text-xs text-slate-500">
              Select a cashier row to inspect shift attendance logs and recent POS receipts
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Showing {cashierRows.length} staff member(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold text-[11px]">
              <tr>
                <th className="py-3 px-4">Cashier &amp; Branch</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('tph')}
                    className="inline-flex items-center gap-1 font-bold hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Transactions / Hr</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('basket')}
                    className="inline-flex items-center gap-1 font-bold hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Avg Basket Size</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('attendance')}
                    className="inline-flex items-center gap-1 font-bold hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Shift Attendance</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('revenue')}
                    className="inline-flex items-center gap-1 font-bold hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Total Sales</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Duty &amp; Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {cashierRows.map((row) => {
                const isSelected = activeDetailRow?.employee.id === row.employee.id;
                const isClockedIn = row.employee.status === 'clocked_in';
                const attendanceColor =
                  row.shiftAttendanceRate >= 95
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : row.shiftAttendanceRate >= 80
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-700 dark:text-rose-400';

                return (
                  <tr
                    key={row.employee.id}
                    onClick={() => setSelectedEmployeeId(row.employee.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-50/70 dark:bg-sky-950/30'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{row.employee.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.employee.role} · {row.branchShort} ·{' '}
                        <span className={isClockedIn ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                          {isClockedIn ? 'Clocked In' : 'Off Duty'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-mono font-bold text-slate-900 dark:text-white">
                        {row.transactionsPerHour.toFixed(2)} tx/hr
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.transactionsCount} tx / {row.workedHours.toFixed(1)}h
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-mono font-bold text-slate-900 dark:text-white">
                        {currency}{row.avgBasketSize.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.avgItemsPerBasket.toFixed(1)} items/basket
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className={`font-mono font-bold ${attendanceColor}`}>
                        {row.shiftAttendanceRate.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.attendedShifts}/{row.totalShifts} shifts · {row.lateShifts} late · {row.absentShifts} absent
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {currency}{row.totalRevenue.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedEmployeeId(row.employee.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap ${
                            isSelected
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleEmployeeClockIn(row.employee.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
                            isClockedIn
                              ? 'bg-rose-600 hover:bg-rose-700 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {isClockedIn ? <Square className="w-2.5 h-2.5 fill-current" /> : <Play className="w-2.5 h-2.5 fill-current" />}
                          <span>{isClockedIn ? 'Clock Out' : 'Clock In'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {cashierRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No cashiers match the active search or branch filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cashier Drill-Down Detail Split */}
      {activeDetailRow && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Shift Attendance Ledger for Selected Cashier */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Shift Attendance Log · {activeDetailRow.employee.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {activeDetailRow.onTimeShifts} on-time · {activeDetailRow.lateShifts} late · {activeDetailRow.absentShifts} absent
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                {activeDetailRow.workedHours.toFixed(1)} hrs worked
              </span>
            </div>

            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Date</th>
                    <th className="py-2.5 px-4 font-semibold">Shift Window</th>
                    <th className="py-2.5 px-4 font-semibold">Clock In / Out</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Hours</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeDetailAttendance.map((att) => {
                    const statusLabel =
                      att.status === 'on_time'
                        ? 'On Time'
                        : att.status === 'late'
                        ? `Late (${att.lateMinutes}m)`
                        : att.status === 'in_progress'
                        ? 'In Progress'
                        : att.status === 'absent'
                        ? 'Absent'
                        : 'Scheduled';
                    const statusColor =
                      att.status === 'on_time' || att.status === 'in_progress'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : att.status === 'late'
                        ? 'text-amber-700 dark:text-amber-400'
                        : att.status === 'absent'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-500';

                    return (
                      <tr key={att.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-mono tabular-nums">{att.date}</td>
                        <td className="py-2.5 px-4 tabular-nums text-slate-600 dark:text-slate-300">
                          {att.shiftWindow}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums">
                          {att.clockInTime ? `${att.clockInTime} – ${att.clockOutTime || 'Active'}` : 'No Punch'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {att.workedHours.toFixed(1)}h
                        </td>
                        <td className={`py-2.5 px-4 text-right font-semibold ${statusColor}`}>
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                  {activeDetailAttendance.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No shift attendance records logged in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* POS Receipts Handled by Selected Cashier */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#3097D1]" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    POS Checkout Log · {activeDetailRow.employee.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {activeDetailRow.transactionsCount} completed receipts · Avg {currency}{activeDetailRow.avgBasketSize.toFixed(2)}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                {activeDetailRow.totalItems} items sold
              </span>
            </div>

            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 text-[11px]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Receipt #</th>
                    <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Items</th>
                    <th className="py-2.5 px-4 font-semibold">Payment</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Basket Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeDetailTransactions.slice(0, 12).map((tx) => {
                    const qty = tx.items.reduce((s, it) => s + it.quantity, 0);
                    const method = tx.payments[0]?.method?.replace('_', ' ') || 'card';
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                          {tx.receiptNumber}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-500 tabular-nums">
                          {new Date(tx.timestamp).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{qty}</td>
                        <td className="py-2.5 px-4 capitalize text-slate-600 dark:text-slate-300">{method}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {currency}{tx.total.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                  {activeDetailTransactions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No POS transactions recorded for this cashier in the selected window.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Manual Shift Attendance Modal */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#5cc0ff]" />
                <h3 className="font-bold text-sm">Record Cashier Shift Attendance</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveManualAttendance} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Staff Member
                </label>
                <select
                  value={logForm.employeeId}
                  onChange={(e) => setLogForm({ ...logForm, employeeId: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Shift Date
                  </label>
                  <input
                    type="date"
                    required
                    value={logForm.date}
                    onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Shift Window
                  </label>
                  <input
                    type="text"
                    required
                    value={logForm.shiftWindow}
                    onChange={(e) => setLogForm({ ...logForm, shiftWindow: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Attendance Status
                  </label>
                  <select
                    value={logForm.status}
                    onChange={(e) =>
                      setLogForm({
                        ...logForm,
                        status: e.target.value as ShiftAttendanceRecord['status'],
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold"
                  >
                    <option value="on_time">On Time</option>
                    <option value="late">Late Arrival</option>
                    <option value="absent">Absent / Missed</option>
                    <option value="in_progress">In Progress</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {logForm.status === 'late' ? 'Late Minutes' : 'Worked Hours'}
                  </label>
                  {logForm.status === 'late' ? (
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={logForm.lateMinutes || 10}
                      onChange={(e) =>
                        setLogForm({ ...logForm, lateMinutes: parseInt(e.target.value) || 1 })
                      }
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono tabular-nums"
                    />
                  ) : (
                    <input
                      type="number"
                      min={0}
                      max={16}
                      step={0.5}
                      disabled={logForm.status === 'absent'}
                      value={logForm.status === 'absent' ? 0 : logForm.workedHours}
                      onChange={(e) =>
                        setLogForm({ ...logForm, workedHours: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono tabular-nums disabled:opacity-50"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Manager Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Covered morning rush at Flagship Till 1"
                  value={logForm.notes}
                  onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  Save Shift Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
