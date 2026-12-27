import React, {useEffect, useState} from 'react';
import {Download, Share, X} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export const PWAInstallButton: React.FC<{className?: string; compact?: boolean}> = ({
  className = '',
  compact = false,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));
    setIsAndroid(/android/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  };

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={handleInstall}
        className={`inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#181a1f] px-3 py-2 text-xs font-medium text-[#f4f4f6] hover:bg-[#22252c] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      >
        <Download className="h-3.5 w-3.5 text-[#d4a03a]" />
        {compact ? 'Install' : 'Install App'}
      </button>
    );
  }

  if (isIOS || isAndroid) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#181a1f] px-3 py-2 text-xs font-medium text-[#f4f4f6] hover:bg-[#22252c] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          {isIOS ? (
            <Share className="h-3.5 w-3.5 text-[#d4a03a]" />
          ) : (
            <Download className="h-3.5 w-3.5 text-[#d4a03a]" />
          )}
          {compact ? 'Install' : isIOS ? 'Install on iOS' : 'Install App'}
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121316] p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-white">Install RBSS Power Gym</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="rounded-lg p-1.5 text-[#a1a6b0] hover:bg-white/5 hover:text-white cursor-pointer"
                  aria-label="Close install instructions"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {isIOS ? (
                <ol className="mt-4 space-y-2.5 text-sm text-[#a1a6b0] list-decimal list-inside">
                  <li>Tap the <span className="font-medium text-white">Share</span> button in Safari toolbar.</li>
                  <li>Scroll down and tap <span className="font-medium text-white">Add to Home Screen</span>.</li>
                  <li>Tap <span className="font-medium text-white">Add</span> to launch like a native app.</li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-2.5 text-sm text-[#a1a6b0] list-decimal list-inside">
                  <li>Open this link in <span className="font-medium text-white">Google Chrome</span> on your Android phone.</li>
                  <li>Tap the <span className="font-medium text-white">⋮ (three dots)</span> menu at the top right.</li>
                  <li>Tap <span className="font-medium text-white">Install app</span> or <span className="font-medium text-white">Add to Home screen</span>.</li>
                  <li>Confirm <span className="font-medium text-white">Install</span> — RBSS Power Gym will appear on your phone like an APK app.</li>
                </ol>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#dc2626] py-2.5 text-sm font-medium text-white hover:bg-[#b91c1c] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
