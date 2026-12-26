import {
  Euler,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { CHECKERS_PER_PLAYER } from '../core/board';
import type { Player } from '../core/types';
import type { BoardViewState } from '../ui/board-view';
import { easeInOut, type Animator, type Cancel } from './animator';
import { countOn, poseOf, reassign, type Place } from './layout';
import type { Sparks } from './sparks';

interface Piece {
  readonly object: Group;
  place: Place;
  isLifted: boolean;
  cancel: Cancel;
}

const FLIGHT = 0.6;
const HIT_DELAY = 0.42;
const FLAT = new Quaternion();
const UPRIGHT = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0));

/** Radius and height of the outline, from the bottom to the dished top. */
const PROFILE = [
  [0, -0.12],
  [0.39, -0.12],
  [0.435, -0.095],
  [0.45, -0.05],
  [0.45, 0.05],
  [0.435, 0.095],
  [0.39, 0.12],
  [0.34, 0.12],
  [0.3, 0.085],
  [0.16, 0.06],
  [0, 0.055],
] as const;

function createMaterials(player: Player): Record<'body' | 'ring' | 'core', Material> {
  if (player === 'white') {
    return {
      body: new MeshPhysicalMaterial({
        color: 0xf4ece0,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        iridescence: 1,
        iridescenceIOR: 1.8,
        iridescenceThicknessMinimum: 180,
        iridescenceThicknessMaximum: 520,
      }),
      ring: new MeshStandardMaterial({ color: 0xe0a94f, roughness: 0.2, metalness: 1 }),
      core: new MeshStandardMaterial({ color: 0xe8b35a, roughness: 0.15, metalness: 1 }),
    };
  }
  return {
    body: new MeshPhysicalMaterial({
      color: 0x12161c,
      roughness: 0.1,
      metalness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    ring: new MeshStandardMaterial({
      color: 0xc4602c,
      emissive: 0xff5a1c,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.9,
    }),
    core: new MeshStandardMaterial({
      color: 0x3a0f04,
      emissive: 0xff5316,
      emissiveIntensity: 2.6,
      roughness: 0.3,
    }),
  };
}

/** All 30 checkers. They fly to their new places whenever the board changes. */
export class Checkers {
  readonly group = new Group();
  readonly #animator: Animator;
  readonly #sparks: Sparks;
  readonly #pieces: Readonly<Record<Player, readonly Piece[]>>;

  constructor(animator: Animator, sparks: Sparks) {
    this.#animator = animator;
    this.#sparks = sparks;

    const body = new LatheGeometry(
      PROFILE.map(([radius, height]) => new Vector2(radius, height)),
      56,
    );
    const ring = new TorusGeometry(0.335, 0.02, 10, 56).rotateX(Math.PI / 2).translate(0, 0.118, 0);
    const core = new SphereGeometry(0.115, 24, 16).scale(1, 0.45, 1).translate(0, 0.07, 0);

    const createPieces = (player: Player): Piece[] => {
      const materials = createMaterials(player);
      return Array.from({ length: CHECKERS_PER_PLAYER }, (_, slot) => {
        const object = new Group();
        const bodyMesh = new Mesh(body, materials.body);
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        object.add(bodyMesh, new Mesh(ring, materials.ring), new Mesh(core, materials.core));

        const place: Place = { location: 'off', slot };
        const { x, y, z } = poseOf(player, place);
        object.position.set(x, y, z);
        object.quaternion.copy(UPRIGHT);
        this.group.add(object);
        return { object, place, isLifted: false, cancel: () => undefined };
      });
    };
    this.#pieces = { white: createPieces('white'), black: createPieces('black') };
  }

  update(state: BoardViewState): void {
    for (const player of ['white', 'black'] as const) this.#updatePlayer(player, state);
  }

  #updatePlayer(player: Player, { board, current, selected }: BoardViewState): void {
    const pieces = this.#pieces[player];
    const places = reassign(
      pieces.map((piece) => piece.place),
      player,
      board,
    );
    const isDealing = pieces.filter((piece, index) => piece.place !== places[index]).length > 4;
    let dealt = 0;

    pieces.forEach((piece, index) => {
      const place = places[index] ?? piece.place;
      const hasMoved = place !== piece.place;
      const isTop = place.slot === countOn(board, player, place.location) - 1;
      const isLifted = player === current && selected === place.location && isTop;
      if (!hasMoved && isLifted === piece.isLifted) return;

      const isHit = hasMoved && place.location === 'bar' && player !== current;
      let delay = 0;
      if (isHit) {
        delay = HIT_DELAY;
        this.#burst(piece.object.position.clone(), delay);
      } else if (hasMoved && isDealing) {
        delay = dealt++ * 0.05;
      }
      piece.place = place;
      piece.isLifted = isLifted;
      this.#fly(player, piece, hasMoved, delay);
    });
  }

  #burst(origin: Vector3, delay: number): void {
    this.#animator.run(
      0.01,
      (progress) => {
        if (progress === 1) this.#sparks.burst(origin, 90, 5, 0xff7a2a);
      },
      delay,
    );
  }

  #fly(player: Player, piece: Piece, hasMoved: boolean, delay: number): void {
    const { object, place, isLifted } = piece;
    const pose = poseOf(player, place);
    const from = object.position.clone();
    const to = new Vector3(pose.x, pose.y + (isLifted ? 0.55 : 0), pose.z);
    const fromRotation = object.quaternion.clone();
    const toRotation = pose.upright ? UPRIGHT : FLAT;
    const arc = hasMoved ? 0.9 + from.distanceTo(to) * 0.13 : 0;

    piece.cancel();
    piece.cancel = this.#animator.run(
      hasMoved ? FLIGHT : 0.2,
      (progress) => {
        const eased = easeInOut(progress);
        object.position.lerpVectors(from, to, eased);
        object.position.y += arc * 4 * eased * (1 - eased);
        object.quaternion.slerpQuaternions(fromRotation, toRotation, eased);
      },
      delay,
    );
  }
}
