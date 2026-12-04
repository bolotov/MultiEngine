import { NDArray } from "../../deps.ts";
import { VoxelID } from "../types.ts";

/**
 * BiomeGenerators: Core algebra for procedural terrain.
 * Ported and modernized from the Voxel Voodoo simulator.
 */
export class BiomeGenerators {
  /**
   * Generates a "Plains" macro-tile with rolling sine-based terrain.
   */
  public static generatePlains(shape: number[], ox: number, oy: number, wasmModule?: any): typeof NDArray {
    const [sz, sy, sx] = shape;
    const vol = wasmModule ? wasmModule.zeros(shape) : NDArray.zeros(shape);

    const groundID = 2;

    for (let y = 0; y < sy; y++) {
      for (let x = 0; x < sx; x++) {
        // World-space coordinates for smooth continuity
        const wx = ox + x;
        const wy = oy + y;

        // Rolling sine-based height mapping sampled in world space
        const noise = Math.sin(wx / 8) * Math.cos(wy / 8);
        const height = Math.floor(noise * (sz / 3) + (sz / 2));
        const finalH = Math.max(1, Math.min(sz - 1, height));

        for (let z = 0; z < finalH; z++) {
          vol.set(groundID, z, y, x);
        }
      }
    }
    return vol;
  }

  /**
   * Generates "Islands" macro-tile using noise-masked clusters.
   */
  public static generateIslands(shape: number[], ox: number, oy: number, wasmModule?: any): typeof NDArray {
    const [sz, sy, sx] = shape;
    const vol = wasmModule ? wasmModule.zeros(shape) : NDArray.zeros(shape);
    const stoneID = 1;

    for (let z = 0; z < sz; z++) {
      for (let y = 0; y < sy; y++) {
        for (let x = 0; x < sx; x++) {
          const wx = ox + x;
          const wy = oy + y;

          // Combined noise logic for 3D clusters in world space
          const noise = Math.sin(wx / 3) * Math.cos(wy / 3) * Math.sin(z / 2);
          if (noise > 0.3) {
            vol.set(stoneID, z, y, x);
          }
        }
      }
    }
    return vol;
  }
}
