import React, { useMemo } from 'react';
import type { SudokuProgressCheck, SudokuPuzzle } from '../engine/types';

interface SudokuGridProps {
  puzzle: SudokuPuzzle;
  inputs: Record<number, number>;
  notes?: Record<number, number[]>;
  selectedCellIndex: number | null;
  hintedIndices: ReadonlySet<number>;
  progress: SudokuProgressCheck;
  instantVerify: boolean;
  onSelectCell: (index: number) => void;
}

export const SudokuGrid: React.FC<SudokuGridProps> = ({
  puzzle,
  inputs,
  notes,
  selectedCellIndex,
  hintedIndices,
  progress,
  instantVerify,
  onSelectCell,
}) => {
  const { size, boxRows, boxCols, cells } = puzzle;
  const boxesPerRow = size / boxCols;
  const boxesPerCol = size / boxRows;

  const incorrectSet = useMemo(
    () => new Set(progress.incorrectCellIndices),
    [progress.incorrectCellIndices]
  );

  const selectedCell = selectedCellIndex !== null ? cells[selectedCellIndex] : null;
  const selectedVal = useMemo(() => {
    if (!selectedCell) return null;
    if (selectedCell.given) return selectedCell.solution;
    const v = inputs[selectedCell.index];
    return typeof v === 'number' && v >= 1 && v <= size ? v : null;
  }, [selectedCell, inputs, size]);

  // Group cells by subgrid box index so each subgrid renders as a soft modern rounded tile cluster (no harsh gridlines)
  const boxGroups = useMemo(() => {
    const groups: number[][] = Array.from({ length: size }, () => []);
    for (let br = 0; br < boxesPerCol; br++) {
      for (let bc = 0; bc < boxesPerRow; bc++) {
        const bIdx = br * boxesPerRow + bc;
        for (let dr = 0; dr < boxRows; dr++) {
          for (let dc = 0; dc < boxCols; dc++) {
            const r = br * boxRows + dr;
            const c = bc * boxCols + dc;
            groups[bIdx].push(r * size + c);
          }
        }
      }
    }
    return groups;
  }, [size, boxRows, boxCols, boxesPerRow, boxesPerCol]);

  const containerMaxWidth =
    size === 4
      ? 'max-w-[270px] sm:max-w-[320px]'
      : size === 6
        ? 'max-w-[320px] sm:max-w-[380px]'
        : 'max-w-[344px] sm:max-w-[440px]';

  const tileRadius = size === 9 ? 'rounded-lg sm:rounded-xl' : 'rounded-xl sm:rounded-2xl';
  const tileTextSize =
    size === 4
      ? 'text-xl sm:text-2xl'
      : size === 6
        ? 'text-lg sm:text-xl'
        : 'text-sm sm:text-lg';

  return (
    <div className="flex w-full items-center justify-center py-0.5 sm:py-1">
      <div
        dir="ltr"
        data-testid="sudoku-grid"
        data-size={size}
        className={`grid w-full select-none ${containerMaxWidth} ${
          size === 9 ? 'gap-1.5 sm:gap-2' : 'gap-2 sm:gap-2.5'
        }`}
        style={{
          gridTemplateColumns: `repeat(${boxesPerRow}, minmax(0, 1fr))`,
        }}
      >
        {boxGroups.map((cellIndices, boxIdx) => {
          const isBoxComplete = progress.completedBoxes.has(boxIdx);
          return (
          <div
            key={boxIdx}
            className={`grid rounded-2xl transition-colors ${
              isBoxComplete
                ? 'bg-emerald-50/80 ring-1 ring-emerald-300/80 dark:bg-emerald-950/35 dark:ring-emerald-700/60'
                : 'bg-slate-100/75 dark:bg-slate-800/45'
            } ${
              size === 9 ? 'gap-0.5 p-1 sm:gap-1 sm:p-1.5' : 'gap-1 p-1.5 sm:gap-1.5 sm:p-2'
            }`}
            style={{
              gridTemplateColumns: `repeat(${boxCols}, minmax(0, 1fr))`,
            }}
          >
            {cellIndices.map((idx) => {
              const cell = cells[idx];
              const rawVal = cell.given ? cell.solution : inputs[cell.index];
              const hasValue = typeof rawVal === 'number' && rawVal >= 1 && rawVal <= size;
              const isSelected = selectedCellIndex === cell.index;
              const isHinted = hintedIndices.has(cell.index);
              const isWrong = !cell.given && instantVerify && incorrectSet.has(cell.index);

              const inCompletedUnit =
                progress.completedRows.has(cell.row) ||
                progress.completedCols.has(cell.col) ||
                isBoxComplete;

              const isRelated =
                !isSelected &&
                selectedCell !== null &&
                (selectedCell.row === cell.row ||
                  selectedCell.col === cell.col ||
                  selectedCell.box === cell.box);

              const isSameDigit =
                !isSelected &&
                selectedVal !== null &&
                hasValue &&
                rawVal === selectedVal &&
                !isWrong;

              let tileClasses = `relative aspect-square flex items-center justify-center font-num font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${tileRadius} ${tileTextSize} `;

              if (isWrong) {
                tileClasses +=
                  'animate-shake bg-rose-50 text-rose-700 border-2 border-rose-400 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-500 ';
              } else if (isSelected) {
                tileClasses += inCompletedUnit
                  ? 'bg-emerald-100/90 text-emerald-900 border-2 border-indigo-600 shadow-md shadow-emerald-500/15 scale-[1.03] z-20 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-indigo-400 '
                  : cell.given
                    ? 'bg-indigo-100 text-indigo-900 border-2 border-indigo-600 ring-2 ring-indigo-500/25 scale-[1.03] z-20 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-400 '
                    : 'bg-white text-indigo-700 border-2 border-indigo-600 shadow-md shadow-indigo-500/15 scale-[1.04] z-20 dark:bg-slate-900 dark:text-indigo-300 dark:border-indigo-400 ';
              } else if (inCompletedUnit) {
                tileClasses += cell.given
                  ? 'bg-emerald-100/80 text-emerald-950 border border-emerald-300/90 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/70 '
                  : 'bg-emerald-50/95 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/55 dark:text-emerald-300 dark:border-emerald-700/70 ';
              } else if (isSameDigit) {
                tileClasses +=
                  'bg-sky-100/90 text-sky-900 border border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700 ';
              } else if (cell.given) {
                tileClasses += isRelated
                  ? 'bg-indigo-100/80 text-slate-900 border border-indigo-200 dark:bg-indigo-950/70 dark:text-slate-100 dark:border-indigo-800 '
                  : 'bg-slate-100 text-slate-800 border border-slate-300/80 dark:bg-[#182235] dark:text-slate-100 dark:border-slate-700 ';
              } else if (isRelated) {
                tileClasses +=
                  'bg-indigo-50/85 text-indigo-800 border border-indigo-200/90 dark:bg-indigo-950/45 dark:text-indigo-200 dark:border-indigo-800/80 ';
              } else {
                tileClasses +=
                  'bg-white text-indigo-700 border border-slate-200/95 shadow-2xs hover:border-indigo-300 dark:bg-slate-900 dark:text-indigo-300 dark:border-slate-700 dark:hover:border-indigo-500 ';
              }

              if (isHinted && !cell.given) {
                tileClasses += 'ring-1 ring-amber-400/80 ';
              }

              const cellNotes = !hasValue && !cell.given ? notes?.[cell.index] ?? [] : [];
              const noteSet = cellNotes.length > 0 ? new Set(cellNotes) : null;

              return (
                <button
                  key={cell.index}
                  type="button"
                  data-testid={`sudoku-cell-${cell.index}`}
                  data-row={cell.row}
                  data-col={cell.col}
                  data-given={cell.given ? 'true' : 'false'}
                  data-selected={isSelected ? 'true' : 'false'}
                  data-has-notes={noteSet ? 'true' : 'false'}
                  data-row-complete={progress.completedRows.has(cell.row) ? 'true' : 'false'}
                  data-col-complete={progress.completedCols.has(cell.col) ? 'true' : 'false'}
                  data-box-complete={isBoxComplete ? 'true' : 'false'}
                  onClick={() => onSelectCell(cell.index)}
                  aria-label={`خانة صف ${cell.row + 1} عمود ${cell.col + 1}${
                    cell.given
                      ? `، رقم ثابت ${rawVal}`
                      : hasValue
                        ? `، الإدخال ${rawVal}`
                        : noteSet
                          ? `، ملاحظات: ${cellNotes.join('، ')}`
                          : '، فارغة'
                  }`}
                  className={tileClasses}
                >
                  {hasValue ? (
                    <span className="leading-none">{rawVal}</span>
                  ) : noteSet ? (
                    <span
                      aria-hidden="true"
                      className={`grid h-full w-full items-center justify-items-center p-0.5 font-num font-semibold leading-none ${
                        size === 4
                          ? 'grid-cols-2 text-[10px] sm:text-xs'
                          : 'grid-cols-3 text-[8px] sm:text-[10px]'
                      }`}
                    >
                      {Array.from({ length: size }, (_, i) => i + 1).map((d) => {
                        const activeNote = noteSet.has(d);
                        const matchesSelected = activeNote && selectedVal === d;
                        return (
                          <span
                            key={d}
                            className={
                              activeNote
                                ? matchesSelected
                                  ? 'font-extrabold text-indigo-700 dark:text-indigo-300'
                                  : 'text-slate-500 dark:text-slate-400'
                                : 'opacity-0'
                            }
                          >
                            {d}
                          </span>
                        );
                      })}
                    </span>
                  ) : (
                    <span className="leading-none" />
                  )}
                  {isHinted && !cell.given && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-amber-500"
                    />
                  )}
                </button>
              );
            })}
          </div>
          );
        })}
      </div>
    </div>
  );
};
