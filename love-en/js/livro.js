/* Love Cupido · Nosso livro (Bia & Léo) · motor do livro
   - abertura (cena, livro em pé, entrega para o leitor) e leitor (cabeçalho, rodapé, sumário, som)
   - livro 3D em CSS: capa dura com espessura, dupla real no desktop E no celular (no celular a câmera
     passeia pela dupla e a folha vira quando sai da página da direita), folha que entorta em tiras,
     sombras, arraste com velocidade, toque, setas, saltos com folheada
   - páginas em módulos preguiçosos: LCBook.define('pNN', {...}) em js/book/pNN.js + css/book/pNN.css
   Contrato completo: scratchpad/book/contract.md. Ordem e títulos: js/book/manifest.js.
   Estado: i = página (0 capa · 1..44 · 45 contracapa); s = dupla (0 fechado na capa · 1..22 · 23 fechado
   na contracapa); folha k (0..22) tem frente 2k e verso 2k+1. */
(function () {
  'use strict';
  var DOC = document, W = window, HTML = DOC.documentElement;
  var SRC = (DOC.currentScript && DOC.currentScript.src) || location.href;
  var ROOT = new URL('../', SRC).href;
  var MAN = W.LCBookManifest, N = MAN.length, LAST = N - 1, NLEAF = N / 2, SMAX = NLEAF;   // 46 páginas, 23 folhas, s 0..23
  var D = W.LCBookData || W.LCStoriesData || {};
  var LAB = W.LCBOOK_LAB || null;
  var VQ = LAB ? '?v=' + Date.now() : '';
  var RMQ = W.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduced = RMQ.matches || /[?&]reduced=1/.test(location.search);
  // classe no <html>: o kit e as páginas honram o movimento reduzido também no lab (&reduced=1), não só pela mídia
  if (reduced) HTML.classList.add('lc-reduced');
  var BK = D.book || {};
  var STORE_KEY = BK.storeKey || 'lc-livro-bia-leo:pagina';
  var $ = function (s, r) { return (r || DOC).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || DOC).querySelectorAll(s)); };
  var el = function (tag, cls, html) { var e = DOC.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var now = function () { return performance.now(); };
  // relógio das viradas (?slow=5 deixa tudo 5× mais lento para inspecionar quadro a quadro)
  var SLOW = +((/[?&]slow=([\d.]+)/.exec(location.search) || [])[1]) || 1, VT = 0;
  var vnow = function () { return VT; };
  var warn = function () { try { console.warn.apply(console, ['[livro]'].concat([].slice.call(arguments))); } catch (e) { /* nada */ } };
  var easeOut3 = function (t) { return 1 - Math.pow(1 - t, 3); };
  var INTERACTIVE = 'a,button,input,select,textarea,label,summary,[contenteditable],[data-tap],[role=button],[role=slider]';
  var NODRAG = '[data-nodrag]';

  /* ------------------------------------------------------------------ interpolação monotônica (Fritsch–Carlson) */
  function mono(keys) {          // keys: [[x,y],...] -> f(x)
    var n = keys.length, xs = keys.map(function (k) { return k[0]; }), ys = keys.map(function (k) { return k[1]; });
    var dx = [], m = [], c = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = xs[i + 1] - xs[i]; m[i] = (ys[i + 1] - ys[i]) / dx[i]; }
    c[0] = 0; c[n - 1] = 0;
    for (i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) c[i] = 0;
      else { var w1 = 2 * dx[i] + dx[i - 1], w2 = dx[i] + 2 * dx[i - 1]; c[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]); }
    }
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var j = 0; while (x > xs[j + 1]) j++;
      var h = dx[j], t = (x - xs[j]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[j] + (t3 - 2 * t2 + t) * h * c[j] + (-2 * t3 + 3 * t2) * ys[j + 1] + (t3 - t2) * h * c[j + 1];
    };
  }
  /* horários medidos na referência (spec 5.4), em ms; bend = graus somados na borda livre (+ = borda na frente) */
  var SCHED = {
    desk: { dur: 620, th: mono([[0, 0], [150, 22], [450, 165], [560, 182], [620, 180]]), be: mono([[0, 0], [150, 30], [300, 0], [450, -22], [620, 0]]), sfx: 150 },
    phone: { dur: 850, th: mono([[0, 0], [350, 25], [600, 160], [780, 181.5], [850, 180]]), be: mono([[0, 0], [350, 30], [470, 0], [600, -22], [850, 0]]), sfx: 330 },
    riffle: { dur: 480, th: mono([[0, 0], [110, 20], [360, 168], [480, 180]]), be: mono([[0, 0], [110, 24], [240, 0], [360, -16], [480, 0]]), sfx: -1 },
    hard: { dur: 600, th: mono([[0, 0], [120, 10], [480, 172], [560, 181], [600, 180]]), be: function () { return 0; }, sfx: 60 }
  };

  /* ------------------------------------------------------------------ registro + carregador de páginas */
  var DEFS = {}, LOADS = {};
  function define(id, def) {
    if (!MAN.some(function (m) { return m.id === id; })) { warn('id desconhecido', id); return; }
    DEFS[id] = def || {};
    var p = byId(id); if (p && p.mounted) { remount(p); }
  }
  // páginas de respiro (pf1, pf2…: entram quando um capítulo desligado deixaria uma dupla torta) usam um módulo só
  function fileOf(id) { return /^pf\d+$/.test(id) ? 'pf' : id; }
  function load(id) {
    var f = fileOf(id);
    if (LOADS[f]) return LOADS[f];
    LOADS[f] = new Promise(function (res) {
      var left = 2, done = function () { if (--left === 0) res(); };
      var l = el('link'); l.rel = 'stylesheet'; l.href = ROOT + 'css/book/' + f + '.css' + VQ; l.onload = done; l.onerror = function () { l.remove(); done(); };
      DOC.head.appendChild(l);
      var s = el('script'); s.src = ROOT + 'js/book/' + f + '.js' + VQ; s.async = false; s.onload = done; s.onerror = function () { s.remove(); done(); };
      DOC.head.appendChild(s);
    });
    return LOADS[f];
  }
  function placeholder(id) {
    var m = byId(id).m;
    return {
      title: m.title, placeholder: true,
      html: function () {
        return '<div class="k-ph">' + (m.roman ? '<p class="k-eyebrow k-in">Capítulo ' + m.roman + '</p>' : '') +
          '<h2 class="k-title k-in" style="--d:80ms">' + m.title + '</h2>' +
          '<p class="k-ph__type k-in" style="--d:200ms">' + m.type + '</p>' +
          '<svg class="k-ph__orn k-in" style="--d:260ms" viewBox="0 0 120 12" aria-hidden="true"><use href="#k-orn"/></svg>' +
          '<p class="k-ph__note k-in" style="--d:320ms">página em construção · ' + m.group + '</p></div>';
      }
    };
  }

  /* ------------------------------------------------------------------ páginas */
  var P = MAN.map(function (m) {
    return { m: m, i: m.i, id: m.id, host: null, el: null, mounted: false, live: false, store: {}, visits: 0, t: 0,
      timers: [], frames: [], offs: [], tid: 0, ctx: null, def: null };
  });
  function byId(id) { for (var i = 0; i < N; i++) if (P[i].id === id) return P[i]; return null; }
  var ST = {
    s: 0, i: 0, single: true, pw: 360, ph: 509, ov: 10, bt: 4, sl: 12,
    cam: { x: 0, tx: 0, tau: 160, track: null }, camY: 0,
    flights: [], queue: null, drag: null, peek: null, pending: null, liveList: [], locks: {},
    sound: true, open: false, zoom: { z: 1, x: 0, y: 0 }, tilt: { x: 0, y: 0, tx: 0, ty: 0 }, rock: null, sLeft: 0, sRight: 0,
    stamp: 0, interacted: false
  };

  function mount(p) {
    if (p.mounted) return;
    p.mounted = true;
    var def = DEFS[p.id];
    if (!def) { load(p.id).then(function () { if (!DEFS[p.id]) DEFS[p.id] = placeholder(p.id); if (p.mounted) remount(p); }); }
    render(p);
  }
  function render(p) {
    var def = DEFS[p.id] || null, m = p.m;
    p.def = def;
    if (!p.ctx) p.ctx = makeCtx(p);
    var cls = 'pg pg-' + p.id + ' pg--' + m.side + (def && def.paper ? ' pg--' + def.paper : '') + (def ? '' : ' pg--wait');
    var inner = '';
    if (def && typeof def.html === 'function') {
      try { inner = def.html(D, p.ctx) || ''; } catch (e) { warn('html() falhou em', p.id, e); inner = ''; }
    }
    var folio = def && m.folio && def.folio !== false ? '<span class="k-folio" aria-hidden="true">' + m.folio + '</span>' : '';
    p.host.innerHTML = '<section class="' + cls + '" data-page="' + p.id + '" aria-label="' + esc((BK.custom && m.title) || (def && def.title) || m.title) + '">' + inner + folio + '</section>';
    p.el = p.host.firstChild;
    if (def && typeof def.init === 'function') { try { def.init(p.el, p.ctx); } catch (e) { warn('init() falhou em', p.id, e); } }
    predecode(p.el);
  }
  // decodifica as cenas pintadas (fundo CSS de .k-art) antes de a página aparecer: a primeira virada não engasga no decode
  var DECODED = {};
  function predecode(sec) {
    if (!sec) return;
    var arts = sec.querySelectorAll('.k-art');
    for (var j = 0; j < arts.length; j++) {
      var m = /url\(['"]?([^'")]+)['"]?\)/.exec(arts[j].getAttribute('style') || '');
      if (!m || DECODED[m[1]]) continue;
      var im = new Image(); im.decoding = 'async'; im.src = m[1]; DECODED[m[1]] = 1;
      if (im.decode) im.decode().catch(function () { /* nada */ });
    }
  }
  function remount(p) {
    var wasLive = p.live;
    if (wasLive) leavePage(p);
    render(p);
    if (wasLive) enterPage(p);
  }
  function unmount(p) {
    if (!p.mounted || p.live) return;
    if (p.def && typeof p.def.destroy === 'function') { try { p.def.destroy(p.el, p.ctx); } catch (e) { warn('destroy() falhou em', p.id, e); } }
    p.host.innerHTML = ''; p.el = null; p.mounted = false;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var SHARED = {};   // estado compartilhado entre páginas (ex.: tíquetes do parquinho p31 → p32), dura a sessão
  function makeCtx(p) {
    var ctx = {
      id: p.id, index: p.i, side: p.m.side, d: D, host: p.host, store: p.store, manifest: p.m,
      shared: SHARED,
      get el() { return p.el; }, get t() { return p.t; }, get visits() { return p.visits; },
      get live() { return p.live; }, get reduced() { return reduced; }, get phone() { return ST.single; },
      get pw() { return ST.pw; }, get sound() { return ST.sound; },
      later: function (fn, ms) { var id = ++p.tid; p.timers.push({ id: id, at: p.t + (ms || 0), fn: fn }); return id; },
      every: function (fn, ms) { var id = ++p.tid; ms = Math.max(16, ms || 16); p.timers.push({ id: id, at: p.t + ms, every: ms, fn: fn }); return id; },
      frame: function (fn) { var id = ++p.tid; p.frames.push({ id: id, fn: fn }); return id; },
      clear: function (id) { p.timers = p.timers.filter(function (x) { return x.id !== id; }); p.frames = p.frames.filter(function (x) { return x.id !== id; }); },
      on: function (target, type, fn, opt) {
        if (typeof target === 'string') target = p.el && p.el.querySelector(target);
        if (!target) return;
        target.addEventListener(type, fn, opt); p.offs.push(function () { target.removeEventListener(type, fn, opt); });
      },
      sfx: function (name, o) { if (p.live) sfx(name, o); },
      next: function () { next(); }, prev: function () { prev(); },
      go: function (to) { go(typeof to === 'string' ? (byId(to) || {}).i : to); },
      lock: function (on) { if (on) ST.locks[p.i] = 1; else delete ST.locks[p.i]; },
      hint: function (txt, ms) { showHint(txt, ms || 3200); },
      kit: W.LCBookKit || null
    };
    return ctx;
  }
  function enterPage(p) {
    if (p.live) return;
    if (!p.mounted) mount(p);
    if (!p.el) return;
    p.live = true; p.visits++; p.t = 0; p.timers = []; p.frames = [];
    ST.liveList = P.filter(function (x) { return x.live; });
    p.el.classList.remove('is-shown'); void p.el.offsetWidth; p.el.classList.add('is-rest');
    p.host.removeAttribute('inert');
    var def = p.def;
    if (def && typeof def.enter === 'function') { try { def.enter(p.el, p.ctx); } catch (e) { warn('enter() falhou em', p.id, e); } }
  }
  function leavePage(p) {
    if (!p.live) return;
    p.live = false;
    ST.liveList = P.filter(function (x) { return x.live; });
    delete ST.locks[p.i];
    var def = p.def;
    if (def && typeof def.leave === 'function') { try { def.leave(p.el, p.ctx); } catch (e) { warn('leave() falhou em', p.id, e); } }
    p.offs.forEach(function (f) { try { f(); } catch (e) { /* nada */ } }); p.offs = [];
    p.timers = []; p.frames = [];
    if (p.el) { p.el.classList.remove('is-rest'); p.el.classList.add('is-shown'); }
  }
  function setLive(list) {
    P.forEach(function (p) { if (p.live && list.indexOf(p.i) < 0) leavePage(p); });
    list.forEach(function (i) { enterPage(P[i]); });
    // páginas visíveis que não estão vivas não recebem foco/toque próprio
    P.forEach(function (p) { if (p.host && !p.live) p.host.setAttribute('inert', ''); });
  }
  function tickPage(p, dt) {
    p.t += dt;
    if (p.timers.length) {
      var due = p.timers.filter(function (x) { return x.at <= p.t; });
      for (var k = 0; k < due.length; k++) {
        var x = due[k];
        if (x.every) x.at += x.every; else p.timers = p.timers.filter(function (y) { return y !== x; });
        try { x.fn(p.t); } catch (e) { warn('timer falhou em', p.id, e); }
        if (!p.live) return;
      }
    }
    for (var j = 0; j < p.frames.length; j++) { try { p.frames[j].fn(dt, p.t); } catch (e) { warn('frame falhou em', p.id, e); p.frames.splice(j--, 1); } if (!p.live) return; }
  }

  /* ------------------------------------------------------------------ mapeamento i <-> s */
  function sOf(i) { return i <= 0 ? 0 : i >= LAST ? SMAX : Math.ceil(i / 2); }
  function leftOf(s) { return s <= 0 ? -1 : s >= SMAX ? LAST : 2 * s - 1; }
  function rightOf(s) { return s >= SMAX ? -1 : s <= 0 ? 0 : 2 * s; }
  function liveFor() {
    if (ST.single) return [ST.i];
    var a = []; var l = leftOf(ST.s), r = rightOf(ST.s); if (l >= 0) a.push(l); if (r >= 0) a.push(r); return a;
  }
  function camFor(i) {
    var pw = ST.pw, ov = ST.ov;
    var s = sOf(i);
    if (s === 0) return -(pw + ov) / 2;
    if (s === SMAX) return (pw + ov) / 2;
    if (!ST.single) return 0;
    return i % 2 ? pw / 2 - ST.sl : -pw / 2 + ST.sl;
  }

  /* ------------------------------------------------------------------ DOM do leitor */
  var R = {};
  var ICONS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<symbol id="b-l" viewBox="0 0 24 24"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="b-r" viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="b-toc" viewBox="0 0 24 24"><path d="M6 4h11a1 1 0 011 1v15l-6.5-4L5 20V5a1 1 0 011-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>' +
    '<symbol id="b-son" viewBox="0 0 24 24"><path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 9a4 4 0 010 6M17.5 6.5a8 8 0 010 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>' +
    '<symbol id="b-soff" viewBox="0 0 24 24"><path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>' +
    '<symbol id="b-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>' +
    '<symbol id="b-book" viewBox="0 0 24 24"><path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>' +
    '<symbol id="b-redo" viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '</defs></svg>';
  // poeira dourada que sobe em volta do livro fechado no fim (posições fixas)
  function finale() {
    var r = seeded(2303), h = '<div class="rd__fin" aria-hidden="true"><b></b>';
    for (var j = 0; j < 18; j++) {
      h += '<i style="--x:' + (8 + r() * 84).toFixed(1) + '%;--y:' + (55 + r() * 40).toFixed(1) + '%;--s:' + (2 + r() * 3.5).toFixed(1) + 'px;--t:' + (6 + r() * 6).toFixed(1) + 's;--dl:' + (-r() * 10).toFixed(1) +
        's;--dx:' + (r() * 60 - 30).toFixed(0) + 'px;--dy:' + (-120 - r() * 160).toFixed(0) + 'px;--a:' + (.5 + r() * .5).toFixed(2) + '"></i>';
    }
    return h + '</div>';
  }
  function buildReader() {
    var host = $('#reader');
    if (!host) { host = el('div', 'reader'); host.id = 'reader'; host.hidden = true; DOC.body.appendChild(host); }
    // fechar volta à retrospectiva do mesmo presente; presente só de livro: volta para a abertura do livro
    var back = LAB ? '#' : BK.back === undefined ? 'bia-e-leo.html' : BK.back || (location.pathname.replace(/^.*\//, '') + location.search);
    host.innerHTML = ICONS +
      '<div class="rd__bg" aria-hidden="true"></div>' +
      '<header class="rd__top"><a href="' + esc(back) + '" class="rd__ib" data-close aria-label="Fechar o livro"><svg><use href="#b-x"/></svg></a>' +
      '<p><b>' + esc((D.couple && D.couple.names) || 'Bia & Léo') + '</b><i></i><span class="rd__chap" aria-live="polite">Capa</span></p><span></span></header>' +
      '<div class="stage" role="region" aria-roledescription="livro" aria-label="Nosso livro">' + finale() +
      '<div class="bk-zoom"><div class="bk-cam"><div class="bk-book">' +
      '<div class="bk-board bk-board--L"><span class="bk-side bk-side--L"></span></div><div class="bk-board bk-board--R"><span class="bk-side bk-side--R"></span></div>' +
      '<span class="bk-edge bk-edge--L"></span><span class="bk-edge bk-edge--R"></span>' +
      '<span class="bk-ribbon" aria-hidden="true"></span>' +
      '<div class="bk-pages"></div><div class="bk-gloss" aria-hidden="true"><i></i></div><div class="bk-gutter"></div><div class="bk-cast bk-cast--L"></div><div class="bk-cast bk-cast--R"></div><div class="bk-fly"></div>' +
      '</div></div></div><p class="stage__hint" aria-hidden="true"></p></div>' +
      '<div class="rd__end" aria-hidden="true"><button class="glass" data-again><svg><use href="#b-redo"/></svg>Ler de novo</button>' +
      '<a href="../index.html#planos">Criar um livro para alguém especial</a><small>Love Cupido</small></div>' +
      '<button class="zoom-pill" data-unzoom>Ver a página inteira</button>' +
      '<footer class="rd__bar">' +
      '<button class="rd__txt" data-toc aria-haspopup="dialog" aria-expanded="false"><svg><use href="#b-toc"/></svg><span>Sumário</span></button>' +
      '<div class="rd__nav"><button data-prev aria-label="Página anterior"><svg><use href="#b-l"/></svg></button>' +
      '<div class="rd__mid"><p class="rd__lbl" aria-live="polite">Capa</p><div class="ticks" role="slider" aria-label="Ir para a página" tabindex="0"><span class="ticks__bub"></span></div></div>' +
      '<button data-next aria-label="Próxima página"><svg><use href="#b-r"/></svg></button></div>' +
      '<button class="rd__txt rd__snd" data-snd aria-pressed="true" aria-label="Som ligado"><span>Som</span><svg class="on"><use href="#b-son"/></svg><svg class="off"><use href="#b-soff"/></svg></button>' +
      '</footer>' +
      '<aside class="toc" hidden role="dialog" aria-modal="true" aria-label="Sumário"><div class="toc__scrim" data-tocx></div><div class="toc__panel">' +
      '<header><div><b>Nossos capítulos</b><small>' + esc((D.couple && D.couple.names) || '') + '</small></div><button class="rd__ib" data-tocx aria-label="Fechar o sumário"><svg><use href="#b-x"/></svg></button></header>' +
      '<ol></ol><a class="toc__cta" href="../index.html#planos">Criar um livro assim <svg><use href="#b-r"/></svg></a></div></aside>';
    R.root = host; R.stage = $('.stage', host); R.zoom = $('.bk-zoom', host); R.cam = $('.bk-cam', host); R.book = $('.bk-book', host);
    R.pages = $('.bk-pages', host); R.fly = $('.bk-fly', host); R.gutter = $('.bk-gutter', host); R.gloss = $('.bk-gloss i', host);
    R.castL = $('.bk-cast--L', host); R.castR = $('.bk-cast--R', host); R.boardL = $('.bk-board--L', host); R.boardR = $('.bk-board--R', host);
    R.edgeL = $('.bk-edge--L', host); R.edgeR = $('.bk-edge--R', host); R.sideL = $('.bk-side--L', host); R.sideR = $('.bk-side--R', host);
    R.chap = $('.rd__chap', host); R.lbl = $('.rd__lbl', host); R.ticks = $('.ticks', host); R.bub = $('.ticks__bub', host);
    R.prev = $('[data-prev]', host); R.next = $('[data-next]', host); R.snd = $('[data-snd]', host); R.hint = $('.stage__hint', host);
    R.end = $('.rd__end', host); R.toc = $('.toc', host); R.tocList = $('.toc ol', host); R.tocBtn = $('[data-toc]', host); R.pill = $('[data-unzoom]', host);
    // hosts das páginas (lado fixo pela paridade: nunca trocam de pai)
    P.forEach(function (p) {
      var h = el('div', 'bk-page bk-page--' + p.m.side + (p.i === 0 ? ' bk-page--cover' : p.i === LAST ? ' bk-page--back' : ''));
      h.dataset.i = p.i; h.setAttribute('inert', ''); p.host = h; R.pages.appendChild(h);
    });
    // sumário
    var rows = '';
    MAN.forEach(function (m) {
      if (m.i === 0 || m.i === LAST || !m.chStart) return;
      rows += '<li><button data-go="' + m.i + '"><em>' + (m.roman || '·') + '</em><span>' + esc(m.title) + '</span><small>' + m.i + '</small></button></li>';
    });
    R.tocList.innerHTML = rows;
    bindChrome();
    bindStage();
  }

  /* ------------------------------------------------------------------ medidas */
  function layout() {
    var sw = R.stage.clientWidth, sh = R.stage.clientHeight;
    if (!sw || !sh) return;
    var marg = sh < 420 ? 16 : Math.max(22, sh * .13);
    var pwH = (sh - marg) / 1.4142;
    var spread = sw - 48 >= pwH * 2 * .92 && sw >= 560;
    var pw;
    if (spread) pw = Math.min(pwH * .96, (sw - 64) / 2, 520);
    else pw = Math.min(sw * .88, (sh - Math.max(22, sh * .1)) / 1.4142 * .95, 560);
    pw = Math.floor(pw);
    var single = !spread;
    var changed = single !== ST.single || Math.abs(pw - ST.pw) > .5;
    ST.single = single; ST.pw = pw; ST.ph = Math.round(pw * 1.4142); ST.ov = Math.round(pw * .028); ST.bt = Math.max(3, Math.round(pw * .014));
    ST.sl = Math.round(pw * .034);
    var rs = R.root.style;
    rs.setProperty('--pw', pw + 'px'); rs.setProperty('--ph', ST.ph + 'px'); rs.setProperty('--ov', ST.ov + 'px'); rs.setProperty('--bt', ST.bt + 'px');
    rs.setProperty('--persp', Math.round(pw * (single ? 3.4 : 3.1)) + 'px');
    R.root.classList.toggle('is-single', single); R.root.classList.toggle('is-spread', !single);
    ST.tiltBase = single ? 12 : 13;
    ST.camY = single ? -sh * .01 : -sh * .005;
    if (changed) {
      ST.cam.x = ST.cam.tx = camFor(ST.i); ST.cam.track = null;
      if (!ST.flights.length && !ST.drag) { setStatic(ST.s, ST.s); if (ST.open) setLive(liveFor()); }
      buildTicks();
      updateChrome(true);
    }
    if (R.end.classList.contains('is-on')) finFit(true);
  }

  /* ------------------------------------------------------------------ pilhas estáticas (o que está deitado em cada lado) */
  function setStatic(sL, sR) {
    ST.sLeft = sL; ST.sRight = sR;
    var l = leftOf(sL), r = rightOf(sR);
    P.forEach(function (p) {
      var vis = p.i === l || p.i === r;
      if (vis && !p.mounted) mount(p);
      p.host.classList.toggle('is-vis', vis);
    });
    R.boardL.style.display = sL >= 1 && sL < SMAX ? '' : 'none';
    R.boardR.style.display = sR <= SMAX - 1 && sR > 0 ? '' : 'none';
    var tl = Math.max(0, (sL - 1) / (SMAX - 1)), tr = Math.max(0, (SMAX - 1 - sR) / (SMAX - 1));
    var k = ST.pw / 480;
    setThick(R.edgeL, R.sideL, sL >= 1 && sL < SMAX ? (1.5 + 7 * tl) * k : 0);
    setThick(R.edgeR, R.sideR, sR > 0 && sR <= SMAX - 1 ? (1.5 + 7 * tr) * k : (sR === 0 ? 8.5 * k : 0));
    R.root.classList.toggle('is-closed', sL === 0 || sR === SMAX);
    R.book.classList.toggle('is-closed', sL === 0 || sR === SMAX);
    R.gutter.style.opacity = sL === 0 || sR === SMAX ? '0' : '';
    // espessura quando fechado: a pilha fica do lado que tem as folhas
    if (sL === SMAX) setThick(R.edgeL, R.sideL, 8.5 * k);
  }
  function setThick(edge, side, t) {
    edge.style.display = t > .2 ? '' : 'none'; side.style.display = t > .2 ? '' : 'none';
    edge.style.setProperty('--t', t.toFixed(2) + 'px'); side.style.setProperty('--t', t.toFixed(2) + 'px');
  }
  var mountQ = [], loadQ = [];
  function ensureNear(s, soft) {
    // monta as páginas das duplas vizinhas aos poucos (uma por quadro, fora das viradas) e carrega módulos mais longe
    mountQ = [];
    [1, -1, 2, -2, 3].forEach(function (d) {
      var ss = s + d; if (ss < 0 || ss > SMAX) return;
      var a = leftOf(ss), b = rightOf(ss);
      if (a >= 0 && !P[a].mounted) mountQ.push(a); if (b >= 0 && !P[b].mounted) mountQ.push(b);
    });
    // módulos: os vizinhos imediatos já; os de longe ficam numa fila que só anda com o livro parado e as entradas
    // terminadas (cada <link> novo recalcula o estilo do documento inteiro — no meio de uma entrada vira tranco)
    var ss, a, b, d, need = function (i, now_) { if (i < 0 || LOADS[P[i].id]) return; if (now_ || !soft) load(P[i].id); else loadQ.push(i); };
    loadQ = [];
    for (d = -5; d <= 6; d++) { ss = s + d; if (ss < 0 || ss > SMAX) continue; a = leftOf(ss); b = rightOf(ss); need(a, d >= -1 && d <= 2); need(b, d >= -1 && d <= 2); }
    ST.idleAt = VT + (soft ? 650 : 0);
    P.forEach(function (p) { if (p.mounted && Math.abs(sOf(p.i) - s) > 9) unmount(p); });
  }

  /* ------------------------------------------------------------------ folhas em voo */
  function clonePage(p, x, inner, sw, geo) {
    var w = el('div', 'fl__pg' + (inner ? ' is-inner' : ''));
    w.setAttribute('aria-hidden', 'true'); w.inert = true;
    if (x) w.style.left = x + 'px';
    if (p && p.el) {
      var c = p.el.cloneNode(true);
      if (c.classList.contains('is-rest')) { c.classList.remove('is-rest'); c.classList.add('is-shown'); }
      c.classList.add('is-clone');
      w.appendChild(c);
      var a = p.el.querySelectorAll('canvas'), b = c.querySelectorAll('canvas');
      for (var j = 0; j < a.length && j < b.length; j++) { try { b[j].getContext('2d').drawImage(a[j], 0, 0); } catch (e) { /* nada */ } }
      // paralaxe do celular é só da página viva: o clone sai sem deslocamento
      var dp = c.querySelectorAll('.k-head,[data-depth]'); for (j = 0; j < dp.length; j++) dp[j].style.translate = '';
      // cada tira mostra só uma fatia: camadas de topo bem longe da fatia nem entram no clone (menos estilo/pintura por virada)
      if (sw && geo) cull(geo, c, -(x || 0), -(x || 0) + sw);
      if (p.i === 0 || p.i === LAST) { w.style.background = 'var(--wine)'; }
    } else {
      w.appendChild(el('section', 'pg pg--blank is-clone'));
    }
    return w;
  }
  // caixas (left, width) das camadas de topo da página, medidas UMA vez por folha (medir entre uma tira e outra força layout)
  function geoOf(p) {
    if (!p || !p.el || !p.host.classList.contains('is-vis')) return null;
    var oc = p.el.children, g = [];
    for (var j = 0; j < oc.length; j++) g.push(oc[j].classList.contains('k-art') ? null : [oc[j].offsetLeft, oc[j].offsetWidth]);
    return g;
  }
  function cull(geo, c, x0, x1) {
    var m = ST.pw * .25, cc = c.children, kill = [];
    for (var j = 0; j < geo.length && j < cc.length; j++) {
      var g = geo[j]; if (!g || !g[1]) continue;
      if (g[0] + g[1] < x0 - m || g[0] > x1 + m) kill.push(cc[j]);
    }
    for (j = 0; j < kill.length; j++) kill[j].remove();
  }
  function makeFlight(k, z) {
    var front = P[2 * k], back = P[2 * k + 1];
    var hard = k === 0 || k === NLEAF - 1;
    var f = { k: k, hard: hard, strips: [], th: 0, be: 0, z: z || 1 };
    var pw = ST.pw;
    if (hard) {
      var s = el('div', 'fl fl--hard'); s.style.setProperty('--sw', (pw + ST.ov) + 'px');
      var ff = el('div', 'fl__f'), fb = el('div', 'fl__b');
      if (k === 0) { ff.appendChild(clonePage(front, 0)); fb.appendChild(clonePage(back, 0, true)); }
      else {
        ff.style.background = 'linear-gradient(180deg,#5A1028,#3B0918)';
        var inner = clonePage(front, 0, true); inner.style.left = '0'; inner.style.top = ST.ov + 'px'; inner.style.width = pw + 'px'; inner.style.height = ST.ph + 'px';
        ff.appendChild(inner); fb.appendChild(clonePage(back, 0));
      }
      var shF = el('i', 'fl__sh'), shB = el('i', 'fl__sh');
      ff.appendChild(shF); fb.appendChild(shB);
      s.appendChild(ff); s.appendChild(fb); s.appendChild(el('i', 'fl__thick'));
      f.strips.push({ s: s, shF: shF, shB: shB, oF: -1, oB: -1, fF: ff, fB: fb, vis: 0 });
      R.fly.appendChild(s);
      f.root = s;
      return f;
    }
    var n = ST.single ? 5 : 6, sw = pw / n, parent = R.fly, gF = geoOf(front), gB = geoOf(back);
    for (var j = 0; j < n; j++) {
      var st = el('div', 'fl'); if (j === 0) st.style.setProperty('--sw', sw + 'px');
      var a = el('div', 'fl__f'), b = el('div', 'fl__b');
      a.appendChild(clonePage(front, -j * sw, false, sw, gF)); b.appendChild(clonePage(back, -(pw - (j + 1) * sw), false, sw, gB));
      var sf = el('i', 'fl__sh'), sb = el('i', 'fl__sh');
      a.appendChild(sf); b.appendChild(el('i', 'fl__tint')); b.appendChild(sb);
      if (j === n - 1) a.appendChild(el('i', 'fl__edge-hi'));
      st.appendChild(a); st.appendChild(b); parent.appendChild(st); parent = st;
      f.strips.push({ s: st, shF: sf, shB: sb, oF: -1, oB: -1, fF: a, fB: b, vis: 0 });
    }
    f.root = f.strips[0].s;
    return f;
  }
  function setFlight(f, th, be, dir) {
    f.th = th; f.be = be;
    var n = f.strips.length, per = n > 1 ? be * (dir || 1) / (n - 1) : 0;
    var rz = 0;
    if (!f.hard && dir > 0 && th < 60) rz = -1.2 * clamp(th / 22, 0, 1) * clamp((60 - th) / 38, 0, 1);
    if (!f.hard && dir < 0 && th > 120) rz = 1.2 * clamp((180 - th) / 22, 0, 1) * clamp((th - 120) / 38, 0, 1);
    // Safari: a folha fica sempre um pouco ACIMA das páginas paradas (que estão em translateZ(1px)) e nunca passa de 0–180°;
    // no mesmo plano (ou mergulhando atrás da pilha) o WebKit mostrava a página de baixo e a folha parecia afundar
    var thR = clamp(th, 0, 180);
    f.root.style.transform = 'translateZ(' + (f.z + 1.5) + 'px) rotateY(' + (-thR).toFixed(2) + 'deg)' + (rz ? ' rotateZ(' + rz.toFixed(2) + 'deg)' : '');
    // sombra em degradê dentro de cada tira (ângulo na junta esquerda → direita): a curva fica lisa, sem faixas
    // luz na folha: a face que sobe vira para a luz (brilho quente, pico ≈25°), depois fica de quina (escurece até 0,22);
    // o verso, ao deitar, pega a luz de novo perto de 155°. Cor por junta → degradê liso dentro de cada tira.
    var tone = function (deg, front) {
      var d = clamp(deg, 0, 180), sn = Math.sin(d * Math.PI / 180), u = front ? d : 180 - d;
      if (front ? d >= 95 : d <= 85) return 'rgba(30,8,18,0)';
      var dark = .22 * sn * clamp((u - 18) / 50, 0, 1), hi = (front ? .15 : .1) * Math.sin(clamp(u / 52, 0, 1) * Math.PI);
      var v = hi - dark;
      return v >= 0 ? 'rgba(255,244,226,' + v.toFixed(3) + ')' : 'rgba(30,8,18,' + (-v).toFixed(3) + ')';
    };
    var a = thR;
    for (var j = 0; j < n; j++) {
      var S = f.strips[j];
      if (j > 0) { a += per; S.s.style.transform = 'rotateY(' + (-per).toFixed(2) + 'deg)'; }
      // frente/verso trocados pelo ângulo da própria tira: o Safari ignora backface-visibility nas tiras 3D aninhadas e
      // mostrava o verso (a página seguinte) por cima da frente durante toda a virada
      var fv = a < 90 ? 1 : 2;
      if (fv !== S.vis) { S.vis = fv; S.fF.style.visibility = fv === 1 ? '' : 'hidden'; S.fB.style.visibility = fv === 2 ? '' : 'hidden'; }
      var a2 = j < n - 1 ? a + per : a + per * .5;
      var gF = 'linear-gradient(90deg,' + tone(a, 1) + ',' + tone(a2, 1) + ')', gB = 'linear-gradient(90deg,' + tone(a2, 0) + ',' + tone(a, 0) + ')';
      if (gF !== S.oF) { S.shF.style.background = gF; S.shF.style.opacity = 1; S.oF = gF; }
      if (gB !== S.oB) { S.shB.style.background = gB; S.shB.style.opacity = 1; S.oB = gB; }
    }
  }
  function castFrom(th) {
    var sn = Math.sin(clamp(th, 0, 180) * Math.PI / 180);
    var r = .32 * sn * clamp((115 - th) / 45, 0, 1), l = .32 * sn * clamp((th - 65) / 45, 0, 1);
    R.castR.style.opacity = r.toFixed(3); R.castL.style.opacity = l.toFixed(3);
  }
  function clearFlights() {
    ST.flights.forEach(function (f) { if (f.root && f.root.parentNode) f.root.parentNode.removeChild(f.root); });
    ST.flights = []; R.castR.style.opacity = 0; R.castL.style.opacity = 0;
  }

  /* ------------------------------------------------------------------ navegação */
  function canTurn() { return !Object.keys(ST.locks).length; }
  // alvo efetivo: pedido na fila > folha solta que já vai assentar no destino (arraste confirmado) > página atual
  function curTarget() { return ST.queue != null ? ST.queue : ST.relTarget != null ? ST.relTarget : ST.i; }
  function stepFrom(i, d) {
    if (ST.single) return clamp(i + d, 0, LAST);
    var s = clamp(sOf(i) + d, 0, SMAX);
    return s === 0 ? 0 : s === SMAX ? LAST : 2 * s - 1;
  }
  function next() { if (!ST.open) return; go(stepFrom(curTarget(), 1)); }
  function prev() { if (!ST.open) return; go(stepFrom(curTarget(), -1)); }
  function go(target, opt) {
    if (target == null || isNaN(target)) return;
    target = clamp(target | 0, 0, LAST);
    if (!ST.single) { var ts = sOf(target); target = ts === 0 ? 0 : ts === SMAX ? LAST : 2 * ts - 1; }
    if (ST.zoom.z > 1.01) unzoom();
    if (ST.peek && !ST.drag) endPeek(true);
    if (ST.flights.length || ST.drag) { ST.queue = target; updateChrome(); return; }
    if (target === ST.i && !(opt && opt.force)) return;
    navigate(target, opt || {});
  }
  function beginNav(targetI) {
    ST.interacted = true; hideHint(); hideEnd();
    setLive([]);
    ST.pending = null;
    // páginas que vão aparecer começam no estado "antes da entrada" (como na referência)
    var ts = sOf(targetI);
    [leftOf(ts), rightOf(ts)].forEach(function (x) { if (x >= 0) { var p = P[x]; mount(p); if (p.el && !p.live) p.el.classList.remove('is-shown'); } });
  }
  function navigate(targetI, opt) {
    var from = ST.i, fs = ST.s, ts = sOf(targetI);
    beginNav(targetI);
    if (fs === ts) {                         // celular: só a câmera passeia pela dupla
      ST.i = targetI; ST.cam.track = null; ST.cam.tx = camFor(targetI); ST.cam.tau = 160;
      updateChrome(); waitSettle();
      return;
    }
    var dir = ts > fs ? 1 : -1, ks = [];
    if (dir > 0) for (var k = fs; k < ts; k++) ks.push(k); else for (k = fs - 1; k >= ts; k--) ks.push(k);
    ST.i = targetI; ST.s = ts;
    updateChrome();
    if (dir > 0) setStatic(fs, ts); else setStatic(ts, fs);
    var t0 = vnow();
    if (ks.length === 1) {
      var hard = ks[0] === 0 || ks[0] === NLEAF - 1;
      var sc = hard ? SCHED.hard : ST.single ? SCHED.phone : SCHED.desk;
      var f = makeFlight(ks[0], 1);
      f.dir = dir; f.t0 = t0; f.sc = sc; f.sfxDone = false;
      if (ST.single && !hard) {                           // anticipação: a câmera volta para a lombada e segue para a nova página
        var c0 = ST.cam.x, c2 = camFor(targetI), cm = (c0 + c2) / 2 * .25;
        var cf = mono([[0, c0], [350, cm], [850, c2]]);
        ST.cam.track = function (t) { return cf(t - t0); };
        f.camEnd = t0 + 850;
      } else { ST.cam.track = null; ST.cam.tx = camFor(targetI); ST.cam.tau = hard ? 250 : 170; }
      f.onLand = function () { finishNav(); };
      setFlight(f, dir > 0 ? 0 : 180, 0, dir);
      ST.flights.push(f);
      return;
    }
    // folheada: até 6 folhas no ar, 130 ms entre elas, as do meio pulam (teto ≈1,3 s)
    var pick = ks.length <= 6 ? ks : ks.slice(0, 3).concat(ks.slice(-3));
    ST.cam.track = null; ST.cam.tx = camFor(targetI); ST.cam.tau = 220;
    sfx('riffle', { n: pick.length });
    pick.forEach(function (kk, j) {
      var hard = kk === 0 || kk === NLEAF - 1;
      var fl = makeFlight(kk, 1 + j * .6);
      fl.dir = dir; fl.t0 = t0 + j * 130; fl.sc = hard ? SCHED.hard : SCHED.riffle; fl.sfxDone = true; fl.keep = j < pick.length - 1;
      setFlight(fl, dir > 0 ? 0 : 180, 0, dir);
      fl.onLand = j === pick.length - 1 ? function () { finishNav(); } : null;
      ST.flights.push(fl);
    });
  }
  function finishNav() {
    clearFlights();
    ST.cam.track = null; ST.cam.tx = camFor(ST.i);
    setStatic(ST.s, ST.s);
    afterTurn();
  }
  function afterTurn() {
    // pedidos que chegaram durante a virada seguem direto, sem acordar a página do meio
    if (ST.queue != null) { var q = ST.queue; ST.queue = null; if (q !== ST.i) { navigate(q, {}); return; } }
    waitSettle();
  }
  function waitSettle() { ST.pending = { kind: 'settle' }; }
  function onSettled() {
    ST.pending = null;
    setLive(liveFor());
    ensureNear(ST.s, true);
    saveSpot();
    if (ST.i === LAST) setTimeout(function () { if (ST.i === LAST && !ST.flights.length) showEnd(); }, 900);
    if (ST.queue != null) { var q = ST.queue; ST.queue = null; if (q !== ST.i) navigate(q, {}); }
  }

  /* ------------------------------------------------------------------ laço principal */
  var raf = 0, last = 0, poseKey = '';
  function loop(t) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(64, t - (last || t)); last = t;
    if (DOC.hidden) return;
    var rt = t, dtv = dt / SLOW; VT += dtv; t = VT;
    // relógio das páginas vivas
    for (var j = 0; j < ST.liveList.length; j++) tickPage(ST.liveList[j], dt);
    // voos
    if (ST.flights.length) {
      var top = null, done = [];
      ST.flights.forEach(function (f) {
        if (f.release) return stepRelease(f, t);
        if (f.drag || f.peek) { top = f; return; }
        var e = t - f.t0; if (e < 0) return;
        var sc = f.sc, tt = Math.min(e, sc.dur);
        var th = sc.th(tt), be = sc.be(tt);
        if (f.dir < 0) th = 180 - th;
        setFlight(f, th, be, f.dir); top = f;
        // pouso: a folha passa um pouco de 180° (assentada) e mergulha atrás da pilha parada, que ainda mostra a página
        // antiga — troca a pilha para o estado final um pouco antes, assim o que aparece por baixo já é a página nova
        if (!f.early && !f.keep && ST.flights.length === 1 && (f.dir > 0 ? th > 172 : th < 8)) { f.early = true; setStatic(ST.s, ST.s); }
        var opening = f.hard && ((f.k === 0 && f.dir > 0) || (f.k === NLEAF - 1 && f.dir < 0));
        if (!f.sfxDone && sc.sfx >= 0 && e >= sc.sfx) { f.sfxDone = true; if (!f.hard) sfx('flip'); else if (opening) sfx('coverOpen'); }
        if (e >= sc.dur && !f.landed) { f.landed = true; if (!f.hard) { if (!f.keep) sfx('land'); } else if (!opening) sfx('coverClose'); done.push(f); }
      });
      if (top) castFrom(top.th);
      done.forEach(function (f) { if (f.onLand) f.onLand(f); });
    }
    if (ST.peek && !ST.drag) stepPeek(dtv);
    // trabalho de fundo (montar páginas vizinhas, carregar módulos de longe): um item a cada ~90 ms, só com tudo parado
    if ((mountQ.length || loadQ.length) && !ST.flights.length && !ST.drag && !ST.pending && dt < 24 && VT >= (ST.idleAt || 0) && VT - (ST.lastIdle || 0) > 70) {
      ST.lastIdle = VT;
      if (mountQ.length) { var mi = mountQ.shift(); if (!P[mi].mounted) mount(P[mi]); }
      else { var li = loadQ.shift(); load(P[li].id); }
    }
    // câmera
    var c = ST.cam;
    if (c.track) { c.x = c.track(t); }
    else { c.x += (c.tx - c.x) * (1 - Math.exp(-dtv / c.tau)); if (Math.abs(c.tx - c.x) < .05) c.x = c.tx; }
    if (ST.pending && ST.pending.kind === 'settle' && !ST.flights.length && !ST.drag && !c.track && Math.abs(c.tx - c.x) < 1.5) {
      ST.pending = { kind: 'rest', at: t + 150 };
    }
    if (ST.pending && ST.pending.kind === 'rest' && t >= ST.pending.at) onSettled();
    pose(rt, dt);
  }
  function pose(t, dt) {
    var pw = ST.pw, x = ST.cam.x;
    var yawK = ST.single ? 2 : 7;
    var yaw = clamp(x / (pw / 2), -1.2, 1.2) * yawK;
    var tl = ST.tilt; tl.x += (tl.tx - tl.x) * (1 - Math.exp(-dt / 400)); tl.y += (tl.ty - tl.y) * (1 - Math.exp(-dt / 400));
    var swY = 0, swX = 0;
    if (!reduced) {
      var closed = ST.s === 0 || ST.s === SMAX, amp = closed ? 1 : .33, ph = t / 5000 * Math.PI * 2;
      swY = Math.sin(ph) * 1.6 * amp; swX = Math.sin(ph * .5 + 1) * .8 * amp;
      if (ST.drag || ST.flights.length) { swY *= .3; swX *= .3; }
    }
    if (ST.rock) { var e = t - ST.rock.t0; if (e >= ST.rock.dur) ST.rock = null; else swY += ST.rock.f(e); }
    var camT = 'translate3d(' + x.toFixed(2) + 'px,' + ST.camY.toFixed(1) + 'px,0) rotateY(' + yaw.toFixed(2) + 'deg)';
    var bookT = 'rotateX(' + (ST.tiltBase + swX + tl.x).toFixed(3) + 'deg) rotateY(' + (swY + tl.y).toFixed(3) + 'deg)';
    var key = camT + bookT;
    if (key !== poseKey) { poseKey = key; R.cam.style.transform = camT; R.book.style.transform = bookT; }
    // brilho da luz sobre o papel: fica parado no mundo (a página desliza por baixo dele na câmera) e responde à inclinação
    var gx = -x + clamp((swY + tl.y) / 1.6, -1.6, 1.6) * pw * .2, gy = clamp((swX + tl.x) / 1.2, -1.5, 1.5) * pw * .06;
    if (Math.abs(gx - (ST.gx || 0)) > .3 || Math.abs(gy - (ST.gy || 0)) > .3) { ST.gx = gx; ST.gy = gy; R.gloss.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)'; }
    if (ST.single && !reduced) parallax(x); else if (ST.parOn) clearPar();
  }
  // paralaxe no celular: o título/dica (e o que a página marcar com data-depth="k") anda um pouco mais que a pintura
  function parallax(x) {
    ST.parOn = true;
    var pw = ST.pw, vis = [leftOf(ST.sLeft), rightOf(ST.sRight)];
    for (var q = 0; q < 2; q++) {
      var i = vis[q]; if (i < 0) continue;
      var p = P[i]; if (!p.el) continue;
      if (p.parEl !== p.el) { p.parEl = p.el; p.parList = $$('.k-head,[data-depth]', p.el); p.parV = null; }
      var v = Math.round(clamp((x - camFor(i)) / pw, -1.2, 1.2) * pw * .045 * 10) / 10;
      if (v === p.parV) continue;
      p.parV = v;
      for (var j = 0; j < p.parList.length; j++) { var n = p.parList[j], k = +(n.getAttribute('data-depth') || 1); n.style.translate = v ? (v * k).toFixed(1) + 'px 0' : ''; }
    }
  }
  function clearPar() {
    ST.parOn = false;
    P.forEach(function (p) { if (p.parList) p.parList.forEach(function (n) { n.style.translate = ''; }); p.parV = null; });
  }

  /* ------------------------------------------------------------------ arraste, toque, espiada */
  function stepRelease(f, t) {
    var r = f.release, e = clamp((t - r.t0) / r.dur, 0, 1), k = easeOut3(e);
    var th = lerp(r.th0, r.th1, k), be = lerp(r.be0, 0, k);
    setFlight(f, th, be, f.dir); castFrom(th);
    if (ST.single && r.cam) ST.cam.x = ST.cam.tx = r.cam(th);
    if (e >= 1 && !f.landed) { f.landed = true; if (r.commit) sfx('land'); r.done(); }
  }
  function camLerpFor(dir, s0) {
    // câmera do celular acompanha o ângulo da folha arrastada
    var a = dir > 0 ? camFor(rightOf(s0)) : camFor(leftOf(s0 + 1 > SMAX ? SMAX : s0 + 1));
    var b = dir > 0 ? camFor(leftOf(s0 + 1)) : camFor(rightOf(s0));
    if (dir > 0) return function (th) { return lerp(a, b, th / 180); };
    return function (th) { return lerp(b, a, th / 180); };
  }
  function bindStage() {
    var st = R.stage, pts = new Map(), justDragged = 0;
    st.addEventListener('pointerdown', function (e) {
      if (!ST.open || e.button > 0) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && e.pointerType === 'touch') { startPinch(pts); return; }
      if (pts.size > 1) return;
      if (ST.zoom.z > 1.01) { ST.zpan = { x: e.clientX, y: e.clientY, zx: ST.zoom.x, zy: ST.zoom.y, moved: 0 }; return; }
      var tg = e.target;
      if (tg.closest && tg.closest(NODRAG)) { var hp = tg.closest('.bk-page'); if (hp && P[+hp.dataset.i].live) return; }
      ST.drag = null;
      ST.press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: now(), tg: tg, hist: [[now(), e.clientX]], type: e.pointerType };
    });
    st.addEventListener('pointermove', function (e) {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ST.pinch) { movePinch(pts); return; }
      if (ST.zpan && ST.zoom.z > 1.01) { var zp = ST.zpan; zp.moved = Math.max(zp.moved, Math.abs(e.clientX - zp.x) + Math.abs(e.clientY - zp.y)); setZoom(ST.zoom.z, zp.zx + e.clientX - zp.x, zp.zy + e.clientY - zp.y); return; }
      var pr = ST.press;
      if (!pr || pr.id !== e.pointerId) { if (e.pointerType === 'mouse' && !e.buttons) hover(e); return; }
      pr.hist.push([now(), e.clientX]); if (pr.hist.length > 8) pr.hist.shift();
      var dx = e.clientX - pr.x0, dy = e.clientY - pr.y0;
      if (!ST.drag) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          var sd = startDrag(pr, dx);
          if (sd === true) { try { st.setPointerCapture(e.pointerId); } catch (er) { /* nada */ } }
          else { ST.press = null; if (sd === 'busy') { if (dx < 0) next(); else prev(); } }   // folha ainda no ar: o gesto entra na fila em vez de se perder
        }
        else if (Math.abs(dy) > 14) ST.press = null;
        return;
      }
      moveDrag(e.clientX);
    });
    var up = function (e) {
      pts.delete(e.pointerId);
      if (ST.pinch) { if (pts.size < 2) endPinch(); return; }
      if (ST.zpan) { var zp = ST.zpan; ST.zpan = null; if (zp.moved < 8 && e.type === 'pointerup') { /* toque com zoom: não vira */ } return; }
      var pr = ST.press; ST.press = null;
      if (!pr || pr.id !== e.pointerId) return;
      if (ST.drag) { endDrag(e.type === 'pointercancel'); justDragged = now(); return; }
      if (e.type !== 'pointerup') return;
      if (now() - pr.t0 > 600 || Math.abs(e.clientX - pr.x0) > 10 || Math.abs(e.clientY - pr.y0) > 10) return;
      tap(pr.tg, e.clientX);
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !ST.drag) { endPeek(); ST.tilt.tx = 0; ST.tilt.ty = 0; } });
    // depois de um arraste, nenhum clique chega à página
    st.addEventListener('click', function (e) { if (now() - justDragged < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
    st.addEventListener('dblclick', function (e) { e.preventDefault(); });
    st.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  function isPageInteractive(tg) {
    var hp = tg.closest && tg.closest('.bk-page'); if (!hp) return false;
    var p = P[+hp.dataset.i]; if (!p.live) return false;
    var it = tg.closest(INTERACTIVE); return !!(it && hp.contains(it));
  }
  function tap(tg, x) {
    if (isPageInteractive(tg)) return;
    if (!canTurn()) return;
    ST.interacted = true;
    if (ST.i === LAST) return;                               // contracapa: nada
    if (ST.i === 0) { next(); return; }
    var hp = tg.closest && tg.closest('.bk-page');
    if (!ST.single) {
      // durante a espiada do canto o que está sob o mouse é a folha clonada e a página de baixo (ambas inert): o toque
      // cai no contêiner e não achava a página — o clique no canto que acabou de levantar não virava nada
      var side = hp ? (hp.classList.contains('bk-page--L') ? -1 : 1) : 0;
      if (!side && tg.closest && tg.closest('.bk-pages,.bk-fly')) { var sr = R.stage.getBoundingClientRect(); side = x < sr.left + sr.width / 2 ? -1 : 1; }
      if (side < 0) prev(); else if (side > 0) next();
      return;
    }
    // celular: toque na página da frente (a fatia ao lado) leva até ela; borda esquerda volta
    if (hp && +hp.dataset.i !== ST.i) { go(+hp.dataset.i); return; }
    var r = R.stage.getBoundingClientRect();
    if (x < r.left + r.width * .22) prev(); else next();
  }
  function startDrag(pr, dx) {
    if (!canTurn()) return false;
    if (ST.flights.length && !ST.peek) return 'busy';
    var dir = dx < 0 ? 1 : -1, i = ST.i, s = ST.s;
    if (dir > 0 && i >= LAST) return false;
    if (dir < 0 && i <= 0) return false;
    ST.interacted = true; hideHint(); hideEnd();
    var d = { dir: dir, x0: pr.x0, hist: pr.hist, kind: 'leaf', p: 0, be: 0, s0: s, i0: i };
    if (ST.single && ((dir > 0 && i % 2 === 1) || (dir < 0 && i % 2 === 0 && i > 0 && i < LAST))) {
      d.kind = 'pan'; d.c0 = ST.cam.x; d.target = i + dir;
      d.ca = camFor(i); d.cb = camFor(i + dir);
      setLive([]);
      ST.drag = d; ST.cam.track = null;
      return true;
    }
    var k = dir > 0 ? s : s - 1;
    var targetI = ST.single ? (dir > 0 ? (s + 1 >= SMAX ? LAST : 2 * (s + 1) - 1) : (s - 1 <= 0 ? 0 : 2 * (s - 1))) : stepFrom(i, dir);
    d.k = k; d.target = targetI;
    var keepPeek = ST.peek && ST.peek.k === k && ST.peek.dir === dir;
    if (!keepPeek) endPeek(true);
    beginNav(targetI);
    if (dir > 0) setStatic(s, s + 1); else setStatic(s - 1, s);
    var f = keepPeek ? ST.peek.f : makeFlight(k, 1);
    ST.peek = null;
    f.dir = dir; f.drag = true; f.peek = false;
    if (!keepPeek) setFlight(f, dir > 0 ? 0 : 180, 0, dir);
    ST.flights = [f];
    d.f = f; d.W = ST.single ? ST.pw * 1.15 : ST.pw * 1.5;
    if (ST.single) d.cam = camLerpFor(dir, dir > 0 ? s : s - 1);
    ST.drag = d;
    sfx(f.hard ? 'coverOpen' : 'flip', { drag: true });
    return true;
  }
  function velocity(hist) {          // px/ms nos últimos ~60–100 ms do gesto; dedo parado antes de soltar = 0
    if (hist.length < 2) return 0;
    var b = hist[hist.length - 1];
    if (now() - b[0] > 140) return 0;
    var a = hist[0];
    for (var j = hist.length - 2; j >= 0; j--) { a = hist[j]; if (b[0] - a[0] >= 60) break; }
    var dt = b[0] - a[0]; return dt > 0 ? (b[1] - a[1]) / dt : 0;
  }
  function moveDrag(x) {
    var d = ST.drag, dx = x - d.x0;
    if (d.kind === 'pan') {
      var lo = Math.min(d.ca, d.cb), hi = Math.max(d.ca, d.cb);
      var cx = d.c0 + dx;
      if (cx < lo) cx = lo - Math.sqrt(lo - cx) * 2; if (cx > hi) cx = hi + Math.sqrt(cx - hi) * 2;
      ST.cam.x = ST.cam.tx = cx;
      d.p = clamp((cx - d.ca) / (d.cb - d.ca || 1), 0, 1);
      return;
    }
    d.p = clamp(d.dir > 0 ? -dx / d.W : dx / d.W, 0, 1);
    var v = velocity(d.hist);
    var target = clamp(Math.abs(v) * 20, 0, 28) * ((v < 0) === (d.dir > 0) ? 1 : -1);
    d.be += (target - d.be) * .3;
    var th = d.dir > 0 ? 180 * d.p : 180 * (1 - d.p);
    setFlight(d.f, th, d.f.hard ? 0 : d.be, d.dir); castFrom(th);
    if (d.cam) ST.cam.x = ST.cam.tx = d.cam(th);
  }
  function endDrag(cancelled) {
    var d = ST.drag; ST.drag = null;
    var v = velocity(d.hist), vDir = d.dir > 0 ? -v : v;   // > 0 = a favor do arraste
    var commit = !cancelled && (d.p > .5 || vDir > .4) && !(vDir < -.4);
    ST.lastRelease = { v: +v.toFixed(3), p: +d.p.toFixed(3), commit: commit, hist: d.hist.map(function (h) { return [Math.round(h[0]), Math.round(h[1])]; }), at: Math.round(now()) };
    if (d.kind === 'pan') {
      if (commit) { ST.i = d.target; }
      ST.cam.tx = camFor(ST.i); ST.cam.tau = 140;
      updateChrome(); waitSettle();
      return;
    }
    var f = d.f, th0 = f.th, th1 = commit ? (d.dir > 0 ? 180 : 0) : (d.dir > 0 ? 0 : 180);
    var remaining = commit ? 1 - d.p : d.p;
    f.drag = false;
    f.release = { t0: vnow(), dur: 150 + 300 * remaining, th0: th0, th1: th1, be0: f.be, commit: commit, cam: d.cam,
      done: function () {
        ST.relTarget = null;
        clearFlights();
        if (commit) { ST.i = d.target; ST.s = sOf(d.target); }
        setStatic(ST.s, ST.s);
        ST.cam.tx = camFor(ST.i); ST.cam.tau = 160; ST.cam.track = null;
        updateChrome(); afterTurn();
      } };
    if (commit) { ST.relTarget = d.target; ST.i = d.target; ST.s = sOf(d.target); updateChrome(); ST.i = d.i0; ST.s = d.s0; }
  }
  // espiada do canto no desktop (≈9°) + inclinação leve do livro seguindo o mouse
  function hover(e) {
    if (reduced || ST.single) return;
    var r = R.stage.getBoundingClientRect();
    ST.tilt.ty = ((e.clientX - r.left) / r.width - .5) * 3;
    ST.tilt.tx = -((e.clientY - r.top) / r.height - .5) * 2;
    if (ST.flights.length && !ST.peek || ST.pending || !canTurn()) return;
    var hp = e.target.closest && e.target.closest('.bk-page');
    var want = null;
    if (hp && ST.s > 0 && ST.s < SMAX) {
      var b = hp.getBoundingClientRect(), L = hp.classList.contains('bk-page--L');
      var rel = (e.clientX - b.left) / b.width;
      if (!L && rel > .88 && !isPageInteractive(e.target)) want = { k: ST.s, dir: 1 };
      if (L && rel < .12 && !isPageInteractive(e.target)) want = { k: ST.s - 1, dir: -1 };
    }
    if (want && (!ST.peek || ST.peek.k !== want.k)) { endPeek(true); startPeek(want.k, want.dir); }
    else if (!want && ST.peek) ST.peek.goal = ST.peek.dir > 0 ? 0 : 180;
  }
  function startPeek(k, dir) {
    if (k < 0 || k >= NLEAF) return;
    var under = dir > 0 ? rightOf(ST.s + 1) : leftOf(ST.s - 1);
    if (under >= 0) mount(P[under]);
    var f = makeFlight(k, 1); f.dir = dir; f.peek = true;
    var th = dir > 0 ? 0 : 180; setFlight(f, th, 0, dir);
    if (dir > 0) setStatic(ST.s, ST.s + 1); else setStatic(ST.s - 1, ST.s);
    ST.flights = [f];
    ST.peek = { k: k, dir: dir, f: f, th: th, goal: dir > 0 ? 9 : 171 };
  }
  function stepPeek(dt) {
    var pk = ST.peek; pk.th += (pk.goal - pk.th) * (1 - Math.exp(-dt / 90));
    setFlight(pk.f, pk.th, (pk.dir > 0 ? pk.th : 180 - pk.th) * .6, pk.dir); castFrom(pk.th);
    if (Math.abs(pk.th - (pk.dir > 0 ? 0 : 180)) < .2 && pk.goal === (pk.dir > 0 ? 0 : 180)) endPeek(true);
  }
  function endPeek(now_) {
    if (!ST.peek) return;
    if (!now_) { ST.peek.goal = ST.peek.dir > 0 ? 0 : 180; return; }
    ST.peek = null; clearFlights(); setStatic(ST.s, ST.s);
  }

  /* ------------------------------------------------------------------ pinça (celular) */
  function startPinch(pts) {
    ST.press = null; if (ST.drag) endDrag(true);
    var a = Array.from(pts.values()), r = R.stage.getBoundingClientRect();
    ST.pinch = { d0: dist(a[0], a[1]) || 1, z0: ST.zoom.z, x0: ST.zoom.x, y0: ST.zoom.y,
      cx: (a[0].x + a[1].x) / 2 - (r.left + r.width / 2), cy: (a[0].y + a[1].y) / 2 - (r.top + r.height / 2) };
    R.zoom.style.transition = 'none';
  }
  function movePinch(pts) {
    var a = Array.from(pts.values()); if (a.length < 2) return;
    var pz = ST.pinch, z = clamp(pz.z0 * dist(a[0], a[1]) / pz.d0, 1, 3);
    var k = z / pz.z0;
    setZoom(z, pz.cx - (pz.cx - pz.x0) * k, pz.cy - (pz.cy - pz.y0) * k);
  }
  function endPinch() { ST.pinch = null; if (ST.zoom.z < 1.05) unzoom(); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function setZoom(z, x, y) {
    var lim = (z - 1) * ST.pw * .6;
    x = clamp(x, -lim, lim); y = clamp(y, -lim * 1.4, lim * 1.4);
    ST.zoom = { z: z, x: x, y: y };
    if (R.zoom.dataset.fin) delete R.zoom.dataset.fin;   // a pinça assume o transform do livro
    R.zoom.style.transform = z > 1.001 ? 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + z.toFixed(3) + ')' : '';
    var on = z > 1.01;
    R.root.classList.toggle('is-chrome-off', on); R.pill.classList.toggle('is-on', on); R.stage.classList.toggle('is-zoom', on);
  }
  function unzoom() {
    R.zoom.style.transition = 'transform .35s cubic-bezier(.16,1,.3,1)';
    setZoom(1, 0, 0);
    setTimeout(function () { R.zoom.style.transition = ''; }, 380);
  }

  /* ------------------------------------------------------------------ cromo: rótulo, tiques, sumário, som, dicas */
  var tickMode = '';
  function buildTicks() {
    var mode = ST.single ? 'p' : 's';
    if (mode === tickMode && R.ticks.children.length > 1) return;
    tickMode = mode;
    $$('i', R.ticks).forEach(function (x) { x.remove(); });
    var n = ST.single ? N : SMAX + 1;
    var pitch = ST.single ? Math.max(2, Math.min(4, Math.floor((Math.min(innerWidth, 420) - 240) / N))) : 6;
    R.ticks.style.setProperty('--tp', (pitch - 1.5) + 'px');
    for (var j = 0; j < n; j++) {
      var t = el('i');
      var pi = ST.single ? j : (j === 0 ? 0 : j === SMAX ? LAST : 2 * j - 1);
      var chS = ST.single ? MAN[pi].chStart : (MAN[pi].chStart || (pi + 1 <= LAST && MAN[pi + 1].chStart));
      if (chS) t.className = 'is-ch';
      R.ticks.appendChild(t);
    }
  }
  function tickIndex() { return ST.single ? curTarget() : sOf(curTarget()); }
  function pageOfTick(j) { return ST.single ? j : (j === 0 ? 0 : j === SMAX ? LAST : 2 * j - 1); }
  var lastChap = '';
  function updateChrome(force) {
    var i = curTarget(), s = sOf(i);
    var txt;
    if (ST.single) txt = i === 0 ? 'Capa' : i === LAST ? 'Fim' : '<b>' + i + '</b><small> de ' + (LAST - 1) + '</small>';
    else txt = s === 0 ? 'Capa' : s === SMAX ? 'Fim' : '<b>' + (2 * s - 1) + '–' + 2 * s + '</b><small> de ' + (LAST - 1) + '</small>';
    if (R.lbl.innerHTML !== txt) R.lbl.innerHTML = txt;
    var titles = [];
    (ST.single ? [i] : [leftOf(s), rightOf(s)]).forEach(function (x) { if (x >= 0) { var t = (BK.custom && MAN[x].title) || (DEFS[MAN[x].id] && DEFS[MAN[x].id].title) || MAN[x].title; if (titles.indexOf(t) < 0) titles.push(t); } });
    var chap = titles.join(' · ');
    if (chap !== lastChap || force) {
      lastChap = chap; R.chap.textContent = chap;
      R.chap.classList.remove('is-new'); void R.chap.offsetWidth; R.chap.classList.add('is-new');
    }
    R.prev.disabled = i <= 0; R.next.disabled = i >= LAST;
    var ti = tickIndex(), ticks = $$('i', R.ticks);
    ticks.forEach(function (t, j) { t.classList.toggle('is-cur', j === ti); t.classList.toggle('is-past', j < ti); });
    R.ticks.setAttribute('aria-valuemin', 0); R.ticks.setAttribute('aria-valuemax', ticks.length - 1); R.ticks.setAttribute('aria-valuenow', ti);
    R.ticks.setAttribute('aria-valuetext', ST.single ? MAN[i].title : chap);
    var curCh = MAN[i].ch;
    $$('button', R.tocList).forEach(function (b) { var m = MAN[+b.dataset.go]; b.setAttribute('aria-current', String(m.ch === curCh && (m.ch > 0 || m.i === i))); });
  }
  function bindChrome() {
    R.prev.addEventListener('click', function () { prev(); });
    R.next.addEventListener('click', function () { next(); });
    R.snd.addEventListener('click', function () { setSound(!ST.sound); });
    R.tocBtn.addEventListener('click', openToc);
    $$('[data-tocx]', R.toc).forEach(function (b) { b.addEventListener('click', closeToc); });
    R.tocList.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (!b) return; closeToc(); setTimeout(function () { go(+b.dataset.go); }, 260); });
    $('[data-again]', R.root).addEventListener('click', function () { go(0); });
    R.pill.addEventListener('click', unzoom);
    var cl = $('[data-close]', R.root);
    if (LAB) cl.addEventListener('click', function (e) { e.preventDefault(); });
    // tiques: arrastar ao longo da tira mostra o capítulo; soltar folheia até lá
    var scrub = null;
    var at = function (x) {
      var ts = $$('i', R.ticks), r = R.ticks.getBoundingClientRect();
      var j = clamp(Math.round((x - r.left) / (r.width || 1) * (ts.length - 1)), 0, ts.length - 1);
      var tr = ts[j].getBoundingClientRect();
      R.bub.style.left = (tr.left - r.left) + 'px';
      var pi = pageOfTick(j); R.bub.textContent = pi === 0 ? 'Capa' : pi === LAST ? 'Contracapa' : (ST.single ? pi + ' · ' : '') + MAN[pi].title;
      return j;
    };
    R.ticks.addEventListener('pointerdown', function (e) { scrub = { j: at(e.clientX) }; R.ticks.classList.add('is-scrub'); try { R.ticks.setPointerCapture(e.pointerId); } catch (er) { /* nada */ } });
    R.ticks.addEventListener('pointermove', function (e) { if (!scrub) return; var j = at(e.clientX); if (j !== scrub.j) sfx('tick', { gain: .6 }); scrub.j = j; });
    var endScrub = function () { if (!scrub) return; var j = scrub.j; scrub = null; R.ticks.classList.remove('is-scrub'); go(pageOfTick(j)); };
    R.ticks.addEventListener('pointerup', endScrub); R.ticks.addEventListener('pointercancel', function () { scrub = null; R.ticks.classList.remove('is-scrub'); });
    R.ticks.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); next(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); prev(); }
    });
    DOC.addEventListener('keydown', onKey);
    W.addEventListener('resize', function () { clearTimeout(ST.rt); ST.rt = setTimeout(layout, 60); });
    DOC.addEventListener('visibilitychange', function () { last = 0; });
    // link #p=NN colado/clicado com o livro já aberto: folheia até lá (antes só valia na carga)
    W.addEventListener('hashchange', function () { var m = /p=(\d+)/.exec(location.hash); if (m && ST.open) go(+m[1]); });
  }
  function onKey(e) {
    if (!ST.open || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === 'Escape') { if (!R.toc.hidden) closeToc(); else if (ST.zoom.z > 1.01) unzoom(); return; }
    if (!R.toc.hidden) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); if (canTurn()) next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); if (canTurn()) prev(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(LAST); }
  }
  function openToc() {
    R.toc.hidden = false; void R.toc.offsetWidth; R.toc.classList.add('is-on'); R.tocBtn.setAttribute('aria-expanded', 'true'); sfx('drawer');
    var cur = $('[aria-current=true]', R.tocList) || $('button', R.tocList); if (cur) { cur.scrollIntoView({ block: 'center' }); cur.focus({ preventScroll: true }); }
  }
  function closeToc() {
    if (R.toc.hidden) return;
    R.toc.classList.remove('is-on'); R.tocBtn.setAttribute('aria-expanded', 'false'); sfx('drawer', { rate: 1.08, gain: .8 });
    setTimeout(function () { R.toc.hidden = true; }, 420); R.tocBtn.focus({ preventScroll: true });
  }
  function setSound(on) {
    ST.sound = on;
    R.snd.setAttribute('aria-pressed', String(on)); R.snd.setAttribute('aria-label', on ? 'Som ligado' : 'Som desligado');
    try { if (W.MusicBox) { if (on) MusicBox.play(); else MusicBox.pause(); } } catch (e) { /* sem áudio */ }
    try { if (W.LCBookAudio && LCBookAudio.setEnabled) LCBookAudio.setEnabled(on); } catch (e) { /* nada */ }
  }
  function sfx(name, o) {
    if (!ST.sound) return;
    try { if (W.LCBookAudio && typeof LCBookAudio.play === 'function') LCBookAudio.play(name, o || {}); } catch (e) { /* sem áudio */ }
  }
  var hintT = 0;
  function showHint(txt, ms) {
    R.hint.textContent = txt; R.hint.classList.add('is-on');
    clearTimeout(hintT); if (ms) hintT = setTimeout(hideHint, ms);
  }
  function hideHint() { clearTimeout(hintT); R.hint.classList.remove('is-on'); }
  // final: o livro fechado ganha um halo, poeira dourada sobe em volta e as ações aparecem uma a uma
  function showEnd() {
    if (R.end.classList.contains('is-on')) return;
    R.end.classList.add('is-on'); R.end.removeAttribute('aria-hidden'); R.root.classList.add('is-fin');
    finFit(true);
    sfx('shimmer', { gain: .8 });
  }
  function hideEnd() { R.end.classList.remove('is-on'); R.end.setAttribute('aria-hidden', 'true'); R.root.classList.remove('is-fin'); finFit(false); }
  // celular/tablet em pé: as ações do fim ficam embaixo e cobriam o pé da contracapa (360×640, 768×1024) —
  // o livro fechado sobe/encolhe só o necessário para caber entre o cabeçalho e as ações
  function finFit(on) {
    var z = R.zoom, had = !!z.dataset.fin;
    if (!on || !ST.single || ST.zoom.z > 1.01) {
      if (had) {
        delete z.dataset.fin;
        if (ST.zoom.z <= 1.01) { z.style.transition = 'transform .45s cubic-bezier(.16,1,.3,1)'; z.style.transform = ''; setTimeout(function () { if (!z.dataset.fin && ST.zoom.z <= 1.01) z.style.transition = ''; }, 480); }
      }
      return;
    }
    if (had) { z.style.transition = 'none'; z.style.transform = ''; delete z.dataset.fin; }
    var host = P[ST.i] && P[ST.i].host; if (!host) return;
    var pr = host.getBoundingClientRect(), sr = R.stage.getBoundingClientRect(), rr = R.root.getBoundingClientRect();
    var a1 = rr.top + R.end.offsetTop - 10, a0 = sr.top + 6, hgt = pr.bottom - pr.top;
    if (!hgt || pr.bottom <= a1) { z.style.transition = ''; return; }
    var sc = clamp((a1 - a0) / hgt, .6, 1), cy = sr.top + sr.height / 2;
    var ty = (a1 - hgt * sc) - (cy + (pr.top - cy) * sc);
    z.dataset.fin = '1';
    z.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)';
    z.style.transform = 'translate(0,' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
  }
  // marcador: lembra a página onde a leitura parou (a abertura oferece "continuar")
  function saveSpot() {
    if (LAB) return;
    try { if (ST.i >= 3 && ST.i < LAST) localStorage.setItem(STORE_KEY, String(ST.i)); else if (ST.i === LAST) localStorage.removeItem(STORE_KEY); } catch (e) { /* sem armazenamento */ }
  }
  function readSpot() { try { var v = +localStorage.getItem(STORE_KEY); return v >= 3 && v < LAST ? v : 0; } catch (e) { return 0; } }

  /* ------------------------------------------------------------------ abertura do leitor */
  function openReader(startI, how) {
    R.root.hidden = false;
    layout();
    ST.open = true;
    startI = clamp(startI || 0, 0, LAST);
    if (!ST.single && startI > 0 && startI < LAST) startI = 2 * sOf(startI) - 1;
    ST.i = startI; ST.s = sOf(startI);
    ensureNear(ST.s);
    setStatic(ST.s, ST.s);
    ST.cam.x = ST.cam.tx = camFor(ST.i); ST.cam.track = null;
    buildTicks(); updateChrome(true);
    pose(now(), 0);
    if (!raf) raf = requestAnimationFrame(loop);
    if (how === 'handoff') {
      R.root.classList.add('is-chrome-off');
      ST.rock = reduced ? null : { t0: now() + 900, dur: 900, f: mono([[0, -7], [520, 2.2], [900, 0]]) };
      setTimeout(function () { R.root.classList.remove('is-chrome-off'); }, reduced ? 200 : 1900);
      setTimeout(function () { waitSettle(); }, reduced ? 200 : 1800);
      setTimeout(function () { if (!ST.interacted && ST.i === 0) showHint('Toque na capa para abrir', 0); }, reduced ? 600 : 3200);
      setTimeout(function () { var r = ST.resume; ST.resume = 0; if (r && !ST.interacted && ST.i === 0) go(r); }, reduced ? 300 : 2100);
    } else {
      waitSettle();
    }
  }

  /* ------------------------------------------------------------------ abertura (intro) */
  function initIntro() {
    var intro = $('#intro');
    if (!intro) return false;
    var cover = $('.ibook__cover', intro), refl = $('.ibook__refl', intro);
    // a capa do livro em pé é a mesma página p00
    load('p00').then(function () {
      var def = DEFS.p00 || placeholder('p00');
      var ctx = { d: D, where: 'intro', reduced: reduced, id: 'p00' };
      var html = '';
      try { html = def.html(D, ctx); } catch (e) { warn('capa', e); }
      var sec = '<section class="pg pg-p00 pg--R is-shown" aria-hidden="true">' + html + '</section>';
      cover.innerHTML = sec; if (refl) refl.innerHTML = sec;
    });
    var days = D.n ? D.n.days : 0;
    $$('[data-days]', intro).forEach(function (x) { x.textContent = days.toLocaleString('pt-BR'); });
    var nPhotos = D.picList ? D.picList.length : 23;
    $$('[data-photos]', intro).forEach(function (x) { x.textContent = nPhotos; });
    $$('[data-pages]', intro).forEach(function (x) { x.textContent = LAST - 1; });
    // presente de cliente: dedicatória, título e volta saem do config (o exemplo fica como está no HTML)
    var who = BK.who;
    if (BK.custom && who) {
      $$('[data-for]', intro).forEach(function (x) { x.textContent = 'Para ' + who.to.a + who.to.name; });
      document.title = 'Nosso livro — ' + ((D.couple && D.couple.names) || (who.from.name + ' & ' + who.to.name)) + ' | Love Cupido';
    }
    $$('[data-back]', intro).forEach(function (x) {
      if (BK.back === undefined) return;
      if (BK.back) x.setAttribute('href', BK.back); else { x.hidden = true; x.style.display = 'none'; }
    });
    // marcador da última leitura: "continuar" abre o livro e folheia direto até a página
    var spot = readSpot();
    if (spot) {
      var rb = el('button', 'intro__resume', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17l-5-3.6-5 3.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Continuar <b>· pág. ' + spot + '</b></span>');
      rb.setAttribute('data-open', ''); rb.dataset.resume = spot; rb.setAttribute('aria-label', 'Continuar a leitura da página ' + spot);
      intro.appendChild(rb);
    }
    // cena: luzes, estrelas, vaga-lumes gerados (posições fixas, sem aleatoriedade visível entre recargas)
    var rnd = seeded(1403);
    var lights = $('.lights', intro), stars = $('.stars', intro), ff = $('.ffly', intro);
    if (lights && !lights.children.length) {
      var hl = '';
      for (var j = 0; j < 18; j++) {
        var x = 4 + j * 5.3, y = 13.5 + Math.sin(j / 17 * Math.PI) * 5.5 + (j % 2) * .6;
        hl += '<i style="--x:' + x.toFixed(1) + '%;--y:' + y.toFixed(1) + '%;--on:' + (1.1 + j * .11).toFixed(2) + 's;--tw:' + (3.1 + rnd() * 2.1).toFixed(2) + 's"></i>';
      }
      lights.innerHTML = hl;
    }
    if (stars && !stars.children.length) {
      var hs = '';
      for (j = 0; j < 26; j++) hs += '<i style="--x:' + (rnd() * 100).toFixed(1) + '%;--y:' + (rnd() * 100).toFixed(1) + '%;--a:' + (.35 + rnd() * .6).toFixed(2) + ';--on:' + (1.66 + rnd() * .72 + j * .03).toFixed(2) + 's"></i>';
      stars.innerHTML = hs;
    }
    if (ff && !ff.children.length) {
      var hf = '';
      for (j = 0; j < 9; j++) hf += '<i style="--x:' + (8 + rnd() * 84).toFixed(1) + '%;--y:' + (55 + rnd() * 32).toFixed(1) + '%;--t:' + (7.4 + rnd() * 5.5).toFixed(1) + 's;--d:' + (-rnd() * 9).toFixed(1) + 's;--dx:' + (rnd() * 40 - 20).toFixed(0) + 'px;--dy:' + (-10 - rnd() * 30).toFixed(0) + 'px"></i>';
      ff.innerHTML = hf;
    }
    var stage = function (c, ms) { if (reduced) intro.classList.add(c); else setTimeout(function () { intro.classList.add(c); }, ms); };
    stage('is-s0', 400); stage('is-s1', 1200); stage('is-s2', 1800); stage('is-s3', 2600); stage('is-night', 3900);
    var started = false;
    var warm = function () { try { if (W.MusicBox) MusicBox.warm(); } catch (e) { /* nada */ } };
    var start = function (e) {
      if (started) return; started = true;
      var rs = e && e.currentTarget && +e.currentTarget.getAttribute('data-resume');
      if (rs) ST.resume = rs;
      try { if (ST.sound && W.MusicBox) MusicBox.play(); } catch (e) { /* nada */ }
      try { if (W.LCBookAudio && LCBookAudio.unlock) LCBookAudio.unlock(); } catch (e) { /* nada */ }
      handoff(intro);
    };
    $$('[data-open]', intro).forEach(function (b) { b.addEventListener('pointerdown', warm, { passive: true }); b.addEventListener('click', start); });
    return true;
  }
  function handoff(intro) {
    var book = $('.ibook', intro), from = book.getBoundingClientRect();
    openReader(0, 'handoff');
    var to = P[0].host.getBoundingClientRect();
    if (reduced || !from.width || !to.width) {
      R.root.style.opacity = '0'; R.root.style.transition = 'opacity .3s';
      requestAnimationFrame(function () { R.root.style.opacity = '1'; });
      intro.classList.add('is-out'); setTimeout(function () { intro.hidden = true; R.root.style.transition = ''; }, 400);
      return;
    }
    // o mesmo livro sobe até o centro do leitor (900 ms) e é trocado pelo livro 3D sem corte visível
    var ghost = el('div', 'ibook-ghost');
    ghost.innerHTML = $('.ibook__cover', intro).outerHTML;
    ghost.style.cssText = 'position:fixed;left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width + 'px;height:' + from.height + 'px;z-index:8;transform-origin:0 0;pointer-events:none';
    ghost.firstChild.style.cssText = 'position:absolute;inset:0';
    DOC.body.appendChild(ghost);
    R.cam.style.opacity = '0';
    R.root.style.opacity = '0';
    var sx = to.width / from.width, sy = to.height / from.height;
    var anim = ghost.animate([{ transform: 'none' }, { transform: 'translate(' + (to.left - from.left) + 'px,' + (to.top - from.top) + 'px) scale(' + sx + ',' + sy + ')' }],
      { duration: 900, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
    R.root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease', fill: 'forwards' });
    book.style.visibility = 'hidden';
    intro.classList.add('is-out');
    anim.onfinish = function () {
      R.root.style.opacity = ''; R.cam.style.opacity = '';
      requestAnimationFrame(function () { ghost.remove(); intro.hidden = true; });
    };
  }
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* ------------------------------------------------------------------ laboratório */
  function reloadModule(id) {
    var p = byId(id); if (!p) return;
    delete DEFS[id]; delete LOADS[id];
    $$('script[src*="js/book/' + id + '.js"],link[href*="css/book/' + id + '.css"]').forEach(function (x) { x.remove(); });
    VQ = '?v=' + Date.now();
    load(id).then(function () { if (!DEFS[id]) DEFS[id] = placeholder(id); remount(p); });
  }

  /* ------------------------------------------------------------------ partida */
  function boot() {
    buildReader();
    if (W.LCBookKit && W.LCBookKit.installDefs) W.LCBookKit.installDefs();
    var h = location.hash, m = /p=(\d+)/.exec(h) || /[?&]p=(\d+)/.exec(location.search);
    if (LAB) { openReader(LAB.start || (m ? +m[1] : 1)); R.root.classList.add('is-lab'); return; }
    if (m) { var intro = $('#intro'); if (intro) intro.hidden = true; openReader(+m[1]); return; }
    if (/abrir/.test(h)) { var it = $('#intro'); if (it) it.hidden = true; openReader(0); setTimeout(function () { go(1); }, 350); return; }
    if (!initIntro()) openReader(0);
    // pré-carrega a capa e a primeira dupla enquanto a abertura roda
    setTimeout(function () { ensureNear(0); }, 600);
  }

  W.LCBook = {
    define: define, placeholder: placeholder, sfx: sfx, go: go, next: next, prev: prev, unzoom: unzoom,
    get state() { return { i: ST.i, s: ST.s, single: ST.single, pw: ST.pw, ph: ST.ph, busy: !!(ST.flights.length || ST.drag || ST.pending), live: ST.liveList.map(function (p) { return p.id; }) }; },
    manifest: MAN, data: D, root: ROOT, _st: ST, _reload: reloadModule, _layout: function () { layout(); }
  };
  if (DOC.readyState === 'loading') DOC.addEventListener('DOMContentLoaded', boot); else boot();
})();
