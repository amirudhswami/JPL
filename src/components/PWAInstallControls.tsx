import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  WifiOff,
  X
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const appUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://ais-pre-dqnnqusx2jjzyudelehl6o-697621628826.asia-northeast1.run.app';

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowInstallGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-[#121218] text-amber-300 font-semibold hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-3.5 text-sm'
        }`}
      >
        {isIOS ? <Smartphone className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        <span>Install App</span>
      </button>

      {showInstallGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-app-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#121218] border border-amber-500/35 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-amber-400" />
                </span>
                <div>
                  <h3 id="install-app-title" className="font-display text-2xl font-bold text-white">
                    Install JPL App
                  </h3>
                  <p className="text-xs text-stone-400">Add JPL to your phone or desktop</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Close install instructions"
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-2.5">
                <p className="text-xs text-amber-200 leading-relaxed">
                  Open JPL in a direct browser tab first so your phone or computer shows the 1-tap
                  <strong className="text-white"> Install App</strong> prompt.
                </p>
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Standalone App Tab</span>
                </a>
              </div>
            )}

            <div className="space-y-3 text-xs sm:text-sm text-stone-300">
              <div className="rounded-lg bg-[#0B0B0F] border border-white/10 p-3.5 space-y-1">
                <div className="font-semibold text-amber-300">Android (Chrome)</div>
                <p className="text-stone-400 leading-relaxed">
                  Tap the <strong className="text-stone-200">⋮</strong> browser menu and choose{' '}
                  <strong className="text-stone-200">Install app</strong> or{' '}
                  <strong className="text-stone-200">Add to Home screen</strong>.
                </p>
              </div>

              <div className="rounded-lg bg-[#0B0B0F] border border-white/10 p-3.5 space-y-1">
                <div className="font-semibold text-amber-300">iPhone / iPad (Safari)</div>
                <p className="text-stone-400 leading-relaxed">
                  Tap the <strong className="text-stone-200">Share</strong> button and select{' '}
                  <strong className="text-stone-200">Add to Home Screen</strong>.
                </p>
              </div>

              <div className="rounded-lg bg-[#0B0B0F] border border-white/10 p-3.5 space-y-1">
                <div className="font-semibold text-amber-300">Laptop / Desktop (Chrome / Edge)</div>
                <p className="text-stone-400 leading-relaxed">
                  Click the <strong className="text-stone-200">Install</strong> icon on the right
                  side of the address bar.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0B0B0F] py-2.5 px-4 text-xs font-semibold text-stone-200 hover:border-amber-500/40 transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy App Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="flex-1 rounded-lg bg-amber-500 py-2.5 px-4 text-xs font-bold text-stone-950 hover:bg-amber-400 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#16161E] border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400" />
      <span>Offline Mode — Live updates pause until reconnected.</span>
    </div>
  );
}
