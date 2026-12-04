import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wasmBuffer = fs.readFileSync(path.join(__dirname, "build/release.wasm"));

const { instance } = await WebAssembly.instantiate(wasmBuffer, {
  env: {
    abort: (msg, file, line, col) => {
      console.error("abort", msg, file, line, col);
    },
  },
});

const { allocate, deallocate, fillRegion, countNonZero, sumRegion, maxRegion, thresholdMask, memory } = instance.exports;

function view(ptr, len) {
  return new Uint8Array(memory.buffer, ptr, len);
}

let failures = 0;
function check(label, actual, expected) {
  const ok = actual === expected;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}: got ${actual}, expected ${expected}`);
  if (!ok) failures++;
}

// --- Test 1: fillRegion, including non-multiple-of-16 length (remainder path)
{
  const len = 37; // not a multiple of 16, exercises the scalar tail
  const ptr = allocate(len);
  fillRegion(ptr, len, 7);
  const data = view(ptr, len);
  check("fillRegion: all bytes == 7", data.every((b) => b === 7), true);
  deallocate(ptr);
}

// --- Test 2: countNonZero against a known pattern, length not a multiple of 16
{
  const len = 50;
  const ptr = allocate(len);
  const data = view(ptr, len);
  data.fill(0);
  let expectedCount = 0;
  for (let i = 0; i < len; i++) {
    if (i % 3 === 0) {
      data[i] = 42;
      expectedCount++;
    }
  }
  check("countNonZero", countNonZero(ptr, len), expectedCount);
  deallocate(ptr);
}

// --- Test 3: sumRegion, verify against a JS-computed sum, with max-value lanes to check no overflow
{
  const len = 64;
  const ptr = allocate(len);
  const data = view(ptr, len);
  for (let i = 0; i < len; i++) data[i] = 255; // worst case for lane overflow
  let expectedSum = 0n;
  for (let i = 0; i < len; i++) expectedSum += 255n;
  check("sumRegion (all-255, overflow check)", sumRegion(ptr, len), expectedSum);
  deallocate(ptr);
}
{
  const len = 33;
  const ptr = allocate(len);
  const data = view(ptr, len);
  let expectedSum = 0n;
  for (let i = 0; i < len; i++) {
    data[i] = (i * 7) % 256;
    expectedSum += BigInt(data[i]);
  }
  check("sumRegion (mixed values, odd length)", sumRegion(ptr, len), expectedSum);
  deallocate(ptr);
}

// --- Test 4: maxRegion
{
  const len = 40;
  const ptr = allocate(len);
  const data = view(ptr, len);
  data.fill(0);
  data[5] = 12;
  data[39] = 200; // in the scalar tail, since 40 = 2*16 + 8
  check("maxRegion", maxRegion(ptr, len), 200);
  deallocate(ptr);
}

// --- Test 5: thresholdMask
{
  const len = 20;
  const srcPtr = allocate(len);
  const dstPtr = allocate(len);
  const src = view(srcPtr, len);
  for (let i = 0; i < len; i++) src[i] = i * 10; // 0,10,20,...,190
  thresholdMask(srcPtr, dstPtr, len, 100);
  const dst = view(dstPtr, len);
  let ok = true;
  for (let i = 0; i < len; i++) {
    const expected = src[i] >= 100 ? 255 : 0;
    if (dst[i] !== expected) ok = false;
  }
  check("thresholdMask", ok, true);
  deallocate(srcPtr);
  deallocate(dstPtr);
}

console.log(failures === 0 ? "\nAll tests passed." : `\n${failures} test(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
