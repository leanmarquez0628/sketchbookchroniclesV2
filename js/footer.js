/* Footer social links + small helpers (kept out of the HTML so the CSP can forbid inline scripts) */
(function () {
  var ok = /^https?:\/\//i;
  var safe = function (u) { return ok.test(String(u || "")) ? String(u) : "#"; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  window.safeUrl = window.safeUrl || safe;
  var me = document.currentScript, ul = document.getElementById("foot-social");
  if (ul && window.SITE) {
    ["instagram", "tiktok", "pinterest", "threads", "facebook", "youtube"].forEach(function (k) {
      if (!SITE.hasLink(k)) return;
      var s = SITE.social[k], li = document.createElement("li"), a = document.createElement("a");
      a.href = safe(s.url); a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", s.label); a.title = s.label;
      var im = new Image(); im.alt = ""; im.width = 40; im.height = 40; im.decoding = "async";
      im.src = me && me.src ? new URL("../assets/social-logos/" + k + ".png", me.src).href : "assets/social-logos/" + k + ".png";
      im.addEventListener("error", function () { a.textContent = s.label; });
      a.appendChild(im);
      li.appendChild(a); ul.appendChild(li);
    });
  }
  /* images marked data-hide-on-error disappear if they fail to load */
  document.querySelectorAll("img[data-hide-on-error]").forEach(function (im) {
    var hide = function () { im.remove(); };
    if (im.complete && im.naturalWidth === 0) hide(); else im.addEventListener("error", hide);
  });
})();
