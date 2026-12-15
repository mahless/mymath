import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CROSSWORD_BASE_TEMPLATES,
  CROSSWORD_DIFFICULTY_META,
  calculateCrosswordScore,
  evaluateCrosswordProgress,
  generateUniqueCrosswordPuzzle,
  getDailyCrosswordDifficulty,
  getDailyCrosswordSeed,
  getTemplatesForDifficulty,
  validateMaskGeometry,
  verifyCrosswordPuzzleIntegrity,
} from './crossword';
import { ARABIC_CROSSWORD_ALPHABET, CROSSWORD_LEXICON, getLexiconStats } from './crosswordLexicon';
import type { DifficultyLevel } from './types';

const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

test('crossword lexicon is large, unique, properly scoped, and free of self-leaking clues', () => {
  const stats = getLexiconStats();
  assert.ok(stats.total >= 550, `Expected >= 550 lexicon entries, got ${stats.total}`);

  const seen = new Set<string>();
  const categories = new Set<string>();
  const tiers = new Set<string>();

  for (const entry of CROSSWORD_LEXICON) {
    assert.ok(!seen.has(entry.word), `Duplicate word in lexicon: ${entry.word}`);
    seen.add(entry.word);

    const chars = Array.from(entry.word);
    assert.equal(chars.length, entry.length, `Length mismatch for ${entry.word}`);
    assert.ok(entry.length >= 3 && entry.length <= 7, `Invalid word length: ${entry.word}`);

    for (const ch of chars) {
      assert.ok(
        ARABIC_CROSSWORD_ALPHABET.has(ch),
        `Invalid character "${ch}" in word "${entry.word}"`
      );
    }

    assert.ok(entry.clues.length >= 2, `Expected >= 2 clues for ${entry.word}, got ${entry.clues.length}`);
    for (const clue of entry.clues) {
      assert.ok(clue.text.length >= 8, `Clue too short for ${entry.word}: ${clue.text}`);
      assert.ok(
        !clue.text.includes(entry.word),
        `Clue leaks answer "${entry.word}": ${clue.text}`
      );
    }

    categories.add(entry.category);
    tiers.add(entry.tier);
  }

  assert.equal(categories.size, 10, 'All 10 categories must be represented');
  assert.ok(tiers.has('common') && tiers.has('standard') && tiers.has('advanced'));
});

test('all base templates and rotated/flipped variants satisfy mask geometry rules', () => {
  assert.ok(CROSSWORD_BASE_TEMPLATES.length >= 15);
  for (const tpl of CROSSWORD_BASE_TEMPLATES) {
    assert.ok(
      validateMaskGeometry(tpl.grid),
      `Base template ${tpl.id} failed geometry validation`
    );
  }

  for (const diff of DIFFICULTIES) {
    const masks = getTemplatesForDifficulty(diff);
    assert.ok(
      masks.length >= 4,
      `Expected >= 4 mask variants for ${diff}, got ${masks.length}`
    );
    for (const m of masks) {
      assert.ok(validateMaskGeometry(m.grid), `Variant ${m.id} failed geometry validation`);
      assert.ok(m.intersections.length >= 3, `Variant ${m.id} lacks intersections`);
      for (const s of m.slots) {
        assert.ok(s.length >= 3 && s.length <= 7, `Invalid slot length ${s.length} in ${m.id}`);
      }
    }
  }
});

