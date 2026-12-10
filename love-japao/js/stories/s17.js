/* Love Cupido · stories · s17 「はじまりの日の夜空」 (gated, controls 'skip') — 和 edition
   The sky over 東京・下北沢 on 2023年3月14日 at 21時30分 JST (computed from d.dayOne.instant, never from the visitor's
   clock), as a 星座早見-like star chart you can turn with a finger. Same sky and drawing language as s16 (shared block).
   Layout (390x844): date kicker · names (Klee One) · chart (washi rim, gold ticks, 北東南西) · hint · title · rule ·
   place · pill. Timeline (story clock, t = 0 = start of the sakura wipe from the s16 chart centre):
       0  sky fades in (600 ms ease-out), slow clockwise drift .26°/s from then on
      30  date kicker up · 135 names up · 286 + 50n title phrases rise (750 ms) · 688 rule opens
     788  place line up · 865 / 980 / 1095 star names fade in · 1086 pill · 1386 hint
   Interaction: drag rotates 1:1 about the chart centre; release keeps the angular speed and loses 15 % of it every
   100 ms, stopping under 4°/s, then the drift resumes. Tap a constellation: its figure brightens, the others and the
   star names dim, and a label rises above it (follows the rotation). Tap empty sky: deselect. First touch hides the hint.
   All motion runs on ctx.frame / CSS (pause-safe); reduced motion: no drift, no inertia, no twinkle. */
