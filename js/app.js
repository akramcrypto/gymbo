/* gymbo — app */
(function () {
  "use strict";

  const D = window.DATA;
  const KEY = "qa3a.v1";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- crash guard ----------------
     A JS exception anywhere used to be able to leave a blank page: the shell stayed
     empty and nothing told him why. This keeps the last errors and, if the screen is
     blank, draws a recovery card instead of nothing. */
  /* the APK lives on one permanent URL: it always serves the newest release */
  const APK_URL = "https://github.com/akramcrypto/gymbo/releases/latest/download/gymbo.apk";
  const REPO_API = "https://api.github.com/repos/akramcrypto/gymbo/releases/latest";
  /* the web client id of the Firebase project: the id token audience Firebase expects */
  const GOOGLE_WEB_CLIENT_ID = "175753868455-r0bfommsrqmj9msu7ubpu2grqkca1q4r.apps.googleusercontent.com";
  function nativePlugin(name) {
    try {
      const C = window.Capacitor;
      if (!C) return null;
      if (C.Plugins && C.Plugins[name]) return C.Plugins[name];
      if (typeof C.registerPlugin === "function") return C.registerPlugin(name);
    } catch (e) {}
    return null;
  }
  function isNativeApp() {
    try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; }
  }
  function showUpdateBar() {
    if (document.getElementById("update-bar")) return;
    const bar = document.createElement("div");
    bar.id = "update-bar";
    bar.className = "update-bar";
    bar.innerHTML = '<span>كاينة نسخة جديدة ديال التطبيق</span>' +
      '<a class="btn btn-primary btn-sm" href="' + APK_URL + '" target="_blank" rel="noopener">حمّل</a>' +
      '<button type="button" class="icon-btn" id="update-x" aria-label="سد">×</button>';
    document.body.appendChild(bar);
    document.getElementById("update-x").addEventListener("click", () => bar.remove());
  }
  /* only inside the app: the web version is always the newest build */
  function checkUpdate() {
    if (!isNativeApp()) return;
    fetch("build.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { build: 0 }))
      .catch(() => ({ build: 0 }))
      .then((local) => fetch(REPO_API, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!j) return;
          /* the release name carries "build N"; the tag carries the version. Either one wins. */
          const mb = /build (\d+)/.exec((j.name || "") + " " + (j.body || ""));
          const latestBuild = mb ? parseInt(mb[1], 10) : 0;
          const mt = /v?(\d+)\.(\d+)\.(\d+)/.exec(j.tag_name || "");
          const tagNum = mt ? parseInt(mt[1], 10) * 1e6 + parseInt(mt[2], 10) * 1e3 + parseInt(mt[3], 10) : 0;
          const mv = /(\d+)\.(\d+)\.(\d+)/.exec(String(local.version || ""));
          const localNum = mv ? parseInt(mv[1], 10) * 1e6 + parseInt(mv[2], 10) * 1e3 + parseInt(mv[3], 10) : 0;
          const newer = (latestBuild && latestBuild > (parseInt(local.build, 10) || 0)) || (tagNum && localNum && tagNum > localNum);
          if (newer) showUpdateBar();
        }))
      .catch(() => {});
  }

  const ERRLOG = [];
  let RECOVERY_SHOWN = false;
  function recoveryCard(reason) {
    if (RECOVERY_SHOWN) return;
    RECOVERY_SHOWN = true;
    try {
      const host = document.body;
      if (!host) return;
      let box = document.getElementById("crash-card");
      if (!box) {
        box = document.createElement("div");
        box.id = "crash-card";
        box.setAttribute("role", "alert");
        host.appendChild(box);
      }
      box.innerHTML =
        '<div class="crash-in">' +
        '<b>وقع مشكل فالتطبيق</b>' +
        '<p>البيانات ديالك ما ضاعتش. عاود حمّل الصفحة، وإلا حيّد الكاش وعاود.</p>' +
        (reason ? '<code class="crash-why">' + esc(String(reason).slice(0, 120)) + '</code>' : '') +
        '<div class="crash-acts">' +
        '<button type="button" id="crash-reload" class="btn btn-primary btn-sm">عاود حمّل</button>' +
        '<button type="button" id="crash-reset" class="btn btn-ghost btn-sm">حيّد الكاش</button>' +
        '</div></div>';
      document.getElementById("crash-reload").addEventListener("click", () => location.reload());
      document.getElementById("crash-reset").addEventListener("click", () => {
        try { if ("caches" in window) caches.keys().then((k) => k.forEach((n) => caches.delete(n))); } catch (e) {}
        try { if (navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then((r) => r.forEach((x) => x.unregister())); } catch (e) {}
        setTimeout(() => location.reload(), 300);
      });
    } catch (e) { /* nothing left to do */ }
  }
  function looksBlank() {
    try {
      const body = document.body;
      if (!body) return true;
      if (document.getElementById("crash-card")) return false;
      const shell = document.getElementById("shell");
      const auth = document.getElementById("auth");
      const shellLive = shell && !shell.hidden && (shell.innerText || "").trim().length > 0;
      const authLive = auth && !auth.hidden && (auth.innerText || "").trim().length > 0;
      return !(shellLive || authLive);
    } catch (e) { return false; }
  }
  function noteError(where, err) {
    const msg = where + ": " + (err && err.message ? err.message : String(err));
    ERRLOG.push(msg);
    if (ERRLOG.length > 20) ERRLOG.shift();
    setTimeout(() => { if (looksBlank()) recoveryCard(msg); }, 900);
  }
  window.__gymboErrors = () => ERRLOG.slice();
  window.addEventListener("error", (e) => noteError("error", e.error || e.message));
  window.addEventListener("unhandledrejection", (e) => noteError("promise", e.reason));


  /* ---------------- Arabic counts ----------------
     1 واحد/وحدة، 2 مثنى، 3–10 جمع، 11+ مفرد. العربية ما كتقولش "2 يوم". */
  const AR_N = {
    day: { f: ["يوم", "يومين", "أيام", "يوم"], g: "m" },
    session: { f: ["حصة", "حصتين", "حصص", "حصة"], g: "f" },
    muscle: { f: ["عضلة", "عضلتين", "عضلات", "عضلة"], g: "f" },
    machine: { f: ["ماكينة", "ماكينتين", "ماكينات", "ماكينة"], g: "f" },
    exercise: { f: ["تمرين", "تمرينين", "تمارين", "تمرين"], g: "m" },
    recipe: { f: ["وصفة", "وصفتين", "وصفات", "وصفة"], g: "f" },
    set: { f: ["سيري", "سيري", "سيريات", "سيري"], g: "m" },
    hour: { f: ["ساعة", "ساعتين", "سوايع", "ساعة"], g: "f" },
    minute: { f: ["دقيقة", "دقيقتين", "دقايق", "دقيقة"], g: "f" }
  };
  function arNoun(n, k) {
    const e = AR_N[k], v = Math.abs(Number(n) || 0);
    if (v === 1) return e.f[0];
    if (v === 2) return e.f[1];
    if (v >= 3 && v <= 10) return e.f[2];
    return e.f[3];
  }
  function arCount(n, k) {
    const e = AR_N[k], v = Math.abs(Number(n) || 0);
    if (v === 1) return e.f[0] + (e.g === "f" ? " وحدة" : " واحد");
    if (v === 2) return e.f[1];
    return v + " " + arNoun(v, k);
  }
  /* للوقت: "ساعة" ماشي "ساعة وحدة" */
  function arSpan(n, k) {
    const v = Math.abs(Number(n) || 0);
    return v >= 3 ? v + " " + arNoun(v, k) : arNoun(v, k);
  }
  function arWeekSessions(n) {
    const v = Math.abs(Number(n) || 0);
    if (v === 1) return "حصة وحدة فالأسبوع";
    if (v === 2) return "حصتين فالأسبوع";
    if (v >= 3 && v <= 10) return v + " حصص فالأسبوع";
    return v + " حصة فالأسبوع";
  }
  function arSessionsLogged(n) {
    const v = Math.abs(Number(n) || 0);
    if (v === 1) return "حصة وحدة مسجلة";
    if (v === 2) return "حصتين مسجلتين";
    if (v >= 3 && v <= 10) return v + " حصص مسجلة";
    return v + " حصة مسجلة";
  }
  function arMachineTech(n) {
    const v = Math.abs(Number(n) || 0);
    return v >= 3 && v <= 10 ? arNoun(v, "machine") + " وتقنيات" : arNoun(v, "machine") + " وتقنية";
  }

  /* ---------------- state ---------------- */
  const seed = () => ({
    profile: null,
    local: false,
    sessions: [
      { id: "s1", day: 1, time: "18:30", muscle: "chest", example: true },
      { id: "s2", day: 3, time: "18:30", muscle: "back", example: true },
      { id: "s3", day: 6, time: "10:00", muscle: "legs", example: true }
    ],
    settings: { notify: false },
    fired: {},
    player: { track: 0, time: 0, shuffle: false, repeat: false },
    logs: {},
    device: "dev-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4),
    spotify: { url: "" }
  });

  let state = load();
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return seed();
      const s = JSON.parse(raw);
      const base = seed();
      return Object.assign(base, s, {
        settings: Object.assign(base.settings, s.settings || {}),
        player: Object.assign(base.player, s.player || {}),
        spotify: Object.assign(base.spotify, s.spotify || {})
      });
    } catch (e) {
      return seed();
    }
  }
  function save() {
    if (isNativeApp()) setTimeout(() => { try { syncNativeReminders(); } catch (e) {} }, 400);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
    if (state.settings && state.settings.push) setTimeout(syncPush, 400);
    cloudLogWrite();
  }

  /* ---------------- log sync (Firestore under his account) ---------------- */
  let logSyncTimer = null;
  function pruneLogs(logs) {
    const keep = 90;
    const out = {};
    for (const ex of Object.keys(logs || {})) {
      const days = logs[ex] || {};
      const keys = Object.keys(days).sort().slice(-keep);
      if (!keys.length) continue;
      out[ex] = {};
      for (const k of keys) {
        const sets = (days[k] && days[k].sets ? days[k].sets : []).filter((s) => s.w || s.r || s.done);
        out[ex][k] = { sets: sets, t: (days[k] && days[k].t) || 0 };
      }
    }
    return out;
  }
  function cloudLogWrite() {
    if (!fbReady || !fbDb || !fbFs || !state.profile || !state.profile.uid || state.local) return;
    clearTimeout(logSyncTimer);
    logSyncTimer = setTimeout(() => {
      fbFs.setDoc(fbFs.doc(fbDb, "workouts", state.profile.uid), { logs: pruneLogs(state.logs), updated: Date.now() })
        .catch(() => { /* offline: the device copy stays the source of truth */ });
    }, 1500);
  }
  function cloudLogRead() {
    if (!fbReady || !fbDb || !fbFs || !state.profile || !state.profile.uid || state.local) return;
    fbFs.getDoc(fbFs.doc(fbDb, "workouts", state.profile.uid)).then((snap) => {
      if (!snap.exists()) return;
      const remote = (snap.data() && snap.data().logs) || {};
      const merged = Object.assign({}, remote);
      const local = state.logs || {};
      for (const ex of Object.keys(local)) {
        merged[ex] = Object.assign({}, remote[ex] || {}, local[ex]);
      }
      state.logs = merged;
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
      if (/^#muscle\//.test(location.hash || "")) route();
    }).catch(() => { /* stays on the device copy */ });
  }

  const muscleById = (id) => D.muscles.filter((m) => m.id === id)[0] || null;

  /* ---------------- exercise library (loaded after first paint) ---------------- */
  const CAT = { total: 0, counts: {}, byMuscle: {}, det: {}, started: null };
  function loadCatalog() {
    if (CAT.started) return CAT.started;
    CAT.started = fetch("data/catalog.json", { cache: "no-cache" })
      .then((r) => r.json())
      .then((j) => {
        CAT.total = j.total;
        CAT.counts = j.counts || {};
        j.ex.forEach((x) => { (CAT.byMuscle[x[3]] = CAT.byMuscle[x[3]] || []).push(x); });
        return j;
      })
      .catch((e) => { CAT.started = null; throw e; });
    return CAT.started;
  }
  function loadDetail(m) {
    if (CAT.det[m]) return Promise.resolve(CAT.det[m]);
    return fetch("data/m/" + m + ".json", { cache: "no-cache" })
      .then((r) => r.json())
      .then((j) => { CAT.det[m] = j; return j; });
  }

  /* ---------------- toast ---------------- */
  let toastT = 0;
  function toast(msg, actLabel, actFn) {
    const el = $("#toast");
    if (actLabel && actFn) {
      el.classList.add("has-act");
      el.innerHTML = `<span>${esc(msg)}</span><button class="toast-act" type="button">${esc(actLabel)}</button>`;
      const btn = el.querySelector(".toast-act");
      btn.addEventListener("click", () => { clearTimeout(toastT); el.classList.remove("show"); actFn(); });
    } else {
      el.classList.remove("has-act");
      el.textContent = msg;
    }
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), actLabel ? 6000 : 2600);
  }

  /* ---------------- auth ---------------- */
  let fbAuth = null;
  let fbReady = false;
  let fbDb = null;
  let fbFs = null;
  let pushSub = null;
  const fbConfigured = () => !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey);

  function showAuth() {
    $("#auth").hidden = false;
    $("#shell").hidden = true;
  }
  function authNote(msg) {
    const el = $("#auth-note");
    if (!el) return;
    el.textContent = msg;
    el.style.color = "#b79bff";
  }
  function setTitle() {
    try { document.title = isEN() ? "gymbo — your gym companion" : "gymbo — رفيقك فالجيم"; } catch (e) {}
  }
  function showApp() {
    setTitle();
    $("#auth").hidden = true;
    $("#shell").hidden = false;
    paintProfile();
    route();
  }

  /* initials on a solid fill, as a data uri so it can never 404 */
  function avatarFallback(name) {
    const letter = String(name || "أ").trim().charAt(0).toUpperCase() || "أ";
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#7D39EB"/><text x="32" y="42" text-anchor="middle" font-family="system-ui,sans-serif" font-size="30" font-weight="700" fill="#ffffff">' + letter + "</text></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function paintProfile() {
    const p = state.profile || {};
    const name = (p.name || "أنا").split(" ")[0];
    $("#profile-name").textContent = name;
    const av = $("#avatar");
    if (p.photo) {
      av.src = p.photo;
      av.alt = name;
    } else {
      /* never leave a src-less img: it paints as a broken-image box on android */
      av.src = avatarFallback(name);
      av.alt = name;
      av.style.background = "linear-gradient(135deg,#7d39eb,#2a1160)";
    }
  }

  /* ---------------- web push (reminders with the app closed) ---------------- */
  function urlB64ToU8(base64) {
    const pad = "=".repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function savePushDoc(sub) {
    if (!fbDb || !fbFs) return false;
    const j = sub.toJSON();
    await fbFs.setDoc(fbFs.doc(fbDb, "push_subs", state.device), {
      endpoint: j.endpoint,
      keys: j.keys,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Casablanca",
      sessions: state.sessions.map((x) => ({ day: x.day, time: x.time, muscle: x.muscle, muscles: sessionMuscles(x) })),
      uid: (state.profile && state.profile.uid) || "",
      updatedAt: Date.now()
    }, { merge: true });
    return true;
  }

  async function enablePush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      toast("هاد المتصفح ما كيدعمش التذكيرات فاش التطبيق مسدود.");
      return false;
    }
    if (!fbDb && fbConfigured() && state.profile && state.profile.uid && !state.local) await initFirebase();
    if (!fbDb) {
      toast("خاصك تدخل بحساب Google باش نقدرو نصيفطو التذكير.");
      return false;
    }
    if (!window.VAPID_PUBLIC_KEY) {
      toast("التذكيرات ماشي مضبوطين فهاد النسخة.");
      return false;
    }
    let perm = Notification.permission;
    if (perm !== "granted") perm = await Notification.requestPermission();
    if (perm !== "granted") {
      toast("ما عطيتيش الإذن ديال الإشعارات.");
      return false;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlB64ToU8(window.VAPID_PUBLIC_KEY)
        });
      }
      pushSub = sub;
      let ok = false;
      try { ok = await savePushDoc(sub); } catch (err) { ok = false; }
      if (!ok) {
        state.settings.push = false;
        state.settings.pushError = true;
        save(); route();
        toast("ما قدرناش نسجلو التذكير. استعمل تصدير .ics.");
        return false;
      }
      state.settings.push = true;
      state.settings.pushError = false;
      save();
      toast("التذكيرات متفعلة — غادي توصلك حتى إلا كان التطبيق مسدود.");
      route();
      return true;
    } catch (e) {
      toast("ما قدرناش نفعلو التذكيرات: " + (e && e.message ? e.message : "خطأ"));
      return false;
    }
  }

  async function syncPush() {
    if (!state.settings.push || !fbDb) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { pushSub = sub; await savePushDoc(sub); }
    } catch (e) { /* silent: the schedule still works locally */ }
  }

  async function initFirebase() {
    if (!fbConfigured()) return false;
    try {
      const [{ initializeApp }, authMod, fsMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
      ]);
      const app = initializeApp(window.FIREBASE_CONFIG);
      fbAuth = authMod.getAuth(app);
      fbFs = fsMod;
      try { fbDb = fsMod.getFirestore(app); } catch (e) { fbDb = null; }
      fbReady = true;
      try { await authMod.setPersistence(fbAuth, authMod.browserLocalPersistence); } catch (e) { /* storage blocked */ }
      try {
        const res = await authMod.getRedirectResult(fbAuth);
        if (res && res.user) {
          state.profile = {
            uid: res.user.uid,
            name: res.user.displayName || (res.user.email || "").split("@")[0],
            email: res.user.email || "",
            photo: res.user.photoURL || ""
          };
          state.local = false;
          save();
          showApp();
          cloudLogRead();
        }
        if (/[?&](apiKey|oobCode)=/.test(location.search)) {
          history.replaceState(null, "", location.pathname + location.hash);
        }
        var pend = 0;
        try { pend = parseInt(sessionStorage.getItem("gymbo.auth.pending") || "0", 10); } catch (e0) {}
        if (!(res && res.user) && pend && Date.now() - pend < 300000) {
          try { sessionStorage.removeItem("gymbo.auth.pending"); } catch (e0) {}
          authNote("ما كملش الدخول بحساب Google. عاود جرّب، ولا كمّل بلا حساب.");
        }
      } catch (e) {
        const code = (e && e.code) || "";
        if (code === "auth/unauthorized-domain") authNote("هاد الدومين ماشي مصرح بيه فـFirebase Authentication. زيد akramcrypto.github.io فقائمة الدومينات.");
        else if (code === "auth/network-request-failed") authNote("ما كاينش اتصال. عاود جرّب ملي يرجع الإنترنت.");
        else if (code) authNote("ما كملش الدخول بحساب Google (" + code + "). جرّب مرة أخرى.");
      }
      authMod.onAuthStateChanged(fbAuth, (user) => {
        if (user) {
          state.profile = {
            uid: user.uid,
            name: user.displayName || (user.email || "").split("@")[0],
            email: user.email || "",
            photo: user.photoURL || ""
          };
          state.local = false;
          try { sessionStorage.removeItem("gymbo.auth.pending"); } catch (e0) {}
          save();
          showApp();
          cloudLogRead();
        } else {
          if (state.local && state.profile) { showApp(); return; }
          if (state.profile && state.profile.uid) { showApp(); return; }
          state.profile = null;
          save();
          if (/[?&]demo=1/.test(location.search)) localSignIn();
          else showAuth();
        }
      });
      return true;
    } catch (e) {
      console.warn("firebase init failed", e);
      return false;
    }
  }

  const isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");

  async function googleSignIn() {
    if (!fbReady) {
      const gb = $("#btn-google");
      if (gb) { gb.disabled = true; gb.style.opacity = ".6"; }
      authNote("كنوصلو بـGoogle…");
      const ok = await initFirebase();
      if (gb) { gb.disabled = false; gb.style.opacity = ""; }
      if (!ok) {
        toast("Google ما مفعّلش فهاد النسخة. كمّل محلياً.");
        authNote("Google ما قدرناش نحمّلوه دابا. كمّل بلا حساب — كلشي كيتسجل فهاد التيليفون.");
        return;
      }
      authNote("الحساب كيحفظ سميتك وتفضيلاتك. بلا حساب، كلشي كيبقى فهاد التيليفون.");
    }
    let authMod;
    try {
      authMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
    } catch (e) {
      toast("ما قدرناش نحمّلو Google. تحقق من الإنترنت وعاود.");
      return;
    }
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    /* inside the app: native Google sign-in. The account picker is drawn by the
       platform, the id token comes back here, and Firebase finishes it with
       signInWithCredential. No browser, no redirect, no white page. */
    if (isNativeApp()) {
      /* Capacitor only fills Plugins.X when the plugin's own JS has registered
         itself, which a plain script page never does - register it by hand */
      const GA = nativePlugin("GoogleAuth");
      if (GA) {
        try {
          await GA.init({ clientId: GOOGLE_WEB_CLIENT_ID, scopes: ["profile", "email"], grantOfflineAccess: false });
          const gUser = await GA.signIn();
          const idToken = gUser && gUser.authentication && gUser.authentication.idToken;
          if (!idToken) throw new Error("no-id-token");
          await authMod.signInWithCredential(fbAuth, authMod.GoogleAuthProvider.credential(idToken));
          return;
        } catch (eg) {
          const msg = String((eg && (eg.code || eg.message)) || eg);
          try { noteError("google native", eg); } catch (e0) {}
          if (/10|DEVELOPER_ERROR/i.test(msg)) {
            authNote("Google مازال ما تعرّفش على التطبيق. عاود جرّب من بعد شي دقايق — إلا بقا الحال قول ليا.");
          } else if (/12501|cancel|SIGN_IN_CANCELLED/i.test(msg)) {
            authNote("ما اخترتيش حساب. عاود جرّب، ولا كمّل بلا حساب.");
          } else {
            authNote("الدخول بحساب Google ما كملش. عاود جرّب، ولا كمّل بلا حساب.");
          }
          return;
        }
      }
    }
    /* inside the app there is no browser hop: if the native plugin is somehow
       missing we say so plainly instead of sending him to a page that cannot work */
    if (isNativeApp()) {
      authNote("تسجيل الدخول بحساب Google ماشي متوفر فهاد النسخة. كمّل بلا حساب، ولا عاود حمّل التطبيق.");
      toast("Google ماشي متوفر فهاد النسخة. كمّل بلا حساب.");
      return;
    }
    try {
      await authMod.signInWithPopup(fbAuth, provider);
      return;
    } catch (e) {
      const code = (e && e.code) || "";
      if (code === "auth/popup-closed-by-user") { toast("تسد البوب-أب قبل ما نكملو."); return; }
      if (code === "auth/unauthorized-domain") {
        authNote("هاد الدومين ماشي مصرح بيه فـFirebase Authentication. زيد akramcrypto.github.io فقائمة الدومينات.");
        return;
      }
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment" || code === "auth/cancelled-popup-request" || code === "auth/web-storage-unsupported") {
        try { try { sessionStorage.setItem("gymbo.auth.pending", String(Date.now())); } catch (e0) {} await authMod.signInWithRedirect(fbAuth, provider); return; }
        catch (e2) { authNote("ما قدرناش نفتحو نافذة الدخول. جرّب من المتصفح، ماشي من التطبيق."); return; }
      }
      toast("ما قدرناش ندخلو بحساب Google. عاود جرّب ولا كمّل محلياً.");
    }
  }

  function localSignIn() {
    state.local = true;
    state.profile = state.profile || { name: "", local: true };
    save();
    showApp();
  }

  /* ---------------- notifications ---------------- */
  const firedKey = (sid, d) => d + ":" + sid;

  function nativeLN() {
    try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null; } catch (e) { return null; }
  }
  let remindersBusy = false;
  async function syncNativeReminders() {
    if (!isNativeApp()) return;
    const LN = nativeLN();
    if (!LN || remindersBusy) return;
    remindersBusy = true;
    try {
      try {
        const pend = await LN.getPending();
        const list = (pend && pend.notifications) || [];
        if (list.length) await LN.cancel({ notifications: list.map((n) => ({ id: n.id })) });
      } catch (e) {}
      if (!state.settings || !state.settings.notify) return;
      /* android 12+ turns a weekly repeat into an inexact alarm that doze can push
         back a long way, so schedule the next few occurrences as one-shots and top
         them up every time the app opens */
      const out = [];
      const nTitle = isEN() ? "Session time" : "وقت الحصة";
      const nEmpty = isEN() ? "Session" : "حصة";
      const now = Date.now();
      (state.sessions || []).forEach((s, i) => {
        const parts = String(s.time || "18:30").split(":");
        const hh = parseInt(parts[0], 10), mm = parseInt(parts[1], 10);
        if (!isFinite(hh) || !isFinite(mm)) return;
        const day = Number(s.day) % 7;
        for (let k = 0; k < 4; k++) {
          const d = new Date();
          d.setHours(hh, mm, 0, 0);
          const delta = (day - d.getDay() + 7) % 7;
          d.setDate(d.getDate() + delta + k * 7);
          if (d.getTime() <= now + 60000) continue;
          out.push({
            id: 1000 + i * 10 + k,
            title: nTitle,
            body: (sessionTitle(s) || nEmpty) + " — " + s.time,
            schedule: { at: d, allowWhileIdle: true },
            smallIcon: "ic_stat_gymbo",
            iconColor: "#C6FF33"
          });
        }
      });
      if (out.length) await LN.schedule({ notifications: out });
    } catch (e) {
      /* a reminder that fails must leave a trace, not vanish silently */
      try { noteError("reminders", e); } catch (e2) {}
      try { toast("ما قدرناش نبرمجو التذكير. عاود فعّل الإشعارات."); } catch (e3) {}
    }
    finally { remindersBusy = false; }
  }
  async function enableNotifications() {
    if (isNativeApp()) {
      const LN = nativeLN();
      if (!LN) { toast("الإشعارات ما تحمّلاتش فهاد النسخة."); return false; }
      try {
        let p = await LN.checkPermissions();
        if (p.display !== "granted") p = await LN.requestPermissions();
        /* exact alarms need their own grant on android 13+; without it the
           reminder still fires, just not to the minute */
        try {
          if (typeof LN.checkExactNotificationSetting === "function") {
            const ex = await LN.checkExactNotificationSetting();
            if (ex && ex.exact_alarm !== "granted" && typeof LN.changeExactNotificationSetting === "function") await LN.changeExactNotificationSetting();
          }
        } catch (eEx) { /* refused: reminders stay inexact rather than not at all */ }
        if (p.display !== "granted") { toast("الإشعارات ممنوعة. فعّلها من إعدادات التيليفون."); return false; }
      } catch (e) { toast("ما قدرناش نفعّلو الإشعارات."); return false; }
      state.settings.notify = true;
      save();
      await syncNativeReminders();
      toast("الإشعارات مفعّلة. غادي نفكرك فكل حصة.");
      return true;
    }
    if (!("Notification" in window)) { toast("التيليفون ما كيدعمش الإشعارات."); return false; }
    let perm = Notification.permission;
    if (perm !== "granted") {
      try { perm = await Notification.requestPermission(); } catch (e) { perm = "denied"; }
    }
    if (perm !== "granted") {
      toast("الإشعارات ممنوعة. فعّلها من إعدادات التيليفون.");
      return false;
    }
    state.settings.notify = true;
    save();
    toast("الإشعارات مفعّلة. غادي نفكرك فكل حصة.");
    return true;
  }

  function showNotification(title, body) {
    if (isNativeApp()) {
      const LN = nativeLN();
      if (LN) { try { LN.schedule({ notifications: [{ id: Math.floor(Date.now() / 1000) % 100000, title: title, body: body, smallIcon: "ic_stat_gymbo", iconColor: "#C6FF33" }] }); } catch (e) {} return; }
    }
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const opts = {
      body: body,
      icon: "assets/img/icon-192.png",
      badge: "assets/img/icon-192.png",
      tag: "qa3a-session",
      dir: "rtl",
      lang: "ar",
      requireInteraction: true,
      vibrate: [120, 60, 120]
    };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => {
        try { reg.showNotification(title, opts); } catch (e) { try { new Notification(title, opts); } catch (e2) {} }
      }).catch(() => { try { new Notification(title, opts); } catch (e) {} });
    } else {
      try { new Notification(title, opts); } catch (e) {}
    }
  }

  function minutesUntil(session, now) {
    const day = now.getDay();
    const diffDays = (session.day - day + 7) % 7;
    const [h, m] = session.time.split(":").map(Number);
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffDays, h, m, 0, 0);
    if (diffDays === 0 && target.getTime() < now.getTime() - 90 * 60000) {
      target.setDate(target.getDate() + 7);
      return { mins: Math.round((target - now) / 60000), target: target, today: false };
    }
    return { mins: Math.round((target - now) / 60000), target: target, today: diffDays === 0 };
  }

  /* a session can cover several muscles; the old single value is a one-item list */
  function sessionMuscles(s) {
    if (!s) return [];
    const list = Array.isArray(s.muscles) ? s.muscles.filter(Boolean) : [];
    if (list.length) return list;
    return s.muscle ? [s.muscle] : [];
  }
  function sessionMuscleNames(s) {
    return sessionMuscles(s).map((id) => { const m = muscleById(id); return m ? m.ar : ""; }).filter(Boolean);
  }
  function sessionTitle(s) {
    const n = sessionMuscleNames(s);
    return n.length ? n.join(" + ") : "حصة";
  }
  function sessionById(id) {
    return state.sessions.filter((x) => x.id === id)[0] || null;
  }

  function nextSession(now) {
    now = now || new Date();
    if (!state.sessions.length) return null;
    let best = null;
    state.sessions.forEach((s) => {
      const u = minutesUntil(s, now);
      if (!best || u.mins < best.mins) best = { session: s, mins: u.mins, target: u.target };
    });
    return best;
  }

  function tick() {
    const now = new Date();
    // fire due reminders
    state.sessions.forEach((s) => {
      if (s.day !== now.getDay()) return;
      const [h, m] = s.time.split(":").map(Number);
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
      const diff = now - t;
      const dayKey = now.toISOString().slice(0, 10);
      if (diff >= 0 && diff < 120000 && !state.fired[firedKey(s.id, dayKey)]) {
        state.fired[firedKey(s.id, dayKey)] = 1;
        save();
        const mu = sessionTitle(s);
        showNotification("وقت الحصة", mu + " — " + s.time + ". سير سخّن 5 دقايق.");
        toast("وقت الحصة: " + mu + " — " + s.time);
        const dot = $("#bell-dot");
        if (dot) dot.hidden = false;
      }
    });
    // countdown refresh on home
    const ring = $("#next-count");
    if (ring) paintNext(true);
    const clk = $("#active-clock");
    if (clk && state.active) clk.textContent = elapsedText(state.active.start);
  }

  /* ---------------- router ---------------- */
  function route() {
    CURRENT_PAGE = "";
    /* while a session is running the coach button must not sit on top of the
       set controls, so the floating button steps aside until the session ends */
    document.body.classList.toggle("in-session", !!state.active);
    if (!$("#sheet").hidden) closeSheet();
    if (!state.profile) { showAuth(); return; }
    $("#auth").hidden = true;
    $("#shell").hidden = false;
    /* opening the app lands on today's session: one screen, one start button */
    if (!location.hash || location.hash === "#") {
      try { history.replaceState(null, "", location.pathname + location.search + "#today"); } catch (e) {}
    }
    const hash = (location.hash || "#today").replace(/^#/, "");
    const [page, arg] = hash.split("/");
    const view = $("#view");
    $$(".tab").forEach((t) => {
      const tab = t.getAttribute("data-tab");
      const on = tab === page
        || (tab === "today" && (page === "today" || page === "home" || page === "progress"))
        || (tab === "muscles" && page === "muscle")
        || (tab === "schedule" && page === "session");
      t.classList.toggle("active", on);
    });
    try { renderView(page, arg, view); }
    catch (err) {
      noteError("view " + page, err);
      view.innerHTML = '<div class="empty"><b>ما قدرناش نعرضو هاد الشاشة</b>عاود جرّب، ولا رجع للرئيسية.' +
        '<div style="display:flex;gap:8px;justify-content:center;margin-top:12px">' +
        '<a class="btn btn-primary btn-sm" href="#today">الرئيسية</a>' +
        '<button class="btn btn-ghost btn-sm" type="button" onclick="location.reload()">عاود حمّل</button></div></div>';
    }
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    bindView();
  }

  /* one place that draws a page, so one place can catch it failing */
  function renderView(page, arg, view) {
    if (page === "today") { view.innerHTML = viewToday(); paintExercises(todayIds()); }
    else if (page === "progress") { view.innerHTML = viewProgress(); }
    else if (page === "muscle" && arg) { view.innerHTML = viewMuscle(arg); paintExercises(arg); }
    else if (page === "session" && arg) { view.innerHTML = viewSession(arg); paintExercises(sessionMuscles(sessionById(arg))); }
    else if (page === "schedule") { view.innerHTML = viewSchedule(); }
    else if (page === "food") { view.innerHTML = viewFood(); }
    else if (page === "music") { CURRENT_PAGE = "music"; view.innerHTML = viewMusic(); afterMusic(); }
    else if (page === "muscles") { view.innerHTML = viewMuscles(); afterFind(); }
    else { view.innerHTML = viewHome(); paintNext(); }
  }

  /* ---------------- views ---------------- */
  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return "صباح الخير";
    if (h < 17) return "نهارك مزيان";
    if (h < 21) return "مساء الخير";
    return "مساء الخير";
  }

  function viewHome() {
    const p = state.profile || {};
    const firstName = (p.name || "").split(" ")[0].trim();
    const todayIdx = new Date().getDay();
    const todayCount = state.sessions.filter((s) => s.day === todayIdx).length;
    const machineCount = CAT.total ? String(CAT.total) : "—";
    const conn = navigator.connection || {};
    const small = window.matchMedia("(max-width: 899px)").matches;
    const lightNet = small || conn.saveData === true || /(^|-)(2g|3g)$/.test(conn.effectiveType || "") || /[?&]slownet=1/.test(location.search);
    return `
    <section class="hero">
      ${lightNet ? `<img class="hero-vid hero-poster" src="assets/img/hero-800.webp?v=2" width="800" height="533" alt="" decoding="async" fetchpriority="high">` : `<video class="hero-vid" src="assets/video/hero.mp4" autoplay muted loop playsinline preload="metadata" poster="assets/img/hero-800.webp?v=2" width="800" height="533"></video>`}
      <div class="hero-inner">
        <span class="eyebrow">gymbo</span>
        <h1>${esc(greeting())}${firstName ? ` <em>${esc(firstName)}</em>` : ""}</h1>
        <p>${todayCount ? "عندك حصة اليوم. العضلة، الماكينات، والتقنية كلشي هنا." : "ما عندكش حصة اليوم. شوف الجدول ولا اختار عضلة وبدا."}</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-sm" href="#schedule">الجدول ديالي</a>
          <a class="btn btn-ghost btn-sm" href="#muscles">العضلات</a>
        </div>
      </div>
    </section>

    <div id="next-wrap">${nextCard()}</div>

    <div class="stats">
      <div class="stat glass"><b class="num">${state.sessions.length}</b><span>${arNoun(state.sessions.length, "session")} فالأسبوع</span></div>
      <div class="stat glass"><b class="num">${D.muscles.length}</b><span>${arNoun(D.muscles.length, "muscle")}</span></div>
      <div class="stat glass"><b class="num">${machineCount}</b><span>${arMachineTech(machineCount)}</span></div>
    </div>

    <div class="section-head">
      <div><h2>العضلات</h2><p>دخول على كل عضلة، الماكينات والتقنية ديالها</p></div>
      <a class="pill green" href="#muscles">كلشي</a>
    </div>
    <div class="grid">
      ${D.muscles.slice(0, 4).map(muscleCard).join("")}
    </div>

    <div class="section-head">
      <div><h2>الماكلة</h2><p>قبل وبعد الحصة</p></div>
      <a class="pill green" href="#food">الوصفات</a>
    </div>
    <div class="grid">
      ${D.recipes.filter((r) => r.type === "post").slice(0, 2).map(recipeCard).join("")}
    </div>
    ${footerNote()}`;
  }

  function nextCard() {
    const n = nextSession();
    if (!n) {
      return `<div class="next glass"><div class="next-body"><span class="label">ما عندكش حصص</span><h3>زيد حصة فالأسبوع</h3><p>اختار النهار، الوقت، والعضلة — ونفكرك ملي يجي الوقت.</p></div><a class="btn btn-primary btn-sm" href="#schedule" style="width:auto">زيد</a></div>`;
    }
    const mu = sessionTitle(n.session);
    const live = n.mins <= 0; /* the session has started; minutesUntil keeps it here for 90 minutes */
    const mins = Math.max(0, n.mins);
    const hrs = Math.floor(mins / 60);
    const days = Math.round(hrs / 24); /* 47 hours away reads as 2 days, not 1 */
    const label = live ? "دابا" : (days >= 1 ? "من بعد " + arCount(days, "day") : (hrs >= 1 ? "من بعد " + arSpan(hrs, "hour") + (mins % 60 ? " و " + arSpan(mins % 60, "minute") : "") : "من بعد " + arSpan(mins, "minute")));
    const isToday = n.session.day === new Date().getDay();
    const ringText = live ? "دابا" : (isToday ? (hrs >= 1 ? hrs + "س" : mins + "د") : (days >= 3 ? days + " " + arNoun(days, "day") : arNoun(days, "day")));
    const topLabel = live ? "الحصة دابا" : (isToday ? "الحصة الجاية اليوم" : "الحصة الجاية");
    const dash = live ? 0 : 207 - Math.min(207, (mins % 1440) / 1440 * 207);
    return `<div class="next glass">
      <div class="next-ring">
        <svg viewBox="0 0 78 78"><circle class="bg" cx="39" cy="39" r="33"/><circle class="fg" id="next-count" cx="39" cy="39" r="33" stroke-dasharray="207" stroke-dashoffset="${dash}"/></svg>
        <b class="num">${ringText}</b>
      </div>
      <div class="next-body">
        <span class="label">${topLabel}</span>
        <h3><a class="next-link" href="#session/${esc(n.session.id)}">${esc(mu)}</a></h3>
        <p>${esc(D.days[n.session.day])} · ${label} <span class="time num">· ${esc(n.session.time)}</span></p>
      </div>
    </div>`;
  }

  function paintNext(quiet) {
    const wrap = $("#next-wrap");
    if (!wrap) return;
    wrap.innerHTML = nextCard();
  }

  function muscleCard(m) {
    return `<a class="muscle" href="#muscle/${m.id}">
      <img src="${m.img}" alt="${esc(m.ar)}" width="${m.imgW || 400}" height="${m.imgH || 500}" loading="lazy" decoding="async">
      <div class="muscle-body">
        ${isEN() ? "" : `<div class="fr">${esc(m.fr)}</div>`}
        <h3>${esc(m.ar)}</h3>
        <div class="meta"><span class="pill">${CAT.counts[m.id] ? arCount(CAT.counts[m.id], "exercise") : "…"}</span></div>
      </div>
    </a>`;
  }

  /* ---------------- exercise finder ---------------- */
  const EQ_LABEL = { all: "كلشي", bar: "بار", db: "ألطير", machine: "ماشين", cable: "كابل", bw: "وزن الجسم" };
  const EQ_PARTS = {
    "بار": ["bar"], "تي بار": ["bar"], "باراليل": ["bar"], "بار عريض": ["bar"], "بار ديال التراكسيون": ["bar"],
    "ألطير": ["db"], "دوم": ["db"],
    "ماشين": ["machine"], "ماشين فراشة": ["machine"], "ماشين ديفلوپي": ["machine"], "ماشين صدر": ["machine"],
    "سميث": ["machine"], "پلاكة": ["machine"], "جهاز هايبر": ["machine"],
    "كابل": ["cable"], "في بار": ["cable"],
    "وزن الجسم": ["bw"], "فوطة": ["bw"], "وزن": ["bw"]
  };
  // one honest exception: flutter kicks are a bodyweight movement done lying on a bench
  const EQ_EXCEPTIONS = { "0116": ["bw"] };

  const stripAr = (s) => String(s || "")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ئ/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه");

  const TR = { "ا": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "dh",
    "ر": "r", "ز": "z", "س": "s", "ش": "ch", "ص": "s", "ض": "d", "ط": "t", "ظ": "dh", "ع": "3", "غ": "gh",
    "ف": "f", "ق": "9", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "ou", "ي": "i", "ء": "2",
    "پ": "p", "چ": "ch", "گ": "g", "ڤ": "v" };
  // a search box has to survive how people actually type: diflupi, difloupi, diflwpi
  function latinOf(ar) {
    const raw = stripAr(ar).split("").map((c) => (TR[c] !== undefined ? TR[c] : c)).join("");
    const plain = raw.replace(/3/g, "a").replace(/7/g, "h").replace(/9/g, "q").replace(/2/g, "");
    const tight = plain.replace(/ou/g, "u");
    return raw + " " + plain + " " + tight;
  }
  const skel = (w) => String(w || "").toLowerCase().replace(/[aeiouwy0-9]/g, "").replace(/q/g, "k").replace(/c/g, "k").replace(/x/g, "ks").replace(/(.)\1+/g, "$1");
  const fold = (s) => String(s || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, " ").trim();

  const FR_SYN = {
    "developpe": ["ديفلوپي", "press", "diflupi"],
    "developpe couche": ["بنش", "bench", "press"],
    "couche": ["بنش", "bench"],
    "incline": ["مايل", "incline"],
    "curl": ["كيرل", "curl"],
    "tirage": ["سحب", "pull", "tiraj"],
    "rowing": ["تجديف", "row"],
    "squat": ["سكوات", "squat"],
    "presse": ["بريسة", "press"],
    "souleve": ["ديادليفت", "deadlift"],
    "terre": ["ديادليفت", "deadlift"],
    "elevation": ["رفع", "raise"],
    "elevations": ["رفع", "raise"],
    "pompes": ["بومپ", "push"],
    "dips": ["ديپس", "dip"],
    "fentes": ["لونج", "lunge"],
    "mollets": ["سمانة", "calf"],
    "mollet": ["سمانة", "calf"],
    "abdos": ["بطن", "ab"],
    "epaules": ["أكتاف", "shoulder"],
    "epaule": ["أكتاف", "shoulder"],
    "pectoraux": ["صدر", "chest"],
    "pectoraux'": ["صدر", "chest"],
    "dos": ["ظهر", "back"],
    "jambes": ["رجل", "leg"],
    "jambe": ["رجل", "leg"],
    "bras": ["ذراع", "arm"],
    "extension": ["تمديد", "extension"],
    "flexion": ["ثني", "flexion"],
    "halteres": ["ألطير", "dumbbell"],
    "haltere": ["ألطير", "dumbbell"],
    "barre": ["بار", "barbell"],
    "poulie": ["كابل", "cable"],
    "machine": ["ماشين"],
    "gainage": ["بلانش", "plank"],
    "planche": ["بلانش", "plank"],
    "tractions": ["تراكسيون", "pull"],
    "pompe": ["بومپ", "push"]
  };

  const FIND = { q: "", eq: "all", shown: 48, index: null, hits: [] };

  function findIndex() {
    if (FIND.index) return FIND.index;
    const rows = [];
    Object.keys(CAT.byMuscle).forEach((mid) => {
      const mu = muscleById(mid);
      (CAT.byMuscle[mid] || []).forEach((x) => {
        const tags = EQ_EXCEPTIONS[x[0]] || [];
        if (!tags.length) {
          String(x[4] || "").split("،").forEach((part) => {
            (EQ_PARTS[part.trim()] || []).forEach((t) => { if (tags.indexOf(t) < 0) tags.push(t); });
          });
        }
        const blob = fold([x[1], x[2], latinOf(x[1]), mu ? mu.ar : "", mu ? mu.fr : ""].join(" "));
        const skels = blob.split(" ").map(skel).filter((w) => w.length > 1);
        rows.push({ x: x, tags: tags, muscle: mu ? mu.ar : "", blob: blob, skel: " " + skels.join(" ") + " " });
      });
    });
    FIND.index = rows;
    return rows;
  }

  function findTokens(q) {
    const words = fold(q).split(" ").filter(Boolean);
    return words.map((w) => {
      const out = [w];
      if (FR_SYN[w]) FR_SYN[w].forEach((s) => out.push(fold(s)));
      if (w.length > 3 && /^[a-z]+$/.test(w)) {
        // a Latin fragment should also catch the Arabic name written in Latin
        out.push(w);
      }
      return out;
    });
  }

  function findRun() {
    const rows = findIndex();
    const toks = findTokens(FIND.q);
    FIND.hits = rows.filter((r) => {
      if (FIND.eq !== "all" && r.tags.indexOf(FIND.eq) < 0) return false;
      if (!toks.length) return true;
      return toks.every((alts) => alts.some((t) => {
        if (!t) return false;
        if (r.blob.indexOf(t) >= 0) return true;
        const sk = skel(t);
        return sk.length > 1 && r.skel.indexOf(" " + sk + " ") >= 0;
      }));
    });
  }

  function findCard(r) {
    const x = r.x;
    const thumb = x[5] ? "assets/img/ex2/t/" + x[0] + ".webp" : "";
    return `<article class="machine find-row" data-find="${x[0]}" data-muscle="${x[3]}">
      <button class="machine-head" type="button" aria-expanded="false">
        ${thumb ? `<img class="machine-thumb" src="${thumb}" alt="" loading="lazy" decoding="async">` : `<span class="machine-ico">${iconFor(x[0].length)}</span>`}
        <span class="machine-titles"><h3>${esc(x[1])}</h3><span class="find-sub">${esc(x[2])}<em class="pill">${esc(r.muscle)}</em>${r.tags.map((t) => `<em class="pill green">${EQ_LABEL[t]}</em>`).join("")}</span></span>
        <svg class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="machine-body"><div class="machine-inner" data-find-body></div></div>
    </article>`;
  }

  function paintFind() {
    findRun();
    const box = $("#find-results");
    if (!box) return;
    const n = FIND.hits.length;
    const cEl = $("#find-count");
    if (cEl) cEl.textContent = arCount(n, "exercise");
    if (!n) {
      box.innerHTML = '<div class="empty"><b>ما لقيناش تمرين بهاد الاسم</b>جرّب كلمة أخرى، ولا حيّد الفيلتر.</div>';
      return;
    }
    box.innerHTML = FIND.hits.slice(0, FIND.shown).map(findCard).join("") +
      (n > FIND.shown ? `<button class="btn btn-ghost btn-sm" type="button" id="find-more" style="width:100%">زيد ${Math.min(48, n - FIND.shown)} آخرين</button>` : "");
    bindFind();
  }

  function bindFind() {
    $$("#find-results .machine-head").forEach((b) => {
      b.addEventListener("click", () => {
        const card = b.closest(".machine");
        const open = card.classList.toggle("open");
        b.setAttribute("aria-expanded", open ? "true" : "false");
        const box = card.querySelector("[data-find-body]");
        if (!open || !box || box.dataset.ready) return;
        const id = card.getAttribute("data-find");
        const mid = card.getAttribute("data-muscle");
        box.innerHTML = '<div class="ex-skel">كنحمّلو…</div>';
        loadDetail(mid).then((det) => {
          const d = det[id] || [];
          const steps = d[0] || [];
          const tip = d[1] || "";
          const row = findIndex().filter((r) => r.x[0] === id)[0];
          const img = row && row.x[5] ? "assets/img/ex2/" + id + ".webp" : "";
          box.innerHTML = (img ? `<button class="ex-photo" type="button" data-ex="${img}" data-ex-name="${esc(row.x[1])}" aria-label="كبّر الصورة"><img src="${img}" alt="صورة توضيحية" loading="lazy" decoding="async"><span class="ex-zoom">⤢</span></button>` : "")
            + (row && row.tags.length ? `<div class="chips">${row.tags.map((t) => `<span class="pill green">${EQ_LABEL[t]}</span>`).join("")}</div>` : "")
            + `<ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`
            + (tip ? `<div class="tip"><span>${esc(tip)}</span></div>` : "");
          box.dataset.ready = "1";
          bindPhotos();
        }).catch(() => { box.innerHTML = '<p class="ex-missing">ما قدرناش نحمّلو الشرح.</p>'; });
      });
    });
    const more = $("#find-more");
    if (more) more.addEventListener("click", () => { FIND.shown += 48; paintFind(); });
  }

  function afterFind() {
    const input = $("#find-q");
    if (input) {
      input.addEventListener("input", () => { FIND.q = input.value; FIND.shown = 48; paintFind(); });
    }
    $$("[data-eq]").forEach((b) => b.addEventListener("click", () => {
      FIND.eq = b.getAttribute("data-eq");
      $$("[data-eq]").forEach((x) => x.classList.toggle("on", x === b));
      FIND.shown = 48;
      paintFind();
    }));
    Promise.all([loadCatalog()]).then(() => { FIND.index = null; paintFind(); }).catch(() => {});
  }

  function viewMuscles() {
    return `
    <div class="section-head" style="margin-top:6px">
      <div><span class="eyebrow">العضلات</span><h2>اختار العضلة</h2><p>كل عضلة فيها الماكينات والتقنيات الصحيحة</p></div>
    </div>
    <div class="grid">${D.muscles.map(muscleCard).join("")}</div>
    <div class="section-head" style="margin-top:22px">
      <div><span class="eyebrow">لوحة التمارين</span><h2>قلّب على تمرين</h2><p id="find-count">291 تمرين</p></div>
    </div>
    <div class="find">
      <div class="find-box">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="find-q" type="search" placeholder="سمّ التمرين: بالعربية، بالفرنسية، ولا بحروف لاتينية" aria-label="قلّب على تمرين" autocomplete="off">
      </div>
      <div class="segmented find-eq" role="group" aria-label="الأدوات">
        <button class="on" data-eq="all" type="button">كلشي</button>
        <button data-eq="bar" type="button">بار</button>
        <button data-eq="db" type="button">ألطير</button>
        <button data-eq="machine" type="button">ماشين</button>
        <button data-eq="cable" type="button">كابل</button>
        <button data-eq="bw" type="button">وزن الجسم</button>
      </div>
      <p class="find-note">الوسم ديال الأداة كيجي من السمية اللي فالداتا. 12 تمرين ما عندهمش وسم (إلاستيك، بالون، لوح التوازن) — خليناهم بلا وسم على ما نخترعوش واحد.</p>
      <div id="find-results" class="machines"><div class="ex-skel">كنحمّلو التمارين…</div></div>
    </div>
    ${footerNote()}`;
  }

  // Sourced Anatomography (DBCLS) stills, recoloured to the site lime. Only muscles with a verified
  // file from that family are listed; the rest keep the photo hero.
  const ANATOMY = { chest: 1, back: 1, glutes: 1 };
  function anatomyBlock(m) {
    if (!ANATOMY[m.id]) return "";
    return `<div class="canvas-wrap anatomy">
        <span class="canvas-label">${esc(m.ar)} · ${esc(m.fr)}</span>
        <img class="anatomy-img" src="assets/img/body/${esc(m.id)}.webp?v=5" alt="رسم تشريحي للعضلة ${esc(m.ar)}" loading="lazy" decoding="async">
        <span class="canvas-hint">العضلة المستهدفة بالليمون</span>
      </div>`;
  }

  function viewMuscle(id) {
    const m = muscleById(id);
    if (!m) return `<div class="empty"><b>ما لقيناش هاد العضلة</b><a href="#muscles">رجع للعضلات</a></div>`;
    const n = CAT.counts[id];
    return `
    <a class="back-link" href="#muscles"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg> رجع للعضلات</a>
    <section class="detail-hero">
      <div class="photo"><img src="${m.img}" alt="${esc(m.ar)}"></div>
      <div class="detail-copy">
        <span class="eyebrow fr-label">${esc(m.fr)}</span>
        <h1>${esc(m.ar)}</h1>
        <p>${esc(m.desc)}</p>
        <div class="chips"><span class="pill green" id="muscle-count">${n ? arCount(n, "exercise") : "…"}</span>${ANATOMY[m.id] ? '<span class="pill">تشريح</span>' : ""}</div>
      </div>
      ${anatomyBlock(m)}
    </section>
    <div class="section-head"><div><h2>التمارين والتقنيات</h2><p>اضغط على أي تمرين باش تشوف الخطوات والصورة</p></div></div>
    <div class="machines" id="ex-list"><div class="ex-skel">كنحمّلو التمارين…</div></div>
    <div class="section-head"><div><h2>ماكلة لهاذ الحصة</h2><p>قبل وبعد التمرين</p></div></div>
    <div class="grid">${D.recipes.slice(0, 2).map(recipeCard).join("")}</div>
    ${footerNote()}`;
  }

  /* a session covers one or more muscles: the machines are the union, once each */
  function viewSession(id) {
    const s = sessionById(id);
    if (!s) return `<div class="empty"><b>ما لقيناش هاد الحصة</b><a href="#schedule">رجع للجدول</a></div>`;
    const ids = sessionMuscles(s);
    const exN = ids.reduce((acc, mid) => acc + (CAT.counts[mid] || 0), 0);
    return `
    <a class="back-link" href="#schedule"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg> رجع للجدول</a>
    <section class="glass session-hero">
      <span class="eyebrow">${esc(D.days[s.day] || "")} · <span class="num">${esc(s.time)}</span></span>
      <h1>${esc(sessionTitle(s))}</h1>
      <p>${esc(ids.map((mid) => { const m = muscleById(mid); return m ? m.fr : ""; }).filter(Boolean).join(" · "))}</p>
      <div class="chips"><span class="pill green" id="muscle-count">${exN ? arCount(exN, "exercise") + " متوفر" : "…"}</span></div>
    </section>
    <div class="section-head"><div><h2>التمارين والتقنيات</h2><p>كل الماكينات ديال العضلات اللي فهاد الحصة، بلا تكرار</p></div></div>
    <div class="machines" id="ex-list"><div class="ex-skel">كنحمّلو التمارين…</div></div>
    <div class="section-head"><div><h2>ماكلة لهاذ الحصة</h2><p>قبل وبعد التمرين</p></div></div>
    <div class="grid">${D.recipes.slice(0, 2).map(recipeCard).join("")}</div>
    ${footerNote()}`;
  }

  /* ---------------- workout log ---------------- */
  const pad2 = (n) => String(n).padStart(2, "0");
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  const dayLabel = (k) => k.slice(8, 10) + "/" + k.slice(5, 7);
  function logMap(id) {
    state.logs = state.logs || {};
    return (state.logs[id] = state.logs[id] || {});
  }
  function prevEntry(id) {
    const m = logMap(id);
    const k = todayKey();
    const keys = Object.keys(m).filter((x) => x < k).sort();
    if (!keys.length) return null;
    const last = keys[keys.length - 1];
    return { date: last, sets: (m[last] && m[last].sets) || [] };
  }
  function entryFor(id) {
    const m = logMap(id);
    const k = todayKey();
    if (!m[k]) {
      const prev = prevEntry(id);
      const n = prev && prev.sets.length ? prev.sets.length : 3;
      m[k] = {
        sets: Array.from({ length: n }, (_, i) => {
          const src = prev && prev.sets[i];
          const set = {
            w: src ? String(src.w || "") : "",
            r: src ? String(src.r || "") : "",
            done: false
          };
          if (src && (set.w || set.r)) set.pre = 1;
          return set;
        }),
        t: Date.now()
      };
    }
    return m[k];
  }
  const setVol = (s) => (parseFloat(s.w) || 0) * (parseFloat(s.r) || 0);
  /* a set counts once he ticks it, or types numbers himself. Values copied from
     last time are only a suggestion until he touches them. */
  const W_MAX = 500, R_MAX = 100;
  /* reps are what makes a set real: a ticked row with 0 reps is not a logged set */
  const countedSet = (x) => (parseFloat(x.r) || 0) > 0 && (!!x.done || (!x.pre && ((parseFloat(x.w) || 0) > 0 || (parseFloat(x.r) || 0) > 0)));
  const clampNum = (v, max) => {
    const n = parseFloat(v);
    if (!isFinite(n)) return "";
    return String(Math.max(0, Math.min(max, n)));
  };
  const kiloText = (n) => { const v = Math.round(Number(n) || 0); return v >= 10000 ? Math.round(v / 1000) + " ألف" : v; };
  const countedSets = (sets) => (sets || []).filter(countedSet);
  const entryVol = (sets) => (sets || []).reduce((a, s) => a + setVol(s), 0);
  function logDelta(id) {
    const today = entryFor(id);
    const prev = prevEntry(id);
    const now = entryVol(today.sets);
    if (!now) return "";
    if (!prev || !entryVol(prev.sets)) return "أول مرة مسجلة";
    const before = entryVol(prev.sets);
    const pct = Math.round(((now - before) / before) * 100);
    if (pct === 0) return "نفس المستوى";
    return (pct > 0 ? "+" : "") + pct + "% على آخر مرة";
  }
  function logLastText(id) {
    const prev = prevEntry(id);
    if (!prev || !prev.sets.length) return "أول مرة";
    const done = prev.sets.filter((s) => s.w || s.r);
    const head = done.slice(0, 3).map((s) => (s.w || "—") + "×" + (s.r || "—")).join(" · ");
    return "آخر مرة " + dayLabel(prev.date) + ": " + head + (done.length > 3 ? " +" + (done.length - 3) : "");
  }
  function paintPR(card, id) {
    const prEl = card.querySelector("[data-pr]");
    if (!prEl) return;
    const pr = exPR(id);
    prEl.innerHTML = pr && pr.bestW
      ? `<span class="pr-badge">PR</span><span class="num">${pr.bestW} كغ × ${pr.bestWReps}</span><span class="muted num">1RM ~${pr.e1rm} كغ</span><span class="muted">· ${arSessionsLogged(pr.days)}</span>`
      : `<span class="muted">أول مرة — أول سيري كتسجل غادي يبان هنا الرقم القياسي.</span>`;
  }
  function paintLog(card, id) {
    const entry = entryFor(id);
    const rows = entry.sets.map((s, i) => `<div class="set-row">
        <span class="set-n">${i + 1}</span>
        <label class="set-f"><span>كغ</span><input type="number" inputmode="decimal" min="0" step="0.5" value="${esc(s.w)}" data-w data-i="${i}" max="500" aria-label="الوزن ديال المجموعة ${i + 1}"></label>
        <label class="set-f"><span>تكرار</span><input type="number" inputmode="numeric" min="0" step="1" value="${esc(s.r)}" data-r data-i="${i}" max="100" aria-label="التكرارات ديال المجموعة ${i + 1}"></label>
        <button class="set-done ${s.done ? "on" : ""}" type="button" data-done data-i="${i}" aria-pressed="${s.done ? "true" : "false"}" aria-label="سجّل المجموعة ${i + 1} كاملة"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4.5 4.5L19 7"/></svg></button>
        ${entry.sets.length > 1 ? `<button class="set-x" type="button" data-delset data-i="${i}" aria-label="حيد المجموعة ${i + 1}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>` : ""}
      </div>`).join("");
    const box = card.querySelector("[data-sets]");
    if (box) box.innerHTML = rows;
    const lastEl = card.querySelector("[data-last]");
    if (lastEl) lastEl.textContent = logLastText(id);
    paintPR(card, id);
    const dEl = card.querySelector("[data-delta]");
    if (dEl) dEl.textContent = logDelta(id);
  }
  function bindLogs() {
    const list = $("#ex-list");
    if (!list || list.dataset.logBound) return;
    list.dataset.logBound = "1";
    list.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-w],[data-r]");
      if (!inp) return;
      const card = inp.closest(".log");
      if (!card) return;
      const id = card.getAttribute("data-log");
      const i = parseInt(inp.getAttribute("data-i"), 10) || 0;
      const entry = entryFor(id);
      if (!entry.sets[i]) return;
      const capped = clampNum(inp.value, inp.hasAttribute("data-w") ? W_MAX : R_MAX);
      if (capped !== inp.value) {
        inp.value = capped;
        toast(inp.hasAttribute("data-w") ? "أقصى وزن " + W_MAX + " كغ" : "أقصى تكرار " + R_MAX);
      }
      if (inp.hasAttribute("data-w")) entry.sets[i].w = capped;
      else entry.sets[i].r = capped;
      delete entry.sets[i].pre;
      entry.t = Date.now();
      save();
      const dEl = card.querySelector("[data-delta]");
      if (dEl) dEl.textContent = logDelta(id);
      paintPR(card, id);
      refreshTodayStats();
    });
    list.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-rest-sel]");
      if (!sel) return;
      const card = sel.closest(".log");
      const id = card.getAttribute("data-log");
      state.rest = state.rest || {};
      state.rest[id] = parseInt(sel.value, 10) || REST_DEFAULT;
      save();
      if (restState.id === id) startRest(id);
    });
    list.addEventListener("click", (e) => {
      const add = e.target.closest("[data-add-set]");
      if (add) {
        const card = add.closest(".log");
        const id = card.getAttribute("data-log");
        const entry = entryFor(id);
        entry.sets.push({ w: "", r: "", done: false });
        entry.t = Date.now();
        save();
        paintLog(card, id);
        return;
      }
      const delset = e.target.closest("[data-delset]");
      if (delset) {
        const card = delset.closest(".log");
        const id = card.getAttribute("data-log");
        const i = parseInt(delset.getAttribute("data-i"), 10) || 0;
        const entry = entryFor(id);
        if (entry.sets.length <= 1) return;
        entry.sets.splice(i, 1);
        entry.t = Date.now();
        save();
        paintLog(card, id);
        refreshTodayStats();
        toast("تحيدات المجموعة");
        return;
      }
      const done = e.target.closest(".set-done[data-done]");
      if (done) {
        const card = done.closest(".log");
        const id = card.getAttribute("data-log");
        const i = parseInt(done.getAttribute("data-i"), 10) || 0;
        const entry = entryFor(id);
        if (!entry.sets[i]) return;
        entry.sets[i].done = !entry.sets[i].done;
        delete entry.sets[i].pre;
        entry.t = Date.now();
        save();
        paintLog(card, id);
        if (entry.sets[i].done) {
          const beat = newRecord(id);
          if (beat) toast("رقم قياسي جديد — " + beat);
          refreshTodayStats();
          startRest(id);
        }
      }
    });
  }

  /* ---------------- progress: history, records, streak ---------------- */
  const e1rm = (w, r) => (r > 0 ? w * (1 + r / 30) : 0);
  const round1 = (n) => Math.round(n * 10) / 10;
  const weeksAr = (n) => (n === 1 ? "أسبوع" : n === 2 ? "أسبوعين" : n >= 3 && n <= 10 ? n + " أسابيع" : n + " أسبوع");
  /* the whole phrase, so the adjective agrees: أسبوع متتالي / أسبوعين متتاليين / أسابيع متتالية */
  /* تمرين واحد مسجل / تمرينين مسجلين / 3 تمارين مسجلة — the adjective has to agree */
  function exRecorded(n) {
    const v = Math.abs(Number(n) || 0);
    if (v === 1) return "تمرين واحد مسجل";
    if (v === 2) return "تمرينين مسجلين";
    if (v >= 3 && v <= 10) return v + " تمارين مسجلة";
    return v + " تمرين مسجل";
  }
  const weeksStreak = (n) => (n === 1 ? "أسبوع متتالي" : n === 2 ? "أسبوعين متتاليين" : n >= 3 && n <= 10 ? n + " أسابيع متتالية" : n + " أسبوع متتالي");
  /* the label under a stat number, so the noun agrees with the number shown above it */
  /* the card already prints the number, so the label never repeats it:
     Arabic gets the plain label, English gets the plural that agrees with the number */
  const isEN = () => { try { return ((window.I18N && window.I18N.lang) || localStorage.getItem("gymbo.lang")) === "en"; } catch (e) { return false; } };
  const weeksLabel = (n) => { const v = Math.abs(Number(n) || 0); if (isEN()) return v === 1 ? "week" : "weeks"; return v === 1 || v >= 11 ? "أسبوع متتالي" : "أسابيع متتالية"; };
  const daysLabel = (n) => { const v = Math.abs(Number(n) || 0); if (isEN()) return v === 1 ? "day this week" : "days this week"; return v === 1 || v >= 11 ? "يوم هاد الأسبوع" : "أيام هاد الأسبوع"; };
  const setsLabel = (n) => isEN() ? (Math.abs(Number(n) || 0) === 1 ? "set today" : "sets today") : "سيري اليوم";
  const weekSetsLabel = (n) => isEN() ? (Math.abs(Number(n) || 0) === 1 ? "set this week" : "sets this week") : "سيري هاد الأسبوع";

  /* every day he actually put numbers in for one exercise */
  function exDays(id) {
    const m = (state.logs && state.logs[id]) || {};
    const out = [];
    Object.keys(m).sort().forEach((k) => {
      const sets = (m[k] && m[k].sets) || [];
      const used = countedSets(sets);
      if (!used.length) return;
      let topW = 0, reps = 0, best1 = 0;
      used.forEach((x) => {
        const w = parseFloat(x.w) || 0, r = parseFloat(x.r) || 0;
        if (w > topW || (w === topW && r > reps)) { topW = w; reps = r; }
        best1 = Math.max(best1, e1rm(w, r));
      });
      out.push({ date: k, sets: used.length, vol: Math.round(entryVol(used)), topW: topW, reps: reps, e1rm: round1(best1) });
    });
    return out;
  }

  function exPR(id) {
    const days = exDays(id);
    if (!days.length) return null;
    let bestW = 0, bestWReps = 0, best1 = 0, bestVol = 0;
    days.forEach((d) => {
      if (d.topW > bestW) { bestW = d.topW; bestWReps = d.reps; }
      if (d.e1rm > best1) best1 = d.e1rm;
      if (d.vol > bestVol) bestVol = d.vol;
    });
    return { days: days.length, bestW: bestW, bestWReps: bestWReps, e1rm: best1, bestVol: bestVol, last: days[days.length - 1] };
  }

  /* records from the days before today, so today's entry can be compared to them */
  function prBefore(id) {
    const k = todayKey();
    const days = exDays(id).filter((d) => d.date < k);
    if (!days.length) return null;
    let bestW = 0, bestWReps = 0, best1 = 0;
    days.forEach((d) => {
      if (d.topW > bestW) { bestW = d.topW; bestWReps = d.reps; }
      best1 = Math.max(best1, d.e1rm);
    });
    return { bestW: bestW, bestWReps: bestWReps, e1rm: best1 };
  }

  /* a set just went in: did today beat everything before it? */
  function newRecord(id) {
    const before = prBefore(id);
    const today = exDays(id).filter((d) => d.date === todayKey())[0];
    if (!today || !before) return "";
    if (before.bestW && today.topW > before.bestW) return today.topW + " كغ (كان " + before.bestW + " كغ)";
    if (before.e1rm && today.e1rm > before.e1rm + 0.4) return "1RM ~" + today.e1rm + " كغ (كان ~" + before.e1rm + " كغ)";
    return "";
  }

  const weekStart = (d) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));   /* Monday first */
    return x;
  };
  const dkey = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());

  function progressTotals() {
    const wk = dkey(weekStart(new Date()));
    let sets = 0, vol = 0;
    const days = {};
    Object.keys(state.logs || {}).forEach((id) => {
      const m = state.logs[id] || {};
      Object.keys(m).forEach((k) => {
        if (k < wk) return;
        const used = countedSets((m[k] && m[k].sets) || []);
        if (!used.length) return;
        sets += used.length;
        vol += entryVol(used);
        days[k] = 1;
      });
    });
    return { sets: sets, vol: Math.round(vol), days: Object.keys(days).length };
  }

  function streakWeeks() {
    /* a week counts only when a set was actually logged in it, not when an
       entry merely exists from a prefill */
    const have = {};
    Object.keys(state.logs || {}).forEach((id) => {
      const days = state.logs[id] || {};
      Object.keys(days).forEach((k) => { if (countedSets((days[k] && days[k].sets) || []).length) have[k] = 1; });
    });
    const keys = Object.keys(have).sort();
    if (!keys.length) return { cur: 0, best: 0 };
    const weeks = Array.from(new Set(keys.map((k) => dkey(weekStart(new Date(k + "T12:00:00")))))).sort();
    const gap = (a, b) => new Date(b + "T12:00:00") - new Date(a + "T12:00:00");
    let best = 1, run = 1;
    for (let i = 1; i < weeks.length; i++) {
      run = gap(weeks[i - 1], weeks[i]) === 7 * 86400000 ? run + 1 : 1;
      if (run > best) best = run;
    }
    const thisW = dkey(weekStart(new Date()));
    const lastW = dkey(weekStart(new Date(Date.now() - 7 * 86400000)));
    let anchor = weeks.indexOf(thisW) > -1 ? weeks.indexOf(thisW) : weeks.indexOf(lastW);
    let cur = 0;
    if (anchor > -1) {
      cur = 1;
      for (let i = anchor; i > 0; i--) { if (gap(weeks[i - 1], weeks[i]) === 7 * 86400000) cur++; else break; }
    }
    return { cur: cur, best: best };
  }

  function exName(id) {
    const lists = CAT.byMuscle || {};
    for (const m in lists) {
      const arr = lists[m] || [];
      for (let i = 0; i < arr.length; i++) if (arr[i][0] === id) return arr[i][1];
    }
    return id;
  }

  function chartSVG(days, n) {
    const list = days.slice(-10);
    if (!list.length) return "";
    const W = 104, H = 56, PAD_T = 11, PAD_B = 14;
    const max = Math.max.apply(null, list.map((d) => d.topW)) || 1;
    const nice = max >= 100 ? Math.ceil(max / 25) * 25 : max >= 40 ? Math.ceil(max / 10) * 10 : Math.ceil(max / 5) * 5;
    const plot = H - PAD_T - PAD_B;
    const bw = (W - 16) / list.length;
    const bars = list.map((d, i) => {
      const bh = Math.max(2, Math.round((d.topW / nice) * plot));
      const x = 12 + i * bw + bw * 0.18;
      return `<rect x="${x.toFixed(1)}" y="${(PAD_T + plot - bh).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${bh}" rx="2" fill="url(#pg${n})"></rect>`;
    }).join("");
    const first = list[0], last = list[list.length - 1];
    return `<svg class="pchart" viewBox="0 0 ${W} ${H}" direction="ltr" aria-hidden="true">
      <defs><linearGradient id="pg${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6ff33"></stop><stop offset="1" stop-color="#7d39eb"></stop></linearGradient></defs>
      <line x1="10" y1="${PAD_T}" x2="${W - 4}" y2="${PAD_T}" stroke="rgba(255,255,255,.12)" stroke-width="1" stroke-dasharray="2 3"></line>
      <line x1="10" y1="${PAD_T + plot}" x2="${W - 4}" y2="${PAD_T + plot}" stroke="rgba(255,255,255,.22)" stroke-width="1"></line>
      <text x="10" y="${PAD_T - 3}" class="pchart-y">${nice}</text>
      ${first.date === last.date
        ? `<text x="${W / 2}" y="${H - 2}" class="pchart-x" text-anchor="middle">${dayLabel(first.date)}</text>`
        : `<text x="10" y="${H - 2}" class="pchart-x">${dayLabel(first.date)}</text><text x="${W - 4}" y="${H - 2}" class="pchart-x" text-anchor="end">${dayLabel(last.date)}</text>`}
      ${bars}
    </svg>`;
  }

  /* ---------------- today ---------------- */
  function todaySessions() {
    const d = new Date().getDay();
    return state.sessions.filter((s) => s.day === d).sort((a, b) => String(a.time).localeCompare(String(b.time)));
  }
  function todayIds() {
    const out = [];
    todaySessions().forEach((s) => sessionMuscles(s).forEach((m) => { if (out.indexOf(m) < 0) out.push(m); }));
    return out;
  }
  function todayLogged() {
    const k = todayKey();
    let sets = 0, vol = 0;
    Object.keys(state.logs || {}).forEach((id) => {
      const e = (state.logs[id] || {})[k];
      if (!e) return;
      const used = countedSets(e.sets);
      sets += used.length;
      vol += entryVol(used);
    });
    return { sets: sets, vol: Math.round(vol) };
  }
  function refreshTodayStats() {
    const done = todayLogged();
    const pills = $$(".today-sub .pill");
    if (!pills.length) return;
    if (pills[0]) {
      pills[0].textContent = done.sets ? arCount(done.sets, "set") + " اليوم" : "ما سجلتي والو اليوم";
      pills[0].classList.toggle("green", !!done.sets);
    }
    if (pills[1]) pills[1].textContent = kiloText(done.vol) + " كغ";
  }
  const flameSVG = () => `<svg class="flame" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c2.6 3 1 4.6 1 4.6S15 6.6 16 5c1.6 2.4 2.5 4.6 2.5 6.6A6.5 6.5 0 0 1 12 18a6.5 6.5 0 0 1-6.5-6.4C5.5 8.4 7.6 5.4 12 3z"/></svg>`
  function elapsedText(t) {
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function activeBar(sid) {
    if (!state.active || state.active.sid !== sid) return "";
    return `<div class="activebar glass" id="active-bar">
      <span class="dot" aria-hidden="true"></span><b>الحصة جارية</b>
      <span class="num" id="active-clock">${elapsedText(state.active.start)}</span>
      <button class="btn btn-ghost btn-sm" type="button" data-finish="${esc(sid)}">سالا</button>
    </div>`;
  }

  function viewToday() {
    const list = todaySessions();
    const ids = todayIds();
    const done = todayLogged();
    const st = streakWeeks();
    if (!list.length) {
      return `
      <section class="today-hero glass">
        <span class="eyebrow">اليوم · ${esc(D.days[new Date().getDay()])}</span>
        <h1>ما عندكش حصة اليوم</h1>
        <p>الجدول ديالك ما فيهش حصة لليوم. زيد حصة، ولا اختار عضلة وبدا.</p>
        <div class="today-sub">
          <a class="btn btn-ghost btn-sm" href="#schedule">الجدول</a>
          <a class="btn btn-ghost btn-sm" href="#muscles">العضلات</a>
        </div>
      </section>
      ${nextCard()}
      <div class="stats">
        <a class="stat glass" href="#progress" style="text-decoration:none;color:inherit"><b class="num">${done.sets}</b><span>${setsLabel(done.sets)}</span></a>
        <div class="stat glass"><b class="num">${st.cur ? st.cur : "—"}</b><span>${st.cur ? weeksLabel(st.cur) : "أسابيع متتالية"}</span></div>
        <div class="stat glass"><b class="num">${progressTotals().days}</b><span>${daysLabel(progressTotals().days)}</span></div>
      </div>
      ${footerNote()}`;
    }
    const s = list[0];
    const title = list.map(sessionTitle).join(" + ");
    const frs = ids.map((mid) => { const m = muscleById(mid); return m ? m.fr : ""; }).filter(Boolean).join(" · ");
    const running = !!(state.active && state.active.sid === s.id);
    return `
    <section class="today-hero glass">
      <span class="eyebrow">اليوم · ${esc(D.days[new Date().getDay()])} · <span class="num">${esc(s.time)}</span>${s.example ? ` · <span style="color:var(--lime)">مثال</span>` : ""}</span>
      <h1>${esc(title)}</h1>
      <p>${esc(frs)}</p>
      <button class="btn btn-primary today-start" type="button" data-start="${esc(s.id)}">${running ? "كمّل الحصة" : "بدا الحصة"}</button>
      <div class="today-sub">
        <span class="pill ${done.sets ? "green" : ""}">${done.sets ? arCount(done.sets, "set") + " اليوم" : "ما سجلتي والو اليوم"}</span>
        <span class="pill num">${kiloText(done.vol)} كغ</span>
        <a class="pill" href="#progress">التقدم</a>
      </div>
      ${s.example ? `<p class="ex-note">هاذي حصة مثال من التطبيق، ماشي جدولك. <a href="#schedule">بدّلها بالوقت والعضلة ديالك</a>.</p>` : ""}
    </section>
    ${st.cur ? `<p class="streak">${flameSVG()} ${weeksStreak(st.cur)}</p>` : ""}
    ${activeBar(s.id)}
    <div class="section-head"><div><h2>تمارين اليوم</h2><p>${esc(frs)}</p></div><a class="pill green" href="#session/${esc(s.id)}">تفاصيل</a></div>
    <div class="machines" id="ex-list"><div class="ex-skel">كنحمّلو التمارين…</div></div>
    ${list.length > 1 ? `<p style="color:var(--muted-2);font-size:12px;margin:14px 4px">عندك ${arCount(list.length, "session")} اليوم — هادي أول وحدة.</p>` : ""}
    ${footerNote()}`;
  }

  function startSession(sid) {
    state.active = { sid: sid, start: Date.now() };
    save();
    route();
    setTimeout(() => {
      const el = $("#ex-list");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      const first = $("#ex-list .machine-head");
      if (first && first.getAttribute("aria-expanded") !== "true") first.click();
    }, 90);
  }

  function finishSession(sid) {
    const s = sessionById(sid);
    const ids = s ? sessionMuscles(s) : [];
    const k = todayKey();
    let sets = 0, vol = 0, prs = 0;
    const minutes = state.active && state.active.start ? Math.max(1, Math.round((Date.now() - state.active.start) / 60000)) : 0;
    ids.forEach((mid) => (CAT.byMuscle[mid] || []).forEach((x) => {
      const e = (state.logs[x[0]] || {})[k];
      if (!e) return;
      const used = countedSets(e.sets);
      if (!used.length) return;
      sets += used.length;
      vol += entryVol(used);
      if (newRecord(x[0])) prs++;
    }));
    state.active = null;
    save();
    route();
    openSheet("الحصة تسالت", `
      <div class="prgrid">
        <div class="prcard glass"><b class="num">${sets}</b><span>سيري</span></div>
        <div class="prcard glass"><b class="num">${kiloText(vol)}</b><span>كغ مجموع</span></div>
        <div class="prcard glass"><b class="num">${prs}</b><span>${prs === 1 ? "رقم قياسي" : "أرقام قياسية"}</span></div>
        <div class="prcard glass"><b class="num">${minutes || "—"}</b><span>دقيقة</span></div>
      </div>
      <p class="est-note">كلشي تسجل. الأرقام القياسية كتبان فصفحة التقدم.</p>
      <a class="btn btn-primary" href="#progress" data-close type="button">شوف التقدم</a>
    `);
  }

  /* ---------------- progress page ---------------- */
  function viewProgress() {
    if (!CAT.total) {
      loadCatalog().then(() => { if ((location.hash || "").indexOf("progress") > -1) route(); }).catch(() => {});
    }
    const tot = progressTotals();
    const st = streakWeeks();
    const rows = Object.keys(state.logs || {})
      .map((id) => ({ id: id, pr: exPR(id) }))
      .filter((r) => r.pr && r.pr.bestW > 0)
      .sort((a, b) => String(b.pr.last.date).localeCompare(String(a.pr.last.date)));
    const top = rows.slice(0, 8);
    const strongest = rows.slice().sort((a, b) => b.pr.e1rm - a.pr.e1rm)[0];
    const head = `
    <div class="section-head" style="margin-top:6px">
      <div><span class="eyebrow">التقدم</span><h2>الأرقام ديالك</h2><p>${rows.length ? exRecorded(rows.length) : "ما سجلتي حتى سيري"}</p></div>
      ${st.cur ? `<span class="streak">${flameSVG()} <b class="num">${st.cur}</b> ${weeksLabel(st.cur)}</span>` : ""}
    </div>
    <div class="stats">
      <div class="stat glass"><b class="num">${tot.days}</b><span>${daysLabel(tot.days)}</span></div>
      <div class="stat glass"><b class="num">${tot.sets}</b><span>${weekSetsLabel(tot.sets)}</span></div>
      <div class="stat glass"><b class="num">${kiloText(tot.vol)}</b><span>كغ مجموع</span></div>
    </div>`;
    if (!rows.length) {
      return head + `
      <div class="empty" style="margin-top:18px"><b>التقدم كيبدا من أول سيري</b>دخل على حصة اليوم، سجل الوزن والتكرارات، وغادي تشوف هنا الغراف والأرقام القياسية.</div>
      <a class="btn btn-primary" href="#today" style="margin-top:14px">سير لحصة اليوم</a>
      ${footerNote()}`;
    }
    return head + `
    ${strongest ? `<div class="glass" style="padding:16px;margin-top:14px">
      <span class="eyebrow">أقوى رقم</span>
      <div style="display:flex;align-items:baseline;gap:10px;margin-top:4px"><b class="num" style="font-size:26px">${strongest.pr.e1rm} كغ</b><span style="color:var(--muted);font-size:12px">1RM تقديري · ${esc(exName(strongest.id))}</span></div>
    </div>` : ""}
    <div class="section-head"><div><h2>التمارين</h2><p>الخط = أعلى وزن وصلتيه فكل حصة · آخر 10 حصص</p></div></div>
    ${top.map((r, i) => `<div class="prow glass">
      <div class="pname"><b>${esc(exName(r.id))}</b><span><b class="num">${r.pr.bestW} كغ × ${r.pr.bestWReps}</b></span><span class="pmeta">1RM ${r.pr.e1rm} · ${arCount(r.pr.days, "session")}</span></div>
      ${chartSVG(exDays(r.id), i)}
    </div>`).join("")}
    <p class="est-note">1RM تقديري (Epley) من الوزن والتكرارات — ماشي تجربة حقيقية. الأرقام كتتحفظ فالتيليفون، وإلا دخلتي بحساب Google كتتزامن.</p>
    ${footerNote()}`;
  }

  /* ---------------- rest timer ---------------- */
  const REST_DEFAULT = 90;
  const REST_OPTS = [30, 60, 90, 120, 180];
  let restState = { id: null, until: 0, dur: REST_DEFAULT, tick: 0 };

  function restDur(id) {
    state.rest = state.rest || {};
    const v = parseInt(state.rest[id], 10);
    return REST_OPTS.indexOf(v) >= 0 ? v : REST_DEFAULT;
  }

  function restBar() {
    let el = $("#rest-bar");
    if (el) return el;
    el = document.createElement("div");
    el.id = "rest-bar";
    el.className = "rest-bar";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = '<div class="rest-inner"><span class="rest-label">راحة</span><b class="rest-time num" id="rest-time">0:00</b><button class="rest-btn" type="button" id="rest-pause" aria-label="وقف الراحة" aria-pressed="false">وقف</button><button class="rest-btn" type="button" id="rest-add">+15 ث</button><button class="rest-btn" type="button" id="rest-skip">فوت</button></div>';
    document.body.appendChild(el);
    $("#rest-add", el).addEventListener("click", () => {
      if (restState.paused) restState.left += 15000;
      else if (restState.until) restState.until += 15000;
      else return;
      paintRest();
    });
    $("#rest-pause", el).addEventListener("click", () => {
      const b = $("#rest-pause", el);
      if (restState.paused) {
        restState.until = Date.now() + Math.max(1000, restState.left);
        restState.paused = false;
        restState.left = 0;
        clearInterval(restState.tick);
        restState.tick = setInterval(paintRest, 250);
        b.textContent = "وقف";
        b.setAttribute("aria-label", "وقف الراحة");
        b.setAttribute("aria-pressed", "false");
        el.classList.remove("paused");
      } else if (restState.until) {
        restState.left = Math.max(0, restState.until - Date.now());
        restState.paused = true;
        clearInterval(restState.tick);
        b.textContent = "كمل";
        b.setAttribute("aria-label", "كمّل الراحة");
        b.setAttribute("aria-pressed", "true");
        el.classList.add("paused");
      } else return;
      paintRest();
    });
    $("#rest-skip", el).addEventListener("click", () => { stopRest(); toast("فوتنا الراحة"); });
    return el;
  }

  function startRest(id) {
    restBar();
    const pb = $("#rest-pause");
    if (pb) { pb.textContent = "وقف"; pb.setAttribute("aria-pressed", "false"); pb.setAttribute("aria-label", "وقف الراحة"); }
    const rb = $("#rest-bar");
    if (rb) rb.classList.remove("paused");
    restState.paused = false;
    restState.left = 0;
    restState.id = id;
    restState.dur = restDur(id);
    restState.until = Date.now() + restState.dur * 1000;
    document.body.classList.add("resting");
    const el = $("#rest-bar");
    if (el) el.classList.add("on");
    clearInterval(restState.tick);
    restState.tick = setInterval(paintRest, 250);
    paintRest();
  }

  function paintRest() {
    const el = $("#rest-bar");
    if (!el) return;
    if (!restState.paused && !restState.until) return;
    const left = restState.paused ? restState.left : restState.until - Date.now();
    // a tab that was closed or slept for long does not fire late
    if (!restState.paused) {
      if (left < -60000) { stopRest(); return; }
      if (left <= 0) { finishRest(); return; }
    }
    const secs = Math.ceil(left / 1000);
    const t = $("#rest-time", el);
    if (t) t.textContent = Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
    el.classList.toggle("warn", secs <= 5);
  }

  function stopRest() {
    clearInterval(restState.tick);
    restState = { id: null, until: 0, dur: REST_DEFAULT, tick: 0, paused: false, left: 0 };
    const el = $("#rest-bar");
    if (el) el.classList.remove("on", "warn");
    document.body.classList.remove("resting");
  }

  function finishRest() {
    const wasOpen = !document.hidden;
    clearInterval(restState.tick);
    if (navigator.vibrate) { try { navigator.vibrate([90, 60, 90]); } catch (e) { /* no haptics */ } }
    if (wasOpen) softBeep();
    stopRest();
    if (wasOpen) toast("خلصت الراحة");
  }

  let audioCtx = null;
  function softBeep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.value = 620;
      const t0 = audioCtx.currentTime;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.42);
    } catch (e) { /* silent is fine, the vibration carries it */ }
  }

  function exCardHead(x, i, inner) {
    const id = x[0], ar = x[1], en = x[2], img = x[5];
    const thumb = img ? "assets/img/ex2/t/" + id + ".webp" : "";
    return `<article class="machine" data-machine="${i}" data-id="${id}">
      <button class="machine-head" type="button" aria-expanded="false">
        ${thumb ? `<img class="machine-thumb" src="${thumb}" alt="" width="146" height="154" loading="lazy" decoding="async">` : `<span class="machine-ico">${iconFor(i)}</span>`}
        <span class="machine-titles"><h3>${esc(isEN() ? en : ar)}</h3>${isEN() ? "" : `<span>${esc(en)}</span>`}</span>
        <svg class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="machine-body"><div class="machine-inner">${inner || `<div class="ex-skel">كنحمّلو الشرح…</div>`}</div></div>
    </article>`;
  }

  function exCardInner(x, d) {
    const id = x[0], ar = x[1], eq = x[4], img = x[5];
    const steps = (d && d[0]) || [];
    const tip = (d && d[1]) || "";
    const full = img ? "assets/img/ex2/" + id + ".webp" : "";
    return `
          <div class="ex-full" data-full="${full}" data-name="${esc(ar)}"></div>
          ${img ? "" : `<p class="ex-missing">بلا صورة لهاد التمرين — ما لقيناش رسمة صحيحة ديالو، والشرح كافي.</p>`}
          ${eq ? `<div class="chips"><span class="pill green">${esc(eq)}</span></div>` : ""}
          <ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
          ${tip ? `<div class="tip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="4"/></svg><span>${esc(tip)}</span></div>` : ""}
          <div class="log" data-log="${id}">
            <div class="pr-line" data-pr="${id}"></div>
            <div class="log-top"><b>سجّل هاذ التمرين</b><span class="log-last" data-last>—</span></div>
            <div data-sets></div>
            <div class="log-actions"><button class="btn btn-ghost btn-sm" type="button" data-add-set>+ مجموعة</button><label class="rest-set">راحة<select data-rest-sel aria-label="مدة الراحة بين المجموعات">${REST_OPTS.map((s) => `<option value="${s}"${s === restDur(id) ? " selected" : ""}>${s} ث</option>`).join("")}</select></label><span class="log-delta" data-delta></span></div>
          </div>`;
  }

  function exCard(x, d, i) {
    return exCardHead(x, i, d ? exCardInner(x, d) : "");
  }

  function paintExercises(idOrIds) {
    const ids = (Array.isArray(idOrIds) ? idOrIds : [idOrIds]).filter(Boolean);
    if (!ids.length) { const b = $("#ex-list"); if (b) b.innerHTML = ""; return; }
    /* the names and thumbnails come from the catalog alone: the list paints a
       whole round trip before the step-by-step text lands in the closed cards */
    loadCatalog().then(() => {
      const el = $("#ex-list");
      if (!el) return;
      const seen = {};
      const list = [];
      ids.forEach((mid) => (CAT.byMuscle[mid] || []).forEach((x) => {
        if (seen[x[0]]) return;
        seen[x[0]] = 1;
        list.push(x);
      }));
      const cEl = $("#muscle-count");
      if (cEl) cEl.textContent = arCount(list.length, "exercise");
      el.innerHTML = list.map((x, i) => exCard(x, null, i)).join("");
      bindExercises();
      Promise.all(ids.map((m) => loadDetail(m).catch(() => ({})))).then((res) => {
        const det = Object.assign({}, ...(res || []));
        list.forEach((x) => {
          const card = el.querySelector('.machine[data-id="' + x[0] + '"]');
          const inner = card && card.querySelector(".machine-inner");
          if (!inner) return;
          inner.innerHTML = exCardInner(x, det[x[0]]);
          const log = inner.querySelector(".log");
          if (log) paintLog(log, x[0]);
        });
      }).catch(() => {});
    }).catch(() => {
      const el = $("#ex-list");
      if (el) el.innerHTML = `<p class="ex-missing">ما قدرناش نحمّلو التمارين. عاود حمّل الصفحة.</p>`;
    });
  }

  function bindExercises() {
    $$("#ex-list .machine-head").forEach((b) => {
      b.addEventListener("click", () => {
        const card = b.closest(".machine");
        const open = card.classList.toggle("open");
        b.setAttribute("aria-expanded", open ? "true" : "false");
        const box = card.querySelector(".ex-full");
        if (open && box && !box.dataset.ready && box.getAttribute("data-full")) {
          const src = box.getAttribute("data-full");
          box.innerHTML = `<button class="ex-photo" type="button" data-ex="${src}" data-ex-name="${box.getAttribute("data-name")}" aria-label="كبّر الصورة"><img src="${src}" alt="صورة توضيحية" loading="lazy" decoding="async"><span class="ex-zoom">⤢</span></button>`;
          box.dataset.ready = "1";
          bindPhotos();
        }
      });
    });
    $$("#ex-list .log").forEach((card) => paintLog(card, card.getAttribute("data-log")));
    bindLogs();
  }

  function iconFor(i) {
    const icons = [
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6M20 9v6M7 7v10M17 7v10M7 12h10"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 17h18M6 17V9m12 8V9M9 5v14M15 5v14"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m4 18 6-6 4 4 6-8"/><path d="M20 8h-4M20 8v4"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 12h6M12 9v6"/></svg>'
    ];
    return icons[i % icons.length];
  }

  const initial = (name) => (window.I18N ? window.I18N.initial(name) : String(name).slice(0, 1));

  /* ---------------- plate calculator ---------------- */
  const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
  const BARS = [20, 15, 10];

  function plateMath(target, bar) {
    const perSide = (target - bar) / 2;
    if (!isFinite(perSide) || perSide < 0) return { bad: "low" };
    let need = perSide;
    const used = [];
    PLATES.forEach((p) => {
      const n = Math.floor((need + 1e-9) / p);
      if (n > 0) { used.push([p, n]); need -= n * p; }
    });
    const made = Math.round((bar + 2 * (perSide - need)) * 100) / 100;
    const exact = Math.abs(need) < 1e-9;
    const step = PLATES[PLATES.length - 1] * 2;
    return { used: used, exact: exact, made: made, gap: Math.round((target - made) * 100) / 100, next: Math.round((made + step) * 100) / 100 };
  }

  function plateRow() {
    const t = parseFloat(state.plate && state.plate.t);
    const bar = BARS.indexOf(parseFloat(state.plate && state.plate.bar)) >= 0 ? parseFloat(state.plate.bar) : 20;
    return `<div class="glass plate" id="plate-calc">
      <div class="plate-head"><div><span class="eyebrow">حاسبة الپلاكات</span><h2>شحال من پلاكة فكل جيهة</h2></div></div>
      <div class="plate-inputs">
        <label class="plate-f"><span>الوزن المطلوب (كغ)</span><input id="plate-target" type="number" inputmode="decimal" min="0" step="0.5" value="${isFinite(t) ? t : ""}" placeholder="100"></label>
        <div class="plate-bar"><span>البار</span>
          <div class="segmented" role="group" aria-label="وزن البار">
            ${BARS.map((b) => `<button type="button" data-bar="${b}" class="${b === bar ? "on" : ""}">${b}</button>`).join("")}
          </div>
        </div>
      </div>
      <div class="plate-out" id="plate-out" aria-live="polite"></div>
      <p class="plate-note">الپلاكات المتوفرة: ${PLATES.map((p) => p + " كغ").join(" · ")} — بلا حد فالشحال، كل جيهة بحال صاحبتها.</p>
    </div>`;
  }

  function paintPlates() {
    const box = $("#plate-out");
    if (!box) return;
    const t = parseFloat(($("#plate-target") || {}).value);
    const barEl = $("[data-bar].on");
    const bar = barEl ? parseFloat(barEl.getAttribute("data-bar")) : 20;
    state.plate = { t: isFinite(t) ? t : "", bar: bar };
    save();
    if (!isFinite(t) || t <= 0) {
      box.innerHTML = '<p class="plate-hint">دخّل الوزن المطلوب وغادي نحسب ليك الپلاكات.</p>';
      return;
    }
    if (t > 500) {
      box.innerHTML = '<p class="plate-warn">' + t + ' كغ ماشي وزن حقيقي. أقصى وزن فهاد الحاسبة 500 كغ.</p>';
      return;
    }
    const r = plateMath(t, bar);
    if (r.bad === "low") {
      box.innerHTML = '<p class="plate-warn">الوزن اللي دخلت (' + t + ' كغ) قل من البار (' + bar + ' كغ). زيد فالوزن ولا اختار بار أخف.</p>';
      return;
    }
    const pills = r.used.length
      ? r.used.map((u) => `<span class="plate-pill"><b class="num">${u[0]}</b> × ${u[1]}</span>`).join("")
      : '<span class="plate-pill none">بلا پلاكات</span>';
    box.innerHTML = `<div class="plate-side"><span class="plate-side-label">فكل جيهة</span><div class="plate-pills">${pills}</div></div>`
      + `<p class="plate-total">المجموع: <b class="num">${bar}</b> + 2 × <b class="num">${Math.round(((r.exact ? t : r.made) - bar) / 2 * 100) / 100}</b> = <b class="num lime">${r.exact ? t : r.made}</b> كغ</p>`
      + (r.exact
        ? '<p class="plate-ok">الوزن كيتدار بالضبط.</p>'
        : `<p class="plate-warn">${t} كغ ما كيتدارش بالضبط بهاد الپلاكات. أقرب وزن ممكن: <b class="num">${r.made}</b> كغ${r.made < t ? " (ناقص " + r.gap + " كغ)" : ""}، ولا <b class="num">${r.next}</b> كغ إلا زدتي پلاكة 1.25 فكل جيهة.</p>`);
  }

  function bindPlates() {
    const box = $("#plate-calc");
    if (!box) return;
    const inp = $("#plate-target");
    if (inp) inp.addEventListener("input", paintPlates);
    $$("[data-bar]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-bar]").forEach((x) => x.classList.toggle("on", x === b));
      paintPlates();
    }));
    paintPlates();
  }

  function viewSchedule() {
    const today = new Date().getDay();
    const hasExample = state.sessions.some((s) => s.example);
    const byDay = D.days.map((_, i) => state.sessions.filter((s) => s.day === i)).map((arr) => arr.length);
    return `
    <div class="section-head" style="margin-top:6px">
      <div><span class="eyebrow">الجدول</span><h2>حصص الأسبوع</h2><p>${state.sessions.length ? arWeekSessions(state.sessions.length) : "ما عندك حتى حصة"}</p></div>
      <button class="btn btn-primary btn-sm" id="add-session" type="button">+ حصة</button>
    </div>
    <div class="week glass">
      ${D.daysShort.map((d, i) => `<div class="day ${byDay[i] ? "has" : ""} ${i === today ? "today" : ""}"><b>${d}</b><span>${byDay[i] || "—"}</span></div>`).join("")}
    </div>
    ${hasExample ? `<p style="color:var(--muted-2);font-size:12px;margin:0 4px 10px">هاذي حصص أمثلة. بدّلها ولا زيد حصصك.</p>` : ""}
    ${state.sessions.length ? D.days.map((dn, i) => {
      const list = state.sessions.filter((s) => s.day === i).sort((a, b) => a.time.localeCompare(b.time));
      if (!list.length) return "";
      return `<div class="section-head" style="margin:16px 2px 8px"><div><h2 style="font-size:14px;color:var(--muted)">${dn}${i === today ? " · اليوم" : ""}</h2></div></div>` +
        list.map((s) => {
          const ids = sessionMuscles(s);
          const exN = ids.reduce((acc, mid) => acc + (CAT.counts[mid] || 0), 0);
          return `<div class="session">
            <div class="session-when"><b class="num">${esc(s.time)}</b><span>${esc(D.daysShort[s.day])}</span></div>
            <div class="session-body"><h3><a class="next-link" href="#session/${esc(s.id)}">${esc(sessionTitle(s))}</a></h3><p>${esc(ids.map((mid) => { const m = muscleById(mid); return m ? m.fr : ""; }).filter(Boolean).join(" · "))} · ${exN ? arCount(exN, "exercise") + " متوفر" : ""}</p></div>
            <div class="session-actions">
              <button type="button" data-go-session="${esc(s.id)}" aria-label="شوف الحصة" title="شوف الحصة"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
              <button type="button" data-edit="${s.id}" aria-label="بدّل" title="بدّل"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4l10-10-4-4L4 16v4z"/></svg></button>
              <button type="button" data-del="${s.id}" aria-label="حيد" title="حيد"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg></button>
            </div>
          </div>`;
        }).join("");
    }).join("") : `<div class="empty"><b>ما عندك حتى حصة</b>زيد حصة، اختار النهار والوقت والعضلة، ونفكرك ملي يجي الوقت.</div>`}
    ${plateRow()}
    <div class="glass" style="padding:16px;margin-top:18px">
      <div class="switch">
        <div><b>الإشعارات</b><span>${state.settings.notify ? "مفعّلة — غادي نفكرك فكل حصة" : "خلي التطبيق يفكرك بوقت الحصة والعضلة"}</span></div>
        <button class="toggle ${state.settings.notify ? "on" : ""}" id="toggle-notify" type="button" aria-label="الإشعارات" aria-pressed="${state.settings.notify}"></button>
      </div>
      <button class="btn btn-ghost btn-sm" id="test-notify" type="button" style="width:100%">جرّب إشعار دابا</button>
      <div class="switch" style="margin-top:12px">
        <div><b>تذكير والتطبيق مسدود</b><span>${state.settings.push ? "مفعّل — كيوصلك إشعار حتى إلا كان التطبيق مسدود" : "تفعيلو باش الإشعار يوصلك حتى إلا كان التطبيق مسدود"}</span></div>
        ${isNativeApp() ? "" : `<button class="toggle ${state.settings.push ? "on" : ""}" id="toggle-push" type="button" aria-label="تذكير والتطبيق مسدود" aria-pressed="${!!state.settings.push}"></button>`}
      </div>
      ${state.settings.pushError ? `<p class="push-warn">ما قدرناش نسجلو التذكير ديال التطبيق المسدود (الإعداد مازال ما كملش). استعمل "زيد الحصص فتقويم التيليفون (.ics)" — هي كتفكرك حتى إلا كان التطبيق مسدود.</p>` : ""}
      <button class="btn btn-ghost btn-sm" id="export-ics" type="button" style="width:100%;margin-top:8px">زيد الحصص فتقويم التيليفون (.ics)</button>
      <p style="color:var(--muted-2);font-size:12px;margin:12px 2px 0;line-height:1.8">الإشعار كيخدم ملي التطبيق محلول ولا مثبّت. إلا بغيتي تنبيه ديما، زيد الحصص فتقويم التيليفون — هي اللي كتفكرك حتى إلا كان التطبيق مسدود.</p>
    </div>
    ${footerNote()}`;
  }

  const foodLabel = (t) => (t === "pre" ? "قبل الحصة" : t === "snack" ? "سناك" : "بعد الحصة");
  function recipeCard(r) {
    const cardImg = r.imgC || r.img;
    const art = cardImg
      ? `<img src="${cardImg}" alt="${esc(r.name)}" width="400" height="250" loading="lazy" decoding="async">`
      : `<div class="recipe-art" aria-hidden="true"><span>${esc(initial(r.name || "?"))}</span></div>`;
    return `<button class="recipe" type="button" data-recipe="${r.id}">
      <div class="recipe-img">${art}<span class="tag ${r.type}">${foodLabel(r.type)}</span></div>
      <div class="recipe-body">
        <h3>${esc(r.name)}</h3>
        <p>${esc(r.when)}</p>
        <div class="macros"><span><b class="num">${r.kcal}</b> kcal</span><span>بروتين <b class="num">${r.protein}g</b></span><span>كارب <b class="num">${r.carbs}g</b></span></div>
      </div>
    </button>`;
  }

  function fetchRecipes(tries) {
    return fetch("data/recipes.json", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .catch((e) => {
        if (tries > 0) return new Promise((res) => setTimeout(res, 700)).then(() => fetchRecipes(tries - 1));
        throw e;
      });
  }

  function loadRecipes() {
    if (CAT.recipes) return CAT.recipes;
    CAT.recipes = fetchRecipes(2)
      .then((list) => list)
      .then((list) => {
        const have = new Set(D.recipes.map((r) => r.id));
        list.forEach((r) => { if (!have.has(r.id)) D.recipes.push(r); });
        const c = $("#food-count");
        if (c) c.textContent = arCount(D.recipes.length, "recipe") + " بالماكروز ديالها";
        const grid = $("#food-grid");
        if (grid) {
          const on = document.querySelector("[data-food].on");
          const f = on ? on.getAttribute("data-food") : "all";
          const items = f === "all" ? D.recipes : D.recipes.filter((r) => r.type === f);
          grid.innerHTML = items.map(recipeCard).join("");
          bindRecipes();
        }
        return D.recipes;
      })
      .catch(() => D.recipes);
    return CAT.recipes;
  }

  function viewFood() {
    setTimeout(loadRecipes, 0);
    const pre = D.recipes.filter((r) => r.type === "pre");
    const post = D.recipes.filter((r) => r.type === "post");
    return `
    <div class="section-head" style="margin-top:6px">
      <div><span class="eyebrow">الماكلة</span><h2>شنو تاكل قبل وبعد</h2><p id="food-count">${arCount(D.recipes.length, "recipe")} بالماكروز ديالها</p></div>
    </div>
    <div class="segmented" role="tablist">
      <button class="on" data-food="all" type="button">كلشي</button>
      <button data-food="pre" type="button">قبل الحصة</button>
      <button data-food="post" type="button">بعد الحصة</button>
      <button data-food="snack" type="button">سناك</button>
    </div>
    <div class="grid" id="food-grid">
      ${D.recipes.map(recipeCard).join("")}
    </div>
    <div class="glass" style="padding:16px;margin-top:18px">
      <div class="tip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="4"/></svg><span>القاعدة البسيطة: قبل الحصة كارب + شوية بروتين، من بعدها بروتين + كارب. الماكروز هنا تقديرية حسب الكمية.</span></div>
    </div>
    ${footerNote()}`;
  }

  function spotifyEmbed(u) {
    if (!/^https:\/\/open\.spotify\.com\/(playlist|track|album|artist|episode|show)\/[A-Za-z0-9]+/.test(u)) return "";
    return u.split("?")[0].replace("open.spotify.com/", "open.spotify.com/embed/");
  }

  function spotifyBlock() {
    const u = (state.spotify && state.spotify.url) || "";
    const embed = spotifyEmbed(u);
    return `<section class="spotify glass">
      <div class="section-head" style="margin:0 0 10px"><div><span class="eyebrow">Spotify</span><h2>الموسيقى ديالك</h2><p>حط لينك ديال playlist ولا track من Spotify وكيتشغل هنا، بحسابك.</p></div></div>
      <div class="sp-row">
        <input id="sp-url" class="sp-input" type="url" inputmode="url" dir="ltr" placeholder="https://open.spotify.com/playlist/..." value="${esc(u)}">
        <button id="sp-save" class="btn btn-primary btn-sm" type="button">شغّل</button>
      </div>
      ${embed ? `<div class="sp-frame"><iframe src="${esc(embed)}" width="100%" height="352" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Spotify"></iframe></div>` : ""}
      <div class="sp-links">
        <a class="btn btn-ghost btn-sm" href="https://open.spotify.com/search/high%20energy%20workout" target="_blank" rel="noopener">قلّب على playlists ديال الجيم</a>
        ${u ? `<button id="sp-clear" class="btn btn-ghost btn-sm" type="button">حيّد</button>` : ""}
      </div>
      <p class="sp-note">الصوت كيجي من Spotify، ماشي من الموقع. إلا ما كنتيش داخل بحسابك، Spotify كيعطيك 30 ثانية من كل موسيقى.</p>
    </section>`;
  }

  /* ---------- his own music: the files stay on this device, in IndexedDB ---------- */
  const MUSIC_DB = "gymbo-music", MUSIC_STORE = "tracks";
  let MY_TRACKS = [];            /* {id, title, artist, url, size} */
  let MY_READY = false, MY_P = null, CURRENT_PAGE = "";
  function mdb() {
    return new Promise((res, rej) => {
      if (!("indexedDB" in window)) return rej(new Error("no idb"));
      const r = indexedDB.open(MUSIC_DB, 1);
      r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(MUSIC_STORE)) db.createObjectStore(MUSIC_STORE, { keyPath: "id", autoIncrement: true }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  function mtx(mode, fn) {
    return mdb().then((db) => new Promise((res, rej) => {
      const tx = db.transaction(MUSIC_STORE, mode);
      const req = fn(tx.objectStore(MUSIC_STORE));
      tx.oncomplete = () => res(req ? req.result : undefined);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error);
    }));
  }
  function loadMine() {
    if (MY_P) return MY_P;
    MY_P = mtx("readonly", (s2) => s2.getAll()).then((rows) => {
      MY_TRACKS.forEach((t) => { try { URL.revokeObjectURL(t.url); } catch (e) {} });
      MY_TRACKS = (rows || []).sort((a, b) => a.id - b.id).map((r) => ({
        id: r.id, title: r.name || "Track", artist: r.artist || "ديالي",
        url: URL.createObjectURL(r.blob), size: r.size || 0
      }));
      MY_READY = true;
      refreshMusic();
      return MY_TRACKS;
    }).catch(() => { MY_READY = true; MY_TRACKS = []; return MY_TRACKS; });
    return MY_P;
  }
  function refreshMusic() {
    if (CURRENT_PAGE !== "music") return;
    const a = document.getElementById("audio");
    if (a && !a.paused) return;     /* never cut the music he is listening to */
    route();
  }
  function allTracks() {
    const mine = MY_TRACKS.map((t, i) => ({
      title: t.title, artist: t.artist, file: t.url, mine: true, id: t.id,
      img: "assets/img/alt" + ((i % 4) + 1) + ".jpg", bpm: 0
    }));
    return D.tracks.concat(mine);
  }
  function myMusicBlock() {
    const rows = MY_TRACKS.length
      ? MY_TRACKS.map((t, i) => `<div class="mtr">
          <span class="t"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></span>
          <button class="mplay" type="button" data-mplay="${D.tracks.length + i}" aria-label="شغل">▶</button>
          <button class="mdel" type="button" data-mdel="${t.id}" aria-label="حيّد">×</button>
        </div>`).join("")
      : `<p class="mm-empty">${MY_READY ? "ما زدتي حتى ملف دابا." : "كنقرا الملفات…"}</p>`;
    return `<section class="glass my-music" id="my-music">
      <div class="mm-head">
        <div><b>الموسيقى ديالي</b><span>الملفات كتبع فهاد التليفون بوحدو. ما كتطلعش لأي سيرفر.</span></div>
        <label class="btn btn-ghost btn-sm" for="mm-pick" style="width:auto">زيد ملفات</label>
      </div>
      <input id="mm-pick" type="file" accept="audio/*" multiple hidden>
      <div class="mm-list">${rows}</div>
      <p class="mm-note">أغانيك، من التيليفون ديالك. كيتشغلو من الجهاز، حتى بلا إنترنت، وكيبقاو من بعد ما تسد التطبيق.</p>
    </section>`;
  }

  function viewMusic() {
    const T = allTracks();
    const t = T[state.player.track] || T[0];
    return `
    <div class="section-head" style="margin-top:6px">
      <div><span class="eyebrow">الموسيقى</span><h2>شغل ديال الحصة</h2><p>موسيقى مجانية بلا حقوق — كتخدم بلا إنترنت من بعد أول مرة</p></div>
    </div>
    <section class="player glass" id="player">
      <div class="art">
        <img id="art-img" src="${t.img}" alt="">
        <div class="pulse"></div>
      </div>
      <div class="now">
        <h3 id="now-title">${esc(t.title)}</h3>
        <p id="now-artist">${esc(t.artist)}</p>
      </div>
      <div class="timeline">
        <span id="t-cur">0:00</span>
        <div class="bar" id="bar"><div class="fill" id="fill"></div></div>
        <span id="t-dur">0:00</span>
      </div>
      <div class="controls">
        <button id="shuffle" type="button" aria-label="خلط"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg></button>
        <button id="prev" type="button" aria-label="اللي قبل"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg></button>
        <button id="play" class="play" type="button" aria-label="شغل"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path id="play-ico" d="M8 5v14l11-7z"/></svg></button>
        <button id="next" type="button" aria-label="اللي بعد"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg></button>
        <button id="repeat" type="button" aria-label="عاود"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></button>
      </div>
      <div class="playlist">
        ${T.map((tr, i) => `<button class="track ${i === state.player.track ? "on" : ""}" data-track="${i}" type="button">
          <span class="n num">${i + 1}</span>
          <span class="t"><b>${esc(tr.title)}</b><span>${esc(tr.artist)}</span></span>
          <span class="d">${tr.mine ? "ديالي" : (tr.bpm ? tr.bpm + " BPM" : "تراك")}</span>
        </button>`).join("")}
      </div>
    </section>
    ${myMusicBlock()}
    ${spotifyBlock()}
    ${footerNote()}`;
  }

  function footerNote() {
    return `<div class="footer-note">
      المعلومات إرشادية، ماشي نصيحة طبية. <button class="credits-link" id="open-credits" type="button">المصادر والحقوق</button>
    </div>`;
  }

  function paintRecipeCredits() {
    const box = $("#recipe-credits");
    if (!box) return;
    const withPhoto = (D.recipes || []).filter((r) => r.img && r.credit);
    if (!withPhoto.length) return;
    const li = withPhoto.map((r) => `<li><b>${esc(r.name)}</b> — <a href="${esc(r.credit.page)}" target="_blank" rel="noopener">${esc(r.credit.author)}</a> · ${esc(r.credit.license)}</li>`).join("");
    box.innerHTML = `<label>صور الوصفات (${withPhoto.length}) — Wikimedia Commons</label><ul class="credits-list">${li}</ul>`;
  }

  const ANATOMY_CREDIT = {
    source: "Anatomography / DBCLS on Wikimedia Commons",
    repo: "https://commons.wikimedia.org/wiki/Category:Life_science_images_from_DBCLS",
    license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    basedOn: [
      { name: "BodyParts3D, © The Database Center for Life Science (DBCLS)", license: "CC BY 4.0", url: "https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html" }
    ],
    note: "الصور معدّلة: العضلة المستهدفة تبدّلت من الأصفر لليمون الموقع. الصور المشتقة كتبقى تحت نفس الرخصة CC BY 4.0.",
    files: [
      { f: "chest", m: "الصدر", view: "أمام", u: "https://commons.wikimedia.org/wiki/File:202304_Pectoralis_major_muscle.svg" },
      { f: "back", m: "الظهر", view: "خلف", u: "https://commons.wikimedia.org/wiki/File:202304_Latissimus_dorsi_muscle.svg" },
      { f: "glutes", m: "الجلوتيس", view: "خلف", u: "https://commons.wikimedia.org/wiki/File:202304_Gluteus_maximus_muscle.svg" }
    ]
  };

  function paintAnatomyCredits() {
    if (!Object.keys(ANATOMY).length) return;
    const box = $("#anatomy-credits");
    if (!box) return;
    const li = ANATOMY_CREDIT.files.map((r) => `<li><b>${esc(r.m)}</b> — ${esc(r.view)} · <a href="${esc(r.u)}" target="_blank" rel="noopener" style="color:var(--violet-text)">${esc(r.u.replace("https://commons.wikimedia.org/wiki/File:", ""))}</a></li>`).join("");
    const based = ANATOMY_CREDIT.basedOn.map((b) => `<a href="${esc(b.url)}" target="_blank" rel="noopener" style="color:var(--violet-text)">${esc(b.name)}</a> · ${esc(b.license)}`).join(" + ");
    box.innerHTML = `<label>رسومات التشريح (${ANATOMY_CREDIT.files.length})</label><ul class="credits-list">${li}</ul>
      <p style="color:var(--muted-2);font-size:12px;line-height:1.9">المصدر: <a href="${esc(ANATOMY_CREDIT.repo)}" target="_blank" rel="noopener" style="color:var(--violet-text)">${esc(ANATOMY_CREDIT.source)}</a> · الرخصة: <a href="${esc(ANATOMY_CREDIT.licenseUrl)}" target="_blank" rel="noopener" style="color:var(--violet-text)">${esc(ANATOMY_CREDIT.license)}</a><br>مبني على: ${based}<br>${esc(ANATOMY_CREDIT.note)}</p>`;
  }

  function creditsSheet() {
    setTimeout(paintRecipeCredits, 0);
    setTimeout(paintAnatomyCredits, 0);
    openSheet("المصادر والحقوق", `
      <p style="color:var(--muted);font-size:12.5px;line-height:1.9;margin:0 0 12px">كل رسمة ديال التمارين من مجموعة Everkinetic، نفس الخط ديال الرسم فكل التمارين. الرخصة CC BY-SA 4.0. بعض الرسومات من <a href="https://exerciseimages.com" target="_blank" rel="noopener" style="color:var(--violet-text)">exerciseimages.com</a> (مجانية مع ذكر المصدر والرابط). رسومات تشريح العضلات مولّدة من موديل Écorché (Charleeh) برخصة CC BY-SA 4.0، مبني على BodyParts3D و Z-Anatomy: <a href="https://github.com/Charleeh/ecorche" target="_blank" rel="noopener" style="color:var(--violet-text)">github.com/Charleeh/ecorche</a>. صور العضلات من Pexels، والموسيقى: Kevin MacLeod (incompetech.com) برخصة CC BY 4.0.</p>
      <div id="credits-box"><div class="ex-skel">كنحمّلو…</div></div>
      <div class="field" id="recipe-credits"></div>
      <div class="field" id="anatomy-credits"></div>
    `);
    fetch("data/credits.json", { cache: "no-cache" })
      .then((r) => r.json())
      .then((j) => {
        const box = $("#credits-box");
        if (!box) return;
        const rows = j.items || {};
        const keys = Object.keys(rows);
        const li = keys.map((k) => `<li><b>${esc(rows[k].t)}</b> — ${esc(j.author)} · ${esc(j.license)}</li>`).join("");
        box.innerHTML = `
          <div class="field"><label>رسومات التمارين (${keys.length})</label><ul class="credits-list">${li}</ul></div>
          <p style="color:var(--muted-2);font-size:12px;line-height:1.9">المصدر: <a href="${esc(j.dataset)}" target="_blank" rel="noopener" style="color:var(--violet-text)">${esc(j.dataset)}</a> · الرخصة: <a href="${esc(j.license_url)}" target="_blank" rel="noopener" style="color:var(--violet-text)">${esc(j.license)}</a></p>`;
      })
      .catch(() => {
        const box = $("#credits-box");
        if (box) box.innerHTML = `<p class="ex-missing">ما قدرناش نحمّلو لائحة الحقوق. المصدر: everkinetic/data على GitHub، رخصة CC BY-SA 4.0.</p>`;
      });
  }

  /* ---------------- bindings ---------------- */
  let audioEl = null;

  function bindView() {
    // muscle cards / nav links handled by hash
    $$(".machine-head").forEach((b) => {
      b.addEventListener("click", () => {
        const card = b.closest(".machine");
        const open = card.classList.toggle("open");
        b.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });

    $$("[data-start]").forEach((b) => b.addEventListener("click", () => startSession(b.getAttribute("data-start"))));
    $$("[data-finish]").forEach((b) => b.addEventListener("click", () => finishSession(b.getAttribute("data-finish"))));

    const add = $("#add-session");
    if (add) add.addEventListener("click", () => sessionSheet());

    $$("[data-edit]").forEach((b) => b.addEventListener("click", () => sessionSheet(b.getAttribute("data-edit"))));
    $$("[data-del]").forEach((b) => b.addEventListener("click", () => {
      const id = b.getAttribute("data-del");
      const idx = state.sessions.findIndex((s) => s.id === id);
      if (idx < 0) return;
      const removed = state.sessions[idx];
      state.sessions = state.sessions.filter((s) => s.id !== id);
      save(); route();
      toast("تحيدت الحصة", "تراجع", () => {
        state.sessions.splice(Math.min(idx, state.sessions.length), 0, removed);
        save(); route(); toast("رجعت الحصة");
      });
    }));
    $$("[data-go-muscle]").forEach((b) => b.addEventListener("click", () => { location.hash = "#muscle/" + b.getAttribute("data-go-muscle"); }));
    $$("[data-go-session]").forEach((b) => b.addEventListener("click", () => { location.hash = "#session/" + b.getAttribute("data-go-session"); }));

    const tg = $("#toggle-notify");
    if (tg) tg.addEventListener("click", async () => {
      if (state.settings.notify) { state.settings.notify = false; save(); route(); toast("الإشعارات مطفية"); }
      else { const ok = await enableNotifications(); route(); if (ok) setTimeout(() => showNotification("gymbo", "هاكا غادي يبان الإشعار ديال الحصة."), 900); }
    });
    const tp = $("#toggle-push");
    if (tp) tp.addEventListener("click", async () => {
      if (state.settings.push) {
        try {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          if (sub) await sub.unsubscribe();
          if (fbDb && fbFs) {
            try {
              await fbFs.setDoc(fbFs.doc(fbDb, "push_subs", state.device), { disabled: true, endpoint: "", updatedAt: Date.now() }, { merge: true });
            } catch (e) { /* nothing to clean up if it was never saved */ }
          }
        } catch (e) { /* ignore */ }
        state.settings.push = false; save(); route(); toast("تذكير التطبيق المسدود تطفي");
      } else {
        await enablePush();
      }
    });

    const tn = $("#test-notify");
    if (tn) tn.addEventListener("click", async () => {
      if (!state.settings.notify) { const ok = await enableNotifications(); if (!ok) return; route(); }
      const n = nextSession();
      const mu = n ? sessionTitle(n.session) : "حصة";
      showNotification("وقت الحصة", mu + " — " + (n ? n.session.time : "18:30"));
      toast("صيفطنا إشعار تجريبي");
    });
    const ics = $("#export-ics");
    if (ics) ics.addEventListener("click", exportICS);

    $$("[data-food]").forEach((b) => b.addEventListener("click", () => {
      const f = b.getAttribute("data-food");
      $$("[data-food]").forEach((x) => x.classList.toggle("on", x === b));
      const grid = $("#food-grid");
      if (!grid) return;
      const list = f === "all" ? D.recipes : D.recipes.filter((r) => r.type === f);
      grid.innerHTML = list.map(recipeCard).join("");
      bindRecipes();
    }));
    bindRecipes();
    bindPhotos();
    const cl = $("#open-credits");
    if (cl) cl.addEventListener("click", creditsSheet);

    const spSave = $("#sp-save");
    if (spSave) spSave.addEventListener("click", () => {
      const v = ($("#sp-url").value || "").trim();
      if (v && !spotifyEmbed(v)) { toast("هادشي ماشي لينك ديال Spotify"); return; }
      state.spotify = { url: v };
      save(); route();
      toast(v ? "تشغل Spotify" : "تحيد Spotify");
    });
    const spClear = $("#sp-clear");
    if (spClear) spClear.addEventListener("click", () => { state.spotify = { url: "" }; save(); route(); toast("تحيد Spotify"); });

    bindPlates();
  }

  function bindPhotos() {
    $$("[data-ex]").forEach((b) => b.addEventListener("click", () => {
      const src = b.getAttribute("data-ex");
      const name = b.getAttribute("data-ex-name") || "";
      openSheet(name, `<img src="${src}" alt="" style="width:100%;border-radius:16px;background:transparent;display:block">`);
    }));
  }

  function bindRecipes() {
    $$("[data-recipe]").forEach((b) => b.addEventListener("click", () => recipeSheet(b.getAttribute("data-recipe"))));
  }

  /* the player keeps one <audio> for the whole session: leaving the page no longer stops the music */
  const fmt = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  function ensureAudio() {
    if (audioEl && audioEl.parentNode) return audioEl;
    audioEl = document.createElement("audio");
    audioEl.id = "audio";
    audioEl.preload = "metadata";
    document.body.appendChild(audioEl);
    audioEl.addEventListener("loadedmetadata", () => {
      const dur = $("#t-dur");
      if (dur) dur.textContent = fmt(audioEl.duration);
      paintProgress();
    });
    audioEl.addEventListener("timeupdate", () => {
      state.player.time = audioEl.currentTime;
      paintProgress();
    });
    audioEl.addEventListener("ended", () => {
      if (state.player.repeat) { audioEl.currentTime = 0; audioEl.play().catch(() => {}); return; }
      nextTrack();
    });
    audioEl.addEventListener("play", () => paintPlaying(true));
    audioEl.addEventListener("pause", () => paintPlaying(false));
    return audioEl;
  }
  function paintProgress() {
    const fill = $("#fill"), cur = $("#t-cur");
    if (!fill || !cur || !audioEl) return;
    if (audioEl.duration) fill.style.width = (audioEl.currentTime / audioEl.duration * 100) + "%";
    cur.textContent = fmt(audioEl.currentTime);
    const dur = $("#t-dur");
    if (dur && audioEl.duration) dur.textContent = fmt(audioEl.duration);
  }
  function paintPlaying(on) {
    const player = $("#player"), ico = $("#play-ico"), btn = $("#play");
    if (!player || !ico || !btn) return;
    ico.setAttribute("d", on ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5v14l11-7z");
    player.classList.toggle("playing", on);
    btn.setAttribute("aria-label", on ? "وقف" : "شغل");
  }
  /* Cloudflare Pages answers a Range request with the whole file, so the browser reports
     the audio as unseekable. A blob of the same file is seekable, and the service worker
     keeps it cached, so each built-in track is loaded through a blob URL. */
  const SRC_CACHE = {};
  const SRC_ORDER = [];
  function blobSrc(file) {
    if (SRC_CACHE[file]) return Promise.resolve(SRC_CACHE[file]);
    return fetch(file, { cache: "force-cache" }).then((r) => {
      if (!r.ok) throw new Error("http " + r.status);
      return r.blob();
    }).then((b) => {
      const u = URL.createObjectURL(b);
      SRC_CACHE[file] = u;
      SRC_ORDER.push(file);
      while (SRC_ORDER.length > 3) {
        const old = SRC_ORDER.shift();
        try { URL.revokeObjectURL(SRC_CACHE[old]); } catch (e) {}
        delete SRC_CACHE[old];
      }
      return u;
    });
  }
  function setTrack(i, play) {
    const T = allTracks();
    if (!T.length) return;
    state.player.track = ((i % T.length) + T.length) % T.length;
    save();
    const audio = ensureAudio();
    const t = T[state.player.track];
    if (audio.getAttribute("data-src") === t.file) { if (play) audio.play().catch(() => {}); return; }
    audio.setAttribute("data-src", t.file);
    if (t.mine) {
      audio.src = t.file;
      try { audio.load(); } catch (e) {}
      if (play) audio.play().catch(() => {});
      return;
    }
    blobSrc(t.file).then((u) => {
      if (audio.getAttribute("data-src") !== t.file) return;   /* he moved on while it loaded */
      audio.src = u;
      try { audio.load(); } catch (e) {}
      if (play) audio.play().catch(() => {});
    }).catch(() => {
      audio.src = t.file;                 /* fall back to streaming, still plays, just cannot scrub */
      try { audio.load(); } catch (e) {}
      if (play) audio.play().catch(() => {});
    });
  }
  function afterMusic() {
    const audio = ensureAudio();
    const T0 = allTracks();
    if (state.player.track >= T0.length) state.player.track = 0;
    const t = T0[state.player.track] || T0[0];
    if (t && audio.getAttribute("data-src") !== t.file) {
      setTrack(state.player.track, false);
    }
    paintPlaying(!audio.paused);
    paintProgress();
    const bar = $("#bar"), fill = $("#fill"), cur = $("#t-cur"), dur = $("#t-dur");
    const play = $("#play");
    const setIcon = (playing) => paintPlaying(playing);
    play.addEventListener("click", () => {
      if (audio.paused) audio.play().then(() => setIcon(true)).catch(() => toast("المتصفح منع التشغيل. عاود كليكي."));
      else { audio.pause(); setIcon(false); }
    });
    bar.addEventListener("click", (e) => {
      const r = bar.getBoundingClientRect();
      const ratio = (e.clientX - r.left) / r.width;
      if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration, ratio * audio.duration));
    });
    $("#next").addEventListener("click", () => nextTrack());
    $("#prev").addEventListener("click", () => {
      if (audio.currentTime > 4) { audio.currentTime = 0; return; }
      prevTrack();
    });
    const sh = $("#shuffle"), rp = $("#repeat");
    sh.classList.toggle("on", !!state.player.shuffle);
    rp.classList.toggle("on", !!state.player.repeat);
    sh.addEventListener("click", () => { state.player.shuffle = !state.player.shuffle; sh.classList.toggle("on", state.player.shuffle); save(); });
    rp.addEventListener("click", () => { state.player.repeat = !state.player.repeat; rp.classList.toggle("on", state.player.repeat); save(); });
    $$("[data-track]").forEach((b) => b.addEventListener("click", () => {
      setTrack(parseInt(b.getAttribute("data-track"), 10), true);
      route();
    }));
    const pick = $("#mm-pick");
    if (pick) pick.addEventListener("change", () => {
      const files = Array.from(pick.files || []).filter((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|oga|wav|opus|flac|weba)$/i.test(f.name));
      if (!files.length) { toast("اختار ملفات صوت"); return; }
      toast("كنزيد " + files.length + " ملف…");
      let chain = Promise.resolve();
      files.forEach((f) => {
        chain = chain.then(() => mtx("readwrite", (s2) => s2.add({ name: f.name.replace(/\.[^.]+$/, ""), artist: "", blob: f, size: f.size, type: f.type, added: Date.now() })));
      });
      chain.then(() => { MY_P = null; return loadMine(); })
        .then(() => { toast("زدت " + files.length + " ملف"); refreshMusic(); })
        .catch(() => toast("ما قدرتش نخزن الملفات. شوف المساحة فالتليفون."));
    });
    $$("[data-mplay]").forEach((b) => b.addEventListener("click", () => {
      setTrack(parseInt(b.getAttribute("data-mplay"), 10), true);
      route();
    }));
    $$("[data-mdel]").forEach((b) => b.addEventListener("click", () => {
      const id = parseInt(b.getAttribute("data-mdel"), 10);
      mtx("readwrite", (s2) => s2.delete(id)).then(() => { MY_P = null; return loadMine(); })
        .then(() => { if (state.player.track >= allTracks().length) { state.player.track = 0; save(); } refreshMusic(); })
        .catch(() => toast("ما قدرتش نحيّد الملف."));
    }));
    /* play/pause visuals come from the shared handlers in ensureAudio() */

    // lock screen / notification controls, so the music keeps going when the screen is off
    if ("mediaSession" in navigator) {
      const setMeta = (tr) => {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: tr.title,
            artist: tr.artist,
            album: "gymbo",
            artwork: [{ src: tr.img, sizes: "512x512", type: "image/jpeg" }]
          });
        } catch (e) { /* older browsers */ }
      };
      setMeta(t);
      const act = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) {} };
      act("play", () => { audio.play().catch(() => {}); });
      act("pause", () => audio.pause());
      act("nexttrack", () => nextTrack());
      act("previoustrack", () => prevTrack());
      act("seekto", (d) => { if (typeof d.seekTime === "number") audio.currentTime = d.seekTime; });
      /* the track change on "ended" is handled once, in ensureAudio() */
    }
  }

  function nextTrack() {
    const n = Math.max(1, allTracks().length);
    let i = state.player.track;
    if (state.player.shuffle) { let r = i; while (r === i && n > 1) r = Math.floor(Math.random() * n); i = r; }
    else i = (i + 1) % n;
    setTrack(i, true);
    if (CURRENT_PAGE === "music") route();
  }
  function prevTrack() {
    const n = Math.max(1, allTracks().length);
    setTrack(state.player.track - 1 + n, true);
    if (CURRENT_PAGE === "music") route();
  }

  /* ---------------- sheets ---------------- */
  function openSheet(title, html) {
    $("#sheet-title").textContent = title;
    $("#sheet-body").innerHTML = html;
    $("#sheet").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeSheet() {
    $("#sheet").hidden = true;
    document.body.style.overflow = "";
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeSheet();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });

  function recipeSheet(id) {
    const r = D.recipes.filter((x) => x.id === id)[0];
    if (!r) return;
    openSheet(r.name, `
      ${r.img ? `<img class="dish-photo" src="${r.img}" alt="">` : ""}
      ${r.credit ? `<p class="img-credit">صورة: <a href="${esc(r.credit.page)}" target="_blank" rel="noopener">${esc(r.credit.author)}</a> · ${esc(r.credit.license)} · Wikimedia Commons</p>` : ""}
      <div class="chips"><span class="pill green">${foodLabel(r.type)}</span><span class="pill">${esc(r.when)}</span></div>
      <div class="macros" style="border:0;padding:0;margin:6px 0 14px"><span><b class="num">${r.kcal}</b> kcal</span><span>بروتين <b class="num">${r.protein}g</b></span><span>كارب <b class="num">${r.carbs}g</b></span><span>دهون <b class="num">${r.fat}g</b></span></div>
      <div class="field"><label>المكونات</label><div class="ingredients">${r.ingredients.map((i) => `<span>${esc(i)}</span>`).join("")}</div></div>
      <div class="field"><label>كيفاش تحضّرها</label><ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
      ${r.tip ? `<div class="tip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="4"/></svg><span>${esc(r.tip)}</span></div>` : ""}
      ${r.est ? `<p class="est-note">الماكروز تقديرية حسب الكميات، ماشي نصيحة طبية.</p>` : ""}
    `);
  }

  function sessionSheet(editId) {
    const s = editId ? state.sessions.filter((x) => x.id === editId)[0] : null;
    const day = s ? s.day : new Date().getDay();
    const time = s ? s.time : "18:30";
    const picked = s ? sessionMuscles(s) : ["chest"];
    const hh = (String(time).split(":")[0] || "18").padStart(2, "0");
    const mm = (String(time).split(":")[1] || "30").padStart(2, "0");
    const mins = ["00", "15", "30", "45"].indexOf(mm) > -1 ? ["00", "15", "30", "45"] : ["00", "15", "30", "45", mm].sort();
    openSheet(s ? "بدّل الحصة" : "حصة جديدة", `
      <div class="field"><label>النهار</label>
        <div class="picker" id="pick-day">${D.daysShort.map((d, i) => `<button type="button" data-day="${i}" class="${i === day ? "on" : ""}">${d}</button>`).join("")}</div>
      </div>
      <div class="field"><label>الوقت</label>
        <div class="time-pick">
          <select id="pick-h" aria-label="الساعة">${Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0")).map((h) => `<option value="${h}"${h === hh ? " selected" : ""}>${h}</option>`).join("")}</select>
          <span class="tp-colon" aria-hidden="true">:</span>
          <select id="pick-m" aria-label="الدقيقة">${mins.map((m) => `<option value="${m}"${m === mm ? " selected" : ""}>${m}</option>`).join("")}</select>
        </div>
      </div>
      <div class="field"><label>العضلات <span class="field-hint">اختار وحدة ولا أكثر</span></label>
        <div class="picker picker-multi" id="pick-muscle">${D.muscles.map((m) => `<button type="button" data-muscle="${m.id}" aria-pressed="${picked.indexOf(m.id) > -1 ? "true" : "false"}" class="${picked.indexOf(m.id) > -1 ? "on" : ""}"><span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4.5 4.5L19 7"/></svg></span>${esc(m.ar)}</button>`).join("")}</div>
        <p class="pick-note" id="pick-count"></p>
      </div>
      <button class="btn btn-primary" id="save-session" type="button">${s ? "حفظ" : "زيد الحصة"}</button>
    `);
    let d = day, mu = picked.slice();
    $$("#pick-day button").forEach((b) => b.addEventListener("click", () => {
      d = parseInt(b.getAttribute("data-day"), 10);
      $$("#pick-day button").forEach((x) => x.classList.toggle("on", x === b));
    }));
    const paintCount = () => {
      const el = $("#pick-count");
      if (!el) return;
      el.textContent = mu.length ? arCount(mu.length, "muscle") + " فهاد الحصة" : "اختار عضلة على الأقل";
    };
    paintCount();
    $$("#pick-muscle button").forEach((b) => b.addEventListener("click", () => {
      const id = b.getAttribute("data-muscle");
      const at = mu.indexOf(id);
      if (at > -1) mu.splice(at, 1); else mu.push(id);
      b.classList.toggle("on", mu.indexOf(id) > -1);
      b.setAttribute("aria-pressed", mu.indexOf(id) > -1 ? "true" : "false");
      paintCount();
    }));
    $("#save-session").addEventListener("click", () => {
      const t = (($("#pick-h") || {}).value || "18") + ":" + (($("#pick-m") || {}).value || "30");
      if (!mu.length) { toast("اختار عضلة على الأقل"); return; }
      const list = D.muscles.map((m) => m.id).filter((id) => mu.indexOf(id) > -1);
      if (s) {
        s.day = d; s.time = t; s.muscles = list; s.muscle = list[0]; delete s.example;
      } else {
        state.sessions.push({ id: "s" + Date.now(), day: d, time: t, muscles: list, muscle: list[0] });
      }
      save(); closeSheet(); route();
      toast("تسجلت الحصة");
      if (state.settings.notify) {
        const n = nextSession();
        if (n && n.mins <= 60) toast("الحصة قريبة: " + n.mins + " دقيقة");
      }
    });
  }

  function profileSheet() {
    const p = state.profile || {};
    openSheet("الحساب", `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
        <div style="width:52px;height:52px;border-radius:50%;overflow:hidden;background:linear-gradient(135deg,#7d39eb,#2a1160);display:grid;place-items:center;font-weight:800">${p.photo ? `<img src="${esc(p.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">` : esc(initial(p.name || "أ"))}</div>
        <div><b style="font-size:15px">${esc(p.name || "أنا")}</b><div style="color:var(--muted);font-size:12px">${esc(p.email || (state.local ? "حساب محلي فهاد التيليفون" : ""))}</div></div>
      </div>
      <div class="switch"><div><b>الإشعارات</b><span>${state.settings.notify ? "مفعّلة" : "مطفية"}</span></div><button class="toggle ${state.settings.notify ? "on" : ""}" id="p-notify" type="button"></button></div>
      <button class="btn btn-ghost btn-sm" id="p-ics" type="button" style="width:100%">تصدير الحصص للتقويم</button>
      <a class="btn btn-primary btn-sm" id="p-apk" href="${APK_URL}" target="_blank" rel="noopener" style="width:100%;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:8px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>
        حمّل التطبيق (APK)</a>
      <p style="color:var(--muted-2);font-size:12px;margin:6px 2px 0;line-height:1.7">أندرويد 12 ولا فوق. الإصدار الجديد كيتنصب فوق القديم وبلا ما تضيع البيانات.</p>
      <button class="btn btn-ghost btn-sm" id="p-install" type="button" style="width:100%;margin-top:8px">ثبّت التطبيق فالتيليفون</button>
      <button class="btn btn-ghost btn-sm" id="p-out" type="button" style="width:100%;margin-top:8px;color:#ff9a9a">خروج</button>
      <p style="color:var(--muted-2);font-size:12px;margin-top:14px;line-height:1.9">البيانات ديالك كتتسجل فهاد التيليفون بوحدو. ما كاين حتى سيرفر كيقراها.</p>
    `);
    $("#p-notify").addEventListener("click", async () => {
      if (state.settings.notify) { state.settings.notify = false; save(); closeSheet(); route(); }
      else { await enableNotifications(); closeSheet(); route(); }
    });
    $("#p-ics").addEventListener("click", exportICS);
    $("#p-install").addEventListener("click", () => {
      if (window.__deferredPrompt) {
        window.__deferredPrompt.prompt();
        window.__deferredPrompt = null;
      } else {
        toast("من قائمة المتصفح: زيد للشاشة الرئيسية");
      }
    });
    $("#p-out").addEventListener("click", async () => {
      if (fbReady) {
        try {
          const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
          await m.signOut(fbAuth);
        } catch (e) {}
      }
      state.profile = null; state.local = false; save(); closeSheet(); showAuth();
    });
  }

  /* ---------------- ICS ---------------- */
  function exportICS() {
    if (!state.sessions.length) { toast("ما كاينش حصص باش نصدّرو"); return; }
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = () => {
      const d = new Date();
      return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z";
    };
    const dayCode = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    let ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//gymbo//Gym//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:gymbo — الحصص"];
    state.sessions.forEach((s) => {
      const mu = sessionTitle(s);
      const ids = sessionMuscles(s);
      const exN = ids.reduce((acc, mid) => acc + (CAT.counts[mid] || 0), 0);
      const [h, m] = s.time.split(":").map(Number);
      const now = new Date();
      const diff = (s.day - now.getDay() + 7) % 7;
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, h, m, 0, 0);
      const end = new Date(start.getTime() + 75 * 60000);
      const f = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
      ics.push("BEGIN:VEVENT");
      ics.push("UID:gymbo-" + s.id + "@gymbo");
      ics.push("DTSTAMP:" + stamp());
      ics.push("DTSTART:" + f(start));
      ics.push("DTEND:" + f(end));
      ics.push("RRULE:FREQ=WEEKLY;BYDAY=" + dayCode[s.day]);
      ics.push("SUMMARY:gymbo — " + mu);
      ics.push("DESCRIPTION:" + (ids.map((mid) => { const m = muscleById(mid); return m ? m.fr : ""; }).filter(Boolean).join(" · ") + " · " + arCount(exN, "exercise")));
      ics.push("BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:بقات 30 دقيقة على الحصة", "END:VALARM");
      ics.push("END:VEVENT");
    });
    ics.push("END:VCALENDAR");
    const blob = new Blob([ics.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gymbo-sessions.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("تحمّل الملف — حلو باش تزيدو فالتقويم");
  }

  /* ---------------- boot ---------------- */
  function boot() {
    window.addEventListener("hashchange", route);
    const langBtn = $("#btn-lang");
    if (langBtn && window.I18N) langBtn.addEventListener("click", () => window.I18N.set(window.I18N.lang === "en" ? "ar" : "en"));
    const bell = $("#btn-bell");
    if (bell) bell.addEventListener("click", () => {
      const bd = $("#bell-dot"); if (bd) bd.hidden = true;
      location.hash = "#schedule";
      setTimeout(() => { if (!state.settings.notify) enableNotifications().then(() => route()); }, 300);
    });
    const prof = $("#btn-profile");
    if (prof) prof.addEventListener("click", profileSheet);
    $("#btn-google").addEventListener("click", googleSignIn);
    $("#btn-local").addEventListener("click", localSignIn);

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").then((reg) => {
          reg.addEventListener("updatefound", () => {
            const w = reg.installing;
            if (!w) return;
            w.addEventListener("statechange", () => {
              /* a new build finished installing while an old one is running: take it */
              if (w.state === "installed" && navigator.serviceWorker.controller) w.postMessage({ type: "skipWaiting" });
            });
          });
        }).catch(() => {});
        const had = !!navigator.serviceWorker.controller;
        let reloaded = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (!had || reloaded) return;   /* first install: nothing to refresh */
          reloaded = true;
          location.reload();
        });
      });
    }
    /* the coach is 22 KB: it loads after the first screen is usable */
    const loadCoach = () => {
      if (window.__gymboCoach) return;
      const sc = document.createElement("script");
      sc.src = "js/coach.js?v=22";
      sc.async = true;
      document.head.appendChild(sc);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(loadCoach, { timeout: 3000 });
    else setTimeout(loadCoach, 1500);
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.__deferredPrompt = e; });

    const redirectReturn = /[?&](apiKey|oobCode|authType)=/.test(location.search);
    if (state.profile) { showApp(); setTimeout(checkUpdate, 2500); }
    else if (redirectReturn) {
      showAuth();
      authNote("كنكملو الدخول بحساب Google…");
      const gb = $("#btn-google");
      if (gb) { gb.style.opacity = ".55"; gb.disabled = true; }
    } else showAuth();

    /* Firebase is ~300 KB of third-party JS. It is fetched only when it is
       actually needed: a signed-in user syncing, or a redirect back from Google. */
    const needsFb = () => redirectReturn || !!(state.profile && state.profile.uid && !state.local);
    const startFb = () => initFirebase().then((ok) => {
      const gb = $("#btn-google");
      if (gb) { gb.disabled = false; gb.style.opacity = ok === false ? ".55" : ""; }
      if (ok === false) authNote("Google ما قدرناش نحمّلوه دابا. كمّل بلا حساب — كلشي كيتسجل فهاد التيليفون.");
      const noteEl = $("#auth-note");
      if (noteEl && /كنكملو/.test(noteEl.textContent) && !state.profile) {
        authNote("ما كملش الدخول بحساب Google. عاود جرّب، ولا كمّل بلا حساب.");
      }
      if (!state.profile && /[?&]demo=1/.test(location.search)) localSignIn();
      else if (state.profile) showApp();
    });
    if (needsFb()) {
      if ("requestIdleCallback" in window) requestIdleCallback(startFb, { timeout: 2500 });
      else setTimeout(startFb, 1200);
    }

    setInterval(tick, 20000);
    setTimeout(tick, 1500);
    loadMine();   /* his own tracks, read once from this device */

    // the catalog is what the first screen is built from: start it now
    loadCatalog().then(() => {
      if (/^#?(home|muscles)?$/.test(location.hash)) route();
    }).catch(() => {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
