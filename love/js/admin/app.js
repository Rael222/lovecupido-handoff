/* Love Cupido · painel admin · inicialização, login, casca, rotas, atalhos e busca global
   Dados: window.LCDB (js/gift/db.js). Views: window.LCAdmin.views.<nome>.render(el, params, ctx). */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon } = U;
  const root = $('#app');

  const NAV = [
    { group: 'Visão geral', items: [['dashboard', 'Dashboard', 'dashboard', 'g d']] },
    { group: 'Vendas', items: [['orders', 'Pedidos', 'orders', 'g o'], ['customers', 'Clientes', 'customers', 'g c'], ['gifts', 'Presentes', 'gift', 'g p'], ['coupons', 'Cupons', 'tag', 'g k']] },
    { group: 'Loja', items: [['plans', 'Planos e preços', 'plans', 'g l'], ['payments', 'Pagamentos / Kiwify', 'lock', 'g y'], ['content', 'Conteúdo e ajustes', 'content', 'g t']] },
    { group: 'Sistema', items: [['users', 'Usuários e papéis', 'users', 'g u'], ['audit', 'Auditoria', 'audit', 'g a'], ['backup', 'Backup e dados', 'backup', 'g b']] },
  ];
  const ROUTES = NAV.flatMap((g) => g.items.map((i) => i[0]));
  const label = (r) => (NAV.flatMap((g) => g.items).find((i) => i[0] === r) || [r, r])[1];

  let user = null, current = null, cleanup = null, settings = null;

  /* ---------------- tema */
  const THEME_K = 'lc.admin.theme';
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(THEME_K, t); } catch (e) { /* ignore */ }
    const b = $('[data-theme-toggle]');
    if (b) { b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon'); b.setAttribute('aria-label', t === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'); }
  }
  const toggleTheme = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

  /* ---------------- telas de acesso */
  const DEMO_NOTE = `<p class="auth__note">${icon('info')}<span><b>Demonstração.</b> ${esc(DB.auth.note)} A senha nunca é guardada: só um hash PBKDF2 com sal, neste navegador.</span></p>`;
  function strength(p) {
    let s = 0;
    if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
    return Math.min(4, s);
  }
  function authShell(inner) {
    root.innerHTML = `<main class="auth" id="view" tabindex="-1"><div class="auth__card">
      <div class="brand brand--lg">${logo()}<span><b>${esc(brand())}</b><small>Painel administrativo</small></span></div>${inner}</div></main>`;
  }
  const brand = () => (settings && settings.brandName) || 'Love Cupido';
  const logo = () => `<svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 34S6 25.5 6 15.5A7.5 7.5 0 0 1 20 11a7.5 7.5 0 0 1 14 4.5C34 25.5 20 34 20 34z" fill="#E11D48"/><path d="M3 31 37 8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M37 8l-7 .6 2.6 3.8z" fill="currentColor"/></svg>`;
  function busy(btn, on, text) { btn.disabled = on; btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = on ? text : btn.dataset.label; }

  function showSetup() {
    authShell(`<h1 class="auth__title">Crie o acesso de administrador</h1>
      <p class="auth__lead">Primeiro acesso deste painel neste navegador. Você vai ser o <b>dono</b> e poderá convidar outras pessoas depois.</p>
      <form class="stack" id="setup" novalidate>
        <label class="field"><span class="field__label">Seu nome</span><input class="input" name="name" autocomplete="name" required maxlength="80"></label>
        <label class="field"><span class="field__label">E-mail</span><input class="input" type="email" name="email" autocomplete="username" required></label>
        <label class="field"><span class="field__label">Senha</span><input class="input" type="password" name="password" autocomplete="new-password" required minlength="8" aria-describedby="pw-help"><span class="meter" aria-hidden="true"><i></i></span><span class="field__help" id="pw-help">Mínimo de 8 caracteres, com letras e números.</span></label>
        <label class="field"><span class="field__label">Confirme a senha</span><input class="input" type="password" name="confirm" autocomplete="new-password" required></label>
        <p class="form-err" role="alert"></p>
        <button class="btn btn--primary btn--block" type="submit">Criar acesso e entrar</button>
      </form>${DEMO_NOTE}`);
    const f = $('#setup'), errEl = $('.form-err', f);
    f.password.addEventListener('input', () => { $('.meter', f).dataset.s = strength(f.password.value); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); errEl.textContent = '';
      const d = U.formData(f);
      if (d.password !== d.confirm) { errEl.textContent = 'As senhas não conferem.'; f.confirm.focus(); return; }
      const btn = $('button[type=submit]', f); busy(btn, true, 'Criando…');
      try { user = await DB.auth.setup(d); try { localStorage.setItem('lc.admin.lastEmail', user.email); } catch (er) { /* ignore */ } U.toast(`Bem-vindo, ${user.name}!`); enterApp(); }
      catch (er) { errEl.textContent = er.message; busy(btn, false); }
    });
    f.name.focus();
  }
  function showLogin(msg) {
    let last = ''; try { last = localStorage.getItem('lc.admin.lastEmail') || ''; } catch (e) { /* ignore */ }
    authShell(`<h1 class="auth__title">Entrar no painel</h1>
      ${msg ? `<p class="auth__msg" role="status">${icon('info')} ${esc(msg)}</p>` : ''}
      <form class="stack" id="login" novalidate>
        <label class="field"><span class="field__label">E-mail</span><input class="input" type="email" name="email" autocomplete="username" value="${esc(last)}" required></label>
        <label class="field"><span class="field__label">Senha</span><span class="pw"><input class="input" type="password" name="password" autocomplete="current-password" required><button type="button" class="iconbtn" data-reveal aria-label="Mostrar senha" aria-pressed="false">${icon('eye')}</button></span></label>
        <p class="form-err" role="alert"></p>
        <button class="btn btn--primary btn--block" type="submit">Entrar</button>
      </form>
      <p class="auth__small">Esqueceu a senha? Sem servidor não há recuperação por e-mail: outro dono pode redefinir em <i>Usuários</i>, ou apague os dados do painel neste navegador (Backup → Apagar tudo, ou limpar os dados do site).</p>${DEMO_NOTE}`);
    const f = $('#login'), errEl = $('.form-err', f);
    $('[data-reveal]', f).addEventListener('click', (e) => { const b = e.currentTarget, on = f.password.type === 'password'; f.password.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Esconder senha' : 'Mostrar senha'); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); errEl.textContent = '';
      const d = U.formData(f);
      if (!d.email || !d.password) { errEl.textContent = 'Informe e-mail e senha.'; return; }
      const btn = $('button[type=submit]', f); busy(btn, true, 'Entrando…');
      try { user = await DB.auth.login(d.email, d.password); try { localStorage.setItem('lc.admin.lastEmail', user.email); } catch (er) { /* ignore */ } enterApp(); }
      catch (er) { errEl.textContent = er.message; busy(btn, false); f.password.select(); }
    });
    (last ? f.password : f.email).focus();
  }
  function showLock() {
    closeDialogs();
    const s = DB.auth.sessionSync();
    if (!s) { showLogin('Sessão encerrada.'); return; }
    authShell(`<div class="lock__ic">${icon('lock')}</div><h1 class="auth__title">Painel bloqueado</h1>
      <p class="auth__lead">Sessão de <b>${esc(s.user.name)}</b> (${esc(s.user.email)}). Digite a senha para continuar.</p>
      <form class="stack" id="unlock" novalidate>
        <label class="field"><span class="field__label">Senha</span><input class="input" type="password" name="password" autocomplete="current-password" required></label>
        <p class="form-err" role="alert"></p>
        <button class="btn btn--primary btn--block" type="submit">Desbloquear</button>
        <button class="btn btn--ghost btn--block" type="button" data-logout>Sair e entrar com outra conta</button>
      </form>`);
    const f = $('#unlock'), errEl = $('.form-err', f);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); errEl.textContent = '';
      const btn = $('button[type=submit]', f); busy(btn, true, 'Conferindo…');
      try { user = await DB.auth.unlock(f.password.value); enterApp(); }
      catch (er) { errEl.textContent = er.message; busy(btn, false); f.password.select(); }
    });
    $('[data-logout]', f).addEventListener('click', logout);
    f.password.focus();
  }
  const closeDialogs = () => $$('dialog[open]').forEach((d) => d.close());

  async function logout() {
    await DB.auth.logout();
    user = null; closeDialogs();
    showLogin('Você saiu do painel.');
  }
  async function lock() { await DB.auth.lock(); showLock(); }

  /* ---------------- casca */
  function shell() {
    const can = (p) => DB.auth.can(p);
    root.innerHTML = `<div class="shell">
      <aside class="side" id="side" aria-label="Menu do painel">
        <div class="side__head"><a class="brand" href="#/dashboard">${logo()}<span><b>${esc(brand())}</b><small>Painel</small></span></a>
          <button type="button" class="iconbtn side__close" data-nav-close aria-label="Fechar menu">${icon('x')}</button></div>
        <nav class="nav">${NAV.map((g) => `<p class="nav__group">${esc(g.group)}</p><ul>${g.items.filter((i) => i[0] !== 'payments' || DB.auth.can('payments')).map(([r, l, ic, k]) => `<li><a class="nav__link" href="#/${r}" data-route="${r}">${icon(ic)}<span>${esc(l)}</span><kbd aria-hidden="true">${k}</kbd></a></li>`).join('')}</ul>`).join('')}</nav>
        <div class="side__foot"><p class="side__demo">${icon('info')}<span>Modo demonstração: dados e login só neste navegador.</span></p>
          <a class="side__site" href="index.html" target="_blank" rel="noopener">${icon('external')} Ver o site</a></div>
      </aside>
      <div class="scrim" data-nav-close></div>
      <div class="main">
        <header class="top">
          <button type="button" class="iconbtn top__menu" data-nav-open aria-label="Abrir menu" aria-controls="side" aria-expanded="false">${icon('menu')}</button>
          <button type="button" class="search-btn" data-palette>${icon('search')}<span>Buscar pedidos, clientes, cupons…</span><kbd>Ctrl K</kbd></button>
          <div class="top__actions">
            <button type="button" class="iconbtn" data-help aria-label="Atalhos de teclado">${icon('keyboard')}</button>
            <button type="button" class="iconbtn" data-theme-toggle aria-label="Trocar tema"></button>
            <div class="menu">
              <button type="button" class="userbtn" data-user aria-haspopup="menu" aria-expanded="false"><span class="avatar" aria-hidden="true">${esc(initials(user.name))}</span><span class="userbtn__txt"><b>${esc(user.name)}</b><small>${esc(DB.ROLES[user.role])}</small></span>${icon('down')}</button>
              <div class="menu__list" role="menu" hidden>
                <button type="button" role="menuitem" data-act="password">${icon('lock')} Trocar minha senha</button>
                <button type="button" role="menuitem" data-act="lock">${icon('lock')} Bloquear agora <kbd>Shift L</kbd></button>
                <button type="button" role="menuitem" data-act="logout">${icon('logout')} Sair</button>
              </div>
            </div>
          </div>
        </header>
        ${can('write') ? '' : `<p class="ro-strip" role="status">${icon('eye')} Você está com acesso de leitura: pode ver e exportar, mas não alterar.</p>`}
        <main class="view" id="view" tabindex="-1"></main>
      </div>
    </div>`;
    applyTheme(document.documentElement.dataset.theme || 'light');
    const side = $('#side'), openB = $('[data-nav-open]');
    const setNav = (on) => { document.body.classList.toggle('nav-open', on); openB.setAttribute('aria-expanded', String(on)); if (on) $('.nav__link', side).focus(); };
    openB.addEventListener('click', () => setNav(true));
    $$('[data-nav-close]').forEach((b) => b.addEventListener('click', () => { setNav(false); openB.focus(); }));
    side.addEventListener('click', (e) => { if (e.target.closest('.nav__link')) setNav(false); });
    $('[data-theme-toggle]').addEventListener('click', toggleTheme);
    $('[data-palette]').addEventListener('click', palette);
    $('[data-help]').addEventListener('click', help);
    const ub = $('[data-user]'), ml = $('.menu__list');
    const setMenu = (on) => { ml.hidden = !on; ub.setAttribute('aria-expanded', String(on)); if (on) ml.querySelector('button').focus(); };
    ub.addEventListener('click', (e) => { e.stopPropagation(); setMenu(ml.hidden); });

    ml.addEventListener('keydown', (e) => {
      const items = $$('button', ml), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
      if (e.key === 'Escape') { setMenu(false); ub.focus(); }
    });
    ml.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return; setMenu(false);
      if (b.dataset.act === 'logout') logout();
      if (b.dataset.act === 'lock') lock();
      if (b.dataset.act === 'password') changePassword();
    });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('.menu')) return;
    const ml = $('.menu__list'); if (ml && !ml.hidden) { ml.hidden = true; $('[data-user]').setAttribute('aria-expanded', 'false'); }
  });
  /** recarrega js/gift/plans.js para refletir planos/cupons/textos recém-salvos nesta aba */
  A.reloadPlans = () => new Promise((resolve) => {
    const sc = document.createElement('script'); sc.src = 'js/gift/plans.js?v=' + Date.now();
    sc.onload = sc.onerror = () => { sc.remove(); resolve(window.LCGiftPlans); };
    document.body.appendChild(sc);
  });
  const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

  function changePassword() {
    U.modal({
      title: 'Trocar minha senha', size: 'sm',
      body: `<div class="stack"><label class="field"><span class="field__label">Senha atual</span><input class="input" type="password" name="old" autocomplete="current-password"></label>
        <label class="field"><span class="field__label">Nova senha</span><input class="input" type="password" name="new1" autocomplete="new-password"><span class="field__help">Mínimo de 8 caracteres, com letras e números.</span></label>
        <label class="field"><span class="field__label">Repita a nova senha</span><input class="input" type="password" name="new2" autocomplete="new-password"></label><p class="form-err" role="alert"></p></div>`,
      actions: '<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" class="btn btn--primary">Salvar senha</button>',
      onOpen: (d, close) => {
        const f = d.querySelector('form');
        f.addEventListener('submit', async (e) => {
          e.preventDefault();
          const o = U.formData(f), er = d.querySelector('.form-err');
          if (o.new1 !== o.new2) { er.textContent = 'As senhas novas não conferem.'; return; }
          try { await DB.auth.changeOwnPassword(o.old, o.new1); U.toast('Senha alterada.'); close(true); } catch (x) { er.textContent = x.message; }
        });
      },
    });
  }

  /* ---------------- rotas */
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const [route, id] = path.split('/');
    return { route: ROUTES.includes(route) ? route : 'dashboard', id: id ? decodeURIComponent(id) : '', params: new URLSearchParams(qs || '') };
  }
  const ctx = {
    get user() { return user; },
    can: (p) => DB.auth.can(p),
    go: (h) => { location.hash = h; },
    setQuery(params) {   // atualiza ?filtros sem recarregar a view
      const { route, id } = parseHash();
      const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
      history.replaceState(null, '', `#/${route}${id ? '/' + encodeURIComponent(id) : ''}${qs ? '?' + qs : ''}`);
    },
    setId(id) {
      const { route, params } = parseHash();
      const qs = params.toString();
      history.replaceState(null, '', `#/${route}${id ? '/' + encodeURIComponent(id) : ''}${qs ? '?' + qs : ''}`);
    },
    refresh: () => render(true),
    get settings() { return settings; },
  };
  async function render(soft) {
    if (!user) return;
    const s = DB.auth.sessionSync();
    if (!s) { user = null; showLogin('Sua sessão expirou. Entre de novo.'); return; }
    if (s.locked) { showLock(); return; }
    user = s.user;
    const { route, id, params } = parseHash();
    const view = A.views[route];
    $$('.nav__link').forEach((a) => { if (a.dataset.route === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = `${label(route)} · Painel ${brand()}`;
    const host = $('#view');
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    // contêiner novo a cada desenho: ouvintes antigos somem junto com ele
    const el = document.createElement('div');
    el.className = 'view__in';
    const changedRoute = current !== route;
    current = route;
    if (!view) { host.replaceChildren(el); el.innerHTML = U.empty('Página não encontrada', ''); return; }
    const y = window.scrollY;
    try {
      host.replaceChildren(el);
      const r = await view.render(el, { id, params }, ctx);
      if (typeof r === 'function') cleanup = r;
    } catch (e) {
      console.error(e);
      el.innerHTML = U.empty('Algo deu errado nesta tela', e.message);
    }
    if (changedRoute && !soft) { host.focus({ preventScroll: true }); window.scrollTo(0, 0); } else if (soft) window.scrollTo(0, y);
  }
  addEventListener('hashchange', () => { if (user) render(); });

  // mudanças nos dados (esta aba ou outra) → redesenha a view, se ela pedir
  const rerender = U.debounce((col) => {
    if (!user || !current) return;
    const v = A.views[current];
    if (!v || !v.watch) return;
    if (col !== 'all' && !v.watch.includes(col)) return;
    if ($('dialog.modal[open]')) return;   // não atrapalha formulário aberto
    if (v.onData) v.onData(col); else render(true);
  }, 120);
  DB.on('change', (col) => {
    if (col === 'settings' || col === 'all') DB.settings.get().then((s) => { settings = s; A.settings = s; $$('.brand b').forEach((b) => { b.textContent = brand(); }); });
    if (['plans', 'coupons', 'settings', 'all'].includes(col)) A.reloadPlans().then(() => rerender(col)); else rerender(col);
  });

  /* ---------------- sessão: atividade, bloqueio e expiração */
  let lastTouch = 0;
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => {
    if (!user) return;
    const t = Date.now(); if (t - lastTouch > 5000) { lastTouch = t; DB.auth.touch(); }
  }, { passive: true }));
  setInterval(() => {
    if (!user) return;
    const s = DB.auth.sessionSync();
    if (!s) { user = null; closeDialogs(); showLogin('Sua sessão expirou por inatividade. Entre de novo.'); return; }
    if (s.locked) { if (!$('#unlock')) showLock(); return; }
    const lockMs = ((settings && settings.lockMinutes) || 10) * 60e3;
    if (Date.now() - s.last > lockMs) lock();
  }, 10000);

  /* ---------------- atalhos */
  let gPending = 0;
  const GO = { y: 'payments', d: 'dashboard', o: 'orders', c: 'customers', p: 'gifts', k: 'coupons', l: 'plans', t: 'content', u: 'users', a: 'audit', b: 'backup' };
  addEventListener('keydown', (e) => {
    if (!user || $('#unlock')) return;
    const typing = e.target.closest('input, textarea, select, [contenteditable]');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('dialog.palette[open]')) palette(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return;
    if (e.key === '/') { e.preventDefault(); palette(); return; }
    if (e.key === '?') { e.preventDefault(); help(); return; }
    if (e.key === 'L' && e.shiftKey) { e.preventDefault(); lock(); return; }
    if (gPending && Date.now() - gPending < 1200 && GO[e.key]) { e.preventDefault(); gPending = 0; ctx.go('#/' + GO[e.key]); return; }
    gPending = e.key === 'g' ? Date.now() : 0;
    if (e.key === 'n' && A.views[current] && A.views[current].onNew && ctx.can('write')) { e.preventDefault(); A.views[current].onNew(); }
  });
  function help() {
    const row = (k, t) => `<tr><td>${k.split(' ').map((x) => `<kbd>${esc(x)}</kbd>`).join(' ')}</td><td>${esc(t)}</td></tr>`;
    U.modal({
      title: 'Atalhos de teclado',
      body: `<table class="table table--plain"><tbody>
        ${row('Ctrl K', 'Busca global e comandos')}${row('/', 'Busca global')}${row('?', 'Esta ajuda')}${row('n', 'Novo item na tela atual (cupom, usuário…)')}${row('Shift L', 'Bloquear o painel')}${row('Esc', 'Fechar janela ou painel')}
        ${NAV.flatMap((g) => g.items).map(([, l, , k]) => row(k, 'Ir para ' + l)).join('')}
      </tbody></table>`,
    });
  }

  /* ---------------- busca global (paleta de comandos) */
  async function palette() {
    const [orders, coupons] = await Promise.all([DB.orders.list().catch(() => []), DB.coupons.list().catch(() => [])]);
    const drafts = (window.LCGiftStore ? LCGiftStore.list() : []);
    const custMap = new Map();
    orders.forEach((o) => { if (o.customer.email && !custMap.has(o.customer.email)) custMap.set(o.customer.email, o.customer); });
    const actions = [
      ...NAV.flatMap((g) => g.items).map(([r, l, ic]) => ({ kind: 'Ir para', label: l, ic, run: () => ctx.go('#/' + r) })),
      { kind: 'Ação', label: 'Novo cupom', ic: 'plus', run: () => ctx.go('#/coupons?new=1'), perm: 'write' },
      { kind: 'Ação', label: 'Gerar dados de demonstração', ic: 'sparkle', run: () => ctx.go('#/backup?seed=1'), perm: 'write' },
      { kind: 'Ação', label: 'Exportar pedidos (CSV)', ic: 'download', run: () => ctx.go('#/orders?export=1') },
      { kind: 'Ação', label: 'Trocar tema claro/escuro', ic: 'moon', run: toggleTheme },
      { kind: 'Ação', label: 'Bloquear o painel', ic: 'lock', run: lock },
      { kind: 'Ação', label: 'Sair', ic: 'logout', run: logout },
    ].filter((a) => !a.perm || ctx.can(a.perm));
    const m = U.modal({
      title: 'Buscar', cls: 'palette', actions: false,
      body: `<div class="palette__box"><label class="sr-only" for="pal-q">Buscar</label><div class="palette__in">${icon('search')}<input id="pal-q" class="input" placeholder="Pedido, cliente, e-mail, cupom, presente ou comando…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list"></div>
        <ul id="pal-list" class="palette__list" role="listbox" aria-label="Resultados"></ul><p class="palette__hint"><kbd>↑</kbd><kbd>↓</kbd> navegar · <kbd>Enter</kbd> abrir · <kbd>Esc</kbd> fechar</p></div>`,
    });
    const inp = m.el.querySelector('#pal-q'), list = m.el.querySelector('#pal-list');
    let results = [], sel = 0;
    function search() {
      const q = U.fold(inp.value.trim());
      const has = (s) => U.fold(s).includes(q);
      results = [];
      if (!q) results = actions.slice(0, 9);
      else {
        results.push(...actions.filter((a) => has(a.label)));
        orders.filter((o) => has(o.id) || has(o.customer.name) || has(o.customer.email) || has((o.gift && o.gift.slug) || '')).slice(0, 8)
          .forEach((o) => results.push({ kind: 'Pedido', label: `${o.id} · ${o.customer.name || o.customer.email || 'sem nome'}`, sub: `${U.money(o.totals.total)} · ${U.STATUS[o.status][0]} · ${U.fmtDate(o.createdAt)}`, ic: 'orders', run: () => ctx.go('#/orders/' + encodeURIComponent(o.id)) }));
        [...custMap.values()].filter((c) => has(c.name) || has(c.email)).slice(0, 5)
          .forEach((c) => results.push({ kind: 'Cliente', label: c.name || c.email, sub: c.email, ic: 'customers', run: () => ctx.go('#/customers/' + encodeURIComponent(c.email)) }));
        coupons.filter((c) => has(c.code)).slice(0, 5).forEach((c) => results.push({ kind: 'Cupom', label: c.code, sub: c.type === 'pct' ? c.value + '%' : U.money(c.value), ic: 'tag', run: () => ctx.go('#/coupons?edit=' + encodeURIComponent(c.code)) }));
        drafts.filter((d) => has(d.name) || has(d.id)).slice(0, 5).forEach((d) => results.push({ kind: 'Presente', label: d.name, sub: d.id, ic: 'gift', run: () => ctx.go('#/gifts?q=' + encodeURIComponent(d.id)) }));
      }
      sel = 0; paint();
    }
    function paint() {
      list.innerHTML = results.length ? results.map((r, i) => `<li role="option" id="pal-${i}" aria-selected="${i === sel}" data-i="${i}">${icon(r.ic)}<span><b>${esc(r.label)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><em>${esc(r.kind)}</em></li>`).join('')
        : '<li class="palette__none">Nada encontrado.</li>';
      inp.setAttribute('aria-activedescendant', results.length ? 'pal-' + sel : '');
      const s = list.querySelector('[aria-selected=true]'); if (s) s.scrollIntoView({ block: 'nearest' });
    }
    const run = (i) => { const r = results[i]; if (!r) return; m.close(); r.run(); };
    inp.addEventListener('input', search);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(results.length - 1, sel + 1); paint(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
      if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    });
    list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) run(+li.dataset.i); });
    search(); inp.focus();
  }

  /* ---------------- início */
  function enterApp() { shell(); render(); }
  async function boot() {
    applyTheme(document.documentElement.dataset.theme || 'light');
    await DB.init();
    settings = await DB.settings.get(); A.settings = settings;
    if (!(await DB.auth.hasUsers())) { showSetup(); return; }
    const s = await DB.auth.session();
    if (!s) { showLogin(); return; }
    user = s.user;
    if (s.locked) { showLock(); return; }
    enterApp();
  }
  A.app = { lock, logout, toggleTheme, palette };
  boot().catch((e) => { console.error(e); root.innerHTML = U.empty('Não foi possível abrir o painel', e.message); });
})();
