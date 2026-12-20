import * as THREE from 'three';
import { createVehicleMesh, VehicleMeshParts } from '../assets/MeshFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../core/GameState';
import { InputManager } from '../core/InputManager';
import { VEHICLE_DEFS, VehicleType } from '../data/vehicles';
import { InventoryGrid } from '../inventory/InventoryGrid';
import { HeistManager } from './HeistManager';
import { WorldBuilder } from './WorldBuilder';

export interface WorldVehicle {
  id: string;
  type: VehicleType;
  owned: boolean;
  stolen: boolean;
  parts: VehicleMeshParts;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  hp: number;
  maxHp: number;
  trunk: InventoryGrid;
}

export interface VehicleHudInfo {
  driving: boolean;
  name: string;
  speedKmh: number;
  hp: number;
  maxHp: number;
  stolen: boolean;
}

export class VehicleManager {
  public vehicles: WorldVehicle[] = [];
  public activeVehicle: WorldVehicle | null = null;

  private scene: THREE.Scene;
  private state: GameState;
  private world: WorldBuilder;
  private input: InputManager;
  private sound: SoundManager;
  private onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
  private repairToastCooldown = 0;

  constructor(
    scene: THREE.Scene,
    state: GameState,
    world: WorldBuilder,
    input: InputManager,
    sound: SoundManager,
    onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void
  ) {
    this.scene = scene;
    this.state = state;
    this.world = world;
    this.input = input;
    this.sound = sound;
    this.onNotify = onNotify;

    this.rebuildVehicles();
  }

  public rebuildVehicles(): void {
    // Clear existing meshes
    for (const v of this.vehicles) {
      this.scene.remove(v.parts.group);
    }
    this.vehicles = [];
    this.activeVehicle = null;

    // 1. Spawn parked stealable sedans in Palm Bay
    const parkedSpots: Array<{ id: string; x: number; z: number; yaw: number }> = [
      { id: 'parked_sedan_1', x: -16, z: 36, yaw: Math.PI / 2 },
      { id: 'parked_sedan_2', x: -22, z: -15, yaw: -Math.PI / 2 },
      { id: 'parked_sedan_3', x: 22, z: -14, yaw: Math.PI / 2 },
      { id: 'parked_sedan_4', x: 60, z: -64, yaw: Math.PI },
    ];
    for (const p of parkedSpots) {
      this.spawnVehicleInstance(p.id, 'sedan', false, false, p.x, p.z, p.yaw);
    }

    // 2. Spawn player's owned vehicles at Motel or Hideout parking area
    const base = this.state.hideoutOwned ? this.world.hideoutParkingPos : this.world.motelParkingPos;
    this.state.ownedVehicles.forEach((rec, idx) => {
      const offsetX = (idx % 3) * 5.2 - 3;
      const offsetZ = Math.floor(idx / 3) * 6.4;
      const v = this.spawnVehicleInstance(
        rec.id,
        rec.type,
        true,
        false,
        base.x + offsetX,
        base.z + offsetZ,
        0,
        rec.hp
      );
      v.hp = Math.max(15, Math.min(v.maxHp, rec.hp));
    });
  }

  public spawnPurchasedVehicle(type: VehicleType): WorldVehicle {
    const id = `own_${type}_${Date.now().toString(36)}`;
    const def = VEHICLE_DEFS[type];
    this.state.ownedVehicles.push({ id, type, hp: def.maxHp });

    const base = this.state.hideoutOwned ? this.world.hideoutParkingPos : this.world.motelParkingPos;
    const count = this.state.ownedVehicles.length - 1;
    const spawnX = base.x + ((count % 3) * 4.8 - 2.5);
    const spawnZ = base.z + Math.floor(count / 3) * 6.5;

    const v = this.spawnVehicleInstance(id, type, true, false, spawnX, spawnZ, 0, def.maxHp);
    return v;
  }

  private spawnVehicleInstance(
    id: string,
    type: VehicleType,
    owned: boolean,
    stolen: boolean,
    x: number,
    z: number,
    yaw: number,
    hpOverride?: number
  ): WorldVehicle {
    const def = VEHICLE_DEFS[type];
    const parts = createVehicleMesh(type);
    parts.group.position.set(x, 0, z);
    parts.group.rotation.y = yaw;
    this.scene.add(parts.group);

    const trunk = this.state.getOrCreateVehicleTrunk(id, type);
    const v: WorldVehicle = {
      id,
      type,
      owned,
      stolen,
      parts,
      position: new THREE.Vector3(x, 0, z),
      yaw,
      speed: 0,
      hp: hpOverride ?? def.maxHp,
      maxHp: def.maxHp,
      trunk,
    };
    this.vehicles.push(v);
    return v;
  }

