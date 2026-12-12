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
          className="pointer-events-auto flex w-full max-w-lg items-center justify-between gap-2.5 rounded-2xl border border-indigo-200/90 bg-white/95 p-3 shadow-xl ring-1 ring-indigo-500/10 backdrop-blur-md dark:border-indigo-700/60 dark:bg-slate-900/95 dark:ring-indigo-400/15 sm:gap-3 sm:px-4 sm:py-3.5"
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              data-testid="pwa-install-dismiss-btn"
              onClick={() => setPromptDismissed(true)}
              aria-label="إغلاق نافذة التثبيت"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="text-xs font-semibold leading-relaxed text-slate-800 dark:text-slate-100 sm:text-sm">
              تثبيت تطبيق &quot;تقاطع الألغاز&quot; علي الهاتف لاستخدامه بدون انترنت
            </p>
          </div>

          <button
            type="button"
            data-testid="pwa-install-btn"
            onClick={isInstallable ? () => void install() : openIOSGuide}
            aria-label="تثبيت"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] dark:bg-indigo-500 dark:hover:bg-indigo-600 sm:text-sm whitespace-nowrap"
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
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تثبيت التطبيق على iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={closeIOSGuide}
                aria-label="إغلاق"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span>1. اضغط على زر المشاركة</span>
                <Share className="inline h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>في شريط سفاري.</span>
              </li>
              <li>2. مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية».</li>
            </ol>
            <button
              type="button"
              onClick={closeIOSGuide}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
