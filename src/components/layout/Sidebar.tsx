import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Receipt,
  Package,
  Truck,
  SlidersHorizontal,
  Wallet,
  Landmark,
  BarChart3,
  ShieldCheck,
  CalendarClock,
  Sparkles,
  Settings,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Store,
  Factory,
  Wrench,
  KeyRound,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'pos'
  | 'sales'
  | 'discounts'
  | 'inventory'
  | 'labels'
  | 'crm'
  | 'finance'
  | 'procurement'
  | 'accounts'
  | 'reports'
  | 'manufacturing'
  | 'repairs'
  | 'rentals'
  | 'security'
  | 'hr'
  | 'bookings'
  | 'analytics'
  | 'settings'
  | 'specs';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenReturnsModal: () => void;
  collapsed?: boolean;
}

interface MenuGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  targetTab?: NavTab;
  children?: { label: string; tab: NavTab; action?: () => void }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onOpenReturnsModal,
  collapsed = false,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    pos_grp: false,
    products_grp: false,
    reports_grp: false,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const menuGroups: MenuGroup[] = [
    {
      id: 'dashboard_grp',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      targetTab: 'dashboard',
    },
    {
      id: 'merchants_grp',
      label: 'Merchants',
      icon: <Users className="w-4 h-4" />,
      children: [
        { label: 'Customers', tab: 'crm' },
        { label: 'Suppliers', tab: 'procurement' },
        { label: 'Customer Groups', tab: 'crm' },
      ],
    },
    {
      id: 'pos_grp',
      label: 'POS',
      icon: <ShoppingCart className="w-4 h-4" />,
      children: [
        { label: 'POS Terminal', tab: 'pos' },
        { label: 'POS Sales List', tab: 'pos' },
        { label: 'Process Return', tab: 'pos', action: onOpenReturnsModal },
      ],
    },
    {
      id: 'sales_grp',
      label: 'Sales',
      icon: <Receipt className="w-4 h-4" />,
      children: [
        { label: 'Sales Invoices & Drafts', tab: 'sales' },
        { label: 'Discounts & Promos', tab: 'discounts' },
        { label: 'Add Sale / Checkout', tab: 'pos' },
        { label: 'Sale Returns List', tab: 'pos', action: onOpenReturnsModal },
        { label: 'Shipments & Tracking', tab: 'procurement' },
      ],
    },
    {
      id: 'products_grp',
      label: 'Products',
      icon: <Package className="w-4 h-4" />,
      children: [
        { label: 'Products List', tab: 'inventory' },
        { label: 'Print Barcode Labels', tab: 'labels' },
        { label: 'Batches & Expiry (FEFO)', tab: 'inventory' },
        { label: 'Stock Transfers', tab: 'inventory' },
      ],
    },
    {
      id: 'purchases_grp',
      label: 'Purchases',
      icon: <Truck className="w-4 h-4" />,
      children: [
        { label: 'Purchases List (POs)', tab: 'procurement' },
        { label: 'Purchase Requisitions', tab: 'procurement' },
        { label: 'Supplier Directory', tab: 'procurement' },
      ],
    },
    {
      id: 'adjustment_grp',
      label: 'Stock Adjustment',
      icon: <SlidersHorizontal className="w-4 h-4" />,
      targetTab: 'inventory',
    },
    {
      id: 'expenses_grp',
      label: 'Expenses',
      icon: <Wallet className="w-4 h-4" />,
      children: [
        { label: 'Expenses & Ledgers', tab: 'finance' },
        { label: 'Profit & Tax Ledger', tab: 'finance' },
      ],
    },
    {
      id: 'accounts_grp',
      label: 'Payment Accounts',
      icon: <Landmark className="w-4 h-4" />,
      children: [
        { label: 'Accounts List', tab: 'accounts' },
        { label: 'Cash Flow Ledger', tab: 'accounts' },
      ],
    },
    {
      id: 'reports_grp',
      label: 'Reports',
      icon: <BarChart3 className="w-4 h-4" />,
      children: [
        { label: 'Profit / Loss Report', tab: 'reports' },
        { label: 'Purchase & Sale', tab: 'reports' },
        { label: 'Tax & Stock Valuation', tab: 'reports' },
        { label: 'Stock Reorder Report', tab: 'reports' },
      ],
    },
    {
      id: 'manufacturing_grp',
      label: 'Manufacturing',
      icon: <Factory className="w-4 h-4" />,
      targetTab: 'manufacturing',
    },
    {
      id: 'repairs_grp',
      label: 'Repairs & Service',
      icon: <Wrench className="w-4 h-4" />,
      targetTab: 'repairs',
    },
    {
      id: 'rentals_grp',
      label: 'Rentals & Hire',
      icon: <KeyRound className="w-4 h-4" />,
      targetTab: 'rentals',
    },
    {
      id: 'security_grp',
      label: 'User Security',
      icon: <ShieldCheck className="w-4 h-4" />,
      children: [
        { label: 'Role Permissions', tab: 'security' },
        { label: 'HR & Staff Roster', tab: 'hr' },
      ],
    },
    {
      id: 'bookings_grp',
      label: 'Bookings',
      icon: <CalendarClock className="w-4 h-4" />,
      targetTab: 'bookings',
    },
    {
      id: 'ai_grp',
      label: 'AI Assistance',
      icon: <Sparkles className="w-4 h-4" />,
      targetTab: 'analytics',
    },
    {
      id: 'settings_grp',
      label: 'Settings & API',
      icon: <Settings className="w-4 h-4" />,
      children: [
        { label: 'Business & Windows Setup', tab: 'settings' },
        { label: 'System Specs & API', tab: 'specs' },
      ],
    },
  ];

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-full lg:w-60'
      } bg-[#152c4d] text-white flex flex-col justify-between shrink-0 transition-all duration-200 select-none`}
    >
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Brand Header inside Sidebar */}
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3097D1] flex items-center justify-center text-white shrink-0">
            <Store className="w-4 h-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-bold text-sm tracking-tight text-white truncate">
                RetailMan ERP
              </div>
            </div>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="p-2.5 space-y-0.5 flex-1">
          {menuGroups.map((group) => {
            const hasChildren = Boolean(group.children && group.children.length > 0);
            const isOpen = openGroups[group.id];
            const isActive =
              group.targetTab === activeTab ||
              Boolean(group.children?.some((c) => c.tab === activeTab && !c.action));

            return (
              <div key={group.id}>
                <button
                  id={`sidebar-tab-${group.id}`}
                  onClick={() => {
                    if (hasChildren) {
                      if (collapsed && group.children?.[0]) {
                        setActiveTab(group.children[0].tab);
                      } else {
                        toggleGroup(group.id);
                      }
                    } else if (group.targetTab) {
                      setActiveTab(group.targetTab);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#224a7d] text-white font-semibold'
                      : 'text-slate-300 hover:bg-[#1d3b64] hover:text-white'
                  }`}
                  title={collapsed ? group.label : undefined}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-[#5cc0ff]' : 'text-slate-400'}>
                      {group.icon}
                    </span>
                    {!collapsed && <span className="truncate">{group.label}</span>}
                  </div>
                  {!collapsed && hasChildren && (
                    <span className="text-slate-400">
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </span>
                  )}
                </button>

                {!collapsed && hasChildren && isOpen && (
                  <div className="mt-0.5 ml-4 pl-3 border-l border-white/15 space-y-0.5">
                    {group.children!.map((sub) => (
                      <button
                        key={sub.label}
                        onClick={() => {
                          if (sub.action) sub.action();
                          else setActiveTab(sub.tab);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-[11px] transition-colors whitespace-nowrap truncate ${
                          !sub.action && activeTab === sub.tab
                            ? 'text-[#5cc0ff] font-semibold bg-white/5'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Quick Returns Trigger */}
        {!collapsed && (
          <div className="p-3 border-t border-white/10">
            <button
              id="quick-return-btn"
              onClick={onOpenReturnsModal}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600/90 hover:bg-rose-600 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Process Return / Refund</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
