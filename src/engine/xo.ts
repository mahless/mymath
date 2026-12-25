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
    subtitleAr: 'حد أقصى 3 قطع لكل لاعب · اختر إحدى قطعك لنقلها لمربع فارغ (بدون تعادل)',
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

export interface XOAction {
  /** Target empty cell where the new mark will be placed. */
  index: number;
  /** In infinity3 once a player has 3 pieces, the chosen own piece to remove. */
  removeIndex?: number;
}

/**
 * In Infinity 3x3 mode, once a player has 3 pieces on the board,
 * they must choose which of their own pieces to move/remove before placing a new one.
 */
export function needsPieceSelectionToMove(
  state: XOBoardState,
  mark: XOMark = state.turn
): boolean {
  if (state.variant !== 'infinity3' || state.winner !== null) return false;
  const queue = mark === 'X' ? state.xQueue : state.oQueue;
  return queue.length >= 3;
}

/**
 * Retained for compatibility; pieces no longer auto-expire in infinity3 mode.
 */
export function getExpiringCellIndex(_state: XOBoardState, _mark?: XOMark): number | null {
  return null;
}

export function getLegalMoves(state: XOBoardState): number[] {
  if (state.winner !== null) return [];
  const moves: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === null) moves.push(i);
  }
  return moves;
}

export function getLegalActions(state: XOBoardState): XOAction[] {
  if (state.winner !== null) return [];
  const empties = getLegalMoves(state);
  if (empties.length === 0) return [];

  if (needsPieceSelectionToMove(state, state.turn)) {
    const ownPieces = state.turn === 'X' ? state.xQueue : state.oQueue;
    const actions: XOAction[] = [];
    for (const removeIndex of ownPieces) {
      if (state.board[removeIndex] !== state.turn) continue;
      for (const index of empties) {
        actions.push({ index, removeIndex });
      }
    }
    return actions;
  }

  return empties.map((index) => ({ index }));
}

