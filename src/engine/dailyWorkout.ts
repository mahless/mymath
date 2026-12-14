import { createRng, hashStringToSeed } from './prng';
import type {
  DailyWorkoutSession,
  DailyWorkoutStageResult,
  OperationType,
} from './types';

export interface DailyWorkoutStageMeta {
  stage: 1 | 2 | 3;
  mode: 'mathcross' | 'sudoku' | 'crossword';
  titleAr: string;
  shortLabelAr: string;
  descriptionAr: string;
}

export const DAILY_WORKOUT_STAGES: readonly DailyWorkoutStageMeta[] = [
  {
    stage: 1,
    mode: 'mathcross',
    titleAr: 'شبكة حسابية خفيفة',
    shortLabelAr: 'حساب',
    descriptionAr: 'معادلات حسابية متقاطعة لتنشيط البديهة',
  },
  {
    stage: 2,
    mode: 'sudoku',
    titleAr: 'لغز سودوكو صغير',
    shortLabelAr: 'سودوكو 4×4',
    descriptionAr: 'شبكة منطقية سريعة بالأرقام من 1 إلى 4',
  },
  {
    stage: 3,
    mode: 'crossword',
    titleAr: 'كلمات متقاطعة مصغّرة',
    shortLabelAr: 'كلمات 5×5',
    descriptionAr: 'شبكة عربية فصحى ختامية لنيل الشارة اليومية',
  },
] as const;

export function buildDailyWorkoutStorageId(dateStr: string, playerName: string): string {
  const key = playerName.trim().toLowerCase() || '_default';
  return `daily_workout:${dateStr}:${key}`;
}

export function getDailyWorkoutMathOperation(dateStr: string): OperationType {
  const seed = hashStringToSeed(`daily_workout_math_op:${dateStr}`);
  const rng = createRng(seed);
  const ops: OperationType[] = ['add', 'sub', 'mul', 'div'];
  return rng.pick(ops);
}

export function getDailyWorkoutMathSeed(dateStr: string): number {
  return hashStringToSeed(`daily_workout_math:${dateStr}`);
}

export function getDailyWorkoutSudokuSeed(dateStr: string): number {
  return hashStringToSeed(`daily_workout_sudoku:${dateStr}`);
}

export function getDailyWorkoutCrosswordSeed(dateStr: string): number {
  return hashStringToSeed(`daily_workout_crossword:${dateStr}`);
}

export function createFreshDailyWorkoutSession(
  dateStr: string,
  playerName: string
): DailyWorkoutSession {
  return {
    id: buildDailyWorkoutStorageId(dateStr, playerName),
    dateStr,
    playerName: playerName.trim(),
    currentStage: 1,
    completedStages: [],
    status: 'in_progress',
    totalScore: 0,
    totalElapsedSeconds: 0,
    avgAccuracy: 0,
  };
}

export function computeDailyWorkoutTotals(stages: readonly DailyWorkoutStageResult[]): {
  totalScore: number;
  totalElapsedSeconds: number;
  avgAccuracy: number;
} {
  if (stages.length === 0) {
    return { totalScore: 0, totalElapsedSeconds: 0, avgAccuracy: 0 };
  }
  const totalScore = Math.round(stages.reduce((acc, st) => acc + st.score, 0));
  const totalElapsedSeconds = Math.round(stages.reduce((acc, st) => acc + st.elapsedSeconds, 0));
  const avgAccuracy = Math.round(
    stages.reduce((acc, st) => acc + st.accuracy, 0) / stages.length
  );
  return { totalScore, totalElapsedSeconds, avgAccuracy };
}

export function recordStageInDailyWorkout(
  session: DailyWorkoutSession,
  stageResult: DailyWorkoutStageResult
): DailyWorkoutSession {
  const filtered = session.completedStages.filter((s) => s.stage !== stageResult.stage);
  const completedStages = [...filtered, stageResult].sort((a, b) => a.stage - b.stage);
  const totals = computeDailyWorkoutTotals(completedStages);
  const isComplete = completedStages.length >= 3;

  const nextStage: 1 | 2 | 3 = isComplete
    ? 3
    : completedStages.some((s) => s.stage === 1) && !completedStages.some((s) => s.stage === 2)
      ? 2
      : completedStages.some((s) => s.stage === 2) && !completedStages.some((s) => s.stage === 3)
        ? 3
        : 1;

  return {
    ...session,
    completedStages,
    currentStage: nextStage,
    status: isComplete ? 'completed' : 'in_progress',
    totalScore: totals.totalScore,
    totalElapsedSeconds: totals.totalElapsedSeconds,
    avgAccuracy: totals.avgAccuracy,
    completedAt: isComplete ? session.completedAt ?? Date.now() : undefined,
  };
}
