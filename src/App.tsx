import React, { useState, useEffect } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/layout/Header';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import {
  CalculatorModal,
  TodaysProfitModal,
  ClockInOutModal,
} from './components/layout/RetailManModals';
import { HomeDashboardView } from './components/dashboard/HomeDashboardView';
import { POSView } from './components/pos/POSView';
import { ShiftModal } from './components/pos/ShiftModal';
import { ReturnsModal } from './components/pos/ReturnsModal';
import { OfflineSyncModal } from './components/pos/OfflineSyncModal';
import { InventoryView, InventoryTab } from './components/inventory/InventoryView';
import { CRMView } from './components/crm/CRMView';
import { FinanceView } from './components/erp/FinanceView';
import { ProcurementView } from './components/erp/ProcurementView';
import { PaymentAccountsView } from './components/erp/PaymentAccountsView';
import { BookingsView } from './components/erp/BookingsView';
import { HRView } from './components/erp/HRView';
import { ReportsView } from './components/analytics/ReportsView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { SystemSpecsView } from './components/docs/SystemSpecsView';
import { SalesDocumentsView } from './components/sales/SalesDocumentsView';
import { DiscountsView } from './components/sales/DiscountsView';
import { BarcodeLabelsView } from './components/inventory/BarcodeLabelsView';
import { ManufacturingView } from './components/erp/ManufacturingView';
import { RepairsView } from './components/erp/RepairsView';
import { RentalsView } from './components/erp/RentalsView';
import { UserSecurityView } from './components/erp/UserSecurityView';
import { SettingsView } from './components/settings/SettingsView';
import { ReceiptModal } from './components/pos/ReceiptModal';
import { MobileSkuLookupView } from './components/inventory/MobileSkuLookupView';

