import { ITEM_DEFINITIONS } from '../config/items';
import { ItemDefinition, ItemId } from '../core/Types';
import { PALETTE } from './PixelArtPalette';
import { SpriteCanvas, makeCanvas, px } from './SpritePrimitives';

const BOOK_COVER_PALETTE = [
  '#c94848', '#3c7a9c', '#4ea854', '#d9a438', '#8d52b3', '#d96a38', '#2a857e', '#b8427a',
];

const RELIC_PALETTE: Record<string, [string, string]> = {
  relic_golden_crown: ['#f5c842', '#ff4757'],
  relic_ruby_medallion: ['#e8b638', '#eb3b48'],
  relic_astrolabe: ['#d9a438', '#78d4ff'],
  relic_frostheart_gem: ['#66d4ff', '#d4fbff'],
  relic_sunstone_idol: ['#e89028', '#fff078'],
  relic_dragon_scale: ['#c93b28', '#ff9626'],
  relic_pocketwatch: ['#f5c842', '#fff7d6'],
  relic_pirate_compass: ['#8c5a34', '#ff5252'],
  relic_sapphire_chalice: ['#3875e8', '#a3e4ff'],
  relic_obsidian_seal: ['#261d2b', '#ff6e2b'],
};

function drawTierColor(id: ItemId): [string, string] {
  if (id.startsWith('wood_') || id === 'wooden_raft') return ['#9c653a', '#c99359'];
  if (id.startsWith('stone_') || id === 'hoe') return [PALETTE.rockMid, PALETTE.rockLight];
  if (id.startsWith('copper_')) return [PALETTE.copperOre, PALETTE.copperBright];
  if (id.startsWith('iron_')) return ['#9eb0bf', '#e2ecf5'];
  if (id.startsWith('gold_')) return ['#e3aa24', '#fff08a'];
  if (id.startsWith('diamond_')) return ['#45c9e8', '#c9fbff'];
  return ['#b0bec9', '#ffffff'];
}

export function buildAllItemIcons(): {
  cache: Map<ItemId, SpriteCanvas>;
  dataUrls: Map<ItemId, string>;
} {
  const cache = new Map<ItemId, SpriteCanvas>();
  const dataUrls = new Map<ItemId, string>();
  const allDefs = Object.values(ITEM_DEFINITIONS) as ItemDefinition[];

  allDefs.forEach((def, index) => {
    const icon = buildSingleItemIcon(def, index);
    cache.set(def.id, icon);
    dataUrls.set(def.id, icon.toDataURL());
  });

  return { cache, dataUrls };
}

