import * as THREE from 'three';
import {
  createAlarmBoxMesh,
  createDisplayCaseMesh,
  createDumpsterMesh,
  createFenceNpcMesh,
  createGasStation,
  createHideoutWarehouse,
  createJewelryStore,
  createLaptopMesh,
  createLockerMesh,
  createMotelCactus,
  createPalmTree,
  createRegisterMesh,
  createSafeMesh,
  createShelfMesh,
  createStashMesh,
  createStationMesh,
  createStreetLamp,
  createSupermarket,
  createVehicleMesh,
} from '../assets/MeshFactory';
import { LootTableId } from '../data/lootTables';

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldContainerAnchor {
  id: string;
  label: string;
  tableId: LootTableId;
  position: THREE.Vector3;
  cols: number;
  rows: number;
  requiresCriminal: boolean;
  requiredTool?: 'lockpick_kit' | 'mini_drill';
  actionDuration?: number;
  alarmZone?: 'jewelry';
  restockSeconds: number;
}

export interface WorldPropAnchor {
  id: string;
  label: string;
  kind: 'laptop' | 'stash' | 'fence' | 'alarm_jewelry' | 'station_laundering' | 'station_workbench' | 'station_collection';
  position: THREE.Vector3;
}

export interface MinimapLandmark {
  x: number;
  z: number;
  label: string;
  color: string;
  kind: 'motel' | 'hideout' | 'supermarket' | 'gas' | 'jewelry' | 'fence' | 'dumpster';
}

export class WorldBuilder {
  public readonly colliders: AABB[] = [];
  public readonly containerAnchors: WorldContainerAnchor[] = [];
  public readonly propAnchors: WorldPropAnchor[] = [];
  public readonly landmarks: MinimapLandmark[] = [];
  public readonly roadX = [-80, 0, 80];
  public readonly roadZ = [-52, 0, 48];
  public readonly worldBounds = { minX: -112, maxX: 112, minZ: -95, maxZ: 88 };

  public readonly motelSpawn = new THREE.Vector3(-42, 0, 35);
  public readonly hideoutSpawn = new THREE.Vector3(-42, 0, -61);
  public readonly motelParkingPos = new THREE.Vector3(-24, 0, 32);
  public readonly hideoutParkingPos = new THREE.Vector3(-42, 0, -60);
  public readonly fencePosition = new THREE.Vector3(48, 0, 29.8);

