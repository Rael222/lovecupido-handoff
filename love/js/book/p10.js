/* p10 · Pregado na memória — quadro de lembranças (mural.jpg): duas polaroides, uma foto quadrada, uma tira de filme,
   um ingresso e um selo carimbado. Começa vazio; depois que a página pousa, as peças caem uma a uma e os alfinetes
   entram. Toque em qualquer peça para ela virar e mostrar o verso (data + uma linha). Virar tudo libera um bilhete. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dots(iso) { var a = String(iso || '').split('-'); return a.length < 3 ? '' : a[2] + '·' + a[1] + '·' + a[0]; }
  function monY(iso) { var a = String(iso || '').split('-'); return a.length < 3 ? '' : MON[+a[1] - 1] + ' ' + a[0]; }

  // textos novos desta página (relatados ao dono do data.js)
  var COPY = {
    eyebrow: 'Capítulo VII',
    hint: 'Toque numa peça para ler o verso',
    umano: 'Um ano. Duas taças, uma rosa e a sua mão sem largar a minha.',
    mirante: 'Pai Inácio. O sol indo embora e eu olhando pra você.',
    cachoeira: 'Água gelada, meu grito e a sua risada ecoando.',
    film: 'Paçoca, Itacaré e o sofá: três quadros, um verão inteiro.',
    ticket: 'Saí sem voz. Voltaria amanhã, nos seus ombros de novo.',
    stamp: 'postado em 14·03·2023',
    note: 'tudo nosso,<br>tudo aqui',
    done: 'leu todos os versos. agora já sabe de cor.'
  };

  function face(inner, cls) { return '<span class="x10-f ' + (cls || '') + '">' + inner + '</span>'; }
  function back(date, line) { return '<span class="x10-b"><b>' + date + '</b><span>' + line + '</span></span>'; }
  // uma peça que vira: o <button> é o alvo do toque; --x/--y/--w/--r posicionam, --d atrasa a queda
  function item(o, front, backHtml, extra) {
    return '<div class="x10-it ' + o.cls + ' k-in k-in--drop" style="--x:' + o.x + 'cqw;--y:' + o.y + 'cqw;--w:' + o.w + 'cqw;--r:' + o.r + 'deg;--d:' + o.d + 'ms;--dp:' + (o.d + 560) + 'ms">' +
      '<button class="x10-fl" data-flip aria-label="' + o.label + '">' + front + backHtml + '</button>' + (extra || '') + '</div>';
  }
  function pin(x, y, c) { return '<i class="x10-pin' + (c ? ' x10-pin--' + c : '') + '" style="--px:' + x + '%;--py:' + y + '"></i>'; }
  function tape(x, y, r, c) { return '<i class="x10-tape k-tape k-tape--' + c + '" style="--x:' + x + '%;--y:' + y + ';--r:' + r + 'deg"></i>'; }

  K.def('p10-circ', '<path id="p10-circ" d="M30 30m-18.6 0a18.6 18.6 0 1 1 37.2 0a18.6 18.6 0 1 1 -37.2 0"/>');

  LCBook.define('p10', {
    title: 'Pregado na memória',
    paper: 'art',
    html: function (d, ctx) {
      var P = K.slots(['umano', 'mirante', 'pacoca', 'itacare', 'sofa', 'cachoeira', 'show', 'ladeira']), D = 350, S = 160, h = '';
      // presente de cliente: legendas e versos vêm das fotos; selo e carimbo, da cidade e da data do primeiro encontro
      var cu = K.custom(), B = d.book, st = d.start, two = function (v) { return ('0' + v).slice(-2); };
      var C = cu ? {
        umano: K.esc(P.umano.caption), mirante: K.esc(P.mirante.caption), cachoeira: K.esc(P.cachoeira.caption), ticket: K.esc(P.show.caption),
        film: 'Três quadros, um pedaço inteiro da gente.', stamp: 'postado em ' + two(st.getDate()) + '·' + two(st.getMonth() + 1) + '·' + st.getFullYear()
      } : COPY;
      var city = cu ? B.city.name : 'Salvador', ring = 'CORREIO DO AMOR · ' + city.toUpperCase() + ' ·';
      var lab = function (k, demo) { return cu ? K.esc(B.short(P[k].label, 13)) : demo; };   // cabe na borda da polaroide
      h += K.art(d.book.art.mural, { cls: 'x10-art' });
      h += '<i class="x10-sun" aria-hidden="true"></i>';
      h += K.head({ eyebrow: K.chap(ctx) || COPY.eyebrow, title: 'Pregado na memória', cls: 'x10-head' });
      // 0 · polaroide do primeiro ano
      h += item({ cls: 'x10-pola', x: 15, y: 42.5, w: 31, r: -5, d: D, label: 'Virar a polaroide de um ano de namoro' },
        face(K.photo(P.umano, { cls: 'x10-ph x10-ph--45' }) + '<em>' + lab('umano', 'um ano') + '</em>'), back(dots(P.umano.date), C.umano), tape(50, '-2.2cqw', 4, 'gold'));
      // 1 · polaroide do mirante
      h += item({ cls: 'x10-pola x10-sway', x: 53, y: 41, w: 30, r: 4, d: D + S, label: 'Virar a polaroide do mirante' },
        face(K.photo(P.mirante, { cls: 'x10-ph x10-ph--45' }) + '<em>' + lab('mirante', 'Pai Inácio') + '</em>'), back(dots(P.mirante.date), C.mirante), pin(50, '-1.3cqw'));
      // 2 · tira de filme (Paçoca, Itacaré, sofá)
      h += item({ cls: 'x10-film', x: 13, y: 88, w: 50, r: -3, d: D + 2 * S, label: 'Virar a tira de filme' },
        face('<span class="k-film">' + K.photo(P.pacoca) + K.photo(P.itacare) + K.photo(P.sofa) + '</span>'), back(monY(P.pacoca.date) === monY(P.sofa.date) ? monY(P.pacoca.date) : monY(P.pacoca.date) + ' – ' + monY(P.sofa.date), C.film), pin(8, '1.2cqw', 'gold') + pin(92, '1.2cqw', 'gold'));
      // 3 · foto quadrada da cachoeira
      h += item({ cls: 'x10-sq', x: 64, y: 84, w: 23, r: 5, d: D + 3 * S, label: 'Virar a foto da cachoeira' },
        face(K.photo(P.cachoeira, { cls: 'x10-ph' })), back(dots(P.cachoeira.date), C.cachoeira), tape(50, '-2cqw', -6, 'sage'));
      // 4 · ingresso do show
      h += item({ cls: 'x10-tk', x: 12.5, y: 111, w: 38, r: -4, d: D + 4 * S, label: 'Virar o ingresso do show' },
        face('<span class="k-ticket x10-tk__in">' + K.photo(P.show, { cls: 'x10-tk__ph' }) +
          '<span class="x10-tk__t"><small>Ingresso</small><strong>' + (cu ? 'Aquele dia' : 'Aquele show') + '</strong><small>' + dots(P.show.date) + (cu ? '' : ' · SP') + '</small></span><span class="x10-tk__n">Nº 0314</span></span>'),
        back(dots(P.show.date), C.ticket), pin(88, '.6cqw'));
      // 5 · selo carimbado
      h += item({ cls: 'x10-st', x: 69, y: 108, w: 16, r: 7, d: D + 5 * S, label: 'Virar o selo do correio do amor' },
        face('<span class="x10-st__in">' + K.photo(P.ladeira, { cls: 'x10-st__ph' }) + '<b' + (city.length > 10 ? ' style="font-size:' + (10 / city.length).toFixed(2) + 'em"' : '') + '>' + K.esc(city) + '</b><i>' + two(st.getDate()) + '·' + two(st.getMonth() + 1) + '</i></span>'),
        '<span class="x10-b x10-st__b"><span>' + C.stamp + '</span></span>', '');
      // carimbo por cima do selo (não vira: está "no quadro")
      h += '<svg class="x10-pm k-in k-in--fade" style="--d:' + (D + 5 * S + 700) + 'ms" viewBox="0 0 100 60" aria-hidden="true">' +
        '<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="30" cy="30" r="22"/><circle cx="30" cy="30" r="15.5" stroke-width=".8"/>' +
        '<path d="M56 18c7-4 13 4 20 0s13 4 20 0M56 30c7-4 13 4 20 0s13 4 20 0M56 42c7-4 13 4 20 0s13 4 20 0"/></g>' +
        '<text font-size="' + (ring.length > 29 ? (6.4 * 29 / ring.length).toFixed(2) : '6.4') + '" letter-spacing="' + (ring.length > 29 ? '.6' : '1.2') + '" fill="currentColor"><textPath href="#p10-circ">' + K.esc(ring) + '</textPath></text>' +
        '<text x="30" y="33" text-anchor="middle" font-size="7.6" font-style="italic" fill="currentColor">' + st.getFullYear() + '</text></svg>';
      // bilhete à mão + seta a lápis
      h += '<p class="x10-note k-hand k-in k-in--pop" style="--d:' + (D + 6 * S + 300) + 'ms">' + COPY.note + '</p>';
      h += '<svg class="x10-arrow k-draw" viewBox="0 0 60 40" aria-hidden="true"><path d="M6 34c10-2 22-10 30-22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M28 13l8-2 1 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      h += '<p class="x10-done k-hand" aria-live="polite"></p>';
      h += '<i class="x10-mote" style="--mx:30cqw;--my:60cqw;--t:9s"></i><i class="x10-mote" style="--mx:70cqw;--my:76cqw;--t:12s;--dl:-4s"></i><i class="x10-mote" style="--mx:48cqw;--my:100cqw;--t:10s;--dl:-7s"></i>';
      h += K.hint(COPY.hint, 2600).replace('k-hint', 'k-hint x10-hint');
      return h;
    },
    init: function (el, ctx) {
      K.draw(el.querySelector('.x10-arrow'), { start: 1800, min: 180, max: 320 });
      if (ctx.reduced) el.classList.add('x10-rm');
      var f = ctx.store.flipped || {}, its = el.querySelectorAll('.x10-it');
      for (var j = 0; j < its.length; j++) if (f[j]) its[j].classList.add('is-flipped');
      if (Object.keys(f).length >= its.length) { el.querySelector('.x10-done').textContent = COPY.done; el.classList.add('x10-all'); }
    },
    enter: function (el, ctx) {
      var its = Array.prototype.slice.call(el.querySelectorAll('.x10-it'));
      if (!ctx.reduced) {
        // os alfinetes entram logo depois de cada queda (350 + 160·i + 560)
        its.forEach(function (it, j) { ctx.later(function () { ctx.sfx('click', { gain: .5 }); }, 350 + 160 * j + 560); });
      }
      ctx.on(el, 'click', function (e) {
        var b = e.target.closest && e.target.closest('.x10-fl'); if (!b || !el.contains(b)) return;
        var it = b.parentNode, j = its.indexOf(it); if (j < 0) return;
        var on = !it.classList.contains('is-flipped');
        it.classList.toggle('is-flipped', on);
        ctx.sfx('paper');
        var f = ctx.store.flipped = ctx.store.flipped || {};
        if (on && !f[j]) {
          f[j] = 1;
          if (Object.keys(f).length === its.length) {
            var done = el.querySelector('.x10-done');
            ctx.later(function () {
              el.classList.add('x10-all'); done.textContent = COPY.done; done.classList.remove('is-on'); void done.offsetWidth; done.classList.add('is-on');
              ctx.sfx('chime');
              var q = K.pos(done, el); K.burst(el, q.cx, q.cy, { n: 12, spread: el.offsetWidth * .16, ctx: ctx });
            }, ctx.reduced ? 0 : 650);
          }
        }
      });
    }
  });
})();
