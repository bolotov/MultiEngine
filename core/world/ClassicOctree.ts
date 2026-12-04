import { IVoxelTree } from "./IVoxelTree.ts";
import { VoxelID } from "../types.ts";

/**
 * ClassicOctree: A standard, pointer-based recursive octree.
 * Serves as the mathematical baseline for sparse storage correctness.
 */
export class ClassicOctree implements IVoxelTree {
  private root: OctreeNode;

  constructor(public readonly size: number) {
    if ((size & (size - 1)) !== 0) throw new Error("Octree size must be a power of 2");
    this.root = new OctreeNode();
  }

  public get(x: number, y: number, z: number): VoxelID {
    if (x < 0 || y < 0 || z < 0 || x >= this.size || y >= this.size || z >= this.size) return 0;
    return this.getRecursive(this.root, this.size, x, y, z);
  }

  public set(x: number, y: number, z: number, id: VoxelID): void {
    if (x < 0 || y < 0 || z < 0 || x >= this.size || y >= this.size || z >= this.size) return;
    this.setRecursive(this.root, this.size, x, y, z, id);
  }

  public clear(): void {
    this.root = new OctreeNode();
  }

  private getRecursive(node: OctreeNode, size: number, x: number, y: number, z: number): VoxelID {
    if (node.isLeaf) return node.value;

    const half = size >> 1;
    const index = this.getOctantIndex(half, x, y, z);
    const child = node.children[index];

    if (!child) return 0;
    return this.getRecursive(child, half, x % half, y % half, z % half);
  }

  private setRecursive(node: OctreeNode, size: number, x: number, y: number, z: number, id: VoxelID): void {
    if (size === 1) {
      node.value = id;
      node.isLeaf = true;
      return;
    }

    if (node.isLeaf) {
      // Branching: If node was a leaf, turn it into a branch
      // (Unless we are setting it to the same value, but let's be simple)
      if (node.value === id) return;

      const oldValue = node.value;
      node.isLeaf = false;
      node.value = 0;
      node.children = new Array(8).fill(null);
      // Pre-fill children if it was a solid block?
      // For simplicity, we assume nodes start at 0.
    }

    const half = size >> 1;
    const index = this.getOctantIndex(half, x, y, z);
    if (!node.children[index]) node.children[index] = new OctreeNode();

    this.setRecursive(node.children[index]!, half, x % half, y % half, z % half, id);

    // Optional: Collapse logic (if all children are leaves with same ID)
    this.tryCollapse(node);
  }

  private getOctantIndex(half: number, x: number, y: number, z: number): number {
    let index = 0;
    if (x >= half) index |= 1;
    if (y >= half) index |= 2;
    if (z >= half) index |= 4;
    return index;
  }

  private tryCollapse(node: OctreeNode): void {
    const c = node.children;
    if (!c[0] || !c[0].isLeaf) return;
    const firstVal = c[0].value;
    for (let i = 1; i < 8; i++) {
      if (!c[i] || !c[i]!.isLeaf || c[i]!.value !== firstVal) return;
    }
    // All children are identical leaves: Collapse
    node.isLeaf = true;
    node.value = firstVal;
    node.children = [];
  }
}

class OctreeNode {
  public isLeaf = true;
  public value: VoxelID = 0;
  public children: (OctreeNode | null)[] = [];
}
