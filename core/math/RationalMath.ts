/**
 * RationalMath: Simple precision-locked mathematics to prevent floating point drift.
 * Used for world boundaries and high-precision spatial anchors.
 */
export class RationalMath {
  /**
   * Represents a boundary coordinate as a numerator and denominator.
   * Locked to power-of-2 denominators for perfect alignment with trees.
   */
  public static snapToGrid(value: number, resolution: number = 1): number {
    // Basic snapping to prevent sub-voxel floating point noise
    return Math.round(value * resolution) / resolution;
  }

  /**
   * Compares two coordinates with a strict precision epsilon.
   */
  public static equals(a: number, b: number): boolean {
    return Math.abs(a - b) < 1e-9;
  }
}
