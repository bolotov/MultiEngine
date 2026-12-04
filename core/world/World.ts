import { NDArray } from "../../deps.ts";
import { VoxelID, Entity } from "../types.ts";
import { ParticleSystem } from "../math/ParticleSystem.ts";

import { DeltaTracker } from "./DeltaTracker.ts";

/**
 * The World class is the canonical source of truth for the engine.
 */
export class World {
  public readonly voxelVolume: typeof NDArray;
  public readonly occupancyMask: typeof NDArray; // 2D [depth, width] storing 32-bit bitfields
  public readonly deltaTracker: DeltaTracker;
  public readonly entities: Map<string, Entity> = new Map();
  public readonly particles = new ParticleSystem();
  private _isDirty = true;

  public readonly heightLayers: number;
  public readonly width: number;
  public readonly depth: number;

  constructor(width: number, depth: number, layers: number) {
    this.width = width;
    this.depth = depth;
    this.heightLayers = layers;
    this.voxelVolume = NDArray.zeros([layers, depth, width]);
    this.occupancyMask = NDArray.zeros([depth, width], "u32");
    this.deltaTracker = new DeltaTracker(width, depth, layers);
  }

  public get isDirty(): boolean {
    return this._isDirty || this.particles.getActiveParticles().length > 0;
  }

  public markDirty(): void { this._isDirty = true; }
  public clearDirty(): void { this._isDirty = false; }

  public setVoxel(x: number, y: number, z: number, id: VoxelID): void {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    if (this.isWithinBounds(ix, iy, iz)) {
      this.voxelVolume.set(id, iz, iy, ix);
      this.updateOccupancy(ix, iy, iz, id !== 0);
      this.deltaTracker.markDirty(ix, iy, iz);
      this.markDirty();
    }
  }

  private updateOccupancy(x: number, y: number, z: number, isSolid: boolean): void {
    const current = this.occupancyMask.get(y, x);
    if (isSolid) {
      this.occupancyMask.set(current | (1 << z), y, x);
    } else {
      // Check if any other voxel in this column at this layer is solid?
      // No, layers are discrete. So just clear the bit.
      this.occupancyMask.set(current & ~(1 << z), y, x);
    }
  }

  /**
   * Refreshes the entire occupancy mask.
   */
  public refreshOccupancy(): void {
    this.occupancyMask.fill(0);
    for (let z = 0; z < this.heightLayers; z++) {
      for (let y = 0; y < this.depth; y++) {
        for (let x = 0; x < this.width; x++) {
          if (this.voxelVolume.get(z, y, x) !== 0) {
            const m = this.occupancyMask.get(y, x);
            this.occupancyMask.set(m | (1 << z), y, x);
          }
        }
      }
    }
  }

  public getVoxel(x: number, y: number, z: number): VoxelID {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    if (!this.isWithinBounds(ix, iy, iz)) return 0;
    return this.voxelVolume.get(iz, iy, ix);
  }

  public isWithinBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.depth && z >= 0 && z < this.heightLayers;
  }

  public addEntity(entity: Entity): void { this.entities.set(entity.id, entity); this.markDirty(); }
  public removeEntity(id: string): void { this.entities.delete(id); this.markDirty(); }

  public update(dt: number): void {
    for (const entity of this.entities.values()) entity.update(dt);
    this.particles.update(dt);
  }
}
