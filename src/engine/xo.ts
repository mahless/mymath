import type {
  DifficultyLevel,
  XOBoardState,
  XODifficulty,
  XOGameConfig,
  XOMark,
  XOScoreboard,
  XOSeriesFormat,
  XOVariant,
} from './types';

export const XO_VARIANT_META: Record<
  XOVariant,
  {
    labelAr: string;
    size: 3 | 4;
    winLength: 3 | 4;
    subtitleAr: string;
  }
> = {
  classic3: {
    labelAr: 'كلاسيك 3×3',
    size: 3,
    winLength: 3,
    subtitleAr: '3 رموز متتالية أفقيًا أو رأسيًا أو قطريًا',
  },
  infinity3: {
    labelAr: 'لا نهائي 3×3',
    size: 3,
    winLength: 3,
    subtitleAr: 'حد أقصى 3 قطع لكل لاعب · أقدم قطعة تختفي مع الرابعة (بدون تعادل)',
  },
  classic4: {
    labelAr: 'استراتيجي 4×4',
    size: 4,
    winLength: 4,
    subtitleAr: 'شبكة 4×4 · يتطلب 4 رموز متتالية للفوز',
  },
};

export const XO_DIFFICULTY_META: Record<
  XODifficulty,
  {
    labelAr: string;
    subtitleAr: string;
    mappedDifficulty: DifficultyLevel;
  }
> = {
  easy: {
    labelAr: 'سهل',
    subtitleAr: 'خصم ودي مناسب للّعب السريع',
    mappedDifficulty: 'easy',
  },
  medium: {
    labelAr: 'متوسط',
    subtitleAr: 'خصم تكتيكي يقتنص الفرص ويدافع بذكاء',
    mappedDifficulty: 'medium',
  },
  expert: {
    labelAr: 'خبير',
    subtitleAr: 'أعلى مستوى ذكاء اصطناعي لا يترك ثغرة',
    mappedDifficulty: 'expert',
  },
};

export const XO_SERIES_META: Record<
  XOSeriesFormat,
  {
    labelAr: string;
    targetWins: number | null;
  }
> = {
  open: {
    labelAr: 'مفتوحة',
    targetWins: null,
  },
  bo3: {
    labelAr: 'الأفضل من 3',
    targetWins: 2,
  },
  bo5: {
    labelAr: 'الأفضل من 5',
    targetWins: 3,
  },
};

const LINES_3X3: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const LINES_4X4: number[][] = [
  // Rows
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
  // Cols
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  // Diagonals
  [0, 5, 10, 15],
  [3, 6, 9, 12],
];

export function getWinLines(variant: XOVariant): number[][] {
  return variant === 'classic4' ? LINES_4X4 : LINES_3X3;
}

export function createInitialXOBoard(variant: XOVariant, startingMark: XOMark = 'X'): XOBoardState {
  const meta = XO_VARIANT_META[variant];
  return {
    variant,
    size: meta.size,
    winLength: meta.winLength,
    board: Array(meta.size * meta.size).fill(null),
    turn: startingMark,
    xQueue: [],
    oQueue: [],
    moveHistory: [],
    winner: null,
    winningLine: null,
    lastMoveIndex: null,
  };
}

export function createInitialScoreboard(): XOScoreboard {
  return {
    xWins: 0,
    oWins: 0,
    draws: 0,
    roundNumber: 1,
  };
}

export function checkXOWinner(
  board: readonly (XOMark | null)[],
  variant: XOVariant
): { winner: XOMark | 'draw' | null; line: number[] | null } {
  const lines = getWinLines(variant);
  for (const line of lines) {
    const first = board[line[0]];
    if (!first) continue;
    let match = true;
    for (let i = 1; i < line.length; i++) {
      if (board[line[i]] !== first) {
        match = false;
        break;
      }
    }
    if (match) {
      return { winner: first, line };
    }
  }

  // Infinity mode never ends in a draw
  if (variant !== 'infinity3' && board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }

  return { winner: null, line: null };
}

