import { World } from "../core/world/World.ts";
import { Camera, ProjectionType } from "../core/types.ts";
import { Renderer } from "./Renderer.ts";
import { Registry } from "../core/world/Registry.ts";
import { UnifiedRayHit } from "./RayHit.ts";
import { Matrix4 } from "../core/math/Matrix4.ts";
import { Vector3 } from "../core/math/Vector3.ts";
import { ProjectionSystem } from "../core/math/ProjectionSystem.ts";
import { UniversalPicker } from "../core/math/UniversalPicker.ts";

/**
 * Unit cube vertices with normals for instanced rendering.
 * Format: [px, py, pz, nx, ny, nz] * 36 vertices (6 faces * 2 triangles).
 */
const CUBE_VERTICES = new Float32Array([
  // Front face (nz = 1)
  0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1,
  0, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1,
  // Back face (nz = -1)
  0, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, -1, 1, 1, 0, 0, 0, -1,
  0, 0, 0, 0, 0, -1, 1, 1, 0, 0, 0, -1, 1, 0, 0, 0, 0, -1,
  // Top face (ny = 1)
  0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0,
  0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0,
  // Bottom face (ny = -1)
  0, 0, 0, 0, -1, 0, 1, 0, 0, 0, -1, 0, 1, 0, 1, 0, -1, 0,
  0, 0, 0, 0, -1, 0, 1, 0, 1, 0, -1, 0, 0, 0, 1, 0, -1, 0,
  // Right face (nx = 1)
  1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0,
  1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0,
  // Left face (nx = -1)
  0, 0, 0, -1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 1, 1, -1, 0, 0,
  0, 0, 0, -1, 0, 0, 0, 1, 1, -1, 0, 0, 0, 1, 0, -1, 0, 0,
]);

/**
 * WebGPURenderer: Hardware-accelerated Tier 5 Renderer.
 * Implements high-performance instanced cube rendering for voxels.
 */
export class WebGPURenderer implements Renderer {
  public readonly name: string;
  private adapter: GPUAdapter | null = null;
  private device: GPUDevice | null = null;
  private context: GPUCanvasContext | null = null;

  private pipeline: GPURenderPipeline | null = null;
  private particlePipeline: GPURenderPipeline | null = null;

  private uniformBuffer: GPUBuffer | null = null;
  private voxelBuffer: GPUBuffer | null = null;
  private particleBuffer: GPUBuffer | null = null;
  private vertexBuffer: GPUBuffer | null = null;

  private bindGroup: GPUBindGroup | null = null;
  private depthTexture: GPUTexture | null = null;

  public width = 0;
  public height = 0;
  public clippingDistance = 1000;

  // Cached instance data to avoid per-frame CPU bottlenecks
  private instanceData: Float32Array = new Float32Array(0);
  private lastWorldDirtyCount = -1;

  constructor(name: string) {
    this.name = name;
  }

