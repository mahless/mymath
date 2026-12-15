import type {
  EquationCheckResult,
  EquationSpec,
  OperationType,
  Puzzle,
  PuzzleProgressCheck,
} from './types';

export interface SolverResult {
  count: number;
  solvedByPropagation: boolean;
  firstSolution: number[] | null;
}

export function evalEquation(op: OperationType, a: number, b: number): number | null {
  switch (op) {
    case 'add':
      return a + b;
    case 'sub': {
      const res = a - b;
      return res >= 1 ? res : null;
    }
    case 'mul':
      return a * b;
    case 'div': {
      if (b <= 0 || a % b !== 0) return null;
      const q = a / b;
      return q >= 1 ? q : null;
    }
  }
}

export function solveMissingElement(
  op: OperationType,
  a: number | null,
  b: number | null,
  c: number | null
): { slot: 0 | 1 | 2; value: number } | null {
  if (a !== null && b !== null && c === null) {
    const res = evalEquation(op, a, b);
    return res !== null ? { slot: 2, value: res } : null;
  }

  if (a !== null && c !== null && b === null) {
    let val: number | null = null;
    switch (op) {
      case 'add':
        val = c - a;
        break;
      case 'sub':
        val = a - c;
        break;
      case 'mul':
        val = a > 0 && c % a === 0 ? c / a : null;
        break;
      case 'div':
        val = c > 0 && a % c === 0 ? a / c : null;
        break;
    }
    return val !== null && Number.isInteger(val) && val >= 1 ? { slot: 1, value: val } : null;
  }

  if (b !== null && c !== null && a === null) {
    let val: number | null = null;
    switch (op) {
      case 'add':
        val = c - b;
        break;
      case 'sub':
        val = b + c;
        break;
      case 'mul':
        val = b > 0 && c % b === 0 ? c / b : null;
        break;
      case 'div':
        val = b * c;
        break;
    }
    return val !== null && Number.isInteger(val) && val >= 1 ? { slot: 0, value: val } : null;
  }

  return null;
}

function getDivisorsInRange(n: number, minVal: number, maxVal: number): number[] {
  const divs: number[] = [];
  const limit = Math.floor(Math.sqrt(n));
  const large: number[] = [];
  for (let d = 1; d <= limit; d++) {
    if (n % d === 0) {
      if (d >= minVal && d <= maxVal) divs.push(d);
      const other = n / d;
      if (other !== d && other >= minVal && other <= maxVal) large.push(other);
    }
  }
  for (let i = large.length - 1; i >= 0; i--) {
    divs.push(large[i]);
  }
  return divs;
}

/**
 * Exact constraint propagation + MRV backtracking solver.
 * Counts valid positive-integer solutions in [minDomain .. maxDomain] up to `maxSolutions`.
 */
