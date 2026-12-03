import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Customer, LoyaltyPointEventType, LoyaltyProgramSettings } from '../../types';
import {
  Users,
  Award,
  Plus,
  Search,
  Mail,
  Smartphone,
  ShoppingBag,
  RotateCcw,
  Send,
  X,
  FileText,
  Printer,
  SlidersHorizontal,
  History,
  ArrowUpRight,
  ArrowDownRight,
  Check,
} from 'lucide-react';

type CRMTab = 'directory' | 'ledger' | 'rules';

export const CRMView: React.FC = () => {
  const {
    customers,
    addCustomer,
    updateCustomerPoints,
    adjustCustomerLoyaltyPoints,
    loyaltyHistory,
    loyaltySettings,
    updateLoyaltySettings,
    transactions,
    returns,
    paymentDues,
    businessSettings,
    addNotification,
  } = useStore();

  const currency = businessSettings.currencySymbol || '$';

  const [activeTab, setActiveTab] = useState<CRMTab>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('All');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');

  // Global Loyalty Ledger Filters
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'all' | LoyaltyPointEventType>('all');

  // Modals
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [isAdjustPointsOpen, setIsAdjustPointsOpen] = useState(false);

  // Manual Points Adjustment / Redemption Form
  const [adjustMode, setAdjustMode] = useState<'credit' | 'redeem'>('credit');
  const [adjustAmount, setAdjustAmount] = useState<string>('100');
  const [adjustReason, setAdjustReason] = useState<string>('');

  // New Customer Form
  const [newCustForm, setNewCustForm] = useState({
    name: '',
    phone: '',
    email: '',
    tier: 'Bronze' as Customer['tier'],
    preferredCategory: 'Groceries',
  });

  // Campaign Form
  const [campaignTitle, setCampaignTitle] = useState('Weekend 15% VIP Flash Sale');
  const [campaignMessage, setCampaignMessage] = useState(
    'Special reward for our valued members! Get 15% off all Groceries & Bakery items this weekend with code APEXVIP.'
  );

  // Rules Form Draft
  const [rulesDraft, setRulesDraft] = useState<LoyaltyProgramSettings>(loyaltySettings);

  useEffect(() => {
    setRulesDraft(loyaltySettings);
  }, [loyaltySettings]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || customers[0] || null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return customers.filter((c) => {
      const matchesTier = selectedTier === 'All' || c.tier === selectedTier;
      const matchesSearch =
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(searchQuery) ||
        c.email.toLowerCase().includes(q);
      return matchesTier && matchesSearch;
    });
  }, [customers, selectedTier, searchQuery]);

  // Program KPI summary
  const loyaltyMetrics = useMemo(() => {
    const totalActivePoints = customers.reduce((s, c) => s + c.loyaltyPoints, 0);
    const totalLiabilityValue = totalActivePoints * loyaltySettings.pointRedemptionValue;
    const totalPointsEarned = loyaltyHistory
      .filter((h) => h.pointsDelta > 0)
      .reduce((s, h) => s + h.pointsDelta, 0);
    const totalPointsRedeemed = loyaltyHistory
      .filter((h) => h.type === 'redeemed')
      .reduce((s, h) => s + Math.abs(h.pointsDelta), 0);
    return {
      totalActivePoints,
      totalLiabilityValue,
      totalPointsEarned,
      totalPointsRedeemed,
    };
  }, [customers, loyaltyHistory, loyaltySettings.pointRedemptionValue]);

  const filteredGlobalLedger = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return loyaltyHistory.filter((entry) => {
      const matchesType = ledgerTypeFilter === 'all' || entry.type === ledgerTypeFilter;
      const matchesQuery =
        !q ||
        entry.customerName.toLowerCase().includes(q) ||
        entry.reference.toLowerCase().includes(q) ||
        entry.reason.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [loyaltyHistory, ledgerSearch, ledgerTypeFilter]);

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustForm.name || !newCustForm.phone) return;
    const created = addCustomer(newCustForm);
    setSelectedCustomerId(created.id);
    setIsAddCustomerOpen(false);
    setNewCustForm({ name: '', phone: '', email: '', tier: 'Bronze', preferredCategory: 'Groceries' });
  };

  const handleSendCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    addNotification(
      'Targeted Campaign Dispatched',
      `Sent "${campaignTitle}" to ${filteredCustomers.length} customers via SMS & Email.`,
      'success'
    );
    setIsCampaignModalOpen(false);
  };

  const handleSubmitAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const pts = Math.max(0, Math.floor(Number(adjustAmount) || 0));
    if (pts <= 0) return;

    if (adjustMode === 'redeem' && pts > selectedCustomer.loyaltyPoints) {
      addNotification(
        'Insufficient Points',
        `${selectedCustomer.name} only has ${selectedCustomer.loyaltyPoints} pts available.`,
        'warning'
      );
      return;
    }

    const delta = adjustMode === 'credit' ? pts : -pts;
    const defaultReason =
      adjustMode === 'credit'
        ? 'CRM loyalty bonus / customer goodwill credit'
        : 'Manual CRM points redemption';

    adjustCustomerLoyaltyPoints(
      selectedCustomer.id,
      delta,
      adjustReason.trim() || defaultReason,
      adjustMode === 'credit' ? 'bonus' : 'redeemed',
      adjustMode === 'credit' ? 'CRM-BONUS' : 'CRM-REDEEM'
    );
    setIsAdjustPointsOpen(false);
    setAdjustReason('');
    setAdjustAmount('100');
  };

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    updateLoyaltySettings({
      ...rulesDraft,
      earnRatePerCurrency: Math.max(0.1, Number(rulesDraft.earnRatePerCurrency) || 1),
      pointRedemptionValue: Math.max(0.001, Number(rulesDraft.pointRedemptionValue) || 0.05),
      minRedeemPoints: Math.max(0, Math.floor(Number(rulesDraft.minRedeemPoints) || 0)),
      maxRedeemPercentOfOrder: Math.min(100, Math.max(5, Number(rulesDraft.maxRedeemPercentOfOrder) || 100)),
      welcomeBonusPoints: Math.max(0, Math.floor(Number(rulesDraft.welcomeBonusPoints) || 0)),
    });
  };

  // Selected customer orders, returns, and loyalty entries
  const customerOrders = transactions.filter((t) => t.customerId === selectedCustomer?.id);
  const customerReturns = returns.filter((r) => r.customerName === selectedCustomer?.name);
  const customerLoyaltyEntries = loyaltyHistory.filter((h) => h.customerId === selectedCustomer?.id);

  // Tier progression calculation for selected customer
  const getTierProgress = (cust: Customer) => {
    const t = loyaltySettings.tierThresholds;
    if (cust.tier === 'Bronze') {
      const target = t.Silver;
      const pct = Math.min(100, Math.round((cust.totalSpent / Math.max(1, target)) * 100));
      return { nextTier: 'Silver', remaining: Math.max(0, target - cust.totalSpent), pct };
    }
    if (cust.tier === 'Silver') {
      const target = t.Gold;
      const pct = Math.min(100, Math.round((cust.totalSpent / Math.max(1, target)) * 100));
      return { nextTier: 'Gold', remaining: Math.max(0, target - cust.totalSpent), pct };
    }
    if (cust.tier === 'Gold') {
      const target = t.Platinum;
      const pct = Math.min(100, Math.round((cust.totalSpent / Math.max(1, target)) * 100));
      return { nextTier: 'Platinum', remaining: Math.max(0, target - cust.totalSpent), pct };
    }
    return { nextTier: null, remaining: 0, pct: 100 };
  };

  const eventLabel: Record<LoyaltyPointEventType, string> = {
    earned: 'POS Earned',
    redeemed: 'POS Redeemed',
    bonus: 'Bonus Credit',
    adjusted: 'Adjustment',
    reversed: 'Return Reversal',
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Customer Relationship Management &amp; Loyalty Tracking
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Member balances, point earn and redemption audit ledger, tier multipliers, and POS checkout rules
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            id="open-campaign-modal-btn"
            onClick={() => setIsCampaignModalOpen(true)}
            className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5 text-[#3097D1]" />
            <span>Targeted Promo Blast</span>
          </button>

          <button
            id="open-add-customer-modal-btn"
            onClick={() => setIsAddCustomerOpen(true)}
            className="px-4 py-2 bg-[#152c4d] hover:bg-[#1e3d6b] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Enrol New Customer</span>
          </button>
        </div>
      </div>

      {/* Program KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Enrolled Loyalty Members</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-slate-100">
            {customers.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {customers.filter((c) => c.tier === 'Platinum' || c.tier === 'Gold').length} Gold &amp; Platinum VIPs
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Outstanding Points Balance</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-amber-600 dark:text-amber-400">
            {loyaltyMetrics.totalActivePoints.toLocaleString()} pts
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Redemption value: {currency}{loyaltyMetrics.totalLiabilityValue.toFixed(2)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Points Issued</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-emerald-700 dark:text-emerald-400">
            +{loyaltyMetrics.totalPointsEarned.toLocaleString()} pts
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Base rate: {loyaltySettings.earnRatePerCurrency} pt / {currency}1 spent
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Points Redeemed at POS</div>
          <div className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-slate-100">
            {loyaltyMetrics.totalPointsRedeemed.toLocaleString()} pts
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Savings granted: {currency}{(loyaltyMetrics.totalPointsRedeemed * loyaltySettings.pointRedemptionValue).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Navigation Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        <button
          id="crm-tab-directory"
          onClick={() => setActiveTab('directory')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'directory'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Member Profiles &amp; 360°</span>
        </button>

        <button
          id="crm-tab-ledger"
          onClick={() => setActiveTab('ledger')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'ledger'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Loyalty Audit Ledger ({loyaltyHistory.length})</span>
        </button>

        <button
          id="crm-tab-rules"
          onClick={() => setActiveTab('rules')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'rules'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Loyalty Program Rules</span>
        </button>
      </div>

      {/* TAB 1: MEMBER PROFILES & LOYALTY 360 */}
      {activeTab === 'directory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Customer Directory List (5 cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by customer name, phone or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                {['All', 'Platinum', 'Gold', 'Silver', 'Bronze'].map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setSelectedTier(tier)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      selectedTier === tier
                        ? 'bg-[#152c4d] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[650px]">
              {filteredCustomers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No customers match the current search or tier filter.
                </div>
              ) : (
                filteredCustomers.map((cust) => {
                  const isSelected = selectedCustomer?.id === cust.id;
                  return (
                    <div
                      key={cust.id}
                      onClick={() => setSelectedCustomerId(cust.id)}
                      className={`p-3.5 cursor-pointer transition-colors flex items-center justify-between ${
                        isSelected
                          ? 'bg-sky-50/80 dark:bg-slate-800/80'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {cust.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{cust.name}</h4>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {cust.tier} · {cust.phone}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 pl-2">
                        <div className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          {cust.loyaltyPoints.toLocaleString()} pts
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {currency}{(cust.loyaltyPoints * loyaltySettings.pointRedemptionValue).toFixed(2)} value
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Selected Customer 360 View (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {selectedCustomer ? (
              <>
                {/* Profile & Tier Progress Card */}
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#152c4d] text-white flex items-center justify-center font-bold text-lg shrink-0">
                        {selectedCustomer.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                          {selectedCustomer.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className="font-semibold text-[#152c4d] dark:text-[#5cc0ff]">
                            {selectedCustomer.tier} Member ({loyaltySettings.tierMultipliers[selectedCustomer.tier]}x earn rate)
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Smartphone className="w-3.5 h-3.5" /> {selectedCustomer.phone}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5" /> {selectedCustomer.email || 'No email'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setIsStatementOpen(true)}
                        className="px-3 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#5cc0ff]" />
                        <span>Ledger Statement</span>
                      </button>

                      <button
                        id="crm-open-adjust-points-btn"
                        onClick={() => {
                          setAdjustMode('credit');
                          setAdjustAmount('100');
                          setIsAdjustPointsOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Adjust / Redeem Points</span>
                      </button>

                      <button
                        onClick={() => updateCustomerPoints(selectedCustomer.id, 50)}
                        className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        +50 Bonus
                      </button>
                    </div>
                  </div>

                  {/* Clean KPI Metrics Row (Hairline dividers, single card elevation) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                    <div className="p-3">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">Loyalty Balance</span>
                      <strong className="text-base font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                        {selectedCustomer.loyaltyPoints.toLocaleString()} pts
                      </strong>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block tabular-nums">
                        {currency}{(selectedCustomer.loyaltyPoints * loyaltySettings.pointRedemptionValue).toFixed(2)} redeemable
                      </span>
                    </div>

                    <div className="p-3">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">Lifetime Spend</span>
                      <strong className="text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                        {currency}{selectedCustomer.totalSpent.toFixed(2)}
                      </strong>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block tabular-nums">
                        {selectedCustomer.ordersCount} orders placed
                      </span>
                    </div>

                    <div className="p-3">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">Store Credit</span>
                      <strong className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {currency}{selectedCustomer.storeCredit.toFixed(2)}
                      </strong>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        Joined {selectedCustomer.joinedDate}
                      </span>
                    </div>

                    <div className="p-3">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">Redeem Eligibility</span>
                      <strong className="text-sm font-bold text-slate-900 dark:text-slate-100 block mt-0.5">
                        {selectedCustomer.loyaltyPoints >= loyaltySettings.minRedeemPoints ? 'Eligible at POS' : 'Accumulating'}
                      </strong>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block tabular-nums">
                        Min {loyaltySettings.minRedeemPoints} pts required
                      </span>
                    </div>
                  </div>

                  {/* Tier Progression Bar */}
                  {(() => {
                    const prog = getTierProgress(selectedCustomer);
                    return (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {prog.nextTier ? `Progress to ${prog.nextTier} Tier` : 'Highest Loyalty Tier Reached (Platinum)'}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            {prog.nextTier
                              ? `${currency}${prog.remaining.toFixed(2)} more spend needed (${prog.pct}%)`
                              : '2.0x maximum earn multiplier unlocked'}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#3097D1] transition-all duration-300"
                            style={{ width: `${prog.pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Customer Loyalty Activity Ledger */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-600" />
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">
                        Loyalty Points Activity ({customerLoyaltyEntries.length})
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Earn &amp; redemption audit trail
                    </span>
                  </div>

                  {customerLoyaltyEntries.length === 0 ? (
                    <p className="text-xs text-slate-400 py-5 text-center">
                      No loyalty point events logged yet for {selectedCustomer.name}.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3 font-semibold">Date</th>
                            <th className="py-2 pr-3 font-semibold">Event &amp; Reason</th>
                            <th className="py-2 pr-3 font-semibold">Reference</th>
                            <th className="py-2 pr-3 text-right font-semibold">Points</th>
                            <th className="py-2 text-right font-semibold">Balance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                          {customerLoyaltyEntries.map((entry) => {
                            const isPositive = entry.pointsDelta >= 0;
                            return (
                              <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                                  {entry.timestamp.slice(0, 10)}
                                </td>
                                <td className="py-2.5 pr-3">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                                    {eventLabel[entry.type]}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {entry.reason}
                                  </div>
                                </td>
                                <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {entry.reference}
                                </td>
                                <td
                                  className={`py-2.5 pr-3 text-right font-bold whitespace-nowrap ${
                                    isPositive
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                  }`}
                                >
                                  {isPositive ? '+' : ''}
                                  {entry.pointsDelta} pts
                                </td>
                                <td className="py-2.5 text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                  {entry.balanceAfter.toLocaleString()} pts
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Order History */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-[#3097D1]" />
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">
                        Past POS Transactions ({customerOrders.length})
                      </h4>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {customerOrders.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">No transactions on record for this customer</p>
                    ) : (
                      customerOrders.map((tx) => (
                        <div
                          key={tx.id}
                          className="py-2.5 text-xs flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-bold font-mono text-slate-900 dark:text-slate-100">{tx.receiptNumber}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {new Date(tx.timestamp).toLocaleDateString()} · {tx.items.length} items · {tx.cashierName}
                            </div>
                          </div>
                          <div className="text-right tabular-nums">
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              {currency}{tx.total.toFixed(2)}
                            </div>
                            <div className="text-[11px] space-x-2">
                              {tx.loyaltyPointsRedeemed && tx.loyaltyPointsRedeemed > 0 && (
                                <span className="font-semibold text-rose-700 dark:text-rose-400">
                                  -{tx.loyaltyPointsRedeemed} redeemed
                                </span>
                              )}
                              {tx.loyaltyPointsEarned > 0 && (
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  +{tx.loyaltyPointsEarned} pts
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Returns & Credit Notes */}
                {customerReturns.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                      <RotateCcw className="w-4 h-4 text-rose-600" />
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">
                        Returns &amp; Refunds Log
                      </h4>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {customerReturns.map((ret) => (
                        <div
                          key={ret.id}
                          className="py-2.5 text-xs flex items-center justify-between"
                        >
                          <div>
                            <div className="font-bold font-mono text-rose-800 dark:text-rose-300">{ret.returnNumber}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Original: {ret.receiptNumber} · {new Date(ret.date).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="text-right tabular-nums">
                            <div className="font-bold text-rose-700 dark:text-rose-400">-{currency}{ret.totalRefundAmount.toFixed(2)}</div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {ret.refundMethod.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-12 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-slate-400">
                <Users className="w-10 h-10 mx-auto opacity-30 mb-2" />
                <p className="text-xs">Select a customer from the directory to view loyalty tracking</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GLOBAL LOYALTY POINTS AUDIT LEDGER */}
      {activeTab === 'ledger' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search customer, receipt number, or reason..."
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All Events' },
                  { id: 'earned', label: 'Earned' },
                  { id: 'redeemed', label: 'Redeemed' },
                  { id: 'bonus', label: 'Bonus' },
                  { id: 'adjusted', label: 'Adjusted' },
                  { id: 'reversed', label: 'Reversed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setLedgerTypeFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    ledgerTypeFilter === tab.id
                      ? 'bg-[#152c4d] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Event Type</th>
                  <th className="py-3 px-4 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold">Reason / Details</th>
                  <th className="py-3 px-4 font-semibold text-right">Points Delta</th>
                  <th className="py-3 px-4 font-semibold text-right">Cash Value</th>
                  <th className="py-3 px-4 font-semibold text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {filteredGlobalLedger.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      No loyalty point entries match your search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredGlobalLedger.map((entry) => {
                    const isPositive = entry.pointsDelta >= 0;
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {new Date(entry.timestamp).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setSelectedCustomerId(entry.customerId);
                              setActiveTab('directory');
                            }}
                            className="hover:text-[#3097D1] underline-offset-2 hover:underline text-left"
                          >
                            {entry.customerName}
                          </button>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                          {eventLabel[entry.type]}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {entry.reference}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                          {entry.reason}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-bold whitespace-nowrap ${
                            isPositive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {entry.pointsDelta} pts
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {currency}{entry.monetaryValue.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {entry.balanceAfter.toLocaleString()} pts
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LOYALTY PROGRAM CONFIGURATION RULES */}
      {activeTab === 'rules' && (
        <form
          onSubmit={handleSaveRules}
          className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Loyalty Earn, Redemption &amp; Tier Rules
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Changes apply immediately to POS checkout calculations and automatic customer tier upgrades.
              </p>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={rulesDraft.enabled}
                onChange={(e) => setRulesDraft({ ...rulesDraft, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#152c4d]"
              />
              <span>Loyalty Program Active at POS</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Base Earn Rate (Points per {currency}1 spent)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={rulesDraft.earnRatePerCurrency}
                onChange={(e) =>
                  setRulesDraft({ ...rulesDraft, earnRatePerCurrency: parseFloat(e.target.value) || 1 })
                }
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Redemption Value ({currency} per 1 Point)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={rulesDraft.pointRedemptionValue}
                onChange={(e) =>
                  setRulesDraft({ ...rulesDraft, pointRedemptionValue: parseFloat(e.target.value) || 0.05 })
                }
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block tabular-nums">
                100 points = {currency}{(100 * rulesDraft.pointRedemptionValue).toFixed(2)} POS discount
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Minimum Points to Redeem at POS
              </label>
              <input
                type="number"
                step="10"
                min="0"
                value={rulesDraft.minRedeemPoints}
                onChange={(e) =>
                  setRulesDraft({ ...rulesDraft, minRedeemPoints: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Max Order % Payable via Points
              </label>
              <input
                type="number"
                min="5"
                max="100"
                value={rulesDraft.maxRedeemPercentOfOrder}
                onChange={(e) =>
                  setRulesDraft({ ...rulesDraft, maxRedeemPercentOfOrder: parseInt(e.target.value, 10) || 100 })
                }
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                New Member Welcome Bonus (Points)
              </label>
              <input
                type="number"
                min="0"
                step="10"
                value={rulesDraft.welcomeBonusPoints}
                onChange={(e) =>
                  setRulesDraft({ ...rulesDraft, welcomeBonusPoints: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Tier Qualification Spend Thresholds &amp; Point Multipliers
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-4 font-semibold">Tier</th>
                    <th className="py-2 pr-4 font-semibold">Lifetime Spend Threshold ({currency})</th>
                    <th className="py-2 pr-4 font-semibold">Earn Multiplier</th>
                    <th className="py-2 font-semibold text-right">Points Earned per {currency}100 Checkout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {(['Bronze', 'Silver', 'Gold', 'Platinum'] as const).map((tier) => (
                    <tr key={tier}>
                      <td className="py-2.5 pr-4 font-bold">{tier}</td>
                      <td className="py-2.5 pr-4">
                        {tier === 'Bronze' ? (
                          <span className="text-slate-500">{currency}0 (Default)</span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={rulesDraft.tierThresholds[tier]}
                            onChange={(e) =>
                              setRulesDraft({
                                ...rulesDraft,
                                tierThresholds: {
                                  ...rulesDraft.tierThresholds,
                                  [tier]: parseFloat(e.target.value) || 0,
                                },
                              })
                            }
                            className="w-32 p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded font-mono"
                          />
                        )}
                      </td>
                      <td className="py-2.5 pr-4">
                        <input
                          type="number"
                          min="0.5"
                          step="0.25"
                          value={rulesDraft.tierMultipliers[tier]}
                          onChange={(e) =>
                            setRulesDraft({
                              ...rulesDraft,
                              tierMultipliers: {
                                ...rulesDraft.tierMultipliers,
                                [tier]: parseFloat(e.target.value) || 1,
                              },
                            })
                          }
                          className="w-24 p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded font-mono"
                        />
                      </td>
                      <td className="py-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                        {Math.floor(100 * rulesDraft.earnRatePerCurrency * rulesDraft.tierMultipliers[tier])} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              id="save-loyalty-rules-btn"
              type="submit"
              className="px-5 py-2.5 bg-[#152c4d] hover:bg-[#1e3d6b] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Loyalty Program Rules</span>
            </button>
          </div>
        </form>
      )}

      {/* --- ADJUST / REDEEM LOYALTY POINTS MODAL --- */}
      {isAdjustPointsOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-bold text-sm">Adjust or Redeem Loyalty Points</h3>
              <button onClick={() => setIsAdjustPointsOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdjustment} className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">{selectedCustomer.name}</div>
                  <div className="text-[11px] text-slate-500">{selectedCustomer.tier} Member</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-bold text-amber-600">{selectedCustomer.loyaltyPoints.toLocaleString()} pts</div>
                  <div className="text-[11px] text-slate-500">
                    {currency}{(selectedCustomer.loyaltyPoints * loyaltySettings.pointRedemptionValue).toFixed(2)} value
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustMode('credit')}
                  className={`py-2 px-3 rounded-lg font-semibold border flex items-center justify-center gap-1.5 ${
                    adjustMode === 'credit'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Credit Bonus</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode('redeem')}
                  className={`py-2 px-3 rounded-lg font-semibold border flex items-center justify-center gap-1.5 ${
                    adjustMode === 'redeem'
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span>Redeem / Deduct</span>
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Points Amount *
                </label>
                <input
                  id="crm-adjust-points-input"
                  type="number"
                  min="1"
                  max={adjustMode === 'redeem' ? selectedCustomer.loyaltyPoints : undefined}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block tabular-nums">
                  Cash equivalent: {currency}
                  {((parseInt(adjustAmount, 10) || 0) * loyaltySettings.pointRedemptionValue).toFixed(2)}
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Audit Reason / Reference Note
                </label>
                <input
                  id="crm-adjust-reason-input"
                  type="text"
                  placeholder={
                    adjustMode === 'credit'
                      ? 'e.g. Birthday reward or service recovery bonus'
                      : 'e.g. Manual voucher redemption at service desk'
                  }
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAdjustPointsOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="crm-submit-adjust-points-btn"
                  type="submit"
                  className="px-4 py-2 bg-[#152c4d] hover:bg-[#1e3d6b] text-white rounded-lg font-bold"
                >
                  {adjustMode === 'credit' ? 'Apply Credit' : 'Confirm Redemption'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD CUSTOMER MODAL --- */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-[#152c4d] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Enrol New Customer Account</h3>
              <button onClick={() => setIsAddCustomerOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jordan Hayes"
                  value={newCustForm.name}
                  onChange={(e) => setNewCustForm({ ...newCustForm, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+1 (555) 000-0000"
                  value={newCustForm.phone}
                  onChange={(e) => setNewCustForm({ ...newCustForm, phone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="jordan.hayes@example.com"
                  value={newCustForm.email}
                  onChange={(e) => setNewCustForm({ ...newCustForm, email: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Initial Tier</label>
                  <select
                    value={newCustForm.tier}
                    onChange={(e) => setNewCustForm({ ...newCustForm, tier: e.target.value as Customer['tier'] })}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="Bronze">Bronze (Standard)</option>
                    <option value="Silver">Silver</option>
                    <option value="Gold">Gold</option>
                    <option value="Platinum">Platinum</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Favorite Category</label>
                  <select
                    value={newCustForm.preferredCategory}
                    onChange={(e) => setNewCustForm({ ...newCustForm, preferredCategory: e.target.value })}
                    className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {['Groceries', 'Beverages', 'Pharma & Health', 'Electronics', 'Personal Care', 'Bakery'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/50 p-2.5 rounded-lg border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300 text-[11px]">
                New members receive <strong>{loyaltySettings.welcomeBonusPoints} Welcome Bonus Loyalty Points</strong> upon sign-up.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#152c4d] hover:bg-[#1e3d6b] text-white rounded-lg font-bold"
                >
                  Enrol Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- CAMPAIGN PROMO BLAST MODAL --- */}
      {isCampaignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-[#152c4d] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Dispatch Targeted Marketing Promotion</h3>
              <button onClick={() => setIsCampaignModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendCampaign} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Customer Audience</label>
                <div className="p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold flex justify-between">
                  <span>Filtered Members ({filteredCustomers.length} active recipients)</span>
                  <span className="text-[#3097D1]">Tier: {selectedTier}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Campaign Subject / Title</label>
                <input
                  type="text"
                  required
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">SMS &amp; Email Body</label>
                <textarea
                  rows={3}
                  required
                  value={campaignMessage}
                  onChange={(e) => setCampaignMessage(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCampaignModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#152c4d] hover:bg-[#1e3d6b] text-white rounded-lg font-bold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Broadcast</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- PRINTABLE CUSTOMER LEDGER STATEMENT MODAL --- */}
      {isStatementOpen && selectedCustomer && (() => {
        const customerDues = paymentDues.filter(
          (d) =>
            (d.type === 'sales_due' || d.type === 'sales_pdc') &&
            d.partyName.toLowerCase() === selectedCustomer.name.toLowerCase()
        );
        const outstandingBalance = customerDues
          .filter((d) => d.status !== 'Cleared')
          .reduce((s, d) => s + (d.amount - d.paidAmount), 0);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="bg-[#152c4d] text-white px-5 py-3.5 flex items-center justify-between">
                <h3 className="font-bold text-sm">Customer Ledger &amp; Account Statement</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Statement</span>
                  </button>
                  <button onClick={() => setIsStatementOpen(false)} className="text-slate-300 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div id="printable-statement" className="p-6 space-y-5 text-xs text-slate-800 bg-white">
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-base font-bold text-slate-900">{businessSettings.businessName}</div>
                    <div className="text-slate-500">{businessSettings.address}</div>
                    <div className="text-slate-500">Tax ID: {businessSettings.taxNumber}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-[#152c4d] uppercase">Statement of Account</div>
                    <div className="text-slate-500">Generated: {new Date().toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-400">Account Holder</div>
                    <div className="font-bold text-slate-900 text-sm">{selectedCustomer.name}</div>
                    <div className="text-slate-600">{selectedCustomer.phone} · {selectedCustomer.email}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Balance Due / Store Credit</div>
                    <div className="text-base font-bold text-rose-700">
                      Due: {currency}{outstandingBalance.toFixed(2)}
                    </div>
                    <div className="text-emerald-700 font-semibold">
                      Store Credit: {currency}{selectedCustomer.storeCredit.toFixed(2)}
                    </div>
                  </div>
                </div>

                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-300 text-[11px] uppercase text-slate-500">
                      <th className="py-2">Date</th>
                      <th className="py-2">Reference</th>
                      <th className="py-2">Type</th>
                      <th className="py-2 text-right">Debit / Billed</th>
                      <th className="py-2 text-right">Credit / Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {customerOrders.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2 font-mono">{tx.timestamp.slice(0, 10)}</td>
                        <td className="py-2 font-mono font-semibold">{tx.receiptNumber}</td>
                        <td className="py-2">POS Purchase ({tx.items.length} items)</td>
                        <td className="py-2 text-right">{currency}{tx.total.toFixed(2)}</td>
                        <td className="py-2 text-right text-emerald-700">{currency}{tx.total.toFixed(2)}</td>
                      </tr>
                    ))}
                    {customerDues.map((due) => (
                      <tr key={due.id}>
                        <td className="py-2 font-mono">{due.dueDate}</td>
                        <td className="py-2 font-mono font-semibold">{due.referenceNo}</td>
                        <td className="py-2">Invoice Receivable ({due.status})</td>
                        <td className="py-2 text-right">{currency}{due.amount.toFixed(2)}</td>
                        <td className="py-2 text-right text-emerald-700">{currency}{due.paidAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                    {customerReturns.map((ret) => (
                      <tr key={ret.id}>
                        <td className="py-2 font-mono">{ret.date.slice(0, 10)}</td>
                        <td className="py-2 font-mono font-semibold">{ret.returnNumber}</td>
                        <td className="py-2">Credit Note / Return ({ret.receiptNumber})</td>
                        <td className="py-2 text-right">-</td>
                        <td className="py-2 text-right text-rose-700">-{currency}{ret.totalRefundAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="pt-3 border-t border-slate-200 flex justify-between text-slate-500 text-[11px] tabular-nums">
                  <span>Total Lifetime Billed: {currency}{selectedCustomer.totalSpent.toFixed(2)}</span>
                  <span>Loyalty Points Balance: {selectedCustomer.loyaltyPoints} pts</span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
