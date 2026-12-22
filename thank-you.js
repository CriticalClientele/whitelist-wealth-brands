/* Thank-you page. Only job: show the thank-you video when THANKYOU_VSL_URL is set. Reads and sends no application data. */
(function () {
  var C = window.PB_CONFIG || {};
  var url = (C.THANKYOU_VSL_URL || "").trim();
  if (!url) {   /* no video yet: hide the box, its caption and the "watch this" line */
    ["vsl", "vsl-cap", "vsl-ask"].forEach(function (id) { var el = document.getElementById(id); if (el) el.hidden = true; });
    return;
  }
  var box = document.getElementById("vsl");
  var f = document.createElement("iframe");
  f.src = url; f.title = "A short note from Austin McCoo";
  f.setAttribute("allow", "fullscreen; picture-in-picture");
  f.setAttribute("allowfullscreen", "");
  var loaded = false;
  f.addEventListener("load", function () { loaded = true; });
  f.addEventListener("error", function () { document.getElementById("vsl-fail").classList.remove("hidden"); });
  box.innerHTML = ""; box.appendChild(f);
  setTimeout(function () { if (!loaded) document.getElementById("vsl-fail").classList.remove("hidden"); }, 10000);
})();
