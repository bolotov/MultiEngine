import { assertEquals, assertThrows } from "https://deno.land/std/testing/asserts.ts";
import { NDArray } from "../../ndarray-wrapper.js";

Deno.test("NDArray: Reshape (zero-copy)", () => {
    const arr = NDArray.zeros([2, 2, 2]);
    arr.set(42, 0, 1, 1); // Flat index 3

    const reshaped = arr.reshape([1, 8]);
    assertEquals(reshaped.get(0, 3), 42);

    // Check shared memory
    reshaped.set(99, 0, 0);
    assertEquals(arr.get(0, 0, 0), 99);
});

Deno.test("NDArray: Transpose (zero-copy)", () => {
    const arr = NDArray.zeros([2, 3, 4]);
    arr.set(7, 1, 2, 3); // z=1, y=2, x=3

    // Reverse axes: [x, y, z] -> shape [4, 3, 2]
    const transposed = arr.transpose();
    assertEquals(transposed.shape, [4, 3, 2]);
    assertEquals(transposed.get(3, 2, 1), 7);

    // Verify contiguity is false
    assertEquals(transposed.isContiguous, false);
});

Deno.test("NDArray: Saturating Add (JS fallback)", () => {
    const a = NDArray.zeros([2, 2, 2]);
    const b = NDArray.zeros([2, 2, 2]);

    a.fill(200);
    b.fill(100);

    a.add(b);
    assertEquals(a.get(0, 0, 0), 255);
});

Deno.test("NDArray: Saturating Sub (JS fallback)", () => {
    const a = NDArray.zeros([2, 2, 2]);
    const b = NDArray.zeros([2, 2, 2]);

    a.fill(50);
    b.fill(100);

    a.sub(b);
    assertEquals(a.get(0, 0, 0), 0);
});

Deno.test("NDArray: Axis-0 Sum (JS fallback)", () => {
    const arr = NDArray.zeros([3, 2, 2]);
    // Set cell (z, y, x) = z
    for (let z = 0; z < 3; z++) {
        for (let y = 0; y < 2; y++) {
            for (let x = 0; x < 2; x++) {
                arr.set(z, z, y, x);
            }
        }
    }

    const heightmap = arr.sum(0);
    assertEquals(heightmap.shape, [2, 2]);
    // Sum should be 0 + 1 + 2 = 3
    assertEquals(heightmap.get(0, 0), 3);
    assertEquals(heightmap.get(1, 1), 3);
});

Deno.test("NDArray: Assignment with clipping", () => {
    const volume = NDArray.zeros([5, 5, 5]);
    const cube = NDArray.zeros([3, 3, 3]);
    cube.fill(1);

    // Assign at offset [-1, -1, -1]
    volume.assign(cube, [-1, -1, -1]);

    assertEquals(volume.get(0, 0, 0), 1);
    assertEquals(volume.get(2, 2, 2), 0); // Out of cube overlap range (cube is 3x3x3, offset -1 means it occupies [0,1] in volume)

    // Wait, overlap range:
    // Source index 1 maps to volume index 0 (-1 + 1)
    // Source index 2 maps to volume index 1 (-1 + 2)
    // Source index 0 is clipped.
    // So volume[0,0,0] is source[1,1,1] = 1.
    // volume[1,1,1] is source[2,2,2] = 1.
    // volume[2,2,2] should be 0.
    assertEquals(volume.get(1, 1, 1), 1);
    assertEquals(volume.get(2, 2, 2), 0);
});
