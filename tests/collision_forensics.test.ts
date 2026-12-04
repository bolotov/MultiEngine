import { PhysicsEngine } from "../core/Physics.ts";
import { World } from "../core/world/World.ts";
import { SparseVoxelTree } from "../core/world/SparseVoxelTree.ts";
import { Vector3 } from "../core/math/Vector3.ts";
import { Registry } from "../core/world/Registry.ts";
import { assert } from "../deps.ts";

Deno.test("PhysicsEngine: Edge Sliding Integrity", () => {
  const registry = new Registry();
  registry.registerMaterial({ id: 1, name: "solid", color: "#fff", collision: "solid" });

  const physics = new PhysicsEngine(registry);
  const world = new World(64, 64, 8);

  // Place a single voxel at (10, 10, 0)
  world.setVoxel(10, 10, 0, 1);

  // Test 1: Player standing exactly on the edge
  // Player at (9.7, 10, 0) with radius 0.3 should JUST touch the voxel at x=10.
  const pos = new Vector3(9.69, 10, 0);
  const canExist = physics.canExistAt(pos, 0.3, 1.8, world);

  assert.assert(canExist, "Player should be able to stand exactly on the edge without sticking");

  // Test 2: Overlap check
  const overlappingPos = new Vector3(9.8, 10, 0); // 9.8 + 0.3 = 10.1 (Inside)
  const isBlocked = !physics.canExistAt(overlappingPos, 0.3, 1.8, world);
  assert.assert(isBlocked, "Overlap check failed: Player should be blocked when intersecting voxel");
});

Deno.test("PhysicsEngine: Continuous Collision Detection (CCD)", () => {
  const registry = new Registry();
  registry.registerMaterial({ id: 1, name: "solid", color: "#fff", collision: "solid" });

  const physics = new PhysicsEngine(registry);
  const world = new World(64, 64, 8);

  // Wall at x=5
  for (let y = 0; y < 10; y++) world.setVoxel(5, y, 0, 1);

  // Entity moving from x=2 to x=8 (through the wall)
  const start = new Vector3(2, 5, 0);
  const end = new Vector3(8, 5, 0);

  const t = physics.sweepTest(start, end, 0.3, world);

  // Wall is at x=5. Ray starts at x=2.
  // Hit should be at x=5 - radius = 4.7?
  // DDA returns hit at x=5. Distance to x=5 is 3.0.
  // 3.0 / 6.0 = 0.5.
  assert.assert(t < 1.0, "CCD should detect the wall between start and end");
  assert.assert(t > 0, "CCD should not detect collision at start");
});
