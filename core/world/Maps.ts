/**
 * Unified Map Repository
 *
 * Contains all ASCII level blueprints for the Architectural Engine.
 */

export const MAPS = {
  SAMPLE_MAP: `
Legend:
# = Brick Wall
M = Menger Sponge
@ = Player
B = Cardboard Box
K = Medkit
* = Firework Emitter
Legend:

    ####################
    #         *        #
    #             BK   #
    #   M              #
    #        @         #
    #      *     L J   #
    #                  #
    ####################
  `.trim(),

  RELOAD_ROOM: `
Legend:
# = Brick
@ = Player
Legend:

    ┌─────────┐
    │L        │
    │   @  M  │
    │         │
    └─────────┘
  `.trim(),

  BIOME_PLAINS: `
Legend:
# = Wall
G = Grasslands (Procedural)
@ = Player
Legend:

    ################
    #GGGGGGGGGGGGGG#
    #G  G      J   #
    #G             #
    ################
  `.trim(),

  BIOME_ISLANDS: `
Legend:
I = Floating Islands
@ = Player
Legend:


    ####################
    #         I        #
    #   M     J        #
    #             I    #
    #        @         #
    #    L      a b    #
    #                  #
    ####################
  `.trim()
};
