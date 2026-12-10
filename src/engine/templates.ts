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

const BASE_TEMPLATES: TopologyTemplate[] = [
  // === BEGINNER (5 equations, 10-12 cells — full board coverage with gentle numbers & depth <= 3) ===
  buildTemplate('dual_bridge_5', 'جسر مزدوج', 'beginner', 'easy', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 4 },
  ]),
  buildTemplate('butterfly_cross', 'تقاطع الفراشة', 'beginner', 'easy', [
    { axis: 'V', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'V', row: 1, col: 2 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 4 },
  ]),
  buildTemplate('double_t_5x5', 'شبكة المحورين', 'beginner', 'medium', [
    { axis: 'H', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 2 },
  ]),
  buildTemplate('twin_steps_5', 'السلالم المتصلة', 'beginner', 'medium', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 2 },
  ]),
  buildTemplate('ribbon_5x5', 'الشريط المتشابك', 'beginner', 'medium', [
    { axis: 'H', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'H', row: 4, col: 0 },
  ]),
  buildTemplate('frame_branch_5', 'إطار متفرع', 'beginner', 'easy', [
    { axis: 'V', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 4 },
  ]),

  // === EASY (5-6 equations, 11-14 cells — broader bridges & loops) ===
  buildTemplate('twin_pillar_chain', 'عمودان وسلسلة', 'easy', 'medium', [
    { axis: 'H', row: 1, col: 0 },
    { axis: 'H', row: 1, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'H', row: 2, col: 1 },
    { axis: 'V', row: 2, col: 2 },
  ]),
  buildTemplate('zigzag_5', 'مسار متعرج', 'easy', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 2 },
  ]),
  buildTemplate('bridge_wing_6', 'جسر الأجنحة', 'easy', 'medium', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'H', row: 2, col: 2 },
  ]),
  buildTemplate('hashtag_grid', 'شبكة متقاطعة', 'easy', 'hard', [
    { axis: 'H', row: 1, col: 0 },
    { axis: 'H', row: 1, col: 2 },
    { axis: 'H', row: 3, col: 0 },
    { axis: 'H', row: 3, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 2, col: 1 },
    { axis: 'V', row: 1, col: 3 },
  ]),

  // === MEDIUM (6-7 equations, 12-16 cells — closed loops & twin chains) ===
  buildTemplate('ladder_5', 'سلم المعادلات', 'medium', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'H', row: 2, col: 0 },
  ]),
  buildTemplate('offset_dual_loop', 'حلقة متداخلة', 'medium', 'hard', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 4 },
  ]),

  // === HARD (6-8 equations, coupled multi-loops) ===
  buildTemplate('figure_eight_h', 'عقدة مزدوجة', 'medium', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 4 },
  ]),
  buildTemplate('crown_web', 'شبكة التاج', 'hard', 'expert', [
    { axis: 'H', row: 0, col: 1 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'V', row: 2, col: 2 },
  ]),
  buildTemplate('dense_5x5_cross', 'شبكة خماسية', 'hard', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 1 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 3 },
  ]),
  buildTemplate('arch_6', 'القوس المتصل', 'hard', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 0, col: 4 },
    { axis: 'H', row: 2, col: 0 },
  ]),

  // === EXPERT (8-12 equations, full coupled lattices) ===
  buildTemplate('grand_lattice_3x3', 'الشبكة الكبرى', 'expert', 'expert', [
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
  buildTemplate('nexus_weave', 'نسيج المحاور', 'hard', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'H', row: 4, col: 2 },
    { axis: 'V', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'V', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 4 },
  ]),
  buildTemplate('fortress_8', 'الحصن الحسابي', 'hard', 'expert', [
    { axis: 'H', row: 1, col: 0 },
    { axis: 'H', row: 1, col: 2 },
    { axis: 'H', row: 3, col: 0 },
    { axis: 'H', row: 3, col: 2 },
    { axis: 'V', row: 0, col: 1 },
    { axis: 'V', row: 2, col: 1 },
    { axis: 'V', row: 0, col: 3 },
    { axis: 'V', row: 2, col: 3 },
  ]),
  buildTemplate('cascade_9', 'شلال العمليات', 'expert', 'expert', [
    { axis: 'H', row: 0, col: 0 },
    { axis: 'V', row: 0, col: 2 },
    { axis: 'H', row: 2, col: 0 },
    { axis: 'H', row: 2, col: 2 },
    { axis: 'V', row: 2, col: 0 },
    { axis: 'V', row: 2, col: 4 },
    { axis: 'H', row: 4, col: 0 },
    { axis: 'H', row: 4, col: 2 },
  ]),
];

// Add transposed geometric counterparts for asymmetric shapes so players see rich visual variety
const TRANSPOSED_IDS: Array<[string, string]> = [
  ['dual_bridge_5', 'جسر عمودي مزدوج'],
  ['butterfly_cross', 'فراشة عمودية'],
  ['double_t_5x5', 'محوران معكوسان'],
  ['twin_steps_5', 'سلالم أفقية'],
  ['ribbon_5x5', 'شريط صاعد'],
  ['frame_branch_5', 'إطار رأسي متفرع'],
  ['twin_pillar_chain', 'صفان وسلسلة عمودية'],
  ['zigzag_5', 'مسار رأسي متعرج'],
  ['bridge_wing_6', 'أجنحة عمودية'],
  ['hashtag_grid', 'شبكة رأسية متقاطعة'],
  ['ladder_5', 'سلم أفقي'],
  ['offset_dual_loop', 'حلقة رأسية متداخلة'],
  ['figure_eight_h', 'عقدة رأسية مزدوجة'],
  ['crown_web', 'شبكة التاج الرأسية'],
  ['dense_5x5_cross', 'شبكة خماسية معكوسة'],
  ['arch_6', 'القوس الرأسي'],
  ['nexus_weave', 'نسيج المحاور المعكوس'],
];

const ALL_TEMPLATES: TopologyTemplate[] = [
  ...BASE_TEMPLATES,
  ...TRANSPOSED_IDS.map(([id, nameAr]) => {
    const base = BASE_TEMPLATES.find((t) => t.id === id)!;
    return transposeTemplate(base, 'T', nameAr);
  }),
];

export function getTemplatesForDifficulty(difficulty: DifficultyLevel): TopologyTemplate[] {
  const rank = DIFFICULTY_ORDER[difficulty];
  return ALL_TEMPLATES.filter(
    (t) => DIFFICULTY_ORDER[t.minDifficulty] <= rank && rank <= DIFFICULTY_ORDER[t.maxDifficulty]
  );
}

export function getAllTemplates(): readonly TopologyTemplate[] {
  return ALL_TEMPLATES;
}
