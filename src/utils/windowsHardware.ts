// Windows POS Hardware Integration (WebSerial ESC/POS Thermal Printers, WebUSB & Local Spooler Scan)
import type { HardwarePrinter } from '../types';

interface SerialPortInfoLike {
  usbVendorId?: number;
  usbProductId?: number;
}

interface SerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  getInfo?: () => SerialPortInfoLike;
  writable: WritableStream<Uint8Array> | null;
}

interface UsbDeviceLike {
  vendorId: number;
  productId: number;
  productName?: string;
  manufacturerName?: string;
  serialNumber?: string;
  deviceClass?: number;
}

let activeSerialPort: SerialPortLike | null = null;

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

export function isWebUsbSupported(): boolean {
  return typeof navigator !== 'undefined' && 'usb' in navigator;
}

export async function connectWindowsThermalPrinter(baudRate = 9600): Promise<{
  ok: boolean;
  message: string;
  printer?: HardwarePrinter;
}> {
  if (!isWebSerialSupported()) {
    return {
      ok: false,
      message: 'WebSerial is not supported in this browser. Use Microsoft Edge or Google Chrome on Windows 10/11, or use Windows Print Spooler.',
    };
  }
  try {
    const navSerial = (navigator as unknown as {
      serial: { requestPort: () => Promise<SerialPortLike> };
    }).serial;
    const port = await navSerial.requestPort();
    if (!port.writable) {
      await port.open({ baudRate });
    }
    activeSerialPort = port;
    const info = port.getInfo ? port.getInfo() : {};
    const vid = info.usbVendorId ? info.usbVendorId.toString(16).padStart(4, '0').toUpperCase() : 'COM';
    const pid = info.usbProductId ? info.usbProductId.toString(16).padStart(4, '0').toUpperCase() : 'PORT';
    const printer: HardwarePrinter = {
      id: `serial-${vid}-${pid}`,
      name: `Thermal ESC/POS Printer (${vid}:${pid})`,
      connectionType: 'WebSerial (COM/USB)',
      portOrQueue: `USB/COM ${vid}:${pid} @ ${baudRate}`,
      driver: 'ESC/POS WebSerial Raw',
      status: 'connected',
      paperWidthMm: 80,
    };
    return {
      ok: true,
      message: `Connected to Windows COM/USB thermal printer (${baudRate} baud).`,
      printer,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Printer connection cancelled.',
    };
  }
}

export async function pairWebUsbPrinter(): Promise<{
  ok: boolean;
  message: string;
  printer?: HardwarePrinter;
}> {
  if (!isWebUsbSupported()) {
    return {
      ok: false,
      message: 'WebUSB is not supported in this browser. Use Microsoft Edge or Google Chrome on Windows 10/11.',
    };
  }
  try {
    const navUsb = (navigator as unknown as {
      usb: { requestDevice: (opts: { filters: { classCode?: number }[] }) => Promise<UsbDeviceLike> };
    }).usb;
    const device = await navUsb.requestDevice({ filters: [{ classCode: 7 }, {}] });
    const vid = device.vendorId.toString(16).padStart(4, '0').toUpperCase();
    const pid = device.productId.toString(16).padStart(4, '0').toUpperCase();
    const label = [device.manufacturerName, device.productName].filter(Boolean).join(' ') || `USB Printer (${vid}:${pid})`;
    return {
      ok: true,
      message: `Paired USB hardware printer: ${label}.`,
      printer: {
        id: `usb-${vid}-${pid}-${device.serialNumber || '0'}`,
        name: label,
        connectionType: 'WebUSB',
        portOrQueue: `USB\\VID_${vid}&PID_${pid}`,
        driver: 'USB Printing Class',
        status: 'connected',
        paperWidthMm: 80,
      },
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'USB printer selection cancelled.',
    };
  }
}