  public getNearestVehicleForEntry(pos: THREE.Vector3, maxDist = 4.2): WorldVehicle | null {
    let best: WorldVehicle | null = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      const d = v.position.distanceTo(pos);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  public getNearestTrunk(pos: THREE.Vector3, maxDist = 3.2): WorldVehicle | null {
    let best: WorldVehicle | null = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      const def = VEHICLE_DEFS[v.type];
      const trunkX = v.position.x - Math.sin(v.yaw) * (def.length * 0.56);
      const trunkZ = v.position.z - Math.cos(v.yaw) * (def.length * 0.56);
      const d = Math.hypot(pos.x - trunkX, pos.z - trunkZ);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  public getNearbyVehicleForFence(pos: THREE.Vector3, maxDist = 14): WorldVehicle | null {
    let best: WorldVehicle | null = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      if ((v.owned || v.stolen) && !v.trunk.isEmpty()) {
        const d = v.position.distanceTo(pos);
        if (d < bestDist) {
          bestDist = d;
          best = v;
        }
      }
    }
    return best;
  }

  public tryToggleVehicle(
    playerPos: THREE.Vector3,
    heists: HeistManager,
    onExitPos: (pos: THREE.Vector3) => void
  ): void {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const def = VEHICLE_DEFS[v.type];
      const exitX = v.position.x - Math.cos(v.yaw) * (def.width * 0.85 + 0.9);
      const exitZ = v.position.z + Math.sin(v.yaw) * (def.width * 0.85 + 0.9);
      const safe = this.world.resolveCircleCollision(exitX, exitZ, 0.55);
      onExitPos(new THREE.Vector3(safe.x, 0, safe.z));
      v.speed = 0;
      this.activeVehicle = null;
      this.sound.updateEngineSound(false, 0);
      this.sound.playUiClick();
      return;
    }

    const nearest = this.getNearestVehicleForEntry(playerPos);
    if (!nearest) return;

    if (nearest.hp <= 0) {
      this.onNotify('Ce véhicule est hors service !', 'error');
      return;
    }

    if (nearest.owned || nearest.stolen) {
      this.activeVehicle = nearest;
      this.sound.playUiClick();
      this.onNotify(`Vous conduisez : ${VEHICLE_DEFS[nearest.type].name}`, 'info');
      return;
    }

    // Stealing a parked sedan requires Criminal mode
    if (!this.state.isCriminal) {
      this.onNotify('Mettez votre masque (M) pour voler ce véhicule.', 'error');
      return;
    }

    this.sound.playLockpick();
    heists.startTimedAction('Crochetage du véhicule...', 3.0, () => {
      nearest.stolen = true;
      this.state.addNotoriety(0.5);
      this.activeVehicle = nearest;
      this.sound.playUiClick();
      this.onNotify('Véhicule volé ! Attention aux patrouilles !', 'error');
    });
  }

  public damageActiveVehicle(dmg: number, onVehicleDisabled: () => void): void {
    const v = this.activeVehicle;
    if (!v) return;
    v.hp = Math.max(0, v.hp - dmg);
    this.syncOwnedHp(v);
    v.parts.smokeGroup.visible = v.hp < v.maxHp * 0.3;
    if (v.hp <= 0) {
      v.speed = 0;
      this.sound.playCrash();
      this.onNotify('Véhicule détruit / en panne !', 'error');
      onVehicleDisabled();
    }
  }

  private syncOwnedHp(v: WorldVehicle): void {
    if (!v.owned) return;
    const rec = this.state.ownedVehicles.find((o) => o.id === v.id);
    if (rec) rec.hp = v.hp;
  }

  public getHudInfo(): VehicleHudInfo {
    if (!this.activeVehicle) {
      return { driving: false, name: '', speedKmh: 0, hp: 0, maxHp: 100, stolen: false };
    }
    const v = this.activeVehicle;
    return {
      driving: true,
      name: VEHICLE_DEFS[v.type].name,
      speedKmh: Math.round(Math.abs(v.speed) * 3.8),
      hp: Math.round(v.hp),
      maxHp: v.maxHp,
      stolen: v.stolen,
    };
  }

