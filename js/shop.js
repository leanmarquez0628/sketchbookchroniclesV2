/* Shop: paged poster cards, framed/print + size options, currency display. Each poster opens its own page (product.html) */
(async function () {
  const wrap = $("#shop-grid"),
    label = $("#shop-label"),
    prev = $("#s-prev"),
    next = $("#s-next");
  const good = (r) =>
    r &&
    r.code &&
    r.image_url &&
    [
      "framed_a5",
      "framed_a4",
      "framed_a3",
      "framed_a2",
      "print_a5",
      "print_a4",
      "print_a3",
      "print_a2",
    ].every((k) => Number(r[k]) > 0);
  let products = ((await DB.list("products", "code.asc")) || []).filter(good);
  if (!products.length)
    products = ((window.SEED && SEED.products) || []).filter(good); // never show an empty or broken shop
  const SIZES = {
    a5: "A5 (5.8 × 8.3 in)",
    a4: "A4 (8.3 × 11.7 in)",
    a3: "A3 (11.7 × 16.5 in)",
    a2: "A2 (16.5 × 23.4 in)",
  };
  const DIM = {
      a5: "5.8 × 8.3",
      a4: "8.3 × 11.7",
      a3: "11.7 × 16.5",
      a2: "16.5 × 23.4",
    },
    FRAME = { a5: "6 × 8", a4: "9 × 12", a3: "12 × 17", a2: "18 × 24" };
  const perPage = () => (innerWidth > 1000 ? 4 : innerWidth > 560 ? 2 : 1);
  let page = 0;

  const price = (p, v, s) => p[(v === "framed" ? "framed_" : "print_") + s];
  const inPhp = () => CUR.code() === "PHP";
  const approx = (php) => `≈ ${CUR.fmt(php)}`;
  const priceHtml = (php) =>
    inPhp() ? peso(php) : `${approx(php)}<small>${peso(php)}</small>`;
  const codeOf = (p, v, s) =>
    `${p.code}-${v === "framed" ? "FR" : "PR"}-${s.toUpperCase()}`;
  const detail = (p, v, s) =>
    v === "framed"
      ? `<b>Framed poster</b><br>${s.toUpperCase()} print, ${DIM[s]} in<br>Frame ${FRAME[s]} in`
      : `<b>Print only</b><br>${s.toUpperCase()} print, ${DIM[s]} in<br>Ships rolled in a tube`;

  function card(p) {
    return `<article class="product" data-code="${esc(p.code)}">
      <a class="pic" href="#" tabindex="-1" aria-hidden="true"><span class="code">${esc(p.code)}</span><img src="${esc(p.image_url)}" alt="" width="600" height="750" loading="lazy" decoding="async"></a>
      <h3><a class="plink" href="#">${esc(p.name)}</a></h3>
      <select class="v" name="format" aria-label="Format"><option value="framed">Framed poster</option><option value="print">Print only</option></select>
      <select class="s" name="size" aria-label="Size"><option value="a5">${SIZES.a5}</option><option value="a4" selected>${SIZES.a4}</option><option value="a3">${SIZES.a3}</option><option value="a2">${SIZES.a2}</option></select>
      <div class="meta"></div>
      <div class="buy"><strong class="pr"></strong><a class="btn sm ghost order" href="#">View &amp; order</a></div></article>`;
  }
  function sync(el) {
    const p = products.find((x) => x.code === el.dataset.code),
      v = $(".v", el).value,
      s = $(".s", el).value;
    $(".meta", el).innerHTML =
      `${detail(p, v, s)}<br>Code: <b>${esc(codeOf(p, v, s))}</b>`;
    $(".pr", el).innerHTML = priceHtml(price(p, v, s));
    const href = `product.html?code=${encodeURIComponent(p.code)}&v=${v}&s=${s}`;
    $$("a.pic, a.plink, a.order", el).forEach((x) =>
      x.setAttribute("href", href),
    );
  }
  function render() {
    const n = perPage(),
      pages = Math.ceil(products.length / n);
    page = Math.min(page, pages - 1);
    wrap.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    wrap.innerHTML = products
      .slice(page * n, page * n + n)
      .map(card)
      .join("");
    $$(".product", wrap).forEach(sync);
    label.textContent = `Slide ${page + 1} / ${pages}`;
    prev.disabled = page === 0;
    next.disabled = page >= pages - 1;
  }
  wrap.addEventListener("change", (e) => {
    const el = e.target.closest(".product");
    if (el) sync(el);
  });
  prev.onclick = () => {
    page--;
    render();
  };
  next.onclick = () => {
    page++;
    render();
  };
  let rt;
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(render, 150);
  });
  render();

  /* ---- art prints & original pieces (tabs) ---- */
  const A_SIZES = ["a5", "a4", "a3", "a2"];
  const artGood = (r) =>
    r &&
    r.code &&
    r.image_url &&
    (r.kind === "original"
      ? Number(r.price) > 0
      : A_SIZES.some((k) => Number(r["print_" + k]) > 0));
  const arts = ((await DB.list("artworks", "created_at.desc")) || []).filter(
    artGood,
  );
  const artSizes = (p) => A_SIZES.filter((k) => Number(p["print_" + k]) > 0);
  const artFrom = (p) =>
    p.kind === "original"
      ? Number(p.price)
      : Math.min(...artSizes(p).map((k) => Number(p["print_" + k])));
  function artCard(p) {
    const sold = p.kind === "original" && p.sold,
      href = `product.html?type=${p.kind}&code=${encodeURIComponent(p.code)}`;
    const meta = (
      p.kind === "original"
        ? [p.medium, p.size_label, sold ? "" : "One of a kind"]
        : [
            p.medium,
            "Sizes " +
              artSizes(p)
                .map((s) => s.toUpperCase())
                .join(", "),
          ]
    )
      .filter(Boolean)
      .map(esc)
      .join("<br>");
    return `<article class="product art${sold ? " is-sold" : ""}">
      <a class="pic" href="${href}" tabindex="-1" aria-hidden="true"><span class="code">${esc(p.code)}</span>${sold ? '<span class="sold-badge">Sold</span>' : ""}<img src="${esc(p.image_url)}" alt="" width="600" height="750" loading="lazy" decoding="async"></a>
      <h3><a class="plink" href="${href}">${esc(p.name)}</a></h3>
      <div class="meta">${meta}</div>
      <div class="buy"><strong class="pr">${sold ? "Sold" : (p.kind === "print" ? "From " : "") + priceHtml(artFrom(p))}</strong><a class="btn sm ghost order" href="${href}">${sold ? "View" : "View &amp; order"}</a></div></article>`;
  }
  function renderArt() {
    [
      ["prints", "print"],
      ["originals", "original"],
    ].forEach(([tab, kind]) => {
      const list = arts.filter((x) => x.kind === kind);
      $("#art-grid-" + tab).innerHTML = list.map(artCard).join("");
      $("#art-empty-" + tab).hidden = list.length > 0;
    });
  }
  const PANELS = {
    posters: "panel-posters",
    prints: "panel-prints",
    originals: "panel-originals",
  };
  const tabBtns = $$("#shop-tabs [role=tab]");
  function showTab(name) {
    if (!PANELS[name]) name = "posters";
    tabBtns.forEach((b) => {
      const on = b.dataset.tab === name;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    Object.keys(PANELS).forEach((k) => {
      $("#" + PANELS[k]).hidden = k !== name;
    });
    if (name === "posters") render();
  }
  tabBtns.forEach((b) =>
    b.addEventListener("click", () => {
      showTab(b.dataset.tab);
      try {
        history.replaceState(null, "", "#" + b.dataset.tab);
      } catch (e) {
        /* ignore */
      }
    }),
  );
  renderArt();
  showTab(location.hash.slice(1));

  /* ---- currency picker ---- */
  const curSel = $("#cur"),
    curNote = $("#cur-note");
  curSel.innerHTML = CUR.list
    .map(
      ([c, n]) =>
        `<option value="${c}"${c === CUR.code() ? " selected" : ""}>${c} · ${esc(n)}</option>`,
    )
    .join("");
  function curText() {
    curNote.textContent = inPhp()
      ? ""
      : `Estimated${CUR.isLive() ? " at today's rate" : ""} (₱100 ≈ ${CUR.fmt(100)}). You pay in Philippine pesos; the final amount is confirmed by email.`;
  }
  curSel.addEventListener("change", () => CUR.set(curSel.value));
  addEventListener("sbc:cur", () => {
    curSel.value = CUR.code();
    curText();
    render();
    renderArt();
  });
  curText();
  CUR.refresh().then((ok) => {
    if (ok) {
      curText();
      render();
      renderArt();
    }
  });
})();
