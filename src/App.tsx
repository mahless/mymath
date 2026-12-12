import { AlertTriangle, X } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GamePlayView } from './components/GamePlayView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StatsModal } from './components/StatsModal';
import { SudokuPlayView } from './components/SudokuPlayView';
import { TitleScreen } from './components/TitleScreen';
import { XOPlayView } from './components/XOPlayView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  generateUniquePuzzle,
  getDailyOperationAndDifficulty,
  getTodayDateString,
} from './engine/generator';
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
  applyXOMove,
  calculateXOScore,
  chooseAIMove,
  createInitialScoreboard,
  createInitialXOBoard,
  getBestHintMove,
  getSeriesWinner,
  undoLastXOMove,
} from './engine/xo';
import type {
  CompletedGameResult,
  DifficultyLevel,
  GameMode,
  OperationType,
  Puzzle,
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
  clearSeenHistoryForTier,
  deleteActiveGame,
  deleteActiveSudokuGame,
  deleteActiveXOGame,
  getAllResults,
  getAllSeenRecords,
  getSeenContext,
  getSeenSudokuContext,
  hasCompletedDaily,
  loadActiveGame,
  loadActiveSudokuGame,
  loadActiveXOGame,
  loadSettings,
  markSeenPuzzleCompleted,
  recordSeenPuzzle,
  recordSeenSudokuPuzzle,
  saveActiveGame,
  saveActiveSudokuGame,
  saveActiveXOGame,
  saveCompletedResult,
  saveSettings,
} from './storage/db';
import {
  playEquationSolvedSound,
  playErrorSound,
  playTapSound,
  playVictorySound,
} from './utils/sound';

