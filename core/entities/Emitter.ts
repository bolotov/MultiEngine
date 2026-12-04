import { Entity, Vector3 } from "../types.ts";
import { World } from "../world/World.ts";
import { Vector3 as Vector3Class } from "../math/Vector3.ts";

/**
 * Emitter: A constant source of particles (Firework Emitter).
 */
export class Emitter implements Entity {
  public position: Vector3 = new Vector3Class();
  public rotation: Vector3 = new Vector3Class();
  public scale: Vector3 = new Vector3Class(1, 1, 1);
  public radius = 0.5;
  public height = 0.5;
  public zBase = 0;
  public isStatic = true;

  public id: string;
  private accumulator = 0;

  constructor(id: string, private world: World) {
    this.id = id;
  }

  public update(dt: number): void {
    this.accumulator += dt;

    // Emit 10 particles per second
    if (this.accumulator > 0.1) {
      this.accumulator = 0;
      this.emit();
    }
  }

  private emit(): void {
    // Upward firework logic
    const center = new Vector3Class(this.position.x, this.position.y, this.position.z + 0.5);
    this.world.particles.spawnExplosion(center, 5, "spark");
  }
}
