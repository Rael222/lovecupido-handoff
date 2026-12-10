/* p09 · Cap. VI "Colcha de retalhos" — colagem dos primeiros meses num papel kraft costurado.
   Seis fotos (festa, café, praia, ladeira, pizza, piquenique) + bilhete da festa, flor prensada e um recado.
   Entrada: cada pedaço chega voando de fora da página (300 + 220·i ms) e a fita "estala" 120 ms depois.
   Toque num dos dois passarinhos de papel (ou em "Montar de novo"): eles atravessam a colagem, os pedaços saem
   pelas bordas e voltam num novo arranjo (3 arranjos, em ciclo). Guarda `layout`. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var PH = [['festa', 'o guaraná'], ['cafe', 'o primeiro café'], ['praia', 'o chapelão'], ['ladeira', 'ladeira acima'], ['pizza', 'o pedido'], ['piquenique', 'sem celular']];
  // posição de cada pedaço dentro do quadro (cqw): x, y, rotação, escala — fotos 0–5, bilhete 6, flor 7, recado 8
  var LAYOUTS = [
    [[1, 2, -5, 1], [30, 0, 3, 1], [58, 3, -3, 1], [3, 45, 4, 1], [31, 42, -3, 1], [58, 46, 5, 1], [52, 36, 9, 1], [0, 34, -24, 1], [27, 80, -2, 1]],
    [[5, 6, 6, 1], [50, 1, -6, 1], [25, 28, -3, 1], [57, 40, 7, 1], [1, 49, -7, 1], [32, 53, 2, 1], [56, 77, -5, 1], [72, 22, 24, 1], [2, 38, -7, 1]],
    [[0, 1, -8, 1], [59, 0, 8, 1], [0, 49, 6, 1], [59, 48, -5, 1], [27, 18, 0, 1.16], [30, 55, 3, .92], [3, 41, -12, 1], [72, 38, 16, 1], [29, 2, -3, 1]]
  ];
  var BIRD = '<svg viewBox="0 0 60 40" aria-hidden="true"><g stroke="#5B2A4A" stroke-width=".8" stroke-linejoin="round">' +
    '<path class="x9-wb" d="M24 20L40 2 36 22z" fill="#E9CFC0"/><path d="M4 22l20-2 12 2 14-6 6 2-8 4-8 10-20-2z" fill="#FBF3E8"/>' +
    '<path d="M24 20l12 2-4 10z" fill="#D9A3A0"/><path class="x9-wf" d="M24 20L28 0l8 22z" fill="#F4E2CF"/><circle cx="49" cy="18" r=".9" fill="#5B2A4A" stroke="none"/></g></svg>';
  var FLOWER = '<svg viewBox="0 0 40 56" aria-hidden="true"><path d="M20 55C19 42 21 30 20 18" stroke="#7C8A5A" stroke-width="1.4" fill="none"/>' +
    '<path d="M20 40c-6-1-10-5-10-10 6 1 9 5 10 10zM20 33c5-2 8-6 8-10-5 1-7 5-8 10z" fill="#9AA77A" opacity=".85"/>' +
    '<g fill="#C77A8E" opacity=".9"><ellipse cx="20" cy="9" rx="4" ry="7"/><ellipse cx="20" cy="9" rx="4" ry="7" transform="rotate(72 20 16)"/><ellipse cx="20" cy="9" rx="4" ry="7" transform="rotate(144 20 16)"/>' +
    '<ellipse cx="20" cy="9" rx="4" ry="7" transform="rotate(216 20 16)"/><ellipse cx="20" cy="9" rx="4" ry="7" transform="rotate(288 20 16)"/></g><circle cx="20" cy="16" r="3" fill="#E7C27A"/></svg>';

  function torn(seed) {    // borda rasgada do kraft (polígono irregular, determinístico)
    var s = seed, r = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }, pts = [], j;
    for (j = 0; j <= 20; j++) pts.push((j * 5) + '% ' + (r() * 1.6).toFixed(2) + '%');
    for (j = 0; j <= 20; j++) pts.push((100 - r() * 1.2).toFixed(2) + '% ' + (j * 5) + '%');
    for (j = 20; j >= 0; j--) pts.push((j * 5) + '% ' + (100 - r() * 1.6).toFixed(2) + '%');
    for (j = 20; j >= 0; j--) pts.push((r() * 1.2).toFixed(2) + '% ' + (j * 5) + '%');
    return 'polygon(' + pts.join(',') + ')';
  }
  function vars(L, j) {
    var p = L[j], ox = p[0] < 24 ? -110 : p[0] > 48 ? 110 : (j % 2 ? -110 : 110), oy = p[1] - 30;
    return '--x:' + p[0] + 'cqw;--y:' + p[1] + 'cqw;--r:' + p[2] + 'deg;--s:' + p[3] + ';--ox:' + ox + 'cqw;--oy:' + oy + 'cqw;--k:' + j;
  }
  function apply(el, n) {
    var L = LAYOUTS[n];
    el.querySelectorAll('.x9-pc').forEach(function (pc, j) { pc.setAttribute('style', vars(L, j)); });
  }

  LCBook.define('p09', {
    title: 'Colcha de retalhos',
    paper: 'parch',
    html: function (d, ctx) {
      var L = LAYOUTS[0], cu = K.custom(), P = K.slots(PH.map(function (p) { return p[0]; }));
      var pcs = PH.map(function (p, j) {
        var pic = P[p[0]];
        return '<figure class="x9-pc x9-pola" style="' + vars(L, j) + '">' + K.photo(pic, { cls: 'x9-ph' }) +
          '<figcaption>' + (cu ? K.esc(pic.label) : p[1]) + '<small>' + d.fmt.short(pic.dt) + '</small></figcaption>' +
          '<i class="k-tape' + (j % 3 === 0 ? ' k-tape--gold' : j % 3 === 1 ? ' k-tape--sage' : ' k-tape--plum') + ' x9-tape" style="--r:' + (j % 2 ? 6 : -5) + 'deg"></i></figure>';
      }).join('');
      return '' +
        K.head({ eyebrow: K.chap(ctx) || 'Capítulo VI', title: 'Colcha de retalhos', hint: 'Toque nos passarinhos para refazer a colagem', cls: 'x9-head', d0: 80 }).replace('k-hint k-in" style="--d:380ms"', 'k-hint k-in" style="--d:2600ms"') +
        '<div class="x9-board" style="--torn:' + torn(1403) + '">' +
          '<svg class="x9-thread" viewBox="0 0 86 90" preserveAspectRatio="none" aria-hidden="true"><path d="M4 30C20 26 30 40 44 38S70 26 82 34M8 70c14-6 24 4 38 0s24-8 34-2"/></svg>' +
          pcs +
          '<div class="x9-pc x9-tk" style="' + vars(L, 6) + '"><div class="k-ticket">' + (cu ? '<b>O primeiro oi</b><span>' + K.esc(d.book.short(d.book.city.name, 16)) : '<b>Festa da Carol</b><span>Rio Vermelho') + ' · ' + d.fmt.short(d.start) + '</span><em>nº 0001</em></div></div>' +
          '<div class="x9-pc x9-fl" style="' + vars(L, 7) + '">' + FLOWER + '<i class="k-tape k-tape--sage x9-tape" style="--r:-30deg;--y:40%;--w:9cqw"></i></div>' +
          '<div class="x9-pc x9-nt" style="' + vars(L, 8) + '"><p class="k-hand">' + (cu ? '1º capítulo: aprovado,<br>com louvor e <s>pouco</s> muito amor' : '1º ano: aprovado,<br>com louvor e <s>pouco</s> muito guaraná') + '</p></div>' +
          '<button class="x9-bird x9-bird--a" aria-label="Tocar no passarinho para refazer a colagem">' + BIRD + '</button>' +
          '<button class="x9-bird x9-bird--b" aria-label="Tocar no passarinho para refazer a colagem">' + BIRD + '</button>' +
        '</div>' +
        '<div class="x9-foot k-in k-in--fade" style="--d:2400ms"><button class="k-btn k-btn--ghost x9-again" aria-label="Montar a colagem de novo">Montar de novo</button></div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x9-rm');
      if (ctx.store.layout) apply(el, ctx.store.layout);
    },
    enter: function (el, ctx) {
      var R = ctx.reduced, busy = false;
      // fita estalando nas primeiras visitas da entrada
      if (!R) [0, 1, 2, 3, 4, 5].forEach(function (j) { ctx.later(function () { ctx.sfx('paper', { vol: .35 }); }, 420 + 220 * j); });
      function redo() {
        if (busy) return; busy = true;
        var n = ((ctx.store.layout || 0) + 1) % LAYOUTS.length;
        ctx.store.layout = n;
        el.classList.add('x9-man', 'x9-fly'); ctx.sfx('whoosh');
        ctx.later(function () { el.classList.add('x9-out'); ctx.sfx('shuffle'); }, R ? 0 : 250);
        ctx.later(function () {
          el.classList.add('x9-now'); apply(el, n); void el.offsetWidth; el.classList.remove('x9-now');
          el.classList.remove('x9-out');
        }, R ? 0 : 900);
        ctx.later(function () { ctx.sfx('paper'); }, R ? 0 : 1400);
        ctx.later(function () { el.classList.remove('x9-fly'); busy = false; }, R ? 0 : 1900);
      }
      ctx.on(el, 'click', function (e) {
        var b = e.target.closest && e.target.closest('.x9-bird, .x9-again');
        if (b && el.contains(b)) redo();
      });
    },
    leave: function (el, ctx) {
      el.classList.remove('x9-fly', 'x9-out', 'x9-man');
      apply(el, ctx.store.layout || 0);
    }
  });
})();
