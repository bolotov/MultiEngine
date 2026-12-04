import { Vector3 } from "../math/Vector3.ts";
import { VoxelID } from "../types.ts";

/**
 * Common functional interface for all sparse voxel storage strategies.
 */
export interface IVoxelTree {
  /**
   * Retrieves the voxel ID at the given integer coordinates.
   */
  get(x: number, y: number, z: number): VoxelID;

  /**
   * Sets the voxel ID at the given integer coordinates.
   */
  set(x: number, y: number, z: number, id: VoxelID): void;

  /**
   * Returns the side length of the cubic world (must be a power of 2).
   */
  readonly size: number;

  /**
   * Clears the entire tree.
   */
  clear(): void;
}
