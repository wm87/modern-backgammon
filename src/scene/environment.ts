import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { createWaterNormals } from './textures';

/** Shared by sky and fog so that the water fades seamlessly into the sky. */
const HORIZON = new Color(0.012, 0.034, 0.05);
/** Objects on this layer are left out of the reflections in the water. */
const UNREFLECTED_LAYER = 1;
const WATER_LEVEL = -2.4;
const MOON_DIRECTION = new Vector3(0.64, 0.075, -0.77).normalize();

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Integer frequencies keep the aurora seamless around the horizon.
const SKY_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform vec3 horizon;
  varying vec3 vDirection;
  void main() {
    vec3 direction = normalize(vDirection);
    float height = max(direction.y, 0.0);
    float angle = atan(direction.x, -direction.z);
    vec3 color = mix(horizon, vec3(0.002, 0.005, 0.014), sqrt(height));
    // The lowest curtain is seen directly, the higher ones reflect in the water.
    for (int i = 0; i < 4; i++) {
      float layer = float(i);
      float base = 0.05 + 0.2 * layer
        + (0.025 + 0.02 * layer) * sin(angle * 3.0 + layer * 2.1 + time * 0.06)
        + 0.015 * sin(angle * 7.0 - time * 0.09 + layer);
      float above = height - base;
      float curtain = smoothstep(0.0, 0.02, above) * exp(-max(above, 0.0) * 8.0);
      float rays = 0.6 + 0.4 * sin(angle * 34.0 + 3.0 * sin(angle * 11.0 + time * 0.12) + layer * 5.0);
      vec3 tint = mix(vec3(0.05, 0.75, 0.55), vec3(0.42, 0.18, 0.85), clamp(above * 4.0, 0.0, 1.0));
      color += tint * curtain * rays * (0.6 - 0.1 * layer);
    }
    gl_FragColor = vec4(color, 1.0);
  }
`;

/** Light panels that are only visible as reflections on polished surfaces. */
function createReflections(renderer: WebGLRenderer): Texture {
  const studio = new Scene();
  studio.background = new Color(0x070d13);
  const addPanel = (
    color: number,
    intensity: number,
    [width, height]: [number, number],
    [x, y, z]: [number, number, number],
  ): void => {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    material.color.set(color).multiplyScalar(intensity);
    const panel = new Mesh(new PlaneGeometry(width, height), material);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  };
  // Kept low, otherwise the polished board mirrors it straight into the camera.
  addPanel(0xfff1dc, 5, [12, 1.2], [0, 2.4, -10]);
  addPanel(0x8fd6ff, 6, [2, 9], [-10, 4, 0]);
  addPanel(0xff9a55, 5, [2, 8], [10, 3, 2]);
  addPanel(0xffffff, 2.5, [7, 3], [0, 7, 9]);

  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.03);
  generator.dispose();
  return texture;
}

function createStars(): Points {
  const positions = Array.from({ length: 1400 }, () => {
    const height = Math.random();
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(1 - height * height);
    return [Math.cos(angle) * radius * 230, height * 230, Math.sin(angle) * radius * 230];
  }).flat();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    color: 0xcfe6ff,
    size: 1.6,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.8,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const stars = new Points(geometry, material);
  stars.layers.set(UNREFLECTED_LAYER);
  return stars;
}

function addLights(scene: Scene): void {
  const key = new DirectionalLight(0xffe2bd, 2.6);
  key.position.set(-6, 14, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 2, far: 30 });

  const rim = new DirectionalLight(0x74c8ff, 1.5);
  rim.position.set(5, 5, -12);
  scene.add(key, rim, new HemisphereLight(0x9cc8e0, 0x0a0f14, 0.55));
}

/** Adds sky, water and light. The returned function advances them in time. */
export function createEnvironment(
  scene: Scene,
  renderer: WebGLRenderer,
  camera: PerspectiveCamera,
): (seconds: number) => void {
  camera.layers.enable(UNREFLECTED_LAYER);
  scene.fog = new FogExp2(HORIZON, 0.008);
  scene.environment = createReflections(renderer);
  addLights(scene);

  const skyTime = { value: 0 };
  const sky = new Mesh(
    new SphereGeometry(240, 48, 32),
    new ShaderMaterial({
      uniforms: { time: skyTime, horizon: { value: HORIZON } },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
    }),
  );

  const moonMaterial = new MeshBasicMaterial({ fog: false });
  moonMaterial.color.set(0xffefd2).multiplyScalar(3);
  const moon = new Mesh(new SphereGeometry(7, 32, 24), moonMaterial);
  moon.position.copy(MOON_DIRECTION).multiplyScalar(210);

  const water = new Water(new CircleGeometry(239, 96), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: createWaterNormals(),
    sunDirection: MOON_DIRECTION,
    sunColor: 0x2e2820,
    waterColor: 0x02161d,
    distortionScale: 1.6,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_LEVEL;

  scene.add(sky, createStars(), moon, water);

  const waterTime = water.material.uniforms.time;
  return (seconds) => {
    skyTime.value = seconds;
    if (waterTime) waterTime.value = seconds * 0.35;
  };
}
