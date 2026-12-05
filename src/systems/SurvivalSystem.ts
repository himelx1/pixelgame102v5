import {
  DEHYDRATION_HP_DRAIN,
  EXHAUSTION_HP_DRAIN,
  HUNGER_BASE_DRAIN,
  HUNGER_DESERT_DAY_DRAIN,
  HYPOTHERMIA_HP_DRAIN,
  SLEEP_BASE_DRAIN,
  SLEEP_NIGHT_DRAIN_MULT,
  SLEEP_STAGE1_THRESHOLD,
  SLEEP_STAGE2_THRESHOLD,
  STARVATION_HP_DRAIN,
  THIRST_BASE_DRAIN,
  THIRST_DESERT_DAY_DRAIN,
  THIRST_SNOW_DRAIN,
  WARMTH_COMFORT_RATE,
  WARMTH_NIGHT_DRAIN,
  WARMTH_SNOW_DRAIN,
  WARMTH_SNOW_NIGHT_DRAIN,
  WARMTH_STORM_DRAIN,
  WARMTH_WATER_DRAIN,
} from '../config/constants';
import { ITEM_DEFINITIONS } from '../config/items';
import { STRUCTURE_DEFINITIONS } from '../config/structures';
import { EventBus } from '../core/EventBus';
import { PlayerState, SleepDeprivationStage, WeatherData } from '../core/Types';
import { clamp, dist2D } from '../utils/MathUtils';
import { getTimePhase, isPrecipitatingWeather } from '../world/EnvironmentSim';
import { WorldManager } from '../world/WorldManager';
import { GatheringSystem } from './GatheringSystem';
import { InventorySystem } from './InventorySystem';

export function getSleepDeprivationStage(sleep: number): SleepDeprivationStage {
  if (sleep <= 0) return 3;
  if (sleep <= SLEEP_STAGE2_THRESHOLD) return 2;
  if (sleep <= SLEEP_STAGE1_THRESHOLD) return 1;
  return 0;
}

export function getSurvivalSpeedMultiplier(player: PlayerState): number {
  let mult = 1.0;
  if (player.stats.thirst < 10) mult *= 0.72;
  else if (player.stats.thirst < 25) mult *= 0.85;

  const sleepStage = getSleepDeprivationStage(player.stats.sleep);
  if (sleepStage === 1) mult *= 0.94;
  else if (sleepStage === 2) mult *= 0.84;
  else if (sleepStage === 3) mult *= 0.72;

  return mult;
}

export function getStaminaRegenMultiplier(player: PlayerState): number {
  let mult = 1.0;
  if (player.stats.hunger < 25) mult *= 0.55;
  if (player.stats.thirst < 25) mult *= 0.72;
  const sleepStage = getSleepDeprivationStage(player.stats.sleep);
  if (sleepStage === 1) mult *= 0.84;
  else if (sleepStage === 2) mult *= 0.62;
  else if (sleepStage === 3) mult *= 0.4;

  for (const buff of player.buffs ?? []) {
    if (buff.kind === 'stamina') mult *= buff.multiplier;
  }
  return mult;
}

export function getClothingInsulation(player: PlayerState): {
  coldResist: number;
  heatResist: number;
  rainProtect: number;
  fireResist: number;
  slipResist: number;
  lightAura: number;
  coldImmune: boolean;
} {
  let coldResist = 0;
  let heatResist = 0;
  let rainProtect = 0;
  let fireResist = 0;
  let slipResist = 0;
  let lightAura = 0;
  let coldImmune = false;
  const eq = player.equipment;
  if (eq) {
    for (const slot of [eq.head, eq.torso, eq.legs, eq.back, eq.accessory]) {
      if (!slot?.itemId) continue;
      const def = ITEM_DEFINITIONS[slot.itemId];
      if (!def) continue;
      coldResist += def.warmthBonus ?? 0;
      heatResist += def.heatResistBonus ?? 0;
      rainProtect += def.rainProtectBonus ?? 0;
      fireResist += def.fireResistBonus ?? 0;
      slipResist += def.slipResistBonus ?? 0;
      lightAura += def.lightAuraBonus ?? 0;
    }
  }
  for (const buff of player.buffs ?? []) {
    if (buff.kind === 'warmth') coldResist += 0.28;
    if (buff.kind === 'heat_resist') heatResist += 0.35;
    if (buff.kind === 'fire_resist') fireResist += 0.55;
    if (buff.kind === 'cold_immune') {
      coldImmune = true;
      coldResist += 0.65;
    }
  }
  return {
    coldResist: clamp(coldResist, 0, 0.92),
    heatResist: clamp(heatResist, 0, 0.92),
    rainProtect: clamp(rainProtect, 0, 0.94),
    fireResist: clamp(fireResist, 0, 0.95),
    slipResist: clamp(slipResist, 0, 1),
    lightAura,
    coldImmune,
  };
}

