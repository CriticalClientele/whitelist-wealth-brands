/* Whitelist Wealth brands application page. Everything runs in the browser; nothing is sent anywhere. */

/* ---------- Qualification ---------- */
/* Returns {score, result, reasons}. */
var QUAL = { QUALIFIED_MIN: 9, NOT_FIT_BELOW: 5 };
var PTS = {
  revenue_band:     { under_10k: 0, "10k_50k": 1, "50k_250k": 3, "250k_1m": 4, "1m_plus": 5 },
  ad_spend_band:    { none: 0, under_5k: 1, "5k_20k": 3, "20k_100k": 4, "100k_plus": 5 },
  budget_band:      { under_1k: 0, "1k_3k": 1, "3k_10k": 3, "10k_plus": 4 },
  videos_per_month: { under_10: 0, "10_30": 1, "30_100": 2, "100_plus": 3 },
  start_timeline:   { now: 3, "30_days": 2, "90_days": 0, researching: 0 },
  on_trybe:         { yes: 2, unsure: 1, no: 0 },
  role:             { founder_owner: 1, marketing_lead: 1, creative_strategist: 1, agency: 0, other: 0 }
};
function qualify(a) {            /* a = plain object of answers; multi fields are arrays */
  var score = 0, reasons = [];
  Object.keys(PTS).forEach(function (k) { score += (PTS[k][a[k]] || 0); });
  var ch = a.sales_channels || [], wants = a.wants || [];
  if (ch.some(function (c) { return ["shopify_dtc", "tiktok_shop", "amazon"].indexOf(c) > -1; })) score += 1;
  if (wants.length) score += 1;

  /* 1. hard disqualifiers */
  if (a.ships_samples_us === "no") reasons.push("no_us_samples");
  if (a.revenue_band === "under_10k" && a.ad_spend_band === "none") reasons.push("tiny_no_ads");
  if (ch.length && !ch.some(function (c) { return ["shopify_dtc", "tiktok_shop", "amazon"].indexOf(c) > -1; })) reasons.push("channel_not_trybe");
  if (reasons.length) return { score: score, result: "not_fit", reasons: reasons.join("|") };

  /* 2. qualified gates */
  var money = ["5k_20k", "20k_100k", "100k_plus"].indexOf(a.ad_spend_band) > -1 ||
              ["50k_250k", "250k_1m", "1m_plus"].indexOf(a.revenue_band) > -1;
  var soon = a.start_timeline === "now" || a.start_timeline === "30_days";
  var owner = a.role === "founder_owner" || a.role === "marketing_lead";
  if (a.ships_samples_us === "yes" && soon && money && owner && score >= QUAL.QUALIFIED_MIN)
    return { score: score, result: "qualified", reasons: "gates_met" };

  /* 3. soft not-fit, else review */
  if (score < QUAL.NOT_FIT_BELOW) return { score: score, result: "not_fit", reasons: "low_score" };
  if (!owner) reasons.push("not_decision_maker");
  if (!soon) reasons.push("timeline");
  if (!money) reasons.push("below_spend_revenue_gate");
  return { score: score, result: "review", reasons: reasons.join("|") || "mid_score" };
}

