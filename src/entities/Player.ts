import { HOTBAR_SIZE, INVENTORY_CAPACITY } from '../config/constants';
import { createInitialSkills } from '../config/progression';
import { CharacterAppearance, EquipmentState, InventorySlot, PlayerState } from '../core/Types';

export const SKIN_TONES = [
  '#ffe5d0',
  '#fde0c8',
  '#f4c7a5',
  '#ebba94',
  '#e3a881',
  '#d3946a',
  '#c9855a',
  '#b57149',
  '#9e603d',
  '#844d30',
  '#6e4028',
  '#542e1b',
];

export const HAIR_COLORS = [
  '#1b1e28',
  '#2c2018',
  '#38261a',
  '#5c3c24',
  '#7c4f2b',
  '#a66a35',
  '#c99646',
  '#e6c465',
  '#9e3424',
  '#c94b34',
  '#b8bec9',
  '#e8ecf4',
  '#d4769c',
  '#3e8f7b',
  '#4f6ec4',
  '#6854a8',
];

export const EYE_COLORS = ['#222533', '#2e6b4f', '#3b6cb8', '#704427', '#7b4899', '#99483b', '#418a8a'];

export const OUTFIT_COLORS = [
  '#3e78a6',
  '#b5443a',
  '#418752',
  '#c9862d',
  '#6b4c9e',
  '#d16d91',
  '#36434d',
  '#a66a3c',
  '#2d8784',
  '#8f4f32',
  '#4c5b8f',
  '#c45d43',
];

export const PANTS_COLORS = [
  '#2c3a4f',
  '#3d3228',
  '#4f493f',
  '#293f32',
  '#5e4334',
  '#222530',
  '#4c3c5c',
];

export const HAT_COLORS = [
  '#c99a49',
  '#8c5233',
  '#3e78a6',
  '#b5443a',
  '#418752',
  '#36434d',
  '#6b4c9e',
  '#d4769c',
];

export const SHOE_COLORS = ['#3b2619', '#242730', '#694025', '#8f5934', '#4d3138', '#334d3d'];

export const HAIRSTYLE_NAMES = [
  'Traveler Part',
  'Spiky Crop',
  'Long Flowing',
  'Cozy Bob',
  'Twin Pigtails',
  'High Ponytail',
  'Wavy Curls',
  'Hooded Bangs',
  'Top Bun',
  'Slick Back',
  'Wind-Tossed',
  'Braided Crown',
  'RangerSwept',
  'Side Shave',
  'Curly Afro',
  'Twin Buns',
  'Wolf Cut',
  'Knight Crop',
  'Long Braid',
  'Fluffy Fringe',
  'Shaggy Layers',
  'Scholar Part',
  'High Pompadour',
  'Bob & Ribbon',
];

export const EYE_STYLE_NAMES: CharacterAppearance['eyeStyle'][] = [
  'bright',
  'round',
  'calm',
  'sharp',
  'wide',
  'cheery',
];

export const MUSTACHE_NAMES = [
  'None',
  'Dapper Stache',
  'Handlebar',
  'Walrus',
  'Pencil',
  'Ranger Brush',
  'Twirled',
  'Wise Elder',
];

export const BEARD_NAMES = [
  'None',
  'Light Stubble',
  'Goatee',
  'Full Explorer',
  'Blacksmith Square',
  'Wizard Long',
  'Chin Curtain',
  'Mutton Chops',
];

export const GLASSES_NAMES = [
  'None',
  'Round Scholar',
  'Square Tortoise',
  'Aviator Brass',
  'Monocle',
  'Tinted Goggles',
];

export const HAT_NAMES = [
  'None',
  'Straw Sun Hat',
  'Cowboy Stetson',
  'Ranger Hood',
  'Beanie',
  'Scholar Cap',
  'Witch Brim',
  'Bandana',
  'Flower Garland',
  'Crown Circlet',
  'Top Hat',
];

export const SHIRT_STYLE_NAMES = [
  'Explorer Tunic',
  'Farmer Overalls',
  'Ranger Vest',
  'Cozy Sweater',
  'Tavern Shirt',
  'Scholar Coat',
  'Voyager Jerkin',
  'Sundress Sash',
];

