/* gymbo — écorché 3D (three r160 ESM + meshopt) */
import * as THREE from "three";
import { GLTFLoader } from "../assets/vendor/esm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../assets/vendor/esm/libs/meshopt_decoder.module.js";

const GROUPS = {
  // غير كرشة العضلة: الكلافيكولار والـminor والسيراتوس كانو كيدخلو فالعنق والجنب
  chest: [/sternocostal part of .*pectoralis major/i, /abdominal part of .*pectoralis major/i],
  back: [/latissimus dorsi/i, /trapezius/i, /rhomboid/i, /erector spinae/i, /teres major/i, /levator scapulae/i, /splenius/i, /infraspinatus/i],
  shoulders: [/deltoid/i, /supraspinatus/i, /teres minor/i, /subscapularis/i],
  biceps: [/biceps brachii/i, /brachialis/i, /coracobrachialis/i],
  triceps: [/triceps brachii/i, /anconeus/i],
  legs: [/rectus femoris/i, /vastus/i, /sartorius/i, /gastrocnemius/i, /soleus/i, /tibialis anterior/i, /biceps femoris/i, /semitendinosus/i, /semimembranosus/i, /adductor/i, /gracilis/i, /fibularis/i, /popliteus/i, /plantaris/i, /iliopsoas/i],
  glutes: [/gluteus/i, /tensor fasciae latae/i],
  abs: [/rectus abdominis/i, /oblique/i, /transversus abdominis/i, /linea alba/i],
  cardio: []
};

const COL = {
  bone: 0x1a1a20,
  muscle: 0x5a5a66,
  glow: 0xc6ff33,
  glowLight: 0xe6ff9c
};

let renderer = null, scene = null, camera = null, root = null, canvasEl = null;
let dragging = false, lastX = 0, lastY = 0, spinY = 0, tiltX = 0, dist = 3.1;
let baseScale = 1, loopOn = false, lastFrame = 0, resumeAt = 0, visible = true;
let hotParts = [], hotSide = 1, hotShown = true;
let started = null, ready = false, current = null, failed = false;
const parts = []; // {mesh, name, muscle:boolean, group}
const timings = { load: 0, build: 0 };

function groupOf(name) {
  for (const g in GROUPS) {
    for (const re of GROUPS[g]) if (re.test(name)) return g;
  }
  return "";
}

function setSize() {
  if (!renderer || !canvasEl) return;
  const w = canvasEl.clientWidth || 320;
  const h = canvasEl.clientHeight || 320;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function loading(on) {
  if (!canvasEl || !canvasEl.parentElement) return;
  let el = canvasEl.parentElement.querySelector('.canvas-load');
  if (on) {
    if (!el) {
      el = document.createElement('div');
      el.className = 'canvas-load';
      el.textContent = 'كنحمّلو الجسم…';
      canvasEl.parentElement.appendChild(el);
    }
  } else if (el) {
    el.remove();
  }
}

function frame() {
  if (!renderer) return;
  if (root) {
    root.rotation.y = spinY;
    root.rotation.x = tiltX;
  }
  camera.position.z = dist;
  renderer.render(scene, camera);
}

/* حركة هادئة: دوران بطيء + تنفّس. ماشي تمرين مزيّف — هاد الموديل ما عندوش rig. */
function breathe(t) {
  if (!root) return;
  const k = Math.sin(t * 0.00126);
  root.scale.setScalar(baseScale * (1 + k * 0.011));
  root.position.y = k * 0.006;
}

function loop(t) {
  if (!loopOn) return;
  const dt = lastFrame ? Math.min(64, t - lastFrame) : 16;
  lastFrame = t;
  if (root && visible) {
    if (!dragging && t > resumeAt) spinY += dt * 0.00012;
    updateHotVisibility();
    breathe(t);
  }
  frame();
  requestAnimationFrame(loop);
}

function startLoop() {
  if (loopOn || !renderer) return;
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  } catch (e) { /* no matchMedia */ }
  loopOn = true;
  lastFrame = 0;
  requestAnimationFrame(loop);
}

function stopLoop() {
  loopOn = false;
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
    if (visible) lastFrame = 0;
  });
}

function bindPointer() {
  const c = canvasEl;
  c.style.touchAction = "pan-y";
  c.addEventListener("pointerdown", (e) => {
    dragging = true;
    resumeAt = Number.MAX_SAFE_INTEGER;
    lastX = e.clientX;
    lastY = e.clientY;
    try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  c.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    spinY += (e.clientX - lastX) * 0.012;
    updateHotVisibility();
    tiltX = Math.max(-0.5, Math.min(0.5, tiltX + (e.clientY - lastY) * 0.006));
    lastX = e.clientX;
    lastY = e.clientY;
    frame();
  });
  const stop = () => { dragging = false; resumeAt = performance.now() + 2600; };
  c.addEventListener("pointerup", stop);
  c.addEventListener("pointercancel", stop);
  c.addEventListener("pointerleave", stop);
  c.addEventListener("wheel", (e) => {
    e.preventDefault();
    dist = Math.max(1.9, Math.min(6, dist + (e.deltaY > 0 ? 0.18 : -0.18)));
    frame();
  }, { passive: false });
}

