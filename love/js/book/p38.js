/* p38 · Folhinha de 2027 (dupla, direita) — a mesma parede, agora com a janela para a Baía e a mesinha de madeira.
   Em pé na mesinha, uma agenda de bolso "2027" de couro com elástico. Tocar: o elástico sai, a agenda vem para a frente
   e abre; por dentro da capa, uma foto do réveillon; na página, as quatro datas que já importam em 2027
   (14/03 com as bodas de flores de d.anniversaries, a viagem de 2027 de d.book.nextPlaces, 23/08, Natal).
   Tocar de novo fecha. Estado: ctx.store.bookOpen. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var NUM = ['', 'Um ano', 'Dois anos', 'Três anos', 'Quatro anos', 'Cinco anos', 'Seis anos', 'Sete anos', 'Oito anos', 'Nove anos', 'Dez anos', 'Onze anos', 'Doze anos',
    'Treze anos', 'Catorze anos', 'Quinze anos', 'Dezesseis anos', 'Dezessete anos', 'Dezoito anos', 'Dezenove anos', 'Vinte anos'];
  function YR(d) { return (d.book && d.book.nextYear) || 2027; }
  // presente de cliente: as datas do próximo ano saem do config (dia de vocês, viagem, aniversário, Natal), em ordem
  function customRows(d) {
    var B = d.book, Y = YR(d), s0 = d.start, out = [];
    var st = new Date(Y, s0.getMonth(), Math.min(s0.getDate(), new Date(Y, s0.getMonth() + 1, 0).getDate()));   // 29/02 vira 28/02
    var yrs = Y - s0.getFullYear();
    if (yrs >= 1) {
      var ann = (d.anniversaries || []).filter(function (a) { return a.years === yrs; })[0];
      out.push([st.getMonth() + st.getDate() / 40, String(st.getDate()), MON[st.getMonth()], (NUM[yrs] || yrs + ' anos') + ' de nós', ann ? 'bodas de ' + ann.name : 'mais um ano, e contando']);
    }
    var np = B.on && B.on('nextPlaces') ? B.nextPlaces || [] : [];
    var trip = np.filter(function (p) { return String(p.when).indexOf(String(Y)) >= 0; })[0] || np[0];
    if (trip) out.push([6.5, '—', '', B.short(trip.name, 18) + '?', trip.note || 'a próxima aventura']);
    else if (B.year && B.year[6]) out.push([6.5, '—', 'jul', B.short(B.year[6], 26), 'o plano de julho']);
    var bd = B.birthdays || {}, q;
    var dm = function (x) { var m = /^(\d{1,2})\/(\d{1,2})/.exec(String(x || '').trim()); return m && +m[2] >= 1 && +m[2] <= 12 ? [+m[1], +m[2] - 1] : null; };
    if ((q = dm(bd.to))) out.push([q[1] + q[0] / 40, String(q[0]), MON[q[1]], 'O seu dia', 'vela, bolo e você fingindo surpresa']);
    else if ((q = dm(bd.from))) out.push([q[1] + q[0] / 40, String(q[0]), MON[q[1]], 'O meu dia', 'e o meu presente é você por perto']);
    out.push([11 + 25 / 40, '25', 'dez', B.short((B.year && B.year[11]) || 'Natal juntos', 26), 'e a árvore torta, por tradição']);
    out.sort(function (a, b) { return a[0] - b[0]; });
    return out.map(function (r) { return r.slice(1); });
  }
  LCBook.define('p38', {
    title: 'Folhinha de 2027',
    paper: 'art',
    html: function (d) {
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');
      var Y = YR(d), cu = K.custom(), I = K.ini();
      var P = K.slots(['reveillon']);
      var an = (d.anniversaries || []).filter(function (a) { return a.years === 4; })[0] || { name: 'flores', line: '' };
      var trip = (d.book.nextPlaces || []).filter(function (p) { return String(p.when) === '2027'; })[0] || { name: 'Viagem', note: '' };
      var rows = (cu ? customRows(d) : [
        ['14', 'mar', 'Quatro anos de nós', 'bodas de ' + an.name],
        ['—', 'jul', trip.name + '?', trip.note],
        ['23', 'ago', 'O seu dia', 'vela, bolo e você fingindo surpresa'],
        ['25', 'dez', d.book.year[11], 'e a árvore torta, por tradição']
      ]).map(function (r, j) {
        return '<li style="--d:' + (j * 90) + 'ms"><span class="x38-dt"><b>' + r[0] + '</b><i>' + r[1] + '</i></span><span class="x38-tx"><strong class="k-hand">' + K.esc(r[2]) + '</strong><em>' + K.esc(r[3]) + '</em></span></li>';
      }).join('');
      return '' +
        K.art(base + 'assets/book/p38-parede.jpg') +
        K.motes({ x: 2, y: 40, w: 28, h: 55, n: 9, size: 1, z: 2 }) +
        K.head({ eyebrow: 'Agenda de bolso', title: 'Já marcado<br>em ' + Y, align: 'left', cls: 'x38-head' }) +
        K.hint('Abra o livro de ' + Y, 2200).replace('k-hint', 'k-hint x38-hint') +
        '<div class="x38-bk">' +
          '<div class="x38-page"><p class="x38-ph k-hand">já marcado</p><ol>' + rows + '</ol></div>' +
          '<div class="x38-cover">' +
            '<div class="x38-front" aria-hidden="true"><i class="x38-frame"></i><b>' + Y + '</b><span>' + I[0] + ' &amp; ' + I[1] + '</span><svg viewBox="0 0 120 12"><use href="#k-orn"/></svg></div>' +
            '<div class="x38-inside">' +
              '<p class="x38-ip"><span>' + Y + '</span><b class="k-hand">agenda de bolso ' + (cu ? K.esc(d.book.who.from.de + d.book.who.from.name) : 'da Bia') + '</b></p>' +
              K.polaroid(P.reveillon, { x: '8cqw', y: '14.5cqw', w: '20cqw', r: -4, tape: 'gold', caption: 'um ano novo inteiro', ar: '4/5', cls: 'x38-pola' }) +
              '<p class="x38-pencil k-hand">a lápis, mas não vai precisar apagar</p>' +
            '</div>' +
          '</div>' +
          '<i class="x38-strap" aria-hidden="true"></i>' +
        '</div>' +
        '<button class="x38-hit" aria-label="Abrir o livro de ' + Y + '"></button>';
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
    var b = el.querySelector('.x38-hit'), Y = YR(window.LCBookData || {});
    b.setAttribute('aria-label', open ? 'Fechar o livro de ' + Y : 'Abrir o livro de ' + Y);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
})();
