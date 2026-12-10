import type { DifficultyLevel, OperationType, Puzzle } from './types';

export const OPERATION_META: Record<
  OperationType,
  { labelAr: string; symbol: string; descriptionAr: string }
> = {
  add: {
    labelAr: 'الجمع',
    symbol: '+',
    descriptionAr: 'كل صف أو عمود يمثل جمع رقمين للحصول على الثالث',
  },
  sub: {
    labelAr: 'الطرح',
    symbol: '−',
    descriptionAr: 'طرح الرقم الثاني من الأول للوصول إلى النتيجة',
  },
  mul: {
    labelAr: 'الضرب',
    symbol: '×',
    descriptionAr: 'ضرب رقمين متجاورين للوصول إلى حاصل الضرب',
  },
  div: {
    labelAr: 'القسمة',
    symbol: '÷',
    descriptionAr: 'قسمة العدد الأول على الثاني بأعداد صحيحة دون كسور',
  },
};

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  { labelAr: string; multiplier: number; hintAllowance: number; subtitleAr: string }
> = {
  beginner: {
    labelAr: 'مبتدئ',
    multiplier: 1.0,
    hintAllowance: 3,
    subtitleAr: 'شبكات خفيفة واستنتاج مباشر',
  },
  easy: {
    labelAr: 'سهل',
    multiplier: 1.3,
    hintAllowance: 3,
    subtitleAr: 'تقاطعات واضحة وسلاسل قصيرة',
  },
  medium: {
    labelAr: 'متوسط',
    multiplier: 1.7,
    hintAllowance: 2,
    subtitleAr: 'حلقات مترابطة وخانات مخفية أكثر',
  },
  hard: {
    labelAr: 'صعب',
    multiplier: 2.2,
    hintAllowance: 2,
    subtitleAr: 'شبكات متشابكة تتطلب ربط المعادلات',
  },
  expert: {
    labelAr: 'خبير',
    multiplier: 3.0,
    hintAllowance: 1,
    subtitleAr: 'بنى معقدة واستنتاج متعدد المراحل',
  },
};

export function calculatePuzzleScore(params: {
  puzzle: Puzzle;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
}): { score: number; accuracy: number } {
  const { puzzle, elapsedSeconds, mistakes, hintsUsed } = params;
  const hiddenCount = puzzle.cells.filter((c) => !c.given).length;
  const diffMeta = DIFFICULTY_META[puzzle.difficulty];

  const basePoints = hiddenCount * 100 * diffMeta.multiplier;
  const targetSeconds = Math.max(25, hiddenCount * 14 * diffMeta.multiplier);
  const timeRatio = Math.max(0, 1 - elapsedSeconds / (targetSeconds * 2.2));
  const timeBonus = Math.round(250 * diffMeta.multiplier * timeRatio);

  const mistakePenalty = mistakes * 45;
  const hintPenalty = hintsUsed * 70;
  const dailyBonus = puzzle.isDaily ? 150 : 0;

  const rawScore = Math.round(basePoints + timeBonus + dailyBonus - mistakePenalty - hintPenalty);
  const score = Math.max(50, rawScore);

  const totalActions = Math.max(1, hiddenCount + mistakes + hintsUsed);
  const accuracy = Math.max(
    10,
    Math.min(100, Math.round((hiddenCount / totalActions) * 100))
  );

  return { score, accuracy };
}

export const MAX_MISTAKES = 3;

export function getRemainingHearts(mistakes: number): number {
  return Math.max(0, MAX_MISTAKES - Math.max(0, mistakes));
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
