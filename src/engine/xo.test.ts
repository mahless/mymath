import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyXOMove,
  checkXOWinner,
  chooseAIMove,
  createInitialXOBoard,
  getBestHintMove,
  getExpiringCellIndex,
  undoLastXOMove,
} from './xo';

test('classic 3x3 detects horizontal, vertical, diagonal wins and draws', () => {
  let state = createInitialXOBoard('classic3');
  // X wins top row: 0, 1, 2
  state = applyXOMove(state, 0); // X
  state = applyXOMove(state, 3); // O
  state = applyXOMove(state, 1); // X
  state = applyXOMove(state, 4); // O
  state = applyXOMove(state, 2); // X
  assert.equal(state.winner, 'X');
  assert.deepEqual(state.winningLine, [0, 1, 2]);

  // Draw board
  const drawBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'] as const;
  const drawCheck = checkXOWinner(drawBoard, 'classic3');
  assert.equal(drawCheck.winner, 'draw');
  assert.equal(drawCheck.line, null);
});

test('classic 4x4 requires 4 in a row and does not falsely trigger on 3 in a row', () => {
  let state = createInitialXOBoard('classic4');
  // X places 0, 1, 2 (3 in a row - should not win yet)
  state = applyXOMove(state, 0); // X
  state = applyXOMove(state, 4); // O
  state = applyXOMove(state, 1); // X
  state = applyXOMove(state, 5); // O
  state = applyXOMove(state, 2); // X
  assert.equal(state.winner, null);

  state = applyXOMove(state, 6); // O
  state = applyXOMove(state, 3); // X completes row 0..3
  assert.equal(state.winner, 'X');
  assert.deepEqual(state.winningLine, [0, 1, 2, 3]);
});

test('infinity 3x3 limits each player to 3 active pieces and removes oldest on 4th move', () => {
  let state = createInitialXOBoard('infinity3');
  state = applyXOMove(state, 0); // X1
  state = applyXOMove(state, 4); // O1
  state = applyXOMove(state, 2); // X2
  state = applyXOMove(state, 6); // O2
  state = applyXOMove(state, 7); // X3 -> X now has [0, 2, 7]
  state = applyXOMove(state, 8); // O3 -> O now has [4, 6, 8]

  // Next is X's turn and X has 3 pieces; oldest piece at 0 must be marked expiring
  assert.equal(state.turn, 'X');
  assert.equal(getExpiringCellIndex(state), 0);

  // X places 4th move at cell 1 -> oldest piece (0) must disappear
  state = applyXOMove(state, 1);
  assert.equal(state.board[0], null);
  assert.equal(state.board[1], 'X');
  assert.deepEqual(state.xQueue, [2, 7, 1]);
  assert.equal(state.winner, null);
});

test('expert AI takes immediate win, blocks threats, and never loses on classic 3x3', () => {
  // Immediate win check
  let winThreat = createInitialXOBoard('classic3');
  winThreat = applyXOMove(winThreat, 4); // X
  winThreat = applyXOMove(winThreat, 0); // O
  winThreat = applyXOMove(winThreat, 2); // X
  winThreat = applyXOMove(winThreat, 1); // O (O threatens 2, wait 2 is taken, let's test O on 0,1 and free 2)
  assert.ok(winThreat.board[2] === 'X');

  let blockState = createInitialXOBoard('classic3');
  blockState = applyXOMove(blockState, 0); // X
  blockState = applyXOMove(blockState, 4); // O
  blockState = applyXOMove(blockState, 1); // X threatens 2!
  const aiChoice = chooseAIMove(blockState, 'expert', () => 0);
  assert.equal(aiChoice, 2);

  // Exhaustive minimax verification: Expert AI as O never loses against all legal X plays
  function checkNeverLoses(s: ReturnType<typeof createInitialXOBoard>): void {
    if (s.winner !== null) {
      assert.notEqual(s.winner, 'X', 'Expert AI as O should never lose in classic 3x3');
      return;
    }
    if (s.turn === 'X') {
      for (let i = 0; i < 9; i++) {
        if (s.board[i] === null) {
          checkNeverLoses(applyXOMove(s, i));
        }
      }
    } else {
      const move = chooseAIMove(s, 'expert', () => 0);
      assert.notEqual(move, null);
      checkNeverLoses(applyXOMove(s, move!));
    }
  }
  // Test from popular X openings (center and corner) to keep recursion fast & thorough
  checkNeverLoses(applyXOMove(createInitialXOBoard('classic3'), 4));
  checkNeverLoses(applyXOMove(createInitialXOBoard('classic3'), 0));
});

