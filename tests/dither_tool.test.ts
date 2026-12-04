import { DitherTool } from "../core/math/DitherTool.ts";
import { assert } from "../deps.ts";

Deno.test("DitherTool: Bayer Matrix lookup", () => {
  // 8x8 matrix has values [0, 63]
  const val00 = DitherTool.getBayerValue(0, 0);
  assert.assertEquals(val00, 0, "Bayer[0,0] should be 0");

  const val77 = DitherTool.getBayerValue(7, 7);
  assert.assertEquals(val77, 21, "Bayer[7,7] should be 21 based on the provided matrix");
});

Deno.test("DitherTool: Applied Thresholding", () => {
  // For a color intensity of 0.5 (128), and a dither value in the middle
  // We want to ensure it oscillates around the target intensity
  const color = [100, 100, 100];
  const x = 0, y = 0; // Bayer[0,0] = 0
  const dithered = DitherTool.applyDither(color[0], x, y, 0.2);

  // Bayer 0 means subtract 0.5 * strength
  // 100 + (0/64 - 0.5) * 0.2 * 255 = 100 - 0.1 * 255 = 100 - 25.5 = 74.5
  assert.assert(dithered < 100, "Dither at [0,0] should darken the pixel");
});