/**
 * In Infinity 3x3 mode, once a player has 3 pieces on board,
 * their oldest piece will vanish as soon as they place their next piece.
 */
export function getExpiringCellIndex(state: XOBoardState, mark: XOMark = state.turn): number | null {
  if (state.variant !== 'infinity3' || state.winner !== null) return null;
  const queue = mark === 'X' ? state.xQueue : state.oQueue;
  return queue.length >= 3 ? queue[0] : null;
}

export function getLegalMoves(state: XOBoardState): number[] {
  if (state.winner !== null) return [];
  const moves: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === null) moves.push(i);
  }
  return moves;
}

export function applyXOMove(state: XOBoardState, index: number): XOBoardState {
  if (state.winner !== null) return state;
  if (index < 0 || index >= state.board.length) return state;
  if (state.board[index] !== null) return state;

  const mark = state.turn;
  const nextBoard = [...state.board];
  const nextXQueue = [...state.xQueue];
  const nextOQueue = [...state.oQueue];
  let removedIndex: number | null = null;

  if (state.variant === 'infinity3') {
    const activeQueue = mark === 'X' ? nextXQueue : nextOQueue;
    if (activeQueue.length >= 3) {
      removedIndex = activeQueue.shift() ?? null;
      if (removedIndex !== null) {
        nextBoard[removedIndex] = null;
      }
    }
    activeQueue.push(index);
  } else {
    if (mark === 'X') nextXQueue.push(index);
    else nextOQueue.push(index);
  }

  nextBoard[index] = mark;

  const check = checkXOWinner(nextBoard, state.variant);
  const nextTurn: XOMark = check.winner ? mark : mark === 'X' ? 'O' : 'X';

  return {
    ...state,
    board: nextBoard,
    turn: nextTurn,
    xQueue: nextXQueue,
    oQueue: nextOQueue,
    moveHistory: [...state.moveHistory, { index, mark, removedIndex }],
    winner: check.winner,
    winningLine: check.line,
    lastMoveIndex: index,
  };
}

export function undoLastXOMove(state: XOBoardState, steps = 1): XOBoardState {
  if (state.moveHistory.length === 0 || steps <= 0) return state;
  const targetLen = Math.max(0, state.moveHistory.length - steps);
  const startingTurn: XOMark = state.moveHistory[0].mark;
  let rebuilt = createInitialXOBoard(state.variant, startingTurn);
  for (let i = 0; i < targetLen; i++) {
    rebuilt = applyXOMove(rebuilt, state.moveHistory[i].index);
  }
  return rebuilt;
}

function evaluateHeuristic(state: XOBoardState, aiMark: XOMark): number {
  if (state.winner === aiMark) return 10000;
  const humanMark: XOMark = aiMark === 'X' ? 'O' : 'X';
  if (state.winner === humanMark) return -10000;
  if (state.winner === 'draw') return 0;

  const lines = getWinLines(state.variant);
  let score = 0;
  let aiNearWins = 0;
  let humanNearWins = 0;
  const aiExpiring = getExpiringCellIndex(state, aiMark);
  const humanExpiring = getExpiringCellIndex(state, humanMark);

  for (const line of lines) {
    let aiCount = 0;
    let humanCount = 0;
    let aiSolidCount = 0;
    let humanSolidCount = 0;

    for (const idx of line) {
      const v = state.board[idx];
      if (v === aiMark) {
        const isExp = idx === aiExpiring;
        aiCount += isExp ? 0.45 : 1;
        if (!isExp) aiSolidCount++;
      } else if (v === humanMark) {
        const isExp = idx === humanExpiring;
        humanCount += isExp ? 0.45 : 1;
        if (!isExp) humanSolidCount++;
      }
    }

    if (aiCount > 0 && humanCount === 0) {
      score += Math.pow(10, aiCount);
      if (aiSolidCount >= state.winLength - 1) aiNearWins++;
    } else if (humanCount > 0 && aiCount === 0) {
      score -= Math.pow(10, humanCount) * 1.08;
      if (humanSolidCount >= state.winLength - 1) humanNearWins++;
    }
  }

  // Fork / double-threat bonus
  if (aiNearWins >= 2) score += 450;
  if (humanNearWins >= 2) score -= 520;

  // Center control bonus
  const centerIndices = state.size === 3 ? [4] : [5, 6, 9, 10];
  for (const c of centerIndices) {
    if (state.board[c] === aiMark) score += 8;
    else if (state.board[c] === humanMark) score -= 8;
  }

  return Math.round(score);
}

