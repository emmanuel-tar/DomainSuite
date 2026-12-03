import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, InventoryBatch } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { BarcodeGraphic } from './BarcodeGraphic';
import { BarcodeGeneratorModal } from './BarcodeGeneratorModal';
import { SkuQrCodeGraphic } from './SkuQrCodeGraphic';
import { SkuQrDetailModal } from './SkuQrDetailModal';
import { SkuQrDirectoryTab } from './SkuQrDirectoryTab';
import { buildSkuQrPayload } from '../../utils/qrCodeUtils';
import { generateUniqueBarcode, BarcodeFormat, BarcodeGenerator } from '../../utils/barcodeUtils';
import { StockTransfersTab } from './StockTransfersTab';
import { InventoryAdjustmentsTab } from './InventoryAdjustmentsTab';
import { ShipmentTrackingTab } from './ShipmentTrackingTab';
import { MinMaxForecastTab } from './MinMaxForecastTab';
import {
  Boxes,
  ArrowRightLeft,
  SlidersHorizontal,
  Plus,
  Search,
  Package,
  TrendingDown,
  ShieldAlert,
  CheckCircle2,
  X,
  QrCode,
  Sparkles,
  Printer,
  RefreshCw,
  Truck,
  Zap,
  BellRing,
  Sliders,
  FilePlus2,
  Check,
  Calendar,
  ScanLine,
} from 'lucide-react';

export type InventoryTab = 'stock' | 'qrcodes' | 'alerts' | 'transfers' | 'adjustments' | 'batches' | 'shipments' | 'forecast';

