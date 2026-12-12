import { WifiOff, X } from 'lucide-react';
import React from 'react';

interface OfflineIndicatorProps {
  isOffline: boolean;
  dismissed: boolean;
  onDismiss: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  isOffline,
  dismissed,
  onDismiss,
}) => {
  if (!isOffline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-banner"
      className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50/95 px-4 py-2.5 text-xs font-medium text-amber-950 shadow-lg backdrop-blur-md dark:border-amber-500/40 dark:bg-amber-950/95 dark:text-amber-100 sm:text-sm"
    >
      <div className="flex min-w-0 items-center gap-2">
        <WifiOff
          className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <span className="leading-snug">
          التطبيق في وضع عدم الاتصال — جميع الألغاز والتقدم محفوظة محليًا
        </span>
      </div>

      <button
        type="button"
        data-testid="offline-dismiss-btn"
        onClick={onDismiss}
        aria-label="إغلاق إشعار عدم الاتصال"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-amber-800 transition hover:bg-amber-200/70 dark:text-amber-200 dark:hover:bg-amber-900/70"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
