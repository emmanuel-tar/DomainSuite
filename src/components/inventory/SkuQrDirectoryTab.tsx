import React, { useMemo, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  buildSkuQrPayload,
  generateQrDataUrl,
  QrPayloadMode,
  triggerFileDownload,
} from '../../utils/qrCodeUtils';
import { SkuQrCodeGraphic } from './SkuQrCodeGraphic';
import { QrCameraScanner } from './QrCameraScanner';
import {
  Search,
  Printer,
  Download,
  Copy,
  Check,
  Smartphone,
  ScanLine,
  QrCode,
  Plus,
  Minus,
} from 'lucide-react';

interface SkuQrDirectoryTabProps {
  onInspectSku: (product: Product) => void;
  onOpenMobileLookup: (sku: string) => void;
  suppressPrintSheet?: boolean;
}

export const SkuQrDirectoryTab: React.FC<SkuQrDirectoryTabProps> = ({
  onInspectSku,
  onOpenMobileLookup,
  suppressPrintSheet = false,
}) => {
  const { products, activeBranchId, adjustStock, businessSettings } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [payloadMode, setPayloadMode] = useState<QrPayloadMode>('lookup_url');
  const [selectedPrintIds, setSelectedPrintIds] = useState<Record<string, boolean>>({});
  const [copiedSku, setCopiedSku] = useState<string | null>(null);
  const [scannedProductId, setScannedProductId] = useState<string | null>(products[0]?.id || null);

  const currency = businessSettings.currencySymbol || '$';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, categoryFilter, searchQuery]);

  const scannedProduct = useMemo(
    () => products.find((p) => p.id === scannedProductId) || null,
    [products, scannedProductId]
  );

  const selectedForPrint = useMemo(() => {
    const chosen = filteredProducts.filter((p) => selectedPrintIds[p.id]);
    return chosen.length > 0 ? chosen : filteredProducts;
  }, [filteredProducts, selectedPrintIds]);

  const chosenCount = filteredProducts.filter((p) => selectedPrintIds[p.id]).length;

  const togglePrintSelect = (id: string) => {
    setSelectedPrintIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectAllFiltered = () => {
    const next: Record<string, boolean> = { ...selectedPrintIds };
    const allSelected = filteredProducts.every((p) => next[p.id]);
    filteredProducts.forEach((p) => {
      next[p.id] = !allSelected;
    });
    setSelectedPrintIds(next);
  };

  const handleCopyQrLink = (product: Product) => {
    const payload = buildSkuQrPayload(product.sku, payloadMode, product);
    navigator.clipboard.writeText(payload);
    setCopiedSku(product.sku);
    setTimeout(() => setCopiedSku(null), 2000);
  };

  const handleDownloadPng = async (product: Product) => {
    const payload = buildSkuQrPayload(product.sku, payloadMode, product);
    const dataUrl = await generateQrDataUrl(payload, 512, 'Q');
    triggerFileDownload(dataUrl, `${product.sku}-qr.png`);
  };

  return (
    <div className="space-y-5">
      {/* Print-Only Sheet Target */}
      {!suppressPrintSheet && (
        <div className="hidden print:block w-full">
        <div id="printable-qr-sheet" className="p-4 bg-white grid grid-cols-3 gap-4">
          {selectedForPrint.map((product) => {
            const payload = buildSkuQrPayload(product.sku, payloadMode, product);
            return (
              <div
                key={product.id}
                className="border border-dashed border-slate-400 rounded-lg p-3 text-center bg-white text-slate-900 flex flex-col items-center gap-1.5"
                style={{ pageBreakInside: 'avoid' }}
              >
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate w-full">
                  {businessSettings.businessName}
                </div>
                <div className="text-xs font-bold text-slate-900 line-clamp-1 w-full">
                  {product.name}
                </div>
                <SkuQrCodeGraphic value={payload} size={110} errorCorrectionLevel="Q" label={product.sku} />
                <div className="w-full flex items-center justify-between pt-1 border-t border-slate-200 text-[10px]">
                  <span className="font-mono font-bold">{product.sku}</span>
                  <span className="font-extrabold tabular-nums">
                    {currency}{product.price.toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        </div>
      )}

      {/* Top Section: Mobile QR Scanner + Live Lookup Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print:hidden">
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Mobile &amp; Camera QR Inventory Scanner
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Scan any SKU QR label via camera, upload a QR image, or enter a SKU to inspect stock
              </p>
            </div>
          </div>

          <QrCameraScanner
            products={products}
            onProductResolved={(matched) => setScannedProductId(matched.id)}
          />
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          {scannedProduct ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {scannedProduct.sku} · {scannedProduct.category}
                  </div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {scannedProduct.name}
                  </h4>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Price {currency}{scannedProduct.price.toFixed(2)} · Min Threshold{' '}
                    {scannedProduct.minStockLevel ?? scannedProduct.reorderLevel ?? 10} {scannedProduct.unit}
                  </div>
                </div>
                <SkuQrCodeGraphic
                  value={buildSkuQrPayload(scannedProduct.sku, payloadMode, scannedProduct)}
                  size={84}
                  errorCorrectionLevel="Q"
                  label={scannedProduct.sku}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                {INITIAL_BRANCHES.map((branch) => {
                  const qty = scannedProduct.stockByBranch[branch.id] || 0;
                  const minLevel = scannedProduct.minStockLevel ?? scannedProduct.reorderLevel ?? 10;
                  const isCurrent = branch.id === activeBranchId;
                  return (
                    <div
                      key={branch.id}
                      className={`p-2.5 rounded-xl border text-xs ${
                        isCurrent
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {branch.code} · {branch.name.split(' - ')[0]}
                      </div>
                      <div
                        className={`text-base font-extrabold tabular-nums mt-0.5 ${
                          qty === 0
                            ? 'text-rose-700 dark:text-rose-400'
                            : qty <= minLevel
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {qty} <span className="text-[10px] font-normal text-slate-500">{scannedProduct.unit}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={(scannedProduct.stockByBranch[activeBranchId] || 0) === 0}
                    onClick={() => adjustStock(scannedProduct.id, activeBranchId, -1, 'QR Scanner Cycle Count')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold flex items-center gap-1 disabled:opacity-40"
                  >
                    <Minus className="w-3 h-3" />
                    <span>1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustStock(scannedProduct.id, activeBranchId, 1, 'QR Scanner Cycle Count')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>1</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectSku(scannedProduct)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    QR Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMobileLookup(scannedProduct.sku)}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Open Mobile View</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-xs text-slate-500">
              <QrCode className="w-8 h-8 mx-auto mb-2 opacity-50" />
              Scan or pick a SKU to preview live inventory lookup details.
            </div>
          )}
        </section>
      </div>

      {/* Bottom Section: SKU QR Code Directory & Batch Print Toolbar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden print:hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Filter SKU, product, barcode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              {['All', 'Groceries', 'Beverages', 'Pharma & Health', 'Personal Care', 'Electronics', 'Bakery', 'Apparel'].map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                )
              )}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px]">
              {(
                [
                  { id: 'lookup_url', label: 'Lookup URL' },
                  { id: 'sku_code', label: 'Plain SKU' },
                  { id: 'json', label: 'JSON' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayloadMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap ${
                    payloadMode === m.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSelectAllFiltered}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
            >
              {chosenCount === filteredProducts.length && filteredProducts.length > 0
                ? 'Clear Selection'
                : 'Select All'}
            </button>
            <button
              type="button"
              disabled={selectedForPrint.length === 0}
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                Print {chosenCount > 0 ? `${chosenCount} Selected` : `All ${selectedForPrint.length}`} QR Tags
              </span>
            </button>
          </div>
        </div>

        {/* SKU QR Code Cards Grid */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((product) => {
            const payload = buildSkuQrPayload(product.sku, payloadMode, product);
            const activeQty = product.stockByBranch[activeBranchId] || 0;
            const totalQty = Object.values(product.stockByBranch).reduce<number>(
              (sum, q) => sum + Number(q || 0),
              0
            );
            const minLevel = product.minStockLevel ?? product.reorderLevel ?? 10;
            const isSelected = Boolean(selectedPrintIds[product.id]);

            return (
              <div
                key={product.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
                      {product.sku}
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-2 mt-0.5">
                      {product.name}
                    </h4>
                  </div>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => togglePrintSelect(product.id)}
                    aria-label={`Select ${product.sku} for QR printing`}
                    className="mt-0.5 accent-indigo-600 w-4 h-4 shrink-0 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-center py-1">
                  <button
                    type="button"
                    onClick={() => onInspectSku(product)}
                    className="focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
                    title={`Inspect QR & lookup for ${product.sku}`}
                  >
                    <SkuQrCodeGraphic
                      value={payload}
                      size={112}
                      errorCorrectionLevel="Q"
                      label={product.sku}
                    />
                  </button>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2.5 tabular-nums">
                  <span>
                    Branch:{' '}
                    <strong
                      className={
                        activeQty === 0
                          ? 'text-rose-700 dark:text-rose-400'
                          : activeQty <= minLevel
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-900 dark:text-white'
                      }
                    >
                      {activeQty}
                    </strong>{' '}
                    · All: {totalQty}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {currency}{product.price.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onOpenMobileLookup(product.sku)}
                    className="py-1.5 px-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>Lookup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(product)}
                    className="py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <Download className="w-3 h-3" />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyQrLink(product)}
                    className="py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    {copiedSku === product.sku ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}

          {filteredProducts.length === 0 && (
            <div className="col-span-full py-12 text-center text-xs text-slate-500">
              No SKUs match the selected filter criteria.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
