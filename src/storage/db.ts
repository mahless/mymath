import { buildBackupPayload, serializeBackup, type MindGamesBackupV1 } from '../engine/backup';
import { writeJsonToLinkedHandle } from '../utils/localBackupFile';
import { buildDailyWorkoutStorageId } from '../engine/dailyWorkout';
import type {
  CompletedGameResult,
  CrosswordPuzzle,
  DailyWorkoutSession,
  DifficultyLevel,
  OperationType,
  Puzzle,
  SavedCrosswordState,
  SavedGameState,
  SavedSudokuState,
  SavedXOState,
  SeenPuzzleRecord,
  SudokuPuzzle,
  UserSettings,
} from '../engine/types';

const DB_NAME = 'mathcross_pwa_db';
const DB_VERSION = 1;

const STORES = {
  SEEN: 'seen_puzzles',
  ACTIVE: 'active_game',
  RESULTS: 'results',
  SETTINGS: 'settings',
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  playerName: '',
  savedPlayers: [],
  theme: 'system',
  soundEnabled: true,
  hapticsEnabled: true,
  instantVerify: true,
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB not supported'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORES.SEEN)) {
        const seenStore = db.createObjectStore(STORES.SEEN, { keyPath: 'fingerprint' });
        seenStore.createIndex('op_diff', ['operation', 'difficulty'], { unique: false });
        seenStore.createIndex('viewedAt', 'viewedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.ACTIVE)) {
        db.createObjectStore(STORES.ACTIVE, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.RESULTS)) {
        const resStore = db.createObjectStore(STORES.RESULTS, {
          keyPath: 'id',
          autoIncrement: true,
        });
        resStore.createIndex('op_diff', ['operation', 'difficulty'], { unique: false });
        resStore.createIndex('dailyDate', 'dailyDate', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function recordSeenPuzzle(puzzle: Puzzle): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readwrite');
    const store = tx.objectStore(STORES.SEEN);
    const existing = await reqToPromise<SeenPuzzleRecord | undefined>(
      store.get(puzzle.fingerprint)
    );
    if (!existing) {
      const record: SeenPuzzleRecord = {
        fingerprint: puzzle.fingerprint,
        structuralSignature: puzzle.structuralSignature,
        topologyId: puzzle.topologyId,
        operation: puzzle.operation,
        difficulty: puzzle.difficulty,
        viewedAt: Date.now(),
        completed: false,
      };
      store.put(record);
    }
    await txDone(tx);
  } catch {
    // Fallback ignored if storage restricted
  }
}

export async function markSeenPuzzleCompleted(fingerprint: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readwrite');
    const store = tx.objectStore(STORES.SEEN);
    const existing = await reqToPromise<SeenPuzzleRecord | undefined>(store.get(fingerprint));
    if (existing) {
      store.put({ ...existing, completed: true });
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export interface SeenTierContext {
  fingerprints: Set<string>;
  recentStructuralSignatures: string[];
  recentTopologyIds: string[];
  totalSeenInTier: number;
}

export async function getSeenContext(
  operation: OperationType,
  difficulty: DifficultyLevel
): Promise<SeenTierContext> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readonly');
    const store = tx.objectStore(STORES.SEEN);
    const idx = store.index('op_diff');
    const records = await reqToPromise<SeenPuzzleRecord[]>(
      idx.getAll(IDBKeyRange.only([operation, difficulty]))
    );
    records.sort((a, b) => a.viewedAt - b.viewedAt);

    return {
      fingerprints: new Set(records.map((r) => r.fingerprint)),
      recentStructuralSignatures: records.slice(-16).map((r) => r.structuralSignature),
      recentTopologyIds: records.slice(-10).map((r) => r.topologyId),
      totalSeenInTier: records.length,
    };
  } catch {
    return {
      fingerprints: new Set(),
      recentStructuralSignatures: [],
      recentTopologyIds: [],
      totalSeenInTier: 0,
    };
  }
}

export async function getAllSeenRecords(): Promise<SeenPuzzleRecord[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readonly');
    const records = await reqToPromise<SeenPuzzleRecord[]>(tx.objectStore(STORES.SEEN).getAll());
    return records.sort((a, b) => b.viewedAt - a.viewedAt);
  } catch {
    return [];
  }
}