function orderedMoves(state: XOBoardState): number[] {
  const legal = getLegalMoves(state);
  if (legal.length <= 1) return legal;

  const priority =
    state.size === 3
      ? [4, 0, 2, 6, 8, 1, 3, 5, 7]
      : [5, 6, 9, 10, 0, 3, 12, 15, 1, 2, 4, 7, 8, 11, 13, 14];
  const orderMap = new Map<number, number>();
  priority.forEach((idx, rank) => orderMap.set(idx, rank));

  return [...legal].sort((a, b) => (orderMap.get(a) ?? 99) - (orderMap.get(b) ?? 99));
}

function makeStateKey(state: XOBoardState, remainingDepth: number, maximizing: boolean): string {
  const b = state.board.map((c) => c ?? '_').join('');
  if (state.variant === 'infinity3') {
    return `${b}|${state.turn}|${state.xQueue.join(',')}|${state.oQueue.join(',')}|${remainingDepth}|${maximizing ? 1 : 0}`;
  }
  return `${b}|${state.turn}|${remainingDepth}|${maximizing ? 1 : 0}`;
}

function alphabeta(
  state: XOBoardState,
  depth: number,
  maxDepth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  aiMark: XOMark,
  tt: Map<string, number>
): number {
  const humanMark: XOMark = aiMark === 'X' ? 'O' : 'X';
  if (state.winner === aiMark) return 10000 - depth * 20;
  if (state.winner === humanMark) return -10000 + depth * 20;
  if (state.winner === 'draw') return 0;
  if (depth >= maxDepth) {
    return evaluateHeuristic(state, aiMark);
  }

  const remaining = maxDepth - depth;
  const key = makeStateKey(state, remaining, maximizing);
  const cached = tt.get(key);
  if (cached !== undefined && state.variant !== 'classic3') {
    return cached;
  }

  const moves = orderedMoves(state);
  let best: number;
  if (maximizing) {
    best = -Infinity;
    for (const move of moves) {
      const next = applyXOMove(state, move);
      const val = alphabeta(next, depth + 1, maxDepth, alpha, beta, false, aiMark, tt);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
  } else {
    best = Infinity;
    for (const move of moves) {
      const next = applyXOMove(state, move);
      const val = alphabeta(next, depth + 1, maxDepth, alpha, beta, true, aiMark, tt);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
  }

  if (tt.size < 20000 && alpha < best && best < beta) {
    tt.set(key, best);
  }
  return best;
}

function findImmediateWinningMove(state: XOBoardState, mark: XOMark): number | null {
  const probeState: XOBoardState = state.turn === mark ? state : { ...state, turn: mark };
  for (const move of getLegalMoves(probeState)) {
    const next = applyXOMove(probeState, move);
    if (next.winner === mark) return move;
  }
  return null;
}

function getSearchMaxDepth(state: XOBoardState): number {
  if (state.variant === 'classic3') return 9;
  const openCount = state.board.filter((c) => c === null).length;
  if (state.variant === 'infinity3') {
    return openCount <= 4 ? 8 : 6;
  }
  if (openCount <= 7) return 7;
  if (openCount <= 11) return 5;
  return 4;
}

export function chooseAIMove(
  state: XOBoardState,
  difficulty: XODifficulty,
  rng: () => number = Math.random
): number | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;

  const aiMark = state.turn;
  const humanMark: XOMark = aiMark === 'X' ? 'O' : 'X';

  // Dynamic opening variety among game-theoretically optimal openings
  if (state.moveHistory.length === 0) {
    if (difficulty === 'expert') {
      const optimalOpenings =
        state.size === 3 ? [4, 0, 2, 6, 8] : [5, 6, 9, 10, 0, 3, 12, 15];
      return optimalOpenings[Math.floor(rng() * optimalOpenings.length)];
    }
    const casualOpenings = state.size === 3 ? [4, 0, 2, 6, 8, 1, 3] : [5, 6, 9, 10, 0, 3];
    return casualOpenings[Math.floor(rng() * casualOpenings.length)];
  }

  if (difficulty === 'easy') {
    const winMove = findImmediateWinningMove(state, aiMark);
    if (winMove !== null && rng() < 0.55) return winMove;
    const blockMove = findImmediateWinningMove(state, humanMark);
    if (blockMove !== null && rng() < 0.4) return blockMove;
    return legal[Math.floor(rng() * legal.length)];
  }

  if (difficulty === 'medium') {
    const winMove = findImmediateWinningMove(state, aiMark);
    if (winMove !== null) return winMove;
    const blockMove = findImmediateWinningMove(state, humanMark);
    if (blockMove !== null && rng() < 0.85) return blockMove;
    if (rng() < 0.3) {
      return legal[Math.floor(rng() * legal.length)];
    }
  }

  // Expert (or medium's tactical branch): immediate win check then alpha-beta minimax
  const immediateWin = findImmediateWinningMove(state, aiMark);
  if (immediateWin !== null) return immediateWin;

  const maxDepth = getSearchMaxDepth(state);
  const candidates = orderedMoves(state);
  const tt = new Map<string, number>();
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const move of candidates) {
    const next = applyXOMove(state, move);
    const val = alphabeta(next, 1, maxDepth, -Infinity, Infinity, false, aiMark, tt);
    if (val > bestScore) {
      bestScore = val;
      bestMoves = [move];
    } else if (val === bestScore) {
      bestMoves.push(move);
    }
  }

  if (bestMoves.length === 0) return legal[0];
  return bestMoves[Math.floor(rng() * bestMoves.length)];
}

