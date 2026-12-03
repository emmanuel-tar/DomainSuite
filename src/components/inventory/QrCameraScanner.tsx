import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Product } from '../../types';
import { resolveProductFromScan } from '../../utils/qrCodeUtils';
import { Camera, CameraOff, Upload, Search, CheckCircle2, AlertCircle } from 'lucide-react';

interface QrCameraScannerProps {
  products: Product[];
  onProductResolved: (product: Product, rawPayload: string) => void;
  compact?: boolean;
}

export const QrCameraScanner: React.FC<QrCameraScannerProps> = ({
  products,
  onProductResolved,
  compact = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [lastScannedText, setLastScannedText] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle' | 'matched' | 'not_found'>('idle');

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleDecodedPayload = (raw: string, stopAfterMatch = false) => {
    setLastScannedText(raw);
    const matched = resolveProductFromScan(products, raw);
    if (matched) {
      setScanStatus('matched');
      if (stopAfterMatch) {
        stopCamera();
      }
      onProductResolved(matched, raw);
    } else {
      setScanStatus('not_found');
    }
  };

  const scanVideoFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (decoded && decoded.data) {
          handleDecodedPayload(decoded.data, true);
          return;
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanVideoFrame);
  };

  const startCamera = async () => {
    setCameraError(null);
    setScanStatus('idle');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Live camera access requires HTTPS or a supported browser. Use QR Image Upload or Manual SKU Scan below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current
            .play()
            .then(() => {
              rafRef.current = requestAnimationFrame(scanVideoFrame);
            })
            .catch(() => {
              setCameraError('Unable to start camera preview stream.');
              stopCamera();
            });
        }
      });
    } catch {
      setCameraError(
        'Camera permission denied or no rear/webcam detected. Upload a QR image or type/paste a SKU below.'
      );
      stopCamera();
    }
  };

  const handleUploadQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCameraError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded && decoded.data) {
          handleDecodedPayload(decoded.data, false);
        } else {
          setLastScannedText('No QR code detected inside uploaded image');
          setScanStatus('not_found');
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleDecodedPayload(manualInput.trim(), false);
  };

  return (
    <div className="space-y-3">
      {/* Camera Viewport & Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {!isCameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>Start Camera QR Scan</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <CameraOff className="w-4 h-4" />
            <span>Stop Camera</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4 text-slate-500" />
          <span>Scan QR Image</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadQrImage}
          className="hidden"
          aria-label="Upload QR code image to scan"
        />
      </div>

      {/* Live Video Stream */}
      {isCameraActive && (
        <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video max-h-64 flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-44 h-44 border-2 border-white/80 rounded-2xl shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
          </div>
          <span className="absolute bottom-2.5 px-3 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-medium">
            Point camera at any SKU QR label
          </span>
        </div>
      )}

      {/* Hidden Canvas for frame / image decoding */}
      <canvas ref={canvasRef} className="hidden" />

      {cameraError && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Manual / Hardware Scanner Input */}
      <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Scan or paste SKU, barcode, or ?skuLookup= URL..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0"
        >
          Lookup SKU
        </button>
      </form>

      {/* Quick Test Chips */}
      {!compact && products.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-medium mr-1">Quick test:</span>
          {products.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setManualInput(p.sku);
                handleDecodedPayload(p.sku, false);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 text-slate-700 dark:text-slate-300 font-mono font-semibold transition-colors"
            >
              {p.sku}
            </button>
          ))}
        </div>
      )}

      {/* Decode Status Banner */}
      {scanStatus === 'matched' && lastScannedText && (
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="truncate font-mono">Decoded: {lastScannedText}</span>
        </div>
      )}
      {scanStatus === 'not_found' && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>No matching SKU found for "{lastScannedText}".</span>
        </div>
      )}
    </div>
  );
};