export async function clearSeenHistoryForTier(
  operation: OperationType,
  difficulty: DifficultyLevel
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readwrite');
    const store = tx.objectStore(STORES.SEEN);
    const idx = store.index('op_diff');
    const records = await reqToPromise<SeenPuzzleRecord[]>(
      idx.getAll(IDBKeyRange.only([operation, difficulty]))
    );
    for (const r of records) {
      store.delete(r.fingerprint);
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function saveActiveGame(state: SavedGameState): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).put(state);
    await txDone(tx);
  } catch {
    // ignore
  }
}

const VALID_OPS = new Set<string>(['add', 'sub', 'mul', 'div']);
const VALID_DIFFS = new Set<string>(['beginner', 'easy', 'medium', 'hard', 'expert']);

function isValidSavedGame(state: unknown): state is SavedGameState {
  if (!state || typeof state !== 'object') return false;
  const s = state as SavedGameState;
  const p = s.puzzle;
  if (!p || typeof p !== 'object') return false;
  if (!VALID_OPS.has(p.operation) || !VALID_DIFFS.has(p.difficulty)) return false;
  if (!Array.isArray(p.cells) || !Array.isArray(p.equations) || p.cells.length === 0) return false;
  if (!s.inputs || typeof s.inputs !== 'object') return false;
  if (typeof s.mistakes === 'number' && s.mistakes >= 3) return false;
  return true;
}

export async function loadActiveGame(id = 'current'): Promise<SavedGameState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readonly');
    const state = await reqToPromise<SavedGameState | undefined>(
      tx.objectStore(STORES.ACTIVE).get(id)
    );
    if (!state || !isValidSavedGame(state)) return null;
    return state;
  } catch {
    return null;
  }
}

export async function deleteActiveGame(id = 'current'): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).delete(id);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function saveCompletedResult(
  result: Omit<CompletedGameResult, 'id'>
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.RESULTS, 'readwrite');
    tx.objectStore(STORES.RESULTS).add(result);
    await txDone(tx);
    scheduleLinkedBackupSync();
  } catch {
    // ignore
  }
}

export async function getAllResults(): Promise<CompletedGameResult[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.RESULTS, 'readonly');
    const all = await reqToPromise<CompletedGameResult[]>(tx.objectStore(STORES.RESULTS).getAll());
    return all
      .filter(
        (r) =>
          r &&
          (VALID_OPS.has(r.operation) ||
            r.gameMode === 'sudoku' ||
            r.gameMode === 'xo' ||
            r.gameMode === 'crossword' ||
            r.gameMode === 'daily_workout') &&
          VALID_DIFFS.has(r.difficulty) &&
          typeof r.completedAt === 'number'
      )
      .map((r) => ({
        ...r,
        playerName: typeof r.playerName === 'string' ? r.playerName : undefined,
      }))
      .sort((a, b) => b.completedAt - a.completedAt);
  } catch {
    return [];
  }
}

function isValidSavedSudoku(state: unknown): state is SavedSudokuState {
  if (!state || typeof state !== 'object') return false;
  const s = state as SavedSudokuState;
  const p = s.puzzle;
  if (!p || typeof p !== 'object') return false;
  if (!VALID_DIFFS.has(p.difficulty)) return false;
  if (![4, 6, 9].includes(p.size) || !Array.isArray(p.cells) || p.cells.length !== p.size * p.size) {
    return false;
  }
  if (!s.inputs || typeof s.inputs !== 'object') return false;
  if (typeof s.mistakes === 'number' && s.mistakes >= 3) return false;
  return true;
}

export async function saveActiveSudokuGame(state: SavedSudokuState): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).put(state);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function loadActiveSudokuGame(): Promise<SavedSudokuState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readonly');
    const state = await reqToPromise<SavedSudokuState | undefined>(
      tx.objectStore(STORES.ACTIVE).get('current_sudoku')
    );
    if (!state || !isValidSavedSudoku(state)) return null;
    return state;
  } catch {
    return null;
  }
}

export async function deleteActiveSudokuGame(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).delete('current_sudoku');
    await txDone(tx);
  } catch {
    // ignore
  }
}

const VALID_XO_VARIANTS = new Set<string>(['classic3', 'infinity3', 'classic4']);
const VALID_XO_DIFFS = new Set<string>(['easy', 'medium', 'expert']);
const VALID_XO_MODES = new Set<string>(['ai', 'pvp']);

