import { Vector3 } from "./Vector3.ts";

/**
 * GJK (Gilbert-Johnson-Keerthi) Algorithm: High-precision collision detection
 * for arbitrary convex shapes (represented as point clouds / vertices).
 */
export class GJK {
  /**
   * Tests if two convex shapes collide.
   * Functional style: stateless execution.
   */
  public static test(shapeA: Vector3[], shapeB: Vector3[]): boolean {
    let d = new Vector3(1, 0, 0); // Initial search direction

    // First point in Minkowski Difference
    let simplex: Vector3[] = [this.support(shapeA, shapeB, d)];

    // Negate search direction towards origin
    d.copy(simplex[0]).multiplyScalar(-1);

    while (true) {
      const A = this.support(shapeA, shapeB, d);
      if (A.dot(d) < 0) return false; // Origin is outside

      simplex.push(A);

      if (this.doSimplex(simplex, d)) return true;
    }
  }

  /**
   * Support function: finds the point in shapeA - shapeB farthest in direction d.
   */
  private static support(shapeA: Vector3[], shapeB: Vector3[], d: Vector3): Vector3 {
    const p1 = this.getFarthestPointInDirection(shapeA, d);
    const negD = d.clone().multiplyScalar(-1);
    const p2 = this.getFarthestPointInDirection(shapeB, negD);
    return p1.sub(p2);
  }

  private static getFarthestPointInDirection(shape: Vector3[], d: Vector3): Vector3 {
    let maxDot = -Infinity;
    let farthest = shape[0];
    for (const p of shape) {
      const dot = p.dot(d);
      if (dot > maxDot) {
        maxDot = dot;
        farthest = p;
      }
    }
    return farthest.clone();
  }

  /**
   * Main simplex solver logic.
   */
  private static doSimplex(simplex: Vector3[], d: Vector3): boolean {
    switch (simplex.length) {
      case 2: return this.lineSimplex(simplex, d);
      case 3: return this.triangleSimplex(simplex, d);
      case 4: return this.tetrahedronSimplex(simplex, d);
      default: return false;
    }
  }

  private static lineSimplex(simplex: Vector3[], d: Vector3): boolean {
    const [B, A] = simplex;
    const AB = B.clone().sub(A);
    const AO = A.clone().multiplyScalar(-1);

    if (AB.dot(AO) > 0) {
      d.copy(AB.cross(AO).cross(AB));
    } else {
      simplex.splice(0, 1); // Remove B
      d.copy(AO);
    }
    return false;
  }

  private static triangleSimplex(simplex: Vector3[], d: Vector3): boolean {
    const [C, B, A] = simplex;
    const AB = B.clone().sub(A);
    const AC = C.clone().sub(A);
    const AO = A.clone().multiplyScalar(-1);
    const ABC = AB.clone().cross(AC);

    if (ABC.clone().cross(AC).dot(AO) > 0) {
      if (AC.dot(AO) > 0) {
        simplex.splice(1, 1); // Remove B
        d.copy(AC.clone().cross(AO).cross(AC));
      } else {
        simplex.splice(0, 2); // Remove C, B
        return this.lineSimplex([B, A], d);
      }
    } else {
      if (AB.clone().cross(ABC).dot(AO) > 0) {
        simplex.splice(0, 1); // Remove C
        return this.lineSimplex([B, A], d);
      } else {
        if (ABC.dot(AO) > 0) {
          d.copy(ABC);
        } else {
          simplex.splice(0, 1);
          simplex[0] = C;
          simplex[1] = B;
          d.copy(ABC.multiplyScalar(-1));
        }
      }
    }
    return false;
  }

  private static tetrahedronSimplex(simplex: Vector3[], d: Vector3): boolean {
    const [D, C, B, A] = simplex;
    const AB = B.clone().sub(A);
    const AC = C.clone().sub(A);
    const AD = D.clone().sub(A);
    const AO = A.clone().multiplyScalar(-1);
    const ABC = AB.clone().cross(AC);
    const ACD = AC.clone().cross(AD);
    const ADB = AD.clone().cross(AB);

    if (ABC.dot(AO) > 0) {
      simplex.splice(0, 1); // Remove D
      return this.triangleSimplex([C, B, A], d);
    }
    if (ACD.dot(AO) > 0) {
      simplex.splice(2, 1); // Remove B
      return this.triangleSimplex([D, C, A], d);
    }
    if (ADB.dot(AO) > 0) {
      simplex.splice(1, 1); // Remove C
      return this.triangleSimplex([D, B, A], d);
    }
    return true; // Origin is inside tetrahedron
  }
}
