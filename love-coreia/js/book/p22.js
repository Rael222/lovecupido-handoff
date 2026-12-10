/* p22 · Coisas que eu guardo (dupla, direita) — a caixinha de música no mesmo aparador da p21.
   A tampa abre na entrada (forro de veludo com o retrato do réveillon), o casalzinho sobe no prato giratório.
   Girar a manivela (arrasto circular) ou tocar nela (ela gira sozinha por 3 s): o casal dança, o cilindro de pinos roda,
   notinhas sobem e a caixinha toca. A cada cinco voltas, uma frase escrita à mão. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // frases desta página (texto novo): aparecem a cada 5 voltas acumuladas
  var LINES = ['essa é a nossa.', 'toca de novo? eu nunca canso.', 'dança comigo na cozinha hoje?', 'é você, em qualquer volta.'];
  var NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5a3 3 0 11-2-2.83V4l11-2v12.5a3 3 0 11-2-2.83V6.3L9 7.6z" fill="currentColor"/></svg>';

  LCBook.define('p22', {
    paper: 'art',
    html: function (d) {
      var s = d.song || {};
      return '' +
        K.art(d.book.art.quarto.replace('quarto-noite.jpg', 'p22-quarto.jpg'), { cls: 'x22-bg' }) +
        '<div class="k-scrim k-scrim--t x22-scrim" aria-hidden="true"></div>' +
        K.head({ eyebrow: 'e uma caixinha que toca', title: 'Dá corda, amor', cls: 'x22-head' }) +
        K.hint('Gire a manivela da caixinha', 2200).replace('k-hint', 'k-hint x22-hint') +
        '<div class="x22-box">' +
          '<div class="x22-well" aria-hidden="true">' +
            '<div class="x22-cyl"><i class="x22-pins"></i></div><i class="x22-comb"></i>' +
          '</div>' +
          '<div class="x22-lid" aria-hidden="true">' +
            '<div class="x22-lid-in"><div class="x22-oval">' + K.photo('reveillon', { cls: 'x22-pic' }) + '</div><i class="x22-gleam"></i></div>' +
            '<div class="x22-lid-out"><svg viewBox="0 0 24 24"><use href="#k-heart"/></svg></div>' +
          '</div>' +
          '<div class="x22-plate" aria-hidden="true"><i class="x22-disc"></i>' +
              '<svg class="x22-couple" viewBox="0 0 40 60"><g>' +
                '<path d="M15.5 13c-3.4.8-4.6 7-4 15l-6.5 21c5 3.4 15 3.4 20 0l-6-21c.6-7-.4-14-3.5-15z" fill="#8E2846"/>' +
                '<path d="M8.5 48.6c5 2.6 13 2.6 17.5.2" stroke="#F3DDA0" stroke-width=".8" fill="none"/>' +
                '<circle cx="15" cy="9" r="3.4" fill="#F4E7D3"/><path d="M12 7.5c1-3.6 5.6-3.8 6.6-.4-1.6-1-4.4-1.2-6.6.4z" fill="#3A1E26"/>' +
                '<path d="M25.6 11.4c3.6.8 4.6 8 3.8 18.6l.8 22.6h-3.1L25 37l-2.2 15.6h-3.1l1-22.6c-.8-9.2.6-17.8 4.9-18.6z" fill="#2E2238"/>' +
                '<circle cx="25.4" cy="7" r="3.5" fill="#F4E7D3"/><path d="M22 6c.6-3.4 6-4 6.8-.2-2-.8-4.6-.8-6.8.2z" fill="#3A1E26"/>' +
                '<path d="M17.5 16.5c2.4 1.6 4.6 1.6 7 0M19 22c1.6.4 2.6 1.4 4 1" stroke="#F4E7D3" stroke-width="1.6" stroke-linecap="round" fill="none"/>' +
              '</g></svg>' +
            '</div>' +
          '<div class="x22-front">' +
            '<i class="x22-feet" aria-hidden="true"></i>' +
            '<div class="x22-plaque"><b>' + K.esc(s.title || 'A nossa música') + '</b><small>' + K.esc(s.playlist || '') + '</small></div>' +
          '</div>' +
          '<div class="x22-crank" aria-hidden="true"><i class="x22-hub"></i><div class="x22-arm"><i class="x22-knob"></i></div></div>' +
          '<div class="x22-hit" data-tap data-nodrag role="button" tabindex="0" aria-label="Girar a manivela da caixinha de música"></div>' +
        '</div>' +
        '<div class="x22-notes" aria-hidden="true"></div>' +
        '<p class="x22-line k-hand" aria-live="polite"></p>' +
        '<i class="x22-mote" style="--mx:14cqw;--my:50cqw;--t:11s;--dl:-2s" aria-hidden="true"></i><i class="x22-mote" style="--mx:26cqw;--my:38cqw;--t:9s;--dl:-6s" aria-hidden="true"></i>' +
        '<i class="x22-mote" style="--mx:86cqw;--my:44cqw;--t:12s;--dl:-1s" aria-hidden="true"></i>';
    },
    init: function (el, ctx) {
      var S = ctx.store;
      if (S.ang) apply(el, S.ang);
      var turns = Math.floor((S.total || 0) / 360);
      if (turns >= 5) el.querySelector('.x22-line').textContent = LINES[Math.min(LINES.length - 1, Math.floor(turns / 5) - 1)];
      if (turns >= 5) el.querySelector('.x22-line').classList.add('is-on');
    },
    enter: function (el, ctx) {
      var S = ctx.store, hit = el.querySelector('.x22-hit'), notes = el.querySelector('.x22-notes'), line = el.querySelector('.x22-line');
      var ang = S.ang || 0, step = 0, auto = null, lastMusic = -2000, g = null;
      S.total = S.total || 0;

      function turn(dA) {
        ang += dA; S.ang = ang; S.total += Math.abs(dA);
        apply(el, ang);
        var q = Math.floor(S.total / 90);
        if (q > step) {
          step = q;
          spawn();
          if (q % 4 === 0) {
            if (ctx.t - lastMusic > 850) { lastMusic = ctx.t; ctx.sfx('music'); }
            var turns = q / 4;
            if (turns % 5 === 0) {
              line.textContent = LINES[Math.min(LINES.length - 1, turns / 5 - 1)];
              line.classList.remove('is-on'); void line.offsetWidth; line.classList.add('is-on');
              ctx.sfx('sparkle');
            }
          } else ctx.sfx('click');
        }
      }
      step = Math.floor(S.total / 90);
      function spawn() {
        if (ctx.reduced) return;
        var n = document.createElement('i');
        n.className = 'x22-note';
        n.style.setProperty('--nx', (Math.random() * 14 - 7).toFixed(1) + 'cqw');
        n.style.setProperty('--nr', (Math.random() * 50 - 25).toFixed(0) + 'deg');
        n.style.left = (36 + Math.random() * 30).toFixed(1) + 'cqw';
        n.innerHTML = NOTE; notes.appendChild(n);
        if (notes.children.length > 10) notes.firstChild.remove();
        ctx.later(function () { n.remove(); }, 2000);
      }
      function stopAuto() { if (auto) { ctx.clear(auto); auto = null; el.classList.remove('x22-playing'); } }
      function autoTurn() {
        stopAuto();
        var t0 = ctx.t, dur = ctx.reduced ? 0 : 3000, done = 0, total = 3 * 360;
        el.classList.add('x22-playing'); ctx.sfx('music'); lastMusic = ctx.t;
        if (!dur) { turn(total); el.classList.remove('x22-playing'); return; }
        auto = ctx.frame(function (dt, t) {
          var k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          var want = total * e; turn(want - done); done = want;
          if (k >= 1) stopAuto();
        });
      }
      function center() { return { x: hit.offsetWidth / 2, y: hit.offsetHeight / 2 }; }
      ctx.on(hit, 'pointerdown', function (e) {
        if (e.button > 0) return;
        stopAuto();
        try { hit.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        var p = K.local(e, hit), c = center();
        g = { a: Math.atan2(p.y - c.y, p.x - c.x), moved: 0 };
        el.classList.add('x22-playing'); ctx.lock(true);
      });
      ctx.on(hit, 'pointermove', function (e) {
        if (!g) return;
        var p = K.local(e, hit), c = center(), a = Math.atan2(p.y - c.y, p.x - c.x), d = a - g.a;
        if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
        g.a = a; g.moved += Math.abs(d);
        turn(d * 180 / Math.PI);
      });
      function up() {
        if (!g) return; var w = g; g = null; ctx.lock(false); el.classList.remove('x22-playing');
        if (w.moved < .25) autoTurn();
      }
      ctx.on(hit, 'pointerup', up); ctx.on(hit, 'pointercancel', up);
      ctx.on(hit, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoTurn(); } });
    },
    leave: function (el) {
      el.classList.remove('x22-playing');
      el.querySelector('.x22-notes').innerHTML = '';
    }
  });

  // manivela no ângulo da volta; o casal gira 1,5× mais rápido; o cilindro de pinos rola
  function apply(el, ang) {
    el.querySelector('.x22-arm').style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    el.querySelector('.x22-couple').style.transform = 'rotateY(' + (ang * 1.5).toFixed(1) + 'deg)';
    el.querySelector('.x22-pins').style.transform = 'translateX(' + (-((ang / 360 * 6) % 6 + 6) % 6).toFixed(2) + 'cqw)';
  }
})();