function isValidSavedXO(state: unknown): state is SavedXOState {
  if (!state || typeof state !== 'object') return false;
  const s = state as SavedXOState;
  if (!s.config || !s.game || !s.scoreboard) return false;
  if (!VALID_XO_VARIANTS.has(s.config.variant) || !VALID_XO_DIFFS.has(s.config.difficulty)) {
    return false;
  }
  if (!VALID_XO_MODES.has(s.config.mode)) return false;
  if (typeof s.scoreboard.roundNumber !== 'number') return false;
  if (!Array.isArray(s.game.board) || (s.game.board.length !== 9 && s.game.board.length !== 16)) {
    return false;
  }
  return true;
}

export async function saveActiveXOGame(state: SavedXOState): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).put(state);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function loadActiveXOGame(): Promise<SavedXOState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readonly');
    const state = await reqToPromise<SavedXOState | undefined>(
      tx.objectStore(STORES.ACTIVE).get('current_xo')
    );
    if (!state || !isValidSavedXO(state)) return null;
    return state;
  } catch {
    return null;
  }
}

export async function deleteActiveXOGame(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).delete('current_xo');
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function recordSeenSudokuPuzzle(puzzle: SudokuPuzzle): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readwrite');
    const store = tx.objectStore(STORES.SEEN);
    const existing = await reqToPromise<SeenPuzzleRecord | undefined>(store.get(puzzle.fingerprint));
    if (!existing) {
      const record: SeenPuzzleRecord = {
        fingerprint: puzzle.fingerprint,
        structuralSignature: puzzle.structuralSignature || `sudoku_${puzzle.size}`,
        topologyId: `sudoku_${puzzle.size}`,
        operation: 'sudoku' as unknown as OperationType,
        difficulty: puzzle.difficulty,
        viewedAt: Date.now(),
        completed: false,
      };
      store.put(record);
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export interface SeenSudokuContext {
  fingerprints: Set<string>;
  seenPatterns: Set<string>;
  recentPatterns: string[];
}

export async function getSeenSudokuContext(difficulty: DifficultyLevel): Promise<SeenSudokuContext> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readonly');
    const idx = tx.objectStore(STORES.SEEN).index('op_diff');
    const records = await reqToPromise<SeenPuzzleRecord[]>(
      idx.getAll(IDBKeyRange.only(['sudoku', difficulty]))
    );
    records.sort((a, b) => a.viewedAt - b.viewedAt);
    const patternList = records
      .map((r) => r.structuralSignature)
      .filter((s) => typeof s === 'string' && !s.startsWith('sudoku_'));

    return {
      fingerprints: new Set(records.map((r) => r.fingerprint)),
      seenPatterns: new Set(patternList),
      recentPatterns: patternList,
    };
  } catch {
    return {
      fingerprints: new Set(),
      seenPatterns: new Set(),
      recentPatterns: [],
    };
  }
}

export async function getSeenSudokuFingerprints(difficulty: DifficultyLevel): Promise<Set<string>> {
  const ctx = await getSeenSudokuContext(difficulty);
  return ctx.fingerprints;
}

export interface SeenCrosswordContext extends SeenTierContext {
  recentWordCounts: Record<string, number>;
  recentCategoryCounts: Record<string, number>;
  recentClues: Set<string>;
}

