import { GameController } from './app/controller';
import { createSession } from './app/session';
import { loadSession, saveSession } from './app/storage';
import { App } from './ui/app';
import { getElement } from './ui/dom';
import type { Stage } from './ui/stage';

/** Loads the 3D scene; without WebGL the flat HTML board is used instead. */
async function createStage(): Promise<Stage | undefined> {
  const container = getElement('scene', HTMLElement);
  try {
    const { SceneStage } = await import('./scene/stage');
    // Set first because the scene measures the resulting layout.
    document.body.classList.add('has-scene');
    return new SceneStage(container, getElement('viewport', HTMLElement));
  } catch (error) {
    reportError(error);
    document.body.classList.remove('has-scene');
    container.replaceChildren();
    return undefined;
  }
}

const controller = new GameController(loadSession() ?? createSession());
controller.subscribe(saveSession);
new App(controller, await createStage());
document.body.classList.remove('is-loading');
controller.start();
