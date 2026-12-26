import { countAt, POINT_COUNT } from '../core/board';
import type { Board, Player } from '../core/types';
import type { Location } from '../ui/board-view';

/** Position of a checker in terms of the game. */
export interface Place {
  readonly location: Location;
  readonly slot: number;
}

/** Centre of a checker in the scene; upright checkers stand on their edge. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly upright: boolean;
}

export const FRAME_TOP = 0.5;
export const FIELD_DEPTH = 5.3;
export const TRAY_X = 7.6;
export const CHECKER_RADIUS = 0.45;
export const CHECKER_HEIGHT = 0.24;

const LAYER = CHECKER_HEIGHT + 0.01;
const POINT_ROW = 5;
const BAR_ROW = 4;

export function pointX(index: number): number {
  const column = index < POINT_COUNT / 2 ? 11 - index : index - 12;
  return column - 5.5 + (column < 6 ? -0.6 : 0.6);
}

/** 1 for points close to the viewer, -1 for points on the far side. */
export function pointSide(index: number): 1 | -1 {
  return index < POINT_COUNT / 2 ? 1 : -1;
}

/** Location at a position on the board, or null outside of the playing areas. */
export function locationAt(x: number, z: number): Location | null {
  if (Math.abs(z) > FIELD_DEPTH + 0.6) return null;
  if (Math.abs(x) <= 0.6) return 'bar';
  if (Math.abs(x - TRAY_X) <= 0.75) return 'off';
  const column = Math.round(x + 5.5 + (x < 0 ? 0.6 : -0.6));
  if (column < 0 || column > 11) return null;
  return z > 0 ? 11 - column : 12 + column;
}

export function poseOf(player: Player, { location, slot }: Place): Pose {
  if (location === 'off') {
    const side = player === 'white' ? -1 : 1;
    return { x: TRAY_X, y: CHECKER_RADIUS + 0.03, z: side * (5.02 - slot * 0.27), upright: true };
  }
  if (location === 'bar') {
    const side = player === 'white' ? 1 : -1;
    const layer = Math.floor(slot / BAR_ROW);
    return {
      x: 0,
      y: FRAME_TOP + CHECKER_HEIGHT / 2 + layer * LAYER,
      z: side * (1 + (slot % BAR_ROW) * 0.95),
      upright: false,
    };
  }
  const layer = Math.floor(slot / POINT_ROW);
  return {
    x: pointX(location),
    y: 0.07 + CHECKER_HEIGHT / 2 + layer * LAYER,
    z: pointSide(location) * (4.78 - (slot % POINT_ROW) * 0.92),
    upright: false,
  };
}

export function countOn(board: Board, player: Player, location: Location): number {
  if (location === 'bar') return board.bar[player];
  if (location === 'off') return board.off[player];
  return countAt(board, player, location);
}

/**
 * Distributes a player's checkers according to the board. Checkers that can
 * stay keep their identical `Place` object, all others get a new one.
 */
export function reassign(places: readonly Place[], player: Player, board: Board): Place[] {
  const stays = ({ location, slot }: Place): boolean => slot < countOn(board, player, location);

  const locations: Location[] = [...Array(POINT_COUNT).keys(), 'bar', 'off'];
  const open = locations.flatMap((location) => {
    const kept = places.filter((place) => place.location === location && stays(place)).length;
    const missing = countOn(board, player, location) - kept;
    return Array.from({ length: missing }, (_, index) => ({ location, slot: kept + index }));
  });
  return places.map((place) => (stays(place) ? place : (open.shift() ?? place)));
}
