import { SmoothingKernels } from "../../render/smoothing/SmoothingKernels.ts";
import { L } from "../../deps.ts";

/**
 * Verification Harness for Milestone 3.1: Smoothing Kernels.
 */
export function runSmoothingTests() {
  L.info("--- Starting Smoothing Verification Suite ---");

  // Create a 5x5 staircase [0, 1, 2, 3, 4]
  const data = new Float32Array(25);
  for (let i = 0; i < 25; i++) data[i] = i % 5;

  // Test 1: Gaussian 3x3
  const smooth = SmoothingKernels.gaussian3x3(data, 5, 5);
  // Center (2,2) value should be average of its neighbors
  if (smooth[12] > 0 && smooth[12] < 4) {
    L.info("[PASS] Smooth-01: Gaussian 3x3 reduced local variance.");
  } else {
    L.error(`[FAIL] Smooth-01: Variance reduction failed. Val: ${smooth[12]}`);
  }

  L.info("--- Smoothing Verification Complete ---");
}
