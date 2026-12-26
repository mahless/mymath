import { Delete, Pencil, RotateCcw, Sparkles } from 'lucide-react';
import React from 'react';

interface NumberPadProps {
  disabled: boolean;
  maxDigit?: number;
  hideZero?: boolean;
  notesMode?: boolean;
  onToggleNotesMode?: () => void;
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
  notesMode = false,
  onToggleNotesMode,
  completedDigits,
  onDigit,
  onBackspace,
  onRestart,
  restartLabel,
  onNextPuzzle,
}) => {
  const digits = Array.from({ length: maxDigit }, (_, i) => String(i + 1));
  const backspaceInGrid = Boolean(onToggleNotesMode);

  const colsClass = backspaceInGrid
    ? maxDigit <= 4
      ? 'grid-cols-5'
      : maxDigit <= 6
        ? 'grid-cols-4'
        : 'grid-cols-5'
    : maxDigit <= 4
      ? 'grid-cols-4'
      : maxDigit <= 6
        ? 'grid-cols-3'
        : 'grid-cols-5';

  return (
    <div
      dir="ltr"
      data-testid="number-pad"
      className="gcard mx-auto w-full max-w-sm p-2.5 sm:p-3"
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
              className={`gbtn flex min-h-[46px] items-center justify-center rounded-xl font-num text-lg font-extrabold sm:min-h-[50px] sm:text-xl ${
                isCompleted
                  ? 'gbtn-soft-teal opacity-65 hover:opacity-95'
                  : notesMode
                    ? 'border-dashed bg-[#E6FAF7] border-[#14B8A6] text-[#0F766E] shadow-[0_3px_0_rgba(15,118,110,0.2)] dark:bg-[#14B8A6]/18 dark:text-[#5EEAD4]'
                    : 'gbtn-surface'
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
            className="gbtn gbtn-surface flex min-h-[46px] items-center justify-center rounded-xl font-num text-lg font-extrabold sm:min-h-[50px] sm:text-xl"
          >
            0
          </button>
        )}

        {backspaceInGrid && (
          <button
            type="button"
            disabled={disabled}
            data-testid="numpad-backspace"
            onClick={onBackspace}
            aria-label="حذف"
            title="حذف"
            className="gbtn gbtn-soft-blue flex min-h-[46px] items-center justify-center rounded-xl sm:min-h-[50px]"
          >
            <Delete className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        dir="rtl"
        data-testid="numpad-action-row"
        className="mt-2 flex items-center gap-1.5 sm:mt-2.5 sm:gap-2"
      >
        {onToggleNotesMode ? (
          <button
            type="button"
            data-testid="sudoku-notes-toggle"
            aria-pressed={notesMode}
            onClick={onToggleNotesMode}
            className={`gbtn flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold sm:min-h-[46px] sm:px-3 ${
              notesMode ? 'gbtn-teal' : 'gbtn-surface'
            }`}
          >
            <Pencil className="h-4 w-4 shrink-0" strokeWidth={2.3} aria-hidden="true" />
            <span>ملاحظة</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            data-testid="numpad-backspace"
            onClick={onBackspace}
            aria-label="تراجع"
            title="تراجع"
            className="gbtn gbtn-soft-blue flex min-h-[42px] shrink-0 items-center justify-center rounded-xl px-3.5 sm:min-h-[46px] sm:px-4"
          >
            <Delete className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          data-testid="numpad-restart"
          onClick={onRestart}
          className="gbtn gbtn-surface flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold sm:min-h-[46px] sm:px-3"
        >
          <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2.3} aria-hidden="true" />
          <span>{restartLabel}</span>
        </button>

        {onNextPuzzle && (
          <button
            type="button"
            data-testid="numpad-next"
            onClick={onNextPuzzle}
            className="gbtn gbtn-soft-amber flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-extrabold sm:min-h-[46px] sm:px-3"
          >
            <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2.3} aria-hidden="true" />
            <span>لغز آخر</span>
          </button>
        )}
      </div>
    </div>
  );
};
