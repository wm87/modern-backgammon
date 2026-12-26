// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameController } from '../../src/app/controller';
import { createSession } from '../../src/app/session';
import { App } from '../../src/ui/app';

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} not found`);
  return found;
}

function point(number: number): HTMLElement {
  return element(`[aria-label^="Punkt ${number}:"]`);
}

function startApp(...dice: number[]): GameController {
  const session = createSession();
  const controller = new GameController(
    { ...session, settings: { mode: 'local', difficulty: 'easy', sound: false } },
    { random: () => ((dice.shift() ?? 1) - 0.5) / 6 },
  );
  new App(controller);
  return controller;
}

beforeEach(() => {
  const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
  document.body.replaceChildren(...page.body.children);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

describe('App', () => {
  it('shows the initial position with 30 checkers', () => {
    startApp();
    expect(document.querySelectorAll('.checker')).toHaveLength(30);
    expect(point(6).getAttribute('aria-label')).toBe('Punkt 6: 5 schwarze Steine');
    expect(element('#white-pips').textContent).toBe('167');
  });

  it('plays a complete turn by clicking', () => {
    const controller = startApp(3, 1);
    element('#primary').click();
    expect(document.querySelectorAll('.die')).toHaveLength(2);

    point(17).click();
    expect(point(20).classList).toContain('is-target');
    point(20).click();
    point(19).click();
    point(20).click();
    expect(point(20).getAttribute('aria-label')).toContain('2 weiße Steine');

    element('#primary').click();
    expect(controller.session.game).toMatchObject({ phase: 'roll', current: 'black' });
    expect(element('#log').textContent).toBe('Weiß (3-1): 17→20, 19→20');
  });

  it('tells who won the opening roll', () => {
    startApp(1, 3);
    expect(element('#new-game')).toHaveProperty('disabled', true);
    element('#primary').click();
    expect(element('#status').textContent).toBe('Schwarz beginnt mit 3 zu 1. Wähle einen Stein.');
    expect(element('#new-game')).toHaveProperty('disabled', false);
  });

  it('ignores clicks on points without a legal move', () => {
    startApp(3, 1);
    element('#primary').click();
    point(6).click();
    expect(document.querySelector('.is-selected')).toBeNull();
  });

  it('rolls with the space key and takes back a move with U', () => {
    const controller = startApp(3, 1);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(controller.session.game.phase).toBe('move');
    point(17).click();
    point(20).click();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'u', bubbles: true }));
    expect(controller.session.turnMoves).toEqual([]);
  });
});
