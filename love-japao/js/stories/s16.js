/* Love Cupido · stories · s16 · 第四章「星に書かれたふたり」 (auto, 5.2 s) — 和 edition
   The sky over 東京・下北沢 is rewound from tonight to the night ゆい and はると met (2023年3月14日 21時30分 JST):
   every star leaves a circular trail while the date rolls back, the trails shrink to points when the date lands,
   the chart "clicks" into place (ring pulses, constellations drawn star by star in gold ink, names) and then keeps
   turning, slowly, forwards. The sky is computed from d.dayOne.instant (the true UTC instant), never from the
   visitor's clock. s17 opens on the same chart, so the sky here is identical to s17's (shared block below).
   Motion (t = 0 = start of the wipe):
     0 sky layer .45 -> 1 (600 ease-out) · 60 chart 1.045 -> 1 (1 s) and rim drawn from 12 o'clock (850)
     263/352 inner rings open · 300 date block rises with 「今夜」 + tonight's date
     820 -> 3095 date rolls back (2275, .6,0,.1,1), digits blur with speed · 930 / 1100 kicker swaps
     940 -> 3165 the sky turns 5.82 turns counter-clockwise (.55,0,.1,1); trail = angular speed x 88 ms;
       4.8° overshoot springs back by 3400, then the sky drifts clockwise at .26°/s
     3115 / 3230 shock rings · 3265 + 150n constellations drawn · 3290 「あの夜」 · 3313 + ~93n ring flashes
     3380 -> 4330 faint field stars fade out · 3416 place line · 3557 rule · 3625 + 78n title phrases
     3946 / 4097 / 4229 star names slide out of their stars. Sakura wipe to s17 grows from the chart centre. */
