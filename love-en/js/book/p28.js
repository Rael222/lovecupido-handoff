/* p28 · O que o escuro guarda (dupla, dir.) — no escuro, uma câmera instantânea em cima da cômoda.
   Toque na câmera: flash branco (160 ms), o quarto fica claro por 1,2 s (na p27 também, se estiver à vista)
   e uma foto sai pela fenda e se revela em 2 s. Três fotos no filme; depois disso o flash continua, a foto não.
   Estado: ctx.store.shots (0..3). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // foto, legenda, pouso (x, y, giro)
  var SHOTS = [['barco', 'no barco, 2025', 8, 102, -7], ['chuva', 'chuva lá fora', 63, 100.5, 6.5], ['pelo', 'Pelô, 12 de junho', 36.5, 106, -2]];
  var SLOT = { x: 37.5, y: 96 };   // canto sup. esq. da foto quando ainda está na fenda
  var LINES = ['', 'saiu! balança que revela mais rápido.', 'mais uma. essa ficou tremida, mas fica.', 'última do filme. guarda essa.', 'acabou o filme. o resto a gente tira junto.'];
  var CAMERA = '<svg viewBox="0 0 200 140" aria-hidden="true">' +
    '<rect x="40" y="12" width="78" height="28" rx="9" fill="#E9DCC6"/><rect x="128" y="18" width="46" height="20" rx="4" fill="#CFD3DA"/>' +
    '<rect x="131" y="21" width="40" height="14" rx="2" fill="#F4F6FA" opacity=".85"/><path d="M134 24h34M134 28h34M134 32h34" stroke="#B9BEC8" stroke-width="1"/>' +
    '<circle cx="28" cy="25" r="8" fill="#B5304F"/><circle cx="26" cy="23" r="3" fill="#E8708C" opacity=".7"/>' +
    '<rect x="8" y="30" width="184" height="106" rx="16" fill="#EFE4D0"/>' +
    '<path d="M8 96h184v24a16 16 0 01-16 16H24A16 16 0 018 120z" fill="#6A1E34"/>' +
    '<rect x="8" y="90" width="184" height="6" fill="#C9A25E"/>' +
    '<rect x="52" y="17" width="22" height="16" rx="3" fill="#2A1E24"/><rect x="55" y="20" width="9" height="6" rx="1.5" fill="#6E6A80" opacity=".8"/>' +
    '<circle cx="100" cy="80" r="40" fill="#2A1E24"/><circle cx="100" cy="80" r="33" fill="none" stroke="#C9A25E" stroke-width="5"/>' +
    '<circle cx="100" cy="80" r="24" fill="#16121C"/><circle cx="100" cy="80" r="15" fill="#2C2840"/><circle cx="92" cy="72" r="6" fill="#fff" opacity=".22"/><circle cx="108" cy="88" r="2.5" fill="#fff" opacity=".14"/>' +
    '<rect x="36" y="124" width="128" height="5" rx="2.5" fill="#2A0A16"/>' +
    '<text x="166" y="112" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="10" fill="#F3DDA8">{INI}</text>' +
    '<text x="34" y="112" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="7" letter-spacing="1.5" fill="#F3DDA8">{DM}</text>' +
    '</svg>';
  // gravação da câmera: iniciais do casal e o dia de vocês (dd·mm)
  function camera(d) {
    var st = d.start || new Date(2023, 2, 14), two = function (n) { return (n < 10 ? '0' : '') + n; };
    return CAMERA.replace('{INI}', K.ini().join('&amp;')).replace('{DM}', two(st.getDate()) + '·' + two(st.getMonth() + 1));
  }

  LCBook.define('p28', {
    title: 'O que o escuro guarda',
    paper: 'dark',
    html: function (d) {
      var h = K.art(d.book.art.quarto, { cls: 'x28-art' });
      var cu = !!d.book.custom, M = K.slots(SHOTS.map(function (s) { return s[0]; }));
      h += '<div class="x28-dark" aria-hidden="true"></div>';
      SHOTS.forEach(function (s, i) {
        var p = M[s[0]];
        h += '<figure class="x28-pola" data-i="' + i + '" style="left:' + s[2] + 'cqw;top:' + s[3] + 'cqw;--r:' + s[4] + 'deg;--sx:' + (SLOT.x - s[2]).toFixed(1) + 'cqw;--sy:' + (SLOT.y - s[3]).toFixed(1) + 'cqw">' +
          '<div class="x28-ph"><img src="' + K.esc(p.src) + '" alt="' + K.esc(p.alt) + '" loading="lazy" decoding="async" draggable="false" style="object-position:' + p.focus + '"><i class="x28-dev"></i></div>' +
          '<figcaption>' + (cu ? K.esc(p.label || '') : s[1]) + '</figcaption></figure>';
      });
      h += '<button class="x28-cam k-in k-in--fade" style="--d:300ms" aria-label="Tirar uma foto">' + camera(d) + '<i class="x28-lensglint"></i></button>';
      h += K.head({ eyebrow: 'Pro álbum de amanhã', title: 'Diz xis, ' + (cu ? K.esc(d.book.who.to.name) : 'Léo'), orn: true, cls: 'x28-head' })
        .replace('</header>', K.hint('Toque na câmera', 1600) + '</header>');
      h += '<p class="x28-line k-hand" aria-live="polite"></p>';
      h += '<i class="x28-flash" aria-hidden="true"></i>';
      return h;
    },
    init: function (el, ctx) {
      var n = ctx.store.shots || 0;
      for (var i = 0; i < Math.min(n, 3); i++) el.querySelector('.x28-pola[data-i="' + i + '"]').classList.add('is-out', 'is-dry');
      el.querySelector('.x28-line').textContent = LINES[Math.min(n, 4)];
      if (n) el.classList.add('x28-took');
    },
    enter: function (el, ctx) {
      var cam = el.querySelector('.x28-cam'), line = el.querySelector('.x28-line'), busy = false;
      function restart(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
      ctx.on(cam, 'click', function () {
        if (busy) return; busy = true;
        var n = ctx.store.shots || 0;
        restart(cam, 'is-press'); ctx.sfx('click'); el.classList.add('x28-took');
        ctx.later(function () {
          ctx.sfx('camera');
          if (!ctx.reduced) restart(el.querySelector('.x28-flash'), 'is-on');
          el.classList.add('x28-lit');
          if (ctx.shared.g4flash27) ctx.shared.g4flash27();
          ctx.later(function () { el.classList.remove('x28-lit'); }, 1200);
          if (n < 3) {
            var f = el.querySelector('.x28-pola[data-i="' + n + '"]');
            ctx.store.shots = n + 1;
            ctx.later(function () { f.classList.add('is-out'); ctx.sfx('unfold'); }, ctx.reduced ? 0 : 260);
            ctx.later(function () { f.classList.add('is-dry'); }, ctx.reduced ? 0 : 2900);
          } else ctx.store.shots = 4;
          ctx.later(function () {
            line.textContent = LINES[Math.min(ctx.store.shots, 4)]; restart(line, 'is-new');
            if (ctx.store.shots === 3) { var q = K.pos(cam, el); K.burst(el, q.cx, q.y, { n: 10, spread: el.offsetWidth * .16, ctx: ctx }); }
            busy = false;
          }, ctx.reduced ? 0 : 1400);
        }, ctx.reduced ? 0 : 140);
      });
    },
    leave: function (el) {
      el.classList.remove('x28-lit');
      el.querySelector('.x28-flash').classList.remove('is-on');
      el.querySelector('.x28-cam').classList.remove('is-press');
      Array.prototype.forEach.call(el.querySelectorAll('.x28-pola.is-out'), function (f) { f.classList.add('is-dry'); });
    }
  });
})();
