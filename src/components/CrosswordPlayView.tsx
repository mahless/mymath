import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CROSSWORD_DIFFICULTY_META } from '../engine/crossword';
import { formatDuration } from '../engine/scoring';
import type {
  CrosswordDirection,
  CrosswordProgressCheck,
  CrosswordPuzzle,
  CrosswordWordSlot,
  DailyWorkoutSession,
} from '../engine/types';
import { ArabicKeyboard } from './ArabicKeyboard';
import { CrosswordGrid } from './CrosswordGrid';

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
  gameStatus: 'playing' | 'paused' | 'victory';
  victorySummary: { score: number; accuracy: number; elapsedSeconds: number } | null;
  onSelectCell: (index: number) => void;
  onSelectWord: (word: CrosswordWordSlot) => void;
  onToggleDirection: () => void;
  onChar: (ch: string) => void;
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
  instantVerify,
  progress,
  gameStatus,
  victorySummary,
  onSelectCell,
  onSelectWord,
  onToggleDirection,
  onChar,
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
  const canToggleSelectedDir = Boolean(
    selectedCell && selectedCell.acrossWordId && selectedCell.downWordId
  );

  const stepClue = (delta: 1 | -1) => {
    if (orderedWords.length === 0) return;
    const curIdx = activeWord ? orderedWords.findIndex((w) => w.id === activeWord.id) : 0;
    const nextIdx = (curIdx + delta + orderedWords.length) % orderedWords.length;
    onSelectWord(orderedWords[nextIdx]);
  };

  const displayedClues = clueListTab === 'across' ? acrossWords : downWords;

  return (
    <div className="min-h-screen w-full px-3 py-2 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:gap-4">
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
                <span>كلمات متقاطعة</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-indigo-600 dark:text-indigo-400">{diffMeta.labelAr}</span>
                {(puzzle.isDaily || dailyWorkoutStage) && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-amber-600 dark:text-amber-400">
                      {dailyWorkoutStage ? `التمرين اليومي (${dailyWorkoutStage.stage}/3)` : 'تحدي اليوم'}
                    </span>
                  </>
                )}
              </div>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs font-num">
                {puzzle.rows}×{puzzle.cols} · {progress.solvedWordIds.size}/{puzzle.words.length}{' '}
                كلمات
              </p>
            </div>
          </div>

          {/* Live Timer & Controls (Top: Eye & Pause, Bottom: Timer & Hints) */}
          <div className="flex shrink-0 flex-col items-end gap-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="cw-instant-verify-btn"
                onClick={onToggleInstantVerify}
                aria-pressed={instantVerify}
                aria-label={instantVerify ? 'إيقاف التحقق الفوري' : 'تفعيل التحقق الفوري'}
                title={instantVerify ? 'التحقق الفوري مفعل' : 'التحقق الفوري متوقف'}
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
              <span
                data-testid="hud-timer"
                aria-label="الوقت"
                className="font-num text-xs font-semibold text-slate-800 dark:text-slate-100 sm:text-sm"
              >
                {formatDuration(elapsedSeconds)}
              </span>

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

        {/* Main Play Area */}
        <div className="grid grid-cols-1 items-start gap-2.5 sm:gap-5 lg:grid-cols-12">
          {/* Board + Active Clue Banner Column */}
          <div
            data-testid="puzzle-board-frame"
            className="rounded-3xl bg-gradient-to-br from-indigo-500 via-sky-400 to-teal-400 p-[1px] shadow-[0_0_20px_rgba(79,70,229,0.22),0_0_8px_rgba(20,184,166,0.16)] dark:from-indigo-400 dark:via-sky-400 dark:to-teal-300 dark:shadow-[0_0_24px_rgba(99,102,241,0.35),0_0_12px_rgba(45,212,191,0.24)] lg:col-span-7"
          >
            <div className="relative flex h-full flex-col items-center gap-2.5 rounded-[23px] bg-white px-2.5 py-2.5 dark:bg-slate-900 sm:gap-3.5 sm:p-5">
              {/* Active Clue Banner directly above board */}
              {activeWord && (
                <div
                  data-testid="active-clue-banner"
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/75 px-3 py-2 dark:border-indigo-800/70 dark:bg-indigo-950/40"
                >
                  <button
                    type="button"
                    onClick={() => stepClue(-1)}
                    aria-label="السؤال السابق"
                    className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-700 transition hover:bg-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <div className="min-w-0 flex-1 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                      <span className="font-num">
                        {activeWord.number}{' '}
                        {activeWord.direction === 'across' ? 'أفقي' : 'رأسي'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-num">{activeWord.length} أحرف</span>
                      {canToggleSelectedDir && (
                        <button
                          type="button"
                          onClick={onToggleDirection}
                          aria-label="تبديل الاتجاه"
                          className="inline-flex items-center gap-0.5 rounded-lg bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 shadow-2xs transition hover:bg-white dark:bg-slate-800 dark:text-indigo-300"
                        >
                          <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                          <span>تبديل</span>
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100 sm:text-sm">
                      {activeWord.clue}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => stepClue(1)}
                    aria-label="السؤال التالي"
                    className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-700 transition hover:bg-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              )}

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

              {/* Standalone Glowing Checkmark (2 seconds before Victory Modal) */}
              {gameStatus === 'victory' && victorySummary && !showVictoryModal && (
                <div
                  aria-live="polite"
                  aria-label="تم حل الشبكة بنجاح"
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                >
                  <div
                    data-testid="victory-checkmark-badge"
                    className="animate-victory-check flex h-24 w-24 items-center justify-center rounded-full border-[3px] border-emerald-500 bg-white text-emerald-600 shadow-[0_0_32px_rgba(16,185,129,0.7)] dark:border-emerald-400 dark:text-emerald-600 dark:shadow-[0_0_36px_rgba(52,211,153,0.75)]"
                  >
                    <Check className="h-12 w-12 stroke-[3]" aria-hidden="true" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Arabic Keyboard + Clues Explorer Column */}
          <div className="flex flex-col gap-2.5 sm:gap-3 lg:col-span-5">
            <ArabicKeyboard
              disabled={!canEditSelected}
              onChar={onChar}
              onBackspace={onBackspace}
            />

            <div
              className={`mx-auto grid w-full max-w-lg gap-1.5 sm:gap-2 ${
                dailyWorkoutStage ? 'grid-cols-3' : 'grid-cols-4'
              }`}
            >
              <button
                type="button"
                disabled={!canToggleSelectedDir}
                data-testid="kbd-toggle-dir"
                onClick={onToggleDirection}
                aria-label={activeDirection === 'across' ? 'تبديل إلى رأسي' : 'تبديل إلى أفقي'}
                className="flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50/80 px-1.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 active:scale-95 disabled:opacity-40 dark:border-indigo-700/60 dark:bg-indigo-950/60 dark:text-indigo-300 sm:px-2.5 sm:text-xs"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeDirection === 'across' ? 'أفقي' : 'رأسي'}</span>
              </button>

              <button
                type="button"
                disabled={!canEditSelected}
                data-testid="kbd-clear"
                onClick={onClearCell}
                aria-label="مسح الخانة"
                className="flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 sm:px-2.5 sm:text-xs"
              >
                <Eraser className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>مسح</span>
              </button>

              <button
                type="button"
                onClick={onRestartPuzzle}
                className="flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 sm:px-2.5 sm:text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{dailyWorkoutStage ? 'إعادة المرحلة' : 'إعادة الشبكة'}</span>
              </button>

              {!dailyWorkoutStage && (
                <button
                  type="button"
                  onClick={onNextPuzzle}
                  className="flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 sm:px-2.5 sm:text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>شبكة أخرى</span>
                </button>
              )}
            </div>

            {/* Organized Across & Down Clues Panel */}
            <section
              aria-label="قائمة الأسئلة والتلميحات"
              className="mx-auto w-full max-w-lg rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4"
            >
              <div
                role="tablist"
                aria-label="تصنيف التلميحات"
                className="mb-2.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
              >
                <button
                  type="button"
                  role="tab"
                  data-testid="clues-tab-across"
                  aria-selected={clueListTab === 'across'}
                  onClick={() => setClueListTab('across')}
                  className={`min-h-[36px] rounded-lg px-2 text-xs font-bold transition ${
                    clueListTab === 'across'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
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
                  className={`min-h-[36px] rounded-lg px-2 text-xs font-bold transition ${
                    clueListTab === 'down'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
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
                      className={`flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs transition ${
                        isActive
                          ? 'border-indigo-400 bg-indigo-50/90 text-indigo-950 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100'
                          : isSolved
                            ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                            : 'border-slate-100 bg-slate-50/70 text-slate-800 hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:border-indigo-700'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <span className="mt-0.5 inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-md bg-white px-1 font-num text-[11px] font-bold text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300">
                          {word.number}
                        </span>
                        <span className="leading-relaxed">{word.clue}</span>
                      </div>
                      <span className="mt-0.5 shrink-0 font-num text-[11px] text-slate-400 dark:text-slate-500">
                        {isSolved ? (
                          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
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
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              استراحة قصيرة
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              كلمات متقاطعة {puzzle.rows}×{puzzle.cols} · {diffMeta.labelAr} ·{' '}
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
                إعادة هذه الشبكة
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
          aria-label="تم حل الشبكة بنجاح"
          data-testid="victory-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-7">
            {dailyWorkoutStage && dailyWorkoutCompletedSession ? (
              <>
                <div
                  data-testid="daily-workout-badge-award"
                  className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300 bg-amber-50 text-amber-600 shadow-xs dark:border-amber-600/50 dark:bg-amber-950/60 dark:text-amber-400"
                >
                  <Award className="h-9 w-9" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  نلت شارة العقل اليومي!
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-num">
                  أتممت المراحل الثلاث بنجاح · {dailyWorkoutCompletedSession.dateStr}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl bg-amber-50/70 p-3 dark:bg-amber-950/30">
                    <p className="text-xs text-slate-500 dark:text-slate-400">النقاط المجمّعة</p>
                    <p className="mt-1 font-num text-xl font-bold text-amber-700 dark:text-amber-300">
                      {dailyWorkoutCompletedSession.totalScore}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                    <p className="text-xs text-slate-500 dark:text-slate-400">الوقت الكلي</p>
                    <p className="mt-1 font-num text-xl font-bold text-slate-900 dark:text-slate-100">
                      {formatDuration(dailyWorkoutCompletedSession.totalElapsedSeconds)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                    <p className="text-xs text-slate-500 dark:text-slate-400">متوسط الدقة</p>
                    <p className="mt-1 font-num text-xl font-bold text-teal-600 dark:text-teal-400">
                      {dailyWorkoutCompletedSession.avgAccuracy}%
                    </p>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-100 text-xs dark:divide-slate-800 dark:border-slate-800">
                  {dailyWorkoutCompletedSession.completedStages.map((st) => (
                    <div key={st.stage} className="flex items-center justify-between px-3.5 py-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {st.stage}. {st.labelAr}
                      </span>
                      <span className="font-num text-slate-500 dark:text-slate-400">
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
                    className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-indigo-600 font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
                  >
                    العودة للقائمة الرئيسية
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  أحسنت! أتممت الشبكة بنجاح
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  كلمات متقاطعة {puzzle.rows}×{puzzle.cols} · {diffMeta.labelAr}
                  {puzzle.isDaily ? ' · تحدي اليوم' : ''}
                </p>

                <div className="mt-6 grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/80">
                    <p className="text-xs text-slate-500 dark:text-slate-400">النقاط</p>
                    <p className="mt-1 font-num text-xl font-bold text-indigo-600 dark:text-indigo-400">
                      {victorySummary.score}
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
                  <button
                    type="button"
                    data-start="true"
                    data-testid="victory-next-btn"
                    onClick={onNextPuzzle}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>الشبكة التالية</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExitToTitle}
                    className="flex min-h-[46px] w-full items-center justify-center rounded-xl border border-slate-200 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    العودة للقائمة الرئيسية
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
