import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import type { Language } from '../types/sis';
import { t } from '../data/i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  onOpenApkSettings?: () => void;
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  onOpenApkSettings,
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const dict = t(lang);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'header'
      ? 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 min-h-[38px] sm:min-h-[40px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#4B5563] border-2 border-[#FFFFFF] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 min-h-[44px] bg-[#060E22] text-[#FFFFFF] hover:bg-[#030712] border-2 border-[#000000] rounded-lg text-xs sm:text-sm font-black transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        )}
        <span>{dict.pwa.installButton}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/70 p-2.5 sm:p-4"
        >
          <div className="w-full max-w-lg max-h-[92dvh] flex flex-col bg-[#FFFFFF] text-[#000000] border-4 border-[#060E22] rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 bg-[#060E22] text-[#FFFFFF] border-b-2 border-[#000000] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Smartphone className="w-5 h-5 shrink-0" />
                <h2 id="pwa-install-guide-title" className="text-sm sm:text-lg font-black truncate">
                  {dict.pwa.modalTitle}
                </h2>
              </div>
              <button
                type="button"
                aria-label={dict.pwa.close}
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 sm:space-y-4 overflow-y-auto">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowGuide(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] bg-[#060E22] text-[#FFFFFF] rounded-lg text-sm font-black cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{dict.pwa.triggerNativePrompt}</span>
                </button>
              )}

              <div className="p-4 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl space-y-2">
                <h3 className="text-sm font-black text-[#060E22]">{dict.pwa.androidTitle}</h3>
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm font-bold text-[#000000]">
                  <li>{dict.pwa.androidStep1}</li>
                  <li>{dict.pwa.androidStep2}</li>
                  <li>{dict.pwa.androidStep3}</li>
                </ol>
              </div>

              {(isIOS || !isInstallable) && (
                <div className="p-4 bg-[#F9FAFB] border-2 border-[#000000] rounded-xl space-y-2">
                  <h3 className="text-sm font-black text-[#060E22]">{dict.pwa.iosTitle}</h3>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm font-bold text-[#000000]">
                    <li>{dict.pwa.iosStep1}</li>
                    <li>{dict.pwa.iosStep2}</li>
                  </ol>
                </div>
              )}

              <div className="p-4 bg-[#E5E7EB] border-2 border-[#000000] rounded-xl space-y-2">
                <h3 className="text-xs sm:text-sm font-black text-[#000000]">{dict.pwa.apkNoteTitle}</h3>
                <p className="text-xs font-bold text-[#000000]">{dict.pwa.apkNoteBody}</p>
                {onOpenApkSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowGuide(false);
                      onOpenApkSettings();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#060E22] text-[#FFFFFF] rounded-lg text-xs font-black cursor-pointer"
                  >
                    <span>{dict.pwa.openApkTools}</span>
                  </button>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-5 py-2.5 min-h-[42px] bg-[#FFFFFF] border-2 border-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
                >
                  {dict.pwa.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
