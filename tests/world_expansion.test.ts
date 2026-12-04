import { TreeManager } from "../core/world/TreeManager.ts";
import { SparseVoxelTree } from "../core/world/SparseVoxelTree.ts";
import { assert } from "../deps.ts";

Deno.test("TreeManager: Root Wrapping (Outpainting)", () => {
  // Start with a 4x4x4 tree (one bucket)
  const initialTree = new SparseVoxelTree(4);
  const manager = new TreeManager(initialTree);

  // Set a voxel at (0,0,0)
  manager.set(0, 0, 0, 1);
  assert.assertEquals(manager.get(0, 0, 0), 1);

  // Try to set a voxel outside current bounds (e.g., at 5,0,0)
  // This should trigger an expansion (Root Wrap) to 8x8x8
  manager.set(5, 0, 0, 2);

  assert.assertEquals(manager.get(0, 0, 0), 1, "Original data was lost or shifted during expansion");
  assert.assertEquals(manager.get(5, 0, 0), 2, "Failed to store data in expanded space");
  assert.assertEquals(manager.size, 8, "Tree failed to double in size");

  // Expand again to 16x16x16
  manager.set(12, 12, 12, 3);
  assert.assertEquals(manager.get(0, 0, 0), 1);
  assert.assertEquals(manager.get(12, 12, 12), 3);
  assert.assertEquals(manager.size, 16);
});
