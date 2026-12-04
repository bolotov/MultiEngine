import { Vector3 } from "../../core/math/Vector3.ts";
import { Intersections } from "../../core/math/Intersections.ts";
import { L } from "../../deps.ts";

/**
 * Verification Harness for Milestone 1.0: Analytical Intersections.
 */
export function runIntersectionTests() {
  L.info("--- Starting Intersection Verification Suite ---");

  // Test 1: Ray-AABB Hit (Center)
  const origin = new Vector3(0, 0, 5);
  const direction = new Vector3(0, 0, -1);
  const min = new Vector3(-1, -1, -1);
  const max = new Vector3(1, 1, 1);

  const hit = Intersections.rayAABB(origin, direction, min, max);
  if (hit && Math.abs(hit.t - 4.0) < 0.001 && hit.normal.z === 1) {
    L.info("[PASS] Int-01: Direct AABB hit from +Z");
  } else {
    L.error(`[FAIL] Int-01: AABB hit failed. T: ${hit?.t}, Normal: ${hit?.normal.z}`);
  }

  // Test 2: Ray-Sphere Hit
  const sCenter = new Vector3(10, 0, 0);
  const sRadius = 2.0;
  const sOrigin = new Vector3(0, 0, 0);
  const sDir = new Vector3(1, 0, 0);

  const sT = Intersections.raySphere(sOrigin, sDir, sCenter, sRadius);
  if (Math.abs(sT - 8.0) < 0.001) {
    L.info("[PASS] Int-02: Direct Sphere hit from origin");
  } else {
    L.error(`[FAIL] Int-02: Sphere hit failed. T: ${sT}`);
  }

  L.info("--- Intersection Verification Complete ---");
}
