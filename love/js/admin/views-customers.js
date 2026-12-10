/* Love Cupido · painel admin · Clientes (derivados dos pedidos: e-mail = cliente) */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon, money, nf } = U;
  const state = { page: 1, sort: { key: 'ltv', dir: -1 } };

  function derive(orders) {
    const m = new Map();
    orders.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach((o) => {
      const key = o.customer.email || ('sem-email:' + (o.customer.name || o.id));
      let c = m.get(key);
      if (!c) { c = { key, email: o.customer.email, name: o.customer.name, orders: [], ltv: 0, ltvBy: {}, paidBy: {}, paid: 0, first: o.createdAt, last: o.createdAt, products: new Set(), demo: true }; m.set(key, c); }
      c.orders.push(o);
      if (o.customer.name) c.name = o.customer.name;
      if (o.status === 'pago') { c.ltv += o.totals.total; c.paid++; c.ltvBy[o.currency] = (c.ltvBy[o.currency] || 0) + o.totals.total; c.paidBy[o.currency] = (c.paidBy[o.currency] || 0) + 1; }
      c.last = o.createdAt;
      c.products.add(o.product);
      if (!o.demo) c.demo = false;
    });
    // ordenação por LTV: equivalente em BRL quando houver cotações em Ajustes; senão soma bruta (só para ordenar, nunca exibida)
    m.forEach((c) => { const e = U.brlEquivalent(c.ltvBy); c.ltv = e != null ? e : Object.values(c.ltvBy).reduce((a, v) => a + v, 0); });
    return [...m.values()];
  }
  A.views.customers = {
    watch: ['orders', 'all'],
    derive,
    async render(el, { id, params }, ctx) {
      const orders = await DB.orders.list();
      const all = derive(orders);
      let q = params.get('q') || '', seg = params.get('seg') || '';
      const ltvTot = {}, ltvCnt = {};
      all.forEach((c) => Object.keys(c.ltvBy).forEach((k) => { ltvTot[k] = (ltvTot[k] || 0) + c.ltvBy[k]; ltvCnt[k] = (ltvCnt[k] || 0) + 1; }));
      const repeat = all.filter((c) => c.paid > 1).length;
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Clientes</h1><p class="page-sub">Montados a partir dos pedidos (um cliente por e-mail). Sem cadastro separado.</p></div>
          <div class="page-actions"><button type="button" class="btn btn--ghost" data-export>${icon('download')} Exportar CSV</button></div></div>
        <section class="kpis kpis--3" aria-label="Resumo">
          <article class="kpi"><p class="kpi__label">Clientes</p><p class="kpi__value">${nf(all.length)}</p></article>
          <article class="kpi"><p class="kpi__label">Valor médio por cliente (LTV)</p><p class="kpi__value">${U.moneyMap(U.avgMap(ltvTot, ltvCnt))}</p></article>
          <article class="kpi"><p class="kpi__label">Compraram mais de uma vez</p><p class="kpi__value">${nf(repeat)} <small>${all.length ? U.pct(repeat / all.length) : '0%'}</small></p></article>
        </section>
        <div class="toolbar" role="search">
          <label class="field field--grow"><span class="sr-only">Buscar clientes</span><span class="input-ic">${icon('search')}<input class="input" type="search" data-q value="${esc(q)}" placeholder="Nome ou e-mail"></span></label>
          <label class="field field--inline"><span class="field__label">Segmento</span><select class="input" data-seg><option value="">Todos</option><option value="repeat"${seg === 'repeat' ? ' selected' : ''}>Recorrentes (2+ pedidos pagos)</option><option value="none"${seg === 'none' ? ' selected' : ''}>Sem pedido pago</option><option value="real"${seg === 'real' ? ' selected' : ''}>Reais (checkout)</option></select></label>
        </div>
        <div data-list></div>`;
      const listEl = $('[data-list]', el);
      let filtered = [];
      function paint() {
        const f = U.fold(q);
        filtered = all.filter((c) => (!f || U.fold(c.name + ' ' + c.email).includes(f)) && (!seg || (seg === 'repeat' ? c.paid > 1 : seg === 'none' ? !c.paid : !c.demo)));
        const get = { name: (c) => U.fold(c.name || c.email), orders: (c) => c.orders.length, ltv: (c) => c.ltv, last: (c) => c.last, first: (c) => c.first }[state.sort.key];
        filtered.sort((a, b) => { const x = get(a), y = get(b); return (x < y ? -1 : x > y ? 1 : 0) * state.sort.dir; });
        if (!all.length) { listEl.innerHTML = U.empty('Nenhum cliente ainda', 'Clientes aparecem quando há pedidos.'); return; }
        if (!filtered.length) { listEl.innerHTML = U.empty('Nenhum cliente encontrado', ''); return; }
        const pg = U.paginate(filtered, state.page, 20); state.page = pg.page;
        listEl.innerHTML = `<div class="table-wrap"><table class="table table--rows table--cards"><thead><tr>
          ${U.sortTh('name', 'Cliente', state.sort)}${U.sortTh('orders', 'Pedidos', state.sort, 'num')}${U.sortTh('ltv', 'Valor pago (LTV)', state.sort, 'num')}<th scope="col">Produtos</th>${U.sortTh('first', 'Primeiro pedido', state.sort)}${U.sortTh('last', 'Último pedido', state.sort)}</tr></thead>
          <tbody>${pg.slice.map((c) => `<tr data-key="${esc(c.key)}" tabindex="0" aria-label="${esc(c.name || c.email)}, abrir histórico">
            <td data-label="Cliente"><span class="avatar avatar--sm" aria-hidden="true">${esc((c.name || c.email || '?').slice(0, 1).toUpperCase())}</span> <span><b>${esc(c.name || '—')}</b> ${c.demo ? U.demoBadge() : ''}<small class="muted block">${esc(c.email || 'sem e-mail')}</small></span></td>
            <td data-label="Pedidos" class="num">${c.orders.length}${c.paid !== c.orders.length ? `<small class="muted block">${c.paid} pagos</small>` : ''}</td>
            <td data-label="LTV" class="num"><b>${U.moneyMap(c.ltvBy)}</b></td>
            <td data-label="Produtos">${[...c.products].map((p) => esc(U.PRODUCT[p] || p)).join(', ')}</td>
            <td data-label="Primeiro">${U.fmtDate(c.first)}</td><td data-label="Último">${U.fmtDate(c.last)}<small class="muted block">${U.ago(c.last)}</small></td></tr>`).join('')}</tbody></table></div>${pg.html}`;
      }
      const sync = U.debounce(() => { state.page = 1; ctx.setQuery({ q, seg }); paint(); }, 200);
      $('[data-q]', el).addEventListener('input', (e) => { q = e.target.value; sync(); });
      $('[data-seg]', el).addEventListener('change', (e) => { seg = e.target.value; sync(); });
      $('[data-export]', el).addEventListener('click', () => {
        U.download(`clientes-${U.dayISO()}.csv`, U.csv(filtered, [
          { label: 'Nome', key: 'name' }, { label: 'E-mail', key: 'email' }, { label: 'Pedidos', get: (c) => c.orders.length }, { label: 'Pedidos pagos', key: 'paid' },
          { label: 'Valor pago (por moeda)', get: (c) => A.CURS.filter((k) => c.ltvBy[k]).map((k) => k + ' ' + c.ltvBy[k]).join(' + ') }, { label: 'Primeiro pedido', get: (c) => U.fmtDate(c.first) }, { label: 'Último pedido', get: (c) => U.fmtDate(c.last) },
          { label: 'Produtos', get: (c) => [...c.products].join(', ') }, { label: 'Demonstração', get: (c) => c.demo ? 'sim' : 'não' }]), 'text/csv;charset=utf-8');
        U.toast(`${filtered.length} clientes exportados.`); DB.audit.log('customers.export', `${filtered.length} clientes`, 'CSV');
      });
      listEl.addEventListener('click', (e) => {
        const s = e.target.closest('[data-sort]'); if (s) { const k = s.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'name' ? 1 : -1) }; paint(); return; }
        const p = e.target.closest('[data-page]'); if (p && !p.disabled) { state.page = +p.dataset.page; paint(); return; }
        const tr = e.target.closest('tr[data-key]'); if (tr) open(tr.dataset.key);
      });
      listEl.addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-key]'); if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(tr.dataset.key); } });
      function open(key) {
        const c = all.find((x) => x.key === key || x.email === key);
        if (!c) { U.toast('Cliente não encontrado.', 'error'); return; }
        ctx.setId(c.email || c.key);
        const dr = U.drawer({ kicker: 'Cliente', title: c.name || c.email, onClose: () => ctx.setId('') });
        const avgM = U.avgMap(c.ltvBy, c.paidBy);
        dr.body.innerHTML = `
          <div class="dr-status">${c.demo ? U.demoBadge() : ''}<span class="muted">${esc(c.email || 'sem e-mail')}</span></div>
          <div class="mini-kpis"><div><small>Valor pago</small><b>${U.moneyMap(c.ltvBy)}</b></div><div><small>Pedidos</small><b>${c.orders.length}</b></div><div><small>Ticket médio</small><b>${U.moneyMap(avgM)}</b></div><div><small>Cliente desde</small><b>${U.fmtDate(c.first)}</b></div></div>
          <div class="dr-actions">${c.email ? `<button type="button" class="btn btn--ghost btn--sm" data-copy>${icon('copy')} Copiar e-mail</button><a class="btn btn--ghost btn--sm" href="#/orders?q=${encodeURIComponent(c.email)}">${icon('orders')} Ver nos pedidos</a>` : ''}</div>
          <section class="dr-sec"><h3>Histórico</h3><ul class="history">${c.orders.slice().reverse().map((o) => `<li><button type="button" class="history__btn" data-order="${esc(o.id)}"><span><b class="mono">${esc(o.id)}</b><small class="muted block">${U.fmtDateTime(o.createdAt)} · ${esc(U.PRODUCT[o.product] || o.product)} · ${esc(o.planName)}${o.gift && o.gift.to ? ` · para ${esc(o.gift.to)}` : ''}</small></span><span class="history__r">${U.statusBadge(o.status)}<b>${U.money(o.totals.total, o.currency)}</b></span></button></li>`).join('')}</ul></section>`;
        const cp = dr.body.querySelector('[data-copy]'); if (cp) cp.addEventListener('click', async () => U.toast(await U.copy(c.email) ? 'E-mail copiado.' : 'Não deu para copiar.', 'info'));
        dr.body.addEventListener('click', (e) => { const b = e.target.closest('[data-order]'); if (b) A.views.orders.detail(b.dataset.order, ctx); });
      }
      paint();
      if (id && !document.querySelector('dialog.drawer[open]')) open(id);
    },
  };
})();
