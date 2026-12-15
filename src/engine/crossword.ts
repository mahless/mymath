import {
  ARABIC_EQUIVALENT_CHAR_GROUPS,
  areEquivalentArabicChars,
  CROSSWORD_LEXICON,
  normalizeArabicKeyboardChar,
  resolveCrosswordCharForCell,
} from './crosswordLexicon';
export {
  ARABIC_EQUIVALENT_CHAR_GROUPS,
  areEquivalentArabicChars,
  normalizeArabicKeyboardChar,
  resolveCrosswordCharForCell,
};
import { createRng, hashStringToSeed, type SeededRng } from './prng';
import type {
  CrosswordCell,
  CrosswordDirection,
  CrosswordGenerationResult,
  CrosswordLexiconEntry,
  CrosswordProgressCheck,
  CrosswordPuzzle,
  CrosswordWordSlot,
  DifficultyLevel,
} from './types';

export interface CrosswordDifficultyConfig {
  labelAr: string;
  subtitleAr: string;
  hintAllowance: number;
  multiplier: number;
  minIntersections: number;
  preferredTiers: Record<'common' | 'standard' | 'advanced', number>;
  preferredClueLevels: (1 | 2 | 3)[];
  minTierScore: number;
  maxAttempts: number;
}

export const CROSSWORD_DIFFICULTY_META: Record<DifficultyLevel, CrosswordDifficultyConfig> = {
  beginner: {
    labelAr: 'مبتدئ',
    subtitleAr: 'شبكات 5×5 · كلمات يومية شائعة وتلميحات مباشرة',
    hintAllowance: 3,
    multiplier: 1.0,
    minIntersections: 4,
    preferredTiers: { common: 12, standard: 2, advanced: 0 },
    preferredClueLevels: [1, 2],
    minTierScore: 0,
    maxAttempts: 45,
  },
  easy: {
    labelAr: 'سهل',
    subtitleAr: 'شبكات 6×6 · مفردات عربية واضحة وتقاطعات متوازنة',
    hintAllowance: 3,
    multiplier: 1.35,
    minIntersections: 5,
    preferredTiers: { common: 10, standard: 5, advanced: 1 },
    preferredClueLevels: [1, 2],
    minTierScore: 0.05,
    maxAttempts: 55,
  },
  medium: {
    labelAr: 'متوسط',
    subtitleAr: 'شبكات 6×6 و 7×7 · كلمات متنوعة وتلميحات ثقافية',
    hintAllowance: 2,
    multiplier: 1.75,
    minIntersections: 10,
    preferredTiers: { common: 6, standard: 9, advanced: 3 },
    preferredClueLevels: [2, 1, 3],
    minTierScore: 0.14,
    maxAttempts: 65,
  },
  hard: {
    labelAr: 'صعب',
    subtitleAr: 'شبكات 7×7 و 8×8 · مفردات أعمق وتقاطعات كثيفة',
    hintAllowance: 2,
    multiplier: 2.3,
    minIntersections: 12,
    preferredTiers: { common: 3, standard: 10, advanced: 8 },
    preferredClueLevels: [2, 3, 1],
    minTierScore: 0.24,
    maxAttempts: 75,
  },
  expert: {
    labelAr: 'خبير',
    subtitleAr: 'شبكات 8×8 و 9×9 · مفردات رفيعة وتلميحات ذهنية متقدمة',
    hintAllowance: 1,
    multiplier: 3.0,
    minIntersections: 16,
    preferredTiers: { common: 1, standard: 8, advanced: 14 },
    preferredClueLevels: [3, 2, 1],
    minTierScore: 0.34,
    maxAttempts: 90,
  },
};

export interface CrosswordTemplateMask {
  id: string;
  nameAr: string;
  difficulties: DifficultyLevel[];
  grid: string[]; // '.' for white cell, '#' for black cell
}

