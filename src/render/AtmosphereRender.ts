import { BiomeId, SeasonKind, WeatherData } from '../core/Types';
import { clamp, lerp } from '../utils/MathUtils';

interface AmbientColor {
  r: number;
  g: number;
  b: number;
  darkness: number;
}

export class AtmosphereRender {
  getAmbientOverlay(worldTime: number, weather: WeatherData, season: SeasonKind = 'SPRING'): AmbientColor {
    const t = ((worldTime % 1) + 1) % 1;

    let r = 10;
    let g = 16;
    let b = 36;
    let darkness = 0;

    // Smooth 5-minute full solar curve from midnight -> rose dawn -> bright noon -> amber dusk -> indigo night
    if (t < 0.20) {
      r = 10; g = 16; b = 38; darkness = 0.56;
    } else if (t < 0.27) {
      const k = (t - 0.20) / 0.07;
      const smooth = k * k * (3 - 2 * k);
      r = lerp(10, 92, smooth);
      g = lerp(16, 48, smooth);
      b = lerp(38, 34, smooth);
      darkness = lerp(0.56, 0.18, smooth);
    } else if (t < 0.34) {
      const k = (t - 0.27) / 0.07;
      const smooth = k * k * (3 - 2 * k);
      r = lerp(92, 12, smooth);
      g = lerp(48, 16, smooth);
      b = lerp(34, 24, smooth);
      darkness = lerp(0.18, 0, smooth);
    } else if (t < 0.66) {
      darkness = 0;
    } else if (t < 0.76) {
      const k = (t - 0.66) / 0.10;
      const smooth = k * k * (3 - 2 * k);
      r = lerp(12, 94, smooth);
      g = lerp(16, 42, smooth);
      b = lerp(24, 38, smooth);
      darkness = lerp(0, 0.28, smooth);
    } else if (t < 0.86) {
      const k = (t - 0.76) / 0.10;
      const smooth = k * k * (3 - 2 * k);
      r = lerp(94, 14, smooth);
      g = lerp(42, 20, smooth);
      b = lerp(38, 44, smooth);
      darkness = lerp(0.28, 0.48, smooth);
    } else if (t < 0.96) {
      const k = (t - 0.86) / 0.10;
      const smooth = k * k * (3 - 2 * k);
      r = lerp(14, 10, smooth);
      g = lerp(20, 16, smooth);
      b = lerp(44, 38, smooth);
      darkness = lerp(0.48, 0.56, smooth);
    } else {
      r = 10; g = 16; b = 38; darkness = 0.56;
    }

    if (season === 'AUTUMN' && darkness < 0.3) {
      r = lerp(r, 82, 0.14);
      g = lerp(g, 48, 0.12);
    } else if (season === 'WINTER') {
      b = lerp(b, 56, 0.18);
      if (t >= 0.34 && t < 0.66) darkness = 0.05;
    }

    if (weather.state === 'FOG') {
      r = lerp(r, 140, 0.36);
      g = lerp(g, 156, 0.36);
      b = lerp(b, 168, 0.36);
      darkness = clamp(darkness + 0.08, 0, 0.64);
    } else if (weather.intensity > 0) {
      darkness = clamp(darkness + weather.intensity * 0.16, 0, 0.68);
    }

    // Lightning illumination punch reduces darkness momentarily
    if (weather.lightningFlash > 0.05) {
      darkness = Math.max(0.04, darkness - weather.lightningFlash * 0.45);
    }

    return { r: Math.round(r), g: Math.round(g), b: Math.round(b), darkness };
  }

  /**
   * Smoothly shifting shadow offset & alpha driven by 5-minute solar position.
   */
  getDynamicShadowVector(worldTime: number, weather: WeatherData): { x: number; y: number; alpha: number } {
    const t = ((worldTime % 1) + 1) % 1;
    // Solar arc from dawn (0.25) to dusk (0.75)
    const daySin = Math.sin((t - 0.25) * Math.PI * 2);
    const x = Math.sin((t - 0.5) * Math.PI * 2) * 5.2;
    const y = 2.0 + (1 - Math.max(0.15, Math.abs(daySin))) * 1.4;
    const baseAlpha = t >= 0.24 && t <= 0.78 ? 0.34 : 0.22;
    const weatherFade = 1 - weather.intensity * 0.45;
    return { x, y, alpha: Math.max(0.12, baseAlpha * weatherFade) };
  }

