/* p02 · Nossos capítulos (sumário dentro do livro) — página direita da primeira dupla.
   Lê o manifesto: um item por capítulo (romano · título · pontilhado · página). Cada linha é um botão
   que folheia até o capítulo. Entrada: linhas em cascata, 60 ms entre elas, 700 ms cada (como na referência). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  LCBook.define('p02', {
    title: 'Nossos capítulos',
    paper: 'parch',
    html: function (d) {
      var rows = LCBook.manifest.filter(function (m) { return m.chStart && m.ch > 0; });
      var half = Math.ceil(rows.length / 2);
      var col = function (list, off) {
        return '<ol class="x2-col">' + list.map(function (m, j) {
          return '<li class="k-in" style="--d:' + (420 + (off + j) * 60) + 'ms"><button data-go="' + m.i + '" aria-label="Capítulo ' + m.roman + ', ' + K.esc(m.title) + ', página ' + m.i + '">' +
            '<em>' + m.roman + '</em><span>' + m.title + '</span><i></i><b>' + m.i + '</b></button></li>';
        }).join('') + '</ol>';
      };
      return '' +
        '<div class="x2-card">' +
          '<i class="x2-ribbon" aria-hidden="true"></i>' +
          K.head({ eyebrow: K.esc((d.couple && d.couple.names) || 'Bia & Léo') + ', em ordem de saudade', title: 'Nossos capítulos', orn: true, hint: 'Toque num capítulo para ir até ele', cls: 'x2-head' }) +
          '<nav class="x2-list" aria-label="Capítulos">' + col(rows.slice(0, half), 0) + col(rows.slice(half), half) + '</nav>' +
        '</div>';
    },
    enter: function (el, ctx) {
      ctx.on(el, 'click', function (e) {
        var b = e.target.closest && e.target.closest('[data-go]');
        if (!b || !el.contains(b)) return;
        ctx.sfx('tap');
        b.classList.add('is-on');
        ctx.later(function () { ctx.go(+b.dataset.go); }, 180);
      });
    },
    leave: function (el) { el.querySelectorAll('.is-on').forEach(function (b) { b.classList.remove('is-on'); }); }
  });
})();
