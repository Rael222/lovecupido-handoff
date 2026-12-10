/* p04 · Cap. II "Correio aéreo" — fim de tarde sobre a baía. Um aviãozinho de papel chega dando um rasante,
   entrega a carta (o envelope quica ao pousar) e fica pairando no céu.
   Toques: (1) o aviãozinho dá um looping e solta um coração; (2) o lacre B·L racha, a aba abre, a carta sobe
   e desdobra em três partes com a carta da Bia; tocar na carta dobra tudo de volta. Guarda `opened`. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var HINT_OPEN = 'Toque na carta para dobrar de volta';
  var HINT_SHUT = 'Toque no lacre para abrir a carta';
  var PLANE = '<svg viewBox="0 0 100 46" aria-hidden="true"><g stroke="#4A2A32" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M3 5L97 21 35 25z" fill="#FBF3E8"/><path d="M35 25L97 21 46 38z" fill="#EBCFC2"/><path d="M35 25l11 13-15-6z" fill="#D9A3A0"/>' +
    '<path d="M3 5l32 20" fill="none" stroke-width=".7" opacity=".7"/><path d="M14 12l60 9" fill="none" stroke-width=".5" opacity=".35"/></g></svg>';

  // carta longa: as três partes continuam do mesmo tamanho e a letra encolhe (n linhas por parte, 4 no exemplo)
  function panel(lines, extra, n) {
    var st = n > 4 ? ' style="font-size:' + (4.15 * 4 / n).toFixed(2) + 'cqw;line-height:' + (5.55 * 4 / n).toFixed(2) + 'cqw"' : '';
    return '<div class="x4-tx"' + st + '>' + lines.map(function (l) { return '<p>' + K.esc(l) + '</p>'; }).join('') + (extra || '') + '</div>';
  }
  var two = function (v) { return ('0' + v).slice(-2); };

  LCBook.define('p04', {
    title: 'Correio aéreo',
    paper: 'art',
    html: function (d, ctx) {
      var L = d.letter.lines, c = d.couple, B = d.book || {}, who = B.who, st = d.start;
      var n = B.custom ? Math.max(4, Math.ceil((L.length + 2) / 3)) : 4;
      var p1 = panel(L.slice(0, n), '', n), p2 = panel(L.slice(n, 2 * n), '', n), p3 = panel(L.slice(2 * n, 3 * n - 2), '<p class="x4-sig">Com todo o meu amor,<br><b>' + K.esc(c.a) + '</b></p>', n);
      var to = who ? 'Para ' + who.to.a + who.to.name : 'Para o ' + c.b;
      var code = B.custom && B.code ? B.code(B.city.name) : 'SSA';
      var date = two(st.getDate()) + '·' + two(st.getMonth() + 1) + '·' + String(st.getFullYear()).slice(2);
      return '' +
        K.art(d.book.art.quarto.replace('quarto-noite.jpg', 'p04-cidade.jpg'), { kb: true }) +
        '<div class="k-scrim k-scrim--b x4-scrim" aria-hidden="true"></div>' +
        '<div class="x4-cloud x4-cloud--a" aria-hidden="true"></div><div class="x4-cloud x4-cloud--b" aria-hidden="true"></div>' +
        K.head({ eyebrow: K.chap(ctx) || 'Capítulo II', title: 'Correio aéreo', orn: true, cls: 'x4-head', d0: 80 }) +
        '<div class="x4-env">' +
          '<div class="x4-back"></div>' +
          '<div class="x4-letter" role="button" tabindex="-1" data-tap aria-label="Dobrar a carta de volta no envelope">' +
            '<div class="x4-p x4-p1">' + p1 +
              '<div class="x4-p x4-p2">' + p2 +
                '<div class="x4-p x4-p3">' + p3 + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="x4-front"><span class="x4-to k-hand"' + (to.length > 16 ? ' style="font-size:' + Math.max(3.2, 5.4 * 16 / to.length).toFixed(2) + 'cqw"' : '') + '>' + K.esc(to) + '</span>' +
            '<svg class="x4-mark" viewBox="0 0 60 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="11.5" stroke-width=".6"/>' +
            '<path d="M38 12c4-3 8 3 12 0s8 3 10 0M38 20c4-3 8 3 12 0s8 3 10 0M38 28c4-3 8 3 12 0s8 3 10 0"/></g>' +
            '<text x="20" y="18.5" text-anchor="middle" font-size="5.2" fill="currentColor" font-family="Cormorant Garamond,serif" font-weight="700" letter-spacing=".6">' + K.esc(code) + '</text>' +
            '<text x="20" y="25.5" text-anchor="middle" font-size="4.2" fill="currentColor" font-family="Cormorant Garamond,serif" font-weight="600">' + date + '</text></svg>' +
          '</div>' +
          '<div class="x4-flap"></div>' +
          '<button class="x4-seal" aria-label="Quebrar o lacre e abrir a carta">' + K.seal(K.ini().join('·'), { cls: 'x4-wax', x: '50%', y: '50%', w: '100%', r: -6 }) + '<i class="x4-glint"></i></button>' +
        '</div>' +
        '<div class="x4-plane"><button class="x4-pl" aria-label="Fazer o aviãozinho dar um looping">' + PLANE + '</button></div>' +
        '<svg class="x4-drop" viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg>' +
        '<div class="x4-hint">' + K.hint(HINT_SHUT, 2600) + '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x4-rm');
      if (ctx.store.opened) {
        el.classList.add('x4-now', 'is-open');
        el.querySelector('.x4-hint .k-hint').textContent = HINT_OPEN;
        void el.offsetWidth; el.classList.remove('x4-now');
      }
      el.querySelector('.x4-letter').tabIndex = ctx.store.opened ? 0 : -1;
    },
    enter: function (el, ctx) {
      var seal = el.querySelector('.x4-seal'), letter = el.querySelector('.x4-letter'), hint = el.querySelector('.x4-hint .k-hint');
      var plane = el.querySelector('.x4-pl'), drop = el.querySelector('.x4-drop'), busy = false, flying = false;
      var R = ctx.reduced;
      var replay = function (n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
      var setHint = function (t) { hint.textContent = t; replay(hint, 'x4-new'); };

      function open() {
        if (busy || el.classList.contains('is-open')) return; busy = true;
        ctx.store.opened = true;
        el.classList.add('is-open'); letter.tabIndex = 0;
        ctx.sfx('seal');
        ctx.later(function () { ctx.sfx('paper'); }, R ? 0 : 260);
        ctx.later(function () { ctx.sfx('unfold'); }, R ? 0 : 1400);
        ctx.later(function () { ctx.sfx('unfold'); }, R ? 0 : 1700);
        ctx.later(function () {
          var q = K.pos(el.querySelector('.x4-sig'), el);
          K.burst(el, q.cx, q.cy, { n: 10, spread: el.offsetWidth * .14, ctx: ctx });
          ctx.sfx('chime'); setHint(HINT_OPEN); busy = false;
        }, R ? 0 : 2150);
      }
      function close() {
        if (busy || !el.classList.contains('is-open')) return; busy = true;
        ctx.store.opened = false;
        el.classList.remove('is-open'); letter.tabIndex = -1;
        ctx.sfx('unfold');
        ctx.later(function () { ctx.sfx('paper'); }, R ? 0 : 1050);
        ctx.later(function () { ctx.sfx('seal'); setHint(HINT_SHUT); busy = false; }, R ? 0 : 1600);
      }
      ctx.on(seal, 'click', open);
      ctx.on(letter, 'click', close);
      ctx.on(letter, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } });

      // aviãozinho: looping + coração que cai e estoura em cima do envelope
      ctx.on(plane, 'click', function () {
        if (flying) return; flying = true;
        replay(plane, 'is-loop'); ctx.sfx('whoosh');
        ctx.later(function () {
          var q = K.pos(plane, el), w = el.offsetWidth / 100;
          drop.style.left = (q.cx / w) + 'cqw'; drop.style.top = (q.cy / w) + 'cqw';
          replay(drop, 'is-on');
        }, R ? 0 : 1000);
        ctx.later(function () {
          var q = K.pos(drop, el);
          ctx.sfx('pop');
          K.burst(el, q.cx, q.cy + el.offsetWidth * .3, { n: 8, spread: el.offsetWidth * .1, ctx: ctx });
        }, R ? 0 : 1850);
        ctx.later(function () { flying = false; plane.classList.remove('is-loop'); }, R ? 300 : 1900);
      });
    },
    leave: function (el, ctx) {
      el.querySelector('.x4-hint .k-hint').textContent = ctx.store.opened ? HINT_OPEN : HINT_SHUT;
      el.querySelector('.x4-pl').classList.remove('is-loop');
      el.querySelector('.x4-drop').classList.remove('is-on');
    }
  });
})();
