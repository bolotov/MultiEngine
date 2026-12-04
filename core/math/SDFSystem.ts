import { Vector3 } from "./Vector3.ts";

/**
 * SDFSystem: Analytical Signed Distance Fields for perfect curves.
 */
export class SDFSystem {
  /**
   * Signed distance to a sphere.
   */
  public static sphere(p: Vector3, center: Vector3, radius: number): number {
    return p.distanceTo(center) - radius;
  }

  /**
   * Signed distance to a box.
   */
  public static box(p: Vector3, center: Vector3, b: Vector3): number {
    const q = new Vector3(
      Math.abs(p.x - center.x) - b.x,
      Math.abs(p.y - center.y) - b.y,
      Math.abs(p.z - center.z) - b.z
    );

    const v1 = new Vector3(Math.max(q.x, 0), Math.max(q.y, 0), Math.max(q.z, 0)).length();
    const v2 = Math.min(Math.max(q.x, Math.max(q.y, q.z)), 0);
    return v1 + v2;
  }

  /**
   * Boolean Union (CSG)
   */
  public static union(d1: number, d2: number): number {
    return Math.min(d1, d2);
  }

  /**
   * Boolean Subtraction (CSG)
   */
  public static subtract(d1: number, d2: number): number {
    return Math.max(d1, -d2);
  }

  /**
   * Smooth Minimum (Organic blending)
   */
  public static smoothMin(d1: number, d2: number, k: number): number {
    const h = Math.max(k - Math.abs(d1 - d2), 0.0) / k;
    return Math.min(d1, d2) - h * h * k * (1.0 / 4.0);
  }
}