test('generates valid, non-repeating crossword puzzles across all 5 difficulties', () => {
  const tierStats: Record<DifficultyLevel, { avgCells: number; avgIntersections: number }> = {
    beginner: { avgCells: 0, avgIntersections: 0 },
    easy: { avgCells: 0, avgIntersections: 0 },
    medium: { avgCells: 0, avgIntersections: 0 },
    hard: { avgCells: 0, avgIntersections: 0 },
    expert: { avgCells: 0, avgIntersections: 0 },
  };

  for (const diff of DIFFICULTIES) {
    const seenFingerprints = new Set<string>();
    const recentStructures: string[] = [];
    const recentTopos: string[] = [];
    let totalCells = 0;
    let totalWords = 0;

    const start = Date.now();
    for (let i = 0; i < 4; i++) {
      const res = generateUniqueCrosswordPuzzle({
        difficulty: diff,
        seenFingerprints,
        recentStructuralSignatures: recentStructures,
        recentTopologyIds: recentTopos,
        seed: 10000 + i * 7919 + diff.length * 101,
      });

      assert.equal(res.ok, true, `Failed to generate ${diff} puzzle #${i}: ${res.ok ? '' : res.messageAr}`);
      if (!res.ok) continue;

      const p = res.puzzle;
      assert.equal(p.difficulty, diff);
      assert.equal(
        verifyCrosswordPuzzleIntegrity(p),
        true,
        `Integrity verification failed on ${p.id}`
      );
      assert.ok(!seenFingerprints.has(p.fingerprint), `Duplicate fingerprint emitted: ${p.fingerprint}`);

      seenFingerprints.add(p.fingerprint);
      recentStructures.push(p.structuralSignature);
      recentTopos.push(p.topologyId);
      totalCells += p.rows * p.cols;
      totalWords += p.words.length;
    }
    const elapsedMs = Date.now() - start;
    assert.ok(elapsedMs < 4000, `Generation for ${diff} took too long: ${elapsedMs}ms`);

    tierStats[diff] = {
      avgCells: totalCells / 4,
      avgIntersections: totalWords / 4,
    };
  }

  // Progression check: expert puzzles are meaningfully larger than beginner puzzles
  assert.ok(
    tierStats.expert.avgCells > tierStats.beginner.avgCells,
    'Expert grid size should exceed beginner grid size'
  );
  assert.ok(
    tierStats.hard.avgCells >= tierStats.easy.avgCells,
    'Hard grid size should be >= easy grid size'
  );
});

