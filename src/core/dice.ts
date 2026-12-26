import type { DicePair, Die } from './types';

/** Returns a number in the range [0, 1). */
export type Random = () => number;

export const secureRandom: Random = () => {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return (buffer[0] ?? 0) / 2 ** 32;
};

export function rollDie(random: Random = secureRandom): Die {
  return (Math.floor(random() * 6) + 1) as Die;
}

export function rollDice(random: Random = secureRandom): DicePair {
  return [rollDie(random), rollDie(random)];
}
