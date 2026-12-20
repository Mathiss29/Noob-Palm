import './style.css';
import * as THREE from 'three';
import { createMotelCactus, createPalmTree, createPlayerMesh, createVehicleMesh } from './assets/MeshFactory';

const container = document.getElementById('canvas-container');
if (container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x5bb5e8);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(16, 9, 22);
  camera.lookAt(0, 2, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xfff7ed, 0x334155, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.4);
  sun.position.set(20, 35, 18);
  sun.castShadow = true;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x3f6212 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const motel = createMotelCactus();
  motel.position.set(0, 0, -8);
  scene.add(motel);

  const car = createVehicleMesh('coupe');
  car.group.position.set(0, 0, 6);
  scene.add(car.group);

  const player = createPlayerMesh();
  player.group.position.set(4, 0, 5);
  scene.add(player.group);

  const palm = createPalmTree();
  palm.position.set(-10, 0, 4);
  scene.add(palm);

  const animate = (): void => {
    requestAnimationFrame(animate);
    car.group.rotation.y += 0.005;
    renderer.render(scene, camera);
  };
  animate();
}
