import type { GameEvent } from '../app/controller';

interface Tone {
  readonly frequency: number;
  readonly start: number;
  readonly duration: number;
  readonly type?: OscillatorType;
}

const TONES: Readonly<Partial<Record<GameEvent, readonly Tone[]>>> = {
  roll: [0, 0.07, 0.15, 0.26].map((start, index) => ({
    frequency: 240 - index * 25,
    start,
    duration: 0.05,
    type: 'triangle',
  })),
  move: [{ frequency: 320, start: 0, duration: 0.07, type: 'triangle' }],
  hit: [
    { frequency: 200, start: 0, duration: 0.09, type: 'square' },
    { frequency: 120, start: 0.08, duration: 0.14, type: 'square' },
  ],
  bearOff: [
    { frequency: 520, start: 0, duration: 0.08 },
    { frequency: 780, start: 0.07, duration: 0.12 },
  ],
  win: [523, 659, 784, 1047].map((frequency, index) => ({
    frequency,
    start: index * 0.14,
    duration: 0.3,
  })),
};

const VOLUME = 0.12;
let context: AudioContext | undefined;

/** Plays the synthesised sound effect for an event after a delay in seconds. */
export function playSound(event: GameEvent, delay = 0): void {
  const tones = TONES[event];
  if (!tones) return;

  context ??= new AudioContext();
  // Browsers keep audio suspended until the first user interaction.
  if (context.state === 'suspended') void context.resume();

  for (const { frequency, start, duration, type = 'sine' } of tones) {
    const begin = context.currentTime + delay + start;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(VOLUME, begin);
    gain.gain.exponentialRampToValueAtTime(0.001, begin + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(begin);
    oscillator.stop(begin + duration);
  }
}
