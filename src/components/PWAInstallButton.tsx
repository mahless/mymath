import { Download, Share, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);

  useEffect(() => {
    const handleClose = () => setShowIOSGuide(false);
    window.addEventListener('mathcross:close-ios-guide', handleClose);
    return () => window.removeEventListener('mathcross:close-ios-guide', handleClose);
  }, []);

  const openIOSGuide = () => {
    setShowIOSGuide(true);
    window.history.pushState({ mathcrossDepth: 2, view: 'ios_guide' }, '');
  };

  const closeIOSGuide = () => {
    setShowIOSGuide(false);
    if (window.history.state?.view === 'ios_guide') {
      window.dispatchEvent(new CustomEvent('mathcross:ignore-next-pop'));
      window.history.back();
    }
  };

  if (isInstalled) {
    return null;
  }

  const canShowFloating = (isInstallable || isIOS) && !promptDismissed;

  if (!canShowFloating && !showIOSGuide) {
    return null;
  }

  return (
    <>
      {canShowFloating && (
        <div
          role="region"
          aria-label="تثبيت التطبيق"
          data-testid="pwa-install-floating"
          className="gcard-blue pointer-events-auto flex w-full max-w-lg items-center justify-between gap-2.5 p-3 sm:gap-3 sm:px-4 sm:py-3.5"
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              data-testid="pwa-install-dismiss-btn"
              onClick={() => setPromptDismissed(true)}
              aria-label="إغلاق نافذة التثبيت"
              className="gbtn gbtn-surface flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#52627A] dark:text-[#9EB0CE]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="font-game text-xs font-bold leading-relaxed text-[#1E293B] dark:text-white sm:text-sm">
              تثبيت تطبيق &quot;ألعاب العقل&quot; علي الهاتف لاستخدامه بدون انترنت
            </p>
          </div>

          <button
            type="button"
            data-testid="pwa-install-btn"
            onClick={isInstallable ? () => void install() : openIOSGuide}
            aria-label="تثبيت"
            className="gbtn gbtn-blue inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold sm:text-sm whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>تثبيت</span>
          </button>
        </div>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إرشادات التثبيت على iOS"
          data-ios-guide-open="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/68 px-4 pt-10 pb-8 sm:pt-16"
        >
          <div className="gmodal w-full max-w-sm p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-game text-base font-extrabold text-[#1E293B] dark:text-white">
                تثبيت التطبيق على iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={closeIOSGuide}
                aria-label="إغلاق"
                className="gbtn gbtn-surface flex h-10 w-10 items-center justify-center rounded-2xl text-[#52627A] dark:text-[#9EB0CE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm font-medium leading-relaxed text-[#52627A] dark:text-[#9EB0CE]">
              <li className="flex items-center gap-2">
                <span>1. اضغط على زر المشاركة</span>
                <Share className="inline h-4 w-4 text-[#3B5BDB] dark:text-[#748FFC]" />
                <span>في شريط سفاري.</span>
              </li>
              <li>2. مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية».</li>
            </ol>
            <button
              type="button"
              onClick={closeIOSGuide}
              className="gbtn gbtn-navy mt-5 w-full min-h-[46px] rounded-2xl py-2.5 text-sm font-extrabold"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
