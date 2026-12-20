import { getItemIconUrl } from '../assets/IconFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../core/GameState';
import {
  EquipSlot,
  getItemDef,
  getItemDimensions,
  getItemValuePerCell,
  GridItemInstance,
} from '../data/items';
import { InventoryGrid } from './InventoryGrid';

interface DragState {
  sourceKind: 'backpack' | 'secondary' | 'equip';
  sourceGrid?: InventoryGrid;
  sourceSlot?: EquipSlot;
  item: GridItemInstance;
  rotated: boolean;
  ghostEl: HTMLDivElement;
  hoverGridKind: 'backpack' | 'secondary' | null;
  hoverCell: { x: number; y: number } | null;
}

const CELL_PX = 56;

const EQUIP_LABELS: Record<EquipSlot, string> = {
  mask: 'Masque',
  tool: 'Outil',
  bag: 'Sac',
  outfit: 'Tenue',
};

const RARITY_LABELS: Record<string, string> = {
  common: 'Commun',
  rare: 'Rare',
  epic: 'Épique',
};

export class InventoryUI {
  private root: HTMLElement;
  private backdrop: HTMLDivElement;
  private panel: HTMLDivElement;
  private tooltip: HTMLDivElement;
  private contextMenu: HTMLDivElement;

  private state: GameState;
  private sound: SoundManager;
  private onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
  private onCloseCallback: (() => void) | null = null;
  private onChangeCallback: (() => void) | null = null;

  private openFlag = false;
  private secondaryGrid: InventoryGrid | null = null;
  private secondaryTitle = '';
  private secondaryIsLoot = false;

  private drag: DragState | null = null;
  private backpackGridEl: HTMLDivElement | null = null;
  private secondaryGridEl: HTMLDivElement | null = null;

  constructor(
    root: HTMLElement,
    state: GameState,
    sound: SoundManager,
    onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void
  ) {
    this.root = root;
    this.state = state;
    this.sound = sound;
    this.onNotify = onNotify;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'overlay-backdrop hidden';
    this.backdrop.addEventListener('mousedown', (e) => {
      if (e.target === this.backdrop) {
        this.close();
      }
    });

    this.panel = document.createElement('div');
    this.panel.className = 'panel pointer-auto';
    this.backdrop.appendChild(this.panel);

    this.tooltip = document.createElement('div');
    this.tooltip.className = 'inv-tooltip hidden';

    this.contextMenu = document.createElement('div');
    this.contextMenu.className = 'inv-context-menu hidden';

    this.root.appendChild(this.backdrop);
    this.root.appendChild(this.tooltip);
    this.root.appendChild(this.contextMenu);

    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('mousedown', (e) => {
      if (!this.contextMenu.contains(e.target as Node)) {
        this.hideContextMenu();
      }
    });
  }

  public setOnClose(cb: () => void): void {
    this.onCloseCallback = cb;
  }

  public setOnChange(cb: () => void): void {
    this.onChangeCallback = cb;
  }

  public isOpen(): boolean {
    return this.openFlag;
  }

  public open(
    secondaryGrid: InventoryGrid | null = null,
    secondaryTitle = '',
    secondaryIsLoot = false
  ): void {
    this.secondaryGrid = secondaryGrid;
    this.secondaryTitle = secondaryTitle;
    this.secondaryIsLoot = secondaryIsLoot;
    this.openFlag = true;
    this.backdrop.classList.remove('hidden');
    this.hideTooltip();
    this.hideContextMenu();
    this.render();
  }

  public close(): void {
    if (!this.openFlag) return;
    this.cancelDrag();
    this.hideTooltip();
    this.hideContextMenu();
    this.openFlag = false;
    this.secondaryGrid = null;
    this.backdrop.classList.add('hidden');
    if (this.onCloseCallback) this.onCloseCallback();
  }

