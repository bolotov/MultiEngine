# NDArray V2: The Upgrade Checklist

We're moving through the V2 upgrade. Here's where we stand in the trenches.

## [x] The Bedrock: Foundations
- [x] Multi-DType support (u8, i32, f32, f64)—The full spectrum.
- [x] Broadcasting Engine (Zero-Stride Virtual Expansion)—The clever math bit.
- [x] NumPy-style Slicing and Views—Efficiency first.
- [x] Vectorized JS Fallbacks—Because sometimes WASM isn't enough.

## [/] The Heavy Lifting: Ufuncs & Reductions
- [x] `add`, `sub`, `mul`, `div` (Broadcasting enabled)—The bread and butter.
- [x] `sum` (Axis 0 implemented)—Getting the totals.
- [x] `rotate` (The authoritative logic from the simulator)—3D power.
- [ ] Comparison ops (`equal`, `greater`, etc.)—Still on the to-do list.

## [/] The Final Touches: Utilities
- [x] `arange`, `linspace`, `eye`—The basic builders are in.
- [ ] `ones`, `full`—Easy wins, but not done yet.
- [ ] `where`—The decision maker. Still waiting.
