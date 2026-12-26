import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildNewRoomPayload,
  buildNextRoundPatch,
  buildResetSeriesPatch,
  buildRoomInviteUrl,
  computeOnlineMovePatch,
  extractRoomCodeFromSearch,
  generateRoomCode,
  getPlayerMarkInRoom,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
} from './xoOnline';
import type { XORoomData } from './xoOnline';

function makePlayingRoom(overrides: Partial<XORoomData> = {}): XORoomData {
  return {
    ...buildNewRoomPayload({
      roomCode: 'AB4K9M',
      variant: 'classic3',
      seriesFormat: 'bo3',
      hostUid: 'host123',
      hostName: 'أحمد',
    }),
    status: 'playing',
    guestUid: 'guest456',
    guestName: 'سارة',
    ...overrides,
  };
}

test('room code normalization, generation, and validation', () => {
  const code = generateRoomCode(() => 0.12);
  assert.equal(code.length, 6);
  assert.equal(isValidRoomCode(code), true);
  assert.equal(normalizeRoomCode('ab-4k 9m!!'), 'AB4K9M');
  assert.equal(isValidRoomCode('AB4K9'), false);
  assert.equal(isValidRoomCode('ab4k9m'), false);
  assert.equal(sanitizeDisplayName('   ', 'لاعب 1'), 'لاعب 1');
  assert.equal(sanitizeDisplayName('x'.repeat(80), 'لاعب').length, 40);
});

test('turn authority and winning move transitions to round_over then series_over', () => {
  let room = makePlayingRoom();
  assert.equal(getPlayerMarkInRoom(room, 'host123'), 'X');
  assert.equal(getPlayerMarkInRoom(room, 'guest456'), 'O');
  assert.equal(getPlayerMarkInRoom(room, 'stranger'), null);

  // Guest cannot move on X's turn
  assert.equal(computeOnlineMovePatch(room, 'guest456', 0), null);

  // X plays 0
  const m1 = computeOnlineMovePatch(room, 'host123', 0);
  assert.ok(m1);
  assert.equal(m1.turn, 'O');
  assert.equal(m1.moveCount, 1);
  assert.equal(m1.status, 'playing');
  room = { ...room, ...m1 };

  // X wins row [0, 1, 2]
  room = {
    ...room,
    ...computeOnlineMovePatch(room, 'guest456', 3)!,
  };
  room = {
    ...room,
    ...computeOnlineMovePatch(room, 'host123', 1)!,
  };
  room = {
    ...room,
    ...computeOnlineMovePatch(room, 'guest456', 4)!,
  };
  const winRound1 = computeOnlineMovePatch(room, 'host123', 2);
  assert.ok(winRound1);
  assert.equal(winRound1.winner, 'X');
  assert.equal(winRound1.xWins, 1);
  assert.equal(winRound1.status, 'round_over');
  room = { ...room, ...winRound1 };

  // Next round flips startingMark to O
  const nextRound = buildNextRoundPatch(room);
  assert.equal(nextRound.startingMark, 'O');
  assert.equal(nextRound.turn, 'O');
  assert.equal(nextRound.roundNumber, 2);
  assert.equal(nextRound.moveCount, 0);

  // Winning second round in bo3 triggers series_over
  room = { ...room, ...nextRound, xWins: 1, turn: 'X' };
  room = { ...room, ...computeOnlineMovePatch(room, 'host123', 0)! };
  room = { ...room, ...computeOnlineMovePatch(room, 'guest456', 3)! };
  room = { ...room, ...computeOnlineMovePatch(room, 'host123', 1)! };
  room = { ...room, ...computeOnlineMovePatch(room, 'guest456', 4)! };
  const winSeries = computeOnlineMovePatch(room, 'host123', 2);
  assert.ok(winSeries);
  assert.equal(winSeries.xWins, 2);
  assert.equal(winSeries.status, 'series_over');

  // Reset series zeroes scores and returns to round 1
  const reset = buildResetSeriesPatch({ ...room, ...winSeries });
  assert.equal(reset.xWins, 0);
  assert.equal(reset.oWins, 0);
  assert.equal(reset.draws, 0);
  assert.equal(reset.roundNumber, 1);
  assert.equal(reset.turn, 'X');
});

test('infinity3 requires removeIndex once player holds 3 marks', () => {
  const room = makePlayingRoom({
    variant: 'infinity3',
    board: ['X', 'O', 'X', 'O', 'X', 'O', '', '', ''],
    xQueue: [0, 2, 4],
    oQueue: [1, 3, 5],
    turn: 'X',
    moveCount: 6,
  });

  // Missing removeIndex is rejected
  assert.equal(computeOnlineMovePatch(room, 'host123', 6), null);
  // Trying to remove opponent piece is rejected
  assert.equal(computeOnlineMovePatch(room, 'host123', 6, 1), null);
  // Valid move removes own piece 0 and places at 6
  const valid = computeOnlineMovePatch(room, 'host123', 6, 0);
  assert.ok(valid);
  assert.equal(valid.board[0], '');
  assert.equal(valid.board[6], 'X');
  assert.equal(valid.lastRemovedIndex, 0);
  assert.equal(valid.lastRemovedMark, 'X');
  assert.deepEqual(valid.xQueue, [2, 4, 6]);
});

test('invite URL builder and query parser', () => {
  const url = buildRoomInviteUrl('ab4k9m', 'https://example.com');
  assert.equal(url, 'https://example.com/?room=AB4K9M');
  assert.equal(extractRoomCodeFromSearch('?room=ab4k9m'), 'AB4K9M');
  assert.equal(extractRoomCodeFromSearch('?room=bad'), null);
});
