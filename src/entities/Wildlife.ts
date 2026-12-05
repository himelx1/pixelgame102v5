import { BiomeId, ItemId, WildlifeEntity, WildlifeKind } from '../core/Types';

export interface WildlifeSpec {
  kind: WildlifeKind;
  name: string;
  biomes: BiomeId[];
  wanderSpeed: number;
  fleeSpeed: number;
  maxHp: number;
  hostile?: boolean;
  canSwim?: boolean;
  interactLabel?: string;
  requiresEmptyBottle?: boolean;
  harvestItem?: ItemId;
  bonusItem?: ItemId;
  huntLoot: { itemId: ItemId; min: number; max: number }[];
  harvestCooldownSeconds: number;
  soundKey: string;
}

export const WILDLIFE_SPECS: Record<WildlifeKind, WildlifeSpec> = {
  chicken: {
    kind: 'chicken',
    name: 'Frontier Chicken',
    biomes: ['NORMAL', 'JUNGLE', 'SAVANNA'],
    wanderSpeed: 0.85,
    fleeSpeed: 2.3,
    maxHp: 18,
    interactLabel: 'Collect Egg',
    harvestItem: 'egg',
    bonusItem: 'feather',
    huntLoot: [
      { itemId: 'raw_poultry', min: 1, max: 2 },
      { itemId: 'feather', min: 1, max: 3 },
    ],
    harvestCooldownSeconds: 65,
    soundKey: 'animal_chicken',
  },
  duck: {
    kind: 'duck',
    name: 'Pond Duck',
    biomes: ['NORMAL', 'JUNGLE', 'SWAMP'],
    wanderSpeed: 0.9,
    fleeSpeed: 2.4,
    maxHp: 18,
    canSwim: true,
    interactLabel: 'Collect Egg',
    harvestItem: 'egg',
    bonusItem: 'feather',
    huntLoot: [
      { itemId: 'raw_poultry', min: 1, max: 2 },
      { itemId: 'feather', min: 2, max: 3 },
    ],
    harvestCooldownSeconds: 70,
    soundKey: 'animal_duck',
  },
  goose: {
    kind: 'goose',
    name: 'River Goose',
    biomes: ['NORMAL', 'SWAMP', 'TAIGA'],
    wanderSpeed: 0.95,
    fleeSpeed: 2.5,
    maxHp: 24,
    canSwim: true,
    interactLabel: 'Collect Plume',
    harvestItem: 'feather',
    bonusItem: 'egg',
    huntLoot: [
      { itemId: 'raw_poultry', min: 1, max: 2 },
      { itemId: 'feather', min: 2, max: 4 },
    ],
    harvestCooldownSeconds: 68,
    soundKey: 'animal_duck',
  },
  cow: {
    kind: 'cow',
    name: 'Pasture Cow',
    biomes: ['NORMAL', 'SAVANNA'],
    wanderSpeed: 0.65,
    fleeSpeed: 1.9,
    maxHp: 46,
    interactLabel: 'Milk Cow',
    requiresEmptyBottle: true,
    harvestItem: 'milk_bottle',
    huntLoot: [
      { itemId: 'raw_meat', min: 2, max: 4 },
      { itemId: 'leather', min: 1, max: 3 },
      { itemId: 'bone', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 80,
    soundKey: 'animal_cow',
  },
  sheep: {
    kind: 'sheep',
    name: 'Woolly Sheep',
    biomes: ['NORMAL', 'SNOW', 'TAIGA'],
    wanderSpeed: 0.75,
    fleeSpeed: 2.1,
    maxHp: 32,
    interactLabel: 'Gather Wool',
    harvestItem: 'wool',
    huntLoot: [
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'wool', min: 2, max: 3 },
    ],
    harvestCooldownSeconds: 75,
    soundKey: 'animal_sheep',
  },
  pig: {
    kind: 'pig',
    name: 'Snuffling Pig',
    biomes: ['NORMAL', 'JUNGLE', 'SWAMP'],
    wanderSpeed: 0.8,
    fleeSpeed: 2.2,
    maxHp: 30,
    interactLabel: 'Forage Truffles',
    harvestItem: 'mushroom_bolete',
    bonusItem: 'leather',
    huntLoot: [
      { itemId: 'raw_pork', min: 2, max: 3 },
      { itemId: 'leather', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 95,
    soundKey: 'animal_pig',
  },
  llama: {
    kind: 'llama',
    name: 'Highland Llama',
    biomes: ['SAVANNA', 'TAIGA', 'NORMAL'],
    wanderSpeed: 0.85,
    fleeSpeed: 2.6,
    maxHp: 42,
    interactLabel: 'Brush Fleece',
    harvestItem: 'wool',
    bonusItem: 'leather',
    huntLoot: [
      { itemId: 'raw_meat', min: 2, max: 3 },
      { itemId: 'wool', min: 2, max: 3 },
      { itemId: 'leather', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_sheep',
  },
  horse: {
    kind: 'horse',
    name: 'Frontier Mustang',
    biomes: ['NORMAL', 'SAVANNA'],
    wanderSpeed: 1.05,
    fleeSpeed: 3.6,
    maxHp: 50,
    interactLabel: 'Pet Mustang',
    harvestItem: 'leather',
    huntLoot: [
      { itemId: 'raw_meat', min: 2, max: 4 },
      { itemId: 'leather', min: 2, max: 3 },
      { itemId: 'bone', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 95,
    soundKey: 'animal_cow',
  },
  ostrich: {
    kind: 'ostrich',
    name: 'Savanna Ostrich',
    biomes: ['SAVANNA', 'DESERT'],
    wanderSpeed: 1.18,
    fleeSpeed: 3.7,
    maxHp: 36,
    interactLabel: 'Gather Plume',
    harvestItem: 'feather',
    bonusItem: 'egg',
    huntLoot: [
      { itemId: 'raw_poultry', min: 2, max: 3 },
      { itemId: 'feather', min: 3, max: 5 },
      { itemId: 'egg', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_chicken',
  },
  dog: {
    kind: 'dog',
    name: 'Shepherd Hound',
    biomes: ['NORMAL', 'TAIGA', 'SAVANNA'],
    wanderSpeed: 1.05,
    fleeSpeed: 2.8,
    maxHp: 34,
    interactLabel: 'Pet Hound',
    harvestItem: 'bone',
    huntLoot: [
      { itemId: 'leather', min: 1, max: 2 },
      { itemId: 'bone', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 80,
    soundKey: 'animal_fox',
  },
  deer: {
    kind: 'deer',
    name: 'Meadow Deer',
    biomes: ['NORMAL', 'SNOW', 'TAIGA'],
    wanderSpeed: 1.15,
    fleeSpeed: 3.4,
    maxHp: 34,
    interactLabel: 'Track Deer',
    harvestItem: 'leather',
    huntLoot: [
      { itemId: 'raw_venison', min: 2, max: 3 },
      { itemId: 'leather', min: 1, max: 2 },
      { itemId: 'bone', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 90,
    soundKey: 'animal_deer',
  },
  rabbit: {
    kind: 'rabbit',
    name: 'Wild Rabbit',
    biomes: ['NORMAL', 'DESERT', 'SNOW', 'SAVANNA', 'TAIGA'],
    wanderSpeed: 1.1,
    fleeSpeed: 3.1,
    maxHp: 14,
    interactLabel: 'Pet Rabbit',
    harvestItem: 'fiber',
    huntLoot: [
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'leather', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 90,
    soundKey: 'animal_rabbit',
  },
  fox: {
    kind: 'fox',
    name: 'Timber Fox',
    biomes: ['NORMAL', 'SNOW', 'JUNGLE', 'TAIGA'],
    wanderSpeed: 1.2,
    fleeSpeed: 3.2,
    maxHp: 26,
    interactLabel: 'Befriend',
    harvestItem: 'berry',
    huntLoot: [
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'wolf_pelt', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 75,
    soundKey: 'animal_fox',
  },
  frog: {
    kind: 'frog',
    name: 'Mossy Frog',
    biomes: ['SWAMP', 'JUNGLE', 'NORMAL'],
    wanderSpeed: 0.75,
    fleeSpeed: 2.4,
    maxHp: 12,
    canSwim: true,
    interactLabel: 'Inspect Frog',
    harvestItem: 'slime_gel',
    huntLoot: [{ itemId: 'slime_gel', min: 1, max: 2 }],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_frog',
  },
  butterfly: {
    kind: 'butterfly',
    name: 'Flutter Butterfly',
    biomes: ['NORMAL', 'JUNGLE', 'SAVANNA'],
    wanderSpeed: 1.25,
    fleeSpeed: 2.8,
    maxHp: 10,
    interactLabel: 'Catch Pollen',
    harvestItem: 'dye_gold',
    huntLoot: [{ itemId: 'dye_gold', min: 1, max: 1 }],
    harvestCooldownSeconds: 90,
    soundKey: 'animal_butterfly',
  },
  songbird: {
    kind: 'songbird',
    name: 'Frontier Songbird',
    biomes: ['NORMAL', 'JUNGLE', 'TAIGA', 'SAVANNA'],
    wanderSpeed: 1.2,
    fleeSpeed: 3.0,
    maxHp: 12,
    interactLabel: 'Gather Feather',
    harvestItem: 'feather',
    huntLoot: [{ itemId: 'feather', min: 2, max: 3 }],
    harvestCooldownSeconds: 70,
    soundKey: 'animal_songbird',
  },
  snail: {
    kind: 'snail',
    name: 'Marsh Snail',
    biomes: ['SWAMP', 'NORMAL'],
    wanderSpeed: 0.35,
    fleeSpeed: 0.55,
    maxHp: 14,
    interactLabel: 'Gather Shell Gel',
    harvestItem: 'slime_gel',
    huntLoot: [{ itemId: 'slime_gel', min: 1, max: 2 }],
    harvestCooldownSeconds: 95,
    soundKey: 'animal_frog',
  },
  slime: {
    kind: 'slime',
    name: 'Dew Slime',
    biomes: ['SWAMP', 'JUNGLE'],
    wanderSpeed: 0.72,
    fleeSpeed: 1.7,
    maxHp: 22,
    canSwim: true,
    interactLabel: 'Scoop Gel',
    harvestItem: 'slime_gel',
    huntLoot: [{ itemId: 'slime_gel', min: 2, max: 4 }],
    harvestCooldownSeconds: 75,
    soundKey: 'animal_slime',
  },
  koi_fish: {
    kind: 'koi_fish',
    name: 'River Koi',
    biomes: ['NORMAL', 'JUNGLE', 'SWAMP'],
    wanderSpeed: 0.75,
    fleeSpeed: 1.9,
    maxHp: 14,
    canSwim: true,
    interactLabel: 'Catch Koi',
    harvestItem: 'golden_koi',
    huntLoot: [{ itemId: 'golden_koi', min: 1, max: 1 }],
    harvestCooldownSeconds: 120,
    soundKey: 'water',
  },
  stone_golem: {
    kind: 'stone_golem',
    name: 'Mossy Stone Golem',
    biomes: ['TAIGA', 'SNOW', 'NORMAL'],
    wanderSpeed: 0.45,
    fleeSpeed: 0.9,
    maxHp: 75,
    interactLabel: 'Accept Stone Gift',
    harvestItem: 'stone_brick',
    bonusItem: 'copper_ore',
    huntLoot: [
      { itemId: 'stone_brick', min: 2, max: 4 },
      { itemId: 'iron_ore', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 110,
    soundKey: 'mine',
  },
  turtle: {
    kind: 'turtle',
    name: 'River Turtle',
    biomes: ['NORMAL', 'SWAMP', 'JUNGLE'],
    wanderSpeed: 0.4,
    fleeSpeed: 0.95,
    maxHp: 28,
    canSwim: true,
    interactLabel: 'Gather Gel',
    harvestItem: 'slime_gel',
    huntLoot: [
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'slime_gel', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 90,
    soundKey: 'animal_frog',
  },
  crab: {
    kind: 'crab',
    name: 'Shoreline Crab',
    biomes: ['NORMAL', 'DESERT', 'JUNGLE', 'SAVANNA'],
    wanderSpeed: 0.82,
    fleeSpeed: 2.1,
    maxHp: 16,
    canSwim: true,
    interactLabel: 'Gather Shell',
    harvestItem: 'clay',
    huntLoot: [{ itemId: 'raw_meat', min: 1, max: 1 }],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_frog',
  },
  owl: {
    kind: 'owl',
    name: 'Night Owl',
    biomes: ['NORMAL', 'TAIGA', 'SNOW'],
    wanderSpeed: 1.2,
    fleeSpeed: 3.1,
    maxHp: 20,
    interactLabel: 'Collect Plume',
    harvestItem: 'feather',
    huntLoot: [{ itemId: 'feather', min: 2, max: 3 }],
    harvestCooldownSeconds: 75,
    soundKey: 'animal_songbird',
  },
  firefly: {
    kind: 'firefly',
    name: 'Lantern Firefly',
    biomes: ['NORMAL', 'SWAMP', 'JUNGLE'],
    wanderSpeed: 0.95,
    fleeSpeed: 2.0,
    maxHp: 8,
    interactLabel: 'Admire Glow',
    harvestItem: 'dye_gold',
    huntLoot: [{ itemId: 'dye_gold', min: 1, max: 1 }],
    harvestCooldownSeconds: 95,
    soundKey: 'animal_butterfly',
  },
  mountain_goat: {
    kind: 'mountain_goat',
    name: 'Alpine Goat',
    biomes: ['TAIGA', 'SNOW', 'NORMAL'],
    wanderSpeed: 0.95,
    fleeSpeed: 2.7,
    maxHp: 38,
    interactLabel: 'Milk Goat',
    requiresEmptyBottle: true,
    harvestItem: 'milk_bottle',
    bonusItem: 'wool',
    huntLoot: [
      { itemId: 'raw_meat', min: 2, max: 3 },
      { itemId: 'wool', min: 1, max: 2 },
      { itemId: 'bone', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_sheep',
  },
  arctic_fox: {
    kind: 'arctic_fox',
    name: 'Arctic Fox',
    biomes: ['SNOW', 'TAIGA'],
    wanderSpeed: 1.25,
    fleeSpeed: 3.4,
    maxHp: 28,
    interactLabel: 'Befriend',
    harvestItem: 'ice_shard',
    huntLoot: [
      { itemId: 'wolf_pelt', min: 1, max: 2 },
      { itemId: 'raw_meat', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_fox',
  },
  parrot: {
    kind: 'parrot',
    name: 'Scarlet Parrot',
    biomes: ['JUNGLE'],
    wanderSpeed: 1.35,
    fleeSpeed: 3.2,
    maxHp: 16,
    interactLabel: 'Gather Plume',
    harvestItem: 'feather',
    bonusItem: 'dye_red',
    huntLoot: [
      { itemId: 'feather', min: 2, max: 4 },
      { itemId: 'raw_poultry', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 70,
    soundKey: 'animal_songbird',
  },
  monkey: {
    kind: 'monkey',
    name: 'Canopy Monkey',
    biomes: ['JUNGLE'],
    wanderSpeed: 1.3,
    fleeSpeed: 3.3,
    maxHp: 24,
    interactLabel: 'Trade Fruit',
    harvestItem: 'banana',
    huntLoot: [
      { itemId: 'banana', min: 1, max: 2 },
      { itemId: 'leather', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 75,
    soundKey: 'animal_chicken',
  },
  camel: {
    kind: 'camel',
    name: 'Dune Camel',
    biomes: ['DESERT', 'SAVANNA'],
    wanderSpeed: 0.72,
    fleeSpeed: 2.0,
    maxHp: 52,
    interactLabel: 'Gather Wool',
    harvestItem: 'wool',
    bonusItem: 'leather',
    huntLoot: [
      { itemId: 'raw_meat', min: 2, max: 4 },
      { itemId: 'leather', min: 2, max: 3 },
      { itemId: 'bone', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 95,
    soundKey: 'animal_cow',
  },
  sand_lizard: {
    kind: 'sand_lizard',
    name: 'Sun Gecko',
    biomes: ['DESERT', 'SAVANNA'],
    wanderSpeed: 1.2,
    fleeSpeed: 3.0,
    maxHp: 16,
    interactLabel: 'Inspect Lizard',
    harvestItem: 'dye_gold',
    huntLoot: [
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'leather', min: 1, max: 1 },
    ],
    harvestCooldownSeconds: 90,
    soundKey: 'animal_frog',
  },
  wild_boar: {
    kind: 'wild_boar',
    name: 'Forest Boar',
    biomes: ['TAIGA', 'NORMAL', 'SWAMP'],
    wanderSpeed: 0.95,
    fleeSpeed: 2.6,
    maxHp: 44,
    hostile: true,
    interactLabel: 'Forage Truffles',
    harvestItem: 'mushroom_bolete',
    bonusItem: 'leather',
    huntLoot: [
      { itemId: 'raw_pork', min: 2, max: 4 },
      { itemId: 'boar_tusk', min: 1, max: 2 },
      { itemId: 'leather', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 90,
    soundKey: 'animal_pig',
  },
  wolf: {
    kind: 'wolf',
    name: 'Timber Wolf',
    biomes: ['TAIGA', 'SNOW'],
    wanderSpeed: 1.25,
    fleeSpeed: 3.5,
    maxHp: 40,
    hostile: true,
    interactLabel: 'Befriend Wolf',
    harvestItem: 'bone',
    huntLoot: [
      { itemId: 'wolf_pelt', min: 1, max: 2 },
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'bone', min: 1, max: 2 },
    ],
    harvestCooldownSeconds: 95,
    soundKey: 'animal_fox',
  },
  honeybee: {
    kind: 'honeybee',
    name: 'Meadow Honeybee',
    biomes: ['NORMAL', 'SAVANNA', 'JUNGLE'],
    wanderSpeed: 1.15,
    fleeSpeed: 2.2,
    maxHp: 8,
    interactLabel: 'Gather Honey',
    harvestItem: 'honeycomb',
    huntLoot: [{ itemId: 'honeycomb', min: 1, max: 1 }],
    harvestCooldownSeconds: 85,
    soundKey: 'animal_butterfly',
  },
};

export function createWildlife(
  uid: string,
  biome: BiomeId,
  wx: number,
  wy: number,
  roll: number,
  nearWater = false,
  isNight = false,
  elevation = 1
): WildlifeEntity {
  let kind: WildlifeKind = 'rabbit';

  if (isNight && roll < 0.24) {
    kind = biome === 'SWAMP' || biome === 'JUNGLE' || biome === 'NORMAL' ? 'firefly' : 'owl';
  } else if (nearWater && biome !== 'SNOW' && biome !== 'DESERT') {
    if (roll < 0.24) kind = 'duck';
    else if (roll < 0.44) kind = 'goose';
    else if (roll < 0.64) kind = 'frog';
    else if (roll < 0.8) kind = 'turtle';
    else if (roll < 0.92) kind = 'crab';
    else kind = 'koi_fish';
  } else if (elevation >= 3) {
    if (roll < 0.42) kind = 'mountain_goat';
    else if (roll < 0.68) kind = 'stone_golem';
    else if (roll < 0.85) kind = 'llama';
    else kind = biome === 'SNOW' ? 'arctic_fox' : 'owl';
  } else if (biome === 'DESERT') {
    if (roll < 0.3) kind = 'camel';
    else if (roll < 0.52) kind = 'ostrich';
    else if (roll < 0.74) kind = 'sand_lizard';
    else if (roll < 0.9) kind = 'rabbit';
    else kind = 'crab';
  } else if (biome === 'SAVANNA') {
    if (roll < 0.2) kind = 'deer';
    else if (roll < 0.36) kind = 'ostrich';
    else if (roll < 0.5) kind = 'llama';
    else if (roll < 0.64) kind = 'horse';
    else if (roll < 0.76) kind = 'chicken';
    else if (roll < 0.88) kind = 'honeybee';
    else kind = 'dog';
  } else if (biome === 'SWAMP') {
    if (roll < 0.22) kind = 'frog';
    else if (roll < 0.38) kind = 'snail';
    else if (roll < 0.54) kind = 'slime';
    else if (roll < 0.68) kind = 'turtle';
    else if (roll < 0.82) kind = 'goose';
    else if (roll < 0.92) kind = 'wild_boar';
    else kind = 'duck';
  } else if (biome === 'SNOW') {
    if (roll < 0.24) kind = 'arctic_fox';
    else if (roll < 0.44) kind = 'sheep';
    else if (roll < 0.62) kind = 'mountain_goat';
    else if (roll < 0.78) kind = 'wolf';
    else if (roll < 0.9) kind = 'llama';
    else kind = 'rabbit';
  } else if (biome === 'TAIGA') {
    if (roll < 0.18) kind = 'deer';
    else if (roll < 0.34) kind = 'wild_boar';
    else if (roll < 0.48) kind = 'wolf';
    else if (roll < 0.62) kind = 'sheep';
    else if (roll < 0.74) kind = 'llama';
    else if (roll < 0.85) kind = 'goose';
    else if (roll < 0.94) kind = 'owl';
    else kind = 'stone_golem';
  } else if (biome === 'JUNGLE') {
    if (roll < 0.2) kind = 'parrot';
    else if (roll < 0.38) kind = 'monkey';
    else if (roll < 0.54) kind = 'butterfly';
    else if (roll < 0.7) kind = 'frog';
    else if (roll < 0.82) kind = 'turtle';
    else if (roll < 0.92) kind = 'slime';
    else kind = 'pig';
  } else {
    if (roll < 0.11) kind = 'chicken';
    else if (roll < 0.21) kind = 'cow';
    else if (roll < 0.31) kind = 'sheep';
    else if (roll < 0.41) kind = 'pig';
    else if (roll < 0.51) kind = 'deer';
    else if (roll < 0.59) kind = 'horse';
    else if (roll < 0.66) kind = 'dog';
    else if (roll < 0.73) kind = 'goose';
    else if (roll < 0.81) kind = 'rabbit';
    else if (roll < 0.88) kind = 'honeybee';
    else if (roll < 0.94) kind = 'butterfly';
    else kind = 'fox';
  }

  const spec = WILDLIFE_SPECS[kind];
  const maxVariants = kind === 'chicken' ? 12 : kind === 'pig' ? 9 : kind === 'cow' ? 6 : kind === 'goose' ? 4 : 3;

  return {
    uid,
    kind,
    wx,
    wy,
    vx: 0,
    vy: 0,
    facing: 'SE',
    state: 'idle',
    stateTimer: 1.2 + roll * 2.2,
    animTime: roll * 3,
    homeWx: wx,
    homeWy: wy,
    resourceCooldown: 0,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    hurtTimer: 0,
    tamed: false,
    isBaby: roll < 0.12,
    breedCooldown: 0,
    variant: Math.floor(roll * 31) % maxVariants,
  };
}
