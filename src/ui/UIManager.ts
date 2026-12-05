import { BIOME_DEFINITIONS } from '../config/biomes';
import { ALL_BOOK_IDS, BOOK_ITEMS } from '../config/booksAndRelics';
import { ITEM_DEFINITIONS } from '../config/items';
import { SKILL_LABELS } from '../config/progression';
import { EventBus } from '../core/EventBus';
import {
  BookItemId,
  GameSettings,
  ItemId,
  PlayerState,
  SaveSlotMeta,
  WorldGenPreset,
  WorldStructure,
} from '../core/Types';
import { PixelSpriteAtlas } from '../render/PixelSpriteAtlas';
import { HUD } from './HUD';
import { NotificationUI } from './NotificationUI';
import { PWAInstallManager } from './PWAInstall';
import { TutorialUI } from './TutorialUI';

export interface TitleScreenCallbacks {
  onNewGame: (seed?: number, preset?: WorldGenPreset) => void;
  onContinue: () => void;
  onCustomizeTitle: () => void;
  onManageSaves: () => void;
  onOpenSettings: () => void;
}

export interface SaveSlotsModalActions {
  canSaveCurrent: boolean;
  onSelectLoad: (slotIndex: number) => Promise<void> | void;
  onSaveToSlot: (slotIndex: number) => Promise<void> | void;
  onDeleteSlot: (slotIndex: number) => Promise<void> | void;
  onExportJson: (slotIndex: number) => Promise<string | null> | string | null;
  onImportJson: (slotIndex: number, rawJson: string) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
}

export interface CloseableModal {
  isOpen: boolean;
  close(): void;
}

export class UIManager {
  public readonly root: HTMLElement;
  private titleEl: HTMLElement;
  private continueBtn: HTMLButtonElement;
  private seedInput: HTMLInputElement;
  private creditsModal: HTMLElement;
  private deathBanner: HTMLElement;
  private offlineBanner: HTMLElement;
  private titleInstallSlot: HTMLElement;
  private selectedPreset: WorldGenPreset = 'classic';

  private activeOverlay: HTMLElement | null = null;
  private activeOverlayOnClose: (() => void) | null = null;

  public readonly overlayModal: CloseableModal = {
    get isOpen(): boolean {
      return selfRef.activeOverlay !== null;
    },
    close(): void {
      selfRef.closeActiveOverlay();
    },
  };

