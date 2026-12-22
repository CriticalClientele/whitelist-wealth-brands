/* Whitelist Wealth brands application page. */

/* ---------- Qualification ---------- */
/* Returns {score, result, reasons}. */
var QUAL = { QUALIFIED_MIN: 9, NOT_FIT_BELOW: 5 };
var PTS = {
  revenue_band:     { under_10k: 0, "10k_50k": 1, "50k_250k": 3, "250k_1m": 4, "1m_5m": 5, "5m_20m": 5, "20m_plus": 5 },
  ad_spend_band:    { none: 0, under_5k: 1, "5k_20k": 3, "20k_100k": 4, "100k_500k": 5, "500k_1m": 5, "1m_5m": 5, "5m_plus": 5 },
  budget_band:      { under_1k: 0, "1k_3k": 1, "3k_10k": 3, "10k_25k": 4, "25k_100k": 4, "100k_500k": 4, "500k_plus": 4, not_sure: 0 },
  videos_per_month: { "1_15": 0, "16_50": 1, "51_150": 2, "151_500": 3, "501_2000": 3, "2000_plus": 3, not_sure: 0 },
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
  var money = ["5k_20k", "20k_100k", "100k_500k", "500k_1m", "1m_5m", "5m_plus"].indexOf(a.ad_spend_band) > -1 ||
              ["50k_250k", "250k_1m", "1m_5m", "5m_20m", "20m_plus"].indexOf(a.revenue_band) > -1;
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

  /* ---- capture (Apps Script -> Google Sheet). Empty CAPTURE_URL = off; everything else works as before ---- */
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  }
  function send(obj) {
    if (!C.CAPTURE_URL) return Promise.resolve();
    var body = JSON.stringify(obj);
    return fetch(C.CAPTURE_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body, keepalive: true })
      .catch(function () { try { localStorage.setItem("pb_pending", body); } catch (e) {} });
  }
  function resendPending() {
    if (!C.CAPTURE_URL) return;
    var p = null; try { p = localStorage.getItem("pb_pending"); } catch (e) {}
    if (!p) return;
    fetch(C.CAPTURE_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: p, keepalive: true })
      .then(function () { try { localStorage.removeItem("pb_pending"); } catch (e) {} }, function () {});
  }
  /* first-touch source, kept for the visit */
  function source() {
    var s = load("pb_src");
    if (s) { try { return JSON.parse(s); } catch (e) {} }
    var o = {}, q = new URLSearchParams(location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) { o[k] = q.get(k) || ""; });
    o.referrer = document.referrer || ""; o.landing_url = location.origin + location.pathname;   /* no query string */
    save("pb_src", JSON.stringify(o));
    return o;
  }
  source();
  resendPending();

  /* ---- VSL: iframe when VSL_EMBED_URL is set, else the [VSL] placeholder box stays ---- */
  var vslUrl = (C.VSL_EMBED_URL || "").trim();
  if (vslUrl) {
    var vf = document.createElement("iframe");
    vf.src = vslUrl; vf.title = "Whitelist Wealth video";
    vf.setAttribute("allow", "autoplay; fullscreen; picture-in-picture");
    vf.setAttribute("allowfullscreen", "");
    $("vsl").innerHTML = ""; $("vsl").appendChild(vf);
  } else {
    $("vsl").hidden = true;   /* no video yet: hide the box instead of showing a placeholder */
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

  /* ---- GHL booking widget (BOOKING_PROVIDER "ghl"). Prefills name, email, phone via query string (tested 2026-12-06).
     The widget posts ["highlevel.setHeight", {height}] and ["msgsndr-booking-complete", {...}] to this page. ---- */
  function setupGhlCalendar(a) {
    var url = (C.GHL_BOOKING_URL || "").trim();
    var ph = $("cal-ph"), box = $("cal-embed"), openBtn = $("cal-open");
    if (!url) { ph.hidden = false; box.hidden = true; openBtn.hidden = true; return; }
    var params = { first_name: a.first_name || "", last_name: a.last_name || "", email: a.email || "", phone: a.phone || "" };
    var qs = Object.keys(params).filter(function (k) { return params[k]; })
      .map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var full = url + (url.indexOf("?") > -1 ? "&" : "?") + qs;
    ph.hidden = true; box.hidden = false;
    box.className = "ghl-cal";
    openBtn.href = full; openBtn.hidden = false;   /* second option (ad blockers, in-app browsers) */
    if (box.getAttribute("data-init") === full) return;
    box.setAttribute("data-init", full);
    box.innerHTML = "";
    var fr = document.createElement("iframe");
    fr.src = full; fr.title = "Whitelist Wealth brand call"; fr.id = "ghl-cal-frame";
    /* Same shape as GHL's official embed code: their form_embed.js resizes the iframe on every step
       (it speaks iframe-resizer with the widget). Without it the widget only reports its first height. */
    fr.setAttribute("scrolling", "no");
    fr.style.cssText = "width:100%;border:none;overflow:hidden;min-height:640px;display:block";
    box.appendChild(fr);
    if (!$("ghl-embed-js")) {
      var s = document.createElement("script");
      s.id = "ghl-embed-js"; s.src = "https://link.msgsndr.com/js/form_embed.js"; s.async = true;
      document.body.appendChild(s);
    }
  }

  /* ---- Calendly inline embed. Empty CALENDLY_URL = the "[CALENDLY: Aiden]" placeholder box stays. ---- */
  function setupCalendar(a) {
    if (C.BOOKING_PROVIDER === "ghl") return setupGhlCalendar(a);
    var url = (C.CALENDLY_URL || "").trim();
    var ph = $("cal-ph"), box = $("cal-embed"), openBtn = $("cal-open");
    if (!url) { ph.hidden = false; box.hidden = true; openBtn.hidden = true; return; }
    var full_name = ((a.first_name || "") + " " + (a.last_name || "")).trim();
    /* Calendly reads "+" literally, so encode with %20 (encodeURIComponent), never URLSearchParams.
       The event has one invitee question (a1, "anything that will help prepare"): prefill brand + website.
       The booking is matched to the application by app_id in the page's own booking message, not via Calendly. */
    var params = { name: full_name, email: a.email || "", hide_gdpr_banner: "1",
                   a1: [a.brand_name, a.website].filter(Boolean).join(" | ").slice(0, 240) };
    var qs = Object.keys(params).filter(function (k) { return params[k]; })
      .map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var full = url + (url.indexOf("?") > -1 ? "&" : "?") + qs;
    ph.hidden = true;
    box.hidden = false;
    box.setAttribute("data-url", full);
    box.style.minWidth = "320px"; box.style.height = "760px";
    openBtn.href = full; openBtn.hidden = false;   /* always offered as a second option (ad blockers, in-app browsers) */
    function init() {
      if (window.Calendly && !box.getAttribute("data-init")) {
        box.setAttribute("data-init", "1"); box.innerHTML = ""; window.Calendly.initInlineWidget({ url: full, parentElement: box });
        var tries = 0, t = setInterval(function () {
          var fr = box.querySelector("iframe");
          if (fr) { fr.title = "Whitelist Wealth brand call"; clearInterval(t); } else if (++tries > 20) clearInterval(t);
        }, 300);
      }
    }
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

  /* every named input, arrays for checkbox groups; honeypot and consent handled apart */
  function allFields() {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.name === "nickname_hp" || el.name === "consent") return;
      if (el.type === "checkbox") { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); }
      else if (el.type === "radio") { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }
  function optText(id) { var s = $(id); return s && s.selectedIndex > -1 ? s.options[s.selectedIndex].text : ""; }
  /* short summary for the Calendly booking form: result label + four ranges only. Never the score, never free text. */
  function summary(result) {
    return [result === "qualified" ? "qualified" : "under review",
      "rev " + optText("revenue_band"), "ads " + optText("ad_spend_band"),
      "budget " + optText("budget_band"), "start " + (form.start_timeline.value || "").replace(/_/g, " ")].join(" | ");
  }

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
    var website = form.website.value.trim();
    /* REVIEW_GOES_TO_CALENDAR: borderline brands see the calendar too (team decides on the call) */
    var shown = (q.result === "review" && C.REVIEW_GOES_TO_CALENDAR) ? "qualified" : q.result;
    var appId = load("pb_app_id") || uuid(); save("pb_app_id", appId);   /* reused in-session so a resubmit updates the same row */

    var fields = allFields();
    fields.email = email;
    var src = source();
    Object.keys(src).forEach(function (k) { fields[k] = src[k]; });
    fields.result = q.result; fields.score = q.score; fields.reasons = q.reasons;
    fields.shown_screen = shown;
    fields.consent = form.consent.checked;
    fields.consent_text = $("consent-text").textContent.replace(/\s*\*\s*$/, "").trim();
    fields.consent_version = C.CONSENT_VERSION; fields.privacy_version = C.PRIVACY_VERSION; fields.terms_version = C.TERMS_VERSION;
    fields.user_agent = navigator.userAgent;
    fields.tz = (window.Intl && Intl.DateTimeFormat().resolvedOptions().timeZone) || "";
    fields.client_submitted_at = new Date().toISOString();
    send({ type: "application", token: C.CAPTURE_TOKEN, app_id: appId, fields: fields });   /* never blocks the result screen */

    function done() {
      save("pb_answers", JSON.stringify({ first_name: first, last_name: last, email: email, phone: phone.value.trim(), brand_name: brandName, website: website, summary: summary(q.result) }));
      save("pb_result", shown);
      btn.disabled = false; btn.textContent = "Submit application";
      location.hash = HASH[shown];
      route();
    }

    btn.disabled = true; btn.textContent = "Checking your answers...";
    setTimeout(done, 400);
  });

  /* ---- booking made in the embed (Calendly or GHL): record it, then go to the thank-you page (no query string) ---- */
  var redirected = false;
  function booked(extra) {
    if (redirected) return;
    redirected = true;
    var stored = readStored() || {};
    var go = function () { location.href = C.THANK_YOU_PATH || "/thank-you"; };
    resendPending();
    var msg = { type: "booking", token: C.CAPTURE_TOKEN, app_id: load("pb_app_id") || "", email: stored.email || "" };
    Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
    send(msg).then(go, go);
    setTimeout(go, 1500);   /* never trap the brand if the network is slow */
  }
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (e.origin === "https://calendly.com") {
      if (!d || d.event !== "calendly.event_scheduled") return;
      var pl = d.payload || {};
      booked({ calendly_event_uri: (pl.event && pl.event.uri) || "", calendly_invitee_uri: (pl.invitee && pl.invitee.uri) || "" });
      return;
    }
    /* GHL: only trust messages from our own widget iframe on a LeadConnector host */
    var fr = $("ghl-cal-frame");
    if (!fr || e.source !== fr.contentWindow || !/^https:\/\/([a-z0-9-]+\.)*(leadconnectorhq\.com|msgsndr\.com)$/.test(e.origin)) return;
    if (!Array.isArray(d)) return;
    if (d[0] === "msgsndr-booking-complete") booked({});
  });

  /* test hook for the preview: window.__pbQualify(answers) */
  window.__pbQualify = qualify;

  route();
})();
