import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

const execFileAsync = promisify(execFile);

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'retailman-erp-db.json');
const VENDOR_CREDS_FILE = path.resolve(DATA_DIR, 'vendor-credentials.json');

interface KnownVendorProfile {
  id: string;
  code: string;
  name: string;
  email: string;
}

interface StoredVendorCredential {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  email: string;
  salt: string;
  passwordHash: string;
  activatedAt: string;
}

interface VendorSession {
  token: string;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  email: string;
  createdAt: number;
  expiresAt: number;
}

const DEFAULT_KNOWN_VENDORS: KnownVendorProfile[] = [
  { id: 'sup-1', code: 'SUP-AGR-01', name: 'Sunrise Farms & Orchards Ltd', email: 'orders@sunriseglobalfarms.com' },
  { id: 'sup-2', code: 'SUP-BAK-02', name: 'Heritage Artisan Milling & Roasters', email: 'procurement@heritageroasters.com' },
  { id: 'sup-3', code: 'SUP-MED-03', name: 'PharmaCore Laboratories Inc', email: 'b2b@pharmacorelabs.com' },
  { id: 'sup-4', code: 'SUP-ELC-04', name: 'Nexus Tech Global Components', email: 'supply@nexustechglobal.com' },
];

const ALLOWED_DELIVERY_STATUSES = new Set([
  'Awaiting Confirmation',
  'Confirmed & Packing',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered at Dock',
  'Delayed',
]);

const vendorSessions = new Map<string, VendorSession>();

