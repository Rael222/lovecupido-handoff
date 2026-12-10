/* p20 · Mesa de luz (dupla, direita) — a outra metade da caixa de luz: slides nº 07–12, a xícara de café com vapor
   e o contador de slides erguidos nas duas páginas. Mesmo gesto da p19: tocar ergue o slide contra a luz, tocar de novo devolve. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var PICS = ['show', 'pacoca', 'itacare', 'sofa', 'chuva', 'aniversario'];
  var BASE = 7;
  var SPOT = [[9, 47.5, 2], [36, 46.5, -1.5], [63, 47.5, 1], [9.5, 76.5, -2], [36.5, 76, 1.5], [63, 76.5, -2.5]];
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var two = function (n) { return (n < 10 ? '0' : '') + n; };
  function when(p) {
    var a = p.date.split('-'), pl = String(p.place || '').split('·')[0].trim();
    return (pl ? pl + ' · ' : '') + MES[+a[1] - 1] + ' ' + a[0];
  }
  // as doze fotos da caixa de luz (p19 + p20): num presente de cliente, fotos seguidas sem repetir enquanto houver
  var ALL = ['festa', 'cafe', 'praia', 'ladeira', 'umano', 'mudanca', 'show', 'pacoca', 'itacare', 'sofa', 'chuva', 'aniversario'];
  function count(seen) { var n = Object.keys(seen || {}).length; return n >= 12 ? 'os doze, contra a luz' : n + ' de 12 contra a luz'; }

  var DEF = {
    paper: 'art',
    html: function (d) {
      var s = '', M = K.slots(ALL);
      PICS.forEach(function (k, i) {
        var p = M[k], n = BASE + i, o = SPOT[i];
        s += '<button class="x20-s k-in k-in--drop" data-i="' + i + '" style="--x:' + o[0] + 'cqw;--y:' + o[1] + 'cqw;--r:' + o[2] + 'deg;--d:' + (300 + 110 * i) + 'ms" ' +
          'aria-label="Erguer o slide ' + n + ' contra a luz: ' + K.esc(p.alt) + '">' +
          '<span class="x20-m">' + K.photo(p, { cls: 'x20-w' }) + '<b>nº ' + two(n) + '</b></span></button>';
      });
      return '' +
        K.art(d.book.art.mesa.replace('mesa-luz.jpg', 'p20-mesa.jpg'), { cls: 'x20-bg' }) +
        '<svg class="x20-steam" viewBox="0 0 40 60" aria-hidden="true"><g fill="none" stroke="#FFF3E4" stroke-linecap="round" stroke-width="1.6">' +
          '<path d="M12 56c-5-8 5-12 0-21s4-13 1-22"/><path d="M21 58c-5-9 6-13 0-23s5-14 1-24"/><path d="M30 56c-4-8 5-12 0-20s4-12 1-20"/></g></svg>' +
        '<header class="k-head k-head--left x20-head">' +
          '<p class="k-eyebrow k-in" style="--d:0ms">Mesa de luz · II</p>' +
          '<p class="x20-count k-hand k-in" style="--d:120ms" aria-live="polite">0 de 12 contra a luz</p>' +
        '</header>' +
        K.hint('Erga os outros seis', 2400).replace('k-hint', 'k-hint x20-hint') +
        '<div class="x20-box" aria-hidden="true"><i class="x20-glow"></i></div>' +
        '<div class="x20-slides">' + s + '</div>' +
        '<p class="x20-cap" aria-live="polite"><span class="k-hand"></span><small></small></p>';
    },
    init: function (el, ctx) { el.querySelector('.x20-count').textContent = count(ctx.shared.luz); },
    enter: function (el, ctx) {
      var c = el.querySelector('.x20-count');
      c.textContent = count(ctx.shared.luz);
      ctx.on(window, 'lcbook:luz', function () {
        c.textContent = count(ctx.shared.luz);
        c.classList.remove('is-new'); void c.offsetWidth; c.classList.add('is-new');
      });
      LCBookLuz.wire(el, ctx, { pics: PICS, map: K.slots(ALL), base: BASE, when: when, pre: 'x20' });
    },
    leave: function (el) { LCBookLuz.drop(el, 'x20'); }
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
  LCBook.define('p20', DEF);   // depois de LCBookLuz: o define pode chamar enter() na hora (link direto)
})();