export async function recordSeenCrosswordPuzzle(puzzle: CrosswordPuzzle): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readwrite');
    const store = tx.objectStore(STORES.SEEN);
    const existing = await reqToPromise<SeenPuzzleRecord | undefined>(store.get(puzzle.fingerprint));
    if (!existing) {
      const record: SeenPuzzleRecord = {
        fingerprint: puzzle.fingerprint,
        structuralSignature: puzzle.structuralSignature,
        topologyId: puzzle.topologyId,
        operation: 'crossword' as unknown as OperationType,
        difficulty: puzzle.difficulty,
        viewedAt: Date.now(),
        completed: false,
        words: puzzle.words.map((w) => w.answer),
        clues: puzzle.words.map((w) => w.clue),
        categories: puzzle.words.map((w) => w.category),
      };
      store.put(record);
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function getSeenCrosswordContext(
  difficulty: DifficultyLevel
): Promise<SeenCrosswordContext> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readonly');
    const idx = tx.objectStore(STORES.SEEN).index('op_diff');
    const [tierRecords, allCrosswordRecords] = await Promise.all([
      reqToPromise<SeenPuzzleRecord[]>(idx.getAll(IDBKeyRange.only(['crossword', difficulty]))),
      reqToPromise<SeenPuzzleRecord[]>(
        idx.getAll(IDBKeyRange.bound(['crossword', ''], ['crossword', '\uffff']))
      ),
    ]);

    tierRecords.sort((a, b) => a.viewedAt - b.viewedAt);
    allCrosswordRecords.sort((a, b) => a.viewedAt - b.viewedAt);

    const recentWordCounts: Record<string, number> = {};
    const recentCategoryCounts: Record<string, number> = {};
    const recentClues = new Set<string>();

    // Inspect the last 35 seen Crossword puzzles across difficulties (newest last)
    const recentWindow = allCrosswordRecords.slice(-35);
    const len = recentWindow.length;
    recentWindow.forEach((rec, i) => {
      const distFromLatest = len - 1 - i; // 0 = most recent
      const wordWeight = distFromLatest < 12 ? 1.5 : distFromLatest < 24 ? 1.0 : 0.5;
      if (Array.isArray(rec.words)) {
        for (const w of rec.words) {
          recentWordCounts[w] = (recentWordCounts[w] ?? 0) + wordWeight;
        }
      }
      if (distFromLatest < 20 && Array.isArray(rec.clues)) {
        for (const c of rec.clues) {
          recentClues.add(c);
        }
      }
      if (distFromLatest < 10 && Array.isArray(rec.categories)) {
        const catWeight = distFromLatest < 4 ? 1.0 : 0.5;
        for (const cat of rec.categories) {
          recentCategoryCounts[cat] = (recentCategoryCounts[cat] ?? 0) + catWeight;
        }
      }
    });

    return {
      fingerprints: new Set(tierRecords.map((r) => r.fingerprint)),
      recentStructuralSignatures: tierRecords.slice(-60).map((r) => r.structuralSignature),
      recentTopologyIds: tierRecords.slice(-40).map((r) => r.topologyId),
      totalSeenInTier: tierRecords.length,
      recentWordCounts,
      recentCategoryCounts,
      recentClues,
    };
  } catch {
    return {
      fingerprints: new Set(),
      recentStructuralSignatures: [],
      recentTopologyIds: [],
      totalSeenInTier: 0,
      recentWordCounts: {},
      recentCategoryCounts: {},
      recentClues: new Set(),
    };
  }
}

export async function clearSeenCrosswordHistoryForTier(
  difficulty: DifficultyLevel
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SEEN, 'readwrite');
    const store = tx.objectStore(STORES.SEEN);
    const idx = store.index('op_diff');
    const records = await reqToPromise<SeenPuzzleRecord[]>(
      idx.getAll(IDBKeyRange.only(['crossword', difficulty]))
    );
    for (const r of records) {
      store.delete(r.fingerprint);
    }
    await txDone(tx);
  } catch {
    // ignore
  }
}

function isValidSavedCrossword(state: unknown): state is SavedCrosswordState {
  if (!state || typeof state !== 'object') return false;
  const s = state as SavedCrosswordState;
  const p = s.puzzle;
  if (!p || typeof p !== 'object') return false;
  if (!VALID_DIFFS.has(p.difficulty)) return false;
  if (typeof p.rows !== 'number' || typeof p.cols !== 'number' || p.rows < 5 || p.cols < 5) {
    return false;
  }
  if (!Array.isArray(p.cells) || p.cells.length !== p.rows * p.cols) return false;
  if (!Array.isArray(p.words) || p.words.length < 4) return false;
  if (!s.inputs || typeof s.inputs !== 'object') return false;
  return true;
}

export async function saveActiveCrosswordGame(state: SavedCrosswordState): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).put(state);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function loadActiveCrosswordGame(): Promise<SavedCrosswordState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readonly');
    const state = await reqToPromise<SavedCrosswordState | undefined>(
      tx.objectStore(STORES.ACTIVE).get('current_crossword')
    );
    if (!state || !isValidSavedCrossword(state)) return null;
    return state;
  } catch {
    return null;
  }
}

export async function deleteActiveCrosswordGame(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).delete('current_crossword');
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function saveDailyWorkoutSession(session: DailyWorkoutSession): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readwrite');
    tx.objectStore(STORES.ACTIVE).put(session);
    await txDone(tx);
    scheduleLinkedBackupSync();
  } catch {
    // ignore
  }
}

export async function loadDailyWorkoutSession(
  dateStr: string,
  playerName: string
): Promise<DailyWorkoutSession | null> {
  try {
    const db = await openDB();
    const id = buildDailyWorkoutStorageId(dateStr, playerName);
    const tx = db.transaction(STORES.ACTIVE, 'readonly');
    const row = await reqToPromise<DailyWorkoutSession | undefined>(
      tx.objectStore(STORES.ACTIVE).get(id)
    );
    if (!row || typeof row !== 'object' || !Array.isArray(row.completedStages)) {
      return null;
    }
    return row;
  } catch {
    return null;
  }
}