// Geometrically & CSP-verified symmetric masks: every contiguous run is 3..7 letters, single connected component
export const CROSSWORD_BASE_TEMPLATES: readonly CrosswordTemplateMask[] = [
  // ---------- 5x5 (Beginner / Easy) ----------
  {
    id: 'cw_5_pillars',
    nameAr: 'أركان 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '.....',
      '.#.#.',
      '.....',
      '.#.#.',
      '.....',
    ],
  },
  {
    id: 'cw_5_diagonal',
    nameAr: 'قطري 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '....#',
      '.#.#.',
      '.....',
      '.#.#.',
      '#....',
    ],
  },
  {
    id: 'cw_5_cross',
    nameAr: 'صليب 5×5',
    difficulties: ['beginner'],
    grid: [
      '#.#.#',
      '.....',
      '#...#',
      '.....',
      '#.#.#',
    ],
  },
  {
    id: 'cw_5_wings',
    nameAr: 'أجنحة 5×5',
    difficulties: ['beginner'],
    grid: [
      '.....',
      '##.#.',
      '.....',
      '.#.##',
      '.....',
    ],
  },
  {
    id: 'cw_5_corners',
    nameAr: 'زوايا 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '#....',
      '.#.#.',
      '.....',
      '.#.#.',
      '....#',
    ],
  },
  {
    id: 'cw_5_bridge',
    nameAr: 'جسر 5×5',
    difficulties: ['beginner'],
    grid: [
      '.....',
      '.###.',
      '.....',
      '.###.',
      '.....',
    ],
  },
  {
    id: 'cw_5_frame',
    nameAr: 'إطار 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '.....',
      '.#.##',
      '.....',
      '##.#.',
      '.....',
    ],
  },
  {
    id: 'cw_5_steps',
    nameAr: 'درج 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '...#.',
      '.#.#.',
      '.....',
      '.#.#.',
      '.#...',
    ],
  },
  {
    id: 'cw_5_tower',
    nameAr: 'برج 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '....#',
      '.##.#',
      '.....',
      '#.##.',
      '#....',
    ],
  },
  {
    id: 'cw_5_gate',
    nameAr: 'بوابة 5×5',
    difficulties: ['beginner', 'easy'],
    grid: [
      '.....',
      '#...#',
      '.....',
      '#...#',
      '.....',
    ],
  },
  // ---------- 6x6 (Easy / Medium) ----------
  {
    id: 'cw_6_crest',
    nameAr: 'قمة 6×6',
    difficulties: ['easy', 'medium'],
    grid: [
      '#.#.#.',
      '......',
      '....#.',
      '.#....',
      '......',
      '.#.#.#',
    ],
  },
  {
    id: 'cw_6_ribbon',
    nameAr: 'شريط 6×6',
    difficulties: ['easy', 'medium'],
    grid: [
      '....#.',
      '##....',
      '#.....',
      '.....#',
      '....##',
      '.#....',
    ],
  },
  {
    id: 'cw_6_mosaic',
    nameAr: 'فسيفساء 6×6',
    difficulties: ['easy', 'medium'],
    grid: [
      '......',
      '#.#.##',
      '#....#',
      '#....#',
      '##.#.#',
      '......',
    ],
  },
  {
    id: 'cw_6_steps',
    nameAr: 'مدرج 6×6',
    difficulties: ['easy', 'medium'],
    grid: [
      '....#.',
      '.##...',
      '....#.',
      '.#....',
      '...##.',
      '.#....',
    ],
  },
  {
    id: 'cw_6_courtyard',
    nameAr: 'فناء 6×6',
    difficulties: ['easy', 'medium'],
    grid: [
      '#.#...',
      '....#.',
      '#...#.',
      '.#...#',
      '.#....',
      '...#.#',
    ],
  },
  {
    id: 'cw_6_lantern',
    nameAr: 'قنديل 6×6',
    difficulties: ['easy'],
    grid: [
      '.#....',
      '...#.#',
      '.#....',
      '....#.',
      '#.#...',
      '....#.',
    ],
  },
  {
    id: 'cw_6_oasis',
    nameAr: 'واحة 6×6',
    difficulties: ['easy'],
    grid: [
      '......',
      '.#.##.',
      '....#.',
      '.#....',
      '.##.#.',
      '......',
    ],
  },
  // ---------- 7x7 (Medium / Hard) ----------
  {
    id: 'cw_7_diamond',
    nameAr: 'ماسة 7×7',
    difficulties: ['medium', 'hard'],
    grid: [
      '.##....',
      '.....##',
      '.##....',
      '.#.#.#.',
      '....##.',
      '##.....',
      '....##.',
    ],
  },
  {
    id: 'cw_7_classic',
    nameAr: 'كلاسيكي 7×7',
    difficulties: ['medium', 'hard'],
    grid: [
      '....#.#',
      '.#.#...',
      '.#.##.#',
      '.......',
      '#.##.#.',
      '...#.#.',
      '#.#....',
    ],
  },
  {
    id: 'cw_7_castle',
    nameAr: 'حصن 7×7',
    difficulties: ['medium', 'hard'],
    grid: [
      '.###...',
      '.#...##',
      '...#...',
      '.#...#.',
      '...#...',
      '##...#.',
      '...###.',
    ],
  },
  {
    id: 'cw_7_towers',
    nameAr: 'أبراج 7×7',
    difficulties: ['medium', 'hard'],
    grid: [
      '.....##',
      '#.##...',
      '...#.##',
      '#.....#',
      '##.#...',
      '...##.#',
      '##.....',
    ],
  },
  {
    id: 'cw_7_portal',
    nameAr: 'بوابة 7×7',
    difficulties: ['medium', 'hard'],
    grid: [
      '###....',
      '.....##',
      '.##....',
      '.##.##.',
      '....##.',
      '##.....',
      '....###',
    ],
  },
  {
    id: 'cw_7_weave',
    nameAr: 'نسيج 7×7',
    difficulties: ['medium', 'hard'],
    grid: [
      '...#...',
      '.#.#.#.',
      '.......',
      '###.###',
      '.......',
      '.#.#.#.',
      '...#...',
    ],
  },
  // ---------- 8x8 (Hard / Expert) ----------
  {
    id: 'cw_8_gate',
    nameAr: 'بوابة 8×8',
    difficulties: ['hard', 'expert'],
    grid: [
      '##.##.##',
      '......#.',
      '##.#....',
      '#....##.',
      '.##....#',
      '....#.##',
      '.#......',
      '##.##.##',
    ],
  },
  {
    id: 'cw_8_cascade',
    nameAr: 'شلال 8×8',
    difficulties: ['hard', 'expert'],
    grid: [
      '#....##.',
      '....#...',
      '#...###.',
      '.....##.',
      '.##.....',
      '.###...#',
      '...#....',
      '.##....#',
    ],
  },
  {
    id: 'cw_8_citadel',
    nameAr: 'قلعة 8×8',
    difficulties: ['hard', 'expert'],
    grid: [
      '#....#.#',
      '#.##....',
      '...#.#.#',
      '.#....#.',
      '.#....#.',
      '#.#.#...',
      '....##.#',
      '#.#....#',
    ],
  },
  {
    id: 'cw_8_arch',
    nameAr: 'قوس 8×8',
    difficulties: ['hard', 'expert'],
    grid: [
      '....#.##',
      '#.#.#.#.',
      '#.#.#...',
      '......#.',
      '.#......',
      '...#.#.#',
      '.#.#.#.#',
      '##.#....',
    ],
  },
  {
    id: 'cw_8_lattice',
    nameAr: 'شرفة 8×8',
    difficulties: ['hard', 'expert'],
    grid: [
      '###.....',
      '....#.#.',
      '.##.#...',
      '.....###',
      '###.....',
      '...#.##.',
      '.#.#....',
      '.....###',
    ],
  },
  {
    id: 'cw_8_palace',
    nameAr: 'قصر 8×8',
    difficulties: ['hard', 'expert'],
    grid: [
      '.....##.',
      '.##...#.',
      '.##.....',
      '...#...#',
      '#...#...',
      '.....##.',
      '.#...##.',
      '.##.....',
    ],
  },
  // ---------- 9x9 (Expert) ----------
  {
    id: 'cw_9_grand',
    nameAr: 'كبرى 9×9',
    difficulties: ['expert'],
    grid: [
      '...#.#...',
      '#.....##.',
      '...#...#.',
      '#.#.#....',
      '.#.....#.',
      '....#.#.#',
      '.#...#...',
      '.##.....#',
      '...#.#...',
    ],
  },
  {
    id: 'cw_9_horizon',
    nameAr: 'أفق 9×9',
    difficulties: ['expert'],
    grid: [
      '#.##.....',
      '#...###.#',
      '...##.#.#',
      '.#.##....',
      '.#.....#.',
      '....##.#.',
      '#.#.##...',
      '#.###...#',
      '.....##.#',
    ],
  },
  {
    id: 'cw_9_oasis',
    nameAr: 'واحة كبرى 9×9',
    difficulties: ['expert'],
    grid: [
      '....#...#',
      '#.#.#.##.',
      '......##.',
      '##.#.#...',
      '.#.....#.',
      '...#.#.##',
      '.##......',
      '.##.#.#.#',
      '#...#....',
    ],
  },
  {
    id: 'cw_9_crown',
    nameAr: 'تاج 9×9',
    difficulties: ['expert'],
    grid: [
      '...#...#.',
      '#.##.#.#.',
      '.....#...',
      '###.##.#.',
      '##.....##',
      '.#.##.###',
      '...#.....',
      '.#.#.##.#',
      '.#...#...',
    ],
  },
  {
    id: 'cw_9_courtyard',
    nameAr: 'رواق 9×9',
    difficulties: ['expert'],
    grid: [
      '###....#.',
      '##...###.',
      '.#.......',
      '.#.#.##.#',
      '....#....',
      '#.##.#.#.',
      '.......#.',
      '.###...##',
      '.#....###',
    ],
  },
  {
    id: 'cw_9_star',
    nameAr: 'نجمة 9×9',
    difficulties: ['expert'],
    grid: [
      '.#.....#.',
      '...#.#.#.',
      '.....#...',
      '#.##.....',
      '...###...',
      '.....##.#',
      '...#.....',
      '.#.#.#...',
      '.#.....#.',
    ],
  },
  {
    id: 'cw_9_ribbon',
    nameAr: 'طوق 9×9',
    difficulties: ['expert'],
    grid: [
      '#.#......',
      '.....##.#',
      '#....##.#',
      '....##...',
      '.#.....#.',
      '...##....',
      '#.##....#',
      '#.##.....',
      '......#.#',
    ],
  },
];

