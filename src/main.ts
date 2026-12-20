import './style.css';
import * as THREE from 'three';
import { SoundManager } from './audio/SoundManager';
import { GameState } from './core/GameState';
import { InputManager } from './core/InputManager';
import { VEHICLE_DEFS } from './data/vehicles';
import { InventoryUI } from './inventory/InventoryUI';
import { HeistManager } from './world/HeistManager';
import { PlayerController } from './world/PlayerController';
import { PoliceManager } from './world/PoliceManager';
import { VehicleManager } from './world/VehicleManager';
import { WorldBuilder } from './world/WorldBuilder';

const container = document.getElementById('canvas-container');
const uiRoot = document.getElementById('ui-root');

if (container && uiRoot) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x64b5e8);
  scene.fog = new THREE.Fog(0x64b5e8, 120, 240);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 350);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;

  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff7ed, 1.35);
  sun.position.set(55, 85, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  scene.add(sun);

  const state = new GameState();
  const sound = new SoundManager();
  const input = new InputManager();
  input.attachCanvas(renderer.domElement);

  const notify = (msg: string, type: 'info' | 'success' | 'error' = 'info'): void => {
    console.info(`[NoobPalm:${type}] ${msg}`);
  };

  const world = new WorldBuilder(scene);
  const player = new PlayerController(scene, state, world, input);
  const inventoryUI = new InventoryUI(uiRoot, state, sound, notify);
  const vehicles = new VehicleManager(scene, state, world, input, sound, notify);
  const police = new PoliceManager(scene, state, world, sound, notify, () => {
    vehicles.activeVehicle = null;
    sound.updateEngineSound(false, 0);
    player.respawnAtSafeZone();
  });
  const heists = new HeistManager(state, world, sound, notify, (_zone, x, z) => {
    police.triggerAlert(x, z);
  });

  inventoryUI.setOnClose(() => input.setUiOpen(false));

  input.onKeyDown((code) => {
    sound.unlock();
    if (code === 'Tab' || code === 'KeyI') {
      if (inventoryUI.isOpen()) {
        inventoryUI.close();
      } else {
        input.setUiOpen(true);
        inventoryUI.open(null);
      }
    } else if (code === 'KeyM' && !input.isUiOpen()) {
      if (!state.isCriminal) {
        state.isCriminal = true;
        state.maskCooldown = 0;
        notify('Mode Criminel activé', 'error');
      } else {
        state.maskCooldown = 5;
        notify('Retrait du masque (5s hors de vue)...', 'info');
      }
    } else if (code === 'KeyG' && !input.isUiOpen()) {
      if (police.inChase) {
        police.surrender();
      }
    } else if (code === 'KeyF' && !input.isUiOpen()) {
      vehicles.tryToggleVehicle(player.position, heists, (exitPos) => {
        player.position.copy(exitPos);
      });
    } else if (code === 'KeyE' && !input.isUiOpen()) {
      const trunkCar = vehicles.getNearestTrunk(player.position);
      if (!vehicles.activeVehicle && trunkCar) {
        input.setUiOpen(true);
        inventoryUI.open(trunkCar.trunk, `Coffre — ${VEHICLE_DEFS[trunkCar.type].name}`, false);
        return;
      }
      for (const anchor of world.containerAnchors) {
        if (player.position.distanceTo(anchor.position) < 3.1) {
          heists.tryInteractContainer(anchor, (grid, title, isLoot) => {
            input.setUiOpen(true);
            inventoryUI.open(grid, title, isLoot);
          });
          return;
        }
      }
      for (const prop of world.propAnchors) {
        if (player.position.distanceTo(prop.position) < 3.1) {
          if (prop.kind === 'alarm_jewelry') {
            heists.disableJewelryAlarm();
          } else if (prop.kind === 'stash') {
            input.setUiOpen(true);
            inventoryUI.open(state.stash, prop.label, false);
          }
          return;
        }
      }
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let last = performance.now();
  const loop = (now: number): void => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const isDriving = vehicles.activeVehicle !== null;
    world.update(dt);
    player.update(dt, camera, isDriving);
    vehicles.update(dt, camera, () => {
      if (police.inChase) {
        police.forceArrest();
      } else {
        vehicles.activeVehicle = null;
      }
    });
    const activePos = vehicles.getDriverPosition() ?? player.position;
    if (isDriving) {
      player.position.copy(activePos);
    }
    heists.update(dt);
    police.update(dt, activePos, vehicles.isDrivingStolen(), isDriving, (dmg) => {
      vehicles.damageActiveVehicle(dmg, () => {
        police.forceArrest();
      });
    });
    sound.update(dt);

    renderer.render(scene, camera);
  };
  requestAnimationFrame(loop);
}
