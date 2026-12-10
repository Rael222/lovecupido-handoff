/* Love Cupido · painel admin · Cupons (CRUD, % ou valor fixo, validade, limite e contagem de usos)
   Validados no checkout por js/gift/plans.js (validateCoupon), que lê a mesma lista. */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon, money, nf } = U;
  let ctxRef = null;

  const stateOf = (c) => !c.active ? ['Inativo', 'muted'] : c.expiresAt && c.expiresAt < U.dayISO() ? ['Expirado', 'warn'] : c.usageLimit && c.used >= c.usageLimit ? ['Esgotado', 'warn'] : ['Ativo', 'ok'];
  const fixedMap = (c) => { const v = Object.assign({}, c.values || {}); if (!('BRL' in v) && c.value) v.BRL = c.value; return v; };
  const value = (c) => c.type === 'pct' ? `${nf(c.value, c.value % 1 ? 1 : 0)}% (todas as moedas)` : A.CURS.filter((k) => fixedMap(c)[k] != null).map((k) => U.money(fixedMap(c)[k], k)).join(' · ') || '—';
  const minText = (c) => { const m = Object.assign({}, c.minTotals || {}); if (!('BRL' in m) && c.minTotal) m.BRL = c.minTotal; const ks = A.CURS.filter((k) => m[k]); return ks.length ? ' · mín. ' + ks.map((k) => U.money(m[k], k)).join(' / ') : ''; };

  function form(c, onSaved) {
    const isNew = !c;
    c = c || { code: '', type: 'pct', value: 10, active: true, expiresAt: '', usageLimit: 0, products: [], minTotal: 0, note: '' };
    U.modal({
      title: isNew ? 'Novo cupom' : `Editar cupom ${c.code}`,
      body: `<div class="form-grid">
        <label class="field"><span class="field__label">Código</span><input class="input mono" name="code" value="${esc(c.code)}" maxlength="20" autocapitalize="characters" required placeholder="EX.: NATAL15" pattern="[A-Za-z0-9_-]{3,20}"><span class="field__help">3 a 20 letras, números, - ou _. O cliente digita sem diferenciar maiúsculas.</span></label>
        <fieldset class="field"><legend class="field__label">Tipo de desconto</legend><div class="seg seg--sm"><label><input type="radio" name="type" value="pct" ${c.type === 'pct' ? 'checked' : ''}><span>Porcentagem</span></label><label><input type="radio" name="type" value="fixed" ${c.type === 'fixed' ? 'checked' : ''}><span>Valor fixo (por moeda)</span></label></div></fieldset>
        <label class="field" data-pctbox><span class="field__label">Desconto (%)</span><input class="input" type="number" name="value" value="${c.type === 'pct' ? c.value : 10}" min="0.01" max="100" step="0.01"><span class="field__help">Porcentagem vale igual em todas as moedas.</span></label>
        <fieldset class="field field--full" data-fixedbox><legend class="field__label">Desconto fixo por moeda</legend><div class="form-grid">${A.CURS.map((k) => `<label class="field"><span class="field__label">${k}${A.ZERO[k] ? ' (inteiro)' : ''}</span><input class="input" type="number" name="v_${k}" value="${fixedMap(c)[k] != null ? fixedMap(c)[k] : ''}" min="0" step="${A.ZERO[k] ? 1 : 0.01}"></label>`).join('')}</div><span class="field__help">Vazio = o cupom não vale naquela moeda/loja (o checkout avisa o cliente). Preencha todas as lojas em que ele deve valer.</span></fieldset>
        <label class="field"><span class="field__label">Válido até (opcional)</span><input class="input" type="date" name="expiresAt" value="${esc(c.expiresAt)}"><span class="field__help">Vale até o fim do dia escolhido.</span></label>
        <label class="field"><span class="field__label">Limite de usos</span><input class="input" type="number" name="usageLimit" value="${c.usageLimit}" min="0" step="1"><span class="field__help">0 = sem limite. Conta quando o pedido é pago.${isNew ? '' : ` Já usado ${c.used}×.`}</span></label>
        <fieldset class="field field--full"><legend class="field__label">Pedido mínimo por moeda (opcional)</legend><div class="form-grid">${A.CURS.map((k) => { const mv = (c.minTotals && c.minTotals[k] != null) ? c.minTotals[k] : (k === 'BRL' ? c.minTotal : 0); return `<label class="field"><span class="field__label">${k}</span><input class="input" type="number" name="m_${k}" value="${mv || ''}" min="0" step="${A.ZERO[k] ? 1 : 0.01}"></label>`; }).join('')}</div></fieldset>
        <fieldset class="field field--full"><legend class="field__label">Vale para</legend><div class="chips">${Object.entries(U.PRODUCT).map(([k, l]) => `<label class="chip chip--check"><input type="checkbox" name="products" value="${k}" ${c.products.includes(k) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div><span class="field__help">Nenhum marcado = todos os produtos.</span></fieldset>
        <label class="field field--full"><span class="field__label">Nota interna</span><input class="input" name="note" value="${esc(c.note)}" maxlength="200" placeholder="Ex.: campanha de Natal no Instagram"></label>
        <label class="switch field--full"><input type="checkbox" name="active" ${c.active ? 'checked' : ''}><span class="switch__ui" aria-hidden="true"></span><span>Cupom ativo</span></label>
        <p class="form-err field--full" role="alert"></p></div>`,
      actions: `<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">${isNew ? 'Criar cupom' : 'Salvar'}</button>`,
      onOpen: (d, close) => {
        const f = d.querySelector('form');
        const sync = () => { const pctT = f.querySelector('[name=type]:checked').value === 'pct'; d.querySelector('[data-pctbox]').hidden = !pctT; d.querySelector('[data-fixedbox]').hidden = pctT; f.value.required = pctT; };
        f.querySelectorAll('[name=type]').forEach((r) => r.addEventListener('change', sync)); sync();
        f.code.addEventListener('input', () => { const p = f.code.selectionStart; f.code.value = f.code.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''); f.code.setSelectionRange(p, p); });
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          const data = {
            code: f.code.value, type: f.querySelector('[name=type]:checked').value, value: +f.value.value, expiresAt: f.expiresAt.value,
            values: Object.fromEntries(A.CURS.filter((k) => f['v_' + k].value !== '').map((k) => [k, +f['v_' + k].value])), minTotals: Object.fromEntries(A.CURS.filter((k) => f['m_' + k].value !== '' && +f['m_' + k].value > 0).map((k) => [k, +f['m_' + k].value])),
            usageLimit: +f.usageLimit.value || 0, minTotal: +(f.m_BRL.value || 0), note: f.note.value, active: f.active.checked,
            products: [...f.querySelectorAll('[name=products]:checked')].map((x) => x.value),
          };
          try { const saved = await DB.coupons.save(data, isNew ? null : c.code); U.toast(isNew ? `Cupom ${saved.code} criado.` : `Cupom ${saved.code} salvo.`); close(true); if (onSaved) onSaved(); }
          catch (x) { d.querySelector('.form-err').textContent = x.message; }
        });
      },
    });
  }

  A.views.coupons = {
    watch: ['coupons', 'all'],
    onNew() { form(null, () => ctxRef && ctxRef.refresh()); },
    async render(el, { params }, ctx) {
      ctxRef = ctx;
      const list = (await DB.coupons.list()).slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      const canW = ctx.can('write');
      const orders = await DB.orders.list();
      const discBy = {}; orders.forEach((o) => { if (o.coupon && o.status === 'pago') { const d = discBy[o.coupon.code] = discBy[o.coupon.code] || {}; d[o.currency] = (d[o.currency] || 0) + o.totals.discount; } });
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Cupons</h1><p class="page-sub">${nf(list.length)} cupons · aplicados no checkout na hora (mesma lista, mesmo navegador).</p></div>
          <div class="page-actions">${canW ? `<button type="button" class="btn btn--primary" data-new>${icon('plus')} Novo cupom <kbd>n</kbd></button>` : ''}</div></div>
        ${list.length ? `<div class="table-wrap"><table class="table table--cards"><thead><tr><th scope="col">Código</th><th scope="col">Desconto</th><th scope="col">Situação</th><th scope="col">Validade</th><th scope="col">Usos</th><th scope="col">Regras</th><th scope="col" class="num">Descontado</th>${canW ? '<th scope="col"><span class="sr-only">Ações</span></th>' : ''}</tr></thead>
          <tbody>${list.map((c) => { const s = stateOf(c); return `<tr data-code="${esc(c.code)}">
            <td data-label="Código"><b class="mono">${esc(c.code)}</b> ${c.demo ? U.demoBadge() : ''}${c.builtin ? ' <span class="badge badge--info" title="Cupom que já existia no checkout de demonstração">Original</span>' : ''}${c.note ? `<small class="muted block">${esc(c.note)}</small>` : ''}</td>
            <td data-label="Desconto">${value(c)}</td>
            <td data-label="Situação"><span class="badge badge--${s[1]}"><i aria-hidden="true"></i>${s[0]}</span></td>
            <td data-label="Validade">${c.expiresAt ? U.fmtDate(c.expiresAt + 'T12:00') : 'Sem validade'}</td>
            <td data-label="Usos"><span class="usage"><span>${c.used}${c.usageLimit ? ` / ${c.usageLimit}` : ''}</span>${c.usageLimit ? `<span class="usage__bar" aria-hidden="true"><i style="width:${Math.min(100, (c.used / c.usageLimit) * 100)}%"></i></span>` : ''}</span></td>
            <td data-label="Regras"><small>${c.products.length ? c.products.map((p) => esc(U.PRODUCT[p])).join(', ') : 'Todos os produtos'}${minText(c)}</small></td>
            <td data-label="Descontado" class="num">${U.moneyMap(discBy[c.code] || {})}</td>
            ${canW ? `<td class="cell-actions"><button type="button" class="iconbtn" data-act="edit" aria-label="Editar ${esc(c.code)}">${icon('edit')}</button><button type="button" class="iconbtn" data-act="dup" aria-label="Duplicar ${esc(c.code)}">${icon('copy')}</button><button type="button" class="iconbtn" data-act="toggle" aria-label="${c.active ? 'Desativar' : 'Ativar'} ${esc(c.code)}">${icon(c.active ? 'lock' : 'check')}</button>${c.used ? `<button type="button" class="iconbtn" data-act="reset" aria-label="Zerar usos de ${esc(c.code)}">${icon('refresh')}</button>` : ''}<button type="button" class="iconbtn iconbtn--danger" data-act="del" aria-label="Excluir ${esc(c.code)}">${icon('trash')}</button></td>` : ''}
          </tr>`; }).join('')}</tbody></table></div>`
          : U.empty('Nenhum cupom', 'Crie um cupom de porcentagem ou de valor fixo.', canW ? '<button type="button" class="btn btn--primary btn--sm" data-new>Novo cupom</button>' : '')}`;
      $$('[data-new]', el).forEach((b) => b.addEventListener('click', () => form(null, ctx.refresh)));
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const c = list.find((x) => x.code === b.closest('[data-code]').dataset.code);
        try {
          if (b.dataset.act === 'edit') form(c, ctx.refresh);
          if (b.dataset.act === 'dup') form(Object.assign({}, c, { code: (c.code + '2').slice(0, 20), used: 0, builtin: false }), ctx.refresh), setTimeout(() => { const t = document.querySelector('dialog.modal h2'); if (t) t.textContent = 'Duplicar cupom'; }, 0);
          if (b.dataset.act === 'toggle') { await DB.coupons.save(Object.assign({}, c, { active: !c.active }), c.code); U.toast(c.active ? `${c.code} desativado.` : `${c.code} ativado.`); ctx.refresh(); }
          if (b.dataset.act === 'reset') { if (await U.confirm({ title: 'Zerar contagem de usos?', message: `${c.code} volta a 0 usos (hoje: ${c.used}).`, confirmText: 'Zerar' })) { await DB.coupons.resetUsage(c.code); U.toast('Contagem zerada.'); ctx.refresh(); } }
          if (b.dataset.act === 'del') { if (await U.confirm({ title: `Excluir ${c.code}?`, message: `O cupom deixa de valer no checkout na hora. Pedidos que já usaram continuam com o desconto registrado.${c.builtin ? ' Este é um dos cupons originais da demonstração.' : ''}`, confirmText: 'Excluir', danger: true })) { await DB.coupons.remove(c.code); U.toast('Cupom excluído.'); ctx.refresh(); } }
        } catch (er) { U.err(er); }
      });
      if (canW && params.get('new') === '1') { ctx.setQuery({}); form(null, ctx.refresh); }
      if (params.get('edit')) { const c = list.find((x) => x.code === params.get('edit')); ctx.setQuery({}); if (c && canW) form(c, ctx.refresh); }
    },
  };
})();
