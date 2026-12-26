import type { Board, GameResult, Move, Player } from './types';

export const POINT_COUNT = 24;
export const CHECKERS_PER_PLAYER = 15;

/** Sign of a player's checkers in `Board.points`, and their moving direction. */
export const SIGN: Readonly<Record<Player, 1 | -1>> = { white: 1, black: -1 };

export function opponentOf(player: Player): Player {
  return player === 'white' ? 'black' : 'white';
}

export function createInitialBoard(): Board {
  const points = new Array<number>(POINT_COUNT).fill(0);
  points[0] = 2;
  points[11] = 5;
  points[16] = 3;
  points[18] = 5;
  points[23] = -2;
  points[12] = -5;
  points[7] = -3;
  points[5] = -5;
  return { points, bar: { white: 0, black: 0 }, off: { white: 0, black: 0 } };
}

/** Number of checkers `player` has on the point with the given index. */
export function countAt(board: Board, player: Player, index: number): number {
  return Math.max(0, (board.points[index] ?? 0) * SIGN[player]);
}

/** Pips a checker on `index` needs to be borne off. */
export function distanceToOff(player: Player, index: number): number {
  return player === 'white' ? POINT_COUNT - index : index + 1;
}

export function pipCount(board: Board, player: Player): number {
  let pips = board.bar[player] * (POINT_COUNT + 1);
  for (let index = 0; index < POINT_COUNT; index++) {
    pips += countAt(board, player, index) * distanceToOff(player, index);
  }
  return pips;
}

/** Distance of the rearmost checker, or 0 when every checker is borne off. */
export function rearmostDistance(board: Board, player: Player): number {
  if (board.bar[player] > 0) return POINT_COUNT + 1;
  let rearmost = 0;
  for (let index = 0; index < POINT_COUNT; index++) {
    if (countAt(board, player, index) > 0) {
      rearmost = Math.max(rearmost, distanceToOff(player, index));
    }
  }
  return rearmost;
}

export function isHit(board: Board, player: Player, move: Move): boolean {
  return move.to !== 'off' && countAt(board, opponentOf(player), move.to) === 1;
}

/** Applies a move without checking its legality. */
export function applyMove(board: Board, player: Player, move: Move): Board {
  const sign = SIGN[player];
  const opponent = opponentOf(player);
  const points = [...board.points];
  const bar = { ...board.bar };
  const off = { ...board.off };

  if (move.from === 'bar') {
    bar[player] -= 1;
  } else {
    points[move.from] = (points[move.from] ?? 0) - sign;
  }

  if (move.to === 'off') {
    off[player] += 1;
  } else if (isHit(board, player, move)) {
    bar[opponent] += 1;
    points[move.to] = sign;
  } else {
    points[move.to] = (points[move.to] ?? 0) + sign;
  }

  return { points, bar, off };
}

export function boardKey(board: Board): string {
  return `${board.points.join(',')}|${board.bar.white},${board.bar.black}`;
}

/** Returns the result if `winner` has borne off all checkers, otherwise null. */
export function getResult(board: Board, winner: Player): GameResult | null {
  if (board.off[winner] < CHECKERS_PER_PLAYER) return null;

  const loser = opponentOf(winner);
  if (board.off[loser] > 0) return { winner, kind: 'single', points: 1 };

  // The winner's home board is the area 19 to 24 pips away for the loser.
  return rearmostDistance(board, loser) > 18
    ? { winner, kind: 'backgammon', points: 3 }
    : { winner, kind: 'gammon', points: 2 };
}
