import * as THREE from 'three';

export interface CharacterMeshParts {
  group: THREE.Group;
  maskMesh: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

export interface VehicleMeshParts {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  lightBarRed?: THREE.Mesh;
  lightBarBlue?: THREE.Mesh;
  smokeGroup: THREE.Group;
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeTextSign(
  text: string,
  bgColor: string,
  textColor: string,
  borderColor: string,
  width: number,
  height: number
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    ctx.fillStyle = textColor;
    ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(textColor),
    emissiveMap: tex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  return new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.25), mat);
}

function box(w: number, h: number, d: number, color: number, roughness = 0.72, metalness = 0.08): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
}

export function createPlayerMesh(): CharacterMeshParts {
  const group = new THREE.Group();

  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), legMat);
  leftLeg.position.set(-0.18, 0.39, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), legMat);
  rightLeg.position.set(0.18, 0.39, 0);

  const torso = box(0.66, 0.78, 0.36, 0xf97316, 0.65);
  torso.position.set(0, 1.15, 0);

  const armMat = new THREE.MeshStandardMaterial({ color: 0xe2a07e, roughness: 0.7 });
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), armMat);
  leftArm.position.set(-0.46, 1.12, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), armMat);
  rightArm.position.set(0.46, 1.12, 0);

  const head = box(0.44, 0.44, 0.44, 0xe8b08a, 0.65);
  head.position.set(0, 1.78, 0);

  const hair = box(0.46, 0.14, 0.46, 0x2b1d14, 0.85);
  hair.position.set(0, 2.0, 0);

  // Ski mask slightly larger than head, toggled in criminal mode
  const maskMesh = box(0.47, 0.47, 0.47, 0x111827, 0.9);
  maskMesh.position.set(0, 1.79, 0);
  maskMesh.visible = false;

  const eyeBand = box(0.32, 0.1, 0.04, 0xf59e0b, 0.4);
  eyeBand.position.set(0, 0.02, 0.23);
  maskMesh.add(eyeBand);

  group.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair, maskMesh);
  enableShadows(group);
  return { group, maskMesh, leftLeg, rightLeg, leftArm, rightArm };
}

export function createPoliceOfficerMesh(): CharacterMeshParts {
  const group = new THREE.Group();

  const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), legMat);
  leftLeg.position.set(-0.18, 0.39, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.3), legMat);
  rightLeg.position.set(0.18, 0.39, 0);

  const torso = box(0.68, 0.78, 0.38, 0x1d4ed8, 0.6);
  torso.position.set(0, 1.15, 0);

  const badge = box(0.12, 0.12, 0.05, 0xfacc15, 0.3, 0.7);
  badge.position.set(-0.18, 1.28, 0.2);

  const armMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.22), armMat);
  leftArm.position.set(-0.46, 1.12, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.22), armMat);
  rightArm.position.set(0.46, 1.12, 0);

  const head = box(0.44, 0.44, 0.44, 0xe8b08a, 0.65);
  head.position.set(0, 1.78, 0);

  const cap = box(0.48, 0.14, 0.5, 0x0f2557, 0.6);
  cap.position.set(0, 2.02, 0.04);

  const maskMesh = box(0.1, 0.1, 0.1, 0x0f2557);
  maskMesh.visible = false;

  group.add(leftLeg, rightLeg, torso, badge, leftArm, rightArm, head, cap, maskMesh);
  enableShadows(group);
  return { group, maskMesh, leftLeg, rightLeg, leftArm, rightArm };
}

