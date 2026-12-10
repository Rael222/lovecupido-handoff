/* p42 · Uma pergunta — papel rosado, dois passarinhos num galho florido com um ninho no meio, duas velas.
   A pergunta (d.book.question.q) se escreve palavra por palavra. "Sim, todo dia" faz os passarinhos se encontrarem
   no ninho (corações, success). "Não" foge do dedo (até 6 vezes) e depois encolhe e vira mais um "sim".
   Tocar no ninho balança o ovinho. Estado: ctx.store.answered. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var SPOTS = [[27, 106], [72, 106], [20, 79], [80, 79], [30, 122], [70, 124], [50, 102]];
  var NOPE = ['Não', 'Não?', 'Tem certeza?', 'Pensa bem…', 'Ops', 'Quase!', 'Hm…'];
  var NEST_LINES = ['psiu, ele está dormindo', 'é um ovo de esperança', 'vai chocar no tempo dele'];
  LCBook.define('p42', {
    title: 'Uma pergunta',
    paper: 'rose',
    html: function (d) {
      var Q = d.book.question, A = 'assets/book/';
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');   // mesma origem das cenas
      var src = function (n) { return K.esc(base + A + n); };
      var words = Q.q.split(/\s+/).map(function (w, j) {
        return '<span class="x42-w" style="--d:' + (240 + j * 80) + 'ms">' + K.esc(w) + '</span>';
      }).join(' ');
      return '' +
        '<p class="k-eyebrow x42-eb k-in" style="--d:80ms">Antes da última página</p>' +
        '<h2 class="k-title x42-q">' + words + '</h2>' +
        '<div class="x42-scene k-in k-in--fade" style="--d:900ms">' +
          '<img class="x42-l x42-base" src="' + src('p42-ninho.webp') + '" alt="" decoding="async" draggable="false">' +
          '<i class="x42-egg" style="--egg:url(\'' + src('p42-ninho.webp') + '\')" aria-hidden="true"></i>' +
          '<img class="x42-l x42-bird x42-bird--a" src="' + src('p42-ave-a.webp') + '" alt="" decoding="async" draggable="false">' +
          '<img class="x42-l x42-bird x42-bird--b" src="' + src('p42-ave-b.webp') + '" alt="" decoding="async" draggable="false">' +
          '<button class="x42-nest" aria-label="Tocar no ninho dos passarinhos"></button>' +
        '</div>' +
        '<p class="x42-nestnote k-hand" aria-live="polite"></p>' +
        '<div class="x42-candle x42-candle--a" aria-hidden="true"><i class="x42-flame"></i><b></b></div>' +
        '<div class="x42-candle x42-candle--b" aria-hidden="true"><i class="x42-flame"></i><b></b></div>' +
        '<button class="k-btn x42-yes" aria-label="Responder: ' + K.esc(Q.yes) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg>' + K.esc(Q.yes) + '</button>' +
        // enquanto o "não" foge, um toque no lugar onde ele estava não pode virar a página (data-tap = área da página)
        '<i class="x42-arena" data-tap aria-hidden="true"></i>' +
        '<button class="x42-no" aria-label="Tentar responder não">' + K.esc(Q.no) + '</button>' +
        K.hint('Responda com o coração', 2400).replace('k-hint', 'k-hint x42-hint') +
        '<p class="x42-after k-hand" aria-live="polite">' + K.esc(Q.after) + '</p>';
    },
    init: function (el, ctx) {
      el.classList.toggle('is-yes', !!ctx.store.answered);
    },
    enter: function (el, ctx) {
      var s = ctx.store, no = el.querySelector('.x42-no'), yes = el.querySelector('.x42-yes'), note = el.querySelector('.x42-nestnote');
      var dodges = 0, at = 6, nestTaps = 0, lastDodge = -1e9, scene = el.querySelector('.x42-scene');
      var chase = function (on) { el.classList.toggle('x42-chase', on); if (on) scene.setAttribute('data-tap', ''); else scene.removeAttribute('data-tap'); };
      no.style.removeProperty('--x'); no.style.removeProperty('--y'); no.classList.remove('is-moved', 'is-tired'); chase(false);
      no.textContent = ctx.d.book.question.no;
      function answer() {
        if (s.answered && el.classList.contains('is-yes')) return;
        s.answered = true;
        el.classList.add('is-yes', 'is-fresh'); chase(false);
        ctx.sfx('success');
        var q = K.pos(el.querySelector('.x42-scene'), el);
        ctx.later(function () {
          K.burst(el, q.cx, q.y + q.h * .25, { n: 16, spread: el.offsetWidth * .22, ctx: ctx });
          ctx.sfx('chime');
        }, ctx.reduced ? 0 : 750);
        ctx.later(function () { K.burst(el, q.cx, q.y + q.h * .2, { n: 8, size: 2.4, color: '#C2405F', spread: el.offsetWidth * .12, ctx: ctx }); }, ctx.reduced ? 0 : 1250);
      }
      function dodge(e) {
        if (s.answered || no.classList.contains('is-tired')) return;
        if (ctx.t - lastDodge < 220) return;
        lastDodge = ctx.t;
        if (e) { e.preventDefault(); }
        dodges++;
        if (dodges > 6) {
          chase(false);
          no.classList.add('is-tired'); no.textContent = 'Sim'; no.setAttribute('aria-label', 'Responder: sim');
          ctx.sfx('pop');
          return;
        }
        var j; do { j = Math.floor(Math.random() * SPOTS.length); } while (j === at);
        at = j;
        no.style.setProperty('--x', SPOTS[j][0] + 'cqw'); no.style.setProperty('--y', SPOTS[j][1] + 'cqw');
        no.classList.add('is-moved'); chase(true);
        no.textContent = NOPE[Math.min(NOPE.length - 1, dodges)];
        ctx.sfx('whoosh', { volume: .4 });
      }
      ctx.on(no, 'pointerenter', function (e) { if (e.pointerType === 'mouse') dodge(e); });
      ctx.on(no, 'pointerdown', dodge);
      ctx.on(no, 'click', function (e) {
        if (no.classList.contains('is-tired')) { answer(); return; }
        if (e.detail === 0) dodge(e);     // teclado: Enter/Espaço também foge
      });
      ctx.on(yes, 'click', answer);
      ctx.on('.x42-nest', 'click', function () {
        nestTaps++;
        var egg = el.querySelector('.x42-egg');
        egg.classList.remove('is-wob'); void egg.offsetWidth; egg.classList.add('is-wob');
        ctx.sfx('tap');
        if (nestTaps % 3 === 0) {
          note.textContent = NEST_LINES[(nestTaps / 3 - 1) % NEST_LINES.length];
          note.classList.remove('is-on'); void note.offsetWidth; note.classList.add('is-on');
          var q = K.pos(egg, el); K.burst(el, q.cx, q.y, { n: 5, size: 2.2, spread: el.offsetWidth * .06, ctx: ctx });
        }
      });
    },
    leave: function (el) {
      el.classList.remove('is-fresh');
      var n = el.querySelector('.x42-nestnote'); n.classList.remove('is-on');
    }
  });
})();
