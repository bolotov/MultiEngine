/**
 * DitherTool: High-performance screenspace dithering kernels.
 * Implements Bayer 8x8 matrix thresholding for high-fidelity 8-bit aesthetic.
 */
export class DitherTool {
  private static readonly BAYER_8x8 = new Uint8Array([
    0, 32, 8, 40, 2, 34, 10, 42,
    48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38,
    60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41,
    51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37,
    63, 31, 55, 23, 61, 29, 53, 21
  ]);

  /**
   * Returns the threshold value from the 8x8 Bayer matrix.
   */
  public static getBayerValue(x: number, y: number): number {
    return this.BAYER_8x8[(y & 7) * 8 + (x & 7)];
  }

  /**
   * Applies screenspace dithering to a single color channel.
   * Functional style: returns the dithered value.
   */
  public static applyDither(value: number, x: number, y: number, strength: number = 0.1): number {
    const threshold = this.getBayerValue(x, y);
    // Map [0, 63] to [-0.5, 0.5] range
    const offset = (threshold / 64.0) - 0.5;
    return Math.max(0, Math.min(255, value + offset * strength * 255));
  }

  /**
   * Applies dither to an entire RGBA pixel.
   */
  public static ditherPixel(r: number, g: number, b: number, x: number, y: number, strength: number = 0.1): [number, number, number] {
    return [
      this.applyDither(r, x, y, strength),
      this.applyDither(g, x, y, strength),
      this.applyDither(b, x, y, strength)
    ];
  }
}