export function createFenceNpcMesh(): THREE.Group {
  const group = new THREE.Group();
  const legs = box(0.58, 0.78, 0.32, 0x111827, 0.85);
  legs.position.set(0, 0.39, 0);
  const coat = box(0.74, 0.88, 0.42, 0x1f2937, 0.8);
  coat.position.set(0, 1.18, 0);
  const head = box(0.44, 0.44, 0.44, 0xc89a78, 0.7);
  head.position.set(0, 1.84, 0);
  const glasses = box(0.38, 0.1, 0.08, 0x020617, 0.2, 0.8);
  glasses.position.set(0, 1.88, 0.22);
  const hat = box(0.62, 0.08, 0.62, 0x0f172a, 0.7);
  hat.position.set(0, 2.08, 0);
  const hatTop = box(0.42, 0.22, 0.42, 0x0f172a, 0.7);
  hatTop.position.set(0, 2.22, 0);
  group.add(legs, coat, head, glasses, hat, hatTop);
  enableShadows(group);
  return group;
}

export function createVehicleMesh(kind: 'sedan' | 'van' | 'coupe' | 'fence_van' | 'police'): VehicleMeshParts {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const addWheels = (xOff: number, zFront: number, zRear: number): void => {
    const positions = [
      [-xOff, 0.36, zFront],
      [xOff, 0.36, zFront],
      [-xOff, 0.36, zRear],
      [xOff, 0.36, zRear],
    ];
    for (const [wx, wy, wz] of positions) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    }
  };

  let lightBarRed: THREE.Mesh | undefined;
  let lightBarBlue: THREE.Mesh | undefined;

  if (kind === 'van' || kind === 'fence_van') {
    const bodyColor = kind === 'fence_van' ? 0x1e293b : 0xe2e8f0;
    const body = box(2.2, 1.55, 5.1, bodyColor, 0.48, 0.2);
    body.position.set(0, 1.15, 0);
    const hood = box(2.1, 0.85, 1.0, bodyColor, 0.48, 0.2);
    hood.position.set(0, 0.82, 2.25);
    const windshield = box(1.9, 0.68, 0.14, 0x0f172a, 0.15, 0.8);
    windshield.position.set(0, 1.52, 2.48);
    group.add(body, hood, windshield);

    if (kind === 'fence_van') {
      const signL = makeTextSign('$ RECELEUR $', '#0f172a', '#22c55e', '#f59e0b', 3.4, 0.85);
      signL.rotation.y = Math.PI / 2;
      signL.position.set(1.13, 1.35, -0.2);
      const signR = makeTextSign('$ RECELEUR $', '#0f172a', '#22c55e', '#f59e0b', 3.4, 0.85);
      signR.rotation.y = -Math.PI / 2;
      signR.position.set(-1.13, 1.35, -0.2);
      group.add(signL, signR);
    }
    addWheels(1.06, 1.65, -1.65);
  } else if (kind === 'coupe') {
    const body = box(2.0, 0.66, 4.3, 0xff4d6d, 0.28, 0.45);
    body.position.set(0, 0.68, 0);
    const cabin = box(1.72, 0.56, 2.0, 0x0f172a, 0.18, 0.7);
    cabin.position.set(0, 1.24, -0.15);
    const spoiler = box(1.96, 0.1, 0.36, 0x111827, 0.4, 0.5);
    spoiler.position.set(0, 1.15, -1.95);
    group.add(body, cabin, spoiler);
    addWheels(0.98, 1.35, -1.35);
  } else {
    // sedan or police
    const isPolice = kind === 'police';
    const baseColor = isPolice ? 0x111827 : 0x3b82f6;
    const body = box(1.98, 0.74, 4.4, baseColor, 0.38, 0.35);
    body.position.set(0, 0.72, 0);
    const cabin = box(1.76, 0.62, 2.25, isPolice ? 0xf8fafc : 0x1e3a8a, 0.35, 0.3);
    cabin.position.set(0, 1.35, -0.1);
    const glass = box(1.8, 0.42, 1.85, 0x0f172a, 0.12, 0.85);
    glass.position.set(0, 1.36, -0.05);
    group.add(body, cabin, glass);

    if (isPolice) {
      const barBase = box(1.2, 0.1, 0.28, 0x1f2937, 0.5);
      barBase.position.set(0, 1.72, 0.1);
      lightBarRed = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.16, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4 })
      );
      lightBarRed.position.set(-0.34, 1.8, 0.1);
      lightBarBlue = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.16, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.4 })
      );
      lightBarBlue.position.set(0.34, 1.8, 0.1);
      const stripe = box(2.02, 0.22, 1.6, 0xf8fafc, 0.4);
      stripe.position.set(0, 0.74, -0.1);
      group.add(barBase, lightBarRed, lightBarBlue, stripe);
    }

    addWheels(0.96, 1.38, -1.38);
  }

  // Headlights & taillights
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.7 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 });
  const zNose = kind === 'van' || kind === 'fence_van' ? 2.66 : 2.21;
  const zRear = kind === 'van' || kind === 'fence_van' ? -2.56 : -2.21;
  for (const xSide of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), hlMat);
    hl.position.set(xSide, 0.74, zNose);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), tlMat);
    tl.position.set(xSide, 0.74, zRear);
    group.add(hl, tl);
  }

  // Damage smoke group (hidden until HP < 30%)
  const smokeGroup = new THREE.Group();
  smokeGroup.visible = false;
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x334155, transparent: true, opacity: 0.65, roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + i * 0.08, 7, 7), smokeMat);
    puff.position.set((i % 2 === 0 ? -0.18 : 0.18), 1.4 + i * 0.55, zNose - 0.6);
    smokeGroup.add(puff);
  }
  group.add(smokeGroup);

  enableShadows(group);
  return { group, wheels, lightBarRed, lightBarBlue, smokeGroup };
}

