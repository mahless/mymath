import {
  ArrowRight,
  Award,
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
import { CROSSWORD_DIFFICULTY_META } from '../engine/crossword';
import { MAX_MISTAKES, formatDuration, getRemainingHearts } from '../engine/scoring';
import type {
  CrosswordDirection,
  CrosswordProgressCheck,
  CrosswordPuzzle,
  CrosswordWordSlot,
  DailyWorkoutSession,
} from '../engine/types';
import { ArabicKeyboard } from './ArabicKeyboard';
import { CrosswordGrid } from './CrosswordGrid';
import { CrosswordGameIcon } from './GameIcons';

interface CrosswordPlayViewProps {
  puzzle: CrosswordPuzzle;
  inputs: Record<number, string>;
  selectedCellIndex: number | null;
  activeDirection: CrosswordDirection;
  hintedIndices: ReadonlySet<number>;
  elapsedSeconds: number;
  hintsRemaining: number;
  mistakes: number;
  instantVerify: boolean;
  progress: CrosswordProgressCheck;
  gameStatus: 'playing' | 'paused' | 'victory' | 'lost';
  victorySummary: { score: number; accuracy: number; elapsedSeconds: number } | null;
  onSelectCell: (index: number) => void;
  onSelectWord: (word: CrosswordWordSlot) => void;
  onToggleDirection?: () => void;
  onChar: (ch: string) => void;
  onBackspace: () => void;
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
  } | null;
  dailyWorkoutCompletedSession?: DailyWorkoutSession | null;
}

