import { ProjectionSystem } from "../../core/math/ProjectionSystem.ts";
import { Vector3 } from "../../core/math/Vector3.ts";
import { Camera, ProjectionType } from "../../core/types.ts";
import { L } from "../../deps.ts";

/**
 * Verification Harness for Milestone 1.1: Unified Projection.
 */
export function runProjectionTests() {
  L.info("--- Starting Projection Verification Suite ---");

  const camera: Camera = {
    position: new Vector3(10, 10, 5),
    rotation: new Vector3(0, 0, 0),
    fov: Math.PI / 2,
    zoom: 1.0,
    projection: ProjectionType.Isometric
  };

  const point = new Vector3(15, 15, 5);
  const width = 800;
  const height = 600;

  // Test 1: Isometric Parity
  const isoRes = ProjectionSystem.project(point, camera, width, height);
  // Manual: tw = 30 * cos(pi/6) = 25.98, th = 30 * sin(pi/6) = 15
  // dx = 5, dy = 5, dz = 0
  // px = 400 + (5 - 5) * 25.98 = 400
  // py = 300 + (5 + 5) * 15 - 0 * 30 = 450
  if (isoRes && Math.abs(isoRes.x - 400) < 0.1 && Math.abs(isoRes.y - 450) < 0.1) {
    L.info("[PASS] Proj-01: Isometric parity verified.");
  } else {
    L.error(`[FAIL] Proj-01: Isometric mismatch. Res: ${isoRes?.x}, ${isoRes?.y}`);
  }

  // Test 2: Perspective Center
  camera.projection = ProjectionType.Perspective;
  camera.rotation.y = -Math.PI / 2; // Looking towards -Y
  // point (15, 15, 5) from camera (10, 10, 5)
  // dx = 5, dy = 5, dz = 0
  // yaw = -pi/2 -> cosY = 0, sinY = -1 (of -yaw = pi/2) -> rx = -5, ry = 5
  // wait, -camera.rotation.y = pi/2. cos(pi/2)=0, sin(pi/2)=1.
  // rx = 5*0 - 5*1 = -5. ry = 5*1 + 5*0 = 5.
  // if looking -Y, point (15,15) is behind?
  // let's look towards +X (yaw = 0)
  camera.rotation.y = 0;
  // -yaw = 0. cosY=1, sinY=0.
  // rx = 5*1 - 5*0 = 5. ry = 5*0 + 5*1 = 5.
  // Focal length for 800px width / 90deg FOV is 400.
  // px = 400 + (5 * 400 / 5) = 800.
  // py = 300 + 0 - 0 = 300.
  const persRes = ProjectionSystem.project(point, camera, width, height);
  if (persRes && Math.abs(persRes.x - 800) < 0.1 && Math.abs(persRes.y - 300) < 0.1) {
    L.info("[PASS] Proj-02: Perspective parity verified.");
  } else {
    L.error(`[FAIL] Proj-02: Perspective mismatch. Res: ${persRes?.x}, ${persRes?.y}`);
  }

  L.info("--- Projection Verification Complete ---");
}
