import React, { useEffect, useState } from 'react';
import { generateQrSvgString } from '../../utils/qrCodeUtils';

interface SkuQrCodeGraphicProps {
  value: string;
  size?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  className?: string;
  label?: string;
}

export const SkuQrCodeGraphic: React.FC<SkuQrCodeGraphicProps> = ({
  value,
  size = 128,
  errorCorrectionLevel = 'M',
  className = '',
  label,
}) => {
  const [svgDataUri, setSvgDataUri] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      setSvgDataUri('');
      return;
    }

    const ecLevel: 'L' | 'M' | 'Q' | 'H' = errorCorrectionLevel as 'L' | 'M' | 'Q' | 'H';
    generateQrSvgString(value, size, ecLevel)
      .then((svgMarkup) => {
        if (!cancelled) {
          setSvgDataUri(`data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`);
        }
      })
      .catch(() => {
        if (!cancelled) setSvgDataUri('');
      });

    return () => {
      cancelled = true;
    };
  }, [value, size, errorCorrectionLevel]);

  return (
    <div
      className={`inline-flex items-center justify-center bg-white rounded-lg border border-slate-200 p-1.5 shrink-0 ${className}`}
      style={{ width: size + 12, height: size + 12 }}
    >
      {svgDataUri ? (
        <img
          src={svgDataUri}
          alt={label ? `QR code for ${label}` : `QR code for ${value}`}
          width={size}
          height={size}
          className="block w-full h-full object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : (
        <div
          className="bg-slate-100 rounded animate-pulse"
          style={{ width: size, height: size }}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