export const SHOE_STYLE_NAMES = [
  'Leather Boots',
  'High Riding Boots',
  'Work Clogs',
  'Trail Sneakers',
  'Sandals',
  'Steel Greaves',
];

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skinTone: '#f4c7a5',
  eyeColor: '#222533',
  eyeStyle: 'bright',
  hairStyle: 0,
  hairColor: '#5c3c24',
  facialStyle: 'none',
  mustacheStyle: 0,
  beardStyle: 0,
  glassesStyle: 0,
  hatStyle: 0,
  hatColor: '#c99a49',
  shirtStyle: 0,
  shoeStyle: 0,
  shoeColor: '#3b2619',
  pantsColor: '#2c3a4f',
  outfitColor: '#3e78a6',
  accentColor: '#d99848',
  presetName: 'Frontier Explorer',
  archetype: 'Explorer',
  locks: {},
};

export const CHARACTER_PRESETS: CharacterAppearance[] = [
  { ...DEFAULT_APPEARANCE },
  {
    ...DEFAULT_APPEARANCE,
    skinTone: '#c9855a',
    eyeColor: '#2e6b4f',
    eyeStyle: 'calm',
    hairStyle: 5,
    hairColor: '#222733',
    facialStyle: 'freckles',
    hatStyle: 3,
    hatColor: '#418752',
    shirtStyle: 2,
    outfitColor: '#418752',
    accentColor: '#e3a634',
    presetName: 'Jungle Ranger',
    archetype: 'Ranger',
  },
  {
    ...DEFAULT_APPEARANCE,
    skinTone: '#fde0c8',
    eyeColor: '#3b6cb8',
    eyeStyle: 'round',
    hairStyle: 4,
    hairColor: '#c99646',
    facialStyle: 'blush',
    hatStyle: 1,
    hatColor: '#c99a49',
    shirtStyle: 1,
    outfitColor: '#b5443a',
    accentColor: '#f2e4c9',
    presetName: 'Cozy Farmer',
    archetype: 'Farmer',
  },
  {
    ...DEFAULT_APPEARANCE,
    skinTone: '#9e603d',
    eyeColor: '#704427',
    eyeStyle: 'sharp',
    hairStyle: 1,
    hairColor: '#38261a',
    facialStyle: 'beard',
    mustacheStyle: 5,
    beardStyle: 4,
    hatStyle: 0,
    shirtStyle: 2,
    shoeStyle: 5,
    outfitColor: '#36434d',
    accentColor: '#d97a38',
    presetName: 'Mountain Smith',
    archetype: 'Blacksmith',
  },
  {
    ...DEFAULT_APPEARANCE,
    skinTone: '#ebba94',
    eyeColor: '#7b4899',
    eyeStyle: 'wide',
    hairStyle: 21,
    hairColor: '#7c4f2b',
    facialStyle: 'glasses',
    glassesStyle: 1,
    hatStyle: 5,
    hatColor: '#6b4c9e',
    shirtStyle: 5,
    outfitColor: '#6b4c9e',
    accentColor: '#e6c465',
    presetName: 'Frontier Scholar',
    archetype: 'Scholar',
  },
  {
    ...DEFAULT_APPEARANCE,
    skinTone: '#844d30',
    eyeColor: '#418a8a',
    eyeStyle: 'cheery',
    hairStyle: 14,
    hairColor: '#1b1e28',
    facialStyle: 'none',
    mustacheStyle: 2,
    beardStyle: 2,
    glassesStyle: 3,
    hatStyle: 2,
    hatColor: '#8c5233',
    shirtStyle: 6,
    shoeStyle: 1,
    outfitColor: '#c9862d',
    accentColor: '#2d8784',
    presetName: 'Trail Outrider',
    archetype: 'Outrider',
  },
];

interface ArchetypeRule {
  name: string;
  outfitPalette: string[];
  accentPalette: string[];
  hatChoices: number[];
  hatProb: number;
  shirtChoices: number[];
  shoeChoices: number[];
  glassesProb: number;
  facialHairProb: number;
}

