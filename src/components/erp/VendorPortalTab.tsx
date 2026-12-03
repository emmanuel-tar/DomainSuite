import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { PurchaseOrder, VendorDeliveryStatus } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  Building2,
  KeyRound,
  LogOut,
  Truck,
  PackageCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Send,
  ShieldCheck,
} from 'lucide-react';

interface AuthenticatedVendor {
  id: string;
  code: string;
  name: string;
  email: string;
}

interface VendorDirectoryItem extends AuthenticatedVendor {
  activated: boolean;
}

const DELIVERY_STATUS_OPTIONS: VendorDeliveryStatus[] = [
  'Awaiting Confirmation',
  'Confirmed & Packing',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered at Dock',
  'Delayed',
];

const CARRIER_PRESETS = [
  'DHL Freight',
  'FedEx Ground',
  'UPS Supply Chain',
  'Apex Express Fleet',
  'CityCourier Local',
];

export const VendorPortalTab: React.FC = () => {
  const {
    suppliers,
    purchaseOrders,
    updateVendorDeliveryStatus,
    businessSettings,
  } = useStore();

  const currency = businessSettings.currencySymbol || '$';

  // In-memory only auth session (never persisted in localStorage)
  const [vendorToken, setVendorToken] = useState<string | null>(null);
  const [authenticatedVendor, setAuthenticatedVendor] = useState<AuthenticatedVendor | null>(null);

  // Login / First-time activation form state
  const [directoryVendors, setDirectoryVendors] = useState<VendorDirectoryItem[]>(() =>
    suppliers.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      email: s.email,
      activated: false,
    }))
  );
  const [identifier, setIdentifier] = useState<string>(suppliers[0]?.code || 'SUP-AGR-01');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [matchedStatus, setMatchedStatus] = useState<{
    knownVendor: boolean;
    activated: boolean;
    supplier?: AuthenticatedVendor;
  }>({ knownVendor: false, activated: false });
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState<boolean>(false);

  // Authenticated portal workspace state
  const [orderFilter, setOrderFilter] = useState<'outstanding' | 'all' | 'completed'>('outstanding');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [selectedPoId, setSelectedPoId] = useState<string | null>(null);

  // Delivery update form state
  const [deliveryStatusInput, setDeliveryStatusInput] = useState<VendorDeliveryStatus>('Dispatched');
  const [carrierInput, setCarrierInput] = useState<string>('DHL Freight');
  const [trackingInput, setTrackingInput] = useState<string>('');
  const [etaInput, setEtaInput] = useState<string>('');
  const [notesInput, setNotesInput] = useState<string>('');
  const [isUpdatingDelivery, setIsUpdatingDelivery] = useState<boolean>(false);
  const [updateFeedback, setUpdateFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const refreshDirectoryAndStatus = async (currentIdentifier: string) => {
    try {
      const [dirRes, statusRes] = await Promise.all([
        fetch('/api/vendor/auth/status'),
        currentIdentifier.trim()
          ? fetch(`/api/vendor/auth/status?identifier=${encodeURIComponent(currentIdentifier.trim())}`)
          : Promise.resolve(null),
      ]);

      if (dirRes.ok) {
        const dirData = (await dirRes.json()) as { vendors?: VendorDirectoryItem[] };
        if (Array.isArray(dirData.vendors) && dirData.vendors.length > 0) {
          setDirectoryVendors(dirData.vendors);
        }
      }

      if (statusRes && statusRes.ok) {
        const statusData = (await statusRes.json()) as {
          knownVendor: boolean;
          activated: boolean;
          supplier?: AuthenticatedVendor;
        };
        setMatchedStatus(statusData);
      } else {
        setMatchedStatus({ knownVendor: false, activated: false });
      }
    } catch {
      // Keep UI usable if offline
    }
  };

  useEffect(() => {
    if (!authenticatedVendor) {
      refreshDirectoryAndStatus(identifier);
    }
  }, [identifier, authenticatedVendor]);

  const activeSupplierProfile = useMemo(
    () => suppliers.find((s) => s.id === authenticatedVendor?.id) || null,
    [suppliers, authenticatedVendor]
  );

  // Strictly scope purchase orders to authenticated vendor
  const vendorOrders = useMemo(() => {
    if (!authenticatedVendor) return [];
    return purchaseOrders
      .filter((po) => po.supplierId === authenticatedVendor.id && po.status !== 'cancelled')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [purchaseOrders, authenticatedVendor]);

  const outstandingOrders = useMemo(
    () => vendorOrders.filter((po) => po.status !== 'received'),
    [vendorOrders]
  );

  const filteredVendorOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return vendorOrders.filter((po) => {
      const matchStage =
        orderFilter === 'all'
          ? true
          : orderFilter === 'outstanding'
          ? po.status !== 'received'
          : po.status === 'received';

      const matchQuery =
        !q ||
        po.poNumber.toLowerCase().includes(q) ||
        po.items.some(
          (i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
        );

      return matchStage && matchQuery;
    });
  }, [vendorOrders, orderFilter, orderSearch]);

  const selectedPO: PurchaseOrder | null = useMemo(() => {
    if (filteredVendorOrders.length === 0) return null;
    const found = filteredVendorOrders.find((p) => p.id === selectedPoId);
    return found || outstandingOrders[0] || filteredVendorOrders[0];
  }, [filteredVendorOrders, selectedPoId, outstandingOrders]);

  useEffect(() => {
    if (!selectedPO) return;
    setDeliveryStatusInput(selectedPO.vendorDeliveryStatus || 'Confirmed & Packing');
    setCarrierInput(selectedPO.carrier || 'DHL Freight');
    setTrackingInput(selectedPO.trackingNumber || '');
    setEtaInput(
      selectedPO.expectedDeliveryDate ||
        new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
    );
    setNotesInput(selectedPO.vendorNotes || '');
    setUpdateFeedback(null);
  }, [selectedPO?.id]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!identifier.trim() || !password) {
      setAuthError('Enter your supplier code or work email and password.');
      return;
    }

    const isActivationFlow = matchedStatus.knownVendor && !matchedStatus.activated;
    if (isActivationFlow) {
      if (password.length < 8) {
        setAuthError('Portal password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setIsSubmittingAuth(true);
    try {
      const endpoint = isActivationFlow ? '/api/vendor/auth/activate' : '/api/vendor/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        token?: string;
        supplier?: AuthenticatedVendor;
      };

      if (!response.ok || !data.ok || !data.token || !data.supplier) {
        setAuthError(data.error || 'Authentication failed. Check your supplier credentials.');
        return;
      }

      setVendorToken(data.token);
      setAuthenticatedVendor(data.supplier);
      setPassword('');
      setConfirmPassword('');
      setAuthError(null);
    } catch {
      setAuthError('Unable to reach vendor authentication service.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleLogout = async () => {
    if (vendorToken) {
      fetch('/api/vendor/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${vendorToken}` },
      }).catch(() => {});
    }
    setVendorToken(null);
    setAuthenticatedVendor(null);
    setSelectedPoId(null);
    setPassword('');
    setConfirmPassword('');
    setUpdateFeedback(null);
  };

  const handleDeliveryUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPO || !authenticatedVendor || !vendorToken) return;

    setIsUpdatingDelivery(true);
    setUpdateFeedback(null);
    try {
      const response = await fetch(`/api/vendor/orders/${encodeURIComponent(selectedPO.id)}/delivery`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${vendorToken}`,
        },
        body: JSON.stringify({
          poSupplierId: selectedPO.supplierId,
          vendorDeliveryStatus: deliveryStatusInput,
          carrier: carrierInput,
          trackingNumber: trackingInput,
          expectedDeliveryDate: etaInput,
          vendorNotes: notesInput,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        auditRef?: string;
      };

      if (response.status === 401) {
        await handleLogout();
        setAuthError('Your vendor session expired. Please sign in again.');
        return;
      }

      if (!response.ok || !data.ok) {
        setUpdateFeedback({
          type: 'error',
          message: data.error || 'Failed to record delivery update.',
        });
        return;
      }

      const applied = updateVendorDeliveryStatus({
        poId: selectedPO.id,
        supplierId: authenticatedVendor.id,
        vendorDeliveryStatus: deliveryStatusInput,
        carrier: carrierInput,
        trackingNumber: trackingInput,
        expectedDeliveryDate: etaInput,
        vendorNotes: notesInput,
      });

      if (applied) {
        setUpdateFeedback({
          type: 'success',
          message: `${selectedPO.poNumber} updated to "${deliveryStatusInput}" (${data.auditRef || 'Confirmed'}) and synced to Procurement & Shipments.`,
        });
      } else {
        setUpdateFeedback({
          type: 'error',
          message: 'Order could not be updated because it is already received or closed.',
        });
      }
    } catch {
      setUpdateFeedback({
        type: 'error',
        message: 'Network error communicating with vendor portal API.',
      });
    } finally {
      setIsUpdatingDelivery(false);
    }
  };

  // --- UNAUTHENTICATED: SUPPLIER LOGIN & FIRST-TIME ACTIVATION PORTAL ---
  if (!authenticatedVendor || !vendorToken) {
    const isActivationFlow = matchedStatus.knownVendor && !matchedStatus.activated;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Vendor Sign-In / First-Time Password Activation Card */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Supplier Self-Service Portal
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isActivationFlow ? 'Activate Vendor Portal Access' : 'Vendor Partner Sign In'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isActivationFlow
                ? `Set your supplier portal password for ${matchedStatus.supplier?.name} to view outstanding POs and update shipment status.`
                : 'Sign in with your approved supplier code or work email to manage outstanding purchase orders.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs">
            {/* Quick Vendor Account Picker */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Approved Supplier Account
              </label>
              <select
                value={
                  directoryVendors.find(
                    (v) =>
                      v.code.toLowerCase() === identifier.trim().toLowerCase() ||
                      v.email.toLowerCase() === identifier.trim().toLowerCase()
                  )?.code || ''
                }
                onChange={(e) => {
                  if (e.target.value) {
                    setIdentifier(e.target.value);
                    setAuthError(null);
                  }
                }}
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="">Select supplier directory account...</option>
                {directoryVendors.map((v) => (
                  <option key={v.id} value={v.code}>
                    {v.name} ({v.code}) — {v.activated ? 'Password Set' : 'Needs Activation'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Supplier Code or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. SUP-AGR-01 or orders@sunriseglobalfarms.com"
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-slate-100"
              />
              {matchedStatus.knownVendor && matchedStatus.supplier && (
                <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {matchedStatus.supplier.name} · {matchedStatus.supplier.email} ·{' '}
                  <span
                    className={
                      matchedStatus.activated
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-amber-700 dark:text-amber-400 font-semibold'
                    }
                  >
                    {matchedStatus.activated ? 'Portal Active' : 'First-Time Password Setup'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {isActivationFlow ? 'Create Portal Password (min 8 characters)' : 'Portal Password'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
              />
            </div>

            {isActivationFlow && (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm Portal Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password..."
                  className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingAuth}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {isSubmittingAuth
                  ? 'Verifying...'
                  : isActivationFlow
                  ? 'Activate & Enter Vendor Portal'
                  : 'Sign In to Vendor Portal'}
              </span>
            </button>
          </form>
        </section>

        {/* Right: Partner Portal Scope & Active Outstanding Summary */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Vendor-Scoped Purchase Order Workspace</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Each authenticated supplier sees strictly their own assigned purchase orders and can transmit real-time dispatch confirmations, waybill numbers, ETA revisions, and dock delivery milestones directly to store receiving docks.
            </p>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Current Outstanding POs by Approved Vendor
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {suppliers.map((sup) => {
                const openCount = purchaseOrders.filter(
                  (p) => p.supplierId === sup.id && p.status !== 'received' && p.status !== 'cancelled'
                ).length;
                const openTotal = purchaseOrders
                  .filter(
                    (p) => p.supplierId === sup.id && p.status !== 'received' && p.status !== 'cancelled'
                  )
                  .reduce((sum, p) => sum + p.totalAmount, 0);

                return (
                  <button
                    key={sup.id}
                    type="button"
                    onClick={() => {
                      setIdentifier(sup.code);
                      setAuthError(null);
                    }}
                    className="w-full py-2.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {sup.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {sup.code} · {sup.email}
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3 tabular-nums">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {openCount} Open PO{openCount === 1 ? '' : 's'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {currency}{openTotal.toFixed(2)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // --- AUTHENTICATED VENDOR PORTAL ---
  const openValue = outstandingOrders.reduce((s, po) => s + po.totalAmount, 0);
  const inTransitCount = outstandingOrders.filter(
    (po) =>
      po.status === 'in_transit' ||
      po.vendorDeliveryStatus === 'Dispatched' ||
      po.vendorDeliveryStatus === 'In Transit' ||
      po.vendorDeliveryStatus === 'Out for Delivery'
  ).length;
  const completedCount = vendorOrders.filter((po) => po.status === 'received').length;

  return (
    <div className="space-y-5">
      {/* Authenticated Vendor Header Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {authenticatedVendor.name}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                {authenticatedVendor.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{authenticatedVendor.email}</span>
              {activeSupplierProfile && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Terms: {activeSupplierProfile.paymentTerms}</span>
                  <span aria-hidden="true">·</span>
                  <span>Lead Time: {activeSupplierProfile.leadTimeDays}d</span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </section>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Outstanding POs
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
            {outstandingOrders.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Awaiting dispatch or dock receipt
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Open PO Value
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
            {currency}{openValue.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Active replenishment commitments
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Dispatched / In Transit
          </div>
          <div className="text-2xl font-extrabold text-indigo-700 dark:text-indigo-400 tabular-nums mt-1">
            {inTransitCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Live tracking synced to docks
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Received History
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {completedCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Confirmed &amp; stocked at store
          </div>
        </div>
      </div>

      {/* Main Split: Vendor PO List (7 cols) + Delivery Status Updater (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Assigned Purchase Orders */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
              {(
                [
                  { id: 'outstanding', label: `Outstanding (${outstandingOrders.length})` },
                  { id: 'all', label: `All (${vendorOrders.length})` },
                  { id: 'completed', label: `Received (${completedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOrderFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                    orderFilter === tab.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search PO # or SKU..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredVendorOrders.map((po) => {
              const isSelected = selectedPO?.id === po.id;
              const branchName =
                INITIAL_BRANCHES.find((b) => b.id === po.branchId)?.name || 'Store Warehouse';
              const deliveryLabel =
                po.status === 'received'
                  ? 'Received & Stocked'
                  : po.vendorDeliveryStatus || 'Awaiting Confirmation';
              const isDelayed = deliveryLabel === 'Delayed';
              const isCompleted = po.status === 'received';

              return (
                <div
                  key={po.id}
                  onClick={() => setSelectedPoId(po.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPoId(po.id);
                    }
                  }}
                  className={`p-4 cursor-pointer transition-colors space-y-2.5 ${
                    isSelected
                      ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-400">
                        {po.poNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        Issued {po.createdAt.slice(0, 10)}
                      </span>
                      {po.expectedDeliveryDate && (
                        <>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            ETA {po.expectedDeliveryDate}
                          </span>
                        </>
                      )}
                    </div>

                    <span
                      className={`text-[11px] font-bold ${
                        isCompleted
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isDelayed
                          ? 'text-rose-700 dark:text-rose-400'
                          : po.status === 'in_transit'
                          ? 'text-indigo-700 dark:text-indigo-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {deliveryLabel}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      Destination: <strong className="text-slate-900 dark:text-white">{branchName}</strong>
                      {po.trackingNumber && (
                        <span className="ml-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          · {po.carrier || 'Carrier'}: {po.trackingNumber}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0">
                      {currency}{po.totalAmount.toFixed(2)}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                    {po.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="truncate">
                          <span className="font-mono text-slate-500">{item.sku}</span> · {item.name}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                          {item.quantity} × {currency}{item.unitCost.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {filteredVendorOrders.length === 0 && (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <PackageCheck className="w-8 h-8 mx-auto opacity-40" />
                <div>No purchase orders match this view for {authenticatedVendor.name}.</div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Direct Delivery Status Update Panel */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          {!selectedPO ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Select a purchase order from the left to update its delivery progress.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-400">
                    {selectedPO.poNumber}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {currency}{selectedPO.totalAmount.toFixed(2)}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Update Shipment &amp; Delivery Status</span>
                </h4>
              </div>

              {selectedPO.status === 'received' ? (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-300 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Delivery Completed &amp; Goods Receipt Posted</span>
                  </div>
                  <p className="text-[11px] opacity-90">
                    Store receiving staff have confirmed intake of this purchase order
                    {selectedPO.receivedDate ? ` on ${new Date(selectedPO.receivedDate).toLocaleDateString()}` : ''}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleDeliveryUpdateSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Delivery Milestone Status
                    </label>
                    <select
                      value={deliveryStatusInput}
                      onChange={(e) => setDeliveryStatusInput(e.target.value as VendorDeliveryStatus)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-slate-100"
                    >
                      {DELIVERY_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Carrier / Fleet
                      </label>
                      <input
                        type="text"
                        list="vendor-carrier-presets"
                        value={carrierInput}
                        onChange={(e) => setCarrierInput(e.target.value)}
                        placeholder="e.g. DHL Freight"
                        className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                      />
                      <datalist id="vendor-carrier-presets">
                        {CARRIER_PRESETS.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Tracking / Waybill #
                      </label>
                      <input
                        type="text"
                        value={trackingInput}
                        onChange={(e) => setTrackingInput(e.target.value)}
                        placeholder="e.g. DHL-EXP-90421"
                        className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Estimated Arrival Date</span>
                    </label>
                    <input
                      type="date"
                      value={etaInput}
                      onChange={(e) => setEtaInput(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Dispatch / Dock Delivery Notes
                    </label>
                    <textarea
                      rows={3}
                      value={notesInput}
                      onChange={(e) => setNotesInput(e.target.value)}
                      placeholder="Pallet count, seal number, cold-chain temp, or delay reason..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl resize-none"
                    />
                  </div>

                  {updateFeedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        updateFeedback.type === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {updateFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{updateFeedback.message}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isUpdatingDelivery}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isUpdatingDelivery ? 'Sending Update...' : 'Publish Delivery Status'}</span>
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
