import type {
  XOBoardState,
  XOMark,
  XOScoreboard,
  XOSeriesFormat,
  XOVariant,
} from './types';
import {
  XO_VARIANT_META,
  applyXOMove,
  checkXOWinner,
  getSeriesTargetWins,
} from './xo';

export const XO_ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const XO_ROOM_CODE_LENGTH = 6;
export const XO_ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;
export const XO_DISPLAY_NAME_MAX_LENGTH = 40;

export type XORoomStatus =
  | 'waiting'
  | 'playing'
  | 'round_over'
  | 'series_over'
  | 'abandoned';

export type XOCellValue = '' | 'X' | 'O';
export type XOWinnerValue = '' | 'X' | 'O' | 'draw';

export interface XORoomData {
  roomCode: string;
  status: XORoomStatus;
  variant: XOVariant;
  seriesFormat: XOSeriesFormat;
  hostUid: string;
  hostName: string;
  guestUid: string | null;
  guestName: string | null;
  board: XOCellValue[];
  turn: XOMark;
  startingMark: XOMark;
  xQueue: number[];
  oQueue: number[];
  moveCount: number;
  lastMoveIndex: number;
  lastRemovedIndex: number;
  lastRemovedMark: XOCellValue;
  winner: XOWinnerValue;
  winningLine: number[];
  xWins: number;
  oWins: number;
  draws: number;
  roundNumber: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, XO_ROOM_CODE_LENGTH);
}

