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
              className="aspect-square rounded-lg bg-[#1E293B] shadow-[inset_0_2px_0_rgba(255,255,255,0.06)] dark:bg-[#0A101E]"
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
          'gtile relative aspect-square flex items-center justify-center rounded-lg font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ';

        if (hasError) {
          cellCls +=
            'animate-shake bg-rose-50 border-2 border-rose-500 text-rose-700 shadow-[0_2px_0_rgba(225,29,72,0.28)] dark:bg-rose-950/90 dark:text-rose-200 dark:border-rose-400 ';
        } else if (isSelected) {
          cellCls +=
            'bg-[#FFF8E6] border-2 border-[#D97706] text-[#1E293B] ring-2 ring-[#F59E0B]/40 shadow-[0_3px_0_#B45309] scale-[1.04] z-10 dark:bg-[#F59E0B]/28 dark:text-white dark:border-[#FBBF24] ';
        } else if (isSolvedCell) {
          cellCls +=
            'bg-[#E6FAF7] border-2 border-[#14B8A6] text-[#0F766E] shadow-[0_2px_0_rgba(15,118,110,0.22)] dark:bg-[#14B8A6]/22 dark:text-[#5EEAD4] dark:border-[#2DD4BF] ';
        } else if (isInActiveWord) {
          cellCls +=
            'bg-[#EEF2FF] border-2 border-[#3B5BDB]/65 text-[#1E293B] shadow-[0_2px_0_rgba(59,91,219,0.2)] dark:bg-[#3B5BDB]/24 dark:text-slate-100 dark:border-[#5C7CFA]/65 ';
        } else {
          cellCls +=
            'bg-white border border-[#CBD5E1] text-[#1E293B] shadow-[0_2px_0_var(--game-btn-ledge)] hover:border-[#F59E0B] hover:bg-[#FFF8E6]/60 dark:bg-[#172136] dark:border-[#2C3D5E] dark:text-slate-100 dark:hover:border-[#FBBF24] dark:hover:bg-[#2A2010] ';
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
                className="pointer-events-none absolute top-0.5 right-1 font-num text-[9px] font-extrabold leading-none text-[#52627A] dark:text-slate-400 sm:text-[10px]"
              >
                {cell.clueNumber}
              </span>
            )}

            <span className={`${letterSizeClass} leading-none pt-1`}>{val}</span>

            {isHinted && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 left-1 h-1.5 w-1.5 rounded-full bg-[#F59E0B]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
