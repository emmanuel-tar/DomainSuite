import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  FileSpreadsheet,
  Download,
  TrendingUp,
  Package,
  DollarSign,
  Percent,
  ShoppingBag,
  AlertTriangle,
} from 'lucide-react';

type ReportTab = 'pnl' | 'purchase_sell' | 'tax' | 'stock_value' | 'reorder' | 'trending';

export const ReportsView: React.FC = () => {
  const {
    products,
    transactions,
    purchaseOrders,
    expenses,
    returns,
    activeBranchId,
    addNotification,
  } = useStore();

  const [activeReport, setActiveReport] = useState<ReportTab>('pnl');

  const summary = useMemo(() => {
    const totalSales = transactions.reduce((s, t) => s + t.total, 0);
    const totalTax = transactions.reduce((s, t) => s + t.taxAmount, 0);
    const totalDiscount = transactions.reduce((s, t) => s + t.discountAmount, 0);
    const totalPurchases = purchaseOrders.reduce((s, p) => s + p.totalAmount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalReturns = returns.reduce((s, r) => s + r.totalRefundAmount, 0);

    const stockByCost = products.reduce((sum, p) => {
      const qty = Object.values(p.stockByBranch).reduce((a, b) => a + b, 0);
      return sum + qty * p.costPrice;
    }, 0);

    const stockByRetail = products.reduce((sum, p) => {
      const qty = Object.values(p.stockByBranch).reduce((a, b) => a + b, 0);
      return sum + qty * p.price;
    }, 0);

    const estimatedCogs = totalSales * 0.52;
    const grossProfit = totalSales - estimatedCogs;
    const netProfit = grossProfit - totalExpenses - totalReturns;

    return {
      totalSales,
      totalTax,
      totalDiscount,
      totalPurchases,
      totalExpenses,
      totalReturns,
      stockByCost,
      stockByRetail,
      estimatedCogs,
      grossProfit,
      netProfit,
    };
  }, [products, transactions, purchaseOrders, expenses, returns]);

  const handleExportCSV = () => {
    const headers = ['SKU', 'Product', 'Category', 'CostPrice', 'SellingPrice', 'TotalStock', 'StockValue'];
    const rows = products.map((p) => {
      const qty = Object.values(p.stockByBranch).reduce((a, b) => a + b, 0);
      return [p.sku, `"${p.name}"`, p.category, p.costPrice, p.price, qty, (qty * p.costPrice).toFixed(2)].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retailman-report-${activeReport}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addNotification('Report Exported', `Downloaded CSV report (${activeReport}).`, 'success');
  };

  return (
    <div className="flex-1 p-6 space-y-5 overflow-y-auto bg-[#e8ecf0]/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">RetailMan Reports Suite</h1>
          <p className="text-xs text-slate-500">
            Admin, Sales, Stock Valuation, Tax Compliance, Reorder &amp; Trending Product Reports
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Report Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-xl border border-slate-200">
        {[
          { id: 'pnl', label: 'Profit / Loss Report', icon: <DollarSign className="w-3.5 h-3.5" /> },
          { id: 'purchase_sell', label: 'Purchase & Sale', icon: <TrendingUp className="w-3.5 h-3.5" /> },
          { id: 'tax', label: 'Tax Report (606 / 607)', icon: <Percent className="w-3.5 h-3.5" /> },
          { id: 'stock_value', label: 'Stock Quantity & Value', icon: <Package className="w-3.5 h-3.5" /> },
          { id: 'reorder', label: 'Stock Reorder Report', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
          { id: 'trending', label: 'Trending Products', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id as ReportTab)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeReport === tab.id
                ? 'bg-[#152c4d] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Report Body */}
      {activeReport === 'pnl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Opening, Purchases &amp; Cost Statement
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Current Stock Valuation (By Cost)</span>
                <span className="font-mono font-semibold tabular-nums">${summary.stockByCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Total Purchases (POs)</span>
                <span className="font-mono font-semibold tabular-nums">${summary.totalPurchases.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Estimated Cost of Goods Sold (COGS)</span>
                <span className="font-mono font-semibold tabular-nums">${summary.estimatedCogs.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Total Operating Expenses</span>
                <span className="font-mono font-semibold text-rose-700 tabular-nums">${summary.totalExpenses.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-600">Total Sales Returns / Refunds</span>
                <span className="font-mono font-semibold text-rose-700 tabular-nums">${summary.totalReturns.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Revenue &amp; Net Profit Summary
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Total Sales Revenue (Inc. Tax)</span>
                <span className="font-mono font-semibold tabular-nums">${summary.totalSales.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Total Sales Discounts Given</span>
                <span className="font-mono font-semibold tabular-nums">${summary.totalDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Closing Stock Value (Retail Potential)</span>
                <span className="font-mono font-semibold tabular-nums">${summary.stockByRetail.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-200 font-bold text-slate-900">
                <span>Gross Profit</span>
                <span className="font-mono text-emerald-700 tabular-nums">${summary.grossProfit.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-sm text-slate-900">
                <span>Net Profit</span>
                <span className={`font-mono tabular-nums ${summary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  ${summary.netProfit.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeReport === 'purchase_sell' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Purchases Summary</h3>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Purchase Orders</span>
              <span className="font-mono font-bold tabular-nums">{purchaseOrders.length}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Purchase Value</span>
              <span className="font-mono font-bold tabular-nums">${summary.totalPurchases.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-600">Purchase Return</span>
              <span className="font-mono font-bold tabular-nums">$0.00</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Sales Summary</h3>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Sale Transactions</span>
              <span className="font-mono font-bold tabular-nums">{transactions.length}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Total Sales Including Tax</span>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">${summary.totalSales.toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-600">Sales Return</span>
              <span className="font-mono font-bold text-rose-700 tabular-nums">${summary.totalReturns.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {activeReport === 'tax' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Tax Compliance Summary (Input vs Output Tax)</h2>
            <span className="text-xs font-mono font-bold text-[#3097D1] tabular-nums">
              Net Tax Liability: ${(summary.totalTax - summary.totalPurchases * 0.04).toFixed(2)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Invoice / Ref</th>
                  <th className="py-2.5 px-4 font-semibold">Type</th>
                  <th className="py-2.5 px-4 font-semibold">Party</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Taxable Amount</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Tax Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.slice(0, 10).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">{t.receiptNumber}</td>
                    <td className="py-2.5 px-4 text-emerald-700 font-semibold">Output Tax (607 Sale)</td>
                    <td className="py-2.5 px-4 text-slate-700">{t.customerName || 'Walk-in Customer'}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">${t.subtotal.toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">${t.taxAmount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(activeReport === 'stock_value' || activeReport === 'reorder' || activeReport === 'trending') && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">SKU</th>
                <th className="py-3 px-4 font-semibold">Product Name</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold text-right">Unit Cost</th>
                <th className="py-3 px-4 font-semibold text-right">Sell Price</th>
                <th className="py-3 px-4 font-semibold text-right">Total Qty</th>
                <th className="py-3 px-4 font-semibold text-right">Stock Value (Cost)</th>
                <th className="py-3 px-4 font-semibold text-right">Potential Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products
                .filter((p) => {
                  if (activeReport === 'reorder') {
                    return (p.stockByBranch[activeBranchId] || 0) <= p.reorderLevel;
                  }
                  return true;
                })
                .map((p) => {
                  const totalQty = Object.values(p.stockByBranch).reduce((a, b) => a + b, 0);
                  const costVal = totalQty * p.costPrice;
                  const marginVal = totalQty * (p.price - p.costPrice);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono text-slate-600">{p.sku}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{p.name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{p.category}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">${p.costPrice.toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">${p.price.toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">{totalQty}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        ${costVal.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                        +${marginVal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
