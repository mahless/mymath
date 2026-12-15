import { Delete, RotateCcw, Sparkles } from 'lucide-react';
import React from 'react';

interface NumberPadProps {
  disabled: boolean;
  maxDigit?: number;
  hideZero?: boolean;
  completedDigits?: ReadonlySet<string>;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onRestart: () => void;
  restartLabel: string;
  onNextPuzzle?: () => void;
}

export const NumberPad: React.FC<NumberPadProps> = ({
  disabled,
  maxDigit = 9,
  hideZero = false,
  completedDigits,
  onDigit,
  onBackspace,
  onRestart,
  restartLabel,
  onNextPuzzle,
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
        {digits.map((d) => {
          const isCompleted = Boolean(completedDigits?.has(d));
          return (
            <button
              key={d}
              type="button"
              disabled={disabled}
              data-digit-completed={isCompleted ? 'true' : 'false'}
              onClick={() => onDigit(d)}
              aria-label={isCompleted ? `الرقم ${d} (مكتمل)` : `الرقم ${d}`}
              className={`flex min-h-[44px] items-center justify-center rounded-xl border font-num text-lg font-bold transition active:scale-95 disabled:opacity-40 sm:min-h-[48px] sm:text-xl ${
                isCompleted
                  ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700/75 opacity-60 hover:opacity-90 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300/75'
                  : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {d}
            </button>
          );
        })}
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

      <div
        dir="rtl"
        data-testid="numpad-action-row"
        className="mt-1.5 flex items-center gap-1.5 sm:mt-2 sm:gap-2"
      >
        <button
          type="button"
          disabled={disabled}
          data-testid="numpad-backspace"
          onClick={onBackspace}
          aria-label="تراجع"
          title="تراجع"
          className="flex min-h-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 text-slate-700 transition hover:bg-slate-200/70 active:scale-[0.98] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[44px] sm:px-4"
        >
          <Delete className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-testid="numpad-restart"
          onClick={onRestart}
          className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[44px] sm:px-3"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{restartLabel}</span>
        </button>

        {onNextPuzzle && (
          <button
            type="button"
            data-testid="numpad-next"
            onClick={onNextPuzzle}
            className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[44px] sm:px-3"
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>لغز آخر</span>
          </button>
        )}
      </div>
    </div>
  );
};
