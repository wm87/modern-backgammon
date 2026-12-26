import {
  applyMove,
  boardKey,
  countAt,
  distanceToOff,
  opponentOf,
  POINT_COUNT,
  rearmostDistance,
  SIGN,
} from './board';
import type { Board, Die, Move, Player } from './types';

export interface Turn {
  readonly moves: readonly Move[];
  readonly board: Board;
}

function isOpen(board: Board, player: Player, index: number): boolean {
  return countAt(board, opponentOf(player), index) < 2;
}

function withoutDie(dice: readonly Die[], die: Die): Die[] {
  const rest = [...dice];
  rest.splice(rest.indexOf(die), 1);
  return rest;
}

/** Moves available for a single die, ignoring the duty to use both dice. */
export function movesForDie(board: Board, player: Player, die: Die): Move[] {
  if (board.bar[player] > 0) {
    const to = player === 'white' ? die - 1 : POINT_COUNT - die;
    return isOpen(board, player, to) ? [{ from: 'bar', to, die }] : [];
  }

  const moves: Move[] = [];
  const rearmost = rearmostDistance(board, player);

  for (let from = 0; from < POINT_COUNT; from++) {
    if (countAt(board, player, from) === 0) continue;

    const to = from + SIGN[player] * die;
    if (to >= 0 && to < POINT_COUNT) {
      if (isOpen(board, player, to)) moves.push({ from, to, die });
      continue;
    }

    // Bearing off: a larger die may only be used for the rearmost checker.
    const distance = distanceToOff(player, from);
    if (rearmost <= 6 && (distance === die || distance === rearmost)) {
      moves.push({ from, to: 'off', die });
    }
  }
  return moves;
}

/** Largest number of dice that can be played from this position. */
function maxPlayable(
  board: Board,
  player: Player,
  dice: readonly Die[],
  cache: Map<string, number>,
): number {
  if (dice.length === 0) return 0;

  const key = `${boardKey(board)}|${dice.join('')}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  let best = 0;
  search: for (const die of new Set(dice)) {
    const rest = withoutDie(dice, die);
    for (const move of movesForDie(board, player, die)) {
      best = Math.max(best, 1 + maxPlayable(applyMove(board, player, move), player, rest, cache));
      if (best === dice.length) break search;
    }
  }
  cache.set(key, best);
  return best;
}

/**
 * Legal next moves under the official rules: as many dice as possible must be
 * played, and if only one of two dice can be played, it must be the larger one.
 */
export function legalMoves(
  board: Board,
  player: Player,
  dice: readonly Die[],
  cache = new Map<string, number>(),
): Move[] {
  const best = maxPlayable(board, player, dice, cache);
  if (best === 0) return [];

  const moves: Move[] = [];
  for (const die of new Set(dice)) {
    const rest = withoutDie(dice, die);
    for (const move of movesForDie(board, player, die)) {
      const total = 1 + maxPlayable(applyMove(board, player, move), player, rest, cache);
      if (total === best) moves.push(move);
    }
  }

  if (best === 1 && dice.length === 2) {
    const largest = Math.max(...moves.map((move) => move.die));
    return moves.filter((move) => move.die === largest);
  }
  return moves;
}

/** All complete turns, reduced to one move order per resulting position. */
export function generateTurns(board: Board, player: Player, dice: readonly Die[]): Turn[] {
  const turns = new Map<string, Turn>();
  const visited = new Set<string>();
  const cache = new Map<string, number>();

  const visit = (position: Board, rest: readonly Die[], moves: readonly Move[]): void => {
    const key = `${boardKey(position)}|${rest.join('')}`;
    if (visited.has(key)) return;
    visited.add(key);

    const next = legalMoves(position, player, rest, cache);
    if (next.length === 0) {
      turns.set(boardKey(position), { moves, board: position });
      return;
    }
    for (const move of next) {
      visit(applyMove(position, player, move), withoutDie(rest, move.die), [...moves, move]);
    }
  };

  visit(board, dice, []);
  return [...turns.values()];
}
