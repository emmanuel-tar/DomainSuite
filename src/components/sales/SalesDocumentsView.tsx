import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { SalesDocument, SalesDocumentItem } from '../../types';
import {
  FileText,
  Plus,
  Printer,
  CheckCircle2,
  ArrowRight,
  X,
  Search,
} from 'lucide-react';

export const SalesDocumentsView: React.FC = () => {
  const {
    salesDocuments,
    transactions,
    products,
    customers,
    activeBranchId,
    businessSettings,
    createSalesDocument,
    convertDraftToSale,
  } = useStore();

  const [filterType, setFilterType] = useState<'All' | 'Final Invoice' | 'Quotation' | 'Draft'>('All');
  const [search, setSearch] = useState('');
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<SalesDocument | null>(null);

  const [form, setForm] = useState({
    docType: 'Quotation' as 'Draft' | 'Quotation' | 'Final Invoice',
    customerId: customers[0]?.id || '',
    selectedSku: products[0]?.sku || '',
    qty: 1,
    notes: '',
  });

  // Merge finalized POS transactions with explicit salesDocuments for unified invoice register
  const unifiedDocs: SalesDocument[] = [
    ...salesDocuments,
    ...transactions.map((t) => ({
      id: t.id,
      docNumber: t.receiptNumber,
      docType: 'Final Invoice' as const,
      branchId: t.branchId,
      customerId: t.customerId,
      customerName: t.customerName || 'Walk-In Customer',
      date: t.timestamp.slice(0, 10),
      items: t.items.map((it) => ({
        sku: it.sku,
        name: it.name,
        quantity: it.quantity,
        unitPrice: it.price,
        taxRate: it.taxRate,
        total: it.total,
      })),
      subtotal: t.subtotal,
      taxAmount: t.taxAmount,
      discountAmount: t.discountAmount,
      total: t.total,
      paymentStatus: 'Paid' as const,
      notes: t.notes,
    })),
  ];

  const filtered = unifiedDocs.filter((d) => {
    const matchType = filterType === 'All' || d.docType === filterType;
    const matchQuery =
      d.docNumber.toLowerCase().includes(search.toLowerCase()) ||
      d.customerName.toLowerCase().includes(search.toLowerCase());
    return matchType && matchQuery;
  });

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === form.customerId);
    const prod = products.find((p) => p.sku === form.selectedSku) || products[0];
    if (!prod) return;

    const lineTotal = Number((prod.price * form.qty).toFixed(2));
    const taxAmt = Number((lineTotal * prod.taxRate).toFixed(2));
    const item: SalesDocumentItem = {
      sku: prod.sku,
      name: prod.name,
      quantity: form.qty,
      unitPrice: prod.price,
      taxRate: prod.taxRate,
      total: lineTotal,
    };

    createSalesDocument({
      docType: form.docType,
      branchId: activeBranchId,
      customerId: cust?.id,
      customerName: cust?.name || 'Walk-In Customer',
      date: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      items: [item],
      subtotal: lineTotal,
      taxAmount: taxAmt,
      discountAmount: 0,
      total: Number((lineTotal + taxAmt).toFixed(2)),
      paymentStatus: form.docType === 'Final Invoice' ? 'Paid' : 'Due',
      notes: form.notes,
    });
    setIsNewOpen(false);
  };

  return (
    <div className="flex-1 p-6 space-y-5 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Sales Invoices, Quotations &amp; Drafts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create sales quotations, convert drafts to finalized invoices, and print A4 tax invoices
          </p>
        </div>
        <button
          onClick={() => setIsNewOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>New Quote / Draft</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800 w-fit">
          {(['All', 'Final Invoice', 'Quotation', 'Draft'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filterType === t
                  ? 'bg-[#3097D1] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search invoice # or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:text-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-3 px-4 font-semibold">Doc No.</th>
              <th className="py-3 px-4 font-semibold">Type</th>
              <th className="py-3 px-4 font-semibold">Date</th>
              <th className="py-3 px-4 font-semibold">Customer</th>
              <th className="py-3 px-4 font-semibold text-right">Total</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                  {doc.docNumber}
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{doc.docType}</td>
                <td className="py-3 px-4 text-slate-500 tabular-nums">{doc.date}</td>
                <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                  {doc.customerName}
                </td>
                <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {businessSettings.currencySymbol}
                  {doc.total.toFixed(2)}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`font-semibold ${
                      doc.paymentStatus === 'Paid' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {doc.paymentStatus}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    onClick={() => setPreviewDoc(doc)}
                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Printer className="w-3 h-3" />
                    <span>A4 Invoice</span>
                  </button>
                  {doc.docType !== 'Final Invoice' && (
                    <button
                      onClick={() => convertDraftToSale(doc.id)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <ArrowRight className="w-3 h-3" />
                      <span>Convert to Sale</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Draft / Quote Modal */}
      {isNewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Create Quotation or Draft</h3>
              <button onClick={() => setIsNewOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDoc} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Type</label>
                  <select
                    value={form.docType}
                    onChange={(e) => setForm({ ...form, docType: e.target.value as 'Draft' | 'Quotation' | 'Final Invoice' })}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                  >
                    <option value="Quotation">Quotation</option>
                    <option value="Draft">Draft</option>
                    <option value="Final Invoice">Direct Invoice</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Customer</label>
                  <select
                    value={form.customerId}
                    onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Product</label>
                <select
                  value={form.selectedSku}
                  onChange={(e) => setForm({ ...form, selectedSku: e.target.value })}
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.sku}>
                      {p.name} ({businessSettings.currencySymbol}{p.price.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={form.qty}
                  onChange={(e) => setForm({ ...form, qty: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Terms or delivery instructions..."
                  className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 rounded-lg font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#3097D1] text-white rounded-lg font-semibold"
                >
                  Save Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable A4 Tax Invoice Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl overflow-hidden text-slate-900">
            <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-400" />
                A4 Tax Invoice Preview — {previewDoc.docNumber}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded text-xs font-semibold flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print (Windows Spooler)</span>
                </button>
                <button onClick={() => setPreviewDoc(null)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div id="printable-invoice" className="p-8 space-y-6 text-xs">
              <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{businessSettings.businessName}</h2>
                  <p className="text-slate-600">{businessSettings.address}</p>
                  <p className="text-slate-600">
                    {businessSettings.phone} · Tax ID: {businessSettings.taxNumber}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-base font-bold uppercase text-[#3097D1]">{previewDoc.docType}</div>
                  <div className="font-mono font-bold text-slate-900">{previewDoc.docNumber}</div>
                  <div className="text-slate-500">Date: {previewDoc.date}</div>
                </div>
              </div>

              <div className="flex justify-between">
                <div>
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Bill To</div>
                  <div className="font-bold text-sm text-slate-900">{previewDoc.customerName}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-500 uppercase text-[10px]">Payment Status</div>
                  <div className="font-bold text-slate-900">{previewDoc.paymentStatus}</div>
                </div>
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-slate-600">
                    <th className="py-2 font-semibold">Item / SKU</th>
                    <th className="py-2 font-semibold text-right">Qty</th>
                    <th className="py-2 font-semibold text-right">Unit Price</th>
                    <th className="py-2 font-semibold text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewDoc.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2">
                        <div className="font-semibold text-slate-900">{it.name}</div>
                        <div className="font-mono text-[10px] text-slate-500">{it.sku}</div>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">{it.quantity}</td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {businessSettings.currencySymbol}
                        {it.unitPrice.toFixed(2)}
                      </td>
                      <td className="py-2 text-right font-mono font-semibold tabular-nums">
                        {businessSettings.currencySymbol}
                        {it.total.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end border-t border-slate-200 pt-4">
                <div className="w-56 space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-mono tabular-nums">
                      {businessSettings.currencySymbol}
                      {previewDoc.subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Tax:</span>
                    <span className="font-mono tabular-nums">
                      {businessSettings.currencySymbol}
                      {previewDoc.taxAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 border-t border-slate-200 pt-1.5">
                    <span>Grand Total:</span>
                    <span className="font-mono tabular-nums">
                      {businessSettings.currencySymbol}
                      {previewDoc.total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 text-center text-[11px] text-slate-500">
                {businessSettings.receiptFooter}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
