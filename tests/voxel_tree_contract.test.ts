import { IVoxelTree } from "../core/world/IVoxelTree.ts";
import { assert } from "../deps.ts";

/**
 * Shared test suite for verifying IVoxelTree implementations.
 */
export function runVoxelTreeContractTests(treeFactory: (size: number) => IVoxelTree) {
  const size = 64;

  Deno.test(`${treeFactory(size).constructor.name}: Basic Set/Get`, () => {
    const tree = treeFactory(size);
    tree.set(10, 20, 5, 42);
    assert.assertEquals(tree.get(10, 20, 5), 42, "Failed to retrieve stored voxel");
    assert.assertEquals(tree.get(0, 0, 0), 0, "Empty space should return 0");
  });

  Deno.test(`${treeFactory(size).constructor.name}: Boundary Integrity`, () => {
    const tree = treeFactory(size);
    tree.set(0, 0, 0, 1);
    tree.set(size - 1, size - 1, size - 1, 2);

    assert.assertEquals(tree.get(0, 0, 0), 1);
    assert.assertEquals(tree.get(size - 1, size - 1, size - 1), 2);

    // Out of bounds should safely return 0
    assert.assertEquals(tree.get(-1, 0, 0), 0);
    assert.assertEquals(tree.get(size, 0, 0), 0);
  });

  Deno.test(`${treeFactory(size).constructor.name}: Overwrite logic`, () => {
    const tree = treeFactory(size);
    tree.set(5, 5, 5, 1);
    tree.set(5, 5, 5, 2);
    assert.assertEquals(tree.get(5, 5, 5), 2, "Failed to overwrite voxel");

    tree.set(5, 5, 5, 0);
    assert.assertEquals(tree.get(5, 5, 5), 0, "Failed to clear voxel");
  });
}
