import { ELEVATION_PX } from '../config/constants';
import {
  CharacterAppearance,
  EquipmentState,
  FacingDirection,
  PlayerAnimState,
  ToolKind,
  VillagerProfession,
  VillagerScheduleState,
} from '../core/Types';
import { PALETTE } from './PixelArtPalette';
import { px } from './SpritePrimitives';

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skinTone: '#f0c29e',
  eyeColor: '#232833',
  eyeStyle: 'bright',
  hairStyle: 0,
  hairColor: '#4a3122',
  facialStyle: 'blush',
  mustacheStyle: 0,
  beardStyle: 0,
  glassesStyle: 0,
  hatStyle: 0,
  hatColor: '#c94c4c',
  shirtStyle: 0,
  shoeStyle: 0,
  shoeColor: '#422c1d',
  pantsColor: '#3d4c5c',
  outfitColor: '#3d7a5d',
  accentColor: '#e8c456',
  presetName: 'Frontier Explorer',
};

export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  zoom: number,
  facing: FacingDirection,
  animState: PlayerAnimState,
  animTime: number,
  equippedTool: ToolKind,
  shadowOffset = { x: 0, y: 2 },
  appearance: CharacterAppearance = DEFAULT_APPEARANCE,
  equipment?: EquipmentState,
  inWater = false,
  ridingRaft = false,
  jumpHeightAboveGround = 0,
  landSquashTimer = 0
): void {
  ctx.save();
  ctx.translate(Math.round(screenX), Math.round(screenY));
  ctx.scale(zoom, zoom);

  if (animState === 'death' || animState === 'sleep') {
    ctx.rotate(-Math.PI / 2);
    if (animState === 'death') ctx.globalAlpha = 0.72;
  }

  const flipX = facing === 'W' || facing === 'NW' || facing === 'SW';
  if (flipX) ctx.scale(-1, 1);

  const facingBack = facing === 'N' || facing === 'NE' || facing === 'NW';
  const isSide = facing === 'E' || facing === 'W';

  if (landSquashTimer > 0) {
    const sq = landSquashTimer / 0.11;
    ctx.scale(1 + sq * 0.18, 1 - sq * 0.14);
  } else if (animState === 'jump') {
    ctx.scale(0.93, 1.08);
  } else if (animState === 'crouch') {
    ctx.scale(1.06, 0.84);
  }

  const speedRate = animState === 'sprint' ? 16 : animState === 'run' ? 13 : 10;
  const bob =
    animState === 'jump'
      ? -2.5
      : animState === 'walk' || animState === 'run' || animState === 'sprint'
        ? Math.abs(Math.sin(animTime * speedRate)) * (animState === 'sprint' ? -3 : -2)
        : animState === 'swim'
          ? Math.sin(animTime * 6) * 1.3
          : animState === 'climb'
            ? Math.sin(animTime * 9) * 1.8
            : animState === 'sit' || animState === 'crouch'
              ? 3.2
              : Math.sin(animTime * 2.5) * 0.45;

  const isToolSwing =
    animState === 'chop' ||
    animState === 'mine' ||
    animState === 'gather' ||
    animState === 'fish' ||
    animState === 'attack';
  const swing = isToolSwing
    ? Math.sin(animTime * 24) * (animState === 'attack' ? 1.1 : 0.85)
    : animState === 'jump'
      ? -0.65
      : animState === 'climb'
        ? Math.sin(animTime * 9) * 0.45
        : 0;

  // Ground shadow / Raft / Swim ripple
  if (ridingRaft) {
    px(ctx, -12, -3, 24, 6, PALETTE.woodBridgeDark);
    px(ctx, -11, -4, 22, 4, PALETTE.woodBridgeLight);
    px(ctx, -8, -3, 16, 1.5, PALETTE.woodBridge);
    ctx.strokeStyle = 'rgba(220, 248, 255, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (!inWater) {
    const airScale = Math.max(0.45, 1 - jumpHeightAboveGround * 0.4);
    const shadowYOffset = shadowOffset.y + jumpHeightAboveGround * ELEVATION_PX;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * airScale})`;
    ctx.beginPath();
    ctx.ellipse(
      flipX ? -shadowOffset.x : shadowOffset.x,
      shadowYOffset,
      7.5 * airScale,
      3.5 * airScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else {
    const ripple = 9.5 + Math.sin(animTime * 5) * 1.8;
    ctx.strokeStyle = 'rgba(215, 246, 255, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, -3.5, ripple, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Swim stroke spray
    const armPhase = Math.sin(animTime * 7) * 4;
    px(ctx, -7 + armPhase, -5, 3, 1.5, 'rgba(230,250,255,0.82)');
    px(ctx, 5 - armPhase, -5, 3, 1.5, 'rgba(230,250,255,0.82)');
  }

  const headItem = equipment?.head?.itemId;
  const torsoItem = equipment?.torso?.itemId;
  const legsItem = equipment?.legs?.itemId;
  const backItem = equipment?.back?.itemId;
  const accItem = equipment?.accessory?.itemId;

  const torsoDye = equipment?.torso?.tintHex;
  const headDye = equipment?.head?.tintHex;
  const legsDye = equipment?.legs?.tintHex;
  const submerged = inWater && !ridingRaft;

  // Legs & Shoes (6 custom shoe styles + equipment boots)
  if (!submerged) {
    const legStride =
      animState === 'jump'
        ? -2.5
        : animState === 'walk' || animState === 'run' || animState === 'sprint' || animState === 'climb'
          ? Math.sin(animTime * speedRate) * 2.3
          : animState === 'sit'
            ? 2.2
            : 0;
    const shoeStyle = appearance.shoeStyle ?? 0;
    const bootColor =
      legsItem === 'swim_flippers'
        ? '#2ea8c9'
        : legsItem === 'treaded_boots'
          ? '#4a3525'
          : legsItem === 'snowshoes'
            ? '#d9b57e'
            : legsItem === 'leather_boots'
              ? '#784221'
              : appearance.shoeColor ?? PALETTE.boots;
    const pantColor =
      legsDye ??
      (legsItem === 'pleated_skirt'
        ? '#d65a78'
        : legsItem === 'cargo_pants'
          ? '#525f45'
          : appearance.pantsColor ?? '#3d4c5c');

    if (animState === 'sit') {
      px(ctx, -4, -5 + bob, 8, 3, pantColor);
      px(ctx, -4, -2 + bob, 3, 2.5, bootColor);
      px(ctx, 1, -2 + bob, 3, 2.5, bootColor);
    } else if (legsItem === 'pleated_skirt' || torsoItem === 'summer_dress') {
      px(ctx, -5, -7 + bob, 10, 4, legsItem === 'pleated_skirt' ? pantColor : torsoDye ?? '#f2859a');
      px(ctx, -3, -3 + Math.max(0, legStride), 2, 3, appearance.skinTone);
      px(ctx, 1, -3 + Math.max(0, -legStride), 2, 3, appearance.skinTone);
      px(ctx, -3.5, -1 + Math.max(0, legStride), 3, 1.5, bootColor);
      px(ctx, 0.5, -1 + Math.max(0, -legStride), 3, 1.5, bootColor);
    } else {
      px(ctx, -3.5, -6 + bob, 2.5, 3, pantColor);
      px(ctx, 1, -6 + bob, 2.5, 3, pantColor);
      const shoeH = shoeStyle === 2 || legsItem === 'treaded_boots' ? 3.5 : 2.5;
      const shoeW = shoeStyle === 5 || legsItem === 'swim_flippers' ? 4 : 3;
      px(ctx, -4, -3 + (animState === 'jump' ? -2 : Math.max(0, legStride)), shoeW, shoeH, bootColor);
      px(ctx, 1, -3 + (animState === 'jump' ? -2 : Math.max(0, -legStride)), shoeW, shoeH, bootColor);
      if (shoeStyle === 1 || shoeStyle === 3) {
        px(ctx, -4, -1 + Math.max(0, legStride), shoeW, 0.8, '#e8e2d5');
        px(ctx, 1, -1 + Math.max(0, -legStride), shoeW, 0.8, '#e8e2d5');
      }
    }
  }

  // Backpacks & Cloaks
  if (backItem) {
    const packCol =
      backItem === 'crystal_pack'
        ? '#56c7e3'
        : backItem === 'expedition_pack'
          ? '#618248'
          : backItem === 'ranger_pack'
            ? '#75502f'
            : PALETTE.packLeather;
    px(ctx, -6.5, -15 + bob, 3, 8, PALETTE.outlineDark);
    px(ctx, -6, -14.5 + bob, 2.5, 7, packCol);
    px(ctx, -5, -13 + bob, 2, 2.5, '#d9c48c');
  } else if (torsoItem === 'royal_cloak' || torsoItem === 'fur_cloak' || torsoItem === 'waxed_rain_cloak') {
    const cloakCol =
      torsoItem === 'fur_cloak'
        ? '#5a4336'
        : torsoItem === 'waxed_rain_cloak'
          ? '#d49a2a'
          : '#78349c';
    px(ctx, -6.5, -14.5 + bob, 3, 10, cloakCol);
  }

  // Torso (8 custom shirt styles + survival coats)
  const shirtStyle = appearance.shirtStyle ?? 0;
  const shirtBase =
    torsoDye ??
    (torsoItem === 'summer_dress'
      ? '#f2859a'
      : torsoItem === 'wool_parka'
        ? '#6f9eb5'
        : torsoItem === 'fur_cloak'
          ? '#755644'
          : torsoItem === 'waxed_rain_cloak'
            ? '#e3ac34'
            : torsoItem === 'fire_guard_vest'
              ? '#433547'
              : torsoItem === 'rain_slicker'
                ? '#f0c435'
                : torsoItem === 'desert_robe'
                  ? '#ebe0c0'
                  : torsoItem === 'forest_overalls'
                    ? '#4c75a6'
                    : torsoItem === 'royal_cloak'
                      ? '#8a3eb0'
                      : torsoItem === 'jungle_vest'
                        ? '#527d41'
                        : appearance.outfitColor);
  const torsoTopY = submerged ? -12 + bob : -14 + bob;
  px(ctx, -5.5, torsoTopY, 11, submerged ? 7 : 8.5, PALETTE.outlineDark);
  px(ctx, -4.5, torsoTopY + 1, 9, submerged ? 6 : 6.5, shirtBase);

  // Shirt style trims
  if (torsoItem === 'fur_cloak') {
    px(ctx, -5, torsoTopY, 10, 2.5, '#e8dec8');
  } else if (torsoItem === 'fire_guard_vest') {
    px(ctx, -4, torsoTopY + 1, 8, 1.5, '#ff7b2e');
    px(ctx, -1, torsoTopY + 2, 2, 4, '#241e29');
  } else if (torsoItem === 'wool_parka') {
    px(ctx, -4.5, torsoTopY + 1, 9, 2, '#f2f7fa');
  } else if (shirtStyle === 1) {
    // Overall suspenders
    px(ctx, -3, torsoTopY + 1, 1.5, 6, appearance.accentColor);
    px(ctx, 1.5, torsoTopY + 1, 1.5, 6, appearance.accentColor);
  } else if (shirtStyle === 2) {
    // Sash / scarf V-trim
    px(ctx, -4, torsoTopY + 1, 8, 2, appearance.accentColor);
    px(ctx, -1, torsoTopY + 3, 2, 4, appearance.accentColor);
  } else if (shirtStyle === 3) {
    // Horizontal rugby stripe
    px(ctx, -4.5, torsoTopY + 3, 9, 2, appearance.accentColor);
  } else if (shirtStyle === 4) {
    // Ranger vest panels
    px(ctx, -4.5, torsoTopY + 1, 3, 6, appearance.accentColor);
    px(ctx, 1.5, torsoTopY + 1, 3, 6, appearance.accentColor);
  } else if (shirtStyle === 5) {
    // Collar & buckle belt
    px(ctx, -2.5, torsoTopY + 1, 5, 1.5, '#f5eedc');
    px(ctx, -4.5, torsoTopY + 5.5, 9, 1.5, '#3b281c');
    px(ctx, -1, torsoTopY + 5.5, 2, 1.5, '#f2c94c');
  } else {
    px(ctx, -1, torsoTopY + 1, 2, 5, appearance.accentColor);
  }

  // Left arm (swings opposite)
  const leftArmSwing = animState === 'climb' ? -Math.sin(animTime * 9) * 3 : -Math.sin(animTime * speedRate) * 1.5;
  px(ctx, -6, torsoTopY + 1 + (animState === 'walk' || animState === 'sprint' ? leftArmSwing : 0), 2, 5, appearance.skinTone);

  if (accItem === 'warm_scarf') {
    px(ctx, -4.5, torsoTopY, 9, 2, '#d94848');
    px(ctx, 2, torsoTopY + 2, 2, 3, '#b83232');
  } else if (accItem === 'obsidian_charm') {
    px(ctx, -1, torsoTopY + 2, 2, 2, '#ff7b2e');
  }

  // Head
  const headY = torsoTopY - 8.5;
  px(ctx, -5, headY - 1, 10, 9.5, PALETTE.outlineDark);
  px(ctx, -4, headY, 8, 7.5, appearance.skinTone);

  // Face details (Front/Side vs Back view)
  if (!facingBack) {
    const eyeShiftX = isSide ? 1.5 : 0;
    const eyeH = appearance.eyeStyle === 'calm' || appearance.eyeStyle === 'sharp' ? 1 : 2;
    const eyeW = appearance.eyeStyle === 'wide' || appearance.eyeStyle === 'round' ? 1.5 : 1;
    px(ctx, -2 + eyeShiftX, headY + 3, eyeW, eyeH, appearance.eyeColor);
    if (!isSide) {
      px(ctx, 1.5 + eyeShiftX, headY + 3, eyeW, eyeH, appearance.eyeColor);
    }
    if (appearance.eyeStyle === 'bright') {
      px(ctx, -2 + eyeShiftX, headY + 3, 0.7, 0.7, '#ffffff');
      if (!isSide) px(ctx, 1.5 + eyeShiftX, headY + 3, 0.7, 0.7, '#ffffff');
    }

    if (appearance.facialStyle === 'blush') {
      px(ctx, -3 + eyeShiftX, headY + 4.5, 1, 1, '#f28c98');
      if (!isSide) px(ctx, 2.5, headY + 4.5, 1, 1, '#f28c98');
    } else if (appearance.facialStyle === 'freckles') {
      px(ctx, -3 + eyeShiftX, headY + 4.5, 1, 1, '#ba7a56');
      if (!isSide) px(ctx, 2.5, headY + 4.5, 1, 1, '#ba7a56');
    }

    // Mustache (0 = none, 1..7 styles)
    const mst = appearance.mustacheStyle ?? 0;
    if (mst > 0) {
      const mW = mst >= 4 ? 6 : 4;
      px(ctx, -mW * 0.5 + eyeShiftX, headY + 5, mW, 1, appearance.hairColor);
      if (mst === 5 || mst === 7) {
        px(ctx, -mW * 0.5 - 0.5 + eyeShiftX, headY + 4.5, 1, 1, appearance.hairColor);
        px(ctx, mW * 0.5 - 0.5 + eyeShiftX, headY + 4.5, 1, 1, appearance.hairColor);
      }
    }

    // Beard (0 = none, 1..7 styles, or legacy facialStyle === 'beard')
    const brd = appearance.beardStyle ?? (appearance.facialStyle === 'beard' ? 2 : 0);
    if (brd > 0) {
      const bH = brd >= 5 ? 4 : brd >= 3 ? 3 : 2;
      px(ctx, -3 + eyeShiftX, headY + 5.5, 6, bH, appearance.hairColor);
    }

    // Glasses (0 = none, 1..5 styles, or legacy facialStyle === 'glasses')
    const gls = appearance.glassesStyle ?? (appearance.facialStyle === 'glasses' ? 1 : 0);
    if (gls > 0) {
      const gCol =
        gls === 2
          ? '#26262e'
          : gls === 3
            ? '#f0bd35'
            : gls === 4
              ? '#d94848'
              : gls === 5
                ? '#4da8c9'
                : 'rgba(155, 215, 245, 0.8)';
      px(ctx, -3 + eyeShiftX, headY + 2.5, 3, 2, gCol);
      if (!isSide) {
        px(ctx, 1 + eyeShiftX, headY + 2.5, 3, 2, gCol);
        px(ctx, 0 + eyeShiftX, headY + 3, 1, 0.5, gCol);
      }
    }
  } else {
    // Back view: full nape & back-of-head hair coverage
    px(ctx, -4, headY, 8, 6.5, appearance.hairColor);
  }

  // 24 Hairstyles (0..23)
  const hc = appearance.hairColor;
  const hs = ((appearance.hairStyle % 24) + 24) % 24;
  if (hs !== 23) {
    px(ctx, -4.5, headY - 1, 9, 3, hc);
    if (hs % 6 === 1) {
      // Long flowing twin locks
      px(ctx, -5, headY + 1, 2, 7, hc);
      px(ctx, 3, headY + 1, 2, 7, hc);
    } else if (hs % 6 === 2) {
      // Twin buns / spiky top
      px(ctx, -3.5, headY - 3, 2.5, 2.5, hc);
      px(ctx, 1, headY - 3, 2.5, 2.5, hc);
    } else if (hs % 6 === 3) {
      // Ponytail / swept crest
      px(ctx, -5.5, headY + 1, 2, 5, hc);
      px(ctx, 4, headY + 1, 2, 4, hc);
    } else if (hs % 6 === 4) {
      // Top pompadour / high puff
      px(ctx, -3, headY - 3.5, 6, 3, hc);
    } else if (hs % 6 === 5) {
      // Side bangs & fluffy curls
      px(ctx, -5, headY, 2, 4, hc);
      px(ctx, 3, headY, 2, 4, hc);
      px(ctx, -2, headY + 1, 3, 1.5, hc);
    } else {
      // Classic short fringe
      px(ctx, -4, headY + 1, 2, 2.5, hc);
      px(ctx, 2.5, headY + 1, 1.5, 2.5, hc);
    }
    if (hs >= 12 && hs < 18) {
      // Braids / high crown
      px(ctx, -2, headY - 3, 4, 2, hc);
    }
  }

  // Hats (Equipment overrides Creator Hat Style 1..10)
  const hatCol = headDye ?? appearance.hatColor ?? '#c94c4c';
  if (headItem === 'straw_hat') {
    px(ctx, -7, headY - 1, 14, 2, headDye ?? '#e6c260');
    px(ctx, -4, headY - 3.5, 8, 2.5, headDye ?? '#e6c260');
    px(ctx, -4, headY - 1, 8, 1, '#c94c4c');
  } else if (headItem === 'explorer_cap') {
    px(ctx, -5, headY - 2, 10, 3, headDye ?? PALETTE.cloakMid);
    px(ctx, 1, headY, 5, 1, PALETTE.cloakDark);
  } else if (headItem === 'wool_beanie') {
    px(ctx, -4.5, headY - 2.5, 9, 3, headDye ?? '#d94c5c');
    px(ctx, -1, headY - 4, 2, 2, '#ffffff');
  } else if (headItem === 'flower_crown') {
    px(ctx, -4.5, headY - 1, 9, 2, '#4ba348');
    px(ctx, -3, headY - 1.5, 2, 2, '#ff85b3');
    px(ctx, 1, headY - 1.5, 2, 2, '#ffe066');
  } else if (headItem === 'miner_helmet') {
    px(ctx, -5, headY - 2, 10, 3, '#e8b638');
    px(ctx, 1, headY - 2, 3, 2, '#fff7a8');
  } else if (headItem === 'jungle_bandana') {
    px(ctx, -4.5, headY, 9, 2, headDye ?? '#d9483b');
  } else if (headItem === 'sun_veil') {
    px(ctx, -5.5, headY - 2, 11, 3, headDye ?? '#f2e8cc');
    px(ctx, -5.5, headY + 1, 3, 6, '#e3d5ad');
  } else if ((appearance.hatStyle ?? 0) > 0) {
    const hst = appearance.hatStyle!;
    if (hst === 1 || hst === 2) {
      // Wide-brim sun/wizard hat
      px(ctx, -7, headY - 1, 14, 1.5, hatCol);
      px(ctx, -4, headY - 4, 8, 3, hatCol);
      px(ctx, -4, headY - 1.5, 8, 1, appearance.accentColor);
    } else if (hst === 3 || hst === 4) {
      // Knit cap / beanie
      px(ctx, -4.5, headY - 2.5, 9, 3, hatCol);
      px(ctx, -1, headY - 4, 2, 1.5, '#f5eedc');
    } else if (hst === 5 || hst === 6) {
      // Ranger beret / explorer cap
      px(ctx, -5, headY - 2, 10, 2.5, hatCol);
      px(ctx, 1, headY - 0.5, 4.5, 1, PALETTE.outlineDark);
    } else if (hst === 7 || hst === 8) {
      // Circlet / headband
      px(ctx, -4.5, headY, 9, 1.5, hatCol);
      px(ctx, -1, headY - 0.5, 2, 2, '#f5c842');
    } else {
      // Tall top-hat / crown
      px(ctx, -5.5, headY - 1, 11, 1.5, hatCol);
      px(ctx, -3.5, headY - 4.5, 7, 3.5, hatCol);
    }
  }

  if (animState === 'hurt') {
    ctx.fillStyle = 'rgba(255, 70, 70, 0.45)';
    ctx.fillRect(-6, headY - 2, 12, 22);
  }

  // Right Hand & Equipped Tool/Weapon
  ctx.save();
  ctx.translate(4.5, torsoTopY + 3);
  ctx.rotate(swing);
  if (equippedTool === 'sword') {
    px(ctx, 0, -1, 1.5, 3, '#694224');
    px(ctx, -1.5, -2, 4.5, 1.5, '#d9b54c');
    px(ctx, 0, -10, 1.5, 8, '#d4e2ed');
    px(ctx, 0.5, -11, 1, 2, '#ffffff');
  } else if (equippedTool === 'axe') {
    px(ctx, 0, -1, 1.5, 8, PALETTE.trunkLight);
    px(ctx, 1, -7, 4, 4, '#c7d3de');
  } else if (equippedTool === 'pickaxe') {
    px(ctx, 0, -1, 1.5, 8, PALETTE.trunkLight);
    px(ctx, -2, -7, 7, 2, '#97a6b5');
  } else if (equippedTool === 'hoe') {
    px(ctx, 0, -1, 1.5, 8, PALETTE.trunkLight);
    px(ctx, 0, -7, 4, 2, '#97a6b5');
  } else if (equippedTool === 'shovel') {
    px(ctx, 0, -1, 1.5, 8, PALETTE.trunkLight);
    px(ctx, -1, -8, 3.5, 4, '#b8c7d4');
  } else if (equippedTool === 'bow') {
    px(ctx, 2, -8, 1.5, 12, '#8c5d36');
    px(ctx, 1, -7, 1, 2, '#b8834a');
    px(ctx, 1, 1, 1, 2, '#b8834a');
    px(ctx, 0.5, -7, 0.6, 10, '#f0ead6');
  } else if (equippedTool === 'watering_can') {
    px(ctx, -1, -2, 5, 4, '#4ea0c9');
    px(ctx, 4, -3, 2, 2, '#90c8e8');
  } else if (equippedTool === 'shears') {
    px(ctx, 0, -5, 1.5, 6, '#c7d3de');
    px(ctx, 2, -5, 1.5, 6, '#c7d3de');
  } else if (equippedTool === 'rod') {
    px(ctx, 0, -8, 1.5, 10, '#8c5d36');
    ctx.strokeStyle = 'rgba(235, 245, 255, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, -8);
    ctx.lineTo(10, 2);
    ctx.stroke();
  } else if (equippedTool === 'torch') {
    px(ctx, 0, -3, 1.5, 7, PALETTE.trunkDark);
    px(ctx, -1, -6, 3, 3, PALETTE.flameOuter);
    px(ctx, 0, -7, 1.5, 2, PALETTE.flameCore);
  } else {
    px(ctx, -0.5, -1, 2, 4, appearance.skinTone);
  }
  ctx.restore();

  ctx.restore();
}

export function drawVillagerSprite(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  zoom: number,
  facing: FacingDirection,
  profession: VillagerProfession,
  animTime: number,
  scheduleState: VillagerScheduleState,
  highlighted: boolean
): void {
  ctx.save();
  ctx.translate(Math.round(screenX), Math.round(screenY));
  ctx.scale(zoom, zoom);

  const flipX = facing === 'W' || facing === 'NW' || facing === 'SW';
  if (flipX) ctx.scale(-1, 1);
  const facingBack = facing === 'N' || facing === 'NE' || facing === 'NW';

  const walking =
    scheduleState === 'wandering' || scheduleState === 'going_home' || scheduleState === 'sheltering';
  const bob = walking ? Math.abs(Math.sin(animTime * 9)) * -1.8 : Math.sin(animTime * 2.2) * 0.4;

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 7.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const coatColor =
    profession === 'farmer'
      ? '#4c8f46'
      : profession === 'wood_trader'
        ? '#8c5a34'
        : profession === 'food_trader'
          ? '#c94c4c'
          : profession === 'tailor'
            ? '#9c4e91'
            : profession === 'blacksmith'
              ? '#4a535e'
              : profession === 'scholar'
                ? '#314f8a'
                : profession === 'alchemist'
                  ? '#6b3e82'
                  : '#337a8c';
  const trimColor =
    profession === 'farmer'
      ? '#d9c47c'
      : profession === 'food_trader'
        ? '#f5f0e1'
        : profession === 'tailor'
          ? '#f5c7eb'
          : profession === 'blacksmith'
            ? '#d97a41'
            : profession === 'scholar'
              ? '#f2c94c'
              : profession === 'alchemist'
                ? '#5ee8a6'
                : '#d9b566';

  // Legs & dark-outlined Coat
  px(ctx, -3, -3, 2, 3, PALETTE.boots);
  px(ctx, 1, -3, 2, 3, PALETTE.boots);
  px(ctx, -5.5, -14.5 + bob, 11, 12, PALETTE.outlineDark);
  px(ctx, -4.5, -13.5 + bob, 9, 10, coatColor);
  px(ctx, -2, -12 + bob, 4, 8, trimColor);

  // Profession Props (Apron / Satchel / Book / Hammer / Potion)
  if (profession === 'blacksmith') {
    px(ctx, -4, -12 + bob, 8, 7, '#332924');
    px(ctx, 4.5, -12 + bob, 2, 6, '#755033');
    px(ctx, 4, -14 + bob, 4, 2.5, '#97a6b5');
  } else if (profession === 'scholar') {
    px(ctx, 4.5, -12 + bob, 3.5, 4.5, '#8c3b3b');
    px(ctx, 5, -11.5 + bob, 2.5, 3.5, '#f5eedc');
  } else if (profession === 'alchemist') {
    px(ctx, 4.5, -11 + bob, 3, 4, '#5ee8a6');
    px(ctx, 5, -12.5 + bob, 2, 1.5, '#a6c4d4');
  }

  // Head
  px(ctx, -4.5, -22.5 + bob, 9, 9, PALETTE.outlineDark);
  px(ctx, -4, -22 + bob, 8, 8, PALETTE.skin);
  if (!facingBack) {
    px(ctx, -2, -19 + bob, 1, 2, '#1c1c24');
    px(ctx, 2, -19 + bob, 1, 2, '#1c1c24');
    if (profession === 'scholar') {
      px(ctx, -3, -19.5 + bob, 3, 2, '#f0bd35');
      px(ctx, 1, -19.5 + bob, 3, 2, '#f0bd35');
    } else if (profession === 'blacksmith') {
      px(ctx, -2.5, -16.5 + bob, 5, 2.5, '#4a3122');
    }
  }

  // Profession Hats
  if (profession === 'farmer') {
    px(ctx, -6.5, -23 + bob, 13, 2, '#e3be62');
    px(ctx, -3.5, -25.5 + bob, 7, 3, '#c7a048');
  } else if (profession === 'food_trader') {
    px(ctx, -3.5, -26 + bob, 7, 4, '#ffffff');
    px(ctx, -4, -23 + bob, 8, 1.5, '#e0dcd0');
  } else if (profession === 'tailor') {
    px(ctx, -4.5, -24 + bob, 9, 2.5, '#cf5cb8');
    px(ctx, 2, -25.5 + bob, 2, 2, '#ffe066');
  } else if (profession === 'blacksmith') {
    px(ctx, -4.5, -24 + bob, 9, 2.5, '#4a3a35');
  } else if (profession === 'scholar') {
    px(ctx, -6, -24.5 + bob, 12, 1.5, '#263a66');
    px(ctx, -3.5, -26 + bob, 7, 2, '#314f8a');
    px(ctx, 4, -24 + bob, 1, 3, '#f2c94c');
  } else if (profession === 'alchemist') {
    px(ctx, -6, -23 + bob, 12, 2, '#4e2c61');
    px(ctx, -3, -27 + bob, 6, 4, '#6b3e82');
    px(ctx, -1, -28.5 + bob, 3, 2, '#4e2c61');
  } else if (profession === 'wood_trader') {
    px(ctx, -4.5, -24.5 + bob, 9, 2.5, '#694224');
    px(ctx, -2, -26 + bob, 4, 2, '#8c5a34');
  } else {
    px(ctx, -4.5, -24 + bob, 9, 2, '#2d5c69');
  }

  if (flipX) ctx.scale(-1, 1);

  if (scheduleState === 'sleeping') {
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#a8c8f5';
    ctx.fillText('Zzz', -7, -28 + bob);
  } else if (highlighted) {
    px(ctx, -5.5, -36 + bob, 11, 7, '#261e18');
    px(ctx, -4.5, -35 + bob, 9, 5, '#fff8e3');
    px(ctx, -3, -33 + bob, 1.5, 1.5, '#4a6b5b');
    px(ctx, -0.5, -33 + bob, 1.5, 1.5, '#4a6b5b');
    px(ctx, 2, -33 + bob, 1.5, 1.5, '#4a6b5b');
  }

  ctx.restore();
}
