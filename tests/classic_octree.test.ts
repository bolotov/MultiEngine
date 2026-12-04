import { runVoxelTreeContractTests } from "./voxel_tree_contract.test.ts";
import { ClassicOctree } from "../core/world/ClassicOctree.ts";

runVoxelTreeContractTests((size) => new ClassicOctree(size));