const ARCHETYPE_RULES: ArchetypeRule[] = [
  {
    name: 'Ranger',
    outfitPalette: ['#418752', '#2d8784', '#3e78a6', '#5c6b43'],
    accentPalette: ['#e3a634', '#d99848', '#c97a3b'],
    hatChoices: [2, 3, 7, 1],
    hatProb: 0.72,
    shirtChoices: [0, 2, 6],
    shoeChoices: [0, 1, 3],
    glassesProb: 0.2,
    facialHairProb: 0.45,
  },
  {
    name: 'Homesteader',
    outfitPalette: ['#b5443a', '#c9862d', '#a66a3c', '#8f4f32'],
    accentPalette: ['#f2e4c9', '#e3a634', '#418752'],
    hatChoices: [1, 4, 8],
    hatProb: 0.65,
    shirtChoices: [1, 3, 4, 7],
    shoeChoices: [0, 2, 4],
    glassesProb: 0.22,
    facialHairProb: 0.35,
  },
  {
    name: 'Scholar',
    outfitPalette: ['#6b4c9e', '#4c5b8f', '#36434d', '#3e78a6'],
    accentPalette: ['#e6c465', '#d4769c', '#5fcde4'],
    hatChoices: [5, 6, 10],
    hatProb: 0.55,
    shirtChoices: [5, 3, 4],
    shoeChoices: [0, 2, 3],
    glassesProb: 0.68,
    facialHairProb: 0.38,
  },
  {
    name: 'Alchemist',
    outfitPalette: ['#2d8784', '#6b4c9e', '#d16d91', '#418752'],
    accentPalette: ['#e6c465', '#f282a8', '#78e0a8'],
    hatChoices: [6, 8, 9, 7],
    hatProb: 0.68,
    shirtChoices: [5, 7, 2],
    shoeChoices: [1, 3, 4],
    glassesProb: 0.5,
    facialHairProb: 0.3,
  },
  {
    name: 'Blacksmith',
    outfitPalette: ['#36434d', '#8f4f32', '#b5443a', '#c45d43'],
    accentPalette: ['#d97a38', '#e3a634', '#c8ced8'],
    hatChoices: [7, 4, 2],
    hatProb: 0.4,
    shirtChoices: [2, 1, 6],
    shoeChoices: [5, 0, 2],
    glassesProb: 0.18,
    facialHairProb: 0.72,
  },
  {
    name: 'Noblescout',
    outfitPalette: ['#4c5b8f', '#b5443a', '#6b4c9e', '#3e78a6'],
    accentPalette: ['#e6c465', '#f2e4c9', '#d4769c'],
    hatChoices: [9, 10, 2, 8],
    hatProb: 0.62,
    shirtChoices: [6, 5, 7],
    shoeChoices: [1, 5, 0],
    glassesProb: 0.32,
    facialHairProb: 0.4,
  },
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Systematic procedural character generator respecting color harmony,
 * logical archetypes, and user-locked appearance layers.
 */
export function generateCohesiveAppearance(current?: CharacterAppearance): CharacterAppearance {
  const locks = current?.locks ?? {};
  const rule = pick(ARCHETYPE_RULES);

  const skinTone = locks.skin && current ? current.skinTone : pick(SKIN_TONES);

  // Choose natural hair color ~72% of time or dyed fantasy color ~28%
  const hairPool = Math.random() < 0.72 ? HAIR_COLORS.slice(0, 11) : HAIR_COLORS;
  const hairColor = locks.hair && current ? current.hairColor : pick(hairPool);
  const hairStyle = locks.hair && current ? current.hairStyle : Math.floor(Math.random() * HAIRSTYLE_NAMES.length);

  const eyeColor = locks.eyes && current ? current.eyeColor : pick(EYE_COLORS);
  const eyeStyle = locks.eyes && current ? current.eyeStyle : pick(EYE_STYLE_NAMES);

  // Beard/mustache logical pairing matching hair color
  let facialStyle: CharacterAppearance['facialStyle'] = current?.facialStyle ?? 'none';
  let mustacheStyle = current?.mustacheStyle ?? 0;
  let beardStyle = current?.beardStyle ?? 0;
  let glassesStyle = current?.glassesStyle ?? 0;

  if (!locks.facial) {
    const hasFacialHair = Math.random() < rule.facialHairProb;
    if (hasFacialHair) {
      mustacheStyle = Math.random() < 0.7 ? 1 + Math.floor(Math.random() * 7) : 0;
      beardStyle = Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 7) : 0;
      if (mustacheStyle === 0 && beardStyle === 0) beardStyle = 1;
      facialStyle = 'beard';
    } else {
      mustacheStyle = 0;
      beardStyle = 0;
      const r = Math.random();
      facialStyle = r < 0.28 ? 'freckles' : r < 0.56 ? 'blush' : 'none';
    }
    glassesStyle = Math.random() < rule.glassesProb ? 1 + Math.floor(Math.random() * (GLASSES_NAMES.length - 1)) : 0;
    if (glassesStyle > 0 && facialStyle === 'none') {
      facialStyle = 'glasses';
    }
  }

  const outfitColor = locks.outfit && current ? current.outfitColor : pick(rule.outfitPalette);
  const accentColor = locks.outfit && current ? current.accentColor : pick(rule.accentPalette);
  const shirtStyle = locks.outfit && current ? (current.shirtStyle ?? 0) : pick(rule.shirtChoices);
  const pantsColor = locks.outfit && current ? (current.pantsColor ?? PANTS_COLORS[0]) : pick(PANTS_COLORS);

  const hatStyle =
    locks.hat && current
      ? (current.hatStyle ?? 0)
      : Math.random() < rule.hatProb
        ? pick(rule.hatChoices)
        : 0;
  const hatColor =
    locks.hat && current
      ? (current.hatColor ?? HAT_COLORS[0])
      : Math.random() < 0.5
        ? outfitColor
        : pick(HAT_COLORS);

  const shoeStyle = locks.shoes && current ? (current.shoeStyle ?? 0) : pick(rule.shoeChoices);
  const shoeColor = locks.shoes && current ? (current.shoeColor ?? SHOE_COLORS[0]) : pick(SHOE_COLORS);

  return {
    skinTone,
    eyeColor,
    eyeStyle,
    hairStyle,
    hairColor,
    facialStyle,
    mustacheStyle,
    beardStyle,
    glassesStyle,
    hatStyle,
    hatColor,
    shirtStyle,
    shoeStyle,
    shoeColor,
    pantsColor,
    outfitColor,
    accentColor,
    presetName: `${rule.name} #${Math.floor(100 + Math.random() * 899)}`,
    archetype: rule.name,
    locks: { ...locks },
  };
}

