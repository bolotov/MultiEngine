import { World } from "../world/World.ts";
import { Registry } from "../world/Registry.ts";
import { SmoothingKernels } from "../../render/smoothing/SmoothingKernels.ts";

/**
 * SmoothingTool: High-level utility for voxel topology refinement.
 *
 * This tool extracts topographical heightmaps from the voxel world
 * and applies pluggable kernels to eliminate the "Voxel Staircase."
 */
export class SmoothingTool {
  /**
   * Generates a smoothed heightmap from the world's current voxel state.
   *
   * @param world The world to sample.
   * @param registry Registry to check material properties.
   * @param kernel The smoothing kernel to apply ("3x3", "5x5").
   * @returns A Float32Array containing smoothed heights.
   */
  public static getSmoothedHeights(
    world: World,
    registry: Registry,
    kernel: "3x3" | "5x5" = "5x5"
  ): Float32Array {
    const rawHeights = new Float32Array(world.width * world.depth);
    for (let y = 0; y < world.depth; y++) {
      for (let x = 0; x < world.width; x++) {
        let maxZ = -1;
        for (let z = world.heightLayers - 1; z >= 0; z--) {
          const id = world.getVoxel(x, y, z);
          if (id !== 0 && registry.getMaterial(id).isSmooth) {
            maxZ = z;
            break;
          }
        }
        rawHeights[y * world.width + x] = maxZ + 1;
      }
    }

    if (kernel === "3x3") {
      return SmoothingKernels.gaussian3x3(rawHeights, world.width, world.depth);
    }
    return SmoothingKernels.gaussian5x5(rawHeights, world.width, world.depth);
  }

  /**
   * Samples the height at a fractional coordinate using bilinear interpolation.
   *
   * @param x Fractional world X.
   * @param y Fractional world Y.
   * @param heights The smoothed heightmap.
   * @param width The width of the world.
   * @returns Interpolated height.
   */
  public static sampleHeight(
    x: number,
    y: number,
    heights: Float32Array,
    width: number
  ): number {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.min(width - 1, x0 + 1);
    const y1 = Math.min(heights.length / width - 1, y0 + 1);
    const tx = x - x0;
    const ty = y - y0;

    const h00 = heights[y0 * width + x0] || 0;
    const h10 = heights[y0 * width + x1] || 0;
    const h01 = heights[y1 * width + x0] || 0;
    const h11 = heights[y1 * width + x1] || 0;

    return (
      (h00 * (1 - tx) + h10 * tx) * (1 - ty) +
      (h01 * (1 - tx) + h11 * tx) * ty
    );
  }
}
