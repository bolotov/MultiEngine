/**
 * DeltaTracker: Tracks voxel-level changes to optimize renderer updates.
 * Uses a chunked bitset to identify modified spatial regions.
 */
export class DeltaTracker {
  private chunks: Uint32Array;
  private readonly chunkSize = 8;
  private readonly numX: number;
  private readonly numY: number;
  private readonly numZ: number;

  constructor(width: number, depth: number, height: number) {
    this.numX = Math.ceil(width / this.chunkSize);
    this.numY = Math.ceil(depth / this.chunkSize);
    this.numZ = Math.ceil(height / this.chunkSize);
    this.chunks = new Uint32Array(this.numX * this.numY * this.numZ);
  }

  public markDirty(x: number, y: number, z: number): void {
    const cx = Math.floor(x / this.chunkSize);
    const cy = Math.floor(y / this.chunkSize);
    const cz = Math.floor(z / this.chunkSize);

    if (cx >= 0 && cx < this.numX && cy >= 0 && cy < this.numY && cz >= 0 && cz < this.numZ) {
      const idx = cz * (this.numX * this.numY) + cy * this.numX + cx;
      this.chunks[idx] = 1;
    }
  }

  public isDirty(x: number, y: number, z: number): boolean {
    const cx = Math.floor(x / this.chunkSize);
    const cy = Math.floor(y / this.chunkSize);
    const cz = Math.floor(z / this.chunkSize);
    const idx = cz * (this.numX * this.numY) + cy * this.numX + cx;
    return this.chunks[idx] === 1;
  }

  public getDirtyRegions(): { x: number, y: number, z: number }[] {
    const regions = [];
    for (let i = 0; i < this.chunks.length; i++) {
      if (this.chunks[i] === 1) {
        const cz = Math.floor(i / (this.numX * this.numY));
        const rem = i % (this.numX * this.numY);
        const cy = Math.floor(rem / this.numX);
        const cx = rem % this.numX;
        regions.push({ x: cx * this.chunkSize, y: cy * this.chunkSize, z: cz * this.chunkSize });
      }
    }
    return regions;
  }

  public clear(): void {
    this.chunks.fill(0);
  }
}
