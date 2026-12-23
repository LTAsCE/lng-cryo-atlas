import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import referenceModelUrl from './assets/lng-reference-truck.glb?url';
import serviceCabinetUrl from './assets/lng-service-cabinet.glb?url';
import { createDetailRig } from './detailRig.js';
import { createCabinetAtlas } from './cabinetAtlas.js';
import { applyStudioFinishes, attachSurfaceUvs } from './surfaceDetail.js';

/**
 * Reference CAD truck for the LNG field atlas.
 *
 * The source is the user-supplied `lng带后部管道.3dm` Rhino model. Its embedded
 * render meshes were grouped by layer, simplified and exported to the GLB in
 * src/assets by `.work/bl_build_web_truck.py`. The original CAD file is never
 * modified. Material names in the GLB are resolved to a small art-directed PBR
 * palette here, so visual polish can change without rebuilding geometry.
 */
const TARGET_LENGTH = 13.7;
const DISPLAY_CENTER_X = 0.92;
const DISPLAY_CENTER_Z = 0.0;
const GROUND_Y = 0.018;
const XRAY_DEPTH_ORDER = ['cad-tank-internals', 'cad-baffles'];
// The lightweight overview GLB keeps the whole vehicle responsive. Its rear
// cabinet was heavily simplified, so the genuine rear layers are streamed from
// the Rhino render-mesh cache as a second, high-detail assembly.
const LOW_DETAIL_REAR = new Set(['cad-rear-trim', 'cad-rear-pipework', 'cad-rear-internals', 'cad-instruments']);
// “只看当前系统”：分组直接取自参考 GLB 的真实节点，不生成任何替代几何。
// 罐体/内件保留罐顶的法兰附件作空间参照；行走机构保留车架与车轮。
const SOLO_SETS = {
  tank: new Set(['cad-tank', 'cad-fittings', 'cad-baffles', 'cad-tank-internals']),
  station: new Set(['cad-rear-trim', 'cad-rear-pipework', 'cad-rear-internals', 'cad-instruments']),
  valves: new Set(['cad-tank', 'cad-fittings']),
  internals: new Set(['cad-tank', 'cad-fittings', 'cad-baffles', 'cad-tank-internals']),
  cab: new Set(['cad-chassis_2', 'cad-chassis_5']),
  wheels: new Set(['cad-chassis_1', 'cad-chassis_3', 'cad-chassis_4']),
};

const hexColor = (value) => new THREE.Color(value);

