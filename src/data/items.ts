export type ItemRarity = 'common' | 'rare' | 'epic';
export type EquipSlot = 'mask' | 'tool' | 'bag' | 'outfit';
export type ItemCategory = 'loot' | 'cargo' | 'tool' | 'equipment';

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  width: number;
  height: number;
  baseValue: number;
  maxStack: number;
  sellable: boolean;
  equipSlot?: EquipSlot;
  buyPrice?: number;
  maxUses?: number;
  bagCols?: number;
  bagRows?: number;
  damageReduction?: number;
}

export interface GridItemInstance {
  instanceId: string;
  itemId: string;
  x: number;
  y: number;
  rotated: boolean;
  qty: number;
  uses?: number;
}

export interface SerializedGrid {
  cols: number;
  rows: number;
  items: GridItemInstance[];
}

export const ITEMS: Record<string, ItemDef> = {
  // Supérette / Rues
  alcohol_pack: {
    id: 'alcohol_pack',
    name: "Pack d'alcool",
    description: 'Six bouteilles premier prix. Facile à trouver, lourd à porter.',
    category: 'loot',
    rarity: 'common',
    width: 1,
    height: 2,
    baseValue: 60,
    maxStack: 1,
    sellable: true,
  },
  golden_bottle: {
    id: 'golden_bottle',
    name: 'Bouteille Dorée',
    description: 'Millésime rare caché derrière le comptoir. Très prisé des collectionneurs.',
    category: 'loot',
    rarity: 'rare',
    width: 1,
    height: 2,
    baseValue: 1800,
    maxStack: 1,
    sellable: true,
  },
  crumpled_bills: {
    id: 'crumpled_bills',
    name: 'Billets froissés',
    description: 'Petites coupures volées dans les caisses. Empilables jusqu’à 20.',
    category: 'loot',
    rarity: 'common',
    width: 1,
    height: 1,
    baseValue: 100,
    maxStack: 20,
    sellable: true,
  },
  stolen_phone: {
    id: 'stolen_phone',
    name: 'Téléphone volé',
    description: 'Smartphone récent encore déverrouillé.',
    category: 'loot',
    rarity: 'common',
    width: 1,
    height: 1,
    baseValue: 250,
    maxStack: 1,
    sellable: true,
  },

  // Station-Service
  toolbox: {
    id: 'toolbox',
    name: 'Boîte à outils',
    description: 'Outillage professionnel de mécanique.',
    category: 'loot',
    rarity: 'common',
    width: 2,
    height: 1,
    baseValue: 400,
    maxStack: 1,
    sellable: true,
  },
  premium_compressor: {
    id: 'premium_compressor',
    name: 'Compresseur Premium',
    description: 'Équipement lourd haute valeur trouvé dans le casier verrouillé.',
    category: 'loot',
    rarity: 'rare',
    width: 2,
    height: 2,
    baseValue: 3200,
    maxStack: 1,
    sellable: true,
  },
  special_canister: {
    id: 'special_canister',
    name: 'Bidon spécial',
    description: 'Additif de compétition introuvable en rayon standard.',
    category: 'loot',
    rarity: 'common',
    width: 1,
    height: 2,
    baseValue: 300,
    maxStack: 1,
    sellable: true,
  },

  // Bijouterie
  costume_jewelry: {
    id: 'costume_jewelry',
    name: 'Bijou fantaisie',
    description: 'Brillant mais sans grande valeur réelle.',
    category: 'loot',
    rarity: 'common',
    width: 1,
    height: 1,
    baseValue: 150,
    maxStack: 1,
    sellable: true,
  },
  silver_necklace: {
    id: 'silver_necklace',
    name: 'Collier en argent',
    description: 'Chaîne finement travaillée, facile à glisser dans la poche.',
    category: 'loot',
    rarity: 'rare',
    width: 1,
    height: 1,
    baseValue: 450,
    maxStack: 1,
    sellable: true,
  },
  diamond_ring: {
    id: 'diamond_ring',
    name: 'Bague en diamant',
    description: 'Solitaire étincelant d’une pureté remarquable.',
    category: 'loot',
    rarity: 'rare',
    width: 1,
    height: 1,
    baseValue: 2200,
    maxStack: 1,
    sellable: true,
  },
  luxury_watch: {
    id: 'luxury_watch',
    name: 'Montre de luxe',
    description: 'Chronographe suisse volé dans le coffre-fort.',
    category: 'loot',
    rarity: 'epic',
    width: 1,
    height: 1,
    baseValue: 3500,
    maxStack: 1,
    sellable: true,
  },
  rare_earrings: {
    id: 'rare_earrings',
    name: "Boucles d'oreilles rares",
    description: 'Pièce maîtresse de la bijouterie de Palm Bay.',
    category: 'loot',
    rarity: 'epic',
    width: 1,
    height: 1,
    baseValue: 5000,
    maxStack: 1,
    sellable: true,
  },

  // Cargo & Empire
  raw_contraband: {
    id: 'raw_contraband',
    name: 'Caisse de contrebande brute',
    description: 'Marchandise non traitée. Traitez-la à l’Établi de Contrebande pour tripler sa valeur.',
    category: 'cargo',
    rarity: 'rare',
    width: 2,
    height: 2,
    baseValue: 1500,
    maxStack: 1,
    sellable: true,
  },
  processed_contraband: {
    id: 'processed_contraband',
    name: 'Caisse de contrebande traitée',
    description: 'Cargaison reconditionnée prête pour la revente au Receleur.',
    category: 'cargo',
    rarity: 'epic',
    width: 2,
    height: 2,
    baseValue: 4800,
    maxStack: 1,
    sellable: true,
  },
  collection_crate: {
    id: 'collection_crate',
    name: 'Caisse de Collection complète',
    description: 'Commande spéciale emballée sur la Table de Collection.',
    category: 'cargo',
    rarity: 'epic',
    width: 2,
    height: 2,
    baseValue: 9500,
    maxStack: 1,
    sellable: true,
  },

  // Outils & Équipement
  ski_mask: {
    id: 'ski_mask',
    name: 'Masque de ski',
    description: 'Indispensable pour basculer en mode Criminel (touche M).',
    category: 'equipment',
    rarity: 'common',
    width: 1,
    height: 1,
    baseValue: 0,
    maxStack: 1,
    sellable: false,
    equipSlot: 'mask',
  },
  crowbar: {
    id: 'crowbar',
    name: 'Pied-de-biche',
    description: 'Outil polyvalent permettant de forcer les vitrines et les caisses plus vite.',
    category: 'tool',
    rarity: 'common',
    width: 2,
    height: 1,
    baseValue: 100,
    maxStack: 1,
    sellable: false,
    equipSlot: 'tool',
    buyPrice: 200,
  },
  lockpick_kit: {
    id: 'lockpick_kit',
    name: 'Kit de crochetage',
    description: 'Ouvre les casiers verrouillés (Station-Service). 3 utilisations.',
    category: 'tool',
    rarity: 'rare',
    width: 1,
    height: 1,
    baseValue: 150,
    maxStack: 5,
    sellable: false,
    equipSlot: 'tool',
    buyPrice: 300,
    maxUses: 3,
  },
  mini_drill: {
    id: 'mini_drill',
    name: 'Mini-Perceuse',
    description: 'Indispensable pour percer le coffre-fort de la Bijouterie (10s, bruyant).',
    category: 'tool',
    rarity: 'epic',
    width: 2,
    height: 1,
    baseValue: 750,
    maxStack: 1,
    sellable: false,
    equipSlot: 'tool',
    buyPrice: 1500,
  },
  duffel_bag: {
    id: 'duffel_bag',
    name: 'Sac de sport',
    description: 'Étend votre inventaire à 6 x 5 cases.',
    category: 'equipment',
    rarity: 'rare',
    width: 2,
    height: 2,
    baseValue: 1000,
    maxStack: 1,
    sellable: false,
    equipSlot: 'bag',
    buyPrice: 2000,
    bagCols: 6,
    bagRows: 5,
  },
  tactical_bag: {
    id: 'tactical_bag',
    name: 'Sac tactique',
    description: 'Étend votre inventaire à 8 x 6 cases.',
    category: 'equipment',
    rarity: 'epic',
    width: 2,
    height: 2,
    baseValue: 3000,
    maxStack: 1,
    sellable: false,
    equipSlot: 'bag',
    buyPrice: 6000,
    bagCols: 8,
    bagRows: 6,
  },
  kevlar_vest: {
    id: 'kevlar_vest',
    name: 'Gilet renforcé',
    description: 'Réduit de 40 % les dégâts infligés par la police.',
    category: 'equipment',
    rarity: 'rare',
    width: 2,
    height: 2,
    baseValue: 1200,
    maxStack: 1,
    sellable: false,
    equipSlot: 'outfit',
    buyPrice: 2500,
    damageReduction: 0.4,
  },
};

export const ALL_ITEM_IDS = Object.keys(ITEMS);

export const COLLECTION_CANDIDATE_IDS: string[] = [
  'alcohol_pack',
  'stolen_phone',
  'toolbox',
  'special_canister',
  'costume_jewelry',
  'silver_necklace',
  'golden_bottle',
  'diamond_ring',
];

export function getItemDef(itemId: string): ItemDef {
  const def = ITEMS[itemId];
  if (!def) {
    throw new Error(`Unknown item ID: ${itemId}`);
  }
  return def;
}

export function getItemDimensions(itemId: string, rotated: boolean): { w: number; h: number } {
  const def = getItemDef(itemId);
  return rotated ? { w: def.height, h: def.width } : { w: def.width, h: def.height };
}

export function getItemValuePerCell(def: ItemDef): number {
  const cells = Math.max(1, def.width * def.height);
  return Math.round(def.baseValue / cells);
}

export function createInstanceId(prefix = 'it'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
