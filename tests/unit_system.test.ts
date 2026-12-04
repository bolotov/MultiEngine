import { UnitSystem } from "../core/world/UnitSystem.ts";
import { assert } from "../deps.ts";

Deno.test("UnitSystem: Character to World mapping", () => {
  const units = new UnitSystem(3, 8); // 3x3 planar, 8 height

  // Character at (1, 1) in map
  const worldPos = units.charToWorld(1, 1);
  // Expected: 1 * 3 + 3/2 = 4.5
  assert.assertEquals(worldPos.x, 4.5);
  assert.assertEquals(worldPos.y, 4.5);
  assert.assertEquals(worldPos.z, 0);
});

Deno.test("UnitSystem: World to Character mapping", () => {
  const units = new UnitSystem(3, 8);

  const charPos = units.worldToChar(4.5, 4.5);
  assert.assertEquals(charPos.ax, 1);
  assert.assertEquals(charPos.ay, 1);
});
