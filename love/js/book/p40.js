/* p40 · Cápsula do tempo (dupla, direita) — o mar e o sol da mesma colina. Se a latinha da p39 foi fechada, ela está
   enterrada num montinho de terra ao pé da mangueira, com uma plaquinha "abrir em 14·03·2036", uma contagem regressiva
   ao vivo (anos · dias · h:m:s) e uma mudinha que cresce (tocar = regar, até 4 estágios). Se ainda não foi fechada,
   a página avisa. Estado: ctx.shared.g6capsule.closed (da p39) e ctx.store.grow. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // dia de abrir: o dia de vocês daqui a dez anos (d.book.capsuleAt; exemplo: 14/03/2036), lido na hora
  function openAt() { var B = (window.LCBookData || {}).book; return (B && B.capsuleAt) || new Date(2036, 2, 14, 0, 0, 0); }
  function closed(ctx) { var S = ctx.shared.g6capsule; return !!(S && S.closed); }
  function left() {
    var OPEN_AT = openAt();
    var now = new Date(), ms = Math.max(0, OPEN_AT - now);
    var y = OPEN_AT.getFullYear() - now.getFullYear(), anchor = new Date(now.getFullYear() + y, now.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds());
    if (anchor > OPEN_AT) { y--; anchor = new Date(now.getFullYear() + y, now.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()); }
    var rest = Math.max(0, OPEN_AT - anchor), days = Math.floor(rest / 864e5);
    rest -= days * 864e5;
    var h = Math.floor(rest / 36e5), m = Math.floor(rest / 6e4) % 60, s = Math.floor(rest / 1e3) % 60;
    var p = function (v) { return (v < 10 ? '0' : '') + v; };
    return { y: Math.max(0, y), d: days, t: p(h) + ':' + p(m) + ':' + p(s), done: ms === 0 };
  }
  function sign() { var a = openAt(), p = function (v) { return (v < 10 ? '0' : '') + v; }; return p(a.getDate()) + ' · ' + p(a.getMonth() + 1) + ' · ' + a.getFullYear(); }
  LCBook.define('p40', {
    title: 'Cápsula do tempo',
    paper: 'art',
    html: function (d) {
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');
      var L = left();
      return '' +
        K.art(base + 'assets/book/p40-colina.jpg') +
        '<div class="k-scrim k-scrim--t x40-scrim" aria-hidden="true"></div>' +
        '<i class="x40-glint" aria-hidden="true"></i>' +
        K.head({ eyebrow: 'Debaixo da mangueira', title: 'Até a gente abrir', cls: 'x40-head' }) +
        '<div class="x40-count k-in" style="--d:500ms" aria-live="off">' +
          '<span><b class="x40-y">' + L.y + '</b><i>anos</i></span><span><b class="x40-d">' + L.d + '</b><i>dias</i></span>' +
          '<span class="x40-t"><b class="x40-hms">' + L.t + '</b><i>e contando</i></span></div>' +
        K.hint('Regue a mudinha', 2400).replace('k-hint', 'k-hint x40-hint') +
        '<div class="x40-spot">' +
          '<i class="x40-mound" aria-hidden="true"></i>' +
          '<span class="x40-sign" aria-hidden="true"><b>abrir em</b>' + sign() + '</span>' +
          '<button class="x40-plant" aria-label="Regar a mudinha que nasceu em cima da cápsula">' +
            '<svg viewBox="0 0 40 60" aria-hidden="true"><path class="x40-stem" d="M20 58C20 46 19 34 21 18" fill="none" stroke="#5E7A3A" stroke-width="1.8" stroke-linecap="round"/>' +
              '<path class="x40-lf x40-lf--1" d="M20 50c-6-1-10-5-10-10 6 0 10 4 10 10z" fill="#7A9A48"/>' +
              '<path class="x40-lf x40-lf--2" d="M20 44c6-1 10-5 11-11-7 0-11 4-11 11z" fill="#6E8E40"/>' +
              '<path class="x40-lf x40-lf--3" d="M20 34c-7-1-12-6-12-12 7 0 12 5 12 12z" fill="#86A852"/>' +
              '<path class="x40-lf x40-lf--4" d="M21 24c6-2 9-8 8-14-6 2-9 7-8 14zM21 20c-5-3-6-9-3-13 3 3 4 8 3 13z" fill="#7A9A48"/>' +
              '<circle class="x40-lf x40-lf--4" cx="25" cy="13" r="2.4" fill="#E26D8A"/></svg>' +
            '<span class="x40-drops"><i></i><i></i><i></i></span>' +
          '</button>' +
        '</div>' +
        '<div class="x40-wait"><p class="k-hand">A caixinha ainda está aberta.</p><span>Guarde as quatro lembranças e feche a tampa na página ao lado.</span>' +
          '<button class="x40-back" aria-label="Voltar para a caixinha aberta">voltar para a caixinha</button></div>';
    },
    init: function (el, ctx) {
      var self = this;
      self.apply(el, ctx);
      var on = function () { if (!el.isConnected) { window.removeEventListener('lcbook:capsule', on); return; } self.apply(el, ctx); };
      window.addEventListener('lcbook:capsule', on);
    },
    apply: function (el, ctx) {
      var c = closed(ctx);
      el.classList.toggle('is-buried', c);
      el.classList.toggle('is-wait', !c);
      var g = Math.max(1, Math.min(4, ctx.store.grow || 1));
      for (var j = 1; j <= 4; j++) el.classList.toggle('g' + j, g >= j);
      var h = el.querySelector('.x40-hint'); if (h) h.lastChild.nodeValue = c ? (g >= 4 ? 'Ela já floriu. Toque pra regar mesmo assim' : 'Regue a mudinha') : 'Feche a caixinha na página ao lado';
    },
    enter: function (el, ctx) {
      var def = this, s = ctx.store;
      def.apply(el, ctx);
      el.classList.toggle('is-phone', !!ctx.phone);
      var y = el.querySelector('.x40-y'), dd = el.querySelector('.x40-d'), t = el.querySelector('.x40-hms');
      var tick = function () { var L = left(); y.textContent = L.y; dd.textContent = L.d; t.textContent = L.t; };
      tick();
      if (!ctx.reduced) { var L0 = left(); K.countUp(y, L0.y, { ctx: ctx, ms: 900 }); K.countUp(dd, L0.d, { ctx: ctx, ms: 1200, delay: 120 }); }
      ctx.later(function () { ctx.every(tick, 1000); }, ctx.reduced ? 0 : 1400);
      ctx.on('.x40-plant', 'click', function () {
        if (!closed(ctx)) return;
        s.grow = Math.min(4, (s.grow || 1) + 1);
        var p = el.querySelector('.x40-plant'); p.classList.remove('is-water'); void p.offsetWidth; p.classList.add('is-water');
        ctx.sfx('sparkle');
        ctx.later(function () { def.apply(el, ctx); var q = K.pos(p, el); K.burst(el, q.cx, q.y + q.h * .3, { n: 6, kind: 'spark', color: '#CFE3A0', size: 2, spread: el.offsetWidth * .06, ctx: ctx }); }, ctx.reduced ? 0 : 600);
      });
      ctx.on('.x40-back', 'click', function () { ctx.prev(); });
    },
    leave: function (el) { el.querySelector('.x40-plant').classList.remove('is-water'); }
  });
})();
