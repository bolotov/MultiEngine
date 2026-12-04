/**
 * SmoothingKernels: Pluggable algorithms for heightmap and voxel mesh refinement.
 */
export class SmoothingKernels {
  /**
   * 3x3 Box Blur (Fast Gaussian approximation).
   */
  public static gaussian3x3(data: Float32Array, width: number, depth: number): Float32Array {
    const result = new Float32Array(data.length);
    for (let y = 0; y < depth; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ny = y + dy, nx = x + dx;
            if (ny >= 0 && ny < depth && nx >= 0 && nx < width) {
              sum += data[ny * width + nx];
              count++;
            }
          }
        }
        result[y * width + x] = sum / count;
      }
    }
    return result;
  }

  /**
   * 5x5 Higher-Order Gaussian Blur for ultra-smooth surfaces.
   */
  public static gaussian5x5(data: Float32Array, width: number, depth: number): Float32Array {
    const result = new Float32Array(data.length);
    for (let y = 0; y < depth; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0, count = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const ny = y + dy, nx = x + dx;
            if (ny >= 0 && ny < depth && nx >= 0 && nx < width) {
              sum += data[ny * width + nx];
              count++;
            }
          }
        }
        result[y * width + x] = sum / count;
      }
    }
    return result;
  }

  /**
   * Centroid Pull: Moves height towards local average (Laplacian-like).
   */
  public static centroidPull(data: Float32Array, width: number, depth: number, weight: number = 0.5): Float32Array {
    const blurred = this.gaussian3x3(data, width, depth);
    const result = new Float32Array(data.length);
    for (let i = 0; i < data.length; i++) {
      result[i] = data[i] * (1 - weight) + blurred[i] * weight;
    }
    return result;
  }
}
