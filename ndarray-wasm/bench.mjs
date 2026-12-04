import { loadVoxelModule, NDArray } from "./ndarray.js";

const mod = await loadVoxelModule(new URL("./build/release.wasm", import.meta.url));

// A 128^3 volume -- 2M voxels, a plausible chunk size for a voxel engine.
const shape = [128, 128, 128];
const size = shape[0] * shape[1] * shape[2];

const wasmArr = mod.zeros(shape);
const jsArr = NDArray.zeros(shape);

// Fill both with the same pseudo-random-ish pattern so results are comparable.
for (let i = 0; i < size; i++) {
    const v = (i * 2654435761) % 256;
    wasmArr.data[i] = v;
    jsArr.data[i] = v;
}

function timeIt(label, fn, iterations = 20) {
    // warmup
    for (let i = 0; i < 3; i++) fn();
    const start = performance.now();
    let result;
    for (let i = 0; i < iterations; i++) result = fn();
    const elapsed = (performance.now() - start) / iterations;
    console.log(`${label}: ${elapsed.toFixed(3)} ms/call  (result: ${result})`);
    return elapsed;
}

console.log(`Volume: ${shape.join("x")} = ${size.toLocaleString()} voxels\n`);

console.log("-- sum() --");
const wasmSumMs = timeIt("  WASM SIMD ", () => wasmArr.sum());
const jsSumMs = timeIt("  JS fallback", () => {
    let total = 0n;
    for (let i = 0; i < size; i++) total += BigInt(jsArr.data[i]);
    return total;
});
console.log(`  speedup: ${(jsSumMs / wasmSumMs).toFixed(1)}x\n`);

console.log("-- countNonZero() --");
const wasmCountMs = timeIt("  WASM SIMD ", () => wasmArr.countNonZero());
const jsCountMs = timeIt("  JS fallback", () => {
    let c = 0;
    for (let i = 0; i < size; i++) if (jsArr.data[i] !== 0) c++;
    return c;
});
console.log(`  speedup: ${(jsCountMs / wasmCountMs).toFixed(1)}x\n`);

console.log("-- max() --");
const wasmMaxMs = timeIt("  WASM SIMD ", () => wasmArr.max());
const jsMaxMs = timeIt("  JS fallback", () => {
    let m = 0;
    for (let i = 0; i < size; i++) if (jsArr.data[i] > m) m = jsArr.data[i];
    return m;
});
console.log(`  speedup: ${(jsMaxMs / wasmMaxMs).toFixed(1)}x\n`);

// Cross-check correctness against each other, not just internally.
const jsSum = (() => { let t = 0n; for (let i = 0; i < size; i++) t += BigInt(jsArr.data[i]); return t; })();
console.log("Cross-check WASM sum === JS sum:", wasmArr.sum() === jsSum);
let jsMax = 0;
for (let i = 0; i < size; i++) if (jsArr.data[i] > jsMax) jsMax = jsArr.data[i];
console.log("Cross-check WASM max === JS max:", wasmArr.max() === jsMax);
