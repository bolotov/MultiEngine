import { NoiseTool } from "../core/math/NoiseTool.ts";
import { assert } from "../deps.ts";

Deno.test("NoiseTool: Hash consistency", () => {
  const h1 = NoiseTool.hash3(1, 2, 3);
  const h2 = NoiseTool.hash3(1, 2, 3);
  const h3 = NoiseTool.hash3(4, 5, 6);

  assert.assertEquals(h1, h2, "Hash should be deterministic");
  assert.assert(h1 !== h3, "Hash should differ for different inputs");
});

Deno.test("NoiseTool: Mottling value range", () => {
  const val = NoiseTool.mottle(10, 10, 10);
  assert.assert(val >= 0 && val <= 1, "Mottle should return value in [0, 1]");
});
