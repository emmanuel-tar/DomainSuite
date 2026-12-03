import QRCode from 'qrcode';
import { Product } from '../types';

export type QrPayloadMode = 'lookup_url' | 'sku_code' | 'json';

export function buildSkuQrPayload(
  sku: string,
  mode: QrPayloadMode = 'lookup_url',
  product?: Product
): string {
  const cleanSku = sku.trim();
  if (mode === 'sku_code') {
    return cleanSku;
  }

  if (mode === 'json') {
    return JSON.stringify({
      sku: cleanSku,
      barcode: product?.barcode || '',
      name: product?.name || '',
      price: product?.price ?? 0,
    });
  }

  if (typeof window !== 'undefined' && window.location) {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?skuLookup=${encodeURIComponent(cleanSku)}`;
  }

  return `?skuLookup=${encodeURIComponent(cleanSku)}`;
}

export function parseScannedQrPayload(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';

  // 1. Try URL parsing (?skuLookup=... or #skuLookup=...)
  if (trimmed.includes('skuLookup=') || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('?')) {
    try {
      const url = trimmed.startsWith('?')
        ? new URL(`https://local.invalid/${trimmed}`)
        : new URL(trimmed);
      const skuParam = url.searchParams.get('skuLookup') || url.searchParams.get('sku');
      if (skuParam) return decodeURIComponent(skuParam).trim();
    } catch {
      const match = trimmed.match(/[?&#]skuLookup=([^&#]+)/i);
      if (match && match[1]) {
        return decodeURIComponent(match[1]).trim();
      }
    }
  }

  // 2. Try JSON payload ({"sku": "..."})
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as { sku?: string; barcode?: string; id?: string };
      if (parsed.sku) return String(parsed.sku).trim();
      if (parsed.barcode) return String(parsed.barcode).trim();
      if (parsed.id) return String(parsed.id).trim();
    } catch {
      // Fall through to plain text extraction
    }
  }

  // 3. Handle "SKU: XYZ" pattern
  const skuPrefixMatch = trimmed.match(/^SKU\s*:\s*(.+)$/i);
  if (skuPrefixMatch && skuPrefixMatch[1]) {
    return skuPrefixMatch[1].trim();
  }

  return trimmed;
}

export function resolveProductFromScan(products: Product[], rawValue: string): Product | null {
  const token = parseScannedQrPayload(rawValue);
  if (!token) return null;

  const lower = token.toLowerCase();
  return (
    products.find((p) => p.sku.toLowerCase() === lower) ||
    products.find((p) => p.barcode.toLowerCase() === lower) ||
    products.find((p) => p.id.toLowerCase() === lower) ||
    products.find((p) => p.sku.toLowerCase().includes(lower) || p.name.toLowerCase().includes(lower)) ||
    null
  );
}

export async function generateQrDataUrl(
  text: string,
  size: number = 256,
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H' = 'M'
): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    errorCorrectionLevel,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export async function generateQrSvgString(
  text: string,
  size: number = 256,
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H' = 'M'
): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    width: size,
    margin: 2,
    errorCorrectionLevel,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export function triggerFileDownload(contentUrlOrBlob: string | Blob, filename: string): void {
  const url =
    typeof contentUrlOrBlob === 'string'
      ? contentUrlOrBlob
      : URL.createObjectURL(contentUrlOrBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (typeof contentUrlOrBlob !== 'string') {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
