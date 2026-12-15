import assert from 'node:assert/strict';
import test from 'node:test';
import { computePuzzleSignatures } from './fingerprint';
import {
  DIFFICULTY_CONFIGS,
  generatePuzzleFromSeed,
  generateUniquePuzzle,
} from './generator';
import { hashStringToSeed } from './prng';
import {
  MAX_MISTAKES,
  calculatePuzzleScore,
  getRemainingHearts,
} from './scoring';
import { countSolutions, evalEquation, evaluatePuzzleProgress } from './solver';
import { getAllTemplates, getTemplatesForDifficulty } from './templates';
import type { DifficultyLevel, OperationType } from './types';

const OPERATIONS: OperationType[] = ['add', 'sub', 'mul', 'div'];
const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

test('all topology templates are connected and have valid coordinates and equations', () => {
  const templates = getAllTemplates();
  assert.ok(templates.length >= 30, `Expected >= 30 templates, got ${templates.length}`);

  for (const t of templates) {
    assert.ok(t.coords.length >= 5, `${t.id} should have >= 5 cells`);
    assert.ok(t.equations.length >= 2, `${t.id} should have >= 2 equations`);

    // Verify equation geometry matches LTR horizontal or TTB vertical 3-cell triples
    for (const eq of t.equations) {
      const [c0, c1, c2] = eq.cellIndices.map((idx) => t.coords[idx]);
      if (eq.axis === 'H') {
        assert.equal(c0.row, c1.row);
        assert.equal(c1.row, c2.row);
        assert.equal(c1.col, c0.col + 1);
        assert.equal(c2.col, c1.col + 1);
      } else {
        assert.equal(c0.col, c1.col);
        assert.equal(c1.col, c2.col);
        assert.equal(c1.row, c0.row + 1);
        assert.equal(c2.row, c1.row + 1);
      }
    }

    // Verify graph connectivity (single connected component)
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
    assert.equal(visited.size, t.coords.length, `Template ${t.id} is disconnected`);
  }
});

test('every operation x difficulty generates mathematically valid puzzles with unique solutions', () => {
  for (const op of OPERATIONS) {
    for (const diff of DIFFICULTIES) {
      const templates = getTemplatesForDifficulty(diff);
      assert.ok(templates.length >= 3, `Expected >= 3 templates for ${diff}`);

      // Test multiple seeds across different topologies
      for (let k = 0; k < 4; k++) {
        const seed = hashStringToSeed(`test:${op}:${diff}:${k}`);
        const res = generateUniquePuzzle({
          operation: op,
          difficulty: diff,
          seed,
          maxAttempts: 40,
        });
        assert.equal(res.ok, true, `Failed to generate ${op}/${diff} (trial ${k})`);
        if (!res.ok) continue;

        const puzzle = res.puzzle;
        const cfg = DIFFICULTY_CONFIGS[diff];

        // 1. All equations hold mathematically on solution
        for (const eq of puzzle.equations) {
          const [i0, i1, i2] = eq.cellIndices;
          const a = puzzle.cells[i0].solution;
          const b = puzzle.cells[i1].solution;
          const c = puzzle.cells[i2].solution;
          assert.equal(
            evalEquation(op, a, b),
            c,
            `${op}/${diff}: ${a} ${op} ${b} !== ${c}`
          );
          if (op === 'div') {
            assert.equal(a % b, 0, 'Division must be exact integer');
            assert.ok(Number.isInteger(c) && c >= 1);
          }
        }

        // 2. Verify exact uniqueness via solver
        const givens = new Map<number, number>();
        for (const cell of puzzle.cells) {
          if (cell.given) givens.set(cell.index, cell.solution);
        }
        const maxSolutionVal = Math.max(...puzzle.cells.map((c) => c.solution));
        const domainMax = Math.max(
          (op === 'add' || op === 'sub' ? cfg.maxResult : cfg.maxProduct) * 2,
          maxSolutionVal + 25
        );

        const solverRes = countSolutions(
          puzzle.equations,
          puzzle.cells.length,
          givens,
          op,
          domainMax,
          2,
          1
        );
        assert.equal(
          solverRes.count,
          1,
          `${op}/${diff} (${puzzle.topologyId}) did not have unique solution (count=${solverRes.count})`
        );
        assert.deepEqual(
          solverRes.firstSolution,
          puzzle.cells.map((c) => c.solution),
          'Solver solution must match puzzle solution'
        );

        // 3. Check evaluation helper recognizes complete solution
        const fullInputs: Record<number, string> = {};
        for (const c of puzzle.cells) {
          if (!c.given) fullInputs[c.index] = String(c.solution);
        }
        const progress = evaluatePuzzleProgress(puzzle, fullInputs);
        assert.equal(progress.allFilled, true);
        assert.equal(progress.allValid, true);
      }
    }
  }
});