export function createInitialEquipment(): EquipmentState {
  return {
    head: null,
    torso: null,
    legs: null,
    back: null,
    accessory: null,
  };
}

export function createInitialPlayerState(appearance: CharacterAppearance = DEFAULT_APPEARANCE): PlayerState {
  const capacity = INVENTORY_CAPACITY;
  const hotbarSize = HOTBAR_SIZE;
  const slots: InventorySlot[] = Array.from({ length: capacity }, () => ({
    itemId: null,
    count: 0,
  }));

  // Starter provisions: Waterskin (2 charges), 2 Wild Berries, 1 Empty Bottle
  slots[0] = { itemId: 'water_container', count: 1, charges: 2 };
  slots[1] = { itemId: 'berry', count: 2 };
  slots[2] = { itemId: 'empty_bottle', count: 1 };

  return {
    wx: 0.5,
    wy: 0.5,
    wz: 1,
    vz: 0,
    groundZ: 1,
    isJumping: false,
    jumpCooldown: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    landSquashTimer: 0,
    vx: 0,
    vy: 0,
    facing: 'S',
    appearance: { ...appearance },
    equipment: createInitialEquipment(),
    stats: {
      health: 100,
      maxHealth: 100,
      stamina: 100,
      maxStamina: 100,
      hunger: 100,
      maxHunger: 100,
      thirst: 100,
      maxThirst: 100,
      warmth: 100,
      maxWarmth: 100,
      sleep: 100,
      maxSleep: 100,
    },
    xp: 0,
    level: 1,
    coins: 25,
    equippedTool: 'none',
    inventory: {
      slots,
      hotbarSize,
      capacity,
      selectedHotbarIndex: 0,
    },
    isMoving: false,
    isSprinting: false,
    isCrouching: false,
    isSitting: false,
    isClimbing: false,
    burnTimer: 0,
    isFreezing: false,
    isSlipping: false,
    inWater: false,
    waterDepth: 'none',
    isSwimming: false,
    ridingRaft: false,
    animState: 'idle',
    animTime: 0,
    actionTimer: 0,
    actionCooldown: 0,
    hurtTimer: 0,
    deathTimer: 0,
    respawnWx: 0.5,
    respawnWy: 0.5,
    interactionTarget: null,
    inShelter: false,
    nearCampfire: false,
    currentBiome: 'NORMAL',
    survivalTimeSeconds: 0,
    nightsSurvived: 0,
    skills: createInitialSkills(),
    buffs: [],
    discoveredFlora: [],
    discoveredFish: [],
    readBooks: [],
    huntingKills: 0,
  };
}
