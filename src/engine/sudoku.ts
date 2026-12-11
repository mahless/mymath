import { createRng, type SeededRng } from './prng';
import type {
  DifficultyLevel,
  SudokuCell,
  SudokuProgressCheck,
  SudokuPuzzle,
} from './types';

export interface SudokuDifficultyConfig {
  size: 4 | 6 | 9;
  boxRows: number;
  boxCols: number;
  givenCount: number;
  hintAllowance: number;
  multiplier: number;
  labelAr: string;
  subtitleAr: string;
}

export const SUDOKU_DIFFICULTY_CONFIGS: Record<DifficultyLevel, SudokuDifficultyConfig> = {
  beginner: {
    size: 4,
    boxRows: 2,
    boxCols: 2,
    givenCount: 7,
    hintAllowance: 3,
    multiplier: 1.0,
    labelAr: 'مبتدئ',
    subtitleAr: 'شبكة 4×4 · 7 أرقام ظاهرة و9 مخفية',
  },
  easy: {
    size: 6,
    boxRows: 2,
    boxCols: 3,
    givenCount: 18,
    hintAllowance: 3,
    multiplier: 1.35,
    labelAr: 'سهل',
    subtitleAr: 'شبكة 6×6 · 18 رقمًا ظاهرًا و18 مخفية',
  },
  medium: {
    size: 9,
    boxRows: 3,
    boxCols: 3,
    givenCount: 40,
    hintAllowance: 2,
    multiplier: 1.75,
    labelAr: 'متوسط',
    subtitleAr: 'شبكة 9×9 · 40 رقمًا ظاهرًا و41 مخفية',
  },
  hard: {
    size: 9,
    boxRows: 3,
    boxCols: 3,
    givenCount: 31,
    hintAllowance: 2,
    multiplier: 2.25,
    labelAr: 'صعب',
    subtitleAr: 'شبكة 9×9 · 31 رقمًا ظاهرًا و50 مخفية',
  },
  expert: {
    size: 9,
    boxRows: 3,
    boxCols: 3,
    givenCount: 25,
    hintAllowance: 1,
    multiplier: 3.0,
    labelAr: 'خبير',
    subtitleAr: 'شبكة 9×9 · 25 رقمًا ظاهرًا و56 مخفية',
  },
};

let sudokuNonce = 0;

function generateFullSolution(
  size: 4 | 6 | 9,
  boxRows: number,
  boxCols: number,
  rng: SeededRng
): number[] {
  const total = size * size;
  const boxesPerRow = size / boxCols;
  const cells = new Array<number>(total).fill(0);
  const rowMask = new Array<number>(size).fill(0);
  const colMask = new Array<number>(size).fill(0);
  const boxMask = new Array<number>(size).fill(0);
  const fullMask = ((1 << (size + 1)) - 1) ^ 1;

  const popCount = (m: number) => {
    let n = m;
    let count = 0;
    while (n) {
      n &= n - 1;
      count++;
    }
    return count;
  };

  const search = (): boolean => {
    let bestIdx = -1;
    let bestAllowed = 0;
    let bestCount = size + 1;

    for (let idx = 0; idx < total; idx++) {
      if (cells[idx] !== 0) continue;
      const r = Math.floor(idx / size);
      const c = idx % size;
      const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
      const allowed = fullMask & ~(rowMask[r] | colMask[c] | boxMask[b]);
      if (allowed === 0) return false;
      const cnt = popCount(allowed);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestIdx = idx;
        bestAllowed = allowed;
        if (cnt === 1) break;
      }
    }

    if (bestIdx === -1) return true;

    const r = Math.floor(bestIdx / size);
    const c = bestIdx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);

    const candidates: number[] = [];
    for (let v = 1; v <= size; v++) {
      if (bestAllowed & (1 << v)) candidates.push(v);
    }
    const ordered = rng.shuffle(candidates);

    for (const v of ordered) {
      const bit = 1 << v;
      cells[bestIdx] = v;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      if (search()) return true;
      cells[bestIdx] = 0;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;
    }
    return false;
  };

  search();
  return cells;
}

/**
 * Computes a canonical dihedral pattern signature (invariant under all 8 rotations & reflections)
 * for the given/hidden cell layout so neither exact nor rotated/mirrored patterns repeat.
 */
