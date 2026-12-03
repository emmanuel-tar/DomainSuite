// GS1-Compliant EAN-13 Barcode Generator & Symbology Utility
import { Product } from '../types';

export type BarcodeFormat = 'EAN-13' | 'UPC-A' | 'CODE-128' | 'CODE-39' | 'INTERNAL-SKU';

export interface GeneratedBarcodeResult {
  barcode: string;
  format: BarcodeFormat;
  isValid: boolean;
  checksum?: number;
  displayText: string;
}

export interface EAN13VisualEncoding {
  barcode: string;
  leftDigits: string;
  rightDigits: string;
  firstDigit: number;
  checkDigit: number;
  binaryPattern: string; // '1' for bar, '0' for space
  bars: boolean[];
  guardBars: {
    start: [number, number]; // index range
    center: [number, number];
    end: [number, number];
  };
  svgDataUri: string;
}

/**
 * Standard GS1 EAN-13 Encoding Tables (L, G, R parity encodings)
 * 7 modules per digit.
 */
const L_CODES: Record<number, string> = {
  0: '0001101',
  1: '0011001',
  2: '0010011',
  3: '0111101',
  4: '0100011',
  5: '0110001',
  6: '0101111',
  7: '0111011',
  8: '0110111',
  9: '0001011',
};

const G_CODES: Record<number, string> = {
  0: '0100111',
  1: '0110011',
  2: '0011011',
  3: '0100001',
  4: '0011101',
  5: '0111001',
  6: '0000101',
  7: '0010001',
  8: '0001001',
  9: '0010111',
};

const R_CODES: Record<number, string> = {
  0: '1110010',
  1: '1100110',
  2: '1101100',
  3: '1000010',
  4: '1011100',
  5: '1001110',
  6: '1010000',
  7: '1000100',
  8: '1001000',
  9: '1110100',
};

// Variable parity mapping determined by the 1st digit (Prefix)
const FIRST_DIGIT_PARITY: Record<number, string> = {
  0: 'LLLLLL',
  1: 'LLGLGG',
  2: 'LLGGLG',
  3: 'LLGGGL',
  4: 'LGLLGG',
  5: 'LGGLLG',
  6: 'LGGGLL',
  7: 'LGLGLG',
  8: 'LGLGGL',
  9: 'LGGLGL',
};

/**
 * BarcodeGenerator Class
 * Encapsulates GS1-compliant EAN-13 generation from SKUs, checksum validation,
 * exact binary optical pattern synthesis, and label rendering.
 */
export class BarcodeGenerator {
  private static readonly GS1_IN_STORE_PREFIX = '200'; // GS1 restricted in-store retail prefix (200-299)

