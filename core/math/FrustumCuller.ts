import { Camera, Vector3 } from "../types.ts";
import { Matrix4 } from "./Matrix4.ts";
import { ProjectionSystem } from "./ProjectionSystem.ts";

/**
 * FrustumCuller: High-performance visibility testing against camera volume.
 * Used to optimize draw calls and occupancy mask evaluation.
 */
export class FrustumCuller {
  private viewProj: Matrix4;

  constructor(camera: Camera, width: number = 800, height: number = 600) {
    const view = ProjectionSystem.getViewMatrix(camera);
    const proj = ProjectionSystem.getProjectionMatrix(camera, width, height);
    this.viewProj = proj.clone().multiply(view);
  }

  /**
   * Returns true if a point is within the NDC bounds [-1, 1].
   */
  public isPointInFrustum(p: Vector3): boolean {
    const v = [p.x, p.y, p.z, 1];
    const e = this.viewProj.elements;

    const xw = e[0]*v[0] + e[4]*v[1] + e[8]*v[2] + e[12]*v[3];
    const yw = e[1]*v[0] + e[5]*v[1] + e[9]*v[2] + e[13]*v[3];
    const zw = e[2]*v[0] + e[6]*v[1] + e[10]*v[2] + e[14]*v[3];
    const ww = e[3]*v[0] + e[7]*v[1] + e[11]*v[2] + e[15]*v[3];

    if (ww === 0) return false;
    const x = xw / ww, y = yw / ww, z = zw / ww;

    return x >= -1 && x <= 1 && y >= -1 && y <= 1 && z >= 0 && z <= 1;
  }

  /**
   * Returns true if an AABB intersects the frustum.
   */
  public isBoxInFrustum(min: Vector3, max: Vector3): boolean {
    // Check all 8 corners
    const corners = [
      new Vector3(min.x, min.y, min.z), new Vector3(max.x, min.y, min.z),
      new Vector3(min.x, max.y, min.z), new Vector3(max.x, max.y, min.z),
      new Vector3(min.x, min.y, max.z), new Vector3(max.x, min.y, max.z),
      new Vector3(min.x, max.y, max.z), new Vector3(max.x, max.y, max.z)
    ];

    for (const p of corners) {
      if (this.isPointInFrustum(p)) return true;
    }
    return false;
  }
}
