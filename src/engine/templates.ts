import { createRng } from './prng';
import type { Coord, DifficultyLevel, EquationSpec, TopologyTemplate } from './types';

interface RawEqDef {
  axis: 'H' | 'V';
  row: number;
  col: number;
}

const DIFFICULTY_ORDER: Record<DifficultyLevel, number> = {
  beginner: 0,
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

function buildTemplate(
  id: string,
  nameAr: string,
  minDifficulty: DifficultyLevel,
  maxDifficulty: DifficultyLevel,
  eqDefs: RawEqDef[]
): TopologyTemplate {
  const coordKeyToIndex = new Map<string, number>();
  const coords: Coord[] = [];

  const getIndex = (row: number, col: number): number => {
    const key = `${row},${col}`;
    const existing = coordKeyToIndex.get(key);
    if (existing !== undefined) return existing;
    const idx = coords.length;
    coordKeyToIndex.set(key, idx);
    coords.push({ row, col });
    return idx;
  };

  const equations: EquationSpec[] = eqDefs.map((def, i) => {
    const cells: [number, number, number] =
      def.axis === 'H'
        ? [getIndex(def.row, def.col), getIndex(def.row, def.col + 1), getIndex(def.row, def.col + 2)]
        : [getIndex(def.row, def.col), getIndex(def.row + 1, def.col), getIndex(def.row + 2, def.col)];
    return {
      id: `${def.axis}${i}`,
      axis: def.axis,
      cellIndices: cells,
    };
  });

  // Normalize origin to (0,0)
  const minR = Math.min(...coords.map((c) => c.row));
  const minC = Math.min(...coords.map((c) => c.col));
  for (const c of coords) {
    c.row -= minR;
    c.col -= minC;
  }

  const rows = Math.max(...coords.map((c) => c.row)) + 1;
  const cols = Math.max(...coords.map((c) => c.col)) + 1;

  return {
    id,
    nameAr,
    minDifficulty,
    maxDifficulty,
    rows,
    cols,
    coords,
    equations,
  };
}

function transposeTemplate(t: TopologyTemplate, suffix: string, nameAr: string): TopologyTemplate {
  const raw: RawEqDef[] = t.equations.map((eq) => {
    const start = t.coords[eq.cellIndices[0]];
    return {
      axis: eq.axis === 'H' ? 'V' : 'H',
      row: start.col,
      col: start.row,
    };
  });
  return buildTemplate(`${t.id}_${suffix}`, nameAr, t.minDifficulty, t.maxDifficulty, raw);
}

/**
 * Horizontally mirrors a grid layout while preserving LTR horizontal and TTB vertical equation semantics,
 * shifting intersection roles (op1/op2/res) across the board.
 */
function mirrorHorizontalTemplate(
  t: TopologyTemplate,
  suffix: string,
  nameAr: string
): TopologyTemplate {
  const maxC = t.cols - 1;
  const raw: RawEqDef[] = t.equations.map((eq) => {
    const start = t.coords[eq.cellIndices[0]];
    if (eq.axis === 'H') {
      return {
        axis: 'H',
        row: start.row,
        col: maxC - (start.col + 2),
      };
    }
    return {
      axis: 'V',
      row: start.row,
      col: maxC - start.col,
    };
  });
  return buildTemplate(`${t.id}_${suffix}`, nameAr, t.minDifficulty, t.maxDifficulty, raw);
}

/**
 * Vertically mirrors a grid layout while preserving LTR/TTB equation direction.
 */
function mirrorVerticalTemplate(
  t: TopologyTemplate,
  suffix: string,
  nameAr: string
): TopologyTemplate {
  const maxR = t.rows - 1;
  const raw: RawEqDef[] = t.equations.map((eq) => {
    const start = t.coords[eq.cellIndices[0]];
    if (eq.axis === 'V') {
      return {
        axis: 'V',
        row: maxR - (start.row + 2),
        col: start.col,
      };
    }
    return {
      axis: 'H',
      row: maxR - start.row,
      col: start.col,
    };
  });
  return buildTemplate(`${t.id}_${suffix}`, nameAr, t.minDifficulty, t.maxDifficulty, raw);
}

function canonicalTemplateKey(t: TopologyTemplate): string {
  const eqs = t.equations
    .map((eq) => {
      const c0 = t.coords[eq.cellIndices[0]];
      return `${eq.axis}@${c0.row},${c0.col}`;
    })
    .sort()
    .join('|');
  return `${t.rows}x${t.cols}:${eqs}`;
}

/**
 * Computes maximum multiplicative exponent depth under both `mul` (leaf -> result)
 * and `div` (leaf -> root) so every template fits comfortably inside integer product bounds.
 */
function computeMaxChainWeight(t: TopologyTemplate): number {
  const n = t.coords.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    const ca = t.coords[a];
    const cb = t.coords[b];
    return ca.row + ca.col - (cb.row + cb.col);
  });

  // Forward weight (mul: res = op1 * op2)
  const fwdWeight = new Array<number>(n).fill(1);
  for (const idx of order) {
    for (const eq of t.equations) {
      if (eq.cellIndices[2] === idx) {
        const w = fwdWeight[eq.cellIndices[0]] + fwdWeight[eq.cellIndices[1]];
        if (w > fwdWeight[idx]) fwdWeight[idx] = w;
      }
    }
  }

  // Backward weight (div: op1 = op2 * res)
  const bwdWeight = new Array<number>(n).fill(1);
  for (let k = order.length - 1; k >= 0; k--) {
    const idx = order[k];
    for (const eq of t.equations) {
      if (eq.cellIndices[0] === idx) {
        const w = bwdWeight[eq.cellIndices[1]] + bwdWeight[eq.cellIndices[2]];
        if (w > bwdWeight[idx]) bwdWeight[idx] = w;
      }
    }
  }

  return Math.max(...fwdWeight, ...bwdWeight);
}

