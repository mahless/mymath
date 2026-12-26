import { AlertTriangle, X } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CrosswordPlayView } from './components/CrosswordPlayView';
import { GamePlayView } from './components/GamePlayView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StatsModal } from './components/StatsModal';
import { SudokuPlayView } from './components/SudokuPlayView';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { TitleScreen } from './components/TitleScreen';
import { XOOnlineView } from './components/XOOnlineView';
import { XOPlayView } from './components/XOPlayView';
import { auth } from './firebase/config';
import {
  extractRoomCodeFromSearch,
  getPlayerMarkInRoom,
} from './engine/xoOnline';
import type { XORoomData } from './engine/xoOnline';
import {
  OnlineRoomError,
  createOnlineXORoom,
  ensureOnlineAuthUser,
  joinOnlineXORoom,
  leaveOnlineXORoom,
  resetOnlineSeries,
  startNextOnlineRound,
  submitOnlineXOMove,
  subscribeToOnlineXORoom,
} from './services/xoOnlineService';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  CROSSWORD_DIFFICULTY_META,
  calculateCrosswordScore,
  evaluateCrosswordProgress,
  generateUniqueCrosswordPuzzle,
} from './engine/crossword';
import { ARABIC_CROSSWORD_ALPHABET, resolveCrosswordCharForCell } from './engine/crosswordLexicon';
import {
  computeDailyWorkoutTotals,
  createFreshDailyWorkoutSession,
  getDailyWorkoutCrosswordSeed,
  getDailyWorkoutMathOperation,
  getDailyWorkoutSudokuSeed,
  recordStageInDailyWorkout,
} from './engine/dailyWorkout';
import { computeDailyStreaks } from './engine/achievements';
import {
  generateUniquePuzzle,
  getTodayDateString,
} from './engine/generator';
import { explainMathCrossHint, explainSudokuHint } from './engine/hints';
import { isResultWin } from './engine/stats';
import { DIFFICULTY_META, MAX_MISTAKES, calculatePuzzleScore } from './engine/scoring';
import { evaluatePuzzleProgress } from './engine/solver';
import {
  SUDOKU_DIFFICULTY_CONFIGS,
  calculateSudokuScore,
  evaluateSudokuProgress,
  generateSudokuPuzzle,
} from './engine/sudoku';
import {
  XO_DIFFICULTY_META,
  applyXOAction,
  applyXOMove,
  calculateXOScore,
  chooseAIMoveAction,
  createInitialScoreboard,
  createInitialXOBoard,
  getBestHintAction,
  getSeriesWinner,
  needsPieceSelectionToMove,
  undoLastXOMove,
} from './engine/xo';
import type {
  CompletedGameResult,
  CrosswordDirection,
  CrosswordPuzzle,
  CrosswordWordSlot,
  DailyWorkoutSession,
  DifficultyLevel,
  GameMode,
  HomeTabMode,
  OperationType,
  Puzzle,
  SavedCrosswordState,
  SavedGameState,
  SavedSudokuState,
  SavedXOState,
  SeenPuzzleRecord,
  SudokuPuzzle,
  UserSettings,
  XOBoardState,
  XOGameConfig,
  XOScoreboard,
} from './engine/types';
import {
  DEFAULT_SETTINGS,
  clearAllHistory,
  clearSeenCrosswordHistoryForTier,
  clearSeenHistoryForTier,
  deleteActiveCrosswordGame,
  deleteActiveGame,
  deleteActiveSudokuGame,
  deleteActiveXOGame,
  exportFullBackup,
  getAllDailyWorkoutSessions,
  getAllResults,
  getAllSeenRecords,
  getSeenContext,
  getSeenCrosswordContext,
  getSeenSudokuContext,
  importFullBackup,
  loadActiveCrosswordGame,
  loadActiveGame,
  loadActiveSudokuGame,
  loadActiveXOGame,
  loadDailyWorkoutSession,
  loadSettings,
  markSeenPuzzleCompleted,
  recordSeenCrosswordPuzzle,
  recordSeenPuzzle,
  recordSeenSudokuPuzzle,
  saveActiveCrosswordGame,
  saveActiveGame,
  saveActiveSudokuGame,
  saveActiveXOGame,
  saveCompletedResult,
  saveDailyWorkoutSession,
  saveSettings,
} from './storage/db';
import { triggerHaptic } from './utils/haptics';
import {
  playEquationSolvedSound,
  playErrorSound,
  playTapSound,
  playVictorySound,
} from './utils/sound';

