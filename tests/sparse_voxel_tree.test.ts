import { runVoxelTreeContractTests } from "./voxel_tree_contract.test.ts";
import { SparseVoxelTree } from "../core/world/SparseVoxelTree.ts";

runVoxelTreeContractTests((size) => new SparseVoxelTree(size));