type ScreenMode = 'title' | 'playing' | 'paused' | 'victory' | 'lost';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [activeHomeTab, setActiveHomeTab] = useState<GameMode>('mathcross');
  const [playingMode, setPlayingMode] = useState<GameMode>('mathcross');
  const [selectedOperation, setSelectedOperation] = useState<OperationType>('add');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('beginner');
  const [selectedSudokuDifficulty, setSelectedSudokuDifficulty] =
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

  // Active Sudoku gameplay state
  const [sudokuPuzzle, setSudokuPuzzle] = useState<SudokuPuzzle | null>(null);
  const [sudokuInputs, setSudokuInputs] = useState<Record<number, number>>({});
  const [sudokuHintedIndices, setSudokuHintedIndices] = useState<Set<number>>(new Set());
  const [sudokuSelectedCellIndex, setSudokuSelectedCellIndex] = useState<number | null>(null);
  const [sudokuElapsedSeconds, setSudokuElapsedSeconds] = useState(0);
  const [sudokuHintsRemaining, setSudokuHintsRemaining] = useState(3);
  const [sudokuMistakes, setSudokuMistakes] = useState(0);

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
  const [xoSelectedCellIndex, setXOSelectedCellIndex] = useState<number | null>(null);
  const [xoAIThinking, setXOAIThinking] = useState(false);

  const [victorySummary, setVictorySummary] = useState<{
    score: number;
    accuracy: number;
    elapsedSeconds: number;
  } | null>(null);

  // Persistence & metadata state
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(null);
  const [savedSudoku, setSavedSudoku] = useState<SavedSudokuState | null>(null);
  const [savedXO, setSavedXO] = useState<SavedXOState | null>(null);
  const [results, setResults] = useState<CompletedGameResult[]>([]);
  const [seenRecords, setSeenRecords] = useState<SeenPuzzleRecord[]>([]);
  const [statsOpen, setStatsOpen] = useState(false);
  const [exhaustedMessage, setExhaustedMessage] = useState<string | null>(null);
  const [exitToastVisible, setExitToastVisible] = useState(false);
  const [playerAlertVisible, setPlayerAlertVisible] = useState(false);
  const isOnline = useOnlineStatus();
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false);

  useEffect(() => {
    if (isOnline) {
      setOfflineBannerDismissed(false);
    }
  }, [isOnline]);

  const todayStr = useMemo(() => getTodayDateString(), []);
  const dailySetup = useMemo(() => getDailyOperationAndDifficulty(todayStr), [todayStr]);
  const [dailyCompletedResult, setDailyCompletedResult] =
    useState<CompletedGameResult | null>(null);

  const prevCompletedEqsRef = useRef<Set<string>>(new Set());
  const prevErrorEqsRef = useRef<Set<string>>(new Set());
  const prevSudokuCompletedRowsRef = useRef<Set<number>>(new Set());
  const prevSudokuCompletedColsRef = useRef<Set<number>>(new Set());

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
    mq.addEventListener('change', onMediaChange);
    return () => mq.removeEventListener('change', onMediaChange);
  }, [settings.theme, applyTheme]);

  const refreshLibraryData = useCallback(async () => {
    const [active, activeSudoku, activeXO, allRes, allSeen, dailyDone] = await Promise.all([
      loadActiveGame('current'),
      loadActiveSudokuGame(),
      loadActiveXOGame(),
      getAllResults(),
      getAllSeenRecords(),
      hasCompletedDaily(todayStr),
    ]);
    setSavedGame(active);
    setSavedSudoku(activeSudoku);
    setSavedXO(activeXO);
    setResults(allRes);
    setSeenRecords(allSeen);
    setDailyCompletedResult(dailyDone);
  }, [todayStr]);

  // Initial load from IndexedDB + ?autostart=1 / ?autostart=xo support
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const loadedSettings = await loadSettings();
      if (cancelled) return;
      setSettings(loadedSettings);
      applyTheme(loadedSettings.theme);
      await refreshLibraryData();

      if (window.location.search.includes('autostart=xo')) {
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

  const showPlayerRequiredAlert = useCallback(() => {
    setPlayerAlertVisible(true);
    playErrorSound(settings.soundEnabled);
  }, [settings.soundEnabled]);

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

      setPlayingMode('mathcross');
      setPuzzle(newPuzzle);
      setInputs({});
      setHintedIndices(new Set());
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

      setPlayingMode('sudoku');
      setSudokuPuzzle(newPuzzle);
      setSudokuInputs({});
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
      const cfg = overrideConfig ?? xoConfig;
      const freshBoard = createInitialXOBoard(cfg.variant, 'X');
      const freshScoreboard = createInitialScoreboard();

      setPlayingMode('xo');
      setXOGame(freshBoard);
      setXOScoreboard(freshScoreboard);
      setXOElapsedSeconds(0);
      setXOHintsUsed(0);
      setXOHintedCell(null);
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
    if (!puzzle || screen !== 'playing' || playingMode !== 'mathcross' || puzzle.isDaily) return;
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
  }, [puzzle, inputs, hintedIndices, elapsedSeconds, mistakes, hintsRemaining, screen, playingMode]);

  // Persist active Sudoku progress periodically & on inputs change
  useEffect(() => {
    if (!sudokuPuzzle || screen !== 'playing' || playingMode !== 'sudoku') return;
    const state: SavedSudokuState = {
      id: 'current_sudoku',
      puzzle: sudokuPuzzle,
      inputs: sudokuInputs,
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

  // Handle equation feedback sounds + victory trigger
  const handleVictory = useCallback(
    async (solvedPuzzle: Puzzle, finalElapsed: number, finalMistakes: number, usedHints: number) => {
      playVictorySound(settings.soundEnabled);
      const { score, accuracy } = calculatePuzzleScore({
        puzzle: solvedPuzzle,
        elapsedSeconds: finalElapsed,
        mistakes: finalMistakes,
        hintsUsed: usedHints,
      });

      setVictorySummary({ score, accuracy, elapsedSeconds: finalElapsed });
      setScreen('victory');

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
          completedAt: Date.now(),
        }),
        solvedPuzzle.isDaily ? Promise.resolve() : deleteActiveGame('current'),
      ]);

      await refreshLibraryData();
    },
    [refreshLibraryData, settings.soundEnabled, settings.playerName]
  );

  const handleSudokuVictory = useCallback(
    async (
      solvedPuzzle: SudokuPuzzle,
      finalElapsed: number,
      finalMistakes: number,
      usedHints: number
    ) => {
      playVictorySound(settings.soundEnabled);
      const { score, accuracy } = calculateSudokuScore({
        puzzle: solvedPuzzle,
        elapsedSeconds: finalElapsed,
        mistakes: finalMistakes,
        hintsUsed: usedHints,
      });

      setVictorySummary({ score, accuracy, elapsedSeconds: finalElapsed });
      setScreen('victory');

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
          completedAt: Date.now(),
        }),
        deleteActiveSudokuGame(),
      ]);

      await refreshLibraryData();
    },
    [refreshLibraryData, settings.soundEnabled, settings.playerName]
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

    if (newlyErrored) {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      playErrorSound(settings.soundEnabled);

      if (nextMistakes >= MAX_MISTAKES) {
        if (!puzzle.isDaily) {
          void deleteActiveGame('current').then(() => refreshLibraryData());
        }
        setScreen('lost');
      }
    } else if (newlySolved && settings.instantVerify) {
      playEquationSolvedSound(settings.soundEnabled);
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
    handleVictory,
    refreshLibraryData,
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

    prevSudokuCompletedRowsRef.current = new Set(sudokuProgress.completedRows);
    prevSudokuCompletedColsRef.current = new Set(sudokuProgress.completedCols);

    if (sudokuProgress.allFilled && sudokuProgress.allValid) {
      const totalAllowedHints = SUDOKU_DIFFICULTY_CONFIGS[sudokuPuzzle.difficulty].hintAllowance;
      const hintsUsed = Math.max(0, totalAllowedHints - sudokuHintsRemaining);
      void handleSudokuVictory(sudokuPuzzle, sudokuElapsedSeconds, sudokuMistakes, hintsUsed);
      return;
    }

    if (newlyCompletedLine && settings.instantVerify) {
      playEquationSolvedSound(settings.soundEnabled);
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
      const nextVal = currentVal + digit;
      setInputs((prev) => ({ ...prev, [selectedCellIndex]: nextVal }));
    },
    [puzzle, selectedCellIndex, screen, inputs, settings.soundEnabled]
  );

  const handleBackspace = useCallback(() => {
    if (!puzzle || selectedCellIndex === null || screen !== 'playing') return;
    const cell = puzzle.cells[selectedCellIndex];
    if (!cell || cell.given) return;

    const currentVal = inputs[selectedCellIndex] ?? '';
    if (currentVal === '') return;

    playTapSound(settings.soundEnabled);
    setInputs((prev) => ({
      ...prev,
      [selectedCellIndex]: currentVal.slice(0, -1),
    }));
  }, [puzzle, selectedCellIndex, screen, inputs, settings.soundEnabled]);

  const handleClearCell = useCallback(() => {
    if (!puzzle || selectedCellIndex === null || screen !== 'playing') return;
    const cell = puzzle.cells[selectedCellIndex];
    if (!cell || cell.given) return;

    playTapSound(settings.soundEnabled);
    setInputs((prev) => {
      const next = { ...prev };
      delete next[selectedCellIndex];
      return next;
    });
  }, [puzzle, selectedCellIndex, screen, settings.soundEnabled]);

  const handleUseHint = useCallback(() => {
    if (!puzzle || screen !== 'playing' || hintsRemaining <= 0) return;

    // Prefer selected editable cell if incorrect/empty; otherwise pick first empty/wrong editable cell
    let targetIdx: number | null = null;
    if (selectedCellIndex !== null) {
      const sc = puzzle.cells[selectedCellIndex];
      if (sc && !sc.given && inputs[sc.index] !== String(sc.solution)) {
        targetIdx = sc.index;
      }
    }
    if (targetIdx === null) {
      const candidate = puzzle.cells.find(
        (c) => !c.given && inputs[c.index] !== String(c.solution)
      );
      if (candidate) targetIdx = candidate.index;
    }
    if (targetIdx === null) return;

    const targetCell = puzzle.cells[targetIdx];
    playEquationSolvedSound(settings.soundEnabled);

    setInputs((prev) => ({
      ...prev,
      [targetIdx!]: String(targetCell.solution),
    }));
    setHintedIndices((prev) => new Set(prev).add(targetIdx!));
    setHintsRemaining((h) => Math.max(0, h - 1));
    setSelectedCellIndex(targetIdx);
  }, [puzzle, screen, hintsRemaining, selectedCellIndex, inputs, settings.soundEnabled]);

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
      if (sudokuInputs[cell.index] === num) return;

      setSudokuInputs((prev) => ({ ...prev, [cell.index]: num }));

      if (num !== cell.solution) {
        const nextMistakes = sudokuMistakes + 1;
        setSudokuMistakes(nextMistakes);
        playErrorSound(settings.soundEnabled);
        if (nextMistakes >= MAX_MISTAKES) {
          void deleteActiveSudokuGame().then(() => refreshLibraryData());
          setScreen('lost');
        }
      } else {
        playTapSound(settings.soundEnabled);
      }
    },
    [
      sudokuPuzzle,
      sudokuSelectedCellIndex,
      screen,
      playingMode,
      sudokuInputs,
      sudokuMistakes,
      settings.soundEnabled,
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
    if (typeof sudokuInputs[cell.index] !== 'number') return;

    playTapSound(settings.soundEnabled);
    setSudokuInputs((prev) => {
      const next = { ...prev };
      delete next[cell.index];
      return next;
    });
  }, [sudokuPuzzle, sudokuSelectedCellIndex, screen, playingMode, sudokuInputs, settings.soundEnabled]);

  const handleSudokuUseHint = useCallback(() => {
    if (
      !sudokuPuzzle ||
      screen !== 'playing' ||
      playingMode !== 'sudoku' ||
      sudokuHintsRemaining <= 0
    ) {
      return;
    }

    let targetIdx: number | null = null;
    if (sudokuSelectedCellIndex !== null) {
      const sc = sudokuPuzzle.cells[sudokuSelectedCellIndex];
      if (sc && !sc.given && sudokuInputs[sc.index] !== sc.solution) {
        targetIdx = sc.index;
      }
    }
    if (targetIdx === null) {
      const candidate = sudokuPuzzle.cells.find(
        (c) => !c.given && sudokuInputs[c.index] !== c.solution
      );
      if (candidate) targetIdx = candidate.index;
    }
    if (targetIdx === null) return;

    const targetCell = sudokuPuzzle.cells[targetIdx];
    playEquationSolvedSound(settings.soundEnabled);

    setSudokuInputs((prev) => ({
      ...prev,
      [targetIdx!]: targetCell.solution,
    }));
    setSudokuHintedIndices((prev) => new Set(prev).add(targetIdx!));
    setSudokuHintsRemaining((h) => Math.max(0, h - 1));
    setSudokuSelectedCellIndex(targetIdx);
  }, [
    sudokuPuzzle,
    screen,
    playingMode,
    sudokuHintsRemaining,
    sudokuSelectedCellIndex,
    sudokuInputs,
    settings.soundEnabled,
  ]);

  const commitXOBoardTransition = useCallback(
    (nextGame: XOBoardState) => {
      setXOHintedCell(null);
      setXOGame(nextGame);

      if (nextGame.winner === null) {
        playTapSound(settings.soundEnabled);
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
      } else if (xoConfig.mode === 'pvp' || nextGame.winner === xoConfig.playerMark) {
        playVictorySound(settings.soundEnabled);
      } else {
        playErrorSound(settings.soundEnabled);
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
          completedAt: Date.now(),
        }).then(() => refreshLibraryData());
      }
    },
    [
      settings.soundEnabled,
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
      const aiMove = chooseAIMove(xoGame, xoConfig.difficulty);
      if (aiMove !== null) {
        commitXOBoardTransition(applyXOMove(xoGame, aiMove));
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
      if (xoGame.board[index] !== null) return;

      setXOSelectedCellIndex(index);
      const next = applyXOMove(xoGame, index);
      commitXOBoardTransition(next);
    },
    [playingMode, screen, xoGame, xoAIThinking, xoConfig, commitXOBoardTransition]
  );

  const handleXOUndo = useCallback(() => {
    if (!xoGame || xoGame.winner !== null || xoAIThinking || screen !== 'playing') return;
    const steps = xoConfig.mode === 'ai' ? 2 : 1;
    const undone = undoLastXOMove(xoGame, steps);
    if (undone !== xoGame) {
      playTapSound(settings.soundEnabled);
      setXOHintedCell(null);
      setXOGame(undone);
    }
  }, [xoGame, xoAIThinking, screen, xoConfig.mode, settings.soundEnabled]);

  const handleXOHint = useCallback(() => {
    if (!xoGame || xoGame.winner !== null || xoAIThinking || screen !== 'playing') return;
    if (xoConfig.mode === 'ai' && xoGame.turn !== xoConfig.playerMark) return;
    const best = getBestHintMove(xoGame);
    if (best !== null) {
      playEquationSolvedSound(settings.soundEnabled);
      setXOHintedCell(best);
      setXOHintsUsed((h) => h + 1);
    }
  }, [xoGame, xoAIThinking, screen, xoConfig, settings.soundEnabled]);

  const handleXONextRound = useCallback(() => {
    setXOHintedCell(null);
    setXOSelectedCellIndex(null);
    setXOAIThinking(false);
    setXOGame(createInitialXOBoard(xoConfig.variant, 'X'));
    setXOScoreboard((prev) => ({ ...prev, roundNumber: prev.roundNumber + 1 }));
    playTapSound(settings.soundEnabled);
  }, [xoConfig.variant, settings.soundEnabled]);

  const handleXORestartRound = useCallback(() => {
    setXOHintedCell(null);
    setXOSelectedCellIndex(null);
    setXOAIThinking(false);
    setXOGame(createInitialXOBoard(xoConfig.variant, 'X'));
    setScreen('playing');
    playTapSound(settings.soundEnabled);
  }, [xoConfig.variant, settings.soundEnabled]);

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
          if (activeHomeTab === 'xo') {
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
          if (playingMode === 'sudoku' && sudokuPuzzle) {
            void startNewSudoku(sudokuPuzzle.difficulty);
          } else if (puzzle) {
            void startNewPuzzle(puzzle.operation, puzzle.difficulty, false);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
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

      if (playingMode === 'sudoku' && sudokuPuzzle) {
        if (e.key >= '1' && e.key <= String(sudokuPuzzle.size)) {
          e.preventDefault();
          handleSudokuDigit(e.key);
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
    selectedCellIndex,
    sudokuSelectedCellIndex,
    selectedOperation,
    selectedDifficulty,
    selectedSudokuDifficulty,
    xoGame,
    xoSelectedCellIndex,
    startNewPuzzle,
    startNewSudoku,
    startNewXO,
    handleDigit,
    handleBackspace,
    handleClearCell,
    handleUseHint,
    handleSudokuDigit,
    handleSudokuBackspace,
    handleSudokuUseHint,
    handleXOCellClick,
    handleXOHint,
    pushHistoryLayer,
    syncHistoryBackToDepth,
    refreshLibraryData,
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
    prevCompletedEqsRef.current = new Set();
    prevErrorEqsRef.current = new Set();
    setPlayingMode('mathcross');
    setPuzzle(savedGame.puzzle);
    setInputs(savedGame.inputs);
    setHintedIndices(new Set(savedGame.hintedIndices));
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
    prevSudokuCompletedRowsRef.current = new Set();
    prevSudokuCompletedColsRef.current = new Set();
    setPlayingMode('sudoku');
    setSudokuPuzzle(savedSudoku.puzzle);
    setSudokuInputs(savedSudoku.inputs);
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
    setPlayingMode('xo');
    setXOConfig(savedXO.config);
    setXOGame(savedXO.game);
    setXOScoreboard(savedXO.scoreboard);
    setXOElapsedSeconds(savedXO.elapsedSeconds);
    setXOHintsUsed(savedXO.hintsUsed);
    setXOHintedCell(null);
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
    setInputs({});
    setHintedIndices(new Set());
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
    setSudokuInputs({});
    setSudokuHintedIndices(new Set());
    setSudokuElapsedSeconds(0);
    setSudokuMistakes(0);
    setSudokuHintsRemaining(SUDOKU_DIFFICULTY_CONFIGS[sudokuPuzzle.difficulty].hintAllowance);
    setSudokuSelectedCellIndex(findFirstEmptySudokuCell(sudokuPuzzle, {}));
    setScreen('playing');
  };

  const handleResetTierHistory = async () => {
    await clearSeenHistoryForTier(selectedOperation, selectedDifficulty);
    setExhaustedMessage(null);
    await refreshLibraryData();
  };

  const handleClearResults = async () => {
    await clearAllHistory();
    setExhaustedMessage(null);
    await refreshLibraryData();
  };

  const isTitleVisible =
    screen === 'title' ||
    (playingMode === 'mathcross' && !puzzle) ||
    (playingMode === 'sudoku' && !sudokuPuzzle) ||
    (playingMode === 'xo' && !xoGame);

  return (
    <div className="min-h-screen w-full selection:bg-indigo-200 selection:text-indigo-900 dark:selection:bg-indigo-900 dark:selection:text-indigo-100">
      {isTitleVisible ? (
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
          onStartDailyChallenge={() =>
            void startNewPuzzle(dailySetup.operation, dailySetup.difficulty, true)
          }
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
          onOpenStats={() => {
            setStatsOpen(true);
            pushHistoryLayer('stats', 2);
          }}
          onResetTierHistory={() => void handleResetTierHistory()}
          savedGame={savedGame}
          dailyMeta={{
            dateStr: todayStr,
            operation: dailySetup.operation,
            difficulty: dailySetup.difficulty,
            completedResult: dailyCompletedResult,
          }}
          seenInSelectedTier={seenInSelectedTier}
          exhaustedMessage={exhaustedMessage}
          themeMode={settings.theme}
          onCycleTheme={handleCycleTheme}
          soundEnabled={settings.soundEnabled}
          onToggleSound={handleToggleSound}
          playerName={settings.playerName}
          savedPlayers={settings.savedPlayers ?? []}
          onSaveNewPlayer={handleSaveNewPlayer}
          onSelectPlayer={handleSelectSavedPlayer}
          onRemovePlayer={handleRemoveSavedPlayer}
          onOpenSettings={() => setPlayerAlertVisible(false)}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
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
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
        />
      ) : (
        <GamePlayView
          puzzle={puzzle!}
          inputs={inputs}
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
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
          showHeaderOfflineIcon={!isOnline && offlineBannerDismissed}
          onShowOfflineBanner={() => setOfflineBannerDismissed(false)}
        />
      )}

      <StatsModal
        open={statsOpen}
        onClose={() => {
          setStatsOpen(false);
          syncHistoryBackToDepth(1);
        }}
        onClearResults={() => void handleClearResults()}
        results={results}
        seenRecords={seenRecords}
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
