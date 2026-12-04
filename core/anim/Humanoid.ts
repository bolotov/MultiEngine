import { Vector3 } from "../math/Vector3.ts";
import { Matrix4 } from "../math/Matrix4.ts";
import { Segment, Kinematics } from "../anim/Kinematics.ts";

/**
 * Humanoid: A professional skeletal implementation of a character.
 * Uses a Nested Biological Hierarchy (Pelvis-centric).
 */
export class Humanoid {
  public root: Segment; // Pelvis

  public spine: Segment;
  public neck: Segment;
  public head: Segment;

  public legL: Segment;
  public legR: Segment;

  public shoulderL: Segment;
  public shoulderR: Segment;
  public armL: Segment;
  public armR: Segment;

  private walkPhase = 0;

  constructor() {
    // 1. Create Segments (Z-up system)

    // PELVIS: Centered at 0.9 height
    this.root = this.createSegment("pelvis", 0, new Vector3(0, 0, 0.9), new Vector3());

    // LOWER BODY: Pointing strictly DOWN (-Z)
    this.legL = this.createSegment("legL", 0.9, new Vector3(-0.15, 0, 0), new Vector3(Math.PI, 0, 0));
    this.legR = this.createSegment("legR", 0.9, new Vector3(0.15, 0, 0), new Vector3(Math.PI, 0, 0));

    // UPPER BODY: Spine points UP (+Z)
    this.spine = this.createSegment("spine", 0.6, new Vector3(0, 0, 0), new Vector3());

    // Shoulders: Horizontal (Rotation around Y)
    this.shoulderL = this.createSegment("shoulderL", 0.2, new Vector3(0, 0, 0.6), new Vector3(0, -Math.PI/2, 0));
    this.shoulderR = this.createSegment("shoulderR", 0.2, new Vector3(0, 0, 0.6), new Vector3(0, Math.PI/2, 0));

    // Arms: Hanging down from shoulders
    this.armL = this.createSegment("armL", 0.7, new Vector3(0, 0, 0.2), new Vector3(Math.PI/2, 0, 0));
    this.armR = this.createSegment("armR", 0.7, new Vector3(0, 0, 0.2), new Vector3(Math.PI/2, 0, 0));

    this.neck = this.createSegment("neck", 0.1, new Vector3(0, 0, 0.6), new Vector3());
    this.head = this.createSegment("head", 0.2, new Vector3(0, 0, 0.1), new Vector3());

    // 2. Build Hierarchy
    this.root.children = [this.legL, this.legR, this.spine];
    this.spine.children = [this.shoulderL, this.shoulderR, this.neck];
    this.shoulderL.children = [this.armL];
    this.shoulderR.children = [this.armR];
    this.neck.children = [this.head];
  }

  private createSegment(id: string, length: number, offset: Vector3, rotation: Vector3): Segment {
    return {
      id, length, offset, rotation,
      children: [],
      localMatrix: new Matrix4(),
      worldMatrix: new Matrix4(),
      worldPos: new Vector3(),
      endPos: new Vector3()
    };
  }

  /**
   * Updates the animation phase and bone transforms.
   */
  public update(dt: number, velocity: number, yaw: number, worldPos: Vector3): void {
    if (!worldPos) return;

    const baseCadence = 6.0;
    this.walkPhase += dt * baseCadence * Math.min(1.0, velocity * 8);

    const swingAmp = 0.8 * Math.min(1.0, velocity * 8);
    const leftPhase = Math.sin(this.walkPhase);
    const rightPhase = Math.sin(this.walkPhase + Math.PI);

    // 1. ANIMATION LAYER

    // Global Orientation (Yaw around Z)
    const mYaw = new Matrix4().makeRotationZ(yaw);
    this.root.localMatrix = mYaw;

    // Legs swing around local X
    this.legL.rotation.x = Math.PI + leftPhase * swingAmp;
    this.legR.rotation.x = Math.PI + rightPhase * swingAmp;

    // Arms swing opposite
    this.armL.rotation.x = Math.PI/2 - leftPhase * swingAmp * 0.4;
    this.armR.rotation.x = Math.PI/2 - rightPhase * swingAmp * 0.4;

    // Passive breathing/idling
    const breathing = Math.sin(Date.now() / 800) * 0.02;
    this.spine.rotation.x = breathing;
    this.head.rotation.x = -breathing * 2;

    // 2. COMPUTE HIERARCHY
    const parentMatrix = new Matrix4().makeTranslation(worldPos.x, worldPos.y, worldPos.z);

    // Manual root update to ensure worldPos is correct
    this.root.worldMatrix = parentMatrix.clone().multiply(this.root.localMatrix);
    this.root.worldPos = this.root.worldMatrix.applyToVector3(new Vector3(0, 0, 0));
    this.root.endPos = this.root.worldPos.clone();

    for (const child of this.root.children) {
      Kinematics.updateTransforms(child, this.root.worldMatrix);
    }
  }
}
