# Detailed Voxel Engine Optimization Plan

Merging high-performance kernels from `ndarray-wasm_VARIANT` and enriching the `NDArray` API with specialized voxel SIMD ops (saturating arithmetic and heightmaps).

## Technical Implementation Details

### 1. High-Performance Kernels (AssemblyScript)
- **`assignRegion` (Ported & Hardened)**:
    - Moves the triple-nested 3D copy loop into WASM.
    - Uses `memory.copy` for row-level transfers (memmove-safe for self-overlaps).
    - **Logic**: Iterates over `sz` and `sy` planes, calculating the destination pointer once per row.
- **Saturating Ufuncs (`addRegion`, `subRegion`)**:
    - Uses `i8x16.add_sat_u` and `sub_sat_u`.
    - **Benefit**: Prevents terrain corruption (density wrapping from 255 to 0).
- **Heightmap Kernel (`sumAxis0`)**:
    - Efficiently accumulates layers.
    - **Logic**: Since C-order layers are contiguous, we can add `v128` vectors from Layer $N$ into a running U32 accumulator buffer for the resulting 2D map.

### 2. Zero-Copy Metadata API (JavaScript)
- **`reshape(newShape)`**:
    - Recomputes `strides` for the new shape.
    - **Validation**: Requires the array to be `isContiguous` (NumPy behavior).
- **`transpose(axes)`**:
    - Permutes `shape` and `strides`.
    - **Performance Note**: Sets `isContiguous = false` to force safe JS fallbacks for kernels that expect flat buffers.

## Verification & Benchmarking Plan

### Correctness Tests (`test_kernels.mjs` & `tests/ndarray_physics.test.js`)
1. **Overlap Integrity**: `assign` a shifted sub-volume onto its parent to ensure no corruption (tests `memory.copy` safety).
2. **Boundary Clipping**: Assign a volume at `[-1, -1, -1]` and verify only the overlapping octant is written.
3. **Saturation Fidelity**:
    - Add `200` to `100` -> Expect `255`.
    - Subtract `100` from `50` -> Expect `0`.
4. **Axis-0 Sum Validation**: Create a 3D volume where `cell(z, y, x) = z`. Verify `sum(axis=0)` at `(y, x)` equals $\sum_{z=0}^{H-1} z$.

### Performance Benchmarks (`bench_optimization.mjs`)
We will measure **Time per Call** on a $128 \times 128 \times 128$ volume (2M voxels):
- **Assignment**: Compare naive loop vs. `TypedArray.set` vs. WASM `assignRegion`.
- **Merging**: Compare JS `map` addition vs. WASM SIMD saturating `addRegion`.
- **Reduction**: Compare JS 3-nested loop heightmap vs. WASM `sumAxis0`.

## Implementation Roadmap
1. **Phase 1 (Kernel Porting)**: Port `assignRegion` from variant and add saturation kernels to `index.ts`.
2. **Phase 2 (Metadata Refactor)**: Implement `reshape` and `transpose` in `ndarray.js`.
3. **Phase 3 (Ufunc Integration)**: Hook up `add()` and `sub()` methods to the new kernels with auto-fallback.
4. **Phase 4 (Validation)**: Run the new benchmark suite to quantify speedups.
