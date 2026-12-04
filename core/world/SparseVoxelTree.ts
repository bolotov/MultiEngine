import { IVoxelTree } from "./IVoxelTree.ts";
import { VoxelID } from "../types.ts";
import { HilbertSystem } from "../math/HilbertSystem.ts";

/**
 * SparseVoxelTree: A high-performance octree with 64-bit buckets.
 * Each bucket represents a 4x4x4 block and stores VoxelIDs densely.
 * Uses structural sharing for functional immutability.
 */
export class SparseVoxelTree implements IVoxelTree {
  private root: TreeNode | null = null;

  constructor(public readonly size: number) {
    if ((size & (size - 1)) !== 0 || size < 4) {
      throw new Error("SparseVoxelTree size must be a power of 2 and at least 4");
    }
  }

  public get(x: number, y: number, z: number): VoxelID {
    if (x < 0 || y < 0 || z < 0 || x >= this.size || y >= this.size || z >= this.size) return 0;
    if (!this.root) return 0;
    return this.getRecursive(this.root, this.size, x, y, z);
  }

  public set(x: number, y: number, z: number, id: VoxelID): void {
    if (x < 0 || y < 0 || z < 0 || x >= this.size || y >= this.size || z >= this.size) return;
    this.root = this.setRecursive(this.root, this.size, x, y, z, id);
  }

  public clear(): void {
    this.root = null;
  }

  private getRecursive(node: TreeNode, size: number, x: number, y: number, z: number): VoxelID {
    if (size === 4) {
      const localX = x & 3;
      const localY = y & 3;
      const localZ = z & 3;
      const hIdx = HilbertSystem.xyzToIndex(localX, localY, localZ);

      const bit = 1n << BigInt(hIdx);
      if (!(node.mask & bit)) return 0;

      // Rank-based indexing: find the position in the dense values array
      const index = this.countSetBits(node.mask & (bit - 1n));
      return node.values[index];
    }

    const half = size >> 1;
    const idx = this.getOctantIndex(half, x, y, z);
    const child = node.children[idx];
    if (!child) return 0;
    return this.getRecursive(child, half, x % half, y % half, z % half);
  }

  private setRecursive(node: TreeNode | null, size: number, x: number, y: number, z: number, id: VoxelID): TreeNode {
    const current = node ? node.clone() : new TreeNode();

    if (size === 4) {
      const localX = x & 3;
      const localY = y & 3;
      const localZ = z & 3;
      const hIdx = HilbertSystem.xyzToIndex(localX, localY, localZ);
      const bit = 1n << BigInt(hIdx);

      const isCurrentlySet = (current.mask & bit) !== 0n;
      const index = this.countSetBits(current.mask & (bit - 1n));

      if (id > 0) {
        if (isCurrentlySet) {
          current.values[index] = id;
        } else {
          current.mask |= bit;
          current.values.splice(index, 0, id);
        }
      } else if (isCurrentlySet) {
        current.mask &= ~bit;
        current.values.splice(index, 1);
      }
      return current;
    }

    const half = size >> 1;
    const idx = this.getOctantIndex(half, x, y, z);
    current.children[idx] = this.setRecursive(current.children[idx], half, x % half, y % half, z % half, id);
    return current;
  }

  private getOctantIndex(half: number, x: number, y: number, z: number): number {
    let index = 0;
    if (x >= half) index |= 1;
    if (y >= half) index |= 2;
    if (z >= half) index |= 4;
    return index;
  }

  private countSetBits(n: bigint): number {
    let count = 0;
    let temp = n;
    while (temp > 0n) {
      temp &= (temp - 1n);
      count++;
    }
    return count;
  }
}

class TreeNode {
  public children: (TreeNode | null)[] = new Array(8).fill(null);
  public mask: bigint = 0n; // Used for bucket leaf
  public values: VoxelID[] = []; // Dense storage for bucket

  public clone(): TreeNode {
    const node = new TreeNode();
    node.children = [...this.children];
    node.mask = this.mask;
    node.values = [...this.values];
    return node;
  }
}
