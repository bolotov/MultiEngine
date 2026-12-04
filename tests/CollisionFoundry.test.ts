import { CollisionFoundry } from "../core/math/CollisionFoundry.ts";
import { World } from "../core/world/World.ts";
import { Vector3 } from "../core/math/Vector3.ts";
import { assert } from "../deps.ts";

Deno.test("CollisionFoundry: Voxel DDA intersection with normals", () => {
  const world = new World(10, 10, 10);
  world.setVoxel(5, 5, 5, 1); // Solid block at (5,5,5)

  // Ray from the East (+X) hitting the PX face
  const rayOriginX = new Vector3(8, 5.5, 5.5);
  const rayDirX = new Vector3(-1, 0, 0);
  const hitX = (CollisionFoundry as any).rayVoxelDDA(rayOriginX, rayDirX, world, 10);

  assert.assert(hitX !== null, "Ray from East should hit the voxel.");
  assert.assertEquals(hitX.normal.x, 1, "Hit from East should have normal (1,0,0).");
  assert.assertEquals(hitX.voxelCoord.x, 5, "Hit should be at x=5.");

  // Ray from the Top (+Z) hitting the PZ face
  const rayOriginZ = new Vector3(5.5, 5.5, 8);
  const rayDirZ = new Vector3(0, 0, -1);
  const hitZ = (CollisionFoundry as any).rayVoxelDDA(rayOriginZ, rayDirZ, world, 10);

  assert.assert(hitZ !== null, "Ray from Top should hit the voxel.");
  assert.assertEquals(hitZ.normal.z, 1, "Hit from Top should have normal (0,0,1).");
  assert.assertEquals(hitZ.voxelCoord.z, 5, "Hit should be at z=5.");
});

Deno.test("CollisionFoundry: Entity vs Voxel priority", () => {
  const world = new World(10, 10, 10);
  world.setVoxel(5, 5, 5, 1);

  // Add an entity in front of the voxel
  world.addEntity({
    id: "test-entity",
    position: new Vector3(7, 5.5, 5.5),
    radius: 0.5,
    height: 1,
    update: () => {}
  } as any);

  const rayOrigin = new Vector3(9, 5.5, 5.5);
  const rayDir = new Vector3(-1, 0, 0);
  const hit = CollisionFoundry.castRay(rayOrigin, rayDir, world, 10);

  assert.assert(hit !== null, "Ray should hit something.");
  assert.assertEquals(hit.source, "entity", "Entity should be hit first (it is closer).");
  assert.assertEquals(hit.entityId, "test-entity");
});
