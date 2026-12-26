import { countAt, POINT_COUNT } from '../core/board';
import type { Board, Move, Player } from '../core/types';
import { createElement } from './dom';
import { formatCheckers } from './format';

export type Location = Move['from'] | Move['to'];

export interface BoardViewState {
  readonly board: Board;
  readonly current: Player;
  readonly sources: ReadonlySet<Location>;
  readonly targets: ReadonlySet<Location>;
  readonly selected: Location | null;
}

interface Cell {
  readonly button: HTMLButtonElement;
  readonly stack: HTMLElement;
}

const MAX_VISIBLE = 5;
const MOVE_DURATION = 320;

export class BoardView {
  /** Area in the middle of the board that shows the dice. */
  readonly dice = createElement('div', 'dice');
  readonly #points: Cell[] = [];
  readonly #bars: Record<Player, Cell>;
  readonly #trays: Record<Player, Cell>;

  constructor(
    container: HTMLElement,
    onChoose: (location: Location) => void,
    onFocus: (location: Location | null) => void,
  ) {
    const createCell = (className: string, location: Location): Cell => {
      const button = createElement('button', `cell ${className}`);
      const stack = createElement('span', 'stack');
      button.type = 'button';
      button.append(stack);
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-disabled') !== 'true') onChoose(location);
      });
      button.addEventListener('focus', () => {
        onFocus(location);
      });
      button.addEventListener('blur', () => {
        onFocus(null);
      });
      return { button, stack };
    };

    for (let index = 0; index < POINT_COUNT; index++) {
      const side = index < POINT_COUNT / 2 ? 'bottom' : 'top';
      const shade = index % 2 === 0 ? 'light' : 'dark';
      const cell = createCell(`point point--${shade} cell--${side}`, index);
      cell.button.append(createElement('span', 'point-number', String(index + 1)));
      this.#points.push(cell);
    }
    // Checkers wait on the half of the bar from which they re-enter.
    this.#bars = {
      white: createCell('bar cell--bottom', 'bar'),
      black: createCell('bar cell--top', 'bar'),
    };
    this.#trays = {
      white: createCell('tray cell--top', 'off'),
      black: createCell('tray cell--bottom', 'off'),
    };

    const buttons = this.#points.map((cell) => cell.button);
    container.append(
      ...buttons.slice(12, 18),
      this.#bars.black.button,
      ...buttons.slice(18, 24),
      this.#trays.white.button,
      this.dice,
      ...buttons.slice(6, 12).reverse(),
      this.#bars.white.button,
      ...buttons.slice(0, 6).reverse(),
      this.#trays.black.button,
    );
  }

  render(state: BoardViewState): void {
    const { board, current } = state;
    this.#points.forEach((cell, index) => {
      const player: Player = countAt(board, 'white', index) > 0 ? 'white' : 'black';
      const count = countAt(board, player, index);
      this.#renderCell(cell, state, index, `Punkt ${index + 1}`, player, count, MAX_VISIBLE);
    });
    for (const player of ['white', 'black'] as const) {
      const cellState =
        player === current
          ? state
          : {
              ...state,
              sources: new Set<Location>(),
              targets: new Set<Location>(),
              selected: null,
            };
      this.#renderCell(this.#bars[player], cellState, 'bar', 'Bar', player, board.bar[player], 4);
      this.#renderCell(this.#trays[player], cellState, 'off', 'Aus', player, board.off[player], 15);
    }
  }

  /** Position of the uppermost checker, to be read before the next render. */
  checkerRect(location: Location, player: Player): DOMRect {
    const { button, stack } = this.#cellAt(location, player);
    return (stack.lastElementChild ?? button).getBoundingClientRect();
  }

  /** Lets the uppermost checker of a location slide in from `origin`. */
  animateMove(location: Location, player: Player, origin: DOMRect): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { button, stack } = this.#cellAt(location, player);
    const checker = stack.lastElementChild;
    if (!checker) return;

    const rect = checker.getBoundingClientRect();
    const x = origin.x + origin.width / 2 - rect.x - rect.width / 2;
    const y = origin.y + origin.height / 2 - rect.y - rect.height / 2;
    button.classList.add('is-moving');
    const animation = checker.animate(
      [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
      { duration: MOVE_DURATION, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
    );
    animation.onfinish = () => {
      button.classList.remove('is-moving');
    };
  }

  #cellAt(location: Location, player: Player): Cell {
    if (location === 'bar') return this.#bars[player];
    if (location === 'off') return this.#trays[player];
    const cell = this.#points[location];
    if (!cell) throw new RangeError(`Unknown point index ${location}`);
    return cell;
  }

  #renderCell(
    { button, stack }: Cell,
    { sources, targets, selected }: BoardViewState,
    location: Location,
    name: string,
    player: Player,
    count: number,
    maxVisible: number,
  ): void {
    const isSource = sources.has(location);
    const isTarget = targets.has(location);
    const isSelected = selected === location;
    const isActive = isSource || isTarget;

    button.classList.toggle('is-source', isSource);
    button.classList.toggle('is-target', isTarget);
    button.classList.toggle('is-selected', isSelected);
    button.classList.remove('is-moving');
    button.setAttribute('aria-disabled', String(!isActive));
    button.tabIndex = isActive ? 0 : -1;

    let label = `${name}: ${formatCheckers(player, count)}`;
    if (isSelected) label += ', ausgewählt';
    else if (isTarget) label += ', mögliches Ziel';
    else if (isSource) label += ', ziehbar';
    button.setAttribute('aria-label', label);

    const visible = Math.min(count, maxVisible);
    const checkers = Array.from({ length: visible }, (_, index) => {
      const showCount = count > maxVisible && index === visible - 1;
      return createElement('span', `checker checker--${player}`, showCount ? String(count) : '');
    });
    stack.replaceChildren(...checkers);
  }
}