function isTemplateValid(t: TopologyTemplate, maxAllowedWeight: number): boolean {
  if (t.rows > 7 || t.cols > 7 || t.equations.length < 2) return false;

  // Check zero same-axis overlap >= 2 cells
  const eqCellSets = t.equations.map(
    (eq) => new Set(eq.cellIndices.map((idx) => `${t.coords[idx].row},${t.coords[idx].col}`))
  );
  for (let i = 0; i < t.equations.length; i++) {
    for (let j = i + 1; j < t.equations.length; j++) {
      if (t.equations[i].axis !== t.equations[j].axis) continue;
      let shared = 0;
      for (const k of eqCellSets[i]) {
        if (eqCellSets[j].has(k)) shared++;
      }
      if (shared >= 2) return false;
    }
  }

  // Connectivity check (single connected component)
  const adj = new Map<number, Set<number>>();
  for (let i = 0; i < t.coords.length; i++) adj.set(i, new Set());
  for (const eq of t.equations) {
    const [a, b, c] = eq.cellIndices;
    adj.get(a)!.add(b).add(c);
    adj.get(b)!.add(a).add(c);
    adj.get(c)!.add(a).add(b);
  }
  const visited = new Set<number>([0]);
  const queue = [0];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nxt of adj.get(cur)!) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }
  if (visited.size !== t.coords.length) return false;

  // Multiplication/division chain bound
  return computeMaxChainWeight(t) <= maxAllowedWeight;
}

