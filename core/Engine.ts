import { World } from "./world/World.ts";
import { Camera, ProjectionType } from "./types.ts";
import { Renderer } from "../render/Renderer.ts";
import { InputManager } from "./Input.ts";
import { PhysicsEngine } from "./Physics.ts";
import { Player } from "./entities/Player.ts";
import { Registry } from "./world/Registry.ts";
import { Console } from "../ui/Console.ts";
import { InventoryHUD } from "../ui/InventoryHUD.ts";
import { Overlay } from "../ui/Overlay.ts";
import { LevelLoader } from "./world/LevelLoader.ts";
import { Picker } from "./Picker.ts";
import { Item } from "./entities/Item.ts";
import { Combat } from "./Combat.ts";
import { InteractionSystem } from "./Interaction.ts";
import { L } from "../deps.ts";
import { MAPS } from "./world/Maps.ts";
import { Vector3 } from "./math/Vector3.ts";
import { TRUE_ISOMETRIC_PITCH } from "./math/ProjectionSystem.ts";

export enum RenderMode { REALTIME = 0, CACHED_BREATH = 1 }

export class EngineOrchestrator {
  private renderers: Renderer[] = [];
  private currentRendererIndex = 0;
  private input: InputManager;
  private physics: PhysicsEngine;
  private console: Console;
  private hud: InventoryHUD;
  private overlay: Overlay;
  private loader: LevelLoader;
  private picker: Picker;
  private registry: Registry;
  private frame = 0;
  private running = false;
  private isPaused = false;
  private needsRedraw = true;
  private renderMode: RenderMode = RenderMode.REALTIME;
  private alwaysRender = false;
  private idleTime = 0;
  private breathCache: HTMLCanvasElement[] = [];
  private static readonly CYCLE_FRAMES = 250;
  private prevPlayerPos = new Vector3();
  private prevPlayerRot = new Vector3();
  private prevCameraState = { pos: new Vector3(), rot: new Vector3(), zoom: 0, projection: "" };
  private currentMapIndex = 0;
  private mapNames: string[] = [];

  private isSmoothingEnabled = false;
  private isDebugEnabled = false;

  private isoRotationIndex = 0;
  private readonly isoAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  private readonly isoNames = ["North-East", "North-West", "South-West", "South-East"];
  private isoYaw = this.isoAngles[0];
  private isoPitch = -0.615;
  private isoMouseTurn = 0;

  constructor(public world: World, public player: Player, public camera: Camera, registry: Registry, expander: any, private canvas: HTMLCanvasElement, private stats?: HTMLElement) {
    this.input = new InputManager(canvas);
    this.physics = new PhysicsEngine(registry);
    this.loader = new LevelLoader(registry, expander, this.physics);
    this.picker = new Picker();
    this.registry = registry;
    this.hud = new InventoryHUD();
    this.console = new Console((cmd, args) => this.handleCommand(cmd, args));
    this.mapNames = Object.keys(MAPS);
    this.camera.isMathProper = true; // Default to Unified Math
    this.overlay = new Overlay({
      onToggleLevel: () => { this.currentMapIndex = (this.currentMapIndex + 1) % this.mapNames.length; this.loadCurrentMap(); },
      onToggleMinimap: (show) => { this.needsRedraw = true; },
      onSetResolution: (w, h) => { this.resize(w, h); },
      onSetRenderer: (idx) => { this.setRenderer(idx); },
      onSetMotionFeel: (val) => { this.player.moveSpeed = 0.1 * val; },
      onSetMouseSensitivity: (val) => { this.player.rotationSensitivity = val; },
      onSetTextured: (enabled) => { this.renderers.forEach(r => { if ((r as any).setTextured) (r as any).setTextured(enabled); }); this.needsRedraw = true; },
      onSetDithered: (enabled) => { this.renderers.forEach(r => { if ((r as any).setDithered) (r as any).setDithered(enabled); }); this.needsRedraw = true; },
      onSetAlwaysRender: (enabled) => { this.alwaysRender = enabled; this.needsRedraw = true; },
      onSetClippingDistance: (dist) => { this.renderers.forEach(r => r.setClippingDistance(dist)); this.needsRedraw = true; },
      onSetRenderMode: (mode: number) => { this.renderMode = mode; this.invalidateStasis(); },
      onOpen: () => { this.isPaused = true; this.input.setEnabled(false); this.needsRedraw = true; },
      onClose: () => { this.isPaused = false; this.input.setEnabled(!this.console.isVisible); }
    });
    this.setupListeners();
  }