export async function getAllDailyWorkoutSessions(): Promise<DailyWorkoutSession[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.ACTIVE, 'readonly');
    const all = await reqToPromise<unknown[]>(tx.objectStore(STORES.ACTIVE).getAll());
    return all.filter(
      (item): item is DailyWorkoutSession =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as DailyWorkoutSession).id === 'string' &&
            (item as DailyWorkoutSession).id.startsWith('daily_workout:') &&
            Array.isArray((item as DailyWorkoutSession).completedStages)
        )
    );
  } catch {
    return [];
  }
}

export async function exportFullBackup(): Promise<MindGamesBackupV1> {
  const [settings, results, seenRecords, dailyWorkouts] = await Promise.all([
    loadSettings(),
    getAllResults(),
    getAllSeenRecords(),
    getAllDailyWorkoutSessions(),
  ]);
  return buildBackupPayload({
    settings,
    results,
    seenRecords,
    dailyWorkouts,
  });
}

export async function importFullBackup(backup: MindGamesBackupV1): Promise<{
  importedResults: number;
  importedSeen: number;
  importedWorkouts: number;
  mergedSettings: UserSettings;
}> {
  const [existingSettings, existingResults, existingSeen, existingWorkouts] = await Promise.all([
    loadSettings(),
    getAllResults(),
    getAllSeenRecords(),
    getAllDailyWorkoutSessions(),
  ]);

  const mergedPlayers = Array.from(
    new Set([
      ...(existingSettings.savedPlayers ?? []),
      ...(backup.settings.savedPlayers ?? []),
      ...(backup.settings.playerName.trim() ? [backup.settings.playerName.trim()] : []),
    ])
  );

  const mergedSettings: UserSettings = {
    ...existingSettings,
    playerName: existingSettings.playerName.trim()
      ? existingSettings.playerName
      : backup.settings.playerName.trim(),
    savedPlayers: mergedPlayers,
  };
  await saveSettings(mergedSettings);

  const db = await openDB();

  // Deduplicate existing results by (fingerprint + completedAt + gameMode + playerName)
  const existingResultKeys = new Set(
    existingResults.map(
      (r) =>
        `${r.puzzleFingerprint}::${r.completedAt}::${r.gameMode ?? 'mathcross'}::${(r.playerName ?? '').trim()}`
    )
  );
  const existingSeenMap = new Map(existingSeen.map((s) => [s.fingerprint, s]));
  const existingWorkoutMap = new Map(existingWorkouts.map((w) => [w.id, w]));

  let importedResults = 0;
  let importedSeen = 0;
  let importedWorkouts = 0;

  const tx = db.transaction([STORES.RESULTS, STORES.SEEN, STORES.ACTIVE], 'readwrite');
  const resultsStore = tx.objectStore(STORES.RESULTS);
  const seenStore = tx.objectStore(STORES.SEEN);
  const activeStore = tx.objectStore(STORES.ACTIVE);

  for (const r of backup.results) {
    const key = `${r.puzzleFingerprint}::${r.completedAt}::${r.gameMode ?? 'mathcross'}::${(r.playerName ?? '').trim()}`;
    if (!existingResultKeys.has(key)) {
      existingResultKeys.add(key);
      const { id: _ignoreId, ...cleanResult } = r;
      resultsStore.add(cleanResult);
      importedResults++;
    }
  }

  for (const s of backup.seenRecords) {
    const prev = existingSeenMap.get(s.fingerprint);
    if (!prev) {
      seenStore.put(s);
      existingSeenMap.set(s.fingerprint, s);
      importedSeen++;
    } else if (s.completed && !prev.completed) {
      seenStore.put({ ...prev, completed: true });
    }
  }

  for (const w of backup.dailyWorkouts) {
    const prev = existingWorkoutMap.get(w.id);
    if (
      !prev ||
      (w.status === 'completed' && prev.status !== 'completed') ||
      w.completedStages.length > prev.completedStages.length
    ) {
      activeStore.put(w);
      importedWorkouts++;
    }
  }

  await txDone(tx);
  scheduleLinkedBackupSync();

  return {
    importedResults,
    importedSeen,
    importedWorkouts,
    mergedSettings,
  };
}