function createOpenFrontBuilding(
  w: number,
  h: number,
  d: number,
  wallColor: number,
  trimColor: number,
  floorColor: number,
  signTitle: string,
  signBg: string,
  signFg: string,
  signBorder: string
): THREE.Group {
  const group = new THREE.Group();
  const t = 0.55;

  const floor = box(w, 0.18, d, floorColor, 0.85);
  floor.position.set(0, 0.09, 0);

  const back = box(w, h, t, wallColor, 0.78);
  back.position.set(0, h / 2, -d / 2 + t / 2);

  const left = box(t, h, d, wallColor, 0.78);
  left.position.set(-w / 2 + t / 2, h / 2, 0);

  const right = box(t, h, d, wallColor, 0.78);
  right.position.set(w / 2 - t / 2, h / 2, 0);

  const roof = box(w + 0.8, 0.45, d + 0.8, trimColor, 0.68);
  roof.position.set(0, h + 0.22, 0);

  // Partial front facade pillars leaving a wide open doorway in front (+Z)
  const sideFrontW = w * 0.26;
  const frontL = box(sideFrontW, h, t, wallColor, 0.78);
  frontL.position.set(-w / 2 + sideFrontW / 2, h / 2, d / 2 - t / 2);
  const frontR = box(sideFrontW, h, t, wallColor, 0.78);
  frontR.position.set(w / 2 - sideFrontW / 2, h / 2, d / 2 - t / 2);

  const lintel = box(w - sideFrontW * 2, h * 0.34, t, trimColor, 0.65);
  lintel.position.set(0, h - (h * 0.34) / 2, d / 2 - t / 2);

  const sign = makeTextSign(signTitle, signBg, signFg, signBorder, Math.min(w * 0.82, 11), 2.1);
  sign.position.set(0, h + 1.45, d / 2 + 0.35);

  group.add(floor, back, left, right, roof, frontL, frontR, lintel, sign);
  enableShadows(group);
  return group;
}

export function createMotelCactus(): THREE.Group {
  const g = createOpenFrontBuilding(
    18,
    5.4,
    13,
    0xf5e1c8,
    0xbe123c,
    0x78716c,
    'MOTEL CACTUS',
    '#1f2937',
    '#fb7185',
    '#facc15'
  );
  // Stylized cactus accent outside
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
  );
  trunk.position.set(-10.5, 1.6, 5.2);
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
  );
  arm.position.set(-9.8, 2.2, 5.2);
  arm.rotation.z = -0.5;
  g.add(trunk, arm);
  return g;
}

