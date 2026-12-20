import * as THREE from 'three';
import {
  CharacterMeshParts,
  createPoliceOfficerMesh,
  createVehicleMesh,
  VehicleMeshParts,
} from '../assets/MeshFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../core/GameState';
import { WorldBuilder } from './WorldBuilder';

interface FootOfficer {
  parts: CharacterMeshParts;
  position: THREE.Vector3;
  patrolA: THREE.Vector3;
  patrolB: THREE.Vector3;
  toB: boolean;
  yaw: number;
  walkTime: number;
  attackCooldown: number;
}

export interface PoliceCruiser {
  parts: VehicleMeshParts;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  waypointIdx: number;
  ramCooldown: number;
  active: boolean;
}

export interface PoliceHudState {
  inChase: boolean;
  spotted: boolean;
  escapeProgress: number; // 0..1
  escapeSecondsLeft: number;
}

export class PoliceManager {
  public readonly footOfficers: FootOfficer[] = [];
  public readonly cruisers: PoliceCruiser[] = [];

  public inChase = false;
  public playerSpotted = false;
  public escapeTimer = 0; // reaches 15s to escape
  public readonly escapeDuration = 15;

  private flashTimer = 0;
  private flashState = false;
  private waypoints: THREE.Vector3[];

  private state: GameState;
  private world: WorldBuilder;
  private sound: SoundManager;
  private onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
  private onArrested: (surrendered: boolean) => void;

