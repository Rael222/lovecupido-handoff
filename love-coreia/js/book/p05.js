/* p05 · Cap. III "Lá em cima, no nosso dia" — o céu de Salvador em 14/03/2023 às 21h30 num planisfério.
   As posições vêm do cálculo real (alt/az para −13,01° −38,49°, TSL ≈ 9h25): Leão no alto, Cruzeiro do Sul a sudeste,
   Órion, Cão Maior, Gêmeos e Touro a oeste; cada constelação foi ampliada em volta do próprio centro para dar pra ler.
   Toque numa constelação: as linhas se desenham, o nome e uma lembrança aparecem. As seis → passa uma estrela cadente.
   Guarda `found[]`. Um SVG só (≈ 150 nós). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // gerado por scratchpad/book/g1/sky.py (posições no viewBox 200×200, centro = zênite, borda = horizonte, norte em cima, leste à esquerda)
  var SKY = {"leao":{"s":[[93.1,75.8,1.4],[88.2,61.5,2.0],[47.1,72.4,2.1],[63.9,60.4,2.6],[63.1,70.1,3.3],[89.9,54.9,3.4],[100.7,50.1,3.9],[93.7,67.0,3.5]],"p":"M93.1 75.8L93.7 67M93.7 67L88.2 61.5M88.2 61.5L89.9 54.9M89.9 54.9L100.7 50.1M88.2 61.5L63.9 60.4M63.9 60.4L47.1 72.4M47.1 72.4L63.1 70.1M63.1 70.1L93.1 75.8M63.9 60.4L63.1 70.1","c":[80,64],"r":33.8},"gemeos":{"s":[[113.1,36.4,1.6],[109.5,43.8,1.1],[142.2,66.6,1.9],[146.5,49.1,3.0],[122.0,55.2,3.5],[147.3,54.5,2.9],[129.4,58.1,3.8]],"p":"M113.1 36.4L109.5 43.8M113.1 36.4L146.5 49.1M146.5 49.1L147.3 54.5M109.5 43.8L122 55.2M122 55.2L129.4 58.1M129.4 58.1L142.2 66.6","c":[130,52],"r":25.9},"touro":{"s":[[169.4,93.3,0.85],[144.4,68.2,1.65],[143.2,82.8,3.0],[171.5,87.6,3.5],[176.2,95.7,3.6],[185.2,76.0,2.9]],"p":"M144.4 68.2L171.5 87.6M171.5 87.6L176.2 95.7M176.2 95.7L169.4 93.3M169.4 93.3L143.2 82.8","c":[165,84],"r":28.0},"orion":{"s":[[138.4,105.7,0.5],[152.1,109.7,1.6],[143.9,126.4,1.8],[146.2,125.2,1.7],[148.3,123.7,2.2],[138.6,141.9,2.1],[153.6,142.5,0.1],[147.5,101.3,3.4]],"p":"M147.5 101.3L138.4 105.7M147.5 101.3L152.1 109.7M138.4 105.7L143.9 126.4M152.1 109.7L148.3 123.7M143.9 126.4L146.2 125.2M146.2 125.2L148.3 123.7M143.9 126.4L138.6 141.9M148.3 123.7L153.6 142.5","c":[146,122],"r":27.6},"caomaior":{"s":[[111.2,105.9,-1.4],[120.3,110.3,2.0],[97.7,122.5,1.8],[100.4,128.2,1.5],[90.3,126.8,2.4],[103.6,102.5,4.1]],"p":"M120.3 110.3L111.2 105.9M111.2 105.9L103.6 102.5M111.2 105.9L97.7 122.5M97.7 122.5L100.4 128.2M97.7 122.5L90.3 126.8","c":[104,116],"r":22.0},"cruzeiro":{"s":[[71.5,155.2,0.8],[56.2,149.4,1.3],[57.2,138.2,1.6],[67.1,140.2,2.8],[67.7,146.3,3.6]],"p":"M57.2 138.2L71.5 155.2M56.2 149.4L67.1 140.2","c":[64,146],"r":15.5}};
var BG = [[28.0,95.0,1],[42.5,116.2,1],[58.7,39.6,2],[121.6,171.3,1],[172.7,140.9,3],[157.7,39.0,1],[32.0,99.1,2],[110.0,85.1,3],[44.0,132.5,2],[40.7,121.3,1],[56.1,168.7,2],[134.3,25.0,2],[88.6,37.2,2],[102.8,168.6,3],[129.9,150.5,1],[110.9,18.0,3],[99.1,180.5,2],[44.1,146.9,1],[82.2,120.7,2],[129.9,163.5,1],[143.4,144.3,1],[107.2,84.9,1],[86.6,170.3,3],[59.7,32.9,3],[129.7,102.4,3],[137.4,143.5,2],[168.0,118.4,3],[141.5,86.8,1],[116.9,159.3,2],[125.4,145.5,1],[84.7,36.1,2],[111.5,87.4,1],[177.8,128.8,2],[44.5,66.2,2],[158.5,154.5,1],[86.4,30.5,1],[122.8,152.6,3],[110.1,164.8,2],[171.8,141.2,1],[87.7,31.5,1],[50.1,155.0,2],[115.1,175.7,3],[167.3,142.8,1],[154.9,57.2,2],[113.7,131.4,1],[36.8,87.8,2],[35.0,50.2,2],[77.0,28.3,2],[90.7,36.2,2],[114.0,178.5,1],[42.1,39.4,1],[118.8,173.6,2],[108.1,172.6,2],[49.7,69.1,2],[121.4,110.9,1],[90.6,93.8,1],[124.3,136.2,1],[54.5,79.1,2],[87.7,127.7,1],[35.1,52.4,2],[85.8,133.5,3],[168.5,137.1,1]];
  var ORDER = ['leao', 'gemeos', 'touro', 'orion', 'caomaior', 'cruzeiro'];
  var INFO = {
    leao: ['Leão', 'Bem em cima da gente, enquanto você pedia desculpa pelo tênis.', 0, -1],
    gemeos: ['Gêmeos', 'Castor e Pólux, sempre lado a lado. Conheço uma dupla assim.', 0, -1],
    touro: ['Touro', 'Já descendo pro mar, igual a gente saindo da festa sem querer ir.', 0, 1],
    orion: ['Órion', 'As Três Marias no cinto. Toda vez que eu vejo, lembro daquela noite.', 0, 1],
    caomaior: ['Cão Maior', 'Com Sírius, a mais brilhante do céu. Você jurou que era um avião.', -4, 1],
    cruzeiro: ['Cruzeiro do Sul', 'Você me mostrou na volta da festa. Eu fingi que já sabia.', 0, 1]
  };
  var INTRO = ['14 · 03 · 2023 · 21h30', 'Seis constelações estavam acesas em cima da gente.'];
  var RING = 'SALVADOR · BAHIA · −13,01° · −38,49° · 14 DE MARÇO DE 2023 · 21H30 · ';
  var DISC = K.def('p05-disc', '<radialGradient id="p05-disc" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#2B2352" stop-opacity=".78"/><stop offset=".75" stop-color="#191435" stop-opacity=".86"/><stop offset="1" stop-color="#0F0B22" stop-opacity=".92"/></radialGradient>');
  K.def('p05-ring', '<path id="p05-ring" d="M100 100m-94 0a94 94 0 1 1 188 0a94 94 0 1 1-188 0"/>');

  var rad = function (m) { return Math.max(.75, 3 - m * .62).toFixed(2); };
  function count(n) { return n + ' de 6 encontradas'; }

  LCBook.define('p05', {
    title: 'Lá em cima, no nosso dia',
    paper: 'art',
    html: function (d) {
      var bg = BG.map(function (s, j) {
        return '<circle class="x5-st' + (j % 3 === 0 ? ' x5-tw' : '') + '" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (s[2] * .42 + .2).toFixed(2) + '" style="--d:' + (500 + (j * 97) % 1100) + 'ms;--tw:' + (2.4 + (j % 5) * .4).toFixed(1) + 's"/>';
      }).join('');
      var cons = ORDER.map(function (k) {
        var c = SKY[k], I = INFO[k], ly = I[3] < 0 ? Math.min.apply(null, c.s.map(function (s) { return s[1]; })) - 5 : Math.max.apply(null, c.s.map(function (s) { return s[1]; })) + 9;
        var st = c.s.map(function (s) {
          var halo = s[2] < 1 ? '<circle class="x5-halo" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (rad(s[2]) * 2.6).toFixed(1) + '"/>' : '';
          return halo + '<circle class="x5-cs" cx="' + s[0] + '" cy="' + s[1] + '" r="' + rad(s[2]) + '" style="--d:' + (s[2] < 1.5 ? 100 : s[2] < 2.5 ? 350 : 650) + 'ms"/>';
        }).join('');
        return '<g class="x5-c" data-k="' + k + '" data-tap role="button" tabindex="0" aria-label="Mostrar a constelação ' + I[0] + '">' +
          '<circle class="x5-hit" cx="' + c.c[0] + '" cy="' + c.c[1] + '" r="' + Math.max(16, c.r) + '"/>' +
          '<path class="x5-ln" pathLength="1" d="' + c.p + '"/>' + st +
          '<text class="x5-lb" x="' + (c.c[0] + I[2]) + '" y="' + ly.toFixed(1) + '" text-anchor="middle">' + I[0] + '</text></g>';
      }).join('');
      return '' +
        K.art(d.book.art.ceu, { kb: true }) +
        '<div class="x5-dim" aria-hidden="true"></div>' +
        K.head({ eyebrow: 'Capítulo III', title: 'Lá em cima, no nosso dia', sub: 'Salvador, ' + d.fmt.long(d.start) + ', 21h30', cls: 'x5-head', d0: 80 }) +
        '<div class="x5-map">' +
          '<svg viewBox="0 0 200 200" aria-label="Mapa do céu de Salvador em ' + d.fmt.long(d.start) + '">' +
            '<g class="x5-ring">' +
              '<circle cx="100" cy="100" r="99" class="x5-r1"/><circle cx="100" cy="100" r="89.5" fill="' + DISC + '" class="x5-r2"/>' +
              '<path class="x5-tk" d="' + ticks() + '"/>' +
              '<text class="x5-rt"><textPath href="#p05-ring" startOffset="0" textLength="586" lengthAdjust="spacing">' + RING + RING + '</textPath></text>' +
            '</g>' +
            '<g class="x5-grid"><circle cx="100" cy="100" r="57.3"/><circle cx="100" cy="100" r="28.7"/><path d="M100 12V188M12 100H188"/></g>' +
            '<g class="x5-card"><text x="100" y="20.5">N</text><text x="100" y="185">S</text><text x="17" y="102.6">L</text><text x="183" y="102.6">O</text></g>' +
            '<g class="x5-bg">' + bg + '</g>' + cons +
          '</svg>' +
        '</div>' +
        '<i class="x5-meteor" aria-hidden="true"></i>' +
        '<div class="x5-cart k-in" style="--d:1700ms" aria-live="polite"><b class="x5-nm">' + INTRO[0] + '</b><p class="x5-tx">' + INTRO[1] + '</p><span class="x5-n">' + count(0) + '</span></div>' +
        '<div class="x5-hint">' + K.hint('Toque numa constelação para saber o nome', 2400) + '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x5-rm');
      var f = ctx.store.found || [];
      f.forEach(function (k) { var g = el.querySelector('.x5-c[data-k="' + k + '"]'); if (g) g.classList.add('is-found'); });
      el.querySelector('.x5-n').textContent = count(f.length);
      if (f.length === 6) { el.querySelector('.x5-nm').textContent = 'Todas as seis'; el.querySelector('.x5-tx').textContent = ctx.d.cosmos.line; }
    },
    enter: function (el, ctx) {
      var cart = el.querySelector('.x5-cart'), nm = el.querySelector('.x5-nm'), tx = el.querySelector('.x5-tx'), n = el.querySelector('.x5-n');
      var meteor = el.querySelector('.x5-meteor');
      var replay = function (node, c) { node.classList.remove(c); void node.offsetWidth; node.classList.add(c); };
      function pick(g) {
        var k = g.getAttribute('data-k'), I = INFO[k], f = ctx.store.found = ctx.store.found || [];
        var first = f.indexOf(k) < 0;
        if (first) f.push(k);
        el.querySelectorAll('.x5-c.is-on').forEach(function (o) { o.classList.remove('is-on'); });
        g.classList.add('is-found', 'is-on');
        nm.textContent = I[0]; tx.textContent = I[1]; n.textContent = count(f.length);
        replay(cart, 'is-new');
        ctx.sfx('sparkle');
        var q = K.pos(el.querySelector('.x5-map'), el), w = q.w / 200, c = SKY[k].c;
        K.burst(el, q.x + c[0] * w, q.y + c[1] * w, { n: 7, kind: 'star', color: '#FFE9B8', size: 2.4, spread: q.w * .12, ctx: ctx });
        if (first && f.length === 6) {
          ctx.later(function () {
            replay(meteor, 'is-on'); ctx.sfx('whoosh');
            ctx.later(function () {
              nm.textContent = 'Todas as seis'; tx.textContent = ctx.d.cosmos.line; replay(cart, 'is-new'); ctx.sfx('success');
            }, ctx.reduced ? 0 : 900);
          }, ctx.reduced ? 0 : 1400);
        }
      }
      ctx.on(el, 'click', function (e) { var g = e.target.closest && e.target.closest('.x5-c'); if (g && el.contains(g)) pick(g); });
      ctx.on(el, 'keydown', function (e) {
        var g = e.target.closest && e.target.closest('.x5-c');
        if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g); }
      });
    },
    leave: function (el) {
      el.querySelector('.x5-meteor').classList.remove('is-on');
      el.querySelector('.x5-cart').classList.remove('is-new');
    }
  });

  function ticks() {
    var s = '';
    for (var a = 0; a < 360; a += 5) {
      var r = a % 30 === 0 ? 84.5 : a % 10 === 0 ? 86.5 : 87.6, t = a * Math.PI / 180;
      s += 'M' + (100 + 89.5 * Math.sin(t)).toFixed(1) + ' ' + (100 - 89.5 * Math.cos(t)).toFixed(1) + 'L' + (100 + r * Math.sin(t)).toFixed(1) + ' ' + (100 - r * Math.cos(t)).toFixed(1);
    }
    return s;
  }
})();
