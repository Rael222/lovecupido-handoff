/* p45 · Contracapa — fica do lado esquerdo quando o livro fecha no fim. Frase de fechamento, nomes,
   data, marca Love Cupido. Sem interação; vida: luz no tecido, coração que bate, brilho que passa nos nomes. O leitor mostra
   "Ler de novo" embaixo do livro 900 ms depois que ela pousa (com halo e poeira dourada em volta). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  LCBook.define('p45', {
    title: 'Contracapa',
    paper: 'cover',
    folio: false,
    html: function (d) {
      var c = d.couple, cl = d.book.closing;
      var nl = (String(c.a || '') + ' & ' + String(c.b || '')).length, fs = Math.min(6.4, 90 / (.86 * nl));   // nomes compridos encolhem
      return '' +
        '<div class="c0-cloth"></div>' +
        '<svg class="c0-frame" viewBox="0 0 100 141" preserveAspectRatio="none" aria-hidden="true">' +
          '<rect x="5" y="4.2" width="90" height="132.6" rx="1.2" fill="none" stroke="currentColor" stroke-width=".55"/>' +
          '<rect x="7" y="6" width="86" height="129" rx=".8" fill="none" stroke="currentColor" stroke-width=".2"/></svg>' +
        '<div class="c0-sheen" aria-hidden="true"></div>' +
        '<svg class="x45-heart k-in k-in--pop" style="--d:200ms" viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg>' +
        '<p class="x45-line k-in" style="--d:350ms">' + K.esc(cl.line) + '</p>' +
        '<svg class="x45-orn k-in k-in--fade" style="--d:600ms" viewBox="0 0 170 28" aria-hidden="true"><use href="#k-flourish"/></svg>' +
        '<p class="x45-names k-in" style="--d:700ms' + (fs < 6.4 ? ';font-size:' + fs.toFixed(2) + 'cqw' : '') + '">' + K.esc(c.a) + ' <i>&amp;</i> ' + K.esc(c.b) + '</p>' +
        '<p class="x45-date k-in" style="--d:820ms">desde ' + d.fmt.full(d.start).replace(/\./g, ' · ') + '</p>' +
        '<div class="x45-brand k-in k-in--fade" style="--d:1000ms"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#k-logo"/></svg><span>' + cl.credit + '</span></div>';
    }
  });
})();
