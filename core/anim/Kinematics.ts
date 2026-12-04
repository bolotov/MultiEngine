import { Vector3 } from "../math/Vector3.ts";
import { Matrix4 } from "../math/Matrix4.ts";

/**
 * Segment (Bone): A single bone in a hierarchical skeletal system.
 */
export interface Segment {
  id: string;
  length: number;
  rotation: Vector3; // Local Euler angles
  offset: Vector3;   // Local offset from parent joint
  children: Segment[];

  // Computed values
  localMatrix: Matrix4;
  worldMatrix: Matrix4;

  worldPos: Vector3;
  endPos: Vector3; // World position of the bone tip
}

/**
 * Kinematics engine for hierarchical part animation using Matrix4 transforms.
 */
export class Kinematics {
  /**
   * Recursively updates the world-space matrices and positions of all segments.
   */
  public static updateTransforms(
    segment: Segment,
    parentWorldMatrix: Matrix4
  ): void {
    // 1. Calculate Local Matrix: Translation * Rotation using ZXY order
    const T = new Matrix4().makeTranslation(segment.offset.x, segment.offset.y, segment.offset.z);
    const R = new Matrix4().makeRotationFromZXY(segment.rotation);

    segment.localMatrix = T.multiply(R);

    // 2. Calculate World Matrix: ParentWorld * Local
    segment.worldMatrix = parentWorldMatrix.clone().multiply(segment.localMatrix);

    // 3. Extract World Positions
    // Base of bone is origin transformed by world matrix
    segment.worldPos = segment.worldMatrix.applyToVector3(new Vector3(0, 0, 0));

    // Tip of bone is [0, 0, length] transformed by world matrix (Standard Z-up bone)
    segment.endPos = segment.worldMatrix.applyToVector3(new Vector3(0, 0, segment.length));

    if (isNaN(segment.worldPos.x)) {
        console.error(`[Kinematics] NaN detected in segment ${segment.id}`);
    }

    for (const child of segment.children) {
      this.updateTransforms(child, segment.worldMatrix);
    }
  }
}
