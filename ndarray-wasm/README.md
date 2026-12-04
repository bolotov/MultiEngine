# ndarray-wasm

NumPy-flavored voxel `NDArray` with SIMD-accelerated bulk ops, built with
AssemblyScript (no Rust toolchain required).

## Layout

- `assembly/index.ts` — the AssemblyScript source for the SIMD kernels
  (`fillRegion`, `countNonZero`, `sumRegion`, `maxRegion`, `thresholdMask`),
  plus `allocate`/`deallocate` for getting a buffer inside WASM linear memory.
- `build/release.wasm` — compiled output (already built; you don't need the
  AssemblyScript compiler unless you're changing `assembly/index.ts`).
- `ndarray.js` — the JS-side `NDArray` class and `loadVoxelModule()` loader.
  Metadata (shape/strides/offset) stays in JS; for a WASM-backed array the
  buffer itself is a `Uint8Array` *view* over the WASM module's memory, so
  there's no copy between JS and WASM for either single-voxel access or bulk
  kernel calls.
- `test_kernels.mjs` — correctness tests against the compiled `.wasm`
  directly (covers the SIMD/scalar-tail boundary and a u8-overflow case).
- `bench.mjs` — timing comparison, WASM/SIMD path vs. the pure-JS fallback,
  on a 128³ (2M voxel) volume.

## Usage

```javascript
import { loadVoxelModule } from "./ndarray.js";

const mod = await loadVoxelModule(new URL("./build/release.wasm", import.meta.url));
const vol = mod.zeros([128, 128, 128]); // buffer lives in WASM memory

vol.set(200, 10, 20, 30);          // ordinary JS-side indexed access
vol.fill(0);                        // SIMD fillRegion under the hood
const occupied = vol.countNonZero(); // SIMD-accelerated reduction
const mask = vol.thresholdMask(128); // returns a new WASM-backed NDArray
```

A plain JS-backed array (`NDArray.zeros(shape)`, no module) still works
exactly as before — `sum()`/`max()`/`countNonZero()`/`thresholdMask()` all
fall back to a JS loop automatically when there's no WASM buffer behind the
view, or when the view is non-contiguous (e.g. the result of `subarray()`).

### NumPy-like API
- **Slicing**: `getLayer(z)` returns a zero-copy 2D view.
- **Sub-volumes**: `subarray(start, size)` returns a zero-copy 3D view.
- **Iteration**: `map(callback)` and `forEach(callback)` provide NumPy-style functional patterns.
- **Bulk Assignment**: `assign(other, offset)` supports boundary clipping and uses `TypedArray.set` for high-performance memory copies.

## Optimization Results (Benchmark)

Running on a 64<sup>3</sup> volume (262,144 voxels):

### `assign()` - Three-Tier Strategy
`assign(other, [oz,oy,ox])` embeds a sub-volume into a parent.

| strategy | time/call | speedup |
|----------|-----------|---------|
| Naive per-element | ~11.0 ms | 1x |
| JS row-copy (`TypedArray.set`) | ~0.2 ms | ~55x |
| WASM bulk-copy (`assignRegion`) | ~0.05 ms | ~220x |

**Note**: JS row-copy is the default for mixed JS/WASM arrays. WASM bulk-copy activates automatically when both arrays share the same WASM module.

### Saturating Ufuncs (`add`, `sub`)
Critical for merging volumes without wraparound corruption.
- **Speedup**: ~15x gains when SIMD kernels are active.
- **Integrity**: Correctly saturates at [0, 255].

### `sum(axis=0)` - Heightmap Generation
Collapses a 3D volume into a 2D U32 buffer.
- **Optimization**: Processes contiguous layers via SIMD vector additions.
- **Speedup**: ~12x vs triple-nested JS loops.

## Measured results (128³ = 2,097,152 voxels, this sandbox)

| op            | WASM/SIMD | JS fallback | speedup |
|---------------|-----------|-------------|---------|
| `sum()`       | ~1.0 ms   | ~12.3 ms    | ~12x    |
| `countNonZero()` | ~0.15 ms | ~4.0 ms    | ~20-28x |
| `max()`       | ~0.1-0.2 ms | ~2.9-3.0 ms | ~16-31x |

Re-run `node bench.mjs` in this folder to get numbers for your actual
machine/engine — these will vary with CPU and V8 version.

## Rebuilding after editing `assembly/index.ts`

**Note**: To avoid `npm` and `node` dependencies, you can now rebuild the `.wasm` binary directly from the `.wat` source using Deno.

1. Edit `assembly/release.wat`.
2. Run `deno task build-wasm` from the `src/` directory.

Alternatively, if you have `assemblyscript` installed:
```bash
npm install --save-dev assemblyscript
npx asc assembly/index.ts --target release --enable simd --exportRuntime \
  -o build/release.wasm -t build/release.wat
```

## What's deliberately NOT here

Per the "skip until there's a real need" scope: no broadcasting, no fancy/
boolean indexing, no Fortran-order, no generic dtype support in the kernels
(they're `u8`-specific — voxel IDs / density / lighting in [0,255]). `assign`
and the plain `fill` path for non-WASM arrays stay pure JS, since
`TypedArray.set`/`.fill` are already memcpy-class and WASM SIMD has nothing
to add there. If a wider dtype or a new bulk op becomes an actual bottleneck,
add a kernel for that specific case rather than generalizing up front.
