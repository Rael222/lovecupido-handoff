/* Love Cupido (English) · plans, prices and checkout rules (one single configuration object)
   DEMO MODE: prices and coupons are placeholders. No payment provider is connected.
   Prices (USD): the $9 "Forever" Story Recap / Love Book is the low-ticket anchor; "both" is always cheaper than the two singles.
   To plug in a real provider later, only change js/gift/checkout.js → pay(); this file stays the source of names, prices and copy. window.LCGiftPlans
   ADMIN PANEL (admin.html): the values below are the DEFAULTS. Admin overrides (names, prices, active, order), coupons and texts live in
   localStorage (keys lc.db.v1.plans / .coupons / .settings, see js/gift/db.js) and are applied below at load time without changing the API.
   Plan overrides only apply to the currency they were saved in (ov.currency, default BRL) or under ov.byCurrency.USD.items. */
(function () {
  'use strict';
  window.LCGiftPlans = {
    demo: true,
    currency: 'USD',
    locale: 'en-US',
    fractions: 'auto',
    defaultPlan: 'sempre',
    products: {
      retro: { name: 'Story Recap', short: 'story recap' },
      livro: { name: 'Love Book', short: 'love book' },
      both: { name: 'Story Recap + Love Book', short: 'story recap and love book' },
    },
    plans: [
      {
        id: '24h', name: '24 hours', kicker: 'For one special day', icon: 'clock',
        desc: 'The whole gift, live for one day. Perfect for a date you have marked on the calendar.',
        specs: [['Live for', '24 hours'], ['Editing', 'During the 24 hours'], ['QR code', 'Standard']],
        price: { retro: 5, livro: 5, both: 7 },
        old: {},
        warn: 'After 24 hours it goes offline. You can keep it forever later, on the same link.',
        editing: 'You can edit photos, texts and chapters while the gift is live (24 hours from now). After that you can switch to Forever on the same link without losing anything.',
      },
      {
        id: 'sempre', name: 'Forever', kicker: 'Most popular', icon: 'infinity', featured: true,
        desc: 'Stays live and grows with you: new photos, pages and letters whenever you like.',
        specs: [['Live for', 'Forever'], ['Editing', 'Anytime'], ['QR code', 'Standard']],
        price: { retro: 9, livro: 9, both: 14 },
        old: {},
        editing: 'Edit whenever you want, as often as you want: the link and QR code stay the same, and whoever receives it sees the new version right away.',
      },
      {
        id: 'completo', name: 'Complete', kicker: 'With extras to print', icon: 'gift',
        desc: 'Everything in Forever, plus files ready to hand over in person.',
        specs: [['Live for', 'Forever'], ['Editing', 'Anytime'], ['QR code', 'Special art']],
        extra: 'Posters, a couple card and high-resolution QR code art',
        price: { retro: 14, livro: 14, both: 19 },
        old: {},
        editing: 'Edit whenever you want, on the same link. The posters and couple card are regenerated every time you change your photos.',
      },
    ],
    // demo coupons (not valid anywhere)
    coupons: {
      AMOR10: { pct: 10, label: '10% off' },
      CUPIDO5: { off: 1, label: '$1 off' },
    },
    // one payment, no installments in the US demo
    installments: { max: 1, interestFreeUpTo: 1, monthlyRate: 0, minParcel: 1 },
    // key name 'pix' kept for code compatibility: in the English site it is the "Apple Pay / Google Pay" demo QR
    pix: { expiresMin: 10 },
    guarantee: '7-day money-back guarantee: if you do not love it, we refund you.',
    giftBase: 'https://lovecupido.com/gift/',
  };

  /* ---------------- locale: moeda e formatação. FONTE ÚNICA: landing, criar, checkout e admin usam PL.fmt / PL.num / PL.symbol.
     (Intl.NumberFormat(locale, {style:'currency', currency}); KRW/JPY sem casas; USD só mostra centavos quando existem.) */
  const PL = window.LCGiftPlans;
  const CUR = PL.currency, LOC = PL.locale, LANG = LOC.split('-')[0];
  const ZERO = CUR === 'KRW' || CUR === 'JPY';
  PL.digits = ZERO ? 0 : 2;
  const NFS = {};
  const nfFor = (f) => NFS[f] || (NFS[f] = new Intl.NumberFormat(LOC, { style: 'currency', currency: CUR, minimumFractionDigits: f, maximumFractionDigits: f }));
  const fracOf = (v) => ZERO ? 0 : (PL.fractions === 'auto' ? (Math.abs(v - Math.round(v)) < 0.005 ? 0 : 2) : 2);
  const norm = (v) => { v = Number(v) || 0; return ZERO ? Math.round(v) : Math.round(v * 100) / 100; };
  /** 'R$ 29,90' · '₩9,900' · '¥980' · '$9' / '$8.10' */
  const yen = (t) => t.replace(/￥/g, '¥');
  PL.fmt = (v) => { v = norm(v); return yen(nfFor(fracOf(v)).format(v)); };
  /** só o número, sem símbolo ('29,90', '9,900') — para layouts com o símbolo em <small> */
  PL.num = (v) => { v = norm(v); return nfFor(fracOf(v)).formatToParts(v).filter((p) => p.type !== 'currency' && p.type !== 'literal').map((p) => p.value).join(''); };
  PL.symbol = yen((nfFor(0).formatToParts(0).find((p) => p.type === 'currency') || { value: '' }).value);
  PL.formatDate = (iso) => { // 'AAAA-MM-DD' (valor guardado) → data local
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); if (!m) return '';
    try { return new Intl.DateTimeFormat(LOC, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))); } catch (e) { return iso; }
  };
  const money = PL.fmt;

  /* ---------------- sobrescritas do painel admin (leitura síncrona; sem painel, nada muda)
     Atenção: o localStorage é o mesmo em todos os idiomas (mesma origem). As sobrescritas de planos só valem para a
     moeda em que foram salvas (ov.currency, padrão BRL); para outra moeda o admin grava em ov.byCurrency[CUR].items. */
  const read = (k) => { try { const v = localStorage.getItem('lc.db.v1.' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const copy = (o) => JSON.parse(JSON.stringify(o));
  PL.defaults = copy(PL.plans);
  const ovRaw = read('plans');
  const ov = !ovRaw ? null : ((ovRaw.currency || 'BRL') === CUR ? ovRaw : (ovRaw.byCurrency && ovRaw.byCurrency[CUR]) || null);
  let all = PL.plans.map((p) => Object.assign(p, { active: true }));
  if (ov && ov.items) {
    all = all.map((p) => {
      const o = ov.items[p.id];
      if (!o) return p;
      const n = Object.assign({}, p);
      ['name', 'kicker', 'desc', 'warn', 'editing', 'extra'].forEach((k) => { if (typeof o[k] === 'string') n[k] = o[k] || (k === 'warn' || k === 'extra' ? '' : p[k]); });
      ['price', 'old'].forEach((k) => { if (o[k]) n[k] = Object.assign({}, p[k], o[k]); });
      if ('active' in o) n.active = o.active !== false;
      if ('featured' in o) n.featured = !!o.featured;
      return n;
    });
    if (Array.isArray(ov.order) && ov.order.length) all.sort((a, b) => { const i = ov.order.indexOf(a.id), j = ov.order.indexOf(b.id); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
  }
  PL.allPlans = all;
  PL.plans = all.filter((p) => p.active);
  if (!PL.plans.length) PL.plans = all.slice(0, 1);
  if (!PL.plans.some((p) => p.id === PL.defaultPlan)) PL.defaultPlan = (PL.plans.find((p) => p.featured) || PL.plans[0]).id;

  // cupons: lista do admin (se existir; já nasce com AMOR10 e CUPIDO5), senão os de demonstração acima.
  // Cupom de valor fixo: valor por moeda = c.values[MOEDA] (admin) > demonstração embutida (FIXED) > não vale nesta moeda.
  const FIXED = { CUPIDO5: { BRL: 5, KRW: 1000, JPY: 100, USD: 1 } };
  const fixedOf = (c) => (c.values && typeof c.values[CUR] === 'number') ? c.values[CUR] : (CUR === 'BRL' && !(c.values && 'BRL' in c.values)) ? +c.value : (FIXED[c.code] && FIXED[c.code][CUR] != null ? FIXED[c.code][CUR] : null);
  // pedido mínimo: por moeda (c.minTotals[MOEDA]); o campo antigo minTotal vale só para BRL
  const minOf = (c) => (c.minTotals && typeof c.minTotals[CUR] === 'number') ? c.minTotals[CUR] : (CUR === 'BRL' ? (+c.minTotal || 0) : 0);
  const list = read('coupons');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const why = (c) => !c ? 'This code is invalid or has expired.' : c.active === false ? 'This coupon is turned off.' : c.expiresAt && c.expiresAt < todayISO() ? 'This coupon has expired.'
    : c.usageLimit && c.used >= c.usageLimit ? 'This coupon has reached its usage limit.' : '';
  if (Array.isArray(list)) {
    PL.couponList = list;
    PL.coupons = {};
    list.forEach((c) => {
      if (why(c)) return;
      if (c.type === 'fixed') { const v = fixedOf(c); if (v == null) return; PL.coupons[c.code] = { off: v, label: `${money(v)} off` }; }
      else PL.coupons[c.code] = { pct: +c.value, label: `${c.value}% off` };
      PL.coupons[c.code].products = c.products || []; PL.coupons[c.code].minTotal = minOf(c);
    });
  }
  /** valida um código para um produto/valor → { ok, code, coupon, error } */
  PL.validateCoupon = function (code, ctx) {
    const k = String(code || '').trim().toUpperCase();
    const c = PL.coupons[k];
    if (!c) {
      const raw = (PL.couponList || []).find((x) => x.code === k);
      if (raw && raw.type === 'fixed' && !why(raw) && fixedOf(raw) == null) return { ok: false, code: k, error: 'This coupon is not available in this currency.' };
      return { ok: false, code: k, error: why(raw) || 'This code is invalid or has expired.' };
    }
    ctx = ctx || {};
    if (c.products && c.products.length && ctx.product && !c.products.includes(ctx.product)) return { ok: false, code: k, error: 'This coupon does not apply to this gift.' };
    if (c.minTotal && ctx.base != null && ctx.base < c.minTotal) return { ok: false, code: k, error: `This coupon works on orders of ${money(c.minTotal)} or more.` };
    return { ok: true, code: k, coupon: c };
  };
  /** desconto na moeda do site (mesma conta de sempre do checkout) */
  PL.couponDiscount = function (code, base) {
    const c = PL.coupons[code]; if (!c) return 0;
    if (c.minTotal && base < c.minTotal) return 0;
    if (c.pct) return ZERO ? Math.round(base * c.pct / 100) : Math.round(base * c.pct) / 100;
    return Math.min(base - (ZERO ? 1 : 0.01), c.off || 0);
  };

  // textos, contato e avisos do painel, POR IDIOMA: pt = campos de nível superior de settings; ko/ja/en = settings.i18n.<idioma>.
  // Nada de outro idioma é reaproveitado (um texto em português nunca aparece na loja coreana). Contato (WhatsApp/e-mail): idioma > geral.
  const st0 = read('settings') || {};
  const i18n = (LANG !== 'pt' && st0.i18n && st0.i18n[LANG]) || {};
  const st = Object.assign({}, st0);
  ['guarantee', 'pixKeyText', 'checkoutNote', 'successNote'].forEach((k) => { if (LANG !== 'pt') st[k] = i18n[k] || ''; });
  st.supportWhatsApp = i18n.supportWhatsApp || st0.supportWhatsApp || '';
  st.supportEmail = i18n.supportEmail || st0.supportEmail || '';
  const UI = {
    pt: { maint: 'Estamos em manutenção programada. Alguns recursos podem ficar instáveis por alguns minutos.', ask: 'Dúvidas? Fale com a gente:', mail: 'E-mail', sub: 'Dúvida sobre o Love Cupido' },
    ko: { maint: '예정된 점검 중이에요. 몇 분 동안 일부 기능이 불안정할 수 있어요.', ask: '문의는 여기로 연락 주세요:', mail: '이메일', sub: '러브큐피드 문의' },
    ja: { maint: 'ただいま定期メンテナンス中です。数分ほど一部の機能が不安定になる場合があります。', ask: 'ご質問はこちらから:', mail: 'メール', sub: 'ラブキューピッドのお問い合わせ' },
    en: { maint: 'We are doing some scheduled maintenance. A few features may be unstable for a few minutes.', ask: 'Questions? Reach us here:', mail: 'Email', sub: 'Question about Love Cupido' },
  }[LANG] || {};
  const PT_MAINT = 'Estamos em manutenção programada. Alguns recursos podem ficar instáveis por alguns minutos.';
  const m0 = st0.maintenance || {};
  st.maintenance = { on: !!m0.on, text: i18n.maintenanceText || (LANG === 'pt' ? (m0.text || UI.maint) : ((m0.text && m0.text !== PT_MAINT) ? m0.text : UI.maint)) };
  PL.settings = st;
  PL.brand = st.brandName || 'Love Cupido';
  if (st.guarantee) PL.guarantee = st.guarantee;
  if (st.pixKeyText) PL.pix.keyText = st.pixKeyText;
  PL.support = { whatsapp: st.supportWhatsApp, email: st.supportEmail };
  const hx = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const waDigits = (n) => { let d = String(n || '').replace(/\D/g, ''); if (LANG === 'pt' && d && d.length <= 11) d = '55' + d; return d; };
  /** "Dúvidas? WhatsApp · E-mail" (vazio se o admin não configurou contato). Links só viram destino no clique do visitante. */
  PL.contactHtml = function () {
    const w = waDigits(st.supportWhatsApp), e = st.supportEmail;
    if (!w && !e) return '';
    return `<span class="lc-contact">${hx(UI.ask)} ${w ? `<a href="https://wa.me/${w}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${w && e ? ' · ' : ''}${e ? `<a href="mailto:${hx(e)}?subject=${encodeURIComponent(UI.sub)}" data-lc-mail>${hx(UI.mail)}</a>` : ''}</span>`;
  };

  // promoção de lançamento (liga/desliga + data final): usada pela regra de preço riscado coreana (landing-ko.js e checkout)
  const pr0 = st0.promo || {}, today = todayISO();
  PL.promo = { on: pr0.on !== false, endsAt: typeof pr0.endsAt === 'string' ? pr0.endsAt : '2027-01-31' };
  PL.promo.active = PL.promo.on && (!PL.promo.endsAt || today <= PL.promo.endsAt);
  if (LANG === 'ko' && !PL.promo.active) all.forEach((p) => { p.old = {}; });

  // métrica simples: visita à landing (a landing carrega plans.js; os outros passos contam no próprio JS) + dimensão de idioma
  if (/\/(index\.html)?$/.test(location.pathname) && !/[?&]lcdiag=1/.test(location.search)) {
    try {
      const s = read('stats') || { real: {}, demo: {} }, k = today;
      s.real = s.real || {}; s.real[k] = s.real[k] || {}; s.real[k].view_index = (s.real[k].view_index || 0) + 1;
      s.loc = s.loc || {}; s.loc[k] = s.loc[k] || {}; s.loc[k][LANG] = s.loc[k][LANG] || {}; s.loc[k][LANG].view_index = (s.loc[k][LANG].view_index || 0) + 1;
      localStorage.setItem('lc.db.v1.stats', JSON.stringify(s));
    } catch (e) { /* ignore */ }
  }

  // aplicação dos ajustes na LANDING (as demais páginas usam PL.settings / LCDB.notice()): faixa de manutenção, marca no rodapé, contato no FAQ e no rodapé
  function applyLanding() {
    if (!document.querySelector('.footer, #askForm')) return;
    if (st.maintenance.on && st.maintenance.text && !window.LCDB && !document.getElementById('lc-notice')) {
      const el = document.createElement('div');
      el.id = 'lc-notice'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:relative;z-index:60;background:#2A0E18;color:#FFE4E8;font:600 14px/1.4 Figtree,system-ui,sans-serif;word-break:keep-all;text-align:center;padding:10px 16px';
      el.textContent = st.maintenance.text;
      document.body.insertBefore(el, document.body.firstChild);
    }
    if (PL.brand && PL.brand !== 'Love Cupido') {
      document.querySelectorAll('.footer__legal, .footer__word').forEach((n) => { n.innerHTML = n.innerHTML.replace(/Love ?Cupido/g, hx(PL.brand)); });
      if (/Love ?Cupido/.test(document.title)) document.title = document.title.replace(/Love ?Cupido/g, PL.brand);
    }
    const c = PL.contactHtml();
    if (!c) return;
    const legal = document.querySelector('.footer__legal');
    if (legal && !document.querySelector('.footer__support')) { const p = document.createElement('p'); p.className = 'footer__support'; p.style.cssText = 'margin:0 0 8px;font-size:.9em;opacity:.85'; p.innerHTML = c; legal.parentNode.insertBefore(p, legal); }
    const hint = document.querySelector('#askForm .ask__hint');
    if (hint && !document.querySelector('#askForm .lc-contact')) { const p = document.createElement('p'); p.className = 'ask__hint'; p.innerHTML = c; hint.after(p); }
    document.querySelectorAll('a[data-lc-mail]').forEach((a) => a.addEventListener('click', () => {
      const q = document.getElementById('askInput'); if (q && q.value.trim()) a.href = a.href.split('&body=')[0] + '&body=' + encodeURIComponent(q.value.trim());
    }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyLanding); else applyLanding();
})();
