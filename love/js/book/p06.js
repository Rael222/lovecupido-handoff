/* p06 · Cap. IV "A lua viu tudo" — a lua de 14/03/2023 (quarto minguante, ~52 % acesa, vista do hemisfério sul:
   parte acesa à direita) pintada por cima da lua cheia da cena. Debaixo dela, um medalhão de latão numa corrente.
   Toques: (1) puxar o medalhão para baixo (arrastar; ou tocar) → ele abre com a foto `retrato` e a data;
   (2) tocar na lua → passa pelas 8 fases (600 ms) e volta para a daquela noite; (3) tocar no céu → estrela cadente.
   Entrada: o terminador varre da lua cheia até a fase (600–1600 ms), o medalhão balança na corrente (2 s).
   Guarda `open`. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var LIT = K.def('p06-lit', '<radialGradient id="p06-lit" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#FFF8E4"/><stop offset=".6" stop-color="#F3DDAE"/><stop offset="1" stop-color="#D8B57A"/></radialGradient>');
  var MOON = { x: 50, y: 59.4, r: 16.8 };   // lua cheia da pintura (cqw)
  var CAP = 'foi assim que ela estava';
  // estado de uma fase: lado aceso (R/L), elipse clara ou escura e a largura da elipse (0..1)
  var SOUTH = true;   // hemisfério da cidade do primeiro encontro (lido em html())
  function phase(k, waxing) {
    // hemisfério sul: crescente acende pela esquerda, minguante pela direita (no norte, o contrário)
    return { side: (waxing === SOUTH) ? 'L' : 'R', lit: k >= .5, s: Math.max(.02, Math.abs(2 * k - 1)) };
  }
  function south(d) {
    var m = d.n.dayOne.moon;
    if (typeof m.southern === 'boolean') return m.southern;
    var lat = d.dayOne && d.dayOne.lat;
    return typeof lat === 'number' ? lat < 0 : true;
  }
  var CYCLE = [[0, true], [.25, true], [.5, true], [.75, true], [1, true], [.75, false], [.5, false], [.25, false]];

  LCBook.define('p06', {
    title: 'A lua viu tudo',
    paper: 'art',
    html: function (d, ctx) {
      SOUTH = south(d);
      var m = d.n.dayOne.moon, ph = phase(m.illumination / 100, m.waxing);
      return '' +
        K.art(d.book.art.lua, { kb: false }) +
        '<div class="k-scrim k-scrim--b x6-scrim" aria-hidden="true"></div>' +
        '<button class="x6-sky" aria-label="Tocar no céu para ver uma estrela cadente"></button>' +
        '<i class="x6-shoot" aria-hidden="true"></i>' +
        '<button class="x6-moon x6-' + ph.side + (ph.lit ? ' x6-gib' : '') + '" style="--s:' + ph.s.toFixed(3) + ';left:' + MOON.x + 'cqw;top:' + MOON.y + 'cqw;width:' + (MOON.r * 2) + 'cqw" aria-label="Tocar na lua para ver as fases">' +
          '<svg viewBox="-50 -50 100 100" aria-hidden="true">' +
            '<circle r="49" class="x6-dark"/>' +
            '<path class="x6-hl" d="M0-49A49 49 0 0 0 0 49z" fill="' + LIT + '"/>' +
            '<path class="x6-hr" d="M0-49A49 49 0 0 1 0 49z" fill="' + LIT + '"/>' +
            '<g><ellipse rx="49.3" ry="49.3" class="x6-el x6-el--lit" fill="' + LIT + '"/><ellipse rx="49.6" ry="49.6" class="x6-el x6-el--dark"/></g>' +
            '<g class="x6-cr"><circle cx="-14" cy="-16" r="10"/><circle cx="12" cy="-8" r="13"/><circle cx="-6" cy="14" r="8"/><circle cx="20" cy="20" r="6"/><circle cx="-24" cy="6" r="5"/><circle cx="4" cy="30" r="4"/></g>' +
            '<circle r="49" class="x6-rim"/>' +
          '</svg>' +
        '</button>' +
        '<p class="x6-cap k-hand" aria-live="polite">' + CAP + '</p>' +
        '<div class="x6-hang">' +
          '<div class="x6-swing">' +
            '<i class="x6-chain"></i>' +
            '<div class="x6-med">' +
              '<i class="x6-bail"></i>' +
              '<div class="x6-in">' + K.photo('retrato', { cls: 'x6-ph' }) + '</div>' +
              '<div class="x6-lid"><div class="x6-lf"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg><b>' + K.ini().join(' &amp; ') + '</b></div>' +
                '<div class="x6-lb"><span>' + d.fmt.full(d.start).replace(/\./g, ' · ') + '</span></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="x6-grab" data-nodrag data-tap role="button" tabindex="0" aria-label="Puxar o medalhão para abrir"></div>' +
        '</div>' +
        K.head({ eyebrow: K.chap(ctx) || 'Capítulo IV', title: 'A lua viu tudo', sub: m.name + ', ' + m.illumination + '% acesa', hint: 'Puxe o medalhão ou toque na lua', pos: 'low', cls: 'x6-head', d0: 80 }).replace('k-hint k-in" style="--d:380ms"', 'k-hint k-in" style="--d:2600ms"');
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x6-rm');
      if (ctx.store.open) el.classList.add('x6-now', 'is-open');
      void el.offsetWidth; el.classList.remove('x6-now');
      el.querySelector('.x6-grab').setAttribute('aria-label', ctx.store.open ? 'Fechar o medalhão' : 'Puxar o medalhão para abrir');
    },
    enter: function (el, ctx) {
      var d = ctx.d, m = d.n.dayOne.moon, R = ctx.reduced;
      var moon = el.querySelector('.x6-moon'), cap = el.querySelector('.x6-cap'), grab = el.querySelector('.x6-grab');
      var med = el.querySelector('.x6-med'), chain = el.querySelector('.x6-chain'), shoot = el.querySelector('.x6-shoot');
      var replay = function (n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
      var cqw = function () { return el.offsetWidth / 100 || 1; };

      /* ---- lua: 8 fases e volta */
      var cycling = false;
      function show(p) {
        moon.classList.toggle('x6-L', p.side === 'L'); moon.classList.toggle('x6-R', p.side === 'R');
        moon.classList.toggle('x6-gib', p.lit); moon.style.setProperty('--s', p.s.toFixed(3));
      }
      ctx.on(moon, 'click', function () {
        if (cycling) return; cycling = true;
        moon.classList.add('x6-man');
        cap.classList.remove('is-on');
        ctx.sfx('whoosh');
        var k = m.illumination / 100, start = Math.round(m.waxing ? 4 * k : 8 - 4 * k) % 8;
        for (var j = 0; j <= 8; j++) (function (j) {
          ctx.later(function () {
            if (j < 8) show(phase.apply(null, CYCLE[(start + 1 + j) % 8]));
            else { show(phase(m.illumination / 100, m.waxing)); replay(cap, 'is-on'); ctx.sfx('chime'); cycling = false; }
          }, R ? 0 : j * 75);
        })(j);
      });

      /* ---- céu: estrela cadente (no máximo uma a cada 1,5 s) */
      var lastShoot = -9999;
      ctx.on(el.querySelector('.x6-sky'), 'click', function (e) {
        if (ctx.t - lastShoot < 1500) return; lastShoot = ctx.t;
        var p = K.local(e, el);
        shoot.style.left = (p.x / cqw()) + 'cqw'; shoot.style.top = (p.y / cqw()) + 'cqw';
        replay(shoot, 'is-on'); ctx.sfx('sparkle');
      });

      /* ---- medalhão: puxar para baixo (ou tocar / Enter) */
      var drag = null;
      function setOpen(v) {
        ctx.store.open = v;
        el.classList.toggle('is-open', v);
        grab.setAttribute('aria-label', v ? 'Fechar o medalhão' : 'Puxar o medalhão para abrir');
        ctx.sfx(v ? 'unfold' : 'click');
        if (v) ctx.later(function () {
          var q = K.pos(med, el);
          K.burst(el, q.cx, q.cy, { n: 10, spread: el.offsetWidth * .16, ctx: ctx }); ctx.sfx('chime');
        }, R ? 0 : 420);
      }
      function pullTo(dy) {
        med.style.transform = 'translateY(' + dy.toFixed(2) + 'cqw)';
        chain.style.transform = 'scaleY(' + ((8 + dy) / 8).toFixed(3) + ')';
      }
      function release() {
        el.classList.remove('x6-drag');
        med.style.transform = ''; chain.style.transform = '';
      }
      ctx.on(grab, 'pointerdown', function (e) {
        if (e.button > 0) return;
        grab.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, y0: K.local(e, grab).y, dy: 0, moved: false };
        el.classList.add('x6-drag'); ctx.lock(true);
      });
      ctx.on(grab, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dy = (K.local(e, grab).y - drag.y0) / cqw();
        if (Math.abs(dy) > 1) drag.moved = true;
        dy = Math.max(0, Math.min(11, dy));
        if (dy > 7 && drag.dy <= 7) ctx.sfx('click');
        drag.dy = dy; pullTo(dy * (1 - dy / 40));
      });
      var up = function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dd = drag; drag = null; ctx.lock(false); release();
        if (!dd.moved) setOpen(!el.classList.contains('is-open'));      // toque simples
        else if (dd.dy > 6) setOpen(!el.classList.contains('is-open'));  // puxou o bastante
        else ctx.sfx('tap');
      };
      ctx.on(grab, 'pointerup', up);
      ctx.on(grab, 'pointercancel', up);
      ctx.on(grab, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!el.classList.contains('is-open')); } });
    },
    leave: function (el, ctx) {
      el.classList.remove('x6-drag');
      el.querySelector('.x6-med').style.transform = ''; el.querySelector('.x6-chain').style.transform = '';
      el.querySelector('.x6-shoot').classList.remove('is-on');
      var m = ctx.d.n.dayOne.moon, p = phase(m.illumination / 100, m.waxing), moon = el.querySelector('.x6-moon');
      moon.classList.toggle('x6-L', p.side === 'L'); moon.classList.toggle('x6-R', p.side === 'R');
      moon.classList.toggle('x6-gib', p.lit); moon.style.setProperty('--s', p.s.toFixed(3));
    }
  });
})();
