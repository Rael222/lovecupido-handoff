/* Love Cupido · painel admin · idiomas, moedas e formatação (a interface do painel continua em pt-BR)
   Valores dos pedidos ficam na unidade principal da moeda do pedido (BRL/USD com centavos, KRW/JPY inteiros) — ver js/gift/db.js.
   NÃO há conversão cambial automática: totais são mostrados SEPARADOS por moeda. O único uso de "cotações" (Ajustes) é a linha
   opcional "equivalente em BRL", sempre rotulada como estimativa com taxas digitadas pelo administrador. */
(function () {
  'use strict';
  const A = window.LCAdmin, U = A.ui;
  const LOC = {
    pt: { code: 'pt', prefix: '', cur: 'BRL', intl: 'pt-BR', label: 'Português · BRL', short: 'pt-BR' },
    ko: { code: 'ko', prefix: 'ko/', cur: 'KRW', intl: 'ko-KR', label: 'Coreano · KRW', short: 'ko' },
    ja: { code: 'ja', prefix: 'ja/', cur: 'JPY', intl: 'ja-JP', label: 'Japonês · JPY', short: 'ja' },
    en: { code: 'en', prefix: 'en/', cur: 'USD', intl: 'en-US', label: 'Inglês · USD', short: 'en' },
  };
  const CURS = ['BRL', 'KRW', 'JPY', 'USD'];
  const LOC_OF = { BRL: 'pt', KRW: 'ko', JPY: 'ja', USD: 'en' };
  const ZERO = { KRW: 1, JPY: 1 };
  A.LOC = LOC; A.CURS = CURS; A.LOC_OF = LOC_OF; A.ZERO = ZERO;
  A.rates = () => ((A.settings && A.settings.rates) || {});

  const NF = {};
  const nfFor = (cur) => NF[cur] || (NF[cur] = new Intl.NumberFormat(LOC[LOC_OF[cur] || 'pt'].intl, { style: 'currency', currency: cur, minimumFractionDigits: ZERO[cur] ? 0 : 2, maximumFractionDigits: ZERO[cur] ? 0 : 2 }));
  const money = (v, cur) => { cur = CURS.includes(cur) ? cur : 'BRL'; v = Number(v) || 0; return nfFor(cur).format(ZERO[cur] ? Math.round(v) : Math.round(v * 100) / 100).replace(/￥/g, '¥').replace(/ /g, ' '); };
  const moneyShort = (v, cur) => {
    cur = CURS.includes(cur) ? cur : 'BRL';
    if (cur === 'BRL') return v >= 1e6 ? 'R$ ' + U.nf(v / 1e6, 1) + ' mi' : v >= 1e4 ? 'R$ ' + U.nf(v / 1e3, 1) + ' mil' : money(v, cur);
    try { return new Intl.NumberFormat(LOC[LOC_OF[cur]].intl, { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }).format(v).replace(/￥/g, '¥'); } catch (e) { return money(v, cur); }
  };
  U.money = money; U.moneyShort = moneyShort;
  /** soma por moeda: { BRL: n, KRW: n… } */
  U.sumBy = (list, f) => list.reduce((m, o) => { const c = o.currency || 'BRL'; m[c] = (m[c] || 0) + f(o); return m; }, {});
  U.countBy = (list) => list.reduce((m, o) => { const c = o.currency || 'BRL'; m[c] = (m[c] || 0) + 1; return m; }, {});
  /** { BRL: 10, KRW: 9900 } → "R$ 10,00 · ₩9,900" (cada moeda formatada à sua maneira; sem conversão) */
  U.moneyMap = (m, fallbackCur) => { const ks = CURS.filter((k) => m && m[k] != null); return ks.length ? ks.map((k) => money(m[k], k)).join(' · ') : money(0, fallbackCur || 'BRL'); };
  U.avgMap = (sum, cnt) => { const o = {}; Object.keys(sum).forEach((k) => { o[k] = cnt[k] ? sum[k] / cnt[k] : 0; }); return o; };
  /** estimativa em BRL com as cotações digitadas em Ajustes; null se faltar cotação de alguma moeda com valor */
  U.brlEquivalent = (m) => {
    const r = A.rates(); let t = 0;
    for (const k of CURS) { const v = (m && m[k]) || 0; if (!v) continue; if (k === 'BRL') t += v; else if (r[k] > 0) t += v * r[k]; else return null; }
    return t;
  };
  U.brlEqHtml = (m) => {
    const n = Object.keys(m || {}).filter((k) => m[k]).length;
    if (n < 2) return '';
    const v = U.brlEquivalent(m);
    return v == null ? '' : `<small class="muted block" title="Estimativa com as cotações digitadas em Ajustes. Não é conversão oficial.">≈ ${U.esc(money(v, 'BRL'))} equivalente (estimativa · cotações do painel)</small>`;
  };
  U.localeBadge = (o) => `<span class="badge badge--muted" title="${U.esc(o.currency || '')}">${U.esc((LOC[o.locale] || LOC.pt).short)} · ${U.esc(o.currency || 'BRL')}</span>`;
  U.optionsLoc = (sel) => `<option value="">Todos</option>${Object.values(LOC).map((l) => `<option value="${l.code}"${sel === l.code ? ' selected' : ''}>${l.label}</option>`).join('')}`;
  U.optionsCur = (sel) => `<option value="">Todas</option>${CURS.map((c) => `<option value="${c}"${sel === c ? ' selected' : ''}>${c}</option>`).join('')}`;

  /** Padrões de cada idioma = js/gift/plans.js daquele idioma avaliado SEM ler o localStorage (nada de sobrescritas). Só funciona via http(s). */
  function evalPlans(text) {
    const w = {}, ls = { getItem: () => null, setItem() {}, removeItem() {} }, loc = { pathname: '/x/', search: '' };
    const doc = { readyState: 'complete', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, documentElement: { lang: 'x' }, title: '' };
    new Function('window', 'localStorage', 'location', 'document', text)(w, ls, loc, doc);
    return w.LCGiftPlans;
  }
  let loading = null;
  A.locales = {};
  A.loadLocales = (force) => {
    if (loading && !force) return loading;
    loading = Promise.all(Object.values(LOC).map(async (l) => {
      try {
        const r = await fetch(l.prefix + 'js/gift/plans.js', { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        A.locales[l.code] = evalPlans(await r.text());
      } catch (e) {
        if (l.code === 'pt' && window.LCGiftPlans) A.locales.pt = window.LCGiftPlans;
        else A.locales[l.code] = null;
      }
    })).then(() => A.locales);
    return loading;
  };
  A.loadLocales();
})();
