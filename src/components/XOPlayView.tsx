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
import { XOGameIcon } from './GameIcons';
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
          className="font-game flex items-center justify-center gap-2 rounded-xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-4 py-2 text-xs font-extrabold text-[#1E293B] shadow-[0_2px_0_var(--game-btn-ledge)] dark:border-[#2C3D5E] dark:bg-[#1E2B45] dark:text-slate-100 sm:text-sm"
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
          className={`font-game flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold shadow-[0_2px_0_rgba(15,23,42,0.12)] sm:text-sm ${
            playerWon
              ? 'border-[#14B8A6] bg-[#E6FAF7] text-[#0F766E] dark:border-[#2DD4BF] dark:bg-[#14B8A6]/20 dark:text-[#5EEAD4]'
              : 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          <Trophy className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
          <span>{winnerName}</span>
        </div>
      );
    }

    if (config.mode === 'ai' && (isAIThinking || game.turn === aiMark)) {
      return (
        <div
          data-testid="xo-status-banner"
          className="font-game flex items-center justify-center gap-2 rounded-xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-4 py-2 text-xs font-extrabold text-[#1E293B] shadow-[0_2px_0_var(--game-btn-ledge)] dark:border-[#2C3D5E] dark:bg-[#1E2B45] dark:text-slate-200 sm:text-sm"
        >
          <Bot className="h-4 w-4 shrink-0 text-[#3B5BDB] dark:text-[#748FFC]" strokeWidth={2.4} aria-hidden="true" />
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
        className={`font-game flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold shadow-[0_2px_0_rgba(15,23,42,0.1)] sm:text-sm ${
          game.turn === 'X'
            ? 'border-[#3B5BDB]/65 bg-[#EEF2FF] text-[#2B44B0] dark:border-[#5C7CFA]/60 dark:bg-[#3B5BDB]/20 dark:text-[#93A8FF]'
            : 'border-[#14B8A6]/70 bg-[#E6FAF7] text-[#0F766E] dark:border-[#2DD4BF]/60 dark:bg-[#14B8A6]/20 dark:text-[#5EEAD4]'
        }`}
      >
        <span>{turnText}</span>
      </div>
    );
  };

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
            <XOGameIcon className="hidden h-9 w-9 shrink-0 drop-shadow-[0_2px_0_rgba(15,23,42,0.25)] sm:block" />
            <div className="min-w-0">
              <div className="font-game flex items-center gap-1 whitespace-nowrap text-xs font-extrabold text-[#1E293B] dark:text-slate-100 sm:gap-1.5 sm:text-sm">
                <span>X.O</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[#3B5BDB] dark:text-[#748FFC]">{variantMeta.labelAr}</span>
              </div>
              <p className="truncate font-num text-[12px] font-semibold text-[#52627A] dark:text-slate-400 sm:text-xs">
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

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="xo-undo-btn"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="تراجع عن النقلة"
                title="تراجع"
                className="gbtn gbtn-surface inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl sm:min-h-[40px] sm:min-w-[40px]"
              >
                <Undo2 className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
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
              <span
                data-testid="hud-timer"
                className="font-num text-xs font-extrabold text-[#1E293B] dark:text-slate-100 sm:text-sm"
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
                className="gbtn gbtn-soft-amber inline-flex min-h-[30px] items-center gap-1 rounded-xl px-2 text-xs font-extrabold sm:min-h-[32px] sm:px-2.5"
              >
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                <span className="hidden sm:inline">اقتراح</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Play Area */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-12">
          {/* Flattened Focal X.O Board */}
          <div
            data-testid="puzzle-board-frame"
            className="gcard-navy relative flex flex-col items-center gap-3 p-3.5 sm:p-5 lg:col-span-7"
          >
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

              {renderTurnBanner()}

              <p
                data-testid="xo-helper-text"
                className="text-center text-[12px] font-semibold leading-relaxed text-[#52627A] dark:text-slate-400 sm:text-xs"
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
                <div className="mt-2 flex w-full max-w-xs items-center gap-2">
                  <button
                    type="button"
                    data-testid="xo-next-round-btn"
                    onClick={onNextRound}
                    className="gbtn gbtn-blue gbtn-lg flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                    <span>الجولة التالية</span>
                  </button>
                </div>
              )}
          </div>

          {/* Scoreboard & Match Controls Column */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            {/* Live Scoreboard */}
            <section
              aria-label="لوحة النتائج"
              className="gcard p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-game flex items-center gap-2 text-sm font-extrabold text-[#1E293B] dark:text-slate-100">
                  {config.mode === 'ai' ? (
                    <Bot className="h-4 w-4 text-[#3B5BDB] dark:text-[#748FFC]" strokeWidth={2.4} aria-hidden="true" />
                  ) : (
                    <Users className="h-4 w-4 text-[#3B5BDB] dark:text-[#748FFC]" strokeWidth={2.4} aria-hidden="true" />
                  )}
                  <span>النتيجة المباشرة</span>
                </h2>
                <span className="font-num text-xs font-bold text-[#52627A] dark:text-slate-400">
                  {seriesMeta.labelAr}
                  {targetWins !== null ? ` (أول من يصل إلى ${targetWins})` : ''}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div
                  className={`rounded-2xl border-2 p-3 text-center transition ${
                    game.winner === null && game.turn === 'X'
                      ? 'border-[#3B5BDB] bg-[#EEF2FF] shadow-[0_3px_0_rgba(59,91,219,0.25)] dark:border-[#5C7CFA] dark:bg-[#3B5BDB]/24'
                      : 'border-[#CBD5E1] bg-[#F4F7FC] dark:border-[#2C3D5E] dark:bg-[#1E2B45]'
                  }`}
                >
                  <p className="truncate text-[12px] font-extrabold text-[#2B44B0] dark:text-[#93A8FF]">
                    <bdi>{xName}</bdi> <span>(X)</span>
                  </p>
                  <p
                    data-testid="xo-score-x"
                    className="mt-1 font-num text-2xl font-extrabold text-[#1E293B] dark:text-slate-100"
                  >
                    {scoreboard.xWins}
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] p-3 text-center dark:border-[#2C3D5E] dark:bg-[#1E2B45]">
                  <p className="text-[12px] font-extrabold text-[#52627A] dark:text-slate-400">
                    التعادل
                  </p>
                  <p
                    data-testid="xo-score-draw"
                    className="mt-1 font-num text-2xl font-extrabold text-[#1E293B] dark:text-slate-200"
                  >
                    {scoreboard.draws}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border-2 p-3 text-center transition ${
                    game.winner === null && game.turn === 'O'
                      ? 'border-[#14B8A6] bg-[#E6FAF7] shadow-[0_3px_0_rgba(15,118,110,0.25)] dark:border-[#2DD4BF] dark:bg-[#14B8A6]/22'
                      : 'border-[#CBD5E1] bg-[#F4F7FC] dark:border-[#2C3D5E] dark:bg-[#1E2B45]'
                  }`}
                >
                  <p className="truncate text-[12px] font-extrabold text-[#0F766E] dark:text-[#5EEAD4]">
                    <bdi>{oName}</bdi> <span>(O)</span>
                  </p>
                  <p
                    data-testid="xo-score-o"
                    className="mt-1 font-num text-2xl font-extrabold text-[#1E293B] dark:text-slate-100"
                  >
                    {scoreboard.oWins}
                  </p>
                </div>
              </div>
            </section>

            {/* Quick Round Controls */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="xo-restart-round-btn"
                onClick={onRestartRound}
                className="gbtn gbtn-surface flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-extrabold sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                <span>إعادة الجولة</span>
              </button>
              <button
                type="button"
                data-testid="xo-reset-series-btn"
                onClick={onResetSeries}
                className="gbtn gbtn-soft-amber flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-extrabold sm:text-sm"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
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
          className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#0F172A]/68 px-4 pt-10 pb-8 sm:pt-16"
        >
          <div className="gmodal animate-screen-enter w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1E293B] bg-[#EFF3F8] text-[#1E293B] shadow-[0_3px_0_rgba(15,23,42,0.2)] dark:border-[#4B6088] dark:bg-[#1E2B45] dark:text-slate-100">
              <Pause className="h-7 w-7" strokeWidth={2.6} />
            </div>
            <h2 className="font-game text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">إيقاف مؤقت</h2>
            <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-slate-400">
              الجولة الحالية محفوظة تلقائيًا.
            </p>
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="gbtn gbtn-navy gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>استئناف اللعب</span>
              </button>
              <button
                type="button"
                onClick={onRestartRound}
                className="gbtn gbtn-surface flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2.3} />
                <span>إعادة هذه الجولة</span>
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-soft-blue flex min-h-[44px] w-full items-center justify-center rounded-2xl px-4 py-2 text-sm font-extrabold"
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
          className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#0F172A]/72 px-4 pt-8 pb-8 sm:pt-14"
        >
          <div className="gmodal animate-victory-check w-full max-w-md border-[#F59E0B] p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E293B] shadow-[0_4px_0_#B45309]">
              <Trophy className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <h2 className="font-game mt-4 text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
              {config.mode === 'ai'
                ? seriesWinner === config.playerMark
                  ? 'مبارك! فزت بالسلسلة'
                  : 'فاز الذكاء الاصطناعي بالسلسلة'
                : seriesWinner === 'X'
                  ? 'فاز اللاعب 1 (X) بالسلسلة'
                  : 'فاز اللاعب 2 (O) بالسلسلة'}
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-slate-400">
              X.O · {variantMeta.labelAr} · {seriesMeta.labelAr}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border-2 border-[#3B5BDB]/30 bg-[#EEF2FF] p-3 dark:border-[#3B5BDB]/40 dark:bg-[#3B5BDB]/18">
                <p className="text-[12px] font-bold text-[#2B44B0] dark:text-[#A5B4FC]">
                  <bdi>{xName}</bdi> <span>(X)</span>
                </p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#3B5BDB] dark:text-[#748FFC]">
                  {scoreboard.xWins}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] p-3 dark:border-[#2C3D5E] dark:bg-[#1E2B45]">
                <p className="text-[12px] font-bold text-[#52627A] dark:text-slate-400">التعادل</p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#1E293B] dark:text-slate-100">
                  {scoreboard.draws}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-[#14B8A6]/40 bg-[#E6FAF7] p-3 dark:border-[#14B8A6]/45 dark:bg-[#14B8A6]/18">
                <p className="text-[12px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">
                  <bdi>{oName}</bdi> <span>(O)</span>
                </p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]">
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
                className="gbtn gbtn-navy gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
              >
                <Sparkles className="h-4 w-4 text-[#FBBF24]" strokeWidth={2.4} />
                <span>العب سلسلة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="gbtn gbtn-surface flex min-h-[46px] w-full items-center justify-center rounded-2xl px-4 py-2 text-sm font-extrabold"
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
