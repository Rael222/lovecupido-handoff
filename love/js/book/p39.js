/* p39 · Cápsula do tempo (dupla, esquerda) — a mangueira no alto da colina ao pôr do sol (cena contínua com a p40).
   Quatro lembranças (d.book.capsule) pendem dos galhos em barbantes; tocar numa: o barbante solta e ela voa para a
   latinha aberta no chão (pop). Com as quatro dentro, tocar na latinha fecha a tampa (lock) — a p40 passa a mostrar a
   cápsula enterrada. Estado: ctx.shared.g6capsule = {stored:[b,b,b,b], closed} (espelhado em ctx.store). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var POS = [[13, 47, -6, 30], [35, 55, 4, 38], [56, 46, -3, 29], [73, 57, 6, 40]];   // x, y (cqw), giro, comprimento do barbante
  function state(ctx) {
    var S = ctx.shared.g6capsule || ctx.store.cap || { stored: [false, false, false, false], closed: false };
    ctx.shared.g6capsule = S; ctx.store.cap = S;
    return S;
  }
  function capAt(d) { return (d.book && d.book.capsuleAt) || new Date(2036, 2, 14); }
  // "Guardada. Até 14 de março de 2036." (a data da cápsula: o dia de vocês, daqui a dez anos)
  function until(d) {
    if (!K.custom()) return 'Guardada. Até 14 de março de 2036.';
    var a = capAt(d); return 'Guardada. Até ' + (d.fmt && d.fmt.long ? d.fmt.long(a) : a.toLocaleDateString('pt-BR')) + '.';
  }
  function item(j, d) {
    var cu = K.custom();
    if (j === 0) return cu ? '<span class="x39-tk"><b>admite</b><i>nós dois</i></span>' : '<span class="x39-tk"><b>show</b><i>SP · pista</i></span>';
    if (j === 1) return '<span class="x39-ph">' + K.photo(K.slots(['passaporte']).passaporte) + '</span>';
    if (j === 2) return '<svg class="x39-svg" viewBox="0 0 20 28"><rect x="4" y="3" width="12" height="22" rx="3" fill="#B98552"/><path d="M4 9h12M4 19h12" stroke="#8C5E34" stroke-width=".6"/><ellipse cx="10" cy="4" rx="6" ry="2" fill="#7E1F3D"/><text x="10" y="16" text-anchor="middle" font-size="4" font-family="Caveat,cursive" fill="#5A3A20">1 ano</text></svg>';
    return '<svg class="x39-svg" viewBox="0 0 30 22"><rect x="1" y="2" width="28" height="18" rx="1.4" fill="#FBF3E4" stroke="#C9B08A" stroke-width=".6"/><path d="M1.5 3l13.5 9 13.5-9" fill="none" stroke="#C9B08A" stroke-width=".7"/><circle cx="15" cy="12" r="3.2" fill="#8E2846"/><text x="15" y="18.6" text-anchor="middle" font-size="3.2" font-family="Caveat,cursive" fill="#6B4450">' + capAt(d).getFullYear() + '</text></svg>';
  }
  LCBook.define('p39', {
    title: 'Cápsula do tempo',
    paper: 'art',
    html: function (d) {
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');
      var items = d.book.capsule.map(function (c, j) {
        var p = POS[j];
        return '<button class="x39-it" data-i="' + j + '" style="--x:' + p[0] + 'cqw;--y:' + p[1] + 'cqw;--r:' + p[2] + 'deg;--s:' + p[3] + 'cqw;--dl:' + (-j * .8) + 's" aria-label="Guardar na caixinha: ' + K.esc(c.item) + '">' +
          '<i class="x39-str"></i><span class="x39-obj">' + item(j, d) + '</span><span class="x39-lb k-hand">' + K.esc(c.item) + '</span></button>';
      }).join('');
      return '' +
        K.art(base + 'assets/book/p39-colina.jpg') +
        '<div class="k-scrim k-scrim--t x39-scrim" aria-hidden="true"></div>' +
        K.head({ eyebrow: 'Para abrir daqui a dez anos', title: 'Cápsula do tempo', cls: 'x39-head' }) +
        K.hint('Guarde cada lembrança na caixa', 2400).replace('k-hint', 'k-hint x39-hint') +
        items +
        '<button class="x39-box" aria-label="Fechar a caixinha do tempo"><i class="x39-lid"></i><i class="x39-in"><b></b><b></b><b></b><b></b></i><i class="x39-body"><span>' + K.ini().join(' &amp; ') + ' · ' + ((d.book && d.book.nowYear) || 2026) + '</span></i><i class="x39-top"></i></button>' +
        '<i class="x39-seed" style="--x:30cqw;--dl:0s" aria-hidden="true"></i><i class="x39-seed" style="--x:62cqw;--dl:3s" aria-hidden="true"></i><i class="x39-seed" style="--x:80cqw;--dl:6s" aria-hidden="true"></i>' +
        '<p class="x39-note k-hand" aria-live="polite"></p>';
    },
    init: function (el, ctx) { paint(el, state(ctx)); },
    enter: function (el, ctx) {
      var S = state(ctx), note = el.querySelector('.x39-note'), box = el.querySelector('.x39-box');
      paint(el, S);
      ctx.on(el, 'click', function (e) {
        var b = e.target.closest && e.target.closest('.x39-it');
        if (!b || !el.contains(b) || S.closed) return;
        var j = +b.dataset.i; if (S.stored[j]) return;
        var a = K.pos(b.querySelector('.x39-obj'), el), q = K.pos(box, el), w = el.offsetWidth / 100;
        b.style.setProperty('--tx', ((q.cx - a.cx) / w).toFixed(1) + 'cqw');
        b.style.setProperty('--ty', ((q.y + q.h * .3 - a.cy) / w).toFixed(1) + 'cqw');
        b.classList.add('is-fly');
        ctx.sfx('pop');
        var c = ctx.d.book.capsule[j];
        note.textContent = c.item + ' — ' + c.note;
        note.classList.remove('is-on'); void note.offsetWidth; note.classList.add('is-on');
        ctx.later(function () {
          S.stored[j] = true; paint(el, S);
          K.burst(el, q.cx, q.y + q.h * .2, { n: 6, kind: 'spark', color: '#F3DDA8', size: 2.2, spread: el.offsetWidth * .07, ctx: ctx });
          if (S.stored.every(Boolean)) ctx.sfx('chime');
        }, ctx.reduced ? 0 : 700);
      });
      ctx.on(box, 'click', function () {
        if (S.closed) { box.classList.remove('is-wob'); void box.offsetWidth; box.classList.add('is-wob'); ctx.sfx('tap'); return; }
        if (!S.stored.every(Boolean)) { box.classList.remove('is-wob'); void box.offsetWidth; box.classList.add('is-wob'); ctx.sfx('tap'); return; }
        S.closed = true; el.classList.add('is-closing'); paint(el, S);
        ctx.sfx('lock');
        note.textContent = until(ctx.d);
        note.classList.remove('is-on'); void note.offsetWidth; note.classList.add('is-on', 'is-stay');
        var q = K.pos(box, el); K.burst(el, q.cx, q.y, { n: 12, spread: el.offsetWidth * .16, ctx: ctx });
        try { window.dispatchEvent(new CustomEvent('lcbook:capsule')); } catch (x) { /* nada */ }
      });
    },
    leave: function (el) { el.classList.remove('is-closing'); el.querySelectorAll('.is-fly').forEach(function (b) { b.classList.remove('is-fly'); }); }
  });
  function paint(el, S) {
    el.querySelectorAll('.x39-it').forEach(function (b) { var j = +b.dataset.i; b.classList.toggle('is-in', !!S.stored[j]); if (S.stored[j]) b.classList.remove('is-fly'); });
    var n = S.stored.filter(Boolean).length;
    el.classList.toggle('is-full', n === 4);
    el.classList.toggle('is-closed', !!S.closed);
    for (var j = 0; j < 4; j++) el.classList.toggle('has-' + j, !!S.stored[j]);
    var nt = el.querySelector('.x39-note'); if (S.closed && nt && !nt.textContent) nt.textContent = until(window.LCBookData || {});
    var h = el.querySelector('.x39-hint');
    if (h) h.lastChild.nodeValue = S.closed ? 'Guardada. Veja onde ela ficou' : n === 4 ? 'Toque na caixinha para guardar' : 'Guarde cada lembrança na caixa';
  }
})();
