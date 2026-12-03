import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Barcode, Printer, Plus, Minus } from 'lucide-react';

export const BarcodeLabelsView: React.FC = () => {
  const { products, businessSettings } = useStore();
  const [labelCounts, setLabelCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    products.slice(0, 4).forEach((p) => {
      initial[p.id] = 2;
    });
    return initial;
  });

  const [showBusinessName, setShowBusinessName] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showSku, setShowSku] = useState(true);

  const adjustCount = (id: string, delta: number) => {
    setLabelCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta),
    }));
  };

  const expandedLabels = products.flatMap((p) => {
    const count = labelCounts[p.id] || 0;
    return Array.from({ length: count }, (_, idx) => ({ product: p, idx }));
  });

  return (
    <div className="flex-1 p-6 space-y-5 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Barcode &amp; Shelf Label Printing
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate and print sticker sheets compatible with Windows Zebra/Brother thermal label printers
          </p>
        </div>
        <button
          onClick={() => window.print()}
          disabled={expandedLabels.length === 0}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold disabled:opacity-50 w-fit"
        >
          <Printer className="w-4 h-4" />
          <span>Print {expandedLabels.length} Labels</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Product Queue Selector */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            1. Select Products &amp; Label Quantity
          </h2>

          <div className="flex flex-wrap gap-3 text-xs border-b border-slate-100 dark:border-slate-800 pb-3">
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showBusinessName}
                onChange={(e) => setShowBusinessName(e.target.checked)}
              />
              Store Name
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} />
              Selling Price
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={showSku} onChange={(e) => setShowSku(e.target.checked)} />
              SKU Code
            </label>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
            {products.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
                  <div className="text-[11px] font-mono text-slate-500">{p.barcode}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => adjustCount(p.id, -1)}
                    className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded"
                    aria-label="Decrease label count"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center font-mono font-bold tabular-nums dark:text-white">
                    {labelCounts[p.id] || 0}
                  </span>
                  <button
                    onClick={() => adjustCount(p.id, 1)}
                    className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded"
                    aria-label="Increase label count"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Printable Label Preview Sheet */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            2. Label Sheet Print Preview
          </h2>
          <div id="printable-labels" className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-white p-2 rounded-lg">
            {expandedLabels.map(({ product, idx }) => (
              <div
                key={`${product.id}-${idx}`}
                className="border border-dashed border-slate-300 rounded-lg p-3 text-center bg-white text-slate-900 space-y-1"
              >
                {showBusinessName && (
                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate">
                    {businessSettings.businessName}
                  </div>
                )}
                <div className="text-[11px] font-bold text-slate-900 truncate">{product.name}</div>
                {showSku && (
                  <div className="text-[9px] font-mono text-slate-500">{product.sku}</div>
                )}
                {/* Deterministic crisp barcode bars SVG */}
                <svg viewBox="0 0 120 30" className="w-full h-7 mx-auto" aria-label={`Barcode ${product.barcode}`}>
                  {product.barcode.split('').map((ch, i) => {
                    const code = ch.charCodeAt(0);
                    const width = (code % 3) + 1.4;
                    return (
                      <rect
                        key={i}
                        x={6 + i * 10.5}
                        y={2}
                        width={width}
                        height={26}
                        fill="#0f172a"
                      />
                    );
                  })}
                </svg>
                <div className="flex items-center justify-between text-[10px] font-mono font-bold pt-0.5">
                  <span>{product.barcode}</span>
                  {showPrice && (
                    <span>
                      {businessSettings.currencySymbol}
                      {product.price.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {expandedLabels.length === 0 && (
              <div className="col-span-full py-12 text-center text-xs text-slate-400">
                <Barcode className="w-8 h-8 mx-auto mb-2 opacity-50" />
                Select at least 1 product quantity on the left to preview printable labels.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
