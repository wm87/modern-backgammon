import { Group, InstancedMesh, Quaternion, Vector3 } from 'three';
import type { DieFace } from '../ui/dice-view';
import { easeOut, type Animator, type Cancel } from './animator';
import { createDieMesh, DIE_SIZE, NORMALS, UP } from './die-mesh';

const ROLL_DURATION = 1.05;
const SPENT_SCALE = 0.55;

interface DieObject {
  readonly object: Group;
  used: boolean;
}

/** Dice that roll across the board and come to rest on the given values. */
export class Dice {
  readonly group = new Group();
  readonly #animator: Animator;
  #dice: DieObject[] = [];
  #cancels: Cancel[] = [];
  #key = '';

  constructor(animator: Animator) {
    this.#animator = animator;
  }

  show(faces: readonly DieFace[], roll: boolean): void {
    const key = faces.map(({ player, value }) => `${player}${value}`).join();
    if (roll || key !== this.#key) {
      this.#key = key;
      this.#replace(faces, roll);
    }
    faces.forEach(({ used }, index) => {
      const die = this.#dice[index];
      if (die && die.used !== used) this.#setUsed(die, used);
    });
  }

  #replace(faces: readonly DieFace[], roll: boolean): void {
    for (const cancel of this.#cancels) cancel();
    this.#cancels = [];
    this.group.traverse((object) => {
      if (object instanceof InstancedMesh) object.dispose();
    });
    this.group.clear();

    this.#dice = faces.map((face, index) => {
      const own = faces.filter(({ player }) => player === face.player);
      const position = faces.slice(0, index).filter(({ player }) => player === face.player).length;
      const object = createDieMesh(face.player);
      this.group.add(object);
      this.#place(object, face, position - (own.length - 1) / 2, index, roll);
      return { object, used: false };
    });
  }

  /** White rolls onto the right half of the board, black onto the left one. */
  #place(object: Group, face: DieFace, offset: number, index: number, roll: boolean): void {
    const side = face.player === 'white' ? 1 : -1;
    const end = new Vector3(side * 3.6 + offset * 1.1, DIE_SIZE / 2, 0);
    const yaw = new Quaternion().setFromAxisAngle(UP, (Math.random() - 0.5) * 0.7);
    const rest = new Quaternion().setFromUnitVectors(NORMALS[face.value], UP).premultiply(yaw);
    object.position.copy(end);
    object.quaternion.copy(rest);
    if (!roll) return;

    const start = new Vector3(side * (11 + index * 0.6), 0, 0.6 - index * 0.4);
    const travel = new Vector3().subVectors(end, start).setY(0);
    const distance = travel.length();
    const axis = new Vector3().crossVectors(UP, travel.normalize());
    const spin = new Quaternion();

    const update = (progress: number): void => {
      const eased = easeOut(progress);
      object.position.lerpVectors(start, end, eased);
      const bounce = Math.abs(Math.cos(progress * Math.PI * 1.5));
      object.position.y = (DIE_SIZE / 2) * object.scale.y + 3 * (1 - progress) ** 2 * bounce;
      // The remaining distance determines the remaining rotation.
      spin.setFromAxisAngle(axis, (-(1 - eased) * distance) / (DIE_SIZE * 0.6));
      object.quaternion.multiplyQuaternions(spin, rest);
    };
    update(0);
    this.#cancels.push(this.#animator.run(ROLL_DURATION, update, index * 0.07));
  }

  #setUsed(die: DieObject, used: boolean): void {
    die.used = used;
    const { object } = die;
    const from = object.scale.x;
    const to = used ? SPENT_SCALE : 1;
    this.#cancels.push(
      this.#animator.run(0.25, (progress) => {
        const scale = from + (to - from) * easeOut(progress);
        object.scale.setScalar(scale);
        object.position.y = (DIE_SIZE / 2) * scale;
      }),
    );
  }
}
