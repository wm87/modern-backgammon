import {
  CHECKERS_PER_PLAYER,
  countAt,
  distanceToOff,
  opponentOf,
  pipCount,
  POINT_COUNT,
  rearmostDistance,
  SIGN,
} from './board';
import { secureRandom, type Random } from './dice';
import { generateTurns, type Turn } from './moves';
import type { Board, DicePair, Die, Move, Player } from './types';

export type Difficulty = 'easy' | 'medium' | 'hard';

const WIN_SCORE = 10_000;
/** Number of candidate turns the hard level examines with a look-ahead. */
const LOOKAHEAD_CANDIDATES = 4;
const EASY_NOISE = 40;

/** Rolls out of 36 that hit a blot at the given distance (index = distance). */
const HITTING_ROLLS = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3];

function hitProbability(board: Board, player: Player, index: number): number {
  const opponent = opponentOf(player);
  let missProbability = 1;

  const addShooter = (from: number): void => {
    const distance = (index - from) * SIGN[opponent];
    const rolls = distance > 0 ? (HITTING_ROLLS[distance] ?? 0) : 0;
    missProbability *= 1 - rolls / 36;
  };

  if (board.bar[opponent] > 0) addShooter(opponent === 'white' ? -1 : POINT_COUNT);
  for (let from = 0; from < POINT_COUNT; from++) {
    if (countAt(board, opponent, from) > 0) addShooter(from);
  }
  return 1 - missProbability;
}

function structureScore(board: Board, player: Player): number {
  let score = 0;
  let homePoints = 0;
  let run = 0;
  let longestRun = 0;

  for (let index = 0; index < POINT_COUNT; index++) {
    const count = countAt(board, player, index);
    const distance = distanceToOff(player, index);

    if (count >= 2) {
      run += 1;
      longestRun = Math.max(longestRun, run);
      if (distance <= 6) homePoints += 1;
      if (distance >= 19) score += 5; // anchor in the opponent's home board
    } else {
      run = 0;
    }
    if (count === 1) {
      const pipsLost = POINT_COUNT + 1 - distance;
      score -= hitProbability(board, player, index) * (pipsLost + 8);
    }
    if (count > 4) score -= (count - 4) * 2;
  }

  score += homePoints * 4 + longestRun ** 2;
  score += board.bar[opponentOf(player)] * (6 + homePoints * 4);
  return score;
}

/** Rates a position from `player`'s view with the opponent to roll next. */
export function evaluate(board: Board, player: Player): number {
  const opponent = opponentOf(player);
  if (board.off[player] === CHECKERS_PER_PLAYER) return WIN_SCORE;
  if (board.off[opponent] === CHECKERS_PER_PLAYER) return -WIN_SCORE;

  const race = pipCount(board, opponent) - pipCount(board, player);
  const borneOff = (board.off[player] - board.off[opponent]) * 4;

  const hasContact =
    rearmostDistance(board, player) + rearmostDistance(board, opponent) > POINT_COUNT + 1;
  if (!hasContact) return race + borneOff;

  return race + borneOff + structureScore(board, player) - structureScore(board, opponent);
}

function toDice([first, second]: DicePair): Die[] {
  return first === second ? [first, first, first, first] : [first, second];
}

/** Expected score after the opponent's best reply, averaged over all rolls. */
function lookahead(board: Board, player: Player): number {
  const opponent = opponentOf(player);
  if (board.off[player] === CHECKERS_PER_PLAYER) return WIN_SCORE;

  let total = 0;
  for (let first = 1; first <= 6; first++) {
    for (let second = first; second <= 6; second++) {
      const dice = toDice([first as Die, second as Die]);
      let bestReply = -Infinity;
      for (const reply of generateTurns(board, opponent, dice)) {
        bestReply = Math.max(bestReply, evaluate(reply.board, opponent));
      }
      total -= bestReply * (first === second ? 1 : 2);
    }
  }
  return total / 36;
}

function pickBest(turns: readonly Turn[], score: (turn: Turn) => number): readonly Move[] {
  let best: readonly Move[] = [];
  let bestScore = -Infinity;
  for (const turn of turns) {
    const value = score(turn);
    if (value > bestScore) {
      bestScore = value;
      best = turn.moves;
    }
  }
  return best;
}

export function chooseTurn(
  board: Board,
  player: Player,
  dice: DicePair,
  difficulty: Difficulty,
  random: Random = secureRandom,
): readonly Move[] {
  const turns = generateTurns(board, player, toDice(dice));

  if (difficulty === 'easy') {
    return pickBest(turns, (turn) => evaluate(turn.board, player) + random() * EASY_NOISE);
  }
  if (difficulty === 'medium' || turns.length === 1) {
    return pickBest(turns, (turn) => evaluate(turn.board, player));
  }

  const candidates = turns
    .map((turn) => ({ turn, score: evaluate(turn.board, player) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, LOOKAHEAD_CANDIDATES)
    .map(({ turn }) => turn);
  return pickBest(candidates, (turn) => lookahead(turn.board, player));
}
