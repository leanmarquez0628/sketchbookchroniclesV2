/* Fills social links / contact cards from js/config.js */
(function () {
  const S = SITE.social;
  const safeUrl = u => /^https?:\/\//i.test(String(u || "")) ? String(u) : "#";
  const me = document.currentScript;
  const LOGO = ["instagram", "tiktok", "pinterest", "threads", "facebook", "youtube"];
  const logo = (k, h) => LOGO.indexOf(k) < 0 ? ICON[k] : `<img src="${me && me.src ? new URL("../assets/social-logos/dark/" + k + ".png", me.src).href : "assets/social-logos/dark/" + k + ".png"}" alt="" height="${h}" decoding="async">`;
  const socials = $("#socials");
  if (socials) socials.innerHTML = ["instagram", "tiktok", "pinterest", "threads", "facebook", "linkedin"].filter(k => SITE.hasLink(k)).map(k =>
    `<a class="${LOGO.indexOf(k) < 0 ? "txt" : "logo-link"}" href="${safeUrl(S[k].url)}" target="_blank" rel="noopener noreferrer" aria-label="${S[k].label}" title="${S[k].label}">${logo(k, 46)}</a>`).join("");

  const list = $("#info-list");
  if (list) list.innerHTML =
    `<a class="info" href="tel:+${SITE.phoneDigits}"><small>${ICON.phone} Call / text</small><span>${SITE.phone}</span></a>` +
    `<a class="info" href="https://wa.me/${SITE.phoneDigits}" target="_blank" rel="noopener noreferrer"><small>${ICON.whatsapp} WhatsApp</small><span>${SITE.phone}</span></a>` +
    `<a class="info" href="viber://chat?number=%2B${SITE.phoneDigits}"><small>${ICON.viber} Viber</small><span>${SITE.phone}</span></a>` +
    `<a class="info" href="mailto:${SITE.email}"><small>Email</small><span>${SITE.email}</span></a>` +
    ["instagram", "tiktok", "pinterest", "threads", "facebook"].filter(k => SITE.hasLink(k)).map(k =>
      `<a class="info" href="${safeUrl(S[k].url)}" target="_blank" rel="noopener noreferrer"><small>${logo(k, 18)} ${S[k].label}</small><span>${S[k].handle}</span></a>`).join("");

  const ig = $("#ig-link"), tt = $("#tt-link");
  if (ig) ig.href = S.instagram.url; if (tt) tt.href = S.tiktok.url;
})();
