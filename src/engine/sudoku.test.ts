import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SUDOKU_DIFFICULTY_CONFIGS,
  calculateSudokuScore,
  computeSudokuPatternSignature,
  countSudokuSolutions,
  evaluateSudokuProgress,
  generateSudokuPuzzle,
  solveSudokuLogically,
} from './sudoku';
import type { DifficultyLevel } from './types';

const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

test('every Sudoku difficulty generates a valid uniquely solvable grid with expected size and density', () => {
  for (const diff of DIFFICULTIES) {
    const cfg = SUDOKU_DIFFICULTY_CONFIGS[diff];
    const puzzle = generateSudokuPuzzle({ difficulty: diff, seed: 12345 });

    assert.equal(puzzle.size, cfg.size);
    assert.equal(puzzle.cells.length, cfg.size * cfg.size);

    const givenCount = puzzle.cells.filter((c) => c.given).length;
    assert.ok(
      givenCount >= cfg.givenCount && givenCount <= cfg.givenCount + 6,
      `Expected ~${cfg.givenCount} givens for ${diff}, got ${givenCount}`
    );

    // Check uniqueness of the generated puzzle
    const board = puzzle.cells.map((c) => (c.given ? c.solution : 0));
    const solCount = countSudokuSolutions(board, puzzle.size, puzzle.boxRows, puzzle.boxCols, 2);
    assert.equal(solCount, 1, `Sudoku ${diff} should have a unique solution`);

    // Check solution validity across rows, cols, boxes
    for (let r = 0; r < puzzle.size; r++) {
      const rowVals = new Set(puzzle.cells.filter((c) => c.row === r).map((c) => c.solution));
      assert.equal(rowVals.size, puzzle.size);
    }
    for (let c = 0; c < puzzle.size; c++) {
      const colVals = new Set(puzzle.cells.filter((cell) => cell.col === c).map((cell) => cell.solution));
      assert.equal(colVals.size, puzzle.size);
    }
    for (let b = 0; b < puzzle.size; b++) {
      const boxVals = new Set(puzzle.cells.filter((cell) => cell.box === b).map((cell) => cell.solution));
      assert.equal(boxVals.size, puzzle.size);
    }
  }
});

test('evaluateSudokuProgress detects completed rows and columns and full victory', () => {
  const puzzle = generateSudokuPuzzle({ difficulty: 'beginner', seed: 777 });
  const inputs: Record<number, number> = {};

  // Fill row 0 completely with correct solutions
  for (const cell of puzzle.cells) {
    if (cell.row === 0 && !cell.given) {
      inputs[cell.index] = cell.solution;
    }
  }
  const rowCheck = evaluateSudokuProgress(puzzle, inputs);
  assert.equal(rowCheck.completedRows.has(0), true);
  assert.equal(rowCheck.allValid, false);

  // Pick a column not yet completed by row 0 givens, then fill it completely
  const targetCol = [0, 1, 2, 3].find((c) => !rowCheck.completedCols.has(c)) ?? 1;
  for (const cell of puzzle.cells) {
    if (cell.col === targetCol && !cell.given) {
      inputs[cell.index] = cell.solution;
    }
  }
  const rowColCheck = evaluateSudokuProgress(puzzle, inputs);
  assert.equal(rowColCheck.completedRows.has(0), true);
  assert.equal(rowColCheck.completedCols.has(targetCol), true);

  // Fill remaining cells -> full victory
  for (const cell of puzzle.cells) {
    if (!cell.given) {
      inputs[cell.index] = cell.solution;
    }
  }
  const winCheck = evaluateSudokuProgress(puzzle, inputs);
  assert.equal(winCheck.allFilled, true);
  assert.equal(winCheck.allValid, true);
  assert.equal(winCheck.completedRows.size, puzzle.size);
  assert.equal(winCheck.completedCols.size, puzzle.size);
  assert.equal(winCheck.completedBoxes.size, puzzle.size);

  // Introduce 1 wrong cell -> invalidates that row, col, and box and flags incorrect
  const target = puzzle.cells.find((c) => !c.given)!;
  const wrongVal = target.solution === 1 ? 2 : 1;
  const badCheck = evaluateSudokuProgress(puzzle, { ...inputs, [target.index]: wrongVal });
  assert.equal(badCheck.allValid, false);
  assert.equal(badCheck.completedRows.has(target.row), false);
  assert.equal(badCheck.completedCols.has(target.col), false);
  assert.equal(badCheck.completedBoxes.has(target.box), false);
  assert.equal(badCheck.incorrectCellIndices.includes(target.index), true);
});

