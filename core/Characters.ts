import { LegacyFont } from "./GlyphLoader.ts";

/**
 * Unified Character & Font Definitions
 *
 * Defines the 3D expansions and whole blocks for the Voxel Engine.
 */

export const FONT_DATA_3x3: LegacyFont = {
  N: 3,
  CHAR_EXPANSION: {
    '#': [[1,1,1],[1,1,1],[1,1,1]],
    '─': [[0,0,0],[1,1,1],[0,0,0]],
    '│': [[0,1,0],[0,1,0],[0,1,0]],
    '┼': [[0,1,0],[1,1,1],[0,1,0]],
    '┌': [[0,0,0],[0,1,1],[0,1,0]],
    '┐': [[0,0,0],[1,1,0],[0,1,0]],
    '└': [[0,1,0],[0,1,1],[0,0,0]],
    '┘': [[0,1,0],[1,1,0],[0,0,0]],
    '.': [[0,0,0],[0,1,0],[0,0,0]],
    ',': [[0,0,0],[0,0,0],[0,1,0]],
    'a': [[10,10,10],[10,10,10],[10,10,10]],
    'b': [[11,11,11],[11,11,11],[11,11,11]],
  },
  THREE_D_ELEMENTS: {
    'M': [
      [['M','M','M'],['M', 0 ,'M'],['M','M','M']],
      [['M', 0 ,'M'],[ 0 , 0 , 0 ],['M', 0 ,'M']],
      [['M','M','M'],['M', 0 ,'M'],['M','M','M']]
    ],
    'L': [
      [['1','1','1'],['1','1','0'],['1','0','0']],
      [['1','1','1'],['1','1','0'],['1','0','0']],
      [['1','1','1'],['1','1','0'],['1','0','0']]
    ],
    'J': [
              [
                  ['1','0','0'],
                  ['1','1','0'],
                  ['1','1','1']
              ],
              [
                  ['1','0','0'],
                  ['1','1','0'],
                  ['1','0','0']
              ],
              [
                  ['1','1','1'],
                  ['1','1','0'],
                  ['1','0','0']
              ]
    ]
  },
  WHOLE_BLOCKS: ['1', '2'],
  // LEAF_BLOCKS: Authoritative "Atom" characters that are terminal,
  // not stretchable in height, and rendered only at Z=0.
  LEAF_BLOCKS: [',', '.', 'k', 'b', 'i', 'p', 'x', '+', 'o', 'v', '*'],
  // ALIASES: Maps map symbols to their visual representation.
  // This allows multiple item types to share the same small voxel pattern.
  ALIASES: {
    'K': ',', // Medkit
    'B': ',', // Box
    'P': ',', // Pill/Small
    'I': ',', // Item
    'o': '.', // Floor marker
    '+': ',', // Aid
    '*': '.', // Emitter visual base
  }
};
