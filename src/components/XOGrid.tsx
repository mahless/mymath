import React, { useMemo } from 'react';
import type { XOBoardState, XOMark } from '../engine/types';

interface XOGridProps {
  game: XOBoardState;
  expiringCellIndex: number | null;
  hintedCellIndex: number | null;
  hintedRemoveIndex?: number | null;
  selectedPieceIndex?: number | null;
  selectedCellIndex?: number | null;
  mustSelectPiece?: boolean;
  disabled: boolean;
  onSelectCell: (index: number) => void;
}

const MarkIcon: React.FC<{ mark: XOMark; size: 3 | 4; faded?: boolean }> = ({
  mark,
  size,
  faded = false,
}) => {
  const dimClass =
    size === 3 ? 'h-12 w-12 sm:h-16 sm:w-16' : 'h-9 w-9 sm:h-11 sm:w-11';

  if (mark === 'X') {
    return (
      <svg
        viewBox="0 0 40 40"
        className={`${dimClass} ${faded ? 'opacity-30' : ''} transition-transform duration-150`}
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M10 10L30 30M30 10L10 30"
          stroke="currentColor"
          strokeWidth={5.2}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 40 40"
      className={`${dimClass} ${faded ? 'opacity-30' : ''} transition-transform duration-150`}
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="11"
        stroke="currentColor"
        strokeWidth={5.2}
        strokeLinecap="round"
      />
    </svg>
  );
};

export const XOGrid: React.FC<XOGridProps> = ({
  game,
  expiringCellIndex,
  hintedCellIndex,
  hintedRemoveIndex = null,
  selectedPieceIndex = null,
  selectedCellIndex = null,
  mustSelectPiece = false,
  disabled,
  onSelectCell,
}) => {
  const winningSet = useMemo(
    () => new Set(game.winningLine ?? []),
    [game.winningLine]
  );
  const lastMoveEntry = game.moveHistory[game.moveHistory.length - 1] ?? null;
  const justRemovedIndex = lastMoveEntry?.removedIndex ?? null;
  const justRemovedMark = lastMoveEntry?.mark ?? null;

  const containerMaxWidth =
    game.size === 3 ? 'max-w-[360px] sm:max-w-[440px]' : 'max-w-[380px] sm:max-w-[460px]';
  const tileRadius = game.size === 3 ? 'rounded-2xl' : 'rounded-xl sm:rounded-2xl';

  return (
    <div
      dir="ltr"
      data-testid="xo-grid"
      data-size={game.size}
      data-variant={game.variant}
      className={`mx-auto grid w-full select-none ${containerMaxWidth} ${
        game.size === 3 ? 'gap-2.5 sm:gap-3.5' : 'gap-2 sm:gap-2.5'
      }`}
      style={{
        gridTemplateColumns: `repeat(${game.size}, minmax(0, 1fr))`,
      }}
    >
        {game.board.map((cell, idx) => {
          const row = Math.floor(idx / game.size) + 1;
          const col = (idx % game.size) + 1;
          const isWinning = winningSet.has(idx);
          const isExpiring = expiringCellIndex === idx && !isWinning;
          const isHinted = hintedCellIndex === idx && cell === null && game.winner === null;
          const isOwnSelectable =
            mustSelectPiece && !disabled && game.winner === null && cell === game.turn;
          const isPieceSelected = isOwnSelectable && selectedPieceIndex === idx;
          const isHintedRemove =
            isOwnSelectable && hintedRemoveIndex === idx && !isPieceSelected;
          const isSelected = selectedCellIndex === idx && game.winner === null;
          const isLastMove =
            game.lastMoveIndex === idx &&
            game.winner === null &&
            !isExpiring &&
            !isPieceSelected;
          const canClickEmpty =
            !disabled &&
            cell === null &&
            game.winner === null &&
            (!mustSelectPiece || selectedPieceIndex !== null);
          const canClick = canClickEmpty || isOwnSelectable;

          let tileClasses = `gtile group relative aspect-square flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5BDB] ${tileRadius} `;

          if (isWinning) {
            tileClasses +=
              'bg-[#FFF8E6] text-[#B45309] border-[2.5px] border-[#F59E0B] shadow-[0_4px_0_#B45309] scale-[1.04] z-10 dark:bg-[#F59E0B]/22 dark:text-[#FCD34D] dark:border-[#FBBF24] ';
          } else if (isPieceSelected) {
            tileClasses += `bg-yellow-50/95 border-2 border-yellow-400 ring-2 ring-yellow-400/50 shadow-[0_4px_0_rgba(202,138,4,0.45)] scale-[1.03] z-10 cursor-pointer dark:bg-yellow-950/55 dark:border-yellow-400 dark:ring-yellow-400/45 ${
              cell === 'X'
                ? 'text-[#3B5BDB] dark:text-[#748FFC] '
                : 'text-[#0D9488] dark:text-[#2DD4BF] '
            }`;
          } else if (isHintedRemove) {
            tileClasses += `bg-yellow-50/75 border-2 border-dashed border-yellow-400 cursor-pointer hover:bg-yellow-50 dark:bg-yellow-950/40 dark:border-yellow-400 ${
              cell === 'X'
                ? 'text-[#3B5BDB] dark:text-[#748FFC] '
                : 'text-[#0D9488] dark:text-[#2DD4BF] '
            }`;
          } else if (isExpiring) {
            tileClasses +=
              'animate-xo-expiring bg-[#FFF8E6] text-[#B45309]/85 border-2 border-dashed border-[#F59E0B] dark:bg-[#F59E0B]/18 dark:text-[#FCD34D]/85 dark:border-[#FBBF24] ';
          } else if (cell === 'X') {
            tileClasses += `bg-[#EEF2FF] text-[#3B5BDB] border-2 border-[#3B5BDB]/55 shadow-[0_3.5px_0_rgba(59,91,219,0.28)] dark:bg-[#3B5BDB]/24 dark:text-[#93A8FF] dark:border-[#5C7CFA]/65 dark:shadow-[0_3.5px_0_#0A101E] ${
              isLastMove ? 'ring-2 ring-[#3B5BDB]/45 dark:ring-[#748FFC]/55 ' : ''
            }${
              isOwnSelectable
                ? 'cursor-pointer hover:border-yellow-400 hover:bg-yellow-50/60 dark:hover:border-yellow-400/80 dark:hover:bg-yellow-950/30 '
                : ''
            }`;
          } else if (cell === 'O') {
            tileClasses += `bg-[#E6FAF7] text-[#0D9488] border-2 border-[#14B8A6]/65 shadow-[0_3.5px_0_rgba(15,118,110,0.28)] dark:bg-[#14B8A6]/22 dark:text-[#5EEAD4] dark:border-[#2DD4BF]/60 dark:shadow-[0_3.5px_0_#0A101E] ${
              isLastMove ? 'ring-2 ring-[#14B8A6]/50 dark:ring-[#2DD4BF]/55 ' : ''
            }${
              isOwnSelectable
                ? 'cursor-pointer hover:border-yellow-400 hover:bg-yellow-50/60 dark:hover:border-yellow-400/80 dark:hover:bg-yellow-950/30 '
                : ''
            }`;
          } else if (isHinted) {
            tileClasses +=
              'bg-[#FFF8E6] text-[#B45309] border-2 border-[#F59E0B] ring-2 ring-[#F59E0B]/30 shadow-[0_3px_0_rgba(180,83,9,0.25)] dark:bg-[#F59E0B]/18 dark:text-[#FCD34D] dark:border-[#FBBF24] ';
          } else if (canClickEmpty) {
            tileClasses +=
              'bg-[#F4F7FC] border-2 border-[#CBD5E1] shadow-[0_3.5px_0_var(--game-btn-ledge)] hover:border-[#3B5BDB]/65 hover:bg-[#EEF2FF]/70 dark:bg-[#1E2B45] dark:border-[#2C3D5E] dark:hover:border-[#5C7CFA] dark:hover:bg-[#3B5BDB]/18 ';
          } else {
            tileClasses +=
              'bg-[#F4F7FC]/75 border-2 border-[#CBD5E1]/80 dark:bg-[#131C30] dark:border-[#2C3D5E]/80 ';
          }

          if (isSelected && !isWinning && !isPieceSelected) {
            tileClasses += 'ring-2 ring-[#3B5BDB] dark:ring-[#5C7CFA] ';
          }

          const stateDesc = cell
            ? isPieceSelected
              ? `، ${cell} (محددة للنقل بإطار أصفر)`
              : isOwnSelectable
                ? `، ${cell} (اضغط لتحديدها ونقلها)`
                : isExpiring
                  ? `، ${cell} (ستختفي في النقلة القادمة)`
                  : `، ${cell}`
            : '، فارغة';

          return (
            <button
              key={idx}
              type="button"
              disabled={!canClick}
              data-testid={`xo-cell-${idx}`}
              data-mark={cell ?? ''}
              data-winning={isWinning ? 'true' : 'false'}
              data-expiring={isExpiring ? 'true' : 'false'}
              data-last-move={isLastMove ? 'true' : 'false'}
              data-hinted={isHinted ? 'true' : 'false'}
              data-hinted-remove={isHintedRemove ? 'true' : 'false'}
              data-piece-selected={isPieceSelected ? 'true' : 'false'}
              data-selectable-piece={isOwnSelectable ? 'true' : 'false'}
              data-selected={isSelected ? 'true' : 'false'}
              onClick={() => canClick && onSelectCell(idx)}
              aria-label={`خانة صف ${row} عمود ${col}${stateDesc}`}
              className={tileClasses}
            >
              {cell ? (
                <span
                  key={isLastMove ? `place-${game.moveHistory.length}` : 'static'}
                  className={isLastMove ? 'animate-xo-place inline-flex' : 'inline-flex'}
                >
                  <MarkIcon mark={cell} size={game.size} />
                </span>
              ) : justRemovedIndex === idx && justRemovedMark ? (
                <span
                  key={`vanish-${game.moveHistory.length}`}
                  aria-hidden="true"
                  className={`animate-xo-vanish pointer-events-none absolute inset-0 flex items-center justify-center ${
                    justRemovedMark === 'X'
                      ? 'text-[#3B5BDB] dark:text-[#748FFC]'
                      : 'text-[#14B8A6] dark:text-[#2DD4BF]'
                  }`}
                >
                  <MarkIcon mark={justRemovedMark} size={game.size} faded />
                </span>
              ) : canClickEmpty ? (
                <span
                  className={`pointer-events-none opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${
                    game.turn === 'X'
                      ? 'text-[#3B5BDB] dark:text-[#748FFC]'
                      : 'text-[#14B8A6] dark:text-[#2DD4BF]'
                  }`}
                >
                  <MarkIcon mark={game.turn} size={game.size} faded />
                </span>
              ) : null}

              {isLastMove && cell && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 left-1.5 h-2 w-2 rounded-full ${
                    cell === 'X'
                      ? 'bg-[#3B5BDB] dark:bg-[#748FFC]'
                      : 'bg-[#14B8A6] dark:bg-[#2DD4BF]'
                  }`}
                />
              )}

              {isPieceSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-yellow-400 ring-2 ring-white dark:ring-slate-900"
                />
              )}

              {isExpiring && (
                <span
                  aria-hidden="true"
                  className="animate-xo-expiring absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F59E0B]"
                />
              )}
            </button>
          );
      })}
    </div>
  );
};
