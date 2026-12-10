/* p41 · Era uma vez, numa terça — livro pop-up. Camadas de papel (céu de Salvador, casario do Pelourinho pintado,
   bandeirinhas, rua de pedra com poste, lata de guaraná e o casal) levantam da dobra quando a página pousa (rotateX
   90°→0, origem embaixo, 120 ms entre camadas). Sete coisas tocáveis; cada uma conta um pedaço da história
   (d.book.story + linhas desta página): a janela (a Paçoca espia), o passarinho no telhado, as rosas da varanda,
   as venezianas do café, o poste, a lata de guaraná e a lingueta de papel (o casal se encontra no meio da rua).
   Estado: ctx.store.done (ids tocados) e ctx.store.last (última linha). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var SKY = K.def('p41-sky', '<linearGradient id="p41-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9A7A2"/><stop offset=".55" stop-color="#F3C99A"/><stop offset="1" stop-color="#F7DDB0"/></linearGradient>');
  // linhas extras (as quatro primeiras vêm de d.book.story)
  var EXTRA = {
    win: 'Lá de cima, a Paçoca espiou e aprovou o casal.',
    bird: 'Até um bem-te-vi pousou na telha pra ouvir o resto.',
    lamp: 'O poste da esquina acendeu mais cedo, só de curiosidade.',
    tab: 'E, de cada ponta da rua, os dois foram se encontrar no meio.'
  };
  var ORDER = ['can', 'cafe', 'roses', 'win', 'bird', 'lamp', 'tab'];
  function lineFor(d, id) {
    var S = d.book.story || [];
    if (id === 'win' && K.custom()) return 'Lá de cima, a vizinha espiou e aprovou o casal.';   // sem a Paçoca do exemplo
    return { can: S[1], cafe: S[2], roses: S[3] }[id] || EXTRA[id] || S[0] || '';
  }
  // "Era uma vez, numa terça": o dia da semana em que vocês começaram
  function title(d) { return 'Era uma vez, ' + ((d.book && d.book.weekdayNum) || 'numa terça'); }
  var BUNT = ['#C2405F', '#E7C27A', '#4E7D86', '#F4E7D3', '#8E2846', '#D98A3A'];

  LCBook.define('p41', {
    title: 'Era uma vez, numa terça',
    paper: 'parch',
    html: function (d) {
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');
      var flags = '';
      for (var j = 0; j < 15; j++) {
        var x = 2.2 + j * 5.6, y = 1.2 + Math.sin((j + .5) / 15 * Math.PI) * 4.6;
        flags += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l3.6 0 -1.8 4.6z" fill="' + BUNT[j % BUNT.length] + '"/>';
      }
      var dots = '';
      for (var k = 0; k < 8; k++) dots += '<i></i>';
      return '' +
        K.head({ eyebrow: 'Livro pop-up', title: title(d), hint: 'Toque nas coisas do livro e puxe a lingueta', cls: 'x41-head', d0: 80 }) +
        '<div class="x41-stage">' +
          '<div class="x41-base" aria-hidden="true"></div>' +
          /* camada 1: céu recortado com a silhueta da cidade alta */
          '<div class="x41-ly x41-ly--sky" style="--i:0" aria-hidden="true"><svg viewBox="0 0 86 40" preserveAspectRatio="none">' +
            '<path d="M0 6Q0 0 6 0H80Q86 0 86 6V40H0z" fill="' + SKY + '"/>' +
            '<circle cx="62" cy="17" r="5" fill="#FBE6B8" opacity=".95"/>' +
            '<g class="x41-cloud" fill="#FFF6EA"><path d="M8 10c0-2 2-3 4-2 1-2 4-2 5 0 2-1 4 1 3 3H8z"/></g>' +
            '<g class="x41-cloud x41-cloud--b" fill="#FFF1E2"><path d="M46 7c0-2 2-3 4-2 1-2 4-2 5 0 2-1 4 1 3 3H46z"/></g>' +
            '<path d="M0 30L4 27 8 28 11 24 13 24 13 20 14 18 15 20 15 24 18 24 21 26 25 25 28 22 31 23 31 16 33 16 33 23 36 22 40 25 44 23 47 24 49 20 50 14 51 20 53 24 57 23 60 26 64 24 67 26 70 22 72 22 72 18 74 18 74 22 77 24 81 23 86 26 86 40 0 40z" fill="#8E5A78" opacity=".9"/>' +
            '<path d="M0 33L6 31 12 32 20 30 30 32 40 30 50 32 60 30 70 31 80 30 86 31 86 40 0 40z" fill="#5B2A4A" opacity=".55"/>' +
          '</svg></div>' +
          /* camada 2: o casario pintado + bandeirinhas */
          '<div class="x41-ly x41-ly--row" style="--i:1">' +
            '<img class="x41-row" src="' + K.esc(base + 'assets/book/p41-casario.webp') + '" alt="' + (K.custom() ? 'Fileira de sobrados coloridos, em papel recortado' : 'Fileira de sobrados coloridos do Pelourinho, em papel recortado') + '" decoding="async" draggable="false">' +
            /* janela com cortina de renda (a Paçoca espia) */
            '<button class="x41-hotw x41-win" data-p="win" aria-label="Abrir a cortina da janela de cima">' +
              '<span class="x41-room"><svg class="x41-dog" viewBox="0 0 40 34" aria-hidden="true"><path d="M8 10C2 8 1 20 6 24c3 1 5-4 5-8z" fill="#8E5A30"/><path d="M32 10c6-2 7 10 2 14-3 1-5-4-5-8z" fill="#8E5A30"/>' +
                '<ellipse cx="20" cy="19" rx="12" ry="11" fill="#C98A4B"/><ellipse cx="20" cy="25" rx="7" ry="5.4" fill="#F0D2A8"/><ellipse cx="20" cy="22" rx="2.5" ry="1.8" fill="#2A1A14"/>' +
                '<circle cx="15" cy="16.5" r="1.6" fill="#2A1A14"/><circle cx="25" cy="16.5" r="1.6" fill="#2A1A14"/><circle cx="15.5" cy="16" r=".5" fill="#fff"/><circle cx="25.5" cy="16" r=".5" fill="#fff"/>' +
                '<path d="M19 27c0 2.4 2 2.4 2 0" fill="#E36A7C"/></svg></span>' +
              '<span class="x41-lace" aria-hidden="true"></span>' +
            '</button>' +
            /* venezianas do café */
            '<button class="x41-hotw x41-cafe" data-p="cafe" aria-label="Abrir as venezianas do café">' +
              '<span class="x41-cafe__in" aria-hidden="true"><svg viewBox="0 0 20 30"><path d="M5 20h9v3a4 4 0 01-4 4H9a4 4 0 01-4-4z" fill="#FFF6EA"/><path d="M14 21.5c3 0 3 3.5 0 3.5" fill="none" stroke="#FFF6EA" stroke-width="1"/>' +
                '<path class="x41-steam" d="M8 18c-2-3 2-4 0-7M11 18c-2-3 2-4 0-7" fill="none" stroke="rgba(255,255,255,.8)" stroke-width=".9" stroke-linecap="round"/></svg></span>' +
              '<span class="x41-shut x41-shut--l" aria-hidden="true"></span><span class="x41-shut x41-shut--r" aria-hidden="true"></span>' +
            '</button>' +
            /* rosas na varanda */
            '<button class="x41-hotw x41-roses" data-p="roses" aria-label="Fazer as rosas da varanda abrirem">' +
              '<svg viewBox="0 0 30 14" aria-hidden="true"><g fill="#5E7A3A"><path d="M5 12c-2-3 0-6 3-6-1 2-1 4-3 6zM25 12c2-3 0-6-3-6 1 2 1 4 3 6zM15 13c-1-3 1-5 3-5-1 2-1 4-3 5z"/></g>' +
                '<g class="x41-rose" style="--rd:0ms"><circle cx="9" cy="6" r="3.6" fill="#E26D8A"/><path d="M7.4 6.2a1.7 1.7 0 113.2 0M8.3 5.4a.9.9 0 111.6.4" fill="none" stroke="#9E2A4A" stroke-width=".55"/></g>' +
                '<g class="x41-rose" style="--rd:120ms"><circle cx="15.5" cy="4.6" r="4.2" fill="#C2405F"/><path d="M13.6 4.8a1.9 1.9 0 113.8 0M14.7 3.9a1 1 0 111.8.4" fill="none" stroke="#7E1F3D" stroke-width=".6"/></g>' +
                '<g class="x41-rose" style="--rd:240ms"><circle cx="22" cy="6.4" r="3.4" fill="#F09AAE"/><path d="M20.5 6.6a1.5 1.5 0 113 0" fill="none" stroke="#B5476A" stroke-width=".55"/></g>' +
                '<g class="x41-bud"><circle cx="9" cy="7.4" r="1.4" fill="#9E2A4A"/><circle cx="15.5" cy="6.6" r="1.5" fill="#7E1F3D"/><circle cx="22" cy="7.6" r="1.3" fill="#B5476A"/></g>' +
              '</svg></button>' +
            /* bem-te-vi no telhado */
            '<button class="x41-hotw x41-bird" data-p="bird" aria-label="Espantar o passarinho do telhado">' +
              '<svg viewBox="0 0 30 22" aria-hidden="true"><path d="M3 13c3-1 6 0 8 1l-3 3z" fill="#5A4030"/><path d="M8 14c0-5 4-8 9-8 4 0 7 3 7 6 0 5-5 8-10 8-4 0-6-2-6-6z" fill="#E9C24C"/>' +
                '<path class="x41-wing" d="M10 12c3-3 8-3 10 0-3 3-7 3-10 0z" fill="#7A5A3A"/><circle cx="21" cy="8" r="4.4" fill="#2A1E1A"/><path d="M17.4 7.4c2-1.2 5-1.2 7.4 0" stroke="#FFF6EA" stroke-width="1.1" fill="none"/>' +
                '<path d="M25 8.6l3.4.6-3.4 1z" fill="#2A1E1A"/><circle cx="22.4" cy="9" r=".7" fill="#FFF6EA"/><path d="M14 20v1.6M17 20v1.6" stroke="#5A4030" stroke-width=".8"/></svg></button>' +
            '<svg class="x41-bunt" viewBox="0 0 86 12" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1Q43 11.6 85 1" fill="none" stroke="#5B3A40" stroke-width=".4"/>' + flags + '</svg>' +
          '</div>' +
          /* camada 3: a rua (poste, guaraná, o casal) */
          '<div class="x41-ly x41-ly--st" style="--i:2">' +
            '<i class="x41-cobble" aria-hidden="true"></i>' +
            '<button class="x41-lamp" data-p="lamp" aria-label="Acender o poste da esquina">' +
              '<i class="x41-halo" aria-hidden="true"></i>' +
              '<svg viewBox="0 0 20 100" aria-hidden="true"><path d="M9 34h2v62H9z" fill="#2E2226"/><path d="M6 96h8l1 3H5z" fill="#2E2226"/><path d="M10 40c-4 0-6 3-6 6" fill="none" stroke="#2E2226" stroke-width="1"/>' +
                '<path d="M4 20h12l-2 13H6z" fill="#3A2A2E"/><path class="x41-glass" d="M5.6 21.4h8.8l-1.6 10.2H7.2z" fill="#5C4A4E"/><path d="M3 20l7-6 7 6z" fill="#2E2226"/><circle cx="10" cy="12.6" r="1.4" fill="#2E2226"/></svg>' +
            '</button>' +
            '<button class="x41-can" data-p="can" aria-label="' + (K.custom() ? 'Chutar a latinha' : 'Chutar a lata de guaraná') + '">' +
              '<svg viewBox="0 0 14 22" aria-hidden="true"><rect x="2" y="2.4" width="10" height="18" rx="1.6" fill="#2F7A3C"/><rect x="2" y="9" width="10" height="5" fill="#C9302C"/><path d="M5 11.5c1-1.6 3-1.6 4 0-1 1.6-3 1.6-4 0z" fill="#F4E7D3"/>' +
                '<rect x="2.4" y="1.2" width="9.2" height="2" rx=".8" fill="#C9CCCB"/><rect x="3" y="3" width="1.2" height="16" fill="rgba(255,255,255,.25)"/></svg>' +
              '<span class="x41-fizz" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
            '</button>' +
            '<div class="x41-who x41-who--a" aria-hidden="true"><svg viewBox="0 0 16 40"><circle cx="8" cy="6" r="4.6" fill="#3A1E1A"/><path d="M3.4 6c-1 4 0 7 1.6 8M12.6 6c1 4 0 7-1.6 8" stroke="#3A1E1A" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
              '<circle cx="8" cy="7" r="3.4" fill="#C98E6A"/><path d="M5 13h6l3 15H2z" fill="#8E2846"/><path d="M5 28v10M11 28v10" stroke="#C98E6A" stroke-width="1.6"/><path d="M5 14l-3 9M11 14l3 8" stroke="#C98E6A" stroke-width="1.5" stroke-linecap="round"/></svg></div>' +
            '<div class="x41-who x41-who--b" aria-hidden="true"><svg viewBox="0 0 16 40"><circle cx="8" cy="6.6" r="3.6" fill="#B07A56"/><path d="M4.4 5c0-3 7-3 7.2 0" fill="#2A1A14" stroke="#2A1A14" stroke-width="1.6"/>' +
              '<path d="M4 12h8l1 13H3z" fill="#4E7D86"/><path d="M4.4 25h7.2l-.6 13H9l-1-10-1 10H5z" fill="#3A2E3E"/><path d="M4 13l-2 10M12 13l2 9" stroke="#B07A56" stroke-width="1.5" stroke-linecap="round"/></svg></div>' +
            '<i class="x41-heart" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#k-heart"/></svg></i>' +
          '</div>' +
          '<button class="x41-tab" data-p="tab" data-nodrag aria-label="Puxar a lingueta de papel: o casal se encontra"><span>puxe</span><svg viewBox="0 0 20 8" aria-hidden="true"><path d="M1 4h16M13 1l4 3-4 3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></button>' +
          '<i class="x41-mote" style="--x:20%;--y:30%;--dl:0s" aria-hidden="true"></i><i class="x41-mote" style="--x:64%;--y:22%;--dl:2.2s" aria-hidden="true"></i><i class="x41-mote" style="--x:82%;--y:50%;--dl:4s" aria-hidden="true"></i>' +
        '</div>' +
        '<div class="x41-story k-in" style="--d:1200ms"><p class="x41-line" aria-live="polite">' + K.esc(d.book.story[0]) + '</p><div class="x41-dots" aria-hidden="true">' + dots + '</div></div>';
    },
    init: function (el, ctx) {
      var s = ctx.store; s.done = s.done || [];
      s.done.forEach(function (id) { el.classList.add('is-' + id); });
      if (s.last) el.querySelector('.x41-line').textContent = lineFor(ctx.d, s.last);
      paintDots(el, s);
    },
    enter: function (el, ctx) {
      var s = ctx.store, line = el.querySelector('.x41-line'), drag = null;
      function act(id, btn) {
        var first = s.done.indexOf(id) < 0;
        if (first) s.done.push(id);
        s.last = id;
        // efeitos repetíveis: some os estados de "toque" e recoloca
        if (id === 'can' || id === 'bird') { el.classList.remove('is-' + id + '-go'); void el.offsetWidth; el.classList.add('is-' + id + '-go'); }
        el.classList.add('is-' + id);
        if (id === 'lamp' && !first) el.classList.toggle('is-lamp-off');
        line.classList.remove('is-new'); void line.offsetWidth;
        line.textContent = lineFor(ctx.d, id); line.classList.add('is-new');
        paintDots(el, s);
        ctx.sfx({ can: 'pop', cafe: 'unfold', roses: 'sparkle', win: 'paper', bird: 'whoosh', lamp: 'click', tab: 'paper' }[id] || 'tap');
        var q = K.pos(btn, el);
        if (id === 'roses') K.burst(el, q.cx, q.cy, { n: 8, size: 2.2, color: '#E26D8A', spread: el.offsetWidth * .08, ctx: ctx });
        if (id === 'tab') ctx.later(function () {
          var h = K.pos(el.querySelector('.x41-heart'), el);
          K.burst(el, h.cx, h.cy, { n: 14, spread: el.offsetWidth * .16, ctx: ctx }); ctx.sfx('chime');
        }, ctx.reduced ? 0 : 1300);
        if (s.done.length === ORDER.length && first) ctx.later(function () { ctx.sfx('success'); }, 1500);
      }
      ctx.on(el.querySelector('.x41-stage'), 'click', function (e) {
        var b = e.target.closest && e.target.closest('[data-p]');
        if (!b || b.dataset.p === 'tab') return;
        act(b.dataset.p, b);
      });
      var tab = el.querySelector('.x41-tab');
      ctx.on(tab, 'pointerdown', function (e) {
        drag = { x: K.local(e, el).x, id: e.pointerId, moved: 0 };
        try { tab.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
        ctx.lock(true);
      });
      ctx.on(tab, 'pointermove', function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        var dx = Math.max(0, K.local(e, el).x - drag.x) / el.offsetWidth;
        drag.moved = Math.max(drag.moved, dx);
        tab.style.setProperty('--pull', Math.min(1, dx / .12).toFixed(2));
      });
      var end = function (e) {
        if (!drag) return;
        var moved = drag.moved; drag = null; ctx.lock(false);
        tab.style.removeProperty('--pull');
        if (e.type === 'pointerup' && (moved > .05 || moved < .015)) act('tab', tab);
      };
      ctx.on(tab, 'pointerup', end); ctx.on(tab, 'pointercancel', end);
      ctx.on(tab, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act('tab', tab); } });
    },
    leave: function (el) {
      el.classList.remove('is-can-go', 'is-bird-go');
      el.querySelector('.x41-line').classList.remove('is-new');
    }
  });
  function paintDots(el, s) {
    var dots = el.querySelectorAll('.x41-dots i'), n = 1 + (s.done ? s.done.length : 0);
    for (var j = 0; j < dots.length; j++) dots[j].classList.toggle('on', j < n);
  }
})();
