import {
  ArrowRight,
  Bot,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
  Users,
  WifiOff,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatDuration } from '../engine/scoring';
import type { XOBoardState, XOGameConfig, XOMark, XOScoreboard } from '../engine/types';
import {
  XO_DIFFICULTY_META,
  XO_SERIES_META,
  XO_VARIANT_META,
  getSeriesTargetWins,
  getSeriesWinner,
  needsPieceSelectionToMove,
} from '../engine/xo';
import { XOGrid } from './XOGrid';

interface XOPlayViewProps {
  config: XOGameConfig;
  game: XOBoardState;
  scoreboard: XOScoreboard;
  playerName?: string;
  elapsedSeconds: number;
  hintsUsed: number;
  hintedCellIndex: number | null;
  hintedRemoveIndex?: number | null;
  selectedPieceIndex?: number | null;
  selectedCellIndex?: number | null;
  isAIThinking: boolean;
  gameStatus: 'playing' | 'paused' | 'victory';
  onSelectCell: (index: number) => void;
  onUndo: () => void;
  onHint: () => void;
  onNextRound: () => void;
  onRestartRound: () => void;
  onResetSeries: () => void;
  onPause: () => void;
  onResume: () => void;
  onExitToTitle: () => void;
  showHeaderOfflineIcon?: boolean;
  onShowOfflineBanner?: () => void;
}

