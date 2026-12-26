import { chooseTurn } from '../core/ai';
import { isHit } from '../core/board';
import { rollDice, secureRandom, type Random } from '../core/dice';
import {
  canEndTurn,
  canUndo,
  createGame,
  endTurn,
  playMove,
  rollOpening,
  rollTurn,
  undoMove,
  type GameState,
} from '../core/game';
import type { Move, Player } from '../core/types';
import type { Session, Settings } from './session';

export type GameEvent =
  'roll' | 'move' | 'hit' | 'bearOff' | 'undo' | 'turnEnd' | 'win' | 'newGame' | 'settings';

export type Listener = (session: Session, event: GameEvent) => void;

export const COMPUTER: Player = 'black';

interface Options {
  readonly random?: Random;
  /** Pause in milliseconds before each action of the computer. */
  readonly computerDelay?: number;
}

/** Connects the rules engine with the user interface and the computer player. */
export class GameController {
  #session: Session;
  #plan: Move[] | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  readonly #listeners = new Set<Listener>();
  readonly #random: Random;
  readonly #computerDelay: number;

  constructor(session: Session, { random = secureRandom, computerDelay = 800 }: Options = {}) {
    this.#session = session;
    this.#random = random;
    this.#computerDelay = computerDelay;
  }

  get session(): Session {
    return this.#session;
  }

  get isComputerTurn(): boolean {
    const { game, settings } = this.#session;
    return (
      settings.mode === 'computer' &&
      game.current === COMPUTER &&
      (game.phase === 'roll' || game.phase === 'move')
    );
  }

  subscribe(listener: Listener): void {
    this.#listeners.add(listener);
  }

  /** Continues a restored game in which it is the computer's turn. */
  start(): void {
    this.#scheduleComputer();
  }

  roll(): void {
    if (!this.isComputerTurn) this.#roll();
  }

  play(move: Move): void {
    if (!this.isComputerTurn) this.#play(move);
  }

  undo(): void {
    const { game, turnMoves } = this.#session;
    if (this.isComputerTurn || !canUndo(game)) return;
    this.#update({ game: undoMove(game), turnMoves: turnMoves.slice(0, -1) }, 'undo');
  }

  endTurn(): void {
    if (!this.isComputerTurn && canEndTurn(this.#session.game)) this.#endTurn();
  }

  newGame(): void {
    this.#plan = null;
    this.#update({ game: createGame(), log: [], turnMoves: [] }, 'newGame');
  }

  changeSettings(changes: Partial<Settings>): void {
    // Only these settings affect a turn the computer has already planned.
    if (changes.mode ?? changes.difficulty) this.#plan = null;
    this.#update({ settings: { ...this.#session.settings, ...changes } }, 'settings');
  }

  #update(changes: Partial<Session>, event: GameEvent): void {
    this.#session = { ...this.#session, ...changes };
    for (const listener of this.#listeners) listener(this.#session, event);
    this.#scheduleComputer();
  }

  #roll(): void {
    const { game } = this.#session;
    if (game.phase === 'opening') {
      this.#update({ game: rollOpening(game, rollDice(this.#random)) }, 'roll');
    } else if (game.phase === 'roll') {
      this.#update({ game: rollTurn(game, rollDice(this.#random)) }, 'roll');
    }
  }

  #play(move: Move): void {
    const before = this.#session.game;
    const game = playMove(before, move);
    const turnMoves = [...this.#session.turnMoves, move];

    if (game.result) {
      const { winner, points } = game.result;
      const score = { ...this.#session.score };
      score[winner] += points;
      this.#update({ game, score, log: this.#logWith(game, turnMoves), turnMoves: [] }, 'win');
      return;
    }

    let event: GameEvent = 'move';
    if (move.to === 'off') event = 'bearOff';
    else if (isHit(before.board, before.current, move)) event = 'hit';
    this.#update({ game, turnMoves }, event);
  }

  #endTurn(): void {
    const { game, turnMoves } = this.#session;
    this.#plan = null;
    this.#update(
      { game: endTurn(game), log: this.#logWith(game, turnMoves), turnMoves: [] },
      'turnEnd',
    );
  }

  #logWith(game: GameState, moves: readonly Move[]): Session['log'] {
    const { log } = this.#session;
    return game.dice ? [...log, { player: game.current, dice: game.dice, moves }] : log;
  }

  #scheduleComputer(): void {
    clearTimeout(this.#timer);
    if (!this.isComputerTurn) return;
    // The dice need time to come to rest before the first move.
    const { game, turnMoves } = this.#session;
    const hasJustRolled = game.phase === 'move' && turnMoves.length === 0;
    this.#timer = setTimeout(
      () => {
        this.#computerStep();
      },
      this.#computerDelay * (hasJustRolled ? 2 : 1),
    );
  }

  #computerStep(): void {
    if (this.#session.game.phase === 'roll') {
      this.#roll();
      return;
    }

    this.#plan ??= this.#planTurn();
    const move = this.#plan.shift();
    if (move) this.#play(move);
    else this.#endTurn();
  }

  /** Plans the whole turn, taking back moves of an interrupted one first. */
  #planTurn(): Move[] {
    let { game } = this.#session;
    while (canUndo(game)) game = undoMove(game);
    this.#session = { ...this.#session, game, turnMoves: [] };

    if (!game.dice) return [];
    const { difficulty } = this.#session.settings;
    return [...chooseTurn(game.board, game.current, game.dice, difficulty, this.#random)];
  }
}
