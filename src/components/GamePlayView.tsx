import {
  ArrowRight,
  Check,
  Eye,
  Heart,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  DIFFICULTY_META,
  MAX_MISTAKES,
  OPERATION_META,
  formatDuration,
  getRemainingHearts,
} from '../engine/scoring';
import type { Puzzle, PuzzleProgressCheck } from '../engine/types';
import { NumberPad } from './NumberPad';
import { PuzzleGrid } from './PuzzleGrid';

interface GamePlayViewProps {
  puzzle: Puzzle;
  inputs: Record<number, string>;
  selectedCellIndex: number | null;
  hintedIndices: ReadonlySet<number>;
  elapsedSeconds: number;
  hintsRemaining: number;
  mistakes: number;
  instantVerify: boolean;
  progress: PuzzleProgressCheck;
  gameStatus: 'playing' | 'paused' | 'victory' | 'lost';
  victorySummary: { score: number; accuracy: number; elapsedSeconds: number } | null;
  onSelectCell: (index: number) => void;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClearCell: () => void;
  onUseHint: () => void;
  onToggleInstantVerify: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestartPuzzle: () => void;
  onNextPuzzle: () => void;
  onExitToTitle: () => void;
  showHeaderOfflineIcon?: boolean;
  onShowOfflineBanner?: () => void;
  dailyWorkoutStage?: {
    stage: 1 | 2 | 3;
    totalStages: 3;
    cumulativeScore: number;
    onNextStage: () => void;
  } | null;
}

