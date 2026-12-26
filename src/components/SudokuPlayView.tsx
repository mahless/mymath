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
import { MAX_MISTAKES, formatDuration, getRemainingHearts } from '../engine/scoring';
import { SUDOKU_DIFFICULTY_CONFIGS } from '../engine/sudoku';
import type { SudokuProgressCheck, SudokuPuzzle } from '../engine/types';
import { SudokuGameIcon } from './GameIcons';
import { NumberPad } from './NumberPad';
import { SudokuGrid } from './SudokuGrid';

interface SudokuPlayViewProps {
  puzzle: SudokuPuzzle;
  inputs: Record<number, number>;
  notes?: Record<number, number[]>;
  notesMode?: boolean;
  hintReason?: string | null;
  selectedCellIndex: number | null;
  hintedIndices: ReadonlySet<number>;
  elapsedSeconds: number;
  hintsRemaining: number;
  mistakes: number;
  instantVerify: boolean;
  progress: SudokuProgressCheck;
  gameStatus: 'playing' | 'paused' | 'victory' | 'lost';
  victorySummary: { score: number; accuracy: number; elapsedSeconds: number } | null;
  onSelectCell: (index: number) => void;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onToggleNotesMode?: () => void;
  onClearCell?: () => void;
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

export const SudokuPlayView: React.FC<SudokuPlayViewProps> = ({
  puzzle,
  inputs,
  notes,
  notesMode = false,
  hintReason = null,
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
  onToggleNotesMode,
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
  const cfg = SUDOKU_DIFFICULTY_CONFIGS[puzzle.difficulty];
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

  const completedDigits = useMemo(() => {
    const counts = new Map<number, number>();
    for (const cell of puzzle.cells) {
      const val = cell.given ? cell.solution : inputs[cell.index];
      if (typeof val === 'number' && val === cell.solution) {
        counts.set(val, (counts.get(val) ?? 0) + 1);
      }
    }
    const done = new Set<string>();
    for (let d = 1; d <= puzzle.size; d++) {
      if ((counts.get(d) ?? 0) === puzzle.size) {
        done.add(String(d));
      }
    }
    return done;
  }, [puzzle.cells, puzzle.size, inputs]);

  return (
    <div className="animate-screen-enter min-h-screen w-full px-3 py-2 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:gap-5">
        {/* Compact Top Playing HUD */}
        <header className="gheader flex items-center justify-between gap-2 px-2.5 py-2 sm:gap-3 sm:px-5 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onExitToTitle}
              aria-label="العودة للشاشة الرئيسية"
              className="gbtn gbtn-surface flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl sm:min-h-[44px] sm:min-w-[44px]"
            >
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
            </button>
            <SudokuGameIcon className="hidden h-9 w-9 shrink-0 drop-shadow-[0_2px_0_rgba(15,118,110,0.22)] sm:block" />
            <div className="min-w-0">
              <div className="font-game flex items-center gap-1 whitespace-nowrap text-xs font-extrabold text-[#1E293B] dark:text-slate-100 sm:gap-1.5 sm:text-sm">
                <span>سودوكو</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[#0D9488] dark:text-[#2DD4BF]">{cfg.labelAr}</span>
                {dailyWorkoutStage && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-[12px] font-extrabold text-[#B45309] dark:text-[#FBBF24] sm:text-xs">
                      التمرين ({dailyWorkoutStage.stage}/3)
                    </span>
                  </>
                )}
              </div>
              <p className="truncate font-num text-[12px] font-semibold text-[#52627A] dark:text-slate-400 sm:text-xs">
                {puzzle.size}×{puzzle.size} · {progress.filledCount}/{progress.totalCells} خانة
              </p>
            </div>
          </div>

          {/* Live HUD & Controls */}
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onToggleInstantVerify}
                aria-pressed={instantVerify}
                aria-label={instantVerify ? 'إيقاف التحقق الفوري' : 'تفعيل التحقق الفوري'}
                title={instantVerify ? 'التحقق الفوري مفعل' : 'التحقق الفوري متوقف'}
                className={`gbtn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold sm:min-h-[40px] sm:px-3 ${
                  instantVerify ? 'gbtn-soft-teal' : 'gbtn-surface text-[#52627A] dark:text-slate-400'
                }`}
              >
                <Eye className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                <span className="hidden sm:inline">تحقق فوري</span>
              </button>

              <button
                type="button"
                onClick={onPause}
                aria-label="إيقاف مؤقت"
                className="gbtn gbtn-surface flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl sm:min-h-[40px] sm:min-w-[40px]"
              >
                <Pause className="h-4 w-4" strokeWidth={2.5} />
              </button>

              {showHeaderOfflineIcon && (
                <button
                  type="button"
                  data-testid="header-offline-icon"
                  onClick={onShowOfflineBanner}
                  title="وضع عدم الاتصال"
                  aria-label="وضع عدم الاتصال"
                  className="gbtn gbtn-soft-amber flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl sm:min-h-[40px] sm:min-w-[40px]"
                >
                  <WifiOff className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <div
                className="flex items-center gap-1.5 text-xs font-extrabold text-[#1E293B] dark:text-slate-100 sm:text-sm"
                aria-label="الوقت والأخطاء"
              >
                <span data-testid="hud-timer" className="font-num">
                  {formatDuration(elapsedSeconds)}
                </span>
                {mistakes > 0 && (
                  <span className="hidden font-num text-xs font-bold text-rose-600 dark:text-rose-400 sm:inline">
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
                className="gbtn gbtn-soft-amber inline-flex min-h-[30px] items-center gap-1 rounded-xl px-2 text-xs font-extrabold sm:min-h-[32px] sm:px-2.5"
              >
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                <span className="font-num">{hintsRemaining}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Play Area: Sudoku Board + Keypad */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-12">
          <div
            data-testid="puzzle-board-frame"
            className="gcard-teal relative flex h-full flex-col items-center px-2.5 py-3 sm:p-5 lg:col-span-7"
          >
              <SudokuGrid
                puzzle={puzzle}
                inputs={inputs}
                notes={notes}
                selectedCellIndex={selectedCellIndex}
                hintedIndices={hintedIndices}
                progress={progress}
                instantVerify={instantVerify}
                onSelectCell={onSelectCell}
              />

              {hintReason && (
                <div
                  data-testid="hint-explanation"
                  role="status"
                  className="mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-xl border-2 border-[#F59E0B] bg-[#FFF8E6] px-3 py-1.5 text-xs font-bold text-[#92400E] shadow-[0_2px_0_rgba(180,83,9,0.2)] dark:border-[#FBBF24]/60 dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]"
                >
                  <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#D97706] dark:text-[#FBBF24]" strokeWidth={2.4} aria-hidden="true" />
                  <span className="truncate">{hintReason}</span>
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-center sm:mt-3 sm:gap-2.5">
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
                        className={`h-4 w-4 transition-all duration-200 ${
                          active
                            ? 'fill-rose-500 text-rose-600'
                            : 'scale-90 fill-slate-200 text-slate-300 opacity-60 dark:fill-slate-800 dark:text-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                    );
                  })}
                </div>
                <span aria-hidden="true" className="text-[12px] text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <p className="text-[12px] font-semibold text-[#52627A] dark:text-slate-400 sm:text-xs">
                  أرقام 1 إلى {puzzle.size} دون تكرار في الصف أو العمود أو المربع
                </p>
              </div>

              {/* Standalone Victory Checkmark (2 seconds before Victory Modal) */}
              {gameStatus === 'victory' && victorySummary && !showVictoryModal && (
                <div
                  aria-live="polite"
                  aria-label="تم حل اللغز بنجاح"
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                >
                  <div
                    data-testid="victory-checkmark-badge"
                    className="animate-victory-check flex h-24 w-24 items-center justify-center rounded-full border-[4px] border-[#0F766E] bg-[#14B8A6] text-white shadow-[0_6px_0_#0F766E,0_14px_30px_rgba(20,184,166,0.45)]"
                  >
                    <Check className="h-12 w-12 stroke-[3.5]" aria-hidden="true" />
                  </div>
                </div>
              )}
          </div>

          {/* Keypad & Controls Column */}
          <div className="flex flex-col gap-2 sm:gap-3 lg:col-span-5">
            <NumberPad
              disabled={!canEditSelected}
              maxDigit={puzzle.size}
              hideZero
              notesMode={notesMode}
              onToggleNotesMode={onToggleNotesMode}
              completedDigits={notesMode ? undefined : completedDigits}
              onDigit={onDigit}
              onBackspace={onBackspace}
              onRestart={onRestartPuzzle}
              restartLabel={dailyWorkoutStage ? 'إعادة المرحلة' : 'إعادة البدء'}
              onNextPuzzle={dailyWorkoutStage ? undefined : onNextPuzzle}
            />

            <p className="hidden text-center text-xs font-semibold text-[#52627A] dark:text-slate-400 lg:block">
              اختصارات لوحة المفاتيح: الأرقام للإدخال · الأسهم للتنقل · N ملاحظات · H تلميح · P إيقاف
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
          className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#0F172A]/68 px-4 pt-10 pb-8 sm:pt-16"
        >
          <div className="gmodal animate-screen-enter w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#14B8A6] bg-[#E6FAF7] text-[#0D9488] shadow-[0_3px_0_rgba(15,118,110,0.22)] dark:bg-[#14B8A6]/20 dark:text-[#2DD4BF]">
              <Pause className="h-7 w-7" strokeWidth={2.6} />
            </div>
            <h2 className="font-game text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
              استراحة قصيرة
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#52627A] dark:text-slate-400">
              سودوكو {puzzle.size}×{puzzle.size} · {cfg.labelAr} ·{' '}
              <span className="font-num font-bold">{formatDuration(elapsedSeconds)}</span>
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="gbtn gbtn-teal gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>متابعة اللعب</span>
              </button>
              <button
                type="button"
                onClick={onRestartPuzzle}
                className="gbtn gbtn-surface flex min-h-[48px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
              >
                إعادة هذا اللغز
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-soft-teal flex min-h-[46px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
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
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/72 px-4 pt-8 pb-8 sm:pt-14"
        >
          <div className="gmodal animate-victory-check w-full max-w-md border-[#14B8A6] p-6 text-center sm:p-7">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#0F766E] bg-[#14B8A6] text-white shadow-[0_4px_0_#0F766E]">
              <Check className="h-9 w-9 stroke-[3.5]" aria-hidden="true" />
            </div>
            <h2 className="font-game text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
              {dailyWorkoutStage
                ? `أنهيت المرحلة ${dailyWorkoutStage.stage} من ${dailyWorkoutStage.totalStages}!`
                : 'أحسنت! حل متقن'}
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#52627A] dark:text-slate-400">
              {dailyWorkoutStage
                ? `التمرين اليومي الشامل · نقاط المرحلة ${victorySummary.score}`
                : `سودوكو ${puzzle.size}×${puzzle.size} · ${cfg.labelAr}`}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border-2 border-[#3B5BDB]/30 bg-[#EEF2FF] p-3 shadow-[0_3px_0_rgba(59,91,219,0.16)] dark:border-[#3B5BDB]/40 dark:bg-[#3B5BDB]/15">
                <p className="text-[12px] font-bold text-[#2B44B0] dark:text-[#A5B4FC]">
                  {dailyWorkoutStage ? 'المجموع' : 'النقاط'}
                </p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#3B5BDB] dark:text-[#748FFC]">
                  {dailyWorkoutStage
                    ? dailyWorkoutStage.cumulativeScore
                    : victorySummary.score}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] p-3 shadow-[0_3px_0_var(--game-btn-ledge)] dark:border-[#2C3D5E] dark:bg-[#1E2B45]">
                <p className="text-[12px] font-bold text-[#52627A] dark:text-slate-400">الوقت</p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#1E293B] dark:text-slate-100">
                  {formatDuration(victorySummary.elapsedSeconds)}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#14B8A6]/40 bg-[#E6FAF7] p-3 shadow-[0_3px_0_rgba(15,118,110,0.16)] dark:border-[#14B8A6]/45 dark:bg-[#14B8A6]/15">
                <p className="text-[12px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">الدقة</p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]">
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
                  className="gbtn gbtn-amber gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>الانتقال للمرحلة 3: كلمات متقاطعة</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  data-testid="victory-next-btn"
                  onClick={onNextPuzzle}
                  className="gbtn gbtn-teal gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>اللغز التالي</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-surface flex min-h-[46px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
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
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/72 px-4 pt-8 pb-8 sm:pt-14"
        >
          <div className="gmodal animate-screen-enter w-full max-w-md border-rose-400 p-6 text-center sm:p-7">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-2xl border-2 border-rose-200 bg-rose-50 px-3.5 py-2 dark:border-rose-900/70 dark:bg-rose-950/50">
              {Array.from({ length: MAX_MISTAKES }).map((_, idx) => (
                <Heart
                  key={idx}
                  className="h-5 w-5 fill-slate-200 text-slate-300 dark:fill-slate-800 dark:text-slate-700"
                  aria-hidden="true"
                />
              ))}
            </div>

            <h2 className="font-game text-xl font-extrabold text-[#1E293B] dark:text-slate-100 sm:text-2xl">
              شغل مخك شويه المره الجايه 😄
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#52627A] dark:text-slate-400">
              خلصت كل المحاولات
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                data-testid="gameover-retry-btn"
                onClick={onRestartPuzzle}
                className="gbtn gbtn-teal gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                <span>{dailyWorkoutStage ? 'إعادة هذه المرحلة' : 'إعادة هذا اللغز'}</span>
              </button>
              {!dailyWorkoutStage && (
                <button
                  type="button"
                  data-testid="gameover-next-btn"
                  onClick={onNextPuzzle}
                  className="gbtn gbtn-surface flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold"
                >
                  <Sparkles className="h-4 w-4 text-[#F59E0B]" strokeWidth={2.4} aria-hidden="true" />
                  <span>لغز جديد</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-soft-teal flex min-h-[44px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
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
