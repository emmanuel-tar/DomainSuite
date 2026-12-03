import React, { useState } from 'react';
import {
  Code,
  FileCode2,
  Database,
  Layers,
  Calculator,
  Play,
  CheckCircle2,
  Copy,
  Terminal,
  Server,
  Zap,
  TrendingUp,
  ShieldCheck,
  Cpu,
  ArrowRight,
  GitBranch,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const SystemSpecsView: React.FC = () => {
  const { products, customers, transactions, activeBranchId } = useStore();

  const [activeSpecTab, setActiveSpecTab] = useState<'api' | 'architecture' | 'erd' | 'roi'>('api');
  const [selectedEndpointIndex, setSelectedEndpointIndex] = useState(0);
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [isApiLoading, setIsApiLoading] = useState(false);

  // Business ROI Calculator State
  const [roiStoresCount, setRoiStoresCount] = useState<number>(3);
  const [roiMonthlyRevenuePerStore, setRoiMonthlyRevenuePerStore] = useState<number>(45000);
  const [roiCashierCountPerStore, setRoiCashierCountPerStore] = useState<number>(4);
  const [roiAverageHourlyWage, setRoiAverageHourlyWage] = useState<number>(18);

  // ROI Computed Values
  const totalAnnualRev = roiStoresCount * roiMonthlyRevenuePerStore * 12;
  const shrinkageSavings = totalAnnualRev * 0.015; // 1.5% saved shrinkage via batch/expiry & real-time audits
  const laborEfficiencyHoursSavedPerYear = roiStoresCount * roiCashierCountPerStore * 250 * 1.2; // 1.2 hrs saved/day
  const laborCostSavings = laborEfficiencyHoursSavedPerYear * roiAverageHourlyWage;
  const totalAnnualBenefit = shrinkageSavings + laborCostSavings;
  const estimatedPlatformCost = roiStoresCount * 180 * 12; // $180/mo per store
  const netAnnualROI = totalAnnualBenefit - estimatedPlatformCost;
  const roiPercentage = ((netAnnualROI / estimatedPlatformCost) * 100).toFixed(0);

  const apiEndpoints = [
    {
      method: 'POST',
      path: '/api/v1/pos/checkout',
      desc: 'Process cart, deduct multi-branch stock, post to ledger & credit loyalty points',
      samplePayload: JSON.stringify(
        {
          branchId: activeBranchId,
          cashierId: 'emp-1',
          customerId: 'cust-1',
          items: [
            { productId: products[0]?.id || 'prod-1', quantity: 2, unitPrice: products[0]?.price || 3.49 },
            { productId: products[1]?.id || 'prod-2', quantity: 1, unitPrice: products[1]?.price || 4.25 },
          ],
          paymentMethod: 'credit_card',
          discount: { type: 'percentage', value: 10 },
          redeemedLoyaltyPoints: 50,
        },
        null,
        2
      ),
      handler: () => {
        return {
          status: 201,
          message: 'Transaction committed successfully',
          receiptNumber: `RCP-${Math.floor(100000 + Math.random() * 900000)}`,
          paymentStatus: 'CAPTURED',
          taxInvoiceHash: 'SHA256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
          syncedLedgerEntries: ['Sales Revenue', 'Tax Payable', 'COGS Depletion', 'Loyalty Liability'],
          branchStockUpdate: 'SYNCED_REALTIME',
        };
      },
    },
    {
      method: 'GET',
      path: '/api/v1/inventory/stock-audit',
      desc: 'Fetch real-time stock levels, batch expiry dates and warehouse restock triggers',
      samplePayload: JSON.stringify({ branchId: activeBranchId, category: 'Groceries' }, null, 2),
      handler: () => {
        return {
          branchId: activeBranchId,
          totalSkusTracked: products.length,
          lowStockSkus: products.filter((p) => (p.stockByBranch[activeBranchId] || 0) <= p.reorderLevel).length,
          fmcgBatches: products.flatMap((p) => p.batches || []).slice(0, 3),
          lastAuditTimestamp: new Date().toISOString(),
        };
      },
    },
    {
      method: 'POST',
      path: '/api/v1/procurement/po/approve',
      desc: 'Approve purchase order and dispatch EDI payload to supplier ERP',
      samplePayload: JSON.stringify(
        {
          poId: 'po-101',
          approvedBy: 'Procurement Director',
          supplierEDIEndpoint: 'https://edi.globalproduce.com/inbound',
        },
        null,
        2
      ),
      handler: () => {
        return {
          poId: 'po-101',
          status: 'APPROVED',
          ediAckReceived: true,
          scheduledDelivery: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
          autoRestockHookRegistered: true,
        };
      },
    },
    {
      method: 'POST',
      path: '/api/v1/crm/loyalty/balance',
      desc: 'Query customer tier, redeem store credit and award anniversary points',
      samplePayload: JSON.stringify({ phone: '+1 (555) 234-5678' }, null, 2),
      handler: () => {
        const c = customers[0];
        return {
          customerId: c?.id,
          name: c?.name,
          tier: c?.tier,
          loyaltyPoints: c?.loyaltyPoints,
          cashEquivalentValue: `$${((c?.loyaltyPoints || 0) * 0.05).toFixed(2)}`,
          storeCredit: `$${c?.storeCredit.toFixed(2)}`,
          activeCoupons: ['APEXVIP-15', 'FREESHIP-2026'],
        };
      },
    },
    {
      method: 'POST',
      path: '/api/v1/pos/offline-sync',
      desc: 'Batch reconcile offline IndexedDB transactions with ERP ledger & stock counts upon network restoration',
      samplePayload: JSON.stringify(
        {
          branchId: activeBranchId,
          terminalId: 'POS-TERM-01',
          syncBatchId: `BATCH-SYNC-${Date.now()}`,
          offlineTransactions: [
            {
              offlineReceiptNumber: 'OFFLINE-1715000001',
              timestamp: new Date().toISOString(),
              total: 28.5,
              itemsCount: 3,
              paymentMethod: 'cash',
            },
          ],
        },
        null,
        2
      ),
      handler: () => {
        return {
          status: 200,
          batchId: `BATCH-SYNC-${Date.now()}`,
          syncedCount: 1,
          failedCount: 0,
          reconciledLedgerEntries: 1,
          inventoryStatus: 'STOCK_DEDUCTED_BATCH',
          timestamp: new Date().toISOString(),
        };
      },
    },
  ];

  const handleExecuteAPI = () => {
    setIsApiLoading(true);
    setApiResponse(null);
    setTimeout(() => {
      const resp = apiEndpoints[selectedEndpointIndex].handler();
      setApiResponse(JSON.stringify(resp, null, 2));
      setIsApiLoading(false);
    }, 350);
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-slate-50">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Developer API & Enterprise Architecture Specification
          </h2>
          <p className="text-xs text-slate-500">
            Interactive REST API playground, microservices diagram, SQL schema model & business ROI calculator
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-slate-900 text-white px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-indigo-400" />
            <span>OpenAPI 3.1 & Production Spec</span>
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'api', label: 'Interactive REST API Runner', icon: <Terminal className="w-4 h-4" /> },
          { id: 'architecture', label: 'Microservices & POS Topology', icon: <Layers className="w-4 h-4" /> },
          { id: 'erd', label: 'SQL Database Schema (ERD)', icon: <Database className="w-4 h-4" /> },
          { id: 'roi', label: 'Business Value & ROI Model', icon: <Calculator className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveSpecTab(t.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSpecTab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Interactive REST API Sandbox */}
      {activeSpecTab === 'api' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Endpoints Selector */}
          <div className="lg:col-span-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              REST Endpoints Catalog
            </h3>
            {apiEndpoints.map((ep, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setSelectedEndpointIndex(idx);
                  setApiResponse(null);
                }}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  selectedEndpointIndex === idx
                    ? 'bg-white border-indigo-600 shadow-md ring-1 ring-indigo-600'
                    : 'bg-white/80 border-slate-200 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded font-mono ${
                      ep.method === 'POST' ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
                    }`}
                  >
                    {ep.method}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-900 truncate">{ep.path}</span>
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-2">{ep.desc}</p>
              </div>
            ))}
          </div>

          {/* Right: Interactive Request & Response Panel */}
          <div className="lg:col-span-8 bg-slate-900 rounded-2xl shadow-xl border border-slate-800 p-5 space-y-4 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded font-mono ${
                    apiEndpoints[selectedEndpointIndex].method === 'POST'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40'
                  }`}
                >
                  {apiEndpoints[selectedEndpointIndex].method}
                </span>
                <span className="font-mono text-xs text-slate-200">
                  {apiEndpoints[selectedEndpointIndex].path}
                </span>
              </div>

              <button
                id="execute-api-sandbox-btn"
                onClick={handleExecuteAPI}
                disabled={isApiLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isApiLoading ? 'Processing Request...' : 'Send Live Request'}</span>
              </button>
            </div>

            {/* Request Payload */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Request Payload (JSON)</span>
                <span className="font-mono text-[10px] text-slate-500">application/json</span>
              </div>
              <pre className="p-3 bg-slate-950 rounded-xl font-mono text-[11px] text-indigo-300 border border-slate-800/80 overflow-x-auto max-h-44">
                {apiEndpoints[selectedEndpointIndex].samplePayload}
              </pre>
            </div>

            {/* Response Payload */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Live Server Response</span>
                {apiResponse && <span className="text-emerald-400 font-mono text-[10px]">HTTP 200 OK • 24ms</span>}
              </div>
              <div className="p-3 bg-slate-950 rounded-xl font-mono text-[11px] text-emerald-400 border border-slate-800/80 min-h-[140px] max-h-56 overflow-y-auto">
                {isApiLoading ? (
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                    <span>Executing endpoint transaction...</span>
                  </div>
                ) : apiResponse ? (
                  <pre>{apiResponse}</pre>
                ) : (
                  <span className="text-slate-600">
                    Click "Send Live Request" above to test this API endpoint and receive a real-time payload.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: System Architecture Diagram */}
      {activeSpecTab === 'architecture' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Enterprise Retail POS & ERP Architecture Topology
            </h3>
            <p className="text-xs text-slate-500">
              Fault-tolerant, multi-branch offline-first distributed architecture
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider">
                <Cpu className="w-4 h-4" />
                <span>1. Edge POS Terminals</span>
              </div>
              <p className="text-xs text-slate-600">
                React client with IndexedDB & LocalStorage offline cache. Barcode scanners & thermal receipt printers communicate via WebSerial / WebHID APIs.
              </p>
              <ul className="text-xs text-slate-500 space-y-1 list-disc pl-4">
                <li>Instant &lt;0.5s barcode lookup</li>
                <li>Offline queue with auto-retry</li>
                <li>Shift cash drawer balancing</li>
              </ul>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider">
                <Server className="w-4 h-4" />
                <span>2. Central API Gateway</span>
              </div>
              <p className="text-xs text-slate-600">
                Node.js / Express microservices orchestrating inventory stock synchronization, double-entry ledgers, and CRM tier logic.
              </p>
              <ul className="text-xs text-slate-500 space-y-1 list-disc pl-4">
                <li>Idempotent checkout transactions</li>
                <li>Multi-branch stock locking</li>
                <li>Automated ledger postings</li>
              </ul>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider">
                <Database className="w-4 h-4" />
                <span>3. Relational Database & BI</span>
              </div>
              <p className="text-xs text-slate-600">
                ACID compliant PostgreSQL database cluster with read-replicas for AI demand forecasting and real-time executive dashboard analytics.
              </p>
              <ul className="text-xs text-slate-500 space-y-1 list-disc pl-4">
                <li>Automated daily backups</li>
                <li>Row-level security (RLS)</li>
                <li>Tax audit compliance log</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SQL Database Schema (ERD) */}
      {activeSpecTab === 'erd' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Relational Database Entity Schema (SQL)</h3>
            <p className="text-xs text-slate-500">PostgreSQL schema definitions with foreign key constraints</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            {/* Products Table */}
            <div className="p-4 bg-slate-900 text-slate-300 rounded-xl border border-slate-800 space-y-2">
              <div className="text-indigo-400 font-bold">TABLE: products</div>
              <div className="text-slate-400 space-y-1">
                <div>• id (UUID, PK)</div>
                <div>• sku (VARCHAR(50), UNIQUE)</div>
                <div>• barcode (VARCHAR(64), INDEX)</div>
                <div>• name (VARCHAR(255))</div>
                <div>• price (NUMERIC(10,2))</div>
                <div>• cost_price (NUMERIC(10,2))</div>
                <div>• is_perishable (BOOLEAN)</div>
                <div>• reorder_level (INT)</div>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="p-4 bg-slate-900 text-slate-300 rounded-xl border border-slate-800 space-y-2">
              <div className="text-emerald-400 font-bold">TABLE: transactions</div>
              <div className="text-slate-400 space-y-1">
                <div>• id (UUID, PK)</div>
                <div>• receipt_number (VARCHAR(50), UNIQUE)</div>
                <div>• branch_id (UUID, FK -&gt; branches.id)</div>
                <div>• customer_id (UUID, FK -&gt; customers.id)</div>
                <div>• total (NUMERIC(10,2))</div>
                <div>• payment_method (VARCHAR(30))</div>
                <div>• tax_amount (NUMERIC(10,2))</div>
                <div>• created_at (TIMESTAMPTZ)</div>
              </div>
            </div>

            {/* Ledgers Table */}
            <div className="p-4 bg-slate-900 text-slate-300 rounded-xl border border-slate-800 space-y-2">
              <div className="text-amber-400 font-bold">TABLE: general_ledgers</div>
              <div className="text-slate-400 space-y-1">
                <div>• id (UUID, PK)</div>
                <div>• account_name (VARCHAR(100))</div>
                <div>• debit_amount (NUMERIC(10,2))</div>
                <div>• credit_amount (NUMERIC(10,2))</div>
                <div>• reference_key (VARCHAR(100))</div>
                <div>• branch_id (UUID, FK -&gt; branches.id)</div>
                <div>• posting_date (DATE)</div>
              </div>
            </div>

            {/* Batches Table */}
            <div className="p-4 bg-slate-900 text-slate-300 rounded-xl border border-slate-800 space-y-2">
              <div className="text-rose-400 font-bold">TABLE: inventory_batches</div>
              <div className="text-slate-400 space-y-1">
                <div>• id (UUID, PK)</div>
                <div>• product_id (UUID, FK -&gt; products.id)</div>
                <div>• batch_number (VARCHAR(50))</div>
                <div>• expiry_date (DATE)</div>
                <div>• quantity_remaining (INT)</div>
                <div>• unit_cost (NUMERIC(10,2))</div>
                <div>• supplier_id (UUID, FK -&gt; suppliers.id)</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Business Value & ROI Calculator */}
      {activeSpecTab === 'roi' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Retail ERP & POS Business Case & ROI Financial Calculator
            </h3>
            <p className="text-xs text-slate-500">
              Quantify financial savings from shrinkage reduction, automated audits & faster checkout velocity
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Form (5 cols) */}
            <div className="lg:col-span-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Number of Active Retail Stores / Outlets:
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={roiStoresCount}
                  onChange={(e) => setRoiStoresCount(parseInt(e.target.value) || 1)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Average Monthly Revenue per Store ($):
                </label>
                <input
                  type="number"
                  step="1000"
                  value={roiMonthlyRevenuePerStore}
                  onChange={(e) => setRoiMonthlyRevenuePerStore(parseFloat(e.target.value) || 10000)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Cashiers & Inventory Staff per Store:
                </label>
                <input
                  type="number"
                  min="1"
                  value={roiCashierCountPerStore}
                  onChange={(e) => setRoiCashierCountPerStore(parseInt(e.target.value) || 1)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Average Hourly Staff Wage ($/hr):
                </label>
                <input
                  type="number"
                  value={roiAverageHourlyWage}
                  onChange={(e) => setRoiAverageHourlyWage(parseFloat(e.target.value) || 15)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>
            </div>

            {/* Right ROI Results (7 cols) */}
            <div className="lg:col-span-7 bg-indigo-50 border border-indigo-100 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-3 text-xs text-indigo-950">
                <div className="flex justify-between items-center pb-2 border-b border-indigo-200">
                  <span className="font-semibold">Estimated Shrinkage & Spoilage Reduction (1.5%):</span>
                  <span className="font-extrabold text-sm text-emerald-700">
                    +${shrinkageSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}/yr
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-indigo-200">
                  <span className="font-semibold">Labor Productivity Gains (1.2 hrs saved/day):</span>
                  <span className="font-extrabold text-sm text-emerald-700">
                    +${laborCostSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}/yr
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-indigo-200">
                  <span className="font-semibold">Total Gross Financial Benefit:</span>
                  <span className="font-extrabold text-sm text-indigo-900">
                    +${totalAnnualBenefit.toLocaleString('en-US', { minimumFractionDigits: 2 })}/yr
                  </span>
                </div>

                <div className="flex justify-between items-center pb-2 border-b border-indigo-200 text-slate-500">
                  <span>Estimated SaaS / Server Infrastructure Cost:</span>
                  <span>-${estimatedPlatformCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}/yr</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-indigo-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Estimated 1-Year Net ROI
                  </span>
                  <div className="text-2xl font-black text-indigo-900">
                    ${netAnnualROI.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">ROI Multiplier</span>
                  <span className="text-xl font-extrabold text-emerald-700">+{roiPercentage}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
