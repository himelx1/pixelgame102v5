import { TILE_H, TILE_W } from '../config/constants';
import { CropKind, LandmarkKind, WildlifeKind } from '../core/Types';
import { PALETTE } from './PixelArtPalette';
import { SpriteCanvas, fillOval, isoDiamond, makeCanvas, px } from './SpritePrimitives';

const CHEST_PALETTES: Array<[string, string, string, string]> = [
  ['#4e6e3e', '#6d9454', '#263820', '#d9c47c'], // 0 Watchtower Ranger
  ['#b88b3a', '#e3b856', '#5e4418', '#fff0a8'], // 1 Dawnwind Bellkeeper
  ['#694328', '#8f5d38', '#382112', '#d4a348'], // 2 Forester Timber
  ['#7c848f', '#b8c0cc', '#3e444d', '#f5c842'], // 3 Mason Plaza
  ['#914b32', '#c46a49', '#4a2417', '#e8cf79'], // 4 Innkeeper Cellar
  ['#9e2d48', '#d9486b', '#4d1421', '#ffe0a8'], // 5 Sakura Lacquer
  ['#56606b', '#8793a3', '#272c33', '#66f0ff'], // 6 Sentinel Lockbox
  ['#2a6e4c', '#45a673', '#153827', '#a3f7b5'], // 7 Verdant Fountain
  ['#3c7a9c', '#6ec4eb', '#1e4054', '#d4fbff'], // 8 Glacial Rune
  ['#b87c2a', '#ebb044', '#5c3c12', '#fff087'], // 9 Pharaoh Sun
  ['#5d3278', '#8d52b3', '#2d163d', '#5ee8a6'], // 10 Alchemist Velvet
  ['#3c4552', '#647285', '#1d2229', '#f28c38'], // 11 Prospector Iron
  ['#592e2e', '#854545', '#2b1515', '#c9d5e0'], // 12 Marauder Plunder
  ['#2e5d7a', '#4c8cb5', '#173040', '#f5c842'], // 13 Mariner Tackle
  ['#3f4861', '#69769c', '#1e2330', '#7be0f7'], // 14 Arcane Slate
  ['#a86428', '#d98a41', '#543012', '#ffe082'], // 15 Amber Savanna
  ['#42424a', '#70707d', '#1c1c21', '#ff7b2e'], // 16 Smithy Anvil
  ['#c7881c', '#f5b82e', '#61400a', '#fff5b8'], // 17 Beekeeper Honey
  ['#783948', '#ad5569', '#381820', '#5ce0d8'], // 18 Coral Sea Chest
  ['#2a1b2e', '#4d3254', '#120a14', '#ff5e2b'], // 19 Obsidian Ember
];

export function buildCustomChestSprite(variant: number, open: boolean): SpriteCanvas {
  const idx = ((variant % CHEST_PALETTES.length) + CHEST_PALETTES.length) % CHEST_PALETTES.length;
  const [dark, mid, outline, trim] = CHEST_PALETTES[idx];
  const { canvas, ctx } = makeCanvas(40, 40);

  fillOval(ctx, 20, 32, 12, 5, 'rgba(0,0,0,0.32)', 0.5);
  px(ctx, 8, 15, 24, 17, outline);
  px(ctx, 9, 16, 22, 15, dark);

  if (open) {
    px(ctx, 9, 10, 22, 7, mid);
    px(ctx, 10, 17, 20, 5, '#1c1410');
    px(ctx, 12, 18, 16, 3, trim);
  } else {
    px(ctx, 9, 14, 22, 7, mid);
  }

  // Ornate metal corner bands + emblem clasp
  px(ctx, 8, 21, 24, 2, outline);
  px(ctx, 9, 21, 22, 1.5, trim);
  px(ctx, 11, 14, 2, 17, trim);
  px(ctx, 27, 14, 2, 17, trim);
  px(ctx, 17, 19, 6, 6, outline);
  px(ctx, 18, 20, 4, 4, trim);

  if (idx === 5) px(ctx, 19, 11, 2, 2, '#ffb8d4');
  if (idx === 8 || idx === 14) px(ctx, 19, 11, 2, 2, '#d4fbff');
  if (idx === 19) px(ctx, 19, 11, 2, 2, '#ff7b2e');

  return canvas;
}

