import './styles.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCadTruck } from './cadTruck.js';
import { HOME_VIEW, HOTSPOTS } from './data.js';
import './guides.js';
import { BOX_GROUPS, BOX_PARTS, BOX_READING_TIPS } from './operationBox.js';
import './v05.css';
import './v06.css';
import './v09.css';

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;

const $ = (selector) => document.querySelector(selector);
const experience = $('#experience');
const host = $('#scene');
const loader = $('#loader');
const loaderText = $('#loaderText');
const loaderBar = $('#loaderBar');
const detail = $('#detail');
const chipsHost = $('#deviceChips');
const markersHost = $('#markers');
const activeNumber = $('#activeNumber');
const xrayToggle = $('#xrayToggle');
const xrayState = $('#xrayState');
const modeChip = $('#modeChip');
const spinToggle = $('#spinToggle');
const resetViewButton = $('#resetView');
const backHome = $('#backHome');

const state = {
  selected: null,
  xray: false,
  autoXray: false,
  spinning: false,
  dragging: false,
  ready: false,
  valvePart: null,
};

let renderer;
let scene;
let camera;
let truck;
let motes;
let clock;
let valveLayer;
let reducedMotion = false;
let stageVisible = true;

const markerElements = new Map();
const chipElements = new Map();
const markerData = new Map();
const partElements = new Map();
const BOX_COLORS = Object.fromEntries(BOX_GROUPS.map((group) => [group.id, group.color]));

// Camera, orbit and transition state ----------------------------------------
const orbit = {
  theta: 0,
  phi: 1.2,
  radius: 23,
  target: new THREE.Vector3(),
  lensShift: 0,
};
const transition = {
  active: false,
  elapsed: 0,
  duration: 1.2,
  from: null,
  to: null,
};
const velocity = { theta: 0, phi: 0 };
const pointers = new Map();
let lastPinchDistance = 0;
let elapsedTime = 0;
const tmpVec = new THREE.Vector3();
const anchorVec = new THREE.Vector3();
const viewVec = new THREE.Vector3();
const normalVec = new THREE.Vector3();

// Per-hotspot facing normals: used to hide labels when they rotate out of view
const facingNormals = {
  tank: [0, 0.12, 1],
  station: [-1, 0.08, 0],
  valves: [0, 0.76, 0.65],
  internals: [0, -0.05, 1],
  cab: [0.38, 0.3, 0.89],
  wheels: [0, 0.05, 1],
};

function setLoader(progress, text) {
  loaderBar.style.width = `${progress}%`;
  if (text) loaderText.textContent = text;
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function showError(error) {
  console.error('[CRYO ATLAS]', error);
  loader.classList.add('is-done');
  const box = $('#appError');
  box.hidden = false;
  const message = $('#appErrorText');
  if (error && /webgl/i.test(String(error.message))) {
    message.textContent = '当前浏览器未能创建 WebGL 2 图形环境。请改用新版 Edge / Chrome，并检查浏览器设置中的硬件加速。';
  }
}

// -----------------------------------------------------------------------------
// UI construction
// -----------------------------------------------------------------------------
function buildInterface() {
  HOTSPOTS.forEach((item) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.id = item.id;
    chip.style.setProperty('--chip', item.accent);
    chip.setAttribute('aria-pressed', 'false');
    chip.setAttribute('aria-label', `${item.number} ${item.title}`);
    chip.innerHTML = `<span class="chip__num">${item.number}</span><span>${item.short}</span>`;
    chip.addEventListener('click', () => selectHotspot(item.id));
    chipsHost.appendChild(chip);
    chipElements.set(item.id, chip);

    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = `marker${item.id === 'cab' ? ' marker--flip' : ''}`;
    marker.dataset.id = item.id;
    marker.style.setProperty('--marker-accent', item.accent);
    marker.setAttribute('aria-label', `${item.number} ${item.title}，查看说明`);
    marker.setAttribute('aria-pressed', 'false');
    marker.setAttribute('aria-hidden', 'true');
    marker.tabIndex = -1;
    marker.innerHTML = `<span class="marker__dot">${item.number}</span><span class="marker__label"><i></i>${item.short}</span>`;
    marker.addEventListener('click', () => selectHotspot(item.id));
    markersHost.appendChild(marker);
    markerElements.set(item.id, marker);
    markerData.set(item.id, {
      anchor: new THREE.Vector3(...item.anchor),
      normal: new THREE.Vector3(...(facingNormals[item.id] || [0, 0, 1])).normalize(),
    });
  });

  valveLayer = document.createElement('div');
  valveLayer.className = 'valve-layer';
  valveLayer.id = 'valveLayer';
  valveLayer.setAttribute('aria-label', '操作箱管阀仪表 —— 点击名称查看作用');
  experience.insertBefore(valveLayer, markersHost);
  BOX_PARTS.forEach((part, index) => {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = `vpin vpin--${part.slot}`;
    pin.dataset.part = part.id;
    pin.style.setProperty('--pin', BOX_COLORS[part.group]);
    pin.setAttribute('aria-label', `${part.name}，${part.cue}。${part.role}`);
    pin.setAttribute('aria-pressed', 'false');
    pin.innerHTML = `<span class="vpin__dot" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span class="vpin__label">${part.name}</span>`;
    pin.addEventListener('click', () => focusBoxPart(part.id, { from: 'pin' }));
    valveLayer.appendChild(pin);
    partElements.set(part.id, { el: pin, anchor: new THREE.Vector3(...part.anchor) });
  });
}

