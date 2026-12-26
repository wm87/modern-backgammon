import { applyMove, createInitialBoard, getResult, opponentOf } from './board';
import { legalMoves } from './moves';
import type { Board, DicePair, Die, GameResult, Move, Player } from './types';

export type Phase = 'opening' | 'roll' | 'move' | 'over';

interface Snapshot {
  readonly board: Board;
  readonly remaining: readonly Die[];
}

export interface GameState {
  readonly phase: Phase;
  readonly board: Board;
  readonly current: Player;
  /** Dice as rolled; in the opening phase one die per player (white, black). */
  readonly dice: DicePair | null;
  readonly remaining: readonly Die[];
  /** Positions before each move of the current turn, used for undo. */
  readonly undoStack: readonly Snapshot[];
  readonly result: GameResult | null;
}

export function createGame(): GameState {
  return {
    phase: 'opening',
    board: createInitialBoard(),
    current: 'white',
    dice: null,
    remaining: [],
    undoStack: [],
    result: null,
  };
}

function requirePhase(state: GameState, phase: Phase): void {
  if (state.phase !== phase) {
    throw new Error(`Expected phase "${phase}" but game is in phase "${state.phase}"`);
  }
}

/** Each player rolls one die; the higher one starts and plays both numbers. */
export function rollOpening(state: GameState, dice: DicePair): GameState {
  requirePhase(state, 'opening');
  const [white, black] = dice;
  if (white === black) return { ...state, dice };
  return {
    ...state,
    phase: 'move',
    current: white > black ? 'white' : 'black',
    dice,
    remaining: dice,
  };
}

export function rollTurn(state: GameState, dice: DicePair): GameState {
  requirePhase(state, 'roll');
  const [first, second] = dice;
  return {
    ...state,
    phase: 'move',
    dice,
    remaining: first === second ? [first, first, first, first] : dice,
  };
}

export function availableMoves(state: GameState): Move[] {
  return state.phase === 'move' ? legalMoves(state.board, state.current, state.remaining) : [];
}

export function playMove(state: GameState, move: Move): GameState {
  requirePhase(state, 'move');
  const isLegal = availableMoves(state).some(
    (legal) => legal.from === move.from && legal.to === move.to && legal.die === move.die,
  );
  if (!isLegal) {
    throw new Error(`Illegal move: ${move.from} to ${move.to} with ${move.die}`);
  }

  const board = applyMove(state.board, state.current, move);
  const remaining = [...state.remaining];
  remaining.splice(remaining.indexOf(move.die), 1);
  const result = getResult(board, state.current);

  return {
    ...state,
    phase: result ? 'over' : 'move',
    board,
    remaining,
    undoStack: result
      ? []
      : [...state.undoStack, { board: state.board, remaining: state.remaining }],
    result,
  };
}

export function canUndo(state: GameState): boolean {
  return state.phase === 'move' && state.undoStack.length > 0;
}

export function undoMove(state: GameState): GameState {
  const previous = state.undoStack.at(-1);
  if (!previous || !canUndo(state)) return state;
  return { ...state, ...previous, undoStack: state.undoStack.slice(0, -1) };
}

export function canEndTurn(state: GameState): boolean {
  return state.phase === 'move' && availableMoves(state).length === 0;
}

export function endTurn(state: GameState): GameState {
  if (!canEndTurn(state)) throw new Error('The turn cannot be ended while moves are available');
  return {
    ...state,
    phase: 'roll',
    current: opponentOf(state.current),
    dice: null,
    remaining: [],
    undoStack: [],
  };
}
