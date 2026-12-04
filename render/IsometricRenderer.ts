import { World } from "../core/world/World.ts";
import { Camera, Vector3 } from "../core/types.ts";
import { Renderer } from "./Renderer.ts";
import { SpatialQuery, FaceDirection } from "../core/world/SpatialQuery.ts";
import { Registry } from "../core/world/Registry.ts";
import { ParticleRenderer } from "./ParticleRenderer.ts";
import { BiologicalRenderer } from "./BiologicalRenderer.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";
import { Color } from "../common/Color.ts";
import { DitherTool } from "../core/math/DitherTool.ts";

import { FrustumCuller } from "../core/math/FrustumCuller.ts";

/**
 * Solid isometric renderer. Handles both pixel-locked and vector styles.
 */
export class IsometricRenderer implements Renderer {
  constructor(public readonly name: string = "Isometric") {}

  public width = 800;
  public height = 600;
  public clippingDistance = 500;
  public debugMode = false;
  public isSmooth = false;
  public isDithered = true;

  private frustumCuller: FrustumCuller | null = null;
  private readonly EPSILON = 1e-6;

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  public setClippingDistance(dist: number): void {
    this.clippingDistance = dist;
  }

  public setSmoothing(enabled: boolean): void {
    this.isSmooth = enabled;
  }

  public setDebug(enabled: boolean): void {
    this.debugMode = enabled;
  }

