import { Delete } from 'lucide-react';
import React from 'react';

interface ArabicKeyboardProps {
  disabled: boolean;
  onChar: (ch: string) => void;
  onBackspace: () => void;
}

/**
 * Compact 3-row Arabic crossword keyboard matching the standard mobile Gboard layout
 * (3 rows × 11 columns ordered physically left-to-right).
 * Equivalent orthographic letters automatically resolve to the target cell's exact form
 * (e.g. ا ↔ أ/إ/آ, ه ↔ ة, ي ↔ ى, ء ↔ ئ/ؤ).
 */
const ROW_1 = ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'];
const ROW_2 = ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'];
const ROW_3_LETTERS = ['ذ', 'ء', 'ؤ', 'ر', 'ى', 'ة', 'و', 'ز', 'ظ', 'د'];

export const ArabicKeyboard: React.FC<ArabicKeyboardProps> = ({
  disabled,
  onChar,
  onBackspace,
}) => {
  const keyClass =
    'flex min-h-[36px] sm:min-h-[38px] items-center justify-center bg-white text-sm sm:text-base font-bold text-slate-900 transition hover:bg-indigo-50 hover:text-indigo-700 active:bg-indigo-100 disabled:bg-slate-50 disabled:text-slate-400 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:active:bg-slate-700 dark:disabled:bg-slate-900/70 dark:disabled:text-slate-600';

  return (
    <div
      dir="ltr"
      data-testid="arabic-keyboard"
      className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-200/90 shadow-xs dark:border-slate-700/80 dark:bg-slate-700/80"
    >
      <div className="space-y-[1px]">
        {/* Row 1 (11 keys L→R) */}
        <div data-testid="arabic-keyboard-row-1" className="grid grid-cols-11 gap-[1px]">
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

        {/* Row 2 (11 keys L→R) */}
        <div data-testid="arabic-keyboard-row-2" className="grid grid-cols-11 gap-[1px]">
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

        {/* Row 3 (10 letters L→R + Backspace on far right = 11 cols) */}
        <div data-testid="arabic-keyboard-row-3" className="grid grid-cols-11 gap-[1px]">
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
            disabled={disabled}
            data-testid="kbd-backspace"
            onClick={onBackspace}
            aria-label="حذف حرف"
            className="flex min-h-[36px] items-center justify-center bg-slate-50 text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 active:bg-rose-100 disabled:text-slate-300 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 dark:disabled:text-slate-600 sm:min-h-[38px]"
          >
            <Delete className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
