/* p14 · Cada lanterna, um desejo (dupla, direita) — o bilhete da lanterna. Uma lanterna acesa paira sobre a baía com um
   bilhete enrolado preso no fio. Puxe o bilhete para baixo (arrasto vertical, data-nodrag): ele desenrola e mostra um desejo
   (próximas paradas do casal); cada puxada traz o próximo. Toque/Enter também funciona. As lanterninhas cruzam o céu e
   viram muitas quando a lanterna da p13 é acesa (ctx.shared.g2Lanterns). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var COPY = {
    eyebrow: 'O bilhete da lanterna',
    title: 'O que eu pedi ao céu',
    hint: 'Puxe o fio do bilhete',
    closed: 'puxa, que tem desejo aqui'
  };
  var DRIFT = [[20, 66, 2.2, 12, -3, -8, 0], [52, 58, 1.8, 10, -7, 6, 0], [80, 74, 2.6, 13, -1, 9, 0], [36, 88, 2, 11, -5, -6, 0],
    [14, 96, 2.8, 12, -2, -10, 1], [44, 100, 2.4, 9, -6, 8, 1], [66, 94, 3, 13, -9, -12, 1], [88, 98, 2, 10, -4, 6, 1], [28, 80, 1.8, 11, -8, 7, 1], [74, 84, 2.6, 12, 0, -9, 1]];
  K.def('p14-lit', '<radialGradient id="p14-lit" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".45" stop-color="#FFC871"/><stop offset="1" stop-color="#E0794A"/></radialGradient>');
  var PULL = 16;   // cqw máximos de puxada

  function wishes(d) {
    var w = [];
    ((d.board && d.board.rows) || []).forEach(function (r) { w.push({ t: r.dest.charAt(0) + r.dest.slice(1).toLowerCase(), when: String(r.when).toLowerCase(), note: r.note }); });
    var B = d.book || {}, fold = function (t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
    var seen = w.map(function (x) { return fold(x.t + ' ' + x.note); }).join(' | ');
    if (!B.on || B.on('nextPlaces')) (B.nextPlaces || []).forEach(function (p) {
      // destino que já está no quadro de partidas (mesmo nome) não vira lanterna repetida
      var f = fold(p.name).trim(), note = String(p.note || '').trim();
      if (!f || seen.indexOf(f) >= 0) return;
      w.push({ t: p.name, when: p.when || 'em breve', note: note ? note.charAt(0).toUpperCase() + note.slice(1) + (/[.!?…]$/.test(note) ? '' : '.') : '' });
    });
    return w;
  }

  LCBook.define('p14', {
    title: 'Cada lanterna, um desejo',
    paper: 'art',
    html: function (d) {
      var h = K.art(d.book.art.mesa.replace(/[^\/]+$/, 'p14-lanternas.jpg'), { cls: 'x14-art' });
      h += '<div class="x14-sky" aria-hidden="true">';
      DRIFT.forEach(function (a) {
        h += '<i class="x14-dr' + (a[6] ? ' x14-dr--more' : '') + '" style="--x:' + a[0] + 'cqw;--y:' + a[1] + 'cqw;--s:' + a[2] + 'cqw;--t:' + a[3] + 's;--dl:' + a[4] + 's;--dx:' + a[5] + 'cqw"></i>';
      });
      h += '</div>';
      h += K.head({ eyebrow: COPY.eyebrow, title: COPY.title, cls: 'x14-head' });
      h += K.hint(COPY.hint, 2400).replace('k-hint', 'k-hint x14-hint');
      h += '<div class="x14-rig">' +
        '<div class="x14-lan k-in k-in--fade" style="--d:300ms"><i class="x14-halo"></i><svg viewBox="0 0 60 76" aria-hidden="true">' +
          '<path d="M8 6C8 3 12 1 30 1s22 2 22 5l-5 56c0 3-6 5-17 5S13 65 13 62z" fill="url(#p14-lit)"/>' +
          '<g fill="none" stroke="#8E5A4A" stroke-opacity=".4" stroke-width=".9"><path d="M21 2.5l3 63M39 2.5l-3 63M30 1v66"/><path d="M9 16c10 2 32 2 42 0M11 36c10 2 28 2 38 0M12.5 54c9 2 26 2 35 0"/></g>' +
          '<path d="M15 64c4 4 26 4 30 0" fill="none" stroke="#5B3A2A" stroke-width="1.2"/><g class="x14-flame"><ellipse cx="30" cy="70" rx="3.2" ry="4.6" fill="#FFB347"/><ellipse cx="30" cy="70.8" rx="1.6" ry="2.6" fill="#FFF3C4"/></g></svg></div>' +
        '<i class="x14-str"></i>' +
        '<div class="x14-note">' +
          '<i class="x14-roll"></i>' +
          '<div class="x14-card" aria-live="polite"><small class="x14-k"></small><strong class="x14-t"></strong><span class="x14-n k-hand"></span></div>' +
          '<span class="x14-tag k-hand">' + COPY.closed + '</span>' +
        '</div>' +
        '<button class="x14-pull" data-nodrag aria-label="Puxar o fio do bilhete e ler o próximo desejo"></button>' +
      '</div>';
      h += '<i class="x14-wave" aria-hidden="true"></i>';
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x14-rm');
      if (ctx.shared.g2Lanterns) el.classList.add('x14-many');
      var w = ctx.store.wish;
      if (w != null) { fill(el, ctx, w); el.classList.add('x14-open'); }
    },
    enter: function (el, ctx) {
      var pull = el.querySelector('.x14-pull'), rig = el.querySelector('.x14-rig'), drag = null, busy = false;
      // a p13 acendeu uma lanterna? (as duas páginas ficam vivas juntas no computador)
      ctx.every(function () { if (ctx.shared.g2Lanterns && !el.classList.contains('x14-many')) el.classList.add('x14-many'); }, 400);
      function set(cq) { rig.style.setProperty('--p', cq.toFixed(2) + 'cqw'); rig.style.setProperty('--pk', (cq / PULL).toFixed(3)); }
      function next() {
        if (busy) return; busy = true;
        var all = wishes(ctx.d), cur = ctx.store.wish, n = cur == null ? 0 : (cur + 1) % all.length, open = el.classList.contains('x14-open');
        ctx.store.wish = n;
        if (open) { el.classList.remove('x14-open'); ctx.sfx('paper', { gain: .6 }); }
        ctx.later(function () {
          fill(el, ctx, n);
          el.classList.add('x14-open'); ctx.sfx('unfold');
          var q = K.pos(el.querySelector('.x14-card'), el); K.burst(el, q.cx, q.y + q.h * .2, { n: 8, kind: 'spark', color: '#FFD58A', size: 2.2, spread: el.offsetWidth * .1, ctx: ctx });
          busy = false;
        }, open && !ctx.reduced ? 420 : 60);
      }
      ctx.on(pull, 'pointerdown', function (e) {
        if (busy) return;
        drag = { y0: K.local(e, pull).y, moved: 0, id: e.pointerId };
        try { pull.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
        ctx.lock(true); rig.classList.add('is-drag');
      });
      ctx.on(pull, 'pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dy = (K.local(e, pull).y - drag.y0) / (el.offsetWidth || 1) * 100;
        drag.moved = Math.max(drag.moved, Math.abs(dy));
        set(Math.max(0, Math.min(PULL, dy * .8)));
      });
      function up(e) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        var p = parseFloat(rig.style.getPropertyValue('--p')) || 0, moved = drag.moved; drag = null;
        rig.classList.remove('is-drag'); set(0); ctx.lock(false);
        if (p > 6) { ctx.sfx('pop', { gain: .5 }); next(); }
        else if (moved < 1.5 && e && e.type === 'pointerup') next();   // um toque simples também puxa
      }
      ctx.on(pull, 'pointerup', up); ctx.on(pull, 'pointercancel', up); ctx.on(pull, 'lostpointercapture', up);
      ctx.on(pull, 'click', function (e) { if (e.detail === 0) next(); });   // ativação por teclado/leitor de tela
    },
    leave: function (el) {
      var rig = el.querySelector('.x14-rig'); rig.classList.remove('is-drag'); rig.style.removeProperty('--p'); rig.style.removeProperty('--pk');
    }
  });

  function fill(el, ctx, n) {
    var all = wishes(ctx.d), w = all[n % all.length]; if (!w) return;
    el.querySelector('.x14-k').textContent = 'Desejo nº ' + (n % all.length + 1) + ' · ' + w.when;
    el.querySelector('.x14-t').textContent = w.t;
    el.querySelector('.x14-n').textContent = w.note;
  }
})();