(() => {
  'use strict';

  /* ---------- copy ---------- */
  const COPY = {
    hint: '指で空を回してみて・星座にふれてね',
    title: 'すべてが動きだした\n夜の空',
    titleLabel: 'すべてが動きだした夜の空',
    place: '東京・下北沢の空',
    pill: '次の章へ',
    chart: (when, place) => `${when}、${place || '東京・下北沢'}の星図。指でなぞると空が回ります。`,
    labels: {
      orion: 'オリオン座 · ベテルギウス',
      cma: 'おおいぬ座 · シリウス',
      gemini: 'ふたご座 · カストルとポルックス',
      leo: 'しし座 · レグルス',
      dipper: '北斗七星',
      cas: 'カシオペヤ座',
      cyg: 'はくちょう座 · デネブ',
      lyr: 'こと座 · ベガ（織姫星）',
      aql: 'わし座 · アルタイル（彦星）',
      sco: 'さそり座 · アンタレス',
      nanto: '南斗六星 · いて座',
      peg: 'ペガスス座 · 秋の四辺形',
      crux: 'みなみじゅうじ座 · 南十字星',
    },
    show: '表示：',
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
  const DRIFT = 0.26 / 1000;      // deg per ms, clockwise
  const DECAY = 0.85;             // angular speed kept per 100 ms after release
  const VMIN = 0.004;             // deg/ms (4°/s): inertia stops below this
  const VMAX = 1.4;               // deg/ms cap for wild flicks
  const START_ANG = 0.47;         // where the s16 sky had drifted to when it handed over
  const HIT = 6.5;                // tap radius around a figure, in chart units (0..100)
  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rad = Math.PI / 180;
  function segDist(x, y, p, q) {
    const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy;
    const k = l2 ? Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / l2)) : 0;
    return Math.hypot(x - (p[0] + k * vx), y - (p[1] + k * vy));
  }
  const rot = (x, y, c, s) => [50 + (x - 50) * c - (y - 50) * s, 50 + (x - 50) * s + (y - 50) * c];

  LCStories.define('s17', {
    title: 'はじまりの日の夜空',
    kitTone: 'night',
    html(d) {
      const S = SKYMOD.at(d);
      const one = d.dayOne || {};
      const st = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const day = `${st.getFullYear()}年${st.getMonth() + 1}月${st.getDate()}日（${WD[st.getDay()]}）`;
      const custom = !!d.custom;
      const time = custom ? (one.time || '') : (one.time || '21時30分');        // a buyer may not know the time: none shown
      const placeName = custom ? (one.place ? `${one.place}の空` : '') : COPY.place;
      const coords = SKYMOD.coords(typeof one.lat === 'number' ? one.lat : 35.6613, typeof one.lng === 'number' ? one.lng : 139.668);
      let names = (d.couple && d.couple.names) || 'ゆい & はると';
      if (Array.from(names).length > 24 && d.couple.a && d.couple.b) names = `${d.couple.a.split(/\s+/)[0]} & ${d.couple.b.split(/\s+/)[0]}`;   // long names: first names
      const c0 = Math.cos(START_ANG * rad), s0 = Math.sin(START_ANG * rad);
      const stars = S.names.map((n, i) => {
        const y = n[2] + n[4], p = rot(n[1], y, c0, s0);
        return `<span class="s17-nm" style="left:${p[0].toFixed(2)}%;top:${p[1].toFixed(2)}%"><span class="s17-nm-a s17-nm--${n[3]}" style="--d:${865 + i * 115}ms">` +
          `<span class="s17-nm-t" style="--i:${i}">${esc(n[0])}</span></span></span>`;
      }).join('');
      const sparks = S.spark.map((s, i) => `<g class="s17-sp"><circle class="s17-halo" cx="${s[0]}" cy="${s[1]}" r="${(s[2] * 0.85).toFixed(2)}"/>` +
        `<path class="s17-spk" style="--sd:-${(i * 0.7).toFixed(1)}s" d="${SKYMOD.sparkPath(s[0], s[1], s[2])}"/></g>`).join('');
      const dirs = SKYMOD.DIRS.map((q) => `<span class="s17-dir" style="left:${q[1]}%;top:${q[2]}%">${q[0]}</span>`).join('');
      const sr = S.cons.map((k) => `<button class="s17-sr" type="button" data-pick="${k.id}">${COPY.show}${esc(COPY.labels[k.id] || k.name)}</button>`).join('');
      return `
      <div class="k-scene tone-night s17">
        <div class="s17-glow" aria-hidden="true"></div>
        <i class="wa-washi s17-washi" aria-hidden="true"></i>
        <div class="s17-mistw" aria-hidden="true"><i class="wa-mist s17-mist"></i><i class="wa-mist s17-mist s17-mist--2"></i></div>
        <div class="s17-col">
          <p class="k-kicker wa-ink-in s17-when" style="--d:60ms;--k-dur:1s"><span>${esc(day)}</span>${time ? `<i aria-hidden="true"></i><span>${esc(time)}</span>` : ''}</p>
          <p class="s17-names k-up" style="--d:135ms">${esc(names)}</p>
          <div class="s17-area">
            <div class="s17-chart" data-nonav role="group" aria-label="${esc(COPY.chart(time ? day + ' ' + time : day, custom ? one.place : ''))}">
              <svg class="s17-grid" viewBox="0 0 100 100" aria-hidden="true">${SKYMOD.gridSVG('s17-')}</svg>
              <div class="s17-dirs" aria-hidden="true">${dirs}</div>
              <div class="s17-rot" style="transform:rotate(${START_ANG}deg)" aria-hidden="true">
                <svg class="s17-sky" viewBox="0 0 100 100"><defs>${SKYMOD.glowDef('s17-glowf')}<radialGradient id="s17-hg"><stop offset="0" stop-color="#F6E7C1" stop-opacity=".42"/><stop offset="1" stop-color="#F6E7C1" stop-opacity="0"/></radialGradient><clipPath id="s17-clip"><circle cx="50" cy="50" r="50"/></clipPath></defs>
                  <g class="s17-in" clip-path="url(#s17-clip)">${SKYMOD.starsSVG(S, 's17-tw')}${SKYMOD.triSVG(S, 's17-')}${SKYMOD.consSVG(S, 's17-', 's17-glowf')}${sparks}</g>
                </svg>
              </div>
              <div class="s17-labels" aria-hidden="true">${stars}</div>
              ${sr}
            </div>
          </div>
          <p class="k-hint k-fade s17-hint" style="--d:1386ms"><span class="s17-hint-t">${esc(COPY.hint)}</span></p>
          <h2 class="k-title k-words s17-title" style="--wd:286ms;--ws:50ms;--k-wdur:750ms" aria-label="${esc(COPY.titleLabel)}">${LCKit.wordsHTML(COPY.title)}</h2>
          <span class="s17-rule" aria-hidden="true"></span>
          <p class="s17-place k-up" style="--d:788ms">${placeName ? `<span class="s17-place__a">${esc(placeName)}</span>` : ''}<span class="s17-place__c">${esc(coords)}</span></p>
          <div class="s17-pillw"><button class="k-pill k-pill--inline s17-pill" type="button">${esc(COPY.pill)}</button></div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      if (window.LCKit && LCKit.init) LCKit.init(ctx, el);
      const S = SKYMOD.at(ctx.d);
      const scene = el.querySelector('.s17');
      const chart = el.querySelector('.s17-chart');
      const rotEl = el.querySelector('.s17-rot');
      const labels = el.querySelector('.s17-labels');
      const nameEls = Array.from(el.querySelectorAll('.s17-nm'));
      const conEls = Array.from(el.querySelectorAll('.s17-con'));
      const reduced = !!ctx.reduced;
      const nameBase = S.names.map((n) => [n[1], n[2] + n[4]]);
      const c0 = Math.cos(START_ANG * rad), s0 = Math.sin(START_ANG * rad);
      const namePos = nameBase.map((b) => rot(b[0], b[1], c0, s0));   // where html() put them (left / top %)

      el.querySelector('.s17-pill').addEventListener('click', () => { if (!ctx.paused) ctx.done(); });

      /* ---- rotation state ---- */
      let ang = START_ANG, vel = 0, size = chart.clientWidth || 1, drag = null, cur = null, pick = null, touched = false;
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(() => { size = chart.clientWidth || size; place(); }); ro.observe(chart); }
      ctx.on('leave', () => { if (ro) ro.disconnect(); });

      function place() {
        rotEl.style.transform = `rotate(${ang.toFixed(3)}deg)`;
        const c = Math.cos(ang * rad), s = Math.sin(ang * rad), k = size / 100;
        for (let i = 0; i < nameEls.length; i++) {
          const p = rot(nameBase[i][0], nameBase[i][1], c, s);
          nameEls[i].style.transform = `translate(${((p[0] - namePos[i][0]) * k).toFixed(2)}px, ${((p[1] - namePos[i][1]) * k).toFixed(2)}px)`;
        }
        if (pick) {
          let x0 = 1e9, x1 = -1e9, y0 = 1e9;
          pick.k.pts.forEach((q) => { const p = rot(q[0], q[1], c, s); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); });
          const half = pick.w / 2, pad = size * 0.063;
          const px = Math.max(half - pad, Math.min(size - half + pad, (x0 + x1) / 2 * k));
          const py = Math.max(pick.h - pad * 0.5, (y0 - 2.6) * k);
          pick.el.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
        }
      }
      place();

      ctx.frame((dt) => {
        if (!drag) {
          if (vel) {
            ang += vel * dt;
            vel *= Math.pow(DECAY, dt / 100);
            if (Math.abs(vel) < VMIN) vel = 0;
          } else if (!reduced) ang += DRIFT * dt;
        }
        if (ang > 3600 || ang < -3600) ang %= 360;
        place();
      });

      /* ---- picking ---- */
      function touch() { if (!touched) { touched = true; scene.classList.add('is-touched'); } }
      function select(k) {
        if (cur === k) return;
        if (k) ctx.sfx('shimmer', { gain: 0.7, rate: 1.1 });                 // a faint glint on the chosen figure
        if (pick) {
          const old = pick.el;
          old.classList.add('is-out');
          ctx.later(() => old.remove(), 270);
          pick = null;
        }
        cur = k;
        conEls.forEach((g) => g.classList.toggle('is-on', !!k && g.getAttribute('data-con') === k.id));
        scene.classList.toggle('has-pick', !!k);
        if (k) {
          const p = document.createElement('div');
          p.className = 's17-pick';
          p.innerHTML = `<span class="s17-pick-b">${esc(COPY.labels[k.id] || k.name)}</span>`;
          labels.appendChild(p);
          const b = p.firstChild;
          pick = { el: p, k, w: b.offsetWidth || 80, h: b.offsetHeight || 20 };
        }
        place();
      }
      function hit(cx, cy) {
        const r = chart.getBoundingClientRect();
        if (!r.width) return null;
        const u = (cx - r.left) / r.width * 100, v = (cy - r.top) / r.height * 100;
        const p = rot(u, v, Math.cos(-ang * rad), Math.sin(-ang * rad));
        let best = null, bd = HIT;
        S.cons.forEach((k) => {
          let dd = Infinity;
          k.seg.forEach((sg) => { dd = Math.min(dd, segDist(p[0], p[1], k.pts[sg[0]], k.pts[sg[1]])); });
          k.pts.forEach((q) => { dd = Math.min(dd, Math.hypot(p[0] - q[0], p[1] - q[1])); });
          if (dd < bd) { bd = dd; best = k; }
        });
        return best;
      }
      el.querySelectorAll('.s17-sr').forEach((b) => {
        const k = S.cons.find((c) => c.id === b.getAttribute('data-pick'));
        b.addEventListener('click', () => { if (!ctx.paused) { touch(); select(k); } });
        b.addEventListener('focus', () => { if (!ctx.paused) select(k); });
      });

      /* ---- tap response: a small gold ring spreads where the finger touched the sky ---- */
      function ripple(x, y) {
        const r = chart.getBoundingClientRect();
        if (!r.width) return;
        const s = document.createElement('span');
        s.className = 's17-ripple';
        s.style.left = `${((x - r.left) / r.width * 100).toFixed(2)}%`;
        s.style.top = `${((y - r.top) / r.height * 100).toFixed(2)}%`;
        labels.appendChild(s);
        ctx.later(() => s.remove(), 900);
      }

      /* ---- drag to rotate (1:1 about the centre) + inertia ---- */
      chart.addEventListener('pointerdown', (e) => {
        if (ctx.paused || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const r = chart.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, now = performance.now();
        drag = { id: e.pointerId, cx, cy, r: r.width / 2, a: Math.atan2(e.clientY - cy, e.clientX - cx), x0: e.clientX, y0: e.clientY, t0: now, moved: false, hist: [[now, ang]] };
        vel = 0;
        try { chart.setPointerCapture(e.pointerId); } catch (_) { /* no capture */ }
        chart.classList.add('is-grab');
      });
      chart.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.cx, dy = e.clientY - drag.cy, a = Math.atan2(dy, dx);
        if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) { drag.moved = true; touch(); }
        if (Math.hypot(dx, dy) > drag.r * 0.08) {          // the angle is meaningless right at the centre
          let da = a - drag.a;
          if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
          if (drag.moved) ang += da / rad;
        }
        drag.a = a;
        const now = performance.now();
        drag.hist.push([now, ang]); if (drag.hist.length > 8) drag.hist.shift();
        place();
      });
      function end(e, cancel) {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const g = drag, now = performance.now();
        drag = null;
        chart.classList.remove('is-grab');
        if (cancel) { vel = 0; return; }
        if (!g.moved) {
          if (now - g.t0 < 650) { touch(); ripple(e.clientX, e.clientY); select(hit(e.clientX, e.clientY)); }
          return;
        }
        const h = g.hist, last = h[h.length - 1];
        let first = h[0];
        for (let i = h.length - 1; i >= 0; i--) { first = h[i]; if (last[0] - h[i][0] >= 80) break; }
        const span = last[0] - first[0];
        vel = (!reduced && span > 0 && now - last[0] < 90) ? (last[1] - first[1]) / span : 0;
        vel = Math.max(-VMAX, Math.min(VMAX, vel));
        if (Math.abs(vel) < VMIN) vel = 0;
      }
      chart.addEventListener('pointerup', (e) => end(e, false));
      chart.addEventListener('pointercancel', (e) => end(e, true));
      chart.addEventListener('lostpointercapture', (e) => { if (drag && e.pointerId === drag.id) end(e, false); });
    },
  });
})();
