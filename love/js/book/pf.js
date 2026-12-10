/* pf · página de respiro (pf1, pf2…) — só existe em presentes de cliente com capítulos desligados: quando sobra uma
   página ímpar antes de uma dupla (ou no fim), js/gift/adapter-book.js põe uma destas para as duplas continuarem frente
   a frente. Uma foto do casal numa polaroide presa com fita, legenda e data; tocar na foto faz ela balançar e soltar
   corações. Cada respiro usa uma foto diferente (pelo número do respiro). Sem estado guardado. */
(function () {
  'use strict';
  var K = window.LCBookKit, B = window.LCBook;
  if (!K || !B || !B.manifest) return;
  var LINES = ['Entre um capítulo e outro, a gente.', 'Uma pausa pra olhar pra você.', 'Respira: ainda tem muita página pela frente.', 'Esta aqui é só pra lembrar de nós dois.'];
  var ROT = [-4, 3.5, -2.5, 4.5];

  B.manifest.forEach(function (m) {
    if (!/^pf\d+$/.test(m.id)) return;
    var n = m.filler || 1;
    B.define(m.id, {
      title: m.title || 'Entre capítulos',
      paper: 'parch',
      html: function (d) {
        var L = d.picList || [], p = L.length ? L[(n * 5 + 2) % L.length] : K.pic('retrato');
        var cap = p ? (p.label || p.caption || '') : '';
        var when = p && p.dt && d.fmt ? d.fmt.short(p.dt) : '';
        return '' +
          '<i class="xf-wash" aria-hidden="true"></i>' +
          '<p class="k-eyebrow xf-k k-in" style="--d:120ms">Entre capítulos</p>' +
          '<button class="xf-pola" aria-label="Balançar a foto">' +
            K.polaroid(p, { x: '0', y: '0', w: '100%', r: ROT[(n - 1) % ROT.length], caption: K.esc(cap), d: 300 }) +
          '</button>' +
          (when ? '<p class="xf-date k-hand k-in" style="--d:700ms">' + when + '</p>' : '') +
          '<svg class="xf-orn k-in k-in--fade" style="--d:820ms" viewBox="0 0 170 28" aria-hidden="true"><use href="#k-flourish"/></svg>' +
          '<p class="xf-line k-in" style="--d:900ms">' + LINES[(n - 1) % LINES.length] + '</p>';
      },
      enter: function (el, ctx) {
        var b = el.querySelector('.xf-pola');
        ctx.on(b, 'click', function () {
          b.classList.remove('is-hit'); void b.offsetWidth; b.classList.add('is-hit');
          ctx.sfx('pop');
          var q = K.pos(b, el);
          K.burst(el, q.cx, q.y + q.h * .4, { n: 9, spread: q.w * .45, ctx: ctx });
        });
      },
      leave: function (el) { var b = el.querySelector('.xf-pola'); if (b) b.classList.remove('is-hit'); }
    });
  });
})();
