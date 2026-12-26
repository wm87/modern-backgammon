import {
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
} from 'three';
import { POINT_COUNT } from '../core/board';
import type { Player } from '../core/types';
import { FIELD_DEPTH, FRAME_TOP, pointSide, pointX, TRAY_X } from './layout';
import { createLabelTexture, createStoneTexture } from './textures';

/** Surface that lights up from within when it is a possible target. */
export type Glow = MeshStandardMaterial;

export interface BoardModel {
  readonly group: Group;
  readonly points: readonly Glow[];
  readonly trays: Readonly<Record<Player, Glow>>;
}

type Rectangle = readonly [left: number, right: number, bottom: number, top: number];

const OUTLINE: Rectangle = [-7.25, 8.75, -5.95, 5.95];
const OPENINGS: readonly Rectangle[] = [
  [-6.7, -0.5, -FIELD_DEPTH, FIELD_DEPTH],
  [0.5, 6.7, -FIELD_DEPTH, FIELD_DEPTH],
  [TRAY_X - 0.55, TRAY_X + 0.55, 0.3, FIELD_DEPTH],
  [TRAY_X - 0.55, TRAY_X + 0.55, -FIELD_DEPTH, -0.3],
];

function trace<T extends Path>(path: T, rectangle: Rectangle, radius: number, grow = 0): T {
  const [left, right, bottom, top] = [
    rectangle[0] - grow,
    rectangle[1] + grow,
    rectangle[2] - grow,
    rectangle[3] + grow,
  ];
  path.moveTo(left + radius, bottom);
  path.lineTo(right - radius, bottom);
  path.quadraticCurveTo(right, bottom, right, bottom + radius);
  path.lineTo(right, top - radius);
  path.quadraticCurveTo(right, top, right - radius, top);
  path.lineTo(left + radius, top);
  path.quadraticCurveTo(left, top, left, top - radius);
  path.lineTo(left, bottom + radius);
  path.quadraticCurveTo(left, bottom, left + radius, bottom);
  return path;
}

/** Extrudes a shape upwards and places its lower side at `bottom`. */
function extrude(shape: Shape, height: number, bottom: number, bevel = 0): BufferGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bottom + bevel, 0);
  return geometry;
}

/** Faceted blade pointing towards the middle of the board. */
function createBladeGeometry(): BufferGeometry {
  const [base, tip, half, ridge] = [5.22, 0.95, 0.45, 0.055];
  const left = [-half, 0, base];
  const right = [half, 0, base];
  const crest = [0, ridge, base];
  const end = [0, 0.01, tip];
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([left, crest, end, crest, right, end].flat(), 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function createBody(group: Group): void {
  const obsidian = new MeshPhysicalMaterial({
    color: 0x0a0d11,
    roughness: 0.16,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const gold = new MeshStandardMaterial({ color: 0xd9a55a, roughness: 0.24, metalness: 1 });
  const stone = new MeshPhysicalMaterial({
    map: createStoneTexture(),
    roughness: 0.38,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
  });

  const frame = trace(new Shape(), OUTLINE, 0.7);
  frame.holes.push(...OPENINGS.map((opening) => trace(new Path(), opening, 0.12)));
  const body = new Mesh(extrude(frame, 1.2, FRAME_TOP - 1.2, 0.05), obsidian);

  const floor = new Mesh(new BoxGeometry(15.6, 0.4, 11.4), stone);
  floor.position.set(0.75, -0.2, 0);

  const band = new Mesh(extrude(trace(new Shape(), OUTLINE, 0.7, 0.075), 0.05, -0.12), gold);
  for (const mesh of [body, floor, band]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  for (const opening of OPENINGS) {
    const line = trace(new Shape(), opening, 0.12, 0.13);
    line.holes.push(trace(new Path(), opening, 0.12, 0.09));
    group.add(new Mesh(extrude(line, 0.012, FRAME_TOP), gold));
  }
}

function addLabel(group: Group, index: number): void {
  const material = new MeshBasicMaterial({
    map: createLabelTexture(String(index + 1)),
    color: 0xd9b47a,
    transparent: true,
    depthWrite: false,
  });
  const label = new Mesh(new PlaneGeometry(0.42, 0.42), material);
  label.rotation.x = -Math.PI / 2;
  label.position.set(pointX(index), FRAME_TOP + 0.015, pointSide(index) * 5.68);
  group.add(label);
}

export function createBoardModel(): BoardModel {
  const group = new Group();
  createBody(group);

  const blade = createBladeGeometry();
  const points = Array.from({ length: POINT_COUNT }, (_, index) => {
    const material = new MeshPhysicalMaterial({
      color: index % 2 === 0 ? 0xa9c6d4 : 0x9a4526,
      emissive: 0xffa648,
      emissiveIntensity: 0,
      roughness: 0.24,
      metalness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const mesh = new Mesh(blade, material);
    mesh.position.set(pointX(index), 0.008, 0);
    if (pointSide(index) === -1) mesh.rotation.y = Math.PI;
    mesh.receiveShadow = true;
    group.add(mesh);
    addLabel(group, index);
    return material;
  });

  const createTray = (side: 1 | -1): Glow => {
    const material = new MeshStandardMaterial({
      color: 0x10171d,
      emissive: 0xffa648,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const mesh = new Mesh(new PlaneGeometry(1, 4.9), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(TRAY_X, 0.012, side * 2.8);
    mesh.receiveShadow = true;
    group.add(mesh);
    return material;
  };
  return { group, points, trays: { white: createTray(-1), black: createTray(1) } };
}