export const CrosswordPlayView: React.FC<CrosswordPlayViewProps> = ({
  puzzle,
  inputs,
  selectedCellIndex,
  activeDirection,
  hintedIndices,
  elapsedSeconds,
  hintsRemaining,
  mistakes,
  instantVerify,
  progress,
  gameStatus,
  victorySummary,
  onSelectCell,
  onSelectWord,
  onToggleDirection,
  onChar,
  onBackspace,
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
  dailyWorkoutCompletedSession = null,
}) => {
  const diffMeta = CROSSWORD_DIFFICULTY_META[puzzle.difficulty];
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [clueListTab, setClueListTab] = useState<CrosswordDirection>('across');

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

  const acrossWords = useMemo(
    () => puzzle.words.filter((w) => w.direction === 'across').sort((a, b) => a.number - b.number),
    [puzzle.words]
  );
  const downWords = useMemo(
    () => puzzle.words.filter((w) => w.direction === 'down').sort((a, b) => a.number - b.number),
    [puzzle.words]
  );
  const orderedWords = useMemo(() => [...acrossWords, ...downWords], [acrossWords, downWords]);

  const activeWord = useMemo(() => {
    if (selectedCellIndex !== null) {
      const cell = puzzle.cells[selectedCellIndex];
      if (cell && !cell.isBlack) {
        const targetId =
          activeDirection === 'across'
            ? cell.acrossWordId ?? cell.downWordId
            : cell.downWordId ?? cell.acrossWordId;
        const found = puzzle.words.find((w) => w.id === targetId);
        if (found) return found;
      }
    }
    return orderedWords[0] ?? null;
  }, [puzzle, selectedCellIndex, activeDirection, orderedWords]);

  // Keep clue list tab synced when switching word direction via grid
  useEffect(() => {
    if (activeWord) {
      setClueListTab(activeWord.direction);
    }
  }, [activeWord?.id]);

  const selectedCell = selectedCellIndex !== null ? puzzle.cells[selectedCellIndex] : null;
  const canEditSelected = selectedCell !== null && !selectedCell.isBlack && gameStatus === 'playing';
  const remainingHearts = getRemainingHearts(mistakes);

  const displayedClues = clueListTab === 'across' ? acrossWords : downWords;

  return (
    <div className="animate-screen-enter min-h-screen w-full px-3 py-2 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:gap-4">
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
            <CrosswordGameIcon className="hidden h-9 w-9 shrink-0 drop-shadow-[0_2px_0_rgba(180,83,9,0.22)] sm:block" />
            <div className="min-w-0">
              <div className="font-game flex items-center gap-1 whitespace-nowrap text-xs font-extrabold text-[#1E293B] dark:text-slate-100 sm:gap-1.5 sm:text-sm">
                <span>كلمات متقاطعة</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[#D97706] dark:text-[#FBBF24]">{diffMeta.labelAr}</span>
                {(puzzle.isDaily || dailyWorkoutStage) && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-[#B45309] dark:text-[#FCD34D]">
                      {dailyWorkoutStage ? `التمرين (${dailyWorkoutStage.stage}/3)` : 'يومي'}
                    </span>
                  </>
                )}
              </div>
              <p className="truncate font-num text-[12px] font-semibold text-[#52627A] dark:text-slate-400 sm:text-xs">
                {puzzle.rows}×{puzzle.cols} · {progress.solvedWordIds.size}/{puzzle.words.length}{' '}
                كلمات
              </p>
            </div>
          </div>

          {/* Live Timer & Controls */}
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="cw-instant-verify-btn"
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

        {/* Main Play Area */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-12">
          {/* Flattened Board + Active Clue Banner Column */}
          <div
            data-testid="puzzle-board-frame"
            className="gcard-amber relative flex h-full flex-col items-center gap-3 p-3 sm:gap-3.5 sm:p-5 lg:col-span-7"
          >
              {/* Active Clue Banner directly above board */}
              {activeWord && (() => {
                const canToggleAtCell = Boolean(
                  onToggleDirection &&
                    selectedCell &&
                    !selectedCell.isBlack &&
                    selectedCell.acrossWordId &&
                    selectedCell.downWordId
                );
                return (
                  <div
                    data-testid="active-clue-banner"
                    onClick={canToggleAtCell ? () => onToggleDirection?.() : undefined}
                    role={canToggleAtCell ? 'button' : undefined}
                    tabIndex={canToggleAtCell ? 0 : undefined}
                    onKeyDown={
                      canToggleAtCell
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onToggleDirection?.();
                            }
                          }
                        : undefined
                    }
                    title={canToggleAtCell ? 'اضغط لتبديل الاتجاه (أفقي / رأسي)' : undefined}
                    className={`flex min-h-[54px] w-full items-center justify-center rounded-2xl border-2 border-[#F59E0B]/70 bg-[#FFF8E6] px-4 py-2.5 text-center shadow-[0_3px_0_rgba(180,83,9,0.2)] dark:border-[#FBBF24]/55 dark:bg-[#F59E0B]/16 sm:min-h-[60px] sm:px-6 sm:py-3.5 ${
                      canToggleAtCell
                        ? 'cursor-pointer transition hover:brightness-[0.98]'
                        : ''
                    }`}
                  >
                    <p
                      data-testid="active-clue-text"
                      className="font-game text-base font-extrabold leading-relaxed text-[#1E293B] dark:text-[#FEF3C7] sm:text-xl"
                    >
                      {activeWord.clue}
                    </p>
                  </div>
                );
              })()}

              <CrosswordGrid
                puzzle={puzzle}
                inputs={inputs}
                selectedCellIndex={selectedCellIndex}
                activeDirection={activeDirection}
                hintedIndices={hintedIndices}
                progress={progress}
                instantVerify={instantVerify}
                onSelectCell={onSelectCell}
              />

              <div className="flex flex-wrap items-center justify-center gap-2 text-center sm:gap-2.5">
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
                  تشترك الكلمات في حروف التقاطع
                </p>
              </div>

              {/* Standalone Victory Checkmark (2 seconds before Victory Modal) */}
              {gameStatus === 'victory' && victorySummary && !showVictoryModal && (
                <div
                  aria-live="polite"
                  aria-label="تم حل الشبكة بنجاح"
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

          {/* Arabic Keyboard + Clues Explorer Column */}
          <div className="flex flex-col gap-2.5 sm:gap-3 lg:col-span-5">
            <ArabicKeyboard
              disabled={!canEditSelected}
              onChar={onChar}
              onBackspace={onBackspace}
            />

            <div
              className={`mx-auto grid w-full max-w-lg gap-2 ${
                dailyWorkoutStage ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              <button
                type="button"
                onClick={onRestartPuzzle}
                className="gbtn gbtn-surface flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-3 text-xs font-extrabold"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                <span>{dailyWorkoutStage ? 'إعادة المرحلة' : 'إعادة الشبكة'}</span>
              </button>

              {!dailyWorkoutStage && (
                <button
                  type="button"
                  onClick={onNextPuzzle}
                  className="gbtn gbtn-soft-amber flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-3 text-xs font-extrabold"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                  <span>شبكة أخرى</span>
                </button>
              )}
            </div>

            {/* Organized Across & Down Clues Panel */}
            <section
              aria-label="قائمة الأسئلة والتلميحات"
              className="gcard mx-auto w-full max-w-lg p-3 sm:p-4"
            >
              <div
                role="tablist"
                aria-label="تصنيف التلميحات"
                className="mb-2.5 grid grid-cols-2 gap-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  data-testid="clues-tab-across"
                  aria-selected={clueListTab === 'across'}
                  onClick={() => setClueListTab('across')}
                  className={`gbtn min-h-[38px] rounded-xl px-2 text-xs font-extrabold ${
                    clueListTab === 'across' ? 'gbtn-amber' : 'gbtn-surface text-[#52627A] dark:text-slate-300'
                  }`}
                >
                  أفقي ({acrossWords.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="clues-tab-down"
                  aria-selected={clueListTab === 'down'}
                  onClick={() => setClueListTab('down')}
                  className={`gbtn min-h-[38px] rounded-xl px-2 text-xs font-extrabold ${
                    clueListTab === 'down' ? 'gbtn-amber' : 'gbtn-surface text-[#52627A] dark:text-slate-300'
                  }`}
                >
                  رأسي ({downWords.length})
                </button>
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto pl-1 sm:max-h-64">
                {displayedClues.map((word) => {
                  const isActive = activeWord?.id === word.id;
                  const isSolved = instantVerify && progress.solvedWordIds.has(word.id);
                  return (
                    <button
                      key={word.id}
                      type="button"
                      data-testid={`clue-item-${word.id}`}
                      onClick={() => onSelectWord(word)}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl border-2 px-3 py-2 text-right text-xs font-semibold transition ${
                        isActive
                          ? 'border-[#F59E0B] bg-[#FFF8E6] text-[#1E293B] shadow-[0_2px_0_rgba(180,83,9,0.2)] dark:border-[#FBBF24] dark:bg-[#F59E0B]/18 dark:text-[#FEF3C7]'
                          : isSolved
                            ? 'border-[#14B8A6]/60 bg-[#E6FAF7] text-[#0F766E] dark:border-[#2DD4BF]/50 dark:bg-[#14B8A6]/16 dark:text-[#5EEAD4]'
                            : 'border-[#CBD5E1]/75 bg-[#F4F7FC] text-[#1E293B] hover:border-[#F59E0B]/70 dark:border-[#2C3D5E] dark:bg-[#1E2B45] dark:text-slate-200'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <span className="mt-0.5 inline-flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-1 font-num text-[12px] font-extrabold text-[#1E293B] dark:border-[#3E537C] dark:bg-[#172136] dark:text-[#FBBF24]">
                          {word.number}
                        </span>
                        <span className="leading-relaxed">{word.clue}</span>
                      </div>
                      <span className="mt-0.5 shrink-0 font-num text-[12px] font-bold text-[#52627A] dark:text-slate-400">
                        {isSolved ? (
                          <Check className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" strokeWidth={2.8} />
                        ) : (
                          `(${word.length})`
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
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
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#F59E0B] bg-[#FFF8E6] text-[#B45309] shadow-[0_3px_0_rgba(180,83,9,0.22)] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24]">
              <Pause className="h-7 w-7" strokeWidth={2.6} />
            </div>
            <h2 className="font-game text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
              استراحة قصيرة
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#52627A] dark:text-slate-400">
              كلمات متقاطعة {puzzle.rows}×{puzzle.cols} · {diffMeta.labelAr} ·{' '}
              <span className="font-num font-bold">{formatDuration(elapsedSeconds)}</span>
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="gbtn gbtn-amber gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>متابعة اللعب</span>
              </button>
              <button
                type="button"
                onClick={onRestartPuzzle}
                className="gbtn gbtn-surface flex min-h-[48px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
              >
                إعادة هذه الشبكة
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-soft-amber flex min-h-[46px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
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
          aria-label="تم حل الشبكة بنجاح"
          data-testid="victory-modal"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F172A]/72 px-4 pt-8 pb-8 sm:pt-14"
        >
          <div className="gmodal animate-victory-check w-full max-w-md border-[#F59E0B] p-6 text-center sm:p-7">
            {dailyWorkoutStage && dailyWorkoutCompletedSession ? (
              <>
                <div
                  data-testid="daily-workout-badge-award"
                  className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E293B] shadow-[0_4px_0_#B45309]"
                >
                  <Award className="h-9 w-9" strokeWidth={2.5} aria-hidden="true" />
                </div>
                <h2 className="font-game text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
                  نلت شارة العقل اليومي!
                </h2>
                <p className="mt-1 font-num text-sm font-semibold text-[#52627A] dark:text-slate-400">
                  أتممت المراحل الثلاث بنجاح · {dailyWorkoutCompletedSession.dateStr}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl border-2 border-[#F59E0B]/55 bg-[#FFF8E6] p-3 dark:border-[#FBBF24]/50 dark:bg-[#F59E0B]/16">
                    <p className="text-[12px] font-bold text-[#92400E] dark:text-[#FCD34D]">النقاط</p>
                    <p className="mt-1 font-num text-xl font-extrabold text-[#B45309] dark:text-[#FBBF24]">
                      {dailyWorkoutCompletedSession.totalScore}
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] p-3 dark:border-[#2C3D5E] dark:bg-[#1E2B45]">
                    <p className="text-[12px] font-bold text-[#52627A] dark:text-slate-400">الوقت</p>
                    <p className="mt-1 font-num text-xl font-extrabold text-[#1E293B] dark:text-slate-100">
                      {formatDuration(dailyWorkoutCompletedSession.totalElapsedSeconds)}
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#14B8A6]/45 bg-[#E6FAF7] p-3 dark:border-[#14B8A6]/45 dark:bg-[#14B8A6]/18">
                    <p className="text-[12px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">الدقة</p>
                    <p className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]">
                      {dailyWorkoutCompletedSession.avgAccuracy}%
                    </p>
                  </div>
                </div>

                <div className="mt-4 divide-y-2 divide-[#CBD5E1]/70 rounded-2xl border-2 border-[#CBD5E1] text-xs dark:divide-[#2C3D5E] dark:border-[#2C3D5E]">
                  {dailyWorkoutCompletedSession.completedStages.map((st) => (
                    <div key={st.stage} className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="font-bold text-[#1E293B] dark:text-slate-200">
                        {st.stage}. {st.labelAr}
                      </span>
                      <span className="font-num font-bold text-[#52627A] dark:text-slate-400">
                        {st.score} نقطة · {formatDuration(st.elapsedSeconds)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    data-start="true"
                    data-testid="daily-workout-finish-btn"
                    onClick={onExitToTitle}
                    className="gbtn gbtn-amber gbtn-lg flex min-h-[50px] w-full items-center justify-center rounded-2xl text-base font-extrabold"
                  >
                    العودة للقائمة الرئيسية
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#0F766E] bg-[#14B8A6] text-white shadow-[0_4px_0_#0F766E]">
                  <Check className="h-9 w-9 stroke-[3.5]" aria-hidden="true" />
                </div>
                <h2 className="font-game text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
                  أحسنت! أتممت الشبكة بنجاح
                </h2>
                <p className="mt-1 text-sm font-semibold text-[#52627A] dark:text-slate-400">
                  كلمات متقاطعة {puzzle.rows}×{puzzle.cols} · {diffMeta.labelAr}
                  {puzzle.isDaily ? ' · تحدي اليوم' : ''}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl border-2 border-[#F59E0B]/55 bg-[#FFF8E6] p-3 dark:border-[#FBBF24]/50 dark:bg-[#F59E0B]/16">
                    <p className="text-[12px] font-bold text-[#92400E] dark:text-[#FCD34D]">النقاط</p>
                    <p className="mt-1 font-num text-xl font-extrabold text-[#B45309] dark:text-[#FBBF24]">
                      {victorySummary.score}
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] p-3 dark:border-[#2C3D5E] dark:bg-[#1E2B45]">
                    <p className="text-[12px] font-bold text-[#52627A] dark:text-slate-400">الوقت</p>
                    <p className="mt-1 font-num text-xl font-extrabold text-[#1E293B] dark:text-slate-100">
                      {formatDuration(victorySummary.elapsedSeconds)}
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#14B8A6]/45 bg-[#E6FAF7] p-3 dark:border-[#14B8A6]/45 dark:bg-[#14B8A6]/18">
                    <p className="text-[12px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">الدقة</p>
                    <p className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]">
                      {victorySummary.accuracy}%
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    data-start="true"
                    data-testid="victory-next-btn"
                    onClick={onNextPuzzle}
                    className="gbtn gbtn-amber gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>الشبكة التالية</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExitToTitle}
                    className="gbtn gbtn-surface flex min-h-[46px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
                  >
                    العودة للقائمة الرئيسية
                  </button>
                </div>
              </>
            )}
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
                className="gbtn gbtn-amber gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                <span>{dailyWorkoutStage ? 'إعادة هذه المرحلة' : 'إعادة هذه الشبكة'}</span>
              </button>
              {!dailyWorkoutStage && (
                <button
                  type="button"
                  data-testid="gameover-next-btn"
                  onClick={onNextPuzzle}
                  className="gbtn gbtn-surface flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold"
                >
                  <Sparkles className="h-4 w-4 text-[#F59E0B]" strokeWidth={2.4} aria-hidden="true" />
                  <span>شبكة جديدة</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-soft-amber flex min-h-[44px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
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
