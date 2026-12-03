import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import {
  generateUniqueBarcode,
  BarcodeFormat,
  BarcodeGenerator,
  calculateEAN13Checksum,
  calculateUPCAChecksum,
} from '../../utils/barcodeUtils';
import { BarcodeGraphic } from './BarcodeGraphic';
import {
  QrCode,
  Printer,
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Sliders,
  Layers,
  Search,
  Scan,
  Tag,
  FileSpreadsheet,
  Info,
  CheckCircle2,
  X,
} from 'lucide-react';

interface BarcodeGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProductId?: string;
}

type LabelTemplate = 'shelf_talker' | 'product_sticker' | 'compact_tag' | 'a4_sheet';

export const BarcodeGeneratorModal: React.FC<BarcodeGeneratorModalProps> = ({
  isOpen,
  onClose,
  initialProductId,
}) => {
  const { products, updateProduct, currentBranch } = useStore();

  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId || (products[0]?.id ?? '')
  );
  const [selectedFormat, setSelectedFormat] = useState<BarcodeFormat>('EAN-13');
  const [storePrefix, setStorePrefix] = useState<string>('200');
  const [generatedBarcode, setGeneratedBarcode] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [appliedSuccess, setAppliedSuccess] = useState<boolean>(false);

  // Label Customizer
  const [labelTemplate, setLabelTemplate] = useState<LabelTemplate>('shelf_talker');
  const [printCopies, setPrintCopies] = useState<number>(10);
  const [showPrice, setShowPrice] = useState<boolean>(true);
  const [showStoreName, setShowStoreName] = useState<boolean>(true);
  const [showExpiry, setShowExpiry] = useState<boolean>(true);
  const [customPromoText, setCustomPromoText] = useState<string>('BEST VALUE');

  // Scanner Simulator / Test
  const [testScanInput, setTestScanInput] = useState<string>('');
  const [scanResult, setScanResult] = useState<Product | null>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId]
  );

  // Auto initialize or re-generate on format or product switch
  const handleGenerateNew = (formatToUse = selectedFormat) => {
    const result = generateUniqueBarcode(formatToUse, products, {
      category: selectedProduct?.category,
      sku: selectedProduct?.sku,
      storePrefix,
    });
    setGeneratedBarcode(result.barcode);
    setAppliedSuccess(false);
  };

  // Run on first open if empty
  React.useEffect(() => {
    if (isOpen && (!generatedBarcode || initialProductId)) {
      if (initialProductId) {
        setSelectedProductId(initialProductId);
        const prod = products.find((p) => p.id === initialProductId);
        if (prod?.barcode) {
          setGeneratedBarcode(prod.barcode);
        } else {
          handleGenerateNew();
        }
      } else {
        handleGenerateNew();
      }
    }
  }, [isOpen, initialProductId]);

  if (!isOpen) return null;

  const handleApplyToProduct = () => {
    if (!selectedProduct || !generatedBarcode) return;
    updateProduct(selectedProduct.id, { barcode: generatedBarcode });
    setAppliedSuccess(true);
    setTimeout(() => setAppliedSuccess(false), 3000);
  };

  const handleCopyBarcode = () => {
    if (!generatedBarcode) return;
    navigator.clipboard.writeText(generatedBarcode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestScan = (val: string) => {
    setTestScanInput(val);
    if (!val.trim()) {
      setScanResult(null);
      return;
    }
    const match = products.find(
      (p) =>
        p.barcode.toLowerCase() === val.trim().toLowerCase() ||
        p.sku.toLowerCase() === val.trim().toLowerCase()
    );
    setScanResult(match || null);
  };

  const handlePrintLabels = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static">
      {/* --- PRINT ONLY STYLES CONTAINER --- */}
      <div className="hidden print:block w-full">
        <style>{`
          @media print {
            body * { visibility: hidden; }
            #printable-barcode-sheet, #printable-barcode-sheet * { visibility: visible; }
            #printable-barcode-sheet { position: absolute; left: 0; top: 0; width: 100%; }
          }
        `}</style>
        <div id="printable-barcode-sheet" className="p-4 bg-white grid grid-cols-2 sm:grid-cols-3 gap-4">
          {Array.from({ length: printCopies }).map((_, idx) => (
            <div
              key={idx}
              className="border-2 border-dashed border-slate-400 p-3 rounded-lg flex flex-col items-center justify-between text-center bg-white"
              style={{ minHeight: '130px', pageBreakInside: 'avoid' }}
            >
              {showStoreName && (
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  {currentBranch?.name || 'Apex Superstore'}
                </div>
              )}
              <div className="font-bold text-xs text-slate-900 line-clamp-1">
                {selectedProduct?.name || 'Retail Product'}
              </div>
              <BarcodeGraphic
                value={generatedBarcode || selectedProduct?.barcode || '000000000000'}
                format={selectedFormat}
                height={38}
                barWidth={1.5}
                showText={true}
              />
              <div className="w-full flex items-center justify-between mt-1 pt-1 border-t border-slate-200 text-[10px]">
                <span className="font-mono text-slate-500">{selectedProduct?.sku}</span>
                {showPrice && (
                  <span className="font-black text-sm text-slate-900">
                    ${selectedProduct?.price.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- MAIN MODAL CONTAINER --- */}
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] print:hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base flex items-center gap-2">
                Barcode Generation & Retail Label Utility
                <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded text-[10px] uppercase font-bold tracking-wider">
                  GS1 Compliant
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Generate unique, collision-free retail barcodes (EAN-13, UPC, Code-128) & format shelf labels
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs text-slate-700">
          {/* Left Column: Barcode Generator Parameters & Controls (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Product Target Selector */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  Target Product in Catalog
                </label>
                <span className="text-[10px] text-slate-500">{products.length} Products Total</span>
              </div>
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  const prod = products.find((p) => p.id === e.target.value);
                  if (prod) {
                    setGeneratedBarcode(prod.barcode);
                  }
                }}
                className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) - Current: {p.barcode}
                  </option>
                ))}
              </select>

              {selectedProduct && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Category</span>
                    <span className="font-bold text-slate-800">{selectedProduct.category}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Price</span>
                    <span className="font-bold text-emerald-600">${selectedProduct.price.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Stock Level</span>
                    <span className="font-bold text-slate-800">
                      {Object.values(selectedProduct.stockByBranch).reduce<number>((a, b) => a + Number(b), 0)} {selectedProduct.unit}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Format Selection & Generator Rules */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <label className="font-bold text-slate-800 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                Barcode Standard & Symbology
              </label>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'EAN-13', name: 'EAN-13 (13 Digits)', desc: 'Standard Retail / FMCG' },
                    { id: 'UPC-A', name: 'UPC-A (12 Digits)', desc: 'North American POS' },
                    { id: 'CODE-128', name: 'Code 128 (Alphanumeric)', desc: 'High-Density Warehouse' },
                    { id: 'INTERNAL-SKU', name: 'Internal SKU-Prefix', desc: 'Custom Store Format' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => {
                      setSelectedFormat(fmt.id);
                      handleGenerateNew(fmt.id);
                    }}
                    className={`p-2.5 text-left rounded-xl border transition-all ${
                      selectedFormat === fmt.id
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold text-xs">{fmt.name}</div>
                    <div
                      className={`text-[10px] ${
                        selectedFormat === fmt.id ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {fmt.desc}
                    </div>
                  </button>
                ))}
              </div>

              {selectedFormat === 'EAN-13' && (
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    GS1 In-Store Distribution Prefix (e.g. 200-299)
                  </label>
                  <input
                    type="text"
                    maxLength={3}
                    value={storePrefix}
                    onChange={(e) => setStorePrefix(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-24 p-1.5 bg-white border border-slate-300 rounded-lg font-mono text-center"
                  />
                </div>
              )}

              {/* Generate Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateNew()}
                  className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors text-xs"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  ⚡ Generate Unique
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedProduct?.sku) {
                      const eanFromSku = BarcodeGenerator.fromSKU(selectedProduct.sku, {
                        prefix: storePrefix,
                        existingBarcodes: products.filter((p) => p.id !== selectedProduct.id).map((p) => p.barcode),
                        category: selectedProduct.category,
                      });
                      setGeneratedBarcode(eanFromSku);
                      setSelectedFormat('EAN-13');
                      setAppliedSuccess(false);
                    }
                  }}
                  className="py-2.5 px-3 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors text-xs"
                >
                  <Tag className="w-3.5 h-3.5 text-indigo-400" />
                  Derive from SKU
                </button>
              </div>
            </div>

            {/* Generated Output Card */}
            <div className="p-4 bg-indigo-950 text-white rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">
                  Generated Barcode Code
                </span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-bold">
                  ✓ Collision-Free (Unique)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedBarcode}
                  className="flex-1 p-2 bg-indigo-900/80 border border-indigo-700 rounded-xl font-mono text-lg font-black tracking-widest text-center text-amber-300 select-all"
                />
                <button
                  onClick={handleCopyBarcode}
                  title="Copy to clipboard"
                  className="p-2.5 bg-indigo-800 hover:bg-indigo-700 text-white rounded-xl border border-indigo-600 transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              {/* Action: Apply to product */}
              <button
                onClick={handleApplyToProduct}
                disabled={!selectedProduct}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {appliedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    Updated Catalog Successfully!
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Assign to {selectedProduct?.sku || 'Product'}
                  </>
                )}
              </button>
            </div>

            {/* Interactive Scanner Simulator / Verifier */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <label className="font-bold text-slate-800 flex items-center gap-1.5">
                <Scan className="w-3.5 h-3.5 text-indigo-600" />
                Barcode Scanner Verification Test
              </label>
              <p className="text-[11px] text-slate-500">
                Test scan any barcode to verify instant resolution in the store database:
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Scan or type barcode here..."
                  value={testScanInput}
                  onChange={(e) => handleTestScan(e.target.value)}
                  className="flex-1 p-2 bg-white border border-slate-300 rounded-xl font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleTestScan(generatedBarcode)}
                  className="px-2.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-semibold text-[11px]"
                >
                  Test Generated
                </button>
              </div>

              {scanResult && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-900">
                  <div>
                    <span className="font-bold block text-xs">{scanResult.name}</span>
                    <span className="text-[10px] text-emerald-700 font-mono">
                      SKU: {scanResult.sku} | Price: ${scanResult.price.toFixed(2)}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-200 text-emerald-800 rounded font-bold text-[10px]">
                    Verified Match
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Visual Preview, Label Customizer & Print Ready Sheet (7 Cols) */}
          <div className="lg:col-span-7 space-y-4 flex flex-col">
            {/* Label Template Selector */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  Printable Retail Label Designer
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 text-[11px]">Copies:</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={printCopies}
                    onChange={(e) => setPrintCopies(parseInt(e.target.value) || 1)}
                    className="w-16 p-1 bg-white border border-slate-300 rounded-lg text-center font-bold"
                  />
                </div>
              </div>

              {/* Template Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'shelf_talker', name: '🏷️ Shelf-Edge Talker', size: '70 x 40 mm' },
                  { id: 'product_sticker', name: '📦 Product Sticker', size: '50 x 25 mm' },
                  { id: 'a4_sheet', name: '📑 A4 Multi-Sheet', size: '24 Stickers' },
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setLabelTemplate(tpl.id as LabelTemplate)}
                    className={`p-2 rounded-xl text-left border transition-all ${
                      labelTemplate === tpl.id
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs">{tpl.name}</div>
                    <div className="text-[10px] text-slate-400">{tpl.size}</div>
                  </button>
                ))}
              </div>

              {/* Label Toggle Options */}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrice}
                    onChange={(e) => setShowPrice(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Show Retail Price ($)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showStoreName}
                    onChange={(e) => setShowStoreName(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Store Name Header</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showExpiry}
                    onChange={(e) => setShowExpiry(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Perishable Expiry Date</span>
                </label>
              </div>
            </div>

            {/* LIVE PREVIEW CANVAS */}
            <div className="flex-1 bg-slate-200/70 p-6 rounded-2xl border border-slate-300/80 flex flex-col items-center justify-center min-h-[260px]">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">
                Live High-Precision Label Preview ({labelTemplate.replace('_', ' ').toUpperCase()})
              </span>

              {/* Shelf Talker Card Preview */}
              {labelTemplate === 'shelf_talker' && (
                <div className="w-72 bg-white rounded-xl shadow-lg border-2 border-slate-800 p-4 space-y-2 text-slate-900 flex flex-col items-center">
                  {showStoreName && (
                    <div className="w-full flex items-center justify-between border-b border-slate-100 pb-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                        {currentBranch?.name || 'Apex Superstore'}
                      </span>
                      <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 font-black rounded text-[9px]">
                        {customPromoText}
                      </span>
                    </div>
                  )}

                  <div className="w-full text-center">
                    <h4 className="font-extrabold text-sm text-slate-900 line-clamp-1">
                      {selectedProduct?.name || 'Organic Product Sample'}
                    </h4>
                    <span className="text-[10px] text-slate-500 font-medium">
                      Category: {selectedProduct?.category || 'Groceries'} • Unit: {selectedProduct?.unit || 'Piece'}
                    </span>
                  </div>

                  {/* Optical Barcode Graphic */}
                  <BarcodeGraphic
                    value={generatedBarcode || selectedProduct?.barcode || '000000000000'}
                    format={selectedFormat}
                    height={46}
                    barWidth={1.8}
                    showText={true}
                    className="my-1"
                  />

                  {/* Bottom Shelf Metadata */}
                  <div className="w-full flex items-center justify-between pt-2 border-t-2 border-slate-900">
                    <div className="text-left">
                      <span className="text-[9px] block text-slate-400 font-mono">SKU: {selectedProduct?.sku}</span>
                      {showExpiry && selectedProduct?.isPerishable && (
                        <span className="text-[9px] block text-rose-600 font-semibold">
                          Exp: {new Date(Date.now() + 90 * 86400000).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {showPrice && (
                      <div className="text-right">
                        <span className="text-[9px] block text-slate-400 uppercase font-bold">Retail</span>
                        <span className="font-black text-xl text-slate-900">
                          ${(selectedProduct?.price || 4.99).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Product Sticker Preview */}
              {labelTemplate === 'product_sticker' && (
                <div className="w-56 bg-white rounded-lg shadow-md border border-slate-400 p-3 space-y-1 text-slate-900 flex flex-col items-center">
                  <div className="font-bold text-xs text-center line-clamp-1 w-full">
                    {selectedProduct?.name || 'Retail Product Item'}
                  </div>
                  <BarcodeGraphic
                    value={generatedBarcode || selectedProduct?.barcode || '000000000000'}
                    format={selectedFormat}
                    height={36}
                    barWidth={1.4}
                    showText={true}
                  />
                  <div className="w-full flex items-center justify-between text-[10px] pt-1 border-t border-slate-200">
                    <span className="font-mono text-slate-500">{selectedProduct?.sku}</span>
                    <span className="font-black text-xs">${selectedProduct?.price.toFixed(2)}</span>
                  </div>
                </div>
              )}

              {/* A4 Sheet Grid Preview */}
              {labelTemplate === 'a4_sheet' && (
                <div className="w-72 bg-white rounded-xl shadow-md border border-slate-300 p-3 grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="border border-dashed border-slate-300 p-1.5 rounded flex flex-col items-center text-center">
                      <span className="text-[8px] font-bold truncate max-w-[90px]">{selectedProduct?.name}</span>
                      <BarcodeGraphic
                        value={generatedBarcode || selectedProduct?.barcode || '000000000000'}
                        height={24}
                        barWidth={1}
                        showText={false}
                      />
                      <span className="text-[8px] font-bold">${selectedProduct?.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Print & Export Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handlePrintLabels}
                className="px-5 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl font-bold flex items-center gap-2 shadow-xs transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print {printCopies} Barcode Labels
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