const CURATED_TEMPLATES: TopologyTemplate[] = [
  // === BEGINNER (6–7 equations, crisp intersections on 5x5 / 5x6) ===
  buildTemplate('twin_frame_6', 'الإطار المزدوج', 'beginner', 'easy', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 4 },
  ]),
  buildTemplate('stepped_cross_6', 'التقاطع المتدرج', 'beginner', 'easy', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 1, col: 3 },
    { axis: 'H', row: 3, col: 2 },
  ]),
  buildTemplate('double_wing_7', 'الأجنحة السباعية', 'beginner', 'easy', [
    { axis: 'H', row: 1, col: 0 },
    { axis: 'H', row: 1, col: 2 },
    { axis: 'H', row: 3, col: 0 },
    { axis: 'H', row: 3, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 2, col: 1 },
    { axis: 'V', row: 1, col: 3 },
  ]),
  buildTemplate('arch_gate_7', 'بوابة القوس', 'beginner', 'easy', [
    { axis: 'H', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 4 },
  ]),

  // === EASY (7–9 equations, broader 5x5–6x6 loops) ===
  buildTemplate('windmill_8', 'طاحونة الأرقام', 'easy', 'medium', [
    { axis: 'H', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'H', row: 4, col: 0 },
  ]),
  buildTemplate('dual_tower_8', 'البرجان المتصلان', 'easy', 'medium', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 3 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'V', row: 0, col: 5 },
    { axis: 'H', row: 2, col: 1 },
    { axis: 'H', row: 2, col: 3 },
  ]),
  buildTemplate('ribbon_loop_9', 'حلقة الشريط', 'easy', 'medium', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'V', row: 0, col: 4 },
  ]),

  // === MEDIUM (9–12 equations, multi-loop 5x5–6x6 architectures) ===
  buildTemplate('grand_lattice_5x5', 'الشبكة المتكاملة', 'medium', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'V', row: 2, col: 4 },
  ]),
  buildTemplate('courtyard_10', 'ساحة المعادلات', 'medium', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 3 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 3 },
    { axis: 'H', row: 4, col: 1 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 5 },
  ]),
  buildTemplate('bastion_11', 'معقل التقاطعات', 'medium', 'hard', [
    { axis: 'H', row: 0, col: 1 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'H', row: 0, col: 3 },
  ]),

  // === HARD (12–15 equations, 6x6–7x7 rich webs) ===
  buildTemplate('citadel_13', 'قلعة الحساب', 'hard', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'H', row: 4, col: 4 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'V', row: 2, col: 6 },
  ]),
  buildTemplate('mosaic_14', 'فسيفساء المحاور', 'hard', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 4 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 4 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'V', row: 0, col: 6 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 4 },
  ]),

  // === EXPERT (16–19 equations, 7x7 high-density crosswords) ===
  buildTemplate('imperial_web_17', 'الشبكة الإمبراطورية', 'expert', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 4 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'H', row: 4, col: 4 },
    { axis: 'H', row: 6, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'V', row: 4, col: 4 },
  ]),
  buildTemplate('sovereign_grid_18', 'المصفوفة الكبرى', 'expert', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 2 },
    { axis: 'H', row: 0, col: 4 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'H', row: 4, col: 4 },
    { axis: 'H', row: 6, col: 0 },
    { axis: 'H', row: 6, col: 4 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 4, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'V', row: 4, col: 4 },
  ]),
  buildTemplate('crown_citadel_16', 'تاج القلعة', 'expert', 'expert', [
    { axis: 'H', row: 0, col: 1 },
    { axis: 'H', row: 0, col: 3 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 4 },
    { axis: 'H', row: 6, col: 1 },
    { axis: 'H', row: 6, col: 3 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'V', row: 0, col: 5 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 6 },
    { axis: 'V', row: 4, col: 1 },
    { axis: 'V', row: 4, col: 5 },
  ]),
];

interface ProceduralSpec {
  idPrefix: string;
  minDifficulty: DifficultyLevel;
  maxDifficulty: DifficultyLevel;
  rows: number;
  cols: number;
  targetEquations: number;
  targetEquationVariants?: number[];
  maxWeight: number;
  count: number;
  namesAr: string[];
}

