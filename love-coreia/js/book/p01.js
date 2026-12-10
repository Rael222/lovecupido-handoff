/* p01 · Exemplar único (ex-libris) — página esquerda da primeira dupla.
   Entrada: o cupido se desenha traço a traço (30–285 ms por traço, escalonado até ≈3 s), depois os nomes sobem.
   Interação: tocar no cupido dispara uma flecha que atravessa a página, o coração pulsa, faíscas e um sininho.
   Na 3ª flechada aparece um bilhete à mão. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var NOTES = ['acertou de novo.', 'tá bom, eu já entendi: é amor.', 'ok, ok. pode parar. (não para)'];
  LCBook.define('p01', {
    title: 'Exemplar único',
    paper: 'cream',
    html: function (d) {
      var B = d.book.dedication, f = d.fmt;
      return '' +
        '<div class="x1-border" aria-hidden="true"></div>' +
        '<button class="x1-emb" data-tap aria-label="Tocar no cupido para ele atirar uma flecha">' +
          '<svg class="x1-cupid k-draw" viewBox="0 0 200 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M100 118C86 109 58 90 58 62"/><path d="M58 62a22 22 0 0142-10"/><path d="M100 52a22 22 0 0142 10"/><path d="M142 62c0 28-28 47-42 56"/>' +
            '<path d="M58 70C36 56 20 60 10 74c14-2 22 4 30 12"/><path d="M50 84c-16-2-26 4-32 14 10-4 20-2 30 4"/>' +
            '<path d="M142 70c22-14 38-10 48-4-14-2-22 4-30 12"/><path d="M150 84c16-2 26 4 32 14-10-4-20-2-30 4"/>' +
            '<path d="M40 132L160 34"/><path d="M160 34l-13 1M160 34l-2 13"/><path d="M40 132l10-2M40 132l3-10M48 126h8M54 120h8"/>' +
            '<path d="M86 64c3-7 11-8 15-2" stroke-width="1.1"/>' +
          '</g></svg>' +
          '<svg class="x1-heart" viewBox="0 0 24 24" aria-hidden="true"><use href="#k-heart"/></svg>' +
        '</button>' +
        '<svg class="x1-arrow" viewBox="0 0 120 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h104M108 10l-9-6M108 10l-9 6M4 10l7-6M4 10l7 6M12 10l7-6M12 10l7 6"/></g></svg>' +
        K.hint('Toque no cupido', 2600).replace('k-hint', 'k-hint x1-hint') +
        '<p class="x1-k k-eyebrow k-in" style="--d:1500ms">Exemplar dedicado a</p>' +
        '<h2 class="x1-name k-names k-in" style="--d:1650ms">' + B.to + '</h2>' +
        '<svg class="x1-orn k-orn k-in k-in--fade" style="--d:1850ms" viewBox="0 0 120 12" aria-hidden="true"><use href="#k-orn"/></svg>' +
        '<p class="x1-by k-sub k-in" style="--d:1950ms">' + B.line + '</p>' +
        '<p class="x1-since k-in" style="--d:2100ms">desde ' + f.long(d.start) + '</p>' +
        '<div class="x1-rib k-in" style="--d:2300ms"><span>' + B.copy + '</span></div>' +
        '<p class="x1-note k-hand" aria-live="polite"></p>';
    },
    init: function (el) {
      K.draw(el.querySelector('.x1-cupid'), { start: 150, stagger: 115, min: 60, max: 285 });
    },
    enter: function (el, ctx) {
      var emb = el.querySelector('.x1-emb'), arrow = el.querySelector('.x1-arrow'), note = el.querySelector('.x1-note');
      var busy = false;
      ctx.on(emb, 'click', function () {
        if (busy) return; busy = true;
        ctx.store.shots = (ctx.store.shots || 0) + 1;
        arrow.classList.remove('is-shot'); void arrow.offsetWidth; arrow.classList.add('is-shot');
        emb.classList.remove('is-hit'); void emb.offsetWidth; emb.classList.add('is-hit');
        ctx.sfx('whoosh');
        ctx.later(function () {
          ctx.sfx('chime');
          var q = K.pos(emb, el);
          K.burst(el, q.cx, q.y + q.h * .5, { n: 12, spread: el.offsetWidth * .16, ctx: ctx });
        }, ctx.reduced ? 0 : 520);
        ctx.later(function () { busy = false; }, 900);
        if (ctx.store.shots >= 3) {
          note.textContent = NOTES[Math.min(NOTES.length - 1, ctx.store.shots - 3)];
          note.classList.remove('is-on'); void note.offsetWidth; note.classList.add('is-on');
        }
      });
    },
    leave: function (el) {
      el.querySelector('.x1-arrow').classList.remove('is-shot');
      el.querySelector('.x1-emb').classList.remove('is-hit');
    }
  });
})();
