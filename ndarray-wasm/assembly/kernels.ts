// Vectorized math kernels for float32, int32, and uint8.

// ---- Element-wise Arithmetic (f32) ----

export function add_f32(dst: usize, src: usize, len: i32): void {
  let i = 0;
  while (i + 4 <= len) {
    const d = v128.load(dst + i * 4);
    const s = v128.load(src + i * 4);
    v128.store(dst + i * 4, f32x4.add(d, s));
    i += 4;
  }
  while (i < len) {
    const v = load<f32>(dst + i * 4) + load<f32>(src + i * 4);
    store<f32>(dst + i * 4, v);
    i += 1;
  }
}

export function sub_f32(dst: usize, src: usize, len: i32): void {
  let i = 0;
  while (i + 4 <= len) {
    const d = v128.load(dst + i * 4);
    const s = v128.load(src + i * 4);
    v128.store(dst + i * 4, f32x4.sub(d, s));
    i += 4;
  }
  while (i < len) {
    const v = load<f32>(dst + i * 4) - load<f32>(src + i * 4);
    store<f32>(dst + i * 4, v);
    i += 1;
  }
}

export function mul_f32(dst: usize, src: usize, len: i32): void {
  let i = 0;
  while (i + 4 <= len) {
    const d = v128.load(dst + i * 4);
    const s = v128.load(src + i * 4);
    v128.store(dst + i * 4, f32x4.mul(d, s));
    i += 4;
  }
  while (i < len) {
    const v = load<f32>(dst + i * 4) * load<f32>(src + i * 4);
    store<f32>(dst + i * 4, v);
    i += 1;
  }
}

export function div_f32(dst: usize, src: usize, len: i32): void {
  let i = 0;
  while (i + 4 <= len) {
    const d = v128.load(dst + i * 4);
    const s = v128.load(src + i * 4);
    v128.store(dst + i * 4, f32x4.div(d, s));
    i += 4;
  }
  while (i < len) {
    const v = load<f32>(dst + i * 4) / load<f32>(src + i * 4);
    store<f32>(dst + i * 4, v);
    i += 1;
  }
}

// ---- Kinematic Rotation (Core Kernel) ----

/**
 * Rotates N vectors (f32x3) by a single quaternion (f32x4).
 * vectors: ptr to f32 array of shape [N, 3]
 * quat: ptr to f32 array of shape [4] (x, y, z, w)
 */
export function rotate_vectors_f32(vectors: usize, quat: usize, n: i32): void {
  const qx = load<f32>(quat);
  const qy = load<f32>(quat + 4);
  const qz = load<f32>(quat + 8);
  const qw = load<f32>(quat + 12);

  for (let i = 0; i < n; i++) {
    const base = vectors + i * 12;
    const vx = load<f32>(base);
    const vy = load<f32>(base + 4);
    const vz = load<f32>(base + 8);

    // t = 2 * cross(q.xyz, v)
    const tx = 2.0 * (qy * vz - qz * vy);
    const ty = 2.0 * (qz * vx - qx * vz);
    const tz = 2.0 * (qx * vy - qy * vx);

    // v' = v + w * t + cross(q.xyz, t)
    const rx = vx + qw * tx + (qy * tz - qz * ty);
    const ry = vy + qw * ty + (qz * tx - qx * tz);
    const rz = vz + qw * tz + (qx * ty - qy * tx);

    store<f32>(base, rx);
    store<f32>(base + 4, ry);
    store<f32>(base + 8, rz);
  }
}

// ---- Reductions (f32) ----

export function sum_f32(ptr: usize, len: i32): f32 {
  let acc = f32x4.splat(0.0);
  let i = 0;
  while (i + 4 <= len) {
    acc = f32x4.add(acc, v128.load(ptr + i * 4));
    i += 4;
  }
  let total = f32x4.extract_lane(acc, 0) + f32x4.extract_lane(acc, 1) +
              f32x4.extract_lane(acc, 2) + f32x4.extract_lane(acc, 3);
  while (i < len) {
    total += load<f32>(ptr + i * 4);
    i += 1;
  }
  return total;
}