const PROCEDURAL_SPECS: ProceduralSpec[] = [
  {
    idPrefix: 'proc_beg',
    minDifficulty: 'beginner',
    maxDifficulty: 'beginner',
    rows: 5,
    cols: 6,
    targetEquations: 7,
    targetEquationVariants: [6, 7],
    maxWeight: 4,
    count: 8,
    namesAr: [
      'متاهة البداية',
      'معبر الأرقام',
      'سلسلة التوازن',
      'عقدة الوضوح',
      'نسيج خطوة',
      'ممر التقاطع',
      'مفتاح البساطة',
      'لوحة البدايات',
    ],
  },
  {
    idPrefix: 'proc_easy',
    minDifficulty: 'easy',
    maxDifficulty: 'easy',
    rows: 6,
    cols: 6,
    targetEquations: 8,
    targetEquationVariants: [7, 8, 9],
    maxWeight: 5,
    count: 9,
    namesAr: [
      'شبكة المروج',
      'مضلع متشابك',
      'حلقات سلسة',
      'تدرج الأفق',
      'محور الترابط',
      'جسر الأبعاد',
      'مدار العمليات',
      'نقطة الوصل',
      'رسم متناغم',
    ],
  },
  {
    idPrefix: 'proc_med',
    minDifficulty: 'medium',
    maxDifficulty: 'medium',
    rows: 6,
    cols: 6,
    targetEquations: 10,
    targetEquationVariants: [9, 10, 11],
    maxWeight: 5,
    count: 10,
    namesAr: [
      'دوامة الذكاء',
      'شبكة الصياغة',
      'تقاطع الأوتار',
      'مرآة المنطق',
      'بناء متماسك',
      'عقد متقابلة',
      'مسار الدقة',
      'لوح التوازن',
      'هندسة الأعداد',
      'نسيج وسطى',
    ],
  },
  {
    idPrefix: 'proc_hard',
    minDifficulty: 'hard',
    maxDifficulty: 'hard',
    rows: 7,
    cols: 7,
    targetEquations: 13,
    targetEquationVariants: [12, 13, 14, 15],
    maxWeight: 6,
    count: 10,
    namesAr: [
      'تشابك النخبة',
      'برج التحدي',
      'حصن المعادلات',
      'نسق معقد',
      'مخطط الرماية',
      'محور الاستنتاج',
      'فسيفساء صلبة',
      'مفترق الطرق',
      'مدارات متداخلة',
      'هندسة التحدي',
    ],
  },
  {
    idPrefix: 'proc_exp',
    minDifficulty: 'expert',
    maxDifficulty: 'expert',
    rows: 7,
    cols: 7,
    targetEquations: 17,
    targetEquationVariants: [15, 16, 17, 18],
    maxWeight: 6,
    count: 10,
    namesAr: [
      'هرم الخبراء',
      'شبكة العباقرة',
      'عقدة الاحتراف',
      'ملحمة الأرقام',
      'نسيج القمة',
      'متاهة الإتقان',
      'لوحة التميز',
      'تاج الاستنتاج',
      'مصفوفة العمق',
      'ذروة المنطق',
    ],
  },
];

function eqCells(def: RawEqDef): [string, string, string] {
  if (def.axis === 'H') {
    return [
      `${def.row},${def.col}`,
      `${def.row},${def.col + 1}`,
      `${def.row},${def.col + 2}`,
    ];
  }
  return [
    `${def.row},${def.col}`,
    `${def.row + 1},${def.col}`,
    `${def.row + 2},${def.col}`,
  ];
}

