import type { Difficulty } from '../core/ai';
import { createGame, type GameState } from '../core/game';
import type { DicePair, Move, Player } from '../core/types';

export type Mode = 'computer' | 'local';

export interface Settings {
  readonly mode: Mode;
  readonly difficulty: Difficulty;
  readonly sound: boolean;
}

export interface LogEntry {
  readonly player: Player;
  readonly dice: DicePair;
  readonly moves: readonly Move[];
}

export interface Session {
  readonly game: GameState;
  readonly settings: Settings;
  /** Points won across all games. */
  readonly score: Readonly<Record<Player, number>>;
  readonly log: readonly LogEntry[];
  /** Moves already played in the current turn. */
  readonly turnMoves: readonly Move[];
}

export function createSession(): Session {
  return {
    game: createGame(),
    settings: { mode: 'computer', difficulty: 'medium', sound: true },
    score: { white: 0, black: 0 },
    log: [],
    turnMoves: [],
  };
}