function operationBoxMarkup(item) {
  const groups = BOX_GROUPS.map((group) => {
    const rows = BOX_PARTS.filter((part) => part.group === group.id)
      .map((part) => {
        const n = BOX_PARTS.indexOf(part) + 1;
        return `<button class="valve-row" type="button" data-part="${part.id}" aria-pressed="false" style="--pin:${BOX_COLORS[group.id]}">
          <span class="valve-row__index">${String(n).padStart(2, '0')}</span>
          <span class="valve-row__body">
            <span class="valve-row__head"><b>${part.name}</b><em>${part.cue}</em></span>
            <span class="valve-row__role">${part.role}</span>
            <small>${part.note}</small>
          </span>
        </button>`;
      }).join('');
    return `<section class="valve-group" style="--pin:${BOX_COLORS[group.id]}">
      <header class="valve-group__head"><b>${group.label}</b><span>${group.hint}</span></header>
      ${rows}
    </section>`;
  }).join('');
  const tips = BOX_READING_TIPS.map(([title, text]) => `<div class="valve-term"><dt>${title}</dt><dd>${text}</dd></div>`).join('');
  return `
    <div class="detail__top opbox__top">
      <div class="detail__id"><span class="detail__num">${item.number}</span><span class="detail__section">${item.section}</span></div>
      <div class="opbox__tools">
        <button class="opbox__back" type="button" aria-label="关闭操作箱精读并返回整车">← 返回整车全景</button>
        <button class="detail__close" type="button" aria-label="关闭装置说明并返回全景">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 3.2l9.6 9.6M12.8 3.2l-9.6 9.6"/></svg>
        </button>
      </div>
    </div>
    <div class="opbox__eyebrow">${item.en}</div>
    <h2 class="detail__title opbox__title">${item.title}</h2>
    <p class="detail__summary opbox__summary">${item.summary}</p>
    <div class="opbox__guide">
      <span class="opbox__guide-dot" aria-hidden="true"></span>
      <span><b>自由观察</b> 在左侧模型上拖动可绕箱体旋转，滚轮或双指捏合可缩放；点击模型编号或右侧条目可同步查看。十一项均按 720 云操作箱图逐件重建，名称和作用用于教学识读，不是实车位号。</span>
    </div>
    <div class="opbox__current" aria-live="polite"><span>当前查看</span><b id="currentValveName">—</b></div>
    <div class="valve-list">${groups}</div>
    <section class="valve-glossary valve-reference" aria-label="操作箱逐件读图方法">
      <h3>读图速查 <small>先认管路，再辨阀件与仪表</small></h3>
      <p class="valve-reference__note">操作箱是多种系统的汇合处：底盘气路、真空绝热、仪表、安全附件与三大工艺管路并排出现。按名称与作用理解，不凭位置推断开关位。</p>
      <dl>${tips}</dl>
    </section>
    <p class="opbox__boundary">教学声明：本页依据 720 云操作箱截图重建外观和分组，内胆、阀件、管线和仪表是带程序贴图的可交互教学模型，不是车规零件图；阀门颜色为识读色，不是通用安全色标。图中不提供流向、整定压力、开闭顺序或处置步骤，真实设备请核对有效说明书、铭牌与现场标识。</p>
    <div class="detail__foot"><span><i></i>参考 720 云 · 操作箱教学重建</span><span>CRYO ATLAS / ${item.number}</span></div>`;
}

