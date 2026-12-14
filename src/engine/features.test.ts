import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackupPayload, parseAndValidateBackup, serializeBackup } from './backup';
import {
  buildDailyWorkoutStorageId,
  createFreshDailyWorkoutSession,
  getDailyWorkoutCrosswordSeed,
  getDailyWorkoutMathOperation,
  getDailyWorkoutMathSeed,
  getDailyWorkoutSudokuSeed,
  recordStageInDailyWorkout,
} from './dailyWorkout';
import { computeDifficultyPersonalBests, computeStatsSummary, isResultWin } from './stats';
import type { CompletedGameResult, UserSettings } from './types';

function makeResult(overrides: Partial<CompletedGameResult>): CompletedGameResult {
  return {
    puzzleFingerprint: 'fp_1',
    operation: 'add',
    difficulty: 'beginner',
    topologyId: 't1',
    isDaily: false,
    elapsedSeconds: 45,
    score: 200,
    accuracy: 95,
    hintsUsed: 0,
    mistakes: 0,
    completedAt: 1700000000000,
    ...overrides,
  };
}

test('computeStatsSummary computes win rate, best score/time over wins only, and daily badge count', () => {
  const results: CompletedGameResult[] = [
    makeResult({ difficulty: 'beginner', score: 250, elapsedSeconds: 30, won: true }),
    makeResult({
      difficulty: 'beginner',
      score: 999, // hypothetical non-win shouldn't become personal best
      elapsedSeconds: 5,
      accuracy: 40,
      won: false,
    }),
    makeResult({
      gameMode: 'xo',
      difficulty: 'medium',
      score: 180,
      elapsedSeconds: 20,
      accuracy: 50, // legacy XO loss
    }),
    makeResult({
      gameMode: 'daily_workout',
      isDaily: true,
      dailyDate: '2026-12-12',
      difficulty: 'beginner',
      score: 620,
      elapsedSeconds: 110,
      won: true,
    }),
    makeResult({
      gameMode: 'daily_workout',
      isDaily: true,
      dailyDate: '2026-12-12', // same date shouldn't double-count badge
      difficulty: 'beginner',
      score: 500,
      elapsedSeconds: 130,
      won: true,
    }),
  ];

  const summary = computeStatsSummary(results);
  assert.equal(summary.totalCount, 5);
  assert.equal(summary.winsCount, 3);
  assert.equal(summary.winRate, 60);
  assert.equal(summary.bestScore, 620);
  assert.equal(summary.bestTime, 30);
  assert.equal(summary.dailyBadgesCount, 1);
  assert.equal(isResultWin(results[1]), false);
  assert.equal(isResultWin(results[2]), false);
});

test('computeDifficultyPersonalBests computes per-difficulty best score, fastest time, and win rate', () => {
  const results: CompletedGameResult[] = [
    makeResult({ difficulty: 'easy', score: 310, elapsedSeconds: 52, won: true }),
    makeResult({ difficulty: 'easy', score: 420, elapsedSeconds: 41, won: true }),
    makeResult({ difficulty: 'easy', score: 0, elapsedSeconds: 12, won: false }),
    makeResult({ difficulty: 'hard', score: 880, elapsedSeconds: 140, won: true }),
  ];

  const rows = computeDifficultyPersonalBests(results);
  assert.equal(rows.length, 5);

  const easy = rows.find((r) => r.difficulty === 'easy')!;
  assert.equal(easy.totalCount, 3);
  assert.equal(easy.winsCount, 2);
  assert.equal(easy.winRate, 67);
  assert.equal(easy.bestScore, 420);
  assert.equal(easy.bestTime, 41);

  const hard = rows.find((r) => r.difficulty === 'hard')!;
  assert.equal(hard.totalCount, 1);
  assert.equal(hard.winRate, 100);
  assert.equal(hard.bestScore, 880);
  assert.equal(hard.bestTime, 140);

  const expert = rows.find((r) => r.difficulty === 'expert')!;
  assert.equal(expert.totalCount, 0);
  assert.equal(expert.winRate, null);
  assert.equal(expert.bestScore, null);
  assert.equal(expert.bestTime, null);
});

