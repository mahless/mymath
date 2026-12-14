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
    'flex min-h-[42px] sm:min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm sm:text-base font-bold text-slate-900 transition hover:bg-indigo-50 hover:border-indigo-300 active:scale-95 disabled:opacity-40 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';

  return (
    <div
      dir="ltr"
      data-testid="arabic-keyboard"
      className="mx-auto w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900/95 sm:p-2.5"
    >
      <div className="space-y-1.5">
        {/* Row 1 (11 keys L→R) */}
        <div data-testid="arabic-keyboard-row-1" className="grid grid-cols-11 gap-[3px] sm:gap-1">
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
        <div data-testid="arabic-keyboard-row-2" className="grid grid-cols-11 gap-[3px] sm:gap-1">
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
        <div data-testid="arabic-keyboard-row-3" className="grid grid-cols-11 gap-[3px] sm:gap-1">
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
            className="flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100/95 text-slate-700 transition hover:bg-slate-200/80 active:scale-95 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-200 dark:hover:bg-slate-700 sm:min-h-[44px]"
          >
            <Delete className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
