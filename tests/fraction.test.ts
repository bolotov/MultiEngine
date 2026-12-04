import { Fraction } from "../core/math/Fraction.ts";
import { assert } from "../deps.ts";

Deno.test("Fraction: Basic Arithmetic", () => {
  const f1 = new Fraction(1n, 2n); // 0.5
  const f2 = new Fraction(1n, 4n); // 0.25

  const sum = f1.add(f2); // 0.75
  assert.assertEquals(sum.n, 3n);
  assert.assertEquals(sum.d, 4n);

  const diff = f1.sub(f2); // 0.25
  assert.assertEquals(diff.n, 1n);
  assert.assertEquals(diff.d, 4n);
});

Deno.test("Fraction: Comparison", () => {
  const f1 = new Fraction(1n, 2n);
  const f2 = new Fraction(2n, 4n);
  assert.assert(f1.equals(f2));
});