export function createSupermarket(): THREE.Group {
  return createOpenFrontBuilding(
    18,
    5.2,
    13,
    0xe2e8f0,
    0x0284c7,
    0xcbd5e1,
    'SUPERETTE',
    '#0f172a',
    '#38bdf8',
    '#22c55e'
  );
}

export function createGasStation(): THREE.Group {
  const g = createOpenFrontBuilding(
    16,
    5.0,
    12,
    0xfef3c7,
    0xd97706,
    0x94a3b8,
    'STATION-SERVICE',
    '#1c1917',
    '#fbbf24',
    '#ef4444'
  );
  // Canopy & fuel pumps in front
  const canopy = box(14, 0.45, 7, 0xf59e0b, 0.55);
  canopy.position.set(0, 4.8, 10);
  const p1 = box(0.45, 4.8, 0.45, 0x334155);
  p1.position.set(-5.6, 2.4, 10);
  const p2 = box(0.45, 4.8, 0.45, 0x334155);
  p2.position.set(5.6, 2.4, 10);
  const pump1 = box(0.9, 1.8, 0.7, 0xdc2626, 0.45);
  pump1.position.set(-2.5, 0.9, 10);
  const pump2 = box(0.9, 1.8, 0.7, 0xdc2626, 0.45);
  pump2.position.set(2.5, 0.9, 10);
  g.add(canopy, p1, p2, pump1, pump2);
  enableShadows(g);
  return g;
}

export function createJewelryStore(): THREE.Group {
  return createOpenFrontBuilding(
    18,
    5.6,
    13,
    0x1e293b,
    0x4c1d95,
    0x334155,
    'BIJOUTERIE',
    '#09090b',
    '#f5d0fe',
    '#facc15'
  );
}

export function createHideoutWarehouse(): THREE.Group {
  return createOpenFrontBuilding(
    22,
    6.4,
    15,
    0x475569,
    0x1e293b,
    0x334155,
    'PLANQUE',
    '#0f172a',
    '#22c55e',
    '#38bdf8'
  );
}

export function createRegisterMesh(): THREE.Group {
  const g = new THREE.Group();
  const counter = box(2.4, 1.0, 0.95, 0x64748b, 0.7);
  counter.position.y = 0.5;
  const reg = box(0.75, 0.45, 0.55, 0x1e293b, 0.5);
  reg.position.set(0, 1.22, 0);
  const screen = box(0.45, 0.28, 0.08, 0x22c55e, 0.3);
  screen.position.set(0, 1.54, -0.1);
  g.add(counter, reg, screen);
  enableShadows(g);
  return g;
}

export function createShelfMesh(): THREE.Group {
  const g = new THREE.Group();
  const frame = box(2.8, 2.2, 0.75, 0x475569, 0.75);
  frame.position.y = 1.1;
  const colors = [0xef4444, 0x22c55e, 0x3b82f6, 0xf59e0b];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const item = box(0.46, 0.38, 0.45, colors[(row + col) % colors.length], 0.5);
      item.position.set(-0.95 + col * 0.64, 0.48 + row * 0.65, 0.24);
      g.add(item);
    }
  }
  g.add(frame);
  enableShadows(g);
  return g;
}

export function createSafeMesh(): THREE.Group {
  const g = new THREE.Group();
  const body = box(1.5, 1.9, 1.2, 0x1e293b, 0.35, 0.75);
  body.position.y = 0.95;
  const wheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.06, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 })
  );
  wheel.position.set(0.25, 1.0, 0.62);
  g.add(body, wheel);
  enableShadows(g);
  return g;
}

export function createLockerMesh(): THREE.Group {
  const g = new THREE.Group();
  const body = box(1.6, 2.2, 0.85, 0x334155, 0.5, 0.55);
  body.position.y = 1.1;
  const lock = box(0.22, 0.28, 0.14, 0xf59e0b, 0.3, 0.7);
  lock.position.set(0.45, 1.15, 0.46);
  g.add(body, lock);
  enableShadows(g);
  return g;
}