function synthesizeSingleProcedural(
  spec: ProceduralSpec,
  index: number,
  seed: number,
  existingKeys: Set<string>
): TopologyTemplate | null {
  const rng = createRng(seed);
  const allSlots: RawEqDef[] = [];

  for (let r = 0; r < spec.rows; r++) {
    for (let c = 0; c <= spec.cols - 3; c++) {
      allSlots.push({ axis: 'H', row: r, col: c });
    }
  }
  for (let r = 0; r <= spec.rows - 3; r++) {
    for (let c = 0; c < spec.cols; c++) {
      allSlots.push({ axis: 'V', row: r, col: c });
    }
  }

  // Pick a balanced starting slot near upper/center or edges based on index parity
  const starters = allSlots.filter((s) =>
    index % 2 === 0
      ? s.axis === 'H' && s.row <= Math.floor(spec.rows / 2) && s.col <= Math.floor(spec.cols / 2)
      : s.axis === 'V' && s.row <= Math.floor(spec.rows / 2) && s.col <= Math.floor(spec.cols / 2)
  );
  const first = rng.pick(starters.length > 0 ? starters : allSlots);
  const chosen: RawEqDef[] = [first];
  const cellUsage = new Map<string, number>();
  const slotKeys = new Map<RawEqDef, [string, string, string]>();

  for (const s of allSlots) slotKeys.set(s, eqCells(s));

  const addEq = (eq: RawEqDef) => {
    for (const k of slotKeys.get(eq)!) {
      cellUsage.set(k, (cellUsage.get(k) ?? 0) + 1);
    }
  };
  addEq(first);

  const isLegalCandidate = (cand: RawEqDef): { ok: boolean; score: number } => {
    const keys = slotKeys.get(cand)!;
    const keySet = new Set(keys);

    let sharedCells = 0;
    let perpCrossings = 0;
    let sameAxisOverlap = false;
    let adjacentClumpPenalty = 0;

    for (const prev of chosen) {
      const pKeys = slotKeys.get(prev)!;
      let sharedWithPrev = 0;
      for (const pk of pKeys) {
        if (keySet.has(pk)) sharedWithPrev++;
      }

      if (prev.axis === cand.axis) {
        if (sharedWithPrev >= 2) {
          sameAxisOverlap = true;
          break;
        }
        // Check adjacent parallel stacking at exact same span (clumped wall look)
        if (cand.axis === 'H' && Math.abs(cand.row - prev.row) === 1 && cand.col === prev.col) {
          adjacentClumpPenalty += 12;
        } else if (
          cand.axis === 'V' &&
          Math.abs(cand.col - prev.col) === 1 &&
          cand.row === prev.row
        ) {
          adjacentClumpPenalty += 12;
        } else if (cand.axis === 'H' && Math.abs(cand.row - prev.row) === 1 && Math.abs(cand.col - prev.col) === 1) {
          adjacentClumpPenalty += 3;
        } else if (cand.axis === 'V' && Math.abs(cand.col - prev.col) === 1 && Math.abs(cand.row - prev.row) === 1) {
          adjacentClumpPenalty += 3;
        }
      } else if (sharedWithPrev >= 1) {
        perpCrossings += sharedWithPrev;
      }

      sharedCells += sharedWithPrev;
    }

    if (sameAxisOverlap || sharedCells === 0) return { ok: false, score: -Infinity };

    // Avoid over-crowded 3-way overlaps on one cell (can't happen with H+V anyway, since max degree is 2 for H+V if no collinear overlap)
    // Prefer loop closures (touching >= 2 existing equations) and perpendicular crossings
    const hCount = chosen.filter((e) => e.axis === 'H').length;
    const vCount = chosen.length - hCount;
    const axisBalanceBonus =
      (cand.axis === 'H' && hCount < vCount) || (cand.axis === 'V' && vCount < hCount) ? 5 : 0;

    // Bonus for hitting unused cells vs loop closing
    let newlyCovered = 0;
    let loopTouches = 0;
    for (const k of keys) {
      if ((cellUsage.get(k) ?? 0) > 0) loopTouches++;
      else newlyCovered++;
    }

    const loopBonus = loopTouches >= 2 ? 9 : 0;
    const perpBonus = perpCrossings > 0 ? 4 : 0;
    const score =
      loopBonus +
      perpBonus +
      axisBalanceBonus +
      newlyCovered * 1.5 -
      adjacentClumpPenalty +
      rng.next() * 2.5;

    return { ok: true, score };
  };

  const goalEquations = spec.targetEquationVariants
    ? spec.targetEquationVariants[index % spec.targetEquationVariants.length]
    : spec.targetEquations;

  while (chosen.length < goalEquations) {
    let bestPool: { eq: RawEqDef; score: number }[] = [];
    for (const cand of allSlots) {
      if (chosen.includes(cand)) continue;
      const check = isLegalCandidate(cand);
      if (!check.ok) continue;

      // Test tentatively if adding keeps chain weight valid
      const tentative = buildTemplate(
        'tmp',
        'tmp',
        spec.minDifficulty,
        spec.maxDifficulty,
        [...chosen, cand]
      );
      if (computeMaxChainWeight(tentative) > spec.maxWeight) continue;

      bestPool.push({ eq: cand, score: check.score });
    }

    if (bestPool.length === 0) break;
    bestPool.sort((a, b) => b.score - a.score);
    const pickTop = bestPool.slice(0, Math.min(bestPool.length, 3));
    const selected = rng.pick(pickTop).eq;
    chosen.push(selected);
    addEq(selected);
  }

  if (chosen.length < goalEquations) return null;

  const hCount = chosen.filter((e) => e.axis === 'H').length;
  const vCount = chosen.length - hCount;
  if (Math.min(hCount, vCount) < Math.max(2, Math.floor(chosen.length * 0.3))) {
    return null;
  }

  const candidate = buildTemplate(
    `${spec.idPrefix}_${index}`,
    spec.namesAr[index % spec.namesAr.length],
    spec.minDifficulty,
    spec.maxDifficulty,
    chosen
  );

  if (!isTemplateValid(candidate, spec.maxWeight)) return null;
  const key = canonicalTemplateKey(candidate);
  if (existingKeys.has(key)) return null;
  return candidate;
}

