// @ts-check

/**
 * NDArray backed by WASM linear memory, with SIMD kernels for bulk ops.
 * V2: Multi-DType support, Broadcasting, and NumPy-style API.
 */

/** @typedef {'uint8' | 'u8' | 'uint32' | 'u32' | 'int32' | 'i32' | 'float32' | 'f32' | 'float64' | 'f64'} DType */

const DTYPE_MAP = {
    'uint8':   'uint8',   'u8':  'uint8',
    'uint32':  'uint32',  'u32': 'uint32',
    'int32':   'int32',   'i32': 'int32',
    'float32': 'float32', 'f32': 'float32',
    'float64': 'float64', 'f64': 'float64',
};

const DTYPE_INFO = {
    'uint8':   { constructor: Uint8Array,   itemsize: 1 },
    'uint32':  { constructor: Uint32Array,  itemsize: 4 },
    'int32':   { constructor: Int32Array,   itemsize: 4 },
    'float32': { constructor: Float32Array, itemsize: 4 },
    'float64': { constructor: Float64Array, itemsize: 8 },
};

/**
 * Loads the compiled voxel kernel module and returns a factory bound to it.
 * @param {string | URL} wasmPath
 * @param {WebAssembly.Instance} [existingInstance] - Optional pre-instantiated module
 */
export async function loadVoxelModule(wasmPath, existingInstance) {
    if (existingInstance) {
        return new VoxelModule(existingInstance);
    }

    const bytes = await fetch(wasmPath).then((r) => {
        if (!r.ok) throw new Error(`Failed to load WASM at ${wasmPath}: ${r.statusText}`);
        return r.arrayBuffer();
    });

    const { instance } = await WebAssembly.instantiate(bytes, {
        env: {
            abort: (msg, file, line, col) => {
                throw new Error(`WASM abort at ${file}:${line}:${col}`);
            },
        },
    });

    return new VoxelModule(instance);
}

class VoxelModule {
    /** @param {WebAssembly.Instance} instance */
    constructor(instance) {
        this.exports = /** @type {any} */ (instance.exports);
    }

    get memory() {
        return this.exports.memory;
    }

    allocate(len) {
        return this.exports.allocate(len);
    }

    deallocate(ptr) {
        this.exports.deallocate(ptr);
    }

    /**
     * Allocates a zeroed NDArray whose buffer lives in this module's memory.
     * @param {number[]} shape
     * @param {DType} [dtype='uint8']
     */
    zeros(shape, dtype = 'uint8') {
        const canonical = DTYPE_MAP[dtype] || dtype;
        const info = DTYPE_INFO[canonical];
        if (!info) throw new Error(`Unsupported dtype: ${dtype}`);

        const size = shape.reduce((a, b) => a * b, 1);
        const byteLength = size * info.itemsize;

        // Ensure allocation is aligned to at least itemsize
        const ptr = this.allocate(byteLength);
        const data = new info.constructor(this.memory.buffer, ptr, size);
        data.fill(0);

        return new NDArray(data, shape, { module: this, ptr, dtype: canonical });
    }
}

export class NDArray {
    /**
     * @param {any} data - TypedArray view
     * @param {number[]} shape
     * @param {{offset?: number, strides?: number[], module?: VoxelModule, ptr?: number, dtype?: DType}} [opts={}]
     */
    constructor(data, shape, opts = {}) {
        this.data = data;
        this.shape = shape;
        this.ndim = shape.length;
        this.size = shape.reduce((a, b) => a * b, 1);

        /** @type {DType} */
        this.dtype = opts.dtype || this._inferDType(data);
        this.itemsize = DTYPE_INFO[this.dtype].itemsize;

        /** Offset in elements */
        this.offset = opts.offset || 0;

        if (opts.strides) {
            this.strides = opts.strides;
        } else {
            this.strides = new Array(this.ndim);
            let s = 1;
            for (let i = this.ndim - 1; i >= 0; i--) {
                this.strides[i] = s;
                s *= shape[i];
            }
        }

        // WASM metadata
        this._module = opts.module ?? null;
        this._ptr = opts.ptr ?? null;

        this.isContiguous = this._checkContiguous();
    }

    /** @private */
    _inferDType(data) {
        if (data instanceof Uint8Array) return 'uint8';
        if (data instanceof Uint32Array) return 'uint32';
        if (data instanceof Int32Array) return 'int32';
        if (data instanceof Float32Array) return 'float32';
        if (data instanceof Float64Array) return 'float64';
        return 'uint8';
    }

