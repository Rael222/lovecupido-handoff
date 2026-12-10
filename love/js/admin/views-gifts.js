/* Love Cupido · painel admin · Presentes (rascunhos deste navegador + presentes dos pedidos)
   Estado do link (ativo / desativado / expira em) fica em LCDB.gifts. As páginas de prévia (previa.html e
   presente/rascunho.html via js/gift/preview-loader.js) respeitam o estado; ?adm=1 abre mesmo assim. */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon, money, nf } = U;
  const state = { page: 1 };
  const ROOT = new URL('./', location.href).href;

  async function collect() {
    const S = window.LCGiftStore;
    const drafts = S ? S.list() : [];
    const [orders, states] = await Promise.all([DB.orders.list(), DB.gifts.states()]);
    const map = new Map();
    drafts.forEach((d) => map.set(d.id, { id: d.id, name: d.name, product: d.product, photos: d.photos, updatedAt: d.updatedAt, createdAt: d.createdAt, local: true, example: d.demo, orders: [], demo: false }));
    orders.forEach((o) => {
      const gid = o.gift && o.gift.draftId; if (!gid) return;
      let g = map.get(gid);
      if (!g) { g = { id: gid, name: (o.draftRef && o.draftRef.name) || `${o.gift.from || '?'} & ${o.gift.to || '?'}`, product: o.product, photos: o.draftRef ? o.draftRef.photos : 0, updatedAt: o.createdAt, createdAt: o.createdAt, local: false, orders: [], demo: !!o.demo }; map.set(gid, g); }
      g.orders.push(o);
      g.slug = g.slug || o.gift.slug; g.link = g.link || o.gift.link;
    });
    const now = Date.now();
    return [...map.values()].map((g) => {
      const st = states[g.id] || {};
      const paid = g.orders.some((o) => o.status === 'pago');
      g.state = st;
      g.status = st.status === 'disabled' ? 'disabled' : st.expiresAt && Date.parse(st.expiresAt) < now ? 'expired' : paid ? 'active' : 'draft';
      g.plan = paid ? g.orders.find((o) => o.status === 'pago').planName : '';
      g.revenue = g.orders.filter((o) => o.status === 'pago').reduce((a, o) => a + o.totals.total, 0);
      g.previewURL = `${ROOT}previa.html?d=${encodeURIComponent(g.id)}&adm=1`;
      g.editURL = `${ROOT}criar.html?d=${encodeURIComponent(g.id)}`;
      if (!g.link && g.local) g.link = `${ROOT}previa.html?d=${encodeURIComponent(g.id)}`;
      return g;
    }).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  A.views.gifts = {
    watch: ['orders', 'gifts', 'all'],
    async render(el, { params }, ctx) {
      const all = await collect();
      let q = params.get('q') || '', st = params.get('st') || '';
      const counts = { active: 0, draft: 0, disabled: 0, expired: 0 }; all.forEach((g) => { counts[g.status]++; });
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Presentes</h1><p class="page-sub">Rascunhos salvos neste navegador e presentes ligados a pedidos. ${nf(all.length)} no total.</p></div>
          <div class="page-actions"><a class="btn btn--ghost" href="criar.html?novo=1" target="_blank" rel="noopener">${icon('plus')} Criar presente</a></div></div>
        <div class="callout callout--info">${icon('info')}<div>Desativar ou expirar um link vale para as prévias deste navegador (<code>previa.html</code> e <code>presente/rascunho.html</code>). As páginas de exemplo da landing não mudam. Com servidor, o estado viria junto do presente publicado.</div></div>
        <div class="toolbar" role="search">
          <label class="field field--grow"><span class="sr-only">Buscar presentes</span><span class="input-ic">${icon('search')}<input class="input" type="search" data-q value="${esc(q)}" placeholder="Nomes do casal, id ou endereço"></span></label>
          <div class="seg" role="radiogroup" aria-label="Situação">${[['', 'Todos', all.length], ['active', 'Ativos', counts.active], ['draft', 'Rascunhos', counts.draft], ['disabled', 'Desativados', counts.disabled], ['expired', 'Expirados', counts.expired]].map(([v, l, n]) => `<button type="button" role="radio" aria-checked="${st === v}" data-st="${v}">${l} <small>${n}</small></button>`).join('')}</div>
        </div>
        <div data-list></div>`;
      const listEl = $('[data-list]', el);
      function paint() {
        const f = U.fold(q);
        const list = all.filter((g) => (!st || g.status === st) && (!f || U.fold([g.name, g.id, g.slug].join(' ')).includes(f)));
        if (!all.length) { listEl.innerHTML = U.empty('Nenhum presente ainda', 'Os rascunhos do editor (neste navegador) e os presentes dos pedidos aparecem aqui.', '<a class="btn btn--primary btn--sm" href="criar.html?novo=1" target="_blank" rel="noopener">Abrir o editor</a>'); return; }
        if (!list.length) { listEl.innerHTML = U.empty('Nenhum presente com esse filtro', ''); return; }
        const pg = U.paginate(list, state.page, 18); state.page = pg.page;
        const canW = ctx.can('write');
        listEl.innerHTML = `<ul class="gift-grid">${pg.slice.map((g) => `<li class="gift" data-id="${esc(g.id)}">
          <div class="gift__top"><span class="gift__ic">${icon('gift')}</span><div><h3>${esc(g.name)}</h3><p class="muted small">${esc(U.PRODUCT[g.product] || g.product)} · ${g.photos || 0} fotos${g.plan ? ' · ' + esc(g.plan) : ''}</p></div></div>
          <div class="gift__badges">${U.giftBadge(g.status)} ${g.demo ? U.demoBadge() : ''} ${g.example ? '<span class="badge badge--info">Exemplo</span>' : ''} ${g.local ? '' : '<span class="badge badge--muted" title="O rascunho não está salvo neste navegador">Só no pedido</span>'}</div>
          <dl class="gift__meta"><div><dt>Atualizado</dt><dd>${U.ago(g.updatedAt)}</dd></div><div><dt>Pedidos</dt><dd>${g.orders.length ? `<a class="link" href="#/orders?q=${encodeURIComponent(g.id.startsWith('demo_') ? g.orders[0].id : (g.slug || g.id))}">${g.orders.length} · ${money(g.revenue)}</a>` : '—'}</dd></div>
            <div><dt>Expira</dt><dd>${g.state.expiresAt ? `${U.fmtDateTime(g.state.expiresAt)} <small class="muted">(${U.ago(g.state.expiresAt)})</small>` : 'Nunca'}</dd></div></dl>
          <div class="gift__actions">
            <a class="btn btn--ghost btn--sm${g.local ? '' : ' is-disabled'}" ${g.local ? `href="${esc(g.previewURL)}" target="_blank" rel="noopener"` : 'aria-disabled="true"'}>${icon('eye')} Prévia</a>
            ${canW ? `<a class="btn btn--ghost btn--sm${g.local ? '' : ' is-disabled'}" ${g.local ? `href="${esc(g.editURL)}" target="_blank" rel="noopener"` : 'aria-disabled="true"'}>${icon('edit')} Editar</a>` : ''}
            <button type="button" class="iconbtn" data-act="copy" aria-label="Copiar link de ${esc(g.name)}" ${g.link ? '' : 'disabled'}>${icon('copy')}</button>
            <button type="button" class="iconbtn" data-act="qr" aria-label="QR Code de ${esc(g.name)}" ${g.link ? '' : 'disabled'}>${icon('qr')}</button>
            ${canW ? `<button type="button" class="btn btn--ghost btn--sm" data-act="toggle">${g.status === 'disabled' ? icon('check') + ' Ativar' : icon('lock') + ' Desativar'}</button>
              <button type="button" class="iconbtn" data-act="expire" aria-label="Definir expiração de ${esc(g.name)}">${icon('calendar')}</button>
              ${g.local && !g.orders.length ? `<button type="button" class="iconbtn iconbtn--danger" data-act="delete" aria-label="Excluir rascunho ${esc(g.name)}">${icon('trash')}</button>` : ''}` : ''}
          </div></li>`).join('')}</ul>${pg.html}`;
      }
      const sync = U.debounce(() => { state.page = 1; ctx.setQuery({ q, st }); paint(); }, 200);
      $('[data-q]', el).addEventListener('input', (e) => { q = e.target.value; sync(); });
      $$('[data-st]', el).forEach((b) => b.addEventListener('click', () => { st = b.dataset.st; $$('[data-st]', el).forEach((x) => x.setAttribute('aria-checked', String(x === b))); sync(); }));
      listEl.addEventListener('click', async (e) => {
        const p = e.target.closest('[data-page]'); if (p && !p.disabled) { state.page = +p.dataset.page; paint(); return; }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const g = all.find((x) => x.id === b.closest('[data-id]').dataset.id);
        const act = b.dataset.act;
        try {
          if (act === 'copy') U.toast(await U.copy(g.link) ? 'Link copiado.' : 'Não deu para copiar.', 'info');
          if (act === 'qr') A.views.orders.qrModal(g.link, g.slug || g.id);
          if (act === 'toggle') {
            const off = g.status !== 'disabled';
            if (off && !(await U.confirm({ title: 'Desativar o link?', message: `Quem abrir o presente "${g.name}" verá "Este presente não está disponível". Dá para reativar a qualquer momento.`, confirmText: 'Desativar', danger: true }))) return;
            await DB.gifts.setState(g.id, { status: off ? 'disabled' : 'active' });
            U.toast(off ? 'Link desativado.' : 'Link ativado.');
          }
          if (act === 'expire') expireModal(g);
          if (act === 'delete') {
            if (!(await U.confirm({ title: 'Excluir rascunho?', message: `"${g.name}" e as fotos dele serão apagados deste navegador. Não dá para desfazer.`, confirmText: 'Excluir', danger: true }))) return;
            await window.LCGiftStore.remove(g.id);
            await DB.audit.log('gift.delete', g.id, g.name);
            U.toast('Rascunho excluído.'); ctx.refresh();
          }
        } catch (er) { U.err(er); }
      });
      function expireModal(g) {
        const cur = g.state.expiresAt ? new Date(g.state.expiresAt) : null;
        const local = (d) => `${U.dayISO(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        U.modal({
          title: 'Expiração do link', size: 'sm',
          body: `<p class="field__help">Depois da data, o link mostra "O prazo deste link terminou". O plano 24 horas define isso sozinho no pagamento.</p>
            <label class="field"><span class="field__label">Expira em</span><input class="input" type="datetime-local" name="at" value="${cur ? local(cur) : ''}"></label>
            <div class="chips"><button type="button" class="chip" data-plus="1">+24 h</button><button type="button" class="chip" data-plus="7">+7 dias</button><button type="button" class="chip" data-plus="30">+30 dias</button><button type="button" class="chip" data-plus="0">Agora</button></div>`,
          actions: '<button type="button" class="btn btn--ghost" data-never>Nunca expira</button><button type="submit" class="btn btn--primary">Salvar</button>',
          onOpen: (d, close) => {
            const inp = d.querySelector('[name=at]');
            d.querySelectorAll('[data-plus]').forEach((c) => c.addEventListener('click', () => { const t = new Date(Date.now() + (+c.dataset.plus) * 864e5); inp.value = local(t); }));
            d.querySelector('[data-never]').addEventListener('click', async () => { try { await DB.gifts.setState(g.id, { expiresAt: '' }); U.toast('O link não expira mais.'); close(true); ctx.refresh(); } catch (er) { U.err(er); } });
            d.querySelector('form').addEventListener('submit', async (e) => {
              e.preventDefault();
              if (!inp.value) { U.toast('Escolha uma data.', 'error'); return; }
              try { await DB.gifts.setState(g.id, { expiresAt: new Date(inp.value).toISOString() }); U.toast('Expiração salva.'); close(true); ctx.refresh(); } catch (er) { U.err(er); }
            });
          },
        });
      }
      paint();
    },
  };
})();
