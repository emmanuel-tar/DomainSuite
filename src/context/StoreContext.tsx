import React, { createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode } from 'react';
import {
  Branch,
  CartItem,
  CashDrawerShift,
  Customer,
  Employee,
  ExpenseRecord,
  ForecastItem,
  InventoryBatch,
  LedgerEntry,
  PaymentRecord,
  Product,
  PurchaseOrder,
  PurchaseRequisition,
  ReturnRecord,
  ShipmentTracking,
  StockTransferOrder,
  Supplier,
  Transaction,
  UserRole,
  InventoryAdjustment,
  PaymentAccount,
  AccountTransaction,
  BookingRecord,
  PaymentDueRecord,
  SalesDocument,
  DiscountRule,
  TaxRateConfig,
  BusinessSettings,
  RolePermission,
  ModuleKey,
  BillOfMaterials,
  ProductionRun,
  RepairTicket,
  RentalOrder,
  HardwarePrinter,
  PosRegisterPrinterMapping,
  LoyaltyPointEntry,
  LoyaltyPointEventType,
  LoyaltyProgramSettings,
  LowStockAlert,
  LowStockMonitorSettings,
  LowStockSeverity,
  ShiftAttendanceRecord,
  VendorDeliveryStatus,
} from '../types';
import {
  INITIAL_BRANCHES,
  INITIAL_CUSTOMERS,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_LEDGERS,
  INITIAL_PRODUCTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_PURCHASE_REQUISITIONS,
  INITIAL_SHIPMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
  INITIAL_TRANSFER_ORDERS,
  INITIAL_ADJUSTMENTS,
  INITIAL_PAYMENT_ACCOUNTS,
  INITIAL_ACCOUNT_TRANSACTIONS,
  INITIAL_BOOKINGS,
  INITIAL_PAYMENT_DUES,
  INITIAL_SALES_DOCUMENTS,
  INITIAL_DISCOUNT_RULES,
  INITIAL_TAX_RATES,
  INITIAL_BUSINESS_SETTINGS,
  INITIAL_ROLE_PERMISSIONS,
  INITIAL_BOMS,
  INITIAL_PRODUCTION_RUNS,
  INITIAL_REPAIR_TICKETS,
  INITIAL_RENTAL_ORDERS,
  SYSTEM_SPOOLER_PRINTER,
  INITIAL_PRINTER_MAPPINGS,
  INITIAL_LOYALTY_SETTINGS,
  INITIAL_LOYALTY_HISTORY,
  INITIAL_LOW_STOCK_SETTINGS,
  INITIAL_SHIFT_ATTENDANCE,
} from '../data/mockData';
import { scanBrowserHardwarePrinters } from '../utils/windowsHardware';
import {
  saveOfflineTransactionToDB,
  getPendingOfflineTransactionsFromDB,
  markTransactionsAsSyncedInDB,
  deleteOfflineTransactionFromDB,
  cacheProductsToDB,
  cacheCustomersToDB,
  recordSyncAuditLogInDB,
  getSyncAuditLogsFromDB,
  getIndexedDBStorageEstimate,
  SyncAuditLog,
} from '../utils/indexedDB';
import { requestBackgroundSync, onServiceWorkerSyncTriggered } from '../serviceWorkerRegistration';

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'error' | 'info';
  timestamp: string;
}

interface StoreContextType {
  // Navigation & Session
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  currentBranch: Branch;
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  offlineQueueCount: number;
  offlineTransactions: Transaction[];
  syncOfflineQueue: () => Promise<void>;
  isSyncing: boolean;
  lastSyncTimestamp: string | null;
  syncAuditLogs: SyncAuditLog[];
  deleteOfflineTransaction: (id: string) => Promise<void>;
  storageInfo: { usageKB: number; quotaMB: number; percentUsed: number } | null;

  // Active Employee / Cashier
  currentCashier: Employee;

  // Products & Inventory
  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  updateProductThreshold: (productId: string, reorderLevel: number, maxStockLevel?: number) => void;
  adjustStock: (productId: string, branchId: string, deltaQty: number, reason: string) => void;
  transferStock: (productId: string, fromBranchId: string, toBranchId: string, quantity: number) => boolean;
  addBatch: (productId: string, batch: Omit<InventoryBatch, 'id'>) => void;

  // Automated Low-Stock Notification System
  lowStockAlerts: LowStockAlert[];
  activeLowStockCount: number;
  lowStockSettings: LowStockMonitorSettings;
  updateLowStockSettings: (updates: Partial<LowStockMonitorSettings>) => void;
  acknowledgeLowStockAlert: (alertId: string) => void;
  acknowledgeAllLowStockAlerts: () => void;
  createRequisitionFromAlert: (alertId: string) => PurchaseRequisition | null;
  scanLowStockAlerts: (triggerSource?: string) => number;

  // Stock Transfer Orders
  transferOrders: StockTransferOrder[];
  createTransferOrder: (orderData: Omit<StockTransferOrder, 'id' | 'transferNumber' | 'status' | 'createdAt'>) => StockTransferOrder;
  dispatchTransferOrder: (orderId: string, carrier?: string, trackingNumber?: string) => void;
  receiveTransferOrder: (orderId: string) => void;
  cancelTransferOrder: (orderId: string) => void;

  // Purchase Requisitions (Automated & Manual)
  purchaseRequisitions: PurchaseRequisition[];
  createPurchaseRequisition: (reqData: Omit<PurchaseRequisition, 'id' | 'prNumber' | 'status' | 'createdAt'>) => PurchaseRequisition;
  approvePurchaseRequisition: (reqId: string) => void;
  convertRequisitionToPO: (reqId: string, preferredSupplierId?: string) => PurchaseOrder | null;
  autoGenerateRequisitionsFromMinMax: () => PurchaseRequisition | null;

  // Logistics & Shipments
  shipments: ShipmentTracking[];
  createShipment: (shipmentData: Omit<ShipmentTracking, 'id'>) => ShipmentTracking;
  updateShipmentStatus: (shipmentId: string, status: ShipmentTracking['status']) => void;

  // Shrinkage & Inventory Adjustments Log
  inventoryAdjustments: InventoryAdjustment[];
  recordStockAdjustment: (adjustmentData: Omit<InventoryAdjustment, 'id' | 'adjustmentNumber' | 'timestamp'>) => InventoryAdjustment;

  // POS & Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, batch?: InventoryBatch) => void;
  updateCartQuantity: (sku: string, delta: number) => void;
  setCartQuantity: (sku: string, qty: number) => void;
  applyItemDiscount: (sku: string, discountPercent: number) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;
  activeCustomer: Customer | null;
  setActiveCustomer: (customer: Customer | null) => void;
  orderDiscountPercent: number;
  setOrderDiscountPercent: (discount: number) => void;
  heldOrders: { id: string; timestamp: string; note: string; cart: CartItem[]; customer: Customer | null }[];
  holdCurrentOrder: (note?: string) => void;
  resumeOrder: (id: string) => void;
  deleteHeldOrder: (id: string) => void;

  // Checkout & Transactions
  completeCheckout: (payments: PaymentRecord[], notes?: string, pointsToRedeem?: number) => Transaction;
  transactions: Transaction[];
  lastCompletedTransaction: Transaction | null;
  setLastCompletedTransaction: (tx: Transaction | null) => void;

  // Returns & Exchanges
  returns: ReturnRecord[];
  processReturn: (params: {
    transactionId: string;
    itemsToReturn: { sku: string; quantity: number; reason: string; condition: 'resellable' | 'damaged' | 'expired' }[];
    refundMethod: 'cash' | 'card_reversal' | 'store_credit';
    notes?: string;
  }) => ReturnRecord | null;

  // Cash Drawer & Shift
  activeShift: CashDrawerShift | null;
  startShift: (openingFloat: number) => void;
  closeShift: (actualCashCount: number, notes?: string) => CashDrawerShift;

