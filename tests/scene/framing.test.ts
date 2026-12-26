import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CORNERS, fitDistance, TARGET } from '../../src/scene/framing';

const FOV = 35;
const SLOPE = Math.tan((FOV / 2) * (Math.PI / 180));

/** Largest screen coordinate of the board; 1 is the edge of the visible area. */
function extent(azimuth: number, elevation: number, aspect: number): number {
  const distance = fitDistance(azimuth, elevation, SLOPE * aspect, SLOPE);
  const camera = new PerspectiveCamera(FOV, aspect, 0.5, 600);
  const target = new Vector3(...TARGET);
  camera.position
    .set(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation),
    )
    .multiplyScalar(distance)
    .add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();

  const coordinates = CORNERS.flatMap((corner) => {
    const { x, y } = new Vector3(...corner).project(camera);
    return [Math.abs(x), Math.abs(y)];
  });
  return Math.max(...coordinates);
}

describe('fitDistance', () => {
  it.each([0.49, 1, 2.03])('fits the board exactly at aspect ratio %d', (aspect) => {
    for (let azimuth = -3; azimuth <= 3; azimuth += 0.5) {
      for (const elevation of [0.16, 0.6, 0.98, 1.25, 1.5]) {
        expect(extent(azimuth, elevation, aspect)).toBeCloseTo(1, 5);
      }
    }
  });
});
