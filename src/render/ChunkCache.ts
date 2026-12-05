import {
  ATLAS_SCALE,
  CHUNK_SIZE,
  ELEVATION_PX,
  HALF_H,
  HALF_W,
  LAVA_RECESS,
  TILE_H,
  TILE_W,
  WATER_RECESS_DEEP,
  WATER_RECESS_SHALLOW,
} from '../config/constants';
import { ChunkData, PixelDensityMode, TileId } from '../core/Types';
import { chunkKey } from '../utils/Hash';
import { WorldManager } from '../world/WorldManager';
import { PixelSpriteAtlas } from './PixelSpriteAtlas';

export const CHUNK_CANVAS_W = CHUNK_SIZE * TILE_W;
export const CHUNK_CANVAS_H = CHUNK_SIZE * TILE_H + 148;
export const CHUNK_ORIGIN_X = CHUNK_SIZE * HALF_W;
export const CHUNK_ORIGIN_Y = 96;
const MAX_CACHED_CHUNKS = 64;

interface CachedChunk {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scale: number;
}

export function isWaterTile(tile: TileId): boolean {
  return tile === TileId.DEEP_WATER || tile === TileId.SHALLOW_WATER;
}

export function isBasinFluidTile(tile: TileId): boolean {
  return tile === TileId.DEEP_WATER || tile === TileId.SHALLOW_WATER || tile === TileId.LAVA_CRUST;
}

export function getEffectiveSurfaceHeight(tile: TileId, baseHeight: number): number {
  if (tile === TileId.DEEP_WATER) return baseHeight + WATER_RECESS_DEEP;
  if (tile === TileId.SHALLOW_WATER) return baseHeight + WATER_RECESS_SHALLOW;
  if (tile === TileId.LAVA_CRUST) return baseHeight + LAVA_RECESS;
  return baseHeight;
}

export class ChunkCache {
  private cache = new Map<string, CachedChunk>();
  private densityScale = ATLAS_SCALE;

  constructor(private readonly atlas: PixelSpriteAtlas) {}

  setPixelDensity(mode: PixelDensityMode): void {
    const nextScale = mode === 'classic' ? 1 : ATLAS_SCALE;
    if (nextScale !== this.densityScale) {
      this.densityScale = nextScale;
      this.clear();
    }
  }

