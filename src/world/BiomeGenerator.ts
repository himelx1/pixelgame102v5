import { BiomeId, TileId, WorldGenPreset } from '../core/Types';
import { clamp, lerp } from '../utils/MathUtils';
import { SimplexNoise2D } from './Noise';

export type SubRegionKind =
  | 'clearing'
  | 'forest'
  | 'dense_forest'
  | 'jungle'
  | 'desert'
  | 'snow'
  | 'swamp'
  | 'savanna'
  | 'taiga';

export interface TerrainSample {
  elevation: number;
  heightTier: number;
  temperature: number;
  moisture: number;
  biome: BiomeId;
  subRegion: SubRegionKind;
  tile: TileId;
  isPath: boolean;
}

export class BiomeGenerator {
  private readonly elevNoise: SimplexNoise2D;
  private readonly warpXNoise: SimplexNoise2D;
  private readonly warpYNoise: SimplexNoise2D;
  private readonly tempNoise: SimplexNoise2D;
  private readonly moistNoise: SimplexNoise2D;
  private readonly ridgeNoise: SimplexNoise2D;
  private readonly canopyNoise: SimplexNoise2D;

  constructor(seed: number, private readonly preset: WorldGenPreset = 'classic') {
    this.elevNoise = new SimplexNoise2D(seed ^ 0x1a2b3c4d);
    this.warpXNoise = new SimplexNoise2D(seed ^ 0x2f4e6d8c);
    this.warpYNoise = new SimplexNoise2D(seed ^ 0x8a7b6c5d);
    this.tempNoise = new SimplexNoise2D(seed ^ 0x5e6f7a8b);
    this.moistNoise = new SimplexNoise2D(seed ^ 0x9c0d1e2f);
    this.ridgeNoise = new SimplexNoise2D(seed ^ 0x3b4c5d6e);
    this.canopyNoise = new SimplexNoise2D(seed ^ 0x7d8e9fa1);
  }

  private classifyBiome(
    tx: number,
    ty: number,
    d: number,
    s: number
  ): { biome: BiomeId; temperature: number; moisture: number; borderStrength: number } {
    // Macro-scale climate frequencies (~0.0012 => each biome region spans 700+ combined blocks)
    const warpX = this.warpXNoise.noise2D(tx * 0.0022, ty * 0.0022) * 28;
    const warpY = this.warpYNoise.noise2D(tx * 0.0022 + 90, ty * 0.0022 - 90) * 28;
    const cx = tx + warpX;
    const cy = ty + warpY;

    let temperature = lerp(0.54, this.tempNoise.normalized(cx * 0.00115 + 1000, cy * 0.00115 + 1000), s);
    let moisture = lerp(0.56, this.moistNoise.normalized(cx * 0.00125 - 2000, cy * 0.00125 - 2000), s);

    if (this.preset === 'jungle') {
      temperature = lerp(temperature, 0.72, 0.45);
      moisture = lerp(moisture, 0.76, 0.48);
    }

    let biome: BiomeId = 'NORMAL';
    let borderStrength = 1;

    if (d > 48) {
      if (temperature < 0.30) {
        biome = 'SNOW';
        borderStrength = clamp((0.30 - temperature) / 0.08, 0, 1);
      } else if (temperature < 0.42 && moisture > 0.44) {
        biome = 'TAIGA';
        borderStrength = clamp(
          Math.min(temperature - 0.30, 0.42 - temperature, moisture - 0.44) / 0.06,
          0,
          1
        );
      } else if (temperature > 0.65 && moisture < 0.41) {
        biome = 'DESERT';
        borderStrength = clamp(Math.min(temperature - 0.65, 0.41 - moisture) / 0.08, 0, 1);
      } else if (temperature > 0.56 && moisture < 0.54 && moisture >= 0.41) {
        biome = 'SAVANNA';
        borderStrength = clamp(
          Math.min(temperature - 0.56, moisture - 0.41, 0.54 - moisture) / 0.06,
          0,
          1
        );
      } else if (moisture > 0.66 && temperature >= 0.42 && temperature <= 0.62) {
        biome = 'SWAMP';
        borderStrength = clamp(
          Math.min(moisture - 0.66, temperature - 0.42, 0.62 - temperature) / 0.06,
          0,
          1
        );
      } else if (temperature > 0.52 && moisture > 0.57) {
        biome = 'JUNGLE';
        borderStrength = clamp(Math.min(temperature - 0.52, moisture - 0.57) / 0.07, 0, 1);
      } else {
        biome = 'NORMAL';
        borderStrength = clamp(Math.min(d - 48, 20) / 20, 0.3, 1);
      }
    } else {
      borderStrength = d < 32 ? 1 : clamp((48 - d) / 16, 0, 1);
    }

    return { biome, temperature, moisture, borderStrength };
  }

