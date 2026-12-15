import type {
  CompletedGameResult,
  DailyWorkoutSession,
  DifficultyLevel,
  GameMode,
  OperationType,
  SeenPuzzleRecord,
  UserSettings,
} from './types';

export interface MindGamesBackupV1 {
  schemaVersion: 1;
  app: 'mind-games';
  exportedAt: number;
  settings: UserSettings;
  results: CompletedGameResult[];
  seenRecords: SeenPuzzleRecord[];
  dailyWorkouts: DailyWorkoutSession[];
}

const VALID_OPS = new Set<string>(['add', 'sub', 'mul', 'div', 'sudoku', 'crossword']);
const VALID_DIFFS = new Set<string>(['beginner', 'easy', 'medium', 'hard', 'expert']);
const VALID_MODES = new Set<string>(['mathcross', 'sudoku', 'xo', 'crossword', 'daily_workout']);

export function buildBackupPayload(params: {
  settings: UserSettings;
  results: CompletedGameResult[];
  seenRecords: SeenPuzzleRecord[];
  dailyWorkouts: DailyWorkoutSession[];
}): MindGamesBackupV1 {
  return {
    schemaVersion: 1,
    app: 'mind-games',
    exportedAt: Date.now(),
    settings: params.settings,
    results: params.results,
    seenRecords: params.seenRecords,
    dailyWorkouts: params.dailyWorkouts,
  };
}

