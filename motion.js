/* Motion layer: adds reveal classes, counters, step line, form transitions. No text is changed except
   the stat numbers while they count up (they always end on their original text). */
(function () {
  "use strict";
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hasIO = "IntersectionObserver" in window;

  /* ---- two-step review visual (decorative, no text) ---- */
  var bandIn = document.querySelector(".band-in");
  if (bandIn) {
    var chk = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M5 13.5l5.5 5.5L21 7.5"/></svg>';
    var v = document.createElement("div");
    v.className = "review-viz"; v.setAttribute("aria-hidden", "true");
    v.innerHTML = '<span class="node n1">' + chk + '</span><span class="bar"><i></i></span><span class="node n2">' + chk + '</span>';
    bandIn.appendChild(v);
  }

  /* ---- how-it-works line ---- */
  var steps = document.querySelector(".steps");
  var lineFill = null, stepLis = [], lineTop = 0, lineH = 0;
  if (steps) {
    var ln = document.createElement("span");
    ln.className = "line"; ln.setAttribute("aria-hidden", "true");
    ln.innerHTML = "<i></i>"; steps.insertBefore(ln, steps.firstChild);
    lineFill = ln.firstChild; stepLis = $$("li", steps);
  }
  function measureLine() {
    if (!steps || !stepLis.length) return;
    var sr = steps.getBoundingClientRect();
    var a = stepLis[0].querySelector(".sn").getBoundingClientRect();
    var b = stepLis[stepLis.length - 1].querySelector(".sn").getBoundingClientRect();
    var top = a.top - sr.top + a.height / 2, bot = b.top - sr.top + b.height / 2;
    var ln = steps.querySelector(".line");
    ln.style.top = top + "px"; ln.style.height = Math.max(0, bot - top) + "px";
    lineH = bot - top; lineTop = a.top + window.pageYOffset + a.height / 2;
  }
  var ticking = false;
  function updateLine() {
    ticking = false;
    if (!lineFill) return;
    var ref = window.pageYOffset + window.innerHeight * 0.6;
    var p = lineH > 0 ? Math.min(1, Math.max(0, (ref - lineTop) / lineH)) : 0;
    lineFill.style.transform = "scaleY(" + p.toFixed(4) + ")";
    stepLis.forEach(function (li) {
      var sn = li.querySelector(".sn").getBoundingClientRect();
      li.classList.toggle("on", sn.top + sn.height / 2 + window.pageYOffset <= ref);
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(updateLine); } }
  if (steps) {
    measureLine(); updateLine();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { measureLine(); updateLine(); });
    window.addEventListener("load", function () { measureLine(); updateLine(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureLine(); updateLine(); });
  }

  /* ---- count-up ---- */
  function countUp(el) {
    var t = el.textContent, m = t.match(/^(\D*)([\d,]*\.?\d+)(\D*)$/);
    if (!m) return;
    var raw = m[2].replace(/,/g, ""), end = parseFloat(raw);
    var dec = (raw.split(".")[1] || "").length, comma = m[2].indexOf(",") > -1;
    var dur = 1500, t0 = null;
    function fmt(n) {
      var s = n.toFixed(dec);
      if (comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return m[1] + s + m[3];
    }
    function tick(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = k >= 1 ? t : fmt(end * e);
      if (k < 1) requestAnimationFrame(tick);
    }
    el.textContent = fmt(0);
    requestAnimationFrame(tick);
  }

  /* ---- reveal setup ---- */
  if (hasIO) {
    var groups = [
      ".proof .stat", "#handle .card", ".fit-col", ".steps li", ".faq details",
      "#creators .label, #creators h2, #creators .lead", "#handle .label, #handle h2",
      "#how .label, #how h2", "#how .center", ".fit-close", "#faq h2",
      ".band .label, .band h2, .band-p", ".review-viz", ".foot-top, .legal-line, .disclaimer", ".proof .foot-note",
      ".funnel .apply-head, .funnel .micro"
    ];
    var seen = [];
    groups.forEach(function (sel) {
      $$(sel).forEach(function (el, i) {
        if (seen.indexOf(el) > -1 || el.closest(".hero")) return;
        seen.push(el);
        el.classList.add("rv");
        /* stagger only cards, stats and fit columns that appear together */
        var grid = el.matches(".stat,.card,.fit-col");
        el.style.setProperty("--i", grid ? String(Math.max(0, $$(sel, el.parentNode).indexOf(el)) % 3) : "0");
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el);
        el.classList.add("in");
        if (el.classList.contains("stat")) { var n = el.querySelector(".num"); if (n) countUp(n); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    seen.forEach(function (el) { io.observe(el); });
  }

  /* ---- form step + result transitions ---- */
  var prev = 1;
  function seeStep(el) {
    var n = Number(el.getAttribute("data-step"));
    el.classList.remove("pm-in", "back");
    void el.offsetWidth;
    if (n < prev) el.classList.add("back");
    el.classList.add("pm-in");
    prev = n;
    var label = document.getElementById("prog-label");
    if (label) { label.style.opacity = 0; requestAnimationFrame(function () { label.style.opacity = 1; }); }
  }
  if ("MutationObserver" in window) {
    var mo = new MutationObserver(function (list) {
      list.forEach(function (r) {
        var el = r.target;
        if (r.oldValue && r.oldValue.split(" ").indexOf("hidden") > -1 && !el.classList.contains("hidden")) {
          if (el.matches("fieldset.step")) seeStep(el);
          else if (el.matches(".result")) { el.classList.remove("pm-in"); void el.offsetWidth; el.classList.add("pm-in"); }
          else if (el.matches(".field")) { el.classList.remove("pm-shown"); void el.offsetWidth; el.classList.add("pm-shown"); }
        }
      });
    });
    $$("fieldset.step, .result, #category-other-wrap").forEach(function (el) {
      mo.observe(el, { attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    });
  }
})();
