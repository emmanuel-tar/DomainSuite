import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ForecastItem } from '../../types';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Package,
  Layers,
  ArrowRight,
  Plus,
  Zap,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  Truck,
} from 'lucide-react';

export const MinMaxForecastTab: React.FC = () => {
  const {
    forecastData,
    createPurchaseRequisition,
    autoGenerateRequisitionsFromMinMax,
    activeBranchId,
    currentCashier,
    suppliers,
    products,
  } = useStore();

  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredForecast = forecastData.filter((item) => {
    const matchesUrgency = urgencyFilter === 'All' || item.reorderUrgency === urgencyFilter;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesUrgency && matchesSearch;
  });

  const criticalItems = forecastData.filter((i) => i.reorderUrgency === 'Critical');
  const upcomingItems = forecastData.filter((i) => i.reorderUrgency === 'Upcoming');
  const overstockedItems = forecastData.filter((i) => i.reorderUrgency === 'Overstocked');

  const handleSingleItemRequisition = (item: ForecastItem) => {
    const product = products.find((p) => p.sku === item.sku);
    const unitCost = product?.costPrice || 5.0;
    const qtyToOrder = item.recommendedReorderQty > 0 ? item.recommendedReorderQty : Math.max(10, item.maxStockLevel - item.currentStock);
    const supplier = suppliers[0];

    createPurchaseRequisition({
      branchId: activeBranchId,
      items: [
        {
          sku: item.sku,
          name: item.name,
          currentStock: item.currentStock,
          minLevel: item.minStockLevel,
          maxLevel: item.maxStockLevel,
          suggestedQty: item.recommendedReorderQty,
          requestedQty: qtyToOrder,
          unitCost,
          estimatedTotal: qtyToOrder * unitCost,
          preferredSupplierId: supplier.id,
          preferredSupplierName: supplier.name,
        },
      ],
      totalEstimatedCost: qtyToOrder * unitCost,
      priority: item.reorderUrgency === 'Critical' ? 'Critical' : 'High',
      createdBy: currentCashier.name,
      notes: `Min/Max Replenishment order for ${item.name} based on ${item.dailyRunRate} units/day run rate.`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Automated AI Trigger */}
      <div className="bg-linear-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-500/30 rounded-lg text-indigo-300">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              AI Demand & Min/Max Buffer Engine
            </span>
          </div>
          <h3 className="text-lg font-extrabold text-white">
            Automated Reorder Point & Safety Stock Forecasting
          </h3>
          <p className="text-xs text-indigo-200/80 max-w-xl">
            Continuously calculates optimal Min safety thresholds (Lead Time × Velocity + Buffer) and Max storage limits to prevent stockouts and overstock capital lockup.
          </p>
        </div>

        <button
          id="btn-auto-replenish-all"
          onClick={() => autoGenerateRequisitionsFromMinMax()}
          className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-xs font-extrabold shadow-lg flex items-center gap-2 transition-transform active:scale-95 shrink-0 self-start md:self-auto"
        >
          <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
          <span>Auto-Generate Requisitions (AI Min/Max)</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Critical Stockout Risk</div>
            <div className="text-xl font-extrabold text-rose-700">{criticalItems.length} SKUs</div>
            <div className="text-[10px] text-rose-500 font-medium">Below 50% safety stock</div>
          </div>
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Upcoming Reorders</div>
            <div className="text-xl font-extrabold text-amber-700">{upcomingItems.length} SKUs</div>
            <div className="text-[10px] text-amber-600 font-medium">At or below Min Level</div>
          </div>
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Optimal Stock Level</div>
            <div className="text-xl font-extrabold text-emerald-700">
              {forecastData.filter((i) => i.reorderUrgency === 'Optimal').length} SKUs
            </div>
            <div className="text-[10px] text-slate-500">Balanced inventory health</div>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Overstocked Items</div>
            <div className="text-xl font-extrabold text-slate-800">{overstockedItems.length} SKUs</div>
            <div className="text-[10px] text-slate-500">Exceeds Max target buffer</div>
          </div>
          <div className="p-2.5 bg-slate-50 text-slate-600 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search product, category, or SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Urgency:
          </span>
          {['All', 'Critical', 'Upcoming', 'Optimal', 'Overstocked'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setUrgencyFilter(lvl)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                urgencyFilter === lvl
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Forecasting Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Item & Category</th>
                <th className="py-3 px-4 text-center">Current / In-Transit</th>
                <th className="py-3 px-4 text-center">Min (Safety) & Max Threshold</th>
                <th className="py-3 px-4 text-center">Velocity / 30D Demand</th>
                <th className="py-3 px-4 text-center">Reorder Urgency</th>
                <th className="py-3 px-4 text-right">Suggested Replenishment</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredForecast.map((item) => {
                const isUnderMin = item.currentStock <= item.minStockLevel;
                return (
                  <tr key={item.sku} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="font-mono text-slate-400">{item.sku}</span>
                        <span className="text-slate-300">&bull;</span>
                        <span className="text-indigo-600 font-medium">{item.category}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="font-extrabold text-slate-900">{item.currentStock} Units</div>
                      {item.inTransitStock ? (
                        <div className="text-[10px] text-blue-600 font-medium flex items-center justify-center gap-0.5">
                          <Truck className="w-2.5 h-2.5" /> +{item.inTransitStock} in transit
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400">0 in transit</div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2 font-mono">
                        <span
                          className={`font-bold px-1.5 py-0.5 rounded text-[11px] ${
                            isUnderMin ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          Min: {item.minStockLevel}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[11px] font-bold">
                          Max: {item.maxStockLevel}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Lead: {item.leadTimeDays || 4}d &bull; Safety: {item.safetyStock || 6}u
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="font-bold text-slate-800">{item.dailyRunRate} units/day</div>
                      <div className="text-[10px] text-slate-500">
                        {item.projected30DayDemand} / month ({Math.round(item.currentStock / (item.dailyRunRate || 1))}d supply)
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      {item.reorderUrgency === 'Critical' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <ShieldAlert className="w-3 h-3" /> Critical Stockout
                        </span>
                      )}
                      {item.reorderUrgency === 'Upcoming' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3" /> Reorder Due
                        </span>
                      )}
                      {item.reorderUrgency === 'Optimal' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Optimal Buffer
                        </span>
                      )}
                      {item.reorderUrgency === 'Overstocked' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                          Overstocked
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="font-extrabold text-slate-900">
                        {item.recommendedReorderQty > 0 ? `+${item.recommendedReorderQty} Units` : '0 Units'}
                      </div>
                      <div className="text-[10px] text-slate-400">Restock to Max Target</div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleSingleItemRequisition(item)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg text-[11px] font-bold transition-colors inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Create PR</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
