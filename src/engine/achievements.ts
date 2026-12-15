import { isResultWin } from './stats';
import type { CompletedGameResult, DailyWorkoutSession } from './types';

export interface DailyStreakSummary {
  currentStreak: number;
  longestStreak: number;
  totalDailyDays: number;
  completedDates: string[];
}

export type AchievementIconKey =
  | 'trophy'
  | 'shield'
  | 'grid'
  | 'crown'
  | 'book'
  | 'stars'
  | 'flame'
  | 'medal';

export interface AchievementBadge {
  id: string;
  titleAr: string;
  descriptionAr: string;
  unlocked: boolean;
  iconKey: AchievementIconKey;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function shiftIsoDateDays(dateStr: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeDailyStreaks(params: {
  results: readonly CompletedGameResult[];
  dailyWorkouts: readonly DailyWorkoutSession[];
  todayDateStr: string;
  playerFilter?: string;
}): DailyStreakSummary {
  const { results, dailyWorkouts, todayDateStr, playerFilter = 'all' } = params;
  const dateSet = new Set<string>();
  const normalizedFilter = playerFilter.trim();

  const matchesPlayer = (name?: string): boolean => {
    if (normalizedFilter === 'all' || normalizedFilter === '') return true;
    return (name?.trim() || '') === normalizedFilter;
  };

  for (const w of dailyWorkouts) {
    if (w.status === 'completed' && ISO_DATE_RE.test(w.dateStr) && matchesPlayer(w.playerName)) {
      dateSet.add(w.dateStr);
    }
  }

  for (const r of results) {
    if (
      r.isDaily &&
      r.dailyDate &&
      ISO_DATE_RE.test(r.dailyDate) &&
      isResultWin(r) &&
      matchesPlayer(r.playerName)
    ) {
      dateSet.add(r.dailyDate);
    }
  }

  const completedDates = Array.from(dateSet).sort();
  if (completedDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalDailyDays: 0,
      completedDates: [],
    };
  }

  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < completedDates.length; i++) {
    if (shiftIsoDateDays(completedDates[i - 1], 1) === completedDates[i]) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  const yesterdayStr = shiftIsoDateDays(todayDateStr, -1);
  let cursor = dateSet.has(todayDateStr)
    ? todayDateStr
    : dateSet.has(yesterdayStr)
      ? yesterdayStr
      : null;

  let currentStreak = 0;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftIsoDateDays(cursor, -1);
  }

  return {
    currentStreak,
    longestStreak,
    totalDailyDays: completedDates.length,
    completedDates,
  };
}

export function evaluateAchievements(params: {
  results: readonly CompletedGameResult[];
  streaks: DailyStreakSummary;
}): {
  badges: AchievementBadge[];
  unlockedCount: number;
} {
  const { results, streaks } = params;
  const wins = results.filter(isResultWin);

  const hasAnyWin = wins.length > 0;
  const hasPerfectPuzzle = wins.some(
    (r) =>
      r.gameMode !== 'xo' &&
      r.accuracy >= 100 &&
      r.mistakes === 0
  );
  const hasSudoku9x9Win = wins.some(
    (r) =>
      r.gameMode === 'sudoku' &&
      (r.sudokuSize === 9 ||
        r.difficulty === 'medium' ||
        r.difficulty === 'hard' ||
        r.difficulty === 'expert')
  );
  const hasXOExpertWin = wins.some(
    (r) =>
      r.gameMode === 'xo' &&
      r.xoOpponent !== 'pvp' &&
      r.difficulty === 'expert'
  );
  const hasCrosswordHardWin = wins.some(
    (r) =>
      r.gameMode === 'crossword' &&
      (r.difficulty === 'hard' || r.difficulty === 'expert')
  );

  const wonModes = new Set<string>();
  for (const r of wins) {
    wonModes.add(r.gameMode ?? 'mathcross');
  }
  const hasAllFourGames =
    wonModes.has('mathcross') &&
    wonModes.has('sudoku') &&
    wonModes.has('xo') &&
    wonModes.has('crossword');

  const badges: AchievementBadge[] = [
    {
      id: 'first_win',
      titleAr: 'أول انتصار',
      descriptionAr: 'الفوز بأول جولة في أي لعبة',
      unlocked: hasAnyWin,
      iconKey: 'trophy',
    },
    {
      id: 'perfectionist',
      titleAr: 'دقة كاملة',
      descriptionAr: 'حل لغز بدقة 100% دون أي خطأ',
      unlocked: hasPerfectPuzzle,
      iconKey: 'shield',
    },
    {
      id: 'sudoku_9x9',
      titleAr: 'سيد 9×9',
      descriptionAr: 'إتمام شبكة سودوكو 9×9 كاملة',
      unlocked: hasSudoku9x9Win,
      iconKey: 'grid',
    },
    {
      id: 'xo_expert',
      titleAr: 'قاهر الخبير',
      descriptionAr: 'الفوز على Ai بمستوى خبير في X.O',
      unlocked: hasXOExpertWin,
      iconKey: 'crown',
    },
    {
      id: 'crossword_pro',
      titleAr: 'سيد الكلمات',
      descriptionAr: 'حل كلمات متقاطعة بمستوى صعب أو خبير',
      unlocked: hasCrosswordHardWin,
      iconKey: 'book',
    },
    {
      id: 'all_rounder',
      titleAr: 'عقل متكامل',
      descriptionAr: 'تحقيق فوز في كل الألعاب الأربعة',
      unlocked: hasAllFourGames,
      iconKey: 'stars',
    },
    {
      id: 'streak_3',
      titleAr: 'مثابرة 3 أيام',
      descriptionAr: 'إكمال التمرين اليومي 3 أيام متتالية',
      unlocked: streaks.longestStreak >= 3,
      iconKey: 'flame',
    },
    {
      id: 'streak_7',
      titleAr: 'أسبوع متواصل',
      descriptionAr: 'سلسلة 7 أيام متتالية في التحدي اليومي',
      unlocked: streaks.longestStreak >= 7,
      iconKey: 'medal',
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  return { badges, unlockedCount };
}
