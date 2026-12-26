import {
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Die, Player } from '../core/types';
import { PIPS } from '../ui/dice-view';

export const DIE_SIZE = 0.72;
export const UP = new Vector3(0, 1, 0);

/** Direction of each face; opposite faces add up to seven. */
export const NORMALS: Readonly<Record<Die, Vector3>> = {
  1: new Vector3(0, 1, 0),
  2: new Vector3(0, 0, 1),
  3: new Vector3(1, 0, 0),
  4: new Vector3(-1, 0, 0),
  5: new Vector3(0, 0, -1),
  6: new Vector3(0, -1, 0),
};

const VALUES: readonly Die[] = [1, 2, 3, 4, 5, 6];
const CUBE = new RoundedBoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE, 5, 0.11);
const PIP = new SphereGeometry(0.066, 16, 10);

const PIP_MATRICES = VALUES.flatMap((value) => {
  const normal = NORMALS[value];
  const across = normal.x === 0 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
  const down = new Vector3().crossVectors(normal, across);
  const rotation = new Quaternion().setFromUnitVectors(UP, normal);
  return PIPS[value].map((cell) => {
    const position = normal
      .clone()
      .multiplyScalar(DIE_SIZE / 2)
      .addScaledVector(across, ((cell % 3) - 1) * DIE_SIZE * 0.26)
      .addScaledVector(down, (Math.floor(cell / 3) - 1) * DIE_SIZE * 0.26);
    return new Matrix4().compose(position, rotation, new Vector3(1, 0.22, 1));
  });
});

const BODY_MATERIALS = {
  white: new MeshPhysicalMaterial({
    color: 0xf6efe4,
    roughness: 0.18,
    clearcoat: 1,
    iridescence: 0.7,
    iridescenceIOR: 1.6,
  }),
  black: new MeshPhysicalMaterial({
    color: 0x14181f,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1,
  }),
};

const PIP_MATERIALS = {
  white: new MeshStandardMaterial({ color: 0x1c1209, roughness: 0.35 }),
  black: new MeshStandardMaterial({
    color: 0x4a1505,
    emissive: 0xff6a22,
    emissiveIntensity: 2.4,
  }),
};

export function createDieMesh(player: Player): Group {
  const cube = new Mesh(CUBE, BODY_MATERIALS[player]);
  cube.castShadow = true;
  cube.receiveShadow = true;
  const pips = new InstancedMesh(PIP, PIP_MATERIALS[player], PIP_MATRICES.length);
  PIP_MATRICES.forEach((matrix, index) => {
    pips.setMatrixAt(index, matrix);
  });
  return new Group().add(cube, pips);
}
