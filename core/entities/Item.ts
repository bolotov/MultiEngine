import { Entity, Vector3, ItemMetadata } from "../types.ts";
import { EntityTemplate } from "../world/Registry.ts";
import { Vector3 as Vector3Class } from "../math/Vector3.ts";

/**
 * Tactical Item: Small leaf-level entities (medkits, supplies).
 */
export class Item implements Entity {
  public position: Vector3 = new Vector3Class();
  public rotation: Vector3 = new Vector3Class();
  public scale: Vector3 = new Vector3Class(1, 1, 1);
  public radius: number;
  public height: number;
  public zBase = 0;
  public isStatic = false;

  public readonly id: string;
  public readonly material: string;
  public readonly metadata: ItemMetadata;

  constructor(template: EntityTemplate) {
    this.id = template.id;
    this.radius = template.dimensions.width / 2;
    this.height = template.dimensions.height;
    this.material = template.material;
    this.metadata = template.metadata || {};
  }

  public update(dt: number): void {}
}