  // CRM & Loyalty Tracking
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, 'id' | 'ordersCount' | 'totalSpent' | 'loyaltyPoints' | 'storeCredit' | 'joinedDate'>) => Customer;
  updateCustomerPoints: (customerId: string, deltaPoints: number) => void;
  loyaltyHistory: LoyaltyPointEntry[];
  loyaltySettings: LoyaltyProgramSettings;
  updateLoyaltySettings: (updates: Partial<LoyaltyProgramSettings>) => void;
  calculateOrderPointsEarned: (netAmount: number, tier: Customer['tier']) => number;
  adjustCustomerLoyaltyPoints: (
    customerId: string,
    deltaPoints: number,
    reason: string,
    type?: LoyaltyPointEventType,
    reference?: string
  ) => void;

  // Procurement & Suppliers
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber' | 'status' | 'createdAt'>) => PurchaseOrder;
  updatePOStatus: (poId: string, status: PurchaseOrder['status']) => void;
  updateVendorDeliveryStatus: (params: {
    poId: string;
    supplierId: string;
    vendorDeliveryStatus: VendorDeliveryStatus;
    carrier?: string;
    trackingNumber?: string;
    expectedDeliveryDate?: string;
    vendorNotes?: string;
  }) => boolean;
  receivePurchaseOrder: (poId: string, options?: { batchNumber?: string; expiryDate?: string }) => void;

  // Finance & Ledgers
  ledgers: LedgerEntry[];
  expenses: ExpenseRecord[];
  addExpense: (expense: Omit<ExpenseRecord, 'id'>) => void;

  // HR & Staff
  employees: Employee[];
  shiftAttendance: ShiftAttendanceRecord[];
  toggleEmployeeClockIn: (employeeId: string) => void;
  updateEmployee: (id: string, updates: Partial<Employee>) => void;
  logShiftAttendance: (record: Omit<ShiftAttendanceRecord, 'id'>) => void;

  // Forecasting
  forecastData: ForecastItem[];

  // RetailMan Payment Accounts, Bookings & Dues
  paymentAccounts: PaymentAccount[];
  accountTransactions: AccountTransaction[];
  addPaymentAccount: (account: Omit<PaymentAccount, 'id'>) => void;
  transferAccountFunds: (fromId: string, toId: string, amount: number, note?: string) => boolean;
  bookings: BookingRecord[];
  addBooking: (booking: Omit<BookingRecord, 'id' | 'bookingNumber'>) => BookingRecord;
  updateBookingStatus: (bookingId: string, status: BookingRecord['status']) => void;
  paymentDues: PaymentDueRecord[];
  settlePaymentDue: (dueId: string, amount: number, accountId?: string) => void;

  // Extended RetailMan Core & Add-On Modules
  salesDocuments: SalesDocument[];
  createSalesDocument: (doc: Omit<SalesDocument, 'id' | 'docNumber'>) => SalesDocument;
  convertDraftToSale: (docId: string) => void;
  discountRules: DiscountRule[];
  addDiscountRule: (rule: Omit<DiscountRule, 'id'>) => void;
  toggleDiscountRule: (id: string) => void;
  taxRates: TaxRateConfig[];
  addTaxRate: (tax: Omit<TaxRateConfig, 'id'>) => void;
  deleteTaxRate: (id: string) => void;
  businessSettings: BusinessSettings;
  updateBusinessSettings: (updates: Partial<BusinessSettings>) => void;
  rolePermissions: RolePermission[];
  toggleRolePermission: (role: UserRole, moduleKey: ModuleKey, perm: 'view' | 'create' | 'edit' | 'delete') => void;
  boms: BillOfMaterials[];
  productionRuns: ProductionRun[];
  addBom: (bom: Omit<BillOfMaterials, 'id'>) => void;
  runProductionBatch: (bomId: string, quantity: number) => boolean;
  repairTickets: RepairTicket[];
  addRepairTicket: (ticket: Omit<RepairTicket, 'id' | 'ticketNumber' | 'createdAt'>) => void;
  updateRepairStatus: (ticketId: string, status: RepairTicket['status']) => void;
  rentalOrders: RentalOrder[];
  addRentalOrder: (rental: Omit<RentalOrder, 'id' | 'rentalNumber'>) => void;
  returnRentalOrder: (rentalId: string) => void;
  discoveredPrinters: HardwarePrinter[];
  isScanningPrinters: boolean;
  lastPrinterScanNote: string | null;
  scanLocalPrinters: () => Promise<HardwarePrinter[]>;
  addCustomHardwarePrinter: (printer: Omit<HardwarePrinter, 'id'>) => HardwarePrinter;
  registerPrinterMappings: PosRegisterPrinterMapping[];
  activeRegisterId: string;
  setActiveRegisterId: (id: string) => void;
  saveRegisterPrinterMapping: (mapping: Omit<PosRegisterPrinterMapping, 'updatedAt'>) => void;
  deleteRegisterPrinterMapping: (registerId: string) => void;
  syncServerBackup: () => Promise<void>;

  // Toast / Notifications
  notifications: ToastNotification[];
  dismissNotification: (id: string) => void;
  addNotification: (title: string, message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;

  // Quick Action Helpers
  quickAddBarcode: (barcode: string) => boolean;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const STORAGE_KEYS = {
  PRODUCTS: 'apex_erp_products',
  TRANSACTIONS: 'apex_erp_transactions',
  CUSTOMERS: 'apex_erp_customers',
  PURCHASE_ORDERS: 'apex_erp_purchase_orders',
  TRANSFER_ORDERS: 'apex_erp_transfer_orders',
  PURCHASE_REQUISITIONS: 'apex_erp_purchase_requisitions',
  SHIPMENTS: 'apex_erp_shipments',
  ADJUSTMENTS: 'apex_erp_adjustments',
  LEDGERS: 'apex_erp_ledgers',
  EXPENSES: 'apex_erp_expenses',
  RETURNS: 'apex_erp_returns',
  EMPLOYEES: 'apex_erp_employees',
  SHIFT: 'apex_erp_shift',
  OFFLINE_TX: 'apex_erp_offline_tx',
  PAYMENT_ACCOUNTS: 'apex_erp_payment_accounts',
  ACCOUNT_TRANSACTIONS: 'apex_erp_account_transactions',
  BOOKINGS: 'apex_erp_bookings',
  PAYMENT_DUES: 'apex_erp_payment_dues',
  SALES_DOCUMENTS: 'apex_erp_sales_documents',
  DISCOUNT_RULES: 'apex_erp_discount_rules',
  TAX_RATES: 'apex_erp_tax_rates',
  BUSINESS_SETTINGS: 'apex_erp_business_settings',
  ROLE_PERMISSIONS: 'apex_erp_role_permissions',
  BOMS: 'apex_erp_boms',
  PRODUCTION_RUNS: 'apex_erp_production_runs',
  REPAIR_TICKETS: 'apex_erp_repair_tickets',
  RENTAL_ORDERS: 'apex_erp_rental_orders',
  PRINTER_LIST: 'apex_erp_printers',
  REGISTER_PRINTER_MAPPINGS: 'apex_erp_register_printers',
  ACTIVE_REGISTER: 'apex_erp_active_register',
  LOYALTY_HISTORY: 'apex_erp_loyalty_history',
  LOYALTY_SETTINGS: 'apex_erp_loyalty_settings',
  LOW_STOCK_ALERTS: 'apex_erp_low_stock_alerts',
  LOW_STOCK_SETTINGS: 'apex_erp_low_stock_settings',
  SHIFT_ATTENDANCE: 'apex_erp_shift_attendance',
};

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeRole, setActiveRole] = useState<UserRole>('business_owner');
  const [activeBranchId, setActiveBranchId] = useState<string>('branch-1');
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Core Data
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [offlineTransactions, setOfflineTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OFFLINE_TX);
    return saved ? JSON.parse(saved) : [];
  });

  // IndexedDB & Service Worker Sync States
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<string | null>(null);
  const [syncAuditLogs, setSyncAuditLogs] = useState<SyncAuditLog[]>([]);
  const [storageInfo, setStorageInfo] = useState<{ usageKB: number; quotaMB: number; percentUsed: number } | null>(null);

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [loyaltyHistory, setLoyaltyHistory] = useState<LoyaltyPointEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOYALTY_HISTORY);
    return saved ? JSON.parse(saved) : INITIAL_LOYALTY_HISTORY;
  });

  const [loyaltySettings, setLoyaltySettings] = useState<LoyaltyProgramSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOYALTY_SETTINGS);
    return saved ? JSON.parse(saved) : INITIAL_LOYALTY_SETTINGS;
  });

  const [lowStockSettings, setLowStockSettings] = useState<LowStockMonitorSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOW_STOCK_SETTINGS);
    return saved ? JSON.parse(saved) : INITIAL_LOW_STOCK_SETTINGS;
  });

  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockAlert[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOW_STOCK_ALERTS);
    return saved ? JSON.parse(saved) : [];
  });

  const lastStockTriggerRef = useRef<string>('Inventory Monitor');
  const hasInitializedLowStockRef = useRef<boolean>(false);

  const [suppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS);
    if (!saved) return INITIAL_PURCHASE_ORDERS;
    try {
      const parsed = JSON.parse(saved) as PurchaseOrder[];
      const hasVendorMetadata = parsed.some((p) => Boolean(p.vendorDeliveryStatus));
      if (!hasVendorMetadata) {
        const existingIds = new Set(parsed.map((p) => p.id));
        const merged = parsed.map((p) => {
          const seed = INITIAL_PURCHASE_ORDERS.find((s) => s.id === p.id);
          return seed ? { ...seed, ...p, vendorDeliveryStatus: p.vendorDeliveryStatus || seed.vendorDeliveryStatus } : p;
        });
        INITIAL_PURCHASE_ORDERS.forEach((seed) => {
          if (!existingIds.has(seed.id)) merged.push(seed);
        });
        return merged;
      }
      return parsed;
    } catch {
      return INITIAL_PURCHASE_ORDERS;
    }
  });

  const [transferOrders, setTransferOrders] = useState<StockTransferOrder[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TRANSFER_ORDERS);
    return saved ? JSON.parse(saved) : INITIAL_TRANSFER_ORDERS;
  });

  const [purchaseRequisitions, setPurchaseRequisitions] = useState<PurchaseRequisition[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PURCHASE_REQUISITIONS);
    return saved ? JSON.parse(saved) : INITIAL_PURCHASE_REQUISITIONS;
  });

  const [shipments, setShipments] = useState<ShipmentTracking[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIPMENTS);
    return saved ? JSON.parse(saved) : INITIAL_SHIPMENTS;
  });

  const [inventoryAdjustments, setInventoryAdjustments] = useState<InventoryAdjustment[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ADJUSTMENTS);
    return saved ? JSON.parse(saved) : INITIAL_ADJUSTMENTS;
  });

  const [ledgers, setLedgers] = useState<LedgerEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LEDGERS);
    return saved ? JSON.parse(saved) : INITIAL_LEDGERS;
  });

  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  const [returns, setReturns] = useState<ReturnRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.RETURNS);
    return saved ? JSON.parse(saved) : [];
  });

  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
    if (!saved) return INITIAL_EMPLOYEES;
    const parsed: Employee[] = JSON.parse(saved);
    const hasSeedEmp6 = parsed.some((e) => e.id === 'emp-6');
    if (!hasSeedEmp6 && !localStorage.getItem(STORAGE_KEYS.SHIFT_ATTENDANCE)) {
      const seedEmp6 = INITIAL_EMPLOYEES.find((e) => e.id === 'emp-6');
      return seedEmp6 ? [...parsed, seedEmp6] : parsed;
    }
    return parsed;
  });

  const [shiftAttendance, setShiftAttendance] = useState<ShiftAttendanceRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIFT_ATTENDANCE);
    return saved ? JSON.parse(saved) : INITIAL_SHIFT_ATTENDANCE;
  });

  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PAYMENT_ACCOUNTS);
    return saved ? JSON.parse(saved) : INITIAL_PAYMENT_ACCOUNTS;
  });

  const [accountTransactions, setAccountTransactions] = useState<AccountTransaction[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACCOUNT_TRANSACTIONS);
    return saved ? JSON.parse(saved) : INITIAL_ACCOUNT_TRANSACTIONS;
  });

  const [salesDocuments, setSalesDocuments] = useState<SalesDocument[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SALES_DOCUMENTS);
    return saved ? JSON.parse(saved) : INITIAL_SALES_DOCUMENTS;
  });

  const [discountRules, setDiscountRules] = useState<DiscountRule[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DISCOUNT_RULES);
    return saved ? JSON.parse(saved) : INITIAL_DISCOUNT_RULES;
  });

  const [taxRates, setTaxRates] = useState<TaxRateConfig[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TAX_RATES);
    return saved ? JSON.parse(saved) : INITIAL_TAX_RATES;
  });

  const [businessSettings, setBusinessSettings] = useState<BusinessSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BUSINESS_SETTINGS);
    return saved ? JSON.parse(saved) : INITIAL_BUSINESS_SETTINGS;
  });

  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ROLE_PERMISSIONS);
    return saved ? JSON.parse(saved) : INITIAL_ROLE_PERMISSIONS;
  });

  const [boms, setBoms] = useState<BillOfMaterials[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BOMS);
    return saved ? JSON.parse(saved) : INITIAL_BOMS;
  });

  const [productionRuns, setProductionRuns] = useState<ProductionRun[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTION_RUNS);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTION_RUNS;
  });

  const [repairTickets, setRepairTickets] = useState<RepairTicket[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REPAIR_TICKETS);
    return saved ? JSON.parse(saved) : INITIAL_REPAIR_TICKETS;
  });

  const [rentalOrders, setRentalOrders] = useState<RentalOrder[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.RENTAL_ORDERS);
    return saved ? JSON.parse(saved) : INITIAL_RENTAL_ORDERS;
  });

  const [discoveredPrinters, setDiscoveredPrinters] = useState<HardwarePrinter[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRINTER_LIST);
    return saved ? JSON.parse(saved) : [SYSTEM_SPOOLER_PRINTER];
  });

  const [isScanningPrinters, setIsScanningPrinters] = useState(false);
  const [lastPrinterScanNote, setLastPrinterScanNote] = useState<string | null>(null);

  const [registerPrinterMappings, setRegisterPrinterMappings] = useState<PosRegisterPrinterMapping[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REGISTER_PRINTER_MAPPINGS);
    return saved ? JSON.parse(saved) : INITIAL_PRINTER_MAPPINGS;
  });

  const [activeRegisterId, setActiveRegisterId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_REGISTER) || INITIAL_PRINTER_MAPPINGS[0].registerId;
  });

  const [bookings, setBookings] = useState<BookingRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
    return saved ? JSON.parse(saved) : INITIAL_BOOKINGS;
  });

  const [paymentDues, setPaymentDues] = useState<PaymentDueRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PAYMENT_DUES);
    return saved ? JSON.parse(saved) : INITIAL_PAYMENT_DUES;
  });

  const [activeShift, setActiveShift] = useState<CashDrawerShift | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIFT);
    return saved
      ? JSON.parse(saved)
      : {
          id: 'shift-101',
          cashierId: 'emp-1',
          cashierName: 'Alex Rivera',
          branchId: 'branch-1',
          openedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
          openingFloat: 200.0,
          expectedCash: 220.0,
          status: 'open',
        };
  });

  // POS Working Cart
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);
  const [orderDiscountPercent, setOrderDiscountPercent] = useState<number>(0);
  const [lastCompletedTransaction, setLastCompletedTransaction] = useState<Transaction | null>(null);
  const [heldOrders, setHeldOrders] = useState<{ id: string; timestamp: string; note: string; cart: CartItem[]; customer: Customer | null }[]>([]);

  // Notifications
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);

  // Current Branch & Cashier
  const currentBranch = useMemo(() => {
    return INITIAL_BRANCHES.find((b) => b.id === activeBranchId) || INITIAL_BRANCHES[0];
  }, [activeBranchId]);

  const currentCashier = useMemo(() => {
    const found = employees.find((e) => e.branchId === activeBranchId && e.role === 'Cashier');
    return found || employees[0];
  }, [employees, activeBranchId]);

  // Persist State to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOYALTY_HISTORY, JSON.stringify(loyaltyHistory));
  }, [loyaltyHistory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOYALTY_SETTINGS, JSON.stringify(loyaltySettings));
  }, [loyaltySettings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOW_STOCK_SETTINGS, JSON.stringify(lowStockSettings));
  }, [lowStockSettings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOW_STOCK_ALERTS, JSON.stringify(lowStockAlerts));
  }, [lowStockAlerts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PURCHASE_ORDERS, JSON.stringify(purchaseOrders));
  }, [purchaseOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSFER_ORDERS, JSON.stringify(transferOrders));
  }, [transferOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PURCHASE_REQUISITIONS, JSON.stringify(purchaseRequisitions));
  }, [purchaseRequisitions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHIPMENTS, JSON.stringify(shipments));
  }, [shipments]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(inventoryAdjustments));
  }, [inventoryAdjustments]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LEDGERS, JSON.stringify(ledgers));
  }, [ledgers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(returns));
  }, [returns]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHIFT_ATTENDANCE, JSON.stringify(shiftAttendance));
  }, [shiftAttendance]);

  useEffect(() => {
    if (activeShift) {
      localStorage.setItem(STORAGE_KEYS.SHIFT, JSON.stringify(activeShift));
    } else {
      localStorage.removeItem(STORAGE_KEYS.SHIFT);
    }
  }, [activeShift]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OFFLINE_TX, JSON.stringify(offlineTransactions));
  }, [offlineTransactions]);

  // Initialize IndexedDB, restore pending transactions, and cache catalogs
  useEffect(() => {
    let isMounted = true;

    async function initOfflineEngine() {
      try {
        // 1. Restore any pending offline transactions from IndexedDB
        const pendingDB = await getPendingOfflineTransactionsFromDB();
        if (isMounted && pendingDB && pendingDB.length > 0) {
          console.log(`[StoreContext] Restored ${pendingDB.length} offline transactions from IndexedDB.`);
          setOfflineTransactions((prev) => {
            const map = new Map<string, Transaction>();
            prev.forEach((t) => map.set(t.id, t));
            pendingDB.forEach((t) => map.set(t.id, t));
            return Array.from(map.values());
          });
          setTransactions((prev) => {
            const map = new Map<string, Transaction>();
            prev.forEach((t) => map.set(t.id, t));
            pendingDB.forEach((t) => {
              if (!map.has(t.id)) {
                map.set(t.id, t);
              }
            });
            return Array.from(map.values());
          });
        }

        // 2. Cache products & customers for offline lookups
        if (products.length > 0) {
          await cacheProductsToDB(products);
        }
        if (customers.length > 0) {
          await cacheCustomersToDB(customers);
        }

        // 3. Load historical sync audit logs
        const logs = await getSyncAuditLogsFromDB();
        if (isMounted) setSyncAuditLogs(logs);

        // 4. Query storage quota
        const storage = await getIndexedDBStorageEstimate();
        if (isMounted) setStorageInfo(storage);
      } catch (err) {
        console.warn('[StoreContext] IndexedDB initial sync notice:', err);
      }
    }

    initOfflineEngine();

    // Online & Offline browser event listeners
    const handleOnline = () => {
      setIsOnline(true);
      addNotification(
        'Internet Connection Restored',
        'Device is back online. Auto-synchronizing offline IndexedDB transactions...',
        'success'
      );
      // Automatically trigger sync
      syncOfflineQueue();
    };

    const handleOffline = () => {
      setIsOnline(false);
      addNotification(
        'Network Outage Detected',
        'POS switched to Offline Mode. Transactions will be preserved safely in IndexedDB.',
        'warning'
      );
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen for Service Worker background sync broadcasts
    const unsubscribeSW = onServiceWorkerSyncTriggered(() => {
      console.log('[StoreContext] Service Worker triggered auto-sync callback.');
      syncOfflineQueue();
    });

    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribeSW();
    };
  }, []);

  const addNotification = (title: string, message: string, type: 'success' | 'warning' | 'error' | 'info' = 'info') => {
    const id = 'notif-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5);
    const newNotif: ToastNotification = {
      id,
      title,
      message,
      type,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setNotifications((prev) => [newNotif, ...prev.slice(0, 7)]);

    // Auto dismiss after 6s
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 6000);
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Stock Actions
  const adjustStock = (productId: string, branchId: string, deltaQty: number, reason: string) => {
    lastStockTriggerRef.current = `Stock Adjustment (${reason})`;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const currentQty = p.stockByBranch[branchId] || 0;
        const nextQty = Math.max(0, currentQty + deltaQty);
        return {
          ...p,
          stockByBranch: {
            ...p.stockByBranch,
            [branchId]: nextQty,
          },
        };
      })
    );
    addNotification('Stock Adjusted', `Adjusted ${deltaQty > 0 ? '+' : ''}${deltaQty} units (${reason}).`, 'info');
  };

  const transferStock = (productId: string, fromBranchId: string, toBranchId: string, quantity: number): boolean => {
    const product = products.find((p) => p.id === productId);
    if (!product) return false;
    const available = product.stockByBranch[fromBranchId] || 0;
    if (available < quantity) {
      addNotification('Transfer Error', `Insufficient stock in source branch (Available: ${available}).`, 'error');
      return false;
    }

    lastStockTriggerRef.current = 'Inter-Branch Transfer';
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          stockByBranch: {
            ...p.stockByBranch,
            [fromBranchId]: (p.stockByBranch[fromBranchId] || 0) - quantity,
            [toBranchId]: (p.stockByBranch[toBranchId] || 0) + quantity,
          },
        };
      })
    );

    const fromName = INITIAL_BRANCHES.find((b) => b.id === fromBranchId)?.name.split(' - ')[0] || fromBranchId;
    const toName = INITIAL_BRANCHES.find((b) => b.id === toBranchId)?.name.split(' - ')[0] || toBranchId;

    addNotification('Inter-Branch Stock Transfer', `Transferred ${quantity}x ${product.name} from ${fromName} to ${toName}.`, 'success');
    return true;
  };

  const addBatch = (productId: string, batchData: Omit<InventoryBatch, 'id'>) => {
    const newBatchId = 'batch-' + Date.now();
    const newBatch: InventoryBatch = {
      ...batchData,
      id: newBatchId,
    };
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          batches: [...(p.batches || []), newBatch],
        };
      })
    );
    addNotification('Batch Added', `Batch #${newBatch.batchNumber} logged for ${newBatch.sku}.`, 'success');
  };

  const addProduct = (productData: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...productData,
      id: 'prod-' + Date.now(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    addNotification('Product Created', `Added ${newProduct.name} (SKU: ${newProduct.sku}) to catalog.`, 'success');
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    lastStockTriggerRef.current = 'Catalog Update';
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    addNotification('Product Updated', `Updated product details.`, 'info');
  };

  const updateProductThreshold = (productId: string, reorderLevel: number, maxStockLevel?: number) => {
    const cleanMin = Math.max(0, Math.floor(reorderLevel));
    const cleanMax = maxStockLevel !== undefined ? Math.max(cleanMin + 1, Math.floor(maxStockLevel)) : undefined;
    lastStockTriggerRef.current = 'Threshold Rule Update';
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              reorderLevel: cleanMin,
              minStockLevel: cleanMin,
              ...(cleanMax !== undefined ? { maxStockLevel: cleanMax } : {}),
            }
          : p
      )
    );
    addNotification(
      'Minimum Threshold Updated',
      `Set minimum stock alert threshold to ${cleanMin} units.`,
      'success'
    );
  };

  // Cart Operations
  const addToCart = (product: Product, quantity = 1, batch?: InventoryBatch) => {
    const branchStock = product.stockByBranch[activeBranchId] || 0;
    const currentInCart = cart.find((i) => i.product.sku === product.sku)?.quantity || 0;

    if (currentInCart + quantity > branchStock) {
      addNotification('Stock Notice', `Warning: Only ${branchStock} units available at this branch. Added anyway for flexibility.`, 'warning');
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex((i) => i.product.sku === product.sku);
      if (existingIndex > -1) {
        const copy = [...prev];
        copy[existingIndex].quantity += quantity;
        if (batch) copy[existingIndex].selectedBatch = batch;
        return copy;
      }
      return [
        ...prev,
        {
          product,
          quantity,
          selectedBatch: batch || product.batches?.[0],
          discountPercent: 0,
        },
      ];
    });
  };

  const updateCartQuantity = (sku: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.sku === sku) {
            const next = item.quantity + delta;
            return next > 0 ? { ...item, quantity: next } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const setCartQuantity = (sku: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(sku);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.sku === sku ? { ...item, quantity: qty } : item))
    );
  };

  const applyItemDiscount = (sku: string, discountPercent: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.sku === sku ? { ...item, discountPercent: Math.min(100, Math.max(0, discountPercent)) } : item
      )
    );
  };

  const removeFromCart = (sku: string) => {
    setCart((prev) => prev.filter((i) => i.product.sku !== sku));
  };

  const clearCart = () => {
    setCart([]);
    setActiveCustomer(null);
    setOrderDiscountPercent(0);
  };

  const quickAddBarcode = (barcode: string): boolean => {
    const trimmed = barcode.trim();
    const found = products.find((p) => p.barcode === trimmed || p.sku.toLowerCase() === trimmed.toLowerCase());
    if (found) {
      addToCart(found, 1);
      return true;
    }
    return false;
  };

  // Hold & Resume
  const holdCurrentOrder = (note = 'Customer stepping away') => {
    if (cart.length === 0) return;
    const newHeld = {
      id: 'held-' + Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      note,
      cart: [...cart],
      customer: activeCustomer,
    };
    setHeldOrders((prev) => [newHeld, ...prev]);
    clearCart();
    addNotification('Order Held', `Cart saved to Hold Queue (${newHeld.cart.length} items).`, 'info');
  };

  const resumeOrder = (id: string) => {
    const found = heldOrders.find((h) => h.id === id);
    if (!found) return;
    setCart(found.cart);
    setActiveCustomer(found.customer);
    setHeldOrders((prev) => prev.filter((h) => h.id !== id));
    addNotification('Order Resumed', `Restored ${found.cart.length} items to active checkout cart.`, 'success');
  };

  const deleteHeldOrder = (id: string) => {
    setHeldOrders((prev) => prev.filter((h) => h.id !== id));
  };

  // Checkout
  const completeCheckout = (payments: PaymentRecord[], notes?: string, pointsToRedeem = 0): Transaction => {
    const txId = 'tx-' + Date.now();
    const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const receiptNumber = `REC-${dateCode}-${Math.floor(1000 + Math.random() * 9000)}`;

    let subtotal = 0;
    let totalTax = 0;
    let totalItemDiscount = 0;

    const itemsSummary = cart.map((item) => {
      const baseItemPrice = item.product.price;
      const itemDiscountAmount = baseItemPrice * ((item.discountPercent || 0) / 100);
      const effectivePrice = baseItemPrice - itemDiscountAmount;
      const lineSubtotal = effectivePrice * item.quantity;
      const lineTax = lineSubtotal * item.product.taxRate;

      subtotal += baseItemPrice * item.quantity;
      totalItemDiscount += itemDiscountAmount * item.quantity;
      totalTax += lineTax;

      return {
        sku: item.product.sku,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
        taxRate: item.product.taxRate,
        discountPercent: item.discountPercent || 0,
        batchNumber: item.selectedBatch?.batchNumber,
        total: lineSubtotal + lineTax,
      };
    });

    const globalDiscountAmount = (subtotal - totalItemDiscount) * (orderDiscountPercent / 100);
    const redeemedPoints =
      activeCustomer && loyaltySettings.enabled
        ? Math.max(0, Math.min(activeCustomer.loyaltyPoints, Math.floor(pointsToRedeem)))
        : 0;
    const loyaltyDiscountAmount = Number((redeemedPoints * loyaltySettings.pointRedemptionValue).toFixed(2));
    const totalDiscounts = totalItemDiscount + globalDiscountAmount + loyaltyDiscountAmount;
    const finalTotal = Math.max(0, subtotal - totalDiscounts + totalTax);

    // Calculate loyalty points earned based on customer tier multiplier & configured earn rate
    const pointsEarned =
      activeCustomer && loyaltySettings.enabled
        ? calculateOrderPointsEarned(finalTotal, activeCustomer.tier)
        : 0;

    const nextCustomerBalance = activeCustomer
      ? Math.max(0, activeCustomer.loyaltyPoints - redeemedPoints + pointsEarned)
      : undefined;

    const newTransaction: Transaction = {
      id: txId,
      receiptNumber,
      branchId: activeBranchId,
      cashierId: currentCashier.id,
      cashierName: currentCashier.name,
      customerId: activeCustomer?.id,
      customerName: activeCustomer?.name,
      items: itemsSummary,
      subtotal: Number(subtotal.toFixed(2)),
      taxAmount: Number(totalTax.toFixed(2)),
      discountAmount: Number(totalDiscounts.toFixed(2)),
      total: Number(finalTotal.toFixed(2)),
      payments,
      timestamp: new Date().toISOString(),
      status: isOnline ? 'completed' : 'pending_sync',
      loyaltyPointsEarned: pointsEarned,
      loyaltyPointsRedeemed: redeemedPoints > 0 ? redeemedPoints : undefined,
      loyaltyPointsBalanceAfter: nextCustomerBalance,
      notes,
    };

    // Deduct stock from the active branch
    lastStockTriggerRef.current = 'POS Checkout';
    setProducts((prev) =>
      prev.map((p) => {
        const inCart = cart.find((i) => i.product.sku === p.sku);
        if (!inCart) return p;
        const curStock = p.stockByBranch[activeBranchId] || 0;
        return {
          ...p,
          stockByBranch: {
            ...p.stockByBranch,
            [activeBranchId]: Math.max(0, curStock - inCart.quantity),
          },
        };
      })
    );

    // Update Customer points, tier, total spent, and append CRM loyalty ledger entries
    if (activeCustomer) {
      const tierThresholds = loyaltySettings.tierThresholds;
      const tierMultiplier = loyaltySettings.tierMultipliers[activeCustomer.tier] || 1;
      const afterRedeemBalance = Math.max(0, activeCustomer.loyaltyPoints - redeemedPoints);
      const finalBalance = Math.max(0, afterRedeemBalance + pointsEarned);

      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== activeCustomer.id) return c;
          const nextSpent = c.totalSpent + finalTotal;
          const nextOrders = c.ordersCount + 1;
          let tier = c.tier;
          if (nextSpent >= tierThresholds.Platinum) tier = 'Platinum';
          else if (nextSpent >= tierThresholds.Gold) tier = 'Gold';
          else if (nextSpent >= tierThresholds.Silver) tier = 'Silver';

          return {
            ...c,
            loyaltyPoints: finalBalance,
            totalSpent: Number(nextSpent.toFixed(2)),
            ordersCount: nextOrders,
            tier,
          };
        })
      );

      const newLoyaltyEntries: LoyaltyPointEntry[] = [];
      const nowIso = new Date().toISOString();

      if (redeemedPoints > 0) {
        newLoyaltyEntries.push({
          id: `loy-red-${Date.now()}`,
          customerId: activeCustomer.id,
          customerName: activeCustomer.name,
          type: 'redeemed',
          pointsDelta: -redeemedPoints,
          balanceAfter: afterRedeemBalance,
          monetaryValue: loyaltyDiscountAmount,
          reference: receiptNumber,
          reason: `Redeemed ${redeemedPoints} pts at ${currentBranch.name} POS checkout`,
          branchId: activeBranchId,
          cashierName: currentCashier.name,
          timestamp: nowIso,
        });
      }

      if (pointsEarned > 0) {
        newLoyaltyEntries.push({
          id: `loy-earn-${Date.now() + 1}`,
          customerId: activeCustomer.id,
          customerName: activeCustomer.name,
          type: 'earned',
          pointsDelta: pointsEarned,
          balanceAfter: finalBalance,
          monetaryValue: Number((pointsEarned * loyaltySettings.pointRedemptionValue).toFixed(2)),
          reference: receiptNumber,
          reason: `POS purchase earn (${activeCustomer.tier} ${tierMultiplier}x rate)`,
          branchId: activeBranchId,
          cashierName: currentCashier.name,
          timestamp: nowIso,
        });
      }

      if (newLoyaltyEntries.length > 0) {
        setLoyaltyHistory((prev) => [...newLoyaltyEntries.reverse(), ...prev]);
      }
    }

    // Update Cash Drawer Expected Cash if cash payment was made
    const cashPaid = payments
      .filter((p) => p.method === 'cash')
      .reduce((sum, p) => sum + p.amount, 0);

    if (activeShift && cashPaid > 0) {
      setActiveShift((prev) => (prev ? { ...prev, expectedCash: prev.expectedCash + finalTotal } : null));
    }

    // Add Accounting Ledger Entries
    const newLedgers: LedgerEntry[] = [
      {
        id: 'led-' + Date.now() + '-rev',
        date: new Date().toISOString().slice(0, 10),
        account: 'Sales Revenue',
        type: 'credit',
        amount: Number((finalTotal - totalTax).toFixed(2)),
        reference: receiptNumber,
        description: `POS Sale at ${currentBranch.name} (${itemsSummary.length} items)`,
        branchId: activeBranchId,
      },
      {
        id: 'led-' + Date.now() + '-tax',
        date: new Date().toISOString().slice(0, 10),
        account: 'Tax Payable',
        type: 'credit',
        amount: Number(totalTax.toFixed(2)),
        reference: receiptNumber,
        description: `Tax Collected on ${receiptNumber}`,
        branchId: activeBranchId,
      },
    ];
    setLedgers((prev) => [...newLedgers, ...prev]);

    if (isOnline) {
      setTransactions((prev) => [newTransaction, ...prev]);
      addNotification('Checkout Completed', `Receipt ${receiptNumber} processed ($${finalTotal.toFixed(2)}).`, 'success');
    } else {
      setOfflineTransactions((prev) => [newTransaction, ...prev]);
      setTransactions((prev) => [newTransaction, ...prev]);

      // Commit to IndexedDB for zero data loss
      saveOfflineTransactionToDB(newTransaction)
        .then(() => {
          getIndexedDBStorageEstimate().then(setStorageInfo);
          // Request Background Sync via Service Worker
          requestBackgroundSync('sync-offline-transactions');
        })
        .catch((err) => {
          console.error('[StoreContext] IndexedDB save error:', err);
        });

      addNotification(
        'Offline Transaction Saved (IndexedDB)',
        `Receipt ${receiptNumber} ($${finalTotal.toFixed(2)}) buffered in IndexedDB. Will auto-sync once connection restores.`,
        'warning'
      );
    }

    setLastCompletedTransaction(newTransaction);
    clearCart();
    return newTransaction;
  };

  // Sync Offline Queue with IndexedDB & Central ERP Ledger
  const syncOfflineQueue = async () => {
    if (isSyncing) return;
    setIsSyncing(true);

    try {
      // 1. Read latest pending transactions from IndexedDB
      const pendingFromDB = await getPendingOfflineTransactionsFromDB();
      const combinedPending = [...pendingFromDB];

      // Ensure any pending transactions from memory are also included
      offlineTransactions.forEach((memTx) => {
        if (!combinedPending.some((dbTx) => dbTx.id === memTx.id)) {
          combinedPending.push(memTx as any);
        }
      });

      if (combinedPending.length === 0) {
        addNotification('Sync Status', 'All local transactions are already up to date.', 'info');
        setIsSyncing(false);
        return;
      }

      const count = combinedPending.length;
      const txIds = combinedPending.map((t) => t.id);
      const totalAmount = combinedPending.reduce((sum, t) => sum + t.total, 0);
      const receiptNumbers = combinedPending.map((t) => t.receiptNumber);

      // 2. Mark as synced in IndexedDB
      await markTransactionsAsSyncedInDB(txIds);

      // 3. Record Sync Audit Log in IndexedDB
      await recordSyncAuditLogInDB({
        timestamp: `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • ${new Date().toLocaleDateString()}`,
        syncedCount: count,
        status: 'success',
        receiptNumbers,
        totalAmount: Number(totalAmount.toFixed(2)),
        message: `Successfully synchronized and reconciled ${count} offline transactions to Central ERP Ledger.`,
      });

      // 4. Update memory state
      setTransactions((prev) =>
        prev.map((t) => (txIds.includes(t.id) ? { ...t, status: 'synced_offline' } : t))
      );
      setOfflineTransactions([]);

      // 5. Refresh audit history & storage estimates
      const updatedLogs = await getSyncAuditLogsFromDB();
      setSyncAuditLogs(updatedLogs);
      const updatedStorage = await getIndexedDBStorageEstimate();
      setStorageInfo(updatedStorage);

      const nowFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSyncTimestamp(nowFormatted);

      addNotification(
        'Offline Sync Complete',
        `Reconciled ${count} offline transaction(s) totaling $${totalAmount.toFixed(2)} to Cloud ERP.`,
        'success'
      );
    } catch (err) {
      console.error('[StoreContext] Sync error:', err);
      addNotification('Sync Error', 'Failed to synchronize offline queue. Retrying shortly.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const deleteOfflineTransaction = async (id: string) => {
    try {
      await deleteOfflineTransactionFromDB(id);
      setOfflineTransactions((prev) => prev.filter((t) => t.id !== id));
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      const updatedStorage = await getIndexedDBStorageEstimate();
      setStorageInfo(updatedStorage);
      addNotification('Transaction Removed', 'Removed transaction from local offline queue.', 'info');
    } catch (err) {
      console.error('[StoreContext] deleteOfflineTransaction error:', err);
    }
  };

  // Process Return & Refund
  const processReturn = ({
    transactionId,
    itemsToReturn,
    refundMethod,
    notes,
  }: {
    transactionId: string;
    itemsToReturn: { sku: string; quantity: number; reason: string; condition: 'resellable' | 'damaged' | 'expired' }[];
    refundMethod: 'cash' | 'card_reversal' | 'store_credit';
    notes?: string;
  }): ReturnRecord | null => {
    const originalTx = transactions.find((t) => t.id === transactionId || t.receiptNumber === transactionId);
    if (!originalTx) {
      addNotification('Return Error', 'Original transaction receipt not found.', 'error');
      return null;
    }

    let totalRefund = 0;
    const itemsReturnedRecord = itemsToReturn.map((retItem) => {
      const match = originalTx.items.find((i) => i.sku === retItem.sku);
      const unitPrice = match ? match.price * (1 - (match.discountPercent || 0) / 100) * (1 + (match.taxRate || 0)) : 0;
      const refundAmount = Number((unitPrice * retItem.quantity).toFixed(2));
      totalRefund += refundAmount;

      // Restock if resellable
      if (retItem.condition === 'resellable') {
        lastStockTriggerRef.current = 'Customer Return Restock';
        setProducts((prev) =>
          prev.map((p) => {
            if (p.sku !== retItem.sku) return p;
            return {
              ...p,
              stockByBranch: {
                ...p.stockByBranch,
                [activeBranchId]: (p.stockByBranch[activeBranchId] || 0) + retItem.quantity,
              },
            };
          })
        );
      }

      return {
        sku: retItem.sku,
        name: match?.name || retItem.sku,
        quantity: retItem.quantity,
        refundAmount,
        reason: retItem.reason,
        condition: retItem.condition,
      };
    });

    const returnRecord: ReturnRecord = {
      id: 'ret-' + Date.now(),
      returnNumber: `RET-${Date.now().toString().slice(-6)}`,
      originalTransactionId: originalTx.id,
      receiptNumber: originalTx.receiptNumber,
      branchId: activeBranchId,
      date: new Date().toISOString(),
      itemsReturned: itemsReturnedRecord,
      totalRefundAmount: Number(totalRefund.toFixed(2)),
      refundMethod,
      customerName: originalTx.customerName,
      processedBy: currentCashier.name,
    };

    setReturns((prev) => [returnRecord, ...prev]);

    // Update original transaction status
    setTransactions((prev) =>
      prev.map((t) => (t.id === originalTx.id ? { ...t, status: 'returned' } : t))
    );

    // If store credit and customer known, credit balance
    if (refundMethod === 'store_credit' && originalTx.customerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === originalTx.customerId ? { ...c, storeCredit: c.storeCredit + totalRefund } : c
        )
      );
    }

    // Reverse earned loyalty points proportionally on return
    if (originalTx.customerId && originalTx.loyaltyPointsEarned > 0 && originalTx.total > 0) {
      const ratio = Math.min(1, totalRefund / originalTx.total);
      const pointsToReverse = Math.round(originalTx.loyaltyPointsEarned * ratio);
      if (pointsToReverse > 0) {
        const targetCust = customers.find((c) => c.id === originalTx.customerId);
        if (targetCust) {
          const nextBal = Math.max(0, targetCust.loyaltyPoints - pointsToReverse);
          setCustomers((prev) =>
            prev.map((c) => (c.id === targetCust.id ? { ...c, loyaltyPoints: nextBal } : c))
          );
          setLoyaltyHistory((prev) => [
            {
              id: `loy-rev-${Date.now()}`,
              customerId: targetCust.id,
              customerName: targetCust.name,
              type: 'reversed',
              pointsDelta: -pointsToReverse,
              balanceAfter: nextBal,
              monetaryValue: Number((pointsToReverse * loyaltySettings.pointRedemptionValue).toFixed(2)),
              reference: returnRecord.returnNumber,
              reason: `Points reversed due to return on ${originalTx.receiptNumber}`,
              branchId: activeBranchId,
              cashierName: currentCashier.name,
              timestamp: new Date().toISOString(),
            },
            ...prev,
          ]);
        }
      }
    }

    addNotification('Return Processed', `Issued refund of $${totalRefund.toFixed(2)} (${returnRecord.returnNumber}).`, 'success');
    return returnRecord;
  };

  // Shift Management
  const startShift = (openingFloat: number) => {
    const shift: CashDrawerShift = {
      id: 'shift-' + Date.now(),
      cashierId: currentCashier.id,
      cashierName: currentCashier.name,
      branchId: activeBranchId,
      openedAt: new Date().toISOString(),
      openingFloat,
      expectedCash: openingFloat,
      status: 'open',
    };
    setActiveShift(shift);
    addNotification('Cash Drawer Shift Opened', `Shift initialized with $${openingFloat.toFixed(2)} opening float.`, 'success');
  };

  const closeShift = (actualCashCount: number, notes?: string): CashDrawerShift => {
    if (!activeShift) throw new Error('No active shift');
    const difference = Number((actualCashCount - activeShift.expectedCash).toFixed(2));
    const closed: CashDrawerShift = {
      ...activeShift,
      closedAt: new Date().toISOString(),
      actualCash: actualCashCount,
      difference,
      status: 'closed',
      notes,
    };
    setActiveShift(null);
    addNotification(
      'Shift Reconciled & Closed',
      `Cash Count: $${actualCashCount.toFixed(2)} (Variance: ${difference >= 0 ? '+' : ''}$${difference.toFixed(2)})`,
      difference === 0 ? 'success' : 'warning'
    );
    return closed;
  };

  // Customers & Loyalty Program Helpers
  const calculateOrderPointsEarned = (netAmount: number, tier: Customer['tier']): number => {
    if (!loyaltySettings.enabled || netAmount <= 0) return 0;
    const multiplier = loyaltySettings.tierMultipliers[tier] || 1;
    return Math.max(0, Math.floor(netAmount * loyaltySettings.earnRatePerCurrency * multiplier));
  };

  const updateLoyaltySettings = (updates: Partial<LoyaltyProgramSettings>) => {
    setLoyaltySettings((prev) => ({
      ...prev,
      ...updates,
      tierThresholds: updates.tierThresholds ? { ...prev.tierThresholds, ...updates.tierThresholds } : prev.tierThresholds,
      tierMultipliers: updates.tierMultipliers ? { ...prev.tierMultipliers, ...updates.tierMultipliers } : prev.tierMultipliers,
    }));
    addNotification('Loyalty Rules Updated', 'CRM loyalty earn rates, redemption values & tiers saved.', 'success');
  };

  const adjustCustomerLoyaltyPoints = (
    customerId: string,
    deltaPoints: number,
    reason: string,
    type?: LoyaltyPointEventType,
    reference = 'CRM-MANUAL'
  ) => {
    if (deltaPoints === 0) return;
    const target = customers.find((c) => c.id === customerId);
    if (!target) return;

    const nextBalance = Math.max(0, target.loyaltyPoints + deltaPoints);
    const actualDelta = nextBalance - target.loyaltyPoints;
    const eventType: LoyaltyPointEventType = type || (actualDelta > 0 ? 'bonus' : 'adjusted');

    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, loyaltyPoints: nextBalance } : c))
    );

    const entry: LoyaltyPointEntry = {
      id: `loy-adj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      customerId: target.id,
      customerName: target.name,
      type: eventType,
      pointsDelta: actualDelta,
      balanceAfter: nextBalance,
      monetaryValue: Number((Math.abs(actualDelta) * loyaltySettings.pointRedemptionValue).toFixed(2)),
      reference,
      reason: reason || (actualDelta > 0 ? 'Manual bonus points awarded' : 'Manual points deduction'),
      branchId: activeBranchId,
      cashierName: currentCashier.name,
      timestamp: new Date().toISOString(),
    };

    setLoyaltyHistory((prev) => [entry, ...prev]);
    addNotification(
      actualDelta >= 0 ? 'Loyalty Points Credited' : 'Loyalty Points Redeemed / Deducted',
      `${actualDelta >= 0 ? '+' : ''}${actualDelta} pts for ${target.name} (New balance: ${nextBalance} pts).`,
      actualDelta >= 0 ? 'success' : 'info'
    );
  };

  const addCustomer = (customerData: Omit<Customer, 'id' | 'ordersCount' | 'totalSpent' | 'loyaltyPoints' | 'storeCredit' | 'joinedDate'>): Customer => {
    const welcomePts = loyaltySettings.enabled ? loyaltySettings.welcomeBonusPoints : 0;
    const newCust: Customer = {
      ...customerData,
      id: 'cust-' + Date.now(),
      ordersCount: 0,
      totalSpent: 0,
      loyaltyPoints: welcomePts,
      storeCredit: 0,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setCustomers((prev) => [newCust, ...prev]);
    if (welcomePts > 0) {
      setLoyaltyHistory((prev) => [
        {
          id: `loy-welcome-${Date.now()}`,
          customerId: newCust.id,
          customerName: newCust.name,
          type: 'bonus',
          pointsDelta: welcomePts,
          balanceAfter: welcomePts,
          monetaryValue: Number((welcomePts * loyaltySettings.pointRedemptionValue).toFixed(2)),
          reference: 'CRM-WELCOME',
          reason: 'New member enrolment welcome bonus',
          branchId: activeBranchId,
          cashierName: currentCashier.name,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    addNotification('Customer Enrolled', `${newCust.name} enrolled with ${welcomePts} Welcome Loyalty Points.`, 'success');
    return newCust;
  };

  const updateCustomerPoints = (customerId: string, deltaPoints: number) => {
    adjustCustomerLoyaltyPoints(
      customerId,
      deltaPoints,
      deltaPoints >= 0 ? 'CRM quick bonus points awarded' : 'CRM quick points adjustment'
    );
  };

  // Procurement
  const createPurchaseOrder = (poData: Omit<PurchaseOrder, 'id' | 'poNumber' | 'status' | 'createdAt'>): PurchaseOrder => {
    const newPO: PurchaseOrder = {
      expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      ...poData,
      id: 'po-' + Date.now(),
      poNumber: `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
    };
    setPurchaseOrders((prev) => [newPO, ...prev]);

    // Create associated tracking record
    const newShipment: ShipmentTracking = {
      id: 'shp-' + Date.now(),
      trackingNumber: `TRK-PO-${Math.floor(100000 + Math.random() * 900000)}`,
      carrier: 'Apex National Freight Logistics',
      type: 'Purchase Order Inbound',
      referenceId: newPO.id,
      referenceNumber: newPO.poNumber,
      origin: `${newPO.supplierName} Distribution Hub`,
      destination: INITIAL_BRANCHES.find((b) => b.id === newPO.branchId)?.name || 'Central Warehouse',
      status: 'Pending Dispatch',
      eta: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      shippingCost: 45.00,
      itemCount: newPO.items.reduce((sum, item) => sum + item.quantity, 0),
      milestones: [
        { step: 'PO Issued & Awaiting Dispatch', timestamp: new Date().toISOString(), location: newPO.supplierName, completed: true },
        { step: 'Carrier Pickup & Seal Inspection', timestamp: '', location: 'Origin Depot', completed: false },
        { step: 'Interstate Transport', timestamp: '', location: 'Transit Corridor', completed: false },
        { step: 'Receiving Dock Intake & Quality Gate', timestamp: '', location: 'Destination Bay', completed: false },
      ],
    };
    setShipments((prev) => [newShipment, ...prev]);

    addNotification('Purchase Order Created', `${newPO.poNumber} generated ($${newPO.totalAmount.toFixed(2)}).`, 'info');
    return newPO;
  };

  const updatePOStatus = (poId: string, status: PurchaseOrder['status']) => {
    setPurchaseOrders((prev) =>
      prev.map((po) => (po.id === poId ? { ...po, status, approvedBy: status === 'approved' ? currentCashier.name : po.approvedBy } : po))
    );
    addNotification('PO Status Changed', `PO marked as ${status.toUpperCase()}.`, 'info');
  };

  const receivePurchaseOrder = (poId: string, options?: { batchNumber?: string; expiryDate?: string }) => {
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po) return;

    // Automatically increase inventory stock for items & create batches if perishable
    lastStockTriggerRef.current = `PO Goods Receipt (${po.poNumber})`;
    setProducts((prev) =>
      prev.map((prod) => {
        const item = po.items.find((i) => i.sku === prod.sku);
        if (!item) return prod;
        const curStock = prod.stockByBranch[po.branchId] || 0;

        let updatedBatches = prod.batches || [];
        if (prod.isPerishable || options?.batchNumber) {
          const newBatchNumber = options?.batchNumber || `LOT-${prod.sku.slice(0, 4)}-${new Date().toISOString().slice(5, 10).replace('-', '')}`;
          const expiry = options?.expiryDate || new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
          updatedBatches = [
            ...updatedBatches,
            {
              id: 'bat-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
              batchNumber: newBatchNumber,
              sku: prod.sku,
              quantity: item.quantity,
              expiryDate: expiry,
              costPrice: item.unitCost,
              supplierId: po.supplierId,
              status: 'good',
            },
          ];
        }

        return {
          ...prod,
          stockByBranch: {
            ...prod.stockByBranch,
            [po.branchId]: curStock + item.quantity,
          },
          batches: updatedBatches,
        };
      })
    );

    // Update shipment tracking milestone
    setShipments((prev) =>
      prev.map((shp) => {
        if (shp.referenceId !== poId) return shp;
        return {
          ...shp,
          status: 'Delivered',
          milestones: shp.milestones.map((m) => ({ ...m, completed: true, timestamp: m.timestamp || new Date().toISOString() })),
        };
      })
    );

    // Add Accounting Ledger Entry
    const ledgerEntry: LedgerEntry = {
      id: 'led-' + Date.now() + '-inv',
      date: new Date().toISOString().slice(0, 10),
      account: 'Inventory Asset',
      type: 'debit',
      amount: po.totalAmount,
      reference: po.poNumber,
      description: `Inbound shipment goods receipt from ${po.supplierName}`,
      branchId: po.branchId,
    };
    setLedgers((prev) => [ledgerEntry, ...prev]);

    setPurchaseOrders((prev) =>
      prev.map((p) =>
        p.id === poId
          ? {
              ...p,
              status: 'received',
              vendorDeliveryStatus: 'Delivered at Dock',
              receivedDate: new Date().toISOString(),
            }
          : p
      )
    );

    addNotification('Goods Received', `${po.poNumber} stock received into branch inventory with FEFO lot tracking.`, 'success');
  };

  const updateVendorDeliveryStatus = (params: {
    poId: string;
    supplierId: string;
    vendorDeliveryStatus: VendorDeliveryStatus;
    carrier?: string;
    trackingNumber?: string;
    expectedDeliveryDate?: string;
    vendorNotes?: string;
  }): boolean => {
    const targetPO = purchaseOrders.find((p) => p.id === params.poId);
    if (!targetPO) return false;
    if (targetPO.supplierId !== params.supplierId) return false;
    if (targetPO.status === 'received' || targetPO.status === 'cancelled') return false;

    const nowIso = new Date().toISOString();
    const transitStatuses: VendorDeliveryStatus[] = [
      'Dispatched',
      'In Transit',
      'Out for Delivery',
      'Delivered at Dock',
    ];
    const nextPoStatus: PurchaseOrder['status'] = transitStatuses.includes(params.vendorDeliveryStatus)
      ? 'in_transit'
      : targetPO.status;

    const cleanCarrier = params.carrier?.trim() || targetPO.carrier || 'Vendor Freight';
    const cleanTracking = params.trackingNumber?.trim() || targetPO.trackingNumber || '';
    const cleanEta = params.expectedDeliveryDate?.trim() || targetPO.expectedDeliveryDate;
    const cleanNotes = params.vendorNotes?.trim() ?? targetPO.vendorNotes;

    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.id === params.poId
          ? {
              ...po,
              status: nextPoStatus,
              vendorDeliveryStatus: params.vendorDeliveryStatus,
              carrier: cleanCarrier,
              trackingNumber: cleanTracking || undefined,
              expectedDeliveryDate: cleanEta,
              vendorNotes: cleanNotes || undefined,
              lastVendorUpdateAt: nowIso,
            }
          : po
      )
    );

    const shipmentStatusMap: Record<VendorDeliveryStatus, ShipmentTracking['status']> = {
      'Awaiting Confirmation': 'Pending Dispatch',
      'Confirmed & Packing': 'Pending Dispatch',
      Dispatched: 'Picked Up',
      'In Transit': 'In Transit',
      'Out for Delivery': 'Out for Delivery',
      'Delivered at Dock': 'Delivered',
      Delayed: 'Exception',
    };
    const nextShipmentStatus = shipmentStatusMap[params.vendorDeliveryStatus];

    setShipments((prev) => {
      const idx = prev.findIndex(
        (s) => s.referenceId === targetPO.id || s.referenceNumber === targetPO.poNumber
      );

      const newMilestone = {
        step: `Vendor Portal Update: ${params.vendorDeliveryStatus}`,
        timestamp: nowIso,
        location: targetPO.supplierName,
        completed: true,
        notes: [
          cleanTracking ? `Tracking ${cleanTracking}` : '',
          cleanNotes || '',
        ]
          .filter(Boolean)
          .join(' · ') || undefined,
      };

      if (idx >= 0) {
        return prev.map((shp, i) =>
          i !== idx
            ? shp
            : {
                ...shp,
                carrier: cleanCarrier,
                trackingNumber: cleanTracking || shp.trackingNumber,
                eta: cleanEta ? `${cleanEta}T14:00:00Z` : shp.eta,
                status: nextShipmentStatus,
                milestones: [...shp.milestones, newMilestone],
              }
        );
      }

      const branchDest =
        INITIAL_BRANCHES.find((b) => b.id === targetPO.branchId)?.name || 'Apex Receiving Dock';
      const createdShipment: ShipmentTracking = {
        id: 'shp-' + Date.now(),
        trackingNumber: cleanTracking || `TRK-${targetPO.poNumber}`,
        carrier: cleanCarrier,
        type: 'Purchase Order Inbound',
        referenceId: targetPO.id,
        referenceNumber: targetPO.poNumber,
        origin: targetPO.supplierName,
        destination: branchDest,
        status: nextShipmentStatus,
        eta: cleanEta ? `${cleanEta}T14:00:00Z` : new Date(Date.now() + 3 * 86400000).toISOString(),
        shippingCost: 0,
        itemCount: targetPO.items.reduce((sum, item) => sum + item.quantity, 0),
        milestones: [newMilestone],
      };
      return [createdShipment, ...prev];
    });

    addNotification(
      'Vendor Delivery Updated',
      `${targetPO.poNumber} marked "${params.vendorDeliveryStatus}" by ${targetPO.supplierName}.`,
      params.vendorDeliveryStatus === 'Delayed' ? 'warning' : 'success'
    );
    return true;
  };

  // Stock Transfer Orders Management
  const createTransferOrder = (orderData: Omit<StockTransferOrder, 'id' | 'transferNumber' | 'status' | 'createdAt'>): StockTransferOrder => {
    const newOrder: StockTransferOrder = {
      ...orderData,
      id: 'trf-' + Date.now(),
      transferNumber: `TRF-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
    };
    setTransferOrders((prev) => [newOrder, ...prev]);
    addNotification('Transfer Order Created', `${newOrder.transferNumber} submitted for manager dispatch.`, 'info');
    return newOrder;
  };

  const dispatchTransferOrder = (orderId: string, carrier = 'Apex Express Fleet', trackingNumber = `APX-TRF-${Math.floor(10000 + Math.random() * 90000)}`) => {
    const order = transferOrders.find((t) => t.id === orderId);
    if (!order) return;

    // Verify stock availability at source branch
    let hasStock = true;
    for (const item of order.items) {
      const product = products.find((p) => p.sku === item.sku);
      const curStock = product?.stockByBranch[order.fromBranchId] || 0;
      if (curStock < item.quantity) {
        hasStock = false;
        addNotification('Transfer Error', `Insufficient source stock for ${item.name} (${curStock} available, ${item.quantity} requested).`, 'error');
        return;
      }
    }

    if (!hasStock) return;

    // Deduct stock from source branch
    lastStockTriggerRef.current = `Transfer Dispatch (${order.transferNumber})`;
    setProducts((prev) =>
      prev.map((p) => {
        const item = order.items.find((i) => i.sku === p.sku);
        if (!item) return p;
        const curStock = p.stockByBranch[order.fromBranchId] || 0;
        return {
          ...p,
          stockByBranch: {
            ...p.stockByBranch,
            [order.fromBranchId]: Math.max(0, curStock - item.quantity),
          },
        };
      })
    );

    // Update transfer order status
    setTransferOrders((prev) =>
      prev.map((t) =>
        t.id === orderId
          ? {
              ...t,
              status: 'in_transit',
              approvedBy: currentCashier.name,
              carrier,
              trackingNumber,
              dispatchedAt: new Date().toISOString(),
              estimatedArrival: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
            }
          : t
      )
    );

    // Register active shipment
    const fromBranchName = INITIAL_BRANCHES.find((b) => b.id === order.fromBranchId)?.name || order.fromBranchId;
    const toBranchName = INITIAL_BRANCHES.find((b) => b.id === order.toBranchId)?.name || order.toBranchId;

    const newShipment: ShipmentTracking = {
      id: 'shp-' + Date.now(),
      trackingNumber,
      carrier,
      type: 'Inter-Branch Transfer',
      referenceId: order.id,
      referenceNumber: order.transferNumber,
      origin: fromBranchName,
      destination: toBranchName,
      status: 'In Transit',
      eta: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
      shippingCost: 25.00,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      milestones: [
        { step: 'Order Pack & Staging Complete', timestamp: new Date().toISOString(), location: fromBranchName, completed: true },
        { step: 'Dispatched with Fleet Carrier', timestamp: new Date().toISOString(), location: `${fromBranchName} Dock`, completed: true },
        { step: 'In Transit across Metro Grid', timestamp: '', location: 'Metro Route', completed: false },
        { step: 'Delivery & Receiving Confirmation', timestamp: '', location: toBranchName, completed: false },
      ],
    };
    setShipments((prev) => [newShipment, ...prev]);

    addNotification('Transfer Dispatched', `${order.transferNumber} is now IN TRANSIT to destination branch via ${carrier}.`, 'success');
  };

  const receiveTransferOrder = (orderId: string) => {
    const order = transferOrders.find((t) => t.id === orderId);
    if (!order) return;

    // Add stock to destination branch
    lastStockTriggerRef.current = `Transfer Receipt (${order.transferNumber})`;
    setProducts((prev) =>
      prev.map((p) => {
        const item = order.items.find((i) => i.sku === p.sku);
        if (!item) return p;
        const curStock = p.stockByBranch[order.toBranchId] || 0;
        return {
          ...p,
          stockByBranch: {
            ...p.stockByBranch,
            [order.toBranchId]: curStock + item.quantity,
          },
        };
      })
    );

    // Update order status
    setTransferOrders((prev) =>
      prev.map((t) =>
        t.id === orderId
          ? {
              ...t,
              status: 'received',
              receivedAt: new Date().toISOString(),
            }
          : t
      )
    );

    // Update shipment tracking
    setShipments((prev) =>
      prev.map((s) => {
        if (s.referenceId !== orderId) return s;
        return {
          ...s,
          status: 'Delivered',
          milestones: s.milestones.map((m) => ({ ...m, completed: true, timestamp: m.timestamp || new Date().toISOString() })),
        };
      })
    );

    addNotification('Transfer Received', `${order.transferNumber} items successfully received and stocked at destination.`, 'success');
  };

  const cancelTransferOrder = (orderId: string) => {
    const order = transferOrders.find((t) => t.id === orderId);
    if (!order) return;

    // If already in_transit, restore stock to source
    if (order.status === 'in_transit') {
      lastStockTriggerRef.current = `Transfer Cancelled (${order.transferNumber})`;
      setProducts((prev) =>
        prev.map((p) => {
          const item = order.items.find((i) => i.sku === p.sku);
          if (!item) return p;
          const curStock = p.stockByBranch[order.fromBranchId] || 0;
          return {
            ...p,
            stockByBranch: {
              ...p.stockByBranch,
              [order.fromBranchId]: curStock + item.quantity,
            },
          };
        })
      );
    }

    setTransferOrders((prev) =>
      prev.map((t) => (t.id === orderId ? { ...t, status: 'cancelled' } : t))
    );
    addNotification('Transfer Cancelled', `${order.transferNumber} has been cancelled.`, 'warning');
  };

  // Purchase Requisitions
  const createPurchaseRequisition = (reqData: Omit<PurchaseRequisition, 'id' | 'prNumber' | 'status' | 'createdAt'>): PurchaseRequisition => {
    const newReq: PurchaseRequisition = {
      ...reqData,
      id: 'pr-' + Date.now(),
      prNumber: `PR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
    };
    setPurchaseRequisitions((prev) => [newReq, ...prev]);
    addNotification('Requisition Submitted', `${newReq.prNumber} submitted for manager review ($${newReq.totalEstimatedCost.toFixed(2)}).`, 'info');
    return newReq;
  };

  const approvePurchaseRequisition = (reqId: string) => {
    setPurchaseRequisitions((prev) =>
      prev.map((pr) => (pr.id === reqId ? { ...pr, status: 'approved', approvedBy: currentCashier.name } : pr))
    );
    addNotification('Requisition Approved', `Requisition approved and ready for PO generation.`, 'success');
  };

  const convertRequisitionToPO = (reqId: string, preferredSupplierId?: string): PurchaseOrder | null => {
    const req = purchaseRequisitions.find((r) => r.id === reqId);
    if (!req) return null;

    const supplierId = preferredSupplierId || req.items[0]?.preferredSupplierId || suppliers[0].id;
    const supplier = suppliers.find((s) => s.id === supplierId) || suppliers[0];

    const poItems = req.items.map((item) => ({
      sku: item.sku,
      name: item.name,
      quantity: item.requestedQty || item.suggestedQty,
      unitCost: item.unitCost,
      total: (item.requestedQty || item.suggestedQty) * item.unitCost,
    }));

    const totalAmount = poItems.reduce((sum, item) => sum + item.total, 0);

    const newPO = createPurchaseOrder({
      supplierId: supplier.id,
      supplierName: supplier.name,
      branchId: req.branchId,
      items: poItems,
      totalAmount,
      notes: `Generated from Approved Requisition ${req.prNumber}. ${req.notes || ''}`,
    });

    // Mark requisition as converted
    setPurchaseRequisitions((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: 'converted_to_po' } : r))
    );

    addNotification('Converted to PO', `${req.prNumber} converted into ${newPO.poNumber} for ${supplier.name}.`, 'success');
    return newPO;
  };

  const autoGenerateRequisitionsFromMinMax = (): PurchaseRequisition | null => {
    const lowStockItems: {
      sku: string;
      name: string;
      currentStock: number;
      minLevel: number;
      maxLevel: number;
      suggestedQty: number;
      requestedQty: number;
      unitCost: number;
      estimatedTotal: number;
      preferredSupplierId?: string;
      preferredSupplierName?: string;
    }[] = [];

    products.forEach((p) => {
      const currentTotalStock = Object.values(p.stockByBranch).reduce<number>((a, b) => a + Number(b), 0);
      const minLevel = p.minStockLevel || p.reorderLevel || 20;
      const maxLevel = p.maxStockLevel || Math.max(minLevel * 3, 100);

      // Check if stock is at or below minimum threshold
      if (currentTotalStock <= minLevel) {
        const orderQty = Math.max(0, maxLevel - currentTotalStock);
        const supplier = suppliers.find((s) => s.id === p.preferredSupplierId) || suppliers[0];
        lowStockItems.push({
          sku: p.sku,
          name: p.name,
          currentStock: currentTotalStock,
          minLevel,
          maxLevel,
          suggestedQty: orderQty,
          requestedQty: orderQty,
          unitCost: p.costPrice,
          estimatedTotal: orderQty * p.costPrice,
          preferredSupplierId: supplier.id,
          preferredSupplierName: supplier.name,
        });
      }
    });

    if (lowStockItems.length === 0) {
      addNotification('Inventory Optimal', 'All products currently meet or exceed minimum stock safety buffers.', 'info');
      return null;
    }

    const totalEst = lowStockItems.reduce((sum, item) => sum + item.estimatedTotal, 0);

    const newPR = createPurchaseRequisition({
      branchId: activeBranchId,
      items: lowStockItems,
      totalEstimatedCost: totalEst,
      priority: lowStockItems.some((i) => i.currentStock === 0) ? 'Critical' : 'High',
      createdBy: 'Auto-AI Min/Max Engine',
      notes: `Automated reorder replenishment triggered for ${lowStockItems.length} products breaching minimum safety stock levels.`,
    });

    addNotification('Auto-Requisition Created', `Generated ${newPR.prNumber} covering ${lowStockItems.length} items needing reorder ($${totalEst.toFixed(2)}).`, 'success');
    return newPR;
  };

  // Logistics & Shipments
  const createShipment = (shipmentData: Omit<ShipmentTracking, 'id'>): ShipmentTracking => {
    const newShipment: ShipmentTracking = {
      ...shipmentData,
      id: 'shp-' + Date.now(),
    };
    setShipments((prev) => [newShipment, ...prev]);
    addNotification('Shipment Tracked', `Tracking registered: ${newShipment.trackingNumber} via ${newShipment.carrier}.`, 'info');
    return newShipment;
  };

  const updateShipmentStatus = (shipmentId: string, status: ShipmentTracking['status']) => {
    setShipments((prev) =>
      prev.map((s) => (s.id === shipmentId ? { ...s, status } : s))
    );
    addNotification('Shipment Status Updated', `Shipment marked as ${status}.`, 'info');
  };

  // Inventory Adjustments / Shrinkage Audit Log
  const recordStockAdjustment = (adjustmentData: Omit<InventoryAdjustment, 'id' | 'adjustmentNumber' | 'timestamp'>): InventoryAdjustment => {
    const newAdj: InventoryAdjustment = {
      ...adjustmentData,
      id: 'adj-' + Date.now(),
      adjustmentNumber: `ADJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
    };

    // Update physical product inventory in target branch
    lastStockTriggerRef.current = `Adjustment (${adjustmentData.reason})`;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== adjustmentData.productId && p.sku !== adjustmentData.sku) return p;
        return {
          ...p,
          stockByBranch: {
            ...p.stockByBranch,
            [adjustmentData.branchId]: Math.max(0, adjustmentData.newQty),
          },
        };
      })
    );

    // Record Accounting adjustment entry for shrink/overage
    if (Math.abs(adjustmentData.totalValueVariance) > 0) {
      const isLoss = adjustmentData.totalValueVariance < 0;
      const ledgerEntry: LedgerEntry = {
        id: 'led-' + Date.now() + '-adj',
        date: new Date().toISOString().slice(0, 10),
        account: isLoss ? 'Inventory Shrinkage & Loss' : 'Inventory Overage / Gain',
        type: isLoss ? 'debit' : 'credit',
        amount: Math.abs(adjustmentData.totalValueVariance),
        reference: newAdj.adjustmentNumber,
        description: `Stock adjustment: ${adjustmentData.sku} (${adjustmentData.reason})`,
        branchId: adjustmentData.branchId,
      };
      setLedgers((prev) => [ledgerEntry, ...prev]);
    }

    setInventoryAdjustments((prev) => [newAdj, ...prev]);
    addNotification('Stock Adjustment Logged', `${newAdj.adjustmentNumber} recorded: ${adjustmentData.deltaQty > 0 ? '+' : ''}${adjustmentData.deltaQty} units (${adjustmentData.reason}).`, 'info');
    return newAdj;
  };

  // Expenses
  const addExpense = (expenseData: Omit<ExpenseRecord, 'id'>) => {
    const newExp: ExpenseRecord = {
      ...expenseData,
      id: 'exp-' + Date.now(),
    };
    setExpenses((prev) => [newExp, ...prev]);

    const ledger: LedgerEntry = {
      id: 'led-' + Date.now() + '-exp',
      date: expenseData.date,
      account: 'Operating Expenses',
      type: 'debit',
      amount: expenseData.amount,
      reference: newExp.id,
      description: `${expenseData.category}: ${expenseData.vendor}`,
      branchId: expenseData.branchId,
    };
    setLedgers((prev) => [ledger, ...prev]);
    addNotification('Expense Logged', `$${expenseData.amount.toFixed(2)} recorded for ${expenseData.category}.`, 'info');
  };

  // HR
  const toggleEmployeeClockIn = (employeeId: string) => {
    const target = employees.find((e) => e.id === employeeId);
    if (!target) return;

    const wasClockedIn = target.status === 'clocked_in';
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setEmployees((prev) =>
      prev.map((e) => {
        if (e.id !== employeeId) return e;
        return {
          ...e,
          status: wasClockedIn ? 'clocked_out' : 'clocked_in',
          lastClockIn: !wasClockedIn ? now.toISOString() : e.lastClockIn,
        };
      })
    );

    setShiftAttendance((prev) => {
      const existingIdx = prev.findIndex((r) => r.employeeId === employeeId && r.date === todayStr);
      if (wasClockedIn) {
        if (existingIdx > -1) {
          const copy = [...prev];
          const rec = copy[existingIdx];
          const startIso = target.lastClockIn ? new Date(target.lastClockIn).getTime() : now.getTime() - 4 * 3600000;
          const elapsedHrs = Math.max(0.5, Number(((now.getTime() - startIso) / 3600000).toFixed(2)));
          copy[existingIdx] = {
            ...rec,
            clockOutTime: formattedTime,
            workedHours: Math.max(rec.workedHours, elapsedHrs),
            status: rec.lateMinutes > 0 ? 'late' : 'on_time',
          };
          return copy;
        }
        return prev;
      } else {
        if (existingIdx > -1) {
          const copy = [...prev];
          copy[existingIdx] = {
            ...copy[existingIdx],
            clockInTime: copy[existingIdx].clockInTime || formattedTime,
            status: 'in_progress',
          };
          return copy;
        }
        const newShift: ShiftAttendanceRecord = {
          id: `att-${Date.now()}`,
          employeeId: target.id,
          employeeName: target.name,
          branchId: target.branchId,
          date: todayStr,
          shiftWindow: '08:00 - 16:00',
          scheduledHours: 8,
          workedHours: 0.5,
          clockInTime: formattedTime,
          status: 'in_progress',
          lateMinutes: 0,
        };
        return [newShift, ...prev];
      }
    });
  };

  const updateEmployee = (id: string, updates: Partial<Employee>) => {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
    addNotification('HR Record Updated', 'Employee record updated.', 'info');
  };

  const logShiftAttendance = (record: Omit<ShiftAttendanceRecord, 'id'>) => {
    const newRec: ShiftAttendanceRecord = {
      ...record,
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setShiftAttendance((prev) => [newRec, ...prev]);
    addNotification(
      'Attendance Logged',
      `Recorded ${newRec.status.replace('_', ' ')} shift for ${newRec.employeeName} (${newRec.date}).`,
      'success'
    );
  };

  // Advanced AI Demand & Min/Max Inventory Forecasting Engine
  const forecastData: ForecastItem[] = useMemo(() => {
    return products.map((p) => {
      const currentStock = Object.values(p.stockByBranch).reduce<number>((a, b) => a + Number(b), 0);

      // Category-based velocity profiling
      let dailyRunRate = 2.4;
      let growthFactor = 1.12;
      if (p.category === 'Groceries' || p.category === 'Bakery') {
        dailyRunRate = 8.5;
        growthFactor = 1.08;
      } else if (p.category === 'Beverages') {
        dailyRunRate = 6.2;
        growthFactor = 1.15;
      } else if (p.category === 'Pharma & Health') {
        dailyRunRate = 4.8;
        growthFactor = 1.05;
      } else if (p.category === 'Electronics') {
        dailyRunRate = 1.2;
        growthFactor = 1.25;
      } else if (p.category === 'Personal Care') {
        dailyRunRate = 3.2;
        growthFactor = 1.10;
      }

      const leadTimeDays = p.leadTimeDays || 4;
      const safetyStockDays = p.safetyStockDays || 3;
      const safetyStock = Math.ceil(dailyRunRate * safetyStockDays);

      const minStockLevel = p.minStockLevel || Math.ceil(dailyRunRate * leadTimeDays + safetyStock);
      const maxStockLevel = p.maxStockLevel || Math.ceil(minStockLevel + dailyRunRate * 14);

      // Compute in-transit quantities from active POs and inter-branch transfers
      const inTransitFromPOs = purchaseOrders
        .filter((po) => po.status === 'approved' || po.status === 'in_transit')
        .flatMap((po) => po.items)
        .filter((i) => i.sku === p.sku)
        .reduce((sum, i) => sum + i.quantity, 0);

      const inTransitFromTransfers = transferOrders
        .filter((t) => t.status === 'in_transit')
        .flatMap((t) => t.items)
        .filter((i) => i.sku === p.sku)
        .reduce((sum, i) => sum + i.quantity, 0);

      const inTransitStock = inTransitFromPOs + inTransitFromTransfers;

      const projected30DayDemand = Math.round(dailyRunRate * 30 * growthFactor);
      const daysOfSupply = currentStock / (dailyRunRate || 1);

      // Reorder Urgency Classification
      let reorderUrgency: ForecastItem['reorderUrgency'] = 'Optimal';
      let stockoutRisk: ForecastItem['stockoutRisk'] = 'Safe';

      if (currentStock <= minStockLevel * 0.5) {
        reorderUrgency = 'Critical';
        stockoutRisk = 'Critical';
      } else if (currentStock <= minStockLevel) {
        reorderUrgency = 'Upcoming';
        stockoutRisk = 'Moderate';
      } else if (currentStock >= maxStockLevel * 1.2) {
        reorderUrgency = 'Overstocked';
        stockoutRisk = 'Safe';
      }

      const recommendedReorderQty =
        currentStock + inTransitStock <= minStockLevel
          ? Math.max(0, maxStockLevel - (currentStock + inTransitStock))
          : 0;

      return {
        sku: p.sku,
        name: p.name,
        category: p.category,
        currentStock,
        dailyRunRate: Number(dailyRunRate.toFixed(1)),
        projected30DayDemand,
        recommendedReorderQty,
        stockoutRisk,
        confidenceScore: 94 + (p.sku.length % 5),
        growthFactor: Number((growthFactor - 1).toFixed(2)),
        minStockLevel,
        maxStockLevel,
        leadTimeDays,
        safetyStock,
        inTransitStock,
        reorderUrgency,
      };
    });
  }, [products, purchaseOrders, transferOrders]);

  // Persist RetailMan Extended Modules
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PAYMENT_ACCOUNTS, JSON.stringify(paymentAccounts));
  }, [paymentAccounts]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACCOUNT_TRANSACTIONS, JSON.stringify(accountTransactions));
  }, [accountTransactions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  }, [bookings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PAYMENT_DUES, JSON.stringify(paymentDues));
  }, [paymentDues]);

  const addPaymentAccount = (accData: Omit<PaymentAccount, 'id'>) => {
    const newAcc: PaymentAccount = { ...accData, id: `acc-${Date.now()}` };
    setPaymentAccounts((prev) => [...prev, newAcc]);
    if (accData.openingBalance > 0) {
      setAccountTransactions((prev) => [
        {
          id: `atx-${Date.now()}`,
          accountId: newAcc.id,
          accountName: newAcc.name,
          date: new Date().toISOString().slice(0, 10),
          type: 'credit',
          amount: accData.openingBalance,
          subType: 'Opening Balance',
          reference: newAcc.accountNumber,
          description: `Opening balance for ${newAcc.name}`,
        },
        ...prev,
      ]);
    }
    addNotification('Payment Account Created', `${newAcc.name} (${newAcc.accountNumber}) added.`, 'success');
  };

  const transferAccountFunds = (fromId: string, toId: string, amount: number, note?: string): boolean => {
    if (fromId === toId || amount <= 0) return false;
    const fromAcc = paymentAccounts.find((a) => a.id === fromId);
    const toAcc = paymentAccounts.find((a) => a.id === toId);
    if (!fromAcc || !toAcc || fromAcc.balance < amount) {
      addNotification('Transfer Failed', 'Insufficient account balance or invalid accounts.', 'error');
      return false;
    }
    const ref = `TRF-${Date.now().toString().slice(-6)}`;
    const today = new Date().toISOString().slice(0, 10);
    setPaymentAccounts((prev) =>
      prev.map((a) => {
        if (a.id === fromId) return { ...a, balance: Number((a.balance - amount).toFixed(2)) };
        if (a.id === toId) return { ...a, balance: Number((a.balance + amount).toFixed(2)) };
        return a;
      })
    );
    setAccountTransactions((prev) => [
      {
        id: `atx-in-${Date.now()}`,
        accountId: toId,
        accountName: toAcc.name,
        date: today,
        type: 'credit',
        amount,
        subType: 'Fund Transfer',
        reference: ref,
        description: note || `Transfer from ${fromAcc.name}`,
      },
      {
        id: `atx-out-${Date.now()}`,
        accountId: fromId,
        accountName: fromAcc.name,
        date: today,
        type: 'debit',
        amount,
        subType: 'Fund Transfer',
        reference: ref,
        description: note || `Transfer to ${toAcc.name}`,
      },
      ...prev,
    ]);
    addNotification('Funds Transferred', `$${amount.toFixed(2)} moved from ${fromAcc.name} to ${toAcc.name}.`, 'success');
    return true;
  };

  const addBooking = (bookingData: Omit<BookingRecord, 'id' | 'bookingNumber'>): BookingRecord => {
    const newBooking: BookingRecord = {
      ...bookingData,
      id: `bk-${Date.now()}`,
      bookingNumber: `BK-2026-${Math.floor(200 + Math.random() * 799)}`,
    };
    setBookings((prev) => [newBooking, ...prev]);
    addNotification('Booking Scheduled', `${newBooking.bookingNumber} for ${newBooking.customerName}.`, 'success');
    return newBooking;
  };

  const updateBookingStatus = (bookingId: string, status: BookingRecord['status']) => {
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
    addNotification('Booking Updated', `Booking status set to ${status}.`, 'info');
  };

  const settlePaymentDue = (dueId: string, amount: number, accountId = 'acc-2') => {
    const due = paymentDues.find((d) => d.id === dueId);
    if (!due || amount <= 0) return;
    const remaining = Math.max(0, due.amount - due.paidAmount);
    const applied = Math.min(amount, remaining);
    const isCleared = due.paidAmount + applied >= due.amount - 0.01;
    setPaymentDues((prev) =>
      prev.map((d) =>
        d.id === dueId
          ? {
              ...d,
              paidAmount: Number((d.paidAmount + applied).toFixed(2)),
              status: isCleared ? 'Cleared' : d.status,
            }
          : d
      )
    );
    const isIncoming = due.type === 'sales_due' || due.type === 'sales_pdc';
    const targetAcc = paymentAccounts.find((a) => a.id === accountId) || paymentAccounts[0];
    if (targetAcc) {
      setPaymentAccounts((prev) =>
        prev.map((a) =>
          a.id === targetAcc.id
            ? { ...a, balance: Number((a.balance + (isIncoming ? applied : -applied)).toFixed(2)) }
            : a
        )
      );
      setAccountTransactions((prev) => [
        {
          id: `atx-due-${Date.now()}`,
          accountId: targetAcc.id,
          accountName: targetAcc.name,
          date: new Date().toISOString().slice(0, 10),
          type: isIncoming ? 'credit' : 'debit',
          amount: applied,
          subType: isIncoming ? 'Recovery' : 'Purchase Payment',
          reference: due.referenceNo,
          description: `${isIncoming ? 'Received from' : 'Paid to'} ${due.partyName}`,
        },
        ...prev,
      ]);
    }
    addNotification(
      isIncoming ? 'Payment Recovered' : 'Supplier Payment Recorded',
      `$${applied.toFixed(2)} applied to ${due.referenceNo} (${due.partyName}).`,
      'success'
    );
  };

  // Sync Dark Mode class on <html> & persist all extended RetailMan modules
  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(businessSettings.darkMode));
    localStorage.setItem(STORAGE_KEYS.BUSINESS_SETTINGS, JSON.stringify(businessSettings));
  }, [businessSettings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SALES_DOCUMENTS, JSON.stringify(salesDocuments));
  }, [salesDocuments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DISCOUNT_RULES, JSON.stringify(discountRules));
  }, [discountRules]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TAX_RATES, JSON.stringify(taxRates));
  }, [taxRates]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ROLE_PERMISSIONS, JSON.stringify(rolePermissions));
  }, [rolePermissions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOMS, JSON.stringify(boms));
  }, [boms]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTION_RUNS, JSON.stringify(productionRuns));
  }, [productionRuns]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REPAIR_TICKETS, JSON.stringify(repairTickets));
  }, [repairTickets]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RENTAL_ORDERS, JSON.stringify(rentalOrders));
  }, [rentalOrders]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRINTER_LIST, JSON.stringify(discoveredPrinters));
  }, [discoveredPrinters]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REGISTER_PRINTER_MAPPINGS, JSON.stringify(registerPrinterMappings));
  }, [registerPrinterMappings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_REGISTER, activeRegisterId);
  }, [activeRegisterId]);

  const createSalesDocument = (docData: Omit<SalesDocument, 'id' | 'docNumber'>): SalesDocument => {
    const prefix =
      docData.docType === 'Quotation'
        ? 'QT-2026-'
        : docData.docType === 'Draft'
        ? 'DRF-2026-'
        : businessSettings.invoicePrefix || 'INV-2026-';
    const newDoc: SalesDocument = {
      ...docData,
      id: `sdoc-${Date.now()}`,
      docNumber: `${prefix}${Math.floor(100 + Math.random() * 899)}`,
    };
    setSalesDocuments((prev) => [newDoc, ...prev]);
    addNotification(`${docData.docType} Created`, `${newDoc.docNumber} for ${newDoc.customerName}.`, 'success');
    return newDoc;
  };

  const convertDraftToSale = (docId: string) => {
    const doc = salesDocuments.find((d) => d.id === docId);
    if (!doc || doc.docType === 'Final Invoice') return;

    const newInvoiceNumber = `${businessSettings.invoicePrefix || 'INV-'}${Math.floor(1000 + Math.random() * 8999)}`;
    setSalesDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, docType: 'Final Invoice', docNumber: newInvoiceNumber, paymentStatus: 'Paid' }
          : d
      )
    );

    // Deduct stock from active branch
    lastStockTriggerRef.current = `Invoice Finalized (${newInvoiceNumber})`;
    setProducts((prev) =>
      prev.map((p) => {
        const match = doc.items.find((it) => it.sku === p.sku);
        if (!match) return p;
        const curr = p.stockByBranch[doc.branchId] || 0;
        return {
          ...p,
          stockByBranch: { ...p.stockByBranch, [doc.branchId]: Math.max(0, curr - match.quantity) },
        };
      })
    );

    // Record completed transaction in central ledger
    const convertedTx: Transaction = {
      id: `tx-conv-${Date.now()}`,
      receiptNumber: newInvoiceNumber,
      branchId: doc.branchId,
      cashierId: currentCashier.id,
      cashierName: currentCashier.name,
      customerId: doc.customerId,
      customerName: doc.customerName,
      items: doc.items.map((it) => ({
        sku: it.sku,
        name: it.name,
        quantity: it.quantity,
        price: it.unitPrice,
        taxRate: it.taxRate,
        discountPercent: 0,
        total: it.total,
      })),
      subtotal: doc.subtotal,
      taxAmount: doc.taxAmount,
      discountAmount: doc.discountAmount,
      total: doc.total,
      payments: [{ method: 'card', amount: doc.total, reference: doc.docNumber }],
      timestamp: new Date().toISOString(),
      status: 'completed',
      loyaltyPointsEarned: Math.floor(doc.total),
      notes: `Converted from ${doc.docType} ${doc.docNumber}`,
    };
    setTransactions((prev) => [convertedTx, ...prev]);
    addNotification('Converted to Final Invoice', `${doc.docNumber} finalized as ${newInvoiceNumber}.`, 'success');
  };

  const addDiscountRule = (rule: Omit<DiscountRule, 'id'>) => {
    const newRule: DiscountRule = { ...rule, id: `disc-${Date.now()}` };
    setDiscountRules((prev) => [newRule, ...prev]);
    addNotification('Promotion Created', `${newRule.code} (${newRule.discountPercent}% off) activated.`, 'success');
  };

  const toggleDiscountRule = (id: string) => {
    setDiscountRules((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
  };

  const addTaxRate = (tax: Omit<TaxRateConfig, 'id'>) => {
    setTaxRates((prev) => [...prev, { ...tax, id: `tax-${Date.now()}` }]);
    addNotification('Tax Rate Added', `${tax.name} (${tax.ratePercent}%) configured.`, 'success');
  };

  const deleteTaxRate = (id: string) => {
    setTaxRates((prev) => prev.filter((t) => t.id !== id));
  };

  const updateBusinessSettings = (updates: Partial<BusinessSettings>) => {
    setBusinessSettings((prev) => ({ ...prev, ...updates }));
    addNotification('Settings Saved', 'Business configuration and display preferences updated.', 'success');
  };

  const toggleRolePermission = (
    role: UserRole,
    moduleKey: ModuleKey,
    perm: 'view' | 'create' | 'edit' | 'delete'
  ) => {
    setRolePermissions((prev) =>
      prev.map((rp) => {
        if (rp.role !== role) return rp;
        return {
          ...rp,
          permissions: {
            ...rp.permissions,
            [moduleKey]: {
              ...rp.permissions[moduleKey],
              [perm]: !rp.permissions[moduleKey][perm],
            },
          },
        };
      })
    );
  };

  const addBom = (bom: Omit<BillOfMaterials, 'id'>) => {
    setBoms((prev) => [{ ...bom, id: `bom-${Date.now()}` }, ...prev]);
    addNotification('BOM Recipe Added', `${bom.bomCode} — ${bom.finishedName}`, 'success');
  };

  const runProductionBatch = (bomId: string, quantity: number): boolean => {
    const bom = boms.find((b) => b.id === bomId);
    if (!bom || quantity <= 0) return false;

    // Consume ingredient stock and add finished SKU stock in activeBranchId
    lastStockTriggerRef.current = `Manufacturing Batch (${bom.bomCode})`;
    setProducts((prev) =>
      prev.map((p) => {
        let updatedQty = p.stockByBranch[activeBranchId] || 0;
        const ing = bom.ingredients.find((i) => i.sku === p.sku);
        if (ing) {
          updatedQty = Math.max(0, updatedQty - ing.qtyPerUnit * quantity);
        }
        if (p.sku === bom.finishedSku) {
          updatedQty += quantity;
        }
        return {
          ...p,
          stockByBranch: { ...p.stockByBranch, [activeBranchId]: updatedQty },
        };
      })
    );

    const materialCost = bom.ingredients.reduce((s, i) => s + i.qtyPerUnit * i.unitCost, 0) * quantity;
    const totalCost = Number((materialCost + bom.laborCostPerUnit * quantity).toFixed(2));
    const run: ProductionRun = {
      id: `prun-${Date.now()}`,
      runNumber: `PRD-2026-${Math.floor(100 + Math.random() * 899)}`,
      bomId: bom.id,
      finishedName: bom.finishedName,
      branchId: activeBranchId,
      quantityProduced: quantity,
      totalCost,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'Completed',
    };
    setProductionRuns((prev) => [run, ...prev]);
    setBoms((prev) => prev.map((b) => (b.id === bomId ? { ...b, lastRunAt: run.timestamp } : b)));
    addNotification('Production Batch Completed', `Produced ${quantity} units (${run.runNumber}).`, 'success');
    return true;
  };

  const addRepairTicket = (ticketData: Omit<RepairTicket, 'id' | 'ticketNumber' | 'createdAt'>) => {
    const newTicket: RepairTicket = {
      ...ticketData,
      id: `rep-${Date.now()}`,
      ticketNumber: `JOB-2026-${Math.floor(410 + Math.random() * 589)}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    if (newTicket.partsUsed.length > 0) {
      lastStockTriggerRef.current = `Repair Parts (${newTicket.ticketNumber})`;
      setProducts((prev) =>
        prev.map((p) => {
          const part = newTicket.partsUsed.find((u) => u.sku === p.sku);
          if (!part) return p;
          const curr = p.stockByBranch[newTicket.branchId] || 0;
          return {
            ...p,
            stockByBranch: { ...p.stockByBranch, [newTicket.branchId]: Math.max(0, curr - part.quantity) },
          };
        })
      );
    }
    setRepairTickets((prev) => [newTicket, ...prev]);
    addNotification('Repair Job Logged', `${newTicket.ticketNumber} assigned to ${newTicket.technician}.`, 'success');
  };

  const updateRepairStatus = (ticketId: string, status: RepairTicket['status']) => {
    setRepairTickets((prev) => prev.map((r) => (r.id === ticketId ? { ...r, status } : r)));
    addNotification('Repair Status Updated', `Job moved to ${status}.`, 'info');
  };

  const addRentalOrder = (rentalData: Omit<RentalOrder, 'id' | 'rentalNumber'>) => {
    const newRental: RentalOrder = {
      ...rentalData,
      id: `rent-${Date.now()}`,
      rentalNumber: `RNT-2026-${Math.floor(210 + Math.random() * 789)}`,
    };
    setRentalOrders((prev) => [newRental, ...prev]);
    addNotification('Rental Created', `${newRental.rentalNumber} — ${newRental.assetName}.`, 'success');
  };

  const returnRentalOrder = (rentalId: string) => {
    setRentalOrders((prev) =>
      prev.map((r) => (r.id === rentalId ? { ...r, status: 'Returned' } : r))
    );
    addNotification('Rental Returned', 'Asset marked returned and deposit released.', 'success');
  };

  const scanLocalPrinters = async (): Promise<HardwarePrinter[]> => {
    setIsScanningPrinters(true);
    try {
      const [browserPrinters, serverRes] = await Promise.all([
        scanBrowserHardwarePrinters(),
        fetch('/api/system/printers')
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const osPrinters: HardwarePrinter[] = Array.isArray(serverRes?.printers)
        ? (serverRes.printers as HardwarePrinter[])
        : [];

      const customPrinters = discoveredPrinters.filter((p) => p.connectionType === 'Custom Port');
      const mergedMap = new Map<string, HardwarePrinter>();
      [SYSTEM_SPOOLER_PRINTER, ...osPrinters, ...browserPrinters, ...customPrinters].forEach((p) => {
        mergedMap.set(p.id, p);
      });

      const merged = Array.from(mergedMap.values());
      setDiscoveredPrinters(merged);

      const hwCount = osPrinters.length + browserPrinters.length;
      const note =
        hwCount > 0
          ? `Found ${osPrinters.length} OS spooler queue(s) and ${browserPrinters.length} USB/Serial printer(s).`
          : serverRes?.message ||
            'No physical USB/COM or OS print queues detected on this host. Windows Print Spooler remains available.';
      setLastPrinterScanNote(note);

      addNotification(
        'Printer Scan Complete',
        hwCount > 0
          ? `Detected ${hwCount} local hardware printer(s).`
          : 'Scan finished: 0 external hardware queues detected on host; Windows Print Spooler ready.',
        hwCount > 0 ? 'success' : 'info'
      );
      return merged;
    } finally {
      setIsScanningPrinters(false);
    }
  };

  const addCustomHardwarePrinter = (printerData: Omit<HardwarePrinter, 'id'>): HardwarePrinter => {
    const newPrinter: HardwarePrinter = {
      ...printerData,
      id: `custom-prt-${Date.now()}`,
    };
    setDiscoveredPrinters((prev) => [...prev, newPrinter]);
    addNotification('Printer Registered', `${newPrinter.name} (${newPrinter.portOrQueue}) added.`, 'success');
    return newPrinter;
  };

  const saveRegisterPrinterMapping = (mappingData: Omit<PosRegisterPrinterMapping, 'updatedAt'>) => {
    const updated: PosRegisterPrinterMapping = {
      ...mappingData,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setRegisterPrinterMappings((prev) => {
      const exists = prev.some((m) => m.registerId === updated.registerId);
      if (exists) {
        return prev.map((m) => (m.registerId === updated.registerId ? updated : m));
      }
      return [...prev, updated];
    });
    addNotification(
      'Register Printer Mapped',
      `${updated.registerName} defaulted to ${updated.printerName}.`,
      'success'
    );
  };

  const deleteRegisterPrinterMapping = (registerId: string) => {
    setRegisterPrinterMappings((prev) => prev.filter((m) => m.registerId !== registerId));
    addNotification('Register Removed', `Removed POS register ${registerId}.`, 'info');
  };

  // Automated Low-Stock Notification Engine
  const evaluateLowStockNow = (triggerSource: string, emitNotifications: boolean): number => {
    const nowIso = new Date().toISOString();
    const newlyTriggered: LowStockAlert[] = [];
    const severityOrder: Record<LowStockSeverity, number> = { out_of_stock: 3, critical: 2, low: 1 };

    const nextMap = new Map<string, LowStockAlert>();
    lowStockAlerts.forEach((a) => nextMap.set(`${a.productId}::${a.branchId}`, a));

    products.forEach((p) => {
      const threshold = p.minStockLevel ?? p.reorderLevel ?? 10;
      INITIAL_BRANCHES.forEach((b) => {
        const key = `${p.id}::${b.id}`;
        const qty = p.stockByBranch[b.id] || 0;
        const branchShort = b.name.split(' - ')[0];
        const existing = nextMap.get(key);

        if (qty <= threshold) {
          const criticalCutoff = Math.floor(threshold * (lowStockSettings.criticalPercentOfMin / 100));
          const severity: LowStockSeverity =
            qty === 0 ? 'out_of_stock' : qty <= criticalCutoff ? 'critical' : 'low';

          const shouldCreateOrEscalate =
            !existing ||
            existing.status === 'resolved' ||
            severityOrder[severity] > severityOrder[existing.severity] ||
            qty < existing.currentStock;

          if (!existing || existing.status === 'resolved') {
            const created: LowStockAlert = {
              id: `lsa-${p.id}-${b.id}-${Date.now()}`,
              productId: p.id,
              sku: p.sku,
              productName: p.name,
              category: p.category,
              branchId: b.id,
              branchName: branchShort,
              currentStock: qty,
              threshold,
              severity,
              status: 'active',
              triggeredBy: triggerSource,
              triggeredAt: nowIso,
            };
            nextMap.set(key, created);
            newlyTriggered.push(created);
          } else if (shouldCreateOrEscalate) {
            const escalated: LowStockAlert = {
              ...existing,
              productName: p.name,
              currentStock: qty,
              threshold,
              severity,
              status: severityOrder[severity] > severityOrder[existing.severity] ? 'active' : existing.status,
              triggeredBy: triggerSource,
              triggeredAt: nowIso,
            };
            nextMap.set(key, escalated);
            if (severityOrder[severity] > severityOrder[existing.severity]) {
              newlyTriggered.push(escalated);
            }
          } else {
            nextMap.set(key, {
              ...existing,
              productName: p.name,
              currentStock: qty,
              threshold,
            });
          }
        } else if (existing && existing.status !== 'resolved') {
          nextMap.set(key, {
            ...existing,
            currentStock: qty,
            threshold,
            status: 'resolved',
            resolvedAt: nowIso,
          });
        }
      });
    });

    const sortedAlerts = Array.from(nextMap.values()).sort((a, b) => {
      const statusRank = { active: 0, acknowledged: 1, resolved: 2 };
      if (statusRank[a.status] !== statusRank[b.status]) {
        return statusRank[a.status] - statusRank[b.status];
      }
      return severityOrder[b.severity] - severityOrder[a.severity];
    });

    setLowStockAlerts(sortedAlerts);

    // Optional automated PR creation when an item newly drops to zero stock
    if (emitNotifications && lowStockSettings.autoMonitorEnabled && lowStockSettings.autoCreateRequisitionOnOutOfStock) {
      const zeroAlerts = newlyTriggered.filter((a) => a.severity === 'out_of_stock');
      const byBranch = new Map<string, LowStockAlert[]>();
      zeroAlerts.forEach((a) => {
        const hasOpenPR = purchaseRequisitions.some(
          (pr) =>
            pr.branchId === a.branchId &&
            (pr.status === 'pending_approval' || pr.status === 'approved') &&
            pr.items.some((item) => item.sku === a.sku)
        );
        if (!hasOpenPR) {
          const list = byBranch.get(a.branchId) || [];
          list.push(a);
          byBranch.set(a.branchId, list);
        }
      });

      byBranch.forEach((branchAlerts, bId) => {
        const items = branchAlerts
          .map((alert) => {
            const prod = products.find((p) => p.id === alert.productId);
            if (!prod) return null;
            const maxTarget = prod.maxStockLevel || Math.max(alert.threshold * 3, 60);
            const reorderQty = Math.max(10, maxTarget);
            const supplier = suppliers.find((s) => s.id === prod.preferredSupplierId) || suppliers[0];
            return {
              sku: prod.sku,
              name: prod.name,
              currentStock: 0,
              minLevel: alert.threshold,
              maxLevel: maxTarget,
              suggestedQty: reorderQty,
              requestedQty: reorderQty,
              unitCost: prod.costPrice,
              estimatedTotal: Number((reorderQty * prod.costPrice).toFixed(2)),
              preferredSupplierId: supplier.id,
              preferredSupplierName: supplier.name,
            };
          })
          .filter(Boolean) as PurchaseRequisition['items'];

        if (items.length > 0) {
          const totalEst = items.reduce((s, it) => s + it.estimatedTotal, 0);
          createPurchaseRequisition({
            branchId: bId,
            items,
            totalEstimatedCost: Number(totalEst.toFixed(2)),
            priority: 'Critical',
            createdBy: 'Automated Out-of-Stock Monitor',
            notes: `Auto-generated PR triggered by out-of-stock event (${triggerSource}).`,
          });
        }
      });
    }

    if (emitNotifications && newlyTriggered.length > 0 && lowStockSettings.autoMonitorEnabled) {
      const canNotify =
        triggerSource !== 'POS Checkout' || lowStockSettings.notifyOnPosDeduction;
      if (canNotify) {
        if (newlyTriggered.length === 1) {
          const item = newlyTriggered[0];
          const label =
            item.severity === 'out_of_stock'
              ? 'Out of Stock Alert'
              : item.severity === 'critical'
              ? 'Critical Low-Stock Alert'
              : 'Low-Stock Threshold Alert';
          addNotification(
            label,
            `${item.productName} (${item.sku}) at ${item.branchName}: ${item.currentStock} left (min ${item.threshold}) via ${triggerSource}.`,
            item.severity === 'out_of_stock' ? 'error' : 'warning'
          );
        } else {
          addNotification(
            `${newlyTriggered.length} Low-Stock Alerts Triggered`,
            `Items crossed minimum thresholds during ${triggerSource}. View Dashboard or Inventory Alerts.`,
            'warning'
          );
        }
      }
    }

    return newlyTriggered.length;
  };

  useEffect(() => {
    if (!lowStockSettings.autoMonitorEnabled && hasInitializedLowStockRef.current) return;
    const isInitial = !hasInitializedLowStockRef.current;
    hasInitializedLowStockRef.current = true;
    const triggerSource = lastStockTriggerRef.current;
    lastStockTriggerRef.current = 'Inventory Monitor';
    evaluateLowStockNow(triggerSource, !isInitial);
  }, [products, lowStockSettings.autoMonitorEnabled, lowStockSettings.criticalPercentOfMin]);

  const activeLowStockCount = useMemo(
    () => lowStockAlerts.filter((a) => a.status === 'active').length,
    [lowStockAlerts]
  );

  const updateLowStockSettings = (updates: Partial<LowStockMonitorSettings>) => {
    setLowStockSettings((prev) => ({ ...prev, ...updates }));
    addNotification('Alert Rules Updated', 'Automated low-stock notification rules saved.', 'success');
  };

  const acknowledgeLowStockAlert = (alertId: string) => {
    setLowStockAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              status: 'acknowledged',
              acknowledgedAt: new Date().toISOString(),
              acknowledgedBy: currentCashier.name,
            }
          : a
      )
    );
  };

  const acknowledgeAllLowStockAlerts = () => {
    const nowIso = new Date().toISOString();
    setLowStockAlerts((prev) =>
      prev.map((a) =>
        a.status === 'active'
          ? { ...a, status: 'acknowledged', acknowledgedAt: nowIso, acknowledgedBy: currentCashier.name }
          : a
      )
    );
    addNotification('Alerts Acknowledged', 'All active low-stock alerts marked as acknowledged.', 'info');
  };

  const createRequisitionFromAlert = (alertId: string): PurchaseRequisition | null => {
    const alert = lowStockAlerts.find((a) => a.id === alertId);
    const product = products.find((p) => p.id === alert?.productId);
    if (!alert || !product) return null;

    const maxTarget = product.maxStockLevel || Math.max(alert.threshold * 3, 60);
    const reorderQty = Math.max(10, maxTarget - alert.currentStock);
    const supplier = suppliers.find((s) => s.id === product.preferredSupplierId) || suppliers[0];

    const pr = createPurchaseRequisition({
      branchId: alert.branchId,
      items: [
        {
          sku: product.sku,
          name: product.name,
          currentStock: alert.currentStock,
          minLevel: alert.threshold,
          maxLevel: maxTarget,
          suggestedQty: reorderQty,
          requestedQty: reorderQty,
          unitCost: product.costPrice,
          estimatedTotal: Number((reorderQty * product.costPrice).toFixed(2)),
          preferredSupplierId: supplier.id,
          preferredSupplierName: supplier.name,
        },
      ],
      totalEstimatedCost: Number((reorderQty * product.costPrice).toFixed(2)),
      priority: alert.severity === 'out_of_stock' ? 'Critical' : 'High',
      createdBy: `${currentCashier.name} (Low-Stock Alert)`,
      notes: `Triggered by low-stock alert at ${alert.branchName}: ${alert.currentStock}/${alert.threshold} units remaining.`,
    });

    acknowledgeLowStockAlert(alertId);
    return pr;
  };

  const scanLowStockAlerts = (triggerSource = 'Manual Inventory Scan'): number => {
    const count = evaluateLowStockNow(triggerSource, true);
    const totalBreached = products.reduce((sum, p) => {
      const th = p.minStockLevel ?? p.reorderLevel ?? 10;
      return (
        sum +
        INITIAL_BRANCHES.filter((b) => (p.stockByBranch[b.id] || 0) <= th).length
      );
    }, 0);
    if (count === 0) {
      addNotification(
        'Threshold Scan Complete',
        totalBreached > 0
          ? `${totalBreached} branch SKU(s) remain below minimum threshold (already tracked in alerts).`
          : 'All branch SKUs are stocked above their defined minimum thresholds.',
        totalBreached > 0 ? 'info' : 'success'
      );
    }
    return totalBreached;
  };

  const syncServerBackup = async () => {
    try {
      const res = await fetch('/api/erp/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchCount: 3,
          productsCount: products.length,
          transactionsCount: transactions.length,
          salesDocumentsCount: salesDocuments.length,
          businessSettings,
          products,
          transactions: transactions.slice(0, 100),
          customers,
          loyaltyHistory: loyaltyHistory.slice(0, 200),
          loyaltySettings,
          purchaseOrders,
          paymentAccounts,
          bookings,
          repairTickets,
          rentalOrders,
        }),
      });
      if (!res.ok) throw new Error('Server backup failed');
      addNotification('Server Snapshot Synced', 'Full ERP dataset backed up to server JSON storage.', 'success');
    } catch {
      addNotification('Local Mode Active', 'Server backup skipped (working cleanly in local storage).', 'warning');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        activeRole,
        setActiveRole,
        activeBranchId,
        setActiveBranchId,
        currentBranch,
        isOnline,
        setIsOnline,
        offlineQueueCount: offlineTransactions.length,
        offlineTransactions,
        syncOfflineQueue,
        isSyncing,
        lastSyncTimestamp,
        syncAuditLogs,
        deleteOfflineTransaction,
        storageInfo,
        currentCashier,
        products,
        addProduct,
        updateProduct,
        updateProductThreshold,
        adjustStock,
        transferStock,
        addBatch,
        lowStockAlerts,
        activeLowStockCount,
        lowStockSettings,
        updateLowStockSettings,
        acknowledgeLowStockAlert,
        acknowledgeAllLowStockAlerts,
        createRequisitionFromAlert,
        scanLowStockAlerts,
        transferOrders,
        createTransferOrder,
        dispatchTransferOrder,
        receiveTransferOrder,
        cancelTransferOrder,
        purchaseRequisitions,
        createPurchaseRequisition,
        approvePurchaseRequisition,
        convertRequisitionToPO,
        autoGenerateRequisitionsFromMinMax,
        shipments,
        createShipment,
        updateShipmentStatus,
        inventoryAdjustments,
        recordStockAdjustment,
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
        transactions,
        lastCompletedTransaction,
        setLastCompletedTransaction,
        returns,
        processReturn,
        activeShift,
        startShift,
        closeShift,
        customers,
        addCustomer,
        updateCustomerPoints,
        loyaltyHistory,
        loyaltySettings,
        updateLoyaltySettings,
        calculateOrderPointsEarned,
        adjustCustomerLoyaltyPoints,
        suppliers,
        purchaseOrders,
        createPurchaseOrder,
        updatePOStatus,
        updateVendorDeliveryStatus,
        receivePurchaseOrder,
        ledgers,
        expenses,
        addExpense,
        employees,
        shiftAttendance,
        toggleEmployeeClockIn,
        updateEmployee,
        logShiftAttendance,
        forecastData,
        paymentAccounts,
        accountTransactions,
        addPaymentAccount,
        transferAccountFunds,
        bookings,
        addBooking,
        updateBookingStatus,
        paymentDues,
        settlePaymentDue,
        salesDocuments,
        createSalesDocument,
        convertDraftToSale,
        discountRules,
        addDiscountRule,
        toggleDiscountRule,
        taxRates,
        addTaxRate,
        deleteTaxRate,
        businessSettings,
        updateBusinessSettings,
        rolePermissions,
        toggleRolePermission,
        boms,
        productionRuns,
        addBom,
        runProductionBatch,
        repairTickets,
        addRepairTicket,
        updateRepairStatus,
        rentalOrders,
        addRentalOrder,
        returnRentalOrder,
        discoveredPrinters,
        isScanningPrinters,
        lastPrinterScanNote,
        scanLocalPrinters,
        addCustomHardwarePrinter,
        registerPrinterMappings,
        activeRegisterId,
        setActiveRegisterId,
        saveRegisterPrinterMapping,
        deleteRegisterPrinterMapping,
        syncServerBackup,
        notifications,
        dismissNotification,
        addNotification,
        quickAddBarcode,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = (): StoreContextType => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
