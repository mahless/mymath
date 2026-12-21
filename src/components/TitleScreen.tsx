import {
  AlertTriangle,
  Award,
  Bot,
  Calculator,
  Calendar,
  Check,
  Flame,
  Grid3x3,
  Hash,
  Play,
  Puzzle,
  RotateCcw,
  Settings,
  Users,
  WifiOff,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { CROSSWORD_DIFFICULTY_META } from '../engine/crossword';
import { DAILY_WORKOUT_STAGES } from '../engine/dailyWorkout';
import { DIFFICULTY_META, OPERATION_META, formatDuration } from '../engine/scoring';
import { SUDOKU_DIFFICULTY_CONFIGS } from '../engine/sudoku';
import { XO_DIFFICULTY_META, XO_SERIES_META, XO_VARIANT_META } from '../engine/xo';
import { SettingsModal } from './SettingsModal';
import type {
  DailyWorkoutSession,
  DifficultyLevel,
  HomeTabMode,
  OperationType,
  SavedCrosswordState,
  SavedGameState,
  SavedSudokuState,
  SavedXOState,
  ThemeMode,
  XODifficulty,
  XOGameConfig,
  XOMark,
  XOMode,
  XOSeriesFormat,
  XOVariant,
} from '../engine/types';

interface TitleScreenProps {
  activeTab: HomeTabMode;
  onSelectTab: (tab: HomeTabMode) => void;
  selectedOperation: OperationType;
  selectedDifficulty: DifficultyLevel;
  onSelectOperation: (op: OperationType) => void;
  onSelectDifficulty: (diff: DifficultyLevel) => void;
  onStartNewGame: () => void;
  onResumeGame: () => void;
  onDiscardSavedGame: () => void;
  selectedSudokuDifficulty: DifficultyLevel;
  onSelectSudokuDifficulty: (diff: DifficultyLevel) => void;
  onStartNewSudoku: () => void;
  onResumeSudoku: () => void;
  onDiscardSavedSudoku: () => void;
  savedSudoku: SavedSudokuState | null;
  seenSudokuInTier: number;
  xoConfig: XOGameConfig;
  onChangeXOConfig: (next: XOGameConfig) => void;
  onStartNewXO: () => void;
  onResumeXO: () => void;
  onDiscardSavedXO: () => void;
  savedXO: SavedXOState | null;
  selectedCrosswordDifficulty: DifficultyLevel;
  onSelectCrosswordDifficulty: (diff: DifficultyLevel) => void;
  onStartNewCrossword: () => void;
  onResumeCrossword: () => void;
  onDiscardSavedCrossword: () => void;
  savedCrossword: SavedCrosswordState | null;
  seenCrosswordInTier: number;
  crosswordExhaustedMessage: string | null;
  onResetCrosswordTierHistory: () => void;
  dailyWorkoutMeta: {
    dateStr: string;
    session: DailyWorkoutSession | null;
    badgesCount: number;
    currentStreak?: number;
  };
  onStartDailyWorkout: () => void;
  onOpenStats: () => void;
  onResetTierHistory: () => void;
  savedGame: SavedGameState | null;
  seenInSelectedTier: number;
  exhaustedMessage: string | null;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
  playerName: string;
  savedPlayers: string[];
  onSaveNewPlayer: (name: string) => void;
  onSelectPlayer: (name: string) => void;
  onRemovePlayer: (name: string) => void;
  onOpenSettings?: () => void;
  showHeaderOfflineIcon?: boolean;
  onShowOfflineBanner?: () => void;
}

const OPERATIONS: OperationType[] = ['add', 'sub', 'mul', 'div'];
const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  activeTab,
  onSelectTab,
  selectedOperation,
  selectedDifficulty,
  onSelectOperation,
  onSelectDifficulty,
  onStartNewGame,
  onResumeGame,
  onDiscardSavedGame,
  selectedSudokuDifficulty,
  onSelectSudokuDifficulty,
  onStartNewSudoku,
  onResumeSudoku,
  onDiscardSavedSudoku,
  savedSudoku,
  seenSudokuInTier,
  xoConfig,
  onChangeXOConfig,
  onStartNewXO,
  onResumeXO,
  onDiscardSavedXO,
  savedXO,
  selectedCrosswordDifficulty,
  onSelectCrosswordDifficulty,
  onStartNewCrossword,
  onResumeCrossword,
  onDiscardSavedCrossword,
  savedCrossword,
  seenCrosswordInTier,
  crosswordExhaustedMessage,
  onResetCrosswordTierHistory,
  dailyWorkoutMeta,
  onStartDailyWorkout,
  onOpenStats,
  onResetTierHistory,
  savedGame,
  seenInSelectedTier,
  exhaustedMessage,
  themeMode,
  onCycleTheme,
  soundEnabled,
  onToggleSound,
  hapticsEnabled,
  onToggleHaptics,
  playerName,
  savedPlayers,
  onSaveNewPlayer,
  onSelectPlayer,
  onRemovePlayer,
  onOpenSettings,
  showHeaderOfflineIcon = false,
  onShowOfflineBanner,
}) => {
  const diffMeta = DIFFICULTY_META[selectedDifficulty];
  const sudokuCfg = SUDOKU_DIFFICULTY_CONFIGS[selectedSudokuDifficulty];
  const crosswordMeta = CROSSWORD_DIFFICULTY_META[selectedCrosswordDifficulty];
  const xoVariantMeta = XO_VARIANT_META[xoConfig.variant];
  const xoDiffMeta = XO_DIFFICULTY_META[xoConfig.difficulty];

  const [settingsOpen, setSettingsOpen] = useState(false);

  const closeSettingsMenu = useCallback((syncHistory = true) => {
    setSettingsOpen(false);
    if (syncHistory && window.history.state?.view === 'settings_menu') {
      window.dispatchEvent(new CustomEvent('mathcross:ignore-next-pop'));
      window.history.back();
    }
  }, []);

  const toggleSettingsMenu = () => {
    if (settingsOpen) {
      closeSettingsMenu(true);
    } else {
      onOpenSettings?.();
      setSettingsOpen(true);
      const curDepth = (window.history.state as { mathcrossDepth?: number } | null)?.mathcrossDepth ?? 1;
      if (curDepth < 2) {
        window.history.pushState({ mathcrossDepth: 2, view: 'settings_menu' }, '');
      }
    }
  };

  useEffect(() => {
    const handleRemoteClose = () => setSettingsOpen(false);
    window.addEventListener('mathcross:close-settings-menu', handleRemoteClose);
    return () => window.removeEventListener('mathcross:close-settings-menu', handleRemoteClose);
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSettingsMenu(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen, closeSettingsMenu]);

  const savedFilledCount = savedGame
    ? savedGame.puzzle.cells.filter((c) => !c.given && (savedGame.inputs[c.index] ?? '') !== '').length
    : 0;
  const savedHiddenTotal = savedGame
    ? savedGame.puzzle.cells.filter((c) => !c.given).length
    : 0;

  return (
    <div className="min-h-screen w-full px-4 pt-3 pb-6 sm:px-6 sm:pt-5 lg:px-10 lg:py-6">
      <div className="mx-auto max-w-5xl">
        {/* Sticky Game Utility Header with Thin Glowing Colored Frame */}
        <div
          data-testid="title-header-frame"
          className="sticky top-3 z-30 mb-5 rounded-[20px] bg-gradient-to-br from-indigo-500 via-sky-400 to-teal-400 p-[1px] shadow-[0_0_20px_rgba(79,70,229,0.22),0_0_8px_rgba(20,184,166,0.16)] dark:from-indigo-400 dark:via-sky-400 dark:to-teal-300 dark:shadow-[0_0_24px_rgba(99,102,241,0.35),0_0_12px_rgba(45,212,191,0.24)] sm:top-4 sm:mb-6 sm:rounded-3xl"
        >
          <header className="flex items-center justify-between gap-3 rounded-[19px] bg-white/95 px-4 py-3.5 backdrop-blur-md dark:bg-slate-900/95 sm:gap-4 sm:rounded-[23px] sm:px-6 sm:py-4">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
              <svg
                viewBox="0 0 44 44"
                className="h-11 w-11 shrink-0 sm:h-14 sm:w-14"
                aria-hidden="true"
              >
                <rect width="44" height="44" rx="12" className="fill-indigo-600 dark:fill-indigo-500" />
                <rect x="7" y="18" width="8" height="8" rx="2" fill="#FFFFFF" opacity="0.95" />
                <rect x="18" y="18" width="8" height="8" rx="2" fill="#F59E0B" />
                <rect x="29" y="18" width="8" height="8" rx="2" fill="#FFFFFF" opacity="0.95" />
                <rect x="18" y="7" width="8" height="8" rx="2" fill="#FFFFFF" opacity="0.82" />
                <rect x="18" y="29" width="8" height="8" rx="2" fill="#14B8A6" />
              </svg>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-[30px]">
                  ألعاب العقل
                </h1>
                <p className="text-[13px] leading-snug text-slate-500 dark:text-slate-400 sm:text-xs">
                  ألغاز و ألعاب كلاسيكيه لتنشيط الذهن
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {showHeaderOfflineIcon && (
                <button
                  type="button"
                  data-testid="header-offline-icon"
                  onClick={onShowOfflineBanner}
                  title="وضع عدم الاتصال"
                  aria-label="وضع عدم الاتصال"
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-amber-300/80 bg-amber-50/90 text-amber-700 transition hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-950/60 dark:text-amber-300 sm:min-h-[50px] sm:min-w-[50px]"
                >
                  <WifiOff className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                </button>
              )}
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  data-testid="settings-btn"
                  onClick={toggleSettingsMenu}
                  aria-label="الإعدادات"
                  aria-expanded={settingsOpen}
                  aria-haspopup="dialog"
                  className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition sm:min-h-[50px] sm:min-w-[50px] ${
                    settingsOpen
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/70 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Settings className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
                {playerName.trim() && (
                  <span
                    data-testid="header-player-name"
                    className="mt-1 max-w-[96px] truncate text-center text-[13px] font-bold leading-tight text-indigo-700 dark:text-indigo-300 sm:max-w-[125px]"
                  >
                    <bdi>{playerName.trim()}</bdi>
                  </span>
                )}
              </div>
            </div>
          </header>
        </div>

        {/* Unified Daily Mind Workout Banner with 0.5px Orbiting Gradient Frame & Synchronized Gradient Glow */}
        <section
          aria-label="التمرين اليومي الشامل"
          data-testid="daily-workout-card"
          className="relative isolate mb-5 sm:mb-6"
        >
          {/* Synchronized Ambient Glow matching the orbiting border gradient */}
          <div
            aria-hidden="true"
            data-testid="daily-workout-orbit-glow"
            className="pointer-events-none absolute inset-0 -z-10 opacity-60 blur-[6px] dark:opacity-75"
          >
            <div className="relative h-full w-full overflow-hidden rounded-3xl">
              <div className="daily-orbit-gradient animate-daily-orbit absolute left-1/2 top-1/2 aspect-square w-[150%]" />
            </div>
          </div>

          {/* Crisp 0.5px Orbiting Gradient Frame */}
          <div
            data-testid="daily-workout-frame"
            className="relative overflow-hidden rounded-3xl p-[0.5px]"
          >
            <div
              aria-hidden="true"
              data-testid="daily-workout-orbit-ring"
              className="daily-orbit-gradient animate-daily-orbit pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[150%]"
            />
            <div className="relative z-10 rounded-[23.5px] bg-white p-4 dark:bg-slate-900 sm:px-6 sm:py-4">
              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>تحدي العقل اليومي</span>
                {dailyWorkoutMeta.badgesCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      data-testid="daily-badges-count"
                      className="inline-flex items-center gap-1 font-num text-amber-800 dark:text-amber-300"
                    >
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {dailyWorkoutMeta.badgesCount === 1
                          ? 'شارة واحدة'
                          : dailyWorkoutMeta.badgesCount === 2
                            ? 'شارتان'
                            : dailyWorkoutMeta.badgesCount <= 10
                              ? `${dailyWorkoutMeta.badgesCount} شارات`
                              : `${dailyWorkoutMeta.badgesCount} شارة`}
                      </span>
                    </span>
                  </>
                )}
                {(dailyWorkoutMeta.currentStreak ?? 0) >= 2 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      data-testid="daily-streak-count"
                      className="inline-flex items-center gap-1 font-num text-orange-700 dark:text-orange-300"
                    >
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>سلسلة {dailyWorkoutMeta.currentStreak} أيام</span>
                    </span>
                  </>
                )}
              </div>

              <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                التمرين اليومي الشامل
              </h2>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                {DAILY_WORKOUT_STAGES.map((st, i) => {
                  const done = dailyWorkoutMeta.session?.completedStages.some(
                    (cs) => cs.stage === st.stage
                  );
                  return (
                    <React.Fragment key={st.stage}>
                      {i > 0 && (
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 ${
                          done ? 'font-semibold text-teal-700 dark:text-teal-300' : ''
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span className="font-num">{st.stage}.</span>
                        <span>{st.shortLabelAr}</span>
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            <div className="shrink-0">
              {dailyWorkoutMeta.session?.status === 'completed' ? (
                <div
                  data-testid="daily-workout-completed-summary"
                  className="flex items-center gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/80 px-4 py-2.5 text-xs text-teal-900 dark:border-teal-800/50 dark:bg-teal-950/40 dark:text-teal-200"
                >
                  <Award className="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
                  <div>
                    <p className="font-bold">تم نيل شارة اليوم</p>
                    <p className="mt-0.5 font-num opacity-90">
                      {dailyWorkoutMeta.session.totalScore} نقطة ·{' '}
                      {formatDuration(dailyWorkoutMeta.session.totalElapsedSeconds)} ·{' '}
                      {dailyWorkoutMeta.session.avgAccuracy}%
                    </p>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="daily-workout-btn"
                  onClick={onStartDailyWorkout}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50/90 px-5 py-2.5 text-sm font-bold text-amber-900 transition hover:bg-amber-100 active:scale-[0.99] dark:border-amber-600/50 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/80 sm:w-auto whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>
                    {dailyWorkoutMeta.session &&
                    dailyWorkoutMeta.session.completedStages.length > 0
                      ? `متابعة المرحلة ${dailyWorkoutMeta.session.currentStage} من 3`
                      : 'ابدأ التمرين اليومي'}
                  </span>
                </button>
              )}
            </div>
          </div>
          </div>
          </div>
        </section>

        {/* Game Mode Tabs Below Daily Challenge (Icons + Framed Buttons, Glowing Frame for Selected) */}
        <div
          role="tablist"
          aria-label="اختيار نمط اللعبة"
          className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-slate-100/90 p-1.5 dark:border-slate-800 dark:bg-slate-800/80 sm:mb-6 sm:grid-cols-4 sm:gap-2"
        >
          <button
            type="button"
            role="tab"
            data-testid="tab-mathcross"
            aria-selected={activeTab === 'mathcross'}
            onClick={() => onSelectTab('mathcross')}
            className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold whitespace-nowrap transition active:scale-[0.99] sm:gap-2 sm:px-3 sm:text-sm lg:text-base ${
              activeTab === 'mathcross'
                ? 'border-indigo-700/85 bg-white text-indigo-700 shadow-[0_0_12px_rgba(67,56,202,0.35)] dark:border-indigo-300/85 dark:bg-slate-900 dark:text-indigo-300 dark:shadow-[0_0_14px_rgba(165,180,252,0.4)]'
                : 'border-slate-200/90 bg-white/80 text-slate-700 hover:border-indigo-300 hover:bg-white hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900/65 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>ألغاز حسابيه</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-sudoku"
            aria-selected={activeTab === 'sudoku'}
            onClick={() => onSelectTab('sudoku')}
            className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold whitespace-nowrap transition active:scale-[0.99] sm:gap-2 sm:px-3 sm:text-sm lg:text-base ${
              activeTab === 'sudoku'
                ? 'border-indigo-700/85 bg-white text-indigo-700 shadow-[0_0_12px_rgba(67,56,202,0.35)] dark:border-indigo-300/85 dark:bg-slate-900 dark:text-indigo-300 dark:shadow-[0_0_14px_rgba(165,180,252,0.4)]'
                : 'border-slate-200/90 bg-white/80 text-slate-700 hover:border-indigo-300 hover:bg-white hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900/65 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Grid3x3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>سودوكو</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-xo"
            aria-selected={activeTab === 'xo'}
            onClick={() => onSelectTab('xo')}
            className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold whitespace-nowrap transition active:scale-[0.99] sm:gap-2 sm:px-3 sm:text-sm lg:text-base ${
              activeTab === 'xo'
                ? 'border-indigo-700/85 bg-white text-indigo-700 shadow-[0_0_12px_rgba(67,56,202,0.35)] dark:border-indigo-300/85 dark:bg-slate-900 dark:text-indigo-300 dark:shadow-[0_0_14px_rgba(165,180,252,0.4)]'
                : 'border-slate-200/90 bg-white/80 text-slate-700 hover:border-indigo-300 hover:bg-white hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900/65 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Hash className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span dir="ltr">X.O</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-crossword"
            aria-selected={activeTab === 'crossword'}
            onClick={() => onSelectTab('crossword')}
            className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold whitespace-nowrap transition active:scale-[0.99] sm:gap-2 sm:px-3 sm:text-sm lg:text-base ${
              activeTab === 'crossword'
                ? 'border-indigo-700/85 bg-white text-indigo-700 shadow-[0_0_12px_rgba(67,56,202,0.35)] dark:border-indigo-300/85 dark:bg-slate-900 dark:text-indigo-300 dark:shadow-[0_0_14px_rgba(165,180,252,0.4)]'
                : 'border-slate-200/90 bg-white/80 text-slate-700 hover:border-indigo-300 hover:bg-white hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900/65 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Puzzle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>كلمات متقاطعة</span>
          </button>
        </div>

        {/* Main Responsive Two-Column Studio */}
        {activeTab === 'mathcross' ? (
        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Setup & Start Column */}
          <section
            aria-label="إعداد اللغز الجديد"
            className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7 lg:col-span-7"
          >
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                اختر العملية الحسابية
              </h2>
            </div>

            {/* 4 Operations Grid */}
            <div data-testid="operations-grid" className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
              {OPERATIONS.map((op) => {
                const meta = OPERATION_META[op];
                const active = selectedOperation === op;
                return (
                  <button
                    key={op}
                    type="button"
                    data-testid={`op-${op}`}
                    onClick={() => onSelectOperation(op)}
                    aria-pressed={active}
                    className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl border bg-indigo-50/70 px-1 py-2 transition active:scale-[0.98] dark:bg-indigo-950/60 sm:gap-1.5 sm:px-3 ${
                      active
                        ? 'border-indigo-600 text-indigo-700 shadow-xs dark:border-indigo-400 dark:text-indigo-300'
                        : 'border-slate-200/90 text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-700'
                    }`}
                  >
                    <span className="font-num text-sm sm:text-base font-bold leading-none">
                      {meta.symbol}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                      {meta.labelAr}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 5 Difficulty Levels */}
            <div className="mt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  مستوى الصعوبة
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-num">
                  {seenInSelectedTier > 0
                    ? `شوهدت ${seenInSelectedTier} ألغاز في هذا المستوى`
                    : 'سجل جديد بالكامل'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="مستوى الصعوبة"
                className="mt-3 grid grid-cols-5 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
              >
                {DIFFICULTIES.map((diff) => {
                  const meta = DIFFICULTY_META[diff];
                  const active = selectedDifficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      data-testid={`diff-${diff}`}
                      onClick={() => onSelectDifficulty(diff)}
                      role="radio"
                      aria-checked={active}
                      className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold transition whitespace-nowrap sm:text-sm ${
                        active
                          ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {meta.labelAr}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                {diffMeta.labelAr} · {diffMeta.subtitleAr}
              </p>
            </div>

            {/* Exhaustion Alert if pattern space in local history was depleted */}
            {exhaustedMessage && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="flex-1">
                    <p className="font-semibold">تنبيه استنفاد الألغاز غير المكررة</p>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">{exhaustedMessage}</p>
                    <button
                      type="button"
                      onClick={onResetTierHistory}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>إعادة تصفير سجل هذا المستوى</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Primary Start CTA */}
            <div className="mt-6">
              <button
                type="button"
                data-start="true"
                data-testid="start-game-btn"
                onClick={onStartNewGame}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ لغزًا جديدًا</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume + Daily Challenge + How to Play */}
          <aside className="space-y-4 lg:col-span-5">
            {/* Resume In-Progress Puzzle */}
            {savedGame && (
              <div
                data-testid="resume-card"
                className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-800/60 dark:bg-indigo-950/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      لغز قيد التقدم
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {OPERATION_META[savedGame.puzzle.operation].labelAr} ·{' '}
                      {DIFFICULTY_META[savedGame.puzzle.difficulty].labelAr}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-num">
                      {savedFilledCount} / {savedHiddenTotal} خانات ·{' '}
                      {formatDuration(savedGame.elapsedSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDiscardSavedGame}
                    aria-label="إلغاء اللغز المحفوظ"
                    className="min-h-[40px] rounded-xl px-2.5 text-xs font-medium text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-game-btn"
                  onClick={onResumeGame}
                  className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال اللغز</span>
                </button>
              </div>
            )}

            {/* Minimal Visual Rule Primer */}
            <div className="rounded-3xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                طريقة التفكير في الشبكة
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <li>
                  • كل ثلاث خانات متصلة أفقيًا (من اليسار لليمين) أو رأسيًا (من الأعلى للأسفل)
                  تمثل عملية واحدة: رقم أول، رقم ثانٍ، ثم الناتج.
                </li>
                <li>
                  • السهم الصغير يوضح الانتقال نحو خانة الناتج، والأرقام المشتركة تربط المعادلات
                  الأفقية بالرأسية.
                </li>
                <li>
                  • كل لغز له حل وحيد ولا يتكرر أبدًا مع الألغاز المحفوظة في سجلك الشخصي.
                </li>
              </ul>
            </div>
          </aside>
        </main>
        ) : activeTab === 'sudoku' ? (
        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Sudoku Setup Column */}
          <section
            aria-label="إعداد لغز سودوكو الجديد"
            className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7 lg:col-span-7"
          >
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                لعبة السودوكو الذهنية
              </h2>
            </div>

            {/* Difficulty Levels */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  مستوى الصعوبة
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-num">
                  {seenSudokuInTier > 0
                    ? `شوهدت ${seenSudokuInTier} ألغاز في هذا المستوى`
                    : 'سجل جديد بالكامل'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="مستوى صعوبة سودوكو"
                className="mt-3 grid grid-cols-5 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
              >
                {DIFFICULTIES.map((diff) => {
                  const cfg = SUDOKU_DIFFICULTY_CONFIGS[diff];
                  const active = selectedSudokuDifficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      data-testid={`sudoku-diff-${diff}`}
                      onClick={() => onSelectSudokuDifficulty(diff)}
                      role="radio"
                      aria-checked={active}
                      className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold transition whitespace-nowrap sm:text-sm ${
                        active
                          ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {cfg.labelAr}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 font-num">
                {sudokuCfg.labelAr} · {sudokuCfg.subtitleAr}
              </p>
            </div>

            {/* Clean Grid Size & Density Breakdown (Unboxed typography, no pills) */}
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">حجم الشبكة</p>
                <p
                  data-testid="sudoku-spec-size"
                  className="mt-1 font-num text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  {sudokuCfg.size}×{sudokuCfg.size}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">الأرقام الظاهرة</p>
                <p
                  data-testid="sudoku-spec-given"
                  className="mt-1 font-num text-lg font-bold text-indigo-600 dark:text-indigo-400"
                >
                  {sudokuCfg.givenCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">الخانات المخفية</p>
                <p
                  data-testid="sudoku-spec-hidden"
                  className="mt-1 font-num text-lg font-bold text-teal-600 dark:text-teal-400"
                >
                  {sudokuCfg.size * sudokuCfg.size - sudokuCfg.givenCount}
                </p>
              </div>
            </div>

            {/* Primary Start Sudoku CTA */}
            <div className="mt-6">
              <button
                type="button"
                data-start="true"
                data-testid="start-sudoku-btn"
                onClick={onStartNewSudoku}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ لغز سودوكو</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume Saved Sudoku + Rules */}
          <aside className="space-y-4 lg:col-span-5">
            {savedSudoku && (
              <div
                data-testid="resume-sudoku-card"
                className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-800/60 dark:bg-indigo-950/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      سودوكو قيد التقدم
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      سودوكو {savedSudoku.puzzle.size}×{savedSudoku.puzzle.size} ·{' '}
                      {SUDOKU_DIFFICULTY_CONFIGS[savedSudoku.puzzle.difficulty].labelAr}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-num">
                      {
                        savedSudoku.puzzle.cells.filter(
                          (c) => !c.given && typeof savedSudoku.inputs[c.index] === 'number'
                        ).length
                      }{' '}
                      / {savedSudoku.puzzle.cells.filter((c) => !c.given).length} خانات ·{' '}
                      {formatDuration(savedSudoku.elapsedSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDiscardSavedSudoku}
                    aria-label="إلغاء لغز السودوكو المحفوظ"
                    className="min-h-[40px] rounded-xl px-2.5 text-xs font-medium text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-sudoku-btn"
                  onClick={onResumeSudoku}
                  className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال السودوكو</span>
                </button>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                طريقة اللعب في سودوكو
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <li>
                  • املأ الخانات الفارغة بالأرقام من 1 إلى {sudokuCfg.size} دون تكرار في أي صف أو
                  عمود أو مربع فرعي.
                </li>
                <li>
                  • عند اكتمال أي صف أو عمود بشكل صحيح تتحول خاناته إلى اللون الأخضر الخفيف تلقائيًا.
                </li>
                <li>
                  • لديك ثلاثة قلوب في كل لغز، وتنتهي الجولة بعد ثلاثة أخطاء.
                </li>
              </ul>
            </div>
          </aside>
        </main>
        ) : activeTab === 'xo' ? (
        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary X.O Setup Column */}
          <section
            aria-label="إعداد لعبة X.O"
            className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7 lg:col-span-7"
          >
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                لعبة X.O الذكية
              </h2>
            </div>

            {/* Opponent Mode (Matches Operation Buttons Style) */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'ai', label: 'ضد Ai', Icon: Bot },
                  { id: 'pvp', label: 'لاعب ضد لاعب', Icon: Users },
                ] as { id: XOMode; label: string; Icon: typeof Bot }[]
              ).map(({ id, label, Icon }) => {
                const active = xoConfig.mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`xo-mode-${id}`}
                    onClick={() => onChangeXOConfig({ ...xoConfig, mode: id })}
                    aria-pressed={active}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border bg-indigo-50/70 px-3 py-2 text-xs font-semibold transition active:scale-[0.98] dark:bg-indigo-950/60 sm:text-sm ${
                      active
                        ? 'border-indigo-600 text-indigo-700 shadow-xs dark:border-indigo-400 dark:text-indigo-300'
                        : 'border-slate-200/90 text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-700'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Variant Selector */}
            <div className="mt-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">نوع الشبكة</h3>
              <div
                role="radiogroup"
                aria-label="نوع شبكة X.O"
                className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
              >
                {(['classic3', 'infinity3', 'classic4'] as XOVariant[]).map((variant) => {
                  const meta = XO_VARIANT_META[variant];
                  const active = xoConfig.variant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      data-testid={`xo-variant-${variant}`}
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeXOConfig({ ...xoConfig, variant })}
                      className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold transition whitespace-nowrap sm:text-sm ${
                        active
                          ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {meta.labelAr}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                {xoVariantMeta.labelAr} · {xoVariantMeta.subtitleAr}
              </p>
            </div>

            {/* AI Difficulty + Player Mark */}
            {xoConfig.mode === 'ai' && (
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    مستوى الذكاء الاصطناعي
                  </h3>
                  <div
                    role="radiogroup"
                    aria-label="مستوى الذكاء الاصطناعي"
                    className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
                  >
                    {(['easy', 'medium', 'expert'] as XODifficulty[]).map((diff) => {
                      const active = xoConfig.difficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          data-testid={`xo-diff-${diff}`}
                          role="radio"
                          aria-checked={active}
                          onClick={() => onChangeXOConfig({ ...xoConfig, difficulty: diff })}
                          className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                            active
                              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                          }`}
                        >
                          {XO_DIFFICULTY_META[diff].labelAr}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                    {xoDiffMeta.subtitleAr}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    اختر رمزك
                  </h3>
                  <div
                    role="radiogroup"
                    aria-label="اختيار رمز اللاعب"
                    className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
                  >
                    {(['X', 'O'] as XOMark[]).map((mark) => {
                      const active = xoConfig.playerMark === mark;
                      return (
                        <button
                          key={mark}
                          type="button"
                          data-testid={`xo-mark-${mark}`}
                          role="radio"
                          aria-checked={active}
                          onClick={() => onChangeXOConfig({ ...xoConfig, playerMark: mark })}
                          className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                            active
                              ? mark === 'X'
                                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                                : 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-300'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                          }`}
                        >
                          {mark === 'X' ? 'العب بـ X' : 'العب بـ O'}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                    {xoConfig.playerMark === 'X' ? 'تبدأ النقلة الأولى' : 'يبدأ الذكاء أولًا'}
                  </p>
                </div>
              </div>
            )}

            {/* Series Format */}
            <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">نظام الجولات</h3>
              <div
                role="radiogroup"
                aria-label="نظام جولات X.O"
                className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
              >
                {(['open', 'bo3', 'bo5'] as XOSeriesFormat[]).map((series) => {
                  const active = xoConfig.seriesFormat === series;
                  return (
                    <button
                      key={series}
                      type="button"
                      data-testid={`xo-series-${series}`}
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeXOConfig({ ...xoConfig, seriesFormat: series })}
                      className={`min-h-[40px] rounded-xl px-2 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                        active
                          ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {XO_SERIES_META[series].labelAr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Start X.O CTA */}
            <div className="mt-6">
              <button
                type="button"
                data-start="true"
                data-testid="start-xo-btn"
                onClick={onStartNewXO}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ لعبة X.O</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume Saved X.O + Guide */}
          <aside className="space-y-4 lg:col-span-5">
            {savedXO && (
              <div
                data-testid="resume-xo-card"
                className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-800/60 dark:bg-indigo-950/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      مباراة X.O قيد التقدم
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {XO_VARIANT_META[savedXO.config.variant].labelAr} ·{' '}
                      {savedXO.config.mode === 'ai'
                        ? `ضد Ai (${XO_DIFFICULTY_META[savedXO.config.difficulty].labelAr})`
                        : 'لاعب ضد لاعب'}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-num">
                      الجولة {savedXO.scoreboard.roundNumber} · X {savedXO.scoreboard.xWins} -{' '}
                      {savedXO.scoreboard.oWins} O · {formatDuration(savedXO.elapsedSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDiscardSavedXO}
                    aria-label="إلغاء مباراة X.O المحفوظة"
                    className="min-h-[40px] rounded-xl px-2.5 text-xs font-medium text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-xo-btn"
                  onClick={onResumeXO}
                  className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال المباراة</span>
                </button>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                مميزات لعبة X.O
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <li>
                  • وضع <strong>لا نهائي 3×3</strong> يمنع التعادل نهائيًا عبر اختيار إحدى قطعك الثلاث
                  لنقلها إلى مربع فارغ.
                </li>
                <li>
                  • وضع <strong>استراتيجي 4×4</strong> يرفع التحدي لتكوين 4 رموز متتالية.
                </li>
                <li>
                  • ميزة الاقتراح الذكي والتراجع الفوري، مع تمييز خط الفوز باللون الأخضر الخفيف.
                </li>
              </ul>
            </div>
          </aside>
        </main>
        ) : (
        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Arabic Crossword Setup Column */}
          <section
            aria-label="إعداد شبكة الكلمات المتقاطعة"
            className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7 lg:col-span-7"
          >
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                كلمات متقاطعة عربية كلاسيكية
              </h2>
            </div>

            {/* 5 Difficulty Levels */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  مستوى الصعوبة
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-num">
                  {seenCrosswordInTier > 0
                    ? `شوهدت ${seenCrosswordInTier} شبكات في هذا المستوى`
                    : 'سجل جديد بالكامل'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="مستوى صعوبة الكلمات المتقاطعة"
                className="mt-3 grid grid-cols-5 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80"
              >
                {DIFFICULTIES.map((diff) => {
                  const meta = CROSSWORD_DIFFICULTY_META[diff];
                  const active = selectedCrosswordDifficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      data-testid={`crossword-diff-${diff}`}
                      onClick={() => onSelectCrosswordDifficulty(diff)}
                      role="radio"
                      aria-checked={active}
                      className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold transition whitespace-nowrap sm:text-sm ${
                        active
                          ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {meta.labelAr}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 font-num">
                {crosswordMeta.labelAr} · {crosswordMeta.subtitleAr}
              </p>
            </div>

            {/* Crossword Spec Summary */}
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">التلميحات المتاحة</p>
                <p className="mt-1 font-num text-lg font-bold text-indigo-600 dark:text-indigo-400">
                  {crosswordMeta.hintAllowance}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">التقاطعات الدنيا</p>
                <p className="mt-1 font-num text-lg font-bold text-slate-900 dark:text-slate-100">
                  {crosswordMeta.minIntersections}+
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">مضاعف النقاط</p>
                <p className="mt-1 font-num text-lg font-bold text-teal-600 dark:text-teal-400">
                  ×{crosswordMeta.multiplier}
                </p>
              </div>
            </div>

            {crosswordExhaustedMessage && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="flex-1">
                    <p className="font-semibold">تنبيه استنفاد الشبكات غير المكررة</p>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">
                      {crosswordExhaustedMessage}
                    </p>
                    <button
                      type="button"
                      onClick={onResetCrosswordTierHistory}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>إعادة تصفير سجل هذا المستوى</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Primary Start Crossword CTA */}
            <div className="mt-6">
              <button
                type="button"
                data-start="true"
                data-testid="start-crossword-btn"
                onClick={onStartNewCrossword}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ كلمات متقاطعة</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume Saved Crossword + Daily Crossword Challenge + Guide */}
          <aside className="space-y-4 lg:col-span-5">
            {savedCrossword && (
              <div
                data-testid="resume-crossword-card"
                className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-800/60 dark:bg-indigo-950/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      شبكة كلمات متقاطعة قيد التقدم
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {savedCrossword.puzzle.rows}×{savedCrossword.puzzle.cols} ·{' '}
                      {CROSSWORD_DIFFICULTY_META[savedCrossword.puzzle.difficulty].labelAr}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-num">
                      {
                        savedCrossword.puzzle.cells.filter(
                          (c) => !c.isBlack && (savedCrossword.inputs[c.index] ?? '') !== ''
                        ).length
                      }{' '}
                      / {savedCrossword.puzzle.cells.filter((c) => !c.isBlack).length} حرف ·{' '}
                      {formatDuration(savedCrossword.elapsedSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDiscardSavedCrossword}
                    aria-label="إلغاء شبكة الكلمات المتقاطعة المحفوظة"
                    className="min-h-[40px] rounded-xl px-2.5 text-xs font-medium text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-crossword-btn"
                  onClick={onResumeCrossword}
                  className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال الشبكة</span>
                </button>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                طريقة اللعب في الكلمات المتقاطعة
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <li>
                  • اضغط على أي خانة بيضاء أو اختر السؤال من القائمة ليتم تمييز حروف الكلمة كاملة.
                </li>
                <li>
                  • انقر مرة أخرى على خانة التقاطع أو زر «تبديل» للتغيير بين الاتجاه الأفقي والرأسي.
                </li>
                <li>
                  • تُوحّد لوحة المفاتيح الحروف المتشابهة (ا/أ/إ/آ، ه/ة، ي/ى، ء/ئ/ؤ) وتكتبها تلقائيًا بشكلها الصحيح.
                </li>
                <li>
                  • جميع المفردات عربية فصحى ومضبوطة، مع حفظ بصمة كل شبكة محليًا لمنع التكرار.
                </li>
              </ul>
            </div>
          </aside>
        </main>
        )}
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => closeSettingsMenu(true)}
        playerName={playerName}
        savedPlayers={savedPlayers}
        onSaveNewPlayer={onSaveNewPlayer}
        onSelectPlayer={onSelectPlayer}
        onRemovePlayer={onRemovePlayer}
        onOpenStats={() => {
          closeSettingsMenu(false);
          onOpenStats();
        }}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        hapticsEnabled={hapticsEnabled}
        onToggleHaptics={onToggleHaptics}
        themeMode={themeMode}
        onCycleTheme={onCycleTheme}
      />
    </div>
  );
};
