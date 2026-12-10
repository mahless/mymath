import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GamePlayView } from './components/GamePlayView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StatsModal } from './components/StatsModal';
import { TitleScreen } from './components/TitleScreen';
import {
  generateUniquePuzzle,
  getDailyOperationAndDifficulty,
  getTodayDateString,
} from './engine/generator';
import { DIFFICULTY_META, MAX_MISTAKES, calculatePuzzleScore } from './engine/scoring';
import { evaluatePuzzleProgress } from './engine/solver';
import type {
  CompletedGameResult,
  DifficultyLevel,
  OperationType,
  Puzzle,
  SavedGameState,
  SeenPuzzleRecord,
  UserSettings,
} from './engine/types';
import {
  DEFAULT_SETTINGS,
  clearAllHistory,
  clearSeenHistoryForTier,
  deleteActiveGame,
  getAllResults,
  getAllSeenRecords,
  getSeenContext,
  hasCompletedDaily,
  loadActiveGame,
  loadSettings,
  markSeenPuzzleCompleted,
  recordSeenPuzzle,
  saveActiveGame,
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
  const [selectedOperation, setSelectedOperation] = useState<OperationType>('add');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('beginner');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Active gameplay state
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [hintedIndices, setHintedIndices] = useState<Set<number>>(new Set());
  const [selectedCellIndex, setSelectedCellIndex] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsRemaining, setHintsRemaining] = useState(3);
  const [mistakes, setMistakes] = useState(0);
  const [victorySummary, setVictorySummary] = useState<{
    score: number;
    accuracy: number;
    elapsedSeconds: number;
  } | null>(null);

  // Persistence & metadata state
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(null);
  const [results, setResults] = useState<CompletedGameResult[]>([]);
  const [seenRecords, setSeenRecords] = useState<SeenPuzzleRecord[]>([]);
  const [statsOpen, setStatsOpen] = useState(false);
  const [exhaustedMessage, setExhaustedMessage] = useState<string | null>(null);
  const [exitToastVisible, setExitToastVisible] = useState(false);

  const todayStr = useMemo(() => getTodayDateString(), []);
  const dailySetup = useMemo(() => getDailyOperationAndDifficulty(todayStr), [todayStr]);
  const [dailyCompletedResult, setDailyCompletedResult] =
    useState<CompletedGameResult | null>(null);

  const prevCompletedEqsRef = useRef<Set<string>>(new Set());
  const prevErrorEqsRef = useRef<Set<string>>(new Set());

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
    setIsDark(dark);
    try {
      localStorage.setItem('mathcross_theme', mode);
    } catch {
      // ignore
    }
  }, []);

  const refreshLibraryData = useCallback(async () => {
    const [active, allRes, allSeen, dailyDone] = await Promise.all([
      loadActiveGame('current'),
      getAllResults(),
      getAllSeenRecords(),
      hasCompletedDaily(todayStr),
    ]);
    setSavedGame(active);
    setResults(allRes);
    setSeenRecords(allSeen);
    setDailyCompletedResult(dailyDone);
  }, [todayStr]);

  // Initial load from IndexedDB + ?autostart=1 support
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const loadedSettings = await loadSettings();
      if (cancelled) return;
      setSettings(loadedSettings);
      applyTheme(loadedSettings.theme);
      await refreshLibraryData();

      if (window.location.search.includes('autostart=1')) {
        void startNewPuzzle('add', 'beginner', false);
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

  const findFirstEmptyCell = (p: Puzzle, curInputs: Record<number, string>): number | null => {
    const empty = p.cells.find((c) => !c.given && (curInputs[c.index] ?? '') === '');
    if (empty) return empty.index;
    const firstEditable = p.cells.find((c) => !c.given);
    return firstEditable ? firstEditable.index : null;
  };

  const startNewPuzzle = useCallback(
    async (op: OperationType, diff: DifficultyLevel, isDaily: boolean) => {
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
    [pushHistoryLayer, refreshLibraryData, todayStr]
  );

  // Live timer during 'playing'
  useEffect(() => {
    if (screen !== 'playing' || !puzzle) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, puzzle]);

  // Persist active progress periodically & on inputs change
  useEffect(() => {
    if (!puzzle || screen !== 'playing' || puzzle.isDaily) return;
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
  }, [puzzle, inputs, hintedIndices, elapsedSeconds, mistakes, hintsRemaining, screen]);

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
    [refreshLibraryData, settings.soundEnabled]
  );

  // Track newly completed or errored equations when inputs change
  useEffect(() => {
    if (!puzzle || screen !== 'playing') return;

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
    progress,
    elapsedSeconds,
    mistakes,
    hintsRemaining,
    settings.instantVerify,
    settings.soundEnabled,
    handleVictory,
    refreshLibraryData,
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
        if (
          (e.key === 'Enter' || e.key === ' ') &&
          document.activeElement?.tagName !== 'BUTTON'
        ) {
          e.preventDefault();
          void startNewPuzzle(selectedOperation, selectedDifficulty, false);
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
          if (puzzle) {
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

      if (screen !== 'playing' || !puzzle) return;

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
    puzzle,
    selectedCellIndex,
    selectedOperation,
    selectedDifficulty,
    startNewPuzzle,
    handleDigit,
    handleBackspace,
    handleClearCell,
    handleUseHint,
  ]);

  const handleToggleTheme = () => {
    const nextTheme: UserSettings['theme'] = isDark ? 'light' : 'dark';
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

  const handleResumeSaved = () => {
    if (!savedGame) return;
    prevCompletedEqsRef.current = new Set();
    prevErrorEqsRef.current = new Set();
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

  return (
    <div className="min-h-screen w-full selection:bg-indigo-200 selection:text-indigo-900 dark:selection:bg-indigo-900 dark:selection:text-indigo-100">
      {screen === 'title' || !puzzle ? (
        <TitleScreen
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
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          soundEnabled={settings.soundEnabled}
          onToggleSound={handleToggleSound}
        />
      ) : (
        <GamePlayView
          puzzle={puzzle}
          inputs={inputs}
          selectedCellIndex={selectedCellIndex}
          hintedIndices={hintedIndices}
          elapsedSeconds={elapsedSeconds}
          hintsRemaining={hintsRemaining}
          mistakes={mistakes}
          instantVerify={settings.instantVerify}
          progress={progress}
          gameStatus={screen}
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
            void startNewPuzzle(puzzle.operation, puzzle.difficulty, false)
          }
          onExitToTitle={() => {
            setScreen('title');
            syncHistoryBackToDepth(1);
            void refreshLibraryData();
          }}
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
      />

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

      <OfflineIndicator />
    </div>
  );
}