    /** @private */
    _checkContiguous() {
        let expected = 1;
        for (let i = this.ndim - 1; i >= 0; i--) {
            if (this.strides[i] !== expected) return false;
            expected *= this.shape[i];
        }
        return true;
    }

    /**
     * Element pointer in WASM memory for this view.
     * @private
     */
    _wasmPtr() {
        if (this._module === null || !this.isContiguous) return null;
        return this._ptr + (this.offset * this.itemsize);
    }

    /**
     * Base element pointer in WASM memory (ignoring contiguity).
     * @private
     */
    _wasmBasePtr() {
        return this._module !== null ? this._ptr + (this.offset * this.itemsize) : null;
    }

    /**
     * Creates a new NDArray filled with zeros (non-WASM backed).
     * @param {number[]} shape - The dimensions.
     * @param {DType} [dtype='uint8']
     * @returns {NDArray}
     */
    static zeros(shape, dtype = 'uint8') {
        const canonical = DTYPE_MAP[dtype] || dtype;
        const info = DTYPE_INFO[canonical];
        if (!info) throw new Error(`Unsupported dtype: ${dtype}`);
        const size = shape.reduce((a, b) => a * b, 1);
        return new NDArray(new info.constructor(size), shape, { dtype: canonical });
    }

    /**
     * Zero-copy reshape.
     * @param {number[]} newShape
     * @returns {NDArray}
     */
    reshape(newShape) {
        const newSize = newShape.reduce((a, b) => a * b, 1);
        if (newSize !== this.size) {
            throw new Error(`Cannot reshape array of size ${this.size} into shape ${newShape}`);
        }
        if (!this.isContiguous) {
            throw new Error("Reshape is only supported on contiguous NDArrays");
        }
        return new NDArray(this.data, newShape, {
            offset: this.offset,
            module: this._module,
            ptr: this._ptr,
            dtype: this.dtype
        });
    }

    /**
     * Zero-copy transpose.
     * @param {number[]} [axes]
     * @returns {NDArray}
     */
    transpose(axes) {
        const ndim = this.ndim;
        if (!axes) {
            axes = Array.from({ length: ndim }, (_, i) => ndim - 1 - i);
        }

        const newShape = axes.map(i => this.shape[i]);
        const newStrides = axes.map(i => this.strides[i]);

        return new NDArray(this.data, newShape, {
            offset: this.offset,
            strides: newStrides,
            module: this._module,
            ptr: this._ptr,
            dtype: this.dtype
        });
    }

    _getOffset(indices) {
        let offset = this.offset;
        for (let i = 0; i < this.ndim; i++) {
            if (indices[i] < 0 || indices[i] >= this.shape[i]) return -1;
            offset += indices[i] * this.strides[i];
        }
        return offset;
    }

    get(...indices) {
        const offset = this._getOffset(indices);
        return offset === -1 ? 0 : this.data[offset];
    }

    set(value, ...indices) {
        const offset = this._getOffset(indices);
        if (offset !== -1) {
            this.data[offset] = value;
        }
    }

    /**
     * Returns a 2D view of a 3D array.
     * @param {number} z
     */
    getLayer(z) {
        if (this.ndim !== 3) throw new Error("getLayer only supports 3D arrays");
        const shape2D = [this.shape[1], this.shape[2]];
        const strides2D = [this.strides[1], this.strides[2]];
        const offset = this.offset + z * this.strides[0];

        return new NDArray(this.data, shape2D, {
            offset,
            strides: strides2D,
            module: this._module,
            ptr: this._ptr,
            dtype: this.dtype
        });
    }

