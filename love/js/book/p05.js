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

  /* Presente de cliente: o céu é calculado aqui para a cidade, a data e a hora do primeiro encontro
     (tempo sidéreo local de LCGiftDerive via adaptador: d.n.starMap.lstDeg). Catálogo: AR (h), Dec (°), magnitude + traços.
     Escolhe até seis constelações bem acima do horizonte, sem encavalar, e amplia cada uma em volta do próprio centro. */
  var CAT = {
    leao: [[[10.139, 11.967, 1.4], [10.333, 19.842, 2.0], [11.818, 14.572, 2.1], [11.235, 20.524, 2.6], [11.237, 15.43, 3.3], [10.278, 23.417, 3.4], [9.879, 26.007, 3.9], [10.122, 16.763, 3.5]], [[0, 7], [7, 1], [1, 5], [5, 6], [1, 3], [3, 2], [2, 4], [4, 0], [3, 4]]],
    gemeos: [[[7.577, 31.888, 1.6], [7.755, 28.026, 1.1], [6.629, 16.399, 1.9], [6.383, 25.131, 3.0], [7.335, 21.982, 3.5], [6.383, 22.514, 2.9], [7.068, 20.57, 3.8]], [[0, 1], [0, 3], [3, 5], [1, 4], [4, 6], [6, 2]]],
    touro: [[[4.599, 16.509, .85], [5.438, 28.608, 1.65], [5.627, 21.143, 3.0], [4.477, 19.18, 3.5], [4.33, 15.63, 3.6], [3.791, 24.105, 2.9]], [[1, 3], [3, 4], [4, 0], [0, 2]]],
    orion: [[[5.919, 7.407, .5], [5.418, 6.35, 1.6], [5.679, -1.943, 1.8], [5.603, -1.202, 1.7], [5.533, -.299, 2.2], [5.796, -9.67, 2.1], [5.242, -8.2, .1], [5.585, 9.93, 3.4]], [[7, 0], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]]],
    caomaior: [[[6.752, -16.716, -1.4], [6.378, -17.956, 2.0], [7.14, -26.393, 1.8], [6.977, -28.972, 1.5], [7.402, -29.303, 2.4], [7.062, -15.633, 4.1]], [[1, 0], [0, 5], [0, 2], [2, 3], [2, 4]]],
    cruzeiro: [[[12.443, -63.099, .8], [12.795, -59.689, 1.3], [12.519, -57.113, 1.6], [12.252, -58.749, 2.8], [12.356, -60.401, 3.6]], [[2, 0], [1, 3]]],
    escorpiao: [[[16.490, -26.432, 1.0], [16.006, -22.622, 2.3], [16.091, -19.806, 2.6], [15.981, -26.114, 2.9], [16.353, -25.593, 2.9], [16.598, -28.216, 2.8], [16.836, -34.293, 2.3], [16.864, -38.047, 3.0], [17.203, -43.239, 3.3], [17.622, -42.998, 1.9], [17.708, -39.030, 2.4], [17.560, -37.104, 1.6]], [[2, 1], [1, 3], [1, 4], [4, 0], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11]]],
    sagitario: [[[18.403, -34.385, 1.8], [18.921, -26.297, 2.0], [19.043, -29.880, 2.6], [18.350, -29.828, 2.7], [18.466, -25.422, 2.8], [18.097, -30.424, 3.0], [18.761, -26.991, 3.2], [19.116, -27.671, 3.3]], [[5, 3], [3, 0], [0, 5], [3, 4], [4, 6], [6, 3], [6, 1], [1, 7], [7, 2], [2, 6], [2, 0]]],
    cisne: [[[20.690, 45.280, 1.25], [20.370, 40.257, 2.2], [20.770, 33.970, 2.5], [19.750, 45.131, 2.9], [19.512, 27.960, 3.1]], [[0, 1], [1, 4], [3, 1], [1, 2]]],
    lira: [[[18.616, 38.784, .03], [18.835, 33.363, 3.5], [18.982, 32.690, 3.25], [18.746, 37.605, 4.3], [18.908, 36.899, 4.3]], [[0, 3], [3, 1], [1, 2], [2, 4], [4, 3]]],
    aguia: [[[19.846, 8.868, .77], [19.771, 10.613, 2.7], [19.922, 6.407, 3.7], [19.090, 13.863, 3.0], [19.425, 3.115, 3.4], [20.188, -.821, 3.2], [19.104, -4.882, 3.4]], [[1, 0], [0, 2], [1, 3], [0, 4], [4, 6], [2, 5]]],
    ursamaior: [[[11.062, 61.751, 1.8], [11.031, 56.382, 2.4], [11.897, 53.695, 2.4], [12.257, 57.033, 3.3], [12.900, 55.960, 1.8], [13.399, 54.925, 2.2], [13.792, 49.313, 1.9]], [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]],
    cassiopeia: [[[.675, 56.537, 2.2], [.153, 59.150, 2.3], [.945, 60.717, 2.5], [1.430, 60.235, 2.7], [1.907, 63.670, 3.4]], [[1, 0], [0, 2], [2, 3], [3, 4]]],
    pegaso: [[[23.079, 15.205, 2.5], [23.063, 28.083, 2.4], [.220, 15.184, 2.8], [.140, 29.091, 2.1], [21.736, 9.875, 2.4], [22.691, 10.831, 3.4]], [[0, 1], [1, 3], [3, 2], [2, 0], [0, 5], [5, 4]]],
    boieiro: [[[14.261, 19.182, -.05], [14.750, 27.074, 2.4], [13.911, 18.398, 2.7], [14.535, 38.308, 3.0], [15.032, 40.390, 3.5], [15.258, 33.315, 3.5], [14.531, 30.371, 3.6]], [[0, 1], [1, 5], [5, 4], [4, 3], [3, 6], [6, 0], [0, 2]]],
    centauro: [[[14.660, -60.835, -.27], [14.064, -60.373, .6], [14.111, -36.370, 2.1], [13.665, -53.466, 2.3], [14.592, -42.158, 2.3], [13.926, -47.288, 2.5], [12.692, -48.960, 2.2], [12.139, -50.722, 2.6]], [[0, 1], [1, 3], [3, 5], [5, 4], [5, 2], [3, 6], [6, 7]]],
    quilha: [[[6.399, -52.696, -.74], [8.375, -59.510, 1.86], [9.220, -69.717, 1.7], [9.285, -59.275, 2.2]], [[0, 1], [1, 3], [3, 2]]],
    aries: [[[2.120, 23.462, 2.0], [1.911, 20.808, 2.6], [1.892, 19.294, 3.9], [2.833, 27.260, 3.6]], [[3, 0], [0, 1], [1, 2]]],
    grou: [[[22.137, -46.961, 1.7], [22.711, -46.885, 2.1], [21.899, -37.365, 3.0], [22.488, -43.495, 4.0]], [[2, 3], [3, 1], [0, 3]]]
  };
  var NAMES = {
    leao: ['Leão', 'Lá no alto, de juba e tudo, olhando a gente.'],
    gemeos: ['Gêmeos', 'Castor e Pólux, sempre lado a lado. Conheço uma dupla assim.'],
    touro: ['Touro', 'Com Aldebaran, o olho vermelho que piscava pra nós.'],
    orion: ['Órion', 'As Três Marias no cinto. Toda vez que eu vejo, lembro daquela noite.'],
    caomaior: ['Cão Maior', 'Com Sírius, a estrela mais brilhante do céu.'],
    cruzeiro: ['Cruzeiro do Sul', 'Apontando o sul, como quem mostra o caminho de casa.'],
    escorpiao: ['Escorpião', 'Antares, vermelhinha, bem no coração dele.'],
    sagitario: ['Sagitário', 'Parece um bule de chá. Juro que parece.'],
    cisne: ['Cisne', 'Voando pela Via Láctea, de asas abertas.'],
    lira: ['Lira', 'Com Vega, uma das mais brilhantes. Tinha música no céu.'],
    aguia: ['Águia', 'Altair, brilhando firme, como quem fica.'],
    ursamaior: ['Ursa Maior', 'A grande concha. Dava pra pegar um pouco de céu.'],
    cassiopeia: ['Cassiopeia', 'Um W no céu, desenhado só pra gente achar.'],
    pegaso: ['Pégaso', 'Um quadrado enorme. Cabia a gente inteirinho ali.'],
    boieiro: ['Boieiro', 'Com Arcturo, laranja e quente como aquela noite.'],
    centauro: ['Centauro', 'Com Alfa Centauri, a vizinha mais perto do Sol.'],
    quilha: ['Quilha', 'Com Canopo, a segunda estrela mais brilhante do céu.'],
    aries: ['Áries', 'Pequenininha, mas estava lá, no nosso dia.'],
    grou: ['Grou', 'Uma ave de pescoço comprido, espiando a gente.']
  };
  var WORD = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis'];
  var D2R = Math.PI / 180;
  function project(ra, dec, lst, lat) {
    var H = (lst - ra * 15) * D2R, d = dec * D2R, la = lat * D2R;
    var alt = Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(H));
    var az = Math.atan2(-Math.sin(H) * Math.cos(d), Math.cos(la) * Math.sin(d) - Math.sin(la) * Math.cos(d) * Math.cos(H));
    var r = (90 - alt / D2R) / 90 * 86;
    return [100 - r * Math.sin(az), 100 - r * Math.cos(az), alt / D2R];
  }
  var f1 = function (v) { return Math.round(v * 10) / 10; };
  function skyFor(lst, lat) {
    var cand = [];
    Object.keys(CAT).forEach(function (k) {
      var C = CAT[k], P = C[0].map(function (s) { return project(s[0], s[1], lst, lat); });
      var minAlt = Math.min.apply(null, P.map(function (q) { return q[2]; }));
      var mean = P.reduce(function (a, q) { return a + q[2]; }, 0) / P.length;
      var bright = Math.min.apply(null, C[0].map(function (s) { return s[2]; }));
      cand.push({ k: k, P: P, min: minAlt, score: mean + (2 - bright) * 6 });
    });
    cand.sort(function (a, b) { return b.score - a.score; });
    // 1) escolhe no tamanho real (sem encavalar); 2) amplia cada uma o quanto der (até 1,9×) sem encostar nas outras nem sair do disco
    var out = [], pass = [8, 2], gap = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y) - (a.r + b.r) * .95 - 4; };
    for (var t = 0; t < pass.length && out.length < 3; t++) {
      cand.forEach(function (c) {
        if (out.length >= 6 || c.min < pass[t] || out.some(function (o) { return o.k === c.k; })) return;
        var gx = 0, gy = 0; c.P.forEach(function (q) { gx += q[0]; gy += q[1]; }); gx /= c.P.length; gy /= c.P.length;
        var r0 = Math.max(4, Math.max.apply(null, c.P.map(function (q) { return Math.hypot(q[0] - gx, q[1] - gy); })));
        var o = { k: c.k, P: c.P, gx: gx, gy: gy, r0: r0, x: gx, y: gy, r: Math.max(8, r0) };
        if (out.some(function (p) { return gap(p, o) < 0; })) return;
        out.push(o);
      });
    }
    var fit = function (o) {   // traz para dentro do disco
      o.x = o.gx; o.y = o.gy;
      var dc = Math.hypot(o.x - 100, o.y - 100);
      if (dc + o.r > 84) { var sh = (dc + o.r - 84) / (dc || 1); o.x -= (o.x - 100) * sh; o.y -= (o.y - 100) * sh; }
    };
    out.forEach(function (o) { o.r = Math.min(28, Math.max(10, o.r0 * 1.9)); fit(o); });
    for (var it = 0; it < 24; it++) {
      var moved = false;
      for (var a = 0; a < out.length; a++) for (var b = a + 1; b < out.length; b++) {
        if (gap(out[a], out[b]) >= 0) continue;
        var big = out[a].r / out[a].r0 >= out[b].r / out[b].r0 ? out[a] : out[b];
        var lo = Math.max(8, big.r0 * .8);
        if (big.r > lo) { big.r = Math.max(lo, big.r * .9); fit(big); moved = true; }
      }
      if (!moved) break;
    }
    out = out.map(function (o) {
      var f = o.r / o.r0;
      var S = o.P.map(function (q, j) { return [f1(o.x + (q[0] - o.gx) * f), f1(o.y + (q[1] - o.gy) * f), CAT[o.k][0][j][2]]; });
      var path = CAT[o.k][1].map(function (e) { return 'M' + S[e[0]][0] + ' ' + S[e[0]][1] + 'L' + S[e[1]][0] + ' ' + S[e[1]][1]; }).join('');
      return { k: o.k, s: S, p: path, c: [f1(o.x), f1(o.y)], r: f1(o.r) };
    });
    var sky = {}, order = [], info = {};
    out.forEach(function (o) { sky[o.k] = o; order.push(o.k); info[o.k] = [NAMES[o.k][0], NAMES[o.k][1], 0, o.c[1] < 70 ? -1 : 1]; });
    return { SKY: sky, ORDER: order, INFO: info };
  }
  var dec2 = function (v) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ','); };
  function customSky(d) {
    var B = d.book, sm = d.n && d.n.starMap, t = (d.dayOne && d.dayOne.time) || '';
    var st = d.start, two = function (v) { return ('0' + v).slice(-2); };
    var g = skyFor(sm ? sm.lstDeg : 0, B.city.lat);
    var n = g.ORDER.length, night = !sm || sm.night !== false;
    var city = B.city.name || '';
    g.TOTAL = n;
    g.INTRO = [two(st.getDate()) + ' · ' + two(st.getMonth() + 1) + ' · ' + st.getFullYear() + (t ? ' · ' + t : ''),
      n ? (night ? WORD[n].charAt(0).toUpperCase() + WORD[n].slice(1) + (n === 1 ? ' constelação estava acesa' : ' constelações estavam acesas') + ' em cima da gente.'
        : 'Era dia, mas ' + (n === 1 ? 'ela estava lá' : 'elas estavam lá') + ' em cima da gente.') : 'O céu estava lá, mesmo sem a gente ver.'];
    var ring = [city, B.city.region, dec2(B.city.lat) + '°', dec2(B.city.lng) + '°', d.fmt.long(st), t].filter(Boolean).join(' · ').toUpperCase() + ' · ';
    g.RING = ring.length <= 66 ? ring + ring : ring;
    g.SUB = [city, d.fmt.long(st), t].filter(Boolean).join(', ');
    g.CITY = city;
    return g;
  }
  var DISC = K.def('p05-disc', '<radialGradient id="p05-disc" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#2B2352" stop-opacity=".78"/><stop offset=".75" stop-color="#191435" stop-opacity=".86"/><stop offset="1" stop-color="#0F0B22" stop-opacity=".92"/></radialGradient>');
  K.def('p05-ring', '<path id="p05-ring" d="M100 100m-94 0a94 94 0 1 1 188 0a94 94 0 1 1-188 0"/>');

  var rad = function (m) { return Math.max(.75, 3 - m * .62).toFixed(2); };
  var DEMO = { SKY: SKY, ORDER: ORDER, INFO: INFO, TOTAL: 6, INTRO: INTRO, RING: RING + RING, SUB: null, CITY: 'Salvador' }, CUR = DEMO;
  function count(n) { return n + ' de ' + CUR.TOTAL + ' encontradas'; }
  function allLabel() { return CUR.TOTAL === 6 ? 'Todas as seis' : CUR.TOTAL === 1 ? 'Achou!' : 'Todas as ' + WORD[CUR.TOTAL]; }

  LCBook.define('p05', {
    title: 'Lá em cima, no nosso dia',
    paper: 'art',
    html: function (d, ctx) {
      CUR = d.book && d.book.custom ? customSky(d) : DEMO;
      var Sk = CUR.SKY, In = CUR.INFO, Intro = CUR.INTRO;
      var bg = BG.map(function (s, j) {
        return '<circle class="x5-st' + (j % 3 === 0 ? ' x5-tw' : '') + '" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (s[2] * .42 + .2).toFixed(2) + '" style="--d:' + (500 + (j * 97) % 1100) + 'ms;--tw:' + (2.4 + (j % 5) * .4).toFixed(1) + 's"/>';
      }).join('');
      var cons = CUR.ORDER.map(function (k) {
        var c = Sk[k], I = In[k], ly = I[3] < 0 ? Math.min.apply(null, c.s.map(function (s) { return s[1]; })) - 5 : Math.max.apply(null, c.s.map(function (s) { return s[1]; })) + 9;
        var st = c.s.map(function (s) {
          var halo = s[2] < 1 ? '<circle class="x5-halo" cx="' + s[0] + '" cy="' + s[1] + '" r="' + (rad(s[2]) * 2.6).toFixed(1) + '"/>' : '';
          return halo + '<circle class="x5-cs" cx="' + s[0] + '" cy="' + s[1] + '" r="' + rad(s[2]) + '" style="--d:' + (s[2] < 1.5 ? 100 : s[2] < 2.5 ? 350 : 650) + 'ms"/>';
        }).join('');
        return '<g class="x5-c" data-k="' + k + '" data-tap role="button" tabindex="0" aria-label="Mostrar a constelação ' + I[0] + '">' +
          '<circle class="x5-hit" cx="' + c.c[0] + '" cy="' + c.c[1] + '" r="' + Math.max(16, c.r) + '"/>' +
          '<path class="x5-ln" pathLength="1" d="' + c.p + '"/>' + st +
          '<text class="x5-lb" x="' + (CUR === DEMO ? c.c[0] + I[2] : Math.min(168, Math.max(32, c.c[0]))) + '" y="' + (CUR === DEMO ? ly : Math.min(184, Math.max(22, ly))).toFixed(1) + '" text-anchor="middle">' + I[0] + '</text></g>';
      }).join('');
      return '' +
        K.art(d.book.art.ceu, { kb: true }) +
        '<div class="x5-dim" aria-hidden="true"></div>' +
        K.head({ eyebrow: K.chap(ctx) || 'Capítulo III', title: 'Lá em cima, no nosso dia', sub: CUR.SUB != null ? K.esc(CUR.SUB) : 'Salvador, ' + d.fmt.long(d.start) + ', 21h30', cls: 'x5-head', d0: 80 }) +
        '<div class="x5-map">' +
          '<svg viewBox="0 0 200 200" aria-label="Mapa do céu de ' + K.esc(CUR.CITY) + ' em ' + d.fmt.long(d.start) + '">' +
            '<g class="x5-ring">' +
              '<circle cx="100" cy="100" r="99" class="x5-r1"/><circle cx="100" cy="100" r="89.5" fill="' + DISC + '" class="x5-r2"/>' +
              '<path class="x5-tk" d="' + ticks() + '"/>' +
              '<text class="x5-rt"><textPath href="#p05-ring" startOffset="0" textLength="586" lengthAdjust="spacing">' + K.esc(CUR.RING) + '</textPath></text>' +
            '</g>' +
            '<g class="x5-grid"><circle cx="100" cy="100" r="57.3"/><circle cx="100" cy="100" r="28.7"/><path d="M100 12V188M12 100H188"/></g>' +
            '<g class="x5-card"><text x="100" y="20.5">N</text><text x="100" y="185">S</text><text x="17" y="102.6">L</text><text x="183" y="102.6">O</text></g>' +
            '<g class="x5-bg">' + bg + '</g>' + cons +
          '</svg>' +
        '</div>' +
        '<i class="x5-meteor" aria-hidden="true"></i>' +
        '<div class="x5-cart k-in" style="--d:1700ms" aria-live="polite"><b class="x5-nm">' + Intro[0] + '</b><p class="x5-tx">' + Intro[1] + '</p><span class="x5-n">' + count(0) + '</span></div>' +
        '<div class="x5-hint">' + K.hint('Toque numa constelação para saber o nome', 2400) + '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x5-rm');
      var f = ctx.store.found || [];
      f.forEach(function (k) { var g = el.querySelector('.x5-c[data-k="' + k + '"]'); if (g) g.classList.add('is-found'); });
      el.querySelector('.x5-n').textContent = count(f.length);
      if (CUR.TOTAL && f.length >= CUR.TOTAL) { el.querySelector('.x5-nm').textContent = allLabel(); el.querySelector('.x5-tx').textContent = ctx.d.cosmos.line; }
    },
    enter: function (el, ctx) {
      var cart = el.querySelector('.x5-cart'), nm = el.querySelector('.x5-nm'), tx = el.querySelector('.x5-tx'), n = el.querySelector('.x5-n');
      var meteor = el.querySelector('.x5-meteor');
      var replay = function (node, c) { node.classList.remove(c); void node.offsetWidth; node.classList.add(c); };
      function pick(g) {
        var k = g.getAttribute('data-k'), I = CUR.INFO[k], f = ctx.store.found = ctx.store.found || [];
        var first = f.indexOf(k) < 0;
        if (first) f.push(k);
        el.querySelectorAll('.x5-c.is-on').forEach(function (o) { o.classList.remove('is-on'); });
        g.classList.add('is-found', 'is-on');
        nm.textContent = I[0]; tx.textContent = I[1]; n.textContent = count(f.length);
        replay(cart, 'is-new');
        ctx.sfx('sparkle');
        var q = K.pos(el.querySelector('.x5-map'), el), w = q.w / 200, c = CUR.SKY[k].c;
        K.burst(el, q.x + c[0] * w, q.y + c[1] * w, { n: 7, kind: 'star', color: '#FFE9B8', size: 2.4, spread: q.w * .12, ctx: ctx });
        if (first && f.length === CUR.TOTAL) {
          ctx.later(function () {
            replay(meteor, 'is-on'); ctx.sfx('whoosh');
            ctx.later(function () {
              nm.textContent = allLabel(); tx.textContent = ctx.d.cosmos.line; replay(cart, 'is-new'); ctx.sfx('success');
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