  private loadCurrentMap(): void {
    const mapName = this.mapNames[this.currentMapIndex];
    const mapData = (MAPS as any)[mapName];
    L.info(`[Engine] Loading Map: ${mapName}`);
    this.isPaused = true; this.world.voxelVolume.fill(0);
    this.loader.load(mapData, this.world, { planarN: 3, heightN: 6 }, this.player);
    this.isPaused = false; this.world.markDirty(); this.needsRedraw = true; this.invalidateStasis();
  }

  public registerRenderer(renderer: Renderer): void {
    this.renderers.push(renderer);
    if (this.renderers.length === 1) this.setRenderer(0);
    const options = this.renderers.map((r, i) => ({ name: r.name, value: i }));
    this.overlay.updateRendererOptions(options);
    this.needsRedraw = true;
  }

  private handleCommand(cmd: string, args: string[]): void {
    this.needsRedraw = true;
    if (cmd === "renderer") this.setRenderer((this.currentRendererIndex + 1) % this.renderers.length);
    if (cmd === "proj") {
      this.camera.isMathProper = !this.camera.isMathProper;
      L.info(`Projection: ${this.camera.isMathProper ? "Math-Proper" : "Game-Proper"}`);
    }
    if (cmd === "cycle_iso") {
      this.isoRotationIndex = (this.isoRotationIndex + 1) % this.isoAngles.length;
      this.isoYaw = this.isoAngles[this.isoRotationIndex];
      this.isoMouseTurn = 0;
      L.info(`Isometric View: ${this.isoNames[this.isoRotationIndex]}`);
    }
    if (cmd === "smooth") {
      this.isSmoothingEnabled = !this.isSmoothingEnabled;
      this.renderers.forEach(r => r.setSmoothing(this.isSmoothingEnabled));
      L.info(`Smoothing: ${this.isSmoothingEnabled ? "ON" : "OFF"}`);
    }
    if (cmd === "debug") {
      this.isDebugEnabled = !this.isDebugEnabled;
      this.renderers.forEach(r => r.setDebug(this.isDebugEnabled));
      L.info(`Debug Overlays: ${this.isDebugEnabled ? "ON" : "OFF"}`);
    }
    if (cmd === "next_level") { this.currentMapIndex = (this.currentMapIndex + 1) % this.mapNames.length; this.loadCurrentMap(); }
    if (cmd === "tp_center") { this.player.position.set(32, 32, 0.1); }
    if (cmd === "debug_voxel") {
      this.world.voxelVolume.fill(0);
      this.world.setVoxel(0, 0, 0, 1);
      this.player.position.set(2, 2, 2);
      this.camera.position.set(5, 5, 5);
      L.info("World cleared. Single test voxel placed at (0,0,0).");
    }
    if (cmd === "clear") this.console.clear();
  }

  private setRenderer(index: number): void {
    if (this.renderers.length === 0) return;
    const prevRenderer = this.renderers[this.currentRendererIndex];
    this.currentRendererIndex = index % this.renderers.length;
    const renderer = this.renderers[this.currentRendererIndex];
    if (prevRenderer?.name.includes("WebGPU") !== renderer.name.includes("WebGPU") && prevRenderer !== undefined) this.recreateCanvas();
    const lowerName = renderer.name.toLowerCase();
    this.camera.projection = (lowerName.includes("raycast") || lowerName.includes("fps") || lowerName.includes("bgfx")) ? ProjectionType.Perspective : ProjectionType.Isometric;
    if (renderer.name.includes("WebGPU")) (renderer as any).attachCanvas(this.canvas);
    L.info(`Switched to ${renderer.name}.`);
    this.invalidateStasis(); this.needsRedraw = true;
  }

  private recreateCanvas(): void {
    const oldCanvas = this.canvas, newCanvas = oldCanvas.cloneNode(false) as HTMLCanvasElement;
    newCanvas.width = oldCanvas.width; newCanvas.height = oldCanvas.height;
    oldCanvas.parentNode?.replaceChild(newCanvas, oldCanvas);
    this.canvas = newCanvas; this.input.updateTarget(newCanvas);
  }

  public start(): void { this.running = true; this.resize(); this.overlay.toggle(); this.loop(); }

