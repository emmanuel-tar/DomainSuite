import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, PaymentMethod, PaymentRecord, Customer } from '../../types';
import {
  Search,
  Barcode,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Tag,
  CreditCard,
  Banknote,
  Smartphone,
  Gift,
  Award,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Percent,
  Check,
  AlertTriangle,
  User,
  X,
  Layers,
  Clock,
  Wifi,
  WifiOff,
  Database,
  RefreshCw,
} from 'lucide-react';
import { OfflineSyncModal } from './OfflineSyncModal';
import { isThermalPrinterConnected, triggerCashDrawerKick } from '../../utils/windowsHardware';

export const POSView: React.FC<{
  onOpenReturnsModal: () => void;
  onOpenShiftModal: () => void;
}> = ({ onOpenReturnsModal, onOpenShiftModal }) => {
  const {
    isOnline,
    setIsOnline,
    offlineQueueCount,
    syncOfflineQueue,
    isSyncing,
    products,
    cart,
    addToCart,
    updateCartQuantity,
    setCartQuantity,
    applyItemDiscount,
    removeFromCart,
    clearCart,
    activeCustomer,
    setActiveCustomer,
    orderDiscountPercent,
    setOrderDiscountPercent,
    heldOrders,
    holdCurrentOrder,
    resumeOrder,
    deleteHeldOrder,
    completeCheckout,
    customers,
    activeBranchId,
    currentBranch,
    quickAddBarcode,
    addNotification,
    discountRules,
    businessSettings,
    registerPrinterMappings,
    activeRegisterId,
    setActiveRegisterId,
    loyaltySettings,
    calculateOrderPointsEarned,
  } = useStore();

  const [isOfflineSyncModalOpen, setIsOfflineSyncModalOpen] = useState(false);

  // Search & Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [barcodeInput, setBarcodeInput] = useState<string>('');
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Payment Drawer Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('card');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [splitPayments, setSplitPayments] = useState<PaymentRecord[]>([]);
  const [splitAmountInput, setSplitAmountInput] = useState<string>('');
  const [checkoutNotes, setCheckoutNotes] = useState<string>('');

  // Loyalty Points Redemption
  const [pointsToRedeem, setPointsToRedeem] = useState<number>(0);

  // Customer Selector Modal
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  // Discount Modal for specific item
  const [editingDiscountSku, setEditingDiscountSku] = useState<string | null>(null);
  const [itemDiscountInput, setItemDiscountInput] = useState<number>(0);

  // Coupon code
  const [couponCode, setCouponCode] = useState('');

  const categories = ['All', 'Groceries', 'Beverages', 'Pharma & Health', 'Bakery', 'Electronics', 'Personal Care', 'Apparel'];
  const currency = businessSettings.currencySymbol || '$';

  // Global Windows USB HID Barcode Scanner Wedge listener
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const handleGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const now = Date.now();
      if (now - lastKeyTime > 80) {
        buffer = '';
      }
      lastKeyTime = now;

      if (e.key === 'Enter' && buffer.length >= 4) {
        e.preventDefault();
        const scanned = buffer;
        buffer = '';
        const matched = quickAddBarcode(scanned);
        if (!matched) {
          addNotification('Barcode Scanner', `Unrecognized HID scan: ${scanned}`, 'warning');
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [quickAddBarcode, addNotification]);

  // Barcode quick submit
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const success = quickAddBarcode(barcodeInput);
    if (success) {
      setBarcodeInput('');
    } else {
      addNotification('Barcode Not Found', `No product matching barcode/SKU: ${barcodeInput}`, 'error');
    }
  };

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery);
    return matchesCat && matchesSearch;
  });

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const itemDiscounts = cart.reduce(
    (sum, item) => sum + item.product.price * ((item.discountPercent || 0) / 100) * item.quantity,
    0
  );
  const orderDiscountAmount = (subtotal - itemDiscounts) * (orderDiscountPercent / 100);

  const totalTax = cart.reduce((sum, item) => {
    const discountedPrice = item.product.price * (1 - (item.discountPercent || 0) / 100);
    return sum + discountedPrice * item.quantity * item.product.taxRate;
  }, 0);

  const preLoyaltyTotal = Math.max(0, subtotal - itemDiscounts - orderDiscountAmount + totalTax);
  const maxRedeemableCash = preLoyaltyTotal * ((loyaltySettings.maxRedeemPercentOfOrder || 100) / 100);
  const maxRedeemablePoints =
    activeCustomer &&
    loyaltySettings.enabled &&
    activeCustomer.loyaltyPoints >= loyaltySettings.minRedeemPoints
      ? Math.min(
          activeCustomer.loyaltyPoints,
          Math.floor(maxRedeemableCash / Math.max(0.001, loyaltySettings.pointRedemptionValue))
        )
      : 0;

  const effectivePointsToRedeem = Math.max(0, Math.min(pointsToRedeem, maxRedeemablePoints));
  const loyaltyDiscountAmount = Number(
    (effectivePointsToRedeem * loyaltySettings.pointRedemptionValue).toFixed(2)
  );
  const totalDiscounts = itemDiscounts + orderDiscountAmount + loyaltyDiscountAmount;
  const grandTotal = Math.max(0, preLoyaltyTotal - loyaltyDiscountAmount);
  const estimatedPointsToEarn =
    activeCustomer && loyaltySettings.enabled
      ? calculateOrderPointsEarned(grandTotal, activeCustomer.tier)
      : 0;

  useEffect(() => {
    if (pointsToRedeem > maxRedeemablePoints) {
      setPointsToRedeem(maxRedeemablePoints);
    }
  }, [maxRedeemablePoints, pointsToRedeem]);

  // Coupon handler synced with StoreContext discountRules
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponCode.trim().toUpperCase();
    if (!code) return;

    const matchedRule = discountRules.find(
      (r) =>
        r.active &&
        r.code.toUpperCase() === code &&
        (r.branchId === 'all' || r.branchId === activeBranchId)
    );

    if (matchedRule) {
      setOrderDiscountPercent(matchedRule.discountPercent);
      addNotification(
        'Promotion Applied',
        `${matchedRule.name} (${matchedRule.code}) applied: ${matchedRule.discountPercent}% off.`,
        'success'
      );
      setCouponCode('');
    } else {
      const activeCodes = discountRules
        .filter((r) => r.active && (r.branchId === 'all' || r.branchId === activeBranchId))
        .map((r) => r.code)
        .join(', ');
      addNotification(
        'Invalid or Inactive Promo Code',
        activeCodes ? `Active codes: ${activeCodes}` : 'No active discount campaigns available.',
        'warning'
      );
    }
  };

  // Open Checkout
  const handleOpenPayment = () => {
    if (cart.length === 0) return;
    setCashTendered(grandTotal.toFixed(2));
    setSplitPayments([{ method: 'card', amount: Number(grandTotal.toFixed(2)) }]);
    setSplitAmountInput(grandTotal.toFixed(2));
    setIsPaymentModalOpen(true);
  };

  // Finalize Transaction
  const handleConfirmPayment = () => {
    let payments: PaymentRecord[] = [];

    if (grandTotal <= 0 && effectivePointsToRedeem > 0) {
      payments = [
        {
          method: 'loyalty_points',
          amount: loyaltyDiscountAmount,
          reference: `${effectivePointsToRedeem} pts redeemed`,
        },
      ];
    } else if (selectedPaymentMethod === 'cash') {
      const tenderedNum = parseFloat(cashTendered) || grandTotal;
      payments = [{ method: 'cash', amount: Number(grandTotal.toFixed(2)), reference: `Tendered: ${currency}${tenderedNum.toFixed(2)}` }];
    } else if (selectedPaymentMethod === 'split') {
      payments = splitPayments;
    } else if (selectedPaymentMethod === 'loyalty_points') {
      payments = [{ method: 'loyalty_points', amount: Number(grandTotal.toFixed(2)), reference: `${effectivePointsToRedeem} pts` }];
    } else {
      payments = [
        {
          method: selectedPaymentMethod,
          amount: Number(grandTotal.toFixed(2)),
          reference: `${selectedPaymentMethod.toUpperCase()}-AUTH-${Math.floor(1000 + Math.random() * 9000)}`,
        },
      ];
    }

    completeCheckout(payments, checkoutNotes, effectivePointsToRedeem);

    const activeRegMapping =
      registerPrinterMappings.find((m) => m.registerId === activeRegisterId) ||
      registerPrinterMappings[0];

    if (
      activeRegMapping?.autoKickCashDrawer &&
      isThermalPrinterConnected() &&
      payments.some((p) => p.method === 'cash')
    ) {
      triggerCashDrawerKick().catch(() => {});
    }

    setIsPaymentModalOpen(false);
    setPointsToRedeem(0);
    setCheckoutNotes('');
  };

  // Handle Split Payment Add
  const handleAddSplitPayment = () => {
    const amt = parseFloat(splitAmountInput) || 0;
    if (amt <= 0) return;

    setSplitPayments((prev) => [...prev, { method: selectedPaymentMethod, amount: amt }]);
  };

  const totalSplitAllocated = splitPayments.reduce((s, p) => s + p.amount, 0);
  const remainingSplitDue = Math.max(0, grandTotal - totalSplitAllocated);

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-slate-100">
      {/* LEFT AREA: Catalog & Fast Lookup */}
      <div className="flex-1 flex flex-col p-4 overflow-y-auto space-y-4">
        {/* Offline Outage Resiliency Banner */}
        {(!isOnline || offlineQueueCount > 0) && (
          <div
            className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs transition-all ${
              !isOnline
                ? 'bg-amber-500/10 border-amber-300 text-amber-950'
                : 'bg-indigo-500/10 border-indigo-200 text-indigo-950'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  !isOnline ? 'bg-amber-500 text-white shadow-xs' : 'bg-indigo-600 text-white'
                }`}
              >
                {!isOnline ? <WifiOff className="w-4 h-4" /> : <Database className="w-4 h-4" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-xs tracking-tight">
                    {!isOnline
                      ? 'POS Offline Outage Mode Active (IndexedDB Persistent Storage)'
                      : 'Pending Offline Transactions Awaiting Cloud Reconciliation'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      !isOnline
                        ? 'bg-amber-200 text-amber-900 animate-pulse'
                        : 'bg-indigo-100 text-indigo-800'
                    }`}
                  >
                    {offlineQueueCount} in local queue
                  </span>
                </div>
                <p className="text-[11px] opacity-80 mt-0.5">
                  {!isOnline
                    ? 'Temporary network outage detected. Transactions continue without disruption; receipts are stored in local IndexedDB and will auto-sync to Central ERP ledger when connection restores.'
                    : 'System is back online. Transactions processed during the outage are staged in IndexedDB.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {isOnline && offlineQueueCount > 0 && (
                <button
                  id="pos-banner-sync-now-btn"
                  onClick={syncOfflineQueue}
                  disabled={isSyncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing...' : `Sync Now (${offlineQueueCount})`}</span>
                </button>
              )}
              <button
                id="pos-banner-manage-queue-btn"
                onClick={() => setIsOfflineSyncModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold shadow-xs transition-all"
              >
                <Database className="w-3.5 h-3.5 text-indigo-600" />
                <span>Offline Engine Hub</span>
              </button>
            </div>
          </div>
        )}

        {/* Top Fast Barcode & Search Bar */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center gap-3">
          {/* Barcode Scanner Input */}
          <form onSubmit={handleBarcodeSubmit} className="flex-1 w-full flex items-center gap-2">
            <div className="relative flex-1">
              <Barcode className="w-4 h-4 text-indigo-600 absolute left-3 top-3" />
              <input
                ref={barcodeInputRef}
                type="text"
                id="pos-barcode-input"
                placeholder="Scan or type barcode (e.g. 8901000101)..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              id="pos-scan-btn"
              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors shrink-0 shadow-xs"
            >
              Scan
            </button>
          </form>

          {/* Active POS Register & Mapped Receipt Printer */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              id="pos-register-select"
              value={activeRegisterId}
              onChange={(e) => setActiveRegisterId(e.target.value)}
              aria-label="Select active POS register"
              className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              title={
                registerPrinterMappings.find((r) => r.registerId === activeRegisterId)
                  ?.printerName || 'Default Receipt Printer'
              }
            >
              {registerPrinterMappings.map((reg) => (
                <option key={reg.registerId} value={reg.registerId}>
                  {reg.registerId} · {reg.printerName.split(' (')[0]} ({reg.paperWidthMm}mm)
                </option>
              ))}
            </select>
          </div>

          {/* Text Search */}
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              id="pos-text-search-input"
              placeholder="Search product / SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              id={`cat-btn-${cat.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 flex-1">
          {filteredProducts.map((product) => {
            const branchStock = product.stockByBranch[activeBranchId] || 0;
            const isLowStock = branchStock <= product.reorderLevel;
            const isOutOfStock = branchStock === 0;

            return (
              <div
                key={product.id}
                id={`pos-product-${product.sku}`}
                onClick={() => addToCart(product)}
                className={`bg-white rounded-2xl border p-3 flex flex-col justify-between transition-all cursor-pointer select-none group hover:shadow-md hover:border-indigo-400 active:scale-[0.98] ${
                  isOutOfStock ? 'opacity-60 border-slate-200 bg-slate-50' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {product.category}
                    </span>
                    {product.isPerishable && (
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        Perishable
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 group-hover:text-indigo-600 line-clamp-2 transition-colors">
                    {product.name}
                  </h4>
                  <p className="text-[10px] font-mono text-slate-400 mt-0.5">{product.sku}</p>
                </div>

                <div className="pt-3 mt-2 border-t border-slate-100 flex items-end justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Price:</span>
                    <span className="text-sm font-extrabold text-slate-900">${product.price.toFixed(2)}</span>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isOutOfStock
                          ? 'bg-rose-100 text-rose-800'
                          : isLowStock
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {branchStock} {product.unit}s
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT AREA: High-Speed POS Cart & Billing Panel */}
      <div className="w-full lg:w-96 bg-white border-l border-slate-200 flex flex-col justify-between shrink-0 shadow-lg">
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                Order Cart ({cart.reduce((s, i) => s + i.quantity, 0)} Items)
              </h3>
            </div>
            {cart.length > 0 && (
              <button
                id="pos-clear-cart-btn"
                onClick={clearCart}
                className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          {/* Customer Attachment Bar */}
          <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
            {activeCustomer ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px]">
                    {activeCustomer.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{activeCustomer.name}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">
                      ★ {activeCustomer.loyaltyPoints} pts ({activeCustomer.tier})
                    </div>
                  </div>
                </div>
                <button
                  id="remove-customer-btn"
                  onClick={() => {
                    setActiveCustomer(null);
                    setPointsToRedeem(0);
                  }}
                  className="text-slate-400 hover:text-rose-600 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                id="pos-attach-customer-btn"
                onClick={() => setIsCustomerModalOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 py-1 text-slate-600 hover:text-indigo-600 font-semibold text-xs transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>Attach Customer / Loyalty Account</span>
              </button>
            )}
          </div>
        </div>

        {/* Cart Line Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[38vh]">
          {cart.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <ShoppingCart className="w-8 h-8 mx-auto opacity-30" />
              <p className="text-xs font-medium">Cart is currently empty</p>
              <p className="text-[11px] text-slate-400">Scan barcodes or click products on the left</p>
            </div>
          ) : (
            cart.map((item) => {
              const basePrice = item.product.price;
              const hasDiscount = (item.discountPercent || 0) > 0;
              const effectivePrice = basePrice * (1 - (item.discountPercent || 0) / 100);
              const lineTotal = effectivePrice * item.quantity;

              return (
                <div
                  key={item.product.sku}
                  className="p-2.5 bg-slate-50/80 rounded-xl border border-slate-200/80 text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <h5 className="font-bold text-slate-900">{item.product.name}</h5>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                        <span>${item.product.price.toFixed(2)}/ea</span>
                        {item.selectedBatch && (
                          <span className="bg-slate-200 px-1 rounded text-slate-700">
                            Batch: {item.selectedBatch.batchNumber}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">${lineTotal.toFixed(2)}</div>
                      {hasDiscount && (
                        <span className="text-[9px] text-emerald-700 font-bold">
                          -{item.discountPercent}% off
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Line Controls: Qty Stepper & Item Discount */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateCartQuantity(item.product.sku, -1)}
                        className="w-5 h-5 rounded bg-white border border-slate-300 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700"
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => setCartQuantity(item.product.sku, parseInt(e.target.value) || 1)}
                        className="w-8 text-center bg-white border border-slate-200 rounded font-bold text-xs py-0.5"
                      />
                      <button
                        onClick={() => updateCartQuantity(item.product.sku, 1)}
                        className="w-5 h-5 rounded bg-white border border-slate-300 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingDiscountSku(item.product.sku);
                          setItemDiscountInput(item.discountPercent || 0);
                        }}
                        className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-0.5"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        <span>{hasDiscount ? `${item.discountPercent}% Disc` : 'Add Disc'}</span>
                      </button>

                      <button
                        onClick={() => removeFromCart(item.product.sku)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Billing Summary & Action Controls */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
          {/* Coupon Code Input */}
          <form onSubmit={handleApplyCoupon} className="flex gap-1.5">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Promo code (SAVE10, APEXVIP)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold"
            >
              Apply
            </button>
          </form>

          {/* Loyalty Points Earn & Redemption Box when customer attached */}
          {activeCustomer && loyaltySettings.enabled && (
            <div className="bg-amber-50/90 border border-amber-200 p-2.5 rounded-xl text-xs space-y-2">
              <div className="flex items-center justify-between text-amber-950 font-bold text-[11px]">
                <span className="flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-600" />
                  {activeCustomer.tier} Loyalty ({loyaltySettings.tierMultipliers[activeCustomer.tier]}x)
                </span>
                <span className="tabular-nums">
                  Earn: +{estimatedPointsToEarn} pts
                </span>
              </div>

              {maxRedeemablePoints > 0 ? (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      id="pos-loyalty-slider"
                      type="range"
                      min="0"
                      max={maxRedeemablePoints}
                      step="1"
                      value={effectivePointsToRedeem}
                      onChange={(e) => setPointsToRedeem(parseInt(e.target.value, 10) || 0)}
                      className="flex-1 accent-amber-600"
                    />
                    <input
                      id="pos-loyalty-points-input"
                      type="number"
                      min="0"
                      max={maxRedeemablePoints}
                      value={effectivePointsToRedeem}
                      onChange={(e) =>
                        setPointsToRedeem(
                          Math.max(0, Math.min(maxRedeemablePoints, parseInt(e.target.value, 10) || 0))
                        )
                      }
                      aria-label="Points to redeem"
                      className="w-16 px-1.5 py-0.5 bg-white border border-amber-300 rounded font-mono font-bold text-right text-amber-900 tabular-nums"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <div className="flex items-center gap-1">
                      {[
                        { label: 'Clear', val: 0 },
                        { label: '50%', val: Math.floor(maxRedeemablePoints * 0.5) },
                        { label: 'Max', val: maxRedeemablePoints },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setPointsToRedeem(preset.val)}
                          className="px-2 py-0.5 bg-white hover:bg-amber-100 border border-amber-200 rounded font-semibold text-amber-900"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono font-bold text-amber-900 tabular-nums">
                      -{currency}{loyaltyDiscountAmount.toFixed(2)} off
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-[11px] text-amber-800">
                  {activeCustomer.loyaltyPoints < loyaltySettings.minRedeemPoints
                    ? `Balance: ${activeCustomer.loyaltyPoints} pts (min ${loyaltySettings.minRedeemPoints} pts required to redeem)`
                    : 'Add items to cart to redeem available points.'}
                </div>
              )}
            </div>
          )}

          {/* Financial Breakdown */}
          <div className="space-y-1 text-xs text-slate-600 border-t border-slate-200/80 pt-2">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-800">${subtotal.toFixed(2)}</span>
            </div>
            {totalDiscounts > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discounts & Promos:</span>
                <span>-${totalDiscounts.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Tax / VAT Est:</span>
              <span>${totalTax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Payable Total:</span>
              <span className="text-indigo-700">${grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Action Row: Hold Order & Pay Button */}
          <div className="grid grid-cols-3 gap-2">
            <button
              id="pos-hold-order-btn"
              onClick={() => holdCurrentOrder()}
              disabled={cart.length === 0}
              className="px-2.5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold disabled:opacity-40 flex items-center justify-center gap-1 transition-colors"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Hold</span>
            </button>

            <button
              id="pos-pay-now-btn"
              onClick={handleOpenPayment}
              disabled={cart.length === 0}
              className={`col-span-2 px-4 py-2.5 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-40 flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                !isOnline
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {!isOnline ? <WifiOff className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
              <span>
                {!isOnline
                  ? `Offline Charge $${grandTotal.toFixed(2)}`
                  : `Charge $${grandTotal.toFixed(2)}`}
              </span>
            </button>
          </div>

          {/* Held Orders quick peek */}
          {heldOrders.length > 0 && (
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                <span>Held Carts ({heldOrders.length})</span>
              </div>
              <div className="space-y-1">
                {heldOrders.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{h.customer?.name || 'Guest'}</span>
                      <span className="text-slate-400 text-[10px] block">
                        {h.timestamp} • {h.cart.length} items
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => resumeOrder(h.id)}
                        className="px-2 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded text-[10px] font-bold"
                      >
                        Resume
                      </button>
                      <button
                        onClick={() => deleteHeldOrder(h.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --- PAYMENT DRAWER / CHECKOUT MODAL --- */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Payment Tender & Settlement</h3>
                <p className="text-xs text-slate-400">Total Payable: ${grandTotal.toFixed(2)}</p>
              </div>
              <button
                id="close-payment-modal"
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Loyalty Points Summary & Quick Redemption inside Payment Modal */}
              {activeCustomer && loyaltySettings.enabled && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950">
                      {activeCustomer.name} · {activeCustomer.loyaltyPoints.toLocaleString()} pts available
                    </span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      Will earn +{estimatedPointsToEarn} pts
                    </span>
                  </div>
                  {maxRedeemablePoints > 0 && (
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-amber-200/70">
                      <span className="text-amber-900 tabular-nums">
                        Redeeming <strong>{effectivePointsToRedeem} pts</strong> (-{currency}{loyaltyDiscountAmount.toFixed(2)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPointsToRedeem(maxRedeemablePoints);
                            const nextTotal = Math.max(0, preLoyaltyTotal - maxRedeemablePoints * loyaltySettings.pointRedemptionValue);
                            setCashTendered(nextTotal.toFixed(2));
                          }}
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-md font-semibold text-[11px]"
                        >
                          Redeem Max ({maxRedeemablePoints})
                        </button>
                        {effectivePointsToRedeem > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPointsToRedeem(0);
                              setCashTendered(preLoyaltyTotal.toFixed(2));
                            }}
                            className="px-2 py-1 bg-white border border-amber-300 text-amber-900 rounded-md font-semibold text-[11px]"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {grandTotal <= 0 && effectivePointsToRedeem > 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center space-y-1">
                  <Award className="w-7 h-7 mx-auto text-emerald-600" />
                  <p className="text-xs font-bold text-emerald-900">
                    Order Fully Covered by {effectivePointsToRedeem} Loyalty Points
                  </p>
                  <p className="text-[11px] text-emerald-700 tabular-nums">
                    Discount applied: {currency}{loyaltyDiscountAmount.toFixed(2)} · Balance due: {currency}0.00
                  </p>
                </div>
              ) : (
                <>
              {/* Payment Method Selector Grid */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'card', label: 'Credit / Debit', icon: <CreditCard className="w-4 h-4" /> },
                    { id: 'cash', label: 'Cash Tender', icon: <Banknote className="w-4 h-4" /> },
                    { id: 'mobile_wallet', label: 'Apple / Google Pay', icon: <Smartphone className="w-4 h-4" /> },
                    { id: 'gift_voucher', label: 'Gift Voucher', icon: <Gift className="w-4 h-4" /> },
                    { id: 'split', label: 'Split Tender', icon: <Layers className="w-4 h-4" /> },
                  ].map((m) => (
                    <button
                      key={m.id}
                      id={`pay-method-${m.id}`}
                      type="button"
                      onClick={() => setSelectedPaymentMethod(m.id as PaymentMethod)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                        selectedPaymentMethod === m.id
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {m.icon}
                      <span className="text-[11px]">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>
                </>
              )}

              {/* Dynamic Method Panels */}
              {grandTotal > 0 && selectedPaymentMethod === 'cash' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cash Received from Customer ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      id="cash-tendered-input"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Fast Dollar Note Chips */}
                  <div className="flex gap-2">
                    {[
                      Math.ceil(grandTotal),
                      Math.ceil(grandTotal / 5) * 5,
                      Math.ceil(grandTotal / 10) * 10,
                      Math.ceil(grandTotal / 50) * 50 || 50,
                      100,
                    ]
                      .filter((val, i, arr) => arr.indexOf(val) === i && val >= grandTotal)
                      .slice(0, 4)
                      .map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setCashTendered(val.toFixed(2))}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold text-slate-800"
                        >
                          ${val}
                        </button>
                      ))}
                  </div>

                  {/* Change calculation */}
                  <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs text-slate-600 font-medium">Change to Return:</span>
                    <span className="text-base font-extrabold text-emerald-700">
                      ${Math.max(0, (parseFloat(cashTendered) || 0) - grandTotal).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {grandTotal > 0 && selectedPaymentMethod === 'card' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center space-y-2">
                  <CreditCard className="w-8 h-8 mx-auto text-indigo-600 animate-pulse" />
                  <p className="text-xs font-bold text-slate-800">Ready for Card Tap / Chip Insertion</p>
                  <p className="text-[11px] text-slate-400">Integrated EMV / NFC Terminal #01 online</p>
                </div>
              )}

              {grandTotal > 0 && selectedPaymentMethod === 'mobile_wallet' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center space-y-2">
                  <Smartphone className="w-8 h-8 mx-auto text-indigo-600 animate-bounce" />
                  <p className="text-xs font-bold text-slate-800">Present Phone or Smartwatch</p>
                  <p className="text-[11px] text-slate-400">Supports Apple Pay, Google Wallet & contactless NFC</p>
                </div>
              )}

              {grandTotal > 0 && selectedPaymentMethod === 'split' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                  <div className="flex justify-between font-bold">
                    <span>Remaining Balance Due:</span>
                    <span className="text-rose-700">${remainingSplitDue.toFixed(2)}</span>
                  </div>

                  <div className="space-y-1.5">
                    {splitPayments.map((p, i) => (
                      <div key={i} className="flex justify-between bg-white p-2 rounded-lg border border-slate-200">
                        <span className="uppercase font-semibold text-slate-700">{p.method}</span>
                        <span className="font-bold">${p.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  {remainingSplitDue > 0 && (
                    <div className="flex gap-2 pt-2 border-t border-slate-200">
                      <input
                        type="number"
                        value={splitAmountInput}
                        onChange={(e) => setSplitAmountInput(e.target.value)}
                        className="w-28 p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleAddSplitPayment}
                        className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 text-xs"
                      >
                        Add Tender
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Optional Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cashier Transaction Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. VIP discount authorized by Manager"
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {!isOnline && (
                <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                  <Database className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>IndexedDB Offline Storage:</strong> This payment will be stored safely in local browser database and synced automatically upon reconnection.
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  id="confirm-checkout-btn"
                  onClick={handleConfirmPayment}
                  className={`px-6 py-2 text-white rounded-xl text-xs font-extrabold shadow-md transition-all flex items-center gap-1.5 ${
                    !isOnline ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {!isOnline ? 'Save to Offline IndexedDB' : 'Authorize & Issue Receipt'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- CUSTOMER SELECTOR MODAL --- */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Attach Customer Profile</h3>
              <button onClick={() => setIsCustomerModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search name, phone (+1 555), or email..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {customers
                .filter(
                  (c) =>
                    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                    c.phone.includes(customerSearch) ||
                    c.email.toLowerCase().includes(customerSearch.toLowerCase())
                )
                .map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveCustomer(c);
                      setIsCustomerModalOpen(false);
                    }}
                    className="p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-xl cursor-pointer transition-all flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500">{c.phone} • {c.email}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        {c.tier} ({c.loyaltyPoints} pts)
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* --- ITEM DISCOUNT MODAL --- */}
      {editingDiscountSku && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-xs rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">Apply Line Discount (%)</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                value={itemDiscountInput}
                onChange={(e) => setItemDiscountInput(parseFloat(e.target.value) || 0)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
              />
              <Percent className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[5, 10, 15, 20].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setItemDiscountInput(pct)}
                  className="py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold"
                >
                  {pct}%
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingDiscountSku(null)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  applyItemDiscount(editingDiscountSku, itemDiscountInput);
                  setEditingDiscountSku(null);
                }}
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline Sync Center Modal */}
      <OfflineSyncModal
        isOpen={isOfflineSyncModalOpen}
        onClose={() => setIsOfflineSyncModalOpen(false)}
      />
    </div>
  );
};
