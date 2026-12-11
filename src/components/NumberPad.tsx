import { Delete, Eraser } from 'lucide-react';
import React from 'react';

interface NumberPadProps {
  disabled: boolean;
  maxDigit?: number;
  hideZero?: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}

export const NumberPad: React.FC<NumberPadProps> = ({
  disabled,
  maxDigit = 9,
  hideZero = false,
  onDigit,
  onBackspace,
  onClear,
}) => {
  const digits = Array.from({ length: maxDigit }, (_, i) => String(i + 1));
  const colsClass =
    maxDigit <= 4
      ? 'grid-cols-4'
      : maxDigit <= 6
        ? 'grid-cols-3'
        : hideZero
          ? 'grid-cols-5'
          : 'grid-cols-5';

  return (
    <div
      dir="ltr"
      data-testid="number-pad"
      className="mx-auto w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900/95 sm:p-2.5"
    >
      <div className={`grid ${colsClass} gap-1.5 sm:gap-2`}>
        {digits.map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => onDigit(d)}
            aria-label={`الرقم ${d}`}
            className="flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-num text-lg font-bold text-slate-900 transition hover:bg-slate-100 active:scale-95 disabled:opacity-40 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 sm:min-h-[48px] sm:text-xl"
          >
            {d}
          </button>
        ))}
        {!hideZero && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDigit('0')}
            aria-label="الرقم 0"
            className="flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-num text-lg font-bold text-slate-900 transition hover:bg-slate-100 active:scale-95 disabled:opacity-40 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 sm:min-h-[48px] sm:text-xl"
          >
            0
          </button>
        )}
      </div>

      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:mt-2 sm:gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={onBackspace}
          aria-label="حذف رقم"
          className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 text-sm font-medium text-slate-700 transition hover:bg-slate-200/70 active:scale-[0.98] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[44px]"
        >
          <Delete className="h-4 w-4" aria-hidden="true" />
          <span>تراجع</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          aria-label="مسح الخانة"
          className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 text-sm font-medium text-slate-700 transition hover:bg-slate-200/70 active:scale-[0.98] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[44px]"
        >
          <Eraser className="h-4 w-4" aria-hidden="true" />
          <span>مسح الخانة</span>
        </button>
      </div>
    </div>
  );
};
