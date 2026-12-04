import { Entity } from "../types.ts";
import { Vector3 } from "../math/Vector3.ts";
import { UserIntents } from "../Input.ts";
import { World } from "../world/World.ts";
import { PhysicsEngine } from "../Physics.ts";
import { Item } from "./Item.ts";
import { Humanoid } from "../anim/Humanoid.ts";

/**
 * Player: Central agent for movement and biological simulation.
 */
export class Player implements Entity {
  public id = "player";
  public position: Vector3 = new Vector3(5, 5, 0.1);
  public rotation: Vector3 = new Vector3(0, 0, 0); // Yaw 0 = North (+Y)
  public scale: Vector3 = new Vector3(1, 1, 1);

  public radius = 0.3;
  public height = 1.8;
  public eyeHeight = 1.5;

  public zBase = 0;
  public isStatic = false;

  public velZ = 0;
  public moveSpeed = 0.12;
  public jumpStrength = 0.2;
  public gravity = 0.01;
  public rotationSensitivity = 0.006;

  public carriedItem: Item | null = null;
  public rig: Humanoid = new Humanoid();
  private lastMoveMag = 0;
  private breathTime = 0;

  constructor(private physics: PhysicsEngine) {}

  public update(dt: number): void {
    this.breathTime += dt;
    const cycleDuration = 4.0;
    const phase = (this.breathTime % cycleDuration) / cycleDuration;
    let bO = phase < 0.4 ? (1-Math.cos((phase/0.4)*Math.PI))/2 : Math.cos(((phase-0.4)/0.6)*Math.PI/2);
    const bA = this.lastMoveMag > 0.05 ? 0.04 : 0.015;
    this.eyeHeight = 1.5 + bO * bA;
    this.rig.update(dt, this.lastMoveMag, this.rotation.y, this.position);
  }

  public handleInput(intents: UserIntents, mouseDelta: { x: number, y: number }, world: World, isIsometric: boolean = false): void {
    if (!isIsometric) {
      // Unified Fix: Standard FPS mouse convention.
      // Mouse Right -> Turn Right (Decrease Yaw in CCW).
      this.rotation.y -= mouseDelta.x * this.rotationSensitivity;
      // Core Fix: Move Mouse UP (neg y) -> Increase Pitch (Look Up).
      this.rotation.x -= mouseDelta.y * this.rotationSensitivity;
      this.rotation.x = Math.max(-1.4, Math.min(1.4, this.rotation.x));
    }

    let dx = 0, dy = 0;
    const speed = intents.run ? this.moveSpeed * 2 : this.moveSpeed;

    if (isIsometric) {
      // Compass-like oriented controls for Isometry (Absolute to Screen)
      // Standard NE view (Yaw 45 deg) mapping:
      // Up-Screen (Numpad 8, W) -> North-West
      if (intents.moveForward || intents.moveUp) { dx -= 1; dy += 1; }
      // Down-Screen (Numpad 2, S) -> South-East
      if (intents.moveBackward || intents.moveDown) { dx += 1; dy -= 1; }
      // Left-Screen (Numpad 6, A) -> South-West
      if (intents.strafeLeft || intents.moveLeft) { dx -= 1; dy -= 1; }
      // Right-Screen (Numpad 4, D) -> North-East
      if (intents.strafeRight || intents.moveRight) { dx += 1; dy += 1; }

      // Axis-aligned Directions (Numpad 7, 9, 1, 3)
      if (intents.moveNW) { dx -= 1; } // West
      if (intents.moveNE) { dy += 1; } // North
      if (intents.moveSW) { dy -= 1; } // South
      if (intents.moveSE) { dx += 1; } // East
    } else {
      // Character-relative controls for FPS view
      const cosR = Math.cos(this.rotation.y), sinR = Math.sin(this.rotation.y);
      // North Basis (+Y Forward):
      if (intents.moveForward)  { dx -= sinR * speed; dy += cosR * speed; }
      if (intents.moveBackward) { dx += sinR * speed; dy -= cosR * speed; }
      if (intents.strafeLeft)   { dx -= cosR * speed; dy -= sinR * speed; }
      if (intents.strafeRight)  { dx += cosR * speed; dy += sinR * speed; }
    }

    const moveMag = Math.sqrt(dx*dx + dy*dy);
    if (moveMag > 0) {
      const finalDx = (dx / moveMag) * speed;
      const finalDy = (dy / moveMag) * speed;

      // Character faces the direction of movement
      // Added PI to fix the "facing opposite direction" bug in Isometry.
      if (isIsometric) this.rotation.y = Math.atan2(dy, dx) + Math.PI / 2;
      this.lastMoveMag = this.lastMoveMag * 0.8 + speed * 0.2;

      const nextPosX = this.position.clone(); nextPosX.x += finalDx;
      if (this.physics.canExistAt(nextPosX, this.radius, this.height, world)) this.position.x += finalDx;
      const nextPosY = this.position.clone(); nextPosY.y += finalDy;
      if (this.physics.canExistAt(nextPosY, this.radius, this.height, world)) this.position.y += finalDy;
    } else {
      this.lastMoveMag = this.lastMoveMag * 0.8;
    }

    const floorZ = this.physics.getFloorZ(this.position.x, this.position.y, this.position.z, this.radius, world);
    if (intents.jump && this.position.z <= floorZ + 0.05) this.velZ = this.jumpStrength;
    if (this.position.z > floorZ || this.velZ > 0) { this.velZ -= this.gravity; this.position.z += this.velZ; }
    if (this.position.z < floorZ) { this.position.z = floorZ; this.velZ = 0; }
  }
}
