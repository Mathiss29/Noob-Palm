import { COLLECTION_CANDIDATE_IDS, EquipSlot, getItemDef, GridItemInstance, SerializedGrid } from '../data/items';
import { VEHICLE_DEFS, VehicleType } from '../data/vehicles';
import { InventoryGrid } from '../inventory/InventoryGrid';

export const VINNIE_DEBT_INITIAL = 50000;
export const HIDEOUT_PRICE = 8000;
export const STATION_PRICES = {
  laundering: 3000,
  workbench: 4500,
  collection: 4000,
} as const;

export interface EquipmentState {
  mask: GridItemInstance | null;
  tool: GridItemInstance | null;
  bag: GridItemInstance | null;
  outfit: GridItemInstance | null;
}

export interface EmpireStationsState {
  launderingOwned: boolean;
  launderingPool: number;
  launderingTimer: number;

  workbenchOwned: boolean;
  workbenchActive: boolean;
  workbenchTimer: number;
  workbenchReady: boolean;

  collectionOwned: boolean;
  collectionOrder: string[];
  collectionCooldown: number;
}

export interface OwnedVehicleRecord {
  id: string;
  type: VehicleType;
  hp: number;
}

export interface SavePayload {
  version: number;
  cleanCash: number;
  dirtyCash: number;
  vinnieDebt: number;
  notoriety: number;
  playerHp: number;
  hideoutOwned: boolean;
  victoryReached: boolean;
  stations: EmpireStationsState;
  ownedVehicles: OwnedVehicleRecord[];
  equipment: EquipmentState;
  backpack: SerializedGrid;
  stash: SerializedGrid;
  vehicleTrunks: Record<string, SerializedGrid>;
}

