/* Love Cupido · checkout.html
   ============================================================================================
   DEMO MODE
   - No payment provider is connected and this page makes NO network calls.
   - "Pay" / "Simulate payment" only simulate an approval and show the delivery screen.
   - Card data is never stored: the fields are not saved to localStorage/sessionStorage,
     do not enter the order and are wiped from the screen when done. The order keeps only plan, amounts,
     method, installments and e-mail (LCGiftStore.saveOrder).
   - To connect a real provider, swap only pay() below (front-end tokenization via the provider's SDK
     + server-side confirmation). Prices, plans and coupons come from js/gift/plans.js.
   - Admin panel: the order is also recorded in js/gift/db.js (LCDB.orders.record) so it shows up in
     admin.html (internal method key 'pix' = Apple Pay / Google Pay demo QR) - generated = "pendente", approved = "pago". No card data; the customer name is the
     name of the person giving the gift (typed in the builder), because this page doesn't ask for a name.
   ============================================================================================ */
(function () {
  'use strict';
  const C = window.LCGiftConfig, S = window.LCGiftStore, U = window.LCGiftUI, Q = window.LCQR, PL = window.LCGiftPlans;
  const { $, $$, esc, icon, money } = U;
  const ROOT = new URL('./', location.href).href;
  const main = $('#main'), cta = $('#co-cta'), payBtn = $('#co-pay'), hint = $('#co-hint');
  const q = new URLSearchParams(location.search);
  const draft = q.get('d') ? S.get(q.get('d')) : S.current();
  const DB = window.LCDB || null;
  if (DB) { DB.track('view_checkout'); DB.notice(); }
  let started = false;
  const markStarted = () => { if (!started && DB) { started = true; DB.track('checkout_started'); } };

  if (!draft) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">There's no gift here yet</h1><p class="cr-lead">Build your gift first. You only pay after you've seen the preview.</p><a class="btn btn--primary" href="criar.html">Create a gift ${icon('arrow')}</a></section>`;
    return;
  }
  const cfg = draft.config;
  $('#co-back').href = 'criar.html?d=' + encodeURIComponent(draft.id) + '#pronto';
  const product = cfg.product in PL.products ? cfg.product : 'both';
  const state = {
    plan: PL.plans.some((p) => p.id === q.get('plano')) ? q.get('plano') : PL.defaultPlan,
    method: 'pix', coupon: null, email: '', pixCode: null, installments: 1, busy: false,
  };
  const orderId = 'LC-' + Date.now().toString(36).toUpperCase().slice(-6);
  const KW = () => window.LCPay && LCPay.active(product, state.plan);   // modo Kiwify ligado + link válido (senão: demonstração)
  const planObj = () => PL.plans.find((p) => p.id === state.plan);
  function totals() {
    const p = planObj(), base = p.price[product], old = p.old[product];
    let disc = 0;
    if (state.coupon) {
      if (PL.couponDiscount) disc = PL.couponDiscount(state.coupon, base);
      else { const cp = PL.coupons[state.coupon]; disc = cp.pct ? Math.round(base * cp.pct) / 100 : Math.min(base - 1, cp.off || 0); }
    }
    return { base, old, disc, total: Math.max(0, Math.round((base - disc) * 100) / 100) };
  }
  function installmentsOptions(total) {
    const I = PL.installments, out = [];
    for (let n = 1; n <= I.max; n++) {
      let parc = total / n, juros = false;
      if (n > I.interestFreeUpTo) { const r = I.monthlyRate; parc = total * r / (1 - Math.pow(1 + r, -n)); juros = true; }
      if (n > 1 && parc < I.minParcel) break;
      out.push({ n, parc, total: parc * n, juros });
    }
    return out;
  }

  const v = C.validate(cfg);
  const P = C.PRODUCTS[cfg.product];
  const PIC = { clock: 'clock', infinity: 'infinity', gift: 'gift' };

  main.innerHTML = `
  <div class="co-layout">
    <div class="co-steps">
      <p class="cr-kicker">${icon('heart')} Last step</p>
      <h1 class="cr-title" tabindex="-1">How long should <em>${esc(cfg.couple.to || 'your loved one')}</em>'s gift stay online?</h1>
      ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} Your gift still has a few things to finish: ${esc(v.errors.map((e) => e.msg).join(' · '))} <a class="cr-linkbtn" href="criar.html?d=${encodeURIComponent(draft.id)}">Fix them</a></div>`}

      <section class="co-block" aria-labelledby="co-h-plan">
        <h2 id="co-h-plan" class="co-h"><span>1</span> Plan</h2>
        <div class="co-plans" role="radiogroup" aria-labelledby="co-h-plan">
          ${PL.plans.map((p) => `<button type="button" role="radio" class="co-plan${p.featured ? ' co-plan--featured' : ''}" data-plan="${p.id}" aria-checked="${p.id === state.plan}">
            ${p.featured ? `<span class="co-plan__flag">${icon('heart')} ${esc(p.kicker)}</span>` : `<span class="co-plan__kicker">${esc(p.kicker)}</span>`}
            <span class="co-plan__top"><span class="co-plan__ic">${icon(PIC[p.icon])}</span><span class="co-plan__name">${esc(p.name)}</span><span class="co-plan__radio">${icon('check')}</span></span>
            <span class="co-plan__desc">${esc(p.desc)}</span>
            <span class="co-plan__specs">${p.specs.map(([a, b]) => `<span><small>${esc(a)}</small>${esc(b)}</span>`).join('')}</span>
            ${p.extra ? `<span class="co-plan__extra">${icon('download')} ${esc(p.extra)}</span>` : ''}
            <span class="co-plan__price">${p.old && p.old[product] > p.price[product] ? `<s>${money(p.old[product])}</s>` : ''}<b>${money(p.price[product])}</b><small>one-time payment</small></span>
          </button>`).join('')}
        </div>
        <p class="cr-help" data-planwarn></p>
      </section>

      <section class="co-block co-sum-mobile" aria-label="Order summary"></section>

      <section class="co-block" aria-labelledby="co-h-mail">
        <h2 id="co-h-mail" class="co-h"><span>2</span> Where should we send the link?</h2>
        <label class="cr-field"><span class="cr-field__label">Your email</span><input type="email" autocomplete="email" inputmode="email" data-k="email" placeholder="you@email.com" maxlength="120"></label>
        <p class="cr-help">The link and QR code arrive here. No account, no password. Nothing is sent to ${esc(cfg.couple.to || 'the person receiving it')}: you're the one who delivers it.</p>
      </section>

      <section class="co-block" aria-labelledby="co-h-pay">
        <h2 id="co-h-pay" class="co-h"><span>3</span> Payment</h2>
        <div class="co-tabs" role="tablist" aria-labelledby="co-h-pay">
          <button type="button" role="tab" id="tab-pix" aria-controls="pane-pix" aria-selected="true" data-method="pix">${icon('pix')}<span><b>Apple Pay / Google Pay</b><small>Quick pay - demo</small></span></button>
          <button type="button" role="tab" id="tab-card" aria-controls="pane-card" aria-selected="false" tabindex="-1" data-method="card">${icon('card')}<span><b>Card</b><small>${PL.installments.max > 1 ? `Credit or debit, up to ${PL.installments.max} installments` : 'Credit or debit card'}</small></span></button>
        </div>
        <div class="co-pane" role="tabpanel" id="pane-pix" aria-labelledby="tab-pix">
          <p class="co-demo-note">Demo checkout. No payment will be made.</p>
          <div data-pix>
            <ol class="co-howto"><li>Tap <b>Show payment QR</b>.</li><li>This is a demo: scan the QR code or copy the demo payment code. No real payment is made.</li><li>Your gift is ready as soon as the payment is approved.</li></ol>
          </div>
        </div>
        <div class="co-pane" role="tabpanel" id="pane-card" aria-labelledby="tab-card" hidden>
          <div class="co-card">
            <p class="cr-help">Try the card flow without entering any card details.</p>
            <label class="cr-field"${PL.installments.max > 1 ? '' : ' hidden'}><span class="cr-field__label">Installments</span><select data-k="inst"></select></label>
          </div>
        </div>
      </section>
      <ul class="co-trust">
        <li>${icon('shield')} ${esc(PL.guarantee)}</li><li>${icon('bolt')} Link and QR code right away</li><li>${icon('heart')} One-time payment, no subscription</li>
      </ul>
      ${PL.settings && PL.settings.checkoutNote ? `<p class="cr-help co-note">${esc(PL.settings.checkoutNote)}</p>` : ''}
      ${PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
    </div>
    <aside class="co-side" aria-label="Order summary"><div class="co-summary" data-summary></div></aside>
  </div>`;
  cta.hidden = false;

  /* ---------------- summary */
  function summaryHTML() {
    const t = totals(), p = planObj();
    return `<div class="co-ticket">
      <p class="cr-card__kicker">${icon('gift')} Your order · ${orderId}</p>
      <div class="co-ticket__gift"><span class="co-ticket__cover" data-cover></span>
        <div><b>${esc(PL.products[product].name)}</b><span>For ${esc(cfg.couple.to)}, from ${esc(cfg.couple.from)}</span><span>${cfg.photos.length} ${cfg.photos.length === 1 ? 'photo' : 'photos'} · ${esc(P.sub)}</span></div></div>
      <dl class="co-lines">
        <div><dt>${esc(PL.products[product].name)} - ${esc(p.name)}</dt><dd>${money(t.base)}</dd></div>
        ${t.old > t.base ? `<div class="co-lines__save"><dt>You save</dt><dd>${money(t.old - t.base)}</dd></div>` : ''}
        ${t.disc ? `<div class="co-lines__save"><dt>Coupon ${esc(state.coupon)}</dt><dd>− ${money(t.disc)}</dd></div>` : ''}
      </dl>
      <div class="co-coupon">
        ${state.coupon ? `<p class="co-coupon__ok">${icon('tag')} ${esc(PL.coupons[state.coupon].label)} <button type="button" class="cr-linkbtn" data-coupon-rm>remove</button></p>`
          : `<details${state.couponOpen ? ' open' : ''}><summary>${icon('tag')} Have a coupon?</summary><div class="co-coupon__row"><input class="cr-input" type="text" data-coupon placeholder="Code" maxlength="20" autocapitalize="characters" aria-label="Coupon code"><button type="button" class="btn btn--ghost" data-coupon-apply>Apply</button></div><p class="cr-field__err" data-coupon-err role="status"></p></details>`}
      </div>
      <div class="co-total"><span>Total</span><b data-total>${money(t.total)}</b></div>
      <p class="cr-help">One-time payment · ${state.method === 'card' && state.installments > 1 ? `${state.installments} card installments` : 'Apple Pay / Google Pay or card'}</p>
    </div>`;
  }
  async function paintSummary() {
    if (!$('[data-summary]')) return;   // already on the delivery screen (the matchMedia listener is still alive)
    const html = summaryHTML();
    const isMobile = matchMedia('(max-width: 959px)').matches;
    $('[data-summary]').innerHTML = isMobile ? '' : html;
    $('.co-sum-mobile').innerHTML = isMobile ? html : '';
    const cov = $('[data-cover]');
    if (cov && cfg.photos[0]) { const u = await S.resolveURL(cfg.photos[0], ROOT); cov.style.backgroundImage = `url("${u}")`; cov.style.backgroundPosition = `${cfg.photos[0].focus.x}% ${cfg.photos[0].focus.y}%`; }
  }
  matchMedia('(max-width: 959px)').addEventListener('change', paintSummary);
  main.addEventListener('click', (e) => {
    if (e.target.closest('[data-coupon-apply]')) applyCoupon();
    if (e.target.closest('[data-coupon-rm]')) { state.coupon = null; paintSummary(); paintInst(); update(); }
  });
  main.addEventListener('keydown', (e) => { if (e.target.matches('[data-coupon]') && e.key === 'Enter') { e.preventDefault(); applyCoupon(); } });
  main.addEventListener('toggle', (e) => { if (e.target.tagName === 'DETAILS') state.couponOpen = e.target.open; }, true);
  function applyCoupon() {
    const inp = $('[data-coupon]'), code = (inp.value || '').trim().toUpperCase(), err = $('[data-coupon-err]');
    if (!code) { err.textContent = 'Enter the code.'; return; }
    if (PL.validateCoupon) { const r = PL.validateCoupon(code, { product, base: planObj().price[product] }); if (!r.ok) { err.textContent = r.error; return; } }
    else if (!PL.coupons[code]) { err.textContent = 'Invalid or expired coupon.'; return; }
    state.coupon = code; paintSummary(); paintInst(); update(); U.announce(`Coupon ${code} applied.`);
  }

  /* ---------------- plan */
  $$('.co-plan').forEach((b, i, all) => {
    b.addEventListener('click', () => {
      state.plan = b.dataset.plan;
      all.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      const p = planObj();
      $('[data-planwarn]').textContent = p.warn || '';
      paintSummary(); paintInst(); update();
    });
    b.addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault(); const n = all[(i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); n.click();
    });
  });

  /* ---------------- email */
  const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  $('[data-k=email]').addEventListener('input', (e) => { markStarted(); state.email = e.target.value.trim(); e.target.closest('.cr-field').classList.remove('is-invalid'); update(); });

  /* ---------------- tabs: Apple Pay / Google Pay (internal key 'pix') and Card */
  const tabs = $$('[role=tab]');
  function selectTab(t) {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    state.method = t.dataset.method; paintSummary(); update();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); selectTab(n);
    });
  });

  function paintInst() {
    const sel = $('[data-k=inst]'), opts = installmentsOptions(totals().total);
    if (state.installments > opts.length) state.installments = 1;
    sel.innerHTML = opts.map((o) => `<option value="${o.n}"${o.n === state.installments ? ' selected' : ''}>${o.n === 1 ? `Pay in full · ${money(o.total)}` : `${o.n} payments of ${money(o.parc)}${o.juros ? ` (total ${money(o.total)})` : ', interest-free'}`}</option>`).join('');
  }
  $('[data-k=inst]').addEventListener('change', (e) => { state.installments = +e.target.value; paintSummary(); update(); });

  /* ---------------- pay button */
  function missing() {
    if (!v.ok) return 'Finish your gift in the builder before paying.';
    if (!emailOk(state.email)) return state.email ? 'Check your email address.' : 'Add your email.';
    return '';
  }
  function update() {
    const t = totals(), miss = missing();
    const label = state.method === 'pix' ? (state.pixCode ? `Simulate approved payment` : `Show payment QR · ${money(t.total)}`)
      : 'Simulate card payment';
    $('span', payBtn).textContent = state.busy ? 'Processing…' : label;
    payBtn.setAttribute('aria-disabled', miss || state.busy ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = miss || (state.method === 'pix' && state.pixCode ? 'Demo: no real payment is made.' : `Total ${money(t.total)} · one-time payment`);
    kwPaint();
  }
  payBtn.addEventListener('click', () => {
    if (state.busy) return;
    markStarted();
    if (KW()) { kwGo(); return; }
    const miss = missing();
    if (miss) {
      hint.textContent = miss; hint.classList.add('is-error');
      if (!emailOk(state.email)) { const f = $('[data-k=email]'); f.closest('.cr-field').classList.add('is-invalid'); f.focus(); }
      payBtn.classList.remove('cr-shake'); void payBtn.offsetWidth; payBtn.classList.add('cr-shake');
      return;
    }
    if (state.method === 'pix' && !state.pixCode) { showPix(); return; }
    pay();
  });

  /* Demo QR (internal key 'pix'): the QR text is not a real payment code and cannot be paid anywhere. */
  let pixTimer;
  function showPix() {
    const t = totals();
    state.pixCode = `LOVECUPIDO-DEMO|order=${orderId}|amount=USD ${t.total.toFixed(2)}|not a real payment`;
    const end = Date.now() + PL.pix.expiresMin * 6e4;
    $('[data-pix]').innerHTML = `<div class="co-pix">
      <div class="co-pix__qr">${Q.toSVG(state.pixCode, { ecl: 'M', title: 'Demo payment QR code' })}</div>
      <div class="co-pix__info"><p class="co-pix__amount">${money(t.total)}</p><p class="cr-help">Expires in <b data-pix-left>${PL.pix.expiresMin}:00</b></p>
        <label class="cr-field"><span class="cr-field__label">Demo payment code</span><input class="cr-input" readonly value="${esc(state.pixCode)}" data-pix-code></label>
        <button type="button" class="btn btn--ghost" data-pix-copy>${icon('copy')} Copy code</button>
        ${PL.pix.keyText ? `<p class="cr-help">Reference: <b>${esc(PL.pix.keyText)}</b></p>` : ''}
        <p class="co-demo-note">${icon('bolt')} This is a demo: no real payment is made. Use the button below to simulate an approved payment.</p></div></div>`;
    $('[data-pix-copy]').addEventListener('click', async () => { U.toast(await U.copy(state.pixCode) ? 'Code copied.' : 'Couldn\'t copy. Select the text instead.'); });
    clearInterval(pixTimer);
    pixTimer = setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); const el = $('[data-pix-left]'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 1000);
    update(); U.announce('Demo payment code generated.');
    recordOrder('pendente');
  }

  /* Order record for the admin panel (js/gift/db.js). Never receives card data. */
  /* ---------------- Kiwify (opcional, configurado no painel; padrão = demonstração). Ver js/gift/pay.js e KIWIFY.md */
  function kwPaint() {
    const on = !!KW();
    const blk = $('.co-block[aria-labelledby="co-h-pay"]'), badge = $('.co-demo');
    if (badge) badge.hidden = on;
    if (blk) {
      blk.hidden = on;
      let n = $('[data-kw-note]');
      if (on && !n) { n = document.createElement('p'); n.className = 'cr-help co-note'; n.setAttribute('data-kw-note', ''); n.textContent = LCPay.t('note'); blk.after(n); }
      if (n) n.hidden = !on;
    }
    if (!on) return;
    const m0 = state.method; state.method = 'pix'; const miss = missing(); state.method = m0;
    if (!state.busy) $('span', payBtn).textContent = LCPay.t('btn', money(totals().total));
    else $('span', payBtn).textContent = LCPay.t('busy');
    payBtn.setAttribute('aria-disabled', miss || state.busy ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = miss || LCPay.t('hint');
  }
  function kwGo() {
    const m0 = state.method; state.method = 'pix'; const miss = missing(); state.method = m0;
    if (miss) {
      hint.textContent = miss; hint.classList.add('is-error');
      if (!emailOk(state.email)) { const f = $('[data-k=email]'); if (f) { f.closest('.cr-field').classList.add('is-invalid'); f.focus(); } }
      payBtn.classList.remove('cr-shake'); void payBtn.offsetWidth; payBtn.classList.add('cr-shake');
      return;
    }
    const t = totals(), p = planObj();
    state.busy = true; payBtn.classList.add('is-busy');
    recordOrder('pendente');   // pedido "pendente" com a referência do rascunho; só o painel (manual/evento) marca como pago
    kwPaint();
    LCPay.go({ orderId, product, plan: p.id, name: cfg.couple.fromFull || cfg.couple.from || '', email: state.email, draftId: draft.id, total: t.total });
  }

  function recordOrder(status) {
    if (!DB) return;
    const t = totals(), p = planObj(), inst = state.method === 'card' ? state.installments : 1;
    const opt = inst > 1 ? installmentsOptions(t.total)[inst - 1] : null;
    const cp = state.coupon ? (PL.couponList || []).find((c) => c.code === state.coupon) : null;
    DB.orders.record({
      id: orderId, status, createdAt: new Date().toISOString(), paidAt: status === 'pago' ? new Date().toISOString() : null,
      customer: { name: cfg.couple.fromFull || cfg.couple.from || '', email: state.email },
      product, productName: PL.products[product].name, plan: p.id, planName: p.name,
      coupon: state.coupon ? { code: state.coupon, type: cp ? cp.type : (PL.coupons[state.coupon].pct ? 'pct' : 'fixed'), value: cp ? (cp.type === 'fixed' && PL.coupons[state.coupon] && PL.coupons[state.coupon].off != null ? PL.coupons[state.coupon].off : cp.value) : (PL.coupons[state.coupon].pct || PL.coupons[state.coupon].off), discount: t.disc } : null,
      totals: { base: t.base, old: t.old, discount: t.disc, total: t.total, installments: inst, charged: opt ? Math.round(opt.total * 100) / 100 : t.total },
      method: state.method, methodLabel: state.method === 'pix' ? 'Apple Pay / Google Pay (demo)' : `Card${inst > 1 ? ` (${inst} installments)` : ''}`,
      gift: { draftId: draft.id, slug: slug(), link: deliveryLink(), from: cfg.couple.from, to: cfg.couple.to },
      draftRef: { id: draft.id, name: S.draftName(cfg), photos: cfg.photos.length, updatedAt: draft.updatedAt },
      source: 'checkout', paymentMode: KW() ? 'kiwify' : 'demo', provider: KW() ? 'kiwify' : 'demo', demo: false,
      locale: (document.documentElement.lang || 'pt').slice(0, 2).toLowerCase(), currency: PL.currency,
      ...(KW() ? { method: 'pix', methodLabel: 'Kiwify' } : {}),
    }).catch((e) => console.warn('Order not recorded in the admin panel:', e.message));
  }

  /* The ONLY place to change once there is a real provider. Here we only simulate the approval. */
  function pay() {
    state.busy = true; update(); payBtn.classList.add('is-busy');
    setTimeout(() => {
      const t = totals(), p = planObj();
      const link = deliveryLink();
      S.saveOrder({ id: orderId, draftId: draft.id, product, plan: p.id, total: t.total, coupon: state.coupon, email: state.email, method: state.method,
        installments: state.method === 'card' ? state.installments : 1, paidAt: new Date().toISOString(), link, demo: true });
      recordOrder('pago');
      // wipe the card data from memory and from the screen
      Object.keys(card).forEach((k) => { card[k] = ''; }); $$('[data-card]').forEach((el) => { el.value = ''; });
      clearInterval(pixTimer);
      state.busy = false;
      delivered(link, p, t);
    }, 1300);
  }
  function deliveryLink() {
    // Demo: the link opens the local preview. In production: PL.giftBase + the gift's permanent slug.
    const page = product === 'both' ? `previa.html?d=${encodeURIComponent(draft.id)}` : `presente/rascunho.html?p=${product}&d=${encodeURIComponent(draft.id)}`;
    return new URL(page, ROOT).href;
  }
  const slug = () => `${C.fold(cfg.couple.from)}-and-${C.fold(cfg.couple.to)}`.replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-');

  function delivered(link, p, t) {
    cta.hidden = true;
    const svg = Q.toSVG(link, { ecl: 'M', title: 'Gift QR code', color: '#2A0E18' });
    main.innerHTML = `<section class="co-done">
      <div class="co-done__check" aria-hidden="true">${icon('check')}</div>
      <p class="cr-kicker">${icon('heart')} Order ${orderId} · approved (demo)</p>
      <h1 class="cr-title" tabindex="-1"><em>${esc(cfg.couple.to)}</em>'s gift is ready!</h1>
      <p class="cr-lead">We sent the link and QR code to <b>${esc(state.email)}</b>. Deliver it however you like: send the link by text, iMessage or WhatsApp, or print the QR code on a card.</p>
      <div class="co-done__grid">
        <div class="cr-card co-done__link">
          <p class="cr-card__kicker">${icon('share')} The gift link</p>
          <div class="co-linkbox"><input class="cr-input" readonly value="${esc(link)}" aria-label="Gift link" data-link><button type="button" class="btn btn--primary" data-copy>${icon('copy')} Copy</button></div>
          <div class="co-done__btns"><a class="btn btn--ghost" href="${esc(link)}" target="_blank" rel="opener">${icon('eye')} Open the gift</a>${navigator.share ? `<button type="button" class="btn btn--ghost" data-share>${icon('share')} Share</button>` : ''}</div>
          <p class="cr-help">On the live site, the address will be ${esc(PL.giftBase + slug())}. In this demo it opens the preview in this browser.</p>
          <div class="co-done__edit"><p class="cr-card__kicker">${icon('edit')} How to edit · ${esc(p.name)} plan</p><p>${esc(p.editing)}</p>
            <a class="cr-linkbtn" href="criar.html?d=${encodeURIComponent(draft.id)}#pronto">Edit now</a></div>
        </div>
        <div class="cr-card co-done__qr">
          <p class="cr-card__kicker">${icon('qr')} QR code</p>
          <div class="co-qr">${svg}</div>
          <button type="button" class="btn btn--ghost" data-dl>${icon('download')} Download QR code (SVG)</button>
          <p class="cr-help">Generated right here, with no outside service.</p>
        </div>
      </div>
      ${PL.settings && PL.settings.successNote ? `<p class="cr-help co-note">${esc(PL.settings.successNote)}</p>` : ''}
      ${PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
      <dl class="co-lines co-done__order"><div><dt>${esc(PL.products[product].name)} · ${esc(p.name)}</dt><dd>${money(t.total)}</dd></div><div><dt>Payment</dt><dd>${state.method === 'pix' ? 'Apple Pay / Google Pay (demo)' : `Card${state.installments > 1 ? ` (${state.installments} installments)` : ''}`}</dd></div></dl>
    </section>`;
    $('[data-copy]').addEventListener('click', async () => U.toast(await U.copy(link) ? 'Link copied.' : 'Couldn\'t copy. Select the text instead.'));
    $('[data-dl]').addEventListener('click', () => U.download(new Blob([svg], { type: 'image/svg+xml' }), `qr-gift-${slug()}.svg`));
    const sh = $('[data-share]'); if (sh) sh.addEventListener('click', () => navigator.share({ title: `For ${cfg.couple.to}, with love`, url: link }).catch(() => {}));
    $('.cr-title', main).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: U.reduceMotion() ? 'auto' : 'smooth' });
    U.announce('Payment approved. Your gift is ready.');
  }

  $('[data-planwarn]').textContent = planObj().warn || '';
  paintSummary(); paintInst(); update();
  $('.cr-title', main).focus({ preventScroll: true });
})();
