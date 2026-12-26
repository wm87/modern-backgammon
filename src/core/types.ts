export type Player = 'white' | 'black';
export type Die = 1 | 2 | 3 | 4 | 5 | 6;
export type DicePair = readonly [Die, Die];

/**
 * Immutable board position.
 *
 * `points` holds 24 signed counts (index 0 = point 1): positive values are
 * white checkers, negative values are black checkers. White moves towards
 * index 23, black towards index 0.
 */
export interface Board {
  readonly points: readonly number[];
  readonly bar: Readonly<Record<Player, number>>;
  readonly off: Readonly<Record<Player, number>>;
}

export interface Move {
  readonly from: number | 'bar';
  readonly to: number | 'off';
  readonly die: Die;
}

export type WinKind = 'single' | 'gammon' | 'backgammon';

export interface GameResult {
  readonly winner: Player;
  readonly kind: WinKind;
  readonly points: 1 | 2 | 3;
}