export function generateCollectionOrder(): string[] {
  const pool = [...COLLECTION_CANDIDATE_IDS];
  const out: string[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export class GameState {
  public cleanCash = 500;
  public dirtyCash = 0;
  public vinnieDebt = VINNIE_DEBT_INITIAL;
  public notoriety = 0; // 0..5 float
  public isCriminal = false;
  public maskCooldown = 0; // seconds remaining before safe unmask completes
  public playerHp = 100;
  public maxPlayerHp = 100;
  public hideoutOwned = false;
  public victoryReached = false;
  public totalLaundered = 0;

  public stations: EmpireStationsState = {
    launderingOwned: false,
    launderingPool: 0,
    launderingTimer: 0,
    workbenchOwned: false,
    workbenchActive: false,
    workbenchTimer: 0,
    workbenchReady: false,
    collectionOwned: false,
    collectionOrder: generateCollectionOrder(),
    collectionCooldown: 0,
  };

  public ownedVehicles: OwnedVehicleRecord[] = [];

  public equipment: EquipmentState = {
    mask: {
      instanceId: 'eq_default_mask',
      itemId: 'ski_mask',
      x: 0,
      y: 0,
      rotated: false,
      qty: 1,
    },
    tool: null,
    bag: null,
    outfit: null,
  };

  public backpack = new InventoryGrid(4, 4);
  public stash = new InventoryGrid(4, 4);
  public vehicleTrunks: Record<string, InventoryGrid> = {};

  public getNotorietyLevel(): number {
    return Math.min(5, Math.max(0, Math.floor(this.notoriety)));
  }

  public getFenceBonusMultiplier(): number {
    return 1 + this.getNotorietyLevel() * 0.1;
  }

  public addNotoriety(amount: number): void {
    this.notoriety = Math.min(5, Math.max(0, this.notoriety + amount));
  }

  public getDamageReduction(): number {
    return this.equipment.outfit?.itemId === 'kevlar_vest' ? 0.4 : 0;
  }

  public getEquippedSlot(slot: EquipSlot): GridItemInstance | null {
    return this.equipment[slot];
  }

  public getBagDimensions(): { cols: number; rows: number } {
    if (this.equipment.bag?.itemId === 'tactical_bag') {
      return { cols: 8, rows: 6 };
    }
    if (this.equipment.bag?.itemId === 'duffel_bag') {
      return { cols: 6, rows: 5 };
    }
    return { cols: 4, rows: 4 };
  }

  public getOrCreateVehicleTrunk(vehicleId: string, type: VehicleType): InventoryGrid {
    let trunk = this.vehicleTrunks[vehicleId];
    if (!trunk) {
      const def = VEHICLE_DEFS[type];
      trunk = new InventoryGrid(def.trunkCols, def.trunkRows);
      this.vehicleTrunks[vehicleId] = trunk;
    }
    return trunk;
  }

  public hasTool(itemId: string): boolean {
    if (this.equipment.tool?.itemId === itemId) return true;
    return this.backpack.findItemById(itemId) !== undefined;
  }

  public consumeToolUse(itemId: string): boolean {
    // Prefer equipped tool first
    const eq = this.equipment.tool;
    if (eq && eq.itemId === itemId) {
      if (eq.uses !== undefined) {
        eq.uses -= 1;
        if (eq.uses <= 0) {
          if (eq.qty > 1) {
            eq.qty -= 1;
            eq.uses = getItemDef(itemId).maxUses;
          } else {
            this.equipment.tool = null;
          }
        }
      }
      return true;
    }

    const inst = this.backpack.findItemById(itemId);
    if (!inst) return false;
    if (inst.uses !== undefined) {
      inst.uses -= 1;
      if (inst.uses <= 0) {
        if (inst.qty > 1) {
          inst.qty -= 1;
          inst.uses = getItemDef(itemId).maxUses;
        } else {
          this.backpack.removeItem(inst.instanceId);
        }
      }
    }
    return true;
  }

  public equipFromGrid(
    grid: InventoryGrid,
    instanceId: string
  ): { ok: boolean; message?: string } {
    const inst = grid.getItem(instanceId);
    if (!inst) return { ok: false };
    const def = getItemDef(inst.itemId);
    if (!def.equipSlot) {
      return { ok: false, message: "Cet objet ne peut pas être équipé." };
    }
    const slot = def.equipSlot;
    const previous = this.equipment[slot];

    // If swapping a bag, ensure the new bag can hold current backpack items
    if (slot === 'bag') {
      const targetCols = def.bagCols ?? 4;
      const targetRows = def.bagRows ?? 4;
      const removedTemp = grid.removeItem(instanceId);
      const resized = this.backpack.resize(targetCols, targetRows);
      if (!resized) {
        if (removedTemp) {
          grid.placeItem(
            removedTemp.itemId,
            removedTemp.x,
            removedTemp.y,
            removedTemp.rotated,
            removedTemp.qty,
            removedTemp.uses,
            removedTemp.instanceId
          );
        }
        return {
          ok: false,
          message: "Trop d'objets dans le sac pour équiper un sac plus petit.",
        };
      }
      this.equipment.bag = removedTemp;
      if (previous) {
        const rem = grid.autoAddItem(previous.itemId, previous.qty, previous.uses);
        if (rem > 0) {
          this.stash.autoAddItem(previous.itemId, previous.qty, previous.uses);
        }
      }
      return { ok: true };
    }

    const removed = grid.removeItem(instanceId);
    if (!removed) return { ok: false };
    this.equipment[slot] = removed;
    if (previous) {
      const rem = grid.autoAddItem(previous.itemId, previous.qty, previous.uses);
      if (rem > 0) {
        const rem2 = this.backpack.autoAddItem(previous.itemId, previous.qty, previous.uses);
        if (rem2 > 0) {
          this.stash.autoAddItem(previous.itemId, previous.qty, previous.uses);
        }
      }
    }
    return { ok: true };
  }

  public unequipToGrid(slot: EquipSlot, targetGrid: InventoryGrid): { ok: boolean; message?: string } {
    const equipped = this.equipment[slot];
    if (!equipped) return { ok: false };
    if (slot === 'mask') {
      return { ok: false, message: 'Gardez votre masque équipé (touche M pour le porter).' };
    }
    if (slot === 'bag') {
      // Must fit in 4x4 pockets
      const clone = new InventoryGrid(this.backpack.cols, this.backpack.rows);
      clone.deserialize(this.backpack.serialize());
      if (!clone.resize(4, 4)) {
        return { ok: false, message: 'Videz votre sac avant de le retirer (poches 4x4).' };
      }
      if (!targetGrid.canAutoAddInstance(equipped)) {
        return { ok: false, message: 'Pas assez de place dans le sac/coffre.' };
      }
      this.backpack.resize(4, 4);
      targetGrid.autoAddItem(equipped.itemId, equipped.qty, equipped.uses);
      this.equipment.bag = null;
      return { ok: true };
    }

    if (!targetGrid.canAutoAddInstance(equipped)) {
      return { ok: false, message: 'Pas assez de place.' };
    }
    targetGrid.autoAddItem(equipped.itemId, equipped.qty, equipped.uses);
    this.equipment[slot] = null;
    return { ok: true };
  }

  public expandStashForHideout(): void {
    this.stash.resize(8, 6);
  }

  public canAffordAnyCash(price: number): boolean {
    return this.cleanCash + this.dirtyCash >= price;
  }

  public spendPreferDirty(price: number): boolean {
    if (!this.canAffordAnyCash(price)) return false;
    const fromDirty = Math.min(this.dirtyCash, price);
    this.dirtyCash -= fromDirty;
    this.cleanCash -= price - fromDirty;
    return true;
  }

  public updatePassiveTimers(dt: number, inSafeZone: boolean): void {
    if (this.stations.launderingOwned && this.stations.launderingPool > 0) {
      this.stations.launderingTimer += dt;
      if (this.stations.launderingTimer >= 5) {
        this.stations.launderingTimer -= 5;
        const amount = Math.min(500, this.stations.launderingPool);
        this.stations.launderingPool -= amount;
        this.cleanCash += amount;
        this.totalLaundered += amount;
      }
    } else {
      this.stations.launderingTimer = 0;
    }

    if (this.stations.workbenchOwned && this.stations.workbenchActive && !this.stations.workbenchReady) {
      this.stations.workbenchTimer -= dt;
      if (this.stations.workbenchTimer <= 0) {
        this.stations.workbenchTimer = 0;
        this.stations.workbenchActive = false;
        this.stations.workbenchReady = true;
      }
    }

    if (this.stations.collectionCooldown > 0) {
      this.stations.collectionCooldown = Math.max(0, this.stations.collectionCooldown - dt);
    }

    if (inSafeZone && !this.isCriminal && this.notoriety > 0) {
      this.notoriety = Math.max(0, this.notoriety - dt * 0.04);
    }
  }

  public toSavePayload(): SavePayload {
    return {
      version: 1,
      cleanCash: Math.floor(this.cleanCash),
      dirtyCash: Math.floor(this.dirtyCash),
      vinnieDebt: Math.floor(this.vinnieDebt),
      notoriety: this.notoriety,
      playerHp: Math.floor(this.playerHp),
      hideoutOwned: this.hideoutOwned,
      victoryReached: this.victoryReached,
      stations: {
        ...this.stations,
        collectionOrder: [...this.stations.collectionOrder],
      },
      ownedVehicles: this.ownedVehicles.map((v) => ({ ...v })),
      equipment: {
        mask: this.equipment.mask ? { ...this.equipment.mask } : null,
        tool: this.equipment.tool ? { ...this.equipment.tool } : null,
        bag: this.equipment.bag ? { ...this.equipment.bag } : null,
        outfit: this.equipment.outfit ? { ...this.equipment.outfit } : null,
      },
      backpack: this.backpack.serialize(),
      stash: this.stash.serialize(),
      vehicleTrunks: Object.fromEntries(
        Object.entries(this.vehicleTrunks).map(([k, g]) => [k, g.serialize()])
      ),
    };
  }

  public applySavePayload(data: SavePayload): void {
    this.cleanCash = data.cleanCash ?? 500;
    this.dirtyCash = data.dirtyCash ?? 0;
    this.vinnieDebt = data.vinnieDebt ?? VINNIE_DEBT_INITIAL;
    this.notoriety = data.notoriety ?? 0;
    this.playerHp = Math.max(25, data.playerHp ?? 100);
    this.hideoutOwned = Boolean(data.hideoutOwned);
    this.victoryReached = Boolean(data.victoryReached);
    this.isCriminal = false;
    this.maskCooldown = 0;

    this.stations = {
      launderingOwned: Boolean(data.stations?.launderingOwned),
      launderingPool: data.stations?.launderingPool ?? 0,
      launderingTimer: data.stations?.launderingTimer ?? 0,
      workbenchOwned: Boolean(data.stations?.workbenchOwned),
      workbenchActive: Boolean(data.stations?.workbenchActive),
      workbenchTimer: data.stations?.workbenchTimer ?? 0,
      workbenchReady: Boolean(data.stations?.workbenchReady),
      collectionOwned: Boolean(data.stations?.collectionOwned),
      collectionOrder:
        Array.isArray(data.stations?.collectionOrder) && data.stations.collectionOrder.length === 3
          ? [...data.stations.collectionOrder]
          : generateCollectionOrder(),
      collectionCooldown: data.stations?.collectionCooldown ?? 0,
    };

    this.ownedVehicles = Array.isArray(data.ownedVehicles)
      ? data.ownedVehicles.map((v) => ({ ...v }))
      : [];

    this.equipment = {
      mask: data.equipment?.mask ?? {
        instanceId: 'eq_default_mask',
        itemId: 'ski_mask',
        x: 0,
        y: 0,
        rotated: false,
        qty: 1,
      },
      tool: data.equipment?.tool ?? null,
      bag: data.equipment?.bag ?? null,
      outfit: data.equipment?.outfit ?? null,
    };

    if (data.backpack) {
      this.backpack.deserialize(data.backpack);
    } else {
      const dims = this.getBagDimensions();
      this.backpack = new InventoryGrid(dims.cols, dims.rows);
    }

    if (data.stash) {
      this.stash.deserialize(data.stash);
    } else {
      this.stash = new InventoryGrid(this.hideoutOwned ? 8 : 4, this.hideoutOwned ? 6 : 4);
    }

    this.vehicleTrunks = {};
    if (data.vehicleTrunks) {
      for (const [k, g] of Object.entries(data.vehicleTrunks)) {
        const grid = new InventoryGrid(g.cols, g.rows);
        grid.deserialize(g);
        this.vehicleTrunks[k] = grid;
      }
    }
  }

  public reset(): void {
    const fresh = new GameState();
    this.applySavePayload(fresh.toSavePayload());
  }
}
