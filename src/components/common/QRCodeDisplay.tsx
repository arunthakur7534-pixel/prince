import React, {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import {Download} from 'lucide-react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  label?: string;
  downloadName?: string;
  showDownload?: boolean;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  value,
  size = 200,
  label,
  downloadName = 'rbss-qr-code.png',
  showDownload = false,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'RBSS-POWER-GYM', {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0a0a0c',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError('');
        }
      })
      .catch(() => {
        if (active) setError('Unable to generate QR code');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = downloadName;
    link.click();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="rounded-xl bg-white p-3 shadow-sm"
        style={{width: size + 24, height: size + 24}}
      >
        {error ? (
          <div className="flex h-full w-full items-center justify-center text-xs text-neutral-600 text-center">
            {error}
          </div>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt={label || 'QR Code'}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="h-full w-full animate-pulse rounded-lg bg-neutral-200" />
        )}
      </div>
      {label && <p className="text-xs font-mono-tabular text-[#a1a6b0] text-center">{label}</p>}
      {showDownload && dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#181a1f] px-3.5 py-2 text-xs font-medium text-[#f4f4f6] hover:bg-[#22252c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Download QR PNG
        </button>
      )}
    </div>
  );
};
