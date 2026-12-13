import { ArrowLeftRight, Delete, Eraser } from 'lucide-react';
import React from 'react';
import type { CrosswordDirection } from '../engine/types';

interface ArabicKeyboardProps {
  disabled: boolean;
  direction: CrosswordDirection;
  canToggleDirection: boolean;
  onChar: (ch: string) => void;
  onBackspace: () => void;
  onClearCell: () => void;
  onToggleDirection: () => void;
}

/**
 * Compact 3-row Arabic RTL crossword keyboard (29 unified base letters + 3 controls).
 * Unified keys automatically resolve to exact orthography on input:
 * - ا → ا / أ / إ / آ
 * - ه → ه / ة
 * - ي → ي / ى
 * - ء → ء / ئ / ؤ
 */
const ROW_1 = ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'];
const ROW_2 = ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'];
const ROW_3_LETTERS = ['ذ', 'ء', 'ر', 'و', 'ز', 'ظ'];

export const ArabicKeyboard: React.FC<ArabicKeyboardProps> = ({
  disabled,
  direction,
  canToggleDirection,
  onChar,
  onBackspace,
  onClearCell,
  onToggleDirection,
}) => {
  const keyClass =
    'flex min-h-[42px] sm:min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm sm:text-base font-bold text-slate-900 transition hover:bg-indigo-50 hover:border-indigo-300 active:scale-95 disabled:opacity-40 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';

  const actionBtnBase =
    'col-span-2 flex min-h-[42px] sm:min-h-[44px] items-center justify-center gap-0.5 sm:gap-1 rounded-xl border px-1 sm:px-1.5 text-[11px] sm:text-xs font-bold transition active:scale-95 disabled:opacity-40';

  return (
    <div
      dir="rtl"
      data-testid="arabic-keyboard"
      className="mx-auto w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900/95 sm:p-2.5"
    >
      <div className="space-y-1.5">
        {/* Row 1 (12 keys) */}
        <div data-testid="arabic-keyboard-row-1" className="grid grid-cols-12 gap-[3px] sm:gap-1">
          {ROW_1.map((ch) => (
            <button
              key={ch}
              type="button"
              disabled={disabled}
              data-testid={`kbd-char-${ch}`}
              onClick={() => onChar(ch)}
              aria-label={`الحرف ${ch}`}
              className={keyClass}
            >
              {ch}
            </button>
          ))}
        </div>

        {/* Row 2 (11 keys) */}
        <div data-testid="arabic-keyboard-row-2" className="grid grid-cols-11 gap-1">
          {ROW_2.map((ch) => (
            <button
              key={ch}
              type="button"
              disabled={disabled}
              data-testid={`kbd-char-${ch}`}
              onClick={() => onChar(ch)}
              aria-label={`الحرف ${ch}`}
              className={keyClass}
            >
              {ch}
            </button>
          ))}
        </div>

        {/* Row 3 (6 letters + Direction Toggle + Backspace + Clear = 12 cols) */}
        <div data-testid="arabic-keyboard-row-3" className="grid grid-cols-12 gap-[3px] sm:gap-1">
          {ROW_3_LETTERS.map((ch) => (
            <button
              key={ch}
              type="button"
              disabled={disabled}
              data-testid={`kbd-char-${ch}`}
              onClick={() => onChar(ch)}
              aria-label={`الحرف ${ch}`}
              className={keyClass}
            >
              {ch}
            </button>
          ))}

          <button
            type="button"
            disabled={!canToggleDirection}
            data-testid="kbd-toggle-dir"
            onClick={onToggleDirection}
            aria-label={direction === 'across' ? 'تبديل إلى رأسي' : 'تبديل إلى أفقي'}
            className={`${actionBtnBase} border-indigo-200 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700/60 dark:bg-indigo-950/60 dark:text-indigo-300`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{direction === 'across' ? 'أفقي' : 'رأسي'}</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            data-testid="kbd-backspace"
            onClick={onBackspace}
            aria-label="حذف حرف"
            className={`${actionBtnBase} border-slate-200 bg-slate-100/90 font-semibold text-slate-700 hover:bg-slate-200/80 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700`}
          >
            <Delete className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>حذف</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            data-testid="kbd-clear"
            onClick={onClearCell}
            aria-label="مسح الخانة"
            className={`${actionBtnBase} border-slate-200 bg-slate-100/90 font-semibold text-slate-700 hover:bg-slate-200/80 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700`}
          >
            <Eraser className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>مسح</span>
          </button>
        </div>
      </div>
    </div>
  );
};
