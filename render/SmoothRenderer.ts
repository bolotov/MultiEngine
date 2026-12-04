import { World } from "../core/world/World.ts";
import { Camera, Vector3 } from "../core/types.ts";
import { Renderer } from "./Renderer.ts";
import { Registry } from "../core/world/Registry.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";
import { BiologicalRenderer } from "./BiologicalRenderer.ts";
import { ParticleRenderer } from "./ParticleRenderer.ts";
import { SmoothingTool } from "../core/math/SmoothingTool.ts";

/**
 * Architect Renderer (Smooth Topo)
 *
 * Renders the voxel world as a continuous, smoothed topographical surface.
 * This strategy eliminates the "Voxel Staircase" visual artifact, making
 * it ideal for biological or organic architectural visualizations.
 */
export class SmoothRenderer implements Renderer {
  public readonly name = "Architect (Smooth Topo)";
  private width = 800;
  private height = 600;

  // Reusable heightmap buffer
  private smoothedHeights: Float32Array = new Float32Array(0);

  /**
   * Resizes internal viewport dimensions.
   */
  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  public setClippingDistance(_dist: number): void {}

  public setSmoothing(_enabled: boolean): void {}

  public setDebug(_enabled: boolean): void {}

  /**
   * Renders the world as a smoothed topographical mesh.
   */
  public render(
    world: World,
    camera: Camera,
    ctx: CanvasRenderingContext2D,
    registry: Registry,
    ghostPos?: Vector3 | null
  ): void {
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Extract and Smooth Heightmap (Only for materials marked as isSmooth)
    this.smoothedHeights = SmoothingTool.getSmoothedHeights(world, registry, "5x5");

    // 2. Render Mesh Surface
    this.renderTopographicalSurface(ctx, world, camera);

    // 3. Render Humanoid Rig (Bilinearly Anchored to Surface)
    this.renderEntities(ctx, world, camera);

    // 4. Draw Particles
    ParticleRenderer.drawIso(
      ctx,
      world.particles.getActiveParticles(),
      camera,
      this.width,
      this.height
    );
  }

  private renderTopographicalSurface(
    ctx: CanvasRenderingContext2D,
    world: World,
    camera: Camera
  ): void {
    for (let y = 1; y < world.depth - 2; y++) {
      for (let x = 1; x < world.width - 2; x++) {
        const h00 = this.smoothedHeights[y * world.width + x];
        const h10 = this.smoothedHeights[y * world.width + (x + 1)];
        const h01 = this.smoothedHeights[(y + 1) * world.width + x];
        const h11 = this.smoothedHeights[(y + 1) * world.width + (x + 1)];

        if (h00 <= 0.1 && h10 <= 0.1 && h01 <= 0.1 && h11 <= 0.1) continue;

        const p00 = ProjectionSystem.project(
          new Vector3(x, y, h00),
          camera,
          this.width,
          this.height
        );
        const p10 = ProjectionSystem.project(
          new Vector3(x + 1, y, h10),
          camera,
          this.width,
          this.height
        );
        const p11 = ProjectionSystem.project(
          new Vector3(x + 1, y + 1, h11),
          camera,
          this.width,
          this.height
        );
        const p01 = ProjectionSystem.project(
          new Vector3(x, y + 1, h01),
          camera,
          this.width,
          this.height
        );

        if (!p00 || !p10 || !p11 || !p01) continue;

        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();

        const slope = Math.abs(h10 - h00) + Math.abs(h01 - h00);
        const shade = Math.max(0, 160 - slope * 30);
        ctx.fillStyle = `rgb(${shade}, ${shade + 10}, ${shade + 50})`;
        ctx.fill();

        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }

  private renderEntities(
    ctx: CanvasRenderingContext2D,
    world: World,
    camera: Camera
  ): void {
    const player = world.entities.get("player");
    if (player && (player as any).rig) {
      const px = player.position.x;
      const py = player.position.y;
      const groundH = SmoothingTool.sampleHeight(
        px,
        py,
        this.smoothedHeights,
        world.width
      );

      const zOffset = groundH - player.position.z;
      BiologicalRenderer.drawHumanoid(
        ctx,
        (player as any).rig,
        camera,
        this.width,
        this.height,
        zOffset
      );
    }
  }
}
