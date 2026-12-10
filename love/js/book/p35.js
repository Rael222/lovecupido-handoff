/* p35 · Natal de bermuda (esq.) — a sala de Salvador numa noite de dezembro: janela aberta pro mar, varal de luzinhas, uma arvorezinha no vaso.
   Tocar na estrela: as luzes sobem pela árvore, de baixo pra cima (50 ms cada, sparkle) e a estrela acende.
   Tocar no presente: a tampa pula e um cartão se abre com d.christmas.gifts[0] ("Para Léo · De Bia"); tocar no cartão fecha.
   Entrada: pisca-pisca acende 0–1200, presente cai 700, dica 2400. Ambiente: luzinhas, brilho do mar, poeira dourada. Estado: ctx.store.lit. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var STAR = { x: 57.6, y: 74.4 };
  var GARLAND = [[8.6, 45.9], [21.9, 32.6], [25.2, 36.1], [33.3, 36.3], [41.5, 37.7], [50.6, 37.4], [58.8, 34.8], [68.5, 38.1], [78.5, 34.4], [95.8, 37.7]];
  var COLORS = ['#FFD27A', '#FF8FA3', '#FFF1C9', '#9FE0D0'];
  // luzes na árvore: fileiras de baixo pra cima, cone com ápice em (57.6, 77) e base y 106 (meia-largura 13)
  function bulbs() {
    var out = [], rows = [[105, 7], [100.5, 6], [96, 5], [91.5, 5], [87, 4], [82.6, 3]];
    rows.forEach(function (r, ri) {
      var w = (r[0] - 77) / 29 * 13.2, n = r[1];
      for (var k = 0; k < n; k++) {
        var f = (k + .5) / n, x = STAR.x - w + 2 * w * f, y = r[0] - Math.sin(f * Math.PI) * 1.4 + (ri % 2 ? .6 : 0);
        out.push([+x.toFixed(1), +y.toFixed(1)]);
      }
    });
    return out;
  }
  // quantos Natais desde o começo, contando o deste ano (o 25/12 antes do início não conta)
  function christmasN(d) {
    var st = d.startInstant || d.start, Y = d.n.now.getFullYear(), n = 0;
    for (var y = st.getFullYear(); y <= Y; y++) if (new Date(y, 11, 25, 23, 59) >= st) n++;
    return Math.max(1, n);
  }
  // hemisfério do primeiro encontro: Natal de verão (sul) ou de inverno (norte)
  function title(d) { return d.book.city && d.book.city.south === false ? 'Natal de cachecol' : 'Natal de bermuda'; }

  LCBook.define('p35', {
    title: 'Natal de bermuda',
    paper: 'art',
    html: function (d) {
      var src = d.book.art.parque.replace('parque-noite.jpg', 'p35-sala.jpg'), C = d.christmas, g = C.gifts[0];
      var B = bulbs();
      return '' +
        K.art(src, { kb: false }) +
        '<div class="x35-garland" aria-hidden="true">' + GARLAND.map(function (p, i) { return '<i style="left:' + p[0] + 'cqw;top:' + p[1] + 'cqw;--i:' + i + '"></i>'; }).join('') + '</div>' +
        '<div class="x35-sea" aria-hidden="true"><i style="left:52cqw;top:69cqw"></i><i style="left:60cqw;top:72cqw"></i><i style="left:45cqw;top:73cqw"></i><i style="left:66cqw;top:67.5cqw"></i></div>' +
        '<div class="x35-motes" aria-hidden="true"><i></i><i></i><i></i></div>' +
        K.head({ eyebrow: 'O nosso ' + christmasN(d) + 'º Natal juntos', title: title(d), cls: 'x35-head' }).replace('</header>', K.hint('Acenda a estrela', 2400) + '</header>') +
        '<div class="x35-bulbs" aria-hidden="true">' + B.map(function (p, i) { return '<i style="left:' + p[0] + 'cqw;top:' + p[1] + 'cqw;--c:' + COLORS[i % COLORS.length] + ';--i:' + i + ';--tw:' + (2 + (i * 37 % 17) / 10).toFixed(1) + 's"></i>'; }).join('') + '</div>' +
        '<button class="x35-star" data-tap aria-label="Acender a estrela da árvore"><span class="x35-rays" aria-hidden="true"></span><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-star"/></svg></button>' +
        '<button class="x35-gift k-in k-in--drop" style="--d:700ms" aria-label="Abrir o presente">' +
          '<span class="x35-box"><i class="x35-rv"></i></span>' +
          '<span class="x35-lid"><i class="x35-bow"></i></span>' +
          '<span class="x35-tag k-hand">' + K.esc(C.tag.to) + '</span>' +
        '</button>' +
        '<button class="x35-card" aria-label="Fechar o cartão" tabindex="-1">' +
          '<span class="x35-ck">' + K.esc(C.greeting) + '</span>' +
          '<span class="x35-cto k-hand">Para ' + K.esc(C.tag.to) + ' · De ' + K.esc(C.tag.from) + '</span>' +
          '<b class="x35-ct">' + K.esc(g.label) + '</b>' +
          '<span class="x35-cn">' + K.esc(g.note) + '</span>' +
          '<svg class="x35-corn" viewBox="0 0 170 28" aria-hidden="true"><use href="#k-flourish"/></svg>' +
        '</button>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x35-red');
      if (ctx.store.lit) el.classList.add('x35-lit', 'x35-lit-now');
      if (ctx.store.gift) el.querySelector('.x35-gift').classList.add('is-open');
    },
    enter: function (el, ctx) {
      var gift = el.querySelector('.x35-gift'), card = el.querySelector('.x35-card'), star = el.querySelector('.x35-star');
      var taps = 0;
      function light() {
        var on = !el.classList.contains('x35-lit');
        if (!on) {   // já acesa: uma chuva de faíscas em volta da estrela
          star.classList.remove('is-pulse'); void star.offsetWidth; star.classList.add('is-pulse');
          ctx.sfx('sparkle');
          var q = K.pos(star, el); K.burst(el, q.cx, q.cy, { n: 12, kind: 'star', color: '#FFE7A8', spread: el.offsetWidth * .14, size: 2.4, ctx: ctx });
          return;
        }
        ctx.store.lit = true;
        el.classList.remove('x35-lit-now'); el.classList.add('x35-lit');
        ctx.sfx('sparkle');
        ctx.later(function () { ctx.sfx('chime'); var q = K.pos(star, el); K.burst(el, q.cx, q.cy, { n: 14, kind: 'star', color: '#FFE7A8', spread: el.offsetWidth * .16, size: 2.6, ctx: ctx }); }, ctx.reduced ? 0 : 1450);
        if (!ctx.store.gift) ctx.later(function () { gift.classList.add('is-hot'); }, ctx.reduced ? 0 : 1800);
      }
      function open() {
        gift.classList.remove('is-hot');
        if (!gift.classList.contains('is-open')) { gift.classList.add('is-open'); ctx.store.gift = true; ctx.sfx('pop'); }
        else ctx.sfx('paper');
        ctx.later(function () { card.classList.add('is-on'); card.tabIndex = 0; ctx.sfx('unfold'); var q = K.pos(card, el); K.burst(el, q.cx, q.y + q.h * .2, { n: 10, spread: el.offsetWidth * .2, ctx: ctx }); }, ctx.reduced ? 0 : 380);
      }
      ctx.on(el, 'click', function (e) {
        var t = e.target;
        if (t.closest('.x35-star')) { light(); return; }
        if (t.closest('.x35-gift')) { open(); return; }
        if (t.closest('.x35-card')) { card.classList.remove('is-on'); card.tabIndex = -1; ctx.sfx('paper'); }
      });
      ctx.on(star, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); light(); } });
    },
    leave: function (el, ctx) {
      var c = el.querySelector('.x35-card'); c.classList.remove('is-on'); c.tabIndex = -1;
      el.querySelector('.x35-gift').classList.remove('is-hot');
      el.querySelector('.x35-star').classList.remove('is-pulse');
      if (ctx.store.lit) el.classList.add('x35-lit-now');
    }
  });
})();
