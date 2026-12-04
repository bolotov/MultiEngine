import { GJK } from "../core/math/GJK.ts";
import { Vector3 } from "../core/math/Vector3.ts";
import { assert } from "../deps.ts";

Deno.test("GJK: Overlapping Boxes", () => {
  // Box 1: [0,0,0] to [1,1,1]
  const box1 = [
    new Vector3(0,0,0), new Vector3(1,0,0), new Vector3(0,1,0), new Vector3(1,1,0),
    new Vector3(0,0,1), new Vector3(1,0,1), new Vector3(0,1,1), new Vector3(1,1,1)
  ];

  // Box 2: [0.5, 0.5, 0.5] to [1.5, 1.5, 1.5]
  const box2 = [
    new Vector3(0.5,0.5,0.5), new Vector3(1.5,0.5,0.5), new Vector3(0.5,1.5,0.5), new Vector3(1.5,1.5,0.5),
    new Vector3(0.5,0.5,1.5), new Vector3(1.5,0.5,1.5), new Vector3(0.5,1.5,1.5), new Vector3(1.5,1.5,1.5)
  ];

  const colliding = GJK.test(box1, box2);
  assert.assert(colliding, "Overlapping boxes should collide");
});

Deno.test("GJK: Separated Boxes", () => {
  const box1 = [
    new Vector3(0,0,0), new Vector3(1,0,0), new Vector3(0,1,0), new Vector3(1,1,0),
    new Vector3(0,0,1), new Vector3(1,0,1), new Vector3(0,1,1), new Vector3(1,1,1)
  ];

  // Box 2: [2, 2, 2] to [3, 3, 3]
  const box2 = [
    new Vector3(2,2,2), new Vector3(3,2,2), new Vector3(2,3,2), new Vector3(3,3,2),
    new Vector3(2,2,3), new Vector3(3,2,3), new Vector3(2,3,3), new Vector3(3,3,3)
  ];

  const colliding = GJK.test(box1, box2);
  assert.assert(!colliding, "Separated boxes should not collide");
});
