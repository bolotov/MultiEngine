import { Camera } from "../core/types.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";

/**
 * BiologicalRenderer: Shared logic for drawing character rigs across 2D renderers.
 */
export class BiologicalRenderer {
  public static drawHumanoid(
    ctx: CanvasRenderingContext2D,
    rig: any,
    camera: Camera,
    viewWidth: number,
    viewHeight: number,
    zOffset: number = 0
  ): void {
    const drawBone = (seg: any) => {
      // Apply topographical offset if provided (for Smooth Topo mode)
      const p1World = seg.worldPos.clone(); p1World.z += zOffset;
      const p2World = seg.endPos.clone();   p2World.z += zOffset;

      const p1 = ProjectionSystem.project(p1World, camera, viewWidth, viewHeight);
      const p2 = ProjectionSystem.project(p2World, camera, viewWidth, viewHeight);

      if (!p1 || !p2) return;

      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      if (seg.id === "head") {
        ctx.fillStyle = "white";
        // Minimal marker: just a small dot for the head
        ctx.fillRect(p2.x - 2, p2.y - 2, 4, 4);
      }

      for (const child of seg.children) {
        drawBone(child);
      }
    };

    drawBone(rig.root);
  }
}
