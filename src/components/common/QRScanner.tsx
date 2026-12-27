import React, {useEffect, useRef, useState} from 'react';
import {Html5Qrcode} from 'html5-qrcode';
import {Camera, CameraOff, CheckCircle2, AlertCircle, QrCode} from 'lucide-react';
import {useGym} from '../../context/GymContext';

interface QRScannerProps {
  recordedBy: string;
}

export const QRScanner: React.FC<QRScannerProps> = ({recordedBy}) => {
  const {state, recordAttendance, notify} = useGym();
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [lastResult, setLastResult] = useState<{
    ok: boolean;
    duplicate?: boolean;
    message: string;
  } | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{text: string; ts: number}>({text: '', ts: 0});

  const stopCamera = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
      scannerRef.current?.clear();
    } catch {
      // Ignore cleanup errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const handleScanText = (text: string, method: 'qr' | 'manual') => {
    const now = Date.now();
    if (method === 'qr' && lastScanRef.current.text === text && now - lastScanRef.current.ts < 3000) {
      return;
    }
    lastScanRef.current = {text, ts: now};
    const res = recordAttendance(text, method, recordedBy);
    setLastResult({ok: res.ok, duplicate: res.duplicate, message: res.message});
    notify(res.message, res.ok ? 'success' : res.duplicate ? 'info' : 'error');
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const instance = new Html5Qrcode('rbss-qr-reader');
      scannerRef.current = instance;
      await instance.start(
        {facingMode: 'environment'},
        {fps: 10, qrbox: {width: 220, height: 220}},
        (decodedText) => {
          handleScanText(decodedText, 'qr');
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera permission denied or no camera detected. Use the manual Member ID check-in below.'
      );
      setCameraActive(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleScanText(manualInput, 'manual');
    setManualInput('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white tracking-tight">
            QR Check-In Scanner
          </h3>
          <p className="text-sm text-[#a1a6b0]">
            Scan a member&apos;s unique RBSS QR pass. Duplicate entries on the same day are blocked automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            cameraActive
              ? 'border border-white/15 bg-[#181a1f] text-white hover:bg-[#22252c]'
              : 'bg-[#dc2626] text-white hover:bg-[#b91c1c]'
          }`}
        >
          {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
          {cameraActive ? 'Stop Camera' : 'Start QR Camera'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-2xl border border-white/[0.08] bg-[#121316] p-4">
          <div
            id="rbss-qr-reader"
            className={`w-full overflow-hidden rounded-xl bg-[#0a0a0c] ${
              cameraActive ? 'min-h-[260px]' : 'h-[240px] flex flex-col items-center justify-center'
            }`}
          >
            {!cameraActive && (
              <div className="text-center px-6">
                <QrCode className="h-12 w-12 text-[#707582] mx-auto" />
                <p className="mt-3 text-sm text-[#a1a6b0]">
                  Camera preview is off. Tap &ldquo;Start QR Camera&rdquo; to scan member passes.
                </p>
              </div>
            )}
          </div>
          {cameraError && (
            <p className="mt-3 text-xs text-amber-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </p>
          )}
        </div>

        <div className="space-y-4">
          <form
            onSubmit={handleManualSubmit}
            className="rounded-2xl border border-white/[0.08] bg-[#121316] p-5 space-y-3"
          >
            <label className="block text-sm font-medium text-white" htmlFor="manual-member-code">
              Manual Check-In (Member ID or QR Token)
            </label>
            <div className="flex gap-2">
              <input
                id="manual-member-code"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. RBSS-2026-0001"
                className="flex-1 min-w-0 rounded-lg border border-white/10 bg-[#0a0a0c] px-3.5 py-2.5 text-sm font-mono-tabular text-white placeholder-[#707582] focus:border-[#dc2626] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#d4a03a] px-4 py-2.5 text-sm font-semibold text-[#0a0a0c] hover:bg-[#c08f2f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Check In
              </button>
            </div>
            <div className="pt-2 border-t border-white/[0.06]">
              <p className="text-xs text-[#707582] mb-2">Quick-test with preview Member IDs:</p>
              <div className="flex flex-wrap gap-2">
                {state.members.slice(0, 4).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleScanText(m.memberCode, 'qr')}
                    className="rounded-md border border-white/10 bg-[#181a1f] px-2.5 py-1 text-xs font-mono-tabular text-[#d1d5db] hover:border-[#d4a03a]/50 hover:text-white transition-colors cursor-pointer"
                  >
                    {m.memberCode}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {lastResult && (
            <div
              role="status"
              className={`rounded-xl border p-4 flex items-start gap-3 text-sm ${
                lastResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : lastResult.duplicate
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                  : 'border-red-500/30 bg-red-500/10 text-red-200'
              }`}
            >
              {lastResult.ok ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle
                  className={`h-5 w-5 shrink-0 ${
                    lastResult.duplicate ? 'text-amber-400' : 'text-red-400'
                  }`}
                />
              )}
              <span>{lastResult.message}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