export function buildFurnitureSprite(kind: 'bench' | 'chair' | 'bookshelf' | 'watchtower'): SpriteCanvas {
  if (kind === 'bench') {
    const { canvas, ctx } = makeCanvas(50, 42);
    fillOval(ctx, 25, 34, 18, 6, 'rgba(0,0,0,0.25)', 0.5);
    px(ctx, 8, 13, 34, 10, PALETTE.outlineDark);
    px(ctx, 9, 14, 32, 8, PALETTE.woodBridge);
    px(ctx, 9, 14, 32, 2, PALETTE.woodBridgeLight);
    px(ctx, 9, 18, 32, 1.5, PALETTE.woodBridgeDark);
    px(ctx, 7, 23, 36, 5, PALETTE.woodBridgeLight);
    px(ctx, 10, 28, 4, 8, PALETTE.trunkDark);
    px(ctx, 36, 28, 4, 8, PALETTE.trunkDark);
    return canvas;
  }
  if (kind === 'chair') {
    const { canvas, ctx } = makeCanvas(36, 40);
    fillOval(ctx, 18, 33, 9, 4, 'rgba(0,0,0,0.24)', 0.5);
    px(ctx, 11, 10, 14, 12, PALETTE.outlineDark);
    px(ctx, 12, 11, 12, 10, PALETTE.woodBridge);
    px(ctx, 10, 22, 16, 4, PALETTE.woodBridgeLight);
    px(ctx, 11, 26, 3, 7, PALETTE.trunkDark);
    px(ctx, 22, 26, 3, 7, PALETTE.trunkDark);
    return canvas;
  }
  if (kind === 'bookshelf') {
    const { canvas, ctx } = makeCanvas(52, 62);
    fillOval(ctx, 26, 55, 16, 6, 'rgba(0,0,0,0.28)', 0.5);
    px(ctx, 9, 10, 34, 44, PALETTE.outlineDark);
    px(ctx, 10, 11, 32, 42, PALETTE.woodBridgeDark);
    px(ctx, 12, 13, 28, 38, '#2b1c12');
    const cols = ['#c94848', '#3c7a9c', '#529c56', '#d9a438', '#8d52b3', '#e07a38'];
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = 15 + shelf * 12;
      px(ctx, 12, sy + 9, 28, 2.5, PALETTE.woodBridgeLight);
      for (let b = 0; b < 7; b++) {
        px(ctx, 13 + b * 3.8, sy + 1 + (b % 2), 3, 8 - (b % 2), cols[(b + shelf * 2) % cols.length]);
      }
    }
    return canvas;
  }

  // Climbable 2-story Lookout Watchtower
  const { canvas, ctx } = makeCanvas(96, 132);
  fillOval(ctx, 48, 120, 32, 12, 'rgba(0,0,0,0.34)', 0.5);
  px(ctx, 24, 102, 48, 16, PALETTE.ashlarMid);
  px(ctx, 26, 104, 44, 12, PALETTE.ashlarDark);
  px(ctx, 28, 44, 6, 64, PALETTE.trunkDark);
  px(ctx, 62, 44, 6, 64, PALETTE.trunkDark);
  px(ctx, 32, 56, 32, 4, PALETTE.woodBridge);
  px(ctx, 32, 82, 32, 4, PALETTE.woodBridge);
  // Ladder rungs
  px(ctx, 44, 46, 2, 68, PALETTE.woodBridgeLight);
  px(ctx, 50, 46, 2, 68, PALETTE.woodBridgeLight);
  for (let y = 50; y < 112; y += 6) px(ctx, 44, y, 8, 1.5, PALETTE.woodBridgeLight);
  // Observation gallery
  px(ctx, 20, 36, 56, 12, PALETTE.woodBridge);
  px(ctx, 20, 34, 56, 4, PALETTE.woodBridgeLight);
  px(ctx, 22, 22, 4, 14, PALETTE.trunkDark);
  px(ctx, 70, 22, 4, 14, PALETTE.trunkDark);
  px(ctx, 46, 26, 4, 6, PALETTE.flameCore);
  ctx.fillStyle = PALETTE.villageRoof;
  ctx.beginPath();
  ctx.moveTo(48, 4);
  ctx.lineTo(80, 24);
  ctx.lineTo(16, 24);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

export function buildFarmCropSprite(crop: CropKind, ripe: boolean): SpriteCanvas {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 6);
  isoDiamond(ctx, '#6b472b', '#4d321d', '#3b2514', '#855a38', 3);
  px(ctx, 22, 11, 20, 10, crop === 'wheat' && ripe ? '#d9ba4c' : PALETTE.oakLeaves2);
  if (!ripe) return canvas;

  switch (crop) {
    case 'wheat':
      px(ctx, 24, 8, 3, 9, '#f2d04e');
      px(ctx, 31, 9, 3, 9, '#f2d04e');
      px(ctx, 37, 8, 3, 9, '#f2d04e');
      break;
    case 'carrot':
      px(ctx, 26, 14, 4, 4, '#f2722e');
      px(ctx, 34, 16, 4, 4, '#f2722e');
      break;
    case 'pumpkin':
      px(ctx, 26, 12, 10, 8, '#eb6f24');
      px(ctx, 30, 10, 2, 3, PALETTE.oakLeaves1);
      break;
    case 'cotton':
      px(ctx, 25, 13, 4, 4, '#ffffff');
      px(ctx, 34, 14, 4, 4, '#ffffff');
      break;
    case 'tomato':
      px(ctx, 25, 12, 4, 4, '#e63535');
      px(ctx, 34, 14, 4, 4, '#ff4d4d');
      break;
    case 'corn':
      px(ctx, 25, 6, 3, 12, '#f5d442');
      px(ctx, 33, 7, 3, 11, '#f5d442');
      break;
    case 'potato':
      px(ctx, 26, 14, 5, 4, '#c79a5a');
      px(ctx, 33, 15, 5, 4, '#b38548');
      break;
    case 'strawberry':
      px(ctx, 25, 13, 4, 4, '#ff4268');
      px(ctx, 34, 15, 4, 4, '#ff4268');
      break;
    case 'chili':
      px(ctx, 25, 13, 3, 5, '#eb2f2f');
      px(ctx, 34, 14, 3, 5, '#ff5c26');
      break;
    default:
      px(ctx, 25, 13, 3, 3, PALETTE.berryBright);
      px(ctx, 33, 15, 3, 3, PALETTE.berryRed);
      px(ctx, 29, 17, 3, 3, PALETTE.berryBright);
  }
  return canvas;
}

