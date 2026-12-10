/* p37 · Folhinha de 2027 (dupla, esquerda) — parede de casa antiga em Salvador (cena pintada contínua com a p38).
   Uma folhinha de arrancar pendurada no prego: uma folha por mês com o plano do mês (d.book.year), um ícone a tinta
   e o mês de 2027 em miniatura, com os dias que importam circulados. Tocar ou puxar a folha para baixo arranca
   (a folha rasga no picote, gira e cai). Depois de dezembro aparece o verso do bloco. Um mensageiro dos ventos
   balança ao lado (tocar = chime). Estado: ctx.store.month (0..12). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // dias marcados à mão em cada mês (2027): réveillon, carnaval, 14/03, Tiradentes, —, São João, —, 23/08, primavera, —, —, Natal
  var MARKS = [[1], [9], [14], [21], [], [24], [], [23], [22], [], [], [25]];
  var HEARTS = { 2: 14, 7: 23 };
  // ano da folhinha: o próximo (exemplo: 2027)
  function YR() { var B = (window.LCBookData || {}).book || {}; return B.nextYear || 2027; }
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da, 12);
  }
  // réveillon, carnaval (Páscoa − 47), o dia de vocês (♥), Tiradentes, São João, aniversários (♥),
  // equinócio de setembro e Natal — no ano da folhinha
  var CMARKS = null;
  function marks() {
    var B = (window.LCBookData || {}).book || {};
    if (!B.custom && YR() === 2027) return { m: MARKS, h: function (m, dd) { return HEARTS[m] === dd; } };
    if (CMARKS && CMARKS.y === YR()) return CMARKS;
    var M = [[1], [], [], [21], [], [24], [], [], [22], [], [], [25]], H = {};
    var add = function (m, dd, heart) { if (M[m].indexOf(dd) < 0) M[m].push(dd); if (heart) H[m + '/' + dd] = 1; };
    var cv = new Date(easter(YR()).getTime() - 47 * 864e5); add(cv.getMonth(), cv.getDate());
    var st = (window.LCBookData || {}).start;
    if (st) add(st.getMonth(), Math.min(st.getDate(), new Date(YR(), st.getMonth() + 1, 0).getDate()), true);   // 29/02 vira 28/02
    var bd = B.custom ? B.birthdays || {} : B.birthdays || { to: '23/08' };   // exemplo: o aniversário do Léo
    [bd.from, bd.to].forEach(function (x) { var q = /^(\d{1,2})\/(\d{1,2})/.exec(String(x || '').trim()); if (q && +q[2] >= 1 && +q[2] <= 12 && +q[1] >= 1 && +q[1] <= 31) add(+q[2] - 1, +q[1], true); });
    CMARKS = { y: YR(), m: M, h: function (m, dd) { return !!H[m + '/' + dd]; } };
    return CMARKS;
  }
  var ICONS = [
    '<circle cx="12" cy="9" r="4"/><path d="M12 2v1.6M5 9H3.4M20.6 9H19M7 4l1 1M17 4l-1 1M2 17c2.4-2 4.6-2 7 0s4.6 2 7 0 4.6-2 6 0M4 21c2-1.4 4-1.4 6 0s4 1.4 6 0"/>',
    '<path d="M3 9c2-2 6-2 9 0 3-2 7-2 9 0-1 5-4 7-6 6s-2-3-3-3-1 2-3 3-5-1-6-6z"/><circle cx="8" cy="11" r="1.4"/><circle cx="16" cy="11" r="1.4"/><path d="M19 8c1-3 3-5 4-5M20 9l3-2"/>',
    '<path d="M8 20s-6-3.6-6-8a3.4 3.4 0 016-2.2A3.4 3.4 0 0114 12c0 4.4-6 8-6 8z"/><path d="M16 15s-4-2.4-4-5.4a2.3 2.3 0 014-1.5 2.3 2.3 0 014 1.5c0 3-4 5.4-4 5.4z"/>',
    '<path d="M2 20l6-10 3 4 4-7 7 13z"/><path d="M13.2 10.2l1.8 1.6 1.4-1.4"/>',
    '<path d="M4 16c0-5 3.6-8 8-8s8 3 8 8v3H4z"/><path d="M8 11.4l1.6 2M12 10.6v2.4M16 11.4l-1.6 2"/>',
    '<path d="M6 21l6-9 6 9M8 21c2-2 6-2 8 0M12 12c-2-2-1-5 1-7 0 2 3 3 2 6"/><path d="M2 4l4 3 4-3 4 3 4-3 4 3"/>',
    '<path d="M2 13l8-1 5-8h2l-3 8 6 .6 2-3h1.6l-1 4 1 4H21l-2-3-6 .6 3 8h-2l-5-8-8-1z"/>',
    '<path d="M4 11h16v10H4zM2.6 7.4h18.8V11H2.6zM12 7.4V21"/><path d="M12 7.4C10 3 6 4 7.6 6.6c1 1.4 4.4.8 4.4.8s3.4.6 4.4-.8C18 4 14 3 12 7.4z"/>',
    '<path d="M12 21v-9"/><path d="M12 14c-4 0-7-2-7-6 4 0 7 2 7 6zM12 12c0-4 3-7 7-7 0 4-3 7-7 7z"/><path d="M7 21h10"/>',
    '<path d="M9 18V5l11-2v13"/><circle cx="6.4" cy="18" r="2.6"/><circle cx="17.4" cy="16" r="2.6"/>',
    '<path d="M5 21V10a7 7 0 0114 0v11l-2.4-2-2.3 2-2.3-2-2.3 2-2.3-2z"/><circle cx="9.4" cy="10" r="1.2"/><circle cx="14.6" cy="10" r="1.2"/>',
    '<path d="M12 2l1.8 4.6 4.8.4-3.7 3 1.2 4.8L12 12.2l-4.1 2.6 1.2-4.8-3.7-3 4.8-.4z"/><path d="M12 15v6M8 21h8"/>'
  ];
  function grid(m) {
    var Y = YR(), MK = marks(), first = new Date(Y, m, 1).getDay(), n = new Date(Y, m + 1, 0).getDate(), h = '';
    ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(function (w) { h += '<b>' + w + '</b>'; });
    for (var j = 0; j < first; j++) h += '<i></i>';
    for (var dd = 1; dd <= n; dd++) {
      var mk = MK.m[m].indexOf(dd) >= 0;
      h += '<span' + (mk ? ' class="m' + (MK.h(m, dd) ? ' h' : '') + '"' : '') + '>' + dd + '</span>';
    }
    return '<div class="x37-grid" aria-hidden="true">' + h + '</div>';
  }
  function sheet(d, m) {
    if (m >= 12) {
      return '<div class="x37-end"><p class="k-hand">E ' + (YR() + 1) + '?</p><span>a gente escreve junto, folha por folha.</span>' +
        '<button class="x37-reset" aria-label="Recolocar as doze folhas na folhinha">recolocar as folhas</button></div>';
    }
    return '<div class="x37-top"><b class="x37-n">' + (m < 9 ? '0' : '') + (m + 1) + '</b><span class="x37-mon">' + MONTHS[m] + '<em>' + YR() + '</em></span>' +
      '<svg class="x37-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + ICONS[m] + '</g></svg></div>' +
      '<p class="x37-plan k-hand">' + K.esc(d.book.year[m]) + '</p>' + grid(m);
  }
  function tubes() {
    var L = [13, 16.5, 20, 17, 14], x = [-4.2, -2.1, 0, 2.1, 4.2], h = '';
    for (var j = 0; j < 5; j++) h += '<i class="x37-tube" style="--x:' + x[j] + 'cqw;--l:' + L[j] + 'cqw;--dl:' + (-j * .37).toFixed(2) + 's"></i>';
    return h;
  }

  LCBook.define('p37', {
    title: 'Folhinha de 2027',
    paper: 'art',
    html: function (d) {
      var base = (d.book.art.ponte || '').replace(/assets\/book\/.*$/, '');
      var nm = d.couple.names || '', hd = !K.custom() ? 'Bia &amp; Léo' : nm.length > 20 ? K.ini().join(' &amp; ') : K.esc(nm);
      return '' +
        K.art(base + 'assets/book/p37-parede.jpg') +
        K.motes({ x: 60, y: 36, w: 38, h: 58, n: 10, size: 1, z: 2 }) +   // poeira no raio de sol da janela
        K.head({ eyebrow: 'Doze planos, um por mês', title: 'Folhinha de ' + YR(), cls: 'x37-head' }) +
        '<button class="x37-chime" aria-label="Tocar o mensageiro dos ventos"><span class="x37-ch">' +
          '<i class="x37-cord"></i><i class="x37-disc"></i>' + tubes() + '<i class="x37-clap"></i><i class="x37-sail"><svg viewBox="0 0 24 24"><use href="#k-heart"/></svg></i>' +
        '</span></button>' +
        '<div class="x37-cal">' +
          '<svg class="x37-string" viewBox="0 0 20 10" preserveAspectRatio="none" aria-hidden="true"><path d="M10 .6L1 9.6M10 .6l9 9" fill="none" stroke="#3A2A22" stroke-width=".5"/></svg>' +
          '<i class="x37-nail" aria-hidden="true"></i>' +
          '<div class="x37-board">' +
            '<div class="x37-hd"><b>' + YR() + '</b><span>' + hd + ' · planos de nós dois</span></div>' +
            '<div class="x37-pad">' +
              '<div class="x37-sheet x37-sheet--next" aria-hidden="true">' + sheet(d, 1) + '</div>' +
              '<i class="x37-stub" aria-hidden="true"></i>' +
              '<div class="x37-sheet x37-sheet--top" data-nodrag role="button" tabindex="0" aria-label="Arrancar a folha de janeiro">' + sheet(d, 0) + '</div>' +
            '</div>' +
          '</div>' +
          '<i class="x37-clip" aria-hidden="true"></i>' +
        '</div>' +
        K.hint('Arranque a folha do mês', 2200).replace('k-hint', 'k-hint x37-hint');
    },
    init: function (el, ctx) { paint(el, ctx.d, ctx.store.month || 0); },
    enter: function (el, ctx) {
      var s = ctx.store, cal = el.querySelector('.x37-cal'), busy = false, drag = null;
      s.month = s.month || 0;
      function top() { return el.querySelector('.x37-sheet--top'); }
      function tear() {
        if (busy || s.month >= 12) return;
        busy = true;
        var t = top();
        t.style.removeProperty('--dy'); t.style.removeProperty('--rot');
        t.classList.add('is-torn');
        el.classList.add('is-gust');
        ctx.sfx('paper');
        ctx.later(function () { ctx.sfx('chime', { volume: .35 }); }, 260);
        ctx.later(function () {
          s.month = Math.min(12, s.month + 1);
          t.classList.remove('is-torn');
          paint(el, ctx.d, s.month);
          el.classList.remove('is-gust');
          busy = false;
          if (s.month === 12) { var q = K.pos(top(), el); K.burst(el, q.cx, q.y + q.h * .3, { n: 12, spread: el.offsetWidth * .2, ctx: ctx }); ctx.sfx('sparkle'); }
        }, ctx.reduced ? 120 : 900);
      }
      ctx.on(el.querySelector('.x37-pad'), 'pointerdown', function (e) {
        var t = top(); if (!t.contains(e.target) || s.month >= 12 || busy) return;
        drag = { y: K.local(e, el).y, id: e.pointerId, dy: 0, t0: ctx.t };
        try { t.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
        ctx.lock(true);
      });
      ctx.on(el.querySelector('.x37-pad'), 'pointermove', function (e) {
        if (!drag || drag.id !== e.pointerId) return;
        var dy = (K.local(e, el).y - drag.y) / el.offsetWidth * 100;   // em cqw
        drag.dy = dy;
        var t = top(), v = Math.max(0, Math.min(14, dy));
        t.style.setProperty('--dy', (v * .45).toFixed(2) + 'cqw'); t.style.setProperty('--rot', (v * .5).toFixed(2) + 'deg');
        if (dy > 11) { drag = null; ctx.lock(false); tear(); }
      });
      var end = function () {
        if (!drag) return;
        var d0 = drag; drag = null; ctx.lock(false);
        var t = top(); t.style.removeProperty('--dy'); t.style.removeProperty('--rot');
        if (Math.abs(d0.dy) < 2.5) tear();
      };
      ctx.on(el.querySelector('.x37-pad'), 'pointerup', end);
      ctx.on(el.querySelector('.x37-pad'), 'pointercancel', end);
      ctx.on(el.querySelector('.x37-pad'), 'keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('x37-sheet--top')) { e.preventDefault(); tear(); }
      });
      ctx.on(el.querySelector('.x37-pad'), 'click', function (e) {
        if (e.target.closest && e.target.closest('.x37-reset')) { s.month = 0; paint(el, ctx.d, 0); ctx.sfx('shuffle'); }
      });
      ctx.on('.x37-chime', 'click', function () {
        var c = el.querySelector('.x37-chime'); c.classList.remove('is-ring'); void c.offsetWidth; c.classList.add('is-ring');
        ctx.sfx('chime');
      });
      void cal;
    },
    leave: function (el) {
      el.classList.remove('is-gust');
      var t = el.querySelector('.x37-sheet--top'); t.classList.remove('is-torn'); t.style.removeProperty('--dy'); t.style.removeProperty('--rot');
      el.querySelector('.x37-chime').classList.remove('is-ring');
    }
  });
  function paint(el, d, m) {
    var t = el.querySelector('.x37-sheet--top'), n = el.querySelector('.x37-sheet--next');
    t.innerHTML = sheet(d, m); n.innerHTML = m < 12 ? sheet(d, m + 1) : '';
    t.classList.toggle('is-end', m >= 12); n.classList.toggle('is-gone', m >= 12);
    t.setAttribute('aria-label', m < 12 ? 'Arrancar a folha de ' + MONTHS[m] : 'Fim das folhas de ' + YR());
    if (m >= 12) t.removeAttribute('role'); else t.setAttribute('role', 'button');
    el.classList.toggle('has-torn', m > 0);
  }
})();
