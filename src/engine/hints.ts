import type { OperationType, Puzzle, SudokuPuzzle } from './types';

export interface HintExplanation {
  cellIndex: number;
  value: number;
  reasonAr: string;
}

const OP_SYMBOLS: Record<OperationType, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
};

/**
 * Picks a helpful Sudoku target cell and generates a concise 1-line Arabic explanation
 * describing the logical deduction behind the revealed value.
 */
export function explainSudokuHint(
  puzzle: SudokuPuzzle,
  inputs: Record<number, number>,
  preferredCellIndex: number | null
): HintExplanation | null {
  const { size, cells } = puzzle;
  const board = cells.map((c) => {
    if (c.given) return c.solution;
    const v = inputs[c.index];
    return typeof v === 'number' && v >= 1 && v <= size && v === c.solution ? v : 0;
  });

  const getCandidates = (idx: number): number[] => {
    const target = cells[idx];
    const used = new Set<number>();
    for (const c of cells) {
      const val = board[c.index];
      if (val === 0) continue;
      if (c.row === target.row || c.col === target.col || c.box === target.box) {
        used.add(val);
      }
    }
    const res: number[] = [];
    for (let d = 1; d <= size; d++) {
      if (!used.has(d)) res.push(d);
    }
    return res;
  };

  const countMissingInUnit = (
    predicate: (c: (typeof cells)[number]) => boolean
  ): number => {
    let missing = 0;
    for (const c of cells) {
      if (predicate(c) && board[c.index] === 0) missing++;
    }
    return missing;
  };

  const isHiddenSingleInUnit = (
    idx: number,
    val: number,
    predicate: (c: (typeof cells)[number]) => boolean
  ): boolean => {
    for (const c of cells) {
      if (c.index === idx || !predicate(c) || board[c.index] !== 0) continue;
      if (getCandidates(c.index).includes(val)) return false;
    }
    return true;
  };

  const analyzeCell = (idx: number): { tier: number; reasonAr: string } => {
    const cell = cells[idx];
    const val = cell.solution;

    if (countMissingInUnit((c) => c.row === cell.row) === 1) {
      return { tier: 1, reasonAr: 'الرقم الوحيد الناقص في هذا الصف' };
    }
    if (countMissingInUnit((c) => c.col === cell.col) === 1) {
      return { tier: 1, reasonAr: 'الرقم الوحيد الناقص في هذا العمود' };
    }
    if (countMissingInUnit((c) => c.box === cell.box) === 1) {
      return { tier: 1, reasonAr: 'الرقم الوحيد الناقص في هذا المربع' };
    }

    const cands = getCandidates(idx);
    if (cands.length === 1 && cands[0] === val) {
      return { tier: 2, reasonAr: 'الاحتمال الوحيد المتاح لهذه الخانة' };
    }

    if (isHiddenSingleInUnit(idx, val, (c) => c.box === cell.box)) {
      return { tier: 3, reasonAr: `المكان الوحيد للرقم ${val} داخل هذا المربع` };
    }
    if (isHiddenSingleInUnit(idx, val, (c) => c.row === cell.row)) {
      return { tier: 3, reasonAr: `المكان الوحيد للرقم ${val} في هذا الصف` };
    }
    if (isHiddenSingleInUnit(idx, val, (c) => c.col === cell.col)) {
      return { tier: 3, reasonAr: `المكان الوحيد للرقم ${val} في هذا العمود` };
    }

    return { tier: 4, reasonAr: 'يتحدد بتقاطع احتمالات الصف والعمود والمربع' };
  };

  let targetIdx: number | null = null;
  if (preferredCellIndex !== null) {
    const sc = cells[preferredCellIndex];
    if (sc && !sc.given && inputs[sc.index] !== sc.solution) {
      targetIdx = sc.index;
    }
  }

  if (targetIdx === null) {
    let bestTier = Infinity;
    for (const c of cells) {
      if (c.given || inputs[c.index] === c.solution) continue;
      const { tier } = analyzeCell(c.index);
      if (tier < bestTier) {
        bestTier = tier;
        targetIdx = c.index;
        if (tier === 1) break;
      }
    }
  }

  if (targetIdx === null) return null;
  const { reasonAr } = analyzeCell(targetIdx);
  return {
    cellIndex: targetIdx,
    value: cells[targetIdx].solution,
    reasonAr,
  };
}

/**
 * Picks a helpful MathCross target cell and generates a concise 1-line Arabic explanation
 * showing the completing equation or intersection.
 */
export function explainMathCrossHint(
  puzzle: Puzzle,
  inputs: Record<number, string>,
  preferredCellIndex: number | null
): HintExplanation | null {
  const isCellCorrect = (idx: number): boolean => {
    const c = puzzle.cells[idx];
    if (!c) return false;
    return c.given || inputs[idx] === String(c.solution);
  };

  const countKnownOthersInEq = (eqId: string, cellIdx: number): number => {
    const eq = puzzle.equations.find((e) => e.id === eqId);
    if (!eq) return 0;
    return eq.cellIndices.filter((i) => i !== cellIdx && isCellCorrect(i)).length;
  };

  let targetIdx: number | null = null;
  if (preferredCellIndex !== null) {
    const sc = puzzle.cells[preferredCellIndex];
    if (sc && !sc.given && inputs[sc.index] !== String(sc.solution)) {
      targetIdx = sc.index;
    }
  }

  if (targetIdx === null) {
    // Prefer an editable cell belonging to an equation with 2 known peers
    let bestScore = -1;
    for (const c of puzzle.cells) {
      if (c.given || inputs[c.index] === String(c.solution)) continue;
      const maxKnown = Math.max(
        0,
        ...c.equationIds.map((eqId) => countKnownOthersInEq(eqId, c.index))
      );
      const score = maxKnown * 10 + c.equationIds.length;
      if (score > bestScore) {
        bestScore = score;
        targetIdx = c.index;
        if (maxKnown === 2) break;
      }
    }
  }

  if (targetIdx === null) return null;
  const targetCell = puzzle.cells[targetIdx];
  const sym = OP_SYMBOLS[puzzle.operation];

  for (const eqId of targetCell.equationIds) {
    if (countKnownOthersInEq(eqId, targetIdx) === 2) {
      const eq = puzzle.equations.find((e) => e.id === eqId)!;
      const [i0, i1, i2] = eq.cellIndices;
      const a = puzzle.cells[i0].solution;
      const b = puzzle.cells[i1].solution;
      const c = puzzle.cells[i2].solution;
      return {
        cellIndex: targetIdx,
        value: targetCell.solution,
        reasonAr: `تكتمل المعادلة: ${a} ${sym} ${b} = ${c}`,
      };
    }
  }

  if (targetCell.equationIds.length >= 2) {
    return {
      cellIndex: targetIdx,
      value: targetCell.solution,
      reasonAr: 'القيمة الوحيدة التي تحقّق تقاطع المعادلتين',
    };
  }

  const eq = puzzle.equations.find((e) => e.id === targetCell.equationIds[0]);
  const axisLabel = eq?.axis === 'V' ? 'الرأسية' : 'الأفقية';
  return {
    cellIndex: targetIdx,
    value: targetCell.solution,
    reasonAr: `يكمل المعادلة ${axisLabel} وفق الحل الوحيد`,
  };
}