  /**
   * Initializes the WebGPU device and adapter.
   */
  public async init(canvas: HTMLCanvasElement): Promise<boolean> {
    if (!navigator.gpu) return false;
    try {
      this.adapter = await navigator.gpu.requestAdapter();
      if (!this.adapter) return false;
      this.device = await this.adapter.requestDevice();
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Attaches the renderer to a canvas and sets up the rendering pipeline.
   */
  public async attachCanvas(canvas: HTMLCanvasElement): Promise<void> {
    if (!this.device) return;
    this.context = canvas.getContext("webgpu") as GPUCanvasContext;
    const format = navigator.gpu.getPreferredCanvasFormat();
    this.context.configure({
      device: this.device,
      format,
      alphaMode: "premultiplied",
    });
    this.width = canvas.width;
    this.height = canvas.height;

    this.recreateDepthTexture();
    await this.setupPipeline(format);
    await this.setupParticlePipeline(format);

    this.vertexBuffer = this.device.createBuffer({
      size: CUBE_VERTICES.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(this.vertexBuffer, 0, CUBE_VERTICES);
  }

  private recreateDepthTexture(): void {
    if (!this.device) return;
    if (this.depthTexture) this.depthTexture.destroy();
    this.depthTexture = this.device.createTexture({
      size: [this.width, this.height],
      format: "depth24plus",
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
  }

  private async setupPipeline(format: GPUTextureFormat) {
    if (!this.device) return;
    const shaderCode = `
      struct Uniforms {
        mvp: mat4x4<f32>,
        invP: mat4x4<f32>,
        invV: mat4x4<f32>,
        cameraPos: vec4<f32>,
        worldSize: vec4<f32>,
        viewSize: vec4<f32>
      };
      struct VoxelInstance {
        pos: vec3<f32>,
        id: f32
      };
      @binding(0) @group(0) var<uniform> uniforms: Uniforms;
      @binding(1) @group(0) var<storage, read> voxelInstances: array<VoxelInstance>;

      struct VSInput {
        @location(0) pos: vec3<f32>,
        @location(1) normal: vec3<f32>
      };
      struct VO {
        @builtin(position) pos: vec4<f32>,
        @location(0) color: vec4<f32>,
        @location(1) worldPos: vec3<f32>,
        @location(2) normal: vec3<f32>
      };

      @vertex
      fn vs_main(input: VSInput, @builtin(instance_index) iIdx: u32) -> VO {
        let instance = voxelInstances[iIdx];
        let worldPos = input.pos + instance.pos;
        let mvpPos = uniforms.mvp * vec4<f32>(worldPos, 1.0);

        let lightDir = normalize(vec3<f32>(0.5, 1.0, 0.3));
        let diffuse = max(dot(input.normal, lightDir), 0.0);
        let ambient = 0.35;
        let intensity = ambient + diffuse * 0.65;

        var baseColor = vec3<f32>(0.7, 0.7, 0.7);
        var alpha = 1.0;
        if (instance.id > 98.0) {
          baseColor = vec3<f32>(0.0, 1.0, 1.0);
          alpha = 0.5;
        } else if (instance.id > 1.5) {
          baseColor = vec3<f32>(0.5, 0.3, 0.1);
        } else if (instance.id > 0.5) {
          baseColor = vec3<f32>(0.7, 0.2, 0.2);
        }

        let dist = distance(worldPos, uniforms.cameraPos.xyz);
        let fog = clamp(1.0 - (dist / uniforms.viewSize.z), 0.0, 1.0);
        let finalColor = baseColor * intensity * fog;

        return VO(mvpPos, vec4<f32>(finalColor, alpha), worldPos, input.normal);
      }

      fn hash3(v: vec3<f32>) -> f32 {
        return fract(sin(dot(v, vec3<f32>(12.9898, 78.233, 45.164))) * 43758.5453);
      }

      @fragment
      fn fs_main(in: VO) -> @location(0) vec4<f32> {
        // Procedural Mottling
        let mottle = hash3(floor(in.worldPos * 2.0));
        var color = in.color.rgb * (0.9 + mottle * 0.2);

        // Screenspace Dithering
        let bayer = array<f32, 16>(
           0.0, 8.0, 2.0, 10.0,
           12.0, 4.0, 14.0, 6.0,
           3.0, 11.0, 1.0, 9.0,
           15.0, 7.0, 13.0, 5.0
        );
        let x = u32(in.pos.x) % 4u;
        let y = u32(in.pos.y) % 4u;
        let dither = (bayer[y * 4u + x] / 16.0 - 0.5) * 0.05;

        return vec4<f32>(color + dither, in.color.a);
      }
    `;
    const shaderModule = this.device.createShaderModule({ code: shaderCode });
    this.uniformBuffer = this.device.createBuffer({
      size: 256,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.voxelBuffer = this.device.createBuffer({
      size: 512 * 1024 * 16,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });

    const bgl = this.device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {} },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX,
          buffer: { type: "read-only-storage" },
        },
      ],
    });

    this.bindGroup = this.device.createBindGroup({
      layout: bgl,
      entries: [
        { binding: 0, resource: { buffer: this.uniformBuffer } },
        { binding: 1, resource: { buffer: this.voxelBuffer } },
      ],
    });

    this.pipeline = this.device.createRenderPipeline({
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
      vertex: {
        module: shaderModule,
        entryPoint: "vs_main",
        buffers: [
          {
            arrayStride: 24,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x3" },
              { shaderLocation: 1, offset: 12, format: "float32x3" },
            ],
          },
        ],
      },
      fragment: {
        module: shaderModule,
        entryPoint: "fs_main",
        targets: [{ format }],
      },
      primitive: { topology: "triangle-list" },
      depthStencil: {
        depthWriteEnabled: true,
        depthCompare: "less",
        format: "depth24plus",
      },
    });
  }

  private async setupParticlePipeline(format: GPUTextureFormat) {
    if (!this.device) return;
    const shaderCode = `
      struct Uniforms {
        mvp: mat4x4<f32>, invP: mat4x4<f32>, invV: mat4x4<f32>,
        cameraPos: vec4<f32>, worldSize: vec4<f32>, viewSize: vec4<f32>
      };
      @binding(0) @group(0) var<uniform> uniforms: Uniforms;
      struct Particle { pos: vec3<f32>, size: f32, color: vec4<f32> };
      @binding(1) @group(0) var<storage, read> particles: array<Particle>;
      struct VO { @builtin(position) pos: vec4<f32>, @location(0) color: vec4<f32> };
      @vertex
      fn vs_main(@builtin(vertex_index) vIdx: u32, @builtin(instance_index) iIdx: u32) -> VO {
        let p = particles[iIdx];
        var quad = array<vec2<f32>, 4>(
          vec2<f32>(-0.5, 0.5), vec2<f32>(0.5, 0.5),
          vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, -0.5)
        );
        let worldPos = p.pos + uniforms.invV[0].xyz * quad[vIdx].x * p.size +
                       uniforms.invV[1].xyz * quad[vIdx].y * p.size;
        return VO(uniforms.mvp * vec4<f32>(worldPos, 1.0), p.color);
      }
      @fragment
      fn fs_main(in: VO) -> @location(0) vec4<f32> { return in.color; }
    `;
    const shaderModule = this.device.createShaderModule({ code: shaderCode });
    this.particleBuffer = this.device.createBuffer({
      size: 5000 * 32,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    this.particlePipeline = this.device.createRenderPipeline({
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [
          this.device.createBindGroupLayout({
            entries: [
              { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {} },
              {
                binding: 1,
                visibility: GPUShaderStage.VERTEX,
                buffer: { type: "read-only-storage" },
              },
            ],
          }),
        ],
      }),
      vertex: { module: shaderModule, entryPoint: "vs_main" },
      fragment: {
        module: shaderModule,
        entryPoint: "fs_main",
        targets: [
          {
            format,
            blend: {
              color: {
                operation: "add",
                srcFactor: "src-alpha",
                dstFactor: "one-minus-src-alpha",
              },
              alpha: { operation: "add", srcFactor: "one", dstFactor: "one" },
            },
          },
        ],
      },
      primitive: { topology: "triangle-strip" },
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "less",
        format: "depth24plus",
      },
    });
  }

  public resize(w: number, h: number): void {
    this.width = w;
    this.height = h;
    this.recreateDepthTexture();
  }

  public setClippingDistance(dist: number): void {
    this.clippingDistance = dist;
  }

  public setSmoothing(_enabled: boolean): void {
    // WebGPU handles its own anti-aliasing
  }

  public setDebug(_enabled: boolean): void {
    // Debug buffers not yet piped to GPU
  }

  public getHitAt(
    x: number,
    y: number,
    world: World,
    camera: Camera
  ): UnifiedRayHit | null {
    return UniversalPicker.pick(
      world,
      camera,
      x,
      y,
      this.width,
      this.height,
      this.clippingDistance
    );
  }

  private updateInstanceData(world: World): void {
    const data: number[] = [];
    const vol = world.voxelVolume;
    const layers = world.heightLayers;
    const depth = world.depth;
    const width = world.width;

    for (let z = 0; z < layers; z++) {
      for (let y = 0; y < depth; y++) {
        for (let x = 0; x < width; x++) {
          const id = vol.get(z, y, x);
          if (id === 0) continue;

          // Simple exposed face check to optimize instance count
          let exposed = false;
          if (
            x === 0 || x === width - 1 ||
            y === 0 || y === depth - 1 ||
            z === 0 || z === layers - 1
          ) {
            exposed = true;
          } else {
            if (
              vol.get(z, y, x - 1) === 0 || vol.get(z, y, x + 1) === 0 ||
              vol.get(z, y - 1, x) === 0 || vol.get(z, y + 1, x) === 0 ||
              vol.get(z - 1, y, x) === 0 || vol.get(z + 1, y, x) === 0
            ) {
              exposed = true;
            }
          }
          if (exposed) data.push(x, y, z, id);
        }
      }
    }
    this.instanceData = new Float32Array(data);
  }

  public render(
    world: World,
    camera: Camera,
    _target: any,
    _registry: Registry,
    ghostPos?: Vector3 | null
  ): void {
    if (!this.device || !this.context || !this.pipeline) return;

    // Standard MVP transformation
    const view = ProjectionSystem.getViewMatrix(camera);
    const invView = view.getInverse();
    const proj = ProjectionSystem.getProjectionMatrix(camera, this.width, this.height);
    const invProj = proj.getInverse();
    const mvp = proj.clone().multiply(view);

    const uData = new Float32Array(64);
    uData.set(mvp.elements, 0);
    uData.set(invProj.elements, 16);
    uData.set(invView.elements, 32);
    uData.set([camera.position.x, camera.position.y, camera.position.z, 0], 48);
    uData.set([world.width, world.depth, world.heightLayers, 0], 52);
    uData.set([this.width, this.height, this.clippingDistance, 0], 56);
    this.device.queue.writeBuffer(this.uniformBuffer!, 0, uData);

    // Update instances only if world state changed (Dirty Flag optimization)
    if (world.isDirty || this.instanceData.length === 0) {
      this.updateInstanceData(world);
    }

    // Include entities in the instance data
    const entities: number[] = [];
    for (const entity of world.entities.values()) {
        const template = _registry.getEntityTemplate(entity.id);
        const id = template?.type === "player" ? 100 : (template?.type === "box" ? 2 : 1);
        // Drawing entities as simple blocks for now in WebGPU
        entities.push(entity.position.x, entity.position.y, entity.position.z, id);
    }

    let finalInstances = this.instanceData;
    if (ghostPos || entities.length > 0) {
      const extraCount = (ghostPos ? 1 : 0) + (entities.length / 4);
      finalInstances = new Float32Array(this.instanceData.length + extraCount * 4);
      finalInstances.set(this.instanceData);
      let offset = this.instanceData.length;
      if (ghostPos) {
        finalInstances.set([ghostPos.x, ghostPos.y, ghostPos.z, 99], offset);
        offset += 4;
      }
      if (entities.length > 0) {
        finalInstances.set(entities, offset);
      }
    }

    if (finalInstances.length > 0) {
      this.device.queue.writeBuffer(this.voxelBuffer!, 0, finalInstances);
    }

    const commandEncoder = this.device.createCommandEncoder();
    const textureView = this.context.getCurrentTexture().createView();
    const renderPass = commandEncoder.beginRenderPass({
      colorAttachments: [
        {
          view: textureView,
          clearValue: { r: 0.05, g: 0.05, b: 0.1, a: 1.0 },
          loadOp: "clear",
          storeOp: "store",
        },
      ],
      depthStencilAttachment: {
        view: this.depthTexture!.createView(),
        depthClearValue: 1.0,
        depthLoadOp: "clear",
        depthStoreOp: "store",
      },
    });

    if (finalInstances.length > 0) {
      renderPass.setPipeline(this.pipeline);
      renderPass.setVertexBuffer(0, this.vertexBuffer!);
      renderPass.setBindGroup(0, this.bindGroup);
      renderPass.draw(36, finalInstances.length / 4, 0, 0);
    }

    const particles = world.particles.getActiveParticles();
    if (particles.length > 0 && this.particlePipeline) {
      const pData = new Float32Array(particles.length * 8);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        pData.set([p.pos.x, p.pos.y, p.pos.z, p.size * 0.05], i * 8);
        pData.set([1, 0.8, 0.2, p.ttl / p.maxTtl], i * 8 + 4);
      }
      this.device.queue.writeBuffer(this.particleBuffer!, 0, pData);
      const pBindGroup = this.device.createBindGroup({
        layout: this.particlePipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: this.uniformBuffer } },
          { binding: 1, resource: { buffer: this.particleBuffer } },
        ],
      });
      renderPass.setPipeline(this.particlePipeline);
      renderPass.setBindGroup(0, pBindGroup);
      renderPass.draw(4, particles.length, 0, 0);
    }

    renderPass.end();
    this.device.queue.submit([commandEncoder.finish()]);
  }
}