test('seeded generation is deterministic and reproducible', () => {
  const seed = hashStringToSeed('repro-check-2026');
  const p1 = generatePuzzleFromSeed('mul', 'medium', seed);
  const p2 = generatePuzzleFromSeed('mul', 'medium', seed);
  assert.ok(p1 && p2);
  assert.equal(p1.fingerprint, p2.fingerprint);
  assert.equal(p1.structuralSignature, p2.structuralSignature);
  assert.deepEqual(
    p1.cells.map((c) => ({ sol: c.solution, given: c.given })),
    p2.cells.map((c) => ({ sol: c.solution, given: c.given }))
  );
});

test('deduplication rejects seen fingerprints and reports exhaustion honestly', () => {
  const seen = new Set<string>();
  const recentTopos: string[] = [];
  const recentStructs: string[] = [];

  // Generate 15 puzzles in add/medium and verify zero duplicates and topological diversity
  for (let i = 0; i < 15; i++) {
    const res = generateUniquePuzzle({
      operation: 'add',
      difficulty: 'medium',
      seed: 1000 + i * 17,
      seenFingerprints: seen,
      recentTopologyIds: recentTopos,
      recentStructuralSignatures: recentStructs,
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(seen.has(res.puzzle.fingerprint), false, 'Duplicate puzzle returned!');
      seen.add(res.puzzle.fingerprint);
      recentTopos.push(res.puzzle.topologyId);
      recentStructs.push(res.puzzle.structuralSignature);
    }
  }

  const distinctTopos = new Set(recentTopos);
  assert.ok(distinctTopos.size >= 4, `Expected >= 4 distinct topologies, got ${distinctTopos.size}`);

  // Simulate total exhaustion of seen fingerprints for a fixed seed pool
  const fixedSeed = 424242;
  const templates = getTemplatesForDifficulty('beginner');
  const exhaustedSet = new Set<string>();
  for (let attempt = 0; attempt < 50; attempt++) {
    const attemptSeed = ((fixedSeed + Math.imul(attempt + 1, 0x9e3779b9)) >>> 0) || 1;
    for (const t of templates) {
      const p = generatePuzzleFromSeed('add', 'beginner', attemptSeed, t);
      if (p) exhaustedSet.add(p.fingerprint);
    }
  }

  const exhaustedRes = generateUniquePuzzle({
    operation: 'add',
    difficulty: 'beginner',
    seed: fixedSeed,
    seenFingerprints: exhaustedSet,
    maxAttempts: 25,
  });
  assert.equal(exhaustedRes.ok, false);
  if (!exhaustedRes.ok) {
    assert.equal(exhaustedRes.reason, 'exhausted');
    assert.ok(exhaustedRes.messageAr.length > 10);
  }
});

test('fingerprints distinguish structural masks even if numbers match', () => {
  const p = generatePuzzleFromSeed('add', 'beginner', 99991);
  assert.ok(p);
  const sig1 = computePuzzleSignatures(p);
  // Flip one given cell to hidden
  const modifiedCells = p.cells.map((c, idx) => (idx === 0 ? { ...c, given: !c.given } : c));
  const sig2 = computePuzzleSignatures({ ...p, cells: modifiedCells });
  assert.notEqual(sig1.fingerprint, sig2.fingerprint);
  assert.notEqual(sig1.structuralSignature, sig2.structuralSignature);
});

test('scoring awards higher scores for harder difficulties and fewer mistakes/hints', () => {
  const p = generatePuzzleFromSeed('sub', 'hard', 55555);
  assert.ok(p);
  const clean = calculatePuzzleScore({ puzzle: p, elapsedSeconds: 30, mistakes: 0, hintsUsed: 0 });
  const messy = calculatePuzzleScore({ puzzle: p, elapsedSeconds: 180, mistakes: 4, hintsUsed: 2 });
  assert.ok(clean.score > messy.score);
  assert.ok(clean.accuracy > messy.accuracy);
});

test('every eligible template generates valid unique puzzles across all 4 operations', () => {
  for (const diff of DIFFICULTIES) {
    const templates = getTemplatesForDifficulty(diff);
    for (const tpl of templates) {
      for (const op of OPERATIONS) {
        let generated = false;
        for (let attempt = 0; attempt < 8; attempt++) {
          const seed = hashStringToSeed(`tpl:${tpl.id}:${op}:${diff}:${attempt}`);
          const p = generatePuzzleFromSeed(op, diff, seed, tpl);
          if (p) {
            generated = true;
            break;
          }
        }
        assert.equal(generated, true, `Template ${tpl.id} failed for ${op}/${diff}`);
      }
    }
  }
});

test('multi-digit hidden cell waits for full digits before flagging an error', () => {
  // Find a puzzle with at least one hidden cell >= 10
  let targetPuzzle = null;
  for (let s = 1; s <= 40; s++) {
    const p = generatePuzzleFromSeed('add', 'medium', 5000 + s);
    if (p && p.cells.some((c) => !c.given && c.solution >= 10)) {
      targetPuzzle = p;
      break;
    }
  }
  assert.ok(targetPuzzle, 'Expected to find a medium puzzle with a >=10 hidden cell');

  const twoDigitCell = targetPuzzle.cells.find((c) => !c.given && c.solution >= 10)!;
  const fullInputs: Record<number, string> = {};
  for (const c of targetPuzzle.cells) {
    if (!c.given) fullInputs[c.index] = String(c.solution);
  }

  // Simulate user typing only the first digit of the 2-digit answer
  const partialInputs = { ...fullInputs, [twoDigitCell.index]: String(twoDigitCell.solution)[0] };
  const partialCheck = evaluatePuzzleProgress(targetPuzzle, partialInputs);
  assert.equal(
    partialCheck.incorrectCellIndices.includes(twoDigitCell.index),
    false,
    'Should not mark 2-digit cell as incorrect after typing only 1st digit'
  );
  assert.equal(partialCheck.allValid, false);

  // Now simulate typing an incorrect 2nd digit -> should flag as incorrect
  const wrongVal = twoDigitCell.solution === 10 ? '11' : '10';
  const wrongInputs = { ...fullInputs, [twoDigitCell.index]: wrongVal };
  const wrongCheck = evaluatePuzzleProgress(targetPuzzle, wrongInputs);
  assert.equal(
    wrongCheck.incorrectCellIndices.includes(twoDigitCell.index),
    true,
    'Should mark 2-digit cell as incorrect once 2 digits are entered and wrong'
  );
});

test('three-hearts limit deducts one heart per mistake until 0 on 3rd mistake', () => {
  assert.equal(MAX_MISTAKES, 3);
  assert.equal(getRemainingHearts(0), 3);
  assert.equal(getRemainingHearts(1), 2);
  assert.equal(getRemainingHearts(2), 1);
  assert.equal(getRemainingHearts(3), 0);
  assert.equal(getRemainingHearts(5), 0);
});

test('all templates fit within 7x7 bounds and meet upgraded equation density per tier', () => {
  const minEquationsByDiff: Record<DifficultyLevel, number> = {
    beginner: 6,
    easy: 6,
    medium: 8,
    hard: 12,
    expert: 15,
  };

  for (const tpl of getAllTemplates()) {
    assert.ok(tpl.rows <= 7 && tpl.cols <= 7, `Template ${tpl.id} exceeds 7x7: ${tpl.rows}x${tpl.cols}`);
  }

  for (const diff of DIFFICULTIES) {
    const templates = getTemplatesForDifficulty(diff);
    assert.ok(templates.length >= 12, `Expected >= 12 distinct topologies for ${diff}, got ${templates.length}`);
    for (const tpl of templates) {
      assert.ok(
        tpl.equations.length >= minEquationsByDiff[diff],
        `Template ${tpl.id} in ${diff} has only ${tpl.equations.length} equations (expected >= ${minEquationsByDiff[diff]})`
      );
    }
  }
});

test('consecutive generated puzzles rotate structures, balance hidden roles, and maintain numeric diversity', () => {
  const recentTopos: string[] = [];
  const recentStructs: string[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < 12; i++) {
    const res = generateUniquePuzzle({
      operation: 'sub',
      difficulty: 'hard',
      seed: 90000 + i * 101,
      seenFingerprints: seen,
      recentTopologyIds: recentTopos,
      recentStructuralSignatures: recentStructs,
    });
    assert.equal(res.ok, true);
    if (!res.ok) continue;

    const p = res.puzzle;
    seen.add(p.fingerprint);
    recentTopos.push(p.topologyId);
    recentStructs.push(p.structuralSignature);

    assert.ok(p.equations.length >= 12, `Expected >= 12 equations in hard puzzle, got ${p.equations.length}`);

    // Verify balanced hidden roles (not only hiding results)
    const hiddenCells = p.cells.filter((c) => !c.given);
    assert.ok(hiddenCells.some((c) => c.roleFlags.isOp1), 'Should hide at least one op1 cell');
    assert.ok(hiddenCells.some((c) => c.roleFlags.isOp2), 'Should hide at least one op2 cell');
    assert.ok(hiddenCells.some((c) => c.roleFlags.isRes), 'Should hide at least one res cell');

    // Verify healthy numeric diversity (not repeating a single trivial value everywhere)
    const uniqueValues = new Set(p.cells.map((c) => c.solution));
    assert.ok(
      uniqueValues.size >= Math.floor(p.cells.length * 0.5),
      `Expected varied numbers in ${p.topologyId}, got ${uniqueValues.size}/${p.cells.length}`
    );
  }

  assert.ok(new Set(recentTopos).size >= 8, 'Expected >= 8 distinct topologies across 12 consecutive puzzles');
  assert.equal(new Set(recentStructs).size, 12, 'Expected 12 distinct structural signatures');
});