  public render(
    world: World,
    camera: Camera,
    ctx: CanvasRenderingContext2D,
    registry: Registry,
    ghostPos?: Vector3 | null
  ): void {
    ctx.clearRect(0, 0, this.width, this.height);

    const entityMap = this.groupEntitiesByPosition(world);

    // 1. Calculate Traversal Order from View Vector
    // To ensure a correct Painter's Algorithm (Back-to-Front), we must
    // start our loops at the corner of the world that is FARTHEST from
    // the camera's look direction.
    const yaw = camera.rotation.y;
    const pitch = camera.rotation.x;

    const forwardX = -Math.sin(yaw) * Math.cos(pitch);
    const forwardY = Math.cos(yaw) * Math.cos(pitch);
    const forwardZ = Math.sin(pitch);

    // If we are looking along the positive axis, the farthest coordinate
    // is at the maximum extent. If looking negative, it's at zero.
    const xStep = forwardX >= 0 ? -1 : 1;
    const yStep = forwardY >= 0 ? -1 : 1;
    const zStep = forwardZ >= 0 ? -1 : 1;

    const xStart = xStep === 1 ? 0 : world.width - 1;
    const xEnd = xStep === 1 ? world.width : -1;
    const yStart = yStep === 1 ? 0 : world.depth - 1;
    const yEnd = yStep === 1 ? world.depth : -1;
    const zStart = zStep === 1 ? 0 : world.heightLayers - 1;
    const zEnd = zStep === 1 ? world.heightLayers : -1;

    const vertexCache = new Map<string, { x: number, y: number, depth: number } | null>();
    const getV = (vx: number, vy: number, vz: number) => {
      const key = `${vx},${vy},${vz}`;
      if (vertexCache.has(key)) return vertexCache.get(key);
      const p = ProjectionSystem.project(new Vector3(vx, vy, vz), camera, this.width, this.height);
      vertexCache.set(key, p);
      return p;
    };

    // Z must be the outermost loop to ensure vertical stacking consistency
    for (let z = zStart; z !== zEnd; z += zStep) {
      for (let y = yStart; y !== yEnd; y += yStep) {
        for (let x = xStart; x !== xEnd; x += xStep) {
          const columnMask = world.occupancyMask.get(y, x);
          const key = `${x},${y},${z}`;
          const atPos = entityMap.get(key);

          if (!(columnMask & (1 << z))) {
             if (atPos) {
               atPos.sort((a, b) => {
                 const da = ProjectionSystem.project(a.position, camera, this.width, this.height)?.depth || 0;
                 const db = ProjectionSystem.project(b.position, camera, this.width, this.height)?.depth || 0;
                 return db - da;
               });
               atPos.forEach((entity) => this.drawEntity(ctx, entity, camera));
             }
             continue;
          }

          const voxelId = world.getVoxel(x, y, z);
          if (voxelId !== 0 && !SpatialQuery.isFullyObscured(world, x, y, z)) {
            const faces = SpatialQuery.getExposedFaces(world, x, y, z);
            const v = [
               getV(x, y, z), getV(x+1, y, z), getV(x, y+1, z), getV(x+1, y+1, z),
               getV(x, y, z+1), getV(x+1, y, z+1), getV(x, y+1, z+1), getV(x+1, y+1, z+1)
            ];

            if (v.every(p => p !== null)) {
              const draw = (indices: number[], type: string, faceDir: number) => {
                const facePts = indices.map((i) => v[i]!);
                const area = this.calculateArea(facePts);
                if (area > this.EPSILON) {
                  ctx.fillStyle = this.debugMode ? this.getDebugColor(faceDir) : this.getShadedColor(voxelId, type, registry, x, y, z, world);

                  // Selective smoothing: material property can force smoothing
                  const material = registry.getMaterial(voxelId);
                  const smoothFace = this.isSmooth || material.isSmooth;

                  this.renderPolygon(ctx, facePts, !!smoothFace);
                  if (this.debugMode) this.drawNormal(ctx, x, y, z, faceDir, camera);
                }
              };

              if (faces & FaceDirection.NZ) draw([0, 1, 3, 2], "bottom", FaceDirection.NZ);
              if (faces & FaceDirection.PZ) draw([4, 6, 7, 5], "top", FaceDirection.PZ);
              if (faces & FaceDirection.NX) draw([0, 2, 6, 4], "left", FaceDirection.NX);
              if (faces & FaceDirection.PX) draw([1, 5, 7, 3], "right", FaceDirection.PX);
              if (faces & FaceDirection.NY) draw([0, 4, 5, 1], "front", FaceDirection.NY);
              if (faces & FaceDirection.PY) draw([2, 3, 7, 6], "back", FaceDirection.PY);

              if (this.debugMode) {
                ctx.fillStyle = "#ffff00";
                ctx.font = "bold 10px monospace";
                v.forEach((p, i) => {
                  if (p) ctx.fillText(i.toString(), p.x + 2, p.y - 2);
                });
              }
            }
          }

          if (atPos) {
            atPos.sort((a, b) => {
               const da = ProjectionSystem.project(a.position, camera, this.width, this.height)?.depth || 0;
               const db = ProjectionSystem.project(b.position, camera, this.width, this.height)?.depth || 0;
               return db - da;
            });
            atPos.forEach((entity) => this.drawEntity(ctx, entity, camera));
          }
        }
      }
    }

    ParticleRenderer.drawIso(ctx, world.particles.getActiveParticles(), camera, this.width, this.height);

    if (ghostPos) {
      this.drawGhost(ctx, ghostPos, camera);
    }

    if (this.isDithered) {
      this.applyScreenspaceDither(ctx);
    }
  }

