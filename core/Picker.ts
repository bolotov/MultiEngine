import { World } from "./world/World.ts";
import { Camera } from "./types.ts";
import { Renderer } from "../render/Renderer.ts";
import { UnifiedRayHit } from "../render/RayHit.ts";
import { UniversalPicker } from "./math/UniversalPicker.ts";

/**
 * Picker coordinates with the mathematical foundry to find what
 * the player is currently "looking at".
 */
export class Picker {
  public pick(
    renderer: Renderer,
    world: World,
    camera: Camera,
    screenX: number,
    screenY: number
  ): UnifiedRayHit | null {
    // Unify all picking via UniversalPicker to ensure consistent interaction
    // across Raycast, Iso, and WebGPU.
    return UniversalPicker.pick(
      world,
      camera,
      screenX,
      screenY,
      (renderer as any).width || 800,
      (renderer as any).height || 600,
      (renderer as any).clippingDistance || 40
    );
  }
}
