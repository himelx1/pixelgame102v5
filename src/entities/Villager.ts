import { ITEM_DEFINITIONS } from '../config/items';
import { BiomeId, ItemId, TradeOffer, VillagerEntity, VillagerProfession } from '../core/Types';

const NAMES_BY_PROF: Record<VillagerProfession, string[]> = {
  general_trader: ['Alden', 'Rowan', 'Maren', 'Tobin'],
  farmer: ['Bram', 'Clara', 'Hollis', 'Pippa'],
  wood_trader: ['Cedric', 'Bryn', 'Kael', 'Tamsin'],
  food_trader: ['Nora', 'Gideon', 'Faye', 'Otis'],
  tailor: ['Sora', 'Elowen', 'Linnea', 'Vesper'],
  blacksmith: ['Doran', 'Garrick', 'Hilda', 'Torin'],
  scholar: ['Alaric', 'Isolde', 'Corvus', 'Lyra'],
  alchemist: ['Vespera', 'Orin', 'Sylvie', 'Theron'],
};

const INVENTORY_BY_PROF: Record<VillagerProfession, ItemId[]> = {
  general_trader: [
    'empty_bottle',
    'torch',
    'campfire_kit',
    'tent_kit',
    'wooden_chest',
    'lantern_kit',
    'fishing_rod',
    'wooden_raft',
  ],
  farmer: [
    'berry_seed',
    'wheat_seed',
    'carrot_seed',
    'pumpkin_seed',
    'cotton_seed',
    'tomato_seed',
    'corn_seed',
    'strawberry_seed',
    'chili_seed',
    'cherry',
  ],
  wood_trader: [
    'wood_log',
    'stick',
    'stone',
    'fiber',
    'bridge_kit',
    'dock_kit',
    'bench_kit',
    'chair_kit',
    'workbench',
  ],
  food_trader: [
    'cooked_berry',
    'baked_apple',
    'bread',
    'cherry_pie',
    'tomato_soup',
    'roast_venison',
    'hunter_skewer',
    'water_bottle',
  ],
  tailor: [
    'cloth',
    'wool',
    'beeswax',
    'sun_veil',
    'straw_hat',
    'fur_cloak',
    'waxed_rain_cloak',
    'treaded_boots',
  ],
  blacksmith: [
    'copper_ingot',
    'iron_ingot',
    'gold_ingot',
    'iron_sword',
    'iron_axe',
    'iron_pickaxe',
    'iron_shovel',
    'fire_guard_vest',
    'hunting_bow',
    'arrow',
  ],
  scholar: [
    'bookshelf_kit',
    'signpost_kit',
    'waystone_kit',
    'obsidian_charm',
    'paper_tome_placeholder' as never, // replaced cleanly below
  ],
  alchemist: [
    'herb_mint',
    'herb_tea',
    'spiced_chili',
    'glacier_sorbet',
    'watermelon_juice',
    'mushroom_chanterelle',
    'dye_violet',
    'dye_rose',
    'slime_gel',
  ],
};

// Ensure scholar sells useful frontier antiquities & tools (keeping 32 books chest-exclusive!)
INVENTORY_BY_PROF.scholar = [
  'bookshelf_kit',
  'signpost_kit',
  'waystone_kit',
  'obsidian_charm',
  'lucky_charm',
  'explorer_lantern',
  'stone_lantern_kit',
  'stone_statue_kit',
];

export function createTradeOffers(profession: VillagerProfession, biome?: BiomeId): TradeOffer[] {
  const items = [...INVENTORY_BY_PROF[profession]];
  // Add biome specialty goods so villages feel culturally grounded
  if (biome === 'DESERT' && profession === 'food_trader') items.push('cactus_fruit', 'watermelon');
  if (biome === 'SNOW' && profession === 'tailor') items.push('snowshoes', 'wool_parka');
  if (biome === 'JUNGLE' && profession === 'food_trader') items.push('mango', 'pineapple');
  if (biome === 'SWAMP' && profession === 'alchemist') items.push('glow_mushroom' in ITEM_DEFINITIONS ? ('mushroom_agaric' as ItemId) : 'mushroom_agaric');

  return items.map((itemId, i) => {
    const def = ITEM_DEFINITIONS[itemId];
    return {
      id: `offer_${profession}_${i}_${itemId}`,
      itemId,
      buyPrice: def?.buyPrice ?? 12,
      sellPrice: def?.sellPrice ?? 5,
      stock: 8,
      maxStock: 8,
    };
  });
}

export function createVillager(
  uid: string,
  villageId: string,
  biome: BiomeId,
  profession: VillagerProfession,
  homeWx: number,
  homeWy: number,
  workWx: number,
  workWy: number,
  variantIndex: number
): VillagerEntity {
  const pool = NAMES_BY_PROF[profession];
  const name = pool[variantIndex % pool.length];
  return {
    uid,
    name,
    profession,
    villageId,
    biome,
    wx: workWx,
    wy: workWy,
    vx: 0,
    vy: 0,
    facing: 'S',
    homeWx,
    homeWy,
    workWx,
    workWy,
    scheduleState: 'working',
    stateTimer: 1.5,
    animTime: variantIndex * 0.7,
    offers: createTradeOffers(profession, biome),
  };
}