test('deduplication rejects seen fingerprints and emits exhausted when blocked', () => {
  const first = generateUniqueCrosswordPuzzle({
    difficulty: 'beginner',
    seenFingerprints: new Set(),
    seed: 424242,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  // Providing first puzzle's fingerprint forces generator to produce a distinct puzzle
  const second = generateUniqueCrosswordPuzzle({
    difficulty: 'beginner',
    seenFingerprints: new Set([first.puzzle.fingerprint]),
    seed: 424242,
  });
  assert.equal(second.ok, true);
  if (!second.ok) return;
  assert.notEqual(second.puzzle.fingerprint, first.puzzle.fingerprint);

  // Simulate exhaustive seen-set rejection via a Set subclass
  class AlwaysSeenSet extends Set<string> {
    override has(): boolean {
      return true;
    }
  }
  const proxySeen = new AlwaysSeenSet();

  const blocked = generateUniqueCrosswordPuzzle({
    difficulty: 'beginner',
    seenFingerprints: proxySeen,
    seed: 424242,
  });
  assert.equal(blocked.ok, false);
  if (!blocked.ok) {
    assert.equal(blocked.reason, 'exhausted');
  }
});

test('daily crossword challenge is deterministic for a date and varies across dates', () => {
  const d1 = '2026-12-13';
  const d2 = '2026-12-14';
  const diff1 = getDailyCrosswordDifficulty(d1);
  const seed1 = getDailyCrosswordSeed(d1);

  const a = generateUniqueCrosswordPuzzle({
    difficulty: diff1,
    seenFingerprints: new Set(),
    seed: seed1,
    isDaily: true,
    dailyDate: d1,
  });
  const b = generateUniqueCrosswordPuzzle({
    difficulty: diff1,
    seenFingerprints: new Set(),
    seed: seed1,
    isDaily: true,
    dailyDate: d1,
  });
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  if (a.ok && b.ok) {
    assert.equal(a.puzzle.fingerprint, b.puzzle.fingerprint);
    assert.equal(a.puzzle.words.map((w) => w.answer).join(','), b.puzzle.words.map((w) => w.answer).join(','));
  }

  const c = generateUniqueCrosswordPuzzle({
    difficulty: getDailyCrosswordDifficulty(d2),
    seenFingerprints: new Set(),
    seed: getDailyCrosswordSeed(d2),
    isDaily: true,
    dailyDate: d2,
  });
  assert.equal(c.ok, true);
  if (a.ok && c.ok) {
    assert.notEqual(a.puzzle.fingerprint, c.puzzle.fingerprint);
  }
});

test('evaluates progress, solved words, errors, victory, and calculates fair score', () => {
  const gen = generateUniqueCrosswordPuzzle({
    difficulty: 'easy',
    seenFingerprints: new Set(),
    seed: 98765,
  });
  assert.equal(gen.ok, true);
  if (!gen.ok) return;

  const puzzle = gen.puzzle;
  const emptyCheck = evaluateCrosswordProgress(puzzle, {});
  assert.equal(emptyCheck.allFilled, false);
  assert.equal(emptyCheck.allValid, false);
  assert.equal(emptyCheck.filledCount, 0);
  assert.equal(emptyCheck.solvedWordIds.size, 0);

  // Fill first word correctly and introduce one deliberate error on another white cell
  const inputs: Record<number, string> = {};
  const targetWord = puzzle.words[0];
  const chars = Array.from(targetWord.answer);
  for (let k = 0; k < targetWord.cellIndices.length; k++) {
    inputs[targetWord.cellIndices[k]] = chars[k];
  }

  const partialCheck = evaluateCrosswordProgress(puzzle, inputs);
  assert.equal(partialCheck.solvedWordIds.has(targetWord.id), true);
  assert.equal(partialCheck.allValid, false);

  const otherCell = puzzle.cells.find(
    (c) => !c.isBlack && !targetWord.cellIndices.includes(c.index)
  );
  if (otherCell && otherCell.solution) {
    inputs[otherCell.index] = otherCell.solution === 'ش' ? 'م' : 'ش';
    const wrongCheck = evaluateCrosswordProgress(puzzle, inputs);
    assert.ok(wrongCheck.incorrectCellIndices.includes(otherCell.index));
  }

  // Solve entire grid
  const solvedInputs: Record<number, string> = {};
  for (const cell of puzzle.cells) {
    if (!cell.isBlack && cell.solution) {
      solvedInputs[cell.index] = cell.solution;
    }
  }
  const fullCheck = evaluateCrosswordProgress(puzzle, solvedInputs);
  assert.equal(fullCheck.allFilled, true);
  assert.equal(fullCheck.allValid, true);
  assert.equal(fullCheck.solvedWordIds.size, puzzle.words.length);
  assert.equal(fullCheck.incorrectCellIndices.length, 0);

  const cleanScore = calculateCrosswordScore({
    puzzle,
    elapsedSeconds: 45,
    mistakes: 0,
    hintsUsed: 0,
  });
  const penalizedScore = calculateCrosswordScore({
    puzzle,
    elapsedSeconds: 260,
    mistakes: 3,
    hintsUsed: CROSSWORD_DIFFICULTY_META[puzzle.difficulty].hintAllowance,
  });

  assert.equal(cleanScore.accuracy, 100);
  assert.ok(cleanScore.score > penalizedScore.score);
  assert.ok(penalizedScore.accuracy < cleanScore.accuracy);
});

test('resolves unified Arabic letters automatically to exact cell solution forms', async () => {
  const {
    areEquivalentArabicChars,
    normalizeArabicKeyboardChar,
    resolveCrosswordCharForCell,
  } = await import('./crosswordLexicon');

  // Keyboard base 29 letters must cover all 36 characters in ARABIC_CROSSWORD_ALPHABET
  const keyboard29 = new Set([
    'ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د',
    'ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط',
    'ذ', 'ء', 'ر', 'و', 'ز', 'ظ',
  ]);
  assert.equal(keyboard29.size, 29);
  for (const ch of ARABIC_CROSSWORD_ALPHABET) {
    assert.ok(
      keyboard29.has(normalizeArabicKeyboardChar(ch)),
      `Alphabet char "${ch}" did not normalize to one of the 29 keyboard keys`
    );
  }

  // Unified Alif forms: ا matches أ, إ, آ, ا and auto-writes exact solution
  assert.equal(resolveCrosswordCharForCell('ا', 'إ'), 'إ');
  assert.equal(resolveCrosswordCharForCell('ا', 'أ'), 'أ');
  assert.equal(resolveCrosswordCharForCell('ا', 'آ'), 'آ');
  assert.equal(resolveCrosswordCharForCell('ا', 'ا'), 'ا');
  assert.equal(resolveCrosswordCharForCell('أ', 'إ'), 'إ');

  // Unified Haa/Taa Marbuta forms: ه <-> ة
  assert.equal(resolveCrosswordCharForCell('ه', 'ة'), 'ة');
  assert.equal(resolveCrosswordCharForCell('ة', 'ه'), 'ه');

  // Unified Yaa/Alif Maqsura forms: ي <-> ى
  assert.equal(resolveCrosswordCharForCell('ي', 'ى'), 'ى');
  assert.equal(resolveCrosswordCharForCell('ى', 'ي'), 'ي');

  // Unified Hamza forms: ء <-> ئ <-> ؤ
  assert.equal(resolveCrosswordCharForCell('ء', 'ئ'), 'ئ');
  assert.equal(resolveCrosswordCharForCell('ء', 'ؤ'), 'ؤ');
  assert.equal(resolveCrosswordCharForCell('ء', 'ء'), 'ء');

  // Non-equivalent characters stay literal (so genuine mistakes are still caught)
  assert.equal(areEquivalentArabicChars('ا', 'ب'), false);
  assert.equal(resolveCrosswordCharForCell('ا', 'ب'), 'ا');
  assert.equal(resolveCrosswordCharForCell('ه', 'ت'), 'ه');
  assert.equal(resolveCrosswordCharForCell('ي', 'ئ'), 'ي');
});

test('crossword generator rotates structural patterns, avoids recent words, and achieves rich category diversity', () => {
  const stats = getLexiconStats();
  assert.ok(stats.total >= 800, `Expected >= 800 lexicon words, got ${stats.total}`);
  assert.ok((stats.byLength[6] ?? 0) >= 150, `Expected >= 150 six-letter words, got ${stats.byLength[6]}`);
  assert.ok((stats.byLength[7] ?? 0) >= 100, `Expected >= 100 seven-letter words, got ${stats.byLength[7]}`);

  for (const diff of DIFFICULTIES) {
    const seenFingerprints = new Set<string>();
    const recentStructs: string[] = [];
    const recentTopos: string[] = [];
    const recentWordCounts: Record<string, number> = {};
    const recentCategoryCounts: Record<string, number> = {};
    const recentClues = new Set<string>();

    const wordOccurrences = new Map<string, number>();
    const uniqueMasks = new Set<string>();
    let minDistinctCats = Infinity;

    for (let i = 0; i < 8; i++) {
      const res = generateUniqueCrosswordPuzzle({
        difficulty: diff,
        seenFingerprints,
        recentStructuralSignatures: recentStructs,
        recentTopologyIds: recentTopos,
        recentWordCounts,
        recentCategoryCounts,
        recentClues,
        seed: 70000 + i * 19391 + diff.length * 37,
      });

      assert.equal(res.ok, true, `Failed ${diff} iteration ${i}`);
      if (!res.ok) continue;

      const p = res.puzzle;
      seenFingerprints.add(p.fingerprint);
      recentStructs.push(p.structuralSignature);
      recentTopos.push(p.topologyId);
      uniqueMasks.add(p.structuralSignature);

      const pCats = new Set<string>();
      for (const w of p.words) {
        pCats.add(w.category);
        wordOccurrences.set(w.answer, (wordOccurrences.get(w.answer) ?? 0) + 1);
        recentWordCounts[w.answer] = (recentWordCounts[w.answer] ?? 0) + 1.5;
        recentCategoryCounts[w.category] = (recentCategoryCounts[w.category] ?? 0) + 0.5;
        recentClues.add(w.clue);
      }
      if (pCats.size < minDistinctCats) {
        minDistinctCats = pCats.size;
      }
    }

    const maskPoolSize = getTemplatesForDifficulty(diff).length;
    assert.ok(
      uniqueMasks.size >= Math.min(maskPoolSize, 7),
      `Expected broad structural mask rotation for ${diff}, got ${uniqueMasks.size} unique masks`
    );
    const expectedMinCats = diff === 'beginner' ? 3 : 5;
    assert.ok(
      minDistinctCats >= expectedMinCats,
      `Expected >= ${expectedMinCats} categories in ${diff} puzzles, got min ${minDistinctCats}`
    );

    const totalPlaced = Array.from(wordOccurrences.values()).reduce((acc, v) => acc + v, 0);
    const uniqueWordRatio = wordOccurrences.size / totalPlaced;
    assert.ok(
      uniqueWordRatio >= 0.85,
      `Expected >= 85% unique words across 8 ${diff} games, got ${(uniqueWordRatio * 100).toFixed(1)}%`
    );

    const maxWordRepeats = Math.max(...Array.from(wordOccurrences.values()));
    const allowedMax = diff === 'expert' ? 3 : 2;
    assert.ok(
      maxWordRepeats <= allowedMax,
      `Expected words to rotate cleanly over 8 ${diff} games, got max ${maxWordRepeats}`
    );
  }
});

test('procedural crossword templates expand structural variety and solve cleanly at scale', () => {
  const hardMasks = getTemplatesForDifficulty('hard');
  const expertMasks = getTemplatesForDifficulty('expert');
  assert.ok(
    hardMasks.some((m) => m.id.startsWith('cw_proc_')),
    'Hard mask pool should include procedural templates'
  );
  assert.ok(
    expertMasks.some((m) => m.id.startsWith('cw_proc_')),
    'Expert mask pool should include procedural templates'
  );
  assert.ok(hardMasks.length >= 16, `Expected >= 16 hard masks, got ${hardMasks.length}`);
  assert.ok(expertMasks.length >= 16, `Expected >= 16 expert masks, got ${expertMasks.length}`);
});

