/* p00 · Capa — tecido vinho, moldura em dourado, retrato no arco, nomes e data.
   Usada em três lugares: livro em pé da abertura (ctx.where === 'intro', ctx mínimo: só d/reduced),
   capa do livro fechado no leitor e a folha dura que gira ao abrir. Por isso html() não depende do ctx. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  function laurel(side) {
    // ramo de folhinhas em volta do arco (desenho nosso)
    var h = '', n = 9;
    for (var j = 0; j < n; j++) {
      var a = 200 - j * 17, r = 41.5, x = 50 + Math.cos(a * Math.PI / 180) * r * (side < 0 ? 1 : -1), y = 47 - Math.sin(a * Math.PI / 180) * r * 1.18;
      var rot = (side < 0 ? 90 - a : a - 90) + (side < 0 ? -35 : 35);
      h += '<ellipse cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" rx="1.2" ry="2.6" transform="rotate(' + rot.toFixed(1) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')"/>';
      if (j % 3 === 1) h += '<circle cx="' + (x + (side < 0 ? 2.4 : -2.4)).toFixed(2) + '" cy="' + (y - .6).toFixed(2) + '" r=".7"/>';
    }
    return h;
  }
  LCBook.define('p00', {
    title: 'Capa',
    paper: 'cover',
    folio: false,
    html: function (d) {
      var c = d.couple || { a: 'Bia', b: 'Léo' };
      var dt = d.start || new Date(2023, 2, 14);
      var len = String(c.a || '').length + String(c.b || '').length;   // nomes longos: a fonte encolhe (e quebra em 2 linhas)
      var date = K.roman ? [('0' + dt.getDate()).slice(-2), ('0' + (dt.getMonth() + 1)).slice(-2), dt.getFullYear()].join(' · ') : '';
      return '' +
        '<div class="c0-cloth"></div>' +
        '<svg class="c0-frame" viewBox="0 0 100 141" preserveAspectRatio="none" aria-hidden="true">' +
          '<rect x="5" y="4.2" width="90" height="132.6" rx="1.2" fill="none" stroke="currentColor" stroke-width=".55"/>' +
          '<rect x="7" y="6" width="86" height="129" rx=".8" fill="none" stroke="currentColor" stroke-width=".2"/>' +
        '</svg>' +
        '<svg class="c0-corners" viewBox="0 0 100 141" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".35" stroke-linecap="round">' +
          '<path d="M7 16c5 0 9-4 9-10M93 16c-5 0-9-4-9-10M7 125c5 0 9 4 9 10M93 125c-5 0-9 4-9 10"/>' +
          '<path d="M10 13.5c2 0 3.5-1.5 3.5-3.5M90 13.5c-2 0-3.5-1.5-3.5-3.5M10 127.5c2 0 3.5 1.5 3.5 3.5M90 127.5c-2 0-3.5 1.5-3.5 3.5"/></g>' +
          '<g fill="currentColor"><circle cx="50" cy="10.4" r=".8"/><circle cx="46" cy="10.4" r=".45"/><circle cx="54" cy="10.4" r=".45"/></g></svg>' +
        '<p class="c0-k">Uma história em capítulos</p>' +
        '<div class="c0-arch">' +
          '<svg class="c0-laurel" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor">' + laurel(-1) + laurel(1) + '</g>' +
          '<path d="M50 96c-1.3-2.2-4.5-1.3-4.5 1 0 2.2 4.5 4.4 4.5 4.4s4.5-2.2 4.5-4.4c0-2.3-3.2-3.2-4.5-1z" fill="currentColor" transform="translate(0 -6)"/></svg>' +
          '<div class="c0-ph">' + K.photo('retrato', { eager: true, alt: K.custom() ? undefined : 'Bia e Léo de rosto colado' }) + '</div>' +
        '</div>' +
        '<h2 class="c0-names' + (len > 22 ? ' c0-names--xl' : len > 13 ? ' c0-names--long' : '') + '">' + K.esc(c.a) + ' <i>&amp;</i> ' + K.esc(c.b) + '</h2>' +
        '<svg class="c0-orn" viewBox="0 0 170 28" aria-hidden="true"><use href="#k-flourish"/></svg>' +
        '<p class="c0-date">desde ' + date + '</p>' +
        '<svg class="c0-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#k-heart" x="4" y="4" width="24" height="24"/></svg>' +
        '<i class="c0-sheen" aria-hidden="true"></i>';
    }
  });
})();
