/* Product page: picture + views, format and size buttons, quantity, then the order form -> database + email */
(async function () {
  const good = r => r && r.code && r.image_url && ["framed_a5", "framed_a4", "framed_a3", "framed_a2", "print_a5", "print_a4", "print_a3", "print_a2"].every(k => Number(r[k]) > 0);
  let products = ((await DB.list("products", "code.asc")) || []).filter(good);
  if (!products.length) products = (window.SEED && SEED.products || []).filter(good);   // never show an empty or broken shop
  const goodArt = r => r && r.code && r.image_url && (r.kind === "original" ? Number(r.price) > 0 : ["print_a5", "print_a4", "print_a3", "print_a2"].some(k => Number(r[k]) > 0));
  const arts = ((await DB.list("artworks", "created_at.desc")) || []).filter(goodArt);
  const DIM = { a5: "5.8 × 8.3", a4: "8.3 × 11.7", a3: "11.7 × 16.5", a2: "16.5 × 23.4" }, FRAME = { a5: "6 × 8", a4: "9 × 12", a3: "12 × 17", a2: "18 × 24" };
  const price = (p, v, s) => v === "original" ? Number(p.price) : p[(v === "framed" ? "framed_" : "print_") + s];
  const inPhp = () => CUR.code() === "PHP";
  const approx = php => `≈ ${CUR.fmt(php)}`;
  const priceHtml = php => inPhp() ? peso(php) : `${approx(php)}<small>${peso(php)}</small>`;
  const codeOf = (p, v, s) => `${p.code}-${v === "framed" ? "FR" : "PR"}-${s.toUpperCase()}`;
  const detail = (p, v, s) => v === "framed"
    ? `<b>Framed poster</b><br>${s.toUpperCase()} print, ${DIM[s]} in<br>Frame ${FRAME[s]} in`
    : `<b>Print only</b><br>${s.toUpperCase()} print, ${DIM[s]} in<br>Ships rolled in a tube`;

  /* ---- order modal ---- */
  const root = $("#prod"), form = $("#order-form"), sum = $("#order-summary");
  let order = null;
  const qty = $("#o-qty"), totalEl = $("#o-total"), payInfo = $("#pay-info");
  const getQty = () => Math.min(20, Math.max(1, parseInt(qty.value, 10) || 1));
  const curWarn = $("#o-cur-note");
  const totalHtml = php => inPhp() ? peso(php) : `${peso(php)} <small>(${approx(php)})</small>`;
  const updateTotal = () => {
    totalEl.innerHTML = order ? totalHtml(order.price * getQty()) : "";
    curWarn.hidden = inPhp();
    if (!inPhp()) curWarn.textContent = `Prices are charged in Philippine pesos (₱). The ${CUR.code()} amount is only an estimate, and I'll confirm the final amount by email.`;
  };
  $("#q-minus").onclick = () => { qty.value = Math.max(1, getQty() - 1); updateTotal(); };
  $("#q-plus").onclick = () => { qty.value = Math.min(20, getQty() + 1); updateTotal(); };
  qty.addEventListener("input", updateTotal);
  qty.addEventListener("blur", () => { qty.value = getQty(); updateTotal(); });
  const PAY = SITE.payment || {};
  const method = () => (form.querySelector("input[name=payment_method]:checked") || {}).value || "E-wallet";
  const copyBtn = v => `<button type="button" class="copy" data-copy="${esc(v)}" aria-label="Copy ${esc(v)}">Copy</button>`;
  /* Banks you receive money in (js/config.js): payment.banks = [{bank,name,number}, …]; the old single payment.bank still works. */
  const COMMON_BANKS = ["BDO", "BPI", "Metrobank", "GoTyme", "UnionBank", "Other bank"];
  const myBanks = () => (Array.isArray(PAY.banks) && PAY.banks.length ? PAY.banks : PAY.bank ? [PAY.bank] : []).filter(b => b && b.number);
  const bankSel = $("#o-bank"), bankBox = $("#bank-pick"), bankLabel = $("#o-bank-label");
  const walletSel = $("#o-wallet"), walletBox = $("#wallet-pick");
  const walletName = () => (walletSel.value === "Maya" ? "Maya" : "GCash");
  const bankName = () => (bankSel.value || "").trim();
  function setupBanks() {
    const mine = myBanks();
    bankSel.innerHTML = (mine.length ? mine.map(b => b.bank || "Bank") : COMMON_BANKS).map(n => `<option>${esc(n)}</option>`).join("");
    bankLabel.textContent = mine.length ? "Send to this bank" : "Which bank will you use?";
    bankBox.hidden = method() !== "Bank transfer" || (mine.length === 1);
  }
  /* returns [[label, value], …] or null when you haven't filled in that method in js/config.js */
  function payRows(m) {
    if (m === "Bank transfer") {
      const mine = myBanks(); if (!mine.length) return null;
      const c = mine.find(b => (b.bank || "Bank") === bankName()) || mine[0];
      return [["Bank", c.bank], ["Account name", c.name], ["Account number", c.number]].filter(r => r[1]);
    }
    if (m === "E-wallet") {
      const n = walletName(), c = n === "Maya" ? PAY.maya : PAY.gcash; if (!c || !c.number) return null;
      return [["Account name", c.name], [n + " number", c.number]].filter(r => r[1]);
    }
    const c = m === "GCash" ? PAY.gcash : PAY.maya; if (!c || !c.number) return null;
    return [["Account name", c.name], [m + " number", c.number]].filter(r => r[1]);
  }
  function payHtml(m) {
    const rows = payRows(m);
    return rows
      ? `<b>${esc(m === "E-wallet" ? walletName() : m)} details</b><dl class="pay-rows">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${/number/i.test(k) ? copyBtn(v) : ""}</dd></div>`).join("")}</dl>`
      : `<b>${esc(m === "E-wallet" ? walletName() : m)}${m === "Bank transfer" && bankName() ? " · " + esc(bankName()) : ""}</b><br><small>I'll send my ${esc(m === "E-wallet" ? walletName() : m === "Bank transfer" && bankName() ? bankName() : m)} account details by email once I confirm availability and shipping. Please don't pay before then.</small>`;
  }
  function showPay() {
    setupBankVisibility();
    payInfo.innerHTML = payHtml(method()) + (payRows(method()) ? `<small>Send your payment after I confirm availability, then reply with your order reference and the receipt.</small>` : "");
  }
  function setupBankVisibility() { walletBox.hidden = method() !== "E-wallet"; bankBox.hidden = method() !== "Bank transfer" || myBanks().length === 1; }
  setupBanks();
  bankSel.addEventListener("change", showPay); walletSel.addEventListener("change", showPay);
  const newRef = () => {
    const d = new Date(), pad = n => String(n).padStart(2, "0"), A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const rnd = new Uint32Array(6); (window.crypto || window.msCrypto).getRandomValues(rnd);
    let r = ""; for (let i = 0; i < 6; i++) r += A[rnd[i] % A.length];
    return `SBC-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${r}`;
  };
  const done = $("#order-done"), title = $("#order-title"), subEl = $("#order-sub");
  const copyText = async v => { try { await navigator.clipboard.writeText(v); toast("Copied."); } catch (e) { toast("Select the text and copy it manually."); } };
  document.addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (b) copyText(b.dataset.copy); });
  form.addEventListener("change", e => { if (e.target.name === "payment_method") showPay(); });

  /* ---- the product page: picture + views left, options right, then the order form (step 2) ---- */
  const q = new URLSearchParams(location.search);
  const FORMATS = [["framed", "Framed poster"], ["print", "Print only"]], SIZE_KEYS = ["a5", "a4", "a3", "a2"];
  const titleEl = title, optsEl = $("#pdp-options"), backBtn = $("#pdp-back"), moreBox = $("#pdp-more"), nextBtn = $("#pdp-next");
  let sel = null, step = 1, shown = "";
  const type = q.get("type"), isArt = type === "original" || type === "print";
  const found = isArt ? arts.find(x => x.code === q.get("code") && x.kind === type) : products.find(x => x.code === q.get("code"));
  const artSizes = p => SIZE_KEYS.filter(k => Number(p["print_" + k]) > 0);
  const artFrom = p => p.kind === "original" ? Number(p.price) : Math.min(...artSizes(p).map(k => Number(p["print_" + k])));
  const artHref = (x, s) => `product.html?type=${x.kind}&code=${encodeURIComponent(x.code)}${x.kind === "print" && artSizes(x).includes(s) ? "&s=" + s : ""}`;
  if (!found) {
    document.title = "Not found — The Sketchbook Chronicles";
    $("#prod").innerHTML = `<div class="pdp-missing"><h1>I couldn't find that piece</h1><p>It may have been renamed or removed.</p><a class="btn" href="shop.html">Back to the shop</a></div>`;
    return;
  }
  sel = isArt
    ? { p: found, v: type, s: artSizes(found).includes(q.get("s")) ? q.get("s") : artSizes(found).includes("a4") ? "a4" : (artSizes(found)[0] || "a4") }
    : { p: found, v: FORMATS.some(f => f[0] === q.get("v")) ? q.get("v") : "framed", s: SIZE_KEYS.includes(q.get("s")) ? q.get("s") : "a4" };
  const pill = (attr, val, label, on) => `<button type="button" class="pill${on ? " on" : ""}" role="radio" aria-checked="${on}" data-${attr}="${esc(val)}">${label}</button>`;
  const fromPrice = p => Math.min(...["print_a5", "print_a4", "print_a3", "print_a2"].map(k => Number(p[k])));
  function syncOrder() {
    const { p, v, s: sz } = sel;
    order = isArt
      ? { product_code: v === "original" ? `${p.code}-OR` : `${p.code}-AP-${sz.toUpperCase()}`, product_name: p.name, variant: v === "original" ? "Original piece" : "Art print", size: v === "original" ? (p.size_label || "Original") : sz.toUpperCase(), price: price(p, v, sz) }
      : { product_code: codeOf(p, v, sz), product_name: p.name, variant: v === "framed" ? "Framed poster" : "Print only", size: sz.toUpperCase(), price: price(p, v, sz) };
  }
  function sumHtml() {
    const n = getQty();
    return `<b>${esc(order.product_name)}</b><br>${esc(order.variant)} · ${esc(order.size)} × ${n}<br>Code: ${esc(order.product_code)}<br>Price each: <b>${peso(order.price)}</b>${inPhp() ? "" : ` <small>(${approx(order.price)})</small>`}<br>Total: <b>${peso(order.price * n)}</b> <small>(shipping quoted by email)</small>`;
  }
  function renderPdp() {
    if (!done.hidden) return;
    const { p, v, s: sz } = sel; syncOrder();
    if (shown !== p.code) {
      $("#pdp-stage").innerHTML = `<img id="pdp-img" src="${esc(p.image_url)}" alt="${esc(p.name)}${isArt ? "" : " poster"}" width="600" height="800" decoding="async">`;
      shown = p.code;
      document.title = `${p.name}${isArt ? "" : " poster"} — The Sketchbook Chronicles`;
    }
    $("#pdp-stage").classList.toggle("is-framed", v === "framed");
    titleEl.textContent = p.name;
    $("#pdp-price").innerHTML = priceHtml(order.price);
    const soldOut = isArt && v === "original" && p.sold;
    $("#pdp-format").parentElement.hidden = isArt;
    $("#pdp-size").parentElement.hidden = isArt && v === "original";
    $("#pdp-format").innerHTML = FORMATS.map(([k, l]) => pill("v", k, l, v === k)).join("");
    $("#pdp-size").innerHTML = (isArt ? artSizes(p) : SIZE_KEYS).map(k => pill("s", k, `${k.toUpperCase()}<small>${DIM[k]} in</small>`, sz === k)).join("");
    $("#pdp-thumbs").innerHTML = isArt ? "" : FORMATS.map(([k, l]) => `<button type="button" class="thumb${v === k ? " on" : ""}" role="radio" aria-checked="${v === k}" aria-label="${esc(l)} view" data-v="${k}"><span class="pdp-img${k === "framed" ? " is-framed" : ""}"><img src="${esc(p.image_url)}" alt="" width="120" height="160" loading="lazy" decoding="async"></span><small>${esc(l)}</small></button>`).join("");
    $("#pdp-desc").innerHTML = `<p>${isArt ? (v === "original" ? `<b>Original piece</b>, one of a kind${p.medium ? "<br>" + esc(p.medium) : ""}${p.size_label ? "<br>" + esc(p.size_label) : ""}${soldOut ? "<br><b>Sold</b>" : ""}` : `<b>Art print</b>, ${sz.toUpperCase()} print, ${DIM[sz]} in${p.medium ? "<br>From my original: " + esc(p.medium) : ""}<br>Ships rolled in a tube`) : detail(p, v, sz)}</p><p>Code: <b>${esc(order.product_code)}</b></p><p>Shipping is quoted by email once I confirm your address. See the <a href="shipping-policy.html" target="_blank" rel="noopener">Shipping Policy</a>.</p>`;
    updateTotal();
    const one = isArt && v === "original";
    $("#q-minus").parentElement.hidden = one; $("#qty-label").hidden = one; if (one) qty.value = 1;
    nextBtn.disabled = soldOut; nextBtn.textContent = soldOut ? "Sold" : "Order now";
    if (step === 1) subEl.textContent = one ? "One of a kind. I'll confirm it's still available, then shipping and payment by email." : "Made to order. I'll confirm availability, shipping and payment by email.";
    if (step === 2) sum.innerHTML = sumHtml();
    moreBox.hidden = step === 2;
    $("#pdp-more-row").innerHTML = (isArt ? arts.filter(x => x.kind === v && !x.sold) : products).filter(x => x.code !== p.code).slice(0, 4).map(x => { const fp = isArt ? artFrom(x) : fromPrice(x); return `<a class="more-card" href="${isArt ? artHref(x, sz) : `product.html?code=${encodeURIComponent(x.code)}&v=${v}&s=${sz}`}"><span class="mc-pic"><img src="${esc(x.image_url)}" alt="" width="300" height="400" decoding="async"></span><b>${esc(x.name)}</b><small>${isArt && x.kind === "original" ? "" : "From "}${inPhp() ? peso(fp) : approx(fp)}</small></a>`; }).join("");
    try { history.replaceState(null, "", isArt ? `?type=${v}&code=${encodeURIComponent(p.code)}${v === "print" ? "&s=" + sz : ""}` : `?code=${encodeURIComponent(p.code)}&v=${v}&s=${sz}`); } catch (e) { /* ignore */ }
  }
  function goStep(n) {
    step = n; syncOrder();
    optsEl.hidden = n === 2; form.hidden = n === 1; sum.hidden = n === 1; backBtn.hidden = n === 1; subEl.hidden = n === 2; moreBox.hidden = n === 2;
    if (n === 2) { sum.innerHTML = sumHtml(); showPay(); setTimeout(() => form.customer_name.focus({ preventScroll: true }), 30); }
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  nextBtn.addEventListener("click", () => goStep(2));
  backBtn.addEventListener("click", () => goStep(1));
  root.addEventListener("click", e => {
    const t = e.target.closest(".pill, .thumb"); if (!t) return;
    if (t.dataset.v) sel.v = t.dataset.v; else if (t.dataset.s) sel.s = t.dataset.s;
    renderPdp();
  });
  addEventListener("sbc:cur", () => { updateTotal(); showPay(); renderPdp(); });
  qty.value = 1; form.hidden = true; sum.hidden = true; done.hidden = true;
  renderPdp(); setupBanks(); showPay();
  CUR.refresh().then(ok => { if (ok) renderPdp(); });

  let sending = false;   // blocks double-submit (double tap = duplicate order)
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (isBot(form)) { form.reset(); return toast("Order received!"); }
    let ok = true;
    $$(".field", form).forEach(f => {
      const i = $("input,textarea", f); if (!i) return;
      const bad = i.required && !i.value.trim() || (i.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value.trim()));
      f.classList.toggle("bad", bad); if (bad) ok = false;
    });
    if (!ok || sending) return;
    sending = true;
    const ref = newRef(), note = form.note.value.trim();
    const bank = method() === "Bank transfer" ? bankName() : method() === "E-wallet" ? walletName() : "";
    const tags = [bank && `${method() === "E-wallet" ? "E-wallet" : "Bank"}: ${bank}`, !inPhp() && `Currency: ${approx(order.price * getQty())} (estimate)`].filter(Boolean).map(t => `[${t}]`).join(" ");
    const row = Object.assign({}, order, { customer_name: form.customer_name.value.trim(), email: form.email.value.trim(), phone: form.phone.value.trim(), note: `[${ref}]${tags ? " " + tags : ""}${note ? " " + note : ""}`.slice(0, 2000), quantity: getQty(), total: order.price * getQty(), payment_method: method() });
    const btn = $("button[type=submit]", form); btn.disabled = true;
    const r = await DB.insert("orders", row); btn.disabled = false; sending = false;
    if (!r.ok) return toast(r.reason === "slow-down" ? sendMsg(r) : "Could not save your order. Please email me directly.");
    const body = `Hi Miguel,\n\nI'd like to order:\nOrder reference: ${ref}\n${order.product_name}\n${order.variant} · ${order.size}\nCode: ${order.product_code}\nPrice each: ${peso(order.price)}\nQuantity: ${row.quantity}\nTotal: ${peso(row.total)} (shipping to be quoted)\nPayment method: ${row.payment_method}${bank ? " (" + bank + ")" : ""}\n${inPhp() ? "" : `Preferred currency: ${CUR.code()} (${approx(row.total)}, estimate)\n`}\nName: ${row.customer_name}\nEmail: ${row.email}\nPhone: ${row.phone || "-"}\nNotes: ${note || "-"}\n\nThank you!`;
    const mail = `mailto:${SITE.email}?subject=${encodeURIComponent("Order " + ref + " · " + order.product_code)}&body=${encodeURIComponent(body)}`;
    const saved = r.mode === "database";
    title.textContent = saved ? "Order received" : "One more step"; subEl.hidden = true; sum.hidden = true; form.hidden = true; optsEl.hidden = true; backBtn.hidden = true; moreBox.hidden = true; $("#pdp-price").hidden = true;
    done.innerHTML = `<div class="ref"><small>Your order reference</small><b>${esc(ref)}</b>${copyBtn(ref)}</div>
      <p class="od-line"><b>${esc(order.product_name)}</b> · ${esc(order.variant)} · ${esc(order.size)} × ${row.quantity}<br>Total <b>${peso(row.total)}</b>${inPhp() ? "" : ` <small>(${approx(row.total)})</small>`} <small>(shipping quoted by email)</small></p>
      <ol class="od-steps">
        <li>${saved ? "Tap <b>Send order email</b> so I get your details right away." : "Tap <b>Send order email</b>. This is what delivers your order to me."}</li>
        <li>${payRows(row.payment_method) ? "I'll reply to confirm availability and shipping." : `I'll reply to confirm availability and shipping, and send my <b>${esc(bank || row.payment_method)}</b> account details.`}</li>
        <li>${`Then pay by <b>${esc(row.payment_method)}${bank ? " · " + esc(bank) : ""}</b>${inPhp() ? "" : " in Philippine pesos"} and reply with your reference <b>${esc(ref)}</b> and the receipt.`}</li>
      </ol>
      <div class="pay-info">${payHtml(row.payment_method)}</div>
      <p class="od-warn"><small><b>Stay safe:</b> ${`only pay to the account details I send you from <b>${esc(SITE.email)}</b>. I will never ask you to pay anyone else or through a link.`} The final amount is confirmed by me before you pay. Never share your OTP or PIN. <a href="terms-of-service.html#scams" target="_blank" rel="noopener">How to avoid scams</a></small></p>
      <a class="btn block" href="${mail}">Send order email</a>
      <a class="btn ghost block" href="shop.html" style="margin-top:10px">Back to the shop</a>`;
    done.hidden = false; form.reset(); toast(saved ? "Order received!" : "Please send the order email to finish.");
  });
})();
