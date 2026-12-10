/* Love Cupido · painel admin · Dashboard */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui, CH = A.charts;
  const { esc, $, $$, icon, money, nf, pct } = U;
  const PRESETS = [['1', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['custom', 'Personalizado']];
  const COUNTED = (o) => o.status === 'pago';   // receita = só pedidos pagos (reembolsado/cancelado ficam fora)

  function range(params) {
    const r = params.get('r') || '30', today = U.dayISO();
    if (r === 'custom') {
      let from = params.get('from') || U.addDays(today, -29), to = params.get('to') || today;
      if (from > to) [from, to] = [to, from];
      return { r, from, to };
    }
    const n = Math.max(1, +r || 30);
    return { r, from: U.addDays(today, -(n - 1)), to: today };
  }
  const inRange = (iso, from, to) => { const d = U.dayISO(iso); return d >= from && d <= to; };
  const delta = (cur, prev) => {
    if (!prev && !cur) return '<span class="delta delta--flat">sem variação</span>';
    if (!prev) return '<span class="delta delta--up">novo</span>';
    const v = (cur - prev) / prev;
    const cls = Math.abs(v) < 0.005 ? 'flat' : v > 0 ? 'up' : 'down';
    return `<span class="delta delta--${cls}">${cls === 'up' ? icon('up') : cls === 'down' ? icon('down') : ''}${v > 0 ? '+' : ''}${nf(v * 100, 1)}%<span class="sr-only"> em relação ao período anterior</span></span>`;
  };

  A.views.dashboard = {
    watch: ['orders', 'stats', 'all'],
    async render(el, { params }, ctx) {
      const rg = range(params);
      const S0 = A.settings || {}, fLoc = params.get('loc') || '';
      // moeda inicial = "Moeda de exibição padrão" dos Ajustes; cur=ALL força "Todas"
      const fCur = params.get('cur') === 'ALL' ? '' : (params.get('cur') || (!fLoc && A.CURS.includes(S0.defaultCurrency) ? S0.defaultCurrency : ''));
      const cmp = params.get('cmp') !== '0';
      const days = U.daysBetween(rg.from, rg.to) + 1;
      const pFrom = U.addDays(rg.from, -days), pTo = U.addDays(rg.from, -1);
      const sLoc = fLoc || (fCur ? A.LOC_OF[fCur] : '') || undefined;   // funil por idioma (a moeda escolhe o idioma)
      const [all0, statsCur, statsPrev, demoCount] = await Promise.all([DB.orders.list(), DB.stats.range(rg.from, rg.to, sLoc), DB.stats.range(pFrom, pTo, sLoc), DB.demo.count()]);
      const all = all0.filter((o) => (!fLoc || o.locale === fLoc) && (!fCur || o.currency === fCur));
      const cur = all.filter((o) => inRange(o.createdAt, rg.from, rg.to)), prev = all.filter((o) => inRange(o.createdAt, pFrom, pTo));
      const paidC = cur.filter(COUNTED), paidP = prev.filter(COUNTED);
      const sum = (l) => l.reduce((a, o) => a + o.totals.total, 0);
      // Moedas misturadas ('Todas'): KPIs em totais SEPARADOS por moeda; gráficos numa moeda de cada vez (seletor). Sem conversão cambial.
      const present = A.CURS.filter((c) => all.some((o) => o.currency === c));
      const mixed = !fCur && present.length > 1;
      const topCur = present.slice().sort((a, b) => sum(all.filter((o) => o.currency === b && o.status === 'pago')) - sum(all.filter((o) => o.currency === a && o.status === 'pago')))[0] || 'BRL';
      const cc = fCur || (present.includes(params.get('cc')) ? params.get('cc') : topCur);
      const money = (v) => U.money(v, cc), inCc = (o) => o.currency === cc;
      const paidCc = paidC.filter(inCc), paidPc = paidP.filter(inCc);
      const revMapC = U.sumBy(paidC, (o) => o.totals.total), revMapP = U.sumBy(paidP, (o) => o.totals.total);
      const avgMapC = U.avgMap(revMapC, U.countBy(paidC)), avgMapP = U.avgMap(revMapP, U.countBy(paidP));
      const revC = sum(paidCc), revP = sum(paidPc);
      const avgC = paidCc.length ? revC / paidCc.length : 0, avgP = paidPc.length ? revP / paidPc.length : 0;
      const tot = (rows, k) => rows.reduce((a, r) => a + r[k], 0);
      const visitsC = tot(statsCur, 'view_index') || tot(statsCur, 'view_criar'), visitsP = tot(statsPrev, 'view_index') || tot(statsPrev, 'view_criar');
      const paidEvC = Math.max(tot(statsCur, 'paid'), 0), paidEvP = tot(statsPrev, 'paid');
      const convC = visitsC ? paidEvC / visitsC : 0, convP = visitsP ? paidEvP / visitsP : 0;
      const byDay = (list, from) => { const m = {}; list.forEach((o) => { const k = U.dayISO(o.createdAt); m[k] = (m[k] || 0) + o.totals.total; }); return Array.from({ length: days }, (_, i) => Math.round((m[U.addDays(from, i)] || 0) * 100) / 100); };
      const seriesC = byDay(paidCc, rg.from), seriesP = byDay(paidPc, pFrom);
      const ordersDayC = Array.from({ length: days }, (_, i) => paidCc.filter((o) => U.dayISO(o.createdAt) === U.addDays(rg.from, i)).length);
      const label = (iso) => { const [, m, d] = iso.split('-'); return `${d}/${m}`; };
      const PROD = [['retro', 'Retrospectiva', 'c1'], ['livro', 'Livro', 'c2'], ['both', 'Retro + Livro', 'c3']];
      const plans = (window.LCGiftPlans.allPlans || window.LCGiftPlans.plans);
      const status = { pendente: 0, pago: 0, cancelado: 0, reembolsado: 0 }; cur.forEach((o) => { status[o.status]++; });
      const couponUse = {}; paidC.forEach((o) => { if (o.coupon) { const c = couponUse[o.coupon.code] = couponUse[o.coupon.code] || { n: 0, disc: {} }; c.n++; c.disc[o.currency] = (c.disc[o.currency] || 0) + o.totals.discount; } });
      const pix = paidCc.filter((o) => o.method === 'pix'), card = paidCc.filter((o) => o.method === 'card');
      const noteHidden = sessionStorage.getItem('lc.admin.hideAuthNote') === '1';

      el.innerHTML = `
      <div class="page-head">
        <div><h1 class="page-title">Dashboard</h1><p class="page-sub">${U.fmtDate(rg.from + 'T12:00')} a ${U.fmtDate(rg.to + 'T12:00')} · ${days} ${days === 1 ? 'dia' : 'dias'}${cmp ? ` · comparando com ${U.fmtDate(pFrom + 'T12:00')}–${U.fmtDate(pTo + 'T12:00')}` : ''}</p></div>
      </div>
      ${noteHidden ? '' : `<div class="callout callout--info" role="note">${icon('info')}<div><b>Painel de demonstração.</b> Pedidos, métricas e login ficam só neste navegador (localStorage). O login usa PBKDF2 no próprio navegador, o que serve para demonstrar o fluxo; uma instalação real precisa de autenticação e permissões no servidor. Nenhum pagamento é processado.</div><button type="button" class="iconbtn" data-hide-note aria-label="Esconder aviso">${icon('x')}</button></div>`}
      <div class="filters" role="group" aria-label="Período">
        <div class="seg" role="radiogroup" aria-label="Período">${PRESETS.map(([v, l]) => `<button type="button" role="radio" aria-checked="${rg.r === v}" data-r="${v}">${l}</button>`).join('')}</div>
        <div class="filters__custom" ${rg.r === 'custom' ? '' : 'hidden'}><label class="field field--inline"><span class="field__label">De</span><input class="input" type="date" data-from value="${rg.from}" max="${U.dayISO()}"></label><label class="field field--inline"><span class="field__label">Até</span><input class="input" type="date" data-to value="${rg.to}" max="${U.dayISO()}"></label></div>
        <label class="check"><input type="checkbox" data-cmp ${cmp ? 'checked' : ''}><span>Comparar com o período anterior</span></label>
        <label class="field field--inline"><span class="field__label">Idioma</span><select class="input" data-loc>${U.optionsLoc(fLoc)}</select></label>
        <label class="field field--inline"><span class="field__label">Moeda</span><select class="input" data-cur>${U.optionsCur(fCur)}</select></label>
        ${mixed ? `<label class="field field--inline"><span class="field__label">Gráficos em</span><select class="input" data-cc>${present.map((c) => `<option value="${c}"${c === cc ? ' selected' : ''}>${c}</option>`).join('')}</select></label>` : ''}
      </div>
      ${mixed ? `<p class="demo-flag">Pedidos em ${present.length} moedas: os totais abaixo são mostrados <b>separados por moeda</b> (sem conversão). Gráficos e barras de valor usam só ${cc}.</p>` : ''}
      ${!all.length ? `<div class="callout callout--empty">${icon('sparkle')}<div><b>Ainda não há pedidos.</b> Faça um pedido de teste pelo <a href="criar.html" target="_blank" rel="noopener">editor</a> ou gere dados de demonstração (90 dias, marcados como DEMO).</div>${ctx.can('write') ? '<button type="button" class="btn btn--primary btn--sm" data-seed>Gerar dados de demonstração</button>' : ''}</div>` : ''}
      ${demoCount ? `<p class="demo-flag">${U.demoBadge()} ${nf(demoCount)} pedidos de demonstração estão incluídos nos números. <a href="#/backup">Remover em Backup e dados</a>.</p>` : ''}
      <section class="kpis" aria-label="Indicadores">
        <article class="kpi"><p class="kpi__label">Receita</p><p class="kpi__value">${mixed ? U.moneyMap(revMapC) : money(revC)}</p>${mixed ? U.brlEqHtml(revMapC) : ''}${cmp ? (mixed ? `<p class="kpi__cmp"><span>vs ${U.moneyMap(revMapP)}</span></p>` : `<p class="kpi__cmp">${delta(revC, revP)} <span>vs ${money(revP)}</span></p>`) : ''}${CH.spark(seriesC)}</article>
        <article class="kpi"><p class="kpi__label">Pedidos pagos</p><p class="kpi__value">${nf(paidC.length)}</p>${cmp ? `<p class="kpi__cmp">${delta(paidC.length, paidP.length)} <span>vs ${nf(paidP.length)}</span></p>` : ''}${CH.spark(ordersDayC)}</article>
        <article class="kpi"><p class="kpi__label">Ticket médio</p><p class="kpi__value">${mixed ? U.moneyMap(avgMapC) : money(avgC)}</p>${cmp ? (mixed ? `<p class="kpi__cmp"><span>vs ${U.moneyMap(avgMapP)}</span></p>` : `<p class="kpi__cmp">${delta(avgC, avgP)} <span>vs ${money(avgP)}</span></p>`) : ''}</article>
        <article class="kpi"><p class="kpi__label">Conversão <small>(pagos ÷ visitas)</small></p><p class="kpi__value">${pct(convC, 2)}</p>${cmp ? `<p class="kpi__cmp">${delta(convC, convP)} <span>vs ${pct(convP, 2)}</span></p>` : ''}</article>
      </section>
      <div class="grid grid--2-1">
        <section class="card" aria-labelledby="h-rev">
          <header class="card__head"><h2 id="h-rev">Receita por dia${mixed || fCur ? ` <small class="muted">(${cc})</small>` : ''}</h2>
            <ul class="legend">${cmp ? '<li><i class="ch-key ch-key--cur"></i>Período atual</li><li><i class="ch-key ch-key--prev"></i>Período anterior</li>' : ''}</ul></header>
          <div class="chart-box" data-chart></div>
          <details class="table-view"><summary>Ver como tabela</summary><div class="table-wrap"><table class="table"><thead><tr><th scope="col">Dia</th><th scope="col" class="num">Receita</th><th scope="col" class="num">Pedidos</th>${cmp ? '<th scope="col" class="num">Anterior</th>' : ''}</tr></thead><tbody>
            ${seriesC.map((v, i) => `<tr><td>${label(U.addDays(rg.from, i))}</td><td class="num">${money(v)}</td><td class="num">${ordersDayC[i]}</td>${cmp ? `<td class="num">${money(seriesP[i])}</td>` : ''}</tr>`).join('')}</tbody></table></div></details>
        </section>
        <section class="card" aria-labelledby="h-fun">
          <header class="card__head"><h2 id="h-fun">Funil de conversão</h2></header>
          ${CH.funnel([
            { label: `Visitas à landing${sLoc ? ' · ' + A.LOC[sLoc].short : ''}`, value: tot(statsCur, 'view_index') },
            { label: 'Abriram o editor', value: tot(statsCur, 'view_criar') },
            { label: 'Viram a prévia', value: tot(statsCur, 'view_previa') },
            { label: 'Abriram o checkout', value: tot(statsCur, 'view_checkout') },
            { label: 'Começaram o checkout', value: tot(statsCur, 'checkout_started') },
            { label: 'Pagaram', value: paidEvC },
          ])}
          <p class="card__foot">Contadores simples por página e por idioma (landing, editor, prévia, checkout e pago), gravados neste navegador. Visitas à landing só contam quando ela carrega <code>js/gift/plans.js</code>.</p>
        </section>
      </div>
      <div class="grid grid--3">
        <section class="card" aria-labelledby="h-prod"><header class="card__head"><h2 id="h-prod">Receita por produto</h2></header>
          ${CH.bars(PROD.map(([k, l, c]) => ({ label: l, value: Math.round(sum(paidCc.filter((o) => o.product === k)) * 100) / 100, cls: c, sub: `${paidCc.filter((o) => o.product === k).length} pedidos` })), { format: money })}</section>
        <section class="card" aria-labelledby="h-plan"><header class="card__head"><h2 id="h-plan">Pedidos por plano</h2></header>
          ${CH.bars(plans.map((p) => ({ label: p.name, value: paidC.filter((o) => o.plan === p.id).length, sub: U.moneyMap(U.sumBy(paidC.filter((o) => o.plan === p.id), (o) => o.totals.total)) })))}</section>
        <section class="card" aria-labelledby="h-pay"><header class="card__head"><h2 id="h-pay">Pagamento e status</h2></header>
          ${CH.bars([{ label: 'Pix', value: pix.length, sub: money(sum(pix)) }, { label: 'Cartão', value: card.length, sub: money(sum(card)) }])}
          <ul class="statlist">${Object.keys(status).map((s) => `<li><a href="#/orders?status=${s}&from=${rg.from}&to=${rg.to}">${U.statusBadge(s)}</a><b>${nf(status[s])}</b></li>`).join('')}</ul></section>
      </div>
      <div class="grid grid--2-1">
        <section class="card" aria-labelledby="h-rec"><header class="card__head"><h2 id="h-rec">Pedidos recentes</h2><a class="link" href="#/orders">Ver todos ${icon('chevr')}</a></header>
          ${cur.length ? `<div class="table-wrap"><table class="table table--compact table--cards"><thead><tr><th scope="col">Pedido</th><th scope="col">Cliente</th><th scope="col">Status</th><th scope="col" class="num">Total</th></tr></thead><tbody>
            ${cur.slice(0, 6).map((o) => `<tr><td data-label="Pedido"><span><a class="link mono" href="#/orders/${encodeURIComponent(o.id)}">${esc(o.id)}</a> ${o.demo ? U.demoBadge() : ''}<small class="muted block">${U.ago(o.createdAt)}</small></span></td><td data-label="Cliente"><span>${esc(o.customer.name || '—')}<small class="muted block">${esc(U.PRODUCT[o.product] || o.product)} · ${esc(o.planName)}</small></span></td><td data-label="Status">${U.statusBadge(o.status)}</td><td data-label="Total" class="num">${U.money(o.totals.total, o.currency)}<small class="muted block">${U.esc((A.LOC[o.locale] || A.LOC.pt).short)}</small></td></tr>`).join('')}
          </tbody></table></div>` : U.empty('Sem pedidos no período', '')}</section>
        <section class="card" aria-labelledby="h-cp"><header class="card__head"><h2 id="h-cp">Cupons no período</h2><a class="link" href="#/coupons">Gerenciar ${icon('chevr')}</a></header>
          ${Object.keys(couponUse).length ? `<ul class="statlist">${Object.entries(couponUse).sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([c, v]) => `<li><span class="mono">${esc(c)}</span><span class="muted">${v.n} usos · −${U.moneyMap(v.disc)}</span></li>`).join('')}</ul>` : '<p class="muted">Nenhum cupom usado no período.</p>'}
        </section>
      </div>`;

      CH.lineChart($('[data-chart]', el), {
        title: `Receita por dia de ${label(rg.from)} a ${label(rg.to)}`,
        labels: Array.from({ length: days }, (_, i) => label(U.addDays(rg.from, i))),
        prevLabels: cmp ? Array.from({ length: days }, (_, i) => label(U.addDays(pFrom, i))) : null,
        series: [{ name: 'Período atual', values: seriesC, cls: 'cur' }].concat(cmp ? [{ name: 'Período anterior', values: seriesP, cls: 'prev' }] : []),
        height: 300, format: money, axisFormat: (v) => U.moneyShort(v, cc),
      });

      const set = (patch) => {
        const p = { r: rg.r, from: rg.r === 'custom' ? rg.from : '', to: rg.r === 'custom' ? rg.to : '', cmp: cmp ? '' : '0', loc: fLoc, cur: fCur || 'ALL', cc: params.get('cc') || '' };
        Object.assign(p, patch);
        const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v)).toString();
        ctx.go('#/dashboard' + (qs ? '?' + qs : ''));
      };
      $$('[data-r]', el).forEach((b) => b.addEventListener('click', () => set({ r: b.dataset.r, from: b.dataset.r === 'custom' ? rg.from : '', to: b.dataset.r === 'custom' ? rg.to : '' })));
      const fromI = $('[data-from]', el), toI = $('[data-to]', el);
      [fromI, toI].forEach((i) => i.addEventListener('change', () => { if (fromI.value && toI.value) set({ r: 'custom', from: fromI.value, to: toI.value }); }));
      $('[data-loc]', el).addEventListener('change', (e) => set({ loc: e.target.value, cur: '' }));
      $('[data-cur]', el).addEventListener('change', (e) => set({ cur: e.target.value || 'ALL', loc: '' }));
      const ccs = $('[data-cc]', el); if (ccs) ccs.addEventListener('change', (e) => set({ cc: e.target.value }));
      $('[data-cmp]', el).addEventListener('change', (e) => set({ cmp: e.target.checked ? '' : '0' }));
      const hn = $('[data-hide-note]', el); if (hn) hn.addEventListener('click', () => { sessionStorage.setItem('lc.admin.hideAuthNote', '1'); hn.closest('.callout').remove(); });
      const sd = $('[data-seed]', el); if (sd) sd.addEventListener('click', () => A.views.backup.seed(ctx));
    },
  };
})();
