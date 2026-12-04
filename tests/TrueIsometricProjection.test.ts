import { assert } from "../deps.ts";
import { ProjectionSystem, TRUE_ISOMETRIC_PITCH } from "../core/math/ProjectionSystem.ts";
import { Camera, ProjectionType, Vector3 } from "../core/types.ts";

Deno.test("True isometric camera projects all three world axes at equal scale", () => {
  const yaw = Math.PI / 4;
  const target = new Vector3(10, 10, 5);
  const forward = new Vector3(
    -Math.cos(TRUE_ISOMETRIC_PITCH) * Math.sin(yaw),
    Math.cos(TRUE_ISOMETRIC_PITCH) * Math.cos(yaw),
    Math.sin(TRUE_ISOMETRIC_PITCH),
  );
  const camera: Camera = {
    position: target.clone().sub(forward.multiplyScalar(500)),
    rotation: new Vector3(TRUE_ISOMETRIC_PITCH, yaw, 0),
    zoom: 1,
    fov: Math.PI / 2,
    projection: ProjectionType.Isometric,
    isMathProper: true,
  };

  const origin = ProjectionSystem.project(target, camera, 600, 600)!;
  const axisLengths = [
    new Vector3(1, 0, 0),
    new Vector3(0, 1, 0),
    new Vector3(0, 0, 1),
  ].map((axis) => {
    const projected = ProjectionSystem.project(target.clone().add(axis), camera, 600, 600)!;
    return Math.hypot(projected.x - origin.x, projected.y - origin.y);
  });

  assert.assert(
    axisLengths.every((length) => Math.abs(length - axisLengths[0]) < 1e-3),
    `Isometric axis scales differ: ${axisLengths.join(", ")}`,
  );
});