(() => {
  'use strict';

  /* ---------- copy ---------- */
  const COPY = {
    chapter: '第四章',
    kick: ['今夜', '空を巻き戻して', 'あの夜'],
    title: '星に書かれた\nふたり',
    titleLabel: '第四章 星に書かれたふたり',
    place: '東京・下北沢の空',
  };

  /* ---------- the sky of day one (shared block: identical in s16.js and s17.js) ----------
     和 · The real sky over 東京・下北沢 (35.6613 N, 139.6680 E) at the instant of day one (d.dayOne.instant =
     2023-03-14 12:30 UTC = 21:30 JST), computed here at run time from a small J2000 catalogue of the bright stars:
     precession to the date, local sidereal time from the UTC instant (never the visitor's clock), altitude / azimuth.
     Chart = 星座早見 layout: azimuthal-equidistant, zenith in the centre, horizon on the rim, north up, east on the left.
     At that moment the winter sky (オリオン・おおいぬ・ふたご, 冬の大三角) is sinking in the west while the spring sky
     (しし座, 北斗七星 high in the north-east) rises; Vega / Altair (織姫・彦星) are below the horizon, so no 七夕 here.
     at(d) -> { main: [x, y, r, alpha], cons: [{ id, name, pts, d, c, seg }], names: [label, x, y, side, dy],
     spark: [x, y, size], tri, dirs }. Whichever story file loads first defines window.LCSkyDay1JA. */
  const SKYMOD = window.LCSkyDay1JA || (window.LCSkyDay1JA = (() => {
    /* [id, RA (h, J2000), Dec (deg, J2000), V mag] */
    const CAT = [
      ['betelgeuse', 5.9195, 7.4070, 0.50], ['rigel', 5.2423, -8.2017, 0.13], ['bellatrix', 5.4189, 6.3497, 1.64],
      ['saiph', 5.7959, -9.6697, 2.06], ['alnitak', 5.6793, -1.9428, 1.77], ['alnilam', 5.6036, -1.2019, 1.69],
      ['mintaka', 5.5334, -0.2992, 2.23], ['meissa', 5.5856, 9.9340, 3.39],
      ['sirius', 6.7525, -16.7161, -1.46], ['mirzam', 6.3783, -17.9559, 1.98], ['adhara', 6.9771, -28.9722, 1.50],
      ['wezen', 7.1399, -26.3932, 1.83], ['aludra', 7.4016, -29.3031, 2.45], ['furud', 6.3386, -30.0633, 3.02],
      ['procyon', 7.6550, 5.2250, 0.34], ['gomeisa', 7.4525, 8.2894, 2.89],
      ['castor', 7.5767, 31.8883, 1.58], ['pollux', 7.7553, 28.0262, 1.14], ['alhena', 6.6285, 16.3993, 1.93],
      ['mebsuta', 6.7322, 25.1311, 3.06], ['tejat', 6.3827, 22.5136, 2.88], ['propus', 6.2479, 22.5067, 3.30],
      ['wasat', 7.3354, 21.9822, 3.53], ['mekbuda', 7.0685, 20.5703, 3.90], ['kappagem', 7.7408, 24.3980, 3.57],
      ['iotagem', 7.4288, 27.7980, 3.79], ['taugem', 7.1857, 30.2453, 4.41], ['upsgem', 7.5987, 26.8958, 4.06],
      ['thetagem', 6.8798, 33.9611, 3.60], ['alzirr', 6.7548, 12.8956, 3.35],
      ['regulus', 10.1395, 11.9672, 1.35], ['denebola', 11.8177, 14.5720, 2.14], ['algieba', 10.3329, 19.8414, 2.08],
      ['zosma', 11.2351, 20.5236, 2.56], ['chertan', 11.2373, 15.4294, 3.33], ['etaleo', 10.1222, 16.7625, 3.48],
      ['adhafera', 10.2782, 23.4172, 3.44], ['rasalas', 9.8794, 26.0069, 3.88], ['epsleo', 9.7642, 23.7742, 2.98],
      ['dubhe', 11.0621, 61.7508, 1.79], ['merak', 11.0307, 56.3824, 2.37], ['phecda', 11.8972, 53.6948, 2.44],
      ['megrez', 12.2571, 57.0326, 3.31], ['alioth', 12.9005, 55.9598, 1.77], ['mizar', 13.3988, 54.9254, 2.27],
      ['alkaid', 13.7923, 49.3133, 1.86],
      ['talitha', 8.9868, 48.0419, 3.14], ['thetauma', 9.5476, 51.6772, 3.17], ['muscida', 8.5044, 60.7181, 3.36],
      ['tania', 10.2850, 42.9144, 3.45], ['muuma', 10.3721, 41.4994, 3.05], ['psiuma', 11.1611, 44.4986, 3.00],
      ['nuuma', 11.3080, 33.0942, 3.48],
      ['polaris', 2.5303, 89.2642, 1.98], ['kochab', 14.8451, 74.1556, 2.08],
      ['capella', 5.2782, 45.9980, 0.08], ['menkalinan', 5.9921, 44.9475, 1.90], ['thetaaur', 5.9954, 37.2125, 2.62],
      ['iotaaur', 4.9499, 33.1661, 2.69], ['epsaur', 5.0328, 43.8233, 2.99],
      ['elnath', 5.4382, 28.6075, 1.65], ['aldebaran', 4.5987, 16.5092, 0.87], ['zetatau', 5.6274, 21.1425, 3.00],
      ['ain', 4.4769, 19.1806, 3.53], ['theta2tau', 4.4777, 15.8708, 3.40], ['gammatau', 4.3299, 15.6275, 3.65],
      ['alcyone', 3.7914, 24.1050, 2.87], ['atlas', 3.8194, 24.0533, 3.63], ['electra', 3.7479, 24.1133, 3.70],
      ['maia', 3.7638, 24.3678, 3.87], ['merope', 3.7721, 23.9483, 4.18], ['taygeta', 3.7535, 24.4672, 4.30],
      ['mirfak', 3.4054, 49.8611, 1.79], ['algol', 3.1361, 40.9556, 2.10], ['almach', 2.0650, 42.3297, 2.10],
      ['hamal', 2.1196, 23.4625, 2.00],
      ['schedar', 0.6751, 56.5372, 2.24], ['caph', 0.1530, 59.1497, 2.28], ['gammacas', 0.9451, 60.7167, 2.15],
      ['ruchbah', 1.4303, 60.2353, 2.68], ['segin', 1.9066, 63.6700, 3.37],
      ['eltanin', 17.9434, 51.4889, 2.23], ['rastaban', 17.5072, 52.3014, 2.79],
      ['arcturus', 14.2610, 19.1825, -0.05], ['izar', 14.7498, 27.0742, 2.35], ['muphrid', 13.9114, 18.3978, 2.68],
      ['seginus', 14.5346, 38.3083, 3.03], ['alphecca', 15.5781, 26.7147, 2.23], ['corcaroli', 12.9338, 38.3183, 2.89],
      ['spica', 13.4199, -11.1614, 0.97], ['vindemiatrix', 13.0363, 10.9592, 2.83], ['porrima', 12.6943, -1.4494, 2.74],
      ['zavijava', 11.8449, 1.7647, 3.60],
      ['gienah', 12.2634, -17.5419, 2.59], ['kraz', 12.5731, -23.3967, 2.65], ['algorab', 12.4977, -16.5156, 2.95],
      ['epscrv', 12.1688, -22.6197, 3.00],
      ['alphard', 9.4598, -8.6586, 1.98], ['zetahya', 8.9232, 5.9456, 3.10], ['epshya', 8.7796, 6.4189, 3.38],
      ['nuhya', 10.8270, -16.1936, 3.11], ['altarf', 8.2753, 9.1856, 3.50], ['asellusaus', 8.7448, 18.1542, 3.94],
      ['naos', 8.0597, -40.0033, 2.25], ['pipup', 7.2857, -37.0975, 2.70], ['rhopup', 8.1257, -24.3042, 2.78],
      ['suhail', 9.1333, -43.4325, 2.21], ['gammavel', 8.1589, -47.3367, 1.83],
      ['arneb', 5.5455, -17.8222, 2.58], ['nihal', 5.4708, -20.7594, 2.84], ['cursa', 5.1308, -5.0864, 2.79],
    ];
    /* constellation figures (Japanese names; stick figures as drawn in Japanese 星座早見) */
    const FIGS = [
      { id: 'orion', name: 'オリオン座', star: ['meissa', 'betelgeuse', 'bellatrix', 'alnitak', 'alnilam', 'mintaka', 'saiph', 'rigel'],
        seg: [['betelgeuse', 'bellatrix'], ['betelgeuse', 'alnitak'], ['bellatrix', 'mintaka'], ['alnitak', 'alnilam'], ['alnilam', 'mintaka'],
          ['alnitak', 'saiph'], ['mintaka', 'rigel'], ['meissa', 'betelgeuse'], ['meissa', 'bellatrix']] },
      { id: 'cma', name: 'おおいぬ座', star: ['mirzam', 'sirius', 'adhara', 'wezen', 'aludra', 'furud'],
        seg: [['mirzam', 'sirius'], ['sirius', 'wezen'], ['wezen', 'adhara'], ['adhara', 'furud'], ['wezen', 'aludra']] },
      { id: 'gemini', name: 'ふたご座', star: ['castor', 'taugem', 'mebsuta', 'tejat', 'propus', 'thetagem', 'pollux', 'upsgem', 'wasat', 'mekbuda', 'alhena', 'iotagem'],
        seg: [['castor', 'taugem'], ['taugem', 'mebsuta'], ['mebsuta', 'tejat'], ['tejat', 'propus'], ['taugem', 'thetagem'],
          ['pollux', 'upsgem'], ['upsgem', 'wasat'], ['wasat', 'mekbuda'], ['mekbuda', 'alhena'], ['taugem', 'iotagem'], ['iotagem', 'upsgem']] },
      { id: 'leo', name: 'しし座', star: ['epsleo', 'rasalas', 'adhafera', 'algieba', 'etaleo', 'regulus', 'zosma', 'denebola', 'chertan'],
        seg: [['epsleo', 'rasalas'], ['rasalas', 'adhafera'], ['adhafera', 'algieba'], ['algieba', 'etaleo'], ['etaleo', 'regulus'],
          ['algieba', 'zosma'], ['zosma', 'denebola'], ['denebola', 'chertan'], ['chertan', 'regulus'], ['zosma', 'chertan']] },
      { id: 'dipper', name: '北斗七星', star: ['dubhe', 'merak', 'phecda', 'megrez', 'alioth', 'mizar', 'alkaid'],
        seg: [['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'], ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid']] },
    ];
    /* star names written on the chart: [star, label, side (l = label left of the star), dy (chart units)] */
    const NAMES = [['sirius', 'シリウス', 'r', 0], ['polaris', '北極星', 'r', 0], ['alcyone', 'すばる', 'l', 0]];
    const TRI = ['betelgeuse', 'sirius', 'procyon'];   // 冬の大三角 (faint dotted gold line)
    /* buyer configs only (d.custom): more bright stars and figures, so a summer / autumn / southern sky is as rich as
       the demo's winter one. The demo chart keeps the catalogue above exactly. */
    const CAT2 = [
      ['vega', 18.6156, 38.7837, 0.03], ['sheliak', 18.8347, 33.3627, 3.52], ['sulafat', 18.9824, 32.6896, 3.25],
      ['zeta1lyr', 18.7462, 37.6051, 4.36], ['delta2lyr', 18.9084, 36.8986, 4.30],
      ['deneb', 20.6905, 45.2803, 1.25], ['sadr', 20.3705, 40.2567, 2.23], ['gienahcyg', 20.7702, 33.9703, 2.48],
      ['deltacyg', 19.7496, 45.1308, 2.87], ['albireo', 19.5120, 27.9597, 3.08],
      ['altair', 19.8464, 8.8683, 0.76], ['tarazed', 19.7710, 10.6133, 2.72], ['alshain', 19.9219, 6.4068, 3.71],
      ['antares', 16.4901, -26.4320, 1.06], ['acrab', 16.0906, -19.8055, 2.62], ['dschubba', 16.0056, -22.6217, 2.29],
      ['pisco', 15.9809, -26.1141, 2.89], ['sigmasco', 16.3531, -25.5928, 2.89], ['tausco', 16.5980, -28.2160, 2.82],
      ['epssco', 16.8361, -34.2932, 2.29], ['mu1sco', 16.8645, -38.0474, 3.00], ['zeta2sco', 16.9097, -42.3614, 3.62],
      ['etasco', 17.2025, -43.2392, 3.33], ['sargas', 17.6220, -42.9978, 1.86], ['iota1sco', 17.7930, -40.1270, 3.03],
      ['kappasco', 17.7081, -39.0300, 2.39], ['shaula', 17.5601, -37.1038, 1.62],
      ['musgr', 18.2294, -21.0588, 3.84], ['kausbor', 18.4662, -25.4217, 2.82], ['phisgr', 18.7609, -26.9908, 3.17],
      ['nunki', 18.9211, -26.2967, 2.05], ['tausgr', 19.1157, -27.6704, 3.32], ['ascella', 19.0435, -29.8801, 2.60],
      ['kausaus', 18.4029, -34.3846, 1.85],
      ['markab', 23.0794, 15.2053, 2.48], ['scheat', 23.0629, 28.0828, 2.42], ['algenib', 0.2206, 15.1836, 2.83],
      ['alpheratz', 0.1398, 29.0904, 2.06], ['enif', 21.7364, 9.8750, 2.38],
      ['acrux', 12.4433, -63.0991, 0.77], ['mimosa', 12.7953, -59.6888, 1.25], ['gacrux', 12.5194, -57.1132, 1.64],
      ['deltacru', 12.2524, -58.7489, 2.79],
      ['rigilkent', 14.6600, -60.8354, -0.27], ['hadar', 14.0637, -60.3730, 0.61], ['canopus', 6.3992, -52.6957, -0.74],
      ['achernar', 1.6286, -57.2368, 0.46], ['fomalhaut', 22.9608, -29.6222, 1.16], ['peacock', 20.4275, -56.7350, 1.94],
      ['rasalhague', 17.5822, 12.5600, 2.08], ['diphda', 0.7265, -17.9866, 2.04], ['mirach', 1.1622, 35.6206, 2.05],
    ];
    const FIGS2 = [
      { id: 'cas', name: 'カシオペヤ座', star: ['caph', 'schedar', 'gammacas', 'ruchbah', 'segin'],
        seg: [['caph', 'schedar'], ['schedar', 'gammacas'], ['gammacas', 'ruchbah'], ['ruchbah', 'segin']] },
      { id: 'cyg', name: 'はくちょう座', star: ['deneb', 'sadr', 'albireo', 'gienahcyg', 'deltacyg'],
        seg: [['deneb', 'sadr'], ['sadr', 'albireo'], ['gienahcyg', 'sadr'], ['sadr', 'deltacyg']] },
      { id: 'lyr', name: 'こと座', star: ['vega', 'zeta1lyr', 'delta2lyr', 'sulafat', 'sheliak'],
        seg: [['vega', 'zeta1lyr'], ['zeta1lyr', 'sheliak'], ['sheliak', 'sulafat'], ['sulafat', 'delta2lyr'], ['delta2lyr', 'zeta1lyr']] },
      { id: 'aql', name: 'わし座', star: ['tarazed', 'altair', 'alshain'], seg: [['tarazed', 'altair'], ['altair', 'alshain']] },
      { id: 'sco', name: 'さそり座', star: ['acrab', 'dschubba', 'pisco', 'sigmasco', 'antares', 'tausco', 'epssco', 'mu1sco', 'zeta2sco', 'etasco', 'sargas', 'iota1sco', 'kappasco', 'shaula'],
        seg: [['acrab', 'dschubba'], ['dschubba', 'pisco'], ['dschubba', 'sigmasco'], ['sigmasco', 'antares'], ['antares', 'tausco'], ['tausco', 'epssco'],
          ['epssco', 'mu1sco'], ['mu1sco', 'zeta2sco'], ['zeta2sco', 'etasco'], ['etasco', 'sargas'], ['sargas', 'iota1sco'], ['iota1sco', 'kappasco'], ['kappasco', 'shaula']] },
      { id: 'nanto', name: '南斗六星', star: ['musgr', 'kausbor', 'phisgr', 'nunki', 'tausgr', 'ascella'],
        seg: [['musgr', 'kausbor'], ['kausbor', 'phisgr'], ['phisgr', 'nunki'], ['nunki', 'tausgr'], ['tausgr', 'ascella']] },
      { id: 'peg', name: '秋の四辺形', star: ['markab', 'scheat', 'alpheratz', 'algenib'],
        seg: [['markab', 'scheat'], ['scheat', 'alpheratz'], ['alpheratz', 'algenib'], ['algenib', 'markab']] },
      { id: 'crux', name: '南十字星', star: ['gacrux', 'acrux', 'mimosa', 'deltacru'], seg: [['gacrux', 'acrux'], ['mimosa', 'deltacru']] },
    ];
    const NAMES2 = [['vega', 'ベガ', 'r', 0], ['altair', 'アルタイル', 'r', 0], ['sirius', 'シリウス', 'r', 0], ['antares', 'アンタレス', 'r', 0],
      ['arcturus', 'アークトゥルス', 'r', 0], ['canopus', 'カノープス', 'r', 0], ['spica', 'スピカ', 'r', 0], ['fomalhaut', 'フォーマルハウト', 'r', 0],
      ['polaris', '北極星', 'r', 0], ['alcyone', 'すばる', 'l', 0], ['capella', 'カペラ', 'r', 0], ['regulus', 'レグルス', 'r', 0]];
    const TRI2 = ['vega', 'deneb', 'altair'];          // 夏の大三角, when the winter one is not up
    const rad = Math.PI / 180, r2 = (v) => Math.round(v * 100) / 100;
    const memo = {};

    function compute(instant, lat, lng, ext) {
      const CATX = ext ? CAT.concat(CAT2) : CAT;
      const jd = instant.getTime() / 864e5 + 2440587.5, D = jd - 2451545, T = D / 36525;
      const lst = (((280.46061837 + 360.98564736629 * D + 0.000387933 * T * T + lng) % 360) + 360) % 360;
      const as = (s) => s / 3600 * rad;
      const ze = as(2306.2181 * T + 0.30188 * T * T), z = as(2306.2181 * T + 1.09468 * T * T), th = as(2004.3109 * T - 0.42665 * T * T);
      const sp = Math.sin(lat * rad), cp = Math.cos(lat * rad);
      const pos = {};
      CATX.forEach(([id, ra, de, mag]) => {
        const a0 = ra * 15 * rad + ze, d0 = de * rad;
        const A = Math.cos(d0) * Math.sin(a0), B = Math.cos(th) * Math.cos(d0) * Math.cos(a0) - Math.sin(th) * Math.sin(d0);
        const C = Math.sin(th) * Math.cos(d0) * Math.cos(a0) + Math.cos(th) * Math.sin(d0);
        const al = Math.atan2(A, B) + z, dl = Math.asin(Math.max(-1, Math.min(1, C)));
        const H = lst * rad - al;
        const alt = Math.asin(sp * Math.sin(dl) + cp * Math.cos(dl) * Math.cos(H));
        const az = Math.atan2(-Math.cos(dl) * Math.sin(H), Math.sin(dl) * cp - Math.cos(dl) * Math.cos(H) * sp);
        const rho = 50 * (90 - alt / rad) / 90;
        pos[id] = { x: 50 - rho * Math.sin(az), y: 50 - rho * Math.cos(az), alt: alt / rad, mag };
      });
      const up = (id) => pos[id] && pos[id].alt > 0.6;
      const m2 = (mag) => Math.max(0.42, 0.99 - 0.111 * (mag + 1.46));
      const m3 = (mag) => Math.max(0.45, Math.min(1, 1 - 0.157 * mag));
      const main = CATX.filter((c) => up(c[0])).sort((a, b) => a[3] - b[3])
        .map(([id, , , mag]) => [r2(pos[id].x), r2(pos[id].y), r2(m2(mag)), r2(m3(mag))]);
      const meanAlt = (f) => f.star.reduce((s, id) => s + pos[id].alt, 0) / f.star.length;
      // buyer config: the five highest figures that are up (demo: its own five, unchanged)
      const figs = ext ? FIGS.concat(FIGS2).filter((f) => f.star.every(up)).sort((a, b) => meanAlt(b) - meanAlt(a)).slice(0, 5) : FIGS.filter((f) => f.star.every(up));
      const cons = figs.map((f) => {
        const pts = f.star.map((id) => [r2(pos[id].x), r2(pos[id].y), r2(m2(pos[id].mag))]);
        const ix = (id) => f.star.indexOf(id);
        const seg = f.seg.map(([a, b]) => [ix(a), ix(b)]);
        const d = seg.map(([a, b]) => `M ${pts[a][0]} ${pts[a][1]} L ${pts[b][0]} ${pts[b][1]}`).join(' ');
        const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
        const cr = Math.max(...pts.map((q) => Math.hypot(q[0] - cx, q[1] - cy)));
        return { id: f.id, name: f.name, pts, d, c: [r2(cx), r2(cy), r2(cr)], seg };
      });
      const names = ext
        ? NAMES2.filter((n) => pos[n[0]] && pos[n[0]].alt > 8 && !figs.some((f) => f.star.indexOf(n[0]) >= 0)).slice(0, 3).map(([id, label, , dy]) => [label, r2(pos[id].x), r2(pos[id].y), pos[id].x > 58 ? 'l' : 'r', dy])
        : NAMES.filter((n) => up(n[0])).map(([id, label, side, dy]) => [label, r2(pos[id].x), r2(pos[id].y), side, dy]);
      const spark = CATX.filter((c) => up(c[0])).sort((a, b) => a[3] - b[3]).slice(0, 5)
        .map(([id, , , mag]) => [r2(pos[id].x), r2(pos[id].y), r2(Math.min(3.2, 2.6 + 0.28 * (0.5 - mag)))]);
      const triIds = TRI.every(up) ? TRI : ext && TRI2.every(up) ? TRI2 : null;
      const tri = triIds ? triIds.map((id) => [r2(pos[id].x), r2(pos[id].y)]) : null;
      return { main, cons, names, spark, tri, lst: lst / 15 };
    }
    /* d.dayOne.instant is the true UTC instant of 21:30 in Tokyo; the fallback rebuilds it from the same fields */
    function at(d) {
      const one = (d && d.dayOne) || {};
      let inst = one.instant instanceof Date ? one.instant : new Date(Date.UTC(2023, 2, 14, 12, 30));
      // buyer config without a time of day (instant = 12時 local): show the night of day one, 21時
      if (d && d.custom && !one.time && one.instant instanceof Date) inst = new Date(inst.getTime() + 9 * 36e5);
      const lat = typeof one.lat === 'number' ? one.lat : 35.6613, lng = typeof one.lng === 'number' ? one.lng : 139.6680;
      const ext = !!(d && d.custom);
      const key = `${inst.getTime()}|${lat}|${lng}|${ext}`;
      return memo[key] || (memo[key] = compute(inst, lat, lng, ext));
    }
    /* seeded field of faint stars (the motion-blur layer of s16): uniform in area inside the chart */
    function field(n, seed) {
      let s = seed >>> 0;
      const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      const out = [];
      for (let i = 0; i < n; i++) {
        const rho = 49.2 * Math.sqrt(0.012 + 0.988 * rnd()), phi = rnd() * Math.PI * 2, k = rnd();
        out.push({ rho, phi, w: 0.2 + 0.4 * k * k + 0.05 * rnd(), a: 0.18 + 0.3 * rnd() });
      }
      return out;
    }
    const polar = (x, y) => ({ rho: Math.hypot(x - 50, y - 50), phi: Math.atan2(y - 50, x - 50) });
    /* drawn size of a main star: a few bright points, many faint pin-pricks (radius in box units, alpha) */
    const dot = (m) => ({ r: r2(Math.min(0.75, 0.3 + (m[2] - 0.49) * 0.9)), a: r2(Math.pow(m[3], 1.6)) });
    /* main stars as svg circles (silver ink, the brightest warm gold); about a third twinkle with their own period */
    function starsSVG(S, cls) {
      return S.main.map((m, i) => {
        const tw = i % 3 === 1 && i > 4, q = dot(m);
        const st = tw ? ` class="${cls}" style="--a:${q.a};--tw:${(2.5 + ((i * 7) % 29) / 10).toFixed(1)}s;--td:-${((i * 13) % 40) / 10}s"` : '';
        return `<circle cx="${m[0]}" cy="${m[1]}" r="${q.r}" fill="${m[2] > 0.84 ? '#FFF3D6' : '#F4F1FF'}" opacity="${q.a}"${st}/>`;
      }).join('');
    }
    /* four-point glint: long vertical arms, shorter horizontal ones, concave sides, soft halo */
    function sparkPath(x, y, s) {
      const v = s, h = s * 0.72, k = s * 0.07;
      return `M${r2(x)} ${r2(y - v)}Q${r2(x + k)} ${r2(y - k)} ${r2(x + h)} ${r2(y)}Q${r2(x + k)} ${r2(y + k)} ${r2(x)} ${r2(y + v)}` +
        `Q${r2(x - k)} ${r2(y + k)} ${r2(x - h)} ${r2(y)}Q${r2(x - k)} ${r2(y - k)} ${r2(x)} ${r2(y - v)}Z`;
    }
    /* chart grid: 12 rays, altitude rings at 30° / 60°, outer rim drawn from 12 o'clock, a washi band with
       minute ticks every 5° (gold), 北・東・南・西 on the band (east on the left: 星座早見 layout) */
    function gridSVG(p) {
      let s = `<circle class="${p}band" cx="50" cy="50" r="52.4"/>`;
      for (let i = 0; i < 72; i++) {
        const big = i % 6 === 0, a = i * 5;
        s += `<line class="${p}tick${big ? ` ${p}tick--b` : ''}" x1="50" y1="${big ? -3.6 : -2.2}" x2="50" y2="-.6" transform="rotate(${a} 50 50)"/>`;
      }
      for (let i = 0; i < 12; i++) s += `<line class="${p}ray" x1="50" y1="50" x2="50" y2="0" pathLength="1" transform="rotate(${i * 30} 50 50)" style="--i:${i}"/>`;
      [16.67, 33.33].forEach((r, i) => { s += `<circle class="${p}ring ${p}ring--${i + 1}" cx="50" cy="50" r="${r}"/>`; });
      s += `<circle class="${p}ring ${p}ring--3" cx="50" cy="50" r="1.1"/>`;
      s += `<path class="${p}rim" d="M50 0A50 50 0 1 1 49.999 0" pathLength="1"/>`;
      return s;
    }
    /* the four directions on the band (upright text, placed on the rim) */
    const DIRS = [['北', 50, -2.6], ['東', -2.6, 50], ['南', 50, 102.6], ['西', 102.6, 50]];
    /* constellation groups: one path (drawn with pathLength) + member stars (popped in path order) */
    function consSVG(S, p, filterId) {
      return S.cons.map((c, ci) => `<g class="${p}con" data-con="${c.id}" style="--ci:${ci};filter:url(#${filterId})">` +
        `<path class="${p}cl" d="${c.d}" pathLength="1"/>` +
        c.pts.map((q, i) => `<circle class="${p}cs" cx="${q[0]}" cy="${q[1]}" r="${r2(Math.max(0.2, 0.3 + (q[2] - 0.59) * 0.9))}" style="--k:${i};--n:${c.pts.length}"/>`).join('') +
        `</g>`).join('');
    }
    /* 冬の大三角: a faint dotted gold triangle */
    function triSVG(S, p) {
      if (!S.tri) return '';
      const t = S.tri;
      return `<path class="${p}tri" d="M${t[0][0]} ${t[0][1]}L${t[1][0]} ${t[1][1]}L${t[2][0]} ${t[2][1]}Z" pathLength="1"/>`;
    }
    const glowDef = (id) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".16" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    /* 「北緯35°40′ 東経139°40′」 from decimal degrees */
    function coords(lat, lng) {
      const f = (v) => { const a = Math.abs(v), dg = Math.floor(a), mn = Math.round((a - dg) * 60); return `${dg}°${String(mn).padStart(2, '0')}′`; };
      return `${lat < 0 ? '南緯' : '北緯'}${f(lat)} ${lng < 0 ? '西経' : '東経'}${f(lng)}`;
    }
    return { at, dot, field, polar, starsSVG, sparkPath, gridSVG, DIRS, consSVG, triSVG, glowDef, coords };
  })());
  /* ---------- end of the shared block ---------- */

  /* ---------- motion constants (reference) ---------- */
  const TURN = 36.585;                 // rad rewound (5.82 turns), counter-clockwise
  const OV = 0.084;                    // landing overshoot (4.8°), springs back
  const T0 = 940, DUR = 2225, T1 = T0 + DUR, TS = 3400;
  const LAG = 88;                      // trail length = angle covered in the last 88 ms
  const SPANMAX = 5.6;
  const FADE0 = 3380, FADED = 950;     // faint field fades out after the landing
  const TEND = 4420;
  const spin = LCKit.bezier(0.55, 0, 0.1, 1);
  const io = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  function theta(t) {
    if (t <= T0) return TURN;
    if (t < T1) return (TURN + OV) * (1 - spin((t - T0) / DUR)) - OV;
    if (t < TS) return -OV * (1 - io((t - T1) / (TS - T1)));
    return 0;
  }
  const START_DEG = ((TURN * 180 / Math.PI) % 360).toFixed(2);

  /* 2023年 / 3月 / 14日 (year, month, day slots of the roller) */
  const dateParts = (dt) => [`${dt.getFullYear()}年`, `${dt.getMonth() + 1}月`, `${dt.getDate()}日`];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- the date rolling back, on the story clock (same clock as the canvas, so they land together) ----
     Same DOM as LCKit.ticker (sharp layer + pre-blurred layer cross-faded by speed), but driven by ctx.t so it
     stays frame-exact with the spin in captures and under frame drops. */
  const RT0 = 820, RDUR = 2275, rease = LCKit.bezier(0.6, 0, 0.1, 1);
  const DAY = 864e5;
  const dayN = (dt) => Math.round(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) / DAY);
  const SLOT = ['k-tick__y', 'k-tick__m', 'k-tick__d'];
  function dateRoller(root, from, to, ctx) {
    const a = dayN(from), b = dayN(to), span = b - a;
    root.classList.add('k-tick'); root.textContent = '';
    const mk = (c) => { const e = document.createElement('span'); e.className = c; return e; };
    const sharp = mk('k-tick__l k-tick__sharp'), blur = mk('k-tick__l k-tick__blur');
    blur.setAttribute('aria-hidden', 'true');
    const slots = [[], []];
    [sharp, blur].forEach((layer, li) => SLOT.forEach((c) => {
      const e = mk('k-tick__p ' + c); layer.appendChild(e); slots[li].push(e);
    }));
    root.appendChild(sharp); root.appendChild(blur);
    let lastN = null, lastK = -1, lastMon = -1, lastTick = -1e9;
    const q = (t) => rease(Math.max(0, Math.min(1, (t - RT0) / RDUR)));
    return {
      at(t) {
        const n = Math.round(a + span * q(t));
        if (n !== lastN) {
          lastN = n;
          const dt = new Date(n * DAY), parts = dateParts(new Date(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));
          parts.forEach((v, i) => { if (slots[0][i].textContent !== v) { slots[0][i].textContent = v; slots[1][i].textContent = v; } });
          root.setAttribute('aria-label', parts.join(''));
          const mon = dt.getUTCFullYear() * 12 + dt.getUTCMonth();
          if (lastMon >= 0 && mon !== lastMon && t > RT0 && t - lastTick > 70) { lastTick = t; ctx.sfx('tick', { gain: 0.4 }); }
          lastMon = mon;
        }
        const tl = t - 120, speed = Math.abs(span) * (q(tl) - q(tl - 16)) / 0.016;   // days per second
        let k = Math.max(0, Math.min(0.85, (speed - 80) / 520));
        k = Math.round(k * 20) / 20;
        if (k !== lastK) { lastK = k; blur.style.opacity = k; sharp.style.opacity = (1 - 0.8 * k).toFixed(2); }
        return t > RT0 + RDUR + 200;
      },
    };
  }

  LCStories.define('s16', {
    title: '第四章 · 星に書かれたふたり',
    duration: 5200,
    kitTone: 'night',
    origin: [0.5, 0.408],
    html(d) {
      const S = SKYMOD.at(d);
      const now = (d.n && d.n.now) || new Date();
      const p = dateParts(now);
      const one = d.dayOne || {};
      const custom = !!d.custom;
      const time = custom ? (one.time || '') : (one.time || '21時30分');        // a buyer may not know the time: none shown
      const placeName = custom ? (one.place ? `${one.place}の空` : '') : COPY.place;
      const KAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
      const no = (d.chapterNo && d.chapterNo.s16) || 4, chapter = `第${KAN[no] || no}章`;
      const coords = SKYMOD.coords(typeof one.lat === 'number' ? one.lat : 35.6613, typeof one.lng === 'number' ? one.lng : 139.668);
      const names = S.names.map((n, i) => `<span class="s16-name s16-name--${n[3]}" style="left:${n[1]}%;top:${n[2] + n[4]}%;--d:${[3946, 4097, 4229][i] || 4300}ms" aria-hidden="true">${esc(n[0])}</span>`).join('');
      const sparks = S.spark.map((s, i) => `<g class="s16-sp" style="--d:${3250 + i * 70}ms;--sd:-${(i * 0.7).toFixed(1)}s"><circle class="s16-halo" cx="${s[0]}" cy="${s[1]}" r="${(s[2] * 0.85).toFixed(2)}"/><path class="s16-spk" d="${SKYMOD.sparkPath(s[0], s[1], s[2])}"/></g>`).join('');
      const dirs = SKYMOD.DIRS.map((q) => `<span class="s16-dir" style="left:${q[1]}%;top:${q[2]}%">${q[0]}</span>`).join('');
      return `
      <div class="k-scene tone-night s16">
        <div class="s16-glow" aria-hidden="true"></div>
        <i class="wa-washi s16-washi" aria-hidden="true"></i>
        <div class="s16-mistw" aria-hidden="true"><i class="wa-mist s16-mist"></i><i class="wa-mist s16-mist s16-mist--2"></i></div>
        <p class="wa-chapter wa-tate-in s16-chap" style="--d:160ms;--k-dur:1.3s"><span class="wa-chapter__n">${chapter}</span></p>
        <div class="s16-chart" data-wipe-origin aria-hidden="true">
          <svg class="s16-grid" viewBox="0 0 100 100">${SKYMOD.gridSVG('s16-')}</svg>
          <div class="s16-dirs">${dirs}</div>
          <div class="s16-sky">
            <svg class="s16-stars0" viewBox="0 0 100 100"><g transform="rotate(${START_DEG} 50 50)">${SKYMOD.starsSVG(S, '')}</g></svg>
            <canvas class="s16-cv"></canvas>
            <svg class="s16-stars" viewBox="0 0 100 100">${SKYMOD.starsSVG(S, 's16-tw')}</svg>
            <svg class="s16-over" viewBox="0 0 100 100"><defs>${SKYMOD.glowDef('s16-glowf')}<radialGradient id="s16-hg"><stop offset="0" stop-color="#F6E7C1" stop-opacity=".42"/><stop offset="1" stop-color="#F6E7C1" stop-opacity="0"/></radialGradient></defs>${SKYMOD.triSVG(S, 's16-')}${SKYMOD.consSVG(S, 's16-', 's16-glowf')}${sparks}</svg>
          </div>
          <svg class="s16-fx" viewBox="0 0 100 100">
            ${[16.67, 33.33, 50].map((r, i) => `<circle class="s16-flash" cx="50" cy="50" r="${r}" style="--d:${[3313, 3430, 3560][i]}ms;--pk:${[0.7, 0.76, 0.84][i]}"/>`).join('')}
            <circle class="s16-shock" cx="50" cy="50" r="50" style="--d:3115ms;--o:.6"/>
            <circle class="s16-shock" cx="50" cy="50" r="50" style="--d:3230ms;--o:.3"/>
          </svg>
          ${names}
        </div>
        <div class="k-foot-block s16-foot">
          <div class="s16-dblock k-up" style="--d:300ms">
            <p class="k-kicker k-kicker--over s16-kick" aria-live="off">
              ${COPY.kick.map((k, i) => `<span class="s16-k s16-k${i + 1}">${esc(k)}</span>`).join('')}
            </p>
            <p class="k-date s16-date" aria-label="${p.join('')}"><span class="k-tick__l"><span class="k-tick__p k-tick__y">${p[0]}</span><span class="k-tick__p k-tick__m">${p[1]}</span><span class="k-tick__p k-tick__d">${p[2]}</span></span></p>
          </div>
          <p class="s16-place wa-ink-in" style="--d:3416ms;--k-dur:1s">${placeName ? `<span class="s16-place__a">${esc(placeName)}</span>` : ''}${time ? `<span class="s16-place__t">${esc(time)}</span>` : ''}<span class="s16-place__c">${esc(coords)}</span></p>
          <span class="s16-rule" aria-hidden="true"></span>
          <h2 class="k-title s16-title k-words" style="--wd:3625ms;--ws:78ms" aria-label="${esc(COPY.titleLabel.replace(COPY.chapter, chapter))}">${LCKit.wordsHTML(COPY.title)}</h2>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      LCKit.init(ctx, el);
      const d = ctx.d;
      // sound: the chart clicks into place on the date, then the constellations light up (kept very soft)
      if (!ctx.reduced) { ctx.later(() => ctx.sfx('click', { gain: 0.55, rate: 0.8 }), 3115); ctx.later(() => ctx.sfx('shimmer', { gain: 0.9 }), 3265); }
      const chart = el.querySelector('.s16-chart');
      const now = (d.n && d.n.now) || new Date();
      const roll = dateRoller(el.querySelector('.s16-date'), now, d.start, ctx);
      roll.at(ctx.reduced ? 1e9 : 0);

      const settle = () => chart.classList.add('is-settled');
      if (ctx.reduced) { settle(); chart.classList.add('is-static'); return; }
      const dateLoop = ctx.frame(() => { if (roll.at(ctx.t)) ctx.clear(dateLoop); });

      /* ---------- star trails on a canvas, drawn from the story clock (pause-safe, replayable) ---------- */
      const cv = el.querySelector('.s16-cv');
      const g = cv.getContext('2d');
      if (!g) { settle(); return; }
      const S = SKYMOD.at(d);
      /* main stars: their settled size/alpha at rest, brighter and fuller while they streak (wb/ab) */
      const mains = S.main.map((m) => { const q = SKYMOD.dot(m); return Object.assign(SKYMOD.polar(m[0], m[1]), { w: q.r * 2, a: q.a, wb: Math.min(1.75, m[2] * 2), ab: m[3] }); });
      const faint = SKYMOD.field(150, 1403).map((q) => Object.assign(q, { wb: q.w, ab: q.a }));
      let px = 0, scale = 1, dpr = 1;
      function size() {
        const w = cv.clientWidth;
        if (!w) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        const n = Math.round(w * dpr);
        if (n !== cv.width) { cv.width = n; cv.height = n; }
        px = n; scale = n / 100.8;
      }
      size();
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(() => { size(); draw(ctx.t); }); ro.observe(cv); }
      ctx.on('leave', () => { if (ro) ro.disconnect(); });

      let mainOn = true;
      function layer(list, color, th, s, wf, af, fade, k) {
        g.strokeStyle = color;
        for (let i = 0; i < list.length; i++) {
          const q = list[i], a0 = q.phi + th;
          g.globalAlpha = Math.min(1, (q.a + (q.ab - q.a) * k) * af * fade);
          g.lineWidth = (q.w + (q.wb - q.w) * k) * wf;
          g.beginPath();
          g.arc(0, 0, q.rho, a0, a0 + s + 0.0004);
          g.stroke();
        }
      }
      function draw(t) {
        if (!px) return;
        const th = theta(t);
        const s = t > T0 ? Math.max(0, Math.min(SPANMAX, theta(t - LAG) - th)) : 0;
        const wf = Math.max(0.38, 1 - 0.69 * s), af = Math.max(0.45, 1 - 0.137 * s);
        const fade = t < FADE0 ? 1 : Math.max(0, 1 - io(Math.min(1, (t - FADE0) / FADED)));
        g.setTransform(scale, 0, 0, scale, px / 2, px / 2);
        g.clearRect(-51, -51, 102, 102);
        g.lineCap = 'round';
        const k = Math.min(1, s / 0.8);
        if (fade > 0) layer(faint, '#C9CCDA', th, s, wf, af * 0.88, fade, 0);     // 銀 silver dust
        if (mainOn) layer(mains, '#F7EED8', th, s, wf, af, 1, k);                  // warm white / 金 ink
        g.globalAlpha = 1;
      }
      draw(0);
      chart.classList.add('is-live');            // canvas has a frame: hide the static fallback dots
      const id = ctx.frame(() => {
        const t = ctx.t;
        if (mainOn && t >= TS) { mainOn = false; settle(); }
        draw(t);
        if (t >= TEND) { ctx.clear(id); g.clearRect(-51, -51, 102, 102); cv.classList.add('is-done'); }
      });
    },
  });
})();
