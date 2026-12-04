import { Humanoid } from "../../core/anim/Humanoid.ts";
import { Vector3 } from "../../core/math/Vector3.ts";
import { L } from "../../deps.ts";

/**
 * Verification Harness for Milestone 4: Humanoid Kinematics.
 */
export function runRigTests() {
  L.info("--- Starting Humanoid Rig Verification Suite ---");

  const human = new Humanoid();
  const origin = new Vector3(0, 0, 0);

  // Test 1: Skeleton Integrity
  if (human.root.children.length === 3) {
    L.info("[PASS] Rig-01: Correct nested child count (LegL, LegR, Spine)");
  } else {
    L.error(`[FAIL] Rig-01: Child count mismatch. Count: ${human.root.children.length}`);
  }

  // Test 2: Joint Distance Invariant
  human.update(0, 0, 0, origin);
  const legLen = human.legL.worldPos.distanceTo(human.legL.endPos);
  if (Math.abs(legLen - 0.9) < 0.001) {
    L.info("[PASS] Rig-02: Bone length invariant maintained during update");
  } else {
    L.error(`[FAIL] Rig-02: Bone length drift detected. Length: ${legLen}`);
  }

  // Test 5: Dynamic Invariant (Walking)
  human.update(0.5, 0.5, 0, origin); // Advance cycle
  const legLen2 = human.legL.worldPos.distanceTo(human.legL.endPos);
  if (Math.abs(legLen2 - 0.9) < 0.001) {
    L.info("[PASS] Rig-05: Bone length invariant maintained during animation");
  } else {
    L.error(`[FAIL] Rig-05: Bone length drift during animation! Length: ${legLen2}`);
  }

  // Test 3: Rotation Invariant (Rig Cohesion)
  human.update(0.016, 0.1, Math.PI / 2, origin); // Rotate 90 deg
  const hipDist = human.legL.worldPos.distanceTo(human.legR.worldPos);
  if (Math.abs(hipDist - 0.3) < 0.001) {
    L.info("[PASS] Rig-03: Hip width maintained after 90 degree turn");
  } else {
    L.error(`[FAIL] Rig-03: Hips detached during rotation! Dist: ${hipDist}`);
  }

  // Test 4: Hierarchy Propagation (Pelvis to Head)
  // When rotating 90 deg around Z (Yaw), X-offset of Head should become Y-offset
  // Head is at offset (0, 0, 0.6) from Spine, Spine is at (0, 0, 0) from Pelvis
  // Wait, in my Humanoid.ts:
  // root (pelvis) at Z=0.9
  // spine offset (0,0,0)
  // neck offset (0,0,0.6)
  // head offset (0,0,0.1)
  // so head is at Z=0.9+0.6+0.1 = 1.6
  // let's check XY displacement if we added some
  if (Math.abs(human.head.worldPos.z - 1.6) < 0.1) {
      L.info("[PASS] Rig-04: Vertical hierarchy propagation verified.");
  } else {
      L.error(`[FAIL] Rig-04: Head vertical position mismatch. Z: ${human.head.worldPos.z}`);
  }

  L.info("--- Humanoid Rig Verification Complete ---");
}
