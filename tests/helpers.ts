import { countAt, POINT_COUNT } from '../src/core/board';
import type { Random } from '../src/core/dice';
import type { Board, Player } from '../src/core/types';

interface BoardSetup {
  /** Checkers per point number (1 to 24). */
  white?: Record<number, number>;
  black?: Record<number, number>;
  bar?: Partial<Record<Player, number>>;
  off?: Partial<Record<Player, number>>;
}

export function makeBoard({ white = {}, black = {}, bar = {}, off = {} }: BoardSetup): Board {
  const points = new Array<number>(POINT_COUNT).fill(0);
  for (const [point, count] of Object.entries(white)) points[Number(point) - 1] = count;
  for (const [point, count] of Object.entries(black)) points[Number(point) - 1] = -count;
  return {
    points,
    bar: { white: 0, black: 0, ...bar },
    off: { white: 0, black: 0, ...off },
  };
}

export function totalCheckers(board: Board, player: Player): number {
  let total = board.bar[player] + board.off[player];
  for (let index = 0; index < POINT_COUNT; index++) total += countAt(board, player, index);
  return total;
}

/** Deterministic random numbers (mulberry32) for reproducible games. */
export function seededRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}
