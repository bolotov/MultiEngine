import { Matrix4 } from "../../core/math/Matrix4.ts";
import { Vector3 } from "../../core/math/Vector3.ts";
import { L } from "../../deps.ts";

/**
 * Verification Harness for Milestone 1.2: Matrix Standardisation.
 */
export function runMatrixTests() {
  L.info("--- Starting Matrix Verification Suite ---");

  // Test 1: Identity
  const m = new Matrix4();
  if (m.elements[0] === 1 && m.elements[5] === 1 && m.elements[10] === 1 && m.elements[15] === 1) {
    L.info("[PASS] Mat-01: Identity matrix initialized correctly.");
  } else {
    L.error("[FAIL] Mat-01: Identity matrix mismatch.");
  }

  // Test 2: Inversion
  const rot = new Matrix4().makeRotationZ(Math.PI / 2);
  const inv = rot.clone().invertRotation();
  const identity = rot.multiply(inv);
  if (Math.abs(identity.elements[0] - 1) < 0.001 && Math.abs(identity.elements[5] - 1) < 0.001) {
    L.info("[PASS] Mat-02: Rotation inversion verified.");
  } else {
    L.error("[FAIL] Mat-02: Inversion failed.");
  }

  // Test 3: Translation
  const trans = new Matrix4().makeTranslation(10, 20, 30);
  const v = new Vector3(0, 0, 0);
  const v2 = trans.applyToVector3(v);
  if (v2.x === 10 && v2.y === 20 && v2.z === 30) {
    L.info("[PASS] Mat-03: Translation application verified.");
  } else {
    L.error(`[FAIL] Mat-03: Translation mismatch. Res: ${v2.x}, ${v2.y}, ${v2.z}`);
  }

  L.info("--- Matrix Verification Complete ---");
}