export async function createCadTruck({ anisotropy = 8 } = {}) {
  const loader = new GLTFLoader();
  const [gltf, rearDetailGltf] = await Promise.all([
    loader.loadAsync(referenceModelUrl),
    loader.loadAsync(serviceCabinetUrl),
  ]);
  const root = gltf.scene;
  root.name = 'LNG_REFERENCE_CAD_TRUCK';

  // The source model faces -X. Flip it so the cab sits on the right in the
  // same three-quarter direction as the atlas's original hero composition.
  root.rotation.y = Math.PI;
  root.updateMatrixWorld(true);

  // Normalise arbitrary CAD units to the exhibition's roughly 14 m world size.
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  const scale = TARGET_LENGTH / size.x;
  root.scale.multiplyScalar(scale);
  root.updateMatrixWorld(true);
  box.setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  root.position.x += DISPLAY_CENTER_X - center.x;
  root.position.y += GROUND_Y - box.min.y;
  root.position.z += DISPLAY_CENTER_Z - center.z;
  root.updateMatrixWorld(true);
  box.setFromObject(root);
  size = box.getSize(new THREE.Vector3());

  const materials = createCadMaterials();
  // The CAD export has normals but no UVs or image textures. Generate subtle
  // tileable PBR maps in-browser and give each solid its own surface grain.
  applyStudioFinishes(materials, { anisotropy });
  attachSurfaceUvs(root);
  // An additive, original "720 tour" finish layer: orange/white tank livery and
  // a colour-coded service panel. Kept as a sibling of the transformed CAD
  // root because the rig is authored directly in the normalised world frame.
  const detailRig = createDetailRig({ anisotropy });
  const displayGroup = new THREE.Group();
  displayGroup.name = 'LNG_REFERENCE_TRUCK_DISPLAY';
  const rearDetailGroup = rearDetailGltf.scene;
  rearDetailGroup.name = 'REFERENCE_CAD_REAR_CABINET_HIGH_DETAIL';
  // v0.9: the genuine high-detail rear assembly remains available for reference,
  // while the guided cabinet view uses a labelled, PBR-textured reconstruction
  // based on the 720 tour. It is clearly identified as a teaching atlas.
  const cabinetAtlas = createCabinetAtlas({ anisotropy });
  displayGroup.add(root, detailRig.group, rearDetailGroup, cabinetAtlas.group);
  const innerParts = [];
  const meshes = [];
  const rearDetailMeshes = [];

  root.traverse((node) => {
    if (!node.isMesh) return;
    if (LOW_DETAIL_REAR.has(node.name)) {
      // Hide the low-detail stand-in; the genuine high-detail nodes below are
      // the only rear-cabinet meshes rendered and the only ones included in
      // per-system isolation.
      node.visible = false;
      return;
    }
    meshes.push(node);
    node.castShadow = true;
    node.receiveShadow = true;
    node.frustumCulled = false;
    const sourceName = String(node.material?.name || '').replace(/\.\d+$/, '');
    // The chassis alloy primitive is mostly wheel hubs. Give it a quieter,
    // darker finish so reduced triangles read as mechanical detail instead of
    // bright chrome shards in the x-ray close-up.
    // The real rear pipework gets its own brighter stainless finish so it reads
    // separately from the softer alloy cabinet shell around it.
    const material = node.name === 'cad-rear-trim'
      ? materials.cadRearShell
      : node.name === 'cad-rear-pipework'
        ? materials.cadRearPipe
      : ((sourceName === 'cadAlloy' && node.name === 'cad-chassis_4')
        ? materials.cadWheel
        : (materials[sourceName] || materials.cadGraphite));
    node.material = material;
    if (XRAY_DEPTH_ORDER.includes(node.name)) {
      node.receiveShadow = false;
      node.renderOrder = 3;
      innerParts.push({ mesh: node, material });
    }
  });

  // The dedicated rear GLB is authored directly in normalised world space and
  // uses one material per genuine Rhino layer group. No new cabinet geometry is
  // fabricated here: every triangle comes from the supplied CAD render cache.
  rearDetailGroup.traverse((node) => {
    if (!node.isMesh) return;
    const material = materials[node.material?.name] || materials.cadGraphite;
    node.material = material;
    node.castShadow = true;
    node.receiveShadow = false;
    node.frustumCulled = false;
    meshes.push(node);
    rearDetailMeshes.push(node);
  });

  // Explicitly remember the hand-off for inspection in devtools.
  const counts = { meshes: meshes.length, triangles: 0 };
  for (const mesh of meshes) {
    const g = mesh.geometry;
    counts.triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
  }

  const tankMaterial = materials.cadTank;
  const tankDay = {
    color: tankMaterial.color.clone(),
    roughness: tankMaterial.roughness,
    metalness: tankMaterial.metalness,
    clearcoat: tankMaterial.clearcoat,
  };
  const xrayColor = hexColor(0x8edbe3);
  for (const entry of innerParts) entry.mesh.visible = false;

  let xray = 0;
  let xrayTarget = 0;
  let lastTime = 0;
  let solo = null;
  // The real rear cabinet is recessed, so its interior falls into shadow under
  // the studio key light. A soft warm inspection light is faded in only while
  // that genuine sub-assembly is the isolated teaching subject.
  const stationLight = new THREE.PointLight(0xffe4c4, 0, 4.5, 1.65);
  stationLight.position.set(-6.48, 2.42, 0.42);
  displayGroup.add(stationLight);
  let stationLightMix = 0;
  const update = (dt = 0.016) => {
    const frameDt = Math.max(0, Math.min(dt || 0.016, 0.08));
    lastTime += frameDt;
    xray += (xrayTarget - xray) * (1 - Math.exp(-frameDt * 7.5));
    const m = xray;

    // Printed graphics belong to the outer shell and disappear as it becomes
    // a glassy inspection cutaway. The additive rear panel stays put.
    const allowed = solo ? SOLO_SETS[solo] : null;
    const liveryPartOfSolo = !solo || solo === 'tank' || solo === 'valves' || solo === 'internals';
    stationLightMix += ((solo === 'station' ? 1 : 0) - stationLightMix) * (1 - Math.exp(-frameDt * 6.5));
    stationLight.intensity = stationLightMix * 0.95;
    detailRig.liveryMaterial.opacity = THREE.MathUtils.clamp(1 - m * 4.8, 0, 1);
    detailRig.liveryMaterial.visible = m < 0.22 && liveryPartOfSolo;

    // Fade the real CAD shell to a glassy cyan x-ray film, revealing only the
    // internals that were actually present in the supplied mesh.
    tankMaterial.opacity = THREE.MathUtils.lerp(1, 0.115, m);
    tankMaterial.depthWrite = m < 0.2;
    tankMaterial.color.copy(tankDay.color).lerp(xrayColor, m * 0.76);
    tankMaterial.metalness = THREE.MathUtils.lerp(tankDay.metalness, 0.34, m);
    tankMaterial.roughness = THREE.MathUtils.lerp(tankDay.roughness, 0.12, m);
    tankMaterial.clearcoat = THREE.MathUtils.lerp(tankDay.clearcoat, 0.3, m);
    tankMaterial.envMapIntensity = THREE.MathUtils.lerp(tankDay.envMapIntensity, 1.75, m);
    const showInside = m > 0.025;
    for (const mesh of meshes) {
      const inSolo = !allowed || allowed.has(mesh.name);
      if (XRAY_DEPTH_ORDER.includes(mesh.name)) {
        mesh.visible = inSolo && showInside;
      } else {
        mesh.visible = inSolo;
      }
    }
    const showAtlas = solo === 'station';
    for (const mesh of rearDetailMeshes) mesh.visible = !showAtlas;
    cabinetAtlas.setVisible(showAtlas);
    if (showAtlas) cabinetAtlas.update(frameDt);
    for (const entry of innerParts) {
      if (entry.mesh.visible) {
        const glow = 0.46 + 0.28 * m + Math.sin(lastTime * 1.7) * 0.055;
        entry.material.emissiveIntensity = glow;
        entry.material.opacity = 0.72 + m * 0.23;
      }
    }
  };

  // GLTFLoader may share one material between meshes; that is intentional for
  // the tank so the fade is perfectly uniform across every shell island.
  for (const key of ['cadRubber', 'cadAlloy', 'cadGraphite']) {
    materials[key].envMapIntensity = 1.05;
  }

  return {
    group: displayGroup,
    meshes,
    counts,
    bounds: box,
    size,
    scale,
    materials,
    detailRig,
    cabinetAtlas,
    setSolo(value) { solo = value && SOLO_SETS[value] ? value : null; update(0.016); },
    get solo() { return solo; },
    setXray(value) { xrayTarget = value ? 1 : 0; },
    update,
    get xrayMix() { return xray; },
  };
}

