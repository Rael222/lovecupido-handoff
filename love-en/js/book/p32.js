/* p32 · Parquinho de dois (dir.) — o balcão de prêmios da quermesse.
   Um quadro de vales (d.book.coupons; custo em tíquetes = cost × 10) e o Pipoca, um ursinho de tricô com laço, sentado no balcão.
   Tocar num vale com tíquetes suficientes: ele rasga do quadro (paper) e vira um cartão "vale" para guardar.
   Sem tíquetes: o vale treme e o ursinho avisa quanto falta. Tocar no ursinho = carinho (3º carinho: um segredo). Sininho no balcão.
   Tíquetes e vales resgatados moram em ctx.shared.arcade (os jogos ficam na p31); o painel é relido a cada 0,5 s. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var BULBS = [6.3, 15.1, 25.4, 36.1, 46.9, 58.2, 69.9, 80.8, 89.3];
  var PET = ['Hmm, carinho bom.', 'Joga mais uma! Eu torço daqui.', 'Psiu: a Bia treinou o martelo escondida.', 'Pode fazer carinho à vontade. É de graça.'];
  var BELL = ['Pois não? Tem vale fresquinho.', 'Hoje tá tudo com desconto de amor.', 'Volte sempre, Léo.'];
  // presente de cliente: as falas do exemplo trocam os nomes (pronomes do editor)
  function lines(d) {
    if (!K.custom()) return { pet: PET, bell: BELL };
    var w = d.book.who, f = w.from, t = w.to;
    return { pet: [PET[0], PET[1], 'Psiu: ' + f.a + f.name + ' treinou o martelo às escondidas.', PET[3]], bell: [BELL[0], BELL[1], 'Volte sempre, ' + t.name + '.'] };
  }
  function arcade(ctx) { return (ctx.shared.arcade = ctx.shared.arcade || { tickets: 0, redeemed: [] }); }
  function cost(c) { return c.cost * 10; }
  function pad(n) { n = Math.max(0, Math.min(9999, Math.round(n))); return ('000' + n).slice(-4); }
  var BEAR = '<svg class="x32-bear-svg" viewBox="0 0 100 112" aria-hidden="true">' +
    '<ellipse cx="50" cy="108" rx="30" ry="3.4" fill="rgba(40,10,10,.35)"/>' +
    '<g class="x32-body"><ellipse cx="50" cy="83" rx="26" ry="23" fill="#C98F5E"/><ellipse cx="50" cy="87" rx="15" ry="14" fill="#E8C39A"/>' +
    '<path d="M32 74q4 6 0 13M68 74q-4 6 0 13M44 70q6 3 12 0" fill="none" stroke="rgba(90,50,20,.22)" stroke-width="1.2" stroke-linecap="round"/>' +
    '<ellipse class="x32-arm x32-arm--l" cx="27" cy="82" rx="8" ry="12" transform="rotate(22 27 82)" fill="#BF8452"/><ellipse class="x32-arm x32-arm--r" cx="73" cy="82" rx="8" ry="12" transform="rotate(-22 73 82)" fill="#BF8452"/>' +
    '<ellipse cx="36" cy="102" rx="10" ry="7" fill="#BF8452"/><ellipse cx="64" cy="102" rx="10" ry="7" fill="#BF8452"/><ellipse cx="36" cy="103" rx="5" ry="3.6" fill="#E8C39A"/><ellipse cx="64" cy="103" rx="5" ry="3.6" fill="#E8C39A"/></g>' +
    '<g class="x32-head"><circle class="x32-ear x32-ear--l" cx="31" cy="25" r="8.4" fill="#BF8452"/><circle class="x32-ear x32-ear--r" cx="69" cy="25" r="8.4" fill="#BF8452"/><circle cx="31" cy="25" r="4.6" fill="#E8C39A"/><circle cx="69" cy="25" r="4.6" fill="#E8C39A"/>' +
    '<circle cx="50" cy="42" r="22" fill="#C98F5E"/><path d="M36 30q14-7 28 0" fill="none" stroke="rgba(90,50,20,.2)" stroke-width="1.2" stroke-linecap="round"/>' +
    '<ellipse cx="50" cy="50" rx="10" ry="7.6" fill="#E8C39A"/><ellipse cx="50" cy="46.6" rx="3.4" ry="2.4" fill="#4A2A1E"/>' +
    '<path d="M50 49v3M46 52.6q4 3 8 0" fill="none" stroke="#4A2A1E" stroke-width="1.1" stroke-linecap="round"/>' +
    '<g class="x32-eyes"><circle cx="41" cy="39" r="2.3" fill="#2A1418"/><circle cx="59" cy="39" r="2.3" fill="#2A1418"/><circle cx="41.8" cy="38.2" r=".7" fill="#fff"/><circle cx="59.8" cy="38.2" r=".7" fill="#fff"/></g>' +
    '<circle cx="35.5" cy="47" r="3.2" fill="#E9A6B4" opacity=".7"/><circle cx="64.5" cy="47" r="3.2" fill="#E9A6B4" opacity=".7"/></g>' +
    '<g class="x32-bow"><path d="M50 64l-12-6v12zM50 64l12-6v12z" fill="#8E2846"/><path d="M50 64l-12-6v4zM50 64l12-6v4z" fill="#B5304F"/><circle cx="50" cy="64" r="3" fill="#B5304F"/></g>' +
    '</svg>';

  LCBook.define('p32', {
    title: 'Parquinho de dois',
    paper: 'art',
    html: function (d) {
      var src = d.book.art.parque.replace('parque-noite.jpg', 'p32-feira.jpg');
      var w = d.book.who, cu = K.custom();
      var vl = cu ? 'para ' + K.esc(w.to.a + w.to.name) + ', sem data de validade' : 'para o Léo, sem data de validade';
      var vs = cu ? 'assinado, ' + K.esc(w.from.name) : 'assinado, Bia';
      var rows = d.book.coupons.map(function (c, i) {
        return '<button class="x32-row k-in" data-i="' + i + '" style="--d:' + (600 + 120 * i) + 'ms" aria-label="' + K.esc(c.title) + ', ' + cost(c) + ' tíquetes">' +
          '<span class="x32-cost"><b>' + cost(c) + '</b></span><span class="x32-title">' + K.esc(c.title) + '</span><span class="x32-done k-hand">resgatado</span></button>';
      }).join('');
      return '' +
        K.art(src) +
        '<div class="k-scrim k-scrim--t x32-scrim"></div>' +
        '<div class="x32-bulbs" aria-hidden="true">' + BULBS.map(function (x, i) { return '<i style="left:' + x + 'cqw;--i:' + i + '"></i>'; }).join('') + '</div>' +
        K.head({ eyebrow: 'Parquinho de dois', title: 'Balcão de prêmios', cls: 'x32-head' }) +
        '<div class="x32-board k-in k-in--grow" style="--d:380ms"><p class="x32-bh k-hand">Vales da casa</p>' + rows + '</div>' +
        '<button class="x32-bell k-in k-in--pop" style="--d:1100ms" aria-label="Tocar a campainha do balcão"><svg viewBox="0 0 40 30" aria-hidden="true"><ellipse cx="20" cy="27" rx="15" ry="2.4" fill="#6A4A1E"/><path d="M6 26a14 14 0 0128 0z" fill="#E1BE74"/><path d="M10 22a10 10 0 015-8" fill="none" stroke="rgba(255,250,220,.75)" stroke-width="1.6" stroke-linecap="round"/><rect x="18.2" y="7" width="3.6" height="5" rx="1" fill="#B08A4A"/><circle cx="20" cy="6" r="2.6" fill="#C9A25E"/></svg></button>' +
        '<button class="x32-bear k-in k-in--pop" style="--d:900ms" aria-label="O Pipoca, ursinho do balcão (toque para um carinho)">' + BEAR + '</button>' +
        '<p class="x32-bubble k-hand" aria-live="polite"></p>' +
        '<div class="x32-plate k-in" style="--d:820ms"><b>seus tíquetes</b><span class="x32-count">0000</span></div>' +
        K.hint('Troque os tíquetes por um vale', 2400).replace('k-hint', 'k-hint x32-hint') +
        '<button class="x32-vale" aria-label="Guardar o vale" tabindex="-1"><span class="x32-vk">Vale</span><b class="x32-vt"></b>' +
          '<span class="x32-vl">' + vl + '</span><span class="x32-vs k-hand">' + vs + '</span><span class="x32-vx">toque para guardar</span></button>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x32-red');
      paint(el, ctx);
    },
    enter: function (el, ctx) {
      var A = arcade(ctx), d = ctx.d, C = d.book.coupons, bubble = el.querySelector('.x32-bubble'), bear = el.querySelector('.x32-bear'), vale = el.querySelector('.x32-vale');
      var LN = lines(d);
      var count = el.querySelector('.x32-count'), shown = A.tickets, pets = ctx.store.pets || 0, bells = 0, sayT = null, anim = false;
      paint(el, ctx);
      // os jogos da página ao lado podem mudar os tíquetes a qualquer momento (desktop: as duas páginas estão vivas)
      ctx.every(function () {
        if (anim || A.tickets === shown) return;
        var from = shown; shown = A.tickets;
        K.countUp(count, shown, { ctx: ctx, from: from, ms: 700, fmt: pad });
        el.querySelector('.x32-plate').classList.remove('is-up'); void count.offsetWidth; el.querySelector('.x32-plate').classList.add('is-up');
        paint(el, ctx, true);
      }, 500);
      function say(t) {
        bubble.textContent = t;
        bubble.classList.remove('is-on'); void bubble.offsetWidth; bubble.classList.add('is-on');
        if (sayT) ctx.clear(sayT);
        sayT = ctx.later(function () { bubble.classList.remove('is-on'); }, 3200);
      }
      function openVale(i) {
        el.querySelector('.x32-vt').textContent = C[i].title;
        vale.classList.remove('is-on'); void vale.offsetWidth; vale.classList.add('is-on'); vale.tabIndex = 0;
      }
      ctx.on(el, 'click', function (e) {
        var t = e.target, r;
        if (t.closest('.x32-vale')) { vale.classList.remove('is-on'); vale.tabIndex = -1; ctx.sfx('paper'); return; }
        if ((r = t.closest('.x32-row'))) {
          var i = +r.getAttribute('data-i'), c = C[i];
          if (A.redeemed.indexOf(i) >= 0) { ctx.sfx('paper'); openVale(i); return; }
          if (A.tickets < cost(c)) {
            r.classList.remove('is-no'); void r.offsetWidth; r.classList.add('is-no'); ctx.sfx('tap');
            var miss = cost(c) - A.tickets;
            say('Faltam ' + miss + ' tíquetes. ' + (ctx.phone ? 'Joga na página anterior!' : 'Joga ali do lado!'));
            return;
          }
          anim = true;
          var from = A.tickets;
          A.tickets -= cost(c); A.redeemed.push(i); shown = A.tickets;
          K.countUp(count, A.tickets, { ctx: ctx, from: from, ms: 700, fmt: pad });
          r.classList.add('is-tear'); ctx.sfx('paper');
          ctx.later(function () { r.classList.remove('is-tear'); paint(el, ctx, true); openVale(i); ctx.sfx('success'); anim = false;
            var q = K.pos(vale, el); K.burst(el, q.cx, q.y + q.h * .3, { n: 12, spread: el.offsetWidth * .2, ctx: ctx }); }, ctx.reduced ? 0 : 520);
          ctx.later(function () { say('Ótima escolha. Esse vale é sagrado.'); }, ctx.reduced ? 0 : 900);
          return;
        }
        if (t.closest('.x32-bear')) {
          pets++; ctx.store.pets = pets;
          bear.classList.remove('is-pet'); void bear.offsetWidth; bear.classList.add('is-pet');
          ctx.sfx('pop');
          var b = K.pos(bear, el); K.burst(el, b.cx, b.y + b.h * .3, { n: 8, spread: el.offsetWidth * .1, size: 2.6, ctx: ctx });
          say(LN.pet[(pets - 1) % LN.pet.length]);
          return;
        }
        if (t.closest('.x32-bell')) {
          var bl = el.querySelector('.x32-bell'); bl.classList.remove('is-ring'); void bl.offsetWidth; bl.classList.add('is-ring');
          ctx.sfx('bell'); bear.classList.remove('is-ear'); void bear.offsetWidth; bear.classList.add('is-ear');
          say(LN.bell[bells++ % LN.bell.length]);
        }
      });
    },
    leave: function (el, ctx) {
      var v = el.querySelector('.x32-vale'); v.classList.remove('is-on'); v.tabIndex = -1;
      el.querySelector('.x32-bubble').classList.remove('is-on');
      ['is-pet', 'is-ear'].forEach(function (c) { el.querySelector('.x32-bear').classList.remove(c); });
      paint(el, ctx);
    }
  });

  function paint(el, ctx, keepCount) {
    var A = arcade(ctx), C = ctx.d.book.coupons;
    if (!keepCount) el.querySelector('.x32-count').textContent = pad(A.tickets);
    var rows = el.querySelectorAll('.x32-row');
    for (var j = 0; j < rows.length; j++) {
      var i = +rows[j].getAttribute('data-i'), done = A.redeemed.indexOf(i) >= 0;
      rows[j].classList.toggle('is-done', done);
      rows[j].classList.toggle('is-can', !done && A.tickets >= cost(C[i]));
      rows[j].setAttribute('aria-label', C[i].title + (done ? ', resgatado (toque para ver o vale)' : ', ' + cost(C[i]) + ' tíquetes'));
    }
  }
})();
