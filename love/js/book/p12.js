/* p12 · Quatro poses, um flash — cabine de fotos antiga (p12-cabine.jpg). A tira de quatro fotos já está pendurada, revelada.
   "Tirar as fotos de novo": a moeda cai, a tira recolhe, o visor conta 3-2-1, quatro flashes, e a tira nova desce
   imprimindo, com as fotos se revelando do papel em branco até a cor. Cada rodada traz outras quatro fotos. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var SETS = [['sofa', 'chuva', 'feira', 'aniversario'], ['barco', 'passaporte', 'pelo', 'pastel'], ['itacare', 'umano', 'mirante', 'pacoca']];
  var LABELS = ['2025', '25 · 26', 'sempre'];
  var COPY = {
    eyebrow: 'Capítulo IX · cabine de fotos',
    hint: 'Toque para tirar as fotos de novo',
    btn: 'Tirar as fotos de novo',
    sign: 'Fotos', small: 'quatro poses · um flash',
    done: ['a quarta pose sempre sai a melhor', 'você piscou na segunda. de novo.', 'guardo todas, até as tremidas']
  };
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg>';

  // fotos de cada tira (presente de cliente: sem repetir enquanto houver fotos) e o rótulo com os anos das fotos
  function pics(set) { var P = K.slots([].concat.apply([], SETS)); return SETS[set].map(function (k) { return P[k]; }); }
  function label(set) {
    if (!K.custom() || set === 2) return LABELS[set];
    var ys = pics(set).map(function (p) { return p && p.dt ? p.dt.getFullYear() : 0; }).filter(Boolean);
    if (!ys.length) return LABELS[set];
    var a = Math.min.apply(null, ys), b = Math.max.apply(null, ys);
    return a === b ? String(a) : String(a).slice(2) + '–' + String(b).slice(2);   // '21–24': cabe na tira estreita
  }
  function lab(set) { return K.ini().join(' &amp; ') + ' · ' + label(set); }
  function frames(set) {
    return pics(set).map(function (k, j) {
      return '<span class="x12-fr">' + K.photo(k, { cls: 'x12-ph' }) + '<i class="x12-dev" style="--dd:' + (j * 320) + 'ms"></i></span>';
    }).join('');
  }
  function setPhotos(el, ctx, set) {
    var imgs = el.querySelectorAll('.x12-ph img');
    pics(set).forEach(function (p, j) {
      if (!p || !imgs[j]) return;
      imgs[j].src = p.src; imgs[j].alt = p.alt || ''; imgs[j].style.objectPosition = p.focus || '50% 50%';
    });
    el.querySelector('.x12-lab').innerHTML = lab(set);
  }

  LCBook.define('p12', {
    title: 'Quatro poses, um flash',
    paper: 'art',
    html: function (d, ctx) {
      var h = K.art(d.book.art.mesa.replace(/[^\/]+$/, 'p12-cabine.jpg'), { cls: 'x12-art' });
      h += '<i class="x12-lamp" aria-hidden="true"></i>';
      h += K.head({ eyebrow: K.chap(ctx, 'cabine de fotos') || COPY.eyebrow, title: 'Quatro poses, um flash', cls: 'x12-head' });
      h += K.hint(COPY.hint, 2400).replace('k-hint', 'k-hint x12-hint');
      // letreiro
      h += '<div class="x12-sign" aria-hidden="true"><i class="x12-glow"></i><b>' + COPY.sign + '</b><small>' + COPY.small + '</small><i class="x12-gloss"></i></div>';
      // visor da contagem + moeda
      h += '<div class="x12-disp" aria-live="polite"><span class="x12-num">' + HEART + '</span></div>';
      h += '<i class="x12-coin" aria-hidden="true"></i>';
      // a tira
      h += '<div class="x12-slot"><div class="x12-strip">' + frames(0) + '<span class="x12-lab k-hand">' + lab(0) + '</span></div></div>';
      h += '<i class="x12-mouth" aria-hidden="true"></i>';
      h += '<p class="x12-note k-hand" aria-live="polite"></p>';
      h += '<button class="k-btn x12-btn k-in" style="--d:1900ms">' + COPY.btn + '</button>';
      h += '<i class="x12-flash" aria-hidden="true"></i>';
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x12-rm');
      if (ctx.store.set) setPhotos(el, ctx, ctx.store.set);
    },
    enter: function (el, ctx) {
      var strip = el.querySelector('.x12-strip'), num = el.querySelector('.x12-num'), btn = el.querySelector('.x12-btn'),
        flash = el.querySelector('.x12-flash'), coin = el.querySelector('.x12-coin'), note = el.querySelector('.x12-note'), busy = false;
      var R = ctx.reduced, T = R ? { cd: 250, fl: 250 } : { cd: 700, fl: 800 };
      function restart(n, c) { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); }
      ctx.on(btn, 'click', function () {
        if (busy) return; busy = true; btn.setAttribute('aria-disabled', 'true'); el.classList.add('x12-busy');
        note.classList.remove('is-on');
        var set = ctx.store.set = ((ctx.store.set || 0) + 1) % SETS.length, t = 0;
        // moeda + a tira recolhe
        restart(coin, 'is-in'); ctx.sfx('coin');
        strip.classList.add('is-out');
        t += R ? 200 : 650;
        ctx.later(function () { setPhotos(el, ctx, set); }, t);
        // 3 · 2 · 1
        ['3', '2', '1'].forEach(function (n, j) {
          ctx.later(function () { num.textContent = n; restart(num, 'is-tick'); ctx.sfx('click', { gain: .6 }); }, t + j * T.cd);
        });
        t += 3 * T.cd;
        // quatro flashes
        for (var j = 0; j < 4; j++) (function (j) {
          ctx.later(function () {
            num.textContent = (j + 1) + '/4'; restart(num, 'is-tick');
            if (!R) restart(flash, 'is-on');
            ctx.sfx('camera');
          }, t + j * T.fl);
        })(j);
        t += 4 * T.fl;
        // a tira nova desce imprimindo e as fotos se revelam
        ctx.later(function () {
          num.innerHTML = HEART; restart(num, 'is-tick');
          strip.classList.add('is-print', 'is-blank'); void strip.offsetWidth; strip.classList.remove('is-out');
          ctx.sfx('unfold');
        }, t);
        ctx.later(function () { strip.classList.add('is-dev'); }, t + (R ? 100 : 800));
        ctx.later(function () {
          strip.classList.remove('is-print', 'is-blank', 'is-dev');
          note.textContent = COPY.done[set % COPY.done.length]; restart(note, 'is-on');
          ctx.sfx('success');
          var q = K.pos(el.querySelector('.x12-slot'), el); K.burst(el, q.cx, q.y + q.h * .92, { n: 10, kind: 'spark', color: '#F3DDA0', spread: el.offsetWidth * .14, ctx: ctx });
          busy = false; btn.removeAttribute('aria-disabled'); el.classList.remove('x12-busy');
        }, t + (R ? 400 : 2900));
      });
    },
    leave: function (el, ctx) {
      // virou a página no meio: a tira fica pendurada e revelada, o visor volta ao coração
      var strip = el.querySelector('.x12-strip');
      strip.classList.remove('is-out', 'is-print', 'is-blank', 'is-dev');
      setPhotos(el, ctx, ctx.store.set || 0);
      el.querySelector('.x12-num').innerHTML = HEART;
      el.querySelector('.x12-flash').classList.remove('is-on');
      el.querySelector('.x12-coin').classList.remove('is-in');
      el.querySelector('.x12-btn').removeAttribute('aria-disabled'); el.classList.remove('x12-busy');
    }
  });
})();
