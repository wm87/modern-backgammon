import { applyMove, createInitialBoard, isHit } from '../core/board';
import type { Player } from '../core/types';
import type { LogEntry } from './session';

export interface PlayerStats {
  readonly rolls: number;
  readonly doubles: number;
  readonly hits: number;
  /** Average number shown per die. */
  readonly averageDie: number;
}

/** Derives the statistics of the current game by replaying its log. */
export function computeStats(log: readonly LogEntry[]): Record<Player, PlayerStats> {
  const hits: Record<Player, number> = { white: 0, black: 0 };
  let board = createInitialBoard();
  for (const { player, moves } of log) {
    for (const move of moves) {
      if (isHit(board, player, move)) hits[player] += 1;
      board = applyMove(board, player, move);
    }
  }

  const statsFor = (player: Player): PlayerStats => {
    const rolls = log.filter((entry) => entry.player === player).map((entry) => entry.dice);
    const total = rolls.reduce((sum, [first, second]) => sum + first + second, 0);
    return {
      rolls: rolls.length,
      doubles: rolls.filter(([first, second]) => first === second).length,
      hits: hits[player],
      averageDie: rolls.length > 0 ? total / (rolls.length * 2) : 0,
    };
  };
  return { white: statsFor('white'), black: statsFor('black') };
}
