export type LootTableId =
  | 'supermarket_register'
  | 'supermarket_shelf'
  | 'gas_register'
  | 'gas_locker'
  | 'gas_shelf'
  | 'jewelry_case'
  | 'jewelry_safe'
  | 'dumpster';

export interface LootEntry {
  itemId: string;
  weight: number;
  minQty: number;
  maxQty: number;
}

export interface LootDrop {
  itemId: string;
  qty: number;
}

const LOOT_TABLES: Record<LootTableId, { rollsMin: number; rollsMax: number; entries: LootEntry[] }> = {
  supermarket_register: {
    rollsMin: 1,
    rollsMax: 2,
    entries: [
      { itemId: 'crumpled_bills', weight: 80, minQty: 2, maxQty: 5 },
      { itemId: 'stolen_phone', weight: 20, minQty: 1, maxQty: 1 },
    ],
  },
  supermarket_shelf: {
    rollsMin: 2,
    rollsMax: 3,
    entries: [
      { itemId: 'alcohol_pack', weight: 55, minQty: 1, maxQty: 1 },
      { itemId: 'stolen_phone', weight: 25, minQty: 1, maxQty: 1 },
      { itemId: 'crumpled_bills', weight: 12, minQty: 1, maxQty: 2 },
      { itemId: 'golden_bottle', weight: 8, minQty: 1, maxQty: 1 },
    ],
  },
  gas_register: {
    rollsMin: 1,
    rollsMax: 2,
    entries: [
      { itemId: 'crumpled_bills', weight: 75, minQty: 3, maxQty: 6 },
      { itemId: 'stolen_phone', weight: 25, minQty: 1, maxQty: 1 },
    ],
  },
  gas_shelf: {
    rollsMin: 2,
    rollsMax: 3,
    entries: [
      { itemId: 'special_canister', weight: 40, minQty: 1, maxQty: 1 },
      { itemId: 'toolbox', weight: 35, minQty: 1, maxQty: 1 },
      { itemId: 'alcohol_pack', weight: 15, minQty: 1, maxQty: 1 },
      { itemId: 'raw_contraband', weight: 10, minQty: 1, maxQty: 1 },
    ],
  },
  gas_locker: {
    rollsMin: 2,
    rollsMax: 3,
    entries: [
      { itemId: 'premium_compressor', weight: 32, minQty: 1, maxQty: 1 },
      { itemId: 'raw_contraband', weight: 30, minQty: 1, maxQty: 1 },
      { itemId: 'toolbox', weight: 20, minQty: 1, maxQty: 1 },
      { itemId: 'crumpled_bills', weight: 18, minQty: 4, maxQty: 8 },
    ],
  },
  jewelry_case: {
    rollsMin: 2,
    rollsMax: 3,
    entries: [
      { itemId: 'costume_jewelry', weight: 32, minQty: 1, maxQty: 1 },
      { itemId: 'silver_necklace', weight: 34, minQty: 1, maxQty: 1 },
      { itemId: 'diamond_ring', weight: 22, minQty: 1, maxQty: 1 },
      { itemId: 'luxury_watch', weight: 12, minQty: 1, maxQty: 1 },
    ],
  },
  jewelry_safe: {
    rollsMin: 3,
    rollsMax: 4,
    entries: [
      { itemId: 'luxury_watch', weight: 30, minQty: 1, maxQty: 1 },
      { itemId: 'rare_earrings', weight: 25, minQty: 1, maxQty: 1 },
      { itemId: 'diamond_ring', weight: 25, minQty: 1, maxQty: 1 },
      { itemId: 'raw_contraband', weight: 20, minQty: 1, maxQty: 1 },
    ],
  },
  dumpster: {
    rollsMin: 1,
    rollsMax: 2,
    entries: [
      { itemId: 'crumpled_bills', weight: 45, minQty: 1, maxQty: 2 },
      { itemId: 'alcohol_pack', weight: 30, minQty: 1, maxQty: 1 },
      { itemId: 'costume_jewelry', weight: 15, minQty: 1, maxQty: 1 },
      { itemId: 'stolen_phone', weight: 10, minQty: 1, maxQty: 1 },
    ],
  },
};

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function rollLootTable(tableId: LootTableId): LootDrop[] {
  const table = LOOT_TABLES[tableId];
  const rolls = randomInt(table.rollsMin, table.rollsMax);
  const totalWeight = table.entries.reduce((sum, e) => sum + e.weight, 0);
  const drops: LootDrop[] = [];

  for (let i = 0; i < rolls; i++) {
    let r = Math.random() * totalWeight;
    let picked = table.entries[0];
    for (const entry of table.entries) {
      r -= entry.weight;
      if (r <= 0) {
        picked = entry;
        break;
      }
    }
    drops.push({
      itemId: picked.itemId,
      qty: randomInt(picked.minQty, picked.maxQty),
    });
  }

  return drops;
}
