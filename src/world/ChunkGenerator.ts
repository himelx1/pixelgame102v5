import { biomeIdToByte, byteToBiomeId } from '../config/biomes';
import { CHUNK_SIZE } from '../config/constants';
import {
  BiomeId,
  ChunkData,
  InventorySlot,
  NodeKind,
  TileId,
  WorldGenPreset,
  WorldStructure,
} from '../core/Types';
import { createResourceNode } from '../entities/ResourceNode';
import { createStructure } from '../entities/Structure';
import { hashFloat } from '../utils/Hash';
import { BiomeGenerator, SubRegionKind } from './BiomeGenerator';
import { createEmptyChunk } from './Chunk';
import { LandmarkGenerator, PlannedWorldStructure } from './LandmarkGenerator';
import { GeneratedVillageBundle, VillageGenerator } from './VillageGenerator';

export interface ChunkGenerationResult {
  chunk: ChunkData;
  villageBundle: GeneratedVillageBundle | null;
  extraStructures: WorldStructure[];
}

function isWater(tile: TileId): boolean {
  return tile === TileId.DEEP_WATER || tile === TileId.SHALLOW_WATER;
}

export class ChunkGenerator {
  private readonly biomeGen: BiomeGenerator;
  public readonly landmarkGen: LandmarkGenerator;
  private readonly villageGen: VillageGenerator;

  constructor(private readonly seed: number, preset: WorldGenPreset = 'classic') {
    this.biomeGen = new BiomeGenerator(seed, preset);
    this.landmarkGen = new LandmarkGenerator(seed);
    this.villageGen = new VillageGenerator(seed);
  }

  generateChunkWithExtras(cx: number, cy: number): ChunkGenerationResult {
    const chunk = createEmptyChunk(cx, cy);
    const baseWx = cx * CHUNK_SIZE;
    const baseWy = cy * CHUNK_SIZE;

    const biomeCounts: Record<BiomeId, number> = {
      NORMAL: 0,
      JUNGLE: 0,
      DESERT: 0,
      SNOW: 0,
      SWAMP: 0,
      SAVANNA: 0,
      TAIGA: 0,
    };
    const subRegions: SubRegionKind[] = new Array(CHUNK_SIZE * CHUNK_SIZE);
    const isPaths: boolean[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = baseWx + lx;
        const ty = baseWy + ly;
        const sample = this.biomeGen.sample(tx, ty);
        const idx = ly * CHUNK_SIZE + lx;

        chunk.tiles[idx] = sample.tile;
        chunk.biomes[idx] = biomeIdToByte(sample.biome);
        chunk.heights[idx] = sample.heightTier;
        chunk.variant[idx] = Math.floor(hashFloat(this.seed, tx, ty, 77) * 8);
        chunk.wetness[idx] = isWater(sample.tile) ? 1 : sample.biome === 'SWAMP' ? 0.52 : 0.1;
        chunk.snowCover[idx] = sample.biome === 'SNOW' && sample.tile === TileId.SNOW ? 0.65 : 0;

        // Ground floral, grass tufts & lily pad decor
        const decorRoll = hashFloat(this.seed, tx, ty, 209);
        if (sample.tile === TileId.SHALLOW_WATER && decorRoll < 0.12) {
          chunk.decor[idx] = 1;
        } else if (!isWater(sample.tile) && sample.tile !== TileId.LAVA_CRUST && decorRoll < 0.34) {
          chunk.decor[idx] = 1 + (Math.floor(decorRoll * 16) % 3);
        }

        subRegions[idx] = sample.subRegion;
        isPaths[idx] = sample.isPath;
        biomeCounts[sample.biome]++;
      }
    }

    let dominantBiome: BiomeId = 'NORMAL';
    let maxCount = biomeCounts.NORMAL;
    (['JUNGLE', 'DESERT', 'SNOW', 'SWAMP', 'SAVANNA', 'TAIGA'] as BiomeId[]).forEach((b) => {
      if (biomeCounts[b] > maxCount) {
        maxCount = biomeCounts[b];
        dominantBiome = b;
      }
    });

