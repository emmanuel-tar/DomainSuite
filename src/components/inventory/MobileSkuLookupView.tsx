import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { buildSkuQrPayload, resolveProductFromScan } from '../../utils/qrCodeUtils';
import { SkuQrCodeGraphic } from './SkuQrCodeGraphic';
import { QrCameraScanner } from './QrCameraScanner';
import {
  ArrowLeft,
  QrCode,
  MapPin,
  Package,
  Plus,
  Minus,
  Check,
  Copy,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
} from 'lucide-react';

interface MobileSkuLookupViewProps {
  initialSkuQuery: string;
  onExitToErp: () => void;
  onSelectSku?: (sku: string) => void;
}

export const MobileSkuLookupView: React.FC<MobileSkuLookupViewProps> = ({
  initialSkuQuery,
  onExitToErp,
  onSelectSku,
}) => {
  const {
    products,
    activeBranchId,
    setActiveBranchId,
    adjustStock,
    businessSettings,
  } = useStore();

  const [lookupToken, setLookupToken] = useState(initialSkuQuery);
  const [showScanner, setShowScanner] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [customDelta, setCustomDelta] = useState<number>(1);
  const [adjustFeedback, setAdjustFeedback] = useState<string | null>(null);

  const product: Product | null = resolveProductFromScan(products, lookupToken);

  const activeStock = product ? product.stockByBranch[activeBranchId] || 0 : 0;
  const totalStock = product
    ? Object.values(product.stockByBranch).reduce((sum, qty) => sum + Number(qty || 0), 0)
    : 0;
  const minThreshold = product ? (product.minStockLevel ?? product.reorderLevel ?? 10) : 10;
  const isOutOfStock = activeStock === 0;
  const isLowStock = activeStock > 0 && activeStock <= minThreshold;
  const currency = businessSettings.currencySymbol || '$';

  const lookupUrl = product ? buildSkuQrPayload(product.sku, 'lookup_url', product) : '';

  const handleCopyLookupUrl = () => {
    if (!lookupUrl) return;
    navigator.clipboard.writeText(lookupUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleQuickAdjust = (delta: number, reason: string) => {
    if (!product || delta === 0) return;
    adjustStock(product.id, activeBranchId, delta, reason);
    setAdjustFeedback(
      `${delta > 0 ? `+${delta}` : delta} ${product.unit} applied (${reason})`
    );
    setTimeout(() => setAdjustFeedback(null), 2600);
  };

  const handleScannerResolved = (matched: Product) => {
    setLookupToken(matched.sku);
    setShowScanner(false);
    if (onSelectSku) {
      onSelectSku(matched.sku);
    } else if (typeof window !== 'undefined') {
      const nextUrl = `${window.location.pathname}?skuLookup=${encodeURIComponent(matched.sku)}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Compact Mobile Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitToErp}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Full ERP</span>
            </button>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Mobile Inventory Lookup
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {businessSettings.businessName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowScanner((prev) => !prev)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ScanLine className="w-4 h-4" />
            <span>{showScanner ? 'Close Scanner' : 'Scan QR'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto p-4 sm:p-6 space-y-4">
        {/* Optional Inline Camera / Manual QR Scanner */}
        {showScanner && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Scan Another SKU QR Code
            </h2>
            <QrCameraScanner
              products={products}
              onProductResolved={handleScannerResolved}
            />
          </section>
        )}

        {/* Branch Selector */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <MapPin className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Active Warehouse / Branch</span>
          </div>
          <select
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100"
          >
            {INITIAL_BRANCHES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Product Not Found Fallback */}
        {!product ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4">
            <QrCode className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <h1 className="text-base font-bold text-slate-900 dark:text-white">
                SKU Not Found: "{lookupToken}"
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scan another shelf label or pick a SKU using the scanner above.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              Open SKU QR Scanner
            </button>
          </div>
        ) : (
          <>
            {/* Primary SKU Identity & Stock Hero Card */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-indigo-700 dark:text-indigo-400">
                      {product.sku}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Barcode {product.barcode}</span>
                  </div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
                    {product.name}
                  </h1>
                  {product.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {product.description}
                    </p>
                  )}
                  <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">
                      Bin / Aisle:{' '}
                      <span className="font-mono text-slate-900 dark:text-white">
                        {product.storageLocation || `AISLE-${product.category.slice(0, 3).toUpperCase()}-04`}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        isOutOfStock
                          ? 'text-rose-700 dark:text-rose-400'
                          : isLowStock
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isOutOfStock || isLowStock ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock Alert' : 'Stock Optimal'}
                    </span>
                  </div>
                </div>

                {/* Scannable QR Preview + Copy Link */}
                <div className="flex sm:flex-col items-center gap-2 shrink-0">
                  <SkuQrCodeGraphic value={lookupUrl} size={96} label={product.sku} />
                  <button
                    type="button"
                    onClick={handleCopyLookupUrl}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                  >
                    {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedLink ? 'Link Copied' : 'Copy QR URL'}</span>
                  </button>
                </div>
              </div>

              {/* Key Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Active Branch Stock
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {activeStock} <span className="text-xs font-medium text-slate-500">{product.unit}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    All Branches Total
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {totalStock} <span className="text-xs font-medium text-slate-500">{product.unit}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Retail Price
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {currency}{product.price.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Min Threshold / Cost
                  </div>
                  <div className="text-base font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-1.5">
                    {minThreshold} min · {currency}{product.costPrice.toFixed(2)}
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Mobile Stock Count Adjustment */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Quick Shelf Count Adjustment
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Updates active branch ledger immediately
                  </p>
                </div>
                {adjustFeedback && (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {adjustFeedback}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickAdjust(-1, 'Mobile QR Cycle Count')}
                  disabled={activeStock === 0}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                  <span>-1 {product.unit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAdjust(1, 'Mobile QR Restock Check')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>+1 {product.unit}</span>
                </button>

                <div className="flex items-center gap-1.5 ml-auto">
                  <input
                    type="number"
                    value={customDelta}
                    onChange={(e) => setCustomDelta(parseInt(e.target.value, 10) || 0)}
                    aria-label="Custom stock adjustment delta"
                    className="w-20 min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-center tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => handleQuickAdjust(customDelta, 'Mobile QR Lookup Adjust')}
                    disabled={customDelta === 0}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-40 whitespace-nowrap"
                  >
                    Apply Delta
                  </button>
                </div>
              </div>
            </section>

            {/* Stock Breakdown Across All Branches */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Multi-Branch Availability
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {INITIAL_BRANCHES.map((branch) => {
                  const branchQty = product.stockByBranch[branch.id] || 0;
                  const isCurrent = branch.id === activeBranchId;
                  const lowHere = branchQty <= minThreshold;

                  return (
                    <div
                      key={branch.id}
                      className={`px-5 py-3.5 flex items-center justify-between gap-3 text-xs ${
                        isCurrent ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''
                      }`}
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {branch.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {branch.code} · {branch.city}
                          {isCurrent ? ' · Active Terminal' : ''}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div
                          className={`text-base font-extrabold ${
                            branchQty === 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : lowHere
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {branchQty} {product.unit}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {branchQty === 0 ? 'Out of stock' : lowHere ? 'Below min threshold' : 'In stock'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* FEFO Batches & Expiry */}
            {product.batches && product.batches.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Active Batches &amp; Expiry (FEFO)
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {product.batches.map((batch) => (
                    <div key={batch.id} className="px-5 py-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white">
                          {batch.batchNumber}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Expires {batch.expiryDate} · Cost {currency}{batch.costPrice.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {batch.quantity} {product.unit}
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${
                            batch.status === 'expired'
                              ? 'text-rose-700 dark:text-rose-400'
                              : batch.status === 'expiring_soon'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {batch.status === 'expired'
                            ? 'Expired'
                            : batch.status === 'expiring_soon'
                            ? 'Expiring Soon'
                            : 'Good'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
