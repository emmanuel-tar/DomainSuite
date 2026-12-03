export type UserRole = 'cashier' | 'store_manager' | 'finance_team' | 'business_owner' | 'hr_manager' | 'architect';

export interface Branch {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  isMainWarehouse?: boolean;
}

export interface InventoryBatch {
  id: string;
  batchNumber: string;
  sku: string;
  quantity: number;
  manufactureDate?: string;
  expiryDate: string; // ISO date string
  costPrice: number;
  supplierId: string;
  status: 'good' | 'expiring_soon' | 'expired';
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: 'Groceries' | 'Beverages' | 'Pharma & Health' | 'Personal Care' | 'Electronics' | 'Bakery' | 'Apparel';
  unit: string;
  price: number;
  costPrice: number;
  taxRate: number; // e.g. 0.08 for 8%
  image?: string;
  stockByBranch: Record<string, number>; // branchId -> qty
  reorderLevel: number;
  minStockLevel?: number; // Minimum stock threshold (Reorder point)
  maxStockLevel?: number; // Maximum inventory capacity / EOQ cap
  leadTimeDays?: number; // Supplier delivery lead time
  safetyStockDays?: number; // Safety buffer days
  storageLocation?: string; // Bin / Aisle / Shelf
  preferredSupplierId?: string;
  isPerishable?: boolean;
  batches?: InventoryBatch[];
  description?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedBatch?: InventoryBatch;
  discountPercent?: number;
  notes?: string;
}

export type PaymentMethod = 'cash' | 'card' | 'mobile_wallet' | 'gift_voucher' | 'loyalty_points' | 'split';