export function createDisplayCaseMesh(): THREE.Group {
  const g = new THREE.Group();
  const base = box(2.1, 0.95, 1.0, 0x1e293b, 0.4);
  base.position.y = 0.48;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.65, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.2 })
  );
  glass.position.y = 1.28;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 })
  );
  gem.position.set(0, 1.18, 0);
  g.add(base, glass, gem);
  enableShadows(g);
  return g;
}

export function createDumpsterMesh(): THREE.Group {
  const g = new THREE.Group();
  const bin = box(2.3, 1.35, 1.45, 0x166534, 0.85);
  bin.position.y = 0.68;
  const lid = box(2.4, 0.16, 1.55, 0x14532d, 0.85);
  lid.position.set(0, 1.42, -0.08);
  lid.rotation.x = -0.15;
  g.add(bin, lid);
  enableShadows(g);
  return g;
}

export function createAlarmBoxMesh(): THREE.Group {
  const g = new THREE.Group();
  const boxBody = box(0.65, 0.85, 0.35, 0x991b1b, 0.45, 0.3);
  boxBody.position.y = 1.55;
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 })
  );
  led.name = 'alarm_led';
  led.position.set(0, 1.72, 0.22);
  g.add(boxBody, led);
  enableShadows(g);
  return g;
}

export function createStashMesh(): THREE.Group {
  const g = new THREE.Group();
  const chest = box(1.8, 1.0, 1.0, 0x78350f, 0.75);
  chest.position.y = 0.5;
  const clasp = box(0.28, 0.22, 0.12, 0xfacc15, 0.3, 0.7);
  clasp.position.set(0, 0.72, 0.52);
  g.add(chest, clasp);
  enableShadows(g);
  return g;
}

export function createLaptopMesh(): THREE.Group {
  const g = new THREE.Group();
  const desk = box(1.8, 0.85, 0.9, 0x334155, 0.75);
  desk.position.y = 0.42;
  const base = box(0.7, 0.06, 0.48, 0x0f172a, 0.4, 0.5);
  base.position.set(0, 0.88, 0.05);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.48, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.75 })
  );
  screen.position.set(0, 1.12, -0.18);
  screen.rotation.x = -0.18;
  g.add(desk, base, screen);
  enableShadows(g);
  return g;
}

export function createStationMesh(kind: 'laundering' | 'workbench' | 'collection'): THREE.Group {
  const g = new THREE.Group();
  const color = kind === 'laundering' ? 0x15803d : kind === 'workbench' ? 0x0284c7 : 0x7e22ce;
  const table = box(2.3, 0.92, 1.2, 0x1e293b, 0.65);
  table.position.y = 0.46;
  const top = box(2.15, 0.12, 1.05, color, 0.4, 0.2);
  top.position.y = 0.98;
  const prop = box(0.9, 0.52, 0.65, color, 0.45);
  prop.position.set(0, 1.3, 0);
  g.add(table, top, prop);
  enableShadows(g);
  return g;
}

export function createPalmTree(): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 6.2, 7), trunkMat);
  trunk.position.y = 3.1;
  trunk.rotation.z = (Math.random() - 0.5) * 0.16;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
  const topPos = new THREE.Vector3(Math.sin(-trunk.rotation.z) * 3, 6.1, 0);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.2, 4), leafMat);
    leaf.position.copy(topPos);
    const angle = (i / 6) * Math.PI * 2;
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = angle;
    leaf.rotation.x = 1.15;
    leaf.translateY(1.3);
    g.add(leaf);
  }
  enableShadows(g);
  return g;
}

export function createStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 6.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.5 })
  );
  pole.position.y = 3.25;
  const arm = box(1.2, 0.14, 0.14, 0x334155, 0.5, 0.5);
  arm.position.set(0.5, 6.45, 0);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.14, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.9 })
  );
  bulb.position.set(0.95, 6.32, 0);
  g.add(pole, arm, bulb);
  enableShadows(g);
  return g;
}
