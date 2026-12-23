import * as THREE from 'three';

/**
 * 720-guide-inspired finish & detail layer.
 *
 * The supplied CAD already carries the truck's silhouette, tank, chassis and
 * a dense rear pipe mesh. The tour's teaching views add two things this file
 * restores for the prototype:
 *   1. the orange / pearl-white / navy-blue livery that identifies the tank;
 *   2. an easy-to-read colour language for valves and gauges (blue handwheels,
 *      red actuator caps, brass instruments, stainless pipework).
 *
 * The small service panel is an ORIGINAL instructional reconstruction. It is
 * deliberately mounted outside the rear CAD compartment, not presented as a
 * measured reproduction of that particular truck's valve schedule.
 */

const TAU = Math.PI * 2;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function physical(color, options = {}) {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.45,
    roughness: 0.3,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1,
    ...options,
  });
  return material;
}

function createRigMaterials() {
  return {
    steel: physical(0xa9b9bc, { metalness: 0.92, roughness: 0.27, clearcoat: 0.14, envMapIntensity: 1.2 }),
    steelDark: physical(0x45616a, { metalness: 0.86, roughness: 0.33, clearcoat: 0.08, envMapIntensity: 1.05 }),
    blueWheel: physical(0x1979b8, {
      metalness: 0.23, roughness: 0.29, clearcoat: 0.78, clearcoatRoughness: 0.17,
      emissive: 0x061b2e, emissiveIntensity: 0.08, envMapIntensity: 1.05,
    }),
    blueDeep: physical(0x0d4a76, { metalness: 0.36, roughness: 0.31, clearcoat: 0.55, emissive: 0x03121e, emissiveIntensity: 0.06 }),
    actuator: physical(0x347594, {
      metalness: 0.56, roughness: 0.3, clearcoat: 0.42, clearcoatRoughness: 0.2,
      emissive: 0x041722, emissiveIntensity: 0.07, envMapIntensity: 1.05,
    }),
    redCap: physical(0xd84b30, {
      metalness: 0.18, roughness: 0.3, clearcoat: 0.76, clearcoatRoughness: 0.18,
      emissive: 0x380c04, emissiveIntensity: 0.08, envMapIntensity: 0.98,
    }),
    redDeep: physical(0x922b1e, { metalness: 0.24, roughness: 0.35, clearcoat: 0.3, emissive: 0x260703, emissiveIntensity: 0.05 }),
    brass: physical(0xca9855, {
      metalness: 0.9, roughness: 0.26, clearcoat: 0.12,
      emissive: 0x231205, emissiveIntensity: 0.045, envMapIntensity: 1.15,
    }),
    brassDark: physical(0x89643d, { metalness: 0.88, roughness: 0.32, clearcoat: 0.1, envMapIntensity: 1 }),
    safetyYellow: physical(0xe6ad37, {
      metalness: 0.17, roughness: 0.32, clearcoat: 0.55, emissive: 0x2c1a00, emissiveIntensity: 0.06,
    }),
    orange: physical(0xe77532, {
      metalness: 0.24, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.19,
      emissive: 0x2a0b01, emissiveIntensity: 0.06, envMapIntensity: 0.95,
    }),
    board: physical(0x0f242d, { metalness: 0.34, roughness: 0.35, clearcoat: 0.32, clearcoatRoughness: 0.27, envMapIntensity: 0.8 }),
    charcoal: physical(0x0b181e, { metalness: 0.24, roughness: 0.56, clearcoat: 0.1, envMapIntensity: 0.6 }),
    enamelIvory: physical(0xeee5cf, { metalness: 0.05, roughness: 0.39, clearcoat: 0.4, envMapIntensity: 0.7 }),
    hub: physical(0x172b35, { metalness: 0.58, roughness: 0.36, clearcoat: 0.18 }),
  };
}

/* ------------------------------------------------------------------------- */
/* Livery: curved, transparent print directly over the CAD tank              */
/* ------------------------------------------------------------------------- */

function makeLiveryTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Orange lower swoosh, taken from the original tour's white-and-orange truck.
  ctx.fillStyle = '#f47b38';
  ctx.beginPath();
  ctx.moveTo(0, 304);
  ctx.bezierCurveTo(520, 286, 930, 342, 1410, 314);
  ctx.bezierCurveTo(1690, 298, 1910, 309, 2048, 300);
  ctx.lineTo(2048, 326);
  ctx.bezierCurveTo(1780, 335, 1600, 325, 1410, 336);
  ctx.bezierCurveTo(950, 360, 540, 311, 0, 333);
  ctx.closePath();
  ctx.fill();

  // Fine secondary orange rule, with a warm highlight for a lacquered finish.
  ctx.fillStyle = '#ff9c55';
  ctx.fillRect(0, 342, 2048, 6);
  ctx.fillStyle = '#c9501e';
  ctx.fillRect(0, 352, 2048, 3);

  // Navy typography on the pearl-white tank.
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0d3d6e';
  ctx.font = '900 170px "Arial Black", "Arial", "Microsoft YaHei", sans-serif';
  ctx.fillText('LNG', 935, 205);
  ctx.fillStyle = '#164f80';
  ctx.font = '700 26px "Segoe UI", "Arial", sans-serif';
  ctx.letterSpacing = '7px';
  ctx.fillText('LIQUEFIED NATURAL GAS', 945, 238);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = '#f47b38';
  ctx.font = '800 42px "Bahnschrift", "Segoe UI", "Microsoft YaHei", sans-serif';
  ctx.fillText('−162°C', 1538, 178);
  ctx.fillStyle = '#1d567d';
  ctx.font = '700 20px "Segoe UI", "Arial", sans-serif';
  ctx.fillText('CRYOGENIC  TRANSPORT', 1539, 207);
  ctx.fillStyle = '#6d7f86';
  ctx.font = '700 18px "Microsoft YaHei", "Segoe UI", sans-serif';
  ctx.fillText('真空绝热 · 低温液体运输', 949, 263);

  // A restrained orange diamond motif (branding, not a certified hazard plate).
  ctx.save();
  ctx.translate(1835, 175);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ef6f32';
  ctx.fillRect(-43, -43, 86, 86);
  ctx.strokeStyle = '#fff0df';
  ctx.lineWidth = 7;
  ctx.strokeRect(-34, -34, 68, 68);
  ctx.restore();
  ctx.save();
  ctx.translate(1835, 175);
  ctx.strokeStyle = '#fff3e6';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, -25);
  ctx.bezierCurveTo(-8, -10, -24, 0, -21, 15);
  ctx.bezierCurveTo(-17, 32, 17, 32, 21, 15);
  ctx.bezierCurveTo(24, 1, 9, -10, 4, -22);
  ctx.bezierCurveTo(1, -15, -7, -7, 0, -25);
  ctx.stroke();
  ctx.fillStyle = '#fff3e6';
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-4, 10, -10, 15, -8, 21);
  ctx.bezierCurveTo(-5, 29, 8, 29, 10, 20);
  ctx.bezierCurveTo(11, 13, 4, 8, 0, 3);
  ctx.fill();
  ctx.restore();

  // Discreet identification at the rear end of the tank.
  ctx.fillStyle = '#8f9a9c';
  ctx.font = '700 20px "Bahnschrift", "Segoe UI", sans-serif';
  ctx.fillText('CRYO ATLAS   /   REFERENCE 01', 60, 258);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createTankLivery(anisotropy = 8) {
  const texture = makeLiveryTexture();
  texture.anisotropy = Math.min(8, anisotropy || 8);
  // Keep the identity artwork crisp and readable over the bright tank. It is
  // an intentional graphic layer rather than a lit physical part.
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const x0 = -4.48;
  const x1 = 3.98;
  const thetaTop = 0.205;
  const thetaBottom = 1.505;
  const radius = 0.999;
  const cy = 2.32;
  const cz = -0.03;
  const cols = 72;
  const rows = 14;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= cols; i++) {
    const u = i / cols;
    const x = THREE.MathUtils.lerp(x0, x1, u);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const theta = THREE.MathUtils.lerp(thetaBottom, thetaTop, v);
      positions.push(x, cy + radius * Math.cos(theta), cz + radius * Math.sin(theta));
      uvs.push(u, v);
    }
  }
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j;
      const b = (i + 1) * (rows + 1) + j;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'livery-720-inspired';
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  return { mesh, material };
}

/* ------------------------------------------------------------------------- */
/* Rear colour-coded teaching panel                                          */
/* ------------------------------------------------------------------------- */

