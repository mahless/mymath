import { computePuzzleSignatures } from './fingerprint';
import { createRng, hashStringToSeed, type SeededRng } from './prng';
import { countSolutions, evalEquation, solveMissingElement } from './solver';
import { getTemplatesForDifficulty } from './templates';
import type {
  DifficultyLevel,
  EquationSpec,
  GenerationResult,
  OperationType,
  Puzzle,
  PuzzleCell,
  TopologyTemplate,
} from './types';

export interface DifficultyConfig {
  minOperand: number;
  maxOperand: number;
  maxResult: number;
  minFactor: number;
  maxFactor: number;
  maxProduct: number;
  minComputedVal: number;
  targetHiddenRatio: number;
  requirePropagationOnly: boolean;
  preferCoupledDeduction: boolean;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  beginner: {
    minOperand: 1,
    maxOperand: 12,
    maxResult: 24,
    minFactor: 2,
    maxFactor: 6,
    maxProduct: 42,
    minComputedVal: 1,
    targetHiddenRatio: 0.43,
    requirePropagationOnly: true,
    preferCoupledDeduction: false,
  },
  easy: {
    minOperand: 2,
    maxOperand: 18,
    maxResult: 36,
    minFactor: 2,
    maxFactor: 9,
    maxProduct: 90,
    minComputedVal: 2,
    targetHiddenRatio: 0.49,
    requirePropagationOnly: true,
    preferCoupledDeduction: false,
  },
  medium: {
    minOperand: 3,
    maxOperand: 36,
    maxResult: 72,
    minFactor: 2,
    maxFactor: 12,
    maxProduct: 160,
    minComputedVal: 2,
    targetHiddenRatio: 0.56,
    requirePropagationOnly: false,
    preferCoupledDeduction: true,
  },
  hard: {
    minOperand: 5,
    maxOperand: 65,
    maxResult: 135,
    minFactor: 2,
    maxFactor: 15,
    maxProduct: 260,
    minComputedVal: 3,
    targetHiddenRatio: 0.63,
    requirePropagationOnly: false,
    preferCoupledDeduction: true,
  },
  expert: {
    minOperand: 7,
    maxOperand: 99,
    maxResult: 240,
    minFactor: 2,
    maxFactor: 18,
    maxProduct: 360,
    minComputedVal: 4,
    targetHiddenRatio: 0.68,
    requirePropagationOnly: false,
    preferCoupledDeduction: true,
  },
};

function getDivisorsInRange(n: number, lo: number, hi: number): number[] {
  const divs: number[] = [];
  const limit = Math.floor(Math.sqrt(n));
  const large: number[] = [];
  for (let d = 1; d <= limit; d++) {
    if (n % d === 0) {
      if (d >= lo && d <= hi) divs.push(d);
      const other = n / d;
      if (other !== d && other >= lo && other <= hi) large.push(other);
    }
  }
  for (let i = large.length - 1; i >= 0; i--) {
    divs.push(large[i]);
  }
  return divs;
}

