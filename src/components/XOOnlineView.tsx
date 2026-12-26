import {
  ArrowRight,
  Check,
  Copy,
  Globe,
  Link2,
  Loader2,
  LogOut,
  Share2,
  Sparkles,
  Trophy,
  Users,
  WifiOff,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { XOMark } from '../engine/types';
import {
  XO_SERIES_META,
  XO_VARIANT_META,
  getSeriesTargetWins,
  getSeriesWinner,
  needsPieceSelectionToMove,
} from '../engine/xo';
import {
  buildRoomInviteUrl,
  getPlayerMarkInRoom,
  roomToBoardState,
  roomToScoreboard,
} from '../engine/xoOnline';
import type { XORoomData } from '../engine/xoOnline';
import { XOGrid } from './XOGrid';

interface XOOnlineViewProps {
  room: XORoomData | null;
  roomCode: string;
  currentUid: string;
  isSubmittingMove: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onSubmitMove: (targetIndex: number, removeIndex?: number) => void;
  onNextRound: () => void;
  onResetSeries: () => void;
  onLeaveRoom: () => void;
  showHeaderOfflineIcon?: boolean;
  onShowOfflineBanner?: () => void;
}

export const XOOnlineView: React.FC<XOOnlineViewProps> = ({
  room,
  roomCode,
  currentUid,
  isSubmittingMove,
  errorMessage,
  onDismissError,
  onSubmitMove,
  onNextRound,
  onResetSeries,
  onLeaveRoom,
  showHeaderOfflineIcon = false,
  onShowOfflineBanner,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [selectedPieceIndex, setSelectedPieceIndex] = useState<number | null>(null);
  const [showSeriesModal, setShowSeriesModal] = useState(false);

  const myMark: XOMark | null = room ? getPlayerMarkInRoom(room, currentUid) : null;
  const game = useMemo(() => (room ? roomToBoardState(room) : null), [room]);
  const scoreboard = useMemo(() => (room ? roomToScoreboard(room) : null), [room]);
  const variantMeta = room ? XO_VARIANT_META[room.variant] : null;
  const seriesMeta = room ? XO_SERIES_META[room.seriesFormat] : null;
  const targetWins = room ? getSeriesTargetWins(room.seriesFormat) : null;
  const seriesWinner =
    room && scoreboard ? getSeriesWinner(scoreboard, room.seriesFormat) : null;

  const canShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const inviteUrl = useMemo(
    () => buildRoomInviteUrl(room?.roomCode ?? roomCode),
    [room?.roomCode, roomCode]
  );

  // Reset manual infinity3 piece selection whenever turn or round changes
  useEffect(() => {
    setSelectedPieceIndex(null);
  }, [room?.turn, room?.roundNumber, room?.status, room?.moveCount]);

  // 3-second victory delay before showing the series completion modal
  useEffect(() => {
    if (room?.status !== 'series_over' || !seriesWinner) {
      setShowSeriesModal(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowSeriesModal(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [room?.status, room?.roundNumber, seriesWinner]);

  const handleCopyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    if (type === 'code') {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleShareInvite = async () => {
    if (!canShare) {
      await handleCopyText(inviteUrl, 'link');
      return;
    }
    try {
      await navigator.share({
        title: 'دعوة للعب X.O أونلاين',
        text: `انضم معي إلى غرفة X.O برمز: ${room?.roomCode ?? roomCode}`,
        url: inviteUrl,
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const mustSelectPiece = game ? needsPieceSelectionToMove(game) : false;
  const isMyTurn =
    Boolean(room) &&
    room?.status === 'playing' &&
    Boolean(myMark) &&
    room?.turn === myMark &&
    !isSubmittingMove;

  const handleCellClick = (index: number) => {
    if (!isMyTurn || !game || !myMark) return;

    if (mustSelectPiece) {
      const cellMark = game.board[index];
      if (cellMark === myMark) {
        setSelectedPieceIndex((prev) => (prev === index ? null : index));
        return;
      }
      if (cellMark === null && selectedPieceIndex !== null) {
        const pieceToMove = selectedPieceIndex;
        setSelectedPieceIndex(null);
        onSubmitMove(index, pieceToMove);
      }
      return;
    }

    if (game.board[index] === null) {
      onSubmitMove(index);
    }
  };

  // Abandoned or deleted room state
  if (!room || room.status === 'abandoned') {
    return (
      <div className="flex min-h-screen w-full items-center justify-center px-4 py-8">
        <div
          data-testid="xo-online-abandoned"
          className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            <LogOut className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
            انتهت الغرفة
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {room === null
              ? 'تم إلغاء الغرفة أو لم تعد متاحة.'
              : 'غادر أحد اللاعبين الغرفة، يمكنك إنشاء غرفة جديدة في أي وقت.'}
          </p>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </button>
        </div>
      </div>
    );
  }

  // Waiting Lobby State
  if (room.status === 'waiting') {
    return (
      <div className="flex min-h-screen w-full items-center justify-center px-4 py-8">
        <div
          data-testid="xo-online-waiting"
          className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Globe className="h-7 w-7 animate-pulse" aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
            في انتظار انضمام صديقك
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            شارك رمز الغرفة أو رابط الدعوة لبدء اللعب فوراً
          </p>

          {/* Prominent Room Code (Direct on card background, zero nested card chrome) */}
          <div className="mt-6 border-y border-slate-200/75 py-5 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              رمز الغرفة
            </p>
            <p
              dir="ltr"
              data-testid="xo-online-room-code"
              className="mt-1.5 indent-[0.22em] font-num text-4xl font-extrabold tracking-[0.22em] text-indigo-600 select-all dark:text-indigo-400 sm:text-5xl"
            >
              {room.roomCode}
            </p>
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              {variantMeta?.labelAr} · {seriesMeta?.labelAr} · أنت تلعب بـ{' '}
              <span className="font-bold text-indigo-600 dark:text-indigo-400">X</span>
            </p>
          </div>

          {/* Share Actions */}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="xo-copy-code-btn"
              onClick={() => void handleCopyText(room.roomCode, 'code')}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200/90 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:text-slate-200 dark:hover:border-indigo-600 dark:hover:bg-indigo-950/30 sm:text-sm"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>نسخ الرمز</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="xo-copy-link-btn"
              onClick={() => void handleCopyText(inviteUrl, 'link')}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-indigo-600 bg-indigo-50/70 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100/70 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300 sm:text-sm"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>تم نسخ الرابط</span>
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>نسخ الرابط</span>
                </>
              )}
            </button>
          </div>

          {canShare && (
            <button
              type="button"
              onClick={() => void handleShareInvite()}
              className="mt-2.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>مشاركة الدعوة</span>
            </button>
          )}

          <button
            type="button"
            data-testid="xo-cancel-room-btn"
            onClick={onLeaveRoom}
            className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 sm:text-sm"
          >
            <span>إلغاء الغرفة والعودة</span>
          </button>
        </div>
      </div>
    );
  }

  // Active Match / Round Over / Series Over
  if (!game || !scoreboard || !variantMeta || !seriesMeta) return null;

  const renderTurnBanner = () => {
    if (game.winner === 'draw') {
      return (
        <div
          data-testid="xo-online-status-banner"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 sm:text-sm"
        >
          <span>تعادل عادل في هذه الجولة</span>
        </div>
      );
    }

    if (game.winner === 'X' || game.winner === 'O') {
      const winnerLabel =
        game.winner === myMark
          ? `مبارك! فزت بالجولة (${game.winner})`
          : `فاز ${game.winner === 'X' ? room.hostName : room.guestName ?? 'صديقك'} (${game.winner})`;
      const iWon = game.winner === myMark;

      return (
        <div
          data-testid="xo-online-status-banner"
          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold sm:text-sm ${
            iWon
              ? 'border-emerald-300 bg-emerald-50/90 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50/90 text-rose-800 dark:border-rose-700/70 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{winnerLabel}</span>
        </div>
      );
    }

    if (isSubmittingMove) {
      return (
        <div
          data-testid="xo-online-status-banner"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 sm:text-sm"
        >
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
          <span>جارٍ إرسال النقلة...</span>
        </div>
      );
    }

    if (game.turn === myMark) {
      return (
        <div
          data-testid="xo-online-status-banner"
          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold sm:text-sm ${
            myMark === 'X'
              ? 'border-indigo-200 bg-indigo-50/80 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300'
              : 'border-rose-200 bg-rose-50/80 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300'
          }`}
        >
          <span>دورك الآن ({myMark})</span>
        </div>
      );
    }

    const oppName = room.turn === 'X' ? room.hostName : room.guestName ?? 'صديقك';
    return (
      <div
        data-testid="xo-online-status-banner"
        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 sm:text-sm"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
        <span>
          دور <bdi>{oppName}</bdi> ({room.turn})...
        </span>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full px-3 py-2 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:gap-5">
        {/* Compact Online Header */}
        <header className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-2.5 py-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:px-5 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmLeaveOpen(true)}
              aria-label="مغادرة الغرفة"
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                <Globe className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>أونلاين</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-indigo-600 dark:text-indigo-400">{variantMeta.labelAr}</span>
              </div>
              <p className="truncate font-num text-[12px] text-slate-500 dark:text-slate-400 sm:text-xs">
                أنت: <strong className={myMark === 'X' ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400'}>{myMark}</strong> · ج {room.roundNumber}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void handleCopyText(room.roomCode, 'code')}
              title="نسخ رمز الغرفة"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 font-num text-xs font-bold tracking-wider text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:min-h-[40px]"
            >
              <span dir="ltr">{room.roomCode}</span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              )}
            </button>

            {showHeaderOfflineIcon && (
              <button
                type="button"
                onClick={onShowOfflineBanner}
                title="وضع عدم الاتصال"
                aria-label="وضع عدم الاتصال"
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-amber-300/80 bg-amber-50/90 text-amber-700 transition hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-950/60 dark:text-amber-300 sm:min-h-[40px] sm:min-w-[40px]"
              >
                <WifiOff className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="rounded-lg px-2 py-1 text-xs underline"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Main Play Area */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-12">
          {/* Flattened X.O Board */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-500 via-sky-400 to-teal-400 p-[1px] shadow-[0_0_20px_rgba(79,70,229,0.22),0_0_8px_rgba(20,184,166,0.16)] dark:from-indigo-400 dark:via-sky-400 dark:to-teal-300 lg:col-span-7">
            <div className="relative flex flex-col items-center gap-3 rounded-[23px] bg-white p-3.5 dark:bg-slate-900 sm:p-5">
              <XOGrid
                game={game}
                expiringCellIndex={null}
                hintedCellIndex={null}
                selectedPieceIndex={selectedPieceIndex}
                mustSelectPiece={isMyTurn && mustSelectPiece}
                disabled={!isMyTurn}
                onSelectCell={handleCellClick}
              />

              {renderTurnBanner()}

              <p className="text-center text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 sm:text-xs">
                {room.status === 'series_over' && !showSeriesModal
                  ? 'يمكنك مشاهدة الحركة الأخيرة قبل ظهور نافذة النتيجة'
                  : room.variant === 'infinity3' && isMyTurn && mustSelectPiece
                    ? selectedPieceIndex === null
                      ? 'اختر إحدى قطعك الثلاث (بإطار أصفر) ثم اضغط على مربع فارغ لنقلها'
                      : 'الآن اضغط على مربع فارغ لنقل القطعة المحددة بالإطار الأصفر'
                    : variantMeta.subtitleAr}
              </p>

              {room.status === 'round_over' && (
                <div className="mt-2 flex w-full max-w-xs items-center gap-2">
                  <button
                    type="button"
                    data-testid="xo-online-next-round-btn"
                    onClick={onNextRound}
                    className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 dark:bg-indigo-500"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>الجولة التالية</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Scoreboard Column */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <section
              aria-label="لوحة النتائج"
              className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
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
                    <bdi>{room.hostName}</bdi> <span>(X)</span>
                  </p>
                  <p className="mt-1 font-num text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {scoreboard.xWins}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-800/60">
                  <p className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                    التعادل
                  </p>
                  <p className="mt-1 font-num text-2xl font-bold text-slate-700 dark:text-slate-200">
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
                    <bdi>{room.guestName ?? 'اللاعب 2'}</bdi> <span>(O)</span>
                  </p>
                  <p className="mt-1 font-num text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {scoreboard.oWins}
                  </p>
                </div>
              </div>
            </section>

            <button
              type="button"
              onClick={() => setConfirmLeaveOpen(true)}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 sm:text-sm"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>مغادرة الغرفة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Leave Modal */}
      {confirmLeaveOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد مغادرة الغرفة"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              مغادرة الغرفة؟
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              سيتم إنهاء المباراة الحالية للطرفين عند المغادرة.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmLeaveOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                البقاء
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLeaveOpen(false);
                  onLeaveRoom();
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-rose-700"
              >
                مغادرة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Series Complete Modal (3-second delay) */}
      {room.status === 'series_over' && seriesWinner && showSeriesModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="نهاية السلسلة"
          data-testid="xo-online-series-modal"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
              <Trophy className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
              {seriesWinner === myMark
                ? 'مبارك! فزت بالسلسلة'
                : `فاز ${seriesWinner === 'X' ? room.hostName : room.guestName ?? 'صديقك'} بالسلسلة`}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              أونلاين · {variantMeta.labelAr} · {seriesMeta.labelAr}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <div>
                <p className="truncate text-[13px] text-slate-500 dark:text-slate-400">
                  <bdi>{room.hostName}</bdi> (X)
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
                <p className="truncate text-[13px] text-slate-500 dark:text-slate-400">
                  <bdi>{room.guestName ?? 'اللاعب 2'}</bdi> (O)
                </p>
                <p className="mt-1 font-num text-lg font-bold text-rose-600 dark:text-rose-400">
                  {scoreboard.oWins}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                data-testid="xo-online-reset-series-btn"
                onClick={onResetSeries}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>العب سلسلة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onLeaveRoom}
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
