/* p36 · Natal de bermuda (dir.) — a mesma sala: prateleira com uma meia por Natal (2023…2026 e "o próximo"),
   ventilador de pé (é verão em Salvador: no lugar da lareira) e um trenzinho de brinquedo na prateleira.
   Tocar numa meia: ela balança, um objetinho pula pra fora e um bilhete conta aquele Natal. Ventilador: as cortinas voam.
   Trenzinho: apita e corre pela prateleira. Entrada: luzinhas 0–1200, meias caem 400 + 120·i, dica 2400. Estado: ctx.store.opened[], ctx.store.last. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var GARLAND = [[4.5, 36.9], [23.2, 36.3], [34, 38], [48.7, 35.4], [62.1, 38.4], [70.5, 34.3], [74.5, 36], [87.2, 40.5], [93, 46]];
  var SOCKS = [{ x: 13.6, c: 'wine' }, { x: 26.6, c: 'sage' }, { x: 39.6, c: 'cream' }, { x: 52.6, c: 'plum' }, { x: 65.6, c: 'gold' }];
  var ICON = {
    shell: '<path d="M12 20c-5 0-8-4-8-8 0-3 2-6 8-8 6 2 8 5 8 8 0 4-3 8-8 8z" fill="#F6D6C4"/><path d="M12 20V5M8 19L6.5 8M16 19l1.5-11M12 5" stroke="#C98F7A" stroke-width="1.1" fill="none" stroke-linecap="round"/><circle cx="12" cy="2.6" r="1.8" fill="none" stroke="#C9A25E" stroke-width="1.1"/>',
    bone: '<path d="M6.5 9.5a2.6 2.6 0 113.6-3.6l7.8 7.8a2.6 2.6 0 113.6 3.6 2.6 2.6 0 11-3.6 3.6 2.6 2.6 0 11-3.6-3.6L6.5 9.5a2.6 2.6 0 11-3.6-3.6 2.6 2.6 0 113.6 3.6z" fill="#F4E9DA" stroke="#C9A98A" stroke-width=".8" transform="rotate(0 12 12) translate(0 -1)"/>',
    pola: '<rect x="4" y="3" width="16" height="19" rx="1" fill="#FFFDF8" stroke="#D8CBB8" stroke-width=".6"/><rect x="6" y="5" width="12" height="11" fill="#5E8D96"/><path d="M6 16l4-5 3 3 2-2 3 4z" fill="#3E6A50"/><circle cx="15.5" cy="7.6" r="1.4" fill="#FFE7A8"/>',
    ticket: '<path d="M2 7h20v3a2 2 0 000 4v3H2v-3a2 2 0 000-4z" fill="#F3DDA0" stroke="#B08A4A" stroke-width=".7"/><path d="M15 7v10" stroke="#B08A4A" stroke-width=".7" stroke-dasharray="1.2 1"/><path d="M5 12.5l5-2.4 1 .6-2.6 2 2.6.8-.6.7-3.4-.4z" fill="#8E2846"/>',
    heart: '<use href="#k-heart" x="1" y="1" width="22" height="22" style="color:#E7C27A"/>'
  };
  var cap = function (t) { t = String(t || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?…]$/.test(t) ? '' : '.') : ''; };
  var PAST = [
    'Mais um Natal do seu lado. O melhor presente continuou sendo você.',
    'Teve abraço, comida demais e a gente rindo à toa.',
    'Eu nem lembro direito do presente. Lembro de você.'
  ];
  // presente de cliente: uma meia por Natal desde o começo (até 3 passados), a deste ano e "o próximo"
  function customNotes(d) {
    var G = d.christmas.gifts || [], st = d.startInstant || d.start, Y = d.n.now.getFullYear(), years = [];
    for (var y = st.getFullYear(); y <= Y; y++) if (new Date(y, 11, 25, 23, 59) >= st) years.push(y);
    var first = years[0], out = [];
    var cur = G[1] || G[0], nxt = G[2] || G[1] || G[0];
    years.forEach(function (y, k) {
      if (y === Y) out.push({ y: String(y), icon: 'ticket', t: cur ? cur.label : 'O Natal de ' + y, l: cur ? cap(cur.note) : PAST[0] });
      else if (y >= Y - 3) out.push({ y: String(y), icon: y === first ? 'heart' : 'pola', t: y === first ? 'O primeiro Natal' : 'O Natal de ' + y, l: y === first ? 'O primeiro de muitos. Eu ainda lembro do seu sorriso abrindo o presente.' : PAST[k % PAST.length] });
    });
    out.push({ y: 'o próximo', icon: 'heart', t: nxt ? nxt.label : 'O próximo Natal', l: nxt ? cap(nxt.note) : 'Já tô contando os dias.', next: true });
    var COL = ['wine', 'sage', 'cream', 'plum', 'gold'], n = out.length;
    out.forEach(function (o, j) { o.x = 39.6 + (j - (n - 1) / 2) * 13; o.c = COL[(j + 5 - n) % 5]; });
    return out;
  }
  function notes(d) {
    if (K.custom()) return customNotes(d);
    var G = d.christmas.gifts;
    return [
      { y: '2023', icon: 'shell', t: 'O primeiro Natal', l: 'Um chaveiro de concha da Barra. Você usa até hoje, todo arranhado.' },
      { y: '2024', icon: 'bone', t: 'O Natal da Paçoca', l: 'Ela abriu o seu presente antes de você. E comeu metade do laço.' },
      { y: '2025', icon: 'pola', t: 'O Natal da polaroide', l: 'A foto da Chapada, que mora até hoje na porta da sua geladeira.' },
      { y: '2026', icon: 'ticket', t: G[1].label, l: G[1].note.charAt(0).toUpperCase() + G[1].note.slice(1) + '.' },
      { y: 'o próximo', icon: 'heart', t: G[2].label, l: G[2].note.charAt(0).toUpperCase() + G[2].note.slice(1) + '.', next: true }
    ].map(function (o, j) { o.x = SOCKS[j].x; o.c = SOCKS[j].c; return o; });
  }

  LCBook.define('p36', {
    title: 'Natal de bermuda',
    paper: 'art',
    html: function (d) {
      var src = d.book.art.parque.replace('parque-noite.jpg', 'p36-sala.jpg'), N = notes(d);
      var socks = N.map(function (n, i) {
        var s = n;
        return '<button class="x36-sock x36-sock--' + s.c + ' k-in k-in--drop" data-i="' + i + '" style="left:' + (s.x - 6.2) + 'cqw;--d:' + (400 + 120 * i) + 'ms;--r:' + (i % 2 ? 2 : -2) + 'deg" aria-label="Abrir a meia ' + (n.next ? 'do próximo Natal' : 'de ' + n.y) + '">' +
          '<span class="x36-obj" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICON[n.icon] + '</svg></span>' +
          '<span class="x36-sw"><svg class="x36-sk" viewBox="0 0 30 46" aria-hidden="true"><path class="x36-body" d="M5 9h17v20c0 3 1 4 4 6 3 2 3 8-2 9-3 .8-6-.6-9-2.6L7 36c-2-1.6-2-3.6-2-6z"/>' +
            '<path class="x36-heel" d="M19 37c2.6-.4 5 1 5.6 3.4-1.4 1.6-4 1.8-6.2.6z"/><path class="x36-toe" d="M5 27v3c0 2 0 4 2 6l2 1.4V27z"/>' +
            '<rect class="x36-cuff" x="3" y="2" width="21" height="9" rx="2"/></svg>' +
          '<span class="x36-yr k-hand">' + n.y + '</span></span>' +
        '</button>';
      }).join('');
      var hooks = N.map(function (s) { return '<i style="left:' + s.x + 'cqw"></i>'; }).join('');
      return '' +
        K.art(src) +
        '<div class="x36-garland" aria-hidden="true">' + GARLAND.map(function (p, i) { return '<i style="left:' + p[0] + 'cqw;top:' + p[1] + 'cqw;--i:' + i + '"></i>'; }).join('') + '</div>' +
        '<div class="x36-sea" aria-hidden="true"><i style="left:40cqw;top:66cqw"></i><i style="left:50cqw;top:68cqw"></i><i style="left:56cqw;top:65.5cqw"></i></div>' +
        K.head({ eyebrow: 'Uma meia para cada Natal', title: 'Os nossos Natais', cls: 'x36-head' }).replace('</header>', K.hint('Abra uma meia', 2400) + '</header>') +
        // cortinas
        '<svg class="x36-curtains" viewBox="0 0 44 40" preserveAspectRatio="none" aria-hidden="true"><path class="x36-rod" d="M0 1h44"/>' +
          '<g class="x36-cl"><path d="M1 1.4h9c-.6 9 1.4 22 2.6 37.6H2.4C1.6 26 .6 12 1 1.4z"/><path class="x36-fold" d="M4 2c0 12 .8 24 1.6 36M7.2 2c.2 12 1.4 24 2.6 36"/></g>' +
          '<g class="x36-cr"><path d="M43 1.4h-9c.6 9-1.4 22-2.6 37.6h10.2c.8-13 1.8-27 1.4-37.6z"/><path class="x36-fold" d="M40 2c0 12-.8 24-1.6 36M36.8 2c-.2 12-1.4 24-2.6 36"/></g></svg>' +
        // trenzinho
        '<button class="x36-train k-in k-in--left" style="--d:1000ms" aria-label="Fazer o trenzinho apitar"><span class="x36-tr"><svg viewBox="0 0 66 22" aria-hidden="true">' +
          '<g class="x36-puffs"><circle cx="13" cy="4" r="2.4"/><circle cx="16" cy="1.8" r="1.8"/><circle cx="19" cy="0" r="1.4"/></g>' +
          '<rect x="2" y="16" width="62" height="1.4" rx=".7" fill="#5A3A22"/>' +
          '<rect x="38" y="8" width="11" height="8" rx="1" fill="#4E7D86"/><rect x="52" y="8" width="11" height="8" rx="1" fill="#E7C27A"/><rect x="40" y="10" width="7" height="3" rx=".5" fill="#FFF3D6"/>' +
          '<path d="M53.5 9h8v6h-8z" fill="#B5304F" opacity=".8"/><path d="M36 13h2M49 13h3" stroke="#3A2A1E" stroke-width="1"/>' +
          '<path d="M6 7h12v9H4v-5a4 4 0 012-4z" fill="#8E2846"/><rect x="18" y="4" width="14" height="12" rx="1.4" fill="#8E2846"/><rect x="21" y="6.4" width="8" height="5" rx=".6" fill="#FFE7A8"/><rect x="11" y="3" width="4" height="4.6" fill="#3A2A1E"/><path d="M17 3h16" stroke="#E7C27A" stroke-width="1.4" stroke-linecap="round"/>' +
          '<g class="x36-wheels" fill="#2A1E18"><circle cx="9" cy="17.5" r="2.6"/><circle cx="17" cy="17.5" r="2.6"/><circle cx="27" cy="17.5" r="3"/><circle cx="41" cy="17.5" r="2"/><circle cx="46" cy="17.5" r="2"/><circle cx="55" cy="17.5" r="2"/><circle cx="60" cy="17.5" r="2"/></g>' +
        '</svg></span></button>' +
        '<div class="x36-hooks" aria-hidden="true">' + hooks + '</div>' +
        socks +
        // ventilador
        '<button class="x36-fan" aria-label="Ligar o ventilador"><span class="x36-blur" aria-hidden="true"></span><span class="x36-air" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
        // bilhete
        '<div class="x36-note" aria-live="polite"><span class="x36-ny"></span><b class="x36-nt"></b><span class="x36-nl k-hand"></span></div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x36-red');
      (ctx.store.opened || []).forEach(function (i) { var s = el.querySelector('.x36-sock[data-i="' + i + '"]'); if (s) s.classList.add('is-open'); });
      if (ctx.store.last != null) fillNote(el, ctx.d, ctx.store.last, true);
    },
    enter: function (el, ctx) {
      var d = ctx.d, fan = el.querySelector('.x36-fan'), train = el.querySelector('.x36-train'), fanT = null, trainBusy = false;
      ctx.on(el, 'click', function (e) {
        var t = e.target, s;
        if ((s = t.closest('.x36-sock'))) {
          var i = +s.getAttribute('data-i'), op = ctx.store.opened = ctx.store.opened || [];
          s.classList.remove('is-swing', 'is-pop'); void s.offsetWidth; s.classList.add('is-swing', 'is-pop', 'is-open');
          if (op.indexOf(i) < 0) op.push(i);
          ctx.store.last = i;
          ctx.sfx('pop');
          fillNote(el, d, i);
          ctx.later(function () { var q = K.pos(s, el); K.burst(el, q.cx, q.y, { n: 8, kind: notes(d)[i] && notes(d)[i].next ? 'heart' : 'spark', color: '#FFE7A8', spread: el.offsetWidth * .09, size: 2.4, ctx: ctx }); ctx.sfx('sparkle'); }, ctx.reduced ? 0 : 320);
          return;
        }
        if (t.closest('.x36-fan')) {
          el.classList.add('x36-wind'); ctx.sfx('whoosh');
          if (fanT) ctx.clear(fanT);
          fanT = ctx.later(function () { el.classList.remove('x36-wind'); fanT = null; }, 4200);
          return;
        }
        if (t.closest('.x36-train')) {
          if (trainBusy) return; trainBusy = true;
          train.classList.remove('is-run'); void train.offsetWidth; train.classList.add('is-run');
          ctx.sfx('whistle'); ctx.sfx('bell');
          ctx.later(function () { train.classList.remove('is-run'); trainBusy = false; }, ctx.reduced ? 200 : 3600);
        }
      });
    },
    leave: function (el) {
      el.classList.remove('x36-wind');
      el.querySelector('.x36-train').classList.remove('is-run');
      var s = el.querySelectorAll('.x36-sock');
      for (var j = 0; j < s.length; j++) s[j].classList.remove('is-swing', 'is-pop');
    }
  });

  function fillNote(el, d, i, quiet) {
    var n = notes(d)[i], box = el.querySelector('.x36-note');
    if (!n) return;
    box.querySelector('.x36-ny').textContent = n.next ? 'o próximo Natal' : 'Natal de ' + n.y;
    box.querySelector('.x36-nt').textContent = n.t;
    box.querySelector('.x36-nl').textContent = n.l;
    if (quiet) { box.classList.add('is-on'); return; }
    box.classList.remove('is-on'); void box.offsetWidth; box.classList.add('is-on');
  }
})();
