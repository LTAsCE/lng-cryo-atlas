import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;

/**
 * A deliberately stylised LNG tanker built entirely from code.
 * It is an exhibition prop, not a dimensional model of any real vehicle.
 */
export function createTruck({ anisotropy = 8 } = {}) {
  const truck = new THREE.Group();
  truck.name = 'LNG_CARRIER_CONCEPT';

  const m = createMaterials();

  // ---------------------------------------------------------------------------
  // Tiny modelling helpers
  // ---------------------------------------------------------------------------
  const rbox = (parent, material, w, h, d, radius, x, y, z, cast = true) => {
    const safeRadius = Math.max(0.001, Math.min(radius, Math.min(w, h, d) * 0.47));
    const geometry = new RoundedBoxGeometry(w, h, d, 3, safeRadius);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const cyl = (parent, material, radiusTop, radiusBottom, height, segments, x, y, z, axis = 'y', cast = true) => {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
    if (axis === 'x') geometry.rotateZ(-Math.PI / 2);
    if (axis === 'z') geometry.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const torus = (parent, material, radius, tube, x, y, z, axis = 'z', cast = true) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 64), material);
    if (axis === 'x') mesh.rotation.y = Math.PI / 2;
    if (axis === 'y') mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const sphere = (parent, material, radius, x, y, z, segments = 24) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(12, Math.round(segments * 0.7))), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const tube = (parent, material, points, radius, tubularSegments = 28, radialSegments = 8, tension = 0.5) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ---------------------------------------------------------------------------
  // Chassis, frame & under-run guards
  // ---------------------------------------------------------------------------
  const chassis = new THREE.Group();
  chassis.name = 'Chassis';
  truck.add(chassis);

  // Tractor ladder frame and trailer beams
  for (const side of [-1, 1]) {
    rbox(chassis, m.chassis, 3.15, 0.26, 0.24, 0.055, 5.45, 1.09, side * 0.47);
    rbox(chassis, m.chassisBlack, 9.15, 0.28, 0.20, 0.06, -0.82, 1.40, side * 0.57);
    rbox(chassis, m.steelDark, 1.65, 0.11, 0.13, 0.04, -4.54, 1.11, side * 0.72);
  }

  // Cross members
  for (const x of [-5.26, -2.1, -0.2, 1.55, 3.28, 4.27]) {
    rbox(chassis, m.chassis, 0.20, 0.20, 1.72, 0.055, x, 1.38, 0);
  }

  // Fifth wheel
  cyl(chassis, m.chassisBlack, 0.72, 0.72, 0.11, 40, 4.58, 1.55, 0);
  torus(chassis, m.steelDark, 0.47, 0.055, 4.58, 1.62, 0, 'z');
  rbox(chassis, m.steelDark, 0.5, 0.17, 0.22, 0.05, 4.26, 1.53, 0);

  // Simplified side under-run rails
  for (const side of [-1, 1]) {
    const z = side * 1.195;
    rbox(chassis, m.anodized, 3.15, 0.075, 0.085, 0.03, -0.15, 0.82, z);
    rbox(chassis, m.anodized, 3.15, 0.075, 0.085, 0.03, -0.15, 0.99, z);
    for (const x of [-1.64, 0.05, 1.34]) {
      rbox(chassis, m.steelDark, 0.085, 0.43, 0.085, 0.03, x, 0.96, z);
    }
  }

  // Landing gear, shown in the raised travelling position
  for (const side of [-1, 1]) {
    const z = side * 0.79;
    rbox(chassis, m.chassis, 0.19, 0.78, 0.20, 0.04, 1.88, 1.11, z);
    rbox(chassis, m.steelDark, 0.12, 0.48, 0.13, 0.025, 1.88, 0.67, z);
    rbox(chassis, m.chassisBlack, 0.42, 0.09, 0.36, 0.04, 1.88, 0.43, z);
    rbox(chassis, m.anodized, 0.075, 0.07, 0.38, 0.025, 1.88, 0.61, side * 0.98);
  }
  cyl(chassis, m.steelDark, 0.055, 0.055, 1.47, 16, 1.88, 0.78, 0, 'z');

  // Rear bumper with reflective strip
  rbox(chassis, m.chassisBlack, 0.16, 0.28, 2.42, 0.065, -6.50, 0.82, 0);
  const reflectColors = [m.reflectWhite, m.reflectRed, m.reflectWhite, m.reflectRed, m.reflectWhite, m.reflectRed];
  reflectColors.forEach((material, i) => {
    rbox(chassis, material, 0.025, 0.155, 0.335, 0.012, -6.588, 0.82, -1.005 + i * 0.402, false);
  });
  for (const side of [-1, 1]) {
    cyl(chassis, m.tailLight, 0.075, 0.075, 0.045, 24, -6.592, 1.03, side * 0.94, 'x', false);
  }
  rbox(chassis, m.chassis, 0.16, 0.49, 0.18, 0.04, -6.13, 0.91, -0.78);
  rbox(chassis, m.chassis, 0.16, 0.49, 0.18, 0.04, -6.13, 0.91, 0.78);

  // ---------------------------------------------------------------------------
  // Wheels
  // ---------------------------------------------------------------------------
  const wheels = new THREE.Group();
  wheels.name = 'Wheels';
  truck.add(wheels);

  function addWheel(x, z, side, radius, width, steer = false) {
    const wheel = new THREE.Group();
    wheel.position.set(x, radius, z);

    const tire = cyl(wheel, m.rubber, radius, radius, width, 48, 0, 0, 0, 'z');
    tire.geometry.computeVertexNormals();

    // Shoulder highlights make tyres read better under the studio lights.
    for (const s of [-1, 1]) {
      torus(wheel, m.rubberEdge, radius - 0.022, 0.032, 0, 0, s * (width / 2 - 0.022), 'z');
    }
    torus(wheel, m.rubberEdge, radius * 0.785, 0.026, 0, 0, side * (width / 2 + 0.006), 'z');

    // Alloy rim, stepped lip and centre hub
    const rimZ = side * (width / 2 + 0.012);
    cyl(wheel, m.alloy, radius * 0.60, radius * 0.60, 0.055, 40, 0, 0, rimZ, 'z');
    torus(wheel, m.chrome, radius * 0.585, 0.028, 0, 0, side * (width / 2 + 0.044), 'z');
    cyl(wheel, m.graphite, radius * 0.395, radius * 0.395, 0.072, 40, 0, 0, rimZ + side * 0.015, 'z');
    cyl(wheel, m.alloy, radius * 0.235, radius * 0.235, 0.086, 32, 0, 0, rimZ + side * 0.035, 'z');
    cyl(wheel, m.alloy, radius * 0.085, radius * 0.1, 0.1, 24, 0, 0, rimZ + side * 0.055, 'z');

    // Six recessed openings + lug bolts on the visible face
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const hx = Math.cos(a) * radius * 0.47;
      const hy = Math.sin(a) * radius * 0.47;
      cyl(wheel, m.chassisBlack, radius * 0.10, radius * 0.10, 0.064, 20, hx, hy, rimZ + side * 0.022, 'z');
      const bx = Math.cos(a + TAU / 12) * radius * 0.235;
      const by = Math.sin(a + TAU / 12) * radius * 0.235;
      cyl(wheel, m.graphite, radius * 0.035, radius * 0.035, 0.036, 12, bx, by, rimZ + side * 0.048, 'z');
    }

    if (steer) wheel.rotation.y = -0.075;
    wheels.add(wheel);
    return wheel;
  }

  // Trailer: three closely spaced axles
  const trailerAxles = [-4.36, -3.23, -2.10];
  for (const x of trailerAxles) {
    for (const side of [-1, 1]) addWheel(x, side * 1.065, side, 0.555, 0.47);
    cyl(chassis, m.graphite, 0.105, 0.105, 1.94, 24, x, 0.555, 0, 'z');
    // Suspension arms and air bag silhouette
    rbox(chassis, m.chassisBlack, 0.24, 0.16, 1.28, 0.055, x, 0.72, 0);
    for (const side of [-1, 1]) {
      cyl(chassis, m.rubber, 0.18, 0.18, 0.26, 24, x + 0.12, 0.80, side * 0.70);
      rbox(chassis, m.steelDark, 0.31, 0.095, 0.13, 0.03, x - 0.23, 0.66, side * 0.83);
    }
  }

  // Tractor: steer axle + drive axle
  for (const side of [-1, 1]) addWheel(6.34, side * 1.035, side, 0.54, 0.37, true);
  for (const side of [-1, 1]) addWheel(4.67, side * 1.055, side, 0.555, 0.48);
  cyl(chassis, m.graphite, 0.10, 0.10, 1.9, 24, 6.34, 0.54, 0, 'z');
  cyl(chassis, m.graphite, 0.11, 0.11, 1.93, 24, 4.67, 0.555, 0, 'z');
  rbox(chassis, m.chassisBlack, 0.26, 0.16, 1.35, 0.055, 4.67, 0.72, 0);

  // Trailer fender over the bogie + drive-axle fender
  for (const side of [-1, 1]) {
    const z = side * 1.098;
    rbox(wheels, m.fender, 3.15, 0.105, 0.52, 0.045, -3.23, 1.164, z);
    rbox(wheels, m.anodized, 2.64, 0.022, 0.08, 0.01, -3.23, 1.221, z + side * 0.145, false);
    rbox(wheels, m.chassisBlack, 0.065, 0.6, 0.47, 0.025, -4.95, 0.66, side * 1.065);
    rbox(wheels, m.fender, 1.42, 0.095, 0.55, 0.042, 4.67, 1.158, z);
    rbox(wheels, m.chassisBlack, 0.06, 0.49, 0.49, 0.024, 3.94, 0.70, side * 1.065);
  }

  // Amber side markers
  for (const side of [-1, 1]) {
    for (const x of [-5.53, -1.34, 1.07, 3.57]) {
      const marker = rbox(wheels, m.markerAmber, 0.17, 0.07, 0.035, 0.02, x, 1.235, side * 1.265, false);
      marker.castShadow = false;
    }
  }

  // ---------------------------------------------------------------------------
  // Cryogenic tank
  // ---------------------------------------------------------------------------
  const tank = new THREE.Group();
  tank.name = 'Tank_Exterior';
  truck.add(tank);

  const TANK_R = 1.42;
  const TANK_LEN = 7.6;
  const TANK_CX = -1.12;
  const TANK_CY = 3.08;

  const tankGeometry = new THREE.CapsuleGeometry(TANK_R, TANK_LEN, 28, 96);
  tankGeometry.rotateZ(Math.PI / 2);
  const outerTank = new THREE.Mesh(tankGeometry, m.tank);
  outerTank.position.set(TANK_CX, TANK_CY, 0);
  outerTank.castShadow = true;
  outerTank.receiveShadow = true;
  tank.add(outerTank);

  // Saddle mounts
  for (const x of [-4.50, -1.62, 1.60, 3.38]) {
    for (const side of [-1, 1]) {
      rbox(tank, m.chassis, 0.26, 0.68, 0.16, 0.05, x, 1.50, side * 0.68);
    }
    rbox(tank, m.chassis, 0.30, 0.22, 1.55, 0.07, x, 1.48, 0);
  }

  // Polished weld bands
  const ringMaterial = m.tankRing;
  for (const x of [-4.91, -3.72, -0.86, 0.70, 2.68]) {
    torus(tank, ringMaterial, TANK_R + 0.004, 0.018, x, TANK_CY, 0, 'x');
  }
  torus(tank, m.tankGold, TANK_R + 0.004, 0.021, 2.66, TANK_CY, 0, 'x');
  torus(tank, m.tankDark, TANK_R + 0.004, 0.021, -4.94, TANK_CY, 0, 'x');

  // Livery decal surface, mapped on a curved patch of the tank side
  const liveryTexture = makeLiveryTexture(anisotropy);
  const decalMaterials = [];
  const decalGroup = new THREE.Group();
  decalGroup.name = 'Tank_Livery';
  truck.add(decalGroup);

  function createSideDecal(side) {
    const xMin = -4.86;
    const xMax = 2.63;
    const betaMax = 1.13;
    const cols = 60;
    const rows = 22;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const beta = -betaMax + v * betaMax * 2;
      const y = TANK_CY + (TANK_R + 0.016) * Math.sin(beta);
      const z = side * (TANK_R + 0.016) * Math.cos(beta);
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const x = xMin + (xMax - xMin) * u;
        positions.push(x, y, z);
        uvs.push(side > 0 ? u : 1 - u, v);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i;
        const b = a + 1;
        const c = a + cols + 1;
        const d = c + 1;
        if (side > 0) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      map: liveryTexture,
      transparent: true,
      opacity: 1,
      roughness: 0.32,
      metalness: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    decalMaterials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = 2;
    decalGroup.add(mesh);
  }
  createSideDecal(1);
  createSideDecal(-1);

  // Inner vessel — normally hidden by the opaque outer shell, revealed in x-ray mode
  const innerGroup = new THREE.Group();
  innerGroup.name = 'Inner_Vessel_Concept';
  truck.add(innerGroup);
  const innerGeometry = new THREE.CapsuleGeometry(TANK_R * 0.82, TANK_LEN * 0.94, 20, 72);
  innerGeometry.rotateZ(Math.PI / 2);
  const innerMat = new THREE.MeshPhysicalMaterial({
    color: 0x5cc8ca,
    metalness: 0.22,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    emissive: 0x0b5964,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.9,
  });
  const innerTank = new THREE.Mesh(innerGeometry, innerMat);
  innerTank.position.set(TANK_CX, TANK_CY, 0);
  innerTank.castShadow = false;
  innerGroup.add(innerTank);

  const flowMat = new THREE.MeshBasicMaterial({ color: 0xa7fff4, transparent: true, opacity: 0.72, depthWrite: false });
  for (const x of [-2.80, -1.20, 0.42, 1.98]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(TANK_R * 0.842, 0.018, 8, 80), flowMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(x, TANK_CY, 0);
    innerGroup.add(ring);
  }
  // Soft luminous belt inside the inner vessel
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: 0x67e6df, transparent: true, opacity: 0.28, depthWrite: false });
  const coreGlow = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R * 0.30, TANK_R * 0.30, TANK_LEN * 0.72, 28), coreGlowMat);
  coreGlow.rotation.z = Math.PI / 2;
  coreGlow.position.set(TANK_CX, TANK_CY - 0.15, 0);
  innerGroup.add(coreGlow);

  // ---------------------------------------------------------------------------
  // Rear operating station (rear face detail)
  // ---------------------------------------------------------------------------
  const station = new THREE.Group();
  station.name = 'Rear_Operating_Station';
  truck.add(station);

  rbox(station, m.housing, 0.55, 1.50, 2.28, 0.115, -6.43, 2.105, 0);
  rbox(station, m.panel, 0.045, 1.25, 2.04, 0.07, -6.705, 2.10, 0, false);

  // Brushed-metal frame and side handles
  rbox(station, m.anodized, 0.055, 0.07, 2.12, 0.025, -6.725, 2.705, 0);
  rbox(station, m.anodized, 0.055, 0.07, 2.12, 0.025, -6.725, 1.485, 0);
  rbox(station, m.anodized, 0.055, 1.25, 0.07, 0.025, -6.725, 2.10, 1.05);
  rbox(station, m.anodized, 0.055, 1.25, 0.07, 0.025, -6.725, 2.10, -1.05);
  for (const side of [-1, 1]) {
    rbox(station, m.housing, 0.07, 1.30, 0.06, 0.02, -6.455, 2.08, side * 1.135);
    rbox(station, m.steelDark, 0.08, 0.28, 0.06, 0.025, -6.52, 2.05, side * 1.17);
  }

  // Internal pipework, laid out on the rear plane
  const px = -6.746;
  cyl(station, m.steel, 0.057, 0.057, 1.74, 20, px, 1.61, 0, 'z');
  for (const z of [-0.80, 0.80]) sphere(station, m.steel, 0.074, px, 1.61, z, 20);
  for (const z of [-0.62, -0.20, 0.22, 0.63]) {
    cyl(station, m.steel, 0.042, 0.042, 0.55, 18, px, 1.84, z, 'y');
    // Brass valve bonnet
    cyl(station, m.brass, 0.084, 0.084, 0.075, 24, px, 1.91, z, 'y');
    cyl(station, m.brass, 0.061, 0.061, 0.11, 24, px - 0.005, 1.88, z, 'y');
    const wheelColor = z === -0.62 ? m.valveRed : (z === 0.22 ? m.valveTeal : m.valveBlue);
    torus(station, wheelColor, 0.139, 0.031, px - 0.054, 2.14, z, 'x');
    cyl(station, m.steelDark, 0.048, 0.048, 0.075, 18, px - 0.05, 2.14, z, 'x');
    // Three slim spokes
    for (let k = 0; k < 3; k++) {
      const spoke = rbox(station, wheelColor, 0.032, 0.025, 0.205, 0.012, px - 0.072, 2.14, z, false);
      spoke.rotation.x = (k / 3) * Math.PI;
      spoke.position.y = 2.14;
    }
    // Short connecting elbow toward the manifold
    sphere(station, m.steel, 0.061, px, 1.645, z, 20);
  }

  // Two instrument faces
  const gaugeTexture = makeGaugeTexture();
  for (const [z, y] of [[-0.74, 2.49], [0.72, 2.49]]) {
    cyl(station, m.brass, 0.172, 0.172, 0.075, 36, px - 0.014, y, z, 'x');
    torus(station, m.brass, 0.155, 0.026, px - 0.055, y, z, 'x');
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.139, 36),
      new THREE.MeshBasicMaterial({ map: gaugeTexture, toneMapped: false })
    );
    dial.rotation.y = -Math.PI / 2;
    dial.position.set(px - 0.056, y, z);
    station.add(dial);
  }

  // Small status lamp over the station
  rbox(station, m.housing, 0.17, 0.1, 0.61, 0.04, -6.38, 2.885, -0.32);
  cyl(station, m.markerAmber, 0.047, 0.047, 0.11, 20, -6.48, 2.904, -0.50, 'x', false);
  cyl(station, m.markerAmber, 0.047, 0.047, 0.11, 20, -6.48, 2.904, -0.14, 'x', false);
  // Tiny identification plate
  rbox(station, m.anodized, 0.02, 0.10, 0.31, 0.015, px - 0.01, 2.34, -0.43, false);

  // ---------------------------------------------------------------------------
  // Top-mounted twin safety-valve assembly
  // ---------------------------------------------------------------------------
  const valves = new THREE.Group();
  valves.name = 'Safety_Valves';
  truck.add(valves);
  const topY = TANK_CY + TANK_R;
  rbox(valves, m.chassis, 1.48, 0.105, 0.76, 0.045, -3.43, topY + 0.015, 0);
  rbox(valves, m.steelDark, 1.14, 0.075, 0.14, 0.03, -3.43, topY + 0.08, -0.20);

  function addSafetyValve(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, topY + 0.085, z);
    g.scale.setScalar(scale);
    valves.add(g);
    // Mounting nut
    cyl(g, m.brassDark, 0.143, 0.143, 0.105, 6, 0, 0.052, 0);
    cyl(g, m.brass, 0.115, 0.13, 0.06, 32, 0, 0.135, 0);
    // Stem and spring housing
    cyl(g, m.brassDark, 0.083, 0.083, 0.20, 28, 0, 0.25, 0);
    cyl(g, m.brass, 0.118, 0.118, 0.075, 32, 0, 0.29, 0);
    cyl(g, m.brass, 0.118, 0.118, 0.075, 32, 0, 0.37, 0);
    cyl(g, m.brass, 0.102, 0.125, 0.175, 36, 0, 0.49, 0);
    // Rounded cap and spindle
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.108, 28, 16, 0, TAU, 0, Math.PI / 2), m.brassBright);
    dome.position.y = 0.565;
    dome.castShadow = true;
    g.add(dome);
    cyl(g, m.brassDark, 0.052, 0.052, 0.09, 24, 0, 0.695, 0);
    sphere(g, m.brassBright, 0.062, 0, 0.744, 0, 20);
    // Side outlet into the collection manifold
    cyl(g, m.brassDark, 0.064, 0.064, 0.22, 24, 0, 0.52, -0.14, 'z');
    torus(g, m.brassBright, 0.074, 0.021, 0, 0.52, -0.12, 'z');
  }
  addSafetyValve(-3.79, 0.07);
  addSafetyValve(-3.11, 0.07);

  // Combined collection pipe with two elbows and a vent outlet
  tube(valves, m.steel, [
    [-4.13, topY + 0.05, -0.30], [-4.12, topY + 0.20, -0.31], [-4.04, topY + 0.45, -0.31],
    [-3.94, topY + 0.52, -0.31], [-2.92, topY + 0.52, -0.31], [-2.77, topY + 0.56, -0.31],
    [-2.69, topY + 0.71, -0.31], [-2.69, topY + 0.78, -0.31],
  ], 0.078, 80, 10, 0.18);
  // Warm brass selector handwheel between the two valves
  cyl(valves, m.brass, 0.092, 0.092, 0.2, 28, -3.45, topY + 0.24, 0.10, 'y');
  torus(valves, m.accentOrange, 0.105, 0.03, -3.45, topY + 0.35, 0.10, 'z');
  cyl(valves, m.brassDark, 0.052, 0.052, 0.08, 20, -3.45, topY + 0.35, 0.10, 'z');
  tube(valves, m.steelDark, [
    [-3.45, topY + 0.36, 0.10], [-3.42, topY + 0.51, 0.10], [-3.32, topY + 0.59, 0.10],
    [-3.10, topY + 0.59, 0.10], [-2.68, topY + 0.73, -0.30], [-2.67, topY + 1.00, -0.30],
  ], 0.043, 48, 8, 0.22);
  // Flame arrestor cap on vent
  cyl(valves, m.chassis, 0.115, 0.13, 0.22, 28, -2.67, topY + 1.06, -0.30);
  cyl(valves, m.brass, 0.135, 0.135, 0.035, 28, -2.67, topY + 1.185, -0.30);
  cyl(valves, m.chassis, 0.085, 0.11, 0.12, 24, -2.67, topY + 1.27, -0.30);
  torus(valves, m.steelDark, 0.075, 0.023, -2.67, topY + 1.16, -0.30, 'x');

  // A low inspection port on the upper shell adds a little mechanical rhythm
  cyl(valves, m.alloy, 0.30, 0.33, 0.10, 36, 0.88, topY - 0.012, -0.12);
  torus(valves, m.steelDark, 0.31, 0.033, 0.88, topY + 0.042, -0.12, 'x');
  cyl(valves, m.chassis, 0.22, 0.22, 0.05, 32, 0.88, topY + 0.06, -0.12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    cyl(valves, m.alloy, 0.035, 0.035, 0.045, 12, 0.88 + Math.cos(a) * 0.265, topY + 0.07, -0.12 + Math.sin(a) * 0.265);
  }

  // ---------------------------------------------------------------------------
  // Side-mounted boost vaporiser (stylised finned heat exchanger)
  // ---------------------------------------------------------------------------
  const vaporizer = new THREE.Group();
  vaporizer.name = 'Boost_Vaporizer_Concept';
  truck.add(vaporizer);
  const VX = 0.48, VY = 1.38, VZ = 1.37;
  // Longitudinal core
  cyl(vaporizer, m.heatCore, 0.192, 0.192, 1.73, 36, VX, VY, VZ, 'x');
  sphere(vaporizer, m.heatCore, 0.20, VX - 0.87, VY, VZ, 28).scale.set(0.62, 1, 1);
  sphere(vaporizer, m.heatCore, 0.20, VX + 0.87, VY, VZ, 28).scale.set(0.62, 1, 1);
  // Bright aluminium fins
  for (let i = 0; i < 21; i++) {
    const x = VX - 0.78 + i * 0.078;
    cyl(vaporizer, i % 2 === 0 ? m.fin : m.finBright, 0.256, 0.256, 0.031, 36, x, VY, VZ, 'x');
  }
  // End caps and mounting cradle
  for (const dx of [-0.94, 0.94]) {
    cyl(vaporizer, m.cobalt, 0.112, 0.112, 0.12, 28, VX + dx, VY, VZ, 'x');
    torus(vaporizer, m.chrome, 0.12, 0.02, VX + dx, VY, VZ, 'x');
    rbox(vaporizer, m.chassisBlack, 0.095, 0.24, 0.35, 0.038, VX + dx * 0.82, VY - 0.06, VZ - 0.04);
  }
  rbox(vaporizer, m.chassisBlack, 1.18, 0.085, 0.13, 0.035, VX, VY - 0.241, VZ - 0.02);
  rbox(vaporizer, m.chassis, 0.92, 0.16, 0.12, 0.035, VX, VY - 0.325, VZ - 0.05);

  // Curved inlet / outlet lines, kept outside the tank for a readable silhouette
  tube(vaporizer, m.steel, [
    [VX + 1.00, VY, VZ], [VX + 1.13, VY + 0.02, VZ], [VX + 1.22, VY + 0.14, VZ - 0.01],
    [VX + 1.25, VY + 0.37, VZ - 0.07], [VX + 1.23, VY + 0.56, VZ - 0.22],
    [VX + 1.19, VY + 0.67, VZ - 0.39],
  ], 0.055, 36, 9, 0.46);
  tube(vaporizer, m.steel, [
    [VX - 1.00, VY, VZ], [VX - 1.14, VY + 0.015, VZ], [VX - 1.24, VY + 0.125, VZ - 0.01],
    [VX - 1.27, VY + 0.36, VZ - 0.08], [VX - 1.24, VY + 0.56, VZ - 0.23],
    [VX - 1.17, VY + 0.67, VZ - 0.40],
  ], 0.055, 36, 9, 0.46);
  for (const dx of [-1.00, 1.00]) {
    torus(vaporizer, m.brass, 0.071, 0.021, VX + dx, VY, VZ, 'x');
  }
  // Small orange caution tag on the exchanger
  rbox(vaporizer, m.accentOrange, 0.24, 0.07, 0.028, 0.024, VX - 0.30, VY + 0.255, VZ + 0.04, false).rotation.z = -0.035;

  // ---------------------------------------------------------------------------
  // Tractor cab
  // ---------------------------------------------------------------------------
  const cab = new THREE.Group();
  cab.name = 'Tractor_Cab';
  truck.add(cab);

  // Main volumes
  rbox(cab, m.pearl, 2.55, 1.66, 2.36, 0.225, 5.795, 1.935, 0);
  const upper = rbox(cab, m.pearl, 2.20, 1.24, 2.25, 0.405, 5.68, 3.085, 0);
  rbox(cab, m.pearl, 1.62, 0.23, 2.02, 0.112, 5.36, 3.675, 0);
  rbox(cab, m.graphite, 1.05, 0.15, 2.11, 0.07, 5.81, 1.13, 0);

  // Front upper panel framing
  rbox(cab, m.chrome, 0.06, 0.88, 2.015, 0.027, 6.775, 3.16, 0);
  const windshield = rbox(cab, m.glass, 0.06, 0.716, 1.86, 0.028, 6.799, 3.16, 0);
  windshield.rotation.z = -0.045;
  // Glossy roof panel / sun visor accent
  rbox(cab, m.graphite, 1.72, 0.085, 1.84, 0.04, 5.83, 3.755, 0);
  rbox(cab, m.cobalt, 1.35, 0.035, 1.68, 0.017, 5.88, 3.803, 0);

  // Side glazing on both sides
  for (const side of [-1, 1]) {
    const z = side * 1.125;
    rbox(cab, m.graphite, 1.105, 0.755, 0.048, 0.06, 5.965, 3.16, z);
    rbox(cab, m.glass, 1.035, 0.685, 0.056, 0.055, 5.965, 3.16, z + side * 0.012);
    rbox(cab, m.graphite, 0.415, 0.66, 0.047, 0.055, 4.995, 3.17, z);
    rbox(cab, m.glass, 0.355, 0.60, 0.055, 0.047, 4.995, 3.17, z + side * 0.012);

    // Door shut line + flush handle hint
    rbox(cab, m.seam, 0.025, 1.30, 0.034, 0.012, 5.335, 2.47, side * 1.184, false).rotation.z = -0.045;
    rbox(cab, m.seam, 1.22, 0.025, 0.034, 0.012, 5.92, 2.435, side * 1.184, false);
    rbox(cab, m.anodized, 0.285, 0.07, 0.055, 0.03, 5.54, 2.53, side * 1.195);

    // Two-tone lower door accent
    rbox(cab, m.liveryBlue, 1.54, 0.25, 0.036, 0.035, 5.82, 1.985, side * 1.192).rotation.z = -0.031;
    rbox(cab, m.accentOrange, 0.48, 0.046, 0.04, 0.02, 6.33, 2.121, side * 1.19).rotation.z = -0.031;

    // Mirror arms and housings
    rbox(cab, m.graphite, 0.10, 0.065, 0.33, 0.03, 6.57, 3.30, side * 1.24);
    rbox(cab, m.graphite, 0.075, 0.26, 0.08, 0.033, 6.56, 3.18, side * 1.368);
    rbox(cab, m.graphite, 0.20, 0.415, 0.235, 0.074, 6.50, 3.08, side * 1.40);
    rbox(cab, m.glassBlue, 0.155, 0.33, 0.03, 0.05, 6.433, 3.075, side * 1.521, false);

    // Entry step under each door
    rbox(cab, m.anodized, 0.83, 0.068, 0.17, 0.052, 5.86, 0.915, side * 1.275);
    rbox(cab, m.chassisBlack, 0.75, 0.06, 0.1, 0.035, 5.83, 0.985, side * 1.28);

    // Small side repeater lamp
    rbox(cab, m.markerAmber, 0.19, 0.06, 0.035, 0.025, 6.52, 1.87, side * 1.188, false);
  }

  // Roof marker lamps
  for (const z of [-0.71, -0.355, 0, 0.355, 0.71]) {
    const lamp = sphere(cab, m.markerAmber, 0.045, 6.30, 3.733, z, 20);
    lamp.scale.set(1.2, 0.64, 1);
  }
  cyl(cab, m.graphite, 0.05, 0.06, 0.235, 24, 4.60, 3.37, 0.82);

  // Front face: grille, LED lamps and bumper
  rbox(cab, m.graphite, 0.055, 0.43, 1.46, 0.024, 7.075, 2.17, 0);
  for (let i = 0; i < 4; i++) {
    rbox(cab, m.anodized, 0.046, 0.031, 1.22, 0.015, 7.103, 2.035 + i * 0.088, 0, false);
  }
  rbox(cab, m.cobalt, 0.055, 0.065, 0.32, 0.02, 7.106, 2.16, 0, false);

  for (const side of [-1, 1]) {
    rbox(cab, m.graphite, 0.06, 0.28, 0.39, 0.06, 7.032, 1.695, side * 0.78);
    const drl = rbox(cab, m.ledWhite, 0.05, 0.075, 0.282, 0.026, 7.074, 1.765, side * 0.775, false);
    drl.castShadow = false;
    const lamp = rbox(cab, m.ledWarm, 0.048, 0.085, 0.268, 0.022, 7.076, 1.632, side * 0.775, false);
    lamp.castShadow = false;
    const indicator = rbox(cab, m.markerAmber, 0.052, 0.055, 0.095, 0.018, 7.08, 1.63, side * 1.018, false);
    indicator.castShadow = false;
  }

  rbox(cab, m.bumper, 0.285, 0.415, 2.37, 0.125, 7.088, 1.303, 0);
  rbox(cab, m.cobalt, 0.22, 0.07, 1.86, 0.034, 7.206, 1.22, 0, false);
  rbox(cab, m.anodized, 0.16, 0.09, 0.75, 0.04, 7.21, 1.19, 0, false);
  // Front number plate
  const plateTexture = makePlateTexture();
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), new THREE.MeshBasicMaterial({ map: plateTexture, toneMapped: false }));
  plate.rotation.y = Math.PI / 2;
  plate.position.set(7.239, 1.38, 0);
  cab.add(plate);
  rbox(cab, m.graphite, 0.03, 0.185, 0.66, 0.018, 7.231, 1.38, 0);
  // Small cyan tow hook accent
  torus(cab, m.cobalt, 0.057, 0.023, 7.236, 1.17, 0.63, 'x');
  torus(cab, m.cobalt, 0.057, 0.023, 7.236, 1.17, -0.63, 'x');

  // Side badges
  const badgeTex = makeBadgeTexture();
  for (const side of [-1, 1]) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.18), new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, toneMapped: false }));
    badge.position.set(5.00, 2.165, side * 1.205);
    badge.rotation.y = side > 0 ? 0 : Math.PI;
    cab.add(badge);
  }

  // Two small exhaust stacks tucked behind the cab
  for (const side of [-1, 1]) {
    cyl(cab, m.chrome, 0.057, 0.057, 1.48, 24, 4.365, 3.13, side * 0.94);
    cyl(cab, m.graphite, 0.075, 0.075, 0.22, 24, 4.365, 3.88, side * 0.94);
    torus(cab, m.chassis, 0.07, 0.022, 4.365, 3.45, side * 0.94, 'y');
  }

  // Subtle grounding strap near the rear axle
  const groundStrap = tube(chassis, m.rubber, [
    [-4.85, 1.22, 0.78], [-4.90, 1.05, 0.81], [-4.97, 0.82, 0.83], [-5.01, 0.55, 0.85], [-5.07, 0.26, 0.88], [-5.08, 0.08, 0.9],
  ], 0.024, 24, 8, 0.3);
  groundStrap.castShadow = false;

  // ---------------------------------------------------------------------------
  // X-ray transition state
  // ---------------------------------------------------------------------------
  let xrayTarget = 0;
  let xray = 0;
  const update = (dt) => {
    const k = 1 - Math.exp(-dt * 7.5);
    xray += (xrayTarget - xray) * k;
    m.tank.opacity = THREE.MathUtils.lerp(1, 0.135, xray);
    m.tank.depthWrite = xray < 0.36;
    m.tank.clearcoat = THREE.MathUtils.lerp(1, 0.25, xray);
    m.tank.roughness = THREE.MathUtils.lerp(0.225, 0.08, xray);
    for (const material of decalMaterials) material.opacity = 1 - xray;
    decalGroup.visible = xray < 0.98;
    innerMat.opacity = THREE.MathUtils.lerp(0.9, 0.95, xray);
    innerMat.emissiveIntensity = 0.42 + xray * 0.38 + Math.sin(performance.now() * 0.0017) * 0.04 * xray;
    flowMat.opacity = 0.64 + Math.sin(performance.now() * 0.0022) * 0.14;
    innerGroup.scale.setScalar(1);
  };

  return {
    group: truck,
    setXray(value) {
      xrayTarget = value ? 1 : 0;
    },
    update,
    get xrayMix() {
      return xray;
    },
  };
}