  /**
   * Calculates standard GS1 Modulo-10 Check Digit for a 12-digit string
   */
  public static calculateChecksum(digits12: string): number {
    const cleanDigits = digits12.replace(/\D/g, '').slice(0, 12);
    if (cleanDigits.length < 12) {
      throw new Error(`EAN-13 base requires 12 digits, received: "${digits12}"`);
    }

    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(cleanDigits[i], 10);
      sum += i % 2 === 0 ? digit : digit * 3;
    }
    const remainder = sum % 10;
    return remainder === 0 ? 0 : 10 - remainder;
  }

  /**
   * Validates if an EAN-13 string is structurally and mathematically valid
   */
  public static validateEAN13(barcode: string): boolean {
    const clean = barcode.trim();
    if (!/^\d{13}$/.test(clean)) return false;
    const base12 = clean.slice(0, 12);
    const expectedCheck = this.calculateChecksum(base12);
    const actualCheck = parseInt(clean[12], 10);
    return expectedCheck === actualCheck;
  }

  /**
   * Generates a GS1-compliant EAN-13 digital string deterministically or uniquely from an internal SKU.
   * Format: [3-digit Prefix (e.g. 200)] + [9-digit SKU hash/serial payload] + [1 Modulo-10 Check Digit] = 13 digits
   */
  public static fromSKU(
    sku: string,
    options?: {
      prefix?: string;
      existingBarcodes?: Set<string> | string[];
      category?: string;
    }
  ): string {
    const prefix = (options?.prefix || this.GS1_IN_STORE_PREFIX).replace(/\D/g, '').padEnd(3, '2').slice(0, 3);
    const existingSet = options?.existingBarcodes
      ? (options.existingBarcodes instanceof Set
          ? options.existingBarcodes
          : new Set(options.existingBarcodes))
      : null;

    // Convert SKU alphanumeric characters into a deterministic 9-digit numerical block
    let hashNum = 0;
    for (let i = 0; i < sku.length; i++) {
      hashNum = (hashNum * 31 + sku.charCodeAt(i)) >>> 0;
    }

    // Extract any existing numbers in SKU if present
    const embeddedNumbers = sku.replace(/\D/g, '');
    let middlePayload = embeddedNumbers.padEnd(9, (hashNum % 1000000000).toString().padStart(9, '7')).slice(0, 9);

    let base12 = `${prefix}${middlePayload}`;
    let checkDigit = this.calculateChecksum(base12);
    let candidate = `${base12}${checkDigit}`;

    // Collision check against existing catalog
    if (existingSet && existingSet.has(candidate)) {
      let salt = 1;
      while (existingSet.has(candidate) && salt < 1000) {
        const bumped = (parseInt(middlePayload, 10) + salt) % 1000000000;
        middlePayload = bumped.toString().padStart(9, '0');
        base12 = `${prefix}${middlePayload}`;
        checkDigit = this.calculateChecksum(base12);
        candidate = `${base12}${checkDigit}`;
        salt++;
      }
    }

    return candidate;
  }

  /**
   * Generates a completely new unique random GS1 EAN-13 digital string
   */
  public static generateUnique(
    existingProducts: Product[],
    options?: { prefix?: string; category?: string }
  ): string {
    const existingBarcodes = new Set(existingProducts.map((p) => p.barcode.trim()));
    const prefix = (options?.prefix || this.GS1_IN_STORE_PREFIX).replace(/\D/g, '').padEnd(3, '2').slice(0, 3);

    for (let i = 0; i < 1000; i++) {
      const random9 = Math.floor(100000000 + Math.random() * 900000000).toString();
      const base12 = `${prefix}${random9}`;
      const checkDigit = this.calculateChecksum(base12);
      const candidate = `${base12}${checkDigit}`;
      if (!existingBarcodes.has(candidate)) {
        return candidate;
      }
    }

    return `${prefix}123456789${this.calculateChecksum(`${prefix}123456789`)}`;
  }

  /**
   * Synthesizes the exact GS1 optical standard binary bar pattern (95 modules wide)
   * 3 (start guard '101') + 42 (6 left digits * 7) + 5 (center guard '01010') + 42 (6 right digits * 7) + 3 (end guard '101') = 95 modules
   */
  public static getVisualEncoding(barcode: string): EAN13VisualEncoding {
    // If not a full 13-digit code, construct valid standard one
    let ean13 = barcode.replace(/\D/g, '');
    if (ean13.length < 12) {
      ean13 = ean13.padEnd(12, '0');
    }
    if (ean13.length === 12) {
      ean13 = `${ean13}${this.calculateChecksum(ean13)}`;
    } else if (ean13.length > 13) {
      ean13 = ean13.slice(0, 13);
    }

    const firstDigit = parseInt(ean13[0], 10) || 0;
    const left6 = ean13.slice(1, 7);
    const right6 = ean13.slice(7, 13);
    const checkDigit = parseInt(ean13[12], 10);
    const parityPattern = FIRST_DIGIT_PARITY[firstDigit] || 'LLLLLL';

    let binary = '';

    // Start Guard Pattern: 101
    const startGuardStart = binary.length;
    binary += '101';
    const startGuardEnd = binary.length;

    // Left 6 Digits (variable L/G parity based on 1st digit)
    for (let i = 0; i < 6; i++) {
      const digit = parseInt(left6[i], 10);
      const encType = parityPattern[i];
      const bitString = encType === 'G' ? G_CODES[digit] : L_CODES[digit];
      binary += bitString;
    }

    // Center Guard Pattern: 01010
    const centerGuardStart = binary.length;
    binary += '01010';
    const centerGuardEnd = binary.length;

    // Right 6 Digits (All R parity codes)
    for (let i = 0; i < 6; i++) {
      const digit = parseInt(right6[i], 10);
      binary += R_CODES[digit];
    }

    // End Guard Pattern: 101
    const endGuardStart = binary.length;
    binary += '101';
    const endGuardEnd = binary.length;

    const bars = binary.split('').map((c) => c === '1');

    // Build standalone SVG Data URI for label printing & asset export
    const moduleWidth = 2;
    const height = 50;
    const totalWidth = bars.length * moduleWidth + 30;
    const totalHeight = height + 22;

    let rectsSvg = '';
    bars.forEach((isBar, idx) => {
      if (isBar) {
        // Guard bars extend slightly longer than standard digit bars
        const isGuard =
          idx < 3 ||
          (idx >= 45 && idx < 50) ||
          idx >= bars.length - 3;
        const barHeight = isGuard ? height + 6 : height;
        rectsSvg += `<rect x="${15 + idx * moduleWidth}" y="4" width="${moduleWidth}" height="${barHeight}" fill="#0f172a" />`;
      }
    });

    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}">
      <rect width="${totalWidth}" height="${totalHeight}" fill="#ffffff"/>
      ${rectsSvg}
      <text x="7" y="${height + 14}" font-family="monospace" font-size="11" font-weight="bold" fill="#0f172a">${firstDigit}</text>
      <text x="${15 + 21 * moduleWidth}" y="${height + 14}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" letter-spacing="1" fill="#0f172a">${left6}</text>
      <text x="${15 + 68 * moduleWidth}" y="${height + 14}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="bold" letter-spacing="1" fill="#0f172a">${right6}</text>
    </svg>`;

    const svgDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;

    return {
      barcode: ean13,
      leftDigits: left6,
      rightDigits: right6,
      firstDigit,
      checkDigit,
      binaryPattern: binary,
      bars,
      guardBars: {
        start: [startGuardStart, startGuardEnd],
        center: [centerGuardStart, centerGuardEnd],
        end: [endGuardStart, endGuardEnd],
      },
      svgDataUri,
    };
  }
}

// Backward-compatible export helper functions
export const calculateEAN13Checksum = BarcodeGenerator.calculateChecksum.bind(BarcodeGenerator);
export const calculateUPCAChecksum = (digits11: string): number => {
  if (digits11.length !== 11) return 0;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const digit = parseInt(digits11[i], 10) || 0;
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  const remainder = sum % 10;
  return remainder === 0 ? 0 : 10 - remainder;
};

export function generateUniqueBarcode(
  format: BarcodeFormat,
  existingProducts: Product[],
  options?: {
    category?: string;
    sku?: string;
    storePrefix?: string;
  }
): GeneratedBarcodeResult {
  if (format === 'EAN-13') {
    const barcode = options?.sku
      ? BarcodeGenerator.fromSKU(options.sku, {
          prefix: options.storePrefix,
          existingBarcodes: existingProducts.map((p) => p.barcode),
          category: options.category,
        })
      : BarcodeGenerator.generateUnique(existingProducts, {
          prefix: options.storePrefix,
          category: options.category,
        });

    return {
      barcode,
      format: 'EAN-13',
      isValid: true,
      checksum: parseInt(barcode.slice(-1), 10),
      displayText: barcode,
    };
  }

  // Fallback for non-EAN formats
  const existingBarcodes = new Set(existingProducts.map((p) => p.barcode.trim()));
  let candidate = '';
  const prefix = options?.storePrefix || '04';

  if (format === 'UPC-A') {
    const randomMiddle = Math.floor(100000000 + Math.random() * 900000000).toString().slice(0, 11 - prefix.length);
    const base11 = (prefix + randomMiddle).padEnd(11, '0').slice(0, 11);
    const check = calculateUPCAChecksum(base11);
    candidate = `${base11}${check}`;
  } else if (format === 'CODE-128') {
    const catCode = options?.category
      ? options.category.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase()
      : 'GEN';
    candidate = `APX-${catCode}-${Math.floor(100000 + Math.random() * 900000)}`;
  } else {
    const skuPrefix = options?.sku
      ? options.sku.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()
      : 'ITEM';
    candidate = `${skuPrefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  if (existingBarcodes.has(candidate)) {
    candidate += '1';
  }

  return {
    barcode: candidate,
    format,
    isValid: true,
    displayText: candidate,
  };
}

export function generateBarcodeBarPattern(text: string): { bars: boolean[]; quietZone: number } {
  // If it's a 12 or 13 digit barcode, use the GS1 EAN-13 standard encoder
  if (/^\d{12,13}$/.test(text)) {
    const visual = BarcodeGenerator.getVisualEncoding(text);
    return {
      bars: visual.bars,
      quietZone: 6,
    };
  }

  // Fallback for alphanumeric codes (Code 128 style)
  const bars: boolean[] = [];
  bars.push(true, false, true, false, true, true);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bars.push((code * 3 + i) % 2 === 0, false, (code * 5 + i) % 3 !== 0, true, false, true, (code * 7) % 2 === 0);
  }
  bars.push(true, true, false, true, false, true, true);

  return {
    bars,
    quietZone: 8,
  };
}
