/* p29 · Onde já fomos — um globo pintado num suporte de latão, flutuando sobre as nuvens do fim de tarde.
   Cinco alfinetes (d.places) ligados por um caminho pontilhado. Tocar num alfinete, no globo (próximo) ou nas setas
   do cartão gira o globo até o lugar (pan + zoom 900 ms) e troca o cartão: polaroide, título, data, nota, distância.
   Entrada: o mapa gira até o lugar (0–1400), o caminho se desenha (1200–2600), alfinetes caem (1600 + 120·i), dica 2800.
   Estado: ctx.store.idx. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var Z = 2.1, KX = 5;                       // zoom do foco · unidades do mapa por grau
  var C0 = { lng: -44, lat: -14 };           // origem do mapa
  // as fotos de d.places usam chaves antigas: troca para as 23 fotos do livro
  var PHOTO = { 'Salvador': 'festa', 'Praia do Forte': 'praia', 'Chapada Diamantina': 'cachoeira', 'São Paulo': 'show', 'Rio de Janeiro': 'reveillon' };
  // linha de costa (lng, lat), do Maranhão ao Rio Grande do Sul, traçada à mão
  var COAST = [[-44.3, -2.5], [-43.5, -2.4], [-41.5, -2.8], [-39.5, -3.0], [-38.5, -3.7], [-37.5, -4.7], [-36.5, -5.0], [-35.5, -5.1], [-35.2, -5.5], [-34.85, -7.1], [-34.87, -8.05],
    [-35.1, -8.9], [-35.7, -9.65], [-36.4, -10.5], [-37.05, -10.95], [-37.5, -11.5], [-37.9, -12.2], [-38.0, -12.58], [-38.3, -12.85], [-38.45, -13.01], [-38.53, -12.97],
    [-38.5, -12.85], [-38.55, -12.7], [-38.7, -12.6], [-38.82, -12.66], [-38.86, -12.82], [-38.8, -12.98], [-38.84, -13.12], [-38.95, -13.3], [-38.93, -13.6], [-39.0, -14.0],
    [-39.05, -14.8], [-39.0, -15.6], [-39.07, -16.45], [-39.2, -17.3], [-39.25, -17.75], [-39.65, -18.6], [-39.75, -19.6], [-40.25, -20.3], [-40.8, -21.2], [-41.05, -22.0],
    [-41.9, -22.4], [-42.0, -22.95], [-42.8, -22.97], [-43.1, -22.95], [-43.15, -22.8], [-43.25, -22.72], [-43.22, -22.9], [-43.18, -22.99], [-43.5, -23.05], [-44.0, -23.05],
    [-44.4, -23.0], [-44.7, -23.35], [-45.1, -23.5], [-45.4, -23.8], [-46.3, -24.0], [-47.0, -24.45], [-47.9, -25.0], [-48.5, -25.6], [-48.6, -26.5], [-48.55, -27.6],
    [-48.8, -28.6], [-49.7, -29.4], [-50.3, -30.3], [-62, -30.3], [-62, -2.4]];
  var ITAPARICA = [[-38.6, -12.88], [-38.63, -12.98], [-38.75, -13.12], [-38.8, -13.04], [-38.68, -12.9]];
  var RIVER = [[-36.4, -10.5], [-37.2, -9.9], [-38.2, -9.4], [-39.5, -9.2], [-40.5, -9.4], [-41.6, -10.2], [-42.6, -11.0], [-43.2, -12.2], [-43.6, -13.4], [-44.4, -15.0], [-45.2, -16.6]];

  function xy(lng, lat) { return [(lng - C0.lng) * KX, (C0.lat - lat) * KX]; }
  function pts(list) { return list.map(function (p) { var q = xy(p[0], p[1]); return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }); }
  function km(a, b) {
    var R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) * Math.sin(dg / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(h)));
  }
  function photoKey(d, pl) { return (d.pics && d.pics[pl.photo]) ? pl.photo : PHOTO[pl.name] || 'retrato'; }

  var SHADE = K.def('p29-shade', '<radialGradient id="p29-shade" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#fff6e0" stop-opacity=".42"/><stop offset=".45" stop-color="#fff6e0" stop-opacity="0"/><stop offset=".82" stop-color="#2a1030" stop-opacity=".22"/><stop offset="1" stop-color="#2a1030" stop-opacity=".55"/></radialGradient>');
  var GOLD = K.def('p29-gold', '<linearGradient id="p29-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3DDA0"/><stop offset=".45" stop-color="#C9A25E"/><stop offset=".7" stop-color="#E9CB86"/><stop offset="1" stop-color="#8C6A32"/></linearGradient>');
  var SEA = K.def('p29-sea', '<radialGradient id="p29-sea" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#7FA3A6"/><stop offset=".7" stop-color="#4E7D86"/><stop offset="1" stop-color="#355a66"/></radialGradient>');
  var CLIP = K.def('p29-clip', '<clipPath id="p29-clip"><circle cx="50" cy="48" r="40"/></clipPath>');

  function card(d, pl, i, n) {
    var dt = d.ymd(pl.date), home = d.places[0];
    var dist = i === 0 ? 'aqui é casa' : 'a ' + d.fmt.nf(km(home, pl)) + ' km de casa';
    var spot = pl.spot || '';
    return { n: (i + 1) + ' · ' + d.fmt.long(dt), t: pl.title || pl.name, w: pl.name + (pl.uf ? ' · ' + pl.uf : ''), cap: spot && spot.length <= 13 ? spot : pl.name, note: pl.note || '', dist: dist, of: (i + 1) + ' de ' + n };
  }

  function focus(el, d, i, instant) {
      var P = d.places, q = xy(P[i].lng, P[i].lat), map = el.querySelector('.x29-map');
      if (instant) map.classList.add('is-instant');
      map.style.transform = 'translate(50px,48px) scale(' + Z + ') translate(' + (-q[0]).toFixed(2) + 'px,' + (-q[1]).toFixed(2) + 'px)';
      var ps = el.querySelectorAll('.x29-pin');
      for (var j = 0; j < ps.length; j++) ps[j].classList.toggle('is-on', j === i);
      if (instant) { void map.getBoundingClientRect(); map.classList.remove('is-instant'); }
  }
  function fill(el, d, i) {
      var P = d.places, pl = P[i], c = card(d, pl, i, P.length), p = d.pics[photoKey(d, pl)];
      var q = function (s) { return el.querySelector(s); };
      q('.x29-n').textContent = c.n; q('.x29-t').textContent = c.t; q('.x29-w').textContent = c.w; q('.x29-note').textContent = c.note;
      q('.x29-dist').textContent = c.dist; q('.x29-of').textContent = c.of; q('.x29-pola figcaption').textContent = c.cap;
      var img = q('.x29-pola img');
      if (img && p && img.getAttribute('src') !== p.src) { img.src = p.src; img.alt = p.alt; img.style.objectPosition = p.focus; }
  }

  LCBook.define('p29', {
    title: 'Onde já fomos',
    paper: 'art',
    html: function (d) {
      var P = d.places, n = P.length, c = card(d, P[0], 0, n), pk = photoKey(d, P[0]);
      // pinos e caminho (coordenadas do mapa)
      var pins = '', route = '', prev = null;
      P.forEach(function (pl, i) {
        var q = xy(pl.lng, pl.lat);
        if (prev) {
          var mx = (prev[0] + q[0]) / 2, my = (prev[1] + q[1]) / 2, dx = q[0] - prev[0], dy = q[1] - prev[1], L = Math.sqrt(dx * dx + dy * dy) || 1, bend = Math.min(6, L * .28);
          route += '<path d="M' + prev[0].toFixed(2) + ' ' + prev[1].toFixed(2) + 'Q' + (mx - dy / L * bend).toFixed(2) + ' ' + (my + dx / L * bend).toFixed(2) + ' ' + q[0].toFixed(2) + ' ' + q[1].toFixed(2) + '"/>';
        }
        prev = q;
        pins += '<g class="x29-pin" transform="translate(' + q[0].toFixed(2) + ' ' + q[1].toFixed(2) + ')" data-i="' + i + '" role="button" tabindex="0" data-tap aria-label="Ir para ' + K.esc(pl.name) + ': ' + K.esc(pl.title) + '">' +
          '<g class="x29-pin-s"><g class="x29-pin-d" style="--d:' + (1600 + 120 * i) + 'ms">' +
            '<circle class="x29-pin-halo" r="3.6" cy="-5.1"/><circle class="x29-pin-hit" r="4.6" cy="-3"/>' +
            '<ellipse class="x29-pin-sh" rx="1.5" ry=".55" cy=".2"/>' +
            '<path class="x29-pin-b" d="M0 0C-.6-1.6-2.6-3.1-2.6-5.1a2.6 2.6 0 015.2 0C2.6-3.1.6-1.6 0 0z"/>' +
            '<circle class="x29-pin-c" r="1.05" cy="-5.1"/>' +
          '</g></g></g>';
      });
      // o mapa pintado é a costa do Brasil (Maranhão ao RS): só aparece se algum lugar cair nele
      var onMap = P.some(function (pl) { return pl.lng >= -55 && pl.lng <= -34 && pl.lat >= -31 && pl.lat <= -2; });
      var lbl = function (t, lng, lat, cls) { var q = xy(lng, lat); return '<text class="' + cls + '" x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '">' + t + '</text>'; };
      var grat = '';
      for (var g = -3; g <= 3; g++) grat += '<ellipse cx="50" cy="48" rx="' + Math.abs(g * 13).toFixed(1) + '" ry="40"/>';
      [-26, -13, 0, 13, 26].forEach(function (y) { var rx = Math.sqrt(1600 - y * y); grat += '<ellipse cx="50" cy="' + (48 + y) + '" rx="' + rx.toFixed(1) + '" ry="' + (rx * .12).toFixed(1) + '"/>'; });

      return '' +
        K.art(d.book.art.parque.replace('parque-noite.jpg', 'p29-ceu.jpg'), { kb: true, cls: 'x29-art' }) +
        '<div class="x29-glow" aria-hidden="true"></div>' +
        K.head({ eyebrow: n + (n === 1 ? ' lugar · ' : ' lugares · ') + d.fmt.nf(d.n.routeKm) + ' km de caminho', title: 'Onde já fomos', cls: 'x29-head' }).replace('</header>', K.hint('Toque num alfinete ou gire o globo', 2800) + '</header>') +

        // cartão do lugar
        '<div class="x29-card k-in" style="--d:420ms" aria-live="polite">' +
          K.tape({ x: '50%', y: '-1.8cqw', w: '16cqw', r: -3, color: 'gold' }) +
          '<figure class="x29-pola">' + K.photo(pk, { eager: true }) + '<figcaption>' + K.esc(P[0].name) + '</figcaption></figure>' +
          '<div class="x29-txt">' +
            '<p class="x29-n">' + c.n + '</p>' +
            '<h3 class="x29-t">' + K.esc(c.t) + '</h3>' +
            '<p class="x29-w">' + K.esc(c.w) + '</p>' +
            '<p class="x29-note">' + K.esc(c.note) + '</p>' +
          '</div>' +
          '<div class="x29-foot">' +
            '<span class="x29-dist k-hand">' + c.dist + '</span>' +
            '<span class="x29-nav"><button class="x29-prev" aria-label="Lugar anterior"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5L4 6l3.5 3.5"/></svg></button>' +
            '<b class="x29-of">' + c.of + '</b>' +
            '<button class="x29-next" aria-label="Próximo lugar"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg></button></span>' +
          '</div>' +
        '</div>' +

        // o globo
        '<div class="x29-globe">' +
          '<svg class="x29-svg" viewBox="0 0 100 112" aria-hidden="false">' +
            '<ellipse class="x29-cast" cx="50" cy="106" rx="24" ry="3.2"/>' +
            '<path class="x29-stand" fill="' + GOLD + '" d="M46.5 91.5h7l1.4 6.5h-9.8zM38 103.6c0-3.6 5.4-5.8 12-5.8s12 2.2 12 5.8c0 1.4-5.4 2.6-12 2.6s-12-1.2-12-2.6z"/>' +
            '<path class="x29-stand-l" d="M40 103.2c2.6-2 6-2.8 10-2.8s7.4.8 10 2.8"/>' +
            '<g clip-path="' + CLIP + '">' +
              '<circle cx="50" cy="48" r="40" fill="' + SEA + '"/>' +
              '<g class="x29-waves">' + [14, 26, 38, 58, 70, 82].map(function (y, j) { return '<path d="M' + (8 + j * 5) + ' ' + y + 'q3 -1.4 6 0t6 0"/>'; }).join('') + '</g>' +
              '<g class="x29-map">' +
                (onMap ?
                '<polygon class="x29-land" points="' + pts(COAST).join(' ') + '"/>' +
                '<polygon class="x29-land" points="' + pts(ITAPARICA).join(' ') + '"/>' +
                '<polyline class="x29-coast" points="' + pts(COAST.slice(0, -2)).join(' ') + '"/>' +
                '<polyline class="x29-river" points="' + pts(RIVER).join(' ') + '"/>' +
                lbl('BAHIA', -40.3, -14.2, 'x29-l x29-l--st') + lbl('MINAS', -44.6, -18.2, 'x29-l x29-l--st') + lbl('SÃO PAULO', -48.4, -22.6, 'x29-l x29-l--st') + lbl('RIO', -42.6, -22.0, 'x29-l x29-l--st') +
                lbl('Oceano Atlântico', -37.2, -17.2, 'x29-l x29-l--sea') : '') +
                '<g class="x29-route k-draw">' + route + '</g>' +
                pins +
              '</g>' +
              '<g class="x29-grat">' + grat + '</g>' +
              '<circle cx="50" cy="48" r="40" fill="' + SHADE + '" pointer-events="none"/>' +
            '</g>' +
            '<circle class="x29-spin" cx="50" cy="48" r="40" role="button" tabindex="0" data-tap aria-label="Girar o globo até o próximo lugar"/>' +
            '<circle class="x29-ring" cx="50" cy="48" r="43.6" stroke="' + GOLD + '"/>' +
            '<g class="x29-ticks">' + Array.apply(null, Array(24)).map(function (_, j) { var a = j * 15 * Math.PI / 180, r1 = 42.4, r2 = j % 6 ? 43.4 : 44.8; return '<line x1="' + (50 + Math.cos(a) * r1).toFixed(2) + '" y1="' + (48 + Math.sin(a) * r1).toFixed(2) + '" x2="' + (50 + Math.cos(a) * r2).toFixed(2) + '" y2="' + (48 + Math.sin(a) * r2).toFixed(2) + '"/>'; }).join('') + '</g>' +
            '<circle cx="50" cy="3.6" r="1.7" fill="' + GOLD + '"/><circle cx="50" cy="92.4" r="1.7" fill="' + GOLD + '"/>' +
            '<g class="x29-glints"><use href="#k-spark" x="13" y="20" width="5" height="5"/><use href="#k-spark" x="82" y="64" width="4" height="4"/><use href="#k-spark" x="70" y="6" width="3.4" height="3.4"/></g>' +
          '</svg>' +
        '</div>' +
        '<div class="x29-wisp x29-wisp--a" aria-hidden="true"></div><div class="x29-wisp x29-wisp--b" aria-hidden="true"></div>';
    },
    init: function (el, ctx) {
      var d = ctx.d;
      if (ctx.reduced) el.classList.add('x29-red');
      K.draw(el.querySelector('.x29-route'), { start: 1200, stagger: 330, min: 200, max: 360 });
      var idx = ctx.store.idx | 0;
      el._x29 = { idx: idx };
      focus(el, d, idx, true);
      fill(el, d, idx);
    },
    enter: function (el, ctx) {
      var d = ctx.d, P = d.places, n = P.length, st = el._x29, cardEl = el.querySelector('.x29-card'), busy = 0;
      var map = el.querySelector('.x29-map');
      // entrada: o globo "gira" do oceano até o lugar
      if (!ctx.reduced) {
        var q = xy(P[st.idx].lng, P[st.idx].lat);
        map.classList.add('is-instant');
        map.style.transform = 'translate(50px,48px) scale(1.5) translate(' + (-q[0] - 70).toFixed(2) + 'px,' + (-q[1] + 8).toFixed(2) + 'px)';
        void map.getBoundingClientRect();
        map.classList.remove('is-instant'); map.classList.add('is-intro');
        ctx.later(function () { focus(el, d, st.idx); }, 60);
        ctx.later(function () { map.classList.remove('is-intro'); }, 1500);
        ctx.later(function () { el.classList.add('x29-dot'); }, 2900);
      } else el.classList.add('x29-dot');

      function go(i, how) {
        i = (i + n) % n;
        if (i === st.idx && how !== 'spin') { pulse(i); return; }
        st.idx = i; ctx.store.idx = i;
        ctx.sfx(how === 'pin' ? 'tap' : 'whoosh');
        focus(el, d, i);
        cardEl.classList.add('is-out');
        var my = ++busy;
        ctx.later(function () { if (my !== busy) return; fill(el, d, i); cardEl.classList.remove('is-out'); ctx.sfx('paper'); }, ctx.reduced ? 0 : 260);
        ctx.later(function () { pulse(i); }, ctx.reduced ? 0 : 900);
      }
      function pulse(i) {
        var pin = el.querySelectorAll('.x29-pin')[i]; if (!pin) return;
        pin.classList.remove('is-ping'); void pin.getBoundingClientRect(); pin.classList.add('is-ping');
        var g = el.querySelector('.x29-globe'), p = K.pos(g, el);
        K.burst(el, p.cx, p.y + p.h * .41, { n: 8, spread: el.offsetWidth * .1, size: 2.6, ctx: ctx });
      }
      ctx.on(el, 'click', function (e) {
        var t = e.target, pin = t.closest && t.closest('.x29-pin');
        // o círculo de girar fica por cima do mapa: um alfinete debaixo do dedo ganha do giro
        if (!pin && e.clientX && t.closest('.x29-spin') && document.elementsFromPoint) {
          var under = document.elementsFromPoint(e.clientX, e.clientY);
          for (var j = 0; j < under.length && !pin; j++) pin = under[j].closest && under[j].closest('.x29-pin');
          if (pin && !el.contains(pin)) pin = null;
        }
        if (pin) { e.stopPropagation(); go(+pin.getAttribute('data-i'), 'pin'); return; }
        if (t.closest('.x29-spin')) { go(st.idx + 1, 'spin'); return; }
        if (t.closest('.x29-prev')) { go(st.idx - 1, 'nav'); return; }
        if (t.closest('.x29-next')) { go(st.idx + 1, 'nav'); }
      });
      ctx.on(el, 'keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var t = e.target;
        if (t.classList && (t.classList.contains('x29-pin') || t.classList.contains('x29-spin'))) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
      });
    },
    leave: function (el, ctx) {
      el.classList.remove('x29-dot');
      if (el._x29) { focus(el, ctx.d, el._x29.idx, true); fill(el, ctx.d, el._x29.idx); }
      var m = el.querySelector('.x29-map'); if (m) m.classList.remove('is-intro');
      var c = el.querySelector('.x29-card'); if (c) c.classList.remove('is-out');
    }
  });
})();
