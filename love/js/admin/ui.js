/* Love Cupido · painel admin · utilidades de interface (sem dependências)
   window.LCAdmin.ui : esc, $, $$, money, fmt…, icon, toast, confirm, modal, drawer, csv, download, copy */
(function () {
  'use strict';
  const A = (window.LCAdmin = window.LCAdmin || { views: {} });

  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const nf = (n, d) => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const money = (v) => 'R$ ' + nf(Math.round((v || 0) * 100) / 100, 2);
  const moneyShort = (v) => v >= 1e6 ? 'R$ ' + nf(v / 1e6, 1) + ' mi' : v >= 1e4 ? 'R$ ' + nf(v / 1e3, 1) + ' mil' : money(v);
  const pct = (v, d) => (isFinite(v) ? nf(v * 100, d == null ? 1 : d) : '0') + '%';
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (iso) => { if (!iso) return '—'; const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const fmtDateTime = (iso) => { if (!iso) return '—'; const d = new Date(iso); return `${fmtDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const dayISO = (d) => { const x = d ? new Date(d) : new Date(); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return dayISO(d); };
  const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  function ago(iso) {
    if (!iso) return '—';
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 0) { const f = -s; return f < 3600 ? `em ${Math.ceil(f / 60)} min` : f < 86400 ? `em ${Math.round(f / 3600)} h` : `em ${Math.round(f / 86400)} dias`; }
    if (s < 60) return 'agora';
    if (s < 3600) return `há ${Math.floor(s / 60)} min`;
    if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
    const d = Math.floor(s / 86400); return d === 1 ? 'ontem' : `há ${d} dias`;
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* ---------------- ícones (traço próprio) */
  const P = (d) => `<path d="${d}"/>`;
  const ICONS = {
    dashboard: P('M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 7h6V4h-6z'),
    orders: P('M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3'),
    customers: P('M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19M10 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1.5a3.5 3.5 0 0 0-2.5-3.4M15.5 4.6a3 3 0 0 1 0 5.8'),
    gift: P('M4 9h16v3.5H4zM5.5 12.5V20h13v-7.5M12 9v11M12 9S10.5 4.5 8 5.5 9 9 12 9zm0 0s1.5-4.5 4-3.5S15 9 12 9z'),
    tag: P('M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9zM8 8h.01'),
    plans: P('M12 3 3 7.5l9 4.5 9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5'),
    content: P('M4 5h16M4 10h16M4 15h10M4 20h7'),
    users: P('M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6zM9 12l2 2 4-4'),
    audit: P('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'),
    backup: P('M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6'),
    search: P('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4'),
    sun: P('M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),
    moon: P('M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'),
    lock: P('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3'),
    logout: P('M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10'),
    menu: P('M4 7h16M4 12h16M4 17h16'),
    x: P('M6 6l12 12M18 6 6 18'),
    plus: P('M12 5v14M5 12h14'),
    edit: P('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4'),
    trash: P('M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5'),
    copy: P('M8 8h12v12H8zM16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8'),
    external: P('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'),
    qr: P('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM16 16h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z'),
    mail: P('M3 5h18v14H3zM4 7l8 6 8-6'),
    chat: P('M4 19.5 5.3 15A8 8 0 1 1 9 18.7zM9 10h.01M12 10h.01M15 10h.01'),
    download: P('M12 4v12M7 11l5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3'),
    upload: P('M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3'),
    check: P('m5 12.5 4.5 4.5L19 7.5'),
    alert: P('M12 3 2 20h20zM12 10v4M12 17h.01'),
    info: P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01'),
    up: P('m6 15 6-6 6 6'), down: P('m6 9 6 6 6-6'),
    chevr: P('m9 5 7 7-7 7'), chevl: P('m15 5-7 7 7 7'),
    eye: P('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
    keyboard: P('M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10'),
    sparkle: P('M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18'),
    calendar: P('M4 5.5h16V20H4zM4 10h16M8 3v4M16 3v4'),
    refresh: P('M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4'),
    filter: P('M4 5h16l-6 7.5V19l-4 1.5v-8z'),
    heart: '<path d="M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.8 12 21 12 21z" fill="currentColor" stroke="none"/>',
    note: P('M5 4h14v11l-5 5H5zM14 20v-5h5'),
    user: P('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0'),
    grip: P('M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01'),
  };
  const icon = (name, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

  /* ---------------- toasts */
  function toast(msg, type) {
    const box = $('#toasts');
    if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast toast--' + (type || 'ok');
    t.innerHTML = `${icon(type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check')}<span>${esc(msg)}</span><button type="button" class="toast__x" aria-label="Fechar aviso">${icon('x')}</button>`;
    box.appendChild(t);
    const kill = () => { t.classList.add('is-out'); setTimeout(() => t.remove(), 220); };
    t.querySelector('.toast__x').addEventListener('click', kill);
    setTimeout(kill, type === 'error' ? 6500 : 3800);
  }

  /* ---------------- dialogs (nativo <dialog>: foco preso e Esc já resolvidos pelo navegador) */
  function modal(opts) {
    const d = document.createElement('dialog');
    d.className = 'modal' + (opts.size ? ' modal--' + opts.size : '') + (opts.cls ? ' ' + opts.cls : '');
    d.setAttribute('aria-labelledby', 'm-title-' + (modal.n = (modal.n || 0) + 1));
    d.innerHTML = `<form method="dialog" class="modal__box" novalidate>
      <header class="modal__head"><h2 id="m-title-${modal.n}">${esc(opts.title)}</h2><button type="button" class="iconbtn" data-close aria-label="Fechar">${icon('x')}</button></header>
      <div class="modal__body">${opts.body || ''}</div>
      ${opts.actions === false ? '' : `<footer class="modal__foot">${opts.actions || '<button type="button" class="btn btn--ghost" data-close>Fechar</button>'}</footer>`}
    </form>`;
    document.body.appendChild(d);
    let result;
    const done = new Promise((resolve) => {
      d.addEventListener('close', () => { resolve(result); d.remove(); if (opts.onClose) opts.onClose(result); });
    });
    const close = (v) => { result = v; if (d.open) d.close(); };
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) { e.preventDefault(); close(undefined); }
      if (e.target === d) close(undefined);   // clique no fundo
    });
    d.showModal();
    if (opts.onOpen) opts.onOpen(d, close);
    const first = d.querySelector('[autofocus]') || d.querySelector('.modal__body input, .modal__body select, .modal__body textarea, .modal__body button');
    if (first) first.focus();
    return { el: d, close, done };
  }
  /** confirmação; danger = botão vermelho; requireText = digitar a palavra para liberar */
  function confirm(o) {
    return new Promise((resolve) => {
      const m = modal({
        title: o.title || 'Confirmar', size: 'sm',
        body: `<p class="modal__msg">${o.html || esc(o.message || '')}</p>${o.requireText ? `<label class="field"><span class="field__label">Digite <b>${esc(o.requireText)}</b> para confirmar</span><input class="input" data-req autocomplete="off" spellcheck="false"></label>` : ''}`,
        actions: `<button type="button" class="btn btn--ghost" data-close>${esc(o.cancelText || 'Cancelar')}</button><button type="submit" class="btn ${o.danger ? 'btn--danger' : 'btn--primary'}" data-ok${o.requireText ? ' disabled' : ''}>${esc(o.confirmText || 'Confirmar')}</button>`,
        onClose: (v) => resolve(v === true),
        onOpen: (d, close) => {
          const okB = d.querySelector('[data-ok]'), req = d.querySelector('[data-req]');
          if (req) req.addEventListener('input', () => { okB.disabled = req.value.trim() !== o.requireText; });
          d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (!okB.disabled) close(true); });
          if (!req) okB.focus();
        },
      });
      return m;
    });
  }
  /** painel lateral (detalhe) */
  function drawer(opts) {
    const d = document.createElement('dialog');
    d.className = 'drawer';
    d.setAttribute('aria-labelledby', 'dr-title');
    d.innerHTML = `<div class="drawer__box"><header class="drawer__head"><div><p class="drawer__kicker">${esc(opts.kicker || '')}</p><h2 id="dr-title">${esc(opts.title)}</h2></div><button type="button" class="iconbtn" data-close aria-label="Fechar painel">${icon('x')}</button></header><div class="drawer__body"></div></div>`;
    document.body.appendChild(d);
    const body = d.querySelector('.drawer__body');
    body.innerHTML = opts.html || '';
    const close = () => { if (!d.open) return; d.classList.add('is-out'); setTimeout(() => d.close(), 160); };
    d.addEventListener('close', () => { d.remove(); if (opts.onClose) opts.onClose(); });
    d.addEventListener('click', (e) => { if (e.target.closest('[data-close]') && e.target.closest('.drawer__head')) close(); if (e.target === d) close(); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    d.showModal();
    d.querySelector('[data-close]').focus();
    return { el: d, body, close, setTitle: (t) => { d.querySelector('#dr-title').textContent = t; } };
  }

  /* ---------------- arquivos */
  function download(name, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  /** CSV com BOM (Excel pt-BR abre com acentos) e ; como separador */
  function csv(rows, cols) {
    const cell = (v) => { const s = v == null ? '' : String(v); return /[;"\n\r]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
    const head = cols.map((c) => cell(c.label)).join(';');
    const body = rows.map((r) => cols.map((c) => cell(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(';')).join('\r\n');
    return '﻿' + head + '\r\n' + body;
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let r = false; try { r = document.execCommand('copy'); } catch (er) { r = false; } ta.remove(); return r;
    }
  }
  function readFile(accept) {
    return new Promise((resolve) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept || '';
      inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return resolve(null); const r = new FileReader(); r.onload = () => resolve({ name: f.name, text: r.result }); r.onerror = () => resolve(null); r.readAsText(f); });
      inp.click();
    });
  }

  /* ---------------- pedaços de interface */
  const STATUS = { pendente: ['Pendente', 'warn'], pago: ['Pago', 'ok'], cancelado: ['Cancelado', 'muted'], reembolsado: ['Reembolsado', 'info'] };
  const statusBadge = (s) => { const x = STATUS[s] || [s, 'muted']; return `<span class="badge badge--${x[1]}"><i aria-hidden="true"></i>${esc(x[0])}</span>`; };
  const GIFT_ST = { active: ['Ativo', 'ok'], disabled: ['Desativado', 'muted'], expired: ['Expirado', 'warn'], draft: ['Rascunho', 'info'] };
  const giftBadge = (s) => { const x = GIFT_ST[s] || [s, 'muted']; return `<span class="badge badge--${x[1]}"><i aria-hidden="true"></i>${esc(x[0])}</span>`; };
  const demoBadge = () => '<span class="badge badge--demo" title="Dado de demonstração gerado pelo painel">DEMO</span>';
  const PRODUCT = { retro: 'Retrospectiva', livro: 'Livro', both: 'Retro + Livro' };
  const empty = (title, text, action) => `<div class="empty">${icon('sparkle')}<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${action || ''}</div>`;
  /** paginação: devolve html + fatia */
  function paginate(list, page, per) {
    const pages = Math.max(1, Math.ceil(list.length / per)), p = Math.min(Math.max(1, page), pages);
    const slice = list.slice((p - 1) * per, p * per);
    const from = list.length ? (p - 1) * per + 1 : 0, to = Math.min(list.length, p * per);
    const html = `<nav class="pager" aria-label="Paginação"><span class="pager__info">${from}–${to} de ${nf(list.length)}</span>
      <button type="button" class="iconbtn" data-page="${p - 1}" ${p <= 1 ? 'disabled' : ''} aria-label="Página anterior">${icon('chevl')}</button>
      <span class="pager__num" aria-current="page">${p} / ${pages}</span>
      <button type="button" class="iconbtn" data-page="${p + 1}" ${p >= pages ? 'disabled' : ''} aria-label="Próxima página">${icon('chevr')}</button></nav>`;
    return { html, slice, page: p, pages };
  }
  /** cabeçalho de coluna ordenável */
  const sortTh = (key, label, sort, cls) => `<th scope="col" class="${cls || ''}" aria-sort="${sort.key === key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="th-sort" data-sort="${key}">${esc(label)}${sort.key === key ? icon(sort.dir > 0 ? 'up' : 'down') : ''}</button></th>`;
  const formData = (form) => { const o = {}; new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; };
  function err(e) { toast(e && e.message ? e.message : String(e), 'error'); }

  A.ui = {
    esc, $, $$, nf, money, moneyShort, pct, fmtDate, fmtDateTime, dayISO, addDays, daysBetween, ago, debounce, fold, icon,
    toast, modal, confirm, drawer, download, csv, copy, readFile, statusBadge, giftBadge, demoBadge, STATUS, PRODUCT, empty, paginate, sortTh, formData, err,
  };
})();
