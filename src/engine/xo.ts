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

interface ThreatProfile {
  aiImmediateWins: number[];
  humanImmediateWins: number[];
  aiForkMoves: number[];
  humanForkMoves: number[];
}

function getEffectiveLineCounts(
  state: XOBoardState,
  line: number[],
  mark: XOMark,
  expiringCell: number | null
): { total: number; solid: number } {
  let total = 0;
  let solid = 0;
  for (const idx of line) {
    if (state.board[idx] === mark) {
      total++;
      if (idx !== expiringCell) solid++;
    }
  }
  return { total, solid };
}

function findImmediateWinningMoves(state: XOBoardState, mark: XOMark): number[] {
  const probeState: XOBoardState = state.turn === mark ? state : { ...state, turn: mark };
  const wins: number[] = [];
  for (const move of getLegalMoves(probeState)) {
    const next = applyXOMove(probeState, move);
    if (next.winner === mark) wins.push(move);
  }
  return wins;
}

function findForkCreatingMoves(state: XOBoardState, mark: XOMark): number[] {
  const probeState: XOBoardState = state.turn === mark ? state : { ...state, turn: mark };
  const forks: number[] = [];
  for (const move of getLegalMoves(probeState)) {
    const after = applyXOMove(probeState, move);
    if (after.winner === mark) continue;
    const nextTurnState: XOBoardState = { ...after, turn: mark };
    if (findImmediateWinningMoves(nextTurnState, mark).length >= 2) {
      forks.push(move);
    }
  }
  return forks;
}

function analyzeBoardThreats(state: XOBoardState, aiMark: XOMark): ThreatProfile {
  const humanMark: XOMark = aiMark === 'X' ? 'O' : 'X';
  return {
    aiImmediateWins: findImmediateWinningMoves(state, aiMark),
    humanImmediateWins: findImmediateWinningMoves(state, humanMark),
    aiForkMoves: findForkCreatingMoves(state, aiMark),
    humanForkMoves: findForkCreatingMoves(state, humanMark),
  };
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
  const cellLineTouchAI = new Array<number>(state.board.length).fill(0);
  const cellLineTouchHuman = new Array<number>(state.board.length).fill(0);

  for (const line of lines) {
    const aiInfo = getEffectiveLineCounts(state, line, aiMark, aiExpiring);
    const huInfo = getEffectiveLineCounts(state, line, humanMark, humanExpiring);

    // In infinity3, a player's expiring piece vanishes on their own move, so only solid pieces
    // remain on that player's turn; opponent's expiring piece still blocks the line right now.
    const aiBlocksHuman = aiInfo.total > 0;
    const humanBlocksAI = huInfo.total > 0;

    if (aiInfo.solid > 0 && !humanBlocksAI) {
      const effective =
        state.variant === 'infinity3'
          ? aiInfo.solid + (aiInfo.total > aiInfo.solid ? 0.25 : 0)
          : aiInfo.solid;
      score += state.winLength === 4 ? Math.pow(6, effective) : Math.pow(10, effective);
      if (aiInfo.solid >= state.winLength - 1) {
        aiNearWins++;
        score += 95;
      } else if (state.winLength === 4 && aiInfo.solid === 2) {
        for (const idx of line) {
          if (state.board[idx] === null) cellLineTouchAI[idx]++;
        }
      }
    } else if (huInfo.solid > 0 && !aiBlocksHuman) {
      const effective =
        state.variant === 'infinity3'
          ? huInfo.solid + (huInfo.total > huInfo.solid ? 0.25 : 0)
          : huInfo.solid;
      score -= (state.winLength === 4 ? Math.pow(6, effective) : Math.pow(10, effective)) * 1.1;
      if (huInfo.solid >= state.winLength - 1) {
        humanNearWins++;
        score -= 115;
      } else if (state.winLength === 4 && huInfo.solid === 2) {
        for (const idx of line) {
          if (state.board[idx] === null) cellLineTouchHuman[idx]++;
        }
      }
    }
  }

  // Fork / double-threat bonus
  if (aiNearWins >= 2) score += state.turn === aiMark ? 900 : 520;
  if (humanNearWins >= 2) score -= state.turn === humanMark ? 960 : 580;

  // Potential fork intersection squares in 4x4
  if (state.winLength === 4) {
    for (let i = 0; i < state.board.length; i++) {
      if (cellLineTouchAI[i] >= 2) score += 28 * (cellLineTouchAI[i] - 1);
      if (cellLineTouchHuman[i] >= 2) score -= 32 * (cellLineTouchHuman[i] - 1);
    }
  }

  // Center & key diagonal control bonus
  const centerIndices = state.size === 3 ? [4] : [5, 6, 9, 10];
  for (const c of centerIndices) {
    if (state.board[c] === aiMark) score += c === aiExpiring ? 3 : 10;
    else if (state.board[c] === humanMark) score -= c === humanExpiring ? 3 : 10;
  }

  // Tempo edge bonus in non-decided positions
  score += state.turn === aiMark ? 6 : -6;

  return Math.round(score);
}

