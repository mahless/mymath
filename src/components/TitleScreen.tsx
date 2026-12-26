import {
  AlertTriangle,
  Award,
  Bot,
  Calendar,
  Check,
  ChevronDown,
  Flame,
  Globe,
  Loader2,
  Play,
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
import { normalizeRoomCode } from '../engine/xoOnline';
import {
  AppLogoIcon,
  CrosswordGameIcon,
  MathGameIcon,
  SudokuGameIcon,
  XOGameIcon,
} from './GameIcons';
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
  onlineBusy: boolean;
  onlineError: string | null;
  initialJoinCode?: string;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: (code: string) => void;
  onClearOnlineError?: () => void;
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
  onlineBusy,
  onlineError,
  initialJoinCode = '',
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onClearOnlineError,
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
  const [xoVariantOpen, setXOVariantOpen] = useState(false);
  const [xoDiffOpen, setXODiffOpen] = useState(false);
  const [xoSeriesOpen, setXOSeriesOpen] = useState(false);
  const [joinCode, setJoinCode] = useState(initialJoinCode);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(normalizeRoomCode(initialJoinCode));
    }
  }, [initialJoinCode]);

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
    <div className="animate-screen-enter min-h-screen w-full px-4 pt-3 pb-8 sm:px-6 sm:pt-5 lg:px-10 lg:py-6">
      <div className="mx-auto max-w-5xl">
        {/* Sticky Tactile Cartoon Header */}
        <div
          data-testid="title-header-frame"
          className="sticky top-3 z-30 mb-5 sm:top-4 sm:mb-6"
        >
          <header className="gheader flex items-center justify-between gap-3 px-3.5 py-2.5 sm:gap-4 sm:px-5 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              <AppLogoIcon className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
              <div className="min-w-0">
                <h1 className="font-game truncate text-2xl font-extrabold leading-tight tracking-tight text-[#1E293B] dark:text-white sm:text-[32px]">
                  ألعاب العقل
                </h1>
                <p className="truncate text-[13px] font-medium leading-snug text-[#52627A] dark:text-[#9EB0CE] sm:text-xs">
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
                  className="gbtn gbtn-soft-amber flex min-h-[46px] min-w-[46px] items-center justify-center rounded-2xl sm:min-h-[50px] sm:min-w-[50px]"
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
                  className={`gbtn flex min-h-[46px] min-w-[46px] items-center justify-center rounded-2xl sm:min-h-[50px] sm:min-w-[50px] ${
                    settingsOpen ? 'gbtn-blue' : 'gbtn-surface'
                  }`}
                >
                  <Settings className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
                {playerName.trim() && (
                  <span
                    data-testid="header-player-name"
                    className="mt-1 max-w-[96px] truncate text-center text-[13px] font-bold leading-tight text-[#3B5BDB] dark:text-[#8DA4FF] sm:max-w-[125px]"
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

          {/* Crisp Rotating Orbiting Frame */}
          <div
            data-testid="daily-workout-frame"
            className="relative overflow-hidden rounded-[26px] p-[2px] shadow-[0_5px_0_rgba(30,41,59,0.12)] dark:shadow-[0_5px_0_rgba(4,9,20,0.65)]"
          >
            <div
              aria-hidden="true"
              data-testid="daily-workout-orbit-ring"
              className="daily-orbit-gradient animate-daily-orbit pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[150%]"
            />
            <div className="relative z-10 rounded-[24px] bg-white p-4 dark:bg-[#172136] sm:px-6 sm:py-4">
              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="font-game flex flex-wrap items-center gap-2 text-sm font-extrabold text-[#B45309] dark:text-[#FBBF24]">
                <Calendar className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                <span>تحدي العقل اليومي</span>
                {dailyWorkoutMeta.badgesCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      data-testid="daily-badges-count"
                      className="inline-flex items-center gap-1 font-num text-[#92400E] dark:text-[#FCD34D]"
                    >
                      <Award className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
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
                      className="inline-flex items-center gap-1 font-num text-[#B45309] dark:text-[#FBBF24]"
                    >
                      <Flame className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                      <span>سلسلة {dailyWorkoutMeta.currentStreak} أيام</span>
                    </span>
                  </>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-medium text-[#52627A] dark:text-[#9EB0CE] sm:text-[13px]">
                {DAILY_WORKOUT_STAGES.map((st, i) => {
                  const done = dailyWorkoutMeta.session?.completedStages.some(
                    (cs) => cs.stage === st.stage
                  );
                  return (
                    <React.Fragment key={st.stage}>
                      {i > 0 && (
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-0.5 ${
                          done ? 'font-bold text-[#0F766E] dark:text-[#2DD4BF]' : ''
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
                  className="flex items-center gap-3 rounded-2xl border-2 border-[#14B8A6] bg-[#E6FAF7] px-4 py-2.5 text-xs text-[#0F766E] shadow-[0_3px_0_rgba(15,118,110,0.22)] dark:bg-[#14B8A6]/20 dark:text-[#5EEAD4]"
                >
                  <Award className="h-5 w-5 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                  <div>
                    <p className="font-game font-extrabold">تم نيل شارة اليوم</p>
                    <p className="mt-0.5 font-num font-semibold opacity-90">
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
                  className="gbtn gbtn-amber flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold whitespace-nowrap sm:w-auto sm:text-base"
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

        {/* 4 Tactile Cartoon Game Selection Buttons (each with its signature icon color) */}
        <div
          role="tablist"
          aria-label="اختيار نمط اللعبة"
          className="mb-5 grid grid-cols-2 gap-2.5 sm:mb-6 sm:grid-cols-4 sm:gap-3"
        >
          <button
            type="button"
            role="tab"
            data-testid="tab-mathcross"
            aria-selected={activeTab === 'mathcross'}
            onClick={() => onSelectTab('mathcross')}
            className={`gtab flex min-h-[64px] items-center justify-center gap-2 px-3 py-2.5 text-sm font-extrabold whitespace-nowrap sm:min-h-[72px] sm:flex-col sm:gap-1.5 sm:text-base ${
              activeTab === 'mathcross'
                ? 'gbtn-blue -translate-y-0.5'
                : 'border-[#CBD5E1] bg-white text-[#1E293B] shadow-[0_4px_0_#C2CEE0] hover:border-[#3B5BDB]/60 hover:bg-[#EEF2FF]/60 dark:border-[#2C3D5E] dark:bg-[#172136] dark:text-[#F8FAFC] dark:shadow-[0_4px_0_#0A101E] dark:hover:border-[#5C7CFA]/60 dark:hover:bg-[#1E2B45]'
            }`}
          >
            <MathGameIcon className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
            <span>ألغاز حسابيه</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-sudoku"
            aria-selected={activeTab === 'sudoku'}
            onClick={() => onSelectTab('sudoku')}
            className={`gtab flex min-h-[64px] items-center justify-center gap-2 px-3 py-2.5 text-sm font-extrabold whitespace-nowrap sm:min-h-[72px] sm:flex-col sm:gap-1.5 sm:text-base ${
              activeTab === 'sudoku'
                ? 'gbtn-teal -translate-y-0.5'
                : 'border-[#CBD5E1] bg-white text-[#1E293B] shadow-[0_4px_0_#C2CEE0] hover:border-[#14B8A6]/70 hover:bg-[#E6FAF7]/60 dark:border-[#2C3D5E] dark:bg-[#172136] dark:text-[#F8FAFC] dark:shadow-[0_4px_0_#0A101E] dark:hover:border-[#2DD4BF]/60 dark:hover:bg-[#1E2B45]'
            }`}
          >
            <SudokuGameIcon className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
            <span>سودوكو</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-xo"
            aria-selected={activeTab === 'xo'}
            onClick={() => onSelectTab('xo')}
            className={`gtab flex min-h-[64px] items-center justify-center gap-2 px-3 py-2.5 text-sm font-extrabold whitespace-nowrap sm:min-h-[72px] sm:flex-col sm:gap-1.5 sm:text-base ${
              activeTab === 'xo'
                ? 'gbtn-navy -translate-y-0.5 dark:border-[#5C7CFA]'
                : 'border-[#CBD5E1] bg-white text-[#1E293B] shadow-[0_4px_0_#C2CEE0] hover:border-[#1E293B]/60 hover:bg-[#EFF3F8] dark:border-[#2C3D5E] dark:bg-[#172136] dark:text-[#F8FAFC] dark:shadow-[0_4px_0_#0A101E] dark:hover:border-[#4B6088] dark:hover:bg-[#1E2B45]'
            }`}
          >
            <XOGameIcon className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
            <span dir="ltr">X.O</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-crossword"
            aria-selected={activeTab === 'crossword'}
            onClick={() => onSelectTab('crossword')}
            className={`gtab flex min-h-[64px] items-center justify-center gap-2 px-3 py-2.5 text-sm font-extrabold whitespace-nowrap sm:min-h-[72px] sm:flex-col sm:gap-1.5 sm:text-base ${
              activeTab === 'crossword'
                ? 'gbtn-amber -translate-y-0.5'
                : 'border-[#CBD5E1] bg-white text-[#1E293B] shadow-[0_4px_0_#C2CEE0] hover:border-[#F59E0B]/80 hover:bg-[#FFF8E6]/70 dark:border-[#2C3D5E] dark:bg-[#172136] dark:text-[#F8FAFC] dark:shadow-[0_4px_0_#0A101E] dark:hover:border-[#FBBF24]/60 dark:hover:bg-[#1E2B45]'
            }`}
          >
            <CrosswordGameIcon className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
            <span>كلمات متقاطعة</span>
          </button>
        </div>

        {/* Main Responsive Two-Column Studio */}
        {activeTab === 'mathcross' ? (
        <main className="animate-screen-enter grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Setup & Start Column */}
          <section
            aria-label="إعداد اللغز الجديد"
            className={`gcard-blue p-5 sm:p-7 ${
              savedGame ? 'lg:col-span-7' : 'mx-auto w-full max-w-2xl lg:col-span-12'
            }`}
          >
            <div className="mb-4 flex items-center gap-2.5">
              <MathGameIcon className="h-8 w-8 shrink-0" />
              <h2 className="font-game text-xl font-extrabold text-[#1E293B] dark:text-white">
                اختر العملية الحسابية
              </h2>
            </div>

            {/* 4 Operations Grid */}
            <div data-testid="operations-grid" className="grid grid-cols-4 gap-2 sm:gap-2.5">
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
                    className={`gbtn flex min-h-[50px] items-center justify-center gap-1 rounded-2xl px-1.5 py-2 sm:gap-1.5 sm:px-3 ${
                      active ? 'gbtn-blue' : 'gbtn-soft-blue'
                    }`}
                  >
                    <span className="font-num text-base font-extrabold leading-none sm:text-lg">
                      {meta.symbol}
                    </span>
                    <span className="text-xs font-bold whitespace-nowrap sm:text-sm">
                      {meta.labelAr}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 5 Difficulty Levels */}
            <div className="mt-6 border-t-2 border-dashed border-[#CBD5E1]/80 pt-5 dark:border-[#2C3D5E]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-game text-base font-extrabold text-[#1E293B] dark:text-white">
                  مستوى الصعوبة
                </h2>
                <span className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE] font-num">
                  {seenInSelectedTier > 0
                    ? `شوهدت ${seenInSelectedTier} ألغاز في هذا المستوى`
                    : 'سجل جديد بالكامل'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="مستوى الصعوبة"
                className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2"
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
                      className={`gbtn min-h-[44px] rounded-xl px-1.5 py-2 text-[12px] font-extrabold whitespace-nowrap sm:px-2 sm:text-sm ${
                        active ? 'gbtn-blue' : 'gbtn-surface'
                      }`}
                    >
                      {meta.labelAr}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs font-medium text-[#52627A] dark:text-[#9EB0CE]">
                {diffMeta.labelAr} · {diffMeta.subtitleAr}
              </p>
            </div>

            {/* Exhaustion Alert if pattern space in local history was depleted */}
            {exhaustedMessage && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border-2 border-[#F59E0B] bg-[#FFF8E6] p-4 text-sm text-[#92400E] shadow-[0_3px_0_rgba(180,83,9,0.2)] dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
                  <div className="flex-1">
                    <p className="font-game font-extrabold">تنبيه استنفاد الألغاز غير المكررة</p>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">{exhaustedMessage}</p>
                    <button
                      type="button"
                      onClick={onResetTierHistory}
                      className="gbtn gbtn-amber mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold"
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
                className="gbtn gbtn-blue gbtn-lg flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-lg font-extrabold"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ لغزًا جديدًا</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume In-Progress Puzzle */}
          {savedGame && (
            <aside className="space-y-4 lg:col-span-5">
              <div
                data-testid="resume-card"
                className="rounded-3xl border-2 border-[#3B5BDB]/45 bg-[#EEF2FF] p-5 shadow-[0_4px_0_rgba(59,91,219,0.2)] dark:border-[#5C7CFA]/50 dark:bg-[#3B5BDB]/18"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-game text-xs font-extrabold text-[#3B5BDB] dark:text-[#93ADFF]">
                      لغز قيد التقدم
                    </p>
                    <h3 className="font-game mt-1 text-lg font-extrabold text-[#1E293B] dark:text-white">
                      {OPERATION_META[savedGame.puzzle.operation].labelAr} ·{' '}
                      {DIFFICULTY_META[savedGame.puzzle.difficulty].labelAr}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-[#B4C4E0] font-num">
                      {savedFilledCount} / {savedHiddenTotal} خانات ·{' '}
                      {formatDuration(savedGame.elapsedSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDiscardSavedGame}
                    aria-label="إلغاء اللغز المحفوظ"
                    className="min-h-[38px] rounded-xl px-2.5 text-xs font-bold text-[#52627A] transition hover:bg-white/70 hover:text-[#1E293B] dark:text-[#B4C4E0] dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-game-btn"
                  onClick={onResumeGame}
                  className="gbtn gbtn-navy mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال اللغز</span>
                </button>
              </div>
            </aside>
          )}
        </main>
        ) : activeTab === 'sudoku' ? (
        <main className="animate-screen-enter grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Sudoku Setup Column */}
          <section
            aria-label="إعداد لغز سودوكو الجديد"
            className={`gcard-teal p-5 sm:p-7 ${
              savedSudoku ? 'lg:col-span-7' : 'mx-auto w-full max-w-2xl lg:col-span-12'
            }`}
          >
            <div className="mb-4 flex items-center gap-2.5">
              <SudokuGameIcon className="h-8 w-8 shrink-0" />
              <h2 className="font-game text-xl font-extrabold text-[#1E293B] dark:text-white">
                لعبة السودوكو الذهنية
              </h2>
            </div>

            {/* Difficulty Levels */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-game text-base font-extrabold text-[#1E293B] dark:text-white">
                  مستوى الصعوبة
                </h3>
                <span className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE] font-num">
                  {seenSudokuInTier > 0
                    ? `شوهدت ${seenSudokuInTier} ألغاز في هذا المستوى`
                    : 'سجل جديد بالكامل'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="مستوى صعوبة سودوكو"
                className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2"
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
                      className={`gbtn min-h-[44px] rounded-xl px-1.5 py-2 text-[12px] font-extrabold whitespace-nowrap sm:px-2 sm:text-sm ${
                        active ? 'gbtn-teal' : 'gbtn-surface'
                      }`}
                    >
                      {cfg.labelAr}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs font-medium text-[#52627A] dark:text-[#9EB0CE] font-num">
                {sudokuCfg.labelAr} · {sudokuCfg.subtitleAr}
              </p>
            </div>

            {/* Clean Grid Size & Density Breakdown (Unboxed typography, no pills) */}
            <div className="mt-5 grid grid-cols-3 gap-3 border-t-2 border-dashed border-[#CBD5E1]/80 pt-5 dark:border-[#2C3D5E]">
              <div>
                <p className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE]">حجم الشبكة</p>
                <p
                  data-testid="sudoku-spec-size"
                  className="mt-1 font-num text-xl font-extrabold text-[#1E293B] dark:text-white"
                >
                  {sudokuCfg.size}×{sudokuCfg.size}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE]">الأرقام الظاهرة</p>
                <p
                  data-testid="sudoku-spec-given"
                  className="mt-1 font-num text-xl font-extrabold text-[#3B5BDB] dark:text-[#8DA4FF]"
                >
                  {sudokuCfg.givenCount}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE]">الخانات المخفية</p>
                <p
                  data-testid="sudoku-spec-hidden"
                  className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]"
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
                className="gbtn gbtn-teal gbtn-lg flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-lg font-extrabold"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ لغز سودوكو</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume Saved Sudoku */}
          {savedSudoku && (
            <aside className="space-y-4 lg:col-span-5">
              <div
                data-testid="resume-sudoku-card"
                className="rounded-3xl border-2 border-[#14B8A6]/55 bg-[#E6FAF7] p-5 shadow-[0_4px_0_rgba(15,118,110,0.2)] dark:border-[#2DD4BF]/45 dark:bg-[#14B8A6]/18"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-game text-xs font-extrabold text-[#0F766E] dark:text-[#5EEAD4]">
                      سودوكو قيد التقدم
                    </p>
                    <h3 className="font-game mt-1 text-lg font-extrabold text-[#1E293B] dark:text-white">
                      سودوكو {savedSudoku.puzzle.size}×{savedSudoku.puzzle.size} ·{' '}
                      {SUDOKU_DIFFICULTY_CONFIGS[savedSudoku.puzzle.difficulty].labelAr}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-[#B4C4E0] font-num">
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
                    className="min-h-[38px] rounded-xl px-2.5 text-xs font-bold text-[#52627A] transition hover:bg-white/70 hover:text-[#1E293B] dark:text-[#B4C4E0] dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-sudoku-btn"
                  onClick={onResumeSudoku}
                  className="gbtn gbtn-navy mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال السودوكو</span>
                </button>
              </div>
            </aside>
          )}
        </main>
        ) : activeTab === 'xo' ? (
        <main className="animate-screen-enter grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary X.O Setup Column */}
          <section
            aria-label="إعداد لعبة X.O"
            className={`gcard-navy p-5 sm:p-7 ${
              savedXO ? 'lg:col-span-7' : 'mx-auto w-full max-w-2xl lg:col-span-12'
            }`}
          >
            <div className="mb-4 flex items-center gap-2.5">
              <XOGameIcon className="h-8 w-8 shrink-0" />
              <h2 className="font-game text-xl font-extrabold text-[#1E293B] dark:text-white">
                لعبة X.O الذكية
              </h2>
            </div>

            {/* Opponent Mode (3 tactile buttons in 1 row) */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'ai', label: 'ضد Ai', Icon: Bot },
                  { id: 'pvp', label: 'لاعب ضد لاعب', Icon: Users },
                  { id: 'online', label: 'أونلاين', Icon: Globe },
                ] as { id: XOMode; label: string; Icon: typeof Bot }[]
              ).map(({ id, label, Icon }) => {
                const active = xoConfig.mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`xo-mode-${id}`}
                    onClick={() => {
                      onClearOnlineError?.();
                      onChangeXOConfig({ ...xoConfig, mode: id, playerMark: 'X' });
                    }}
                    aria-pressed={active}
                    className={`gbtn flex min-h-[48px] items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-[12px] font-extrabold leading-snug sm:gap-1.5 sm:px-3 sm:text-sm ${
                      active ? 'gbtn-navy dark:border-[#5C7CFA]' : 'gbtn-surface'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Collapsible X.O Option Groups (FLAT directly on main card surface, exact order preserved) */}
            <div className="mt-4 divide-y divide-[#CBD5E1]/75 border-y border-[#CBD5E1]/75 dark:divide-[#2C3D5E] dark:border-[#2C3D5E]">
              {/* 1. Variant Selector (Collapsible) */}
              <div className="py-2">
                <button
                  type="button"
                  data-testid="xo-variant-toggle"
                  aria-expanded={xoVariantOpen}
                  onClick={() => setXOVariantOpen((v) => !v)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 text-right transition"
                >
                  <span className="font-game text-sm font-extrabold text-[#1E293B] dark:text-white sm:text-base">
                    نوع الشبكة
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#3B5BDB] dark:text-[#8DA4FF]">
                      {xoVariantMeta.labelAr}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#52627A] transition-transform duration-200 dark:text-[#9EB0CE] ${
                        xoVariantOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                {xoVariantOpen && (
                  <div className="pb-2.5 pt-1.5">
                    <div
                      role="radiogroup"
                      aria-label="نوع شبكة X.O"
                      className="grid grid-cols-3 gap-1.5 sm:gap-2"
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
                            onClick={() =>
                              onChangeXOConfig({ ...xoConfig, variant, playerMark: 'X' })
                            }
                            className={`gbtn flex min-h-[42px] items-center justify-center rounded-xl px-1.5 py-2 text-center text-[12px] font-extrabold leading-snug sm:px-2.5 sm:text-sm ${
                              active ? 'gbtn-blue' : 'gbtn-surface'
                            }`}
                          >
                            {meta.labelAr}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#52627A] dark:text-[#9EB0CE]">
                      {xoVariantMeta.subtitleAr}
                    </p>
                  </div>
                )}
              </div>

              {/* 2. Series Format (Collapsible) */}
              <div className="py-2">
                <button
                  type="button"
                  data-testid="xo-series-toggle"
                  aria-expanded={xoSeriesOpen}
                  onClick={() => setXOSeriesOpen((v) => !v)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 text-right transition"
                >
                  <span className="font-game text-sm font-extrabold text-[#1E293B] dark:text-white sm:text-base">
                    نظام الجولات
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#3B5BDB] dark:text-[#8DA4FF]">
                      {XO_SERIES_META[xoConfig.seriesFormat].labelAr}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#52627A] transition-transform duration-200 dark:text-[#9EB0CE] ${
                        xoSeriesOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                {xoSeriesOpen && (
                  <div className="pb-2.5 pt-1.5">
                    <div
                      role="radiogroup"
                      aria-label="نظام جولات X.O"
                      className="grid grid-cols-3 gap-1.5 sm:gap-2"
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
                            onClick={() =>
                              onChangeXOConfig({
                                ...xoConfig,
                                seriesFormat: series,
                                playerMark: 'X',
                              })
                            }
                            className={`gbtn flex min-h-[40px] items-center justify-center rounded-xl px-1.5 py-1.5 text-center text-[12px] font-extrabold leading-snug sm:px-2.5 sm:text-sm ${
                              active ? 'gbtn-blue' : 'gbtn-surface'
                            }`}
                          >
                            {XO_SERIES_META[series].labelAr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. AI Difficulty (Collapsible) */}
              {xoConfig.mode === 'ai' && (
                <div className="py-2">
                  <button
                    type="button"
                    data-testid="xo-diff-toggle"
                    aria-expanded={xoDiffOpen}
                    onClick={() => setXODiffOpen((v) => !v)}
                    className="flex min-h-[42px] w-full items-center justify-between gap-2 text-right transition"
                  >
                    <span className="font-game text-sm font-extrabold text-[#1E293B] dark:text-white sm:text-base">
                      مستوى Ai
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#3B5BDB] dark:text-[#8DA4FF]">
                        {xoDiffMeta.labelAr}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#52627A] transition-transform duration-200 dark:text-[#9EB0CE] ${
                          xoDiffOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                  {xoDiffOpen && (
                    <div className="pb-2.5 pt-1.5">
                      <div
                        role="radiogroup"
                        aria-label="مستوى Ai"
                        className="grid grid-cols-3 gap-1.5 sm:gap-2"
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
                              onClick={() =>
                                onChangeXOConfig({
                                  ...xoConfig,
                                  difficulty: diff,
                                  playerMark: 'X',
                                })
                              }
                              className={`gbtn flex min-h-[40px] items-center justify-center rounded-xl px-1.5 py-1.5 text-center text-[12px] font-extrabold leading-snug sm:px-2.5 sm:text-sm ${
                                active ? 'gbtn-blue' : 'gbtn-surface'
                              }`}
                            >
                              {XO_DIFFICULTY_META[diff].labelAr}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-xs font-medium text-[#52627A] dark:text-[#9EB0CE]">
                        {xoDiffMeta.subtitleAr}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Primary Action: Online Room Lobby vs Local Start */}
            {xoConfig.mode === 'online' ? (
              <div className="mt-5 space-y-4">
                {onlineError && (
                  <div
                    role="alert"
                    data-testid="xo-online-error"
                    className="rounded-2xl border-2 border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:border-rose-700/70 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    {onlineError}
                  </div>
                )}

                <button
                  type="button"
                  data-testid="xo-create-room-btn"
                  disabled={onlineBusy}
                  onClick={onCreateOnlineRoom}
                  className="gbtn gbtn-blue gbtn-lg flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-lg font-extrabold"
                >
                  {onlineBusy ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Globe className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span>إنشاء غرفة جديدة</span>
                </button>

                <div className="border-t-2 border-dashed border-[#CBD5E1]/80 pt-4 dark:border-[#2C3D5E]">
                  <label
                    htmlFor="xo-join-code-input"
                    className="font-game mb-2 block text-xs font-extrabold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    لديك رمز غرفة من صديقك؟
                  </label>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onJoinOnlineRoom(joinCode);
                    }}
                    className="flex items-stretch gap-2"
                  >
                    <input
                      id="xo-join-code-input"
                      data-testid="xo-join-code-input"
                      type="text"
                      dir="ltr"
                      inputMode="text"
                      autoComplete="off"
                      maxLength={6}
                      placeholder="------"
                      value={joinCode}
                      onChange={(e) => {
                        onClearOnlineError?.();
                        setJoinCode(normalizeRoomCode(e.target.value));
                      }}
                      className="min-h-[50px] w-full min-w-0 flex-1 rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-3 text-center font-num text-base font-extrabold tracking-[0.18em] text-[#1E293B] placeholder:tracking-[0.12em] placeholder:text-slate-400 focus:border-[#3B5BDB] focus:bg-white focus:outline-none dark:border-[#2C3D5E] dark:bg-[#0F172A] dark:text-white dark:focus:border-[#5C7CFA]"
                    />
                    <button
                      type="submit"
                      data-testid="xo-join-room-btn"
                      disabled={onlineBusy || joinCode.length !== 6}
                      className="gbtn gbtn-teal flex min-h-[50px] shrink-0 items-center justify-center rounded-2xl px-6 text-sm font-extrabold"
                    >
                      دخول
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <button
                  type="button"
                  data-start="true"
                  data-testid="start-xo-btn"
                  onClick={onStartNewXO}
                  className="gbtn gbtn-blue gbtn-lg flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-lg font-extrabold"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  <span>ابدأ لعبة X.O</span>
                </button>
              </div>
            )}
          </section>

          {/* Secondary Column: Resume Saved X.O */}
          {savedXO && (
            <aside className="space-y-4 lg:col-span-5">
              <div
                data-testid="resume-xo-card"
                className="rounded-3xl border-2 border-[#1E293B]/35 bg-[#EFF3F8] p-5 shadow-[0_4px_0_rgba(30,41,59,0.16)] dark:border-[#4B6088] dark:bg-[#1E2B45]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-game text-xs font-extrabold text-[#3B5BDB] dark:text-[#8DA4FF]">
                      مباراة X.O قيد التقدم
                    </p>
                    <h3 className="font-game mt-1 text-lg font-extrabold text-[#1E293B] dark:text-white">
                      {XO_VARIANT_META[savedXO.config.variant].labelAr} ·{' '}
                      {savedXO.config.mode === 'ai'
                        ? `ضد Ai (${XO_DIFFICULTY_META[savedXO.config.difficulty].labelAr})`
                        : 'لاعب ضد لاعب'}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-[#B4C4E0] font-num">
                      الجولة {savedXO.scoreboard.roundNumber} · X {savedXO.scoreboard.xWins} -{' '}
                      {savedXO.scoreboard.oWins} O · {formatDuration(savedXO.elapsedSeconds)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDiscardSavedXO}
                    aria-label="إلغاء مباراة X.O المحفوظة"
                    className="min-h-[38px] rounded-xl px-2.5 text-xs font-bold text-[#52627A] transition hover:bg-white/70 hover:text-[#1E293B] dark:text-[#B4C4E0] dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-xo-btn"
                  onClick={onResumeXO}
                  className="gbtn gbtn-navy mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال المباراة</span>
                </button>
              </div>
            </aside>
          )}
        </main>
        ) : (
        <main className="animate-screen-enter grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Primary Arabic Crossword Setup Column */}
          <section
            aria-label="إعداد شبكة الكلمات المتقاطعة"
            className={`gcard-amber p-5 sm:p-7 ${
              savedCrossword ? 'lg:col-span-7' : 'mx-auto w-full max-w-2xl lg:col-span-12'
            }`}
          >
            <div className="mb-4 flex items-center gap-2.5">
              <CrosswordGameIcon className="h-8 w-8 shrink-0" />
              <h2 className="font-game text-xl font-extrabold text-[#1E293B] dark:text-white">
                كلمات متقاطعة عربية كلاسيكية
              </h2>
            </div>

            {/* 5 Difficulty Levels */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-game text-base font-extrabold text-[#1E293B] dark:text-white">
                  مستوى الصعوبة
                </h3>
                <span className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE] font-num">
                  {seenCrosswordInTier > 0
                    ? `شوهدت ${seenCrosswordInTier} شبكات في هذا المستوى`
                    : 'سجل جديد بالكامل'}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="مستوى صعوبة الكلمات المتقاطعة"
                className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2"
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
                      className={`gbtn min-h-[44px] rounded-xl px-1.5 py-2 text-[12px] font-extrabold whitespace-nowrap sm:px-2 sm:text-sm ${
                        active ? 'gbtn-amber' : 'gbtn-surface'
                      }`}
                    >
                      {meta.labelAr}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs font-medium text-[#52627A] dark:text-[#9EB0CE] font-num">
                {crosswordMeta.labelAr} · {crosswordMeta.subtitleAr}
              </p>
            </div>

            {/* Crossword Spec Summary */}
            <div className="mt-5 grid grid-cols-3 gap-3 border-t-2 border-dashed border-[#CBD5E1]/80 pt-5 dark:border-[#2C3D5E]">
              <div>
                <p className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE]">التلميحات المتاحة</p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#D97706] dark:text-[#FBBF24]">
                  {crosswordMeta.hintAllowance}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE]">التقاطعات الدنيا</p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#1E293B] dark:text-white">
                  {crosswordMeta.minIntersections}+
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#52627A] dark:text-[#9EB0CE]">مضاعف النقاط</p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]">
                  ×{crosswordMeta.multiplier}
                </p>
              </div>
            </div>

            {crosswordExhaustedMessage && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border-2 border-[#F59E0B] bg-[#FFF8E6] p-4 text-sm text-[#92400E] shadow-[0_3px_0_rgba(180,83,9,0.2)] dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
                  <div className="flex-1">
                    <p className="font-game font-extrabold">تنبيه استنفاد الشبكات غير المكررة</p>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">
                      {crosswordExhaustedMessage}
                    </p>
                    <button
                      type="button"
                      onClick={onResetCrosswordTierHistory}
                      className="gbtn gbtn-amber mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold"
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
                className="gbtn gbtn-amber gbtn-lg flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-lg font-extrabold"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>ابدأ كلمات متقاطعة</span>
              </button>
            </div>
          </section>

          {/* Secondary Column: Resume Saved Crossword */}
          {savedCrossword && (
            <aside className="space-y-4 lg:col-span-5">
              <div
                data-testid="resume-crossword-card"
                className="rounded-3xl border-2 border-[#F59E0B]/60 bg-[#FFF8E6] p-5 shadow-[0_4px_0_rgba(180,83,9,0.2)] dark:border-[#FBBF24]/45 dark:bg-[#F59E0B]/15"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-game text-xs font-extrabold text-[#B45309] dark:text-[#FCD34D]">
                      شبكة كلمات متقاطعة قيد التقدم
                    </p>
                    <h3 className="font-game mt-1 text-lg font-extrabold text-[#1E293B] dark:text-white">
                      {savedCrossword.puzzle.rows}×{savedCrossword.puzzle.cols} ·{' '}
                      {CROSSWORD_DIFFICULTY_META[savedCrossword.puzzle.difficulty].labelAr}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-[#B4C4E0] font-num">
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
                    className="min-h-[38px] rounded-xl px-2.5 text-xs font-bold text-[#52627A] transition hover:bg-white/70 hover:text-[#1E293B] dark:text-[#B4C4E0] dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    تجاهل
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="resume-crossword-btn"
                  onClick={onResumeCrossword}
                  className="gbtn gbtn-navy mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>استكمال الشبكة</span>
                </button>
              </div>
            </aside>
          )}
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