  public getDriverPosition(): THREE.Vector3 | null {
    return this.activeVehicle ? this.activeVehicle.position : null;
  }

  public isDrivingStolen(): boolean {
    return this.activeVehicle !== null && this.activeVehicle.stolen;
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    onVehicleDisabled: () => void
  ): void {
    this.repairToastCooldown = Math.max(0, this.repairToastCooldown - dt);

    // Passive smoke check & hideout auto-repair for owned vehicles
    for (const v of this.vehicles) {
      v.parts.smokeGroup.visible = v.hp < v.maxHp * 0.3;
      if (v.owned && v.hp < v.maxHp && this.world.isInHideoutRepairZone(v.position.x, v.position.z, this.state.hideoutOwned)) {
        v.hp = v.maxHp;
        this.syncOwnedHp(v);
        v.parts.smokeGroup.visible = false;
        if (this.repairToastCooldown <= 0) {
          this.repairToastCooldown = 3;
          this.sound.playCash();
          this.onNotify('Véhicule réparé gratuitement à la Planque !', 'success');
        }
      }
    }

    const v = this.activeVehicle;
    if (!v) {
      this.sound.updateEngineSound(false, 0);
      return;
    }

    const def = VEHICLE_DEFS[v.type];
    const axes = this.input.getMoveAxes();
    const handbrake = this.input.isDown('Space');

    if (v.hp <= 0) {
      v.speed *= 0.9;
      this.sound.updateEngineSound(false, 0);
    } else {
      if (axes.forward > 0) {
        v.speed += def.accel * dt;
      } else if (axes.forward < 0) {
        if (v.speed > 0.5) {
          v.speed -= def.brake * dt;
        } else {
          v.speed -= def.accel * 0.7 * dt;
        }
      } else {
        // Natural rolling resistance
        const drag = Math.min(Math.abs(v.speed), 9 * dt);
        v.speed -= Math.sign(v.speed) * drag;
      }

      if (handbrake) {
        const brakeDrag = Math.min(Math.abs(v.speed), 24 * dt);
        v.speed -= Math.sign(v.speed) * brakeDrag;
      }

      v.speed = Math.max(-def.reverseSpeed, Math.min(def.maxSpeed, v.speed));

      // Steering (responsive arcade drift when handbrake held)
      if (Math.abs(v.speed) > 0.4) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        const speedFactor = Math.min(1, Math.abs(v.speed) / 8);
        const driftBoost = handbrake ? 1.48 : 1.0;
        v.yaw -= axes.right * def.turnRate * driftBoost * speedFactor * dirSign * dt;
      }

      this.sound.updateEngineSound(true, Math.abs(v.speed) / def.maxSpeed);
    }

    const nextX = v.position.x + Math.sin(v.yaw) * v.speed * dt;
    const nextZ = v.position.z + Math.cos(v.yaw) * v.speed * dt;
    const resolved = this.world.resolveCircleCollision(nextX, nextZ, def.width * 0.65);

    if (resolved.collided && Math.abs(v.speed) > 10) {
      const dmg = Math.min(28, Math.abs(v.speed) * 0.75);
      v.speed *= -0.25;
      this.sound.playCrash();
      this.damageActiveVehicle(dmg, onVehicleDisabled);
    } else if (resolved.collided) {
      v.speed *= 0.25;
    }

    v.position.x = resolved.x;
    v.position.z = resolved.z;
    v.parts.group.position.copy(v.position);
    v.parts.group.rotation.y = v.yaw;

    for (const w of v.parts.wheels) {
      w.rotation.x += v.speed * dt * 1.9;
    }

    // Dynamic chase camera behind vehicle
    const camDist = 9.5 + Math.abs(v.speed) * 0.08;
    const camHeight = 4.6 + Math.abs(v.speed) * 0.025;
    const desiredCam = new THREE.Vector3(
      v.position.x - Math.sin(v.yaw) * camDist,
      v.position.y + camHeight,
      v.position.z - Math.cos(v.yaw) * camDist
    );
    camera.position.lerp(desiredCam, Math.min(1, dt * 8));
    camera.lookAt(
      v.position.x + Math.sin(v.yaw) * 3.5,
      v.position.y + 1.4,
      v.position.z + Math.cos(v.yaw) * 3.5
    );
  }
}