function createCadMaterials() {
  const physical = (options) => {
    const material = new THREE.MeshPhysicalMaterial(options);
    material.envMapIntensity = options.envMapIntensity ?? 1.1;
    return material;
  };
  return {
    cadTank: physical({
      color: 0xb6c8cd, metalness: 0.86, roughness: 0.235,
      clearcoat: 0.88, clearcoatRoughness: 0.16, envMapIntensity: 1.16,
      transparent: true, opacity: 1,
    }),
    cadPearl: physical({
      color: 0x92a8af, metalness: 0.52, roughness: 0.335,
      clearcoat: 0.48, clearcoatRoughness: 0.2, envMapIntensity: 0.9,
    }),
    cadGraphite: physical({
      color: 0x172a31, metalness: 0.42, roughness: 0.56, envMapIntensity: 0.88,
    }),
    cadRubber: new THREE.MeshStandardMaterial({
      color: 0x0a0c10, metalness: 0.02, roughness: 0.98,
    }),
    cadAlloy: physical({
      color: 0x8da2a7, metalness: 0.9, roughness: 0.48,
      clearcoat: 0.18, clearcoatRoughness: 0.27, envMapIntensity: 1.12,
    }),
    cadWheel: physical({
      color: 0x526469, metalness: 0.78, roughness: 0.54,
      clearcoat: 0.14, clearcoatRoughness: 0.32, envMapIntensity: 0.86,
    }),
    cadGlass: physical({
      color: 0x071d27, metalness: 0.02, roughness: 0.105,
      clearcoat: 1, clearcoatRoughness: 0.055, envMapIntensity: 1.9,
      ior: 1.52, specularIntensity: 1,
    }),
    cadFitting: physical({
      color: 0x8c9da1, metalness: 0.93, roughness: 0.4,
      clearcoat: 0.2, clearcoatRoughness: 0.24, envMapIntensity: 1.1,
    }),
    cadRearPipe: physical({
      color: 0x138fb3, metalness: 0.40, roughness: 0.40,
      emissive: 0x063e52, emissiveIntensity: 0.42,
      clearcoat: 0.22, clearcoatRoughness: 0.27, envMapIntensity: 1.0,
    }),
    cadRearShell: physical({
      color: 0x68929c, metalness: 0.40, roughness: 0.44,
      emissive: 0x0b252d, emissiveIntensity: 0.14,
      clearcoat: 0.22, clearcoatRoughness: 0.27, envMapIntensity: 0.92,
    }),
    cadGauge: physical({
      color: 0xf2b93b, metalness: 0.40, roughness: 0.36,
      emissive: 0x704804, emissiveIntensity: 0.50, envMapIntensity: 1.0,
    }),
    cadBrass: physical({
      color: 0xd9792d, metalness: 0.40, roughness: 0.38,
      emissive: 0x6b2607, emissiveIntensity: 0.55, envMapIntensity: 1.0,
    }),
    cadPipe: physical({
      color: 0x75c5d9, metalness: 0.72, roughness: 0.22,
      emissive: 0x0b3648, emissiveIntensity: 0.45, envMapIntensity: 1.25,
      transparent: true, opacity: 1,
    }),
    cadBaffle: physical({
      color: 0x4ba0bc, metalness: 0.62, roughness: 0.28,
      emissive: 0x07283d, emissiveIntensity: 0.45, envMapIntensity: 1.2,
      transparent: true, opacity: 1,
    }),
  };
}
