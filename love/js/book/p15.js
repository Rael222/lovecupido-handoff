/* p15 · Verbetes só nossos — página de um dicionário velho (papel parch, duas colunas de verbetes miúdos como textura).
   Seis verbetes nossos (d.book.dictionary) estão impressos bem claros no meio. Arraste a lupa de latão: sob a lente o texto
   aparece ampliado e com tinta (camada copiada, escalada e recortada por clip-path circle que segue a lente). Parou a lupa
   400 ms em cima de um verbete: ele ganha um sublinhado de lápis vermelho e entra no contador "verbetes encontrados n/6". */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var COPY = {
    eyebrow: 'Capítulo XI · dicionário de bolso',
    hint: 'Arraste a lupa pelo dicionário',
    guide: ['casa', 'saudade'],
    fig: 'fig. 1 — nós, de toalha xadrez',
    count: function (n, t) { return 'verbetes encontrados <b>' + n + '/' + t + '</b>'; },
    all: 'achou todos. o próximo verbete a gente escreve junto.'
  };
  // posição de cada verbete (cqw, canto superior esquerdo) nas duas colunas
  var POS = [[10, 41], [53, 49], [10, 71], [53, 82], [10, 102], [53, 111]];
  var COL = { x0: 10, x1: 88, y0: 38, y1: 127 }, R = 16, ZOOM = 1.55, EW = 35, EH = 15;

  function entries(d) {
    return (d.book.dictionary || []).slice(0, 6).map(function (e, j) {
      return '<div class="x15-e" style="--x:' + POS[j][0] + 'cqw;--y:' + POS[j][1] + 'cqw" data-e="' + j + '">' +
        '<b>' + K.esc(e.word) + '</b> <i>' + K.esc(e.cls) + '</i> <span>' + K.esc(e.def) + '</span></div>';
    }).join('');
  }
  function sheet(d, cls) {
    // cabeço da página: palavras-guia + iniciais e "página" = mês e dia do começo (14/03 → 314)
    var cu = K.custom(), E = (d.book.dictionary || []).slice(0, 6), st = d.start;
    var g = cu && E.length ? [String(E[0].word).toLowerCase(), String(E[E.length - 1].word).toLowerCase()] : COPY.guide;
    var pg = (st.getMonth() + 1) + ('0' + st.getDate()).slice(-2);
    return '<div class="x15-sheet ' + cls + '" aria-hidden="true"><i class="x15-col x15-col--a"></i><i class="x15-col x15-col--b"></i>' +
      '<p class="x15-guide"><span>' + K.esc(g[0]) + '</span><span>' + K.ini().join(' &amp; ') + ' · ' + pg + '</span><span>' + K.esc(g[1]) + '</span></p>' + entries(d) +
      '<figure class="x15-fig">' + K.photo(K.slots(['piquenique']).piquenique, { cls: 'x15-fig__ph', alt: '' }) + '<figcaption>' + (cu ? 'fig. 1 — nós dois' : COPY.fig) + '</figcaption></figure></div>';
  }

  LCBook.define('p15', {
    title: 'Verbetes só nossos',
    paper: 'parch',
    html: function (d, ctx) {
      var n = Math.min(6, (d.book.dictionary || []).length), h = '';
      h += '<i class="x15-ring" aria-hidden="true"></i>';
      h += K.head({ eyebrow: K.chap(ctx, 'dicionário de bolso') || COPY.eyebrow, title: 'Verbetes só nossos', cls: 'x15-head' });
      h += K.hint(COPY.hint, 2000).replace('k-hint', 'k-hint x15-hint');
      h += '<div class="x15-dict">' + sheet(d, 'x15-base') + '<div class="x15-magwrap">' + sheet(d, 'x15-mag') + '</div></div>';
      h += '<p class="x15-count" aria-live="polite">' + COPY.count(0, n) + '</p>';
      h += '<p class="x15-all k-hand" aria-live="polite"></p>';
      h += '<div class="x15-lensbox"><div class="x15-slide k-in" style="--d:600ms"><button class="x15-lens" data-nodrag aria-label="Lupa: arraste sobre o dicionário. Enter leva a lupa ao próximo verbete">' +
        '<i class="x15-handle"></i><i class="x15-glass"></i><i class="x15-glint"></i>' + K.sheen({ every: 6.5, delay: 2200 }) + '</button></div></div>';
      // texto acessível com os verbetes (a página visual é decorativa)
      h += '<ul class="x15-sr">' + (d.book.dictionary || []).slice(0, 6).map(function (e) { return '<li>' + K.esc(e.word) + ', ' + K.esc(e.cls) + ': ' + K.esc(e.def) + '</li>'; }).join('') + '</ul>';
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x15-rm');
      var S = ctx.store; if (!S.found) S.found = [];
      if (!S.lens) S.lens = { x: 68, y: 104.5 };
      place(el, S.lens.x, S.lens.y);
      mark(el, ctx, false);
    },
    enter: function (el, ctx) {
      var S = ctx.store, lens = el.querySelector('.x15-lens'), drag = null, still = 0, last = -1, wasIn = -1;
      var W = function () { return el.offsetWidth || 1; };
      function hit(x, y) {   // índice do verbete sob o centro da lente (cqw)
        for (var j = 0; j < POS.length; j++) { var p = POS[j]; if (x > p[0] - 3 && x < p[0] + EW + 3 && y > p[1] - 3 && y < p[1] + EH + 3) return j; }
        return -1;
      }
      function check() {
        var j = hit(S.lens.x, S.lens.y);
        if (j >= 0 && S.found.indexOf(j) < 0) {
          S.found.push(j); mark(el, ctx, true, j);
          ctx.sfx('pencil');
          if (S.found.length === Math.min(6, (ctx.d.book.dictionary || []).length)) {
            ctx.later(function () {
              ctx.sfx('success');
              var a = el.querySelector('.x15-all'), q = K.pos(a, el);
              K.burst(el, q.cx, q.cy, { n: 12, spread: W() * .16, ctx: ctx });
            }, 500);
          }
        }
      }
      ctx.on(lens, 'pointerdown', function (e) {
        drag = { gx: e.offsetX, gy: e.offsetY, id: e.pointerId };
        try { lens.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
        ctx.lock(true); el.classList.add('x15-drag'); ctx.sfx('tap', { gain: .4 });
      });
      ctx.on(lens, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var k = 100 / W();
        place(el, S.lens.x + (e.offsetX - drag.gx) * k, S.lens.y + (e.offsetY - drag.gy) * k, S);
        still = ctx.t;
      });
      function up(e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        drag = null; ctx.lock(false); el.classList.remove('x15-drag');
      }
      ctx.on(lens, 'pointerup', up); ctx.on(lens, 'pointercancel', up); ctx.on(lens, 'lostpointercapture', up);
      // parou 400 ms em cima de um verbete? marca
      ctx.every(function () {
        var j = hit(S.lens.x, S.lens.y);
        if (j !== wasIn) { wasIn = j; last = ctx.t; }
        if (j >= 0 && ctx.t - Math.max(last, still) >= 400) check();
      }, 100);
      // teclado / leitor de tela: leva a lupa ao próximo verbete ainda não achado
      ctx.on(lens, 'click', function (e) {
        if (e.detail !== 0) return;
        var all = POS.map(function (p, j) { return j; }).filter(function (j) { return S.found.indexOf(j) < 0; });
        var j = all.length ? all[0] : 0;
        place(el, POS[j][0] + EW / 2, POS[j][1] + EH / 2, S); still = ctx.t - 400; last = still;
      });
    },
    leave: function (el) { el.classList.remove('x15-drag'); }
  });

  function place(el, x, y, S) {
    x = Math.max(COL.x0 + 2, Math.min(COL.x1 - 2, x)); y = Math.max(COL.y0, Math.min(COL.y1 + 2, y));
    if (S) { S.lens.x = x; S.lens.y = y; }
    var box = el.querySelector('.x15-lensbox'), mag = el.querySelector('.x15-magwrap');
    box.style.setProperty('--lx', x.toFixed(2) + 'cqw'); box.style.setProperty('--ly', y.toFixed(2) + 'cqw');
    mag.style.setProperty('--lx', x.toFixed(2) + 'cqw'); mag.style.setProperty('--ly', y.toFixed(2) + 'cqw');
  }
  function mark(el, ctx, anim, j) {
    var S = ctx.store, n = Math.min(6, (ctx.d.book.dictionary || []).length);
    el.querySelectorAll('.x15-e').forEach(function (e) {
      var k = +e.getAttribute('data-e'), on = S.found.indexOf(k) >= 0;
      e.classList.toggle('is-found', on);
      if (anim && k === j) { e.classList.remove('is-new'); void e.offsetWidth; e.classList.add('is-new'); }
    });
    var c = el.querySelector('.x15-count'); c.innerHTML = COPY.count(S.found.length, n);
    if (anim) { c.classList.remove('is-on'); void c.offsetWidth; c.classList.add('is-on'); }
    var a = el.querySelector('.x15-all');
    if (S.found.length >= n) { a.textContent = COPY.all; el.classList.add('x15-done'); }
  }
})();