  constructor(
    appRoot: HTMLElement,
    private readonly pwa: PWAInstallManager,
    events: EventBus,
    titleCallbacks: TitleScreenCallbacks
  ) {
    selfRef = this;
    this.root = appRoot;
    this.root.innerHTML = '';

    const canvas = document.createElement('canvas');
    canvas.id = 'game-canvas';
    canvas.className = 'pf-canvas';
    this.root.appendChild(canvas);

    this.offlineBanner = document.createElement('div');
    this.offlineBanner.className = 'pf-offline-banner hidden';
    this.offlineBanner.textContent = 'Offline Mode · Local Storage Active';
    this.root.appendChild(this.offlineBanner);

    this.titleEl = document.createElement('div');
    this.titleEl.className = 'pf-title-screen';
    this.titleEl.innerHTML = `
      <div class="pf-title-card">
        <div class="pf-title-kicker">Isometric Pixel Survival</div>
        <h1 class="pf-title-logo">Pixel Frontier</h1>
        <p class="pf-title-sub">Explore vast 700+ tile biomes, half-recessed oceans &amp; lava pools, climbable canopy trees, 20 custom chest landmarks, 32 lore books &amp; cozy shelters.</p>
        <div class="pf-title-seed">
          <label for="pf-seed-input">World Seed (optional)</label>
          <input id="pf-seed-input" type="text" inputmode="numeric" placeholder="Random Frontier Seed" maxlength="12" />
        </div>
        <div class="pf-title-seed">
          <label>World Landscape</label>
          <div class="pf-detail-actions" data-role="preset-chips">
            <button type="button" class="pf-filter-chip active" data-preset="classic">Classic</button>
            <button type="button" class="pf-filter-chip" data-preset="archipelago">Archipelago</button>
            <button type="button" class="pf-filter-chip" data-preset="highlands">Highlands</button>
            <button type="button" class="pf-filter-chip" data-preset="jungle">Jungle</button>
          </div>
        </div>
        <div class="pf-title-actions">
          <button type="button" class="pf-btn-primary" data-action="continue">Continue Adventure</button>
          <button type="button" class="pf-btn-secondary" data-action="new">New Frontier</button>
          <div class="pf-title-subrow">
            <button type="button" class="pf-btn-secondary" data-action="customize">Explorer Style</button>
            <button type="button" class="pf-btn-secondary" data-action="saves">Save Slots (5)</button>
          </div>
          <div class="pf-title-subrow">
            <button type="button" class="pf-btn-secondary" data-action="settings">Settings</button>
            <button type="button" class="pf-btn-secondary" data-action="credits">Guide &amp; Controls</button>
          </div>
          <div data-role="title-install"></div>
        </div>
      </div>
    `;

    this.continueBtn = this.titleEl.querySelector('[data-action="continue"]')!;
    this.seedInput = this.titleEl.querySelector('#pf-seed-input')!;
    this.titleInstallSlot = this.titleEl.querySelector('[data-role="title-install"]')!;

    const presetButtons = Array.from(this.titleEl.querySelectorAll<HTMLButtonElement>('[data-preset]'));
    for (const btn of presetButtons) {
      btn.addEventListener('click', () => {
        const nextPreset = (btn.dataset.preset as WorldGenPreset) || 'classic';
        this.selectedPreset = nextPreset;
        for (const other of presetButtons) {
          other.classList.toggle('active', other === btn);
        }
      });
    }

    this.continueBtn.addEventListener('click', () => titleCallbacks.onContinue());
    this.titleEl.querySelector('[data-action="new"]')!.addEventListener('click', () => {
      const raw = this.seedInput.value.trim();
      const parsed = raw ? Math.abs(parseInt(raw, 10) || this.hashString(raw)) : undefined;
      titleCallbacks.onNewGame(parsed, this.selectedPreset);
    });
    this.titleEl.querySelector('[data-action="customize"]')!.addEventListener('click', () => titleCallbacks.onCustomizeTitle());
    this.titleEl.querySelector('[data-action="saves"]')!.addEventListener('click', () => titleCallbacks.onManageSaves());
    this.titleEl.querySelector('[data-action="settings"]')!.addEventListener('click', () => titleCallbacks.onOpenSettings());
    this.titleEl.querySelector('[data-action="credits"]')!.addEventListener('click', () => {
      this.creditsModal.classList.remove('hidden');
    });

    this.creditsModal = document.createElement('div');
    this.creditsModal.className = 'pf-drawer hidden';
    this.creditsModal.innerHTML = `
      <div class="pf-panel-card">
        <div class="pf-panel-header">
          <h2>Frontier Field Guide</h2>
          <button type="button" class="pf-btn-close">Close</button>
        </div>
        <p class="pf-credits-text">
          Explore 700+ block biomes, swim deep rivers, climb towering Ancient Canopy Trees &amp; Watchtowers to survey the horizon, hunt wildlife with bows or stealth crouch strikes (1.8× crit), and collect 32 rare books across 20 custom chests.
        </p>
        <p class="pf-credits-text">
          Mobile Controls: Thumb joystick + Sneak &amp; Sit pads on left; Act, Secondary, Jump, Sprint &amp; Build on right. Keyboard: WASD/Arrows, Space (Act/Jump), E (Interact), F (Secondary), X (Sneak), K (Sit), R (Rotate), B (Build), I (Bag), C (Craft), J (Journal), M (Map), Esc (Pause).
        </p>
      </div>
    `;
    this.creditsModal.querySelector('.pf-btn-close')!.addEventListener('click', () => {
      this.creditsModal.classList.add('hidden');
    });

    this.deathBanner = document.createElement('div');
    this.deathBanner.className = 'pf-death-overlay hidden';
    this.deathBanner.innerHTML = `
      <div class="pf-death-card">
        <h2>You Collapsed</h2>
        <p>Recovering at your safe haven...</p>
      </div>
    `;

    this.root.appendChild(this.titleEl);
    this.root.appendChild(this.creditsModal);
    this.root.appendChild(this.deathBanner);

    events.on('player:died', () => this.deathBanner.classList.remove('hidden'));
    events.on('player:respawned', () => this.deathBanner.classList.add('hidden'));

    this.pwa.subscribe(() => this.refreshPWAIndicators());
    this.refreshPWAIndicators();
  }

