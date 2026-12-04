import { World } from "./World.ts";
import { Registry } from "./Registry.ts";
import { VoxelExpander } from "./VoxelExpansion.ts";
import { Player } from "../entities/Player.ts";
import { Item } from "../entities/Item.ts";
import { Box } from "../entities/Box.ts";
import { Emitter } from "../entities/Emitter.ts";
import { PhysicsEngine } from "../Physics.ts";
import { BiomeGenerators } from "../gen/BiomeGenerators.ts";
import { UnitSystem } from "./UnitSystem.ts";

/**
 * LevelLoader parses ASCII maps and populates the world with
 * voxels and entities.
 */
export class LevelLoader {
  constructor(
    private registry: Registry,
    private expander: VoxelExpander,
    private physics: PhysicsEngine
  ) {}

  public load(
    ascii: string,
    world: World,
    options: { planarN: number; heightN: number },
    existingPlayer?: Player
  ): void {
    const lines = this.parseLines(ascii);
    if (lines.length === 0) return;

    const { planarN, heightN } = options;
    const unitSystem = new UnitSystem(planarN, heightN);

    lines.forEach((line, ay) => {
      for (let ax = 0; ax < line.length; ax++) {
        const char = line[ax];
        if (char === " " || char === "0") continue;

        const templateId = this.registry.getTemplateIdForChar(char);
        const worldPos = unitSystem.charToWorld(ax, ay, 0);
        worldPos.z = 0.1; // Default floor offset

        if (templateId) {
          const template = this.registry.getEntityTemplate(templateId);
          if (template?.type === "player" && existingPlayer) {
            existingPlayer.position.copy(worldPos);
            existingPlayer.velZ = 0;
            continue;
          }
          this.spawnFromTemplate(templateId, worldPos.x, worldPos.y, worldPos.z, world);

          // FIX: Prevent visual ghosting by choosing exactly one strategy
          if (template?.renderType !== "voxel") continue;
        }

        let subVolume;
        const bounds = unitSystem.getUnitBounds(ax, ay);

        if (char === "G") {
          subVolume = BiomeGenerators.generatePlains([heightN, planarN, planarN], bounds.min.x, bounds.min.y);
        } else if (char === "I") {
          subVolume = BiomeGenerators.generateIslands([heightN, planarN, planarN], bounds.min.x, bounds.min.y);
        } else {
          subVolume = this.expander.expand(char, [heightN, planarN, planarN]);
        }

        world.voxelVolume.assign(subVolume, [0, bounds.min.y, bounds.min.x]);
      }
    });

    world.refreshOccupancy();
  }

  public spawnFromTemplate(templateId: string, x: number, y: number, z: number, world: World): any {
    const template = this.registry.getEntityTemplate(templateId);
    if (!template) return null;

    let entity;
    if (template.type === "player") entity = new Player(this.physics);
    else if (template.type === "box") entity = new Box(template);
    else if (template.id === "emitter") entity = new Emitter(template.id, world);
    else entity = new Item(template);

    entity.position.set(x, y, z);
    world.addEntity(entity as any);
    return entity;
  }

  private parseLines(ascii: string): string[] {
    const rawLines = ascii.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    let mapStartIndex = 0;
    for (let i = 0; i < rawLines.length; i++) if (rawLines[i].includes("Legend:")) mapStartIndex = i + 1;
    const potentialMapLines = rawLines.slice(mapStartIndex);
    const architecturalLines = potentialMapLines.filter(l => {
        const t = l.trim();
        return t !== "" && !/^\s*(;|\/\/|===|Legend:)/.test(l) && !t.includes("=");
    });
    if (architecturalLines.length === 0) return [];
    let minIndent = Infinity;
    architecturalLines.forEach(line => {
      const match = line.match(/^(\s*)/);
      if (match && line.trim().length > 0) minIndent = Math.min(minIndent, match[1].length);
    });
    if (minIndent === Infinity) minIndent = 0;
    return architecturalLines.map(line => line.substring(minIndent));
  }
}
