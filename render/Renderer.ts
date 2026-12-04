import { World } from "../core/world/World.ts";
import { Camera } from "../core/types.ts";
import { Registry } from "../core/world/Registry.ts";

import { Vector3 } from "../core/math/Vector3.ts";

/**
 * Strategy interface for all renderers.
 */
export interface Renderer {
  readonly name: string;

  /**
   * Main render call.
   * @param world The world state to visualize.
   * @param camera The camera perspective.
   * @param target The drawing target.
   * @param registry The material and entity registry.
   * @param ghostPos Optional position for a placement ghost.
   */
  render(world: World, camera: Camera, target: any, registry: Registry, ghostPos?: Vector3 | null): void;

  /**
   * Resizes internal buffers if necessary.
   */
  resize(width: number, height: number): void;

  /**
   * Enables or disables debug visualizations.
   */
  setDebug(enabled: boolean): void;

  /**
   * Sets the clipping distance for the renderer.
   */
  setClippingDistance(dist: number): void;

  /**
   * Enables or disables smoothing logic.
   */
  setSmoothing(enabled: boolean): void;
}