function buildAllTemplates(): TopologyTemplate[] {
  const result: TopologyTemplate[] = [];
  const seenKeys = new Set<string>();

  const tryAdd = (t: TopologyTemplate, maxWeight: number) => {
    const key = canonicalTemplateKey(t);
    if (seenKeys.has(key)) return;
    if (!isTemplateValid(t, maxWeight)) return;
    seenKeys.add(key);
    result.push(t);
  };

  // 1. Add curated templates and selective mirrored/transposed counterparts
  const curatedMaxWeight: Record<DifficultyLevel, number> = {
    beginner: 4,
    easy: 5,
    medium: 5,
    hard: 6,
    expert: 6,
  };

  for (const base of CURATED_TEMPLATES) {
    const mw = curatedMaxWeight[base.maxDifficulty];
    tryAdd(base, mw);
    tryAdd(transposeTemplate(base, 'T', `${base.nameAr} (معكوس)`), mw);
    tryAdd(mirrorHorizontalTemplate(base, 'MH', `${base.nameAr} (متناظر)`), mw);
    if (base.minDifficulty === 'hard' || base.minDifficulty === 'expert') {
      tryAdd(mirrorVerticalTemplate(base, 'MV', `${base.nameAr} (مقلوب)`), mw);
    }
  }

  // 2. Add rich procedural crossword topologies for every tier
  for (const spec of PROCEDURAL_SPECS) {
    let added = 0;
    let seedCursor = 101;
    while (added < spec.count && seedCursor < 6000) {
      seedCursor += 37;
      const tpl = synthesizeSingleProcedural(
        spec,
        added,
        (seedCursor * 2654435761 + spec.targetEquations * 97) >>> 0,
        seenKeys
      );
      if (tpl) {
        seenKeys.add(canonicalTemplateKey(tpl));
        result.push(tpl);
        added++;
      }
    }
  }

  return result;
}

const ALL_TEMPLATES: TopologyTemplate[] = buildAllTemplates();

export function getTemplatesForDifficulty(difficulty: DifficultyLevel): TopologyTemplate[] {
  const rank = DIFFICULTY_ORDER[difficulty];
  return ALL_TEMPLATES.filter(
    (t) => DIFFICULTY_ORDER[t.minDifficulty] <= rank && rank <= DIFFICULTY_ORDER[t.maxDifficulty]
  );
}

export function getAllTemplates(): readonly TopologyTemplate[] {
  return ALL_TEMPLATES;
}