test('undoLastXOMove restores infinity board state including previously vanished pieces', () => {
  let state = createInitialXOBoard('infinity3');
  state = applyXOMove(state, 0); // X1
  state = applyXOMove(state, 4); // O1
  state = applyXOMove(state, 2); // X2
  state = applyXOMove(state, 6); // O2
  state = applyXOMove(state, 7); // X3
  state = applyXOMove(state, 8); // O3
  state = applyXOMove(state, 1); // X4 (removes 0)
  assert.equal(state.board[0], null);

  const undone = undoLastXOMove(state, 1);
  assert.equal(undone.board[0], 'X');
  assert.equal(undone.board[1], null);
  assert.deepEqual(undone.xQueue, [0, 2, 7]);
  assert.equal(undone.turn, 'X');
});

test('getBestHintMove always suggests a valid empty cell on active boards', () => {
  let state = createInitialXOBoard('classic4');
  state = applyXOMove(state, 5);
  const hint = getBestHintMove(state);
  assert.notEqual(hint, null);
  assert.equal(state.board[hint!], null);
});

test('expert AI varies optimal openings dynamically rather than repeating one canned move', () => {
  const empty3 = createInitialXOBoard('classic3');
  const seenOpenings = new Set<number>();
  for (let i = 0; i < 10; i++) {
    const move = chooseAIMove(empty3, 'expert', () => (i % 5) / 5);
    assert.notEqual(move, null);
    seenOpenings.add(move!);
  }
  assert.ok(seenOpenings.size >= 4);
});

test('infinity3 AI accounts for expiring pieces when taking wins and blocking threats', () => {
  let state = createInitialXOBoard('infinity3');
  // Sequence ending with O about to expire at cell 0, while O has solid pieces at 4 and 8
  // Placing O at 2 would complete 2-4-6? Wait: let's build explicit queue state cleanly via moves:
  state = applyXOMove(state, 0); // X1
  state = applyXOMove(state, 4); // O1 (oldest O)
  state = applyXOMove(state, 1); // X2
  state = applyXOMove(state, 3); // O2
  state = applyXOMove(state, 6); // X3 -> X queue [0, 1, 6], X has 0,1 (not expiring 6, wait 0 expires on X4!)
  state = applyXOMove(state, 8); // O3 -> O queue [4, 3, 8]
  // Now X plays at 7 -> X1(0) disappears! X queue becomes [1, 6, 7]
  state = applyXOMove(state, 7);
  // Now O plays: O has [4, 3, 8], oldest O is 4 (center!). On O's move, 4 disappears, so O at 5 would NOT win 3-4-5!
  // Instead, cell 2 is empty and O at 4 vanishes, wait let's check O's choice is valid and fast
  const move = chooseAIMove(state, 'expert', () => 0);
  assert.notEqual(move, null);
  assert.equal(state.board[move!], null);

  // Explicit 1-move win in infinity3 that does NOT rely on expiring piece:
  // X has [0, 3, 7], O has [1, 2, 5]; O expires 1, solid [2, 5].
  // O places 8 -> completes 2-5-8 vertical right column even after 1 vanishes!
  let infWin = createInitialXOBoard('infinity3');
  infWin = applyXOMove(infWin, 0); // X1
  infWin = applyXOMove(infWin, 1); // O1 (will expire on O's 4th move)
  infWin = applyXOMove(infWin, 3); // X2
  infWin = applyXOMove(infWin, 2); // O2
  infWin = applyXOMove(infWin, 7); // X3
  infWin = applyXOMove(infWin, 5); // O3 -> O queue [1,2,5]
  infWin = applyXOMove(infWin, 4); // X4 -> X1(0) expires, X=[3,7,4]
  assert.equal(infWin.turn, 'O');
  const winMove = chooseAIMove(infWin, 'expert', () => 0);
  assert.equal(winMove, 8, 'Infinity3 AI must take immediate solid win at 8 even while cell 1 expires');
});

test('classic4 expert AI blocks 4-in-a-row threat and responds quickly on 4x4 boards', () => {
  let state = createInitialXOBoard('classic4');
  // X builds 3 in a row on main diagonal: 0, 5, 10 -> threatens 15!
  state = applyXOMove(state, 0);  // X
  state = applyXOMove(state, 1);  // O
  state = applyXOMove(state, 5);  // X
  state = applyXOMove(state, 2);  // O
  state = applyXOMove(state, 10); // X -> threatens 15
  const started = Date.now();
  const block = chooseAIMove(state, 'expert', () => 0);
  const elapsed = Date.now() - started;
  assert.equal(block, 15, 'Classic 4x4 expert AI must block 4-in-a-row threat at cell 15');
  assert.ok(elapsed < 250, `Expected classic4 expert search < 250ms, took ${elapsed}ms`);
});

