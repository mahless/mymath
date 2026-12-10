import { computePuzzleSignatures } from './fingerprint';
import { createRng, hashStringToSeed, type SeededRng } from './prng';
import { countSolutions, evalEquation } from './solver';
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
  targetHiddenRatio: number;
  requirePropagationOnly: boolean;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  beginner: {
    minOperand: 1,
    maxOperand: 9,
    maxResult: 18,
    minFactor: 2,
    maxFactor: 5,
    maxProduct: 25,
    targetHiddenRatio: 0.42,
    requirePropagationOnly: true,
  },
  easy: {
    minOperand: 2,
    maxOperand: 16,
    maxResult: 32,
    minFactor: 2,
    maxFactor: 8,
    maxProduct: 64,
    targetHiddenRatio: 0.48,
    requirePropagationOnly: true,
  },
  medium: {
    minOperand: 3,
    maxOperand: 32,
    maxResult: 65,
    minFactor: 2,
    maxFactor: 11,
    maxProduct: 110,
    targetHiddenRatio: 0.56,
    requirePropagationOnly: false,
  },
  hard: {
    minOperand: 5,
    maxOperand: 58,
    maxResult: 120,
    minFactor: 2,
    maxFactor: 14,
    maxProduct: 180,
    targetHiddenRatio: 0.63,
    requirePropagationOnly: false,
  },
  expert: {
    minOperand: 7,
    maxOperand: 99,
    maxResult: 220,
    minFactor: 2,
    maxFactor: 18,
    maxProduct: 320,
    targetHiddenRatio: 0.70,
    requirePropagationOnly: false,
  },
};

function getCandidateValuesForCell(
  op: OperationType,
  cfg: DifficultyConfig,
  isResultOnly: boolean,
  isDivRoot: boolean,
  rng: SeededRng
): number[] {
  const vals: number[] = [];
  if (op === 'add' || op === 'sub') {
    const lo = isResultOnly ? cfg.minOperand + 1 : cfg.minOperand;
    const hi = isResultOnly ? cfg.maxResult : cfg.maxOperand;
    for (let v = lo; v <= hi; v++) vals.push(v);
  } else if (op === 'mul') {
    const lo = cfg.minFactor;
    const hi = isResultOnly ? cfg.maxProduct : cfg.maxFactor;
    for (let v = lo; v <= hi; v++) vals.push(v);
  } else {
    // division: roots (op1 only) are products; divisors/quotients are factors
    if (isDivRoot) {
      for (let v = cfg.minFactor * cfg.minFactor; v <= cfg.maxProduct; v++) {
        vals.push(v);
      }
    } else {
      for (let v = cfg.minFactor; v <= cfg.maxFactor; v++) {
        vals.push(v);
      }
    }
  }
  // Sample a randomized subset of reasonable size to keep backtracking fast
  const shuffled = rng.shuffle(vals);
  return shuffled.slice(0, Math.min(shuffled.length, 28));
}