  public render(): void {
    if (!this.openFlag) return;
    this.panel.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'panel-header';
    const title = document.createElement('div');
    title.className = 'panel-title';
    title.textContent = this.secondaryGrid
      ? `Inventaire & ${this.secondaryTitle}`
      : 'Inventaire & Équipement';

    const hint = document.createElement('span');
    hint.style.fontSize = '12px';
    hint.style.color = '#94a3b8';
    hint.textContent = 'Glisser-déposer • R pour pivoter • Clic droit pour options';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn';
    closeBtn.textContent = 'Fermer [Tab]';
    closeBtn.addEventListener('click', () => {
      this.sound.playUiClick();
      this.close();
    });

    header.append(title, hint, closeBtn);
    this.panel.appendChild(header);

    const layout = document.createElement('div');
    layout.className = 'inv-layout';

    // Left column: Equipment + Backpack
    const leftCol = document.createElement('div');
    leftCol.className = 'inv-column';

    const equipLabel = document.createElement('div');
    equipLabel.className = 'inv-section-label';
    equipLabel.textContent = 'Équipement';
    leftCol.appendChild(equipLabel);

    const equipRow = document.createElement('div');
    equipRow.className = 'equip-row';
    (['mask', 'tool', 'bag', 'outfit'] as EquipSlot[]).forEach((slot) => {
      equipRow.appendChild(this.buildEquipSlot(slot));
    });
    leftCol.appendChild(equipRow);

    const bpLabel = document.createElement('div');
    bpLabel.className = 'inv-section-label';
    bpLabel.textContent = `Sac à dos (${this.state.backpack.cols}x${this.state.backpack.rows})`;
    leftCol.appendChild(bpLabel);

    this.backpackGridEl = this.buildGridElement(this.state.backpack, 'backpack');
    leftCol.appendChild(this.backpackGridEl);
    layout.appendChild(leftCol);

    // Right column: Secondary grid if open
    this.secondaryGridEl = null;
    if (this.secondaryGrid) {
      const rightCol = document.createElement('div');
      rightCol.className = 'inv-column';

      const secLabel = document.createElement('div');
      secLabel.className = 'inv-section-label';
      const labelTxt = document.createElement('span');
      labelTxt.textContent = `${this.secondaryTitle} (${this.secondaryGrid.cols}x${this.secondaryGrid.rows})`;
      secLabel.appendChild(labelTxt);

      if (this.secondaryIsLoot && !this.secondaryGrid.isEmpty()) {
        const takeAllBtn = document.createElement('button');
        takeAllBtn.className = 'btn btn-primary';
        takeAllBtn.style.padding = '3px 9px';
        takeAllBtn.style.fontSize = '11px';
        takeAllBtn.textContent = 'Tout prendre';
        takeAllBtn.addEventListener('click', () => {
          this.takeAllFromSecondary();
        });
        secLabel.appendChild(takeAllBtn);
      }

      rightCol.appendChild(secLabel);
      this.secondaryGridEl = this.buildGridElement(this.secondaryGrid, 'secondary');
      rightCol.appendChild(this.secondaryGridEl);
      layout.appendChild(rightCol);
    }

    this.panel.appendChild(layout);
  }

  private buildEquipSlot(slot: EquipSlot): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'equip-slot';
    el.dataset.equipSlot = slot;

