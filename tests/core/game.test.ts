import { describe, expect, it } from 'vitest';
import { chooseTurn, type Difficulty } from '../../src/core/ai';
import { createInitialBoard } from '../../src/core/board';
import { rollDice } from '../../src/core/dice';
import {
  availableMoves,
  canEndTurn,
  canUndo,
  createGame,
  endTurn,
  playMove,
  rollOpening,
  rollTurn,
  undoMove,
  type GameState,
} from '../../src/core/game';
import { generateTurns } from '../../src/core/moves';
import { makeBoard, seededRandom, totalCheckers } from '../helpers';

function playFirstMoves(state: GameState): GameState {
  let next = state;
  for (let move = availableMoves(next)[0]; move; move = availableMoves(next)[0]) {
    next = playMove(next, move);
  }
  return next;
}

describe('opening roll', () => {
  it('is repeated on a tie', () => {
    const state = rollOpening(createGame(), [4, 4]);
    expect(state.phase).toBe('opening');
    expect(state.dice).toEqual([4, 4]);
  });

  it.each([
    ['white', [6, 2]],
    ['black', [2, 6]],
  ] as const)('lets %s start with the higher die', (player, dice) => {
    const state = rollOpening(createGame(), dice);
    expect(state).toMatchObject({ phase: 'move', current: player, remaining: dice });
  });
});

describe('turn', () => {
  it('grants four moves for a double', () => {
    const state = endTurn(playFirstMoves(rollOpening(createGame(), [6, 2])));
    expect(state).toMatchObject({ phase: 'roll', current: 'black' });
    expect(rollTurn(state, [3, 3]).remaining).toEqual([3, 3, 3, 3]);
  });

  it('can be undone move by move', () => {
    const start = rollOpening(createGame(), [3, 1]);
    const end = playFirstMoves(start);
    expect(end.undoStack).toHaveLength(2);
    expect(undoMove(undoMove(end))).toEqual(start);
    expect(canUndo(start)).toBe(false);
    expect(undoMove(start)).toBe(start);
  });

  it('cannot be ended while moves are available', () => {
    const state = rollOpening(createGame(), [3, 1]);
    expect(canEndTurn(state)).toBe(false);
    expect(() => endTurn(state)).toThrow();
  });

  it('rejects illegal moves and actions in the wrong phase', () => {
    const state = rollOpening(createGame(), [3, 1]);
    expect(() => playMove(state, { from: 0, to: 5, die: 5 })).toThrow(/Illegal move/);
    expect(() => rollTurn(state, [1, 2])).toThrow(/phase/);
  });

  it('ends the game with the last checker', () => {
    const state: GameState = {
      ...createGame(),
      phase: 'move',
      board: makeBoard({ white: { 24: 1 }, black: { 1: 15 }, off: { white: 14 } }),
      dice: [2, 1],
      remaining: [2, 1],
    };
    const over = playMove(state, { from: 23, to: 'off', die: 2 });
    expect(over).toMatchObject({ phase: 'over', result: { winner: 'white', kind: 'gammon' } });
    expect(canUndo(over)).toBe(false);
  });
});

describe('computer player', () => {
  it.each(['easy', 'medium', 'hard'] satisfies Difficulty[])(
    'plays a legal turn on level %s',
    (difficulty) => {
      const board = createInitialBoard();
      const moves = chooseTurn(board, 'black', [6, 5], difficulty, seededRandom(1));
      const legal = generateTurns(board, 'black', [6, 5]).map((turn) => turn.moves);
      expect(legal).toContainEqual(moves);
    },
  );

  it('wins the game when it can', () => {
    const board = makeBoard({
      white: { 23: 1, 24: 1 },
      black: { 1: 15 },
      off: { white: 13 },
    });
    expect(chooseTurn(board, 'white', [2, 1], 'hard')).toHaveLength(2);
  });

  it('returns no moves when it is blocked', () => {
    const board = makeBoard({
      white: { 10: 1 },
      black: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 },
      bar: { white: 1 },
    });
    expect(chooseTurn(board, 'white', [4, 4], 'hard')).toEqual([]);
  });

  it('finishes complete games without losing a checker', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const random = seededRandom(seed);
      let state = createGame();
      while (state.phase === 'opening') state = rollOpening(state, rollDice(random));

      for (let turn = 0; turn < 1000 && state.phase !== 'over'; turn++) {
        if (state.phase === 'roll') state = rollTurn(state, rollDice(random));
        const dice = state.dice;
        if (!dice) throw new Error('Dice missing');

        const difficulty = state.current === 'white' ? 'medium' : 'easy';
        for (const move of chooseTurn(state.board, state.current, dice, difficulty, random)) {
          state = playMove(state, move);
          expect(totalCheckers(state.board, 'white')).toBe(15);
          expect(totalCheckers(state.board, 'black')).toBe(15);
        }
        if (state.phase === 'move') state = endTurn(state);
      }
      expect(state.phase).toBe('over');
    }
  }, 60_000);
});
