import { BIOME_DEFINITIONS, byteToBiomeId } from '../config/biomes';
import { CHUNK_SIZE } from '../config/constants';
import { PlayerState, ProgressionState, SeasonKind, TileId } from '../core/Types';
import { parseChunkKey } from '../utils/Hash';
import { worldToChunkCoord } from '../utils/MathUtils';
import { WorldManager } from '../world/WorldManager';

function shadeHex(hex: string, delta: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

export class MapUI {
  private modal: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private infoEl: HTMLElement;

  constructor(root: HTMLElement, private readonly onClose: () => void) {
    this.modal = document.createElement('div');
    this.modal.className = 'pf-drawer hidden';
    this.modal.innerHTML = `
      <div class="pf-panel-card pf-panel-wide">
        <div class="pf-panel-header">
          <h2>Frontier Atlas</h2>
          <button type="button" class="pf-btn-close" aria-label="Close Map">Close</button>
        </div>
        <div class="pf-map-wrap">
          <canvas width="380" height="320" class="pf-map-canvas"></canvas>
          <div class="pf-map-legend" data-role="info"></div>
        </div>
      </div>
    `;

    this.canvas = this.modal.querySelector('.pf-map-canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.infoEl = this.modal.querySelector('[data-role="info"]')!;
    this.modal.querySelector('.pf-btn-close')!.addEventListener('click', () => this.close());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    root.appendChild(this.modal);
  }

  open(player: PlayerState, world: WorldManager, progression: ProgressionState, season: SeasonKind = 'SPRING'): void {
    this.modal.classList.remove('hidden');
    this.render(player, world, progression, season);
  }

  close(): void {
    this.modal.classList.add('hidden');
    this.onClose();
  }

  get isOpen(): boolean {
    return !this.modal.classList.contains('hidden');
  }

  render(player: PlayerState, world: WorldManager, progression: ProgressionState, season: SeasonKind = 'SPRING'): void {
    if (!this.isOpen) return;

    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = '#0e1413';
    ctx.fillRect(0, 0, w, h);

    const tilePx = 2;
    const chunkPx = CHUNK_SIZE * tilePx;

    const pCx = worldToChunkCoord(player.wx);
    const pCy = worldToChunkCoord(player.wy);
    const centerX = w * 0.5;
    const centerY = h * 0.5;

    const giantTrees: { wx: number; wy: number }[] = [];

    for (const key of progression.discoveredChunks) {
      const { cx, cy } = parseChunkKey(key);
      const chunk = world.getOrGenerateChunkSync(cx, cy);
      const ox = centerX + (cx - pCx) * chunkPx - chunkPx * 0.5;
      const oy = centerY + (cy - pCy) * chunkPx - chunkPx * 0.5;
      if (ox + chunkPx < 0 || ox > w || oy + chunkPx < 0 || oy > h) continue;

      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const idx = ly * CHUNK_SIZE + lx;
          const tile = chunk.tiles[idx] as TileId;
          const biome = byteToBiomeId(chunk.biomes[idx]);
          const elev = chunk.heights ? chunk.heights[idx] : 1;
          const elevShade = (elev - 1) * 14;

          if (tile === TileId.DEEP_WATER) ctx.fillStyle = '#1d466d';
          else if (tile === TileId.SHALLOW_WATER) ctx.fillStyle = '#3375a6';
          else if (tile === TileId.WOOD_BRIDGE || tile === TileId.DOCK_PLANK) ctx.fillStyle = '#a66e3c';
          else if (tile === TileId.COBBLESTONE || tile === TileId.STONE_STAIRS || tile === TileId.STEPPING_STONES) ctx.fillStyle = '#929ca6';
          else if (tile === TileId.COURTYARD_PAVER) ctx.fillStyle = '#9ea6a1';
          else if (tile === TileId.CRACKED_SLATE) ctx.fillStyle = '#6e777d';
          else if (tile === TileId.BASALT_ASH) ctx.fillStyle = '#45484f';
          else if (tile === TileId.LAVA_CRUST) ctx.fillStyle = '#ff6b26';
          else if (tile === TileId.MINI_POND_GRASS) ctx.fillStyle = '#4da6b8';
          else if (tile === TileId.OVERGROWN_TURF) ctx.fillStyle = shadeHex('#488a3e', elevShade);
          else if (tile === TileId.FARMLAND) ctx.fillStyle = '#6f4c30';
          else if (tile === TileId.SWAMP_MUD) ctx.fillStyle = shadeHex('#45593f', elevShade);
          else if (tile === TileId.SAVANNA_GRASS) ctx.fillStyle = shadeHex('#9c8e3d', elevShade);
          else if (tile === TileId.FLOWER_MEADOW) ctx.fillStyle = shadeHex('#60a852', elevShade);
          else ctx.fillStyle = shadeHex(BIOME_DEFINITIONS[biome].mapColor, elevShade);

          ctx.fillRect(ox + lx * tilePx, oy + ly * tilePx, tilePx, tilePx);
        }
      }

      for (const node of chunk.nodes.values()) {
        if (node.kind === 'giant_canopy_tree') {
          giantTrees.push({ wx: node.wx, wy: node.wy });
        }
      }
    }

    // Climbable Giant Canopy Lookouts
    for (const gt of giantTrees) {
      const gx = Math.round(centerX + (gt.wx - player.wx) * tilePx);
      const gy = Math.round(centerY + (gt.wy - player.wy) * tilePx);
      ctx.fillStyle = '#2d5c28';
      ctx.fillRect(gx - 3, gy - 3, 6, 6);
      ctx.fillStyle = '#ffd257';
      ctx.fillRect(gx - 1, gy - 1, 2, 2);
    }

    // Discovered Villages
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    for (const v of world.villages.values()) {
      const vx = Math.round(centerX + (v.centerWx - player.wx) * tilePx);
      const vy = Math.round(centerY + (v.centerWy - player.wy) * tilePx);
      if (!v.discovered && Math.hypot(v.centerWx - player.wx, v.centerWy - player.wy) > 45) continue;
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(vx - 4, vy - 4, 8, 8);
      ctx.fillStyle = '#fff5d6';
      ctx.fillText(v.name, vx, vy - 7);
    }

    // 20 World Structure Landmarks (discovered or nearby)
    for (const lm of world.landmarks.values()) {
      const dist = Math.hypot(lm.wx - player.wx, lm.wy - player.wy);
      if (!lm.discovered && dist > 60) continue;
      const lx = Math.round(centerX + (lm.wx - player.wx) * tilePx);
      const ly = Math.round(centerY + (lm.wy - player.wy) * tilePx);
      ctx.fillStyle = lm.looted ? '#8a7a5c' : '#ffcf48';
      ctx.fillRect(lx - 4, ly - 4, 8, 8);
      ctx.fillStyle = '#181410';
      ctx.fillRect(lx - 1, ly - 1, 2, 2);
      if (lm.discovered) {
        ctx.fillStyle = '#ffe9a6';
        ctx.fillText(lm.name, lx, ly - 7);
      }
    }

    // Placed & World Structures
    for (const s of world.structures.values()) {
      const sx = Math.round(centerX + (s.wx - player.wx) * tilePx);
      const sy = Math.round(centerY + (s.wy - player.wy) * tilePx);
      if (s.kind === 'beacon') {
        ctx.fillStyle = s.isActive ? '#66f0ff' : '#7a8a91';
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
      } else if (s.kind === 'waystone') {
        ctx.fillStyle = '#a084ff';
        ctx.fillRect(sx - 3, sy - 4, 6, 8);
      } else if (s.kind === 'custom_chest') {
        const empty = s.storage ? s.storage.every((slot) => !slot.itemId) : false;
        ctx.fillStyle = empty ? '#6e5e46' : '#f2c037';
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
      } else if (s.kind === 'watchtower' || s.kind === 'cottage' || s.kind === 'windmill' || s.kind === 'livestock_barn' || s.kind === 'gazebo') {
        ctx.fillStyle = '#f5c07a';
        ctx.fillRect(sx - 4, sy - 4, 8, 8);
      } else if (s.kind === 'stone_bridge') {
        ctx.fillStyle = '#b4bcc4';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      } else if (s.kind === 'koi_pond') {
        ctx.fillStyle = '#3fc1d9';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      } else if (s.kind === 'campfire') {
        ctx.fillStyle = '#f58a24';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      } else if (s.kind === 'tent') {
        ctx.fillStyle = '#9be07b';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      } else if (s.kind === 'signpost' && s.signText) {
        ctx.fillStyle = '#ffe59c';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
        ctx.fillText(s.signText, sx, sy - 6);
      }
    }

    // Crisp pixel square player marker at center
    ctx.fillStyle = '#181e1c';
    ctx.fillRect(centerX - 5, centerY - 5, 10, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(centerX - 3, centerY - 3, 6, 6);

    const seasonLabel = season[0] + season.slice(1).toLowerCase();
    const presetLabel = world.worldPreset[0].toUpperCase() + world.worldPreset.slice(1);
    this.infoEl.textContent =
      `Season: ${seasonLabel} · ${presetLabel} · ` +
      `Biomes: ${progression.discoveredBiomes.length}/7 · ` +
      `Villages: ${progression.discoveredVillages.length} · ` +
      `Landmarks: ${progression.discoveredLandmarks.length}/20 · ` +
      `Books: ${(player.readBooks ?? []).length}/32 · ` +
      `(${Math.floor(player.wx)}, ${Math.floor(player.wy)})`;
  }
}
