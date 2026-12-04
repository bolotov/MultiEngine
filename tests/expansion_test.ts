import { VoxelExpander, GlyphRegistry } from "../core/world/VoxelExpansion.ts";
import { assert } from "../deps.ts";

Deno.test("VoxelExpander: 3x3 expansion with stretching", () => {
  const registry: GlyphRegistry = {
    glyphs: {
      '#': [[1,0,1],[0,1,0],[1,0,1]] // X-pattern
    },
    stretches: {
      '#': {
        cols: [false, true, false],
        rows: [false, true, false],
        layers: [false, false, false]
      }
    },
    terminalBlocks: new Set([1])
  };

  const expander = new VoxelExpander(registry);

  // Expand to 5x5 (middle col/row should double)
  const result = expander.expand('#', [1, 5, 5]);

  // Expected indices for 3 -> 5 stretching: [0, 1, 1, 1, 2]
  // Middle solid (1,1) becomes 3x3 solid block
  assert.assertEquals(result.get(0, 2, 2), 1);
  assert.assertEquals(result.get(0, 1, 1), 1);
  assert.assertEquals(result.get(0, 0, 0), 1);
  assert.assertEquals(result.get(0, 0, 1), 0); // Stretch gap

  console.log("Expansion test passed.");
});
