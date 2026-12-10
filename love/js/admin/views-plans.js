/* Love Cupido · painel admin · Planos e preços
   Edita as sobrescritas (LCDB.plans) aplicadas por js/gift/plans.js no checkout e em quem mais ler plans.js. */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon, money } = U;
  const PRODS = [['retro', 'Retrospectiva'], ['livro', 'Livro'], ['both', 'Retro + Livro']];
  const TEXTS = ['name', 'kicker', 'desc', 'warn', 'editing', 'extra'];

  A.views.plans = {
    watch: ['plans', 'all'],
    async render(el, p, ctx) {
      // moeda/idioma em edição: cada loja tem os seus padrões (plans.js do idioma) e a sua sobrescrita (byCurrency.<MOEDA> no armazenamento)
      await A.loadLocales();
      const cur = A.CURS.includes(p.params.get('cur')) ? p.params.get('cur') : 'BRL', LC = A.LOC[A.LOC_OF[cur]], PL = A.locales[LC.code];
      const segHtml = `<div class="seg" role="radiogroup" aria-label="Loja (idioma e moeda)">${A.CURS.map((c) => `<button type="button" role="radio" aria-checked="${c === cur}" data-cur="${c}">${A.LOC[A.LOC_OF[c]].label}</button>`).join('')}</div>`;
      if (!PL) { el.innerHTML = `<div class="page-head"><div><h1 class="page-title">Planos e preços</h1></div></div>${segHtml}<div class="callout callout--warn">${icon('alert')}<div>Não foi possível ler os preços padrão de <b>${LC.label}</b> (${LC.prefix}js/gift/plans.js). Abra o painel por http(s), a partir do site montado (build_site.py), não direto pelo arquivo.</div></div>`; $$('[data-cur]', el).forEach((b) => b.addEventListener('click', () => ctx.go('#/plans?cur=' + b.dataset.cur))); return; }
      const defaults = PL.defaults, ZERO = !!A.ZERO[cur], money = (v) => U.money(v, cur), fx = (v) => (ZERO ? String(Math.round(v)) : Number(v).toFixed(2));
      const ov = await DB.plans.get(cur);
      const canW = ctx.can('write');
      // estado de edição: padrão + sobrescritas, na ordem do admin
      let order = (ov.order && ov.order.length ? ov.order : defaults.map((d) => d.id)).filter((id) => defaults.some((d) => d.id === id));
      defaults.forEach((d) => { if (!order.includes(d.id)) order.push(d.id); });
      const items = {};
      defaults.forEach((d) => {
        const o = (ov.items || {})[d.id] || {};
        items[d.id] = {
          name: o.name != null ? o.name : d.name, kicker: o.kicker != null ? o.kicker : d.kicker, desc: o.desc != null ? o.desc : d.desc,
          warn: o.warn != null ? o.warn : (d.warn || ''), editing: o.editing != null ? o.editing : (d.editing || ''), extra: o.extra != null ? o.extra : (d.extra || ''),
          price: Object.assign({}, d.price, o.price), old: Object.assign({}, d.old, o.old), active: o.active !== false, featured: o.featured != null ? !!o.featured : !!d.featured,
        };
      });
      let dirty = false;
      const def = (id) => defaults.find((d) => d.id === id);

      function card(id, i) {
        const it = items[id], d = def(id);
        const changed = (k, prod) => prod ? it[k][prod] !== d[k][prod] : (it[k] || '') !== (d[k] || '');
        return `<article class="plan-card${it.active ? '' : ' is-off'}" data-id="${id}" aria-labelledby="pl-${id}">
          <header class="plan-card__head">
            <div class="plan-card__order">${canW ? `<button type="button" class="iconbtn" data-move="-1" aria-label="Mover ${esc(it.name)} para cima" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button><button type="button" class="iconbtn" data-move="1" aria-label="Mover ${esc(it.name)} para baixo" ${i === order.length - 1 ? 'disabled' : ''}>${icon('down')}</button>` : ''}<span class="plan-card__pos">${i + 1}</span></div>
            <h2 id="pl-${id}">${esc(it.name)} <small class="muted mono">${esc(id)}</small></h2>
            <div class="plan-card__toggles">
              <label class="switch"><input type="checkbox" data-k="active" ${it.active ? 'checked' : ''} ${canW ? '' : 'disabled'}><span class="switch__ui" aria-hidden="true"></span><span>${it.active ? 'Ativo' : 'Inativo'}</span></label>
              <label class="check"><input type="radio" name="featured" data-k="featured" ${it.featured ? 'checked' : ''} ${canW ? '' : 'disabled'}><span>Destaque</span></label>
            </div>
          </header>
          <div class="plan-card__body">
            <div class="form-grid">
              <label class="field"><span class="field__label">Nome${changed('name') ? ' <em class="changed">alterado</em>' : ''}</span><input class="input" data-k="name" value="${esc(it.name)}" maxlength="40" ${canW ? '' : 'readonly'}></label>
              <label class="field"><span class="field__label">Chamada${changed('kicker') ? ' <em class="changed">alterado</em>' : ''}</span><input class="input" data-k="kicker" value="${esc(it.kicker)}" maxlength="40" ${canW ? '' : 'readonly'}></label>
              <label class="field field--full"><span class="field__label">Descrição${changed('desc') ? ' <em class="changed">alterado</em>' : ''}</span><textarea class="input" rows="2" data-k="desc" maxlength="240" ${canW ? '' : 'readonly'}>${esc(it.desc)}</textarea></label>
            </div>
            <div class="table-wrap"><table class="table table--plain price-table"><caption class="sr-only">Preços do plano ${esc(it.name)}</caption>
              <thead><tr><th scope="col">Produto</th><th scope="col">Preço (${cur})</th><th scope="col">Preço "de" (${cur})</th><th scope="col" class="num">Padrão</th></tr></thead>
              <tbody>${PRODS.map(([k, l]) => `<tr><th scope="row">${l}</th>
                <td><input class="input input--money${changed('price', k) ? ' is-changed' : ''}" type="number" min="0" step="${ZERO ? 1 : 0.01}" data-price="${k}" value="${fx(it.price[k])}" aria-label="Preço ${l} no plano ${esc(it.name)}" ${canW ? '' : 'readonly'}></td>
                <td><input class="input input--money${changed('old', k) ? ' is-changed' : ''}" type="number" min="0" step="${ZERO ? 1 : 0.01}" data-old="${k}" value="${fx(it.old[k])}" aria-label="Preço de referência ${l} no plano ${esc(it.name)}" ${canW ? '' : 'readonly'}></td>
                <td class="num muted small">${money(d.price[k])} / <s>${money(d.old[k])}</s></td></tr>`).join('')}</tbody></table></div>
            <p class="field__warn" data-warnprice ${PRODS.some(([k]) => it.old[k] && it.old[k] <= it.price[k]) ? '' : 'hidden'}>${icon('alert')} O preço "de" deveria ser maior que o preço; senão o checkout mostra economia zero ou negativa.</p>
            <details class="more"><summary>Textos do checkout</summary><div class="form-grid">
              <label class="field field--full"><span class="field__label">Aviso ao escolher</span><input class="input" data-k="warn" value="${esc(it.warn)}" maxlength="240" ${canW ? '' : 'readonly'}></label>
              <label class="field field--full"><span class="field__label">Como editar (tela de entrega)</span><textarea class="input" rows="2" data-k="editing" maxlength="400" ${canW ? '' : 'readonly'}>${esc(it.editing)}</textarea></label>
              <label class="field field--full"><span class="field__label">Extra incluído</span><input class="input" data-k="extra" value="${esc(it.extra)}" maxlength="160" ${canW ? '' : 'readonly'}></label>
            </div></details>
          </div></article>`;
      }
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Planos e preços</h1><p class="page-sub">Cada loja (idioma) tem a sua moeda e os seus preços: o que você salva aqui vale para <b>${LC.label}</b>, na landing e no checkout daquele idioma, assim que salvar. Pedidos antigos mantêm o valor pago.${ZERO ? ' Moeda sem centavos: só valores inteiros.' : ''}</p></div>
          ${canW ? `<div class="page-actions"><button type="button" class="btn btn--ghost" data-reset>${icon('refresh')} Voltar ao padrão</button><button type="button" class="btn btn--primary" data-save disabled>${icon('check')} Salvar alterações</button></div>` : ''}</div>
        ${segHtml}
        <p class="savebar" data-dirty hidden role="status">${icon('info')} Alterações não salvas.</p>
        <div class="plan-list" data-list></div>
        <section class="card"><header class="card__head"><h2>Como fica no checkout</h2><span><a class="link" href="${LC.prefix}index.html#planos" target="_blank" rel="noopener">Ver a landing ${icon('external')}</a> · <a class="link" href="${LC.prefix}checkout.html" target="_blank" rel="noopener">Abrir checkout ${icon('external')}</a></span></header><div class="preview-plans" data-preview></div></section>`;
      const listEl = $('[data-list]', el);
      function paint() {
        listEl.innerHTML = order.map(card).join('');
        preview();
      }
      function preview() {
        const act = order.filter((id) => items[id].active);
        $('[data-preview]', el).innerHTML = act.length ? act.map((id) => { const it = items[id]; return `<div class="pp${it.featured ? ' pp--featured' : ''}"><small>${esc(it.kicker)}</small><b>${esc(it.name)}</b><p>${esc(it.desc)}</p><ul>${PRODS.map(([k, l]) => `<li><span>${l}</span><span><s>${money(it.old[k])}</s> <b>${money(it.price[k])}</b></span></li>`).join('')}</ul></div>`; }).join('') : '<p class="muted">Nenhum plano ativo.</p>';
      }
      const setDirty = (v) => { dirty = v; const s = $('[data-save]', el); if (s) s.disabled = !v; $('[data-dirty]', el).hidden = !v; };
      listEl.addEventListener('input', (e) => {
        const c = e.target.closest('[data-id]'); if (!c) return;
        const it = items[c.dataset.id], t = e.target;
        if (t.dataset.k && TEXTS.includes(t.dataset.k)) it[t.dataset.k] = t.value;
        if (t.dataset.price) it.price[t.dataset.price] = Math.max(0, ZERO ? Math.round(+t.value || 0) : (+t.value || 0));
        if (t.dataset.old) it.old[t.dataset.old] = Math.max(0, ZERO ? Math.round(+t.value || 0) : (+t.value || 0));
        if (t.dataset.k === 'name') c.querySelector('h2').firstChild.textContent = t.value + ' ';
        $('[data-warnprice]', c).hidden = !PRODS.some(([k]) => it.old[k] && it.old[k] <= it.price[k]);
        setDirty(true); preview();
      });
      listEl.addEventListener('change', (e) => {
        const c = e.target.closest('[data-id]'); if (!c) return;
        const id = c.dataset.id, t = e.target;
        if (t.dataset.k === 'active') {
          if (!t.checked && order.filter((x) => items[x].active).length <= 1) { t.checked = true; U.toast('Deixe pelo menos um plano ativo.', 'error'); return; }
          items[id].active = t.checked; setDirty(true); paint(); $(`[data-id="${id}"] [data-k=active]`, el).focus();
        }
        if (t.dataset.k === 'featured') { order.forEach((x) => { items[x].featured = x === id; }); setDirty(true); preview(); }
      });
      listEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-move]'); if (!b) return;
        const id = b.closest('[data-id]').dataset.id, i = order.indexOf(id), j = i + (+b.dataset.move);
        if (j < 0 || j >= order.length) return;
        [order[i], order[j]] = [order[j], order[i]];
        setDirty(true); paint();
        const nb = $(`[data-id="${id}"] [data-move="${b.dataset.move}"]`, el); (nb && !nb.disabled ? nb : $(`[data-id="${id}"] [data-move]:not([disabled])`, el)).focus();
        U.toast('Ordem alterada. Salve para aplicar.', 'info');
      });
      const save = $('[data-save]', el);
      if (save) save.addEventListener('click', async () => {
        const out = { order: order.slice(), items: {} };
        order.forEach((id) => {
          const it = items[id], d = def(id), o = {};
          TEXTS.forEach((k) => { if ((it[k] || '') !== (d[k] || '')) o[k] = it[k]; });
          const pr = {}, ol = {};
          PRODS.forEach(([k]) => { if (it.price[k] !== d.price[k]) pr[k] = it.price[k]; if (it.old[k] !== d.old[k]) ol[k] = it.old[k]; });
          if (Object.keys(pr).length) o.price = pr;
          if (Object.keys(ol).length) o.old = ol;
          o.active = it.active;
          if (it.featured !== !!d.featured) o.featured = it.featured;
          out.items[id] = o;
        });
        try { await DB.plans.save(out, cur); setDirty(false); U.toast('Planos e preços salvos. O checkout já usa os novos valores.'); } catch (er) { U.err(er); }
      });
      const rs = $('[data-reset]', el);
      if (rs) rs.addEventListener('click', async () => {
        if (!(await U.confirm({ title: 'Voltar aos preços padrão?', message: 'Nomes, preços, ordem e planos ativos de ${cur} voltam aos valores originais do plans.js desse idioma (as outras moedas não mudam).', confirmText: 'Voltar ao padrão', danger: true }))) return;
        try { await DB.plans.reset(cur); U.toast(`Planos de ${cur} de volta ao padrão.`); } catch (er) { U.err(er); }
      });
      $$('[data-cur]', el).forEach((b) => b.addEventListener('click', () => { if (dirty && !confirmLeave()) return; ctx.go('#/plans?cur=' + b.dataset.cur); }));
      const confirmLeave = () => window.confirm('Há alterações não salvas nesta loja. Trocar de moeda descarta o que você mudou.');
      paint();
      const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
      addEventListener('beforeunload', warn);
      return () => removeEventListener('beforeunload', warn);
    },
  };
})();
