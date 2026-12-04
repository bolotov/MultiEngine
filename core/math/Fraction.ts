/**
 * Fraction: Arbitrary precision rational numbers using BigInt.
 * Eliminates floating point drift in infinite space simulations.
 */
export class Fraction {
  constructor(public readonly n: bigint, public readonly d: bigint = 1n) {
    if (d === 0n) throw new Error("Denominator cannot be zero");
    // Simple normalization can be added here if needed
  }

  public add(other: Fraction): Fraction {
    return new Fraction(
      this.n * other.d + other.n * this.d,
      this.d * other.d
    ).simplify();
  }

  public sub(other: Fraction): Fraction {
    return new Fraction(
      this.n * other.d - other.n * this.d,
      this.d * other.d
    ).simplify();
  }

  public mul(other: Fraction): Fraction {
    return new Fraction(this.n * other.n, this.d * other.d).simplify();
  }

  public equals(other: Fraction): boolean {
    return this.n * other.d === other.n * this.d;
  }

  public toNumber(): number {
    return Number(this.n) / Number(this.d);
  }

  private simplify(): Fraction {
    const common = this.gcd(this.n < 0n ? -this.n : this.n, this.d < 0n ? -this.d : this.d);
    return new Fraction(this.n / common, this.d / common);
  }

  private gcd(a: bigint, b: bigint): bigint {
    return b === 0n ? a : this.gcd(b, a % b);
  }
}