function hasFactorPairInBounds(
  product: number,
  loA: number,
  hiA: number,
  loB: number,
  hiB: number
): boolean {
  const limit = Math.floor(Math.sqrt(product));
  for (let d = 2; d <= limit; d++) {
    if (product % d === 0) {
      const q = product / d;
      if ((d >= loA && d <= hiA && q >= loB && q <= hiB) || (q >= loA && q <= hiA && d >= loB && d <= hiB)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Scores a complete numeric grid assignment for variety, non-triviality, and absence of
 * duplicate or repetitive equations.
 */
function scoreSolutionQuality(
  solutions: number[],
  template: TopologyTemplate,
  op: OperationType,
  difficulty: DifficultyLevel
): number {
  const n = solutions.length;
  const freq = new Map<number, number>();
  for (const v of solutions) {
    freq.set(v, (freq.get(v) ?? 0) + 1);
  }
  const uniqueRatio = freq.size / Math.max(1, n);

  const seenEqSigs = new Set<string>();
  let duplicateEqPenalty = 0;
  let equalOperandsPenalty = 0;
  let trivialSmallPenalty = 0;
  let roundTensPenalty = 0;

  for (const eq of template.equations) {
    const a = solutions[eq.cellIndices[0]];
    const b = solutions[eq.cellIndices[1]];
    const c = solutions[eq.cellIndices[2]];

    const sig =
      op === 'add' || op === 'mul'
        ? `${Math.min(a, b)}:${Math.max(a, b)}=${c}`
        : `${a}:${b}=${c}`;
    if (seenEqSigs.has(sig)) {
      duplicateEqPenalty += 150;
    } else {
      seenEqSigs.add(sig);
    }

    if (a === b) equalOperandsPenalty += 12;
    if ((op === 'mul' || op === 'div') && (b === 2 || (op === 'div' && c === 2))) {
      if (difficulty === 'hard' || difficulty === 'expert') {
        trivialSmallPenalty += 2;
      }
    }
    if ((op === 'add' || op === 'sub') && (a % 10 === 0 && b % 10 === 0)) {
      roundTensPenalty += 6;
    }
  }

  let repeatHeavyPenalty = 0;
  for (const count of freq.values()) {
    if (count >= 3) {
      repeatHeavyPenalty += (count - 2) * (op === 'mul' || op === 'div' ? 4 : 9);
    }
  }

  // Reward rich spread across the difficulty band
  const maxVal = Math.max(...solutions);
  const minVal = Math.min(...solutions);
  const spreadBonus = Math.min(20, (maxVal - minVal) * (op === 'add' || op === 'sub' ? 0.25 : 0.12));

  return (
    uniqueRatio * 55 +
    spreadBonus -
    duplicateEqPenalty -
    equalOperandsPenalty -
    trivialSmallPenalty -
    roundTensPenalty -
    repeatHeavyPenalty
  );
}

function fillTemplateAttempt(
  template: TopologyTemplate,
  op: OperationType,
  difficulty: DifficultyLevel,
  cfg: DifficultyConfig,
  rng: SeededRng
): number[] | null {
  const n = template.coords.length;
  const equations = template.equations;

  const isOp1 = new Array<boolean>(n).fill(false);
  const isOp2 = new Array<boolean>(n).fill(false);
  const isRes = new Array<boolean>(n).fill(false);
  const cellEqs: EquationSpec[][] = Array.from({ length: n }, () => []);

  for (const eq of equations) {
    const [a, b, c] = eq.cellIndices;
    isOp1[a] = true;
    isOp2[b] = true;
    isRes[c] = true;
    cellEqs[a].push(eq);
    cellEqs[b].push(eq);
    cellEqs[c].push(eq);
  }

  const lows = new Array<number>(n);
  const highs = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    if (op === 'add') {
      lows[i] = isRes[i] && !isOp1[i] && !isOp2[i] ? Math.max(cfg.minComputedVal + 1, cfg.minOperand + 1) : cfg.minComputedVal;
      highs[i] = isRes[i] ? cfg.maxResult : cfg.maxOperand;
    } else if (op === 'sub') {
      lows[i] = cfg.minComputedVal;
      highs[i] = isOp1[i] ? cfg.maxResult : cfg.maxOperand;
    } else if (op === 'mul') {
      lows[i] = isRes[i] && !isOp1[i] && !isOp2[i] ? cfg.minFactor * cfg.minFactor : cfg.minFactor;
      highs[i] = isRes[i] ? cfg.maxProduct : cfg.maxFactor;
    } else {
      // div: a / b = c
      lows[i] = isOp1[i] && !isOp2[i] && !isRes[i] ? cfg.minFactor * cfg.minFactor : cfg.minFactor;
      highs[i] = isOp1[i] ? cfg.maxProduct : cfg.maxFactor;
    }
  }

  const propagate = (
    curVals: (number | null)[],
    curLows: number[],
    curHighs: number[]
  ): boolean => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const eq of equations) {
        const [i0, i1, i2] = eq.cellIndices;
        const v0 = curVals[i0];
        const v1 = curVals[i1];
        const v2 = curVals[i2];

        const known = (v0 !== null ? 1 : 0) + (v1 !== null ? 1 : 0) + (v2 !== null ? 1 : 0);
        if (known === 3) {
          if (evalEquation(op, v0!, v1!) !== v2!) return false;
          continue;
        }
        if (known === 2) {
          const solved = solveMissingElement(op, v0, v1, v2);
          if (!solved) return false;
          const targetIdx = eq.cellIndices[solved.slot];
          if (solved.value < curLows[targetIdx] || solved.value > curHighs[targetIdx]) {
            return false;
          }
          curVals[targetIdx] = solved.value;
          curLows[targetIdx] = solved.value;
          curHighs[targetIdx] = solved.value;
          changed = true;
          continue;
        }

        const l0 = curLows[i0], h0 = curHighs[i0];
        const l1 = curLows[i1], h1 = curHighs[i1];
        const l2 = curLows[i2], h2 = curHighs[i2];

        let nl0 = l0, nh0 = h0;
        let nl1 = l1, nh1 = h1;
        let nl2 = l2, nh2 = h2;

        if (op === 'add') {
          nl2 = Math.max(l2, l0 + l1);
          nh2 = Math.min(h2, h0 + h1);
          nl0 = Math.max(l0, nl2 - h1);
          nh0 = Math.min(h0, nh2 - l1);
          nl1 = Math.max(l1, nl2 - nh0);
          nh1 = Math.min(h1, nh2 - nl0);
        } else if (op === 'sub') {
          nl0 = Math.max(l0, l1 + l2);
          nh0 = Math.min(h0, h1 + h2);
          nl1 = Math.max(l1, nl0 - h2);
          nh1 = Math.min(h1, nh0 - l2);
          nl2 = Math.max(l2, nl0 - nh1);
          nh2 = Math.min(h2, nh0 - nl1);
        } else if (op === 'mul') {
          nl2 = Math.max(l2, l0 * l1);
          nh2 = Math.min(h2, h0 * h1);
          nl0 = Math.max(l0, Math.ceil(nl2 / h1));
          nh0 = Math.min(h0, Math.floor(nh2 / l1));
          nl1 = Math.max(l1, Math.ceil(nl2 / Math.max(1, nh0)));
          nh1 = Math.min(h1, Math.floor(nh2 / Math.max(1, nl0)));
        } else {
          nl0 = Math.max(l0, l1 * l2);
          nh0 = Math.min(h0, h1 * h2);
          nl1 = Math.max(l1, Math.ceil(nl0 / h2));
          nh1 = Math.min(h1, Math.floor(nh0 / l2));
          nl2 = Math.max(l2, Math.ceil(nl0 / Math.max(1, nh1)));
          nh2 = Math.min(h2, Math.floor(nh0 / Math.max(1, nl1)));
        }

        if (nl0 > nh0 || nl1 > nh1 || nl2 > nh2) return false;

        if (nl0 !== l0 || nh0 !== h0) {
          curLows[i0] = nl0;
          curHighs[i0] = nh0;
          if (nl0 === nh0) curVals[i0] = nl0;
          changed = true;
        }
        if (nl1 !== l1 || nh1 !== h1) {
          curLows[i1] = nl1;
          curHighs[i1] = nh1;
          if (nl1 === nh1) curVals[i1] = nl1;
          changed = true;
        }
        if (nl2 !== l2 || nh2 !== h2) {
          curLows[i2] = nl2;
          curHighs[i2] = nh2;
          if (nl2 === nh2) curVals[i2] = nl2;
          changed = true;
        }
      }
    }
    return true;
  };

  const vals = new Array<number | null>(n).fill(null);
  if (!propagate(vals, lows, highs)) return null;

  const getRankedCandidates = (
    idx: number,
    curVals: (number | null)[],
    curLows: number[],
    curHighs: number[]
  ): number[] => {
    const lo = curLows[idx];
    const hi = curHighs[idx];
    let raw: number[] = [];

    if (op === 'mul' || op === 'div') {
      // 1. Check if idx participates as a factor in an equation with a known product
      let constrainedByProduct: number[] | null = null;
      for (const eq of cellEqs[idx]) {
        const productIdx = op === 'mul' ? eq.cellIndices[2] : eq.cellIndices[0];
        if (productIdx !== idx && curVals[productIdx] !== null) {
          const divs = getDivisorsInRange(curVals[productIdx]!, lo, hi);
          if (!constrainedByProduct || divs.length < constrainedByProduct.length) {
            constrainedByProduct = divs;
          }
        }
      }

      if (constrainedByProduct) {
        raw = constrainedByProduct;
      } else {
        // 2. Check if idx IS a product in one or more equations
        const productEqs = cellEqs[idx].filter((eq) =>
          op === 'mul' ? eq.cellIndices[2] === idx : eq.cellIndices[0] === idx
        );
        if (productEqs.length > 0) {
          let step = 1;
          for (const eq of productEqs) {
            const f0 = op === 'mul' ? curVals[eq.cellIndices[0]] : curVals[eq.cellIndices[1]];
            const f1 = op === 'mul' ? curVals[eq.cellIndices[1]] : curVals[eq.cellIndices[2]];
            const knownFactor = f0 ?? f1;
            if (knownFactor !== null && knownFactor > step) step = knownFactor;
          }
          const first = Math.ceil(lo / step) * step;
          for (let v = first; v <= hi; v += step) {
            // Verify v actually factors within all productEqs' factor bounds
            let validForAll = true;
            for (const eq of productEqs) {
              const iA = op === 'mul' ? eq.cellIndices[0] : eq.cellIndices[1];
              const iB = op === 'mul' ? eq.cellIndices[1] : eq.cellIndices[2];
              if (!hasFactorPairInBounds(v, curLows[iA], curHighs[iA], curLows[iB], curHighs[iB])) {
                validForAll = false;
                break;
              }
            }
            if (validForAll) raw.push(v);
          }
        } else {
          for (let v = lo; v <= hi; v++) raw.push(v);
        }
      }
    } else {
      for (let v = lo; v <= hi; v++) raw.push(v);
    }

    if (raw.length === 0) return [];

    // Rank candidates to strongly favor value diversity and avoid trivial patterns
    const usedCounts = new Map<number, number>();
    for (const v of curVals) {
      if (v !== null) usedCounts.set(v, (usedCounts.get(v) ?? 0) + 1);
    }

    // Collect neighbor operand values to discourage a === b
    const siblingValues = new Set<number>();
    for (const eq of cellEqs[idx]) {
      const [i0, i1] = eq.cellIndices;
      if (idx === i0 && curVals[i1] !== null) siblingValues.add(curVals[i1]!);
      if (idx === i1 && curVals[i0] !== null) siblingValues.add(curVals[i0]!);
    }

    // Subsample large raw pools carefully before ranking so backtracking stays <2ms
    const pool = raw.length > 42 ? rng.shuffle(raw).slice(0, 42) : rng.shuffle(raw);

    const scored = pool.map((v) => {
      let score = rng.next() * 4; // subtle jitter for variety
      const used = usedCounts.get(v) ?? 0;
      score -= used * 14;
      if (siblingValues.has(v)) score -= 18;

      if (op === 'add' || op === 'sub') {
        if (v < cfg.minOperand) score -= 8;
        if ((difficulty === 'hard' || difficulty === 'expert') && v % 10 === 0) score -= 3;
      } else {
        if ((difficulty === 'hard' || difficulty === 'expert') && v === 2) score -= 4;
      }

      // Mild bonus for composite products with rich factor choices when idx is a hub product
      if ((op === 'mul' || op === 'div') && raw.length <= 40 && cellEqs[idx].length >= 2) {
        const isProd = (op === 'mul' && isRes[idx]) || (op === 'div' && isOp1[idx]);
        if (isProd) {
          score += Math.min(6, getDivisorsInRange(v, cfg.minFactor, cfg.maxFactor).length * 1.5);
        }
      }
      return { v, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, Math.min(scored.length, 28)).map((s) => s.v);
  };

  let steps = 0;
  const MAX_STEPS = 5000;

  const backtrack = (
    curVals: (number | null)[],
    curLows: number[],
    curHighs: number[]
  ): number[] | null => {
    if (++steps > MAX_STEPS) return null;

    // MRV variable selection weighted by degree
    let bestIdx = -1;
    let bestCands: number[] = [];
    let bestDeg = -1;

    for (let i = 0; i < n; i++) {
      if (curVals[i] !== null) continue;
      const span = curHighs[i] - curLows[i] + 1;
      const deg = cellEqs[i].length;
      if (bestIdx === -1 || span <= bestCands.length + 2 || deg > bestDeg) {
        const cands = getRankedCandidates(i, curVals, curLows, curHighs);
        if (cands.length === 0) return null;
        if (
          bestIdx === -1 ||
          cands.length < bestCands.length ||
          (cands.length === bestCands.length && deg > bestDeg)
        ) {
          bestIdx = i;
          bestCands = cands;
          bestDeg = deg;
          if (bestCands.length === 1) break;
        }
      }
    }

    if (bestIdx === -1) {
      return curVals as number[];
    }

    for (const cand of bestCands) {
      const nextVals = curVals.slice();
      const nextLows = curLows.slice();
      const nextHighs = curHighs.slice();
      nextVals[bestIdx] = cand;
      nextLows[bestIdx] = cand;
      nextHighs[bestIdx] = cand;

      if (propagate(nextVals, nextLows, nextHighs)) {
        const solved = backtrack(nextVals, nextLows, nextHighs);
        if (solved) return solved;
      }
    }
    return null;
  };

  return backtrack(vals, lows, highs);
}

function fillTemplateValues(
  template: TopologyTemplate,
  op: OperationType,
  difficulty: DifficultyLevel,
  cfg: DifficultyConfig,
  rng: SeededRng
): number[] | null {
  let bestSol: number[] | null = null;
  let bestScore = -Infinity;

  // Generate up to 4 candidate fills and pick the richest, non-duplicate one
  for (let trial = 0; trial < 4; trial++) {
    const subRng = createRng((rng.int(1, 0x7fffffff) ^ ((trial + 1) * 0x9e3779b9)) >>> 0 || 1);
    const sol = fillTemplateAttempt(template, op, difficulty, cfg, subRng);
    if (!sol) continue;
    const score = scoreSolutionQuality(sol, template, op, difficulty);
    if (score > bestScore) {
      bestScore = score;
      bestSol = sol;
    }
    if (bestScore >= 52 && trial >= 1) break;
  }

  return bestSol;
}

interface MaskCandidate {
  givenFlags: boolean[];
  score: number;
}

function buildCellsAndMask(
  template: TopologyTemplate,
  solutions: number[],
  op: OperationType,
  difficulty: DifficultyLevel,
  cfg: DifficultyConfig,
  rng: SeededRng
): PuzzleCell[] | null {
  const n = template.coords.length;

  const roleInfo = template.coords.map(() => ({ isOp1: false, isOp2: false, isRes: false }));
  const cellEqIds: string[][] = Array.from({ length: n }, () => []);

  for (const eq of template.equations) {
    const [i0, i1, i2] = eq.cellIndices;
    roleInfo[i0].isOp1 = true;
    roleInfo[i1].isOp2 = true;
    roleInfo[i2].isRes = true;
    cellEqIds[i0].push(eq.id);
    cellEqIds[i1].push(eq.id);
    cellEqIds[i2].push(eq.id);
  }

  const domainMax = Math.max(
    (op === 'add' || op === 'sub' ? cfg.maxResult : cfg.maxProduct) * 2,
    Math.max(...solutions) + 25
  );

  const targetHiddenCount = Math.max(
    template.equations.length,
    Math.round(n * cfg.targetHiddenRatio)
  );

  const buildOrderByStrategy = (strategy: number): number[] => {
    const op1Bucket = rng.shuffle(
      Array.from({ length: n }, (_, i) => i).filter((i) => roleInfo[i].isOp1 && !roleInfo[i].isRes)
    );
    const op2Bucket = rng.shuffle(
      Array.from({ length: n }, (_, i) => i).filter((i) => roleInfo[i].isOp2)
    );
    const resBucket = rng.shuffle(
      Array.from({ length: n }, (_, i) => i).filter((i) => roleInfo[i].isRes)
    );

    if (strategy === 1) {
      // Interleave operands first so players often solve backwards from given results
      const combined = [...op2Bucket, ...op1Bucket, ...resBucket];
      return Array.from(new Set(combined));
    }

    if (strategy === 2 && cfg.preferCoupledDeduction) {
      // Prioritize high-degree intersection hubs so cycles lose direct 2-of-3 anchors
      const byDegree = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
        const diff = cellEqIds[b].length - cellEqIds[a].length;
        return diff !== 0 ? diff : rng.next() - 0.5;
      });
      return byDegree;
    }

    if (strategy === 3 && cfg.preferCoupledDeduction) {
      // Checkerboard / parity ordering breaks direct propagation chains across loops
      const parity = indexParityOrder(template, rng);
      return parity;
    }

    // Strategy 0: Balanced round-robin across op1, op2, res buckets
    const interleaved: number[] = [];
    const seen = new Set<number>();
    const buckets = rng.shuffle([op1Bucket, op2Bucket, resBucket]);
    const maxLen = Math.max(op1Bucket.length, op2Bucket.length, resBucket.length);
    for (let k = 0; k < maxLen; k++) {
      for (const bucket of buckets) {
        if (k < bucket.length && !seen.has(bucket[k])) {
          seen.add(bucket[k]);
          interleaved.push(bucket[k]);
        }
      }
    }
    return interleaved;
  };

  const indexParityOrder = (tpl: TopologyTemplate, r: SeededRng): number[] => {
    const even: number[] = [];
    const odd: number[] = [];
    for (let i = 0; i < tpl.coords.length; i++) {
      const c = tpl.coords[i];
      if ((c.row + c.col) % 2 === 0) even.push(i);
      else odd.push(i);
    }
    const first = r.next() < 0.5 ? even : odd;
    const second = first === even ? odd : even;
    return [...r.shuffle(first), ...r.shuffle(second)];
  };

  const tryMaskStrategy = (strategy: number): MaskCandidate | null => {
    const givenFlags = new Array<boolean>(n).fill(true);
    const order = buildOrderByStrategy(strategy);
    let hiddenCount = 0;
    let lastSolvedByProp = true;

    for (const idx of order) {
      if (
        hiddenCount >= targetHiddenCount &&
        difficulty !== 'expert' &&
        !(difficulty === 'hard' && lastSolvedByProp)
      ) {
        break;
      }

      givenFlags[idx] = false;
      const givensMap = new Map<number, number>();
      for (let i = 0; i < n; i++) {
        if (givenFlags[i]) givensMap.set(i, solutions[i]);
      }

      const res = countSolutions(template.equations, n, givensMap, op, domainMax, 2, 1);
      const valid =
        res.count === 1 && (!cfg.requirePropagationOnly || res.solvedByPropagation);

      if (valid) {
        hiddenCount++;
        lastSolvedByProp = res.solvedByPropagation;
      } else {
        givenFlags[idx] = true;
      }
    }

    if (hiddenCount < 2) return null;

    // Ensure every equation has >= 1 hidden cell
    for (const eq of template.equations) {
      const allGiven = eq.cellIndices.every((idx) => givenFlags[idx]);
      if (allGiven) {
        let fixed = false;
        for (const idx of rng.shuffle([...eq.cellIndices])) {
          givenFlags[idx] = false;
          const givensMap = new Map<number, number>();
          for (let i = 0; i < n; i++) {
            if (givenFlags[i]) givensMap.set(i, solutions[i]);
          }
          const res = countSolutions(template.equations, n, givensMap, op, domainMax, 2, 1);
          if (res.count === 1 && (!cfg.requirePropagationOnly || res.solvedByPropagation)) {
            hiddenCount++;
            lastSolvedByProp = res.solvedByPropagation;
            fixed = true;
            break;
          }
          givenFlags[idx] = true;
        }
        if (!fixed) return null;
      }
    }

    // Score mask quality
    let hiddenOp1 = 0;
    let hiddenOp2 = 0;
    let hiddenRes = 0;
    for (let i = 0; i < n; i++) {
      if (!givenFlags[i]) {
        if (roleInfo[i].isOp1) hiddenOp1++;
        if (roleInfo[i].isOp2) hiddenOp2++;
        if (roleInfo[i].isRes) hiddenRes++;
      }
    }

    let multiHiddenEqs = 0;
    for (const eq of template.equations) {
      const h = eq.cellIndices.filter((idx) => !givenFlags[idx]).length;
      if (h >= 2) multiHiddenEqs++;
    }

    const roleBalance = Math.min(hiddenOp1, hiddenOp2, hiddenRes) * 8;
    const targetDiffPenalty = Math.abs(hiddenCount - targetHiddenCount) * 4;
    const coupledBonus =
      cfg.preferCoupledDeduction && !lastSolvedByProp
        ? difficulty === 'expert'
          ? 28
          : difficulty === 'hard'
            ? 22
            : 10
        : 0;
    const multiEqBonus = cfg.preferCoupledDeduction ? multiHiddenEqs * 3.5 : 0;

    const score = hiddenCount * 4 + roleBalance + coupledBonus + multiEqBonus - targetDiffPenalty;
    return { givenFlags, score };
  };

  const numStrategies = difficulty === 'beginner' || difficulty === 'easy' ? 2 : 4;
  let bestMask: MaskCandidate | null = null;
  for (let s = 0; s < numStrategies; s++) {
    const candidate = tryMaskStrategy(s);
    if (candidate && (!bestMask || candidate.score > bestMask.score)) {
      bestMask = candidate;
    }
  }

  if (!bestMask) return null;

  return template.coords.map((coord, i) => ({
    index: i,
    row: coord.row,
    col: coord.col,
    solution: solutions[i],
    given: bestMask.givenFlags[i],
    roleFlags: roleInfo[i],
    equationIds: cellEqIds[i],
  }));
}

