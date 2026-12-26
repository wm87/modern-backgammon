import type { GameState } from '../core/game';
import type { Die, Player } from '../core/types';
import { createElement } from './dom';

export interface DieFace {
  readonly value: Die;
  readonly player: Player;
  readonly used: boolean;
}

/** Occupied cells of the 3x3 grid, numbered row by row from 0. */
export const PIPS: Readonly<Record<Die, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function facesOf({ phase, dice, remaining, current }: GameState): DieFace[] {
  if (!dice) return [];
  const [first, second] = dice;
  if (phase === 'opening') {
    return [
      { value: first, player: 'white', used: false },
      { value: second, player: 'black', used: false },
    ];
  }
  if (first === second) {
    return Array.from({ length: 4 }, (_, index) => ({
      value: first,
      player: current,
      used: index >= remaining.length,
    }));
  }
  return dice.map((value) => ({ value, player: current, used: !remaining.includes(value) }));
}

function createDie({ value, player, used }: DieFace, animate: boolean): HTMLElement {
  const die = createElement('span', `die die--${player}`);
  die.classList.toggle('is-used', used);
  die.classList.toggle('is-rolling', animate);
  die.setAttribute('role', 'img');
  die.setAttribute('aria-label', `Würfel: ${value}${used ? ', verbraucht' : ''}`);
  for (const cell of PIPS[value]) {
    const pip = createElement('span', 'pip');
    pip.style.gridArea = `${Math.floor(cell / 3) + 1} / ${(cell % 3) + 1}`;
    die.append(pip);
  }
  return die;
}

export function renderDice(
  container: HTMLElement,
  faces: readonly DieFace[],
  animate: boolean,
): void {
  container.replaceChildren(...faces.map((face) => createDie(face, animate)));
}
