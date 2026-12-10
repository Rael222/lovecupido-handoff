/* p07 · Cap. V "Onde a gente floresce" (dupla, lado esquerdo) — jardim no alto, de frente pra baía.
   A pintura continua em p08 (assets/book/p07-jardim.jpg | p08-jardim.jpg, uma cena larga cortada ao meio).
   Toque no botão de rosa do canteiro: ele abre (pétalas em três camadas, 900 ms), sininho, e sete botõezinhos
   acendem pelo caminho em direção à página da direita, onde estão as sete flores. Guarda `bloomed`. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var BUD = { x: 66, y: 80 };   // botão pintado no canteiro (cqw)
  var TRAIL = [[30, 133], [42, 130.5], [54, 131.5], [66, 129.5], [77, 125.5], [86, 119], [93.5, 111.5]];
  var NOTE = 'a primeira de muitas';
  var PETAL = 'M0 0C-15-9-17-33 0-43C17-33 15-9 0 0Z';
  var G1 = K.def('p07-pet', '<radialGradient id="p07-pet" cx=".5" cy=".95" r="1"><stop offset="0" stop-color="#7A1734"/><stop offset=".55" stop-color="#C2405F"/><stop offset="1" stop-color="#F2A6B4"/></radialGradient>');
  var G2 = K.def('p07-pet2', '<radialGradient id="p07-pet2" cx=".5" cy=".95" r="1"><stop offset="0" stop-color="#5C0E24"/><stop offset=".6" stop-color="#A52A4C"/><stop offset="1" stop-color="#E77F97"/></radialGradient>');

  function ring(n, rot, sc, fill, cls) {
    var h = '<g class="' + cls + '">';
    for (var j = 0; j < n; j++) h += '<path d="' + PETAL + '" fill="' + fill + '" transform="rotate(' + (rot + j * 360 / n).toFixed(1) + ') scale(' + sc + ')"/>';
    return h + '</g>';
  }
  var ROSE = '<svg viewBox="-50 -50 100 100" aria-hidden="true">' +
    ring(6, 0, 1, G1, 'x7-l x7-l1') + ring(5, 36, .78, G1, 'x7-l x7-l2') + ring(4, 18, .56, G2, 'x7-l x7-l3') +
    '<g class="x7-l x7-l4"><circle r="9" fill="#7A1734"/><path d="M-5 1c0-5 8-6 9-1s-5 7-8 4 1-6 4-5" fill="none" stroke="#F2A6B4" stroke-width="1.6" stroke-linecap="round"/></g></svg>';
  var MINI = '<svg viewBox="0 0 20 28" aria-hidden="true"><path d="M10 27V15" stroke="#5E7A4A" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M10 4c5 3 6 9 0 13C4 13 5 7 10 4z" fill="#D9607A"/><path d="M10 17c-3-1-5-3-5-6 3 1 4 3 5 6zM10 17c3-1 5-3 5-6-3 1-4 3-5 6z" fill="#6E8F55"/></svg>';
  // trepadeira de tinta dourada em volta do título (desenhada traço a traço)
  var VINE = '<svg class="x7-vine k-draw" viewBox="0 0 300 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">' +
    '<path d="M150 46C120 50 98 34 74 40S38 58 14 44"/><path d="M150 46c30 4 52-12 76-6s36 18 60 4"/>' +
    '<path d="M92 38c-4-8 0-14 8-15-1 8-3 12-8 15z"/><path d="M58 47c-8-2-11-8-8-15 6 4 8 9 8 15z"/><path d="M30 50c-6 2-12 0-14-6 7-1 11 1 14 6z"/>' +
    '<path d="M208 38c4-8 0-14-8-15 1 8 3 12 8 15z"/><path d="M242 47c8-2 11-8 8-15-6 4-8 9-8 15z"/><path d="M270 50c6 2 12 0 14-6-7-1-11 1-14 6z"/>' +
    '<path d="M14 44c-6-4-6-11 0-13 5 1 5 6 1 8"/><path d="M286 44c6-4 6-11 0-13-5 1-5 6-1 8"/>' +
    '<path d="M150 46c-3-6-9-6-9-1 0 4 9 8 9 8s9-4 9-8c0-5-6-5-9 1z" stroke-width="1.1"/></g></svg>';

  LCBook.define('p07', {
    title: 'Onde a gente floresce',
    paper: 'art',
    html: function (d, ctx) {
      var trail = TRAIL.map(function (p, j) {
        return '<span class="x7-bud" style="left:' + (p[0] - 2.2) + 'cqw;top:' + (p[1] - 6) + 'cqw;--j:' + j + '">' + MINI + '</span>';
      }).join('');
      var fl = [[12, 70, 0], [30, 92, 1.8], [8, 108, 3.4], [44, 64, 5.1], [86, 74, 2.6], [24, 118, 4.4]].map(function (f) {
        return '<i style="left:' + f[0] + 'cqw;top:' + f[1] + 'cqw;--w:-' + f[2] + 's"></i>';
      }).join('');
      return '' +
        K.art(d.book.art.quarto.replace('quarto-noite.jpg', 'p07-jardim.jpg'), {}) +
        '<div class="x7-sky" aria-hidden="true"></div>' +
        '<div class="x7-ff" aria-hidden="true">' + fl + '</div>' +
        K.head({ eyebrow: K.chap(ctx) || 'Capítulo V', title: 'Onde a gente floresce', sub: 'plantado em ' + d.fmt.dm(d.start) + ', regado todo dia', cls: 'x7-head', d0: 80 }) +
        VINE +
        '<div class="x7-trail" aria-hidden="true">' + trail + '</div>' +
        '<div class="x7-rose" style="left:' + (BUD.x - 13) + 'cqw;top:' + (BUD.y - 13) + 'cqw" aria-hidden="true">' + ROSE + '</div>' +
        '<button class="k-hot x7-tap" style="--x:' + BUD.x + 'cqw;--y:' + (BUD.y + 2) + 'cqw;--s:22cqw" aria-label="Tocar no botão de rosa para ele abrir"></button>' +
        '<p class="x7-note k-hand" aria-live="polite"></p>' +
        '<div class="x7-hint">' + K.hint('Toque no botão de rosa para ele abrir', 2400) + '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x7-rm');
      K.draw(el.querySelector('.x7-vine'), { start: 200, stagger: 110, min: 120, max: 520 });
      if (ctx.store.bloomed) {
        el.classList.add('is-bloom', 'x7-now');
        el.querySelector('.x7-tap').classList.add('is-used');
        el.querySelector('.x7-note').textContent = NOTE;
        void el.offsetWidth; el.classList.remove('x7-now');
      }
    },
    enter: function (el, ctx) {
      var tap = el.querySelector('.x7-tap'), note = el.querySelector('.x7-note'), rose = el.querySelector('.x7-rose');
      var replay = function (n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
      ctx.on(tap, 'click', function () {
        var w = el.offsetWidth / 100;
        if (el.classList.contains('is-bloom')) {      // de novo: a rosa balança e solta corações
          replay(rose, 'is-wig'); ctx.sfx('sparkle');
          K.burst(el, BUD.x * w, BUD.y * w, { n: 8, spread: w * 12, ctx: ctx });
          return;
        }
        ctx.store.bloomed = true;
        tap.classList.add('is-used');
        el.classList.add('is-bloom');
        ctx.sfx('pop');
        ctx.later(function () { ctx.sfx('chime'); K.burst(el, BUD.x * w, BUD.y * w, { n: 12, spread: w * 16, ctx: ctx }); }, ctx.reduced ? 0 : 650);
        ctx.later(function () { note.textContent = NOTE; replay(note, 'is-on'); }, ctx.reduced ? 0 : 1000);
        ctx.later(function () { ctx.sfx('sparkle'); }, ctx.reduced ? 0 : 1150);
      });
    },
    leave: function (el, ctx) {
      el.querySelector('.x7-rose').classList.remove('is-wig');
      if (ctx.store.bloomed) el.querySelector('.x7-note').textContent = NOTE;
    }
  });
})();