    const eq = this.state.equipment[slot];
    if (eq) {
      const img = document.createElement('img');
      img.src = getItemIconUrl(eq.itemId);
      el.appendChild(img);
      if (eq.uses !== undefined) {
        const usesBadge = document.createElement('div');
        usesBadge.className = 'inv-uses';
        usesBadge.textContent = `${eq.uses}u`;
        el.appendChild(usesBadge);
      }
      el.addEventListener('mouseenter', (e) => this.showTooltip(eq, e));
      el.addEventListener('mousemove', (e) => this.moveTooltip(e));
      el.addEventListener('mouseleave', () => this.hideTooltip());
      el.addEventListener('mousedown', (e) => {
        if (e.button === 0 && slot !== 'mask') {
          e.preventDefault();
          this.startDrag({
            sourceKind: 'equip',
            sourceSlot: slot,
            item: { ...eq },
            rotated: false,
          }, e);
        }
      });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (slot !== 'mask') {
          this.showContextMenu(e.clientX, e.clientY, [
            {
              label: 'Déséquiper vers le sac',
              action: () => {
                const res = this.state.unequipToGrid(slot, this.state.backpack);
                if (!res.ok && res.message) {
                  this.onNotify(res.message, 'error');
                } else {
                  this.sound.playUiClick();
                  this.onChangeCallback?.();
                }
                this.render();
              },
            },
          ]);
        }
      });
    }

    const name = document.createElement('div');
    name.className = 'equip-slot-name';
    name.textContent = EQUIP_LABELS[slot];
    el.appendChild(name);
    return el;
  }

  private buildGridElement(grid: InventoryGrid, kind: 'backpack' | 'secondary'): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'inv-grid';
    el.dataset.gridKind = kind;
    el.style.gridTemplateColumns = `repeat(${grid.cols}, ${CELL_PX}px)`;
    el.style.gridTemplateRows = `repeat(${grid.rows}, ${CELL_PX}px)`;
    el.style.width = `${grid.cols * CELL_PX}px`;
    el.style.height = `${grid.rows * CELL_PX}px`;

    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const cell = document.createElement('div');
        cell.className = 'inv-cell';
        cell.dataset.x = String(x);
        cell.dataset.y = String(y);
        el.appendChild(cell);
      }
    }

    for (const item of grid.items) {
      const def = getItemDef(item.itemId);
      const dim = getItemDimensions(item.itemId, item.rotated);
      const itemEl = document.createElement('div');
      itemEl.className = `inv-item rarity-${def.rarity}`;
      itemEl.style.left = `${item.x * CELL_PX + 2}px`;
      itemEl.style.top = `${item.y * CELL_PX + 2}px`;
      itemEl.style.width = `${dim.w * CELL_PX - 4}px`;
      itemEl.style.height = `${dim.h * CELL_PX - 4}px`;
      itemEl.dataset.instanceId = item.instanceId;

      const img = document.createElement('img');
      img.src = getItemIconUrl(item.itemId);
      if (item.rotated) {
        img.style.transform = 'rotate(90deg)';
      }
      itemEl.appendChild(img);

      if (item.qty > 1) {
        const qty = document.createElement('div');
        qty.className = 'inv-qty';
        qty.textContent = `x${item.qty}`;
        itemEl.appendChild(qty);
      }

      if (item.uses !== undefined) {
        const uses = document.createElement('div');
        uses.className = 'inv-uses';
        uses.textContent = `${item.uses}u`;
        itemEl.appendChild(uses);
      }

      itemEl.addEventListener('mouseenter', (e) => {
        if (!this.drag) this.showTooltip(item, e);
      });
      itemEl.addEventListener('mousemove', (e) => {
        if (!this.drag) this.moveTooltip(e);
      });
      itemEl.addEventListener('mouseleave', () => this.hideTooltip());

      itemEl.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        this.hideTooltip();
        this.hideContextMenu();
        this.startDrag({
          sourceKind: kind,
          sourceGrid: grid,
          item,
          rotated: item.rotated,
        }, e);
      });

      itemEl.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.hideTooltip();
        this.openItemContextMenu(e.clientX, e.clientY, grid, kind, item);
      });

      el.appendChild(itemEl);
    }

    return el;
  }

  private openItemContextMenu(
    x: number,
    y: number,
    grid: InventoryGrid,
    kind: 'backpack' | 'secondary',
    item: GridItemInstance
  ): void {
    const def = getItemDef(item.itemId);
    const options: Array<{ label: string; action: () => void }> = [];

    if (def.equipSlot && def.equipSlot !== 'mask') {
      options.push({
        label: 'Équiper',
        action: () => {
          const res = this.state.equipFromGrid(grid, item.instanceId);
          if (!res.ok && res.message) {
            this.onNotify(res.message, 'error');
          } else {
            this.sound.playPickup();
            this.onChangeCallback?.();
          }
          this.render();
        },
      });
    }

    if (this.secondaryGrid) {
      const targetGrid = kind === 'backpack' ? this.secondaryGrid : this.state.backpack;
      options.push({
        label: kind === 'backpack' ? `Transférer → ${this.secondaryTitle}` : 'Prendre → Sac',
        action: () => {
          const rem = targetGrid.autoAddItem(item.itemId, item.qty, item.uses);
          if (rem === item.qty) {
            this.onNotify('Pas assez de place.', 'error');
          } else {
            if (rem === 0) {
              grid.removeItem(item.instanceId);
            } else {
              item.qty = rem;
            }
            this.sound.playPickup();
            this.onChangeCallback?.();
          }
          this.render();
        },
      });
    }

    if (def.width !== def.height) {
      options.push({
        label: 'Pivoter (R)',
        action: () => {
          const ok = grid.moveItem(item.instanceId, item.x, item.y, !item.rotated);
          if (!ok) {
            this.onNotify('Pas assez de place pour pivoter ici.', 'error');
          } else {
            this.sound.playUiClick();
            this.onChangeCallback?.();
          }
          this.render();
        },
      });
    }

    options.push({
      label: 'Jeter',
      action: () => {
        grid.removeItem(item.instanceId);
        this.sound.playUiClick();
        this.onChangeCallback?.();
        this.render();
      },
    });

    this.showContextMenu(x, y, options);
  }

  private takeAllFromSecondary(): void {
    if (!this.secondaryGrid) return;
    const items = [...this.secondaryGrid.items];
    let movedCount = 0;
    let blockedCount = 0;
    for (const item of items) {
      const rem = this.state.backpack.autoAddItem(item.itemId, item.qty, item.uses);
      if (rem === 0) {
        this.secondaryGrid.removeItem(item.instanceId);
        movedCount++;
      } else if (rem < item.qty) {
        item.qty = rem;
        movedCount++;
        blockedCount++;
      } else {
        blockedCount++;
      }
    }
    if (movedCount > 0) this.sound.playPickup();
    if (blockedCount > 0) {
      this.onNotify('Sac plein : certains objets sont restés.', 'error');
    }
    this.onChangeCallback?.();
    this.render();
  }

  private startDrag(
    params: {
      sourceKind: 'backpack' | 'secondary' | 'equip';
      sourceGrid?: InventoryGrid;
      sourceSlot?: EquipSlot;
      item: GridItemInstance;
      rotated: boolean;
    },
    e: MouseEvent
  ): void {
    const ghost = document.createElement('div');
    ghost.className = 'inv-drag-ghost';
    const img = document.createElement('img');
    img.src = getItemIconUrl(params.item.itemId);
    ghost.appendChild(img);
    document.body.appendChild(ghost);

    this.drag = {
      ...params,
      ghostEl: ghost,
      hoverGridKind: null,
      hoverCell: null,
    };
    this.updateGhost(e.clientX, e.clientY);
    this.sound.playUiClick();
  }

  private updateGhost(clientX: number, clientY: number): void {
    if (!this.drag) return;
    const dim = getItemDimensions(this.drag.item.itemId, this.drag.rotated);
    const w = dim.w * CELL_PX - 4;
    const h = dim.h * CELL_PX - 4;
    this.drag.ghostEl.style.width = `${w}px`;
    this.drag.ghostEl.style.height = `${h}px`;
    this.drag.ghostEl.style.left = `${clientX - w / 2}px`;
    this.drag.ghostEl.style.top = `${clientY - h / 2}px`;
    const img = this.drag.ghostEl.querySelector('img');
    if (img) {
      img.style.transform = this.drag.rotated ? 'rotate(90deg)' : '';
    }
  }

  private clearHighlights(): void {
    this.panel.querySelectorAll('.inv-cell').forEach((c) => {
      c.classList.remove('preview-valid', 'preview-invalid');
    });
    this.panel.querySelectorAll('.equip-slot').forEach((s) => {
      s.classList.remove('drag-valid', 'drag-invalid');
    });
  }

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.drag) return;
    this.updateGhost(e.clientX, e.clientY);
    this.clearHighlights();

    // Check equip slot hover
    const def = getItemDef(this.drag.item.itemId);
    const equipEls = this.panel.querySelectorAll<HTMLDivElement>('.equip-slot');
    for (const slotEl of equipEls) {
      const rect = slotEl.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const slot = slotEl.dataset.equipSlot as EquipSlot;
        slotEl.classList.add(def.equipSlot === slot && slot !== 'mask' ? 'drag-valid' : 'drag-invalid');
        this.drag.hoverGridKind = null;
        this.drag.hoverCell = null;
        return;
      }
    }

    // Check grid hover
    const targets: Array<{ kind: 'backpack' | 'secondary'; el: HTMLDivElement | null; grid: InventoryGrid | null }> = [
      { kind: 'backpack', el: this.backpackGridEl, grid: this.state.backpack },
      { kind: 'secondary', el: this.secondaryGridEl, grid: this.secondaryGrid },
    ];

    for (const t of targets) {
      if (!t.el || !t.grid) continue;
      const rect = t.el.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const dim = getItemDimensions(this.drag.item.itemId, this.drag.rotated);
        const relX = e.clientX - rect.left - (dim.w * CELL_PX) / 2 + CELL_PX / 2;
        const relY = e.clientY - rect.top - (dim.h * CELL_PX) / 2 + CELL_PX / 2;
        const gx = Math.max(0, Math.min(t.grid.cols - 1, Math.floor(relX / CELL_PX)));
        const gy = Math.max(0, Math.min(t.grid.rows - 1, Math.floor(relY / CELL_PX)));

        this.drag.hoverGridKind = t.kind;
        this.drag.hoverCell = { x: gx, y: gy };

        const ignoreId = this.drag.sourceGrid === t.grid ? this.drag.item.instanceId : undefined;
        let valid = t.grid.canPlace(dim.w, dim.h, gx, gy, ignoreId);

        // Allow stacking preview
        if (!valid && def.maxStack > 1) {
          const hovered = t.grid.getItemAtCell(gx, gy);
          if (hovered && hovered.instanceId !== ignoreId && hovered.itemId === this.drag.item.itemId && hovered.qty < def.maxStack) {
            valid = true;
          }
        }

        const cells = t.el.querySelectorAll<HTMLDivElement>('.inv-cell');
        for (let dy = 0; dy < dim.h; dy++) {
          for (let dx = 0; dx < dim.w; dx++) {
            const cx = gx + dx;
            const cy = gy + dy;
            if (cx >= 0 && cx < t.grid.cols && cy >= 0 && cy < t.grid.rows) {
              const idx = cy * t.grid.cols + cx;
              cells[idx]?.classList.add(valid ? 'preview-valid' : 'preview-invalid');
            }
          }
        }
        return;
      }
    }

    this.drag.hoverGridKind = null;
    this.drag.hoverCell = null;
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (!this.drag) return;
    const drag = this.drag;
    this.cancelDrag();

    const def = getItemDef(drag.item.itemId);

    // 1. Check drop on equipment slot
    const equipEls = this.panel.querySelectorAll<HTMLDivElement>('.equip-slot');
    for (const slotEl of equipEls) {
      const rect = slotEl.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const slot = slotEl.dataset.equipSlot as EquipSlot;
        if (drag.sourceGrid && def.equipSlot === slot && slot !== 'mask') {
          const res = this.state.equipFromGrid(drag.sourceGrid, drag.item.instanceId);
          if (!res.ok && res.message) this.onNotify(res.message, 'error');
          else {
            this.sound.playPickup();
            this.onChangeCallback?.();
          }
          this.render();
          return;
        }
        return;
      }
    }

    // 2. Check drop on grid
    if (drag.hoverGridKind && drag.hoverCell) {
      const targetGrid = drag.hoverGridKind === 'backpack' ? this.state.backpack : this.secondaryGrid;
      if (!targetGrid) return;

      const { x, y } = drag.hoverCell;

      // From equipment slot to grid
      if (drag.sourceKind === 'equip' && drag.sourceSlot) {
        const res = this.state.unequipToGrid(drag.sourceSlot, targetGrid);
        if (!res.ok && res.message) this.onNotify(res.message, 'error');
        else {
          this.sound.playPickup();
          this.onChangeCallback?.();
        }
        this.render();
        return;
      }

      if (!drag.sourceGrid) return;

      // Same grid move or stack
      if (drag.sourceGrid === targetGrid) {
        const targetItem = targetGrid.getItemAtCell(x, y);
        if (targetItem && targetItem.instanceId !== drag.item.instanceId && targetItem.itemId === drag.item.itemId && def.maxStack > 1) {
          const added = targetGrid.tryStackInto(targetItem.instanceId, drag.item);
          if (added > 0) {
            if (drag.item.qty <= 0) targetGrid.removeItem(drag.item.instanceId);
            this.sound.playPickup();
            this.onChangeCallback?.();
            this.render();
            return;
          }
        }
        if (targetGrid.moveItem(drag.item.instanceId, x, y, drag.rotated)) {
          this.sound.playPickup();
          this.onChangeCallback?.();
        }
        this.render();
        return;
      }

      // Cross-grid transfer or stack
      const targetItem = targetGrid.getItemAtCell(x, y);
      if (targetItem && targetItem.itemId === drag.item.itemId && def.maxStack > 1) {
        const added = targetGrid.tryStackInto(targetItem.instanceId, drag.item);
        if (added > 0) {
          if (drag.item.qty <= 0) drag.sourceGrid.removeItem(drag.item.instanceId);
          this.sound.playPickup();
          this.onChangeCallback?.();
          this.render();
          return;
        }
      }

      const dim = getItemDimensions(drag.item.itemId, drag.rotated);
      if (targetGrid.canPlace(dim.w, dim.h, x, y)) {
        const removed = drag.sourceGrid.removeItem(drag.item.instanceId);
        if (removed) {
          targetGrid.placeItem(
            removed.itemId,
            x,
            y,
            drag.rotated,
            removed.qty,
            removed.uses,
            removed.instanceId
          );
          this.sound.playPickup();
          this.onChangeCallback?.();
        }
        this.render();
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.openFlag) return;
    if (e.code === 'KeyR' && this.drag) {
      e.preventDefault();
      this.drag.rotated = !this.drag.rotated;
      const rect = this.drag.ghostEl.getBoundingClientRect();
      this.updateGhost(rect.left + rect.width / 2, rect.top + rect.height / 2);
      this.sound.playUiClick();
    }
  };

  private cancelDrag(): void {
    if (!this.drag) return;
    this.drag.ghostEl.remove();
    this.drag = null;
    this.clearHighlights();
  }

  private showTooltip(item: GridItemInstance, e: MouseEvent): void {
    const def = getItemDef(item.itemId);
    const valPerCell = getItemValuePerCell(def);
    const totalVal = def.baseValue * item.qty;
    const rarityColor =
      def.rarity === 'epic' ? '#fcd34d' : def.rarity === 'rare' ? '#7dd3fc' : '#cbd5e1';

    this.tooltip.innerHTML = `
      <div class="inv-tooltip-title" style="color:${rarityColor}">${def.name}</div>
      <div class="inv-tooltip-meta">
        <span>${RARITY_LABELS[def.rarity] ?? def.rarity}</span>
        <span>${def.width}x${def.height} cases</span>
      </div>
      <div class="inv-tooltip-meta">
        <span>Valeur</span>
        <span style="color:#4ade80">${totalVal > 0 ? `$${totalVal.toLocaleString('fr-FR')}` : 'Non vendable'}</span>
      </div>
      ${
        def.sellable
          ? `<div class="inv-tooltip-meta"><span>Par case</span><span>$${valPerCell.toLocaleString('fr-FR')}/case</span></div>`
          : ''
      }
      ${
        item.uses !== undefined
          ? `<div class="inv-tooltip-meta"><span>Utilisations</span><span style="color:#38bdf8">${item.uses} restante(s)</span></div>`
          : ''
      }
      <div style="margin-top:6px;color:#cbd5e1;line-height:1.35">${def.description}</div>
    `;
    this.tooltip.classList.remove('hidden');
    this.moveTooltip(e);
  }

  private moveTooltip(e: MouseEvent): void {
    const x = Math.min(window.innerWidth - 255, e.clientX + 14);
    const y = Math.min(window.innerHeight - 170, e.clientY + 14);
    this.tooltip.style.left = `${x}px`;
    this.tooltip.style.top = `${y}px`;
  }

  private hideTooltip(): void {
    this.tooltip.classList.add('hidden');
  }

  private showContextMenu(
    x: number,
    y: number,
    options: Array<{ label: string; action: () => void }>
  ): void {
    this.contextMenu.innerHTML = '';
    for (const opt of options) {
      const row = document.createElement('div');
      row.className = 'inv-context-item';
      row.textContent = opt.label;
      row.addEventListener('click', () => {
        this.hideContextMenu();
        opt.action();
      });
      this.contextMenu.appendChild(row);
    }
    this.contextMenu.style.left = `${Math.min(window.innerWidth - 180, x)}px`;
    this.contextMenu.style.top = `${Math.min(window.innerHeight - 160, y)}px`;
    this.contextMenu.classList.remove('hidden');
  }

  private hideContextMenu(): void {
    this.contextMenu.classList.add('hidden');
  }
}
