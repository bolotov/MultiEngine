import { IVoxelTree } from "./IVoxelTree.ts";
import { SparseVoxelTree } from "./SparseVoxelTree.ts";
import { VoxelID } from "../types.ts";

/**
 * TreeManager: Orchestrates sparse tree lifecycle and infinite expansion.
 * Implements "Root Wrapping" to double the world size when needed.
 */
export class TreeManager {
  private tree: IVoxelTree;

  constructor(initialTree: IVoxelTree) {
    this.tree = initialTree;
  }

  public get size(): number {
    return this.tree.size;
  }

  /**
   * Retrieves a voxel. Handles the underlying tree's coordinate system.
   */
  public get(x: number, y: number, z: number): VoxelID {
    return this.tree.get(x, y, z);
  }

  /**
   * Sets a voxel. Automatically expands the tree if coordinates are out of bounds.
   */
  public set(x: number, y: number, z: number, id: VoxelID): void {
    if (this.isOutOfBounds(x, y, z)) {
      this.expandToFit(x, y, z);
    }
    this.tree.set(x, y, z, id);
  }

  private isOutOfBounds(x: number, y: number, z: number): boolean {
    return x < 0 || y < 0 || z < 0 || x >= this.tree.size || y >= this.tree.size || z >= this.tree.size;
  }

  /**
   * Doubles the tree size by wrapping the current root as a child.
   */
  private expandToFit(x: number, y: number, z: number): void {
    while (this.isOutOfBounds(x, y, z)) {
      const oldSize = this.tree.size;
      const newSize = oldSize * 2;

      // For now, we always expand towards the positive axes (simplest wrapping).
      // The old tree becomes octant 0 (Min-Min-Min) of the new tree.
      const newTree = new SparseVoxelTree(newSize);

      // Structural Sharing: In a real implementation, we'd point the new root's
      // first child to the old root. For this V1, we'll perform a bulk copy.
      // (This is why we need a better Tree implementation later!)
      this.copyTree(this.tree, newTree);

      this.tree = newTree;
      console.log(`[TreeManager] World expanded to ${newSize}^3`);
    }
  }

  private copyTree(source: IVoxelTree, target: IVoxelTree): void {
    // This is a naive implementation. Milestone 4's tree should support
    // direct child-node embedding for O(1) expansion.
    const size = source.size;
    for (let lz = 0; lz < size; lz++) {
      for (let ly = 0; ly < size; ly++) {
        for (let lx = 0; lx < size; lx++) {
          const val = source.get(lx, ly, lz);
          if (val !== 0) target.set(lx, ly, lz, val);
        }
      }
    }
  }
}