  sample(tx: number, ty: number): TerrainSample {
    const d = Math.sqrt(tx * tx + ty * ty);
    const s = clamp(d / 72, 0, 1);

    const { biome, temperature, moisture, borderStrength } = this.classifyBiome(tx, ty, d, s);

    // Domain-warped terrain height & connected macro rivers/oceans
    const warpX = this.warpXNoise.noise2D(tx * 0.011, ty * 0.011) * 9.5;
    const warpY = this.warpYNoise.noise2D(tx * 0.011 + 120, ty * 0.011 - 120) * 9.5;
    const wx = tx + warpX;
    const wy = ty + warpY;

    const n1 = this.elevNoise.normalized(wx * 0.008, wy * 0.008);
    const n2 = this.elevNoise.normalized(wx * 0.024, wy * 0.024);
    const n3 = this.elevNoise.normalized(wx * 0.075, wy * 0.075);
    let elevation = 0.66 * n1 + 0.24 * n2 + 0.10 * n3;

    if (this.preset === 'archipelago') {
      elevation = elevation * 0.92 - 0.10;
    } else if (this.preset === 'highlands') {
      elevation = elevation * 1.08 + 0.08;
    }

    // Connected oceans (wide basins) and continuous rivers with MINIMUM WIDTH >= 6-7 blocks!
    // Low-frequency ridge channel guarantees smooth connected waterways >= 6-12 tiles wide.
    const channelBand = Math.abs(this.ridgeNoise.noise2D(wx * 0.0046 - 300, wy * 0.0046 + 700));
    const isConnectedRiver = d > 18 && channelBand < 0.078;
    const isConnectedOcean = d > 22 && n1 < 0.255 && elevation < 0.38;

    // Multi-level hills ONLY strictly inside a single biome (borderStrength > 0.38), never straddling 2 biomes.
    const isBiomeInterior = borderStrength > 0.38;

    // Starter Showcase Region (safe dry origin hub + nearby hill purely inside starter NORMAL biome + connected cove)
    const hillWarp = this.warpYNoise.noise2D(tx * 0.26 - 17, ty * 0.26 + 23) * 1.1;
    const hillDist = Math.hypot((tx + 8.5) * 0.92, (ty + 8.5) * 0.95) + hillWarp;

    // Connected cove arm east of spawn (minimum 7 blocks wide)
    const starterBay = tx >= 9 && tx <= 24 && Math.abs(ty - Math.sin(tx * 0.25) * 1.6) <= 3.6;

    let isWaterTile = false;
    let isDeepWater = false;

    if (d <= 6.5) {
      // Safe plain spawn hub
      elevation = clamp(elevation, 0.48, 0.56);
    } else if (hillDist <= 2.2 && d > 7.0) {
      elevation = 0.79;
    } else if (hillDist <= 4.6 && d > 6.5) {
      elevation = 0.67;
    } else if (starterBay) {
      isWaterTile = true;
      isDeepWater = Math.abs(ty - Math.sin(tx * 0.25) * 1.6) <= 1.8 && tx >= 12 && tx <= 21;
      elevation = isDeepWater ? 0.22 : 0.32;
    } else if (isConnectedOcean || isConnectedRiver) {
      // Water strictly sits on plain land level (heightTier === 1), never on highlands or peaks!
      if (elevation < 0.72) {
        isWaterTile = true;
        isDeepWater = isConnectedOcean ? n1 < 0.18 : channelBand < 0.036;
        elevation = isDeepWater ? 0.22 : 0.32;
      }
    } else if (!isBiomeInterior) {
      // Smooth flat plain transition between neighboring biomes
      elevation = clamp(elevation, 0.46, 0.56);
    }

    // Discrete multi-tier height mapping:
    // Water is strictly plain-level heightTier 1 (visual surface sits -0.5 blocks lower than surrounding land).
    let heightTier = 1;
    if (!isWaterTile) {
      if (elevation < 0.59) {
        heightTier = 1;
      } else if (elevation < 0.74) {
        heightTier = 2;
      } else if (elevation < 0.86) {
        heightTier = 3;
      } else {
        heightTier = 4;
      }
      if (!isBiomeInterior && heightTier > 1) {
        heightTier = 1;
      }
    }

    const canopy = this.canopyNoise.normalized(tx * 0.022 + 400, ty * 0.022 - 400);
    let subRegion: SubRegionKind = canopy > 0.56 ? 'dense_forest' : canopy > 0.34 ? 'forest' : 'clearing';
    if (biome === 'SNOW') subRegion = 'snow';
    else if (biome === 'TAIGA') subRegion = 'taiga';
    else if (biome === 'DESERT') subRegion = 'desert';
    else if (biome === 'SAVANNA') subRegion = 'savanna';
    else if (biome === 'SWAMP') subRegion = 'swamp';
    else if (biome === 'JUNGLE') subRegion = 'jungle';

    const ridge = 1 - Math.abs(this.ridgeNoise.noise2D(wx * 0.016 + 500, wy * 0.016 + 500));
    const curveTrailToHill = tx <= 0 && tx >= -6 && ty === Math.round(tx * 0.85);
    const curveTrailToBay = ty === 0 && tx >= 2 && tx <= 8;
    const isStarterTrail = curveTrailToHill || curveTrailToBay;
    const isPath = !isWaterTile && (isStarterTrail || (elevation >= 0.42 && elevation <= 0.83 && ridge > 0.946));

    // Volcanic caldera pockets (half-block lowered lava basins walled by basalt ash inside hot peaks)
    const volcanicPocket =
      !isWaterTile &&
      heightTier >= 3 &&
      temperature > 0.48 &&
      d > 42 &&
      n3 > 0.72 &&
      biome !== 'SNOW';

    let tile: TileId;
    if (isWaterTile) {
      if (isPath && !starterBay && !isDeepWater && biome !== 'SNOW') {
        tile = TileId.STEPPING_STONES;
      } else {
        tile = isDeepWater ? TileId.DEEP_WATER : TileId.SHALLOW_WATER;
      }
    } else if (volcanicPocket) {
      tile = n3 > 0.80 ? TileId.LAVA_CRUST : TileId.BASALT_ASH;
    } else if (isPath && biome !== 'SNOW') {
      tile = biome === 'DESERT' ? TileId.SANDSTONE : elevation > 0.74 ? TileId.CRACKED_SLATE : TileId.DIRT_PATH;
    } else {
      switch (biome) {
        case 'DESERT':
          tile = heightTier >= 2 ? TileId.SANDSTONE : TileId.DESERT_SAND;
          break;
        case 'SNOW':
          tile = elevation > 0.79 ? TileId.ICE : TileId.SNOW;
          break;
        case 'JUNGLE':
          tile = canopy > 0.68 ? TileId.OVERGROWN_TURF : TileId.JUNGLE_GRASS;
          break;
        case 'SWAMP':
          tile = TileId.SWAMP_MUD;
          break;
        case 'SAVANNA':
          tile = TileId.SAVANNA_GRASS;
          break;
        case 'TAIGA':
          tile = canopy > 0.56 ? TileId.OVERGROWN_TURF : canopy > 0.36 ? TileId.GRASS : TileId.FLOWER_MEADOW;
          break;
        case 'NORMAL':
        default:
          if (canopy > 0.72) {
            tile = TileId.OVERGROWN_TURF;
          } else {
            tile = canopy < 0.32 ? TileId.FLOWER_MEADOW : TileId.GRASS;
          }
          break;
      }
    }

    return {
      elevation,
      heightTier,
      temperature,
      moisture,
      biome,
      subRegion,
      tile,
      isPath,
    };
  }
}
