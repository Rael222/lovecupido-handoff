/* p19 · Mesa de luz (dupla, esquerda) — vista de cima de uma escrivaninha à noite; uma caixa de luz atravessa as duas páginas
   com doze slides montados (seis aqui, nº 01–06). A caixa acende em dois piscos; tocar num slide ergue-o contra a luz,
   ampliado e iluminado por trás, e a legenda aparece numa tira de papel. Tocar de novo devolve o slide. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var PICS = ['festa', 'cafe', 'praia', 'ladeira', 'umano', 'mudanca'];
  var BASE = 1;                     // número do primeiro slide desta página
  var SPOT = [[13, 47.5, -2.5], [40, 46.5, 1.5], [67, 47.5, -1], [13.5, 76, 2], [40.5, 76.5, -1.5], [67, 76, 2.5]];   // x, y (cqw), giro
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var two = function (n) { return (n < 10 ? '0' : '') + n; };
  function when(p) {
    var a = p.date.split('-'), pl = String(p.place || '').split('·')[0].trim();
    return (pl ? pl + ' · ' : '') + MES[+a[1] - 1] + ' ' + a[0];
  }
  // as doze fotos da caixa de luz (p19 + p20): num presente de cliente, fotos seguidas sem repetir enquanto houver
  var ALL = ['festa', 'cafe', 'praia', 'ladeira', 'umano', 'mudanca', 'show', 'pacoca', 'itacare', 'sofa', 'chuva', 'aniversario'];

  var DEF = {
    paper: 'art',
    html: function (d, ctx) {
      var s = '', M = K.slots(ALL);
      PICS.forEach(function (k, i) {
        var p = M[k], n = BASE + i, o = SPOT[i];
        s += '<button class="x19-s k-in k-in--drop" data-i="' + i + '" style="--x:' + o[0] + 'cqw;--y:' + o[1] + 'cqw;--r:' + o[2] + 'deg;--d:' + (300 + 110 * i) + 'ms" ' +
          'aria-label="Erguer o slide ' + n + ' contra a luz: ' + K.esc(p.alt) + '">' +
          '<span class="x19-m">' + K.photo(p, { cls: 'x19-w' }) + '<b>nº ' + two(n) + '</b></span></button>';
      });
      return '' +
        K.art(d.book.art.mesa.replace('mesa-luz.jpg', 'p19-mesa.jpg'), { cls: 'x19-bg' }) +
        '<div class="x19-lamp" aria-hidden="true"></div>' +
        K.head({ eyebrow: K.chap(ctx), title: 'Mesa de luz', cls: 'x19-head' }) +
        K.hint('Erga um slide contra a luz', 2400).replace('k-hint', 'k-hint x19-hint') +
        '<div class="x19-box" aria-hidden="true"><i class="x19-glow"></i></div>' +
        '<div class="x19-slides">' + s + '</div>' +
        '<p class="x19-cap" aria-live="polite"><span class="k-hand"></span><small></small></p>' +
        '<i class="x19-mote" style="--mx:22cqw;--my:34cqw;--t:9s;--dl:0s" aria-hidden="true"></i><i class="x19-mote" style="--mx:34cqw;--my:26cqw;--t:12s;--dl:-4s" aria-hidden="true"></i>' +
        '<i class="x19-mote" style="--mx:28cqw;--my:40cqw;--t:10s;--dl:-7s" aria-hidden="true"></i><i class="x19-mote" style="--mx:16cqw;--my:22cqw;--t:8s;--dl:-2s" aria-hidden="true"></i>';
    },
    enter: function (el, ctx) { LCBookLuz.wire(el, ctx, { pics: PICS, map: K.slots(ALL), base: BASE, when: when, pre: 'x19' }); },
    leave: function (el) { LCBookLuz.drop(el, 'x19'); }
  };

  /* comportamento comum às duas páginas da mesa de luz (p19 e p20 usam o mesmo, cada uma com seu prefixo) */
  if (!window.LCBookLuz) window.LCBookLuz = {
    wire: function (el, ctx, o) {
      var P = o.pre, box = el.querySelector('.' + P + '-box'), cap = el.querySelector('.' + P + '-cap'), up = null;
      var seen = ctx.shared.luz = ctx.shared.luz || {};
      // a caixa acende em dois piscos (120 ms cada), com estalo
      if (!ctx.reduced) {
        ctx.later(function () { ctx.sfx('click'); }, 120);
        ctx.later(function () { ctx.sfx('click'); }, 260);
      }
      function drop() {
        if (!up) return;
        up.classList.remove('is-up'); up.style.removeProperty('--tx'); up.style.removeProperty('--ty');
        el.classList.remove(P + '-lifted'); cap.classList.remove('is-on'); up = null;
      }
      function lift(b) {
        var i = +b.dataset.i, p = (o.map || ctx.d.pics)[o.pics[i]], n = o.base + i;
        var a = K.pos(b, el), c = K.pos(box, el), w = el.offsetWidth || 1;
        var cx = c.x + c.w * (P === 'x19' ? .5 : .47), cy = c.y + c.h * .5;
        b.style.setProperty('--tx', ((cx - a.cx) * 100 / w).toFixed(2) + 'cqw');
        b.style.setProperty('--ty', ((cy - a.cy) * 100 / w).toFixed(2) + 'cqw');
        b.classList.add('is-up'); el.classList.add(P + '-lifted'); up = b;
        cap.querySelector('span').textContent = p.caption;
        cap.querySelector('small').textContent = 'slide nº ' + (n < 10 ? '0' : '') + n + ' · ' + o.when(p);
        cap.classList.remove('is-on'); void cap.offsetWidth; cap.classList.add('is-on');
        ctx.sfx('camera');
        if (!seen[n]) {
          seen[n] = 1;
          try { window.dispatchEvent(new CustomEvent('lcbook:luz')); } catch (e) { /* nada */ }
          if (Object.keys(seen).length === 12) ctx.later(function () { ctx.sfx('success'); K.burst(el, a.cx, a.cy - a.h * .4, { n: 14, kind: 'spark', spread: w * .2, ctx: ctx }); }, 500);
        }
      }
      ctx.on(el.querySelector('.' + P + '-slides'), 'click', function (e) {
        var b = e.target.closest('.' + P + '-s'); if (!b) return;
        if (b === up) { drop(); ctx.sfx('paper'); return; }
        drop(); lift(b);
      });
      ctx.on(cap, 'click', function () { if (up) { drop(); ctx.sfx('paper'); } });
      if (o.after) o.after(seen);
    },
    drop: function (el, P) {
      el.querySelectorAll('.' + P + '-s.is-up').forEach(function (b) { b.classList.remove('is-up'); });
      el.classList.remove(P + '-lifted');
      var c = el.querySelector('.' + P + '-cap'); if (c) c.classList.remove('is-on');
    }
  };
  LCBook.define('p19', DEF);   // depois de LCBookLuz: o define pode chamar enter() na hora (link direto)
})();
