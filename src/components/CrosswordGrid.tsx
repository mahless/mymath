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
      ? 'max-w-[380px] sm:max-w-[440px]'
      : puzzle.cols === 6
        ? 'max-w-[400px] sm:max-w-[460px]'
        : puzzle.cols === 7
          ? 'max-w-[420px] sm:max-w-[480px]'
          : puzzle.cols === 8
            ? 'max-w-[430px] sm:max-w-[500px]'
            : 'max-w-[440px] sm:max-w-[520px]';

  const letterSizeClass =
    puzzle.cols <= 6
      ? 'text-xl sm:text-2xl'
      : puzzle.cols === 7
        ? 'text-lg sm:text-xl'
        : 'text-base sm:text-lg';

  return (
    <div
      dir="rtl"
      data-testid="crossword-grid"
      className={`mx-auto grid w-full ${maxWidthClass} gap-1 sm:gap-1.5 select-none`}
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
              className="aspect-square rounded-lg bg-slate-900 dark:bg-slate-950"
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
          'relative aspect-square flex items-center justify-center rounded-lg font-bold transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ';

        if (hasError) {
          cellCls +=
            'bg-rose-50 border border-rose-400 text-rose-700 ring-1 ring-rose-400/60 dark:bg-rose-950/90 dark:text-rose-200 dark:border-rose-500 ';
        } else if (isSelected) {
          cellCls +=
            'bg-indigo-100/95 border-2 border-indigo-600 text-indigo-950 ring-2 ring-indigo-500/25 scale-[1.03] z-10 dark:bg-indigo-900/70 dark:text-white dark:border-indigo-300 dark:ring-indigo-300/30 ';
        } else if (isSolvedCell) {
          cellCls +=
            'bg-emerald-50/85 border border-emerald-400/90 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/80 ';
        } else if (isInActiveWord) {
          cellCls +=
            'bg-indigo-50/90 border border-indigo-400 text-slate-900 dark:bg-indigo-950/60 dark:text-slate-100 dark:border-indigo-400/80 ';
        } else {
          cellCls +=
            'bg-slate-50/75 border border-slate-300/90 text-slate-900 hover:border-indigo-300 hover:bg-indigo-50/40 dark:bg-slate-800/60 dark:border-slate-600/80 dark:text-slate-100 dark:hover:bg-slate-800 ';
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
  );
};
