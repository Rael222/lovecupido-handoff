/* p13 · Cada lanterna, um desejo (dupla, esquerda) — noite na Baía de Todos-os-Santos (p13-lanternas.jpg | p14-lanternas.jpg).
   No píer, o casal segura uma lanterna de papel apagada. Toque nela: a chama acende, ela sobe devagar até sumir no alto,
   e lanternas pequenas passam a cruzar o céu das duas páginas (ctx.shared.g2Lanterns avisa a p14). Depois de um tempo
   outra lanterna aparece nas mãos deles: dá pra acender quantas quiser (contador). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var COPY = {
    eyebrow: 'Capítulo X · uma noite na baía',
    hint: 'Toque na lanterna para acender',
    count: function (n) { return n === 1 ? 'uma lanterna nossa no céu' : n + ' lanternas nossas no céu'; },
    more: 'acende outra?'
  };
  // lanterninhas à deriva: [x cqw, y inicial cqw, tamanho cqw, duração s, atraso s, deriva x cqw, grupo (0 = sempre, 1 = depois de acender)]
  var DRIFT = [[18, 70, 2.6, 13, -2, 10, 0], [44, 60, 2, 11, -6, 8, 0], [70, 78, 2.4, 14, -9, 12, 0], [86, 52, 1.8, 10, -4, 6, 0],
    [10, 96, 3, 12, 0, 12, 1], [34, 92, 2.4, 9, -3, 10, 1], [56, 98, 3.2, 13, -7, 14, 1], [78, 90, 2.2, 10, -1, 9, 1], [26, 84, 1.8, 11, -5, 7, 1], [64, 86, 2.8, 12, -10, 11, 1]];
  K.def('p13-paper', '<linearGradient id="p13-paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4E2CC"/><stop offset="1" stop-color="#D9A3A0"/></linearGradient>');
  K.def('p13-lit', '<radialGradient id="p13-lit" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".45" stop-color="#FFC871"/><stop offset="1" stop-color="#E0794A"/></radialGradient>');

  function lantern() {
    return '<svg class="x13-lsvg" viewBox="0 0 60 76" aria-hidden="true">' +
      '<path class="x13-paper" d="M8 6C8 3 12 1 30 1s22 2 22 5l-5 56c0 3-6 5-17 5S13 65 13 62z"/>' +
      '<path class="x13-lit" d="M8 6C8 3 12 1 30 1s22 2 22 5l-5 56c0 3-6 5-17 5S13 65 13 62z"/>' +
      '<g fill="none" stroke="#8E5A4A" stroke-opacity=".45" stroke-width=".9"><path d="M21 2.5l3 63M39 2.5l-3 63M30 1v66"/><path d="M9 16c10 2 32 2 42 0M11 36c10 2 28 2 38 0M12.5 54c9 2 26 2 35 0"/></g>' +
      '<path d="M15 64c4 4 26 4 30 0" fill="none" stroke="#5B3A2A" stroke-width="1.2"/><path d="M22 67l8 6 8-6" fill="none" stroke="#5B3A2A" stroke-width=".9"/>' +
      '<g class="x13-flame"><ellipse cx="30" cy="70" rx="3.2" ry="4.6" fill="#FFB347"/><ellipse cx="30" cy="70.8" rx="1.6" ry="2.6" fill="#FFF3C4"/></g></svg>';
  }

  LCBook.define('p13', {
    title: 'Cada lanterna, um desejo',
    paper: 'art',
    html: function (d, ctx) {
      var h = K.art(d.book.art.mesa.replace(/[^\/]+$/, 'p13-lanternas.jpg'), { cls: 'x13-art' });
      h += '<div class="x13-sky" aria-hidden="true">';
      DRIFT.forEach(function (a, j) {
        h += '<i class="x13-dr' + (a[6] ? ' x13-dr--more' : '') + '" style="--x:' + a[0] + 'cqw;--y:' + a[1] + 'cqw;--s:' + a[2] + 'cqw;--t:' + a[3] + 's;--dl:' + a[4] + 's;--dx:' + a[5] + 'cqw;--fi:' + (j * 180) + 'ms"></i>';
      });
      h += '</div>';
      h += K.head({ eyebrow: K.chap(ctx, K.custom() ? 'uma noite de desejos' : 'uma noite na baía') || COPY.eyebrow, title: 'Cada lanterna,<br>um desejo', cls: 'x13-head' });
      h += K.hint(COPY.hint, 2400).replace('k-hint', 'k-hint x13-hint');
      h += '<button class="x13-lan" aria-label="Acender a lanterna e soltar no céu"><span class="x13-bob"><i class="x13-halo"></i>' + lantern() + '</span></button>';
      h += '<i class="k-hot x13-hot" style="--x:27.5cqw;--y:86cqw;--s:20cqw"></i>';
      h += '<p class="x13-count k-hand" aria-live="polite"></p>';
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x13-rm');
      var n = ctx.store.lit || 0;
      if (n) { el.classList.add('x13-many'); el.querySelector('.x13-count').textContent = COPY.count(n); el.querySelector('.x13-hot').classList.add('is-used'); }
    },
    enter: function (el, ctx) {
      var lan = el.querySelector('.x13-lan'), count = el.querySelector('.x13-count'), busy = false;
      function restart(n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); }
      ctx.on(lan, 'click', function () {
        if (busy) return; busy = true;
        lan.setAttribute('aria-disabled', 'true');
        el.querySelector('.x13-hot').classList.add('is-used');
        el.classList.remove('x13-back');
        el.classList.add('x13-on');
        ctx.sfx('lantern');
        var q = K.pos(lan, el); K.burst(el, q.cx, q.y + q.h * .8, { n: 8, kind: 'spark', color: '#FFD58A', size: 2, spread: el.offsetWidth * .07, ctx: ctx });
        var R = ctx.reduced, n = ctx.store.lit = (ctx.store.lit || 0) + 1;
        ctx.shared.g2Lanterns = (ctx.shared.g2Lanterns || 0) + 1;
        ctx.later(function () { el.classList.add('x13-rise'); ctx.sfx('whoosh', { gain: .35 }); }, R ? 150 : 900);
        ctx.later(function () {
          el.classList.add('x13-many');
          count.textContent = COPY.count(n); restart(count, 'is-on');
          ctx.sfx('chime', { gain: .6 });
        }, R ? 400 : 2600);
        // outra lanterna volta para as mãos deles
        ctx.later(function () {
          el.classList.add('x13-back'); el.classList.remove('x13-on', 'x13-rise');
          lan.removeAttribute('aria-disabled'); lan.setAttribute('aria-label', 'Acender mais uma lanterna');
          busy = false;
        }, R ? 900 : 7600);
      });
    },
    leave: function (el) {
      el.classList.remove('x13-on', 'x13-rise', 'x13-back');
      el.querySelector('.x13-lan').removeAttribute('aria-disabled');
    }
  });
})();