interface RawSlot {
  id: string;
  direction: CrosswordDirection;
  startRow: number;
  startCol: number;
  length: number;
  clueNumber: number;
  cellIndices: number[];
}

export interface ParsedMaskInfo {
  id: string;
  nameAr: string;
  rows: number;
  cols: number;
  grid: string[];
  slots: RawSlot[];
  intersections: { slotA: number; posA: number; slotB: number; posB: number }[];
  cellToClueNumber: Map<number, number>;
  cellToAcrossId: Map<number, string>;
  cellToDownId: Map<number, string>;
  whiteCellCount: number;
  structuralSignature: string;
}

function rotateGrid90(grid: string[]): string[] {
  const rows = grid.length;
  const cols = grid[0].length;
  const out: string[] = [];
  for (let c = 0; c < cols; c++) {
    let rowStr = '';
    for (let r = rows - 1; r >= 0; r--) {
      rowStr += grid[r][c];
    }
    out.push(rowStr);
  }
  return out;
}

function flipGridHorizontal(grid: string[]): string[] {
  return grid.map((row) => Array.from(row).reverse().join(''));
}

function flipGridVertical(grid: string[]): string[] {
  return [...grid].reverse();
}

export function validateMaskGeometry(grid: string[]): boolean {
  const rows = grid.length;
  if (rows < 5) return false;
  const cols = grid[0]?.length ?? 0;
  if (cols < 5) return false;
  for (const row of grid) {
    if (row.length !== cols) return false;
  }

  let whiteCount = 0;
  let firstWhite: [number, number] | null = null;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '.') {
        whiteCount++;
        if (!firstWhite) firstWhite = [r, c];

        // Check horizontal run length if this is start or isolated
        const leftBlack = c === 0 || grid[r][c - 1] === '#';
        if (leftBlack) {
          let hLen = 0;
          while (c + hLen < cols && grid[r][c + hLen] === '.') hLen++;
          if (hLen === 2) return false; // 2-letter horizontal runs disallowed
        }

        // Check vertical run length
        const topBlack = r === 0 || grid[r - 1][c] === '#';
        if (topBlack) {
          let vLen = 0;
          while (r + vLen < rows && grid[r + vLen][c] === '.') vLen++;
          if (vLen === 2) return false; // 2-letter vertical runs disallowed
        }

        // Every white cell must belong to at least one run >= 3
        let hSpan = 1;
        let cc = c - 1;
        while (cc >= 0 && grid[r][cc] === '.') {
          hSpan++;
          cc--;
        }
        cc = c + 1;
        while (cc < cols && grid[r][cc] === '.') {
          hSpan++;
          cc++;
        }

        let vSpan = 1;
        let rr = r - 1;
        while (rr >= 0 && grid[rr][c] === '.') {
          vSpan++;
          rr--;
        }
        rr = r + 1;
        while (rr < rows && grid[rr][c] === '.') {
          vSpan++;
          rr++;
        }

        if (hSpan < 3 && vSpan < 3) return false;
      }
    }
  }

  if (!firstWhite || whiteCount < 9) return false;

  // BFS connectivity check across all white cells
  const visited = new Set<string>();
  const queue: [number, number][] = [firstWhite];
  visited.add(`${firstWhite[0]},${firstWhite[1]}`);

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === '.') {
        const key = `${nr},${nc}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push([nr, nc]);
        }
      }
    }
  }

  return visited.size === whiteCount;
}

export function parseMaskInfo(id: string, nameAr: string, grid: string[]): ParsedMaskInfo {
  const rows = grid.length;
  const cols = grid[0].length;
  const slots: RawSlot[] = [];
  const cellToClueNumber = new Map<number, number>();
  const cellToAcrossId = new Map<number, string>();
  const cellToDownId = new Map<number, string>();

  let nextNumber = 1;
  let whiteCellCount = 0;

  // Iterate RTL visual top-to-bottom, right-to-left (col=0 is rightmost in dir="rtl")
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '.') continue;
      whiteCellCount++;

      const idx = r * cols + c;
      const startsAcross =
        (c === 0 || grid[r][c - 1] === '#') &&
        c + 2 < cols &&
        grid[r][c + 1] === '.' &&
        grid[r][c + 2] === '.';
      const startsDown =
        (r === 0 || grid[r - 1][c] === '#') &&
        r + 2 < rows &&
        grid[r + 1][c] === '.' &&
        grid[r + 2][c] === '.';

      if (startsAcross || startsDown) {
        const num = nextNumber++;
        cellToClueNumber.set(idx, num);

        if (startsAcross) {
          const cellIndices: number[] = [];
          let len = 0;
          while (c + len < cols && grid[r][c + len] === '.') {
            const cIdx = r * cols + (c + len);
            cellIndices.push(cIdx);
            len++;
          }
          const slotId = `A${num}`;
          for (const cIdx of cellIndices) cellToAcrossId.set(cIdx, slotId);
          slots.push({
            id: slotId,
            direction: 'across',
            startRow: r,
            startCol: c,
            length: len,
            clueNumber: num,
            cellIndices,
          });
        }

        if (startsDown) {
          const cellIndices: number[] = [];
          let len = 0;
          while (r + len < rows && grid[r + len][c] === '.') {
            const cIdx = (r + len) * cols + c;
            cellIndices.push(cIdx);
            len++;
          }
          const slotId = `D${num}`;
          for (const cIdx of cellIndices) cellToDownId.set(cIdx, slotId);
          slots.push({
            id: slotId,
            direction: 'down',
            startRow: r,
            startCol: c,
            length: len,
            clueNumber: num,
            cellIndices,
          });
        }
      }
    }
  }

  // Compute all pairwise intersections between slots
  const intersections: { slotA: number; posA: number; slotB: number; posB: number }[] = [];
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      for (let pa = 0; pa < a.cellIndices.length; pa++) {
        const pb = b.cellIndices.indexOf(a.cellIndices[pa]);
        if (pb !== -1) {
          intersections.push({ slotA: i, posA: pa, slotB: j, posB: pb });
        }
      }
    }
  }

  const structuralSignature = `${rows}x${cols}:${grid.join('/')}`;
  return {
    id,
    nameAr,
    rows,
    cols,
    grid,
    slots,
    intersections,
    cellToClueNumber,
    cellToAcrossId,
    cellToDownId,
    whiteCellCount,
    structuralSignature,
  };
}

// Expand base templates with unique geometric symmetries (rotations & flips)
interface TemplatePoolEntry {
  baseId: string;
  difficulties: DifficultyLevel[];
  info: ParsedMaskInfo;
}

function buildProceduralCrosswordTemplates(): {
  id: string;
  nameAr: string;
  difficulties: DifficultyLevel[];
  grid: string[];
}[] {
  const specs: {
    size: number;
    difficulties: DifficultyLevel[];
    label: string;
    targetCount: number;
    minWhiteRatio: number;
    maxWhiteRatio: number;
    minIntersections: number;
    minSlots: number;
    maxSevenRuns: number;
  }[] = [
    { size: 5, difficulties: ['beginner', 'easy'], label: 'مبتكر 5×5', targetCount: 6, minWhiteRatio: 0.68, maxWhiteRatio: 0.84, minIntersections: 5, minSlots: 6, maxSevenRuns: 0 },
    { size: 6, difficulties: ['easy', 'medium'], label: 'مبتكر 6×6', targetCount: 6, minWhiteRatio: 0.66, maxWhiteRatio: 0.82, minIntersections: 8, minSlots: 7, maxSevenRuns: 0 },
    { size: 7, difficulties: ['medium', 'hard'], label: 'مبتكر 7×7', targetCount: 7, minWhiteRatio: 0.63, maxWhiteRatio: 0.78, minIntersections: 10, minSlots: 9, maxSevenRuns: 2 },
    { size: 8, difficulties: ['hard', 'expert'], label: 'مبتكر 8×8', targetCount: 6, minWhiteRatio: 0.60, maxWhiteRatio: 0.76, minIntersections: 12, minSlots: 10, maxSevenRuns: 2 },
    { size: 9, difficulties: ['expert'], label: 'مبتكر 9×9', targetCount: 6, minWhiteRatio: 0.58, maxWhiteRatio: 0.74, minIntersections: 16, minSlots: 12, maxSevenRuns: 2 },
  ];

  const generated: { id: string; nameAr: string; difficulties: DifficultyLevel[]; grid: string[] }[] = [];
  const baseSeen = new Set<string>(CROSSWORD_BASE_TEMPLATES.map((t) => t.grid.join('/')));

  for (const spec of specs) {
    const rng = createRng(0x71c3a500 + spec.size * 9973);
    let found = 0;
    const total = spec.size * spec.size;

    for (let attempt = 0; attempt < 420 && found < spec.targetCount; attempt++) {
      const cells = new Array<string>(total).fill('.');
      const toggle = (r: number, c: number, ch: '.' | '#') => {
        cells[r * spec.size + c] = ch;
        cells[(spec.size - 1 - r) * spec.size + (spec.size - 1 - c)] = ch;
      };

      // For 8x8 and 9x9, seed 1-3 central/offset symmetric blockers so runs stay <= 7 cleanly
      if (spec.size >= 8) {
        const spines = 2 + Math.floor(rng.next() * 3);
        for (let s = 0; s < spines; s++) {
          const r = Math.floor(rng.next() * spec.size);
          const c = 1 + Math.floor(rng.next() * (spec.size - 2));
          toggle(r, c, '#');
        }
      }

      const targetBlocks = Math.floor(total * (1 - (spec.minWhiteRatio + rng.next() * (spec.maxWhiteRatio - spec.minWhiteRatio))));
      let blockAttempts = 0;
      while (cells.filter((x) => x === '#').length < targetBlocks && blockAttempts < total * 2) {
        blockAttempts++;
        const r = Math.floor(rng.next() * spec.size);
        const c = Math.floor(rng.next() * spec.size);
        if (cells[r * spec.size + c] === '#') continue;
        toggle(r, c, '#');
        // Quick local 2-letter stub guard: rollback immediately if it creates an isolated length-2 span
        const rowStr = cells.slice(r * spec.size, (r + 1) * spec.size).join('');
        const oppR = spec.size - 1 - r;
        const oppRowStr = cells.slice(oppR * spec.size, (oppR + 1) * spec.size).join('');
        if (/(^|#)\.{1,2}(#|$)/.test(rowStr) || /(^|#)\.{1,2}(#|$)/.test(oppRowStr)) {
          toggle(r, c, '.');
        }
      }

      const grid: string[] = [];
      for (let r = 0; r < spec.size; r++) {
        grid.push(cells.slice(r * spec.size, (r + 1) * spec.size).join(''));
      }
      const sig = grid.join('/');
      if (baseSeen.has(sig) || !validateMaskGeometry(grid)) continue;

      const parsed = parseMaskInfo(`cw_proc_${spec.size}_${found}`, spec.label, grid);
      if (parsed.slots.length < spec.minSlots) continue;
      if (parsed.slots.some((s) => s.length < 3 || s.length > 7)) continue;
      if (parsed.intersections.length < spec.minIntersections) continue;
      const sevenCount = parsed.slots.filter((s) => s.length === 7).length;
      if (sevenCount > spec.maxSevenRuns) continue;

      baseSeen.add(sig);
      generated.push({
        id: `cw_proc_${spec.size}_${found}`,
        nameAr: spec.label,
        difficulties: spec.difficulties,
        grid,
      });
      found++;
    }
  }
  return generated;
}

const ALL_BASE_AND_PROCEDURAL_TEMPLATES = [
  ...CROSSWORD_BASE_TEMPLATES,
  ...buildProceduralCrosswordTemplates(),
];

const ALL_TEMPLATE_VARIANTS: TemplatePoolEntry[] = (() => {
  const pool: TemplatePoolEntry[] = [];
  const seenGrids = new Set<string>();

  for (const tpl of ALL_BASE_AND_PROCEDURAL_TEMPLATES) {
    if (!validateMaskGeometry(tpl.grid)) continue;

    const r90 = rotateGrid90(tpl.grid);
    const r180 = rotateGrid90(r90);
    const r270 = rotateGrid90(r180);
    const fh = flipGridHorizontal(tpl.grid);
    const isProcedural = tpl.id.startsWith('cw_proc_');
    const candidates: { suffix: string; grid: string[] }[] = isProcedural
      ? [
          { suffix: 'v0', grid: tpl.grid },
          { suffix: 'v3', grid: r90 },
        ]
      : [
          { suffix: 'v0', grid: tpl.grid },
          { suffix: 'v1', grid: fh },
          { suffix: 'v2', grid: flipGridVertical(tpl.grid) },
          { suffix: 'v3', grid: r90 },
          { suffix: 'v4', grid: r180 },
          { suffix: 'v5', grid: r270 },
          { suffix: 'v6', grid: rotateGrid90(fh) },
          { suffix: 'v7', grid: rotateGrid90(rotateGrid90(rotateGrid90(fh))) },
        ];

    for (const cand of candidates) {
      const sig = cand.grid.join('/');
      if (seenGrids.has(sig)) continue;
      if (!validateMaskGeometry(cand.grid)) continue;
      seenGrids.add(sig);
      const info = parseMaskInfo(`${tpl.id}_${cand.suffix}`, tpl.nameAr, cand.grid);
      // Ensure every slot length exists in lexicon (3..7)
      if (info.slots.some((s) => s.length < 3 || s.length > 7)) continue;
      pool.push({
        baseId: tpl.id,
        difficulties: tpl.difficulties,
        info,
      });
    }
  }
  return pool;
})();

export function getTemplatesForDifficulty(difficulty: DifficultyLevel): ParsedMaskInfo[] {
  return ALL_TEMPLATE_VARIANTS.filter((t) => t.difficulties.includes(difficulty)).map(
    (t) => t.info
  );
}

// ==================== PRE-INDEXED ARABIC LEXICON FOR FAST CSP ====================

interface IndexedLexiconWord {
  id: number;
  entry: CrosswordLexiconEntry;
  chars: string[];
  length: number;
  tierWeight: Record<DifficultyLevel, number>;
}

const INDEXED_WORDS: IndexedLexiconWord[] = CROSSWORD_LEXICON.map((entry, id) => {
  const chars = Array.from(entry.word);
  return {
    id,
    entry,
    chars,
    length: chars.length,
    tierWeight: {
      beginner: entry.tier === 'common' ? 12 : entry.tier === 'standard' ? 2 : 0,
      easy: entry.tier === 'common' ? 10 : entry.tier === 'standard' ? 5 : 1,
      medium: entry.tier === 'common' ? 6 : entry.tier === 'standard' ? 9 : 3,
      hard: entry.tier === 'common' ? 3 : entry.tier === 'standard' ? 10 : 8,
      expert: entry.tier === 'common' ? 1 : entry.tier === 'standard' ? 8 : 14,
    },
  };
});

// wordsByLength[len] => wordIds
const WORDS_BY_LENGTH = new Map<number, number[]>();
// charIndex[len][pos][char] => Set<wordId>
const CHAR_POS_INDEX = new Map<number, Map<number, Map<string, number[]>>>();

for (const w of INDEXED_WORDS) {
  let lenList = WORDS_BY_LENGTH.get(w.length);
  if (!lenList) {
    lenList = [];
    WORDS_BY_LENGTH.set(w.length, lenList);
  }
  lenList.push(w.id);

  let posMap = CHAR_POS_INDEX.get(w.length);
  if (!posMap) {
    posMap = new Map();
    CHAR_POS_INDEX.set(w.length, posMap);
  }
  for (let p = 0; p < w.length; p++) {
    let chMap = posMap.get(p);
    if (!chMap) {
      chMap = new Map();
      posMap.set(p, chMap);
    }
    const ch = w.chars[p];
    let arr = chMap.get(ch);
    if (!arr) {
      arr = [];
      chMap.set(ch, arr);
    }
    arr.push(w.id);
  }
}

function intersectSortedArrays(a: number[], b: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push(a[i]);
      i++;
      j++;
    } else if (a[i] < b[j]) {
      i++;
    } else {
      j++;
    }
  }
  return out;
}

function getMatchingWordIds(
  length: number,
  constraints: (string | null)[],
  usedWordIds: Set<number>
): number[] {
  const posMap = CHAR_POS_INDEX.get(length);
  if (!posMap) return [];

  let candidates: number[] | null = null;
  for (let p = 0; p < length; p++) {
    const ch = constraints[p];
    if (ch !== null) {
      const list = posMap.get(p)?.get(ch);
      if (!list || list.length === 0) return [];
      candidates = candidates === null ? list : intersectSortedArrays(candidates, list);
      if (candidates.length === 0) return [];
    }
  }

  const base = candidates ?? WORDS_BY_LENGTH.get(length) ?? [];
  if (usedWordIds.size === 0) return base;
  return base.filter((id) => !usedWordIds.has(id));
}

// ==================== BACKTRACKING SOLVER WITH MRV & FORWARD CHECKING ====================

interface SolveResult {
  wordIds: number[]; // indexed by slot index
  qualityScore: number;
  distinctCategories: number;
}

interface SolverDiversityContext {
  recentWordCounts?: Record<string, number>;
  recentCategoryCounts?: Record<string, number>;
}

function solveMaskWithBacktracking(
  mask: ParsedMaskInfo,
  difficulty: DifficultyLevel,
  rng: SeededRng,
  maxSteps = 4500,
  diversityCtx?: SolverDiversityContext
): SolveResult | null {
  const numSlots = mask.slots.length;
  const gridState: (string | null)[] = new Array(mask.rows * mask.cols).fill(null);
  const assignedWordIds: number[] = new Array(numSlots).fill(-1);
  const usedWords = new Set<number>();
  const gridCategoryCounts: Record<string, number> = {};

  // Precompute neighbor slot list + exact intersection coordinates per slot
  const slotNeighbors: number[][] = Array.from({ length: numSlots }, () => []);
  const slotCrossings: { otherSlot: number; posSelf: number; posOther: number }[][] =
    Array.from({ length: numSlots }, () => []);
  for (const ix of mask.intersections) {
    slotNeighbors[ix.slotA].push(ix.slotB);
    slotNeighbors[ix.slotB].push(ix.slotA);
    slotCrossings[ix.slotA].push({
      otherSlot: ix.slotB,
      posSelf: ix.posA,
      posOther: ix.posB,
    });
    slotCrossings[ix.slotB].push({
      otherSlot: ix.slotA,
      posSelf: ix.posB,
      posOther: ix.posA,
    });
  }

  let steps = 0;

  function getSlotConstraints(slotIdx: number): (string | null)[] {
    const slot = mask.slots[slotIdx];
    return slot.cellIndices.map((cIdx) => gridState[cIdx]);
  }

  function selectNextSlot(): { slotIdx: number; candidates: number[] } | null {
    let bestSlot = -1;
    let bestCandidates: number[] = [];
    let bestScore = Infinity;

    for (let s = 0; s < numSlots; s++) {
      if (assignedWordIds[s] !== -1) continue;
      const cands = getMatchingWordIds(mask.slots[s].length, getSlotConstraints(s), usedWords);
      if (cands.length === 0) {
        return { slotIdx: s, candidates: [] };
      }
      // MRV prioritized, tie-break by higher crossing degree & length
      const degree = slotNeighbors[s].length;
      const mrvScore = cands.length - degree * 0.25 - mask.slots[s].length * 0.1;
      if (mrvScore < bestScore) {
        bestScore = mrvScore;
        bestSlot = s;
        bestCandidates = cands;
      }
    }

    return bestSlot === -1 ? null : { slotIdx: bestSlot, candidates: bestCandidates };
  }

  /**
   * Arc-Consistency (AC-3 lookahead): compute allowed letter sets at every unassigned
   * intersection of `slotIdx`, pruning dead-end words before branching.
   */
  function filterAndOrderCandidates(slotIdx: number, cands: number[]): number[] {
    const allowedAtPos = new Map<number, Map<string, number>>();

    for (const cross of slotCrossings[slotIdx]) {
      if (assignedWordIds[cross.otherSlot] !== -1) continue;
      if (gridState[mask.slots[slotIdx].cellIndices[cross.posSelf]] !== null) continue;

      const nbCands = getMatchingWordIds(
        mask.slots[cross.otherSlot].length,
        getSlotConstraints(cross.otherSlot),
        usedWords
      );
      if (nbCands.length === 0) return [];

      const letterSupport = new Map<string, number>();
      for (const nbId of nbCands) {
        const ch = INDEXED_WORDS[nbId].chars[cross.posOther];
        letterSupport.set(ch, (letterSupport.get(ch) ?? 0) + 1);
      }
      allowedAtPos.set(cross.posSelf, letterSupport);
    }

    const recentWords = diversityCtx?.recentWordCounts;
    const recentCats = diversityCtx?.recentCategoryCounts;
    const scored: { id: number; score: number }[] = [];

    for (const id of cands) {
      const w = INDEXED_WORDS[id];
      let supported = true;
      let arcSupportScore = 0;

      for (const [posSelf, supportMap] of allowedAtPos) {
        const cnt = supportMap.get(w.chars[posSelf]);
        if (!cnt) {
          supported = false;
          break;
        }
        arcSupportScore += Math.min(4.0, Math.log2(cnt + 1) * 0.85);
      }
      if (!supported) continue;

      const baseWeight = w.tierWeight[difficulty];
      const cat = w.entry.category;
      const catInGrid = gridCategoryCounts[cat] ?? 0;
      const inGridCatBonus =
        catInGrid === 0 ? 11.0 : catInGrid === 1 ? 1.5 : catInGrid === 2 ? -5.0 : -11.0;

      const recentWordWeight = recentWords?.[w.entry.word] ?? 0;
      const wordRecencyPenalty =
        recentWordWeight > 0 ? Math.min(30, recentWordWeight * 18) : 0;

      const recentCatLoad = recentCats?.[cat] ?? 0;
      const sessionCatBonus = Math.max(-3.0, 2.5 - recentCatLoad * 0.65);

      scored.push({
        id,
        score:
          baseWeight +
          inGridCatBonus +
          sessionCatBonus +
          arcSupportScore -
          wordRecencyPenalty +
          rng.next() * 7.2,
      });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.map((x) => x.id);
  }

  function backtrack(assignedCount: number): boolean {
    if (assignedCount === numSlots) return true;
    if (++steps > maxSteps) return false;

    const next = selectNextSlot();
    if (!next || next.candidates.length === 0) return false;

    const { slotIdx, candidates } = next;
    const slot = mask.slots[slotIdx];
    const ordered = filterAndOrderCandidates(slotIdx, candidates);
    if (ordered.length === 0) return false;

    for (const wordId of ordered) {
      if (steps > maxSteps) return false;

      const word = INDEXED_WORDS[wordId];
      // Snapshot touched cells for clean rollback
      const prevLetters = slot.cellIndices.map((cIdx) => gridState[cIdx]);
      let conflict = false;
      for (let k = 0; k < slot.length; k++) {
        const existing = gridState[slot.cellIndices[k]];
        if (existing !== null && existing !== word.chars[k]) {
          conflict = true;
          break;
        }
      }
      if (conflict) continue;

      // Apply assignment
      for (let k = 0; k < slot.length; k++) {
        gridState[slot.cellIndices[k]] = word.chars[k];
      }
      assignedWordIds[slotIdx] = wordId;
      usedWords.add(wordId);
      const cat = word.entry.category;
      gridCategoryCounts[cat] = (gridCategoryCounts[cat] ?? 0) + 1;

      // Forward-checking on all unassigned neighbor slots
      let forwardOk = true;
      for (const nbIdx of slotNeighbors[slotIdx]) {
        if (assignedWordIds[nbIdx] !== -1) continue;
        const nbCands = getMatchingWordIds(
          mask.slots[nbIdx].length,
          getSlotConstraints(nbIdx),
          usedWords
        );
        if (nbCands.length === 0) {
          forwardOk = false;
          break;
        }
      }

      if (forwardOk && backtrack(assignedCount + 1)) {
        return true;
      }

      // Rollback
      gridCategoryCounts[cat] = Math.max(0, (gridCategoryCounts[cat] ?? 1) - 1);
      usedWords.delete(wordId);
      assignedWordIds[slotIdx] = -1;
      for (let k = 0; k < slot.length; k++) {
        gridState[slot.cellIndices[k]] = prevLetters[k];
      }
    }

    return false;
  }

  if (!backtrack(0)) return null;

  // Compute grid quality score (intersection density, category diversity, tier match)
  const categories = new Set<string>();
  let tierPoints = 0;
  for (const id of assignedWordIds) {
    const w = INDEXED_WORDS[id];
    categories.add(w.entry.category);
    if (w.entry.tier === 'advanced') tierPoints += 1;
    else if (w.entry.tier === 'standard') tierPoints += 0.5;
  }
  const avgTierScore = tierPoints / numSlots;
  const categoryDiversity = categories.size / Math.min(numSlots, 9);
  const intersectionRatio = mask.intersections.length / numSlots;
  const qualityScore = Math.round(
    Math.min(100, 42 + categoryDiversity * 28 + intersectionRatio * 18 + avgTierScore * 12)
  );

  return {
    wordIds: assignedWordIds,
    qualityScore,
    distinctCategories: categories.size,
  };
}

function selectClueForWord(
  entry: CrosswordLexiconEntry,
  difficulty: DifficultyLevel,
  rng: SeededRng,
  usedClues: Set<string>,
  recentClues?: ReadonlySet<string>
): { text: string; index: number } {
  const preferredLevels = CROSSWORD_DIFFICULTY_META[difficulty].preferredClueLevels;
  // Pass 1: match preferred level AND unseen clue text
  for (const level of preferredLevels) {
    const freshMatching = entry.clues
      .map((clue, index) => ({ clue, index }))
      .filter(
        (item) =>
          item.clue.level === level &&
          !usedClues.has(item.clue.text) &&
          !recentClues?.has(item.clue.text)
      );
    if (freshMatching.length > 0) {
      const picked = rng.pick(freshMatching);
      return { text: picked.clue.text, index: picked.index };
    }
  }
  // Pass 2: match any unseen clue text across levels
  const anyFresh = entry.clues
    .map((clue, index) => ({ clue, index }))
    .filter((item) => !usedClues.has(item.clue.text) && !recentClues?.has(item.clue.text));
  if (anyFresh.length > 0) {
    const picked = rng.pick(anyFresh);
    return { text: picked.clue.text, index: picked.index };
  }
  // Pass 3: preferred level ignoring recentClues
  for (const level of preferredLevels) {
    const matching = entry.clues
      .map((clue, index) => ({ clue, index }))
      .filter((item) => item.clue.level === level && !usedClues.has(item.clue.text));
    if (matching.length > 0) {
      const picked = rng.pick(matching);
      return { text: picked.clue.text, index: picked.index };
    }
  }
  const fallback = entry.clues
    .map((clue, index) => ({ clue, index }))
    .filter((item) => !usedClues.has(item.clue.text));
  if (fallback.length > 0) {
    const picked = rng.pick(fallback);
    return { text: picked.clue.text, index: picked.index };
  }
  return { text: entry.clues[0].text, index: 0 };
}

function buildCrosswordPuzzle(
  mask: ParsedMaskInfo,
  solveResult: SolveResult,
  difficulty: DifficultyLevel,
  seed: number,
  rng: SeededRng,
  isDaily?: boolean,
  dailyDate?: string,
  recentClues?: ReadonlySet<string>
): CrosswordPuzzle | null {
  const usedClues = new Set<string>();
  const words: CrosswordWordSlot[] = [];

  for (let i = 0; i < mask.slots.length; i++) {
    const slot = mask.slots[i];
    const wordObj = INDEXED_WORDS[solveResult.wordIds[i]];
    const clueChoice = selectClueForWord(wordObj.entry, difficulty, rng, usedClues, recentClues);
    usedClues.add(clueChoice.text);

    words.push({
      id: slot.id,
      number: slot.clueNumber,
      direction: slot.direction,
      startRow: slot.startRow,
      startCol: slot.startCol,
      length: slot.length,
      answer: wordObj.entry.word,
      clue: clueChoice.text,
      clueIndex: clueChoice.index,
      category: wordObj.entry.category,
      cellIndices: [...slot.cellIndices],
    });
  }

  // Construct cells and assign intersecting solutions
  const charGrid: (string | null)[] = new Array(mask.rows * mask.cols).fill(null);
  for (const w of words) {
    const chars = Array.from(w.answer);
    for (let k = 0; k < w.cellIndices.length; k++) {
      const cIdx = w.cellIndices[k];
      if (charGrid[cIdx] !== null && charGrid[cIdx] !== chars[k]) {
        return null; // Contradictory intersection
      }
      charGrid[cIdx] = chars[k];
    }
  }

  const cells: CrosswordCell[] = [];
  for (let r = 0; r < mask.rows; r++) {
    for (let c = 0; c < mask.cols; c++) {
      const idx = r * mask.cols + c;
      const isBlack = mask.grid[r][c] === '#';
      cells.push({
        index: idx,
        row: r,
        col: c,
        isBlack,
        solution: isBlack ? null : charGrid[idx],
        clueNumber: mask.cellToClueNumber.get(idx),
        acrossWordId: mask.cellToAcrossId.get(idx),
        downWordId: mask.cellToDownId.get(idx),
      });
    }
  }

  // Build deterministic structural & content fingerprint (blocks clue-reordering tricks)
  const sortedAcross = words
    .filter((w) => w.direction === 'across')
    .map((w) => `${w.startRow},${w.startCol}:${w.answer}`)
    .sort()
    .join('|');
  const sortedDown = words
    .filter((w) => w.direction === 'down')
    .map((w) => `${w.startRow},${w.startCol}:${w.answer}`)
    .sort()
    .join('|');

  const boardHash = hashStringToSeed(`${mask.structuralSignature}::${sortedAcross}::${sortedDown}`);
  const fingerprint = `cw|v1|${difficulty}|${mask.rows}x${mask.cols}|${boardHash.toString(36)}`;

  const puzzle: CrosswordPuzzle = {
    id: `cw_${difficulty}_${seed.toString(36)}_${boardHash.toString(36)}`,
    seed,
    difficulty,
    topologyId: mask.id,
    topologyNameAr: mask.nameAr,
    rows: mask.rows,
    cols: mask.cols,
    cells,
    words,
    fingerprint,
    structuralSignature: mask.structuralSignature,
    qualityScore: solveResult.qualityScore,
    isDaily,
    dailyDate,
  };

  if (!verifyCrosswordPuzzleIntegrity(puzzle)) {
    return null;
  }
  return puzzle;
}

export function verifyCrosswordPuzzleIntegrity(puzzle: CrosswordPuzzle): boolean {
  if (puzzle.rows < 5 || puzzle.cols < 5) return false;
  if (puzzle.cells.length !== puzzle.rows * puzzle.cols) return false;
  if (puzzle.words.length < 4) return false;

  const seenAnswers = new Set<string>();
  const seenClues = new Set<string>();

  for (const w of puzzle.words) {
    const chars = Array.from(w.answer);
    if (chars.length !== w.length || w.cellIndices.length !== w.length) return false;
    if (seenAnswers.has(w.answer)) return false;
    seenAnswers.add(w.answer);
    if (!w.clue || w.clue.trim().length < 6 || w.clue.includes(w.answer)) return false;
    if (seenClues.has(w.clue)) return false;
    seenClues.add(w.clue);

    for (let k = 0; k < w.cellIndices.length; k++) {
      const cell = puzzle.cells[w.cellIndices[k]];
      if (!cell || cell.isBlack || cell.solution !== chars[k]) {
        return false;
      }
      if (w.direction === 'across' && cell.acrossWordId !== w.id) return false;
      if (w.direction === 'down' && cell.downWordId !== w.id) return false;
    }
  }

  for (const cell of puzzle.cells) {
    if (cell.isBlack) {
      if (cell.solution !== null) return false;
    } else {
      if (!cell.solution || cell.solution.length !== 1) return false;
      if (!cell.acrossWordId && !cell.downWordId) return false;
    }
  }

  return true;
}

export interface GenerateCrosswordOptions {
  difficulty: DifficultyLevel;
  seenFingerprints: ReadonlySet<string>;
  recentStructuralSignatures?: string[];
  recentTopologyIds?: string[];
  recentWordCounts?: Record<string, number>;
  recentCategoryCounts?: Record<string, number>;
  recentClues?: ReadonlySet<string>;
  seed?: number;
  isDaily?: boolean;
  dailyDate?: string;
}

export function generateUniqueCrosswordPuzzle(
  options: GenerateCrosswordOptions
): CrosswordGenerationResult {
  const {
    difficulty,
    seenFingerprints,
    recentStructuralSignatures = [],
    recentTopologyIds = [],
    recentWordCounts,
    recentCategoryCounts,
    recentClues,
    isDaily = false,
    dailyDate,
  } = options;

  const meta = CROSSWORD_DIFFICULTY_META[difficulty];
  const masks = getTemplatesForDifficulty(difficulty);
  if (masks.length === 0) {
    return {
      ok: false,
      reason: 'generation_failed',
      messageAr: 'تعذر تهيئة قوالب الشبكة لهذا المستوى حاليًا.',
    };
  }

  const baseSeed =
    options.seed ??
    (isDaily && dailyDate
      ? getDailyCrosswordSeed(dailyDate)
      : Math.floor(Math.random() * 0xffffffff) ^ Date.now());

  // Full rotation window across all available structural masks before repeating any mask
  const structWindow = Math.max(10, masks.length - 1);
  const topoWindow = Math.max(6, Math.floor(masks.length * 0.75));
  const recentStructSet = new Set(recentStructuralSignatures.slice(-structWindow));
  const recentTopoSet = new Set(recentTopologyIds.slice(-topoWindow));

  let candidateMasks = masks.filter(
    (m) => !recentStructSet.has(m.structuralSignature) && !recentTopoSet.has(m.id)
  );
  if (candidateMasks.length === 0) {
    candidateMasks = masks.filter((m) => !recentStructSet.has(m.structuralSignature));
  }
  if (candidateMasks.length === 0) {
    // Pick least recently seen masks when full cycle has completed
    const lastSeenIdx = new Map<string, number>();
    recentStructuralSignatures.forEach((sig, i) => lastSeenIdx.set(sig, i));
    candidateMasks = [...masks].sort(
      (a, b) =>
        (lastSeenIdx.get(a.structuralSignature) ?? -1) -
        (lastSeenIdx.get(b.structuralSignature) ?? -1)
    );
  }

  let duplicateHits = 0;
  const diversityCtx: SolverDiversityContext = {
    recentWordCounts,
    recentCategoryCounts,
  };
  const solvedCandidates: { puzzle: CrosswordPuzzle; richness: number }[] = [];
  const TARGET_CANDIDATES = 5;
  const stepBudget = difficulty === 'expert' ? 8500 : 10000;
  const genStartMs = Date.now();

  for (let attempt = 0; attempt < meta.maxAttempts; attempt++) {
    if (!isDaily && solvedCandidates.length >= 1 && Date.now() - genStartMs > 340) {
      break;
    }
    const attemptSeed = (baseSeed + attempt * 2654435761) >>> 0;
    const rng = createRng(attemptSeed);

    const pool = attempt < Math.floor(meta.maxAttempts * 0.65) ? candidateMasks : masks;
    // Prefer top least-recent slice when cycling wrapped around, while keeping random variety
    const chosenMask =
      pool === candidateMasks && recentStructSet.size >= masks.length
        ? pool[attempt % Math.min(pool.length, 4)]
        : rng.shuffle(pool)[0];

    if (chosenMask.intersections.length < meta.minIntersections && attempt < 20) {
      continue;
    }

    const solved = solveMaskWithBacktracking(
      chosenMask,
      difficulty,
      rng,
      stepBudget,
      diversityCtx
    );
    if (!solved) continue;

    // Enforce tier progression on Hard / Expert
    if (meta.minTierScore > 0 && attempt < Math.floor(meta.maxAttempts * 0.8)) {
      let tierSum = 0;
      for (const wordId of solved.wordIds) {
        const tier = INDEXED_WORDS[wordId].entry.tier;
        tierSum += tier === 'advanced' ? 1 : tier === 'standard' ? 0.55 : 0;
      }
      const ratio = tierSum / solved.wordIds.length;
      if (ratio < meta.minTierScore * 0.55) {
        continue;
      }
    }

    const puzzle = buildCrosswordPuzzle(
      chosenMask,
      solved,
      difficulty,
      attemptSeed,
      rng,
      isDaily,
      dailyDate,
      recentClues
    );
    if (!puzzle) continue;

    if (!isDaily && seenFingerprints.has(puzzle.fingerprint)) {
      duplicateHits++;
      continue;
    }

    // Score candidate richness: word novelty + category coverage + fresh structural pattern + quality
    let freshWords = 0;
    for (const w of puzzle.words) {
      if (!recentWordCounts || !recentWordCounts[w.answer]) {
        freshWords++;
      }
    }
    const freshRatio = freshWords / puzzle.words.length;
    const catCoverage = solved.distinctCategories / Math.min(puzzle.words.length, 9);
    const patternBonus = !recentStructSet.has(puzzle.structuralSignature) ? 25 : 0;
    const richness =
      freshRatio * 45 + catCoverage * 35 + puzzle.qualityScore * 0.4 + patternBonus;

    solvedCandidates.push({ puzzle, richness });

    // Short-circuit if we collected enough candidates or achieved a near-ideal fill
    if (
      solvedCandidates.length >= TARGET_CANDIDATES ||
      (freshRatio === 1 && catCoverage >= 0.8 && patternBonus > 0 && attempt >= 1)
    ) {
      break;
    }
  }

  if (solvedCandidates.length > 0) {
    solvedCandidates.sort((a, b) => b.richness - a.richness);
    return { ok: true, puzzle: solvedCandidates[0].puzzle };
  }

  if (duplicateHits > 0) {
    return {
      ok: false,
      reason: 'exhausted',
      messageAr:
        'أنجزت قدرًا كبيرًا من شبكات الكلمات في هذا المستوى! يمكنك تصفير سجل هذا المستوى أو تجربة مستوى آخر.',
    };
  }

  return {
    ok: false,
    reason: 'generation_failed',
    messageAr: 'تعذر توليد شبكة كلمات متقاطعة متوافقة الآن. حاول مرة أخرى.',
  };
}

export function getDailyCrosswordSeed(dateStr: string): number {
  return hashStringToSeed(`daily-crossword::${dateStr}`);
}

export function getDailyCrosswordDifficulty(dateStr: string): DifficultyLevel {
  const diffs: DifficultyLevel[] = ['easy', 'medium', 'hard'];
  const hash = hashStringToSeed(`daily-crossword-diff::${dateStr}`);
  return diffs[hash % diffs.length];
}

export function evaluateCrosswordProgress(
  puzzle: CrosswordPuzzle,
  inputs: Record<number, string>
): CrosswordProgressCheck {
  let filledCount = 0;
  let totalWhiteCells = 0;
  const incorrectCellIndices: number[] = [];

  for (const cell of puzzle.cells) {
    if (cell.isBlack) continue;
    totalWhiteCells++;
    const val = (inputs[cell.index] ?? '').trim();
    if (val !== '') {
      filledCount++;
      if (val !== cell.solution) {
        incorrectCellIndices.push(cell.index);
      }
    }
  }

  const solvedWordIds = new Set<string>();
  const completedWordIds = new Set<string>();

  for (const word of puzzle.words) {
    let allWordFilled = true;
    let allWordValid = true;
    for (let k = 0; k < word.cellIndices.length; k++) {
      const cIdx = word.cellIndices[k];
      const val = (inputs[cIdx] ?? '').trim();
      if (val === '') {
        allWordFilled = false;
        allWordValid = false;
        break;
      }
      if (val !== puzzle.cells[cIdx].solution) {
        allWordValid = false;
      }
    }
    if (allWordFilled) {
      completedWordIds.add(word.id);
      if (allWordValid) {
        solvedWordIds.add(word.id);
      }
    }
  }

  const allFilled = totalWhiteCells > 0 && filledCount === totalWhiteCells;
  const allValid = allFilled && incorrectCellIndices.length === 0;

  return {
    allFilled,
    allValid,
    filledCount,
    totalWhiteCells,
    solvedWordIds,
    completedWordIds,
    incorrectCellIndices,
  };
}

export function calculateCrosswordScore(params: {
  puzzle: CrosswordPuzzle;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
}): { score: number; accuracy: number } {
  const { puzzle, elapsedSeconds, mistakes, hintsUsed } = params;
  const whiteCells = puzzle.cells.filter((c) => !c.isBlack).length;
  const mult = CROSSWORD_DIFFICULTY_META[puzzle.difficulty].multiplier;

  const baseScore = Math.round(whiteCells * 14 * mult);
  const timeTarget = Math.max(90, whiteCells * 6);
  const timeBonus = Math.max(0, Math.round((timeTarget - elapsedSeconds) * 1.4));
  const penalty = hintsUsed * 35 + mistakes * 20;
  const score = Math.max(60, baseScore + timeBonus - penalty);

  const deduction = hintsUsed * 6 + mistakes * 5;
  const accuracy = Math.max(40, Math.min(100, 100 - deduction));

  return { score, accuracy };
}
