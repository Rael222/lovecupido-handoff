/* Love Cupido · painel admin · Usuários e papéis, Auditoria, Backup e dados */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon, nf } = U;
  const ROLE_DESC = { owner: 'Tudo, inclusive usuários, backup e apagar dados.', editor: 'Pedidos, cupons, planos, presentes e conteúdo. Sem usuários e sem backup.', viewer: 'Só vê e exporta CSV. Não altera nada.' };

  /* ================================================================ usuários */
  let usersCtx = null;
  function userForm(after) {
    U.modal({
      title: 'Novo usuário',
      body: `<div class="form-grid">
        <label class="field"><span class="field__label">Nome</span><input class="input" name="name" maxlength="80" required></label>
        <label class="field"><span class="field__label">E-mail (login)</span><input class="input" type="email" name="email" required></label>
        <fieldset class="field field--full"><legend class="field__label">Papel</legend><div class="radio-cards">${Object.keys(DB.ROLES).map((r) => `<label class="radio-card"><input type="radio" name="role" value="${r}" ${r === 'editor' ? 'checked' : ''}><span><b>${DB.ROLES[r]}</b><small>${ROLE_DESC[r]}</small></span></label>`).join('')}</div></fieldset>
        <label class="field field--full"><span class="field__label">Senha provisória</span><input class="input" type="password" name="password" autocomplete="new-password" required><span class="field__help">Mínimo de 8 caracteres, com letras e números. Combine com a pessoa um jeito seguro de passar a senha; ela pode trocar depois.</span></label>
        <p class="form-err field--full" role="alert"></p></div>`,
      actions: '<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">Criar usuário</button>',
      onOpen: (d, close) => {
        const f = d.querySelector('form');
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          const v = U.formData(f), btn = f.querySelector('[type=submit]');
          btn.disabled = true;
          try { const u = await DB.auth.addUser(v); U.toast(`${u.name} pode entrar no painel.`); close(true); after(); } catch (x) { d.querySelector('.form-err').textContent = x.message; btn.disabled = false; }
        });
      },
    });
  }
  A.views.users = {
    watch: ['users'],
    onNew() { if (DB.auth.can('users')) userForm(() => usersCtx && usersCtx.refresh()); },
    async render(el, p, ctx) {
      usersCtx = ctx;
      const users = await DB.auth.users();
      const canU = ctx.can('users'), me = ctx.user;
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Usuários e papéis</h1><p class="page-sub">${nf(users.length)} ${users.length === 1 ? 'pessoa' : 'pessoas'} com acesso a este painel, neste navegador.</p></div>
          ${canU ? `<div class="page-actions"><button type="button" class="btn btn--primary" data-new>${icon('plus')} Novo usuário <kbd>n</kbd></button></div>` : ''}</div>
        <div class="callout callout--warn">${icon('alert')}<div><b>Usuários locais (demonstração).</b> Contas e senhas ficam só neste navegador, com hash PBKDF2. Quem abrir o mesmo navegador e apagar os dados do site perde o acesso e os dados. Para uso real, autenticação, papéis e auditoria precisam do servidor.</div></div>
        <ul class="role-legend">${Object.keys(DB.ROLES).map((r) => `<li><span class="badge badge--role-${r}">${DB.ROLES[r]}</span> ${ROLE_DESC[r]}</li>`).join('')}</ul>
        <div class="table-wrap"><table class="table table--cards"><thead><tr><th scope="col">Pessoa</th><th scope="col">Papel</th><th scope="col">Situação</th><th scope="col">Último acesso</th>${canU ? '<th scope="col"><span class="sr-only">Ações</span></th>' : ''}</tr></thead>
          <tbody>${users.map((u) => `<tr data-id="${esc(u.id)}">
            <td data-label="Pessoa"><span class="avatar avatar--sm" aria-hidden="true">${esc(u.name.slice(0, 1).toUpperCase())}</span> <span><b>${esc(u.name)}</b>${u.id === me.id ? ' <span class="badge badge--info">você</span>' : ''}<small class="muted block">${esc(u.email)}</small></span></td>
            <td data-label="Papel">${canU && u.id !== me.id ? `<label class="sr-only" for="role-${esc(u.id)}">Papel de ${esc(u.name)}</label><select class="input input--sm" id="role-${esc(u.id)}" data-role>${Object.keys(DB.ROLES).map((r) => `<option value="${r}"${r === u.role ? ' selected' : ''}>${DB.ROLES[r]}</option>`).join('')}</select>` : `<span class="badge badge--role-${u.role}">${DB.ROLES[u.role]}</span>`}</td>
            <td data-label="Situação">${u.active ? '<span class="badge badge--ok"><i aria-hidden="true"></i>Ativo</span>' : '<span class="badge badge--muted"><i aria-hidden="true"></i>Desativado</span>'}</td>
            <td data-label="Último acesso">${u.lastLoginAt ? `${U.fmtDateTime(u.lastLoginAt)}<small class="muted block">${U.ago(u.lastLoginAt)}</small>` : '<span class="muted">nunca</span>'}</td>
            ${canU ? `<td class="cell-actions">${u.id === me.id ? '<span class="muted small">Troque sua senha no menu do usuário</span>' : `<button type="button" class="btn btn--ghost btn--sm" data-act="pw">${icon('lock')} Redefinir senha</button><button type="button" class="btn btn--ghost btn--sm" data-act="toggle">${u.active ? 'Desativar' : 'Ativar'}</button><button type="button" class="iconbtn iconbtn--danger" data-act="del" aria-label="Remover ${esc(u.name)}">${icon('trash')}</button>`}</td>` : ''}
          </tr>`).join('')}</tbody></table></div>`;
      $$('[data-new]', el).forEach((b) => b.addEventListener('click', () => userForm(ctx.refresh)));
      el.addEventListener('change', async (e) => {
        const s = e.target.closest('[data-role]'); if (!s) return;
        const u = users.find((x) => x.id === s.closest('[data-id]').dataset.id);
        if (!(await U.confirm({ title: 'Mudar papel?', message: `${u.name}: ${DB.ROLES[u.role]} → ${DB.ROLES[s.value]}.`, confirmText: 'Mudar papel' }))) { s.value = u.role; return; }
        try { await DB.auth.updateUser(u.id, { role: s.value }); U.toast('Papel atualizado.'); ctx.refresh(); } catch (er) { U.err(er); s.value = u.role; }
      });
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const u = users.find((x) => x.id === b.closest('[data-id]').dataset.id);
        try {
          if (b.dataset.act === 'toggle') {
            if (u.active && !(await U.confirm({ title: `Desativar ${u.name}?`, message: 'A pessoa não consegue mais entrar. Dá para reativar depois.', confirmText: 'Desativar', danger: true }))) return;
            await DB.auth.updateUser(u.id, { active: !u.active }); U.toast(u.active ? 'Usuário desativado.' : 'Usuário ativado.'); ctx.refresh();
          }
          if (b.dataset.act === 'del') {
            if (!(await U.confirm({ title: `Remover ${u.name}?`, message: 'A conta é apagada deste painel. As ações dela continuam na auditoria.', confirmText: 'Remover', danger: true }))) return;
            await DB.auth.removeUser(u.id); U.toast('Usuário removido.'); ctx.refresh();
          }
          if (b.dataset.act === 'pw') {
            U.modal({
              title: `Nova senha para ${u.name}`, size: 'sm',
              body: '<label class="field"><span class="field__label">Nova senha</span><input class="input" type="password" name="pw" autocomplete="new-password"><span class="field__help">Mínimo de 8 caracteres, com letras e números.</span></label><p class="form-err" role="alert"></p>',
              actions: '<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">Redefinir</button>',
              onOpen: (d, close) => d.querySelector('form').addEventListener('submit', async (ev) => {
                ev.preventDefault();
                try { await DB.auth.setPassword(u.id, d.querySelector('[name=pw]').value); U.toast('Senha redefinida.'); close(true); } catch (x) { d.querySelector('.form-err').textContent = x.message; }
              }),
            });
          }
        } catch (er) { U.err(er); }
      });
    },
  };

  /* ================================================================ auditoria */
  const ACTIONS = {
    'auth.setup': 'Criou o painel', 'auth.login': 'Entrou', 'auth.logout': 'Saiu', 'auth.lock': 'Bloqueou a tela', 'auth.unlock': 'Desbloqueou', 'auth.password': 'Trocou a própria senha',
    'order.status': 'Mudou status do pedido', 'order.note': 'Nota no pedido', 'order.update': 'Editou pedido', 'order.event': 'Registro no pedido', 'order.delete': 'Excluiu pedido', 'orders.export': 'Exportou pedidos',
    'customers.export': 'Exportou clientes', 'coupon.create': 'Criou cupom', 'coupon.update': 'Editou cupom', 'coupon.delete': 'Excluiu cupom', 'coupon.resetUsage': 'Zerou usos do cupom',
    'plans.save': 'Salvou planos e preços', 'plans.reset': 'Restaurou planos', 'settings.save': 'Salvou ajustes', 'gift.state': 'Mudou link do presente', 'gift.delete': 'Excluiu rascunho',
    'user.create': 'Criou usuário', 'user.update': 'Editou usuário', 'user.delete': 'Removeu usuário', 'user.password': 'Redefiniu senha de usuário',
    'demo.seed': 'Gerou dados de demonstração', 'demo.clear': 'Removeu dados de demonstração', 'backup.export': 'Exportou backup', 'backup.import': 'Importou backup', 'backup.reset': 'Apagou dados da loja', 'audit.export': 'Exportou auditoria',
  };
  const actLabel = (a) => ACTIONS[a] || a;
  const auditState = { page: 1 };
  A.views.audit = {
    watch: ['audit'],
    async render(el, { params }, ctx) {
      const all = await DB.audit.list();
      let q = params.get('q') || '', who = params.get('who') || '', area = params.get('area') || '';
      const people = [...new Map(all.map((x) => [x.by.id, x.by.name])).entries()];
      const areas = [...new Set(all.map((x) => x.action.split('.')[0]))];
      const AREA = { auth: 'Acesso', order: 'Pedidos', orders: 'Pedidos', customers: 'Clientes', coupon: 'Cupons', plans: 'Planos', settings: 'Ajustes', gift: 'Presentes', user: 'Usuários', demo: 'Demonstração', backup: 'Backup', audit: 'Auditoria' };
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Auditoria</h1><p class="page-sub">Toda ação feita no painel, com quem e quando. Guardamos as ${nf(3000)} mais recentes.</p></div>
          <div class="page-actions"><button type="button" class="btn btn--ghost" data-export>${icon('download')} Exportar CSV</button></div></div>
        <div class="toolbar" role="search">
          <label class="field field--grow"><span class="sr-only">Buscar na auditoria</span><span class="input-ic">${icon('search')}<input class="input" type="search" data-q value="${esc(q)}" placeholder="Ação, alvo ou detalhe"></span></label>
          <label class="field field--inline"><span class="field__label">Pessoa</span><select class="input" data-who><option value="">Todas</option>${people.map(([id, n]) => `<option value="${esc(id)}"${who === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <label class="field field--inline"><span class="field__label">Área</span><select class="input" data-area><option value="">Todas</option>${areas.map((a) => `<option value="${esc(a)}"${area === a ? ' selected' : ''}>${esc(AREA[a] || a)}</option>`).join('')}</select></label>
        </div><div data-list></div>`;
      const listEl = $('[data-list]', el);
      let filtered = [];
      function paint() {
        const f = U.fold(q);
        filtered = all.filter((x) => (!who || x.by.id === who) && (!area || x.action.split('.')[0] === area) && (!f || U.fold([actLabel(x.action), x.action, x.target, x.detail, x.by.name].join(' ')).includes(f)));
        if (!filtered.length) { listEl.innerHTML = U.empty('Nada registrado com esses filtros', ''); return; }
        const pg = U.paginate(filtered, auditState.page, 30); auditState.page = pg.page;
        listEl.innerHTML = `<div class="table-wrap"><table class="table table--compact table--cards"><thead><tr><th scope="col">Quando</th><th scope="col">Quem</th><th scope="col">Ação</th><th scope="col">Alvo</th><th scope="col">Detalhe</th></tr></thead>
          <tbody>${pg.slice.map((x) => `<tr><td data-label="Quando">${U.fmtDateTime(x.at)}<small class="muted block">${U.ago(x.at)}</small></td><td data-label="Quem">${esc(x.by.name)}<small class="muted block">${esc(DB.ROLES[x.by.role] || '')}</small></td>
            <td data-label="Ação">${esc(actLabel(x.action))}<small class="muted block mono">${esc(x.action)}</small></td><td data-label="Alvo" class="mono break">${esc(x.target)}</td><td data-label="Detalhe" class="break">${esc(x.detail)}</td></tr>`).join('')}</tbody></table></div>${pg.html}`;
      }
      const sync = U.debounce(() => { auditState.page = 1; ctx.setQuery({ q, who, area }); paint(); }, 200);
      $('[data-q]', el).addEventListener('input', (e) => { q = e.target.value; sync(); });
      $('[data-who]', el).addEventListener('change', (e) => { who = e.target.value; sync(); });
      $('[data-area]', el).addEventListener('change', (e) => { area = e.target.value; sync(); });
      listEl.addEventListener('click', (e) => { const p = e.target.closest('[data-page]'); if (p && !p.disabled) { auditState.page = +p.dataset.page; paint(); } });
      $('[data-export]', el).addEventListener('click', () => {
        U.download(`auditoria-${U.dayISO()}.csv`, U.csv(filtered, [{ label: 'Quando', get: (x) => U.fmtDateTime(x.at) }, { label: 'Quem', get: (x) => x.by.name }, { label: 'Papel', get: (x) => DB.ROLES[x.by.role] || '' }, { label: 'Ação', get: (x) => actLabel(x.action) }, { label: 'Código', key: 'action' }, { label: 'Alvo', key: 'target' }, { label: 'Detalhe', key: 'detail' }]), 'text/csv;charset=utf-8');
        DB.audit.log('audit.export', `${filtered.length} linhas`, 'CSV');
        U.toast('Auditoria exportada.');
      });
      paint();
    },
  };

  /* ================================================================ backup e dados */
  function storageBytes() { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('lc.')) n += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch (e) { /* ignore */ } return n; }
  A.views.backup = {
    watch: ['orders', 'all'],
    async seed(ctx) {
      const n = await DB.demo.count();
      const ok = await U.confirm({ title: 'Gerar dados de demonstração?', message: `Cria pedidos fictícios dos últimos 90 dias nas 4 lojas (pt/BRL, ko/KRW, ja/JPY, en/USD; marcados DEMO), clientes inventados (e-mails @example.com) e métricas de funil coerentes.${n ? ` Os ${n} pedidos DEMO atuais serão substituídos.` : ''} Pedidos reais do checkout não são tocados.`, confirmText: 'Gerar dados' });
      if (!ok) return;
      try {
        await A.loadLocales();
        const { orders, stats, statsLoc } = A.seed.build(window.LCGiftPlans);
        await DB.demo.seed(orders, stats, statsLoc);
        U.toast(`${nf(orders.length)} pedidos de demonstração criados.`);
        ctx.go('#/dashboard?r=30');
        ctx.refresh();
      } catch (e) { U.err(e); }
    },
    async render(el, { params }, ctx) {
      const [orders, demoN] = await Promise.all([DB.orders.list(), DB.demo.count()]);
      const canB = ctx.can('backup'), canW = ctx.can('write');
      const kb = storageBytes() / 1024;
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Backup e dados</h1><p class="page-sub">${nf(orders.length)} pedidos (${nf(demoN)} de demonstração) · ${nf(kb, 0)} KB usados no localStorage deste navegador (limite típico: 5 MB).</p></div></div>
        <div class="grid grid--2">
          <section class="card"><header class="card__head"><h2>${icon('sparkle')} Dados de demonstração</h2></header>
            <p>Gera ~90 dias de pedidos fictícios para o dashboard não ficar vazio. Tudo fica marcado com ${U.demoBadge()} e pode ser removido sem afetar pedidos reais.</p>
            <div class="btn-row">${canW ? `<button type="button" class="btn btn--primary" data-seed>${icon('sparkle')} Gerar dados de demonstração</button><button type="button" class="btn btn--ghost" data-clear ${demoN ? '' : 'disabled'}>Remover dados de demonstração</button>` : '<p class="muted">Seu papel não permite.</p>'}</div></section>
          <section class="card"><header class="card__head"><h2>${icon('download')} Exportar backup</h2></header>
            <p>Arquivo JSON com pedidos, cupons, planos, ajustes, estado dos presentes, métricas e auditoria. As fotos dos presentes ficam no editor (cada rascunho tem seu próprio exportar).</p>
            ${canB ? `<label class="check"><input type="checkbox" data-incl-users><span>Incluir usuários (só hashes de senha, nunca a senha)</span></label>
            <div class="btn-row"><button type="button" class="btn btn--primary" data-export>${icon('download')} Baixar backup .json</button></div>` : '<p class="muted">Só o dono pode exportar o backup completo.</p>'}</section>
          <section class="card"><header class="card__head"><h2>${icon('upload')} Importar backup</h2></header>
            <p>Substitui os dados da loja pelos do arquivo. Faça um backup antes.</p>
            ${canB ? `<div class="btn-row"><button type="button" class="btn btn--ghost" data-import>${icon('upload')} Escolher arquivo .json</button></div>` : '<p class="muted">Só o dono pode importar.</p>'}</section>
          <section class="card card--danger"><header class="card__head"><h2>${icon('alert')} Zona de perigo</h2></header>
            <p><b>Apagar dados da loja</b>: pedidos, cupons (volta AMOR10 e CUPIDO5), planos, ajustes, métricas e auditoria. Usuários continuam.</p>
            <p><b>Apagar tudo</b>: também apaga os usuários; o painel volta para a criação do primeiro acesso.</p>
            <p class="muted small">Rascunhos e fotos do editor não são apagados aqui.</p>
            ${canB ? `<div class="btn-row"><button type="button" class="btn btn--danger-ghost" data-reset="store">Apagar dados da loja</button><button type="button" class="btn btn--danger" data-reset="all">Apagar tudo</button></div>` : '<p class="muted">Só o dono pode apagar dados.</p>'}</section>
        </div>`;
      const on = (sel, fn) => { const b = $(sel, el); if (b) b.addEventListener('click', fn); };
      on('[data-seed]', () => A.views.backup.seed(ctx));
      on('[data-clear]', async () => {
        if (!(await U.confirm({ title: 'Remover dados de demonstração?', message: `${demoN} pedidos DEMO e as métricas de demonstração saem do painel. Pedidos reais ficam.`, confirmText: 'Remover', danger: true }))) return;
        try { const n = await DB.demo.clear(); U.toast(`${n} pedidos de demonstração removidos.`); ctx.refresh(); } catch (e) { U.err(e); }
      });
      on('[data-export]', async () => {
        try {
          const data = await DB.backup.export({ includeUsers: $('[data-incl-users]', el).checked });
          U.download(`lovecupido-admin-backup-${U.dayISO()}.json`, JSON.stringify(data, null, 1), 'application/json');
          U.toast('Backup baixado.');
        } catch (e) { U.err(e); }
      });
      on('[data-import]', async () => {
        const f = await U.readFile('application/json,.json'); if (!f) return;
        let obj; try { obj = JSON.parse(f.text); } catch (e) { U.toast('Arquivo inválido: não é um JSON.', 'error'); return; }
        if (!obj || obj.kind !== 'lovecupido-admin-backup') { U.toast('Este arquivo não é um backup do painel Love Cupido.', 'error'); return; }
        const n = (obj.data && obj.data.orders || []).length;
        if (!(await U.confirm({ title: 'Importar backup?', message: `"${f.name}" (${n} pedidos, exportado em ${obj.exportedAt ? U.fmtDateTime(obj.exportedAt) : '?'}) vai substituir os dados atuais da loja.`, confirmText: 'Importar e substituir', danger: true }))) return;
        try { await DB.backup.import(obj); U.toast('Backup importado.'); ctx.refresh(); } catch (e) { U.err(e); }
      });
      $$('[data-reset]', el).forEach((b) => b.addEventListener('click', async () => {
        const all = b.dataset.reset === 'all';
        const word = all ? 'APAGAR TUDO' : 'APAGAR';
        if (!(await U.confirm({ title: all ? 'Apagar tudo?' : 'Apagar dados da loja?', message: all ? 'Pedidos, cupons, planos, ajustes, métricas, auditoria e TODOS os usuários deste painel serão apagados deste navegador. Não dá para desfazer.' : 'Pedidos, cupons, planos, ajustes, métricas e auditoria serão apagados deste navegador. Não dá para desfazer.', confirmText: all ? 'Apagar tudo' : 'Apagar dados', danger: true, requireText: word }))) return;
        try { await DB.backup.reset(all ? 'all' : 'store'); U.toast(all ? 'Tudo apagado.' : 'Dados da loja apagados.'); if (all) location.replace(location.pathname); else ctx.refresh(); } catch (e) { U.err(e); }
      }));
      if (params.get('seed') === '1') { ctx.setQuery({}); if (canW) A.views.backup.seed(ctx); }
    },
  };
})();