function readVendorCredentials(): Record<string, StoredVendorCredential> {
  try {
    ensureDataDir();
    if (!VENDOR_CREDS_FILE.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid vendor credential storage path');
    }
    if (!fs.existsSync(VENDOR_CREDS_FILE)) return {};
    const raw = fs.readFileSync(VENDOR_CREDS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, StoredVendorCredential>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeVendorCredentials(creds: Record<string, StoredVendorCredential>) {
  ensureDataDir();
  if (!VENDOR_CREDS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid vendor credential storage path');
  }
  fs.writeFileSync(VENDOR_CREDS_FILE, JSON.stringify(creds, null, 2), 'utf-8');
}

function getKnownVendors(): KnownVendorProfile[] {
  const db = readDbState();
  const dbSuppliers = Array.isArray(db?.suppliers) ? (db.suppliers as Partial<KnownVendorProfile>[]) : [];
  const merged = new Map<string, KnownVendorProfile>();
  DEFAULT_KNOWN_VENDORS.forEach((v) => merged.set(v.id, v));
  dbSuppliers.forEach((s) => {
    if (s && typeof s.id === 'string' && typeof s.code === 'string' && typeof s.name === 'string' && typeof s.email === 'string') {
      merged.set(s.id, { id: s.id, code: s.code, name: s.name, email: s.email });
    }
  });
  return Array.from(merged.values());
}

function findVendorByIdentifier(identifier: string): KnownVendorProfile | null {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;
  return (
    getKnownVendors().find(
      (v) =>
        v.code.toLowerCase() === clean ||
        v.email.toLowerCase() === clean ||
        v.id.toLowerCase() === clean
    ) || null
  );
}

function verifyPasswordHash(password: string, salt: string, storedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function getBearerSession(req: Request): VendorSession | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const session = vendorSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    vendorSessions.delete(token);
    return null;
  }
  return session;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readDbState(): Record<string, unknown> | null {
  try {
    ensureDataDir();
    if (!fs.existsSync(DB_FILE)) return null;
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function writeDbState(payload: Record<string, unknown>) {
  ensureDataDir();
  fs.writeFileSync(
    DB_FILE,
    JSON.stringify(
      {
        ...payload,
        updatedAt: new Date().toISOString(),
        hostPlatform: os.platform(),
      },
      null,
      2
    ),
    'utf-8'
  );
}

function getLocalIPv4Addresses(): string[] {
  const nets = os.networkInterfaces();
  const addresses: string[] = [];
  for (const ifaceList of Object.values(nets)) {
    if (!ifaceList) continue;
    for (const net of ifaceList) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }
  return addresses;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health & Windows/OS System Info Endpoint
  app.get('/api/system/info', (_req: Request, res: Response) => {
    const platform = os.platform();
    const osLabel =
      platform === 'win32'
        ? 'Windows OS'
        : platform === 'darwin'
        ? 'macOS'
        : 'Linux';

    res.json({
      platform,
      osLabel,
      arch: os.arch(),
      release: os.release(),
      hostname: os.hostname(),
      nodeVersion: process.version,
      port: PORT,
      lanUrls: getLocalIPv4Addresses().map((ip) => `http://${ip}:${PORT}`),
      dbPath: DB_FILE,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Local OS Printer Hardware Scanner Endpoint (Windows Spooler / CUPS)
  app.get('/api/system/printers', async (_req: Request, res: Response) => {
    const platform = os.platform();
    interface DiscoveredOSPrinter {
      id: string;
      name: string;
      connectionType: 'Windows Spooler' | 'CUPS / Network';
      portOrQueue: string;
      driver: string;
      status: 'ready' | 'offline';
      isDefaultOS: boolean;
      paperWidthMm: 58 | 80 | 210;
    }

    const printers: DiscoveredOSPrinter[] = [];
    let spoolerMessage = '';

    try {
      if (platform === 'win32') {
        const { stdout } = await execFileAsync(
          'powershell.exe',
          [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            'Get-Printer | Select-Object Name,DriverName,PortName,PrinterStatus,Default | ConvertTo-Json -Compress',
          ],
          { timeout: 5000 }
        );
        const trimmed = stdout.trim();
        if (trimmed) {
          const parsed = JSON.parse(trimmed) as
            | Record<string, unknown>
            | Record<string, unknown>[];
          const list = Array.isArray(parsed) ? parsed : [parsed];
          list.forEach((item, idx) => {
            const name = String(item.Name || `Windows Printer ${idx + 1}`);
            const portOrQueue = String(item.PortName || 'WSD/USB');
            const driver = String(item.DriverName || 'Windows Print Driver');
            const rawStatus = String(item.PrinterStatus || '').toLowerCase();
            const isOffline = rawStatus.includes('offline') || rawStatus.includes('error');
            const lowerName = name.toLowerCase();
            const paperWidthMm: 58 | 80 | 210 = lowerName.includes('58')
              ? 58
              : lowerName.includes('thermal') ||
                lowerName.includes('receipt') ||
                lowerName.includes('pos') ||
                lowerName.includes('epson') ||
                lowerName.includes('star') ||
                lowerName.includes('bixolon') ||
                lowerName.includes('xprinter')
              ? 80
              : 210;

            printers.push({
              id: `os-win-${idx}-${name.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
              name,
              connectionType: 'Windows Spooler',
              portOrQueue,
              driver,
              status: isOffline ? 'offline' : 'ready',
              isDefaultOS: Boolean(item.Default),
              paperWidthMm,
            });
          });
        }
        spoolerMessage =
          printers.length > 0
            ? `Detected ${printers.length} printer(s) via Windows Print Spooler.`
            : 'Windows Print Spooler returned 0 installed printers.';
      } else {
        // Linux / macOS CUPS lpstat enumeration
        const [{ stdout: pOut }, { stdout: vOut }, { stdout: dOut }] = await Promise.all([
          execFileAsync('lpstat', ['-p'], { timeout: 4000 }).catch(() => ({ stdout: '' })),
          execFileAsync('lpstat', ['-v'], { timeout: 4000 }).catch(() => ({ stdout: '' })),
          execFileAsync('lpstat', ['-d'], { timeout: 4000 }).catch(() => ({ stdout: '' })),
        ]);

        const defaultMatch = dOut.match(/system default destination:\s*(.+)/i);
        const defaultName = defaultMatch ? defaultMatch[1].trim() : '';

        const uriMap = new Map<string, string>();
        vOut.split('\n').forEach((line) => {
          const m = line.match(/^device for ([^:]+):\s*(.+)$/);
          if (m) uriMap.set(m[1].trim(), m[2].trim());
        });

        pOut.split('\n').forEach((line, idx) => {
          const m = line.match(/^printer\s+(\S+)\s+(.+)$/);
          if (!m) return;
          const name = m[1].trim();
          const rest = m[2].toLowerCase();
          const lower = name.toLowerCase();
          printers.push({
            id: `os-cups-${idx}-${name.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
            name,
            connectionType: 'CUPS / Network',
            portOrQueue: uriMap.get(name) || `cups://${name}`,
            driver: 'CUPS Print Queue',
            status: rest.includes('disabled') || rest.includes('offline') ? 'offline' : 'ready',
            isDefaultOS: name === defaultName,
            paperWidthMm: lower.includes('58') ? 58 : lower.includes('pos') || lower.includes('receipt') || lower.includes('thermal') ? 80 : 210,
          });
        });

        spoolerMessage =
          printers.length > 0
            ? `Detected ${printers.length} printer(s) via local print daemon.`
            : `No local print queues reported by OS (${platform}). Connect a USB/COM thermal printer or use the Windows Print Spooler.`;
      }
    } catch (err) {
      spoolerMessage =
        err instanceof Error
          ? `Local print service unavailable on this host (${err.message}).`
          : 'Local print service unavailable on this host.';
    }

    res.json({
      ok: true,
      platform,
      printers,
      message: spoolerMessage,
      scannedAt: new Date().toISOString(),
    });
  });

  // Multi-Terminal File-Backed ERP State Persistence
  app.get('/api/erp/state', (_req: Request, res: Response) => {
    const state = readDbState();
    res.json({ ok: true, state });
  });

  app.post('/api/erp/state', (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid ERP state payload' });
        return;
      }
      writeDbState(req.body as Record<string, unknown>);
      res.json({ ok: true, savedAt: new Date().toISOString() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save ERP state';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // Vendor Portal Authentication & Purchase Order Delivery Endpoints
  app.get('/api/vendor/auth/status', (req: Request, res: Response) => {
    const identifier = typeof req.query.identifier === 'string' ? req.query.identifier : '';
    const vendor = findVendorByIdentifier(identifier);
    const creds = readVendorCredentials();

    if (!vendor) {
      res.json({
        ok: true,
        knownVendor: false,
        activated: false,
        vendors: getKnownVendors().map((v) => ({
          id: v.id,
          code: v.code,
          name: v.name,
          email: v.email,
          activated: Boolean(creds[v.id]),
        })),
      });
      return;
    }

    res.json({
      ok: true,
      knownVendor: true,
      activated: Boolean(creds[vendor.id]),
      supplier: {
        id: vendor.id,
        code: vendor.code,
        name: vendor.name,
        email: vendor.email,
      },
    });
  });

  app.post('/api/vendor/auth/activate', (req: Request, res: Response) => {
    const { identifier, password } = (req.body || {}) as { identifier?: unknown; password?: unknown };
    if (typeof identifier !== 'string' || typeof password !== 'string') {
      res.status(400).json({ ok: false, error: 'Supplier code or email and password are required.' });
      return;
    }

    const vendor = findVendorByIdentifier(identifier);
    if (!vendor) {
      res.status(404).json({ ok: false, error: 'Supplier account not found in approved vendor directory.' });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ ok: false, error: 'Portal password must be between 8 and 128 characters.' });
      return;
    }

    const creds = readVendorCredentials();
    if (creds[vendor.id]) {
      res.status(409).json({ ok: false, error: 'Portal password is already activated for this supplier. Please sign in.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    creds[vendor.id] = {
      supplierId: vendor.id,
      supplierCode: vendor.code,
      supplierName: vendor.name,
      email: vendor.email,
      salt,
      passwordHash,
      activatedAt: new Date().toISOString(),
    };
    writeVendorCredentials(creds);

    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    vendorSessions.set(token, {
      token,
      supplierId: vendor.id,
      supplierCode: vendor.code,
      supplierName: vendor.name,
      email: vendor.email,
      createdAt: now,
      expiresAt: now + 4 * 60 * 60 * 1000,
    });

    res.json({
      ok: true,
      token,
      supplier: {
        id: vendor.id,
        code: vendor.code,
        name: vendor.name,
        email: vendor.email,
      },
    });
  });

  app.post('/api/vendor/auth/login', (req: Request, res: Response) => {
    const { identifier, password } = (req.body || {}) as { identifier?: unknown; password?: unknown };
    if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier.trim() || !password) {
      res.status(400).json({ ok: false, error: 'Supplier identifier and password are required.' });
      return;
    }

    const vendor = findVendorByIdentifier(identifier);
    const creds = readVendorCredentials();
    if (!vendor || !creds[vendor.id]) {
      res.status(401).json({ ok: false, error: 'Invalid supplier credentials or portal account not yet activated.' });
      return;
    }

    const stored = creds[vendor.id];
    if (!verifyPasswordHash(password, stored.salt, stored.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Invalid supplier credentials.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    vendorSessions.set(token, {
      token,
      supplierId: vendor.id,
      supplierCode: vendor.code,
      supplierName: vendor.name,
      email: vendor.email,
      createdAt: now,
      expiresAt: now + 4 * 60 * 60 * 1000,
    });

    res.json({
      ok: true,
      token,
      supplier: {
        id: vendor.id,
        code: vendor.code,
        name: vendor.name,
        email: vendor.email,
      },
    });
  });

  app.get('/api/vendor/auth/me', (req: Request, res: Response) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    res.json({
      ok: true,
      supplier: {
        id: session.supplierId,
        code: session.supplierCode,
        name: session.supplierName,
        email: session.email,
      },
    });
  });

  app.post('/api/vendor/auth/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      vendorSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.post('/api/vendor/orders/:poId/delivery', (req: Request, res: Response) => {
    const session = getBearerSession(req);
    if (!session) {
      res.status(401).json({ ok: false, error: 'Vendor authentication required to update purchase orders.' });
      return;
    }

    const poId = String(req.params.poId || '').trim();
    const {
      poSupplierId,
      vendorDeliveryStatus,
      carrier,
      trackingNumber,
      expectedDeliveryDate,
      vendorNotes,
    } = (req.body || {}) as Record<string, unknown>;

    if (!poId || typeof poSupplierId !== 'string') {
      res.status(400).json({ ok: false, error: 'Purchase order ID and supplier ownership identifier are required.' });
      return;
    }

    // Strict ownership enforcement: vendor can update only their own POs
    if (poSupplierId !== session.supplierId) {
      res.status(403).json({ ok: false, error: 'Forbidden: you can only update purchase orders assigned to your supplier account.' });
      return;
    }

    if (typeof vendorDeliveryStatus !== 'string' || !ALLOWED_DELIVERY_STATUSES.has(vendorDeliveryStatus)) {
      res.status(400).json({ ok: false, error: 'Invalid vendor delivery status.' });
      return;
    }

    const cleanCarrier = typeof carrier === 'string' ? carrier.trim().slice(0, 80) : '';
    const cleanTracking = typeof trackingNumber === 'string' ? trackingNumber.trim().slice(0, 80) : '';
    const cleanNotes = typeof vendorNotes === 'string' ? vendorNotes.trim().slice(0, 300) : '';
    const cleanEta =
      typeof expectedDeliveryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(expectedDeliveryDate.trim())
        ? expectedDeliveryDate.trim()
        : undefined;

    res.json({
      ok: true,
      poId,
      supplierId: session.supplierId,
      vendorDeliveryStatus,
      carrier: cleanCarrier,
      trackingNumber: cleanTracking,
      expectedDeliveryDate: cleanEta,
      vendorNotes: cleanNotes,
      updatedAt: new Date().toISOString(),
      auditRef: `VND-UPD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    });
  });

  // Server-Side Live Gemini AI Business Intelligence Endpoint
  app.post('/api/ai/ask', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        error:
          'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to enable live AI analysis.',
      });
      return;
    }

    const { question, erpContext } = req.body as {
      question?: string;
      erpContext?: Record<string, unknown>;
    };

    if (!question || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ ok: false, error: 'Question is required.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `User question: ${question.trim()}\n\nLive Store ERP Data Snapshot (JSON):\n${JSON.stringify(
          erpContext || {},
          null,
          2
        )}`,
        config: {
          systemInstruction:
            'You are the built-in RetailMan ERP Business Intelligence Analyst. Answer the store owner or manager concisely using exact figures from the provided live ERP JSON snapshot. Provide actionable recommendations for inventory reorders, margins, cash flow, or customer retention. Keep formatting clean and scannable.',
        },
      });

      res.json({
        ok: true,
        answer: response.text || 'No response returned by the model.',
        model: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini API request failed.';
      res.status(500).json({ ok: false, error: message });
    }
  });

  // Vite Middleware in Dev / Static dist in Production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RetailMan ERP server running on http://localhost:${PORT} (${os.platform()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RetailMan ERP server:', err);
  process.exit(1);
});
