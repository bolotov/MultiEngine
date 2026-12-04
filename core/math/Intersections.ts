import { Vector3 } from "./Vector3.ts";
import { World } from "../world/World.ts";
import { UnifiedRayHit } from "../../render/RayHit.ts";

/**
 * Analytical intersection kernels ported from professional raytracers.
 */
export class Intersections {
  public static readonly EPSILON = 0.001;

  /**
   * Intersection test for a Ray and a Sphere.
   */
  public static raySphere(
    origin: Vector3,
    direction: Vector3,
    center: Vector3,
    radius: number
  ): number {
    const x = origin.x - center.x;
    const y = origin.y - center.y;
    const z = origin.z - center.z;

    const halfB = x * direction.x + y * direction.y + z * direction.z;
    const c = (x * x + y * y + z * z) - radius * radius;
    const discriminant = halfB * halfB - c;

    if (discriminant < 0) return -1;

    const root = Math.sqrt(discriminant);
    const near = -halfB - root;
    if (near > this.EPSILON) return near;

    const far = -halfB + root;
    return far > this.EPSILON ? far : -1;
  }

  /**
   * Intersection test for a Ray and an Axis-Aligned Bounding Box (AABB).
   */
  public static rayAABB(
    origin: Vector3,
    direction: Vector3,
    min: Vector3,
    max: Vector3
  ): { t: number, normal: Vector3 } | null {
    let tNear = -Infinity;
    let tFar = Infinity;

    const axes: ("x"|"y"|"z")[] = ["x", "y", "z"];

    for (const axis of axes) {
      if (Math.abs(direction[axis]) < 1e-8) {
        if (origin[axis] < min[axis] || origin[axis] > max[axis]) return null;
        continue;
      }

      let t1 = (min[axis] - origin[axis]) / direction[axis];
      let t2 = (max[axis] - origin[axis]) / direction[axis];

      if (t1 > t2) [t1, t2] = [t2, t1];

      tNear = Math.max(tNear, t1);
      tFar = Math.min(tFar, t2);

      if (tFar < Math.max(tNear, 0)) return null;
    }

    if (tNear < this.EPSILON) {
        if (tFar < this.EPSILON) return null;
        return { t: tFar, normal: new Vector3(0,0,0) };
    }

    const hitPoint = origin.clone().add(direction.clone().multiplyScalar(tNear));
    const normal = new Vector3(0,0,0);

    if (Math.abs(hitPoint.x - min.x) < this.EPSILON) normal.x = -1;
    else if (Math.abs(hitPoint.x - max.x) < this.EPSILON) normal.x = 1;
    else if (Math.abs(hitPoint.y - min.y) < this.EPSILON) normal.y = -1;
    else if (Math.abs(hitPoint.y - max.y) < this.EPSILON) normal.y = 1;
    else if (Math.abs(hitPoint.z - min.z) < this.EPSILON) normal.z = -1;
    else if (Math.abs(hitPoint.z - max.z) < this.EPSILON) normal.z = 1;

    return { t: tNear, normal };
  }

  /**
   * Performs DDA (Digital Differential Analyzer) traversal through the voxel grid.
   */
  public static rayVoxel(
    origin: Vector3,
    direction: Vector3,
    world: World,
    maxDistance: number = 40
  ): UnifiedRayHit[] {
    const hits: UnifiedRayHit[] = [];

    let mapX = Math.floor(origin.x);
    let mapY = Math.floor(origin.y);

    const deltaDistX = Math.abs(1 / direction.x);
    const deltaDistY = Math.abs(1 / direction.y);

    let stepX: number, stepY: number, sideDistX: number, sideDistY: number;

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

    let entryDist = 0;
    let side = 0;

    while (entryDist < maxDistance) {
      const exitDist = Math.min(sideDistX, sideDistY);

      if (world.isWithinBounds(mapX, mapY, 0)) {
        for (let z = 0; z < world.heightLayers; z++) {
          const voxelId = world.getVoxel(mapX, mapY, z);
          if (voxelId !== 0) {
            hits.push({
              distance: entryDist,
              exitDistance: exitDist,
              worldPos: new Vector3(mapX, mapY, z),
              normal: side === 0 ? new Vector3(-stepX, 0, 0) : new Vector3(0, -stepY, 0),
              source: "voxel",
              voxelId
            });
          }
        }
      }

      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      entryDist = (side === 0) ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
      if (entryDist > maxDistance) break;
    }
    return hits;
  }
}
