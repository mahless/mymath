import type { DifficultyLevel, EquationSpec, OperationType, PuzzleCell } from './types';

function fnv1aDualHash(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}`;
}

export interface FingerprintInput {
  operation: OperationType;
  difficulty: DifficultyLevel;
  topologyId: string;
  rows: number;
  cols: number;
  cells: Pick<PuzzleCell, 'index' | 'row' | 'col' | 'solution' | 'given' | 'roleFlags'>[];
  equations: EquationSpec[];
}

/**
 * Produces two complementary canonical signatures:
 * 1. `structuralSignature`: Captures topology, equation connectivity graph, cell roles,
 *    and which exact positions are given vs hidden (independent of specific numbers).
 * 2. `fingerprint`: Captures the full structural signature PLUS the exact fixed values
 *    and solution numbers across all connected equations.
 */
export function computePuzzleSignatures(input: FingerprintInput): {
  fingerprint: string;
  structuralSignature: string;
} {
  // Canonicalize cell ordering by (row, col)
  const sortedCells = [...input.cells].sort((a, b) =>
    a.row !== b.row ? a.row - b.row : a.col - b.col
  );

  // Map original index -> canonical coordinate tag
  const idxToCoordTag = new Map<number, string>();
  for (const c of sortedCells) {
    idxToCoordTag.set(c.index, `${c.row}:${c.col}`);
  }

  // Canonicalize equations deterministically
  const eqEdges = input.equations
    .map((eq) => {
      const [i0, i1, i2] = eq.cellIndices;
      return `${eq.axis}[${idxToCoordTag.get(i0)}->${idxToCoordTag.get(i1)}=>${idxToCoordTag.get(i2)}]`;
    })
    .sort()
    .join(';');

  // Structural mask: position, given/hidden flag, and equation role flags
  const maskPattern = sortedCells
    .map((c) => {
      const role = `${c.roleFlags.isOp1 ? '1' : '0'}${c.roleFlags.isOp2 ? '1' : '0'}${c.roleFlags.isRes ? '1' : '0'}`;
      return `${c.row},${c.col}:${c.given ? 'G' : 'H'}:${role}`;
    })
    .join('|');

  const structuralRaw = `v1|op=${input.operation}|diff=${input.difficulty}|topo=${input.topologyId}|dim=${input.rows}x${input.cols}|eq=${eqEdges}|mask=${maskPattern}`;
  const structuralSignature = `st_${fnv1aDualHash(structuralRaw)}`;

  // Content + structure payload (fixed numbers + full solution + exact graph connections)
  const valuePattern = sortedCells
    .map((c) => `${c.row},${c.col}:${c.given ? 'G' : 'H'}=${c.solution}`)
    .join('|');

  const fullRaw = `${structuralRaw}|vals=${valuePattern}`;
  const fingerprint = `fp_${fnv1aDualHash(fullRaw)}`;

  return {
    fingerprint,
    structuralSignature,
  };
}
