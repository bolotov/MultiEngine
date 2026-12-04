import { Vector3, VoxelID } from "../core/types.ts";

/**
 * A Unified hit result that can represent intersections with different
 * world elements.
 */
export interface UnifiedRayHit {
  t: number;            // Primary sorting key (distance)
  exitDistance?: number; // Distance to where the ray exits the current cell
  worldPos: Vector3;    // Exact world coordinates of the hit
  normal: Vector3;      // Surface normal for placement logic

  // Hierarchical addressing
  voxelCoord?: Vector3; // Integer (x, y, z) of the hit voxel
  subPos?: { u: number; v: number }; // Fractional coordinate within the face

  // Target classification
  source: "voxel" | "entity" | "trigger" | "polygon";
  entityId?: string;    // ID if source is "entity"
  voxelId?: VoxelID;    // ID if source is "voxel"

  // Material ID from Registry
  materialId?: number;
}

export interface RayResult {
  hit: boolean;
  nearest: UnifiedRayHit | null;
  allHits: UnifiedRayHit[]; // For transparency/multi-pass
}
