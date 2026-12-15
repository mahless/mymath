import React, { useMemo } from 'react';
import type { EquationCheckResult, Puzzle } from '../engine/types';

interface PuzzleGridProps {
  puzzle: Puzzle;
  inputs: Record<number, string>;
  selectedCellIndex: number | null;
  hintedIndices: ReadonlySet<number>;
  equationResults: Record<string, EquationCheckResult>;
  incorrectCellIndices: ReadonlySet<number>;
  instantVerify: boolean;
  onSelectCell: (index: number) => void;
}

export const PuzzleGrid: React.FC<PuzzleGridProps> = ({
  puzzle,
  inputs,
  selectedCellIndex,
  hintedIndices,
  equationResults,
  incorrectCellIndices,
  instantVerify,
  onSelectCell,
}) => {
  const coordMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of puzzle.cells) {
      map.set(`${c.row},${c.col}`, c.index);
    }
    return map;
  }, [puzzle]);

  const activeEquationIds = useMemo(() => {
    if (selectedCellIndex === null) return new Set<string>();
    const cell = puzzle.cells[selectedCellIndex];
    return new Set(cell ? cell.equationIds : []);
  }, [puzzle, selectedCellIndex]);

  const relatedCellIndices = useMemo(() => {
    const set = new Set<number>();
    for (const eq of puzzle.equations) {
      if (activeEquationIds.has(eq.id)) {
        set.add(eq.cellIndices[0]);
        set.add(eq.cellIndices[1]);
        set.add(eq.cellIndices[2]);
      }
    }
    return set;
  }, [puzzle, activeEquationIds]);

  // Responsive tile sizing so 3..7 columns fit comfortably on mobile (390px) and desktop without scrolling
  const maxDim = Math.max(puzzle.cols, puzzle.rows);
  const cellSizePx =
    maxDim <= 3 ? 64 : maxDim === 4 ? 54 : maxDim === 5 ? 48 : maxDim === 6 ? 44 : 40;
  const gapPx = maxDim <= 3 ? 14 : maxDim === 4 ? 12 : maxDim === 5 ? 10 : maxDim === 6 ? 8 : 7;

  const gridWidth = puzzle.cols * cellSizePx + (puzzle.cols - 1) * gapPx;
  const gridHeight = puzzle.rows * cellSizePx + (puzzle.rows - 1) * gapPx;

  const getCenter = (idx: number) => {
    const c = puzzle.cells[idx];
    return {
      x: c.col * (cellSizePx + gapPx) + cellSizePx / 2,
      y: c.row * (cellSizePx + gapPx) + cellSizePx / 2,
    };
  };

  return (
    <div className="flex w-full items-center justify-center py-1 sm:py-2">
      <div
        dir="ltr"
        data-testid="puzzle-grid"
        className="relative select-none"
        style={{
          width: `${gridWidth}px`,
          height: `${gridHeight}px`,
          maxWidth: '100%',
        }}
      >
        {/* Geometric Equation Tracks (No operator signs inside grid!) */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          viewBox={`0 0 ${gridWidth} ${gridHeight}`}
          aria-hidden="true"
        >
          {puzzle.equations.map((eq) => {
            const p0 = getCenter(eq.cellIndices[0]);
            const p1 = getCenter(eq.cellIndices[1]);
            const p2 = getCenter(eq.cellIndices[2]);
            const isActive = activeEquationIds.has(eq.id);
            const eqStatus = equationResults[eq.id];
            const isSolved = instantVerify && eqStatus?.isComplete && eqStatus.isValid;
            const isWrong = instantVerify && eqStatus?.isComplete && !eqStatus.isValid;

            // Midpoint between operand 2 and result to render a subtle geometric directional cue
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;

            let strokeColor = 'rgba(148, 163, 184, 0.35)';
            if (isWrong) strokeColor = 'rgba(239, 68, 68, 0.65)';
            else if (isSolved) strokeColor = 'rgba(16, 185, 129, 0.72)';
            else if (isActive) {
              strokeColor =
                eq.axis === 'H' ? 'rgba(79, 70, 229, 0.65)' : 'rgba(14, 165, 233, 0.65)';
            }

            return (
              <g key={eq.id}>
                <line
                  x1={p0.x}
                  y1={p0.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={strokeColor}
                  strokeWidth={isActive ? 8 : 5}
                  strokeLinecap="round"
                  className="transition-all duration-150"
                />
                {/* Subtle directional step chevron between 2nd operand and result (never +, -, *, /) */}
                {eq.axis === 'H' ? (
                  <path
                    d={`M ${midX - 2.5} ${midY - 3.5} L ${midX + 2.5} ${midY} L ${midX - 2.5} ${midY + 3.5}`}
                    fill="none"
                    stroke={isActive ? '#FFFFFF' : 'rgba(71, 85, 105, 0.85)'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d={`M ${midX - 3.5} ${midY - 2.5} L ${midX} ${midY + 2.5} L ${midX + 3.5} ${midY - 2.5}`}
                    fill="none"
                    stroke={isActive ? '#FFFFFF' : 'rgba(71, 85, 105, 0.85)'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Grid Cells */}
        {Array.from({ length: puzzle.rows }).map((_, r) =>
          Array.from({ length: puzzle.cols }).map((__, c) => {
            const cellIdx = coordMap.get(`${r},${c}`);
            if (cellIdx === undefined) {
              return null;
            }
            const cell = puzzle.cells[cellIdx];
            const isSelected = selectedCellIndex === cell.index;
            const isRelated = relatedCellIndices.has(cell.index) && !isSelected;
            const isHinted = hintedIndices.has(cell.index);
            const rawVal = cell.given ? String(cell.solution) : inputs[cell.index] ?? '';
            const hasError =
              !cell.given && instantVerify && incorrectCellIndices.has(cell.index);

            const isCellCorrect =
              !cell.given &&
              instantVerify &&
              rawVal !== '' &&
              Number(rawVal) === cell.solution;

            const left = c * (cellSizePx + gapPx);
            const top = r * (cellSizePx + gapPx);

            const tileRadiusClass = maxDim >= 7 ? 'rounded-xl' : 'rounded-2xl';
            let tileClasses =
              `absolute flex flex-col items-center justify-center ${tileRadiusClass} font-num font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 `;

            if (cell.given) {
              if (isRelated) {
                tileClasses +=
                  'bg-indigo-100 text-slate-800 border border-indigo-300 dark:bg-indigo-950 dark:text-slate-100 dark:border-indigo-700 ';
              } else {
                tileClasses +=
                  'bg-slate-100 text-slate-800 border border-slate-300/80 dark:bg-[#182235] dark:text-slate-100 dark:border-slate-700 ';
              }
              if (isSelected) {
                tileClasses += 'ring-2 ring-indigo-500 dark:ring-indigo-400 scale-[1.03] z-10 ';
              }
            } else {
              if (hasError) {
                tileClasses +=
                  'animate-shake bg-rose-50 text-rose-700 border-2 border-rose-400 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-500 ';
              } else if (isCellCorrect) {
                tileClasses +=
                  'animate-cell-pop bg-emerald-100 text-emerald-800 border-2 border-emerald-500 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-500 ';
                if (isSelected) {
                  tileClasses += 'ring-2 ring-emerald-500/40 scale-[1.05] z-20 ';
                }
              } else if (isSelected) {
                tileClasses +=
                  'bg-white text-indigo-700 border-2 border-indigo-600 shadow-md shadow-indigo-500/15 scale-[1.05] z-20 dark:bg-slate-900 dark:text-indigo-300 dark:border-indigo-400 ';
              } else if (isRelated) {
                tileClasses +=
                  'bg-indigo-50 text-slate-900 border border-indigo-300 dark:bg-indigo-950 dark:text-slate-100 dark:border-indigo-700 ';
              } else {
                tileClasses +=
                  'bg-white text-slate-900 border border-slate-200 shadow-xs hover:border-indigo-300 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:border-indigo-500 ';
              }
            }

            if (isHinted && !cell.given) {
              tileClasses += 'ring-1 ring-amber-400/80 ';
            }

            const fontSizeClass =
              maxDim >= 7
                ? rawVal.length >= 3
                  ? 'text-[11px] sm:text-xs'
                  : 'text-sm sm:text-base'
                : maxDim === 6
                  ? rawVal.length >= 3
                    ? 'text-xs sm:text-sm'
                    : 'text-base sm:text-lg'
                  : rawVal.length >= 3
                    ? 'text-base sm:text-lg'
                    : 'text-lg sm:text-xl';

            const dotPositionClass = maxDim >= 7 ? 'bottom-0.5 right-1 h-1 w-1' : 'bottom-1 right-1.5 h-1.5 w-1.5';
            const hintPositionClass = maxDim >= 7 ? 'top-0.5 left-1 h-1 w-1' : 'top-1 left-1.5 h-1.5 w-1.5';

            return (
              <button
                key={cell.index}
                type="button"
                data-testid={`cell-${cell.index}`}
                data-given={cell.given ? 'true' : 'false'}
                data-selected={isSelected ? 'true' : 'false'}
                data-correct={isCellCorrect ? 'true' : 'false'}
                onClick={() => onSelectCell(cell.index)}
                aria-label={`خانة صف ${r + 1} عمود ${c + 1}${
                  cell.given ? `، رقم ثابت ${rawVal}` : rawVal ? `، الإدخال ${rawVal}` : '، فارغة'
                }`}
                style={{
                  left: `${left}px`,
                  top: `${top}px`,
                  width: `${cellSizePx}px`,
                  height: `${cellSizePx}px`,
                }}
                className={tileClasses}
              >
                <span className={`${fontSizeClass} leading-none tracking-tight`}>
                  {rawVal !== '' ? rawVal : ''}
                </span>
                {/* Subtle result-node indicator dot at bottom-right corner of result endpoints */}
                {cell.roleFlags.isRes && (
                  <span
                    aria-hidden="true"
                    className={`absolute ${dotPositionClass} rounded-full ${
                      cell.given
                        ? 'bg-slate-400/70 dark:bg-slate-500/70'
                        : isSelected
                          ? 'bg-indigo-500 dark:bg-indigo-400'
                          : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                )}
                {isHinted && !cell.given && (
                  <span
                    aria-hidden="true"
                    className={`absolute ${hintPositionClass} rounded-full bg-amber-500`}
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