export function computeSudokuPatternSignature(board: readonly number[], size: number): string {
  const transforms: ((r: number, c: number) => [number, number])[] = [
    (r, c) => [r, c],
    (r, c) => [c, size - 1 - r],
    (r, c) => [size - 1 - r, size - 1 - c],
    (r, c) => [size - 1 - c, r],
    (r, c) => [r, size - 1 - c],
    (r, c) => [size - 1 - r, c],
    (r, c) => [c, r],
    (r, c) => [size - 1 - c, size - 1 - r],
  ];

  let best = '';
  for (const tf of transforms) {
    let s = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const [sr, sc] = tf(r, c);
        s += board[sr * size + sc] > 0 ? '1' : '0';
      }
    }
    if (best === '' || s < best) {
      best = s;
    }
  }
  return `${size}:${best}`;
}

export function countSudokuSolutions(
  board: readonly number[],
  size: number,
  boxRows: number,
  boxCols: number,
  maxSolutions = 2
): number {
  const total = size * size;
  const cells = board.slice();
  const boxesPerRow = size / boxCols;
  const rowMask = new Array<number>(size).fill(0);
  const colMask = new Array<number>(size).fill(0);
  const boxMask = new Array<number>(size).fill(0);

  for (let idx = 0; idx < total; idx++) {
    const v = cells[idx];
    if (v <= 0) continue;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
    const bit = 1 << v;
    if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
      return 0;
    }
    rowMask[r] |= bit;
    colMask[c] |= bit;
    boxMask[b] |= bit;
  }

  const fullMask = ((1 << (size + 1)) - 1) ^ 1;
  let solutions = 0;

  const popCount = (m: number) => {
    let n = m;
    let count = 0;
    while (n) {
      n &= n - 1;
      count++;
    }
    return count;
  };

  const search = () => {
    if (solutions >= maxSolutions) return;

    let bestIdx = -1;
    let bestAllowed = 0;
    let bestCount = size + 1;

    for (let idx = 0; idx < total; idx++) {
      if (cells[idx] !== 0) continue;
      const r = Math.floor(idx / size);
      const c = idx % size;
      const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
      const used = rowMask[r] | colMask[c] | boxMask[b];
      const allowed = fullMask & ~used;
      if (allowed === 0) return;
      const cnt = popCount(allowed);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestIdx = idx;
        bestAllowed = allowed;
        if (cnt === 1) break;
      }
    }

    if (bestIdx === -1) {
      solutions++;
      return;
    }

    const r = Math.floor(bestIdx / size);
    const c = bestIdx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);

    for (let v = 1; v <= size; v++) {
      const bit = 1 << v;
      if (!(bestAllowed & bit)) continue;
      cells[bestIdx] = v;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      search();
      cells[bestIdx] = 0;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;
      if (solutions >= maxSolutions) return;
    }
  };

  search();
  return solutions;
}

function buildCarveOrder(size: number, strategy: number, rng: SeededRng): number[] {
  const total = size * size;
  const all = Array.from({ length: total }, (_, i) => i);

  if (strategy === 0) {
    return rng.shuffle(all);
  }

  if (strategy === 1) {
    // Center-weighted or edge-weighted randomized order for distinct visual layouts
    const center = (size - 1) / 2;
    const preferEdge = rng.next() > 0.5;
    const groups = rng.shuffle(all);
    groups.sort((a, b) => {
      const ra = Math.floor(a / size);
      const ca = a % size;
      const rb = Math.floor(b / size);
      const cb = b % size;
      const da = Math.abs(ra - center) + Math.abs(ca - center);
      const db = Math.abs(rb - center) + Math.abs(cb - center);
      if (Math.abs(da - db) > 0.75) {
        return preferEdge ? db - da : da - db;
      }
      return 0;
    });
    return groups;
  }

  // Strategy 2: Interleave shuffled row buckets for balanced band distribution
  const rowOrder = rng.shuffle(Array.from({ length: size }, (_, r) => r));
  const buckets = rowOrder.map((r) =>
    rng.shuffle(Array.from({ length: size }, (_, c) => r * size + c))
  );
  const result: number[] = [];
  for (let c = 0; c < size; c++) {
    for (const bucket of buckets) {
      result.push(bucket[c]);
    }
  }
  return result;
}

