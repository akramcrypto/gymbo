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
  function L(ar, en) { return EN ? en : ar; }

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
  var ALIAS = [[/بنش\s*بريس|بنش\s*برس|bench\s*press/, "0042"]];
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
  function inText(diff) {
    var mins = Math.round(diff / 60000);
    if (mins <= 0) return L("دابا", "now");
    if (mins < 60) return L("من بعد " + mins + " دقيقة", "in " + mins + " min");
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h < 24) return L("من بعد " + h + " ساعة" + (m ? " و " + m + " دقيقة" : ""), "in " + h + "h" + (m ? " " + m + "m" : ""));
    var dd = Math.round(h / 24);
    return L("من بعد " + dd + (dd === 1 ? " يوم" : " أيام"), "in " + dd + (dd === 1 ? " day" : " days"));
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
      html: L(
        "هادشي خارج على اللي كنعاون بيه. أنا المدرب ديال gymbo: الحصص، الماكينات، التقنيات، والماكلة اللي فالمكتبة.",
        "That's outside what I do. I'm the gymbo coach: sessions, machines, techniques and the food in the library."
      ) +
        "<br>" +
        L("الوجع، الإصابة، الأمراض، الأدوية والمكمّلات خاصهم طبيب، ماشي تطبيق — حتى ولو كان السؤال بسيط.",
          "Pain, injuries, conditions, medicines and supplements belong to a doctor, not an app, even when the question looks small.") +
        "<br><b>" +
        L("إلا كنتي كتحس بوجع ولا إصابة: حبس الحصة، وما تدرّبش على الوجع، وما تتجاهلش إشارة من جسمك. شوف طبيب.",
          "If you feel pain or you're injured: stop the session, don't train through it, don't ignore a warning sign. See a doctor.") +
        "</b>" + srcLine([L("حدود المدرب", "coach limits")])
    };
  }

  /* ---------------- answers ---------------- */
  function answerToday(st, lib) {
    var todays = todaySessions(st);
    var nx = nextUp(st);
    var html = "", src = [SRC.plan()];
    if (todays.length) {
      var s = todays[0];
      html += "<b>" + esc(L("حصة اليوم", "Today's session")) + "</b> — " + w(muscleName(s.muscle)) + " · " + esc(s.time);
      var n = (lib.counts && lib.counts[s.muscle]) || 0;
      if (n) html += "<br>" + n + esc(L(" تمرين فالمكتبة على ", " exercises for ")) + w(muscleName(s.muscle));
      var mine = Object.keys(st.logs || {}).filter(function (id) {
        var row = lib.rows.filter(function (r) { return r.id === id; })[0];
        return row && row.muscle === s.muscle;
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
        var picks = lib.rows.filter(function (r) { return r.muscle === s.muscle; }).slice(0, 3);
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
        esc(L("الحصة الجاية: ", "Next one: ")) + w(muscleName(nx.s.muscle)) + " · " + w(dayName(nx.s.day)) + " · " + esc(nx.s.time + " (" + inText(nx.diff) + ")");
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
        esc(L(Object.keys(days).length + (Object.keys(days).length === 1 ? " يوم مسجل" : " أيام مسجلين") + " · " + sets + " سيري · " + Math.round(vol) + " كغ مجموع.",
          Object.keys(days).length + " days logged · " + sets + " sets · " + Math.round(vol) + " kg total volume.")) +
        "<ul>" + top.map(function (t) {
          return "<li>" + w(nameOf(t.id)) + " — " + t.sets + esc(L(" سيري · آخر مرة " + dateShort(t.last), " sets · last " + dateShort(t.last))) + "</li>";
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
        '<span style="color:var(--muted-2);font-size:11px">' + esc(row.en) + "</span>";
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
          html += "<br>" + esc(L("اللي مسجل عندك عليها: " + dateShort(last.date) + " — " + last.sets.length + " سيري" +
            (done.length ? " (" + done.slice(0, 3).map(function (s) { return (s.w || "—") + "×" + (s.r || "—"); }).join(" · ") + ")" : "") + ".",
            "What you logged on it: " + dateShort(last.date) + " — " + last.sets.length + " sets" +
            (done.length ? " (" + done.slice(0, 3).map(function (s) { return (s.w || "—") + "×" + (s.r || "—"); }).join(" · ") + ")" : "") + "."));
        } else {
          html += "<br>" + esc(L("وما عندكش سجل عليها.", "And you have no log on it."));
        }
      } else if (last) {
        var d2 = last.sets.filter(function (s) { return s.w || s.r; });
        html += "<br><br>" + esc(L("آخر مرة " + dateShort(last.date) + ": " + last.sets.length + " سيري" +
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
        '<span style="color:var(--muted-2);font-size:11px">' + w(r.when || "") + "</span></li>";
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
  /* ---- optional language-model layer: OFF by default, no endpoint = no network ---- */
  var LLM_URL = "";   /* e.g. "https://gymbo-coach.<his-account>.workers.dev/ask" — never an API key here */
  function llm(t, kind) {
    if (!LLM_URL || !kind) return Promise.resolve(null);
    var ctl = null, timer = 0;
    try { ctl = new AbortController(); } catch (e) {}
    var opts = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: t, lang: EN ? "en" : "ar" }) };
    if (ctl) { opts.signal = ctl.signal; timer = setTimeout(function () { ctl.abort(); }, 6000); }
    return fetch(LLM_URL, opts)
      .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (j) {
        if (!j || !j.answer) return null;
        return { html: esc(String(j.answer).slice(0, 900)) + srcLine([L("طبقة اختيارية", "optional layer")]) };
      })
      .catch(function () { clearTimeout(timer); return null; });
  }

  function capabilities() {
    return {
      html: "<b>" + esc(L("أنا المدرب ديال gymbo.", "I'm the gymbo coach.")) + "</b><br>" +
        esc(L("كنجاوب على هاد الحوايج، ومن داتا التطبيق بوحدها:", "I answer these, and only from the app's own data:")) +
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
      html: esc(L("هاد السؤال خارج على اللي كنعرف. أنا مدرب فالتطبيق: الحصص، الماكينات، التقنيات، والماكلة اللي فالمكتبة — وبس.",
        "That's outside what I know. I'm the app's coach: sessions, machines, techniques and the food in the library. Nothing else.")) +
        "<br>" + esc(L("سولني مثلاً: شنو ندير اليوم؟ شنو درت هاد السيمانة؟ تقنية ماشين الفراشة؟ شنو ناكل بعد الحصة؟",
          "Try: what should I train today? What did I do this week? Technique for the butterfly machine? What do I eat after?")) +
        srcLine([L("حدود المدرب", "coach limits")])
    };
  }

  function ask(text) {
    var t = String(text || "").trim();
    if (!t) return Promise.resolve(null);
    if (medical(t)) return Promise.resolve(medicalAnswer());
    if (anySub(t, K.help)) return Promise.resolve(capabilities());

    var kind = kindOf(t);
    var st = readState();

    if (kind === "protein") {
      return recipes().then(function (list) {
        var one = recipeInText(t, list);
        return one ? { html: recipeBlock(one, list) } : answerProtein(list, null);
      });
    }
    if (kind === "food") {
      return recipes().then(function (list) {
        var one = recipeInText(t, list);
        if (one) return { html: recipeBlock(one, list) };
        var type = anyWord(t, K.snack) ? "snack" : anyWord(t, K.post) && !anyWord(t, K.pre) ? "post" : anyWord(t, K.pre) && !anyWord(t, K.post) ? "pre" : "";
        if (type) return answerFood(list, type, "");
        var a = answerFood(list, "pre", ""), b = answerFood(list, "post", "");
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
      return llm(t, kind).then(function (r) { return r || unknown(); });
    }).catch(function () {
      return { html: esc(L("ما قدرتش نقرا المكتبة دابا. عاود المحاولة، ولا حل صفحة العضلات.",
        "I couldn't read the library just now. Try again, or open the muscles page.")) };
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
    ".coach-btn svg{width:19px;height:19px}" +
    "#coach{position:fixed;inset:0;z-index:100;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.5);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}" +
    "#coach[hidden]{display:none}" +
    ".coach-panel{width:min(520px,100%);height:min(80vh,640px);display:flex;flex-direction:column;background:rgba(11,9,16,.94);border:1px solid var(--stroke-2);border-bottom:0;border-radius:24px 24px 0 0;box-shadow:0 -24px 60px -24px #000;animation:coachUp .26s cubic-bezier(.2,.8,.2,1)}" +
    "@keyframes coachUp{from{transform:translateY(20px);opacity:.5}to{transform:none;opacity:1}}" +
    ".coach-head{display:flex;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid var(--stroke)}" +
    ".coach-head .coach-ico{width:34px;height:34px;border-radius:12px;display:grid;place-items:center;background:rgba(125,57,235,.18);border:1px solid rgba(198,255,51,.28);color:var(--lime)}" +
    ".coach-head .coach-ico svg{width:18px;height:18px}" +
    ".coach-head h2{margin:0;font-size:14.5px;line-height:1.2}" +
    ".coach-head p{margin:1px 0 0;font-size:10.5px;color:var(--muted-2)}" +
    ".coach-head .coach-x{margin-inline-start:auto}" +
    ".coach-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 6px;display:flex;flex-direction:column;gap:9px;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}" +".coach-log::-webkit-scrollbar{width:6px}" +".coach-log::-webkit-scrollbar-thumb{background:rgba(255,255,255,.16);border-radius:99px}" +
    ".cmsg{max-width:90%;padding:10px 13px;border-radius:16px;font-size:13px;line-height:1.8;word-break:break-word}" +
    ".cmsg.bot{align-self:flex-start;background:rgba(255,255,255,.055);border:1px solid var(--stroke);border-start-start-radius:6px}" +
    ".cmsg.me{align-self:flex-end;background:linear-gradient(135deg,rgba(125,57,235,.92),rgba(76,31,174,.92));border-start-end-radius:6px}" +
    ".cmsg ol,.cmsg ul{margin:6px 0;padding-inline-start:17px}" +
    ".cmsg li{margin:3px 0}" +
    ".csrc{margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,.08);font-size:10px;color:var(--muted-2);letter-spacing:.2px}" +
    ".cchips{display:flex;gap:7px;overflow-x:auto;padding:2px 14px 10px;scrollbar-width:none}" +
    ".cchips::-webkit-scrollbar{display:none}" +
    ".cchip{white-space:nowrap;padding:7px 11px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid var(--stroke);font-size:11.5px;color:var(--text)}" +
    ".cchip:hover{background:rgba(125,57,235,.16);border-color:rgba(125,57,235,.4)}" +
    ".coach-form{display:flex;gap:8px;align-items:center;padding:9px 13px calc(13px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--stroke)}" +
    ".coach-form input{flex:1;min-width:0;background:rgba(255,255,255,.05);border:1px solid var(--stroke);border-radius:14px;padding:12px 14px;font-size:14px;color:#fff}" +
    ".coach-form input::placeholder{color:var(--muted-2)}" +
    ".coach-form button{width:44px;height:44px;flex:0 0 auto;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,var(--violet),var(--violet-deep));color:#fff}" +
    ".coach-form button svg{width:19px;height:19px}" +
    "@media (prefers-reduced-motion:reduce){.coach-panel{animation:none}}";

  var SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v3M12 18v3M4.2 7.5l2.1 2.1M17.7 14.4l2.1 2.1M3 12h3M18 12h3M4.2 16.5l2.1-2.1M17.7 9.6l2.1-2.1"/><circle cx="12" cy="12" r="3.2"/></svg>';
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
    b.innerHTML = SPARK;
    b.addEventListener("click", open);
    var bar = document.querySelector(".top-actions");
    if (bar) {
      b.className = "icon-btn coach-btn";
      bar.insertBefore(b, bar.firstChild);
    } else {
      b.className = "coach-fab";
      document.body.appendChild(b);
    }
    el.fab = b;
    return b;
  }
  function bubble(who, html) {
    var d = document.createElement("div");
    d.className = "cmsg " + who;
    d.innerHTML = html;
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
      '<span class="coach-ico">' + SPARK + "</span>" +
      "<div><h2>" + esc(L("المدرب", "Coach")) + "</h2><p>" + esc(L("من داتا التطبيق، بلا إنترنت", "From the app's own data, offline")) + "</p></div>" +
      '<button class="icon-btn coach-x" type="button" aria-label="' + esc(L("سد", "Close")) + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      "</div>" +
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

    el.chips.innerHTML = CHIPS.map(function (c) {
      return '<button class="cchip" type="button" data-chip="' + esc(EN ? c.en : c.ar) + '">' + esc(EN ? c.en : c.ar) + "</button>";
    }).join("");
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
  function send(text) {
    say(text);
    Promise.resolve(ask(text)).then(function (r) {
      reply(r || unknown());
    }).catch(function () {
      reply({ html: esc(L("وقع مشكل. عاود المحاولة.", "Something went wrong. Try again.")) });
    });
  }
  function open() {
    injectCSS();
    buildPanel();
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