  private applyScreenspaceDither(ctx: CanvasRenderingContext2D): void {
    if (!ctx.getImageData) return;
    const imageData = ctx.getImageData(0, 0, this.width, this.height);
    const data = imageData.data;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const idx = (y * this.width + x) * 4;
        // Skip fully transparent pixels
        if (data[idx + 3] === 0) continue;

        const [r, g, b] = DitherTool.ditherPixel(data[idx], data[idx + 1], data[idx + 2], x, y, 0.05);
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  private drawGhost(ctx: CanvasRenderingContext2D, pos: Vector3, camera: Camera): void {
    const x = pos.x, y = pos.y, z = pos.z;
    const v = [
      ProjectionSystem.project(new Vector3(x, y, z), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x + 1, y, z), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x, y + 1, z), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x + 1, y + 1, z), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x, y, z + 1), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x + 1, y, z + 1), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x, y + 1, z + 1), camera, this.width, this.height),
      ProjectionSystem.project(new Vector3(x + 1, y + 1, z + 1), camera, this.width, this.height),
    ];

    if (v.some(p => !p)) return;

    ctx.save();
    ctx.strokeStyle = "#00ffff";
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([4, 4]);

    const lines = [
      [0, 1], [1, 3], [3, 2], [2, 0],
      [4, 5], [5, 7], [7, 6], [6, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];

    for (const [i1, i2] of lines) {
      ctx.beginPath();
      ctx.moveTo(v[i1]!.x, v[i1]!.y);
      ctx.lineTo(v[i2]!.x, v[i2]!.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawNormal(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, faceDir: number, camera: Camera): void {
    const worldCenter = new Vector3(x + 0.5, y + 0.5, z + 0.5);
    const n = this.getNormalVector(faceDir);
    const nS = worldCenter.clone().add(n.clone().multiplyScalar(0.4));
    const nE = worldCenter.clone().add(n.clone().multiplyScalar(1.0));
    const p1 = ProjectionSystem.project(nS, camera, this.width, this.height);
    const p2 = ProjectionSystem.project(nE, camera, this.width, this.height);
    if (p1 && p2) {
      ctx.strokeStyle = "magenta";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  }

  private renderPolygon(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], smooth: boolean): void {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fill();
    if (!smooth) {
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = "rgba(0,0,0,0.3)";
      ctx.stroke();
    }
  }

  private getShadedColor(id: number, face: string, registry: Registry, x: number, y: number, z: number, world: World): string {
    const hex = registry.getMaterial(id).color;
    let shade = face === "top" ? 1.0 : face === "right" ? 0.85 : 0.7;

    // Simple AO: Darken if neighbors are present
    let occluded = 0;
    if (face === "top") {
       if (world.getVoxel(x+1, y, z+1)) occluded++;
       if (world.getVoxel(x-1, y, z+1)) occluded++;
       if (world.getVoxel(x, y+1, z+1)) occluded++;
       if (world.getVoxel(x, y-1, z+1)) occluded++;
    }
    shade -= occluded * 0.05;

    return Color.shadeToCss(hex, Math.max(0.1, shade));
  }

  private calculateArea(pts: { x: number; y: number }[]): number {
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
      area += (p1.x * p2.y - p2.x * p1.y);
    }
    return area;
  }

  private groupEntitiesByPosition(world: World): Map<string, any[]> {
    const map = new Map<string, any[]>();
    for (const entity of world.entities.values()) {
      const key = `${Math.floor(entity.position.x)},${Math.floor(entity.position.y)},${Math.floor(entity.position.z)}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(entity);
    }
    return map;
  }

  private drawEntity(ctx: CanvasRenderingContext2D, entity: any, camera: Camera): void {
    if (entity.rig) {
      BiologicalRenderer.drawHumanoid(ctx, entity.rig, camera, this.width, this.height);
      return;
    }
    const proj = ProjectionSystem.project(entity.position, camera, this.width, this.height);
    if (!proj) return;
    const S = (this.height / 20) * camera.zoom;
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(proj.x, proj.y);
    ctx.lineTo(proj.x, proj.y - S * 1.5);
    ctx.stroke();
  }

  private getNormalVector(faceDir: number): Vector3 {
    switch (faceDir) {
      case FaceDirection.PX: return new Vector3(1, 0, 0);
      case FaceDirection.NX: return new Vector3(-1, 0, 0);
      case FaceDirection.PY: return new Vector3(0, 1, 0);
      case FaceDirection.NY: return new Vector3(0, -1, 0);
      case FaceDirection.PZ: return new Vector3(0, 0, 1);
      case FaceDirection.NZ: return new Vector3(0, 0, -1);
      default: return new Vector3(0, 0, 0);
    }
  }

  private getDebugColor(faceDir: number): string {
    switch (faceDir) {
      case FaceDirection.PX: return "#ff0000";
      case FaceDirection.NX: return "#ffff00";
      case FaceDirection.PY: return "#00ff00";
      case FaceDirection.NY: return "#00ffff";
      case FaceDirection.PZ: return "#0000ff";
      case FaceDirection.NZ: return "#ffffff";
      default: return "#888888";
    }
  }
}
