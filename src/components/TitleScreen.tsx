import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Moon,
  Play,
  RotateCcw,
  Settings,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTY_META, OPERATION_META, formatDuration } from '../engine/scoring';
import type {
  CompletedGameResult,
  DifficultyLevel,
  OperationType,
  SavedGameState,
} from '../engine/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  selectedOperation: OperationType;
  selectedDifficulty: DifficultyLevel;
  onSelectOperation: (op: OperationType) => void;
  onSelectDifficulty: (diff: DifficultyLevel) => void;
  onStartNewGame: () => void;
  onStartDailyChallenge: () => void;
  onResumeGame: () => void;
  onDiscardSavedGame: () => void;
  onOpenStats: () => void;
  onResetTierHistory: () => void;
  savedGame: SavedGameState | null;
  dailyMeta: {
    dateStr: string;
    operation: OperationType;
    difficulty: DifficultyLevel;
    completedResult: CompletedGameResult | null;
  };
  seenInSelectedTier: number;
  exhaustedMessage: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const OPERATIONS: OperationType[] = ['add', 'sub', 'mul', 'div'];
const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedOperation,
  selectedDifficulty,
  onSelectOperation,
  onSelectDifficulty,
  onStartNewGame,
  onStartDailyChallenge,
  onResumeGame,
  onDiscardSavedGame,
  onOpenStats,
  onResetTierHistory,
  savedGame,
  dailyMeta,
  seenInSelectedTier,
  exhaustedMessage,
  isDark,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
}) => {
  const opMeta = OPERATION_META[selectedOperation];
  const diffMeta = DIFFICULTY_META[selectedDifficulty];

  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsContainerRef = useRef<HTMLDivElement | null>(null);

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

    const handlePointerDown = (e: PointerEvent) => {
      if (
        settingsContainerRef.current &&
        !settingsContainerRef.current.contains(e.target as Node)
      ) {
        closeSettingsMenu(true);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeSettingsMenu(true);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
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
          className="sticky top-3 z-30 mb-5 rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-400 to-teal-400 p-[1px] shadow-[0_0_20px_rgba(79,70,229,0.22),0_0_8px_rgba(20,184,166,0.16)] dark:from-indigo-400 dark:via-sky-400 dark:to-teal-300 dark:shadow-[0_0_24px_rgba(99,102,241,0.35),0_0_12px_rgba(45,212,191,0.24)] sm:top-4 sm:mb-6"
        >
          <header className="flex items-center justify-between gap-3 rounded-[15px] bg-white/95 px-3.5 py-2.5 backdrop-blur-md dark:bg-slate-900/95 sm:gap-4 sm:px-5 sm:py-3">
            <div className="flex min-w-0 items-center gap-3">
              <svg
                viewBox="0 0 44 44"
                className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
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
                <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                  تقاطع الألغاز
                </h1>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                  ألغاز حسابية ذهنية · متقاطعة أفقيًا ورأسيًا
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <PWAInstallButton />
              <div ref={settingsContainerRef} className="relative">
                <button
                  type="button"
                  data-testid="settings-btn"
                  onClick={toggleSettingsMenu}
                  aria-label="الإعدادات"
                  aria-expanded={settingsOpen}
                  aria-haspopup="menu"
                  className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition ${
                    settingsOpen
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/70 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Settings className="h-5 w-5" />
                </button>

                {settingsOpen && (
                  <div
                    role="menu"
                    aria-label="قائمة الإعدادات"
                    data-settings-menu-open="true"
                    className="absolute left-0 top-full z-40 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        closeSettingsMenu(false);
                        onOpenStats();
                      }}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5">
                        <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        <span>الإحصائيات والسجل</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={onToggleSound}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5">
                        {soundEnabled ? (
                          <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        )}
                        <span>الأصوات</span>
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {soundEnabled ? 'مفعّلة' : 'مكتومة'}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={onToggleTheme}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5">
                        {isDark ? (
                          <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                        ) : (
                          <Moon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        )}
                        <span>المظهر</span>
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {isDark ? 'داكن' : 'فاتح'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
        </div>

        {/* Main Responsive Two-Column Studio */}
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
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {opMeta.descriptionAr} — دون إظهار علامات العمليات داخل الشبكة.
              </p>
            </div>

            {/* 4 Operations Grid */}
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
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
                    className={`flex min-h-[74px] sm:min-h-[82px] flex-col items-center justify-center gap-1 sm:gap-1.5 rounded-2xl border px-1.5 py-2.5 sm:p-3 transition active:scale-[0.98] ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 shadow-xs dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="font-num text-xl sm:text-2xl font-bold leading-none">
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
              <p className="mt-2.5 text-center text-xs text-slate-400 dark:text-slate-500">
                اضغط Enter للبدء السريع · كل لغز يُتحقق من تفرده وحله الوحيد تلقائيًا
              </p>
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

            {/* Daily Challenge Card */}
            <div
              data-testid="daily-card"
              className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>التحدي اليومي</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-num">{dailyMeta.dateStr}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                    لغز اليوم: {OPERATION_META[dailyMeta.operation].labelAr} (
                    {DIFFICULTY_META[dailyMeta.difficulty].labelAr})
                  </h3>
                </div>
              </div>

              {dailyMeta.completedResult ? (
                <div className="mt-3 rounded-2xl bg-teal-50/80 p-3.5 text-xs text-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
                  <p className="font-semibold">أنجزت تحدي اليوم بنجاح</p>
                  <p className="mt-1 font-num opacity-90">
                    النتيجة: {dailyMeta.completedResult.score} · الوقت:{' '}
                    {formatDuration(dailyMeta.completedResult.elapsedSeconds)} · الدقة:{' '}
                    {dailyMeta.completedResult.accuracy}%
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="daily-challenge-btn"
                  onClick={onStartDailyChallenge}
                  className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-600/40 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/80"
                >
                  <span>العب تحدي اليوم</span>
                </button>
              )}
            </div>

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
      </div>
    </div>
  );
};
