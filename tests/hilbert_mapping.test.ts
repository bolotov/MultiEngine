import { HilbertSystem } from "../core/math/HilbertSystem.ts";
import { assert } from "../deps.ts";

Deno.test("HilbertSystem: 3D Mapping Integrity", () => {
  // 1. Verify that all 64 cells are unique
  const seenIndices = new Set<number>();
  for (let z = 0; z < 4; z++) {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const idx = HilbertSystem.xyzToIndex(x, y, z);
        assert.assert(idx >= 0 && idx < 64, `Index ${idx} out of range [0, 63]`);
        assert.assert(!seenIndices.has(idx), `Duplicate index ${idx} detected at (${x},${y},${z})`);
        seenIndices.add(idx);
      }
    }
  }
  assert.assertEquals(seenIndices.size, 64, "Not all 64 Hilbert indices were generated");

  // 2. Verify Bi-directional consistency
  for (let i = 0; i < 64; i++) {
    const [x, y, z] = HilbertSystem.indexToXYZ(i);
    const backToIdx = HilbertSystem.xyzToIndex(x, y, z);
    assert.assertEquals(backToIdx, i, `Bi-directional mismatch at index ${i}. Got coord (${x},${y},${z}) which maps to ${backToIdx}`);
  }
});

Deno.test("HilbertSystem: Spatial Locality (Neighborhood Check)", () => {
  // Hilbert curves should ensure that neighbors in 1D space are neighbors in 3D space.
  // |d1 - d2| = 1 implies Manhattan distance in 3D is 1.
  for (let i = 0; i < 63; i++) {
    const p1 = HilbertSystem.indexToXYZ(i);
    const p2 = HilbertSystem.indexToXYZ(i + 1);

    const manhattanDist = Math.abs(p1[0] - p2[0]) + Math.abs(p1[1] - p2[1]) + Math.abs(p1[2] - p2[2]);
    assert.assertEquals(manhattanDist, 1, `Hilbert adjacency violated between index ${i} and ${i+1}. Manhattan distance is ${manhattanDist}`);
  }
});
