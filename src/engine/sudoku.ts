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

function popCountBits(m: number): number {
  let n = m;
  let count = 0;
  while (n) {
    n &= n - 1;
    count++;
  }
  return count;
}

export interface SudokuLogicalAnalysis {
  solvedLogically: boolean;
  /** 1 = naked singles, 2 = hidden singles, 3 = locked candidates, 4 = naked pairs, 5 = requires branching */
  maxTechniqueTier: 1 | 2 | 3 | 4 | 5;
  nakedSingles: number;
  hiddenSingles: number;
  lockedCandidates: number;
  pairs: number;
  remainingEmpty: number;
}

/**
 * Deterministic human-technique deductive solver (naked singles, hidden singles,
 * locked candidates pointing/claiming, and naked pairs) used to calibrate puzzle depth.
 */
export function solveSudokuLogically(
  board: readonly number[],
  size: number,
  boxRows: number,
  boxCols: number
): SudokuLogicalAnalysis {
  const total = size * size;
  const boxesPerRow = size / boxCols;
  const fullMask = ((1 << (size + 1)) - 1) ^ 1;
  const cells = board.slice();
  const cands = new Array<number>(total).fill(0);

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
    rowMask[r] |= bit;
    colMask[c] |= bit;
    boxMask[b] |= bit;
  }

  for (let idx = 0; idx < total; idx++) {
    if (cells[idx] !== 0) continue;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
    cands[idx] = fullMask & ~(rowMask[r] | colMask[c] | boxMask[b]);
  }

  // Precompute unit index lists: rows, cols, boxes
  const rowUnits: number[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => r * size + c)
  );
  const colUnits: number[][] = Array.from({ length: size }, (_, c) =>
    Array.from({ length: size }, (__, r) => r * size + c)
  );
  const boxUnits: number[][] = Array.from({ length: size }, (_, b) => {
    const br = Math.floor(b / boxesPerRow) * boxRows;
    const bc = (b % boxesPerRow) * boxCols;
    const list: number[] = [];
    for (let dr = 0; dr < boxRows; dr++) {
      for (let dc = 0; dc < boxCols; dc++) {
        list.push((br + dr) * size + (bc + dc));
      }
    }
    return list;
  });
  const allUnits = [...rowUnits, ...colUnits, ...boxUnits];

  const placeValue = (idx: number, v: number) => {
    cells[idx] = v;
    cands[idx] = 0;
    const bit = 1 << v;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
    for (const peer of rowUnits[r]) cands[peer] &= ~bit;
    for (const peer of colUnits[c]) cands[peer] &= ~bit;
    for (const peer of boxUnits[b]) cands[peer] &= ~bit;
  };

  let maxTier: 1 | 2 | 3 | 4 | 5 = 1;
  let nakedSingles = 0;
  let hiddenSingles = 0;
  let lockedCandidates = 0;
  let pairs = 0;

  while (true) {
    let progressed = false;

    // 1. Naked Singles
    for (let idx = 0; idx < total; idx++) {
      if (cells[idx] !== 0) continue;
      const mask = cands[idx];
      if (mask === 0) {
        return {
          solvedLogically: false,
          maxTechniqueTier: 5,
          nakedSingles,
          hiddenSingles,
          lockedCandidates,
          pairs,
          remainingEmpty: cells.filter((v) => v === 0).length,
        };
      }
      if ((mask & (mask - 1)) === 0) {
        const val = Math.round(Math.log2(mask));
        placeValue(idx, val);
        nakedSingles++;
        progressed = true;
      }
    }
    if (progressed) continue;

    // 2. Hidden Singles across rows, cols, boxes
    for (const unit of allUnits) {
      let placedMask = 0;
      for (const idx of unit) {
        if (cells[idx] > 0) placedMask |= 1 << cells[idx];
      }
      for (let v = 1; v <= size; v++) {
        const bit = 1 << v;
        if (placedMask & bit) continue;
        let matchIdx = -1;
        let matchCount = 0;
        for (const idx of unit) {
          if (cells[idx] === 0 && (cands[idx] & bit) !== 0) {
            matchIdx = idx;
            matchCount++;
            if (matchCount > 1) break;
          }
        }
        if (matchCount === 1 && matchIdx !== -1) {
          placeValue(matchIdx, v);
          hiddenSingles++;
          if (maxTier < 2) maxTier = 2;
          progressed = true;
          break;
        }
      }
      if (progressed) break;
    }
    if (progressed) continue;

    // 3. Locked Candidates (Pointing & Claiming) — impactful on 6x6 and 9x9
    if (size >= 6) {
      // Pointing: candidates inside a box aligned to 1 row or 1 col
      for (let b = 0; b < size && !progressed; b++) {
        const bCells = boxUnits[b];
        for (let v = 1; v <= size && !progressed; v++) {
          const bit = 1 << v;
          let singleRow = -1;
          let singleCol = -1;
          let count = 0;
          for (const idx of bCells) {
            if (cells[idx] !== 0 || (cands[idx] & bit) === 0) continue;
            const r = Math.floor(idx / size);
            const c = idx % size;
            if (count === 0) {
              singleRow = r;
              singleCol = c;
            } else {
              if (r !== singleRow) singleRow = -2;
              if (c !== singleCol) singleCol = -2;
            }
            count++;
          }
          if (count >= 2 && singleRow >= 0) {
            for (const idx of rowUnits[singleRow]) {
              const r = Math.floor(idx / size);
              const c = idx % size;
              const cb = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
              if (cb !== b && cells[idx] === 0 && (cands[idx] & bit) !== 0) {
                cands[idx] &= ~bit;
                progressed = true;
              }
            }
          }
          if (count >= 2 && singleCol >= 0) {
            for (const idx of colUnits[singleCol]) {
              const r = Math.floor(idx / size);
              const c = idx % size;
              const cb = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
              if (cb !== b && cells[idx] === 0 && (cands[idx] & bit) !== 0) {
                cands[idx] &= ~bit;
                progressed = true;
              }
            }
          }
          if (progressed) {
            lockedCandidates++;
            if (maxTier < 3) maxTier = 3;
          }
        }
      }

      // Claiming: candidates in a row/col confined to 1 box
      for (let lineIdx = 0; lineIdx < size && !progressed; lineIdx++) {
        for (const unit of [rowUnits[lineIdx], colUnits[lineIdx]]) {
          if (progressed) break;
          for (let v = 1; v <= size && !progressed; v++) {
            const bit = 1 << v;
            let singleBox = -1;
            let count = 0;
            for (const idx of unit) {
              if (cells[idx] !== 0 || (cands[idx] & bit) === 0) continue;
              const r = Math.floor(idx / size);
              const c = idx % size;
              const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
              if (count === 0) singleBox = b;
              else if (b !== singleBox) singleBox = -2;
              count++;
            }
            if (count >= 2 && singleBox >= 0) {
              const unitSet = new Set(unit);
              for (const idx of boxUnits[singleBox]) {
                if (!unitSet.has(idx) && cells[idx] === 0 && (cands[idx] & bit) !== 0) {
                  cands[idx] &= ~bit;
                  progressed = true;
                }
              }
              if (progressed) {
                lockedCandidates++;
                if (maxTier < 3) maxTier = 3;
              }
            }
          }
        }
      }
    }
    if (progressed) continue;

    // 4. Naked Pairs across all units
    for (const unit of allUnits) {
      const pairBuckets = new Map<number, number[]>();
      for (const idx of unit) {
        if (cells[idx] === 0 && popCountBits(cands[idx]) === 2) {
          const list = pairBuckets.get(cands[idx]) ?? [];
          list.push(idx);
          pairBuckets.set(cands[idx], list);
        }
      }
      for (const [mask, idxs] of pairBuckets) {
        if (idxs.length !== 2) continue;
        for (const idx of unit) {
          if (cells[idx] === 0 && idx !== idxs[0] && idx !== idxs[1]) {
            const nextMask = cands[idx] & ~mask;
            if (nextMask !== cands[idx]) {
              cands[idx] = nextMask;
              progressed = true;
            }
          }
        }
        if (progressed) {
          pairs++;
          if (maxTier < 4) maxTier = 4;
          break;
        }
      }
      if (progressed) break;
    }
    if (!progressed) break;
  }

  let remainingEmpty = 0;
  for (let idx = 0; idx < total; idx++) {
    if (cells[idx] === 0) remainingEmpty++;
  }

  return {
    solvedLogically: remainingEmpty === 0,
    maxTechniqueTier: remainingEmpty === 0 ? maxTier : 5,
    nakedSingles,
    hiddenSingles,
    lockedCandidates,
    pairs,
    remainingEmpty,
  };
}