export function countSolutions(
  equations: readonly EquationSpec[],
  cellCount: number,
  givens: ReadonlyMap<number, number>,
  op: OperationType,
  maxDomain: number,
  maxSolutions = 2,
  minFactor = 1
): SolverResult {
  const vals = new Array<number | null>(cellCount).fill(null);
  const lows = new Array<number>(cellCount).fill(minFactor);
  const highs = new Array<number>(cellCount).fill(maxDomain);

  // Build cell -> equation lookup
  const cellEqs: EquationSpec[][] = Array.from({ length: cellCount }, () => []);
  for (const eq of equations) {
    cellEqs[eq.cellIndices[0]].push(eq);
    cellEqs[eq.cellIndices[1]].push(eq);
    cellEqs[eq.cellIndices[2]].push(eq);
  }

  for (const [idx, v] of givens.entries()) {
    if (v < 1 || v > maxDomain) {
      return { count: 0, solvedByPropagation: false, firstSolution: null };
    }
    vals[idx] = v;
    lows[idx] = v;
    highs[idx] = v;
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

        const knownCount = (v0 !== null ? 1 : 0) + (v1 !== null ? 1 : 0) + (v2 !== null ? 1 : 0);

        if (knownCount === 3) {
          if (evalEquation(op, v0!, v1!) !== v2!) return false;
          continue;
        }

        if (knownCount === 2) {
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

        // Interval tightening for 0 or 1 known variables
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
          // a - b = c <=> a = b + c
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
        } else if (op === 'div') {
          // a / b = c <=> a = b * c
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

  if (!propagate(vals, lows, highs)) {
    return { count: 0, solvedByPropagation: false, firstSolution: null };
  }

  if (vals.every((v) => v !== null)) {
    return {
      count: 1,
      solvedByPropagation: true,
      firstSolution: vals as number[],
    };
  }

  let totalSolutions = 0;
  let firstSolution: number[] | null = null;
  let nodesVisited = 0;
  const MAX_SOLVER_NODES = 12000;

  const getCandidates = (
    idx: number,
    curVals: (number | null)[],
    curLows: number[],
    curHighs: number[]
  ): number[] => {
    const lo = curLows[idx];
    const hi = curHighs[idx];
    if (op === 'mul' || op === 'div') {
      // Check if any connected equation fixes the product (result in mul, or op1 in div)
      for (const eq of cellEqs[idx]) {
        const productIdx = op === 'mul' ? eq.cellIndices[2] : eq.cellIndices[0];
        if (productIdx !== idx && curVals[productIdx] !== null) {
          return getDivisorsInRange(curVals[productIdx]!, lo, hi);
        }
      }
      // Or if idx IS the product and a factor is already known, step by multiples of that factor
      let knownStep = 1;
      for (const eq of cellEqs[idx]) {
        const productIdx = op === 'mul' ? eq.cellIndices[2] : eq.cellIndices[0];
        if (productIdx === idx) {
          const fA = op === 'mul' ? curVals[eq.cellIndices[0]] : curVals[eq.cellIndices[1]];
          const fB = op === 'mul' ? curVals[eq.cellIndices[1]] : curVals[eq.cellIndices[2]];
          const factor = fA ?? fB;
          if (factor !== null && factor > knownStep) {
            knownStep = factor;
          }
        }
      }
      if (knownStep > 1) {
        const cands: number[] = [];
        const firstMult = Math.ceil(lo / knownStep) * knownStep;
        for (let v = firstMult; v <= hi; v += knownStep) {
          cands.push(v);
        }
        return cands;
      }
    }
    const cands: number[] = [];
    for (let v = lo; v <= hi; v++) {
      cands.push(v);
    }
    return cands;
  };

  const search = (curVals: (number | null)[], curLows: number[], curHighs: number[]) => {
    if (totalSolutions >= maxSolutions) return;
    if (++nodesVisited > MAX_SOLVER_NODES) {
      // Conservative bailout: treat unresolved branch as non-unique rather than hanging
      totalSolutions = maxSolutions;
      return;
    }

    // Pick unassigned variable with smallest domain (MRV) and highest degree tie-breaker
    let bestIdx = -1;
    let bestCands: number[] = [];
    let bestDeg = -1;

    for (let i = 0; i < cellCount; i++) {
      if (curVals[i] !== null) continue;
      const span = curHighs[i] - curLows[i] + 1;
      const deg = cellEqs[i].length;
      if (bestIdx === -1 || span < bestCands.length || (span === bestCands.length && deg > bestDeg)) {
        const cands = getCandidates(i, curVals, curLows, curHighs);
        if (cands.length === 0) return;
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
      totalSolutions++;
      if (!firstSolution) {
        firstSolution = curVals as number[];
      }
      return;
    }

    for (const cand of bestCands) {
      if (totalSolutions >= maxSolutions) return;
      const nextVals = curVals.slice();
      const nextLows = curLows.slice();
      const nextHighs = curHighs.slice();
      nextVals[bestIdx] = cand;
      nextLows[bestIdx] = cand;
      nextHighs[bestIdx] = cand;

      if (propagate(nextVals, nextLows, nextHighs)) {
        search(nextVals, nextLows, nextHighs);
      }
    }
  };

  search(vals, lows, highs);

  return {
    count: totalSolutions,
    solvedByPropagation: false,
    firstSolution,
  };
}

export function evaluatePuzzleProgress(
  puzzle: Puzzle,
  inputs: Record<number, string>
): PuzzleProgressCheck {
  const values: (number | null)[] = puzzle.cells.map((cell) => {
    if (cell.given) return cell.solution;
    const raw = inputs[cell.index];
    if (!raw || raw.trim() === '') return null;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed <= 0) return null;
    return parsed;
  });

  // A cell is ready to be validated only once the user has typed at least as many digits
  // as the cell's solution (so typing the 1st digit of a 2-digit answer does not prematurely error).
  const readyToValidate: boolean[] = puzzle.cells.map((cell) => {
    if (cell.given) return true;
    const raw = (inputs[cell.index] ?? '').trim();
    if (raw === '') return false;
    return raw.length >= String(cell.solution).length;
  });

  const allFilled = values.every((v) => v !== null);
  const equationResults: Record<string, EquationCheckResult> = {};
  const incorrectSet = new Set<number>();
  let completedEquations = 0;
  let allValid = true;

  for (const eq of puzzle.equations) {
    const [i0, i1, i2] = eq.cellIndices;
    const v0 = values[i0];
    const v1 = values[i1];
    const v2 = values[i2];

    const isFilled = v0 !== null && v1 !== null && v2 !== null;
    const isReady = readyToValidate[i0] && readyToValidate[i1] && readyToValidate[i2];
    const isComplete = isFilled && isReady;

    let isValid = false;
    if (isFilled) {
      const mathHolds = evalEquation(puzzle.operation, v0!, v1!) === v2!;
      if (isComplete) {
        isValid = mathHolds;
        if (isValid) {
          completedEquations++;
        } else {
          allValid = false;
          if (!puzzle.cells[i0].given) incorrectSet.add(i0);
          if (!puzzle.cells[i1].given) incorrectSet.add(i1);
          if (!puzzle.cells[i2].given) incorrectSet.add(i2);
        }
      } else {
        // Still typing multi-digit value; don't flag as error yet, and don't count as solved unless complete
        allValid = false;
      }
    } else {
      allValid = false;
    }

    equationResults[eq.id] = {
      equationId: eq.id,
      isComplete,
      isValid,
    };
  }

  return {
    allFilled,
    allValid: allFilled && allValid,
    completedEquations,
    totalEquations: puzzle.equations.length,
    equationResults,
    incorrectCellIndices: Array.from(incorrectSet),
  };
}