export function buildAllLandmarkSprites(): Map<string, SpriteCanvas> {
  const out = new Map<string, SpriteCanvas>();
  const kinds: LandmarkKind[] = [
    'watchtower', 'bell_tower', 'ranger_cabin', 'bench_plaza', 'tavern_patio',
    'sakura_shrine', 'guardian_courtyard', 'mossy_fountain', 'ice_obelisk', 'sunstone_pyramid',
    'witch_gazebo', 'mine_depot', 'bandit_camp', 'fisherman_pier', 'waystone_circle',
    'baobab_altar', 'roadside_forge', 'apiary_pavilion', 'pirate_wreck', 'obsidian_vault',
    'abandoned_camp', 'ancient_ruins', 'treasure_cache', 'crystal_formation', 'standing_stones',
  ];

  for (const kind of kinds) {
    for (const looted of [false, true]) {
      const { canvas, ctx } = makeCanvas(104, 108);
      fillOval(ctx, 52, 96, 34, 12, 'rgba(0,0,0,0.28)', 0.5);

      switch (kind) {
        case 'watchtower':
          px(ctx, 30, 32, 6, 60, PALETTE.trunkDark);
          px(ctx, 68, 32, 6, 60, PALETTE.trunkDark);
          px(ctx, 24, 28, 56, 10, PALETTE.woodBridge);
          px(ctx, 28, 12, 48, 16, PALETTE.villageRoof);
          if (!looted) px(ctx, 48, 34, 6, 6, PALETTE.flameCore);
          break;
        case 'bell_tower':
          px(ctx, 34, 30, 36, 64, PALETTE.ashlarMid);
          px(ctx, 36, 32, 32, 60, PALETTE.ashlarLight);
          px(ctx, 44, 38, 16, 18, '#26232e');
          px(ctx, 47, 42, 10, 10, '#f5c842');
          px(ctx, 28, 14, 48, 18, '#3f76c7');
          break;
        case 'ranger_cabin':
          px(ctx, 24, 44, 56, 46, PALETTE.woodBridge);
          px(ctx, 18, 22, 68, 24, '#3a6e38');
          px(ctx, 44, 60, 14, 30, PALETTE.trunkDark);
          px(ctx, 64, 54, 10, 10, '#ffe07d');
          break;
        case 'bench_plaza':
          px(ctx, 18, 66, 68, 20, PALETTE.courtyardBase);
          px(ctx, 28, 48, 48, 10, PALETTE.woodBridgeLight);
          px(ctx, 46, 32, 12, 34, PALETTE.ashlarLight);
          break;
        case 'tavern_patio':
          px(ctx, 20, 42, 64, 46, PALETTE.villagePlaster);
          px(ctx, 16, 20, 72, 24, PALETTE.villageRoof);
          px(ctx, 28, 66, 48, 12, PALETTE.woodBridge);
          break;
        case 'sakura_shrine':
          px(ctx, 26, 28, 8, 62, '#c73a32');
          px(ctx, 70, 28, 8, 62, '#c73a32');
          px(ctx, 18, 20, 68, 8, '#a62c24');
          px(ctx, 22, 32, 60, 5, '#c73a32');
          px(ctx, 44, 64, 16, 24, PALETTE.ashlarLight);
          break;
        case 'guardian_courtyard':
          px(ctx, 20, 58, 64, 24, PALETTE.ashlarDark);
          px(ctx, 36, 22, 32, 46, PALETTE.ashlarMid);
          px(ctx, 42, 26, 20, 18, PALETTE.ashlarLight);
          if (!looted) px(ctx, 48, 48, 8, 8, PALETTE.beaconGlow);
          break;
        case 'mossy_fountain':
          px(ctx, 22, 60, 60, 24, PALETTE.ashlarDark);
          px(ctx, 28, 56, 48, 10, PALETTE.shallowWater);
          px(ctx, 44, 30, 16, 30, PALETTE.ashlarMid);
          px(ctx, 48, 24, 8, 6, PALETTE.waterFoam);
          break;
        case 'ice_obelisk':
        case 'crystal_formation':
          px(ctx, 42, 14, 20, 72, PALETTE.iceCrystalMid);
          px(ctx, 26, 38, 16, 48, PALETTE.iceCrystalDark);
          px(ctx, 62, 34, 16, 52, PALETTE.iceCrystalLight);
          break;
        case 'sunstone_pyramid':
          ctx.fillStyle = PALETTE.sandstoneBase;
          ctx.beginPath();
          ctx.moveTo(52, 14);
          ctx.lineTo(90, 86);
          ctx.lineTo(14, 86);
          ctx.closePath();
          ctx.fill();
          px(ctx, 46, 58, 12, 28, '#2b1b0e');
          if (!looted) px(ctx, 48, 22, 8, 8, '#ffd447');
          break;
        case 'witch_gazebo':
          px(ctx, 24, 72, 56, 14, PALETTE.ashlarDark);
          px(ctx, 30, 38, 6, 38, '#4f3059');
          px(ctx, 68, 38, 6, 38, '#4f3059');
          ctx.fillStyle = '#5c2d73';
          ctx.beginPath();
          ctx.moveTo(52, 10);
          ctx.lineTo(88, 42);
          ctx.lineTo(16, 42);
          ctx.closePath();
          ctx.fill();
          break;
        case 'mine_depot':
          px(ctx, 20, 44, 64, 44, PALETTE.rockDark);
          px(ctx, 34, 52, 36, 36, '#14171c');
          px(ctx, 28, 36, 48, 10, PALETTE.woodBridge);
          if (!looted) px(ctx, 44, 72, 14, 8, PALETTE.goldBright);
          break;
        case 'bandit_camp':
          px(ctx, 22, 50, 60, 34, '#854545');
          px(ctx, 28, 28, 48, 24, '#592e2e');
          px(ctx, 48, 68, 10, 12, PALETTE.flameMid);
          break;
        case 'fisherman_pier':
          px(ctx, 18, 62, 68, 16, PALETTE.dockPlankBase);
          px(ctx, 26, 26, 52, 36, PALETTE.woodBridgeLight);
          px(ctx, 22, 18, 60, 10, '#2e5d7a');
          break;
        case 'waystone_circle':
        case 'ancient_ruins':
        case 'standing_stones':
          px(ctx, 18, 36, 14, 50, PALETTE.ashlarMid);
          px(ctx, 72, 38, 14, 48, PALETTE.ashlarDark);
          px(ctx, 40, 18, 22, 68, PALETTE.ashlarLight);
          if (!looted) px(ctx, 46, 34, 10, 10, PALETTE.beaconGlow);
          break;
        case 'baobab_altar':
          px(ctx, 24, 60, 56, 22, PALETTE.savannaGrassDark);
          px(ctx, 36, 36, 32, 36, '#7d553c');
          px(ctx, 24, 24, 56, 16, PALETTE.baobab2);
          break;
        case 'roadside_forge':
          px(ctx, 24, 44, 56, 42, PALETTE.cobbleDark);
          px(ctx, 34, 54, 24, 24, '#1b1d24');
          px(ctx, 38, 60, 16, 14, PALETTE.flameOuter);
          px(ctx, 64, 68, 16, 12, '#7d8a99');
          break;
        case 'apiary_pavilion':
          px(ctx, 22, 66, 60, 18, PALETTE.woodBridgeLight);
          px(ctx, 38, 36, 28, 30, '#f5b82e');
          px(ctx, 18, 22, 68, 16, '#c7881c');
          break;
        case 'pirate_wreck':
          px(ctx, 14, 52, 76, 30, '#694224');
          px(ctx, 20, 44, 64, 14, PALETTE.woodBridge);
          px(ctx, 48, 14, 5, 42, PALETTE.trunkDark);
          px(ctx, 53, 18, 22, 16, '#ebe0c0');
          break;
        case 'obsidian_vault':
          px(ctx, 20, 32, 64, 56, '#18151d');
          px(ctx, 26, 38, 52, 46, '#2e2a38');
          px(ctx, 40, 50, 24, 34, '#120a14');
          if (!looted) px(ctx, 46, 56, 12, 14, '#ff682b');
          break;
        case 'abandoned_camp':
          px(ctx, 26, 62, 52, 18, PALETTE.rockDark);
          px(ctx, 38, 52, 24, 14, '#403834');
          break;
        case 'treasure_cache':
          px(ctx, 30, 54, 44, 26, '#7a4d29');
          px(ctx, 32, 48, 40, 10, looted ? '#5c3a1e' : '#e0b043');
          break;
      }

      if (looted) {
        px(ctx, 38, 76, 28, 6, 'rgba(20, 24, 28, 0.45)');
      }

      out.set(`${kind}_${looted ? 'looted' : 'fresh'}`, canvas);
    }
  }
  return out;
}

