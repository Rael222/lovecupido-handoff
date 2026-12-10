/* p33 · Medalhas da gente — uma colcha de retalhos 3×3 sobre a mesa de feltro, uma medalha por marco (d.n.milestones).
   Marcos já vividos: medalha dourada com fita, o marco e a data. Os que faltam: contorno pontilhado, "faltam N dias".
   Tocar num retalho vira a peça (chime): a data por extenso e uma linha (bodas de d.anniversaries quando cabe).
   Entrada: retalhos aparecem e a costura se desenha 200 + 90·i, medalhas pulam 900 + 90·i, dica 2400. Estado: ctx.store.open[]. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var YEARS = { 365: 1, 730: 2, 1095: 3, 1826: 5, 3652: 10 };
  var LINES = {
    30: 'Um mês, e eu já sabia como você toma café.',
    100: 'Cem dias, e a Carol já chamava a gente de “os dois”.',
    500: 'Quinhentos dias: a Chapada tinha acabado de acontecer.',
    1000: 'Mil dias, e eu ainda fico boba quando você chega.'
  };
  // presente de cliente: sem as lembranças do exemplo (Carol, Chapada)
  var LINES_C = {
    30: LINES[30],
    100: 'Cem dias, e todo mundo já falava “os dois”.',
    500: 'Quinhentos dias, e cada um valeu.',
    1000: 'Mil dias, e eu ainda sorrio quando você chega.'
  };
  function addYears(dt, y) { var x = new Date(dt.getTime()); x.setFullYear(x.getFullYear() + y); return x; }
  var FABRIC = ['f0', 'f1', 'f2', 'f3', 'f4', 'f1', 'f2', 'f0', 'f3'];

  LCBook.define('p33', {
    title: 'Medalhas da gente',
    paper: 'art',
    html: function (d) {
      var src = d.book.art.parque.replace('parque-noite.jpg', 'p33-mesa.jpg'), M = d.n.milestones, f = d.fmt;
      var cu = K.custom(), LN = cu ? LINES_C : LINES;
      var reached = M.filter(function (m) { var y = YEARS[m.days]; return d.n.now >= (y ? addYears(d.start, y) : m.date); }).length;
      var patches = M.map(function (m, i) {
        var yrs = YEARS[m.days], dt = yrs ? addYears(d.start, yrs) : m.date, reachedNow = d.n.now >= dt, ann = yrs && (d.anniversaries || []).filter(function (a) { return a.years === yrs; })[0];
        var left = Math.max(0, Math.ceil((dt - d.n.now) / 864e5)); m = { big: m.big, label: m.label, days: m.days, reached: reachedNow };
        var line = m.reached ? (ann ? ann.line : LN[m.days] || 'Mais um ponto bem dado.') : 'Faltam ' + f.nf(left) + ' dias. Já separei a linha dourada.';
        var front = m.reached
          ? '<span class="x33-rib" aria-hidden="true"></span><span class="x33-medal"><b>' + K.esc(m.big) + '</b><i class="x33-sheen"></i></span>' +
            '<span class="x33-tag"><b>' + K.esc(m.label) + '</b><small>' + dt.getDate() + ' ' + f.mon(dt).toLowerCase() + ' ' + dt.getFullYear() + '</small></span>'
          : '<span class="x33-medal x33-medal--soon"><b>' + K.esc(m.big) + '</b></span>' +
            '<span class="x33-tag x33-tag--soon"><b>' + K.esc(m.label) + '</b><small>em breve · faltam ' + f.nf(left) + ' dias</small></span>';
        var back = '<span class="x33-bd">' + (m.reached ? '' : 'em ') + f.long(dt) + '</span><span class="x33-bl k-hand">' + K.esc(line) + '</span>' +
          (ann ? '<span class="x33-bb">bodas de ' + K.esc(ann.name) + '</span>' : '');
        return '<button class="x33-patch x33-' + FABRIC[i % FABRIC.length] + (m.reached ? '' : ' is-soon') + ' k-in k-in--fade" data-i="' + i + '" style="--d:' + (200 + 90 * i) + 'ms;--dm:' + (900 + 90 * i) + 'ms;--gl:' + (i * 0.7).toFixed(1) + 's" aria-label="' + K.esc(m.label) + ', ' + (m.reached ? f.long(dt) : 'em breve, faltam ' + f.nf(left) + ' dias') + '. Toque para virar">' +
          '<span class="x33-in"><span class="x33-f">' +
            '<svg class="x33-st k-draw" viewBox="0 0 264 240" aria-hidden="true"><rect x="10" y="10" width="244" height="220" rx="10"/></svg>' + front +
          '</span><span class="x33-b">' + back + '</span></span></button>';
      }).join('');
      return '' +
        K.art(src) +
        K.motes({ x: 74, y: 20, w: 26, h: 36, n: 8, z: 2 }) +   // poeira na luz do abajur (que fica na página ao lado)
        '<div class="x33-lamp" aria-hidden="true"></div>' +
        K.head({ eyebrow: 'Ponto por ponto', title: 'Medalhas da gente', cls: 'x33-head' }).replace('</header>', K.hint('Toque numa medalha', 2400) + '</header>') +
        '<svg class="x33-spool k-in" style="--d:300ms" viewBox="0 0 60 60" aria-hidden="true"><path class="x33-thread" d="M36 30C52 36 58 48 76 52"/><rect x="14" y="10" width="26" height="6" rx="2" fill="#B07A4A"/><rect x="14" y="44" width="26" height="6" rx="2" fill="#8A5632"/><rect x="17" y="16" width="20" height="28" fill="#C9A25E"/><path d="M17 20h20M17 24h20M17 28h20M17 32h20M17 36h20M17 40h20" stroke="#8C6A32" stroke-width=".8" opacity=".6"/></svg>' +
        '<div class="x33-quilt k-in k-in--grow" style="--d:100ms">' + patches + '</div>' +
        '<p class="x33-label k-hand k-in" style="--d:1900ms">' + reached + ' de ' + M.length + ' · costurado à mão ' + (cu ? K.esc(d.book.who.from.por + d.book.who.from.name) : 'pela Bia') + '</p>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x33-red');
      var svgs = el.querySelectorAll('.x33-st');
      for (var j = 0; j < svgs.length; j++) K.draw(svgs[j], { start: 200 + 90 * j, stagger: 0, min: 420, max: 520 });
      var open = ctx.store.open || [];
      open.forEach(function (i) { var p = el.querySelector('.x33-patch[data-i="' + i + '"]'); if (p) p.classList.add('is-flip'); });
    },
    enter: function (el, ctx) {
      ctx.later(function () { el.classList.add('x33-sewn'); }, ctx.reduced ? 0 : 1300);
      ctx.on(el, 'click', function (e) {
        var p = e.target.closest && e.target.closest('.x33-patch'); if (!p) return;
        var i = +p.getAttribute('data-i'), open = ctx.store.open = ctx.store.open || [];
        var on = !p.classList.contains('is-flip');
        p.classList.toggle('is-flip', on);
        var k = open.indexOf(i); if (on && k < 0) open.push(i); if (!on && k >= 0) open.splice(k, 1);
        ctx.sfx(on ? 'chime' : 'paper');
        if (on && !p.classList.contains('is-soon')) {
          ctx.later(function () { var q = K.pos(p, el); K.burst(el, q.cx, q.cy, { n: 9, kind: 'spark', color: '#F3DDA0', spread: el.offsetWidth * .1, size: 2.6, ctx: ctx }); }, ctx.reduced ? 0 : 300);
        }
      });
    },
    leave: function (el) { el.classList.remove('x33-sewn'); }
  });
})();
