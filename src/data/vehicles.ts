export type VehicleType = 'sedan' | 'van' | 'coupe';

export interface VehicleDef {
  type: VehicleType;
  name: string;
  description: string;
  price: number;
  stealable: boolean;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brake: number;
  turnRate: number;
  maxHp: number;
  trunkCols: number;
  trunkRows: number;
  length: number;
  width: number;
  color: number;
}

export const VEHICLE_DEFS: Record<VehicleType, VehicleDef> = {
  sedan: {
    type: 'sedan',
    name: 'Berline Urbaine',
    description: 'Équilibrée et discrète. Coffre 4x4. Trouvable garée en ville.',
    price: 4000,
    stealable: true,
    maxSpeed: 28,
    reverseSpeed: 11,
    accel: 18,
    brake: 32,
    turnRate: 2.35,
    maxHp: 110,
    trunkCols: 4,
    trunkRows: 4,
    length: 4.4,
    width: 2.0,
    color: 0x3b82f6,
  },
  van: {
    type: 'van',
    name: 'Van Utilitaire',
    description: 'Robuste avec un énorme coffre 8x6 idéal pour la contrebande.',
    price: 7500,
    stealable: false,
    maxSpeed: 22,
    reverseSpeed: 9,
    accel: 13,
    brake: 26,
    turnRate: 1.9,
    maxHp: 180,
    trunkCols: 8,
    trunkRows: 6,
    length: 5.2,
    width: 2.25,
    color: 0xe2e8f0,
  },
  coupe: {
    type: 'coupe',
    name: 'Coupé Sport',
    description: 'Vitesse explosive pour semer la police. Coffre compact 3x3.',
    price: 12000,
    stealable: false,
    maxSpeed: 40,
    reverseSpeed: 14,
    accel: 28,
    brake: 40,
    turnRate: 2.75,
    maxHp: 85,
    trunkCols: 3,
    trunkRows: 3,
    length: 4.3,
    width: 2.05,
    color: 0xff4d6d,
  },
};

export const VEHICLE_TYPE_LIST: VehicleType[] = ['sedan', 'van', 'coupe'];