export interface PaymentRecord {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

export interface Transaction {
  id: string;
  receiptNumber: string;
  branchId: string;
  cashierId: string;
  cashierName: string;
  customerId?: string;
  customerName?: string;
  items: {
    sku: string;
    name: string;
    quantity: number;
    price: number;
    taxRate: number;
    discountPercent: number;
    batchNumber?: string;
    total: number;
  }[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  payments: PaymentRecord[];
  timestamp: string;
  status: 'completed' | 'returned' | 'partially_returned' | 'synced_offline' | 'pending_sync';
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed?: number;
  loyaltyPointsBalanceAfter?: number;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  loyaltyPoints: number;
  totalSpent: number;
  ordersCount: number;
  storeCredit: number;
  joinedDate: string;
  preferredCategory?: string;
}

export interface Supplier {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  email: string;
  phone: string;
  categories: string[];
  leadTimeDays: number;
  paymentTerms: string;
  rating: number;
}

export interface PurchaseOrderItem {
  sku: string;
  name: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export type VendorDeliveryStatus =
  | 'Awaiting Confirmation'
  | 'Confirmed & Packing'
  | 'Dispatched'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Delivered at Dock'
  | 'Delayed';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  items: PurchaseOrderItem[];
  totalAmount: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'in_transit' | 'received' | 'cancelled';
  vendorDeliveryStatus?: VendorDeliveryStatus;
  carrier?: string;
  trackingNumber?: string;
  vendorNotes?: string;
  lastVendorUpdateAt?: string;
  createdAt: string;
  expectedDeliveryDate?: string;
  approvedBy?: string;
  receivedDate?: string;
  notes?: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  account:
    | 'Sales Revenue'
    | 'Cost of Goods Sold'
    | 'Operating Expenses'
    | 'Payroll'
    | 'Tax Payable'
    | 'Inventory Asset'
    | 'Accounts Payable'
    | 'Inventory Shrinkage & Loss'
    | 'Inventory Overage / Gain';
  type: 'debit' | 'credit';
  amount: number;
  reference: string;
  description: string;
  branchId: string;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: 'Rent & Utilities' | 'Logistics & Freight' | 'Marketing' | 'Maintenance' | 'Equipment' | 'Office Supplies';
  amount: number;
  vendor: string;
  branchId: string;
  paidVia: string;
  approvedBy: string;
  receiptUrl?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: 'Cashier' | 'Store Manager' | 'Inventory Specialist' | 'Accountant' | 'Supervisor';
  branchId: string;
  email: string;
  phone: string;
  hourlyRate: number;
  baseSalary: number;
  salesCommissionRate: number;
  status: 'active' | 'on_leave' | 'clocked_in' | 'clocked_out';
  lastClockIn?: string;
}

export interface ShiftRoster {
  id: string;
  employeeId: string;
  employeeName: string;
  branchId: string;
  date: string;
  startTime: string;
  endTime: string;
  role: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'missed';
}

export interface ShiftAttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  branchId: string;
  date: string;
  shiftWindow: string;
  scheduledHours: number;
  workedHours: number;
  clockInTime?: string;
  clockOutTime?: string;
  status: 'on_time' | 'late' | 'absent' | 'in_progress' | 'scheduled';
  lateMinutes: number;
  notes?: string;
}

export interface CashDrawerShift {
  id: string;
  cashierId: string;
  cashierName: string;
  branchId: string;
  openedAt: string;
  closedAt?: string;
  openingFloat: number;
  expectedCash: number;
  actualCash?: number;
  difference?: number;
  status: 'open' | 'closed';
  notes?: string;
}

export interface ReturnRecord {
  id: string;
  returnNumber: string;
  originalTransactionId: string;
  receiptNumber: string;
  branchId: string;
  date: string;
  itemsReturned: {
    sku: string;
    name: string;
    quantity: number;
    refundAmount: number;
    reason: string;
    condition: 'resellable' | 'damaged' | 'expired';
  }[];
  totalRefundAmount: number;
  refundMethod: 'cash' | 'card_reversal' | 'store_credit';
  customerName?: string;
  processedBy: string;
}

export interface StockTransferItem {
  sku: string;
  name: string;
  quantity: number;
  unitCost: number;
  batchNumber?: string;
}

export interface StockTransferOrder {
  id: string;
  transferNumber: string;
  fromBranchId: string;
  toBranchId: string;
  items: StockTransferItem[];
  status: 'draft' | 'pending_approval' | 'in_transit' | 'received' | 'cancelled';
  requestedBy: string;
  approvedBy?: string;
  carrier?: string;
  trackingNumber?: string;
  createdAt: string;
  dispatchedAt?: string;
  receivedAt?: string;
  estimatedArrival?: string;
  notes?: string;
}

export interface PurchaseRequisitionItem {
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
}

export interface PurchaseRequisition {
  id: string;
  prNumber: string;
  branchId: string;
  items: PurchaseRequisitionItem[];
  status: 'draft' | 'pending_approval' | 'approved' | 'converted_to_po' | 'rejected';
  priority: 'Critical' | 'High' | 'Standard' | 'Low';
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
  totalEstimatedCost: number;
  convertedPoId?: string;
  notes?: string;
}

export interface ShipmentMilestone {
  step: string;
  timestamp: string;
  location: string;
  completed: boolean;
  notes?: string;
}

export interface ShipmentTracking {
  id: string;
  trackingNumber: string;
  carrier: 'Apex Express Fleet' | 'DHL Freight' | 'FedEx Ground' | 'UPS Supply Chain' | 'CityCourier Local' | 'Apex National Freight Logistics' | string;
  type: 'Purchase Order Inbound' | 'Inter-Branch Transfer' | 'Direct Store Delivery';
  referenceId: string; // PO id or Transfer id
  referenceNumber: string;
  origin: string;
  destination: string;
  status: 'Order Placed' | 'Picked Up' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'Exception' | 'Pending Dispatch';
  eta: string;
  shippingCost: number;
  itemCount: number;
  temperatureControlled?: boolean;
  currentTemp?: string; // e.g. '3.4°C' for chilled goods
  milestones: ShipmentMilestone[];
}

export interface InventoryAdjustment {
  id: string;
  adjustmentNumber: string;
  productId: string;
  sku: string;
  productName: string;
  branchId: string;
  previousQty: number;
  newQty: number;
  deltaQty: number;
  unitCost: number;
  totalValueVariance: number;
  reason: 'Theft / Shrinkage' | 'Damaged in Warehouse' | 'Cycle Count Discrepancy' | 'Expired Write-Off' | 'Supplier Shortage' | 'Manual Reconciliation' | string;
  adjustedBy: string;
  timestamp: string;
  notes?: string;
}

export interface ForecastItem {
  sku: string;
  name: string;
  category: string;
  currentStock: number;
  inTransitStock?: number;
  dailyRunRate: number;
  minStockLevel: number;
  maxStockLevel: number;
  safetyStock?: number;
  leadTimeDays?: number;
  projected30DayDemand: number;
  recommendedReorderQty: number;
  reorderUrgency: 'Critical' | 'Upcoming' | 'Optimal' | 'Overstocked';
  stockoutRisk: 'Critical' | 'Moderate' | 'Safe';
  confidenceScore: number;
  growthFactor: number;
  seasonalityMultiplier?: number;
  daysOfInventoryLeft?: number;
}

export interface PaymentAccount {
  id: string;
  name: string;
  accountNumber: string;
  accountType: 'Cash' | 'Bank' | 'Mobile Money' | 'Merchant Settlement';
  branchId: string;
  balance: number;
  openingBalance: number;
  note?: string;
  isClosed?: boolean;
}

export interface AccountTransaction {
  id: string;
  accountId: string;
  accountName: string;
  date: string;
  type: 'credit' | 'debit';
  amount: number;
  subType: 'Sale Deposit' | 'Purchase Payment' | 'Fund Transfer' | 'Expense' | 'Opening Balance' | 'Recovery';
  reference: string;
  description: string;
}

export interface BookingRecord {
  id: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  branchId: string;
  serviceOrTable: string;
  startTime: string;
  endTime: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface PaymentDueRecord {
  id: string;
  type: 'sales_due' | 'purchase_due' | 'sales_pdc' | 'purchase_pdc';
  partyName: string;
  referenceNo: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: 'Due' | 'Overdue' | 'Upcoming PDC' | 'Cleared';
  branchId: string;
}

export interface SalesDocumentItem {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  total: number;
}

export interface SalesDocument {
  id: string;
  docNumber: string;
  docType: 'Draft' | 'Quotation' | 'Final Invoice';
  branchId: string;
  customerId?: string;
  customerName: string;
  date: string;
  dueDate?: string;
  items: SalesDocumentItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  paymentStatus: 'Paid' | 'Due' | 'Partial';
  notes?: string;
}

export interface DiscountRule {
  id: string;
  name: string;
  code: string;
  discountPercent: number;
  category: string; // 'All' or product category
  branchId: string; // 'all' or specific branchId
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export interface TaxRateConfig {
  id: string;
  name: string;
  ratePercent: number;
  isDefault?: boolean;
}

export type ThemePreset = 'blue' | 'indigo' | 'emerald' | 'slate';

export interface BusinessSettings {
  businessName: string;
  taxNumber: string;
  currencySymbol: string;
  invoicePrefix: string;
  receiptFooter: string;
  phone: string;
  email: string;
  address: string;
  themePreset: ThemePreset;
  darkMode: boolean;
}

export type ModuleKey = 'pos' | 'sales' | 'inventory' | 'purchases' | 'finance' | 'reports' | 'settings';

export interface RolePermission {
  role: UserRole;
  label: string;
  permissions: Record<ModuleKey, { view: boolean; create: boolean; edit: boolean; delete: boolean }>;
}

export interface BomIngredient {
  sku: string;
  name: string;
  qtyPerUnit: number;
  unitCost: number;
}

export interface BillOfMaterials {
  id: string;
  bomCode: string;
  finishedSku: string;
  finishedName: string;
  ingredients: BomIngredient[];
  laborCostPerUnit: number;
  lastRunAt?: string;
}

export interface ProductionRun {
  id: string;
  runNumber: string;
  bomId: string;
  finishedName: string;
  branchId: string;
  quantityProduced: number;
  totalCost: number;
  timestamp: string;
  status: 'Completed' | 'In Progress';
}

export interface RepairTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  branchId: string;
  deviceModel: string;
  serialNumber: string;
  issueDescription: string;
  technician: string;
  partsUsed: { sku: string; name: string; quantity: number; unitPrice: number }[];
  laborFee: number;
  totalCost: number;
  status: 'Received' | 'Diagnosing' | 'In Repair' | 'Ready' | 'Delivered';
  createdAt: string;
}

export interface RentalOrder {
  id: string;
  rentalNumber: string;
  customerId: string;
  customerName: string;
  branchId: string;
  assetName: string;
  assetSerial: string;
  dailyRate: number;
  startDate: string;
  dueDate: string;
  depositAmount: number;
  status: 'Active' | 'Overdue' | 'Returned';
  notes?: string;
}

export interface HardwarePrinter {
  id: string;
  name: string;
  connectionType: 'Windows Spooler' | 'WebSerial (COM/USB)' | 'WebUSB' | 'CUPS / Network' | 'Custom Port';
  portOrQueue: string;
  driver?: string;
  status: 'ready' | 'offline' | 'connected';
  isDefaultOS?: boolean;
  paperWidthMm: 58 | 80 | 210;
}

export interface PosRegisterPrinterMapping {
  registerId: string;
  registerName: string;
  branchId: string;
  printerId: string;
  printerName: string;
  connectionType: HardwarePrinter['connectionType'];
  portOrQueue: string;
  paperWidthMm: 58 | 80 | 210;
  autoPrintOnCheckout: boolean;
  autoKickCashDrawer: boolean;
  updatedAt: string;
}

export type LoyaltyPointEventType = 'earned' | 'redeemed' | 'bonus' | 'adjusted' | 'reversed';

export interface LoyaltyPointEntry {
  id: string;
  customerId: string;
  customerName: string;
  type: LoyaltyPointEventType;
  pointsDelta: number;
  balanceAfter: number;
  monetaryValue: number;
  reference: string;
  reason: string;
  branchId: string;
  cashierName: string;
  timestamp: string;
}

export interface LoyaltyProgramSettings {
  enabled: boolean;
  earnRatePerCurrency: number;
  pointRedemptionValue: number;
  minRedeemPoints: number;
  maxRedeemPercentOfOrder: number;
  welcomeBonusPoints: number;
  tierThresholds: {
    Silver: number;
    Gold: number;
    Platinum: number;
  };
  tierMultipliers: {
    Bronze: number;
    Silver: number;
    Gold: number;
    Platinum: number;
  };
}

export type LowStockSeverity = 'out_of_stock' | 'critical' | 'low';
export type LowStockAlertStatus = 'active' | 'acknowledged' | 'resolved';

export interface LowStockAlert {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  category: Product['category'];
  branchId: string;
  branchName: string;
  currentStock: number;
  threshold: number;
  severity: LowStockSeverity;
  status: LowStockAlertStatus;
  triggeredBy: string;
  triggeredAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
}

export interface LowStockMonitorSettings {
  autoMonitorEnabled: boolean;
  notifyOnPosDeduction: boolean;
  criticalPercentOfMin: number;
  autoCreateRequisitionOnOutOfStock: boolean;
}