function buildSingleItemIcon(def: ItemDefinition, index: number): SpriteCanvas {
  const id = def.id;
  // Crisp 32x32 logical pixel icons for sharp inventory & chest inspection!
  const { canvas, ctx } = makeCanvas(32, 32);

  // 1. Books (32 unique gilded volumes)
  if (def.category === 'book') {
    const cover = BOOK_COVER_PALETTE[index % BOOK_COVER_PALETTE.length];
    px(ctx, 6, 4, 20, 24, '#1c1816');
    px(ctx, 7, 5, 18, 22, cover);
    px(ctx, 7, 5, 3, 22, '#241a18');
    px(ctx, 22, 6, 3, 20, '#f5eedc');
    px(ctx, 12, 9, 8, 5, '#f5c842');
    px(ctx, 14, 17, 5, 3, '#fff5cc');
    return canvas;
  }

  // 2. Relics (10 limited artifacts)
  if (def.category === 'relic') {
    const [c1, c2] = RELIC_PALETTE[id] ?? ['#f5c842', '#66f0ff'];
    px(ctx, 6, 6, 20, 20, '#1c1816');
    px(ctx, 7, 7, 18, 18, c1);
    px(ctx, 11, 11, 10, 10, c2);
    px(ctx, 14, 13, 4, 4, '#ffffff');
    return canvas;
  }

  // 3. 5-Tier Weapons & Tools + Special Weapons
  if (def.category === 'weapon' || def.category === 'tool') {
    const [m1, m2] = drawTierColor(id);
    if (id === 'flaming_sword') {
      px(ctx, 8, 22, 4, 4, '#59321c');
      px(ctx, 10, 18, 7, 3, '#f5c842');
      for (let i = 0; i < 12; i++) {
        px(ctx, 13 + i, 17 - i, 4, 4, i % 2 === 0 ? PALETTE.flameOuter : PALETTE.flameCore);
      }
      return canvas;
    }
    if (id === 'frozen_scythe') {
      px(ctx, 9, 8, 3, 18, '#5a3a24');
      px(ctx, 10, 5, 14, 4, '#66e0ff');
      px(ctx, 18, 9, 6, 5, '#d4fbff');
      return canvas;
    }
    if (id === 'midas_sword') {
      px(ctx, 8, 22, 4, 4, '#59321c');
      px(ctx, 10, 18, 8, 3, '#f5c842');
      for (let i = 0; i < 12; i++) px(ctx, 13 + i, 17 - i, 3.5, 3.5, '#ffd43b');
      px(ctx, 20, 7, 3, 3, '#fff8c4');
      return canvas;
    }
    if (id === 'emerald_blade') {
      px(ctx, 8, 22, 4, 4, '#59321c');
      px(ctx, 10, 18, 7, 3, '#39ab66');
      for (let i = 0; i < 12; i++) px(ctx, 13 + i, 17 - i, 3.5, 3.5, '#52e082');
      return canvas;
    }
    if (id === 'raider_axe') {
      px(ctx, 14, 7, 3.5, 20, '#694224');
      px(ctx, 7, 7, 18, 7, '#a9b5c2');
      px(ctx, 6, 9, 3, 7, '#e2ecf5');
      px(ctx, 23, 9, 3, 7, '#e2ecf5');
      return canvas;
    }
    if (id === 'hunter_knife') {
      px(ctx, 9, 20, 4, 5, '#473022');
      px(ctx, 13, 16, 4, 4, '#d9b54c');
      for (let i = 0; i < 8; i++) px(ctx, 15 + i, 15 - i, 3, 3, '#dfe8f0');
      return canvas;
    }
    if (id === 'hunting_bow') {
      px(ctx, 18, 6, 3, 20, '#8c5d36');
      px(ctx, 14, 7, 4, 3, '#b8834a');
      px(ctx, 14, 22, 4, 3, '#b8834a');
      px(ctx, 12, 8, 1.5, 16, '#f2ede2');
      return canvas;
    }
    if (id === 'arrow') {
      for (let i = 0; i < 14; i++) px(ctx, 8 + i, 21 - i, 2, 2, '#9c653a');
      px(ctx, 20, 6, 5, 5, '#b8c4cf');
      px(ctx, 7, 20, 4, 4, '#e04848');
      return canvas;
    }

    if (def.toolKind === 'sword') {
      px(ctx, 7, 21, 5, 5, '#5e3820');
      px(ctx, 10, 17, 7, 3, '#d9b54c');
      for (let i = 0; i < 12; i++) {
        px(ctx, 13 + i, 16 - i, 3.5, 3.5, m1);
        px(ctx, 13.5 + i, 15.5 - i, 2, 2, m2);
      }
      return canvas;
    }
    if (def.toolKind === 'axe') {
      px(ctx, 13, 8, 3.5, 19, PALETTE.trunkLight);
      px(ctx, 16, 6, 10, 9, m1);
      px(ctx, 19, 7, 7, 6, m2);
      return canvas;
    }
    if (def.toolKind === 'pickaxe') {
      px(ctx, 14, 9, 3.5, 18, PALETTE.trunkLight);
      px(ctx, 6, 6, 20, 4, m1);
      px(ctx, 5, 9, 4, 4, m2);
      px(ctx, 23, 9, 4, 4, m2);
      return canvas;
    }
    if (def.toolKind === 'hoe') {
      px(ctx, 14, 8, 3.5, 19, PALETTE.trunkLight);
      px(ctx, 14, 6, 11, 4, m1);
      px(ctx, 22, 9, 3, 3, m2);
      return canvas;
    }
    if (def.toolKind === 'shovel') {
      px(ctx, 14, 11, 3.5, 16, PALETTE.trunkLight);
      px(ctx, 11, 4, 10, 8, m1);
      px(ctx, 13, 5, 6, 5, m2);
      return canvas;
    }
    if (id === 'fishing_rod') {
      px(ctx, 7, 22, 16, 3.5, PALETTE.trunkLight);
      px(ctx, 21, 7, 2.5, 16, '#b0b8bf');
      return canvas;
    }
    if (id === 'watering_can') {
      px(ctx, 9, 13, 14, 12, '#4ea0c9');
      px(ctx, 23, 12, 4, 4, '#89cceb');
      return canvas;
    }
    if (id === 'shears') {
      px(ctx, 9, 9, 5, 14, '#b8c4cf');
      px(ctx, 18, 9, 5, 14, '#b8c4cf');
      return canvas;
    }
    if (id === 'torch' || id === 'explorer_lantern') {
      px(ctx, 14, 13, 4, 14, PALETTE.trunkDark);
      px(ctx, 11, 5, 10, 9, PALETTE.flameOuter);
      px(ctx, 13, 7, 6, 5, PALETTE.flameCore);
      return canvas;
    }
  }

  // 4. Seeds
  if (id.endsWith('_seed')) {
    const seedCol =
      id === 'tomato_seed' ? '#e04838' :
      id === 'corn_seed' ? '#f5c842' :
      id === 'potato_seed' ? '#c79a5a' :
      id === 'strawberry_seed' ? '#ff5c8a' :
      id === 'chili_seed' ? '#eb3b28' :
      id === 'carrot_seed' ? '#eb7c3b' :
      id === 'wheat_seed' ? '#edd05c' : '#85d665';
    px(ctx, 8, 17, 16, 8, '#6b472b');
    px(ctx, 10, 9, 4, 8, PALETTE.oakLeaves2);
    px(ctx, 17, 11, 4, 6, seedCol);
    return canvas;
  }

  // 5. Clothing & Survival Gear
  if (def.category === 'clothing') {
    const eq = def.equipSlot;
    const cMap: Record<string, [string, string]> = {
      sun_veil: ['#f2e8cc', '#e3d5ad'],
      fur_cloak: ['#755644', '#f2ede2'],
      waxed_rain_cloak: ['#e3ac34', '#8f5d14'],
      fire_guard_vest: ['#3b2f40', '#ff6e2b'],
      treaded_boots: ['#6e3d1e', '#c9d5e0'],
      obsidian_charm: ['#261d2b', '#ff7b2e'],
      straw_hat: ['#e6c260', '#c94c4c'],
      explorer_cap: [PALETTE.cloakMid, PALETTE.cloakDark],
      wool_beanie: ['#d94c5c', '#ffffff'],
      flower_crown: ['#68b85c', '#ff85b3'],
      miner_helmet: ['#e8b638', '#fff7a8'],
      jungle_bandana: ['#d9483b', '#f5eedc'],
      traveler_tunic: [PALETTE.cloakMid, '#e8c456'],
      summer_dress: ['#f2859a', '#ffffff'],
      wool_parka: ['#6f9eb5', '#ffffff'],
      rain_slicker: ['#f0c435', '#3b4248'],
      jungle_vest: ['#527d41', '#c7a065'],
      desert_robe: ['#ebe0c0', '#d4a348'],
      forest_overalls: ['#4c75a6', '#7d5233'],
      royal_cloak: ['#8a3eb0', '#f5c842'],
      leather_boots: ['#784221', '#542d15'],
      snowshoes: ['#d9b57e', '#9e7a48'],
      swim_flippers: ['#2ea8c9', '#7be3f7'],
      cargo_pants: ['#525f45', '#3b4532'],
      pleated_skirt: ['#d65a78', '#f59ab0'],
      small_satchel: ['#8c532b', '#d9c48c'],
      ranger_pack: ['#6b4728', '#e8c456'],
      expedition_pack: ['#4f7a3e', '#d9c48c'],
      crystal_pack: ['#47a8c9', '#d4fbff'],
      warm_scarf: ['#d94848', '#b83232'],
      lucky_charm: ['#f5c842', '#66f0ff'],
    };
    const [c1, c2] = cMap[id] ?? ['#4ea0c9', '#ffffff'];
    if (eq === 'head') {
      px(ctx, 6, 17, 20, 5, c1);
      px(ctx, 10, 9, 12, 8, c1);
      px(ctx, 10, 15, 12, 2, c2);
    } else if (eq === 'legs') {
      px(ctx, 8, 9, 7, 16, c1);
      px(ctx, 17, 9, 7, 16, c1);
      px(ctx, 8, 22, 7, 3, c2);
      px(ctx, 17, 22, 7, 3, c2);
    } else if (eq === 'back') {
      px(ctx, 8, 8, 16, 18, c1);
      px(ctx, 10, 14, 12, 6, c2);
    } else if (eq === 'accessory') {
      px(ctx, 10, 9, 12, 12, c1);
      px(ctx, 13, 12, 6, 6, c2);
    } else {
      px(ctx, 7, 8, 18, 17, c1);
      px(ctx, 4, 8, 4, 8, c1);
      px(ctx, 24, 8, 4, 8, c1);
      px(ctx, 13, 8, 6, 15, c2);
    }
    return canvas;
  }

  // 6. Common foods, dyes, resources & kits
  const drawOrb = (c1: string, c2: string) => {
    px(ctx, 7, 8, 18, 16, '#1c1816');
    px(ctx, 8, 9, 16, 14, c1);
    px(ctx, 11, 11, 7, 6, c2);
  };
  const drawBowl = (soup: string) => {
    px(ctx, 6, 16, 20, 9, '#7a4d2b');
    px(ctx, 8, 12, 16, 5, soup);
    px(ctx, 13, 6, 3, 4, '#fff5cc');
  };

  switch (id) {
    case 'wood_log': px(ctx, 5, 11, 22, 10, PALETTE.trunkDark); px(ctx, 6, 12, 20, 8, PALETTE.trunkLight); px(ctx, 23, 12, 4, 8, '#d9b17c'); break;
    case 'stick': px(ctx, 7, 18, 18, 4, PALETTE.trunkDark); px(ctx, 8, 14, 16, 4, PALETTE.trunkLight); break;
    case 'stone': drawOrb(PALETTE.rockDark, PALETTE.rockLight); break;
    case 'stone_brick': px(ctx, 5, 10, 22, 12, PALETTE.ashlarDark); px(ctx, 6, 11, 20, 10, PALETTE.ashlarMid); px(ctx, 7, 12, 18, 2, PALETTE.ashlarLight); break;
    case 'fiber': px(ctx, 8, 18, 16, 5, PALETTE.oakLeaves2); px(ctx, 11, 8, 4, 15, PALETTE.oakLeaves3); break;
    case 'coal': drawOrb('#24272e', '#4d5461'); break;
    case 'flint': px(ctx, 10, 8, 12, 16, '#383e47'); px(ctx, 12, 10, 7, 10, '#6c7787'); break;
    case 'bone': px(ctx, 7, 13, 18, 6, '#f2ede2'); px(ctx, 5, 10, 5, 5, '#ffffff'); px(ctx, 22, 17, 5, 5, '#ffffff'); break;
    case 'wolf_pelt': px(ctx, 6, 7, 20, 18, '#7c8794'); px(ctx, 9, 10, 14, 12, '#a9b5c2'); break;
    case 'boar_tusk': px(ctx, 9, 16, 14, 6, '#f5eedc'); px(ctx, 17, 9, 6, 8, '#ffffff'); break;
    case 'beeswax': px(ctx, 8, 10, 16, 12, '#f5c82e'); px(ctx, 10, 12, 10, 5, '#ffe885'); break;
    case 'obsidian_shard': px(ctx, 10, 5, 12, 22, '#241b2e'); px(ctx, 13, 8, 5, 12, '#69478a'); break;
    case 'diamond_gem': px(ctx, 9, 8, 14, 16, '#36b8e0'); px(ctx, 12, 10, 8, 9, '#c9fbff'); break;
    case 'copper_ore': drawOrb(PALETTE.rockMid, PALETTE.copperBright); break;
    case 'iron_ore': drawOrb(PALETTE.rockMid, '#e8f1f8'); break;
    case 'gold_ore': drawOrb(PALETTE.rockMid, PALETTE.goldBright); break;
    case 'copper_ingot': px(ctx, 6, 12, 20, 10, '#b05d2c'); px(ctx, 8, 9, 16, 8, PALETTE.copperBright); break;
    case 'iron_ingot': px(ctx, 6, 12, 20, 10, '#758491'); px(ctx, 8, 9, 16, 8, '#d9e3eb'); break;
    case 'gold_ingot': px(ctx, 6, 12, 20, 10, '#cfa023'); px(ctx, 8, 9, 16, 8, PALETTE.goldBright); break;
    case 'clay': drawOrb(PALETTE.clayTone, '#cf9174'); break;
    case 'brick': px(ctx, 6, 12, 20, 10, '#b54d38'); px(ctx, 8, 13, 16, 3, '#d46850'); break;
    case 'rope': px(ctx, 8, 10, 16, 12, '#cfb070'); px(ctx, 12, 13, 8, 6, '#8c6e3b'); break;
    case 'cloth': px(ctx, 7, 9, 18, 14, '#f2ede2'); px(ctx, 10, 12, 12, 8, '#d9d0be'); break;
    case 'slime_gel': drawOrb('#5ad669', '#b8ffc0'); break;
    case 'feather': px(ctx, 8, 8, 14, 12, '#f7f7f7'); px(ctx, 15, 19, 3, 6, '#c4b8a1'); break;
    case 'ice_shard': px(ctx, 13, 4, 6, 24, PALETTE.iceCrystalMid); px(ctx, 14, 6, 3, 14, PALETTE.iceCrystalLight); break;
    case 'wool': drawOrb('#e3ded6', '#ffffff'); break;
    case 'leather': px(ctx, 7, 8, 18, 16, '#8c532b'); px(ctx, 9, 10, 14, 12, '#b37140'); break;
    case 'dye_red': drawOrb('#e03e4d', '#ff8c96'); break;
    case 'dye_blue': drawOrb('#3b82d6', '#8cc2ff'); break;
    case 'dye_gold': drawOrb('#f0bd35', '#ffe885'); break;
    case 'dye_emerald': drawOrb('#39ab66', '#88f0b0'); break;
    case 'dye_violet': drawOrb('#9b52c9', '#d299f5'); break;
    case 'dye_rose': drawOrb('#f078a8', '#ffb8d4'); break;
    case 'cherry': px(ctx, 13, 6, 3, 8, PALETTE.oakLeaves2); px(ctx, 7, 15, 8, 8, '#c91e3a'); px(ctx, 17, 17, 8, 8, '#e62e4d'); break;
    case 'strawberry': px(ctx, 12, 6, 8, 4, PALETTE.oakLeaves2); px(ctx, 9, 10, 14, 15, '#ff335c'); px(ctx, 13, 14, 2, 2, '#ffe08a'); break;
    case 'tomato': px(ctx, 13, 6, 6, 4, PALETTE.oakLeaves2); drawOrb('#e0322b', '#ff7066'); break;
    case 'potato': drawOrb('#b58547', '#d9aa6a'); break;
    case 'onion': drawOrb('#d9a36a', '#fff0c4'); break;
    case 'corn': px(ctx, 11, 6, 10, 18, '#f5d442'); px(ctx, 10, 18, 12, 7, PALETTE.oakLeaves2); break;
    case 'cabbage': drawOrb('#4fa646', '#98eb7a'); break;
    case 'bell_pepper': drawOrb('#e8a324', '#ffd86b'); break;
    case 'radish': px(ctx, 13, 5, 6, 6, PALETTE.oakLeaves2); drawOrb('#d9386b', '#ffffff'); break;
    case 'chili_pepper': px(ctx, 11, 8, 10, 16, '#eb2f2f'); px(ctx, 14, 5, 4, 4, PALETTE.oakLeaves2); break;
    case 'watermelon': px(ctx, 6, 14, 20, 10, '#2e7d32'); px(ctx, 8, 11, 16, 10, '#ff4d6d'); break;
    case 'pineapple': px(ctx, 10, 5, 12, 7, PALETTE.oakLeaves2); px(ctx, 9, 11, 14, 14, '#f5b82e'); break;
    case 'peach': drawOrb('#f58c56', '#ffba82'); break;
    case 'pear': drawOrb('#94c94b', '#c9f27a'); break;
    case 'plum': drawOrb('#6f388c', '#b375d4'); break;
    case 'grapes': px(ctx, 9, 9, 14, 14, '#7d38a6'); px(ctx, 11, 11, 4, 4, '#c280eb'); break;
    case 'raw_venison':
    case 'raw_pork':
    case 'raw_poultry':
    case 'raw_meat': px(ctx, 7, 10, 18, 12, '#cf3c48'); px(ctx, 19, 14, 4, 4, '#fff2eb'); break;
    case 'roast_venison':
    case 'crispy_bacon':
    case 'roast_duck':
    case 'cooked_meat': px(ctx, 7, 10, 18, 12, '#7a3e22'); px(ctx, 19, 14, 4, 4, '#f0dec9'); break;
    case 'cherry_pie':
    case 'pumpkin_pie': px(ctx, 6, 14, 20, 10, id === 'cherry_pie' ? '#c92e4b' : '#e87828'); px(ctx, 12, 11, 8, 4, '#f5dec0'); break;
    case 'tomato_soup':
    case 'carrot_soup':
    case 'hearty_stew':
    case 'spiced_chili':
    case 'herb_tea':
    case 'cooked_berry':
    case 'fruit_salad': drawBowl(id === 'spiced_chili' || id === 'tomato_soup' ? '#e03e2b' : '#f59836'); break;
    case 'glacier_sorbet': drawBowl('#7be0f7'); break;
    case 'watermelon_juice': drawOrb('#ff5277', '#ffb8c8'); break;
    case 'honey_ham':
    case 'feast_platter':
    case 'hunter_skewer':
    case 'veg_stirfry':
    case 'omelette':
    case 'grilled_corn':
    case 'baked_potato': drawBowl('#f2be42'); break;
    case 'bench_kit': px(ctx, 6, 13, 20, 8, PALETTE.woodBridge); px(ctx, 8, 21, 3, 6, PALETTE.trunkDark); px(ctx, 21, 21, 3, 6, PALETTE.trunkDark); break;
    case 'chair_kit': px(ctx, 11, 9, 10, 10, PALETTE.woodBridge); px(ctx, 10, 19, 12, 4, PALETTE.woodBridgeLight); px(ctx, 11, 23, 3, 5, PALETTE.trunkDark); px(ctx, 18, 23, 3, 5, PALETTE.trunkDark); break;
    case 'bookshelf_kit': px(ctx, 7, 6, 18, 20, PALETTE.woodBridgeDark); px(ctx, 9, 9, 14, 4, '#c94848'); px(ctx, 9, 16, 14, 4, '#3c7a9c'); break;
    default: {
      // Crisp themed badge for any utility/structure kit
      const col = def.category === 'food' ? '#f08a38' : def.category === 'structure' ? PALETTE.woodBridge : PALETTE.rockMid;
      const hi = def.category === 'food' ? '#ffe082' : def.category === 'structure' ? PALETTE.woodBridgeLight : PALETTE.rockLight;
      drawOrb(col, hi);
      break;
    }
  }

  return canvas;
}
