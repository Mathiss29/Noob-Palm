import './style.css';
import * as THREE from 'three';
import { SoundManager } from './audio/SoundManager';
import { GameState } from './core/GameState';
import { InputManager } from './core/InputManager';
import { SaveManager } from './core/SaveManager';
import { VEHICLE_DEFS } from './data/vehicles';
import { InventoryUI } from './inventory/InventoryUI';
import { FenceUI } from './ui/FenceUI';
import { HUD } from './ui/HUD';
import { LaptopUI } from './ui/LaptopUI';
import { MenuUI } from './ui/MenuUI';
import { HeistManager } from './world/HeistManager';
import { PlayerController } from './world/PlayerController';
import { PoliceManager } from './world/PoliceManager';
import { VehicleManager } from './world/VehicleManager';
import { WorldBuilder } from './world/WorldBuilder';

function bootstrap(): void {
  const container = document.getElementById('canvas-container');
  const uiRoot = document.getElementById('ui-root');
  if (!container || !uiRoot) return;

  // Scene & Renderer
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x64b5e8);
  scene.fog = new THREE.Fog(0x64b5e8, 120, 250);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 360);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;

  // Sunlit coastal neo-noir lighting
  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 0.96);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff7ed, 1.38);
  sun.position.set(55, 88, 46);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -125;
  sun.shadow.camera.right = 125;
  sun.shadow.camera.top = 125;
  sun.shadow.camera.bottom = -125;
  sun.shadow.camera.far = 260;
  scene.add(sun);

  // Core systems
  const state = new GameState();
  const sound = new SoundManager();
  const input = new InputManager();
  input.attachCanvas(renderer.domElement);

  const hud = new HUD(uiRoot);
  hud.setVisible(false);
  const notify = (msg: string, type: 'info' | 'success' | 'error' = 'info'): void => {
    hud.notify(msg, type);
  };

  // World & Gameplay Managers
  const world = new WorldBuilder(scene);
  const player = new PlayerController(scene, state, world, input);
  const vehicles = new VehicleManager(scene, state, world, input, sound, notify);

  let gameStarted = false;
  let wasInSafeZone = true;

  const inventoryUI = new InventoryUI(uiRoot, state, sound, notify);
  const fenceUI = new FenceUI(uiRoot, state, sound, notify);

  const syncWorldToState = (): void => {
    world.syncStationVisuals(
      state.stations.launderingOwned,
      state.stations.workbenchOwned,
      state.stations.collectionOwned
    );
  };
  syncWorldToState();

  let menuUI: MenuUI;

  const laptopUI = new LaptopUI(
    uiRoot,
    state,
    sound,
    notify,
    (type) => {
      vehicles.spawnPurchasedVehicle(type);
      SaveManager.save(state);
    },
    () => {
      syncWorldToState();
      SaveManager.save(state);
    },
    () => {
      SaveManager.save(state);
      input.setUiOpen(true);
      menuUI.showVictory(state.cleanCash, state.ownedVehicles.length);
    }
  );

  const police = new PoliceManager(scene, state, world, sound, notify, (surrendered) => {
    vehicles.activeVehicle = null;
    heists.cancelAction();
    sound.updateEngineSound(false, 0);
    player.respawnAtSafeZone();
    SaveManager.save(state);
    closeAllPanels();
    input.setUiOpen(true);
    menuUI.showArrest(surrendered, state.hideoutOwned);
  });

  const heists = new HeistManager(state, world, sound, notify, (_zone, x, z) => {
    police.triggerAlert(x, z);
  });

  const hasAnyModalOpen = (): boolean =>
    inventoryUI.isOpen() || fenceUI.isOpen() || laptopUI.isOpen() || menuUI.isAnyOpen();

  const updateUiLockState = (): void => {
    input.setUiOpen(hasAnyModalOpen());
  };

  const closeAllPanels = (): void => {
    if (inventoryUI.isOpen()) inventoryUI.close();
    if (fenceUI.isOpen()) fenceUI.close();
    if (laptopUI.isOpen()) laptopUI.close();
  };

  inventoryUI.setOnClose(() => {
    updateUiLockState();
    SaveManager.save(state);
  });
  fenceUI.setOnClose(() => {
    updateUiLockState();
    SaveManager.save(state);
  });
  laptopUI.setOnClose(() => {
    updateUiLockState();
    SaveManager.save(state);
  });

  menuUI = new MenuUI(uiRoot, {
    onStartNew: () => {
      sound.unlock();
      sound.playUiClick();
      SaveManager.clear();
      state.reset();
      syncWorldToState();
      police.clearChase();
      heists.cancelAction();
      vehicles.rebuildVehicles();
      player.respawnAtSafeZone();
      gameStarted = true;
      hud.setVisible(true);
      updateUiLockState();
      notify('Bienvenue à Palm Bay ! Rendez-vous à la Supérette ou fouillez une benne.', 'info');
    },
    onContinue: () => {
      sound.unlock();
      sound.playUiClick();
      const loaded = SaveManager.load(state);
      syncWorldToState();
      police.clearChase();
      heists.cancelAction();
      vehicles.rebuildVehicles();
      player.respawnAtSafeZone();
      gameStarted = true;
      hud.setVisible(true);
      updateUiLockState();
      if (loaded) {
        notify('Sauvegarde chargée !', 'success');
      }
    },
    onResume: () => {
      sound.playUiClick();
      updateUiLockState();
    },
    onSave: () => {
      sound.playUiClick();
      if (SaveManager.save(state)) {
        notify('Partie sauvegardée.', 'success');
      } else {
        notify('Impossible de sauvegarder.', 'error');
      }
    },
    onReset: () => {
      sound.playUiClick();
      SaveManager.clear();
      state.reset();
      syncWorldToState();
      police.clearChase();
      heists.cancelAction();
      vehicles.rebuildVehicles();
      player.respawnAtSafeZone();
      updateUiLockState();
      notify('Partie réinitialisée.', 'info');
    },
    onDismissArrest: () => {
      sound.playUiClick();
      updateUiLockState();
    },
    onFreeRoam: () => {
      sound.playUiClick();
      updateUiLockState();
      notify('Mode libre activé — profitez de Palm Bay !', 'success');
    },
  });

  // Start with UI locked behind title screen
  input.setUiOpen(true);

  input.setEscapeHandler(() => {
    if (!gameStarted || menuUI.isTitleOpen()) return;
    if (inventoryUI.isOpen()) {
      inventoryUI.close();
      return;
    }
    if (fenceUI.isOpen()) {
      fenceUI.close();
      return;
    }
    if (laptopUI.isOpen()) {
      laptopUI.close();
      return;
    }
    if (menuUI.isPauseOpen()) {
      menuUI.hidePause();
      updateUiLockState();
    } else if (!menuUI.isAnyOpen()) {
      menuUI.showPause();
      updateUiLockState();
    }
  });

  const findPrompt = (): string | null => {
    if (!gameStarted || hasAnyModalOpen() || heists.activeAction) return null;

    if (vehicles.activeVehicle) {
      return '[F] Sortir du véhicule • [Espace] Drift';
    }

    const trunkCar = vehicles.getNearestTrunk(player.position);
    if (trunkCar) {
      return `[E] Coffre — ${VEHICLE_DEFS[trunkCar.type].name}`;
    }

    const nearCar = vehicles.getNearestVehicleForEntry(player.position);
    if (nearCar) {
      const def = VEHICLE_DEFS[nearCar.type];
      if (nearCar.owned || nearCar.stolen) {
        return `[F] Conduire — ${def.name}`;
      }
      return state.isCriminal
        ? `[F] Voler — ${def.name} (3s)`
        : `[M] Masque requis pour voler (${def.name})`;
    }

    for (const anchor of world.containerAnchors) {
      if (player.position.distanceTo(anchor.position) < 3.1) {
        if (anchor.requiresCriminal && !state.isCriminal) {
          return `[M] Masque requis — ${anchor.label}`;
        }
        return `[E] Fouiller — ${anchor.label}`;
      }
    }

    for (const prop of world.propAnchors) {
      if (player.position.distanceTo(prop.position) < 3.2) {
        if (prop.kind === 'alarm_jewelry') {
          return heists.jewelryAlarmDisabled
            ? 'Alarme désactivée'
            : "[E] Désactiver l'alarme Bijouterie";
        }
        if (
          (prop.kind === 'station_laundering' && !state.stations.launderingOwned) ||
          (prop.kind === 'station_workbench' && !state.stations.workbenchOwned) ||
          (prop.kind === 'station_collection' && !state.stations.collectionOwned)
        ) {
          return `[E] Débloquer : ${prop.label} (PC)`;
        }
        return `[E] ${prop.label}`;
      }
    }

    return null;
  };

  input.onKeyDown((code) => {
    sound.unlock();
    if (!gameStarted || menuUI.isAnyOpen()) return;

    if (code === 'Tab' || code === 'KeyI') {
      if (fenceUI.isOpen() || laptopUI.isOpen()) return;
      if (inventoryUI.isOpen()) {
        inventoryUI.close();
      } else {
        heists.cancelAction();
        inventoryUI.open(null);
        updateUiLockState();
      }
      return;
    }

    if (hasAnyModalOpen()) return;

    if (code === 'KeyM') {
      sound.playUiClick();
      if (!state.isCriminal) {
        state.isCriminal = true;
        state.maskCooldown = 0;
        notify('Mode Criminel activé — attention à la police !', 'error');
      } else if (state.maskCooldown <= 0) {
        state.maskCooldown = 5;
        notify('Retrait du masque... restez hors de vue 5 secondes.', 'info');
      }
      return;
    }

    if (code === 'KeyG') {
      if (police.inChase) {
        police.surrender();
      } else {
        notify('Aucune poursuite en cours.', 'info');
      }
      return;
    }

    if (code === 'KeyF') {
      heists.cancelAction();
      vehicles.tryToggleVehicle(player.position, heists, (exitPos) => {
        player.position.copy(exitPos);
      });
      return;
    }

    if (code === 'KeyE') {
      if (vehicles.activeVehicle) return;

      const trunkCar = vehicles.getNearestTrunk(player.position);
      if (trunkCar) {
        inventoryUI.open(trunkCar.trunk, `Coffre — ${VEHICLE_DEFS[trunkCar.type].name}`, false);
        updateUiLockState();
        return;
      }

      for (const anchor of world.containerAnchors) {
        if (player.position.distanceTo(anchor.position) < 3.1) {
          heists.tryInteractContainer(anchor, (grid, title, isLoot) => {
            inventoryUI.open(grid, title, isLoot);
            updateUiLockState();
          });
          return;
        }
      }

      for (const prop of world.propAnchors) {
        if (player.position.distanceTo(prop.position) < 3.2) {
          if (prop.kind === 'alarm_jewelry') {
            heists.disableJewelryAlarm();
          } else if (prop.kind === 'stash') {
            inventoryUI.open(state.stash, prop.label, false);
            updateUiLockState();
          } else if (prop.kind === 'laptop') {
            laptopUI.open('gear');
            updateUiLockState();
          } else if (
            prop.kind === 'station_laundering' ||
            prop.kind === 'station_workbench' ||
            prop.kind === 'station_collection'
          ) {
            laptopUI.open('empire');
            updateUiLockState();
          } else if (prop.kind === 'fence') {
            const nearVeh = vehicles.getNearbyVehicleForFence(world.fencePosition, 15);
            fenceUI.open(
              nearVeh
                ? { grid: nearVeh.trunk, label: `Coffre (${VEHICLE_DEFS[nearVeh.type].name})` }
                : null
            );
            updateUiLockState();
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

  // Main animation loop
  let lastTime = performance.now();
  let titleOrbitAngle = 0;

  const animate = (now: number): void => {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    world.update(dt);

    if (!gameStarted || menuUI.isTitleOpen()) {
      titleOrbitAngle += dt * 0.14;
      camera.position.set(
        Math.sin(titleOrbitAngle) * 78,
        36,
        Math.cos(titleOrbitAngle) * 78
      );
      camera.lookAt(0, 2, -16);
      renderer.render(scene, camera);
      return;
    }

    const paused = menuUI.isPauseOpen();
    if (!paused) {
      const isDriving = vehicles.activeVehicle !== null;
      const activePos = vehicles.getDriverPosition() ?? player.position;
      const inSafeZone = world.isInSafeZone(activePos.x, activePos.z, state.hideoutOwned);

      // Autosave whenever player returns into a safe zone
      if (inSafeZone && !wasInSafeZone) {
        SaveManager.save(state);
        notify('Zone sûre — progression sauvegardée.', 'success');
      }
      wasInSafeZone = inSafeZone;

      state.updatePassiveTimers(dt, inSafeZone);

      if (!hasAnyModalOpen()) {
        player.update(dt, camera, isDriving);
        vehicles.update(dt, camera, () => {
          if (police.inChase) {
            police.forceArrest();
          } else {
            vehicles.activeVehicle = null;
          }
        });
        if (isDriving && vehicles.activeVehicle) {
          player.position.copy(vehicles.activeVehicle.position);
          player.yaw = vehicles.activeVehicle.yaw;
        }
        heists.update(dt);
        police.update(dt, activePos, vehicles.isDrivingStolen(), isDriving, (dmg) => {
          vehicles.damageActiveVehicle(dmg, () => {
            police.forceArrest();
          });
        });
      } else {
        sound.updateEngineSound(false, 0);
      }

      sound.update(dt);

      const displayYaw =
        isDriving && vehicles.activeVehicle ? vehicles.activeVehicle.yaw : player.yaw;

      hud.update(
        dt,
        state,
        police.getHudState(),
        vehicles.getHudInfo(),
        heists.activeAction,
        findPrompt(),
        world,
        player.position.x,
        player.position.z,
        displayYaw,
        police.cruisers
      );
    }

    renderer.render(scene, camera);
  };

  requestAnimationFrame(animate);
}

bootstrap();