function roundedRect(width, height, radius) {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function dialTexture(anisotropy = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;
  c.fillStyle = '#f5edda';
  c.fillRect(0, 0, 512, 512);

  const g = c.createRadialGradient(220, 200, 20, 256, 256, 248);
  g.addColorStop(0, '#fff8e8');
  g.addColorStop(0.72, '#eee4cb');
  g.addColorStop(1, '#c9c2a8');
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, 246, 0, TAU);
  c.fill();
  c.strokeStyle = '#22323a';
  c.lineWidth = 14;
  c.beginPath();
  c.arc(cx, cy, 232, 0, TAU);
  c.stroke();

  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU;
    const major = i % 4 === 0;
    c.strokeStyle = major ? '#152830' : '#52636a';
    c.lineWidth = major ? 7 : 3;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (major ? 174 : 190), cy + Math.sin(a) * (major ? 174 : 190));
    c.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
    c.stroke();
  }
  c.fillStyle = '#17323b';
  c.textAlign = 'center';
  c.font = '800 38px "Bahnschrift", "Segoe UI", sans-serif';
  c.fillText('MPa', cx, cy + 100);
  c.font = '700 25px "Microsoft YaHei", sans-serif';
  c.fillStyle = '#b44726';
  c.fillText('压力', cx, cy - 66);
  c.fillStyle = '#22343c';
  c.font = '700 22px "Segoe UI", sans-serif';
  c.fillText('CRYO  ·  P', cx, cy + 160);
  // Static, deliberately non-calibrated needle illustration.
  c.strokeStyle = '#b43d24';
  c.lineWidth = 14;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx - 28, cy + 32);
  c.lineTo(cx + 72, cy - 86);
  c.stroke();
  c.fillStyle = '#1c2a30';
  c.beginPath();
  c.arc(cx, cy, 24, 0, TAU);
  c.fill();
  c.fillStyle = '#d7b46b';
  c.beginPath();
  c.arc(cx, cy, 11, 0, TAU);
  c.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, anisotropy || 8);
  return texture;
}

