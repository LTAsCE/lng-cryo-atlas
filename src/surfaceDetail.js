import * as THREE from 'three';

/**
 * Procedural studio finishes for the reference CAD truck.
 *
 * The supplied Rhino export contains geometry and normals only. Rather than
 * shipping photographs or borrowed scans, the small maps below are generated
 * deterministically in the browser: orange-peel paint, drawn satin metal,
 * cast rubber, and fine enamel. They are tileable, linear data maps used as
 * roughness / normal inputs for the physical materials in cadTruck.js.
 */

const TAU = Math.PI * 2;

function hash(x, y, seed) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }

/** Periodic 2-D value noise, sampled on a unit square. */
function noise(u, v, cellsX, cellsY, seed) {
  const x = u * cellsX;
  const y = v * cellsY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const wrap = (n, m) => ((n % m) + m) % m;
  const a = hash(wrap(x0, cellsX), wrap(y0, cellsY), seed);
  const b = hash(wrap(x0 + 1, cellsX), wrap(y0, cellsY), seed);
  const c = hash(wrap(x0, cellsX), wrap(y0 + 1, cellsY), seed);
  const d = hash(wrap(x0 + 1, cellsX), wrap(y0 + 1, cellsY), seed);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, fx), THREE.MathUtils.lerp(c, d, fx), fy);
}

function fbm(u, v, { cx, cy, octaves, seed, gain = 0.5 }) {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(u, v, cx * 2 ** i, cy * 2 ** i, seed + i * 17);
    norm += amp;
    amp *= gain;
  }
  return sum / norm;
}

const HEIGHT_FIELDS = {
  // Automotive clearcoat: broad undulation + tiny orange-peel pucker.
  paint(u, v) {
    const broad = fbm(u, v, { cx: 3, cy: 3, octaves: 3, seed: 11, gain: 0.45 });
    const peel = fbm(u, v, { cx: 26, cy: 26, octaves: 2, seed: 41, gain: 0.38 });
    return broad * 0.48 + peel * 0.52;
  },
  // Satin drawn metal: tiny grooves follow u, with gentle tooling streaks.
  brushed(u, v) {
    const grooves = fbm(u, v, { cx: 1, cy: 112, octaves: 2, seed: 73, gain: 0.45 });
    const haze = fbm(u, v, { cx: 5, cy: 9, octaves: 2, seed: 9, gain: 0.5 });
    return grooves * 0.76 + haze * 0.24;
  },
  // Vulcanised rubber: pebbled, slightly porous surface.
  rubber(u, v) {
    const pebble = fbm(u, v, { cx: 30, cy: 30, octaves: 3, seed: 111, gain: 0.54 });
    const pores = fbm(u, v, { cx: 68, cy: 68, octaves: 2, seed: 203, gain: 0.46 });
    return pebble * 0.6 + pores * 0.4;
  },
  // Industrial chassis enamel: sparse dry spray and micro dents.
  enamel(u, v) {
    const mottled = fbm(u, v, { cx: 7, cy: 7, octaves: 3, seed: 157, gain: 0.48 });
    const dust = fbm(u, v, { cx: 48, cy: 48, octaves: 2, seed: 97, gain: 0.5 });
    return mottled * 0.64 + dust * 0.36;
  },
};

const ROUGHNESS_FIELDS = {
  paint(u, v, h) {
    return 0.68 + 0.28 * h + 0.035 * Math.sin(u * TAU * 3 + v * TAU * 2);
  },
  brushed(u, v, h) {
    return 0.6 + 0.36 * h + 0.04 * Math.sin(v * TAU * 9);
  },
  rubber(u, v, h) {
    return 0.68 + 0.32 * h;
  },
  enamel(u, v, h) {
    return 0.66 + 0.32 * h;
  },
};

const STYLES = {
  paint: { size: 256, seed: 19, normalStrength: 1.65, roughnessContrast: 0.62, repeat: [3, 6] },
  brushed: { size: 256, seed: 47, normalStrength: 1.35, roughnessContrast: 0.58, repeat: [1, 1] },
  rubber: { size: 256, seed: 71, normalStrength: 2.2, roughnessContrast: 0.68, repeat: [1, 1] },
  enamel: { size: 256, seed: 103, normalStrength: 1.15, roughnessContrast: 0.5, repeat: [1, 1] },
};

