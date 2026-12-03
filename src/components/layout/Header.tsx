import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { UserRole } from '../../types';
import { usePWAInstall } from '../../utils/usePWAInstall';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Clock,
  Bell,
  Building2,
  Database,
  Calculator,
  DollarSign,
  ShoppingCart,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  Download,
  Sun,
  Moon,
} from 'lucide-react';

export const Header: React.FC<{
  onOpenShiftModal: () => void;
  onOpenReturnsModal: () => void;
  onOpenOfflineModal?: () => void;
  onOpenPOS: () => void;
  onOpenCalculator: () => void;
  onOpenTodaysProfit: () => void;
  onOpenClockInOut: () => void;
  onOpenLowStockAlerts?: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}> = ({
  onOpenShiftModal,
  onOpenOfflineModal,
  onOpenPOS,
  onOpenCalculator,
  onOpenTodaysProfit,
  onOpenClockInOut,
  onOpenLowStockAlerts,
  sidebarCollapsed,
  onToggleSidebar,
}) => {
  const {
    activeRole,
    setActiveRole,
    activeBranchId,
    setActiveBranchId,
    isOnline,
    setIsOnline,
    offlineQueueCount,
    syncOfflineQueue,
    isSyncing,
    currentCashier,
    activeShift,
    notifications,
    lowStockAlerts,
    activeLowStockCount,
    acknowledgeLowStockAlert,
    businessSettings,
    updateBusinessSettings,
  } = useStore();

  const totalBellCount = notifications.length + activeLowStockCount;
  const activeStockAlerts = lowStockAlerts.filter((a) => a.status === 'active');

  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  const roles: { id: UserRole; label: string }[] = [
    { id: 'business_owner', label: 'Retailer (Admin)' },
    { id: 'cashier', label: 'Cashier (POS)' },
    { id: 'store_manager', label: 'Store Manager' },
    { id: 'finance_team', label: 'Finance & Accounts' },
    { id: 'hr_manager', label: 'HR & Staff' },
    { id: 'architect', label: 'API & Settings' },
  ];

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left Zone: Sidebar Toggle + Location + Role */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            title="Toggle Sidebar"
            aria-label="Toggle Sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* Branch Selector */}
          <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <select
              id="branch-select"
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-transparent border-none focus:outline-hidden cursor-pointer"
              aria-label="Select business location"
            >
              {INITIAL_BRANCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name.split(' - ')[0]} ({b.code})
                </option>
              ))}
            </select>
          </div>

          {/* Role Perspective Switcher */}
          <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
            <UserCheck className="w-3.5 h-3.5 text-[#3097D1]" />
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as UserRole)}
              className="text-xs font-semibold text-slate-700 bg-transparent border-none focus:outline-hidden cursor-pointer"
              aria-label="Switch user role"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right Zone: RetailMan Top Utility Bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Windows PWA Install Button */}
          {isInstallable && !isInstalled && (
            <button
              id="header-pwa-install-btn"
              onClick={install}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#152c4d] hover:bg-[#1d3b64] text-white transition-colors whitespace-nowrap"
              title="Install RetailMan ERP on Windows Desktop"
            >
              <Download className="w-3.5 h-3.5 text-[#5cc0ff]" />
              <span>Install App</span>
            </button>
          )}

          {/* POS Quick Button */}
          <button
            id="header-pos-btn"
            onClick={onOpenPOS}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#3097D1] hover:bg-[#2580b5] text-white transition-colors whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>POS</span>
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            id="header-theme-btn"
            onClick={() => updateBusinessSettings({ darkMode: !businessSettings.darkMode })}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors"
            title={businessSettings.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Dark Mode"
          >
            {businessSettings.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Calculator Button */}
          <button
            id="header-calc-btn"
            onClick={onOpenCalculator}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors"
            title="Calculator"
            aria-label="Open Calculator"
          >
            <Calculator className="w-4 h-4" />
          </button>

          {/* Today's Profit Button */}
          <button
            id="header-profit-btn"
            onClick={onOpenTodaysProfit}
            className="hidden md:flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
            title="View Today's Profit"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Today&apos;s Profit</span>
          </button>

          {/* Clock In / Out */}
          <button
            id="header-clock-btn"
            onClick={onOpenClockInOut}
            className={`hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              currentCashier.status === 'clocked_in'
                ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
            title="Clock In / Clock Out"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{currentCashier.status === 'clocked_in' ? 'Clocked In' : 'Clock In'}</span>
          </button>

          {/* Shift Register Status */}
          <button
            id="shift-status-btn"
            onClick={onOpenShiftModal}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
              activeShift
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
            title="Cash Drawer Shift"
          >
            <span>{activeShift ? 'Register Open' : 'Open Register'}</span>
          </button>

          {/* Online/Offline & IndexedDB Queue */}
          <div className="flex items-center gap-1">
            <button
              id="online-toggle-btn"
              onClick={() => setIsOnline(!isOnline)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
              }`}
              title="Toggle Online / Offline POS mode"
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </button>

            {onOpenOfflineModal && (
              <button
                id="header-offline-modal-btn"
                onClick={onOpenOfflineModal}
                className="p-1.5 text-slate-600 hover:text-[#3097D1] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                title="IndexedDB Offline Storage Hub"
              >
                <Database className="w-4 h-4" />
              </button>
            )}

            {offlineQueueCount > 0 && (
              <button
                id="sync-queue-btn"
                onClick={syncOfflineQueue}
                disabled={isSyncing || !isOnline}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : `Sync (${offlineQueueCount})`}</span>
              </button>
            )}
          </div>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              id="notif-toggle-btn"
              onClick={() => setShowNotifMenu(!showNotifMenu)}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg relative transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {totalBellCount > 0 && (
                <span
                  className={`absolute -top-1 -right-1 min-w-4 h-4 px-1 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums ${
                    activeLowStockCount > 0 ? 'bg-amber-600' : 'bg-[#3097D1]'
                  }`}
                >
                  {totalBellCount}
                </span>
              )}
            </button>

            {showNotifMenu && (
              <div className="absolute right-0 mt-2 w-88 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 p-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Alerts &amp; Notifications</h4>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {activeLowStockCount} low-stock • {notifications.length} recent
                  </span>
                </div>

                {activeStockAlerts.length > 0 && (
                  <div className="mb-2.5 pb-2 border-b border-slate-100 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        Low-Stock Threshold Alerts ({activeStockAlerts.length})
                      </span>
                      {onOpenLowStockAlerts && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowNotifMenu(false);
                            onOpenLowStockAlerts();
                          }}
                          className="text-[11px] font-semibold text-[#3097D1] hover:underline"
                        >
                          Open Alerts Center
                        </button>
                      )}
                    </div>
                    {activeStockAlerts.slice(0, 4).map((alert) => (
                      <div
                        key={alert.id}
                        className="p-2 rounded-lg text-xs border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {alert.productName}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                            {alert.branchName}:{' '}
                            <span className={alert.currentStock === 0 ? 'font-bold text-rose-700' : 'font-bold text-amber-700'}>
                              {alert.currentStock}
                            </span>{' '}
                            / min {alert.threshold}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => acknowledgeLowStockAlert(alert.id)}
                          className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 shrink-0"
                        >
                          Ack
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {notifications.length === 0 && activeStockAlerts.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No unread notifications</p>
                  ) : notifications.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-2 text-center">No recent activity toasts</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-2 rounded-lg text-xs border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>{n.title}</span>
                          <span className="text-[10px] text-slate-400 tabular-nums">{n.timestamp}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
