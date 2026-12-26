import type { BoardViewState, Location } from './board-view';
import type { DieFace } from './dice-view';

/** Optional visual board that is shown instead of the flat HTML board. */
export interface Stage {
  onChoose(listener: (location: Location) => void): void;
  render(state: BoardViewState): void;
  showDice(faces: readonly DieFace[], roll: boolean): void;
  /** Marks the location that has the keyboard focus. */
  focus(location: Location | null): void;
  /** Moves the camera back to the playing position. */
  returnHome(): void;
  celebrate(): void;
}