    const plannedLandmark = this.landmarkGen.getPlannedForChunk(cx, cy);
    const villageBundle = plannedLandmark ? null : this.villageGen.tryBuildVillageInChunk(chunk, dominantBiome);
    const extraStructures: WorldStructure[] = [];

    if (plannedLandmark) {
      const landmark = this.landmarkGen.tryGenerateLandmark(cx, cy, dominantBiome, () => true);
      if (landmark) {
        chunk.landmark = landmark;
        this.decoratePlannedLandmark(chunk, plannedLandmark, extraStructures);
      }
    }

    // Ramp, Stone Stairs & Cliff Alcove Cave Solver
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        const tile = chunk.tiles[idx] as TileId;
        if (isWater(tile) || tile === TileId.LAVA_CRUST) continue;
        const h = chunk.heights[idx];

        let rampMask = 0;
        let maxDropFacingCamera = 0;
        const checkDir = (nx: number, ny: number, bit: number, facesCamera: boolean) => {
          const nh =
            nx >= 0 && nx < CHUNK_SIZE && ny >= 0 && ny < CHUNK_SIZE
              ? chunk.heights[ny * CHUNK_SIZE + nx]
              : this.biomeGen.sample(baseWx + nx, baseWy + ny).heightTier;
          if (nh === h - 1) rampMask |= bit;
          if (facesCamera && h - nh > maxDropFacingCamera) {
            maxDropFacingCamera = h - nh;
          }
        };

        checkDir(lx, ly - 1, 1, false);
        checkDir(lx + 1, ly, 2, true);
        checkDir(lx, ly + 1, 4, true);
        checkDir(lx - 1, ly, 8, false);

        const tx = baseWx + lx;
        const ty = baseWy + ly;

        if (rampMask > 0) {
          const isStarterStair =
            (tx === -6 && ty === -5) ||
            (tx === -5 && ty === -5) ||
            (tx === -7 && ty === -7);
          const rampRoll = hashFloat(this.seed, tx, ty, 444);
          if (isStarterStair || isPaths[idx] || rampRoll < 0.36 || ((tx + ty) & 3) === 0) {
            chunk.ramps[idx] = rampMask;
            if (isPaths[idx] || isStarterStair || tile === TileId.CRACKED_SLATE) {
              chunk.tiles[idx] = TileId.STONE_STAIRS;
            }
          }
        }

