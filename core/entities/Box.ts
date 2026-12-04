import { Entity, Vector3 } from "../types.ts";
import { EntityTemplate } from "../world/Registry.ts";
import { Item } from "./Item.ts";
import { Vector3 as Vector3Class } from "../math/Vector3.ts";

/**
 * Functional Container (Box).
 */
export class Box implements Entity {
  public position: Vector3 = new Vector3Class();
  public rotation: Vector3 = new Vector3Class();
  public scale: Vector3 = new Vector3Class(1, 1, 1);
  public radius: number;
  public height: number;
  public zBase = 0;
  public isStatic = false;

  public readonly id: string;
  public health = 1.0;
  public contents: Item[] = [];

  constructor(template: EntityTemplate) {
    this.id = template.id;
    this.radius = template.dimensions.width / 2;
    this.height = template.dimensions.height;
  }

  public damage(amount: number): Box {
    const next = new Box({ id: this.id, dimensions: { width: this.radius * 2, height: this.height, depth: this.radius * 2 }, type: "box", weight: 0, material: "" });
    next.position = this.position;
    next.health = Math.max(0, this.health - amount);
    next.contents = [...this.contents];
    return next;
  }

  public addItem(item: Item): Box {
    const next = new Box({ id: this.id, dimensions: { width: this.radius * 2, height: this.height, depth: this.radius * 2 }, type: "box", weight: 0, material: "" });
    next.position = this.position;
    next.health = this.health;
    next.contents = [...this.contents, item];
    return next;
  }

  public update(dt: number): void {}
}