    /**
     * Slices the array (zero-copy view).
     * Supports indices, ranges [start, end], and steps [start, end, step].
     * @param {...(number | [number|null, number|null] | [number|null, number|null, number|null])} selections
     * @returns {NDArray}
     */
    slice(...selections) {
        let newOffset = this.offset;
        const newShape = [];
        const newStrides = [];

        for (let i = 0; i < this.ndim; i++) {
            const sel = selections[i];
            const size = this.shape[i];
            const stride = this.strides[i];

            if (sel === undefined || sel === null) {
                // Full axis
                newShape.push(size);
                newStrides.push(stride);
            } else if (typeof sel === 'number') {
                // Single index (reduces dimension)
                let idx = sel < 0 ? size + sel : sel;
                if (idx < 0 || idx >= size) throw new Error(`Index ${sel} out of bounds for axis ${i} with size ${size}`);
                newOffset += idx * stride;
            } else if (Array.isArray(sel)) {
                // Range [start, end] or [start, end, step]
                let [start, end, step] = sel;
                step = step ?? 1;
                if (step === 0) throw new Error("Slice step cannot be zero");

                start = start ?? (step > 0 ? 0 : size - 1);
                end = end ?? (step > 0 ? size : -1);

                if (start < 0) start += size;
                if (end < 0 && sel[1] !== null) end += size;

                const sliceSize = Math.max(0, Math.ceil((end - start) / step));
                newOffset += start * stride;
                newShape.push(sliceSize);
                newStrides.push(step * stride);
            }
        }

        // Handle remaining axes if selections.length < ndim
        for (let i = selections.length; i < this.ndim; i++) {
            newShape.push(this.shape[i]);
            newStrides.push(this.strides[i]);
        }

        return new NDArray(this.data, newShape, {
            offset: newOffset,
            strides: newStrides,
            module: this._module,
            ptr: this._ptr,
            dtype: this.dtype
        });
    }

    copy() {
        const newData = this.data.slice(0);
        return new NDArray(newData, [...this.shape], { dtype: this.dtype });
    }

    /**
     * Fills the buffer with a value.
     */
    fill(value) {
        const ptr = this._wasmPtr();
        if (ptr !== null && this.dtype === 'uint8' && this._module.exports.fillRegion) {
            // WASM kernels are still u8-optimized for now.
            // Generic fill kernels for f32/i32 will be added in Step 2.
            this._module.exports.fillRegion(ptr, this.size, value);
        } else {
            this.data.fill(value, this.offset, this.offset + this.size);
        }
        return this;
    }

    /**
     * Broadcasts the array to a new shape (zero-copy view).
     * @param {number[]} targetShape
     * @returns {NDArray}
     */
    broadcast_to(targetShape) {
        if (targetShape.length < this.ndim) {
            throw new Error("Cannot broadcast to a shape with fewer dimensions");
        }

        const newStrides = new Array(targetShape.length).fill(0);
        const diff = targetShape.length - this.ndim;

        for (let i = this.ndim - 1; i >= 0; i--) {
            const targetDim = targetShape[i + diff];
            const sourceDim = this.shape[i];

            if (sourceDim === targetDim) {
                newStrides[i + diff] = this.strides[i];
            } else if (sourceDim === 1) {
                newStrides[i + diff] = 0; // The "Expert NumPy" zero-stride trick
            } else {
                throw new Error(`Incompatible shapes for broadcasting: ${this.shape} and ${targetShape}`);
            }
        }

        return new NDArray(this.data, targetShape, {
            offset: this.offset,
            strides: newStrides,
            module: this._module,
            ptr: this._ptr,
            dtype: this.dtype
        });
    }

    /**
     * Helper to broadcast multiple arrays to a common shape.
     * @param {NDArray[]} arrays
     * @returns {NDArray[]}
     */
    static broadcast_arrays(...arrays) {
        if (arrays.length === 0) return [];

        let targetShape = arrays[0].shape;
        for (let i = 1; i < arrays.length; i++) {
            targetShape = this._compute_broadcast_shape(targetShape, arrays[i].shape);
        }

        return arrays.map(a => a.broadcast_to(targetShape));
    }

    /** @private */
    static _compute_broadcast_shape(s1, s2) {
        const ndim = Math.max(s1.length, s2.length);
        const res = new Array(ndim);
        for (let i = 0; i < ndim; i++) {
            const d1 = s1[s1.length - 1 - i] ?? 1;
            const d2 = s2[s2.length - 1 - i] ?? 1;
            if (d1 === d2) res[ndim - 1 - i] = d1;
            else if (d1 === 1) res[ndim - 1 - i] = d2;
            else if (d2 === 1) res[ndim - 1 - i] = d1;
            else throw new Error(`Incompatible shapes for broadcasting: ${s1} and ${s2}`);
        }
        return res;
    }