// -----------------------------------------------------------------------------
// Materials
// -----------------------------------------------------------------------------
function createMaterials() {
  const physical = (options) => new THREE.MeshPhysicalMaterial(options);
  return {
    tank: physical({ color: 0xd4e2e4, metalness: 0.79, roughness: 0.225, clearcoat: 1, clearcoatRoughness: 0.13, envMapIntensity: 1.24, transparent: true }),
    tankRing: physical({ color: 0xa4bcc2, metalness: 0.95, roughness: 0.19, envMapIntensity: 1.2 }),
    tankGold: physical({ color: 0xe3a258, metalness: 0.72, roughness: 0.25, clearcoat: 0.5, envMapIntensity: 1.15 }),
    tankDark: physical({ color: 0x31515a, metalness: 0.9, roughness: 0.23 }),
    pearl: physical({ color: 0xe6eef0, metalness: 0.34, roughness: 0.245, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 1.12 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x070b0f, roughness: 0.86, metalness: 0.02 }),
    rubberEdge: new THREE.MeshStandardMaterial({ color: 0x172127, roughness: 0.68, metalness: 0.12 }),
    chrome: physical({ color: 0xcbdde1, metalness: 0.97, roughness: 0.17, envMapIntensity: 1.3 }),
    alloy: physical({ color: 0xaec7ce, metalness: 0.94, roughness: 0.2, clearcoat: 0.5, envMapIntensity: 1.2 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x17252c, metalness: 0.76, roughness: 0.34 }),
    chassis: new THREE.MeshStandardMaterial({ color: 0x17303a, metalness: 0.72, roughness: 0.40 }),
    chassisBlack: new THREE.MeshStandardMaterial({ color: 0x091319, metalness: 0.64, roughness: 0.49 }),
    fender: new THREE.MeshStandardMaterial({ color: 0x102029, metalness: 0.60, roughness: 0.38 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x40555d, metalness: 0.88, roughness: 0.31 }),
    anodized: new THREE.MeshStandardMaterial({ color: 0x9fb6bc, metalness: 0.92, roughness: 0.28 }),
    steel: physical({ color: 0xbfd0d3, metalness: 0.94, roughness: 0.21, clearcoat: 0.35 }),
    heatCore: physical({ color: 0xb7cdd0, metalness: 0.82, roughness: 0.23, clearcoat: 0.5 }),
    fin: new THREE.MeshStandardMaterial({ color: 0x94aeb6, metalness: 0.91, roughness: 0.26 }),
    finBright: new THREE.MeshStandardMaterial({ color: 0xd4e2e3, metalness: 0.90, roughness: 0.19 }),
    cobalt: physical({ color: 0x155e88, metalness: 0.66, roughness: 0.24, clearcoat: 0.9 }),
    liveryBlue: new THREE.MeshStandardMaterial({ color: 0x145f86, metalness: 0.52, roughness: 0.29 }),
    accentOrange: new THREE.MeshStandardMaterial({ color: 0xffab57, metalness: 0.35, roughness: 0.35, emissive: 0x4a1f00, emissiveIntensity: 0.25 }),
    bumper: new THREE.MeshStandardMaterial({ color: 0x0d2632, metalness: 0.74, roughness: 0.32 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x7f959b, metalness: 0.7, roughness: 0.36 }),
    glass: physical({ color: 0x071923, metalness: 0.72, roughness: 0.11, clearcoat: 1, clearcoatRoughness: 0.06, emissive: 0x062c3a, emissiveIntensity: 0.36, envMapIntensity: 1.45 }),
    glassBlue: physical({ color: 0x0c2535, metalness: 0.58, roughness: 0.12, clearcoat: 1, emissive: 0x052a36, emissiveIntensity: 0.3 }),
    brass: physical({ color: 0xc28a49, metalness: 0.87, roughness: 0.27, clearcoat: 0.25, envMapIntensity: 1.12 }),
    brassBright: physical({ color: 0xe6b56a, metalness: 0.88, roughness: 0.23, clearcoat: 0.35 }),
    brassDark: new THREE.MeshStandardMaterial({ color: 0x7d5a33, metalness: 0.85, roughness: 0.32 }),
    housing: new THREE.MeshStandardMaterial({ color: 0x122c36, metalness: 0.68, roughness: 0.33 }),
    panel: new THREE.MeshStandardMaterial({ color: 0x06151c, metalness: 0.48, roughness: 0.52 }),
    valveBlue: new THREE.MeshStandardMaterial({ color: 0x208ac0, metalness: 0.52, roughness: 0.30, emissive: 0x05293a, emissiveIntensity: 0.35 }),
    valveTeal: new THREE.MeshStandardMaterial({ color: 0x2cc7b9, metalness: 0.42, roughness: 0.32, emissive: 0x063c38, emissiveIntensity: 0.35 }),
    valveRed: new THREE.MeshStandardMaterial({ color: 0xeb5d43, metalness: 0.42, roughness: 0.32, emissive: 0x4a1207, emissiveIntensity: 0.38 }),
    markerAmber: new THREE.MeshStandardMaterial({ color: 0xffb458, metalness: 0.10, roughness: 0.36, emissive: 0xff7b20, emissiveIntensity: 1.05 }),
    tailLight: new THREE.MeshStandardMaterial({ color: 0xff583b, metalness: 0.1, roughness: 0.28, emissive: 0xff280e, emissiveIntensity: 1.35 }),
    ledWhite: new THREE.MeshStandardMaterial({ color: 0xe6fbff, metalness: 0.05, roughness: 0.25, emissive: 0xc3f4ff, emissiveIntensity: 2.2, toneMapped: false }),
    ledWarm: new THREE.MeshStandardMaterial({ color: 0xfff3de, metalness: 0.05, roughness: 0.25, emissive: 0xffe5bd, emissiveIntensity: 1.65, toneMapped: false }),
    reflectRed: new THREE.MeshStandardMaterial({ color: 0xd52f2a, roughness: 0.32, metalness: 0.12, emissive: 0x4b0806, emissiveIntensity: 0.42 }),
    reflectWhite: new THREE.MeshStandardMaterial({ color: 0xf1f1e7, roughness: 0.38, metalness: 0.08 }),
  };
}

