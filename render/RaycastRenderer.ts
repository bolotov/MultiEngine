import { World } from "../core/world/World.ts";
import { Camera, Vector3 } from "../core/types.ts";
import { Renderer } from "./Renderer.ts";
import { UnifiedRayHit } from "./RayHit.ts";
import { ParticleRenderer } from "./ParticleRenderer.ts";
import { Registry } from "../core/world/Registry.ts";
import { Color } from "../common/Color.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";

/**
 * A perspective raycaster utilizing the Digital Differential Analyzer (DDA)
 * algorithm for voxel-based environments. Supports multi-layer voxel
 * rendering, entity silhouettes, and basic dithering.
 */
export class RaycastRenderer implements Renderer {
  public readonly name = "Raycast";
  public width = 320;
  public height = 200;
  public clippingDistance = 40;

  private isTextured = true;
  private isDithered = true;

  private coverage = new Uint8Array(200);
  private depthBuffer = new Float32Array(200);
  private fullDepthBuffer = new Float32Array(320 * 200);
  private hitList: UnifiedRayHit[] = [];

  private static readonly BAYER_MATRIX = new Uint8Array([
    0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31, 8, 56, 4,
    52, 11, 59, 7, 55, 40, 24, 36, 20, 43, 27, 39, 23, 2, 50, 14, 62, 1, 49,
    13, 61, 34, 18, 46, 30, 33, 17, 45, 29, 10, 58, 6, 54, 9, 57, 5, 53, 42,
    26, 38, 22, 41, 25, 37, 21,
  ]);