    /**
     * Efficiently assigns data from another NDArray.
     */
    assign(other, targetOffset) {
        if (other.ndim !== this.ndim) {
            throw new Error("NDArray dimension mismatch in assign");
        }

        const [sz, sy, sx] = this.ndim === 3 ? other.shape : [1, 1, other.size];
        const [tz, ty, tx] = this.ndim === 3 ? this.shape : [1, 1, this.size];
        const [oz, oy, ox] = this.ndim === 3 ? targetOffset : [0, 0, targetOffset[0]];

        const startZ = Math.max(0, -oz);
        const endZ = Math.min(sz, tz - oz);
        const startY = Math.max(0, -oy);
        const endY = Math.min(sy, ty - oy);
        const startX = Math.max(0, -ox);
        const endX = Math.min(sx, tx - ox);

        if (endZ <= startZ || endY <= startY || endX <= startX) return;

        const clipSz = endZ - startZ;
        const clipSy = endY - startY;
        const clipSx = endX - startX;

        const rowContiguous = this.strides[this.ndim - 1] === 1 && other.strides[other.ndim - 1] === 1;

        // Tier 1: WASM-to-WASM bulk copy (Only for same DType)
        if (rowContiguous && this.ndim === 3 && this._module !== null &&
            this._module === other._module && this.dtype === other.dtype &&
            this._module.exports.assignRegion && this.dtype === 'uint8') {

            const dstPtr = this._wasmBasePtr();
            const srcPtr = other._wasmBasePtr();
            if (dstPtr !== null && srcPtr !== null) {
                this._module.exports.assignRegion(
                    dstPtr, this.strides[0], this.strides[1],
                    srcPtr, other.strides[0], other.strides[1],
                    oz + startZ, oy + startY, ox + startX,
                    clipSz, clipSy, clipSx
                );
                return;
            }
        }

        // Tier 2: JS row-copy (TypedArray.set)
        if (rowContiguous && this.ndim === 3 && this.dtype === other.dtype) {
            for (let z = 0; z < clipSz; z++) {
                const ozBase = this.offset + (z + oz + startZ) * this.strides[0];
                const szBase = other.offset + (z + startZ) * other.strides[0];
                for (let y = 0; y < clipSy; y++) {
                    const dstStart = ozBase + (y + oy + startY) * this.strides[1] + (ox + startX);
                    const srcStart = szBase + (y + startY) * other.strides[1] + startX;
                    this.data.set(other.data.subarray(srcStart, srcStart + clipSx), dstStart);
                }
            }
            return;
        }

        // Tier 3: Element-wise fallback
        if (this.ndim === 3) {
            for (let z = 0; z < clipSz; z++) {
                for (let y = 0; y < clipSy; y++) {
                    for (let x = 0; x < clipSx; x++) {
                        this.set(other.get(z + startZ, y + startY, x + startX),
                                 oz + startZ + z, oy + startY + y, ox + startX + x);
                    }
                }
            }
        } else {
            for (let i = 0; i < clipSx; i++) {
                this.set(other.get(startX + i), ox + startX + i);
            }
        }
    }

    add(other) {
        return this._binop(other, 'add');
    }

    sub(other) {
        return this._binop(other, 'sub');
    }

    mul(other) {
        return this._binop(other, 'mul');
    }

    div(other) {
        return this._binop(other, 'div');
    }

    equal(other) {
        return this._binop(other, 'eq');
    }

    not_equal(other) {
        return this._binop(other, 'neq');
    }

    greater(other) {
        return this._binop(other, 'gt');
    }

    less(other) {
        return this._binop(other, 'lt');
    }

    logical_and(other) {
        return this._binop(other, 'and');
    }

    logical_or(other) {
        return this._binop(other, 'or');
    }

    /**
     * NumPy-style conditional selection.
     * @param {NDArray} x
     * @param {NDArray} y
     * @returns {NDArray}
     */
    static where(condition, x, y) {
        const [c, ax, ay] = this.broadcast_arrays(condition, x, y);
        const res = NDArray.zeros(c.shape, ax.dtype);

        // Functional element-wise loop
        const it = c._iterator();
        const itX = ax._iterator();
        const itY = ay._iterator();

        for (let i = 0; i < c.size; i++) {
            const condVal = c.data[it.next()];
            const val = condVal ? ax.data[itX.next()] : ay.data[itY.next()];
            res.data[i] = val;
        }
        return res;
    }

    /** @private */
    _iterator() {
        const shape = this.shape;
        const strides = this.strides;
        const ndim = this.ndim;
        const idx = new Array(ndim).fill(0);
        let currentOffset = this.offset;
        let first = true;

        return {
            next: () => {
                if (first) {
                    first = false;
                    return currentOffset;
                }
                for (let i = ndim - 1; i >= 0; i--) {
                    idx[i]++;
                    currentOffset += strides[i];
                    if (idx[i] < shape[i]) return currentOffset;
                    currentOffset -= idx[i] * strides[i];
                    idx[i] = 0;
                }
                return -1;
            }
        };
    }

