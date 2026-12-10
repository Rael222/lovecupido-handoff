/* p24 · Retrato a pinceladas — ateliê com cavalete; a tela tem só o esboço a lápis.
   Pintar com o dedo (ou deixar o pincel pintar sozinho): cada pincelada revela a foto `retrato` com bordas de cerdas.
   Com ≈85 % da tela coberta o retrato inteiro aparece e a Bia assina. Estado: ctx.store.done. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var GX = 16, GY = 19, GOAL = .85;
  var SKETCH = '<svg class="x24-sketch k-draw" viewBox="0 0 100 121" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M6 12h88M50 4v114" stroke-width=".35" opacity=".5"/>' +
    '<path d="M38 30c-11 1-17 12-16 25 1 12 8 21 17 21 10 0 16-10 16-23 0-13-7-23-17-23z" stroke-width=".7"/>' +
    '<path d="M63 33c-10 0-16 10-15 22 1 12 7 20 16 20 9-1 15-10 14-22-1-12-6-20-15-20z" stroke-width=".7"/>' +
    '<path d="M24 47c2-12 10-20 21-19M50 38c4-6 12-8 20-4" stroke-width=".55"/>' +
    '<path d="M8 117c2-20 12-34 28-38 6 3 12 3 17 0 5 3 11 3 16 0 15 4 24 18 25 38" stroke-width=".7"/>' +
    '<path d="M34 50c2-1 4-1 6 0M60 52c2-1 4-1 6 0M37 63c3 2 6 2 8 0M60 64c3 2 6 2 8 0" stroke-width=".5"/>' +
    '<path d="M12 100l6-6M14 106l8-8M70 96l7-7M74 103l8-8M80 108l6-6" stroke-width=".4" opacity=".7"/>' +
    '</g></svg>';
  var BRUSH = '<svg class="x24-brush" viewBox="0 0 40 40" aria-hidden="true"><path d="M30 4c3-2 6 1 4 4L19 25l-4-4z" fill="#8C5A3A"/><path d="M15 21l4 4-2 2-4-4z" fill="#C9A25E"/>' +
    '<path d="M13 23l4 4c-2 5-7 9-14 9 1-6 4-11 10-13z" fill="#8E2846"/><path d="M5 33c2-3 4-5 7-6" stroke="#5C0E24" stroke-width="1" fill="none" stroke-linecap="round"/></svg>';

  LCBook.define('p24', {
    title: 'Retrato a pinceladas',
    paper: 'art',
    html: function (d) {
      var h = K.art(d.book.art.quarto.replace(/[^\/]+$/, 'p24-atelie.jpg'));
      var cu = !!d.book.custom, w = d.book.who, city = d.book.city || {};
      var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
      var rd = String(d.pics.retrato.date || '').split('-');
      var stamp = rd.length === 3 ? MES[+rd[1] - 1] + ' · ' + rd[0] : 'mar · 2026';   // mês e ano da foto
      var eyebrow = cu ? 'Ateliê ' + K.esc(w.from.de + w.from.name) + (city.name ? ' · ' + K.esc(city.name) : '') : 'Ateliê da Bia · Salvador';
      h += '<i class="x24-scrim" aria-hidden="true"></i><i class="x24-sun" aria-hidden="true"></i><i class="x24-lamp" aria-hidden="true"></i>';
      h += K.head({ eyebrow: eyebrow, title: 'Retrato a pinceladas', orn: true, cls: 'x24-head' })
        .replace('</header>', K.hint('Pinte o retrato com o dedo', 2000) + '</header>');
      h += '<div class="x24-cv">' + SKETCH +
        '<canvas class="x24-paint" aria-hidden="true"></canvas><i class="x24-weave" aria-hidden="true"></i>' +
        '<p class="x24-sig" aria-hidden="true">' + (cu ? K.ini()[0] : 'B') + '. <small>' + stamp + '</small></p>' +
        '<div class="x24-pad" data-nodrag role="img" aria-label="Pintar o retrato com o pincel: ' + K.esc(d.pics.retrato.alt) + '"></div>' + BRUSH + '</div>';
      h += '<button class="x24-auto k-btn k-btn--ghost k-in k-in--fade" style="--d:1600ms">Deixar o pincel pintar</button>';
      h += '<p class="x24-note k-hand" aria-live="polite"></p>';
      return h;
    },
    init: function (el, ctx) {
      var self = this, cv = el.querySelector('.x24-paint'), wrap = el.querySelector('.x24-cv');
      K.draw(el.querySelector('.x24-sketch'), { start: 400, stagger: 140, min: 120, max: 320 });
      var st = { cv: cv, g: cv.getContext('2d'), mask: document.createElement('canvas'), img: new Image(), ready: false, cells: new Uint8Array(GX * GY), n: 0, done: !!ctx.store.done };
      el._x24 = st;
      function size() {
        var dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(40, Math.round(wrap.offsetWidth * dpr)), h = Math.max(48, Math.round(wrap.offsetHeight * dpr));
        if (cv.width === w && cv.height === h) return false;
        cv.width = st.mask.width = w; cv.height = st.mask.height = h; return true;
      }
      st.size = size;
      size();
      st.img.decoding = 'async';
      st.img.onload = function () { st.ready = true; if (st.done) self._full(el); };
      st.img.src = ctx.d.pics.retrato.src;
      if (st.done) el.classList.add('x24-done');
    },
    // desenha o quadro: máscara de pinceladas × foto
    _render: function (el) {
      var st = el._x24; if (!st || !st.ready) return;
      var g = st.g, w = st.cv.width, h = st.cv.height, im = st.img;
      var s = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s;
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
      g.drawImage(st.mask, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.drawImage(im, (w - iw) / 2, (h - ih) * .42, iw, ih);
      // véu quente de tinta a óleo
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(176,110,70,.10)'; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    },
    _full: function (el) {
      var st = el._x24; if (!st) return;
      st.size(); var m = st.mask.getContext('2d'); m.fillStyle = '#000'; m.fillRect(0, 0, st.mask.width, st.mask.height);
      this._render(el);
    },
    enter: function (el, ctx) {
      var self = this, st = el._x24, pad = el.querySelector('.x24-pad'), brush = el.querySelector('.x24-brush'), btn = el.querySelector('.x24-auto'), note = el.querySelector('.x24-note');
      if (!st) return;
      if (st.size()) { if (st.done) self._full(el); else self._render(el); }
      var mg = st.mask.getContext('2d'), last = null, dirty = false, lastSfx = -999, auto = null, painting = false;
      btn.textContent = st.done ? 'Apagar e pintar de novo' : 'Deixar o pincel pintar';
      function stamp(x, y, ang, r) {
        mg.save(); mg.translate(x, y); mg.rotate(ang);
        for (var k = 0; k < 5; k++) {
          var oy = (Math.random() - .5) * r * .9, rx = r * (.9 + Math.random() * .5), ry = r * (.22 + Math.random() * .2);
          mg.fillStyle = 'rgba(0,0,0,' + (.28 + Math.random() * .3).toFixed(2) + ')';
          mg.beginPath(); mg.ellipse((Math.random() - .5) * r * .4, oy, rx, ry, (Math.random() - .5) * .25, 0, Math.PI * 2); mg.fill();
        }
        mg.restore();
        var w = st.mask.width, h = st.mask.height, cx0 = Math.max(0, Math.floor((x - r) / w * GX)), cx1 = Math.min(GX - 1, Math.floor((x + r) / w * GX)),
          cy0 = Math.max(0, Math.floor((y - r * .8) / h * GY)), cy1 = Math.min(GY - 1, Math.floor((y + r * .8) / h * GY));
        for (var a = cy0; a <= cy1; a++) for (var b = cx0; b <= cx1; b++) { var i = a * GX + b; if (!st.cells[i]) { st.cells[i] = 1; st.n++; } }
        dirty = true;
      }
      function stroke(x, y, r) {
        if (!last) { stamp(x, y, 0, r); last = { x: x, y: y }; return; }
        var dx = x - last.x, dy = y - last.y, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), step = Math.max(1, r * .35), n = Math.ceil(dist / step);
        for (var j = 1; j <= n; j++) stamp(last.x + dx * j / n, last.y + dy * j / n, ang, r);
        last = { x: x, y: y };
        if (ctx.t - lastSfx > 260 && dist > 2) { ctx.sfx('pencil'); lastSfx = ctx.t; }
      }
      function moveBrush(px, py) { brush.style.transform = 'translate(' + px.toFixed(1) + 'px,' + (py - brush.offsetHeight).toFixed(1) + 'px)'; }
      function finish() {
        if (st.done) return;
        st.done = true; ctx.store.done = true; painting = false; auto = null; last = null;
        el.classList.remove('x24-painting');
        var t0 = ctx.t, id = ctx.frame(function (dt, t) {
          var k = Math.min(1, (t - t0) / (ctx.reduced ? 1 : 700));
          mg.fillStyle = 'rgba(0,0,0,' + (.08 + k * .5).toFixed(3) + ')'; mg.fillRect(0, 0, st.mask.width, st.mask.height); dirty = true;
          if (k >= 1) { ctx.clear(id); self._full(el); }
        });
        el.classList.add('x24-done'); ctx.sfx('success');
        btn.textContent = 'Apagar e pintar de novo';
        note.textContent = 'ficou parecido? eu pinto você de cor.';
        ctx.later(function () { var q = K.pos(el.querySelector('.x24-cv'), el); K.burst(el, q.cx, q.y + q.h * .15, { n: 14, kind: 'spark', spread: el.offsetWidth * .2, ctx: ctx }); }, 500);
      }
      function reset() {
        mg.clearRect(0, 0, st.mask.width, st.mask.height); st.cells.fill(0); st.n = 0; st.done = false; ctx.store.done = false;
        el.classList.remove('x24-done'); note.textContent = ''; dirty = true;
      }
      ctx.frame(function (dt) {
        if (auto) {
          auto.t += dt; var k = Math.min(1, auto.t / auto.ms), W = st.mask.width, H = st.mask.height;
          var rows = 8, f = k * rows, row = Math.min(rows - 1, Math.floor(f)), u = f - row, dir = row % 2 ? -1 : 1;
          var x = W * (.5 + dir * (u - .5) * 1.04) + Math.sin(auto.t / 90) * W * .02, y = H * (.06 + (row + u * .9) / rows * .94) + Math.sin(auto.t / 130) * H * .015;
          stroke(x, y, W * .11);
          var u2 = el.querySelector('.x24-cv'), sc = u2.offsetWidth / W; moveBrush(x * sc, y * sc);
          if (k >= 1) { auto = null; el.classList.remove('x24-painting'); finish(); }
        }
        if (dirty) { dirty = false; self._render(el); }
        if (!st.done && st.n / (GX * GY) >= GOAL && !auto) finish();
      });
      function pt(e) { var p = K.local(e, pad), sx = st.mask.width / p.w, sy = st.mask.height / p.h; moveBrush(p.x, p.y); return { x: p.x * sx, y: p.y * sy }; }
      ctx.on(pad, 'pointerdown', function (e) {
        if (auto) return;
        if (st.done) return;
        try { pad.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        ctx.lock(true); painting = true; last = null; el.classList.add('x24-painting');
        var q = pt(e); stroke(q.x, q.y, st.mask.width * .085); e.preventDefault();
      });
      ctx.on(pad, 'pointermove', function (e) { if (!painting) return; var q = pt(e); stroke(q.x, q.y, st.mask.width * .085); });
      var up = function () { if (!painting) return; painting = false; last = null; ctx.lock(false); el.classList.remove('x24-painting'); };
      ctx.on(pad, 'pointerup', up); ctx.on(pad, 'pointercancel', up);
      ctx.on(pad, 'click', function () { if (st.done) { note.textContent = 'já está assinado. quer outro? é só pedir no botão.'; } });
      ctx.on(btn, 'click', function () {
        if (auto) return;
        ctx.sfx('tap');
        if (st.done) reset();
        last = null; el.classList.add('x24-painting');
        if (ctx.reduced) { self._full(el); finish(); return; }
        auto = { t: 0, ms: 3500 };
      });
    },
    leave: function (el, ctx) {
      el.classList.remove('x24-painting');
      var st = el._x24; if (st && !st.done) ctx.store.done = false;
    }
  });
})();
