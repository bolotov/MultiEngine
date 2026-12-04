/**
 * Procedural texture generation for voxels.
 * Ported and modernized from engine/procedural-textures.js
 */
export class ProceduralTextures {
  private static cache: Map<string, ImageData> = new Map();

  public static get(kind: string, width = 64, height = 64, color = [150, 70, 55]): ImageData {
    const key = `${kind}_${width}_${height}_${color.join(",")}`;
    if (this.cache.has(key)) return this.cache.get(key)!;

    const data = new Uint8ClampedArray(width * height * 4);
    const img = new ImageData(data, width, height);

    if (kind === "brick") this.generateBrick(img, color);
    else if (kind === "stone") this.generateStone(img, color);
    else this.generateNoise(img, color);

    this.cache.set(key, img);
    return img;
  }

  private static generateBrick(img: ImageData, base: number[]): void {
    const { width, height, data } = img;
    const brickH = 16;
    const brickW = 21;
    const mortar = 2;

    for (let y = 0; y < height; y++) {
      const row = Math.floor(y / brickH);
      const rowOffset = (row % 2) * (brickW / 2);
      for (let x = 0; x < width; x++) {
        const localY = y % brickH;
        const shiftedX = (x + rowOffset) % width;
        const localX = shiftedX % brickW;
        const i = (y * width + x) * 4;

        if (localY < mortar || localX < mortar) {
          data[i] = 90; data[i+1] = 88; data[i+2] = 84; data[i+3] = 255;
        } else {
          const v = 0.85 + Math.random() * 0.15;
          data[i] = base[0] * v; data[i+1] = base[1] * v; data[i+2] = base[2] * v; data[i+3] = 255;
        }
      }
    }
  }

  private static generateStone(img: ImageData, base: number[]): void {
    const { width, height, data } = img;
    for (let i = 0; i < data.length; i += 4) {
      const v = 0.7 + Math.random() * 0.3;
      data[i] = base[0] * v; data[i+1] = base[1] * v; data[i+2] = base[2] * v; data[i+3] = 255;
    }
  }

  private static generateNoise(img: ImageData, base: number[]): void {
    const { data } = img;
    for (let i = 0; i < data.length; i += 4) {
      const v = 0.9 + Math.random() * 0.1;
      data[i] = base[0] * v; data[i+1] = base[1] * v; data[i+2] = base[2] * v; data[i+3] = 255;
    }
  }
}
