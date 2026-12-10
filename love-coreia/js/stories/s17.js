/* Love Cupido · stories · s17 · "1일의 밤하늘" (gated, controls 'skip')
   The sky over Seoul (연남동) on 2023-03-14 at 21:30 KST, as a star chart you can turn with a finger. Same sky as
   s16, styled after 천상열차분야지도 (fine gold lines on deep indigo). Northern sky: the drift runs counter-clockwise.
   Layout (390x844): date kicker 82 · names 106 · chart 218 (346 sq.) · hint 629 · title 657 · rule 717 · place 728
   · pill 764. Timeline (story clock, t = 0 = start of the heart wipe from the s16 chart centre):
       0  sky fades in (600 ms ease-out), slow clockwise drift .26°/s from then on
      30  date kicker up · 135 names up · 286 + 50n title words rise (750 ms) · 688 rule opens from the centre
     788  place line up · 865 / 980 / 1095 star names fade in · 1086 pill (opacity 500 ms, y 680 ms) · 1386 hint -> .55
   Interaction: drag rotates 1:1 about the chart centre; release keeps the angular speed and loses 15 % of it every
   100 ms, stopping under 4°/s, then the drift resumes. Tap a constellation: its figure brightens, the others and the
   star names dim, and a label pill rises above it (follows the rotation). Tap another: the old pill leaves upwards
   while the new one rises. Tap empty sky: deselect, names come back one after the other. First touch hides the hint.
   All motion runs on ctx.frame / CSS (pause-safe); reduced motion: no drift, no inertia, no twinkle. */
