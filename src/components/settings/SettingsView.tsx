import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { ThemePreset } from '../../types';
import {
  connectWindowsThermalPrinter,
  pairWebUsbPrinter,
  isThermalPrinterConnected,
  printEscPosReceipt,
  triggerCashDrawerKick,
} from '../../utils/windowsHardware';
import { INITIAL_BRANCHES } from '../../data/mockData';
import { usePWAInstall } from '../../utils/usePWAInstall';
import {
  Settings,
  Save,
  Monitor,
  Printer,
  Percent,
  Plus,
  Trash2,
  Moon,
  Sun,
  Download,
  CloudUpload,
  CheckCircle2,
  Terminal,
  RefreshCw,
  Usb,
  Cable,
  Store,
} from 'lucide-react';

interface SystemInfo {
  platform: string;
  osLabel: string;
  arch: string;
  hostname: string;
  nodeVersion: string;
  port: number;
  lanUrls: string[];
  aiConfigured: boolean;
}

export const SettingsView: React.FC = () => {
  const {
    businessSettings,
    updateBusinessSettings,
    taxRates,
    addTaxRate,
    deleteTaxRate,
    syncServerBackup,
    addNotification,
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
    activeBranchId,
  } = useStore();

  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [form, setForm] = useState(businessSettings);
  const [newTaxName, setNewTaxName] = useState('');
  const [newTaxRate, setNewTaxRate] = useState<number>(5);
  const [printerConnected, setPrinterConnected] = useState<boolean>(isThermalPrinterConnected());
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);

  // Custom Printer Port & New Register Form States
  const [showCustomPrinterForm, setShowCustomPrinterForm] = useState(false);
  const [customPrinterName, setCustomPrinterName] = useState('');
  const [customPrinterPort, setCustomPrinterPort] = useState('COM3');
  const [customPaperWidth, setCustomPaperWidth] = useState<58 | 80 | 210>(80);

  const [showAddRegisterForm, setShowAddRegisterForm] = useState(false);
  const [newRegisterId, setNewRegisterId] = useState('REG-DWT-03');
  const [newRegisterName, setNewRegisterName] = useState('');
  const [newRegisterBranchId, setNewRegisterBranchId] = useState(activeBranchId);
  const [newRegisterPrinterId, setNewRegisterPrinterId] = useState(discoveredPrinters[0]?.id || '');

  useEffect(() => {
    fetch('/api/system/info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setSysInfo(data as SystemInfo);
      })
      .catch(() => {});
  }, []);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessSettings(form);
  };

  const handleConnectPrinter = async () => {
    const res = await connectWindowsThermalPrinter(9600);
    setPrinterConnected(isThermalPrinterConnected());
    addNotification('Windows Thermal Printer', res.message, res.ok ? 'success' : 'warning');
    if (res.ok) {
      await scanLocalPrinters();
    }
  };

  const handlePairUsbPrinter = async () => {
    const res = await pairWebUsbPrinter();
    addNotification('USB Hardware Printer', res.message, res.ok ? 'success' : 'warning');
    if (res.ok) {
      await scanLocalPrinters();
    }
  };

  const handleAddCustomPrinter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrinterName.trim() || !customPrinterPort.trim()) return;
    addCustomHardwarePrinter({
      name: customPrinterName.trim(),
      connectionType: 'Custom Port',
      portOrQueue: customPrinterPort.trim(),
      driver: 'Custom Windows / Network Queue',
      status: 'ready',
      paperWidthMm: customPaperWidth,
    });
    setCustomPrinterName('');
    setShowCustomPrinterForm(false);
  };

  const handleAddRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRegisterId.trim() || !newRegisterName.trim()) return;
    const chosenPrinter =
      discoveredPrinters.find((p) => p.id === newRegisterPrinterId) || discoveredPrinters[0];
    if (!chosenPrinter) return;

    saveRegisterPrinterMapping({
      registerId: newRegisterId.trim().toUpperCase(),
      registerName: newRegisterName.trim(),
      branchId: newRegisterBranchId,
      printerId: chosenPrinter.id,
      printerName: chosenPrinter.name,
      connectionType: chosenPrinter.connectionType,
      portOrQueue: chosenPrinter.portOrQueue,
      paperWidthMm: chosenPrinter.paperWidthMm,
      autoPrintOnCheckout: true,
      autoKickCashDrawer: true,
    });
    setNewRegisterName('');
    setNewRegisterId(`REG-${Math.floor(100 + Math.random() * 899)}`);
    setShowAddRegisterForm(false);
  };

  const handleTestReceipt = async () => {
    const res = await printEscPosReceipt([
      businessSettings.businessName,
      '--------------------------------',
      'WINDOWS ESC/POS PRINTER TEST',
      `Date: ${new Date().toLocaleString()}`,
      'Status: READY FOR CHECKOUT',
      '--------------------------------',
      businessSettings.receiptFooter,
    ]);
    addNotification('ESC/POS Test', res.message, res.ok ? 'success' : 'info');
  };

  const handleKickDrawer = async () => {
    const res = await triggerCashDrawerKick();
    addNotification('Cash Drawer', res.message, res.ok ? 'success' : 'warning');
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Business Settings, Taxes &amp; Windows OS Setup
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure store identity, invoice numbering, tax rates, theme appearance &amp; Windows POS hardware
          </p>
        </div>
        <button
          onClick={syncServerBackup}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#152c4d] hover:bg-[#1d3b64] text-white rounded-lg text-xs font-semibold w-fit"
        >
          <CloudUpload className="w-4 h-4" />
          <span>Sync Multi-Terminal Backup</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Business Profile & Appearance */}
        <form
          onSubmit={handleSaveSettings}
          className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#3097D1]" />
              <span>Business &amp; Invoice Profile</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                const nextDark = !form.darkMode;
                setForm({ ...form, darkMode: nextDark });
                updateBusinessSettings({ darkMode: nextDark });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {form.darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span>{form.darkMode ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Business Name</label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tax / VAT Number</label>
              <input
                type="text"
                value={form.taxNumber}
                onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Currency Symbol</label>
              <input
                type="text"
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Store Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Receipt Footer Message</label>
            <textarea
              rows={2}
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Theme Preset</label>
            <div className="flex flex-wrap gap-2">
              {(['blue', 'indigo', 'emerald', 'slate'] as ThemePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setForm({ ...form, themePreset: preset });
                    updateBusinessSettings({ themePreset: preset });
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-semibold capitalize ${
                    form.themePreset === preset
                      ? 'bg-[#3097D1] text-white border-[#3097D1]'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>

        {/* Right: Tax Rates + Windows OS Compatibility & Hardware */}
        <div className="lg:col-span-5 space-y-5">
          {/* Windows OS Compatibility & Hardware Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Monitor className="w-4 h-4 text-[#3097D1]" />
              <span>Windows 10 / 11 Desktop &amp; POS Hardware</span>
            </h2>

            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Host Environment:</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-white">
                  {sysInfo ? `${sysInfo.osLabel} (${sysInfo.arch})` : 'Browser / Windows Ready'}
                </span>
              </div>
              {sysInfo && sysInfo.lanUrls.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">LAN Terminal URL:</span>
                  <span className="font-mono font-semibold text-[#3097D1]">{sysInfo.lanUrls[0]}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Thermal Printer (COM/USB):</span>
                <span className={printerConnected ? 'text-emerald-700 font-semibold' : 'text-slate-600 dark:text-slate-300'}>
                  {printerConnected ? 'Connected' : 'Standby (Spooler Ready)'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {isInstallable && !isInstalled && (
                <button
                  onClick={install}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install Windows App</span>
                </button>
              )}
              {isInstalled && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Running as Standalone App
                </span>
              )}
              <button
                onClick={handleConnectPrinter}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Pair COM Thermal Printer</span>
              </button>
              <button
                onClick={handleTestReceipt}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-lg font-semibold"
              >
                Test Receipt
              </button>
              <button
                onClick={handleKickDrawer}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-lg font-semibold"
              >
                Kick Cash Drawer
              </button>
            </div>

            <div className="p-3 bg-slate-900 text-slate-200 rounded-lg font-mono text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 text-sky-400 font-semibold">
                <Terminal className="w-3.5 h-3.5" />
                <span>Windows 10/11 Launch Commands</span>
              </div>
              <div>1. Double-click windows\start-retailman.bat</div>
              <div>2. Or PowerShell: .\windows\setup-windows.ps1</div>
              <div>3. Electron Desktop: npm run desktop:win</div>
            </div>
          </div>

          {/* Tax Rates Configuration */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Percent className="w-4 h-4 text-[#3097D1]" />
              <span>Tax Rates</span>
            </h2>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {taxRates.map((tr) => (
                <div key={tr.id} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{tr.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {tr.ratePercent}%
                    </span>
                    <button
                      onClick={() => deleteTaxRate(tr.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      aria-label="Delete tax rate"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                placeholder="Tax name (e.g. City VAT)"
                value={newTaxName}
                onChange={(e) => setNewTaxName(e.target.value)}
                className="flex-1 p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg"
              />
              <input
                type="number"
                step="0.5"
                value={newTaxRate}
                onChange={(e) => setNewTaxRate(parseFloat(e.target.value) || 0)}
                className="w-20 p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newTaxName) return;
                  addTaxRate({ name: newTaxName, ratePercent: newTaxRate });
                  setNewTaxName('');
                }}
                className="px-3 py-2 bg-[#3097D1] text-white rounded-lg font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Section: Local Hardware Printer Scanner & POS Register Default Printer Mappings */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-5 text-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Printer className="w-4 h-4 text-[#3097D1]" />
              <span>Local Hardware Printer Scanner &amp; POS Register Mappings</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Scan Windows Print Spooler, CUPS queues, COM/Serial ESC/POS ports, and USB devices, then assign default receipt printers per POS register
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="scan-local-printers-btn"
              type="button"
              onClick={scanLocalPrinters}
              disabled={isScanningPrinters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanningPrinters ? 'animate-spin' : ''}`} />
              <span>{isScanningPrinters ? 'Scanning Hardware...' : 'Scan Local Printers'}</span>
            </button>

            <button
              type="button"
              onClick={handleConnectPrinter}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold"
            >
              <Cable className="w-3.5 h-3.5 text-[#5cc0ff]" />
              <span>Pair COM / Serial</span>
            </button>

            <button
              type="button"
              onClick={handlePairUsbPrinter}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg font-semibold border border-slate-200 dark:border-slate-700"
            >
              <Usb className="w-3.5 h-3.5 text-[#3097D1]" />
              <span>Pair USB Printer</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCustomPrinterForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg font-semibold border border-slate-200 dark:border-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Queue / IP</span>
            </button>
          </div>
        </div>

        {lastPrinterScanNote && (
          <div className="p-3 bg-sky-50 dark:bg-slate-800/80 border border-sky-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2">
            <span>{lastPrinterScanNote}</span>
            <span className="font-mono text-[11px] font-semibold text-[#3097D1] shrink-0">
              {discoveredPrinters.length} available target(s)
            </span>
          </div>
        )}

        {/* Custom UNC / COM / TCP/IP Printer Registration Form */}
        {showCustomPrinterForm && (
          <form
            onSubmit={handleAddCustomPrinter}
            className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Printer Display Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Epson TM-T88VI Front Counter"
                value={customPrinterName}
                onChange={(e) => setCustomPrinterName(e.target.value)}
                className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Windows Port / UNC Share / IP *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. COM3, \\POS-PC\TM88, or 192.168.1.50:9100"
                value={customPrinterPort}
                onChange={(e) => setCustomPrinterPort(e.target.value)}
                className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Paper Width
              </label>
              <select
                value={customPaperWidth}
                onChange={(e) => setCustomPaperWidth(Number(e.target.value) as 58 | 80 | 210)}
                className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg"
              >
                <option value={80}>80mm Thermal</option>
                <option value={58}>58mm Kiosk</option>
                <option value={210}>A4 (210mm)</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <button
                type="submit"
                className="w-full py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold"
              >
                Add Queue
              </button>
            </div>
          </form>
        )}

        {/* Discovered Hardware Printers Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 dark:text-slate-200">
              Discovered Local &amp; Spooler Printers ({discoveredPrinters.length})
            </h3>
            <span className="text-[11px] text-slate-400">
              Active Register: <strong className="text-slate-700 dark:text-slate-200 font-mono">{activeRegisterId}</strong>
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Printer Name</th>
                  <th className="py-2.5 px-3">Interface</th>
                  <th className="py-2.5 px-3">Port / Queue</th>
                  <th className="py-2.5 px-3">Paper</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Quick Assign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {discoveredPrinters.map((prt) => (
                  <tr key={prt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                      {prt.name}
                      {prt.isDefaultOS && (
                        <span className="ml-2 text-[10px] font-bold text-[#3097D1]">OS Default</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{prt.connectionType}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400">{prt.portOrQueue}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {prt.paperWidthMm === 210 ? 'A4' : `${prt.paperWidthMm}mm`}
                    </td>
                    <td className="py-2.5 px-3 font-semibold capitalize">
                      <span
                        className={
                          prt.status === 'offline'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {prt.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const targetReg = registerPrinterMappings.find(
                            (r) => r.registerId === activeRegisterId
                          );
                          if (!targetReg) return;
                          saveRegisterPrinterMapping({
                            ...targetReg,
                            printerId: prt.id,
                            printerName: prt.name,
                            connectionType: prt.connectionType,
                            portOrQueue: prt.portOrQueue,
                            paperWidthMm: prt.paperWidthMm,
                          });
                        }}
                        className="px-2.5 py-1 bg-slate-900 dark:bg-[#3097D1] text-white rounded-md text-[11px] font-semibold hover:opacity-90"
                      >
                        Map to {activeRegisterId}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* POS Register -> Default Receipt Printer Mapping Table */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Store className="w-4 h-4 text-[#3097D1]" />
                <span>POS Register Default Receipt Printer Mappings</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Define which hardware receipt printer, roll width, and cash drawer behavior each till uses by default
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddRegisterForm((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#152c4d] hover:bg-[#1d3b64] text-white rounded-lg font-semibold w-fit"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add POS Register</span>
            </button>
          </div>

          {showAddRegisterForm && (
            <form
              onSubmit={handleAddRegister}
              className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Register ID *
                </label>
                <input
                  type="text"
                  required
                  value={newRegisterId}
                  onChange={(e) => setNewRegisterId(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Register Label *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Garden Center Counter"
                  value={newRegisterName}
                  onChange={(e) => setNewRegisterName(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Branch Location
                </label>
                <select
                  value={newRegisterBranchId}
                  onChange={(e) => setNewRegisterBranchId(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg"
                >
                  {INITIAL_BRANCHES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name.split(' - ')[0]} ({b.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Default Printer
                </label>
                <select
                  value={newRegisterPrinterId}
                  onChange={(e) => setNewRegisterPrinterId(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg"
                >
                  {discoveredPrinters.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full py-2 bg-[#3097D1] hover:bg-[#2580b5] text-white rounded-lg font-semibold"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">POS Register &amp; Branch</th>
                  <th className="py-2.5 px-3">Default Receipt Printer</th>
                  <th className="py-2.5 px-3">Roll Width</th>
                  <th className="py-2.5 px-3 text-center">Auto-Print</th>
                  <th className="py-2.5 px-3 text-center">Kick Drawer</th>
                  <th className="py-2.5 px-3 text-right">Terminal / Test</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {registerPrinterMappings.map((mapping) => {
                  const branch = INITIAL_BRANCHES.find((b) => b.id === mapping.branchId);
                  const isActiveTerminal = mapping.registerId === activeRegisterId;
                  return (
                    <tr
                      key={mapping.registerId}
                      className={
                        isActiveTerminal
                          ? 'bg-sky-50/50 dark:bg-slate-800/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {mapping.registerId}
                          </span>
                          {isActiveTerminal && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                              This Terminal
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {mapping.registerName}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {branch ? `${branch.name.split(' - ')[0]} (${branch.code})` : mapping.branchId}
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Default printer for ${mapping.registerName}`}
                          value={mapping.printerId}
                          onChange={(e) => {
                            const selected = discoveredPrinters.find((p) => p.id === e.target.value);
                            if (!selected) return;
                            saveRegisterPrinterMapping({
                              ...mapping,
                              printerId: selected.id,
                              printerName: selected.name,
                              connectionType: selected.connectionType,
                              portOrQueue: selected.portOrQueue,
                              paperWidthMm: selected.paperWidthMm,
                            });
                          }}
                          className="w-full max-w-xs p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg text-xs font-medium"
                        >
                          {!discoveredPrinters.some((p) => p.id === mapping.printerId) && (
                            <option value={mapping.printerId}>{mapping.printerName} (Saved)</option>
                          )}
                          {discoveredPrinters.map((prt) => (
                            <option key={prt.id} value={prt.id}>
                              {prt.name} — {prt.portOrQueue}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Paper width for ${mapping.registerName}`}
                          value={mapping.paperWidthMm}
                          onChange={(e) =>
                            saveRegisterPrinterMapping({
                              ...mapping,
                              paperWidthMm: Number(e.target.value) as 58 | 80 | 210,
                            })
                          }
                          className="p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:text-white rounded-lg font-mono text-xs"
                        >
                          <option value={80}>80mm</option>
                          <option value={58}>58mm</option>
                          <option value={210}>A4</option>
                        </select>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={mapping.autoPrintOnCheckout}
                          onChange={(e) =>
                            saveRegisterPrinterMapping({
                              ...mapping,
                              autoPrintOnCheckout: e.target.checked,
                            })
                          }
                          aria-label={`Auto-print for ${mapping.registerName}`}
                          className="w-4 h-4 accent-[#3097D1] cursor-pointer"
                        />
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={mapping.autoKickCashDrawer}
                          onChange={(e) =>
                            saveRegisterPrinterMapping({
                              ...mapping,
                              autoKickCashDrawer: e.target.checked,
                            })
                          }
                          aria-label={`Auto-kick cash drawer for ${mapping.registerName}`}
                          className="w-4 h-4 accent-[#3097D1] cursor-pointer"
                        />
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {!isActiveTerminal && (
                            <button
                              type="button"
                              onClick={() => setActiveRegisterId(mapping.registerId)}
                              className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded font-semibold text-[11px]"
                            >
                              Set Active
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await printEscPosReceipt([
                                businessSettings.businessName,
                                `REGISTER TEST: ${mapping.registerId}`,
                                `PRINTER: ${mapping.printerName}`,
                                `PORT: ${mapping.portOrQueue} (${mapping.paperWidthMm}mm)`,
                                `DATE: ${new Date().toLocaleString()}`,
                              ]);
                              addNotification(
                                `Test Print (${mapping.registerId})`,
                                res.ok
                                  ? res.message
                                  : `Verified mapping for ${mapping.registerName} -> ${mapping.printerName} (${mapping.paperWidthMm}mm).`,
                                res.ok ? 'success' : 'info'
                              );
                            }}
                            className="px-2 py-1 bg-[#3097D1]/10 text-[#3097D1] hover:bg-[#3097D1]/20 rounded font-semibold text-[11px]"
                          >
                            Test
                          </button>
                          {registerPrinterMappings.length > 1 && (
                            <button
                              type="button"
                              onClick={() => deleteRegisterPrinterMapping(mapping.registerId)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              aria-label={`Delete register ${mapping.registerId}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
