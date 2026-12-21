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
    size === 3 ? 'h-11 w-11 sm:h-14 sm:w-14' : 'h-8 w-8 sm:h-10 sm:w-10';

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
          strokeWidth={4.2}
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
        strokeWidth={4.2}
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
    game.size === 3 ? 'max-w-[310px] sm:max-w-[360px]' : 'max-w-[340px] sm:max-w-[400px]';
  const tileRadius = game.size === 3 ? 'rounded-2xl' : 'rounded-xl sm:rounded-2xl';

  return (
    <div className="flex w-full items-center justify-center py-1">
      <div
        dir="ltr"
        data-testid="xo-grid"
        data-size={game.size}
        data-variant={game.variant}
        className={`grid w-full select-none rounded-3xl bg-slate-100/85 dark:bg-slate-800/50 ${containerMaxWidth} ${
          game.size === 3 ? 'gap-2.5 p-2.5 sm:gap-3 sm:p-3.5' : 'gap-2 p-2 sm:gap-2.5 sm:p-3'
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

          let tileClasses = `group relative aspect-square flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${tileRadius} `;

          if (isWinning) {
            tileClasses +=
              'bg-emerald-50/95 text-emerald-700 border-2 border-emerald-400 shadow-md shadow-emerald-500/15 scale-[1.03] z-10 dark:bg-emerald-950/75 dark:text-emerald-300 dark:border-emerald-500 ';
          } else if (isPieceSelected) {
            tileClasses += `bg-yellow-50/95 border-2 border-yellow-400 ring-2 ring-yellow-400/50 shadow-md shadow-yellow-400/20 scale-[1.02] z-10 cursor-pointer dark:bg-yellow-950/55 dark:border-yellow-400 dark:ring-yellow-400/45 ${
              cell === 'X'
                ? 'text-indigo-600 dark:text-indigo-300 '
                : 'text-rose-600 dark:text-rose-300 '
            }`;
          } else if (isHintedRemove) {
            tileClasses += `bg-yellow-50/70 border-2 border-dashed border-yellow-400 cursor-pointer hover:bg-yellow-50 active:scale-[0.97] dark:bg-yellow-950/40 dark:border-yellow-400 ${
              cell === 'X'
                ? 'text-indigo-600 dark:text-indigo-300 '
                : 'text-rose-600 dark:text-rose-300 '
            }`;
          } else if (isExpiring) {
            tileClasses +=
              'animate-xo-expiring bg-amber-50/90 text-amber-700/80 border-2 border-dashed border-amber-500 dark:bg-amber-950/50 dark:text-amber-300/80 dark:border-amber-400 ';
          } else if (cell === 'X') {
            tileClasses += `bg-indigo-50/85 text-indigo-600 border border-indigo-200/90 dark:bg-indigo-950/55 dark:text-indigo-300 dark:border-indigo-700/75 ${
              isLastMove ? 'ring-2 ring-indigo-500/40 shadow-xs dark:ring-indigo-400/45 ' : ''
            }${
              isOwnSelectable
                ? 'cursor-pointer hover:border-yellow-400 hover:bg-yellow-50/40 active:scale-[0.97] dark:hover:border-yellow-400/80 dark:hover:bg-yellow-950/30 '
                : ''
            }`;
          } else if (cell === 'O') {
            tileClasses += `bg-rose-50/85 text-rose-600 border border-rose-200/90 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-700/75 ${
              isLastMove ? 'ring-2 ring-rose-500/40 shadow-xs dark:ring-rose-400/45 ' : ''
            }${
              isOwnSelectable
                ? 'cursor-pointer hover:border-yellow-400 hover:bg-yellow-50/40 active:scale-[0.97] dark:hover:border-yellow-400/80 dark:hover:bg-yellow-950/30 '
                : ''
            }`;
          } else if (isHinted) {
            tileClasses +=
              'bg-amber-50/70 text-amber-600 border-2 border-amber-400 ring-2 ring-amber-400/25 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-400 ';
          } else if (canClickEmpty) {
            tileClasses +=
              'bg-white border border-slate-200/95 shadow-2xs hover:border-indigo-300 hover:bg-indigo-50/35 active:scale-[0.97] dark:bg-slate-900 dark:border-slate-700 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30 ';
          } else {
            tileClasses +=
              'bg-white/85 border border-slate-200/80 dark:bg-slate-900/85 dark:border-slate-800 ';
          }

          if (isSelected && !isWinning && !isPieceSelected) {
            tileClasses += 'ring-2 ring-indigo-500 dark:ring-indigo-400 ';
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
                      ? 'text-indigo-400 dark:text-indigo-400'
                      : 'text-rose-400 dark:text-rose-400'
                  }`}
                >
                  <MarkIcon mark={justRemovedMark} size={game.size} faded />
                </span>
              ) : canClickEmpty ? (
                <span
                  className={`pointer-events-none opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${
                    game.turn === 'X'
                      ? 'text-indigo-500 dark:text-indigo-400'
                      : 'text-rose-500 dark:text-rose-400'
                  }`}
                >
                  <MarkIcon mark={game.turn} size={game.size} faded />
                </span>
              ) : null}

              {isLastMove && cell && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full ${
                    cell === 'X'
                      ? 'bg-indigo-500 dark:bg-indigo-300'
                      : 'bg-rose-500 dark:bg-rose-300'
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
                  className="animate-xo-expiring absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-500"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