function paint(muscle) {
  current = muscle;
  hotParts = [];
  let zSum = 0;
  for (const p of parts) {
    const on = muscle && p.group === muscle;
    p.mesh.material = on ? p.hot : p.cold;
    if (on) {
      hotParts.push(p);
      const c = p.mesh.geometry.boundingSphere ? p.mesh.geometry.boundingSphere.center : null;
      if (c) zSum += c.z;
    }
  }
  // واش العضلة اللي مضوّية قدّام ولا من ورا: باش نطفيو الضو ملي كيدور الجسم
  hotSide = zSum >= 0 ? 1 : -1;
  hotShown = true;
  updateHotVisibility();
  frame();
}

/* الضو كيبان غير ملي العضلة اللي مضوّية كتكون فجهة الكاميرا */
function updateHotVisibility() {
  if (!hotParts.length) return;
  const facing = Math.cos(spinY) * hotSide;
  const show = facing > 0.1;
  if (show === hotShown) return;
  hotShown = show;
  for (const p of hotParts) p.mesh.material = show ? p.hot : p.cold;
}

function build(gltf) {
  const t0 = performance.now();
  const model = gltf.scene;
  const bones = new THREE.MeshStandardMaterial({ color: COL.bone, roughness: 1, metalness: 0, transparent: true, opacity: 0.3 });
  const cold = new THREE.MeshStandardMaterial({ color: COL.muscle, roughness: 0.9, metalness: 0.02 });
  const hot = new THREE.MeshStandardMaterial({ color: 0x33380a, emissive: new THREE.Color(COL.glow), emissiveIntensity: 0.85, roughness: 0.55, metalness: 0.05 });

  model.traverse((o) => {
    if (!o.isMesh) return;
    const name = String(o.name || (o.parent && o.parent.name) || "").replace(/_/g, " ");
    const g = groupOf(name);
    const isMuscle = g !== "";
    o.material = isMuscle ? cold : bones;
    o.geometry.computeBoundingSphere();
    o.matrixAutoUpdate = false;
    o.updateMatrix();
    o.frustumCulled = true;
    if (isMuscle) parts.push({ mesh: o, name: name, group: g, cold: cold, hot: hot });
  });

  // orient + normalise to ~2 units tall
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  if (size.z > size.y * 1.2) model.rotation.x = -Math.PI / 2;
  model.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(model);
  const size2 = box2.getSize(new THREE.Vector3());
  const center2 = box2.getCenter(new THREE.Vector3());
  const s = 2.35 / Math.max(size2.x, size2.y, size2.z);
  const holder = new THREE.Group();
  model.position.set(-center2.x, -center2.y, -center2.z);
  holder.add(model);
  holder.scale.setScalar(s);
  baseScale = s;
  root = holder;
  scene.add(root);

  dist = 3.1;
  timings.build = Math.round(performance.now() - t0);
  ready = true;
  loading(false);
  startLoop();
  paint(current);
}

function load() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const t0 = performance.now();
  const bust = /[?&]slow3d=1/.test(location.search) ? "?cb=" + Date.now() : "";
  loader.load("assets/model/ecorche-muscles.meshopt.glb" + bust, (gltf) => {
    timings.load = Math.round(performance.now() - t0);
    try {
      build(gltf);
      window.__ecorcheInfo = { load: timings.load, build: timings.build, parts: parts.length };
    } catch (e) {
      fail();
    }
  }, undefined, () => fail());
}

function fail() {
  failed = true;
  loading(false);
  window.dispatchEvent(new CustomEvent("body3d-failed"));
}

function killRenderer() {
  try {
    stopLoop();
    if (renderer) {
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
    }
  } catch (e) { /* already gone */ }
  renderer = null;
}

function init(canvas, muscle) {
  if (!canvas) return false;
  // a new canvas means the old one left the page: release its WebGL context first,
  // otherwise they pile up until the browser refuses to hand out another one
  if (renderer && canvasEl !== canvas) killRenderer();
  canvasEl = canvas;
  current = muscle || null;
  let made = false;
  for (let attempt = 0; attempt < 2 && !made; attempt++) {
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      made = true;
    } catch (e) {
      killRenderer();
    }
  }
  if (!made) return false;
  canvas.addEventListener("webglcontextlost", (ev) => {
    ev.preventDefault();
    stopLoop();
    window.dispatchEvent(new CustomEvent("body3d-lost"));
  }, { once: true });
  renderer.setClearAlpha(0);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, dist);
  scene.add(new THREE.AmbientLight(0xf0eefc, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2.5, 3.5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc6ff33, 0.9);
  rim.position.set(-3, 1.5, -2.5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9d6eff, 0.5);
  fill.position.set(-2, -1, 2);
  scene.add(fill);

  setSize();
  window.addEventListener("resize", () => { setSize(); frame(); });
  bindPointer();
  frame();
  // the model is loaded once per page load: on a later visit it is already here,
  // so the loading line must come off immediately instead of sitting over the body
  if (ready) { loading(false); startLoop(); } else loading(true);
  if (!started) started = load();
  return true;
}

function highlight(muscle) {
  paint(muscle);
}

function debug() {
  const byGroup = {};
  for (const p of parts) byGroup[p.group] = (byGroup[p.group] || 0) + 1;
  const hot = parts.filter((p) => p.mesh.material === p.hot).length;
  return { current: current, byGroup: byGroup, hotParts: hot, hotSide: hotSide, hotShown: hotShown, spinY: spinY, totalParts: parts.length, ready: ready, failed: failed };
}
window.Body3D = { init: init, highlight: highlight, start: startLoop, stop: stopLoop, dispose: killRenderer, info: () => window.__ecorcheInfo || null, debug: debug };
window.dispatchEvent(new Event("body3d-ready"));