  constructor(
    scene: THREE.Scene,
    state: GameState,
    world: WorldBuilder,
    sound: SoundManager,
    onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void,
    onArrested: (surrendered: boolean) => void
  ) {
    this.state = state;
    this.world = world;
    this.sound = sound;
    this.onNotify = onNotify;
    this.onArrested = onArrested;
    this.waypoints = world.getRoadWaypoints();

    // Foot patrol officers near key commercial zones
    const patrols: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-48, 0, -14), new THREE.Vector3(-24, 0, -14)],
      [new THREE.Vector3(24, 0, -14), new THREE.Vector3(52, 0, -14)],
      [new THREE.Vector3(26, 0, -64), new THREE.Vector3(54, 0, -64)],
    ];

    for (const [a, b] of patrols) {
      const parts = createPoliceOfficerMesh();
      parts.group.position.copy(a);
      scene.add(parts.group);
      this.footOfficers.push({
        parts,
        position: a.clone(),
        patrolA: a.clone(),
        patrolB: b.clone(),
        toB: true,
        yaw: 0,
        walkTime: 0,
        attackCooldown: 0,
      });
    }

    // Pre-create 3 police cruisers; active count scales with Notoriety
    const startPositions = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(80, 0, -52),
      new THREE.Vector3(-80, 0, 0),
    ];
    for (let i = 0; i < 3; i++) {
      const parts = createVehicleMesh('police');
      parts.group.position.copy(startPositions[i]);
      scene.add(parts.group);
      this.cruisers.push({
        parts,
        position: startPositions[i].clone(),
        yaw: 0,
        speed: 0,
        waypointIdx: (i * 2) % this.waypoints.length,
        ramCooldown: 0,
        active: i === 0,
      });
    }
  }

  public triggerAlert(x: number, z: number): void {
    this.inChase = true;
    this.escapeTimer = 0;
    this.sound.setSirenActive(true);
    // Nudge nearest inactive/active cruiser toward alert source
    const target = this.cruisers[0];
    if (target) {
      target.active = true;
      const dx = x - target.position.x;
      const dz = z - target.position.z;
      target.yaw = Math.atan2(dx, dz);
    }
  }

  public surrender(): void {
    if (!this.inChase && !this.state.isCriminal) return;
    this.clearChase();
    this.state.backpack.clear();
    this.state.dirtyCash = 0;
    this.state.isCriminal = false;
    this.state.maskCooldown = 0;
    this.state.playerHp = this.state.maxPlayerHp;
    this.state.notoriety = Math.max(0, this.state.notoriety - 1);
    this.sound.playBust();
    this.onArrested(true);
  }

  public forceArrest(): void {
    this.clearChase();
    this.state.backpack.clear();
    this.state.dirtyCash = 0;
    this.state.equipment.tool = null;
    this.state.equipment.outfit = null;
    this.state.isCriminal = false;
    this.state.maskCooldown = 0;
    this.state.playerHp = this.state.maxPlayerHp;
    this.state.notoriety = Math.max(0, this.state.notoriety - 1.5);
    this.sound.playBust();
    this.onArrested(false);
  }

  public clearChase(): void {
    this.inChase = false;
    this.playerSpotted = false;
    this.escapeTimer = 0;
    this.sound.setSirenActive(false);
  }

  public getHudState(): PoliceHudState {
    return {
      inChase: this.inChase,
      spotted: this.playerSpotted,
      escapeProgress: Math.min(1, this.escapeTimer / this.escapeDuration),
      escapeSecondsLeft: Math.max(0, Math.ceil(this.escapeDuration - this.escapeTimer)),
    };
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    inStolenVehicle: boolean,
    isDriving: boolean,
    onDamageVehicle?: (dmg: number) => void
  ): void {
    const noto = this.state.getNotorietyLevel();
    const desiredCruisers = noto >= 4 ? 3 : noto >= 3 ? 2 : 1;
    for (let i = 0; i < this.cruisers.length; i++) {
      this.cruisers[i].active = i < desiredCruisers;
      this.cruisers[i].parts.group.visible = this.cruisers[i].active;
    }

    const inSafeZone = this.world.isInSafeZone(playerPos.x, playerPos.z, this.state.hideoutOwned);
    const wanted = (this.state.isCriminal || inStolenVehicle) && !inSafeZone;

    let anySpotted = false;

    // 1. Update Foot Officers
    for (const o of this.footOfficers) {
      o.attackCooldown = Math.max(0, o.attackCooldown - dt);
      const dx = playerPos.x - o.position.x;
      const dz = playerPos.z - o.position.z;
      const dist = Math.hypot(dx, dz);

      const sightRange = this.inChase ? 34 : 20;
      const sees = wanted && dist < sightRange;
      if (sees) {
        anySpotted = true;
        if (!this.inChase) {
          this.inChase = true;
          this.escapeTimer = 0;
          this.sound.setSirenActive(true);
          this.onNotify('Repéré par un policier ! Fuyez ou rendez-vous [G] !', 'error');
        }
      }

      let targetX: number;
      let targetZ: number;
      let moveSpeed: number;

      if ((this.inChase && !inSafeZone && dist < 44) || sees) {
        targetX = playerPos.x;
        targetZ = playerPos.z;
        moveSpeed = 5.4;
      } else {
        const patrolTarget = o.toB ? o.patrolB : o.patrolA;
        targetX = patrolTarget.x;
        targetZ = patrolTarget.z;
        moveSpeed = 2.6;
        if (Math.hypot(targetX - o.position.x, targetZ - o.position.z) < 1.5) {
          o.toB = !o.toB;
        }
      }

      const mdx = targetX - o.position.x;
      const mdz = targetZ - o.position.z;
      const mdist = Math.hypot(mdx, mdz);
      if (mdist > 0.25) {
        const nx = o.position.x + (mdx / mdist) * moveSpeed * dt;
        const nz = o.position.z + (mdz / mdist) * moveSpeed * dt;
        const res = this.world.resolveCircleCollision(nx, nz, 0.55);
        o.position.x = res.x;
        o.position.z = res.z;
        o.yaw = Math.atan2(mdx, mdz);

        o.walkTime += dt * (moveSpeed > 4 ? 11 : 6);
        const swing = Math.sin(o.walkTime) * 0.5;
        o.parts.leftLeg.rotation.x = swing;
        o.parts.rightLeg.rotation.x = -swing;
        o.parts.leftArm.rotation.x = -swing * 0.7;
        o.parts.rightArm.rotation.x = swing * 0.7;
      }

      if (this.inChase && !isDriving && dist < 1.9 && o.attackCooldown <= 0) {
        o.attackCooldown = 1.1;
        const dmg = 16 * (1 - this.state.getDamageReduction());
        this.state.playerHp = Math.max(0, this.state.playerHp - dmg);
        this.sound.playCrash();
        if (this.state.playerHp <= 0) {
          this.forceArrest();
          return;
        }
      }

      o.parts.group.position.copy(o.position);
      o.parts.group.rotation.y = o.yaw;
    }

    // 2. Update Police Cruisers
    this.flashTimer += dt;
    if (this.flashTimer >= 0.16) {
      this.flashTimer = 0;
      this.flashState = !this.flashState;
    }

    for (const c of this.cruisers) {
      if (!c.active) continue;
      c.ramCooldown = Math.max(0, c.ramCooldown - dt);

      const dx = playerPos.x - c.position.x;
      const dz = playerPos.z - c.position.z;
      const dist = Math.hypot(dx, dz);

      const sightRange = this.inChase ? 48 : 28;
      if (wanted && dist < sightRange) {
        anySpotted = true;
        if (!this.inChase) {
          this.inChase = true;
          this.escapeTimer = 0;
          this.sound.setSirenActive(true);
          this.onNotify('Patrouille de police à vos trousses !', 'error');
        }
      }

      let targetPos = this.waypoints[c.waypointIdx];
      let targetSpeed = 12;

      if (this.inChase && !inSafeZone) {
        targetPos = playerPos;
        targetSpeed = 20 + noto * 1.8;
      } else if (Math.hypot(targetPos.x - c.position.x, targetPos.z - c.position.z) < 6) {
        c.waypointIdx = (c.waypointIdx + 1) % this.waypoints.length;
        targetPos = this.waypoints[c.waypointIdx];
      }

      const tdx = targetPos.x - c.position.x;
      const tdz = targetPos.z - c.position.z;
      const desiredYaw = Math.atan2(tdx, tdz);
      let diff = desiredYaw - c.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.yaw += Math.sign(diff) * Math.min(Math.abs(diff), dt * (this.inChase ? 2.8 : 2.0));

      c.speed += (targetSpeed - c.speed) * Math.min(1, dt * 2.5);
      const nx = c.position.x + Math.sin(c.yaw) * c.speed * dt;
      const nz = c.position.z + Math.cos(c.yaw) * c.speed * dt;
      const res = this.world.resolveCircleCollision(nx, nz, 1.8);
      if (res.collided) {
        c.speed *= 0.35;
        c.yaw += dt * 1.5;
      }
      c.position.x = res.x;
      c.position.z = res.z;

      for (const w of c.parts.wheels) {
        w.rotation.x += c.speed * dt * 1.8;
      }

      // Flashing lightbar during chase
      if (c.parts.lightBarRed && c.parts.lightBarBlue) {
        const rm = c.parts.lightBarRed.material as THREE.MeshStandardMaterial;
        const bm = c.parts.lightBarBlue.material as THREE.MeshStandardMaterial;
        if (this.inChase) {
          rm.emissiveIntensity = this.flashState ? 2.6 : 0.15;
          bm.emissiveIntensity = this.flashState ? 0.15 : 2.6;
        } else {
          rm.emissiveIntensity = 0.35;
          bm.emissiveIntensity = 0.35;
        }
      }

      // Collision / Ram with player
      if (this.inChase && dist < 3.4 && c.ramCooldown <= 0) {
        c.ramCooldown = 1.25;
        this.sound.playCrash();
        if (isDriving && onDamageVehicle) {
          onDamageVehicle(18);
        } else {
          const dmg = 20 * (1 - this.state.getDamageReduction());
          this.state.playerHp = Math.max(0, this.state.playerHp - dmg);
          if (this.state.playerHp <= 0) {
            this.forceArrest();
            return;
          }
        }
      }

      c.parts.group.position.copy(c.position);
      c.parts.group.rotation.y = c.yaw;
    }

    // 3. Escape / Cooldown timer (15 seconds out of LOS)
    this.playerSpotted = anySpotted;
    if (this.inChase) {
      if (anySpotted) {
        this.escapeTimer = 0;
      } else {
        this.escapeTimer += dt;
        if (this.escapeTimer >= this.escapeDuration || (inSafeZone && this.escapeTimer >= 4)) {
          this.clearChase();
          this.onNotify('Vous avez semé la police !', 'success');
        }
      }
    }

    // 4. Unmask cooldown (5s out of LOS)
    if (this.state.maskCooldown > 0) {
      if (anySpotted) {
        this.state.maskCooldown = 5;
      } else {
        this.state.maskCooldown -= dt;
        if (this.state.maskCooldown <= 0) {
          this.state.maskCooldown = 0;
          this.state.isCriminal = false;
          this.onNotify('Masque retiré — vous êtes de nouveau en mode Civil.', 'info');
        }
      }
    }
  }
}