export function serializeBackup(payload: MindGamesBackupV1): string {
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(
  rawJson: string
): { ok: true; data: MindGamesBackupV1 } | { ok: false; errorAr: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      errorAr: 'تعذّر قراءة ملف النسخة الاحتياطية. تأكد من اختيار ملف JSON صالح.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, errorAr: 'صيغة ملف النسخة الاحتياطية غير صالحة.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== 1 || obj.app !== 'mind-games') {
    return {
      ok: false,
      errorAr: 'هذا الملف لا يخص نسخة متوافقة من تطبيق ألعاب العقل.',
    };
  }

  if (!Array.isArray(obj.results) || !Array.isArray(obj.seenRecords)) {
    return {
      ok: false,
      errorAr: 'الملف لا يحتوي على بيانات السجل المطلوبة.',
    };
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Partial<UserSettings>;

  const validTheme =
    rawSettings.theme === 'light' ||
    rawSettings.theme === 'dark' ||
    rawSettings.theme === 'system'
      ? rawSettings.theme
      : 'system';

  const savedPlayers = Array.isArray(rawSettings.savedPlayers)
    ? Array.from(
        new Set(
          rawSettings.savedPlayers
            .filter((p): p is string => typeof p === 'string')
            .map((p) => p.trim())
            .filter(Boolean)
        )
      )
    : [];

  const cleanSettings: UserSettings = {
    playerName: typeof rawSettings.playerName === 'string' ? rawSettings.playerName.trim() : '',
    savedPlayers,
    theme: validTheme,
    soundEnabled: typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : true,
    hapticsEnabled:
      typeof rawSettings.hapticsEnabled === 'boolean' ? rawSettings.hapticsEnabled : true,
    instantVerify: typeof rawSettings.instantVerify === 'boolean' ? rawSettings.instantVerify : true,
  };

  const cleanResults: CompletedGameResult[] = [];
  for (const item of obj.results) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Partial<CompletedGameResult>;
    if (
      typeof r.puzzleFingerprint !== 'string' ||
      !VALID_DIFFS.has(String(r.difficulty)) ||
      typeof r.completedAt !== 'number' ||
      typeof r.score !== 'number' ||
      typeof r.elapsedSeconds !== 'number' ||
      typeof r.accuracy !== 'number'
    ) {
      continue;
    }

    const mode: GameMode = VALID_MODES.has(String(r.gameMode))
      ? (r.gameMode as GameMode)
      : 'mathcross';
    const op: OperationType = ['add', 'sub', 'mul', 'div'].includes(String(r.operation))
      ? (r.operation as OperationType)
      : 'add';

    cleanResults.push({
      playerName: typeof r.playerName === 'string' && r.playerName.trim() ? r.playerName.trim() : undefined,
      gameMode: mode,
      sudokuSize: typeof r.sudokuSize === 'number' ? r.sudokuSize : undefined,
      xoVariant: r.xoVariant,
      xoOpponent: r.xoOpponent,
      crosswordSize: typeof r.crosswordSize === 'number' ? r.crosswordSize : undefined,
      puzzleFingerprint: r.puzzleFingerprint,
      operation: op,
      difficulty: r.difficulty as DifficultyLevel,
      topologyId: typeof r.topologyId === 'string' ? r.topologyId : 'unknown',
      isDaily: Boolean(r.isDaily),
      dailyDate: typeof r.dailyDate === 'string' ? r.dailyDate : undefined,
      elapsedSeconds: Math.max(0, Math.round(r.elapsedSeconds)),
      score: Math.max(0, Math.round(r.score)),
      accuracy: Math.max(0, Math.min(100, Math.round(r.accuracy))),
      hintsUsed: typeof r.hintsUsed === 'number' ? Math.max(0, r.hintsUsed) : 0,
      mistakes: typeof r.mistakes === 'number' ? Math.max(0, r.mistakes) : 0,
      won: typeof r.won === 'boolean' ? r.won : undefined,
      dailyStagesCount: typeof r.dailyStagesCount === 'number' ? r.dailyStagesCount : undefined,
      completedAt: r.completedAt,
    });
  }

  const cleanSeen: SeenPuzzleRecord[] = [];
  for (const item of obj.seenRecords) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Partial<SeenPuzzleRecord>;
    if (
      typeof s.fingerprint !== 'string' ||
      typeof s.structuralSignature !== 'string' ||
      !VALID_OPS.has(String(s.operation)) ||
      !VALID_DIFFS.has(String(s.difficulty)) ||
      typeof s.viewedAt !== 'number'
    ) {
      continue;
    }
    cleanSeen.push({
      fingerprint: s.fingerprint,
      structuralSignature: s.structuralSignature,
      topologyId: typeof s.topologyId === 'string' ? s.topologyId : 'unknown',
      operation: s.operation as OperationType,
      difficulty: s.difficulty as DifficultyLevel,
      viewedAt: s.viewedAt,
      completed: Boolean(s.completed),
      words: Array.isArray(s.words) ? s.words.filter((w): w is string => typeof w === 'string') : undefined,
      clues: Array.isArray(s.clues) ? s.clues.filter((c): c is string => typeof c === 'string') : undefined,
      categories: Array.isArray(s.categories)
        ? s.categories.filter((c): c is string => typeof c === 'string')
        : undefined,
    });
  }

  const cleanDailyWorkouts: DailyWorkoutSession[] = [];
  if (Array.isArray(obj.dailyWorkouts)) {
    for (const item of obj.dailyWorkouts) {
      if (!item || typeof item !== 'object') continue;
      const d = item as Partial<DailyWorkoutSession>;
      if (
        typeof d.id !== 'string' ||
        typeof d.dateStr !== 'string' ||
        !Array.isArray(d.completedStages)
      ) {
        continue;
      }
      cleanDailyWorkouts.push({
        id: d.id,
        dateStr: d.dateStr,
        playerName: typeof d.playerName === 'string' ? d.playerName : '',
        currentStage: d.currentStage === 2 || d.currentStage === 3 ? d.currentStage : 1,
        completedStages: d.completedStages,
        status: d.status === 'completed' ? 'completed' : 'in_progress',
        totalScore: typeof d.totalScore === 'number' ? d.totalScore : 0,
        totalElapsedSeconds: typeof d.totalElapsedSeconds === 'number' ? d.totalElapsedSeconds : 0,
        avgAccuracy: typeof d.avgAccuracy === 'number' ? d.avgAccuracy : 0,
        completedAt: typeof d.completedAt === 'number' ? d.completedAt : undefined,
      });
    }
  }

  return {
    ok: true,
    data: {
      schemaVersion: 1,
      app: 'mind-games',
      exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : Date.now(),
      settings: cleanSettings,
      results: cleanResults,
      seenRecords: cleanSeen,
      dailyWorkouts: cleanDailyWorkouts,
    },
  };
}
