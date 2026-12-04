import { World } from "./World.ts";

export enum FaceDirection {
  NONE = 0,
  PX = 1 << 0, NX = 1 << 1,
  PY = 1 << 2, NY = 1 << 3,
  PZ = 1 << 4, NZ = 1 << 5,
  ALL = (1 << 6) - 1
}

/**
 * SpatialQuery: Analytical utility for analyzing voxel neighborhoods.
 */
export class SpatialQuery {
  public static isFullyObscured(world: World, x: number, y: number, z: number): boolean {
    return (
      world.getVoxel(x + 1, y, z) !== 0 && world.getVoxel(x - 1, y, z) !== 0 &&
      world.getVoxel(x, y + 1, z) !== 0 && world.getVoxel(x, y - 1, z) !== 0 &&
      world.getVoxel(x, y, z + 1) !== 0 && world.getVoxel(x, y, z - 1) !== 0
    );
  }

  public static getExposedFaces(world: World, x: number, y: number, z: number): number {
    let mask = FaceDirection.NONE;
    if (world.getVoxel(x + 1, y, z) === 0) mask |= FaceDirection.PX;
    if (world.getVoxel(x - 1, y, z) === 0) mask |= FaceDirection.NX;
    if (world.getVoxel(x, y + 1, z) === 0) mask |= FaceDirection.PY;
    if (world.getVoxel(x, y - 1, z) === 0) mask |= FaceDirection.NY;
    if (world.getVoxel(x, y, z + 1) === 0) mask |= FaceDirection.PZ;
    if (world.getVoxel(x, y, z - 1) === 0) mask |= FaceDirection.NZ;
    return mask;
  }
}
