import { Vector3 } from "./math/Vector3.ts";

/**
 * Authoritative types for the Unified Voxel Engine.
 */

export type VoxelID = number;

export interface Vector2 {
  x: number;
  y: number;
}

// Re-export Vector3 from its mathematical foundry
export { Vector3 };

export interface Dimensions {
  width: number;
  height: number;
  depth: number;
}

/**
 * Camera projection modes supported by the engine.
 */
export enum ProjectionType {
  Perspective = "perspective",
  Isometric = "isometric",
}

export interface Camera {
  position: Vector3;
  rotation: Vector3; // Euler angles in radians
  fov: number;       // Horizontal FOV in radians
  zoom: number;      // Used for Isometric scaling
  projection: ProjectionType;
  isMathProper: boolean; // Toggle between 30-deg and 2:1 isometry
}

/**
 * Tactical Metadata for items, supporting the medical sorting RPG elements.
 */
export interface ItemMetadata {
  brand?: string;
  countryOfOrigin?: string;
  latinName?: string;
  englishName?: string;
  description?: string;
}

/**
 * Result of a ray-world intersection.
 */
export interface RayHit {
  distance: number;
  worldPos: Vector3;
  normal: Vector3;
  voxelId: VoxelID;
  type: "voxel" | "entity" | "none";
  metadata?: Record<string, unknown>;
}

/**
 * Generic Entity interface for dynamic objects (Items, Players).
 */
export interface Entity {
  id: string;
  position: Vector3;
  rotation: Vector3;
  scale: Vector3;
  radius: number;
  height: number;

  // Stacking logic from STORAGEROOM
  zBase: number;
  isStatic: boolean;

  update(dt: number): void;
}
