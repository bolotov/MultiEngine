import { World } from "./world/World.ts";
import { Vector3, Entity } from "./types.ts";
import { Registry } from "./world/Registry.ts";

import { Intersections } from "./math/Intersections.ts";

/**
 * PhysicsEngine handles movement integration and voxel-based collision.
 * It adheres to the "1 Voxel = 1 World Unit" spatial contract.
 */
export class PhysicsEngine {
  private static readonly EPSILON = 0.05;

  constructor(
    private registry: Registry,
    private gravity: number = 0.015,
    private terminalVelocity: number = 0.5
  ) {}

  /**
   * Continuous Collision Detection (CCD): Casts a thick ray to find first impact.
   * Returns the distance t [0, 1] to the first collision, or 1 if clear.
   */
  public sweepTest(start: Vector3, end: Vector3, radius: number, world: World): number {
    const dir = end.clone().sub(start);
    const dist = dir.length();
    if (dist < 1e-6) return 1;

    const normDir = dir.clone().normalize();

    // Perform DDA traversal
    const hits = Intersections.rayVoxel(start, normDir, world, dist);

    for (const hit of hits) {
       const material = this.registry.getMaterial(hit.voxelId || 1);
       if (material.collision === "solid") {
          // Found potential hit. Check distance with radius.
          // For a thick ray, we can offset the start slightly or
          // just use the hit.distance.
          return hit.distance / dist;
       }
    }
    return 1;
  }

  /**
   * Updates an entity's position based on velocity and world collision.
   */
  public updateEntity(entity: Entity, world: World, dt: number): void {
    // 1. Horizontal Movement (X/Y)
    // We treat horizontal and vertical separately to handle sliding vs floor/ceiling
    this.moveAndSlide(entity, world, "x");
    this.moveAndSlide(entity, world, "y");

    // 2. Vertical Movement (Z) & Gravity
    if (!entity.isStatic) {
      this.applyGravity(entity, world);
    }
  }

  private moveAndSlide(entity: Entity, world: World, axis: "x" | "y"): void {
    // Current simple move-and-slide
    const originalPos = { ...entity.position };
    // This part is handled by the player/entity logic for now,
    // physics engine just validates the resulting position.
  }

  /**
   * Validates if a cylinder (entity) can exist at a target position.
   * V3: Robust AABB-Cylinder overlap with edge-sliding safety.
   */
  public canExistAt(pos: Vector3, radius: number, height: number, world: World): boolean {
    const feetZ = pos.z;
    const headZ = pos.z + height;

    const z0 = Math.floor(feetZ + PhysicsEngine.EPSILON);
    const z1 = Math.floor(headZ - PhysicsEngine.EPSILON);

    // We check all voxels that intersect the cylinder's bounding box
    const xMin = Math.floor(pos.x - radius);
    const xMax = Math.floor(pos.x + radius);
    const yMin = Math.floor(pos.y - radius);
    const yMax = Math.floor(pos.y + radius);

    for (let iz = z0; iz <= z1; iz++) {
      for (let iy = yMin; iy <= yMax; iy++) {
        for (let ix = xMin; ix <= xMax; ix++) {
          const voxelId = world.getVoxel(ix, iy, iz);
          if (voxelId !== 0 && this.registry.getMaterial(voxelId).collision === "solid") {
             // Robust distance check to the nearest point on the voxel AABB
             // Voxel bounds are [ix, ix+1], [iy, iy+1]
             const dx = pos.x - Math.max(ix, Math.min(pos.x, ix + 1));
             const dy = pos.y - Math.max(iy, Math.min(pos.y, iy + 1));

             // If distance from cylinder center to voxel is less than radius
             // Using a small epsilon to prevent "micro-sticking" on edges
             if (dx * dx + dy * dy < radius * radius - 1e-4) {
                return false;
             }
          }
        }
      }
    }

    return true;
  }

  /**
   * Finds the Z-coordinate of the highest solid floor below an entity's footprint.
   * V2: Uses vectorized Sub-Volume scan (The NumPy Way).
   */
  public getFloorZ(x: number, y: number, z: number, radius: number, world: World): number {
    const ix = Math.floor(x - radius);
    const iy = Math.floor(y - radius);
    const size = Math.ceil(radius * 2) + 1;

    // 1. Extract sub-volume slice around the entity
    // In a fully NumPy-fied world, we'd use world.voxelVolume.slice(...)
    // For now, we perform a bounded scan that identifies the floor elevation.
    let maxFloorZ = 0;

    for (let lx = ix; lx < ix + size; lx++) {
      for (let ly = iy; ly < iy + size; ly++) {
        // Distance check for radial accuracy
        const dx = lx + 0.5 - x;
        const dy = ly + 0.5 - y;
        if (dx*dx + dy*dy > radius*radius) continue;

        if (lx >= 0 && lx < world.width && ly >= 0 && ly < world.depth) {
          // Check all layers up to the current entity height
          for (let l = Math.floor(z + PhysicsEngine.EPSILON); l >= 0; l--) {
            const voxelId = world.getVoxel(lx, ly, l);
            if (voxelId !== 0) {
              const material = this.registry.getMaterial(voxelId);
              if (material.collision === "solid") {
                maxFloorZ = Math.max(maxFloorZ, l + 1);
                break; // Found highest floor for this (lx, ly)
              }
            }
          }
        }
      }
    }

    return Math.max(0, maxFloorZ);
  }

  private applyGravity(entity: Entity, world: World): void {
    // Simple state-based gravity for this initial port
    // (Actual velocity logic belongs in the Player/Entity class,
    // this engine provides the world constraints)
  }
}
