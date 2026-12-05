import { CharacterAppearance, EquipmentState, FacingDirection } from '../core/Types';
import {
  BEARD_NAMES,
  CHARACTER_PRESETS,
  EYE_COLORS,
  EYE_STYLE_NAMES,
  GLASSES_NAMES,
  HAIR_COLORS,
  HAIRSTYLE_NAMES,
  HAT_COLORS,
  HAT_NAMES,
  MUSTACHE_NAMES,
  OUTFIT_COLORS,
  PANTS_COLORS,
  SHIRT_STYLE_NAMES,
  SHOE_COLORS,
  SHOE_STYLE_NAMES,
  SKIN_TONES,
  generateCohesiveAppearance,
} from '../entities/Player';
import { PixelSpriteAtlas } from '../render/PixelSpriteAtlas';

const ROTATE_DIRS: FacingDirection[] = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
type CreatorTab = 'face' | 'hair' | 'hat' | 'outfit' | 'shoes';
type LockKey = NonNullable<CharacterAppearance['locks']> extends Partial<Record<infer K, boolean>> ? K : never;

export class CharacterCreatorUI {
  private modal: HTMLElement | null = null;
  private previewCanvas: HTMLCanvasElement | null = null;
  private animId = 0;
  private draft: CharacterAppearance = { ...CHARACTER_PRESETS[0], locks: {} };
  private equipment: EquipmentState | undefined;
  private facingIdx = 0;
  private activeTab: CreatorTab = 'hair';
  private animTime = 0;
  private onSave: ((appearance: CharacterAppearance) => void) | null = null;
  private onClose: (() => void) | null = null;

  get isOpen(): boolean {
    return this.modal !== null;
  }

