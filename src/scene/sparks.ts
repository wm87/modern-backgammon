import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
  Vector3,
} from 'three';

const CAPACITY = 360;
const GRAVITY = 9;

interface Spark {
  readonly position: Vector3;
  readonly velocity: Vector3;
  readonly color: Color;
  age: number;
  lifetime: number;
}

/** Fixed pool of glowing particles. */
export class Sparks {
  readonly object: Points;
  readonly #positions = new BufferAttribute(new Float32Array(CAPACITY * 3), 3);
  readonly #colors = new BufferAttribute(new Float32Array(CAPACITY * 3), 3);
  readonly #sparks: Spark[] = Array.from({ length: CAPACITY }, () => ({
    position: new Vector3(),
    velocity: new Vector3(),
    color: new Color(),
    age: 1,
    lifetime: 1,
  }));
  #next = 0;

  constructor() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.#positions);
    geometry.setAttribute('color', this.#colors);
    const material = new PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.object = new Points(geometry, material);
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  burst(origin: Vector3, amount: number, force: number, color: number): void {
    for (let index = 0; index < amount; index++) {
      const spark = this.#sparks[this.#next];
      this.#next = (this.#next + 1) % CAPACITY;
      if (!spark) continue;
      const angle = Math.random() * Math.PI * 2;
      const speed = force * (0.3 + Math.random() * 0.7);
      spark.position.copy(origin);
      spark.velocity.set(
        Math.cos(angle) * speed * 0.6,
        speed * (0.6 + Math.random() * 0.7),
        Math.sin(angle) * speed * 0.6,
      );
      spark.color.set(color).multiplyScalar(1.5 + Math.random() * 2.5);
      spark.age = 0;
      spark.lifetime = 0.6 + Math.random() * 0.9;
    }
    this.object.visible = true;
  }

  advance(delta: number): void {
    if (!this.object.visible) return;
    let isAlive = false;
    this.#sparks.forEach((spark, index) => {
      spark.age += delta;
      const strength = Math.max(0, 1 - spark.age / spark.lifetime);
      if (strength > 0) {
        isAlive = true;
        spark.velocity.y -= GRAVITY * delta;
        spark.position.addScaledVector(spark.velocity, delta);
      }
      const { x, y, z } = spark.position;
      const { r, g, b } = spark.color;
      this.#positions.setXYZ(index, x, y, z);
      this.#colors.setXYZ(index, r * strength, g * strength, b * strength);
    });
    this.#positions.needsUpdate = true;
    this.#colors.needsUpdate = true;
    this.object.visible = isAlive;
  }
}
