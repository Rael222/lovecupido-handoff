/* p26 · A trilha da gente — serenata numa ladeira do Pelourinho, de noite.
   Quatro coisas para tocar: a janela (uma pedrinha bate e a luz acende), o play do cartão "tocando agora"
   (barra de progresso e equalizador), a lua (um desejo por toque) e a placa pendurada no poste (balança).
   Estado: ctx.store.lit, ctx.store.wish. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var WISHES = ['que a gente dance mal pra sempre', 'mais um verão em Itacaré, por favor', 'que a Paçoca viva até os cem', 'o resto eu só conto pessoalmente'];
  var WIN = ['acorda, Léo: tem serenata aqui embaixo', 'apagou… mas eu vi você espiando'];
  // presente de cliente: pedidos genéricos e o nome de quem recebe na janela
  var WISHES_C = ['que a gente dance mal pra sempre', 'mais uma viagem só nossa, por favor', 'que a nossa música nunca canse', 'o resto eu só conto pessoalmente'];
  var wishes = function (d) { return d.book.custom ? WISHES_C : WISHES; };
  var win = function (d, i) { return d.book.custom && i === 0 ? 'acorda, ' + d.book.who.to.name + ': tem serenata aqui embaixo' : WIN[i]; };
  var BARW = 30;   // largura da barra de progresso em cqw
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="x26-ip" d="M8 5.5v13l10.5-6.5z" fill="currentColor"/><g class="x26-ia" fill="currentColor"><rect x="7" y="5.5" width="3.6" height="13" rx="1"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1"/></g></svg>';
  var NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5a2.6 2.6 0 11-1.6-2.4V5.2l10-2v11.3a2.6 2.6 0 11-1.6-2.4V6.4L9 7.8z" fill="currentColor"/></svg>';
  function mmss(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  LCBook.define('p26', {
    title: 'A trilha da gente',
    paper: 'art',
    html: function (d) {
      var S = d.song, h = K.art(d.book.art.quarto.replace(/[^\/]+$/, 'p26-janela.jpg'));
      var cu = !!d.book.custom, w = d.book.who, since = (d.start || new Date(2023, 0, 1)).getFullYear();
      var to = cu ? K.esc(w.to.pro + w.to.name) : 'pro Léo';
      var toFs = cu && (w.to.pro + w.to.name).length > 12 ? ' style="font-size:' + Math.max(.55, 12 / (w.to.pro + w.to.name).length).toFixed(2) + 'em"' : '';
      h += '<div class="k-scrim k-scrim--t x26-scrim"></div>';
      h += '<i class="x26-lamp" aria-hidden="true"></i>';
      h += '<i class="x26-spill" aria-hidden="true"></i>';
      h += '<button class="x26-win" aria-label="Jogar uma pedrinha na janela"><i class="x26-lit"></i></button>';
      h += '<span class="x26-peb" aria-hidden="true"><i></i></span>';
      h += '<p class="x26-wnote k-hand" aria-live="polite"></p>';
      h += '<button class="x26-moon" aria-label="Fazer um pedido para a lua"><i></i></button>';
      h += '<p class="x26-wish k-hand" aria-live="polite"></p>';
      h += '<div class="x26-ff" aria-hidden="true"><i></i><i></i><i></i></div>';
      h += K.head({ eyebrow: cu ? 'Serenata na janela' : 'Serenata no Pelô', title: 'A trilha da gente', orn: true, cls: 'x26-head' });
      h += '<button class="x26-sign" aria-label="Balançar a placa"><i class="x26-ch"></i><i class="x26-ch"></i>' +
        '<span class="x26-board"><small>Serenata</small><em' + toFs + '>' + to + '</em><small>desde ' + since + '</small></span></button>';
      h += '<div class="x26-card k-in k-in--right" style="--d:800ms">' +
        '<p class="x26-now"><span class="x26-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>tocando agora</p>' +
        '<p class="x26-tt">' + NOTE + K.esc(S.title) + '</p>' +
        '<p class="x26-ar">' + K.esc(S.artist) + '</p>' +
        '<div class="x26-bar" aria-hidden="true"><i class="x26-fill"></i><b class="x26-knob"></b></div>' +
        '<p class="x26-time"><span class="x26-cur">0:00</span><span>' + K.esc(S.length) + '</span></p>' +
        '<button class="x26-play" aria-label="Tocar a música">' + PLAY + '</button></div>';
      h += K.hint('Toque na janela, na lua ou no play', 2400).replace('k-hint', 'k-hint x26-hint');
      return h;
    },
    init: function (el, ctx) {
      if (ctx.store.lit) { el.classList.add('x26-on'); el.querySelector('.x26-wnote').textContent = win(ctx.d, 0); }
      if (ctx.store.wish) el.querySelector('.x26-wish').textContent = wishes(ctx.d)[(ctx.store.wish - 1) % WISHES.length];
    },
    enter: function (el, ctx) {
      var S = ctx.d.song, winEl = el.querySelector('.x26-win'), peb = el.querySelector('.x26-peb'), wnote = el.querySelector('.x26-wnote');
      var moon = el.querySelector('.x26-moon'), wish = el.querySelector('.x26-wish'), sign = el.querySelector('.x26-sign');
      var play = el.querySelector('.x26-play'), fill = el.querySelector('.x26-fill'), knob = el.querySelector('.x26-knob'), cur = el.querySelector('.x26-cur');
      var busy = false, playing = false, pos = 0, fid = null;
      function restart(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
      function bar() {
        var k = pos / S.seconds;
        fill.style.transform = 'scaleX(' + k.toFixed(4) + ')';
        knob.style.transform = 'translateX(' + (k * BARW).toFixed(2) + 'cqw)';
        cur.textContent = mmss(pos);
      }
      bar();
      function setPlay(v) {
        playing = v; el.classList.toggle('x26-playing', v);
        play.setAttribute('aria-label', v ? 'Pausar a música' : 'Tocar a música');
        if (v) {
          ctx.sfx('music');
          fid = ctx.frame(function (dt) { pos += dt / 1000; if (pos >= S.seconds) { pos = 0; setPlay(false); } bar(); });
        } else if (fid != null) { ctx.clear(fid); fid = null; ctx.sfx('music', { stop: true }); }
      }
      this._stop = function () { if (playing) setPlay(false); };
      ctx.on(winEl, 'click', function () {
        if (busy) return; busy = true;
        if (el.classList.contains('x26-on')) {   // apagar
          ctx.sfx('click'); el.classList.remove('x26-on'); ctx.store.lit = false; wnote.textContent = win(ctx.d, 1);
          restart(wnote, 'is-new'); ctx.later(function () { busy = false; }, 300); return;
        }
        restart(peb, 'is-go'); ctx.sfx('whoosh');
        ctx.later(function () {
          ctx.sfx('tap'); restart(winEl, 'is-tink');
          ctx.later(function () {
            el.classList.add('x26-on'); ctx.store.lit = true; ctx.sfx('chime');
            wnote.textContent = win(ctx.d, 0); restart(wnote, 'is-new');
            var q = K.pos(winEl, el); K.burst(el, q.cx, q.y + q.h * .4, { n: 10, spread: el.offsetWidth * .14, ctx: ctx });
            busy = false;
          }, ctx.reduced ? 0 : 380);
        }, ctx.reduced ? 0 : 600);
      });
      ctx.on(moon, 'click', function () {
        ctx.store.wish = (ctx.store.wish || 0) + 1;
        wish.textContent = wishes(ctx.d)[(ctx.store.wish - 1) % WISHES.length];
        restart(wish, 'is-new'); restart(moon, 'is-wish'); ctx.sfx('sparkle');
        var q = K.pos(moon, el); K.burst(el, q.cx, q.cy, { n: 8, kind: 'star', color: '#F7E7B4', spread: el.offsetWidth * .1, ctx: ctx });
      });
      ctx.on(sign, 'click', function () { ctx.sfx('bell'); restart(sign, 'is-swing'); });
      ctx.on(play, 'click', function () { setPlay(!playing); });
    },
    leave: function (el) {
      if (this._stop) this._stop();
      el.classList.remove('x26-playing');
      ['.x26-peb', '.x26-win', '.x26-sign', '.x26-moon'].forEach(function (s) { var n = el.querySelector(s); n.classList.remove('is-go', 'is-tink', 'is-swing', 'is-wish'); });
    }
  });
})();
