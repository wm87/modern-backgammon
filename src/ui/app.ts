import type { GameController, GameEvent } from '../app/controller';
import type { Mode, Session } from '../app/session';
import type { Difficulty } from '../core/ai';
import { availableMoves } from '../core/game';
import type { GameResult, Move } from '../core/types';
import { BoardView, type BoardViewState, type Location } from './board-view';
import { facesOf, renderDice } from './dice-view';
import { getElement } from './dom';
import { formatWinKind, formatWinner } from './format';
import { PanelView } from './panel-view';
import { playSound } from './sound';
import type { Stage } from './stage';

/** Time in milliseconds to watch the victory in the scene. */
const CELEBRATION = 2800;
/** Time in seconds until a flying checker touches the board in the scene. */
const LANDING = 0.5;

/** Renders the session and translates user input into controller calls. */
export class App {
  readonly #controller: GameController;
  readonly #stage: Stage | undefined;
  readonly #board: BoardView;
  readonly #panel = new PanelView();
  readonly #confirmDialog = getElement('confirm-dialog', HTMLDialogElement);
  readonly #resultDialog = getElement('result-dialog', HTMLDialogElement);
  #selected: Move['from'] | null = null;

  constructor(controller: GameController, stage?: Stage) {
    this.#controller = controller;
    this.#stage = stage;
    const choose = (location: Location): void => {
      this.#choose(location);
    };
    this.#board = new BoardView(getElement('board', HTMLElement), choose, (location) => {
      stage?.focus(location);
    });
    stage?.onChoose(choose);
    this.#bindEvents();
    controller.subscribe((session, event) => {
      this.#handleEvent(session, event);
    });
    this.#render();
  }

  #bindEvents(): void {
    const { primary, undo, sound, mode, difficulty } = this.#panel;
    const rulesDialog = getElement('rules-dialog', HTMLDialogElement);
    const menuDialog = getElement('menu-dialog', HTMLDialogElement);

    primary.addEventListener('click', () => {
      this.#runPrimary();
    });
    undo.addEventListener('click', () => {
      this.#controller.undo();
    });
    sound.addEventListener('click', () => {
      this.#controller.changeSettings({ sound: !this.#controller.session.settings.sound });
    });
    mode.addEventListener('change', () => {
      this.#controller.changeSettings({ mode: mode.value as Mode });
    });
    difficulty.addEventListener('change', () => {
      this.#controller.changeSettings({ difficulty: difficulty.value as Difficulty });
    });
    getElement('new-game', HTMLButtonElement).addEventListener('click', () => {
      this.#requestNewGame();
    });
    getElement('rules', HTMLButtonElement).addEventListener('click', () => {
      rulesDialog.showModal();
    });
    getElement('menu', HTMLButtonElement).addEventListener('click', () => {
      menuDialog.showModal();
    });
    const camera = getElement('camera', HTMLButtonElement);
    camera.hidden = !this.#stage;
    camera.addEventListener('click', () => {
      this.#stage?.returnHome();
    });
    for (const dialog of [this.#confirmDialog, this.#resultDialog]) {
      dialog.addEventListener('close', () => {
        if (dialog.returnValue === 'new-game') this.#controller.newGame();
      });
    }
    document.addEventListener('keydown', (event) => {
      this.#handleKey(event);
    });
  }

  #handleKey(event: KeyboardEvent): void {
    if (event.repeat || event.altKey || document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();

    if (event.ctrlKey || event.metaKey) {
      if (key === 'z') {
        event.preventDefault();
        this.#controller.undo();
      }
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    if (key === ' ') {
      // Active controls keep their native behaviour for the space key.
      if (target?.closest('button:not([aria-disabled="true"]), select, summary')) return;
      event.preventDefault();
      if (!this.#panel.primary.disabled) this.#runPrimary();
    } else if (key === 'escape') {
      this.#selected = null;
      this.#render();
    } else if (!target?.closest('select')) {
      if (key === 'n') this.#requestNewGame();
      if (key === 'u') this.#controller.undo();
    }
  }

  #handleEvent(session: Session, event: GameEvent): void {
    const player = session.game.current;
    const isMove = event === 'move' || event === 'hit' || event === 'bearOff';
    const move = isMove ? session.turnMoves.at(-1) : undefined;
    const origin = move && this.#board.checkerRect(move.from, player);

    this.#selected = null;
    this.#render(event === 'roll');

    if (move && origin) this.#board.animateMove(move.to, player, origin);
    if (session.settings.sound) playSound(event, isMove && this.#stage ? LANDING : 0);
    if (event === 'newGame') this.#stage?.returnHome();
    if (event === 'win' && session.game.result) this.#finish(session.game.result);
  }

  #finish(result: GameResult): void {
    if (!this.#stage) {
      this.#showResult(result);
      return;
    }
    this.#stage.celebrate();
    setTimeout(() => {
      // A new game may already have been started in the meantime.
      if (this.#controller.session.game.result === result) this.#showResult(result);
    }, CELEBRATION);
  }

  #runPrimary(): void {
    const { phase } = this.#controller.session.game;
    if (phase === 'over') this.#controller.newGame();
    else if (phase === 'move') this.#controller.endTurn();
    else this.#controller.roll();
  }

  #requestNewGame(): void {
    const { phase } = this.#controller.session.game;
    if (phase === 'opening' || phase === 'over') {
      this.#controller.newGame();
      return;
    }
    this.#confirmDialog.returnValue = '';
    this.#confirmDialog.showModal();
  }

  #showResult(result: GameResult): void {
    const { mode } = this.#controller.session.settings;
    getElement('result-title', HTMLElement).textContent = formatWinner(result, mode);
    getElement('result-text', HTMLElement).textContent = formatWinKind(result);
    this.#resultDialog.returnValue = '';
    this.#resultDialog.showModal();
  }

  /** Checkers on the bar have to move first, so they are always selected. */
  #sourceOf(moves: readonly Move[]): Move['from'] | null {
    return moves[0]?.from === 'bar' ? 'bar' : this.#selected;
  }

  #choose(location: Location): void {
    if (this.#controller.isComputerTurn) return;
    const moves = availableMoves(this.#controller.session.game);
    const source = this.#sourceOf(moves);

    // Several dice can bear off the same checker; the smallest one suffices.
    const [move] = moves
      .filter(({ from, to }) => from === source && to === location)
      .sort((a, b) => a.die - b.die);
    if (move) {
      this.#controller.play(move);
      return;
    }

    const next = moves.find(({ from }) => from === location)?.from ?? null;
    this.#selected = next === this.#selected ? null : next;
    this.#render();
  }

  #render(animateDice = false): void {
    const { session, isComputerTurn } = this.#controller;
    const { game } = session;
    const moves = isComputerTurn ? [] : availableMoves(game);
    const selected = this.#sourceOf(moves);

    const state: BoardViewState = {
      board: game.board,
      current: game.current,
      sources: new Set(moves.map((move) => move.from)),
      targets: new Set(moves.filter((move) => move.from === selected).map((move) => move.to)),
      selected,
    };
    const faces = facesOf(game);
    this.#board.render(state);
    renderDice(this.#board.dice, faces, animateDice);
    this.#stage?.render(state);
    this.#stage?.showDice(faces, animateDice);
    this.#panel.render(session, isComputerTurn, selected !== null);
  }
}
