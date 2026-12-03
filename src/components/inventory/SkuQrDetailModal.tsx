import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  buildSkuQrPayload,
  generateQrDataUrl,
  generateQrSvgString,
  QrPayloadMode,
  triggerFileDownload,
} from '../../utils/qrCodeUtils';
import { SkuQrCodeGraphic } from './SkuQrCodeGraphic';
import {
  QrCode,
  X,
  Copy,
  Check,
  Download,
  Printer,
  Smartphone,
  Plus,
  Minus,
} from 'lucide-react';

interface SkuQrDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onOpenMobilePreview?: (sku: string) => void;
}

export const SkuQrDetailModal: React.FC<SkuQrDetailModalProps> = ({
  product,
  onClose,
  onOpenMobilePreview,
}) => {
  const { activeBranchId, adjustStock, businessSettings } = useStore();
  const [payloadMode, setPayloadMode] = useState<QrPayloadMode>('lookup_url');
  const [errorCorrection, setErrorCorrection] = useState<'M' | 'Q' | 'H'>('Q');
  const [copied, setCopied] = useState(false);

  if (!product) return null;

  const qrPayload = buildSkuQrPayload(product.sku, payloadMode, product);
  const currency = businessSettings.currencySymbol || '$';
  const activeStock = product.stockByBranch[activeBranchId] || 0;
  const totalStock = Object.values(product.stockByBranch).reduce<number>(
    (sum, qty) => sum + Number(qty || 0),
    0
  );
  const minThreshold = product.minStockLevel ?? product.reorderLevel ?? 10;

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(qrPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPng = async () => {
    const dataUrl = await generateQrDataUrl(qrPayload, 512, errorCorrection);
    triggerFileDownload(dataUrl, `${product.sku}-qr.png`);
  };

  const handleDownloadSvg = async () => {
    const svg = await generateQrSvgString(qrPayload, 512, errorCorrection);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerFileDownload(blob, `${product.sku}-qr.svg`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      {/* Single-Label Print Target */}
      <div className="hidden print:block w-full">
        <div id="printable-qr-sheet" className="p-6 bg-white flex justify-center">
          <div className="border-2 border-dashed border-slate-400 rounded-xl p-5 w-72 text-center space-y-2 bg-white text-slate-900">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {businessSettings.businessName}
            </div>
            <div className="text-sm font-bold text-slate-900">{product.name}</div>
            <div className="flex justify-center py-1">
              <SkuQrCodeGraphic
                value={qrPayload}
                size={164}
                errorCorrectionLevel={errorCorrection}
                label={product.sku}
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
              <span className="font-mono font-bold">{product.sku}</span>
              <span className="font-extrabold tabular-nums">
                {currency}{product.price.toFixed(2)}
              </span>
            </div>
            <div className="text-[10px] text-slate-500">
              Scan with mobile device for live branch stock lookup
            </div>
          </div>
        </div>
      </div>

      {/* Modal Window */}
      <div className="bg-white dark:bg-slate-900 w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden print:hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <QrCode className="w-5 h-5 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-sm truncate">SKU QR Code &amp; Mobile Inventory Lookup</h3>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                {product.sku} · {product.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
          {/* Left: QR Graphic & Export Controls */}
          <div className="md:col-span-5 flex flex-col items-center space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col items-center space-y-2.5 w-full">
              <SkuQrCodeGraphic
                value={qrPayload}
                size={196}
                errorCorrectionLevel={errorCorrection}
                label={product.sku}
              />
              <div className="text-center">
                <div className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                  {product.sku}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Scan on mobile camera for instant stock lookup
                </div>
              </div>
            </div>

            {/* Format Controls */}
            <div className="w-full space-y-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                Encoded QR Payload Mode
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {(
                  [
                    { id: 'lookup_url', label: 'Lookup URL' },
                    { id: 'sku_code', label: 'Plain SKU' },
                    { id: 'json', label: 'JSON Data' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPayloadMode(mode.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      payloadMode === mode.id
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Error Correction
                </span>
                <div className="flex items-center gap-1">
                  {(['M', 'Q', 'H'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setErrorCorrection(lvl)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                        errorCorrection === lvl
                          ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Export & Print Buttons */}
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>SVG</span>
              </button>
            </div>
          </div>

          {/* Right: Quick Inventory Lookup Details */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Barcode {product.barcode}</span>
                  <span aria-hidden="true">·</span>
                  <span>Unit: {product.unit}</span>
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {product.name}
                </h4>
              </div>

              {/* Encoded URL Preview + Copy */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Encoded QR Content
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all select-all">
                  {qrPayload}
                </div>
              </div>

              {/* Live Branch Inventory Snapshot */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Live Multi-Branch Stock
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    Total: {totalStock} {product.unit}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {INITIAL_BRANCHES.map((branch) => {
                    const qty = product.stockByBranch[branch.id] || 0;
                    const isLow = qty <= minThreshold;
                    return (
                      <div key={branch.id} className="px-3.5 py-2 flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {branch.name.split(' - ')[0]}
                          </span>
                          <span className="text-[10px] text-slate-400 ml-1.5 font-mono">
                            {branch.code}
                          </span>
                        </div>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            qty === 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : isLow
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {qty} {product.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Inline Price + Quick Adjust */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="tabular-nums">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Retail Price · Min Alert Threshold
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    {currency}{product.price.toFixed(2)} · {minThreshold} {product.unit}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeStock === 0}
                    onClick={() => adjustStock(product.id, activeBranchId, -1, 'QR Lookup Quick Adjust')}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold flex items-center gap-1 disabled:opacity-40"
                  >
                    <Minus className="w-3 h-3" />
                    <span>1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustStock(product.id, activeBranchId, 1, 'QR Lookup Quick Adjust')}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>1</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              {onOpenMobilePreview && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMobilePreview(product.sku);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Open Mobile Lookup View</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>Print QR Tag</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