function fillTemplateValues(
  template: TopologyTemplate,
  op: OperationType,
  cfg: DifficultyConfig,
  rng: SeededRng
): number[] | null {
  const n = template.coords.length;
  const equations = template.equations;

  // Classify roles of each cell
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

  // Order cells strategically:
  // For add/mul: ascending (row + col) so operands precede results
  // For sub/div: descending (row + col) so smaller operands/results precede dividends/minuends
  const indices = Array.from({ length: n }, (_, i) => i);
  indices.sort((a, b) => {
    const ca = template.coords[a];
    const cb = template.coords[b];
    const sumA = ca.row + ca.col;
    const sumB = cb.row + cb.col;
    if (op === 'sub' || op === 'div') {
      if (sumB !== sumA) return sumB - sumA;
    } else {
      if (sumA !== sumB) return sumA - sumB;
    }
    return cellEqs[b].length - cellEqs[a].length;
  });

  const maxAllowed = op === 'add' || op === 'sub' ? cfg.maxResult : cfg.maxProduct;
  const minAllowed = op === 'mul' || op === 'div' ? cfg.minFactor : 1;

  const vals = new Array<number | null>(n).fill(null);
  let steps = 0;
  const MAX_STEPS = 4500;

  // Helper: check if partial assignment violates any equation or forces values
  const assignAndPropagate = (
    idx: number,
    value: number,
    curVals: (number | null)[]
  ): number[] | null => {
    curVals[idx] = value;
    const queue = [idx];
    const assignedNow: number[] = [idx];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const eq of cellEqs[cur]) {
        const [i0, i1, i2] = eq.cellIndices;
        const v0 = curVals[i0];
        const v1 = curVals[i1];
        const v2 = curVals[i2];

        const known = (v0 !== null ? 1 : 0) + (v1 !== null ? 1 : 0) + (v2 !== null ? 1 : 0);
        if (known === 3) {
          if (evalEquation(op, v0!, v1!) !== v2!) return null;
        } else if (known === 2) {
          let targetIdx = -1;
          let computed: number | null = null;
          if (v0 !== null && v1 !== null) {
            targetIdx = i2;
            computed = evalEquation(op, v0, v1);
          } else if (v0 !== null && v2 !== null) {
            targetIdx = i1;
            if (op === 'add') computed = v2 - v0;
            else if (op === 'sub') computed = v0 - v2;
            else if (op === 'mul') computed = v2 % v0 === 0 ? v2 / v0 : null;
            else computed = v0 % v2 === 0 ? v0 / v2 : null;
          } else if (v1 !== null && v2 !== null) {
            targetIdx = i0;
            if (op === 'add') computed = v2 - v1;
            else if (op === 'sub') computed = v1 + v2;
            else if (op === 'mul') computed = v2 % v1 === 0 ? v2 / v1 : null;
            else computed = v1 * v2;
          }

          if (
            computed === null ||
            !Number.isInteger(computed) ||
            computed < minAllowed ||
            computed > maxAllowed
          ) {
            return null;
          }
          // Avoid trivial high/low imbalance in beginner/easy if computed is tiny/huge
          curVals[targetIdx] = computed;
          assignedNow.push(targetIdx);
          queue.push(targetIdx);
        }
      }
    }
    return assignedNow;
  };

  const backtrack = (): boolean => {
    if (++steps > MAX_STEPS) return false;

    const nextIdx = indices.find((i) => vals[i] === null);
    if (nextIdx === undefined) return true;

    const resultOnly = isRes[nextIdx] && !isOp1[nextIdx] && !isOp2[nextIdx];
    const divRoot = op === 'div' && isOp1[nextIdx] && !isRes[nextIdx] && !isOp2[nextIdx];
    const candidates = getCandidateValuesForCell(op, cfg, resultOnly, divRoot, rng);

    for (const cand of candidates) {
      const snapshot = vals.slice();
      const ok = assignAndPropagate(nextIdx, cand, vals);
      if (ok !== null) {
        if (backtrack()) return true;
      }
      for (let k = 0; k < n; k++) vals[k] = snapshot[k];
    }
    return false;
  };

  if (!backtrack()) return null;
  return vals as number[];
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
  const givenFlags = new Array<boolean>(n).fill(true);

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

  // Shuffle candidate indices to hide, slightly preferring varied roles so op1, op2, and res get hidden
  const op1Only = rng.shuffle(
    Array.from({ length: n }, (_, i) => i).filter((i) => roleInfo[i].isOp1 && !roleInfo[i].isRes)
  );
  const op2Only = rng.shuffle(
    Array.from({ length: n }, (_, i) => i).filter((i) => roleInfo[i].isOp2)
  );
  const resOnly = rng.shuffle(
    Array.from({ length: n }, (_, i) => i).filter((i) => roleInfo[i].isRes)
  );

  const interleaved: number[] = [];
  const seenInOrder = new Set<number>();
  const maxLen = Math.max(op1Only.length, op2Only.length, resOnly.length);
  const buckets = rng.shuffle([op1Only, op2Only, resOnly]);
  for (let k = 0; k < maxLen; k++) {
    for (const bucket of buckets) {
      if (k < bucket.length && !seenInOrder.has(bucket[k])) {
        seenInOrder.add(bucket[k]);
        interleaved.push(bucket[k]);
      }
    }
  }

  const targetHiddenCount = Math.max(
    template.equations.length,
    Math.round(n * cfg.targetHiddenRatio)
  );
  let hiddenCount = 0;

  for (const idx of interleaved) {
    if (hiddenCount >= targetHiddenCount && difficulty !== 'expert') break;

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
    } else {
      givenFlags[idx] = true;
    }
  }

  // Ensure every equation has at least 1 hidden cell and at least 2 hidden cells overall
  if (hiddenCount < 2) return null;
  for (const eq of template.equations) {
    const allGiven = eq.cellIndices.every((idx) => givenFlags[idx]);
    if (allGiven) {
      // Try hiding one cell of this equation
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
          fixed = true;
          break;
        }
        givenFlags[idx] = true;
      }
      if (!fixed) return null;
    }
  }

  return template.coords.map((coord, i) => ({
    index: i,
    row: coord.row,
    col: coord.col,
    solution: solutions[i],
    given: givenFlags[i],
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
  const solutions = fillTemplateValues(template, operation, cfg, rng);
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

/**
 * Generates a unique, mathematically verified puzzle that has NOT been seen before
 * in `seenFingerprints`, actively rotating across geometric topologies and structural masks.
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
  const recentTopoSet = new Set(recentTopologyIds.slice(-Math.max(1, templates.length - 2)));
  const recentStructSet = new Set(recentStructuralSignatures.slice(-12));

  const freshTopos = templates.filter((t) => !recentTopoSet.has(t.id));
  const fallbackTopos = templates.filter((t) => recentTopoSet.has(t.id));
  const rngMaster = createRng(baseSeed);

  const orderedTopos = [
    ...rngMaster.shuffle(freshTopos),
    ...rngMaster.shuffle(fallbackTopos),
  ];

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

    // Prefer puzzles whose structural pattern was also not recently shown
    if (!recentStructSet.has(puzzle.structuralSignature)) {
      return { ok: true, puzzle };
    }

    if (!fallbackUnseenCandidate) {
      fallbackUnseenCandidate = puzzle;
    }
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
