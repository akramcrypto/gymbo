/* قاعة — écorché 3D (three r160 ESM + meshopt) */
import * as THREE from "three";
import { GLTFLoader } from "../assets/vendor/esm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../assets/vendor/esm/libs/meshopt_decoder.module.js";

const GROUPS = {
  chest: [/pectoralis major/i, /pectoralis minor/i, /serratus anterior/i],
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
  bone: 0x1d2622,
  muscle: 0x53645b,
  glow: 0x2bff9b,
  glowLight: 0x8affc4
};

let renderer = null, scene = null, camera = null, root = null, canvasEl = null;
let dragging = false, lastX = 0, lastY = 0, spinY = 0, tiltX = 0, dist = 3.1;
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

function bindPointer() {
  const c = canvasEl;
  c.style.touchAction = "pan-y";
  c.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  c.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    spinY += (e.clientX - lastX) * 0.012;
    tiltX = Math.max(-0.5, Math.min(0.5, tiltX + (e.clientY - lastY) * 0.006));
    lastX = e.clientX;
    lastY = e.clientY;
    frame();
  });
  const stop = () => { dragging = false; };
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
  for (const p of parts) {
    const on = muscle && p.group === muscle;
    p.mesh.material = on ? p.hot : p.cold;
  }
  frame();
}

function build(gltf) {
  const t0 = performance.now();
  const model = gltf.scene;
  const bones = new THREE.MeshStandardMaterial({ color: COL.bone, roughness: 1, metalness: 0, transparent: true, opacity: 0.3 });
  const cold = new THREE.MeshStandardMaterial({ color: COL.muscle, roughness: 0.9, metalness: 0.02 });
  const hot = new THREE.MeshStandardMaterial({ color: 0x0e3a28, emissive: new THREE.Color(COL.glow), emissiveIntensity: 0.85, roughness: 0.55, metalness: 0.05 });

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
  root = holder;
  scene.add(root);

  dist = 3.1;
  timings.build = Math.round(performance.now() - t0);
  ready = true;
  loading(false);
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

function init(canvas, muscle) {
  if (!canvas) return false;
  canvasEl = canvas;
  current = muscle || null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    return false;
  }
  renderer.setClearAlpha(0);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, dist);
  scene.add(new THREE.AmbientLight(0xdff7ec, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2.5, 3.5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x2bff9b, 0.9);
  rim.position.set(-3, 1.5, -2.5);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.45);
  fill.position.set(-2, -1, 2);
  scene.add(fill);

  setSize();
  window.addEventListener("resize", () => { setSize(); frame(); });
  bindPointer();
  frame();
  loading(true);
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
  return { current: current, byGroup: byGroup, hotParts: hot, totalParts: parts.length, ready: ready, failed: failed };
}
window.Body3D = { init: init, highlight: highlight, info: () => window.__ecorcheInfo || null, debug: debug };
window.dispatchEvent(new Event("body3d-ready"));
