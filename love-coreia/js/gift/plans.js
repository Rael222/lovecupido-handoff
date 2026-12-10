/* Love Cupido · planos, preços e regras do checkout (um único objeto de configuração)
   MODO DEMONSTRAÇÃO: preços e cupons são valores provisórios. Nenhum provedor de pagamento está ligado.
   Preços de retro/livro = os mesmos da landing (index.html, seção Planos). "Os dois" = provisório.
   Para ligar um provedor real (fase futura), troque apenas js/gift/checkout.js → pay(); este arquivo continua
   sendo a fonte de nomes, preços e textos. window.LCGiftPlans
   PAINEL ADMIN (admin.html): os valores abaixo são o PADRÃO. Sobrescritas do admin (nomes, preços, ativo,
   ordem), cupons e textos ficam no localStorage (chaves lc.db.v1.plans / .coupons / .settings, ver
   js/gift/db.js) e são aplicados aqui, na carga, sem mudar a API: plans (só os ativos, na ordem do admin),
   coupons (mapa CÓDIGO → { pct | off, label }), guarantee, defaultPlan. Novos, opcionais:
   allPlans (inclui inativos), defaults (cópia dos padrões), validateCoupon(code, ctx), couponDiscount(code, base),
   settings, brand. */
(function () {
  'use strict';
  window.LCGiftPlans = {
    demo: true,
    currency: 'KRW',
    locale: 'ko-KR',
    fractions: 'none',
    defaultPlan: 'sempre',
    // 한국판: 'retro'(연말결산 스토리)만 판매. livro/both는 호환용으로만 남김(화면에 노출되지 않음).
    products: {
      retro: { name: '연말결산 스토리', short: '연말결산 스토리' },
      livro: { name: '포토북', short: '포토북' },
      both: { name: '스토리 + 포토북', short: '스토리와 포토북' },
    },
    plans: [
      {
        id: '24h', name: '24시간', kicker: '기념일 하루용', icon: 'clock',
        desc: '선물 전체를 하루 동안 공개해요. 날짜가 정해진 기념일에 딱 좋아요.',
        specs: [['공개 기간', '24시간'], ['수정', '24시간 동안'], ['QR 코드', '기본']],
        price: { retro: 4900, livro: 4900, both: 7900 },
        old: { retro: 7900, livro: 7900, both: 11900 },
        warn: '24시간이 지나면 공개가 끝나요. 나중에 같은 링크로 평생 소장으로 바꿀 수 있어요.',
        editing: '선물이 공개되어 있는 동안(지금부터 24시간) 사진, 글, 챕터를 수정할 수 있어요. 그 뒤에도 같은 링크 그대로 평생 소장으로 바꿀 수 있고, 내용은 사라지지 않아요.',
      },
      {
        id: 'sempre', name: '평생 소장', kicker: '가장 많이 골라요', icon: 'infinity', featured: true,
        desc: '계속 공개되고 두 사람과 함께 자라요. 원할 때 사진과 챕터, 편지를 더할 수 있어요.',
        specs: [['공개 기간', '평생'], ['수정', '언제든지'], ['QR 코드', '기본']],
        price: { retro: 9900, livro: 9900, both: 14900 },
        old: { retro: 14900, livro: 14900, both: 22900 },
        editing: '언제든, 몇 번이든 수정할 수 있어요. 링크와 QR 코드는 그대로이고, 받는 사람은 바로 새 버전을 보게 돼요.',
      },
      {
        id: 'completo', name: '프리미엄', kicker: '인쇄용 굿즈 포함', icon: 'gift',
        desc: '평생 소장의 모든 것에, 직접 건넬 수 있는 인쇄용 파일까지 더했어요.',
        specs: [['공개 기간', '평생'], ['수정', '언제든지'], ['QR 코드', '스페셜 디자인']],
        extra: '포스터, 커플 카드, 고해상도 QR 코드 아트',
        price: { retro: 14900, livro: 14900, both: 19900 },
        old: { retro: 22900, livro: 22900, both: 29900 },
        editing: '같은 링크로 언제든 수정할 수 있어요. 사진을 바꾸면 포스터와 커플 카드도 새로 만들어져요.',
      },
    ],
    // 데모 쿠폰 (실제로는 어디에서도 사용할 수 없어요)
    coupons: {
      AMOR10: { pct: 10, label: '10% 할인' },
      CUPIDO5: { off: 1000, label: '1,000원 할인' },
    },
    // 카드 할부 (데모): 3개월까지 무이자
    installments: { max: 3, interestFreeUpTo: 3, monthlyRate: 0, minParcel: 1000 },
    // 'pix' 키는 코드 호환용 이름 그대로: 한국판에서는 간편결제(카카오페이·네이버페이·토스페이) QR 데모
    pix: { expiresMin: 10 },
    guarantee: '7일 환불 보장: 마음에 들지 않으면 전액 돌려드려요.',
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
  const why = (c) => !c ? '유효하지 않거나 만료된 쿠폰이에요.' : c.active === false ? '사용할 수 없는 쿠폰이에요.' : c.expiresAt && c.expiresAt < todayISO() ? '유효기간이 지난 쿠폰이에요.'
    : c.usageLimit && c.used >= c.usageLimit ? '사용 가능 횟수를 모두 사용한 쿠폰이에요.' : '';
  if (Array.isArray(list)) {
    PL.couponList = list;
    PL.coupons = {};
    list.forEach((c) => {
      if (why(c)) return;
      if (c.type === 'fixed') { const v = fixedOf(c); if (v == null) return; PL.coupons[c.code] = { off: v, label: `${money(v)} 할인` }; }
      else PL.coupons[c.code] = { pct: +c.value, label: `${c.value}% 할인` };
      PL.coupons[c.code].products = c.products || []; PL.coupons[c.code].minTotal = minOf(c);
    });
  }
  /** valida um código para um produto/valor → { ok, code, coupon, error } */
  PL.validateCoupon = function (code, ctx) {
    const k = String(code || '').trim().toUpperCase();
    const c = PL.coupons[k];
    if (!c) {
      const raw = (PL.couponList || []).find((x) => x.code === k);
      if (raw && raw.type === 'fixed' && !why(raw) && fixedOf(raw) == null) return { ok: false, code: k, error: '이 통화에서는 사용할 수 없는 쿠폰이에요.' };
      return { ok: false, code: k, error: why(raw) || '유효하지 않거나 만료된 쿠폰이에요.' };
    }
    ctx = ctx || {};
    if (c.products && c.products.length && ctx.product && !c.products.includes(ctx.product)) return { ok: false, code: k, error: '이 선물에는 사용할 수 없는 쿠폰이에요.' };
    if (c.minTotal && ctx.base != null && ctx.base < c.minTotal) return { ok: false, code: k, error: `${money(c.minTotal)} 이상 주문에 사용할 수 있는 쿠폰이에요.` };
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