    /** @private */
    _binop(other, name) {
        const isNum = typeof other === 'number';
        const otherArr = isNum ? null : /** @type {NDArray} */ (other);

        const op = {
            add: (a,b)=>a+b, sub: (a,b)=>a-b, mul: (a,b)=>a*b, div: (a,b)=>a/b,
            eq: (a,b)=>a===b?1:0, neq: (a,b)=>a!==b?1:0,
            gt: (a,b)=>a>b?1:0, lt: (a,b)=>a<b?1:0,
            and: (a,b)=>(a&&b)?1:0, or: (a,b)=>(a||b)?1:0
        }[name];

        if (isNum) {
            for (let i = 0; i < this.size; i++) {
                this.data[this.offset + i] = op(this.data[this.offset + i], other);
            }
            return this;
        }

        // Broadcasting check
        let a = this, b = otherArr;
        if (JSON.stringify(a.shape) !== JSON.stringify(b.shape)) {
            [a, b] = NDArray.broadcast_arrays(a, b);
        }

        const itA = a._iterator();
        const itB = b._iterator();

        for (let i = 0; i < a.size; i++) {
            const offA = itA.next();
            const offB = itB.next();
            a.data[offA] = op(a.data[offA], b.data[offB]);
        }
        return this;
    }

    /**
     * Vectorized rotation using quaternions.
     * @param {NDArray} quaternions - Shape [4]
     */
    rotate(quaternions) {
        if (this.shape[this.ndim - 1] !== 3) {
            throw new Error("Last dimension of array must be 3 (Vector3)");
        }

        const ptr = this._wasmPtr();
        const qPtr = quaternions._wasmPtr();

        // Tier 1: WASM Kernel
        if (ptr !== null && qPtr !== null && quaternions.size === 4 && this.dtype === 'float32') {
            const kernel = this._module.exports.rotate_vectors_f32;
            if (kernel) {
                kernel(ptr, qPtr, this.size / 3);
                return this;
            }
        }

        // Tier 2: Vectorized JS logic (borrowed from math3d.ts)
        const [qx, qy, qz, qw] = quaternions.data.subarray(quaternions.offset, quaternions.offset + 4);
        const data = this.data;
        const n = this.size / 3;

        for (let i = 0; i < n; i++) {
            const idx = this.offset + i * 3;
            const vx = data[idx];
            const vy = data[idx + 1];
            const vz = data[idx + 2];

            const tx = 2.0 * (qy * vz - qz * vy);
            const ty = 2.0 * (qz * vx - qx * vz);
            const tz = 2.0 * (qx * vy - qy * vx);

            data[idx]     = vx + qw * tx + (qy * tz - qz * ty);
            data[idx + 1] = vy + qw * ty + (qz * tx - qx * tz);
            data[idx + 2] = vz + qw * tz + (qx * ty - qy * tx);
        }
        return this;
    }

    /**
     * Reductions.
     * @param {number} [axis]
     */
    sum(axis) {
        if (axis === undefined) {
            const ptr = this._wasmPtr();
            if (ptr !== null) {
                if (this.dtype === 'float32' && this._module.exports.sum_f32) return this._module.exports.sum_f32(ptr, this.size);
                if (this.dtype === 'uint8' && this._module.exports.sumRegion) return this._module.exports.sumRegion(ptr, this.size);
            }
            let total = 0;
            const it = this._iterator();
            for (let i = 0; i < this.size; i++) total += this.data[it.next()];
            return total;
        }

        // Simple axis-wise reduction for 2D/3D (Low Effort Completion)
        if (this.ndim === 3 && axis === 0) {
            const res = NDArray.zeros([this.shape[1], this.shape[2]], this.dtype);
            for (let z = 0; z < this.shape[0]; z++) {
                res.add(this.getLayer(z));
            }
            return res;
        }

        throw new Error(`sum(axis=${axis}) not yet fully implemented for ndim=${this.ndim}`);
    }

    any() {
        const it = this._iterator();
        for (let i = 0; i < this.size; i++) {
            if (this.data[it.next()]) return true;
        }
        return false;
    }

    all() {
        const it = this._iterator();
        for (let i = 0; i < this.size; i++) {
            if (!this.data[it.next()]) return false;
        }
        return true;
    }
}
