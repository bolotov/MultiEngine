import { VoxelID, Dimensions, ItemMetadata } from "../types.ts";

/**
 * Material definition for voxel interpretation.
 */
export interface Material {
  id: VoxelID;
  name: string;
  color: string; // RGBA hex string (e.g. #RRGGBBAA)
  collision: "none" | "solid" | "liquid";
  isSmooth?: boolean; // If true, this material can be smoothed (Architectural)
}

/**
 * Template for creating new entities.
 */
export interface EntityTemplate {
  id: string;
  type: "item" | "box" | "player";
  renderType: "voxel" | "rig" | "sprite"; // FIX: Choose ONE visual strategy
  dimensions: Dimensions;
  weight: number;
  material: string;
  metadata?: ItemMetadata;
  maxWeight?: number;
}

/**
 * Registry manages the mapping between Voxel IDs and their
 * visual/physical properties, as well as entity templates.
 */
export class Registry {
  private materials: Map<VoxelID, Material> = new Map();
  private entityTemplates: Map<string, EntityTemplate> = new Map();
  private charToTemplate: Map<string, string> = new Map();

  private fallbackMaterial: Material = {
    id: 1,
    name: "default",
    color: "#808080FF",
    collision: "solid"
  };

  public registerMaterial(mat: Material): void { this.materials.set(mat.id, mat); }
  public getMaterial(id: VoxelID): Material { return this.materials.get(id) ?? this.fallbackMaterial; }
  public registerEntityTemplate(template: EntityTemplate): void { this.entityTemplates.set(template.id, template); }
  public getEntityTemplate(id: string): EntityTemplate | undefined { return this.entityTemplates.get(id); }
  public mapCharToTemplate(char: string, templateId: string): void { this.charToTemplate.set(char, templateId); }
  public getTemplateIdForChar(char: string): string | undefined { return this.charToTemplate.get(char); }
}
