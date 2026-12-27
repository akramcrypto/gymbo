/* gymbo — i18n: one keyed translation layer.
   Arabic source strings are the keys; window.EN holds the English.
   Loaded before app.js. Nothing else in the app needs to know about language. */
(function () {
  "use strict";
  var STORE = "gymbo.lang";
  var AR = /[\u0600-\u06FF]/;
  var lang = "ar";
  try {
    if (localStorage.getItem(STORE) === "en") lang = "en";
  } catch (e) {}

  var EN = window.EN || {};
  var MISS = [];

  function norm(s) {
    return String(s).replace(/\s+/g, " ").trim();
  }

  /* phrases built at runtime around numbers */
  var PATTERNS = [
    [/^(\d+)ي$/, function (m) { return m[1] + "d"; }],
    [/^(.+) · من بعد (\d+) يوم$/, function (m) { return tr(m[1]) + " · in " + m[2] + "d"; }],
    [/^(.+) · من بعد (\d+) ساعة و (\d+) دقيقة$/, function (m) { return tr(m[1]) + " · in " + m[2] + "h " + m[3] + "m"; }],
    [/^(.+) · من بعد (\d+) دقيقة$/, function (m) { return tr(m[1]) + " · in " + m[2] + "m"; }],
    [/^(.+) · من بعد (\d+) ساعة$/, function (m) { return tr(m[1]) + " · in " + m[2] + "h"; }],
    [/^(\d+) تمرين$/, function (m) { return m[1] + " exercises"; }],
    [/^(\d+) وصفة بالماكروز ديالها$/, function (m) { return m[1] + " recipes with macros"; }],
    [/^(\d+) حصة مسجلة$/, function (m) { return m[1] + " sessions logged"; }],
    [/^(\d+) حصة$/, function (m) { return m[1] + (m[1] === "1" ? " session" : " sessions"); }],
    [/^(\d+) ث$/, function (m) { return m[1] + "s"; }],
    [/^(\d+) كغ$/, function (m) { return m[1] + " kg"; }],
    [/^(\d+) كغ إلا زدتي پلاكة 1.25 فكل جيهة\.$/, function (m) { return m[1] + " kg if you add a 1.25 plate per side."; }],
    [/^من بعد (\d+) يوم$/, function (m) { return "in " + m[1] + (m[1] === "1" ? " day" : " days"); }],
    [/^من بعد (\d+) ساعة و (\d+) دقيقة$/, function (m) { return "in " + m[1] + "h " + m[2] + "m"; }],
    [/^من بعد (\d+) دقيقة$/, function (m) { return "in " + m[1] + " min"; }],
    [/^زيد (\d+) آخرين$/, function (m) { return "Show " + m[1] + " more"; }],
    [/^الوزن اللي دخلت \((\d+(?:\.\d+)?) كغ\) قل من البار \((\d+(?:\.\d+)?) كغ\)\. زيد فالوزن ولا اختار بار أخف\.$/, function (m) {
      return "The weight you entered (" + m[1] + " kg) is less than the bar (" + m[2] + " kg). Add weight or pick a lighter bar.";
    }],
    [/^(\d+(?:\.\d+)?) كغ ما كيتدارش بالضبط بهاد الپلاكات\. أقرب وزن ممكن: ?$/, function (m) {
      return m[1] + " kg can't be made exactly with these plates. Closest weight: ";
    }],
    [/^\(ناقص (\d+(?:\.\d+)?) كغ\)$/, function (m) { return "(short " + m[1] + " kg)"; }],
    [/^([\d.]+)% على آخر مرة$/, function (m) { return m[1] + "% on last time"; }],
    [/^↑ \+(\d+)% على آخر مرة$/, function (m) { return "↑ +" + m[1] + "% on last time"; }],
    [/^↓ (\d+)% على آخر مرة$/, function (m) { return "↓ " + m[1] + "% on last time"; }],
    [/^آخر مرة (.+): (.+)$/, function (m) { return "Last time " + tr(m[1]) + ": " + m[2]; }]
    [/^آخر مرة (.+):$/, function (m) { return "Last time " + m[1] + ":"; }],
    [/^رسم تشريحي للعضلة (.+)$/, function (m) { return "Anatomy drawing of the " + tr(m[1]) + " muscle"; }],
    [/^(.*) — أمام · (.+)$/, function (m) { return tr(m[1]) + " — front · " + m[2]; }],
    [/^(.*) — خلف · (.+)$/, function (m) { return tr(m[1]) + " — back · " + m[2]; }],
    [/^(.+) · (.+)$/, function (m) { var a = tr(m[1]), b = tr(m[2]); return a === b ? a : a + " · " + b; }]
  ];

  function tr(s) {
    if (lang !== "en" || typeof s !== "string") return s;
    var t = norm(s);
    if (!t) return s;
    if (!AR.test(t)) return s;
    if (Object.prototype.hasOwnProperty.call(EN, t)) return EN[t];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = t.match(PATTERNS[i][0]);
      if (m) return PATTERNS[i][1](m);
    }
    if (MISS.indexOf(t) === -1 && MISS.length < 400) MISS.push(t);
    return s;
  }

  /* ---------- attributes that carry words ---------- */
  var ATTRS = { placeholder: 1, "aria-label": 1, title: 1, alt: 1, content: 1 };
  function trAttr(name, value) {
    return ATTRS[name] ? tr(value) : value;
  }

  /* ---------- html strings: translate text runs, leave tags alone ---------- */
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

  function applyRoot() {
    var el = document.documentElement;
    el.lang = lang;
    el.dir = lang === "en" ? "ltr" : "rtl";
    el.setAttribute("data-lang", lang);
  }
  applyRoot();

  /* ---------- intercept the ways text reaches the page ---------- */
  if (lang === "en") {
    var d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
    if (d && d.set) {
      Object.defineProperty(Element.prototype, "innerHTML", {
        configurable: true,
        get: d.get,
        set: function (v) { d.set.call(this, trHtml(v)); }
      });
    }
    var iha = Element.prototype.insertAdjacentHTML;
    if (iha) {
      Element.prototype.insertAdjacentHTML = function (pos, v) {
        return iha.call(this, pos, trHtml(v));
      };
    }
    var tc = Object.getOwnPropertyDescriptor(Node.prototype, "textContent");
    if (tc && tc.set) {
      Object.defineProperty(Node.prototype, "textContent", {
        configurable: true,
        get: tc.get,
        set: function (v) { tc.set.call(this, typeof v === "string" ? tr(v) : v); }
      });
    }
    var nv = Object.getOwnPropertyDescriptor(Node.prototype, "nodeValue");
    if (nv && nv.set) {
      Object.defineProperty(Node.prototype, "nodeValue", {
        configurable: true,
        get: nv.get,
        set: function (v) { nv.set.call(this, typeof v === "string" ? tr(v) : v); }
      });
    }
    var sa = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (n, v) {
      return sa.call(this, n, trAttr(String(n).toLowerCase(), v));
    };
    var td = Object.getOwnPropertyDescriptor(Document.prototype, "title");
    if (td && td.set) {
      Object.defineProperty(Document.prototype, "title", {
        configurable: true,
        get: td.get,
        set: function (v) { td.set.call(this, tr(v)); }
      });
    }
  }

  /* static markup already in index.html / 404.html */
  function translateStatic(root) {
    if (lang !== "en" || !root) return;
    var all = root.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var kids = el.childNodes;
      for (var j = 0; j < kids.length; j++) {
        var n = kids[j];
        if (n.nodeType === 3 && AR.test(n.nodeValue)) {
          var t = tr(n.nodeValue);
          if (t !== n.nodeValue) n.nodeValue = t;
        }
      }
      if (el.hasAttribute) {
        ["placeholder", "aria-label", "title", "alt"].forEach(function (a) {
          var v = el.getAttribute(a);
          if (v && AR.test(v)) { var t2 = tr(v); if (t2 !== v) el.setAttribute(a, t2); }
        });
      }
    }
  }

  function boot() {
    translateStatic(document.body);
    var b = document.getElementById("btn-lang");
    if (b) b.textContent = lang === "en" ? "عربي" : "EN";
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  window.addEventListener("load", function () {
    translateStatic(document.body);
    setTimeout(function () { translateStatic(document.body); }, 400);
  });

  window.I18N = {
    lang: lang,
    t: tr,
    html: trHtml,
    translateStatic: translateStatic,
    set: function (next) {
      try { localStorage.setItem(STORE, next === "en" ? "en" : "ar"); } catch (e) {}
      location.reload();
    },
    miss: function () { return MISS.slice(); },
    initial: function (name) {
      var out = lang === "en" ? tr(String(name)) : String(name);
      var m = out.match(/[A-Za-z\u0600-\u06FF]/);
      return (m ? m[0] : "").toUpperCase();
    }
  };
  window.t = tr;
})();