export async function clearAllHistory(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORES.RESULTS, STORES.SEEN, STORES.ACTIVE], 'readwrite');
    tx.objectStore(STORES.RESULTS).clear();
    tx.objectStore(STORES.SEEN).clear();
    const activeStore = tx.objectStore(STORES.ACTIVE);
    const activeKeys = await reqToPromise<IDBValidKey[]>(activeStore.getAllKeys());
    for (const k of activeKeys) {
      if (typeof k === 'string' && k.startsWith('daily_workout:')) {
        activeStore.delete(k);
      }
    }
    await txDone(tx);
    scheduleLinkedBackupSync();
  } catch {
    // ignore
  }
}

export async function hasCompletedDaily(dateStr: string): Promise<CompletedGameResult | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.RESULTS, 'readonly');
    const idx = tx.objectStore(STORES.RESULTS).index('dailyDate');
    const items = await reqToPromise<CompletedGameResult[]>(idx.getAll(IDBKeyRange.only(dateStr)));
    const match = items.find((r) => r.isDaily && r.gameMode !== 'crossword');
    return match ?? null;
  } catch {
    return null;
  }
}

export async function hasCompletedDailyCrossword(
  dateStr: string
): Promise<CompletedGameResult | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.RESULTS, 'readonly');
    const idx = tx.objectStore(STORES.RESULTS).index('dailyDate');
    const items = await reqToPromise<CompletedGameResult[]>(idx.getAll(IDBKeyRange.only(dateStr)));
    const match = items.find((r) => r.isDaily && r.gameMode === 'crossword');
    return match ?? null;
  } catch {
    return null;
  }
}

export async function loadSettings(): Promise<UserSettings> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readonly');
    const row = await reqToPromise<{ key: string; value: UserSettings } | undefined>(
      tx.objectStore(STORES.SETTINGS).get('user_settings')
    );
    if (!row || !row.value || typeof row.value !== 'object') return DEFAULT_SETTINGS;
    const raw = row.value as Partial<UserSettings>;
    const validTheme =
      raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system'
        ? raw.theme
        : DEFAULT_SETTINGS.theme;
    const savedPlayers = Array.isArray(raw.savedPlayers)
      ? Array.from(
          new Set(
            raw.savedPlayers
              .filter((p): p is string => typeof p === 'string')
              .map((p) => p.trim())
              .filter(Boolean)
          )
        )
      : [];
    return {
      playerName: typeof raw.playerName === 'string' ? raw.playerName : '',
      savedPlayers,
      theme: validTheme,
      soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
      hapticsEnabled:
        typeof raw.hapticsEnabled === 'boolean'
          ? raw.hapticsEnabled
          : DEFAULT_SETTINGS.hapticsEnabled,
      instantVerify: typeof raw.instantVerify === 'boolean' ? raw.instantVerify : DEFAULT_SETTINGS.instantVerify,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readwrite');
    tx.objectStore(STORES.SETTINGS).put({ key: 'user_settings', value: settings });
    await txDone(tx);
  } catch {
    // ignore
  }
}

const LINKED_BACKUP_KEY = 'linked_backup_file';

export async function loadLinkedBackupFileHandle(): Promise<FileSystemFileHandle | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readonly');
    const row = await reqToPromise<{ key: string; handle: FileSystemFileHandle } | undefined>(
      tx.objectStore(STORES.SETTINGS).get(LINKED_BACKUP_KEY)
    );
    if (!row || !row.handle || typeof row.handle.createWritable !== 'function') {
      return null;
    }
    return row.handle;
  } catch {
    return null;
  }
}

export async function saveLinkedBackupFileHandle(handle: FileSystemFileHandle): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readwrite');
    tx.objectStore(STORES.SETTINGS).put({ key: LINKED_BACKUP_KEY, handle });
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function clearLinkedBackupFileHandle(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readwrite');
    tx.objectStore(STORES.SETTINGS).delete(LINKED_BACKUP_KEY);
    await txDone(tx);
  } catch {
    // ignore
  }
}

let linkedSyncTimer: number | null = null;

function scheduleLinkedBackupSync(): void {
  if (typeof window === 'undefined') return;
  if (linkedSyncTimer !== null) {
    window.clearTimeout(linkedSyncTimer);
  }
  linkedSyncTimer = window.setTimeout(async () => {
    linkedSyncTimer = null;
    try {
      const handle = await loadLinkedBackupFileHandle();
      if (!handle) return;
      const payload = await exportFullBackup();
      const result = await writeJsonToLinkedHandle(handle, serializeBackup(payload), false);
      if (result === 'not_found') {
        await clearLinkedBackupFileHandle();
      }
    } catch {
      // ignore background sync failures
    }
  }, 400);
}


