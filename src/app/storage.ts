import { CHECKERS_PER_PLAYER, countAt, getResult, POINT_COUNT } from '../core/board';
import type { GameState } from '../core/game';
import type { Board, DicePair, Die, Move, Player } from '../core/types';
import type { LogEntry, Session, Settings } from './session';

const STORAGE_KEY = 'modern-backgammon';
const VERSION = 1;

type Data = Record<string, unknown>;

function isData(value: unknown): value is Data {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isListOf<T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(isItem);
}

function isIntegerBetween(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && Number(value) >= min && Number(value) <= max;
}

function isPlayer(value: unknown): value is Player {
  return value === 'white' || value === 'black';
}

function isDie(value: unknown): value is Die {
  return isIntegerBetween(value, 1, 6);
}

function isDicePair(value: unknown): value is DicePair {
  return isListOf(value, isDie) && value.length === 2;
}

function isPlayerCounts(value: unknown, max: number): value is Record<Player, number> {
  return (
    isData(value) && isIntegerBetween(value.white, 0, max) && isIntegerBetween(value.black, 0, max)
  );
}

function isCheckerCount(value: unknown): value is number {
  return isIntegerBetween(value, -CHECKERS_PER_PLAYER, CHECKERS_PER_PLAYER);
}

function hasAllCheckers(board: Board, player: Player): boolean {
  let total = board.bar[player] + board.off[player];
  for (let index = 0; index < POINT_COUNT; index++) total += countAt(board, player, index);
  return total === CHECKERS_PER_PLAYER;
}

function isBoard(value: unknown): value is Board {
  if (!isData(value)) return false;
  const { points, bar, off } = value;
  if (!isListOf(points, isCheckerCount) || points.length !== POINT_COUNT) return false;
  if (!isPlayerCounts(bar, CHECKERS_PER_PLAYER)) return false;
  if (!isPlayerCounts(off, CHECKERS_PER_PLAYER)) return false;
  const board = { points, bar, off };
  return hasAllCheckers(board, 'white') && hasAllCheckers(board, 'black');
}

function isMove(value: unknown): value is Move {
  return (
    isData(value) &&
    (value.from === 'bar' || isIntegerBetween(value.from, 0, POINT_COUNT - 1)) &&
    (value.to === 'off' || isIntegerBetween(value.to, 0, POINT_COUNT - 1)) &&
    isDie(value.die)
  );
}

function isLogEntry(value: unknown): value is LogEntry {
  return (
    isData(value) &&
    isPlayer(value.player) &&
    isDicePair(value.dice) &&
    isListOf(value.moves, isMove)
  );
}

function isSnapshot(value: unknown): value is GameState['undoStack'][number] {
  return isData(value) && isBoard(value.board) && isListOf(value.remaining, isDie);
}

function isGameState(value: unknown): value is GameState {
  if (!isData(value)) return false;
  const { phase, board, current, dice, remaining, undoStack } = value;
  if (!isBoard(board) || !isPlayer(current)) return false;
  if (dice !== null && !isDicePair(dice)) return false;
  if (!isListOf(remaining, isDie) || remaining.length > 4) return false;
  if (!isListOf(undoStack, isSnapshot)) return false;

  const isWon = getResult(board, current) !== null;
  switch (phase) {
    case 'opening':
    case 'roll':
      return !isWon;
    case 'move':
      return !isWon && dice !== null;
    case 'over':
      return isWon;
    default:
      return false;
  }
}

function isSettings(value: unknown): value is Settings {
  return (
    isData(value) &&
    (value.mode === 'computer' || value.mode === 'local') &&
    (value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard') &&
    typeof value.sound === 'boolean'
  );
}

/** Parses a saved session and returns null if it is damaged or outdated. */
export function parseSession(text: string): Session | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }

  if (!isData(data) || data.version !== VERSION) return null;
  const { game, settings, score, log, turnMoves } = data;
  if (!isGameState(game) || !isSettings(settings)) return null;
  if (!isPlayerCounts(score, Number.MAX_SAFE_INTEGER)) return null;
  if (!isListOf(log, isLogEntry) || !isListOf(turnMoves, isMove)) return null;

  return {
    game: { ...game, result: getResult(game.board, game.current) },
    settings,
    score,
    log,
    turnMoves,
  };
}

export function serializeSession(session: Session): string {
  return JSON.stringify({ version: VERSION, ...session });
}

export function loadSession(): Session | null {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text === null ? null : parseSession(text);
  } catch {
    // Storage can be blocked by browser settings; the game works without it.
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(STORAGE_KEY, serializeSession(session));
  } catch {
    // Storage can be full or blocked; the game works without it.
  }
}
