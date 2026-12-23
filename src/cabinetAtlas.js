import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BOX_GROUPS, BOX_PARTS } from './operationBox.js';

/**
 * 教学重建：按参考截图的分区与外观，用浏览器内生成的 PBR 贴图与参数化几何
 * 重绘了一套可逐件阅读的操作箱。它不是从原 Rhino 工程中“找回”的隐藏零件，
 * 也不是任何具体车型的可维修图纸。真实 CAD 外壳仍在场；进入本导览时，原来
 * 无法逐件命名的管阀层仅替换为这套标明“教学重建”的读图层。
 *
 * 本地坐标：x 向右、y 向上、z 朝向观察者。旋转后 local +z 对应 world -x。
 */
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const ORIGIN = { x: -5.32, y: 2.16, z: 0 };
export const CABINET_VIEW_BOUNDS = { x: [-0.72, 0.72], y: [-0.62, 0.62] };

const PART_BY_ID = new Map(BOX_PARTS.map((part, index) => [part.id, { ...part, index }]));
const GLOW = new Map(BOX_PARTS.map((part) => [part.id, BOX_GROUPS.find((g) => g.id === part.group)?.color || '#ffd18a']));

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function makeTexture(kind, anisotropy) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r = rng({ brushed: 11, blue: 23, lavender: 37, red: 41, brass: 53, copper: 59, rubber: 61, hose: 67, liner: 71, yellow: 73 }[kind] || 1);
  const grd = (a, b) => { const q = g.createLinearGradient(0, 0, size, size); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, size, size); };
  if (kind === 'brushed') {
    grd('#bcc7ce', '#8e9da8');
    for (let i = 0; i < 1600; i++) {
      const y = r() * size, x = r() * size, len = 18 + r() * 210;
      g.strokeStyle = r() > 0.48 ? `rgba(235,245,248,${0.025 + r() * 0.13})` : `rgba(25,44,55,${0.02 + r() * 0.10})`;
      g.lineWidth = 0.4 + r() * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 2); g.stroke();
    }
  } else if (kind === 'dark') {
    grd('#43505c', '#242e39');
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? `rgba(215,232,240,${r() * 0.075})` : `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * size, r() * size, 1 + r() * 2.6, 1 + r() * 1.6); }
    for (let i = 0; i < 80; i++) { const y = r() * size; g.fillStyle = `rgba(210,230,238,${r() * 0.055})`; g.fillRect(r() * size, y, 20 + r() * 170, 1); }
  } else if (kind === 'blue') {
    grd('#2277b2', '#144b79');
    for (let i = 0; i < 2400; i++) { g.fillStyle = r() > 0.48 ? `rgba(94,197,255,${r() * 0.13})` : `rgba(3,22,43,${r() * 0.16})`; g.beginPath(); g.arc(r() * size, r() * size, 0.5 + r() * 2.7, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(165,228,255,0.16)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(240 + r() * 40, 220 + r() * 80, 30 + r() * 150, r() * TAU, r() * TAU + 0.25 + r()); g.stroke(); }
  } else if (kind === 'lavender') {
    grd('#c5b8e2', '#8c80ae');
    for (let i = 0; i < 1700; i++) { g.fillStyle = r() > 0.46 ? `rgba(249,244,255,${r() * 0.16})` : `rgba(46,38,78,${r() * 0.12})`; g.beginPath(); g.arc(r() * size, r() * size, 0.7 + r() * 2.3, 0, TAU); g.fill(); }
    for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(250,247,255,${r() * 0.08})`; g.fillRect(0, r() * size, size, 2 + r() * 5); }
  } else if (kind === 'red') {
    grd('#e46150', '#9b2e29');
    for (let i = 0; i < 1800; i++) { g.fillStyle = r() > 0.45 ? `rgba(255,191,155,${r() * 0.14})` : `rgba(53,10,12,${r() * 0.13})`; g.fillRect(r() * size, r() * size, 1 + r() * 3.3, 1 + r() * 2.1); }
  } else if (kind === 'brass' || kind === 'copper') {
    grd(kind === 'brass' ? '#e2bd76' : '#d08f6b', kind === 'brass' ? '#9c6a2e' : '#8c4f3c');
    for (let i = 0; i < 1400; i++) { const y = r() * size; g.fillStyle = r() > 0.5 ? `rgba(255,244,200,${r() * 0.13})` : `rgba(55,28,12,${r() * 0.13})`; g.fillRect(r() * size, y, 12 + r() * 160, 0.5 + r()); }
  } else if (kind === 'rubber') {
    grd('#353a43', '#171a20');
    for (let i = 0; i < 3600; i++) { g.fillStyle = r() > 0.5 ? `rgba(180,192,200,${r() * 0.10})` : `rgba(0,0,0,${r() * 0.2})`; g.beginPath(); g.arc(r() * size, r() * size, 0.6 + r() * 2.6, 0, TAU); g.fill(); }
    for (let i = -size; i < size; i += 32) { g.strokeStyle = 'rgba(130,145,156,0.10)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + size, size); g.stroke(); }
  } else if (kind === 'hose') {
    grd('#596672', '#252e38');
    g.lineWidth = 2.2;
    for (let i = -size; i < size * 2; i += 10) { g.strokeStyle = `rgba(189,210,222,${0.16 + r() * 0.14})`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i - size, size); g.stroke(); g.strokeStyle = `rgba(11,17,25,${0.23 + r() * 0.16})`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + size, size); g.stroke(); }
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(222,239,248,${r() * 0.085})`; g.fillRect(r() * size, r() * size, 1 + r() * 2.2, 1 + r() * 2.2); }
  } else if (kind === 'yellow') {
    grd('#ffd36a', '#c68424');
    for (let i = 0; i < 1300; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,247,185,${r() * 0.15})` : `rgba(95,48,4,${r() * 0.1})`; g.fillRect(r() * size, r() * size, 1 + r() * 4, 1 + r() * 2); }
  } else {
    // 保温/背板：带细颗粒和轻微擦痕的暖灰粉末涂层。
    grd('#56525e', '#353440');
    for (let i = 0; i < 58; i++) { const x = r() * size, y = r() * size, radius = 20 + r() * 80; const q = g.createRadialGradient(x, y, 0, x, y, radius); q.addColorStop(0, r() > 0.5 ? 'rgba(190,170,180,0.065)' : 'rgba(6,10,18,0.09)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - radius, y - radius, radius * 2, radius * 2); }
    for (let i = 0; i < 4200; i++) { g.fillStyle = r() > 0.46 ? `rgba(229,215,216,${r() * 0.065})` : `rgba(5,8,14,${r() * 0.11})`; g.beginPath(); g.arc(r() * size, r() * size, 0.4 + r() * 2, 0, TAU); g.fill(); }
    for (let i = 0; i < 50; i++) { g.strokeStyle = `rgba(224,210,204,${r() * 0.06})`; g.lineWidth = 0.6; g.beginPath(); const x = r() * size, y = r() * size; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 180, y + (r() - 0.5) * 30); g.stroke(); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeGaugeFace(kind, anisotropy) {
  const s = 512; const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  const isPressure = kind === 'gaugePressure';
  g.fillStyle = isPressure ? '#e3ebe6' : '#dfe5eb'; g.fillRect(0, 0, s, s);
  const edge = g.createRadialGradient(220, 200, 40, 256, 256, 260); edge.addColorStop(0, 'rgba(255,255,255,0.75)'); edge.addColorStop(0.72, 'rgba(240,245,239,0.25)'); edge.addColorStop(1, 'rgba(65,80,90,0.34)'); g.fillStyle = edge; g.fillRect(0, 0, s, s);
  g.translate(256, 256);
  // 刻度盘：整圈刻度，仅用于表现仪表形态，不标注真实量程/检定分度。
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU, major = i % 5 === 0;
    g.save(); g.rotate(a); g.strokeStyle = 'rgba(22,40,49,0.9)'; g.lineWidth = major ? 4.6 : 2; g.beginPath(); g.moveTo(0, -218); g.lineTo(0, major ? -188 : -201); g.stroke(); g.restore();
  }
  g.strokeStyle = '#1b303b'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 227, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 235, 0, TAU); g.stroke();
  g.fillStyle = '#1d3038'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 31px "Segoe UI", Arial, sans-serif'; g.fillText(isPressure ? 'PRESSURE' : 'LEVEL', 0, 76);
  g.font = '700 49px "Segoe UI", Arial, sans-serif'; g.fillText(isPressure ? 'MPa' : '%', 0, 130);
  g.font = '500 22px "Segoe UI", Arial, sans-serif'; g.fillStyle = 'rgba(38,58,66,0.72)'; g.fillText('TEACHING DIAL', 0, 168);
  // 少量示例数字，故意不组成可引用的真实量程。
  g.font = '600 27px "Segoe UI", Arial, sans-serif'; g.fillStyle = '#20353f';
  for (let i = 0; i < 12; i++) { const a = (i * 5 / 60) * TAU - Math.PI / 2; g.fillText(String(i), Math.cos(a) * 155 - 6, Math.sin(a) * 155 + 1); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropy; return tex;
}

function makeMaterial(kind, textures, accent = null) {
  const physical = { metalness: 0.82, roughness: 0.3, envMapIntensity: 1.05 };
  const common = { map: textures[kind], ...physical };
  let m;
  switch (kind) {
    case 'steel': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.9, roughness: 0.24 }); break;
    case 'dark': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.68, roughness: 0.4 }); break;
    case 'blue': m = new THREE.MeshPhysicalMaterial({ ...common, metalness: 0.3, roughness: 0.27, clearcoat: 0.72, clearcoatRoughness: 0.17 }); break;
    case 'lavender': m = new THREE.MeshPhysicalMaterial({ ...common, metalness: 0.24, roughness: 0.34, clearcoat: 0.48, clearcoatRoughness: 0.25 }); break;
    case 'red': m = new THREE.MeshPhysicalMaterial({ ...common, metalness: 0.22, roughness: 0.3, clearcoat: 0.58, clearcoatRoughness: 0.2 }); break;
    case 'brass': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.82, roughness: 0.28 }); break;
    case 'copper': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.8, roughness: 0.3 }); break;
    case 'yellow': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.16, roughness: 0.43 }); break;
    case 'rubber': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.05, roughness: 0.68 }); break;
    case 'hose': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.4, roughness: 0.44 }); break;
    case 'liner': m = new THREE.MeshStandardMaterial({ ...common, metalness: 0.18, roughness: 0.58, envMapIntensity: 0.8 }); break;
    case 'gaugePressure':
    case 'gaugeLevel': m = new THREE.MeshStandardMaterial({ map: textures[kind], color: 0xffffff, metalness: 0.05, roughness: 0.4, emissive: 0x1a2529, emissiveIntensity: 0.14 }); break;
    default: m = new THREE.MeshStandardMaterial({ color: 0xc69872, metalness: 0.55, roughness: 0.42 }); break;
  }
  m.name = `atlas-${kind}`;
  if (accent) {
    m.emissive = new THREE.Color(accent);
    m.emissiveIntensity = kind.startsWith('gauge') ? 0.025 : 0;
    m.userData.atlasGlow = true;
    m.userData.baseGlow = m.emissiveIntensity;
  }
  return m;
}