export function generateSudokuPuzzle(params: {
  difficulty: DifficultyLevel;
  seed?: number;
  seenFingerprints?: ReadonlySet<string>;
  seenPatterns?: ReadonlySet<string>;
  recentPatterns?: readonly string[];
}): SudokuPuzzle {
  const { difficulty, seed, seenFingerprints, seenPatterns, recentPatterns = [] } = params;
  const cfg = SUDOKU_DIFFICULTY_CONFIGS[difficulty];
  const baseSeed =
    seed !== undefined
      ? (seed >>> 0) || 1
      : ((Math.floor(Math.random() * 0xffffffff) ^
          Date.now() ^
          Math.imul(++sudokuNonce, 0x9e3779b9)) >>>
          0) || 1;
  const { size, boxRows, boxCols, givenCount } = cfg;
  const total = size * size;
  const boxesPerRow = size / boxCols;
  const maxAttempts = 64;

  let fallbackCandidate: {
    attemptSeed: number;
    solution: number[];
    board: number[];
    fingerprint: string;
    structuralSignature: string;
    recencyRank: number;
  } | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const attemptSeed = ((baseSeed + Math.imul(attempt + 1, 0x9e3779b9)) >>> 0) || 1;
    const rng = createRng(attemptSeed);
    const solution = generateFullSolution(size, boxRows, boxCols, rng);
    const board = solution.slice();

    const indices = buildCarveOrder(size, attempt % 3, rng);
    let currentGivens = total;

    for (const idx of indices) {
      if (currentGivens <= givenCount) break;
      const backup = board[idx];
      board[idx] = 0;
      if (countSudokuSolutions(board, size, boxRows, boxCols, 2) === 1) {
        currentGivens--;
      } else {
        board[idx] = backup;
      }
    }

    const maskStr = board.map((v) => (v > 0 ? String(v) : '.')).join('');
    const fingerprint = `sudoku:${difficulty}:${size}:${maskStr}`;
    const structuralSignature = computeSudokuPatternSignature(board, size);

    const fpSeen = Boolean(seenFingerprints && seenFingerprints.has(fingerprint));
    const patternSeen = Boolean(seenPatterns && seenPatterns.has(structuralSignature));

    if (fpSeen) {
      continue;
    }

    if (!patternSeen) {
      const cells: SudokuCell[] = [];
      for (let idx = 0; idx < total; idx++) {
        const row = Math.floor(idx / size);
        const col = idx % size;
        const box = Math.floor(row / boxRows) * boxesPerRow + Math.floor(col / boxCols);
        cells.push({
          index: idx,
          row,
          col,
          box,
          solution: solution[idx],
          given: board[idx] > 0,
        });
      }

      return {
        id: `sudoku_${difficulty}_${attemptSeed.toString(36)}`,
        seed: attemptSeed,
        difficulty,
        size,
        boxRows,
        boxCols,
        cells,
        fingerprint,
        structuralSignature,
      };
    }

    // Track least-recently-seen fallback only if pattern was seen but exact puzzle is unseen
    const recencyRank = recentPatterns.lastIndexOf(structuralSignature);
    if (!fallbackCandidate || recencyRank < fallbackCandidate.recencyRank) {
      fallbackCandidate = {
        attemptSeed,
        solution,
        board,
        fingerprint,
        structuralSignature,
        recencyRank,
      };
    }
  }

  // If all 64 attempts matched seenPatterns (e.g. after thousands of 4x4 puzzles), use least-recent unseen puzzle
  const chosen = fallbackCandidate;
  if (chosen) {
    const cells: SudokuCell[] = [];
    for (let idx = 0; idx < total; idx++) {
      const row = Math.floor(idx / size);
      const col = idx % size;
      const box = Math.floor(row / boxRows) * boxesPerRow + Math.floor(col / boxCols);
      cells.push({
        index: idx,
        row,
        col,
        box,
        solution: chosen.solution[idx],
        given: chosen.board[idx] > 0,
      });
    }

    return {
      id: `sudoku_${difficulty}_${chosen.attemptSeed.toString(36)}`,
      seed: chosen.attemptSeed,
      difficulty,
      size,
      boxRows,
      boxCols,
      cells,
      fingerprint: chosen.fingerprint,
      structuralSignature: chosen.structuralSignature,
    };
  }

  // Absolute fallback with fresh entropy
  const rng = createRng((baseSeed ^ 0xa5a5a5a5) >>> 0 || 1);
  const solution = generateFullSolution(size, boxRows, boxCols, rng);
  const board = solution.slice();
  let currentGivens = total;
  for (const idx of rng.shuffle(Array.from({ length: total }, (_, i) => i))) {
    if (currentGivens <= givenCount) break;
    const backup = board[idx];
    board[idx] = 0;
    if (countSudokuSolutions(board, size, boxRows, boxCols, 2) === 1) {
      currentGivens--;
    } else {
      board[idx] = backup;
    }
  }
  const maskStr = board.map((v) => (v > 0 ? String(v) : '.')).join('');
  const cells: SudokuCell[] = [];
  for (let idx = 0; idx < total; idx++) {
    const row = Math.floor(idx / size);
    const col = idx % size;
    const box = Math.floor(row / boxRows) * boxesPerRow + Math.floor(col / boxCols);
    cells.push({
      index: idx,
      row,
      col,
      box,
      solution: solution[idx],
      given: board[idx] > 0,
    });
  }
  return {
    id: `sudoku_${difficulty}_${baseSeed.toString(36)}`,
    seed: baseSeed,
    difficulty,
    size,
    boxRows,
    boxCols,
    cells,
    fingerprint: `sudoku:${difficulty}:${size}:${maskStr}`,
    structuralSignature: computeSudokuPatternSignature(board, size),
  };
}

