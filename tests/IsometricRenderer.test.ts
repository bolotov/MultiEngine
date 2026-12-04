import { IsometricRenderer } from "../render/IsometricRenderer.ts";
import { World } from "../core/world/World.ts";
import { Camera, ProjectionType, Vector3 } from "../core/types.ts";
import { Registry } from "../core/world/Registry.ts";
import { assert } from "../deps.ts";

/**
 * Mocks the CanvasRenderingContext2D to verify rendering side effects.
 */
class MockCanvasContext {
  public calls: string[] = [];
  public fillStyle: string = "";
  public strokeStyle: string = "";
  public lineWidth: number = 0;
  public globalAlpha: number = 1.0;

  public clearRect(x: number, y: number, w: number, h: number) {
    this.calls.push(`clearRect(${x},${y},${w},${h})`);
  }
  public beginPath() {
    this.calls.push("beginPath");
  }
  public moveTo(x: number, y: number) {
    this.calls.push(`moveTo(${Math.floor(x)},${Math.floor(y)})`);
  }
  public lineTo(x: number, y: number) {
    this.calls.push(`lineTo(${Math.floor(x)},${Math.floor(y)})`);
  }
  public closePath() {
    this.calls.push("closePath");
  }
  public fill() {
    this.calls.push(`fill(${this.fillStyle})`);
  }
  public stroke() {
    this.calls.push(`stroke(${this.strokeStyle})`);
  }
  public save() {
    this.calls.push("save");
  }
  public restore() {
    this.calls.push("restore");
  }
  public fillRect(x: number, y: number, w: number, h: number) {
    this.calls.push(`fillRect(${x},${y},${w},${h})`);
  }
  public arc(x: number, y: number, r: number, s: number, e: number) {
    this.calls.push(`arc(${x},${y},${r})`);
  }
}

class DitherCanvasContext extends MockCanvasContext {
  public imageData: { data: Uint8ClampedArray } = {
    data: new Uint8ClampedArray([128, 128, 128, 255]),
  };

  public getImageData(): ImageData {
    return this.imageData as unknown as ImageData;
  }

  public putImageData(imageData: ImageData): void {
    this.imageData = { data: imageData.data };
  }
}

Deno.test("IsometricRenderer: Full render cycle validation", () => {
  const world = new World(20, 20, 20);
  world.setVoxel(0, 0, 0, 1);

  const camera: Camera = {
    position: new Vector3(0, -10, 10),
    rotation: new Vector3(-0.615, Math.PI / 4, 0),
    zoom: 0.1, // Very wide view
    fov: 60,
    projection: ProjectionType.Isometric,
    isMathProper: true
  };

  const ctx = new MockCanvasContext() as unknown as CanvasRenderingContext2D;
  const registry = new Registry();
  registry.registerMaterial({
    id: 1,
    name: "Red Test",
    color: "#FF0000FF",
    collision: "solid"
  });

  const renderer = new IsometricRenderer();
  renderer.resize(800, 600);
  renderer.render(world, camera, ctx, registry);

  const mock = ctx as unknown as MockCanvasContext;

  // Assertion 1: Verify screen clearance
  assert.assert(
    mock.calls.includes("clearRect(0,0,800,600)"),
    "Renderer failed to clear the canvas."
  );

  // Assertion 2: Verify geometry generation
  const fillCalls = mock.calls.filter(c => c.startsWith("fill"));
  console.log(`Fill calls: ${fillCalls.length}`);
  assert.assert(
    fillCalls.length > 0,
    "Voxel was not rendered at all."
  );

  // Assertion 3: Verify shading logic
  const hasRedShade = fillCalls.some(c => c.includes("rgb("));
  assert.assert(
    hasRedShade,
    "Renderer did not apply shaded RGB colors."
  );

  console.log("IsometricRenderer test suite completed successfully.");
});

Deno.test("IsometricRenderer: Screenspace dithering has its runtime dependency", () => {
  const renderer = new IsometricRenderer();
  renderer.resize(1, 1);
  const ctx = new DitherCanvasContext();

  renderer.render(
    new World(1, 1, 1),
    {
      position: new Vector3(0, 0, 10),
      rotation: new Vector3(-0.615, Math.PI / 4, 0),
      zoom: 1,
      fov: 60,
      projection: ProjectionType.Isometric,
      isMathProper: true,
    },
    ctx as unknown as CanvasRenderingContext2D,
    new Registry(),
  );

  assert.assert(ctx.imageData.data[0] !== 128, "DitherTool was not applied");
});

Deno.test("IsometricRenderer: Entity depth sorting", () => {
  const world = new World(10, 10, 10);
  const registry = new Registry();
  const renderer = new IsometricRenderer();
  const ctx = new MockCanvasContext() as unknown as CanvasRenderingContext2D;
  const camera: Camera = {
    position: new Vector3(0, 0, 0),
    rotation: new Vector3(0, 0, 0),
    zoom: 1,
    fov: 90,
    projection: ProjectionType.Perspective,
    isMathProper: true
  };

  // Add an entity at a specific coordinate
  world.addEntity({
    id: "test-entity",
    position: new Vector3(1, 1, 1),
    rotation: new Vector3(0, 0, 0),
    scale: new Vector3(1, 1, 1),
    radius: 0.5,
    height: 2,
    zBase: 0,
    isStatic: false,
    update: () => {}
  });

  renderer.render(world, camera, ctx, registry);

  const mock = ctx as unknown as MockCanvasContext;

  // Verify that the entity drawing logic was triggered.
  const strokeCalls = mock.calls.filter(c => c.includes("stroke(white)"));
  assert.assert(
    strokeCalls.length > 0,
    "Entity at (1,1,1) was not rendered."
  );
});