        if (maxDropFacingCamera >= 1 && chunk.ramps[idx] === 0) {
          const cliffRoll = hashFloat(this.seed, tx, ty, 517);
          if (maxDropFacingCamera >= 2 && cliffRoll < 0.28) {
            chunk.decor[idx] |= 16;
          } else if (cliffRoll < 0.55) {
            chunk.decor[idx] |= 8;
          }
        }
      }
    }

    // Per-tile flora, climbable Giant Trees, fruit/veg plants & submerged boulders
    let placedGiantInChunk = false;
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = baseWx + lx;
        const ty = baseWy + ly;
        const idx = ly * CHUNK_SIZE + lx;
        const tile = chunk.tiles[idx] as TileId;
        const heightTier = chunk.heights[idx];

        const distFromSpawn = Math.sqrt(tx * tx + ty * ty);
        if (distFromSpawn < 3.4) continue;

        if (
          villageBundle &&
          Math.hypot(tx + 0.5 - villageBundle.village.centerWx, ty + 0.5 - villageBundle.village.centerWy) <= 7.2
        ) {
          continue;
        }
        if (chunk.landmark && Math.abs(tx - chunk.landmark.wx) <= 3 && Math.abs(ty - chunk.landmark.wy) <= 3) {
          continue;
        }

        const biome = byteToBiomeId(chunk.biomes[idx]);
        if (tile === TileId.SHALLOW_WATER) {
          const wRoll = hashFloat(this.seed, tx, ty, 333);
          if (wRoll < 0.025) {
            chunk.nodes.set(`node_${tx}_${ty}`, createResourceNode(`node_${tx}_${ty}`, 'submerged_boulder', tx + 0.5, ty + 0.5));
          } else if ((biome === 'SWAMP' || biome === 'JUNGLE' || biome === 'NORMAL') && wRoll < 0.095) {
            const kind: NodeKind = wRoll < 0.048 ? 'lily_pad' : wRoll < 0.072 ? 'lotus_cluster' : 'cattail_reeds';
            chunk.nodes.set(`node_${tx}_${ty}`, createResourceNode(`node_${tx}_${ty}`, kind, tx + 0.5, ty + 0.5));
          }
          continue;
        }
        if (
          tile === TileId.DEEP_WATER ||
          tile === TileId.LAVA_CRUST ||
          tile === TileId.STEPPING_STONES ||
          tile === TileId.DIRT_PATH ||
          tile === TileId.STONE_STAIRS ||
          tile === TileId.WOOD_BRIDGE ||
          tile === TileId.COBBLESTONE ||
          tile === TileId.COURTYARD_PAVER ||
          tile === TileId.CRACKED_SLATE ||
          chunk.ramps[idx] > 0
        ) {
          continue;
        }

        const sub = subRegions[idx];
        const nearWater =
          (lx > 0 && isWater(chunk.tiles[ly * CHUNK_SIZE + lx - 1] as TileId)) ||
          (lx < CHUNK_SIZE - 1 && isWater(chunk.tiles[ly * CHUNK_SIZE + lx + 1] as TileId)) ||
          (ly > 0 && isWater(chunk.tiles[(ly - 1) * CHUNK_SIZE + lx] as TileId)) ||
          (ly < CHUNK_SIZE - 1 && isWater(chunk.tiles[(ly + 1) * CHUNK_SIZE + lx] as TileId));

        // Rare Giant Climbable Canopy Tree (~1 every few forest/jungle/taiga chunks)
        if (
          !placedGiantInChunk &&
          lx >= 4 &&
          lx <= CHUNK_SIZE - 5 &&
          ly >= 4 &&
          ly <= CHUNK_SIZE - 5 &&
          (biome === 'NORMAL' || biome === 'JUNGLE' || biome === 'TAIGA') &&
          hashFloat(this.seed, cx, cy, 777) < 0.38 &&
          hashFloat(this.seed, tx, ty, 778) < 0.03
        ) {
          placedGiantInChunk = true;
          const uid = `node_${tx}_${ty}`;
          chunk.nodes.set(uid, createResourceNode(uid, 'giant_canopy_tree', tx + 0.5, ty + 0.5, 0, 'giant', biome));
          continue;
        }

        let densityThreshold = 0.30;
        if (sub === 'jungle') densityThreshold = 0.78;
        else if (sub === 'dense_forest') densityThreshold = 0.62;
        else if (sub === 'forest' || sub === 'taiga') densityThreshold = 0.38;
        else if (sub === 'swamp') densityThreshold = 0.44;
        else if (sub === 'savanna') densityThreshold = 0.25;
        else if (sub === 'desert') densityThreshold = 0.16;
        else if (sub === 'snow') densityThreshold = 0.27;
        else if (sub === 'clearing') densityThreshold = 0.22;

        const densityRoll = hashFloat(this.seed, tx, ty, 303);
        if (densityRoll > densityThreshold) continue;

        if (
          sub !== 'jungle' &&
          sub !== 'dense_forest' &&
          ((lx > 0 && chunk.nodes.has(`node_${tx - 1}_${ty}`)) ||
            (ly > 0 && chunk.nodes.has(`node_${tx}_${ty - 1}`)))
        ) {
          continue;
        }

        const kindRoll = hashFloat(this.seed, tx, ty, 304);
        const kind = this.pickNodeKind(biome, sub, heightTier, nearWater, kindRoll, tile);
        if (!kind) continue;

        const variant = Math.floor(hashFloat(this.seed, tx, ty, 309) * 6);
        const uid = `node_${tx}_${ty}`;
        chunk.nodes.set(uid, createResourceNode(uid, kind, tx + 0.5, ty + 0.5, variant, undefined, biome));
      }
    }

    if (cx === 0 && cy === 0) {
      this.ensureStarterShowcase(chunk, extraStructures);
    }

    chunk.generated = true;
    chunk.dirtyRender = true;
    return { chunk, villageBundle, extraStructures };
  }

  generateChunk(cx: number, cy: number): ChunkData {
    return this.generateChunkWithExtras(cx, cy).chunk;
  }

  private decoratePlannedLandmark(
    chunk: ChunkData,
    plan: PlannedWorldStructure,
    extraStructures: WorldStructure[]
  ): void {
    const baseWx = chunk.cx * CHUNK_SIZE;
    const baseWy = chunk.cy * CHUNK_SIZE;
    const centerLx = Math.max(3, Math.min(CHUNK_SIZE - 4, plan.wx - baseWx));
    const centerLy = Math.max(3, Math.min(CHUNK_SIZE - 4, plan.wy - baseWy));
    const baseH = Math.max(1, chunk.heights[centerLy * CHUNK_SIZE + centerLx] || 1);

    // Flatten a clean masonry foundation pad under the structure (no water inside structure!)
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const lx = centerLx + dx;
        const ly = centerLy + dy;
        if (lx < 1 || lx >= CHUNK_SIZE - 1 || ly < 1 || ly >= CHUNK_SIZE - 1) continue;
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        const idx = ly * CHUNK_SIZE + lx;
        chunk.heights[idx] = baseH;
        chunk.ramps[idx] = 0;
        chunk.wetness[idx] = 0;
        chunk.tiles[idx] =
          plan.kind === 'pirate_wreck'
            ? TileId.DOCK_PLANK
            : plan.kind === 'sunstone_pyramid'
              ? TileId.SANDSTONE
              : plan.kind === 'obsidian_vault'
                ? TileId.BASALT_ASH
                : Math.abs(dx) <= 1 && Math.abs(dy) <= 1
                  ? TileId.COURTYARD_PAVER
                  : TileId.CRACKED_SLATE;
      }
    }

    const place = (suffix: string, kind: WorldStructure['kind'], dx: number, dy: number, rot = 0) => {
      const wx = baseWx + centerLx + dx + 0.5;
      const wy = baseWy + centerLy + dy + 0.5;
      const uid = `lm_${plan.kind}_${chunk.cx}_${chunk.cy}_${suffix}`;
      const struct = createStructure(uid, kind, wx, wy, rot, undefined, 'berry', {
        landmarkKind: plan.kind,
      });
      extraStructures.push(struct);
      chunk.structureUids.add(uid);
    };

    // Place the signature custom chest (1 per world structure, matching chestVariant & curated rewards!)
    const chestStorage: InventorySlot[] = Array.from({ length: 16 }, () => ({ itemId: null, count: 0 }));
    plan.loot.forEach((entry, i) => {
      if (i < chestStorage.length) {
        chestStorage[i] = { itemId: entry.itemId, count: entry.count };
      }
    });
    const chestUid = `lm_${plan.kind}_chest_${chunk.cx}_${chunk.cy}`;
    const chestStruct = createStructure(
      chestUid,
      'custom_chest',
      baseWx + centerLx + 0.5,
      baseWy + centerLy + 0.5,
      0,
      undefined,
      'berry',
      {
        chestVariant: plan.chestVariant,
        chestTitle: plan.chestTitle,
        landmarkKind: plan.kind,
        initialStorage: chestStorage,
      }
    );
    extraStructures.push(chestStruct);
    chunk.structureUids.add(chestUid);

    // Distinct architectural signature per structure type
    switch (plan.kind) {
      case 'watchtower':
      case 'bell_tower':
        place('tower', 'watchtower', 0, -1);
        place('lantern', 'stone_lantern', -1, 1);
        place('bench', 'bench', 1, 1);
        break;
      case 'ranger_cabin':
        place('cabin', 'cottage', 0, -1);
        place('bench', 'bench', -1, 1);
        place('campfire', 'campfire', 1, 1);
        break;
      case 'bench_plaza':
        place('bench_w', 'bench', -1, 0);
        place('bench_e', 'bench', 1, 0);
        place('statue', 'stone_statue', 0, -1);
        place('lantern', 'stone_lantern', 0, 1);
        break;
      case 'tavern_patio':
        place('gazebo', 'gazebo', 0, -1);
        place('chair_l', 'chair', -1, 1);
        place('chair_r', 'chair', 1, 1);
        place('campfire', 'campfire', -1, 0);
        break;
      case 'sakura_shrine':
      case 'guardian_courtyard':
        place('statue', 'stone_statue', 0, -1);
        place('lantern_l', 'stone_lantern', -1, 0);
        place('lantern_r', 'stone_lantern', 1, 0);
        place('pillar_nw', 'ruined_pillar', -2, -1);
        place('pillar_ne', 'ruined_pillar', 2, -1);
        break;
      case 'mossy_fountain':
        place('koi', 'koi_pond', 0, -1);
        place('bench', 'bench', -1, 1);
        place('lantern', 'stone_lantern', 1, 1);
        break;
      case 'ice_obelisk':
      case 'waystone_circle':
        place('waystone', 'waystone', 0, -1);
        place('pillar_w', 'ruined_pillar', -1, 0);
        place('pillar_e', 'ruined_pillar', 1, 0);
        place('lantern', 'stone_lantern', 1, 1);
        break;
      case 'sunstone_pyramid':
      case 'baobab_altar':
        place('statue', 'stone_statue', 0, -1);
        place('pillar_l', 'ruined_pillar', -1, -1);
        place('pillar_r', 'ruined_pillar', 1, -1);
        place('pot', 'clay_pot', 1, 1);
        break;
      case 'witch_gazebo':
        place('gazebo', 'gazebo', 0, -1);
        place('bookshelf', 'bookshelf', -1, 0);
        place('lantern', 'stone_lantern', 1, 1);
        break;
      case 'mine_depot':
      case 'roadside_forge':
        place('furnace', 'furnace', -1, -1);
        place('anvil', 'anvil', 1, -1);
        place('crate', 'wooden_crate', -1, 1);
        place('chair', 'chair', 1, 1);
        break;
      case 'bandit_camp':
        place('tent', 'tent', -1, -1);
        place('campfire', 'campfire', 1, -1);
        place('crate', 'wooden_crate', -1, 1);
        place('wall', 'wall', 1, 1);
        break;
      case 'fisherman_pier':
        place('dock', 'dock', 1, 0);
        place('chair', 'chair', -1, 1);
        place('lantern', 'lantern', 0, -1);
        break;
      case 'apiary_pavilion':
        place('beehive', 'beehive', -1, -1);
        place('beehive_r', 'beehive', 1, -1);
        place('bench', 'bench', 1, 1);
        break;
      case 'pirate_wreck':
        place('crate', 'wooden_crate', -1, -1);
        place('lantern', 'lantern', 1, -1);
        place('chair', 'chair', -1, 1);
        break;
      case 'obsidian_vault':
        place('wall_nw', 'stone_wall', -1, -1);
        place('wall_ne', 'stone_wall', 1, -1);
        place('lantern_w', 'stone_lantern', -1, 1);
        place('lantern_e', 'stone_lantern', 1, 1);
        break;
      default:
        place('lantern', 'stone_lantern', 0, -1);
        break;
    }
  }

  private pickNodeKind(
    biome: BiomeId,
    sub: SubRegionKind,
    heightTier: number,
    nearWater: boolean,
    r: number,
    tile: TileId
  ): NodeKind | null {
    if (tile === TileId.BASALT_ASH) {
      if (r < 0.25) return 'gold_vein';
      if (r < 0.60) return 'iron_vein';
      return 'desert_rock';
    }

    if (nearWater && r < 0.24) {
      if (biome === 'JUNGLE' || biome === 'DESERT') return 'coconut_palm';
      if (biome === 'SWAMP') return 'willow_tree';
      if (biome === 'NORMAL' && r < 0.08) return 'flower_bush';
      return r < 0.14 ? 'clay_deposit' : 'cattail_reeds';
    }

    if (heightTier >= 3 && r < 0.24) {
      if (r < 0.06) return 'gold_vein';
      if (r < 0.15) return 'iron_vein';
      return 'copper_vein';
    }
    if (heightTier >= 2 && r < 0.14) {
      return r < 0.08 ? 'copper_vein' : 'iron_vein';
    }

    switch (biome) {
      case 'JUNGLE': {
        if (r < 0.26) return 'jungle_tree';
        if (r < 0.38) return 'mango_tree';
        if (r < 0.48) return 'banana_tree';
        if (r < 0.56) return 'gnarled_tree';
        if (r < 0.64) return 'coconut_palm';
        if (r < 0.74) return 'chili_plant';
        if (r < 0.84) return 'ferns';
        if (r < 0.90) return 'vine_cluster';
        if (r < 0.95) return 'wild_cotton';
        return 'agaric_mushroom';
      }
      case 'SWAMP': {
        if (r < 0.28) return 'willow_tree';
        if (r < 0.40) return 'gnarled_tree';
        if (r < 0.50) return 'hollow_log';
        if (r < 0.62) return 'glow_mushroom';
        if (r < 0.72) return 'bolete_mushroom';
        if (r < 0.82) return 'cattail_reeds';
        if (r < 0.91) return 'ferns';
        return 'clay_deposit';
      }
      case 'SAVANNA': {
        if (r < 0.26) return 'baobab_tree';
        if (r < 0.40) return 'orange_tree';
        if (r < 0.48) return 'flowering_tree';
        if (r < 0.56) return 'corn_plant';
        if (r < 0.64) return 'chili_plant';
        if (r < 0.76) return 'tall_grass';
        if (r < 0.88) return 'copper_vein';
        return 'boulder';
      }
      case 'TAIGA': {
        if (r < 0.24) return 'spruce_tree';
        if (r < 0.40) return 'pine_tree';
        if (r < 0.52) return 'cypress_tree';
        if (r < 0.64) return 'autumn_maple';
        if (r < 0.74) return 'chanterelle_mushroom';
        if (r < 0.84) return 'frost_fern';
        if (r < 0.92) return 'iron_vein';
        return 'boulder';
      }
      case 'DESERT': {
        if (nearWater && r < 0.5) return 'coconut_palm';
        if (r < 0.30) return 'cactus';
        if (r < 0.50) return 'agave_plant';
        if (r < 0.76) return 'desert_rock';
        if (r < 0.88) return 'desert_bloom';
        return 'copper_vein';
      }
      case 'SNOW': {
        if (r < 0.32) return 'snow_spruce';
        if (r < 0.46) return 'spruce_tree';
        if (r < 0.60) return 'frost_fern';
        if (r < 0.78) return 'frozen_boulder';
        if (r < 0.92) return 'ice_crystal';
        return 'iron_vein';
      }
      case 'NORMAL':
      default: {
        if (sub === 'clearing') {
          if (r < 0.12) return 'apple_tree';
          if (r < 0.20) return 'flowering_tree';
          if (r < 0.27) return 'sakura_tree';
          if (r < 0.34) return 'cherry_plant';
          if (r < 0.41) return 'tomato_plant';
          if (r < 0.48) return 'strawberry_plant';
          if (r < 0.55) return 'corn_plant';
          if (r < 0.66) return 'flower_bush';
          if (r < 0.76) return 'herb_patch';
          if (r < 0.88) return 'berry_bush';
          return 'tall_grass';
        }
        if (sub === 'dense_forest') {
          if (r < 0.24) return 'oak_tree';
          if (r < 0.40) return 'birch_tree';
          if (r < 0.54) return 'pine_tree';
          if (r < 0.66) return 'gnarled_tree';
          if (r < 0.76) return 'autumn_maple';
          if (r < 0.84) return 'bolete_mushroom';
          if (r < 0.92) return 'chanterelle_mushroom';
          return 'agaric_mushroom';
        }
        if (r < 0.18) return 'oak_tree';
        if (r < 0.30) return 'birch_tree';
        if (r < 0.40) return 'apple_tree';
        if (r < 0.48) return 'orange_tree';
        if (r < 0.55) return 'flowering_tree';
        if (r < 0.62) return 'cherry_plant';
        if (r < 0.68) return 'tomato_plant';
        if (r < 0.74) return 'strawberry_plant';
        if (r < 0.82) return 'flower_bush';
        if (r < 0.90) return 'boulder';
        return 'tall_grass';
      }
    }
  }

  private ensureStarterShowcase(chunk: ChunkData, extraStructures: WorldStructure[]): void {
    const guaranteed: { lx: number; ly: number; kind: NodeKind }[] = [
      { lx: 3, ly: 2, kind: 'oak_tree' },
      { lx: 2, ly: 5, kind: 'apple_tree' },
      { lx: 5, ly: 4, kind: 'flowering_tree' },
      { lx: 4, ly: 4, kind: 'boulder' },
      { lx: 1, ly: 4, kind: 'copper_vein' },
      { lx: 3, ly: 0, kind: 'cherry_plant' },
      { lx: 1, ly: 2, kind: 'tomato_plant' },
      { lx: 2, ly: 2, kind: 'flower_bush' },
      { lx: 5, ly: 1, kind: 'birch_tree' },
      { lx: 1, ly: 5, kind: 'bolete_mushroom' },
      { lx: 6, ly: 6, kind: 'giant_canopy_tree' },
    ];

    for (const item of guaranteed) {
      const idx = item.ly * CHUNK_SIZE + item.lx;
      const tile = chunk.tiles[idx] as TileId;
      if (
        isWater(tile) ||
        tile === TileId.DIRT_PATH ||
        tile === TileId.STONE_STAIRS ||
        tile === TileId.WOOD_BRIDGE ||
        tile === TileId.COBBLESTONE
      ) {
        chunk.tiles[idx] = TileId.GRASS;
      }
      chunk.heights[idx] = 1;
      chunk.ramps[idx] = 0;
      const uid = `node_${item.lx}_${item.ly}`;
      if (!chunk.nodes.has(uid)) {
        chunk.nodes.set(
          uid,
          createResourceNode(
            uid,
            item.kind,
            item.lx + 0.5,
            item.ly + 0.5,
            item.lx % 3,
            item.kind === 'giant_canopy_tree' ? 'giant' : undefined,
            'NORMAL'
          )
        );
      }
    }

    const lanternUid = 'starter_stone_lantern';
    extraStructures.push(createStructure(lanternUid, 'stone_lantern', 2.5, 1.5, 0));
    chunk.structureUids.add(lanternUid);

    const benchUid = 'starter_bench';
    extraStructures.push(createStructure(benchUid, 'bench', 1.5, 1.5, 0));
    chunk.structureUids.add(benchUid);
  }
}
