/* p18 · Programas pra dois (dupla, direita) — o painel de postais: os oito programas presos num quadro de madeira.
   Tocar num postal: ele sai do quadro, cresce até o centro e vira para o verso (bilhete à mão, selo, carimbo, "Para: Léo").
   No verso dá para marcar "combinado" nos que ainda não fizemos. O postal que parou de frente no expositor (p17) ganha a etiqueta "o próximo". */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // espelho de p17 (mesma ordem de d.book.dates). proof = foto que prova que já fizemos.
  var CARDS = [
    { art: 'farol', label: 'Farol da Barra', pos: '50% 40%', proof: 'mirante' },
    { art: 'natal', label: 'Fondue', pos: '40% 50%', proof: 'pizza' },
    { art: 'buque', label: 'São Joaquim', pos: '50% 50%' },
    { art: 'colina', label: 'Morro', pos: '30% 50%', proof: 'cachoeira' },
    { art: 'parque', label: 'Glauber', pos: '50% 45%' },
    { art: 'lanternas', label: 'Forró', pos: '50% 40%' },
    { art: 'quarto', label: 'Café na cama', pos: '70% 50%' },
    { art: 'lua', label: 'Sem celular', pos: '50% 35%', proof: 'piquenique' }
  ];
  var TILT = [-3, 2, -1.5, 3, 2.5, -2, 1.5, -3];
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var N = 8;
  // presente de cliente: um postal por programa (até 8), rótulo = começo do título, nada feito ainda (sem fotos-prova)
  var cust = function (d) { return !!(d.book && d.book.custom); };
  var total = function (d) { return cust(d) ? Math.max(1, Math.min(N, (d.book.dates || []).length)) : N; };
  var DEMO = true, TOT = N;   // definidos no html(): o contador e a etiqueta "o próximo" leem daqui
  function card(d, i) {
    if (!cust(d)) return CARDS[i];
    var c = CARDS[i], t = d.book.dates[i] || {};
    return { art: c.art, pos: c.pos, label: K.esc(d.book.short(t.title || '', 14)) };
  }
  // carimbo redondo: o texto encolhe para caber no círculo
  function markText(y, txt) {
    var fs = txt.length > 8 ? Math.max(3.4, 6.4 * 8 / txt.length) : 0;
    return '<text x="30" y="' + y + '" text-anchor="middle"' + (fs ? ' style="font-size:' + fs.toFixed(2) + 'px"' : '') + '>' + K.esc(txt) + '</text>';
  }

  function thumb(d, c, i) {
    return '<button class="x18-t k-in k-in--drop" style="--r:' + TILT[i] + 'deg;--d:' + (400 + 120 * i) + 'ms;--img:url(\'' + K.esc(d.book.art[c.art] || '') + '\');background-position:' + c.pos + '" data-i="' + i + '" ' +
      'aria-label="Ver de perto o postal ' + (i + 1) + ': ' + K.esc((d.book.dates[i] || {}).title || '') + '">' +
      '<s></s><b>' + c.label + '</b>' + (c.proof ? '<i class="x18-done">feito</i>' : '') + '<i class="x18-ok">combinado</i><span class="x18-pin"></span></button>';
  }
  function count(S) {
    var done = DEMO ? CARDS.filter(function (c) { return c.proof; }).length : 0, prom = (S.promised || []).length;
    if (done + prom >= TOT) return 'tudo combinado. agora é cumprir, amor!';
    return (DEMO ? done + ' já feitos · ' : '') + prom + ' combinado' + (prom === 1 ? '' : 's') + ' · o resto, surpresa';
  }
  function when(p) {
    if (!p) return ''; var a = p.date.split('-'), pl = String(p.place || '').split('·')[0].trim();
    return (pl ? pl + ' · ' : '') + MES[+a[1] - 1] + ' ' + a[0];
  }

  function bigCard(d, i, S) {
    var cu = cust(d), c = card(d, i), t = d.book.dates[i] || {}, p = c.proof ? K.pic(c.proof) : null;
    var w = d.book.who, city = d.book.city || {};
    var sig = cu ? '— ' + K.esc(w.from.seu + w.from.name) : '— sua Bia';
    var mark = cu ? markText(27, String(city.name || '').toUpperCase()) + markText(38, String(city.region || city.uf || '').toUpperCase())
      : '<text x="30" y="27" text-anchor="middle">SALVADOR</text><text x="30" y="38" text-anchor="middle">BAHIA</text>';
    var to = cu ? '<span>Para: ' + K.esc(w.to.name) + '</span><span>o meu par de programas</span><span>' + K.esc(city.label || city.name || '') + '</span>'
      : '<span>Para: Léo</span><span>o meu par de programas</span><span>Salvador · BA</span>';
    var promised = (S.promised || []).indexOf(i) >= 0;
    var stamp = p
      ? '<div class="x18-stamp">' + K.photo(c.proof, { focus: p.focus }) + '<b>Salvador</b></div>'
      : '<div class="x18-stamp x18-stamp--h"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg><b>Correio do amor</b></div>';
    var box = p
      ? '<p class="x18-box is-on"><i></i><span>já fizemos <small>' + K.esc(when(p)) + '</small></span></p>'
      : '<button class="x18-box' + (promised ? ' is-on' : '') + '" aria-label="Marcar este programa como combinado"><i></i><span>' + (promised ? 'combinado!' : 'ainda não · <u>combinar?</u>') + '</span></button>';
    return '' +
      '<div class="x18-face x18-face--f"><s style="--img:url(\'' + K.esc(d.book.art[c.art] || '') + '\');background-position:' + c.pos + '"></s>' +
        '<em>Postal nº ' + (i + 1) + '</em><b>' + K.esc(t.title) + '</b></div>' +
      '<div class="x18-face x18-face--b">' +
        '<div class="x18-msg"><small>Programa nº ' + (i + 1) + '</small><h3>' + K.esc(t.title) + '</h3><p class="k-hand">' + K.esc(t.note) + '</p><p class="x18-sig k-hand">' + sig + '</p></div>' +
        '<div class="x18-addr">' + stamp +
          '<svg class="x18-mark" viewBox="0 0 60 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="30" cy="30" r="26"/><circle cx="30" cy="30" r="19"/></g>' +
            mark + '</svg>' +
          '<p class="x18-to k-hand">' + to + '</p>' + box +
        '</div>' +
      '</div>';
  }

  LCBook.define('p18', {
    paper: 'art',
    html: function (d) {
      var t = '';
      DEMO = !cust(d); TOT = total(d);
      for (var i = 0; i < TOT; i++) t += thumb(d, card(d, i), i);
      var plaque = DEMO ? 'Correio da Barra · B &amp; L' : 'Correio do amor · ' + K.ini().join(' &amp; ');
      return '' +
        K.art(d.book.art.ponte.replace('ponte.jpg', 'p18-orla.jpg'), { cls: 'x18-bg' }) +
        K.glints({ x: 1, y: 94, w: 13, h: 8, n: 4, z: 1 }) + K.glow({ x: 97, y: 75, s: 9, z: 1 }) +
        '<div class="k-scrim k-scrim--t x18-scrim" aria-hidden="true"></div>' +
        K.head({ eyebrow: 'Postais pra gente cumprir', title: 'Postal por postal', cls: 'x18-head' }) +
        '<div class="x18-board"><i class="x18-corner"></i><i class="x18-corner"></i><i class="x18-corner"></i><i class="x18-corner"></i>' +
          '<div class="x18-grid">' + t + '</div>' +
          '<p class="x18-plaque">' + plaque + '</p>' +
        '</div>' +
        '<span class="x18-next k-hand" aria-hidden="true">o próximo?</span>' +
        '<p class="x18-count k-hand k-in" style="--d:1500ms" aria-live="polite"></p>' +
        K.hint('Toque num postal para ver de perto', 2400).replace('k-hint', 'k-hint x18-hint') +
        '<div class="x18-zoom" hidden><button class="x18-scrimz" aria-label="Guardar o postal de volta no quadro"></button>' +
          '<div class="x18-big"><div class="x18-flip" data-tap role="button" tabindex="0" aria-label="Virar o postal"></div></div></div>';
    },
    init: function (el, ctx) {
      var S = ctx.store;
      el.querySelector('.x18-count').textContent = count(S);
      (S.promised || []).forEach(function (i) { var b = el.querySelector('.x18-t[data-i="' + i + '"]'); if (b) b.classList.add('is-promised'); });
      (S.seen || []).forEach(function (i) { var b = el.querySelector('.x18-t[data-i="' + i + '"]'); if (b) b.classList.add('is-seen'); });
      placeNext(el, ctx.shared.p17rack || 0);
    },
    enter: function (el, ctx) {
      var S = ctx.store, zoom = el.querySelector('.x18-zoom'), big = el.querySelector('.x18-big'), flip = el.querySelector('.x18-flip');
      var cur = -1, busy = false;
      placeNext(el, ctx.shared.p17rack || 0);
      ctx.on(window, 'lcbook:p17', function (e) { placeNext(el, e.detail, true); });

      function open(i, btn) {
        if (busy) return; busy = true; cur = i;
        S.seen = S.seen || []; if (S.seen.indexOf(i) < 0) S.seen.push(i);
        btn.classList.add('is-seen', 'is-out');
        flip.innerHTML = bigCard(ctx.d, i, S);
        flip.classList.remove('is-back');
        zoom.hidden = false;
        // FLIP: começa exatamente onde está o postal no quadro
        var a = K.pos(btn, el), b = K.pos(big, el);
        var s = a.w / (b.w || 1);
        big.style.transition = 'none';
        big.style.transform = 'translate(' + (a.cx - b.cx).toFixed(1) + 'px,' + (a.cy - b.cy).toFixed(1) + 'px) scale(' + s.toFixed(3) + ') rotate(' + TILT[i] + 'deg)';
        void big.offsetWidth;
        zoom.classList.add('is-open');
        big.style.transition = ctx.reduced ? 'opacity .2s' : '';
        big.style.transform = '';
        ctx.sfx('paper');
        ctx.later(function () { flip.classList.add('is-back'); ctx.sfx('card'); }, ctx.reduced ? 0 : 520);
        ctx.later(function () { busy = false; try { flip.focus({ preventScroll: true }); } catch (er) { /* nada */ } }, ctx.reduced ? 50 : 1000);
      }
      function close() {
        if (busy || cur < 0) return; busy = true;
        var btn = el.querySelector('.x18-t[data-i="' + cur + '"]'), i = cur;
        flip.classList.remove('is-back');
        ctx.sfx('paper');
        ctx.later(function () {
          var a = K.pos(btn, el), b = K.pos(big, el), s = a.w / (b.w || 1);
          zoom.classList.remove('is-open');
          big.style.transform = 'translate(' + (a.cx - b.cx).toFixed(1) + 'px,' + (a.cy - b.cy).toFixed(1) + 'px) scale(' + s.toFixed(3) + ') rotate(' + TILT[i] + 'deg)';
        }, ctx.reduced ? 0 : 420);
        ctx.later(function () {
          zoom.hidden = true; big.style.transition = 'none'; big.style.transform = ''; btn.classList.remove('is-out');
          cur = -1; busy = false; try { btn.focus({ preventScroll: true }); } catch (er) { /* nada */ }
        }, ctx.reduced ? 60 : 900);
      }
      ctx.on(el.querySelector('.x18-grid'), 'click', function (e) {
        var b = e.target.closest('.x18-t'); if (!b) return;
        open(+b.dataset.i, b);
      });
      ctx.on(el.querySelector('.x18-scrimz'), 'click', close);
      ctx.on(flip, 'click', function (e) {
        var box = e.target.closest('button.x18-box');
        if (box) { e.stopPropagation(); promise(box); return; }
        if (busy) return;
        flip.classList.toggle('is-back'); ctx.sfx('card');
      });
      ctx.on(flip, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip.classList.toggle('is-back'); } else if (e.key === 'Escape') close(); });
      function promise(box) {
        S.promised = S.promised || [];
        var k = S.promised.indexOf(cur), on = k < 0;
        if (on) S.promised.push(cur); else S.promised.splice(k, 1);
        box.classList.toggle('is-on', on);
        box.querySelector('span').innerHTML = on ? 'combinado!' : 'ainda não · <u>combinar?</u>';
        el.querySelector('.x18-t[data-i="' + cur + '"]').classList.toggle('is-promised', on);
        el.querySelector('.x18-count').textContent = count(S);
        ctx.sfx(on ? 'pencil' : 'tap');
        if (on) { var q = K.pos(box, el); K.burst(el, q.x + q.h * .5, q.cy, { n: 9, spread: el.offsetWidth * .1, ctx: ctx }); }
        if (on && S.promised.length + (DEMO ? 4 : 0) >= TOT) ctx.later(function () { ctx.sfx('success'); }, 300);
      }
    },
    leave: function (el) {
      var zoom = el.querySelector('.x18-zoom'), big = el.querySelector('.x18-big');
      zoom.hidden = true; zoom.classList.remove('is-open');
      big.style.transition = 'none'; big.style.transform = '';
      el.querySelectorAll('.x18-t.is-out').forEach(function (b) { b.classList.remove('is-out'); });
    }
  });

  // etiqueta "o próximo?" presa no postal que está de frente no expositor da p17
  function placeNext(el, i, anim) {
    i = (i || 0) % TOT;
    var tag = el.querySelector('.x18-next'), b = el.querySelector('.x18-t[data-i="' + i + '"]');
    if (!tag || !b) return;
    el.querySelectorAll('.x18-t.is-next').forEach(function (x) { x.classList.remove('is-next'); });
    b.classList.add('is-next');
    var col = i % 4, row = i < 4 ? 0 : 1;
    tag.style.setProperty('--c', col); tag.style.setProperty('--w', row);
    if (anim) { tag.classList.remove('is-hop'); void tag.offsetWidth; tag.classList.add('is-hop'); }
  }
})();