export async function scanBrowserHardwarePrinters(): Promise<HardwarePrinter[]> {
  const found: HardwarePrinter[] = [];

  if (isWebSerialSupported()) {
    try {
      const navSerial = (navigator as unknown as {
        serial: { getPorts: () => Promise<SerialPortLike[]> };
      }).serial;
      const ports = await navSerial.getPorts();
      ports.forEach((p, idx) => {
        const info = p.getInfo ? p.getInfo() : {};
        const vid = info.usbVendorId ? info.usbVendorId.toString(16).padStart(4, '0').toUpperCase() : 'COM';
        const pid = info.usbProductId ? info.usbProductId.toString(16).padStart(4, '0').toUpperCase() : `${idx + 1}`;
        found.push({
          id: `serial-${vid}-${pid}-${idx}`,
          name: `Serial Thermal Printer (${vid}:${pid})`,
          connectionType: 'WebSerial (COM/USB)',
          portOrQueue: `COM/USB ${vid}:${pid}`,
          driver: 'ESC/POS WebSerial',
          status: p.writable ? 'connected' : 'ready',
          paperWidthMm: 80,
        });
      });
    } catch {
      // Ignore permission restrictions
    }
  }

  if (isWebUsbSupported()) {
    try {
      const navUsb = (navigator as unknown as {
        usb: { getDevices: () => Promise<UsbDeviceLike[]> };
      }).usb;
      const devices = await navUsb.getDevices();
      devices.forEach((d, idx) => {
        const vid = d.vendorId.toString(16).padStart(4, '0').toUpperCase();
        const pid = d.productId.toString(16).padStart(4, '0').toUpperCase();
        const label = [d.manufacturerName, d.productName].filter(Boolean).join(' ') || `USB Printer ${vid}:${pid}`;
        found.push({
          id: `usb-${vid}-${pid}-${idx}`,
          name: label,
          connectionType: 'WebUSB',
          portOrQueue: `USB\\VID_${vid}&PID_${pid}`,
          driver: 'USB Device',
          status: 'ready',
          paperWidthMm: 80,
        });
      });
    } catch {
      // Ignore WebUSB restriction
    }
  }

  return found;
}

export function isThermalPrinterConnected(): boolean {
  return Boolean(activeSerialPort && activeSerialPort.writable);
}

export async function printEscPosReceipt(lines: string[]): Promise<{ ok: boolean; message: string }> {
  if (!activeSerialPort || !activeSerialPort.writable) {
    return { ok: false, message: 'No COM/USB thermal printer connected. Falling back to Windows Print dialog.' };
  }
  try {
    const writer = activeSerialPort.writable.getWriter();
    const encoder = new TextEncoder();
    // ESC @ (init), text payload, LF x4, GS V 0 (cut)
    const initCmd = new Uint8Array([0x1b, 0x40]);
    const textBytes = encoder.encode(lines.join('\n') + '\n\n\n\n');
    const cutCmd = new Uint8Array([0x1d, 0x56, 0x00]);

    const payload = new Uint8Array(initCmd.length + textBytes.length + cutCmd.length);
    payload.set(initCmd, 0);
    payload.set(textBytes, initCmd.length);
    payload.set(cutCmd, initCmd.length + textBytes.length);

    await writer.write(payload);
    writer.releaseLock();
    return { ok: true, message: 'Receipt sent directly to Windows ESC/POS thermal printer.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Failed writing to thermal printer.',
    };
  }
}

export async function triggerCashDrawerKick(): Promise<{ ok: boolean; message: string }> {
  if (!activeSerialPort || !activeSerialPort.writable) {
    return { ok: false, message: 'Connect an ESC/POS COM printer first to kick the RJ11 cash drawer.' };
  }
  try {
    const writer = activeSerialPort.writable.getWriter();
    // Standard ESC/POS cash drawer kick pulse: ESC p 0 25 250
    await writer.write(new Uint8Array([0x1b, 0x70, 0x00, 0x19, 0xfa]));
    writer.releaseLock();
    return { ok: true, message: 'Cash drawer kick pulse transmitted.' };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Cash drawer kick failed.' };
  }
}
