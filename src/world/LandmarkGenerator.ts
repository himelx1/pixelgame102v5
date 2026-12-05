import { CHUNK_SIZE, MAX_WORLD_STRUCTURES, STRUCTURE_MIN_SPACING } from '../config/constants';
import { BiomeId, ItemId, LandmarkData, LandmarkKind } from '../core/Types';
import { hashFloat } from '../utils/Hash';

export interface PlannedWorldStructure {
  kind: LandmarkKind;
  name: string;
  wx: number;
  wy: number;
  chunkX: number;
  chunkY: number;
  chestVariant: number;
  chestTitle: string;
  loot: { itemId: ItemId; count: number }[];
}

export const TWENTY_STRUCTURE_BLUEPRINTS: {
  kind: LandmarkKind;
  name: string;
  chestVariant: number;
  chestTitle: string;
  loot: { itemId: ItemId; count: number }[];
}[] = [
  {
    kind: 'watchtower',
    name: 'Timber Sky Watchtower',
    chestVariant: 0,
    chestTitle: 'Ranger Strongbox',
    loot: [
      { itemId: 'book_first_beacon', count: 1 },
      { itemId: 'book_bowyer', count: 1 },
      { itemId: 'relic_astrolabe', count: 1 },
      { itemId: 'hunting_bow', count: 1 },
      { itemId: 'arrow', count: 16 },
    ],
  },
  {
    kind: 'bell_tower',
    name: 'Dawnwind Bell Tower',
    chestVariant: 1,
    chestTitle: 'Bellkeeper Coffer',
    loot: [
      { itemId: 'book_starlight', count: 1 },
      { itemId: 'book_carpentry', count: 1 },
      { itemId: 'relic_pocketwatch', count: 1 },
      { itemId: 'gold_ingot', count: 4 },
      { itemId: 'feast_platter', count: 1 },
    ],
  },
  {
    kind: 'ranger_cabin',
    name: 'Whispering Ranger Cabin',
    chestVariant: 2,
    chestTitle: 'Forester Supply Trunk',
    loot: [
      { itemId: 'book_whispering_pines', count: 1 },
      { itemId: 'book_botany', count: 1 },
      { itemId: 'hunter_knife', count: 1 },
      { itemId: 'treaded_boots', count: 1 },
      { itemId: 'roast_venison', count: 3 },
    ],
  },
  {
    kind: 'bench_plaza',
    name: 'Sunlit Bench Plaza',
    chestVariant: 3,
    chestTitle: 'Mason Courtyard Chest',
    loot: [
      { itemId: 'book_golden_ratio', count: 1 },
      { itemId: 'book_masonry', count: 1 },
      { itemId: 'bench_kit', count: 2 },
      { itemId: 'gold_hoe', count: 1 },
      { itemId: 'cherry_pie', count: 2 },
    ],
  },
  {
    kind: 'tavern_patio',
    name: 'Crossroads Tavern Patio',
    chestVariant: 4,
    chestTitle: 'Innkeeper Cellar Chest',
    loot: [
      { itemId: 'book_culinary', count: 1 },
      { itemId: 'honey_ham', count: 2 },
      { itemId: 'cherry_pie', count: 2 },
      { itemId: 'chair_kit', count: 2 },
      { itemId: 'watermelon_juice', count: 3 },
    ],
  },
  {
    kind: 'sakura_shrine',
    name: 'Sakura Blossom Shrine',
    chestVariant: 5,
    chestTitle: 'Blossom Lacquer Box',
    loot: [
      { itemId: 'book_bestiary', count: 1 },
      { itemId: 'book_angling', count: 1 },
      { itemId: 'relic_sapphire_chalice', count: 1 },
      { itemId: 'emerald_blade', count: 1 },
      { itemId: 'cherry', count: 8 },
    ],
  },
  {
    kind: 'guardian_courtyard',
    name: 'Ancient Guardian Court',
    chestVariant: 6,
    chestTitle: 'Sentinel Lockbox',
    loot: [
      { itemId: 'book_golem_ledger', count: 1 },
      { itemId: 'book_swordplay', count: 1 },
      { itemId: 'diamond_sword', count: 1 },
      { itemId: 'stone_brick', count: 14 },
    ],
  },
  {
    kind: 'mossy_fountain',
    name: 'Jade Canopy Fountain',
    chestVariant: 7,
    chestTitle: 'Verdant Coffer',
    loot: [
      { itemId: 'book_jungle', count: 1 },
      { itemId: 'book_herbalism', count: 1 },
      { itemId: 'pineapple', count: 5 },
      { itemId: 'mango', count: 5 },
      { itemId: 'diamond_axe', count: 1 },
    ],
  },
  {
    kind: 'ice_obelisk',
    name: 'Frostheart Ice Obelisk',
    chestVariant: 8,
    chestTitle: 'Glacial Rune Chest',
    loot: [
      { itemId: 'book_tundra', count: 1 },
      { itemId: 'book_eclipse', count: 1 },
      { itemId: 'relic_frostheart_gem', count: 1 },
      { itemId: 'frozen_scythe', count: 1 },
      { itemId: 'fur_cloak', count: 1 },
    ],
  },
  {
    kind: 'sunstone_pyramid',
    name: 'Sunstone Desert Pyramid',
    chestVariant: 9,
    chestTitle: 'Pharaoh Sun Chest',
    loot: [
      { itemId: 'book_desert', count: 1 },
      { itemId: 'relic_sunstone_idol', count: 1 },
      { itemId: 'midas_sword', count: 1 },
      { itemId: 'sun_veil', count: 1 },
      { itemId: 'gold_ingot', count: 6 },
    ],
  },
  {
    kind: 'witch_gazebo',
    name: 'Moonmist Apothecary Gazebo',
    chestVariant: 10,
    chestTitle: 'Alchemist Velvet Box',
    loot: [
      { itemId: 'book_bayou', count: 1 },
      { itemId: 'book_tailoring', count: 1 },
      { itemId: 'waxed_rain_cloak', count: 1 },
      { itemId: 'spiced_chili', count: 3 },
      { itemId: 'glacier_sorbet', count: 3 },
    ],
  },
  {
    kind: 'mine_depot',
    name: 'Deepstone Quarry Depot',
    chestVariant: 11,
    chestTitle: 'Prospector Iron Chest',
    loot: [
      { itemId: 'book_metallurgy_1', count: 1 },
      { itemId: 'book_metallurgy_2', count: 1 },
      { itemId: 'diamond_pickaxe', count: 1 },
      { itemId: 'iron_shovel', count: 1 },
      { itemId: 'coal', count: 14 },
    ],
  },
  {
    kind: 'bandit_camp',
    name: 'Outlaw Palisade Camp',
    chestVariant: 12,
    chestTitle: 'Marauder Plunder Box',
    loot: [
      { itemId: 'book_lost_chests', count: 1 },
      { itemId: 'raider_axe', count: 1 },
      { itemId: 'hunter_skewer', count: 3 },
      { itemId: 'gold_ingot', count: 5 },
    ],
  },
  {
    kind: 'fisherman_pier',
    name: 'Old Mariner Pier',
    chestVariant: 13,
    chestTitle: 'Harbor Tackle Chest',
    loot: [
      { itemId: 'book_ocean', count: 1 },
      { itemId: 'relic_golden_crown', count: 1 },
      { itemId: 'swim_flippers', count: 1 },
      { itemId: 'golden_koi', count: 3 },
    ],
  },
  {
    kind: 'waystone_circle',
    name: 'Megalith Waystone Ring',
    chestVariant: 14,
    chestTitle: 'Arcane Slate Coffer',
    loot: [
      { itemId: 'book_metallurgy_3', count: 1 },
      { itemId: 'relic_ruby_medallion', count: 1 },
      { itemId: 'waystone_kit', count: 2 },
      { itemId: 'diamond_gem', count: 3 },
    ],
  },
  {
    kind: 'baobab_altar',
    name: 'Steppe Baobab Altar',
    chestVariant: 15,
    chestTitle: 'Amber Savanna Trunk',
    loot: [
      { itemId: 'book_savanna', count: 1 },
      { itemId: 'gold_shovel', count: 1 },
      { itemId: 'diamond_hoe', count: 1 },
      { itemId: 'watermelon', count: 6 },
    ],
  },
  {
    kind: 'roadside_forge',
    name: 'Wandering Smithy Forge',
    chestVariant: 16,
    chestTitle: 'Master Anvil Chest',
    loot: [
      { itemId: 'book_wandering_smith', count: 1 },
      { itemId: 'iron_sword', count: 1 },
      { itemId: 'gold_axe', count: 1 },
      { itemId: 'iron_ingot', count: 10 },
    ],
  },
  {
    kind: 'apiary_pavilion',
    name: 'Golden Hive Pavilion',
    chestVariant: 17,
    chestTitle: 'Beekeeper Honey Chest',
    loot: [
      { itemId: 'book_beekeeping', count: 1 },
      { itemId: 'honey_ham', count: 3 },
      { itemId: 'beeswax', count: 6 },
      { itemId: 'honeycomb', count: 8 },
    ],
  },
  {
    kind: 'pirate_wreck',
    name: 'Captain Vance’s Timber Wreck',
    chestVariant: 18,
    chestTitle: 'Coral-Bound Sea Chest',
    loot: [
      { itemId: 'book_captain_vance', count: 1 },
      { itemId: 'book_sunken_crown', count: 1 },
      { itemId: 'relic_pirate_compass', count: 1 },
      { itemId: 'diamond_shovel', count: 1 },
    ],
  },
  {
    kind: 'obsidian_vault',
    name: 'Cinder Obsidian Vault',
    chestVariant: 19,
    chestTitle: 'Obsidian Ember Coffer',
    loot: [
      { itemId: 'book_volcano', count: 1 },
      { itemId: 'book_crimson_vault', count: 1 },
      { itemId: 'relic_dragon_scale', count: 1 },
      { itemId: 'relic_obsidian_seal', count: 1 },
      { itemId: 'flaming_sword', count: 1 },
      { itemId: 'fire_guard_vest', count: 1 },
    ],
  },
];