  private loop = (): void => {
    if (!this.running) return;
    this.frame++;
    const intents = this.input.getIntents(), mouseDelta = this.input.consumeMouseDelta();
    let isTrueIso = this.renderers[this.currentRendererIndex]?.name === "True Isometric (Painter)";
    if (intents.toggleConsole) { this.console.toggle(); this.needsRedraw = true; }
    if (!this.isPaused) {
      if (intents.toggleProjection) this.setRenderer(this.currentRendererIndex + 1);
      const currentRenderer = this.renderers[this.currentRendererIndex];
      isTrueIso = currentRenderer?.name === "True Isometric (Painter)";
      const isIso = this.camera.projection === ProjectionType.Isometric;
      if (isIso) {
        if (isTrueIso) {
          this.isoMouseTurn -= mouseDelta.x * this.player.rotationSensitivity;
          const quarterTurn = Math.PI / 2;
          while (this.isoMouseTurn <= -quarterTurn / 2) {
            this.isoRotationIndex = (this.isoRotationIndex + this.isoAngles.length - 1) % this.isoAngles.length;
            this.isoMouseTurn += quarterTurn;
          }
          while (this.isoMouseTurn >= quarterTurn / 2) {
            this.isoRotationIndex = (this.isoRotationIndex + 1) % this.isoAngles.length;
            this.isoMouseTurn -= quarterTurn;
          }
          this.isoYaw = this.isoAngles[this.isoRotationIndex];
        } else {
          this.isoYaw += mouseDelta.x * this.player.rotationSensitivity;
          this.isoPitch = Math.max(-1.4, Math.min(-0.1, this.isoPitch - mouseDelta.y * this.player.rotationSensitivity));
        }
      }
      const viewYaw = isTrueIso ? this.isoAngles[this.isoRotationIndex] : this.isoYaw;
      this.player.handleInput(intents, mouseDelta, this.world, isIso, viewYaw);
      this.player.update(0.016); this.world.update(0.016);
      if (intents.interact) {
        const hit = this.picker.pick(this.renderers[this.currentRendererIndex], this.world, this.camera, this.canvas.width / 2, this.canvas.height / 2);
        InteractionSystem.handleInteraction(this.player, this.world, hit, this.physics);
      }
      if (intents.zoomDelta !== 0) {
        const factor = intents.zoomDelta > 0 ? 0.9 : 1.1;
        if (this.camera.projection === ProjectionType.Isometric) {
          this.camera.zoom *= factor;
          this.camera.zoom = Math.max(0.1, Math.min(10.0, this.camera.zoom));
        } else {
          this.camera.fov *= factor;
          this.camera.fov = Math.max(0.2, Math.min(Math.PI - 0.2, this.camera.fov));
        }
        this.needsRedraw = true;
      }
      if (this.playerStateChanged()) { this.needsRedraw = true; this.invalidateStasis(); }
      if (this.frame % 5 === 0) this.updateHUD();
    }
    if (this.camera.projection === ProjectionType.Perspective) {
      this.camera.position = this.player.position.clone(); this.camera.position.z += this.player.eyeHeight;
      this.camera.rotation = this.player.rotation.clone();
    } else {
      const pitch = isTrueIso ? TRUE_ISOMETRIC_PITCH : this.isoPitch;
      const yaw = isTrueIso ? this.isoAngles[this.isoRotationIndex] : this.isoYaw;
      this.camera.rotation.set(pitch, yaw, 0);
      const dist = 500, p = pitch, y = yaw;
      const fX = -Math.cos(p) * Math.sin(y), fY = Math.cos(p) * Math.cos(y), fZ = Math.sin(p);
      this.camera.position.set(this.player.position.x - fX*dist, this.player.position.y - fY*dist, this.player.position.z - fZ*dist);
    }
    this.renderPipeline(); this.input.update(); requestAnimationFrame(this.loop);
  }

  private renderPipeline(): void {
    const renderer = this.renderers[this.currentRendererIndex];
    if (!renderer) return;
    const isW = renderer.name.includes("WebGPU");
    let ctx: CanvasRenderingContext2D | null = null;
    if (!isW) { ctx = this.canvas.getContext("2d"); if (!ctx) return; }
    if (this.alwaysRender || this.world.isDirty || this.cameraStateChanged() || this.needsRedraw) {
      const start = performance.now();
      const ghostPos = this.getGhostPosition();
      renderer.render(this.world, this.camera, ctx, this.registry, ghostPos);
      this.updateStats(start, performance.now());
      this.world.clearDirty(); this.needsRedraw = false;
    }
  }