export function buildAllWildlifeSprites(): Map<string, SpriteCanvas> {
  const out = new Map<string, SpriteCanvas>();
  const kinds: WildlifeKind[] = [
    'chicken', 'duck', 'goose', 'cow', 'sheep', 'pig', 'llama', 'horse', 'ostrich', 'dog',
    'deer', 'rabbit', 'fox', 'frog', 'butterfly', 'songbird', 'snail', 'slime', 'koi_fish',
    'stone_golem', 'turtle', 'crab', 'owl', 'firefly', 'mountain_goat', 'arctic_fox',
    'parrot', 'monkey', 'camel', 'sand_lizard', 'wild_boar', 'wolf', 'honeybee',
  ];

  const chickenBody = [
    '#fffaf0', '#9c582b', '#496385', '#f5d259', '#f7c8d0', '#dde0fa',
    '#b5c9a8', '#38302c', '#f5f2e6', '#8f5228', '#c7d3db', '#ebd0a8',
  ];
  const pigBody = [
    '#f5a3b0', '#eb8898', '#c96f7b', '#f2c4a8', '#856054', '#523b34',
    '#f0d6dc', '#d48768', '#9c786e',
  ];
  const cowBody = [
    ['#f5f2eb', '#2b2623'],
    ['#f5e6d8', '#8c5332'],
    ['#a64a2e', '#fff7eb'],
    ['#2b2d33', '#f5f5f5'],
    ['#b87c4b', '#87542d'],
    ['#f0c47a', '#cf9c4c'],
  ];
  const gooseColors = ['#ffffff', '#a89f94', '#634838', '#383634'];

  const maxVarFor = (k: WildlifeKind) =>
    k === 'chicken' ? 12 : k === 'pig' ? 9 : k === 'cow' ? 6 : k === 'goose' ? 4 : 3;

  for (const k of kinds) {
    const varCount = maxVarFor(k);
    for (let v = 0; v < varCount; v++) {
      for (let f = 0; f < 4; f++) {
        const isLarge = k === 'stone_golem' || k === 'camel' || k === 'cow' || k === 'horse' || k === 'ostrich' || k === 'llama';
        const { canvas, ctx } = makeCanvas(isLarge ? 36 : 30, isLarge ? 36 : 30);
        const phase = f % 4;
        const hop = phase === 1 ? -1.5 : phase === 3 ? -0.8 : 0;
        const stride = phase === 1 ? 1.5 : phase === 3 ? -1.5 : 0;
        const ox = isLarge ? 4 : 1;
        const oy = isLarge ? 5 : 1;

        switch (k) {
          case 'chicken': {
            const c = chickenBody[v % chickenBody.length];
            px(ctx, ox + 8, oy + 14 + hop, 12, 9, PALETTE.outlineDark);
            px(ctx, ox + 9, oy + 15 + hop, 10, 7, c);
            px(ctx, ox + 15, oy + 10 + hop, 6, 6, PALETTE.outlineDark);
            px(ctx, ox + 15.5, oy + 11 + hop, 5, 5, c);
            px(ctx, ox + 21, oy + 13 + hop, 3, 2, '#f5a623');
            px(ctx, ox + 17, oy + 8.5 + hop, 3, 2, '#d93848');
            px(ctx, ox + 18, oy + 12.5 + hop, 1, 1.5, '#1c1c24');
            px(ctx, ox + 11 + stride, oy + 22, 2, 3, '#f5a623');
            px(ctx, ox + 15 - stride, oy + 22, 2, 3, '#f5a623');
            break;
          }
          case 'duck': {
            const bCol = v === 1 ? '#f5f2e6' : v === 2 ? '#614835' : '#7a5e42';
            const hCol = v === 1 ? '#ffffff' : '#2d7a4a';
            px(ctx, ox + 7, oy + 14 + hop, 13, 8, PALETTE.outlineDark);
            px(ctx, ox + 8, oy + 15 + hop, 11, 6, bCol);
            px(ctx, ox + 16, oy + 10 + hop, 5, 6, hCol);
            px(ctx, ox + 21, oy + 12 + hop, 3, 2, '#f5b82e');
            px(ctx, ox + 11 + stride, oy + 21, 2, 3, '#f5b82e');
            break;
          }
          case 'goose': {
            const gCol = gooseColors[v % gooseColors.length];
            px(ctx, ox + 7, oy + 14 + hop, 13, 8, PALETTE.outlineDark);
            px(ctx, ox + 8, oy + 15 + hop, 11, 6, gCol);
            px(ctx, ox + 17, oy + 8 + hop, 4, 9, v === 3 ? '#1e1c1a' : gCol);
            px(ctx, ox + 21, oy + 10 + hop, 3.5, 2, '#f59e24');
            px(ctx, ox + 11 + stride, oy + 22, 2, 3, '#f59e24');
            px(ctx, ox + 15 - stride, oy + 22, 2, 3, '#f59e24');
            break;
          }
          case 'cow': {
            const [base, spot] = cowBody[v % cowBody.length];
            px(ctx, ox + 4, oy + 11 + hop, 20, 12, PALETTE.outlineDark);
            px(ctx, ox + 5, oy + 12 + hop, 16, 10, base);
            px(ctx, ox + 8, oy + 14 + hop, 5, 4, spot);
            px(ctx, ox + 15, oy + 13 + hop, 4, 4, spot);
            px(ctx, ox + 19, oy + 10 + hop, 7, 7, base);
            px(ctx, ox + 22, oy + 14 + hop, 4, 3, '#f5a8b8');
            px(ctx, ox + 7 + stride, oy + 22, 3, 5, spot);
            px(ctx, ox + 17 - stride, oy + 22, 3, 5, spot);
            break;
          }
          case 'sheep': {
            const woolCol = v === 1 ? '#e8dec8' : v === 2 ? '#474340' : '#fffcf2';
            px(ctx, ox + 5, oy + 12 + hop, 16, 11, PALETTE.outlineDark);
            px(ctx, ox + 6, oy + 13 + hop, 14, 9, woolCol);
            px(ctx, ox + 18, oy + 13 + hop, 5, 5, '#3b3531');
            px(ctx, ox + 9 + stride, oy + 22, 2, 4, '#3b3531');
            px(ctx, ox + 16 - stride, oy + 22, 2, 4, '#3b3531');
            break;
          }
          case 'pig': {
            const pCol = pigBody[v % pigBody.length];
            px(ctx, ox + 5, oy + 13 + hop, 16, 10, PALETTE.outlineDark);
            px(ctx, ox + 6, oy + 14 + hop, 14, 8, pCol);
            px(ctx, ox + 18, oy + 13 + hop, 5, 6, pCol);
            px(ctx, ox + 21, oy + 15 + hop, 3, 3, '#e68c9b');
            px(ctx, ox + 8 + stride, oy + 22, 2, 3, '#7a454d');
            px(ctx, ox + 16 - stride, oy + 22, 2, 3, '#7a454d');
            break;
          }
          case 'llama': {
            const lCol = v === 1 ? '#f5efe4' : v === 2 ? '#6b4d38' : '#b88256';
            px(ctx, ox + 6, oy + 13 + hop, 16, 10, PALETTE.outlineDark);
            px(ctx, ox + 7, oy + 14 + hop, 14, 8, lCol);
            px(ctx, ox + 17, oy + 4 + hop, 5, 12, '#f5efe4');
            px(ctx, ox + 17, oy + 1 + hop, 2, 3, lCol);
            px(ctx, ox + 20, oy + 1 + hop, 2, 3, lCol);
            px(ctx, ox + 8 + stride, oy + 23, 2.5, 5, '#593e2b');
            px(ctx, ox + 17 - stride, oy + 23, 2.5, 5, '#593e2b');
            break;
          }
          case 'horse': {
            const hCol = v === 1 ? '#2e2926' : v === 2 ? '#ede6d8' : '#8f5228';
            const maneCol = v === 2 ? '#b8a993' : '#261810';
            px(ctx, ox + 5, oy + 12 + hop, 17, 10, PALETTE.outlineDark);
            px(ctx, ox + 6, oy + 13 + hop, 15, 8, hCol);
            px(ctx, ox + 18, oy + 5 + hop, 6, 9, hCol);
            px(ctx, ox + 16, oy + 5 + hop, 2.5, 8, maneCol);
            px(ctx, ox + 3, oy + 14 + hop, 3, 7, maneCol);
            px(ctx, ox + 7 + stride, oy + 22, 2.5, 6, '#362316');
            px(ctx, ox + 17 - stride, oy + 22, 2.5, 6, '#362316');
            break;
          }
          case 'ostrich': {
            px(ctx, ox + 6, oy + 12 + hop, 13, 9, PALETTE.outlineDark);
            px(ctx, ox + 7, oy + 13 + hop, 11, 7, '#a8967d');
            px(ctx, ox + 16, oy + 3 + hop, 3.5, 12, '#e3c7b4');
            px(ctx, ox + 19, oy + 4 + hop, 3, 2, '#f29e6d');
            px(ctx, ox + 10 + stride, oy + 21, 2, 8, '#d4aa90');
            px(ctx, ox + 14 - stride, oy + 21, 2, 8, '#d4aa90');
            break;
          }
          case 'dog': {
            const dCol = v === 1 ? '#d9b57e' : v === 2 ? '#3d3835' : '#855331';
            px(ctx, ox + 7, oy + 14 + hop, 12, 8, PALETTE.outlineDark);
            px(ctx, ox + 8, oy + 15 + hop, 10, 6, dCol);
            px(ctx, ox + 15, oy + 11 + hop, 6, 5, '#ffffff');
            px(ctx, ox + 14, oy + 11 + hop, 3, 4, dCol);
            px(ctx, ox + 9 + stride, oy + 22, 2, 3, '#f5f0e1');
            px(ctx, ox + 15 - stride, oy + 22, 2, 3, '#f5f0e1');
            break;
          }
          case 'deer':
            px(ctx, ox + 7, oy + 13 + hop, 12, 7, '#a66b38');
            px(ctx, ox + 16, oy + 8 + hop, 4, 7, '#b87a44');
            px(ctx, ox + 16, oy + 4 + hop, 2, 4, '#e3c79e');
            px(ctx, ox + 8 + stride, oy + 20, 2, 5, '#7a4b25');
            px(ctx, ox + 16 - stride, oy + 20, 2, 5, '#7a4b25');
            break;
          case 'rabbit':
            px(ctx, ox + 8, oy + 16 + hop, 10, 6, v === 1 ? '#c7b8a3' : '#e8e0d5');
            px(ctx, ox + 10, oy + 10 + hop, 2, 6, '#e8e0d5');
            px(ctx, ox + 14, oy + 10 + hop, 2, 6, '#e8e0d5');
            break;
          case 'fox':
            px(ctx, ox + 6, oy + 14 + hop, 11, 7, '#db6a2e');
            px(ctx, ox + 15, oy + 11 + hop, 5, 5, '#db6a2e');
            px(ctx, ox + 3, oy + 15 + hop, 4, 4, '#fff2e6');
            px(ctx, ox + 8 + stride, oy + 21, 2, 3, '#4f2916');
            px(ctx, ox + 15 - stride, oy + 21, 2, 3, '#4f2916');
            break;
          case 'frog':
            px(ctx, ox + 9, oy + 17 + hop * 2, 10, 6, '#56b848');
            px(ctx, ox + 11, oy + 15 + hop * 2, 2, 2, '#fff5a8');
            px(ctx, ox + 16, oy + 15 + hop * 2, 2, 2, '#fff5a8');
            break;
          case 'butterfly':
            px(ctx, ox + 13, oy + 11 + hop, 2, 6, '#2c2233');
            px(ctx, ox + (phase % 2 === 0 ? 7 : 10), oy + 9 + hop, 6, 6, v === 1 ? '#78d4ff' : '#ff8ac4');
            px(ctx, ox + (phase % 2 === 0 ? 15 : 13), oy + 9 + hop, 6, 6, '#ffd454');
            break;
          case 'songbird':
            px(ctx, ox + 9, oy + 13 + hop, 8, 6, '#5ca8e6');
            px(ctx, ox + 17, oy + 13 + hop, 3, 2, '#f5b82e');
            px(ctx, ox + 10, oy + 14 + hop, 5, 3, '#fff08a');
            break;
          case 'snail':
            px(ctx, ox + 7, oy + 18, 14, 4, '#d9ba8c');
            px(ctx, ox + 9, oy + 12, 8, 7, '#9e6238');
            px(ctx, ox + 11, oy + 14, 4, 3, '#cfa376');
            break;
          case 'slime':
            px(ctx, ox + 7, oy + 15 + hop, 14, 9, '#3dba52');
            px(ctx, ox + 9, oy + 13 + hop, 10, 8, '#66e073');
            px(ctx, ox + 10, oy + 17 + hop, 2, 2, '#1b2b1d');
            px(ctx, ox + 16, oy + 17 + hop, 2, 2, '#1b2b1d');
            break;
          case 'koi_fish':
            px(ctx, ox + 7, oy + 13 + hop * 0.5, 13, 6, '#f56a28');
            px(ctx, ox + 11, oy + 14 + hop * 0.5, 5, 4, '#ffffff');
            px(ctx, ox + (phase % 2 === 0 ? 4 : 5), oy + 13.5, 4, 5, '#ff8c42');
            px(ctx, ox + 17, oy + 15, 1.5, 1.5, '#1b1b24');
            break;
          case 'stone_golem':
            px(ctx, 6, 14 + hop, 24, 15, PALETTE.statueOutline);
            px(ctx, 7, 15 + hop, 22, 13, PALETTE.ashlarLight);
            px(ctx, 9, 17 + hop, 5, 3, '#ffe478');
            px(ctx, 21, 17 + hop, 5, 3, '#ffe478');
            px(ctx, 4, 7 + hop, 28, 5, PALETTE.trunkDark);
            px(ctx, 6, 8 + hop, 24, 3, PALETTE.trunkMid);
            px(ctx, 12, 7 + hop, 6, 3, PALETTE.oakLeaves2);
            px(ctx, 11 + stride, 29, 4, 5, PALETTE.ashlarDark);
            px(ctx, 21 - stride, 29, 4, 5, PALETTE.ashlarDark);
            break;
          case 'turtle':
            px(ctx, ox + 6, oy + 14 + hop * 0.5, 14, 8, '#366b3a');
            px(ctx, ox + 8, oy + 12 + hop * 0.5, 10, 6, '#5ca156');
            px(ctx, ox + 19, oy + 16, 4, 4, '#70b868');
            px(ctx, ox + 8 + stride * 0.5, oy + 22, 3, 2, '#5ca156');
            px(ctx, ox + 16 - stride * 0.5, oy + 22, 3, 2, '#5ca156');
            break;
          case 'crab':
            px(ctx, ox + 8, oy + 16 + hop, 12, 6, '#e04838');
            px(ctx, ox + 6, oy + 13 + hop, 4, 4, '#ff6e54');
            px(ctx, ox + 18, oy + 13 + hop, 4, 4, '#ff6e54');
            px(ctx, ox + 8 + stride, oy + 22, 2, 3, '#c43225');
            px(ctx, ox + 18 - stride, oy + 22, 2, 3, '#c43225');
            break;
          case 'owl':
            px(ctx, ox + 9, oy + 10 + hop, 10, 12, '#7d563c');
            px(ctx, ox + 11, oy + 14 + hop, 6, 7, '#e8d7be');
            px(ctx, ox + 10, oy + 11 + hop, 3, 3, '#ffe478');
            px(ctx, ox + 15, oy + 11 + hop, 3, 3, '#ffe478');
            break;
          case 'firefly':
            px(ctx, ox + 12, oy + 14 + hop, 4, 3, '#383024');
            px(ctx, ox + 14, oy + 15 + hop, 4, 4, '#fff078');
            px(ctx, ox + 11, oy + (phase % 2 === 0 ? 11 : 12) + hop, 4, 3, 'rgba(220,248,255,0.8)');
            break;
          case 'mountain_goat':
            px(ctx, ox + 6, oy + 13 + hop, 14, 8, '#ebe6dc');
            px(ctx, ox + 18, oy + 9 + hop, 5, 6, '#f7f4ed');
            px(ctx, ox + 16, oy + 6 + hop, 5, 3, '#73685c');
            px(ctx, ox + 8 + stride, oy + 21, 2, 4, '#595046');
            px(ctx, ox + 16 - stride, oy + 21, 2, 4, '#595046');
            break;
          case 'arctic_fox':
            px(ctx, ox + 6, oy + 14 + hop, 12, 7, '#f2f7fa');
            px(ctx, ox + 16, oy + 11 + hop, 5, 5, '#ffffff');
            px(ctx, ox + 2, oy + 15 + hop, 5, 4, '#d9eaf2');
            px(ctx, ox + 8 + stride, oy + 21, 2, 3, '#a6bec9');
            px(ctx, ox + 15 - stride, oy + 21, 2, 3, '#a6bec9');
            break;
          case 'parrot':
            px(ctx, ox + 10, oy + 10 + hop, 8, 10, '#eb3b3b');
            px(ctx, ox + 11, oy + 14 + hop, 5, 6, '#3b82d6');
            px(ctx, ox + 18, oy + 12 + hop, 3, 3, '#f5c842');
            break;
          case 'monkey':
            px(ctx, ox + 8, oy + 13 + hop, 11, 8, '#7a4b29');
            px(ctx, ox + 16, oy + 9 + hop, 6, 6, '#9c6238');
            px(ctx, ox + 17, oy + 11 + hop, 4, 3, '#e8b990');
            px(ctx, ox + 5, oy + 11 + hop, 4, 2, '#7a4b29');
            break;
          case 'camel':
            px(ctx, 7, 14 + hop, 18, 9, '#d4a668');
            px(ctx, 12, 10 + hop, 6, 5, '#c29252');
            px(ctx, 23, 8 + hop, 5, 9, '#d4a668');
            px(ctx, 9 + stride, 23, 2.5, 6, '#a87c42');
            px(ctx, 20 - stride, 23, 2.5, 6, '#a87c42');
            break;
          case 'sand_lizard':
            px(ctx, ox + 5, oy + 17 + hop * 0.5, 15, 4, '#c7984c');
            px(ctx, ox + 18, oy + 16, 4, 4, '#dbac60');
            px(ctx, ox + 2, oy + 18, 4, 2, '#a37838');
            break;
          case 'wild_boar':
            px(ctx, ox + 6, oy + 13 + hop, 15, 9, '#593b2a');
            px(ctx, ox + 19, oy + 15 + hop, 5, 5, '#452b1d');
            px(ctx, ox + 22, oy + 17 + hop, 3, 2, '#f5eedc');
            px(ctx, ox + 8 + stride, oy + 22, 2, 3, '#2e1d13');
            px(ctx, ox + 16 - stride, oy + 22, 2, 3, '#2e1d13');
            break;
          case 'wolf':
            px(ctx, ox + 6, oy + 13 + hop, 13, 8, '#7c8794');
            px(ctx, ox + 17, oy + 10 + hop, 6, 6, '#95a0ad');
            px(ctx, ox + 3, oy + 14 + hop, 4, 4, '#56606b');
            px(ctx, ox + 8 + stride, oy + 21, 2, 4, '#474f59');
            px(ctx, ox + 16 - stride, oy + 21, 2, 4, '#474f59');
            break;
          case 'honeybee':
            px(ctx, ox + 10, oy + 14 + hop, 8, 5, '#f5c82e');
            px(ctx, ox + 12, oy + 14 + hop, 2, 5, '#261d14');
            px(ctx, ox + 15, oy + 14 + hop, 2, 5, '#261d14');
            px(ctx, ox + 12, oy + (phase % 2 === 0 ? 10 : 12) + hop, 5, 3, '#e8f7ff');
            break;
        }
        out.set(`${k}_${v}_${f}`, canvas);
      }
    }
  }
  return out;
}
