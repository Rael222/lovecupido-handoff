/* p27 · O que o escuro guarda (dupla, esq.) — o quarto às escuras; arraste o facho da lanterna
   para achar 8 bilhetinhos escondidos (d.book.secrets). Parar o facho 300 ms num bilhete = achado
   (fica aceso, contador sobe). Os oito → a luz volta pela metade. O flash da câmera da p28 ilumina tudo por 1,2 s.
   Estado: ctx.store.found[], ctx.store.beam {x,y}. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // bilhetes: x, y, largura (cqw), giro — cada um num canto do quarto pintado
  var NOTES = [[66, 112.5, 26, 3], [40, 43, 26, -3], [6, 59, 26, 2.5], [12, 33, 24, -4.5], [67, 57.5, 25, 4], [12, 95.5, 28, -2], [34, 120.5, 30, 1.5], [40, 77.5, 27, -1.5]];
  var TOP = 26, BOT = 10, H = 141.42, R = 23, START = { x: 52, y: 106 };
  var TOT = 8;   // bilhetes no quarto: até 8 (presente de cliente: quantos segredos escreveu; definido no html)
  function counter(n) { return n >= TOT ? TOT + ' de ' + TOT + ' · mais nenhum segredo' : n + ' de ' + TOT + (TOT === 1 ? ' segredo' : ' segredos'); }

  LCBook.define('p27', {
    title: 'O que o escuro guarda',
    paper: 'dark',
    html: function (d) {
      var S = d.book.secrets, h = K.art(d.book.art.quarto.replace(/[^\/]+$/, 'p27-quarto-parede.jpg'), { cls: 'x27-art' });
      h += '<div class="x27-dark" style="--x:' + START.x + 'cqw;--y:' + START.y + 'cqw;--r:' + R + 'cqw" aria-hidden="true"></div>';
      h += '<i class="x27-glow" style="transform:translate(' + START.x + 'cqw,' + START.y + 'cqw)" aria-hidden="true"></i>';
      TOT = Math.max(1, Math.min(NOTES.length, S.length));
      NOTES.slice(0, TOT).forEach(function (n, i) {
        h += '<p class="x27-note" data-i="' + i + '" style="left:' + n[0] + 'cqw;top:' + n[1] + 'cqw;width:' + n[2] + 'cqw;--r:' + n[3] + 'deg;opacity:0"><i class="k-tape k-tape--' + ['gold', 'sage', 'plum'][i % 3] + '" style="--r:' + (-n[3] * 2 - 3) + 'deg;--w:9cqw;--y:-1.6cqw"></i>' + K.esc(S[i % S.length] || '') + '</p>';
      });
      h += K.head({ eyebrow: 'Só com a lanterna', title: 'O que o escuro guarda', orn: true, cls: 'x27-head' })
        .replace('</header>', K.hint('Arraste a luz da lanterna', 1600) + '<p class="x27-end k-hand">Agora você sabe tudo. Quase tudo.</p></header>');
      h += '<div class="x27-pad" data-nodrag tabindex="0" aria-label="Arrastar a luz da lanterna pelo quarto escuro (Enter leva a luz ao próximo segredo)"></div>';
      h += '<p class="x27-count k-in k-in--fade" style="--d:1800ms" aria-live="polite">' + counter(0) + '</p>';
      return h;
    },
    init: function (el, ctx) {
      var f = ctx.store.found || [], b = ctx.store.beam || START;
      f.forEach(function (i) { el.querySelector('.x27-note[data-i="' + i + '"]').classList.add('is-found'); });
      el.querySelector('.x27-count').textContent = counter(f.length);
      if (f.length >= TOT) el.classList.add('x27-all');
      this._place(el, b.x, b.y, R);
    },
    _place: function (el, x, y, r) {
      var dk = el.querySelector('.x27-dark'), gl = el.querySelector('.x27-glow'), notes = el.querySelectorAll('.x27-note');
      dk.style.setProperty('--x', x.toFixed(2) + 'cqw'); dk.style.setProperty('--y', y.toFixed(2) + 'cqw'); if (r != null) dk.style.setProperty('--r', r + 'cqw');
      gl.style.transform = 'translate(' + x.toFixed(2) + 'cqw,' + y.toFixed(2) + 'cqw)';
      var on = r == null ? 1 : r / R;
      for (var i = 0; i < notes.length; i++) {
        var n = NOTES[i], w = n[2], hh = notes[i].offsetHeight / ((el.offsetWidth || 1) / 100) || 14;
        var dx = Math.max(n[0] - x, 0, x - (n[0] + w)), dy = Math.max(n[1] - y, 0, y - (n[1] + hh)), d = Math.sqrt(dx * dx + dy * dy);
        var lit = Math.max(0, Math.min(1, 1 - (d - 3) / 13)) * on;
        if (notes[i].classList.contains('is-found')) lit = Math.max(lit, .82);
        var o = +notes[i].style.opacity || 0;
        if (Math.abs(o - lit) > .015) notes[i].style.opacity = lit.toFixed(3);
      }
    },
    enter: function (el, ctx) {
      var self = this, pad = el.querySelector('.x27-pad'), cnt = el.querySelector('.x27-count'), notes = el.querySelectorAll('.x27-note');
      var found = ctx.store.found || (ctx.store.found = []);
      var b = ctx.store.beam || { x: START.x, y: START.y }, tgt = { x: b.x, y: b.y }, cur = { x: b.x, y: b.y }, r = 0, dwell = -1, dwellT = 0, down = false;
      ctx.store.beam = b;
      self._place(el, cur.x, cur.y, 0);
      // a lanterna acende piscando
      var blink = ctx.reduced ? [[0, R]] : [[700, R], [790, 0], [860, R], [930, R * .55], [1000, R]];
      blink.forEach(function (s) { ctx.later(function () { r = s[1]; self._place(el, cur.x, cur.y, r); if (s[1] === R && s[0] === 700) ctx.sfx('click'); }, s[0]); });
      function hit(x, y) {
        for (var i = 0; i < notes.length; i++) {
          var n = NOTES[i], hh = notes[i].offsetHeight / (el.offsetWidth / 100);
          if (x > n[0] - 1 && x < n[0] + n[2] + 1 && y > n[1] - 1 && y < n[1] + hh + 1) return i;
        }
        return -1;
      }
      function find(i) {
        if (found.indexOf(i) >= 0) return;
        found.push(i); notes[i].classList.add('is-found'); ctx.sfx('sparkle');
        cnt.textContent = counter(found.length);
        var q = K.pos(notes[i], el); K.burst(el, q.cx, q.cy, { n: 8, kind: 'spark', color: '#F3DDA0', spread: el.offsetWidth * .1, ctx: ctx });
        if (found.length >= TOT) ctx.later(function () { el.classList.add('x27-all'); ctx.sfx('success'); }, 500);
      }
      ctx.frame(function (dt, t) {
        var k = ctx.reduced ? 1 : 1 - Math.exp(-dt / 70);
        var wob = down || ctx.reduced ? 0 : 1;
        var tx = tgt.x + Math.sin(t / 700) * .35 * wob, ty = tgt.y + Math.cos(t / 900) * .3 * wob;
        cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k;
        self._place(el, cur.x, cur.y, r);
        if (r < R * .9) return;
        var i = hit(cur.x, cur.y);
        if (i !== dwell) { dwell = i; dwellT = 0; }
        else if (i >= 0 && found.indexOf(i) < 0) { dwellT += dt; if (dwellT >= 300) find(i); }
      });
      function pt(e) { var p = K.local(e, pad); return { x: Math.max(2, Math.min(98, p.fx * 100)), y: TOP + Math.max(0, Math.min(1, p.fy)) * (H - TOP - BOT) }; }
      ctx.on(pad, 'pointerdown', function (e) {
        try { pad.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        down = true; ctx.lock(true); var q = pt(e); tgt.x = b.x = q.x; tgt.y = b.y = q.y; e.preventDefault();
      });
      ctx.on(pad, 'pointermove', function (e) { if (!down) return; var q = pt(e); tgt.x = b.x = q.x; tgt.y = b.y = q.y; });
      var up = function () { if (!down) return; down = false; ctx.lock(false); };
      ctx.on(pad, 'pointerup', up); ctx.on(pad, 'pointercancel', up);
      ctx.on(pad, 'keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault();
        for (var j = 0; j < 8; j++) if (found.indexOf(j) < 0) { var n = NOTES[j]; tgt.x = b.x = n[0] + n[2] / 2; tgt.y = b.y = n[1] + 5; return; }
      });
      // flash da câmera (p28) ilumina o quarto todo
      var flash = function () { el.classList.remove('x27-flash'); void el.offsetWidth; el.classList.add('x27-flash'); ctx.later(function () { el.classList.remove('x27-flash'); }, 1300); };
      ctx.shared.g4flash27 = flash; this._flash = flash;
    },
    leave: function (el, ctx) {
      if (ctx.shared.g4flash27 === this._flash) ctx.shared.g4flash27 = null;
      el.classList.remove('x27-flash');
      var b = ctx.store.beam || START; this._place(el, b.x, b.y, R);
    }
  });
})();