export function isValidRoomCode(code: string): boolean {
  return XO_ROOM_CODE_REGEX.test(code);
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < XO_ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(rng() * XO_ROOM_CODE_ALPHABET.length);
    code += XO_ROOM_CODE_ALPHABET[idx % XO_ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function sanitizeDisplayName(
  rawName: string | null | undefined,
  fallback: string
): string {
  const cleaned = (rawName ?? '').replace(/\s+/g, ' ').trim();
  const chosen = cleaned.length > 0 ? cleaned : fallback;
  return chosen.slice(0, XO_DISPLAY_NAME_MAX_LENGTH);
}

export function createEmptyOnlineBoard(variant: XOVariant): XOCellValue[] {
  const size = XO_VARIANT_META[variant].size;
  return Array<XOCellValue>(size * size).fill('');
}

export function buildNewRoomPayload(params: {
  roomCode: string;
  variant: XOVariant;
  seriesFormat: XOSeriesFormat;
  hostUid: string;
  hostName: string;
}): Omit<XORoomData, 'createdAt' | 'updatedAt'> {
  return {
    roomCode: params.roomCode,
    status: 'waiting',
    variant: params.variant,
    seriesFormat: params.seriesFormat,
    hostUid: params.hostUid,
    hostName: sanitizeDisplayName(params.hostName, 'لاعب 1'),
    guestUid: null,
    guestName: null,
    board: createEmptyOnlineBoard(params.variant),
    turn: 'X',
    startingMark: 'X',
    xQueue: [],
    oQueue: [],
    moveCount: 0,
    lastMoveIndex: -1,
    lastRemovedIndex: -1,
    lastRemovedMark: '',
    winner: '',
    winningLine: [],
    xWins: 0,
    oWins: 0,
    draws: 0,
    roundNumber: 1,
  };
}

export function getPlayerMarkInRoom(
  room: Pick<XORoomData, 'hostUid' | 'guestUid'>,
  uid: string | null | undefined
): XOMark | null {
  if (!uid) return null;
  if (room.hostUid === uid) return 'X';
  if (room.guestUid === uid) return 'O';
  return null;
}

export function roomToBoardState(room: XORoomData): XOBoardState {
  const meta = XO_VARIANT_META[room.variant];
  const board: (XOMark | null)[] = room.board.map((c) => (c === '' ? null : c));
  const lastMoveEntry =
    room.lastMoveIndex >= 0
      ? {
          index: room.lastMoveIndex,
          mark: (board[room.lastMoveIndex] ?? room.turn) as XOMark,
          removedIndex: room.lastRemovedIndex >= 0 ? room.lastRemovedIndex : null,
        }
      : null;

  return {
    variant: room.variant,
    size: meta.size,
    winLength: meta.winLength,
    board,
    turn: room.turn,
    xQueue: [...room.xQueue],
    oQueue: [...room.oQueue],
    moveHistory:
      lastMoveEntry && room.lastRemovedIndex >= 0 && room.lastRemovedMark !== ''
        ? [
            {
              index: lastMoveEntry.index,
              mark: room.lastRemovedMark,
              removedIndex: room.lastRemovedIndex,
            },
          ]
        : lastMoveEntry
          ? [lastMoveEntry]
          : [],
    winner: room.winner === '' ? null : room.winner,
    winningLine: room.winningLine.length > 0 ? [...room.winningLine] : null,
    lastMoveIndex: room.lastMoveIndex >= 0 ? room.lastMoveIndex : null,
  };
}

export function roomToScoreboard(room: XORoomData): XOScoreboard {
  return {
    xWins: room.xWins,
    oWins: room.oWins,
    draws: room.draws,
    roundNumber: room.roundNumber,
  };
}

export interface OnlineMovePatch {
  board: XOCellValue[];
  turn: XOMark;
  xQueue: number[];
  oQueue: number[];
  moveCount: number;
  lastMoveIndex: number;
  lastRemovedIndex: number;
  lastRemovedMark: XOCellValue;
  winner: XOWinnerValue;
  winningLine: number[];
  xWins: number;
  oWins: number;
  draws: number;
  status: 'playing' | 'round_over' | 'series_over';
}

export function computeOnlineMovePatch(
  room: XORoomData,
  actorUid: string,
  targetIndex: number,
  removeIndex?: number
): OnlineMovePatch | null {
  if (room.status !== 'playing' || !room.guestUid) return null;
  const actorMark = getPlayerMarkInRoom(room, actorUid);
  if (!actorMark || actorMark !== room.turn) return null;

  const currentBoardState = roomToBoardState(room);
  const nextState = applyXOMove(currentBoardState, targetIndex, removeIndex);
  if (nextState === currentBoardState) return null;

  const check = checkXOWinner(nextState.board, room.variant);
  let xWins = room.xWins;
  let oWins = room.oWins;
  let draws = room.draws;
  let winner: XOWinnerValue = '';
  let status: 'playing' | 'round_over' | 'series_over' = 'playing';

  if (check.winner === 'X') {
    xWins += 1;
    winner = 'X';
  } else if (check.winner === 'O') {
    oWins += 1;
    winner = 'O';
  } else if (check.winner === 'draw') {
    draws += 1;
    winner = 'draw';
  }

  if (winner !== '') {
    const targetWins = getSeriesTargetWins(room.seriesFormat);
    const hasSeriesWinner =
      targetWins !== null && (xWins >= targetWins || oWins >= targetWins);
    status = hasSeriesWinner ? 'series_over' : 'round_over';
  }

  const lastEntry = nextState.moveHistory[nextState.moveHistory.length - 1];
  const lastRemovedIndex =
    lastEntry && lastEntry.removedIndex !== null ? lastEntry.removedIndex : -1;
  const lastRemovedMark: XOCellValue = lastRemovedIndex >= 0 ? actorMark : '';

  return {
    board: nextState.board.map((c) => c ?? ''),
    turn: nextState.turn,
    xQueue: [...nextState.xQueue],
    oQueue: [...nextState.oQueue],
    moveCount: room.moveCount + 1,
    lastMoveIndex: targetIndex,
    lastRemovedIndex,
    lastRemovedMark,
    winner,
    winningLine: check.line ? [...check.line] : [],
    xWins,
    oWins,
    draws,
    status,
  };
}

export function buildNextRoundPatch(room: XORoomData) {
  const nextStartingMark: XOMark = room.startingMark === 'X' ? 'O' : 'X';
  return {
    board: createEmptyOnlineBoard(room.variant),
    turn: nextStartingMark,
    startingMark: nextStartingMark,
    xQueue: [] as number[],
    oQueue: [] as number[],
    moveCount: 0,
    lastMoveIndex: -1,
    lastRemovedIndex: -1,
    lastRemovedMark: '' as XOCellValue,
    winner: '' as XOWinnerValue,
    winningLine: [] as number[],
    roundNumber: room.roundNumber + 1,
    status: 'playing' as const,
  };
}

export function buildResetSeriesPatch(room: XORoomData) {
  return {
    board: createEmptyOnlineBoard(room.variant),
    turn: 'X' as XOMark,
    startingMark: 'X' as XOMark,
    xQueue: [] as number[],
    oQueue: [] as number[],
    moveCount: 0,
    lastMoveIndex: -1,
    lastRemovedIndex: -1,
    lastRemovedMark: '' as XOCellValue,
    winner: '' as XOWinnerValue,
    winningLine: [] as number[],
    xWins: 0,
    oWins: 0,
    draws: 0,
    roundNumber: 1,
    status: 'playing' as const,
  };
}

export function buildRoomInviteUrl(roomCode: string, origin?: string): string {
  const base =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base}/?room=${encodeURIComponent(normalizeRoomCode(roomCode))}`;
}

export function extractRoomCodeFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('room');
    if (!raw) return null;
    const normalized = normalizeRoomCode(raw);
    return isValidRoomCode(normalized) ? normalized : null;
  } catch {
    return null;
  }
}
