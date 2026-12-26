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
            className={`grid rounded-2xl border-2 transition-colors ${
              isBoxComplete
                ? 'border-[#14B8A6]/60 bg-[#E6FAF7]/90 dark:border-[#2DD4BF]/50 dark:bg-[#14B8A6]/18'
                : 'border-[#CBD5E1]/70 bg-[#EFF3F8] dark:border-[#2C3D5E] dark:bg-[#131C30]'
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

              let tileClasses = `gtile relative aspect-square flex items-center justify-center font-num font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] ${tileRadius} ${tileTextSize} `;
              const shadowClass = size === 9 ? 'shadow-[0_1.5px_0_' : 'shadow-[0_2.5px_0_';

              if (isWrong) {
                tileClasses +=
                  'animate-shake bg-rose-50 text-rose-700 border-2 border-rose-500 shadow-[0_2px_0_rgba(225,29,72,0.3)] dark:bg-rose-950 dark:text-rose-200 dark:border-rose-400 ';
              } else if (isSelected) {
                tileClasses += inCompletedUnit
                  ? 'bg-[#E6FAF7] text-[#0F766E] border-2 border-[#0F766E] shadow-[0_3px_0_#0F766E] scale-[1.04] z-20 dark:bg-[#14B8A6]/30 dark:text-[#5EEAD4] dark:border-[#2DD4BF] '
                  : cell.given
                    ? 'bg-[#E6FAF7] text-[#0F766E] border-2 border-[#0D9488] ring-2 ring-[#14B8A6]/30 scale-[1.04] z-20 dark:bg-[#14B8A6]/25 dark:text-[#5EEAD4] dark:border-[#2DD4BF] '
                    : 'bg-white text-[#0D9488] border-2 border-[#0D9488] shadow-[0_3px_0_#0F766E] scale-[1.05] z-20 dark:bg-[#172136] dark:text-[#2DD4BF] dark:border-[#2DD4BF] ';
              } else if (inCompletedUnit) {
                tileClasses += cell.given
                  ? `bg-[#CCF4EE] text-[#115E59] border border-[#14B8A6]/70 ${shadowClass}rgba(15,118,110,0.22)] dark:bg-[#14B8A6]/25 dark:text-[#99F6E4] dark:border-[#2DD4BF]/50 `
                  : `bg-[#E6FAF7] text-[#0F766E] border border-[#14B8A6]/60 ${shadowClass}rgba(15,118,110,0.18)] dark:bg-[#14B8A6]/18 dark:text-[#5EEAD4] dark:border-[#2DD4BF]/45 `;
              } else if (isSameDigit) {
                tileClasses +=
                  `bg-[#EEF2FF] text-[#2B44B0] border border-[#3B5BDB]/65 ${shadowClass}rgba(59,91,219,0.2)] dark:bg-[#3B5BDB]/28 dark:text-[#C7D2FE] dark:border-[#5C7CFA]/60 `;
              } else if (cell.given) {
                tileClasses += isRelated
                  ? `bg-[#D7F2EE]/70 text-[#1E293B] border border-[#14B8A6]/40 ${shadowClass}rgba(15,118,110,0.16)] dark:bg-[#14B8A6]/16 dark:text-slate-100 dark:border-[#2DD4BF]/35 `
                  : `bg-[#E3E9F3] text-[#1E293B] border border-[#CBD5E1] ${shadowClass}#C2CEE0] dark:bg-[#1E2B45] dark:text-slate-100 dark:border-[#3E537C] dark:shadow-[0_1.5px_0_#0A101E] `;
              } else if (isRelated) {
                tileClasses +=
                  `bg-[#E6FAF7]/75 text-[#0F766E] border border-[#14B8A6]/45 ${shadowClass}rgba(15,118,110,0.15)] dark:bg-[#14B8A6]/14 dark:text-[#99F6E4] dark:border-[#2DD4BF]/35 `;
              } else {
                tileClasses +=
                  `bg-white text-[#3B5BDB] border border-[#CBD5E1] ${shadowClass}var(--game-btn-ledge)] hover:border-[#14B8A6] dark:bg-[#172136] dark:text-[#748FFC] dark:border-[#2C3D5E] dark:hover:border-[#2DD4BF] `;
              }

              if (isHinted && !cell.given) {
                tileClasses += 'ring-2 ring-[#F59E0B] ';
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
                                  ? 'font-extrabold text-[#3B5BDB] dark:text-[#748FFC]'
                                  : 'text-[#52627A] dark:text-slate-400'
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
                      className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-[#F59E0B]"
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
