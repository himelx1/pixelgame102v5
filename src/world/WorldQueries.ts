import { LAVA_RECESS, MAX_JUMP_HEIGHT_GAP, WATER_RECESS_LEVEL } from '../config/constants';
import { STRUCTURE_DEFINITIONS } from '../config/structures';
import { BiomeId, ResourceNode, TileId, WorldStructure } from '../core/Types';
import { isNodeBlocking } from '../entities/ResourceNode';
import { WorldManager } from './WorldManager';

export class WorldQueries {
  constructor(private readonly world: WorldManager) {}

  getTileAt(wx: number, wy: number): TileId {
    return this.world.getTileAt(Math.floor(wx), Math.floor(wy));
  }

  getHeightAt(wx: number, wy: number): number {
    return this.world.getHeightAt(Math.floor(wx), Math.floor(wy));
  }

  hasStoneBridgeAt(tx: number, ty: number): boolean {
    const structs = this.world.queryStructures(tx + 0.5, ty + 0.5, 0.48);
    for (const s of structs) {
      if (s.kind === 'stone_bridge' && Math.floor(s.wx) === tx && Math.floor(s.wy) === ty) {
        return true;
      }
    }
    return false;
  }

  getEffectiveGroundHeight(wx: number, wy: number): number {
    const tx = Math.floor(wx);
    const ty = Math.floor(wy);
    const tile = this.world.getTileAt(tx, ty);
    const baseH = this.world.getHeightAt(tx, ty);
    if (this.hasStoneBridgeAt(tx, ty)) return baseH;
    // Water and Lava always sit uniformly -0.5 blocks lower than surrounding normal land tiles
    if (tile === TileId.DEEP_WATER || tile === TileId.SHALLOW_WATER) return baseH + WATER_RECESS_LEVEL;
    if (tile === TileId.LAVA_CRUST) return baseH + LAVA_RECESS;
    return baseH;
  }

  getBiomeAt(wx: number, wy: number): BiomeId {
    return this.world.getBiomeAt(Math.floor(wx), Math.floor(wy));
  }

  isWaterTile(tx: number, ty: number): boolean {
    if (this.hasStoneBridgeAt(tx, ty)) return false;
    const tile = this.world.getTileAt(tx, ty);
    return tile === TileId.DEEP_WATER || tile === TileId.SHALLOW_WATER;
  }

  isDeepWaterTile(tx: number, ty: number): boolean {
    if (this.hasStoneBridgeAt(tx, ty)) return false;
    return this.world.getTileAt(tx, ty) === TileId.DEEP_WATER;
  }

