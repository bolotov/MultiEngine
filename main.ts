import { World } from "./core/world/World.ts";
import { VoxelExpander } from "./core/world/VoxelExpansion.ts";
import { GlyphLoader } from "./core/world/GlyphLoader.ts";
import { LegacyFont } from "./core/world/GlyphLoader.ts";
import { Registry } from "./core/world/Registry.ts";
import { Camera, ProjectionType } from "./core/types.ts";
import { loadVoxelModule, WasmManager, WasmManifest, L } from "./deps.ts";
import { EngineOrchestrator } from "./core/Engine.ts";
import { Player } from "./core/entities/Player.ts";
import { PhysicsEngine } from "./core/Physics.ts";
import { LevelLoader } from "./core/world/LevelLoader.ts";
import { Vector3 } from "./core/math/Vector3.ts";
import { runIntersectionTests } from "./test/harnesses/IntersectionHarness.ts";
import { runRigTests } from "./test/harnesses/RigHarness.ts";
import { runProjectionTests } from "./test/harnesses/ProjectionTests.ts";
import { runMatrixTests } from "./test/harnesses/MatrixTests.ts";
import { runSmoothingTests } from "./test/harnesses/SmoothingTests.ts";
import { runRegistryTests } from "./test/harnesses/RegistryTests.ts";
import { MAPS } from "./core/world/Maps.ts";
import { FONT_DATA_3x3 } from "./core/Characters.ts";

// Concrete Renderers
import { RaycastRenderer } from "./render/RaycastRenderer.ts";
import { IsometricRenderer } from "./render/IsometricRenderer.ts";
import { SmoothRenderer } from "./render/SmoothRenderer.ts";
import { WebGPURenderer } from "./render/WebGPURenderer.ts";

/**
 * Unified Engine Entry Point
 */
