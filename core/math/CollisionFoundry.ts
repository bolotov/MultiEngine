import { Vector3 } from "./Vector3.ts";
import { World } from "../world/World.ts";
import { UnifiedRayHit } from "../../render/RayHit.ts";
import { Intersections } from "./Intersections.ts";

/**
 * CollisionFoundry: Authoritative source for all intersection math.
 */
export class CollisionFoundry {
  /**
   * Casts a ray into the world and returns the nearest hit.
   *
   * @param origin Ray origin in world space.
   * @param direction Normalized ray direction.
   * @param world The voxel world.
   * @param maxDistance Maximum ray distance.
   * @returns The nearest UnifiedRayHit or null.
   */
  public static castRay(
    origin: Vector3,
    direction: Vector3,
    world: World,
    maxDistance: number = 500
  ): UnifiedRayHit | null {
    if (direction.lengthSq() < 0.01) return null; // Safety break for zero-dir rays

    let nearestHit: UnifiedRayHit | null = null;
    let minDist = maxDistance;

    // 1. Entity Intersection (Broad-Phase)
    for (const entity of world.entities.values()) {
      if (entity.id === "player") continue;

      // Radial check (Sphere intersection)
      const t = Intersections.raySphere(origin, direction, entity.position, entity.radius);
      if (t > 0 && t < minDist) {
        minDist = t;
        nearestHit = {
          t,
          worldPos: origin.clone().add(direction.clone().multiplyScalar(t)),
          normal: new Vector3(0, 0, 1), // Default normal for sphere hits
          source: "entity",
          entityId: entity.id
        };
      }
    }

    // 2. Voxel Intersection (DDA)
    // We pass the current minDist to DDA to skip distant voxels
    const voxelHit = this.rayVoxelDDA(origin, direction, world, minDist);
    if (voxelHit && voxelHit.t < minDist) {
      nearestHit = voxelHit;
    }

    return nearestHit;
  }

  /**
   * Single-pass DDA traversal for precise voxel intersection.
   */
  private static rayVoxelDDA(
    origin: Vector3,
    direction: Vector3,
    world: World,
    maxDistance: number
  ): UnifiedRayHit | null {
    let mapX = Math.floor(origin.x);
    let mapY = Math.floor(origin.y);
    let mapZ = Math.floor(origin.z);

    const deltaDistX = Math.abs(1 / (direction.x || 1e-10));
    const deltaDistY = Math.abs(1 / (direction.y || 1e-10));
    const deltaDistZ = Math.abs(1 / (direction.z || 1e-10));

    let stepX: number, stepY: number, stepZ: number;
    let sideDistX: number, sideDistY: number, sideDistZ: number;

    if (direction.x < 0) {
      stepX = -1;
      sideDistX = (origin.x - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - origin.x) * deltaDistX;
    }

    if (direction.y < 0) {
      stepY = -1;
      sideDistY = (origin.y - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - origin.y) * deltaDistY;
    }

    if (direction.z < 0) {
      stepZ = -1;
      sideDistZ = (origin.z - mapZ) * deltaDistZ;
    } else {
      stepZ = 1;
      sideDistZ = (mapZ + 1.0 - origin.z) * deltaDistZ;
    }

    let t = 0;
    let side = 0; // 0:x, 1:y, 2:z
    let iterations = 0;
    const MAX_ITERATIONS = 1000;

    while (t < maxDistance && iterations < MAX_ITERATIONS) {
      iterations++;
      if (world.isWithinBounds(mapX, mapY, mapZ)) {
        const voxelId = world.getVoxel(mapX, mapY, mapZ);
        if (voxelId !== 0) {
          const normal = new Vector3(0, 0, 0);
          if (side === 0) normal.x = -stepX;
          else if (side === 1) normal.y = -stepY;
          else normal.z = -stepZ;

          const worldPos = origin.clone().add(direction.clone().multiplyScalar(t));

          return {
            t,
            exitDistance: Math.min(sideDistX, sideDistY, sideDistZ),
            worldPos,
            normal,
            voxelCoord: new Vector3(mapX, mapY, mapZ),
            source: "voxel",
            voxelId
          };
        }
      }

      if (sideDistX < sideDistY && sideDistX < sideDistZ) {
        t = Math.max(t + 1e-10, sideDistX);
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else if (sideDistY < sideDistZ) {
        t = Math.max(t + 1e-10, sideDistY);
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      } else {
        t = Math.max(t + 1e-10, sideDistZ);
        sideDistZ += deltaDistZ;
        mapZ += stepZ;
        side = 2;
      }
    }

    if (iterations >= MAX_ITERATIONS) {
      console.warn("[CollisionFoundry] DDA Iteration limit reached. Possible infinite loop.");
    }
    return null;
  }
}
