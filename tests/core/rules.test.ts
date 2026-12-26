import { describe, expect, it } from 'vitest';
import { applyMove, createInitialBoard, getResult, pipCount } from '../../src/core/board';
import { generateTurns, legalMoves, movesForDie } from '../../src/core/moves';
import { makeBoard, totalCheckers } from '../helpers';

describe('initial position', () => {
  it.each(['white', 'black'] as const)('gives %s 15 checkers and 167 pips', (player) => {
    const board = createInitialBoard();
    expect(totalCheckers(board, player)).toBe(15);
    expect(pipCount(board, player)).toBe(167);
  });
});

describe('moving', () => {
  it('moves white upwards and black downwards', () => {
    const board = makeBoard({ white: { 10: 1 }, black: { 20: 1 } });
    expect(movesForDie(board, 'white', 3)).toEqual([{ from: 9, to: 12, die: 3 }]);
    expect(movesForDie(board, 'black', 3)).toEqual([{ from: 19, to: 16, die: 3 }]);
  });

  it('does not allow landing on a point held by two opposing checkers', () => {
    const board = makeBoard({ white: { 10: 1 }, black: { 13: 2 } });
    expect(movesForDie(board, 'white', 3)).toEqual([]);
  });

  it('allows more than five checkers on a point', () => {
    const board = makeBoard({ white: { 1: 1, 4: 5 } });
    expect(movesForDie(board, 'white', 3)).toContainEqual({ from: 0, to: 3, die: 3 });
  });

  it('sends a hit blot to the bar', () => {
    const board = makeBoard({ white: { 10: 1 }, black: { 13: 1 } });
    const after = applyMove(board, 'white', { from: 9, to: 12, die: 3 });
    expect(after.points[12]).toBe(1);
    expect(after.bar.black).toBe(1);
  });
});

describe('entering from the bar', () => {
  it('has to happen before any other move', () => {
    const board = makeBoard({ white: { 10: 2 }, black: { 20: 1 }, bar: { white: 1, black: 1 } });
    expect(movesForDie(board, 'white', 4)).toEqual([{ from: 'bar', to: 3, die: 4 }]);
    expect(movesForDie(board, 'black', 4)).toEqual([{ from: 'bar', to: 20, die: 4 }]);
  });

  it('is impossible against a closed home board', () => {
    const board = makeBoard({
      white: { 10: 2 },
      black: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 },
      bar: { white: 1 },
    });
    expect(legalMoves(board, 'white', [3, 5])).toEqual([]);
  });
});

describe('duty to play as many dice as possible', () => {
  it('rejects a move that would prevent the second die from being played', () => {
    const board = makeBoard({ white: { 3: 1, 10: 1 }, black: { 9: 2, 14: 2, 21: 2 } });
    const moves = legalMoves(board, 'white', [6, 5]);
    expect(moves).toHaveLength(2);
    expect(moves).toContainEqual({ from: 2, to: 7, die: 5 });
    expect(moves).toContainEqual({ from: 9, to: 15, die: 6 });
  });

  it('requires the larger die if only one of them can be played', () => {
    const board = makeBoard({ white: { 10: 1 }, black: { 21: 2 } });
    expect(legalMoves(board, 'white', [5, 6])).toEqual([{ from: 9, to: 15, die: 6 }]);
  });

  it('plays a double four times', () => {
    const turns = generateTurns(createInitialBoard(), 'white', [1, 1, 1, 1]);
    expect(turns.length).toBeGreaterThan(0);
    expect(turns.every((turn) => turn.moves.length === 4)).toBe(true);
  });
});

describe('bearing off', () => {
  it('requires all checkers in the home board', () => {
    const board = makeBoard({ white: { 18: 1, 24: 1 } });
    expect(movesForDie(board, 'white', 1)).toEqual([{ from: 17, to: 18, die: 1 }]);
  });

  it('allows a larger die only for the rearmost checker', () => {
    const board = makeBoard({ white: { 21: 1, 23: 1 }, black: { 4: 1, 2: 1 } });
    expect(movesForDie(board, 'white', 6)).toEqual([{ from: 20, to: 'off', die: 6 }]);
    expect(movesForDie(board, 'black', 6)).toEqual([{ from: 3, to: 'off', die: 6 }]);
  });

  it('does not allow a larger die while a checker is further back', () => {
    const board = makeBoard({ white: { 19: 1, 22: 1 }, black: { 24: 2 } });
    expect(movesForDie(board, 'white', 5)).toEqual([]);
  });
});

describe('result', () => {
  it('is open until all checkers are borne off', () => {
    expect(getResult(makeBoard({ white: { 24: 1 }, off: { white: 14 } }), 'white')).toBeNull();
  });

  it.each([
    ['single', 1, makeBoard({ black: { 3: 14 }, off: { white: 15, black: 1 } })],
    ['gammon', 2, makeBoard({ black: { 3: 14, 18: 1 }, off: { white: 15 } })],
    ['backgammon', 3, makeBoard({ black: { 3: 14, 19: 1 }, off: { white: 15 } })],
    ['backgammon', 3, makeBoard({ black: { 3: 14 }, bar: { black: 1 }, off: { white: 15 } })],
  ] as const)('recognises a %s worth %i', (kind, points, board) => {
    expect(getResult(board, 'white')).toEqual({ winner: 'white', kind, points });
  });
});
