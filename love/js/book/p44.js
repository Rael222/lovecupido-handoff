/* p44 · Cadeado na ponte — último cenário antes da contracapa. A grade de ferro sobre a Baía (d.book.art.ponte), lampiões
   que acendem em sequência, vaga-lumes, dois cisnes no mar. Um cadeado de latão em forma de coração, gravado "B + L",
   pendurado aberto no corrimão; a chave no chão. Tocar no cadeado (ou arrastar a alça para baixo, ou tocar na chave):
   a chave entra, gira, a alça fecha (lock) e a chave sai num arco até o mar (respingo). Aparece a frase e um "fim".
   Estado: ctx.store.locked. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var GOLD = K.def('p44-gold', '<linearGradient id="p44-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E2A6"/><stop offset=".45" stop-color="#C9A25E"/><stop offset="1" stop-color="#7E5C28"/></linearGradient>');
  var GOLD2 = K.def('p44-gold2', '<linearGradient id="p44-gold2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8C6A32"/><stop offset=".35" stop-color="#F3DDA0"/><stop offset=".6" stop-color="#C9A25E"/><stop offset="1" stop-color="#7A5726"/></linearGradient>');
  var FLIES = [[14, 62, 0], [22, 84, 1.3], [80, 66, 2.1], [88, 82, .6], [36, 74, 3.2], [64, 60, 1.8], [72, 112, 2.7]];

  LCBook.define('p44', {
    title: 'Cadeado na ponte',
    paper: 'art',
    html: function (d) {
      var P = d.book.padlock, ini = K.esc(P.initials);
      var flies = FLIES.map(function (f, j) {
        return '<i class="x44-fly" style="--x:' + f[0] + 'cqw;--y:' + f[1] + 'cqw;--dl:' + f[2] + 's;--du:' + (5.5 + j * .9).toFixed(1) + 's"></i>';
      }).join('');
      return '' +
        K.art(d.book.art.ponte) +
        '<div class="k-scrim k-scrim--t x44-scrim" aria-hidden="true"></div>' +
        '<i class="x44-glow x44-glow--a" aria-hidden="true"></i><i class="x44-glow x44-glow--b" aria-hidden="true"></i>' +
        '<i class="x44-glint" style="--x:58cqw;--y:84cqw;--dl:.2s" aria-hidden="true"></i><i class="x44-glint" style="--x:76cqw;--y:88cqw;--dl:1.4s" aria-hidden="true"></i>' +
        '<i class="x44-glint" style="--x:44cqw;--y:90cqw;--dl:2.3s" aria-hidden="true"></i>' +
        '<div class="x44-swans" aria-hidden="true">' +
          '<svg class="x44-swan" viewBox="0 0 40 24"><path d="M6 18c4 3 18 4 26 0 3-2 2-6-2-6-3 0-5 2-9 2-3 0-4-2-3-6 1-3 4-5 3-7-1-1-4 0-5 3-2 4 0 8-1 10-1 1-6 0-9 1-2 1-1 2 0 3z" fill="#FBEFE6"/><path d="M14 4l-3-1 3 2" fill="#E0884F"/><path d="M4 21c8 2 22 2 30-1" stroke="rgba(255,240,220,.35)" stroke-width=".8" fill="none"/></svg>' +
          '<svg class="x44-swan x44-swan--b" viewBox="0 0 40 24"><path d="M34 18c-4 3-18 4-26 0-3-2-2-6 2-6 3 0 5 2 9 2 3 0 4-2 3-6-1-3-4-5-3-7 1-1 4 0 5 3 2 4 0 8 1 10 1 1 6 0 9 1 2 1 1 2 0 3z" fill="#F3E2D6"/><path d="M26 4l3-1-3 2" fill="#E0884F"/></svg>' +
        '</div>' +
        '<div class="x44-flies" aria-hidden="true">' + flies + '</div>' +
        '<i class="x44-petal" style="--x:84cqw;--dl:0s" aria-hidden="true"></i><i class="x44-petal" style="--x:70cqw;--dl:4.5s" aria-hidden="true"></i>' +
        K.head({ eyebrow: 'Capítulo final', title: 'Cadeado na ponte', cls: 'x44-head' }) +
        K.hint('Feche o cadeado', 2200).replace('k-hint', 'k-hint x44-hint') +
        '<p class="x44-line k-hand" aria-live="polite">' + K.esc(P.line) + '</p>' +
        '<div class="x44-lockw k-in k-in--fade" style="--d:600ms">' +
          '<button class="x44-lock" data-nodrag aria-label="Fechar o cadeado ' + ini + ' no corrimão da ponte">' +
            '<svg class="x44-shackle" viewBox="0 0 60 80" aria-hidden="true"><path d="M17 36V19a13 13 0 0126 0v17" fill="none" stroke="' + GOLD2 + '" stroke-width="5.6" stroke-linecap="round"/>' +
              '<path d="M18.6 33V19.4a11.4 11.4 0 015.2-9.6" fill="none" stroke="rgba(255,248,220,.55)" stroke-width="1.2" stroke-linecap="round"/></svg>' +
            '<i class="x44-bar"></i>' +
            '<svg class="x44-body" viewBox="0 0 60 80" aria-hidden="true">' +
              '<path d="M30 78C18 70 5 60 5 46c0-8 6-14 13-14 5 0 9 3 12 7 3-4 7-7 12-7 7 0 13 6 13 14 0 14-13 24-25 32z" fill="' + GOLD + '" stroke="#6E4E1E" stroke-width="1"/>' +
              '<path d="M30 74C20 67 9 58 9 46c0-6 4-10 9-10 4 0 8 3 12 8 4-5 8-8 12-8 5 0 9 4 9 10 0 12-11 21-21 28z" fill="none" stroke="rgba(110,78,30,.45)" stroke-width=".7" stroke-dasharray="1.4 1.2"/>' +
              '<text x="30" y="53" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-style="italic" font-weight="600" font-size="12.5" fill="#4E3310" fill-opacity=".9">' + ini + '</text>' +
              '<path d="M30 58.5a2.3 2.3 0 00-1.2 4.3l-.8 4.2h4l-.8-4.2a2.3 2.3 0 00-1.2-4.3z" fill="#3A2610"/>' +
              '<path d="M14 40c3-4 7-4 9-2" fill="none" stroke="rgba(255,250,225,.75)" stroke-width="1.4" stroke-linecap="round"/>' +
              
            '</svg>' +
            '<i class="x44-sheen" aria-hidden="true"></i>' +
          '</button>' +
        '</div>' +
        '<button class="x44-key k-in k-in--fade" style="--d:1300ms" aria-label="Pegar a chave e fechar o cadeado">' +
          '<svg viewBox="0 0 60 20" aria-hidden="true"><path d="M11 3.6c-1.6-2.5-6-1.8-6 1.6 0 3.3 6 6.4 6 6.4s6-3.1 6-6.4c0-3.4-4.4-4.1-6-1.6z" transform="translate(-1 2) rotate(-90 11 7.6)" fill="none" stroke="' + GOLD2 + '" stroke-width="2.6"/>' +
            '<path d="M16 10h38M47 10v5M52 10v4M42 10v3" fill="none" stroke="' + GOLD2 + '" stroke-width="2.8" stroke-linecap="round"/></svg>' +
        '</button>' +
        '<div class="x44-splash" aria-hidden="true"><i></i><i></i><i></i></div>' +
        '<div class="x44-fim" aria-hidden="true"><svg viewBox="0 0 170 28"><use href="#k-flourish"/></svg><b>fim</b><span>(por enquanto) · vire a página</span></div>';
    },
    init: function (el, ctx) {
      el.classList.toggle('is-locked', !!ctx.store.locked);
    },
    enter: function (el, ctx) {
      var s = ctx.store, lock = el.querySelector('.x44-lock'), busy = false, press = null;
      if (s.locked) el.classList.add('is-locked');
      function close() {
        if (busy || s.locked) return;
        busy = true; ctx.lock(true);
        var R = ctx.reduced, step = function (fn, ms) { ctx.later(fn, R ? 0 : ms); };
        el.classList.add('is-keyin');            // a chave vai até o buraco (520 ms)
        ctx.sfx('tap');
        step(function () { el.classList.add('is-turn'); ctx.sfx('click'); }, 560);
        step(function () {                        // a alça desce: clique
          el.classList.add('is-shut'); ctx.sfx('lock');
          var q = K.pos(lock, el); K.burst(el, q.cx, q.y + q.h * .55, { n: 8, kind: 'spark', color: '#F3DDA0', spread: el.offsetWidth * .1, ctx: ctx });
        }, 900);
        step(function () { el.classList.add('is-throw'); ctx.sfx('whoosh'); }, 1500);   // arco até o mar (1.2 s)
        step(function () { el.classList.add('is-splash'); ctx.sfx('splash'); }, 2650);
        step(function () {
          s.locked = true; busy = false; ctx.lock(false);
          el.classList.add('is-locked', 'is-fresh');
          el.classList.remove('is-keyin', 'is-turn', 'is-shut', 'is-throw');
          ctx.sfx('chime');
          var ln = el.querySelector('.x44-line'), q = K.pos(ln, el);
          K.burst(el, q.cx, q.cy, { n: 12, spread: el.offsetWidth * .2, ctx: ctx });
        }, 3000);
      }
      ctx.on(lock, 'pointerdown', function (e) {
        if (s.locked || busy) return;
        press = { y: K.local(e, el).y, id: e.pointerId };
        try { lock.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
      });
      ctx.on(lock, 'pointermove', function (e) {
        if (!press || press.id !== e.pointerId) return;
        var dy = K.local(e, el).y - press.y;
        lock.style.setProperty('--pull', Math.max(0, Math.min(1, dy / (el.offsetWidth * .06))).toFixed(2));
        if (dy > el.offsetWidth * .05) { press = null; lock.style.removeProperty('--pull'); close(); }
      });
      var end = function () { press = null; lock.style.removeProperty('--pull'); };
      ctx.on(lock, 'pointerup', end); ctx.on(lock, 'pointercancel', end);
      ctx.on(lock, 'click', close);
      ctx.on('.x44-key', 'click', close);
    },
    leave: function (el, ctx) {
      el.classList.remove('is-keyin', 'is-turn', 'is-shut', 'is-throw', 'is-splash', 'is-fresh');
      el.classList.toggle('is-locked', !!ctx.store.locked);
    }
  });
})();