export class LandmarkGenerator {
  private readonly planned: PlannedWorldStructure[];
  private readonly chunkMap = new Map<string, PlannedWorldStructure>();

  constructor(private readonly seed: number) {
    this.planned = this.build20Structures(seed);
    for (const s of this.planned) {
      this.chunkMap.set(`${s.chunkX},${s.chunkY}`, s);
    }
  }

  private build20Structures(seed: number): PlannedWorldStructure[] {
    const result: PlannedWorldStructure[] = [];
    const total = Math.min(MAX_WORLD_STRUCTURES, TWENTY_STRUCTURE_BLUEPRINTS.length);
    let attempt = 0;

    for (let i = 0; i < total; i++) {
      const bp = TWENTY_STRUCTURE_BLUEPRINTS[i];
      // Golden-angle outward spiral bands spaced cleanly 215..260 tiles apart!
      const ringRadius = 90 + Math.floor(i / 4) * 215 + hashFloat(seed, i, 17, 920) * 65;
      const baseAngle = i * 2.399963 + hashFloat(seed, i, 29, 921) * 0.45;

      let chosenWx = Math.round(Math.cos(baseAngle) * ringRadius);
      let chosenWy = Math.round(Math.sin(baseAngle) * ringRadius);

      // Rejection / outward nudge to enforce strict >= STRUCTURE_MIN_SPACING (210 blocks)
      for (let k = 0; k < 48; k++) {
        attempt++;
        const testAngle = baseAngle + k * 0.42;
        const testR = ringRadius + k * 28;
        const candX = Math.round(Math.cos(testAngle) * testR);
        const candY = Math.round(Math.sin(testAngle) * testR);

        const tooCloseToOrigin = Math.hypot(candX, candY) < 72;
        const tooCloseToOther = result.some(
          (other) => Math.hypot(other.wx - candX, other.wy - candY) < STRUCTURE_MIN_SPACING
        );
        if (!tooCloseToOrigin && !tooCloseToOther) {
          chosenWx = candX;
          chosenWy = candY;
          break;
        }
      }

      const chunkX = Math.floor(chosenWx / CHUNK_SIZE);
      const chunkY = Math.floor(chosenWy / CHUNK_SIZE);
      // Keep inside chunk safe margin [5..10] so the full architectural courtyard fits inside its home chunk
      const wx = chunkX * CHUNK_SIZE + 5 + Math.floor(hashFloat(seed, i, attempt, 922) * 6);
      const wy = chunkY * CHUNK_SIZE + 5 + Math.floor(hashFloat(seed, i, attempt, 923) * 6);

      // Guarantee spacing against any previously snapped coordinates
      if (result.some((o) => Math.hypot(o.wx - wx, o.wy - wy) < STRUCTURE_MIN_SPACING)) {
        const pushAngle = (i * 2.399963) + 0.5;
        const safeChunkX = Math.round((Math.cos(pushAngle) * (240 * (i + 1))) / CHUNK_SIZE);
        const safeChunkY = Math.round((Math.sin(pushAngle) * (240 * (i + 1))) / CHUNK_SIZE);
        const sx = safeChunkX * CHUNK_SIZE + 8;
        const sy = safeChunkY * CHUNK_SIZE + 8;
        result.push({
          ...bp,
          wx: sx,
          wy: sy,
          chunkX: safeChunkX,
          chunkY: safeChunkY,
        });
      } else {
        result.push({
          ...bp,
          wx,
          wy,
          chunkX,
          chunkY,
        });
      }
    }

    return result;
  }

  getAllPlannedStructures(): readonly PlannedWorldStructure[] {
    return this.planned;
  }

  getPlannedForChunk(cx: number, cy: number): PlannedWorldStructure | undefined {
    return this.chunkMap.get(`${cx},${cy}`);
  }

  tryGenerateLandmark(
    cx: number,
    cy: number,
    _biome: BiomeId,
    _isWalkableTile: (lx: number, ly: number) => boolean
  ): LandmarkData | undefined {
    const plan = this.getPlannedForChunk(cx, cy);
    if (!plan) return undefined;

    return {
      uid: `lm_${plan.kind}_${cx}_${cy}`,
      kind: plan.kind,
      name: plan.name,
      wx: plan.wx,
      wy: plan.wy,
      chunkX: cx,
      chunkY: cy,
      discovered: false,
      looted: false,
      chestVariant: plan.chestVariant,
    };
  }
}