const MainLayout: React.FC = () => {
  const { activeRole, lastCompletedTransaction, setLastCompletedTransaction } = useStore();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [inventoryInitialTab, setInventoryInitialTab] = useState<InventoryTab>('stock');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const isFirstRender = React.useRef(true);

  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isReturnsModalOpen, setIsReturnsModalOpen] = useState(false);
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isProfitModalOpen, setIsProfitModalOpen] = useState(false);
  const [isClockModalOpen, setIsClockModalOpen] = useState(false);
  const [mobileLookupSku, setMobileLookupSku] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('skuLookup');
  });

  useEffect(() => {
    const syncSkuFromUrl = () => {
      const sku = new URLSearchParams(window.location.search).get('skuLookup');
      setMobileLookupSku(sku);
    };
    window.addEventListener('popstate', syncSkuFromUrl);
    return () => window.removeEventListener('popstate', syncSkuFromUrl);
  }, []);

  const openMobileLookupForSku = (sku: string) => {
    setMobileLookupSku(sku);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('skuLookup', sku);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const exitMobileLookup = () => {
    setMobileLookupSku(null);
    setActiveTab('inventory');
    setInventoryInitialTab('qrcodes');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('skuLookup');
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Sync tab when role explicitly switches after mount
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (activeRole === 'cashier') setActiveTab('pos');
    else if (activeRole === 'store_manager') setActiveTab('inventory');
    else if (activeRole === 'finance_team') setActiveTab('finance');
    else if (activeRole === 'hr_manager') setActiveTab('hr');
    else if (activeRole === 'business_owner') setActiveTab('dashboard');
    else if (activeRole === 'architect') setActiveTab('specs');
  }, [activeRole]);

  // Global Keyboard Shortcuts (F1: Dashboard, F2: POS, F3: Inventory, F4: CRM, F8: Shift, F9: Returns)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setActiveTab('dashboard');
      } else if (e.key === 'F2') {
        e.preventDefault();
        setActiveTab('pos');
      } else if (e.key === 'F3') {
        e.preventDefault();
        setActiveTab('inventory');
      } else if (e.key === 'F4') {
        e.preventDefault();
        setActiveTab('crm');
      } else if (e.key === 'F8') {
        e.preventDefault();
        setIsShiftModalOpen(true);
      } else if (e.key === 'F9') {
        e.preventDefault();
        setIsReturnsModalOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (mobileLookupSku !== null) {
    return (
      <MobileSkuLookupView
        initialSkuQuery={mobileLookupSku}
        onExitToErp={exitMobileLookup}
        onSelectSku={openMobileLookupForSku}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#e8ecf0] dark:bg-slate-950 flex flex-col lg:flex-row antialiased text-slate-900 dark:text-slate-100">
      {/* RetailMan Persistent Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenReturnsModal={() => setIsReturnsModalOpen(true)}
        collapsed={sidebarCollapsed}
      />

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onOpenShiftModal={() => setIsShiftModalOpen(true)}
          onOpenReturnsModal={() => setIsReturnsModalOpen(true)}
          onOpenOfflineModal={() => setIsOfflineModalOpen(true)}
          onOpenPOS={() => setActiveTab('pos')}
          onOpenCalculator={() => setIsCalculatorOpen(true)}
          onOpenTodaysProfit={() => setIsProfitModalOpen(true)}
          onOpenClockInOut={() => setIsClockModalOpen(true)}
          onOpenLowStockAlerts={() => {
            setInventoryInitialTab('alerts');
            setActiveTab('inventory');
          }}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        />

        {/* Dynamic Module Viewport */}
        <main className="flex-1 flex flex-col overflow-y-auto">
          {activeTab === 'dashboard' && (
            <HomeDashboardView
              onNavigate={(tab) => {
                if (tab === 'inventory:alerts') {
                  setInventoryInitialTab('alerts');
                  setActiveTab('inventory');
                } else {
                  if (tab === 'inventory') setInventoryInitialTab('stock');
                  setActiveTab(tab as NavTab);
                }
              }}
              onOpenTodaysProfit={() => setIsProfitModalOpen(true)}
            />
          )}
          {activeTab === 'pos' && (
            <POSView
              onOpenReturnsModal={() => setIsReturnsModalOpen(true)}
              onOpenShiftModal={() => setIsShiftModalOpen(true)}
            />
          )}
          {activeTab === 'sales' && <SalesDocumentsView />}
          {activeTab === 'discounts' && <DiscountsView />}
          {activeTab === 'inventory' && (
            <InventoryView
              initialTab={inventoryInitialTab}
              onOpenMobileLookup={openMobileLookupForSku}
            />
          )}
          {activeTab === 'labels' && <BarcodeLabelsView />}
          {activeTab === 'crm' && <CRMView />}
          {activeTab === 'finance' && <FinanceView />}
          {activeTab === 'procurement' && <ProcurementView />}
          {activeTab === 'accounts' && <PaymentAccountsView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'manufacturing' && <ManufacturingView />}
          {activeTab === 'repairs' && <RepairsView />}
          {activeTab === 'rentals' && <RentalsView />}
          {activeTab === 'security' && <UserSecurityView />}
          {activeTab === 'hr' && <HRView />}
          {activeTab === 'bookings' && <BookingsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'settings' && <SettingsView />}
          {activeTab === 'specs' && <SystemSpecsView />}
        </main>
      </div>

      {/* Global Modals */}
      <ReceiptModal
        transaction={lastCompletedTransaction}
        onClose={() => setLastCompletedTransaction(null)}
      />
      <ShiftModal
        isOpen={isShiftModalOpen}
        onClose={() => setIsShiftModalOpen(false)}
      />
      <ReturnsModal
        isOpen={isReturnsModalOpen}
        onClose={() => setIsReturnsModalOpen(false)}
      />
      <OfflineSyncModal
        isOpen={isOfflineModalOpen}
        onClose={() => setIsOfflineModalOpen(false)}
      />
      <CalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />
      <TodaysProfitModal
        isOpen={isProfitModalOpen}
        onClose={() => setIsProfitModalOpen(false)}
      />
      <ClockInOutModal
        isOpen={isClockModalOpen}
        onClose={() => setIsClockModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MainLayout />
    </StoreProvider>
  );
}
