import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { BomIngredient } from '../../types';
import {
  Factory,
  Plus,
  Play,
  Package,
  Clock,
  CheckCircle2,
  X,
  Trash2,
} from 'lucide-react';

export const ManufacturingView: React.FC = () => {
  const {
    boms,
    productionRuns,
    products,
    activeBranchId,
    businessSettings,
    addBom,
    runProductionBatch,
  } = useStore();

  const currency = businessSettings.currencySymbol || '$';

  const [isAddBomOpen, setIsAddBomOpen] = useState(false);
  const [batchQtyByBom, setBatchQtyByBom] = useState<Record<string, number>>({});

  // New BOM Form State
  const [bomCode, setBomCode] = useState('BOM-2026-');
  const [finishedSku, setFinishedSku] = useState(products[0]?.sku || '');
  const [laborCostPerUnit, setLaborCostPerUnit] = useState<number>(1.5);
  const [ingredients, setIngredients] = useState<BomIngredient[]>([
    {
      sku: products[1]?.sku || products[0]?.sku || '',
      name: products[1]?.name || products[0]?.name || '',
      qtyPerUnit: 1,
      unitCost: products[1]?.costPrice || 1,
    },
  ]);

  const handleAddIngredientRow = () => {
    const p = products[0];
    if (!p) return;
    setIngredients((prev) => [
      ...prev,
      { sku: p.sku, name: p.name, qtyPerUnit: 1, unitCost: p.costPrice },
    ]);
  };

  const handleUpdateIngredient = (idx: number, sku: string) => {
    const prod = products.find((p) => p.sku === sku);
    if (!prod) return;
    setIngredients((prev) =>
      prev.map((ing, i) =>
        i === idx ? { ...ing, sku: prod.sku, name: prod.name, unitCost: prod.costPrice } : ing
      )
    );
  };

  const handleCreateBom = (e: React.FormEvent) => {
    e.preventDefault();
    const finished = products.find((p) => p.sku === finishedSku);
    if (!finished || ingredients.length === 0) return;

    addBom({
      bomCode: bomCode.trim() || `BOM-${Date.now().toString().slice(-4)}`,
      finishedSku: finished.sku,
      finishedName: finished.name,
      ingredients,
      laborCostPerUnit,
    });

    setIsAddBomOpen(false);
    setBomCode('BOM-2026-');
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Manufacturing, Bill of Materials (BOM) &amp; Production Runs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assemble finished SKUs from raw stock ingredients and automatically adjust branch inventory
          </p>
        </div>

        <button
          onClick={() => setIsAddBomOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create BOM Recipe</span>
        </button>
      </div>

      {/* BOM Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {boms.map((bom) => {
          const matCost = bom.ingredients.reduce((s, i) => s + i.qtyPerUnit * i.unitCost, 0);
          const totalUnitCost = matCost + bom.laborCostPerUnit;
          const batchQty = batchQtyByBom[bom.id] || 10;
          const finishedProd = products.find((p) => p.sku === bom.finishedSku);
          const currentFinishedStock = finishedProd?.stockByBranch[activeBranchId] || 0;

          return (
            <div
              key={bom.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#3097D1]">{bom.bomCode}</span>
                    <span className="text-[11px] text-slate-400">SKU: {bom.finishedSku}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {bom.finishedName}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Finished Stock</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {currentFinishedStock} units
                  </div>
                </div>
              </div>

              {/* Ingredients Table */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Raw Ingredients per Unit
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-200/70 dark:divide-slate-700 text-xs">
                  {bom.ingredients.map((ing, i) => {
                    const ingProd = products.find((p) => p.sku === ing.sku);
                    const avail = ingProd?.stockByBranch[activeBranchId] || 0;
                    const needed = ing.qtyPerUnit * batchQty;
                    const short = avail < needed;

                    return (
                      <div key={i} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {ing.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            {ing.sku} · Avail: <span className={short ? 'text-rose-600 font-bold' : ''}>{avail}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {ing.qtyPerUnit} / unit
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {currency}{(ing.qtyPerUnit * ing.unitCost).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cost Summary & Execute Production Batch */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="space-y-0.5 tabular-nums">
                  <div className="text-slate-500 dark:text-slate-400">
                    Unit Cost (Materials + {currency}{bom.laborCostPerUnit.toFixed(2)} Labor):{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {currency}{totalUnitCost.toFixed(2)}
                    </strong>
                  </div>
                  {bom.lastRunAt && (
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Last run: {bom.lastRunAt}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={batchQty}
                    onChange={(e) =>
                      setBatchQtyByBom((prev) => ({
                        ...prev,
                        [bom.id]: Math.max(1, parseInt(e.target.value) || 1),
                      }))
                    }
                    className="w-20 p-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-center font-bold tabular-nums"
                    aria-label="Production batch quantity"
                  />
                  <button
                    onClick={() => runProductionBatch(bom.id, batchQty)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Produce Batch</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Production Runs History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Factory className="w-4 h-4 text-[#3097D1]" />
            <span>Production Batch Journal ({productionRuns.length})</span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
              <tr>
                <th className="py-3 px-4">Run Number</th>
                <th className="py-3 px-4">Finished Product</th>
                <th className="py-3 px-4 text-right">Qty Produced</th>
                <th className="py-3 px-4 text-right">Total Batch Cost</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {productionRuns.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                    {run.runNumber}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {run.finishedName}
                  </td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                    +{run.quantityProduced}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {currency}{run.totalCost.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">
                    {run.timestamp}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {run.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add BOM Modal */}
      {isAddBomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Package className="w-4 h-4 text-[#5cc0ff]" />
                <span>Create Bill of Materials (BOM)</span>
              </h3>
              <button onClick={() => setIsAddBomOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBom} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    BOM Code
                  </label>
                  <input
                    type="text"
                    required
                    value={bomCode}
                    onChange={(e) => setBomCode(e.target.value)}
                    placeholder="BOM-2026-009"
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Labor Cost / Unit ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={laborCostPerUnit}
                    onChange={(e) => setLaborCostPerUnit(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Finished Output Product
                </label>
                <select
                  value={finishedSku}
                  onChange={(e) => setFinishedSku(e.target.value)}
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.sku}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Raw Component Ingredients
                  </span>
                  <button
                    type="button"
                    onClick={handleAddIngredientRow}
                    className="text-[#3097D1] font-semibold hover:underline"
                  >
                    + Add Ingredient
                  </button>
                </div>

                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {ingredients.map((ing, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={ing.sku}
                        onChange={(e) => handleUpdateIngredient(idx, e.target.value)}
                        className="flex-1 p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.sku}>
                            {p.name} ({currency}{p.costPrice.toFixed(2)})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.25"
                        min="0.1"
                        value={ing.qtyPerUnit}
                        onChange={(e) => {
                          const qty = parseFloat(e.target.value) || 0.1;
                          setIngredients((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, qtyPerUnit: qty } : row))
                          );
                        }}
                        className="w-20 p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-center font-mono"
                      />
                      {ingredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddBomOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold"
                >
                  Save BOM Recipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