export function getBestHintMove(state: XOBoardState): number | null {
  return chooseAIMove(state, 'expert', () => 0);
}

export function getSeriesTargetWins(seriesFormat: XOSeriesFormat): number | null {
  return XO_SERIES_META[seriesFormat].targetWins;
}

export function getSeriesWinner(
  scoreboard: XOScoreboard,
  seriesFormat: XOSeriesFormat
): XOMark | null {
  const target = getSeriesTargetWins(seriesFormat);
  if (target === null) return null;
  if (scoreboard.xWins >= target) return 'X';
  if (scoreboard.oWins >= target) return 'O';
  return null;
}

export function calculateXOScore(params: {
  config: XOGameConfig;
  scoreboard: XOScoreboard;
  elapsedSeconds: number;
  hintsUsed: number;
  didWin: boolean;
}): number {
  const baseByVariant: Record<XOVariant, number> = {
    classic3: 180,
    infinity3: 260,
    classic4: 300,
  };
  const diffMult: Record<XODifficulty, number> = {
    easy: 1,
    medium: 1.5,
    expert: 2.2,
  };

  const base = baseByVariant[params.config.variant];
  const mult = params.config.mode === 'ai' ? diffMult[params.config.difficulty] : 1.25;
  const winBonus = params.didWin ? Math.round(base * mult) : Math.round(base * 0.45);
  const speedBonus = Math.max(0, 90 - params.elapsedSeconds);
  const hintPenalty = params.hintsUsed * 25;
  return Math.max(60, winBonus + speedBonus - hintPenalty);
}
