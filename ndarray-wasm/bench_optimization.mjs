import { loadVoxelModule, NDArray } from "./ndarray.js";

// Try to load the module, but handle failure if WASM isn't built or compatible
let mod = null;
try {
    mod = await loadVoxelModule(new URL("./build/release.wasm", import.meta.url));
} catch (e) {
    console.warn("WASM module failed to load, benchmarking JS paths only.");
}

const shape = [64, 64, 64]; // 256k voxels
const size = shape[0] * shape[1] * shape[2];

const volA = NDArray.zeros(shape);
const volB = NDArray.zeros(shape);
const volWasm = mod ? mod.zeros(shape) : null;

function timeIt(label, fn, iterations = 50) {
    // warmup
    for (let i = 0; i < 5; i++) fn();
    const start = performance.now();
    for (let i = 0; i < iterations; i++) fn();
    const elapsed = (performance.now() - start) / iterations;
    console.log(`${label.padEnd(30)}: ${elapsed.toFixed(4)} ms/call`);
    return elapsed;
}

console.log(`Volume: ${shape.join("x")} = ${size.toLocaleString()} voxels\n`);

console.log("-- Assignment Performance (Phase 1/2) --");
const subShape = [32, 32, 32];
const subVol = NDArray.zeros(subShape);
subVol.fill(42);

// Force per-element by passing non-contiguous view if we wanted to test fallback,
// but here we want to test the Tier 2 (JS row-copy) gain.
timeIt("Tier 2: JS row-copy (assign)", () => {
    volA.assign(subVol, [16, 16, 16]);
});

if (volWasm) {
    const subWasm = mod.zeros(subShape);
    subWasm.fill(42);
    // Note: this will use the kernel if it exists in the WASM binary
    try {
        timeIt("Tier 1: WASM bulk-copy (assign)", () => {
            volWasm.assign(subWasm, [16, 16, 16]);
        });
    } catch (e) {
        console.log("  WASM assignRegion kernel not available in binary.");
    }
}

console.log("\n-- Ufunc Performance (Saturating Add) --");
timeIt("JS Fallback (saturating add)", () => {
    volA.add(volB);
});

if (volWasm) {
    try {
        timeIt("WASM SIMD (saturating add)", () => {
            volWasm.add(volWasm);
        });
    } catch (e) {
        console.log("  WASM addRegion kernel not available in binary.");
    }
}

console.log("\n-- Reduction Performance (Axis-0 Sum) --");
timeIt("JS Fallback (sum axis=0)", () => {
    volA.sum(0);
});

if (volWasm) {
    try {
        timeIt("WASM SIMD (sum axis=0)", () => {
            volWasm.sum(0);
        });
    } catch (e) {
        console.log("  WASM sumAxis0 kernel not available in binary.");
    }
}
