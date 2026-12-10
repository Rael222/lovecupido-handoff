/* Love Cupido · painel admin · Pedidos (lista, filtros, detalhe, status, notas, reenvio, CSV) */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon, money, nf } = U;
  const PER = 20;
  const state = { page: 1, sort: { key: 'createdAt', dir: -1 }, selected: new Set() };

  const numCsv = (o, v) => (A.ZERO[o.currency] ? String(Math.round(v)) : Number(v).toFixed(2).replace('.', ','));   // KRW/JPY sem casas
  const CSV_COLS = [
    { label: 'Pedido', key: 'id' }, { label: 'Criado em', get: (o) => U.fmtDateTime(o.createdAt) }, { label: 'Pago em', get: (o) => o.paidAt ? U.fmtDateTime(o.paidAt) : '' },
    { label: 'Status', key: 'status' }, { label: 'Idioma', get: (o) => o.locale }, { label: 'Moeda', get: (o) => o.currency }, { label: 'Cliente', get: (o) => o.customer.name }, { label: 'E-mail', get: (o) => o.customer.email },
    { label: 'Produto', get: (o) => U.PRODUCT[o.product] || o.product }, { label: 'Plano', get: (o) => o.planName || o.plan },
    { label: 'Cupom', get: (o) => o.coupon ? o.coupon.code : '' }, { label: 'Preço', get: (o) => numCsv(o, o.totals.base) },
    { label: 'Desconto', get: (o) => numCsv(o, o.totals.discount) }, { label: 'Total', get: (o) => numCsv(o, o.totals.total) },
    { label: 'Pagamento', get: (o) => o.methodLabel }, { label: 'Provedor', get: (o) => o.provider }, { label: 'Ref. externa', get: (o) => o.extRef }, { label: 'Parcelas', get: (o) => o.totals.installments }, { label: 'Link do presente', get: (o) => (o.gift && o.gift.link) || '' },
    { label: 'Demonstração', get: (o) => o.demo ? 'sim' : 'não' },
  ];
  function exportCSV(list, name) {
    U.download(name || `pedidos-${U.dayISO()}.csv`, U.csv(list, CSV_COLS), 'text/csv;charset=utf-8');
    U.toast(`${nf(list.length)} pedidos exportados.`);
    DB.audit.log('orders.export', `${list.length} pedidos`, 'CSV');
  }

  function filterList(all, f) {
    const q = U.fold(f.q || '');
    return all.filter((o) => {
      if (f.status && o.status !== f.status) return false;
      if (f.plan && o.plan !== f.plan) return false;
      if (f.product && o.product !== f.product) return false;
      if (f.method && o.method !== f.method) return false;
      if (f.locale && o.locale !== f.locale) return false;
      if (f.currency && o.currency !== f.currency) return false;
      if (f.provider && o.provider !== f.provider) return false;
      if (f.demo === 'real' && o.demo) return false;
      if (f.demo === 'demo' && !o.demo) return false;
      const d = U.dayISO(o.createdAt);
      if (f.from && d < f.from) return false;
      if (f.to && d > f.to) return false;
      if (q && !U.fold([o.id, o.customer.name, o.customer.email, o.gift && o.gift.slug, o.coupon && o.coupon.code, o.extRef].join(' ')).includes(q)) return false;
      return true;
    });
  }
  function sortList(list, s) {
    const get = { createdAt: (o) => o.createdAt, total: (o) => o.totals.total, customer: (o) => U.fold(o.customer.name || o.customer.email), status: (o) => o.status, id: (o) => o.id }[s.key];
    return list.slice().sort((a, b) => { const x = get(a), y = get(b); return (x < y ? -1 : x > y ? 1 : 0) * s.dir; });
  }

  A.views.orders = {
    watch: ['orders', 'all'],
    async render(el, { id, params }, ctx) {
      const all = await DB.orders.list();
      const plans = window.LCGiftPlans.allPlans || window.LCGiftPlans.plans;
      const f = { q: params.get('q') || '', status: params.get('status') || '', plan: params.get('plan') || '', product: params.get('product') || '', method: params.get('method') || '', demo: params.get('demo') || '', locale: params.get('locale') || '', currency: params.get('currency') || '', provider: params.get('provider') || '', from: params.get('from') || '', to: params.get('to') || '' };
      const sel = (name, opts, labelTxt) => `<label class="field field--inline"><span class="field__label">${labelTxt}</span><select class="input" data-f="${name}"><option value="">Todos</option>${opts.map(([v, l]) => `<option value="${v}"${f[name] === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Pedidos</h1><p class="page-sub" data-count></p></div>
          <div class="page-actions"><button type="button" class="btn btn--ghost" data-export>${icon('download')} Exportar CSV</button></div></div>
        <div class="toolbar toolbar--stack" role="search">
          <label class="field field--grow"><span class="sr-only">Buscar pedidos</span><span class="input-ic">${icon('search')}<input class="input" type="search" data-f="q" value="${esc(f.q)}" placeholder="Pedido, nome, e-mail, link ou cupom"></span></label>
          ${sel('status', DB.STATUSES.map((s) => [s, U.STATUS[s][0]]), 'Status')}
          ${sel('plan', plans.map((p) => [p.id, p.name]), 'Plano')}
          ${sel('product', Object.entries(U.PRODUCT), 'Produto')}
          ${sel('method', [['pix', 'Pix'], ['card', 'Cartão']], 'Pagamento')}
          ${sel('demo', [['real', 'Reais (checkout)'], ['demo', 'Demonstração']], 'Origem')}
          ${sel('locale', Object.values(A.LOC).map((l) => [l.code, l.label]), 'Idioma')}
          ${sel('currency', A.CURS.map((c) => [c, c]), 'Moeda')}
          ${sel('provider', [['demo', 'Demonstração'], ['kiwify', 'Kiwify']], 'Provedor')}
          <label class="field field--inline"><span class="field__label">De</span><input class="input" type="date" data-f="from" value="${f.from}"></label>
          <label class="field field--inline"><span class="field__label">Até</span><input class="input" type="date" data-f="to" value="${f.to}"></label>
          <button type="button" class="btn btn--text" data-clear>Limpar filtros</button>
        </div>
        <div class="bulk" data-bulk hidden><span data-bulk-n></span>
          ${ctx.can('write') ? `<label class="field field--inline"><span class="field__label">Mudar status para</span><select class="input" data-bulk-status><option value="">Escolha…</option>${DB.STATUSES.map((s) => `<option value="${s}">${U.STATUS[s][0]}</option>`).join('')}</select></label>` : ''}
          <button type="button" class="btn btn--ghost btn--sm" data-bulk-export>${icon('download')} Exportar selecionados</button><button type="button" class="btn btn--text btn--sm" data-bulk-clear>Limpar seleção</button></div>
        <div data-list></div>`;

      const listEl = $('[data-list]', el);
      let filtered = [];
      function paint() {
        filtered = sortList(filterList(all, f), state.sort);
        const revMap = U.sumBy(filtered.filter((o) => o.status === 'pago'), (o) => o.totals.total);
        $('[data-count]', el).textContent = `${nf(filtered.length)} de ${nf(all.length)} pedidos · ${U.moneyMap(revMap)} pagos no filtro (totais separados por moeda)`;
        if (!all.length) { listEl.innerHTML = U.empty('Nenhum pedido ainda', 'Os pedidos feitos no checkout (demonstração) aparecem aqui. Você também pode gerar dados de demonstração em Backup e dados.', '<a class="btn btn--primary btn--sm" href="#/backup">Ir para Backup e dados</a>'); return; }
        if (!filtered.length) { listEl.innerHTML = U.empty('Nenhum pedido com esses filtros', 'Tente limpar a busca ou mudar o período.'); return; }
        const pg = U.paginate(filtered, state.page, PER); state.page = pg.page;
        const allSel = pg.slice.every((o) => state.selected.has(o.id));
        listEl.innerHTML = `<div class="table-wrap"><table class="table table--rows table--cards">
          <thead><tr><th scope="col" class="cell-check"><input type="checkbox" data-selall aria-label="Selecionar pedidos desta página" ${allSel ? 'checked' : ''}></th>
            ${U.sortTh('id', 'Pedido', state.sort)}${U.sortTh('createdAt', 'Data', state.sort)}${U.sortTh('customer', 'Cliente', state.sort)}<th scope="col">Produto · plano</th><th scope="col">Pagamento</th>${U.sortTh('status', 'Status', state.sort)}${U.sortTh('total', 'Total', state.sort, 'num')}</tr></thead>
          <tbody>${pg.slice.map((o) => `<tr data-id="${esc(o.id)}" tabindex="0" aria-label="Pedido ${esc(o.id)}, abrir detalhes">
            <td class="cell-check"><input type="checkbox" data-sel="${esc(o.id)}" aria-label="Selecionar ${esc(o.id)}" ${state.selected.has(o.id) ? 'checked' : ''}></td>
            <td data-label="Pedido"><span class="mono">${esc(o.id)}</span> ${o.demo ? U.demoBadge() : ''}<small class="muted block">${U.localeBadge(o)}${o.provider === 'kiwify' ? ' <span class="badge badge--info">Kiwify</span>' : ''}</small></td>
            <td data-label="Data">${U.fmtDateTime(o.createdAt)}<small class="muted block">${U.ago(o.createdAt)}</small></td>
            <td data-label="Cliente">${esc(o.customer.name || '—')}<small class="muted block">${esc(o.customer.email)}</small></td>
            <td data-label="Produto">${esc(U.PRODUCT[o.product] || o.product)}<small class="muted block">${esc(o.planName || o.plan)}${o.coupon ? ` · ${esc(o.coupon.code)}` : ''}</small></td>
            <td data-label="Pagamento">${esc(o.methodLabel)}</td>
            <td data-label="Status">${U.statusBadge(o.status)}</td>
            <td data-label="Total" class="num"><b>${U.money(o.totals.total, o.currency)}</b></td></tr>`).join('')}</tbody></table></div>${pg.html}`;
        paintBulk();
      }
      function paintBulk() {
        const n = state.selected.size, b = $('[data-bulk]', el);
        b.hidden = !n; $('[data-bulk-n]', el).textContent = `${n} selecionado${n > 1 ? 's' : ''}`;
      }
      const sync = U.debounce(() => { state.page = 1; ctx.setQuery(f); paint(); }, 200);
      $$('[data-f]', el).forEach((i) => i.addEventListener(i.tagName === 'SELECT' || i.type === 'date' ? 'change' : 'input', () => { f[i.dataset.f] = i.value; sync(); }));
      $('[data-clear]', el).addEventListener('click', () => { Object.keys(f).forEach((k) => { f[k] = ''; }); $$('[data-f]', el).forEach((i) => { i.value = ''; }); state.page = 1; ctx.setQuery({}); paint(); });
      $('[data-export]', el).addEventListener('click', () => exportCSV(filtered));
      $('[data-bulk-export]', el).addEventListener('click', () => exportCSV(all.filter((o) => state.selected.has(o.id)), `pedidos-selecionados-${U.dayISO()}.csv`));
      $('[data-bulk-clear]', el).addEventListener('click', () => { state.selected.clear(); paint(); });
      const bs = $('[data-bulk-status]', el);
      if (bs) bs.addEventListener('change', async () => {
        const st = bs.value; if (!st) return;
        const ids = [...state.selected];
        const ok = await U.confirm({ title: 'Mudar status em lote', message: `Mudar ${ids.length} pedido(s) para "${U.STATUS[st][0]}"? Isso só muda o rótulo: nenhum valor é cobrado ou estornado.`, confirmText: 'Mudar status', danger: st === 'cancelado' || st === 'reembolsado' });
        bs.value = '';
        if (!ok) return;
        try { for (const i of ids) await DB.orders.setStatus(i, st, 'em lote'); state.selected.clear(); U.toast(`${ids.length} pedido(s) atualizados.`); ctx.refresh(); } catch (e) { U.err(e); }
      });
      listEl.addEventListener('click', (e) => {
        const s = e.target.closest('[data-sort]');
        if (s) { const k = s.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'customer' || k === 'status' ? 1 : -1) }; paint(); return; }
        const p = e.target.closest('[data-page]');
        if (p && !p.disabled) { state.page = +p.dataset.page; paint(); listEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
        if (e.target.closest('[data-selall]')) { const on = e.target.checked; $$('[data-sel]', listEl).forEach((c) => { c.checked = on; if (on) state.selected.add(c.dataset.sel); else state.selected.delete(c.dataset.sel); }); paintBulk(); return; }
        if (e.target.closest('[data-sel]')) { const c = e.target; if (c.checked) state.selected.add(c.dataset.sel); else state.selected.delete(c.dataset.sel); paintBulk(); return; }
        if (e.target.closest('.cell-check')) return;
        const tr = e.target.closest('tr[data-id]');
        if (tr) open(tr.dataset.id);
      });
      listEl.addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr && e.target === tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(tr.dataset.id); } });
      function open(oid) { ctx.setId(oid); A.views.orders.detail(oid, ctx, () => { ctx.setId(''); }); }

      paint();
      if (params.get('export') === '1') { exportCSV(filtered); ctx.setQuery(Object.assign({}, f)); }
      if (id && !document.querySelector('dialog.drawer[open]')) A.views.orders.detail(id, ctx, () => ctx.setId(''));
    },

    /** painel de detalhe (também usado por Clientes e pela busca) */
    async detail(id, ctx, onClose) {
      const o0 = await DB.orders.get(id);
      if (!o0) { U.toast(`Pedido ${id} não encontrado.`, 'error'); if (onClose) onClose(); return; }
      const dr = U.drawer({ kicker: 'Pedido', title: o0.id, onClose });
      let unsub = null;
      async function paint() {
        const o = await DB.orders.get(id);
        if (!o) { dr.close(); return; }
        const t = o.totals, g = o.gift || {};
        const money = (v) => U.money(v, o.currency), canMark = ctx.can('write') && o.status !== 'pago';
        const draft = g.draftId && window.LCGiftStore ? LCGiftStore.get(g.draftId) : null;
        const linkSt = g.draftId ? await DB.gifts.statusOf(g.draftId) : 'active';
        const canW = ctx.can('write');
        dr.body.innerHTML = `
          <div class="dr-status">${U.statusBadge(o.status)} ${o.demo ? U.demoBadge() : ''}${U.localeBadge(o)} <span class="muted">${U.fmtDateTime(o.createdAt)} · ${esc(o.source === 'seed' ? 'gerado (demonstração)' : o.source === 'webhook' ? 'evento colado (Kiwify)' : o.provider === 'kiwify' ? 'checkout → Kiwify' : 'checkout (pagamento simulado)')}</span></div>
          ${canW ? `<div class="dr-row"><label class="field field--inline"><span class="field__label">Status</span><select class="input" data-status>${DB.STATUSES.map((s) => `<option value="${s}"${s === o.status ? ' selected' : ''}>${U.STATUS[s][0]}</option>`).join('')}</select></label><button type="button" class="btn btn--primary btn--sm" data-status-save>Aplicar</button></div>
            <p class="field__help">Status são só rótulos neste painel: nenhum valor é cobrado, estornado ou reembolsado de verdade.</p>` : ''}
          <div class="dr-actions">
            <button type="button" class="btn btn--ghost btn--sm" data-copy ${g.link ? '' : 'disabled'}>${icon('copy')} Copiar link</button>
            <button type="button" class="btn btn--ghost btn--sm" data-open ${draft ? '' : 'disabled'} title="${draft ? 'Abrir o presente' : 'O rascunho deste presente não está neste navegador'}">${icon('external')} Abrir presente</button>
            <button type="button" class="btn btn--ghost btn--sm" data-qr ${g.link ? '' : 'disabled'}>${icon('qr')} QR Code</button>
            <button type="button" class="btn btn--ghost btn--sm" data-mail ${o.customer.email ? '' : 'disabled'}>${icon('mail')} Enviar link por e-mail (${esc((A.LOC[o.locale] || A.LOC.pt).short)})</button>
            <button type="button" class="btn btn--ghost btn--sm" data-wa ${g.link ? '' : 'disabled'}>${icon('chat')} Enviar link por WhatsApp (${esc((A.LOC[o.locale] || A.LOC.pt).short)})</button>
          </div>
          <section class="dr-sec"><h3>Cliente</h3>
            <dl class="dl"><div><dt>Nome</dt><dd>${esc(o.customer.name || '—')}</dd></div><div><dt>E-mail</dt><dd>${o.customer.email ? `<a class="link" href="#/customers/${encodeURIComponent(o.customer.email)}">${esc(o.customer.email)}</a>` : '—'}</dd></div></dl>
            ${canW ? '<button type="button" class="btn btn--text btn--sm" data-edit-cust>' + icon('edit') + ' Editar cliente</button>' : ''}</section>
          <section class="dr-sec"><h3>Itens e valores</h3>
            <dl class="dl dl--money">
              <div><dt>${esc(o.productName || U.PRODUCT[o.product])} · plano ${esc(o.planName || o.plan)}</dt><dd>${money(t.base)}</dd></div>
              ${t.old ? `<div class="muted"><dt>Preço "de"</dt><dd><s>${money(t.old)}</s></dd></div>` : ''}
              ${o.coupon ? `<div><dt>Cupom <span class="mono">${esc(o.coupon.code)}</span>${o.coupon.value ? ` (${o.coupon.type === 'pct' ? o.coupon.value + '%' : money(o.coupon.value)})` : ''}</dt><dd>− ${money(t.discount)}</dd></div>` : ''}
              <div class="dl__total"><dt>Total</dt><dd>${money(t.total)}</dd></div>
              <div><dt>Pagamento</dt><dd>${esc(o.methodLabel)}${t.installments > 1 && t.charged !== t.total ? ` · ${money(t.charged)} com juros` : ''}</dd></div>
              <div><dt>Pago em</dt><dd>${o.paidAt ? U.fmtDateTime(o.paidAt) : '—'}</dd></div>
            </dl></section>
          <section class="dr-sec"><h3>Provedor de pagamento</h3>
            <dl class="dl"><div><dt>Provedor</dt><dd>${o.provider === 'kiwify' ? 'Kiwify (checkout hospedado)' : 'Demonstração (nenhum pagamento real)'}</dd></div>
              <div><dt>Referência externa</dt><dd>${canW ? `<span class="input-row"><input class="input input--sm mono" data-extref value="${esc(o.extRef)}" maxlength="120" placeholder="id do pedido na Kiwify" aria-label="Referência externa"><button type="button" class="btn btn--ghost btn--sm" data-extref-save>Salvar</button></span>` : `<span class="mono">${esc(o.extRef || '—')}</span>`}</dd></div></dl>
            ${canMark ? `<button type="button" class="btn btn--primary btn--sm" data-markpaid>${icon('check')} Marcar como pago (manual)</button><p class="field__help">Use quando você já viu a venda aprovada no painel do provedor. Fica registrado na linha do tempo e na auditoria; nenhum dinheiro é movimentado por aqui.</p>` : ''}
            ${o.provider === 'kiwify' && o.status === 'pendente' ? '<p class="callout callout--info">' + icon('info') + '<span>Aguardando confirmação: sem servidor não há webhook automático. Marque como pago manualmente ou cole o evento em Pagamentos / Kiwify.</span></p>' : ''}</section>
          <section class="dr-sec"><h3>Presente</h3>
            <dl class="dl"><div><dt>Casal</dt><dd>${esc(g.from || '—')} → ${esc(g.to || '—')}</dd></div>
              <div><dt>Endereço</dt><dd class="mono break">${esc(g.slug ? (window.LCGiftPlans.giftBase + g.slug) : '—')}</dd></div>
              <div><dt>Link desta demonstração</dt><dd class="mono break">${esc(g.link || '—')}</dd></div>
              <div><dt>Rascunho</dt><dd>${draft ? `${esc(LCGiftStore.draftName(draft.config))} · ${draft.config.photos.length} fotos · ${U.ago(draft.updatedAt)} <a class="link" href="#/gifts?q=${encodeURIComponent(g.draftId)}">ver em Presentes</a>` : `<span class="muted">${o.demo ? 'presente fictício (demonstração)' : 'não está neste navegador'}</span>`}</dd></div>
              <div><dt>Link</dt><dd>${U.giftBadge(linkSt)}</dd></div></dl></section>
          <section class="dr-sec"><h3>Notas internas</h3>
            ${o.notes.length ? `<ul class="notes">${o.notes.slice().reverse().map((n) => `<li><p>${esc(n.text)}</p><small class="muted">${esc(n.by.name)} · ${U.fmtDateTime(n.at)}</small></li>`).join('')}</ul>` : '<p class="muted">Nenhuma nota.</p>'}
            ${canW ? `<div class="note-form"><label class="sr-only" for="note-in">Nova nota</label><textarea id="note-in" class="input" rows="2" maxlength="2000" placeholder="Escreva uma nota para a equipe…"></textarea><button type="button" class="btn btn--ghost btn--sm" data-note>${icon('note')} Adicionar nota</button></div>` : ''}</section>
          <section class="dr-sec"><h3>Linha do tempo</h3>
            <ol class="timeline">${o.timeline.slice().reverse().map((e) => `<li class="timeline__i timeline__i--${esc(e.type)}"><p>${esc(e.text)}</p><small class="muted">${esc(e.by ? e.by.name : '')} · ${U.fmtDateTime(e.at)}</small></li>`).join('')}</ol></section>
          ${ctx.can('backup') ? `<section class="dr-sec dr-danger"><button type="button" class="btn btn--danger-ghost btn--sm" data-del>${icon('trash')} Excluir pedido</button><small class="muted">Só para limpar testes. Fica registrado na auditoria.</small></section>` : ''}`;
        const B = (s) => dr.body.querySelector(s);
        const giftLink = () => g.link || '';
        if (B('[data-status-save]')) B('[data-status-save]').addEventListener('click', async () => {
          const st = B('[data-status]').value; if (st === o.status) return;
          const danger = st === 'cancelado' || st === 'reembolsado';
          const ok = await U.confirm({ title: `Marcar como ${U.STATUS[st][0].toLowerCase()}?`, message: `${o.id}: ${U.STATUS[o.status][0]} → ${U.STATUS[st][0]}. Isto só muda o rótulo do pedido; nenhum dinheiro é movimentado${st === 'reembolsado' ? ' (o reembolso real seria feito no provedor de pagamento)' : ''}.`, confirmText: 'Mudar status', danger });
          if (!ok) return;
          try { await DB.orders.setStatus(o.id, st); U.toast('Status atualizado.'); paint(); } catch (e) { U.err(e); }
        });
        if (B('[data-extref-save]')) B('[data-extref-save]').addEventListener('click', async () => { try { await DB.orders.setExternal(o.id, { extRef: B('[data-extref]').value, provider: o.provider === 'kiwify' || B('[data-extref]').value ? 'kiwify' : 'demo' }); U.toast('Referência salva.'); paint(); } catch (e) { U.err(e); } });
        if (B('[data-markpaid]')) B('[data-markpaid]').addEventListener('click', async () => {
          const ok = await U.confirm({ title: 'Marcar como pago (manual)?', message: `${o.id}: ${U.STATUS[o.status][0]} → Pago. Só use depois de confirmar a venda no provedor. O pedido passa a contar na receita e a validade do plano 24h começa agora.`, confirmText: 'Marcar como pago' });
          if (!ok) return;
          try { await DB.orders.markPaidManual(o.id, B('[data-extref]') ? B('[data-extref]').value : ''); U.toast('Pedido marcado como pago.'); paint(); } catch (e) { U.err(e); }
        });
        B('[data-copy]').addEventListener('click', async () => U.toast(await U.copy(giftLink()) ? 'Link copiado.' : 'Não deu para copiar.', 'info'));
        B('[data-open]').addEventListener('click', () => { if (draft) window.open(giftLink() + (giftLink().includes('?') ? '&' : '?') + 'adm=1', '_blank', 'noopener'); });
        B('[data-qr]').addEventListener('click', () => qrModal(giftLink(), g.slug || o.id));
        B('[data-mail]').addEventListener('click', () => resend('mail', o));
        B('[data-wa]').addEventListener('click', () => resend('wa', o));
        if (B('[data-edit-cust]')) B('[data-edit-cust]').addEventListener('click', () => editCustomer(o, paint));
        if (B('[data-note]')) B('[data-note]').addEventListener('click', async () => {
          const v = B('#note-in').value;
          try { await DB.orders.addNote(o.id, v); U.toast('Nota adicionada.'); paint(); } catch (e) { U.err(e); }
        });
        if (B('[data-del]')) B('[data-del]').addEventListener('click', async () => {
          const ok = await U.confirm({ title: 'Excluir pedido?', message: `O pedido ${o.id} sai da lista e dos números do dashboard. Não dá para desfazer (exceto por um backup).`, confirmText: 'Excluir', danger: true, requireText: o.id });
          if (!ok) return;
          try { await DB.orders.remove(o.id); U.toast('Pedido excluído.'); dr.close(); ctx.refresh(); } catch (e) { U.err(e); }
        });
      }
      await paint();
      unsub = DB.on('change', (col) => { if ((col === 'orders' || col === 'gifts') && dr.el.open && !document.querySelector('dialog.modal[open]')) paint(); });
      dr.el.addEventListener('close', () => { if (unsub) unsub(); });
    },
  };

  function qrModal(link, name) {
    const svg = window.LCQR.toSVG(link, { ecl: 'M', title: 'QR Code do presente', color: '#2A0E18' });
    U.modal({
      title: 'QR Code do presente', size: 'sm',
      body: `<div class="qr-box">${svg}</div><p class="mono break small">${esc(link)}</p><p class="field__help">Gerado aqui mesmo, sem serviço externo.</p>`,
      actions: '<button type="button" class="btn btn--ghost" data-close>Fechar</button><button type="button" class="btn btn--primary" data-dl>Baixar SVG</button>',
      onOpen: (d) => d.querySelector('[data-dl]').addEventListener('click', () => U.download(`qr-${String(name).replace(/[^a-z0-9-]+/gi, '-')}.svg`, svg, 'image/svg+xml')),
    });
  }
  A.views.orders.qrModal = qrModal;

  /** modelos de mensagem no IDIOMA DO CLIENTE (pt/ko/ja/en). O link mailto:/WhatsApp só é montado no clique, e nada é enviado sozinho. */
  const TPL = {
    pt: { subject: (b, id) => `Seu presente ${b} está pronto (pedido ${id})`, body: (n, b, to, link, id, help) => `Oi${n ? ' ' + n : ''}! Aqui é da ${b}.\n\nO presente ${to ? `para ${to} ` : ''}está pronto. Este é o link:\n${link}\n\nPedido ${id}.${help ? `\nQualquer dúvida: ${help}` : ''}\n\nCom carinho,\nEquipe ${b}`, cc: '55' },
    ko: { subject: (b, id) => `${b} 선물이 준비됐어요 (주문 ${id})`, body: (n, b, to, link, id, help) => `안녕하세요${n ? ' ' + n + '님' : ''}! ${b}입니다.\n\n${to ? to + '님께 보내는 ' : ''}선물이 준비됐어요. 아래 링크로 확인하세요:\n${link}\n\n주문 번호 ${id}${help ? `\n문의: ${help}` : ''}\n\n${b} 드림`, cc: '82' },
    ja: { subject: (b, id) => `${b} のギフトの準備ができました（ご注文 ${id}）`, body: (n, b, to, link, id, help) => `${n ? n + ' 様、' : ''}${b} です。\n\n${to ? to + ' 様への' : ''}ギフトの準備ができました。こちらのリンクからご覧ください:\n${link}\n\nご注文番号 ${id}${help ? `\nお問い合わせ: ${help}` : ''}\n\n${b} より`, cc: '81' },
    en: { subject: (b, id) => `Your ${b} gift is ready (order ${id})`, body: (n, b, to, link, id, help) => `Hi${n ? ' ' + n : ''}! This is ${b}.\n\nYour gift ${to ? `for ${to} ` : ''}is ready. Here is the link:\n${link}\n\nOrder ${id}.${help ? `\nQuestions: ${help}` : ''}\n\nWith love,\nThe ${b} team`, cc: '' },
  };
  function resend(kind, o) {
    const PL = window.LCGiftPlans, S0 = (A.settings || PL.settings || {}), loc = TPL[o.locale] ? o.locale : 'pt', T = TPL[loc], I = (loc !== 'pt' && S0.i18n && S0.i18n[loc]) || {};
    const brand = S0.brandName || PL.brand || 'Love Cupido';
    const g = o.gift || {};
    const link = g.slug && !o.demo ? g.link : (g.link || '');
    const name = (o.customer.name || '').split(' ')[0] || '';
    const help = [I.supportWhatsApp || S0.supportWhatsApp, I.supportEmail || S0.supportEmail].filter(Boolean).join(' · ');
    const text = T.body(name, brand, g.to, link, o.id, help);
    const subject = T.subject(brand, o.id);
    U.modal({
      title: (kind === 'mail' ? 'Enviar link por e-mail' : 'Enviar link por WhatsApp') + ` · modelo em ${A.LOC[loc].label.split(' ·')[0].toLowerCase()}`,
      body: `<p class="field__help">Revise a mensagem. Ao continuar, abrimos ${kind === 'mail' ? 'o seu aplicativo de e-mail' : 'o WhatsApp'} com o texto pronto; nada é enviado automaticamente.</p>
        ${kind === 'mail' ? `<label class="field"><span class="field__label">Para</span><input class="input" name="to" value="${esc(o.customer.email)}"></label><label class="field"><span class="field__label">Assunto</span><input class="input" name="subject" value="${esc(subject)}"></label>`
          : `<label class="field"><span class="field__label">Telefone com DDD (opcional)</span><input class="input" name="phone" inputmode="tel" placeholder="Ex.: 11 91234-5678"><span class="field__help">Sem telefone, o WhatsApp pede para escolher o contato.</span></label>`}
        <label class="field"><span class="field__label">Mensagem</span><textarea class="input" name="body" rows="9">${esc(text)}</textarea></label>`,
      actions: `<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">${kind === 'mail' ? 'Abrir e-mail' : 'Abrir WhatsApp'}</button>`,
      onOpen: (d, close) => {
        const f = d.querySelector('form');
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const v = U.formData(f);
          let url;
          if (kind === 'mail') url = `mailto:${encodeURIComponent(v.to)}?subject=${encodeURIComponent(v.subject)}&body=${encodeURIComponent(v.body)}`;
          else { let ph = (v.phone || '').replace(/\D/g, ''); if (ph && T.cc && loc !== 'pt') ph = ph.replace(/^0+/, ''); if (ph && T.cc && ((loc === 'pt' && ph.length <= 11) || (loc !== 'pt' && !ph.startsWith(T.cc)))) ph = T.cc + ph; url = `https://wa.me/${ph}?text=${encodeURIComponent(v.body)}`; }
          window.open(url, '_blank', 'noopener');
          if (window.LCDB.auth.can('write')) DB.orders.logEvent(o.id, kind === 'mail' ? 'Reenvio do link preparado por e-mail' : 'Reenvio do link preparado por WhatsApp').catch(() => {});
          close(true);
        });
      },
    });
  }

  function editCustomer(o, after) {
    U.modal({
      title: 'Editar cliente', size: 'sm',
      body: `<div class="stack"><label class="field"><span class="field__label">Nome</span><input class="input" name="name" value="${esc(o.customer.name)}" maxlength="80"></label>
        <label class="field"><span class="field__label">E-mail</span><input class="input" type="email" name="email" value="${esc(o.customer.email)}"></label><p class="form-err" role="alert"></p></div>`,
      actions: '<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">Salvar</button>',
      onOpen: (d, close) => {
        const f = d.querySelector('form');
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          const v = U.formData(f);
          if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) { d.querySelector('.form-err').textContent = 'E-mail inválido.'; return; }
          try { await DB.orders.update(o.id, { customer: { name: v.name, email: v.email } }); U.toast('Cliente atualizado.'); close(true); after(); } catch (x) { d.querySelector('.form-err').textContent = x.message; }
        });
      },
    });
  }
})();
