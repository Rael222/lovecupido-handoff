/* p38 · Folhinha de 2027 (dupla, direita) — a mesma parede, agora com a janela para a Baía e a mesinha de madeira.
   Em pé na mesinha, uma agenda de bolso "2027" de couro com elástico. Tocar: o elástico sai, a agenda vem para a frente
   e abre; por dentro da capa, uma foto do réveillon; na página, as quatro datas que já importam em 2027
   (14/03 com as bodas de flores de d.anniversaries, a viagem de 2027 de d.book.nextPlaces, 23/08, Natal).
   Tocar de novo fecha. Estado: ctx.store.bookOpen. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  LCBook.define('p38', {
    title: 'Folhinha de 2027',
    paper: 'art',
    html: function (d) {
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');
      var an = (d.anniversaries || []).filter(function (a) { return a.years === 4; })[0] || { name: 'flores', line: '' };
      var trip = (d.book.nextPlaces || []).filter(function (p) { return String(p.when) === '2027'; })[0] || { name: 'Viagem', note: '' };
      var rows = [
        ['14', 'mar', 'Quatro anos de nós', 'bodas de ' + an.name],
        ['—', 'jul', trip.name + '?', trip.note],
        ['23', 'ago', 'O seu dia', 'vela, bolo e você fingindo surpresa'],
        ['25', 'dez', d.book.year[11], 'e a árvore torta, por tradição']
      ].map(function (r, j) {
        return '<li style="--d:' + (j * 90) + 'ms"><span class="x38-dt"><b>' + r[0] + '</b><i>' + r[1] + '</i></span><span class="x38-tx"><strong class="k-hand">' + K.esc(r[2]) + '</strong><em>' + K.esc(r[3]) + '</em></span></li>';
      }).join('');
      return '' +
        K.art(base + 'assets/book/p38-parede.jpg') +
        K.motes({ x: 2, y: 40, w: 28, h: 55, n: 9, size: 1, z: 2 }) +
        K.head({ eyebrow: 'Agenda de bolso', title: 'Já marcado<br>em 2027', align: 'left', cls: 'x38-head' }) +
        K.hint('Abra o livro de 2027', 2200).replace('k-hint', 'k-hint x38-hint') +
        '<div class="x38-bk">' +
          '<div class="x38-page"><p class="x38-ph k-hand">já marcado</p><ol>' + rows + '</ol></div>' +
          '<div class="x38-cover">' +
            '<div class="x38-front" aria-hidden="true"><i class="x38-frame"></i><b>2027</b><span>B &amp; L</span><svg viewBox="0 0 120 12"><use href="#k-orn"/></svg></div>' +
            '<div class="x38-inside">' +
              '<p class="x38-ip"><span>2027</span><b class="k-hand">agenda de bolso da Bia</b></p>' +
              K.polaroid('reveillon', { x: '8cqw', y: '14.5cqw', w: '20cqw', r: -4, tape: 'gold', caption: 'um ano novo inteiro', ar: '4/5', cls: 'x38-pola' }) +
              '<p class="x38-pencil k-hand">a lápis, mas não vai precisar apagar</p>' +
            '</div>' +
          '</div>' +
          '<i class="x38-strap" aria-hidden="true"></i>' +
        '</div>' +
        '<button class="x38-hit" aria-label="Abrir o livro de 2027"></button>';
    },
    init: function (el, ctx) { set(el, !!ctx.store.bookOpen); },
    enter: function (el, ctx) {
      var s = ctx.store, busy = false;
      ctx.on('.x38-hit', 'click', function () {
        if (busy) return;
        busy = true;
        s.bookOpen = !s.bookOpen;
        el.classList.add('is-moving');
        set(el, s.bookOpen);
        ctx.sfx(s.bookOpen ? 'unfold' : 'paper');
        if (s.bookOpen) ctx.later(function () {
          ctx.sfx('flip');
          var q = K.pos(el.querySelector('.x38-page'), el);
          K.burst(el, q.x + q.w * .2, q.y + q.h * .12, { n: 7, size: 2.2, kind: 'spark', color: '#E7C27A', spread: el.offsetWidth * .08, ctx: ctx });
        }, ctx.reduced ? 0 : 700);
        ctx.later(function () { busy = false; el.classList.remove('is-moving'); }, ctx.reduced ? 100 : 1100);
      });
    },
    leave: function (el) { el.classList.remove('is-moving'); }
  });
  function set(el, open) {
    el.classList.toggle('is-open', open);
    var b = el.querySelector('.x38-hit');
    b.setAttribute('aria-label', open ? 'Fechar o livro de 2027' : 'Abrir o livro de 2027');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
})();
