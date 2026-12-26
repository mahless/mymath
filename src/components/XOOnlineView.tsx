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
import { XOGameIcon } from './GameIcons';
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
      <div className="animate-screen-enter flex min-h-screen w-full items-center justify-center px-4 py-8">
        <div
          data-testid="xo-online-abandoned"
          className="gcard-navy w-full max-w-md p-6 text-center sm:p-8"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#CBD5E1] bg-[#EFF3F8] text-[#1E293B] shadow-[0_3px_0_var(--game-btn-ledge)] dark:border-[#3E537C] dark:bg-[#1E2B45] dark:text-slate-200">
            <LogOut className="h-6 w-6" strokeWidth={2.4} aria-hidden="true" />
          </div>
          <h2 className="font-game mt-4 text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
            انتهت الغرفة
          </h2>
          <p className="mt-2 text-sm font-semibold text-[#52627A] dark:text-slate-400">
            {room === null
              ? 'تم إلغاء الغرفة أو لم تعد متاحة.'
              : 'غادر أحد اللاعبين الغرفة، يمكنك إنشاء غرفة جديدة في أي وقت.'}
          </p>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="gbtn gbtn-navy gbtn-lg mt-6 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </button>
        </div>
      </div>
    );
  }

  // Waiting Lobby State
  if (room.status === 'waiting') {
    return (
      <div className="animate-screen-enter flex min-h-screen w-full items-center justify-center px-4 py-8">
        <div
          data-testid="xo-online-waiting"
          className="gcard-navy w-full max-w-md p-6 text-center sm:p-8"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#2B44B0] bg-[#3B5BDB] text-white shadow-[0_4px_0_#1E328A]">
            <Globe className="h-8 w-8 animate-pulse" strokeWidth={2.3} aria-hidden="true" />
          </div>

          <h2 className="font-game mt-4 text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
            في انتظار انضمام صديقك
          </h2>
          <p className="mt-1.5 text-sm font-semibold text-[#52627A] dark:text-slate-400">
            شارك رمز الغرفة أو رابط الدعوة لبدء اللعب فوراً
          </p>

          {/* Prominent Room Code (Direct on card background, zero nested card chrome) */}
          <div className="mt-6 border-y-2 border-[#CBD5E1]/80 py-5 dark:border-[#2C3D5E]">
            <p className="text-xs font-extrabold text-[#52627A] dark:text-slate-400">
              رمز الغرفة
            </p>
            <p
              dir="ltr"
              data-testid="xo-online-room-code"
              className="mt-1.5 indent-[0.22em] font-num text-4xl font-extrabold tracking-[0.22em] text-[#3B5BDB] select-all dark:text-[#748FFC] sm:text-5xl"
            >
              {room.roomCode}
            </p>
            <p className="mt-2.5 text-xs font-semibold text-[#52627A] dark:text-slate-400">
              {variantMeta?.labelAr} · {seriesMeta?.labelAr} · أنت تلعب بـ{' '}
              <span className="font-extrabold text-[#3B5BDB] dark:text-[#748FFC]">X</span>
            </p>
          </div>

          {/* Share Actions */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="xo-copy-code-btn"
              onClick={() => void handleCopyText(room.roomCode, 'code')}
              className="gbtn gbtn-surface flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-3 py-2 text-xs font-extrabold sm:text-sm"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" strokeWidth={2.8} />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                  <span>نسخ الرمز</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="xo-copy-link-btn"
              onClick={() => void handleCopyText(inviteUrl, 'link')}
              className="gbtn gbtn-soft-blue flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-3 py-2 text-xs font-extrabold sm:text-sm"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" strokeWidth={2.8} />
                  <span>تم نسخ الرابط</span>
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                  <span>نسخ الرابط</span>
                </>
              )}
            </button>
          </div>

          {canShare && (
            <button
              type="button"
              onClick={() => void handleShareInvite()}
              className="gbtn gbtn-blue gbtn-lg mt-2.5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
            >
              <Share2 className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
              <span>مشاركة الدعوة</span>
            </button>
          )}

          <button
            type="button"
            data-testid="xo-cancel-room-btn"
            onClick={onLeaveRoom}
            className="gbtn gbtn-surface mt-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#52627A] dark:text-slate-300 sm:text-sm"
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
          className="font-game flex items-center justify-center gap-2 rounded-xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-4 py-2 text-xs font-extrabold text-[#1E293B] shadow-[0_2px_0_var(--game-btn-ledge)] dark:border-[#2C3D5E] dark:bg-[#1E2B45] dark:text-slate-100 sm:text-sm"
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
          className={`font-game flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold shadow-[0_2px_0_rgba(15,23,42,0.12)] sm:text-sm ${
            iWon
              ? 'border-[#14B8A6] bg-[#E6FAF7] text-[#0F766E] dark:border-[#2DD4BF] dark:bg-[#14B8A6]/20 dark:text-[#5EEAD4]'
              : 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200'
          }`}
        >
          <Trophy className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
          <span>{winnerLabel}</span>
        </div>
      );
    }

    if (isSubmittingMove) {
      return (
        <div
          data-testid="xo-online-status-banner"
          className="font-game flex items-center justify-center gap-2 rounded-xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-4 py-2 text-xs font-extrabold text-[#1E293B] dark:border-[#2C3D5E] dark:bg-[#1E2B45] dark:text-slate-200 sm:text-sm"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#3B5BDB] dark:text-[#748FFC]" />
          <span>جارٍ إرسال النقلة...</span>
        </div>
      );
    }

    if (game.turn === myMark) {
      return (
        <div
          data-testid="xo-online-status-banner"
          className={`font-game flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold shadow-[0_2px_0_rgba(15,23,42,0.1)] sm:text-sm ${
            myMark === 'X'
              ? 'border-[#3B5BDB]/65 bg-[#EEF2FF] text-[#2B44B0] dark:border-[#5C7CFA]/60 dark:bg-[#3B5BDB]/20 dark:text-[#93A8FF]'
              : 'border-[#14B8A6]/70 bg-[#E6FAF7] text-[#0F766E] dark:border-[#2DD4BF]/60 dark:bg-[#14B8A6]/20 dark:text-[#5EEAD4]'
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
        className="font-game flex items-center justify-center gap-2 rounded-xl border-2 border-[#CBD5E1] bg-[#F4F7FC] px-4 py-2 text-xs font-extrabold text-[#52627A] dark:border-[#2C3D5E] dark:bg-[#1E2B45] dark:text-slate-300 sm:text-sm"
      >
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#F59E0B]" aria-hidden="true" />
        <span>
          دور <bdi>{oppName}</bdi> ({room.turn})...
        </span>
      </div>
    );
  };

  return (
    <div className="animate-screen-enter min-h-screen w-full px-3 py-2 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:gap-5">
        {/* Compact Online Header */}
        <header className="gheader flex items-center justify-between gap-2 px-2.5 py-2 sm:px-5 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setConfirmLeaveOpen(true)}
              aria-label="مغادرة الغرفة"
              className="gbtn gbtn-surface flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl sm:min-h-[44px] sm:min-w-[44px]"
            >
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
            </button>
            <XOGameIcon className="hidden h-9 w-9 shrink-0 drop-shadow-[0_2px_0_rgba(15,23,42,0.25)] sm:block" />
            <div className="min-w-0">
              <div className="font-game flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold text-[#1E293B] dark:text-slate-100 sm:text-sm">
                <Globe className="h-3.5 w-3.5 text-[#3B5BDB] dark:text-[#748FFC]" strokeWidth={2.4} aria-hidden="true" />
                <span>أونلاين</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[#3B5BDB] dark:text-[#748FFC]">{variantMeta.labelAr}</span>
              </div>
              <p className="truncate font-num text-[12px] font-semibold text-[#52627A] dark:text-slate-400 sm:text-xs">
                أنت: <strong className={myMark === 'X' ? 'text-[#3B5BDB] dark:text-[#748FFC]' : 'text-[#0D9488] dark:text-[#2DD4BF]'}>{myMark}</strong> · ج {room.roundNumber}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void handleCopyText(room.roomCode, 'code')}
              title="نسخ رمز الغرفة"
              className="gbtn gbtn-surface inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 font-num text-xs font-extrabold tracking-wider sm:min-h-[40px]"
            >
              <span dir="ltr">{room.roomCode}</span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" strokeWidth={2.8} />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#52627A]" aria-hidden="true" />
              )}
            </button>

            {showHeaderOfflineIcon && (
              <button
                type="button"
                onClick={onShowOfflineBanner}
                title="وضع عدم الاتصال"
                aria-label="وضع عدم الاتصال"
                className="gbtn gbtn-soft-amber flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl sm:min-h-[40px] sm:min-w-[40px]"
              >
                <WifiOff className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 shadow-[0_3px_0_rgba(225,29,72,0.18)] dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="rounded-lg px-2 py-1 text-xs font-extrabold underline"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Main Play Area */}
        <div className="grid grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-12">
          {/* Flattened X.O Board */}
          <div className="gcard-navy relative flex flex-col items-center gap-3 p-3.5 sm:p-5 lg:col-span-7">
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

              <p className="text-center text-[12px] font-semibold leading-relaxed text-[#52627A] dark:text-slate-400 sm:text-xs">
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
                    className="gbtn gbtn-blue gbtn-lg flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                    <span>الجولة التالية</span>
                  </button>
                </div>
              )}
          </div>

          {/* Scoreboard Column */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <section
              aria-label="لوحة النتائج"
              className="gcard p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-game flex items-center gap-2 text-sm font-extrabold text-[#1E293B] dark:text-slate-100">
                  <Users className="h-4 w-4 text-[#3B5BDB] dark:text-[#748FFC]" strokeWidth={2.4} aria-hidden="true" />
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
                    <bdi>{room.hostName}</bdi> <span>(X)</span>
                  </p>
                  <p className="mt-1 font-num text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
                    {scoreboard.xWins}
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#F4F7FC] p-3 text-center dark:border-[#2C3D5E] dark:bg-[#1E2B45]">
                  <p className="text-[12px] font-extrabold text-[#52627A] dark:text-slate-400">
                    التعادل
                  </p>
                  <p className="mt-1 font-num text-2xl font-extrabold text-[#1E293B] dark:text-slate-200">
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
                    <bdi>{room.guestName ?? 'اللاعب 2'}</bdi> <span>(O)</span>
                  </p>
                  <p className="mt-1 font-num text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
                    {scoreboard.oWins}
                  </p>
                </div>
              </div>
            </section>

            <button
              type="button"
              onClick={() => setConfirmLeaveOpen(true)}
              className="gbtn gbtn-surface flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold text-[#52627A] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 sm:text-sm"
            >
              <LogOut className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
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
          className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#0F172A]/68 px-4 pt-10 pb-8 sm:pt-16"
        >
          <div className="gmodal animate-screen-enter w-full max-w-sm p-6 text-center">
            <h2 className="font-game text-xl font-extrabold text-[#1E293B] dark:text-slate-100">
              مغادرة الغرفة؟
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#52627A] dark:text-slate-400">
              سيتم إنهاء المباراة الحالية للطرفين عند المغادرة.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmLeaveOpen(false)}
                className="gbtn gbtn-surface min-h-[46px] rounded-2xl px-3 py-2 text-sm font-extrabold"
              >
                البقاء
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLeaveOpen(false);
                  onLeaveRoom();
                }}
                className="gbtn gbtn-danger min-h-[46px] rounded-2xl px-3 py-2 text-sm font-extrabold"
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
          className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#0F172A]/72 px-4 pt-8 pb-8 sm:pt-14"
        >
          <div className="gmodal animate-victory-check w-full max-w-md border-[#F59E0B] p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E293B] shadow-[0_4px_0_#B45309]">
              <Trophy className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <h2 className="font-game mt-4 text-2xl font-extrabold text-[#1E293B] dark:text-slate-100">
              {seriesWinner === myMark
                ? 'مبارك! فزت بالسلسلة'
                : `فاز ${seriesWinner === 'X' ? room.hostName : room.guestName ?? 'صديقك'} بالسلسلة`}
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#52627A] dark:text-slate-400">
              أونلاين · {variantMeta.labelAr} · {seriesMeta.labelAr}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border-2 border-[#3B5BDB]/30 bg-[#EEF2FF] p-3 dark:border-[#3B5BDB]/40 dark:bg-[#3B5BDB]/18">
                <p className="truncate text-[12px] font-bold text-[#2B44B0] dark:text-[#A5B4FC]">
                  <bdi>{room.hostName}</bdi> (X)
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
                <p className="truncate text-[12px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">
                  <bdi>{room.guestName ?? 'اللاعب 2'}</bdi> (O)
                </p>
                <p className="mt-1 font-num text-xl font-extrabold text-[#0D9488] dark:text-[#2DD4BF]">
                  {scoreboard.oWins}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                data-testid="xo-online-reset-series-btn"
                onClick={onResetSeries}
                className="gbtn gbtn-navy gbtn-lg flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold"
              >
                <Sparkles className="h-4 w-4 text-[#FBBF24]" strokeWidth={2.4} aria-hidden="true" />
                <span>العب سلسلة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onLeaveRoom}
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