export function applyXOMove(
  state: XOBoardState,
  index: number,
  removeIndex?: number
): XOBoardState {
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
      if (removeIndex === undefined || state.board[removeIndex] !== mark) {
        return state;
      }
      const removePos = activeQueue.indexOf(removeIndex);
      if (removePos === -1) {
        return state;
      }
      activeQueue.splice(removePos, 1);
      removedIndex = removeIndex;
      nextBoard[removedIndex] = null;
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

export function applyXOAction(state: XOBoardState, action: XOAction): XOBoardState {
  return applyXOMove(state, action.index, action.removeIndex);
}

export function undoLastXOMove(state: XOBoardState, steps = 1): XOBoardState {
  if (state.moveHistory.length === 0 || steps <= 0) return state;
  const targetLen = Math.max(0, state.moveHistory.length - steps);
  const startingTurn: XOMark = state.moveHistory[0].mark;
  let rebuilt = createInitialXOBoard(state.variant, startingTurn);
  for (let i = 0; i < targetLen; i++) {
    const entry = state.moveHistory[i];
    rebuilt = applyXOMove(rebuilt, entry.index, entry.removedIndex ?? undefined);
  }
  return rebuilt;
}

interface ThreatProfile {
  aiImmediateWinTargets: Set<number>;
  humanImmediateWinTargets: Set<number>;
  aiForkActions: Set<string>;
  humanForkActions: Set<string>;
}

function actionKey(action: XOAction): string {
  return action.removeIndex !== undefined ? `${action.removeIndex}>${action.index}` : `${action.index}`;
}

function findImmediateWinningActions(state: XOBoardState, mark: XOMark): XOAction[] {
  const probeState: XOBoardState = state.turn === mark ? state : { ...state, turn: mark };
  const wins: XOAction[] = [];
  for (const action of getLegalActions(probeState)) {
    const next = applyXOAction(probeState, action);
    if (next.winner === mark) wins.push(action);
  }
  return wins;
}

function findForkCreatingActions(state: XOBoardState, mark: XOMark): XOAction[] {
  const probeState: XOBoardState = state.turn === mark ? state : { ...state, turn: mark };
  const forks: XOAction[] = [];
  for (const action of getLegalActions(probeState)) {
    const after = applyXOAction(probeState, action);
    if (after.winner === mark) continue;
    const nextTurnState: XOBoardState = { ...after, turn: mark };
    const winTargets = new Set(findImmediateWinningActions(nextTurnState, mark).map((a) => a.index));
    if (winTargets.size >= 2) {
      forks.push(action);
    }
  }
  return forks;
}

function analyzeBoardThreats(state: XOBoardState, aiMark: XOMark): ThreatProfile {
  const humanMark: XOMark = aiMark === 'X' ? 'O' : 'X';
  return {
    aiImmediateWinTargets: new Set(findImmediateWinningActions(state, aiMark).map((a) => a.index)),
    humanImmediateWinTargets: new Set(
      findImmediateWinningActions(state, humanMark).map((a) => a.index)
    ),
    aiForkActions: new Set(findForkCreatingActions(state, aiMark).map(actionKey)),
    humanForkActions: new Set(findForkCreatingActions(state, humanMark).map(actionKey)),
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
  const cellLineTouchAI = new Array<number>(state.board.length).fill(0);
  const cellLineTouchHuman = new Array<number>(state.board.length).fill(0);

  for (const line of lines) {
    let aiCount = 0;
    let huCount = 0;
    for (const idx of line) {
      if (state.board[idx] === aiMark) aiCount++;
      else if (state.board[idx] === humanMark) huCount++;
    }

    if (aiCount > 0 && huCount === 0) {
      score += state.winLength === 4 ? Math.pow(6, aiCount) : Math.pow(10, aiCount);
      if (aiCount >= state.winLength - 1) {
        aiNearWins++;
        score += 95;
      } else if (state.winLength === 4 && aiCount === 2) {
        for (const idx of line) {
          if (state.board[idx] === null) cellLineTouchAI[idx]++;
        }
      }
    } else if (huCount > 0 && aiCount === 0) {
      score -= (state.winLength === 4 ? Math.pow(6, huCount) : Math.pow(10, huCount)) * 1.1;
      if (huCount >= state.winLength - 1) {
        humanNearWins++;
        score -= 115;
      } else if (state.winLength === 4 && huCount === 2) {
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
    if (state.board[c] === aiMark) score += 10;
    else if (state.board[c] === humanMark) score -= 10;
  }

  // Tempo edge bonus in non-decided positions
  score += state.turn === aiMark ? 6 : -6;

  return Math.round(score);
}

const STATIC_PRIORITY_3X3 = [4, 0, 2, 6, 8, 1, 3, 5, 7];
const STATIC_PRIORITY_4X4 = [5, 6, 9, 10, 0, 3, 12, 15, 1, 2, 4, 7, 8, 11, 13, 14];

function orderedActions(
  state: XOBoardState,
  pvActionKey?: string,
  threats?: ThreatProfile,
  aiMark?: XOMark
): XOAction[] {
  const legal = getLegalActions(state);
  if (legal.length <= 1) return legal;

  const basePriority = state.size === 3 ? STATIC_PRIORITY_3X3 : STATIC_PRIORITY_4X4;
  const orderMap = new Map<number, number>();
  basePriority.forEach((idx, rank) => orderMap.set(idx, rank));

  const immediateSet = threats && aiMark
    ? state.turn === aiMark
      ? threats.aiImmediateWinTargets
      : threats.humanImmediateWinTargets
    : null;
  const blockSet = threats && aiMark
    ? state.turn === aiMark
      ? threats.humanImmediateWinTargets
      : threats.aiImmediateWinTargets
    : null;
  const forkSet = threats && aiMark
    ? state.turn === aiMark
      ? threats.aiForkActions
      : threats.humanForkActions
    : null;

  return [...legal].sort((a, b) => {
    const ka = actionKey(a);
    const kb = actionKey(b);
    if (pvActionKey !== undefined) {
      if (ka === pvActionKey) return -1;
      if (kb === pvActionKey) return 1;
    }
    const aImm =
      immediateSet?.has(a.index) ? 0 : blockSet?.has(a.index) ? 1 : forkSet?.has(ka) ? 2 : 3;
    const bImm =
      immediateSet?.has(b.index) ? 0 : blockSet?.has(b.index) ? 1 : forkSet?.has(kb) ? 2 : 3;
    if (aImm !== bImm) return aImm - bImm;
    const destDiff = (orderMap.get(a.index) ?? 99) - (orderMap.get(b.index) ?? 99);
    if (destDiff !== 0) return destDiff;
    // Prefer removing weaker outer squares before center when destinations tie
    const aRemRank = a.removeIndex !== undefined ? orderMap.get(a.removeIndex) ?? 0 : 0;
    const bRemRank = b.removeIndex !== undefined ? orderMap.get(b.removeIndex) ?? 0 : 0;
    return bRemRank - aRemRank;
  });
}

interface TTEntry {
  depth: number;
  flag: 'exact' | 'lower' | 'upper';
  value: number;
  bestActionKey?: string;
}

function makeStateKey(state: XOBoardState, maximizing: boolean): string {
  const b = state.board.map((c) => c ?? '_').join('');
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

  const actions = orderedActions(state, cached?.bestActionKey);
  let best: number;
  let bestActionKey = actions[0] ? actionKey(actions[0]) : undefined;

  if (maximizing) {
    best = -Infinity;
    for (const action of actions) {
      const next = applyXOAction(state, action);
      const val = alphabeta(next, depth + 1, maxDepth, alpha, beta, false, ctx);
      if (ctx.aborted) return 0;
      if (val > best) {
        best = val;
        bestActionKey = actionKey(action);
      }
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
  } else {
    best = Infinity;
    for (const action of actions) {
      const next = applyXOAction(state, action);
      const val = alphabeta(next, depth + 1, maxDepth, alpha, beta, true, ctx);
      if (ctx.aborted) return 0;
      if (val < best) {
        best = val;
        bestActionKey = actionKey(action);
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
    ctx.tt.set(key, { depth: remaining, flag, value: storedVal, bestActionKey });
  }
  return best;
}

function getSearchMaxDepth(state: XOBoardState): number {
  if (state.variant === 'classic3') return 9;
  const openCount = state.board.filter((c) => c === null).length;
  if (state.variant === 'infinity3') {
    return openCount <= 4 ? 5 : 6;
  }
  if (openCount <= 8) return 9;
  if (openCount <= 12) return 7;
  return 6;
}

function searchBestActionsWithIterativeDeepening(
  state: XOBoardState,
  aiMark: XOMark,
  targetDepth: number,
  budgetMs = 45
): { action: XOAction; score: number }[] {
  const threats = analyzeBoardThreats(state, aiMark);
  let candidates = orderedActions(state, undefined, threats, aiMark);
  const tt = new Map<string, TTEntry>();
  const isExactClassic3 = state.variant === 'classic3' && targetDepth >= 9;
  const deadlineMs = isExactClassic3 ? Number.POSITIVE_INFINITY : Date.now() + budgetMs;

  let completedScores: { action: XOAction; score: number }[] = candidates.map((a) => ({
    action: a,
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

    const currentScores: { action: XOAction; score: number }[] = [];
    for (const action of candidates) {
      const next = applyXOAction(state, action);
      const val = alphabeta(next, 1, d, -Infinity, Infinity, false, ctx);
      if (ctx.aborted) break;
      currentScores.push({ action, score: val });
    }

    if (ctx.aborted) {
      break;
    }

    currentScores.sort((a, b) => b.score - a.score);
    completedScores = currentScores;
    candidates = currentScores.map((s) => s.action);

    // Stop early if a forced mate is already found
    if (completedScores[0] && completedScores[0].score >= 9800) {
      break;
    }
    if (Date.now() >= deadlineMs) break;
  }

  return completedScores;
}

export function chooseAIMoveAction(
  state: XOBoardState,
  difficulty: XODifficulty,
  rng: () => number = Math.random
): XOAction | null {
  const legal = getLegalActions(state);
  if (legal.length === 0) return null;

  const aiMark = state.turn;
  const humanMark: XOMark = aiMark === 'X' ? 'O' : 'X';

  // Dynamic opening variety among strong openings
  if (state.moveHistory.length === 0) {
    if (difficulty === 'expert') {
      const optimalOpenings =
        state.size === 3 ? [4, 0, 2, 6, 8] : [5, 6, 9, 10, 0, 3, 12, 15];
      return { index: optimalOpenings[Math.floor(rng() * optimalOpenings.length)] };
    }
    const casualOpenings = state.size === 3 ? [4, 0, 2, 6, 8, 1, 3] : [5, 6, 9, 10, 0, 3];
    return { index: casualOpenings[Math.floor(rng() * casualOpenings.length)] };
  }

  if (difficulty === 'easy') {
    const winActions = findImmediateWinningActions(state, aiMark);
    if (winActions.length > 0 && rng() < 0.6) {
      return winActions[Math.floor(rng() * winActions.length)];
    }
    const blockTargets = new Set(findImmediateWinningActions(state, humanMark).map((a) => a.index));
    const safeBlockActions = legal.filter(
      (a) => blockTargets.has(a.index) && findImmediateWinningActions(applyXOAction(state, a), humanMark).length === 0
    );
    if (safeBlockActions.length > 0 && rng() < 0.45) {
      return safeBlockActions[Math.floor(rng() * safeBlockActions.length)];
    }
    if (rng() < 0.72) {
      const preferred = orderedActions(state);
      const topSlice = preferred.slice(0, Math.min(preferred.length, state.size === 3 ? 4 : 6));
      return topSlice[Math.floor(rng() * topSlice.length)];
    }
    return legal[Math.floor(rng() * legal.length)];
  }

  if (difficulty === 'medium') {
    const winActions = findImmediateWinningActions(state, aiMark);
    if (winActions.length > 0) {
      return winActions[Math.floor(rng() * winActions.length)];
    }

    const blockTargets = new Set(findImmediateWinningActions(state, humanMark).map((a) => a.index));
    if (blockTargets.size > 0 && rng() < 0.94) {
      const safeBlocks = legal.filter(
        (a) =>
          blockTargets.has(a.index) &&
          findImmediateWinningActions(applyXOAction(state, a), humanMark).length === 0
      );
      if (safeBlocks.length > 0) {
        return safeBlocks[Math.floor(rng() * safeBlocks.length)];
      }
    }

    const forkAction = findForkCreatingActions(state, aiMark)[0];
    if (forkAction !== undefined && rng() < 0.8) return forkAction;

    const ranked = searchBestActionsWithIterativeDeepening(
      state,
      aiMark,
      state.variant === 'classic3' ? 4 : 3,
      20
    );
    const bestVal = ranked[0]?.score ?? 0;
    const safePool = ranked.filter((item) => item.score >= bestVal - 40 && item.score > -9000);
    const pool = safePool.length > 0 ? safePool.slice(0, 3) : ranked.slice(0, 2);
    return pool[Math.floor(rng() * pool.length)]?.action ?? legal[0];
  }

  // Expert: immediate win check then iterative-deepening alpha-beta minimax
  const immediateWins = findImmediateWinningActions(state, aiMark);
  if (immediateWins.length > 0) return immediateWins[0];

  const maxDepth = getSearchMaxDepth(state);
  const budgetMs = state.variant === 'infinity3' ? 55 : 45;
  const ranked = searchBestActionsWithIterativeDeepening(state, aiMark, maxDepth, budgetMs);
  if (ranked.length === 0) return legal[0];

  const bestScore = ranked[0].score;
  // Exact-tie optimal moves; in deep non-forced classic4 positions also mix near-equivalent top moves
  const nearTolerance =
    state.variant === 'classic4' && Math.abs(bestScore) < 5000 ? 6 : 0;
  const bestActions = ranked
    .filter((item) => item.score >= bestScore - nearTolerance)
    .map((item) => item.action);

  if (bestActions.length === 0) return legal[0];
  return bestActions[Math.floor(rng() * bestActions.length)];
}

export function chooseAIMove(
  state: XOBoardState,
  difficulty: XODifficulty,
  rng: () => number = Math.random
): number | null {
  return chooseAIMoveAction(state, difficulty, rng)?.index ?? null;
}

export function getBestHintAction(state: XOBoardState): XOAction | null {
  return chooseAIMoveAction(state, 'expert', () => 0);
}

export function getBestHintMove(state: XOBoardState): number | null {
  return getBestHintAction(state)?.index ?? null;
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
