import { DIFFICULTY_META } from './scoring';
import type { CompletedGameResult, DifficultyLevel } from './types';

const DIFFICULTY_ORDER: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

export function isResultWin(res: CompletedGameResult): boolean {
  if (typeof res.won === 'boolean') {
    return res.won;
  }
  if (res.gameMode === 'xo') {
    return res.accuracy >= 100;
  }
  return true;
}

export interface StatsSummary {
  totalCount: number;
  winsCount: number;
  winRate: number | null;
  avgAccuracy: number;
  bestScore: number;
  bestTime: number | null;
  dailyBadgesCount: number;
}

export function computeStatsSummary(results: readonly CompletedGameResult[]): StatsSummary {
  const totalCount = results.length;
  const wins = results.filter(isResultWin);
  const winsCount = wins.length;
  const winRate = totalCount > 0 ? Math.round((winsCount / totalCount) * 100) : null;

  const avgAccuracy =
    totalCount > 0
      ? Math.round(results.reduce((acc, r) => acc + r.accuracy, 0) / totalCount)
      : 0;

  const bestScore = winsCount > 0 ? Math.max(...wins.map((r) => r.score)) : 0;
  const bestTime = winsCount > 0 ? Math.min(...wins.map((r) => r.elapsedSeconds)) : null;

  const badgeDates = new Set<string>();
  for (const res of wins) {
    if (res.gameMode === 'daily_workout' && res.dailyDate) {
      badgeDates.add(res.dailyDate);
    }
  }

  return {
    totalCount,
    winsCount,
    winRate,
    avgAccuracy,
    bestScore,
    bestTime,
    dailyBadgesCount: badgeDates.size,
  };
}

export interface DifficultyPersonalBest {
  difficulty: DifficultyLevel;
  labelAr: string;
  totalCount: number;
  winsCount: number;
  winRate: number | null;
  bestScore: number | null;
  bestTime: number | null;
}

export function computeDifficultyPersonalBests(
  results: readonly CompletedGameResult[]
): DifficultyPersonalBest[] {
  return DIFFICULTY_ORDER.map((diff) => {
    const items = results.filter((r) => r.difficulty === diff);
    const wins = items.filter(isResultWin);
    const totalCount = items.length;
    const winsCount = wins.length;

    return {
      difficulty: diff,
      labelAr: DIFFICULTY_META[diff].labelAr,
      totalCount,
      winsCount,
      winRate: totalCount > 0 ? Math.round((winsCount / totalCount) * 100) : null,
      bestScore: winsCount > 0 ? Math.max(...wins.map((w) => w.score)) : null,
      bestTime: winsCount > 0 ? Math.min(...wins.map((w) => w.elapsedSeconds)) : null,
    };
  });
}