function applyValveHighlight({ scrollRow = false, from = 'row' } = {}) {
  const activeId = state.valvePart;
  partElements.forEach(({ el }, id) => {
    const active = id === activeId;
    el.classList.toggle('is-current', active);
    el.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  let activeRow = null;
  detail.querySelectorAll('.valve-row').forEach((row) => {
    const active = row.dataset.part === activeId;
    row.classList.toggle('is-current', active);
    row.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (active) activeRow = row;
  });
  const part = BOX_PARTS.find((entry) => entry.id === activeId);
  const current = detail.querySelector('#currentValveName');
  if (current) current.textContent = part ? `${part.name} · ${part.cue}` : '请选择一个管阀件';
  truck?.cabinetAtlas?.setFocus(activeId);
  if (scrollRow && activeRow && from === 'pin') activeRow.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
}

function focusBoxPart(id, { from = 'row' } = {}) {
  if (!BOX_PARTS.some((entry) => entry.id === id)) return;
  state.valvePart = id;
  applyValveHighlight({ scrollRow: from === 'pin', from });
}

function detailMarkup(item) {
  if (item.operationBox) return operationBoxMarkup(item);
  const facts = item.facts
    .map((fact) => `<div class="detail__fact"><strong>${fact.value}</strong><span>${fact.label}</span></div>`)
    .join('');
  const palette = item.palette
    ? `<div class="detail__palette" aria-label="模型配色图例">
        <span class="detail__palette-label">调色索引 · 展示用，不代表通用色标</span>
        ${item.palette
          .map((entry) => `<span class="detail__swatch"><i style="--dot:${entry.color}"></i>${entry.name} · ${entry.note}</span>`)
          .join('')}
      </div>`
    : '';
  return `
    <div class="detail__top">
      <div class="detail__id">
        <span class="detail__num">${item.number}</span>
        <span class="detail__section">${item.section}</span>
      </div>
      <button class="detail__close" type="button" aria-label="关闭装置说明并返回全景">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 3.2l9.6 9.6M12.8 3.2l-9.6 9.6"/></svg>
      </button>
    </div>
    <h2 class="detail__title">${item.title}</h2>
    <div class="detail__en">${item.en}</div>
    <p class="detail__summary">${item.summary}</p>
    <div class="detail__facts">${facts}</div>
    ${palette}
    <div class="detail__tip">
      <span class="detail__tip-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M2.7 12s3.5-6 9.3-6 9.3 6 9.3 6-3.5 6-9.3 6-9.3-6-9.3-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>
      </span>
      <div>
        <span class="detail__tip-label">观察提示 · LOOK CLOSER</span>
        <p>${item.tip}</p>
      </div>
    </div>
    <div class="detail__note">
      <span class="detail__note-tag">MODEL NOTE</span>
      <p>${item.modelNote}</p>
    </div>
    <div class="detail__foot">
      <span><i></i>参考网格 · 教学示意</span>
      <span>CRYO ATLAS / ${item.number}</span>
    </div>
  `;
}

function selectHotspot(id) {
  const item = HOTSPOTS.find((entry) => entry.id === id);
  if (!item || !state.ready) return;
  if (state.selected === id) return;
  state.selected = id;
  state.spinning = false;
  syncSpinButton();
  truck.setSolo(id);
  if (item.xrayOnly) {
    if (!state.xray) {
      state.autoXray = true;
      setXray(true);
    }
  } else if (state.autoXray) {
    state.autoXray = false;
    setXray(false);
  }

  experience.classList.add('has-focus');
  detail.innerHTML = detailMarkup(item);
  detail.style.setProperty('--accent', item.accent);
  detail.classList.toggle('operation-detail', Boolean(item.operationBox));
  detail.classList.add('is-open');
  detail.setAttribute('aria-hidden', 'false');
  detail.classList.remove('is-refreshing');
  // Restart the small content entrance animation
  void detail.offsetWidth;
  detail.classList.add('is-refreshing');
  const closeButton = detail.querySelector('.detail__close');
  if (closeButton) closeButton.addEventListener('click', () => clearSelection());
  state.valvePart = item.operationBox ? BOX_PARTS[0].id : null;
  if (item.operationBox) {
    detail.querySelectorAll('.valve-row').forEach((row) => {
      row.addEventListener('click', () => focusBoxPart(row.dataset.part));
    });
    detail.querySelector('.opbox__back')?.addEventListener('click', () => clearSelection());
    applyValveHighlight();
  }
  experience.classList.toggle('is-valves', Boolean(item.operationBox));

  activeNumber.textContent = item.number;
  chipElements.forEach((chip, chipId) => {
    const active = chipId === id;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  markerElements.forEach((marker, markerId) => {
    const active = markerId === id;
    marker.classList.toggle('is-active', active);
    marker.classList.toggle('is-dimmed', !active);
    marker.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  velocity.theta = 0;
  velocity.phi = 0;
  moveCameraTo(item.view, { duration: usesWideLens() ? 1.45 : 1.25, focus: true });
}

function clearSelection({ animate = true } = {}) {
  if (!state.selected) return;
  state.selected = null;
  state.valvePart = null;
  truck?.cabinetAtlas?.setFocus(null);
  truck.setSolo(null);
  if (state.autoXray) {
    state.autoXray = false;
    setXray(false);
  }
  experience.classList.remove('has-focus');
  experience.classList.remove('is-valves');
  detail.classList.remove('is-open');
  detail.classList.remove('operation-detail');
  detail.setAttribute('aria-hidden', 'true');
  activeNumber.textContent = '全部';
  chipElements.forEach((chip) => {
    chip.classList.remove('is-active');
    chip.setAttribute('aria-pressed', 'false');
  });
  markerElements.forEach((marker) => {
    marker.classList.remove('is-active', 'is-dimmed');
    marker.setAttribute('aria-pressed', 'false');
  });
  if (animate) moveCameraTo(HOME_VIEW, { duration: usesWideLens() ? 1.5 : 1.3, focus: false });
  setTimeout(() => {
    if (!state.selected) detail.innerHTML = '';
  }, 500);
}

function syncSpinButton() {
  spinToggle.setAttribute('aria-pressed', state.spinning ? 'true' : 'false');
}

function toggleSpin() {
  state.spinning = !state.spinning;
  velocity.theta = 0;
  velocity.phi = 0;
  syncSpinButton();
}

function setXray(value) {
  state.xray = Boolean(value);
  truck.setXray(state.xray);
  xrayToggle.setAttribute('aria-pressed', state.xray ? 'true' : 'false');
  xrayState.textContent = state.xray ? 'X-RAY · ON' : 'X-RAY · OFF';
  modeChip.classList.toggle('is-on', state.xray);
  experience.classList.toggle('is-valves', state.selected === 'station');
}

function toggleXray() {
  state.autoXray = false;
  setXray(!state.xray);
}

function resetView() {
  state.spinning = false;
  syncSpinButton();
  velocity.theta = 0;
  velocity.phi = 0;
  if (state.selected) {
    const item = HOTSPOTS.find((entry) => entry.id === state.selected);
    moveCameraTo(item.view, { duration: 1.05, focus: true });
  } else {
    moveCameraTo(HOME_VIEW, { duration: 1.05, focus: false });
  }
}

function goHome() {
  state.spinning = false;
  syncSpinButton();
  if (state.selected) {
    clearSelection({ animate: true });
  } else {
    velocity.theta = 0;
    velocity.phi = 0;
    moveCameraTo(HOME_VIEW, { duration: 1.15, focus: false });
  }
}

// -----------------------------------------------------------------------------
// Camera rig
// -----------------------------------------------------------------------------
function isPortrait() {
  return host.clientWidth / Math.max(1, host.clientHeight) < 0.8;
}

function usesWideLens() {
  // All compact layouts use the slightly wider lens, including small landscape
  // foldables and narrow desktop windows. Tall tablets get it via the aspect test.
  return host.clientWidth <= 760 || isPortrait() || window.innerHeight <= 620;
}

function lensFov() {
  return usesWideLens() ? 40 : 33;
}

function viewToOrbit(view, focus) {
  const target = new THREE.Vector3(...view.target);
  const offset = new THREE.Vector3(...view.position).sub(target);
  const aspect = host.clientWidth / Math.max(1, host.clientHeight);
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(lensFov() / 2));
  const baseRadius = offset.length();
  let lensShift = 0;

  if (focus) {
    if (state.selected === 'station') {
      // v0.7：唯一主体是参考 CAD 自带的真实后箱（约 1.9 m 宽、2 m 高）。
      // 同时按可用宽度与整屏高度求距离，再把光学中心平移到侧栏之外。
      // 不能只按宽度缩放：横屏手机和窄桌面高度小，固定半径会让箱体越出屏幕。
      const shortLandscape = window.innerWidth >= 640 && window.innerHeight <= 620 && window.innerWidth > window.innerHeight;
      const sideDock = window.innerWidth > 1020 || shortLandscape;
      const portrait = isPortrait();
      const inspector = shortLandscape
        ? clamp(0.44 * window.innerWidth, 320, 388)
        : clamp(0.35 * window.innerWidth, 430, 500);
      const stageWidth = sideDock ? window.innerWidth - inspector : window.innerWidth;
      const radiusForWidth = 2.12 / (((portrait ? 0.74 : 0.78) * (stageWidth / window.innerWidth)) * 2 * tanHalf * aspect);
      const radiusForHeight = 2.12 / (0.76 * 2 * tanHalf);
      const desiredRadius = Math.max(radiusForWidth, radiusForHeight);
      offset.setLength(desiredRadius);
      if (portrait) target.y -= 0.82;
      if (sideDock) {
        // Keep orbit.target on the genuine cabinet centre. The lens (rather
        // than the rotation pivot) is offset, so drag and zoom stay centred on
        // the part while it is displayed in the left stage.
        lensShift = inspector * 0.5;
      }
    } else {
      // Match the desktop subject width; compact landscape screens zoom in too.
      let factor = clamp(1 / aspect, 1, 2.32);
      if (window.innerHeight <= 620 && aspect > 1) factor = clamp(1 / aspect, 0.45, 1);
      offset.multiplyScalar(factor);
      if (usesWideLens() && window.innerHeight > 620) target.y -= host.clientWidth <= 760 ? 0.55 : 0.3;
    }
  } else {
    // Keep the whole hero vehicle in frame at every width without making it
    // needlessly small on ordinary desktop monitors.
    const tallPhone = aspect < 0.62;
    const shortLandscape = window.innerWidth >= 640 && window.innerHeight <= 620 && window.innerWidth > window.innerHeight;
    const desiredWidth = tallPhone ? 17.2 : shortLandscape ? 22.2 : aspect > 1.7 ? 17.4 : 17.2;
    const baseVisibleWidth = 2 * baseRadius * tanHalf * aspect;
    const factor = clamp(desiredWidth / baseVisibleWidth, 0.35, 2.12);
    offset.multiplyScalar(factor);
    const recenter = clamp((1.18 - aspect) / 0.4, 0, 1);
    if (recenter > 0) target.x = lerp(target.x, tallPhone ? 0.12 : 0.05, recenter);
    if (host.clientWidth <= 760) target.y += 3.0;
    else if (isPortrait()) target.y += 0.5;
    if (shortLandscape) {
      // Phones on their side: keep the vehicle clear of the small title block.
      target.x -= 2.45;
      target.y -= 0.35;
    }
  }

  const radius = offset.length();
  return {
    theta: Math.atan2(offset.x, offset.z),
    phi: Math.acos(clamp(offset.y / radius, -1, 1)),
    radius,
    target,
    lensShift,
  };
}

function applyOrbitToCamera() {
  orbit.phi = clamp(orbit.phi, 0.28, 1.505);
  const stationMode = state.selected === 'station';
  orbit.radius = clamp(
    orbit.radius,
    stationMode ? 1.15 : 4.4,
    stationMode ? (usesWideLens() ? 32 : 26) : (usesWideLens() ? 58 : 42)
  );
  const sinPhi = Math.sin(orbit.phi);
  camera.position.set(
    orbit.target.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
    orbit.target.y + orbit.radius * Math.cos(orbit.phi),
    orbit.target.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
  );
  camera.lookAt(orbit.target);
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (Math.abs(orbit.lensShift || 0) > 0.01) {
    // A positive horizontal view offset crops the projection window from the
    // right, so the optical axis (the cabinet's real orbit centre) lands in
    // the middle of the left stage. The camera still orbits that same centre.
    camera.setViewOffset(width, height, orbit.lensShift, 0, width, height);
  } else if (camera.view && camera.view.enabled) {
    camera.clearViewOffset();
  }
  camera.updateMatrixWorld();
}

function snapToOrbit(next) {
  orbit.theta = next.theta;
  orbit.phi = next.phi;
  orbit.radius = next.radius;
  orbit.target.copy(next.target);
  orbit.lensShift = next.lensShift || 0;
}

function moveCameraTo(view, { duration = 1.2, focus = Boolean(state.selected) } = {}) {
  const to = viewToOrbit(view, focus);
  // Take the short way around the azimuth circle.
  let delta = to.theta - orbit.theta;
  while (delta > Math.PI) delta -= TAU;
  while (delta < -Math.PI) delta += TAU;
  to.theta = orbit.theta + delta;
  transition.from = {
    theta: orbit.theta,
    phi: orbit.phi,
    radius: orbit.radius,
    target: orbit.target.clone(),
    lensShift: orbit.lensShift || 0,
  };
  transition.to = to;
  transition.elapsed = 0;
  transition.duration = duration;
  transition.active = true;
  velocity.theta = 0;
  velocity.phi = 0;
}

function cancelTransition() {
  transition.active = false;
}

// -----------------------------------------------------------------------------
// Pointer / wheel interaction
// -----------------------------------------------------------------------------
function installControls() {
  const dom = renderer.domElement;

  dom.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      dom.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
    cancelTransition();
    velocity.theta = 0;
    velocity.phi = 0;
    if (pointers.size === 1) {
      state.dragging = true;
      host.classList.add('is-dragging');
    } else if (pointers.size === 2) {
      lastPinchDistance = getPinchDistance();
    }
  });

  dom.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, current);

    if (pointers.size === 1 && state.dragging) {
      const dx = current.x - previous.x;
      const dy = current.y - previous.y;
      const dTheta = -dx * 0.0051;
      const dPhi = dy * 0.0043;
      orbit.theta += dTheta;
      orbit.phi += dPhi;
      velocity.theta = dTheta;
      velocity.phi = dPhi;
    } else if (pointers.size === 2) {
      const distance = getPinchDistance();
      if (lastPinchDistance > 0 && distance > 0) {
        orbit.radius *= lastPinchDistance / distance;
      }
      lastPinchDistance = distance;
    }
  });

  const releasePointer = (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    try {
      dom.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
    if (pointers.size === 0) {
      state.dragging = false;
      host.classList.remove('is-dragging');
    } else if (pointers.size === 1) {
      state.dragging = true;
      lastPinchDistance = 0;
      velocity.theta = 0;
      velocity.phi = 0;
    }
  };
  dom.addEventListener('pointerup', releasePointer);
  dom.addEventListener('pointercancel', releasePointer);
  dom.addEventListener('lostpointercapture', (event) => {
    if (pointers.has(event.pointerId)) releasePointer(event);
  });

  dom.addEventListener(
    'wheel',
    (event) => {
      // At the top of the long teaching page a plain wheel scrolls the page.
      // Once a detail is focused, the same wheel over the model zooms its view;
      // Ctrl/Cmd + wheel always zooms (trackpad pinch reports ctrl+wheel).
      if (!event.ctrlKey && !event.metaKey && !state.selected) return;
      event.preventDefault();
      cancelTransition();
      velocity.theta = 0;
      velocity.phi = 0;
      const factor = Math.exp(clamp(event.deltaY, -260, 260) * 0.00105);
      const stationMode = state.selected === 'station';
      orbit.radius = clamp(
        orbit.radius * factor,
        stationMode ? 1.15 : 4.4,
        stationMode ? (usesWideLens() ? 32 : 26) : (usesWideLens() ? 58 : 42)
      );
    },
    { passive: false }
  );

  dom.addEventListener('contextmenu', (event) => event.preventDefault());
  dom.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    showError(new Error('WebGL context lost'));
  });
}