const STATIC_PRIORITY_3X3 = [4, 0, 2, 6, 8, 1, 3, 5, 7];
const STATIC_PRIORITY_4X4 = [5, 6, 9, 10, 0, 3, 12, 15, 1, 2, 4, 7, 8, 11, 13, 14];

function orderedMoves(
  state: XOBoardState,
  pvMove?: number,
  threats?: ThreatProfile,
  aiMark?: XOMark
): number[] {
  const legal = getLegalMoves(state);
  if (legal.length <= 1) return legal;

  const basePriority = state.size === 3 ? STATIC_PRIORITY_3X3 : STATIC_PRIORITY_4X4;
  const orderMap = new Map<number, number>();
  basePriority.forEach((idx, rank) => orderMap.set(idx, rank));

  const immediateSet = new Set<number>();
  const blockSet = new Set<number>();
  const forkSet = new Set<number>();

  if (threats && aiMark) {
    const isAiTurn = state.turn === aiMark;
    for (const m of isAiTurn ? threats.aiImmediateWins : threats.humanImmediateWins) immediateSet.add(m);
    for (const m of isAiTurn ? threats.humanImmediateWins : threats.aiImmediateWins) blockSet.add(m);
    for (const m of isAiTurn ? threats.aiForkMoves : threats.humanForkMoves) forkSet.add(m);
  }

  return [...legal].sort((a, b) => {
    if (pvMove !== undefined) {
      if (a === pvMove) return -1;
      if (b === pvMove) return 1;
    }
    const aImm = immediateSet.has(a) ? 0 : blockSet.has(a) ? 1 : forkSet.has(a) ? 2 : 3;
    const bImm = immediateSet.has(b) ? 0 : blockSet.has(b) ? 1 : forkSet.has(b) ? 2 : 3;
    if (aImm !== bImm) return aImm - bImm;
    return (orderMap.get(a) ?? 99) - (orderMap.get(b) ?? 99);
  });
}

interface TTEntry {
  depth: number;
  flag: 'exact' | 'lower' | 'upper';
  value: number;
  bestMove?: number;
}

function makeStateKey(state: XOBoardState, maximizing: boolean): string {
  const b = state.board.map((c) => c ?? '_').join('');
  if (state.variant === 'infinity3') {
    return `${b}|${state.turn}|${state.xQueue.join(',')}|${state.oQueue.join(',')}|${maximizing ? 1 : 0}`;
  }
  return `${b}|${state.turn}|${maximizing ? 1 : 0}`;
}

interface SearchContext {
  aiMark: XOMark;
  tt: Map<string, TTEntry>;
  nodes: number;
  maxNodes: number;
  deadlineMs: number;
  aborted: boolean;
}

