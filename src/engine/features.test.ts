import assert from 'node:assert/strict';
import test from 'node:test';
import { computeDailyStreaks, evaluateAchievements } from './achievements';
import { generateUniquePuzzle } from './generator';
import { explainMathCrossHint, explainSudokuHint } from './hints';
import { generateSudokuPuzzle } from './sudoku';
import type { CompletedGameResult, DailyWorkoutSession } from './types';
import { HAPTIC_PATTERNS, triggerHaptic } from '../utils/haptics';

function patternTotalMs(pattern: number | number[]): number {
  return Array.isArray(pattern) ? pattern.reduce((sum, n) => sum + n, 0) : pattern;
}

test('haptics patterns give noticeably longer vibration on error and respect enabled flag', () => {
  const tapMs = patternTotalMs(HAPTIC_PATTERNS.tap);
  const successMs = patternTotalMs(HAPTIC_PATTERNS.success);
  const errorMs = patternTotalMs(HAPTIC_PATTERNS.error);

  assert.ok(
    errorMs > tapMs * 5 && errorMs > successMs * 2,
    `Expected error vibration (${errorMs}ms) to be noticeably longer than tap (${tapMs}ms) and success (${successMs}ms)`
  );

  const calls: (number | number[])[] = [];
  const fakeNav = {
    vibrate: (p: number | number[]) => {
      calls.push(p);
      return true;
    },
  };

  assert.equal(triggerHaptic('error', false, fakeNav), false);
  assert.equal(calls.length, 0);

  assert.equal(triggerHaptic('error', true, fakeNav), true);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], HAPTIC_PATTERNS.error);

  assert.equal(triggerHaptic('tap', true, {}), false);
});

test('explainSudokuHint returns concise 1-line deduction for missing unit cell and naked single', () => {
  const puzzle = generateSudokuPuzzle({
    difficulty: 'beginner',
    seenFingerprints: new Set(),
    seed: 123456,
  });

  // Fill all of row 0 except one editable cell so it triggers single missing in row
  const row0Editable = puzzle.cells.filter((c) => c.row === 0 && !c.given);
  assert.ok(row0Editable.length > 0);
  const inputs: Record<number, number> = {};
  for (let i = 1; i < row0Editable.length; i++) {
    inputs[row0Editable[i].index] = row0Editable[i].solution;
  }

  const target = row0Editable[0];
  const hint = explainSudokuHint(puzzle, inputs, target.index);
  assert.ok(hint);
  assert.equal(hint.cellIndex, target.index);
  assert.equal(hint.value, target.solution);
  assert.equal(hint.reasonAr, 'الرقم الوحيد الناقص في هذا الصف');
  assert.ok(hint.reasonAr.length <= 65, 'Hint explanation should remain concise');

  // Fully solved board yields null
  const allSolved: Record<number, number> = {};
  for (const c of puzzle.cells) {
    if (!c.given) allSolved[c.index] = c.solution;
  }
  assert.equal(explainSudokuHint(puzzle, allSolved, null), null);
});

test('explainMathCrossHint returns concise equation explanation when 2 operands are known', () => {
  const gen = generateUniquePuzzle({
    operation: 'add',
    difficulty: 'beginner',
    seenFingerprints: new Set(),
    seed: 777111,
  });
  assert.equal(gen.ok, true);
  if (!gen.ok) return;

  const puzzle = gen.puzzle;
  const eq = puzzle.equations[0];
  const missingIdx = eq.cellIndices.find((idx) => !puzzle.cells[idx].given);
  assert.notEqual(missingIdx, undefined);

  // Fill all other cells in eq[0]
  const inputs: Record<number, string> = {};
  for (const idx of eq.cellIndices) {
    if (idx !== missingIdx && !puzzle.cells[idx].given) {
      inputs[idx] = String(puzzle.cells[idx].solution);
    }
  }

  const hint = explainMathCrossHint(puzzle, inputs, missingIdx!);
  assert.ok(hint);
  assert.equal(hint.cellIndex, missingIdx);
  assert.equal(hint.value, puzzle.cells[missingIdx!].solution);
  assert.ok(
    hint.reasonAr.startsWith('تكتمل المعادلة:'),
    `Expected completing-equation explanation, got "${hint.reasonAr}"`
  );
  assert.ok(hint.reasonAr.length <= 65, 'MathCross hint explanation should stay concise');
});

