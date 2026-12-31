/* gymbo — i18n: one keyed translation layer.
   Arabic source strings are the keys; window.EN (js/en.js) holds the English.
   Loaded before app.js. The API is published first so a failure anywhere in the
   hooks can never take the whole layer down with it. */
(function () {
  "use strict";
  var STORE = "gymbo.lang";
  var AR = /[\u0600-\u06FF]/;
  var lang = "ar";
  try {
    if (localStorage.getItem(STORE) === "en") lang = "en";
  } catch (e) {}

  var MISS = [];

  function norm(s) {
    return String(s).replace(/\s+/g, " ").trim();
  }

  /* phrases built at runtime around numbers and names */
  var PATTERNS = [
    [/^(\d+) تمرين$/, function (m) { return m[1] + " exercises"; }],
    [/^(\d+) وصفة بالماكروز ديالها$/, function (m) { return m[1] + " recipes with macros"; }],
    [/^(\d+) حصة مسجلة$/, function (m) { return m[1] + " sessions logged"; }],
    [/^(\d+) حصة$/, function (m) { return m[1] + (m[1] === "1" ? " session" : " sessions"); }],
    [/^(\d+) ث$/, function (m) { return m[1] + "s"; }],
    [/^(\d+) كغ$/, function (m) { return m[1] + " kg"; }],
    [/^(\d+)ي$/, function (m) { return m[1] + "d"; }],
    [/^(\d+) كغ إلا زدتي پلاكة 1.25 فكل جيهة\.$/, function (m) { return m[1] + " kg if you add a 1.25 plate per side."; }],
    [/^من بعد (\d+) يوم$/, function (m) { return "in " + m[1] + (m[1] === "1" ? " day" : " days"); }],
    [/^من بعد (\d+) ساعة و (\d+) دقيقة$/, function (m) { return "in " + m[1] + "h " + m[2] + "m"; }],
    [/^من بعد (\d+) دقيقة$/, function (m) { return "in " + m[1] + " min"; }],
    [/^زيد (\d+) آخرين$/, function (m) { return "Show " + m[1] + " more"; }],
    [/^(.+) · دابا$/, function (m) { return tr(m[1]) + " · now"; }],
    [/^(.+) · من بعد (\d+) يوم$/, function (m) { return tr(m[1]) + " · in " + m[2] + "d"; }],
    [/^(.+) · من بعد (\d+) ساعة و (\d+) دقيقة$/, function (m) { return tr(m[1]) + " · in " + m[2] + "h " + m[3] + "m"; }],
    [/^(.+) · من بعد (\d+) دقيقة$/, function (m) { return tr(m[1]) + " · in " + m[2] + "m"; }],
    [/^(.+) · من بعد (\d+) ساعة$/, function (m) { return tr(m[1]) + " · in " + m[2] + "h"; }],
    [/^الوزن اللي دخلت \((\d+(?:\.\d+)?) كغ\) قل من البار \((\d+(?:\.\d+)?) كغ\)\. زيد فالوزن ولا اختار بار أخف\.$/, function (m) {
      return "The weight you entered (" + m[1] + " kg) is less than the bar (" + m[2] + " kg). Add weight or pick a lighter bar.";
    }],
    [/^(\d+(?:\.\d+)?) كغ ما كيتدارش بالضبط بهاد الپلاكات\. أقرب وزن ممكن: ?$/, function (m) {
      return m[1] + " kg can't be made exactly with these plates. Closest weight: ";
    }],
    [/^\(ناقص (\d+(?:\.\d+)?) كغ\)$/, function (m) { return "(short " + m[1] + " kg)"; }],
    [/^آخر مرة (.+):$/, function (m) { return "Last time " + m[1] + ":"; }],
    [/^آخر مرة (.+): (.+)$/, function (m) { return "Last time " + tr(m[1]) + ": " + m[2]; }],
    [/^رسم تشريحي للعضلة (.+)$/, function (m) { return "Anatomy drawing of the " + tr(m[1]) + " muscle"; }],
    [/^(.*) — أمام · (.+)$/, function (m) { return tr(m[1]) + " — front · " + m[2]; }],
    [/^(.*) — خلف · (.+)$/, function (m) { return tr(m[1]) + " — back · " + m[2]; }],
    /* الأعداد: يوم/يومين/أيام، ساعة/ساعتين/سوايع… */
    [/^(\d+) أيام$/, function (m) { return m[1] + "d"; }],
    [/^يومين$/, function () { return "2d"; }],
    [/^يوم$/, function () { return "1d"; }],
    [/^(\d+) يوم$/, function (m) { return m[1] + "d"; }],
    [/^(\d+)س$/, function (m) { return m[1] + "h"; }],
    [/^(\d+)د$/, function (m) { return m[1] + "m"; }],
    [/^من بعد يوم واحد$/, function () { return "in 1 day"; }],
    [/^من بعد يومين$/, function () { return "in 2 days"; }],
    [/^من بعد (\d+) أيام$/, function (m) { return "in " + m[1] + "d"; }],
    [/^من بعد (\d+) يوم$/, function (m) { return "in " + m[1] + "d"; }],
    [/^من بعد ساعة$/, function () { return "in 1h"; }],
    [/^من بعد ساعتين$/, function () { return "in 2h"; }],
    [/^من بعد (\d+) سوايع$/, function (m) { return "in " + m[1] + "h"; }],
    [/^من بعد (\d+) ساعة$/, function (m) { return "in " + m[1] + "h"; }],
    [/^من بعد دقيقة$/, function () { return "in 1m"; }],
    [/^من بعد دقيقتين$/, function () { return "in 2m"; }],
    [/^من بعد (\d+) دقايق$/, function (m) { return "in " + m[1] + "m"; }],
    [/^من بعد (\d+) دقيقة$/, function (m) { return "in " + m[1] + "m"; }],
    [/^ساعة$/, function () { return "1h"; }],
    [/^ساعتين$/, function () { return "2h"; }],
    [/^(\d+) سوايع$/, function (m) { return m[1] + "h"; }],
    [/^(\d+) ساعة$/, function (m) { return m[1] + "h"; }],
    [/^دقيقة$/, function () { return "1m"; }],
    [/^دقيقتين$/, function () { return "2m"; }],
    [/^(\d+) دقايق$/, function (m) { return m[1] + "m"; }],
    [/^(\d+) دقيقة$/, function (m) { return m[1] + "m"; }],
    [/^من بعد (.+) و (.+)$/, function (m) { return "in " + tr(m[1]) + " " + tr(m[2]); }],
    [/^(\d+) تمارين$/, function (m) { return m[1] + " exercises"; }],
    [/^تمرينين$/, function () { return "2 exercises"; }],
    [/^تمرين واحد$/, function () { return "1 exercise"; }],
    [/^(\d+) وصفات بالماكروز ديالها$/, function (m) { return m[1] + " recipes with macros"; }],
    [/^وصفتين بالماكروز ديالها$/, function () { return "2 recipes with macros"; }],
    [/^وصفة وحدة بالماكروز ديالها$/, function () { return "1 recipe with macros"; }],
    [/^(\d+) حصص مسجلة$/, function (m) { return m[1] + " sessions logged"; }],
    [/^حصتين مسجلتين$/, function () { return "2 sessions logged"; }],
    [/^حصة وحدة مسجلة$/, function () { return "1 session logged"; }],
    [/^(\d+) حصص$/, function (m) { return m[1] + " sessions"; }],
    [/^حصتين$/, function () { return "2 sessions"; }],
    [/^حصة وحدة$/, function () { return "1 session"; }],
    [/^(\d+) عضلات$/, function (m) { return m[1] + " muscles"; }],
    [/^عضلتين$/, function () { return "2 muscles"; }],
    [/^(\d+) سيريات$/, function (m) { return m[1] + " sets"; }],
    [/^(\d+) سيري$/, function (m) { return m[1] + " sets"; }],
    [/^2 سيري$/, function () { return "2 sets"; }],
    [/^سيري واحد$/, function () { return "1 set"; }],
    [/^(\d+) تمرين متوفر$/, function (m) { return m[1] + " exercises available"; }],
    [/^تمرين واحد متوفر$/, function () { return "1 exercise available"; }],
    [/^(\d+) حصص فالأسبوع$/, function (m) { return m[1] + " sessions a week"; }],
    [/^(\d+(?:\.\d+)?) كغ × (\d+)$/, function (m) { return m[1] + " kg × " + m[2]; }],
    [/^(\d+(?:\.\d+)?) كغ$/, function (m) { return m[1] + " kg"; }],
    [/^سجّل المجموعة (\d+) كاملة$/, function (m) { return "Mark set " + m[1] + " done"; }],
    [/^حيد المجموعة (\d+)$/, function (m) { return "Remove set " + m[1]; }],
    [/^الوزن ديال المجموعة (\d+)$/, function (m) { return "Weight for set " + m[1]; }],
    [/^التكرارات ديال المجموعة (\d+)$/, function (m) { return "Reps for set " + m[1]; }],
    [/^(\d+) أسبوع متتالي$/, function (m) { return m[1] + "-week streak"; }],
    [/^(\d+) أسابيع متتالية$/, function (m) { return m[1] + "-week streak"; }],
    [/^(\d+) تمارين مسجلة$/, function (m) { return m[1] + " exercises logged"; }],
    [/^(\d+) تمرين مسجل$/, function (m) { return m[1] + " exercises logged"; }],
    [/^· (.+)$/, function (m) { return "· " + tr(m[1]); }],
    [/^1RM ~(\d+(?:\.\d+)?) كغ$/, function (m) { return "1RM ~" + m[1] + " kg"; }],
    [/^1RM ~(\d+(?:\.\d+)?) كغ \(كان ~(\d+(?:\.\d+)?) كغ\)$/, function (m) { return "1RM ~" + m[1] + " kg (was ~" + m[2] + " kg)"; }],
    [/^(.+) · (.+)$/, function (m) { var a = tr(m[1]), b = tr(m[2]); return a === b ? a : a + " · " + b; }]
  ];

  function tr(s) {
    if (lang !== "en" || typeof s !== "string") return s;
    var t = norm(s);
    if (!t) return s;
    var D = window.EN;
    if (D && Object.prototype.hasOwnProperty.call(D, t)) return D[t];
    if (!AR.test(t)) return s;
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = t.match(PATTERNS[i][0]);
      if (m) return PATTERNS[i][1](m);
    }
    if (MISS.indexOf(t) === -1 && MISS.length < 400) MISS.push(t);
    return s;
  }

  var ATTRS = { placeholder: 1, "aria-label": 1, title: 1, alt: 1, content: 1 };

  var TAG = /(<[^>]*>)/;
  function trHtml(html) {
    if (lang !== "en" || typeof html !== "string" || !AR.test(html)) return html;
    var parts = html.split(TAG);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      if (p.charAt(0) === "<") {
        parts[i] = p.replace(/\s(placeholder|aria-label|title|alt|content)="([^"]*)"/g, function (all, a, v) {
          var out = tr(v.replace(/&quot;/g, '"'));
          return " " + a + '="' + out.replace(/"/g, "&quot;") + '"';
        });
      } else if (AR.test(p)) {
        var lead = p.match(/^\s*/)[0];
        var trail = p.match(/\s*$/)[0];
        parts[i] = lead + tr(p) + trail;
      }
    }
    return parts.join("");
  }

  /* walk the real DOM: every text node and every word-bearing attribute */
  function translateStatic(root) {
    if (lang !== "en" || !root) return 0;
    var hit = 0;
    var all = root.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var kids = el.childNodes;
      for (var j = 0; j < kids.length; j++) {
        var n = kids[j];
        if (n.nodeType === 3 && AR.test(n.nodeValue)) {
          var t = tr(n.nodeValue);
          if (t !== n.nodeValue) { n.nodeValue = t; hit++; }
        }
      }
      if (el.getAttribute) {
        for (var a in ATTRS) {
          var v = el.getAttribute(a);
          if (v && AR.test(v)) {
            var t2 = tr(v);
            if (t2 !== v) { el.setAttribute(a, t2); hit++; }
          }
        }
      }
    }
    return hit;
  }

  function applyRoot() {
    var el = document.documentElement;
    el.lang = lang;
    el.dir = lang === "en" ? "ltr" : "rtl";
    el.setAttribute("data-lang", lang);
  }

  /* ---- the API first, so nothing below can take it down ---- */
  window.I18N = {
    lang: lang,
    t: tr,
    html: trHtml,
    translateStatic: translateStatic,
    initial: function (name) {
      var out = lang === "en" ? tr(String(name)) : String(name);
      var m = out.match(/[A-Za-z\u0600-\u06FF]/);
      return (m ? m[0] : "").toUpperCase();
    },
    set: function (next) {
      try { localStorage.setItem(STORE, next === "en" ? "en" : "ar"); } catch (e) {}
      location.reload();
    },
    miss: function () { return MISS.slice(); }
  };
  window.t = tr;
  window.__I18N_ERR = "";

  try { applyRoot(); } catch (e) { window.__I18N_ERR += "root:" + e + " "; }

  /* ---- hooks: every way text reaches the page ---- */
  if (lang === "en") {
    try {
      var d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
      if (d && d.set) {
        Object.defineProperty(Element.prototype, "innerHTML", {
          configurable: true,
          get: d.get,
          set: function (v) { d.set.call(this, trHtml(v)); }
        });
      }
    } catch (e) { window.__I18N_ERR += "innerHTML:" + e + " "; }
    try {
      var iha = Element.prototype.insertAdjacentHTML;
      if (iha) {
        Element.prototype.insertAdjacentHTML = function (pos, v) {
          return iha.call(this, pos, trHtml(v));
        };
      }
    } catch (e) { window.__I18N_ERR += "iah:" + e + " "; }
    try {
      var tc = Object.getOwnPropertyDescriptor(Node.prototype, "textContent");
      if (tc && tc.set) {
        Object.defineProperty(Node.prototype, "textContent", {
          configurable: true,
          get: tc.get,
          set: function (v) { tc.set.call(this, typeof v === "string" ? tr(v) : v); }
        });
      }
    } catch (e) { window.__I18N_ERR += "textContent:" + e + " "; }
    try {
      var nv = Object.getOwnPropertyDescriptor(Node.prototype, "nodeValue");
      if (nv && nv.set) {
        Object.defineProperty(Node.prototype, "nodeValue", {
          configurable: true,
          get: nv.get,
          set: function (v) { nv.set.call(this, typeof v === "string" ? tr(v) : v); }
        });
      }
    } catch (e) { window.__I18N_ERR += "nodeValue:" + e + " "; }
    try {
      var sa = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (n, v) {
        return sa.call(this, n, ATTRS[String(n).toLowerCase()] ? tr(v) : v);
      };
    } catch (e) { window.__I18N_ERR += "setAttribute:" + e + " "; }
    try {
      var td = Object.getOwnPropertyDescriptor(Document.prototype, "title");
      if (td && td.set) {
        Object.defineProperty(Document.prototype, "title", {
          configurable: true,
          get: td.get,
          set: function (v) { td.set.call(this, tr(v)); }
        });
      }
    } catch (e) { window.__I18N_ERR += "title:" + e + " "; }
  }

  /* ---- the static markup, now and once the page has settled ---- */
  function pass(where) {
    try {
      translateStatic(document.body);
    } catch (e) {
      window.__I18N_ERR += where + ":" + e + " ";
    }
  }

  function boot() {
    pass("boot");
    window.setTimeout(function () { pass("t400"); }, 400);
    window.setTimeout(function () { pass("t1200"); }, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  window.addEventListener("load", function () { pass("load"); });
})();
