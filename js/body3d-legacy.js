/* gymbo — 3D body figure (three.js) */
(function () {
  const GROUPS = {
    chest:     ["chestL", "chestR"],
    back:      ["latL", "latR", "trap"],
    shoulders: ["deltL", "deltR"],
    biceps:    ["bicepsL", "bicepsR"],
    triceps:   ["tricepsL", "tricepsR"],
    legs:      ["thighL", "thighR", "calfL", "calfR"],
    glutes:    ["gluteL", "gluteR"],
    abs:       ["absUpper", "absLower"],
    cardio:    ["heart"]
  };

  let renderer, scene, camera, root, parts = {}, raf = 0;
  let drag = null, spin = 0.42, targetSpin = 0.42, alive = false;
  const clock = { t: 0 };

  function mat(color, emissive) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      emissive: new THREE.Color(emissive || "#161622"),
      emissiveIntensity: 0.75,
      roughness: 0.5,
      metalness: 0.18
    });
  }

  function add(name, geo, material, pos, rot, scale) {
    const m = new THREE.Mesh(geo, material.clone());
    m.name = name;
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    m.userData.base = {
      color: m.material.color.clone(),
      emissive: m.material.emissive.clone(),
      intensity: m.material.emissiveIntensity
    };
    parts[name] = m;
    root.add(m);
    return m;
  }

  function build() {
    root = new THREE.Group();
    const skin = mat("#4c4c58", "#161622");
    const deep = mat("#303038", "#101018");

    const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
    const sph = (r) => new THREE.SphereGeometry(r, 22, 16);

    /* head + neck */
    add("head", sph(0.3), deep, [0, 2.52, 0], null, [1, 1.12, 0.94]);
    add("neck", new THREE.CylinderGeometry(0.12, 0.15, 0.2, 18), deep, [0, 2.26, 0]);

    /* torso */
    add("torsoCore", cap(0.34, 0.62), deep, [0, 1.72, 0], null, [1.22, 1, 0.62]);
    add("pelvis", cap(0.28, 0.1), deep, [0, 1.1, 0], null, [1.18, 1, 0.66]);

    /* chest */
    add("chestL", sph(0.165), skin, [-0.15, 1.92, 0.2], [0.14, 0.2, 0.08], [1.15, 0.8, 0.5]);
    add("chestR", sph(0.165), skin, [0.15, 1.92, 0.2], [0.14, -0.2, -0.08], [1.15, 0.8, 0.5]);

    /* back */
    add("latL", sph(0.24), skin, [-0.27, 1.72, -0.11], [0, 0, 0.22], [0.62, 1.25, 0.5]);
    add("latR", sph(0.24), skin, [0.27, 1.72, -0.11], [0, 0, -0.22], [0.62, 1.25, 0.5]);
    add("trap", sph(0.22), skin, [0, 2.14, -0.08], null, [1.25, 0.52, 0.66]);

    /* abs */
    const ab = (n, x, y, w, h) => add(n, new THREE.BoxGeometry(w, h, 0.1), skin, [x, y, 0.235]);
    ab("absUpper", -0.075, 1.68, 0.13, 0.13); ab("absUpper2", 0.075, 1.68, 0.13, 0.13);
    ab("absUpper3", -0.075, 1.53, 0.13, 0.13); ab("absUpper4", 0.075, 1.53, 0.13, 0.13);
    ab("absLower", -0.07, 1.38, 0.12, 0.12); ab("absLower2", 0.07, 1.38, 0.12, 0.12);
    add("heart", sph(0.1), skin, [0.05, 1.96, 0.14], null, [1, 1, 0.7]);

    /* shoulders */
    add("deltL", sph(0.165), skin, [-0.5, 2.02, 0], null, [1, 1, 1]);
    add("deltR", sph(0.165), skin, [0.5, 2.02, 0], null, [1, 1, 1]);

    /* arms: upper (biceps front / triceps back), forearm */
    add("bicepsL", cap(0.1, 0.28), skin, [-0.545, 1.68, 0.04], [0, 0, 0.1]);
    add("bicepsR", cap(0.1, 0.28), skin, [0.545, 1.68, 0.04], [0, 0, -0.1]);
    add("tricepsL", cap(0.095, 0.26), skin, [-0.565, 1.68, -0.08], [0, 0, 0.1]);
    add("tricepsR", cap(0.095, 0.26), skin, [0.565, 1.68, -0.08], [0, 0, -0.1]);
    add("forearmL", cap(0.082, 0.32), deep, [-0.6, 1.28, 0.02], [0, 0, 0.1]);
    add("forearmR", cap(0.082, 0.32), deep, [0.6, 1.28, 0.02], [0, 0, -0.1]);

    /* glutes + legs */
    add("gluteL", sph(0.19), skin, [-0.15, 1.02, -0.16], null, [1, 0.95, 0.85]);
    add("gluteR", sph(0.19), skin, [0.15, 1.02, -0.16], null, [1, 0.95, 0.85]);
    add("thighL", cap(0.14, 0.42), skin, [-0.18, 0.66, 0], [0, 0, 0.02]);
    add("thighR", cap(0.14, 0.42), skin, [0.18, 0.66, 0], [0, 0, -0.02]);
    add("calfL", cap(0.105, 0.36), deep, [-0.18, 0.12, 0.01]);
    add("calfR", cap(0.105, 0.36), deep, [0.18, 0.12, 0.01]);

    /* stage ring */
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 0.9, 64),
      new THREE.MeshBasicMaterial({ color: 0xc6ff33, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.32;
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 48),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.34;
    root.add(shadow);
    root.add(ring);

    root.position.y = -0.15;
    scene.add(root);
  }

  function setHighlight(id) {
    const on = GROUPS[id] || [];
    const any = on.length > 0;
    Object.keys(parts).forEach((name) => {
      const m = parts[name];
      const base = m.userData.base;
      const isOn = on.indexOf(name) !== -1;
      m.material.color.copy(isOn ? new THREE.Color("#c6ff33") : base.color);
      m.material.emissive.copy(isOn ? new THREE.Color("#c6ff33") : base.emissive);
      m.material.emissiveIntensity = isOn ? 1.35 : base.intensity;
      m.material.opacity = isOn ? 1 : (any ? 0.85 : 1);
      m.material.transparent = any;
      m.material.needsUpdate = true;
    });
  }

  function init(canvas, id) {
    if (!window.THREE) return false;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (e) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 1.45, 6.4);
    camera.lookAt(0, 1.18, 0);

    scene.add(new THREE.AmbientLight(0xeae6fa, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(2.6, 4.2, 3.6);
    scene.add(key);
    const rim = new THREE.PointLight(0xc6ff33, 14, 14);
    rim.position.set(-3.2, 2.6, -2.4);
    scene.add(rim);
    const fill = new THREE.PointLight(0x7d39eb, 7, 14);
    fill.position.set(3.2, 1.1, 2.8);
    scene.add(fill);

    build();
    setHighlight(id);

    const resize = () => {
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 340;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let lastX = 0, dragging = false;
    const down = (e) => {
      dragging = true;
      lastX = (e.touches ? e.touches[0] : e).clientX;
      canvas.style.cursor = "grabbing";
    };
    const move = (e) => {
      if (!dragging) return;
      const x = (e.touches ? e.touches[0] : e).clientX;
      targetSpin += (x - lastX) * 0.012;
      lastX = x;
      if (e.cancelable && e.touches) e.preventDefault();
    };
    const up = () => { dragging = false; canvas.style.cursor = "grab"; };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    canvas.addEventListener("touchstart", down, { passive: true });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", up);

    alive = true;
    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      clock.t += 0.016;
      spin += (targetSpin - spin) * 0.08;
      if (!dragging) targetSpin += 0.0022;
      root.rotation.y = spin;
      root.position.y = -0.15 + Math.sin(clock.t * 0.9) * 0.018;
      Object.keys(parts).forEach((n) => {
        const m = parts[n];
        if (m.material.emissiveIntensity > 1) {
          m.material.emissiveIntensity = 1.2 + Math.sin(clock.t * 2.2) * 0.22;
        }
      });
      renderer.render(scene, camera);
    };
    loop();
    return true;
  }

  function destroy() {
    alive = false;
    if (raf) cancelAnimationFrame(raf);
    if (renderer) { renderer.dispose(); renderer = null; }
    scene = null;
    parts = {};
  }

  window.Body3D_LEGACY = { init: init, highlight: setHighlight, destroy: destroy, groups: GROUPS };
})();