  getCanvas(): HTMLCanvasElement {
    return this.root.querySelector('#game-canvas')!;
  }

  setTitleVisible(visible: boolean, hasSave: boolean): void {
    this.titleEl.classList.toggle('hidden', !visible);
    this.continueBtn.disabled = !hasSave;
    this.continueBtn.classList.toggle('hidden', !hasSave);
  }

  applySettings(settings: GameSettings): void {
    this.root.style.setProperty('--pf-ui-scale', String(settings.uiScale));
    this.root.style.setProperty('--pf-btn-scale', String(settings.buttonSize));
    this.root.classList.toggle('pf-reduced-motion', settings.reducedMotion);
    this.root.classList.toggle('pf-high-contrast', settings.highContrast);
  }

  isAnyModalOpen(...modals: CloseableModal[]): boolean {
    return this.activeOverlay !== null || modals.some((m) => m.isOpen);
  }

  closeAllModals(...modals: CloseableModal[]): void {
    this.closeActiveOverlay();
    for (const m of modals) {
      if (m.isOpen) m.close();
    }
  }

  closeActiveOverlay(): void {
    if (this.activeOverlay) {
      this.activeOverlay.remove();
      this.activeOverlay = null;
      const cb = this.activeOverlayOnClose;
      this.activeOverlayOnClose = null;
      cb?.();
    }
  }