export function evaluateSudokuProgress(
  puzzle: SudokuPuzzle,
  inputs: Record<number, number>
): SudokuProgressCheck {
  const { size, boxRows, boxCols, cells } = puzzle;
  const boxesPerRow = size / boxCols;
  const values: (number | null)[] = cells.map((cell) => {
    if (cell.given) return cell.solution;
    const val = inputs[cell.index];
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > size) return null;
    return val;
  });

  let filledCount = 0;
  const incorrectSet = new Set<number>();

  for (let i = 0; i < cells.length; i++) {
    const val = values[i];
    if (val !== null) {
      filledCount++;
      if (!cells[i].given && val !== cells[i].solution) {
        incorrectSet.add(i);
      }
    }
  }

  const completedRows = new Set<number>();
  for (let r = 0; r < size; r++) {
    const seen = new Set<number>();
    let rowValid = true;
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const val = values[idx];
      if (val === null || seen.has(val) || val !== cells[idx].solution) {
        rowValid = false;
        break;
      }
      seen.add(val);
    }
    if (rowValid && seen.size === size) {
      completedRows.add(r);
    }
  }

  const completedCols = new Set<number>();
  for (let c = 0; c < size; c++) {
    const seen = new Set<number>();
    let colValid = true;
    for (let r = 0; r < size; r++) {
      const idx = r * size + c;
      const val = values[idx];
      if (val === null || seen.has(val) || val !== cells[idx].solution) {
        colValid = false;
        break;
      }
      seen.add(val);
    }
    if (colValid && seen.size === size) {
      completedCols.add(c);
    }
  }

  const completedBoxes = new Set<number>();
  for (let b = 0; b < size; b++) {
    const brStart = Math.floor(b / boxesPerRow) * boxRows;
    const bcStart = (b % boxesPerRow) * boxCols;
    const seen = new Set<number>();
    let boxValid = true;
    for (let dr = 0; dr < boxRows; dr++) {
      for (let dc = 0; dc < boxCols; dc++) {
        const idx = (brStart + dr) * size + (bcStart + dc);
        const val = values[idx];
        if (val === null || seen.has(val) || val !== cells[idx].solution) {
          boxValid = false;
          break;
        }
        seen.add(val);
      }
      if (!boxValid) break;
    }
    if (boxValid && seen.size === size) {
      completedBoxes.add(b);
    }
  }

  const allFilled = filledCount === cells.length;
  const allValid = allFilled && incorrectSet.size === 0 && completedRows.size === size && completedCols.size === size;

  return {
    allFilled,
    allValid,
    filledCount,
    totalCells: cells.length,
    completedRows,
    completedCols,
    completedBoxes,
    incorrectCellIndices: Array.from(incorrectSet),
  };
}

export function calculateSudokuScore(params: {
  puzzle: SudokuPuzzle;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
}): { score: number; accuracy: number } {
  const { puzzle, elapsedSeconds, mistakes, hintsUsed } = params;
  const hiddenCount = puzzle.cells.filter((c) => !c.given).length;
  const cfg = SUDOKU_DIFFICULTY_CONFIGS[puzzle.difficulty];

  const basePoints = hiddenCount * 45 * cfg.multiplier;
  const targetSeconds = Math.max(40, hiddenCount * 6 * cfg.multiplier);
  const timeRatio = Math.max(0, 1 - elapsedSeconds / (targetSeconds * 2.2));
  const timeBonus = Math.round(250 * cfg.multiplier * timeRatio);

  const mistakePenalty = mistakes * 50;
  const hintPenalty = hintsUsed * 65;

  const score = Math.max(50, Math.round(basePoints + timeBonus - mistakePenalty - hintPenalty));
  const totalActions = Math.max(1, hiddenCount + mistakes + hintsUsed);
  const accuracy = Math.max(10, Math.min(100, Math.round((hiddenCount / totalActions) * 100)));

  return { score, accuracy };
}