(() => {
  'use strict';

  /* ---------- copy ---------- */
  const COPY = {
    hint: '하늘을 돌려봐 · 별자리를 눌러봐',
    title: '모든 게 달라진\n그날 밤의 하늘',
    titleLabel: '모든 게 달라진 그날 밤의 하늘',
    pill: '다음으로',
    chart: (when) => `${when}, 서울 연남동의 밤하늘. 끌어서 돌릴 수 있어.`,
    labels: { dipper: '북두칠성', orion: '오리온자리', leo: '사자자리' },
    show: (label) => `${label} 보기`,
  };

  /* ---------- the sky of day one (shared block: identical in s16.js and s17.js) ----------
     Demo: real sky over Seoul (연남동, 37.5626 N 126.9254 E) on 2023-03-14 at 21:30 KST = 12:30 UTC (Korea is UTC+9, no DST;
     LST 8.42 h, J2000 positions precessed to 2023): bright stars (mag <= 3.5, alt > 1°) by altitude / azimuth,
     azimuthal-equidistant chart in a 0..100 box, zenith in the centre, north up, east on the left.
     Constellation figures are drawn at 1.15-2.9x their true size around their real centre so they read on a phone.
     main: [x, y, r, alpha] · cons: figure points [x, y, r], path, centre/radius, segments · names: [label, x, y,
     side, dy] · spark: [x, y, size]. A buyer's gift gets the same kind of chart from skyOf(d) (real sidereal time and
     latitude of day one, d.n.starMap), plus the sun / moon when they were up. Whichever story file loads first
     defines window.LCSkyDay1. */
  const SKYMOD = window.LCSkyDay1 || (window.LCSkyDay1 = (() => {
    const SKY = {"main":[[65.34,79.02,0.99,1.0],[8.58,39.57,0.84,1.0],[67.15,40.49,0.83,1.0],[81.16,72.93,0.83,0.99],[56.51,67.7,0.8,0.96],[69.13,61.51,0.79,0.94],[79.8,53.43,0.75,0.89],[4.79,64.62,0.74,0.87],[54.73,55.1,0.72,0.85],[36.03,63.6,0.7,0.82],[63.16,86.31,0.69,0.8],[55.79,52.82,0.68,0.79],[75.99,60.04,0.67,0.78],[71.03,50.1,0.67,0.78],[75.02,68.03,0.67,0.77],[30.83,30.66,0.66,0.76],[74.09,69.08,0.66,0.76],[41.95,34.3,0.66,0.76],[72.91,31.41,0.66,0.76],[61.71,84.99,0.65,0.75],[52.09,97.2,0.65,0.75],[23.01,28.66,0.65,0.75],[63.77,43.02,0.64,0.74],[64.35,60.04,0.64,0.74],[50.4,20.91,0.64,0.73],[68.82,79.15,0.64,0.73],[40.26,75.21,0.64,0.73],[90.87,34.01,0.63,0.73],[85.16,21.66,0.63,0.72],[39.77,20.74,0.63,0.72],[35.21,57.84,0.63,0.72],[73.38,76.89,0.62,0.71],[80.15,26.46,0.62,0.71],[78.29,33.49,0.62,0.71],[20.51,55.94,0.62,0.71],[43.7,94.95,0.61,0.7],[28.37,28.49,0.61,0.69],[75.84,66.84,0.61,0.69],[8.93,24.92,0.61,0.69],[32.18,6.12,0.61,0.69],[70.7,16.18,0.61,0.69],[53.06,93.1,0.61,0.69],[67.96,13.9,0.6,0.69],[39.88,37.98,0.6,0.68],[10.78,31.93,0.6,0.68],[34.01,36.62,0.59,0.67],[59.24,86.85,0.59,0.66],[68.31,17.53,0.59,0.66],[54.79,6.28,0.58,0.66],[94.33,51.95,0.58,0.65],[27.18,54.46,0.58,0.65],[76.49,77.31,0.57,0.65],[14.37,74.21,0.57,0.64],[65.52,47.13,0.57,0.64],[93.0,33.5,0.57,0.64],[11.5,77.13,0.57,0.64],[69.0,19.68,0.56,0.63],[9.97,42.58,0.56,0.63],[72.87,45.9,0.56,0.63],[60.05,91.18,0.56,0.63],[12.39,61.89,0.56,0.62],[32.88,15.28,0.56,0.62],[30.52,8.53,0.55,0.62],[79.43,68.3,0.55,0.62],[12.72,52.45,0.55,0.61],[77.2,78.94,0.55,0.61],[79.13,41.79,0.55,0.61],[65.49,56.11,0.54,0.6],[82.69,45.16,0.54,0.6],[75.52,38.22,0.54,0.6],[58.14,65.81,0.54,0.6],[23.23,38.59,0.54,0.6],[71.77,28.63,0.54,0.6],[12.31,72.65,0.54,0.59],[90.44,69.06,0.54,0.59],[40.96,56.47,0.53,0.59],[69.06,40.77,0.53,0.59],[38.4,19.52,0.53,0.59],[71.32,54.81,0.53,0.59],[15.16,77.92,0.53,0.59],[34.14,42.37,0.53,0.58],[72.98,33.65,0.53,0.58],[69.0,86.2,0.53,0.58],[62.58,83.45,0.53,0.58],[17.71,29.17,0.53,0.58],[37.87,45.87,0.53,0.58],[62.54,55.39,0.52,0.58],[44.95,9.29,0.52,0.58],[46.67,44.06,0.52,0.57],[44.01,41.6,0.51,0.56],[56.18,16.69,0.51,0.56],[30.05,19.6,0.5,0.54],[34.11,33.07,0.5,0.54],[66.5,55.8,0.5,0.54],[26.03,57.88,0.5,0.54],[63.69,62.24,0.49,0.54],[49.51,37.17,0.49,0.53],[66.85,21.35,0.49,0.53],[72.95,57.61,0.49,0.53],[36.27,55.6,0.49,0.53],[38.64,45.27,0.49,0.53],[30.33,47.92,0.49,0.53],[36.77,60.42,0.49,0.53],[18.14,25.08,0.49,0.53],[51.06,65.8,0.49,0.53],[58.28,58.06,0.49,0.53]],"cons":[{"id":"dipper","name":"북두칠성","pts":[[23.01,28.66,0.75],[28.37,28.49,0.69],[30.83,30.66,0.76],[34.11,33.07,0.59],[34.01,36.62,0.67],[39.88,37.98,0.68],[41.95,34.3,0.76]],"d":"M 23.01 28.66 L 28.37 28.49 L 30.83 30.66 L 34.11 33.07 L 34.01 36.62 L 39.88 37.98 L 41.95 34.3 L 34.11 33.07","c":[33.16,32.83,10.98],"seg":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},{"id":"orion","name":"오리온자리","pts":[[72.95,57.61,0.59],[69.13,61.51,0.94],[75.99,60.04,0.78],[75.84,66.84,0.69],[75.02,68.03,0.77],[74.09,69.08,0.76],[73.38,76.89,0.71],[81.16,72.93,0.99]],"d":"M 69.13 61.51 L 72.95 57.61 L 75.99 60.04 M 69.13 61.51 L 74.09 69.08 L 75.02 68.03 L 75.84 66.84 L 75.99 60.04 M 74.09 69.08 L 73.38 76.89 M 75.84 66.84 L 81.16 72.93","c":[74.7,66.61,10.36],"seg":[[1,0],[0,2],[1,5],[5,4],[4,3],[3,2],[5,6],[3,7]]},{"id":"leo","name":"사자자리","pts":[[40.96,56.47,0.59],[36.27,55.6,0.59],[35.21,57.84,0.72],[36.77,60.42,0.59],[36.03,63.6,0.82],[26.03,57.88,0.59],[20.51,55.94,0.71],[27.18,54.46,0.65]],"d":"M 40.96 56.47 L 36.27 55.6 L 35.21 57.84 L 36.77 60.42 L 36.03 63.6 L 26.03 57.88 L 20.51 55.94 L 27.18 54.46 L 35.21 57.84","c":[32.37,57.78,12.0],"seg":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,2]]}],"names":[["시리우스",65.34,79.02,"l",0],["북극성",50.4,20.91,"r",0],["카펠라",67.15,40.49,"r",-0.9]],"spark":[[65.34,79.02,3.17],[8.58,39.57,2.7],[67.15,40.49,2.66],[81.16,72.93,2.64],[56.51,67.7,2.57]]};
    const r2 = (v) => Math.round(v * 100) / 100;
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
    /* main stars as svg circles; about a third twinkle (alpha -> 40 %) with their own period and phase */
    function starsSVG(cls, sky) {
      return (sky || SKY).main.map((m, i) => {
        const tw = i % 3 === 1 && i > 4, q = dot(m);
        const st = tw ? ` class="${cls}" style="--a:${q.a};--tw:${(2.5 + ((i * 7) % 29) / 10).toFixed(1)}s;--td:-${((i * 13) % 40) / 10}s"` : '';
        return `<circle cx="${m[0]}" cy="${m[1]}" r="${q.r}" fill="#fff" opacity="${q.a}"${st}/>`;
      }).join('');
    }
    /* four-point glint: long vertical arms, shorter horizontal ones, concave sides, soft halo */
    function sparkPath(x, y, s) {
      const v = s, h = s * 0.72, k = s * 0.07;
      return `M${r2(x)} ${r2(y - v)}Q${r2(x + k)} ${r2(y - k)} ${r2(x + h)} ${r2(y)}Q${r2(x + k)} ${r2(y + k)} ${r2(x)} ${r2(y + v)}` +
        `Q${r2(x - k)} ${r2(y + k)} ${r2(x - h)} ${r2(y)}Q${r2(x - k)} ${r2(y - k)} ${r2(x)} ${r2(y - v)}Z`;
    }
    /* chart grid in the manner of 천상열차분야지도: 28 rays (the 28 lunar mansions, 이십팔수), rings at 1/4, 1/2, 3/4,
       outer rim drawn from 12 o'clock with a fine inner rim */
    function gridSVG(p) {
      let s = '';
      for (let i = 0; i < 28; i++) s += `<line class="${p}ray" x1="50" y1="50" x2="50" y2="0" pathLength="1" transform="rotate(${(i * 360 / 28).toFixed(3)} 50 50)" style="--i:${i}"/>`;
      s += `<circle class="${p}rim2" cx="50" cy="50" r="48.6"/>`;
      [12.5, 25, 37.5].forEach((r, i) => { s += `<circle class="${p}ring ${p}ring--${i + 1}" cx="50" cy="50" r="${r}"/>`; });
      s += `<path class="${p}rim" d="M50 0A50 50 0 1 1 49.999 0" pathLength="1"/>`;
      return s;
    }
    /* constellation groups: one path (drawn with pathLength) + member stars (popped in path order) */
    function consSVG(p, filterId, sky) {
      return (sky || SKY).cons.map((c, ci) => `<g class="${p}con" data-con="${c.id}" style="--ci:${ci};filter:url(#${filterId})">` +
        `<path class="${p}cl" d="${c.d}" pathLength="1"/>` +
        c.pts.map((q, i) => `<circle class="${p}cs" cx="${q[0]}" cy="${q[1]}" r="${r2(0.32 + (q[2] - 0.59) * 0.9)}" style="--k:${i};--n:${c.pts.length}"/>`).join('') +
        `</g>`).join('');
    }
    const glowDef = (id) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".16" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    /* "북위 37°34′ 동경 126°56′" from decimal degrees */
    function coords(lat, lng) {
      const f = (v, pos, neg) => { const a = Math.abs(v), dg = Math.floor(a), mn = Math.round((a - dg) * 60);
        return `${v < 0 ? neg : pos} ${dg}°${String(mn).padStart(2, '0')}′`; };
      return `${f(lat, '북위', '남위')} ${f(lng, '동경', '서경')}`;
    }

    /* ---------- a buyer's sky: the same kind of chart, computed for the real instant and city ----------
       Bright-star catalogue (J2000: RA hours, Dec degrees, magnitude, key) and a few figures (Korean names). */
    const CAT = [
      [6.7525, -16.716, -1.46, 'sir'], [6.3992, -52.696, -0.74, 'can'], [14.2610, 19.182, -0.05, 'arc'], [14.6600, -60.835, -0.27, 'acen'],
      [18.6156, 38.784, 0.03, 'veg'], [5.2782, 45.998, 0.08, 'cap'], [5.2423, -8.202, 0.13, 'rig'], [7.6550, 5.225, 0.34, 'pro'],
      [1.6286, -57.237, 0.46, 'ach'], [5.9195, 7.407, 0.50, 'bet'], [14.0637, -60.373, 0.61, 'had'], [19.8464, 8.868, 0.76, 'alt'],
      [12.4433, -63.099, 0.77, 'acr'], [4.5987, 16.509, 0.86, 'ald'], [16.4901, -26.432, 0.96, 'ant'], [13.4199, -11.161, 0.97, 'spi'],
      [7.7553, 28.026, 1.14, 'pol'], [22.9608, -29.622, 1.16, 'fom'], [20.6905, 45.280, 1.25, 'den'], [12.7953, -59.689, 1.25, 'mim'],
      [10.1395, 11.967, 1.35, 'reg'], [6.9771, -28.972, 1.50, 'adh'], [7.5767, 31.888, 1.58, 'cas'], [12.5194, -57.113, 1.63, 'gac'],
      [17.5601, -37.104, 1.62, 'sha'], [5.4189, 6.350, 1.64, 'bel'], [5.4382, 28.608, 1.65, 'eln'], [9.2200, -69.717, 1.68, 'mia'],
      [5.6036, -1.202, 1.69, 'alm'], [22.1372, -46.961, 1.74, 'aln'], [5.6793, -1.943, 1.77, 'alk'], [12.9005, 55.960, 1.77, 'ali'],
      [11.0621, 61.751, 1.79, 'dub'], [3.4054, 49.861, 1.79, 'mir'], [7.1399, -26.393, 1.83, 'wez'], [8.1590, -47.337, 1.83, 'reo'],
      [17.6220, -42.998, 1.86, 'sar'], [18.4029, -34.385, 1.85, 'kau'], [8.3752, -59.510, 1.86, 'avi'], [13.7923, 49.313, 1.86, 'alkd'],
      [5.9921, 44.948, 1.90, 'men'], [16.8111, -69.028, 1.92, 'atr'], [6.6285, 16.399, 1.93, 'alh'], [20.4275, -56.735, 1.94, 'pea'],
      [8.7451, -54.709, 1.95, 'dvel'], [6.3783, -17.956, 1.98, 'mrz'], [9.4598, -8.659, 1.98, 'alph'], [2.5303, 89.264, 1.98, 'pls'],
      [2.1196, 23.462, 2.00, 'ham'], [10.3329, 19.842, 2.08, 'alg'], [0.7265, -17.987, 2.04, 'dip'], [18.9211, -26.297, 2.05, 'nun'],
      [14.1114, -36.370, 2.06, 'mnk'], [1.1622, 35.621, 2.05, 'mra'], [0.1398, 29.091, 2.06, 'alp'], [17.5822, 12.560, 2.08, 'ras'],
      [14.8451, 74.155, 2.08, 'koc'], [5.7959, -9.670, 2.09, 'sai'], [11.8177, 14.572, 2.13, 'dnb'], [3.1361, 40.956, 2.12, 'agl'],
      [22.7111, -46.885, 2.07, 'tia'], [12.6919, -48.960, 2.17, 'gcen'], [8.0597, -40.003, 2.21, 'nao'], [9.2848, -59.275, 2.21, 'asp'],
      [15.5781, 26.715, 2.22, 'gem'], [9.1333, -43.433, 2.21, 'suh'], [13.3988, 54.925, 2.23, 'miz'], [20.3705, 40.257, 2.23, 'sad'],
      [0.6751, 56.537, 2.24, 'sch'], [17.9434, 51.489, 2.24, 'elt'], [5.5334, -0.299, 2.23, 'mnt'], [0.1529, 59.150, 2.28, 'cph'],
      [16.0056, -22.622, 2.29, 'dsc'], [16.8361, -34.293, 2.29, 'esco'], [13.6648, -53.466, 2.30, 'ecen'], [14.6988, -47.388, 2.30, 'alup'],
      [14.5918, -42.158, 2.31, 'hcen'], [11.0307, 56.382, 2.37, 'mrk'], [14.7498, 27.074, 2.37, 'iza'], [21.7364, 9.875, 2.38, 'eni'],
      [17.7081, -39.030, 2.39, 'gir'], [0.4381, -42.306, 2.40, 'ank'], [11.8972, 53.695, 2.44, 'phe'], [17.1730, -15.725, 2.43, 'sab'],
      [23.0629, 28.083, 2.42, 'sht'], [7.4016, -29.303, 2.45, 'alu'], [21.3097, 62.586, 2.45, 'ald2'], [9.3680, -55.011, 2.47, 'kvel'],
      [20.7702, 33.970, 2.48, 'gie'], [23.0794, 15.205, 2.48, 'mkb'], [3.0380, 4.090, 2.54, 'mkr'], [11.2351, 20.524, 2.56, 'zos'],
      [16.0906, -19.806, 2.56, 'acb'], [5.5455, -17.822, 2.58, 'arn'], [12.1393, -50.722, 2.52, 'dcen'], [12.2634, -17.542, 2.59, 'gcrv'],
      [13.9257, -47.288, 2.55, 'zcen'], [15.7378, 6.426, 2.63, 'unu'], [1.4303, 60.235, 2.68, 'ruc'], [0.9451, 60.717, 2.39, 'gcas'],
      [12.5731, -23.397, 2.65, 'kra'], [12.4977, -16.515, 2.94, 'agr'], [12.2524, -58.749, 2.79, 'dcru'], [16.5980, -28.216, 2.82, 'tsco'],
      [16.3531, -25.593, 2.89, 'ssco'], [16.8645, -38.047, 3.00, 'msco'], [17.2025, -43.239, 3.30, 'hsco'], [17.7930, -40.127, 3.00, 'isco'],
      [9.7642, 23.774, 2.98, 'eleo'], [9.8794, 26.007, 3.88, 'mleo'], [10.2782, 23.417, 3.44, 'zleo'], [10.1222, 16.763, 3.48, 'hleo'],
      [11.2373, 15.430, 3.33, 'tleo'], [19.7496, 45.131, 2.87, 'dcyg'], [19.5120, 27.960, 3.08, 'alb'], [1.9066, 63.670, 3.38, 'seg'],
      [19.0435, -29.880, 2.60, 'asc'], [18.3499, -29.828, 2.70, 'kme'], [18.4661, -25.422, 2.81, 'kbo'], [18.7609, -26.991, 3.17, 'psgr'],
      [18.0968, -30.424, 2.99, 'nas'], [19.1157, -27.670, 3.32, 'tsgr'], [12.1688, -22.620, 3.00, 'ecrv'], [0.2206, 15.184, 2.83, 'agb'],
      [1.9795, -61.570, 2.86, 'ahyi'], [0.4291, -77.255, 2.80, 'bhyi'], [22.3083, -60.259, 2.86, 'atuc'], [7.2858, -37.097, 2.70, 'ppup'],
      [8.1258, -24.304, 2.81, 'rpup'], [15.2834, -9.383, 2.61, 'zbs'], [14.8480, -16.042, 2.75, 'zbg'], [13.0363, 10.959, 2.83, 'vin'],
      [12.6943, -1.449, 2.74, 'por'], [12.9338, 38.318, 2.89, 'cor'], [13.9114, 18.398, 2.68, 'muf'], [17.5072, 52.301, 2.79, 'ras2'],
      [16.5037, 21.490, 2.77, 'kor'], [16.6881, 31.603, 2.81, 'zher'], [17.7245, 4.567, 2.76, 'ceb'], [16.6194, -10.567, 2.56, 'zoph'],
      [16.2391, -3.694, 2.74, 'yed'], [19.7710, 10.613, 2.72, 'tar'], [21.5260, -5.571, 2.87, 'sds'], [22.0964, -0.320, 2.95, 'sdm'],
      [21.7840, -16.127, 2.85, 'dalg'], [15.9191, -63.430, 2.85, 'btra'], [15.3152, -68.679, 2.89, 'gtra'], [17.5302, -49.876, 2.84, 'aara'],
      [17.4217, -55.530, 2.85, 'bara'], [10.7159, -64.394, 2.76, 'tcar'], [12.6197, -69.136, 2.69, 'amus'], [14.9755, -43.134, 2.68, 'blup'],
      [15.5858, -41.167, 2.78, 'glup'], [5.9954, 37.213, 2.62, 'taur'], [4.9498, 33.166, 2.69, 'has'], [3.0799, 53.506, 2.93, 'gper'],
      [2.0650, 42.330, 2.10, 'alm2'], [12.2571, 57.033, 3.31, 'meg'], [1.9107, 20.808, 2.64, 'she'], [3.7914, 24.105, 2.87, 'alc'],
      [6.3827, 22.514, 2.88, 'tej'], [5.5856, 9.934, 3.39, 'mei'],
    ];
    const LABEL = { sir: '시리우스', can: '카노푸스', arc: '아르크투루스', acen: '알파 센타우리', veg: '직녀성', cap: '카펠라', rig: '리겔',
      pro: '프로키온', ach: '아케르나르', bet: '베텔게우스', had: '하다르', alt: '견우성', acr: '아크룩스', ald: '알데바란', ant: '안타레스',
      spi: '스피카', pol: '폴룩스', fom: '포말하우트', den: '데네브', reg: '레굴루스', cas: '카스토르', pls: '북극성' };
    const FIG = [
      { id: 'dipper', name: '북두칠성', m: ['dub', 'mrk', 'phe', 'meg', 'ali', 'miz', 'alkd'], seg: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]], f: 1.2, w: 12 },
      { id: 'orion', name: '오리온자리', m: ['bet', 'bel', 'mnt', 'alm', 'alk', 'sai', 'rig'], seg: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [2, 6]], f: 1.3, w: 12 },
      { id: 'cas', name: '카시오페이아자리', m: ['cph', 'sch', 'gcas', 'ruc', 'seg'], seg: [[0, 1], [1, 2], [2, 3], [3, 4]], f: 1.6, w: 8 },
      { id: 'crux', name: '남십자자리', m: ['gac', 'acr', 'mim', 'dcru'], seg: [[0, 1], [2, 3]], f: 2.6, w: 14 },
      { id: 'leo', name: '사자자리', m: ['dnb', 'zos', 'tleo', 'reg', 'hleo', 'alg', 'zleo', 'mleo', 'eleo'], seg: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [5, 1]], f: 1.15, w: 6 },
      { id: 'sco', name: '전갈자리', m: ['acb', 'dsc', 'ssco', 'ant', 'tsco', 'esco', 'msco', 'hsco', 'sar', 'isco', 'gir', 'sha'], seg: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11]], f: 1.15, w: 8 },
      { id: 'tri', name: '여름철 대삼각형', m: ['veg', 'den', 'alt'], seg: [[0, 1], [1, 2], [2, 0]], f: 1, w: 6 },
      { id: 'cyg', name: '백조자리', m: ['den', 'sad', 'alb', 'gie', 'dcyg'], seg: [[0, 1], [1, 2], [3, 1], [1, 4]], f: 1.2, w: 5 },
      { id: 'sgr', name: '궁수자리', m: ['nas', 'kme', 'kau', 'kbo', 'psgr', 'nun', 'tsgr', 'asc'], seg: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 1], [4, 5], [5, 6], [6, 7], [7, 4], [7, 2]], f: 1.25, w: 4 },
      { id: 'peg', name: '페가수스 사각형', m: ['mkb', 'sht', 'alp', 'agb'], seg: [[0, 1], [1, 2], [2, 3], [3, 0]], f: 1, w: 3 },
      { id: 'cma', name: '큰개자리', m: ['mrz', 'sir', 'wez', 'adh', 'alu'], seg: [[0, 1], [1, 2], [2, 3], [2, 4]], f: 1.3, w: 2 },
      { id: 'cen', name: '켄타우루스자리', m: ['acen', 'had', 'ecen', 'zcen', 'mnk', 'hcen', 'gcen', 'dcen'], seg: [[0, 1], [1, 2], [2, 6], [6, 7], [2, 3], [3, 4], [3, 5]], f: 1, w: 2 },
    ];
    const KEY = {}; CAT.forEach((s, i) => { KEY[s[3]] = i; });
    const D2R = Math.PI / 180;
    const sizeOf = (mag) => Math.max(0.49, Math.min(0.99, 0.99 - (mag + 1.46) * 0.11));
    const alphaOf = (r) => r2(Math.min(1, 0.53 + (r - 0.49) * 1.375));
    /* alt / az (deg, az from north through east) -> chart box (north up, east on the left) */
    const proj = (alt, az) => { const rho = (90 - alt) / 90 * 50; return [50 - rho * Math.sin(az * D2R), 50 - rho * Math.cos(az * D2R)]; };
    function altAz(raDeg, decDeg, lstDeg, lat) {
      const sl = Math.sin(lat * D2R), cl = Math.cos(lat * D2R), H = (lstDeg - raDeg) * D2R, dec = decDeg * D2R;
      const alt = Math.asin(sl * Math.sin(dec) + cl * Math.cos(dec) * Math.cos(H)) / D2R;
      const az = (Math.atan2(Math.sin(H), Math.cos(H) * sl - Math.tan(dec) * cl) / D2R + 180 + 360) % 360;
      return { alt, az };
    }
    function skyFor(lstDeg, lat) {
      const P = CAT.map((s) => {
        const q = altAz(s[0] * 15, s[1], lstDeg, lat), xy = proj(q.alt, q.az);
        return { x: xy[0], y: xy[1], alt: q.alt, r: sizeOf(s[2]), key: s[3] };
      });
      /* figures: all members well above the horizon; best = high in the sky (+ the famous ones); no overlaps */
      const cand = FIG.map((F) => {
        const ms = F.m.map((k) => P[KEY[k]]);
        if (ms.some((q) => q.alt < 8)) return null;
        const cx = ms.reduce((a, q) => a + q.x, 0) / ms.length, cy = ms.reduce((a, q) => a + q.y, 0) / ms.length;
        let f = F.f, R = 0;
        ms.forEach((q) => { R = Math.max(R, Math.hypot(q.x - cx, q.y - cy)); });
        while (f > 1 && Math.hypot(cx - 50, cy - 50) + R * f > 47) f -= 0.05;   // keep the drawn figure inside the chart
        const alt = ms.reduce((a, q) => a + q.alt, 0) / ms.length;
        return { F, ms, cx, cy, f, R: R * f, score: alt + F.w };
      }).filter(Boolean).sort((a, b) => b.score - a.score);
      const figs = [];
      cand.forEach((c) => { if (figs.length < 3 && figs.every((o) => Math.hypot(o.cx - c.cx, o.cy - c.cy) > (o.R + c.R) * 0.9 + 3 && !o.F.m.some((k) => c.F.m.includes(k)))) figs.push(c); });
      const moved = {};
      const cons = figs.map((c) => {
        const pts = c.ms.map((q) => { const x = r2(c.cx + (q.x - c.cx) * c.f), y = r2(c.cy + (q.y - c.cy) * c.f); moved[q.key] = [x, y]; return [x, y, r2(Math.min(0.99, q.r + 0.08))]; });
        const d = c.F.seg.map(([a, b]) => `M ${pts[a][0]} ${pts[a][1]} L ${pts[b][0]} ${pts[b][1]}`).join(' ');
        return { id: c.F.id, name: c.F.name, pts, d, c: [r2(c.cx), r2(c.cy), r2(c.R)], seg: c.F.seg };
      });
      const segD = (x, y, p, q) => { const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy, k = l2 ? Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / l2)) : 0; return Math.hypot(x - (p[0] + k * vx), y - (p[1] + k * vy)); };
      const nearFig = (x, y) => cons.some((k) => k.seg.some(([a, b]) => segD(x, y, k.pts[a], k.pts[b]) < 1.8));
      const main = [];
      P.forEach((q) => {
        if (q.alt <= 0.5) return;
        const m = moved[q.key];
        if (!m && nearFig(q.x, q.y)) return;                                   // keep the figure lines clean
        main.push([m ? m[0] : r2(q.x), m ? m[1] : r2(q.y), r2(q.r), alphaOf(q.r)]);
      });
      main.sort((a, b) => b[2] - a[2]);
      /* names: the brightest named stars that are up, away from the figures and from each other */
      const names = [];
      P.filter((q) => LABEL[q.key] && q.alt > 12 && !moved[q.key]).sort((a, b) => b.r - a.r).forEach((q) => {
        if (names.length >= 3) return;
        if (cons.some((k) => Math.hypot(q.x - k.c[0], q.y - k.c[1]) < k.c[2] + 4)) return;
        if (names.some((n) => Math.hypot(q.x - n[1], q.y - n[2]) < 14)) return;
        // label on the side where it stays inside the chart and off the figure lines (none: no label)
        const w = Array.from(LABEL[q.key]).length * 3.4 + 2, inRect = (x, y, x0, x1) => x >= x0 - 1 && x <= x1 + 1 && Math.abs(y - q.y) < 2.6;
        const clear = (x0, x1) => Math.hypot((x0 < 50 ? x0 : x1) - 50, q.y - 50) < 48 && !cons.some((k) => k.pts.some((p) => inRect(p[0], p[1], x0, x1)) ||
          k.seg.some(([a, b]) => { for (let t = 0; t <= 1; t += 0.1) { if (inRect(k.pts[a][0] + (k.pts[b][0] - k.pts[a][0]) * t, k.pts[a][1] + (k.pts[b][1] - k.pts[a][1]) * t, x0, x1)) return true; } return false; }));
        const pref = q.x > 62 || (q.x > 36 && q.x < 50) ? ['l', 'r'] : ['r', 'l'];
        const side = pref.find((sd) => (sd === 'r' ? clear(q.x + 2, q.x + 2 + w) : clear(q.x - 2 - w, q.x - 2)));
        if (side) names.push([LABEL[q.key], r2(q.x), r2(q.y), side, 0]);
      });
      const spark = main.slice(0, 5).map((m) => [m[0], m[1], r2(m[2] * 3.19)]);
      return { main, cons, names, spark };
    }
    /* sun and moon on the chart (only when above the horizon), as small svg discs */
    function bodiesSVG(sky, p) {
      if (!sky || !sky.bodies) return '';
      return sky.bodies.map((b) => (b.kind === 'sun'
        ? `<g class="${p}sun"><circle cx="${b.x}" cy="${b.y}" r="5.2" fill="#F2BE3C" opacity=".16"/><circle cx="${b.x}" cy="${b.y}" r="3.1" fill="#F2BE3C" opacity=".3"/>` +
          `${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="${b.x}" y1="${r2(b.y - 2.3)}" x2="${b.x}" y2="${r2(b.y - 3.4)}" stroke="#F7E3A3" stroke-width=".28" stroke-linecap="round" transform="rotate(${i * 45} ${b.x} ${b.y})"/>`).join('')}` +
          `<circle cx="${b.x}" cy="${b.y}" r="1.7" fill="#F7E3A3"/></g>`
        : `<g class="${p}moon"><circle cx="${b.x}" cy="${b.y}" r="3.4" fill="#F3EED8" opacity=".12"/><circle cx="${b.x}" cy="${b.y}" r="1.45" fill="#F3EED8" opacity=".92"/></g>`)).join('');
    }
    /* the chart for this gift: the demo keeps SKY; a buyer's comes from the real sidereal time and latitude of
       day one (d.n.starMap). No time of day given: the adapter uses 12:00, so the sky is turned to 21:00 of that
       day (+9 h of sidereal time), the "night" of day one. word: 밤 / 새벽 / 아침 / 낮 / 저녁 for the copy. */
    const CACHE = {};
    function skyOf(d) {
      if (!d || !d.custom) return SKY;
      const sm = d.n && d.n.starMap, one = d.dayOne || {};
      if (!sm || typeof sm.lstDeg !== 'number' || typeof sm.lat !== 'number') return SKY;
      const hasTime = !!one.time;
      const lst = ((sm.lstDeg + (hasTime ? 0 : 9 * 15.0411)) % 360 + 360) % 360, lat = sm.lat;
      const k = lst.toFixed(3) + '|' + lat + '|' + (sm.sun && sm.sun.ra) + '|' + (sm.moon && sm.moon.ra);
      if (CACHE[k]) return CACHE[k];
      const sky = skyFor(lst, lat);
      const sun = sm.sun ? altAz(sm.sun.ra, sm.sun.dec, lst, lat) : { alt: -30, az: 0 };
      const moon = sm.moon ? altAz(sm.moon.ra, sm.moon.dec, lst, lat) : { alt: -30, az: 0 };
      sky.bodies = [];
      if (sun.alt > -0.8) { const xy = proj(Math.max(0, sun.alt), sun.az); sky.bodies.push({ kind: 'sun', x: r2(xy[0]), y: r2(xy[1]) }); }
      if (moon.alt > -0.8) { const xy = proj(Math.max(0, moon.alt), moon.az); sky.bodies.push({ kind: 'moon', x: r2(xy[0]), y: r2(xy[1]) }); }
      const night = sun.alt < -6, h = d.start instanceof Date ? d.start.getHours() : 21;
      sky.night = night;
      sky.word = !hasTime ? '밤' : night ? (h < 5 ? '새벽' : '밤') : (h < 6 ? '새벽' : h < 10 ? '아침' : h < 17 ? '낮' : '저녁');
      return (CACHE[k] = sky);
    }
    return { SKY, dot, field, polar, starsSVG, sparkPath, gridSVG, consSVG, glowDef, coords, skyFor, skyOf, bodiesSVG };
  })());
  /* ---------- end of the shared block ---------- */

  /* ---------- motion constants (reference) ---------- */
  const DRIFT = -0.26 / 1000;     // deg per ms, counter-clockwise (northern sky)
  const DECAY = 0.85;             // angular speed kept per 100 ms after release
  const VMIN = 0.004;             // deg/ms (4°/s): inertia stops below this
  const VMAX = 1.4;               // deg/ms cap for wild flicks
  const START_ANG = -0.47;        // where the s16 sky had drifted to when it handed over
  const HIT = 6.5;                // tap radius around a figure, in chart units (0..100)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rad = Math.PI / 180;
  function segDist(x, y, p, q) {
    const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy;
    const k = l2 ? Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / l2)) : 0;
    return Math.hypot(x - (p[0] + k * vx), y - (p[1] + k * vy));
  }
  const rot = (x, y, c, s) => [50 + (x - 50) * c - (y - 50) * s, 50 + (x - 50) * s + (y - 50) * c];

  LCStories.define('s17', {
    title: '1일의 밤하늘',
    kitTone: 'night',
    html(d) {
      const S = SKYMOD.skyOf(d), custom = !!d.custom;
      const one = d.dayOne || {};
      const st = d.start instanceof Date ? d.start : new Date(d.start || 2023, d.start ? 0 : 2, 14);
      const day = `${st.getFullYear()}년 ${st.getMonth() + 1}월 ${st.getDate()}일`;
      // a buyer may not know the time: then no time is shown (the chart is that day's 21:00 sky)
      const when = custom ? [day, one.time].filter(Boolean).join(' · ') : `${day} · ${one.time || '오후 9시 30분'}`;
      const city = one.place || one.city || (d.couple && d.couple.city) || '';
      const place = custom
        ? `${city ? city + ' · ' : ''}${SKYMOD.coords(+one.lat || 0, +one.lng || 0)}`
        : `${one.place || '서울 마포구 연남동'} · ${SKYMOD.coords(one.lat || 37.5626, one.lng || 126.9254)}`;
      const word = (custom && S.word) || '밤';
      const title = custom ? `모든 게 달라진\n그날 ${word}의 하늘` : COPY.title;
      const chartLabel = custom
        ? `${when}, ${city || '그곳'}의 ${word === '밤' ? '밤하늘' : '하늘'}.${S.night === false ? ' 햇빛에 가려 보이지 않던 별들까지 그렸어.' : ''} 끌어서 돌릴 수 있어.`
        : COPY.chart(when);
      const daynote = custom && S.night === false ? '<br>햇빛에 가려 보이지 않던 그 순간의 별자리' : '';
      let names = (d.couple && d.couple.names) || '하린 & 도윤';
      if (custom && Array.from(names).length > 16 && d.couple.a && d.couple.b) names = `${d.couple.a.split(/\s+/)[0]} & ${d.couple.b.split(/\s+/)[0]}`;   // long names: first names
      const nlen = Array.from(names).length, nfs = nlen > 11 ? ` style="--d:135ms;font-size:calc(${Math.max(5, 10 * 11 / nlen).toFixed(2)} * var(--k-fs))"` : ' style="--d:135ms"';
      const c0 = Math.cos(START_ANG * rad), s0 = Math.sin(START_ANG * rad);
      const stars = S.names.map((n, i) => {
        const y = n[2] + n[4], p = rot(n[1], y, c0, s0);
        return `<span class="s17-nm" style="left:${p[0].toFixed(2)}%;top:${p[1].toFixed(2)}%"><span class="s17-nm-a s17-nm--${n[3]}" style="--d:${865 + i * 115}ms">` +
          `<span class="s17-nm-t" style="--i:${i}">${esc(n[0])}</span></span></span>`;
      }).join('');
      const sparks = S.spark.map((s, i) => `<g class="s17-sp"><circle class="s17-halo" cx="${s[0]}" cy="${s[1]}" r="${(s[2] * 0.85).toFixed(2)}"/>` +
        `<path class="s17-spk" style="--sd:-${(i * 0.7).toFixed(1)}s" d="${SKYMOD.sparkPath(s[0], s[1], s[2])}"/></g>`).join('');
      const sr = S.cons.map((k) => `<button class="s17-sr" type="button" data-pick="${k.id}">${esc(COPY.show(COPY.labels[k.id] || k.name))}</button>`).join('');
      return `
      <div class="k-scene tone-night s17">
        <div class="s17-glow" aria-hidden="true"></div>
        <div class="s17-col">
          <p class="k-kicker k-up s17-when" style="--d:30ms">${esc(when)}</p>
          <p class="s17-names k-up"${nfs}>${esc(names)}</p>
          <div class="s17-area">
            <div class="s17-chart" data-nonav role="group" aria-label="${esc(chartLabel)}">
              <svg class="s17-grid" viewBox="0 0 100 100" aria-hidden="true">${SKYMOD.gridSVG('s17-')}</svg>
              <div class="s17-rot" style="transform:rotate(${START_ANG}deg)" aria-hidden="true">
                <svg class="s17-sky" viewBox="0 0 100 100"><defs>${SKYMOD.glowDef('s17-glowf')}<radialGradient id="s17-hg"><stop offset="0" stop-color="#DCE4FF" stop-opacity=".42"/><stop offset="1" stop-color="#DCE4FF" stop-opacity="0"/></radialGradient><clipPath id="s17-clip"><circle cx="50" cy="50" r="50"/></clipPath></defs>
                  <g class="s17-in" clip-path="url(#s17-clip)">${SKYMOD.bodiesSVG(S, 's17-')}${SKYMOD.starsSVG('s17-tw', S)}${SKYMOD.consSVG('s17-', 's17-glowf', S)}${sparks}</g>
                </svg>
              </div>
              <div class="s17-labels" aria-hidden="true">${stars}</div>
              ${sr}
            </div>
          </div>
          <p class="k-hint k-fade s17-hint" style="--d:1386ms"><span class="s17-hint-t">${esc(COPY.hint)}</span></p>
          <h2 class="k-title k-words s17-title" style="--wd:286ms;--ws:50ms;--k-wdur:750ms" aria-label="${esc(custom ? title.replace('\n', ' ') : COPY.titleLabel)}">${LCKit.wordsHTML(title)}</h2>
          <span class="s17-rule" aria-hidden="true"></span>
          <p class="s17-place k-up" style="--d:788ms">${esc(place)}${daynote}</p>
          <div class="s17-pillw"><button class="k-pill k-pill--inline s17-pill" type="button">${esc(COPY.pill)}</button></div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      if (window.LCKit && LCKit.init) LCKit.init(ctx, el);
      if (!ctx.reduced) LCKit.kr.petals(el.querySelector('.s17'), { n: 12, kind: 'snow', seed: 17, z: 0, colors: ['#FFFFFF', '#F7E3A3', '#DCE4FF'], size: [0.5, 1.1], dur: [16, 24] });
      const S = SKYMOD.skyOf(ctx.d);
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
          // payoff: a few gold sparks around the chosen figure (its centre, turned with the sky)
          const cc = rot(k.c[0], k.c[1], Math.cos(ang * rad), Math.sin(ang * rad));
          LCKit.kr.burst(chart, { x: cc[0].toFixed(1) + '%', y: cc[1].toFixed(1) + '%', n: 14, kind: 'spark', spread: 16, colors: ['#F7E3A3', '#E6C27A', '#FFFFFF'], ctx });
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
          if (now - g.t0 < 650) { touch(); select(hit(e.clientX, e.clientY)); }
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
