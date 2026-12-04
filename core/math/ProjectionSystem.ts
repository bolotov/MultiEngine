import { Vector3 } from "./Vector3.ts";
import { Camera, ProjectionType } from "../types.ts";
import { Matrix4 } from "./Matrix4.ts";

export const TRUE_ISOMETRIC_PITCH = -Math.atan(Math.SQRT1_2);

export enum ProjectionStrategy {
  ARCHITECT = 0, // True Isometric (30 deg)
  CLASSIC = 1,   // 2:1 Dimetric (Pixel Art)
  MILITARY = 2,  // 45 deg Planometric
}

/**
 * Handle the 3D -> 2D grunt work.
 */
export class ProjectionSystem {
  public static strategy: ProjectionStrategy = ProjectionStrategy.ARCHITECT;

  /**
   * Projects a world-space position to screen coordinates.
   *
   * @param worldPos The 3D position in the world.
   * @param camera The camera defining the viewpoint.
   * @param width The viewport width.
   * @param height The viewport height.
   * @returns Screen X, Y and depth, or null if clipped.
   */
  public static project(
    worldPos: Vector3,
    camera: Camera,
    width: number,
    height: number
  ): { x: number; y: number; depth: number } | null {
    const view = this.getViewMatrix(camera);
    const proj = this.getProjectionMatrix(camera, width, height);
    const mvp = proj.multiply(view);
    const p = mvp.applyToVector3(worldPos);

    if (p.z < 0 || p.z > 1) return null; // Clipping

    return {
      x: (p.x + 1) * 0.5 * width,
      y: (1 - p.y) * 0.5 * height,
      depth: p.z
    };
  }

  /**
   * Calculates the View matrix.
   */
  public static getViewMatrix(camera: Camera): Matrix4 {
    // Fixed Z-up basis. maps World(X,Y,Z) to View(X, -Z, Y)
    // World Y is North/Forward, World Z is Up.
    const mBase = new Matrix4().set([
      1,  0,  0,  0,
      0,  0, -1,  0,
      0,  1,  0,  0,
      0,  0,  0,  1
    ]);

    // Pitch around X, Yaw around Z.
    const pitch = -camera.rotation.x;

    return new Matrix4()
      .makeRotationX(pitch)
      .multiply(mBase)
      .multiply(new Matrix4().makeRotationZ(-camera.rotation.y))
      .multiply(
        new Matrix4().makeTranslation(
          -camera.position.x,
          -camera.position.y,
          -camera.position.z
        )
      );
  }

  /**
   * Calculates the Projection matrix (Perspective or Orthographic).
   */
  public static getProjectionMatrix(
    camera: Camera,
    width: number,
    height: number
  ): Matrix4 {
    const proj = new Matrix4();
    const aspect = width / height;

    if (camera.projection === ProjectionType.Perspective) {
      proj.makePerspective(camera.fov, aspect, 0.1, 2000.0);
    } else {
      // Orthographic projection for Isometric view
      // Adjusted 'd' to match original S=30 visual scale at zoom 1.
      const d = 40 / camera.zoom;
      proj.makeOrthographic(-d * aspect, d * aspect, d, -d, 0.1, 5000.0);
    }
    return proj;
  }
}
