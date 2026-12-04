import { World } from "./world/World.ts";
import { Player } from "./entities/Player.ts";
import { Item } from "./entities/Item.ts";
import { UnifiedRayHit } from "../render/RayHit.ts";
import { PhysicsEngine } from "./Physics.ts";
import { Vector3 } from "./math/Vector3.ts";
import { L } from "../deps.ts";

/**
 * Functional Interaction System
 */
export class InteractionSystem {
  public static handleInteraction(
    player: Player,
    world: World,
    hit: UnifiedRayHit | null,
    physics: PhysicsEngine
  ): void {
    if (player.carriedItem) this.attemptPut(player, world, hit, physics);
    else this.attemptTake(player, world, hit);
  }

  private static attemptTake(player: Player, world: World, hit: UnifiedRayHit | null): void {
    if (!hit) return;

    // 1. Try to take an Entity
    if (hit.source === "entity" && hit.entityId) {
      const entity = world.entities.get(hit.entityId);
      if (entity && (entity instanceof Item || (entity as any).contents)) {
        L.info(`Taking ${entity.constructor.name}: ${entity.id}`);
        player.carriedItem = entity as any;
        world.removeEntity(entity.id);
        return;
      }
    }

    // 2. Try to take a Voxel
    if (hit.source === "voxel" && hit.voxelId && hit.voxelCoord) {
       L.info(`Extracted Voxel ${hit.voxelId} from ${hit.voxelCoord.x}, ${hit.voxelCoord.y}, ${hit.voxelCoord.z}`);
       player.carriedItem = {
         id: `voxel-${hit.voxelId}`,
         position: hit.worldPos.clone(),
         rotation: new Vector3(),
         scale: new Vector3(1, 1, 1),
         radius: 0.5,
         height: 1,
         material: hit.voxelId.toString(),
         isVoxelItem: true
       } as any;
       world.setVoxel(hit.voxelCoord.x, hit.voxelCoord.y, hit.voxelCoord.z, 0);
    }
  }

  private static attemptPut(
    player: Player,
    world: World,
    hit: UnifiedRayHit | null,
    physics: PhysicsEngine
  ): void {
    const item = player.carriedItem;
    if (!item) return;

    let placePos = player.position.clone().add(new Vector3(-Math.sin(player.rotation.y), Math.cos(player.rotation.y), 0).multiplyScalar(1.5));

    if (hit) {
      if (hit.source === "entity" && hit.entityId) {
        const target = world.entities.get(hit.entityId);
        if (target && (target as any).addItem && !item.isVoxelItem) {
          const nextBox = (target as any).addItem(item);
          if (nextBox !== target) {
            L.info(`Stored ${item.id} inside ${target.constructor.name}`);
            world.entities.set(target.id, nextBox);
            player.carriedItem = null;
            world.markDirty();
            return;
          }
        }
      }
      placePos = hit.worldPos.clone().add(hit.normal.clone().multiplyScalar(0.5));
    }

    if (item.isVoxelItem || (item as any).contents) {
      placePos.x = Math.floor(placePos.x);
      placePos.y = Math.floor(placePos.y);
      placePos.z = Math.floor(placePos.z);
    }

    if (item.isVoxelItem) {
      world.setVoxel(placePos.x, placePos.y, placePos.z, parseInt(item.material));
      player.carriedItem = null;
      world.markDirty();
    } else if (physics.canExistAt(placePos, item.radius, item.height, world)) {
      L.info(`Placing ${item.id} at ${placePos.x.toFixed(1)}, ${placePos.y.toFixed(1)}, ${placePos.z.toFixed(1)}`);
      item.position = placePos;
      world.addEntity(item);
      player.carriedItem = null;
      world.markDirty();
    } else {
      L.warn("Collision detected.");
    }
  }
}
