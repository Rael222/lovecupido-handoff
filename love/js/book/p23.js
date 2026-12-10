/* p23 · Envelopes para dias certos — escrivaninha antiga com seis envelopes "abra quando…" nos escaninhos.
   Toque num envelope: ele vem para a frente, o lacre quebra, a aba abre e a carta sobe com o texto à mão.
   Fechar devolve a carta; o envelope lido fica com o lacre partido. Estado: ctx.store.opened[]. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // rótulos curtos das etiquetas (o texto completo de d.book.envelopes[i].when vai na carta e no aria-label)
  var TAGS = ['com saudade', 'num dia difícil', 'quando quiser rir', 'sem sono', 'depois de uma briga', 'se eu te amo?'];
  // posição de cada envelope (centro, cqw) nos escaninhos da pintura
  var POS = [[39, 67.6, -2], [58.6, 67.4, 1.5], [78.4, 67.8, -1], [39, 81.4, 1], [58.6, 81.2, -1.5], [78.4, 81.6, 2]];
  var DONE = 'todas lidas. pode reler quando quiser.';
  var TOT = 6;   // envelopes na escrivaninha (até 6; definido no html)
  function count(n) { return n >= TOT ? DONE : 'lidas: ' + n + ' de ' + TOT; }
  // etiqueta curta: no exemplo, a escrita à mão; num presente de cliente, o começo do "abra quando…"
  function tag(d, e, i) {
    if (!d.book.custom) return TAGS[i];
    return K.esc(d.book.short(String(e.when || '').replace(/^\s*abra\s+(quando\s+)?/i, ''), 18));
  }

  LCBook.define('p23', {
    title: 'Envelopes para dias certos',
    paper: 'art',
    html: function (d) {
      var E = (d.book.envelopes || []).slice(0, 6), h = '', cu = !!d.book.custom, w = d.book.who;
      TOT = Math.max(1, E.length);
      h += K.art(d.book.art.quarto.replace(/[^\/]+$/, 'p23-escrivaninha.jpg'), { cls: 'x23-art' });
      h += '<div class="k-scrim k-scrim--t x23-scrim"></div>';
      h += '<i class="x23-glow" aria-hidden="true"></i>';
      h += '<div class="x23-city" aria-hidden="true">' + [[6.5, 79], [11, 84], [16.5, 77], [8.5, 92], [14, 95.5], [19, 88.5], [12.5, 70]].map(function (p, j) {
        return '<i style="left:' + p[0] + 'cqw;top:' + p[1] + 'cqw;--tw:' + (2.4 + j * .37).toFixed(2) + 's;--td:' + (-j * .53).toFixed(2) + 's"></i>';
      }).join('') + '</div>';
      h += '<div class="x23-motes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>';
      h += K.head({ eyebrow: 'Cartas de reserva', title: 'Envelopes para dias certos', orn: true, cls: 'x23-head' })
        .replace('</header>', K.hint('Toque num envelope para abrir', 2400) + '</header>');
      E.forEach(function (e, i) {
        var p = POS[i];
        h += '<button class="x23-env k-in k-in--drop" data-i="' + i + '" style="--x:' + p[0] + 'cqw;--y:' + p[1] + 'cqw;--r:' + p[2] + 'deg;--d:' + (300 + 120 * i) + 'ms" aria-label="Abrir a carta: ' + K.esc(e.when) + '">' +
          '<span class="x23-body"><i class="x23-v"></i><i class="x23-flp"></i><i class="x23-seal"><b></b><b></b></i></span>' +
          '<span class="x23-tag">' + tag(d, e, i) + '</span></button>';
      });
      h += '<p class="x23-plaque k-in k-in--fade" style="--d:1300ms" aria-live="polite">' + count(0) + '</p>';
      // a carta aberta (camada por cima da página)
      h += '<div class="x23-ov" aria-hidden="true">' +
        '<button class="x23-back" tabindex="-1" aria-label="Fechar a carta"></button>' +
        '<div class="x23-big">' +
          '<i class="x23-bk"></i>' +
          '<div class="x23-lclip"><div class="x23-letter" role="document"><p class="x23-lw"></p><p class="x23-lt"></p><p class="x23-ls">com amor, ' + (cu ? K.ini()[0] : 'B') + '.</p></div></div>' +
          '<i class="x23-front"><b' + (cu && (w.to.pro + w.to.name).length > 13 ? ' style="font-size:' + Math.max(3, 5.4 * 13 / (w.to.pro + w.to.name).length).toFixed(2) + 'cqw"' : '') + '>' + (cu ? K.esc(w.to.pro + w.to.name) : 'pro Léo') + '</b></i>' +
          '<i class="x23-flap"><b></b><b></b></i>' +
          '<i class="x23-bseal"><b></b><b></b></i>' +
        '</div>' +
        '<button class="x23-close k-btn k-btn--ghost">Guardar a carta</button>' +
      '</div>';
      return h;
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x23-rm');
      var op = ctx.store.opened || [];
      op.forEach(function (i) { var b = el.querySelector('.x23-env[data-i="' + i + '"]'); if (b) b.classList.add('is-open'); });
      el.querySelector('.x23-plaque').textContent = count(op.length);
    },
    enter: function (el, ctx) {
      var E = ctx.d.book.envelopes, ov = el.querySelector('.x23-ov'), big = el.querySelector('.x23-big');
      var lw = el.querySelector('.x23-lw'), lt = el.querySelector('.x23-lt'), close = el.querySelector('.x23-close');
      var plaque = el.querySelector('.x23-plaque');
      var cur = -1, timers = [], from = null;
      function later(fn, ms) { timers.push(ctx.later(fn, ctx.reduced ? 0 : ms)); }
      function clearT() { timers.forEach(function (t) { ctx.clear(t); }); timers = []; }
      function open(btn) {
        if (cur >= 0) return;
        var i = +btn.dataset.i; cur = i; from = btn;
        lw.textContent = E[i].when + '…'; lt.textContent = E[i].text;
        var u = el.offsetWidth / 100, a = K.pos(btn, el), b = K.pos(big, el);
        big.style.setProperty('--fx', ((a.cx - b.cx) / u).toFixed(2) + 'cqw');
        big.style.setProperty('--fy', ((a.cy - b.cy) / u).toFixed(2) + 'cqw');
        ov.classList.remove('is-seal', 'is-flap', 'is-letter', 'is-on');
        void ov.offsetWidth;
        ov.setAttribute('aria-hidden', 'false');
        ov.classList.add('is-on'); ctx.lock(true); ctx.sfx('whoosh');
        btn.classList.add('is-out');
        later(function () { ov.classList.add('is-seal'); ctx.sfx('seal'); }, 560);
        later(function () { ov.classList.add('is-flap'); ctx.sfx('unfold'); }, 820);
        later(function () {
          ov.classList.add('is-letter'); ctx.sfx('paper');
          var op = ctx.store.opened || (ctx.store.opened = []);
          if (op.indexOf(i) < 0) {
            op.push(i); btn.classList.add('is-open');
            plaque.textContent = count(op.length);
            if (op.length === TOT) ctx.later(function () { ctx.sfx('chime'); var q = K.pos(plaque, el); K.burst(el, q.cx, q.cy, { n: 12, spread: el.offsetWidth * .18, ctx: ctx }); }, 900);
          }
        }, 1300);
        later(function () { try { close.focus({ preventScroll: true }); } catch (e) { /* nada */ } }, 1400);
      }
      function shut(quick) {
        if (cur < 0) return;
        clearT();
        ov.classList.remove('is-letter');
        var done = function () {
          ov.classList.remove('is-on', 'is-seal', 'is-flap'); ov.setAttribute('aria-hidden', 'true');
          if (from) { from.classList.remove('is-out'); if (!quick) try { from.focus({ preventScroll: true }); } catch (e) { /* nada */ } }
          cur = -1; from = null; ctx.lock(false);
        };
        if (quick || ctx.reduced) { done(); return; }
        ctx.sfx('paper');
        later(function () { ov.classList.remove('is-flap'); }, 380);
        later(function () { ov.classList.add('is-out'); }, 620);
        later(function () { ov.classList.remove('is-out'); done(); }, 960);
      }
      this._shut = shut;
      ctx.on(el, 'click', function (e) {
        var t = e.target.closest && e.target.closest('.x23-env, .x23-back, .x23-close');
        if (!t || !el.contains(t)) return;
        if (t.classList.contains('x23-env')) { ctx.sfx('tap'); open(t); } else shut(false);
      });
      ctx.on(el, 'keydown', function (e) { if (e.key === 'Escape' && cur >= 0) { e.stopPropagation(); shut(false); } });
    },
    leave: function (el) {
      if (this._shut) this._shut(true);
      var ov = el.querySelector('.x23-ov'); ov.className = 'x23-ov'; ov.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(el.querySelectorAll('.x23-env.is-out'), function (b) { b.classList.remove('is-out'); });
    }
  });
})();