function buildCarveOrder(
  size: number,
  boxRows: number,
  boxCols: number,
  strategy: number,
  rng: SeededRng
): number[] {
  const total = size * size;
  const all = Array.from({ length: total }, (_, i) => i);

  if (strategy === 0) {
    return rng.shuffle(all);
  }

  if (strategy === 1) {
    // Center-weighted or edge-weighted randomized order with gentle jitter so outer lines are not starved
    const center = (size - 1) / 2;
    const preferEdge = rng.next() > 0.5;
    const scored = all.map((idx) => {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const dist = Math.abs(r - center) + Math.abs(c - center);
      const jitter = (rng.next() - 0.5) * 1.6;
      return { idx, key: (preferEdge ? -dist : dist) + jitter };
    });
    scored.sort((a, b) => a.key - b.key);
    return scored.map((item) => item.idx);
  }

  if (strategy === 2) {
    // Interleave shuffled row buckets for balanced band distribution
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

  if (strategy === 3) {
    // 180-degree rotational symmetry pairs for clean classic layout aesthetics
    const half = Math.ceil(total / 2);
    const seeds = rng.shuffle(Array.from({ length: half }, (_, i) => i));
    const result: number[] = [];
    const pushed = new Set<number>();
    for (const idx of seeds) {
      const opp = total - 1 - idx;
      if (!pushed.has(idx)) {
        result.push(idx);
        pushed.add(idx);
      }
      if (!pushed.has(opp)) {
        result.push(opp);
        pushed.add(opp);
      }
    }
    return result;
  }

  if (strategy === 4) {
    // Mirror symmetry pairs (horizontal or vertical reflection)
    const horiz = rng.next() > 0.5;
    const pairs = rng.shuffle(all);
    const result: number[] = [];
    const pushed = new Set<number>();
    for (const idx of pairs) {
      if (pushed.has(idx)) continue;
      const r = Math.floor(idx / size);
      const c = idx % size;
      const mirrorIdx = horiz ? r * size + (size - 1 - c) : (size - 1 - r) * size + c;
      result.push(idx);
      pushed.add(idx);
      if (!pushed.has(mirrorIdx)) {
        result.push(mirrorIdx);
        pushed.add(mirrorIdx);
      }
    }
    return result;
  }

  // Strategy 5: Box-balanced round-robin carving so no subgrid empties early
  const boxesPerRow = size / boxCols;
  const boxBuckets: number[][] = Array.from({ length: size }, (_, b) => {
    const br = Math.floor(b / boxesPerRow) * boxRows;
    const bc = (b % boxesPerRow) * boxCols;
    const list: number[] = [];
    for (let dr = 0; dr < boxRows; dr++) {
      for (let dc = 0; dc < boxCols; dc++) {
        list.push((br + dr) * size + (bc + dc));
      }
    }
    return rng.shuffle(list);
  });
  const boxOrder = rng.shuffle(Array.from({ length: size }, (_, b) => b));
  const result: number[] = [];
  for (let step = 0; step < size; step++) {
    for (const b of boxOrder) {
      result.push(boxBuckets[b][step]);
    }
  }
  return result;
}

function scoreSudokuCandidate(params: {
  difficulty: DifficultyLevel;
  board: readonly number[];
  size: 4 | 6 | 9;
  boxRows: number;
  boxCols: number;
  analysis: SudokuLogicalAnalysis;
}): number {
  const { difficulty, board, size, boxRows, boxCols, analysis } = params;
  const boxesPerRow = size / boxCols;
  const boxGivens = new Array<number>(size).fill(0);
  const rowGivens = new Array<number>(size).fill(0);
  const colGivens = new Array<number>(size).fill(0);

  for (let idx = 0; idx < board.length; idx++) {
    if (board[idx] <= 0) continue;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
    boxGivens[b]++;
    rowGivens[r]++;
    colGivens[c]++;
  }

  const minBox = Math.min(...boxGivens);
  const maxBox = Math.max(...boxGivens);
  const minRow = Math.min(...rowGivens);
  const maxRow = Math.max(...rowGivens);
  const minCol = Math.min(...colGivens);
  const maxCol = Math.max(...colGivens);

  // Structural box & line balance penalty so no box/line is completely starved, pre-solved, or bloated
  let balanceScore = 20;
  if (minBox === 0) balanceScore -= 18;
  else if (size === 9 && minBox === 1) balanceScore -= 3;
  if (minRow === 0 || minCol === 0) balanceScore -= 12;
  if (maxRow === size || maxCol === size || maxBox === size) balanceScore -= 80;
  balanceScore -= Math.max(0, maxBox - minBox - 3) * 3;

  const emptyCount = board.filter((v) => v <= 0).length;
  const hiddenRatio = emptyCount > 0 ? analysis.hiddenSingles / emptyCount : 0;

  if (difficulty === 'beginner') {
    return (
      balanceScore +
      (analysis.solvedLogically ? 40 : -30) +
      Math.min(12, analysis.hiddenSingles * 4)
    );
  }

  if (difficulty === 'easy') {
    return (
      balanceScore +
      (analysis.solvedLogically ? 40 : -35) +
      Math.min(18, analysis.hiddenSingles * 5) +
      analysis.lockedCandidates * 4
    );
  }

  if (difficulty === 'medium') {
    const notTooTrivial = hiddenRatio >= 0.14 ? 18 : 0;
    return (
      balanceScore +
      (analysis.solvedLogically ? 38 : -25) +
      notTooTrivial +
      Math.min(20, analysis.hiddenSingles * 2.5) +
      analysis.lockedCandidates * 8 +
      analysis.pairs * 5
    );
  }

  if (difficulty === 'hard') {
    const advancedTechniques = analysis.lockedCandidates + analysis.pairs;
    return (
      balanceScore +
      (analysis.solvedLogically ? 25 : 4) +
      Math.min(28, advancedTechniques * 14) +
      Math.min(16, analysis.hiddenSingles * 1.5) +
      (analysis.maxTechniqueTier >= 3 ? 20 : 0) -
      (analysis.maxTechniqueTier <= 1 ? 24 : 0)
    );
  }

  // expert
  const advancedTechniques = analysis.lockedCandidates * 10 + analysis.pairs * 18;
  return (
    balanceScore +
    advancedTechniques +
    (analysis.maxTechniqueTier >= 4 ? 28 : analysis.maxTechniqueTier === 3 ? 16 : -20) +
    (!analysis.solvedLogically ? 14 : 6) +
    Math.min(14, analysis.hiddenSingles * 1.2)
  );
}

/**
 * Ensures no row, column, or box starts completely pre-solved (all `size` cells given)
 * while maintaining unique solvability and staying within [minGivens, total].
 */
function ensureNoFullUnits(params: {
  board: number[];
  solution: readonly number[];
  size: number;
  boxRows: number;
  boxCols: number;
  minGivens: number;
  rng: SeededRng;
}): void {
  const { board, solution, size, boxRows, boxCols, minGivens, rng } = params;
  const boxesPerRow = size / boxCols;
  const rowGivens = new Array<number>(size).fill(0);
  const colGivens = new Array<number>(size).fill(0);
  const boxGivens = new Array<number>(size).fill(0);
  let currentGivens = 0;

  for (let idx = 0; idx < board.length; idx++) {
    if (board[idx] <= 0) continue;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
    rowGivens[r]++;
    colGivens[c]++;
    boxGivens[b]++;
    currentGivens++;
  }

  for (let pass = 0; pass < size * 3; pass++) {
    const fullRow = rowGivens.findIndex((cnt) => cnt >= size);
    const fullCol = colGivens.findIndex((cnt) => cnt >= size);
    const fullBox = boxGivens.findIndex((cnt) => cnt >= size);
    if (fullRow === -1 && fullCol === -1 && fullBox === -1) break;

    const candidateIndices: number[] = [];
    for (let idx = 0; idx < board.length; idx++) {
      if (board[idx] <= 0) continue;
      const r = Math.floor(idx / size);
      const c = idx % size;
      const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
      if (
        (fullRow !== -1 && r === fullRow) ||
        (fullCol !== -1 && c === fullCol) ||
        (fullBox !== -1 && b === fullBox)
      ) {
        candidateIndices.push(idx);
      }
    }

    // Prefer cells that break multiple full units at once, then randomized
    const shuffled = rng.shuffle(candidateIndices);
    shuffled.sort((a, bIdx) => {
      const ra = Math.floor(a / size);
      const ca = a % size;
      const ba = Math.floor(ra / boxRows) * boxesPerRow + Math.floor(ca / boxCols);
      const rb = Math.floor(bIdx / size);
      const cb = bIdx % size;
      const bb = Math.floor(rb / boxRows) * boxesPerRow + Math.floor(cb / boxCols);
      const scoreA =
        (rowGivens[ra] >= size ? 1 : 0) +
        (colGivens[ca] >= size ? 1 : 0) +
        (boxGivens[ba] >= size ? 1 : 0);
      const scoreB =
        (rowGivens[rb] >= size ? 1 : 0) +
        (colGivens[cb] >= size ? 1 : 0) +
        (boxGivens[bb] >= size ? 1 : 0);
      return scoreB - scoreA;
    });

    let carved = false;
    for (const idx of shuffled) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
      if (boxGivens[b] <= 1) continue;

      const backup = board[idx];
      board[idx] = 0;
      if (countSudokuSolutions(board, size, boxRows, boxCols, 2) === 1) {
        rowGivens[r]--;
        colGivens[c]--;
        boxGivens[b]--;
        currentGivens--;
        carved = true;
        break;
      }
      board[idx] = backup;
    }

    if (!carved) break;

    // Keep total givens >= minGivens by restoring one cell in a sparse unit without making any unit full
    if (currentGivens < minGivens) {
      const emptyCells: { idx: number; score: number }[] = [];
      for (let idx = 0; idx < board.length; idx++) {
        if (board[idx] !== 0) continue;
        const r = Math.floor(idx / size);
        const c = idx % size;
        const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
        if (rowGivens[r] + 1 >= size || colGivens[c] + 1 >= size || boxGivens[b] + 1 >= size) {
          continue;
        }
        const spareScore = size * 3 - (rowGivens[r] + colGivens[c] + boxGivens[b]);
        emptyCells.push({ idx, score: spareScore });
      }
      if (emptyCells.length > 0) {
        emptyCells.sort((a, b) => b.score - a.score);
        const pick = emptyCells[0].idx;
        const r = Math.floor(pick / size);
        const c = pick % size;
        const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
        board[pick] = solution[pick];
        rowGivens[r]++;
        colGivens[c]++;
        boxGivens[b]++;
        currentGivens++;
      }
    }
  }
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
  const TARGET_CANDIDATES = 5;
  const genStartMs = Date.now();

  interface GeneratedSudokuCandidate {
    attemptSeed: number;
    solution: number[];
    board: number[];
    fingerprint: string;
    structuralSignature: string;
    qualityScore: number;
    recencyRank: number;
  }

  const unseenCandidates: GeneratedSudokuCandidate[] = [];
  let fallbackCandidate: GeneratedSudokuCandidate | null = null;

  // Natural density variance inside [cfg.givenCount, cfg.givenCount + 3] (safe inside test [givenCount .. givenCount + 6])
  const densityVarianceCap = size === 4 ? 1 : size === 6 ? 2 : 3;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (unseenCandidates.length >= 1 && Date.now() - genStartMs > 180) break;

    const attemptSeed = ((baseSeed + Math.imul(attempt + 1, 0x9e3779b9)) >>> 0) || 1;
    const rng = createRng(attemptSeed);
    const solution = generateFullSolution(size, boxRows, boxCols, rng);
    const board = solution.slice();

    const targetGivens = givenCount + (attempt % (densityVarianceCap + 1));
    const strategy = attempt % 6;
    const indices = buildCarveOrder(size, boxRows, boxCols, strategy, rng);

    const rowGivens = new Array<number>(size).fill(size);
    const colGivens = new Array<number>(size).fill(size);
    const boxGivens = new Array<number>(size).fill(size);
    let fullRowsCount = size;
    let fullColsCount = size;
    let fullBoxesCount = size;
    let currentGivens = total;
    const minBoxFloor = 1;

    const recordCarvedCell = (r: number, c: number, b: number) => {
      if (rowGivens[r] === size) fullRowsCount--;
      if (colGivens[c] === size) fullColsCount--;
      if (boxGivens[b] === size) fullBoxesCount--;
      rowGivens[r]--;
      colGivens[c]--;
      boxGivens[b]--;
      currentGivens--;
    };

    // Symmetric pair carving for strategies 3 & 4, balanced single carving otherwise
    const useSymmetricPairs = strategy === 3 || strategy === 4;
    for (let k = 0; k < indices.length; k++) {
      if (currentGivens <= targetGivens) break;
      const idx = indices[k];
      if (board[idx] === 0) continue;

      const r1 = Math.floor(idx / size);
      const c1 = idx % size;
      const b1 = Math.floor(r1 / boxRows) * boxesPerRow + Math.floor(c1 / boxCols);

      const maxFullUnits = Math.max(fullRowsCount, fullColsCount, fullBoxesCount);
      const reserveMode = maxFullUnits > 0 && currentGivens - targetGivens <= maxFullUnits + 1;
      const touchesFullUnit1 =
        rowGivens[r1] === size || colGivens[c1] === size || boxGivens[b1] === size;

      if (reserveMode && !touchesFullUnit1) {
        continue;
      }

      if (!reserveMode && useSymmetricPairs && k + 1 < indices.length && currentGivens - targetGivens >= 2) {
        const opp = indices[k + 1];
        const expectedPair =
          strategy === 3
            ? total - 1 - idx
            : r1 * size + (size - 1 - c1);
        const oppCheck = opp === expectedPair || opp === (size - 1 - r1) * size + c1;
        if (oppCheck && opp !== idx && board[opp] !== 0) {
          const r2 = Math.floor(opp / size);
          const c2 = opp % size;
          const b2 = Math.floor(r2 / boxRows) * boxesPerRow + Math.floor(c2 / boxCols);
          const sameBox = b1 === b2;
          if (boxGivens[b1] - (sameBox ? 2 : 1) >= minBoxFloor && boxGivens[b2] - (sameBox ? 2 : 1) >= minBoxFloor) {
            const bak1 = board[idx];
            const bak2 = board[opp];
            board[idx] = 0;
            board[opp] = 0;
            if (countSudokuSolutions(board, size, boxRows, boxCols, 2) === 1) {
              recordCarvedCell(r1, c1, b1);
              recordCarvedCell(r2, c2, b2);
              k++;
              continue;
            } else {
              board[idx] = bak1;
              board[opp] = bak2;
            }
          }
        }
      }

      if (boxGivens[b1] - 1 < minBoxFloor) continue;
      const backup = board[idx];
      board[idx] = 0;
      if (countSudokuSolutions(board, size, boxRows, boxCols, 2) === 1) {
        recordCarvedCell(r1, c1, b1);
      } else {
        board[idx] = backup;
      }
    }

    // Second pass if reserve/box-floor skipped cells kept currentGivens above target + 3
    if (currentGivens > givenCount + 3) {
      for (const idx of indices) {
        if (currentGivens <= givenCount + 2) break;
        if (board[idx] === 0) continue;
        const r = Math.floor(idx / size);
        const c = idx % size;
        const b = Math.floor(r / boxRows) * boxesPerRow + Math.floor(c / boxCols);
        if (boxGivens[b] - 1 < minBoxFloor) continue;
        const backup = board[idx];
        board[idx] = 0;
        if (countSudokuSolutions(board, size, boxRows, boxCols, 2) === 1) {
          recordCarvedCell(r, c, b);
        } else {
          board[idx] = backup;
        }
      }
    }

    ensureNoFullUnits({
      board,
      solution,
      size,
      boxRows,
      boxCols,
      minGivens: givenCount,
      rng,
    });

    const maskStr = board.map((v) => (v > 0 ? String(v) : '.')).join('');
    const fingerprint = `sudoku:${difficulty}:${size}:${maskStr}`;
    const structuralSignature = computeSudokuPatternSignature(board, size);

    if (seenFingerprints && seenFingerprints.has(fingerprint)) {
      continue;
    }

    const analysis = solveSudokuLogically(board, size, boxRows, boxCols);
    const qualityScore = scoreSudokuCandidate({
      difficulty,
      board,
      size,
      boxRows,
      boxCols,
      analysis,
    });
    const recencyRank = recentPatterns.lastIndexOf(structuralSignature);
    const patternSeen = Boolean(seenPatterns && seenPatterns.has(structuralSignature));

    const candidate: GeneratedSudokuCandidate = {
      attemptSeed,
      solution,
      board,
      fingerprint,
      structuralSignature,
      qualityScore,
      recencyRank,
    };

    if (!patternSeen) {
      unseenCandidates.push(candidate);
      if (unseenCandidates.length >= TARGET_CANDIDATES) {
        break;
      }
    } else if (
      !fallbackCandidate ||
      recencyRank < fallbackCandidate.recencyRank ||
      (recencyRank === fallbackCandidate.recencyRank && qualityScore > fallbackCandidate.qualityScore)
    ) {
      fallbackCandidate = candidate;
    }
  }

  const chosen =
    unseenCandidates.length > 0
      ? unseenCandidates.sort((a, b) => b.qualityScore - a.qualityScore)[0]
      : fallbackCandidate;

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
  ensureNoFullUnits({
    board,
    solution,
    size,
    boxRows,
    boxCols,
    minGivens: givenCount,
    rng,
  });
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