  openBookReaderModal(
    itemId: ItemId,
    player: PlayerState,
    atlas: PixelSpriteAtlas,
    onClose?: () => void
  ): void {
    this.closeActiveOverlay();
    const def = ITEM_DEFINITIONS[itemId];
    const hasRead = (player.readBooks ?? []).includes(itemId as BookItemId);
    const skillName = def.bookPerk ? SKILL_LABELS[def.bookPerk.skill]?.name ?? def.bookPerk.skill : '';
    const iconUrl = atlas.getItemIconDataUrl(itemId);

    const drawer = document.createElement('div');
    drawer.className = 'pf-drawer';
    drawer.innerHTML = `
      <div class="pf-panel-card pf-panel-wide pf-book-modal">
        <div class="pf-panel-header">
          <div class="pf-detail-head">
            <img src="${iconUrl}" alt="${def.name}" class="pf-detail-icon" />
            <div>
              <h2>${def.name}</h2>
              <div class="pf-inv-sub">${(def.rarity ?? 'rare').toUpperCase()} TOME · ${hasRead ? 'Cataloged' : 'Unread'}</div>
            </div>
          </div>
          <button type="button" class="pf-btn-close" data-action="close">Close</button>
        </div>
        <div class="pf-book-spread">
          <div class="pf-book-page">
            <div class="pf-book-chapter">Frontier Archive</div>
            <p class="pf-book-lore">${def.bookLore ?? def.description}</p>
          </div>
          ${
            def.bookPerk
              ? `<div class="pf-book-perk">
                  <strong>Study Insight (${skillName}):</strong> ${def.bookPerk.label}
                  ${hasRead ? '<span class="pf-badge ok">XP Claimed</span>' : ''}
                </div>`
              : ''
          }
        </div>
        <div class="pf-panel-footer">
          <button type="button" class="pf-btn-primary" data-action="close">Close Tome</button>
        </div>
      </div>
    `;

    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) this.closeActiveOverlay();
    });
    drawer.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => this.closeActiveOverlay())
    );

    this.activeOverlay = drawer;
    this.activeOverlayOnClose = onClose ?? null;
    this.root.appendChild(drawer);
  }

  openBookshelfModal(
    player: PlayerState,
    shelf: WorldStructure | null,
    atlas: PixelSpriteAtlas,
    onReadBook: (bookId: BookItemId) => void,
    onShelveOwned?: (shelf: WorldStructure) => number,
    onClose?: () => void
  ): void {
    this.closeActiveOverlay();
    const readSet = new Set(player.readBooks ?? []);
    const bagBookSet = new Set(
      player.inventory.slots.map((s) => s.itemId).filter((id): id is BookItemId => Boolean(id && id in BOOK_ITEMS))
    );
    const shelfBookSet = new Set(
      (shelf?.storage ?? []).map((s) => s.itemId).filter((id): id is BookItemId => Boolean(id && id in BOOK_ITEMS))
    );

    const drawer = document.createElement('div');
    drawer.className = 'pf-drawer';
    drawer.innerHTML = `
      <div class="pf-panel-card pf-panel-wide">
        <div class="pf-panel-header">
          <div>
            <h2>${shelf ? 'Frontier Bookshelf' : 'Lore &amp; Book Collection'}</h2>
            <div class="pf-inv-sub tabular-nums" data-role="summary">${readSet.size} / ${ALL_BOOK_IDS.length} Read · ${bagBookSet.size + shelfBookSet.size} Collected</div>
          </div>
          <div class="pf-detail-actions">
            ${shelf && onShelveOwned ? `<button type="button" class="pf-btn-secondary" data-action="shelve">Shelve Bag Books</button>` : ''}
            <button type="button" class="pf-btn-close" data-action="close">Close</button>
          </div>
        </div>
        <div class="pf-bookshelf-grid" data-role="grid"></div>
      </div>
    `;

    const grid = drawer.querySelector('[data-role="grid"]')!;
    const renderGrid = () => {
      grid.innerHTML = '';
      for (const bookId of ALL_BOOK_IDS) {
        const def = BOOK_ITEMS[bookId];
        const isRead = readSet.has(bookId);
        const inBag = bagBookSet.has(bookId);
        const onShelf = shelfBookSet.has(bookId);
        const owned = isRead || inBag || onShelf;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `pf-book-card ${owned ? 'owned' : 'missing'} ${isRead ? 'read' : ''}`;
        card.disabled = !owned;

        const status = isRead ? 'Read' : onShelf ? 'Shelved' : inBag ? 'In Bag' : 'Chest Tome';
        card.innerHTML = `
          <img src="${atlas.getItemIconDataUrl(bookId)}" alt="${owned ? def.name : 'Undiscovered Book'}" class="pf-recipe-icon" />
          <div class="pf-book-card-body">
            <div class="pf-recipe-title">${owned ? def.name : '??? Tome'}</div>
            <div class="pf-detail-meta">${status}${owned && def.bookPerk ? ` · ${def.bookPerk.skill}` : ''}</div>
          </div>
        `;
        if (owned) {
          card.addEventListener('click', () => {
            onReadBook(bookId);
          });
        }
        grid.appendChild(card);
      }
    };
    renderGrid();

    if (shelf && onShelveOwned) {
      drawer.querySelector('[data-action="shelve"]')?.addEventListener('click', () => {
        const moved = onShelveOwned(shelf);
        if (moved > 0) {
          this.openBookshelfModal(player, shelf, atlas, onReadBook, onShelveOwned, onClose);
        }
      });
    }

    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) this.closeActiveOverlay();
    });
    drawer.querySelector('[data-action="close"]')!.addEventListener('click', () => this.closeActiveOverlay());

    this.activeOverlay = drawer;
    this.activeOverlayOnClose = onClose ?? null;
    this.root.appendChild(drawer);
  }

  openSignpostModal(initialText: string, onSave: (text: string) => void, onClose?: () => void): void {
    this.closeActiveOverlay();
    const drawer = document.createElement('div');
    drawer.className = 'pf-drawer';
    drawer.innerHTML = `
      <div class="pf-panel-card">
        <div class="pf-panel-header">
          <h2>Edit Wooden Signpost</h2>
          <button type="button" class="pf-btn-close" data-action="cancel">Close</button>
        </div>
        <p class="pf-credits-text">Carve a short label so this landmark shows on your Frontier Map.</p>
        <input type="text" class="pf-input" data-role="sign-input" maxlength="28" placeholder="e.g., Orchard Camp, North Trail..." />
        <div class="pf-panel-footer">
          <button type="button" class="pf-btn-secondary" data-action="cancel">Cancel</button>
          <button type="button" class="pf-btn-primary" data-action="save">Carve Sign</button>
        </div>
      </div>
    `;
    const input = drawer.querySelector<HTMLInputElement>('[data-role="sign-input"]')!;
    input.value = initialText;
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) this.closeActiveOverlay();
    });
    drawer.querySelectorAll('[data-action="cancel"]').forEach((b) =>
      b.addEventListener('click', () => this.closeActiveOverlay())
    );
    drawer.querySelector('[data-action="save"]')!.addEventListener('click', () => {
      onSave(input.value.trim().slice(0, 28) || 'Trail Marker');
      this.closeActiveOverlay();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onSave(input.value.trim().slice(0, 28) || 'Trail Marker');
        this.closeActiveOverlay();
      }
    });

    this.activeOverlay = drawer;
    this.activeOverlayOnClose = onClose ?? null;
    this.root.appendChild(drawer);
    setTimeout(() => input.focus(), 20);
  }

  openWaystoneModal(
    currentUid: string,
    waystones: { uid: string; label: string; wx: number; wy: number; biome: string }[],
    onWarp: (wx: number, wy: number) => void,
    onClose?: () => void
  ): void {
    this.closeActiveOverlay();
    const drawer = document.createElement('div');
    drawer.className = 'pf-drawer';
    drawer.innerHTML = `
      <div class="pf-panel-card pf-panel-wide">
        <div class="pf-panel-header">
          <div>
            <h2>Waystone Network</h2>
            <div class="pf-inv-sub">${waystones.length} attuned waystone${waystones.length === 1 ? '' : 's'} discovered</div>
          </div>
          <button type="button" class="pf-btn-close" data-action="close">Close</button>
        </div>
        <div class="pf-quest-list" data-role="list"></div>
      </div>
    `;
    const list = drawer.querySelector('[data-role="list"]')!;
    if (waystones.length <= 1) {
      list.innerHTML = `<div class="pf-empty-detail">Place a second Waystone anywhere in the world to travel instantaneously between them.</div>`;
    } else {
      for (const ws of waystones) {
        const isCurrent = ws.uid === currentUid;
        const card = document.createElement('div');
        card.className = 'pf-recipe-card';
        const biomeName = BIOME_DEFINITIONS[ws.biome as keyof typeof BIOME_DEFINITIONS]?.name ?? ws.biome;
        card.innerHTML = `
          <div>
            <div class="pf-recipe-title">${ws.label}</div>
            <div class="pf-recipe-desc tabular-nums">${biomeName} · (${Math.round(ws.wx)}, ${Math.round(ws.wy)})</div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isCurrent ? 'pf-btn-secondary' : 'pf-btn-primary';
        btn.disabled = isCurrent;
        btn.textContent = isCurrent ? 'Here' : 'Travel';
        btn.addEventListener('click', () => {
          this.closeActiveOverlay();
          onWarp(ws.wx, ws.wy);
        });
        card.appendChild(btn);
        list.appendChild(card);
      }
    }

    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) this.closeActiveOverlay();
    });
    drawer.querySelector('[data-action="close"]')!.addEventListener('click', () => this.closeActiveOverlay());

    this.activeOverlay = drawer;
    this.activeOverlayOnClose = onClose ?? null;
    this.root.appendChild(drawer);
  }

  openSaveSlotsModal(
    getSlots: () => Promise<SaveSlotMeta[]>,
    activeSlot: number,
    actions: SaveSlotsModalActions,
    onClose?: () => void
  ): void {
    this.closeActiveOverlay();
    let currentActive = activeSlot;
    let pendingDeleteSlot: number | null = null;
    let statusMsg = '';

    const drawer = document.createElement('div');
    drawer.className = 'pf-drawer';
    drawer.innerHTML = `
      <div class="pf-panel-card pf-panel-wide">
        <div class="pf-panel-header">
          <div>
            <h2>Offline Save Slots</h2>
            <div class="pf-inv-sub">Stored 100% locally in your browser</div>
          </div>
          <button type="button" class="pf-btn-close" data-action="close">Close</button>
        </div>
        <div class="pf-saves-list" data-role="slots"></div>
        <div class="pf-fuel-box">
          <div class="pf-section-label">Offline JSON Backup Import (Active Slot)</div>
          <div class="pf-blueprint-row">
            <input type="text" class="pf-input" data-role="import-input" placeholder="Paste save JSON or pick a .json file..." />
            <label class="pf-btn-secondary" style="cursor:pointer;">
              <span>File</span>
              <input type="file" accept=".json,application/json" data-role="import-file" class="hidden" />
            </label>
            <button type="button" class="pf-btn-primary" data-action="import-json">Import</button>
          </div>
          <div class="pf-trade-msg" data-role="status"></div>
        </div>
      </div>
    `;

    const slotsEl = drawer.querySelector('[data-role="slots"]')!;
    const statusEl = drawer.querySelector('[data-role="status"]')!;
    const importInput = drawer.querySelector<HTMLInputElement>('[data-role="import-input"]')!;
    const importFile = drawer.querySelector<HTMLInputElement>('[data-role="import-file"]')!;

    const renderSlots = async () => {
      const slots = await getSlots();
      slotsEl.innerHTML = '';
      statusEl.textContent = statusMsg;
      for (const meta of slots) {
        const isCurrent = meta.slotIndex === currentActive;
        const card = document.createElement('div');
        card.className = `pf-save-slot-card ${isCurrent ? 'active' : ''}`;
        const biomeName = BIOME_DEFINITIONS[meta.biome]?.name ?? meta.biome;
        const dateStr = meta.exists ? new Date(meta.savedAt).toLocaleString() : 'Empty Offline Slot';
        const summary = meta.exists
          ? `${meta.characterName} · Lv ${meta.level} · Day ${meta.dayCount} · ${biomeName} · #${meta.seed}`
          : 'Ready for a new frontier or manual save';

        card.innerHTML = `
          <div>
            <div class="pf-recipe-title tabular-nums">Slot ${meta.slotIndex + 1}${isCurrent ? ' · Active' : ''}</div>
            <div class="pf-recipe-desc">${summary}</div>
            <div class="pf-detail-meta tabular-nums">${dateStr}</div>
          </div>
          <div class="pf-detail-actions" data-role="btns"></div>
        `;
        const btns = card.querySelector('[data-role="btns"]')!;

        if (meta.exists) {
          const loadBtn = document.createElement('button');
          loadBtn.type = 'button';
          loadBtn.className = 'pf-btn-primary';
          loadBtn.textContent = 'Load';
          loadBtn.addEventListener('click', async () => {
            currentActive = meta.slotIndex;
            this.closeActiveOverlay();
            await actions.onSelectLoad(meta.slotIndex);
          });
          btns.appendChild(loadBtn);

          const exportBtn = document.createElement('button');
          exportBtn.type = 'button';
          exportBtn.className = 'pf-btn-secondary';
          exportBtn.textContent = 'Export';
          exportBtn.addEventListener('click', async () => {
            const json = await actions.onExportJson(meta.slotIndex);
            if (!json) {
              statusMsg = 'Could not export slot.';
              await renderSlots();
              return;
            }
            try {
              const blob = new Blob([json], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `pixel-frontier-slot-${meta.slotIndex + 1}.json`;
              a.click();
              URL.revokeObjectURL(url);
              statusMsg = `Downloaded Slot ${meta.slotIndex + 1} backup (.json).`;
            } catch {
              try {
                await navigator.clipboard.writeText(json);
                statusMsg = `Copied Slot ${meta.slotIndex + 1} JSON to clipboard.`;
              } catch {
                importInput.value = json;
                statusMsg = `Slot ${meta.slotIndex + 1} JSON placed in box above for copying.`;
              }
            }
            await renderSlots();
          });
          btns.appendChild(exportBtn);
        }

        if (actions.canSaveCurrent) {
          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.className = 'pf-btn-secondary';
          saveBtn.textContent = meta.exists ? 'Overwrite' : 'Save Here';
          saveBtn.addEventListener('click', async () => {
            currentActive = meta.slotIndex;
            await actions.onSaveToSlot(meta.slotIndex);
            statusMsg = `Saved current frontier into Slot ${meta.slotIndex + 1}.`;
            await renderSlots();
          });
          btns.appendChild(saveBtn);
        }

        if (meta.exists) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'pf-btn-secondary';
          delBtn.textContent = pendingDeleteSlot === meta.slotIndex ? 'Confirm Delete' : 'Delete';
          delBtn.addEventListener('click', async () => {
            if (pendingDeleteSlot !== meta.slotIndex) {
              pendingDeleteSlot = meta.slotIndex;
              statusMsg = `Tap "Confirm Delete" again to erase Slot ${meta.slotIndex + 1}.`;
              await renderSlots();
              return;
            }
            pendingDeleteSlot = null;
            await actions.onDeleteSlot(meta.slotIndex);
            statusMsg = `Cleared Slot ${meta.slotIndex + 1}.`;
            await renderSlots();
          });
          btns.appendChild(delBtn);
        }

        slotsEl.appendChild(card);
      }
    };

    importFile.addEventListener('change', async () => {
      const file = importFile.files?.[0];
      if (!file) return;
      importInput.value = await file.text();
      statusMsg = `Loaded "${file.name}". Click Import to restore into Slot ${currentActive + 1}.`;
      statusEl.textContent = statusMsg;
    });

    drawer.querySelector('[data-action="import-json"]')!.addEventListener('click', async () => {
      const raw = importInput.value.trim();
      if (!raw) {
        statusMsg = 'Paste JSON backup or select a .json file first.';
        statusEl.textContent = statusMsg;
        return;
      }
      const res = await actions.onImportJson(currentActive, raw);
      statusMsg = res.ok
        ? `Imported backup into Slot ${currentActive + 1}! Click Load to play.`
        : res.error ?? 'Invalid backup JSON.';
      await renderSlots();
    });

    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) this.closeActiveOverlay();
    });
    drawer.querySelector('[data-action="close"]')!.addEventListener('click', () => this.closeActiveOverlay());

    this.activeOverlay = drawer;
    this.activeOverlayOnClose = onClose ?? null;
    this.root.appendChild(drawer);
    void renderSlots();
  }

  private refreshPWAIndicators(): void {
    this.offlineBanner.classList.toggle('hidden', this.pwa.isOnline);
    this.titleInstallSlot.innerHTML = '';
    if (this.pwa.canPromptInstall) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pf-btn-secondary';
      btn.textContent = this.pwa.isIOS ? 'Install on iPhone / iPad' : 'Install Offline App';
      btn.addEventListener('click', async () => {
        const res = await this.pwa.promptInstall();
        if (res === 'ios') {
          this.titleInstallSlot.innerHTML = `<div class="pf-ios-hint">Tap Share in Safari, then "Add to Home Screen".</div>`;
        }
      });
      this.titleInstallSlot.appendChild(btn);
    }
  }

  private hashString(str: string): number {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h) || 12345;
  }
}

let selfRef: UIManager;

export type { HUD, NotificationUI, TutorialUI };