  renderCloudShadows(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    worldTime: number,
    weather: WeatherData,
    elapsed: number,
    camX: number,
    camY: number
  ): void {
    const t = ((worldTime % 1) + 1) % 1;
    if (t < 0.25 || t > 0.76) return;
    const baseOpacity =
      weather.state === 'CLOUDY'
        ? 0.09
        : weather.state === 'CLEAR'
          ? 0.055
          : 0.04;

    ctx.save();
    ctx.fillStyle = `rgba(14, 24, 38, ${baseOpacity})`;
    for (let i = 0; i < 4; i++) {
      const periodW = width + 520;
      const sx = (((elapsed * (16 + i * 4) + i * 310 - camX * 14) % periodW) + periodW) % periodW - 260;
      const sy = (((i * 190 - camY * 8 + Math.sin(elapsed * 0.15 + i) * 30) % (height + 160)) + (height + 160)) % (height + 160) - 80;
      const rw = 160 + (i % 2) * 55;
      const rh = 64 + (i % 3) * 14;
      for (let row = -3; row <= 3; row++) {
        const span = Math.round(rw * (1 - Math.abs(row) * 0.18));
        ctx.fillRect(Math.round(sx - span * 0.5), Math.round(sy + row * (rh * 0.14)), span, Math.round(rh * 0.14));
      }
    }
    ctx.restore();
  }

