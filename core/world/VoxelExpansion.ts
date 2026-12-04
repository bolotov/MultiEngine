import { NDArray } from "../../deps.ts";
import { VoxelID } from "../types.ts";

/**
 * StretchInfo defines how each axis of a source pattern should absorb
 * extra target resolution.
 */
export interface StretchInfo {
  cols: boolean[];   // X-axis
  rows: boolean[];   // Y-axis
  layers: boolean[]; // Z-axis
}

/**
 * A Glyph can be a terminal VoxelID, a 2D pattern, or a 3D pattern.
 * Patterns can contain further glyph references (recursive expansion).
 */
export type Glyph = VoxelID | string | any[][] | any[][][];

export interface GlyphRegistry {
  glyphs: Record<string, Glyph>;
  stretches: Record<string, StretchInfo>;
  wholeBlocks: Set<string | number>;         // NXNXN solid blocks
  nonExpandableBlocks: Set<string | number>; // Terminal nodes
  leafBlocks: Set<string | number>;          // Not stretchable in height, terminal
  aliases: Record<string, string>;           // Char-to-Char mapping
}

/**
 * VoxelExpander handles the conversion of symbolic glyphs into concrete
 * voxel volumes. It separates the topological resolution (recursion)
 * from the geometric mapping (stretching).
 */
export class VoxelExpander {
  constructor(
    private registry: GlyphRegistry,
    private maxDepth: number = 4,
    private fallbackMaterial: VoxelID = 1,
    private wasmModule?: any // Optional WASM module for high-performance expansion
  ) {}

  /**
   * High-level entry point to expand a glyph into a target volume.
   */
  public expand(char: string | number, targetShape: number[], depth: number = 0): typeof NDArray {
    // 0. Resolve Alias first
    const resolvedChar = this.registry.aliases?.[char] ?? char;
    const glyph = this.registry.glyphs[resolvedChar] ?? resolvedChar;

    // 1. Handle Leaf Blocks: No height stretch, no recursion.
    // They are rendered only in the bottom-most layer (Z=0).
    if (this.registry.leafBlocks?.has(resolvedChar)) {
      const result = this.createArray(targetShape);

      // If it's a pattern, project it only to the bottom layer
      if (Array.isArray(glyph)) {
         const pattern = glyph as any[][] | any[][][];
         const sourceShape = this.getPatternShape(pattern);
         // Leaf patterns are typically NPxNP (2D). If 3D, take bottom layer.
         const layerPattern = sourceShape.is3D ? (pattern as any[][][])[0] : (pattern as any[][]);

         // Non-expandable means we just place the pattern as-is (clamped/nearest)
         // but definitely not stretched in height.
         for (let y = 0; y < targetShape[1]; y++) {
           for (let x = 0; x < targetShape[2]; x++) {
             const sy = Math.floor(y * sourceShape.rows / targetShape[1]);
             const sx = Math.floor(x * sourceShape.cols / targetShape[2]);
             const subChar = layerPattern[sy][sx];
             if (subChar !== 0 && subChar !== ' ') {
                const material = this.resolveMaterial(subChar);
                result.set(material, 0, y, x); // Set only in layer 0
             }
           }
         }
      } else {
         // Single material leaf
         const material = this.resolveMaterial(glyph);
         result.set(material, 0, Math.floor(targetShape[1]/2), Math.floor(targetShape[2]/2));
      }
      return result;
    }

    // Base Case: Whole block or depth limit
    if (this.isTerminal(resolvedChar, depth)) {
      const material = this.resolveMaterial(resolvedChar);
      if (material !== 0 && depth === 0) console.log(`[VoxelExpander] Resolved '${resolvedChar}' to material ID ${material}`);
      return this.createArray(targetShape).fill(material);
    }

    // Pattern Case: Handle patterns (2D or 3D)
    const pattern = glyph as any[][] | any[][][];
    const sourceShape = this.getPatternShape(pattern);
    const stretch = this.getStretchInfo(char, sourceShape);

    // 1. Generate Mappings (Geometric Stretching)
    const mapX = this.generateStretchMap(sourceShape.cols, targetShape[2], stretch.cols);
    const mapY = this.generateStretchMap(sourceShape.rows, targetShape[1], stretch.rows);
    const mapZ = this.generateStretchMap(sourceShape.layers, targetShape[0], stretch.layers);

    // 2. Resolve Spans
    const spansX = this.getSpans(mapX);
    const spansY = this.getSpans(mapY);
    const spansZ = this.getSpans(mapZ);

    const result = this.createArray(targetShape);

    // 3. Recursive Expansion and Assembly
    for (let i = 0; i < spansZ.length; i++) {
      const sz = spansZ[i];
      for (let j = 0; j < spansY.length; j++) {
        const sy = spansY[j];
        for (let k = 0; k < spansX.length; k++) {
          const sx = spansX[k];
          const subChar = this.samplePattern(pattern, sx.index, sy.index, sz.index);

          if (subChar === 0 || subChar === ' ' || subChar === null) continue;

          const subVolume = this.expand(subChar, [sz.size, sy.size, sx.size], depth + 1);
          result.assign(subVolume, [sz.start, sy.start, sx.start]);
        }
      }
    }

    return result;
  }

