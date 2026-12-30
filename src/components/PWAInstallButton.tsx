import React, { useState } from 'react';
import { Download, Monitor, Smartphone, X } from 'lucide-react';
import { Language } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'header' | 'footer' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'header',
}) => {
  const isOm = lang === 'om';
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  const label =
    variant === 'header'
      ? isOm
        ? 'App Buufadhu'
        : 'Install App'
      : isOm
        ? 'Desktop & Android irratti Buufadhu'
        : 'Install on Desktop & Android';

  const buttonClass =
    variant === 'footer'
      ? 'inline-flex items-center gap-1.5 text-blue-100/90 hover:text-[#E5C97B] transition-colors cursor-pointer'
      : variant === 'banner'
        ? 'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8A44D] text-[#071A33] text-xs font-bold hover:bg-[#E5C97B] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : 'hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#0B2545]/20 bg-[#F2F5F9] text-xs font-semibold text-[#0B2545] hover:border-[#0B2545] hover:bg-white transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
        title={isOm ? 'Weebsaayiticha akka appii buufadhu' : 'Install as Desktop or Android app'}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#071A33]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="max-w-md w-full bg-white rounded-2xl border border-[#C8A44D]/50 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B2545] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#C8A44D]/40">
              <div>
                <h3 className="font-display text-lg font-bold">
                  {isOm ? 'Markaza Qur’aanaa Buufadhu (App)' : 'Install Markaza Qur’aanaa App'}
                </h3>
                <p className="text-xs text-[#E5C97B]">
                  {isOm ? 'Desktop, Android & iPhone irratti' : 'Available on Desktop, Android & iOS'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-[#1F2937]">
              <div
                className={`p-3.5 rounded-xl border ${
                  !isIOS && !isAndroid
                    ? 'bg-[#F2F5F9] border-[#0B2545]/30'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="font-bold text-[#0B2545] flex items-center gap-2 mb-1">
                  <Monitor className="w-4 h-4 text-[#A68432]" />
                  <span>{isOm ? 'Desktop (Windows / Mac / Linux)' : 'Desktop (Chrome / Edge)'}</span>
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isOm
                    ? 'Baara teessoo (address bar) mirga irratti mallattoo "Install" tuqi, ykn baafata biraawzarii (⋮) → "Install Markaza Qur’aanaa" filadhu.'
                    : 'Click the Install icon on the right side of the address bar, or open menu (⋮) → "Save and share" / "Install Markaza Qur’aanaa".'}
                </p>
              </div>

              <div
                className={`p-3.5 rounded-xl border ${
                  isAndroid
                    ? 'bg-[#F2F5F9] border-[#0B2545]/30'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="font-bold text-[#0B2545] flex items-center gap-2 mb-1">
                  <Smartphone className="w-4 h-4 text-[#A68432]" />
                  <span>{isOm ? 'Android (Chrome / Samsung Internet)' : 'Android (Chrome)'}</span>
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isOm
                    ? 'Tuqaa sadii (⋮) olii mirgaa tuqi, sana booda "Install app" ykn "Add to Home screen" filadhu.'
                    : 'Tap the three-dot menu (⋮) in Chrome, then tap "Install app" or "Add to Home screen".'}
                </p>
              </div>

              {isIOS && (
                <div className="p-3.5 rounded-xl border bg-[#F2F5F9] border-[#0B2545]/30">
                  <p className="font-bold text-[#0B2545] mb-1">
                    {isOm ? 'iPhone / iPad (Safari)' : 'iPhone / iPad (Safari)'}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isOm
                      ? 'Mallattoo Share tuqi, gadi bu’iitii "Add to Home Screen" filadhu.'
                      : 'Tap the Share button in Safari, scroll down, and tap "Add to Home Screen".'}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer"
              >
                {isOm ? 'Cufi' : 'Got It'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
