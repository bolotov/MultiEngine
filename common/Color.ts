/**
 * Utility class for color manipulation and conversion.
 */
export class Color {
  /**
   * Parses a hex color string (#RRGGBBAA) into an array of integers.
   *
   * @param hex The hex string to parse.
   * @returns An array containing [R, G, B, A].
   */
  public static parseHex(hex: string): [number, number, number, number] {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const a = hex.length > 7 ? parseInt(hex.slice(7, 9), 16) : 255;
    return [r, g, b, a];
  }

  /**
   * Applies a shading factor to a hex color and returns an RGB(A) string.
   *
   * @param hex The base hex color.
   * @param factor The shading factor (0.0 to 1.0).
   * @returns A CSS-compatible rgb() or rgba() string.
   */
  public static shadeToCss(hex: string, factor: number): string {
    const [r, g, b, a] = this.parseHex(hex);
    const sr = Math.floor(r * factor);
    const sg = Math.floor(g * factor);
    const sb = Math.floor(b * factor);

    if (a < 255) {
      return `rgba(${sr},${sg},${sb},${(a / 255).toFixed(2)})`;
    }
    return `rgb(${sr},${sg},${sb})`;
  }
}
