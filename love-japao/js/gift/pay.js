/* Love Cupido · pagamento externo (Kiwify): redirecionamento por link, configurado no painel (Pagamentos / Kiwify). window.LCPay
   ===========================================================================================================
   PADRÃO = DEMONSTRAÇÃO (nenhum provedor). Só quando o dono do painel liga o modo "Kiwify" para um idioma E existe um link
   válido para o produto × plano daquele idioma, o botão de pagar do checkout cria o pedido como "pendente" e leva o cliente
   ao checkout hospedado da Kiwify. Este arquivo NÃO chama nenhuma API da Kiwify (nem qualquer rede): só monta um endereço e,
   no clique do cliente, navega até ele. O pedido NÃO vira "pago" sozinho: quem confirma é o painel (manual ou evento colado).
   NUNCA guarde tokens/segredos aqui nem no localStorage: webhook e API pertencem ao servidor (ver KIWIFY.md).
   Configuração lida (localStorage lc.db.v1.settings → payments): { mode:{pt,ko,ja,en}, links:{'produto|plano|idioma': url},
   allowHosts:[], params:{name,email,phone,ref,ref2}, prefill, utm }. Este arquivo é idêntico nos 4 idiomas e no painel. */
(function () {
  'use strict';
  const LOCS = ['pt', 'ko', 'ja', 'en'];
  const L = (() => { const l = String((document.documentElement && document.documentElement.lang) || 'pt').slice(0, 2).toLowerCase(); return LOCS.includes(l) ? l : 'pt'; })();
  const BASE_HOSTS = ['pay.kiwify.com.br', 'kiwify.app', 'kiwify.com.br'];
  const read = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const STR = {
    pt: { btn: (m) => `Ir para o pagamento seguro · ${m}`, busy: 'Redirecionando…', hint: 'Você será levado à página de pagamento da Kiwify.',
      note: 'O pagamento acontece na página segura da Kiwify. Quando ele for confirmado, o link e o QR Code do presente chegam ao seu e-mail.' },
    ko: { btn: (m) => `안전 결제로 이동 · ${m}`, busy: '이동 중…', hint: '결제를 위해 Kiwify 결제 페이지로 이동해요.',
      note: '결제는 Kiwify의 안전한 결제 페이지에서 진행돼요. 결제가 확인되면 선물 링크와 QR 코드를 이메일로 보내드려요.' },
    ja: { btn: (m) => `安全なお支払いへ · ${m}`, busy: '移動中…', hint: 'お支払いのため、Kiwifyの決済ページへ移動します。',
      note: 'お支払いはKiwifyの安全な決済ページで行います。支払いの確認後、ギフトのリンクとQRコードをメールでお送りします。' },
    en: { btn: (m) => `Continue to secure payment · ${m}`, busy: 'Redirecting…', hint: 'You will be taken to Kiwify’s payment page.',
      note: 'Payment takes place on Kiwify’s secure payment page. Once it is confirmed, the gift link and QR code are sent to your email.' },
  };

  /** valida um link de checkout: https + domínio da Kiwify (ou domínio próprio liberado no painel). → { ok, url } | { ok:false, error } */
  function validateUrl(u, extraHosts) {
    let x;
    try { x = new URL(String(u || '').trim()); } catch (e) { return { ok: false, error: 'URL inválida.' }; }
    if (x.protocol !== 'https:') return { ok: false, error: 'O link precisa começar com https://' };
    if (x.username || x.password) return { ok: false, error: 'O link não pode ter usuário ou senha.' };
    const h = x.hostname.toLowerCase();
    const okHost = BASE_HOSTS.some((b) => h === b || h.endsWith('.' + b)) || (extraHosts || []).some((e) => h === String(e).toLowerCase());
    if (!okHost) return { ok: false, error: `Domínio não permitido (${h}). Use pay.kiwify.com.br, kiwify.app ou kiwify.com.br, ou cadastre o seu domínio em "Domínios permitidos".` };
    return { ok: true, url: x.href };
  }
  const cfg = () => {
    const p = (read('lc.db.v1.settings') || {}).payments || {};
    return { mode: (p.mode || {})[L] === 'kiwify' ? 'kiwify' : 'demo', links: p.links || {}, allow: p.allowHosts || [], prefill: p.prefill !== false, utm: p.utm !== false,
      params: Object.assign({ name: 'name', email: 'email', phone: '', ref: 'src', ref2: 'sck' }, p.params || {}) };
  };
  const linkFor = (product, plan, c) => { c = c || cfg(); const r = validateUrl(c.links[`${product}|${plan}|${L}`], c.allow); return r.ok ? r.url : ''; };
  const diag = (product, plan) => {   // aviso discreto para o painel (Verificar integração); o cliente não vê nada
    try {
      const key = `lc.pay.diag.${L}.${product}.${plan}`;
      if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1');
      const all = read('lc.pay.diag') || [];
      all.push({ at: new Date().toISOString(), locale: L, product, plan, reason: 'modo Kiwify ligado, mas o link está vazio ou inválido: usando a demonstração' });
      localStorage.setItem('lc.pay.diag', JSON.stringify(all.slice(-30)));
    } catch (e) { /* ignore */ }
  };
  /** true = o pagamento deste produto × plano deve ir para a Kiwify (modo ligado + link válido). Sem link: demonstração + aviso no painel. */
  function active(product, plan) {
    const c = cfg();
    if (c.mode !== 'kiwify') return false;
    if (!linkFor(product, plan, c)) { diag(product, plan); return false; }
    return true;
  }
  /** monta o endereço final: pré-preenchimento (se ligado), id do nosso pedido em src/sck e UTMs da visita (se ligado) */
  function build(o) {
    const c = cfg(), link = linkFor(o.product, o.plan, c);
    if (!link) return '';
    const u = new URL(link), P = c.params;
    if (c.prefill) {
      if (P.name && o.name) u.searchParams.set(P.name, o.name);
      if (P.email && o.email) u.searchParams.set(P.email, o.email);
      if (P.phone && o.phone) u.searchParams.set(P.phone, o.phone);
    }
    if (c.utm) { const q = new URLSearchParams(location.search); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((k) => { if (q.get(k)) u.searchParams.set(k, q.get(k).slice(0, 100)); }); }
    if (P.ref && o.orderId) u.searchParams.set(P.ref, o.orderId);
    if (P.ref2) u.searchParams.set(P.ref2, `${L}-${o.product}-${o.plan}`);
    return u.href;
  }
  /** guarda "último pedido pendente" (para obrigado.html) e navega. Chamado só no clique do cliente. */
  function go(o) {
    const url = build(o);
    if (!url) return false;
    try { localStorage.setItem('lc.pay.last', JSON.stringify({ id: o.orderId, locale: L, product: o.product, plan: o.plan, draftId: o.draftId || '', email: o.email || '', at: new Date().toISOString(), provider: 'kiwify' })); } catch (e) { /* ignore */ }
    location.assign(url);
    return true;
  }
  window.LCPay = { locale: L, validateUrl, active, build, go, linkFor: (p, pl) => linkFor(p, pl), mode: () => cfg().mode, config: cfg, t: (k, a) => { const s = STR[L][k]; return typeof s === 'function' ? s(a) : s; }, BASE_HOSTS: BASE_HOSTS.slice() };
})();
