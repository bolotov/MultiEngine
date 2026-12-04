# The NDArray-WASM V2 Spec: A NumPy-ish Future

This is the blueprint for a high-performance, multidimensional array library that lives in the browser (or Deno) but thinks like NumPy. The goal? Make moving code between Python and TypeScript as painless as possible.

---

## 1. The Soul of the Data: Memory Model
We’re ditching the usual chaotic JS array structures for a strict **strided, views-over-linear-memory** model.

### 1.1 Multi-DType Support (Our Top Priority)
We need more than just bytes for voxels. To do real physics, we need:
- `f32` (Float32): The workhorse for 3D coordinates and rotations.
- `f64` (Float64): For when you really care about precision in kinematics.
- `i32` (Int32): Keeping our indices and integer coordinates straight.
- `u8` (Uint8): Still the king for dense voxel data.

### 1.2 The NumPy Indexing Promise
"Smart Slicing" is the name of the game. When you slice, you get a **view**, not a copy.
- `array.slice(rangeZ, rangeY, rangeX)`: You get a new NDArray object, but it’s looking at the same WASM memory.
- We’re supporting negative indices and steps—like `::-1` for when you need to flip things around.

---

## 2. The Broadcasting Engine (The Clever Part)
Broadcasting is what makes NumPy feel like magic. We’re pulling it off using **Zero-Stride Virtual Expansion**.

### 2.1 The Rules of the Road
- We compare dimensions from right to left (trailing dimensions first).
- They match if they’re equal, or if one of them is a 1.
- If one array has fewer dimensions, we just prepend 1s until they line up. Standard stuff.

### 2.2 The Broadcasting Toolkit
- `NDArray.broadcast_to(targetShape)`: Returns a view with zero-strides on the expanded dimensions. Fast, light, zero data movement.
- `NDArray.broadcast_arrays(...others)`: Take a bunch of arrays and make them play nice together in a common shape.
- Alignment: Use `expand_dims(axis)` or `reshape(...)` to slot in those size-1 dimensions when you need manual control.

### 2.3 Automatic Ufuncs
You shouldn't have to think about broadcasting. `add`, `multiply`, `greater`—they all check the broadcasting engine first to align everything before the WASM kernel even sees the data.

---

## 3. Universal Functions (Ufuncs)
These are our SIMD-accelerated, vectorized powerhouses.

### 3.1 The Basics (Element-wise)
- The usual suspects: `add`, `subtract`, `multiply`, `divide`, `power`, `mod`.
- And yes, you can just `array.add(5.0)` with a scalar.

### 3.2 The Math Lab (Trig & More)
- `sin`, `cos`, `tan`, `atan2`.
- `exp`, `log`, `log10`, `sqrt`, `abs`.
- Not flashy, but essential for completeness.

### 3.3 Logic & Comparison
- `equal`, `not_equal`, `greater`, `less`, `logical_and`, `logical_or`.
- `where(condition, x, y)`: The ultimate pick-and-choose tool.

---

## 4. Linear Algebra & The "Expert" Kernels
Borrowed straight from our mechanism simulator projects to give us an edge.

### 4.1 Vectors & Matrices
- `dot(a, b)`: Standard dot products.
- `cross(a, b)`: Cross products, tuned specifically for `[N, 3]` shapes.
- `matmul(a, b)`: 4x4 transforms. If you're doing 3D, you're doing these.

### 4.2 The `Core Rotation` Kernel
This is for the heavy lifting.
- `rotate(vectors, quaternions)`: Vectorized quaternion rotation. It can rotate $N$ vectors by $M$ quaternions at once, thanks to broadcasting.
- It’s based on the `rotateVector` math from `math3d.ts`, but way faster.

---

## 5. Shrinking Things Down (Reductions)
Every reduction needs to respect the `axis`.
- `sum(axis)`, `mean(axis)`, `max(axis)`, `min(axis)`.
- `argmin(axis)`, `argmax(axis)`.
- `all()`, `any()` for quick boolean checks.

---

## 6. Building Stuff (Utilities)
- Quick factories: `ones(shape)`, `full(shape, val)`, `eye(n)`.
- Ranges: `arange(start, stop, step)`, `linspace(start, stop, num)`.

---

## 7. The API at a Glance

| Method | What it does | For the NumPy fans |
| :--- | :--- | :--- |
| `reshape` | Changes the shape | `np.reshape` |
| `transpose` | Flips the axes | `np.transpose` / `.T` |
| `view` | Slices the data | `array[selection]` |
| `dot` | Dot product | `np.dot` |
| `sum` | Adds it up | `np.sum` |
| `astype` | Changes the type | `np.astype` |

---

## 8. Strategy for Getting it Done
1. **Unify DTypes**: Rewrite `ndarray.js` to care about the byte size of the `dtype`.
2. **SIMD Templates**: Use AssemblyScript macros (or even raw `.wat` if we have to) to build fast `f32` and `i32` kernels.
3. **Broadcasting Wrapper**: Keep the stride logic in JS so we don't overcomplicate the WASM interface.