  private createArray(shape: number[]): any {
    if (this.wasmModule) {
      return this.wasmModule.zeros(shape);
    }
    return NDArray.zeros(shape);
  }

  private isTerminal(char: string | number, depth: number): boolean {
    if (depth >= this.maxDepth) return true;
    if (typeof char === 'number') return true;
    if (this.registry.wholeBlocks?.has(char)) return true;
    if (this.registry.nonExpandableBlocks?.has(char)) return true;
    if (this.registry.leafBlocks?.has(char)) return true; // Leaf nodes are terminal
    return !this.registry.glyphs?.[char];
  }

  private resolveMaterial(char: string | number): VoxelID {
    if (typeof char === 'number') return char;

    // If it's a whole block, it might have a material ID mapping elsewhere,
    // but for expansion, we use its own ID if numeric or fallback.
    const parsed = parseInt(char, 10);
    return isNaN(parsed) ? this.fallbackMaterial : parsed;
  }

  /**
   * Formalized Stretching Algebra: Maps source indices to target indices.
   *
   * A 'false' (fixed) element takes 1 unit.
   * A 'true' (elastic) element takes (extra_space / elastic_count) units.
   */
  private generateStretchMap(sourceSize: number, targetSize: number, stretchBits: boolean[]): number[] {
    if (targetSize <= sourceSize) {
      // If target is smaller or equal, use nearest neighbor or clamp
      return Array.from({ length: targetSize }, (_, i) =>
        Math.min(sourceSize - 1, Math.floor(i * sourceSize / targetSize))
      );
    }

    const stretchIndices = stretchBits.map((b, i) => b ? i : -1).filter(i => i !== -1);
    const fixedCount = sourceSize - stretchIndices.length;
    const extraSpace = targetSize - fixedCount;

    // If no stretchy parts, fallback to scaling
    if (stretchIndices.length === 0 || extraSpace < 0) {
      return Array.from({ length: targetSize }, (_, i) =>
        Math.min(sourceSize - 1, Math.floor(i * sourceSize / targetSize))
      );
    }

    const perStretch = Math.floor(extraSpace / stretchIndices.length);
    let remainder = extraSpace % stretchIndices.length;

    const map: number[] = [];
    for (let i = 0; i < sourceSize; i++) {
      if (!stretchBits[i]) {
        map.push(i);
      } else {
        const count = perStretch + (remainder > 0 ? 1 : 0);
        for (let r = 0; r < count; r++) map.push(i);
        if (remainder > 0) remainder--;
      }
    }

    // Safety clamp/pad to match targetSize exactly
    while (map.length < targetSize) map.push(sourceSize - 1);
    return map.slice(0, targetSize);
  }

  /**
   * Static helper to extract stretch info from a "Side Mask" pattern.
   * As explained in 'NORMAL HUMAN EXPLANATION of Stretching things.md',
   * row 0 and column 0 are used to encode stretchiness.
   */
  public static extractSideMask(pattern: any[][]): {
    stretch: StretchInfo,
    data: any[][]
  } {
    const rows = pattern.length;
    const cols = pattern[0].length;

    // Row 0 encodes stretchiness for columns
    const colStretch = pattern[0].slice(1).map(v => v === 1 || v === '1');
    // Column 0 encodes stretchiness for rows
    const rowStretch = pattern.slice(1).map(r => r[0] === 1 || r[0] === '1');

    // Extract the actual data (excluding the mask row/col)
    const data = pattern.slice(1).map(r => r.slice(1));

    return {
      stretch: {
        cols: colStretch,
        rows: rowStretch,
        layers: new Array(1).fill(false) // Layers can't be encoded in 2D side mask
      },
      data
    };
  }

  private getSpans(map: number[]): { index: number, start: number, size: number }[] {
    const spans = [];
    if (map.length === 0) return [];
    let current = map[0], start = 0;
    for (let i = 1; i <= map.length; i++) {
      if (i === map.length || map[i] !== current) {
        spans.push({ index: current, start, size: i - start });
        if (i < map.length) { current = map[i]; start = i; }
      }
    }
    return spans;
  }

  private getPatternShape(pattern: any): { layers: number, rows: number, cols: number, is3D: boolean } {
    const is3D = Array.isArray(pattern[0]?.[0]);
    if (is3D) {
      return { is3D: true, layers: pattern.length, rows: pattern[0].length, cols: pattern[0][0].length };
    }
    return { is3D: false, layers: 1, rows: pattern.length, cols: pattern[0].length };
  }

  private getStretchInfo(char: string | number, shape: any): StretchInfo {
    return this.registry.stretches[char] || {
      cols: new Array(shape.cols).fill(false),
      rows: new Array(shape.rows).fill(false),
      layers: new Array(shape.layers).fill(false)
    };
  }

  private samplePattern(pattern: any, x: number, y: number, z: number): any {
    const is3D = Array.isArray(pattern[0]?.[0]);
    return is3D ? pattern[z]?.[y]?.[x] : pattern[y]?.[x];
  }
}