  renderSunbeams(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    worldTime: number,
    weather: WeatherData,
    elapsed: number
  ): void {
    if (weather.intensity > 0.35 || weather.state === 'FOG') return;
    const t = ((worldTime % 1) + 1) % 1;
    let strength = 0;
    if (t >= 0.24 && t <= 0.42) {
      strength = Math.sin(((t - 0.24) / 0.18) * Math.PI) * 0.095;
    } else if (t >= 0.6 && t <= 0.76) {
      strength = Math.sin(((t - 0.6) / 0.16) * Math.PI) * 0.115;
    }
    if (strength <= 0.01) return;

    ctx.save();
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(elapsed * 0.25 + i * 1.4) * 28;
      const xStart = width * (0.12 + i * 0.23) + sway;
      const rayW = 75 + (i % 2) * 35;
      const grad = ctx.createLinearGradient(xStart, 0, xStart + 180, height * 0.88);
      grad.addColorStop(0, `rgba(255, 236, 178, ${strength})`);
      grad.addColorStop(1, 'rgba(255, 236, 178, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(xStart, 0);
      ctx.lineTo(xStart + rayW, 0);
      ctx.lineTo(xStart + rayW + 210, height);
      ctx.lineTo(xStart + 210, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  renderSkyDetails(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    worldTime: number,
    elapsed: number,
    biome?: BiomeId,
    season: SeasonKind = 'SPRING'
  ): void {
    const t = ((worldTime % 1) + 1) % 1;
    const nightAlpha =
      t >= 0.80 || t <= 0.21
        ? 0.48
        : t > 0.72 && t < 0.80
          ? ((t - 0.72) / 0.08) * 0.48
          : 0;
    if (nightAlpha <= 0.02) return;

    ctx.save();

    const showAurora =
      biome === 'SNOW' || biome === 'TAIGA' || season === 'WINTER';
    if (showAurora && nightAlpha > 0.22) {
      const auroraAlpha = (nightAlpha - 0.22) * 0.42;
      for (let band = 0; band < 3; band++) {
        const baseY = 26 + band * 18;
        ctx.fillStyle =
          band === 0
            ? `rgba(74, 242, 168, ${auroraAlpha})`
            : band === 1
              ? `rgba(88, 212, 245, ${auroraAlpha * 0.8})`
              : `rgba(176, 124, 245, ${auroraAlpha * 0.65})`;
        for (let sx = 0; sx < width; sx += 16) {
          const wave = Math.sin(sx * 0.012 + elapsed * 0.55 + band * 1.3) * 14;
          const h = 10 + Math.cos(sx * 0.02 - elapsed * 0.4 + band) * 5;
          ctx.fillRect(sx, Math.round(baseY + wave), 14, Math.max(4, Math.round(h)));
        }
      }
    }

    for (let i = 0; i < 20; i++) {
      const fx = (((i * 211 + 43) % 997) / 997) * width + Math.sin(elapsed * 1.1 + i) * 14;
      const fy = (((i * 347 + 61) % 991) / 991) * height * 0.85 + Math.cos(elapsed * 0.9 + i) * 10;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 2.1 + i * 1.7));
      ctx.fillStyle =
        season === 'WINTER'
          ? `rgba(195, 235, 255, ${nightAlpha * twinkle * 0.64})`
          : `rgba(215, 248, 150, ${nightAlpha * twinkle * 0.68})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
    ctx.restore();
  }

  renderWeather(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    weather: WeatherData,
    elapsed: number,
    densityScale: number,
    season: SeasonKind = 'SPRING'
  ): void {
    if (weather.lightningFlash > 0) {
      ctx.fillStyle = `rgba(225, 240, 255, ${weather.lightningFlash * 0.45})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Layered valley fog & storm visibility cone
    if (weather.state === 'FOG' || weather.state === 'STORM' || weather.state === 'SNOWSTORM') {
      ctx.save();
      const fogAlpha = weather.state === 'FOG' ? 0.16 + Math.sin(elapsed * 0.5) * 0.03 : 0.08;
      ctx.fillStyle = `rgba(195, 212, 222, ${fogAlpha})`;
      ctx.fillRect(0, 0, width, height);

      // Edge fog ring reducing distant visibility cleanly while keeping center clear
      const rad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * (weather.state === 'FOG' ? 0.22 : 0.34),
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.68
      );
      rad.addColorStop(0, 'rgba(180, 200, 214, 0)');
      rad.addColorStop(1, weather.state === 'FOG' ? 'rgba(175, 195, 208, 0.52)' : 'rgba(28, 38, 52, 0.36)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      if (weather.state === 'FOG') {
        ctx.fillStyle = `rgba(225, 236, 242, ${fogAlpha * 0.72})`;
        for (let i = 0; i < 5; i++) {
          const bx = ((elapsed * (16 + i * 6) + i * 240) % (width + 380)) - 380;
          const by = height * (0.14 + i * 0.17);
          ctx.fillRect(Math.round(bx), Math.round(by), 340, 42);
        }
        ctx.restore();
        return;
      }
      ctx.restore();
    }

    if ((season === 'SPRING' || season === 'AUTUMN') && weather.precipitation === 'NONE' && densityScale > 0.3) {
      const leafCount = Math.floor(14 * densityScale);
      ctx.save();
      ctx.fillStyle = season === 'SPRING' ? 'rgba(255, 206, 224, 0.72)' : 'rgba(228, 118, 42, 0.78)';
      for (let i = 0; i < leafCount; i++) {
        const sx = (((((i * 257 + 31) % 997) / 997) * width + elapsed * (32 + weather.windX * 45) + Math.sin(elapsed * 1.7 + i) * 22) % width + width) % width;
        const sy = ((((i * 397 + 17) % 991) / 991) * height + elapsed * (34 + (i % 3) * 9)) % height;
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 2);
      }
      ctx.restore();
    }

    if (weather.precipitation === 'NONE' || weather.intensity < 0.05) return;

    const baseCount =
      weather.state === 'STORM' || weather.state === 'SNOWSTORM'
        ? 125
        : weather.state === 'HEAVY_RAIN'
          ? 95
          : 58;
    const count = Math.floor(baseCount * weather.intensity * densityScale);

    if (weather.precipitation === 'RAIN') {
      ctx.strokeStyle =
        weather.state === 'STORM' || weather.state === 'HEAVY_RAIN'
          ? 'rgba(175, 218, 245, 0.55)'
          : 'rgba(175, 218, 245, 0.38)';
      ctx.lineWidth = weather.state === 'LIGHT_RAIN' ? 1.2 : 1.6;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const seedX = ((i * 197 + 53) % 997) / 997;
        const seedY = ((i * 313 + 91) % 991) / 991;
        const speed = (weather.state === 'LIGHT_RAIN' ? 420 : 580) + (i % 5) * 45;
        const rx = (((seedX * width + elapsed * weather.windX * 150) % width) + width) % width;
        const ry = (seedY * height + elapsed * speed) % height;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + weather.windX * 9, ry + (weather.state === 'LIGHT_RAIN' ? 10 : 15));
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(215, 242, 255, 0.42)';
      const splashCount = Math.floor(count * 0.18);
      for (let i = 0; i < splashCount; i++) {
        const tick = Math.floor(elapsed * 8 + i);
        const sx = ((tick * 173 + i * 97) % 997) / 997 * width;
        const sy = ((tick * 283 + i * 61) % 991) / 991 * height;
        ctx.fillRect(Math.round(sx), Math.round(sy), 4, 1);
      }
    } else if (weather.precipitation === 'SNOW') {
      ctx.fillStyle = 'rgba(245, 252, 255, 0.84)';
      const windSpeed = weather.state === 'SNOWSTORM' ? 145 : 55;
      for (let i = 0; i < count; i++) {
        const seedX = ((i * 223 + 19) % 997) / 997;
        const seedY = ((i * 389 + 47) % 991) / 991;
        const drift = Math.sin(elapsed * 1.8 + i) * 18;
        const sx = (((seedX * width + elapsed * weather.windX * windSpeed + drift) % width) + width) % width;
        const sy = (seedY * height + elapsed * (85 + (i % 4) * 22)) % height;
        const size = (i % 3) + 2;
        ctx.fillRect(Math.round(sx), Math.round(sy), size, size);
      }
    }
  }
}
