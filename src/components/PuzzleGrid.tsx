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

  // Responsive tile sizing with comfortable gaps so connector bars & arrows stay strictly between squares
  const maxDim = Math.max(puzzle.cols, puzzle.rows);
  const cellSizePx =
    maxDim <= 3 ? 64 : maxDim === 4 ? 54 : maxDim === 5 ? 48 : maxDim === 6 ? 42 : 37;
  const gapPx = maxDim <= 3 ? 18 : maxDim === 4 ? 16 : maxDim === 5 ? 15 : maxDim === 6 ? 13 : 11;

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
        {/* Geometric Equation Tracks strictly BETWEEN squares (never behind tiles) */}
        <svg
          className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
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

            const half = cellSizePx / 2;
            const lineWidth = isActive ? 4.5 : 3;
            const arrowHalf = maxDim >= 6 ? 4.2 : 5;
            const arrowLen = Math.min(8, Math.max(5.5, gapPx * 0.54));

            let colorClass = 'text-[#64748B]/75 dark:text-[#9EB0CE]/75';
            if (isWrong) colorClass = 'text-rose-500 dark:text-rose-400';
            else if (isSolved) colorClass = 'text-[#14B8A6] dark:text-[#2DD4BF]';
            else if (isActive) {
              colorClass =
                eq.axis === 'H'
                  ? 'text-[#3B5BDB] dark:text-[#748FFC]'
                  : 'text-[#0D9488] dark:text-[#2DD4BF]';
            }

            if (eq.axis === 'H') {
              const s1x1 = p0.x + half + 1;
              const s1x2 = p1.x - half - 1;
              const s2x1 = p1.x + half + 1;
              const gapEnd = p2.x - half - 1;
              const tipX = gapEnd;
              const baseX = Math.max(s2x1 + 1.5, tipX - arrowLen);
              const midY = p0.y;

              return (
                <g key={eq.id} className={`${colorClass} transition-colors duration-150`}>
                  <line
                    x1={s1x1}
                    y1={midY}
                    x2={s1x2}
                    y2={midY}
                    stroke="currentColor"
                    strokeWidth={lineWidth}
                    strokeLinecap="round"
                  />
                  <line
                    x1={s2x1}
                    y1={midY}
                    x2={baseX + 0.5}
                    y2={midY}
                    stroke="currentColor"
                    strokeWidth={lineWidth}
                    strokeLinecap="round"
                  />
                  <polygon
                    points={`${tipX},${midY} ${baseX},${midY - arrowHalf} ${baseX},${midY + arrowHalf}`}
                    fill="currentColor"
                  />
                </g>
              );
            }

            const s1y1 = p0.y + half + 1;
            const s1y2 = p1.y - half - 1;
            const s2y1 = p1.y + half + 1;
            const gapEnd = p2.y - half - 1;
            const tipY = gapEnd;
            const baseY = Math.max(s2y1 + 1.5, tipY - arrowLen);
            const midX = p0.x;

            return (
              <g key={eq.id} className={`${colorClass} transition-colors duration-150`}>
                <line
                  x1={midX}
                  y1={s1y1}
                  x2={midX}
                  y2={s1y2}
                  stroke="currentColor"
                  strokeWidth={lineWidth}
                  strokeLinecap="round"
                />
                <line
                  x1={midX}
                  y1={s2y1}
                  x2={midX}
                  y2={baseY + 0.5}
                  stroke="currentColor"
                  strokeWidth={lineWidth}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${midX},${tipY} ${midX - arrowHalf},${baseY} ${midX + arrowHalf},${baseY}`}
                  fill="currentColor"
                />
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
              `gtile absolute z-[1] flex flex-col items-center justify-center ${tileRadiusClass} font-num font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5BDB] `;

            if (cell.given) {
              if (isRelated) {
                tileClasses +=
                  'bg-[#EEF2FF] text-[#1E293B] border-2 border-[#3B5BDB]/55 shadow-[0_3px_0_rgba(59,91,219,0.2)] dark:bg-[#223354] dark:text-slate-100 dark:border-[#5C7CFA]/65 dark:shadow-[0_3px_0_#0A101E] ';
              } else {
                tileClasses +=
                  'bg-[#EFF3F8] text-[#1E293B] border-2 border-[#CBD5E1] shadow-[0_3px_0_#CBD5E1] dark:bg-[#1E2B45] dark:text-slate-100 dark:border-[#3E537C] dark:shadow-[0_3px_0_#0A101E] ';
              }
              if (isSelected) {
                tileClasses += 'ring-2 ring-[#3B5BDB] dark:ring-[#5C7CFA] scale-[1.04] z-10 ';
              }
            } else {
              if (hasError) {
                tileClasses +=
                  'animate-shake bg-rose-50 text-rose-700 border-2 border-rose-500 shadow-[0_3px_0_rgba(225,29,72,0.3)] dark:bg-rose-950 dark:text-rose-200 dark:border-rose-400 ';
              } else if (isCellCorrect) {
                tileClasses +=
                  'animate-cell-pop bg-[#E6FAF7] text-[#0F766E] border-2 border-[#14B8A6] shadow-[0_3px_0_#0F766E] dark:bg-[#113A3B] dark:text-[#5EEAD4] dark:border-[#2DD4BF] dark:shadow-[0_3px_0_#0A101E] ';
                if (isSelected) {
                  tileClasses += 'ring-2 ring-[#14B8A6]/50 scale-[1.05] z-20 ';
                }
              } else if (isSelected) {
                tileClasses +=
                  'bg-white text-[#3B5BDB] border-[2.5px] border-[#3B5BDB] shadow-[0_4px_0_#1E328A] scale-[1.06] z-20 dark:bg-[#172136] dark:text-[#93A8FF] dark:border-[#5C7CFA] dark:shadow-[0_4px_0_#0A101E] ';
              } else if (isRelated) {
                tileClasses +=
                  'bg-[#EEF2FF] text-[#1E293B] border-2 border-[#3B5BDB]/50 shadow-[0_3px_0_rgba(59,91,219,0.2)] dark:bg-[#1E2D4D] dark:text-slate-100 dark:border-[#5C7CFA]/50 dark:shadow-[0_3px_0_#0A101E] ';
              } else {
                tileClasses +=
                  'bg-white text-[#1E293B] border-2 border-[#CBD5E1] shadow-[0_3px_0_var(--game-btn-ledge)] hover:border-[#3B5BDB]/60 dark:bg-[#172136] dark:text-slate-100 dark:border-[#2C3D5E] dark:hover:border-[#5C7CFA] ';
              }
            }

            if (isHinted && !cell.given) {
              tileClasses += 'ring-2 ring-[#F59E0B] ';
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
                        ? 'bg-slate-400/80 dark:bg-slate-500/80'
                        : isSelected
                          ? 'bg-[#3B5BDB] dark:bg-[#748FFC]'
                          : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                )}
                {isHinted && !cell.given && (
                  <span
                    aria-hidden="true"
                    className={`absolute ${hintPositionClass} rounded-full bg-[#F59E0B]`}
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