export const GamePlayView: React.FC<GamePlayViewProps> = ({
  puzzle,
  inputs,
  selectedCellIndex,
  hintedIndices,
  elapsedSeconds,
  hintsRemaining,
  mistakes,
  instantVerify,
  progress,
  gameStatus,
  victorySummary,
  onSelectCell,
  onDigit,
  onBackspace,
  onClearCell,
  onUseHint,
  onToggleInstantVerify,
  onPause,
  onResume,
  onRestartPuzzle,
  onNextPuzzle,
  onExitToTitle,
  showHeaderOfflineIcon = false,
  onShowOfflineBanner,
  dailyWorkoutStage = null,
}) => {
  const opMeta = OPERATION_META[puzzle.operation];
  const diffMeta = DIFFICULTY_META[puzzle.difficulty];

  const incorrectSet = useMemo(
    () => new Set(progress.incorrectCellIndices),
    [progress.incorrectCellIndices]
  );

  const [showVictoryModal, setShowVictoryModal] = useState(false);

  useEffect(() => {
    if (gameStatus === 'victory' && victorySummary) {
      setShowVictoryModal(false);
      const timer = window.setTimeout(() => {
        setShowVictoryModal(true);
      }, 2000);
      return () => window.clearTimeout(timer);
    }
    setShowVictoryModal(false);
  }, [gameStatus, victorySummary, puzzle.id]);

  const selectedCell = selectedCellIndex !== null ? puzzle.cells[selectedCellIndex] : null;
  const canEditSelected = selectedCell !== null && !selectedCell.given && gameStatus === 'playing';
  const remainingHearts = getRemainingHearts(mistakes);

  return (
    <div className="min-h-screen w-full px-3 py-2 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:gap-5">
        {/* Compact Top Playing HUD */}
        <header className="flex items-center justify-between gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-2.5 py-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:gap-2 sm:px-5 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onExitToTitle}
              aria-label="العودة للشاشة الرئيسية"
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:min-h-[42px] sm:min-w-[42px]"
            >
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1 whitespace-nowrap text-xs font-bold text-slate-900 dark:text-slate-100 sm:gap-1.5 sm:text-sm">
                <span>{opMeta.labelAr}</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-indigo-600 dark:text-indigo-400">{diffMeta.labelAr}</span>
                {(puzzle.isDaily || dailyWorkoutStage) && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 sm:text-xs">
                      {dailyWorkoutStage ? `التمرين اليومي (${dailyWorkoutStage.stage}/3)` : 'يومي'}
                    </span>
                  </>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                <span className="hidden sm:inline">{puzzle.topologyNameAr} · </span>
                <span className="font-num">
                  {progress.completedEquations}/{progress.totalEquations}
                </span>{' '}
                معادلات
              </p>
            </div>
          </div>

          {/* Live Telemetry & Controls (Top: Eye & Pause, Bottom: Timer & Hints) */}
          <div className="flex shrink-0 flex-col items-end gap-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onToggleInstantVerify}
                aria-pressed={instantVerify}
                aria-label={instantVerify ? 'إيقاف التحقق التلقائي' : 'تفعيل التحقق التلقائي'}
                title={instantVerify ? 'التحقق الذكي مفعل' : 'التحقق الذكي متوقف'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition sm:min-h-[40px] sm:px-3 ${
                  instantVerify
                    ? 'border-teal-200 bg-teal-50/80 text-teal-800 dark:border-teal-700/50 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">تحقق فوري</span>
              </button>

              <button
                type="button"
                onClick={onPause}
                aria-label="إيقاف مؤقت"
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:min-h-[40px] sm:min-w-[40px]"
              >
                <Pause className="h-4 w-4" />
              </button>

              {showHeaderOfflineIcon && (
                <button
                  type="button"
                  data-testid="header-offline-icon"
                  onClick={onShowOfflineBanner}
                  title="وضع عدم الاتصال"
                  aria-label="وضع عدم الاتصال"
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-amber-300/80 bg-amber-50/90 text-amber-700 transition hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-950/60 dark:text-amber-300 sm:min-h-[40px] sm:min-w-[40px]"
                >
                  <WifiOff className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <div
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 sm:text-sm"
                aria-label="الوقت والأخطاء"
              >
                <span data-testid="hud-timer" className="font-num">
                  {formatDuration(elapsedSeconds)}
                </span>
                {mistakes > 0 && (
                  <span className="hidden text-xs text-rose-600 dark:text-rose-400 font-num sm:inline">
                    · أخطاء: {mistakes}
                  </span>
                )}
              </div>

              <button
                type="button"
                data-testid="hint-btn"
                onClick={onUseHint}
                disabled={hintsRemaining <= 0 || gameStatus !== 'playing'}
                aria-label={`استخدام تلميح، المتبقي ${hintsRemaining}`}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/80 px-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-40 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-300 sm:min-h-[32px] sm:px-2.5"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-num">{hintsRemaining}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Play Area: Grid Stage + Keypad */}
        <div className="grid grid-cols-1 items-start gap-2.5 sm:gap-5 lg:grid-cols-12">
          {/* Focal Puzzle Board */}
          <div
            data-testid="puzzle-board-frame"
            className="rounded-3xl bg-gradient-to-br from-indigo-500 via-sky-400 to-teal-400 p-[1px] shadow-[0_0_20px_rgba(79,70,229,0.22),0_0_8px_rgba(20,184,166,0.16)] dark:from-indigo-400 dark:via-sky-400 dark:to-teal-300 dark:shadow-[0_0_24px_rgba(99,102,241,0.35),0_0_12px_rgba(45,212,191,0.24)] lg:col-span-7"
          >
            <div className="relative flex h-full flex-col items-center rounded-[23px] bg-white px-3 py-2.5 dark:bg-slate-900 sm:p-6">
              <PuzzleGrid
                puzzle={puzzle}
                inputs={inputs}
                selectedCellIndex={selectedCellIndex}
                hintedIndices={hintedIndices}
                equationResults={progress.equationResults}
                incorrectCellIndices={incorrectSet}
                instantVerify={instantVerify}
                onSelectCell={onSelectCell}
              />

              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-center sm:mt-2.5 sm:gap-2.5">
                <div
                  data-testid="hearts-indicator"
                  aria-label={`المحاولات المتبقية: ${remainingHearts} من ${MAX_MISTAKES}`}
                  className="inline-flex items-center gap-1"
                >
                  {Array.from({ length: MAX_MISTAKES }).map((_, idx) => {
                    const active = idx < remainingHearts;
                    return (
                      <Heart
                        key={idx}
                        data-testid={`heart-${idx}`}
                        data-active={active ? 'true' : 'false'}
                        className={`h-3.5 w-3.5 transition-all duration-200 sm:h-4 sm:w-4 ${
                          active
                            ? 'fill-rose-500 text-rose-500 drop-shadow-[0_0_4px_rgba(244,63,94,0.35)]'
                            : 'scale-90 fill-slate-200 text-slate-300 opacity-60 dark:fill-slate-800 dark:text-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                    );
                  })}
                </div>
                <span aria-hidden="true" className="text-[11px] text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 sm:text-xs">
                  العملية: {opMeta.labelAr} · النقطة الصغيرة في الزاوية تميّز الناتج
                </p>
              </div>

              {/* Standalone Glowing Checkmark (shown for 2 seconds before Victory Modal) */}
              {gameStatus === 'victory' && victorySummary && !showVictoryModal && (
                <div
                  aria-live="polite"
                  aria-label="تم حل اللغز بنجاح"
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                >
                  <div
                    data-testid="victory-checkmark-badge"
                    className="animate-victory-check flex h-24 w-24 items-center justify-center rounded-full border-[3px] border-emerald-500 bg-white text-emerald-600 shadow-[0_0_32px_rgba(16,185,129,0.7)] dark:border-emerald-400 dark:text-emerald-600 dark:shadow-[0_0_36px_rgba(52,211,153,0.75)]"
                  >
                    <Check
                      className="h-12 w-12 stroke-[3]"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Keypad & Quick Controls Column */}
          <div className="flex flex-col gap-2 sm:gap-3 lg:col-span-5">
            <NumberPad
              disabled={!canEditSelected}
              onDigit={onDigit}
              onBackspace={onBackspace}
              onClear={onClearCell}
            />

            <div className="mx-auto flex w-full max-w-sm items-center justify-between gap-2">
              <button
                type="button"
                onClick={onRestartPuzzle}
                className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{dailyWorkoutStage ? 'إعادة المرحلة' : 'إعادة البدء'}</span>
              </button>
              {!dailyWorkoutStage && (
                <button
                  type="button"
                  onClick={onNextPuzzle}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>لغز آخر</span>
                </button>
              )}
            </div>

            <p className="hidden text-center text-xs text-slate-400 dark:text-slate-500 lg:block">
              اختصارات لوحة المفاتيح: الأرقام للإدخال · الأسهم للتنقل · H تلميح · P إيقاف
            </p>
          </div>
        </div>
      </div>

      {/* Pause Modal */}
      {gameStatus === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="اللعبة متوقفة مؤقتًا"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              استراحة قصيرة
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {opMeta.labelAr} · {diffMeta.labelAr} ·{' '}
              <span className="font-num">{formatDuration(elapsedSeconds)}</span>
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>متابعة اللعب</span>
              </button>
              <button
                type="button"
                onClick={onRestartPuzzle}
                className="flex min-h-[46px] w-full items-center justify-center rounded-xl border border-slate-200 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                إعادة هذا اللغز
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="flex min-h-[46px] w-full items-center justify-center rounded-xl text-sm font-medium text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                العودة للشاشة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {gameStatus === 'victory' && victorySummary && showVictoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تم حل اللغز بنجاح"
          data-testid="victory-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-7">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {dailyWorkoutStage
                ? `أنهيت المرحلة ${dailyWorkoutStage.stage} من ${dailyWorkoutStage.totalStages}!`
                : 'أحسنت! حل متقن'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {dailyWorkoutStage
                ? `التمرين اليومي الشامل · نقاط المرحلة ${victorySummary.score}`
                : `${opMeta.labelAr} · ${diffMeta.labelAr} · ${puzzle.topologyNameAr}`}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {dailyWorkoutStage ? 'المجموع حتى الآن' : 'النقاط'}
                </p>
                <p className="mt-1 font-num text-xl font-bold text-indigo-600 dark:text-indigo-400">
                  {dailyWorkoutStage
                    ? dailyWorkoutStage.cumulativeScore
                    : victorySummary.score}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                <p className="text-xs text-slate-500 dark:text-slate-400">الوقت</p>
                <p className="mt-1 font-num text-xl font-bold text-slate-900 dark:text-slate-100">
                  {formatDuration(victorySummary.elapsedSeconds)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                <p className="text-xs text-slate-500 dark:text-slate-400">الدقة</p>
                <p className="mt-1 font-num text-xl font-bold text-teal-600 dark:text-teal-400">
                  {victorySummary.accuracy}%
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              {dailyWorkoutStage ? (
                <button
                  type="button"
                  data-start="true"
                  data-testid="daily-next-stage-btn"
                  onClick={dailyWorkoutStage.onNextStage}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>الانتقال للمرحلة 2: سودوكو صغير</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  data-testid="victory-next-btn"
                  onClick={onNextPuzzle}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>اللغز التالي</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitToTitle}
                className="flex min-h-[46px] w-full items-center justify-center rounded-xl border border-slate-200 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                العودة للقائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Game Over Modal (3 Mistakes) */}
      {gameStatus === 'lost' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="انتهت المحاولات"
          data-testid="gameover-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-rose-200/90 bg-white p-6 text-center shadow-2xl dark:border-rose-900/60 dark:bg-slate-900 sm:p-7">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-2xl bg-rose-50 px-3.5 py-2 dark:bg-rose-950/50">
              {Array.from({ length: MAX_MISTAKES }).map((_, idx) => (
                <Heart
                  key={idx}
                  className="h-5 w-5 fill-slate-200 text-slate-300 dark:fill-slate-800 dark:text-slate-700"
                  aria-hidden="true"
                />
              ))}
            </div>

            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
              شغل مخك شويه المره الجايه 😄
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              استنفدت جميع القلوب الثلاثة ({opMeta.labelAr} · {diffMeta.labelAr})
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                data-testid="gameover-retry-btn"
                onClick={onRestartPuzzle}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{dailyWorkoutStage ? 'إعادة هذه المرحلة' : 'إعادة هذا اللغز'}</span>
              </button>
              {!dailyWorkoutStage && (
                <button
                  type="button"
                  data-testid="gameover-next-btn"
                  onClick={onNextPuzzle}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>لغز جديد</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitToTitle}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-medium text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                العودة للقائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
