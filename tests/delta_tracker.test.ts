import { DeltaTracker } from "../core/world/DeltaTracker.ts";
import { assert } from "../deps.ts";

Deno.test("DeltaTracker: Tracking dirty regions", () => {
  const tracker = new DeltaTracker(64, 64, 8); // x,y,z size

  tracker.markDirty(10, 10, 0);
  assert.assert(tracker.isDirty(10, 10, 0));
  assert.assert(!tracker.isDirty(0, 0, 0));

  const dirtyRegions = tracker.getDirtyRegions();
  assert.assert(dirtyRegions.length > 0);

  tracker.clear();
  assert.assert(!tracker.isDirty(10, 10, 0));
});