function createRearPanel(anisotropy = 8) {
  const m = createRigMaterials();
  const group = new THREE.Group();
  group.name = '720-inspired-training-panel';
  group.position.set(-5.896, 1.889, 0);
  group.rotation.y = -Math.PI / 2;

  const add = (mesh, shadow = false) => {
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Orange-anodised surround + dark service slate, echoing the livery.
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(1.34, 0.77, 0.075), {
      depth: 0.025, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 2,
    }),
    m.orange,
  );
  add(frame);
  const board = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(1.286, 0.716, 0.06), {
      depth: 0.028, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2,
    }),
    m.board,
  );
  board.position.z = 0.031;
  add(board);

  const zPipe = 0.085;
  const V = (x, y, z = zPipe) => new THREE.Vector3(x, y, z);
  const rod = (a, b, radius, material, sides = 14) => {
    const d = b.clone().sub(a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, d.length(), sides), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(Y_AXIS, d.normalize());
    return add(mesh);
  };
  const ball = (x, y, z, radius, material, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    return add(mesh);
  };
  const alongZ = (geometry, x, y, z, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    return add(mesh);
  };
  const tube = (points, radius, material, radial = 8, segments = 34) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    return add(new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radial, false), material));
  };
  const collar = (x, y, r, material) => {
    const c = alongZ(new THREE.CylinderGeometry(r, r, 0.028, 20), x, y, zPipe + 0.022, material);
    c.castShadow = false;
    return c;
  };

  // Stainless manifolds laid out as a schematic flow loop.
  rod(V(-0.61, -0.255, zPipe), V(0.61, -0.255, zPipe), 0.038, m.steel, 20);
  for (const x of [-0.495, -0.19, 0.29, 0.54]) collar(x, -0.255, 0.053, m.steelDark);
  ball(-0.61, -0.255, zPipe, 0.053, m.steel);
  ball(0.61, -0.255, zPipe, 0.053, m.steel);

  // A separate upper distribution line.
  tube([
    [-0.035, -0.254, zPipe], [-0.035, -0.14, zPipe], [-0.035, 0.105, zPipe],
    [-0.027, 0.184, zPipe], [0.02, 0.211, zPipe], [0.56, 0.211, zPipe],
  ], 0.025, m.steel, 8, 38);
  collar(0.54, 0.211, 0.04, m.steelDark);
  ball(0.56, 0.211, zPipe, 0.036, m.steel);

  // --- Blue manual handwheels on the upper branch -------------------------
  const manualPositions = [0.04, 0.245, 0.45];
  manualPositions.forEach((x, idx) => {
    const y = 0.211;
    const zBody = zPipe + 0.023;
    ball(x, y, zBody, 0.074, m.steel, 1.1, 0.8, 0.88);
    alongZ(new THREE.CylinderGeometry(0.039, 0.049, 0.04, 18), x, y, zBody + 0.058, m.steelDark);
    alongZ(new THREE.CylinderGeometry(0.033, 0.033, 0.036, 6), x, y, zBody + 0.083, m.brass);
    rod(V(x, y, zBody + 0.05), V(x, y, zBody + 0.156), 0.019, m.steel, 10);

    const wheelZ = zBody + 0.15;
    const rim = add(new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.022, 12, 30), m.blueWheel));
    rim.position.set(x, y, wheelZ);
    for (let i = 0; i < 3; i++) {
      const spoke = add(new THREE.Mesh(new THREE.BoxGeometry(0.146, 0.016, 0.015), m.blueWheel));
      spoke.position.set(x, y, wheelZ);
      spoke.rotation.z = (i * Math.PI) / 3;
    }
    alongZ(new THREE.CylinderGeometry(0.03, 0.034, 0.035, 16), x, y, wheelZ + 0.014, m.blueDeep);
    const badge = alongZ(new THREE.CylinderGeometry(0.018, 0.018, 0.007, 16), x, y, wheelZ + 0.041, m.brass);
    badge.castShadow = false;
    // Small yellow hanging identification tag seen throughout the tour's box.
    if (idx !== 1) {
      const tag = add(new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.043, 0.009), m.safetyYellow));
      tag.position.set(x + 0.056, y - 0.094, wheelZ + 0.004);
      tag.rotation.z = -0.19;
      const eyelet = alongZ(new THREE.CylinderGeometry(0.008, 0.008, 0.011, 12), x + 0.046, y - 0.073, wheelZ + 0.006, m.charcoal);
      eyelet.castShadow = false;
    }
  });

  // --- Pneumatic emergency shut-off actuators -----------------------------
  const actuatorPositions = [-0.09, 0.165, 0.405];
  actuatorPositions.forEach((x) => {
    const y = -0.075;
    // Vertical riser from the lower manifold into the larger forged body.
    rod(V(x, -0.255, zPipe), V(x, y - 0.045, zPipe), 0.028, m.steel, 12);
    ball(x, -0.253, zPipe, 0.05, m.steelDark);
    ball(x, y, zPipe + 0.04, 0.083, m.steelDark, 1.18, 0.95, 0.9);
    alongZ(new THREE.CylinderGeometry(0.052, 0.064, 0.036, 20), x, y, zPipe + 0.111, m.steel);
    // Actuator body: a cool blue metallic barrel with a warm brass gland.
    const barrel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.08, 0.156, 24), m.actuator), true);
    barrel.position.set(x, y + 0.153, zPipe + 0.04);
    alongZ(new THREE.CylinderGeometry(0.083, 0.083, 0.026, 24), x, y + 0.081, zPipe + 0.04, m.brass);
    const topRing = alongZ(new THREE.TorusGeometry(0.073, 0.009, 10, 24), x, y + 0.224, zPipe + 0.04, m.steel);
    topRing.rotation.x = Math.PI / 2;
    const cap = add(new THREE.Mesh(new THREE.SphereGeometry(0.073, 24, 14), m.redCap), true);
    cap.scale.set(1, 0.38, 1);
    cap.position.set(x, y + 0.242, zPipe + 0.04);
    const button = add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.043, 0.042, 20), m.redCap), true);
    button.position.set(x, y + 0.266, zPipe + 0.04);
    alongZ(new THREE.CylinderGeometry(0.025, 0.025, 0.006, 16), x, y + 0.288, zPipe + 0.04, m.redDeep);
    // Small black pneumatic pilot line leaving the barrel shoulder.
    tube([
      [x + 0.06, y + 0.18, zPipe + 0.07], [x + 0.088, y + 0.17, zPipe + 0.092],
      [x + 0.092, y + 0.10, zPipe + 0.087], [x + 0.062, y + 0.065, zPipe + 0.074],
    ], 0.009, m.charcoal, 6, 16);
  });

  // --- Instrument cluster: brass gauges + capillaries ---------------------
  const faces = dialTexture(anisotropy);
  const dialGeometry = new THREE.CircleGeometry(0.070, 48);
  const dialMaterial = new THREE.MeshBasicMaterial({ map: faces, toneMapped: false });
  const gaugePositions = [
    { x: -0.515, y: 0.17, r: 0.083 },
    { x: -0.355, y: 0.015, r: 0.071 },
  ];
  gaugePositions.forEach(({ x, y, r }) => {
    const zFace = zPipe + 0.093;
    alongZ(new THREE.CylinderGeometry(r + 0.011, r + 0.011, 0.066, 32), x, y, zFace - 0.04, m.steelDark);
    const bezel = alongZ(new THREE.TorusGeometry(r, 0.013, 12, 36), x, y, zFace - 0.008, m.brass);
    bezel.castShadow = false;
    const face = add(new THREE.Mesh(dialGeometry, dialMaterial));
    face.position.set(x, y, zFace + 0.004);
    face.scale.setScalar(r / 0.07);
    const stud = alongZ(new THREE.CylinderGeometry(0.019, 0.024, 0.07, 12), x, y - r - 0.034, zFace - 0.046, m.brass);
    stud.castShadow = false;
    alongZ(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6), x, y - r - 0.068, zFace - 0.046, m.brassDark);
  });
  // Fine copper capillaries with soft bends and a tiny service coil.
  tube([
    [-0.57, -0.245, zPipe + 0.015], [-0.59, -0.19, zPipe + 0.045], [-0.59, -0.08, zPipe + 0.022],
    [-0.575, 0.045, zPipe + 0.04], [-0.55, 0.081, zPipe + 0.035],
  ], 0.012, m.brass, 7, 26);
  tube([
    [-0.28, -0.246, zPipe + 0.01], [-0.31, -0.18, zPipe + 0.045], [-0.28, -0.105, zPipe + 0.035],
    [-0.35, -0.06, zPipe + 0.044],
  ], 0.011, m.brass, 7, 26);
  for (let i = 0; i < 2; i++) {
    const coil = add(new THREE.Mesh(new THREE.TorusGeometry(0.043 - i * 0.005, 0.008, 7, 28), m.brass));
    coil.position.set(-0.558 + i * 0.007, -0.115, zPipe + 0.027 + i * 0.017);
    coil.rotation.z = 0.22;
    coil.castShadow = false;
  }

  // Two small brass sentinel valves on the lower rail.
  for (const x of [-0.19, 0.29]) {
    alongZ(new THREE.CylinderGeometry(0.037, 0.043, 0.074, 16), x, -0.255, zPipe + 0.056, m.brass);
    alongZ(new THREE.CylinderGeometry(0.026, 0.028, 0.062, 12), x, -0.255, zPipe + 0.12, m.brassDark);
    alongZ(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 12), x, -0.255, zPipe + 0.158, m.steel);
    const cap = alongZ(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 12), x, -0.255, zPipe + 0.178, m.orange);
    cap.castShadow = false;
  }

  // Small satin plaque at lower right (purely a visual nameplate).
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.037, 0.008), m.brass);
  plaque.position.set(0.485, -0.348, zPipe + 0.002);
  add(plaque);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.01), m.charcoal);
  slot.position.copy(plaque.position);
  slot.position.z += 0.004;
  add(slot);

  return { group, materials: m };
}

/**
 * Returns world-space additive detail for the normalised CAD truck.
 * Tank axis: x, centre (y≈2.32,z≈-0.03), rear service end: x≈-5.9.
 */
export function createDetailRig({ anisotropy = 8 } = {}) {
  const group = new THREE.Group();
  group.name = 'ATLAS_720_FINISH_LAYER';
  const livery = createTankLivery(anisotropy);
  // Only the printed tank livery is additive. The rear service box, its pipe
  // nest and gauges come from the supplied CAD meshes (cad-rear-trim,
  // cad-rear-pipework, cad-rear-internals and cad-instruments).
  group.add(livery.mesh);
  return {
    group,
    liveryMaterial: livery.material,
    palette: {
      blue: 0x258bd2,
      red: 0xe8583d,
      brass: 0xd4a15d,
      orange: 0xf27a36,
      stainless: 0xa9b9bc,
    },
  };
}
