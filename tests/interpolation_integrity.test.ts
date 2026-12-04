import { SmoothingTool } from "../core/math/SmoothingTool.ts";
import { assert } from "../deps.ts";

Deno.test("SmoothingTool: Bilinear Interpolation Precision", () => {
  // 1. Setup a dummy heightmap (4x4)
  // [ 0, 10, 0, 0 ]
  // [ 0,  0, 0, 0 ]
  const heights = new Float32Array(16);
  heights[1] = 10;

  // 2. Sample at center of (0,0) and (1,0) -> (0.5, 0)
  // h00 = heights[0]=0, h10 = heights[1]=10
  // Expected = 5
  const mid = SmoothingTool.sampleHeight(0.5, 0, heights, 4);
  assert.assertEquals(mid, 5, "Bilinear interpolation failed at midpoint");

  // 3. Sample exactly at a corner
  const corner = SmoothingTool.sampleHeight(1, 0, heights, 4);
  assert.assertEquals(corner, 10, "Bilinear interpolation failed at exact corner");
});