export interface GeneratePuzzleOptions {
  operation: OperationType;
  difficulty: DifficultyLevel;
  seed?: number;
  seenFingerprints?: ReadonlySet<string>;
  recentStructuralSignatures?: readonly string[];
  recentTopologyIds?: readonly string[];
  maxAttempts?: number;
  isDaily?: boolean;
  dailyDate?: string;
}

export function generatePuzzleFromSeed(
  operation: OperationType,
  difficulty: DifficultyLevel,
  seed: number,
  preferredTopology?: TopologyTemplate,
  extra?: { isDaily?: boolean; dailyDate?: string }
): Puzzle | null {
  const rng = createRng(seed);
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  const templates = getTemplatesForDifficulty(difficulty);
  if (templates.length === 0) return null;

  const template = preferredTopology ?? rng.pick(templates);
  const solutions = fillTemplateValues(template, operation, difficulty, cfg, rng);
  if (!solutions) return null;

  const cells = buildCellsAndMask(template, solutions, operation, difficulty, cfg, rng);
  if (!cells) return null;

  const { fingerprint, structuralSignature } = computePuzzleSignatures({
    operation,
    difficulty,
    topologyId: template.id,
    rows: template.rows,
    cols: template.cols,
    cells,
    equations: template.equations,
  });

  return {
    id: `${operation}-${difficulty}-${seed}`,
    seed,
    operation,
    difficulty,
    topologyId: template.id,
    topologyNameAr: template.nameAr,
    rows: template.rows,
    cols: template.cols,
    cells,
    equations: template.equations,
    fingerprint,
    structuralSignature,
    isDaily: extra?.isDaily,
    dailyDate: extra?.dailyDate,
  };
}

