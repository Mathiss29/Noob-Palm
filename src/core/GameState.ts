import { COLLECTION_CANDIDATE_IDS, EquipSlot, GridItemInstance, SerializedGrid } from '../data/items';
import { VehicleType } from '../data/vehicles';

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
  public notoriety = 0; // 0..5 float (display floor/ceil)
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

  public backpackData: SerializedGrid = { cols: 4, rows: 4, items: [] };
  public stashData: SerializedGrid = { cols: 4, rows: 4, items: [] };
  public vehicleTrunksData: Record<string, SerializedGrid> = {};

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
    // Laundering: $500 dirty -> clean every 5s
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

    // Workbench contraband processing: 20s
    if (this.stations.workbenchOwned && this.stations.workbenchActive && !this.stations.workbenchReady) {
      this.stations.workbenchTimer -= dt;
      if (this.stations.workbenchTimer <= 0) {
        this.stations.workbenchTimer = 0;
        this.stations.workbenchActive = false;
        this.stations.workbenchReady = true;
      }
    }

    // Collection refresh cooldown: 60s
    if (this.stations.collectionCooldown > 0) {
      this.stations.collectionCooldown = Math.max(0, this.stations.collectionCooldown - dt);
    }

    // Slow notoriety decay when staying discreet in safe zone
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
      backpack: {
        cols: this.backpackData.cols,
        rows: this.backpackData.rows,
        items: this.backpackData.items.map((i) => ({ ...i })),
      },
      stash: {
        cols: this.stashData.cols,
        rows: this.stashData.rows,
        items: this.stashData.items.map((i) => ({ ...i })),
      },
      vehicleTrunks: Object.fromEntries(
        Object.entries(this.vehicleTrunksData).map(([k, g]) => [
          k,
          { cols: g.cols, rows: g.rows, items: g.items.map((i) => ({ ...i })) },
        ])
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

    this.backpackData = data.backpack ?? { cols: 4, rows: 4, items: [] };
    this.stashData = data.stash ?? { cols: 4, rows: 4, items: [] };
    this.vehicleTrunksData = data.vehicleTrunks ?? {};
  }

  public reset(): void {
    const fresh = new GameState();
    this.applySavePayload(fresh.toSavePayload());
  }
}
