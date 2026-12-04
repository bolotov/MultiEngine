import { Registry } from "../../core/world/Registry.ts";
import { L } from "../../deps.ts";

/**
 * Verification Harness for Registry logic.
 */
export function runRegistryTests() {
  L.info("--- Starting Registry Verification Suite ---");

  const registry = new Registry();

  // Test 1: Material Registration
  registry.registerMaterial({ id: 1, name: "brick", color: "#f00", collision: "solid" });
  if (registry.getMaterial(1).name === "brick") {
    L.info("[PASS] Reg-01: Material registration verified.");
  } else {
    L.error("[FAIL] Reg-01: Material retrieval failed.");
  }

  // Test 2: Char Mapping
  registry.registerEntityTemplate({
    id: "medkit",
    type: "item",
    dimensions: { width: 0.5, height: 0.3, depth: 0.4 },
    weight: 1.2,
    material: "plastic"
  });
  registry.mapCharToTemplate("K", "medkit");

  if (registry.getTemplateIdForChar("K") === "medkit") {
    L.info("[PASS] Reg-02: Character mapping verified.");
  } else {
    L.error("[FAIL] Reg-02: Char-to-Template map failed.");
  }

  L.info("--- Registry Verification Complete ---");
}
