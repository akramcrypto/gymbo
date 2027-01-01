/* gymbo — المدرب (coach)
   محرك أجوبة كيخدم فالصفحة بوحدها: بلا سيرفر، بلا مفتاح، بلا حساب، بلا فلوس.
   ترتيب المصادر: (1) الداتا ديالك فالتطبيق (الجدول، السجل، السيريات)،
   (2) مكتبة التطبيق (الماكينات والتقنيات + الوصفات بالماكروز)، (3) قواعد تدريب عامة.
   ما كيخترعش ماكينة، ما كيخترعش رقم ديال سيريات، ماكرو، ولا وصفة.
   ما كيديش نصيحة طبية. كل جواب كيقول منين جا. */
(function () {
  "use strict";
  if (window.__gymboCoach) return;
  window.__gymboCoach = true;

  var EN = false;
  try {
    EN = ((window.I18N && window.I18N.lang) || localStorage.getItem("gymbo.lang")) === "en";
  } catch (e) {}
  var UI_EN = EN;        /* chrome, and the chips before any message */
  var MSG_EN = EN;       /* the language of the answer being built */
  function L(ar, en) { return MSG_EN ? en : ar; }

  /* Arabic script, or Darija written in Latin letters, gets an Arabic answer.
     English gets English. Anything else follows the interface language. */
  var DARIJA_LATIN = /\b(salam|salamo|salamou|salam3likom|salam3likoum|labas|labes|wach|wesh|wech|chno|shno|shnu|ash|kifach|kifash|kifech|3ndi|andi|3andek|bzaf|bezzaf|mzyan|mezian|khoya|khouya|sahbi|bghit|bghiti|kanbghi|n7taj|nhtaj|khasni|khassni|3la|3lash|3lach|fach|fin|wa9t|wakt|7it|hit|daba|dba|ch7al|chhal|machi|walou|yak|yallah|dir|ndir|n3mel|nmel|3afak|afak|safi|tayb|tayeb|zwina|zwin|khubz|khobz|bjaj|djej|djaj|roz|rroz|hout|lham|l7am|tmar|btata|3sel|7lib|hlib|choufan|chofan|3ndi|m3aya|3endi|nsit|ma3rftch|ma3reftch|3reft|9adit|kmlt|deret|dert|kayn|kayna|makaynch|makainsh|wa9ila|wakha|bhal|ki|kiya|had|hadi|hada|hadak|dyal|dial|dyali|dialy)\b/i;
  var ARABIC = /[\u0600-\u06FF]/;
  var ARABIZI = /\b[a-z]{0,6}[3579][a-z]{1,}\b/i;   /* 3ndi, n7taj, bzaf7, wa9t */
  function looksArabic(t) { return ARABIC.test(t); }
  function looksLatinDarija(t) { return DARIJA_LATIN.test(t) || ARABIZI.test(t); }
  function messageLang(t) {
    if (looksArabic(t)) return false;
    if (looksLatinDarija(t)) return false;
    if (/[a-z]/i.test(t)) return true;
    return UI_EN;
  }

  var KEY = "qa3a.v1";
  var D = window.DATA || { muscles: [], recipes: [], days: [], daysShort: [] };

  /* ---------------- data ---------------- */
  var cache = {};
  function getJSON(url) {
    if (cache[url]) return cache[url];
    cache[url] = fetch(url, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .catch(function (e) { cache[url] = null; throw e; });
    return cache[url];
  }
  function readState() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  var LIB = null;
  function library() {
    if (LIB) return Promise.resolve(LIB);
    return getJSON("data/catalog.json").then(function (j) {
      LIB = { total: j.total || (j.ex || []).length, counts: j.counts || {}, rows: (j.ex || []).map(function (x) {
        return { id: x[0], ar: x[1], en: x[2], muscle: x[3], eq: x[4] };
      }) };
      return LIB;
    });
  }
  var REC = null;
  function recipes() {
    if (REC) return Promise.resolve(REC);
    return getJSON("data/recipes.json")
      .then(function (list) {
        var base = (D.recipes || []).slice();
        var have = {};
        base.forEach(function (r) { have[r.id] = 1; });
        (list || []).forEach(function (r) { if (!have[r.id]) base.push(r); });
        REC = base;
        return REC;
      })
      .catch(function () { REC = (D.recipes || []).slice(); return REC; });
  }

  var TECH = {};
  function technique(muscle) {
    if (TECH[muscle]) return Promise.resolve(TECH[muscle]);
    return getJSON("data/m/" + muscle + ".json")
      .then(function (j) { TECH[muscle] = j || {}; return TECH[muscle]; })
      .catch(function () { TECH[muscle] = {}; return TECH[muscle]; });
  }

  /* ---------------- text matching ---------------- */
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ئ/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه")
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function words(s) { return norm(s).split(" ").filter(Boolean); }
  function hasWord(t, w) { return (" " + norm(t) + " ").indexOf(" " + norm(w) + " ") > -1; }
  function anyWord(t, list) { for (var i = 0; i < list.length; i++) if (hasWord(t, list[i])) return true; return false; }
  function anySub(t, list) { var n = norm(t); for (var i = 0; i < list.length; i++) if (n.indexOf(norm(list[i])) > -1) return true; return false; }

  var STRIP = [
    /^(كيفاش|كيف|كيدار|كيديرو)\s+(ندير|نديرو|كيخدم|كيخدمش|نتدرب علي|نتدرب على|نستعمل)\s+/,
    /^(تقنيه|شرح|طريقه)\s+(ديال\s+)?/,
    /^(شنو|واش)\s+(هي|هو)\s+/,
    /^شحال\s+(من\s+)?(سيري|سيريات|مجموعات|تكرار|تكرارات)\s*/,
    /^(بدل|بدّل)\s+(ليا\s+)?/,
    /^بشنو\s+(نبدل|نبدّل)\s+/,
    /^بديل\s+(لل|ل|لـ|ديال|على)\s*/,
    /^how\s+(do|to)\s+(i\s+)?(do|use|perform|train)\s+/,
    /^what\s+(is|are)\s+/,
    /^tell\s+me\s+about\s+/,
    /^(technique|form)\s+(for|of)\s+/,
    /^sets\s+(on|for)\s+/,
    /^(swap|replace)\s+(for|out)?\s*/,
    /^(alternative|alternatives)\s+(to|for)\s+/,
    /^how\s+many\s+(sets|reps)\s+(on|for|in)\s+/,
    /^how\s+(much|many)\s+/
  ];
  function subject(q) {
    var s = norm(q);
    STRIP.forEach(function (r) { s = s.replace(r, ""); });
    s = s.replace(/^(ف|فـ|على|ديال|ل|لـ)\s+/, "").replace(/^(the|a|ال)\s*/, "");
    for (var g = 0; g < 6; g++) s = s.replace(/^(how|what|which|where|when|do|does|did|i|can|should|many|much|about|is|are|tell|me|to|for|on|in|of|my)\s+/, "");
    return s.trim();
  }
  function syn(q) { return String(q || "").replace(/بنش\s*بريس|بنش\s*برس/g, "ديفلوپي"); }
  var ALIAS = [
    [/بنش\s*بريس|بنش\s*برس|bench\s*press/, "0042"],
    [/بولاب|بولاپ|pull\s*up|pullup|عقلة/, "0087"],
    [/ديبس|ديپس|\bdips?\b/, "0054"]
  ];
  function score(q, row) {
    var s = norm(q);
    if (!s) return 0;
    var ar = norm(row.ar), en = norm(row.en);
    if (ar === s || en === s) return 100;
    if (ar.indexOf(s) === 0 || en.indexOf(s) === 0) return 92;
    if (ar.indexOf(s) > -1 || en.indexOf(s) > -1) return 84;
    var qw = s.split(" ").filter(function (w) { return w.length > 1; });
    if (!qw.length) return 0;
    var hay = ar + " " + en;
    var hit = 0;
    qw.forEach(function (w) { if (hay.indexOf(w) > -1) hit++; });
    if (hit === qw.length) return 74;
    if (hit) return 40 + Math.round(30 * hit / qw.length);
    return 0;
  }
  function findExercise(q, lib, min) {
    var best = null, bestScore = min || 60;
    for (var i = 0; i < lib.rows.length; i++) {
      var sc = score(q, lib.rows[i]);
      if (sc > bestScore) { best = lib.rows[i]; bestScore = sc; }
    }
    return best;
  }
  function closest(q, lib, n) {
    var out = lib.rows.map(function (r) { return { r: r, s: score(q, r) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, n || 3)
      .map(function (x) { return x.r; });
    return out;
  }
  function bestSubject(t, lib) {
    var alias = null;
    ALIAS.forEach(function (a) { if (a[0].test(norm(t)) || a[0].test(String(t))) alias = a[1]; });
    if (alias) {
      var hit = lib.rows.filter(function (r) { return r.id === alias; })[0];
      if (hit) return { row: hit, q: hit.ar };
    }
    var named = findInText(t, lib.rows);
    if (named) return { row: named, q: named.ar };
    var base = syn(subject(t));
    var cands = [base, base.replace(/^(ف|فـ)\s*/, ""), base.replace(/^(على|ديال|ل|لـ)\s+/, ""), syn(norm(t))];
    for (var i = 0; i < cands.length; i++) {
      if (!cands[i]) continue;
      var r = findExercise(cands[i], lib, 60);
      if (r) return { row: r, q: cands[i] };
    }
    return { row: null, q: base || syn(norm(t)) };
  }
  function findRecipe(q, list) {
    var best = null, bestScore = 55;
    for (var i = 0; i < list.length; i++) {
      var sc = score(q, { ar: list[i].name, en: list[i].name });
      if (sc > bestScore) { best = list[i]; bestScore = sc; }
    }
    return best;
  }
  function muscleName(id) {
    var m = (D.muscles || []).filter(function (x) { return x.id === id; })[0];
    return m ? m.ar : id;
  }
  function w(s) { return "<span>" + esc(s) + "</span>"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------------- his own data ---------------- */
  var pad2 = function (n) { return String(n).padStart(2, "0"); };
  function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function dayName(i) {
    var ar = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    var en = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return EN ? en[i] : ar[i];
  }
  function plan(st) {
    return (st.sessions || []).filter(function (s) { return s && typeof s.day === "number" && s.time; });
  }
  function todaySessions(st) {
    var d = new Date().getDay();
    return plan(st).filter(function (s) { return s.day === d; });
  }
  function nextUp(st) {
    var now = new Date(), best = null;
    plan(st).forEach(function (s) {
      var parts = String(s.time).split(":");
      var h = parseInt(parts[0], 10) || 0, mi = parseInt(parts[1], 10) || 0;
      for (var d = 0; d < 15; d++) {
        var t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, mi, 0, 0);
        if (t.getDay() !== s.day) continue;
        var diff = t - now;
        if (diff < -90 * 60000) continue;
        if (!best || diff < best.diff) best = { s: s, diff: diff, t: t };
        break;
      }
    });
    return best;
  }
  var AR_N = {
    day: { f: ["يوم", "يومين", "أيام", "يوم"], g: "m" },
    exercise: { f: ["تمرين", "تمرينين", "تمارين", "تمرين"], g: "m" },
    recipe: { f: ["وصفة", "وصفتين", "وصفات", "وصفة"], g: "f" },
    set: { f: ["سيري", "2 سيري", "سيريات", "سيري"], g: "m" },
    hour: { f: ["ساعة", "ساعتين", "سوايع", "ساعة"], g: "f" },
    minute: { f: ["دقيقة", "دقيقتين", "دقايق", "دقيقة"], g: "f" }
  };
  function arNoun(n, k) {
    var e = AR_N[k], v = Math.abs(Number(n) || 0);
    if (v === 1) return e.f[0];
    if (v === 2) return e.f[1];
    if (v >= 3 && v <= 10) return e.f[2];
    return e.f[3];
  }
  function arCount(n, k) {
    var e = AR_N[k], v = Math.abs(Number(n) || 0);
    if (v === 1) return e.f[0] + (e.g === "f" ? " وحدة" : " واحد");
    if (v === 2) return e.f[1];
    return v + " " + arNoun(v, k);
  }
  function arSpan(n, k) {
    var v = Math.abs(Number(n) || 0);
    return v >= 3 ? v + " " + arNoun(v, k) : arNoun(v, k);
  }
  function arDaysLogged(n) {
    var v = Math.abs(Number(n) || 0);
    if (v === 1) return "يوم واحد مسجل";
    if (v === 2) return "يومين مسجلين";
    if (v >= 3 && v <= 10) return v + " أيام مسجلين";
    return v + " يوم مسجل";
  }

  function inText(diff) {
    var mins = Math.round(diff / 60000);
    if (mins <= 0) return L("دابا", "now");
    if (mins < 60) return L("من بعد " + arSpan(mins, "minute"), "in " + mins + " min");
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h < 24) return L("من بعد " + arSpan(h, "hour") + (m ? " و " + arSpan(m, "minute") : ""), "in " + h + "h" + (m ? " " + m + "m" : ""));
    var dd = Math.round(h / 24);
    return L("من بعد " + arCount(dd, "day"), "in " + dd + (dd === 1 ? " day" : " days"));
  }
  function recentLogs(st, days) {
    var logs = st.logs || {}, out = [];
    var now = new Date();
    var from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
    var fromKey = ymd(from), toKey = ymd(now);
    Object.keys(logs).forEach(function (id) {
      var m = logs[id] || {};
      Object.keys(m).forEach(function (k) {
        if (k < fromKey || k > toKey) return;
        var sets = ((m[k] && m[k].sets) || []).filter(function (x) { return x && (x.w || x.r || x.done); });
        if (!sets.length) return;
        var vol = sets.reduce(function (a, x) { return a + (parseFloat(x.w) || 0) * (parseFloat(x.r) || 0); }, 0);
        out.push({ id: id, date: k, sets: sets, vol: vol });
      });
    });
    return out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function lastFor(st, id) {
    var m = (st.logs || {})[id] || {};
    var keys = Object.keys(m).sort();
    for (var i = keys.length - 1; i >= 0; i--) {
      var sets = ((m[keys[i]] && m[keys[i]].sets) || []).filter(function (x) { return x && (x.w || x.r || x.done); });
      if (sets.length) return { date: keys[i], sets: sets };
    }
    return null;
  }
  function dateShort(k) { return k.slice(8, 10) + "/" + k.slice(5, 7); }
  function srcLine(parts) {
    return '<div class="csrc">' + esc(parts.join(" · ")) + "</div>";
  }
  var SRC = {
    plan: function () { return L("الجدول ديالك", "your plan"); },
    log: function () { return L("السجل ديالك", "your log"); },
    lib: function () { return L("مكتبة التطبيق", "the app library"); },
    food: function () { return L("وصفات التطبيق", "the app recipes"); },
    general: function () { return L("معلومة تدريب عامة", "general training knowledge"); }
  };

  /* ---------------- safety screen (before anything else) ---------------- */
  var MED_SUB = ["اصاب", "كسور", "التهاب", "ستيرويد", "انابوليك", "هرمون", "كرياتين", "مكمل", "دوا", "ادويه",
    "جرعه", "فيتامين", "سكري", "سرطان", "عمليه جراحيه", "injur", "sprain", "fractur", "surgery", "medicat",
    "supplement", "steroid", "creatine", "dose", "dosage", "diabet", "cancer", "pregnan"];
  var MED_WORD = ["وجع", "وجعني", "كيوجع", "الم", "الام", "دوخه", "دوار", "تنفس", "قلب", "طبيب", "دكتور",
    "صيدلي", "مرض", "مريض", "سخونه", "pain", "hurt", "hurts", "injury", "injured", "doctor", "dizzy",
    "heart", "sick", "ill", "fever"];
  function medical(t) { return anySub(t, MED_SUB) || anyWord(t, MED_WORD); }
  function medicalAnswer() {
    return {
      html: esc(L("هادشي خاصو طبيب. أنا كنعاونك فالحصص والماكلة، والوجع ما نعالجوش. ما تدرّبش على الوجع، وإلا بقا شوف طبيب.",
          "That's for a doctor. I help with sessions and food; I don't treat pain. Don't train through it, and if it stays, see a doctor.")) +
        srcLine([L("حدود المدرب", "coach limits")])
    };
  }

  /* ---------------- answers ---------------- */
  /* a session can hold several muscles; an old single value reads as a one-item list */
  function sessMuscles(s) {
    if (!s) return [];
    var list = (s.muscles && s.muscles.length) ? s.muscles : (s.muscle ? [s.muscle] : []);
    return list.filter(Boolean);
  }
  function sessNames(s) {
    return sessMuscles(s).map(function (m) { return muscleName(m); }).join(" + ");
  }

  function answerToday(st, lib) {
    var todays = todaySessions(st);
    var nx = nextUp(st);
    var html = "", src = [SRC.plan()];
    if (todays.length) {
      var s = todays[0];
      var sids = sessMuscles(s);
      html += "<b>" + esc(L("حصة اليوم", "Today's session")) + "</b> — " + w(sessNames(s)) + " · " + esc(s.time);
      var n = sids.reduce(function (acc, mid) { return acc + ((lib.counts && lib.counts[mid]) || 0); }, 0);
      if (n) html += "<br>" + esc(L(arCount(n, "exercise") + " فالمكتبة على ", n + " exercises for ")) + w(sessNames(s));
      var mine = Object.keys(st.logs || {}).filter(function (id) {
        var row = lib.rows.filter(function (r) { return r.id === id; })[0];
        return row && sids.indexOf(row.muscle) > -1;
      }).slice(0, 3);
      if (mine.length) {
        html += "<br>" + esc(L("هادو اللي كتديرهم عادة:", "The ones you usually do:")) +
          "<ul>" + mine.map(function (id) {
            var row = lib.rows.filter(function (r) { return r.id === id; })[0];
            var last = lastFor(st, id);
            return "<li>" + w(row.ar) + (last ? " — " + esc(L("آخر مرة " + dateShort(last.date), "last " + dateShort(last.date))) : "") + "</li>";
          }).join("") + "</ul>";
        src.push(SRC.log());
      } else {
        var seenP = {};
        var picks = lib.rows.filter(function (r) {
          if (sids.indexOf(r.muscle) === -1 || seenP[r.id]) return false;
          seenP[r.id] = 1;
          return true;
        }).slice(0, 3);
        if (picks.length) {
          html += "<br>" + esc(L("من المكتبة، هادو 3:", "From the library, 3 to start with:")) +
            "<ul>" + picks.map(function (r) { return "<li>" + w(r.ar) + " — " + w(r.eq) + "</li>"; }).join("") + "</ul>";
        }
      }
      if (lib.total) src.push(SRC.lib());
      if (plan(st).length && plan(st).every(function (x) { return x.example; })) {
        html += "<br>" + esc(L("(هادو حصص أمثلة — بدّلها بحصصك من صفحة الجدول.)", "(These are example sessions — replace them with yours on the schedule page.)"));
      }
    } else if (nx) {
      html += "<b>" + esc(L("ما عندكش حصة اليوم.", "No session today.")) + "</b><br>" +
        esc(L("الحصة الجاية: ", "Next one: ")) + w(sessNames(nx.s)) + " · " + w(dayName(nx.s.day)) + " · " + esc(nx.s.time + " (" + inText(nx.diff) + ")");
      if (!plan(st).length) html = esc(L("ما عندك حتى حصة فالجدول. زيد حصة من صفحة الجدول: النهار، الوقت، والعضلة.",
        "You have no sessions in your plan. Add one from the schedule page: day, time, muscle."));
    } else {
      html = esc(L("ما عندك حتى حصة فالجدول. زيد حصة من صفحة الجدول: النهار، الوقت، والعضلة.",
        "You have no sessions in your plan. Add one from the schedule page: day, time, muscle."));
    }
    return { html: html + srcLine(src) };
  }

  function answerWeek(st, lib) {
    var rows = recentLogs(st, 7);
    if (!rows.length) {
      return {
        html: L("ما كاين حتى سيري مسجل فآخر 7 أيام.", "No sets logged in the last 7 days.") + "<br>" +
          L("من صفحة العضلة: دخّل الوزن والتكرار وعلّم ✓ على كل سيري — من بعد نعرف نقول ليك شنو درت وقداش تقدمت.",
            "On a muscle page: enter weight and reps and tick ✓ each set. Then I can tell you what you did and how you're moving.") +
          srcLine([SRC.log()])
      };
    }
    var days = {}, sets = 0, vol = 0;
    rows.forEach(function (r) { days[r.date] = 1; sets += r.sets.length; vol += r.vol; });
    var byId = {};
    rows.forEach(function (r) {
      byId[r.id] = byId[r.id] || { id: r.id, sets: 0, vol: 0, last: r.date };
      byId[r.id].sets += r.sets.length;
      byId[r.id].vol += r.vol;
      if (r.date > byId[r.id].last) byId[r.id].last = r.date;
    });
    var top = Object.keys(byId).map(function (k) { return byId[k]; })
      .sort(function (a, b) { return b.vol - a.vol; }).slice(0, 3);
    var nameOf = function (id) {
      var row = lib.rows.filter(function (r) { return r.id === id; })[0];
      return row ? row.ar : id;
    };
    return {
      html: "<b>" + esc(L("آخر 7 أيام", "Last 7 days")) + "</b><br>" +
        esc(L(arDaysLogged(Object.keys(days).length) + " · " + arCount(sets, "set") + " · " + Math.round(vol) + " كغ مجموع.",
          Object.keys(days).length + " days logged · " + sets + " sets · " + Math.round(vol) + " kg total volume.")) +
        "<ul>" + top.map(function (t) {
          return "<li>" + w(nameOf(t.id)) + " — " + esc(L(arCount(t.sets, "set"), t.sets + " sets")) + esc(L(" · آخر مرة " + dateShort(t.last), " · last " + dateShort(t.last))) + "</li>";
        }).join("") + "</ul>" +
        srcLine([SRC.log()])
    };
  }

  function findMany(q, lib, min, n) {
    var scored = lib.rows.map(function (r) { return { r: r, s: score(q, r) }; })
      .filter(function (x) { return x.s >= min; })
      .sort(function (a, b) { return b.s - a.s; });
    if (!scored.length) return [];
    if (scored[0].s >= 92 && (!scored[1] || scored[0].s - scored[1].s >= 8)) return [scored[0].r];
    return scored.slice(0, n || 3).map(function (x) { return x.r; });
  }
  function answerExercise(st, lib, q, wantSets) {
    var alias = null;
    ALIAS.forEach(function (a) { if (a[0].test(norm(q)) || a[0].test(String(q))) alias = a[1]; });
    if (alias) {
      var hit = lib.rows.filter(function (r) { return r.id === alias; })[0];
      if (hit) return answerExercise(st, lib, hit.ar, wantSets);
    }
    var many = findMany(q, lib, 60, 3);
    if (many.length > 1) {
      return {
        html: "<b>" + esc(L("هادو " + many.length + " قريبين من اللي سولتي:", "Here are " + many.length + " close to what you asked:")) + "</b>" +
          "<ul>" + many.map(function (r) { return "<li>" + w(r.ar) + " — " + w(r.eq) + "</li>"; }).join("") + "</ul>" +
          esc(L("سولني على واحدة منهم بالاسم ديالها.", "Ask me about one of them by its name.")) +
          srcLine([SRC.lib()])
      };
    }
    var row = many[0] || null;
    if (!row) {
      var near = closest(q, lib, 3);
      var html = "<b>" + esc(L("ما عنديش «" + q + "» فالمكتبة.", "«" + q + "» is not in the library.")) + "</b><br>" +
        esc(L("المكتبة فيها " + lib.total + " ماكينة وتقنية، وما نعطيكش حاجة ماشي موجودة فيها.",
          "The library has " + lib.total + " machines and techniques, and I won't hand you something that isn't in it."));
      if (near.length) {
        html += "<br>" + esc(L("أقرب حاجة عندي:", "Closest things I have:")) +
          "<ul>" + near.map(function (r) { return "<li>" + w(r.ar) + " — " + w(muscleName(r.muscle)) + "</li>"; }).join("") + "</ul>";
      }
      return { html: html + srcLine([SRC.lib()]) };
    }
    return technique(row.muscle).then(function (tech) {
      var t = tech[row.id] || null;
      var html = "<b>" + esc(row.ar) + "</b><br>" +
        w(muscleName(row.muscle)) + " · " + w(row.eq) + "<br>" +
        '<span style="color:var(--muted-2);font-size:12px">' + esc(row.en) + "</span>";
      if (t && t[0] && t[0].length) {
        html += "<ol>" + t[0].map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>";
        if (t[1]) html += "<b>" + esc(L("نقطة مهمة", "One thing to watch")) + ":</b> " + esc(t[1]);
      } else {
        html += "<br>" + esc(L("التقنية ديالها ما كايناش فالمكتبة.", "Its technique text isn't in the library."));
      }
      var last = lastFor(st, row.id);
      if (wantSets) {
        html += "<br><br><b>" + esc(L("شحال من سيري؟", "How many sets?")) + "</b> " +
          esc(L("المكتبة ما كتعطي عدد سيريات محدد، وما نعطيكش رقم من عندي.", "The library gives no prescribed set count, and I won't invent one."));
        if (last) {
          var done = last.sets.filter(function (s) { return s.w || s.r; });
          html += "<br>" + esc(L("اللي مسجل عندك عليها: " + dateShort(last.date) + " — " + arCount(last.sets.length, "set") +
            (done.length ? " (" + done.slice(0, 3).map(function (s) { return (s.w || "—") + "×" + (s.r || "—"); }).join(" · ") + ")" : "") + ".",
            "What you logged on it: " + dateShort(last.date) + " — " + last.sets.length + " sets" +
            (done.length ? " (" + done.slice(0, 3).map(function (s) { return (s.w || "—") + "×" + (s.r || "—"); }).join(" · ") + ")" : "") + "."));
        } else {
          html += "<br>" + esc(L("وما عندكش سجل عليها.", "And you have no log on it."));
        }
      } else if (last) {
        var d2 = last.sets.filter(function (s) { return s.w || s.r; });
        html += "<br><br>" + esc(L("آخر مرة " + dateShort(last.date) + ": " + arCount(last.sets.length, "set") +
          (d2.length ? " (" + d2.slice(0, 3).map(function (s) { return (s.w || "—") + "×" + (s.r || "—"); }).join(" · ") + ")" : "") + ".",
          "Last time " + dateShort(last.date) + ": " + last.sets.length + " sets" +
          (d2.length ? " (" + d2.slice(0, 3).map(function (s) { return (s.w || "—") + "×" + (s.r || "—"); }).join(" · ") + ")" : "") + "."));
      }
      return { html: html + srcLine([SRC.lib()].concat(last ? [SRC.log()] : [])) };
    });
  }

  function answerSwap(lib, q) {
    var row = findExercise(syn(q), lib, 60);
    if (!row) {
      var near = closest(q, lib, 3);
      return { html: "<b>" + esc(L("ما عنديش «" + q + "» فالمكتبة.", "«" + q + "» is not in the library.")) + "</b><br>" +
        (near.length ? esc(L("أقرب حاجة عندي:", "Closest things I have:")) + "<ul>" +
          near.map(function (r) { return "<li>" + w(r.ar) + " — " + w(r.eq) + "</li>"; }).join("") + "</ul>" : "") +
        srcLine([SRC.lib()]) };
    }
    var same = lib.rows.filter(function (r) { return r.muscle === row.muscle && r.id !== row.id; });
    var sameEq = same.filter(function (r) { return r.eq === row.eq; });
    var picks = (sameEq.length >= 2 ? sameEq : same).slice(0, 3);
    var html = "<b>" + esc(L("بدائل ", "Alternatives to ")) + w(row.ar) + "</b><br>" +
      esc(L("نفس العضلة: ", "Same muscle: ")) + w(muscleName(row.muscle));
    html += "<ul>" + picks.map(function (r) {
      return "<li>" + w(r.ar) + " — " + w(r.eq) + "</li>";
    }).join("") + "</ul>";
    if (!sameEq.length) html += esc(L("ما كاينش بديل بنفس الجهاز، فهادو من نفس العضلة بأجهزة أخرى.",
      "None share its equipment, so these are the same muscle on other equipment."));
    return { html: html + srcLine([SRC.lib()]) };
  }

  function answerFood(list, type, q) {
    var pool = list.filter(function (r) { return r.type === type; });
    if (q) {
      var one = findRecipe(q, list);
      if (one) return { html: recipeBlock(one, list) };
      return { html: "<b>" + esc(L("ما عنديش «" + q + "» فالوصفات.", "«" + q + "» is not in the recipes.")) + "</b><br>" +
        esc(L("المكتبة فيها " + list.length + " وصفة، وما نعطيكش وصفة ماشي فيها.", "The library has " + list.length + " recipes, and I won't invent one that isn't there.")) +
        srcLine([SRC.food()]) };
    }
    if (!pool.length) return { html: esc(L("ما كاينش وصفات فهاد الصنف.", "No recipes in that group.")) + srcLine([SRC.food()]) };
    var sorted = pool.slice().sort(function (a, b) {
      return type === "pre" ? (b.carbs || 0) - (a.carbs || 0) : (b.protein || 0) - (a.protein || 0);
    }).slice(0, 3);
    var head = type === "pre" ? L("قبل الحصة", "Before the session") : type === "snack" ? L("سناك", "Snack") : L("بعد الحصة", "After the session");
    var html = "<b>" + esc(head) + "</b>" + (type === "snack" ? "" : "<br>" + esc(L("كارب + شوية بروتين قبل، وبروتين + كارب من بعد.", "Carbs + some protein before, protein + carbs after.")));
    html += "<ul>" + sorted.map(function (r) {
      return "<li><b>" + esc(r.name) + "</b> — " + r.kcal + " kcal · " +
        esc(L("بروتين ", "protein ")) + r.protein + "g · " + esc(L("كارب ", "carbs ")) + r.carbs + "g<br>" +
        '<span style="color:var(--muted-2);font-size:12px">' + w(r.when || "") + "</span></li>";
    }).join("") + "</ul>" +
      esc(L("كل الوصفات فصفحة الماكلة.", "All of them are on the food page.")) +
      srcLine([SRC.food()]);
    return { html: html };
  }

  function recipeBlock(r, list) {
    return "<b>" + esc(r.name) + "</b><br>" +
      w(r.when || "") + "<br>" +
      r.kcal + " kcal · " + esc(L("بروتين ", "protein ")) + r.protein + "g · " + esc(L("كارب ", "carbs ")) + r.carbs + "g · " + esc(L("دهون ", "fat ")) + r.fat + "g" +
      (r.ingredients && r.ingredients.length ? "<br><b>" + esc(L("المقادير", "Ingredients")) + ":</b> " + esc(r.ingredients.join(" · ")) : "") +
      srcLine([SRC.food() + (r.est ? " · " + L("الماكروز تقديرية", "macros are estimates") : "")]);
  }

  function answerProtein(list, q) {
    var one = q ? findRecipe(q, list) : null;
    if (one) return { html: recipeBlock(one, list) };
    var top = list.slice().sort(function (a, b) { return (b.protein || 0) - (a.protein || 0); }).slice(0, 3);
    return {
      html: "<b>" + esc(L("البروتين فالوصفات", "Protein in the recipes")) + "</b><br>" +
        esc(L("ما كنسجلش الوزن ولا الهدف ديالك، فما نقدرش نحسب لك رقم بروتين خاصك — ما نعطيكش رقم من عندي.",
          "The app doesn't store your weight or goal, so I can't work out your own protein number, and I won't invent one.")) +
        "<br>" + esc(L("أعلى 3 فالمكتبة:", "Highest 3 in the library:")) +
        "<ul>" + top.map(function (r) {
          return "<li><b>" + esc(r.name) + "</b> — " + esc(L("بروتين ", "protein ")) + r.protein + "g · " + r.kcal + " kcal</li>";
        }).join("") + "</ul>" +
        srcLine([SRC.food()])
    };
  }

  /* ---------------- general training knowledge (short, labelled) ---------------- */
  var TOPICS = [
    { k: ["راحه", "الراحه", "بين السيريات", "rest", "between sets", "break"],
      ar: "بين السيريات: 60–90 ثانية فالتمارين الصغيرة، و2–3 دقايق فالثقيلة (سكوات، ديدليفت). إلا كنتي كتنفس بزربة مازال ما رتحتيش.",
      en: "Between sets: 60–90 seconds on small movements, 2–3 minutes on heavy ones (squat, deadlift). If you're still breathing hard, you're not rested yet." },
    { k: ["تسخين", "الإحماء", "احماء", "warmup", "warm up", "warm-up"],
      ar: "التسخين: 5–8 دقايق حركة خفيفة، من بعد 2–3 سيريات خفاف فالتمرين الأول. التسخين ماشي تعب، هو باش تدخل للوزن الثقيل بلا إصابة.",
      en: "Warm-up: 5–8 minutes of easy movement, then 2–3 light sets of your first exercise. A warm-up isn't a workout, it's how you get to the heavy weight safely." },
    { k: ["تقدم", "نزيد الوزن", "progress", "progressive", "overload", "increase"],
      ar: "التقدم: زيد شوية كل أسبوع — وزن صغير ولا تكرار زايد فنفس الوزن. إلا وصلتي 3 سيريات فنطاق التكرار ديالك بسهولة، زيد 2.5 كغ فالتمرين اللي بعدو. التطبيق كيحسب ليك هادشي فصفحة العضلة.",
      en: "Progression: add a little each week, either a small weight jump or one more rep at the same weight. When you hit your rep range on 3 sets comfortably, add 2.5 kg next time. The muscle page tracks this for you." },
    { k: ["شحال من مرة", "فالاسبوع", "كم مرة", "frequency", "how often", "per week"],
      ar: "شحال من مرة: كل عضلة 2 مرات فالأسبوع كافي وكيزيد. اللي مهم هو مجموع السيريات فالأسبوع، ماشي عدد الأيام.",
      en: "How often: twice a week per muscle is plenty and works well. Total weekly sets matter more than how many days you go." },
    { k: ["كارديو", "جري", "cardio", "running", "treadmill"],
      ar: "الكارديو: 20–30 دقيقة بعد الحصة ولا فنهار بلا حديد. ما كيقتلش العضلة إلا كنتي كتاكل مزيان.",
      en: "Cardio: 20–30 minutes after a session, or on a day without weights. It doesn't cost you muscle if you're eating enough." },
    { k: ["النعاس", "نعس", "sleep", "الراحه اليومية"],
      ar: "النعاس: 7–9 سوايع. هو اللي كيرجع العضلة، ماشي السيريات بوحدهم.",
      en: "Sleep: 7–9 hours. That's where the muscle comes back, not in the sets themselves." },
    { k: ["الما", "الماء", "water", "hydration", "شرب"],
      ar: "الما: شرب قبل الحصة وخلالها. إلا كان البول غامق بزاف، شرب أكثر.",
      en: "Water: drink before and during the session. If your pee is very dark, drink more." }
  ];
  function topicFor(t) {
    var n = norm(t);
    for (var i = 0; i < TOPICS.length; i++) {
      for (var j = 0; j < TOPICS[i].k.length; j++) {
        if (hasWord(t, TOPICS[i].k[j]) || n.indexOf(TOPICS[i].k[j]) > -1) return TOPICS[i];
      }
    }
    return null;
  }
  function answerTopic(tp) {
    return {
      html: (EN ? tp.en : tp.ar) + srcLine([SRC.general()])
    };
  }

  /* ---------------- food words: what is in his kitchen ---------------- */
  var FOOD = {
    egg: { ar: "البيض", al: ["بيض", "بيضه", "بيضات", "بيضة", "egg", "eggs", "oeuf", "oeufs"] },
    chicken: { ar: "الدجاج", al: ["دجاج", "دجاجه", "دجاجة", "دجاجات", "djaj", "djej", "bjaj", "chicken", "poulet"] },
    rice: { ar: "الأرز", al: ["ارز", "أرز", "رز", "rice", "roz", "riz"] },
    fish: { ar: "الحوت", al: ["حوت", "سمك", "سمكه", "سمكة", "fish", "poisson", "thon"] },
    meat: { ar: "اللحم", al: ["لحم", "لحمه", "لحمة", "lham", "l7am", "meat", "beef", "viande"] },
    bread: { ar: "الخبز", al: ["خبز", "خبزه", "خبزة", "باغيط", "باغيت", "khubz", "khobz", "bread", "pain"] },
    oats: { ar: "الشوفان", al: ["شوفان", "choufan", "chofan", "oats", "oat", "flocons", "avoine"] },
    milk: { ar: "الحليب", al: ["حليب", "لبن", "hlib", "7lib", "milk", "lait"] },
    dates: { ar: "التمر", al: ["تمر", "تمره", "تمرة", "تمرات", "tmar", "dates", "datte"] },
    potato: { ar: "البطاطا", al: ["بطاطا", "بطاطس", "btata", "potato", "potatoes", "pomme"] },
    lentils: { ar: "العدس", al: ["عدس", "lentils", "lentille", "lentilles"] },
    chickpeas: { ar: "الحمص", al: ["حمص", "chickpeas", "pois"] },
    tomato: { ar: "الطماطم", al: ["طماطم", "مطيشه", "مطيشة", "tomate", "tomates", "tomato", "tomatoes"] },
    onion: { ar: "البصل", al: ["بصل", "بصله", "بصلة", "onion", "onions", "oignon", "oignons"] },
    garlic: { ar: "الثوم", al: ["ثوم", "توم", "garlic", "ail"] },
    oil: { ar: "الزيت", al: ["زيت", "oil", "huile"] },
    honey: { ar: "العسل", al: ["عسل", "3sel", "honey", "miel"] },
    banana: { ar: "الموز", al: ["موز", "موزه", "موزة", "banana", "bananas", "banane"] },
    apple: { ar: "التفاح", al: ["تفاح", "تفاحه", "تفاحة", "apple", "pomme"] },
    cheese: { ar: "الجبن", al: ["جبن", "جبنه", "جبنة", "fromage", "cheese"] },
    butter: { ar: "الزبدة", al: ["زبده", "زبدة", "beurre", "butter"] },
    semolina: { ar: "السميد", al: ["سميد", "semoule", "semolina"] },
    couscous: { ar: "الكسكس", al: ["كسكس", "couscous"] },
    pasta: { ar: "المعكرونة", al: ["معكرونه", "معكرونة", "مكرونة", "pasta", "pates"] },
    veggies: { ar: "الخضر", al: ["خضر", "خضره", "خضرة", "لخضر", "legumes", "vegetables"] },
    pepper: { ar: "الفلفل", al: ["فلفل", "poivre", "pepper"] },
    cumin: { ar: "الكمون", al: ["كمون", "cumin"] },
    cinnamon: { ar: "القرفة", al: ["قرفه", "قرفة", "cinnamon", "cannelle"] },
    salt: { ar: "الملح", al: ["ملح", "sel", "salt"] },
    sugar: { ar: "السكر", al: ["سكر", "sucre", "sugar"] },
    coffee: { ar: "القهوة", al: ["قهوه", "قهوة", "cafe", "coffee"] },
    tea: { ar: "أتاي", al: ["اتاي", "أتاي", "شاي", "the", "tea"] },
    water: { ar: "الماء", al: ["ماء", "ما", "water", "eau"] },
    yogurt: { ar: "الياغورت", al: ["ياغورت", "زبادي", "yogurt", "yaourt", "danone"] },
    olive: { ar: "الزيتون", al: ["زيتون", "olives", "olive"] },
    flour: { ar: "الدقيق", al: ["دقيق", "طحين", "farine", "flour"] },
    tuna: { ar: "التونة", al: ["تونه", "تونة", "tuna"] },
    almond: { ar: "اللوز", al: ["لوز", "amandes", "almond", "almonds"] },
    walnut: { ar: "الكركاع", al: ["كركاع", "جوز", "noix", "walnut"] },
    raisin: { ar: "الزبيب", al: ["زبيب", "raisins"] },
    sesame: { ar: "الجلجلان", al: ["جلجلان", "سمسم", "sesame"] }
  };
  function normFood(w) {
    var n = norm(w).replace(/^ال/, "").replace(/^لل/, "");
    n = n.replace(/(ات|ين|ون)$/, "");
    n = n.replace(/ه$/, "");
    return n;
  }
  var FOOD_INDEX = (function () {
    var idx = {};
    Object.keys(FOOD).forEach(function (id) {
      idx[id] = 1;
      FOOD[id].al.forEach(function (a) {
        var k = normFood(a);
        if (k) idx[k] = id;
      });
    });
    return idx;
  })();
  function foodId(w) {
    var n = normFood(w);
    if (n && FOOD_INDEX[n]) return FOOD_INDEX[n];
    /* "والدجاج" / "بالبيض": the conjunction and the preposition ride on the word */
    var m = normFood(n.replace(/^(و|ف|ب|ل)/, ""));
    if (m && m !== n && FOOD_INDEX[m]) return FOOD_INDEX[m];
    return null;
  }
  function foodsIn(text) {
    var out = [], seen = {};
    words(text).forEach(function (w) {
      var id = foodId(w);
      if (id && !seen[id]) { seen[id] = 1; out.push(id); }
    });
    return out;
  }
  var UNIT = /^(غ|غرام|غرامات|كغ|كيلو|ملعقه|ملاعق|كاس|كيسان|حبه|حبات|فص|فصوص|رشه|قبضه|كوب|اكواب|لتر|مل|جوج|واحد|واحده|ثلاثه|ربع|نص|شويه|حسب|حسبان|كامل|كامله|مقطع|مقطعه|مبشور|مبشوره|مسلوق|مسلوقه|مطبوخ|مطبوخه|طري|طريه|شريحه|شرائح|علبه|صدر|فخذ|g|gr|kg|ml|cup|tbsp|tsp|scoop|salt|to)$/;
  function recipeItems(r) {
    var items = [], seen = {};
    (r.ingredients || []).forEach(function (line) {
      var ws = words(line);
      var hasOil = ws.some(function (w) { return foodId(w) === "oil"; });
      ws.forEach(function (w) {
        if (UNIT.test(w) || /^[0-9]+$/.test(w)) return;
        var id = foodId(w);
        if (id === "olive" && hasOil) return;
        var key = id || w;
        if (seen[key]) return;
        seen[key] = 1;
        items.push({ id: id, label: id ? FOOD[id].ar : w });
      });
    });
    return items;
  }
  function answerPantry(list, have) {
    var scored = [];
    list.forEach(function (r) {
      var items = recipeItems(r);
      if (!items.length) return;
      var hit = items.filter(function (i) { return i.id && have.indexOf(i.id) > -1; });
      if (!hit.length) return;
      scored.push({ r: r, items: items, hit: hit, score: hit.length / items.length, n: hit.length });
    });
    scored.sort(function (a, b) { return b.n - a.n || b.score - a.score; });
    if (!scored.length) {
      var common = {};
      list.forEach(function (r) {
        recipeItems(r).forEach(function (i) { if (i.id) common[i.label] = (common[i.label] || 0) + 1; });
      });
      var top = Object.keys(common).sort(function (a, b) { return common[b] - common[a]; }).slice(0, 12);
      return {
        html: "<b>" + esc(L("ما لقيتش وصفة بهاد المكونات.", "No recipe matches those ingredients.")) + "</b><br>" +
          esc(L("المكتبة فيها وصفات بهاد المكونات: ", "The library's recipes use: ")) + esc(top.join(" · ")) +
          srcLine([SRC.food()])
      };
    }
    var html = "<b>" + esc(L("هاداك اللي كيدخل بهاد المكونات:", "These fit what you have:")) + "</b>" +
      "<ul>" + scored.slice(0, 3).map(function (x) {
        var missing = x.items.filter(function (i) { return !(i.id && have.indexOf(i.id) > -1); })
          .map(function (i) { return i.label; });
        var missTxt = missing.slice(0, 4).join(" · ") + (missing.length > 4 ? " +" + (missing.length - 4) : "");
        return "<li><b>" + esc(x.r.name) + "</b> — " + x.r.kcal + " kcal · " +
          esc(L("بروتين ", "protein ")) + x.r.protein + "g<br>" +
          '<span style="color:var(--muted-2);font-size:12px">' +
          esc(L("عندك: ", "you have: ")) + esc(x.hit.map(function (i) { return i.label; }).join(" · ")) +
          (missing.length ? "<br>" + esc(L("ناقص: ", "missing: ")) + esc(missTxt) : "") +
          "</span></li>";
      }).join("") + "</ul>" +
      esc(L("كل الوصفات فصفحة الماكلة.", "All of them are on the food page.")) +
      srcLine([SRC.food()]);
    return { html: html };
  }

  /* ---------------- finding a named thing inside a sentence ---------------- */
  function findInText(text, rows) {
    var n = norm(text), best = null, bestLen = 0;
    rows.forEach(function (r) {
      [r.ar, r.en].forEach(function (name) {
        var nn = norm(name);
        if (nn.length < 3) return;
        if (n.indexOf(nn) > -1 && nn.length > bestLen) { best = r; bestLen = nn.length; }
      });
    });
    return best;
  }
  function recipeInText(text, list) {
    var n = norm(text), best = null, bestLen = 0;
    list.forEach(function (r) {
      var nn = norm(r.name);
      if (nn.length < 3) return;
      if (n.indexOf(nn) > -1 && nn.length > bestLen) { best = r; bestLen = nn.length; }
    });
    return best;
  }

  /* ---------------- the engine ---------------- */
  var K = {
    protein: ["بروتين", "protein", "ماكرو", "macros", "ماكروز", "كالوري", "kcal", "سعرات", "سعره", "calories"],
    swap: ["بدل", "بدّل", "بديل", "بشنو", "swap", "alternative", "alternatives", "instead", "replace"],
    sets: ["سيري", "سيريات", "مجموعات", "تكرار", "تكرارات", "sets", "reps", "repetitions"],
    food: ["ناكل", "اكل", "الماكله", "ماكله", "وجبه", "وصفه", "وصفات", "eat", "meal", "food", "recipe", "recipes", "snack", "ناكلو"],
    pre: ["قبل", "before", "pre"],
    post: ["بعد", "after", "post"],
    snack: ["سناك", "snack"],
    logs: ["درت", "دريت", "سجل", "سجلات", "السيمان", "الاسبوع", "اسبوع", "week", "logged", "did", "history", "progress", "تقدم", "تمرنت"],
    today: ["اليوم", "today", "ندير", "نتدرب", "حصه", "session", "plan", "برنامج", "الجدول", "schedule", "due", "الجاية", "train"],
    help: ["شنو كتقدر", "شنو تعرف", "كيفاش نستعملك", "help", "what can you", "who are you", "شنو نتا"]
  };
  function kindOf(t) {
    if (anySub(t, K.protein)) return "protein";
    if (/^(كيفاش|كيف|تقنيه|شرح|طريقه|how|technique|form)\s/.test(norm(t)) && !anyWord(t, K.logs)) return "tech";
    if (anyWord(t, K.swap)) return "swap";
    if (anyWord(t, K.sets)) return "sets";
    if (anyWord(t, K.logs)) return "logs";
    if (anyWord(t, K.food)) return "food";
    if (anyWord(t, K.today)) return "today";
    return "";
  }
  /* ---- the model layer: the worker holds the key, this page only holds its URL ---- */
  var LLM_URL = "https://gymbo-coach.akram-gymbo.workers.dev";
  var LLM_BUSY = /مشغول|busy/i;      /* the daily cap: the matcher answers instead, never this line */
  function contextLine(st) {
    var out = [];
    try {
      var nx = nextUp(st);
      if (nx && nx.s) out.push("next session: " + nx.s.time + " " + dayName(nx.s.day) + " " + sessNames(nx.s));
      var plan = (st.sessions || []).filter(function (x) { return !x.example; }).length;
      if (plan) out.push("sessions in his plan: " + plan);
      var ids = Object.keys(st.logs || {});
      if (ids.length) out.push("exercises with logged sets: " + ids.length);
    } catch (e) {}
    out.push("interface language: " + (EN ? "en" : "ar"));
    out.push("answer in " + (MSG_EN ? "English" : "Moroccan Darija") + ", 2 short sentences, no greeting");
    if (MSG_EN) out.push("the recipe names and ingredients are in Moroccan Arabic: give them in English");
    return out.join("; ");
  }
  function recipePayload(list, have) {
    var scored = (list || []).map(function (r, i) {
      var items = recipeItems(r);
      var hit = items.filter(function (x) { return x.id && have.indexOf(x.id) > -1; }).length;
      return { i: i, hit: hit, r: r };
    });
    scored.sort(function (a, b) { return b.hit - a.hit || a.i - b.i; });
    return scored.slice(0, 20).map(function (x) {
      return { name: x.r.name, when: x.r.when || "", ingredients: (x.r.ingredients || []).slice(0, 8) };
    });
  }
  /* words that name a muscle, so a "give me biceps exercises" question arrives with real data */
  var MUS_WORDS = {
    chest: ["صدر", "الصدر", "صدره", "chest", "pecs", "pectoraux"],
    back: ["ظهر", "الظهر", "back", "dos", "لاتس", "lats"],
    shoulders: ["كتف", "كتاف", "الكتاف", "اكتاف", "shoulder", "shoulders", "دالية", "delt"],
    biceps: ["باي", "الباي", "بايسبس", "بيسبس", "biceps", "bicep"],
    triceps: ["تراي", "التراي", "ترايسبس", "triceps", "tricep"],
    legs: ["رجل", "رجلين", "الرجل", "ساق", "ساقين", "legs", "leg", "فخذ", "quad", "quadriceps"],
    glutes: ["ماخرة", "الماخرة", "مأخرة", "جلوت", "glutes", "fessier"],
    abs: ["بطن", "البطن", "كرش", "abs", "abdo", "مكعب"],
    cardio: ["كارديو", "cardio", "جري", "running"]
  };
  function musclesIn(t) {
    var ws = words(t).map(function (x) { return x.replace(/^(و|ف|ب|ل)/, ""); });
    var out = [];
    Object.keys(MUS_WORDS).forEach(function (id) {
      var hit = MUS_WORDS[id].some(function (k) {
        var n = norm(k).replace(/^(و|ف|ب|ل)/, "");
        return ws.indexOf(n) > -1;
      });
      if (hit) out.push(id);
    });
    return out;
  }
  function muscleListContext(t, lib) {
    if (!lib || !lib.rows) return "";
    var ids = musclesIn(t);
    if (!ids.length) return "";
    return ids.slice(0, 2).map(function (id) {
      var rows = lib.rows.filter(function (r) { return r.muscle === id; }).slice(0, 12);
      if (!rows.length) return "";
      return "the library's exercises for " + muscleName(id) + " (" + id + "): " +
        rows.map(function (r) { return r.ar + " [" + r.eq + "]"; }).join(", ");
    }).filter(Boolean).join(" || ");
  }

  /* the library's own technique text for the movement he named, so the model does not improvise */
  function techContext(t, lib) {
    if (!lib || !lib.rows) return Promise.resolve("");
    var mus = muscleListContext(t, lib);
    var rows = [];
    var best = bestSubject(t, lib);
    if (best && best.row) rows.push(best.row);
    findMany(t, lib, 25, 2).forEach(function (r) { if (!rows.some(function (x) { return x.id === r.id; })) rows.push(r); });
    rows = rows.slice(0, 2);
    if (!rows.length) return Promise.resolve(mus);
    return Promise.all(rows.map(function (row) {
      return technique(row.muscle).then(function (tech) {
        var d = tech[row.id] || null;
        if (!d || !d[0] || !d[0].length) return "";
        var out = "exercise: " + row.ar + " (" + row.en + "), muscle: " + row.muscle + ", equipment: " + row.eq + "; steps: " +
          d[0].map(function (x, i) { return (i + 1) + ") " + x; }).join(" ");
        if (d[1]) out += "; cue: " + d[1];
        return out;
      });
    })).then(function (parts) {
      var out = parts.filter(Boolean).join(" || ");
      if (mus) out = out ? out + " || " + mus : mus;
      return out;
    }).catch(function () { return mus; });
  }
  function llm(t, kind, have, list, tech) {
    if (!LLM_URL) return Promise.resolve(null);
    var body = { messages: [{ role: "user", content: t }], lang: MSG_EN ? "en" : "ar" };
    var foodish = kind === "food" || kind === "protein" || (have && have.length > 0);
    /* the library speaks Darija: in an English answer its names come back mixed, so English gets no recipe list */
    if (foodish && list && list.length && !MSG_EN) body.recipes = recipePayload(list, have || []);
    var ctx = "";
    try { ctx = contextLine(readState()); } catch (e) {}
    /* a muscle question wants a short list of exercises, not two sentences */
    if (tech && tech.indexOf("the library's exercises for") > -1) {
      ctx = ctx.replace("2 short sentences, no greeting", "3 to 5 exercises from that list, one short line each, no greeting");
    }
    if (tech) ctx += "; " + tech;
    body.context = ctx;
    var ctl = null, timer = 0;
    var opts = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
    try { ctl = new AbortController(); } catch (e) {}
    if (ctl) { opts.signal = ctl.signal; timer = setTimeout(function () { ctl.abort(); }, 12000); }
    return fetch(LLM_URL, opts)
      .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (j) {
        if (!j) return null;
        var reply = String(j.reply || j.answer || "").trim();
        if (!reply || LLM_BUSY.test(reply)) return null;
        if (j.lang === "ar" || j.lang === "en") MSG_EN = j.lang === "en";
        return { html: esc(reply).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n+/g, "<br>") + srcLine([L("المدرب", "coach")]) };
      })
      .catch(function () { clearTimeout(timer); return null; });
  }

  var GREET = /^(السلام|سلام|سلامو|اهلا|مرحبا|مرحبى|صباح الخير|مساء الخير|مسا الخير|هاي|هلا|salam|salamo|salamou|salut|hello|hi|hey|good morning|good evening|yo)(?:\s|[!.,?؟]|$)/i;
  function isGreeting(t) {
    var n = norm(t);
    if (!GREET.test(n)) return false;
    /* "سلام، شنو ندير اليوم" is a question with a greeting in front, not a greeting */
    return words(t).length <= 4;
  }
  function greetingAnswer() {
    var h = new Date().getHours();
    var ar = h < 12 ? "صباح الخير" : h < 18 ? "نهارك مزيان" : "مساء الخير";
    var en = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    return {
      html: "<b>" + esc(L(ar + "!", en + "!")) + "</b> " +
        esc(L("أنا المدرب ديال gymbo.", "I'm the gymbo coach.")) + "<br>" +
        esc(L("كنعاونك فالحصص، الماكينات والتقنيات، والماكلة اللي فالمكتبة.",
          "I help with sessions, machines and techniques, and the food in the library.")) +
        srcLine([L("المدرب", "coach")])
    };
  }

  function capabilities() {
    return {
      html: "<b>" + esc(L("أنا المدرب ديال gymbo.", "I'm the gymbo coach.")) + "</b><br>" +
        esc(L("كنجاوب على هاد الحوايج، ومن داخل التطبيق بوحدها:", "I answer these, and only from inside the app:")) +
        "<ul>" +
        "<li>" + esc(L("شنو ندير اليوم، وشنو الحصة الجاية", "What to train today, and what's next")) + "</li>" +
        "<li>" + esc(L("شنو درت هاد السيمانة (من السجل ديالك)", "What you did this week (from your log)")) + "</li>" +
        "<li>" + esc(L("تقنية ماكينة ولا تمرين من المكتبة", "The technique for a machine or exercise in the library")) + "</li>" +
        "<li>" + esc(L("بديل لتمرين بنفس العضلة", "A swap for an exercise on the same muscle")) + "</li>" +
        "<li>" + esc(L("شنو ناكل قبل ولا بعد، والماكروز ديال أي وصفة", "What to eat before or after, and the macros of any recipe")) + "</li>" +
        "</ul>" +
        esc(L("ما كنديش نصيحة طبية، وما كنجاوبش على حوايج خارج التدريب والماكلة.", "No medical advice, and nothing outside training and food.")) +
        srcLine([SRC.lib(), SRC.food()])
    };
  }
  function unknown() {
    return {
      html: "<b>" + esc(L("أنا مدرب gymbo: الحصص، الماكينات، والماكلة اللي فالمكتبة.",
        "I'm the gymbo coach: sessions, machines and the food in the library.")) + "</b> " +
        esc(L("سولني على واحدة منهم، ولا اختار من التحت.", "Ask me about one of them, or pick one below.")) +
        srcLine([L("حدود المدرب", "coach limits")])
    };
  }

  function ask(text) {
    var t = String(text || "").trim();
    if (!t) return Promise.resolve(null);
    MSG_EN = messageLang(t);          /* the answer speaks the language of the question */
    renderChips(MSG_EN);
    if (medical(t)) return Promise.resolve(medicalAnswer());
    if (isGreeting(t)) return Promise.resolve(greetingAnswer());
    if (anySub(t, K.help)) return Promise.resolve(capabilities());

    var kind = kindOf(t);
    var st = readState();
    var have = foodsIn(t);
    var foodish = kind === "food" || kind === "protein" || have.length > 0;
    var pre = foodish ? recipes().catch(function () { return null; }) : Promise.resolve(null);
    var local = function (list) {
      var withList = function (fn) {
        return list && list.length ? Promise.resolve().then(function () { return fn(list); }) : recipes().then(fn);
      };

      /* he told me what is in his kitchen: answer with dishes, and say what is missing */
      if (have.length >= 1 && kind !== "protein" && kind !== "sets" && kind !== "tech") {
        return withList(function (l) { return answerPantry(l, have); })
          .catch(function () { return unknown(); });
      }

      if (kind === "protein") {
        return withList(function (l) {
          var one = recipeInText(t, l);
          return one ? { html: recipeBlock(one, l) } : answerProtein(l, null);
        });
      }
      if (kind === "food") {
        return withList(function (l) {
          var one = recipeInText(t, l);
          if (one) return { html: recipeBlock(one, l) };
          var type = anyWord(t, K.snack) ? "snack" : anyWord(t, K.post) && !anyWord(t, K.pre) ? "post" : anyWord(t, K.pre) && !anyWord(t, K.post) ? "pre" : "";
          if (type) return answerFood(l, type, "");
          var a = answerFood(l, "pre", ""), b = answerFood(l, "post", "");
          var clean = function (h) { return h.replace(/<div class="csrc">[\s\S]*?<\/div>/, ""); };
          return { html: clean(a.html) + "<br>" + clean(b.html) + srcLine([SRC.food()]) };
        });
      }
      return library().then(function (lib) {
        var best = bestSubject(t, lib);
        if (kind === "swap") return answerSwap(lib, best.q);
        if (kind === "sets") return answerExercise(st, lib, best.row ? best.row.ar : best.q, true);
        if (kind === "tech") {
          var tp = topicFor(t);
          if (tp && !best.row) return answerTopic(tp);
          return answerExercise(st, lib, best.row ? best.row.ar : best.q, false);
        }
        if (kind === "logs") return answerWeek(st, lib);
        if (kind === "today") return answerToday(st, lib);
        if (best.row) return answerExercise(st, lib, best.row.ar, false);
        var tp2 = topicFor(t);
        if (tp2) return answerTopic(tp2);
        return unknown();
      }).catch(function () {
        return { html: esc(L("ما قدرتش نقرا المكتبة دابا. عاود المحاولة، ولا حل صفحة العضلات.",
          "I couldn't read the library just now. Try again, or open the muscles page.")) };
      });
    };

    /* his own numbers (what is today, what he did this week) stay local: the model does not get to guess them.
       "شنو ندير فالصدر" names a muscle, so it is a request for exercises, not for today's plan. */
    if (kind === "logs" || (kind === "today" && !musclesIn(t).length)) return local(null);
    /* the recipe library is Darija: an English food question is answered by the local renderer, which has English names */
    if (MSG_EN && foodish) return local(null);
    return pre.then(function (list) {
      var needsTech = kind !== "food" && kind !== "protein";
      var techP = needsTech
        ? library().then(function (lib) { return techContext(t, lib); }).catch(function () { return ""; })
        : Promise.resolve("");
      return techP.then(function (tech) {
        return llm(t, kind, have, list, tech).then(function (r) { return r || local(list); });
      });
    });
  }

  /* ---------------- UI ---------------- */
  var CSS = "" +
    ".coach-fab{position:fixed;z-index:55;inset-inline-end:14px;bottom:calc(var(--nav-h) + 32px + env(safe-area-inset-bottom,0px));width:50px;height:50px;border-radius:50%;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,rgba(125,57,235,.97),rgba(76,31,174,.97));border:1px solid rgba(198,255,51,.55);box-shadow:0 0 0 5px rgba(0,0,0,.55),0 14px 34px -12px rgba(125,57,235,.95);transition:transform .18s ease,box-shadow .25s ease}" +
    ".coach-fab:hover{box-shadow:0 18px 40px -12px rgba(125,57,235,1),0 0 0 5px rgba(198,255,51,.1)}" +
    ".coach-fab:active{transform:scale(.95)}" +
    ".coach-fab svg{width:23px;height:23px}" +
    ".coach-fab[hidden]{display:none}" +
    ".coach-btn{color:var(--lime);background:rgba(198,255,51,.09);border:1px solid rgba(198,255,51,.3)}" +
    ".coach-btn:hover{background:rgba(198,255,51,.16);color:var(--lime)}" +
    ".coach-btn .coach-mark{width:20px;height:20px;display:block}" +
    ".coach-hint{position:fixed;z-index:56;top:74px;inset-inline-start:50%;transform:translateX(50%);background:rgba(198,255,51,.96);color:#0d1200;font-family:inherit;font-size:12.5px;font-weight:800;padding:9px 14px;border-radius:999px;border:0;box-shadow:0 10px 26px -10px rgba(198,255,51,.8);animation:coachHintIn .3s ease}" +
    "@keyframes coachHintIn{from{opacity:0;transform:translate(50%,-6px)}to{opacity:1;transform:translate(50%,0)}}" +
    ".coach-ico .coach-mark{width:18px;height:18px;display:block}" +
    "#coach{position:fixed;inset:0;z-index:100;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.5);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}" +
    "#coach[hidden]{display:none}" +
    ".coach-panel{width:min(520px,100%);height:min(80vh,640px);display:flex;flex-direction:column;background:rgba(11,9,16,.94);border:1px solid var(--stroke-2);border-bottom:0;border-radius:24px 24px 0 0;box-shadow:0 -24px 60px -24px #000;animation:coachUp .26s cubic-bezier(.2,.8,.2,1)}" +
    "@keyframes coachUp{from{transform:translateY(20px);opacity:.5}to{transform:none;opacity:1}}" +
    ".coach-head{display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid var(--stroke)}" +
    ".coach-head .coach-ico{width:34px;height:34px;border-radius:12px;display:grid;place-items:center;background:rgba(125,57,235,.18);border:1px solid rgba(198,255,51,.28);color:var(--lime)}" +
    ".coach-head .coach-ico svg{width:18px;height:18px}" +
    ".coach-head h2{margin:0;font-size:14.5px;line-height:1.2}" +
    ".coach-head p{margin:1px 0 0;font-size:12px;color:var(--muted-2)}" +
    ".coach-head .coach-x{margin-inline-start:auto}" +
    ".cwait{opacity:.55}.cdots{letter-spacing:2px}" +".coach-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 6px;display:flex;flex-direction:column;gap:9px;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}" +".coach-log::-webkit-scrollbar{width:6px}" +".coach-log::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:99px}" +
    ".cmsg{max-width:90%;padding:10px 13px;border-radius:16px;font-size:13px;line-height:1.8;word-break:break-word}" +
    ".cmsg.bot{align-self:flex-start;background:rgba(255,255,255,.055);border:1px solid var(--stroke);border-start-start-radius:6px}" +
    ".cmsg.me{align-self:flex-end;background:linear-gradient(135deg,rgba(125,57,235,.92),rgba(76,31,174,.92));border-start-end-radius:6px}" +
    ".cmsg ol,.cmsg ul{margin:6px 0;padding-inline-start:17px}" +
    ".cmsg li{margin:3px 0}" +
    ".cretry{margin-top:9px;display:flex;gap:7px}" +
    ".cmsg.cerr{border-color:rgba(255,120,120,.35)}" +
    ".cnet{margin:8px 14px 0;font-size:12px;line-height:1.7;color:var(--muted-2)}" +
    ".csrc{margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,.08);font-size:12px;color:var(--muted-2);letter-spacing:.2px}" +
    ".cchips{display:flex;gap:7px;overflow-x:auto;padding:2px 14px 10px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 12px,#000 calc(100% - 12px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 12px,#000 calc(100% - 12px),transparent 100%)}" +
    ".cchips::-webkit-scrollbar{display:none}" +
    ".cchip{white-space:nowrap;padding:7px 11px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid var(--stroke);font-size:12px;color:var(--text)}" +
    ".cchip:hover{background:rgba(125,57,235,.16);border-color:rgba(125,57,235,.4)}" +
    ".coach-form{display:flex;gap:8px;align-items:center;padding:9px 13px calc(13px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--stroke)}" +
    ".coach-form input{flex:1;min-width:0;background:rgba(255,255,255,.05);border:1px solid var(--stroke);border-radius:14px;padding:12px 14px;font-size:14px;color:#fff}" +
    ".coach-form input::placeholder{color:var(--muted-2)}" +
    ".coach-form button{width:44px;height:44px;flex:0 0 auto;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,var(--violet),var(--violet-deep));color:#fff}" +
    ".coach-form button svg{width:19px;height:19px}" +
    "@media (prefers-reduced-motion:reduce){.coach-panel{animation:none}}";

  /* his mark: cut from the file he sent, on transparency, drawn in the button's lime */
  var MARK = '<img class="coach-mark" src="assets/img/coach-mark.png" alt="" width="20" height="20" decoding="async">';
  var SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13M11 5l7 7-7 7"/></svg>';

  var el = {};
  function injectCSS() {
    if (document.getElementById("coach-css")) return;
    var st = document.createElement("style");
    st.id = "coach-css";
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function buildFab() {
    if (el.fab) return el.fab;
    var b = document.createElement("button");
    b.type = "button";
    b.id = "coach-fab";
    b.setAttribute("aria-label", L("المدرب", "Coach"));
    b.setAttribute("title", L("المدرب", "Coach"));
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l1.9 5.1 5.1 1.9-5.1 1.9L12 16.6l-1.9-5.1L5 9.6l5.1-1.9z"/><path d="M18.4 14.9l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/></svg>';
    b.addEventListener("click", open);
    /* the coach is a floating button on its own, never a chip wedged into the
       header between the language button and the wordmark */
    b.className = "coach-fab";
    document.body.appendChild(b);
    el.fab = b;
    /* a one-time label so the lime button does not read as decoration */
    try {
      if (!localStorage.getItem("gymbo.coachHint")) {
        var hint = document.createElement("button");
        hint.type = "button";
        hint.className = "coach-hint";
        hint.id = "coach-hint";
        hint.textContent = L("سول المدرب", "Ask the coach");
        hint.addEventListener("click", function () { open(); killHint(); });
        document.body.appendChild(hint);
        el.hint = hint;
        setTimeout(killHint, 9000);
      }
    } catch (e) {}
    return b;
  }
  function killHint() {
    try { localStorage.setItem("gymbo.coachHint", "1"); } catch (e) {}
    if (el.hint && el.hint.parentNode) el.hint.parentNode.removeChild(el.hint);
    el.hint = null;
  }
  function inject(el, html) {
    if (UI_EN !== MSG_EN && ARABIC.test(html)) {
      var doc = new DOMParser().parseFromString("<div>" + html + "</div>", "text/html");
      var src = doc.body.firstChild;
      while (src && src.firstChild) el.appendChild(document.adoptNode(src.firstChild));
      return;
    }
    el.innerHTML = html;
  }
  function bubble(who, html) {
    var d = document.createElement("div");
    d.className = "cmsg " + who;
    inject(d, html);
    return d;
  }
  function scrollDown() {
    if (el.log) el.log.scrollTop = el.log.scrollHeight;
  }
  function say(text) {
    el.log.appendChild(bubble("me", esc(text)));
    scrollDown();
  }
  function reply(obj) {
    if (!obj) return;
    el.log.appendChild(bubble("bot", obj.html));
    scrollDown();
  }
  var CHIPS = [
    { ar: "شنو ندير اليوم", en: "What should I train today" },
    { ar: "شنو درت هاد السيمانة", en: "What did I do this week" },
    { ar: "شنو ناكل قبل الحصة", en: "What do I eat before" },
    { ar: "بديل للبنش بريس", en: "Swap for bench press" }
  ];
  function renderChips(en) {
    if (!el.chips) return;
    el.chips.innerHTML = "";
    CHIPS.forEach(function (c) {
      var label = en ? c.en : c.ar;
      var b = document.createElement("button");
      b.className = "cchip";
      b.type = "button";
      b.setAttribute("data-chip", label);
      b.textContent = label;
      el.chips.appendChild(b);
    });
  }
  function buildPanel() {
    if (el.panel) return;
    var wrap = document.createElement("div");
    wrap.id = "coach";
    wrap.hidden = true;
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", L("المدرب", "Coach"));
    wrap.innerHTML =
      '<div class="coach-panel">' +
      '<div class="coach-head">' +
      '<span class="coach-ico">' + MARK + "</span>" +
      "<div><h2>" + esc(L("المدرب", "Coach")) + "</h2><p>" + esc(L("بلا إنترنت على الأسئلة اللي عندنا جوابها", "Offline for the questions it already has answers to")) + "</p></div>" +
      '<button class="icon-btn coach-x" type="button" aria-label="' + esc(L("سد", "Close")) + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      "</div>" +
      '<p class="cnet">' + esc(L("ملي تكون متصل، السؤال كيتصيفط للسيرفر ديال التطبيق باش يجاوبك. بلا إنترنت، كنجاوبو من المكتبة والسجل ديالك هنا.", "When you are online the question goes to the app's server so it can answer. Offline, it answers from the library and your log on this phone.")) + '</p>' +
      '<div class="coach-log" id="coach-log" aria-live="polite"></div>' +
      '<div class="cchips" id="coach-chips"></div>' +
      '<form class="coach-form" id="coach-form"><input id="coach-in" type="text" autocomplete="off" enterkeyhint="send" placeholder="' + esc(L("سول على حصة، ماكينة، ولا ماكلة…", "Ask about a session, a machine, or food…")) + '" aria-label="' + esc(L("السؤال", "Your question")) + '">' +
      '<button type="submit" aria-label="' + esc(L("صيفط", "Send")) + '">' + SEND + "</button></form>" +
      "</div>";
    document.body.appendChild(wrap);
    el.wrap = wrap;
    el.panel = wrap.querySelector(".coach-panel");
    el.log = wrap.querySelector("#coach-log");
    el.chips = wrap.querySelector("#coach-chips");
    el.input = wrap.querySelector("#coach-in");
    el.form = wrap.querySelector("#coach-form");

    renderChips(UI_EN);
    el.chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-chip]");
      if (!b) return;
      send(b.getAttribute("data-chip"));
    });
    wrap.querySelector(".coach-x").addEventListener("click", close);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    el.form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = el.input.value.trim();
      if (!v) return;
      el.input.value = "";
      send(v);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && el.wrap && !el.wrap.hidden) close();
    });
  }
  var chain = Promise.resolve();
  function send(text) {
    say(text);
    chain = chain.then(function () {
      var wait = bubble("bot", '<span class="cdots">···</span>');
      wait.className += " cwait";
      el.log.appendChild(wait);
      scrollDown();
      var clear = function () { if (wait.parentNode) wait.parentNode.removeChild(wait); };
      /* nothing may hang forever: 20s and the bubble turns into an error with a retry */
      var guard = new Promise(function (_, rej) { setTimeout(function () { rej(new Error("coach timeout")); }, 20000); });
      return Promise.race([Promise.resolve().then(function () { return ask(text); }), guard]).then(function (r) {
        clear();
        reply(r || unknown());
      }).catch(function (err) {
        clear();
        replyError(text, err);
      });
    });
    return chain;
  }
  /* a failed answer stays inside the panel and offers a retry: the page never goes down with it */
  function replyError(q, err) {
    var d = document.createElement("div");
    d.className = "cmsg bot cerr";
    inject(d, esc(L("ما قدرتش نجاوب دابا. عاود المحاولة.", "I couldn't answer just now. Try again.")) +
      '<div class="cretry"><button type="button" class="cchip" data-retry="1">' + esc(L("عاود", "Retry")) + "</button></div>");
    el.log.appendChild(d);
    scrollDown();
    try { console.warn("coach:", err && err.message ? err.message : err); } catch (e) {}
    var b = d.querySelector("[data-retry]");
    if (b) b.addEventListener("click", function () {
      if (d.parentNode) d.parentNode.removeChild(d);
      send(q);
    });
  }
  function open() {
    injectCSS();
    buildPanel();
    killHint();
    el.wrap.hidden = false;
    document.body.style.overflow = "hidden";
    if (!el.log.childNodes.length) {
      reply({
        html: "<b>" + esc(L("أهلا. أنا المدرب.", "Hi. I'm the coach.")) + "</b><br>" +
          esc(L("كنجاوب من الحصص والسجل ديالك، ومن مكتبة التطبيق، وبس. سولني ولا اختار من التحت.",
            "I answer from your sessions and log, and from the app's library. Nothing else. Ask me, or pick one below.")) +
          srcLine([SRC.plan(), SRC.log(), SRC.lib()])
      });
    }
    setTimeout(function () { try { el.input.focus(); } catch (e) {} scrollDown(); }, 60);
  }
  function close() {
    if (!el.wrap) return;
    el.wrap.hidden = true;
    document.body.style.overflow = "";
  }

  /* the button only exists once the app shell is on screen, never on the auth screen */
  function watch() {
    var shell = document.getElementById("shell");
    if (!shell) return;
    var sync = function () {
      if (shell.hidden) return;
      injectCSS();
      buildFab();
    };
    sync();
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(shell, { attributes: true, attributeFilter: ["hidden"] });
    } else {
      setInterval(sync, 1000);
    }
  }
  /* a small hook so the engine can be checked without clicking */
  window.__coachAsk = ask;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watch);
  } else {
    watch();
  }
})();