  open(
    current: CharacterAppearance,
    equipment: EquipmentState | undefined,
    atlas: PixelSpriteAtlas,
    onSave: (appearance: CharacterAppearance) => void,
    onClose?: () => void
  ): void {
    this.close();
    this.draft = {
      ...current,
      locks: { ...(current.locks ?? {}) },
    };
    this.equipment = equipment;
    this.onSave = onSave;
    this.onClose = onClose ?? null;
    this.facingIdx = 0;
    this.activeTab = 'hair';

    const backdrop = document.createElement('div');
    backdrop.className = 'pf-modal-backdrop';
    backdrop.id = 'pf-wardrobe-modal';
    backdrop.innerHTML = `
      <div class="pf-panel pf-panel-wide" role="dialog" aria-label="Character Appearance Customizer">
        <div class="pf-panel-header">
          <div>
            <h2>Explorer Style Studio</h2>
            <p class="pf-panel-sub" data-role="archetype-label">Archetype: ${this.draft.archetype ?? 'Explorer'} · Lock parts you love &amp; tap New</p>
          </div>
          <button type="button" class="pf-btn pf-btn-ghost" data-action="close">Close</button>
        </div>

        <div class="pf-creator-layout">
          <div class="pf-creator-preview-col">
            <div class="pf-creator-stage">
              <canvas width="144" height="144" class="pf-creator-canvas"></canvas>
            </div>
            <div class="pf-creator-rot-row">
              <button type="button" class="pf-btn pf-btn-sm" data-action="rot-left">◀ Turn</button>
              <button type="button" class="pf-btn pf-btn-sm pf-btn-primary" data-action="new-style">New Look</button>
              <button type="button" class="pf-btn pf-btn-sm" data-action="rot-right">Turn ▶</button>
            </div>
            <div class="pf-creator-presets">
              <div class="pf-section-label">Archetype Presets</div>
              <div class="pf-preset-grid" id="pf-preset-grid"></div>
            </div>
            <div class="pf-creator-blueprint">
              <div class="pf-section-label">Style Code</div>
              <div class="pf-blueprint-row">
                <input type="text" class="pf-input" id="pf-blueprint-code" aria-label="Character Blueprint Code" />
                <button type="button" class="pf-btn pf-btn-sm" data-action="apply-code">Apply</button>
              </div>
            </div>
          </div>

          <div class="pf-creator-right-col">
            <div class="pf-tabs" data-role="creator-tabs">
              <button type="button" class="pf-tab" data-ctab="face">Face</button>
              <button type="button" class="pf-tab active" data-ctab="hair">Hair</button>
              <button type="button" class="pf-tab" data-ctab="hat">Hat</button>
              <button type="button" class="pf-tab" data-ctab="outfit">Outfit</button>
              <button type="button" class="pf-tab" data-ctab="shoes">Shoes</button>
            </div>
            <div class="pf-creator-controls-col" id="pf-creator-controls"></div>
          </div>
        </div>

        <div class="pf-panel-footer">
          <button type="button" class="pf-btn pf-btn-secondary" data-action="new-style">New Style</button>
          <button type="button" class="pf-btn pf-btn-primary" data-action="save">Save Explorer</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    this.modal = backdrop;
    this.previewCanvas = backdrop.querySelector('.pf-creator-canvas');

    backdrop.querySelectorAll<HTMLButtonElement>('[data-ctab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this.activeTab = (tabBtn.dataset.ctab as CreatorTab) ?? 'hair';
        backdrop.querySelectorAll('[data-ctab]').forEach((b) => b.classList.toggle('active', b === tabBtn));
        this.renderControls();
      });
    });

    this.renderPresets();
    this.renderControls();
    this.syncBlueprintInput();

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.close();
        return;
      }
      const btn = (e.target as HTMLElement).closest('button[data-action]') as HTMLButtonElement | null;
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'close') {
        this.close();
      } else if (action === 'rot-left') {
        this.facingIdx = (this.facingIdx + ROTATE_DIRS.length - 1) % ROTATE_DIRS.length;
      } else if (action === 'rot-right') {
        this.facingIdx = (this.facingIdx + 1) % ROTATE_DIRS.length;
      } else if (action === 'new-style') {
        this.draft = generateCohesiveAppearance(this.draft);
        this.updateArchetypeLabel();
        this.renderControls();
        this.syncBlueprintInput();
      } else if (action === 'apply-code') {
        this.applyBlueprintCode();
      } else if (action === 'save') {
        this.onSave?.({ ...this.draft, locks: { ...(this.draft.locks ?? {}) } });
        this.close();
      }
    });

    const tick = () => {
      if (!this.modal || !this.previewCanvas) return;
      this.animTime += 1 / 60;
      const ctx = this.previewCanvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
        atlas.drawPlayer(
          ctx,
          72,
          108,
          3.4,
          ROTATE_DIRS[this.facingIdx],
          'walk',
          this.animTime,
          'none',
          { x: 0, y: 2 },
          this.draft,
          this.equipment,
          false,
          false
        );
      }
      this.animId = requestAnimationFrame(tick);
    };
    this.animId = requestAnimationFrame(tick);
  }

  private updateArchetypeLabel(): void {
    const el = this.modal?.querySelector('[data-role="archetype-label"]');
    if (el) {
      el.textContent = `Style: ${this.draft.presetName ?? 'Explorer'} · Lock parts you want to keep & tap New Look`;
    }
  }

  private renderPresets(): void {
    const grid = this.modal?.querySelector('#pf-preset-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const preset of CHARACTER_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pf-btn pf-btn-sm';
      btn.textContent = preset.presetName ?? 'Preset';
      btn.addEventListener('click', () => {
        this.draft = { ...preset, locks: { ...(this.draft.locks ?? {}) } };
        this.updateArchetypeLabel();
        this.renderControls();
        this.syncBlueprintInput();
      });
      grid.appendChild(btn);
    }
  }

  private buildSectionHeader(title: string, lockKey?: LockKey): HTMLElement {
    const row = document.createElement('div');
    row.className = 'pf-creator-sec-head';
    const lbl = document.createElement('span');
    lbl.className = 'pf-section-label';
    lbl.textContent = title;
    row.appendChild(lbl);

    if (lockKey) {
      const locked = Boolean(this.draft.locks?.[lockKey]);
      const lockBtn = document.createElement('button');
      lockBtn.type = 'button';
      lockBtn.className = `pf-filter-chip ${locked ? 'active' : ''}`;
      lockBtn.textContent = locked ? 'Locked' : 'Lock';
      lockBtn.onclick = () => {
        this.draft.locks = { ...(this.draft.locks ?? {}), [lockKey]: !locked };
        this.renderControls();
      };
      row.appendChild(lockBtn);
    }
    return row;
  }

  private buildStepper(
    title: string,
    index: number,
    names: string[],
    onChange: (nextIdx: number) => void,
    lockKey?: LockKey
  ): HTMLElement {
    const block = document.createElement('div');
    block.className = 'pf-control-block';
    block.appendChild(
      this.buildSectionHeader(`${title} (${index + 1}/${names.length}): ${names[index] ?? ''}`, lockKey)
    );
    const nav = document.createElement('div');
    nav.className = 'pf-row-gap';

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'pf-btn pf-btn-sm';
    prev.textContent = '◀ Prev';
    prev.onclick = () => {
      onChange((index + names.length - 1) % names.length);
      this.renderControls();
      this.syncBlueprintInput();
    };

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'pf-btn pf-btn-sm';
    next.textContent = 'Next ▶';
    next.onclick = () => {
      onChange((index + 1) % names.length);
      this.renderControls();
      this.syncBlueprintInput();
    };

    nav.append(prev, next);
    block.appendChild(nav);
    return block;
  }

  private renderControls(): void {
    const root = this.modal?.querySelector('#pf-creator-controls');
    if (!root) return;
    root.innerHTML = '';

    if (this.activeTab === 'face') {
      root.appendChild(
        this.buildSwatches(
          'Skin Tone',
          SKIN_TONES,
          this.draft.skinTone,
          (hex) => {
            this.draft.skinTone = hex;
            this.syncBlueprintInput();
          },
          'skin'
        )
      );

      const eyeStyleBlock = document.createElement('div');
      eyeStyleBlock.className = 'pf-control-block';
      eyeStyleBlock.appendChild(this.buildSectionHeader('Eye Shape', 'eyes'));
      const eyeBtns = document.createElement('div');
      eyeBtns.className = 'pf-row-gap';
      for (const style of EYE_STYLE_NAMES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `pf-btn pf-btn-sm ${this.draft.eyeStyle === style ? 'pf-btn-primary' : ''}`;
        b.textContent = style[0].toUpperCase() + style.slice(1);
        b.onclick = () => {
          this.draft.eyeStyle = style;
          this.renderControls();
          this.syncBlueprintInput();
        };
        eyeBtns.appendChild(b);
      }
      eyeStyleBlock.appendChild(eyeBtns);
      root.appendChild(eyeStyleBlock);

      root.appendChild(
        this.buildSwatches('Eye Color', EYE_COLORS, this.draft.eyeColor, (hex) => {
          this.draft.eyeColor = hex;
          this.syncBlueprintInput();
        })
      );

      const cheekBlock = document.createElement('div');
      cheekBlock.className = 'pf-control-block';
      cheekBlock.appendChild(this.buildSectionHeader('Cheek & Face Accent', 'facial'));
      const cheekBtns = document.createElement('div');
      cheekBtns.className = 'pf-row-gap';
      for (const f of [
        { id: 'none', label: 'Clean' },
        { id: 'blush', label: 'Rosy Blush' },
        { id: 'freckles', label: 'Freckles' },
      ] as const) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `pf-btn pf-btn-sm ${this.draft.facialStyle === f.id ? 'pf-btn-primary' : ''}`;
        b.textContent = f.label;
        b.onclick = () => {
          this.draft.facialStyle = f.id;
          this.renderControls();
          this.syncBlueprintInput();
        };
        cheekBtns.appendChild(b);
      }
      cheekBlock.appendChild(cheekBtns);
      root.appendChild(cheekBlock);

      root.appendChild(
        this.buildStepper('Mustache', this.draft.mustacheStyle ?? 0, MUSTACHE_NAMES, (next) => {
          this.draft.mustacheStyle = next;
        })
      );
      root.appendChild(
        this.buildStepper('Beard', this.draft.beardStyle ?? 0, BEARD_NAMES, (next) => {
          this.draft.beardStyle = next;
        })
      );
      root.appendChild(
        this.buildStepper('Glasses', this.draft.glassesStyle ?? 0, GLASSES_NAMES, (next) => {
          this.draft.glassesStyle = next;
        })
      );
    } else if (this.activeTab === 'hair') {
      root.appendChild(
        this.buildStepper(
          'Hairstyle',
          this.draft.hairStyle,
          HAIRSTYLE_NAMES,
          (next) => {
            this.draft.hairStyle = next;
          },
          'hair'
        )
      );
      root.appendChild(
        this.buildSwatches('Hair Color', HAIR_COLORS, this.draft.hairColor, (hex) => {
          this.draft.hairColor = hex;
          this.syncBlueprintInput();
        })
      );
    } else if (this.activeTab === 'hat') {
      root.appendChild(
        this.buildStepper(
          'Hat & Headgear',
          this.draft.hatStyle ?? 0,
          HAT_NAMES,
          (next) => {
            this.draft.hatStyle = next;
          },
          'hat'
        )
      );
      root.appendChild(
        this.buildSwatches('Hat Color', HAT_COLORS, this.draft.hatColor ?? HAT_COLORS[0], (hex) => {
          this.draft.hatColor = hex;
          this.syncBlueprintInput();
        })
      );
    } else if (this.activeTab === 'outfit') {
      root.appendChild(
        this.buildStepper(
          'Top & Coat Style',
          this.draft.shirtStyle ?? 0,
          SHIRT_STYLE_NAMES,
          (next) => {
            this.draft.shirtStyle = next;
          },
          'outfit'
        )
      );
      root.appendChild(
        this.buildSwatches('Tunic / Coat Color', OUTFIT_COLORS, this.draft.outfitColor, (hex) => {
          this.draft.outfitColor = hex;
          this.syncBlueprintInput();
        })
      );
      root.appendChild(
        this.buildSwatches('Scarf / Trim Accent', OUTFIT_COLORS, this.draft.accentColor, (hex) => {
          this.draft.accentColor = hex;
          this.syncBlueprintInput();
        })
      );
      root.appendChild(
        this.buildSwatches('Trousers Color', PANTS_COLORS, this.draft.pantsColor ?? PANTS_COLORS[0], (hex) => {
          this.draft.pantsColor = hex;
          this.syncBlueprintInput();
        })
      );
    } else if (this.activeTab === 'shoes') {
      root.appendChild(
        this.buildStepper(
          'Footwear Style',
          this.draft.shoeStyle ?? 0,
          SHOE_STYLE_NAMES,
          (next) => {
            this.draft.shoeStyle = next;
          },
          'shoes'
        )
      );
      root.appendChild(
        this.buildSwatches('Footwear Color', SHOE_COLORS, this.draft.shoeColor ?? SHOE_COLORS[0], (hex) => {
          this.draft.shoeColor = hex;
          this.syncBlueprintInput();
        })
      );
    }
  }

  private buildSwatches(
    label: string,
    colors: string[],
    selected: string,
    onPick: (hex: string) => void,
    lockKey?: LockKey
  ): HTMLElement {
    const block = document.createElement('div');
    block.className = 'pf-control-block';
    block.appendChild(this.buildSectionHeader(label, lockKey));
    const grid = document.createElement('div');
    grid.className = 'pf-swatch-row';
    for (const hex of colors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pf-swatch ${selected.toLowerCase() === hex.toLowerCase() ? 'active' : ''}`;
      btn.style.background = hex;
      btn.title = hex;
      btn.onclick = () => {
        onPick(hex);
        this.renderControls();
      };
      grid.appendChild(btn);
    }
    block.appendChild(grid);
    return block;
  }

  private syncBlueprintInput(): void {
    const input = this.modal?.querySelector('#pf-blueprint-code') as HTMLInputElement | null;
    if (!input) return;
    try {
      input.value = btoa(JSON.stringify(this.draft));
    } catch {
      input.value = '';
    }
  }

  private applyBlueprintCode(): void {
    const input = this.modal?.querySelector('#pf-blueprint-code') as HTMLInputElement | null;
    if (!input || !input.value.trim()) return;
    try {
      const parsed = JSON.parse(atob(input.value.trim())) as Partial<CharacterAppearance>;
      if (parsed && typeof parsed.skinTone === 'string' && typeof parsed.hairStyle === 'number') {
        this.draft = {
          ...this.draft,
          ...parsed,
          hairStyle: Math.max(0, Math.min(HAIRSTYLE_NAMES.length - 1, Math.floor(parsed.hairStyle))),
        };
        this.updateArchetypeLabel();
        this.renderControls();
      }
    } catch {
      input.value = 'Invalid code';
    }
  }

  close(): void {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = 0;
    }
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
      this.previewCanvas = null;
      this.onClose?.();
    }
  }
}
