interface Task {
  readonly start: number;
  readonly duration: number;
  readonly update: (progress: number) => void;
}

export type Cancel = () => void;

/** Runs time-based animations; with `instant` they jump to their end. */
export class Animator {
  readonly #tasks = new Set<Task>();
  readonly #instant: boolean;
  #time = 0;

  constructor(instant: boolean) {
    this.#instant = instant;
  }

  /** Calls `update` with a progress from 0 to 1. Times are in seconds. */
  run(duration: number, update: (progress: number) => void, delay = 0): Cancel {
    if (this.#instant) {
      update(1);
      return () => undefined;
    }
    const task: Task = { start: this.#time + delay, duration, update };
    this.#tasks.add(task);
    return () => {
      this.#tasks.delete(task);
    };
  }

  advance(delta: number): void {
    this.#time += delta;
    for (const task of [...this.#tasks]) {
      const progress = Math.min((this.#time - task.start) / task.duration, 1);
      if (progress < 0) continue;
      if (progress === 1) this.#tasks.delete(task);
      task.update(progress);
    }
  }
}

export function easeOut(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function easeInOut(t: number): number {
  return t * t * (3 - 2 * t);
}