/**
 * @returns {{group: THREE.Group, setFocus: (id: string|null) => void, update: (dt: number) => void, anchors: Record<string, number[]>}}
 */
export function createCabinetAtlas({ anisotropy = 8 } = {}) {
  const textures = {};
  for (const k of ['brushed', 'dark', 'blue', 'lavender', 'red', 'brass', 'copper', 'rubber', 'hose', 'liner', 'yellow']) textures[k] = makeTexture(k, anisotropy);
  textures.gaugePressure = makeGaugeFace('gaugePressure', anisotropy);
  textures.gaugeLevel = makeGaugeFace('gaugeLevel', anisotropy);
  const materialSpec = { steel: 'brushed', dark: 'dark', blue: 'blue', lavender: 'lavender', red: 'red', brass: 'brass', copper: 'copper', yellow: 'yellow', rubber: 'rubber', hose: 'hose', liner: 'liner', gaugePressure: 'gaugePressure', gaugeLevel: 'gaugeLevel' };
  const cache = new Map();
  const tracked = [];
  const entries = new Map();
  for (const part of BOX_PARTS) {
    const group = new THREE.Group(); group.name = `atlas-part-${part.id}`;
    const entry = { group, index: part.index, mats: [] }; entries.set(part.id, entry);
  }
  function materialFor(owner, kind) {
    const key = `${owner}:${kind}`;
    if (cache.has(key)) return cache.get(key);
    const texKey = materialSpec[kind] || kind;
    const accent = owner === 'env' ? null : GLOW.get(owner);
    const m = makeMaterial(texKey, textures, accent);
    m.name = `cabinet-${owner}-${kind}`;
    cache.set(key, m);
    if (owner !== 'env') { entries.get(owner).mats.push(m); tracked.push(m); }
    return m;
  }
  const atlas = new THREE.Group(); atlas.name = 'SERVICE_CABINET_TEACHING_ATLAS_v09';
  atlas.position.set(ORIGIN.x, ORIGIN.y, ORIGIN.z); atlas.rotation.y = -Math.PI / 2; atlas.visible = false;
  for (const entry of entries.values()) atlas.add(entry.group);
  const env = new THREE.Group(); env.name = 'atlas-cabinet-liner'; atlas.add(env);

  function add(owner, geometry, kind, pos = [0, 0, 0], rotation = [0, 0, 0]) {
    const parent = owner === 'env' ? env : entries.get(owner).group;
    if (!parent) throw new Error(`Unknown cabinet part: ${owner}`);
    const mesh = new THREE.Mesh(geometry, materialFor(owner, kind));
    mesh.position.set(...pos); mesh.rotation.set(...rotation);
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.name = `${owner}-${kind}`;
    parent.add(mesh); return mesh;
  }
  function cyl(owner, radius, height, kind, pos = [0, 0, 0], rotation = [0, 0, 0], radial = 24, radiusBottom = radius) {
    return add(owner, new THREE.CylinderGeometry(radius, radiusBottom, height, radial, 1, false), kind, pos, rotation);
  }
  function cylZ(owner, radius, height, kind, pos, radial = 28, radiusFront = radius) {
    // 渐缩用于气喇叭/仪表壳：几何顶部对应局部 +Y，旋转后朝 +z 的一端为 radius。
    return add(owner, new THREE.CylinderGeometry(radiusFront, radius, height, radial, 1, false), kind, pos, [Math.PI / 2, 0, 0]);
  }
  function sphere(owner, radius, kind, pos, scale = [1, 1, 1], segments = 20) {
    const m = add(owner, new THREE.SphereGeometry(radius, segments, Math.max(10, Math.round(segments * 0.65))), kind, pos); m.scale.set(...scale); return m;
  }
  function torusZ(owner, radius, tube, kind, pos) { return add(owner, new THREE.TorusGeometry(radius, tube, 12, 48), kind, pos); }
  function torusY(owner, radius, tube, kind, pos) { return add(owner, new THREE.TorusGeometry(radius, tube, 12, 48), kind, pos, [Math.PI / 2, 0, 0]); }
  function between(owner, a, b, radius, kind, radial = 16) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const dir = vb.clone().sub(va); const len = dir.length();
    const m = add(owner, new THREE.CylinderGeometry(radius, radius, len, radial, 1, false), kind); m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, dir.normalize()); return m;
  }
  function ringAlong(owner, a, b, radius, tube, kind) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const dir = vb.clone().sub(va).normalize();
    const m = add(owner, new THREE.TorusGeometry(radius, tube, 10, 40), kind); m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(FWD, dir); return m;
  }
  function tube(owner, pts, radius, kind, radial = 12, tension = 0.32) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
    const divisions = Math.max(20, Math.ceil(curve.getLength() * 38));
    return add(owner, new THREE.TubeGeometry(curve, divisions, radius, radial, false), kind);
  }
  function box(owner, size, radius, kind, pos, rotation = [0, 0, 0]) {
    const m = add(owner, new RoundedBoxGeometry(size[0], size[1], size[2], 3, radius), kind, pos, rotation); return m;
  }
  function boltCircle(owner, x, y, z, radius, count, kind = 'dark', size = 0.0075) {
    for (let i = 0; i < count; i++) { const a = (i / count) * TAU + 0.18; cylZ(owner, size, 0.014, kind, [x + Math.cos(a) * radius, y + Math.sin(a) * radius, z], 10); }
  }

  // ── Box liner and mechanical mounting details ──────────────────────────────
  const liner = add('env', new RoundedBoxGeometry(1.46, 1.23, 0.06, 5, 0.032), 'liner', [0, 0, -0.025]);
  liner.name = 'atlas-insulated-backliner';
  // A recessed seam and edge pillows break up the large coated surface.
  box('env', [1.37, 0.06, 0.026], 0.012, 'dark', [0, -0.553, 0.012]);
  box('env', [1.37, 0.038, 0.02], 0.01, 'dark', [0, 0.572, 0.012]);
  for (const sx of [-0.68, 0.68]) { box('env', [0.032, 1.09, 0.022], 0.01, 'dark', [sx, 0.005, 0.014]); }
  for (const [x, y] of [[-0.69, -0.57], [0.69, -0.57], [-0.69, 0.58], [0.69, 0.58]]) cylZ('env', 0.019, 0.015, 'brass', [x, y, 0.026], 6);

  // ── 01 断气刹装置：黑色弹簧制动气室、推杆及气口 ───────────────────────────
  const brake = 'brake-device';
  cylZ(brake, 0.079, 0.034, 'dark', [-0.29, 0.46, 0.058], 36);
  cylZ(brake, 0.068, 0.108, 'rubber', [-0.29, 0.46, 0.118], 40);
  for (const z of [0.074, 0.112, 0.164]) cylZ(brake, 0.0705, 0.008, 'dark', [-0.29, 0.46, z], 36);
  cylZ(brake, 0.038, 0.035, 'steel', [-0.29, 0.46, 0.188], 28);
  cylZ(brake, 0.029, 0.012, 'brass', [-0.29, 0.46, 0.211], 8);
  cylZ(brake, 0.008, 0.025, 'steel', [-0.29, 0.46, 0.225], 12);
  tube(brake, [[-0.29, 0.46, 0.06], [-0.215, 0.475, 0.05], [-0.165, 0.46, 0.052], [-0.125, 0.424, 0.052], [-0.13, 0.39, 0.05]], 0.016, 'brass', 12);
  sphere(brake, 0.027, 'steel', [-0.13, 0.39, 0.05], [1, 1, 0.8], 20);
  between(brake, [-0.13, 0.382, 0.05], [-0.12, 0.323, 0.055], 0.017, 'dark', 16);
  cylZ(brake, 0.028, 0.018, 'brass', [-0.29, 0.46, 0.238], 8);
  boltCircle(brake, -0.29, 0.46, 0.078, 0.058, 6, 'brass', 0.005);

  // ── Gauge dials: separate instrument meshes with procedural dial textures ───
  function gauge(id, x, y, z, radius, faceKind, needleAngle) {
    cylZ(id, radius * 1.06, 0.072, 'dark', [x, y, z - 0.044], 44);
    cylZ(id, radius * 1.005, 0.038, 'steel', [x, y, z - 0.005], 52);
    torusZ(id, radius * 0.965, radius * 0.075, 'brass', [x, y, z + 0.018]);
    torusZ(id, radius * 0.87, radius * 0.022, 'dark', [x, y, z + 0.020]);
    const face = add(id, new THREE.CircleGeometry(radius * 0.85, 56), faceKind, [x, y, z + 0.0195]);
    face.name = `${id}-textured-dial`;
    // Pivoting needle: black shaft plus contrasting tip, a static teaching pose.
    const pivot = new THREE.Group(); pivot.position.set(x, y, z + 0.0235); pivot.rotation.z = needleAngle; entries.get(id).group.add(pivot);
    const needle = new THREE.Mesh(new RoundedBoxGeometry(radius * 0.69, 0.006, 0.0035, 2, 0.0015), materialFor(id, 'dark')); needle.position.x = radius * 0.25; pivot.add(needle);
    const tail = new THREE.Mesh(new RoundedBoxGeometry(radius * 0.16, 0.007, 0.004, 2, 0.0015), materialFor(id, 'red')); tail.position.x = -radius * 0.07; pivot.add(tail);
    cylZ(id, radius * 0.09, 0.014, 'brass', [x, y, z + 0.028], 18);
    boltCircle(id, x, y, z - 0.032, radius * 1.145, 6, 'dark', 0.0055);
  }
  gauge('pressure-gauge', 0.095, 0.405, 0.183, 0.074, 'gaugePressure', -0.72);
  gauge('level-gauge', 0.29, 0.405, 0.183, 0.074, 'gaugeLevel', 0.43);

  // ── 02 其余附属管路：细管、取压支路、联络线、黄铜接头与回折管 ────────────
  const aux = 'aux-pipes';
  // Blackened instrument capillaries: squared routing with brass union nuts.
  tube(aux, [[0.095, 0.34, 0.104], [0.095, 0.286, 0.092], [0.04, 0.255, 0.076], [-0.055, 0.255, 0.072], [-0.08, 0.242, 0.072], [-0.08, 0.187, 0.07], [-0.08, 0.16, 0.07]], 0.009, 'dark', 12, 0.2);
  between(aux, [-0.085, 0.16, 0.083], [-0.085, 0.158, 0.071], 0.018, 'brass', 12);
  tube(aux, [[0.29, 0.34, 0.106], [0.29, 0.285, 0.092], [0.345, 0.257, 0.075], [0.365, 0.195, 0.072], [0.365, 0.175, 0.071]], 0.0085, 'dark', 12, 0.25);
  between(aux, [0.365, 0.174, 0.083], [0.365, 0.174, 0.071], 0.017, 'brass', 12);
  // Additional squiggly instrument/u-tube runs in the upper middle.
  tube(aux, [[-0.17, 0.245, 0.069], [-0.17, 0.19, 0.071], [-0.115, 0.185, 0.07], [-0.112, 0.278, 0.073], [-0.04, 0.278, 0.076], [-0.04, 0.198, 0.073], [0.015, 0.198, 0.07], [0.015, 0.145, 0.068]], 0.0075, 'dark', 12, 0.2);
  for (const [x, y] of [[-0.17, 0.245], [-0.04, 0.198], [0.015, 0.145], [-0.08, 0.19]]) cylinderUnion(aux, x, y);
  function cylinderUnion(id, x, y, z = 0.075) { between(id, [x, y - 0.015, z], [x, y + 0.015, z], 0.015, 'brass', 10); }
  // Yellow signal / pilot lines (color is an authored teaching cue, not a standard).
  tube(aux, [[0.19, 0.37, 0.07], [0.19, 0.285, 0.07], [0.22, 0.225, 0.073], [0.286, 0.162, 0.071], [0.3, 0.10, 0.068]], 0.0065, 'yellow', 10);
  tube(aux, [[-0.02, 0.145, 0.07], [0.02, 0.12, 0.071], [0.105, 0.12, 0.074], [0.105, 0.03, 0.074], [0.145, -0.02, 0.067]], 0.0065, 'yellow', 10);
  // Brass manifold blocks and small copper returns.
  box(aux, [0.062, 0.042, 0.054], 0.012, 'brass', [-0.17, 0.302, 0.066]);
  box(aux, [0.052, 0.037, 0.043], 0.01, 'brass', [0.365, 0.115, 0.068]);
  tube(aux, [[-0.17, 0.311, 0.069], [-0.19, 0.33, 0.067], [-0.22, 0.31, 0.065], [-0.24, 0.295, 0.062]], 0.011, 'copper', 10);
  // Bottom equalising / drain lines between the three flanged trains.
  tube(aux, [[-0.48, -0.49, 0.105], [-0.41, -0.49, 0.085], [-0.265, -0.495, 0.079], [-0.108, -0.49, 0.085], [0.06, -0.487, 0.081], [0.221, -0.49, 0.083], [0.375, -0.49, 0.082], [0.46, -0.455, 0.075]], 0.015, 'steel', 12, 0.25);
  for (const x of [-0.285, 0.05, 0.365]) { between(aux, [x, -0.49, 0.066], [x, -0.49, 0.096], 0.021, 'brass', 12); }
  tube(aux, [[-0.38, -0.42, 0.055], [-0.38, -0.37, 0.056], [-0.33, -0.355, 0.06], [-0.33, -0.29, 0.07], [-0.27, -0.258, 0.073], [-0.235, -0.205, 0.075]], 0.010, 'copper', 10, 0.28);
  tube(aux, [[0.10, -0.43, 0.055], [0.10, -0.385, 0.058], [0.16, -0.365, 0.06], [0.16, -0.30, 0.067], [0.22, -0.26, 0.07]], 0.009, 'dark', 10, 0.26);
  // Heavy U-shaped return / gas loop along right wall; part of the auxiliary pipework group.
  tube(aux, [[0.405, -0.46, 0.052], [0.425, -0.40, 0.05], [0.425, -0.28, 0.052], [0.425, -0.10, 0.052], [0.43, 0.10, 0.054], [0.445, 0.185, 0.058], [0.49, 0.22, 0.062], [0.54, 0.225, 0.06], [0.58, 0.25, 0.06]], 0.025, 'steel', 16, 0.35);
  tube(aux, [[0.66, -0.455, 0.048], [0.66, -0.35, 0.05], [0.66, -0.14, 0.056], [0.653, 0.06, 0.056], [0.617, 0.20, 0.06], [0.62, 0.265, 0.064], [0.655, 0.305, 0.072], [0.692, 0.33, 0.076]], 0.018, 'steel', 14, 0.32);
  for (const [x, y, z, r] of [[0.425, -0.33, 0.052, 0.031], [0.425, 0.03, 0.053, 0.031], [0.66, -0.36, 0.051, 0.023], [0.58, 0.26, 0.06, 0.029]]) { sphere(aux, r, 'steel', [x, y, z], [1, 1.15, 0.9], 16); }
  // Thin dark tie rods / clips at the panel top corners.
  for (const x of [-0.635, 0.635]) between(aux, [x, -0.485, 0.021], [x, 0.485, 0.021], 0.008, 'dark', 10);

  // ── Vacuum valve: horizontal isolating valve on the bent vacuum line ───────
  const vacuum = 'vacuum-valve';
  const vacPts = [[-0.635, 0.246, 0.061], [-0.61, 0.236, 0.061], [-0.57, 0.226, 0.062], [-0.51, 0.244, 0.061], [-0.44, 0.253, 0.062], [-0.37, 0.243, 0.062], [-0.31, 0.212, 0.063], [-0.295, 0.177, 0.064]];
  tube(vacuum, vacPts, 0.031, 'steel', 18, 0.34);
  between(vacuum, [-0.455, 0.24, 0.062], [-0.452, 0.244, 0.062], 0.012, 'dark', 10);
  sphere(vacuum, 0.058, 'steel', [-0.443, 0.249, 0.074], [1.3, 0.9, 1], 24);
  cylZ(vacuum, 0.047, 0.06, 'dark', [-0.443, 0.249, 0.127], 28);
  torusZ(vacuum, 0.048, 0.009, 'brass', [-0.443, 0.249, 0.159]);
  cylZ(vacuum, 0.026, 0.06, 'steel', [-0.443, 0.249, 0.19], 20);
  // Side lever handle and its small pivot.
  cylZ(vacuum, 0.019, 0.045, 'dark', [-0.392, 0.274, 0.145], 20);
  between(vacuum, [-0.388, 0.279, 0.152], [-0.335, 0.30, 0.164], 0.011, 'rubber', 14);
  sphere(vacuum, 0.017, 'red', [-0.33, 0.302, 0.165], [1, 1, 0.8], 16);
  // Long J shaped routing at left edge back to bottom manifold (vacuum measurement branch).
  tube(vacuum, [[-0.615, 0.238, 0.062], [-0.648, 0.198, 0.062], [-0.65, 0.12, 0.062], [-0.646, 0.055, 0.062], [-0.606, 0.016, 0.062], [-0.558, 0.018, 0.062], [-0.543, 0.054, 0.062], [-0.545, 0.1, 0.063]], 0.025, 'steel', 16, 0.3);
  torusZ(vacuum, 0.033, 0.009, 'dark', [-0.61, 0.233, 0.061]);
  // A top blank flange on the short left-hand riser as in the reference silhouette.
  cyl(vacuum, 0.047, 0.017, 'steel', [-0.646, 0.15, 0.062], [0, 0, 0], 24);
  cyl(vacuum, 0.036, 0.025, 'dark', [-0.646, 0.168, 0.062], [0, 0, 0], 22);
  boltCircle(vacuum, -0.646, 0.138, 0.065, 0.032, 6, 'dark', 0.005);

  // ── Vent valve: small manual valve at upper right feeding the vent branch ─
  const vent = 'vent-valve';
  sphere(vent, 0.043, 'brass', [0.58, 0.305, 0.108], [1.05, 0.9, 1], 24);
  between(vent, [0.58, 0.305, 0.10], [0.58, 0.342, 0.16], 0.023, 'brass', 18);
  box(vent, [0.077, 0.046, 0.05], 0.012, 'dark', [0.53, 0.308, 0.105]);
  between(vent, [0.497, 0.308, 0.105], [0.41, 0.295, 0.088], 0.023, 'steel', 16);
  torusZ(vent, 0.030, 0.009, 'brass', [0.5, 0.308, 0.108]);
  tube(vent, [[0.618, 0.326, 0.085], [0.653, 0.335, 0.08], [0.688, 0.342, 0.08]], 0.019, 'steel', 14, 0.3);
  torusZ(vent, 0.024, 0.007, 'brass', [0.683, 0.342, 0.08]);
  addHandwheel(vent, 0.58, 0.385, 0.197, 0.046, 'blue', 0.3);

  // ── Safety set: stainless twin relief valves on a true T-shaped manifold ───
  const safety = 'threeway-safety';
  between(safety, [0.355, 0.09, 0.093], [0.525, 0.09, 0.093], 0.024, 'steel', 18);
  tube(safety, [[0.525, 0.09, 0.093], [0.55, 0.095, 0.09], [0.565, 0.12, 0.088], [0.565, 0.166, 0.084]], 0.023, 'steel', 16, 0.3);
  sphere(safety, 0.038, 'brass', [0.462, 0.102, 0.104], [1.25, 0.95, 1], 24);
  for (const x of [0.414, 0.478]) {
    between(safety, [x, 0.10, 0.104], [x, 0.162, 0.105], 0.027, 'steel', 20);
    cyl(safety, 0.035, 0.025, 'brass', [x, 0.176, 0.105], [0, 0, 0], 6);
    cyl(safety, 0.027, 0.044, 'lavender', [x, 0.208, 0.105], [0, 0, 0], 24);
    cyl(safety, 0.025, 0.014, 'red', [x, 0.235, 0.105], [0, 0, 0], 24);
    torusZ(safety, 0.031, 0.008, 'brass', [x, 0.147, 0.107]);
  }
  between(safety, [0.448, 0.101, 0.104], [0.448, 0.131, 0.103], 0.022, 'brass', 18);
  torusZ(safety, 0.029, 0.008, 'brass', [0.478, 0.151, 0.106]);

  // ── Pneumatic emergency cut-off pilot / actuator block (lower right) ──────
  const cutoff = 'pneumatic-cutoff';
  box(cutoff, [0.2, 0.088, 0.11], 0.022, 'brass', [0.56, -0.302, 0.195]);
  box(cutoff, [0.172, 0.025, 0.106], 0.011, 'dark', [0.56, -0.346, 0.201]);
  for (const x of [0.526, 0.59]) {
    cyl(x === 0.526 ? cutoff : cutoff, 0.031, 0.04, 'steel', [x, -0.29, 0.237], [0, 0, 0], 20);
    cyl(cutoff, 0.027, 0.092, 'red', [x, -0.265, 0.279], [0, 0, Math.PI / 2], 24);
    cylZ(cutoff, 0.026, 0.017, 'red', [x, -0.265, 0.325], 28, 0.024);
    torusZ(cutoff, 0.024, 0.005, 'dark', [x, -0.265, 0.334]);
    between(cutoff, [x, -0.32, 0.222], [x, -0.352, 0.22], 0.019, 'steel', 16);
    cylZ(cutoff, 0.014, 0.016, 'dark', [x, -0.265, 0.345], 10);
  }
  sphere(cutoff, 0.034, 'dark', [0.56, -0.31, 0.13], [1.6, 0.8, 1], 22);
  // Yellow pilot hoses feeding the actuator pilots.
  tube(cutoff, [[0.49, -0.297, 0.2], [0.43, -0.30, 0.16], [0.36, -0.30, 0.12], [0.29, -0.245, 0.12], [0.268, -0.188, 0.14]], 0.0095, 'yellow', 10, 0.38);
  tube(cutoff, [[0.52, -0.277, 0.21], [0.435, -0.255, 0.17], [0.33, -0.246, 0.13], [0.13, -0.248, 0.125], [0.02, -0.252, 0.13], [-0.04, -0.235, 0.14]], 0.0085, 'yellow', 10, 0.4);
  tube(cutoff, [[0.605, -0.28, 0.21], [0.647, -0.245, 0.18], [0.655, -0.19, 0.13], [0.624, -0.145, 0.1]], 0.008, 'dark', 10, 0.34);
  for (const x of [0.59, 0.635]) { cylZ(cutoff, 0.008, 0.012, 'red', [x, -0.253, 0.313], 10); }

  // ── 3 process trains: each has a large bolted flexible coupling, a body and handwheel ──
  function coupling(id, x, y = -0.448, z = 0.312, r = 0.105) {
    cylZ(id, r * 0.82, 0.205, 'hose', [x, y, z - 0.155], 40);
    for (const dz of [-0.235, -0.197, -0.159, -0.121, -0.083]) torusZ(id, r * 0.827, 0.0065, 'dark', [x, y, z + dz]);
    cylZ(id, r, 0.077, 'steel', [x, y, z], 48);
    cylZ(id, r * 0.88, 0.015, 'dark', [x, y, z + 0.041], 48);
    torusZ(id, r * 0.89, 0.009, 'steel', [x, y, z + 0.046]);
    cylZ(id, r * 0.67, 0.018, 'steel', [x, y, z + 0.054], 44);
    torusZ(id, r * 0.67, 0.006, 'dark', [x, y, z + 0.064]);
    cylZ(id, r * 0.14, 0.01, 'brass', [x, y, z + 0.067], 20);
    boltCircle(id, x, y, z + 0.054, r * 0.775, 8, 'dark', 0.009);
  }
  function addHandwheel(id, x, y, z, r, kind = 'blue', phase = 0) {
    torusZ(id, r, r * 0.205, kind, [x, y, z]);
    // Rounded-looking grip beads along the rim.
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; sphere(id, r * 0.072, kind, [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [1, 1, 1.3], 10); }
    for (let i = 0; i < 4; i++) { const a = phase + i * Math.PI / 2; between(id, [x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.24, z - 0.002], [x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93, z - 0.002], r * 0.115, kind, 12); }
    torusZ(id, r * 0.27, r * 0.115, kind === 'blue' ? 'blue' : kind, [x, y, z]);
    cylZ(id, r * 0.2, r * 0.52, 'steel', [x, y, z + 0.004], 20);
    cylZ(id, r * 0.065, r * 0.6, 'dark', [x, y, z + 0.013], 12);
  }
  function valveBody(id, x, y, z, radius = 0.05) {
    // Forged body, bonnet and welded collars — all real primitives with UVs/maps.
    sphere(id, radius, 'dark', [x, y, z], [1.08, 1.1, 0.9], 28);
    cyl(id, radius * 0.72, 0.016, 'steel', [x, y + radius * 0.83, z], [0, 0, 0], 24);
    cyl(id, radius * 0.72, 0.016, 'steel', [x, y - radius * 0.83, z], [0, 0, 0], 24);
    torusY(id, radius * 0.65, radius * 0.095, 'brass', [x, y + radius * 0.84, z]);
    torusY(id, radius * 0.65, radius * 0.095, 'brass', [x, y - radius * 0.84, z]);
  }

  // 09 Liquid line (left): big bolted coupling → cast body → blue gate handwheel.
  const liquid = 'liquid-manifold';
  coupling(liquid, -0.48);
  tube(liquid, [[-0.48, -0.46, 0.252], [-0.48, -0.42, 0.112], [-0.48, -0.365, 0.098], [-0.48, -0.24, 0.095], [-0.48, -0.185, 0.112]], 0.030, 'steel', 18, 0.38);
  valveBody(liquid, -0.48, -0.157, 0.142, 0.061);
  torusY(liquid, 0.047, 0.009, 'brass', [-0.48, -0.103, 0.144]);
  between(liquid, [-0.48, -0.102, 0.146], [-0.48, -0.065, 0.244], 0.025, 'steel', 18);
  cyl(liquid, 0.045, 0.025, 'dark', [-0.48, -0.083, 0.232], [0, 0, 0], 24);
  addHandwheel(liquid, -0.48, -0.028, 0.322, 0.083, 'blue', 0.22);
  // A small drain/purge branch with blue mini-wheel.
  tube(liquid, [[-0.392, -0.346, 0.084], [-0.324, -0.342, 0.08], [-0.32, -0.245, 0.079], [-0.322, -0.066, 0.08], [-0.35, -0.02, 0.083], [-0.418, -0.014, 0.086], [-0.444, -0.035, 0.095]], 0.017, 'steel', 14, 0.38);
  sphere(liquid, 0.031, 'dark', [-0.32, -0.125, 0.105], [1, 1.25, 0.9], 20);
  between(liquid, [-0.32, -0.109, 0.112], [-0.32, -0.077, 0.186], 0.015, 'steel', 14);
  addHandwheel(liquid, -0.32, -0.09, 0.214, 0.047, 'blue', 0.5);
  // Additional small blue handwheel at far left, belonging to the same liquid manifold branch.
  tube(liquid, [[-0.48, -0.26, 0.07], [-0.57, -0.27, 0.07], [-0.605, -0.245, 0.073], [-0.605, -0.175, 0.075]], 0.019, 'steel', 14, 0.35);
  sphere(liquid, 0.032, 'dark', [-0.605, -0.165, 0.104], [1, 1.1, 0.9], 20);
  between(liquid, [-0.605, -0.148, 0.11], [-0.605, -0.112, 0.178], 0.015, 'steel', 16);
  addHandwheel(liquid, -0.605, -0.105, 0.218, 0.047, 'blue', 0.2);
  // Identification band on the liquid main (edge for reading, not a standard colour code).
  torusZ(liquid, 0.031, 0.005, 'blue', [-0.48, -0.396, 0.091]);

  // 10 Boost line (centre): booted actuator with lavender head and blue cap.
  const boost = 'boost-manifold';
  coupling(boost, -0.105);
  tube(boost, [[-0.105, -0.46, 0.252], [-0.105, -0.416, 0.112], [-0.105, -0.366, 0.097], [-0.105, -0.25, 0.094], [-0.105, -0.205, 0.115]], 0.031, 'steel', 18, 0.37);
  valveBody(boost, -0.105, -0.174, 0.145, 0.063);
  // Tall lavender-domed actuator housing with ribs.
  cyl(boost, 0.075, 0.08, 'lavender', [-0.105, -0.101, 0.144], [0, 0, 0], 32);
  sphere(boost, 0.074, 'lavender', [-0.105, -0.061, 0.144], [1, 0.46, 1], 32);
  for (const y of [-0.138, -0.119, -0.1, -0.081]) torusY(boost, 0.075, 0.0065, 'lavender', [-0.105, y, 0.144]);
  torusY(boost, 0.068, 0.009, 'steel', [-0.105, -0.058, 0.145]);
  // A small blue cap/handwheel on top; stem connects to upper side.
  between(boost, [-0.105, -0.048, 0.144], [-0.105, -0.014, 0.247], 0.020, 'steel', 16);
  addHandwheel(boost, -0.105, -0.024, 0.31, 0.058, 'blue', 0.12);
  // Brass equalising bypass with tiny in-line valve on the left of the actuator.
  tube(boost, [[-0.186, -0.37, 0.078], [-0.211, -0.33, 0.078], [-0.214, -0.18, 0.081], [-0.197, -0.127, 0.086], [-0.145, -0.104, 0.086], [-0.105, -0.086, 0.09]], 0.0125, 'brass', 12, 0.37);
  sphere(boost, 0.023, 'brass', [-0.213, -0.244, 0.102], [1.1, 1.4, 1], 18);
  between(boost, [-0.213, -0.235, 0.107], [-0.213, -0.218, 0.153], 0.011, 'brass', 12);
  addHandwheel(boost, -0.213, -0.211, 0.168, 0.032, 'brass', 0.4);
  torusZ(boost, 0.032, 0.005, 'lavender', [-0.105, -0.38, 0.095]);

  // 11 Gas line (right): violet-domed control head, blue handwheel and U-return.
  const gas = 'gas-manifold';
  coupling(gas, 0.225);
  tube(gas, [[0.225, -0.46, 0.252], [0.225, -0.417, 0.112], [0.225, -0.366, 0.097], [0.225, -0.25, 0.094], [0.225, -0.205, 0.113]], 0.031, 'steel', 18, 0.37);
  valveBody(gas, 0.225, -0.172, 0.145, 0.063);
  cyl(gas, 0.069, 0.071, 'lavender', [0.225, -0.104, 0.146], [0, 0, 0], 32);
  sphere(gas, 0.068, 'lavender', [0.225, -0.068, 0.146], [1, 0.46, 1], 32);
  for (const y of [-0.139, -0.12, -0.101, -0.082]) torusY(gas, 0.069, 0.006, 'lavender', [0.225, y, 0.146]);
  torusY(gas, 0.062, 0.009, 'steel', [0.225, -0.065, 0.147]);
  between(gas, [0.225, -0.055, 0.146], [0.225, -0.018, 0.238], 0.020, 'steel', 16);
  addHandwheel(gas, 0.225, -0.027, 0.302, 0.058, 'blue', 0.15);
  // Gas-side outlet isolation handwheel (far right, lower).
  tube(gas, [[0.396, -0.458, 0.242], [0.396, -0.418, 0.111], [0.397, -0.355, 0.09], [0.398, -0.26, 0.09], [0.399, -0.18, 0.094], [0.402, -0.136, 0.11]], 0.028, 'steel', 18, 0.36);
  sphere(gas, 0.045, 'dark', [0.402, -0.126, 0.14], [1, 1.1, 0.9], 24);
  between(gas, [0.402, -0.11, 0.145], [0.402, -0.076, 0.229], 0.019, 'steel', 16);
  addHandwheel(gas, 0.402, -0.075, 0.282, 0.056, 'blue', 0.29);
  torusZ(gas, 0.032, 0.005, 'aqua' in textures ? 'aqua' : 'blue', [0.225, -0.377, 0.097]);

  // Pin anchors are authored directly in normalised world space in operationBox.js.
  const anchors = {};
  for (const part of BOX_PARTS) anchors[part.id] = new THREE.Vector3(...part.anchor);

  let focus = null; let last = 0;
  function setFocus(id) { focus = entries.has(id) ? id : null; }
  function update(dt = 0.016) {
    const step = Math.min(0.08, Math.max(0, dt || 0.016));
    last += step;
    for (const [id, entry] of entries) {
      const on = id === focus;
      const target = on ? 0.27 + Math.sin(last * 3.2) * 0.055 : 0.012;
      for (const m of entry.mats) {
        const base = m.userData.baseGlow ?? 0;
        m.emissiveIntensity += (Math.max(base, target) - m.emissiveIntensity) * (1 - Math.exp(-step * 9));
      }
    }
  }
  return {
    group: atlas,
    anchors,
    setFocus,
    setVisible(value) { atlas.visible = Boolean(value); if (!value) focus = null; },
    update,
    get focus() { return focus; },
    materials: Object.fromEntries([...cache].map(([k, v]) => [k, v])),
  };
}
