import {
  ACESFilmicToneMapping,
  HalfFloatType,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { easeInOut, type Animator, type Cancel } from './animator';
import { fitDistance, TARGET as FOCUS } from './framing';

const TARGET = new Vector3(...FOCUS);
const SLOW_FRAME = 1 / 32;
const FRAMES_PER_CHECK = 45;

/** Camera, renderer and post-processing. */
export class View {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(35, 1, 0.5, 600);
  readonly renderer = new WebGLRenderer({ powerPreference: 'high-performance' });
  readonly controls: OrbitControls;
  readonly #container: HTMLElement;
  readonly #area: HTMLElement;
  readonly #animator: Animator;
  readonly #composer: EffectComposer;
  readonly #bloom = new UnrealBloomPass(new Vector2(1, 1), 0.28, 0.45, 1.25);
  #layout = '';
  /** Share of the canvas height that is not covered by controls. */
  #freeShare = 1;
  /** Distance at which the board fills the free area at the current angle. */
  #fit = 0;
  #pixelRatio = Math.min(devicePixelRatio, 1.5);
  #cancelFlight: Cancel = () => undefined;
  #frames = -FRAMES_PER_CHECK;
  #elapsed = 0;

  /** The canvas fills `container`, the board is fitted into `area`. */
  constructor(container: HTMLElement, area: HTMLElement, animator: Animator) {
    this.#container = container;
    this.#area = area;
    this.#animator = animator;
    const { renderer } = this;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    container.append(renderer.domElement);

    this.controls = new OrbitControls(this.camera, renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = 1.42;
    this.controls.autoRotateSpeed = 1.4;
    this.controls.target.copy(TARGET);

    this.#composer = new EffectComposer(
      renderer,
      new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }),
    );
    this.#composer.addPass(new RenderPass(this.scene, this.camera));
    this.#composer.addPass(this.#bloom);
    this.#composer.addPass(new OutputPass());

    const observer = new ResizeObserver(() => {
      this.#resize();
    });
    observer.observe(container);
    observer.observe(area);
    renderer.domElement.addEventListener('pointerdown', () => {
      this.controls.autoRotate = false;
      this.#skipFlight();
    });
    this.#resize();
    this.#goHome();
  }

  /** Flies from the horizon to the playing position. */
  playIntro(): void {
    this.#flyFrom(this.#home().distance * 1.35, 0.16, -0.9, 3);
  }

  returnHome(): void {
    this.controls.autoRotate = false;
    const offset = this.camera.position.clone().sub(TARGET);
    const length = offset.length();
    const azimuth = Math.atan2(offset.x, offset.z);
    this.#flyFrom(length, Math.asin(offset.y / length), azimuth, 1.4);
  }

  render(delta: number): void {
    this.controls.update(delta);
    if (this.controls.enabled) this.#adaptDistance();
    this.renderer.shadowMap.needsUpdate = true;
    this.#composer.render(delta);
    this.#checkSpeed(delta);
  }

  #home(): { distance: number; elevation: number } {
    const elevation = this.camera.aspect < 1 ? 1.25 : 0.98;
    return { distance: this.#fitAt(0, elevation), elevation };
  }

  #goHome(): void {
    const { distance, elevation } = this.#home();
    this.#setCamera(distance, elevation, 0);
  }

  #fitAt(azimuth: number, elevation: number): number {
    const { aspect, fov } = this.camera;
    const slope = Math.tan(MathUtils.degToRad(fov / 2));
    return fitDistance(azimuth, elevation, slope * aspect, slope * this.#freeShare);
  }

  /** Keeps the board clear of the controls at every angle, relative to the zoom. */
  #adaptDistance(): void {
    const offset = this.camera.position.clone().sub(TARGET);
    const azimuth = Math.atan2(offset.x, offset.z);
    const fit = this.#fitAt(azimuth, Math.asin(offset.y / offset.length()));
    this.camera.position.copy(TARGET).addScaledVector(offset, fit / this.#fit);
    this.#fit = fit;
    this.controls.minDistance = fit * 0.4;
    this.controls.maxDistance = fit * 1.5;
  }

  #setCamera(distance: number, elevation: number, azimuth: number): void {
    this.#fit = this.#fitAt(azimuth, elevation);
    const ground = Math.cos(elevation) * distance;
    this.camera.position
      .set(Math.sin(azimuth) * ground, Math.sin(elevation) * distance, Math.cos(azimuth) * ground)
      .add(TARGET);
    this.camera.lookAt(TARGET);
  }

  /** Flies to the playing position; the controls are disabled until it ends. */
  #flyFrom(distance: number, elevation: number, azimuth: number, duration: number): void {
    this.#cancelFlight();
    this.controls.enabled = false;
    // The zoom limits must not bend the flight path.
    this.controls.minDistance = 0;
    this.controls.maxDistance = Infinity;
    this.#cancelFlight = this.#animator.run(duration, (progress) => {
      const t = easeInOut(progress);
      // Read in every frame because the window can be resized during the flight.
      const home = this.#home();
      this.#setCamera(
        MathUtils.lerp(distance, home.distance, t),
        MathUtils.lerp(elevation, home.elevation, t),
        azimuth * (1 - t),
      );
      if (progress === 1) this.controls.enabled = true;
    });
  }

  /** Jumps to the end of a flight, so that the camera never stops halfway. */
  #skipFlight(): void {
    if (this.controls.enabled) return;
    this.#cancelFlight();
    this.controls.enabled = true;
    this.#goHome();
  }

  #resize(): void {
    const width = Math.max(1, this.#container.clientWidth);
    const height = Math.max(1, this.#container.clientHeight);
    const area = this.#area.getBoundingClientRect();
    const layout = [width, height, area.top, area.height].join();
    if (layout === this.#layout) return;
    this.#layout = layout;

    // Centres the board in the free area between the controls.
    this.#freeShare = MathUtils.clamp(area.height / height, 0.35, 1);
    const shift = (height - area.height) / 2 - area.top;
    this.camera.setViewOffset(width, height, 0, shift, width, height);
    this.renderer.setPixelRatio(this.#pixelRatio);
    this.renderer.setSize(width, height);
    this.#composer.setPixelRatio(this.#pixelRatio);
    this.#composer.setSize(width, height);
  }

  /** Lowers the resolution and finally drops the bloom on slow devices. */
  #checkSpeed(delta: number): void {
    this.#frames += 1;
    if (this.#frames <= 0) return;
    this.#elapsed += delta;
    if (this.#frames < FRAMES_PER_CHECK) return;

    const isSlow = this.#elapsed / this.#frames > SLOW_FRAME;
    this.#frames = 0;
    this.#elapsed = 0;
    if (!isSlow) return;
    if (this.#pixelRatio > 0.75) {
      this.#pixelRatio = this.#pixelRatio > 1 ? 1 : 0.75;
      this.renderer.setPixelRatio(this.#pixelRatio);
      this.#composer.setPixelRatio(this.#pixelRatio);
    } else {
      this.#bloom.enabled = false;
    }
  }
}