test('Sudoku scoring scales with difficulty and deduplication skips seen fingerprints and patterns', () => {
  const p1 = generateSudokuPuzzle({ difficulty: 'beginner', seed: 999 });
  const seen = new Set([p1.fingerprint]);
  const seenPatterns = new Set([p1.structuralSignature]);
  const p2 = generateSudokuPuzzle({
    difficulty: 'beginner',
    seed: 999,
    seenFingerprints: seen,
    seenPatterns,
  });
  assert.notEqual(p1.fingerprint, p2.fingerprint);
  assert.notEqual(p1.structuralSignature, p2.structuralSignature);

  const easyScore = calculateSudokuScore({ puzzle: p1, elapsedSeconds: 30, mistakes: 0, hintsUsed: 0 });
  const hardP = generateSudokuPuzzle({ difficulty: 'hard', seed: 999 });
  const hardScore = calculateSudokuScore({ puzzle: hardP, elapsedSeconds: 30, mistakes: 0, hintsUsed: 0 });
  assert.ok(hardScore.score > easyScore.score);
});

test('consecutive Sudoku generations produce unique puzzles and unique layout patterns without repeating', () => {
  for (const diff of ['beginner', 'easy', 'medium'] as DifficultyLevel[]) {
    const fingerprints = new Set<string>();
    const patterns = new Set<string>();
    const recentPatterns: string[] = [];

    for (let i = 0; i < 15; i++) {
      const p = generateSudokuPuzzle({
        difficulty: diff,
        seenFingerprints: fingerprints,
        seenPatterns: patterns,
        recentPatterns,
      });
      assert.equal(fingerprints.has(p.fingerprint), false, `Duplicate puzzle in ${diff} at step ${i}`);
      assert.equal(patterns.has(p.structuralSignature), false, `Duplicate pattern in ${diff} at step ${i}`);
      fingerprints.add(p.fingerprint);
      patterns.add(p.structuralSignature);
      recentPatterns.push(p.structuralSignature);
    }
  }
});

test('computeSudokuPatternSignature treats rotated and mirrored layouts as the same pattern', () => {
  // 4x4 board with corner-top-left given and (1,2) given
  const b1 = [
    1, 0, 0, 0,
    0, 0, 2, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  // Rotated 90 deg clockwise: (0,0)->(0,3), (1,2)->(2,2)
  const bRot90 = [
    0, 0, 0, 3,
    0, 0, 0, 0,
    0, 0, 4, 0,
    0, 0, 0, 0,
  ];
  assert.equal(computeSudokuPatternSignature(b1, 4), computeSudokuPatternSignature(bRot90, 4));
});

test('solveSudokuLogically calibrates human techniques and 9x9 puzzles maintain balanced box givens', () => {
  for (const diff of ['beginner', 'easy'] as DifficultyLevel[]) {
    for (let s = 1; s <= 4; s++) {
      const p = generateSudokuPuzzle({ difficulty: diff, seed: 5000 + s * 113 });
      const board = p.cells.map((c) => (c.given ? c.solution : 0));
      const analysis = solveSudokuLogically(board, p.size, p.boxRows, p.boxCols);
      assert.equal(
        analysis.solvedLogically,
        true,
        `${diff} seed ${s} should be logically solvable without guessing (remaining=${analysis.remainingEmpty})`
      );
      assert.equal(analysis.remainingEmpty, 0);
    }
  }

  for (const diff of ['medium', 'hard', 'expert'] as DifficultyLevel[]) {
    const p = generateSudokuPuzzle({ difficulty: diff, seed: 80808 });
    const boxGivenCounts = new Array<number>(p.size).fill(0);
    for (const c of p.cells) {
      if (c.given) boxGivenCounts[c.box] += 1;
    }
    const minBoxGivens = Math.min(...boxGivenCounts);
    assert.ok(
      minBoxGivens >= 1,
      `Expected every 3x3 box in ${diff} to contain at least 1 given, got ${JSON.stringify(boxGivenCounts)}`
    );
  }
});

test('no Sudoku difficulty spawns with an already-completed row, column, or box', () => {
  for (const diff of DIFFICULTIES) {
    for (let s = 0; s < 15; s++) {
      const p = generateSudokuPuzzle({ difficulty: diff, seed: 3000 + s * 97 });
      const rowG = new Array<number>(p.size).fill(0);
      const colG = new Array<number>(p.size).fill(0);
      const boxG = new Array<number>(p.size).fill(0);
      for (const c of p.cells) {
        if (c.given) {
          rowG[c.row]++;
          colG[c.col]++;
          boxG[c.box]++;
        }
      }
      assert.ok(rowG.every((v) => v < p.size), `${diff} seed ${s} had a pre-solved row: ${rowG}`);
      assert.ok(colG.every((v) => v < p.size), `${diff} seed ${s} had a pre-solved col: ${colG}`);
      assert.ok(boxG.every((v) => v < p.size), `${diff} seed ${s} had a pre-solved box: ${boxG}`);
    }
  }
});