(function () {
  var C = window.PB_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  function save(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }


  /* ---- config-driven bits ---- */
  document.querySelectorAll("a[data-link=terms]").forEach(function (a) { a.href = C.TERMS_URL || "#"; });
  document.querySelectorAll("a[data-link=privacy]").forEach(function (a) { a.href = C.PRIVACY_URL || "#"; });
  document.querySelectorAll("a.js-trybe").forEach(function (a) { if (C.TRYBE_URL) a.href = C.TRYBE_URL; });
  var cl = $("contact-link");
  if (C.CONTACT_EMAIL) { cl.textContent = "Contact " + C.CONTACT_EMAIL; cl.href = "mailto:" + C.CONTACT_EMAIL; }
  else cl.addEventListener("click", function (e) { e.preventDefault(); });

  /* ---- VSL: iframe when VSL_EMBED_URL is set, else the [VSL] placeholder box stays ---- */
  var vslUrl = (C.VSL_EMBED_URL || "").trim();
  if (vslUrl) {
    var vf = document.createElement("iframe");
    vf.src = vslUrl; vf.title = "Whitelist Wealth video";
    vf.setAttribute("allow", "autoplay; fullscreen; picture-in-picture");
    vf.setAttribute("allowfullscreen", "");
    $("vsl").innerHTML = ""; $("vsl").appendChild(vf);
  }

  /* ---- views ---- */
  var VIEWS = { qualified: "view-qualified", review: "view-review", not_fit: "view-not-fit" };
  var HASH = { qualified: "#book", review: "#review", not_fit: "#not-a-fit" };
  var formView = $("view-form"), funnel = $("apply");
  function toFunnel() { funnel.scrollIntoView(); }
  function showForm() {
    formView.classList.remove("hidden");
    Object.keys(VIEWS).forEach(function (k) { $(VIEWS[k]).classList.add("hidden"); });
  }
  function readStored() { try { return JSON.parse(load("pb_answers")); } catch (e) { return null; } }
  function showResult(kind) {
    var a = readStored() || {};
    formView.classList.add("hidden");
    Object.keys(VIEWS).forEach(function (k) { $(VIEWS[k]).classList.toggle("hidden", k !== kind); });
    document.querySelectorAll(".js-first").forEach(function (el) { el.textContent = a.first_name || "there"; });
    document.querySelectorAll(".js-brand").forEach(function (el) { el.textContent = a.brand_name || "your brand"; });
    document.querySelectorAll(".js-email").forEach(function (el) { el.textContent = a.email || "[email]"; });
    if (kind === "qualified") setupCalendar(a);
    toFunnel();   /* the result renders in place of the form, inside the funnel section */
  }
  function route() {
    var h = location.hash, kind = null;
    Object.keys(HASH).forEach(function (k) { if (HASH[k] === h) kind = k; });
    if (kind) {
      /* result screens need the stored handoff; otherwise send them to the form */
      if (!readStored() || load("pb_result") !== kind) { history.replaceState(null, "", location.pathname + location.search + "#apply"); showForm(); toFunnel(); return; }
      showResult(kind);
    } else {
      var wasHidden = formView.classList.contains("hidden");
      showForm();
      if (wasHidden && h) { var t = document.getElementById(h.slice(1)); if (t) t.scrollIntoView(); }
    }
  }
  window.addEventListener("hashchange", route);

  /* ---- Calendly inline embed. Empty CALENDLY_URL = the "[CALENDLY: Aiden]" placeholder box stays. ---- */
  function setupCalendar(a) {
    var url = (C.CALENDLY_URL || "").trim();
    var ph = $("cal-ph"), box = $("cal-embed"), openBtn = $("cal-open");
    if (!url) { ph.hidden = false; box.hidden = true; openBtn.hidden = true; return; }
    var full_name = ((a.first_name || "") + " " + (a.last_name || "")).trim();
    var p = new URLSearchParams({ name: full_name, first_name: a.first_name || "", last_name: a.last_name || "", email: a.email || "", hide_gdpr_banner: "1" });
    var full = url + (url.indexOf("?") > -1 ? "&" : "?") + p.toString();
    ph.hidden = true;
    box.hidden = false;
    box.setAttribute("data-url", full);
    box.style.minWidth = "320px"; box.style.height = "760px";
    openBtn.href = full; openBtn.hidden = false;   /* always offered as a second option (ad blockers, in-app browsers) */
    function init() { if (window.Calendly && !box.getAttribute("data-init")) { box.setAttribute("data-init", "1"); box.innerHTML = ""; window.Calendly.initInlineWidget({ url: full, parentElement: box }); } }
    if (window.Calendly) { init(); return; }
    var s = document.createElement("script");
    s.id = "pb-embed-js"; s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true; s.onload = init;
    document.body.appendChild(s);
  }
  /* ---- form ---- */
  var form = $("apply-form");
  var step = 1;
  var steps = form.querySelectorAll(".step");
  function setStep(n) {
    step = n;
    steps.forEach(function (s) { s.classList.toggle("hidden", Number(s.getAttribute("data-step")) !== n); });
    $("prog-label").textContent = "Step " + n + " of 3";
    $("prog-fill").style.width = (n / 3 * 100) + "%";
    document.querySelectorAll(".prog-dots li").forEach(function (li, i) { li.classList.toggle("on", i < n); });
    var card = form.closest(".form-card");
    window.scrollTo(0, Math.max(0, card.getBoundingClientRect().top + window.pageYOffset - 80));
  }
  $("prog-fill").style.width = "33.33%";

  /* website: add https:// if they typed a bare domain */
  var web = $("website");
  function fixUrl() { var v = web.value.trim(); if (v && !/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) web.value = "https://" + v; }
  web.addEventListener("blur", fixUrl);

  /* phone: required; pattern attribute lets the browser validate */
  var phone = $("phone");
  phone.setAttribute("pattern", "[0-9+()\\-.\\s]{7,20}");

  /* category "Other" shows a text box */
  $("category").addEventListener("change", function () {
    var other = this.value === "other";
    $("category-other-wrap").classList.toggle("hidden", !other);
    $("category_other").required = other;
  });
  /* Trybe helper under "Not sure" */
  form.querySelectorAll('input[name="on_trybe"]').forEach(function (r) {
    r.addEventListener("change", function () { $("trybe-help").classList.toggle("hidden", form.on_trybe.value !== "unsure"); });
  });

  /* checkbox groups: required only while none is ticked (native validation message, no custom text) */
  ["sales_channels", "wants"].forEach(function (name) {
    var boxes = form.querySelectorAll('input[name="' + name + '"]');
    var sync = function () { var any = Array.prototype.some.call(boxes, function (b) { return b.checked; }); boxes.forEach(function (b) { b.required = !any; }); };
    boxes.forEach(function (b) { b.addEventListener("change", sync); });
    sync();
  });

  function validateStep(n) {
    if (n === 1) fixUrl();
    var fs = form.querySelector('.step[data-step="' + n + '"]');
    var fields = fs.querySelectorAll("input, select, textarea");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.name === "nickname_hp" || f.closest(".hidden")) continue;
      if (!f.checkValidity()) { f.reportValidity(); return false; }
    }
    return true;
  }
  form.querySelectorAll(".next").forEach(function (b) { b.addEventListener("click", function () { if (validateStep(step)) setStep(step + 1); }); });
  form.querySelectorAll(".back").forEach(function (b) { b.addEventListener("click", function () { setStep(step - 1); }); });
  /* Enter on steps 1-2 = Next, not a premature submit */
  form.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && step < 3) { e.preventDefault(); if (validateStep(step)) setStep(step + 1); }
  });

  function checked(name) { return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (b) { return b.value; }); }
  /* collect answers as a plain object for qualify() */
  function answers() {
    return {
      role: form.role.value,
      sales_channels: checked("sales_channels"),
      category: form.category.value,
      revenue_band: form.revenue_band.value,
      ad_spend_band: form.ad_spend_band.value,
      on_trybe: form.on_trybe.value,
      wants: checked("wants"),
      videos_per_month: form.videos_per_month.value,
      budget_band: form.budget_band.value,
      ships_samples_us: form.ships_samples_us.value,
      start_timeline: form.start_timeline.value
    };
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    $("form-error").classList.add("hidden");
    var btn = $("submit-btn");

    /* honeypot: bots fill it. Fake success, send nothing. */
    if (form.nickname_hp.value.trim() !== "") {
      save("pb_answers", JSON.stringify({ first_name: "there", brand_name: "", email: "" })); save("pb_result", "not_fit");
      location.hash = HASH.not_fit; return;
    }
    if (!validateStep(3)) return;

    var email = form.email.value.trim().toLowerCase();
    var first = form.first_name.value.trim(), last = form.last_name.value.trim();
    var a = answers();
    var q = qualify(a);
    var brandName = form.brand_name.value.trim();

    function done() {
      save("pb_answers", JSON.stringify({ first_name: first, last_name: last, email: email, phone: phone.value.trim(), brand_name: brandName }));
      /* REVIEW_GOES_TO_CALENDAR: no capture automation for unbooked applicants, so borderline brands book too (team DQs on the call) */
      var shown = (q.result === "review" && C.REVIEW_GOES_TO_CALENDAR) ? "qualified" : q.result;
      save("pb_result", shown);
      btn.disabled = false; btn.textContent = "Submit application";
      location.hash = HASH[shown];
      route();
    }

    /* nothing is sent anywhere; the result screen is chosen in the browser */
    btn.disabled = true; btn.textContent = "Checking your answers...";
    setTimeout(done, 400);
  });

  /* test hook for the preview: window.__pbQualify(answers) */
  window.__pbQualify = qualify;

  route();
})();
