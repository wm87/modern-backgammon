import { describe, expect, it } from 'vitest';
import { applyMove, createInitialBoard } from '../../src/core/board';
import type { Board, Player } from '../../src/core/types';
import { countOn, locationAt, poseOf, reassign, type Place } from '../../src/scene/layout';
import { makeBoard } from '../helpers';

const PLAYERS: readonly Player[] = ['white', 'black'];

function deal(player: Player, board: Board): Place[] {
  const start = Array.from({ length: 15 }, (_, slot): Place => ({ location: 'off', slot }));
  return reassign(start, player, board);
}

describe('locationAt', () => {
  it('finds the location of every checker position', () => {
    for (const player of PLAYERS) {
      for (const location of [...Array(24).keys(), 'bar', 'off'] as const) {
        for (let slot = 0; slot < 15; slot++) {
          const { x, z } = poseOf(player, { location, slot });
          expect(locationAt(x, z)).toBe(location);
        }
      }
    }
  });

  it('returns null outside of the board', () => {
    expect(locationAt(-9, 0)).toBeNull();
    expect(locationAt(0, 8)).toBeNull();
  });
});

describe('reassign', () => {
  it.each(PLAYERS)('places all checkers of %s according to the board', (player) => {
    const board = createInitialBoard();
    const places = deal(player, board);
    for (const location of [...Array(24).keys(), 'bar', 'off'] as const) {
      const count = places.filter((place) => place.location === location).length;
      expect(count).toBe(countOn(board, player, location));
    }
    expect(new Set(places.map(({ location, slot }) => `${location}/${slot}`)).size).toBe(15);
  });

  it('moves only the checker that was played', () => {
    const board = createInitialBoard();
    const before = deal('white', board);
    const after = reassign(
      before,
      'white',
      applyMove(board, 'white', { from: 16, to: 19, die: 3 }),
    );
    const moved = after.filter((place, index) => place !== before[index]);
    expect(moved).toEqual([{ location: 19, slot: 0 }]);
  });

  it('sends a hit checker to the bar', () => {
    const board = makeBoard({ white: { 1: 1 }, black: { 4: 1 }, off: { white: 14, black: 14 } });
    const before = deal('black', board);
    const after = reassign(before, 'black', applyMove(board, 'white', { from: 0, to: 3, die: 3 }));
    expect(after.filter((place) => place.location === 'bar')).toEqual([
      { location: 'bar', slot: 0 },
    ]);
  });
});
