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
      className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2.5 rounded-2xl border-2 border-[#F59E0B] bg-[#FFF8E6] px-4 py-2.5 text-xs font-bold text-[#1E293B] shadow-[0_4px_0_rgba(180,83,9,0.28)] dark:border-[#FBBF24]/70 dark:bg-[#2A2010] dark:text-[#FDE68A] dark:shadow-[0_4px_0_rgba(10,16,30,0.75)] sm:text-sm"
    >
      <div className="flex min-w-0 items-center gap-2">
        <WifiOff
          className="h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]"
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
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#92400E] transition hover:bg-[#F59E0B]/20 dark:text-[#FCD34D] dark:hover:bg-[#F59E0B]/20"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