export class SurvivalSystem {
  private warnCooldown = 0;
  private burnWarnCooldown = 0;
  private burnParticleTimer = 0;

  constructor(
    private readonly world: WorldManager,
    private readonly inventory: InventorySystem,
    private readonly gathering: GatheringSystem,
    private readonly events: EventBus
  ) {}

  update(
    player: PlayerState,
    worldTime: number,
    weather: WeatherData,
    dt: number,
    isInsideTent = false
  ): boolean {
    if (player.deathTimer > 0) {
      player.deathTimer -= dt;
      if (player.deathTimer <= 0) {
        this.respawnPlayer(player);
      }
      return false;
    }

    player.survivalTimeSeconds += dt;
    if (this.warnCooldown > 0) this.warnCooldown -= dt;
    if (this.burnWarnCooldown > 0) this.burnWarnCooldown -= dt;
    if (this.burnParticleTimer > 0) this.burnParticleTimer -= dt;

    // Tick active food buffs
    if (player.buffs && player.buffs.length > 0) {
      for (let i = player.buffs.length - 1; i >= 0; i--) {
        player.buffs[i].remainingSeconds -= dt;
        if (player.buffs[i].remainingSeconds <= 0) {
          player.buffs.splice(i, 1);
        }
      }
    }

    const phase = getTimePhase(worldTime);
    const isDay = phase === 'MORNING' || phase === 'AFTERNOON';
    const isNight = phase === 'NIGHT' || phase === 'MIDNIGHT';
    const biome = player.currentBiome;

    let nearCampfire = false;
    let inShelter = isInsideTent;
    let warmthGain = 0;
    let minLavaDist = 99;
    const isRaining = weather.precipitation === 'RAIN' && isPrecipitatingWeather(weather.state);

    if (!isInsideTent) {
      const scarecrows: { wx: number; wy: number }[] = [];
      for (const s of this.world.structures.values()) {
        if (s.kind === 'scarecrow') scarecrows.push(s);
      }

      for (const s of this.world.structures.values()) {
        const def = STRUCTURE_DEFINITIONS[s.kind];

        if (s.passiveTimer && s.passiveTimer > 0) {
          s.passiveTimer = Math.max(0, s.passiveTimer - dt);
        }

        if (s.kind === 'farm' && (s.growthTimer ?? 0) > 0) {
          const nearScarecrow = scarecrows.some((sc) => dist2D(sc.wx, sc.wy, s.wx, s.wy) <= 4.2);
          const boost = (isRaining ? 1.8 : 1.0) * (s.watered ? 1.8 : 1.0) * (nearScarecrow ? 1.65 : 1.0);
          s.growthTimer = Math.max(0, (s.growthTimer ?? 0) - dt * boost);
        }

        if (s.kind === 'rain_barrel' && isRaining) {
          s.waterLevel = clamp((s.waterLevel ?? 0) + dt * 4, 0, 100);
        }

        const d = dist2D(player.wx, player.wy, s.wx, s.wy);
        if (s.isActive && def.warmthRadius > 0 && d <= def.warmthRadius) {
          if (s.kind === 'campfire' || s.kind === 'furnace') nearCampfire = true;
          warmthGain += def.warmthRate;
        }
        if (def.shelterRadius > 0 && d <= def.shelterRadius) {
          inShelter = true;
        }
      }

      // Check proximity to sunken molten lava pools (TileId.LAVA_CRUST = 22)
      const ptx = Math.floor(player.wx);
      const pty = Math.floor(player.wy);
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          if (this.world.getTileAt(ptx + ox, pty + oy) === 22) {
            const ld = dist2D(player.wx, player.wy, ptx + ox + 0.5, pty + oy + 0.5);
            if (ld < minLavaDist) minLavaDist = ld;
          }
        }
      }
      if (minLavaDist <= 2.2) {
        warmthGain += 16;
      }
    }

    player.nearCampfire = nearCampfire;
    player.inShelter = inShelter;

    const insulation = getClothingInsulation(player);

    // Lava proximity burning: ignites body and drains HP unless shielded by fire_guard_vest / obsidian_charm
    if (!isInsideTent && minLavaDist <= 1.25 && !player.isJumping && insulation.fireResist < 0.9) {
      player.burnTimer = Math.max(player.burnTimer ?? 0, 2.4);
    }
    if (player.inWater && (player.burnTimer ?? 0) > 0) {
      player.burnTimer = 0;
      this.gathering.spawnParticles(player.wx, player.wy, 'smoke', '#d8f0ff', 5);
    }

    // Sitting restores focus/sleep & stamina gently
    if (player.isSitting) {
      player.stats.sleep = clamp(player.stats.sleep + 3.4 * dt, 0, player.stats.maxSleep);
      player.stats.stamina = clamp(player.stats.stamina + 9 * dt, 0, player.stats.maxStamina);
    }

    // Hunger drain
    const hungerDrain = biome === 'DESERT' && isDay ? HUNGER_DESERT_DAY_DRAIN : HUNGER_BASE_DRAIN;
    player.stats.hunger = clamp(player.stats.hunger - hungerDrain * dt, 0, player.stats.maxHunger);

    // Thirst drain (heat-resistant clothing slows desert/savanna/jungle evaporation!)
    let thirstDrain = THIRST_BASE_DRAIN;
    if ((biome === 'DESERT' || biome === 'SAVANNA') && isDay) {
      thirstDrain = THIRST_DESERT_DAY_DRAIN * (1 - insulation.heatResist * 0.65);
    } else if (biome === 'SNOW' || biome === 'TAIGA') {
      thirstDrain = THIRST_SNOW_DRAIN;
    } else if (biome === 'JUNGLE' && isDay) {
      thirstDrain = THIRST_BASE_DRAIN * 1.15 * (1 - insulation.heatResist * 0.4);
    }
    player.stats.thirst = clamp(player.stats.thirst - thirstDrain * dt, 0, player.stats.maxThirst);

    // Sleep / Energy drain
    const sleepDrain =
      SLEEP_BASE_DRAIN *
      (isNight ? SLEEP_NIGHT_DRAIN_MULT : 1.0) *
      (isInsideTent ? 0.25 : inShelter ? 0.65 : 1.0);
    player.stats.sleep = clamp(player.stats.sleep - sleepDrain * dt, 0, player.stats.maxSleep);

    // Warmth simulation with cold/rain clothing, cold immunity & storm chills
    let warmthDrain = 0;
    if (biome === 'SNOW' || biome === 'TAIGA') {
      const baseSnow = isNight ? WARMTH_SNOW_NIGHT_DRAIN : WARMTH_SNOW_DRAIN;
      warmthDrain = biome === 'TAIGA' ? baseSnow * 0.72 : baseSnow;
    } else if (isNight) {
      warmthDrain = WARMTH_NIGHT_DRAIN * (phase === 'MIDNIGHT' ? 1.25 : 1.0);
    }

    const stormOutside = isPrecipitatingWeather(weather.state) && !inShelter;
    if (stormOutside) {
      warmthDrain += WARMTH_STORM_DRAIN * weather.intensity * (1 - insulation.rainProtect);
      if (isNight && (weather.state === 'STORM' || weather.state === 'SNOWSTORM')) {
        warmthDrain += WARMTH_STORM_DRAIN * 0.65 * (1 - insulation.coldResist);
      }
    }

    if (player.inWater && !player.ridingRaft && !isInsideTent) {
      warmthDrain += WARMTH_WATER_DRAIN * (player.isSwimming ? 1.25 : 0.75) * (1 - insulation.coldResist * 0.45);
    }

    warmthDrain *= insulation.coldImmune ? 0.1 : 1 - insulation.coldResist;

    if (player.equippedTool === 'torch') {
      warmthDrain *= 0.45;
      this.inventory.damageSelectedTool(player, dt * 0.5);
    }

    if (inShelter) {
      warmthDrain *= 0.25;
    }

    if (warmthGain > 0) {
      player.stats.warmth = clamp(player.stats.warmth + (warmthGain - warmthDrain) * dt, 0, player.stats.maxWarmth);
    } else if (warmthDrain > 0) {
      player.stats.warmth = clamp(player.stats.warmth - warmthDrain * dt, 0, player.stats.maxWarmth);
    } else {
      player.stats.warmth = clamp(player.stats.warmth + WARMTH_COMFORT_RATE * dt, 0, player.stats.maxWarmth);
    }

    // Freezing status during cold nighttime storms or hypothermia
    player.isFreezing =
      !isInsideTent &&
      !insulation.coldImmune &&
      (player.stats.warmth < 25 || (isNight && stormOutside && insulation.coldResist < 0.45 && player.stats.warmth < 60));

    // Active burn HP drain & ember particles
    let burnHpLoss = 0;
    if ((player.burnTimer ?? 0) > 0 && !isInsideTent) {
      player.burnTimer = Math.max(0, (player.burnTimer ?? 0) - dt);
      burnHpLoss = 8.5 * (1 - insulation.fireResist);
      if (this.burnParticleTimer <= 0) {
        this.burnParticleTimer = 0.16;
        this.gathering.spawnParticles(player.wx, player.wy, 'fire', '#ff7024', 2);
      }
      if (this.burnWarnCooldown <= 0 && burnHpLoss > 0.5) {
        this.burnWarnCooldown = 3.2;
        this.events.emit('audio:play', { sound: 'campfire' });
        this.events.emit('ui:notify', {
          kind: 'warning',
          title: 'Lava Burn!',
          subtitle: 'Step away from molten pools or equip Fire Guard gear',
        });
      }
    }

    let hpLoss = burnHpLoss;
    let dangerReason = burnHpLoss > 0.5 ? 'Burning' : '';
    if (player.stats.hunger <= 0) {
      hpLoss += STARVATION_HP_DRAIN;
      dangerReason = dangerReason ? `${dangerReason} & Starving` : 'Starving';
    }
    if (player.stats.thirst <= 0) {
      hpLoss += DEHYDRATION_HP_DRAIN;
      dangerReason = dangerReason ? `${dangerReason} & Dehydrated` : 'Dehydrated';
    }
    if (player.stats.warmth <= 0) {
      hpLoss += HYPOTHERMIA_HP_DRAIN;
      dangerReason = dangerReason ? `${dangerReason} & Freezing` : 'Freezing';
    }
    if (getSleepDeprivationStage(player.stats.sleep) === 3) {
      hpLoss += EXHAUSTION_HP_DRAIN;
      dangerReason = dangerReason ? `${dangerReason} & Exhausted` : 'Exhausted';
    }

    if (hpLoss > 0) {
      player.stats.health = clamp(player.stats.health - hpLoss * dt, 0, player.stats.maxHealth);
      if (this.warnCooldown <= 0) {
        this.warnCooldown = 5;
        player.hurtTimer = 0.25;
        this.events.emit('player:damaged', { amount: hpLoss, reason: dangerReason });
        this.events.emit('audio:play', { sound: 'damage' });
        this.events.emit('ui:notify', {
          kind: 'warning',
          title: dangerReason,
          subtitle: 'Health is dropping!',
        });
      }
    } else if (
      player.stats.hunger > 60 &&
      player.stats.thirst > 60 &&
      player.stats.warmth > 50 &&
      player.stats.sleep > 25 &&
      player.stats.health < player.stats.maxHealth
    ) {
      player.stats.health = clamp(player.stats.health + 0.9 * dt, 0, player.stats.maxHealth);
    }

    if (player.stats.health <= 0) {
      this.handleDeath(player);
      return true;
    }
    return false;
  }

  private handleDeath(player: PlayerState): void {
    player.stats.health = 0;
    player.deathTimer = 2.0;
    player.animState = 'death';

    const dropped = this.inventory.dropPercentRawMaterials(player.inventory, 0.3);
    for (let i = 0; i < dropped.length; i++) {
      this.gathering.spawnDrop(dropped[i].itemId, dropped[i].count, player.wx, player.wy, i);
    }

    this.events.emit('player:died', { wx: player.wx, wy: player.wy });
    this.events.emit('audio:play', { sound: 'damage' });
  }

  private respawnPlayer(player: PlayerState): void {
    player.wx = player.respawnWx;
    player.wy = player.respawnWy;
    player.vx = 0;
    player.vy = 0;
    player.deathTimer = 0;
    player.animState = 'respawn';
    player.stats.health = 85;
    player.stats.hunger = 75;
    player.stats.thirst = 75;
    player.stats.warmth = 90;
    player.stats.sleep = 90;
    player.stats.stamina = player.stats.maxStamina;

    this.events.emit('player:respawned', { wx: player.wx, wy: player.wy });
    this.events.emit('ui:notify', {
      kind: 'info',
      title: 'Recovered at Safe Haven',
      subtitle: '30% of unlocked raw supplies were left where you fell',
    });
  }
}
