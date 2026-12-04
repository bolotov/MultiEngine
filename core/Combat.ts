import { World } from "./world/World.ts";
import { UnifiedRayHit } from "../render/RayHit.ts";
import { Box } from "./entities/Box.ts";
import { Vector3 } from "./math/Vector3.ts";

/**
 * Handles "Shooting" and impact logic.
 */
export class Combat {
  public static processHit(hit: UnifiedRayHit, world: World): void {
    const hitPos = new Vector3(
      hit.worldPos.x + hit.normal.x * 0.1,
      hit.worldPos.y + hit.normal.y * 0.1,
      hit.worldPos.z + hit.normal.z * 0.1
    );

    world.particles.spawnExplosion(hitPos, 20, "spark");

    if (hit.source === "entity" && hit.entityId) {
      const entity = world.entities.get(hit.entityId);
      if (entity instanceof Box) {
        const damagedBox = entity.damage(0.1);
        world.entities.set(entity.id, damagedBox);
      }
    }
  }
}