test('computeDailyStreaks calculates active and longest streaks across dates and player filters', () => {
  const makeWorkout = (dateStr: string, playerName: string): DailyWorkoutSession => ({
    id: `daily_workout:${dateStr}:${playerName}`,
    dateStr,
    playerName,
    currentStage: 3,
    completedStages: [],
    totalScore: 900,
    totalElapsedSeconds: 90,
    avgAccuracy: 95,
    status: 'completed',
    completedAt: Date.now(),
  });

  const workouts: DailyWorkoutSession[] = [
    makeWorkout('2026-12-01', 'أحمد'),
    makeWorkout('2026-12-02', 'أحمد'),
    makeWorkout('2026-12-03', 'أحمد'),
    makeWorkout('2026-12-04', 'أحمد'),
    makeWorkout('2026-12-10', 'أحمد'),
    makeWorkout('2026-12-11', 'أحمد'),
    makeWorkout('2026-12-12', 'سارة'),
  ];

  const ahmedStreaks = computeDailyStreaks({
    results: [],
    dailyWorkouts: workouts,
    todayDateStr: '2026-12-12', // yesterday (2026-12-11) continues active streak!
    playerFilter: 'أحمد',
  });

  assert.equal(ahmedStreaks.currentStreak, 2);
  assert.equal(ahmedStreaks.longestStreak, 4);
  assert.equal(ahmedStreaks.totalDailyDays, 6);

  const brokenStreak = computeDailyStreaks({
    results: [],
    dailyWorkouts: workouts,
    todayDateStr: '2026-12-15',
    playerFilter: 'أحمد',
  });
  assert.equal(brokenStreak.currentStreak, 0);
  assert.equal(brokenStreak.longestStreak, 4);
});

test('evaluateAchievements unlocks expected badges cleanly', () => {
  const baseResults: CompletedGameResult[] = [
    {
      puzzleFingerprint: 'm1',
      operation: 'add',
      gameMode: 'mathcross',
      difficulty: 'beginner',
      topologyId: 't1',
      isDaily: false,
      elapsedSeconds: 30,
      score: 400,
      accuracy: 100,
      hintsUsed: 0,
      mistakes: 0,
      won: true,
      completedAt: 1,
    },
    {
      puzzleFingerprint: 's1',
      operation: 'add',
      gameMode: 'sudoku',
      sudokuSize: 9,
      difficulty: 'hard',
      topologyId: 'sudoku_9',
      isDaily: false,
      elapsedSeconds: 200,
      score: 700,
      accuracy: 95,
      hintsUsed: 1,
      mistakes: 1,
      won: true,
      completedAt: 2,
    },
    {
      puzzleFingerprint: 'x1',
      operation: 'add',
      gameMode: 'xo',
      xoVariant: 'infinity3',
      xoOpponent: 'ai',
      difficulty: 'expert',
      topologyId: 'xo_infinity3',
      isDaily: false,
      elapsedSeconds: 45,
      score: 600,
      accuracy: 100,
      hintsUsed: 0,
      mistakes: 0,
      won: true,
      completedAt: 3,
    },
    {
      puzzleFingerprint: 'c1',
      operation: 'add',
      gameMode: 'crossword',
      crosswordSize: 6,
      difficulty: 'hard',
      topologyId: 'cw1',
      isDaily: false,
      elapsedSeconds: 180,
      score: 650,
      accuracy: 92,
      hintsUsed: 1,
      mistakes: 2,
      won: true,
      completedAt: 4,
    },
  ];

  const { badges, unlockedCount } = evaluateAchievements({
    results: baseResults,
    streaks: {
      currentStreak: 3,
      longestStreak: 3,
      totalDailyDays: 3,
      completedDates: ['2026-12-10', '2026-12-11', '2026-12-12'],
    },
  });

  assert.equal(badges.length, 8);
  assert.equal(unlockedCount, 7); // all except streak_7
  assert.equal(badges.find((b) => b.id === 'streak_7')?.unlocked, false);
  assert.equal(badges.find((b) => b.id === 'all_rounder')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'xo_expert')?.unlocked, true);
});