export const XOPlayView: React.FC<XOPlayViewProps> = ({
  config,
  game,
  scoreboard,
  playerName,
  elapsedSeconds,
  hintedCellIndex,
  hintedRemoveIndex = null,
  selectedPieceIndex = null,
  selectedCellIndex = null,
  isAIThinking,
  gameStatus,
  onSelectCell,
  onUndo,
  onHint,
  onNextRound,
  onRestartRound,
  onResetSeries,
  onPause,
  onResume,
  onExitToTitle,
  showHeaderOfflineIcon = false,
  onShowOfflineBanner,
}) => {
  const variantMeta = XO_VARIANT_META[config.variant];
  const diffMeta = XO_DIFFICULTY_META[config.difficulty];
  const seriesMeta = XO_SERIES_META[config.seriesFormat];
  const targetWins = getSeriesTargetWins(config.seriesFormat);
  const seriesWinner = getSeriesWinner(scoreboard, config.seriesFormat);
  const [showSeriesModal, setShowSeriesModal] = useState(false);

  useEffect(() => {
    if (seriesWinner === null) {
      setShowSeriesModal(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowSeriesModal(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [seriesWinner, scoreboard.roundNumber]);

  const customName = playerName?.trim() || '';

  const mustSelectPiece = needsPieceSelectionToMove(game);
  const aiMark: XOMark = config.playerMark === 'X' ? 'O' : 'X';
  const isHumanTurn =
    game.winner === null &&
    !isAIThinking &&
    gameStatus === 'playing' &&
    (config.mode === 'pvp' || game.turn === config.playerMark);

  const canUndo =
    game.winner === null &&
    !isAIThinking &&
    gameStatus === 'playing' &&
    (config.mode === 'pvp'
      ? game.moveHistory.length >= 1
      : game.moveHistory.some((m) => m.mark === config.playerMark));

  const xName =
    config.mode === 'ai'
      ? config.playerMark === 'X'
        ? customName || 'أنت'
        : 'الذكاء'
      : customName || 'اللاعب 1';
  const oName =
    config.mode === 'ai'
      ? config.playerMark === 'O'
        ? customName || 'أنت'
        : 'الذكاء'
      : 'اللاعب 2';

  const renderTurnBanner = () => {
    if (game.winner === 'draw') {
      return (
        <div
          data-testid="xo-status-banner"
          className="mb-2 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 sm:text-sm"
        >
          <span>تعادل عادل في هذه الجولة</span>
        </div>
      );
    }

    if (game.winner === 'X' || game.winner === 'O') {
      const winnerName =
        config.mode === 'ai'
          ? game.winner === config.playerMark
            ? `فزت بالجولة (${game.winner})`
            : `فاز الذكاء الاصطناعي (${game.winner})`
          : game.winner === 'X'
            ? 'فاز اللاعب 1 (X)'
            : 'فاز اللاعب 2 (O)';

      const playerWon = config.mode === 'pvp' || game.winner === config.playerMark;
      return (
        <div
          data-testid="xo-status-banner"
          className={`mb-2 flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold sm:text-sm ${
            playerWon
              ? 'border-emerald-300 bg-emerald-50/90 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50/90 text-rose-800 dark:border-rose-700/70 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{winnerName}</span>
        </div>
      );
    }

    if (config.mode === 'ai' && (isAIThinking || game.turn === aiMark)) {
      return (
        <div
          data-testid="xo-status-banner"
          className="mb-2 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 sm:text-sm"
        >
          <Bot className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span>دور الذكاء الاصطناعي ({aiMark})...</span>
        </div>
      );
    }

    const turnText =
      config.mode === 'ai'
        ? `دورك الآن (${config.playerMark})`
        : game.turn === 'X'
          ? 'دور اللاعب 1 (X)'
          : 'دور اللاعب 2 (O)';

    return (
      <div
        data-testid="xo-status-banner"
        className={`mb-2 flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold sm:text-sm ${
          game.turn === 'X'
            ? 'border-indigo-200 bg-indigo-50/80 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300'
            : 'border-rose-200 bg-rose-50/80 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300'
        }`}
      >
        <span>{turnText}</span>
      </div>
    );
  };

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
                <span>X.O</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-indigo-600 dark:text-indigo-400">{variantMeta.labelAr}</span>
              </div>
              <p className="truncate text-[13px] text-slate-500 dark:text-slate-400 sm:text-xs font-num">
                {config.mode === 'ai' ? (
                  <>
                    <span className="sm:hidden">ضد Ai</span>
                    <span className="hidden sm:inline">ضد Ai ({diffMeta.labelAr})</span>
                  </>
                ) : (
                  'لاعبان'
                )}{' '}
                · ج {scoreboard.roundNumber}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="xo-undo-btn"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="تراجع عن النقلة"
                title="تراجع"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:min-h-[40px] sm:min-w-[40px]"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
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
                className="font-num text-xs font-semibold text-slate-800 dark:text-slate-100 sm:text-sm"
              >
                {formatDuration(elapsedSeconds)}
              </span>

              <button
                type="button"
                data-testid="xo-hint-btn"
                onClick={onHint}
                disabled={!isHumanTurn}
                aria-label="اقتراح أفضل نقلة"
                title="اقتراح أفضل نقلة"
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/80 px-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-40 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-300 sm:min-h-[32px] sm:px-2.5"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">اقتراح</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Play Area */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-12">
          {/* Focal X.O Board */}
          <div
            data-testid="puzzle-board-frame"
            className="rounded-3xl bg-gradient-to-br from-indigo-500 via-sky-400 to-teal-400 p-[1px] shadow-[0_0_20px_rgba(79,70,229,0.22),0_0_8px_rgba(20,184,166,0.16)] dark:from-indigo-400 dark:via-sky-400 dark:to-teal-300 dark:shadow-[0_0_24px_rgba(99,102,241,0.35),0_0_12px_rgba(45,212,191,0.24)] lg:col-span-7"
          >
            <div className="relative flex flex-col items-center rounded-[23px] bg-white px-3 py-3.5 dark:bg-slate-900 sm:p-6">
              {renderTurnBanner()}

              <XOGrid
                game={game}
                expiringCellIndex={null}
                hintedCellIndex={hintedCellIndex}
                hintedRemoveIndex={hintedRemoveIndex}
                selectedPieceIndex={selectedPieceIndex}
                selectedCellIndex={selectedCellIndex}
                mustSelectPiece={isHumanTurn && mustSelectPiece}
                disabled={!isHumanTurn}
                onSelectCell={onSelectCell}
              />

              <p
                data-testid="xo-helper-text"
                className="mt-3 text-center text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 sm:text-xs"
              >
                {seriesWinner !== null && !showSeriesModal
                  ? 'يمكنك مشاهدة الحركة الأخيرة قبل ظهور نافذة النتيجة'
                  : config.variant === 'infinity3' && isHumanTurn && mustSelectPiece
                    ? selectedPieceIndex === null
                      ? 'اختر إحدى قطعك الثلاث (بإطار أصفر) ثم اضغط على مربع فارغ لنقلها'
                      : 'الآن اضغط على مربع فارغ لنقل القطعة المحددة بالإطار الأصفر'
                    : variantMeta.subtitleAr}
              </p>

              {game.winner !== null && !seriesWinner && (
                <div className="mt-4 flex w-full max-w-xs items-center gap-2">
                  <button
                    type="button"
                    data-testid="xo-next-round-btn"
                    onClick={onNextRound}
                    className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>الجولة التالية</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Scoreboard & Match Controls Column */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            {/* Live Scoreboard */}
            <section
              aria-label="لوحة النتائج"
              className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {config.mode === 'ai' ? (
                    <Bot className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  ) : (
                    <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  )}
                  <span>النتيجة المباشرة</span>
                </h2>
                <span className="font-num text-xs text-slate-500 dark:text-slate-400">
                  {seriesMeta.labelAr}
                  {targetWins !== null ? ` (أول من يصل إلى ${targetWins})` : ''}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div
                  className={`rounded-2xl border p-3 text-center transition ${
                    game.winner === null && game.turn === 'X'
                      ? 'border-indigo-400 bg-indigo-50/75 dark:border-indigo-500 dark:bg-indigo-950/45'
                      : 'border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/60'
                  }`}
                >
                  <p className="truncate text-[13px] font-semibold text-indigo-700 dark:text-indigo-300">
                    <bdi>{xName}</bdi> <span>(X)</span>
                  </p>
                  <p
                    data-testid="xo-score-x"
                    className="mt-1 font-num text-2xl font-bold text-slate-900 dark:text-slate-100"
                  >
                    {scoreboard.xWins}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-800/60">
                  <p className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                    التعادل
                  </p>
                  <p
                    data-testid="xo-score-draw"
                    className="mt-1 font-num text-2xl font-bold text-slate-700 dark:text-slate-200"
                  >
                    {scoreboard.draws}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-3 text-center transition ${
                    game.winner === null && game.turn === 'O'
                      ? 'border-rose-400 bg-rose-50/75 dark:border-rose-500 dark:bg-rose-950/45'
                      : 'border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/60'
                  }`}
                >
                  <p className="truncate text-[13px] font-semibold text-rose-700 dark:text-rose-300">
                    <bdi>{oName}</bdi> <span>(O)</span>
                  </p>
                  <p
                    data-testid="xo-score-o"
                    className="mt-1 font-num text-2xl font-bold text-slate-900 dark:text-slate-100"
                  >
                    {scoreboard.oWins}
                  </p>
                </div>
              </div>
            </section>

            {/* Quick Round Controls */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="xo-restart-round-btn"
                onClick={onRestartRound}
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>إعادة الجولة</span>
              </button>
              <button
                type="button"
                data-testid="xo-reset-series-btn"
                onClick={onResetSeries}
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>سلسلة جديدة</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pause Overlay Modal */}
      {gameStatus === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="اللعبة متوقفة مؤقتًا"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">إيقاف مؤقت</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              الجولة الحالية محفوظة تلقائيًا.
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>استئناف اللعب</span>
              </button>
              <button
                type="button"
                onClick={onRestartRound}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة هذه الجولة</span>
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                العودة للقائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Series Complete Overlay Modal */}
      {seriesWinner !== null && showSeriesModal && gameStatus !== 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="نهاية السلسلة"
          data-testid="xo-series-modal"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
              <Trophy className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
              {config.mode === 'ai'
                ? seriesWinner === config.playerMark
                  ? 'مبارك! فزت بالسلسلة'
                  : 'فاز الذكاء الاصطناعي بالسلسلة'
                : seriesWinner === 'X'
                  ? 'فاز اللاعب 1 (X) بالسلسلة'
                  : 'فاز اللاعب 2 (O) بالسلسلة'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              X.O · {variantMeta.labelAr} · {seriesMeta.labelAr}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <div>
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  <bdi>{xName}</bdi> <span>(X)</span>
                </p>
                <p className="mt-1 font-num text-lg font-bold text-indigo-600 dark:text-indigo-400">
                  {scoreboard.xWins}
                </p>
              </div>
              <div>
                <p className="text-[13px] text-slate-500 dark:text-slate-400">التعادل</p>
                <p className="mt-1 font-num text-lg font-bold text-slate-900 dark:text-slate-100">
                  {scoreboard.draws}
                </p>
              </div>
              <div>
                <p className="text-[13px] text-slate-500 dark:text-slate-400">
                  <bdi>{oName}</bdi> <span>(O)</span>
                </p>
                <p className="mt-1 font-num text-lg font-bold text-rose-600 dark:text-rose-400">
                  {scoreboard.oWins}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                data-start="true"
                data-testid="xo-play-again-btn"
                onClick={onResetSeries}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
              >
                <Sparkles className="h-4 w-4" />
                <span>العب سلسلة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                العودة للشاشة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