// -----------------------------------------------------------------------------
// Generated textures
// -----------------------------------------------------------------------------
function makeLiveryTexture(anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');

  // Broad blue sweep, front of the tank
  const sweep = ctx.createLinearGradient(1330, 880, 2048, 20);
  sweep.addColorStop(0, '#073958');
  sweep.addColorStop(0.42, '#0c6e8a');
  sweep.addColorStop(0.76, '#119aa3');
  sweep.addColorStop(1, '#64d2c8');
  ctx.beginPath();
  ctx.moveTo(2048, 0);
  ctx.lineTo(2048, 900);
  ctx.lineTo(1315, 900);
  ctx.bezierCurveTo(1412, 782, 1416, 635, 1524, 491);
  ctx.bezierCurveTo(1628, 351, 1776, 128, 2048, 0);
  ctx.closePath();
  ctx.fillStyle = sweep;
  ctx.fill();

  // Amber accent line along the leading edge
  ctx.beginPath();
  ctx.moveTo(1315, 900);
  ctx.bezierCurveTo(1412, 782, 1416, 635, 1524, 491);
  ctx.bezierCurveTo(1628, 351, 1776, 128, 2048, 0);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffb45e';
  ctx.lineWidth = 12;
  ctx.stroke();
  // A quieter echo inside the blue field
  ctx.beginPath();
  ctx.moveTo(1457, 900);
  ctx.bezierCurveTo(1572, 762, 1568, 635, 1684, 491);
  ctx.bezierCurveTo(1778, 373, 1900, 222, 2048, 152);
  ctx.strokeStyle = 'rgba(216, 255, 248, 0.23)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Main wordmark
  ctx.fillStyle = '#0a2733';
  ctx.font = '900 255px "Arial Black", "Segoe UI", sans-serif';
  ctx.fillText('LNG', 118, 512);
  ctx.fillStyle = '#ffab57';
  ctx.fillRect(130, 540, 325, 7);
  ctx.fillStyle = '#1b5260';
  ctx.font = '700 31px Bahnschrift, "Segoe UI", sans-serif';
  ctx.letterSpacing = '7px';
  ctx.fillText('LIQUEFIED NATURAL GAS', 130, 594);
  ctx.letterSpacing = '2px';
  ctx.fillStyle = '#49717a';
  ctx.font = '500 25px Bahnschrift, "Microsoft YaHei", sans-serif';
  ctx.fillText('低温液化天然气  ·  真空绝热运输', 130, 645);

  // Hazard diamond
  ctx.save();
  ctx.translate(154, 159);
  const diamond = (size) => {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size, 0);
    ctx.closePath();
  };
  ctx.fillStyle = '#e84c37';
  diamond(92);
  ctx.fill();
  ctx.strokeStyle = '#fff8e8';
  ctx.lineWidth = 5;
  diamond(78);
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(12, -27, 34, -5, 31, 18);
  ctx.bezierCurveTo(29, 39, 13, 52, -4, 52);
  ctx.bezierCurveTo(-29, 50, -40, 29, -29, 7);
  ctx.bezierCurveTo(-20, -11, -4, -28, 0, -52);
  ctx.fill();
  ctx.fillStyle = '#e84c37';
  ctx.beginPath();
  ctx.moveTo(1, -8);
  ctx.bezierCurveTo(6, 8, 17, 16, 13, 29);
  ctx.bezierCurveTo(9, 40, -11, 43, -16, 26);
  ctx.bezierCurveTo(-20, 13, -3, 4, 1, -8);
  ctx.fill();
  ctx.fillStyle = '#fff8e8';
  ctx.font = '700 24px Bahnschrift, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2.1', 0, 73);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#224b58';
  ctx.font = '700 27px Bahnschrift, "Microsoft YaHei", sans-serif';
  ctx.fillText('易燃气体', 285, 147);
  ctx.fillStyle = '#61838a';
  ctx.font = '600 21px Bahnschrift, "Segoe UI", sans-serif';
  ctx.letterSpacing = '4px';
  ctx.fillText('FLAMMABLE GAS', 285, 181);

  // Temperature statement in the blue field
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(231,255,250,0.96)';
  ctx.font = '700 120px Bahnschrift, "Segoe UI", sans-serif';
  ctx.letterSpacing = '-2px';
  ctx.fillText('−162°C', 1980, 463);
  ctx.fillStyle = 'rgba(220,255,250,0.86)';
  ctx.font = '600 28px Bahnschrift, "Segoe UI", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('CRYOGENIC CARRIER', 1968, 522);
  ctx.fillStyle = '#ffb45e';
  ctx.fillRect(1780, 551, 188, 5);
  ctx.textAlign = 'left';

  // Fine running caption along the lower edge
  ctx.fillStyle = 'rgba(108,141,149,0.68)';
  ctx.font = '600 20px Bahnschrift, "Segoe UI", sans-serif';
  ctx.letterSpacing = '5px';
  ctx.fillText('CONCEPT SERIES   /   CRYO ATLAS   /   01', 132, 713);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

function makeGaugeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#e8eee8';
  ctx.beginPath();
  ctx.arc(128, 128, 123, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#19333c';
  ctx.lineWidth = 3;
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU - Math.PI * 0.5;
    const inner = i % 4 === 0 ? 94 : 102;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
    ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
    ctx.stroke();
  }
  ctx.fillStyle = '#28454f';
  ctx.font = '600 19px Bahnschrift, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MPa', 128, 193);
  ctx.fillText('LNG', 128, 87);
  // Needle
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.92);
  ctx.strokeStyle = '#e55837';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(0, -78);
  ctx.stroke();
  ctx.fillStyle = '#132830';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, TAU);
  ctx.fill();
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d2633';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#bee4e6';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.fillStyle = '#e9f9f6';
  ctx.font = '700 68px Bahnschrift, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LNG · 01', 256, 69);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeBadgeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);
  ctx.fillStyle = '#d8e7e9';
  ctx.font = '900 86px Bahnschrift, "Segoe UI", sans-serif';
  ctx.fillText('ATLAS', 4, 82);
  ctx.fillStyle = '#1a6174';
  ctx.font = '600 24px Bahnschrift, "Segoe UI", sans-serif';
  ctx.letterSpacing = '4px';
  ctx.fillText('LNG TRANSPORT  /  CARRIER', 8, 124);
  ctx.fillStyle = '#ffab57';
  ctx.fillRect(6, 100, 130, 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
