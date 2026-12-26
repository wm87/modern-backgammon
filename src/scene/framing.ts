import { FRAME_TOP } from './layout';

type Vector = readonly [x: number, y: number, z: number];

/** Point the camera looks at. */
export const TARGET: Vector = [0.75, 0, 0.1];

/** Corners of the board's upper side with a small margin. */
export const CORNERS: readonly Vector[] = [
  [-7.65, FRAME_TOP, -6.05],
  [9.15, FRAME_TOP, -6.05],
  [-7.65, FRAME_TOP, 6.05],
  [9.15, FRAME_TOP, 6.05],
];

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Smallest camera distance from which the whole board is visible. The slopes
 * are the tangents of half the visible angle, horizontally and vertically.
 */
export function fitDistance(
  azimuth: number,
  elevation: number,
  slopeX: number,
  slopeY: number,
): number {
  const [sinA, cosA] = [Math.sin(azimuth), Math.cos(azimuth)];
  const [sinE, cosE] = [Math.sin(elevation), Math.cos(elevation)];
  const towardsCamera: Vector = [sinA * cosE, sinE, cosA * cosE];
  const right: Vector = [cosA, 0, -sinA];
  const up: Vector = [-sinA * sinE, cosE, -cosA * sinE];

  const distances = CORNERS.map(([x, y, z]) => {
    const corner: Vector = [x - TARGET[0], y - TARGET[1], z - TARGET[2]];
    const horizontal = Math.abs(dot(corner, right)) / slopeX;
    const vertical = Math.abs(dot(corner, up)) / slopeY;
    return Math.max(horizontal, vertical) + dot(corner, towardsCamera);
  });
  return Math.max(...distances);
}
