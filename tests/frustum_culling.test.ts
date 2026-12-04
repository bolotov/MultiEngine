import { FrustumCuller } from "../core/math/FrustumCuller.ts";
import { Camera } from "../core/types.ts";
import { Vector3 } from "../core/math/Vector3.ts";
import { assert } from "../deps.ts";

Deno.test("FrustumCuller: Bounding Box check", () => {
  const camera: Camera = {
    position: new Vector3(0, 0, 10),
    rotation: new Vector3(0, 0, 0), // Looking North (+Y)
    fov: Math.PI / 2,
    zoom: 1,
    projection: "perspective"
  };

  const culler = new FrustumCuller(camera);

  // Point in front
  assert.assert(culler.isPointInFrustum(new Vector3(0, 5, 10)), "Point in front should be in frustum");

  // Point behind
  assert.assert(!culler.isPointInFrustum(new Vector3(0, -5, 10)), "Point behind should be culled");
});
