# NDArray-WASM V2: The Developer's Reference

This is a high-performance, WASM-charged multidimensional array library built for Deno and the browser. Think of it as NumPy's TypeScript-loving cousin.

---

## 1. The Big Ideas

### Memory Philosophy
NDArray isn't just a wrapper for JS arrays. It uses a **strided, views-over-linear-memory** model.
- **WASM-Backed**: Use `module.zeros()` and the data lives in the WebAssembly linear memory—fast and efficient.
- **Standard Heap**: `NDArray.zeros()` gives you a normal `TypedArray` buffer in the JS heap.
- **Zero-Copy Everything**: When you `reshape`, `transpose`, or `getLayer`, we don't copy data. We just hand you a new view (metadata) looking at the same bytes.

### The DTypes (Data Types)
- `'uint8'` (`'u8'`): 1 byte. Perfect for Voxel IDs and masks.
- `'uint32'` (`'u32'`): 4 bytes. Great for bitfields and large counters.
- `'int32'` (`'i32'`): 4 bytes. For when you need integer math or indexing.
- `'float32'` (`'f32'`): 4 bytes. The workhorse for 3D coords and rotations.
- `'float64'` (`'f64'`): 8 bytes. For when precision is everything.

---

## 2. Starting From Scratch (Factories)

### `loadVoxelModule(wasmPath: string): Promise<VoxelModule>`
Loads the WASM binary and gives you back a factory for those fast WASM-backed arrays.

### `VoxelModule.zeros(shape: number[], dtype: DType): NDArray`
Allocates a fresh, zeroed-out array directly in WASM memory.

### `NDArray.zeros(shape: number[], dtype: DType): NDArray`
Creates a zeroed-out array in the standard JS heap.

---

## 3. Pushing Shapes Around

### `array.reshape(newShape: number[]): NDArray`
A new view with a different shape. Note: The array has to be contiguous for this to work.

### `array.transpose(axes?: number[]): NDArray`
Swaps the axes around. No copying involved, just metadata magic.

### `array.broadcast_to(targetShape: number[]): NDArray`
The broadcasting king. Virtually expands size-1 dimensions using zero-strides.

---

## 4. Getting and Setting

### `array.get(...indices: number[]): number`
Grab a single value. Give it the coordinates, get the number.

### `array.set(value: number, ...indices: number[]): void`
Drop a value into a specific spot.

### `array.getLayer(z: number): NDArray`
Quick way to get a 2D view of a slice along the first axis (Axis 0).

---

## 5. The Powerhouses (Ufuncs)
These guys handle broadcasting and scalar math automatically.

### `array.add(other: NDArray | number): NDArray`
Element-wise addition. Changes the array in-place.

### `array.sub(other: NDArray | number): NDArray`
In-place subtraction.

### `array.mul(other: NDArray | number): NDArray`
In-place multiplication.

### `array.div(other: NDArray | number): NDArray`
In-place division.

---

## 6. Making it Smaller (Reductions)

### `array.sum(axis?: number): number | NDArray`
- **Global**: Just a single number—the sum of everything.
- **Axis-wise**: Returns a new, lower-dimensional array. We’ve really tuned this for Axis 0.

---

## 7. The Kinematics Special

### `array.rotate(quaternions: NDArray): NDArray`
Vectorized quaternion rotation. Perfect for moving point clouds in 3D.
- **Input**: An `[N, 3]` array (usually `float32`).
- **Quaternions**: A `[4]` array.
- **The Math**: Optimized Hamilton product using SIMD where possible.

---

## 8. The Utility Belt (`utils.js`)

### `arange(start, stop, step, dtype): NDArray`
Your standard range constructor. Just like NumPy.

### `linspace(start, stop, num, dtype): NDArray`
Give me $X$ numbers evenly spaced between A and B.

### `eye(n, dtype): NDArray`
Creates an identity matrix. Simple, effective.
