import { Vector3 } from "../math/Vector3.ts";

/**
 * UnitSystem: Authoritative mapping between ASCII map units and 3D world units.
 * Standardizes the "Abstract Unit Size" for 1:1 parity.
 */
export class UnitSystem {
  constructor(
    public readonly planarN: number,
    public readonly heightN: number
  ) {}

  /**
   * Maps ASCII character coordinates (ax, ay) to 3D world coordinates.
   * Functional style: returns a new Vector3.
   */
  public charToWorld(ax: number, ay: number, layer: number = 0): Vector3 {
    return new Vector3(
      ax * this.planarN + this.planarN / 2,
      ay * this.planarN + this.planarN / 2,
      layer * this.heightN
    );
  }

  /**
   * Maps 3D world coordinates back to ASCII character indices.
   */
  public worldToChar(x: number, y: number): { ax: number, ay: number } {
    return {
      ax: Math.floor(x / this.planarN),
      ay: Math.floor(y / this.planarN)
    };
  }

  /**
   * Returns the bounding box of an abstract unit in world space.
   */
  public getUnitBounds(ax: number, ay: number) {
    return {
      min: new Vector3(ax * this.planarN, ay * this.planarN, 0),
      max: new Vector3((ax + 1) * this.planarN, (ay + 1) * this.planarN, this.heightN)
    };
  }
}
