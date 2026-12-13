import React, { useMemo } from 'react';
import type {
  CrosswordDirection,
  CrosswordProgressCheck,
  CrosswordPuzzle,
} from '../engine/types';

interface CrosswordGridProps {
  puzzle: CrosswordPuzzle;
  inputs: Record<number, string>;
  selectedCellIndex: number | null;
  activeDirection: CrosswordDirection;
  hintedIndices: ReadonlySet<number>;
  progress: CrosswordProgressCheck;
  instantVerify: boolean;
  onSelectCell: (index: number) => void;
}

export const CrosswordGrid: React.FC<CrosswordGridProps> = ({
  puzzle,
  inputs,
  selectedCellIndex,
  activeDirection,
  hintedIndices,
  progress,
  instantVerify,
  onSelectCell,
}) => {
  const incorrectSet = useMemo(
    () => new Set(progress.incorrectCellIndices),
    [progress.incorrectCellIndices]
  );

  const activeWordId = useMemo(() => {
    if (selectedCellIndex === null) return undefined;
    const cell = puzzle.cells[selectedCellIndex];
    if (!cell || cell.isBlack) return undefined;
    if (activeDirection === 'across') {
      return cell.acrossWordId ?? cell.downWordId;
    }
    return cell.downWordId ?? cell.acrossWordId;
  }, [puzzle, selectedCellIndex, activeDirection]);

  const activeWordCells = useMemo(() => {
    const set = new Set<number>();
    if (!activeWordId) return set;
    const slot = puzzle.words.find((w) => w.id === activeWordId);
    if (slot) {
      for (const idx of slot.cellIndices) set.add(idx);
    }
    return set;
  }, [puzzle, activeWordId]);

  const solvedWordCells = useMemo(() => {
    const set = new Set<number>();
    if (!instantVerify) return set;
    for (const w of puzzle.words) {
      if (progress.solvedWordIds.has(w.id)) {
        for (const idx of w.cellIndices) set.add(idx);
      }
    }
    return set;
  }, [puzzle, progress.solvedWordIds, instantVerify]);

  const maxWidthClass =
    puzzle.cols <= 5
      ? 'max-w-[300px] sm:max-w-[340px]'
      : puzzle.cols === 6
        ? 'max-w-[325px] sm:max-w-[375px]'
        : puzzle.cols === 7
          ? 'max-w-[340px] sm:max-w-[400px]'
          : puzzle.cols === 8
            ? 'max-w-[350px] sm:max-w-[420px]'
            : 'max-w-[360px] sm:max-w-[440px]';

  const letterSizeClass =
    puzzle.cols <= 6
      ? 'text-lg sm:text-2xl'
      : puzzle.cols === 7
        ? 'text-base sm:text-xl'
        : 'text-sm sm:text-lg';

  return (
    <div className="flex w-full items-center justify-center py-0.5 sm:py-1">
      <div
        dir="rtl"
        data-testid="crossword-grid"
        className={`grid w-full ${maxWidthClass} gap-1 rounded-2xl border-2 border-slate-800/90 bg-slate-800/90 p-1.5 shadow-sm select-none dark:border-slate-700 dark:bg-slate-950`}
        style={{
          gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))`,
        }}
      >
        {puzzle.cells.map((cell) => {
          if (cell.isBlack) {
            return (
              <div
                key={cell.index}
                data-testid={`cw-cell-${cell.index}`}
                data-black="true"
                aria-hidden="true"
                className="aspect-square rounded-[7px] bg-slate-900 dark:bg-slate-950"
              />
            );
          }

          const val = inputs[cell.index] ?? '';
          const isSelected = selectedCellIndex === cell.index;
          const isInActiveWord = !isSelected && activeWordCells.has(cell.index);
          const isHinted = hintedIndices.has(cell.index);
          const isSolvedCell = solvedWordCells.has(cell.index);
          const hasError = instantVerify && val !== '' && incorrectSet.has(cell.index);

          let cellCls =
            'relative aspect-square flex items-center justify-center rounded-[7px] font-bold transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ';

          if (hasError) {
            cellCls +=
              'bg-rose-50 text-rose-700 ring-1 ring-rose-400 dark:bg-rose-950/90 dark:text-rose-200 dark:ring-rose-500 ';
          } else if (isSelected) {
            cellCls +=
              'bg-white bg-[linear-gradient(rgba(99,102,241,0.32),rgba(99,102,241,0.32))] text-indigo-950 ring-2 ring-indigo-600 scale-[1.03] z-10 dark:bg-slate-900 dark:bg-[linear-gradient(rgba(129,140,248,0.40),rgba(129,140,248,0.40))] dark:text-white dark:ring-indigo-300 ';
          } else if (isSolvedCell) {
            cellCls +=
              'bg-white bg-[linear-gradient(rgba(16,185,129,0.12),rgba(16,185,129,0.12))] text-emerald-800 ring-1 ring-emerald-400/80 dark:bg-slate-900 dark:bg-[linear-gradient(rgba(16,185,129,0.18),rgba(16,185,129,0.18))] dark:text-emerald-200 dark:ring-emerald-600 ';
          } else if (isInActiveWord) {
            cellCls +=
              'bg-white bg-[linear-gradient(rgba(99,102,241,0.19),rgba(99,102,241,0.19))] text-slate-900 ring-1 ring-indigo-400/80 dark:bg-slate-900 dark:bg-[linear-gradient(rgba(129,140,248,0.24),rgba(129,140,248,0.24))] dark:text-slate-100 dark:ring-indigo-400/60 ';
          } else {
            cellCls +=
              'bg-white text-slate-900 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 ';
          }

          return (
            <button
              key={cell.index}
              type="button"
              data-testid={`cw-cell-${cell.index}`}
              data-black="false"
              data-selected={isSelected ? 'true' : 'false'}
              data-solved={isSolvedCell ? 'true' : 'false'}
              onClick={() => onSelectCell(cell.index)}
              aria-label={`صف ${cell.row + 1} عمود ${cell.col + 1}${
                cell.clueNumber ? `، بداية سؤال ${cell.clueNumber}` : ''
              }${val ? `، الحرف ${val}` : '، فارغة'}`}
              className={cellCls}
            >
              {cell.clueNumber !== undefined && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0.5 right-1 font-num text-[9px] font-bold leading-none text-slate-500 dark:text-slate-400 sm:text-[10px]"
                >
                  {cell.clueNumber}
                </span>
              )}

              <span className={`${letterSizeClass} leading-none pt-1`}>{val}</span>

              {isHinted && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0.5 left-1 h-1.5 w-1.5 rounded-full bg-amber-500"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
