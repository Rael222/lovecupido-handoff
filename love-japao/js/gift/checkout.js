/* Love Cupido · checkout.html
   ============================================================================================
   MODO DEMONSTRAÇÃO
   - Nenhum provedor de pagamento está ligado e esta página não faz NENHUMA chamada de rede.
   - "Pagar" / "Simular pagamento" só simulam a aprovação e mostram a tela de entrega.
   - Dados de cartão nunca são guardados: os campos não são salvos em localStorage/sessionStorage,
     não entram no pedido e são apagados da tela ao concluir. O pedido guarda só plano, valores,
     método, parcelas e e-mail (LCGiftStore.saveOrder).
   - Para ligar um provedor real, troque somente pay() abaixo (tokenização no front pelo SDK do
     provedor + confirmação no servidor). Preços, planos e cupons vêm de js/gift/plans.js.
   - Painel admin: o pedido também é registrado em js/gift/db.js (LCDB.orders.record) para aparecer em
     admin.html — Pix gerado = "pendente", aprovado = "pago". Sem dados de cartão; o nome do cliente é o
     nome de quem dá o presente (digitado no editor), porque esta página não pede nome.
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
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">まだギフトがありません</h1><p class="cr-lead">まずはギフトを作りましょう。お支払いは、仕上がりを確認してからで大丈夫です。</p><a class="btn btn--primary" href="criar.html">ギフトを作る ${icon('arrow')}</a></section>`;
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
      else { const cp = PL.coupons[state.coupon]; disc = cp.pct ? Math.round(base * cp.pct / 100) : Math.min(base - 1, cp.off || 0); }
    }
    return { base, old, disc, total: Math.max(0, Math.round(base - disc)) }; // 円: 小数なし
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
      <p class="cr-kicker">${icon('heart')} 最後のステップ</p>
      <h1 class="cr-title" tabindex="-1"><em>${esc(cfg.couple.to || 'おふたり')}</em>${cfg.couple.to ? 'さん' : ''}へのギフト、<wbr>公開期間を選んでください</h1>
      ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} まだ仕上がっていない項目があります：${esc(v.errors.map((e) => e.msg).join(' · '))} <a class="cr-linkbtn" href="criar.html?d=${encodeURIComponent(draft.id)}">編集に戻る</a></div>`}

      <section class="co-block" aria-labelledby="co-h-plan">
        <h2 id="co-h-plan" class="co-h"><span>1</span> プラン</h2>
        <div class="co-plans" role="radiogroup" aria-labelledby="co-h-plan">
          ${PL.plans.map((p) => `<button type="button" role="radio" class="co-plan${p.featured ? ' co-plan--featured' : ''}" data-plan="${p.id}" aria-checked="${p.id === state.plan}">
            ${p.featured ? `<span class="co-plan__flag">${icon('heart')} ${esc(p.kicker)}</span>` : `<span class="co-plan__kicker">${esc(p.kicker)}</span>`}
            <span class="co-plan__top"><span class="co-plan__ic">${icon(PIC[p.icon])}</span><span class="co-plan__name">${esc(p.name)}</span><span class="co-plan__radio">${icon('check')}</span></span>
            <span class="co-plan__desc">${esc(p.desc)}</span>
            <span class="co-plan__specs">${p.specs.map(([a, b]) => `<span><small>${esc(a)}</small>${esc(b)}</span>`).join('')}</span>
            ${p.extra ? `<span class="co-plan__extra">${icon('download')} ${esc(p.extra)}</span>` : ''}
            <span class="co-plan__price">${p.old && p.old[product] > p.price[product] ? `<s>${money(p.old[product])}</s>` : ''}<b>${money(p.price[product])}</b><small>（税込）買い切り</small></span>
          </button>`).join('')}
        </div>
        <p class="cr-help" data-planwarn></p>
      </section>

      <section class="co-block co-sum-mobile" aria-label="ご注文内容"></section>

      <section class="co-block" aria-labelledby="co-h-mail">
        <h2 id="co-h-mail" class="co-h"><span>2</span> リンクのお届け先</h2>
        <label class="cr-field"><span class="cr-field__label">メールアドレス</span><input type="email" autocomplete="email" inputmode="email" data-k="email" placeholder="you@example.jp" maxlength="120"></label>
        <p class="cr-help">ギフトのリンクとQRコードをこちらにお送りします。会員登録やパスワードは不要です。${esc(cfg.couple.to ? cfg.couple.to + 'さん' : '受け取る方')}には何も届きません。お渡しするのは、あなたご自身です。</p>
      </section>

      <section class="co-block" aria-labelledby="co-h-pay">
        <h2 id="co-h-pay" class="co-h"><span>3</span> お支払い方法</h2>
        <div class="co-tabs" role="tablist" aria-labelledby="co-h-pay">
          <button type="button" role="tab" id="tab-pix" aria-controls="pane-pix" aria-selected="true" data-method="pix">${icon('pix')}<span><b>QRコード・コンビニ払い</b><small>PayPay／コンビニ払い（デモ・表示のみ）</small></span></button>
          <button type="button" role="tab" id="tab-card" aria-controls="pane-card" aria-selected="false" tabindex="-1" data-method="card">${icon('card')}<span><b>クレジットカード</b><small>${PL.installments.max > 1 ? `最大${PL.installments.max}回まで分割可` : 'VISA・Mastercard・JCB・AMEX／一括払い'}</small></span></button>
        </div>
        <div class="co-pane" role="tabpanel" id="pane-pix" aria-labelledby="tab-pix">
          <p class="co-demo-note">デモ画面です。実際の決済は行われません。</p>
          <div data-pix>
            <ol class="co-howto"><li><b>QRコードを表示</b>を押します。</li><li>PayPayアプリでQRコードを読み取ってお支払いください。</li><li>お支払いが完了すると、すぐにギフトが届けられる状態になります。</li></ol>
          </div>
        </div>
        <div class="co-pane" role="tabpanel" id="pane-card" aria-labelledby="tab-card" hidden>
          <div class="co-card">
            <p class="cr-help">カード情報を入力せずに、決済の流れをお試しいただけます。</p>
            <label class="cr-field"${PL.installments.max > 1 ? '' : ' hidden'}><span class="cr-field__label">お支払い回数</span><select data-k="inst"></select></label>
          </div>
        </div>
      </section>
      <ul class="co-trust">
        <li>${icon('shield')} ${esc(PL.guarantee)}</li><li>${icon('bolt')} リンクとQRコードはすぐに発行</li><li>${icon('heart')} 買い切りで、月額料金はかかりません</li>
      </ul>
      ${PL.settings && PL.settings.checkoutNote ? `<p class="cr-help co-note">${esc(PL.settings.checkoutNote)}</p>` : ''}
      ${PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
    </div>
    <aside class="co-side" aria-label="ご注文内容"><div class="co-summary" data-summary></div></aside>
  </div>`;
  cta.hidden = false;

  /* ---------------- resumo */
  function summaryHTML() {
    const t = totals(), p = planObj();
    return `<div class="co-ticket">
      <p class="cr-card__kicker">${icon('gift')} ご注文内容 · ${orderId}</p>
      <div class="co-ticket__gift"><span class="co-ticket__cover" data-cover></span>
        <div><b>${esc(PL.products[product].name)}</b><span>${esc(cfg.couple.from)} から ${esc(cfg.couple.to)} へ</span><span>写真 ${cfg.photos.length}枚 · ${esc(P.sub)}</span></div></div>
      <dl class="co-lines">
        <div><dt>${esc(p.name)}プラン</dt><dd>${money(t.base)}</dd></div>
        ${t.old > t.base ? `<div class="co-lines__save"><dt>通常価格からの割引</dt><dd>${money(t.old - t.base)}</dd></div>` : ''}
        ${t.disc ? `<div class="co-lines__save"><dt>クーポン ${esc(state.coupon)}</dt><dd>− ${money(t.disc)}</dd></div>` : ''}
      </dl>
      <div class="co-coupon">
        ${state.coupon ? `<p class="co-coupon__ok">${icon('tag')} ${esc(PL.coupons[state.coupon].label)} <button type="button" class="cr-linkbtn" data-coupon-rm>取り消す</button></p>`
          : `<details${state.couponOpen ? ' open' : ''}><summary>${icon('tag')} クーポンをお持ちの方</summary><div class="co-coupon__row"><input class="cr-input" type="text" data-coupon placeholder="クーポンコード" maxlength="20" autocapitalize="characters" aria-label="クーポンコード"><button type="button" class="btn btn--ghost" data-coupon-apply>適用</button></div><p class="cr-field__err" data-coupon-err role="status"></p></details>`}
      </div>
      <div class="co-total"><span>合計（税込）</span><b data-total>${money(t.total)}</b></div>
      <p class="cr-help">買い切り · ${state.method === 'card' ? (state.installments > 1 ? `カード ${state.installments}回払い` : 'クレジットカード（一括払い）') : 'PayPay（QRコード払い）'}</p>
    </div>`;
  }
  async function paintSummary() {
    if (!$('[data-summary]')) return;   // já na tela de entrega (o listener de matchMedia continua vivo)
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
    if (!code) { err.textContent = 'クーポンコードを入力してください。'; return; }
    if (PL.validateCoupon) { const r = PL.validateCoupon(code, { product, base: planObj().price[product] }); if (!r.ok) { err.textContent = r.error; return; } }
    else if (!PL.coupons[code]) { err.textContent = 'クーポンが無効か、有効期限が切れています。'; return; }
    state.coupon = code; paintSummary(); paintInst(); update(); U.announce(`クーポン ${code} を適用しました。`);
  }

  /* ---------------- plano */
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

  /* ---------------- e-mail */
  const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  $('[data-k=email]').addEventListener('input', (e) => { markStarted(); state.email = e.target.value.trim(); e.target.closest('.cr-field').classList.remove('is-invalid'); update(); });

  /* ---------------- abas Pix / Cartão */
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
    sel.innerHTML = opts.map((o) => `<option value="${o.n}"${o.n === state.installments ? ' selected' : ''}>${o.n === 1 ? `一括払い ${money(o.total)}` : `${o.n}回払い（各回 ${money(o.parc)}）${o.juros ? `・総額 ${money(o.total)}` : '・手数料なし'}`}</option>`).join('');
  }
  $('[data-k=inst]').addEventListener('change', (e) => { state.installments = +e.target.value; paintSummary(); update(); });

  /* ---------------- botão pagar */
  function missing() {
    if (!v.ok) return 'お支払いの前に、エディターでギフトを仕上げてください。';
    if (!emailOk(state.email)) return state.email ? 'メールアドレスをご確認ください。' : 'メールアドレスを入力してください。';
    return '';
  }
  function update() {
    const t = totals(), miss = missing();
    const label = state.method === 'pix' ? (state.pixCode ? `支払い完了をシミュレーション` : `QRコードを表示 · ${money(t.total)}`)
      : 'カード決済を試す';
    $('span', payBtn).textContent = state.busy ? '処理しています…' : label;
    payBtn.setAttribute('aria-disabled', miss || state.busy ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = miss || (state.method === 'pix' && state.pixCode ? 'デモ版のため、実際のお支払いは発生しません。' : `合計 ${money(t.total)}（税込）· 買い切り`);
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

  /* Pix de demonstração: o texto do QR não é um BR Code e não pode ser pago em banco nenhum. */
  let pixTimer;
  function showPix() {
    const t = totals();
    state.pixCode = `LOVECUPIDO-DEMO|order=${orderId}|amount=JPY${Math.round(t.total)}|this is not a real PayPay code`;
    const end = Date.now() + PL.pix.expiresMin * 6e4;
    $('[data-pix]').innerHTML = `<div class="co-pix">
      <div class="co-pix__qr">${Q.toSVG(state.pixCode, { ecl: 'M', title: 'デモ用のPayPay QRコード' })}</div>
      <div class="co-pix__info"><p class="co-pix__amount">${money(t.total)}</p><p class="cr-help">有効期限まで <b data-pix-left>${PL.pix.expiresMin}:00</b></p>
        <label class="cr-field"><span class="cr-field__label">お支払いコード（デモ）</span><input class="cr-input" readonly value="${esc(state.pixCode)}" data-pix-code></label>
        <button type="button" class="btn btn--ghost" data-pix-copy>${icon('copy')} コードをコピー</button>
        ${PL.pix.keyText ? `<p class="cr-help">お支払い先：<b>${esc(PL.pix.keyText)}</b></p>` : ''}
        <p class="co-demo-note">${icon('bolt')} デモモード：このQRコードは本物のPayPayコードではありません。下のボタンで支払い完了をシミュレーションできます。</p></div></div>`;
    $('[data-pix-copy]').addEventListener('click', async () => { U.toast(await U.copy(state.pixCode) ? 'コードをコピーしました。' : 'コピーできませんでした。テキストを選択してコピーしてください。'); });
    clearInterval(pixTimer);
    pixTimer = setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); const el = $('[data-pix-left]'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 1000);
    update(); U.announce('PayPayのQRコードを表示しました。');
    recordOrder('pendente');
  }

  /* Registro do pedido para o painel admin (js/gift/db.js). Nunca recebe dados de cartão. */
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
      method: state.method, methodLabel: state.method === 'pix' ? 'PayPay（QRコード払い）' : (inst > 1 ? `クレジットカード（${inst}回払い）` : 'クレジットカード（一括払い）'),
      gift: { draftId: draft.id, slug: slug(), link: deliveryLink(), from: cfg.couple.from, to: cfg.couple.to },
      draftRef: { id: draft.id, name: S.draftName(cfg), photos: cfg.photos.length, updatedAt: draft.updatedAt },
      source: 'checkout', paymentMode: KW() ? 'kiwify' : 'demo', provider: KW() ? 'kiwify' : 'demo', demo: false,
      locale: (document.documentElement.lang || 'pt').slice(0, 2).toLowerCase(), currency: PL.currency,
      ...(KW() ? { method: 'pix', methodLabel: 'Kiwify' } : {}),
    }).catch((e) => console.warn('管理画面への注文登録に失敗しました:', e.message));
  }

  /* ÚNICO ponto a trocar quando houver provedor real. Aqui só simulamos a aprovação. */
  function pay() {
    state.busy = true; update(); payBtn.classList.add('is-busy');
    setTimeout(() => {
      const t = totals(), p = planObj();
      const link = deliveryLink();
      S.saveOrder({ id: orderId, draftId: draft.id, product, plan: p.id, total: t.total, coupon: state.coupon, email: state.email, method: state.method,
        installments: state.method === 'card' ? state.installments : 1, paidAt: new Date().toISOString(), link, demo: true });
      recordOrder('pago');
      // apaga os dados do cartão da memória e da tela
      Object.keys(card).forEach((k) => { card[k] = ''; }); $$('[data-card]').forEach((el) => { el.value = ''; });
      clearInterval(pixTimer);
      state.busy = false;
      delivered(link, p, t);
    }, 1300);
  }
  function deliveryLink() {
    // Demonstração: o link abre a prévia local. Em produção: PL.giftBase + slug permanente do presente.
    const page = product === 'both' ? `previa.html?d=${encodeURIComponent(draft.id)}` : `presente/rascunho.html?p=${product}&d=${encodeURIComponent(draft.id)}`;
    return new URL(page, ROOT).href;
  }
  const slug = () => {
    // 日本語の名前はローマ字にならないことがあるので、英数字が残らなければ下書きIDを使う
    const f = (s) => String(C.fold ? C.fold(s || '') : (s || '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const a = f(cfg.couple.from), b = f(cfg.couple.to);
    return a && b ? `${a}-and-${b}` : String(draft.id).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  };

  function delivered(link, p, t) {
    cta.hidden = true;
    const svg = Q.toSVG(link, { ecl: 'M', title: 'ギフトのQRコード', color: '#171412' });
    main.innerHTML = `<section class="co-done">
      <div class="co-done__check" aria-hidden="true">${icon('check')}</div>
      <p class="cr-kicker">${icon('heart')} ご注文 ${orderId} · お支払い完了（デモ）</p>
      <h1 class="cr-title" tabindex="-1"><em>${esc(cfg.couple.to)}</em>さんへのギフトが<wbr>できあがりました</h1>
      <p class="cr-lead">リンクとQRコードを <b>${esc(state.email)}</b> にお送りしました。LINEやメッセージでリンクを送っても、QRコードをカードに印刷して手渡しても。お好きな方法で届けてください。</p>
      <div class="co-done__grid">
        <div class="cr-card co-done__link">
          <p class="cr-card__kicker">${icon('share')} ギフトのリンク</p>
          <div class="co-linkbox"><input class="cr-input" readonly value="${esc(link)}" aria-label="ギフトのリンク" data-link><button type="button" class="btn btn--primary" data-copy>${icon('copy')} コピー</button></div>
          <div class="co-done__btns"><a class="btn btn--ghost" href="${esc(link)}" target="_blank" rel="opener">${icon('eye')} ギフトを開く</a>${navigator.share ? `<button type="button" class="btn btn--ghost" data-share>${icon('share')} 共有する</button>` : ''}</div>
          <p class="cr-help">公開サイトでは ${esc(PL.giftBase + slug())} というアドレスになります。このデモでは、このブラウザ内で仕上がりを表示します。</p>
          <div class="co-done__edit"><p class="cr-card__kicker">${icon('edit')} 編集について · ${esc(p.name)}プラン</p><p>${esc(p.editing)}</p>
            <a class="cr-linkbtn" href="criar.html?d=${encodeURIComponent(draft.id)}#pronto">今すぐ編集する</a></div>
        </div>
        <div class="cr-card co-done__qr">
          <p class="cr-card__kicker">${icon('qr')} QRコード</p>
          <div class="co-qr">${svg}</div>
          <button type="button" class="btn btn--ghost" data-dl>${icon('download')} QRコードを保存（SVG）</button>
          <p class="cr-help">外部サービスを使わず、この画面で作成しています。</p>
        </div>
      </div>
      ${PL.settings && PL.settings.successNote ? `<p class="cr-help co-note">${esc(PL.settings.successNote)}</p>` : ''}
      ${PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
      <dl class="co-lines co-done__order"><div><dt>${esc(PL.products[product].name)} · ${esc(p.name)}</dt><dd>${money(t.total)}</dd></div><div><dt>お支払い方法</dt><dd>${state.method === 'pix' ? 'PayPay（QRコード払い）' : (state.installments > 1 ? `クレジットカード（${state.installments}回払い）` : 'クレジットカード（一括払い）')}</dd></div></dl>
    </section>`;
    $('[data-copy]').addEventListener('click', async () => U.toast(await U.copy(link) ? 'リンクをコピーしました。' : 'コピーできませんでした。テキストを選択してコピーしてください。'));
    $('[data-dl]').addEventListener('click', () => U.download(new Blob([svg], { type: 'image/svg+xml' }), `lovecupido-qr-${slug()}.svg`));
    const sh = $('[data-share]'); if (sh) sh.addEventListener('click', () => navigator.share({ title: `${cfg.couple.to}さんへ、愛をこめて`, url: link }).catch(() => {}));
    $('.cr-title', main).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: U.reduceMotion() ? 'auto' : 'smooth' });
    U.announce('お支払いが完了しました。ギフトができあがりました。');
  }

  $('[data-planwarn]').textContent = planObj().warn || '';
  paintSummary(); paintInst(); update();
  $('.cr-title', main).focus({ preventScroll: true });
})();
