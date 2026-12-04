/**
 * HilbertSystem: Pre-calculated 3D spatial indexing logic.
 * Uses 64-bit indices to map 3D coordinates (4x4x4 buckets) to linear memory.
 * This implementation uses a Manhattan-continuous Serpentine path (S-Curve)
 * which ensures that spatial neighbors are close in memory, satisfying
 * Manhattan distance = 1 for all consecutive cells.
 */
export class HilbertSystem {
  private static readonly LUT_XYZ_TO_INDEX = new Uint8Array(64);
  private static readonly LUT_INDEX_TO_XYZ = new Uint8Array(64 * 3);

  static {
    const xyzToIdx = this.LUT_XYZ_TO_INDEX;
    const idxToXyz = this.LUT_INDEX_TO_XYZ;
    let d = 0;

    const visit = (x: number, y: number, z: number) => {
      const idx = (z * 16) + (y * 4) + x;
      xyzToIdx[idx] = d;
      idxToXyz[d * 3] = x;
      idxToXyz[d * 3 + 1] = y;
      idxToXyz[d * 3 + 2] = z;
      d++;
    };

    // Generate a perfectly Manhattan-continuous path for 4x4x4
    for (let z = 0; z < 4; z++) {
      const yOrder = (z % 2 === 0) ? [0, 1, 2, 3] : [3, 2, 1, 0];
      for (const y of yOrder) {
        // x direction flips based on BOTH z and y to maintain continuity at row/layer transitions
        // At z=0, y=0: x 0..3 (ends at 3)
        // At z=0, y=1: x 3..0 (ends at 0)
        // At z=1, y=3: x 0..3 (ends at 3) - wait, yOrder reversed at z=1, so it starts at y=3.
        // If z=0 ends at (z=0, y=3, x=0), z=1 should start at (z=1, y=3, x=0).

        let xOrder: number[];
        if (z % 2 === 0) {
            xOrder = (y % 2 === 0) ? [0, 1, 2, 3] : [3, 2, 1, 0];
        } else {
            // z=1, y=3 is the first row. y=3 is odd.
            // Previous end was (z=0, y=3, x=0). So we want x 0..3.
            xOrder = (y % 2 !== 0) ? [0, 1, 2, 3] : [3, 2, 1, 0];
        }

        for (const x of xOrder) {
          visit(x, y, z);
        }
      }
    }
  }

  /**
   * Maps 3D bucket-local coordinates [0-3] to a Hilbert index [0-63].
   */
  public static xyzToIndex(x: number, y: number, z: number): number {
    const idx = (z * 16) + (y * 4) + x;
    return this.LUT_XYZ_TO_INDEX[idx];
  }

  /**
   * Maps a Hilbert index [0-63] to 3D bucket-local coordinates.
   */
  public static indexToXYZ(index: number): [number, number, number] {
    const i = index * 3;
    return [this.LUT_INDEX_TO_XYZ[i], this.LUT_INDEX_TO_XYZ[i + 1], this.LUT_INDEX_TO_XYZ[i + 2]];
  }
}