  getChunkCanvas(chunk: ChunkData, world?: WorldManager): HTMLCanvasElement {
    const key = chunkKey(chunk.cx, chunk.cy);
    let entry = this.cache.get(key);
    if (entry) {
      // Touch LRU order
      this.cache.delete(key);
      this.cache.set(key, entry);
    }

    if (!entry || entry.scale !== this.densityScale) {
      const canvas = document.createElement('canvas');
      canvas.width = CHUNK_CANVAS_W * this.densityScale;
      canvas.height = CHUNK_CANVAS_H * this.densityScale;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      entry = { canvas, ctx, scale: this.densityScale };
      this.cache.set(key, entry);
      chunk.dirtyRender = true;

      while (this.cache.size > MAX_CACHED_CHUNKS) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey && oldestKey !== key) {
          this.cache.delete(oldestKey);
        } else {
          break;
        }
      }
    }

    if (chunk.dirtyRender) {
      this.bakeChunk(chunk, entry.ctx, world, entry.scale);
      chunk.dirtyRender = false;
    }

    return entry.canvas;
  }

  private getTileAndHeightSafe(
    chunk: ChunkData,
    lx: number,
    ly: number,
    world?: WorldManager
  ): { tile: TileId; height: number } {
    if (lx >= 0 && lx < CHUNK_SIZE && ly >= 0 && ly < CHUNK_SIZE) {
      const idx = ly * CHUNK_SIZE + lx;
      const tile = chunk.tiles[idx] as TileId;
      const h = chunk.heights ? chunk.heights[idx] : 1;
      return { tile, height: h };
    }
    if (world) {
      const wx = chunk.cx * CHUNK_SIZE + lx;
      const wy = chunk.cy * CHUNK_SIZE + ly;
      const loadedTile = world.getLoadedTileAt(wx, wy);
      if (loadedTile !== null) {
        return { tile: loadedTile, height: world.getLoadedHeightAt(wx, wy) };
      }
    }
    const clampedX = Math.max(0, Math.min(CHUNK_SIZE - 1, lx));
    const clampedY = Math.max(0, Math.min(CHUNK_SIZE - 1, ly));
    const idx = clampedY * CHUNK_SIZE + clampedX;
    return {
      tile: chunk.tiles[idx] as TileId,
      height: chunk.heights ? chunk.heights[idx] : 1,
    };
  }

  private bakeChunk(chunk: ChunkData, ctx: CanvasRenderingContext2D, world?: WorldManager, scale = ATLAS_SCALE): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CHUNK_CANVAS_W * scale, CHUNK_CANVAS_H * scale);
    ctx.imageSmoothingEnabled = false;

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        const tile = chunk.tiles[idx] as TileId;
        const variant = chunk.variant[idx];
        const baseH = chunk.heights ? chunk.heights[idx] : 1;
        const rampMask = chunk.ramps ? chunk.ramps[idx] : 0;
        const decor = chunk.decor ? chunk.decor[idx] : 0;

        const effH = getEffectiveSurfaceHeight(tile, baseH);
        const nInfo = this.getTileAndHeightSafe(chunk, lx, ly - 1, world);
        const wInfo = this.getTileAndHeightSafe(chunk, lx - 1, ly, world);
        const sInfo = this.getTileAndHeightSafe(chunk, lx, ly + 1, world);
        const eInfo = this.getTileAndHeightSafe(chunk, lx + 1, ly, world);

        const nEff = getEffectiveSurfaceHeight(nInfo.tile, nInfo.height);
        const wEff = getEffectiveSurfaceHeight(wInfo.tile, wInfo.height);
        const sEff = getEffectiveSurfaceHeight(sInfo.tile, sInfo.height);
        const eEff = getEffectiveSurfaceHeight(eInfo.tile, eInfo.height);

        const dx = CHUNK_ORIGIN_X + (lx - ly) * HALF_W - HALF_W;
        const dy = CHUNK_ORIGIN_Y + (lx + ly) * HALF_H - effH * ELEVATION_PX;

        const sprite = this.atlas.getTileSprite(tile, variant, 0);
        ctx.drawImage(
          sprite,
          Math.round(dx * scale),
          Math.round(dy * scale),
          Math.round(TILE_W * scale),
          Math.round((TILE_H + 10) * scale)
        );

        // Basin walls around recessed water or lava (-0.5 below normal land)
        if (isBasinFluidTile(tile)) {
          const dropN = !isBasinFluidTile(nInfo.tile) ? Math.max(0, nEff - effH) : 0;
          const dropW = !isBasinFluidTile(wInfo.tile) ? Math.max(0, wEff - effH) : 0;
          if (dropN > 0 || dropW > 0) {
            ctx.save();
            ctx.scale(scale, scale);
            this.atlas.drawWaterBasinRim(ctx, dx, dy, dropN, dropW, tile === TileId.LAVA_CRUST);
            ctx.restore();
          }
        }

        // Stratified cliff walls facing camera (South-West & South-East)
        if (!isBasinFluidTile(tile)) {
          const diffS = Math.max(0, effH - sEff);
          const diffE = Math.max(0, effH - eEff);
          if (diffS > 0.08 || diffE > 0.08) {
            ctx.save();
            ctx.scale(scale, scale);
            this.atlas.drawCliffSides(ctx, dx, dy, tile, diffS, diffE, decor);
            ctx.restore();
          }
        }

        if (rampMask > 0 && !isBasinFluidTile(tile)) {
          ctx.save();
          ctx.scale(scale, scale);
          this.atlas.drawRampOverlay(ctx, dx, dy, tile, rampMask);
          ctx.restore();
        }

        const maskBridgeSkip =
          tile === TileId.WOOD_BRIDGE || tile === TileId.DOCK_PLANK || tile === TileId.STEPPING_STONES;
        if (!isBasinFluidTile(tile) && !maskBridgeSkip) {
          let waterMask = 0;
          if (isWaterTile(nInfo.tile)) waterMask |= 1;
          if (isWaterTile(eInfo.tile)) waterMask |= 2;
          if (isWaterTile(sInfo.tile)) waterMask |= 4;
          if (isWaterTile(wInfo.tile)) waterMask |= 8;
          if (waterMask > 0) {
            const isSnow = tile === TileId.SNOW || tile === TileId.ICE;
            const shoreSprite = this.atlas.getShorelineMaskSprite(waterMask, isSnow ? 'snow' : 'sand');
            if (shoreSprite) {
              ctx.drawImage(
                shoreSprite,
                Math.round(dx * scale),
                Math.round(dy * scale),
                Math.round(TILE_W * scale),
                Math.round((TILE_H + 10) * scale)
              );
            }
          }
        } else if (isWaterTile(tile)) {
          let landMask = 0;
          if (!isWaterTile(nInfo.tile)) landMask |= 1;
          if (!isWaterTile(eInfo.tile)) landMask |= 2;
          if (!isWaterTile(sInfo.tile)) landMask |= 4;
          if (!isWaterTile(wInfo.tile)) landMask |= 8;
          if (landMask > 0) {
            const foamSprite = this.atlas.getShorelineMaskSprite(landMask, 'foam');
            if (foamSprite) {
              ctx.drawImage(
                foamSprite,
                Math.round(dx * scale),
                Math.round(dy * scale),
                Math.round(TILE_W * scale),
                Math.round((TILE_H + 10) * scale)
              );
            }
          }
        }

        if (decor > 0) {
          ctx.save();
          ctx.scale(scale, scale);
          this.atlas.drawGroundDecor(ctx, dx, dy, tile, decor);
          ctx.restore();
        }
      }
    }
  }

  pruneUnloaded(loadedKeys: Set<string>): void {
    for (const key of this.cache.keys()) {
      if (!loadedKeys.has(key)) {
        this.cache.delete(key);
      }
    }
  }

  clear(): void {
    this.cache.clear();
  }
}
