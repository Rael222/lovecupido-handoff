/* p08 · Cap. V "Onde a gente floresce" (dupla, lado direito) — o campo de flores continua a pintura de p07.
   Sete flores no gramado; cada toque colhe uma: ela sobe, voa para o buquê embrulhado no caminho e um cartão
   desdobra com um dos sete motivos (d.book.reasons). A etiqueta do buquê conta "N de 7". As sete → laço + sucesso.
   Guarda `picked[]` (índices). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var FL = [  // x, y da base do caule (cqw), tipo, cor
    [40, 119, 'rosa', '#C2405F'], [51, 106, 'margarida', '#FFF6EA'], [62, 121, 'tulipa', '#E77F97'], [73, 107, 'lavanda', '#9A7BC4'],
    [86, 117, 'rosa', '#8E2846'], [53, 134, 'margarida', '#F2C46B'], [69, 135, 'tulipa', '#F08A6E']
  ];
  var SLOTS = [[50, 30], [33, 40], [67, 40], [40, 19], [60, 19], [23, 27], [77, 27]];   // no viewBox 100×120 do buquê
  var BQ = { x: 8, y: 103, w: 30 };
  var DONE = ['Sete de sete.', 'E ainda tenho uma porção de outros guardados pra te contar.'];
  // presente com menos de sete motivos: só nascem as flores que têm motivo (NF lido em html())
  var NF = 7, WF = ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete'], WM = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete'];
  var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  function done0() { return NF === 7 ? DONE[0] : cap(WM[NF]) + ' de ' + WM[NF] + '.'; }

  function head(kind, c) {
    if (kind === 'rosa') return '<circle cx="12" cy="10" r="7" fill="' + c + '"/><path d="M12 4.5c3 1 4 4 2 6s-5 1-5-1.5 2-3.5 3.5-2.5" fill="none" stroke="rgba(255,225,230,.65)" stroke-width="1.1" stroke-linecap="round"/><path d="M6 12c2 3 8 4 12 0" fill="none" stroke="rgba(60,0,20,.25)" stroke-width="1"/>';
    if (kind === 'margarida') {
      var h = '<g fill="' + c + '">';
      for (var a = 0; a < 360; a += 45) h += '<ellipse cx="12" cy="5" rx="2.1" ry="4.3" transform="rotate(' + a + ' 12 10)"/>';
      return h + '</g><circle cx="12" cy="10" r="2.7" fill="' + (c === '#FFF6EA' ? '#E7B54A' : '#8C5A1E') + '"/>';
    }
    if (kind === 'tulipa') return '<path d="M5.5 5c0 7 2.5 10.5 6.5 10.5S18.5 12 18.5 5l-3.2 3L12 3 8.7 8z" fill="' + c + '"/><path d="M12 3l-1.4 9" stroke="rgba(255,255,255,.35)" stroke-width="1"/>';
    var l = '';   // lavanda
    for (var j = 0; j < 6; j++) l += '<ellipse cx="' + (12 + (j % 2 ? 1.6 : -1.6)) + '" cy="' + (2.5 + j * 2.3) + '" rx="2.2" ry="1.6" fill="' + c + '"/>';
    return l;
  }
  function flower(f, j) {
    return '<button class="x8-f" style="left:' + (f[0] - 6.5) + 'cqw;top:' + (f[1] - 21.3) + 'cqw;--d:' + (400 + 110 * j) + 'ms;--j:' + j + '" data-i="' + j + '" aria-label="Colher a flor ' + (j + 1) + ' e ler um motivo">' +
      '<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M12 39C12 30 11 22 12 14" fill="none" stroke="#557043" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M12 28c-4-1-7-4-7-8 4 1 6 4 7 8zM12 24c4-1 6-4 6-7-3 1-5 3-6 7z" fill="#6E8F55"/>' + head(f[2], f[3]) + '</svg></button>';
  }
  var BOUQ = function () {
    var heads = SLOTS.map(function (s, j) {
      var f = FL[j], k = 1.45;
      return '<g class="x8-sl" data-i="' + j + '"><g transform="translate(' + (s[0] - 12 * k).toFixed(1) + ' ' + (s[1] - 10 * k).toFixed(1) + ') scale(' + k + ')">' + head(f[2], f[3]) + '</g></g>';
    }).join('');
    return '<svg viewBox="0 0 100 120" aria-hidden="true">' +
      '<path d="M44 52l-8-22M50 52V26M56 52l8-22M40 54L26 30M60 54l14-24" stroke="#557043" stroke-width="1.6" stroke-linecap="round"/>' + heads +
      '<path d="M16 46l34 70 34-70c-10 7-22 9-34 9s-24-2-34-9z" fill="#CFA77A"/><path d="M16 46c10 7 22 9 34 9l-4 61z" fill="#BF9568"/>' +
      '<path d="M30 52l20 64M70 52L50 116" stroke="rgba(110,70,40,.25)" stroke-width=".8"/>' +
      '<path d="M34 76h32l-2 6H36z" fill="#8E2846"/>' +
      '<g class="x8-bow"><path d="M50 79c-8-9-20-8-19-1 1 6 12 5 19 1zM50 79c8-9 20-8 19-1-1 6-12 5-19 1z" fill="#A52A4C"/><path d="M50 79l-9 20 5-1 2 5zM50 79l9 20-5-1-2 5z" fill="#8E2846"/><circle cx="50" cy="79" r="3.4" fill="#C2405F"/></g></svg>';
  };

  // aplica o que já foi colhido (sem animar): usado no init e ao sair no meio de uma colheita
  function sync(el, ctx) {
    var p = ctx.store.picked || [];
    p.forEach(function (j) {
      el.querySelector('.x8-f[data-i="' + j + '"]').classList.add('is-picked');
      el.querySelector('.x8-sl[data-i="' + j + '"]').classList.add('is-on');
    });
    el.querySelector('.x8-n').textContent = p.length;
    if (!p.length) return;
    el.querySelector('.x8-card').classList.add('is-open');
    if (p.length >= NF) { el.classList.add('is-done'); el.querySelector('.x8-no').textContent = done0(); el.querySelector('.x8-tx').textContent = DONE[1]; }
    else { el.querySelector('.x8-no').textContent = 'Motivo nº ' + p.length; el.querySelector('.x8-tx').textContent = ctx.d.book.reasons[p[p.length - 1]]; }
  }

  LCBook.define('p08', {
    title: 'Onde a gente floresce',
    paper: 'art',
    html: function (d) {
      NF = Math.max(1, Math.min(7, (d.book.reasons || []).length || 7));
      return '' +
        K.art(d.book.art.quarto.replace('quarto-noite.jpg', 'p08-jardim.jpg'), {}) +
        '<div class="x8-sky" aria-hidden="true"></div>' +
        '<i class="x8-lamp" aria-hidden="true"></i>' +
        K.head({ eyebrow: NF === 1 ? 'Uma flor, um motivo' : cap(WF[NF]) + ' flores, ' + WM[NF] + ' motivos', title: 'Um buquê de porquês', cls: 'x8-head', d0: 80 }) +
        '<div class="x8-hint">' + K.hint('Colha as flores, cada uma tem um motivo', 2400) + '</div>' +
        '<div class="x8-card" aria-live="polite"><b class="x8-no"></b><p class="x8-tx k-hand"></p></div>' +
        FL.slice(0, NF).map(flower).join('') +
        '<div class="x8-bq" style="left:' + BQ.x + 'cqw;top:' + BQ.y + 'cqw;width:' + BQ.w + 'cqw">' + BOUQ() +
          '<span class="x8-tag k-hand"><i></i><b class="x8-n">0</b> de ' + NF + '</span></div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x8-rm');
      sync(el, ctx);
    },
    enter: function (el, ctx) {
      var card = el.querySelector('.x8-card'), no = el.querySelector('.x8-no'), tx = el.querySelector('.x8-tx'), n = el.querySelector('.x8-n');
      var bq = el.querySelector('.x8-bq'), R = ctx.reduced;
      var replay = function (node, c) { node.classList.remove(c); void node.offsetWidth; node.classList.add(c); };
      ctx.on(el, 'click', function (e) {
        var b = e.target.closest && e.target.closest('.x8-f');
        if (!b || !el.contains(b) || b.classList.contains('is-flying') || b.classList.contains('is-picked')) return;
        var j = +b.getAttribute('data-i'), p = ctx.store.picked = ctx.store.picked || [];
        if (p.indexOf(j) >= 0) return;
        p.push(j);
        var w = el.offsetWidth / 100, fq = K.pos(b, el), s = SLOTS[j];
        var tx0 = BQ.x + s[0] * BQ.w / 100, ty0 = BQ.y + s[1] * BQ.w / 100;          // destino (cqw)
        var hx = fq.x / w + fq.w / w * .5, hy = fq.y / w + fq.h / w * .25;            // cabeça da flor (cqw)
        b.style.setProperty('--fx', (tx0 - hx).toFixed(2) + 'cqw'); b.style.setProperty('--fy', (ty0 - hy).toFixed(2) + 'cqw');
        b.classList.add('is-flying');
        ctx.sfx('pop');
        ctx.later(function () {
          b.classList.add('is-picked'); b.classList.remove('is-flying');
          el.querySelector('.x8-sl[data-i="' + j + '"]').classList.add('is-on');
          n.textContent = p.length; replay(bq, 'is-hit');
          no.textContent = 'Motivo nº ' + p.length; tx.textContent = ctx.d.book.reasons[j];
          card.classList.add('is-open'); replay(card, 'is-new');
          ctx.sfx('unfold');
          if (p.length === NF) ctx.later(function () {
            el.classList.add('is-done'); ctx.sfx('success');
            var q = K.pos(bq, el); K.burst(el, q.cx, q.y + q.h * .55, { n: 14, spread: w * 18, ctx: ctx });
            ctx.later(function () { no.textContent = done0(); tx.textContent = DONE[1]; replay(card, 'is-new'); }, R ? 0 : 1800);
          }, R ? 0 : 500);
        }, R ? 0 : 760);
      });
    },
    leave: function (el, ctx) {
      el.querySelectorAll('.x8-f.is-flying').forEach(function (b) { b.classList.remove('is-flying'); });
      el.querySelector('.x8-card').classList.remove('is-new');
      el.querySelector('.x8-bq').classList.remove('is-hit');
      sync(el, ctx);
    }
  });
})();
