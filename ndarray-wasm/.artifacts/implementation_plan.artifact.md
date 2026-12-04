# Implementation Roadmap: The NDArray V2 "NumPy-ish" Overhaul

Alright, here's the plan for turning `ndarray-wasm` into a proper mathematical engine. We need multi-dtype support, real broadcasting, and WASM kernels that don't break a sweat when the Voxel Engine or the Kinematics Simulator starts throwing heavy math at them.

## The Core Mission
We're building a foundation that supports multiple DTypes (f32, i32, u8), handles NumPy-style broadcasting without losing its mind, and uses specialized WASM kernels for the heavy lifting like 3D rotations.

## Heads Up: Designer's Notes

> [!IMPORTANT]
> **The Secret Sauce (Broadcasting)**: I'm using "Zero-Stride manipulation" for broadcasting. Basically, if a dimension has a size of 1, we just tell the indexer to stay put (stride 0) as it iterates. It makes a small array act like a big one without copying a single byte. Pure efficiency.
> **API Familiarity**: I'm sticking to the NumPy names (`reshape`, `transpose`, `sum(axis)`). It makes it way easier for anyone coming from Python to feel at home here.

## The Work Orders

### [Component: The Foundation]

#### [MODIFY] [ndarray.js](file:///Users/alex/Documents/PROJ/UNIFIED/MULTIENGINE_3D/src/ndarray-wasm/ndarray.js)
- [x] Set up the DType factory to handle different byte sizes.
- [x] Build the `Broadcasting Engine` (handling `broadcast_to` and `broadcast_arrays`).
- [x] Teach `slice` and `reshape` how to work with stride-based views.

#### [MODIFY] [index.ts (AssemblyScript)](file:///Users/alex/Documents/PROJ/UNIFIED/MULTIENGINE_3D/src/ndarray-wasm/assembly/index.ts)
- [x] Write templated kernels for `f32`, `i32`, and `u8`. We’ve got high-performance JS fallbacks ready if WASM isn't in the mood.
- [x] The `Core Rotation` kernel: Bringing over the vectorized logic from the simulator. This is for the serious 3D work.

### [Component: Ufuncs & Reductions]

#### [NEW] [kernels.ts (AssemblyScript)](file:///Users/alex/Documents/PROJ/UNIFIED/MULTIENGINE_3D/src/ndarray-wasm/assembly/kernels.ts)
- Element-wise basics: `add`, `sub`, `mul`, `div`.
- Reductions that actually understand axes: `sum`, `mean`, `max`, `min`.

### [Component: The Toolbox]

#### [NEW] [utils.js](file:///Users/alex/Documents/PROJ/UNIFIED/MULTIENGINE_3D/src/ndarray-wasm/utils.js)
- Construction helpers: `arange`, `linspace`, `ones`, `eye`. All the stuff you hate writing manually.

## Proof of Pudding (Verification)

### The Machines Will Check:
- **Broadcasting**: Does `[10, 3].add([3])` just work, or does it explode? We want zero explicit loops for the user.
- **Precision**: Making sure `f32` operations actually follow IEEE standards. Close enough isn't good enough for physics.
- **Rotation**: Comparing the `rotate` output against the original `math3d.ts` logic. They need to match perfectly.

### The Humans (Us) Will Check:
- Running benchmarks against the old, slow JS loops in the simulator to see the speedup.
- Making sure the Voxel Engine doesn't throw a tantrum with the new `u8` handling. Backwards compatibility is a must.
