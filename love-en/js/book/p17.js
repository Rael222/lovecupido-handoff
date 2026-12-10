/* p17 · Programas pra dois (dupla, esquerda) — um expositor giratório de arame com oito postais de programas a dois,
   na orla da Barra ao entardecer. Arrastar na horizontal (ou tocar nas setas / no expositor) gira o carrossel com inércia;
   ele para sempre com um postal de frente, que vira "o próximo programa" (legenda embaixo e destaque na p18). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // postais (mesma ordem de d.book.dates): cena pintada da frente + rótulo curto escrito à mão (texto novo desta página)
  var CARDS = [
    { art: 'farol', label: 'Farol da Barra', pos: '50% 40%' },
    { art: 'natal', label: 'Fondue', pos: '40% 50%' },
    { art: 'buque', label: 'São Joaquim', pos: '50% 50%' },
    { art: 'colina', label: 'Morro', pos: '30% 50%' },
    { art: 'parque', label: 'Glauber', pos: '50% 45%' },
    { art: 'lanternas', label: 'Forró', pos: '50% 40%' },
    { art: 'quarto', label: 'Café na cama', pos: '70% 50%' },
    { art: 'lua', label: 'Sem celular', pos: '50% 35%' }
  ];
  var DONE = [true, true, false, true, false, false, false, true];   // programas já feitos (as fotos-prova estão na p18)
  var STEP = 45, N = 8;
  var mod = function (n, m) { return ((n % m) + m) % m; };
  var ease = function (k) { return 1 - Math.pow(1 - k, 3); };

  // presente de cliente: rótulo = começo do título do programa; nada feito ainda (as provas são do exemplo)
  var cust = function (d) { return !!(d.book && d.book.custom); };
  var nDates = function (d) { return Math.max(1, Math.min(N, (d.book.dates || []).length)); };
  function label(d, c, i) {
    if (!cust(d)) return c.label;
    var t = (d.book.dates || [])[i % nDates(d)] || {};
    return K.esc(d.book.short(t.title || '', 14));
  }
  function card(d, c, i, small) {
    var src = d.book.art[c.art] || '';
    return '<div class="x17-c' + (small ? ' x17-c--s' : '') + '" style="--i:' + i + '">' +
      '<div class="x17-f" style="--img:url(\'' + K.esc(src) + '\');background-position:' + (small ? (i * 13 % 100) + '% ' + (30 + i * 7 % 50) + '%' : c.pos) + '">' +
        '<s></s>' + (small ? '' : '<em>nº ' + (cust(d) ? i % nDates(d) + 1 : i + 1) + '</em><b>' + label(d, c, i) + '</b>') +
      '</div><div class="x17-b"><i></i></div></div>';
  }
  function caption(d, i) {
    if (cust(d)) {
      var n = nDates(d), j = i % n, u = (d.book.dates || [])[j] || {};
      return '<small>Postal nº ' + (j + 1) + ' de ' + n + ' · <u>ainda não</u></small><span>' + K.esc(u.title || '') + '</span>';
    }
    var t = d.book.dates[i] || {};
    return '<small>Postal nº ' + (i + 1) + ' de ' + N + (DONE[i] ? ' · <u>já fizemos</u>' : ' · <u>ainda não</u>') + '</small><span>' + K.esc(t.title || '') + '</span>';
  }

  LCBook.define('p17', {
    paper: 'art',
    html: function (d, ctx) {
      var a = '', b = '';
      for (var i = 0; i < N; i++) { a += card(d, CARDS[i], i); b += card(d, CARDS[(i + 3) % N], i, true); }
      var w = d.book.who, eb = cust(d) ? K.chap(ctx, w.from.name.length > 9 ? 'postais' : 'postais ' + K.esc(w.from.de + w.from.name)) : K.chap(ctx, 'postais da Bia');
      return '' +
        K.art(d.book.art.ponte.replace('ponte.jpg', 'p17-orla.jpg'), { cls: 'x17-bg' }) +
        // vida: o mar pisca ao entardecer e os lampiões respiram
        K.glints({ x: 79, y: 70, w: 20, h: 26, n: 7, z: 1 }) + K.glow({ x: 17, y: 66, s: 11, z: 1 }) + K.glow({ x: 92, y: 72, s: 10, z: 1 }) +
        '<div class="k-scrim k-scrim--t x17-scrim" aria-hidden="true"></div>' +
        K.head({ eyebrow: eb, title: 'Programas pra dois', cls: 'x17-head' }) +
        '<div class="x17-stage" aria-hidden="true"><div class="x17-rig">' +
          '<svg class="x17-top" viewBox="0 0 60 40"><path d="M6 30C6 18 18 16 22 24M54 30c0-12-12-14-16-6" fill="none" stroke="#C9A25E" stroke-width="1.6" stroke-linecap="round"/>' +
            '<path d="M30 36S16 27 16 18.5A7.3 7.3 0 0130 15a7.3 7.3 0 0114 3.5C44 27 30 36 30 36z" fill="#8E2846" stroke="#E7C27A" stroke-width="1.6"/>' +
            '<path d="M30 30s-7-5-7-10a3.6 3.6 0 017-1.6" fill="none" stroke="#F3DDA0" stroke-width=".9" opacity=".8"/></svg>' +
          '<i class="x17-pole"></i>' +
          '<div class="x17-ring x17-ring--a"><i class="x17-tray"></i>' + a + '</div>' +
          '<div class="x17-ring x17-ring--b"><i class="x17-tray"></i>' + b + '</div>' +
          '<svg class="x17-feet" viewBox="0 0 60 16"><path d="M30 1v5M30 6C22 7 12 10 5 14M30 6c8 1 18 4 25 8M30 6v9" fill="none" stroke="#2E2238" stroke-width="1.8" stroke-linecap="round"/>' +
            '<circle cx="5" cy="14" r="1.8" fill="#C9A25E"/><circle cx="55" cy="14" r="1.8" fill="#C9A25E"/><circle cx="30" cy="15" r="1.8" fill="#C9A25E"/></svg>' +
        '</div></div>' +
        '<div class="x17-hit" data-nodrag data-tap role="button" tabindex="0" aria-label="Girar o expositor de postais"></div>' +
        '<div class="x17-bar k-in" style="--d:900ms">' +
          '<button class="x17-arw x17-arw--p" aria-label="Girar para o postal anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
          '<p class="x17-cap" aria-live="polite">' + caption(d, 0) + '</p>' +
          '<button class="x17-arw x17-arw--n" aria-label="Girar para o próximo postal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
        '</div>' +
        K.hint('Arraste o expositor para girar os postais', 2400).replace('k-hint', 'k-hint x17-hint');
    },
    init: function (el, ctx) {
      var S = ctx.store, idx = S.rackIndex || 0;
      el._x17 = { A: -idx * STEP };
      render(el, -idx * STEP);
      el.querySelector('.x17-cap').innerHTML = caption(ctx.d, idx);
      ctx.shared.p17rack = idx;
    },
    enter: function (el, ctx) {
      var st = el._x17 || (el._x17 = { A: 0 }), S = ctx.store;
      var hit = el.querySelector('.x17-hit'), cap = el.querySelector('.x17-cap');
      var anim = null, lastPass = 0, lastFront = front(st.A);

      function front(A) { return mod(Math.round(-A / STEP), N); }
      function set(A, quiet) {
        st.A = A; render(el, A);
        var f = front(A);
        if (f !== lastFront) { lastFront = f; if (!quiet && ctx.t - lastPass > 70) { lastPass = ctx.t; ctx.sfx('click'); } }
      }
      function settle() {
        var i = front(st.A);
        if (S.rackIndex !== i || !S.seenOnce) {
          S.rackIndex = i; S.seenOnce = 1;
        }
        ctx.shared.p17rack = i;
        try { window.dispatchEvent(new CustomEvent('lcbook:p17', { detail: i })); } catch (e) { /* nada */ }
        cap.innerHTML = caption(ctx.d, i);
        cap.classList.remove('is-new'); void cap.offsetWidth; cap.classList.add('is-new');
        var c = el.querySelectorAll('.x17-ring--a .x17-c')[i];
        if (c) { c.classList.remove('is-pick'); void c.offsetWidth; c.classList.add('is-pick'); }
        ctx.sfx('card');
      }
      function spinTo(target, ms, quiet, done) {
        if (anim) ctx.clear(anim);
        var from = st.A, t0 = ctx.t;
        if (ctx.reduced || ms <= 0) { set(target, true); anim = null; if (done) done(); return; }
        anim = ctx.frame(function (dt, t) {
          var k = Math.min(1, (t - t0) / ms);
          set(from + (target - from) * ease(k), quiet);
          if (k >= 1) { ctx.clear(anim); anim = null; if (done) done(); }
        });
      }
      function step(dir) {
        var target = Math.round(st.A / STEP) * STEP - dir * STEP;
        ctx.sfx('tap');
        spinTo(target, 650, false, settle);
      }

      // entrada: o expositor dá uma volta inteira e para no postal da vez
      if (!ctx.reduced) {
        var goal = st.A;
        set(goal + 360, true);
        ctx.later(function () { spinTo(goal, 1600, true, function () { cap.classList.add('is-new'); }); }, 250);
      }

      // arrastar com inércia
      var drag = null;
      ctx.on(hit, 'pointerdown', function (e) {
        if (e.button > 0) return;
        if (anim) { ctx.clear(anim); anim = null; }
        try { hit.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        var p = K.local(e, hit);
        drag = { x: p.x, x0: p.x, A0: st.A, t: ctx.t, v: 0, moved: 0, w: el.offsetWidth || 1, last: performance.now() };
        ctx.lock(true);
      });
      ctx.on(hit, 'pointermove', function (e) {
        if (!drag) return;
        var p = K.local(e, hit), dx = p.x - drag.x, now = performance.now(), dtm = Math.max(1, now - drag.last);
        drag.moved += Math.abs(dx); drag.x = p.x; drag.last = now;
        var dA = dx * 215 / drag.w;   // ≈ 360° por volta inteira do anel (raio ~26cqw)
        drag.v = drag.v * .6 + (dA / dtm) * .4;
        set(st.A + dA);
      });
      function up() {
        if (!drag) return;
        var g = drag; drag = null; ctx.lock(false);
        if (g.moved < 6) { step(1); return; }
        var v = Math.max(-1.6, Math.min(1.6, g.v));          // graus por ms
        var proj = st.A + v * 400;                             // inércia τ = 400 ms
        var target = Math.round(proj / STEP) * STEP;
        var ms = Math.min(1500, 450 + Math.abs(target - st.A) * 4);
        spinTo(target, ms, false, settle);
      }
      ctx.on(hit, 'pointerup', up);
      ctx.on(hit, 'pointercancel', up);
      ctx.on(hit, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(1); } });
      ctx.on(el.querySelector('.x17-arw--p'), 'click', function () { step(-1); });
      ctx.on(el.querySelector('.x17-arw--n'), 'click', function () { step(1); });
    },
    leave: function (el, ctx) {
      var st = el._x17; if (!st) return;
      var A = Math.round(st.A / STEP) * STEP; st.A = A; render(el, A);   // a cópia na folha sai parada num postal
      el.querySelector('.x17-cap').innerHTML = caption(ctx.d, mod(Math.round(-A / STEP), N));
    }
  });

  // aplica o ângulo: gira os dois anéis e escurece os postais que ficam de costas / de lado
  function render(el, A) {
    var a = el.querySelector('.x17-ring--a'), b = el.querySelector('.x17-ring--b');
    if (!a) return;
    a.style.transform = 'rotateY(' + A.toFixed(2) + 'deg)';
    b.style.transform = 'rotateY(' + (A + 22.5).toFixed(2) + 'deg)';
    var ca = a.children, cb = b.children, j;
    for (j = 1; j < ca.length; j++) shade(ca[j], A + (j - 1) * STEP);
    for (j = 1; j < cb.length; j++) shade(cb[j], A + 22.5 + (j - 1) * STEP);
  }
  function shade(c, ang) {
    var k = (1 - Math.cos(ang * Math.PI / 180)) / 2;   // 0 de frente · 1 de costas
    c.style.setProperty('--sh', (k * .62).toFixed(3));
  }
})();
