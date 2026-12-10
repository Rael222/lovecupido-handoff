/* Love Cupido · camada de dados da loja (pedidos, cupons, planos, conteúdo, presentes, métricas, admin)
   =====================================================================================================
   MODO DEMONSTRAÇÃO: não existe servidor. Tudo fica no localStorage DESTE navegador (fotos dos presentes
   continuam no IndexedDB "lc-gift" de js/gift/store.js). Este arquivo é o ÚNICO ponto a trocar por uma API
   real: mantenha os mesmos nomes de método e devolva Promises com os mesmos formatos.

   window.LCDB  (todos os métodos públicos devolvem Promise, exceto track(), on(), SCHEMA, KEYS, notice())

   LCDB.init()                                  → garante o esquema (versão LCDB.SCHEMA) e migra dados antigos
   LCDB.on('change', fn(collection))            → aviso de mudança (também entre abas, via evento "storage")
   LCDB.track(event)                            → +1 no contador do dia. Eventos: view_index, view_criar,
                                                  view_previa, view_checkout, checkout_started, paid
   LCDB.notice()                                → mostra a faixa de manutenção nas páginas públicas (se ligada)

   orders   .list() .get(id) .record(order) .update(id, patch) .setStatus(id, status, note?)
            .addNote(id, text) .remove(id)
            Pedido: { id, createdAt, paidAt, status: pendente|pago|cancelado|reembolsado (só rótulos: nenhum
            dinheiro se move), customer:{name,email}, product, productName, plan, planName,
            coupon:{code,type,value,discount}|null, totals:{base,old,discount,total,installments,charged},
            method: pix|card, methodLabel, gift:{draftId,slug,link,from,to}, draftRef:{id,name,photos,updatedAt},
            notes:[{at,by,text}], timeline:[{at,by,type,text}], source: checkout|seed, demo:boolean }
            + (Fase B) locale: pt|ko|ja|en, currency: BRL|KRW|JPY|USD (valores na unidade principal da moeda; KRW/JPY inteiros),
            provider: demo|kiwify, extRef (ref. externa), utm. Cupom fixo: values:{BRL,KRW,JPY,USD}. Planos: byCurrency.<MOEDA>.
            settings.i18n.<ko|ja|en>.*, settings.rates, settings.promo, settings.payments (Kiwify; só dados públicos). stats: loc[dia][idioma].
            NUNCA contém dados de cartão, tokens ou segredos de provedores.
   coupons  .list() .get(code) .save(coupon) .remove(code) .resetUsage(code)
            Cupom: { code, type: pct|fixed, value, active, expiresAt:'YYYY-MM-DD'|'', usageLimit (0 = sem
            limite), used, products:[] (vazio = todos), minTotal, note, builtin, createdAt, updatedAt }
   plans    .get() → { order:[ids], items:{ id: {name,kicker,desc,price:{retro,livro,both},old:{…},active,
            featured,warn,editing,extra} } }   .save(overrides)   .reset()
   settings .get() .save(patch)   { brandName, supportWhatsApp, supportEmail, pixKeyText, guarantee,
            checkoutNote, successNote, maintenance:{on,text}, sessionMinutes, lockMinutes }
   gifts    .states() .setState(draftId, {status: active|disabled, expiresAt}) .statusOf(draftId)
   stats    .range(fromISO, toISO) → [{ day, view_index, …, paid }]  (soma reais + demonstração)
   audit    .list() .log(action, target, detail)   (só registra com um admin logado nesta aba)
   auth     .hasUsers() .setup({name,email,password}) .login(email,password) .logout() .session()
            .touch() .lock() .unlock(password) .isLocked() .users() .addUser(u) .updateUser(id,patch)
            .removeUser(id) .setPassword(id, newPassword) .changeOwnPassword(old, new) .can(perm)
            Senhas: PBKDF2-SHA256 (WebCrypto) com sal aleatório por usuário; nunca em texto puro.
            ATENÇÃO: autenticação só no navegador é DEMONSTRAÇÃO. Em produção, autenticação e permissões
            precisam ficar no servidor (quem tem o navegador tem os dados).
   demo     .seed(orders, statsByDay) .clear() .count()
   backup   .export({includeUsers}) .import(obj) .reset(scope: 'store'|'all')

   Chaves (localStorage): lc.db.v1.<meta|orders|coupons|plans|settings|gifts|stats|users|audit|guard>
   Sessão do admin: sessionStorage lc.db.v1.session (por aba).
   js/gift/plans.js e js/gift/store.js leem plans/coupons/settings/gifts/stats direto do localStorage
   (leitura síncrona na carga da página); se trocar por API, injete esses valores no HTML ou troque lá também. */