async function main() {
  const stats = document.getElementById("stats");
  if (!stats) return;

  // --- PANIC HANDLER ---
  const panic = (msg: string) => {
    L.error(`PANIC: ${msg}`);
    stats.innerHTML = `<span style="color: #ff5555; background: #000; padding: 2px;">PANIC: ${msg}</span>`;
  };

  window.addEventListener("unhandledrejection", (e) => panic(`Promise: ${e.reason}`));
  window.onerror = (msg) => panic(`${msg}`);
  // --------------------

  try {
    L.info("Initializing Unified Voxel Engine (TS/Deno)...");

    // 0. Load the WASM kernels. We cache these by hash so they stay fast.
    const wasmManager = new WasmManager("voxel-engine");
    const manifest: WasmManifest = {
      name: "voxel-kernels",
      version: "1.0.3",
      hash: "release-v3",
      wasmUrl: "./ndarray-wasm/build/release.wasm",
      importObject: {
        env: {
          abort: (msg: any, file: any, line: any, col: any) => {
            L.error(`WASM Abort at ${file}:${line}:${col}`);
          }
        }
      }
    };

    stats.innerText = "Synchronizing WASM Core...";
    const wasmInstance = await wasmManager.load(manifest, (received, total) => {
      stats.innerText = `Downloading WASM: ${Math.round((received/total)*100)}%`;
    });

    // Bind the instance to the voxel module bridge
    const wasmModule = await loadVoxelModule(manifest.wasmUrl, wasmInstance);
    L.info("WASM kernels loaded and cached.");

    // Run Mathematical Foundry Verification
    runIntersectionTests();
    runRigTests();
    runProjectionTests();
    runMatrixTests();
    runSmoothingTests();
    runRegistryTests();

    // 1. Setup Registries
    const registry = new Registry();
    registry.registerMaterial({ id: 1, name: "brick", color: "#B22222FF", collision: "solid" });
    registry.registerMaterial({ id: 2, name: "wood", color: "#8B4513FF", collision: "solid" });
    registry.registerMaterial({ id: 3, name: "plastic", color: "#cfe0cfFF", collision: "solid" });
    registry.registerMaterial({ id: 4, name: "metal", color: "#c8ccd0FF", collision: "solid" });
    registry.registerMaterial({ id: 5, name: "glass", color: "#cfe6f0FF", collision: "solid" });
    registry.registerMaterial({ id: 6, name: "paper", color: "#f2ead4FF", collision: "solid" });

    // Test Materials for Selective Smoothing
    registry.registerMaterial({ id: 10, name: "smooth_a", color: "#AAFFCCFF", collision: "solid", isSmooth: true });
    registry.registerMaterial({ id: 11, name: "smooth_b", color: "#FFAACCAA", collision: "solid", isSmooth: true });
    registry.mapCharToTemplate("a", "smooth_a_item"); // Placeholder if needed as item
    // Actually just mapping raw chars to material IDs for expansion is enough if they are in FONT_DATA

    // Entity Templates
    registry.registerEntityTemplate({
      id: "player",
      type: "player",
      renderType: "rig",
      dimensions: { width: 0.6, height: 1.8, depth: 0.6 },
      weight: 80,
      material: "flesh"
    });
    registry.mapCharToTemplate("@", "player");

    registry.registerEntityTemplate({
      id: "box",
      type: "box",
      renderType: "voxel",
      dimensions: { width: 1, height: 1, depth: 1 },
      weight: 0.5,
      material: "cardboard",
      maxWeight: 10 // kg
    });
    registry.mapCharToTemplate("B", "box");

    registry.registerEntityTemplate({
      id: "medkit",
      type: "item",
      renderType: "sprite",
      dimensions: { width: 0.5, height: 0.3, depth: 0.4 },
      weight: 1.2,
      material: "plastic",
      metadata: {
        latinName: "Cistula Medicinalis",
        englishName: "Medkit",
        brand: "Melnyk Labs"
      }
    });
    registry.mapCharToTemplate("K", "medkit");

    registry.registerEntityTemplate({
      id: "emitter",
      type: "emitter" as any, // Ad-hoc type for now
      renderType: "voxel", // Base voxel will be '.'
      dimensions: { width: 0.5, height: 0.5, depth: 0.5 },
      weight: 0,
      material: "metal"
    });
    registry.mapCharToTemplate("*", "emitter");

    const glyphRegistry = GlyphLoader.loadLegacy(FONT_DATA_3x3);
    const expander = new VoxelExpander(glyphRegistry, 4, 1, wasmModule);
    const physics = new PhysicsEngine(registry);
    const loader = new LevelLoader(registry, expander, physics);

    // 3. Initialize World (Proper WASM-backed allocation)
    const world = new World(64, 64, 8);
    // Explicitly set the volume from the WASM module
    (world as any).voxelVolume = wasmModule.zeros([8, 64, 64]);

    // Create player object
    const player = new Player(physics);
    world.addEntity(player);

    // 4. THE PROPER MAP (Restored)
    L.info("Loading proper level architecture...");
    loader.load(MAPS.SAMPLE_MAP, world, { planarN: 3, heightN: 6 }, player);

    // 5. Setup Camera
    const camera: Camera = {
      position: new Vector3(32, 32, 12),
      rotation: new Vector3(0, -Math.PI / 2, 0), // Sync with Player
      fov: Math.PI / 2, // 90 Degrees for better FPS feel
      zoom: 0.5,
      projection: ProjectionType.Isometric
    };

    // 6. Start Engine
    const canvas = document.getElementById("engine-canvas") as HTMLCanvasElement | null;
    if (canvas) {
      const engine = new EngineOrchestrator(world, player, camera, registry, expander, canvas, stats);

      // Register standard 2D renderers
      engine.registerRenderer(new RaycastRenderer());
      engine.registerRenderer(new IsometricRenderer("Bird's Eye"));
      engine.registerRenderer(new IsometricRenderer("True Isometric (Painter)"));
      engine.registerRenderer(new SmoothRenderer());

      // Attempt to register Hardware-Accelerated Renderers
      const gpuFPS = new WebGPURenderer("WebGPU FPS");
      if (await gpuFPS.init(canvas)) {
        engine.registerRenderer(gpuFPS);
      }

      const gpuIso = new WebGPURenderer("WebGPU ISO");
      if (await gpuIso.init(canvas)) {
        engine.registerRenderer(gpuIso);
      }

      engine.start();
      L.info("Simulation Core Online.");
    }

  } catch (err: any) {
    panic(err.message || err);
  }
}

// Start the engine
main().catch((err) => {
  console.error("Top-level execution failed:", err);
  const stats = document.getElementById("stats");
  if (stats) stats.innerText = `CRITICAL: ${err.message}`;
});
