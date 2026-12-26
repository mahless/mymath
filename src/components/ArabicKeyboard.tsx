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
    'flex min-h-[36px] sm:min-h-[38px] items-center justify-center bg-white text-sm sm:text-base font-bold text-[#1E293B] transition hover:bg-[#EEF2FF] hover:text-[#3B5BDB] active:bg-[#3B5BDB]/15 disabled:bg-[#F4F7FC] disabled:text-slate-400 dark:bg-[#172136] dark:text-slate-100 dark:hover:bg-[#1E2B45] dark:hover:text-[#93A8FF] dark:active:bg-[#3B5BDB]/30 dark:disabled:bg-[#131C30] dark:disabled:text-slate-600';

  return (
    <div
      dir="ltr"
      data-testid="arabic-keyboard"
      className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border-2 border-[#CBD5E1] bg-[#CBD5E1] shadow-[0_4px_0_var(--game-card-ledge)] dark:border-[#2C3D5E] dark:bg-[#2C3D5E]"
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
            className="flex min-h-[36px] items-center justify-center bg-[#EFF3F8] text-[#1E293B] transition hover:bg-[#FFF8E6] hover:text-[#B45309] active:bg-[#F59E0B]/20 disabled:text-slate-300 dark:bg-[#1E2B45] dark:text-slate-200 dark:hover:bg-[#F59E0B]/20 dark:hover:text-[#FBBF24] dark:disabled:text-slate-600 sm:min-h-[38px]"
          >
            <Delete className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