  private updateStats(start: number, end: number): void {
    if (!this.stats) return;
    const renderer = this.renderers[this.currentRendererIndex];
    const ms = (end - start).toFixed(2).padStart(7, '0'), fps = (1000 / Math.max(1, end - start)).toFixed(2).padStart(7, '0');
    const p = this.player.position, r = this.player.rotation;
    const pad = (v: number) => (v < 0 ? "-" : "0") + Math.abs(v).toFixed(2).padStart(7, '0');
    this.stats.innerText = `${renderer.name.padEnd(20, ' ')} | ${ms}ms | ${fps} FPS | Pos: ${pad(p.x)}, ${pad(p.y)}, ${pad(p.z)} | Yaw: ${pad(r.y)}, Pitch: ${pad(r.x)}`;
  }

  private invalidateStasis(): void { this.idleTime = 0; this.breathCache = []; }
  private playerStateChanged(): boolean {
    const p = this.player;
    const changed = Math.abs(p.position.x - this.prevPlayerPos.x) > 0.0001 || Math.abs(p.position.y - this.prevPlayerPos.y) > 0.0001 || Math.abs(p.rotation.y - this.prevPlayerRot.y) > 0.0001;
    this.prevPlayerPos = p.position.clone(); this.prevPlayerRot = p.rotation.clone();
    return changed;
  }

  private updateHUD(): void {
    const renderer = this.renderers[this.currentRendererIndex];
    const hit = this.picker.pick(renderer, this.world, this.camera, this.canvas.width / 2, this.canvas.height / 2);
    let highlight = "";
    if (hit) highlight = hit.source === "voxel" ? `Voxel (ID: ${hit.voxelId})` : hit.entityId || "";
    const carriedName = this.player.carriedItem ? (this.player.carriedItem.metadata?.latinName || this.player.carriedItem.id) : "Empty Hand";
    this.hud.update(carriedName, `Health: 100%`, highlight);
  }

  public getGhostPosition(): Vector3 | null {
    if (!this.player.carriedItem) return null;
    const renderer = this.renderers[this.currentRendererIndex];
    const hit = this.picker.pick(renderer, this.world, this.camera, this.canvas.width / 2, this.canvas.height / 2);
    if (!hit) return null;

    const ghostPos = new Vector3(
      hit.worldPos.x + hit.normal.x * 0.5,
      hit.worldPos.y + hit.normal.y * 0.5,
      hit.worldPos.z + hit.normal.z * 0.5
    );

    if (this.player.carriedItem instanceof Box) {
      ghostPos.x = Math.floor(ghostPos.x) + 0.5;
      ghostPos.y = Math.floor(ghostPos.y) + 0.5;
      ghostPos.z = Math.floor(ghostPos.z);
    }
    return ghostPos;
  }

  private cameraStateChanged(): boolean {
    const c = this.camera;
    const changed = Math.abs(c.position.x - this.prevCameraState.pos.x) > 0.001 || Math.abs(c.position.y - this.prevCameraState.pos.y) > 0.001 || Math.abs(c.position.z - this.prevCameraState.pos.z) > 0.001 || Math.abs(c.rotation.x - this.prevCameraState.rot.x) > 0.001 || Math.abs(c.rotation.y - this.prevCameraState.rot.y) > 0.001 || c.zoom !== this.prevCameraState.zoom || c.projection !== this.prevCameraState.projection;
    this.prevCameraState = { pos: c.position.clone(), rot: c.rotation.clone(), zoom: c.zoom, projection: c.projection };
    return changed;
  }

  private setupListeners(): void {
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("mousedown", (e) => {
      if (this.isPaused || this.renderers.length === 0) return;
      if (e.button === 0 && this.input.isMouseLocked()) {
        const hit = this.picker.pick(this.renderers[this.currentRendererIndex], this.world, this.camera, this.canvas.width / 2, this.canvas.height / 2);
        if (hit) { Combat.processHit(hit, this.world); this.world.markDirty(); }
      }
    });
  }

  private resize(w?: number, h?: number): void {
    const width = w || 320, height = h || 200;
    this.canvas.width = width; this.canvas.height = height;
    for (const r of this.renderers) r.resize(width, height);
    this.needsRedraw = true; this.invalidateStasis();
  }
}
