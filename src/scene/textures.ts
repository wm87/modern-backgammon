import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

function draw(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas is not available');
  paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Tileable normal map made of overlapping waves. */
export function createWaterNormals(): DataTexture {
  const size = 256;
  const waves = Array.from({ length: 24 }, (_, index) => {
    const frequency = 2 + index * 0.9;
    return {
      x: Math.round(Math.cos(index * 2.4) * frequency),
      y: Math.round(Math.sin(index * 2.4) * frequency),
      amplitude: 0.12 / (2 + index * 0.9),
      phase: index * 1.7,
    };
  });

  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      let slopeX = 0;
      let slopeY = 0;
      for (const { x, y, amplitude, phase } of waves) {
        const angle = ((x * column + y * row) / size) * Math.PI * 2 + phase;
        const slope = Math.cos(angle) * amplitude;
        slopeX -= slope * x;
        slopeY -= slope * y;
      }
      const length = Math.hypot(slopeX, slopeY, 1);
      const normal = [slopeX / length, slopeY / length, 1 / length, 1];
      data.set(
        normal.map((value) => Math.round(value * 127.5 + 127.5)),
        (row * size + column) * 4,
      );
    }
  }

  const texture = new DataTexture(data, size, size);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Dark stone with fine mineral veins. */
export function createStoneTexture(): CanvasTexture {
  return draw(2048, 1536, (context) => {
    const { width, height } = context.canvas;
    context.fillStyle = '#18222b';
    context.fillRect(0, 0, width, height);

    for (let index = 0; index < 90; index++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const radius = 80 + Math.random() * 260;
      const cloud = context.createRadialGradient(x, y, 0, x, y, radius);
      cloud.addColorStop(0, index % 2 ? 'rgb(48 70 84 / 20%)' : 'rgb(4 7 10 / 28%)');
      cloud.addColorStop(1, 'rgb(0 0 0 / 0%)');
      context.fillStyle = cloud;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    for (let index = 0; index < 34; index++) {
      let x = Math.random() * width;
      let y = Math.random() * height;
      let angle = Math.random() * Math.PI * 2;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 60; step++) {
        angle += (Math.random() - 0.5) * 0.7;
        x += Math.cos(angle) * 16;
        y += Math.sin(angle) * 16;
        context.lineTo(x, y);
      }
      context.lineWidth = 0.6 + Math.random() * 1.8;
      context.strokeStyle = index % 3 ? 'rgb(122 160 178 / 22%)' : 'rgb(226 176 98 / 38%)';
      context.stroke();
    }
  });
}

export function createLabelTexture(text: string): CanvasTexture {
  return draw(96, 96, (context) => {
    context.fillStyle = '#fff';
    context.font = '600 58px Georgia, serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 48, 52);
  });
}
