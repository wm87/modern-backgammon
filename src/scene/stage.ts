import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { BoardViewState, Location } from '../ui/board-view';
import type { DieFace } from '../ui/dice-view';
import type { Stage } from '../ui/stage';
import { Animator } from './animator';
import { createBoardModel } from './board-model';
import { Checkers } from './checkers';
import { Dice } from './dice';
import { createEnvironment } from './environment';
import { Highlights } from './highlights';
import { locationAt } from './layout';
import { Sparks } from './sparks';
import { View } from './view';

const MAX_DELTA = 0.1;
/** Pointer movement in pixels from which a click counts as a camera drag. */
const DRAG_DISTANCE = 6;
const PICK_PLANE = new Plane(new Vector3(0, 1, 0), -0.25);

/** The game as a 3D scene. */
export class SceneStage implements Stage {
  readonly #isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly #animator = new Animator(this.#isCalm);
  readonly #view: View;
  readonly #sparks = new Sparks();
  readonly #checkers = new Checkers(this.#animator, this.#sparks);
  readonly #dice = new Dice(this.#animator);
  readonly #highlights: Highlights;
  readonly #advanceEnvironment: (seconds: number) => void;
  #listener: (location: Location) => void = () => undefined;
  #seconds = 0;
  #lastTime: number | null = null;

  constructor(container: HTMLElement, area: HTMLElement) {
    this.#view = new View(container, area, this.#animator);
    const { scene, renderer, camera } = this.#view;
    const model = createBoardModel();
    this.#highlights = new Highlights(model);
    this.#advanceEnvironment = createEnvironment(scene, renderer, camera);
    scene.add(
      model.group,
      this.#checkers.group,
      this.#dice.group,
      this.#highlights.group,
      this.#sparks.object,
    );
    this.#bindPointer(renderer.domElement);
    renderer.setAnimationLoop((time) => {
      this.#frame(time);
    });
    this.#view.playIntro();
  }

  onChoose(listener: (location: Location) => void): void {
    this.#listener = listener;
  }

  render(state: BoardViewState): void {
    this.#checkers.update(state);
    this.#highlights.update(state);
  }

  showDice(faces: readonly DieFace[], roll: boolean): void {
    this.#dice.show(faces, roll);
  }

  focus(location: Location | null): void {
    this.#highlights.hover(location);
  }

  returnHome(): void {
    this.#view.returnHome();
  }

  celebrate(): void {
    if (this.#isCalm) return;
    this.#view.controls.autoRotate = true;
    for (let index = 0; index < 14; index++) {
      const origin = new Vector3((Math.random() - 0.5) * 13, 0.6, (Math.random() - 0.5) * 9);
      const color = index % 2 ? 0xffb14a : 0x63ffd0;
      this.#animator.run(
        0.01,
        (progress) => {
          if (progress === 1) this.#sparks.burst(origin, 60, 9, color);
        },
        index * 0.22,
      );
    }
  }

  #frame(time: number): void {
    const delta = Math.min((time - (this.#lastTime ?? time)) / 1000, MAX_DELTA);
    this.#lastTime = time;
    this.#seconds += delta;
    this.#animator.advance(delta);
    this.#sparks.advance(delta);
    this.#highlights.advance(this.#isCalm ? 0 : this.#seconds, delta);
    this.#advanceEnvironment(this.#isCalm ? 0 : this.#seconds);
    this.#view.render(delta);
  }

  #bindPointer(canvas: HTMLCanvasElement): void {
    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const hit = new Vector3();
    const press = new Vector2();
    let pressed: Location | null = null;

    const pick = (event: PointerEvent): Location | null => {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      pointer.set(
        ((event.clientX - left) / width) * 2 - 1,
        1 - ((event.clientY - top) / height) * 2,
      );
      raycaster.setFromCamera(pointer, this.#view.camera);
      return raycaster.ray.intersectPlane(PICK_PLANE, hit) ? locationAt(hit.x, hit.z) : null;
    };

    // Captured to pick before the press ends a camera flight and moves the view.
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        press.set(event.clientX, event.clientY);
        pressed = pick(event);
      },
      { capture: true },
    );
    canvas.addEventListener('pointerup', (event) => {
      const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (event.button === 0 && distance < DRAG_DISTANCE && pressed !== null) {
        this.#listener(pressed);
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      canvas.style.cursor = this.#highlights.hover(pick(event)) ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerleave', () => {
      this.#highlights.hover(null);
    });
  }
}
