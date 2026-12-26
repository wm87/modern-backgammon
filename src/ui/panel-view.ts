import type { Session } from '../app/session';
import { computeStats, type PlayerStats } from '../app/stats';
import { pipCount } from '../core/board';
import { canEndTurn, canUndo } from '../core/game';
import type { Player } from '../core/types';
import { createElement, getElement } from './dom';
import { formatLogEntry, formatStatus, playerName } from './format';

const PLAYERS: readonly Player[] = ['white', 'black'];

const PRIMARY_LABELS = {
  opening: 'Würfeln',
  roll: 'Würfeln',
  move: 'Zug beenden',
  over: 'Neues Spiel',
} as const;

const STAT_ROWS: readonly (readonly [string, (stats: PlayerStats) => string])[] = [
  ['Würfe', (stats) => String(stats.rolls)],
  ['Pasche', (stats) => String(stats.doubles)],
  ['Geschlagen', (stats) => String(stats.hits)],
  ['Ø Augen', (stats) => stats.averageDie.toFixed(1).replace('.', ',')],
];

/** Shows status, controls, players, statistics and the move log. */
export class PanelView {
  readonly primary = getElement('primary', HTMLButtonElement);
  readonly undo = getElement('undo', HTMLButtonElement);
  readonly sound = getElement('sound', HTMLButtonElement);
  readonly mode = getElement('mode', HTMLSelectElement);
  readonly difficulty = getElement('difficulty', HTMLSelectElement);
  readonly #newGame = getElement('new-game', HTMLButtonElement);
  readonly #status = getElement('status', HTMLElement);
  readonly #log = getElement('log', HTMLOListElement);
  readonly #stats = getElement('stats', HTMLTableSectionElement);

  render(session: Session, isComputerTurn: boolean, hasSource: boolean): void {
    this.#status.textContent = formatStatus(session, isComputerTurn, hasSource);
    this.#renderControls(session, isComputerTurn);
    for (const player of PLAYERS) this.#renderPlayer(session, player);
    this.#renderStats(session);
    this.#renderLog(session);
  }

  #renderControls({ game, settings }: Session, isComputerTurn: boolean): void {
    this.primary.textContent = PRIMARY_LABELS[game.phase];
    this.primary.disabled = isComputerTurn || (game.phase === 'move' && !canEndTurn(game));
    this.undo.disabled = isComputerTurn || !canUndo(game);
    this.mode.value = settings.mode;
    this.difficulty.value = settings.difficulty;
    this.difficulty.disabled = settings.mode === 'local';
    this.sound.textContent = settings.sound ? 'Ton: an' : 'Ton: aus';
    // Nothing to restart before the first roll; at the end the primary button does it.
    this.#newGame.disabled = game.phase === 'opening';
    this.#newGame.hidden = game.phase === 'over';
  }

  #renderPlayer({ game, settings, score }: Session, player: Player): void {
    const isActive = game.current === player && (game.phase === 'roll' || game.phase === 'move');
    getElement(`${player}-card`, HTMLElement).classList.toggle('is-active', isActive);
    const values = {
      name: playerName(player, settings.mode),
      pips: pipCount(game.board, player),
      off: game.board.off[player],
      score: score[player],
    };
    for (const [key, value] of Object.entries(values)) {
      getElement(`${player}-${key}`, HTMLElement).textContent = String(value);
    }
  }

  #renderStats({ log, settings }: Session): void {
    for (const player of PLAYERS) {
      const heading = getElement(`${player}-stats`, HTMLElement);
      heading.textContent = playerName(player, settings.mode);
    }
    const stats = computeStats(log);
    const rows = STAT_ROWS.map(([label, format]) => {
      const row = createElement('tr');
      const heading = createElement('th', '', label);
      heading.scope = 'row';
      row.append(
        heading,
        ...PLAYERS.map((player) => createElement('td', '', format(stats[player]))),
      );
      return row;
    });
    this.#stats.replaceChildren(...rows);
  }

  #renderLog({ log, settings }: Session): void {
    this.#log.replaceChildren(
      ...log.map((entry) => createElement('li', '', formatLogEntry(entry, settings.mode))),
    );
    this.#log.scrollTop = this.#log.scrollHeight;
  }
}
