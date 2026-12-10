/* p21 · Coisas que eu guardo (dupla, esquerda) — um pote de vidro no aparador, na luz da janela, cheio de bilhetes dobrados.
   Duas interações: chacoalhar o pote (toque, ou arrastar de um lado pro outro) e tirar a rolha — um bilhete voa,
   desdobra-se em frente às gavetas com um motivo de d.book.jar. Lidos vão pra pilhinha ao lado; vazio, o pote se enche de novo. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var COLORS = ['#F2C9CF', '#F6E3B4', '#CFE0C3', '#E9D2F0', '#F7D3B5', '#CFE1EC', '#F9E9DE', '#E8B9C4'];
  // pilha dentro do pote (% da área do vidro): x, y, giro
  var HEAP = [[14, 76, -14], [46, 80, 9], [30, 64, 22], [58, 62, -18], [10, 50, 30], [40, 46, -6], [62, 40, 16], [24, 30, -24]];
  var FILL = [[2, 84, 8], [30, 86, -6], [58, 84, 12], [20, 74, 26], [50, 72, -20], [70, 74, 4]];   // papéis do fundo (enfeite, não saem)
  var MORE = 'e tem mais, prometo. já estou escrevendo os próximos.';   // texto novo desta página
  var N = 8;

  function cycle(t) { return (t || 0) % (N + 1); }      // quantos já saíram nesta rodada (0..8; 8 = pote vazio)

  LCBook.define('p21', {
    paper: 'art',
    html: function (d, ctx) {
      var notes = '', pile = '';
      FILL.forEach(function (f, j) { notes += '<i class="x21-f" style="--c:' + COLORS[(j * 3 + 2) % 8] + ';--x:' + f[0] + '%;--y:' + f[1] + '%;--r:' + f[2] + 'deg;--d:' + (200 + 50 * j) + 'ms"><b></b></i>'; });
      for (var i = 0; i < N; i++) {
        var h = HEAP[i];
        notes += '<i class="x21-n" style="--c:' + COLORS[i] + ';--x:' + h[0] + '%;--y:' + h[1] + '%;--r:' + h[2] + 'deg;--d:' + (300 + 70 * i) + 'ms"><b></b></i>';
        pile += '<i style="--c:' + COLORS[i] + ';--k:' + i + '"></i>';
      }
      return '' +
        K.art(d.book.art.quarto.replace('quarto-noite.jpg', 'p21-quarto.jpg'), { cls: 'x21-bg' }) +
        '<div class="k-scrim k-scrim--t x21-scrim" aria-hidden="true"></div>' +
        '<div class="x21-rays" aria-hidden="true"><i></i><i></i><i></i></div>' +
        '<div class="x21-sky" aria-hidden="true"><svg class="x21-birds" viewBox="0 0 60 20"><g fill="none" stroke="#5B2A4A" stroke-width="1.3" stroke-linecap="round">' +
          '<path d="M4 10q4-5 8 0q4-5 8 0"/><path d="M26 5q3-4 6 0q3-4 6 0"/><path d="M42 13q3-4 6 0q3-4 6 0"/></g></svg></div>' +
        K.head({ eyebrow: K.chap(ctx, 'guardados'), title: 'Coisas que eu guardo', cls: 'x21-head' }) +
        K.hint('Chacoalhe o pote ou puxe a rolha', 2600).replace('k-hint', 'k-hint x21-hint') +
        '<div class="x21-pile" aria-hidden="true">' + pile + '</div>' +
        '<div class="x21-jar">' +
          '<svg class="x21-glass x21-glass--back" viewBox="0 0 100 140" aria-hidden="true"><path d="M30 14h40v8c0 4 4 6 10 9 9 5 14 13 14 26v62c0 10-8 17-18 17H24c-10 0-18-7-18-17V57c0-13 5-21 14-26 6-3 10-5 10-9z" fill="rgba(255,240,230,.13)"/></svg>' +
          '<div class="x21-in">' + notes + '</div>' +
          '<svg class="x21-glass" viewBox="0 0 100 140" aria-hidden="true"><g fill="none" stroke-linecap="round">' +
            '<path d="M30 14h40v8c0 4 4 6 10 9 9 5 14 13 14 26v62c0 10-8 17-18 17H24c-10 0-18-7-18-17V57c0-13 5-21 14-26 6-3 10-5 10-9z" stroke="rgba(255,248,240,.7)" stroke-width="1.4"/>' +
            '<path d="M14 62v52c0 5 3 9 8 10" stroke="rgba(255,255,255,.55)" stroke-width="3"/><path d="M20 50c2-4 5-7 9-9" stroke="rgba(255,255,255,.5)" stroke-width="2"/>' +
            '<path d="M86 70v40" stroke="rgba(255,255,255,.28)" stroke-width="2"/><path d="M8 128c10 6 74 6 84 0" stroke="rgba(255,248,240,.35)" stroke-width="1.2"/>' +
            '<path d="M29 21c8 3 34 3 42 0M29 25c8 3 34 3 42 0" stroke="#A47A44" stroke-width="1.6"/></g></svg>' +
          '<i class="x21-glint" aria-hidden="true"></i>' +
          '<div class="x21-body" data-tap data-nodrag role="button" tabindex="0" aria-label="Chacoalhar o pote de motivos"></div>' +
        '</div>' +
        '<button class="x21-cork" aria-label="Tirar a rolha e pegar um motivo"></button>' +
        '<div class="x21-tag" aria-hidden="true"><b class="k-hand">motivos</b><span class="k-hand">não abrir de uma vez</span><small></small></div>' +
        '<i class="x21-fly" aria-hidden="true"></i>' +
        '<div class="x21-card" data-tap role="button" tabindex="-1" aria-label="Dobrar o bilhete e guardar na pilha" aria-live="polite"><small></small><p class="k-hand"></p><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg></div>' +
        '<i class="x21-mote" style="--mx:60cqw;--my:52cqw;--t:10s;--dl:0s" aria-hidden="true"></i><i class="x21-mote" style="--mx:72cqw;--my:66cqw;--t:12s;--dl:-5s" aria-hidden="true"></i>' +
        '<i class="x21-mote" style="--mx:52cqw;--my:72cqw;--t:9s;--dl:-3s" aria-hidden="true"></i><i class="x21-mote" style="--mx:80cqw;--my:48cqw;--t:11s;--dl:-8s" aria-hidden="true"></i>';
    },
    init: function (el, ctx) { paint(el, cycle(ctx.store.taken)); },
    enter: function (el, ctx) {
      var S = ctx.store, jar = el.querySelector('.x21-jar'), body = el.querySelector('.x21-body'), cork = el.querySelector('.x21-cork');
      var card = el.querySelector('.x21-card'), fly = el.querySelector('.x21-fly');
      var busy = false, shakes = 0;
      paint(el, cycle(S.taken));

      function shake() {
        if (jar.classList.contains('is-shake')) return;
        el.querySelectorAll('.x21-n').forEach(function (n) {
          n.style.setProperty('--jx', (Math.random() * 16 - 8).toFixed(1) + '%');
          n.style.setProperty('--jy', (-Math.random() * 14).toFixed(1) + '%');
          n.style.setProperty('--jr', (Math.random() * 70 - 35).toFixed(0) + 'deg');
        });
        jar.classList.add('is-shake'); ctx.sfx('shuffle');
        ctx.later(function () { jar.classList.remove('is-shake'); }, ctx.reduced ? 200 : 720);
        if (++shakes === 3) { cork.classList.remove('is-nudge'); void cork.offsetWidth; cork.classList.add('is-nudge'); }
      }
      // tocar = chacoalhar · arrastar de um lado pro outro também (duas viradas de direção bastam)
      var g = null;
      ctx.on(body, 'pointerdown', function (e) {
        if (e.button > 0) return;
        try { body.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        var p = K.local(e, body); g = { x: p.x, dir: 0, flips: 0, moved: 0, fired: false, w: body.offsetWidth || 1 }; ctx.lock(true);
      });
      ctx.on(body, 'pointermove', function (e) {
        if (!g) return;
        var p = K.local(e, body), dx = p.x - g.x;
        if (Math.abs(dx) < g.w * .04) return;
        var dir = dx > 0 ? 1 : -1; g.moved += Math.abs(dx); g.x = p.x;
        if (g.dir && dir !== g.dir) g.flips++;
        g.dir = dir;
        jar.style.setProperty('--tilt', (dir * 4) + 'deg');
        if (g.flips >= 2 && !g.fired) { g.fired = true; shake(); }
      });
      function up() {
        if (!g) return; var w = g; g = null; ctx.lock(false); jar.style.removeProperty('--tilt');
        if (!w.fired && w.moved < w.w * .15) shake();
      }
      ctx.on(body, 'pointerup', up); ctx.on(body, 'pointercancel', up);
      ctx.on(body, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shake(); } });

      function fold(cb) {
        if (!card.classList.contains('is-open')) { if (cb) cb(); return; }
        card.classList.remove('is-open'); card.classList.add('is-fold'); ctx.sfx('paper');
        ctx.later(function () { card.classList.remove('is-fold'); paint(el, cycle(S.taken)); if (cb) cb(); }, ctx.reduced ? 120 : 380);
      }
      ctx.on(cork, 'click', function () {
        if (busy) return; busy = true; shakes = 0;
        fold(function () {
          var c = cycle(S.taken), d = ctx.d.book.jar;
          cork.classList.remove('is-pop', 'is-nudge'); void cork.offsetWidth; cork.classList.add('is-pop'); ctx.sfx('pop');
          if (c < N) {
            var top = el.querySelectorAll('.x21-n')[N - 1 - c];    // o de cima da pilha é o que sai
            if (top) top.classList.add('is-gone');
            fly.style.setProperty('--c', COLORS[N - 1 - c]);
          } else { fly.style.setProperty('--c', '#FBF4E6'); }
          fly.classList.remove('is-go'); void fly.offsetWidth; fly.classList.add('is-go');
          ctx.later(function () {
            var L = ctx.d.book.custom ? Math.max(1, d.length) : N;   // cliente: conta os motivos que escreveu
            card.querySelector('small').textContent = c < N ? 'motivo nº ' + (c % L + 1) + ' de ' + L : 'rodada completa';
            card.querySelector('p').textContent = c < N ? d[c % d.length] : MORE;
            card.style.setProperty('--c', c < N ? COLORS[N - 1 - c] : '#FBF4E6');
            card.classList.add('is-open'); card.tabIndex = 0; ctx.sfx('unfold');
            S.taken = (S.taken || 0) + 1;
            if (c >= N) {   // pote vazio: enche de novo, bilhete por bilhete
              el.querySelectorAll('.x21-n').forEach(function (n, j) { n.classList.remove('is-gone'); n.classList.remove('is-refill'); void n.offsetWidth; n.style.setProperty('--d', (80 * j) + 'ms'); n.classList.add('is-refill'); });
              pileSet(el, 0);
              ctx.later(function () { ctx.sfx('success'); }, 500);
            } else {
              var q = K.pos(card, el); K.burst(el, q.cx, q.y, { n: 8, spread: el.offsetWidth * .12, ctx: ctx });
            }
            paint(el, cycle(S.taken));
          }, ctx.reduced ? 60 : 640);
          ctx.later(function () { busy = false; }, ctx.reduced ? 120 : 900);
        });
      });
      ctx.on(card, 'click', function () { if (!busy) fold(); });
      ctx.on(card, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!busy) fold(); } });
    },
    leave: function (el, ctx) {
      var card = el.querySelector('.x21-card');
      card.classList.remove('is-open', 'is-fold'); card.tabIndex = -1;
      el.querySelector('.x21-jar').classList.remove('is-shake');
      el.querySelector('.x21-cork').classList.remove('is-pop', 'is-nudge');
      el.querySelector('.x21-fly').classList.remove('is-go');
      el.querySelectorAll('.x21-n.is-refill').forEach(function (n) { n.classList.remove('is-refill'); });
      paint(el, cycle(ctx.store.taken));
    }
  });

  // estado visível: bilhetes que ainda estão no pote, pilha de lidos, etiqueta
  function paint(el, c) {
    var ns = el.querySelectorAll('.x21-n');
    for (var j = 0; j < ns.length; j++) ns[j].classList.toggle('is-gone', j >= N - c);
    pileSet(el, Math.min(c, N));
    setTag(el, c);
  }
  function pileSet(el, n) { var p = el.querySelector('.x21-pile').children; for (var j = 0; j < p.length; j++) p[j].classList.toggle('is-on', j < n); }
  function setTag(el, c) { el.querySelector('.x21-tag small').textContent = c ? 'já li ' + Math.min(c, N) + ' de ' + N : 'ainda tem ' + N; }
})();
