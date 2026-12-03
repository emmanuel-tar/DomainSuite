import React, { useState } from 'react';
import { Transaction } from '../../types';
import { useStore } from '../../context/StoreContext';
import {
  printEscPosReceipt,
  triggerCashDrawerKick,
  isThermalPrinterConnected,
} from '../../utils/windowsHardware';
import {
  Printer,
  Mail,
  Smartphone,
  CheckCircle2,
  X,
  Share2,
  QrCode,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ReceiptModalProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ transaction, onClose }) => {
  const {
    currentBranch,
    businessSettings,
    registerPrinterMappings,
    activeRegisterId,
    addNotification,
  } = useStore();
  const [digitalMode, setDigitalMode] = useState<'sms' | 'email' | null>(null);
  const [digitalInput, setDigitalInput] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!transaction) return null;

  const currency = businessSettings.currencySymbol || '$';
  const activeRegMapping =
    registerPrinterMappings.find((r) => r.registerId === activeRegisterId) ||
    registerPrinterMappings[0];

  const handlePrint = () => {
    window.print();
  };

  const handleEscPosPrint = async () => {
    const lines = [
      businessSettings.businessName.toUpperCase(),
      currentBranch.name,
      currentBranch.address,
      `Tel: ${businessSettings.phone} | Tax: ${businessSettings.taxNumber}`,
      '--------------------------------',
      `Receipt: ${transaction.receiptNumber}`,
      `Date: ${new Date(transaction.timestamp).toLocaleString()}`,
      `Cashier: ${transaction.cashierName}`,
      `Customer: ${transaction.customerName || 'Walk-In Guest'}`,
      '--------------------------------',
      ...transaction.items.map(
        (it) => `${it.quantity}x ${it.name.slice(0, 18).padEnd(18, ' ')} ${currency}${it.total.toFixed(2)}`
      ),
      '--------------------------------',
      `Subtotal: ${currency}${transaction.subtotal.toFixed(2)}`,
      `Discount: -${currency}${transaction.discountAmount.toFixed(2)}`,
      `Tax:      ${currency}${transaction.taxAmount.toFixed(2)}`,
      `TOTAL:    ${currency}${transaction.total.toFixed(2)}`,
      ...(transaction.loyaltyPointsRedeemed
        ? [`Points Redeemed: -${transaction.loyaltyPointsRedeemed} pts`]
        : []),
      ...(transaction.loyaltyPointsEarned > 0
        ? [`Points Earned:   +${transaction.loyaltyPointsEarned} pts`]
        : []),
      ...(transaction.loyaltyPointsBalanceAfter !== undefined
        ? [`Member Balance:   ${transaction.loyaltyPointsBalanceAfter} pts`]
        : []),
      '--------------------------------',
      businessSettings.receiptFooter,
    ];
    const res = await printEscPosReceipt(lines);
    if (!res.ok) {
      addNotification('Thermal Printer Notice', res.message, 'info');
      window.print();
    } else {
      addNotification('ESC/POS Receipt Printed', res.message, 'success');
    }
  };

  const handleKickDrawer = async () => {
    const res = await triggerCashDrawerKick();
    addNotification('Cash Drawer', res.message, res.ok ? 'success' : 'warning');
  };

  const handleSendDigital = (e: React.FormEvent) => {
    e.preventDefault();
    if (!digitalInput) return;
    setSentSuccess(true);
    addNotification('Receipt Dispatched', `Digital e-Receipt delivered to ${digitalInput}.`, 'success');
    setTimeout(() => {
      setSentSuccess(false);
      setDigitalMode(null);
      setDigitalInput('');
    }, 2500);
  };

  const handleCelebration = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200">
        {/* Header Actions */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm tracking-wide">Transaction Approved</span>
          </div>
          <button
            id="close-receipt-btn"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Thermal Receipt Area */}
        <div className="p-6 bg-slate-50 overflow-y-auto max-h-[60vh]">
          <div
            id="printable-receipt"
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs font-mono text-xs text-slate-800 space-y-4"
          >
            {/* Store Header */}
            <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-4">
              <h2 className="font-bold text-sm uppercase tracking-wider text-slate-900">
                {businessSettings.businessName}
              </h2>
              <p className="text-[11px] font-semibold text-slate-700">{currentBranch.name}</p>
              <p className="text-[11px] text-slate-500">{currentBranch.address}</p>
              <p className="text-[11px] text-slate-500">Tel: {businessSettings.phone || currentBranch.phone}</p>
              <div className="text-[10px] text-slate-400 mt-2">
                Tax Reg: {businessSettings.taxNumber} | {activeRegMapping ? `${activeRegMapping.registerId} (${activeRegMapping.paperWidthMm}mm)` : 'Terminal #01'}
              </div>
              {activeRegMapping && (
                <div className="text-[10px] text-slate-500">
                  Printer: {activeRegMapping.printerName}
                </div>
              )}
            </div>

            {/* Meta details */}
            <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-3">
              <div>
                <span>Receipt: </span>
                <span className="font-bold text-slate-900">{transaction.receiptNumber}</span>
              </div>
              <div className="text-right">
                <span>Date: </span>
                <span>{new Date(transaction.timestamp).toLocaleString()}</span>
              </div>
              <div>
                <span>Cashier: </span>
                <span>{transaction.cashierName}</span>
              </div>
              <div className="text-right">
                <span>Customer: </span>
                <span>{transaction.customerName || 'Walk-In Guest'}</span>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
              <div className="grid grid-cols-12 font-bold text-slate-900 text-[11px]">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-4 text-right">Price</span>
              </div>
              {transaction.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 text-[11px]">
                  <div className="col-span-6 pr-1 truncate font-sans font-medium text-slate-800">
                    {item.name}
                    {item.discountPercent > 0 && (
                      <span className="text-[10px] text-emerald-600 block">
                        (Disc -{item.discountPercent}%)
                      </span>
                    )}
                  </div>
                  <div className="col-span-2 text-center text-slate-600">{item.quantity}x</div>
                  <div className="col-span-4 text-right font-semibold text-slate-900">
                    ${item.total.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="space-y-1 text-[11px] text-slate-700 border-b border-dashed border-slate-300 pb-3">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${transaction.subtotal.toFixed(2)}</span>
              </div>
              {transaction.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discounts Applied:</span>
                  <span>-${transaction.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Tax / VAT:</span>
                <span>${transaction.taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                <span>TOTAL PAID:</span>
                <span>${transaction.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Method Breakdown */}
            <div className="text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-3 space-y-1">
              <span className="font-bold text-slate-700 block">Tender Details:</span>
              {transaction.payments.map((p, i) => (
                <div key={i} className="flex justify-between">
                  <span className="uppercase">{p.method.replace('_', ' ')}</span>
                  <span className="font-semibold">${p.amount.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Loyalty Points summary */}
            {(transaction.loyaltyPointsEarned > 0 || (transaction.loyaltyPointsRedeemed || 0) > 0) && (
              <div className="bg-amber-50 p-2.5 rounded text-amber-950 text-[11px] border border-amber-200 space-y-1 tabular-nums">
                {(transaction.loyaltyPointsRedeemed || 0) > 0 && (
                  <div className="flex justify-between text-rose-800 font-semibold">
                    <span>Points Redeemed:</span>
                    <span>-{transaction.loyaltyPointsRedeemed} pts</span>
                  </div>
                )}
                {transaction.loyaltyPointsEarned > 0 && (
                  <div className="flex justify-between text-emerald-800 font-semibold">
                    <span>Points Earned:</span>
                    <span>+{transaction.loyaltyPointsEarned} pts</span>
                  </div>
                )}
                {transaction.loyaltyPointsBalanceAfter !== undefined && (
                  <div className="flex justify-between font-bold border-t border-amber-200/80 pt-1">
                    <span>Updated Loyalty Balance:</span>
                    <span>{transaction.loyaltyPointsBalanceAfter.toLocaleString()} pts</span>
                  </div>
                )}
              </div>
            )}

            {/* Barcode & Thank You */}
            <div className="text-center pt-2 space-y-2">
              <div className="flex justify-center">
                {/* Visual Barcode simulation */}
                <div className="flex items-center gap-[2px] h-8 px-4 bg-slate-100 rounded">
                  {[4, 2, 6, 1, 5, 2, 4, 1, 3, 5, 2, 6, 2, 4, 3, 1, 5, 2, 4].map((h, i) => (
                    <div key={i} className="bg-slate-800 w-[2px]" style={{ height: `${h * 4 + 10}px` }}></div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-slate-400">Scan for online e-Receipt or Returns</p>
              <p className="text-[11px] font-sans font-medium text-slate-600">
                {businessSettings.receiptFooter}
              </p>
            </div>
          </div>
        </div>

        {/* Digital Delivery Section */}
        {digitalMode && (
          <div className="px-6 py-3 bg-indigo-50 border-t border-indigo-100">
            <form onSubmit={handleSendDigital} className="flex gap-2">
              <input
                id="digital-receipt-input"
                type={digitalMode === 'email' ? 'email' : 'tel'}
                placeholder={digitalMode === 'email' ? 'customer@example.com' : '+1 (555) 000-0000'}
                value={digitalInput}
                onChange={(e) => setDigitalInput(e.target.value)}
                required
                className="flex-1 px-3 py-1.5 text-xs bg-white rounded-lg border border-indigo-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="submit"
                id="send-digital-receipt-btn"
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 shadow-xs"
              >
                Send
              </button>
            </form>
            {sentSuccess && (
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">Receipt dispatched successfully!</p>
            )}
          </div>
        )}

        {/* Modal Footer Controls */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              id="print-receipt-btn"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Windows Print</span>
            </button>

            {isThermalPrinterConnected() && (
              <>
                <button
                  onClick={handleEscPosPrint}
                  className="flex items-center gap-1 px-2.5 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-xl text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>ESC/POS</span>
                </button>
                <button
                  onClick={handleKickDrawer}
                  className="flex items-center gap-1 px-2.5 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl text-xs font-bold"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Drawer</span>
                </button>
              </>
            )}

            <button
              id="email-receipt-btn"
              onClick={() => setDigitalMode(digitalMode === 'email' ? null : 'email')}
              className="flex items-center gap-1 px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>

            <button
              id="sms-receipt-btn"
              onClick={() => setDigitalMode(digitalMode === 'sms' ? null : 'sms')}
              className="flex items-center gap-1 px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>SMS</span>
            </button>
          </div>

          <button
            id="new-sale-btn"
            onClick={onClose}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
          >
            Start Next Sale
          </button>
        </div>
      </div>
    </div>
  );
};
