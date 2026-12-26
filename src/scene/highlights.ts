import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { Player } from '../core/types';
import type { BoardViewState, Location } from '../ui/board-view';
import type { BoardModel, Glow } from './board-model';
import { CHECKER_HEIGHT, countOn, poseOf } from './layout';

const HALO = new RingGeometry(0.46, 0.53, 56).rotateX(-Math.PI / 2);

function createHaloMaterial(color: number, brightness: number): MeshBasicMaterial {
  const material = new MeshBasicMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  material.color.set(color).multiplyScalar(brightness);
  return material;
}

/** Shows movable checkers, possible targets and the hovered location. */
export class Highlights {
  readonly group = new Group();
  readonly #model: BoardModel;
  readonly #sourceMaterial = createHaloMaterial(0xffb75e, 1.3);
  readonly #targetMaterial = createHaloMaterial(0xffd08a, 2);
  readonly #hover = new Mesh(HALO, createHaloMaterial(0xe8f6ff, 2.4));
  readonly #halos: Mesh[] = [];
  #state: BoardViewState | null = null;
  #hovered: Location | null = null;

  constructor(model: BoardModel) {
    this.#model = model;
    this.#hover.visible = false;
    this.#hover.scale.setScalar(1.06);
    this.group.add(this.#hover);
  }

  update(state: BoardViewState): void {
    this.#state = state;
    let used = 0;
    const show = (location: Location, material: MeshBasicMaterial, slotOffset: number): void => {
      let halo = this.#halos[used];
      if (!halo) {
        halo = new Mesh(HALO, material);
        this.#halos.push(halo);
        this.group.add(halo);
      }
      used += 1;
      halo.material = material;
      halo.visible = this.#moveTo(halo, state, location, slotOffset);
    };

    for (const location of state.sources) {
      if (location !== state.selected) show(location, this.#sourceMaterial, -1);
    }
    for (const location of state.targets) show(location, this.#targetMaterial, 0);
    for (const halo of this.#halos.slice(used)) halo.visible = false;
    this.hover(this.#hovered);
  }

  /** Marks a location and returns whether it can be chosen. */
  hover(location: Location | null): boolean {
    this.#hovered = location;
    this.#hover.visible = false;
    const state = this.#state;
    if (!state || location === null) return false;

    const isTarget = state.targets.has(location);
    if (!isTarget && !state.sources.has(location)) return false;
    this.#hover.visible = this.#moveTo(this.#hover, state, location, isTarget ? 0 : -1);
    return true;
  }

  advance(seconds: number, delta: number): void {
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 3.2);
    this.#sourceMaterial.opacity = 0.35 + 0.35 * pulse;
    this.#targetMaterial.opacity = 0.55 + 0.45 * pulse;

    const fade = (glow: Glow, isTarget: boolean): void => {
      const goal = isTarget ? 0.55 + 0.4 * pulse : 0;
      glow.emissiveIntensity += (goal - glow.emissiveIntensity) * Math.min(1, delta * 9);
    };
    const state = this.#state;
    this.#model.points.forEach((glow, index) => {
      fade(glow, state?.targets.has(index) ?? false);
    });
    for (const player of ['white', 'black'] as const satisfies readonly Player[]) {
      fade(this.#model.trays[player], state?.current === player && state.targets.has('off'));
    }
  }

  /** Places a halo around a slot; trays have none because they glow instead. */
  #moveTo(halo: Mesh, state: BoardViewState, location: Location, slotOffset: number): boolean {
    if (location === 'off') return false;
    const { board, current } = state;
    const slot = Math.max(0, countOn(board, current, location) + slotOffset);
    const { x, y, z } = poseOf(current, { location, slot });
    const height = slotOffset < 0 ? CHECKER_HEIGHT / 2 + 0.015 : -CHECKER_HEIGHT / 2 + 0.02;
    halo.position.set(x, y + height, z);
    return true;
  }
}
