import { GlyphRegistry, StretchInfo } from "./VoxelExpansion.ts";

/**
 * Declarative Font format as seen in legacy projects.
 */
export interface LegacyFont {
  N: number;
  CHAR_EXPANSION?: Record<string, any[][]>;
  THREE_D_ELEMENTS?: Record<string, any[][][]>;
  WHOLE_BLOCKS?: string[];
  NON_EXPANDABLE_BLOCKS?: string[];
  LEAF_BLOCKS?: string[];
  ALIASES?: Record<string, string>;
}

export class GlyphLoader {
  /**
   * Loads a legacy font structure into a unified GlyphRegistry.
   */
  public static loadLegacy(font: LegacyFont): GlyphRegistry {
    const registry: GlyphRegistry = {
      glyphs: {},
      stretches: {},
      wholeBlocks: new Set(font.WHOLE_BLOCKS || []),
      nonExpandableBlocks: new Set(font.NON_EXPANDABLE_BLOCKS || []),
      leafBlocks: new Set(font.LEAF_BLOCKS || []),
      aliases: font.ALIASES || {},
    };

    // Load 2D patterns
    if (font.CHAR_EXPANSION) {
      for (const [char, pattern] of Object.entries(font.CHAR_EXPANSION)) {
        registry.glyphs[char] = pattern;
        // Default stretch for 3x3: middle is stretchy
        if (font.N === 3) {
          registry.stretches[char] = this.getDefault3x3Stretch();
        }
      }
    }

    // Load 3D patterns
    if (font.THREE_D_ELEMENTS) {
      for (const [char, pattern] of Object.entries(font.THREE_D_ELEMENTS)) {
        registry.glyphs[char] = pattern;
        if (font.N === 3) {
          registry.stretches[char] = this.getDefault3x3Stretch();
        }
      }
    }

    return registry;
  }

  private static getDefault3x3Stretch(): StretchInfo {
    return {
      cols: [false, true, false],
      rows: [false, true, false],
      layers: [false, true, false]
    };
  }
}
