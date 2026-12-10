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
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">아직 만든 선물이 없어요</h1><p class="cr-lead">먼저 선물을 만들어 주세요. 결제는 미리보기를 확인한 뒤에 해요.</p><a class="btn btn--primary" href="criar.html">선물 만들기 ${icon('arrow')}</a></section>`;
    return;
  }
  const cfg = draft.config;
  $('#co-back').href = 'criar.html?d=' + encodeURIComponent(draft.id) + '#pronto';
  const product = cfg.product in PL.products ? cfg.product : 'retro';
  const state = {
    plan: PL.plans.some((p) => p.id === q.get('plano')) ? q.get('plano') : PL.defaultPlan,
    method: 'pix', easy: 'kakaopay', coupon: null, email: '', pixCode: null, installments: 1, busy: false,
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
  const P = C.PRODUCTS[cfg.product] || C.PRODUCTS.retro || Object.values(C.PRODUCTS)[0] || { sub: '' };
  // 'pix' 메서드 = 간편결제(데모). 같은 코드 경로를 쓰고 라벨만 한국식으로.
  const EASY = { kakaopay: '카카오페이', naverpay: '네이버페이', tosspay: '토스페이' };
  const easyName = () => EASY[state.easy] || '간편결제';
  const PIC = { clock: 'clock', infinity: 'infinity', gift: 'gift' };

  main.innerHTML = `
  <div class="co-layout">
    <div class="co-steps">
      <p class="cr-kicker">${icon('heart')} 마지막 단계</p>
      <h1 class="cr-title" tabindex="-1"><em>${esc(cfg.couple.to || '우리')}</em>의 선물, 얼마나 오래 간직할까요?</h1>
      ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} 아직 채우지 않은 항목이 있어요: ${esc(v.errors.map((e) => e.msg).join(' · '))} <a class="cr-linkbtn" href="criar.html?d=${encodeURIComponent(draft.id)}">채우러 가기</a></div>`}

      <section class="co-block" aria-labelledby="co-h-plan">
        <h2 id="co-h-plan" class="co-h"><span>1</span> 플랜</h2>
        <div class="co-plans" role="radiogroup" aria-labelledby="co-h-plan">
          ${PL.plans.map((p) => `<button type="button" role="radio" class="co-plan${p.featured ? ' co-plan--featured' : ''}" data-plan="${p.id}" aria-checked="${p.id === state.plan}">
            ${p.featured ? `<span class="co-plan__flag">${icon('heart')} ${esc(p.kicker)}</span>` : `<span class="co-plan__kicker">${esc(p.kicker)}</span>`}
            <span class="co-plan__top"><span class="co-plan__ic">${icon(PIC[p.icon])}</span><span class="co-plan__name">${esc(p.name)}</span><span class="co-plan__radio">${icon('check')}</span></span>
            <span class="co-plan__desc">${esc(p.desc)}</span>
            <span class="co-plan__specs">${p.specs.map(([a, b]) => `<span><small>${esc(a)}</small>${esc(b)}</span>`).join('')}</span>
            ${p.extra ? `<span class="co-plan__extra">${icon('download')} ${esc(p.extra)}</span>` : ''}
            <span class="co-plan__price">${p.old && p.old[product] > p.price[product] ? `<s>${money(p.old[product])}</s>` : ''}<b>${money(p.price[product])}</b><small>1회 결제</small></span>
          </button>`).join('')}
        </div>
        <p class="cr-help" data-planwarn></p>
      </section>

      <section class="co-block co-sum-mobile" aria-label="주문 요약"></section>

      <section class="co-block" aria-labelledby="co-h-mail">
        <h2 id="co-h-mail" class="co-h"><span>2</span> 링크를 받을 이메일</h2>
        <label class="cr-field"><span class="cr-field__label">이메일</span><input type="email" autocomplete="email" inputmode="email" data-k="email" placeholder="name@example.com" maxlength="120"></label>
        <p class="cr-help">링크와 QR 코드가 이 주소로 와요. 회원가입도 비밀번호도 필요 없어요. ${esc(cfg.couple.to || '받는 사람')}에게는 아무것도 보내지 않으니, 직접 전해 주세요.</p>
      </section>

      <section class="co-block" aria-labelledby="co-h-pay">
        <h2 id="co-h-pay" class="co-h"><span>3</span> 결제 수단</h2>
        <div class="co-tabs" role="tablist" aria-labelledby="co-h-pay">
          <button type="button" role="tab" id="tab-pix" aria-controls="pane-pix" aria-selected="true" data-method="pix">${icon('bolt')}<span><b>간편결제</b><small>카카오페이 · 네이버페이 · 토스페이</small></span></button>
          <button type="button" role="tab" id="tab-card" aria-controls="pane-card" aria-selected="false" tabindex="-1" data-method="card">${icon('card')}<span><b>카드 결제</b><small>신용·체크카드, 최대 ${PL.installments.max}개월 무이자</small></span></button>
        </div>
        <div class="co-pane" role="tabpanel" id="pane-pix" aria-labelledby="tab-pix">
          <p class="co-demo-note">결제 체험 화면입니다. 실제 결제는 진행되지 않습니다.</p>
          <div data-pix>
            <div class="cr-seg co-easy" role="radiogroup" aria-label="간편결제 선택">${Object.keys(EASY).map((k) => `<button type="button" role="radio" data-easy="${k}" aria-checked="${k === state.easy}">${EASY[k]}</button>`).join('')}</div>
            <ol class="co-howto"><li>사용할 간편결제를 고르고 <b>결제하기</b>를 눌러 주세요.</li><li>휴대폰 앱으로 QR 코드를 스캔해 결제해요.</li><li>결제가 승인되면 바로 선물이 완성돼요.</li></ol>
          </div>
        </div>
        <div class="co-pane" role="tabpanel" id="pane-card" aria-labelledby="tab-card" hidden>
          <div class="co-card">
            <p class="cr-help">카드 정보 없이 결제를 체험할 수 있어요.</p>
            <label class="cr-field"><span class="cr-field__label">할부</span><select data-k="inst"></select></label>
          </div>
        </div>
      </section>
      <ul class="co-trust">
        <li>${icon('shield')} ${esc(PL.guarantee)}</li><li>${icon('bolt')} 결제 즉시 링크와 QR 코드 발급</li><li>${icon('heart')} 1회 결제, 정기 결제 없음</li>
      </ul>
      ${PL.settings && PL.settings.checkoutNote ? `<p class="cr-help co-note">${esc(PL.settings.checkoutNote)}</p>` : ''}
      ${PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
    </div>
    <aside class="co-side" aria-label="주문 요약"><div class="co-summary" data-summary></div></aside>
  </div>`;
  cta.hidden = false;

  /* ---------------- resumo */
  function summaryHTML() {
    const t = totals(), p = planObj();
    return `<div class="co-ticket">
      <p class="cr-card__kicker">${icon('gift')} 주문 내역 · ${orderId}</p>
      <div class="co-ticket__gift"><span class="co-ticket__cover" data-cover></span>
        <div><b>${esc(PL.products[product].name)}</b><span>${esc(cfg.couple.from)} → ${esc(cfg.couple.to)}</span><span>사진 ${cfg.photos.length}장 · ${esc(P.sub)}</span></div></div>
      <dl class="co-lines">
        <div><dt>${esc(p.name)} 플랜</dt><dd>${money(t.base)}</dd></div>
        ${t.old > t.base ? `<div class="co-lines__save"><dt>할인 금액</dt><dd>${money(t.old - t.base)}</dd></div>` : ''}
        ${t.disc ? `<div class="co-lines__save"><dt>쿠폰 ${esc(state.coupon)}</dt><dd>− ${money(t.disc)}</dd></div>` : ''}
      </dl>
      <div class="co-coupon">
        ${state.coupon ? `<p class="co-coupon__ok">${icon('tag')} ${esc(PL.coupons[state.coupon].label)} <button type="button" class="cr-linkbtn" data-coupon-rm>삭제</button></p>`
          : `<details${state.couponOpen ? ' open' : ''}><summary>${icon('tag')} 쿠폰이 있나요?</summary><div class="co-coupon__row"><input class="cr-input" type="text" data-coupon placeholder="쿠폰 코드" maxlength="20" autocapitalize="characters" aria-label="쿠폰 코드"><button type="button" class="btn btn--ghost" data-coupon-apply>적용</button></div><p class="cr-field__err" data-coupon-err role="status"></p></details>`}
      </div>
      <div class="co-total"><span>총 결제 금액</span><b data-total>${money(t.total)}</b></div>
      <p class="cr-help">1회 결제 · ${state.method === 'card' ? (state.installments > 1 ? `카드 ${state.installments}개월 무이자 할부` : '카드 일시불') : easyName()}</p>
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
    if (!code) { err.textContent = '쿠폰 코드를 입력해 주세요.'; return; }
    if (PL.validateCoupon) { const r = PL.validateCoupon(code, { product, base: planObj().price[product] }); if (!r.ok) { err.textContent = r.error; return; } }
    else if (!PL.coupons[code]) { err.textContent = '유효하지 않거나 만료된 쿠폰이에요.'; return; }
    state.coupon = code; paintSummary(); paintInst(); update(); U.announce(`쿠폰 ${code}을 적용했어요.`);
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

  /* ---------------- abas Pix / Cartão (간편결제 / 카드) */
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-easy]'); if (!b) return;
    state.easy = b.dataset.easy;
    $$('[data-easy]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    paintSummary(); update();
  });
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
    sel.innerHTML = opts.map((o) => `<option value="${o.n}"${o.n === state.installments ? ' selected' : ''}>${o.n === 1 ? `일시불 ${money(o.total)}` : `${o.n}개월 (월 ${money(Math.ceil(o.parc))})${o.juros ? ` · 총 ${money(o.total)}` : ' 무이자'}`}</option>`).join('');
  }
  $('[data-k=inst]').addEventListener('change', (e) => { state.installments = +e.target.value; paintSummary(); update(); });

  /* ---------------- botão pagar */
  function missing() {
    if (!v.ok) return '결제 전에 편집 화면에서 선물을 완성해 주세요.';
    if (!emailOk(state.email)) return state.email ? '이메일 주소를 확인해 주세요.' : '이메일을 입력해 주세요.';
    return '';
  }
  function update() {
    const t = totals(), miss = missing();
    const label = state.method === 'pix' ? (state.pixCode ? `결제 승인 시뮬레이션` : `${easyName()}로 결제하기 · ${money(t.total)}`)
      : '카드 결제 체험하기';
    $('span', payBtn).textContent = state.busy ? '처리 중…' : label;
    payBtn.setAttribute('aria-disabled', miss || state.busy ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = miss || (state.method === 'pix' && state.pixCode ? '데모 화면이에요. 실제 결제는 이루어지지 않아요.' : `총 ${money(t.total)} · 1회 결제`);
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
    state.pixCode = `LOVECUPIDO-DEMO|order=${orderId}|pay=${state.easy}|amount=${Math.round(t.total)}KRW|not a real payment`;
    const end = Date.now() + PL.pix.expiresMin * 6e4;
    $('[data-pix]').innerHTML = `<div class="co-pix">
      <div class="co-pix__qr">${Q.toSVG(state.pixCode, { ecl: 'M', title: `${easyName()} 데모 QR 코드` })}</div>
      <div class="co-pix__info"><p class="co-pix__amount">${money(t.total)}</p><p class="cr-help">${esc(easyName())} · 남은 시간 <b data-pix-left>${PL.pix.expiresMin}:00</b></p>
        <label class="cr-field"><span class="cr-field__label">결제 코드</span><input class="cr-input" readonly value="${esc(state.pixCode)}" data-pix-code></label>
        <button type="button" class="btn btn--ghost" data-pix-copy>${icon('copy')} 코드 복사</button>
        ${PL.pix.keyText ? `<p class="cr-help">안내: <b>${esc(PL.pix.keyText)}</b></p>` : ''}
        <p class="co-demo-note">${icon('bolt')} 데모 모드예요. 이 QR 코드로는 실제 결제가 되지 않아요. 아래 버튼으로 승인을 시뮬레이션해 보세요.</p></div></div>`;
    $('[data-pix-copy]').addEventListener('click', async () => { U.toast(await U.copy(state.pixCode) ? '코드를 복사했어요.' : '복사하지 못했어요. 텍스트를 직접 선택해 주세요.'); });
    clearInterval(pixTimer);
    pixTimer = setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); const el = $('[data-pix-left]'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 1000);
    update(); U.announce(`${easyName()} 결제 QR 코드가 만들어졌어요.`);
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
      totals: { base: t.base, old: t.old, discount: t.disc, total: t.total, installments: inst, charged: opt ? Math.round(opt.total) : t.total },
      method: state.method, methodLabel: state.method === 'pix' ? easyName() : `카드${inst > 1 ? ` ${inst}개월` : ' 일시불'}`,
      gift: { draftId: draft.id, slug: slug(), link: deliveryLink(), from: cfg.couple.from, to: cfg.couple.to },
      draftRef: { id: draft.id, name: S.draftName(cfg), photos: cfg.photos.length, updatedAt: draft.updatedAt },
      source: 'checkout', paymentMode: KW() ? 'kiwify' : 'demo', provider: KW() ? 'kiwify' : 'demo', demo: false,
      locale: (document.documentElement.lang || 'pt').slice(0, 2).toLowerCase(), currency: PL.currency,
      ...(KW() ? { method: 'pix', methodLabel: 'Kiwify' } : {}),
    }).catch((e) => console.warn('Pedido não registrado no painel:', e.message));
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
  const slug = () => { const raw = `${C.fold ? C.fold(cfg.couple.from) : cfg.couple.from}-${C.fold ? C.fold(cfg.couple.to) : cfg.couple.to}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''); return raw.length > 2 ? raw : 'gift-' + String(draft.id).slice(-6).toLowerCase(); };   // 한글 이름은 fold 결과가 비어 있을 수 있음

  function delivered(link, p, t) {
    cta.hidden = true;
    const svg = Q.toSVG(link, { ecl: 'M', title: '선물 QR 코드', color: '#2A0E18' });
    main.innerHTML = `<section class="co-done">
      <div class="co-done__check" aria-hidden="true">${icon('check')}</div>
      <p class="cr-kicker">${icon('heart')} 주문 ${orderId} · 승인 완료 (데모)</p>
      <h1 class="cr-title" tabindex="-1"><em>${esc(cfg.couple.to)}</em>에게 줄 선물이 완성됐어요!</h1>
      <p class="cr-lead">링크와 QR 코드를 <b>${esc(state.email)}</b>(으)로 보냈어요. 카카오톡으로 링크를 보내거나, QR 코드를 카드에 인쇄해서 원하는 방식으로 전해 주세요.</p>
      <div class="co-done__grid">
        <div class="cr-card co-done__link">
          <p class="cr-card__kicker">${icon('share')} 선물 링크</p>
          <div class="co-linkbox"><input class="cr-input" readonly value="${esc(link)}" aria-label="선물 링크" data-link><button type="button" class="btn btn--primary" data-copy>${icon('copy')} 복사</button></div>
          <div class="co-done__btns"><a class="btn btn--ghost" href="${esc(link)}" target="_blank" rel="opener">${icon('eye')} 선물 열어 보기</a>${navigator.share ? `<button type="button" class="btn btn--ghost" data-share>${icon('share')} 공유하기</button>` : ''}</div>
          <p class="cr-help">실제 서비스에서는 ${esc(PL.giftBase + slug())} 주소가 돼요. 이 데모에서는 이 브라우저의 미리보기가 열려요.</p>
          <div class="co-done__edit"><p class="cr-card__kicker">${icon('edit')} 수정 방법 · ${esc(p.name)} 플랜</p><p>${esc(p.editing)}</p>
            <a class="cr-linkbtn" href="criar.html?d=${encodeURIComponent(draft.id)}#pronto">지금 수정하기</a></div>
        </div>
        <div class="cr-card co-done__qr">
          <p class="cr-card__kicker">${icon('qr')} QR Code</p>
          <div class="co-qr">${svg}</div>
          <button type="button" class="btn btn--ghost" data-dl>${icon('download')} QR 코드 내려받기 (SVG)</button>
          <p class="cr-help">외부 서비스 없이 이 화면에서 바로 만들어요.</p>
        </div>
      </div>
      ${PL.settings && PL.settings.successNote ? `<p class="cr-help co-note">${esc(PL.settings.successNote)}</p>` : ''}
      ${PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
      <dl class="co-lines co-done__order"><div><dt>${esc(PL.products[product].name)} · ${esc(p.name)}</dt><dd>${money(t.total)}</dd></div><div><dt>결제 수단</dt><dd>${state.method === 'pix' ? easyName() : `카드${state.installments > 1 ? ` ${state.installments}개월 할부` : ' 일시불'}`}</dd></div></dl>
    </section>`;
    $('[data-copy]').addEventListener('click', async () => U.toast(await U.copy(link) ? '링크를 복사했어요.' : '복사하지 못했어요. 텍스트를 직접 선택해 주세요.'));
    $('[data-dl]').addEventListener('click', () => U.download(new Blob([svg], { type: 'image/svg+xml' }), `qr-gift-${slug()}.svg`));
    const sh = $('[data-share]'); if (sh) sh.addEventListener('click', () => navigator.share({ title: `${cfg.couple.to}에게, 사랑을 담아`, url: link }).catch(() => {}));
    $('.cr-title', main).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: U.reduceMotion() ? 'auto' : 'smooth' });
    U.announce('결제가 승인됐어요. 선물이 완성됐어요.');
  }

  $('[data-planwarn]').textContent = planObj().warn || '';
  paintSummary(); paintInst(); update();
  $('.cr-title', main).focus({ preventScroll: true });
})();
