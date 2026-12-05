import { ATLAS_SCALE, ELEVATION_PX, HALF_H, HALF_W, TILE_H, TILE_W } from '../config/constants';
import {
  BiomeId,
  CharacterAppearance,
  CropKind,
  EquipmentState,
  FacingDirection,
  ItemId,
  LandmarkKind,
  NodeKind,
  PlayerAnimState,
  ResourceNode,
  SeasonKind,
  StructureKind,
  TileId,
  ToolKind,
  VillagerProfession,
  VillagerScheduleState,
  WildlifeKind,
} from '../core/Types';
import {
  DEFAULT_APPEARANCE,
  drawPlayerSprite,
  drawVillagerSprite,
} from './CharacterSpriteRenderer';
import { buildAllItemIcons } from './ItemIconBuilder';
import { PALETTE } from './PixelArtPalette';
import {
  buildAllLandmarkSprites,
  buildAllWildlifeSprites,
  buildCustomChestSprite,
  buildFarmCropSprite,
  buildFurnitureSprite,
} from './PropAndWildlifeBuilder';
import {
  SpriteCanvas,
  drawFlaredTrunk,
  drawScallopedCluster,
  fillOval,
  isInsideIsoDiamond,
  isoDiamond,
  makeCanvas,
  px,
} from './SpritePrimitives';

export { DEFAULT_APPEARANCE };
export type { SpriteCanvas };

type TreeStyle =
  | 'oak'
  | 'birch'
  | 'pine'
  | 'spruce'
  | 'willow'
  | 'sakura'
  | 'autumn'
  | 'jungle'
  | 'palm'
  | 'banana'
  | 'baobab'
  | 'snow_pine'
  | 'gnarled'
  | 'spiral'
  | 'cypress'
  | 'giant_canopy'
  | 'flowering';

interface FoliageTint {
  shadow: string;
  c1: string;
  c2: string;
  c3: string;
  hi: string;
  snowCap?: boolean;
}

const BIOME_TREE_TINTS: Partial<Record<BiomeId, FoliageTint>> = {
  JUNGLE: {
    shadow: PALETTE.jungleShadow,
    c1: PALETTE.jungleLeaves1,
    c2: PALETTE.jungleLeaves2,
    c3: PALETTE.jungleLeaves3,
    hi: PALETTE.jungleHighlight,
  },
  TAIGA: {
    shadow: '#152925',
    c1: PALETTE.blueSpruce1,
    c2: PALETTE.blueSpruce2,
    c3: PALETTE.blueSpruce3,
    hi: '#8ad4cf',
  },
  SNOW: {
    shadow: '#1d3247',
    c1: '#2f5375',
    c2: '#46749c',
    c3: '#689cc7',
    hi: '#b5dfff',
    snowCap: true,
  },
  SAVANNA: {
    shadow: '#4a471b',
    c1: PALETTE.baobab1,
    c2: PALETTE.baobab2,
    c3: PALETTE.baobab3,
    hi: '#d9c666',
  },
  SWAMP: {
    shadow: '#1b2e22',
    c1: PALETTE.willow1,
    c2: PALETTE.willow2,
    c3: PALETTE.willow3,
    hi: '#99b865',
  },
  DESERT: {
    shadow: '#545724',
    c1: '#707533',
    c2: '#969c47',
    c3: '#b8be64',
    hi: '#d9de85',
  },
};

export class PixelSpriteAtlas {
  private tileCache = new Map<string, SpriteCanvas>();
  private shoreMaskCache = new Map<string, SpriteCanvas>();
  private nodeCache = new Map<string, SpriteCanvas>();
  private structureCache = new Map<string, SpriteCanvas>();
  private landmarkCache = new Map<string, SpriteCanvas>();
  private itemIconCache = new Map<ItemId, SpriteCanvas>();
  private itemIconDataUrls = new Map<ItemId, string>();
  private wildlifeCache = new Map<string, SpriteCanvas>();
  private currentSeason: SeasonKind = 'SPRING';

  constructor() {
    this.buildTerrainTiles();
    this.buildShorelineMasks();
    this.buildNodeSprites();
    this.buildStructureSprites();
    this.buildLandmarkSprites();
    this.buildItemIcons();
    this.buildWildlifeSprites();
  }

  setSeason(season: SeasonKind): void {
    if (this.currentSeason === season) return;
    this.currentSeason = season;
    this.nodeCache.clear();
    this.buildNodeSprites();
  }

  getTileSprite(tile: TileId, variant: number, waterFrame = 0): SpriteCanvas {
    if (tile === TileId.DEEP_WATER || tile === TileId.SHALLOW_WATER || tile === TileId.LAVA_CRUST) {
      const key = `${tile}_${waterFrame % 4}`;
      return this.tileCache.get(key) ?? this.tileCache.get(`${tile}_0`)!;
    }
    const key = `${tile}_${((variant % 8) + 8) % 8}`;
    return this.tileCache.get(key) ?? this.tileCache.get(`${TileId.GRASS}_0`)!;
  }

  getShorelineMaskSprite(mask: number, kind: 'sand' | 'snow' | 'foam'): SpriteCanvas | undefined {
    return this.shoreMaskCache.get(`${kind}_${mask}`);
  }

