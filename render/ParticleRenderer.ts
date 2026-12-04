import { Camera } from "../core/types.ts";
import { Particle } from "../core/math/ParticleSystem.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";

/**
 * ParticleRenderer: A core utility for projecting and drawing particles
 * across different rendering engines.
 */
export class ParticleRenderer {
  /**
   * Draws particles for Isometric renderers (Pixel and Vector).
   * Implements depth-aware sorting to maintain proper draw order.
   */
  public static drawIso(
    ctx: CanvasRenderingContext2D,
    particles: readonly Particle[],
    camera: Camera,
    width: number,
    height: number
  ): void {
    // 1. Project particles using the Projection system
    const projected = particles
      .map((p) => {
        const proj = ProjectionSystem.project(p.pos, camera, width, height);
        if (!proj) return null;
        return { p, px: proj.x, py: proj.y, depth: proj.depth };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    // 2. Sort by depth (Back-to-Front)
    projected.sort((a, b) => b.depth - a.depth);

    // Dynamic S for particle scaling
    const S = (height / 20) * camera.zoom;

    // 3. Render
    ctx.save();
    for (const item of projected) {
      const { p, px, py } = item;
      const size = p.size * (S / 30); // Normalize to old S=30 scale

      // Basic viewport clipping
      if (px < -10 || px > width + 10 || py < -10 || py > height + 10) continue;

      ctx.globalAlpha = p.ttl / p.maxTtl;
      ctx.fillStyle = p.color;

      if (p.type === "spark") {
        ctx.fillRect(px - size / 2, py - size / 2, size, size);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Draws particles for the Raycast (Perspective) renderer.
   * Uses the fullDepthBuffer to handle occlusion correctly.
   */
  public static drawRaycast(
    ctx: CanvasRenderingContext2D,
    particles: readonly Particle[],
    camera: Camera,
    width: number,
    height: number,
    depthBuffer: Float32Array
  ): void {
    const focalLength = width / 2 / Math.tan(camera.fov / 2);
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const pitchPixels = camera.rotation.x * height;

    const dirX = Math.cos(camera.rotation.y);
    const dirY = Math.sin(camera.rotation.y);
    const planeX = -Math.sin(camera.rotation.y);
    const planeY = Math.cos(camera.rotation.y);

    ctx.save();
    for (const p of particles) {
      const dx = p.pos.x - camera.position.x;
      const dy = p.pos.y - camera.position.y;

      // 1. Transform world to camera space
      const ry = dx * dirX + dy * dirY;
      const rx = dx * planeX + dy * planeY;

      if (ry <= 0.1) continue;

      const screenX = Math.floor(halfWidth + (rx * (focalLength / ry)));
      const screenY = Math.floor(
        halfHeight +
          pitchPixels -
          (p.pos.z - camera.position.z) * (focalLength / ry)
      );

      if (screenX < 0 || screenX >= width || screenY < 0 || screenY >= height)
        continue;

      // 2. Depth Occlusion Check
      const sceneDepth = depthBuffer[screenY * width + screenX];
      if (ry > sceneDepth + 0.1) continue;

      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl);

      const scale = focalLength / ry;
      const size = Math.max(1, p.size * scale * 0.05);

      ctx.fillRect(screenX - size / 2, screenY - size / 2, size, size);
    }
    ctx.restore();
  }
}
