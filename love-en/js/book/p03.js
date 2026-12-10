/* p03 · Cap. I "Aceso desde 14 de março" — farol ao entardecer. Uma placa de latão mostra anos · meses · dias
   juntos e, embaixo, um contador de horas:minutos:segundos em plaquinhas que viram (ao vivo, 1 s).
   Toque no farol: o facho gira e varre a página (luz que dá a volta), sino, os números pulsam.
   Na 3ª vez uma gaivota atravessa e a linha de baixo vira "N dias e nenhum repetido". */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var LINE = 'e contando, segundo a segundo';
  var LINE3 = function (d) { return d.fmt.nf(d.n.days) + ' dias e nenhum repetido'; };
  var LAMP = { x: 67.4, y: 19.2 };   // lanterna do farol na pintura (cqw)

  // tempo desde o dia 1 que sobra depois dos dias inteiros (no instante real do primeiro encontro, no fuso da cidade)
  function hms(d) {
    var r = ((Date.now() - (d.startInstant || d.start).getTime()) % 864e5 + 864e5) % 864e5;
    var s = Math.floor(r / 1000);
    return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  }
  function digits(t) { var o = []; t.forEach(function (v) { o.push(Math.floor(v / 10), v % 10); }); return o; }
  function col(v) {
    var h = ''; for (var j = 0; j <= 10; j++) h += '<i>' + (j % 10) + '</i>';
    return '<span class="x3-fd"><span class="x3-fdc" style="--v:' + v + '">' + h + '</span></span>';
  }
  var GULL = '<svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 10c6-6 11-7 18-1 7-6 12-5 18 1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  LCBook.define('p03', {
    title: 'Aceso desde 14 de março',
    paper: 'art',
    html: function (d, ctx) {
      var t = d.n.ymd, dg = digits(hms(d)), glit = '';
      [[3, 88, 0], [92, 90, 900], [12, 127, 1700], [84, 125, 600], [28, 136, 2300], [66, 137.5, 1300]].forEach(function (g) {
        glit += '<i style="left:' + g[0] + 'cqw;top:' + g[1] + 'cqw;--w:' + g[2] + 'ms"></i>';
      });
      var cell = function (v, lab, j) {
        return '<div class="x3-cell"><b class="x3-n k-num" style="--j:' + j + '">' + v + '</b><span>' + lab + '</span></div>';
      };
      return '' +
        K.art(d.book.art.farol, { kb: true }) +
        '<div class="k-scrim k-scrim--b x3-scrim" aria-hidden="true"></div>' +
        '<div class="x3-tl" aria-hidden="true"></div>' +
        '<div class="x3-glit" aria-hidden="true">' + glit + '</div>' +
        '<div class="x3-glow" style="left:' + LAMP.x + 'cqw;top:' + LAMP.y + 'cqw" aria-hidden="true"></div>' +
        '<div class="x3-beam" style="left:' + LAMP.x + 'cqw;top:' + LAMP.y + 'cqw" aria-hidden="true"><i></i></div>' +
        '<span class="x3-gull x3-gull--a" aria-hidden="true">' + GULL + '</span>' +
        '<span class="x3-gull x3-gull--b" aria-hidden="true">' + GULL + '</span>' +
        '<span class="x3-fly" aria-hidden="true">' + GULL + '</span>' +
        '<button class="k-hot x3-lamp" style="--x:' + LAMP.x + 'cqw;--y:' + LAMP.y + 'cqw;--s:20cqw" aria-label="Acender o facho do farol"></button>' +
        K.head({ eyebrow: K.chap(ctx) || 'Capítulo I', title: 'Aceso desde <span>' + (d.fmt && d.fmt.dm ? d.fmt.dm(d.start) : '14 de março') + '</span>', align: 'left', cls: 'x3-head', d0: 80 }) +
        '<div class="x3-low">' +
          '<p class="k-eyebrow x3-k k-in" style="--d:300ms">Juntos há</p>' +
          '<div class="x3-plaque k-in k-in--grow" style="--d:380ms" role="group" aria-label="' + d.n.together + '">' +
            '<i class="x3-screw"></i><i class="x3-screw"></i><i class="x3-screw"></i><i class="x3-screw"></i>' +
            cell(t.y, t.y === 1 ? 'ano' : 'anos', 0) + '<em></em>' + cell(t.m, t.m === 1 ? 'mês' : 'meses', 1) + '<em></em>' + cell(t.d, t.d === 1 ? 'dia' : 'dias', 2) +
          '</div>' +
          '<div class="x3-flaps k-in" style="--d:520ms" aria-hidden="true">' +
            '<div class="x3-grp">' + col(dg[0]) + col(dg[1]) + '<small>horas</small></div><b>:</b>' +
            '<div class="x3-grp">' + col(dg[2]) + col(dg[3]) + '<small>min</small></div><b>:</b>' +
            '<div class="x3-grp">' + col(dg[4]) + col(dg[5]) + '<small>seg</small></div>' +
          '</div>' +
          '<p class="x3-line k-in" style="--d:1500ms" aria-live="polite">' + LINE + '</p>' +
          K.hint('Toque no farol para acender o facho', 2400) +
        '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x3-rm');
      if ((ctx.store.taps || 0) >= 3) el.querySelector('.x3-line').textContent = LINE3(ctx.d);
    },
    enter: function (el, ctx) {
      var d = ctx.d, cols = el.querySelectorAll('.x3-fdc'), nums = el.querySelectorAll('.x3-n');
      var t = d.n.ymd, vals = [t.y, t.m, t.d], cur = digits(hms(d));
      nums.forEach(function (n, j) { K.countUp(n, vals[j], { ctx: ctx, ms: 1100, delay: 120 * j }); });
      var set = function (j, v, snap) {
        var c = cols[j];
        if (snap) { c.classList.add('is-snap'); c.style.setProperty('--v', v); void c.offsetWidth; c.classList.remove('is-snap'); return; }
        var old = +c.style.getPropertyValue('--v');
        if (old === 9 && v === 0) {           // 9 → 0 segue rolando para o "0" de baixo e volta sem transição
          c.style.setProperty('--v', 10);
          ctx.later(function () { if (+c.style.getPropertyValue('--v') === 10) set(j, 0, true); }, 460);
        } else c.style.setProperty('--v', v);
      };
      // as plaquinhas começam no zero e rolam até a hora certa
      if (!ctx.reduced) {
        cols.forEach(function (c, j) { set(j, 0, true); });
        cols.forEach(function (c, j) { ctx.later(function () { set(j, cur[j]); }, 400 + 90 * j); });
      } else cols.forEach(function (c, j) { set(j, cur[j], true); });
      ctx.later(function () {
        ctx.every(function () {
          var nx = digits(hms(d)), moved = false;
          for (var j = 0; j < 6; j++) if (nx[j] !== cur[j]) { set(j, nx[j]); moved = true; }
          cur = nx;
          if (moved) ctx.sfx('click', { vol: .25, soft: true });
        }, 1000);
      }, ctx.reduced ? 0 : 1000);

      var lamp = el.querySelector('.x3-lamp'), beam = el.querySelector('.x3-beam'), plaque = el.querySelector('.x3-plaque');
      var line = el.querySelector('.x3-line'), fly = el.querySelector('.x3-fly'), busy = false;
      var replay = function (n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
      ctx.on(lamp, 'click', function () {
        if (busy) return; busy = true;
        lamp.classList.add('is-used');
        ctx.store.taps = (ctx.store.taps || 0) + 1;
        replay(beam, 'is-sweep'); replay(lamp, 'is-press');
        ctx.sfx('bell');
        ctx.later(function () { replay(plaque, 'is-pulse'); ctx.sfx('sparkle'); }, ctx.reduced ? 0 : 560);
        ctx.later(function () {
          var w = el.offsetWidth / 100;
          K.burst(el, LAMP.x * w, LAMP.y * w, { n: 8, kind: 'spark', color: '#FFE7B0', spread: w * 12, ctx: ctx });
        }, ctx.reduced ? 0 : 600);
        if (ctx.store.taps === 3 || (ctx.store.taps > 3 && ctx.store.taps % 3 === 0)) {
          replay(fly, 'is-on');
          ctx.later(function () { line.textContent = LINE3(d); replay(line, 'is-new'); ctx.sfx('chime'); }, ctx.reduced ? 0 : 900);
        }
        ctx.later(function () { busy = false; }, ctx.reduced ? 250 : 1250);
      });
    },
    leave: function (el) {
      ['.x3-beam', '.x3-plaque', '.x3-fly', '.x3-line', '.x3-lamp'].forEach(function (s) {
        var n = el.querySelector(s); n.classList.remove('is-sweep', 'is-pulse', 'is-on', 'is-new', 'is-press');
      });
    }
  });
})();