  isNearLava(wx: number, wy: number, radius = 1.45): boolean {
    const minTx = Math.floor(wx - radius);
    const maxTx = Math.floor(wx + radius);
    const minTy = Math.floor(wy - radius);
    const maxTy = Math.floor(wy + radius);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.world.getTileAt(tx, ty) === TileId.LAVA_CRUST) {
          const dist = Math.hypot(wx - (tx + 0.5), wy - (ty + 0.5));
          if (dist <= radius) return true;
        }
      }
    }
    return false;
  }

  getSlipperinessAt(wx: number, wy: number): number {
    const tx = Math.floor(wx);
    const ty = Math.floor(wy);
    const tile = this.world.getTileAt(tx, ty);
    if (tile === TileId.ICE) return 0.92;
    const wet = this.world.getWetnessAt(tx, ty);
    if (tile === TileId.SWAMP_MUD) return 0.45 + wet * 0.35;
    if (wet > 0.55) return (wet - 0.55) * 1.45;
    return 0;
  }

  isTileWalkable(tx: number, ty: number): boolean {
    const tile = this.world.getTileAt(tx, ty);
    return tile !== undefined && tile !== TileId.LAVA_CRUST;
  }

  canStepBetween(
    fromWx: number,
    fromWy: number,
    toWx: number,
    toWy: number,
    isJumping = false
  ): { allowed: boolean; blockedReason: 'none' | 'need_jump' | 'too_steep' } {
    const ftx = Math.floor(fromWx);
    const fty = Math.floor(fromWy);
    const ttx = Math.floor(toWx);
    const tty = Math.floor(toWy);
    if (ftx === ttx && fty === tty) return { allowed: true, blockedReason: 'none' };

    const ftile = this.world.getTileAt(ftx, fty);
    const ttile = this.world.getTileAt(ttx, tty);
    if (ttile === TileId.LAVA_CRUST) return { allowed: false, blockedReason: 'too_steep' };

    const fh = this.world.getHeightAt(ftx, fty);
    const th = this.world.getHeightAt(ttx, tty);
    const diff = Math.abs(fh - th);

    if (diff === 0) return { allowed: true, blockedReason: 'none' };
    if (diff > MAX_JUMP_HEIGHT_GAP) return { allowed: false, blockedReason: 'too_steep' };

    const isConnector = (t: TileId, x: number, y: number) =>
      t === TileId.STONE_STAIRS ||
      t === TileId.WOOD_BRIDGE ||
      t === TileId.DOCK_PLANK ||
      t === TileId.STEPPING_STONES ||
      this.hasStoneBridgeAt(x, y);

    if (
      isConnector(ftile, ftx, fty) ||
      isConnector(ttile, ttx, tty) ||
      this.world.getRampAt(ftx, fty) > 0 ||
      this.world.getRampAt(ttx, tty) > 0
    ) {
      return { allowed: true, blockedReason: 'none' };
    }

    if (this.isWaterTile(ftx, fty) && this.isWaterTile(ttx, tty)) {
      return { allowed: true, blockedReason: 'none' };
    }

    if (isJumping) {
      return { allowed: true, blockedReason: 'none' };
    }

    return { allowed: false, blockedReason: 'need_jump' };
  }

  isPositionBlocked(wx: number, wy: number, radius: number, allowWater = true): boolean {
    const minTx = Math.floor(wx - radius);
    const maxTx = Math.floor(wx + radius);
    const minTy = Math.floor(wy - radius);
    const maxTy = Math.floor(wy + radius);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const tile = this.world.getTileAt(tx, ty);
        if (tile === TileId.LAVA_CRUST) return true;
        if (!allowWater && this.isWaterTile(tx, ty)) {
          return true;
        }
      }
    }

    const nearbyNodes = this.world.queryNodes(wx, wy, 1.5);
    for (const node of nearbyNodes) {
      if (!isNodeBlocking(node)) continue;
      const dx = wx - node.wx;
      const dy = wy - node.wy;
      const minDist = node.kind === 'giant_canopy_tree' ? radius + 0.42 : radius + 0.28;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }

    const nearbyStructs = this.world.queryStructures(wx, wy, 1.6);
    for (const s of nearbyStructs) {
      if (!STRUCTURE_DEFINITIONS[s.kind].blocksMovement) continue;
      const dx = wx - s.wx;
      const dy = wy - s.wy;
      const minDist =
        s.kind === 'village_house' ||
        s.kind === 'cottage' ||
        s.kind === 'windmill' ||
        s.kind === 'livestock_barn' ||
        s.kind === 'gazebo' ||
        s.kind === 'watchtower'
          ? radius + 0.52
          : s.kind === 'tent' || s.kind === 'koi_pond' || s.kind === 'chicken_coop'
            ? radius + 0.46
            : radius + 0.32;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }

    return false;
  }

  findNearestWaterTile(wx: number, wy: number, maxRange: number): { tx: number; ty: number; dist: number } | null {
    const cx = Math.floor(wx);
    const cy = Math.floor(wy);
    let best: { tx: number; ty: number; dist: number } | null = null;
    const r = Math.ceil(maxRange);

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        const tile = this.world.getTileAt(tx, ty);
        if (tile === TileId.SHALLOW_WATER || tile === TileId.DEEP_WATER) {
          const dist = Math.hypot(tx + 0.5 - wx, ty + 0.5 - wy);
          if (dist <= maxRange && (!best || dist < best.dist)) {
            best = { tx, ty, dist };
          }
        }
      }
    }

    return best;
  }

  getNearbyNodes(wx: number, wy: number, radius: number): ResourceNode[] {
    return this.world.queryNodes(wx, wy, radius);
  }

  getNearbyStructures(wx: number, wy: number, radius: number): WorldStructure[] {
    return this.world.queryStructures(wx, wy, radius);
  }
}
