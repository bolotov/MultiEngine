/**
 * NoiseTool: Deterministic noise and mottling kernels for procedural generation.
 * Ported from high-performance shader logic for CPU/GPU parity.
 */
export class NoiseTool {
  /**
   * Deterministic 3D Hash function.
   */
  public static hash3(x: number, y: number, z: number): number {
    const dot = (x * 12.9898 + y * 78.233 + z * 45.164);
    const s = Math.sin(dot) * 43758.5453123;
    return s - Math.floor(s);
  }

  /**
   * Returns a mottling value [0, 1] for a world position.
   */
  public static mottle(x: number, y: number, z: number, scale: number = 2.0): number {
    const h = this.hash3(Math.floor(x * scale), Math.floor(y * scale), Math.floor(z * scale));
    return h;
  }
}
