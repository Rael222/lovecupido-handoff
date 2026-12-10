/* p11 · Cartas na mesa — mesa de feltro verde sob o abajur (p11-mesa.jpg) com um baralho de nove cartas de copas (Ás ao 9),
   desenho nosso: verso vinho com o monograma B&L em ouro, frente com uma foto do casal.
   Toque no baralho para embaralhar; "Tirar uma carta" faz a carta de cima deslizar e virar, e ela pousa no leque.
   Toque numa carta do leque para vê-la de perto. Acabou o baralho: as cartas voltam e embaralham de novo. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9'];
  var NAMES = ['Ás', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove'];
  var KEYS = ['festa', 'cafe', 'praia', 'pizza', 'piquenique', 'mudanca', 'ladeira', 'reveillon', 'retrato'];
  var COPY = {
    eyebrow: 'Capítulo VIII · a nossa sorte',
    hint: 'Embaralhe e tire uma carta',
    draw: 'Tirar uma carta', again: 'Juntar e embaralhar',
    idle: 'Nove cartas, nove lembranças.<br>Cada uma é uma sorte que eu tirei.',
    lead: ['Tirei a sorte grande:', 'Carta boa, essa:', 'Essa eu guardo no bolso:', 'Sorte minha:', 'Olha o que saiu:'],
    end: 'Baralho inteiro na mesa, e eu ganhei todas as rodadas.'
  };
  // posições (cqw) do baralho e do leque
  var DECK = { x: 12, y: 83 }, CW = 24, CH = 34;
  var FAN = [[12, 44, -13], [25, 41, -6.5], [38, 40, 0], [51, 41, 6.5], [64, 44, 13]];
  function dots(iso) { var a = String(iso || '').split('-'); return a.length < 3 ? '' : a[2] + '·' + a[1] + '·' + a[0]; }

  function card(j, d) {
    var p = K.slots(KEYS)[KEYS[j]] || {}, r = RANKS[j], I = K.ini();
    var idx = '<span class="x11-ix">' + r + '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg></span>';
    return '<button class="x11-c" data-i="' + j + '" aria-label="' + NAMES[j] + ' de copas">' +
      '<span class="x11-ci"><span class="x11-face">' + idx + K.photo(p, { cls: 'x11-ph' }) + idx.replace('x11-ix', 'x11-ix x11-ix--b') +
      '</span><span class="x11-back"><b>' + I[0] + '<i>&amp;</i>' + I[1] + '</b></span></span></button>';
  }

  LCBook.define('p11', {
    title: 'Cartas na mesa',
    paper: 'art',
    html: function (d, ctx) {
      var h = K.art(d.book.art.mesa.replace(/[^\/]+$/, 'p11-mesa.jpg'), { cls: 'x11-art' });
      h += '<i class="x11-glow" aria-hidden="true"></i>';
      h += K.head({ eyebrow: K.chap(ctx, 'a nossa sorte') || COPY.eyebrow, title: 'Cartas na mesa', align: 'left', cls: 'x11-head' });
      h += '<div class="x11-table k-in k-in--right" style="--d:0ms">';
      for (var j = 0; j < RANKS.length; j++) h += card(j, d);
      h += '<button class="x11-deckhit" data-tap aria-label="Embaralhar as cartas"></button>';
      h += '</div>';
      h += '<div class="x11-side k-in" style="--d:1500ms"><p class="x11-cap k-hand" aria-live="polite">' + COPY.idle + '</p>' +
        '<button class="k-btn x11-draw">' + COPY.draw + '</button></div>';
      h += '<i class="x11-mote" style="--mx:74cqw;--my:22cqw;--t:9s"></i><i class="x11-mote" style="--mx:62cqw;--my:34cqw;--t:12s;--dl:-5s"></i><i class="x11-mote" style="--mx:84cqw;--my:40cqw;--t:10s;--dl:-2s"></i>';
      h += K.hint(COPY.hint, 2400).replace('k-hint', 'k-hint x11-hint');
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x11-rm');
      var S = ctx.store;
      if (!S.order) S.order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      if (!S.drawn) S.drawn = [];
      el._x11 = { up: -1 };
      layout(el, ctx);
      if (S.drawn.length) caption(el, ctx, S.drawn[S.drawn.length - 1], true);
    },
    enter: function (el, ctx) {
      var S = ctx.store, busy = false, table = el.querySelector('.x11-table');
      el._x11.up = -1; layout(el, ctx);
      // abertura: o baralho chega pela direita, o abajur acende, as cartas abrem em leque e fecham
      if (!ctx.reduced) ctx.later(function () { restart(table, 'is-fan'); }, 900);
      ctx.later(function () { table.classList.remove('is-fan'); }, 1800);

      function shuffle(then) {
        busy = true; ctx.sfx('shuffle');
        S.order = K.shuffle(S.order.filter(function (j) { return S.drawn.indexOf(j) < 0; })).concat(S.drawn);
        restart(table, 'is-riffle');
        ctx.later(function () { table.classList.remove('is-riffle'); layout(el, ctx); busy = false; if (then) then(); }, ctx.reduced ? 200 : 950);
      }
      function gather() {
        busy = true; ctx.sfx('riffle');
        S.drawn = []; S.order = [0, 1, 2, 3, 4, 5, 6, 7, 8]; S.shuffled = false; el._x11.up = -1;
        layout(el, ctx); caption(el, ctx, -1);
        ctx.later(function () { busy = false; shuffle(function () { S.shuffled = true; }); }, ctx.reduced ? 100 : 850);
      }
      function draw() {
        var left = S.order.filter(function (j) { return S.drawn.indexOf(j) < 0; });
        if (!left.length) { gather(); return; }
        if (!S.shuffled) { S.shuffled = true; shuffle(draw); return; }
        var j = left[left.length - 1];
        S.drawn.push(j); el._x11.up = -1;
        busy = true; ctx.sfx('card');
        layout(el, ctx);
        ctx.later(function () {
          ctx.sfx('flip', { gain: .5 });
          caption(el, ctx, j);
          var c = el.querySelector('.x11-c[data-i="' + j + '"]'), q = K.pos(c, el);
          if (S.drawn.length === RANKS.length) K.burst(el, q.cx, q.cy, { n: 12, kind: 'heart', spread: el.offsetWidth * .18, ctx: ctx });
          else K.burst(el, q.cx, q.y + q.h * .2, { n: 6, kind: 'spark', color: '#E7C27A', size: 2.4, spread: el.offsetWidth * .08, ctx: ctx });
          busy = false;
        }, ctx.reduced ? 100 : 760);
      }
      ctx.on(el.querySelector('.x11-draw'), 'click', function () { if (!busy) draw(); });
      ctx.on(el.querySelector('.x11-deckhit'), 'click', function () {
        if (busy) return;
        var left = S.order.filter(function (j) { return S.drawn.indexOf(j) < 0; });
        if (!left.length) gather(); else { S.shuffled = true; shuffle(); }
      });
      ctx.on(table, 'click', function (e) {
        var c = e.target.closest && e.target.closest('.x11-c'); if (!c || busy) return;
        var j = +c.getAttribute('data-i');
        if (S.drawn.indexOf(j) < 0) { draw(); return; }      // carta do monte: tira a de cima
        el._x11.up = el._x11.up === j ? -1 : j;
        ctx.sfx('tap'); layout(el, ctx); caption(el, ctx, j, true);
      });
    },
    leave: function (el) {
      if (!el._x11) return;
      var t = el.querySelector('.x11-table'); t.classList.remove('is-fan', 'is-riffle');
      if (el._x11.up >= 0) { el._x11.up = -1; }
    }
  });

  function restart(n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); }

  // aplica a posição de cada carta: no monte (verso pra cima) ou no leque (frente pra cima, só as 5 últimas aparecem)
  function layout(el, ctx) {
    var S = ctx.store, up = el._x11 ? el._x11.up : -1;
    var deck = S.order.filter(function (j) { return S.drawn.indexOf(j) < 0; });
    var vis = S.drawn.slice(-FAN.length);
    var cards = el.querySelectorAll('.x11-c');
    for (var n = 0; n < cards.length; n++) {
      var c = cards[n], j = +c.getAttribute('data-i'), s = deck.indexOf(j), x, y, r, z, st = c.style;
      if (s >= 0) {
        x = DECK.x + s * .22; y = DECK.y - s * .32; r = ((s * 7) % 5 - 2) * .6; z = 2 + s;
        st.setProperty('--fan', ((s - (deck.length - 1) / 2) * 7).toFixed(1) + 'deg');
        c.classList.remove('is-drawn', 'is-up', 'is-under'); c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', 'true');
      } else {
        var k = S.drawn.indexOf(j), v = vis.indexOf(j);
        if (v >= 0) { var dk = v - (vis.length - 1) / 2; x = 38 + dk * 13; y = 40 + dk * dk * 1.1; r = dk * 6.5; z = 20 + v; c.classList.remove('is-under'); }
        else { x = 14; y = 47; r = -16; z = 12 + k; c.classList.add('is-under'); }   // as mais antigas escorregam por baixo
        c.classList.add('is-drawn'); c.removeAttribute('aria-hidden'); c.setAttribute('tabindex', v >= 0 ? '0' : '-1');
        c.setAttribute('aria-label', NAMES[j] + ' de copas: ver de perto');
        if (j === up) { x = 30.8; y = 37; r = 0; z = 60; c.classList.add('is-up'); } else c.classList.remove('is-up');
      }
      st.setProperty('--tx', x.toFixed(2) + 'cqw'); st.setProperty('--ty', y.toFixed(2) + 'cqw'); st.setProperty('--tr', r.toFixed(1) + 'deg'); st.zIndex = z;
    }
    var btn = el.querySelector('.x11-draw');
    if (btn) btn.textContent = deck.length ? COPY.draw : COPY.again;
    var hit = el.querySelector('.x11-deckhit'); if (hit) hit.style.display = deck.length ? '' : 'none';
  }

  function caption(el, ctx, j, quiet) {
    var cap = el.querySelector('.x11-cap'), d = ctx.d, S = ctx.store;
    if (j < 0) cap.innerHTML = COPY.idle;
    else {
      var p = K.slots(KEYS)[KEYS[j]] || {}, lead = COPY.lead[S.drawn.indexOf(j) % COPY.lead.length];
      cap.innerHTML = '<small>' + NAMES[j] + ' de copas · ' + dots(p.date) + '</small>' +
        (S.drawn.length === RANKS.length && S.drawn[S.drawn.length - 1] === j ? COPY.end : lead + ' ' + K.esc(p.caption || ''));
    }
    if (!quiet) restart(cap, 'is-on');
  }
})();