(function () {
  'use strict';
  const SCHEMA = 1;
  const NS = 'lc.db.v1.';
  const KEYS = {
    meta: NS + 'meta', orders: NS + 'orders', coupons: NS + 'coupons', plans: NS + 'plans', settings: NS + 'settings',
    gifts: NS + 'gifts', stats: NS + 'stats', users: NS + 'users', audit: NS + 'audit', guard: NS + 'guard', session: NS + 'session',
  };
  const STATUSES = ['pendente', 'pago', 'cancelado', 'reembolsado'];
  const EVENTS = ['view_index', 'view_criar', 'view_previa', 'view_checkout', 'checkout_started', 'paid'];
  const ROLES = { owner: 'Dono', editor: 'Editor', viewer: 'Leitura' };
  const PERMS = {
    owner: ['read', 'write', 'users', 'backup', 'settings', 'payments'],
    editor: ['read', 'write', 'settings'],
    viewer: ['read'],
  };
  const AUDIT_MAX = 3000;
  const DEFAULT_SETTINGS = {
    brandName: 'Love Cupido', supportWhatsApp: '', supportEmail: '', pixKeyText: '',
    guarantee: '', checkoutNote: '', successNote: '', maintenance: { on: false, text: 'Estamos em manutenção programada. Alguns recursos podem ficar instáveis por alguns minutos.' },
    sessionMinutes: 30, lockMinutes: 10,
    // por idioma (ko/ja/en): { guarantee, pixKeyText, checkoutNote, successNote, supportWhatsApp, supportEmail, maintenanceText } · pt = campos de cima
    i18n: {}, defaultCurrency: 'ALL', rates: {}, promo: { on: true, endsAt: '2027-01-31' }, payments: null,
  };
  const BUILTIN_COUPONS = [
    { code: 'AMOR10', type: 'pct', value: 10, note: 'Cupom de demonstração original' },
    { code: 'CUPIDO5', type: 'fixed', value: 5, values: { BRL: 5, KRW: 1000, JPY: 100, USD: 1 }, note: 'Cupom de demonstração original' },
  ];

  /* ------------------------------------------------------------------ armazenamento */
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (d === undefined ? null : d); } catch (e) { return d === undefined ? null : d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { throw new Error('Não deu para salvar neste navegador (memória cheia ou modo privado).'); } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const ss = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const nowISO = () => new Date().toISOString();
  const rid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const dayKey = (d) => { const x = d ? new Date(d) : new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const ok = (v) => Promise.resolve(v);
  const fail = (msg) => Promise.reject(new Error(msg));
  const round2 = (n) => Math.round(n * 100) / 100;

  /* ------------------------------------------------------------------ eventos */
  const listeners = {};
  const on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); return () => { listeners[ev] = listeners[ev].filter((f) => f !== fn); }; };
  const emit = (ev, data) => (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });
  const changed = (col) => emit('change', col);
  addEventListener('storage', (e) => {
    if (!e.key || e.key.indexOf(NS) !== 0) return;
    changed(e.key.slice(NS.length));
  });

  /* ------------------------------------------------------------------ esquema */
  function init() {
    const meta = ls.get(KEYS.meta);
    if (!meta) {
      ls.set(KEYS.meta, { schema: SCHEMA, createdAt: nowISO() });
      if (!ls.get(KEYS.coupons)) {
        const t = nowISO();
        ls.set(KEYS.coupons, BUILTIN_COUPONS.map((c) => normCoupon(Object.assign({ builtin: true, createdAt: t, updatedAt: t }, c))));
      }
      importLegacyOrders();
    } else if (meta.schema < SCHEMA) {
      // migrações futuras: if (meta.schema < 2) {...}
      meta.schema = SCHEMA; ls.set(KEYS.meta, meta);
    }
    return ok({ schema: SCHEMA });
  }
  // pedidos gravados pelo checkout antes desta camada existir (lc.gift.v1.orders, formato curto)
  function importLegacyOrders() {
    const legacy = ls.get('lc.gift.v1.orders', []);
    if (!legacy.length) return;
    const all = ls.get(KEYS.orders, []);
    legacy.forEach((o) => {
      if (all.some((x) => x.id === o.id)) return;
      all.push(normOrder({ id: o.id, createdAt: o.paidAt, paidAt: o.paidAt, status: 'pago', customer: { name: '', email: o.email || '' }, product: o.product, plan: o.plan,
        coupon: o.coupon ? { code: o.coupon } : null, totals: { total: o.total, installments: o.installments || 1 }, method: o.method, gift: { draftId: o.draftId, link: o.link }, source: 'checkout', demo: false }));
    });
    ls.set(KEYS.orders, all);
  }

  /* ------------------------------------------------------------------ sessão / ator (para auditoria e permissões) */
  function session() {
    const s = ss.get(KEYS.session);
    if (!s) return null;
    const u = ls.get(KEYS.users, []).find((x) => x.id === s.uid && x.active !== false);
    if (!u) { ss.del(KEYS.session); return null; }
    const set = getSettings();
    if (Date.now() - s.last > set.sessionMinutes * 60e3) { ss.del(KEYS.session); return null; }
    return { user: publicUser(u), started: s.started, last: s.last, locked: !!s.locked };
  }
  const actor = () => { const s = session(); return s && !s.locked ? s.user : null; };
  function can(perm) { const a = actor(); return !!(a && (PERMS[a.role] || []).includes(perm)); }
  function guard(perm) { if (!can(perm)) throw new Error(perm === 'read' ? 'Entre no painel para continuar.' : 'Seu papel não permite esta ação.'); }
  function auditLog(action, target, detail) {
    const a = actor();
    if (!a) return;
    const all = ls.get(KEYS.audit, []);
    all.push({ id: rid('au'), at: nowISO(), by: { id: a.id, name: a.name, role: a.role }, action, target: target || '', detail: detail || '' });
    if (all.length > AUDIT_MAX) all.splice(0, all.length - AUDIT_MAX);
    ls.set(KEYS.audit, all);
    changed('audit');
  }
  // envolve uma mutação: checa permissão, executa, registra auditoria, avisa mudança
  function mutate(perm, col, fn) {
    return new Promise((resolve, reject) => {
      try { guard(perm); const r = fn(); changed(col); resolve(r); } catch (e) { reject(e); }
    });
  }

  /* ------------------------------------------------------------------ pedidos */
  function normOrder(o) {
    const t = o.totals || {};
    const out = Object.assign({
      id: o.id || rid('LC'), createdAt: o.createdAt || nowISO(), paidAt: o.paidAt || null, status: STATUSES.includes(o.status) ? o.status : 'pendente',
      customer: { name: '', email: '' }, product: 'both', productName: '', plan: '', planName: '', coupon: null,
      method: 'pix', methodLabel: '', gift: {}, draftRef: null, notes: [], timeline: [], source: 'checkout', demo: false,
    }, o);
    out.customer = { name: String((o.customer && o.customer.name) || ''), email: String((o.customer && o.customer.email) || '').toLowerCase() };
    out.totals = { base: +t.base || +t.total || 0, old: +t.old || 0, discount: +t.discount || 0, total: +t.total || 0, installments: +t.installments || 1, charged: +t.charged || +t.total || 0 };
    if (!out.methodLabel) out.methodLabel = out.method === 'card' ? `Cartão${out.totals.installments > 1 ? ` ${out.totals.installments}x` : ''}` : 'Pix';
    // nunca guardar nada que pareça dado de cartão
    delete out.card; delete out.cardNumber; delete out.cvv; delete out.holder;
    // Valores sempre na unidade principal da moeda do pedido (BRL/USD com centavos, KRW/JPY inteiros). Pedidos antigos = pt/BRL.
    out.locale = LOCALES.includes(o.locale) ? o.locale : 'pt';
    out.currency = CURRENCIES.includes(o.currency) ? o.currency : CUR_OF[out.locale];
    out.provider = o.provider === 'kiwify' ? 'kiwify' : 'demo';
    out.extRef = String(o.extRef || '').slice(0, 120);
    out.utm = o.utm && typeof o.utm === 'object' ? o.utm : null;
    return out;
  }
  const allOrders = () => ls.get(KEYS.orders, []);
  /** pedido real passou a pago fora do checkout (manual/webhook): validade do plano 24h + contador de funil */
  function paidSideEffects(o) {
    if (o.plan === '24h' && o.gift && o.gift.draftId) setGiftStateRaw(o.gift.draftId, { expiresAt: new Date(Date.parse(o.paidAt) + 864e5).toISOString(), auto: true });
    track('paid', o.locale);
  }
  const orders = {
    list() { try { guard('read'); } catch (e) { return Promise.reject(e); } return ok(allOrders().slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))); },
    get(id) { try { guard('read'); } catch (e) { return Promise.reject(e); } return ok(allOrders().find((o) => o.id === id) || null); },
    /** Grava (ou atualiza pelo id) um pedido vindo do checkout. Não exige login: é o "servidor" recebendo o pedido. */
    record(input) {
      return new Promise((resolve, reject) => {
        try {
          const all = allOrders();
          const i = all.findIndex((o) => o.id === input.id);
          const prev = i >= 0 ? all[i] : null;
          const o = normOrder(Object.assign({}, prev || {}, input, prev ? { createdAt: prev.createdAt, notes: prev.notes, timeline: prev.timeline.slice() } : { notes: [], timeline: [] }));
          const by = { id: 'checkout', name: 'Checkout' };
          if (!prev) o.timeline.push({ at: o.createdAt, by, type: 'created', text: o.status === 'pago' ? 'Pedido criado e pago (demonstração)' : 'Pedido criado, aguardando pagamento' });
          if (prev && prev.status !== o.status) o.timeline.push({ at: nowISO(), by, type: 'status', text: `Status: ${prev.status} → ${o.status}` });
          const becamePaid = o.status === 'pago' && (!prev || prev.status !== 'pago');
          if (becamePaid) {
            o.paidAt = o.paidAt || nowISO();
            if (o.coupon && o.coupon.code) bumpCoupon(o.coupon.code, 1);
            if (o.plan === '24h' && o.gift && o.gift.draftId) setGiftStateRaw(o.gift.draftId, { expiresAt: new Date(Date.parse(o.paidAt) + 864e5).toISOString(), auto: true });
            track('paid', o.locale);
          }
          if (i >= 0) all[i] = o; else all.push(o);
          ls.set(KEYS.orders, all);
          changed('orders');
          resolve(o);
        } catch (e) { reject(e); }
      });
    },
    update(id, patch) {
      return mutate('write', 'orders', () => {
        const all = allOrders(), o = all.find((x) => x.id === id);
        if (!o) throw new Error('Pedido não encontrado.');
        const allowed = ['customer'];
        Object.keys(patch).forEach((k) => { if (allowed.includes(k)) o[k] = Object.assign({}, o[k], patch[k]); });
        o.customer.email = String(o.customer.email || '').toLowerCase();
        o.timeline.push({ at: nowISO(), by: who(), type: 'edit', text: 'Dados do cliente editados' });
        ls.set(KEYS.orders, all);
        auditLog('order.update', id, Object.keys(patch).join(', '));
        return o;
      });
    },
    setStatus(id, status, note) {
      return mutate('write', 'orders', () => {
        if (!STATUSES.includes(status)) throw new Error('Status inválido.');
        const all = allOrders(), o = all.find((x) => x.id === id);
        if (!o) throw new Error('Pedido não encontrado.');
        if (o.status === status) return o;
        const prev = o.status;
        o.status = status;
        if (status === 'pago' && !o.paidAt) o.paidAt = nowISO();
        if (o.coupon && o.coupon.code) { if (status === 'pago' && prev !== 'pago') bumpCoupon(o.coupon.code, 1); }
        if (status === 'pago' && prev !== 'pago' && !o.demo) paidSideEffects(o);
        o.timeline.push({ at: nowISO(), by: who(), type: 'status', text: `Status: ${prev} → ${status}${note ? ` · ${note}` : ''} (apenas rótulo, nenhum valor movimentado)` });
        ls.set(KEYS.orders, all);
        auditLog('order.status', id, `${prev} → ${status}`);
        return o;
      });
    },
    addNote(id, text) {
      return mutate('write', 'orders', () => {
        const t = String(text || '').trim().slice(0, 2000);
        if (!t) throw new Error('A nota está vazia.');
        const all = allOrders(), o = all.find((x) => x.id === id);
        if (!o) throw new Error('Pedido não encontrado.');
        const n = { at: nowISO(), by: who(), text: t };
        o.notes.push(n);
        o.timeline.push({ at: n.at, by: n.by, type: 'note', text: 'Nota adicionada' });
        ls.set(KEYS.orders, all);
        auditLog('order.note', id, t.slice(0, 80));
        return o;
      });
    },
    logEvent(id, text) {   // ex.: "link reenviado por WhatsApp"
      return mutate('write', 'orders', () => {
        const all = allOrders(), o = all.find((x) => x.id === id);
        if (!o) throw new Error('Pedido não encontrado.');
        o.timeline.push({ at: nowISO(), by: who(), type: 'event', text });
        ls.set(KEYS.orders, all);
        auditLog('order.event', id, text);
        return o;
      });
    },
    /** provedor + referência externa (ex.: id do pedido na Kiwify) */
    setExternal(id, patch) {
      return mutate('write', 'orders', () => {
        const all = allOrders(), o = all.find((x) => x.id === id);
        if (!o) throw new Error('Pedido não encontrado.');
        if ('provider' in patch) o.provider = patch.provider === 'kiwify' ? 'kiwify' : 'demo';
        if ('extRef' in patch) o.extRef = String(patch.extRef || '').trim().slice(0, 120);
        o.timeline.push({ at: nowISO(), by: who(), type: 'edit', text: `Provedor: ${o.provider}${o.extRef ? ` · ref. externa ${o.extRef}` : ''}` });
        ls.set(KEYS.orders, all);
        auditLog('order.external', id, `${o.provider} ${o.extRef}`);
        return o;
      });
    },
    /** "Marcar como pago (manual)": confirmação feita por uma pessoa (ex.: viu a venda no painel da Kiwify) */
    markPaidManual(id, extRef) {
      return mutate('write', 'orders', () => {
        const all = allOrders(), o = all.find((x) => x.id === id);
        if (!o) throw new Error('Pedido não encontrado.');
        if (o.status === 'pago') throw new Error('Este pedido já está pago.');
        const prev = o.status;
        o.status = 'pago'; o.paidAt = o.paidAt || nowISO();
        if (extRef) o.extRef = String(extRef).trim().slice(0, 120);
        if (o.coupon && o.coupon.code) bumpCoupon(o.coupon.code, 1);
        if (!o.demo) paidSideEffects(o);
        o.timeline.push({ at: nowISO(), by: who(), type: 'status', text: `Status: ${prev} → pago · marcado como pago manualmente${o.extRef ? ` (ref. ${o.extRef})` : ''}` });
        ls.set(KEYS.orders, all);
        auditLog('order.paid.manual', id, `${prev} → pago${o.extRef ? ' · ' + o.extRef : ''}`);
        return o;
      });
    },
    /** evento de pagamento colado (webhook sem servidor): acha o pedido por id/ref./e-mail+produto ou cria um novo */
    applyEvent(ev) {
      return mutate('write', 'orders', () => {
        const all = allOrders();
        let o = (ev.matchId && all.find((x) => x.id === ev.matchId)) || (ev.extRef && all.find((x) => x.extRef === ev.extRef)) || null;
        if (!o && ev.email) o = all.filter((x) => x.provider === 'kiwify' && x.customer.email === String(ev.email).toLowerCase() && (!ev.product || x.product === ev.product)).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0] || null;
        let created = false;
        if (!o) {
          if (!ev.create) throw new Error('Nenhum pedido corresponde a este evento.');
          o = normOrder(Object.assign({ source: 'webhook', provider: 'kiwify', status: 'pendente' }, ev.create));
          o.timeline = [{ at: o.createdAt, by: who(), type: 'created', text: 'Pedido criado a partir de um evento colado (Kiwify)' }];
          all.push(o); created = true;
        }
        const prev = o.status;
        if (ev.extRef) o.extRef = String(ev.extRef).slice(0, 120);
        o.provider = 'kiwify';
        if (ev.status && STATUSES.includes(ev.status) && ev.status !== prev) {
          o.status = ev.status;
          if (ev.status === 'pago') {
            o.paidAt = o.paidAt || ev.at || nowISO();
            if (o.coupon && o.coupon.code) bumpCoupon(o.coupon.code, 1);
            if (!o.demo) paidSideEffects(o);
          }
          o.timeline.push({ at: nowISO(), by: who(), type: 'status', text: `Status: ${prev} → ${ev.status} · evento ${ev.eventType || '?'} (colado no painel)` });
        } else o.timeline.push({ at: nowISO(), by: who(), type: 'event', text: `Evento ${ev.eventType || '?'} colado: status mantido (${o.status})` });
        ls.set(KEYS.orders, all);
        auditLog('order.webhook', o.id, `${ev.eventType || '?'} · ${prev} → ${o.status}${created ? ' · criado' : ''}`);
        return { order: o, created, prev };
      });
    },
    remove(id) {
      return mutate('backup', 'orders', () => {
        ls.set(KEYS.orders, allOrders().filter((o) => o.id !== id));
        auditLog('order.delete', id, '');
        return true;
      });
    },
  };
  const who = () => { const a = actor(); return a ? { id: a.id, name: a.name } : { id: 'system', name: 'Sistema' }; };

  /* ------------------------------------------------------------------ cupons */
  /** cupom de valor fixo: valor por moeda { BRL, KRW, JPY, USD }; moedas ausentes = o cupom não vale nelas. Porcentagem é global. */
  function normValues(v) {
    const out = {};
    if (v && typeof v === 'object') ['BRL', 'KRW', 'JPY', 'USD'].forEach((k) => { if (v[k] != null && v[k] !== '' && +v[k] >= 0) out[k] = (k === 'KRW' || k === 'JPY') ? Math.round(+v[k]) : Math.round(+v[k] * 100) / 100; });
    return out;
  }
  function normCoupon(c) {
    const code = String(c.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    return {
      code, type: c.type === 'fixed' ? 'fixed' : 'pct', value: Math.max(0, +c.value || 0), active: c.active !== false,
      expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(c.expiresAt || '') ? c.expiresAt : '', usageLimit: Math.max(0, Math.floor(+c.usageLimit || 0)),
      used: Math.max(0, Math.floor(+c.used || 0)), products: Array.isArray(c.products) ? c.products.filter((p) => ['retro', 'livro', 'both'].includes(p)) : [],
      minTotal: Math.max(0, +c.minTotal || 0), note: String(c.note || '').slice(0, 200), builtin: !!c.builtin, demo: !!c.demo,
      values: normValues(c.values), minTotals: normValues(c.minTotals),
      createdAt: c.createdAt || nowISO(), updatedAt: c.updatedAt || nowISO(),
    };
  }
  const allCoupons = () => { const c = ls.get(KEYS.coupons); return c || BUILTIN_COUPONS.map((x) => normCoupon(Object.assign({ builtin: true }, x))); };
  function bumpCoupon(code, n) {
    const all = allCoupons(), c = all.find((x) => x.code === String(code).toUpperCase());
    if (!c) return;
    c.used = Math.max(0, c.used + n);
    ls.set(KEYS.coupons, all);
    changed('coupons');
  }
  const coupons = {
    list() { try { guard('read'); } catch (e) { return Promise.reject(e); } return ok(allCoupons()); },
    get(code) { return ok(allCoupons().find((c) => c.code === String(code || '').toUpperCase()) || null); },
    save(input, originalCode) {
      return mutate('write', 'coupons', () => {
        const c = normCoupon(input);
        if (c.code.length < 3) throw new Error('O código precisa de 3 a 20 letras ou números.');
        if (c.type === 'fixed') {
          const vs = Object.keys(c.values).filter((k) => c.values[k] > 0);
          if (!vs.length) throw new Error('Informe o valor do desconto em pelo menos uma moeda.');
          if ('BRL' in c.values) c.value = c.values.BRL; else if (!c.value) c.value = c.values[vs[0]];
        } else if (!c.value) throw new Error('Informe o valor do desconto.');
        if (c.type === 'pct' && c.value > 100) throw new Error('Porcentagem máxima: 100%.');
        const all = allCoupons();
        const orig = originalCode ? String(originalCode).toUpperCase() : null;
        if (all.some((x) => x.code === c.code && x.code !== orig)) throw new Error(`Já existe um cupom ${c.code}.`);
        const i = orig ? all.findIndex((x) => x.code === orig) : -1;
        if (i >= 0) { c.createdAt = all[i].createdAt; c.used = input.used != null ? c.used : all[i].used; c.builtin = all[i].builtin; c.updatedAt = nowISO(); all[i] = c; }
        else { c.createdAt = c.updatedAt = nowISO(); all.push(c); }
        ls.set(KEYS.coupons, all);
        auditLog(i >= 0 ? 'coupon.update' : 'coupon.create', c.code, `${c.type === 'pct' ? c.value + '%' : (c.values && typeof c.values[(window.LCGiftPlans||{}).currency] === 'number' ? (window.LCGiftPlans.fmt(c.values[window.LCGiftPlans.currency])) : 'R$ ' + c.value)}${c.active ? '' : ' · inativo'}`);
        return c;
      });
    },
    remove(code) {
      return mutate('write', 'coupons', () => {
        const all = allCoupons();
        ls.set(KEYS.coupons, all.filter((c) => c.code !== code));
        auditLog('coupon.delete', code, '');
        return true;
      });
    },
    resetUsage(code) {
      return mutate('write', 'coupons', () => {
        const all = allCoupons(), c = all.find((x) => x.code === code);
        if (!c) throw new Error('Cupom não encontrado.');
        c.used = 0; c.updatedAt = nowISO();
        ls.set(KEYS.coupons, all);
        auditLog('coupon.resetUsage', code, '');
        return c;
      });
    },
  };

  /* ------------------------------------------------------------------ planos (sobrescritas do admin sobre js/gift/plans.js)
     Formato guardado: { currency:'BRL', order, items, byCurrency:{ KRW:{order,items}, JPY:{…}, USD:{…} }, updatedAt }.
     O nível de cima vale para BRL (pt-BR); cada outra moeda fica em byCurrency[MOEDA] (ver plans.js de cada idioma). */
  const CURRENCIES = ['BRL', 'KRW', 'JPY', 'USD'];
  const LOCALES = ['pt', 'ko', 'ja', 'en'];
  const CUR_OF = { pt: 'BRL', ko: 'KRW', ja: 'JPY', en: 'USD' };
  const ZERO_DEC = { KRW: 1, JPY: 1 };
  const plans = {
    get(cur) {
      const d = ls.get(KEYS.plans, { order: [], items: {} });
      if (!cur) return ok(d);
      return ok(cur === 'BRL' ? { order: d.order || [], items: d.items || {}, updatedAt: d.updatedAt } : ((d.byCurrency || {})[cur] || { order: [], items: {} }));
    },
    save(ov, cur) {
      cur = CURRENCIES.includes(cur) ? cur : 'BRL';
      return mutate('write', 'plans', () => {
        const items = ov.items || {};
        const actives = Object.keys(items).filter((k) => items[k].active !== false);
        if (!actives.length) throw new Error('Deixe pelo menos um plano ativo.');
        Object.keys(items).forEach((k) => {
          ['price', 'old'].forEach((f) => Object.keys(items[k][f] || {}).forEach((p) => {
            let v = +items[k][f][p];
            if (ZERO_DEC[cur]) { if (!Number.isInteger(v)) throw new Error(`${cur} não tem centavos: use valores inteiros (plano ${k}).`); }
            else v = round2(v);
            if (!(v >= 0) || v > (ZERO_DEC[cur] ? 99999999 : 99999)) throw new Error('Preço inválido.');
            items[k][f][p] = v;
          }));
          if ('name' in items[k] && !String(items[k].name || '').trim()) throw new Error('Todo plano precisa de um nome.');
        });
        const prev = ls.get(KEYS.plans, {});
        const part = { order: ov.order || Object.keys(items), items, updatedAt: nowISO() };
        const data = cur === 'BRL' ? Object.assign({}, prev, part, { currency: 'BRL' }) : Object.assign({}, prev, { byCurrency: Object.assign({}, prev.byCurrency || {}, { [cur]: part }) });
        ls.set(KEYS.plans, data);
        auditLog('plans.save', `${cur}: ` + part.order.join(', '), '');
        return data;
      });
    },
    reset(cur) {
      return mutate('write', 'plans', () => {
        const prev = ls.get(KEYS.plans, {});
        if (!cur) ls.del(KEYS.plans);
        else if (cur === 'BRL') { const bc = prev.byCurrency; if (bc && Object.keys(bc).length) ls.set(KEYS.plans, { byCurrency: bc }); else ls.del(KEYS.plans); }
        else { const bc = Object.assign({}, prev.byCurrency || {}); delete bc[cur]; if (Object.keys(bc).length || (prev.items && Object.keys(prev.items).length)) ls.set(KEYS.plans, Object.assign({}, prev, { byCurrency: bc })); else ls.del(KEYS.plans); }
        auditLog('plans.reset', cur || 'tudo', 'voltou aos preços padrão');
        return true;
      });
    },
  };

  /* ------------------------------------------------------------------ conteúdo e ajustes */
  function getSettings() {
    const s = ls.get(KEYS.settings, {});
    return Object.assign(clone(DEFAULT_SETTINGS), s, { maintenance: Object.assign({}, DEFAULT_SETTINGS.maintenance, s.maintenance || {}), i18n: s.i18n && typeof s.i18n === 'object' ? s.i18n : {},
      rates: s.rates && typeof s.rates === 'object' ? s.rates : {}, promo: Object.assign({}, DEFAULT_SETTINGS.promo, s.promo || {}), payments: normPaymentsSafe(s.payments) });
  }
  function normPaymentsSafe(p) { try { return normPayments(p, true); } catch (e) { return clone(DEFAULT_PAYMENTS); } }
  /* ------------------------------------------------------------------ pagamentos (Kiwify): só configuração PÚBLICA (links, nomes de parâmetros, ids não secretos).
     NUNCA guardar token de webhook, client secret ou chave de API aqui: segredos ficam em variáveis de ambiente do servidor. */
  const PAY_PRODUCTS = ['retro', 'livro', 'both'], PAY_PLANS = ['24h', 'sempre', 'completo'];
  const payKey = (prod, plan, loc) => `${prod}|${plan}|${loc}`;
  const DEFAULT_PAYMENTS = {
    mode: { pt: 'demo', ko: 'demo', ja: 'demo', en: 'demo' }, links: {}, allowHosts: [],
    params: { name: 'name', email: 'email', phone: '', ref: 'src', ref2: 'sck' }, prefill: true, utm: true, successUrl: '',
    ids: { store: '', products: {} },
  };
  function normPayments(p, lenient) {
    p = p || {};
    const out = clone(DEFAULT_PAYMENTS), PAY = window.LCPay;
    LOCALES.forEach((l) => { out.mode[l] = p.mode && p.mode[l] === 'kiwify' ? 'kiwify' : 'demo'; });
    out.allowHosts = (Array.isArray(p.allowHosts) ? p.allowHosts : []).map((h) => String(h).trim().toLowerCase()).filter(Boolean).slice(0, 10);
    out.allowHosts.forEach((h) => { if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/.test(h)) throw new Error(`Domínio permitido inválido: ${h}`); });
    Object.keys(p.links || {}).forEach((k) => {
      const v = String(p.links[k] || '').trim();
      if (!v) return;
      const [pr, pl, lo] = k.split('|');
      if (!PAY_PRODUCTS.includes(pr) || !PAY_PLANS.includes(pl) || !LOCALES.includes(lo)) return;
      if (lenient) { out.links[k] = v; return; }
      if (!PAY) throw new Error('js/gift/pay.js não carregado: não dá para validar os links.');
      const r = PAY.validateUrl(v, out.allowHosts);
      if (!r.ok) throw new Error(`Link ${pr} · ${pl} · ${lo}: ${r.error}`);
      out.links[k] = r.url;
    });
    const nm = (v, d) => { v = String(v == null ? d : v).trim(); if (v && !/^[A-Za-z0-9_.\-\[\]]{1,40}$/.test(v)) throw new Error(`Nome de parâmetro inválido: ${v}`); return v; };
    ['name', 'email', 'phone', 'ref', 'ref2'].forEach((k) => { out.params[k] = nm(p.params && p.params[k], DEFAULT_PAYMENTS.params[k]); });
    out.prefill = p.prefill !== false; out.utm = p.utm !== false;
    out.successUrl = String(p.successUrl || '').trim().slice(0, 300);
    const id = (v) => { v = String(v || '').trim(); if (v.length > 80 || !/^[A-Za-z0-9_\-:.]*$/.test(v)) throw new Error('Identificador inválido (só letras, números e - _ : .; máx. 80). Segredos não pertencem aqui.'); return v; };
    out.ids.store = id(p.ids && p.ids.store);
    PAY_PRODUCTS.forEach((k) => { const v = id(p.ids && p.ids.products && p.ids.products[k]); if (v) out.ids.products[k] = v; });
    return out;
  }
  const payments = {
    get() { try { guard('read'); } catch (e) { return Promise.reject(e); } return ok(getSettings().payments); },
    save(p) {
      return mutate('payments', 'settings', () => {
        const next = normPayments(p), cur = getSettings();
        cur.payments = next;
        ls.set(KEYS.settings, cur);
        auditLog('payments.save', LOCALES.map((l) => `${l}:${next.mode[l]}`).join(' '), `${Object.keys(next.links).length} link(s)`);
        return next;
      });
    },
    norm: normPayments, key: payKey, PRODUCTS: PAY_PRODUCTS, PLANS: PAY_PLANS,
  };

  const settings = {
    get() { return ok(getSettings()); },
    pageLang() { return pageLang(); },
    defaults() { return clone(DEFAULT_SETTINGS); },
    save(patch) {
      return mutate('settings', 'settings', () => {
        const cur = getSettings();
        const pt = Object.assign({}, patch); delete pt.payments;   // configuração de pagamentos só pelo método payments.save (papel dono)
        const next = Object.assign(cur, pt);
        next.sessionMinutes = Math.min(720, Math.max(5, Math.round(+next.sessionMinutes || 30)));
        next.lockMinutes = Math.min(next.sessionMinutes, Math.max(1, Math.round(+next.lockMinutes || 10)));
        ['brandName', 'supportWhatsApp', 'supportEmail', 'pixKeyText', 'guarantee', 'checkoutNote', 'successNote'].forEach((k) => { next[k] = String(next[k] || '').slice(0, 500); });
        if (!next.brandName.trim()) next.brandName = DEFAULT_SETTINGS.brandName;
        if (next.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(next.supportEmail)) throw new Error('E-mail de suporte inválido.');
        const I = {}, T = ['guarantee', 'pixKeyText', 'checkoutNote', 'successNote', 'supportWhatsApp', 'supportEmail', 'maintenanceText'];
        ['ko', 'ja', 'en'].forEach((l) => { const src = (next.i18n || {})[l] || {}; I[l] = {}; T.forEach((k) => { const v = String(src[k] || '').trim().slice(0, 500); if (v) I[l][k] = v; });
          if (I[l].supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(I[l].supportEmail)) throw new Error(`E-mail de suporte inválido (${l}).`); });
        next.i18n = I;
        next.defaultCurrency = next.defaultCurrency === 'ALL' || CURRENCIES.includes(next.defaultCurrency) ? next.defaultCurrency : 'ALL';
        const R = {}; Object.keys(next.rates || {}).forEach((k) => { const v = +next.rates[k]; if (CURRENCIES.includes(k) && k !== 'BRL' && v > 0 && isFinite(v)) R[k] = v; }); next.rates = R;
        const pr = next.promo || {}; next.promo = { on: pr.on !== false, endsAt: /^\d{4}-\d{2}-\d{2}$/.test(pr.endsAt || '') ? pr.endsAt : '' };
        next.payments = getSettings().payments;
        ls.set(KEYS.settings, next);
        auditLog('settings.save', Object.keys(patch).join(', '), '');
        return next;
      });
    },
  };

  /* ------------------------------------------------------------------ presentes (estado do link) */
  function setGiftStateRaw(id, patch) {
    const all = ls.get(KEYS.gifts, {});
    all[id] = Object.assign({ status: 'active', expiresAt: '' }, all[id] || {}, patch, { updatedAt: nowISO() });
    ls.set(KEYS.gifts, all);
    changed('gifts');
    return all[id];
  }
  function statusOf(id) {
    const g = ls.get(KEYS.gifts, {})[id];
    if (!g) return 'active';
    if (g.status === 'disabled') return 'disabled';
    if (g.expiresAt && Date.parse(g.expiresAt) < Date.now()) return 'expired';
    return 'active';
  }
  const gifts = {
    states() { return ok(ls.get(KEYS.gifts, {})); },
    statusOf(id) { return ok(statusOf(id)); },
    setState(id, patch) {
      return mutate('write', 'gifts', () => {
        const p = {};
        if ('status' in patch) p.status = patch.status === 'disabled' ? 'disabled' : 'active';
        if ('expiresAt' in patch) p.expiresAt = patch.expiresAt ? new Date(patch.expiresAt).toISOString() : '';
        const r = setGiftStateRaw(id, p);
        auditLog('gift.state', id, [p.status, 'expiresAt' in p ? `expira: ${p.expiresAt || 'nunca'}` : ''].filter(Boolean).join(' · '));
        return r;
      });
    },
  };

  /* ------------------------------------------------------------------ métricas simples (contadores por dia) */
  /** idioma da página atual (<html lang>): pt | ko | ja | en */
  function pageLang() { const l = String((document.documentElement && document.documentElement.lang) || 'pt').slice(0, 2).toLowerCase(); return LOCALES.includes(l) ? l : 'pt'; }
  /** contadores por dia: st.real[dia][evento] (total) e st.loc[dia][idioma][evento] (dimensão de idioma; st.locDemo = demonstração) */
  function track(ev, lang) {
    if (!EVENTS.includes(ev) || /[?&]lcdiag=1/.test(location.search)) return;   // iframes da verificação do painel não contam
    try {
      const st = ls.get(KEYS.stats, { real: {}, demo: {} });
      const k = dayKey(), L = LOCALES.includes(lang) ? lang : pageLang();
      st.real = st.real || {};
      st.real[k] = st.real[k] || {};
      st.real[k][ev] = (st.real[k][ev] || 0) + 1;
      st.loc = st.loc || {}; st.loc[k] = st.loc[k] || {}; st.loc[k][L] = st.loc[k][L] || {};
      st.loc[k][L][ev] = (st.loc[k][L][ev] || 0) + 1;
      ls.set(KEYS.stats, st);
    } catch (e) { /* métricas nunca quebram a página */ }
  }
  const stats = {
    /** locale opcional: 'pt'|'ko'|'ja'|'en' → só os contadores daquele idioma */
    range(from, to, locale) {
      try { guard('read'); } catch (e) { return Promise.reject(e); }
      const st = ls.get(KEYS.stats, { real: {}, demo: {} });
      const out = [];
      const d = new Date(from + 'T12:00:00'), end = new Date(to + 'T12:00:00');
      while (d <= end) {
        const k = dayKey(d), row = { day: k };
        if (locale) EVENTS.forEach((e) => { row[e] = ((((st.loc || {})[k] || {})[locale]) || {})[e] || 0; row[e] += ((((st.locDemo || {})[k] || {})[locale]) || {})[e] || 0; });
        else EVENTS.forEach((e) => { row[e] = ((st.real || {})[k] || {})[e] || 0; row[e] += ((st.demo || {})[k] || {})[e] || 0; });
        out.push(row);
        d.setDate(d.getDate() + 1);
      }
      return ok(out);
    },
  };

  /* ------------------------------------------------------------------ auditoria */
  const audit = {
    list() { try { guard('read'); } catch (e) { return Promise.reject(e); } return ok(ls.get(KEYS.audit, []).slice().reverse()); },
    log(action, target, detail) { auditLog(action, target, detail); return ok(true); },
  };

  /* ------------------------------------------------------------------ autenticação (DEMONSTRAÇÃO: só no navegador) */
  const ITER = 310000;
  const enc = new TextEncoder();
  const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (h) => new Uint8Array(h.match(/.{2}/g).map((x) => parseInt(x, 16)));
  async function pbkdf2(password, saltHex, iterations) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Este navegador não tem WebCrypto (abra por http://localhost ou https).');
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
    return toHex(bits);
  }
  const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));
  function sameHex(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active !== false, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt || null });
  function checkPassword(p) {
    if (typeof p !== 'string' || p.length < 8) throw new Error('A senha precisa de pelo menos 8 caracteres.');
    if (p.length > 200) throw new Error('Senha longa demais.');
    if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) throw new Error('Use letras e números na senha.');
  }
  const normEmail = (e) => String(e || '').trim().toLowerCase();
  const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  async function makeUser(u) {
    const name = String(u.name || '').trim().slice(0, 80), email = normEmail(u.email);
    if (!name) throw new Error('Informe o nome.');
    if (!emailOk(email)) throw new Error('E-mail inválido.');
    checkPassword(u.password);
    const salt = newSalt();
    return { id: rid('u'), name, email, role: ROLES[u.role] ? u.role : 'viewer', active: true, salt, iterations: ITER, hash: await pbkdf2(u.password, salt, ITER), createdAt: nowISO() };
  }
  function startSession(u) { const t = Date.now(); ss.set(KEYS.session, { uid: u.id, started: t, last: t, locked: false }); }
  // limite de tentativas: 5 erros → espera crescente (guardado no localStorage)
  function guardState() { return ls.get(KEYS.guard, { fails: 0, until: 0 }); }
  function guardCheck() { const g = guardState(); if (g.until > Date.now()) throw new Error(`Muitas tentativas. Tente de novo em ${Math.ceil((g.until - Date.now()) / 1000)} s.`); }
  function guardFail() { const g = guardState(); g.fails += 1; if (g.fails >= 5) g.until = Date.now() + Math.min(300, 15 * Math.pow(2, g.fails - 5)) * 1000; ls.set(KEYS.guard, g); }
  const guardOk = () => ls.set(KEYS.guard, { fails: 0, until: 0 });
  const allUsers = () => ls.get(KEYS.users, []);

  const auth = {
    ROLES, PERMS,
    note: 'Autenticação apenas no navegador: serve para demonstração. Uma instalação real precisa de login, sessão e permissões no servidor.',
    hasUsers() { return ok(allUsers().length > 0); },
    async setup(u) {
      if (allUsers().length) throw new Error('O painel já tem um administrador. Entre com a sua senha.');
      const user = await makeUser(Object.assign({}, u, { role: 'owner' }));
      user.lastLoginAt = nowISO();
      ls.set(KEYS.users, [user]);
      startSession(user);
      auditLog('auth.setup', user.email, 'administrador criado');
      changed('users');
      return publicUser(user);
    },
    async login(email, password) {
      guardCheck();
      const all = allUsers(), u = all.find((x) => x.email === normEmail(email));
      // calcula o hash mesmo sem usuário, para não revelar quais e-mails existem pelo tempo de resposta
      const h = await pbkdf2(String(password || ''), u ? u.salt : '00000000000000000000000000000000', u ? u.iterations : ITER);
      if (!u || !sameHex(h, u.hash) || u.active === false) { guardFail(); throw new Error(u && u.active === false ? 'Este usuário está desativado.' : 'E-mail ou senha incorretos.'); }
      guardOk();
      u.lastLoginAt = nowISO(); ls.set(KEYS.users, all);
      startSession(u);
      auditLog('auth.login', u.email, '');
      return publicUser(u);
    },
    logout() { auditLog('auth.logout', (actor() || {}).email || '', ''); ss.del(KEYS.session); return ok(true); },
    session() { return ok(session()); },
    sessionSync: session,
    touch() { const s = ss.get(KEYS.session); if (s && !s.locked) { s.last = Date.now(); ss.set(KEYS.session, s); } },
    lock() { const s = ss.get(KEYS.session); if (s) { auditLog('auth.lock', '', ''); s.locked = true; ss.set(KEYS.session, s); } return ok(true); },
    isLocked() { const s = session(); return !!(s && s.locked); },
    async unlock(password) {
      guardCheck();
      const s = ss.get(KEYS.session); if (!s) throw new Error('Sessão encerrada. Entre de novo.');
      const u = allUsers().find((x) => x.id === s.uid);
      if (!u) throw new Error('Sessão encerrada. Entre de novo.');
      const h = await pbkdf2(String(password || ''), u.salt, u.iterations);
      if (!sameHex(h, u.hash)) { guardFail(); throw new Error('Senha incorreta.'); }
      guardOk();
      s.locked = false; s.last = Date.now(); ss.set(KEYS.session, s);
      auditLog('auth.unlock', u.email, '');
      return publicUser(u);
    },
    users() { try { guard('read'); } catch (e) { return Promise.reject(e); } return ok(allUsers().map(publicUser)); },
    async addUser(u) {
      guard('users');
      const all = allUsers();
      if (all.some((x) => x.email === normEmail(u.email))) throw new Error('Já existe um usuário com esse e-mail.');
      const user = await makeUser(u);
      all.push(user); ls.set(KEYS.users, all);
      auditLog('user.create', user.email, ROLES[user.role]);
      changed('users');
      return publicUser(user);
    },
    updateUser(id, patch) {
      return mutate('users', 'users', () => {
        const all = allUsers(), u = all.find((x) => x.id === id);
        if (!u) throw new Error('Usuário não encontrado.');
        const me = actor();
        if ('role' in patch && ROLES[patch.role]) {
          if (u.role === 'owner' && patch.role !== 'owner' && all.filter((x) => x.role === 'owner' && x.active !== false).length < 2) throw new Error('O painel precisa de pelo menos um dono ativo.');
          u.role = patch.role;
        }
        if ('active' in patch) {
          if (id === me.id && !patch.active) throw new Error('Você não pode desativar a si mesmo.');
          if (u.role === 'owner' && !patch.active && all.filter((x) => x.role === 'owner' && x.active !== false).length < 2) throw new Error('O painel precisa de pelo menos um dono ativo.');
          u.active = !!patch.active;
        }
        if ('name' in patch && String(patch.name).trim()) u.name = String(patch.name).trim().slice(0, 80);
        ls.set(KEYS.users, all);
        auditLog('user.update', u.email, Object.keys(patch).map((k) => `${k}: ${patch[k]}`).join(', '));
        return publicUser(u);
      });
    },
    removeUser(id) {
      return mutate('users', 'users', () => {
        const all = allUsers(), u = all.find((x) => x.id === id);
        if (!u) throw new Error('Usuário não encontrado.');
        if (id === actor().id) throw new Error('Você não pode remover a si mesmo.');
        if (u.role === 'owner' && all.filter((x) => x.role === 'owner').length < 2) throw new Error('O painel precisa de pelo menos um dono.');
        ls.set(KEYS.users, all.filter((x) => x.id !== id));
        auditLog('user.delete', u.email, '');
        return true;
      });
    },
    async setPassword(id, password) {
      guard('users');
      checkPassword(password);
      const all = allUsers(), u = all.find((x) => x.id === id);
      if (!u) throw new Error('Usuário não encontrado.');
      u.salt = newSalt(); u.iterations = ITER; u.hash = await pbkdf2(password, u.salt, ITER);
      ls.set(KEYS.users, all);
      auditLog('user.password', u.email, 'senha redefinida');
      return true;
    },
    async changeOwnPassword(oldP, newP) {
      const me = actor(); if (!me) throw new Error('Entre no painel para continuar.');
      const all = allUsers(), u = all.find((x) => x.id === me.id);
      const h = await pbkdf2(String(oldP || ''), u.salt, u.iterations);
      if (!sameHex(h, u.hash)) throw new Error('A senha atual não confere.');
      checkPassword(newP);
      u.salt = newSalt(); u.iterations = ITER; u.hash = await pbkdf2(newP, u.salt, ITER);
      ls.set(KEYS.users, all);
      auditLog('auth.password', u.email, 'senha alterada');
      return true;
    },
    can,
  };

  /* ------------------------------------------------------------------ dados de demonstração */
  const demo = {
    seed(list, statsByDay, statsLoc) {
      return mutate('write', 'orders', () => {
        const all = allOrders().filter((o) => !o.demo);
        list.forEach((o) => all.push(normOrder(Object.assign({}, o, { demo: true, source: 'seed' }))));
        ls.set(KEYS.orders, all);
        const st = ls.get(KEYS.stats, { real: {}, demo: {} });
        st.demo = statsByDay || {}; st.locDemo = statsLoc || {};
        ls.set(KEYS.stats, st);
        // cupons usados pelos pedidos de demonstração (criados se não existirem)
        const cps = allCoupons();
        list.forEach((o) => {
          if (!o.coupon) return;
          let c = cps.find((x) => x.code === o.coupon.code);
          if (!c) { c = normCoupon({ code: o.coupon.code, type: o.coupon.type, value: o.coupon.value, demo: true, note: 'Criado pelos dados de demonstração' }); cps.push(c); }
          if (o.status === 'pago' || o.status === 'reembolsado') c.used += 1;
        });
        ls.set(KEYS.coupons, cps);
        auditLog('demo.seed', `${list.length} pedidos`, 'dados de demonstração gerados');
        changed('coupons'); changed('stats');
        return list.length;
      });
    },
    clear() {
      return mutate('write', 'orders', () => {
        const all = allOrders();
        const gone = all.filter((o) => o.demo);
        ls.set(KEYS.orders, all.filter((o) => !o.demo));
        const st = ls.get(KEYS.stats, { real: {}, demo: {} }); st.demo = {}; st.locDemo = {}; ls.set(KEYS.stats, st);
        const cps = allCoupons().filter((c) => !c.demo);
        gone.forEach((o) => { if (o.coupon && (o.status === 'pago' || o.status === 'reembolsado')) { const c = cps.find((x) => x.code === o.coupon.code); if (c) c.used = Math.max(0, c.used - 1); } });
        ls.set(KEYS.coupons, cps);
        auditLog('demo.clear', `${gone.length} pedidos`, 'dados de demonstração removidos');
        changed('coupons'); changed('stats');
        return gone.length;
      });
    },
    count() { return ok(allOrders().filter((o) => o.demo).length); },
  };

  /* ------------------------------------------------------------------ backup */
  const STORE_KEYS = ['orders', 'coupons', 'plans', 'settings', 'gifts', 'stats', 'audit'];
  const backup = {
    export(opts) {
      try { guard('backup'); } catch (e) { return Promise.reject(e); }
      const data = {};
      STORE_KEYS.concat(opts && opts.includeUsers ? ['users'] : []).forEach((k) => { const v = ls.get(KEYS[k]); if (v != null) data[k] = v; });
      auditLog('backup.export', opts && opts.includeUsers ? 'com usuários' : 'sem usuários', '');
      return ok({ kind: 'lovecupido-admin-backup', schema: SCHEMA, exportedAt: nowISO(), data });
    },
    import(obj) {
      return mutate('backup', 'all', () => {
        if (!obj || obj.kind !== 'lovecupido-admin-backup' || typeof obj.data !== 'object') throw new Error('Arquivo inválido: não é um backup do painel Love Cupido.');
        if (obj.schema > SCHEMA) throw new Error('Backup de uma versão mais nova do painel.');
        const d = obj.data;
        if (d.orders && !Array.isArray(d.orders)) throw new Error('Backup corrompido (pedidos).');
        if (d.coupons && !Array.isArray(d.coupons)) throw new Error('Backup corrompido (cupons).');
        STORE_KEYS.forEach((k) => { if (k in d) ls.set(KEYS[k], k === 'orders' ? d[k].map(normOrder) : k === 'coupons' ? d[k].map(normCoupon) : d[k]); });
        if (Array.isArray(d.users) && d.users.length && d.users.every((u) => u.salt && u.hash && u.email)) {
          const me = actor();
          const users = d.users.slice();
          // mantém quem está importando, para não se trancar fora do painel
          if (me && !users.some((u) => u.email === me.email)) users.push(allUsers().find((u) => u.id === me.id));
          ls.set(KEYS.users, users);
          if (me) { const nu = users.find((u) => u.email === me.email); const s = ss.get(KEYS.session); if (nu && s) { s.uid = nu.id; ss.set(KEYS.session, s); } }
        }
        auditLog('backup.import', `${(d.orders || []).length} pedidos`, `exportado em ${obj.exportedAt || '?'}`);
        return true;
      });
    },
    reset(scope) {
      return mutate('backup', 'all', () => {
        STORE_KEYS.forEach((k) => ls.del(KEYS[k]));
        ls.del(KEYS.meta);
        if (scope === 'all') { ls.del(KEYS.users); ls.del(KEYS.guard); ss.del(KEYS.session); }
        init();
        if (scope !== 'all') auditLog('backup.reset', 'loja', 'dados da loja apagados');
        return true;
      });
    },
  };

  /* ------------------------------------------------------------------ faixa de manutenção (páginas públicas) */
  const PT_MAINT = 'Estamos em manutenção programada. Alguns recursos podem ficar instáveis por alguns minutos.';
  /** texto da faixa no idioma da página: settings.i18n.<lang>.maintenanceText > (pt: texto do admin) > texto padrão traduzido */
  function maintText(s) {
    const L = pageLang(), i = (s.i18n || {})[L] || {};
    if (i.maintenanceText) return i.maintenanceText;
    if (L === 'pt') return s.maintenance.text;
    return !s.maintenance.text || s.maintenance.text === PT_MAINT ? DEFAULT_SETTINGS.maintenance.text : s.maintenance.text;
  }
  function notice() {
    const s = getSettings(), mt = maintText(s);
    if (!s.maintenance.on || !mt || document.getElementById('lc-notice')) return;
    const el = document.createElement('div');
    el.id = 'lc-notice'; el.setAttribute('role', 'status');
    el.style.cssText = 'position:relative;z-index:60;background:#2A0E18;color:#FFE4E8;font:600 14px/1.4 Figtree,system-ui,sans-serif;text-align:center;padding:10px 16px';
    el.textContent = mt;
    document.body.insertBefore(el, document.body.firstChild);
  }

  window.LCDB = {
    SCHEMA, KEYS, STATUSES, EVENTS, ROLES, dayKey,
    init, on, track, notice, orders, coupons, plans, settings, gifts, stats, audit, auth, demo, backup, payments, LOCALES, CURRENCIES, CUR_OF,
  };
  init();
})();
