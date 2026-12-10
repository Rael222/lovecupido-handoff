/* s18 · 第五章 · ふたりの場所 (抹茶 chapter card)
   A folded paper map lands on the table, unfolds itself (three panels, Z-fold), the ink layer fades in, the names
   are written in the cartouche and a vermilion route draws itself from the first place to the last, stamping each
   one on arrival like a 駅スタンプ. The map is a 道中図 — an Edo-style woodblock road map of central Honshu drawn
   by us: washi paper, 藍 sea with 青海波 waves, 墨 coastline, green mountain humps, 富士山, old province names in
   Mincho, a compass rose with the twelve branches and 「北」. Then the title and the distance line.
   Timeline (ms on the story clock):
     0     head row fades + rises (700 house, d50)          · folded map visible, settles 1.045 -> 1 (1000 house)
     300   panel 2 unfolds  rotateY(-176 -> 0)  750 (.65,0,.35,1) · 400 panel 3 rotateY(176 -> 0) same
     290   sheet slides 1/3 -> 0 (870, same curve)          · 300 title words rise, +70 ms each (700 house)
     1080  ink layer 0 -> 1 (270 linear)                     · 1150 cartouche brush-written (930)
     971   later pins spring in (+153 ms each) · 1315 first pin swells · 1375 route starts, stamps press on arrival · 3110 last
     3160  distance line fades + rises (520 linear)          · idle: slow 3D drift of the whole map           */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  // simplified world outline (js/stories/world.js, shared with s19): loaded once, used by the fitted sheet
  if (!window.LCWorld && !document.querySelector('script[data-lc-world]')) {
    const ws = document.createElement('script'); ws.src = ROOT + 'js/stories/world.js'; ws.setAttribute('data-lc-world', ''); document.head.appendChild(ws);
  }
  const MAX_PLACES = 12;
  const kanjiNo = (n) => (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n));

  const COPY = {
    count: (n) => kanjiNo(n) + (n < 10 ? 'つの場所' : 'か所'),
    chapterN: '第五章',
    chapterOf: (n) => '第' + kanjiNo(n) + '章',
    start: 'すべては、ここから始まった。',
    chapterT: 'ふたりの場所',
    title: 'ふたりで\n描いた*地図*',
    titleAria: 'ふたりで描いた地図',
    kmUnit: 'km',
    kmLede: '道も、海も、山も。いつも、となりで。',
    cover: ['ふたりの', '道中図'],
    sea: '太平洋',
    seaN: '日本海',
  };

  /* ---------------------------------------------------------------- map frame (viewBox 1000 x 1300, Mercator) */
  const VW = 1000, VH = 1300;
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  // the frame: our 道中図 of central Honshu (the example) or, when the places do not fit in it, a generic sheet
  // fitted around the customer's places (set by html() before anything is drawn)
  const HON = { lng0: 134.9, k: VW / (140.1 - 134.9), m0: merc(37.6) };
  let LNG0 = HON.lng0, K = HON.k, M0 = HON.m0, GEN = null;
  const setFrame = (f) => { LNG0 = f.lng0; K = f.k; M0 = f.m0; };
  const P = (lng, lat) => [(lng - LNG0) * K, (M0 - merc(lat)) * K];
  const imerc = (m) => (2 * Math.atan(Math.exp(m * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
  const f1 = (v) => Math.round(v * 10) / 10;
  const poly = (flat, close) => {
    let s = '';
    for (let i = 0; i < flat.length; i += 2) { const p = P(flat[i], flat[i + 1]); s += (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]); }
    return s + (close ? 'Z' : '');
  };
  const smooth = (flat, close) => {               // Catmull-Rom -> cubic (rivers, soft coasts)
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(P(flat[i], flat[i + 1]));
    const n = pts.length, at = (i) => close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let s = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      s += 'C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return s + (close ? 'Z' : '');
  };

  // central Honshu (lng, lat), our own simplified drawing: Pacific coast from the north-east down to Kii and the
  // Inland Sea, closed over land in the west, back along the Sea of Japan coast and over land in the north
  const HONSHU = [141.5, 40.55, 141.97, 39.64, 141.65, 38.9, 141.5, 38.3, 141.05, 38.25, 140.95, 37.8, 141.03, 37.4, 140.92, 37.0,
    140.75, 36.8, 140.6, 36.45, 140.58, 36.3, 140.7, 36.05, 140.87, 35.72, 140.7, 35.63, 140.45, 35.45, 140.4, 35.28, 140.3, 35.14,
    140.1, 35.07, 139.92, 34.9, 139.82, 34.97, 139.84, 35.15, 139.79, 35.31, 139.92, 35.38, 140.03, 35.5, 140.1, 35.6, 139.97, 35.68,
    139.86, 35.65, 139.78, 35.63, 139.75, 35.55, 139.68, 35.48, 139.64, 35.42, 139.66, 35.32, 139.745, 35.255, 139.68, 35.17,
    139.62, 35.135, 139.6, 35.2, 139.578, 35.27, 139.575, 35.293, 139.556, 35.302, 139.535, 35.307, 139.523, 35.3, 139.49, 35.307,
    139.45, 35.315, 139.35, 35.315, 139.25, 35.29, 139.15, 35.23, 139.13, 35.13, 139.08, 35.08, 139.1, 34.95, 139.06, 34.8,
    138.97, 34.68, 138.84, 34.6, 138.77, 34.72, 138.76, 34.85, 138.78, 34.95, 138.8, 35.03, 138.88, 35.09, 138.78, 35.13, 138.63, 35.12,
    138.53, 35.06, 138.52, 35.0, 138.4, 34.95, 138.3, 34.85, 138.225, 34.6, 138.05, 34.65, 137.75, 34.66, 137.59, 34.68, 137.4, 34.64,
    137.2, 34.59, 137.02, 34.58, 137.12, 34.66, 137.32, 34.73, 137.22, 34.81, 137.0, 34.84, 136.96, 34.75, 136.9, 34.69, 136.85, 34.76,
    136.84, 34.9, 136.86, 35.05, 136.7, 35.03, 136.62, 34.96, 136.56, 34.8, 136.55, 34.6, 136.72, 34.5, 136.85, 34.47, 136.9, 34.3,
    136.7, 34.25, 136.5, 34.18, 136.25, 34.05, 136.1, 33.88, 135.98, 33.68, 135.9, 33.52, 135.76, 33.435, 135.6, 33.5, 135.38, 33.68,
    135.15, 33.86, 135.12, 34.04, 135.15, 34.22, 135.07, 34.29, 135.24, 34.37, 135.33, 34.45, 135.42, 34.56, 135.43, 34.64, 135.4, 34.7,
    135.3, 34.72, 135.19, 34.68, 135.05, 34.63, 134.98, 34.65, 134.85, 34.72, 134.66, 34.78, 134.4, 34.73, 134.15, 34.62, 133.93, 34.6,
    133.8, 34.48, 133.55, 34.45, 133.35, 34.44, 133.1, 34.35, 132.45, 34.33, 132.2, 34.15, 132.08, 34.9, 132.5, 35.17, 132.65, 35.43,
    133.0, 35.57, 133.3, 35.57, 133.33, 35.47, 133.55, 35.5, 133.85, 35.51, 134.22, 35.54, 134.45, 35.62, 134.8, 35.67, 135.05, 35.74,
    135.2, 35.78, 135.3, 35.65, 135.19, 35.56, 135.33, 35.5, 135.5, 35.52, 135.72, 35.5, 135.95, 35.62, 136.06, 35.66, 136.05, 35.76,
    135.97, 35.98, 136.12, 36.2, 136.33, 36.37, 136.58, 36.6, 136.74, 36.87, 136.73, 37.1, 136.87, 37.32, 137.1, 37.45, 137.35, 37.53,
    137.27, 37.36, 137.02, 37.16, 136.95, 37.05, 137.0, 36.86, 137.22, 36.76, 137.45, 36.89, 137.65, 36.98, 137.86, 37.05, 138.22, 37.18,
    138.55, 37.39, 138.8, 37.65, 139.05, 37.93, 139.35, 38.1, 139.56, 38.5, 139.75, 38.76, 139.85, 38.95, 139.95, 39.2, 140.05, 39.55,
    139.75, 39.95, 140.0, 40.6];
  const ISLES = [
    [134.98, 34.6, 135.02, 34.57, 134.95, 34.46, 134.82, 34.22, 134.7, 34.18, 134.67, 34.26, 134.85, 34.47],      // 淡路島
    [134.62, 34.22, 134.58, 34.05, 134.68, 33.88, 134.18, 33.25, 133.55, 33.5, 133.0, 32.72, 132.55, 33.22, 132.7, 33.85,   // 四国
      133.0, 34.07, 133.28, 33.97, 133.65, 34.12, 133.85, 34.32, 134.05, 34.35, 134.4, 34.23],
    [139.35, 34.8, 139.44, 34.75, 139.42, 34.68, 139.35, 34.68, 139.33, 34.74],                                   // 伊豆大島
    [139.25, 34.41, 139.29, 34.38, 139.27, 34.33, 139.24, 34.36],                                                 // 新島
    [139.13, 34.24, 139.17, 34.21, 139.14, 34.18, 139.11, 34.21],                                                 // 神津島
    [139.5, 34.11, 139.56, 34.1, 139.55, 34.05, 139.5, 34.06],                                                    // 三宅島
    [138.22, 37.81, 138.32, 37.97, 138.25, 38.08, 138.33, 38.2, 138.5, 38.33, 138.55, 38.27, 138.5, 38.1, 138.53, 37.98, 138.4, 37.88]];  // 佐渡
  const LAKES = [
    [135.905, 34.98, 135.87, 35.02, 135.88, 35.08, 135.93, 35.13, 135.98, 35.22, 136.02, 35.33, 136.03, 35.41, 136.08, 35.5, 136.17, 35.52,
      136.25, 35.44, 136.27, 35.37, 136.24, 35.27, 136.15, 35.18, 136.07, 35.15, 135.98, 35.1, 135.95, 35.03],   // 琵琶湖
    [137.54, 34.82, 137.62, 34.8, 137.62, 34.7, 137.58, 34.69, 137.52, 34.74],                                    // 浜名湖
    [138.05, 36.07, 138.11, 36.06, 138.1, 36.03, 138.05, 36.04],                                                  // 諏訪湖
    [138.84, 35.43, 138.9, 35.42, 138.88, 35.4, 138.84, 35.41]];                                                  // 山中湖
  const RIVERS = [
    [137.55, 35.85, 137.2, 35.6, 136.95, 35.42, 136.75, 35.2, 136.7, 35.04],                 // 木曽川
    [138.08, 36.04, 137.95, 35.7, 137.85, 35.3, 137.8, 35.0, 137.82, 34.68],                 // 天竜川
    [138.55, 35.75, 138.45, 35.45, 138.52, 35.27, 138.63, 35.12],                            // 富士川
    [138.15, 35.45, 138.12, 35.1, 138.22, 34.8],                                             // 大井川
    [139.1, 35.62, 139.33, 35.5, 139.37, 35.32],                                             // 相模川
    [139.0, 35.77, 139.4, 35.67, 139.6, 35.6, 139.75, 35.54],                                // 多摩川
    [135.905, 34.98, 135.75, 34.88, 135.6, 34.78, 135.42, 34.7],                             // 淀川
    [136.0, 34.38, 135.6, 34.3, 135.16, 34.23],                                              // 紀の川
    [139.0, 36.45, 139.4, 36.2, 139.8, 36.02, 140.4, 35.88, 140.85, 35.73]];                 // 利根川
  // woodblock mountain humps (lng, lat, scale)
  const HILLS = [[137.65, 36.3, 1.2], [137.85, 36.05, 1.1], [137.55, 35.95, 1], [138.2, 35.65, 1.15], [138.05, 35.35, .95], [137.75, 35.6, 1],
    [138.0, 36.45, .95], [137.3, 36.25, .9], [136.75, 36.0, .9], [136.45, 35.45, .8], [136.42, 34.95, .75], [135.92, 35.3, .7],
    [135.95, 34.12, .95], [135.65, 34.0, .85], [136.15, 34.3, .8], [139.05, 35.45, .8], [139.0, 35.95, .9], [139.35, 36.3, .8],
    [139.6, 36.65, .9], [138.95, 36.75, 1], [135.45, 35.2, .7], [135.2, 35.35, .7], [134.95, 35.15, .65], [139.02, 35.22, .6], [138.9, 34.85, .55]];
  const FUJI = [138.7274, 35.3606];
  // old province names (旧国名), faint like an Edo road map; [text, lng, lat, size]
  const PROV = [['甲斐', 138.62, 35.72, 1], ['相模', 139.25, 35.43, .9], ['武蔵', 139.5, 35.95, 1], ['駿河', 138.42, 35.22, .9], ['遠江', 137.88, 34.92, .9],
    ['三河', 137.4, 35.0, .85], ['尾張', 136.95, 35.2, .8], ['美濃', 136.85, 35.65, 1], ['信濃', 138.05, 36.2, 1.1], ['近江', 136.3, 35.05, .85],
    ['伊勢', 136.38, 34.55, .85], ['紀伊', 135.6, 33.98, .95], ['大和', 135.85, 34.45, .8], ['越前', 136.25, 35.9, .9], ['飛騨', 137.2, 36.1, .9],
    ['越中', 137.25, 36.55, .85], ['上野', 138.95, 36.45, .9]];
  const BAYS = [['駿河湾', 138.58, 34.82], ['相模湾', 139.33, 35.08], ['伊勢湾', 136.72, 34.72], ['大阪湾', 135.2, 34.48], ['遠州灘', 137.55, 34.42],
    ['熊野灘', 136.55, 33.82], ['東京湾', 139.86, 35.47], ['富山湾', 137.3, 36.95]];

  /* ---------------------------------------------------------------- the paper map, drawn once as a <symbol> */
  const MIN = "'Shippori Mincho B1', 'Zen Old Mincho', serif";
  const INK = '#2a1d14', AI = '#1D4E7E', SHU = '#C8321E';
  const ROSE_HON = [826, 1090];                     // where the rose sits on our Honshu sheet
  // 青海波 for the open sea, as proper overlapping scales: each row hides the one above with a paper-coloured disc
  function seigaiha(id) {
    let s = '';
    for (let row = 0; row < 3; row++) for (let col = -1; col < 3; col++) {
      const x = col * 40 + (row % 2 ? 20 : 0), y = row * 10;
      s += `<circle cx="${x}" cy="${y}" r="19.5" fill="#efe4cc"/>` + [17, 13, 9, 5].map((r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${AI}" stroke-width="1.25"/>`).join('');
    }
    return `<pattern id="${id}-sq" width="80" height="20" patternUnits="userSpaceOnUse" patternTransform="scale(1.2)">${s}</pattern>`;
  }
  // compass rose with the twelve branches (子 is replaced by 「北」 in 朱)
  function roseSVG(x, y) {
    const R = 66;
    const BR = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    let rose = `<g transform="translate(${f1(x)} ${f1(y)})">` +
      `<circle r="${R + 34}" fill="#f4ead3" fill-opacity=".55" stroke="${INK}" stroke-width="1.5" opacity=".6"/><circle r="${R + 12}" fill="none" stroke="${INK}" stroke-width="1.2" opacity=".5"/>`;
    BR.forEach((c, i) => {
      if (i === 0) return;
      const a = i * 30 * Math.PI / 180, rr = R + 23;
      rose += `<text x="${f1(Math.sin(a) * rr)}" y="${f1(-Math.cos(a) * rr + 6.5)}" font-family="${MIN}" font-weight="600" font-size="17" fill="${INK}" opacity=".62" text-anchor="middle">${c}</text>`;
    });
    for (let i = 0; i < 8; i++) {
      const a = i * 45, L = i % 2 ? R * .55 : R, wv = i % 2 ? 8 : 12;
      rose += `<g transform="rotate(${a})"><path d="M0 ${-L} L${wv} 0 L0 0Z" fill="${i ? INK : SHU}" opacity=".85"/><path d="M0 ${-L} L${-wv} 0 L0 0Z" fill="#f6ecd6" stroke="${i ? INK : SHU}" stroke-width="1.3" opacity=".95"/></g>`;
    }
    return rose + `<circle r="5" fill="${SHU}"/><text font-family="${MIN}" font-weight="800" font-size="30" fill="${SHU}" y="${-R - 13}" text-anchor="middle">北</text></g>`;
  }
  // a woodblock mountain hump (green, ink outline, a few hatch strokes), at viewBox x, y
  const hump = (x, y, s) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M-30 6Q-20-16-9-3Q0-24 13-6Q20-14 30 6Z" fill="#8FA56C" fill-opacity=".32" stroke="${INK}" stroke-width="1.6" stroke-opacity=".55" stroke-linejoin="round"/><path d="M-2-12l-3 9M5-12l-1 10M-17-6l-2 7" stroke="${INK}" stroke-width="1.1" stroke-opacity=".35" fill="none"/></g>`;

  /* ---------------------------------------------------------------- generic sheet (any place in the world) */
  const nice = (v, steps) => { const e = Math.pow(10, Math.floor(Math.log10(v))); for (const k of steps) if (k * e >= v) return k * e; return 10 * e; };
  const degTxt = (v, pos, neg) => (v < 0 ? neg : pos) + (Math.round(Math.abs(v) * 100) / 100).toLocaleString('ja-JP') + '°';
  function rngOf(seed) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  // frame around the places: Mercator, the points kept clear of the cartouche (top) and of their stamps (bottom)
  function fitFrame(places) {
    const L = []; places.forEach((p, i) => { let l = p.lng; if (i) { const prev = L[i - 1]; while (l - prev > 180) l -= 360; while (prev - l > 180) l += 360; } L.push(l); });
    const Ms = places.map((p) => merc(Math.max(-80, Math.min(80, p.lat))));
    const l0 = Math.min(...L), l1 = Math.max(...L), m0 = Math.min(...Ms), m1 = Math.max(...Ms);
    // one place or a few in the same town: a ~25 km sheet (town scale); wider spreads fit with padding
    const k = Math.min(660 / Math.max(l1 - l0, 0.24), 720 / Math.max(m1 - m0, 0.24));
    return { lng0: (l0 + l1) / 2 - 500 / k, k, m0: (m0 + m1) / 2 + 690 / k, L };
  }
  /* ---- land from the bundled world outline, clipped to the sheet (copies across the date line) ---- */
  const MLIM = merc(84);
  const PW = (lng, lat) => [(lng - LNG0) * K, (M0 - Math.max(-MLIM, Math.min(MLIM, merc(Math.max(-85, Math.min(85, lat)))))) * K];
  function clipRect(pts, x0, y0, x1, y1) {                     // Sutherland-Hodgman against an axis-aligned box
    const edges = [(p) => p[0] >= x0, (p) => p[0] <= x1, (p) => p[1] >= y0, (p) => p[1] <= y1];
    const cut = [(a, b) => { const t = (x0 - a[0]) / (b[0] - a[0]); return [x0, a[1] + (b[1] - a[1]) * t]; }, (a, b) => { const t = (x1 - a[0]) / (b[0] - a[0]); return [x1, a[1] + (b[1] - a[1]) * t]; },
      (a, b) => { const t = (y0 - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y0]; }, (a, b) => { const t = (y1 - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y1]; }];
    let out = pts;
    for (let e = 0; e < 4 && out.length; e++) {
      const inp = out; out = [];
      for (let i = 0; i < inp.length; i++) {
        const a = inp[i], b = inp[(i + 1) % inp.length], ia = edges[e](a), ib = edges[e](b);
        if (ia) out.push(a);
        if (ia !== ib) out.push(cut[e](a, b));
      }
    }
    return out;
  }
  function worldPaths() {
    const W = window.LCWorld; if (!W) return null;
    const lngA = LNG0, lngB = LNG0 + VW / K, M = 60;
    const one = (flat) => {
      let a = Infinity, b = -Infinity; for (let i = 0; i < flat.length; i += 2) { a = Math.min(a, flat[i]); b = Math.max(b, flat[i]); }
      let s = '';
      for (let o = -360; o <= 360; o += 360) {
        if (b + o < lngA - 2 || a + o > lngB + 2) continue;
        const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(PW(flat[i] + o, flat[i + 1]));
        const c = clipRect(pts, -M, -M, VW + M, VH + M);
        if (c.length < 3) continue;
        s += c.map((p, i) => (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1])).join('') + 'Z';
      }
      return s;
    };
    const land = W.polys.map(one).join(''), lakes = (W.lakes || []).map(one).join('');
    return land ? { land, lakes } : null;
  }
  // our Honshu drawing (coast, islands, lakes) clipped to the current sheet
  function ourPaths() {
    const M = 60, one = (flat) => {
      const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(P(flat[i], flat[i + 1]));
      const c = clipRect(pts, -M, -M, VW + M, VH + M);
      return c.length < 3 ? '' : c.map((p, i) => (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1])).join('') + 'Z';
    };
    const land = [HONSHU].concat(ISLES).map(one).join(''), lakes = LAKES.map(one).join('');
    return land ? { land, lakes } : null;
  }
  // point inside a path string of straight segments (even-odd), for the decoration only
  function inPathD(d, x, y) {
    let inside = false;
    d.split('Z').forEach((ring) => {
      const p = ring.split(/[ML]/).filter(Boolean).map((s) => s.trim().split(' ').map(Number));
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
      }
    });
    return inside;
  }
  // the same 道中図 language on any sheet: 藍 water with 青海波 and engraved lining, washi land, 墨 coast,
  // green mountain humps, graticule in mincho (北緯 / 東経), the twelve-branch rose and a km bar
  function genericSymbol(id, G) {
    const lngA = LNG0, lngB = LNG0 + VW / K, mTop = M0, mBot = M0 - VH / K;
    const latTop = imerc(mTop), latBot = imerc(mBot), latMid = imerc((mTop + mBot) / 2);
    const step = nice((lngB - lngA) / 4.2, [1, 2, 2.5, 5]);
    let grat = '', glab = '';
    for (let g = Math.ceil(lngA / step) * step; g < lngB; g += step) {
      const x = f1((g - LNG0) * K); if (x < 60 || x > VW - 110) continue;
      let gl = g; while (gl > 180) gl -= 360; while (gl < -180) gl += 360;
      grat += `<line x1="${x}" y1="0" x2="${x}" y2="${VH}"/>`; glab += `<text x="${x + 7}" y="50">${degTxt(gl, '東経', '西経')}</text>`;
    }
    const lstep = nice((latTop - latBot) / 4.6, [1, 2, 2.5, 5]);
    for (let g = Math.ceil(latBot / lstep) * lstep; g < latTop; g += lstep) {
      const y = f1(P(0, g)[1]); if (y < 240 || y > VH - 60) continue;                                   // (clear of the cartouche)
      grat += `<line x1="0" y1="${y}" x2="${VW}" y2="${y}"/>`; glab += `<text x="34" y="${y - 8}">${degTxt(g, '北緯', '南緯')}</text>`;
    }
    // coastlines from the world outline when the sheet covers a region (> ~4° wide: the outline is too coarse
    // for a town sheet, which keeps the plain washi with its mountains)
    // inside central Honshu our own finer drawing is used at any scale (a 鎌倉 - 箱根 sheet still has its sea)
    const ours = lngA >= 132.6 && lngB <= 142.2 && latBot >= 32.6 && latTop <= 40.3;
    const WL = ours ? ourPaths() : (lngB - lngA) > 4 ? worldPaths() : null;
    G.land = !!WL;
    // mountains: a few woodblock humps, away from the places, the rose and the cartouche (decoration only)
    const rnd = rngOf(G.seed); let hills = '';
    for (let h = 0, tries = 0; h < 9 && tries < 90; tries++) {
      const cx = 90 + rnd() * 820, cy = 250 + rnd() * 960;
      if (G.pts.some((q) => Math.hypot(q[0] - cx, q[1] - cy) < 130) || Math.hypot(G.rose[0] - cx, G.rose[1] - cy) < 150) continue;
      if (WL && !inPathD(WL.land, cx, cy)) continue;
      h++;
      hills += hump(cx, cy, f1(.7 + rnd() * .45));
    }
    // scale bar (four cells), in the free bottom corner chosen by html()
    const kmU = K / (111.32 * Math.cos(latMid * Math.PI / 180));
    const km = nice(200 / kmU, [1, 2, 2.5, 5]), bw = km * kmU, sb = G.scale;
    const kmTxt = km >= 1 ? (Math.round(km * 10) / 10).toLocaleString('ja-JP') + ' km' : Math.round(km * 1000) + ' m';
    const st = `font-family="${MIN}" font-weight="700" font-size="17" fill="${INK}" opacity=".75"`;
    let scale = `<g transform="translate(${f1(sb[0] - (sb[2] ? bw : 0))} ${f1(sb[1])})"><rect x="0" y="0" width="${f1(bw)}" height="8" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    for (let i = 0; i < 4; i += 2) scale += `<rect x="${f1(i * bw / 4)}" y="0" width="${f1(bw / 4)}" height="8" fill="${INK}"/>`;
    scale += `<text x="0" y="-9" ${st}>0</text><text x="${f1(bw)}" y="-9" text-anchor="end" ${st}>${kmTxt}</text></g>`;
    let landSVG;
    if (WL) {
      const sc = Math.max(.45, Math.min(1, 60 / (VW / K)));     // continent / world sheets: thinner lining
      let rings = '';
      for (let k = 5; k >= 1; k--) { const w = f1(k * 13 * sc); rings += `<use href="#${id}-l" stroke="#fff" stroke-width="${f1(w + 2.4)}"/><use href="#${id}-l" stroke="#000" stroke-width="${w}"/>`; }
      landSVG = `<defs>${seigaiha(id)}<path id="${id}-l" d="${WL.land}" fill="none" stroke-linejoin="round"/>
          <mask id="${id}-r" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#000"/>${rings}<path d="${WL.land}" fill="#000"/></mask>
          <mask id="${id}-s" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#fff"/><path d="${WL.land}" fill="#000" stroke="#000" stroke-width="${f1(150 * sc)}" stroke-linejoin="round"/></mask></defs>
        <rect width="${VW}" height="${VH}" fill="${AI}" opacity=".2"/>
        <g mask="url(#${id}-s)" opacity=".24"><rect class="s18-waves" x="-96" width="${VW + 192}" height="${VH}" fill="url(#${id}-sq)"/></g>
        <rect width="${VW}" height="${VH}" fill="${AI}" opacity=".46" mask="url(#${id}-r)"/>
        <path d="${WL.land}" fill="#efe2c4"/>
        <path d="${WL.land}" fill="#c9a96e" opacity=".22"/>
        ${WL.lakes ? `<path d="${WL.lakes}" fill="${AI}" fill-opacity=".38"/>` : ''}
        <path d="${WL.land}${WL.lakes}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" opacity=".8"/>`;
    } else landSVG = `<rect width="${VW}" height="${VH}" fill="#c9a96e" opacity=".14"/>`;
    return `<symbol id="${id}" viewBox="0 0 ${VW} ${VH}">
      ${landSVG}
      <g stroke="${INK}" stroke-width="1" opacity=".2">${grat}</g>
      ${hills}
      <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" fill="none" stroke="${INK}" stroke-width="2.4" opacity=".55"/>
      <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".45"/>
      <g font-family="${MIN}" font-weight="600" font-size="19" fill="${INK}" opacity=".55">${glab}</g>
      ${scale}
      ${roseSVG(G.rose[0], G.rose[1])}
    </symbol>`;
  }
  // estimated width of a text in viewBox units, per em (CJK full width, latin about half)
  const emW = (s) => { let w = 0; for (const ch of String(s)) w += ch.charCodeAt(0) < 0x2000 ? .58 : 1; return w; };
  // the stamp's name lines: short names on one line; long ones broken at a space / 中黒 nearest the middle, or halved
  function nameLines(name) {
    name = String(name || '').trim();
    const chars = [...name];
    if (chars.length > 16) name = chars.slice(0, 15).join('') + '…';
    if (emW(name) <= 6.5) return [name];
    const mid = name.length / 2;
    let best = -1;
    for (let i = 1; i < name.length - 1; i++) if (/[\s・·]/.test(name[i]) && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    if (best > 0) return [name.slice(0, best).trim(), name.slice(best + 1).trim()];
    const cut = Math.ceil([...name].length / 2), cs = [...name];
    return [cs.slice(0, cut).join(''), cs.slice(cut).join('')];
  }
  const spotOf = (p) => (p.spot && [...p.spot].length <= 4 ? p.spot : '記念');
  // stamps of a customer's places: each one beside its pin, inside the border, clear of the others
  function placeStamps(pts, places, obst) {
    const SH = ['rect', 'round', 'oval', 'notch', 'gourd'], INKS = ['shu', 'ai', 'tokiwa', 'murasaki', 'kurenai'];
    const boxes = obst.slice(), out = [];
    pts.forEach((q) => boxes.push([q[0] - 22, q[1] - 22, q[0] + 22, q[1] + 22]));
    const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    // the same place twice (a return trip): one stamp, the first visit
    const dup = places.map((p, i) => places.findIndex((o, j) => j < i && o.name === p.name && Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) < 30) >= 0);
    // many places: smaller stamps (they still have to fit beside their pins without covering each other)
    const n = dup.filter((x) => !x).length, stampSc = n <= 5 ? 1 : n <= 7 ? .8 : n <= 9 ? .66 : .56;
    places.forEach((p, i) => {
      if (dup[i]) { out.push(null); return; }
      const lines = nameLines(p.name), em = Math.max(...lines.map(emW));
      let shape = SH[i % SH.length];
      if (shape === 'round' && (em > 3.2 || lines.length > 1)) shape = 'rect';
      // sizes from the css (1 --u = 10 viewBox units): name 4.6u mincho, place line 2.2u, date 2.3u, padding 2.6u
      let w = Math.max(em * 50, emW(spotOf(p)) * 27, 140) + 66, h = lines.length * 53 + 100;
      if (shape === 'oval') { w += 50; h += 20; }
      if (shape === 'gourd') { w += 40; h += 12; }
      if (shape === 'round') { w = h = Math.max(200, w, h); }
      w *= stampSc; h *= stampSc;
      const q = pts[i], gx = w / 2 + 34 * stampSc, gy = h / 2 + 34 * stampSc;
      const cand = [[0, gy], [0, -gy], [gx, gy * .7], [-gx, gy * .7], [gx, -gy * .7], [-gx, -gy * .7], [gx + 10, 0], [-gx - 10, 0],
        [0, gy * 1.9], [0, -gy * 1.9], [gx * 1.6, gy * 1.2], [-gx * 1.6, gy * 1.2], [gx * 1.6, -gy * 1.2], [-gx * 1.6, -gy * 1.2]];
      // crowded sheets: also a ring of farther spots around the pin (nearer is better, overlapping is worse)
      if (n > 5) for (let r = 1.3; r <= 2.9; r += .4) for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; cand.push([Math.cos(t) * gx * r, Math.sin(t) * gy * r]); }
      let best = null;
      cand.forEach(([dx, dy], ci) => {
        const x = q[0] + dx, y = q[1] + dy, b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
        const oob = Math.max(0, 40 - b[0]) + Math.max(0, b[2] - (VW - 40)) + Math.max(0, 40 - b[1]) + Math.max(0, b[3] - (VH - 40));
        let ov = 0; boxes.forEach((o) => { ov += over(b, o); });
        const sc = oob * 400 + (ci < 14 ? ci * 50 : 700 + Math.hypot(dx, dy) * 3) + ov * 4;
        if (!best || sc < best.sc) best = { sc, dx, dy, b, ov, oob };
      });
      // no free spot left near the pin: the pin stays, the stamp is left out (better than stamps on stamps)
      if (n > 5 && (best.ov > w * h * .22 || best.oob > 30)) { out.push(null); return; }
      boxes.push(best.b);
      out.push({ dx: Math.round(best.dx), dy: Math.round(best.dy), r: [-5, 4, -3, 4, -2.5][i % 5], ink: INKS[i % INKS.length], shape, lines, sc: stampSc });
    });
    return out;
  }

  function mapSymbol(id) {
    if (GEN) return genericSymbol(id, GEN);
    const land = poly(HONSHU, true) + ISLES.map((p) => poly(p, true)).join('');
    let rings = '';
    for (let k = 5; k >= 1; k--) {                                     // engraved water-lining along the coast
      const w = k * 13;
      rings += `<path d="${land}" fill="none" stroke="#fff" stroke-width="${w + 2.4}" stroke-linejoin="round"/>` +
               `<path d="${land}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round"/>`;
    }
    let grat = '', glab = '';
    [136, 137, 138, 139].forEach((g) => { const x = f1(P(g, 35)[0]); grat += `<line x1="${x}" y1="0" x2="${x}" y2="${VH}"/>`; glab += `<text x="${x + 7}" y="50">${g}°</text>`; });
    [37, 36, 35, 34, 33].forEach((g) => { const y = f1(P(137, g)[1]); grat += `<line x1="0" y1="${y}" x2="${VW}" y2="${y}"/>`; glab += `<text x="34" y="${y - 8}">${g}°</text>`; });
    // svg text is styled with attributes: css does not reach the <use> clones
    const T = {
      prov: `font-family="${MIN}" font-weight="600" font-size="30" letter-spacing="14" fill="${INK}" opacity=".34" text-anchor="middle"`,
      bay: `font-family="${MIN}" font-weight="600" font-size="19" letter-spacing="5" fill="${AI}" opacity=".7" text-anchor="middle"`,
      sea: `font-family="${MIN}" font-weight="700" font-size="54" letter-spacing="38" fill="${AI}" opacity=".62" text-anchor="middle"`,
      seaN: `font-family="${MIN}" font-weight="700" font-size="38" letter-spacing="20" fill="${AI}" opacity=".6" writing-mode="vertical-rl"`,
      fuji: `font-family="${MIN}" font-weight="700" font-size="21" letter-spacing="3" fill="${INK}" opacity=".78"`,
    };
    const lbl = (txt, lng, lat, cls, s) => { const p = P(lng, lat); return `<text ${T[cls]} x="${f1(p[0])}" y="${f1(p[1])}"${s ? ` font-size="${f1(30 * s)}"` : ''}>${txt}</text>`; };
    // mountains: green humps with an ink outline and a few hatch strokes (woodblock road-map convention)
    const hills = HILLS.map(([lng, lat, s]) => { const p = P(lng, lat); return hump(p[0], p[1], s); }).join('');
    // 富士山: indigo body, white snow cap with a jagged hem, ink outline
    const fp = P(FUJI[0], FUJI[1]);
    const fuji = `<g transform="translate(${f1(fp[0])} ${f1(fp[1])})">
        <path d="M-56 46L-13-8Q0-17 13-8L56 46Z" fill="${AI}" fill-opacity=".5" stroke="${INK}" stroke-width="2" stroke-opacity=".7" stroke-linejoin="round"/>
        <path d="M-13-8Q0-17 13-8L25 7L17 3L11 10L4 3L-3 11L-9 3L-16 9L-25 7Z" fill="#fbf6ea" stroke="${INK}" stroke-width="1.3" stroke-opacity=".55" stroke-linejoin="round"/>
        <text ${T.fuji} x="34" y="30">富士山</text></g>`;
    const scales = seigaiha(id);
    // scale bar (100 km) and compass rose with the twelve branches
    const kmU = K / (111.32 * Math.cos(35 * Math.PI / 180)), sb0 = [70, 1218];
    let scale = `<g transform="translate(${sb0[0]} ${sb0[1]})"><rect x="0" y="0" width="${f1(100 * kmU)}" height="8" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    for (let i = 0; i < 2; i++) scale += `<rect x="${f1(i * 50 * kmU)}" y="0" width="${f1(25 * kmU)}" height="8" fill="${INK}"/>`;
    scale += `<text x="0" y="-9" font-family="${MIN}" font-weight="700" font-size="17" fill="${INK}" opacity=".75">0</text><text x="${f1(100 * kmU)}" y="-9" text-anchor="end" font-family="${MIN}" font-weight="700" font-size="17" fill="${INK}" opacity=".75">100 km</text></g>`;
    const rose = roseSVG(ROSE_HON[0], ROSE_HON[1]);
    const pS = P(137.3, 32.75);
    return `<symbol id="${id}" viewBox="0 0 ${VW} ${VH}">
      <defs>${scales}
        <mask id="${id}-r" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#000"/>${rings}<path d="${land}" fill="#000"/></mask>
        <mask id="${id}-s" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#fff"/><path d="${land}" fill="#000" stroke="#000" stroke-width="150" stroke-linejoin="round"/></mask></defs>
      <rect width="${VW}" height="${VH}" fill="${AI}" opacity=".2"/>
      <g mask="url(#${id}-s)" opacity=".24"><rect class="s18-waves" x="-96" width="${VW + 192}" height="${VH}" fill="url(#${id}-sq)"/></g>
      <rect width="${VW}" height="${VH}" fill="${AI}" opacity=".46" mask="url(#${id}-r)"/>
      <path d="${land}" fill="#efe2c4"/>
      <path d="${land}" fill="#c9a96e" opacity=".22"/>
      ${LAKES.map((l) => `<path d="${smooth(l, true)}" fill="${AI}" fill-opacity=".38" stroke="${INK}" stroke-width="1.4" stroke-opacity=".6"/>`).join('')}
      <g fill="none" stroke="${AI}" stroke-width="2" opacity=".55" stroke-linecap="round">${RIVERS.map((r) => `<path d="${smooth(r)}"/>`).join('')}</g>
      <path d="${land}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" opacity=".8"/>
      <g stroke="${INK}" stroke-width="1" opacity=".2">${grat}</g>
      ${hills}${fuji}
      <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" fill="none" stroke="${INK}" stroke-width="2.4" opacity=".55"/>
      <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".45"/>
      <g font-family="${MIN}" font-weight="600" font-size="19" fill="${INK}" opacity=".55">${glab}</g>
      ${scale}
      ${PROV.map(([t, lng, lat, s]) => lbl(t, lng, lat, 'prov', s)).join('')}
      ${BAYS.map(([t, lng, lat]) => lbl(t, lng, lat, 'bay')).join('')}
      <text ${T.sea} x="${f1(pS[0])}" y="${f1(pS[1])}">${COPY.sea}</text>
      <text ${T.seaN} x="92" y="236">${COPY.seaN}</text>
      ${rose}
    </symbol>`;
  }

  /* ---------------------------------------------------------------- route: arcs between the places */
  const D2R = Math.PI / 180;
  function gcKm(a, b) {
    const h = Math.sin((b.lat - a.lat) * D2R / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin((b.lng - a.lng) * D2R / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // points of the great circle a -> b (longitudes kept continuous from a.lng, which may be unwrapped)
  function gcPoints(a, b, n) {
    const v = (p) => [Math.cos(p.lat * D2R) * Math.cos(p.lng * D2R), Math.cos(p.lat * D2R) * Math.sin(p.lng * D2R), Math.sin(p.lat * D2R)];
    const A = v(a), B = v(b), om = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))), so = Math.sin(om) || 1;
    const out = []; let prev = a.lng;
    for (let k = 0; k <= n; k++) {
      const t = k / n, s1 = Math.sin((1 - t) * om) / so, s2 = Math.sin(t * om) / so;
      const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
      let lng = Math.atan2(y, x) / D2R; while (lng - prev > 180) lng -= 360; while (prev - lng > 180) lng += 360; prev = lng;
      out.push([lng, Math.atan2(z, Math.hypot(x, y)) / D2R]);
    }
    return out;
  }
  function route(pts, geo) {
    const segs = []; let d = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 1) { segs.push(0); continue; }                              // same place twice in a row: no leg
      // long legs on a fitted sheet follow the great circle (the curve a flight really makes on a Mercator map)
      if (geo && gcKm(geo[i], geo[i + 1]) > 1500) {
        const g = gcPoints(geo[i], geo[i + 1], 40).map((q) => P(q[0], Math.max(-80, Math.min(80, q[1]))));
        g[0] = a; g[g.length - 1] = b;
        let len = 0;
        for (let k = 1; k < g.length; k++) { d += 'L' + f1(g[k][0]) + ' ' + f1(g[k][1]); len += Math.hypot(g[k][0] - g[k - 1][0], g[k][1] - g[k - 1][1]); }
        segs.push(len); continue;
      }
      const side = i % 2 ? -1 : 1, bow = Math.min(.32, .14 + 18 / L) * side;   // short hops bow more, alternate sides
      const nx = -dy / L, ny = dx / L;
      const c1 = [a[0] + dx * .3 + nx * L * bow, a[1] + dy * .3 + ny * L * bow];
      const c2 = [a[0] + dx * .7 + nx * L * bow, a[1] + dy * .7 + ny * L * bow];
      d += 'C' + [c1, c2, b].map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' ');
      let len = 0, prev = a;                                                 // numeric length
      for (let k = 1; k <= 40; k++) {
        const t = k / 40, u = 1 - t;
        const p = [u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]];
        len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p;
      }
      segs.push(len);
    }
    return { d, segs };
  }

  // stamp layout per place (offset of the stamp centre from the point, in viewBox units) and ink, like the
  // station stamps (駅スタンプ) collected along a trip: 朱, 藍, 常磐, 江戸紫, 紅
  const STAMP = [
    { dx: -70, dy: -140, r: -5, ink: 'shu', shape: 'rect' },
    { dx: -30, dy: 150, r: 4, ink: 'ai', shape: 'round' },
    { dx: 70, dy: -150, r: -3, ink: 'tokiwa', shape: 'oval' },
    { dx: 85, dy: 135, r: 4, ink: 'murasaki', shape: 'notch' },
    { dx: -150, dy: -125, r: -2.5, ink: 'kurenai', shape: 'gourd' }];
  const T_PIN0 = 1315, T_PINS = 971, PIN_STEP = 153;
  const T_FIRST = 1375, T_LAST = 3110;

  const PENDING = new Map();                     // sheets drawn before the world outline arrived (uid -> frame)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  LCStories.define('s18', {
    title: '第五章 · ふたりの場所',
    duration: 4800,
    kitTone: 'mint',
    html(d) {
      const uid = 'm' + Math.random().toString(36).slice(2, 8);
      const places = (d.places || []).slice(0, MAX_PLACES);
      const custom = !!d.custom;
      setFrame(HON); GEN = null;
      let pts = places.map((p) => P(p.lng, p.lat));
      let stampLay = null;
      let names = d.couple ? [d.couple.a || 'ゆい', d.couple.b || 'はると'] : ['ゆい', 'はると'];
      if (names[0].length + names[1].length > 12) names = names.map((n) => n.split(/\s+/)[0]);   // long names: first names on the map
      if (custom && places.length) {
        // our Honshu 道中図 only when every place sits well inside it; otherwise a sheet fitted to the places
        // (several places bunched in one corner of it, e.g. 東京 - 鎌倉 - 箱根: a closer sheet instead, with our own coast)
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        const spread = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
        const fits = pts.every((q) => q[0] > 70 && q[0] < VW - 50 && q[1] > 250 && q[1] < VH - 190) && (pts.length === 1 || spread > 260);
        if (!fits) {
          const F = fitFrame(places); setFrame(F);
          pts = places.map((p, i) => [(F.L[i] - LNG0) * K, (M0 - merc(Math.max(-80, Math.min(80, p.lat)))) * K]);
          // rose in the emptiest corner (not the cartouche's), scale bar at the bottom on the other side
          const corners = [[850, 1140], [850, 340], [150, 1140]];
          const rose = corners.map((c) => ({ c, m: Math.min(...pts.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) })).sort((a, b) => b.m - a.m)[0].c;
          const scale = rose[0] > 500 && rose[1] > 900 ? [60, 1250, 0] : [940, 1250, 1];
          let seed = 7; places.forEach((p) => { for (const ch of String(p.name)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
          GEN = { pts, rose, scale, seed, geo: places.map((p, i) => ({ lat: p.lat, lng: F.L[i] })) };
        }
        // obstacles for the stamps: the cartouche (hand font 6.6u ~ 66 units per full-width char), the rose, the bar
        const cartW = 66 * emW(names[0] + ' & ' + names[1]) + 30;
        const obst = [[50, 40, 66 + Math.min(cartW, 880), 215]];
        const rs = GEN ? GEN.rose : ROSE_HON;
        obst.push([rs[0] - 104, rs[1] - 118, rs[0] + 104, rs[1] + 104]);
        obst.push(GEN ? (GEN.scale[2] ? [680, 1215, 960, 1270] : [40, 1215, 320, 1270]) : [60, 1192, 290, 1235]);
        stampLay = placeStamps(pts, places, obst);
      }
      const rt = pts.length > 1 ? route(pts, GEN && GEN.geo) : { d: '', segs: [] };
      // the world outline may still be loading: enter() redraws the sheet once it is in
      if (GEN && !window.LCWorld && VW / K > 4) PENDING.set(uid, { F: { lng0: LNG0, k: K, m0: M0 }, G: GEN });
      // arrival time per stop: segment time grows with sqrt(length), first stop at T_FIRST, last at T_LAST
      const w = rt.segs.map((l) => Math.sqrt(l));
      const wsum = w.reduce((a, b) => a + b, 0) || 1;
      const arrive = [T_FIRST]; w.forEach((x, i) => arrive.push(arrive[i] + (T_LAST - T_FIRST) * x / wsum));
      const total = rt.segs.reduce((a, b) => a + b, 0) || 1;
      let cum = 0; const fr = [0]; rt.segs.forEach((l) => { cum += l; fr.push(cum / total); });
      const dur = T_LAST - T_FIRST;
      let kf = '';
      arrive.forEach((t, i) => { kf += `${((t - T_FIRST) / dur * 100).toFixed(2)}% { stroke-dashoffset: ${(1 - fr[i]).toFixed(4)}; animation-timing-function: cubic-bezier(.45,0,.4,1); }`; });
      const km = d.n && d.n.routeKm ? d.n.routeKm : 0;
      const start = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const y0 = start.getFullYear(), y1 = (d.n && d.n.now ? d.n.now : new Date()).getFullYear();
      const stamps = places.map((p, i) => {
        const s = stampLay ? stampLay[i] : STAMP[i % STAMP.length], q = pts[i];
        if (!s) return '';
        const nm = stampLay ? s.lines.map(esc).join('<br>') : esc(p.name);
        const dt = (p.date || '').split('-');
        const date = dt.length === 3 ? `${dt[0]}.${+dt[1]}.${+dt[2]}` : '';
        return `<div class="s18-stamp s18-stamp--${s.shape} ink-${s.ink}" style="left:${f1((q[0] + s.dx) / 10)}%;top:${f1((q[1] + s.dy) / 13)}%;--r:${s.r}deg;--d:${Math.round(arrive[i])}ms${s.sc && s.sc !== 1 ? ';--sc:' + s.sc : ''}">
            <span class="s18-stamp__ink"></span><span class="s18-stamp__in"><small>${esc(spotOf(p))}</small><b>${nm}</b><i>${date}</i></span></div>`;
      }).join('');
      const pins = pts.map((q, i) => `<g class="s18-pin${i ? '' : ' s18-pin--first'}" style="--d:${i ? T_PINS + PIN_STEP * (i - 1) : T_PIN0}ms" transform="translate(${f1(q[0])} ${f1(q[1])})"><g class="s18-pin__in"><circle r="12" fill="#f6ecd6" stroke="${SHU}" stroke-width="4"/><circle r="4.6" fill="${SHU}"/></g></g>`).join('');
      const face = (n) => `<div class="s18-face s18-face--f s18-face--${n}"><svg class="s18-art" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none" aria-hidden="true"><use href="#${uid}"/></svg><i class="wa-washi"></i><span class="s18-shade"></span></div>`;
      const nameA = esc(names[0]), nameB = esc(names[1]);
      const chNo = (d.chapterNo && d.chapterNo.s18) || 5;
      const solo = places.length < 2 || km < 1;
      const soloName = places[0] ? String(places[0].name || '') : '';
      return `
      <div class="k-scene tone-mint s18">
        <svg class="s18-defs" width="0" height="0" aria-hidden="true">${mapSymbol(uid)}</svg>
        <div class="k-head-block s18-head">
          <p class="k-kicker s18-count wa-ink-in" style="--d:80ms">${esc(COPY.count(places.length))}</p>
        </div>
        <p class="wa-chapter wa-tate-in s18-chapter" style="--d:160ms;--k-dur:1.3s"><span class="wa-chapter__n">${esc(chNo === 5 ? COPY.chapterN : COPY.chapterOf(chNo))}</span><span class="wa-chapter__t">${esc(COPY.chapterT)}</span></p>
        <div class="s18-area" aria-hidden="true">
          <div class="s18-holder">
            <div class="s18-tilt">
              <div class="s18-sheet">
                <div class="s18-settle">
                  <div class="s18-panel s18-p1">${face(1)}
                    <div class="s18-panel s18-p2">${face(2)}
                      <div class="s18-face s18-face--b"><div class="s18-cover"><i></i><small>${esc(COPY.cover[0])}</small><b>${esc(COPY.cover[1])}</b><span>${nameA} &amp; ${nameB}</span></div><span class="s18-shade"></span></div>
                      <div class="s18-panel s18-p3">${face(3)}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="s18-overlay">
                <svg class="s18-ink" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none">
                  <style>@keyframes ${uid}-route { 0% { stroke-dashoffset: 1; } ${kf} 100% { stroke-dashoffset: 0; } }
                    .st.is-in .s18-route-m-${uid} { animation: ${uid}-route ${dur}ms linear ${T_FIRST}ms both; }</style>
                  <defs><mask id="${uid}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}">
                    <path class="s18-route-m s18-route-m-${uid}" d="${rt.d}" pathLength="1" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/></mask></defs>
                  <g mask="url(#${uid}-m)" fill="none" stroke-linecap="round">
                    <path d="${rt.d}" stroke="#f6ecd6" stroke-width="10" opacity=".75"/>
                    <path d="${rt.d}" stroke="${SHU}" stroke-width="4.6" stroke-dasharray="15 10"/>
                  </g>
                  ${pins}
                </svg>
                <div class="s18-haze"><i class="wa-mist" style="--h:34%;--a:.22;--t:16s"></i><i class="wa-mist" style="--h:26%;--a:.16;--t:22s;--k-phase:-7s"></i></div>
                ${stamps}
                <div class="s18-cart"><p class="s18-cart__names">${nameA} &amp; ${nameB}</p><p class="s18-cart__years">${y0} – ${y1}</p></div>
              </div>
            </div>
          </div>
        </div>
        <div class="k-foot-block s18-foot">
          <h2 class="k-title k-words wa-sumi s18-title" style="--wd:300ms;--ws:70ms" aria-label="${esc(COPY.titleAria)}">${LCKit.wordsHTML(COPY.title)}</h2>
          ${solo
            ? `<p class="s18-km"><span class="s18-km__v s18-km__v--name" style="--n:${Math.max(1, emW(soloName)).toFixed(1)}">${esc(soloName)}</span><span class="s18-km__l">${esc(COPY.start)}</span></p>`
            : `<p class="s18-km"><span class="s18-km__v">${LCKit.fmt(km)}<small>${esc(COPY.kmUnit)}</small></span><span class="s18-km__l">${esc(COPY.kmLede)}</span></p>`}
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // a fitted sheet drawn while world.js was still loading: redraw its symbol with the coastlines now
      const defs = el.querySelector('.s18-defs'), sym = defs && defs.querySelector('symbol');
      const pend = sym && PENDING.get(sym.id);
      if (pend && window.LCWorld) {
        PENDING.delete(sym.id);
        const keep = { lng0: LNG0, k: K, m0: M0 }, keepG = GEN;
        setFrame(pend.F); GEN = pend.G;
        try { defs.innerHTML = mapSymbol(sym.id); } catch (e) { /* keep the plain sheet */ }
        setFrame(keep); GEN = keepG;
      }
      // the wipe into the map story blooms out of the first place (the camera opens there)
      const first = el.querySelector('.s18-pin');
      if (first) first.setAttribute('data-wipe-origin', '');
      // the svg map text lives in <use> clones: make sure the mincho glyphs are requested
      if (document.fonts && document.fonts.load) {
        ['600 30px "Shippori Mincho B1"', '700 30px "Shippori Mincho B1"', '800 30px "Shippori Mincho B1"'].forEach((f) => document.fonts.load(f, '甲斐相模武蔵駿河遠江三河尾張美濃信濃近江伊勢紀伊大和越前飛騨越中上野湾灘太平洋日本海富士山子丑寅卯辰巳午未申酉戌亥北緯南東経西km0123456789°.').catch(() => {}));
      }
      // sound: the folded map opens on the table, the pins go in, each place is stamped when the route arrives
      if (!ctx.reduced) {
        const at = (n) => parseFloat(n.style.getPropertyValue('--d')) || 0;
        ctx.later(() => ctx.sfx('unfold'), 280);
        el.querySelectorAll('.s18-pin').forEach((n) => ctx.later(() => ctx.sfx('pin', { gain: 0.45 }), at(n) + 60));
        el.querySelectorAll('.s18-stamp').forEach((n) => ctx.later(() => ctx.sfx('stamp', { gain: 0.5, rate: 1.1 }), at(n) + 60));
      }
    },
  });
})();