  public readonly alarmBoxMesh: THREE.Group;
  public readonly stationMeshes: Record<'laundering' | 'workbench' | 'collection', THREE.Group>;
  private waterMesh: THREE.Mesh;
  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    // Ground & Terrain
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 240),
      new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    // Sandy beach along southern coast
    const beach = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 34),
      new THREE.MeshStandardMaterial({ color: 0xf1d19c, roughness: 0.92 })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(0, 0.0, 74);
    beach.receiveShadow = true;
    scene.add(beach);

    // Ocean water
    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 120),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.22,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(0, -0.35, 146);
    scene.add(this.waterMesh);

    this.buildRoads(scene);
    this.buildParkingPads(scene);

    // 1. Motel Cactus (Safe Zone)
    const motel = createMotelCactus();
    motel.position.set(-42, 0, 24);
    scene.add(motel);
    this.addOpenFrontBuildingColliders(-42, 24, 18, 13);
    this.landmarks.push({ x: -42, z: 24, label: 'M', color: '#fb7185', kind: 'motel' });

    const motelLaptop = createLaptopMesh();
    motelLaptop.position.set(-47.5, 0, 20.5);
    scene.add(motelLaptop);
    this.propAnchors.push({
      id: 'motel_laptop',
      label: 'PC du Marché Noir',
      kind: 'laptop',
      position: new THREE.Vector3(-47.5, 0, 21.8),
    });

    const motelStash = createStashMesh();
    motelStash.position.set(-36.5, 0, 20.5);
    scene.add(motelStash);
    this.propAnchors.push({
      id: 'motel_stash',
      label: 'Coffre du Motel',
      kind: 'stash',
      position: new THREE.Vector3(-36.5, 0, 21.8),
    });

    // 2. Fence Van & NPC
    const fenceVan = createVehicleMesh('fence_van');
    fenceVan.group.position.set(48, 0, 25.5);
    fenceVan.group.rotation.y = Math.PI / 2;
    scene.add(fenceVan.group);
    this.addSolidCollider(48, 25.5, 5.2, 2.3);

    const fenceNpc = createFenceNpcMesh();
    fenceNpc.position.copy(this.fencePosition);
    scene.add(fenceNpc);
    this.propAnchors.push({
      id: 'fence_npc',
      label: 'Receleur (Revendre butin)',
      kind: 'fence',
      position: this.fencePosition.clone(),
    });
    this.landmarks.push({ x: 48, z: 26, label: '$', color: '#22c55e', kind: 'fence' });

    // 3. Supérette (Easy)
    const superM = createSupermarket();
    superM.position.set(-38, 0, -26);
    scene.add(superM);
    this.addOpenFrontBuildingColliders(-38, -26, 18, 13);
    this.landmarks.push({ x: -38, z: -26, label: 'S', color: '#38bdf8', kind: 'supermarket' });

    const supRegs = [
      { id: 'sup_reg_1', x: -43, z: -22.5, label: 'Caisse Supérette 1' },
      { id: 'sup_reg_2', x: -33, z: -22.5, label: 'Caisse Supérette 2' },
    ];
    for (const r of supRegs) {
      const m = createRegisterMesh();
      m.position.set(r.x, 0, r.z);
      scene.add(m);
      this.containerAnchors.push({
        id: r.id,
        label: r.label,
        tableId: 'supermarket_register',
        position: new THREE.Vector3(r.x, 0, r.z + 1.0),
        cols: 4,
        rows: 3,
        requiresCriminal: true,
        restockSeconds: 75,
      });
    }

    const supShelves = [
      { id: 'sup_sh_1', x: -43, z: -29.5, label: 'Étagère Supérette 1' },
      { id: 'sup_sh_2', x: -38, z: -29.5, label: 'Étagère Supérette 2' },
      { id: 'sup_sh_3', x: -33, z: -29.5, label: 'Étagère Supérette 3' },
    ];
    for (const s of supShelves) {
      const m = createShelfMesh();
      m.position.set(s.x, 0, s.z);
      scene.add(m);
      this.containerAnchors.push({
        id: s.id,
        label: s.label,
        tableId: 'supermarket_shelf',
        position: new THREE.Vector3(s.x, 0, s.z + 1.1),
        cols: 4,
        rows: 4,
        requiresCriminal: true,
        restockSeconds: 90,
      });
    }

    // 4. Station-Service (Medium)
    const gas = createGasStation();
    gas.position.set(38, 0, -26);
    scene.add(gas);
    this.addOpenFrontBuildingColliders(38, -26, 16, 12);
    this.landmarks.push({ x: 38, z: -26, label: 'G', color: '#f59e0b', kind: 'gas' });

    const gasReg = createRegisterMesh();
    gasReg.position.set(33, 0, -22.8);
    scene.add(gasReg);
    this.containerAnchors.push({
      id: 'gas_reg_1',
      label: 'Caisse Station-Service',
      tableId: 'gas_register',
      position: new THREE.Vector3(33, 0, -21.8),
      cols: 4,
      rows: 3,
      requiresCriminal: true,
      restockSeconds: 85,
    });

    const gasLocker = createLockerMesh();
    gasLocker.position.set(43, 0, -29.2);
    scene.add(gasLocker);
    this.containerAnchors.push({
      id: 'gas_locker_1',
      label: 'Casier verrouillé',
      tableId: 'gas_locker',
      position: new THREE.Vector3(43, 0, -27.9),
      cols: 5,
      rows: 4,
      requiresCriminal: true,
      requiredTool: 'lockpick_kit',
      actionDuration: 3.0,
      restockSeconds: 120,
    });

    for (const [idx, sx] of [33.5, 38.5].entries()) {
      const sh = createShelfMesh();
      sh.position.set(sx, 0, -29.2);
      scene.add(sh);
      this.containerAnchors.push({
        id: `gas_sh_${idx + 1}`,
        label: `Étagère Station ${idx + 1}`,
        tableId: 'gas_shelf',
        position: new THREE.Vector3(sx, 0, -28.0),
        cols: 4,
        rows: 4,
        requiresCriminal: true,
        restockSeconds: 95,
      });
    }

    // 5. Bijouterie (Hard)
    const jewelry = createJewelryStore();
    jewelry.position.set(42, 0, -76);
    scene.add(jewelry);
    this.addOpenFrontBuildingColliders(42, -76, 18, 13);
    this.landmarks.push({ x: 42, z: -76, label: 'B', color: '#c084fc', kind: 'jewelry' });

    this.alarmBoxMesh = createAlarmBoxMesh();
    this.alarmBoxMesh.position.set(35.2, 0, -69.1);
    scene.add(this.alarmBoxMesh);
    this.propAnchors.push({
      id: 'alarm_jewelry',
      label: "Désactiver l'alarme",
      kind: 'alarm_jewelry',
      position: new THREE.Vector3(35.2, 0, -68.0),
    });

    const jewelCases = [
      { id: 'jewel_case_1', x: 37, z: -73.5, label: 'Vitrine Bijouterie 1' },
      { id: 'jewel_case_2', x: 47, z: -73.5, label: 'Vitrine Bijouterie 2' },
      { id: 'jewel_case_3', x: 37, z: -77.5, label: 'Vitrine Bijouterie 3' },
      { id: 'jewel_case_4', x: 47, z: -77.5, label: 'Vitrine Bijouterie 4' },
    ];
    for (const jc of jewelCases) {
      const m = createDisplayCaseMesh();
      m.position.set(jc.x, 0, jc.z);
      scene.add(m);
      this.containerAnchors.push({
        id: jc.id,
        label: jc.label,
        tableId: 'jewelry_case',
        position: new THREE.Vector3(jc.x, 0, jc.z + 1.1),
        cols: 4,
        rows: 4,
        requiresCriminal: true,
        alarmZone: 'jewelry',
        restockSeconds: 120,
      });
    }

    const safe = createSafeMesh();
    safe.position.set(42, 0, -80.2);
    scene.add(safe);
    this.containerAnchors.push({
      id: 'jewelry_safe_1',
      label: 'Coffre-fort Bijouterie',
      tableId: 'jewelry_safe',
      position: new THREE.Vector3(42, 0, -78.8),
      cols: 5,
      rows: 5,
      requiresCriminal: true,
      requiredTool: 'mini_drill',
      actionDuration: 10.0,
      alarmZone: 'jewelry',
      restockSeconds: 180,
    });

    // 6. Entrepôt Planque (Safe zone when owned)
    const hideout = createHideoutWarehouse();
    hideout.position.set(-42, 0, -76);
    scene.add(hideout);
    this.addOpenFrontBuildingColliders(-42, -76, 22, 15);
    this.landmarks.push({ x: -42, z: -76, label: 'P', color: '#22c55e', kind: 'hideout' });

    const hideoutLaptop = createLaptopMesh();
    hideoutLaptop.position.set(-49.5, 0, -72);
    scene.add(hideoutLaptop);
    this.propAnchors.push({
      id: 'hideout_laptop',
      label: 'PC du Marché Noir (Planque)',
      kind: 'laptop',
      position: new THREE.Vector3(-49.5, 0, -70.6),
    });

    const hideoutStash = createStashMesh();
    hideoutStash.position.set(-34.5, 0, -72);
    scene.add(hideoutStash);
    this.propAnchors.push({
      id: 'hideout_stash',
      label: 'Grand Coffre (Planque)',
      kind: 'stash',
      position: new THREE.Vector3(-34.5, 0, -70.6),
    });

    this.stationMeshes = {
      laundering: createStationMesh('laundering'),
      workbench: createStationMesh('workbench'),
      collection: createStationMesh('collection'),
    };
    this.stationMeshes.laundering.position.set(-48.5, 0, -79.5);
    this.stationMeshes.workbench.position.set(-42, 0, -79.5);
    this.stationMeshes.collection.position.set(-35.5, 0, -79.5);
    scene.add(
      this.stationMeshes.laundering,
      this.stationMeshes.workbench,
      this.stationMeshes.collection
    );

    this.propAnchors.push(
      {
        id: 'station_laundering',
        label: 'Bureau de Blanchiment',
        kind: 'station_laundering',
        position: new THREE.Vector3(-48.5, 0, -78.1),
      },
      {
        id: 'station_workbench',
        label: 'Établi de Contrebande',
        kind: 'station_workbench',
        position: new THREE.Vector3(-42, 0, -78.1),
      },
      {
        id: 'station_collection',
        label: 'Table de Collection',
        kind: 'station_collection',
        position: new THREE.Vector3(-35.5, 0, -78.1),
      }
    );

    // 7. Dumpsters (always searchable)
    const dumpsters = [
      { id: 'dump_1', x: -55, z: 24, label: 'Benne du Motel' },
      { id: 'dump_2', x: -51, z: -26, label: 'Benne de la Supérette' },
      { id: 'dump_3', x: 50, z: -26, label: 'Benne de la Station' },
      { id: 'dump_4', x: 54, z: -76, label: 'Benne de la Bijouterie' },
    ];
    for (const d of dumpsters) {
      const m = createDumpsterMesh();
      m.position.set(d.x, 0, d.z);
      scene.add(m);
      this.addSolidCollider(d.x, d.z, 2.3, 1.45);
      this.containerAnchors.push({
        id: d.id,
        label: d.label,
        tableId: 'dumpster',
        position: new THREE.Vector3(d.x, 0, d.z + 1.45),
        cols: 4,
        rows: 3,
        requiresCriminal: false,
        restockSeconds: 60,
      });
      this.landmarks.push({ x: d.x, z: d.z, label: '', color: '#84cc16', kind: 'dumpster' });
    }

    this.buildDecor(scene);
  }

  private buildRoads(scene: THREE.Scene): void {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.65 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });

    // Horizontal roads
    for (const z of this.roadZ) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(200, 0.08, 17.5), sidewalkMat);
      sw.position.set(0, 0.02, z);
      sw.receiveShadow = true;
      scene.add(sw);

      const road = new THREE.Mesh(new THREE.BoxGeometry(196, 0.09, 14), roadMat);
      road.position.set(0, 0.03, z);
      road.receiveShadow = true;
      scene.add(road);

      for (let x = -90; x <= 90; x += 12) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(5, 0.02, 0.35), dashMat);
        dash.position.set(x, 0.085, z);
        scene.add(dash);
      }
    }

    // Vertical roads
    for (const x of this.roadX) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.08, 128), sidewalkMat);
      sw.position.set(x, 0.02, -2);
      sw.receiveShadow = true;
      scene.add(sw);

      const road = new THREE.Mesh(new THREE.BoxGeometry(14, 0.09, 124), roadMat);
      road.position.set(x, 0.035, -2);
      road.receiveShadow = true;
      scene.add(road);

      for (let z = -56; z <= 52; z += 12) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 5), dashMat);
        dash.position.set(x, 0.09, z);
        scene.add(dash);
      }
    }
  }

  private buildParkingPads(scene: THREE.Scene): void {
    const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const motelPad = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 12), padMat);
    motelPad.position.set(this.motelParkingPos.x, 0.03, this.motelParkingPos.z);
    motelPad.receiveShadow = true;
    scene.add(motelPad);

    const repairMat = new THREE.MeshStandardMaterial({
      color: 0x14532d,
      roughness: 0.75,
      emissive: 0x16a34a,
      emissiveIntensity: 0.2,
    });
    const hideoutPad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.07, 10), repairMat);
    hideoutPad.position.set(this.hideoutParkingPos.x, 0.035, this.hideoutParkingPos.z);
    hideoutPad.receiveShadow = true;
    scene.add(hideoutPad);
  }

  private buildDecor(scene: THREE.Scene): void {
    const palmCoords: Array<[number, number]> = [
      [-64, 62], [-34, 63], [-6, 62], [22, 64], [52, 62], [74, 63],
      [-94, 42], [-94, 14], [-94, -18], [-94, -44],
      [94, 42], [94, 14], [94, -18], [94, -44],
      [-14, 24], [14, 24], [-14, -26], [14, -26], [14, -74], [-14, -74],
    ];
    for (const [px, pz] of palmCoords) {
      const p = createPalmTree();
      p.position.set(px, 0, pz);
      scene.add(p);
    }

    const lampCoords: Array<[number, number]> = [
      [-62, 39], [-20, 39], [20, 39], [62, 39],
      [-62, -9], [-20, -9], [20, -9], [62, -9],
      [-62, -61], [-20, -61], [20, -61], [62, -61],
    ];
    for (const [lx, lz] of lampCoords) {
      const l = createStreetLamp();
      l.position.set(lx, 0, lz);
      if (lz < 0) l.rotation.y = Math.PI;
      scene.add(l);
    }
  }

  private addSolidCollider(cx: number, cz: number, w: number, d: number): void {
    this.colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  }

  private addOpenFrontBuildingColliders(cx: number, cz: number, w: number, d: number): void {
    const t = 0.65;
    // Back wall
    this.colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz - d / 2 + t });
    // Left wall
    this.colliders.push({ minX: cx - w / 2, maxX: cx - w / 2 + t, minZ: cz - d / 2, maxZ: cz + d / 2 });
    // Right wall
    this.colliders.push({ minX: cx + w / 2 - t, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
    // Partial front walls leaving wide doorway
    const sideW = w * 0.26;
    this.colliders.push({ minX: cx - w / 2, maxX: cx - w / 2 + sideW, minZ: cz + d / 2 - t, maxZ: cz + d / 2 });
    this.colliders.push({ minX: cx + w / 2 - sideW, maxX: cx + w / 2, minZ: cz + d / 2 - t, maxZ: cz + d / 2 });
  }

  public resolveCircleCollision(x: number, z: number, radius: number): { x: number; z: number; collided: boolean } {
    let nx = Math.max(this.worldBounds.minX + radius, Math.min(this.worldBounds.maxX - radius, x));
    let nz = Math.max(this.worldBounds.minZ + radius, Math.min(this.worldBounds.maxZ - radius, z));
    let collided = nx !== x || nz !== z;

    for (const c of this.colliders) {
      const closestX = Math.max(c.minX, Math.min(nx, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(nz, c.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          nx += (dx / dist) * overlap;
          nz += (dz / dist) * overlap;
        } else {
          // Push out along shallowest axis
          const dl = Math.abs(nx - c.minX);
          const dr = Math.abs(c.maxX - nx);
          const dt = Math.abs(nz - c.minZ);
          const db = Math.abs(c.maxZ - nz);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) nx = c.minX - radius;
          else if (m === dr) nx = c.maxX + radius;
          else if (m === dt) nz = c.minZ - radius;
          else nz = c.maxZ + radius;
        }
      }
    }

    return { x: nx, z: nz, collided };
  }

  public isInSafeZone(x: number, z: number, hideoutOwned: boolean): boolean {
    // Motel Cactus interior & front terrace
    if (x >= -52 && x <= -32 && z >= 17 && z <= 36) return true;
    // Hideout Warehouse interior & parking pad
    if (hideoutOwned && x >= -54 && x <= -30 && z >= -85 && z <= -56) return true;
    return false;
  }

  public isInHideoutRepairZone(x: number, z: number, hideoutOwned: boolean): boolean {
    if (!hideoutOwned) return false;
    return Math.abs(x - this.hideoutParkingPos.x) < 7 && Math.abs(z - this.hideoutParkingPos.z) < 6;
  }

  public setAlarmBoxVisual(disabled: boolean): void {
    const led = this.alarmBoxMesh.getObjectByName('alarm_led') as THREE.Mesh | undefined;
    if (led) {
      const mat = led.material as THREE.MeshStandardMaterial;
      mat.color.setHex(disabled ? 0x22c55e : 0xef4444);
      mat.emissive.setHex(disabled ? 0x16a34a : 0xef4444);
    }
  }

  public syncStationVisuals(launderingOwned: boolean, workbenchOwned: boolean, collectionOwned: boolean): void {
    this.stationMeshes.laundering.visible = launderingOwned;
    this.stationMeshes.workbench.visible = workbenchOwned;
    this.stationMeshes.collection.visible = collectionOwned;
  }

  public getRoadWaypoints(): THREE.Vector3[] {
    return [
      new THREE.Vector3(-80, 0, 48),
      new THREE.Vector3(80, 0, 48),
      new THREE.Vector3(80, 0, 0),
      new THREE.Vector3(80, 0, -52),
      new THREE.Vector3(-80, 0, -52),
      new THREE.Vector3(-80, 0, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 48),
      new THREE.Vector3(0, 0, -52),
    ];
  }

  public update(dt: number): void {
    this.elapsed += dt;
    this.waterMesh.position.y = -0.35 + Math.sin(this.elapsed * 1.4) * 0.08;
  }
}
