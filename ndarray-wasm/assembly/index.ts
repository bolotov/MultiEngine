export * from "./kernels";

// ---- Allocation -------------------------------------------------------
export function allocate(len: i32): usize {
  return heap.alloc(len);
}

export function deallocate(ptr: usize): void {
  heap.free(ptr);
}

// ---- Fill (bulk, SIMD) --------------------------------------------------
export function fillRegion(ptr: usize, len: i32, value: u8): void {
  const v = i8x16.splat(value as i8);
  let i = 0;
  while (i + 16 <= len) {
    v128.store(ptr + i, v);
    i += 16;
  }
  while (i < len) {
    store<u8>(ptr + i, value);
    i += 1;
  }
}

// ---- Count non-zero (non-air) voxels, SIMD -------------------------------
export function countNonZero(ptr: usize, len: i32): i32 {
  const zero = i8x16.splat(0);
  let acc: i32 = 0;
  let i = 0;
  while (i + 16 <= len) {
    const chunk = v128.load(ptr + i);
    const mask = i8x16.ne(chunk, zero);
    const bitmask = i8x16.bitmask(mask);
    acc += popcnt<i32>(bitmask);
    i += 16;
  }
  while (i < len) {
    if (load<u8>(ptr + i) != 0) acc += 1;
    i += 1;
  }
  return acc;
}

// ---- Sum (u8 voxels widened to u64), SIMD --------------------------------
export function sumRegion(ptr: usize, len: i32): u64 {
  let acc: u64 = 0;
  let i = 0;
  while (i + 16 <= len) {
    const chunk = v128.load(ptr + i);
    acc += i8x16.extract_lane_u(chunk, 0) as u64;
    acc += i8x16.extract_lane_u(chunk, 1) as u64;
    acc += i8x16.extract_lane_u(chunk, 2) as u64;
    acc += i8x16.extract_lane_u(chunk, 3) as u64;
    acc += i8x16.extract_lane_u(chunk, 4) as u64;
    acc += i8x16.extract_lane_u(chunk, 5) as u64;
    acc += i8x16.extract_lane_u(chunk, 6) as u64;
    acc += i8x16.extract_lane_u(chunk, 7) as u64;
    acc += i8x16.extract_lane_u(chunk, 8) as u64;
    acc += i8x16.extract_lane_u(chunk, 9) as u64;
    acc += i8x16.extract_lane_u(chunk, 10) as u64;
    acc += i8x16.extract_lane_u(chunk, 11) as u64;
    acc += i8x16.extract_lane_u(chunk, 12) as u64;
    acc += i8x16.extract_lane_u(chunk, 13) as u64;
    acc += i8x16.extract_lane_u(chunk, 14) as u64;
    acc += i8x16.extract_lane_u(chunk, 15) as u64;
    i += 16;
  }
  while (i < len) {
    acc += load<u8>(ptr + i) as u64;
    i += 1;
  }
  return acc;
}

// ---- Max, SIMD ------------------------------------------------------------
export function maxRegion(ptr: usize, len: i32): u8 {
  if (len <= 0) return 0;
  let i = 0;
  let vmax = i8x16.splat(0);
  while (i + 16 <= len) {
    const chunk = v128.load(ptr + i);
    vmax = i8x16.max_u(vmax, chunk);
    i += 16;
  }
  let result: u8 = 0;
  for (let lane = 0; lane < 16; lane++) {
    const v = i8x16.extract_lane_u(vmax, lane);
    if (v > result) result = v;
  }
  while (i < len) {
    const v = load<u8>(ptr + i);
    if (v > result) result = v;
    i += 1;
  }
  return result;
}

// ---- Strided 3D region assign (bulk memmove) ------------------------------
export function assignRegion(
  dstPtr: usize, dstStrideZ: i32, dstStrideY: i32,
  srcPtr: usize, srcStrideZ: i32, srcStrideY: i32,
  oz: i32, oy: i32, ox: i32,
  sz: i32, sy: i32, sx: i32
): void {
  for (let z = 0; z < sz; z++) {
    const srcZ = srcPtr + (z * srcStrideZ);
    const dstZ = dstPtr + ((oz + z) * dstStrideZ);
    for (let y = 0; y < sy; y++) {
      const srcRow = srcZ + (y * srcStrideY);
      const dstRow = dstZ + ((oy + y) * dstStrideY) + ox;
      memory.copy(dstRow, srcRow, sx);
    }
  }
}

// ---- Saturating Add (bulk, SIMD) ------------------------------------------
export function addRegion(dstPtr: usize, srcPtr: usize, len: i32): void {
  let i = 0;
  while (i + 16 <= len) {
    const d = v128.load(dstPtr + i);
    const s = v128.load(srcPtr + i);
    v128.store(dstPtr + i, i8x16.add_sat_u(d, s));
    i += 16;
  }
  while (i < len) {
    const d = load<u8>(dstPtr + i);
    const s = load<u8>(srcPtr + i);
    const sum = (d as u16) + (s as u16);
    store<u8>(dstPtr + i, sum > 255 ? 255 : (sum as u8));
    i += 1;
  }
}

// ---- Saturating Subtract (bulk, SIMD) -------------------------------------
export function subRegion(dstPtr: usize, srcPtr: usize, len: i32): void {
  let i = 0;
  while (i + 16 <= len) {
    const d = v128.load(dstPtr + i);
    const s = v128.load(srcPtr + i);
    v128.store(dstPtr + i, i8x16.sub_sat_u(d, s));
    i += 16;
  }
  while (i < len) {
    const d = load<u8>(dstPtr + i);
    const s = load<u8>(srcPtr + i);
    store<u8>(dstPtr + i, d < s ? 0 : d - s);
    i += 1;
  }
}

// ---- Axis-0 Reduction (Heightmap generation, SIMD) -----------------------
// Sums layers of [sz, sy, sx] volume into a [sy, sx] U32 buffer.
export function sumAxis0(volPtr: usize, dstPtr: usize, sz: i32, sy: i32, sx: i32): void {
  const layerSize = sy * sx;
  // Initialize destination with zeros
  for (let i = 0; i < layerSize; i++) {
    store<u32>(dstPtr + i * 4, 0);
  }

  for (let z = 0; z < sz; z++) {
    const srcLayer = volPtr + (z * layerSize);
    let i = 0;
    while (i + 16 <= layerSize) {
      const chunk = v128.load(srcLayer + i);
      for (let lane = 0; lane < 16; lane++) {
        const val = i8x16.extract_lane_u(chunk, lane) as u32;
        const idx = i + lane;
        const current = load<u32>(dstPtr + idx * 4);
        store<u32>(dstPtr + idx * 4, current + val);
      }
      i += 16;
    }
    while (i < layerSize) {
      const val = load<u8>(srcLayer + i) as u32;
      const current = load<u32>(dstPtr + i * 4);
      store<u32>(dstPtr + i * 4, current + val);
      i += 1;
    }
  }
}

// ---- Threshold Mask (bulk, SIMD) -------------------------------------------
export function thresholdMask(srcPtr: usize, dstPtr: usize, len: i32, threshold: u8): void {
  const t = i8x16.splat(threshold as i8);
  let i = 0;
  while (i + 16 <= len) {
    const chunk = v128.load(srcPtr + i);
    const mask = i8x16.ge_u(chunk, t);
    v128.store(dstPtr + i, mask);
    i += 16;
  }
  while (i < len) {
    store<u8>(dstPtr + i, load<u8>(srcPtr + i) >= threshold ? 255 : 0);
    i += 1;
  }
}
