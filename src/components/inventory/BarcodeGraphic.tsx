import React from 'react';
import { BarcodeGenerator, BarcodeFormat } from '../../utils/barcodeUtils';

interface BarcodeGraphicProps {
  value: string;
  format?: BarcodeFormat | string;
  height?: number;
  showText?: boolean;
  className?: string;
  lightBackground?: boolean;
  barWidth?: number;
}

export const BarcodeGraphic: React.FC<BarcodeGraphicProps> = ({
  value,
  format = 'EAN-13',
  height = 50,
  showText = true,
  className = '',
  lightBackground = true,
  barWidth = 1.8,
}) => {
  // If numeric and format is EAN-13 (or default 12/13 digits), use pure GS1 EAN-13 renderer with guard bar extensions
  const cleanVal = (value || '200000000000').trim();
  const isEAN13 = format === 'EAN-13' || /^\d{12,13}$/.test(cleanVal);

  if (isEAN13) {
    const visual = BarcodeGenerator.getVisualEncoding(cleanVal);
    const quietZoneModules = 8;
    const totalModules = visual.bars.length + quietZoneModules * 2;
    const svgWidth = totalModules * barWidth;
    const svgHeight = height + (showText ? 18 : 0);

    return (
      <div
        className={`inline-flex flex-col items-center justify-center p-2 rounded-lg ${
          lightBackground ? 'bg-white text-slate-900 border border-slate-200 shadow-2xs' : 'text-slate-900'
        } ${className}`}
      >
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="max-w-full h-auto select-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background */}
          <rect width={svgWidth} height={svgHeight} fill="#FFFFFF" rx="2" />

          {/* Barcode Bars */}
          <g transform={`translate(${quietZoneModules * barWidth}, 3)`}>
            {visual.bars.map((isBar, idx) => {
              if (!isBar) return null;
              // Guard bars extend further down past the numeral baseline in true GS1 standard
              const isGuard =
                idx < 3 || // Start Guard (101)
                (idx >= 45 && idx < 50) || // Center Guard (01010)
                idx >= visual.bars.length - 3; // End Guard (101)

              const barActualHeight = isGuard && showText ? height + 7 : height - (showText ? 3 : 0);

              return (
                <rect
                  key={idx}
                  x={idx * barWidth}
                  y={0}
                  width={barWidth}
                  height={barActualHeight}
                  fill="#0F172A"
                />
              );
            })}
          </g>

          {/* GS1 Standard Human-Readable Text Positioning */}
          {showText && (
            <g fontFamily="monospace, ui-monospace, sans-serif" fontSize="10.5" fontWeight="bold" fill="#0F172A">
              {/* First prefix digit outside the left guard */}
              <text x={3} y={svgHeight - 3} textAnchor="start">
                {visual.firstDigit}
              </text>
              {/* Left 6 digits group */}
              <text
                x={(quietZoneModules + 24) * barWidth}
                y={svgHeight - 3}
                textAnchor="middle"
                letterSpacing="1"
              >
                {visual.leftDigits}
              </text>
              {/* Right 6 digits group (includes check digit) */}
              <text
                x={(quietZoneModules + 71) * barWidth}
                y={svgHeight - 3}
                textAnchor="middle"
                letterSpacing="1"
              >
                {visual.rightDigits}
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }

  // Fallback for generic formats (Code 128 / Internal)
  return (
    <div className={`inline-flex flex-col items-center justify-center p-2 rounded-lg bg-white border border-slate-200 ${className}`}>
      <div className="font-mono text-xs font-bold text-slate-800">{value}</div>
    </div>
  );
};
