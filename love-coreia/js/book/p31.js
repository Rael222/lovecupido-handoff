/* p31 · Parquinho de dois (esq.) — a barraca de jogos da quermesse, à noite.
   Dois minijogos, cada um começa com "colocar a ficha" (moeda cai no cofrinho, som coin):
   (a) Martelo do amor: o coração sobe e desce na torre; toque em BATER na hora certa (sino no topo).
   (b) Tiro ao coração: corações aparecem nas janelinhas por 6 s; toque neles.
   Cada jogo dá 10–50 tíquetes, guardados em ctx.shared.arcade (lidos pelo balcão de prêmios da p32).
   Entrada: lâmpadas acendem em sequência, painel e placa sobem, dica 2400. Ambiente: pisca-pisca correndo, estrelas. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var BULBS = [10.5, 20.5, 31.4, 42.5, 53.9, 65.2, 76.5, 85.8, 94];
  var GAME_MS = 6000;
  function arcade(ctx) { return (ctx.shared.arcade = ctx.shared.arcade || { tickets: 0, redeemed: [] }); }
  function pad(n) { n = Math.max(0, Math.min(9999, Math.round(n))); return ('000' + n).slice(-4); }
  var MALLET = '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="22" height="11" rx="3" transform="rotate(-30 18 12.5)"/><path d="M21 17l11 17"/></g><path d="M12 31a3.2 3.2 0 015.6-2.2A3.2 3.2 0 0123 31c0 3-5.4 6-5.4 6S12 34 12 31z" fill="currentColor"/></svg>';
  var TARGET = '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="9"/></g><path d="M20 25.5s-5-3-5-6.4a2.8 2.8 0 015-1.7 2.8 2.8 0 015 1.7c0 3.4-5 6.4-5 6.4z" fill="currentColor"/><path d="M34 6L22 18M34 6h-5M34 6v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  LCBook.define('p31', {
    title: 'Parquinho de dois',
    paper: 'art',
    html: function (d) {
      var src = d.book.art.parque.replace('parque-noite.jpg', 'p31-feira.jpg');
      var bulbs = BULBS.map(function (x, i) { return '<i style="left:' + x + 'cqw;--i:' + i + '"></i>'; }).join('');
      var wins = '';
      for (var j = 0; j < 6; j++) wins += '<button class="x31-win" data-w="' + j + '" aria-label="Janela ' + (j + 1) + '" tabindex="-1"><span class="x31-heart"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg></span></button>';
      var ticks = '';
      for (var t = 0; t <= 10; t++) ticks += '<i style="bottom:' + (t * 10) + '%"' + (t % 5 ? '' : ' class="is-big"') + '></i>';
      return '' +
        K.art(src, { cls: 'x31-art' }) +
        '<div class="k-scrim k-scrim--t x31-scrim"></div>' +
        '<div class="x31-bulbs" aria-hidden="true">' + bulbs + '</div>' +
        '<svg class="x31-stars" viewBox="0 0 100 40" aria-hidden="true"><use href="#k-spark" x="58" y="4" width="3" height="3"/><use href="#k-spark" x="80" y="12" width="2.4" height="2.4"/><use href="#k-spark" x="8" y="26" width="2.2" height="2.2"/><use href="#k-spark" x="40" y="10" width="2" height="2"/></svg>' +
        K.head({ eyebrow: 'Parquinho de dois', title: 'O fliperama', cls: 'x31-head' }) +

        '<div class="x31-cab k-in k-in--grow" style="--d:420ms" data-tap aria-label="Máquina de jogos">' +
          // escolha
          '<div class="x31-scr x31-scr--menu">' +
            '<p class="x31-k">Fliperama da quermesse</p>' +
            '<p class="x31-big">Escolha um jogo</p>' +
            '<div class="x31-choices">' +
              '<button class="x31-choice" data-g="hammer" aria-label="Colocar a ficha e jogar Martelo do amor">' + MALLET + '<b>Martelo do amor</b><small>1 ficha · até 50</small></button>' +
              '<button class="x31-choice" data-g="shoot" aria-label="Colocar a ficha e jogar Tiro ao coração">' + TARGET + '<b>Tiro ao coração</b><small>1 ficha · até 50</small></button>' +
            '</div>' +
          '</div>' +
          // martelo
          '<div class="x31-scr x31-scr--hammer" aria-hidden="true">' +
            '<div class="x31-tower"><svg class="x31-bell" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a1.4 1.4 0 011.4 1.4v.6a6 6 0 014.6 5.8v4.4l1.8 2.6H4.2L6 15.2v-4.4A6 6 0 0110.6 5v-.6A1.4 1.4 0 0112 3zM9.6 19h4.8a2.4 2.4 0 01-4.8 0z" fill="currentColor"/></svg>' +
              '<div class="x31-track">' + ticks + '<span class="x31-puck"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg></span></div>' +
              '<span class="x31-lv x31-lv--a">amor!</span><span class="x31-lv x31-lv--b">quente</span><span class="x31-lv x31-lv--c">morno</span></div>' +
            '<div class="x31-side"><p class="x31-say">Bata quando o coração estiver lá no alto</p>' +
              '<button class="x31-hit k-btn" aria-label="Bater o martelo">Bater!</button></div>' +
          '</div>' +
          // tiro
          '<div class="x31-scr x31-scr--shoot" aria-hidden="true">' +
            '<div class="x31-wins">' + wins + '</div>' +
            '<div class="x31-side"><p class="x31-k">acertos</p><p class="x31-hits k-num">0</p><div class="x31-time"><i></i></div></div>' +
          '</div>' +
          // resultado
          '<div class="x31-scr x31-scr--done" aria-hidden="true" aria-live="polite">' +
            '<p class="x31-k x31-res-k">Você ganhou</p><p class="x31-won k-num">+0</p><p class="x31-res-l k-hand">tíquetes</p>' +
            '<button class="x31-again k-btn k-btn--ghost">Jogar de novo</button>' +
          '</div>' +
        '</div>' +

        '<div class="x31-slot k-in" style="--d:700ms" aria-hidden="true"><span class="x31-slit"></span><b>ficha</b><i class="x31-coin"></i></div>' +
        '<div class="x31-plate k-in" style="--d:820ms"><b>tíquetes</b><span class="x31-count" aria-live="polite">0000</span>' +
          '<div class="x31-strip" aria-hidden="true"><i></i><i></i><i></i></div></div>' +
        K.hint('Coloque a ficha e jogue', 2400).replace('k-hint', 'k-hint x31-hint');
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x31-red');
      el.querySelector('.x31-count').textContent = pad(arcade(ctx).tickets);
      el.querySelector('.x31-cab').setAttribute('data-s', 'menu');
    },
    enter: function (el, ctx) {
      var cab = el.querySelector('.x31-cab'), count = el.querySelector('.x31-count'), A = arcade(ctx);
      var puck = el.querySelector('.x31-puck'), hitsEl = el.querySelector('.x31-hits'), timeBar = el.querySelector('.x31-time i');
      var game = null;
      count.textContent = pad(A.tickets);
      // a p32 pode ter gastado tíquetes: mantém o painel em dia
      ctx.every(function () { if (!game && count.textContent !== pad(A.tickets)) count.textContent = pad(A.tickets); }, 500);

      function screen(s) {
        cab.setAttribute('data-s', s);
        var all = cab.querySelectorAll('.x31-scr');
        for (var j = 0; j < all.length; j++) all[j].setAttribute('aria-hidden', all[j].classList.contains('x31-scr--' + s) ? 'false' : 'true');
        var w = cab.querySelectorAll('.x31-win');
        for (var k = 0; k < w.length; k++) w[k].tabIndex = s === 'shoot' ? 0 : -1;
      }
      function coin(then) {
        var c = el.querySelector('.x31-coin');
        c.classList.remove('is-drop'); void c.offsetWidth; c.classList.add('is-drop');
        ctx.sfx('coin');
        ctx.later(then, ctx.reduced ? 0 : 650);
      }
      function award(n) {
        var from = A.tickets;
        A.tickets += n; game = null; ctx.lock(false);
        el.querySelector('.x31-won').textContent = '+' + n;
        el.querySelector('.x31-res-k').textContent = n >= 40 ? 'Que pontaria!' : n >= 25 ? 'Você ganhou' : 'Prêmio de consolação';
        screen('done');
        ctx.sfx('success');
        var strip = el.querySelector('.x31-strip');
        strip.classList.remove('is-print'); void strip.offsetWidth; strip.classList.add('is-print');
        K.countUp(count, A.tickets, { ctx: ctx, from: from, ms: 900, fmt: pad });
        var q = K.pos(cab, el);
        K.burst(el, q.cx, q.cy, { n: 12, kind: 'star', color: '#F3DDA0', spread: el.offsetWidth * .2, ctx: ctx });
      }

      /* martelo: coração sobe e desce (período 1,3 s, mais rápido a cada rodada) */
      function hammer() {
        screen('hammer');
        cab.classList.remove('is-rang');
        var t0 = ctx.t, per = Math.max(800, 1300 - (ctx.store.rounds || 0) * 60), v = 0;
        game = { kind: 'hammer', stopped: false };
        game.f = ctx.frame(function (dt, t) {
          v = (1 - Math.cos((t - t0) / per * Math.PI * 2)) / 2;
          game.v = v;
          puck.style.transform = 'translateY(' + (-v * 100).toFixed(1) + '%)';
        });
      }
      function strike() {
        if (!game || game.kind !== 'hammer' || game.stopped) return;
        game.stopped = true; ctx.clear(game.f);
        var v = game.v || 0, n = 10 + Math.round(v * 40);
        ctx.store.rounds = (ctx.store.rounds || 0) + 1;
        ctx.sfx('tap');
        cab.classList.remove('is-bonk'); void cab.offsetWidth; cab.classList.add('is-bonk');
        if (v >= .9) {
          n = 50;
          ctx.later(function () { cab.classList.add('is-rang'); ctx.sfx('bell'); var b = K.pos(el.querySelector('.x31-bell'), el); K.burst(el, b.cx, b.cy, { n: 10, kind: 'spark', color: '#F3DDA0', spread: el.offsetWidth * .1, ctx: ctx }); }, 200);
        }
        el.querySelector('.x31-say').textContent = v >= .9 ? 'Dlim! Direto no sino.' : v >= .6 ? 'Quase lá em cima!' : 'Foi de leve...';
        ctx.later(function () { award(n); }, ctx.reduced ? 300 : 1300);
      }

      /* tiro ao coração: 6 s, corações aparecem em janelas aleatórias */
      function shoot() {
        screen('shoot');
        ctx.lock(true);
        var hits = 0, wins = cab.querySelectorAll('.x31-win'), t0 = ctx.t, last = -1;
        hitsEl.textContent = '0';
        for (var j = 0; j < wins.length; j++) wins[j].classList.remove('is-up', 'is-hit');
        game = { kind: 'shoot', hits: 0 };
        timeBar.style.transform = 'scaleX(1)';
        game.f = ctx.frame(function (dt, t) { var e = Math.min(1, (t - t0) / GAME_MS); timeBar.style.transform = 'scaleX(' + (1 - e).toFixed(3) + ')'; });
        function pop() {
          if (!game || game.kind !== 'shoot') return;
          var free = [];
          for (var k = 0; k < wins.length; k++) if (!wins[k].classList.contains('is-up') && k !== last) free.push(k);
          if (!free.length) return;
          var w = wins[last = free[Math.floor(Math.random() * free.length)]];
          w.classList.remove('is-hit'); w.classList.add('is-up');
          ctx.later(function () { w.classList.remove('is-up'); }, 760 + Math.random() * 320);
        }
        pop();
        game.p = ctx.every(pop, 480);
        ctx.later(function () {
          if (!game || game.kind !== 'shoot') return;
          ctx.clear(game.p); ctx.clear(game.f);
          for (var k = 0; k < wins.length; k++) wins[k].classList.remove('is-up');
          var n = Math.min(50, 10 + game.hits * 4);
          ctx.later(function () { award(n); }, 400);
        }, GAME_MS);
      }
      function shot(w) {
        if (!game || game.kind !== 'shoot' || !w.classList.contains('is-up')) return;
        w.classList.remove('is-up'); w.classList.add('is-hit');
        game.hits++; hitsEl.textContent = String(game.hits);
        ctx.sfx('pop');
        var q = K.pos(w, el);
        K.burst(el, q.cx, q.cy, { n: 7, spread: el.offsetWidth * .07, size: 2.4, ctx: ctx });
      }

      ctx.on(cab, 'click', function (e) {
        var t = e.target, b;
        if ((b = t.closest('.x31-choice'))) { if (game) return; var g = b.getAttribute('data-g'); game = { kind: 'coin' }; coin(g === 'hammer' ? hammer : shoot); return; }
        if (t.closest('.x31-hit')) { strike(); return; }
        if ((b = t.closest('.x31-win'))) { shot(b); return; }
        if (t.closest('.x31-again')) { ctx.sfx('click'); screen('menu'); }
      });
      // tocar em qualquer lugar da torre também bate
      ctx.on(cab, 'pointerdown', function (e) { if (game && game.kind === 'hammer' && e.target.closest('.x31-tower')) strike(); });
      // volta ao menu se estava no meio de um jogo quando a página saiu
      screen(cab.getAttribute('data-s') === 'done' ? 'done' : 'menu');
    },
    leave: function (el, ctx) {
      var cab = el.querySelector('.x31-cab'), s = cab.getAttribute('data-s');
      if (s === 'hammer' || s === 'shoot') cab.setAttribute('data-s', 'menu');
      var w = cab.querySelectorAll('.x31-win');
      for (var k = 0; k < w.length; k++) w[k].classList.remove('is-up', 'is-hit');
      el.querySelector('.x31-strip').classList.remove('is-print');
      el.querySelector('.x31-coin').classList.remove('is-drop');
      var A = ctx.shared.arcade; if (A) el.querySelector('.x31-count').textContent = pad(A.tickets);
    }
  });
})();