function getPinchDistance() {
  const values = [...pointers.values()];
  if (values.length < 2) return 0;
  return Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
}

function installUiHandlers() {
  $('#openOperationBox')?.addEventListener('click', () => selectHotspot('station'));
  $('#brandHome').addEventListener('click', (event) => {
    event.preventDefault();
    goHome();
  });
  backHome.addEventListener('click', goHome);
  resetViewButton.addEventListener('click', resetView);
  spinToggle.addEventListener('click', toggleSpin);
  xrayToggle.addEventListener('click', toggleXray);
  $('#reloadBtn').addEventListener('click', () => window.location.reload());

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const key = event.key.toLowerCase();
    if (key === 'escape' && state.selected) {
      clearSelection();
    } else if (key === 'x') {
      toggleXray();
    } else if (key === 'r') {
      resetView();
    } else if ((event.code === 'Space' || key === ' ') && tag !== 'BUTTON' && tag !== 'A') {
      event.preventDefault();
      toggleSpin();
    } else if (/^[1-6]$/.test(key)) {
      const item = HOTSPOTS[Number(key) - 1];
      if (item) selectHotspot(item.id);
    }
  });
}

// -----------------------------------------------------------------------------
// Scene setup
// -----------------------------------------------------------------------------
function makeGroundGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(320, 180, 8, 320, 180, 312);
  gradient.addColorStop(0, 'rgba(120,220,209,0.36)');
  gradient.addColorStop(0.22, 'rgba(71,158,158,0.19)');
  gradient.addColorStop(0.55, 'rgba(38,100,107,0.07)');
  gradient.addColorStop(1, 'rgba(10,40,48,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 640, 360);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addGround(rendererRef) {
  // Shadow catcher. Renderer alpha lets the art-directed CSS backdrop show through.
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    new THREE.ShadowMaterial({ color: 0x001015, opacity: 0.46, transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(25.5, 12.5),
    new THREE.MeshBasicMaterial({
      map: makeGroundGlowTexture(),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0.9, 0.014, 0.1);
  glow.renderOrder = -1;
  scene.add(glow);

  // A hairline exhibition plinth ring, almost like a technical drawing trace.
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7edbd3,
    transparent: true,
    opacity: 0.135,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(9.72, 9.738, 192), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(1.08, 0.018, 0.06);
  scene.add(ring);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(10.44, 10.45, 192, 1, 0.3, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.23, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(1.08, 0.018, 0.06);
  scene.add(outerRing);
}

function createMotes() {
  const count = 72;
  const positions = new Float32Array(count * 3);
  // Deterministic pseudo-random distribution keeps the composition repeatable.
  let seed = 3187;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (random() - 0.5) * 23;
    positions[i * 3 + 1] = 0.6 + random() * 8.0;
    positions[i * 3 + 2] = (random() - 0.5) * 15;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xa7e7e0,
    size: 0.036,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'Atmospheric motes';
  return points;
}

async function init() {
  buildInterface();
  installUiHandlers();
  state.ready = false;
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setLoader(14, '正在唤醒图形引擎');
  await nextFrame();

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.setAttribute('tabindex', '-1');
  host.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.environmentIntensity = 0.87;
  camera = new THREE.PerspectiveCamera(lensFov(), host.clientWidth / host.clientHeight, 0.1, 140);

  clock = new THREE.Clock();
  setLoader(31, '载入摄影棚灯光');
  await nextFrame();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environmentScene = new RoomEnvironment();
  const environmentTarget = pmrem.fromScene(environmentScene, 0.035);
  scene.environment = environmentTarget.texture;
  environmentScene.dispose?.();
  pmrem.dispose();

  // Lights are tuned warm-to-cool for lacquered metal and crisp glass highlights.
  const keyLight = new THREE.DirectionalLight(0xfff4e3, 3.25);
  keyLight.position.set(5.5, 11, 8.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -11.5;
  keyLight.shadow.camera.right = 11.5;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -6.5;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 38;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.035;
  keyLight.shadow.radius = 3.2;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x79cce8, 1.45);
  fillLight.position.set(-9, 5.5, 8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x50e8dc, 1.95);
  rimLight.position.set(-4, 7.3, -10);
  scene.add(rimLight);

  const topGlow = new THREE.DirectionalLight(0xffe7cb, 1.05);
  topGlow.position.set(-5, 10, 1.5);
  scene.add(topGlow);

  scene.add(new THREE.HemisphereLight(0xc2e6ff, 0x07161b, 0.66));

  setLoader(53, '载入参考模型 · 罐体与后部管路');
  await nextFrame();

  // The supplied Rhino model's embedded render meshes are shipped as a compact
  // GLB. Keep the former procedural truck.js in the repository as design history.
  truck = await createCadTruck({ anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  scene.add(truck.group);
  motes = createMotes();
  scene.add(motes);
  addGround(renderer);

  setLoader(78, '校准视觉与交互界面');
  await nextFrame();

  const initialOrbit = viewToOrbit(HOME_VIEW, false);
  snapToOrbit(initialOrbit);
  applyOrbitToCamera();

  installControls();
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(handleResize).observe(host);
  }

  tick(0, true);
  setLoader(100, '模型已就绪');
  await nextFrame();
  await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 120 : 420));
  state.ready = true;
  loader.classList.add('is-done');
  clock.start();
  if ('IntersectionObserver' in window) {
    // The field guide sits below the WebGL stage. Pause drawing (but keep the
    // clock delta consumed) once the stage scrolls out of view.
    new IntersectionObserver(([entry]) => { stageVisible = entry.isIntersecting; }, { threshold: 0.01 }).observe(experience);
  }
  requestAnimationFrame(frame);
}

function handleResize() {
  if (!renderer) return;
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = lensFov();
  camera.updateProjectionMatrix();
}

// -----------------------------------------------------------------------------
// Per-frame updates
// -----------------------------------------------------------------------------
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function updateOrbit(dt) {
  if (transition.active) {
    transition.elapsed += dt;
    const raw = clamp(transition.elapsed / transition.duration, 0, 1);
    const k = easeInOutCubic(raw);
    const a = transition.from;
    const b = transition.to;
    orbit.theta = lerp(a.theta, b.theta, k);
    orbit.phi = lerp(a.phi, b.phi, k);
    orbit.radius = lerp(a.radius, b.radius, k);
    orbit.target.lerpVectors(a.target, b.target, k);
    orbit.lensShift = lerp(a.lensShift || 0, b.lensShift || 0, k);
    if (raw >= 1) transition.active = false;
    return;
  }

  if (!state.dragging) {
    const hasInertia = Math.abs(velocity.theta) > 0.00003 || Math.abs(velocity.phi) > 0.00003;
    if (hasInertia) {
      orbit.theta += velocity.theta;
      orbit.phi = clamp(orbit.phi + velocity.phi, 0.28, 1.505);
      const decay = Math.exp(-dt * 5.6);
      velocity.theta *= decay;
      velocity.phi *= decay;
    }
    if (state.spinning) {
      orbit.theta += dt * 0.12;
    }
  }
}

function updateMarkers() {
  if (!camera || !renderer) return;
  const width = host.clientWidth;
  const height = host.clientHeight;
  for (const item of HOTSPOTS) {
    const marker = markerElements.get(item.id);
    const data = markerData.get(item.id);
    anchorVec.copy(data.anchor);
    viewVec.copy(camera.position).sub(anchorVec).normalize();
    const facing = viewVec.dot(data.normal);
    tmpVec.copy(anchorVec).project(camera);
    // Keep enough margin that a pill label never gets clipped by the viewport edge.
    const onScreen = tmpVec.z > -1 && tmpVec.z < 1 && tmpVec.x > -0.9 && tmpVec.x < 0.9 && tmpVec.y > -0.985 && tmpVec.y < 0.985;
    const revealed = !item.xrayOnly || (truck?.xrayMix || 0) > 0.22;
    const visible = state.ready && facing > 0.06 && onScreen && revealed;
    const x = (tmpVec.x * 0.5 + 0.5) * width;
    const y = (-tmpVec.y * 0.5 + 0.5) * height;
    // Keep labels out from under the top bar / bottom dock when orbiting near edges.
    marker.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    marker.classList.toggle('is-visible', visible);
    marker.tabIndex = visible ? 0 : -1;
    marker.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }

  if (!valveLayer) return;
  const showParts = state.selected === 'station' && state.ready;
  const hostRect = host.getBoundingClientRect();
  const dockRect = detail.getBoundingClientRect();
  const sideDock = showParts && dockRect.height > hostRect.height * 0.62 && dockRect.width < hostRect.width * 0.56;
  const rightLimit = (sideDock ? dockRect.left - hostRect.left - 12 : hostRect.width - 18);
  const bottomLimit = sideDock ? hostRect.height - 14 : dockRect.top - hostRect.top - 10;
  partElements.forEach(({ el, anchor }) => {
    tmpVec.copy(anchor).project(camera);
    const x = (tmpVec.x * 0.5 + 0.5) * width;
    const y = (-tmpVec.y * 0.5 + 0.5) * height;
    const visible = showParts && tmpVec.z > -1 && tmpVec.z < 1 && x > 46 && x < rightLimit && y > 98 && y < bottomLimit;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    el.classList.toggle('is-visible', visible);
    el.tabIndex = visible ? 0 : -1;
    el.setAttribute('aria-hidden', visible ? 'false' : 'true');
  });
}

function tick(dt, force = false) {
  if (!camera) return;
  elapsedTime += dt;
  updateOrbit(dt);
  applyOrbitToCamera();
  truck.update(dt || 0.016);
  if (motes) {
    motes.rotation.y = elapsedTime * 0.009;
    motes.position.y = Math.sin(elapsedTime * 0.23) * 0.12;
  }
  if (state.ready || force) updateMarkers();
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!stageVisible) return;
  tick(dt);
  renderer.render(scene, camera);
}

init().catch(showError);