  /**
   * Resizes the internal buffers to match the target dimensions.
   *
   * @param width The new viewport width.
   * @param height The new viewport height.
   */
  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.coverage = new Uint8Array(height);
    this.depthBuffer = new Float32Array(height);
    this.fullDepthBuffer = new Float32Array(width * height);
  }

  /**
   * Sets the maximum distance for ray propagation.
   */
  public setClippingDistance(dist: number): void {
    this.clippingDistance = dist;
  }

  public setSmoothing(_enabled: boolean): void {
    // Raycaster handles its own sampling
  }

  public setDebug(_enabled: boolean): void {
    // No debug overlays for raw DDA yet
  }

  /**
   * Renders the world from the camera's perspective onto the canvas.
   *
   * @param world The world state containing voxels and entities.
   * @param camera The camera defining the view transformation.
   * @param ctx The 2D rendering context of the canvas.
   * @param registry The registry for materials and entity templates.
   */
  public render(
    world: World,
    camera: Camera,
    ctx: CanvasRenderingContext2D,
    registry: Registry,
    ghostPos?: Vector3 | null
  ): void {
    const imageData = ctx.createImageData(this.width, this.height);
    const data = imageData.data;

    const { dirX, dirY, planeX, planeY } = this.calculateCameraBasis(camera);

    for (let x = 0; x < this.width; x++) {
      this.renderColumn(
        x,
        world,
        camera,
        registry,
        data,
        dirX,
        dirY,
        planeX,
        planeY
      );
    }

    if (ghostPos) {
        this.drawGhost(ghostPos, camera, data, dirX, dirY, planeX, planeY);
    }

    ParticleRenderer.drawRaycast(
      ctx,
      world.particles.getActiveParticles(),
      camera,
      this.width,
      this.height,
      this.fullDepthBuffer
    );
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Returns a ray hit at the specified screen coordinates, if any.
   *
   * @param x Screen X coordinate.
   * @param y Screen Y coordinate.
   * @param world The world to raycast against.
   * @param camera The viewing camera.
   * @returns The hit information or null.
   */
  public getHitAt(
    x: number,
    y: number,
    world: World,
    camera: Camera
  ): UnifiedRayHit | null {
    const { rayDirX, rayDirY } = this.getRayDirection(x, camera);
    this.castRayMulti(world, camera.position, rayDirX, rayDirY);

    const focalLength = this.getFocalLength(camera);
    const halfHeight = this.height / 2;
    const pitchPixels = camera.rotation.x * this.height;

    for (const hit of this.hitList) {
      const entryDist = Math.max(0.01, hit.t);
      const sTopEntry =
        halfHeight +
        pitchPixels -
        (hit.worldPos.z + 1 - camera.position.z) * (focalLength / entryDist);
      const sBotEntry =
        halfHeight +
        pitchPixels -
        (hit.worldPos.z - camera.position.z) * (focalLength / entryDist);

      if (
        y >= Math.min(sTopEntry, sBotEntry) &&
        y <= Math.max(sTopEntry, sBotEntry)
      ) {
        return hit;
      }
    }
    return null;
  }

  /**
   * Enables or disables dithering.
   *
   * @param enabled Dithering state.
   */
  public setDithered(enabled: boolean): void {
    this.isDithered = enabled;
  }

  /**
   * Enables or disables procedural texturing.
   *
   * @param enabled Texturing state.
   */
  public setTextured(enabled: boolean): void {
    this.isTextured = enabled;
  }

  private calculateCameraBasis(camera: Camera) {
    // Extract basis from the unified projection system.
    const view = ProjectionSystem.getViewMatrix(camera);
    const worldM = view.getInverse();
    const e = worldM.elements;

    // Standard column extraction:
    // Col 2 [8, 9, 10] is the Forward vector in World Space.
    // Col 0 [0, 1, 2] is the Right vector.
    const fwdX = e[8], fwdY = e[9];
    const rgtX = e[0], rgtY = e[1];

    // Normalize horizontal forward for consistent DDA steps.
    const mag = Math.sqrt(fwdX * fwdX + fwdY * fwdY);
    const dirX = fwdX / mag;
    const dirY = fwdY / mag;

    const fovFactor = Math.tan(camera.fov / 2);
    // The "plane" vector in raycasting is the right vector scaled by FOV.
    const planeX = rgtX * fovFactor;
    const planeY = rgtY * fovFactor;

    return { dirX, dirY, planeX, planeY };
  }

  private getRayDirection(x: number, camera: Camera) {
    const { dirX, dirY, planeX, planeY } = this.calculateCameraBasis(camera);
    const cameraX = (2 * x) / this.width - 1;
    return {
      rayDirX: dirX + planeX * cameraX,
      rayDirY: dirY + planeY * cameraX,
    };
  }

  private getFocalLength(camera: Camera): number {
    return this.width / 2 / Math.tan(camera.fov / 2);
  }

  private renderColumn(
    x: number,
    world: World,
    camera: Camera,
    registry: Registry,
    data: Uint8ClampedArray,
    dirX: number,
    dirY: number,
    planeX: number,
    planeY: number
  ): void {
    this.coverage.fill(0);
    this.depthBuffer.fill(1e10);

    const { rayDirX, rayDirY } = this.getRayDirection(x, camera);

    this.castRayMulti(world, camera.position, rayDirX, rayDirY);

    let filledPixels = 0;
    for (const hit of this.hitList) {
      filledPixels += this.drawVoxelColumn(
        x,
        hit,
        data,
        camera,
        world,
        rayDirX,
        rayDirY,
        registry
      );
      if (filledPixels >= this.height) break;
    }

    for (let y = 0; y < this.height; y++) {
      this.fullDepthBuffer[y * this.width + x] = this.depthBuffer[y];
    }

    this.drawEntitySilhouettes(
      x,
      world,
      camera,
      data,
      registry,
      dirX,
      dirY,
      planeX,
      planeY
    );

    if (filledPixels < this.height) {
      this.drawFloorAndSky(x, data, camera, world, dirX, dirY, planeX, planeY);
    }
  }

  private drawGhost(
    pos: Vector3,
    camera: Camera,
    data: Uint8ClampedArray,
    dirX: number,
    dirY: number,
    planeX: number,
    planeY: number
  ): void {
    const focalLength = this.getFocalLength(camera);
    const halfHeight = this.height / 2;
    const pitchPixels = camera.rotation.x * this.height;

    const dx = pos.x - camera.position.x;
    const dy = pos.y - camera.position.y;
    const ry = dx * dirX + dy * dirY;
    const rx = dx * planeX + dy * planeY;

    if (ry <= 0.1 || ry > this.clippingDistance) return;

    // Check roughly if within a 1-unit width in screen space
    const sX = Math.floor(this.width / 2 + (rx * focalLength) / ry);
    // Clamp screen-space width to prevent huge loops for near-zero distances
    const halfVoxelWidth = Math.min(
      this.width,
      Math.floor((0.5 * focalLength) / Math.max(0.1, ry))
    );

    const camZ = camera.position.z;
    const sTop = Math.floor(
      halfHeight + pitchPixels - (pos.z + 1 - camZ) * (focalLength / ry)
    );
    const sBottom = Math.floor(
      halfHeight + pitchPixels - (pos.z - camZ) * (focalLength / ry)
    );

    for (let x = sX - halfVoxelWidth; x <= sX + halfVoxelWidth; x++) {
      if (x < 0 || x >= this.width) continue;
      for (
        let y = Math.max(0, sTop);
        y <= Math.min(this.height - 1, sBottom);
        y++
      ) {
        if (this.coverage[y] && ry > this.depthBuffer[y]) continue;
        const idx = (y * this.width + x) * 4;
        data[idx] = Math.floor(data[idx] * 0.5);
        data[idx + 1] = Math.floor(data[idx + 1] * 0.5 + 127);
        data[idx + 2] = Math.floor(data[idx + 2] * 0.5 + 127);
      }
    }
  }

  private castRayMulti(
    world: World,
    pos: Vector3,
    rayDirX: number,
    rayDirY: number
  ): void {
    this.hitList.length = 0;
    let mapX = Math.floor(pos.x);
    let mapY = Math.floor(pos.y);

    const deltaDistX = Math.abs(1 / rayDirX);
    const deltaDistY = Math.abs(1 / rayDirY);

    const stepX = rayDirX < 0 ? -1 : 1;
    const sideDistX =
      rayDirX < 0
        ? (pos.x - mapX) * deltaDistX
        : (mapX + 1 - pos.x) * deltaDistX;

    const stepY = rayDirY < 0 ? -1 : 1;
    const sideDistY =
      rayDirY < 0
        ? (pos.y - mapY) * deltaDistY
        : (mapY + 1 - pos.y) * deltaDistY;

    let entryDist = 0;
    let side = 0;
    let currentSideDistX = sideDistX;
    let currentSideDistY = sideDistY;

    while (entryDist < this.clippingDistance) {
      const exitDist = Math.min(currentSideDistX, currentSideDistY);

      if (world.isWithinBounds(mapX, mapY, 0)) {
        const columnMask = world.occupancyMask.get(mapY, mapX);
        if (columnMask !== 0) {
          for (let z = 0; z < world.heightLayers; z++) {
            if (columnMask & (1 << z)) {
              const voxelId = world.getVoxel(mapX, mapY, z);
              this.hitList.push({
                t: entryDist,
                exitDistance: exitDist,
                worldPos: new Vector3(mapX, mapY, z),
                normal:
                  side === 0
                    ? new Vector3(-stepX, 0, 0)
                    : new Vector3(0, -stepY, 0),
                source: "voxel",
                voxelId,
              });
            }
          }
        }
      }

      if (currentSideDistX < currentSideDistY) {
        currentSideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        currentSideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      entryDist =
        side === 0
          ? currentSideDistX - deltaDistX
          : currentSideDistY - deltaDistY;
    }
  }

  private drawVoxelColumn(
    x: number,
    hit: UnifiedRayHit,
    data: Uint8ClampedArray,
    camera: Camera,
    world: World,
    rayDirX: number,
    rayDirY: number,
    registry: Registry
  ): number {
    const focalLength = this.getFocalLength(camera);
    const z = hit.worldPos.z;
    const entryDist = Math.max(0.01, hit.t);
    const exitDist = hit.exitDistance || entryDist + 1.0;

    const eyeZ = camera.position.z;
    const halfHeight = this.height / 2;
    // Positive Pitch moves horizon DOWN.
    const pitchPixels = camera.rotation.x * this.height;

    const sTopEntry = Math.floor(
      halfHeight + pitchPixels - (z + 1 - eyeZ) * (focalLength / entryDist)
    );
    const sBotEntry = Math.floor(
      halfHeight + pitchPixels - (z - eyeZ) * (focalLength / entryDist)
    );
    const sTopExit = Math.floor(
      halfHeight + pitchPixels - (z + 1 - eyeZ) * (focalLength / exitDist)
    );
    const sBotExit = Math.floor(
      halfHeight + pitchPixels - (z - eyeZ) * (focalLength / exitDist)
    );

    let newlyFilled = 0;
    const fog = Math.max(0.2, 1 - entryDist / this.clippingDistance);
    const material = registry.getMaterial(hit.voxelId || 1);
    const color = Color.parseHex(material.color);

    const nx = Math.round(hit.normal.x);
    const ny = Math.round(hit.normal.y);

    if (world.getVoxel(hit.worldPos.x + nx, hit.worldPos.y + ny, z) === 0) {
      newlyFilled += this.fillSpan(
        x,
        sTopEntry,
        sBotEntry,
        entryDist,
        color,
        (hit.normal.x !== 0 ? 0.85 : 0.7) * fog,
        data,
        hit,
        camera,
        rayDirX,
        rayDirY
      );
    }
    if (
      eyeZ > z + 1 &&
      world.getVoxel(hit.worldPos.x, hit.worldPos.y, z + 1) === 0
    ) {
      newlyFilled += this.fillSpan(
        x,
        sTopExit,
        sTopEntry,
        entryDist,
        color,
        1.0 * fog,
        data,
        hit,
        camera,
        rayDirX,
        rayDirY
      );
    }
    if (
      eyeZ < z &&
      world.getVoxel(hit.worldPos.x, hit.worldPos.y, z - 1) === 0
    ) {
      newlyFilled += this.fillSpan(
        x,
        sBotEntry,
        sBotExit,
        entryDist,
        color,
        0.5 * fog,
        data,
        hit,
        camera,
        rayDirX,
        rayDirY
      );
    }
    return newlyFilled;
  }

  private fillSpan(
    x: number,
    yStart: number,
    yEnd: number,
    dist: number,
    baseColor: [number, number, number, number],
    shade: number,
    data: Uint8ClampedArray,
    hit: UnifiedRayHit,
    camera: Camera,
    rayDirX: number,
    rayDirY: number
  ): number {
    const start = Math.max(0, Math.min(yStart, yEnd));
    const end = Math.min(this.height - 1, Math.max(yStart, yEnd));
    const focalLength = this.getFocalLength(camera);
    const halfHeight = this.height / 2;
    const pitchPixels = camera.rotation.x * this.height;

    let filled = 0;
    for (let y = start; y <= end; y++) {
      if (this.coverage[y] === 0) {
        const idx = (y * this.width + x) * 4;
        let finalShade = shade;

        if (this.isTextured) {
          const u =
            hit.normal.x !== 0
              ? camera.position.y + rayDirY * dist
              : camera.position.x + rayDirX * dist;
          const v =
            camera.position.z -
            (dist * (y - halfHeight - pitchPixels)) / focalLength;
          const row = Math.floor(v / 0.5);
          const uu = (u + Math.abs(row % 2) * 0.5) % 1.0;
          const vv = v % 0.5;
          if (Math.abs(uu) < 0.1 || Math.abs(vv) < 0.1) {
            finalShade *= 0.5;
          }
        }

        if (this.isDithered) {
          const dither =
            (RaycastRenderer.BAYER_MATRIX[(y & 7) * 8 + (x & 7)] / 64.0 - 0.5) *
            0.2;
          finalShade += dither;
        }

        data[idx] = Math.max(
          0,
          Math.min(255, Math.floor(baseColor[0] * finalShade))
        );
        data[idx + 1] = Math.max(
          0,
          Math.min(255, Math.floor(baseColor[1] * finalShade))
        );
        data[idx + 2] = Math.max(
          0,
          Math.min(255, Math.floor(baseColor[2] * finalShade))
        );
        data[idx + 3] = 255;

        this.coverage[y] = 1;
        this.depthBuffer[y] = dist;
        filled++;
      }
    }
    return filled;
  }

  private drawEntitySilhouettes(
    x: number,
    world: World,
    camera: Camera,
    data: Uint8ClampedArray,
    registry: Registry,
    dirX: number,
    dirY: number,
    planeX: number,
    planeY: number
  ): void {
    const focalLength = this.getFocalLength(camera);
    const halfHeight = this.height / 2;
    const pitchPixels = camera.rotation.x * this.height;

    for (const entity of world.entities.values()) {
      const template = registry.getEntityTemplate(entity.id);
      if (template?.renderType === "voxel") continue;

      const dx = entity.position.x - camera.position.x;
      const dy = entity.position.y - camera.position.y;
      const ry = dx * dirX + dy * dirY;
      const rx = dx * planeX + dy * planeY;

      if (ry <= 0.1 || ry > this.clippingDistance) continue;

      const sX = Math.floor(this.width / 2 + (rx * focalLength) / ry);
      if (x < sX - 10 || x > sX + 10) continue;

      const camZ = camera.position.z;
      const sTop = Math.floor(
        halfHeight +
          pitchPixels -
          (entity.position.z + entity.height - camZ) * (focalLength / ry)
      );
      const sBottom = Math.floor(
        halfHeight +
          pitchPixels -
          (entity.position.z - camZ) * (focalLength / ry)
      );

      const isPlayer = entity.id === "player";

      for (
        let y = Math.max(0, sTop);
        y <= Math.min(this.height - 1, sBottom);
        y++
      ) {
        const idx = (y * this.width + x) * 4;
        if (this.coverage[y] === 1 && ry >= this.depthBuffer[y]) {
          data[idx] = isPlayer ? 50 : 20;
          data[idx + 1] = isPlayer ? 50 : 180;
          data[idx + 2] = isPlayer ? 255 : 20;
          data[idx + 3] = 255;
        } else if (!this.coverage[y]) {
          const color = isPlayer ? 255 : 200;
          data[idx] = color;
          data[idx + 1] = color;
          data[idx + 2] = color;
          data[idx + 3] = 255;
          this.coverage[y] = 1;
          this.depthBuffer[y] = ry;
        }
      }
    }
  }

  private drawFloorAndSky(
    x: number,
    data: Uint8ClampedArray,
    camera: Camera,
    world: World,
    dirX: number,
    dirY: number,
    planeX: number,
    planeY: number
  ): void {
    const focalLength = this.getFocalLength(camera);
    const halfHeight = this.height / 2;
    const pitchPixels = camera.rotation.x * this.height;
    const horizon = halfHeight + pitchPixels;

    for (let y = 0; y < this.height; y++) {
      if (this.coverage[y] === 0) {
        const idx = (y * this.width + x) * 4;
        const dither = this.isDithered
          ? RaycastRenderer.BAYER_MATRIX[(y & 7) * 8 + (x & 7)] / 64.0 - 0.5
          : 0;

        if (y > horizon) {
          const dist = (camera.position.z * focalLength) / (y - horizon);
          const cameraX = (2 * x) / this.width - 1;
          const rayDirX = dirX + planeX * cameraX;
          const rayDirY = dirY + planeY * cameraX;
          const worldX = camera.position.x + rayDirX * dist;
          const worldY = camera.position.y + rayDirY * dist;

          const onMajor =
            Math.abs(worldX % 3) < 0.1 || Math.abs(worldY % 3) < 0.1;
          const onMinor =
            Math.abs(worldX % 1) < 0.05 || Math.abs(worldY % 1) < 0.05;

          let color = onMajor ? 100 : onMinor ? 70 : 40;
          let s = 1.0 + dither * 0.2;

          data[idx] = Math.floor(color * s);
          data[idx + 1] = Math.floor(color * s);
          data[idx + 2] = Math.floor((color + 20) * s);
          data[idx + 3] = 255;
        } else {
          const skyColor = Math.floor(30 + (y / horizon) * 20);
          let s = 1.0 + dither * 0.1;
          data[idx] = Math.floor(skyColor * s);
          data[idx + 1] = Math.floor(skyColor * s);
          data[idx + 2] = Math.floor((skyColor + 30) * s);
          data[idx + 3] = 255;
        }
      }
    }
  }
}