export interface InventoryViewProps {
  initialTab?: InventoryTab;
  onOpenMobileLookup?: (sku: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ initialTab, onOpenMobileLookup }) => {
  const {
    products,
    addProduct,
    adjustStock,
    transferStock,
    addBatch,
    updateProductThreshold,
    lowStockAlerts,
    activeLowStockCount,
    lowStockSettings,
    updateLowStockSettings,
    acknowledgeLowStockAlert,
    acknowledgeAllLowStockAlerts,
    createRequisitionFromAlert,
    scanLowStockAlerts,
    transferOrders,
    shipments,
    inventoryAdjustments,
    forecastData,
    activeBranchId,
    currentBranch,
  } = useStore();

  const [activeTab, setActiveTab] = useState<InventoryTab>(initialTab || 'stock');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedProductForAction, setSelectedProductForAction] = useState<Product | null>(null);

  // Threshold Alerts Center filters
  const [alertStatusFilter, setAlertStatusFilter] = useState<'all' | 'active' | 'acknowledged' | 'resolved'>('all');
  const [alertBranchFilter, setAlertBranchFilter] = useState<string>('all');
  const [alertSearch, setAlertSearch] = useState('');

  // Modals state
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [isAddBatchModalOpen, setIsAddBatchModalOpen] = useState(false);
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [barcodeModalInitialProductId, setBarcodeModalInitialProductId] = useState<string | undefined>(undefined);
  const [qrDetailProduct, setQrDetailProduct] = useState<Product | null>(null);
  const [thresholdEditTarget, setThresholdEditTarget] = useState<{
    productId: string;
    name: string;
    sku: string;
    minLevel: number;
    maxLevel: number;
  } | null>(null);

  // New Product Form State
  const [newProductForm, setNewProductForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'Groceries' as Product['category'],
    unit: 'Piece',
    price: 0,
    costPrice: 0,
    taxRate: 0.05,
    reorderLevel: 20,
    isPerishable: false,
    description: '',
  });

  const [newProductBarcodeFormat, setNewProductBarcodeFormat] = useState<BarcodeFormat>('EAN-13');

  // Helper to generate a unique barcode for the new product form
  const handleAutoGenerateNewBarcode = (format: BarcodeFormat = newProductBarcodeFormat) => {
    const res = generateUniqueBarcode(format, products, {
      category: newProductForm.category,
      sku: newProductForm.sku,
    });
    setNewProductForm((prev) => ({ ...prev, barcode: res.barcode }));
  };

  // When Add Product modal opens, if barcode is empty, automatically create a unique one
  const handleOpenAddProductModal = () => {
    const defaultSku = `SKU-${Date.now().toString().slice(-4)}`;
    const res = generateUniqueBarcode('EAN-13', products, {
      category: 'Groceries',
      sku: defaultSku,
    });

    setNewProductForm({
      sku: defaultSku,
      barcode: res.barcode,
      name: '',
      category: 'Groceries',
      unit: 'Piece',
      price: 9.99,
      costPrice: 5.50,
      taxRate: 0.05,
      reorderLevel: 20,
      isPerishable: false,
      description: '',
    });
    setNewProductBarcodeFormat('EAN-13');
    setIsAddProductModalOpen(true);
  };

  // Transfer Form State
  const [transferForm, setTransferForm] = useState({
    productId: '',
    fromBranchId: activeBranchId,
    toBranchId: INITIAL_BRANCHES[1]?.id || '',
    quantity: 5,
  });

  // Adjustment Form State
  const [adjustForm, setAdjustForm] = useState({
    productId: '',
    deltaQty: -1,
    reason: 'Damaged / Spoilage',
  });

  // Batch Form State
  const [batchForm, setBatchForm] = useState({
    productId: '',
    batchNumber: '',
    quantity: 50,
    expiryDate: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
    costPrice: 2.50,
    supplierId: 'sup-1',
  });

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery);
    return matchesCat && matchesSearch;
  });

  // Gather all batches for the batch view
  const allBatches = products.flatMap((p) =>
    (p.batches || []).map((b) => ({
      ...b,
      productName: p.name,
      category: p.category,
      unit: p.unit,
      isPerishable: p.isPerishable,
    }))
  );

  // Low stock products in active branch (for KPI summary)
  const lowStockCount = products.filter(
    (p) => (p.stockByBranch[activeBranchId] || 0) <= (p.minStockLevel ?? p.reorderLevel)
  ).length;

  const expiringBatchesCount = allBatches.filter((b) => {
    const daysUntil = (new Date(b.expiryDate).getTime() - Date.now()) / (1000 * 3600 * 24);
    return daysUntil <= 14;
  }).length;

  const filteredLowStockAlerts = lowStockAlerts.filter((a) => {
    const matchStatus = alertStatusFilter === 'all' || a.status === alertStatusFilter;
    const matchBranch = alertBranchFilter === 'all' || a.branchId === alertBranchFilter;
    const q = alertSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      a.productName.toLowerCase().includes(q) ||
      a.sku.toLowerCase().includes(q) ||
      a.branchName.toLowerCase().includes(q);
    return matchStatus && matchBranch && matchSearch;
  });

  const handleOpenThresholdModal = (product: Product) => {
    const min = product.minStockLevel ?? product.reorderLevel ?? 10;
    const max = product.maxStockLevel ?? Math.max(min * 3, 60);
    setThresholdEditTarget({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      minLevel: min,
      maxLevel: max,
    });
  };

  const handleSaveThreshold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thresholdEditTarget) return;
    updateProductThreshold(
      thresholdEditTarget.productId,
      thresholdEditTarget.minLevel,
      thresholdEditTarget.maxLevel
    );
    setThresholdEditTarget(null);
  };

  // Handlers
  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductForm.sku || !newProductForm.name) return;

    const initialStock: Record<string, number> = {};
    INITIAL_BRANCHES.forEach((b) => {
      initialStock[b.id] = b.id === activeBranchId ? 50 : 20;
    });

    addProduct({
      ...newProductForm,
      stockByBranch: initialStock,
      batches: newProductForm.isPerishable
        ? [
            {
              id: 'batch-' + Date.now(),
              batchNumber: 'LOT-' + Date.now().toString().slice(-4),
              sku: newProductForm.sku,
              quantity: 50,
              expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
              costPrice: newProductForm.costPrice,
              supplierId: 'sup-1',
              status: 'good',
            },
          ]
        : undefined,
    });

    setIsAddProductModalOpen(false);
  };

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.productId || transferForm.fromBranchId === transferForm.toBranchId) return;
    const ok = transferStock(
      transferForm.productId,
      transferForm.fromBranchId,
      transferForm.toBranchId,
      transferForm.quantity
    );
    if (ok) setIsTransferModalOpen(false);
  };

  const handleExecuteAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustForm.productId) return;
    adjustStock(adjustForm.productId, activeBranchId, adjustForm.deltaQty, adjustForm.reason);
    setIsAdjustmentModalOpen(false);
  };

  const handleExecuteAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === batchForm.productId);
    if (!prod) return;

    const daysUntil = (new Date(batchForm.expiryDate).getTime() - Date.now()) / (1000 * 3600 * 24);
    let status: 'good' | 'expiring_soon' | 'expired' = 'good';
    if (daysUntil <= 0) status = 'expired';
    else if (daysUntil <= 14) status = 'expiring_soon';

    addBatch(batchForm.productId, {
      batchNumber: batchForm.batchNumber || `LOT-${Date.now().toString().slice(-4)}`,
      sku: prod.sku,
      quantity: batchForm.quantity,
      expiryDate: batchForm.expiryDate,
      costPrice: batchForm.costPrice,
      supplierId: batchForm.supplierId,
      status,
    });

    setIsAddBatchModalOpen(false);
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-slate-50">
      {/* Top Banner & KPI Stat Cards */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Inventory & Multi-Branch Stock Control
          </h2>
          <p className="text-xs text-slate-500">
            Real-time stock ledger, batch tracking, expiry countdowns & warehouse logistics
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="open-sku-qr-lookup-btn"
            type="button"
            onClick={() => setActiveTab('qrcodes')}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ScanLine className="w-3.5 h-3.5 text-indigo-600" />
            <span>SKU QR &amp; Lookup</span>
          </button>

          <button
            id="open-barcode-generator-btn"
            onClick={() => {
              setBarcodeModalInitialProductId(products[0]?.id);
              setIsBarcodeModalOpen(true);
            }}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5 text-indigo-600" />
            <span>Barcode &amp; Labels</span>
          </button>

          <button
            id="open-transfer-modal-btn"
            onClick={() => {
              setTransferForm({
                productId: products[0]?.id || '',
                fromBranchId: activeBranchId,
                toBranchId: INITIAL_BRANCHES.find((b) => b.id !== activeBranchId)?.id || '',
                quantity: 5,
              });
              setIsTransferModalOpen(true);
            }}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" />
            <span>Branch Transfer</span>
          </button>

          <button
            id="open-add-product-modal-btn"
            onClick={handleOpenAddProductModal}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total SKUs in Catalog</span>
            <Boxes className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{products.length} Items</div>
          <p className="text-[11px] text-slate-500">Across 7 retail categories</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Active Branch Stock</span>
            <Package className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {products.reduce((sum, p) => sum + (p.stockByBranch[activeBranchId] || 0), 0)} Units
          </div>
          <p className="text-[11px] text-slate-500">{currentBranch.name.split(' - ')[0]}</p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className="text-left bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1 hover:border-amber-300 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Low Stock Alerts</span>
            <TrendingDown className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
            {activeLowStockCount} Active
          </div>
          <p className="text-[11px] text-amber-600 font-medium tabular-nums">
            {lowStockCount} SKU(s) low at active branch • Open center
          </p>
        </button>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Expiry Watch (FMCG)</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 tabular-nums">{expiringBatchesCount} Batches</div>
          <p className="text-[11px] text-rose-600 font-medium">Expiring within 14 days</p>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {[
          { id: 'stock', label: 'Stock Ledger', count: products.length, icon: <Boxes className="w-4 h-4" /> },
          { id: 'qrcodes', label: 'QR Codes & Lookup', count: products.length, icon: <QrCode className="w-4 h-4" /> },
          { id: 'alerts', label: 'Threshold Alerts', count: activeLowStockCount, alert: activeLowStockCount > 0, icon: <BellRing className="w-4 h-4" /> },
          { id: 'transfers', label: 'Inter-Branch Transfers', count: transferOrders.filter(t => t.status === 'in_transit' || t.status === 'pending_approval').length, icon: <ArrowRightLeft className="w-4 h-4" /> },
          { id: 'adjustments', label: 'Adjustments & Shrinkage', count: inventoryAdjustments.length, icon: <SlidersHorizontal className="w-4 h-4" /> },
          { id: 'batches', label: 'Batch & Expiry (FEFO)', count: expiringBatchesCount > 0 ? expiringBatchesCount : undefined, alert: expiringBatchesCount > 0, icon: <Calendar className="w-4 h-4" /> },
          { id: 'shipments', label: 'Logistics & Shipments', count: shipments.filter(s => s.status === 'In Transit').length, icon: <Truck className="w-4 h-4" /> },
          { id: 'forecast', label: 'Demand & Min/Max Buffers', count: forecastData.filter(f => f.reorderUrgency === 'Critical').length, alert: forecastData.filter(f => f.reorderUrgency === 'Critical').length > 0, icon: <Zap className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as InventoryTab)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
              activeTab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            {t.count !== undefined && t.count > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                  t.alert
                    ? 'bg-rose-600 text-white'
                    : activeTab === t.id
                    ? 'bg-slate-700 text-slate-200'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: Stock View */}
      {activeTab === 'stock' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Table Filters */}
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search SKU, name, or barcode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
              {['All', 'Groceries', 'Beverages', 'Pharma & Health', 'Bakery', 'Electronics'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">SKU & Item Details</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price / Cost</th>
                  <th className="py-3 px-4 text-center">Flagship (DWT)</th>
                  <th className="py-3 px-4 text-center">Westside Mall</th>
                  <th className="py-3 px-4 text-center">Airport Kiosk</th>
                  <th className="py-3 px-4 text-right">Min Threshold</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const stock1 = product.stockByBranch['branch-1'] || 0;
                  const stock2 = product.stockByBranch['branch-2'] || 0;
                  const stock3 = product.stockByBranch['branch-3'] || 0;
                  const minThreshold = product.minStockLevel ?? product.reorderLevel ?? 10;
                  const currentStock = product.stockByBranch[activeBranchId] || 0;
                  const isLow = currentStock <= minThreshold;

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setQrDetailProduct(product)}
                            title={`View & scan QR code for ${product.sku}`}
                            className="shrink-0 rounded-lg hover:ring-2 hover:ring-indigo-400 transition-all"
                          >
                            <SkuQrCodeGraphic
                              value={buildSkuQrPayload(product.sku, 'lookup_url', product)}
                              size={36}
                              errorCorrectionLevel="M"
                              label={product.sku}
                            />
                          </button>
                          <div className="min-w-0 flex-1 flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-slate-900">{product.name}</div>
                              <div className="text-slate-400 font-mono text-[10px]">
                                SKU: {product.sku}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setBarcodeModalInitialProductId(product.id);
                                setIsBarcodeModalOpen(true);
                              }}
                              title="Generate/Print barcode label for this product"
                              className="px-2 py-0.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded border border-slate-200 text-[10px] font-mono flex items-center gap-1 transition-colors shrink-0"
                            >
                              <QrCode className="w-3 h-3 text-indigo-500" />
                              <span>{product.barcode}</span>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-slate-700 text-[11px] font-semibold">
                          {product.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <div className="font-bold text-slate-900">${product.price.toFixed(2)}</div>
                        <div className="text-[10px] text-slate-400">Cost: ${product.costPrice.toFixed(2)}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-800 tabular-nums">{stock1}</td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-800 tabular-nums">{stock2}</td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-800 tabular-nums">{stock3}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenThresholdModal(product)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:border-indigo-300 bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-mono font-bold text-[11px] tabular-nums transition-colors"
                          title="Edit minimum low-stock alert threshold"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>{minThreshold}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`text-[11px] font-bold uppercase ${
                            currentStock === 0
                              ? 'text-rose-700'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {currentStock === 0 ? 'Out of Stock' : isLow ? 'Low Stock' : 'Optimal'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setBarcodeModalInitialProductId(product.id);
                              setIsBarcodeModalOpen(true);
                            }}
                            title="Print Barcode Labels"
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[11px] flex items-center gap-1 whitespace-nowrap"
                          >
                            <Printer className="w-3 h-3 text-slate-600" />
                            <span>Label</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedProductForAction(product);
                              setAdjustForm({
                                productId: product.id,
                                deltaQty: 5,
                                reason: 'Audit Count Adjustment',
                              });
                              setIsAdjustmentModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[11px] whitespace-nowrap"
                          >
                            Adjust
                          </button>
                          <button
                            onClick={() => {
                              setBatchForm({
                                productId: product.id,
                                batchNumber: `LOT-${Date.now().toString().slice(-4)}`,
                                quantity: 40,
                                expiryDate: new Date(Date.now() + 120 * 86400000).toISOString().slice(0, 10),
                                costPrice: product.costPrice,
                                supplierId: 'sup-1',
                              });
                              setIsAddBatchModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold text-[11px] whitespace-nowrap"
                          >
                            + Batch
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: SKU QR Codes & Mobile Lookup */}
      {activeTab === 'qrcodes' && (
        <SkuQrDirectoryTab
          onInspectSku={(product) => setQrDetailProduct(product)}
          onOpenMobileLookup={(sku) => {
            if (onOpenMobileLookup) {
              onOpenMobileLookup(sku);
            } else {
              const matched = products.find((p) => p.sku === sku) || null;
              setQrDetailProduct(matched);
            }
          }}
          suppressPrintSheet={Boolean(qrDetailProduct)}
        />
      )}

      {/* TAB: Automated Low-Stock Notification & Threshold Center */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {/* KPI Breakdown */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Unacknowledged</div>
              <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                {lowStockAlerts.filter((a) => a.status === 'active').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Triggering dashboard &amp; header alerts</div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Out of Stock (0 Units)</div>
              <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1 tabular-nums">
                {lowStockAlerts.filter((a) => a.status !== 'resolved' && a.severity === 'out_of_stock').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Immediate replenishment required</div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Critical (&le;{lowStockSettings.criticalPercentOfMin}% of Min)</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {lowStockAlerts.filter((a) => a.status !== 'resolved' && a.severity === 'critical').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Escalated severity alerts</div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Auto-Resolved</div>
              <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {lowStockAlerts.filter((a) => a.status === 'resolved').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Restocked above minimum threshold</div>
            </div>
          </div>

          {/* Automation Rules Config */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Automated Threshold Monitor Rules
                </h3>
                <p className="text-xs text-slate-500">
                  Evaluates stock against product minimum thresholds in real time across POS sales, transfers, and adjustments.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scanLowStockAlerts('Manual Threshold Scan')}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap"
                >
                  Scan Thresholds Now
                </button>
                <button
                  type="button"
                  disabled={activeLowStockCount === 0}
                  onClick={acknowledgeAllLowStockAlerts}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold disabled:opacity-40 whitespace-nowrap"
                >
                  Acknowledge All ({activeLowStockCount})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowStockSettings.autoMonitorEnabled}
                  onChange={(e) => updateLowStockSettings({ autoMonitorEnabled: e.target.checked })}
                  className="mt-0.5 accent-indigo-600"
                />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">Auto-Trigger Alerts</div>
                  <div className="text-[11px] text-slate-500">Notify dashboard when stock &le; min threshold</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowStockSettings.notifyOnPosDeduction}
                  onChange={(e) => updateLowStockSettings({ notifyOnPosDeduction: e.target.checked })}
                  className="mt-0.5 accent-indigo-600"
                />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">Live POS Toast Alerts</div>
                  <div className="text-[11px] text-slate-500">Alert immediately during checkout deductions</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowStockSettings.autoCreateRequisitionOnOutOfStock}
                  onChange={(e) => updateLowStockSettings({ autoCreateRequisitionOnOutOfStock: e.target.checked })}
                  className="mt-0.5 accent-indigo-600"
                />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">Auto-Draft PR on Zero Stock</div>
                  <div className="text-[11px] text-slate-500">Create pending requisition at 0 units</div>
                </div>
              </label>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <label className="block font-bold text-slate-800 dark:text-slate-100 mb-1">
                  Critical Severity Cutoff (% of Min)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={10}
                    max={90}
                    value={lowStockSettings.criticalPercentOfMin}
                    onChange={(e) =>
                      updateLowStockSettings({
                        criticalPercentOfMin: Math.min(90, Math.max(10, parseInt(e.target.value) || 40)),
                      })
                    }
                    className="w-20 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold tabular-nums"
                  />
                  <span className="text-[11px] text-slate-500">% of min</span>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'active', 'acknowledged', 'resolved'] as const).map((statusKey) => (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setAlertStatusFilter(statusKey)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      alertStatusFilter === statusKey
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {statusKey}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={alertBranchFilter}
                  onChange={(e) => setAlertBranchFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  <option value="all">All Locations</option>
                  {INITIAL_BRANCHES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name.split(' - ')[0]}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Filter SKU or product..."
                    value={alertSearch}
                    onChange={(e) => setAlertSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-48"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Product &amp; SKU</th>
                    <th className="py-3 px-4">Branch</th>
                    <th className="py-3 px-4 text-right">Stock / Min</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Trigger Event</th>
                    <th className="py-3 px-4">State</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLowStockAlerts.map((alert) => {
                    const matchedProd = products.find((p) => p.id === alert.productId);
                    const severityText =
                      alert.severity === 'out_of_stock'
                        ? 'Out of Stock'
                        : alert.severity === 'critical'
                        ? 'Critical'
                        : 'Low Stock';
                    const severityColor =
                      alert.severity === 'out_of_stock'
                        ? 'text-rose-700 dark:text-rose-400'
                        : alert.severity === 'critical'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-sky-700 dark:text-sky-400';

                    return (
                      <tr key={alert.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{alert.productName}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {alert.sku} • {alert.category}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-semibold">{alert.branchName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <span className={`font-extrabold ${alert.currentStock === 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                            {alert.currentStock}
                          </span>
                          <span className="text-slate-400"> / {alert.threshold}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`font-bold text-[11px] uppercase ${severityColor}`}>
                            {severityText}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800 dark:text-slate-200">{alert.triggeredBy}</div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            {new Date(alert.triggeredAt).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {alert.status === 'resolved' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Resolved
                            </span>
                          ) : alert.status === 'acknowledged' ? (
                            <span className="text-slate-600 dark:text-slate-400 font-semibold text-[11px]">
                              Ack{alert.acknowledgedBy ? ` by ${alert.acknowledgedBy.split(' ')[0]}` : ''}
                            </span>
                          ) : (
                            <span className="text-amber-700 dark:text-amber-400 font-bold text-[11px]">
                              Active Alert
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {matchedProd && (
                              <button
                                type="button"
                                onClick={() => handleOpenThresholdModal(matchedProd)}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold whitespace-nowrap"
                              >
                                Edit Min
                              </button>
                            )}
                            {alert.status !== 'resolved' && (
                              <button
                                type="button"
                                onClick={() => createRequisitionFromAlert(alert.id)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                              >
                                <FilePlus2 className="w-3 h-3" />
                                Create PR
                              </button>
                            )}
                            {alert.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => acknowledgeLowStockAlert(alert.id)}
                                className="px-2 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                              >
                                <Check className="w-3 h-3" />
                                Ack
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredLowStockAlerts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500 font-semibold">
                        No low-stock threshold alerts match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Batches & Expiry Tracker */}
      {activeTab === 'batches' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-4">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                FMCG & Pharma Batches Audit
              </h3>
              <p className="text-[11px] text-slate-400">Track lot numbers, expiration risk & storage compliance</p>
            </div>
            <button
              onClick={() => {
                setBatchForm({
                  productId: products[0]?.id || '',
                  batchNumber: `LOT-${Date.now().toString().slice(-4)}`,
                  quantity: 50,
                  expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
                  costPrice: 2.80,
                  supplierId: 'sup-1',
                });
                setIsAddBatchModalOpen(true);
              }}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log New Batch</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Batch / Lot #</th>
                  <th className="py-3 px-4">Product Name & SKU</th>
                  <th className="py-3 px-4">Batch Qty</th>
                  <th className="py-3 px-4">Unit Cost</th>
                  <th className="py-3 px-4">Expiration Date</th>
                  <th className="py-3 px-4">Days Left</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allBatches.map((batch) => {
                  const daysUntil = Math.ceil(
                    (new Date(batch.expiryDate).getTime() - Date.now()) / (1000 * 3600 * 24)
                  );
                  const isExp = daysUntil <= 0;
                  const isSoon = daysUntil > 0 && daysUntil <= 14;

                  return (
                    <tr key={batch.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {batch.batchNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{batch.productName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{batch.sku}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold">{batch.quantity} {batch.unit}s</td>
                      <td className="py-3 px-4">${batch.costPrice.toFixed(2)}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{batch.expiryDate}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-bold ${
                            isExp ? 'text-rose-700' : isSoon ? 'text-amber-700' : 'text-slate-700'
                          }`}
                        >
                          {isExp ? 'EXPIRED' : `${daysUntil} days`}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isExp
                              ? 'bg-rose-100 text-rose-800'
                              : isSoon
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isExp ? 'Expired' : isSoon ? 'Expiring Soon' : 'Good Condition'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Inter-Branch Stock Transfers */}
      {activeTab === 'transfers' && <StockTransfersTab />}

      {/* TAB 4: Inventory Adjustments & Shrinkage */}
      {activeTab === 'adjustments' && <InventoryAdjustmentsTab />}

      {/* TAB 5: Logistics & Shipments */}
      {activeTab === 'shipments' && <ShipmentTrackingTab />}

      {/* TAB 6: AI Demand & Min/Max Buffers */}
      {activeTab === 'forecast' && <MinMaxForecastTab />}

      {/* --- ADD PRODUCT MODAL --- */}
      {isAddProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Create New Product in Catalog</h3>
              <button onClick={() => setIsAddProductModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GRO-TEA-100"
                    value={newProductForm.sku}
                    onChange={(e) => setNewProductForm({ ...newProductForm, sku: e.target.value.toUpperCase() })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Barcode *</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (newProductForm.sku) {
                            const ean = BarcodeGenerator.fromSKU(newProductForm.sku, {
                              existingBarcodes: products.map((p) => p.barcode),
                              category: newProductForm.category,
                            });
                            setNewProductForm((prev) => ({ ...prev, barcode: ean }));
                            setNewProductBarcodeFormat('EAN-13');
                          }
                        }}
                        className="text-slate-600 hover:text-slate-900 font-bold text-[10px] flex items-center gap-0.5"
                      >
                        From SKU
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => handleAutoGenerateNewBarcode()}
                        className="text-indigo-600 hover:text-indigo-800 font-bold text-[10px] flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        Auto-Gen
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      required
                      placeholder="e.g. 200849201928"
                      value={newProductForm.barcode}
                      onChange={(e) => setNewProductForm({ ...newProductForm, barcode: e.target.value })}
                      className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                    />
                    <select
                      value={newProductBarcodeFormat}
                      onChange={(e) => {
                        const fmt = e.target.value as BarcodeFormat;
                        setNewProductBarcodeFormat(fmt);
                        handleAutoGenerateNewBarcode(fmt);
                      }}
                      className="p-2 bg-slate-100 border border-slate-200 rounded-xl text-[10px] font-semibold"
                    >
                      <option value="EAN-13">EAN-13</option>
                      <option value="UPC-A">UPC-A</option>
                      <option value="CODE-128">Code 128</option>
                      <option value="INTERNAL-SKU">Internal</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Barcode Visual Preview Widget in Form */}
              {newProductForm.barcode && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarcodeGraphic
                      value={newProductForm.barcode}
                      format={newProductBarcodeFormat}
                      height={28}
                      barWidth={1.2}
                      showText={false}
                      className="p-1 border border-slate-300"
                    />
                    <div>
                      <span className="text-[10px] font-bold text-slate-700 block">
                        Unique Barcode: <span className="font-mono text-indigo-700">{newProductForm.barcode}</span>
                      </span>
                      <span className="text-[9px] text-emerald-600 font-semibold">
                        ✓ Guaranteed unique against catalog • Ready for POS Scanner
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAutoGenerateNewBarcode()}
                    className="p-1 text-slate-400 hover:text-indigo-600"
                    title="Regenerate"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Green Matcha Tea (100g)"
                  value={newProductForm.name}
                  onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newProductForm.category}
                    onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {['Groceries', 'Beverages', 'Pharma & Health', 'Personal Care', 'Electronics', 'Bakery', 'Apparel'].map(
                      (c) => (
                        <option key={c} value={c}>{c}</option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    value={newProductForm.unit}
                    onChange={(e) => setNewProductForm({ ...newProductForm, unit: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Selling Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProductForm.price}
                    onChange={(e) => setNewProductForm({ ...newProductForm, price: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cost Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProductForm.costPrice}
                    onChange={(e) => setNewProductForm({ ...newProductForm, costPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reorder Level</label>
                  <input
                    type="number"
                    value={newProductForm.reorderLevel}
                    onChange={(e) => setNewProductForm({ ...newProductForm, reorderLevel: parseInt(e.target.value) || 10 })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="perishable-check"
                  checked={newProductForm.isPerishable}
                  onChange={(e) => setNewProductForm({ ...newProductForm, isPerishable: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <label htmlFor="perishable-check" className="text-xs font-semibold text-slate-800">
                  Perishable Item (Enforce batch & expiry tracking)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddProductModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- INTER-BRANCH TRANSFER MODAL --- */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Inter-Branch Stock Transfer</h3>
              <button onClick={() => setIsTransferModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteTransfer} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Item to Transfer</label>
                <select
                  value={transferForm.productId}
                  onChange={(e) => setTransferForm({ ...transferForm, productId: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">From Branch</label>
                  <select
                    value={transferForm.fromBranchId}
                    onChange={(e) => setTransferForm({ ...transferForm, fromBranchId: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {INITIAL_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>{b.name.split(' - ')[0]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">To Destination</label>
                  <select
                    value={transferForm.toBranchId}
                    onChange={(e) => setTransferForm({ ...transferForm, toBranchId: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {INITIAL_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>{b.name.split(' - ')[0]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transfer Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={transferForm.quantity}
                  onChange={(e) => setTransferForm({ ...transferForm, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- STOCK ADJUSTMENT MODAL --- */}
      {isAdjustmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Stock Level Adjustment</h3>
              <button onClick={() => setIsAdjustmentModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteAdjustment} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantity Delta (+ or -)</label>
                <input
                  type="number"
                  value={adjustForm.deltaQty}
                  onChange={(e) => setAdjustForm({ ...adjustForm, deltaQty: parseInt(e.target.value) || 0 })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm"
                />
                <span className="text-[10px] text-slate-400">Use positive numbers to add stock, negative to deduct.</span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Adjustment</label>
                <select
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Audit Count Correction">Audit Count Correction</option>
                  <option value="Damaged / Spoilage">Damaged / Spoilage</option>
                  <option value="Customer Return Restock">Customer Return Restock</option>
                  <option value="Theft / Shrinkage">Theft / Shrinkage</option>
                  <option value="Marketing Samples">Marketing Samples</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAdjustmentModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Apply Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD BATCH MODAL --- */}
      {isAddBatchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Log New Inventory Batch</h3>
              <button onClick={() => setIsAddBatchModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteAddBatch} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch / Lot Number</label>
                <input
                  type="text"
                  required
                  value={batchForm.batchNumber}
                  onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity in Batch</label>
                  <input
                    type="number"
                    min="1"
                    value={batchForm.quantity}
                    onChange={(e) => setBatchForm({ ...batchForm, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiration Date</label>
                  <input
                    type="date"
                    required
                    value={batchForm.expiryDate}
                    onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddBatchModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* --- THRESHOLD EDIT MODAL --- */}
      {thresholdEditTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Configure Minimum Alert Threshold</h3>
                <p className="text-[11px] text-slate-400 font-mono">{thresholdEditTarget.sku}</p>
              </div>
              <button
                type="button"
                onClick={() => setThresholdEditTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveThreshold} className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-100">
                {thresholdEditTarget.name}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Min Threshold (Alert Trigger)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={thresholdEditTarget.minLevel}
                    onChange={(e) =>
                      setThresholdEditTarget({
                        ...thresholdEditTarget,
                        minLevel: Math.max(0, parseInt(e.target.value) || 0),
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Max Restock Target
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={thresholdEditTarget.maxLevel}
                    onChange={(e) =>
                      setThresholdEditTarget({
                        ...thresholdEditTarget,
                        maxLevel: Math.max(1, parseInt(e.target.value) || 1),
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm tabular-nums"
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                Saving immediately re-evaluates stock across all 3 branches and triggers dashboard alerts for any branch at or below the minimum threshold.
              </p>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setThresholdEditTarget(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
                >
                  Save Threshold
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- BARCODE GENERATOR & LABEL DESIGNER MODAL --- */}
      <BarcodeGeneratorModal
        isOpen={isBarcodeModalOpen}
        onClose={() => setIsBarcodeModalOpen(false)}
        initialProductId={barcodeModalInitialProductId}
      />

      {/* --- SKU QR CODE & MOBILE LOOKUP MODAL --- */}
      <SkuQrDetailModal
        product={qrDetailProduct}
        onClose={() => setQrDetailProduct(null)}
        onOpenMobilePreview={onOpenMobileLookup}
      />
    </div>
  );
};