type ScreenMode = 'title' | 'playing' | 'paused' | 'victory' | 'lost';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [activeHomeTab, setActiveHomeTab] = useState<HomeTabMode>('mathcross');
  const [playingMode, setPlayingMode] = useState<HomeTabMode>('mathcross');
  const [selectedOperation, setSelectedOperation] = useState<OperationType>('add');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('beginner');
  const [selectedSudokuDifficulty, setSelectedSudokuDifficulty] =
    useState<DifficultyLevel>('beginner');
  const [selectedCrosswordDifficulty, setSelectedCrosswordDifficulty] =
    useState<DifficultyLevel>('beginner');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);

  // Active Math Crossword gameplay state
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [hintedIndices, setHintedIndices] = useState<Set<number>>(new Set());
  const [selectedCellIndex, setSelectedCellIndex] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsRemaining, setHintsRemaining] = useState(3);
  const [mistakes, setMistakes] = useState(0);
  const [mathHintReason, setMathHintReason] = useState<string | null>(null);

  // Active Sudoku gameplay state
  const [sudokuPuzzle, setSudokuPuzzle] = useState<SudokuPuzzle | null>(null);
  const [sudokuInputs, setSudokuInputs] = useState<Record<number, number>>({});
  const [sudokuNotes, setSudokuNotes] = useState<Record<number, number[]>>({});
  const [sudokuNotesMode, setSudokuNotesMode] = useState(false);
  const [sudokuHintReason, setSudokuHintReason] = useState<string | null>(null);
  const [sudokuHintedIndices, setSudokuHintedIndices] = useState<Set<number>>(new Set());
  const [sudokuSelectedCellIndex, setSudokuSelectedCellIndex] = useState<number | null>(null);
  const [sudokuElapsedSeconds, setSudokuElapsedSeconds] = useState(0);
  const [sudokuHintsRemaining, setSudokuHintsRemaining] = useState(3);
  const [sudokuMistakes, setSudokuMistakes] = useState(0);

  // Active Arabic Crossword gameplay state
  const [crosswordPuzzle, setCrosswordPuzzle] = useState<CrosswordPuzzle | null>(null);
  const [crosswordInputs, setCrosswordInputs] = useState<Record<number, string>>({});
  const [crosswordHintedIndices, setCrosswordHintedIndices] = useState<Set<number>>(new Set());
  const [crosswordSelectedCellIndex, setCrosswordSelectedCellIndex] = useState<number | null>(null);
  const [crosswordDirection, setCrosswordDirection] = useState<CrosswordDirection>('across');
  const [crosswordElapsedSeconds, setCrosswordElapsedSeconds] = useState(0);
  const [crosswordHintsRemaining, setCrosswordHintsRemaining] = useState(3);
  const [crosswordMistakes, setCrosswordMistakes] = useState(0);

  // Active X.O gameplay state
  const [xoConfig, setXOConfig] = useState<XOGameConfig>({
    mode: 'ai',
    variant: 'classic3',
    difficulty: 'medium',
    playerMark: 'X',
    seriesFormat: 'bo3',
  });
  const [xoGame, setXOGame] = useState<XOBoardState | null>(null);
  const [xoScoreboard, setXOScoreboard] = useState<XOScoreboard>(() => createInitialScoreboard());
  const [xoElapsedSeconds, setXOElapsedSeconds] = useState(0);
  const [xoHintsUsed, setXOHintsUsed] = useState(0);
  const [xoHintedCell, setXOHintedCell] = useState<number | null>(null);
  const [xoHintedRemoveCell, setXOHintedRemoveCell] = useState<number | null>(null);
  const [xoSelectedPieceIndex, setXOSelectedPieceIndex] = useState<number | null>(null);
  const [xoSelectedCellIndex, setXOSelectedCellIndex] = useState<number | null>(null);
  const [xoAIThinking, setXOAIThinking] = useState(false);

  // Online X.O Multiplayer state
  const [onlineUser, setOnlineUser] = useState<User | null>(null);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [initialJoinCode, setInitialJoinCode] = useState<string>('');
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<XORoomData | null>(null);
  const [onlineSubmittingMove, setOnlineSubmittingMove] = useState(false);
  const [onlineViewError, setOnlineViewError] = useState<string | null>(null);
  const prevRoomMoveCountRef = useRef<number>(-1);
  const prevRoomStatusRef = useRef<string>('');

  const [victorySummary, setVictorySummary] = useState<{
    score: number;
    accuracy: number;
    elapsedSeconds: number;
  } | null>(null);

  // Persistence & metadata state
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(null);
  const [savedSudoku, setSavedSudoku] = useState<SavedSudokuState | null>(null);
  const [savedXO, setSavedXO] = useState<SavedXOState | null>(null);
  const [savedCrossword, setSavedCrossword] = useState<SavedCrosswordState | null>(null);
  const [results, setResults] = useState<CompletedGameResult[]>([]);
  const [seenRecords, setSeenRecords] = useState<SeenPuzzleRecord[]>([]);
  const [statsOpen, setStatsOpen] = useState(false);
  const [exhaustedMessage, setExhaustedMessage] = useState<string | null>(null);
  const [crosswordExhaustedMessage, setCrosswordExhaustedMessage] = useState<string | null>(null);
  const [exitToastVisible, setExitToastVisible] = useState(false);
  const [playerAlertVisible, setPlayerAlertVisible] = useState(false);
  const isOnline = useOnlineStatus();
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false);

  useEffect(() => {
    if (isOnline) {
      setOfflineBannerDismissed(false);
    }
  }, [isOnline]);

  // Firebase Auth listener for online multiplayer (automatic anonymous guest session)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setOnlineUser(user);
    });
    return unsub;
  }, []);

  // Pre-authenticate anonymously in the background when user opens Online mode
  useEffect(() => {
    if (activeHomeTab !== 'xo' || xoConfig.mode !== 'online' || onlineUser) return;
    void ensureOnlineAuthUser()
      .then((user) => setOnlineUser(user))
      .catch(() => {
        // Retry automatically when the user taps Create or Join
      });
  }, [activeHomeTab, xoConfig.mode, onlineUser]);

  // Detect shared online room invite (?room=CODE) on first load
  useEffect(() => {
    const code = extractRoomCodeFromSearch(window.location.search);
    if (!code) return;
    setInitialJoinCode(code);
    setActiveHomeTab('xo');
    setXOConfig((prev) => ({ ...prev, mode: 'online', playerMark: 'X' }));
  }, []);

  // Live Firestore room subscription when inside an online room
  useEffect(() => {
    if (!activeRoomCode || !onlineUser) return;
    prevRoomMoveCountRef.current = -1;
    prevRoomStatusRef.current = '';

    const unsub = subscribeToOnlineXORoom(
      activeRoomCode,
      (room) => {
        setActiveRoom(room);
        if (!room) return;

        const prevCount = prevRoomMoveCountRef.current;
        const prevStatus = prevRoomStatusRef.current;
        const myMark = getPlayerMarkInRoom(room, onlineUser.uid);
        const hapticsOn = settings.hapticsEnabled ?? true;

        if (prevStatus === 'waiting' && room.status === 'playing') {
          playEquationSolvedSound(settings.soundEnabled);
          triggerHaptic('success', hapticsOn);
        } else if (prevCount >= 0 && room.moveCount > prevCount) {
          if (room.winner === 'draw') {
            playEquationSolvedSound(settings.soundEnabled);
            triggerHaptic('success', hapticsOn);
          } else if (room.winner === 'X' || room.winner === 'O') {
            if (room.winner === myMark) {
              playVictorySound(settings.soundEnabled);
              triggerHaptic('victory', hapticsOn);
            } else {
              playErrorSound(settings.soundEnabled);
              triggerHaptic('error', hapticsOn);
            }
          } else {
            playTapSound(settings.soundEnabled);
            triggerHaptic('tap', hapticsOn);
          }
        }

        prevRoomMoveCountRef.current = room.moveCount;
        prevRoomStatusRef.current = room.status;
      },
      () => {
        setOnlineViewError('حدث خلل في الاتصال بالغرفة، تحقق من الإنترنت.');
      }
    );

    return unsub;
  }, [activeRoomCode, onlineUser, settings.soundEnabled, settings.hapticsEnabled]);

  const todayStr = useMemo(() => getTodayDateString(), []);
  const [dailyWorkoutSession, setDailyWorkoutSession] = useState<DailyWorkoutSession | null>(null);
  const [dailyWorkoutsList, setDailyWorkoutsList] = useState<DailyWorkoutSession[]>([]);
  const [activeDailyWorkout, setActiveDailyWorkout] = useState<DailyWorkoutSession | null>(null);
  const [dailyWorkoutCompletedSession, setDailyWorkoutCompletedSession] =
    useState<DailyWorkoutSession | null>(null);
  const playerNameRef = useRef(settings.playerName);
  useEffect(() => {
    playerNameRef.current = settings.playerName;
  }, [settings.playerName]);

  const hapticsEnabled = settings.hapticsEnabled ?? true;

  const dailyStreakSummary = useMemo(
    () =>
      computeDailyStreaks({
        results,
        dailyWorkouts: dailyWorkoutsList,
        todayDateStr: todayStr,
        playerFilter: settings.playerName.trim() || 'all',
      }),
    [results, dailyWorkoutsList, todayStr, settings.playerName]
  );

  const dailyBadgesCount = useMemo(() => {
    const activePlayer = settings.playerName.trim();
    const dates = new Set<string>();
    for (const res of results) {
      if (
        res.gameMode === 'daily_workout' &&
        res.dailyDate &&
        isResultWin(res) &&
        (!activePlayer || (res.playerName?.trim() || '') === activePlayer)
      ) {
        dates.add(res.dailyDate);
      }
    }
    return dates.size;
  }, [results, settings.playerName]);

  const prevCompletedEqsRef = useRef<Set<string>>(new Set());
  const prevErrorEqsRef = useRef<Set<string>>(new Set());
  const prevMathIncorrectSetRef = useRef<Set<number>>(new Set());
  const prevSudokuCompletedRowsRef = useRef<Set<number>>(new Set());
  const prevSudokuCompletedColsRef = useRef<Set<number>>(new Set());
  const prevSudokuCompletedBoxesRef = useRef<Set<number>>(new Set());
  const prevCrosswordSolvedWordsRef = useRef<Set<string>>(new Set());
  const mathHintTimerRef = useRef<number | null>(null);
  const sudokuHintTimerRef = useRef<number | null>(null);

  const showMathHintReason = useCallback((reasonAr: string) => {
    setMathHintReason(reasonAr);
    if (mathHintTimerRef.current !== null) window.clearTimeout(mathHintTimerRef.current);
    mathHintTimerRef.current = window.setTimeout(() => {
      setMathHintReason(null);
      mathHintTimerRef.current = null;
    }, 6500);
  }, []);

  const showSudokuHintReason = useCallback((reasonAr: string) => {
    setSudokuHintReason(reasonAr);
    if (sudokuHintTimerRef.current !== null) window.clearTimeout(sudokuHintTimerRef.current);
    sudokuHintTimerRef.current = window.setTimeout(() => {
      setSudokuHintReason(null);
      sudokuHintTimerRef.current = null;
    }, 6500);
  }, []);

  useEffect(() => {
    return () => {
      if (mathHintTimerRef.current !== null) window.clearTimeout(mathHintTimerRef.current);
      if (sudokuHintTimerRef.current !== null) window.clearTimeout(sudokuHintTimerRef.current);
    };
  }, []);

  const screenRef = useRef<ScreenMode>(screen);
  const statsOpenRef = useRef<boolean>(statsOpen);
  const ignoreNextPopRef = useRef<boolean>(false);
  const lastBackPressRef = useRef<number>(0);
  const exitToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    statsOpenRef.current = statsOpen;
  }, [statsOpen]);

  // Sync document.body.dataset.state for deterministic game state machine tracking
  useEffect(() => {
    const mapped =
      screen === 'victory' || screen === 'lost'
        ? 'gameover'
        : screen === 'paused'
          ? 'paused'
          : screen;
    document.body.dataset.state = mapped;
  }, [screen]);

  const armTitleHistoryGuard = useCallback(() => {
    const cur = window.history.state as { mathcrossDepth?: number } | null;
    if (!cur || typeof cur.mathcrossDepth !== 'number') {
      window.history.replaceState({ mathcrossDepth: 0, view: 'exit_guard' }, '');
      window.history.pushState({ mathcrossDepth: 1, view: 'title' }, '');
    }
  }, []);

  const pushHistoryLayer = useCallback((view: string, depth: number) => {
    armTitleHistoryGuard();
    const curDepth = (window.history.state as { mathcrossDepth?: number } | null)?.mathcrossDepth ?? 1;
    if (curDepth < depth) {
      window.history.pushState({ mathcrossDepth: depth, view }, '');
    } else if (curDepth === depth) {
      window.history.replaceState({ mathcrossDepth: depth, view }, '');
    }
  }, [armTitleHistoryGuard]);

  const syncHistoryBackToDepth = useCallback((targetDepth: number) => {
    const curDepth = (window.history.state as { mathcrossDepth?: number } | null)?.mathcrossDepth ?? 1;
    if (curDepth > targetDepth) {
      ignoreNextPopRef.current = true;
      window.history.go(targetDepth - curDepth);
    }
  }, []);

  // Mobile hardware Back button & browser Back navigation handler
  useEffect(() => {
    armTitleHistoryGuard();

    const onFirstUserActivation = () => {
      if (screenRef.current === 'title' && !statsOpenRef.current) {
        armTitleHistoryGuard();
      }
    };

    const onIgnoreNextPop = () => {
      ignoreNextPopRef.current = true;
    };

    const onPopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }

      // 1. Close iOS guide modal if open
      if (document.querySelector('[data-ios-guide-open="true"]')) {
        window.dispatchEvent(new CustomEvent('mathcross:close-ios-guide'));
        return;
      }

      // 2. Close Settings menu popover if open
      if (document.querySelector('[data-settings-menu-open="true"]')) {
        window.dispatchEvent(new CustomEvent('mathcross:close-settings-menu'));
        return;
      }

      // 3. Close Stats modal if open
      if (statsOpenRef.current) {
        setStatsOpen(false);
        return;
      }

      // 3. Close Pause modal back to Playing
      if (screenRef.current === 'paused') {
        setScreen('playing');
        return;
      }

      // 4. Return from Playing, Victory, or Lost back to Title
      if (
        screenRef.current === 'playing' ||
        screenRef.current === 'victory' ||
        screenRef.current === 'lost'
      ) {
        setActiveDailyWorkout(null);
        setDailyWorkoutCompletedSession(null);
        setScreen('title');
        void refreshLibraryData();
        return;
      }

      // 5. On Title screen: double-back confirmation to exit
      const now = Date.now();
      if (now - lastBackPressRef.current < 2200) {
        if (exitToastTimerRef.current !== null) {
          window.clearTimeout(exitToastTimerRef.current);
          exitToastTimerRef.current = null;
        }
        setExitToastVisible(false);
        // Allow exiting past exit_guard (and attempt window.close for standalone PWA)
        window.close();
        window.history.back();
      } else {
        lastBackPressRef.current = now;
        setExitToastVisible(true);
        if (exitToastTimerRef.current !== null) {
          window.clearTimeout(exitToastTimerRef.current);
        }
        exitToastTimerRef.current = window.setTimeout(() => {
          setExitToastVisible(false);
          exitToastTimerRef.current = null;
        }, 2200);
        window.history.pushState({ mathcrossDepth: 1, view: 'title' }, '');
      }
    };

    window.addEventListener('pointerdown', onFirstUserActivation, { passive: true });
    window.addEventListener('mathcross:ignore-next-pop', onIgnoreNextPop);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('pointerdown', onFirstUserActivation);
      window.removeEventListener('mathcross:ignore-next-pop', onIgnoreNextPop);
      window.removeEventListener('popstate', onPopState);
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armTitleHistoryGuard]);

  // Apply dark class on <html>
  const applyTheme = useCallback((mode: UserSettings['theme']) => {
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = mode === 'dark' || (mode === 'system' && prefersDark);
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('mathcross_theme', mode);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (settings.theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => applyTheme('system');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMediaChange);
      return () => mq.removeEventListener('change', onMediaChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(onMediaChange);
      return () => mq.removeListener(onMediaChange);
    }
  }, [settings.theme, applyTheme]);

  const refreshLibraryData = useCallback(
    async (playerNameOverride?: string) => {
      const targetPlayer = playerNameOverride ?? playerNameRef.current;
      const [
        active,
        activeSudoku,
        activeXO,
        activeCrossword,
        allRes,
        allSeen,
        workoutSession,
        allWorkouts,
      ] = await Promise.all([
        loadActiveGame('current'),
        loadActiveSudokuGame(),
        loadActiveXOGame(),
        loadActiveCrosswordGame(),
        getAllResults(),
        getAllSeenRecords(),
        loadDailyWorkoutSession(todayStr, targetPlayer),
        getAllDailyWorkoutSessions(),
      ]);
      setSavedGame(active);
      setSavedSudoku(activeSudoku);
      setSavedXO(activeXO);
      setSavedCrossword(activeCrossword);
      setResults(allRes);
      setSeenRecords(allSeen);
      setDailyWorkoutSession(workoutSession);
      setDailyWorkoutsList(allWorkouts);
    },
    [todayStr]
  );

  // Sync today's Daily Workout session whenever active player changes
  useEffect(() => {
    let cancelled = false;
    void loadDailyWorkoutSession(todayStr, settings.playerName).then((session) => {
      if (!cancelled) {
        setDailyWorkoutSession(session);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [todayStr, settings.playerName]);

  // Initial load from IndexedDB + ?autostart=1 / ?autostart=xo / ?autostart=crossword support
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const loadedSettings = await loadSettings();
      if (cancelled) return;
      playerNameRef.current = loadedSettings.playerName;
      setSettings(loadedSettings);
      applyTheme(loadedSettings.theme);
      await refreshLibraryData(loadedSettings.playerName);

      if (window.location.search.includes('autostart=crossword')) {
        void startNewCrossword('beginner', false, true);
      } else if (window.location.search.includes('autostart=xo')) {
        startNewXO(undefined, true);
      } else if (window.location.search.includes('autostart=1')) {
        void startNewPuzzle('add', 'beginner', false, true);
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Seen count for currently selected operation + difficulty
  const seenInSelectedTier = useMemo(
    () =>
      seenRecords.filter(
        (r) => r.operation === selectedOperation && r.difficulty === selectedDifficulty
      ).length,
    [seenRecords, selectedOperation, selectedDifficulty]
  );

  const seenSudokuInTier = useMemo(
    () =>
      seenRecords.filter(
        (r) => (r.operation as string) === 'sudoku' && r.difficulty === selectedSudokuDifficulty
      ).length,
    [seenRecords, selectedSudokuDifficulty]
  );

  const seenCrosswordInTier = useMemo(
    () =>
      seenRecords.filter(
        (r) =>
          (r.operation as string) === 'crossword' && r.difficulty === selectedCrosswordDifficulty
      ).length,
    [seenRecords, selectedCrosswordDifficulty]
  );

  const showPlayerRequiredAlert = useCallback(() => {
    setPlayerAlertVisible(true);
    playErrorSound(settings.soundEnabled);
    triggerHaptic('error', hapticsEnabled);
  }, [settings.soundEnabled, hapticsEnabled]);

  const ensurePlayerReady = useCallback(() => {
    if (settings.playerName.trim().length > 0) return true;
    showPlayerRequiredAlert();
    return false;
  }, [settings.playerName, showPlayerRequiredAlert]);

  const findFirstEmptyCell = (p: Puzzle, curInputs: Record<number, string>): number | null => {
    const empty = p.cells.find((c) => !c.given && (curInputs[c.index] ?? '') === '');
    if (empty) return empty.index;
    const firstEditable = p.cells.find((c) => !c.given);
    return firstEditable ? firstEditable.index : null;
  };

  const findFirstEmptySudokuCell = (
    p: SudokuPuzzle,
    curInputs: Record<number, number>
  ): number | null => {
    const empty = p.cells.find((c) => !c.given && typeof curInputs[c.index] !== 'number');
    if (empty) return empty.index;
    const firstEditable = p.cells.find((c) => !c.given);
    return firstEditable ? firstEditable.index : null;
  };

  const startNewPuzzle = useCallback(
    async (op: OperationType, diff: DifficultyLevel, isDaily: boolean, skipNameCheck = false) => {
      if (!skipNameCheck && !ensurePlayerReady()) return;
      setActiveDailyWorkout(null);
      setDailyWorkoutCompletedSession(null);
      setExhaustedMessage(null);
      const seenCtx = await getSeenContext(op, diff);

      // For daily challenges, never block today's deterministic puzzle if already viewed earlier today
      const effectiveSeen = isDaily ? new Set<string>() : seenCtx.fingerprints;

      const gen = generateUniquePuzzle({
        operation: op,
        difficulty: diff,
        seenFingerprints: effectiveSeen,
        recentStructuralSignatures: seenCtx.recentStructuralSignatures,
        recentTopologyIds: seenCtx.recentTopologyIds,
        isDaily,
        dailyDate: isDaily ? todayStr : undefined,
      });

      if (!gen.ok) {
        setExhaustedMessage(gen.messageAr);
        setScreen('title');
        return;
      }

      const newPuzzle = gen.puzzle;

      // Immediately persist seen fingerprint on display (not only on completion)
      await recordSeenPuzzle(newPuzzle);

      const initialHints = DIFFICULTY_META[diff].hintAllowance;
      const firstCell = findFirstEmptyCell(newPuzzle, {});

      prevCompletedEqsRef.current = new Set();
      prevErrorEqsRef.current = new Set();
      prevMathIncorrectSetRef.current = new Set();

      setPlayingMode('mathcross');
      setPuzzle(newPuzzle);
      setInputs({});
      setHintedIndices(new Set());
      setMathHintReason(null);
      setSelectedCellIndex(firstCell);
      setElapsedSeconds(0);
      setHintsRemaining(initialHints);
      setMistakes(0);
      setVictorySummary(null);
      setScreen('playing');
      pushHistoryLayer('playing', 2);

      if (!isDaily) {
        const snapshot: SavedGameState = {
          id: 'current',
          puzzle: newPuzzle,
          inputs: {},
          hintedIndices: [],
          elapsedSeconds: 0,
          mistakes: 0,
          hintsRemaining: initialHints,
          updatedAt: Date.now(),
        };
        await saveActiveGame(snapshot);
      }

      void refreshLibraryData();
    },
    [ensurePlayerReady, pushHistoryLayer, refreshLibraryData, todayStr]
  );

  const startNewSudoku = useCallback(
    async (diff: DifficultyLevel) => {
      if (!ensurePlayerReady()) return;
      setActiveDailyWorkout(null);
      setDailyWorkoutCompletedSession(null);
      const seenCtx = await getSeenSudokuContext(diff);
      const newPuzzle = generateSudokuPuzzle({
        difficulty: diff,
        seenFingerprints: seenCtx.fingerprints,
        seenPatterns: seenCtx.seenPatterns,
        recentPatterns: seenCtx.recentPatterns,
      });

      await recordSeenSudokuPuzzle(newPuzzle);

      const initialHints = SUDOKU_DIFFICULTY_CONFIGS[diff].hintAllowance;
      const firstCell = findFirstEmptySudokuCell(newPuzzle, {});

      prevSudokuCompletedRowsRef.current = new Set();
      prevSudokuCompletedColsRef.current = new Set();
      prevSudokuCompletedBoxesRef.current = new Set();

      setPlayingMode('sudoku');
      setSudokuPuzzle(newPuzzle);
      setSudokuInputs({});
      setSudokuNotes({});
      setSudokuNotesMode(false);
      setSudokuHintReason(null);
      setSudokuHintedIndices(new Set());
      setSudokuSelectedCellIndex(firstCell);
      setSudokuElapsedSeconds(0);
      setSudokuHintsRemaining(initialHints);
      setSudokuMistakes(0);
      setVictorySummary(null);
      setScreen('playing');
      pushHistoryLayer('playing', 2);

      const snapshot: SavedSudokuState = {
        id: 'current_sudoku',
        puzzle: newPuzzle,
        inputs: {},
        notes: {},
        hintedIndices: [],
        elapsedSeconds: 0,
        mistakes: 0,
        hintsRemaining: initialHints,
        updatedAt: Date.now(),
      };
      await saveActiveSudokuGame(snapshot);
      void refreshLibraryData();
    },
    [ensurePlayerReady, pushHistoryLayer, refreshLibraryData]
  );

  const startNewXO = useCallback(
    (overrideConfig?: XOGameConfig, skipNameCheck = false) => {
      if (!skipNameCheck && !ensurePlayerReady()) return;
      setActiveDailyWorkout(null);
      setDailyWorkoutCompletedSession(null);
      const cfg = overrideConfig ?? xoConfig;
      const freshBoard = createInitialXOBoard(cfg.variant, 'X');
      const freshScoreboard = createInitialScoreboard();

      setPlayingMode('xo');
      setXOGame(freshBoard);
      setXOScoreboard(freshScoreboard);
      setXOElapsedSeconds(0);
      setXOHintsUsed(0);
      setXOHintedCell(null);
      setXOHintedRemoveCell(null);
      setXOSelectedPieceIndex(null);
      setXOSelectedCellIndex(null);
      setXOAIThinking(false);
      setVictorySummary(null);
      setScreen('playing');
      pushHistoryLayer('playing', 2);

      const snapshot: SavedXOState = {
        id: 'current_xo',
        config: cfg,
        game: freshBoard,
        scoreboard: freshScoreboard,
        elapsedSeconds: 0,
        hintsUsed: 0,
        updatedAt: Date.now(),
      };
      void saveActiveXOGame(snapshot).then(() => refreshLibraryData());
    },
    [ensurePlayerReady, xoConfig, pushHistoryLayer, refreshLibraryData]
  );

  const handleCreateOnlineRoom = useCallback(async () => {
    setOnlineError(null);
    setOnlineViewError(null);
    setOnlineBusy(true);
    try {
      const user = onlineUser ?? (await ensureOnlineAuthUser());
      setOnlineUser(user);
      const code = await createOnlineXORoom({
        user,
        playerName: settings.playerName,
        variant: xoConfig.variant,
        seriesFormat: xoConfig.seriesFormat,
      });
      setActiveRoomCode(code);
      setActiveRoom(null);
      window.history.replaceState(window.history.state, '', `/?room=${code}`);
    } catch (error) {
      if (error instanceof OnlineRoomError) {
        setOnlineError(error.messageAr);
      } else {
        setOnlineError('تعذر إنشاء الغرفة، تحقق من اتصالك بالإنترنت وحاول مجدداً.');
      }
    } finally {
      setOnlineBusy(false);
    }
  }, [onlineUser, settings.playerName, xoConfig.variant, xoConfig.seriesFormat]);

  const handleJoinOnlineRoom = useCallback(
    async (rawCode: string) => {
      setOnlineError(null);
      setOnlineViewError(null);
      setOnlineBusy(true);
      try {
        const user = onlineUser ?? (await ensureOnlineAuthUser());
        setOnlineUser(user);
        const room = await joinOnlineXORoom({
          user,
          playerName: settings.playerName,
          rawCode,
        });
        setActiveRoom(room);
        setActiveRoomCode(room.roomCode);
        window.history.replaceState(window.history.state, '', `/?room=${room.roomCode}`);
      } catch (error) {
        if (error instanceof OnlineRoomError) {
          setOnlineError(error.messageAr);
        } else {
          setOnlineError('تعذر الانضمام إلى الغرفة، تحقق من الرمز واتصالك بالإنترنت.');
        }
      } finally {
        setOnlineBusy(false);
      }
    },
    [onlineUser, settings.playerName]
  );

  const handleSubmitOnlineMove = useCallback(
    async (targetIndex: number, removeIndex?: number) => {
      if (!activeRoomCode || !onlineUser || onlineSubmittingMove) return;
      setOnlineViewError(null);
      setOnlineSubmittingMove(true);
      try {
        await submitOnlineXOMove({
          roomCode: activeRoomCode,
          actorUid: onlineUser.uid,
          targetIndex,
          removeIndex,
        });
      } catch (error) {
        if (error instanceof OnlineRoomError) {
          setOnlineViewError(error.messageAr);
        } else {
          setOnlineViewError('تعذر إرسال النقلة، حاول مرة أخرى.');
        }
      } finally {
        setOnlineSubmittingMove(false);
      }
    },
    [activeRoomCode, onlineUser, onlineSubmittingMove]
  );

  const handleNextOnlineRound = useCallback(async () => {
    if (!activeRoomCode) return;
    setOnlineViewError(null);
    try {
      await startNextOnlineRound(activeRoomCode);
    } catch {
      setOnlineViewError('تعذر بدء الجولة التالية.');
    }
  }, [activeRoomCode]);

  const handleResetOnlineSeries = useCallback(async () => {
    if (!activeRoomCode) return;
    setOnlineViewError(null);
    try {
      await resetOnlineSeries(activeRoomCode);
    } catch {
      setOnlineViewError('تعذر بدء سلسلة جديدة.');
    }
  }, [activeRoomCode]);

  const handleLeaveOnlineRoom = useCallback(async () => {
    const roomToLeave = activeRoom;
    const uid = onlineUser?.uid;
    setActiveRoomCode(null);
    setActiveRoom(null);
    setOnlineViewError(null);
    setInitialJoinCode('');
    window.history.replaceState(window.history.state, '', '/');
    if (roomToLeave && uid) {
      try {
        await leaveOnlineXORoom(roomToLeave, uid);
      } catch {
        // Ignore cleanup errors on exit
      }
    }
  }, [activeRoom, onlineUser]);

  const findFirstEmptyCrosswordCell = (
    p: CrosswordPuzzle,
    curInputs: Record<number, string>
  ): { cellIndex: number | null; direction: CrosswordDirection } => {
    const firstWord = p.words.find((w) => w.direction === 'across') ?? p.words[0];
    if (firstWord) {
      const emptyInWord = firstWord.cellIndices.find((idx) => (curInputs[idx] ?? '') === '');
      return {
        cellIndex: emptyInWord ?? firstWord.cellIndices[0],
        direction: firstWord.direction,
      };
    }
    const firstWhite = p.cells.find((c) => !c.isBlack);
    return { cellIndex: firstWhite ? firstWhite.index : null, direction: 'across' };
  };

  const startNewCrossword = useCallback(
    async (diff: DifficultyLevel, isDaily = false, skipNameCheck = false) => {
      if (!skipNameCheck && !ensurePlayerReady()) return;
      setActiveDailyWorkout(null);
      setDailyWorkoutCompletedSession(null);
      setCrosswordExhaustedMessage(null);
      const seenCtx = await getSeenCrosswordContext(diff);
      const effectiveSeen = isDaily ? new Set<string>() : seenCtx.fingerprints;

      const gen = generateUniqueCrosswordPuzzle({
        difficulty: diff,
        seenFingerprints: effectiveSeen,
        recentStructuralSignatures: seenCtx.recentStructuralSignatures,
        recentTopologyIds: seenCtx.recentTopologyIds,
        recentWordCounts: isDaily ? undefined : seenCtx.recentWordCounts,
        recentCategoryCounts: isDaily ? undefined : seenCtx.recentCategoryCounts,
        recentClues: isDaily ? undefined : seenCtx.recentClues,
        isDaily,
        dailyDate: isDaily ? todayStr : undefined,
      });

      if (!gen.ok) {
        setCrosswordExhaustedMessage(gen.messageAr);
        setScreen('title');
        return;
      }

      const newPuzzle = gen.puzzle;
      await recordSeenCrosswordPuzzle(newPuzzle);

      const initialHints = CROSSWORD_DIFFICULTY_META[diff].hintAllowance;
      const initialFocus = findFirstEmptyCrosswordCell(newPuzzle, {});
      prevCrosswordSolvedWordsRef.current = new Set();

      setPlayingMode('crossword');
      setCrosswordPuzzle(newPuzzle);
      setCrosswordInputs({});
      setCrosswordHintedIndices(new Set());
      setCrosswordSelectedCellIndex(initialFocus.cellIndex);
      setCrosswordDirection(initialFocus.direction);
      setCrosswordElapsedSeconds(0);
      setCrosswordHintsRemaining(initialHints);
      setCrosswordMistakes(0);
      setVictorySummary(null);
      setScreen('playing');
      pushHistoryLayer('playing', 2);

      if (!isDaily) {
        const snapshot: SavedCrosswordState = {
          id: 'current_crossword',
          puzzle: newPuzzle,
          inputs: {},
          hintedIndices: [],
          elapsedSeconds: 0,
          mistakes: 0,
          hintsRemaining: initialHints,
          updatedAt: Date.now(),
        };
        await saveActiveCrosswordGame(snapshot);
      }

      void refreshLibraryData();
    },
    [ensurePlayerReady, pushHistoryLayer, refreshLibraryData, todayStr]
  );

  const launchDailyWorkoutStage = useCallback(
    (stage: 1 | 2 | 3, session: DailyWorkoutSession) => {
      setDailyWorkoutCompletedSession(null);
      setActiveDailyWorkout({ ...session, currentStage: stage });
      setVictorySummary(null);

      if (stage === 1) {
        const op = getDailyWorkoutMathOperation(todayStr);
        const gen = generateUniquePuzzle({
          operation: op,
          difficulty: 'beginner',
          seenFingerprints: new Set(),
          isDaily: true,
          dailyDate: todayStr,
        });
        if (!gen.ok) {
          setExhaustedMessage(gen.messageAr);
          setActiveDailyWorkout(null);
          setScreen('title');
          return;
        }
        const newPuzzle = gen.puzzle;
        const initialHints = DIFFICULTY_META.beginner.hintAllowance;
        const firstCell = findFirstEmptyCell(newPuzzle, {});
        prevCompletedEqsRef.current = new Set();
        prevErrorEqsRef.current = new Set();
        prevMathIncorrectSetRef.current = new Set();

        setPlayingMode('mathcross');
        setPuzzle(newPuzzle);
        setInputs({});
        setHintedIndices(new Set());
        setMathHintReason(null);
        setSelectedCellIndex(firstCell);
        setElapsedSeconds(0);
        setHintsRemaining(initialHints);
        setMistakes(0);
        setScreen('playing');
        pushHistoryLayer('playing', 2);
        return;
      }

      if (stage === 2) {
        const newPuzzle = generateSudokuPuzzle({
          difficulty: 'beginner',
          seenFingerprints: new Set(),
          seed: getDailyWorkoutSudokuSeed(todayStr),
        });
        const initialHints = SUDOKU_DIFFICULTY_CONFIGS.beginner.hintAllowance;
        const firstCell = findFirstEmptySudokuCell(newPuzzle, {});
        prevSudokuCompletedRowsRef.current = new Set();
        prevSudokuCompletedColsRef.current = new Set();
        prevSudokuCompletedBoxesRef.current = new Set();

        setPlayingMode('sudoku');
        setSudokuPuzzle(newPuzzle);
        setSudokuInputs({});
        setSudokuNotes({});
        setSudokuNotesMode(false);
        setSudokuHintReason(null);
        setSudokuHintedIndices(new Set());
        setSudokuSelectedCellIndex(firstCell);
        setSudokuElapsedSeconds(0);
        setSudokuHintsRemaining(initialHints);
        setSudokuMistakes(0);
        setScreen('playing');
        pushHistoryLayer('playing', 2);
        return;
      }

      const gen = generateUniqueCrosswordPuzzle({
        difficulty: 'beginner',
        seenFingerprints: new Set(),
        seed: getDailyWorkoutCrosswordSeed(todayStr),
        isDaily: true,
        dailyDate: todayStr,
      });
      if (!gen.ok) {
        setCrosswordExhaustedMessage(gen.messageAr);
        setActiveDailyWorkout(null);
        setScreen('title');
        return;
      }
      const newPuzzle = gen.puzzle;
      const initialHints = CROSSWORD_DIFFICULTY_META.beginner.hintAllowance;
      const initialFocus = findFirstEmptyCrosswordCell(newPuzzle, {});
      prevCrosswordSolvedWordsRef.current = new Set();

      setPlayingMode('crossword');
      setCrosswordPuzzle(newPuzzle);
      setCrosswordInputs({});
      setCrosswordHintedIndices(new Set());
      setCrosswordSelectedCellIndex(initialFocus.cellIndex);
      setCrosswordDirection(initialFocus.direction);
      setCrosswordElapsedSeconds(0);
      setCrosswordHintsRemaining(initialHints);
      setCrosswordMistakes(0);
      setScreen('playing');
      pushHistoryLayer('playing', 2);
    },
    [todayStr, pushHistoryLayer]
  );

  const handleStartDailyWorkout = useCallback(() => {
    if (!ensurePlayerReady()) return;
    const baseSession =
      dailyWorkoutSession && dailyWorkoutSession.status !== 'completed'
        ? dailyWorkoutSession
        : createFreshDailyWorkoutSession(todayStr, settings.playerName);
    const targetStage: 1 | 2 | 3 =
      dailyWorkoutSession?.status === 'completed' ? 1 : baseSession.currentStage;
    void saveDailyWorkoutSession(baseSession);
    setDailyWorkoutSession(baseSession);
    launchDailyWorkoutStage(targetStage, baseSession);
  }, [
    ensurePlayerReady,
    dailyWorkoutSession,
    todayStr,
    settings.playerName,
    launchDailyWorkoutStage,
  ]);

  const handleDailyWorkoutNextStage = useCallback(() => {
    if (!activeDailyWorkout) return;
    const nextStage: 1 | 2 | 3 =
      playingMode === 'mathcross' ? 2 : playingMode === 'sudoku' ? 3 : 3;
    launchDailyWorkoutStage(nextStage, activeDailyWorkout);
  }, [activeDailyWorkout, playingMode, launchDailyWorkoutStage]);

  // Live timer during Math Crossword 'playing'
  useEffect(() => {
    if (screen !== 'playing' || playingMode !== 'mathcross' || !puzzle) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, playingMode, puzzle]);

  // Live timer during Sudoku 'playing'
  useEffect(() => {
    if (screen !== 'playing' || playingMode !== 'sudoku' || !sudokuPuzzle) return;
    const timer = window.setInterval(() => {
      setSudokuElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, playingMode, sudokuPuzzle]);

  // Live timer during Arabic Crossword 'playing'
  useEffect(() => {
    if (screen !== 'playing' || playingMode !== 'crossword' || !crosswordPuzzle) return;
    const timer = window.setInterval(() => {
      setCrosswordElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, playingMode, crosswordPuzzle]);

  // Live timer during X.O 'playing'
  useEffect(() => {
    if (screen !== 'playing' || playingMode !== 'xo' || !xoGame || xoGame.winner !== null) return;
    const timer = window.setInterval(() => {
      setXOElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, playingMode, xoGame]);

  // Persist active Math Crossword progress periodically & on inputs change
  useEffect(() => {
    if (
      !puzzle ||
      screen !== 'playing' ||
      playingMode !== 'mathcross' ||
      puzzle.isDaily ||
      activeDailyWorkout !== null
    ) {
      return;
    }
    const state: SavedGameState = {
      id: 'current',
      puzzle,
      inputs,
      hintedIndices: Array.from(hintedIndices),
      elapsedSeconds,
      mistakes,
      hintsRemaining,
      updatedAt: Date.now(),
    };
    void saveActiveGame(state);
  }, [
    puzzle,
    inputs,
    hintedIndices,
    elapsedSeconds,
    mistakes,
    hintsRemaining,
    screen,
    playingMode,
    activeDailyWorkout,
  ]);

  // Persist active Sudoku progress periodically & on inputs change
  useEffect(() => {
    if (
      !sudokuPuzzle ||
      screen !== 'playing' ||
      playingMode !== 'sudoku' ||
      activeDailyWorkout !== null
    ) {
      return;
    }
    const state: SavedSudokuState = {
      id: 'current_sudoku',
      puzzle: sudokuPuzzle,
      inputs: sudokuInputs,
      notes: sudokuNotes,
      hintedIndices: Array.from(sudokuHintedIndices),
      elapsedSeconds: sudokuElapsedSeconds,
      mistakes: sudokuMistakes,
      hintsRemaining: sudokuHintsRemaining,
      updatedAt: Date.now(),
    };
    void saveActiveSudokuGame(state);
  }, [
    sudokuPuzzle,
    sudokuInputs,
    sudokuNotes,
    sudokuHintedIndices,
    sudokuElapsedSeconds,
    sudokuMistakes,
    sudokuHintsRemaining,
    screen,
    playingMode,
  ]);

  // Persist active X.O progress unless series has ended
  useEffect(() => {
    if (!xoGame || playingMode !== 'xo' || (screen !== 'playing' && screen !== 'paused')) return;
    if (getSeriesWinner(xoScoreboard, xoConfig.seriesFormat) !== null) return;
    const state: SavedXOState = {
      id: 'current_xo',
      config: xoConfig,
      game: xoGame,
      scoreboard: xoScoreboard,
      elapsedSeconds: xoElapsedSeconds,
      hintsUsed: xoHintsUsed,
      updatedAt: Date.now(),
    };
    void saveActiveXOGame(state);
  }, [
    xoGame,
    xoConfig,
    xoScoreboard,
    xoElapsedSeconds,
    xoHintsUsed,
    screen,
    playingMode,
  ]);

  // Persist active Arabic Crossword progress
  useEffect(() => {
    if (
      !crosswordPuzzle ||
      screen !== 'playing' ||
      playingMode !== 'crossword' ||
      crosswordPuzzle.isDaily ||
      activeDailyWorkout !== null
    ) {
      return;
    }
    const state: SavedCrosswordState = {
      id: 'current_crossword',
      puzzle: crosswordPuzzle,
      inputs: crosswordInputs,
      hintedIndices: Array.from(crosswordHintedIndices),
      elapsedSeconds: crosswordElapsedSeconds,
      mistakes: crosswordMistakes,
      hintsRemaining: crosswordHintsRemaining,
      updatedAt: Date.now(),
    };
    void saveActiveCrosswordGame(state);
  }, [
    crosswordPuzzle,
    crosswordInputs,
    crosswordHintedIndices,
    crosswordElapsedSeconds,
    crosswordMistakes,
    crosswordHintsRemaining,
    screen,
    playingMode,
  ]);

  const progress = useMemo(() => {
    if (!puzzle) {
      return {
        allFilled: false,
        allValid: false,
        completedEquations: 0,
        totalEquations: 0,
        equationResults: {},
        incorrectCellIndices: [],
      };
    }
    return evaluatePuzzleProgress(puzzle, inputs);
  }, [puzzle, inputs]);

  const sudokuProgress = useMemo(() => {
    if (!sudokuPuzzle) {
      return {
        allFilled: false,
        allValid: false,
        filledCount: 0,
        totalCells: 0,
        completedRows: new Set<number>(),
        completedCols: new Set<number>(),
        completedBoxes: new Set<number>(),
        incorrectCellIndices: [],
      };
    }
    return evaluateSudokuProgress(sudokuPuzzle, sudokuInputs);
  }, [sudokuPuzzle, sudokuInputs]);

  const crosswordProgress = useMemo(() => {
    if (!crosswordPuzzle) {
      return {
        allFilled: false,
        allValid: false,
        filledCount: 0,
        totalWhiteCells: 0,
        solvedWordIds: new Set<string>(),
        completedWordIds: new Set<string>(),
        incorrectCellIndices: [],
      };
    }
    return evaluateCrosswordProgress(crosswordPuzzle, crosswordInputs);
  }, [crosswordPuzzle, crosswordInputs]);

  // Handle equation feedback sounds + victory trigger
  const handleVictory = useCallback(
    async (solvedPuzzle: Puzzle, finalElapsed: number, finalMistakes: number, usedHints: number) => {
      playVictorySound(settings.soundEnabled);
      triggerHaptic('victory', hapticsEnabled);
      const { score, accuracy } = calculatePuzzleScore({
        puzzle: solvedPuzzle,
        elapsedSeconds: finalElapsed,
        mistakes: finalMistakes,
        hintsUsed: usedHints,
      });

      setVictorySummary({ score, accuracy, elapsedSeconds: finalElapsed });
      setScreen('victory');

      if (activeDailyWorkout) {
        const updatedSession = recordStageInDailyWorkout(activeDailyWorkout, {
          stage: 1,
          mode: 'mathcross',
          labelAr: 'شبكة حسابية خفيفة',
          score,
          accuracy,
          elapsedSeconds: finalElapsed,
          hintsUsed: usedHints,
          mistakes: finalMistakes,
        });
        setActiveDailyWorkout(updatedSession);
        setDailyWorkoutSession(updatedSession);
        await saveDailyWorkoutSession(updatedSession);
        return;
      }

      await Promise.all([
        markSeenPuzzleCompleted(solvedPuzzle.fingerprint),
        saveCompletedResult({
          puzzleFingerprint: solvedPuzzle.fingerprint,
          operation: solvedPuzzle.operation,
          gameMode: 'mathcross',
          playerName: settings.playerName.trim() || undefined,
          difficulty: solvedPuzzle.difficulty,
          topologyId: solvedPuzzle.topologyId,
          isDaily: Boolean(solvedPuzzle.isDaily),
          dailyDate: solvedPuzzle.dailyDate,
          elapsedSeconds: finalElapsed,
          score,
          accuracy,
          hintsUsed: usedHints,
          mistakes: finalMistakes,
          won: true,
          completedAt: Date.now(),
        }),
        solvedPuzzle.isDaily ? Promise.resolve() : deleteActiveGame('current'),
      ]);

      await refreshLibraryData();
    },
    [refreshLibraryData, settings.soundEnabled, hapticsEnabled, settings.playerName, activeDailyWorkout]
  );

  const handleSudokuVictory = useCallback(
    async (
      solvedPuzzle: SudokuPuzzle,
      finalElapsed: number,
      finalMistakes: number,
      usedHints: number
    ) => {
      playVictorySound(settings.soundEnabled);
      triggerHaptic('victory', hapticsEnabled);
      const { score, accuracy } = calculateSudokuScore({
        puzzle: solvedPuzzle,
        elapsedSeconds: finalElapsed,
        mistakes: finalMistakes,
        hintsUsed: usedHints,
      });

      setVictorySummary({ score, accuracy, elapsedSeconds: finalElapsed });
      setScreen('victory');

      if (activeDailyWorkout) {
        const updatedSession = recordStageInDailyWorkout(activeDailyWorkout, {
          stage: 2,
          mode: 'sudoku',
          labelAr: 'لغز سودوكو صغير',
          score,
          accuracy,
          elapsedSeconds: finalElapsed,
          hintsUsed: usedHints,
          mistakes: finalMistakes,
        });
        setActiveDailyWorkout(updatedSession);
        setDailyWorkoutSession(updatedSession);
        await saveDailyWorkoutSession(updatedSession);
        return;
      }

      await Promise.all([
        markSeenPuzzleCompleted(solvedPuzzle.fingerprint),
        saveCompletedResult({
          puzzleFingerprint: solvedPuzzle.fingerprint,
          operation: 'add',
          gameMode: 'sudoku',
          playerName: settings.playerName.trim() || undefined,
          sudokuSize: solvedPuzzle.size,
          difficulty: solvedPuzzle.difficulty,
          topologyId: `sudoku_${solvedPuzzle.size}`,
          isDaily: false,
          elapsedSeconds: finalElapsed,
          score,
          accuracy,
          hintsUsed: usedHints,
          mistakes: finalMistakes,
          won: true,
          completedAt: Date.now(),
        }),
        deleteActiveSudokuGame(),
      ]);

      await refreshLibraryData();
    },
    [refreshLibraryData, settings.soundEnabled, hapticsEnabled, settings.playerName, activeDailyWorkout]
  );

  // Track newly completed or errored equations when Math Crossword inputs change
  useEffect(() => {
    if (!puzzle || screen !== 'playing' || playingMode !== 'mathcross') return;

    const currentValid = new Set<string>();
    const currentErrors = new Set<string>();

    for (const eq of puzzle.equations) {
      const res = progress.equationResults[eq.id];
      if (res?.isComplete && res.isValid) {
        currentValid.add(eq.id);
      } else if (res?.isComplete && !res.isValid) {
        currentErrors.add(eq.id);
      }
    }

    let newlySolved = false;
    for (const id of currentValid) {
      if (!prevCompletedEqsRef.current.has(id)) {
        newlySolved = true;
        break;
      }
    }

    let newlyErrored = false;
    for (const id of currentErrors) {
      if (!prevErrorEqsRef.current.has(id)) {
        newlyErrored = true;
        break;
      }
    }

    prevCompletedEqsRef.current = currentValid;
    prevErrorEqsRef.current = currentErrors;

    if (progress.allFilled && progress.allValid) {
      const totalAllowedHints = DIFFICULTY_META[puzzle.difficulty].hintAllowance;
      const hintsUsed = Math.max(0, totalAllowedHints - hintsRemaining);
      void handleVictory(puzzle, elapsedSeconds, mistakes, hintsUsed);
      return;
    }

    let newlyIncorrectCell = false;
    const nextIncorrectSet = new Set(progress.incorrectCellIndices);
    if (settings.instantVerify) {
      for (const idx of nextIncorrectSet) {
        if (!prevMathIncorrectSetRef.current.has(idx)) {
          newlyIncorrectCell = true;
          break;
        }
      }
    }
    prevMathIncorrectSetRef.current = nextIncorrectSet;

    if (newlyErrored) {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      playErrorSound(settings.soundEnabled);
      triggerHaptic('error', hapticsEnabled);

      if (nextMistakes >= MAX_MISTAKES) {
        if (!activeDailyWorkout && !puzzle.isDaily) {
          const totalAllowedHints = DIFFICULTY_META[puzzle.difficulty].hintAllowance;
          const hintsUsed = Math.max(0, totalAllowedHints - hintsRemaining);
          void Promise.all([
            deleteActiveGame('current'),
            saveCompletedResult({
              puzzleFingerprint: puzzle.fingerprint,
              operation: puzzle.operation,
              gameMode: 'mathcross',
              playerName: settings.playerName.trim() || undefined,
              difficulty: puzzle.difficulty,
              topologyId: puzzle.topologyId,
              isDaily: false,
              elapsedSeconds,
              score: 0,
              accuracy: 0,
              hintsUsed,
              mistakes: nextMistakes,
              won: false,
              completedAt: Date.now(),
            }),
          ]).then(() => refreshLibraryData());
        }
        setScreen('lost');
      }
    } else if (newlyIncorrectCell) {
      triggerHaptic('error', hapticsEnabled);
    } else if (newlySolved && settings.instantVerify) {
      playEquationSolvedSound(settings.soundEnabled);
      triggerHaptic('success', hapticsEnabled);
    }
  }, [
    puzzle,
    screen,
    playingMode,
    progress,
    elapsedSeconds,
    mistakes,
    hintsRemaining,
    settings.instantVerify,
    settings.soundEnabled,
    hapticsEnabled,
    settings.playerName,
    activeDailyWorkout,
    handleVictory,
    refreshLibraryData,
  ]);

  const handleCrosswordVictory = useCallback(
    async (
      solvedPuzzle: CrosswordPuzzle,
      finalElapsed: number,
      finalMistakes: number,
      usedHints: number
    ) => {
      playVictorySound(settings.soundEnabled);
      triggerHaptic('victory', hapticsEnabled);
      const { score, accuracy } = calculateCrosswordScore({
        puzzle: solvedPuzzle,
        elapsedSeconds: finalElapsed,
        mistakes: finalMistakes,
        hintsUsed: usedHints,
      });

      setVictorySummary({ score, accuracy, elapsedSeconds: finalElapsed });
      setScreen('victory');

      if (activeDailyWorkout) {
        const updatedSession = recordStageInDailyWorkout(activeDailyWorkout, {
          stage: 3,
          mode: 'crossword',
          labelAr: 'كلمات متقاطعة مصغّرة',
          score,
          accuracy,
          elapsedSeconds: finalElapsed,
          hintsUsed: usedHints,
          mistakes: finalMistakes,
        });
        setActiveDailyWorkout(updatedSession);
        setDailyWorkoutSession(updatedSession);
        setDailyWorkoutCompletedSession(updatedSession);

        const totals = computeDailyWorkoutTotals(updatedSession.completedStages);
        const totalHints = updatedSession.completedStages.reduce((acc, s) => acc + s.hintsUsed, 0);
        const totalMistakes = updatedSession.completedStages.reduce((acc, s) => acc + s.mistakes, 0);

        await Promise.all([
          saveDailyWorkoutSession(updatedSession),
          saveCompletedResult({
            puzzleFingerprint: `daily_workout:${todayStr}:${Date.now()}`,
            operation: getDailyWorkoutMathOperation(todayStr),
            gameMode: 'daily_workout',
            playerName: settings.playerName.trim() || undefined,
            difficulty: 'beginner',
            topologyId: 'daily_workout_3stages',
            isDaily: true,
            dailyDate: todayStr,
            elapsedSeconds: totals.totalElapsedSeconds,
            score: totals.totalScore,
            accuracy: totals.avgAccuracy,
            hintsUsed: totalHints,
            mistakes: totalMistakes,
            won: true,
            dailyStagesCount: 3,
            completedAt: Date.now(),
          }),
        ]);
        await refreshLibraryData();
        return;
      }

      await Promise.all([
        markSeenPuzzleCompleted(solvedPuzzle.fingerprint),
        saveCompletedResult({
          puzzleFingerprint: solvedPuzzle.fingerprint,
          operation: 'add',
          gameMode: 'crossword',
          playerName: settings.playerName.trim() || undefined,
          crosswordSize: solvedPuzzle.rows,
          difficulty: solvedPuzzle.difficulty,
          topologyId: solvedPuzzle.topologyId,
          isDaily: Boolean(solvedPuzzle.isDaily),
          dailyDate: solvedPuzzle.dailyDate,
          elapsedSeconds: finalElapsed,
          score,
          accuracy,
          hintsUsed: usedHints,
          mistakes: finalMistakes,
          won: true,
          completedAt: Date.now(),
        }),
        solvedPuzzle.isDaily ? Promise.resolve() : deleteActiveCrosswordGame(),
      ]);

      await refreshLibraryData();
    },
    [
      refreshLibraryData,
      settings.soundEnabled,
      hapticsEnabled,
      settings.playerName,
      activeDailyWorkout,
      todayStr,
    ]
  );

  // Track Arabic Crossword solved words audio feedback and victory
  useEffect(() => {
    if (!crosswordPuzzle || screen !== 'playing' || playingMode !== 'crossword') return;

    let newlySolvedWord = false;
    for (const wId of crosswordProgress.solvedWordIds) {
      if (!prevCrosswordSolvedWordsRef.current.has(wId)) {
        newlySolvedWord = true;
        break;
      }
    }
    prevCrosswordSolvedWordsRef.current = new Set(crosswordProgress.solvedWordIds);

    if (crosswordProgress.allFilled && crosswordProgress.allValid) {
      const totalAllowedHints = CROSSWORD_DIFFICULTY_META[crosswordPuzzle.difficulty].hintAllowance;
      const hintsUsed = Math.max(0, totalAllowedHints - crosswordHintsRemaining);
      void handleCrosswordVictory(
        crosswordPuzzle,
        crosswordElapsedSeconds,
        crosswordMistakes,
        hintsUsed
      );
      return;
    }

    if (newlySolvedWord && settings.instantVerify) {
      playEquationSolvedSound(settings.soundEnabled);
      triggerHaptic('success', hapticsEnabled);
    }
  }, [
    crosswordPuzzle,
    screen,
    playingMode,
    crosswordProgress,
    crosswordElapsedSeconds,
    crosswordMistakes,
    crosswordHintsRemaining,
    settings.instantVerify,
    settings.soundEnabled,
    hapticsEnabled,
    handleCrosswordVictory,
  ]);

  // Track Sudoku completed rows/columns feedback and victory
  useEffect(() => {
    if (!sudokuPuzzle || screen !== 'playing' || playingMode !== 'sudoku') return;

    let newlyCompletedLine = false;
    for (const r of sudokuProgress.completedRows) {
      if (!prevSudokuCompletedRowsRef.current.has(r)) {
        newlyCompletedLine = true;
        break;
      }
    }
    if (!newlyCompletedLine) {
      for (const c of sudokuProgress.completedCols) {
        if (!prevSudokuCompletedColsRef.current.has(c)) {
          newlyCompletedLine = true;
          break;
        }
      }
    }
    if (!newlyCompletedLine) {
      for (const b of sudokuProgress.completedBoxes) {
        if (!prevSudokuCompletedBoxesRef.current.has(b)) {
          newlyCompletedLine = true;
          break;
        }
      }
    }

    prevSudokuCompletedRowsRef.current = new Set(sudokuProgress.completedRows);
    prevSudokuCompletedColsRef.current = new Set(sudokuProgress.completedCols);
    prevSudokuCompletedBoxesRef.current = new Set(sudokuProgress.completedBoxes);

    if (sudokuProgress.allFilled && sudokuProgress.allValid) {
      const totalAllowedHints = SUDOKU_DIFFICULTY_CONFIGS[sudokuPuzzle.difficulty].hintAllowance;
      const hintsUsed = Math.max(0, totalAllowedHints - sudokuHintsRemaining);
      void handleSudokuVictory(sudokuPuzzle, sudokuElapsedSeconds, sudokuMistakes, hintsUsed);
      return;
    }

    if (newlyCompletedLine && settings.instantVerify) {
      playEquationSolvedSound(settings.soundEnabled);
      triggerHaptic('success', hapticsEnabled);
    }
  }, [
    sudokuPuzzle,
    screen,
    playingMode,
    sudokuProgress,
    sudokuElapsedSeconds,
    sudokuMistakes,
    sudokuHintsRemaining,
    settings.instantVerify,
    settings.soundEnabled,
    hapticsEnabled,
    handleSudokuVictory,
  ]);

  const handleDigit = useCallback(
    (digit: string) => {
      if (!puzzle || selectedCellIndex === null || screen !== 'playing') return;
      const cell = puzzle.cells[selectedCellIndex];
      if (!cell || cell.given) return;

      const currentVal = inputs[selectedCellIndex] ?? '';
      // Prevent leading zeros or absurdly long inputs (> 4 digits)
      if (currentVal === '' && digit === '0') return;
      if (currentVal.length >= 4) return;

      playTapSound(settings.soundEnabled);
      triggerHaptic('tap', hapticsEnabled);
      const nextVal = currentVal + digit;
      setInputs((prev) => ({ ...prev, [selectedCellIndex]: nextVal }));
    },
    [puzzle, selectedCellIndex, screen, inputs, settings.soundEnabled, hapticsEnabled]
  );

  const handleBackspace = useCallback(() => {
    if (!puzzle || selectedCellIndex === null || screen !== 'playing') return;
    const cell = puzzle.cells[selectedCellIndex];
    if (!cell || cell.given) return;

    const currentVal = inputs[selectedCellIndex] ?? '';
    if (currentVal === '') return;

    playTapSound(settings.soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
    setInputs((prev) => ({
      ...prev,
      [selectedCellIndex]: currentVal.slice(0, -1),
    }));
  }, [puzzle, selectedCellIndex, screen, inputs, settings.soundEnabled, hapticsEnabled]);

  const handleClearCell = useCallback(() => {
    if (!puzzle || selectedCellIndex === null || screen !== 'playing') return;
    const cell = puzzle.cells[selectedCellIndex];
    if (!cell || cell.given) return;

    playTapSound(settings.soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
    setInputs((prev) => {
      const next = { ...prev };
      delete next[selectedCellIndex];
      return next;
    });
  }, [puzzle, selectedCellIndex, screen, settings.soundEnabled, hapticsEnabled]);

  const handleUseHint = useCallback(() => {
    if (!puzzle || screen !== 'playing' || hintsRemaining <= 0) return;

    const hint = explainMathCrossHint(puzzle, inputs, selectedCellIndex);
    if (!hint) return;

    const targetIdx = hint.cellIndex;
    playEquationSolvedSound(settings.soundEnabled);
    triggerHaptic('success', hapticsEnabled);

    setInputs((prev) => ({
      ...prev,
      [targetIdx]: String(hint.value),
    }));
    setHintedIndices((prev) => new Set(prev).add(targetIdx));
    setHintsRemaining((h) => Math.max(0, h - 1));
    setSelectedCellIndex(targetIdx);
    showMathHintReason(hint.reasonAr);
  }, [
    puzzle,
    screen,
    hintsRemaining,
    selectedCellIndex,
    inputs,
    settings.soundEnabled,
    hapticsEnabled,
    showMathHintReason,
  ]);

  const handleToggleSudokuNotesMode = useCallback(() => {
    setSudokuNotesMode((prev) => !prev);
    playTapSound(settings.soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
  }, [settings.soundEnabled, hapticsEnabled]);

  const handleSudokuDigit = useCallback(
    (digit: string) => {
      if (
        !sudokuPuzzle ||
        sudokuSelectedCellIndex === null ||
        screen !== 'playing' ||
        playingMode !== 'sudoku'
      ) {
        return;
      }
      const cell = sudokuPuzzle.cells[sudokuSelectedCellIndex];
      if (!cell || cell.given) return;

      const num = Number(digit);
      if (!Number.isInteger(num) || num < 1 || num > sudokuPuzzle.size) return;

      // Pencil / Notes mode: toggle candidate digit inside the empty cell
      if (sudokuNotesMode) {
        if (typeof sudokuInputs[cell.index] === 'number') {
          // Clear an editable unconfirmed value if user wants to switch to notes on it
          if (sudokuInputs[cell.index] === cell.solution) return;
          setSudokuInputs((prev) => {
            const next = { ...prev };
            delete next[cell.index];
            return next;
          });
        }
        setSudokuNotes((prev) => {
          const existing = prev[cell.index] ?? [];
          const has = existing.includes(num);
          const updated = has
            ? existing.filter((n) => n !== num)
            : [...existing, num].sort((a, b) => a - b);
          const next = { ...prev };
          if (updated.length === 0) {
            delete next[cell.index];
          } else {
            next[cell.index] = updated;
          }
          return next;
        });
        playTapSound(settings.soundEnabled);
        triggerHaptic('tap', hapticsEnabled);
        return;
      }

      if (sudokuInputs[cell.index] === num) return;

      setSudokuInputs((prev) => ({ ...prev, [cell.index]: num }));

      // Clear notes in this cell and auto-prune matching digit from row/col/box peers
      setSudokuNotes((prev) => {
        let changed = false;
        const next: Record<number, number[]> = { ...prev };
        if (next[cell.index]) {
          delete next[cell.index];
          changed = true;
        }
        if (num === cell.solution) {
          for (const peer of sudokuPuzzle.cells) {
            if (
              peer.row === cell.row ||
              peer.col === cell.col ||
              peer.box === cell.box
            ) {
              const peerNotes = next[peer.index];
              if (peerNotes && peerNotes.includes(num)) {
                const filtered = peerNotes.filter((n) => n !== num);
                if (filtered.length === 0) {
                  delete next[peer.index];
                } else {
                  next[peer.index] = filtered;
                }
                changed = true;
              }
            }
          }
        }
        return changed ? next : prev;
      });

      if (num !== cell.solution) {
        const nextMistakes = sudokuMistakes + 1;
        setSudokuMistakes(nextMistakes);
        playErrorSound(settings.soundEnabled);
        triggerHaptic('error', hapticsEnabled);
        if (nextMistakes >= MAX_MISTAKES) {
          if (!activeDailyWorkout) {
            const totalAllowedHints = SUDOKU_DIFFICULTY_CONFIGS[sudokuPuzzle.difficulty].hintAllowance;
            const hintsUsed = Math.max(0, totalAllowedHints - sudokuHintsRemaining);
            void Promise.all([
              deleteActiveSudokuGame(),
              saveCompletedResult({
                puzzleFingerprint: sudokuPuzzle.fingerprint,
                operation: 'add',
                gameMode: 'sudoku',
                playerName: settings.playerName.trim() || undefined,
                sudokuSize: sudokuPuzzle.size,
                difficulty: sudokuPuzzle.difficulty,
                topologyId: `sudoku_${sudokuPuzzle.size}`,
                isDaily: false,
                elapsedSeconds: sudokuElapsedSeconds,
                score: 0,
                accuracy: 0,
                hintsUsed,
                mistakes: nextMistakes,
                won: false,
                completedAt: Date.now(),
              }),
            ]).then(() => refreshLibraryData());
          }
          setScreen('lost');
        }
      } else {
        playTapSound(settings.soundEnabled);
        triggerHaptic('tap', hapticsEnabled);
      }
    },
    [
      sudokuPuzzle,
      sudokuSelectedCellIndex,
      screen,
      playingMode,
      sudokuNotesMode,
      sudokuInputs,
      sudokuMistakes,
      sudokuHintsRemaining,
      sudokuElapsedSeconds,
      activeDailyWorkout,
      settings.soundEnabled,
      hapticsEnabled,
      settings.playerName,
      refreshLibraryData,
    ]
  );

  const handleSudokuBackspace = useCallback(() => {
    if (
      !sudokuPuzzle ||
      sudokuSelectedCellIndex === null ||
      screen !== 'playing' ||
      playingMode !== 'sudoku'
    ) {
      return;
    }
    const cell = sudokuPuzzle.cells[sudokuSelectedCellIndex];
    if (!cell || cell.given) return;

    if (typeof sudokuInputs[cell.index] === 'number') {
      playTapSound(settings.soundEnabled);
      triggerHaptic('tap', hapticsEnabled);
      setSudokuInputs((prev) => {
        const next = { ...prev };
        delete next[cell.index];
        return next;
      });
      return;
    }

    if (sudokuNotes[cell.index]?.length) {
      playTapSound(settings.soundEnabled);
      triggerHaptic('tap', hapticsEnabled);
      setSudokuNotes((prev) => {
        const next = { ...prev };
        delete next[cell.index];
        return next;
      });
    }
  }, [
    sudokuPuzzle,
    sudokuSelectedCellIndex,
    screen,
    playingMode,
    sudokuInputs,
    sudokuNotes,
    settings.soundEnabled,
    hapticsEnabled,
  ]);

  const handleSudokuUseHint = useCallback(() => {
    if (
      !sudokuPuzzle ||
      screen !== 'playing' ||
      playingMode !== 'sudoku' ||
      sudokuHintsRemaining <= 0
    ) {
      return;
    }

    const hint = explainSudokuHint(sudokuPuzzle, sudokuInputs, sudokuSelectedCellIndex);
    if (!hint) return;

    const targetIdx = hint.cellIndex;
    const targetCell = sudokuPuzzle.cells[targetIdx];
    playEquationSolvedSound(settings.soundEnabled);
    triggerHaptic('success', hapticsEnabled);

    setSudokuInputs((prev) => ({
      ...prev,
      [targetIdx]: hint.value,
    }));
    setSudokuNotes((prev) => {
      const next: Record<number, number[]> = { ...prev };
      delete next[targetIdx];
      for (const peer of sudokuPuzzle.cells) {
        if (
          peer.row === targetCell.row ||
          peer.col === targetCell.col ||
          peer.box === targetCell.box
        ) {
          const peerNotes = next[peer.index];
          if (peerNotes && peerNotes.includes(hint.value)) {
            const filtered = peerNotes.filter((n) => n !== hint.value);
            if (filtered.length === 0) delete next[peer.index];
            else next[peer.index] = filtered;
          }
        }
      }
      return next;
    });
    setSudokuHintedIndices((prev) => new Set(prev).add(targetIdx));
    setSudokuHintsRemaining((h) => Math.max(0, h - 1));
    setSudokuSelectedCellIndex(targetIdx);
    showSudokuHintReason(hint.reasonAr);
  }, [
    sudokuPuzzle,
    screen,
    playingMode,
    sudokuHintsRemaining,
    sudokuSelectedCellIndex,
    sudokuInputs,
    settings.soundEnabled,
    hapticsEnabled,
    showSudokuHintReason,
  ]);

  const getActiveCrosswordWord = useCallback(
    (p: CrosswordPuzzle, cellIdx: number | null, dir: CrosswordDirection): CrosswordWordSlot | null => {
      if (cellIdx === null) return p.words[0] ?? null;
      const cell = p.cells[cellIdx];
      if (!cell || cell.isBlack) return p.words[0] ?? null;
      const id = dir === 'across' ? cell.acrossWordId ?? cell.downWordId : cell.downWordId ?? cell.acrossWordId;
      return p.words.find((w) => w.id === id) ?? p.words[0] ?? null;
    },
    []
  );

  const handleSelectCrosswordCell = useCallback(
    (index: number) => {
      if (!crosswordPuzzle || screen !== 'playing' || playingMode !== 'crossword') return;
      const cell = crosswordPuzzle.cells[index];
      if (!cell || cell.isBlack) return;

      if (crosswordSelectedCellIndex === index && cell.acrossWordId && cell.downWordId) {
        setCrosswordDirection((prev) => (prev === 'across' ? 'down' : 'across'));
        playTapSound(settings.soundEnabled);
        return;
      }

      setCrosswordSelectedCellIndex(index);
      if (crosswordDirection === 'across' && !cell.acrossWordId && cell.downWordId) {
        setCrosswordDirection('down');
      } else if (crosswordDirection === 'down' && !cell.downWordId && cell.acrossWordId) {
        setCrosswordDirection('across');
      }
      playTapSound(settings.soundEnabled);
    },
    [crosswordPuzzle, screen, playingMode, crosswordSelectedCellIndex, crosswordDirection, settings.soundEnabled]
  );

  const handleSelectCrosswordWord = useCallback(
    (word: CrosswordWordSlot) => {
      if (!crosswordPuzzle) return;
      setCrosswordDirection(word.direction);
      const firstEmpty = word.cellIndices.find((idx) => (crosswordInputs[idx] ?? '') === '');
      setCrosswordSelectedCellIndex(firstEmpty ?? word.cellIndices[0]);
      playTapSound(settings.soundEnabled);
    },
    [crosswordPuzzle, crosswordInputs, settings.soundEnabled]
  );

  const handleCrosswordToggleDirection = useCallback(() => {
    if (!crosswordPuzzle || crosswordSelectedCellIndex === null) return;
    const cell = crosswordPuzzle.cells[crosswordSelectedCellIndex];
    if (!cell || !cell.acrossWordId || !cell.downWordId) return;
    setCrosswordDirection((prev) => (prev === 'across' ? 'down' : 'across'));
    playTapSound(settings.soundEnabled);
  }, [crosswordPuzzle, crosswordSelectedCellIndex, settings.soundEnabled]);

  const handleCrosswordChar = useCallback(
    (ch: string) => {
      if (
        !crosswordPuzzle ||
        crosswordSelectedCellIndex === null ||
        screen !== 'playing' ||
        playingMode !== 'crossword'
      ) {
        return;
      }
      if (!ARABIC_CROSSWORD_ALPHABET.has(ch)) return;
      const cell = crosswordPuzzle.cells[crosswordSelectedCellIndex];
      if (!cell || cell.isBlack) return;

      const resolvedChar = resolveCrosswordCharForCell(ch, cell.solution);
      const isSameInput = (crosswordInputs[cell.index] ?? '') === resolvedChar;
      const nextInputs = isSameInput
        ? crosswordInputs
        : { ...crosswordInputs, [cell.index]: resolvedChar };

      if (!isSameInput) {
        setCrosswordInputs(nextInputs);
      }

      if (resolvedChar !== cell.solution) {
        if (!isSameInput) {
          const nextMistakes = crosswordMistakes + 1;
          setCrosswordMistakes(nextMistakes);
          playErrorSound(settings.soundEnabled);
          triggerHaptic('error', hapticsEnabled);

          if (nextMistakes >= MAX_MISTAKES) {
            if (!activeDailyWorkout && !crosswordPuzzle.isDaily) {
              const totalAllowedHints = CROSSWORD_DIFFICULTY_META[crosswordPuzzle.difficulty].hintAllowance;
              const hintsUsed = Math.max(0, totalAllowedHints - crosswordHintsRemaining);
              void Promise.all([
                deleteActiveCrosswordGame(),
                saveCompletedResult({
                  puzzleFingerprint: crosswordPuzzle.fingerprint,
                  operation: 'add',
                  gameMode: 'crossword',
                  playerName: settings.playerName.trim() || undefined,
                  difficulty: crosswordPuzzle.difficulty,
                  topologyId: `crossword_${crosswordPuzzle.rows}x${crosswordPuzzle.cols}`,
                  isDaily: false,
                  elapsedSeconds: crosswordElapsedSeconds,
                  score: 0,
                  accuracy: 0,
                  hintsUsed,
                  mistakes: nextMistakes,
                  won: false,
                  completedAt: Date.now(),
                }),
              ]).then(() => refreshLibraryData());
            }
            setScreen('lost');
            return;
          }
        } else {
          playErrorSound(settings.soundEnabled);
          triggerHaptic('error', hapticsEnabled);
        }
      } else {
        playTapSound(settings.soundEnabled);
        triggerHaptic('tap', hapticsEnabled);
      }

      // Advance cleanly along active word (wrapping to earlier empty cells in same word before stepping sequentially)
      const word = getActiveCrosswordWord(crosswordPuzzle, cell.index, crosswordDirection);
      if (word) {
        const pos = word.cellIndices.indexOf(cell.index);
        if (pos !== -1) {
          const nextEmptyAfter = word.cellIndices
            .slice(pos + 1)
            .find((idx) => (nextInputs[idx] ?? '') === '');
          const nextEmptyWrapped =
            nextEmptyAfter !== undefined
              ? nextEmptyAfter
              : word.cellIndices.slice(0, pos).find((idx) => (nextInputs[idx] ?? '') === '');
          if (nextEmptyWrapped !== undefined) {
            setCrosswordSelectedCellIndex(nextEmptyWrapped);
          } else if (pos + 1 < word.cellIndices.length) {
            setCrosswordSelectedCellIndex(word.cellIndices[pos + 1]);
          }
        }
      }
    },
    [
      crosswordPuzzle,
      crosswordSelectedCellIndex,
      screen,
      playingMode,
      crosswordInputs,
      crosswordDirection,
      crosswordMistakes,
      crosswordHintsRemaining,
      crosswordElapsedSeconds,
      activeDailyWorkout,
      settings.soundEnabled,
      settings.playerName,
      hapticsEnabled,
      getActiveCrosswordWord,
      refreshLibraryData,
    ]
  );

  const handleCrosswordBackspace = useCallback(() => {
    if (
      !crosswordPuzzle ||
      crosswordSelectedCellIndex === null ||
      screen !== 'playing' ||
      playingMode !== 'crossword'
    ) {
      return;
    }
    const cell = crosswordPuzzle.cells[crosswordSelectedCellIndex];
    if (!cell || cell.isBlack) return;

    const curVal = crosswordInputs[cell.index] ?? '';
    if (curVal !== '') {
      playTapSound(settings.soundEnabled);
      triggerHaptic('tap', hapticsEnabled);
      setCrosswordInputs((prev) => {
        const next = { ...prev };
        delete next[cell.index];
        return next;
      });
      return;
    }

    // If current cell is empty, step back inside active word and clear previous cell
    const word = getActiveCrosswordWord(crosswordPuzzle, cell.index, crosswordDirection);
    if (word) {
      const pos = word.cellIndices.indexOf(cell.index);
      if (pos > 0) {
        const prevIdx = word.cellIndices[pos - 1];
        playTapSound(settings.soundEnabled);
        triggerHaptic('tap', hapticsEnabled);
        setCrosswordSelectedCellIndex(prevIdx);
        setCrosswordInputs((prev) => {
          const next = { ...prev };
          delete next[prevIdx];
          return next;
        });
      }
    }
  }, [
    crosswordPuzzle,
    crosswordSelectedCellIndex,
    screen,
    playingMode,
    crosswordInputs,
    crosswordDirection,
    settings.soundEnabled,
    hapticsEnabled,
    getActiveCrosswordWord,
  ]);

  const handleCrosswordClearCell = useCallback(() => {
    if (
      !crosswordPuzzle ||
      crosswordSelectedCellIndex === null ||
      screen !== 'playing' ||
      playingMode !== 'crossword'
    ) {
      return;
    }
    const cell = crosswordPuzzle.cells[crosswordSelectedCellIndex];
    if (!cell || cell.isBlack) return;
    if ((crosswordInputs[cell.index] ?? '') === '') return;

    playTapSound(settings.soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
    setCrosswordInputs((prev) => {
      const next = { ...prev };
      delete next[cell.index];
      return next;
    });
  }, [
    crosswordPuzzle,
    crosswordSelectedCellIndex,
    screen,
    playingMode,
    crosswordInputs,
    settings.soundEnabled,
    hapticsEnabled,
  ]);

  const handleCrosswordUseHint = useCallback(() => {
    if (
      !crosswordPuzzle ||
      screen !== 'playing' ||
      playingMode !== 'crossword' ||
      crosswordHintsRemaining <= 0
    ) {
      return;
    }

    let targetIdx: number | null = null;
    if (crosswordSelectedCellIndex !== null) {
      const sc = crosswordPuzzle.cells[crosswordSelectedCellIndex];
      if (sc && !sc.isBlack && crosswordInputs[sc.index] !== sc.solution) {
        targetIdx = sc.index;
      }
    }
    if (targetIdx === null && crosswordSelectedCellIndex !== null) {
      const word = getActiveCrosswordWord(crosswordPuzzle, crosswordSelectedCellIndex, crosswordDirection);
      if (word) {
        const candInWord = word.cellIndices.find(
          (idx) => crosswordInputs[idx] !== crosswordPuzzle.cells[idx].solution
        );
        if (candInWord !== undefined) targetIdx = candInWord;
      }
    }
    if (targetIdx === null) {
      const cand = crosswordPuzzle.cells.find(
        (c) => !c.isBlack && crosswordInputs[c.index] !== c.solution
      );
      if (cand) targetIdx = cand.index;
    }
    if (targetIdx === null) return;

    const targetCell = crosswordPuzzle.cells[targetIdx];
    if (!targetCell.solution) return;

    playEquationSolvedSound(settings.soundEnabled);
    triggerHaptic('success', hapticsEnabled);
    setCrosswordInputs((prev) => ({
      ...prev,
      [targetIdx!]: targetCell.solution!,
    }));
    setCrosswordHintedIndices((prev) => new Set(prev).add(targetIdx!));
    setCrosswordHintsRemaining((h) => Math.max(0, h - 1));
    setCrosswordSelectedCellIndex(targetIdx);
  }, [
    crosswordPuzzle,
    screen,
    playingMode,
    crosswordHintsRemaining,
    crosswordSelectedCellIndex,
    crosswordInputs,
    crosswordDirection,
    settings.soundEnabled,
    hapticsEnabled,
    getActiveCrosswordWord,
  ]);

  const commitXOBoardTransition = useCallback(
    (nextGame: XOBoardState) => {
      setXOHintedCell(null);
      setXOHintedRemoveCell(null);
      setXOSelectedPieceIndex(null);
      setXOGame(nextGame);

      if (nextGame.winner === null) {
        playTapSound(settings.soundEnabled);
        triggerHaptic('tap', hapticsEnabled);
        return;
      }

      const nextScoreboard: XOScoreboard = {
        ...xoScoreboard,
        xWins: xoScoreboard.xWins + (nextGame.winner === 'X' ? 1 : 0),
        oWins: xoScoreboard.oWins + (nextGame.winner === 'O' ? 1 : 0),
        draws: xoScoreboard.draws + (nextGame.winner === 'draw' ? 1 : 0),
      };
      setXOScoreboard(nextScoreboard);

      if (nextGame.winner === 'draw') {
        playEquationSolvedSound(settings.soundEnabled);
        triggerHaptic('success', hapticsEnabled);
      } else if (xoConfig.mode === 'pvp' || nextGame.winner === xoConfig.playerMark) {
        playVictorySound(settings.soundEnabled);
        triggerHaptic('victory', hapticsEnabled);
      } else {
        playErrorSound(settings.soundEnabled);
        triggerHaptic('error', hapticsEnabled);
      }

      const seriesWinner = getSeriesWinner(nextScoreboard, xoConfig.seriesFormat);
      const shouldRecordRound =
        seriesWinner !== null ||
        (xoConfig.seriesFormat === 'open' && nextGame.winner !== 'draw');

      if (seriesWinner !== null) {
        void deleteActiveXOGame().then(() => refreshLibraryData());
      }

      if (shouldRecordRound) {
        const didWin =
          seriesWinner !== null
            ? xoConfig.mode === 'pvp' || seriesWinner === xoConfig.playerMark
            : xoConfig.mode === 'pvp' || nextGame.winner === xoConfig.playerMark;

        const score = calculateXOScore({
          config: xoConfig,
          scoreboard: nextScoreboard,
          elapsedSeconds: xoElapsedSeconds,
          hintsUsed: xoHintsUsed,
          didWin,
        });

        const accuracy = didWin ? 100 : 50;
        void saveCompletedResult({
          puzzleFingerprint: `xo_${xoConfig.variant}_${Date.now()}`,
          operation: 'add',
          gameMode: 'xo',
          playerName: settings.playerName.trim() || undefined,
          xoVariant: xoConfig.variant,
          xoOpponent: xoConfig.mode,
          difficulty:
            xoConfig.mode === 'ai'
              ? XO_DIFFICULTY_META[xoConfig.difficulty].mappedDifficulty
              : 'medium',
          topologyId: `xo_${xoConfig.variant}`,
          isDaily: false,
          elapsedSeconds: xoElapsedSeconds,
          score,
          accuracy,
          hintsUsed: xoHintsUsed,
          mistakes: 0,
          won: didWin,
          completedAt: Date.now(),
        }).then(() => refreshLibraryData());
      }
    },
    [
      settings.soundEnabled,
      hapticsEnabled,
      settings.playerName,
      xoScoreboard,
      xoConfig,
      xoElapsedSeconds,
      xoHintsUsed,
      refreshLibraryData,
    ]
  );

  // Automatic AI response on AI turn in X.O
  useEffect(() => {
    if (
      playingMode !== 'xo' ||
      screen !== 'playing' ||
      !xoGame ||
      xoGame.winner !== null ||
      xoConfig.mode !== 'ai' ||
      xoGame.turn === xoConfig.playerMark
    ) {
      setXOAIThinking(false);
      return;
    }

    setXOAIThinking(true);
    const timer = window.setTimeout(() => {
      setXOAIThinking(false);
      const aiAction = chooseAIMoveAction(xoGame, xoConfig.difficulty);
      if (aiAction !== null) {
        commitXOBoardTransition(applyXOAction(xoGame, aiAction));
      }
    }, 380);

    return () => window.clearTimeout(timer);
  }, [playingMode, screen, xoGame, xoConfig, commitXOBoardTransition]);

  const handleXOCellClick = useCallback(
    (index: number) => {
      if (
        playingMode !== 'xo' ||
        screen !== 'playing' ||
        !xoGame ||
        xoGame.winner !== null ||
        xoAIThinking
      ) {
        return;
      }
      if (xoConfig.mode === 'ai' && xoGame.turn !== xoConfig.playerMark) return;

      if (needsPieceSelectionToMove(xoGame)) {
        const cell = xoGame.board[index];
        if (cell === xoGame.turn) {
          playTapSound(settings.soundEnabled);
          triggerHaptic('tap', hapticsEnabled);
          setXOSelectedCellIndex(index);
          setXOSelectedPieceIndex((prev) => (prev === index ? null : index));
          if (xoHintedRemoveCell !== null && xoHintedRemoveCell !== index) {
            setXOHintedCell(null);
            setXOHintedRemoveCell(null);
          }
          return;
        }
        if (cell !== null) return;
        if (xoSelectedPieceIndex === null) {
          playTapSound(settings.soundEnabled);
          return;
        }
        setXOSelectedCellIndex(index);
        const next = applyXOMove(xoGame, index, xoSelectedPieceIndex);
        if (next !== xoGame) {
          commitXOBoardTransition(next);
        }
        return;
      }

      if (xoGame.board[index] !== null) return;

      setXOSelectedCellIndex(index);
      const next = applyXOMove(xoGame, index);
      commitXOBoardTransition(next);
    },
    [
      playingMode,
      screen,
      xoGame,
      xoAIThinking,
      xoConfig,
      xoSelectedPieceIndex,
      xoHintedRemoveCell,
      settings.soundEnabled,
      hapticsEnabled,
      commitXOBoardTransition,
    ]
  );

  const handleXOUndo = useCallback(() => {
    if (!xoGame || xoGame.winner !== null || xoAIThinking || screen !== 'playing') return;
    const steps = xoConfig.mode === 'ai' ? 2 : 1;
    const undone = undoLastXOMove(xoGame, steps);
    if (undone !== xoGame) {
      playTapSound(settings.soundEnabled);
      triggerHaptic('tap', hapticsEnabled);
      setXOHintedCell(null);
      setXOHintedRemoveCell(null);
      setXOSelectedPieceIndex(null);
      setXOGame(undone);
    }
  }, [xoGame, xoAIThinking, screen, xoConfig.mode, settings.soundEnabled, hapticsEnabled]);

  const handleXOHint = useCallback(() => {
    if (!xoGame || xoGame.winner !== null || xoAIThinking || screen !== 'playing') return;
    if (xoConfig.mode === 'ai' && xoGame.turn !== xoConfig.playerMark) return;
    const best = getBestHintAction(xoGame);
    if (best !== null) {
      playEquationSolvedSound(settings.soundEnabled);
      triggerHaptic('success', hapticsEnabled);
      setXOHintedCell(best.index);
      setXOHintedRemoveCell(best.removeIndex ?? null);
      setXOHintsUsed((h) => h + 1);
    }
  }, [xoGame, xoAIThinking, screen, xoConfig, settings.soundEnabled, hapticsEnabled]);

  const handleXONextRound = useCallback(() => {
    const nextRound = xoScoreboard.roundNumber + 1;
    const nextStarter: 'X' | 'O' = nextRound % 2 === 1 ? 'X' : 'O';
    setXOHintedCell(null);
    setXOHintedRemoveCell(null);
    setXOSelectedPieceIndex(null);
    setXOSelectedCellIndex(null);
    setXOAIThinking(false);
    setXOGame(createInitialXOBoard(xoConfig.variant, nextStarter));
    setXOScoreboard((prev) => ({ ...prev, roundNumber: prev.roundNumber + 1 }));
    playTapSound(settings.soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
  }, [xoConfig.variant, xoScoreboard.roundNumber, settings.soundEnabled, hapticsEnabled]);

  const handleXORestartRound = useCallback(() => {
    const starter: 'X' | 'O' = xoScoreboard.roundNumber % 2 === 1 ? 'X' : 'O';
    setXOHintedCell(null);
    setXOHintedRemoveCell(null);
    setXOSelectedPieceIndex(null);
    setXOSelectedCellIndex(null);
    setXOAIThinking(false);
    setXOGame(createInitialXOBoard(xoConfig.variant, starter));
    setScreen('playing');
    playTapSound(settings.soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
  }, [xoConfig.variant, xoScoreboard.roundNumber, settings.soundEnabled, hapticsEnabled]);

  // Keyboard support (Desktop: digits, backspace, arrow navigation, Enter/Space on title, Escape/P pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (statsOpen) {
        if (e.key === 'Escape') {
          setStatsOpen(false);
          syncHistoryBackToDepth(1);
        }
        return;
      }

      if (screen === 'title') {
        if (document.querySelector('[data-settings-menu-open="true"]')) return;
        const activeTag = document.activeElement?.tagName ?? '';
        if (
          (e.key === 'Enter' || e.key === ' ') &&
          !['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)
        ) {
          e.preventDefault();
          if (activeHomeTab === 'crossword') {
            void startNewCrossword(selectedCrosswordDifficulty, false);
          } else if (activeHomeTab === 'xo') {
            startNewXO();
          } else if (activeHomeTab === 'sudoku') {
            void startNewSudoku(selectedSudokuDifficulty);
          } else {
            void startNewPuzzle(selectedOperation, selectedDifficulty, false);
          }
        }
        return;
      }

      if (screen === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreen('playing');
          syncHistoryBackToDepth(2);
        }
        return;
      }

      if (screen === 'victory' || screen === 'lost') {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (activeDailyWorkout) {
            if (screen === 'lost') {
              if (playingMode === 'sudoku') {
                handleRestartSudoku();
              } else if (playingMode === 'crossword') {
                handleRestartCrossword();
              } else {
                handleRestartPuzzle();
              }
            } else if (dailyWorkoutCompletedSession) {
              setActiveDailyWorkout(null);
              setDailyWorkoutCompletedSession(null);
              setScreen('title');
              syncHistoryBackToDepth(1);
              void refreshLibraryData();
            } else {
              handleDailyWorkoutNextStage();
            }
          } else if (playingMode === 'crossword' && crosswordPuzzle) {
            void startNewCrossword(crosswordPuzzle.difficulty, false);
          } else if (playingMode === 'sudoku' && sudokuPuzzle) {
            void startNewSudoku(sudokuPuzzle.difficulty);
          } else if (puzzle) {
            void startNewPuzzle(puzzle.operation, puzzle.difficulty, false);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setActiveDailyWorkout(null);
          setDailyWorkoutCompletedSession(null);
          setScreen('title');
          syncHistoryBackToDepth(1);
          void refreshLibraryData();
        }
        return;
      }

      if (screen !== 'playing') return;

      if (playingMode === 'xo' && xoGame) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreen('paused');
          pushHistoryLayer('paused', 3);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleXOHint();
        } else if (e.key >= '1' && e.key <= '9' && xoGame.size === 3) {
          e.preventDefault();
          handleXOCellClick(Number(e.key) - 1);
        } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          if (xoSelectedCellIndex === null) {
            setXOSelectedCellIndex(0);
          } else {
            const curRow = Math.floor(xoSelectedCellIndex / xoGame.size);
            const curCol = xoSelectedCellIndex % xoGame.size;
            const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
            const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
            const nr = (curRow + dr + xoGame.size) % xoGame.size;
            const nc = (curCol + dc + xoGame.size) % xoGame.size;
            setXOSelectedCellIndex(nr * xoGame.size + nc);
          }
        } else if (
          (e.key === 'Enter' || e.key === ' ') &&
          xoSelectedCellIndex !== null &&
          document.activeElement?.tagName !== 'BUTTON'
        ) {
          e.preventDefault();
          handleXOCellClick(xoSelectedCellIndex);
        }
        return;
      }

      if (playingMode === 'crossword' && crosswordPuzzle) {
        if (ARABIC_CROSSWORD_ALPHABET.has(e.key)) {
          e.preventDefault();
          handleCrosswordChar(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          handleCrosswordBackspace();
        } else if (e.key === 'Delete') {
          e.preventDefault();
          handleCrosswordClearCell();
        } else if (e.key === ' ') {
          e.preventDefault();
          handleCrosswordToggleDirection();
        } else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreen('paused');
          pushHistoryLayer('paused', 3);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleCrosswordUseHint();
        } else if (
          crosswordSelectedCellIndex !== null &&
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          const cur = crosswordPuzzle.cells[crosswordSelectedCellIndex];
          if (!cur) return;
          // Note: dir="rtl" renders col 0 on the right edge, so ArrowLeft increases col (+1) and ArrowRight decreases col (-1)
          const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
          const dc = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
          let nr = cur.row + dr;
          let nc = cur.col + dc;
          while (nr >= 0 && nr < crosswordPuzzle.rows && nc >= 0 && nc < crosswordPuzzle.cols) {
            const nextCell = crosswordPuzzle.cells[nr * crosswordPuzzle.cols + nc];
            if (nextCell && !nextCell.isBlack) {
              setCrosswordSelectedCellIndex(nextCell.index);
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
        return;
      }

      if (playingMode === 'sudoku' && sudokuPuzzle) {
        if (e.key >= '1' && e.key <= String(sudokuPuzzle.size)) {
          e.preventDefault();
          handleSudokuDigit(e.key);
        } else if (e.key.toLowerCase() === 'n') {
          e.preventDefault();
          handleToggleSudokuNotesMode();
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
          e.preventDefault();
          handleSudokuBackspace();
        } else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreen('paused');
          pushHistoryLayer('paused', 3);
        } else if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleSudokuUseHint();
        } else if (
          sudokuSelectedCellIndex !== null &&
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          const cur = sudokuPuzzle.cells[sudokuSelectedCellIndex];
          if (!cur) return;
          const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
          const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          const nr = (cur.row + dr + sudokuPuzzle.size) % sudokuPuzzle.size;
          const nc = (cur.col + dc + sudokuPuzzle.size) % sudokuPuzzle.size;
          setSudokuSelectedCellIndex(nr * sudokuPuzzle.size + nc);
        }
        return;
      }

      if (!puzzle) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleClearCell();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setScreen('paused');
        pushHistoryLayer('paused', 3);
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleUseHint();
      } else if (
        selectedCellIndex !== null &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const cur = puzzle.cells[selectedCellIndex];
        if (!cur) return;
        const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;

        // Find nearest cell in direction
        let best: number | null = null;
        let bestDist = Infinity;
        for (const c of puzzle.cells) {
          const rDiff = c.row - cur.row;
          const cDiff = c.col - cur.col;
          if (dr !== 0 && Math.sign(rDiff) === dr) {
            const d = Math.abs(rDiff) * 10 + Math.abs(cDiff);
            if (d < bestDist) {
              bestDist = d;
              best = c.index;
            }
          } else if (dc !== 0 && Math.sign(cDiff) === dc) {
            const d = Math.abs(cDiff) * 10 + Math.abs(rDiff);
            if (d < bestDist) {
              bestDist = d;
              best = c.index;
            }
          }
        }
        if (best !== null) setSelectedCellIndex(best);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    statsOpen,
    screen,
    activeHomeTab,
    playingMode,
    puzzle,
    sudokuPuzzle,
    crosswordPuzzle,
    selectedCellIndex,
    sudokuSelectedCellIndex,
    crosswordSelectedCellIndex,
    selectedOperation,
    selectedDifficulty,
    selectedSudokuDifficulty,
    selectedCrosswordDifficulty,
    xoGame,
    xoSelectedCellIndex,
    startNewPuzzle,
    startNewSudoku,
    startNewXO,
    startNewCrossword,
    handleDigit,
    handleBackspace,
    handleClearCell,
    handleUseHint,
    handleSudokuDigit,
    handleSudokuBackspace,
    handleSudokuUseHint,
    handleToggleSudokuNotesMode,
    handleCrosswordChar,
    handleCrosswordBackspace,
    handleCrosswordClearCell,
    handleCrosswordToggleDirection,
    handleCrosswordUseHint,
    handleXOCellClick,
    handleXOHint,
    pushHistoryLayer,
    syncHistoryBackToDepth,
    refreshLibraryData,
    activeDailyWorkout,
    dailyWorkoutCompletedSession,
    handleDailyWorkoutNextStage,
  ]);

  const handleCycleTheme = () => {
    const order: UserSettings['theme'][] = ['light', 'dark', 'system'];
    const curIdx = order.indexOf(settings.theme);
    const nextTheme = order[(curIdx + 1) % order.length];
    const nextSettings = { ...settings, theme: nextTheme };
    setSettings(nextSettings);
    applyTheme(nextTheme);
    void saveSettings(nextSettings);
  };

  const handleToggleSound = () => {
    const nextSettings = { ...settings, soundEnabled: !settings.soundEnabled };
    setSettings(nextSettings);
    void saveSettings(nextSettings);
  };

  const handleToggleHaptics = () => {
    const nextHaptics = !(settings.hapticsEnabled ?? true);
    const nextSettings = { ...settings, hapticsEnabled: nextHaptics };
    setSettings(nextSettings);
    void saveSettings(nextSettings);
    if (nextHaptics) {
      triggerHaptic('tap', true);
    }
  };

  const handleToggleInstantVerify = () => {
    const nextSettings = { ...settings, instantVerify: !settings.instantVerify };
    setSettings(nextSettings);
    void saveSettings(nextSettings);
  };

  const handleSaveNewPlayer = useCallback(
    (rawName: string) => {
      const trimmed = rawName.trim();
      if (!trimmed) return;
      const existing = settings.savedPlayers ?? [];
      const nextPlayers = existing.includes(trimmed) ? existing : [...existing, trimmed];
      const nextSettings: UserSettings = {
        ...settings,
        playerName: trimmed,
        savedPlayers: nextPlayers,
      };
      setSettings(nextSettings);
      setPlayerAlertVisible(false);
      void saveSettings(nextSettings);
    },
    [settings]
  );

  const handleSelectSavedPlayer = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const nextSettings: UserSettings = {
        ...settings,
        playerName: trimmed,
      };
      setSettings(nextSettings);
      setPlayerAlertVisible(false);
      void saveSettings(nextSettings);
    },
    [settings]
  );

  const handleRemoveSavedPlayer = useCallback(
    (name: string) => {
      const nextPlayers = (settings.savedPlayers ?? []).filter((p) => p !== name);
      const nextPlayerName = settings.playerName.trim() === name ? '' : settings.playerName;
      const nextSettings: UserSettings = {
        ...settings,
        playerName: nextPlayerName,
        savedPlayers: nextPlayers,
      };
      setSettings(nextSettings);
      void saveSettings(nextSettings);
    },
    [settings]
  );

  const handleResumeSaved = () => {
    if (!savedGame || !ensurePlayerReady()) return;
    setActiveDailyWorkout(null);
    setDailyWorkoutCompletedSession(null);
    prevCompletedEqsRef.current = new Set();
    prevErrorEqsRef.current = new Set();
    prevMathIncorrectSetRef.current = new Set();
    setPlayingMode('mathcross');
    setPuzzle(savedGame.puzzle);
    setInputs(savedGame.inputs);
    setHintedIndices(new Set(savedGame.hintedIndices));
    setMathHintReason(null);
    setElapsedSeconds(savedGame.elapsedSeconds);
    setMistakes(savedGame.mistakes);
    setHintsRemaining(savedGame.hintsRemaining);
    setSelectedCellIndex(findFirstEmptyCell(savedGame.puzzle, savedGame.inputs));
    setVictorySummary(null);
    setScreen('playing');
    pushHistoryLayer('playing', 2);
  };

  const handleDiscardSaved = async () => {
    await deleteActiveGame('current');
    setSavedGame(null);
  };

  const handleResumeSudoku = () => {
    if (!savedSudoku || !ensurePlayerReady()) return;
    setActiveDailyWorkout(null);
    setDailyWorkoutCompletedSession(null);
    prevSudokuCompletedRowsRef.current = new Set();
    prevSudokuCompletedColsRef.current = new Set();
    prevSudokuCompletedBoxesRef.current = new Set();
    setPlayingMode('sudoku');
    setSudokuPuzzle(savedSudoku.puzzle);
    setSudokuInputs(savedSudoku.inputs);
    setSudokuNotes(savedSudoku.notes ?? {});
    setSudokuNotesMode(false);
    setSudokuHintReason(null);
    setSudokuHintedIndices(new Set(savedSudoku.hintedIndices));
    setSudokuElapsedSeconds(savedSudoku.elapsedSeconds);
    setSudokuMistakes(savedSudoku.mistakes);
    setSudokuHintsRemaining(savedSudoku.hintsRemaining);
    setSudokuSelectedCellIndex(
      findFirstEmptySudokuCell(savedSudoku.puzzle, savedSudoku.inputs)
    );
    setVictorySummary(null);
    setScreen('playing');
    pushHistoryLayer('playing', 2);
  };

  const handleDiscardSavedSudoku = async () => {
    await deleteActiveSudokuGame();
    setSavedSudoku(null);
  };

  const handleResumeXO = () => {
    if (!savedXO || !ensurePlayerReady()) return;
    setActiveDailyWorkout(null);
    setDailyWorkoutCompletedSession(null);
    setPlayingMode('xo');
    setXOConfig(savedXO.config);
    setXOGame(savedXO.game);
    setXOScoreboard(savedXO.scoreboard);
    setXOElapsedSeconds(savedXO.elapsedSeconds);
    setXOHintsUsed(savedXO.hintsUsed);
    setXOHintedCell(null);
    setXOHintedRemoveCell(null);
    setXOSelectedPieceIndex(null);
    setXOSelectedCellIndex(null);
    setXOAIThinking(false);
    setVictorySummary(null);
    setScreen('playing');
    pushHistoryLayer('playing', 2);
  };

  const handleDiscardSavedXO = async () => {
    await deleteActiveXOGame();
    setSavedXO(null);
  };

  const handleRestartPuzzle = () => {
    if (!puzzle) return;
    prevCompletedEqsRef.current = new Set();
    prevErrorEqsRef.current = new Set();
    prevMathIncorrectSetRef.current = new Set();
    setInputs({});
    setHintedIndices(new Set());
    setMathHintReason(null);
    setElapsedSeconds(0);
    setMistakes(0);
    setHintsRemaining(DIFFICULTY_META[puzzle.difficulty].hintAllowance);
    setSelectedCellIndex(findFirstEmptyCell(puzzle, {}));
    setScreen('playing');
  };

  const handleRestartSudoku = () => {
    if (!sudokuPuzzle) return;
    prevSudokuCompletedRowsRef.current = new Set();
    prevSudokuCompletedColsRef.current = new Set();
    prevSudokuCompletedBoxesRef.current = new Set();
    setSudokuInputs({});
    setSudokuNotes({});
    setSudokuNotesMode(false);
    setSudokuHintReason(null);
    setSudokuHintedIndices(new Set());
    setSudokuElapsedSeconds(0);
    setSudokuMistakes(0);
    setSudokuHintsRemaining(SUDOKU_DIFFICULTY_CONFIGS[sudokuPuzzle.difficulty].hintAllowance);
    setSudokuSelectedCellIndex(findFirstEmptySudokuCell(sudokuPuzzle, {}));
    setScreen('playing');
  };

  const handleResumeCrossword = () => {
    if (!savedCrossword || !ensurePlayerReady()) return;
    setActiveDailyWorkout(null);
    setDailyWorkoutCompletedSession(null);
    prevCrosswordSolvedWordsRef.current = new Set();
    const focus = findFirstEmptyCrosswordCell(savedCrossword.puzzle, savedCrossword.inputs);
    setPlayingMode('crossword');
    setCrosswordPuzzle(savedCrossword.puzzle);
    setCrosswordInputs(savedCrossword.inputs);
    setCrosswordHintedIndices(new Set(savedCrossword.hintedIndices));
    setCrosswordElapsedSeconds(savedCrossword.elapsedSeconds);
    setCrosswordMistakes(savedCrossword.mistakes);
    setCrosswordHintsRemaining(savedCrossword.hintsRemaining);
    setCrosswordSelectedCellIndex(focus.cellIndex);
    setCrosswordDirection(focus.direction);
    setVictorySummary(null);
    setScreen('playing');
    pushHistoryLayer('playing', 2);
  };

  const handleDiscardSavedCrossword = async () => {
    await deleteActiveCrosswordGame();
    setSavedCrossword(null);
  };

  const handleRestartCrossword = () => {
    if (!crosswordPuzzle) return;
    prevCrosswordSolvedWordsRef.current = new Set();
    const focus = findFirstEmptyCrosswordCell(crosswordPuzzle, {});
    setCrosswordInputs({});
    setCrosswordHintedIndices(new Set());
    setCrosswordElapsedSeconds(0);
    setCrosswordMistakes(0);
    setCrosswordHintsRemaining(CROSSWORD_DIFFICULTY_META[crosswordPuzzle.difficulty].hintAllowance);
    setCrosswordSelectedCellIndex(focus.cellIndex);
    setCrosswordDirection(focus.direction);
    setScreen('playing');
  };

  const handleResetTierHistory = async () => {
    await clearSeenHistoryForTier(selectedOperation, selectedDifficulty);
    setExhaustedMessage(null);
    await refreshLibraryData();
  };

  const handleResetCrosswordTierHistory = async () => {
    await clearSeenCrosswordHistoryForTier(selectedCrosswordDifficulty);
    setCrosswordExhaustedMessage(null);
    await refreshLibraryData();
  };

  const handleClearResults = async () => {
    await clearAllHistory();
    setExhaustedMessage(null);
    setCrosswordExhaustedMessage(null);
    setActiveDailyWorkout(null);
    setDailyWorkoutCompletedSession(null);
    await refreshLibraryData();
  };

  const handleExportBackup = async () => {
    return exportFullBackup();
  };

  const handleImportBackup = async (
    backup: Parameters<typeof importFullBackup>[0]
  ) => {
    const summary = await importFullBackup(backup);
    setSettings(summary.mergedSettings);
    applyTheme(summary.mergedSettings.theme);
    await refreshLibraryData(summary.mergedSettings.playerName);
    return {
      importedResults: summary.importedResults,
      importedSeen: summary.importedSeen,
      importedWorkouts: summary.importedWorkouts,
    };
  };

  const isTitleVisible =
    screen === 'title' ||
    (playingMode === 'mathcross' && !puzzle) ||
    (playingMode === 'sudoku' && !sudokuPuzzle) ||
    (playingMode === 'xo' && !xoGame) ||
    (playingMode === 'crossword' && !crosswordPuzzle);

  return (
    <div className="min-h-screen w-full selection:bg-indigo-200 selection:text-indigo-900 dark:selection:bg-indigo-900 dark:selection:text-indigo-100">
      {activeRoomCode && onlineUser ? (
        <XOOnlineView
          room={activeRoom}
          roomCode={activeRoomCode}
          currentUid={onlineUser.uid}
          isSubmittingMove={onlineSubmittingMove}
          errorMessage={onlineViewError}
          onDismissError={() => setOnlineViewError(null)}
          onSubmitMove={(target, remove) => void handleSubmitOnlineMove(target, remove)}
          onNextRound={() => void handleNextOnlineRound()}
          onResetSeries={() => void handleResetOnlineSeries()}
          onLeaveRoom={() => void handleLeaveOnlineRoom()}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
        />
      ) : isTitleVisible ? (
        <TitleScreen
          activeTab={activeHomeTab}
          onSelectTab={(tab) => setActiveHomeTab(tab)}
          selectedOperation={selectedOperation}
          selectedDifficulty={selectedDifficulty}
          onSelectOperation={(op) => {
            setSelectedOperation(op);
            setExhaustedMessage(null);
          }}
          onSelectDifficulty={(diff) => {
            setSelectedDifficulty(diff);
            setExhaustedMessage(null);
          }}
          onStartNewGame={() => void startNewPuzzle(selectedOperation, selectedDifficulty, false)}
          onResumeGame={handleResumeSaved}
          onDiscardSavedGame={() => void handleDiscardSaved()}
          selectedSudokuDifficulty={selectedSudokuDifficulty}
          onSelectSudokuDifficulty={(diff) => setSelectedSudokuDifficulty(diff)}
          onStartNewSudoku={() => void startNewSudoku(selectedSudokuDifficulty)}
          onResumeSudoku={handleResumeSudoku}
          onDiscardSavedSudoku={() => void handleDiscardSavedSudoku()}
          savedSudoku={savedSudoku}
          seenSudokuInTier={seenSudokuInTier}
          xoConfig={xoConfig}
          onChangeXOConfig={(next) => setXOConfig(next)}
          onStartNewXO={() => startNewXO()}
          onResumeXO={handleResumeXO}
          onDiscardSavedXO={() => void handleDiscardSavedXO()}
          savedXO={savedXO}
          onlineBusy={onlineBusy}
          onlineError={onlineError}
          initialJoinCode={initialJoinCode}
          onCreateOnlineRoom={() => void handleCreateOnlineRoom()}
          onJoinOnlineRoom={(code) => void handleJoinOnlineRoom(code)}
          onClearOnlineError={() => setOnlineError(null)}
          selectedCrosswordDifficulty={selectedCrosswordDifficulty}
          onSelectCrosswordDifficulty={(diff) => {
            setSelectedCrosswordDifficulty(diff);
            setCrosswordExhaustedMessage(null);
          }}
          onStartNewCrossword={() => void startNewCrossword(selectedCrosswordDifficulty, false)}
          onResumeCrossword={handleResumeCrossword}
          onDiscardSavedCrossword={() => void handleDiscardSavedCrossword()}
          savedCrossword={savedCrossword}
          seenCrosswordInTier={seenCrosswordInTier}
          crosswordExhaustedMessage={crosswordExhaustedMessage}
          onResetCrosswordTierHistory={() => void handleResetCrosswordTierHistory()}
          dailyWorkoutMeta={{
            dateStr: todayStr,
            session: dailyWorkoutSession,
            badgesCount: dailyBadgesCount,
            currentStreak: dailyStreakSummary.currentStreak,
          }}
          onStartDailyWorkout={handleStartDailyWorkout}
          onOpenStats={() => {
            setStatsOpen(true);
            pushHistoryLayer('stats', 2);
          }}
          onResetTierHistory={() => void handleResetTierHistory()}
          savedGame={savedGame}
          seenInSelectedTier={seenInSelectedTier}
          exhaustedMessage={exhaustedMessage}
          themeMode={settings.theme}
          onCycleTheme={handleCycleTheme}
          soundEnabled={settings.soundEnabled}
          onToggleSound={handleToggleSound}
          hapticsEnabled={hapticsEnabled}
          onToggleHaptics={handleToggleHaptics}
          playerName={settings.playerName}
          savedPlayers={settings.savedPlayers ?? []}
          onSaveNewPlayer={handleSaveNewPlayer}
          onSelectPlayer={handleSelectSavedPlayer}
          onRemovePlayer={handleRemoveSavedPlayer}
          onOpenSettings={() => setPlayerAlertVisible(false)}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
        />
      ) : playingMode === 'crossword' && crosswordPuzzle ? (
        <CrosswordPlayView
          puzzle={crosswordPuzzle}
          inputs={crosswordInputs}
          selectedCellIndex={crosswordSelectedCellIndex}
          activeDirection={crosswordDirection}
          hintedIndices={crosswordHintedIndices}
          elapsedSeconds={crosswordElapsedSeconds}
          hintsRemaining={crosswordHintsRemaining}
          mistakes={crosswordMistakes}
          instantVerify={settings.instantVerify}
          progress={crosswordProgress}
          gameStatus={
            screen === 'paused'
              ? 'paused'
              : screen === 'victory'
                ? 'victory'
                : screen === 'lost'
                  ? 'lost'
                  : 'playing'
          }
          victorySummary={victorySummary}
          onSelectCell={handleSelectCrosswordCell}
          onSelectWord={handleSelectCrosswordWord}
          onToggleDirection={handleCrosswordToggleDirection}
          onChar={handleCrosswordChar}
          onBackspace={handleCrosswordBackspace}
          onClearCell={handleCrosswordClearCell}
          onUseHint={handleCrosswordUseHint}
          onToggleInstantVerify={handleToggleInstantVerify}
          onPause={() => {
            setScreen('paused');
            pushHistoryLayer('paused', 3);
          }}
          onResume={() => {
            setScreen('playing');
            syncHistoryBackToDepth(2);
          }}
          onRestartPuzzle={() => {
            handleRestartCrossword();
            syncHistoryBackToDepth(2);
          }}
          onNextPuzzle={() => void startNewCrossword(crosswordPuzzle.difficulty, false)}
          onExitToTitle={() => {
            setActiveDailyWorkout(null);
            setDailyWorkoutCompletedSession(null);
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
          dailyWorkoutStage={
            activeDailyWorkout
              ? { stage: 3, totalStages: 3 }
              : null
          }
          dailyWorkoutCompletedSession={dailyWorkoutCompletedSession}
        />
      ) : playingMode === 'xo' && xoGame ? (
        <XOPlayView
          config={xoConfig}
          game={xoGame}
          scoreboard={xoScoreboard}
          playerName={settings.playerName}
          elapsedSeconds={xoElapsedSeconds}
          hintsUsed={xoHintsUsed}
          hintedCellIndex={xoHintedCell}
          hintedRemoveIndex={xoHintedRemoveCell}
          selectedPieceIndex={xoSelectedPieceIndex}
          selectedCellIndex={xoSelectedCellIndex}
          isAIThinking={xoAIThinking}
          gameStatus={screen === 'paused' ? 'paused' : screen === 'victory' ? 'victory' : 'playing'}
          onSelectCell={handleXOCellClick}
          onUndo={handleXOUndo}
          onHint={handleXOHint}
          onNextRound={handleXONextRound}
          onRestartRound={handleXORestartRound}
          onResetSeries={() => startNewXO()}
          onPause={() => {
            setScreen('paused');
            pushHistoryLayer('paused', 3);
          }}
          onResume={() => {
            setScreen('playing');
            syncHistoryBackToDepth(2);
          }}
          onExitToTitle={() => {
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
        />
      ) : playingMode === 'sudoku' && sudokuPuzzle ? (
        <SudokuPlayView
          puzzle={sudokuPuzzle}
          inputs={sudokuInputs}
          notes={sudokuNotes}
          notesMode={sudokuNotesMode}
          hintReason={sudokuHintReason}
          selectedCellIndex={sudokuSelectedCellIndex}
          hintedIndices={sudokuHintedIndices}
          elapsedSeconds={sudokuElapsedSeconds}
          hintsRemaining={sudokuHintsRemaining}
          mistakes={sudokuMistakes}
          instantVerify={settings.instantVerify}
          progress={sudokuProgress}
          gameStatus={screen as 'playing' | 'paused' | 'victory' | 'lost'}
          victorySummary={victorySummary}
          onSelectCell={(idx) => setSudokuSelectedCellIndex(idx)}
          onDigit={handleSudokuDigit}
          onBackspace={handleSudokuBackspace}
          onToggleNotesMode={handleToggleSudokuNotesMode}
          onClearCell={handleSudokuBackspace}
          onUseHint={handleSudokuUseHint}
          onToggleInstantVerify={handleToggleInstantVerify}
          onPause={() => {
            setScreen('paused');
            pushHistoryLayer('paused', 3);
          }}
          onResume={() => {
            setScreen('playing');
            syncHistoryBackToDepth(2);
          }}
          onRestartPuzzle={() => {
            handleRestartSudoku();
            syncHistoryBackToDepth(2);
          }}
          onNextPuzzle={() => void startNewSudoku(sudokuPuzzle.difficulty)}
          onExitToTitle={() => {
            setActiveDailyWorkout(null);
            setDailyWorkoutCompletedSession(null);
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
          dailyWorkoutStage={
            activeDailyWorkout
              ? {
                  stage: 2,
                  totalStages: 3,
                  cumulativeScore: activeDailyWorkout.totalScore,
                  onNextStage: handleDailyWorkoutNextStage,
                }
              : null
          }
        />
      ) : (
        <GamePlayView
          puzzle={puzzle!}
          inputs={inputs}
          hintReason={mathHintReason}
          selectedCellIndex={selectedCellIndex}
          hintedIndices={hintedIndices}
          elapsedSeconds={elapsedSeconds}
          hintsRemaining={hintsRemaining}
          mistakes={mistakes}
          instantVerify={settings.instantVerify}
          progress={progress}
          gameStatus={screen as 'playing' | 'paused' | 'victory' | 'lost'}
          victorySummary={victorySummary}
          onSelectCell={(idx) => setSelectedCellIndex(idx)}
          onDigit={handleDigit}
          onBackspace={handleBackspace}
          onClearCell={handleClearCell}
          onUseHint={handleUseHint}
          onToggleInstantVerify={handleToggleInstantVerify}
          onPause={() => {
            setScreen('paused');
            pushHistoryLayer('paused', 3);
          }}
          onResume={() => {
            setScreen('playing');
            syncHistoryBackToDepth(2);
          }}
          onRestartPuzzle={() => {
            handleRestartPuzzle();
            syncHistoryBackToDepth(2);
          }}
          onNextPuzzle={() =>
            void startNewPuzzle(puzzle!.operation, puzzle!.difficulty, false)
          }
          onExitToTitle={() => {
            setActiveDailyWorkout(null);
            setDailyWorkoutCompletedSession(null);
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
          dailyWorkoutStage={
            activeDailyWorkout
              ? {
                  stage: 1,
                  totalStages: 3,
                  cumulativeScore: activeDailyWorkout.totalScore,
                  onNextStage: handleDailyWorkoutNextStage,
                }
              : null
          }
        />
      )}

      <StatsModal
        open={statsOpen}
        onClose={() => {
          setStatsOpen(false);
          syncHistoryBackToDepth(1);
        }}
        onClearResults={() => void handleClearResults()}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        results={results}
        seenRecords={seenRecords}
        dailyWorkouts={dailyWorkoutsList}
        currentPlayerName={settings.playerName}
      />

      {playerAlertVisible && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-4">
          <div
            role="alert"
            aria-live="assertive"
            data-testid="player-required-alert"
            className="pointer-events-auto relative w-full max-w-sm rounded-3xl border-2 border-amber-300 bg-white/95 p-5 text-center shadow-[0_20px_50px_rgba(15,23,42,0.22)] backdrop-blur-md dark:border-amber-500/60 dark:bg-slate-900/95 dark:shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
          >
            <button
              type="button"
              data-testid="close-player-alert-btn"
              onClick={() => setPlayerAlertVisible(false)}
              aria-label="إغلاق التنبيه"
              className="absolute top-3 left-3 flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-base">
              برجاء ادخل اسم المستخدم اولا من الاعدادات
            </p>
          </div>
        </div>
      )}

      {exitToastVisible && (
        <div
          role="status"
          aria-live="polite"
          data-testid="exit-toast"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-2xl bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl dark:bg-slate-100/95 dark:text-slate-900 sm:text-sm"
        >
          اضغط مرة أخرى لإغلاق التطبيق
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2.5 px-4">
        {isTitleVisible && <PWAInstallButton />}
        <OfflineIndicator
          isOffline={!isOnline}
          dismissed={offlineBannerDismissed}
          onDismiss={() => setOfflineBannerDismissed(true)}
        />
      </div>
    </div>
  );
}
