/* Site search: a magnifier button in the header opens a search box covering pages, posters and artworks. */
(function () {
  const nav = document.querySelector(".nav");
  if (!nav || document.getElementById("search-btn")) return;
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const MAG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';

  const PAGES = [
    ["Home", "index.html", "home welcome artist illustrator"],
    [
      "About Me",
      "about.html",
      "about lean miguel marquez artist civil engineer",
    ],
    [
      "Commissions",
      "services.html",
      "commissions services pencil portrait anime fan art ink drawing graphic design architectural plan painting canvas",
    ],
    ["Art Gallery", "gallery.html", "gallery artworks drawings portfolio"],
    [
      "Blog",
      "blog.html",
      "blog posts social instagram tiktok pinterest facebook",
    ],
    ["Shop", "shop.html", "shop posters prints framed f1 formula 1 buy order"],
    ["Contact", "contact.html", "contact email message inquiry phone"],
    ["Shipping Policy", "shipping-policy.html", "shipping delivery courier"],
    ["Refund Policy", "refund-policy.html", "refund return"],
    ["Cancellation Policy", "cancellation-policy.html", "cancel cancellation"],
    ["Terms of Service", "terms-of-service.html", "terms conditions"],
    ["Privacy Policy", "privacy-policy.html", "privacy data"],
    ["Legal Notices", "legal-notices.html", "legal copyright notice"],
  ];

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "search-btn";
  btn.className = "icon-btn search-btn";
  btn.setAttribute("aria-label", "Search");
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = MAG;
  const burger = nav.querySelector(".burger");
  const right = nav.querySelector(".nav-right");
  if (right) right.appendChild(btn);
  else burger ? nav.insertBefore(btn, burger) : nav.appendChild(btn);

  const dlg = document.createElement("div");
  dlg.className = "search-modal";
  dlg.hidden = true;
  dlg.setAttribute("role", "dialog");
  dlg.setAttribute("aria-modal", "true");
  dlg.setAttribute("aria-label", "Search the site");
  dlg.innerHTML =
    '<div class="search-card"><form class="search-form" role="search" autocomplete="off">' +
    MAG +
    '<input id="search-q" name="q" type="search" placeholder="Search pages, posters, artworks…" aria-label="Search" maxlength="60" enterkeyhint="search" autocomplete="off">' +
    '<button type="button" class="search-x" aria-label="Close search">&times;</button></form><div class="search-out" id="search-out" aria-live="polite"></div></div>';
  document.body.appendChild(dlg);
  const q = dlg.querySelector("#search-q"),
    out = dlg.querySelector("#search-out");

  let index = null,
    loading = null;
  const load = () =>
    loading ||
    (loading = (async () => {
      const list = async (t) => {
        try {
          return (
            (await DB.list(t, t === "products" ? "code.asc" : "id.asc")) || []
          );
        } catch (e) {
          return [];
        }
      };
      const [prods, art, shopArt] = await Promise.all([
        list("products"),
        list("gallery_items"),
        list("artworks"),
      ]);
      index = [
        ...PAGES.map(([t, u, k]) => ({ t, u, k, g: "Page" })),
        ...prods
          .filter((p) => p && p.code && p.name && p.published !== false)
          .map((p) => ({
            t: p.name,
            u: "product.html?code=" + encodeURIComponent(p.code),
            k: (p.team || "") + " poster print " + p.code,
            g: "Poster",
            img: p.image_url,
          })),
        ...shopArt
          .filter((a) => a && a.code && a.name && a.kind && a.image_url)
          .map((a) => ({
            t: a.name,
            u:
              "product.html?type=" +
              a.kind +
              "&code=" +
              encodeURIComponent(a.code),
            k:
              (a.category || "") +
              " " +
              (a.medium || "") +
              " " +
              (a.kind === "original" ? "original" : "art print") +
              " " +
              a.code,
            g: a.kind === "original" ? "Original" : "Art print",
            img: a.image_url,
          })),
        ...art
          .filter((a) => a && a.title && a.published !== false)
          .map((a) => ({
            t: a.title,
            u: "gallery.html",
            k: (a.category || "") + " " + (a.medium || ""),
            g: "Artwork",
            img: a.image_url,
          })),
      ];
    })());

  const draw = () => {
    const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!index) {
      out.innerHTML = '<p class="search-empty">Loading…</p>';
      return;
    }
    let rows = index;
    if (words.length) {
      rows = index
        .map((r) => {
          const h = (r.t + " " + r.k + " " + r.g).toLowerCase();
          if (
            !words.every((w) =>
              (" " + h.replace(/[^a-z0-9]+/g, " ")).includes(" " + w),
            )
          )
            return null;
          return {
            r,
            s: words.reduce(
              (n, w) => n + (r.t.toLowerCase().includes(w) ? 3 : 1),
              0,
            ),
          };
        })
        .filter(Boolean)
        .sort((a, b) => b.s - a.s)
        .map((x) => x.r);
    } else rows = index.filter((r) => r.g === "Page").slice(0, 7);
    out.innerHTML = rows.length
      ? rows
          .slice(0, 12)
          .map(
            (r) =>
              '<a class="search-row" href="' +
              esc(r.u) +
              '">' +
              (r.img
                ? '<img src="' +
                  esc(r.img) +
                  '" alt="" width="40" height="52" decoding="async">'
                : '<span class="search-ph">' + MAG + "</span>") +
              "<span><b>" +
              esc(r.t) +
              "</b><small>" +
              esc(r.g) +
              "</small></span></a>",
          )
          .join("")
      : '<p class="search-empty">Nothing found for “' +
        esc(q.value.trim()) +
        "”. Try “portrait”, “ink” or a driver name.</p>";
  };

  const open = () => {
    dlg.hidden = false;
    document.documentElement.classList.add("search-open");
    q.focus();
    draw();
    load().then(draw);
  };
  const close = () => {
    dlg.hidden = true;
    document.documentElement.classList.remove("search-open");
    btn.focus();
  };
  btn.addEventListener("click", open);
  q.addEventListener("input", draw);
  dlg.querySelector(".search-x").addEventListener("click", close);
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) close();
  });
  dlg.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const a = out.querySelector("a");
    if (a) location.href = a.getAttribute("href");
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dlg.hidden) close();
    else if (
      e.key === "/" &&
      dlg.hidden &&
      !/input|textarea|select/i.test(
        (document.activeElement || {}).tagName || "",
      )
    ) {
      e.preventDefault();
      open();
    }
  });
})();