function alphabeta(
  state: XOBoardState,
  depth: number,
  maxDepth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 255) === 0 && Date.now() >= ctx.deadlineMs) {
    ctx.aborted = true;
    return 0;
  }
  if (ctx.nodes >= ctx.maxNodes) {
    ctx.aborted = true;
    return 0;
  }

  const humanMark: XOMark = ctx.aiMark === 'X' ? 'O' : 'X';
  if (state.winner === ctx.aiMark) return 10000 - depth * 20;
  if (state.winner === humanMark) return -10000 + depth * 20;
  if (state.winner === 'draw') return 0;

  const remaining = maxDepth - depth;
  if (remaining <= 0) {
    return evaluateHeuristic(state, ctx.aiMark);
  }

  const alphaOrig = alpha;
  const betaOrig = beta;
  const key = makeStateKey(state, maximizing);
  const cached = ctx.tt.get(key);
  if (cached && cached.depth >= remaining && state.variant !== 'classic3') {
    const adjVal =
      cached.value >= 9000
        ? cached.value - depth * 20
        : cached.value <= -9000
          ? cached.value + depth * 20
          : cached.value;
    if (cached.flag === 'exact') return adjVal;
    if (cached.flag === 'lower') alpha = Math.max(alpha, adjVal);
    else if (cached.flag === 'upper') beta = Math.min(beta, adjVal);
    if (alpha >= beta) return adjVal;
  }

  const moves = orderedMoves(state, cached?.bestMove);
  let best: number;
  let bestMove = moves[0];

  if (maximizing) {
    best = -Infinity;
    for (const move of moves) {
      const next = applyXOMove(state, move);
      const val = alphabeta(next, depth + 1, maxDepth, alpha, beta, false, ctx);
      if (ctx.aborted) return 0;
      if (val > best) {
        best = val;
        bestMove = move;
      }
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
  } else {
    best = Infinity;
    for (const move of moves) {
      const next = applyXOMove(state, move);
      const val = alphabeta(next, depth + 1, maxDepth, alpha, beta, true, ctx);
      if (ctx.aborted) return 0;
      if (val < best) {
        best = val;
        bestMove = move;
      }
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
  }

  if (ctx.tt.size < 35000) {
    const flag: TTEntry['flag'] =
      best <= alphaOrig ? 'upper' : best >= betaOrig ? 'lower' : 'exact';
    const storedVal =
      best >= 9000 ? best + depth * 20 : best <= -9000 ? best - depth * 20 : best;
    ctx.tt.set(key, { depth: remaining, flag, value: storedVal, bestMove });
  }
  return best;
}

function findImmediateWinningMove(state: XOBoardState, mark: XOMark): number | null {
  const wins = findImmediateWinningMoves(state, mark);
  return wins.length > 0 ? wins[0] : null;
}

function getSearchMaxDepth(state: XOBoardState): number {
  if (state.variant === 'classic3') return 9;
  const openCount = state.board.filter((c) => c === null).length;
  if (state.variant === 'infinity3') {
    return openCount <= 4 ? 9 : 7;
  }
  if (openCount <= 8) return 9;
  if (openCount <= 12) return 7;
  return 6;
}

function searchBestMovesWithIterativeDeepening(
  state: XOBoardState,
  aiMark: XOMark,
  targetDepth: number,
  budgetMs = 45
): { move: number; score: number }[] {
  const threats = analyzeBoardThreats(state, aiMark);
  let candidates = orderedMoves(state, undefined, threats, aiMark);
  const tt = new Map<string, TTEntry>();
  const isExactClassic3 = state.variant === 'classic3' && targetDepth >= 9;
  const deadlineMs = isExactClassic3 ? Number.POSITIVE_INFINITY : Date.now() + budgetMs;

  let completedMoveScores: { move: number; score: number }[] = candidates.map((m) => ({
    move: m,
    score: 0,
  }));

  const startDepth = isExactClassic3 ? targetDepth : 2;
  for (let d = startDepth; d <= targetDepth; d++) {
    const ctx: SearchContext = {
      aiMark,
      tt,
      nodes: 0,
      maxNodes: isExactClassic3 ? 100000 : 28000,
      deadlineMs,
      aborted: false,
    };

    const currentScores: { move: number; score: number }[] = [];
    for (const move of candidates) {
      const next = applyXOMove(state, move);
      const val = alphabeta(next, 1, d, -Infinity, Infinity, false, ctx);
      if (ctx.aborted) break;
      currentScores.push({ move, score: val });
    }

    if (ctx.aborted) {
      break;
    }

    currentScores.sort((a, b) => b.score - a.score);
    completedMoveScores = currentScores;
    candidates = currentScores.map((s) => s.move);

    // Stop early if a forced mate is already found
    if (completedMoveScores[0] && completedMoveScores[0].score >= 9800) {
      break;
    }
    if (Date.now() >= deadlineMs) break;
  }

  return completedMoveScores;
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

  // Dynamic opening variety among strong openings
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
    if (winMove !== null && rng() < 0.6) return winMove;
    const blockMove = findImmediateWinningMove(state, humanMark);
    if (blockMove !== null && rng() < 0.45) return blockMove;
    if (rng() < 0.72) {
      const preferred = orderedMoves(state);
      const topSlice = preferred.slice(0, Math.min(preferred.length, state.size === 3 ? 4 : 6));
      return topSlice[Math.floor(rng() * topSlice.length)];
    }
    return legal[Math.floor(rng() * legal.length)];
  }

  if (difficulty === 'medium') {
    const winMove = findImmediateWinningMove(state, aiMark);
    if (winMove !== null) return winMove;
    const blockMove = findImmediateWinningMove(state, humanMark);
    if (blockMove !== null && rng() < 0.94) return blockMove;

    const forkMove = findForkCreatingMoves(state, aiMark)[0];
    if (forkMove !== undefined && rng() < 0.8) return forkMove;

    const oppFork = findForkCreatingMoves(state, humanMark)[0];
    if (oppFork !== undefined && rng() < 0.72) return oppFork;

    const ranked = searchBestMovesWithIterativeDeepening(
      state,
      aiMark,
      state.variant === 'classic3' ? 4 : 3,
      15
    );
    const bestVal = ranked[0]?.score ?? 0;
    const safePool = ranked.filter((item) => item.score >= bestVal - 40 && item.score > -9000);
    const pool = safePool.length > 0 ? safePool.slice(0, 3) : ranked.slice(0, 2);
    return pool[Math.floor(rng() * pool.length)]?.move ?? legal[0];
  }

  // Expert: immediate win check then iterative-deepening alpha-beta minimax
  const immediateWin = findImmediateWinningMove(state, aiMark);
  if (immediateWin !== null) return immediateWin;

  const maxDepth = getSearchMaxDepth(state);
  const ranked = searchBestMovesWithIterativeDeepening(state, aiMark, maxDepth, 45);
  if (ranked.length === 0) return legal[0];

  const bestScore = ranked[0].score;
  // Exact-tie optimal moves; in deep non-forced classic4 positions also mix near-equivalent top moves
  const nearTolerance =
    state.variant === 'classic4' && Math.abs(bestScore) < 5000 ? 6 : 0;
  const bestMoves = ranked
    .filter((item) => item.score >= bestScore - nearTolerance)
    .map((item) => item.move);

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