test('dailyWorkout seeds are deterministic per date and track 3-stage completion accurately', () => {
  assert.equal(getDailyWorkoutMathOperation('2026-12-13'), getDailyWorkoutMathOperation('2026-12-13'));
  assert.equal(getDailyWorkoutMathSeed('2026-12-13'), getDailyWorkoutMathSeed('2026-12-13'));
  assert.equal(getDailyWorkoutSudokuSeed('2026-12-13'), getDailyWorkoutSudokuSeed('2026-12-13'));
  assert.equal(getDailyWorkoutCrosswordSeed('2026-12-13'), getDailyWorkoutCrosswordSeed('2026-12-13'));
  assert.notEqual(getDailyWorkoutSudokuSeed('2026-12-13'), getDailyWorkoutSudokuSeed('2026-12-14'));
  assert.equal(buildDailyWorkoutStorageId('2026-12-13', 'محمد'), 'daily_workout:2026-12-13:محمد');

  let session = createFreshDailyWorkoutSession('2026-12-13', 'محمد');
  assert.equal(session.currentStage, 1);
  assert.equal(session.status, 'in_progress');

  session = recordStageInDailyWorkout(session, {
    stage: 1,
    mode: 'mathcross',
    labelAr: 'حساب',
    score: 210,
    accuracy: 100,
    elapsedSeconds: 25,
    hintsUsed: 0,
    mistakes: 0,
  });
  assert.equal(session.currentStage, 2);
  assert.equal(session.status, 'in_progress');
  assert.equal(session.totalScore, 210);

  session = recordStageInDailyWorkout(session, {
    stage: 2,
    mode: 'sudoku',
    labelAr: 'سودوكو',
    score: 180,
    accuracy: 90,
    elapsedSeconds: 30,
    hintsUsed: 0,
    mistakes: 1,
  });
  assert.equal(session.currentStage, 3);
  assert.equal(session.status, 'in_progress');

  session = recordStageInDailyWorkout(session, {
    stage: 3,
    mode: 'crossword',
    labelAr: 'كلمات',
    score: 240,
    accuracy: 80,
    elapsedSeconds: 45,
    hintsUsed: 1,
    mistakes: 0,
  });
  assert.equal(session.status, 'completed');
  assert.equal(session.totalScore, 630);
  assert.equal(session.totalElapsedSeconds, 100);
  assert.equal(session.avgAccuracy, 90);
  assert.ok(typeof session.completedAt === 'number');
});

test('backup serialization and validation round-trip cleanly and reject invalid payloads', () => {
  const settings: UserSettings = {
    playerName: 'محمد',
    savedPlayers: ['محمد', 'سارة'],
    theme: 'dark',
    soundEnabled: false,
    instantVerify: true,
  };
  const session = recordStageInDailyWorkout(
    createFreshDailyWorkoutSession('2026-12-13', 'محمد'),
    {
      stage: 1,
      mode: 'mathcross',
      labelAr: 'حساب',
      score: 200,
      accuracy: 100,
      elapsedSeconds: 20,
      hintsUsed: 0,
      mistakes: 0,
    }
  );
  const payload = buildBackupPayload({
    settings,
    results: [makeResult({ playerName: 'محمد', score: 350, won: true })],
    seenRecords: [
      {
        fingerprint: 'fp_1',
        structuralSignature: 'sig_1',
        topologyId: 't1',
        operation: 'add',
        difficulty: 'beginner',
        viewedAt: 1700000000000,
        completed: true,
      },
    ],
    dailyWorkouts: [session],
  });

  const raw = serializeBackup(payload);
  const parsed = parseAndValidateBackup(raw);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.settings.playerName, 'محمد');
    assert.deepEqual(parsed.data.settings.savedPlayers, ['محمد', 'سارة']);
    assert.equal(parsed.data.results.length, 1);
    assert.equal(parsed.data.seenRecords.length, 1);
    assert.equal(parsed.data.dailyWorkouts.length, 1);
  }

  const badJson = parseAndValidateBackup('{not json');
  assert.equal(badJson.ok, false);

  const wrongApp = parseAndValidateBackup(JSON.stringify({ schemaVersion: 2, app: 'other' }));
  assert.equal(wrongApp.ok, false);
});