function makeFinishMap(styleName, anisotropy) {
  const style = STYLES[styleName];
  const { size, seed, normalStrength } = style;
  const height = new Float32Array(size * size);
  const heightField = HEIGHT_FIELDS[styleName];
  const roughField = ROUGHNESS_FIELDS[styleName];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      height[y * size + x] = heightField((x + seed) / size, (y + seed * 0.5) / size);
    }
  }

  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const l = height[y * size + ((x - 1 + size) % size)];
      const r = height[y * size + ((x + 1) % size)];
      const u = height[((y - 1 + size) % size) * size + x];
      const d = height[((y + 1) % size) * size + x];
      const nx = -(r - l) * normalStrength;
      const ny = -(d - u) * normalStrength;
      const inv = 1 / Math.hypot(nx, ny, 1);
      normalData[i * 4] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normalData[i * 4 + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normalData[i * 4 + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      normalData[i * 4 + 3] = 255;
      const rough = THREE.MathUtils.clamp(roughField((x + seed) / size, (y + seed * 0.5) / size, height[i]), 0, 1);
      const value = Math.round((0.5 + rough * style.roughnessContrast * 0.5) * 255);
      roughData[i * 4] = roughData[i * 4 + 1] = roughData[i * 4 + 2] = value;
      roughData[i * 4 + 3] = 255;
    }
  }

  const makeTexture = (data, colorSpace) => {
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    return texture;
  };
  const normalMap = makeTexture(normalData, THREE.NoColorSpace);
  const roughnessMap = makeTexture(roughData, THREE.NoColorSpace);
  normalMap.repeat.set(...style.repeat);
  roughnessMap.repeat.set(...style.repeat);
  return { normalMap, roughnessMap };
}

/**
 * Give the UV-less CAD render meshes a compact world-space surface parameterisation.
 * The tank uses a cylindrical unwrap (U around the girth, V along the length);
 * the remaining parts use a dominant-axis box projection. These coordinates
 * only drive micro-normal / roughness breakup, never the silhouette.
 */
function attachSurfaceUvs(root) {
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (!node.isMesh) return;
    const geometry = node.geometry;
    const pos = geometry.attributes.position;
    const nor = geometry.attributes.normal;
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    normalMatrix.getNormalMatrix(node.matrixWorld);
    const isTank = /^cad-tank(?:_|\d|$)/.test(node.name) || node.name === 'cad-tank';
    for (let i = 0; i < pos.count; i++) {
      position.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld);
      normal.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize();
      let u;
      let v;
      if (isTank) {
        const theta = Math.atan2(position.z + 0.03, position.y - 2.32);
        u = theta / TAU + 0.5;
        v = (position.x + 5) / 14.5;
      } else {
        const ax = Math.abs(normal.x);
        const ay = Math.abs(normal.y);
        const az = Math.abs(normal.z);
        if (ax >= ay && ax >= az) {
          u = position.z * 0.7;
          v = position.y * 0.7;
        } else if (ay >= az) {
          u = position.x * 0.7;
          v = position.z * 0.7;
        } else {
          u = position.x * 0.7;
          v = position.y * 0.7;
        }
      }
      uv[i * 2] = u;
      uv[i * 2 + 1] = v;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  });
}

/**
 * Create the maps once per page; attach the right pair to each physical material.
 * Texture objects are cloned per material so each finish keeps its own repeat.
 */
export function applyStudioFinishes(materials, { anisotropy = 8 } = {}) {
  const sets = {};
  for (const name of Object.keys(STYLES)) sets[name] = makeFinishMap(name, anisotropy);

  const assign = (material, style, normalScale, roughnessBase = 1) => {
    if (!material || !sets[style]) return;
    material.normalMap = sets[style].normalMap.clone();
    material.normalMap.needsUpdate = true;
    material.normalMap.repeat.copy(sets[style].normalMap.repeat);
    material.roughnessMap = sets[style].roughnessMap.clone();
    material.roughnessMap.needsUpdate = true;
    material.roughnessMap.repeat.copy(sets[style].roughnessMap.repeat);
    material.normalScale = new THREE.Vector2(normalScale, normalScale);
    material.roughness = roughnessBase;
    material.needsUpdate = true;
  };

  // Keep the relief at a photographic micro-scale. The maps carry the broad
  // contrast; these low normal scales only break up highlights at close range
  // and avoid the “corrugated metal” look a strong normal map gives a low-poly
  // reference mesh.
  // Large panels stay map-free in close-up views: their faceted CAD normals
  // make per-pixel roughness look like ribs rather than a real paint finish.
    assign(materials.cadWheel, 'brushed', 0.07, 0.57);
  assign(materials.cadFitting, 'brushed', 0.052, 0.43);
  assign(materials.cadRearPipe, 'brushed', 0.036, 0.31);
  assign(materials.cadRubber, 'rubber', 0.13, 1.0);
  assign(materials.cadGraphite, 'enamel', 0.06, 0.59);
  assign(materials.cadGlass, 'paint', 0.012, 0.11);
}

export { attachSurfaceUvs };