function scoreCandidatePuzzle(
  puzzle: Puzzle,
  recentTopoSet: ReadonlySet<string>,
  recentStructSet: ReadonlySet<string>
): number {
  const sols = puzzle.cells.map((c) => c.solution);
  const uniqueVals = new Set(sols).size;
  const hiddenCells = puzzle.cells.filter((c) => !c.given);
  const hiddenRatio = hiddenCells.length / Math.max(1, puzzle.cells.length);
  const hiddenRoles = new Set<string>();
  for (const c of hiddenCells) {
    if (c.roleFlags.isOp1) hiddenRoles.add('op1');
    if (c.roleFlags.isOp2) hiddenRoles.add('op2');
    if (c.roleFlags.isRes) hiddenRoles.add('res');
  }

  const eqSigs = new Set<string>();
  let dupEqPenalty = 0;
  for (const eq of puzzle.equations) {
    const a = puzzle.cells[eq.cellIndices[0]].solution;
    const b = puzzle.cells[eq.cellIndices[1]].solution;
    const c = puzzle.cells[eq.cellIndices[2]].solution;
    const sig =
      puzzle.operation === 'add' || puzzle.operation === 'mul'
        ? `${Math.min(a, b)}:${Math.max(a, b)}=${c}`
        : `${a}:${b}=${c}`;
    if (eqSigs.has(sig)) dupEqPenalty += 60;
    eqSigs.add(sig);
  }

  let score =
    puzzle.equations.length * 4 +
    uniqueVals * 1.5 +
    hiddenRatio * 30 +
    hiddenRoles.size * 8 -
    dupEqPenalty;
  if (!recentTopoSet.has(puzzle.topologyId)) score += 35;
  if (!recentStructSet.has(puzzle.structuralSignature)) score += 25;
  return score;
}

