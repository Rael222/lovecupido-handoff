/* p30 · Pra onde a gente vai — uma placa de madeira na estradinha de terra que desce pro mar.
   Quatro setas = d.book.nextPlaces (nome + distância de Salvador) e uma seta tracejada "novo destino".
   Tocar numa seta: ela balança no prego (1,2 s amortecido) e um cartão-postal sobe com a nota, quando e quanto falta.
   "novo destino" vira uma placa escrita à mão: "a gente decide junto".
   Entrada: setas encaixam de cima pra baixo 400 + 150·i com um tremido, cartão 1500, dica 2400. Estado: ctx.store.idx, ctx.store.novo. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var HOME = { lat: -12.97, lng: -38.5 };
  // coordenadas dos destinos (só para a distância) e o código do carimbo
  var GEO = {
    'Islândia': { lat: 64.15, lng: -21.94, code: 'REY', tint: ['#3D5E7A', '#7FB0A6'] },
    'Lisboa': { lat: 38.72, lng: -9.14, code: 'LIS', tint: ['#C9784A', '#F2C77E'] },
    'Fernando de Noronha': { lat: -3.85, lng: -32.42, code: 'FEN', tint: ['#2F7A86', '#9FD3C7'] },
    'Buenos Aires': { lat: -34.6, lng: -58.38, code: 'EZE', tint: ['#6B4A8A', '#E3A6B4'] }
  };
  var NOVO = { name: 'Um lugar novo', note: 'a gente decide junto, com um mapa aberto no chão da sala', when: 'sem pressa' };
  var SHORT = { 'Fernando de Noronha': 'Noronha' };
  function km(a, b) {
    var R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) * Math.sin(dg / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(h)) / 10) * 10;
  }
  // presente de cliente: sai da cidade do primeiro encontro; coordenadas pela lista do adaptador (sem km se não achar)
  var TINTS = [['#3D5E7A', '#7FB0A6'], ['#C9784A', '#F2C77E'], ['#2F7A86', '#9FD3C7'], ['#6B4A8A', '#E3A6B4']];
  var list = function (d) { var L = d.book.nextPlaces || []; return d.book.custom ? L.slice(0, SLOTS.length) : L; };
  function home(d) {
    var c = d.book.city;
    return d.book.custom && c && (c.lat || c.lng) ? { lat: c.lat, lng: c.lng } : HOME;
  }
  function homeCode(d) { return d.book.custom ? d.book.code((d.book.city || {}).name || '') : 'SSA'; }
  function shortName(d, name) {
    if (!d.book.custom) return SHORT[name] || name;
    var w = String(name).trim().split(/\s+/);
    return name.length > 13 && w.length > 1 ? w[w.length - 1] : name;
  }
  function geo(d, p, i) {
    var g = GEO[p.name];
    if (!d.book.custom) return g || { lat: 0, lng: 0, code: p.name.slice(0, 3).toUpperCase(), tint: ['#8E2846', '#E7C27A'] };
    var h = g || (d.book.geo ? d.book.geo(p.name) : null);
    return { lat: h ? h.lat : null, lng: h ? h.lng : null, code: (h && h.code) || d.book.code(p.name), tint: TINTS[i % TINTS.length], none: !h };
  }
  function info(d, i) {
    var L = list(d);
    if (i === 'new' || i == null || !L[i]) {
      if (i === 'new') return { name: NOVO.name, note: NOVO.note, when: NOVO.when, dist: 'distância: tanto faz', code: '?', tint: ['#8E2846', '#E7C27A'], of: 'extra' };
      i = 0;
    }
    var p = L[i], g = geo(d, p, i);
    if (g.none) return { name: p.name, note: p.note || '', when: p.when || 'em breve', dist: 'logo ali, no mapa', code: g.code, tint: g.tint, of: (i + 1) + ' de ' + L.length, km: null };
    var k = km(home(d), g);
    return { name: p.name, note: d.book.custom ? p.note || '' : p.note, when: d.book.custom ? p.when || 'em breve' : p.when, dist: 'a ' + d.fmt.nf(k) + ' km daqui', code: g.code, tint: g.tint, of: (i + 1) + ' de ' + L.length, km: k };
  }
  // placa: lado (r = aponta pra direita), y em cqw, largura, inclinação
  var SLOTS = [{ s: 'r', y: 34, w: 44, r: -3 }, { s: 'l', y: 45.5, w: 42, r: 2.5 }, { s: 'r', y: 57, w: 46, r: 1.5 }, { s: 'l', y: 68.5, w: 40, r: -2 }];

  LCBook.define('p30', {
    title: 'Pra onde a gente vai',
    paper: 'art',
    html: function (d) {
      var L = list(d), c = info(d, 0), from = d.book.custom ? K.esc((d.book.city || {}).name || '') : 'Salvador';
      var signs = L.map(function (p, i) {
        var s = SLOTS[i % SLOTS.length], g = info(d, i);
        return '<button class="x30-sign x30-sign--' + s.s + ' k-in" data-i="' + i + '" style="--y:' + s.y + 'cqw;--w:' + s.w + 'cqw;--r:' + s.r + 'deg;--d:' + (400 + 150 * i) + 'ms" aria-label="Ver ' + K.esc(p.name) + ', ' + K.esc(p.when) + '">' +
          '<span class="x30-board"><b>' + K.esc(shortName(d, p.name)) + '</b><small>' + (g.km == null ? '' : d.fmt.nf(g.km) + ' km') + '</small></span><i class="x30-nail"></i></button>';
      }).join('');
      return '' +
        K.art(d.book.art.estrada, { kb: true, pos: '50% 60%' }) +
        '<div class="x30-sun" aria-hidden="true"></div>' +
        '<svg class="x30-birds" viewBox="0 0 40 16" aria-hidden="true"><path class="x30-b1" d="M2 8q3-3 6 0q3-3 6 0"/><path class="x30-b2" d="M22 4q2.4-2.4 4.8 0q2.4-2.4 4.8 0"/></svg>' +
        K.head({ eyebrow: 'Próximos destinos', title: 'Pra onde a gente vai', cls: 'x30-head' }).replace('</header>', K.hint('Toque numa placa', 2400) + '</header>') +
        '<div class="x30-post" aria-hidden="true"><i class="x30-flag"></i><svg class="x30-top" viewBox="0 0 24 24"><use href="#k-heart"/></svg></div>' +
        (from ? '<p class="x30-from k-hand k-in" style="--d:300ms">saindo de ' + from + '</p>' : '') +
        signs +
        '<button class="x30-sign x30-sign--r x30-new k-in" data-i="new" style="--y:80cqw;--w:38cqw;--r:-1.5deg;--d:' + (400 + 150 * L.length) + 'ms" aria-label="Novo destino: a gente decide junto">' +
          '<span class="x30-board"><b>+ novo destino</b><em class="k-hand">a gente decide junto</em></span><i class="x30-nail"></i></button>' +
        // cartão-postal
        '<div class="x30-card k-in" style="--d:1500ms" aria-live="polite">' +
          '<p class="x30-k">Cartão-postal · <span class="x30-route">' + K.esc(homeCode(d)) + ' → ' + K.esc(c.code) + '</span></p>' +
          '<h3 class="x30-name">' + K.esc(c.name) + '</h3>' +
          '<p class="x30-note k-hand">' + K.esc(c.note) + '</p>' +
          '<p class="x30-meta"><span class="x30-when">quando: ' + K.esc(c.when) + '</span><span class="x30-dist">' + c.dist + '</span></p>' +
          '<div class="x30-stamp" style="--t1:' + c.tint[0] + ';--t2:' + c.tint[1] + '"><div><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg><b>' + K.esc(c.when) + '</b></div></div>' +
          '<div class="x30-mark" aria-hidden="true"><i></i><b class="x30-code">' + K.esc(c.code) + '</b></div>' +
          '<span class="x30-nav"><button class="x30-prev" aria-label="Destino anterior"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5L4 6l3.5 3.5"/></svg></button>' +
          '<b class="x30-of">' + c.of + '</b>' +
          '<button class="x30-next" aria-label="Próximo destino"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg></button></span>' +
        '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x30-red');
      if (ctx.store.novo) el.querySelector('.x30-new').classList.add('is-done');
      fill(el, ctx.d, ctx.store.idx == null ? 0 : ctx.store.idx);
    },
    enter: function (el, ctx) {
      var d = ctx.d, n = list(d).length, cardEl = el.querySelector('.x30-card'), tok = 0;
      var cur = function () { return ctx.store.idx == null ? 0 : ctx.store.idx; };
      function swing(btn) {
        btn.classList.remove('is-swing'); void btn.offsetWidth; btn.classList.add('is-swing');
      }
      function show(i, btn) {
        ctx.store.idx = i;
        if (btn) swing(btn);
        var all = el.querySelectorAll('.x30-sign');
        for (var j = 0; j < all.length; j++) all[j].classList.toggle('is-on', all[j].getAttribute('data-i') === String(i));
        cardEl.classList.add('is-out');
        var my = ++tok;
        ctx.later(function () {
          if (my !== tok) return;
          fill(el, d, i); cardEl.classList.remove('is-out'); ctx.sfx('paper');
        }, ctx.reduced ? 0 : 280);
      }
      ctx.on(el, 'click', function (e) {
        var t = e.target, s = t.closest && t.closest('.x30-sign');
        if (s) {
          var i = s.getAttribute('data-i');
          ctx.sfx('tap');
          if (i === 'new') {
            if (!ctx.store.novo) {
              ctx.store.novo = true; s.classList.add('is-done');
              ctx.later(function () { ctx.sfx('pencil'); var q = K.pos(s, el); K.burst(el, q.cx, q.cy, { n: 10, kind: 'spark', spread: el.offsetWidth * .12, ctx: ctx }); }, 200);
            }
            show('new', s);
          } else show(+i, s);
          return;
        }
        if (t.closest('.x30-prev') || t.closest('.x30-next')) {
          var c = cur(), k = c === 'new' ? n : c;
          k = (k + (t.closest('.x30-prev') ? -1 : 1) + n) % n;
          ctx.sfx('tap');
          show(k, el.querySelector('.x30-sign[data-i="' + k + '"]'));
        }
      });
    },
    leave: function (el, ctx) {
      var all = el.querySelectorAll('.x30-sign.is-swing');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('is-swing');
      el.querySelector('.x30-card').classList.remove('is-out');
      fill(el, ctx.d, ctx.store.idx == null ? 0 : ctx.store.idx);
    }
  });

  function fill(el, d, i) {
    var c = info(d, i), q = function (s) { return el.querySelector(s); };
    q('.x30-name').textContent = c.name; q('.x30-note').textContent = c.note; q('.x30-when').textContent = 'quando: ' + c.when;
    q('.x30-dist').textContent = c.dist; q('.x30-route').textContent = homeCode(d) + ' → ' + c.code; q('.x30-code').textContent = c.code; q('.x30-of').textContent = c.of;
    q('.x30-stamp b').textContent = c.when;
    var st = q('.x30-stamp'); st.style.setProperty('--t1', c.tint[0]); st.style.setProperty('--t2', c.tint[1]);
    q('.x30-card').classList.toggle('is-new', i === 'new');
    var all = el.querySelectorAll('.x30-sign');
    for (var j = 0; j < all.length; j++) all[j].classList.toggle('is-on', all[j].getAttribute('data-i') === String(i));
  }
})();