  /**
   * Stratified cliff walls facing camera (South-West & South-East) with hanging vines,
   * mossy ashlar brickwork, dark ink overhangs, and recessed cave alcoves (decor & 16).
   */
  drawCliffSides(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    tile: TileId,
    heightDiffS: number,
    heightDiffE: number,
    decor = 0
  ): void {
    const isStone =
      tile === TileId.COBBLESTONE ||
      tile === TileId.STONE_STAIRS ||
      tile === TileId.SANDSTONE ||
      tile === TileId.ICE ||
      tile === TileId.CRACKED_SLATE ||
      tile === TileId.COURTYARD_PAVER;
    const isBasalt = tile === TileId.BASALT_ASH || tile === TileId.LAVA_CRUST;
    const isSand = tile === TileId.DESERT_SAND || tile === TileId.SAND_SHORE;
    const isSnow = tile === TileId.SNOW;

    const topStrata = isBasalt
      ? PALETTE.basaltBase
      : isStone
        ? PALETTE.cliffStoneTop
        : isSand
          ? PALETTE.desertSideLeft
          : isSnow
            ? PALETTE.snowSideLeft
            : PALETTE.cliffEarthTop;
    const midStrata = isBasalt
      ? PALETTE.basaltDark
      : isStone
        ? PALETTE.cliffStoneMid
        : isSand
          ? PALETTE.desertSideRight
          : isSnow
            ? PALETTE.snowSideRight
            : PALETTE.cliffEarthMid;
    const darkStrata = isBasalt
      ? PALETTE.basaltSideRight
      : isStone
        ? PALETTE.cliffStoneDark
        : isSand
          ? '#735122'
          : isSnow
            ? '#536d7d'
            : PALETTE.cliffEarthDark;

    const hasOverhangTurf =
      tile === TileId.GRASS ||
      tile === TileId.FLOWER_MEADOW ||
      tile === TileId.JUNGLE_GRASS ||
      tile === TileId.SAVANNA_GRASS ||
      tile === TileId.OVERGROWN_TURF ||
      tile === TileId.MINI_POND_GRASS;

    const lipColor =
      tile === TileId.JUNGLE_GRASS
        ? PALETTE.jungleGrassDark
        : tile === TileId.SAVANNA_GRASS
          ? PALETTE.savannaGrassDark
          : tile === TileId.OVERGROWN_TURF
            ? PALETTE.overgrownDark
            : PALETTE.grassDark;

    if (heightDiffS > 0) {
      const dropPx = Math.round(heightDiffS * ELEVATION_PX + 2);
      ctx.fillStyle = topStrata;
      ctx.beginPath();
      ctx.moveTo(dx, dy + HALF_H);
      ctx.lineTo(dx + HALF_W, dy + TILE_H);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx);
      ctx.lineTo(dx, dy + HALF_H + dropPx);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = midStrata;
      ctx.beginPath();
      ctx.moveTo(dx, dy + HALF_H + dropPx * 0.34);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx * 0.34);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx * 0.72);
      ctx.lineTo(dx, dy + HALF_H + dropPx * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = darkStrata;
      ctx.beginPath();
      ctx.moveTo(dx, dy + HALF_H + dropPx * 0.72);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx * 0.72);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx);
      ctx.lineTo(dx, dy + HALF_H + dropPx);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const sx = dx + 5 + i * 6.5;
        const sy = dy + HALF_H + 3 + i * 3.2;
        px(ctx, sx, sy + 2, 3, 1.5, darkStrata);
        px(ctx, sx + 1, sy + 5.5, 2.5, 1.5, PALETTE.cliffEarthShadow);
        if (isStone) {
          px(ctx, sx, sy, 5, 0.5, PALETTE.ashlarDeep);
        }
      }

      if (hasOverhangTurf) {
        for (let i = 0; i < 8; i++) {
          const sx = dx + i * 4;
          const sy = dy + HALF_H + i * 2;
          px(ctx, sx, sy, 4, i % 3 === 0 ? 3.5 : 2, lipColor);
          px(ctx, sx + 1, sy + 2, 1.5, 1, PALETTE.outlineDark);
        }
      } else {
        ctx.strokeStyle = PALETTE.outlineDark;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dx + 0.5, dy + HALF_H + 0.5);
        ctx.lineTo(dx + HALF_W, dy + TILE_H + 0.5);
        ctx.stroke();
      }

      if ((decor & 16) !== 0 && heightDiffS >= 1.5) {
        px(ctx, dx + 11, dy + HALF_H + 7, 10, 9, '#121514');
        px(ctx, dx + 13, dy + HALF_H + 5, 6, 3, '#121514');
        px(ctx, dx + 10, dy + HALF_H + 6, 12, 1.5, PALETTE.cliffEarthShadow);
      } else if ((decor & 8) !== 0 && isStone) {
        px(ctx, dx + 10, dy + HALF_H + 4, 1.5, 6, PALETTE.oakLeaves2);
        px(ctx, dx + 12, dy + HALF_H + 6, 1.5, 5, PALETTE.oakLeaves3);
      }
    }

    if (heightDiffE > 0) {
      const dropPx = Math.round(heightDiffE * ELEVATION_PX + 2);
      ctx.fillStyle = midStrata;
      ctx.beginPath();
      ctx.moveTo(dx + HALF_W, dy + TILE_H);
      ctx.lineTo(dx + TILE_W, dy + HALF_H);
      ctx.lineTo(dx + TILE_W, dy + HALF_H + dropPx);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = darkStrata;
      ctx.beginPath();
      ctx.moveTo(dx + HALF_W, dy + TILE_H + dropPx * 0.45);
      ctx.lineTo(dx + TILE_W, dy + HALF_H + dropPx * 0.45);
      ctx.lineTo(dx + TILE_W, dy + HALF_H + dropPx);
      ctx.lineTo(dx + HALF_W, dy + TILE_H + dropPx);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 4; i++) {
        const sx = dx + HALF_W + 4 + i * 6.5;
        const sy = dy + TILE_H - i * 3.2;
        px(ctx, sx, sy + 2.5, 3, 1.5, PALETTE.cliffEarthShadow);
      }

      if (hasOverhangTurf) {
        for (let i = 0; i < 8; i++) {
          const sx = dx + HALF_W + i * 4;
          const sy = dy + TILE_H - i * 2;
          px(ctx, sx, sy - 1, 4, i % 2 === 0 ? 3 : 2, lipColor);
        }
      }

      if ((decor & 16) !== 0 && heightDiffE >= 1.5) {
        px(ctx, dx + HALF_W + 10, dy + TILE_H - 1, 10, 9, '#121514');
        px(ctx, dx + HALF_W + 12, dy + TILE_H - 3, 6, 3, '#121514');
      }
    }
  }

  /**
   * Recessed basin embankment between normal terrain and -0.5 water / lava tiles.
   */
  drawWaterBasinRim(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    dropN: number,
    dropW: number,
    isLava = false
  ): void {
    const rimFillN = isLava ? '#261b29' : PALETTE.cliffWetEarth;
    const rimFillW = isLava ? '#19111c' : PALETTE.cliffWetStone;
    const lineTint = isLava ? PALETTE.lavaGlowMid : PALETTE.waterFoam;

    if (dropN > 0) {
      const h = Math.min(20, Math.max(4, Math.round(dropN * ELEVATION_PX)));
      ctx.fillStyle = rimFillN;
      ctx.beginPath();
      ctx.moveTo(dx + HALF_W, dy - h);
      ctx.lineTo(dx + TILE_W, dy + HALF_H - h);
      ctx.lineTo(dx + TILE_W, dy + HALF_H);
      ctx.lineTo(dx + HALF_W, dy);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 7; i++) {
        px(ctx, dx + HALF_W + i * 4, dy + i * 2 - 0.5, 3, 1.5, lineTint);
      }
    }

    if (dropW > 0) {
      const h = Math.min(20, Math.max(4, Math.round(dropW * ELEVATION_PX)));
      ctx.fillStyle = rimFillW;
      ctx.beginPath();
      ctx.moveTo(dx, dy + HALF_H - h);
      ctx.lineTo(dx + HALF_W, dy - h);
      ctx.lineTo(dx + HALF_W, dy);
      ctx.lineTo(dx, dy + HALF_H);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 7; i++) {
        px(ctx, dx + i * 4, dy + HALF_H - i * 2 - 0.5, 3, 1.5, lineTint);
      }
    }
  }

  drawRampOverlay(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    tile: TileId,
    rampMask: number
  ): void {
    if (rampMask === 0) return;
    const isStoneStair =
      tile === TileId.STONE_STAIRS ||
      tile === TileId.COBBLESTONE ||
      tile === TileId.COURTYARD_PAVER ||
      tile === TileId.CRACKED_SLATE;
    const stepTop = isStoneStair ? PALETTE.ashlarLight : '#86cf57';
    const stepMid = isStoneStair ? PALETTE.ashlarMid : PALETTE.grassBase;
    const riser = isStoneStair ? PALETTE.ashlarDark : PALETTE.grassDark;

    for (let s = 0; s < 4; s++) {
      const yOff = 8 + s * 4;
      const xOff = rampMask & 2 ? 20 + s * 2.5 : rampMask & 4 ? 22 - s * 2.5 : 21;
      px(ctx, dx + xOff - 1.5, dy + yOff - 1, 2, 4, PALETTE.ashlarDark);
      px(ctx, dx + xOff + 20, dy + yOff - 1, 2, 4, PALETTE.ashlarDark);
      px(ctx, dx + xOff, dy + yOff, 20, 2, stepTop);
      px(ctx, dx + xOff + 2, dy + yOff + 1, 14, 1, stepMid);
      px(ctx, dx + xOff, dy + yOff + 2, 20, 1.5, riser);
      if (isStoneStair && s % 2 === 1) {
        px(ctx, dx + xOff + 4 + s * 2, dy + yOff + 1, 3, 1, PALETTE.oakLeaves2);
      }
    }
  }

  drawGroundDecor(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    tile: TileId,
    decorCode: number
  ): void {
    const code = decorCode & 7;
    if (code === 0) return;
    if (tile === TileId.GRASS || tile === TileId.FLOWER_MEADOW || tile === TileId.OVERGROWN_TURF) {
      if (code === 1) {
        px(ctx, dx + 27, dy + 12, 1.5, 1.5, '#ffffff');
        px(ctx, dx + 29, dy + 12, 1.5, 1.5, '#ffffff');
        px(ctx, dx + 27, dy + 14, 1.5, 1.5, '#ffffff');
        px(ctx, dx + 29, dy + 14, 1.5, 1.5, '#ffffff');
        px(ctx, dx + 28, dy + 13, 1.5, 1.5, '#ffe066');
        px(ctx, dx + 36, dy + 17, 1.5, 1.5, '#ff9ec2');
      } else if (code === 2) {
        px(ctx, dx + 22, dy + 13, 1.5, 3, PALETTE.overgrownLight);
        px(ctx, dx + 24, dy + 12, 1.5, 4, PALETTE.overgrownBase);
        px(ctx, dx + 36, dy + 15, 1.5, 3, PALETTE.overgrownLight);
        px(ctx, dx + 38, dy + 14, 1.5, 4, PALETTE.overgrownDark);
      } else if (code === 3) {
        px(ctx, dx + 29, dy + 13, 2, 2, '#ffe47a');
        px(ctx, dx + 24, dy + 18, 2, 2, '#ffffff');
        px(ctx, dx + 34, dy + 19, 1.5, 1.5, '#9ce0ff');
      } else if (this.currentSeason === 'AUTUMN') {
        px(ctx, dx + 25, dy + 14, 2, 1.5, PALETTE.autumn2);
        px(ctx, dx + 33, dy + 18, 2, 1.5, PALETTE.autumn1);
      } else {
        px(ctx, dx + 26, dy + 16, 2, 1.5, PALETTE.grassLight);
      }
    } else if (tile === TileId.JUNGLE_GRASS) {
      px(ctx, dx + 24, dy + 14, 3.5, 2, PALETTE.jungleLeaves3);
      if (code === 3) px(ctx, dx + 35, dy + 16, 2, 2, '#f5789b');
    } else if (tile === TileId.COURTYARD_PAVER || tile === TileId.CRACKED_SLATE) {
      px(ctx, dx + 28, dy + 14, 3, 1.5, PALETTE.oakLeaves2);
      px(ctx, dx + 35, dy + 18, 2, 1.5, PALETTE.oakLeaves1);
    } else if (tile === TileId.SHALLOW_WATER && code === 1) {
      px(ctx, dx + 26, dy + 13, 6, 3.5, '#2d7a36');
      px(ctx, dx + 27, dy + 13.5, 4, 2.5, '#66d156');
      px(ctx, dx + 30, dy + 14, 1.5, 1.5, PALETTE.shallowWater);
    }
  }

  drawShorelineMask(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    mask: number,
    kind: 'sand' | 'snow' | 'foam'
  ): void {
    const sprite = this.shoreMaskCache.get(`${kind}_${mask}`);
    if (sprite) {
      ctx.drawImage(sprite, dx, dy, TILE_W, TILE_H + 10);
    }
  }

  getNodeSprite(
    kind: NodeKind,
    harvestable: boolean,
    damageStage = 0,
    fruitReady = true,
    variant = 0,
    _treeSize?: ResourceNode['treeSize'],
    biomeTint?: BiomeId
  ): SpriteCanvas {
    if (!harvestable) {
      return (
        this.nodeCache.get(`${kind}_depleted`) ??
        this.nodeCache.get('oak_tree_depleted')!
      );
    }

    const stage = Math.max(0, Math.min(3, damageStage));
    const fruitTag = fruitReady ? 'f1' : 'f0';
    const vTag = kind === 'tall_grass' ? ((variant % 9) + 9) % 9 : ((variant % 2) + 2) % 2;

    if (biomeTint && biomeTint !== 'NORMAL') {
      const biomeKey = `${kind}_${biomeTint}_v${vTag}_s${stage}_${fruitTag}`;
      const existing = this.nodeCache.get(biomeKey);
      if (existing) return existing;

      const treeStyle = this.resolveTreeStyleForNode(kind);
      if (treeStyle) {
        const fruit = this.resolveFruitColorForNode(kind);
        const built =
          treeStyle === 'giant_canopy'
            ? this.makeGiantCanopyTree(biomeTint)
            : treeStyle === 'flowering'
              ? this.makeFloweringTree(biomeTint)
              : this.makeOrganicTree(treeStyle, stage, vTag, fruit, biomeTint);
        this.nodeCache.set(biomeKey, built);
        return built;
      }
    }

    return (
      this.nodeCache.get(`${kind}_v${vTag}_s${stage}_${fruitTag}`) ??
      this.nodeCache.get(`${kind}_v0_s${stage}_${fruitTag}`) ??
      this.nodeCache.get(`${kind}_v0_s0_f1`) ??
      this.nodeCache.get(`${kind}_v0_s0_f0`) ??
      this.nodeCache.get('oak_tree_v0_s0_f0')!
    );
  }

  getStructureSprite(
    kind: StructureKind,
    active: boolean,
    fireFrame = 0,
    grown = true,
    cropKind: CropKind = 'berry'
  ): SpriteCanvas {
    if (kind === 'campfire') {
      return this.structureCache.get(active ? `campfire_on_${fireFrame % 4}` : 'campfire_off')!;
    }
    if (kind === 'furnace') {
      return this.structureCache.get(active ? `furnace_on_${fireFrame % 2}` : 'furnace_off')!;
    }
    if (kind === 'beacon') {
      return this.structureCache.get(active ? 'beacon_on' : 'beacon_off')!;
    }
    if (kind === 'farm') {
      return (
        this.structureCache.get(`farm_${cropKind}_${grown ? 'ripe' : 'growing'}`) ??
        this.structureCache.get(grown ? 'farm_berry_ripe' : 'farm_berry_growing')!
      );
    }
    if (kind === 'lantern' || kind === 'village_lamp') {
      return this.structureCache.get(active ? 'lantern_on' : 'lantern_off')!;
    }
    if (kind === 'stone_lantern') {
      return this.structureCache.get(active ? 'stone_lantern_on' : 'stone_lantern_off')!;
    }
    if (kind === 'village_house' || kind === 'cottage') {
      const base = kind === 'cottage' ? 'cottage' : 'village_house';
      return this.structureCache.get(active ? `${base}_on` : `${base}_off`)!;
    }
    if (kind === 'custom_chest') {
      return this.getCustomChestSprite(0, false);
    }
    return this.structureCache.get(kind) ?? this.structureCache.get('shelter')!;
  }

  getCustomChestSprite(variant = 0, open = false): SpriteCanvas {
    const idx = ((variant % 20) + 20) % 20;
    const key = `custom_chest_${idx}_${open ? 'open' : 'closed'}`;
    return this.structureCache.get(key) ?? this.structureCache.get('chest')!;
  }

  getLandmarkSprite(kind: LandmarkKind, looted: boolean): SpriteCanvas {
    return (
      this.landmarkCache.get(`${kind}_${looted ? 'looted' : 'fresh'}`) ??
      this.landmarkCache.get('ancient_ruins_fresh')!
    );
  }

  getItemIcon(itemId: ItemId): SpriteCanvas {
    return this.itemIconCache.get(itemId) ?? this.itemIconCache.get('stone')!;
  }

  getItemIconDataUrl(itemId: ItemId): string {
    return this.itemIconDataUrls.get(itemId) ?? this.itemIconDataUrls.get('stone') ?? '';
  }

  getWildlifeSprite(kind: WildlifeKind, frame: number, variant = 0): SpriteCanvas {
    const maxVar =
      kind === 'chicken' ? 12 : kind === 'pig' ? 9 : kind === 'cow' ? 6 : kind === 'goose' ? 4 : 3;
    const vIdx = ((variant % maxVar) + maxVar) % maxVar;
    const fIdx = ((frame % 4) + 4) % 4;
    return (
      this.wildlifeCache.get(`${kind}_${vIdx}_${fIdx}`) ??
      this.wildlifeCache.get(`${kind}_0_0`) ??
      this.wildlifeCache.get('chicken_0_0')!
    );
  }

  drawPlayer(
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
    drawPlayerSprite(
      ctx,
      screenX,
      screenY,
      zoom,
      facing,
      animState,
      animTime,
      equippedTool,
      shadowOffset,
      appearance,
      equipment,
      inWater,
      ridingRaft,
      jumpHeightAboveGround,
      landSquashTimer
    );
  }

  drawVillager(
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
    drawVillagerSprite(
      ctx,
      screenX,
      screenY,
      zoom,
      facing,
      profession,
      animTime,
      scheduleState,
      highlighted
    );
  }

  private buildTerrainTiles(): void {
    for (let v = 0; v < 8; v++) {
      this.tileCache.set(
        `${TileId.GRASS}_${v}`,
        this.makeTexturedTile(PALETTE.grassBase, PALETTE.grassLight, PALETTE.grassDark, PALETTE.grassSideLeft, PALETTE.grassSideRight, v, true)
      );
      this.tileCache.set(
        `${TileId.FLOWER_MEADOW}_${v}`,
        this.makeTexturedTile(PALETTE.flowerMeadowBase, PALETTE.flowerMeadowLight, PALETTE.flowerMeadowDark, PALETTE.grassSideLeft, PALETTE.grassSideRight, v, true)
      );
      this.tileCache.set(
        `${TileId.JUNGLE_GRASS}_${v}`,
        this.makeTexturedTile(PALETTE.jungleGrassBase, PALETTE.jungleGrassLight, PALETTE.jungleGrassDark, PALETTE.jungleSideLeft, PALETTE.jungleSideRight, v, true)
      );
      this.tileCache.set(
        `${TileId.SWAMP_MUD}_${v}`,
        this.makeTexturedTile(PALETTE.swampMudBase, PALETTE.swampMudLight, PALETTE.swampMudDark, PALETTE.cliffWetEarth, PALETTE.cliffEarthShadow, v)
      );
      this.tileCache.set(
        `${TileId.SAVANNA_GRASS}_${v}`,
        this.makeTexturedTile(PALETTE.savannaGrassBase, PALETTE.savannaGrassLight, PALETTE.savannaGrassDark, PALETTE.dirtSideLeft, PALETTE.dirtSideRight, v, true)
      );
      this.tileCache.set(
        `${TileId.DIRT_PATH}_${v}`,
        this.makeTexturedTile(PALETTE.dirtBase, PALETTE.dirtLight, PALETTE.dirtDark, PALETTE.dirtSideLeft, PALETTE.dirtSideRight, v)
      );
      this.tileCache.set(`${TileId.FARMLAND}_${v}`, this.makeFarmlandTile(v));
      this.tileCache.set(`${TileId.COBBLESTONE}_${v}`, this.makeCobbleTile(v, false));
      this.tileCache.set(`${TileId.STONE_STAIRS}_${v}`, this.makeCobbleTile(v, true));
      this.tileCache.set(`${TileId.WOOD_FLOOR_INTERIOR}_${v}`, this.makeInteriorFloorTile());
      this.tileCache.set(`${TileId.DOCK_PLANK}_${v}`, this.makeDockTile());
      this.tileCache.set(
        `${TileId.SAND_SHORE}_${v}`,
        this.makeTexturedTile(PALETTE.sandShore, '#f7e4ad', PALETTE.sandShoreDark, PALETTE.desertSideLeft, PALETTE.desertSideRight, v)
      );
      this.tileCache.set(
        `${TileId.DESERT_SAND}_${v}`,
        this.makeTexturedTile(PALETTE.desertSand, PALETTE.desertLight, PALETTE.desertDark, PALETTE.desertSideLeft, PALETTE.desertSideRight, v)
      );
      this.tileCache.set(
        `${TileId.SANDSTONE}_${v}`,
        this.makeTexturedTile(PALETTE.sandstoneBase, PALETTE.sandstoneLight, PALETTE.sandstoneDark, '#8a5930', '#6e4523', v)
      );
      this.tileCache.set(
        `${TileId.SNOW}_${v}`,
        this.makeTexturedTile(PALETTE.snowBase, PALETTE.snowLight, PALETTE.snowDark, PALETTE.snowSideLeft, PALETTE.snowSideRight, v)
      );
      this.tileCache.set(`${TileId.ICE}_${v}`, this.makeIceTile(v));
      this.tileCache.set(`${TileId.WOOD_BRIDGE}_${v}`, this.makeBridgeTile());

      if (v < 4) {
        // Frame 0 keeps a subtle 4px basin rim for static chunk bake; frames 1..3 use depth = 0 so animations stay 100% clipped inside top diamond!
        const depth = v === 0 ? 4 : 0;
        this.tileCache.set(`${TileId.DEEP_WATER}_${v}`, this.makeWaterTile(true, v, depth));
        this.tileCache.set(`${TileId.SHALLOW_WATER}_${v}`, this.makeWaterTile(false, v, depth));
        this.tileCache.set(`${TileId.LAVA_CRUST}_${v}`, this.makeLavaCrustTile(v, depth));
      }

      this.tileCache.set(`${TileId.COURTYARD_PAVER}_${v}`, this.makeCourtyardPaverTile(v));
      this.tileCache.set(`${TileId.CRACKED_SLATE}_${v}`, this.makeCrackedSlateTile(v));
      this.tileCache.set(`${TileId.BASALT_ASH}_${v}`, this.makeBasaltAshTile(v));
      this.tileCache.set(`${TileId.MINI_POND_GRASS}_${v}`, this.makeOvergrownTurfTile(v));
      this.tileCache.set(`${TileId.OVERGROWN_TURF}_${v}`, this.makeOvergrownTurfTile(v));
      this.tileCache.set(`${TileId.STEPPING_STONES}_${v}`, this.makeSteppingStonesTile(v));
    }
  }

  private buildShorelineMasks(): void {
    const kinds: Array<'sand' | 'snow' | 'foam'> = ['sand', 'snow', 'foam'];
    for (const kind of kinds) {
      for (let mask = 1; mask < 16; mask++) {
        const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
        const mainCol =
          kind === 'sand'
            ? PALETTE.sandShore
            : kind === 'snow'
              ? PALETTE.iceLight
              : PALETTE.waterFoam;
        const subCol =
          kind === 'foam' ? 'rgba(150, 231, 250, 0.72)' : 'rgba(255, 255, 255, 0.32)';

        const drawEdge = (x0: number, y0: number, x1: number, y1: number) => {
          const steps = 16;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const pxX = x0 + (x1 - x0) * t;
            const pxY = y0 + (y1 - y0) * t;
            const wave = kind === 'foam' && i % 3 === 1 ? 1.5 : 0;
            px(ctx, pxX - 1, pxY - 0.5 + wave, 2.5, 1.5, mainCol);
            if (i % 2 === 0) {
              px(ctx, pxX - 0.5, pxY + 1 + wave, 2, 1, subCol);
            }
          }
        };

        if (mask & 1) drawEdge(HALF_W, 1.5, TILE_W - 2, HALF_H);
        if (mask & 2) drawEdge(TILE_W - 2, HALF_H, HALF_W, TILE_H - 1.5);
        if (mask & 4) drawEdge(HALF_W, TILE_H - 1.5, 2, HALF_H);
        if (mask & 8) drawEdge(2, HALF_H, HALF_W, 1.5);

        this.shoreMaskCache.set(`${kind}_${mask}`, canvas);
      }
    }
  }

  private makeTexturedTile(
    base: string,
    light: string,
    dark: string,
    sideL: string,
    sideR: string,
    variant: number,
    grassBlades = false
  ): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, base, sideL, sideR, 'rgba(255,255,255,0.08)', 7);

    for (let i = 0; i < 16; i++) {
      const h = (i * 37 + variant * 53) % 97;
      const sx = 12 + (h % 40);
      const sy = 5 + ((h * 13) % 21);
      if (!isInsideIsoDiamond(sx, sy)) continue;
      if ((i + variant) % 2 === 0) {
        px(ctx, sx, sy, 2, 1, light);
        if (grassBlades && i % 3 === 0) {
          px(ctx, sx + 0.5, sy - 1, 1, 1.5, light);
          px(ctx, sx + 1.5, sy, 1, 1, dark);
        }
      } else {
        px(ctx, sx, sy, 1.5, 1, dark);
      }
    }
    if (grassBlades) {
      px(ctx, HALF_W - 2 + (variant % 3), 1, 1.5, 1.5, light);
      px(ctx, HALF_W + 3, 2, 1.5, 1.5, dark);
    }
    return canvas;
  }

  private makeCourtyardPaverTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.courtyardBase, PALETTE.courtyardSideLeft, PALETTE.courtyardSideRight, PALETTE.courtyardDark, 7);
    for (let t = -2; t <= 2; t += 2) {
      for (let i = 4; i < 28; i += 2) {
        const x1 = HALF_W + t * 7 + (i - 14);
        const y1 = 8 + i * 0.5;
        if (isInsideIsoDiamond(x1, y1)) {
          px(ctx, x1, y1, 1, 0.5, PALETTE.courtyardDark);
        }
      }
    }
    if (variant % 2 === 0) {
      px(ctx, 25, 13, 8, 4, PALETTE.courtyardLight);
      px(ctx, 35, 16, 5, 3, PALETTE.oakLeaves2);
    } else {
      px(ctx, 22, 16, 7, 3.5, '#b8a98a');
    }
    return canvas;
  }

  private makeCrackedSlateTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.slateBase, PALETTE.slateSideLeft, PALETTE.slateSideRight, PALETTE.slateDark, 7);
    px(ctx, 20, 11, 12, 4, PALETTE.slateLight);
    px(ctx, 34, 15, 10, 5, PALETTE.slateLight);
    px(ctx, 24 + (variant % 4) * 2, 13, 5, 1, PALETTE.slateDark);
    px(ctx, 28 + (variant % 4) * 2, 14, 1.5, 5, PALETTE.slateDark);
    px(ctx, 36, 17, 6, 1, PALETTE.slateDark);
    return canvas;
  }

  private makeBasaltAshTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.basaltBase, PALETTE.basaltSideLeft, PALETTE.basaltSideRight, '#14111a', 7);
    for (let i = 0; i < 16; i++) {
      const h = (i * 41 + variant * 29) % 89;
      const sx = 12 + (h % 40);
      const sy = 6 + ((h * 7) % 19);
      if (isInsideIsoDiamond(sx, sy)) {
        px(ctx, sx, sy, 2, 1.5, i % 3 === 0 ? PALETTE.basaltLight : PALETTE.basaltDark);
      }
    }
    return canvas;
  }

  /**
   * Animated Lava Crust kept strictly inside isometric diamond when depth === 0 (frames 1..3).
   */
  private makeLavaCrustTile(frame: number, depth = 4): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.lavaGlowDeep, PALETTE.basaltSideLeft, PALETTE.basaltSideRight, '#2b1318', depth);
    const shift = (frame % 4) * 1.6;
    const spots = [
      [21, 12, 8, 3, PALETTE.lavaCrust],
      [33, 14, 9, 4, PALETTE.lavaCrust],
      [25, 19, 8, 3, PALETTE.lavaCrust],
      [21 + shift * 0.5, 15, 12, 2, PALETTE.lavaGlowMid],
      [29, 10 + shift * 0.3, 4, 9, PALETTE.lavaGlowMid],
      [27 + shift * 0.4, 14, 5, 2, PALETTE.lavaGlowBright],
      [34, 17, 4, 1.5, PALETTE.lavaGlowBright],
    ] as const;

    for (const [sx, sy, sw, sh, col] of spots) {
      if (isInsideIsoDiamond(sx, sy) && isInsideIsoDiamond(sx + sw, sy + sh)) {
        px(ctx, sx, sy, sw, sh, col);
      }
    }
    return canvas;
  }

  private makeOvergrownTurfTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.overgrownBase, PALETTE.grassSideLeft, PALETTE.grassSideRight, PALETTE.overgrownDark, 7);
    for (let i = 0; i < 18; i++) {
      const h = (i * 23 + variant * 19) % 83;
      const sx = 14 + (h % 36);
      const sy = 6 + ((h * 11) % 19);
      if (isInsideIsoDiamond(sx, sy)) {
        px(ctx, sx, sy - 1.5, 1, 2.5, PALETTE.overgrownLight);
        px(ctx, sx + 1, sy - 0.5, 1, 2, PALETTE.overgrownDark);
      }
    }
    px(ctx, 27, 13, 1, 1, '#ffffff');
    px(ctx, 29, 13, 1, 1, '#ffffff');
    px(ctx, 28, 12, 1, 1, '#ffffff');
    px(ctx, 28, 14, 1, 1, '#ffffff');
    return canvas;
  }

  private makeSteppingStonesTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.grassBase, PALETTE.grassSideLeft, PALETTE.grassSideRight, PALETTE.grassDark, 7);
    const stones = [
      [28, 10, 8, 4],
      [21, 15, 9, 4.5],
      [33, 16, 9, 4.5],
      [27, 21, 8, 4],
    ];
    for (let i = 0; i < stones.length; i++) {
      const [sx, sy, sw, sh] = stones[i];
      const ox = (i + variant) % 2;
      fillOval(ctx, sx + ox, sy + 0.5, sw * 0.5 + 0.5, sh * 0.5 + 0.5, PALETTE.ashlarDeep, 0.5);
      fillOval(ctx, sx + ox, sy, sw * 0.5, sh * 0.5, PALETTE.ashlarMid, 0.5);
      fillOval(ctx, sx + ox - 0.5, sy - 0.5, sw * 0.32, sh * 0.32, PALETTE.ashlarLight, 0.5);
    }
    return canvas;
  }

  private makeFarmlandTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, variant % 2 === 0 ? PALETTE.farmlandDry : PALETTE.farmlandWet, '#4d321d', '#3b2514', 'rgba(255,255,255,0.08)', 7);
    for (let i = 0; i < 4; i++) {
      px(ctx, 18 + i * 5.5, 10 + i * 2.8, 12, 2, PALETTE.farmlandFurrow);
      px(ctx, 18 + i * 5.5, 9.5 + i * 2.8, 10, 0.5, '#8c5f3e');
    }
    return canvas;
  }

  private makeCobbleTile(variant: number, stairs: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.cobbleBase, PALETTE.cobbleSideLeft, PALETTE.cobbleSideRight, 'rgba(255,255,255,0.12)', 7);
    const stones = [
      [28, 8],
      [36, 12],
      [20, 14],
      [30, 16],
      [24, 20],
      [34, 21],
    ];
    for (let i = 0; i < stones.length; i++) {
      const [sx, sy] = stones[i];
      px(ctx, sx, sy, 6, 3, (i + variant) % 2 === 0 ? PALETTE.cobbleLight : PALETTE.cobbleDark);
      px(ctx, sx, sy + 2.5, 6, 0.5, PALETTE.ashlarDeep);
    }
    if (stairs) {
      px(ctx, 22, 10, 20, 2.5, PALETTE.ashlarLight);
      px(ctx, 20, 15, 24, 2.5, PALETTE.cobbleDark);
      px(ctx, 22, 20, 20, 2.5, PALETTE.ashlarLight);
    }
    return canvas;
  }

  private makeInteriorFloorTile(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.interiorWoodBase, PALETTE.interiorWoodDark, '#5e3f24', 'rgba(255,235,195,0.14)', 6);
    for (let i = 0; i < 4; i++) {
      px(ctx, 18 + i * 7, 10 + (i % 2) * 5, 12, 1.5, PALETTE.interiorWoodLight);
      px(ctx, 18 + i * 7, 11.5 + (i % 2) * 5, 12, 0.5, PALETTE.interiorWoodDark);
    }
    return canvas;
  }

  private makeDockTile(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.dockPlankBase, PALETTE.dockPlankDark, '#4d3018', PALETTE.dockPlankLight, 4);
    for (let i = -2; i <= 2; i++) {
      px(ctx, 21 + i * 5, 12 + (i % 2) * 3, 14, 1.5, PALETTE.dockPlankLight);
      px(ctx, 21 + i * 5, 13.5 + (i % 2) * 3, 14, 0.5, PALETTE.dockPlankDark);
    }
    px(ctx, 12, 14, 3, 6, PALETTE.trunkDark);
    px(ctx, 49, 14, 3, 6, PALETTE.trunkDark);
    return canvas;
  }

  private makeIceTile(variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.iceBase, '#5293ab', '#3c748a', 'rgba(255,255,255,0.3)', 7);
    px(ctx, 22 + (variant % 4) * 2, 12, 12, 1.5, PALETTE.iceLight);
    px(ctx, 30, 14, 10, 1, PALETTE.iceLight);
    px(ctx, 26, 18, 8, 1, PALETTE.iceDark);
    return canvas;
  }

  /**
   * Animated cellular water caustics clipped strictly inside the isometric diamond
   * (animated overlay frames 1..3 use depth = 0 so ripples never bleed outside water borders).
   */
  private makeWaterTile(deep: boolean, frame: number, depth = 4): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    const base = deep ? PALETTE.deepWater : PALETTE.shallowWater;
    isoDiamond(ctx, base, '#163959', '#102b45', 'rgba(184,228,245,0.16)', depth);

    const phase = (frame % 4) * 3.5;
    const seeds = [
      [18 + phase, 11],
      [32 - phase * 0.4, 8],
      [44 + phase * 0.3, 15],
      [25 + phase * 0.5, 19],
      [39 - phase * 0.5, 22],
      [14, 18],
      [50, 16],
      [32, 27],
    ];

    for (let y = 1.5; y < TILE_H - 1; y += 0.5) {
      for (let x = 3; x < TILE_W - 3; x += 1) {
        if (!isInsideIsoDiamond(x, y)) continue;
        let d1 = 9999;
        let d2 = 9999;
        for (let s = 0; s < seeds.length; s++) {
          const sx = seeds[s][0];
          const sy = seeds[s][1];
          const dx = x - sx;
          const dy = (y - sy) * 1.9;
          const dist = dx * dx + dy * dy;
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
        const edge = Math.sqrt(d2) - Math.sqrt(d1);
        if (edge < (deep ? 1.05 : 1.35)) {
          ctx.fillStyle = deep ? PALETTE.deepWaterHighlight : PALETTE.waterCausticBright;
          ctx.fillRect(x, y, 1, 0.5);
        } else if (edge < (deep ? 2.1 : 2.5)) {
          ctx.fillStyle = deep ? '#286ea3' : PALETTE.waterCausticSoft;
          ctx.fillRect(x, y, 1, 0.5);
        } else if (!deep && Math.floor(x * 3 + y * 5) % 23 === 0) {
          ctx.fillStyle = 'rgba(218, 196, 140, 0.42)';
          ctx.fillRect(x, y, 1.5, 0.5);
        }
      }
    }
    return canvas;
  }

  private makeBridgeTile(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.shallowWater, '#1b4163', '#15344f', 'rgba(255,255,255,0.12)', 4);
    isoDiamond(ctx, PALETTE.woodBridge, PALETTE.woodBridgeDark, '#4d3018', PALETTE.woodBridgeLight, 3);
    for (let i = -2; i <= 2; i++) {
      px(ctx, 20 + i * 5, 12 + (i % 2) * 3, 14, 1.5, PALETTE.woodBridgeLight);
      px(ctx, 20 + i * 5, 13.5 + (i % 2) * 3, 14, 1, PALETTE.woodBridgeDark);
    }
    return canvas;
  }

  private resolveTreeStyleForNode(kind: NodeKind): TreeStyle | null {
    switch (kind) {
      case 'oak_tree':
      case 'apple_tree':
      case 'orange_tree':
      case 'berry_tree':
        return 'oak';
      case 'birch_tree': return 'birch';
      case 'pine_tree': return 'pine';
      case 'spruce_tree': return 'spruce';
      case 'willow_tree': return 'willow';
      case 'sakura_tree': return 'sakura';
      case 'autumn_maple': return 'autumn';
      case 'jungle_tree':
      case 'mango_tree':
        return 'jungle';
      case 'coconut_palm': return 'palm';
      case 'banana_tree': return 'banana';
      case 'baobab_tree': return 'baobab';
      case 'snow_spruce': return 'snow_pine';
      case 'gnarled_tree': return 'gnarled';
      case 'spiral_tree': return 'spiral';
      case 'cypress_tree': return 'cypress';
      case 'giant_canopy_tree': return 'giant_canopy';
      case 'flowering_tree': return 'flowering';
      default: return null;
    }
  }

  private resolveFruitColorForNode(kind: NodeKind): string | undefined {
    switch (kind) {
      case 'coconut_palm': return PALETTE.coconutBrown;
      case 'banana_tree': return PALETTE.bananaYellow;
      case 'apple_tree': return PALETTE.appleRed;
      case 'mango_tree': return PALETTE.mangoGold;
      case 'orange_tree': return PALETTE.orangeBright;
      case 'berry_tree': return PALETTE.berryBright;
      default: return undefined;
    }
  }

  private buildNodeSprites(): void {
    const treeDefs: Array<{
      kind: NodeKind;
      style: Exclude<TreeStyle, 'giant_canopy' | 'flowering'>;
      fruit?: string;
    }> = [
      { kind: 'oak_tree', style: 'oak' },
      { kind: 'birch_tree', style: 'birch' },
      { kind: 'pine_tree', style: 'pine' },
      { kind: 'spruce_tree', style: 'spruce' },
      { kind: 'willow_tree', style: 'willow' },
      { kind: 'sakura_tree', style: 'sakura' },
      { kind: 'autumn_maple', style: 'autumn' },
      { kind: 'jungle_tree', style: 'jungle' },
      { kind: 'coconut_palm', style: 'palm', fruit: PALETTE.coconutBrown },
      { kind: 'banana_tree', style: 'banana', fruit: PALETTE.bananaYellow },
      { kind: 'baobab_tree', style: 'baobab' },
      { kind: 'snow_spruce', style: 'snow_pine' },
      { kind: 'apple_tree', style: 'oak', fruit: PALETTE.appleRed },
      { kind: 'mango_tree', style: 'jungle', fruit: PALETTE.mangoGold },
      { kind: 'orange_tree', style: 'oak', fruit: PALETTE.orangeBright },
      { kind: 'berry_tree', style: 'oak', fruit: PALETTE.berryBright },
      { kind: 'gnarled_tree', style: 'gnarled' },
      { kind: 'spiral_tree', style: 'spiral' },
      { kind: 'cypress_tree', style: 'cypress' },
    ];

    for (const t of treeDefs) {
      this.nodeCache.set(`${t.kind}_depleted`, this.makeMushroomStump());
      for (let v = 0; v < 2; v++) {
        for (let stage = 0; stage <= 3; stage++) {
          this.nodeCache.set(`${t.kind}_v${v}_s${stage}_f0`, this.makeOrganicTree(t.style, stage, v, undefined));
          if (t.fruit) {
            this.nodeCache.set(`${t.kind}_v${v}_s${stage}_f1`, this.makeOrganicTree(t.style, stage, v, t.fruit));
          }
        }
      }
    }

    // Special Giant Climbable Canopy Tree (Ref #2) & Wildflower Blossom Tree (Ref #5)
    this.nodeCache.set('giant_canopy_tree_v0_s0_f0', this.makeGiantCanopyTree('NORMAL'));
    this.nodeCache.set('giant_canopy_tree_v0_s0_f1', this.makeGiantCanopyTree('NORMAL'));
    this.nodeCache.set('giant_canopy_tree_depleted', this.makeGiantCanopyTree('NORMAL'));
    this.nodeCache.set('flowering_tree_depleted', this.makeMushroomStump());
    for (let v = 0; v < 2; v++) {
      for (let stage = 0; stage <= 3; stage++) {
        this.nodeCache.set(`flowering_tree_v${v}_s${stage}_f1`, this.makeFloweringTree('NORMAL', stage));
        this.nodeCache.set(`flowering_tree_v${v}_s${stage}_f0`, this.makeFloweringTree('NORMAL', stage));
      }
    }

    // 9-variant tall grass tufts (Ref #7)
    for (let v = 0; v < 9; v++) {
      this.nodeCache.set(`tall_grass_v${v}_s0_f0`, this.makeTallGrass(false, v));
    }
    this.nodeCache.set('tall_grass_depleted', this.makePebbles('#4f8f48'));

    // Low non-choppable food plants & biome-specific plants
    const lowFruits: Array<[NodeKind, string, boolean]> = [
      ['cherry_plant', '#e02f49', true],
      ['tomato_plant', '#eb3b28', false],
      ['strawberry_plant', '#ff4775', false],
      ['corn_plant', '#f5d442', false],
      ['chili_plant', '#f53b28', false],
    ];
    for (const [k, col, woody] of lowFruits) {
      this.nodeCache.set(`${k}_v0_s0_f1`, this.makeLowFoodPlant(col, woody, true));
      this.nodeCache.set(`${k}_v0_s0_f0`, this.makeLowFoodPlant(col, woody, false));
      this.nodeCache.set(`${k}_depleted`, this.makeLowFoodPlant(col, woody, false));
    }
    this.nodeCache.set('agave_plant_v0_s0_f1', this.makeAgavePlant(true));
    this.nodeCache.set('agave_plant_v0_s0_f0', this.makeAgavePlant(false));
    this.nodeCache.set('agave_plant_depleted', this.makePebbles('#598c65'));
    this.nodeCache.set('cattail_reeds_v0_s0_f0', this.makeReedsNode());
    this.nodeCache.set('cattail_reeds_depleted', this.makePebbles('#486e4b'));
    this.nodeCache.set('frost_fern_v0_s0_f0', this.makeFrostFern());
    this.nodeCache.set('frost_fern_depleted', this.makePebbles('#8fd6eb'));
    this.nodeCache.set('glow_mushroom_v0_s0_f0', this.makeGlowMushroom());
    this.nodeCache.set('glow_mushroom_depleted', this.makePebbles('#5ce0d8'));

    for (let stage = 0; stage <= 3; stage++) {
      this.nodeCache.set(`boulder_v0_s${stage}_f0`, this.makeMossyRock(PALETTE.rockDark, PALETTE.rockMid, PALETTE.rockLight, true, false, undefined, stage));
      this.nodeCache.set(`submerged_boulder_v0_s${stage}_f0`, this.makeSubmergedBoulder(stage));
      this.nodeCache.set(`frozen_boulder_v0_s${stage}_f0`, this.makeMossyRock('#4d6473', '#6a8494', PALETTE.snowLight, false, true, undefined, stage));
      this.nodeCache.set(`desert_rock_v0_s${stage}_f0`, this.makeMossyRock('#8c5730', '#ba7a47', '#dea16b', false, false, undefined, stage));
      this.nodeCache.set(`copper_vein_v0_s${stage}_f0`, this.makeMossyRock(PALETTE.rockDark, PALETTE.rockMid, PALETTE.rockLight, false, false, PALETTE.copperOre, stage));
      this.nodeCache.set(`iron_vein_v0_s${stage}_f0`, this.makeMossyRock(PALETTE.rockDark, PALETTE.rockMid, PALETTE.rockLight, false, false, PALETTE.ironOre, stage));
      this.nodeCache.set(`gold_vein_v0_s${stage}_f0`, this.makeMossyRock(PALETTE.rockDark, PALETTE.rockMid, PALETTE.rockLight, false, false, PALETTE.goldOre, stage));
      this.nodeCache.set(`clay_deposit_v0_s${stage}_f0`, this.makeMossyRock('#6e402e', PALETTE.clayTone, '#cf9174', false, false, undefined, stage));
      this.nodeCache.set(`ice_crystal_v0_s${stage}_f0`, this.makeIceCrystal(stage));
      this.nodeCache.set(`cactus_v0_s${stage}_f0`, this.makeCactus(stage));
    }

    const rockDepleted: Array<[NodeKind, string]> = [
      ['boulder', PALETTE.rockMid],
      ['submerged_boulder', PALETTE.shallowWaterHighlight],
      ['frozen_boulder', '#6a8494'],
      ['desert_rock', '#ba7a47'],
      ['copper_vein', PALETTE.copperOre],
      ['iron_vein', PALETTE.ironOre],
      ['gold_vein', PALETTE.goldOre],
      ['clay_deposit', PALETTE.clayTone],
      ['ice_crystal', '#8fd6eb'],
      ['cactus', '#588547'],
    ];
    for (const [k, c] of rockDepleted) {
      this.nodeCache.set(`${k}_depleted`, this.makePebbles(c));
    }

    this.nodeCache.set('berry_bush_v0_s0_f1', this.makeScallopedBush(true, false, false));
    this.nodeCache.set('berry_bush_v0_s0_f0', this.makeScallopedBush(false, false, false));
    this.nodeCache.set('berry_bush_depleted', this.makePebbles(PALETTE.oakLeaves1));
    this.nodeCache.set('flower_bush_v0_s0_f1', this.makeScallopedBush(false, false, true));
    this.nodeCache.set('flower_bush_v0_s0_f0', this.makeScallopedBush(false, false, true));
    this.nodeCache.set('flower_bush_depleted', this.makePebbles(PALETTE.oakLeaves2));
    this.nodeCache.set('wild_cotton_v0_s0_f1', this.makeScallopedBush(false, true, false));
    this.nodeCache.set('wild_cotton_v0_s0_f0', this.makeScallopedBush(false, true, false));
    this.nodeCache.set('wild_cotton_depleted', this.makePebbles(PALETTE.oakLeaves2));
    this.nodeCache.set('ferns_v0_s0_f0', this.makeTallGrass(true, 0));
    this.nodeCache.set('ferns_depleted', this.makePebbles('#2f783a'));
    this.nodeCache.set('herb_patch_v0_s0_f0', this.makeHerbPatch());
    this.nodeCache.set('herb_patch_depleted', this.makePebbles('#4ca85a'));
    this.nodeCache.set('vine_cluster_v0_s0_f0', this.makeVineCluster());
    this.nodeCache.set('vine_cluster_depleted', this.makePebbles(PALETTE.jungleLeaves2));

    for (let v = 0; v < 2; v++) {
      this.nodeCache.set(`mushroom_patch_v${v}_s0_f0`, this.makeMushroomSpecies('agaric', v));
      this.nodeCache.set(`bolete_mushroom_v${v}_s0_f0`, this.makeMushroomSpecies('bolete', v));
      this.nodeCache.set(`agaric_mushroom_v${v}_s0_f0`, this.makeMushroomSpecies('agaric', v));
      this.nodeCache.set(`chanterelle_mushroom_v${v}_s0_f0`, this.makeMushroomSpecies('chanterelle', v));
    }
    this.nodeCache.set('mushroom_patch_depleted', this.makePebbles('#8c5d36'));
    this.nodeCache.set('bolete_mushroom_depleted', this.makePebbles('#78484c'));
    this.nodeCache.set('agaric_mushroom_depleted', this.makePebbles('#d92929'));
    this.nodeCache.set('chanterelle_mushroom_depleted', this.makePebbles('#f59e1b'));

    this.nodeCache.set('hollow_log_v0_s0_f0', this.makeHollowLog());
    this.nodeCache.set('hollow_log_depleted', this.makePebbles('#6e452b'));
    this.nodeCache.set('lily_pad_v0_s0_f0', this.makeLilyPadNode(false));
    this.nodeCache.set('lily_pad_depleted', this.makePebbles('#3b82b5'));
    this.nodeCache.set('lotus_cluster_v0_s0_f0', this.makeLilyPadNode(true));
    this.nodeCache.set('lotus_cluster_depleted', this.makePebbles('#4eb84b'));
    this.nodeCache.set('reeds_v0_s0_f0', this.makeReedsNode());
    this.nodeCache.set('reeds_depleted', this.makePebbles('#486e4b'));
    this.nodeCache.set('desert_bloom_v0_s0_f0', this.makeDesertBloom());
    this.nodeCache.set('desert_bloom_depleted', this.makePebbles('#b89a56'));
  }

  /**
   * Giant Climbable Canopy Tree inspired by Ref #2:
   * sweeping gnarled roots + curved bark ridges + forked limbs + layered flat golden canopy pads.
   */
  private makeGiantCanopyTree(biomeTint: BiomeId = 'NORMAL'): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(128, 148);
    const cx = 64;
    const groundY = 136;

    fillOval(ctx, cx, groundY + 2, 42, 12, 'rgba(0,0,0,0.32)', 0.5);

    // Sweeping gnarled roots & curved layered reddish-brown trunk
    px(ctx, cx - 26, groundY - 8, 52, 9, PALETTE.outlineDark);
    px(ctx, cx - 24, groundY - 7, 48, 7, '#6e3f3a');
    px(ctx, cx - 18, groundY - 12, 34, 8, '#8a5248');

    for (let y = 0; y < 66; y += 3) {
      const bend = Math.sin((y / 66) * Math.PI) * 11 - (y > 38 ? 5 : 0);
      const tw = Math.max(8, 22 - y * 0.22);
      const sx = cx - tw * 0.5 + bend * 0.45;
      px(ctx, sx - 1, groundY - 12 - y, tw + 2, 4, PALETTE.outlineDark);
      px(ctx, sx, groundY - 12 - y, tw, 3.5, '#6e3f3a');
      px(ctx, sx + 2, groundY - 12 - y, tw * 0.55, 3, '#945a4d');
      px(ctx, sx + 4, groundY - 12 - y, Math.max(2, tw * 0.25), 3, '#ba7965');
    }

    // Forked upper boughs
    px(ctx, cx - 22, groundY - 78, 18, 5, '#6e3f3a');
    px(ctx, cx + 6, groundY - 82, 22, 5, '#6e3f3a');
    px(ctx, cx - 6, groundY - 96, 12, 14, '#7d4941');

    const tint = BIOME_TREE_TINTS[biomeTint];
    const sh = tint?.shadow ?? '#a65e26';
    const c1 = tint?.c1 ?? '#cf7f2b';
    const c2 = tint?.c2 ?? '#f2ab3c';
    const c3 = tint?.c3 ?? '#ffd25c';
    const hi = tint?.hi ?? '#ffea8a';

    // Flat cloud-pad canopy clusters (Ref #2)
    drawScallopedCluster(ctx, cx - 28, groundY - 76, 26, 11, PALETTE.outlineDark, sh, c1, c2, c3);
    drawScallopedCluster(ctx, cx + 28, groundY - 78, 24, 10, PALETTE.outlineDark, sh, c1, c2, c3);
    drawScallopedCluster(ctx, cx - 10, groundY - 104, 30, 14, PALETTE.outlineDark, sh, c1, c2, hi);
    drawScallopedCluster(ctx, cx + 18, groundY - 100, 26, 12, PALETTE.outlineDark, sh, c1, c2, hi);
    drawScallopedCluster(ctx, cx + 2, groundY - 84, 16, 8, PALETTE.outlineDark, c1, c2, c3, hi);

    if (tint?.snowCap) {
      fillOval(ctx, cx, groundY - 110, 22, 6, PALETTE.snowLight, 0.5);
    }

    return canvas;
  }

  /**
   * Wildflower Blossom Tree inspired by Ref #5: lush green crown speckled with blue/coral/pink blossoms.
   */
  private makeFloweringTree(biomeTint: BiomeId = 'NORMAL', damageStage = 0): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(78, 98);
    const cx = 39;
    const groundY = 88;

    fillOval(ctx, cx, groundY + 1, 18, 7, 'rgba(0,0,0,0.26)', 0.5);
    fillOval(ctx, cx, groundY - 1, 15, 5, '#59a637', 0.5);
    drawFlaredTrunk(ctx, cx, groundY, 9, 34, PALETTE.trunkDark, PALETTE.trunkMid, PALETTE.trunkLight, damageStage);
    px(ctx, cx - 12, groundY - 36, 6, 4, PALETTE.trunkMid);
    px(ctx, cx + 7, groundY - 37, 6, 4, PALETTE.trunkMid);

    const tint = BIOME_TREE_TINTS[biomeTint];
    const sh = tint?.shadow ?? '#2c6922';
    const c1 = tint?.c1 ?? '#42912b';
    const c2 = tint?.c2 ?? '#62b837';
    const c3 = tint?.c3 ?? '#8ee04e';
    const hi = tint?.hi ?? '#b5f56e';

    drawScallopedCluster(ctx, cx - 10, groundY - 46, 16, 14, PALETTE.outlineDark, sh, c1, c2);
    drawScallopedCluster(ctx, cx + 10, groundY - 46, 16, 14, PALETTE.outlineDark, sh, c1, c2);
    drawScallopedCluster(ctx, cx, groundY - 56, 20, 17, PALETTE.outlineDark, c1, c2, c3, hi);

    // 4-petal coral, sky-blue, and pink blossoms (Ref #5)
    const blooms: Array<[number, number, string]> = [
      [cx - 12, groundY - 62, '#6ec4ff'],
      [cx + 8, groundY - 66, '#ff8570'],
      [cx - 15, groundY - 44, '#6ec4ff'],
      [cx - 3, groundY - 50, '#ff8570'],
      [cx + 12, groundY - 54, '#6ec4ff'],
      [cx + 3, groundY - 43, '#ff6ec7'],
      [cx - 8, groundY - 56, '#ff6ec7'],
      [cx + 14, groundY - 45, '#ff8570'],
    ];
    for (const [bx, by, col] of blooms) {
      px(ctx, bx - 1.5, by, 4, 1.5, col);
      px(ctx, bx, by - 1.5, 1.5, 4, col);
      px(ctx, bx, by, 1.5, 1.5, '#fff5a8');
    }
    return canvas;
  }

  private makeOrganicTree(
    style: Exclude<TreeStyle, 'giant_canopy' | 'flowering'>,
    damageStage: number,
    variant: number,
    fruitColor?: string,
    biomeTint: BiomeId = 'NORMAL'
  ): SpriteCanvas {
    const isTall =
      style === 'jungle' ||
      style === 'pine' ||
      style === 'spruce' ||
      style === 'snow_pine' ||
      style === 'palm' ||
      style === 'cypress';
    const w = style === 'jungle' || style === 'baobab' || style === 'willow' || style === 'gnarled' ? 88 : 74;
    const h = isTall ? 112 : 96;
    const { canvas, ctx } = makeCanvas(w, h);
    const cx = Math.floor(w * 0.5);
    const groundY = h - 10;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, groundY + 1, style === 'jungle' ? 25 : 19, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const seasonalAutumn =
      this.currentSeason === 'AUTUMN' &&
      (style === 'oak' || style === 'birch' || style === 'gnarled' || style === 'willow');
    const seasonalWinter =
      this.currentSeason === 'WINTER' &&
      (style === 'oak' || style === 'birch' || style === 'pine' || style === 'spruce' || style === 'gnarled' || style === 'spiral' || style === 'cypress');

    const biomeOverride = BIOME_TREE_TINTS[biomeTint];

    if (style === 'birch') {
      drawFlaredTrunk(ctx, cx, groundY, 7, 36, '#96a1ab', PALETTE.birchBark, '#f5f8fa', damageStage);
      px(ctx, cx - 2, groundY - 26, 4, 2, PALETTE.birchBarkMark);
      px(ctx, cx, groundY - 17, 3, 2, PALETTE.birchBarkMark);
      px(ctx, cx - 3, groundY - 10, 3, 2, PALETTE.birchBarkMark);
    } else if (style === 'palm' || style === 'banana') {
      const lean = variant === 0 ? -3 : 3;
      for (let seg = 0; seg < 6; seg++) {
        const sy = groundY - 8 - seg * 8;
        const sx = cx + Math.round((seg / 5) * lean);
        px(ctx, sx - 4, sy, 8, 9, seg % 2 === 0 ? '#784c2b' : '#8f5d38');
        px(ctx, sx - 2, sy + 1, 3, 7, '#a87248');
      }
    } else if (style === 'gnarled') {
      drawFlaredTrunk(ctx, cx - 1, groundY, 13, 34, PALETTE.trunkDark, PALETTE.trunkMid, PALETTE.trunkLight, damageStage);
      px(ctx, cx + 4, groundY - 28, 12, 4, PALETTE.trunkDark);
      px(ctx, cx + 5, groundY - 27, 10, 2.5, PALETTE.trunkMid);
      px(ctx, cx - 11, groundY - 4, 6, 4, PALETTE.trunkDark);
      px(ctx, cx + 7, groundY - 4, 6, 4, PALETTE.trunkDark);
    } else if (style === 'baobab') {
      drawFlaredTrunk(ctx, cx, groundY, 16, 40, '#593b28', '#7d553c', '#9e6f52', damageStage);
    } else {
      drawFlaredTrunk(
        ctx,
        cx,
        groundY,
        style === 'jungle' ? 12 : 9,
        isTall ? 40 : 32,
        PALETTE.trunkDark,
        PALETTE.trunkMid,
        PALETTE.trunkLight,
        damageStage
      );
    }

    if (style === 'pine' || style === 'spruce' || style === 'snow_pine') {
      const dark = biomeOverride?.c1 ?? (style === 'spruce' ? PALETTE.blueSpruce1 : PALETTE.pine1);
      const mid = biomeOverride?.c2 ?? (style === 'spruce' ? PALETTE.blueSpruce2 : PALETTE.pine2);
      const light = biomeOverride?.c3 ?? (style === 'spruce' ? PALETTE.blueSpruce3 : PALETTE.pine3);
      const tiers = [
        { y: groundY - 38, rx: 24, ry: 11 },
        { y: groundY - 54, rx: 19, ry: 10 },
        { y: groundY - 70, rx: 14, ry: 9 },
        { y: groundY - 84, rx: 8, ry: 7 },
      ];
      for (let i = 0; i < tiers.length; i++) {
        if (damageStage >= 3 && i === 0) continue;
        const t = tiers[i];
        drawScallopedCluster(ctx, cx, t.y, t.rx, t.ry, PALETTE.outlineDark, dark, mid, light);
        if (style === 'snow_pine' || seasonalWinter || biomeOverride?.snowCap) {
          fillOval(ctx, cx - 2, t.y - t.ry * 0.45, t.rx * 0.65, t.ry * 0.35, PALETTE.snowLight, 0.5);
        }
      }
    } else if (style === 'spiral') {
      const sh = seasonalAutumn ? PALETTE.autumnShadow : biomeOverride?.shadow ?? PALETTE.oakShadow;
      const c1 = seasonalAutumn ? PALETTE.autumn1 : biomeOverride?.c1 ?? PALETTE.oakLeaves1;
      const c2 = seasonalAutumn ? PALETTE.autumn2 : biomeOverride?.c2 ?? PALETTE.oakLeaves2;
      const c3 = seasonalAutumn ? PALETTE.autumn3 : biomeOverride?.c3 ?? PALETTE.oakHighlight;
      for (let i = 0; i < 4; i++) {
        const sw = 12 - i * 2;
        const sx = cx + (i % 2 === 0 ? -3 : 3);
        const sy = groundY - 34 - i * 11;
        drawScallopedCluster(ctx, sx, sy, sw, 8, PALETTE.outlineDark, sh, c1, c2, c3);
        if (seasonalWinter || biomeOverride?.snowCap) fillOval(ctx, sx, sy - 3, sw * 0.75, 4, PALETTE.snowLight, 0.5);
      }
    } else if (style === 'cypress') {
      const sh = seasonalAutumn ? PALETTE.autumnShadow : biomeOverride?.shadow ?? PALETTE.pineShadow;
      const c1 = seasonalAutumn ? PALETTE.autumn1 : biomeOverride?.c1 ?? PALETTE.pine2;
      const c2 = seasonalAutumn ? PALETTE.autumn2 : biomeOverride?.c2 ?? PALETTE.pine3;
      drawScallopedCluster(ctx, cx, groundY - 40, 12, 16, PALETTE.outlineDark, sh, c1, c2);
      drawScallopedCluster(ctx, cx, groundY - 62, 9, 15, PALETTE.outlineDark, sh, c1, c2);
      drawScallopedCluster(ctx, cx, groundY - 82, 5.5, 11, PALETTE.outlineDark, sh, c1, c2);
      if (seasonalWinter || biomeOverride?.snowCap) fillOval(ctx, cx, groundY - 84, 5, 7, PALETTE.snowLight, 0.5);
    } else if (style === 'palm' || style === 'banana') {
      const topY = groundY - 54;
      const topX = cx + (variant === 0 ? -3 : 3);
      const frondLeaf = style === 'banana' ? PALETTE.jungleLeaves3 : PALETTE.oakLeaves2;
      const frondHi = style === 'banana' ? PALETTE.jungleHighlight : PALETTE.oakHighlight;
      for (let a = 0; a < 6; a++) {
        const angle = (a / 6) * Math.PI * 2 + 0.3;
        for (let r = 4; r <= 26; r += 3) {
          const fx = topX + Math.cos(angle) * r;
          const fy = topY + Math.sin(angle) * (r * 0.52) + r * r * 0.015;
          px(ctx, fx - 2, fy - 1, 5, 3, r < 15 ? frondHi : frondLeaf);
        }
      }
      if (fruitColor) {
        px(ctx, topX - 4, topY + 2, 4, 4, fruitColor);
        px(ctx, topX + 1, topY + 3, 4, 4, fruitColor);
      }
    } else if (style === 'baobab') {
      const ty = groundY - 46;
      const b1 = biomeOverride?.c1 ?? PALETTE.baobab1;
      const b2 = biomeOverride?.c2 ?? PALETTE.baobab2;
      const b3 = biomeOverride?.c3 ?? PALETTE.baobab3;
      drawScallopedCluster(ctx, cx - 12, ty + 2, 16, 9, PALETTE.outlineDark, b1, b2, b3);
      drawScallopedCluster(ctx, cx + 13, ty + 1, 15, 9, PALETTE.outlineDark, b1, b2, b3);
      drawScallopedCluster(ctx, cx, ty - 7, 22, 11, PALETTE.outlineDark, b1, b2, b3);
    } else if (style === 'willow') {
      const ty = groundY - 46;
      const w1 = seasonalAutumn ? PALETTE.autumn1 : biomeOverride?.c1 ?? PALETTE.willow1;
      const w2 = seasonalAutumn ? PALETTE.autumn2 : biomeOverride?.c2 ?? PALETTE.willow2;
      const w3 = seasonalAutumn ? PALETTE.autumn3 : biomeOverride?.c3 ?? PALETTE.willow3;
      drawScallopedCluster(ctx, cx, ty, 28, 17, PALETTE.outlineDark, w1, w2, w3);
      for (let i = -3; i <= 3; i++) {
        px(ctx, cx + i * 7, ty + 6, 3, 24 - Math.abs(i) * 2, w1);
        px(ctx, cx + i * 7 + 1, ty + 8, 2, 20 - Math.abs(i) * 2, w2);
      }
    } else {
      const sh = seasonalAutumn
        ? PALETTE.autumnShadow
        : style === 'sakura'
          ? PALETTE.sakuraShadow
          : style === 'autumn'
            ? PALETTE.autumnShadow
            : biomeOverride?.shadow ??
              (style === 'jungle'
                ? PALETTE.jungleShadow
                : style === 'birch'
                  ? PALETTE.birchShadow
                  : PALETTE.oakShadow);
      const c1 = seasonalAutumn
        ? PALETTE.autumn1
        : style === 'sakura'
          ? PALETTE.sakura1
          : style === 'autumn'
            ? PALETTE.autumn1
            : biomeOverride?.c1 ??
              (style === 'jungle'
                ? PALETTE.jungleLeaves1
                : style === 'birch'
                  ? PALETTE.birchLeaves1
                  : PALETTE.oakLeaves1);
      const c2 = seasonalAutumn
        ? PALETTE.autumn2
        : style === 'sakura'
          ? PALETTE.sakura2
          : style === 'autumn'
            ? PALETTE.autumn2
            : biomeOverride?.c2 ??
              (style === 'jungle'
                ? PALETTE.jungleLeaves2
                : style === 'birch'
                  ? PALETTE.birchLeaves2
                  : PALETTE.oakLeaves2);
      const c3 = seasonalAutumn
        ? PALETTE.autumn3
        : style === 'sakura'
          ? PALETTE.sakura3
          : style === 'autumn'
            ? PALETTE.autumn3
            : biomeOverride?.c3 ??
              (style === 'jungle'
                ? PALETTE.jungleLeaves3
                : style === 'birch'
                  ? PALETTE.birchLeaves3
                  : PALETTE.oakLeaves3);
      const hi = seasonalAutumn
        ? '#ffd478'
        : style === 'sakura'
          ? PALETTE.sakuraLight
          : style === 'autumn'
            ? '#ffb547'
            : biomeOverride?.hi ??
              (style === 'jungle' ? PALETTE.jungleHighlight : PALETTE.oakHighlight);

      const baseY = style === 'jungle' ? groundY - 50 : groundY - 42;
      const spread = style === 'jungle' ? 16 : 12;
      const lobeOffset = variant === 0 ? -1 : 1;

      drawScallopedCluster(ctx, cx - spread, baseY + 6, 15, 13, PALETTE.outlineDark, sh, c1, c2);
      drawScallopedCluster(ctx, cx + spread, baseY + 6, 15, 13, PALETTE.outlineDark, sh, c1, c2);
      drawScallopedCluster(ctx, cx + lobeOffset * 4, baseY - 2, 18, 16, PALETTE.outlineDark, c1, c2, c3, hi);
      drawScallopedCluster(ctx, cx - 5 * lobeOffset, baseY - 12, 14, 12, PALETTE.outlineDark, c1, c2, c3, hi);

      if (seasonalWinter || biomeOverride?.snowCap) {
        fillOval(ctx, cx - 2, baseY - 14, 12, 7, PALETTE.snowLight, 0.5);
        fillOval(ctx, cx - 10, baseY + 1, 7, 4, PALETTE.snowBase, 0.5);
      }

      if (style === 'birch') {
        px(ctx, cx - 4, baseY - 4, 2, 7, PALETTE.birchBark);
        px(ctx, cx + 3, baseY - 2, 2, 5, PALETTE.birchBarkShadow);
      }

      if (style === 'jungle') {
        px(ctx, cx - 18, baseY + 14, 2, 14, PALETTE.jungleLeaves2);
        px(ctx, cx + 16, baseY + 13, 2, 16, PALETTE.jungleLeaves1);
      }

      if (style === 'autumn') {
        // Falling crisp orange leaves around crimson maple (Ref #3)
        px(ctx, cx - 18, groundY - 22, 2.5, 2, PALETTE.autumn2);
        px(ctx, cx + 16, groundY - 18, 2.5, 2, PALETTE.autumn1);
        px(ctx, cx - 12, groundY - 10, 2, 2, PALETTE.autumn3);
        px(ctx, cx + 11, groundY - 6, 2, 2, PALETTE.autumn2);
      }

      if (damageStage >= 2) {
        ctx.clearRect(cx + 8, baseY - 8, 9, 9);
      }
    }

    if (fruitColor && style !== 'palm' && style !== 'banana') {
      const cy = groundY - 42;
      const spots = [
        [cx - 12, cy + 2],
        [cx + 6, cy - 3],
        [cx - 2, cy + 5],
        [cx + 11, cy + 4],
      ];
      for (const [fx, fy] of spots) {
        px(ctx, fx, fy, 4, 4, fruitColor);
        px(ctx, fx + 1, fy, 2, 1, '#fff3b8');
      }
      if (fruitColor === PALETTE.orangeBright) {
        // Green starlight leaf sparkles from Ref #1 orange tree
        px(ctx, cx - 22, cy - 16, 4, 1.5, '#66d63b');
        px(ctx, cx - 20.5, cy - 17.5, 1.5, 4.5, '#66d63b');
        px(ctx, cx + 20, groundY - 16, 4, 1.5, '#66d63b');
        px(ctx, cx + 21.5, groundY - 17.5, 1.5, 4.5, '#66d63b');
      }
      px(ctx, cx - 10, groundY - 2, 3, 2.5, fruitColor);
      px(ctx, cx + 8, groundY - 1, 3, 2.5, fruitColor);
    }

    if (seasonalAutumn || style === 'autumn') {
      px(ctx, cx - 9, groundY - 1, 3, 2, PALETTE.autumn2);
      px(ctx, cx + 7, groundY, 3, 2, PALETTE.autumn3);
    }

    return canvas;
  }

  private makeMushroomStump(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(56, 72);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(28, 63, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    drawFlaredTrunk(ctx, 28, 63, 12, 13, PALETTE.trunkDark, PALETTE.trunkMid, PALETTE.trunkLight, 0);
    fillOval(ctx, 28, 50, 6.5, 3.2, '#deb67e');
    fillOval(ctx, 28, 50, 4, 2, '#ba8e56');
    px(ctx, 18, 58, 3, 3, '#fff0dc');
    px(ctx, 17, 56, 5, 3, '#d94c38');
    px(ctx, 35, 59, 2, 3, '#fff0dc');
    px(ctx, 34, 57, 4, 2, '#eb7a34');
    return canvas;
  }

  private makeLowFoodPlant(fruitColor: string, woodyStem: boolean, ready: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 44);
    fillOval(ctx, 22, 36, 13, 5, 'rgba(0,0,0,0.24)', 0.5);
    if (woodyStem) {
      px(ctx, 20, 22, 4, 14, PALETTE.trunkDark);
      drawScallopedCluster(ctx, 22, 17, 12, 10, PALETTE.outlineDark, PALETTE.oakLeaves1, PALETTE.oakLeaves2, PALETTE.oakHighlight);
    } else {
      px(ctx, 14, 18, 3, 16, '#387d32');
      px(ctx, 21, 14, 3, 20, '#4ca33e');
      px(ctx, 27, 19, 3, 15, '#387d32');
      fillOval(ctx, 22, 23, 11, 7, '#4ca33e', 0.5);
      fillOval(ctx, 20, 20, 7, 5, '#7ad654', 0.5);
    }
    if (ready) {
      px(ctx, 14, 15, 3.5, 3.5, fruitColor);
      px(ctx, 24, 13, 3.5, 3.5, fruitColor);
      px(ctx, 19, 21, 3.5, 3.5, fruitColor);
      px(ctx, 27, 19, 3.5, 3.5, fruitColor);
    }
    return canvas;
  }

  private makeAgavePlant(blooming: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 40);
    fillOval(ctx, 20, 33, 12, 4.5, 'rgba(0,0,0,0.24)', 0.5);
    for (let i = -3; i <= 3; i++) {
      px(ctx, 19 + i * 3, 18 + Math.abs(i) * 2, 3, 15 - Math.abs(i) * 2, i % 2 === 0 ? '#5c946b' : '#7bbd8c');
    }
    if (blooming) {
      px(ctx, 18, 12, 4, 5, '#eb4d68');
    }
    return canvas;
  }

  private makeFrostFern(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(38, 36);
    px(ctx, 10, 15, 3, 13, '#69b8d9');
    px(ctx, 17, 11, 3, 17, '#99e0ff');
    px(ctx, 24, 15, 3, 13, '#69b8d9');
    px(ctx, 14, 13, 2, 2, '#ffffff');
    px(ctx, 21, 14, 2, 2, '#ffffff');
    return canvas;
  }

  private makeGlowMushroom(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 38);
    fillOval(ctx, 20, 30, 11, 4.5, 'rgba(85, 240, 225, 0.28)', 0.5);
    px(ctx, 17, 20, 5, 11, '#a6fff4');
    px(ctx, 12, 13, 15, 8, '#28b5a8');
    px(ctx, 14, 11, 11, 6, '#5cf5e6');
    px(ctx, 16, 14, 2, 2, '#ffffff');
    px(ctx, 22, 13, 2, 2, '#ffffff');
    return canvas;
  }

  private makeScallopedBush(hasBerries: boolean, hasCotton: boolean, hasFlowers: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 42);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(22, 34, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const autumn = this.currentSeason === 'AUTUMN';
    const winter = this.currentSeason === 'WINTER';
    const sh = autumn ? PALETTE.autumnShadow : PALETTE.oakShadow;
    const c1 = autumn ? PALETTE.autumn1 : PALETTE.oakLeaves1;
    const c2 = autumn ? PALETTE.autumn2 : PALETTE.oakLeaves2;
    const c3 = autumn ? PALETTE.autumn3 : PALETTE.oakLeaves3;

    drawScallopedCluster(ctx, 16, 23, 9, 8, PALETTE.outlineDark, sh, c1, c2);
    drawScallopedCluster(ctx, 28, 23, 9, 8, PALETTE.outlineDark, sh, c1, c2);
    drawScallopedCluster(ctx, 22, 19, 10, 9, PALETTE.outlineDark, c1, c2, c3);

    if (winter) {
      fillOval(ctx, 22, 14, 8, 4, PALETTE.snowLight, 0.5);
    } else if (hasBerries) {
      px(ctx, 14, 19, 3, 3, PALETTE.berryRed);
      px(ctx, 24, 16, 3, 3, PALETTE.berryBright);
      px(ctx, 28, 22, 3, 3, PALETTE.berryRed);
      px(ctx, 19, 24, 3, 3, PALETTE.berryBright);
    } else if (hasFlowers) {
      px(ctx, 14, 18, 3, 3, '#ff73b3');
      px(ctx, 23, 15, 3, 3, '#ffe04d');
      px(ctx, 27, 21, 3, 3, '#ff73b3');
      px(ctx, 19, 23, 3, 3, '#ffe04d');
    } else if (hasCotton) {
      px(ctx, 14, 17, 4, 4, '#ffffff');
      px(ctx, 24, 15, 4, 4, '#fffaf2');
      px(ctx, 20, 22, 4, 4, '#ffffff');
    }
    return canvas;
  }

  private makeSubmergedBoulder(damageStage: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(52, 46);
    ctx.strokeStyle = PALETTE.waterCausticBright;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(26, 33, 18, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    px(ctx, 11, 20, 30, 14, '#294861');
    px(ctx, 12, 17, 27, 15, '#8c725e');
    px(ctx, 15, 14, 18, 10, '#bfa184');
    px(ctx, 17, 14, 10, 4, '#dfc4a6');
    px(ctx, 16, 15, 5, 3, PALETTE.oakLeaves2);
    px(ctx, 29, 17, 4, 3, PALETTE.oakHighlight);
    px(ctx, 12, 23, 1.5, 10, '#4bb846');
    px(ctx, 36, 22, 1.5, 11, '#68d656');
    if (damageStage >= 2) px(ctx, 23, 17, 2, 10, '#29333d');
    return canvas;
  }

  private makeMossyRock(
    dark: string,
    mid: string,
    light: string,
    mossy: boolean,
    snowCap: boolean,
    oreColor: string | undefined,
    damageStage = 0
  ): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(48, 44);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(24, 36, 15, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 9, 18, 30, 17, PALETTE.outlineDark);
    px(ctx, 10, 17, 28, 17, dark);
    px(ctx, 13, 12, 21, 18, mid);
    px(ctx, 15, 13, 13, 8, snowCap ? PALETTE.snowLight : light);

    if (mossy) {
      px(ctx, 13, 12, 10, 4, PALETTE.oakLeaves2);
      px(ctx, 15, 12, 6, 2, PALETTE.oakHighlight);
    }
    if (snowCap) {
      px(ctx, 13, 12, 20, 4, PALETTE.snowLight);
    }
    if (oreColor) {
      px(ctx, 16, 19, 4, 4, oreColor);
      px(ctx, 25, 16, 5, 4, oreColor);
      px(ctx, 22, 24, 4, 3, oreColor);
      px(ctx, 26, 16, 2, 2, '#fff5bd');
    }

    if (damageStage >= 1) px(ctx, 19, 18, 2, 9, '#23282e');
    if (damageStage >= 2) px(ctx, 27, 15, 2, 11, '#23282e');
    if (damageStage >= 3) ctx.clearRect(24, 12, 9, 7);
    return canvas;
  }

  private makePebbles(color: string): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 40);
    px(ctx, 15, 29, 5, 3, color);
    px(ctx, 23, 31, 4, 3, color);
    return canvas;
  }

  /**
   * 9 distinct tall grass blade silhouettes inspired by Ref #7
   */
  private makeTallGrass(fern: boolean, variant = 0): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(36, 36);
    const cDark = fern ? PALETTE.jungleLeaves1 : '#22591e';
    const cMid = fern ? PALETTE.jungleLeaves2 : '#468a2b';
    const cLight = fern ? PALETTE.jungleLeaves3 : '#80c942';
    const v = ((variant % 9) + 9) % 9;

    const baseBlades: Array<[number, number, number]> = [
      [8 + (v % 3), 14 + (v % 2), 14],
      [13, 10 + (v % 3), 18],
      [18 + ((v + 1) % 2), 9, 19],
      [23 - (v % 2), 12 + (v % 4), 16],
      [26, 16 - (v % 3), 12],
    ];
    for (let i = 0; i < baseBlades.length; i++) {
      const [bx, by, bh] = baseBlades[i];
      const lean = ((v + i) % 3) - 1;
      px(ctx, bx, by + bh * 0.5, 2.5, bh * 0.5, cDark);
      px(ctx, bx + lean * 0.8, by + bh * 0.25, 2, bh * 0.45, cMid);
      px(ctx, bx + lean * 1.6, by, 1.5, bh * 0.35, cLight);
    }
    if (fern) {
      px(ctx, 7, 16, 5, 2, cLight);
      px(ctx, 24, 15, 5, 2, cLight);
    }
    return canvas;
  }

  private makeHerbPatch(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(36, 34);
    px(ctx, 11, 18, 14, 8, PALETTE.oakLeaves1);
    px(ctx, 13, 14, 4, 10, '#55d47a');
    px(ctx, 19, 12, 4, 12, '#73ed99');
    px(ctx, 15, 11, 2, 2, '#d8fff0');
    return canvas;
  }

  private makeVineCluster(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 42);
    px(ctx, 12, 12, 3, 22, PALETTE.jungleLeaves1);
    px(ctx, 18, 10, 3, 24, PALETTE.jungleLeaves2);
    px(ctx, 24, 14, 3, 20, PALETTE.jungleLeaves3);
    px(ctx, 10, 18, 18, 3, PALETTE.jungleHighlight);
    return canvas;
  }

  private makeMushroomSpecies(kind: 'bolete' | 'agaric' | 'chanterelle', variant: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 38);
    const count = variant === 0 ? 3 : 2;
    const drawMush = (mx: number, my: number, sz: number) => {
      if (kind === 'bolete') {
        px(ctx, mx - 1.5 * sz, my - 3 * sz, 3 * sz, 4 * sz, PALETTE.boleteStem);
        px(ctx, mx - 4 * sz, my - 6.5 * sz, 8 * sz, 4 * sz, PALETTE.boleteCapDark);
        px(ctx, mx - 3 * sz, my - 7.5 * sz, 6 * sz, 3 * sz, PALETTE.boleteCapMid);
      } else if (kind === 'agaric') {
        px(ctx, mx - 1.5 * sz, my - 3.5 * sz, 3 * sz, 4.5 * sz, PALETTE.agaricStem);
        px(ctx, mx - 4 * sz, my - 7 * sz, 8 * sz, 4 * sz, PALETTE.agaricCapRed);
        px(ctx, mx - 2.5 * sz, my - 8 * sz, 5 * sz, 2 * sz, PALETTE.agaricCapRed);
        px(ctx, mx - 2 * sz, my - 6.5 * sz, 1.5, 1.5, '#ffffff');
        px(ctx, mx + 1 * sz, my - 6 * sz, 1.5, 1.5, '#ffffff');
      } else {
        px(ctx, mx - 1 * sz, my - 3 * sz, 2.5 * sz, 4 * sz, PALETTE.chanterelleGold);
        px(ctx, mx - 3.5 * sz, my - 6 * sz, 7 * sz, 3 * sz, PALETTE.chanterelleGold);
        px(ctx, mx - 4.5 * sz, my - 7 * sz, 9 * sz, 2 * sz, PALETTE.chanterelleLight);
      }
    };
    drawMush(19, 28, 1.15);
    drawMush(12, 30, 0.85);
    if (count === 3) drawMush(27, 29, 0.9);
    return canvas;
  }

  private makeHollowLog(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(46, 36);
    px(ctx, 9, 20, 28, 10, PALETTE.trunkDark);
    px(ctx, 11, 19, 24, 6, PALETTE.trunkMid);
    px(ctx, 33, 21, 4, 7, '#1d140e');
    px(ctx, 15, 18, 8, 3, PALETTE.oakLeaves2);
    return canvas;
  }

  private makeLilyPadNode(lotus: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(38, 34);
    fillOval(ctx, 19, 21, 9.5, 5, '#2b6e32', 0.5);
    fillOval(ctx, 18, 20, 7.5, 4, '#4eb84b', 0.5);
    px(ctx, 23, 19, 3, 2, PALETTE.shallowWater);
    if (lotus) {
      px(ctx, 16, 13, 6, 5, '#ff8cb8');
      px(ctx, 17, 11, 4, 4, '#ffd9ec');
      px(ctx, 18, 13, 2, 2, '#fff59c');
    } else {
      px(ctx, 20, 15, 4, 4, '#ff9ec2');
      px(ctx, 21, 14, 2, 2, '#fff5a8');
    }
    return canvas;
  }

  private makeReedsNode(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(36, 44);
    px(ctx, 12, 16, 2, 20, '#3e733b');
    px(ctx, 18, 12, 2, 24, '#4e8a47');
    px(ctx, 24, 18, 2, 18, '#3e733b');
    px(ctx, 11, 12, 4, 6, '#75472a');
    px(ctx, 17, 8, 4, 6, '#75472a');
    return canvas;
  }

  private makeCactus(damageStage = 0): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 56);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(20, 49, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 16, 14, 8, 34, PALETTE.cactusDark);
    px(ctx, 18, 14, 4, 34, PALETTE.cactusLight);
    if (damageStage < 2) {
      px(ctx, 8, 22, 8, 5, PALETTE.cactusBase);
      px(ctx, 8, 16, 5, 8, PALETTE.cactusLight);
    }
    if (damageStage < 1) {
      px(ctx, 24, 26, 8, 5, PALETTE.cactusBase);
      px(ctx, 27, 19, 5, 9, PALETTE.cactusBase);
    }
    px(ctx, 17, 10, 6, 4, PALETTE.cactusFlower);
    return canvas;
  }

  private makeDesertBloom(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(34, 32);
    px(ctx, 11, 18, 12, 8, PALETTE.cactusDark);
    px(ctx, 14, 13, 6, 8, PALETTE.cactusLight);
    px(ctx, 15, 9, 4, 4, '#ffd15c');
    return canvas;
  }

  private makeIceCrystal(damageStage = 0): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 52);
    ctx.fillStyle = 'rgba(80,210,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(22, 44, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 18, 12, 8, 30, PALETTE.iceCrystalDark);
    px(ctx, 20, 10, 4, 30, PALETTE.iceCrystalMid);
    px(ctx, 21, 12, 2, 16, PALETTE.iceCrystalLight);

    if (damageStage < 2) px(ctx, 11, 24, 6, 18, PALETTE.iceCrystalMid);
    if (damageStage < 1) {
      px(ctx, 27, 21, 6, 21, PALETTE.iceCrystalDark);
      px(ctx, 28, 21, 3, 14, PALETTE.iceCrystalLight);
    }
    return canvas;
  }

  private buildStructureSprites(): void {
    for (let f = 0; f < 4; f++) {
      this.structureCache.set(`campfire_on_${f}`, this.makeCampfire(true, f));
    }
    this.structureCache.set('campfire_off', this.makeCampfire(false, 0));
    this.structureCache.set('furnace_on_0', this.makeFurnace(true, 0));
    this.structureCache.set('furnace_on_1', this.makeFurnace(true, 1));
    this.structureCache.set('furnace_off', this.makeFurnace(false, 0));
    this.structureCache.set('anvil', this.makeAnvil());
    this.structureCache.set('loom', this.makeLoom());
    this.structureCache.set('carpenter', this.makeCarpenter());
    this.structureCache.set('windmill', this.makeWindmill());
    this.structureCache.set('rain_barrel', this.makeRainBarrel());
    this.structureCache.set('composter', this.makeComposter());
    this.structureCache.set('waystone', this.makeWaystone());
    this.structureCache.set('wardrobe', this.makeWardrobe());
    this.structureCache.set('signpost', this.makeSignpost());
    this.structureCache.set('fence', this.makeFence());
    this.structureCache.set('dock', this.makeDockTile());
    this.structureCache.set('beacon_on', this.makeBeacon(true));
    this.structureCache.set('beacon_off', this.makeBeacon(false));
    this.structureCache.set('shelter', this.makeShelter());
    this.structureCache.set('tent', this.makeTent());
    this.structureCache.set('cottage_on', this.makeVillageHouse(true, true));
    this.structureCache.set('cottage_off', this.makeVillageHouse(false, true));
    this.structureCache.set('village_house_on', this.makeVillageHouse(true, false));
    this.structureCache.set('village_house_off', this.makeVillageHouse(false, false));
    this.structureCache.set('village_stall', this.makeVillageStall());
    this.structureCache.set('village_well', this.makeVillageWell());
    this.structureCache.set('chest', this.makeChest());
    this.structureCache.set('workbench', this.makeWorkbench());
    this.structureCache.set('wall', this.makeWall());
    this.structureCache.set('stone_wall', this.makeStoneWall());
    this.structureCache.set('floor', this.makeFloor());
    this.structureCache.set('stone_bridge', this.makeStoneBridgeTile());
    this.structureCache.set('lantern_on', this.makeLantern(true));
    this.structureCache.set('lantern_off', this.makeLantern(false));

    this.structureCache.set('koi_pond', this.makeKoiPond());
    this.structureCache.set('stone_statue', this.makeStoneStatue());
    this.structureCache.set('stone_lantern_on', this.makeStoneLantern(true));
    this.structureCache.set('stone_lantern_off', this.makeStoneLantern(false));
    this.structureCache.set('ruined_pillar', this.makeRuinedPillar());
    this.structureCache.set('wooden_crate', this.makeWoodenCrate());
    this.structureCache.set('clay_pot', this.makeClayPot());
    this.structureCache.set('chicken_coop', this.makeChickenCoop());
    this.structureCache.set('livestock_barn', this.makeLivestockBarn());
    this.structureCache.set('beehive', this.makeBeehive());
    this.structureCache.set('birdhouse', this.makeBirdhouse());
    this.structureCache.set('scarecrow', this.makeScarecrow());
    this.structureCache.set('gazebo', this.makeGazebo());

    // Furniture & Watchtower
    this.structureCache.set('bench', buildFurnitureSprite('bench'));
    this.structureCache.set('chair', buildFurnitureSprite('chair'));
    this.structureCache.set('bookshelf', buildFurnitureSprite('bookshelf'));
    this.structureCache.set('watchtower', buildFurnitureSprite('watchtower'));

    // 20 Custom Chest Variants (closed + open)
    for (let i = 0; i < 20; i++) {
      this.structureCache.set(`custom_chest_${i}_closed`, buildCustomChestSprite(i, false));
      this.structureCache.set(`custom_chest_${i}_open`, buildCustomChestSprite(i, true));
    }

    // All 10 Farming Crops
    const crops: CropKind[] = [
      'berry', 'wheat', 'carrot', 'pumpkin', 'cotton',
      'tomato', 'corn', 'potato', 'strawberry', 'chili',
    ];
    for (const c of crops) {
      this.structureCache.set(`farm_${c}_growing`, buildFarmCropSprite(c, false));
      this.structureCache.set(`farm_${c}_ripe`, buildFarmCropSprite(c, true));
    }
  }

  private makeKoiPond(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(96, 68);
    fillOval(ctx, 48, 36, 42, 24, PALETTE.outlineDark, 0.5);
    fillOval(ctx, 48, 35, 40, 22, PALETTE.koiWoodDark, 0.5);
    fillOval(ctx, 48, 34, 38, 20.5, PALETTE.koiWoodMid, 0.5);
    fillOval(ctx, 48, 33, 35, 18.5, PALETTE.koiWoodLight, 0.5);

    px(ctx, 25, 19, 2, 5, PALETTE.koiWoodDark);
    px(ctx, 69, 19, 2, 5, PALETTE.koiWoodDark);
    px(ctx, 25, 46, 2, 5, PALETTE.koiWoodDark);
    px(ctx, 69, 46, 2, 5, PALETTE.koiWoodDark);

    fillOval(ctx, 48, 35, 31, 15.5, '#123d3b', 0.5);
    fillOval(ctx, 48, 36, 30, 14.5, PALETTE.koiWaterDeep, 0.5);
    fillOval(ctx, 48, 36.5, 25, 11.5, PALETTE.koiWaterMid, 0.5);

    fillOval(ctx, 32, 34, 5, 3, '#224f4e', 0.5);
    fillOval(ctx, 62, 41, 6, 3, '#1a4241', 0.5);
    px(ctx, 33, 25, 1.5, 9, '#497d42');
    px(ctx, 36, 24, 1.5, 10, '#5a9451');
    px(ctx, 64, 35, 1.5, 9, '#497d42');

    fillOval(ctx, 60, 29, 5, 2.8, '#5eb53d', 0.5);
    px(ctx, 62, 28, 2, 1.5, PALETTE.koiWaterMid);
    fillOval(ctx, 31, 41, 4.5, 2.5, '#6ec44a', 0.5);
    px(ctx, 42, 26, 10, 1, PALETTE.waterCausticSoft);
    px(ctx, 38, 28, 6, 1, PALETTE.waterCausticBright);
    return canvas;
  }

  private makeStoneStatue(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(56, 76);
    fillOval(ctx, 28, 66, 15, 7, 'rgba(0,0,0,0.32)', 0.5);
    px(ctx, 15, 53, 26, 11, PALETTE.statueOutline);
    px(ctx, 16, 54, 24, 9, PALETTE.ashlarMid);
    px(ctx, 17, 52, 22, 4, PALETTE.ashlarLight);
    px(ctx, 29, 54, 11, 9, PALETTE.ashlarDark);

    px(ctx, 20, 24, 16, 30, PALETTE.statueOutline);
    px(ctx, 21, 25, 14, 28, PALETTE.ashlarMid);
    px(ctx, 22, 25, 6, 28, PALETTE.ashlarLight);
    px(ctx, 29, 25, 6, 28, PALETTE.ashlarDark);

    fillOval(ctx, 28, 21, 8, 9, PALETTE.statueOutline, 0.5);
    fillOval(ctx, 28, 21, 7, 8, PALETTE.ashlarLight, 0.5);
    px(ctx, 24, 18, 8, 7, PALETTE.ashlarMid);
    px(ctx, 25, 20, 6, 5, '#d8dce3');
    px(ctx, 26, 22, 1.5, 1, PALETTE.statueOutline);
    px(ctx, 29.5, 22, 1.5, 1, PALETTE.statueOutline);
    px(ctx, 26.5, 31, 3, 5, PALETTE.ashlarLight);
    return canvas;
  }

  private makeStoneLantern(lit: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 58);
    fillOval(ctx, 22, 51, 11, 5, 'rgba(0,0,0,0.28)', 0.5);
    px(ctx, 14, 42, 16, 8, PALETTE.statueOutline);
    px(ctx, 15, 43, 14, 6, PALETTE.ashlarDark);
    px(ctx, 18, 30, 8, 13, PALETTE.ashlarMid);
    px(ctx, 15, 21, 14, 10, PALETTE.statueOutline);
    px(ctx, 16, 22, 12, 8, PALETTE.ashlarLight);
    px(ctx, 19, 24, 6, 5, lit ? PALETTE.flameMid : '#333b42');
    if (lit) px(ctx, 20.5, 25, 3, 3, PALETTE.flameCore);
    px(ctx, 11, 17, 22, 5, PALETTE.statueOutline);
    px(ctx, 12, 18, 20, 3, PALETTE.ashlarLight);
    px(ctx, 15, 14, 14, 4, PALETTE.ashlarMid);
    px(ctx, 20, 11, 4, 3, PALETTE.ashlarLight);
    return canvas;
  }

  private makeStoneWall(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(48, 56);
    px(ctx, 6, 16, 36, 34, PALETTE.statueOutline);
    px(ctx, 7, 17, 34, 32, PALETTE.ashlarMid);
    px(ctx, 6, 14, 36, 5, PALETTE.ashlarLight);
    px(ctx, 7, 25, 34, 1, PALETTE.ashlarDeep);
    px(ctx, 7, 33, 34, 1, PALETTE.ashlarDeep);
    px(ctx, 7, 41, 34, 1, PALETTE.ashlarDeep);
    px(ctx, 19, 17, 1, 8, PALETTE.ashlarDeep);
    px(ctx, 29, 26, 1, 7, PALETTE.ashlarDeep);
    px(ctx, 14, 34, 1, 7, PALETTE.ashlarDeep);
    px(ctx, 12, 19, 4, 12, PALETTE.oakLeaves2);
    px(ctx, 14, 24, 5, 4, PALETTE.oakLeaves3);
    return canvas;
  }

  private makeStoneBridgeTile(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 10);
    isoDiamond(ctx, PALETTE.shallowWater, '#1b4163', '#15344f', 'rgba(255,255,255,0.12)', 4);
    isoDiamond(ctx, PALETTE.ashlarMid, PALETTE.ashlarDark, PALETTE.ashlarDeep, PALETTE.ashlarLight, 4);
    for (let i = -2; i <= 2; i++) {
      px(ctx, 20 + i * 5, 12 + (i % 2) * 3, 14, 2, PALETTE.ashlarLight);
      px(ctx, 20 + i * 5, 14 + (i % 2) * 3, 14, 1, PALETTE.ashlarDeep);
    }
    return canvas;
  }

  private makeRuinedPillar(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 72);
    fillOval(ctx, 22, 63, 12, 5, 'rgba(0,0,0,0.28)', 0.5);
    px(ctx, 13, 52, 18, 10, PALETTE.statueOutline);
    px(ctx, 14, 53, 16, 8, PALETTE.ashlarDark);
    px(ctx, 15, 22, 14, 31, PALETTE.statueOutline);
    px(ctx, 16, 23, 12, 29, PALETTE.ashlarMid);
    px(ctx, 16, 23, 5, 29, PALETTE.ashlarLight);
    px(ctx, 16, 33, 12, 1, PALETTE.ashlarDeep);
    px(ctx, 16, 43, 12, 1, PALETTE.ashlarDeep);
    px(ctx, 22, 18, 7, 5, PALETTE.ashlarLight);
    px(ctx, 17, 22, 5, 3, PALETTE.oakLeaves2);
    return canvas;
  }

  private makeWoodenCrate(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(38, 38);
    px(ctx, 8, 12, 22, 20, PALETTE.trunkDark);
    px(ctx, 9, 13, 20, 18, PALETTE.woodBridge);
    px(ctx, 9, 13, 20, 3, PALETTE.woodBridgeLight);
    px(ctx, 11, 16, 16, 12, PALETTE.woodBridgeDark);
    for (let i = 0; i < 12; i++) {
      px(ctx, 11 + i * 1.2, 16 + i, 2.5, 2, PALETTE.woodBridgeLight);
      px(ctx, 25 - i * 1.2, 16 + i, 2.5, 2, PALETTE.woodBridge);
    }
    return canvas;
  }

  private makeClayPot(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(32, 36);
    fillOval(ctx, 16, 29, 7, 3, 'rgba(0,0,0,0.25)', 0.5);
    fillOval(ctx, 16, 22, 7.5, 8.5, PALETTE.statueOutline, 0.5);
    fillOval(ctx, 16, 22, 6.5, 7.5, PALETTE.clayTone, 0.5);
    fillOval(ctx, 14, 20, 3.5, 4.5, '#cf9174', 0.5);
    px(ctx, 12, 11, 8, 3, '#b87658');
    px(ctx, 13, 12, 6, 1.5, '#472a1d');
    return canvas;
  }

  private makeChickenCoop(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(64, 62);
    fillOval(ctx, 32, 54, 22, 9, 'rgba(0,0,0,0.26)', 0.5);
    px(ctx, 14, 28, 36, 24, PALETTE.trunkDark);
    px(ctx, 16, 30, 32, 20, PALETTE.woodBridgeLight);
    px(ctx, 11, 18, 42, 14, PALETTE.villageRoof);
    px(ctx, 13, 16, 38, 6, PALETTE.villageRoofLight);
    px(ctx, 25, 36, 14, 14, '#241812');
    px(ctx, 14, 46, 36, 5, '#e8cf79');
    return canvas;
  }

  private makeLivestockBarn(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(104, 102);
    fillOval(ctx, 52, 92, 40, 14, 'rgba(0,0,0,0.32)', 0.5);
    px(ctx, 16, 44, 72, 46, '#b84032');
    px(ctx, 60, 44, 28, 46, '#8c2b20');
    px(ctx, 16, 44, 4, 46, '#f2ede2');
    px(ctx, 84, 44, 4, 46, '#f2ede2');
    px(ctx, 34, 58, 22, 32, '#5e3820');
    px(ctx, 36, 60, 18, 28, '#7a4b2c');
    ctx.fillStyle = PALETTE.ashlarDark;
    ctx.beginPath();
    ctx.moveTo(52, 10);
    ctx.lineTo(94, 46);
    ctx.lineTo(10, 46);
    ctx.closePath();
    ctx.fill();
    px(ctx, 44, 26, 16, 12, '#e8cf79');
    return canvas;
  }

  private makeBeehive(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 44);
    fillOval(ctx, 20, 37, 10, 4.5, 'rgba(0,0,0,0.24)', 0.5);
    px(ctx, 18, 30, 4, 7, PALETTE.trunkDark);
    fillOval(ctx, 20, 22, 8.5, 10, '#c78c28', 0.5);
    px(ctx, 12, 18, 16, 2.5, '#f2b838');
    px(ctx, 12, 23, 16, 2.5, '#f2b838');
    px(ctx, 18, 25, 4, 4, '#261a10');
    return canvas;
  }

  private makeBirdhouse(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(36, 54);
    px(ctx, 16, 26, 4, 22, PALETTE.trunkDark);
    px(ctx, 10, 14, 16, 14, PALETTE.woodBridgeLight);
    px(ctx, 8, 10, 20, 5, '#4c8f46');
    px(ctx, 16, 18, 4, 4, '#241812');
    return canvas;
  }

  private makeScarecrow(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 62);
    px(ctx, 20, 22, 4, 32, PALETTE.trunkDark);
    px(ctx, 10, 28, 24, 3, PALETTE.trunkMid);
    px(ctx, 15, 25, 14, 15, '#c94c4c');
    px(ctx, 17, 14, 10, 10, '#e87a24');
    px(ctx, 13, 11, 18, 3, '#e3be62');
    px(ctx, 16, 7, 12, 5, '#cfa03c');
    return canvas;
  }

  private makeGazebo(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(96, 98);
    fillOval(ctx, 48, 86, 34, 13, 'rgba(0,0,0,0.28)', 0.5);
    px(ctx, 20, 74, 56, 10, PALETTE.ashlarLight);
    px(ctx, 24, 40, 5, 36, '#f5eedc');
    px(ctx, 67, 40, 5, 36, '#f5eedc');
    px(ctx, 45, 38, 5, 36, '#d9d0be');
    ctx.fillStyle = PALETTE.oakLeaves1;
    ctx.beginPath();
    ctx.moveTo(48, 10);
    ctx.lineTo(86, 42);
    ctx.lineTo(10, 42);
    ctx.closePath();
    ctx.fill();
    px(ctx, 26, 56, 44, 5, '#e8dec3');
    return canvas;
  }

  private makeCampfire(lit: boolean, frame: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 42);
    px(ctx, 10, 29, 24, 8, PALETTE.rockDark);
    px(ctx, 14, 27, 16, 8, PALETTE.trunkDark);
    px(ctx, 12, 32, 5, 4, PALETTE.rockMid);
    px(ctx, 27, 32, 5, 4, PALETTE.rockMid);
    px(ctx, 19, 34, 6, 4, PALETTE.rockLight);
    if (lit) {
      const h = (frame % 2) * 2;
      px(ctx, 16, 17 - h, 12, 14 + h, PALETTE.flameOuter);
      px(ctx, 18, 14 - h, 8, 14 + h, PALETTE.flameMid);
      px(ctx, 20, 18 - h, 4, 8, PALETTE.flameCore);
    }
    return canvas;
  }

  private makeFurnace(lit: boolean, frame: number): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(52, 58);
    px(ctx, 12, 22, 28, 30, PALETTE.cobbleDark);
    px(ctx, 14, 20, 24, 28, PALETTE.rockMid);
    px(ctx, 18, 10, 14, 14, PALETTE.rockDark);
    px(ctx, 17, 36, 18, 14, '#1b1d24');
    if (lit) {
      px(ctx, 19, 39 - frame, 14, 10 + frame, PALETTE.flameOuter);
      px(ctx, 22, 41, 8, 8, PALETTE.flameCore);
    }
    return canvas;
  }

  private makeAnvil(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(42, 38);
    px(ctx, 14, 24, 14, 10, PALETTE.trunkDark);
    px(ctx, 10, 16, 22, 6, '#39414a');
    px(ctx, 8, 15, 26, 4, '#7d8a99');
    return canvas;
  }

  private makeLoom(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(48, 52);
    px(ctx, 11, 14, 4, 32, PALETTE.trunkDark);
    px(ctx, 33, 14, 4, 32, PALETTE.trunkDark);
    px(ctx, 11, 14, 26, 4, PALETTE.woodBridgeLight);
    px(ctx, 15, 20, 18, 18, '#e8d7b7');
    px(ctx, 15, 28, 18, 6, '#c94c5c');
    return canvas;
  }

  private makeCarpenter(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(48, 46);
    px(ctx, 8, 22, 32, 8, PALETTE.woodBridgeLight);
    px(ctx, 10, 30, 5, 12, PALETTE.trunkDark);
    px(ctx, 33, 30, 5, 12, PALETTE.trunkDark);
    px(ctx, 15, 18, 14, 4, '#c7d3de');
    return canvas;
  }

  private makeWindmill(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(96, 128);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(48, 116, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 24, 88, 48, 26, PALETTE.cobbleDark);
    px(ctx, 26, 90, 44, 22, PALETTE.cobbleBase);
    px(ctx, 28, 44, 40, 46, PALETTE.villagePlaster);
    px(ctx, 50, 44, 18, 46, PALETTE.villagePlasterShadow);
    ctx.fillStyle = PALETTE.villageRoof;
    ctx.beginPath();
    ctx.moveTo(48, 16);
    ctx.lineTo(74, 48);
    ctx.lineTo(22, 48);
    ctx.closePath();
    ctx.fill();
    px(ctx, 41, 92, 14, 22, PALETTE.woodBridgeDark);
    ctx.strokeStyle = PALETTE.trunkDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 24);
    ctx.lineTo(82, 74);
    ctx.moveTo(82, 24);
    ctx.lineTo(14, 74);
    ctx.stroke();

    ctx.fillStyle = 'rgba(247, 240, 220, 0.85)';
    ctx.fillRect(16, 26, 18, 14);
    ctx.fillRect(62, 60, 18, 14);
    ctx.fillRect(62, 26, 18, 14);
    ctx.fillRect(16, 60, 18, 14);
    px(ctx, 44, 45, 8, 8, PALETTE.trunkDark);
    return canvas;
  }

  private makeRainBarrel(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(38, 44);
    px(ctx, 11, 14, 16, 24, PALETTE.woodBridge);
    px(ctx, 13, 12, 12, 4, PALETTE.shallowWater);
    px(ctx, 11, 19, 16, 2, '#5c6670');
    px(ctx, 11, 30, 16, 2, '#5c6670');
    return canvas;
  }

  private makeComposter(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 40);
    px(ctx, 10, 16, 20, 18, PALETTE.trunkDark);
    px(ctx, 12, 14, 16, 16, PALETTE.woodBridge);
    px(ctx, 13, 15, 14, 5, '#427d37');
    return canvas;
  }

  private makeWaystone(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(46, 70);
    px(ctx, 14, 50, 18, 12, PALETTE.rockDark);
    px(ctx, 16, 20, 14, 34, PALETTE.rockMid);
    px(ctx, 20, 26, 6, 12, PALETTE.beaconGlow);
    px(ctx, 21, 14, 4, 6, '#b8f7ff');
    return canvas;
  }

  private makeWardrobe(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(46, 56);
    px(ctx, 11, 14, 24, 34, PALETTE.woodBridgeDark);
    px(ctx, 13, 16, 20, 30, PALETTE.woodBridge);
    px(ctx, 17, 20, 12, 16, '#b5e3f5');
    px(ctx, 22, 34, 2, 3, '#f2c94c');
    return canvas;
  }

  private makeSignpost(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(36, 46);
    px(ctx, 16, 20, 4, 22, PALETTE.trunkDark);
    px(ctx, 8, 14, 20, 10, PALETTE.woodBridgeLight);
    px(ctx, 10, 17, 16, 2, PALETTE.trunkDark);
    return canvas;
  }

  private makeFence(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 40);
    px(ctx, 9, 14, 5, 20, PALETTE.trunkDark);
    px(ctx, 30, 14, 5, 20, PALETTE.trunkDark);
    px(ctx, 8, 18, 28, 3, PALETTE.woodBridgeLight);
    px(ctx, 8, 26, 28, 3, PALETTE.woodBridge);
    return canvas;
  }

  private makeBeacon(active: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(56, 84);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(28, 75, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 14, 62, 28, 12, PALETTE.rockDark);
    px(ctx, 18, 34, 20, 30, PALETTE.rockMid);
    px(ctx, 21, 22, 14, 16, PALETTE.rockLight);
    if (active) {
      px(ctx, 23, 14, 10, 10, PALETTE.beaconGlow);
      px(ctx, 25, 0, 6, 16, 'rgba(102,240,255,0.65)');
      px(ctx, 25, 40, 6, 10, PALETTE.beaconGlow);
    } else {
      px(ctx, 23, 16, 10, 8, '#37474f');
    }
    return canvas;
  }

  private makeShelter(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(76, 74);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(38, 65, 28, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 14, 30, 48, 32, PALETTE.trunkDark);
    ctx.fillStyle = PALETTE.woodBridge;
    ctx.beginPath();
    ctx.moveTo(38, 8);
    ctx.lineTo(66, 40);
    ctx.lineTo(10, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.woodBridgeLight;
    ctx.beginPath();
    ctx.moveTo(38, 8);
    ctx.lineTo(38, 40);
    ctx.lineTo(10, 40);
    ctx.closePath();
    ctx.fill();
    px(ctx, 29, 38, 18, 24, '#241812');
    px(ctx, 34, 46, 8, 6, '#f5a642');
    return canvas;
  }

  private makeTent(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(76, 70);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(38, 61, 28, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.tentCanvasDark;
    ctx.beginPath();
    ctx.moveTo(38, 10);
    ctx.lineTo(66, 54);
    ctx.lineTo(38, 58);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.tentCanvas;
    ctx.beginPath();
    ctx.moveTo(38, 10);
    ctx.lineTo(10, 54);
    ctx.lineTo(38, 58);
    ctx.closePath();
    ctx.fill();

    px(ctx, 36, 9, 4, 48, PALETTE.tentTrim);
    px(ctx, 10, 52, 56, 4, PALETTE.tentTrim);
    px(ctx, 37, 6, 2, 5, '#e8c456');

    ctx.fillStyle = '#261b12';
    ctx.beginPath();
    ctx.moveTo(38, 28);
    ctx.lineTo(49, 56);
    ctx.lineTo(27, 56);
    ctx.closePath();
    ctx.fill();
    px(ctx, 34, 44, 8, 8, '#f5b342');
    return canvas;
  }

  private makeVillageHouse(lit: boolean, playerCottage: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(102, 104);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(51, 92, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 18, 46, 66, 44, PALETTE.villagePlaster);
    px(ctx, 56, 46, 28, 44, PALETTE.villagePlasterShadow);
    px(ctx, 18, 46, 5, 44, PALETTE.trunkDark);
    px(ctx, 79, 46, 5, 44, PALETTE.trunkDark);
    px(ctx, 18, 64, 66, 3, PALETTE.trunkDark);
    px(ctx, 18, 84, 66, 6, PALETTE.cobbleDark);

    const roofDark = playerCottage ? PALETTE.cottageThatchDark : PALETTE.villageRoof;
    const roofLight = playerCottage ? PALETTE.cottageThatchLight : PALETTE.villageRoofLight;

    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(51, 10);
    ctx.lineTo(92, 50);
    ctx.lineTo(10, 50);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = roofLight;
    ctx.beginPath();
    ctx.moveTo(51, 10);
    ctx.lineTo(51, 50);
    ctx.lineTo(10, 50);
    ctx.closePath();
    ctx.fill();

    px(ctx, 68, 14, 10, 22, PALETTE.cobbleDark);
    px(ctx, 66, 12, 14, 4, PALETTE.rockLight);

    px(ctx, 32, 62, 16, 28, PALETTE.woodBridgeDark);
    px(ctx, 44, 75, 3, 3, '#f2c94c');
    px(ctx, 58, 56, 14, 14, lit ? '#ffe07d' : '#3d4f5c');
    px(ctx, 58, 62, 14, 2, PALETTE.trunkDark);
    px(ctx, 64, 56, 2, 14, PALETTE.trunkDark);
    px(ctx, 56, 70, 18, 4, PALETTE.trunkDark);
    px(ctx, 58, 68, 4, 3, '#f26d7d');
    px(ctx, 67, 68, 4, 3, '#ffe066');
    return canvas;
  }

  private makeVillageStall(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(64, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(32, 54, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 12, 20, 4, 32, PALETTE.trunkDark);
    px(ctx, 48, 20, 4, 32, PALETTE.trunkDark);
    px(ctx, 10, 36, 44, 15, PALETTE.woodBridge);
    px(ctx, 10, 36, 44, 3, PALETTE.woodBridgeLight);

    for (let i = 0; i < 6; i++) {
      px(ctx, 8 + i * 8, 12, 8, 12, i % 2 === 0 ? '#d9483b' : '#f7f0dc');
    }
    px(ctx, 17, 32, 9, 4, PALETTE.appleRed);
    px(ctx, 33, 32, 10, 4, PALETTE.mangoGold);
    return canvas;
  }

  private makeVillageWell(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(56, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(28, 54, 18, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    px(ctx, 12, 36, 32, 16, PALETTE.cobbleDark);
    px(ctx, 14, 35, 28, 5, PALETTE.cobbleLight);
    px(ctx, 18, 38, 20, 6, PALETTE.shallowWater);

    px(ctx, 15, 16, 4, 20, PALETTE.trunkDark);
    px(ctx, 37, 16, 4, 20, PALETTE.trunkDark);
    px(ctx, 10, 10, 36, 8, PALETTE.villageRoof);
    px(ctx, 26, 18, 3, 12, '#d4b66f');
    return canvas;
  }

  private makeChest(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(36, 36);
    px(ctx, 8, 16, 20, 14, PALETTE.woodBridgeDark);
    px(ctx, 9, 14, 18, 14, PALETTE.woodBridge);
    px(ctx, 9, 14, 18, 4, PALETTE.woodBridgeLight);
    px(ctx, 8, 20, 20, 2, '#545f69');
    px(ctx, 16, 19, 4, 4, '#f2c94c');
    return canvas;
  }

  private makeWorkbench(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(44, 44);
    px(ctx, 8, 22, 28, 10, PALETTE.woodBridgeLight);
    px(ctx, 8, 30, 6, 10, PALETTE.trunkDark);
    px(ctx, 30, 30, 6, 10, PALETTE.trunkDark);
    px(ctx, 12, 24, 10, 4, '#d9d0b8');
    px(ctx, 26, 23, 6, 3, '#97a6b5');
    return canvas;
  }

  private makeWall(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(40, 56);
    px(ctx, 10, 16, 6, 34, PALETTE.trunkDark);
    px(ctx, 17, 13, 6, 37, PALETTE.trunkLight);
    px(ctx, 24, 16, 6, 34, PALETTE.trunkDark);
    px(ctx, 8, 26, 24, 4, PALETTE.woodBridge);
    px(ctx, 8, 38, 24, 4, PALETTE.woodBridgeDark);
    return canvas;
  }

  private makeFloor(): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(TILE_W, TILE_H + 6);
    isoDiamond(ctx, PALETTE.woodBridgeLight, PALETTE.woodBridgeDark, '#4a2e16', PALETTE.woodBridge, 3);
    return canvas;
  }

  private makeLantern(active: boolean): SpriteCanvas {
    const { canvas, ctx } = makeCanvas(32, 48);
    px(ctx, 14, 16, 4, 28, PALETTE.trunkDark);
    px(ctx, 14, 14, 10, 3, PALETTE.trunkLight);
    px(ctx, 20, 17, 6, 8, active ? PALETTE.flameMid : '#4a555c');
    if (active) px(ctx, 21, 19, 4, 4, PALETTE.flameCore);
    return canvas;
  }

  private buildLandmarkSprites(): void {
    this.landmarkCache = buildAllLandmarkSprites();
  }

  private buildItemIcons(): void {
    const { cache, dataUrls } = buildAllItemIcons();
    this.itemIconCache = cache;
    this.itemIconDataUrls = dataUrls;
  }

  private buildWildlifeSprites(): void {
    this.wildlifeCache = buildAllWildlifeSprites();
  }
}
