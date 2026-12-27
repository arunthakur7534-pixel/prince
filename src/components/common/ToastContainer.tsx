import React from 'react';
import {CheckCircle2, AlertCircle, Info, X} from 'lucide-react';
import {useGym} from '../../context/GymContext';

export const ToastContainer: React.FC = () => {
  const {toasts, dismissToast} = useGym();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)]"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${
            t.tone === 'success'
              ? 'border-emerald-500/30 bg-[#0d1912]/95 text-emerald-100'
              : t.tone === 'error'
              ? 'border-red-500/30 bg-[#1a0d0e]/95 text-red-100'
              : 'border-white/15 bg-[#16181e]/95 text-[#f4f4f6]'
          }`}
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          ) : t.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#d4a03a] mt-0.5" />
          )}
          <span className="flex-1 text-xs leading-relaxed">{t.title}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-[#a1a6b0] hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
