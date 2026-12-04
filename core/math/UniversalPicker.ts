import { World } from "../world/World.ts";
import { Camera } from "../types.ts";
import { UnifiedRayHit } from "../../render/RayHit.ts";
import { Vector3 } from "./Vector3.ts";
import { ProjectionSystem } from "./ProjectionSystem.ts";
import { CollisionFoundry } from "./CollisionFoundry.ts";

/**
 * UniversalPicker: Mathematical utility for finding objects in the 3D world
 * independent of the active rendering backend.
 */
export class UniversalPicker {
  public static pick(
    world: World,
    camera: Camera,
    screenX: number,
    screenY: number,
    viewWidth: number,
    viewHeight: number,
    clippingDistance: number = 40
  ): UnifiedRayHit | null {
    // 1. Generate World-Space Ray
    const uvX = (2 * screenX / viewWidth - 1);
    const uvY = -(2 * screenY / viewHeight - 1); // Flip Y for screen to NDC

    const viewMatrix = ProjectionSystem.getViewMatrix(camera);
    const invView = viewMatrix.getInverse();

    const projMatrix = ProjectionSystem.getProjectionMatrix(camera, viewWidth, viewHeight);
    const invProj = projMatrix.getInverse();

    const targetNDC = new Vector3(uvX, uvY, 1.0);
    const targetWorld = invView.applyToVector3(invProj.applyToVector3(targetNDC));
    const rayOrigin = new Vector3(camera.position.x, camera.position.y, camera.position.z);
    const rayDir = targetWorld.clone().sub(rayOrigin).normalize();

    // 2. Delegate to the Collision Foundry
    return CollisionFoundry.castRay(rayOrigin, rayDir, world, clippingDistance);
  }
}