/**
 * Generates a unique, mathematically verified puzzle that has NOT been seen before
 * in `seenFingerprints`, actively rotating across geometric topologies and structural masks
 * while picking the highest-quality non-repetitive board among sampled candidates.
 */
export function generateUniquePuzzle(options: GeneratePuzzleOptions): GenerationResult {
  const {
    operation,
    difficulty,
    seenFingerprints = new Set<string>(),
    recentStructuralSignatures = [],
    recentTopologyIds = [],
    maxAttempts = 75,
    isDaily = false,
    dailyDate,
  } = options;

  const baseSeed =
    options.seed ??
    (isDaily && dailyDate
      ? hashStringToSeed(`daily:${dailyDate}:${operation}:${difficulty}`)
      : (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0 || 1);

  const templates = getTemplatesForDifficulty(difficulty);
  if (templates.length === 0) {
    return {
      ok: false,
      reason: 'exhausted',
      messageAr: 'لا توجد قوالب شبكات متاحة لهذا المستوى حاليًا.',
    };
  }

  // Prioritize topologies not used recently so every new puzzle feels fresh structurally
  const recentTopoSet = new Set(recentTopologyIds.slice(-Math.max(1, templates.length - 3)));
  const recentStructSet = new Set(recentStructuralSignatures.slice(-16));

  const freshTopos = templates.filter((t) => !recentTopoSet.has(t.id));
  const fallbackTopos = templates.filter((t) => recentTopoSet.has(t.id));
  const rngMaster = createRng(baseSeed);

  const orderedTopos = [
    ...rngMaster.shuffle(freshTopos),
    ...rngMaster.shuffle(fallbackTopos),
  ];

  const validCandidates: { puzzle: Puzzle; score: number }[] = [];
  let fallbackUnseenCandidate: Puzzle | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const attemptSeed = ((baseSeed + Math.imul(attempt + 1, 0x9e3779b9)) >>> 0) || 1;
    const template = orderedTopos[attempt % orderedTopos.length];

    const puzzle = generatePuzzleFromSeed(operation, difficulty, attemptSeed, template, {
      isDaily,
      dailyDate,
    });
    if (!puzzle) continue;

    // Never accept a puzzle whose fingerprint exists in seenFingerprints
    if (seenFingerprints.has(puzzle.fingerprint)) {
      continue;
    }

    if (!recentStructSet.has(puzzle.structuralSignature)) {
      validCandidates.push({
        puzzle,
        score: scoreCandidatePuzzle(puzzle, recentTopoSet, recentStructSet),
      });
      if (validCandidates.length >= 3) {
        validCandidates.sort((a, b) => b.score - a.score);
        return { ok: true, puzzle: validCandidates[0].puzzle };
      }
    } else if (!fallbackUnseenCandidate) {
      fallbackUnseenCandidate = puzzle;
    }
  }

  if (validCandidates.length > 0) {
    validCandidates.sort((a, b) => b.score - a.score);
    return { ok: true, puzzle: validCandidates[0].puzzle };
  }

  if (fallbackUnseenCandidate) {
    return { ok: true, puzzle: fallbackUnseenCandidate };
  }

  return {
    ok: false,
    reason: 'exhausted',
    messageAr:
      'تم استنفاد الأنماط المتاحة ضمن سجل الألغاز المحفوظ لهذا المستوى. يمكنك تجربة مستوى أو عملية أخرى أو تصفير سجل هذا المستوى للبدء من جديد.',
  };
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyOperationAndDifficulty(dateStr: string): {
  operation: OperationType;
  difficulty: DifficultyLevel;
} {
  const seed = hashStringToSeed(`daily-mode:${dateStr}`);
  const rng = createRng(seed);
  const ops: OperationType[] = ['add', 'sub', 'mul', 'div'];
  const diffs: DifficultyLevel[] = ['easy', 'medium', 'hard'];
  return {
    operation: rng.pick(ops),
    difficulty: rng.pick(diffs),
  };
}
