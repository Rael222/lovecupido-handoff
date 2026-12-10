/* p16 · No varal do tempo — céu de entardecer (varal.jpg) com dois varais. Oito fotos da nossa linha do tempo presas com
   pregadores, a data escrita à mão embaixo, e lâmpadas penduradas entre elas. Entrada: os fios se desenham, as fotos caem
   uma a uma no varal e balançam até parar. Toque numa foto: ela balança e conta o que foi aquele dia. "Apagar as luzes":
   a página anoitece, as lâmpadas esquentam uma a uma, as fotos ficam contra a luz e aparecem vaga-lumes. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var PHOTO = { cozinha: 'pizza', viagem: 'cachoeira', selfie: 'reveillon', casal: 'retrato' };   // timeline → d.pics
  var COPY = {
    eyebrow: 'Capítulo XII · linha do tempo',
    hint: 'Toque numa foto ou apague as luzes',
    off: 'Apagar as luzes', on: 'Acender o dia',
    idle: 'Oito dias que eu penduraria em qualquer parede.'
  };
  // varal: y = base + 24·t·(1−t), x = 3 + 94·t  (cqw)
  var LINES = [34, 76], XS = [17, 39, 61, 83], GAPS = [28, 50, 72];
  function yAt(base, x) { var t = (x - 3) / 94; return base + 24 * t * (1 - t); }
  var NUM = ['', 'Um dia', 'Dois dias', 'Três dias', 'Quatro dias', 'Cinco dias', 'Seis dias', 'Sete dias', 'Oito dias'];
  // os dias pendurados: a linha do tempo; num presente de cliente com menos de oito, completa com fotos ainda não usadas
  function items(d) {
    var tl = (d.timeline || []).slice(0, 8).map(function (e) { return { title: e.title, date: e.date, text: e.text, key: PHOTO[e.photo] || e.photo }; });
    if (K.custom() && tl.length < 8) {
      var used = tl.map(function (e) { return d.pics[e.key]; });
      (d.picList || []).forEach(function (p) {
        if (tl.length >= 8 || used.indexOf(p) >= 0) return;
        used.push(p); tl.push({ title: p.label, date: p.date, text: p.caption, key: p });
      });
    }
    return tl;
  }
  function dmy(iso) { var a = String(iso || '').split('-'); return a.length < 3 ? '' : (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0]; }

  LCBook.define('p16', {
    title: 'No varal do tempo',
    paper: 'art',
    html: function (d, ctx) {
      var tl = items(d), h = K.art(d.book.art.varal, { cls: 'x16-art' });
      h += '<i class="x16-night" aria-hidden="true"></i>';
      h += K.head({ eyebrow: K.chap(ctx, 'linha do tempo') || COPY.eyebrow, title: 'No varal do tempo', cls: 'x16-head' });
      h += K.hint(COPY.hint, 2600).replace('k-hint', 'k-hint x16-hint');
      // os dois fios
      h += '<svg class="x16-lines k-draw" viewBox="0 0 100 141.42" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#3A2430" stroke-width=".32" stroke-linecap="round">' +
        LINES.map(function (b) { return '<path d="M1 ' + (b - .6) + 'Q50 ' + (b + 12) + ' 99 ' + (b - .6) + '"/>'; }).join('') + '</g></svg>';
      // lâmpadas nos vãos
      var bi = 0;
      LINES.forEach(function (b) {
        GAPS.forEach(function (x) {
          h += '<i class="x16-bulb" style="--x:' + x + 'cqw;--y:' + yAt(b, x).toFixed(2) + 'cqw;--bd:' + (bi * 60) + 'ms;--fl:' + (2.4 + (bi % 3) * .7) + 's"></i>'; bi++;
        });
      });
      // as fotos
      tl.forEach(function (e, j) {
        var key = e.key, b = LINES[j < 4 ? 0 : 1], x = XS[j % 4], y = yAt(b, x), r = ((j * 5) % 7 - 3) * 1.1;
        h += '<figure class="x16-ph" style="--x:' + (x - 9.5) + 'cqw;--y:' + (y - .4).toFixed(2) + 'cqw;--r:' + r.toFixed(1) + 'deg;--d:' + (500 + 140 * j) + 'ms;--sw:' + (4 + (j % 3)) + 's">' +
          '<button class="x16-in" data-i="' + j + '" aria-label="' + K.esc(e.title) + ', ' + dmy(e.date) + '">' +
          K.photo(key, { cls: 'x16-img' }) + '<figcaption class="k-hand">' + dmy(e.date) + '</figcaption></button>' +
          '<i class="x16-peg"></i></figure>';
      });
      h += '<div class="x16-cap" aria-live="polite"><strong></strong><span class="k-hand">' + (tl.length === 8 || !tl.length ? COPY.idle : NUM[tl.length] + ' que eu penduraria em qualquer parede.') + '</span></div>';
      for (var f = 0; f < 6; f++) h += '<i class="x16-fly" style="--fx:' + (12 + f * 15) + 'cqw;--fy:' + (60 + (f * 23) % 50) + 'cqw;--ft:' + (5 + f % 3 * 1.6) + 's;--fd:-' + (f * 1.3).toFixed(1) + 's"></i>';
      h += '<button class="k-btn k-btn--ghost x16-btn k-in" style="--d:2000ms" aria-pressed="false">' + COPY.off + '</button>';
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x16-rm');
      K.draw(el.querySelector('.x16-lines'), { start: 0, stagger: 220, min: 800, max: 800 });
      apply(el, ctx);
      if (ctx.store.sel != null) caption(el, ctx, ctx.store.sel, false);
    },
    enter: function (el, ctx) {
      // pregadores "tac" quando cada foto cai no fio
      if (!ctx.reduced) for (var j = 0; j < el.querySelectorAll('.x16-ph').length; j++) ctx.later(function () { ctx.sfx('click', { gain: .35 }); }, 500 + 140 * j + 280);
      ctx.on(el.querySelector('.x16-btn'), 'click', function () {
        ctx.store.night = !ctx.store.night; apply(el, ctx);
        ctx.sfx(ctx.store.night ? 'click' : 'tap');
        if (ctx.store.night) ctx.later(function () { ctx.sfx('sparkle', { gain: .5 }); }, ctx.reduced ? 0 : 450);
      });
      ctx.on(el, 'click', function (e) {
        var b = e.target.closest && e.target.closest('.x16-in'); if (!b || !el.contains(b)) return;
        var j = +b.getAttribute('data-i'), fig = b.parentNode;
        fig.classList.remove('is-swing'); void fig.offsetWidth; fig.classList.add('is-swing');
        ctx.sfx('paper', { gain: .6 });
        ctx.store.sel = j; caption(el, ctx, j, true);
      });
    },
    leave: function (el) {
      el.querySelectorAll('.x16-ph.is-swing').forEach(function (f) { f.classList.remove('is-swing'); });
    }
  });

  function apply(el, ctx) {
    var n = !!ctx.store.night, btn = el.querySelector('.x16-btn');
    el.classList.toggle('x16-dark', n);
    btn.textContent = n ? COPY.on : COPY.off; btn.setAttribute('aria-pressed', n ? 'true' : 'false');
  }
  function caption(el, ctx, j, anim) {
    var e = items(ctx.d)[j]; if (!e) return;
    var c = el.querySelector('.x16-cap');
    c.querySelector('strong').textContent = e.title + ' · ' + dmy(e.date);
    c.querySelector('span').textContent = e.text;
    el.querySelectorAll('.x16-ph').forEach(function (f, k) { f.classList.toggle('is-sel', k === j); });
    if (anim) { c.classList.remove('is-on'); void c.offsetWidth; c.classList.add('is-on'); }
  }
})();
