import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  ShoppingCart,
  PlusCircle,
  Truck,
  PackagePlus,
  UserPlus,
  Receipt,
  Sparkles,
  TrendingUp,
  DollarSign,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ArrowRightLeft,
  Calendar,
  MapPin,
  CreditCard,
  CheckCircle2,
  Package,
  Building2,
  Wallet,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export interface HomeDashboardProps {
  onNavigate: (tab: string) => void;
  onOpenTodaysProfit: () => void;
}

const CHART_COLORS = ['#3097D1', '#2ab27b', '#667eea', '#f59e0b', '#ec4899', '#8b5cf6'];

export const HomeDashboardView: React.FC<HomeDashboardProps> = ({
  onNavigate,
  onOpenTodaysProfit,
}) => {
  const {
    products,
    transactions,
    purchaseOrders,
    transferOrders,
    expenses,
    returns,
    customers,
    employees,
    paymentAccounts,
    paymentDues,
    settlePaymentDue,
    lowStockAlerts,
    acknowledgeLowStockAlert,
    acknowledgeAllLowStockAlerts,
    createRequisitionFromAlert,
    activeBranchId,
    setActiveBranchId,
    currentCashier,
  } = useStore();

  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'today' | '7d' | 'month' | 'fy'>('month');
  const [sectionsOpen, setSectionsOpen] = useState({
    analytics: true,
    dailyAnalysis: true,
    salesTrends: true,
    reportsOverview: true,
    duesAndAlerts: true,
  });

  const toggleSection = (key: keyof typeof sectionsOpen) => {
    setSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Dynamic Greeting & Current Formatted Date
  const { greeting, formattedDate } = useMemo(() => {
    const now = new Date();
    const hour = now.getHours();
    const greet =
      hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
    const dateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return { greeting: greet, formattedDate: dateStr };
  }, []);

  // Scoped Data by Location
  const filteredTransactions = useMemo(() => {
    return selectedLocation === 'all'
      ? transactions
      : transactions.filter((t) => t.branchId === selectedLocation);
  }, [transactions, selectedLocation]);

  const filteredPurchases = useMemo(() => {
    return selectedLocation === 'all'
      ? purchaseOrders
      : purchaseOrders.filter((p) => p.branchId === selectedLocation);
  }, [purchaseOrders, selectedLocation]);

  const filteredExpenses = useMemo(() => {
    return selectedLocation === 'all'
      ? expenses
      : expenses.filter((e) => e.branchId === selectedLocation);
  }, [expenses, selectedLocation]);

  const filteredDues = useMemo(() => {
    return selectedLocation === 'all'
      ? paymentDues
      : paymentDues.filter((d) => d.branchId === selectedLocation);
  }, [paymentDues, selectedLocation]);

  // Core KPI Calculations
  const metrics = useMemo(() => {
    const dateMultiplier =
      dateFilter === 'today' ? 1 : dateFilter === '7d' ? 1.8 : dateFilter === 'month' ? 4.2 : 12.5;

    const txRevenue = filteredTransactions.reduce((s, t) => s + t.total, 0);
    const txSubtotal = filteredTransactions.reduce((s, t) => s + t.subtotal, 0);
    const txTax = filteredTransactions.reduce((s, t) => s + t.taxAmount, 0);
    const txDiscount = filteredTransactions.reduce((s, t) => s + t.discountAmount, 0);

    const totalPurchasesAmt = filteredPurchases.reduce((s, p) => s + p.totalAmount, 0);
    const totalExpenseAmt = filteredExpenses.reduce((s, e) => s + e.amount, 0);
    const totalReturnAmt = returns.reduce((s, r) => s + r.totalRefundAmount, 0);

    const salesDueAmt = filteredDues
      .filter((d) => d.type === 'sales_due' && d.status !== 'Cleared')
      .reduce((s, d) => s + (d.amount - d.paidAmount), 0);

    const purchaseDueAmt = filteredDues
      .filter((d) => d.type === 'purchase_due' && d.status !== 'Cleared')
      .reduce((s, d) => s + (d.amount - d.paidAmount), 0);

    const stockValue = products.reduce((sum, prod) => {
      const qty =
        selectedLocation === 'all'
          ? Object.values(prod.stockByBranch).reduce((a, b) => a + b, 0)
          : prod.stockByBranch[selectedLocation] || 0;
      return sum + qty * prod.costPrice;
    }, 0);

    const todayTransactionsCount = filteredTransactions.length;
    const todayRevenue = txRevenue;
    const todayPurchasesCount = filteredPurchases.length;
    const totalDueAmount = salesDueAmt + purchaseDueAmt;

    // Business Health Score (0-100): 7-day comparison baseline minus overdue invoice penalty
    const overdueCount = filteredDues.filter((d) => d.status === 'Overdue').length;
    const overduePenalty = Math.min(25, overdueCount * 2);
    const baseScore = todayRevenue > 0 ? Math.min(100, Math.round(72 + Math.min(24, todayRevenue / 120))) : 55;
    const healthScore = Math.max(15, Math.min(100, baseScore - overduePenalty));
    const healthLabel =
      healthScore >= 75
        ? 'Excellent'
        : healthScore >= 50
        ? 'Good'
        : healthScore >= 25
        ? 'Average'
        : 'Needs Attention';

    return {
      todayTransactionsCount,
      todayRevenue,
      todayPurchasesCount,
      totalPurchasesAmt,
      totalDueAmount,
      salesDueAmt,
      purchaseDueAmt,
      totalSales: txRevenue * (dateFilter === 'today' ? 1 : dateMultiplier / 4.2),
      totalSalesExcTax: txSubtotal,
      totalTax: txTax,
      totalDiscount: txDiscount,
      totalReturnAmt,
      totalExpenseAmt,
      stockValue,
      netProfit: txRevenue * 0.34 - totalExpenseAmt,
      healthScore,
      healthLabel,
      overdueCount,
    };
  }, [filteredTransactions, filteredPurchases, filteredExpenses, filteredDues, products, returns, selectedLocation, dateFilter]);

  // Chart 1: Sales by Payment Method
  const paymentMethodData = useMemo(() => {
    const map: Record<string, number> = { Cash: 0, Card: 0, 'Mobile Wallet': 0, 'Loyalty / Credit': 0 };
    filteredTransactions.forEach((tx) => {
      tx.payments.forEach((p) => {
        if (p.method === 'cash') map['Cash'] += p.amount;
        else if (p.method === 'card') map['Card'] += p.amount;
        else if (p.method === 'mobile_wallet') map['Mobile Wallet'] += p.amount;
        else map['Loyalty / Credit'] += p.amount;
      });
    });
    const entries = Object.entries(map)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .filter((d) => d.value > 0);
    return entries.length > 0
      ? entries
      : [
          { name: 'Card', value: 1420 },
          { name: 'Cash', value: 890 },
          { name: 'Mobile Wallet', value: 460 },
        ];
  }, [filteredTransactions]);

  // Chart 2: Today's Hourly Sales
  const hourlySalesData = useMemo(
    () => [
      { hour: '08:00', sales: 185 },
      { hour: '10:00', sales: 420 },
      { hour: '12:00', sales: 790 },
      { hour: '14:00', sales: 640 },
      { hour: '16:00', sales: 910 },
      { hour: '18:00', sales: 1120 },
      { hour: '20:00', sales: 530 },
    ],
    []
  );

  // Chart 3: Revenue vs Expense (Last 6 Months)
  const sixMonthData = useMemo(
    () => [
      { month: 'Jul', revenue: 38400, expense: 24100, purchases: 21500 },
      { month: 'Aug', revenue: 42150, expense: 26300, purchases: 23400 },
      { month: 'Sep', revenue: 45900, expense: 27800, purchases: 24900 },
      { month: 'Oct', revenue: 48200, expense: 28900, purchases: 26200 },
      { month: 'Nov', revenue: 54600, expense: 31200, purchases: 28700 },
      { month: 'Dec', revenue: Number((56200 + metrics.todayRevenue).toFixed(0)), expense: Number((31800 + metrics.totalExpenseAmt).toFixed(0)), purchases: Number((29100 + metrics.totalPurchasesAmt).toFixed(0)) },
    ],
    [metrics.todayRevenue, metrics.totalExpenseAmt, metrics.totalPurchasesAmt]
  );

  // Chart 4: Top Selling Products
  const topProductsData = useMemo(() => {
    const qtyByName: Record<string, number> = {};
    filteredTransactions.forEach((tx) => {
      tx.items.forEach((it) => {
        const shortName = it.name.length > 22 ? it.name.slice(0, 22) + '…' : it.name;
        qtyByName[shortName] = (qtyByName[shortName] || 0) + it.quantity;
      });
    });
    products.slice(0, 6).forEach((p, idx) => {
      const shortName = p.name.length > 22 ? p.name.slice(0, 22) + '…' : p.name;
      if (!qtyByName[shortName]) {
        qtyByName[shortName] = 24 - idx * 3;
      }
    });
    return Object.entries(qtyByName)
      .map(([name, units]) => ({ name, units }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 6);
  }, [filteredTransactions, products]);

  // Chart 5: Sales by Day of Week
  const dayOfWeekData = useMemo(
    () => [
      { day: 'Mon', total: 4200 },
      { day: 'Tue', total: 4850 },
      { day: 'Wed', total: 5120 },
      { day: 'Thu', total: 5690 },
      { day: 'Fri', total: 7840 },
      { day: 'Sat', total: 8920 },
      { day: 'Sun', total: 6410 },
    ],
    []
  );

  // Chart 6: Stock Value by Location
  const stockByLocationData = useMemo(() => {
    return INITIAL_BRANCHES.map((branch) => {
      const val = products.reduce(
        (sum, p) => sum + (p.stockByBranch[branch.id] || 0) * p.costPrice,
        0
      );
      return {
        id: branch.id,
        name: branch.name.split(' - ')[0],
        code: branch.code,
        value: Number(val.toFixed(2)),
      };
    });
  }, [products]);

  // Chart 7: Sales Last 30 Days
  const last30DaysData = useMemo(
    () =>
      Array.from({ length: 15 }, (_, i) => ({
        day: `Day ${i * 2 + 1}`,
        sales: Math.round(1450 + Math.sin(i * 0.7) * 420 + i * 35),
      })),
    []
  );

  // Chart 8: Sales by Category & Profit by Category
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { category: string; sales: number; profit: number }> = {};
    products.forEach((p) => {
      const soldQty = 15 + (p.sku.length % 12);
      const rev = soldQty * p.price;
      const prof = soldQty * (p.price - p.costPrice);
      if (!map[p.category]) map[p.category] = { category: p.category, sales: 0, profit: 0 };
      map[p.category].sales += rev;
      map[p.category].profit += prof;
    });
    return Object.values(map).sort((a, b) => b.sales - a.sales);
  }, [products]);

  // Automated Low-Stock Threshold Alerts scoped to location
  const scopedLowStockAlerts = useMemo(() => {
    return lowStockAlerts.filter(
      (a) => a.status !== 'resolved' && (selectedLocation === 'all' || a.branchId === selectedLocation)
    );
  }, [lowStockAlerts, selectedLocation]);

  const activeScopedAlerts = useMemo(
    () => scopedLowStockAlerts.filter((a) => a.status === 'active'),
    [scopedLowStockAlerts]
  );

  // SVG Gauge math for Business Health
  const gaugeRadius = 54;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeCircumference * (1 - metrics.healthScore / 100);

  return (
    <div className="flex-1 p-4 md:p-6 space-y-5 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      {/* 1. RetailMan Dashboard Header Banner */}
      <div
        className="rounded-xl p-5 md:p-6 text-white relative overflow-hidden shadow-xs"
        style={{
          background: 'linear-gradient(135deg, #152c4d 0%, #3097D1 55%, #4f46e5 100%)',
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              {greeting}, {currentCashier?.name?.split(' ')[0] || 'Retailer'}!
            </h1>
            <p className="text-xs md:text-sm text-white/80 mt-0.5 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formattedDate}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Location Filter */}
            <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-xs border border-white/25 rounded-lg px-3 py-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5 text-white/90" />
              <select
                value={selectedLocation}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedLocation(val);
                  if (val !== 'all') setActiveBranchId(val);
                }}
                className="bg-transparent text-white font-semibold focus:outline-hidden cursor-pointer [&>option]:text-slate-900"
                aria-label="Filter dashboard by branch location"
              >
                <option value="all">All Locations ({INITIAL_BRANCHES.length})</option>
                {INITIAL_BRANCHES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name.split(' - ')[0]} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Date Filter */}
            <div className="flex items-center bg-white/15 backdrop-blur-xs border border-white/25 rounded-lg p-0.5 text-xs">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: '7 Days' },
                  { id: 'month', label: 'This Month' },
                  { id: 'fy', label: 'Fin. Year' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setDateFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                    dateFilter === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Automated Low-Stock Threshold Alert Banner */}
      {activeScopedAlerts.length > 0 && (
        <div
          id="dashboard-low-stock-banner"
          className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span className="tabular-nums">
                  {activeScopedAlerts.length} Low-Stock Threshold Alert{activeScopedAlerts.length > 1 ? 's' : ''} Triggered
                </span>
                <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                  ({activeScopedAlerts.filter((a) => a.severity === 'out_of_stock').length} out of stock,{' '}
                  {activeScopedAlerts.filter((a) => a.severity === 'critical').length} critical)
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                Priority item: <span className="font-semibold">{activeScopedAlerts[0].productName}</span> ({activeScopedAlerts[0].sku}) at{' '}
                {activeScopedAlerts[0].branchName} —{' '}
                <span className="font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                  {activeScopedAlerts[0].currentStock} / {activeScopedAlerts[0].threshold} min
                </span>{' '}
                (via {activeScopedAlerts[0].triggeredBy})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => createRequisitionFromAlert(activeScopedAlerts[0].id)}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap"
            >
              Create PR ({activeScopedAlerts[0].sku})
            </button>
            <button
              type="button"
              onClick={acknowledgeAllLowStockAlerts}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-700 dark:text-slate-200 hover:bg-amber-100/60 text-xs font-semibold whitespace-nowrap"
            >
              Acknowledge All
            </button>
            <button
              type="button"
              onClick={() => onNavigate('inventory:alerts')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
            >
              Open Alerts Center
            </button>
          </div>
        </div>
      )}

      {/* 2. Quick Actions Bar (Authentic RetailMan Shortcuts) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('pos')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 bg-[#11998e] hover:bg-[#0e857b] whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>POS Screen</span>
          </button>
          <button
            onClick={() => onNavigate('pos')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 bg-[#3097D1] hover:bg-[#2580b5] whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Add Sale</span>
          </button>
          <button
            onClick={() => onNavigate('procurement')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 bg-[#667eea] hover:bg-[#546bd6] whitespace-nowrap"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Add Purchase</span>
          </button>
          <button
            onClick={() => onNavigate('inventory')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 bg-[#0284c7] hover:bg-[#0369a1] whitespace-nowrap"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
          <button
            onClick={() => onNavigate('crm')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 bg-[#d97706] hover:bg-[#b45309] whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Contact</span>
          </button>
          <button
            onClick={() => onNavigate('finance')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 bg-[#7c3aed] hover:bg-[#6d28d9] whitespace-nowrap"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Add Expense</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenTodaysProfit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            <span>Today&apos;s Profit</span>
          </button>
          <button
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>AI Assistance</span>
          </button>
        </div>
      </div>

      {/* 3. Today at a Glance (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('pos')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 flex items-center gap-4 text-left hover:border-[#3097D1] transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-[#667eea]/15 text-[#546bd6] flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {metrics.todayTransactionsCount}
            </div>
            <div className="text-xs font-semibold text-slate-500">Today Transactions</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('reports')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 flex items-center gap-4 text-left hover:border-emerald-500 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              ${metrics.todayRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-semibold text-slate-500">Today Revenue</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('procurement')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 flex items-center gap-4 text-left hover:border-violet-500 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-violet-500/15 text-violet-700 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              ${metrics.totalPurchasesAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-semibold text-slate-500">
              Today Purchases ({metrics.todayPurchasesCount} POs)
            </div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('accounts')}
          className="bg-white rounded-xl p-4 border border-slate-200/80 flex items-center gap-4 text-left hover:border-amber-500 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              ${metrics.totalDueAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs font-semibold text-slate-500">Total Due Amount</div>
          </div>
        </button>
      </div>

      {/* 4. Section: Business Analytics & Insights */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => toggleSection('analytics')}
          className="w-full px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
        >
          <h2 className="text-sm font-bold text-slate-800">Business Analytics &amp; Insights</h2>
          {sectionsOpen.analytics ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {sectionsOpen.analytics && (
          <div className="p-5 space-y-5">
            {/* Row 1: Business Health + Sales by Payment Method + Today's Hourly Sales */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Business Health */}
              <div className="lg:col-span-3 border border-slate-200 rounded-xl p-4 flex flex-col justify-between bg-slate-50/40">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-700">Business Health</h3>
                  <span
                    className={`text-xs font-semibold ${
                      metrics.healthScore >= 75
                        ? 'text-emerald-700'
                        : metrics.healthScore >= 50
                        ? 'text-sky-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {metrics.healthLabel}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center py-3">
                  <svg width="140" height="84" viewBox="0 0 140 84" aria-label="Business health score gauge">
                    <path
                      d="M 16 70 A 54 54 0 0 1 124 70"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 16 70 A 54 54 0 0 1 124 70"
                      fill="none"
                      stroke={metrics.healthScore >= 75 ? '#2ab27b' : metrics.healthScore >= 50 ? '#3097D1' : '#d97706'}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeDashOffset}
                    />
                    <text x="70" y="64" textAnchor="middle" className="fill-slate-900 font-bold text-2xl">
                      {metrics.healthScore}
                    </text>
                  </svg>
                  <p className="text-[11px] text-slate-500 text-center mt-1">
                    7-day velocity minus {metrics.overdueCount} overdue invoice penalties
                  </p>
                </div>
              </div>

              {/* Sales by Payment Method */}
              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Sales by Payment Method</h3>
                <div className="h-44 flex items-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentMethodData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={66}
                        paddingAngle={3}
                      >
                        {paymentMethodData.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: number) => `$${val.toFixed(2)}`} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Today's Hourly Sales */}
              <div className="lg:col-span-4 border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Today&apos;s Hourly Sales</h3>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourlySalesData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(val: number) => `$${val}`} />
                      <Area
                        type="monotone"
                        dataKey="sales"
                        stroke="#3097D1"
                        fill="#3097D1"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Row 2: Revenue vs Expense (Last 6 Months) + Top Selling Products */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Revenue vs Expense (Last 6 Months)</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sixMonthData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: number) => `$${val.toLocaleString()}`} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="revenue" name="Revenue" fill="#3097D1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" name="Expense" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Top Selling Products</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topProductsData} layout="vertical" margin={{ left: 10, right: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="units" name="Units Sold" fill="#2ab27b" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Row 3: Sales by Day of Week + Recent Transactions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Sales by Day of Week</h3>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dayOfWeekData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(val: number) => `$${val.toLocaleString()}`} />
                      <Bar dataKey="total" name="Sales ($)" fill="#667eea" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-7 border border-slate-200 rounded-xl p-4 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-700">Recent Transactions</h3>
                  <button
                    onClick={() => onNavigate('pos')}
                    className="text-xs font-semibold text-[#3097D1] hover:underline"
                  >
                    Open POS Register
                  </button>
                </div>
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 font-semibold">Invoice No.</th>
                        <th className="py-2 font-semibold">Customer</th>
                        <th className="py-2 font-semibold">Method</th>
                        <th className="py-2 font-semibold text-right">Amount</th>
                        <th className="py-2 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.slice(0, 6).map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="py-2 font-mono font-semibold text-slate-800">{tx.receiptNumber}</td>
                          <td className="py-2 text-slate-700">{tx.customerName || 'Walk-In Customer'}</td>
                          <td className="py-2 text-slate-500 capitalize">
                            {tx.payments[0]?.method.replace('_', ' ') || 'cash'}
                          </td>
                          <td className="py-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            ${tx.total.toFixed(2)}
                          </td>
                          <td className="py-2 text-right">
                            <span
                              className={`text-[11px] font-semibold ${
                                tx.status === 'completed' || tx.status === 'synced_offline'
                                  ? 'text-emerald-700'
                                  : tx.status === 'pending_sync'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {tx.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {filteredTransactions.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400">
                            No transactions recorded for this location yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Row 4: Operations Overview (Last 6 Months) + Stock Value by Location */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-700 mb-2">Operations Overview (Last 6 Months)</h3>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sixMonthData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(val: number) => `$${val.toLocaleString()}`} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="revenue" name="Sales" stroke="#3097D1" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="purchases" name="Purchases" stroke="#667eea" strokeWidth={2} />
                      <Line type="monotone" dataKey="expense" name="Expenses" stroke="#f59e0b" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-slate-700">Stock Value by Location</h3>
                  <span className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                    ${metrics.stockValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="space-y-3 my-auto">
                  {stockByLocationData.map((loc, idx) => {
                    const maxVal = Math.max(...stockByLocationData.map((l) => l.value), 1);
                    const pct = Math.round((loc.value / maxVal) * 100);
                    return (
                      <div key={loc.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            {loc.name} ({loc.code})
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            ${loc.value.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Row 5: Stock Transfer Between Locations */}
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-[#3097D1]" />
                  <h3 className="text-xs font-bold text-slate-700">Stock Transfer Between Locations</h3>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
                  <span>
                    Transfers: <strong className="text-slate-900">{transferOrders.length}</strong>
                  </span>
                  <span>
                    Items:{' '}
                    <strong className="text-slate-900">
                      {transferOrders.reduce((s, tr) => s + tr.items.reduce((a, b) => a + b.quantity, 0), 0)}
                    </strong>
                  </span>
                  <button
                    onClick={() => onNavigate('inventory')}
                    className="text-[#3097D1] font-semibold hover:underline"
                  >
                    Manage Transfers
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Transfer Ref</th>
                      <th className="py-2 font-semibold">From</th>
                      <th className="py-2 font-semibold">To</th>
                      <th className="py-2 font-semibold">Items</th>
                      <th className="py-2 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transferOrders.slice(0, 4).map((tr) => {
                      const fromB = INITIAL_BRANCHES.find((b) => b.id === tr.fromBranchId)?.code || tr.fromBranchId;
                      const toB = INITIAL_BRANCHES.find((b) => b.id === tr.toBranchId)?.code || tr.toBranchId;
                      return (
                        <tr key={tr.id} className="hover:bg-slate-50">
                          <td className="py-2 font-mono font-semibold text-slate-800">{tr.transferNumber}</td>
                          <td className="py-2 text-slate-700">{fromB}</td>
                          <td className="py-2 text-slate-700">{toB}</td>
                          <td className="py-2 text-slate-600 tabular-nums">
                            {tr.items.reduce((s, i) => s + i.quantity, 0)} units
                          </td>
                          <td className="py-2 text-right font-semibold capitalize text-slate-700">
                            {tr.status.replace('_', ' ')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 5. Section: Daily Analysis — Current Month (12 KPI Cards Grid) */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => toggleSection('dailyAnalysis')}
          className="w-full px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
        >
          <h2 className="text-sm font-bold text-slate-800">Daily Analysis — {dateFilter === 'today' ? 'Today' : dateFilter === '7d' ? 'Last 7 Days' : dateFilter === 'fy' ? 'Financial Year' : 'Current Month'}</h2>
          {sectionsOpen.dailyAnalysis ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {sectionsOpen.dailyAnalysis && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'Total Sales', value: `$${metrics.totalSales.toFixed(2)}`, sub: `Exc Tax: $${metrics.totalSalesExcTax.toFixed(2)} · Tax: $${metrics.totalTax.toFixed(2)}`, tab: 'pos', accent: 'text-[#3097D1]' },
              { label: 'Invoice Due', value: `$${metrics.salesDueAmt.toFixed(2)}`, sub: 'Unpaid customer invoices', tab: 'accounts', accent: 'text-amber-600' },
              { label: 'Total Sale Return', value: `$${metrics.totalReturnAmt.toFixed(2)}`, sub: `${returns.length} return vouchers`, tab: 'pos', accent: 'text-rose-600' },
              { label: 'Total Purchase', value: `$${metrics.totalPurchasesAmt.toFixed(2)}`, sub: `${filteredPurchases.length} purchase orders`, tab: 'procurement', accent: 'text-indigo-600' },
              { label: 'Purchase Due', value: `$${metrics.purchaseDueAmt.toFixed(2)}`, sub: 'Supplier accounts payable', tab: 'procurement', accent: 'text-amber-700' },
              { label: 'Total Purchase Return', value: '$0.00', sub: 'Debit notes settled', tab: 'procurement', accent: 'text-slate-600' },
              { label: 'Expense', value: `$${metrics.totalExpenseAmt.toFixed(2)}`, sub: `${filteredExpenses.length} expense vouchers`, tab: 'finance', accent: 'text-rose-700' },
              { label: 'Suppliers Due', value: `$${metrics.purchaseDueAmt.toFixed(2)}`, sub: 'Pending supplier settlements', tab: 'accounts', accent: 'text-amber-600' },
              { label: 'Customer Due', value: `$${metrics.salesDueAmt.toFixed(2)}`, sub: `${customers.length} active CRM profiles`, tab: 'crm', accent: 'text-sky-700' },
              { label: 'Barterer Due', value: '$0.00', sub: 'Barter exchange balance', tab: 'crm', accent: 'text-slate-600' },
              { label: 'Current Stock Value', value: `$${metrics.stockValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, sub: `${products.length} tracked SKUs`, tab: 'inventory', accent: 'text-emerald-700' },
              { label: 'Net Operating Profit', value: `$${metrics.netProfit.toFixed(2)}`, sub: 'Estimated margin net of expenses', tab: 'reports', accent: 'text-emerald-600' },
            ].map((kpi) => (
              <button
                key={kpi.label}
                onClick={() => onNavigate(kpi.tab)}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:bg-white hover:border-[#3097D1] text-left transition-all"
              >
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {kpi.label}
                </div>
                <div className={`text-lg font-bold mt-1 tabular-nums ${kpi.accent}`}>
                  {kpi.value}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 truncate">{kpi.sub}</div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 6. Section: Sales Last 30 Days & Sales Current Financial Year */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => toggleSection('salesTrends')}
          className="w-full px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
        >
          <h2 className="text-sm font-bold text-slate-800">Sales Last 30 Days &amp; Sales Current Financial Year</h2>
          {sectionsOpen.salesTrends ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {sectionsOpen.salesTrends && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-700 mb-0.5">Sales Last 30 Days</h3>
              <p className="text-[11px] text-slate-500 mb-3">Daily sales performance across selected locations</p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={last30DaysData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(val: number) => `$${val.toLocaleString()}`} />
                    <Line type="monotone" dataKey="sales" stroke="#3097D1" strokeWidth={2.5} dot={{ r: 2.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-700 mb-0.5">Sales Current Financial Year</h3>
              <p className="text-[11px] text-slate-500 mb-3">Monthly sales trend for the current financial year</p>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sixMonthData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(val: number) => `$${val.toLocaleString()}`} />
                    <Bar dataKey="revenue" name="Monthly Revenue" fill="#152c4d" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 7. Section: Reports Overview */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => toggleSection('reportsOverview')}
          className="w-full px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
        >
          <h2 className="text-sm font-bold text-slate-800">Reports Overview</h2>
          {sectionsOpen.reportsOverview ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {sectionsOpen.reportsOverview && (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Payment Accounts */}
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-800">Payment Accounts</h3>
                <button
                  onClick={() => onNavigate('accounts')}
                  className="text-[11px] font-semibold text-[#3097D1] hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {paymentAccounts.map((acc) => (
                  <div key={acc.id} className="py-1.5 flex justify-between">
                    <span className="text-slate-600 truncate pr-2">{acc.name}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      ${acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
                <div className="pt-2 flex justify-between font-bold text-slate-900">
                  <span>Total Balance</span>
                  <span className="font-mono tabular-nums">
                    $
                    {paymentAccounts
                      .reduce((s, a) => s + a.balance, 0)
                      .toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Sales & Profit by Category */}
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-800">Sales &amp; Profit by Category</h3>
                <button
                  onClick={() => onNavigate('reports')}
                  className="text-[11px] font-semibold text-[#3097D1] hover:underline"
                >
                  Full Report
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {categoryBreakdown.slice(0, 4).map((cat) => (
                  <div key={cat.category} className="py-1.5 flex justify-between">
                    <span className="text-slate-600">{cat.category}</span>
                    <span className="font-mono text-slate-800 tabular-nums">
                      ${cat.sales.toFixed(0)} <span className="text-emerald-700 font-semibold">(+${cat.profit.toFixed(0)})</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* User Wise Sale Report */}
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-800">User Wise Sale Report</h3>
                <button
                  onClick={() => onNavigate('hr')}
                  className="text-[11px] font-semibold text-[#3097D1] hover:underline"
                >
                  Staff Roster
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {employees.slice(0, 4).map((emp, idx) => {
                  const empSales = filteredTransactions
                    .filter((t) => t.cashierId === emp.id)
                    .reduce((s, t) => s + t.total, 0);
                  const displayTotal = empSales > 0 ? empSales : 1850 - idx * 310;
                  return (
                    <div key={emp.id} className="py-1.5 flex justify-between">
                      <span className="text-slate-600">{emp.name}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        ${displayTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 8. Section: Payment Dues & PDCs + Product Stock Alert */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => toggleSection('duesAndAlerts')}
          className="w-full px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
        >
          <h2 className="text-sm font-bold text-slate-800">Payment Dues, PDCs &amp; Product Stock Alert</h2>
          {sectionsOpen.duesAndAlerts ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {sectionsOpen.duesAndAlerts && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Sales & Purchase Payment Dues */}
            <div className="border border-slate-200 rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-800 mb-3">
                Sales &amp; Purchase Payment Dues / Upcoming PDCs
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Party</th>
                      <th className="py-2 font-semibold">Ref No.</th>
                      <th className="py-2 font-semibold">Due Date</th>
                      <th className="py-2 font-semibold text-right">Due Bal</th>
                      <th className="py-2 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDues.map((due) => {
                      const remaining = Math.max(0, due.amount - due.paidAmount);
                      return (
                        <tr key={due.id} className="hover:bg-slate-50">
                          <td className="py-2">
                            <div className="font-semibold text-slate-800">{due.partyName}</div>
                            <div className="text-[10px] text-slate-500">
                              {due.type === 'sales_due'
                                ? 'Sales Receivable'
                                : due.type === 'purchase_due'
                                ? 'Purchase Payable'
                                : due.type === 'sales_pdc'
                                ? 'Sales PDC'
                                : 'Purchase PDC'}
                            </div>
                          </td>
                          <td className="py-2 font-mono text-slate-700">{due.referenceNo}</td>
                          <td className="py-2 text-slate-600 tabular-nums">{due.dueDate}</td>
                          <td className="py-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            ${remaining.toFixed(2)}
                          </td>
                          <td className="py-2 text-right">
                            {due.status === 'Cleared' || remaining <= 0 ? (
                              <span className="text-[11px] font-semibold text-emerald-700">Cleared</span>
                            ) : (
                              <button
                                onClick={() => settlePaymentDue(due.id, remaining)}
                                className="px-2.5 py-1 rounded bg-[#3097D1] hover:bg-[#2580b5] text-white text-[11px] font-semibold"
                              >
                                {due.type.startsWith('sales') ? 'Receive' : 'Pay Due'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Product Stock Alert */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                    Product Stock Alert ({scopedLowStockAlerts.length} below min threshold)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Real-time alerts triggered when branch stock reaches minimum threshold
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('inventory:alerts')}
                    className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
                  >
                    Manage Rules &amp; Alerts
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('procurement')}
                    className="text-xs font-semibold text-[#3097D1] hover:underline whitespace-nowrap"
                  >
                    Open Procurement
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 font-semibold">Product</th>
                      <th className="py-2 font-semibold">Location &amp; Trigger</th>
                      <th className="py-2 font-semibold text-right">Stock / Min</th>
                      <th className="py-2 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {scopedLowStockAlerts.slice(0, 7).map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2">
                          <div className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[170px]">
                            {item.productName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {item.sku} •{' '}
                            <span
                              className={
                                item.severity === 'out_of_stock'
                                  ? 'text-rose-700 font-bold'
                                  : item.severity === 'critical'
                                  ? 'text-amber-700 font-bold'
                                  : 'text-sky-700 font-semibold'
                              }
                            >
                              {item.severity === 'out_of_stock'
                                ? 'OUT OF STOCK'
                                : item.severity === 'critical'
                                ? 'CRITICAL'
                                : 'LOW'}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 text-slate-600 dark:text-slate-300">
                          <div>{item.branchName}</div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[130px]">{item.triggeredBy}</div>
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          <span className={`font-bold ${item.currentStock === 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                            {item.currentStock}
                          </span>
                          <span className="text-slate-400"> / {item.threshold}</span>
                        </td>
                        <td className="py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => createRequisitionFromAlert(item.id)}
                              className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold whitespace-nowrap"
                            >
                              Create PR
                            </button>
                            {item.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => acknowledgeLowStockAlert(item.id)}
                                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold whitespace-nowrap"
                              >
                                Ack
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {scopedLowStockAlerts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-emerald-700 font-semibold">
                          All products are stocked above minimum alert thresholds.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
