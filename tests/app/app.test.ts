import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameController } from '../../src/app/controller';
import { createSession, type Session } from '../../src/app/session';
import { computeStats } from '../../src/app/stats';
import { parseSession, serializeSession } from '../../src/app/storage';
import { availableMoves } from '../../src/core/game';
import { makeBoard, seededRandom } from '../helpers';

/** Random source that yields the given dice one after another. */
function fixedDice(...dice: number[]): () => number {
  return () => ((dice.shift() ?? 1) - 0.5) / 6;
}

function playAnyMoves(controller: GameController): void {
  let [move] = availableMoves(controller.session.game);
  while (move) {
    controller.play(move);
    [move] = availableMoves(controller.session.game);
  }
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('GameController', () => {
  it('lets the computer finish its turn and hands over to the player', () => {
    const controller = new GameController(createSession(), { random: fixedDice(1, 6) });
    controller.roll();
    expect(controller.isComputerTurn).toBe(true);

    vi.advanceTimersByTime(800);
    expect(controller.session.turnMoves).toEqual([]); // the dice are still rolling
    vi.advanceTimersByTime(800 * 3);
    expect(controller.session.game).toMatchObject({ phase: 'roll', current: 'white' });
    expect(controller.session.log).toHaveLength(1);
    expect(controller.session.log[0]?.moves).toHaveLength(2);
  });

  it('ignores the player during the turn of the computer', () => {
    const controller = new GameController(createSession(), { random: fixedDice(1, 6) });
    controller.roll();
    const before = controller.session;
    controller.roll();
    controller.undo();
    controller.endTurn();
    expect(controller.session).toBe(before);
  });

  it('keeps the planned computer turn when the sound is toggled', () => {
    const controller = new GameController(createSession(), { random: fixedDice(1, 6) });
    controller.roll();
    vi.advanceTimersByTime(800 * 2);
    controller.changeSettings({ sound: false });
    vi.advanceTimersByTime(800);
    expect(controller.session.turnMoves).toHaveLength(2);
  });

  it('takes back moves of the player', () => {
    const controller = new GameController(createSession(), { random: fixedDice(6, 1) });
    controller.roll();
    playAnyMoves(controller);
    controller.undo();
    controller.undo();
    expect(controller.session.turnMoves).toEqual([]);
    expect(controller.session.game.board).toEqual(createSession().game.board);
  });

  it('adds the value of a win to the score and keeps it for the next game', () => {
    const session = createSession();
    const controller = new GameController({
      ...session,
      game: {
        ...session.game,
        phase: 'move',
        board: makeBoard({ white: { 24: 1 }, black: { 1: 15 }, off: { white: 14 } }),
        dice: [2, 1],
        remaining: [2, 1],
      },
    });
    controller.play({ from: 23, to: 'off', die: 2 });
    expect(controller.session.game.phase).toBe('over');
    controller.newGame();
    expect(controller.session.score).toEqual({ white: 2, black: 0 });
    expect(controller.session.game.phase).toBe('opening');
  });
});

describe('saved sessions', () => {
  function playedSession(): Session {
    const controller = new GameController(createSession(), { random: seededRandom(3) });
    controller.changeSettings({ mode: 'local' });
    while (controller.session.game.phase === 'opening') controller.roll();
    playAnyMoves(controller);
    controller.endTurn();
    controller.roll();
    return controller.session;
  }

  it('are restored unchanged', () => {
    const session = playedSession();
    expect(parseSession(serializeSession(session))).toEqual(session);
  });

  it('are rejected when they are damaged', () => {
    const session = playedSession();
    const board = { ...session.game.board, off: { white: 3, black: 0 } };
    expect(parseSession('{')).toBeNull();
    expect(parseSession('{"version":1}')).toBeNull();
    expect(
      parseSession(serializeSession({ ...session, game: { ...session.game, board } })),
    ).toBeNull();
  });
});

describe('computeStats', () => {
  it('counts rolls, doubles and hits per player', () => {
    const stats = computeStats([
      { player: 'white', dice: [4, 3], moves: [{ from: 0, to: 4, die: 4 }] },
      { player: 'black', dice: [1, 1], moves: [{ from: 5, to: 4, die: 1 }] },
    ]);
    expect(stats.white).toEqual({ rolls: 1, doubles: 0, hits: 0, averageDie: 3.5 });
    expect(stats.black).toEqual({ rolls: 1, doubles: 1, hits: 1, averageDie: 1 });
  });
});
