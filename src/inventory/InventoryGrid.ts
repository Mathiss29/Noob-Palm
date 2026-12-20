import { createInstanceId, getItemDef, getItemDimensions, GridItemInstance, SerializedGrid } from '../data/items';

export class InventoryGrid {
  public cols: number;
  public rows: number;
  public items: GridItemInstance[] = [];

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
  }

  public canPlace(w: number, h: number, x: number, y: number, ignoreInstanceId?: string): boolean {
    if (x < 0 || y < 0 || x + w > this.cols || y + h > this.rows) {
      return false;
    }
    for (const item of this.items) {
      if (item.instanceId === ignoreInstanceId) continue;
      const dim = getItemDimensions(item.itemId, item.rotated);
      const overlaps =
        x < item.x + dim.w &&
        x + w > item.x &&
        y < item.y + dim.h &&
        y + h > item.y;
      if (overlaps) return false;
    }
    return true;
  }

  public getItem(instanceId: string): GridItemInstance | undefined {
    return this.items.find((i) => i.instanceId === instanceId);
  }

  public getItemAtCell(x: number, y: number): GridItemInstance | undefined {
    for (const item of this.items) {
      const dim = getItemDimensions(item.itemId, item.rotated);
      if (x >= item.x && x < item.x + dim.w && y >= item.y && y < item.y + dim.h) {
        return item;
      }
    }
    return undefined;
  }

  public placeItem(
    itemId: string,
    x: number,
    y: number,
    rotated = false,
    qty = 1,
    uses?: number,
    existingId?: string
  ): GridItemInstance | null {
    const def = getItemDef(itemId);
    const dim = getItemDimensions(itemId, rotated);
    if (!this.canPlace(dim.w, dim.h, x, y)) {
      return null;
    }
    const inst: GridItemInstance = {
      instanceId: existingId ?? createInstanceId(),
      itemId,
      x,
      y,
      rotated,
      qty: Math.max(1, qty),
      uses: uses !== undefined ? uses : def.maxUses,
    };
    this.items.push(inst);
    return inst;
  }

  public removeItem(instanceId: string): GridItemInstance | null {
    const idx = this.items.findIndex((i) => i.instanceId === instanceId);
    if (idx === -1) return null;
    return this.items.splice(idx, 1)[0];
  }

  public moveItem(instanceId: string, x: number, y: number, rotated: boolean): boolean {
    const inst = this.getItem(instanceId);
    if (!inst) return false;
    const dim = getItemDimensions(inst.itemId, rotated);
    if (!this.canPlace(dim.w, dim.h, x, y, instanceId)) {
      return false;
    }
    inst.x = x;
    inst.y = y;
    inst.rotated = rotated;
    return true;
  }

  public tryStackInto(targetInstanceId: string, source: GridItemInstance): number {
    const target = this.getItem(targetInstanceId);
    if (!target || target.itemId !== source.itemId) return 0;
    const def = getItemDef(target.itemId);
    if (def.maxStack <= 1) return 0;
    const space = def.maxStack - target.qty;
    if (space <= 0) return 0;
    const added = Math.min(space, source.qty);
    target.qty += added;
    source.qty -= added;
    return added;
  }

  public findFreeSlot(w: number, h: number): { x: number; y: number } | null {
    for (let y = 0; y <= this.rows - h; y++) {
      for (let x = 0; x <= this.cols - w; x++) {
        if (this.canPlace(w, h, x, y)) {
          return { x, y };
        }
      }
    }
    return null;
  }

  /**
   * Adds qty of itemId automatically, filling matching stacks first,
   * then trying both orientations in free slots. Returns remaining qty not placed.
   */
  public autoAddItem(itemId: string, qty = 1, uses?: number): number {
    const def = getItemDef(itemId);
    let remaining = qty;

    if (def.maxStack > 1) {
      for (const existing of this.items) {
        if (existing.itemId === itemId && existing.qty < def.maxStack) {
          const canAdd = Math.min(def.maxStack - existing.qty, remaining);
          existing.qty += canAdd;
          remaining -= canAdd;
          if (remaining <= 0) return 0;
        }
      }
    }

    while (remaining > 0) {
      const chunk = def.maxStack > 1 ? Math.min(def.maxStack, remaining) : 1;
      let placed = false;

      const normalSlot = this.findFreeSlot(def.width, def.height);
      if (normalSlot) {
        this.placeItem(itemId, normalSlot.x, normalSlot.y, false, chunk, uses);
        placed = true;
      } else if (def.width !== def.height) {
        const rotSlot = this.findFreeSlot(def.height, def.width);
        if (rotSlot) {
          this.placeItem(itemId, rotSlot.x, rotSlot.y, true, chunk, uses);
          placed = true;
        }
      }

      if (!placed) {
        break;
      }
      remaining -= chunk;
    }

    return remaining;
  }

  public canAutoAddInstance(inst: GridItemInstance): boolean {
    const clone = new InventoryGrid(this.cols, this.rows);
    clone.deserialize(this.serialize());
    return clone.autoAddItem(inst.itemId, inst.qty, inst.uses) === 0;
  }

  public findItemById(itemId: string): GridItemInstance | undefined {
    return this.items.find((i) => i.itemId === itemId);
  }

  public countItemById(itemId: string): number {
    return this.items
      .filter((i) => i.itemId === itemId)
      .reduce((sum, i) => sum + i.qty, 0);
  }

  public consumeItem(itemId: string, qty = 1): boolean {
    if (this.countItemById(itemId) < qty) return false;
    let remaining = qty;
    for (let i = this.items.length - 1; i >= 0 && remaining > 0; i--) {
      const inst = this.items[i];
      if (inst.itemId !== itemId) continue;
      if (inst.qty <= remaining) {
        remaining -= inst.qty;
        this.items.splice(i, 1);
      } else {
        inst.qty -= remaining;
        remaining = 0;
      }
    }
    return true;
  }

  public resize(newCols: number, newRows: number): boolean {
    const oldCols = this.cols;
    const oldRows = this.rows;
    const oldItems = this.items.map((i) => ({ ...i }));

    // Check if every existing item can fit inside new bounds (keeping positions first, then repacking)
    const fitsInPlace = this.items.every((item) => {
      const dim = getItemDimensions(item.itemId, item.rotated);
      return item.x >= 0 && item.y >= 0 && item.x + dim.w <= newCols && item.y + dim.h <= newRows;
    });

    if (fitsInPlace) {
      this.cols = newCols;
      this.rows = newRows;
      return true;
    }

    // Attempt clean repack sorted by footprint descending
    const sorted = [...oldItems].sort((a, b) => {
      const da = getItemDimensions(a.itemId, false);
      const db = getItemDimensions(b.itemId, false);
      return db.w * db.h - da.w * da.h;
    });

    this.cols = newCols;
    this.rows = newRows;
    this.items = [];

    for (const item of sorted) {
      const def = getItemDef(item.itemId);
      const slot = this.findFreeSlot(def.width, def.height);
      if (slot) {
        this.placeItem(item.itemId, slot.x, slot.y, false, item.qty, item.uses, item.instanceId);
      } else if (def.width !== def.height) {
        const rotSlot = this.findFreeSlot(def.height, def.width);
        if (rotSlot) {
          this.placeItem(item.itemId, rotSlot.x, rotSlot.y, true, item.qty, item.uses, item.instanceId);
        } else {
          // Restore original layout cleanly
          this.cols = oldCols;
          this.rows = oldRows;
          this.items = oldItems;
          return false;
        }
      } else {
        this.cols = oldCols;
        this.rows = oldRows;
        this.items = oldItems;
        return false;
      }
    }

    return true;
  }

  public isEmpty(): boolean {
    return this.items.length === 0;
  }

  public clear(): void {
    this.items = [];
  }

  public serialize(): SerializedGrid {
    return {
      cols: this.cols,
      rows: this.rows,
      items: this.items.map((i) => ({ ...i })),
    };
  }

  public deserialize(data: SerializedGrid): void {
    this.cols = Math.max(1, data.cols);
    this.rows = Math.max(1, data.rows);
    this.items = (data.items ?? []).map((i) => ({ ...i }));
  }
}
