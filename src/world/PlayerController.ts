import * as THREE from 'three';
import { CharacterMeshParts, createPlayerMesh } from '../assets/MeshFactory';
import { GameState } from '../core/GameState';
import { InputManager } from '../core/InputManager';
import { WorldBuilder } from './WorldBuilder';

export class PlayerController {
  public readonly parts: CharacterMeshParts;
  public readonly position = new THREE.Vector3();
  public yaw = 0; // Player facing angle
  public camYaw = Math.PI; // Camera orbit angle (starts looking toward Motel/north)
  public camPitch = 0.28;
  public visible = true;

  private velY = 0;
  private grounded = true;
  private walkTime = 0;
  private readonly radius = 0.55;

  private state: GameState;
  private world: WorldBuilder;
  private input: InputManager;

  constructor(scene: THREE.Scene, state: GameState, world: WorldBuilder, input: InputManager) {
    this.state = state;
    this.world = world;
    this.input = input;

    this.parts = createPlayerMesh();
    this.position.copy(world.motelSpawn);
    this.parts.group.position.copy(this.position);
    scene.add(this.parts.group);
  }

  public respawnAtSafeZone(): void {
    const target = this.state.hideoutOwned ? this.world.hideoutSpawn : this.world.motelSpawn;
    this.position.copy(target);
    this.velY = 0;
    this.grounded = true;
    this.visible = true;
    this.parts.group.visible = true;
    this.parts.group.position.copy(this.position);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.parts.group.visible = visible;
  }

  public updateMaskVisual(): void {
    this.parts.maskMesh.visible = this.state.isCriminal;
  }

  public update(dt: number, camera: THREE.PerspectiveCamera, isDriving: boolean): void {
    this.updateMaskVisual();

    if (isDriving) {
      this.setVisible(false);
      return;
    }
    this.setVisible(true);

    // Camera orbit via mouse delta
    const mouse = this.input.consumeMouseDelta();
    this.camYaw -= mouse.dx * 0.0032;
    this.camPitch = Math.max(0.08, Math.min(0.95, this.camPitch + mouse.dy * 0.0026));

    // Movement relative to camera forward
    const axes = this.input.getMoveAxes();
    const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, axes.forward)
      .addScaledVector(right, axes.right);

    const moving = moveDir.lengthSq() > 0.001;
    const sprinting = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
    const speed = sprinting ? 11.2 : 6.8;

    if (moving) {
      moveDir.normalize();
      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 12);

      const nextX = this.position.x + moveDir.x * speed * dt;
      const nextZ = this.position.z + moveDir.z * speed * dt;
      const resolved = this.world.resolveCircleCollision(nextX, nextZ, this.radius);
      this.position.x = resolved.x;
      this.position.z = resolved.z;

      this.walkTime += dt * (sprinting ? 13 : 9);
      const swing = Math.sin(this.walkTime) * 0.55;
      this.parts.leftLeg.rotation.x = swing;
      this.parts.rightLeg.rotation.x = -swing;
      this.parts.leftArm.rotation.x = -swing * 0.8;
      this.parts.rightArm.rotation.x = swing * 0.8;
    } else {
      this.parts.leftLeg.rotation.x *= 0.82;
      this.parts.rightLeg.rotation.x *= 0.82;
      this.parts.leftArm.rotation.x *= 0.82;
      this.parts.rightArm.rotation.x *= 0.82;
    }

    // Jump & gravity
    if (this.input.isDown('Space') && this.grounded) {
      this.velY = 7.4;
      this.grounded = false;
    }
    this.velY -= 20 * dt;
    this.position.y += this.velY * dt;
    if (this.position.y <= 0) {
      this.position.y = 0;
      this.velY = 0;
      this.grounded = true;
    }

    this.parts.group.position.copy(this.position);
    this.parts.group.rotation.y = this.yaw;

    // 3rd person chase camera
    const dist = 7.2;
    const camX = this.position.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
    const camY = this.position.y + 2.1 + Math.sin(this.camPitch) * dist;
    const camZ = this.position.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;

    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 12));
    camera.lookAt(this.position.x, this.position.y + 1.6, this.position.z);
  }
}
