/* s18 · 제5장 · 우리의 장소 (Korean edition: the folded map is now Korea, drawn like an old 대동여지도 sheet:
   백두대간 ridge of little peaks, vertical sea names, a red 낙관 seal, 도장-style stamps; 단청 band on the cover)
   Mint chapter card. A folded paper map (three panels, Z-fold) lands on the table, unfolds itself, the ink
   layer fades in, the names are written in the cartouche and a dashed route draws itself from the first place
   to the last, stamping each one on arrival. Then the heavy title and the distance line.
   Timeline (ms on the story clock, measured on the reference chapter card 05):
     0     head row fades + rises (700 house, d50)          · folded map visible, settles 1.045 -> 1 (1000 house)
     300   panel 2 unfolds  rotateY(-176 -> 0)  750 (.65,0,.35,1) · 400 panel 3 rotateY(176 -> 0) same
     290   sheet slides 1/3 -> 0 (870, same curve)          · 300 title words rise, +70 ms each (700 house)
     1080  ink layer 0 -> 1 (270 linear)                     · 1150 cartouche handwriting (930)
     971   later pins spring in (+153 ms each) · 1315 first pin swells · 1375 route starts, stamps thump on arrival · 3110 last
     3160  distance line fades + rises (520 linear)          · idle: slow 3D drift of the whole map           */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  // simplified world outline (js/stories/world.js, shared with s19): loaded once, used by the fitted sheet
  if (!window.LCWorld && !document.querySelector('script[data-lc-world]')) {
    const ws = document.createElement('script'); ws.src = ROOT + 'js/stories/world.js'; ws.setAttribute('data-lc-world', ''); document.head.appendChild(ws);
  }
  const MAX_PLACES = 12;

  const COPY = {
    kicker: '제5장',
    count: (n) => n + '곳',
    title: '우리가 함께\n그린 지도',
    titleAria: '우리가 함께 그린 지도',
    kmUnit: 'km',
    kmLede: '바다 건너, 산 넘어, 늘 나란히.',
    cover: ['우리 둘의', '여행 지도'],
    // short names for the stamps (keyed by spot)
    stampNames: { '애월 해안도로': '애월' },
    seas: { west: '서해', east: '동해', south: '남해' },
    lng: (g) => '동경 ' + g + '°', lat: (g) => '북위 ' + g + '°',
    scale: '100 km', north: '북',
  };

  /* ---------------------------------------------------------------- map frame (viewBox 1000 x 1300, Mercator) */
  const VW = 1000, VH = 1300;
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  // the frame: our drawn map of Korea (example) or, when the places do not fit in it, a generic sheet fitted
  // around the buyer's places (set by html() before anything is drawn)
  const KRF = { lng0: 124.3, k: VW / (130.2 - 124.3), m0: merc(39.0) };
  let LNG0 = KRF.lng0, K = KRF.k, M0 = KRF.m0, GEN = null;
  const setFrame = (f) => { LNG0 = f.lng0; K = f.k; M0 = f.m0; };
  const P = (lng, lat) => [(lng - LNG0) * K, (M0 - merc(lat)) * K];
  const imerc = (m) => (2 * Math.atan(Math.exp(m * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
  const f1 = (v) => Math.round(v * 10) / 10;
  // two rounds of Chaikin corner cutting: the hand-drawn outline reads as coast, not as a polygon
  const chaikin = (f) => {
    let pts = []; for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]);
    for (let r = 0; r < 2; r++) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } pts = o; }
    const out = []; pts.forEach((q) => out.push(q[0], q[1])); return out;
  };
  const poly = (flat, close) => {
    let s = '';
    for (let i = 0; i < flat.length; i += 2) { const p = P(flat[i], flat[i + 1]); s += (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]); }
    return s + (close ? 'Z' : '');
  };
  const smooth = (flat) => {                      // Catmull-Rom -> cubic, for rivers and the mountain spine
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(P(flat[i], flat[i + 1]));
    let s = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      s += 'C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return s;
  };

  // the Korean peninsula (lng, lat), our own simplified drawing: the south in detail, the north and the mainland as a
  // plain outline closed far away; 제주 and the main islands; 소양호 / 충주호; 한강 · 북한강 · 낙동강 · 금강 · 영산강 · 섬진강
  const COAST = [121.2, 38.75, 121.6, 38.9, 122.3, 39.3, 122.9, 39.6, 123.6, 39.8, 124.3, 40.05, 124.55, 39.8, 124.7, 39.62, 124.95, 39.6, 125.2, 39.55, 125.45, 39.5, 125.55, 39.3, 125.45, 39.1, 125.35, 38.95,
    125.2, 38.8, 125.05, 38.7, 124.9, 38.62, 124.8, 38.45, 124.7, 38.25, 124.68, 38.12, 124.85, 38.05, 125.05, 37.95, 125.25, 37.88, 125.45, 37.75, 125.6, 37.82, 125.75, 37.95, 125.9, 37.9, 126.05, 37.82,
    126.2, 37.8, 126.35, 37.83, 126.47, 37.82, 126.6, 37.77, 126.565, 37.71, 126.56, 37.64, 126.6, 37.58, 126.62, 37.53, 126.63, 37.47, 126.62, 37.4, 126.68, 37.35, 126.72, 37.3, 126.66, 37.25, 126.7, 37.18,
    126.78, 37.1, 126.85, 37.02, 126.92, 36.96, 126.8, 36.93, 126.65, 36.98, 126.5, 37.02, 126.38, 36.98, 126.25, 36.93, 126.15, 36.88, 126.13, 36.8, 126.18, 36.72, 126.25, 36.68, 126.32, 36.625, 126.42, 36.6,
    126.48, 36.52, 126.5, 36.4, 126.52, 36.3, 126.55, 36.18, 126.58, 36.08, 126.68, 36.03, 126.73, 36, 126.62, 35.98, 126.55, 35.92, 126.62, 35.82, 126.55, 35.72, 126.47, 35.65, 126.52, 35.58, 126.58, 35.53,
    126.48, 35.48, 126.42, 35.4, 126.35, 35.3, 126.38, 35.18, 126.32, 35.08, 126.4, 34.95, 126.38, 34.82, 126.45, 34.7, 126.4, 34.58, 126.48, 34.45, 126.53, 34.3, 126.62, 34.35, 126.7, 34.45, 126.78, 34.52,
    126.85, 34.45, 126.95, 34.48, 127.05, 34.55, 127.15, 34.58, 127.22, 34.5, 127.3, 34.45, 127.42, 34.48, 127.5, 34.55, 127.42, 34.62, 127.35, 34.72, 127.45, 34.82, 127.55, 34.8, 127.62, 34.7, 127.68, 34.62,
    127.78, 34.7, 127.75, 34.85, 127.72, 34.92, 127.82, 34.95, 127.9, 35.02, 127.98, 35, 128.05, 35.02, 128.08, 34.92, 128.2, 34.92, 128.3, 34.98, 128.38, 34.88, 128.42, 34.82, 128.48, 34.88, 128.48, 35,
    128.55, 35.1, 128.6, 35.08, 128.68, 35.05, 128.75, 35.08, 128.85, 35.08, 128.92, 35.05, 128.97, 35.05, 129, 35.05, 129.02, 35.09, 129.04, 35.105, 129.08, 35.112, 129.1, 35.1, 129.12, 35.105, 129.125, 35.118,
    129.115, 35.135, 129.11, 35.145, 129.12, 35.153, 129.13, 35.155, 129.14, 35.152, 129.15, 35.15, 129.156, 35.156, 129.168, 35.1585, 129.175, 35.156, 129.185, 35.153, 129.195, 35.163, 129.205, 35.178, 129.225, 35.2, 129.24, 35.24,
    129.28, 35.32, 129.33, 35.4, 129.36, 35.47, 129.43, 35.48, 129.45, 35.58, 129.47, 35.68, 129.49, 35.78, 129.52, 35.88, 129.545, 35.95, 129.556, 35.99, 129.565, 36.03, 129.575, 36.06, 129.574, 36.075, 129.57, 36.0795,
    129.56, 36.085, 129.54, 36.083, 129.52, 36.075, 129.49, 36.07, 129.46, 36.06, 129.43, 36.04, 129.4, 36.025, 129.38, 36.03, 129.385, 36.06, 129.4, 36.1, 129.41, 36.2, 129.4, 36.3, 129.42, 36.42, 129.43, 36.55,
    129.42, 36.7, 129.42, 36.85, 129.4, 36.98, 129.36, 37.1, 129.3, 37.25, 129.22, 37.38, 129.17, 37.45, 129.11, 37.52, 129.05, 37.62, 129, 37.69, 128.97, 37.74, 128.958, 37.764, 128.95, 37.7735, 128.937, 37.786,
    128.922, 37.797, 128.905, 37.815, 128.87, 37.86, 128.83, 37.9, 128.75, 37.98, 128.68, 38.06, 128.6, 38.18, 128.52, 38.3, 128.45, 38.42, 128.38, 38.58, 128.3, 38.75, 128.1, 38.95, 127.9, 39.08, 127.6, 39.15,
    127.45, 39.3, 127.55, 39.55, 127.6, 39.75, 127.9, 39.85, 128.3, 40, 128.7, 40.25, 129, 40.48, 129.4, 40.7, 129.75, 40.85, 129.8, 41.2, 130.1, 41.6, 130.4, 42, 130.7, 42.3, 131.2, 43.5,
    119.5, 43.5, 119.5, 39.5];
  const ISLES = [
    [126.163, 33.3, 126.18, 33.36, 126.235, 33.405, 126.265, 33.445, 126.28, 33.462, 126.296, 33.468, 126.31, 33.467, 126.325, 33.472, 126.345, 33.476, 126.37, 33.482, 126.42, 33.5, 126.48, 33.515, 126.53, 33.52, 126.58, 33.525, 126.65, 33.54, 126.72, 33.555,
      126.78, 33.56, 126.85, 33.535, 126.9, 33.51, 126.935, 33.475, 126.94, 33.44, 126.9, 33.39, 126.85, 33.33, 126.78, 33.3, 126.7, 33.275, 126.6, 33.245, 126.5, 33.235, 126.43, 33.235, 126.35, 33.23, 126.29, 33.205, 126.24, 33.22, 126.19, 33.26],
    [126.37, 37.7, 126.4, 37.77, 126.46, 37.79, 126.53, 37.77, 126.545, 37.7, 126.53, 37.63, 126.47, 37.6, 126.4, 37.62],
    [126.38, 37.46, 126.4, 37.5, 126.46, 37.52, 126.56, 37.5, 126.58, 37.47, 126.52, 37.43, 126.43, 37.43],
    [126.29, 36.54, 126.3, 36.6, 126.36, 36.59, 126.4, 36.53, 126.43, 36.45, 126.4, 36.39, 126.36, 36.41, 126.33, 36.48],
    [126.1, 34.42, 126.13, 34.5, 126.22, 34.57, 126.32, 34.56, 126.36, 34.48, 126.3, 34.38, 126.2, 34.36],
    [126.66, 34.36, 126.74, 34.38, 126.82, 34.33, 126.76, 34.28, 126.67, 34.3],
    [126.22, 34.85, 126.32, 34.86, 126.32, 34.78, 126.22, 34.78],
    [126.08, 35.12, 126.16, 35.12, 126.16, 35.03, 126.08, 35.04],
    [125.88, 34.78, 125.98, 34.79, 126.02, 34.7, 125.9, 34.68],
    [125.4, 34.7, 125.46, 34.7, 125.46, 34.66, 125.4, 34.66],
    [127.72, 34.55, 127.8, 34.55, 127.8, 34.48, 127.72, 34.48],
    [127.82, 34.8, 127.83, 34.92, 127.93, 34.96, 128.03, 34.92, 128.06, 34.82, 128, 34.72, 127.9, 34.72],
    [128.47, 34.9, 128.47, 35, 128.55, 35.04, 128.65, 35.03, 128.72, 34.97, 128.74, 34.87, 128.66, 34.74, 128.58, 34.73, 128.52, 34.8],
    [129.035, 35.07, 129.035, 35.09, 129.065, 35.098, 129.085, 35.085, 129.08, 35.065, 129.055, 35.055],
    [128.8, 35.05, 128.85, 35.05, 128.86, 35, 128.81, 34.99],
    [124.63, 37.98, 124.72, 37.97, 124.72, 37.93, 124.63, 37.94]];
  const LAKES = [
    [127.83, 37.95, 127.9, 37.97, 127.98, 38, 128.05, 38.02, 128.06, 38, 127.98, 37.97, 127.9, 37.94, 127.84, 37.935],
    [127.95, 37, 128.03, 37.03, 128.12, 37.02, 128.2, 37, 128.21, 36.98, 128.12, 36.99, 128.03, 37, 127.96, 36.98]];
  const RIVERS = [
    [127.93, 36.98, 127.8, 37.15, 127.63, 37.3, 127.5, 37.5, 127.3, 37.53, 127.1, 37.53, 127, 37.515, 126.93, 37.535, 126.85, 37.575, 126.75, 37.63, 126.62, 37.72],
    [127.8, 38.1, 127.73, 37.88, 127.6, 37.72, 127.5, 37.55],
    [128.98, 37.15, 128.9, 36.9, 128.73, 36.57, 128.5, 36.45, 128.3, 36.4, 128.38, 36.1, 128.45, 35.85, 128.4, 35.6, 128.45, 35.45, 128.8, 35.4, 128.95, 35.2, 128.96, 35.07],
    [127.5, 35.7, 127.65, 36, 127.5, 36.4, 127.25, 36.48, 127.12, 36.46, 126.9, 36.28, 127, 36.15, 126.72, 36.02],
    [127, 35.32, 126.85, 35.15, 126.72, 35.02, 126.45, 34.8],
    [127.3, 35.6, 127.55, 35.2, 127.75, 35]];

  // 백두대간: the mountain spine, drawn the way old Korean maps (대동여지도) draw ridges, as a chain of little peaks
  const SPINE = [128.33, 38.62, 128.45, 38.15, 128.6, 37.8, 128.75, 37.48, 128.92, 37.15, 128.5, 36.95, 128.1, 36.76, 127.87, 36.54,
    127.8, 36.2, 127.75, 35.86, 127.64, 35.56, 127.73, 35.34];

  /* ---------------------------------------------------------------- generic sheet (any place in the world) */
  const KRFONT = "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const nice = (v, steps) => { const e = Math.pow(10, Math.floor(Math.log10(v))); for (const k of steps) if (k * e >= v) return k * e; return 10 * e; };
  const degTxt = (v, pos, neg) => (v < 0 ? neg : pos) + ' ' + (Math.round(Math.abs(v) * 100) / 100).toLocaleString('ko-KR') + '°';
  function rngOf(seed) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  // frame around the places: Mercator, the points kept clear of the cartouche (top) and of their stamps (bottom)
  function fitFrame(places) {
    const L = []; places.forEach((p, i) => { let l = +p.lng; if (i) { const prev = L[i - 1]; while (l - prev > 180) l -= 360; while (prev - l > 180) l += 360; } L.push(l); });
    const Ms = places.map((p) => merc(Math.max(-80, Math.min(80, +p.lat))));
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
  // compass rose (our drawing): 8 points, alternating halves, ring with ticks, 북 on top
  function roseSVG(x, y, R) {
    let rose = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(-8)">` +
      `<circle r="${R + 14}" fill="none" stroke="#2a1d14" stroke-width="1.6" opacity=".55"/><circle r="${R + 8}" fill="none" stroke="#2a1d14" stroke-width="5" stroke-dasharray="1.6 7.1" opacity=".5"/>`;
    for (let i = 0; i < 8; i++) {
      const a = i * 45, L = i % 2 ? R * .58 : R, wv = i % 2 ? 9 : 14;
      rose += `<g transform="rotate(${a})"><path d="M0 ${-L} L${wv} 0 L0 0Z" fill="#2a1d14" opacity=".82"/><path d="M0 ${-L} L${-wv} 0 L0 0Z" fill="#f6ecd6" stroke="#2a1d14" stroke-width="1.4" opacity=".95"/></g>`;
    }
    return rose + `<circle r="6" fill="#b8322a"/><text font-family="${KRFONT}" font-weight="800" font-size="30" fill="#2a1d14" y="${-R - 24}" text-anchor="middle">${COPY.north}</text></g>`;
  }
  // a red 낙관 seal, the way a painter signs: a heart in a square
  const sealSVG = (x, y) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(4)" opacity=".8"><rect x="-26" y="-26" width="52" height="52" rx="5" fill="none" stroke="#b8322a" stroke-width="4"/>` +
    `<rect x="-19" y="-19" width="38" height="38" rx="3" fill="#b8322a"/><path transform="scale(1.15)" d="M0 10.5s-10-6-11.6-12.2C-12.8-6-10-9.6-6.3-9.6c2.6 0 4.6 1.4 6.3 3.4 1.7-2 3.7-3.4 6.3-3.4 3.7 0 6.5 3.6 5.3 7.9C10 4.5 0 10.5 0 10.5z" fill="#f6ecd6"/></g>`;
  function genericSymbol(id, G) {
    const lngA = LNG0, lngB = LNG0 + VW / K, mTop = M0, mBot = M0 - VH / K;
    const latTop = imerc(mTop), latBot = imerc(mBot), latMid = imerc((mTop + mBot) / 2);
    const step = nice((lngB - lngA) / 4.2, [1, 2, 2.5, 5]);
    let grat = '', glab = '';
    const T = `font-family="${KRFONT}" font-weight="700" font-size="19" fill="#2a1d14" opacity=".6"`;
    for (let g = Math.ceil(lngA / step) * step; g < lngB; g += step) {
      const x = f1((g - LNG0) * K); if (x < 60 || x > VW - 60) continue;
      let gl = g; while (gl > 180) gl -= 360; while (gl < -180) gl += 360;
      grat += `<line x1="${x}" y1="0" x2="${x}" y2="${VH}"/>`; glab += `<text x="${x + 8}" y="46">${degTxt(gl, '동경', '서경')}</text>`;
    }
    const lstep = nice((latTop - latBot) / 4.6, [1, 2, 2.5, 5]);
    for (let g = Math.ceil(latBot / lstep) * lstep; g < latTop; g += lstep) {
      const y = f1(P(0, g)[1]); if (y < 240 || y > VH - 60) continue;                                   // (clear of the cartouche)
      grat += `<line x1="0" y1="${y}" x2="${VW}" y2="${y}"/>`; glab += `<text x="34" y="${y - 10}">${degTxt(g, '북위', '남위')}</text>`;
    }
    // coastlines from the world outline when the sheet covers a region (> ~4° wide: the outline is too coarse
    // for a town sheet, which keeps the plain paper with hills)
    const WL = (lngB - lngA) > 4 ? worldPaths() : null;
    G.land = !!WL;
    // hills: a few clusters of wobbly contour lines, away from the places (decoration only)
    const rnd = rngOf(G.seed); let hills = '';
    for (let h = 0, tries = 0; h < 5 && tries < 60; tries++) {
      const cx = 120 + rnd() * 760, cy = 260 + rnd() * 900;
      if (G.pts.some((q) => Math.hypot(q[0] - cx, q[1] - cy) < 170) || Math.hypot(G.rose[0] - cx, G.rose[1] - cy) < 200) continue;
      if (WL && !inPathD(WL.land, cx, cy)) continue;
      h++;
      const ph = rnd() * 6.28, rings = 3 + Math.floor(rnd() * 3), base = 26 + rnd() * 20;
      for (let r = 1; r <= rings; r++) {
        let dd = '';
        for (let a = 0; a <= 24; a++) {
          const t = a / 24 * Math.PI * 2, rr = base * r * (1 + .18 * Math.sin(3 * t + ph) + .09 * Math.sin(5 * t + ph * 2));
          dd += (a ? 'L' : 'M') + f1(cx + rr * Math.cos(t) * 1.25) + ' ' + f1(cy + rr * Math.sin(t));
        }
        hills += `<path d="${dd}Z"/>`;
      }
    }
    // scale bar (four cells) and compass rose, in the free corners chosen by html()
    const kmU = K / (111.32 * Math.cos(latMid * Math.PI / 180));
    const km = nice(260 / kmU, [1, 2, 2.5, 5]), bw = km * kmU, sb = G.scale;
    const kmTxt = km >= 1 ? (Math.round(km * 10) / 10).toLocaleString('ko-KR') + ' km' : Math.round(km * 1000) + ' m';
    const st = `font-family="${KRFONT}" font-weight="700" font-size="17" fill="#2a1d14" opacity=".75"`;
    let scale = `<g transform="translate(${f1(sb[0] - (sb[2] ? bw : 0))} ${f1(sb[1])})"><rect x="0" y="0" width="${f1(bw)}" height="9" fill="none" stroke="#2a1d14" stroke-width="1.6"/>`;
    for (let i = 0; i < 4; i += 2) scale += `<rect x="${f1(i * bw / 4)}" y="0" width="${f1(bw / 4)}" height="9" fill="#2a1d14"/>`;
    scale += `<text x="0" y="-9" ${st}>0</text><text x="${f1(bw)}" y="-9" text-anchor="end" ${st}>${kmTxt}</text></g>`;
    // land: the same engraved water-lining as our map of Korea (rings drawn from one shared path)
    let landSVG = '';
    if (WL) {
      const sc = Math.max(.45, Math.min(1, 60 / (VW / K)));     // continent / world sheets: thinner lining
      let rings = '';
      for (let k = 5; k >= 1; k--) { const w = f1(k * 15 * sc); rings += `<use href="#${id}-l" stroke="#fff" stroke-width="${f1(w + 2.4)}"/><use href="#${id}-l" stroke="#000" stroke-width="${w}"/>`; }
      landSVG = `<defs><path id="${id}-l" d="${WL.land}" fill="none" stroke-linejoin="round"/>
          <mask id="${id}-r" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#000"/>${rings}<path d="${WL.land}" fill="#000"/></mask></defs>
        <rect width="${VW}" height="${VH}" fill="#5b7f8c" opacity=".1"/>
        <rect width="${VW}" height="${VH}" fill="#3e6170" opacity=".42" mask="url(#${id}-r)"/>
        <path d="${WL.land}" fill="#c9a96e" opacity=".16"/>
        ${WL.lakes ? `<path d="${WL.lakes}" fill="#5b7f8c" opacity=".32"/>` : ''}
        <path d="${WL.land}${WL.lakes}" fill="none" stroke="#2a1d14" stroke-width="2.2" stroke-linejoin="round" opacity=".72"/>`;
    }
    return `<symbol id="${id}" viewBox="0 0 ${VW} ${VH}">
      ${WL ? landSVG : `<rect width="${VW}" height="${VH}" fill="#c9a96e" opacity=".12"/>`}
      <g fill="none" stroke="#4d5a3a" stroke-width="1.6" opacity=".24" stroke-linejoin="round">${hills}</g>
      <g stroke="#2a1d14" stroke-width="1.1" opacity=".26">${grat}</g>
      <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" fill="none" stroke="#2a1d14" stroke-width="2" opacity=".5"/>
      <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="#2a1d14" stroke-width=".9" opacity=".4"/>
      <g ${T}>${glab}</g>
      ${scale}
      ${roseSVG(G.rose[0], G.rose[1], 74)}
      ${sealSVG(G.seal[0], G.seal[1])}
    </symbol>`;
  }

  /* ---------------------------------------------------------------- the paper map, drawn once as a <symbol> */
  function mapSymbol(id) {
    if (GEN) return genericSymbol(id, GEN);
    const land = poly(chaikin(COAST), true) + ISLES.map((p) => poly(chaikin(p), true)).join('');
    const lakes = LAKES.map((p) => poly(chaikin(p), true)).join('');
    let rings = '';
    for (let k = 7; k >= 1; k--) {                                     // engraved water-lining along the coast
      const w = k * 13;
      rings += `<path d="${land}" fill="none" stroke="#fff" stroke-width="${w + 2.4}" stroke-linejoin="round"/>` +
               `<path d="${land}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round"/>`;
    }
    let grat = '';
    [125, 127, 129].forEach((g) => { const x = f1(P(g, 36)[0]); grat += `<line x1="${x}" y1="0" x2="${x}" y2="${VH}"/>`; });
    [34, 36, 38].forEach((g) => { const y = f1(P(127, g)[1]); grat += `<line x1="0" y1="${y}" x2="${VW}" y2="${y}"/>`; });
    let glab = '';
    [125, 127, 129].forEach((g) => { const x = f1(P(g, 36)[0]); glab += `<text x="${x + 8}" y="46">${COPY.lng(g)}</text>`; });
    [34, 36].forEach((g) => { const y = f1(P(127, g)[1]); glab += `<text x="34" y="${y - 10}">${COPY.lat(g)}</text>`; });
    // svg text is styled with attributes: css does not reach the <use> clones
    const KR = "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif", SERIF = "'Gowun Batang', 'Nanum Myeongjo', serif";
    const T = {
      st: `font-family="${KR}" font-weight="700" font-size="25" letter-spacing="2" fill="#2a1d14" opacity=".44" text-anchor="middle"`,
      sts: `font-family="${KR}" font-weight="700" font-size="22" letter-spacing="1.6" fill="#2a1d14" opacity=".4" text-anchor="middle"`,
      sea: `font-family="${SERIF}" font-weight="700" font-size="50" fill="#3e6170" opacity=".66" text-anchor="middle"`,
    };
    const lbl = (txt, lng, lat, cls) => { const p = P(lng, lat); return `<text ${T[cls]} x="${f1(p[0])}" y="${f1(p[1])}">${txt}</text>`; };
    // vertical label (one syllable under the other, as on old maps)
    const lblV = (txt, lng, lat, cls) => { const p = P(lng, lat); return `<text ${T[cls]} x="${f1(p[0])}" y="${f1(p[1])}">` + [...txt].map((c, i) => `<tspan x="${f1(p[0])}" dy="${i ? 58 : 0}">${c}</tspan>`).join('') + '</text>'; };
    // the ridge: a soft line with little peaks every ~26 units
    const sp = []; for (let i = 0; i < SPINE.length; i += 2) sp.push(P(SPINE[i], SPINE[i + 1]));
    let peaks = '';
    for (let i = 0; i < sp.length - 1; i++) {
      const a = sp[i], b = sp[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 26));
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, h = 13 + ((i * 7 + k * 5) % 3) * 3;
        peaks += `<path d="M${f1(x - 11)} ${f1(y + 5)}Q${f1(x - 3)} ${f1(y - h)} ${f1(x)} ${f1(y - h)}Q${f1(x + 3)} ${f1(y - h)} ${f1(x + 11)} ${f1(y + 5)}"/>`;
      }
    }
    // little waves in the sea and a scale bar (100 km)
    const waves = [[125.5, 37.25], [125.0, 36.0], [125.7, 34.6], [126.9, 33.9], [128.2, 34.3], [129.9, 35.5], [129.7, 34.5], [125.4, 33.5]]
      .map((w) => { const p = P(w[0], w[1]); return `<path transform="translate(${f1(p[0])} ${f1(p[1])})" d="M-18 0q4.5-6 9 0t9 0t9 0t9 0M-12 9q4.5-6 9 0t9 0t9 0"/>`; }).join('');
    const kmU = K / 91, sb0 = P(128.85, 33.3);
    const tf = `font-family="${KR}" font-weight="700" font-size="17" fill="#2a1d14" opacity=".75"`;
    let scale = `<g transform="translate(${f1(sb0[0])} ${f1(sb0[1])})"><rect x="0" y="0" width="${f1(100 * kmU)}" height="9" fill="none" stroke="#2a1d14" stroke-width="1.6"/>`;
    for (let i = 0; i < 2; i++) scale += `<rect x="${f1(i * 50 * kmU)}" y="0" width="${f1(25 * kmU)}" height="9" fill="#2a1d14"/>`;
    scale += `<text x="0" y="-9" ${tf}>0</text><text x="${f1(100 * kmU)}" y="-9" text-anchor="end" ${tf}>${COPY.scale}</text></g>`;
    // compass rose (our drawing): 8 points, alternating halves, ring with ticks, 북 on top
    const cr = P(125.15, 35.3), R = 74;
    let rose = `<g transform="translate(${f1(cr[0])} ${f1(cr[1])}) rotate(-8)">` +
      `<circle r="${R + 14}" fill="none" stroke="#2a1d14" stroke-width="1.6" opacity=".55"/><circle r="${R + 8}" fill="none" stroke="#2a1d14" stroke-width="5" stroke-dasharray="1.6 7.1" opacity=".5"/>`;
    for (let i = 0; i < 8; i++) {
      const a = i * 45, L = i % 2 ? R * .58 : R, wv = i % 2 ? 9 : 14;
      rose += `<g transform="rotate(${a})"><path d="M0 ${-L} L${wv} 0 L0 0Z" fill="#2a1d14" opacity=".82"/><path d="M0 ${-L} L${-wv} 0 L0 0Z" fill="#f6ecd6" stroke="#2a1d14" stroke-width="1.4" opacity=".95"/></g>`;
    }
    rose += `<circle r="6" fill="#b8322a"/><text font-family="${KR}" font-weight="800" font-size="30" fill="#2a1d14" y="${-R - 24}" text-anchor="middle">${COPY.north}</text></g>`;
    // a red 낙관 seal in the corner, the way a painter signs: a heart in a square
    const sealP = P(129.55, 33.75);
    const seal = `<g transform="translate(${f1(sealP[0])} ${f1(sealP[1])}) rotate(4)" opacity=".8"><rect x="-26" y="-26" width="52" height="52" rx="5" fill="none" stroke="#b8322a" stroke-width="4"/>` +
      `<rect x="-19" y="-19" width="38" height="38" rx="3" fill="#b8322a"/><path transform="scale(1.15)" d="M0 10.5s-10-6-11.6-12.2C-12.8-6-10-9.6-6.3-9.6c2.6 0 4.6 1.4 6.3 3.4 1.7-2 3.7-3.4 6.3-3.4 3.7 0 6.5 3.6 5.3 7.9C10 4.5 0 10.5 0 10.5z" fill="#f6ecd6"/></g>`;
    return `<symbol id="${id}" viewBox="0 0 ${VW} ${VH}">
      <defs><mask id="${id}-r" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#000"/>${rings}<path d="${land}" fill="#000"/></mask></defs>
      <rect width="${VW}" height="${VH}" fill="#5b7f8c" opacity=".1"/>
      <rect width="${VW}" height="${VH}" fill="#3e6170" opacity=".42" mask="url(#${id}-r)"/>
      <path d="${land}" fill="#c9a96e" opacity=".16"/>
      <path d="${lakes}" fill="#5b7f8c" opacity=".35"/>
      <g fill="none" stroke="#5b7f8c" stroke-width="2.2" opacity=".55" stroke-linecap="round">${RIVERS.map((r) => `<path d="${smooth(r)}"/>`).join('')}</g>
      <g fill="none" stroke="#4d5a3a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".55">${peaks}</g>
      <path d="${land}" fill="none" stroke="#2a1d14" stroke-width="2.6" stroke-linejoin="round" opacity=".78"/>
      <g stroke="#2a1d14" stroke-width="1.1" opacity=".26">${grat}</g>
      <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" fill="none" stroke="#2a1d14" stroke-width="2" opacity=".5"/>
      <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="#2a1d14" stroke-width=".9" opacity=".4"/>
      <g font-family="${KR}" font-weight="700" font-size="19" fill="#2a1d14" opacity=".6">${glab}</g>
      <g fill="none" stroke="#3e6170" stroke-width="2.4" stroke-linecap="round" opacity=".5">${waves}</g>
      ${scale}
      ${lbl('경기도', 127.3, 37.15, 'st')}${lbl('강원도', 128.35, 37.2, 'st')}${lbl('충청북도', 127.6, 36.85, 'sts')}
      ${lbl('충청남도', 126.8, 36.45, 'sts')}${lbl('전라북도', 127.05, 35.75, 'sts')}${lbl('전라남도', 126.9, 34.95, 'sts')}
      ${lbl('경상북도', 128.0, 36.35, 'sts')}${lbl('경상남도', 128.75, 35.5, 'sts')}
      ${lblV(COPY.seas.west, 125.2, 36.45, 'sea')}${lblV(COPY.seas.east, 129.82, 37.45, 'sea')}${lbl(COPY.seas.south, 128.45, 33.85, 'sea')}
      ${rose}${seal}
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
    const A = v(a), B = v(b), om = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
    const out = []; let prev = a.lng;
    for (let k = 0; k <= n; k++) {
      const t = k / n, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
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

  // stamp layout per place (offset of the stamp centre from the point, in viewBox units) and ink
  // (laid out for our five places so every stamp stays inside the inner border and clear of the compass)
  const STAMP = [
    { dx: -150, dy: 120, r: -6, ink: 'red', shape: 'rect' },       // 서울: over the west coast, clear of the cartouche
    { dx: -40, dy: -120, r: 5, ink: 'blue', shape: 'oval' },       // 강릉: above, in the north
    { dx: -170, dy: -110, r: -3, ink: 'green', shape: 'round' },   // 제주: up-left, in the sea
    { dx: 70, dy: 140, r: 4, ink: 'violet', shape: 'notch' },      // 부산: below-right, in the sea
    { dx: 10, dy: -95, r: -2.5, ink: 'red', shape: 'seal' }];      // 포항: a square 도장 above the cape
  // pins: the later stops are marked while the ink layer fades in (spring pops 971 ms, +153 ms each);
  // the first stop gets its pin last, a short swell as the route leaves it (1315 ms), as on the reference
  const T_PIN0 = 1315, T_PINS = 971, PIN_STEP = 153;
  const T_FIRST = 1375, T_LAST = 3110;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const two = (n) => String(n).padStart(2, '0');
  const cap = (s, n) => { const a = [...String(s || '').trim()]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); };

  /* a buyer's places: our map of Korea when every place sits well inside it; otherwise (abroad, e.g. 오사카, or
     places far apart) a generic sheet fitted around them, with the world's coastlines (see fitFrame) */
  const PENDING = new Map();                     // sheets drawn before the world outline arrived (uid -> frame)
  // stamp texts of a buyer's place: small = city (with the country abroad), big = the spot, date YY.MM.DD
  function stampText(p) {
    const city = p.abroad && p.country && p.country !== p.name ? `${p.country} · ${p.name}` : (p.name || '');
    const spot = String(p.spot || '').trim();
    return { small: cap(spot ? city : (p.region && p.region !== p.name ? p.region : ''), 14), big: cap(spot || p.name, 9) };
  }
  // stamps of a buyer's places: each one beside its pin, inside the border, clear of the others and of the cartouche/rose
  function placeStamps(pts, texts, obst, places) {
    const SH = ['rect', 'oval', 'round', 'notch', 'seal'], INK = ['red', 'blue', 'green', 'violet', 'red'];
    const boxes = obst.slice(), out = [];
    pts.forEach((q) => boxes.push([q[0] - 24, q[1] - 24, q[0] + 24, q[1] + 24]));
    const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    // the same place twice (a return trip): one stamp, the first visit
    const dup = texts.map((t, i) => texts.findIndex((o, j) => j < i && o.big === t.big && (places[j].name || '') === (places[i].name || '') && Math.abs(places[j].lat - places[i].lat) + Math.abs(places[j].lng - places[i].lng) < 0.05) >= 0);
    // many places: smaller stamps (they still have to fit beside their pins without covering each other)
    const n = dup.filter((x) => !x).length, stampSc = n <= 5 ? 1 : n <= 7 ? .8 : n <= 9 ? .66 : .56;
    texts.forEach((tx, i) => {
      if (dup[i]) { out.push(null); return; }
      const big = [...tx.big].length, small = [...tx.small].length;
      let shape = SH[i % SH.length];
      if (shape === 'round' && (big > 4 || small > 5)) shape = 'rect';
      // measured on the stamp css: big glyph ~47 units, small ~26, frame + padding ~80 wide; three lines ~160 high
      let w = Math.max(big * 47, small * 26, 120) + 80, h = tx.small ? 160 : 128;
      if (shape === 'oval') { w += 36; h += 16; }
      if (shape === 'round') { w = h = Math.max(230, w); }
      const sc = (w > 420 ? 420 / w : 1) * stampSc; w *= sc; h *= sc;
      const q = pts[i], gx = w / 2 + 34 * stampSc, gy = h / 2 + 34 * stampSc;
      const cand = [[0, gy], [0, -gy], [gx, gy * .7], [-gx, gy * .7], [gx, -gy * .7], [-gx, -gy * .7], [gx + 10, 0], [-gx - 10, 0],
        [0, gy * 1.9], [0, -gy * 1.9], [gx * 1.6, gy * 1.2], [-gx * 1.6, gy * 1.2], [gx * 1.6, -gy * 1.2], [-gx * 1.6, -gy * 1.2]];
      // crowded sheets: also a ring of farther spots around the pin (nearer is better, overlapping is worse)
      if (n > 5) for (let r = 1.3; r <= 2.9; r += .4) for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; cand.push([Math.cos(t) * gx * r, Math.sin(t) * gy * r]); }
      let best = null;
      cand.forEach(([dx, dy], ci) => {
        const x = q[0] + dx, y = q[1] + dy, b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
        const oob = Math.max(0, 44 - b[0]) + Math.max(0, b[2] - (VW - 44)) + Math.max(0, 44 - b[1]) + Math.max(0, b[3] - (VH - 44));
        let ov = 0; boxes.forEach((o) => { ov += over(b, o); });
        const s = oob * 400 + (ci < 14 ? ci * 50 : 700 + Math.hypot(dx, dy) * 3) + ov * 4;
        if (!best || s < best.s) best = { s, dx, dy, b, ov, oob };
      });
      // no free spot left near the pin: the pin stays, the stamp is left out (better than stamps on stamps)
      if (n > 5 && (best.ov > w * h * .22 || best.oob > 30)) { out.push(null); return; }
      boxes.push(best.b);
      out.push({ dx: Math.round(best.dx), dy: Math.round(best.dy), r: [-6, 5, -3, 4, -2.5][i % 5], ink: INK[i % INK.length], shape, sc });
    });
    return out;
  }

  LCStories.define('s18', {
    title: '5장 · 우리의 장소',
    duration: 4800,
    kitTone: 'mint',
    html(d) {
      const uid = 'm' + Math.random().toString(36).slice(2, 8);
      const places = (d.places || []).filter((p) => p && isFinite(+p.lat) && isFinite(+p.lng) && p.lat !== '' && p.lng !== '').slice(0, MAX_PLACES);
      const custom = !!d.custom;
      setFrame(KRF); GEN = null;
      let pts = places.map((p) => P(+p.lng, +p.lat));
      let names = d.couple ? [d.couple.a || '하린', d.couple.b || '도윤'] : ['하린', '도윤'];
      const nameLen = [...names[0]].length + [...names[1]].length;
      // long names: the cartouche writes smaller (the sheet is 1000 units wide, the hand face ~70 units a glyph)
      const cs = custom && nameLen > 8 ? Math.max(.55, 8 / nameLen) : 1;
      let stampLay = null, texts = null;
      if (custom && places.length) {
        // our map of Korea only when every place sits well inside it (제주 to 속초); otherwise a sheet fitted to the places
        const fits = pts.every((q) => q[0] > 70 && q[0] < VW - 70 && q[1] > 150 && q[1] < VH - 70);
        if (!fits) {
          const F = fitFrame(places); setFrame(F);
          pts = places.map((p, i) => [(F.L[i] - LNG0) * K, (M0 - merc(Math.max(-80, Math.min(80, +p.lat)))) * K]);
          // compass in the emptiest corner (not the cartouche's), scale bar at the bottom on the other side, seal above it
          const corners = [[858, 1150], [858, 330], [142, 1150]];
          const rose = corners.map((c) => ({ c, m: Math.min(...pts.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) })).sort((a, b) => b.m - a.m)[0].c;
          const scale = rose[0] > 500 && rose[1] > 900 ? [60, 1250, 0] : [940, 1250, 1];
          const seal = scale[2] ? [900, 1180] : [100, 1180];
          let seed = 7; places.forEach((p) => { for (const ch of String(p.name || '')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
          GEN = { pts, rose, scale, seal, seed, geo: places.map((p, i) => ({ lat: +p.lat, lng: F.L[i] })) };
        }
        texts = places.map(stampText);
        const cartW = Math.min(900, 140 + 70 * cs * (nameLen + 2));
        const obst = [[50, 40, 66 + cartW, 215]];
        if (GEN) {
          const r = GEN.rose, s = GEN.seal;
          obst.push([r[0] - 100, r[1] - 125, r[0] + 100, r[1] + 100], GEN.scale[2] ? [600, 1215, 960, 1270] : [40, 1215, 400, 1270], [s[0] - 40, s[1] - 40, s[0] + 40, s[1] + 40]);
        } else {
          const rose = P(125.15, 35.3), seal = P(129.55, 33.75), bar = P(128.85, 33.3);
          obst.push([rose[0] - 100, rose[1] - 125, rose[0] + 100, rose[1] + 100], [seal[0] - 40, seal[1] - 40, seal[0] + 40, seal[1] + 40], [bar[0] - 10, bar[1] - 30, bar[0] + 180, bar[1] + 15]);
        }
        stampLay = placeStamps(pts, texts, obst, places);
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
        const small = texts ? texts[i].small : p.name;
        const nm = texts ? texts[i].big : (COPY.stampNames[p.spot] || p.spot || p.name);
        const dt = (p.date || '').split('-');
        const date = dt.length === 3 ? `${dt[0].slice(2)}.${dt[1]}.${dt[2]}` : '';
        return `<div class="s18-stamp s18-stamp--${s.shape} ink-${s.ink}" style="left:${f1((q[0] + s.dx) / 10)}%;top:${f1((q[1] + s.dy) / 13)}%;--r:${s.r}deg;--d:${Math.round(arrive[i])}ms${s.sc && s.sc !== 1 ? ';--sc:' + s.sc.toFixed(3) : ''}">
            <i class="k-hit-ring" aria-hidden="true"></i><span class="s18-stamp__in">${small ? `<small>${esc(small)}</small>` : ''}<b>${esc(nm)}</b><i>${date}</i></span></div>`;
      }).join('');
      const pins = pts.map((q, i) => `<g class="s18-pin${i ? '' : ' s18-pin--first'}" style="--d:${i ? T_PINS + PIN_STEP * (i - 1) : T_PIN0}ms" transform="translate(${f1(q[0])} ${f1(q[1])})"><circle class="s18-pin__ring" r="13" fill="none" stroke="#b8322a" stroke-width="2.4"/><g class="s18-pin__in"><circle r="13" fill="#f6ecd6" stroke="#b8322a" stroke-width="4.2"/><circle r="5" fill="#b8322a"/></g></g>`).join('');
      const face = (n) => `<div class="s18-face s18-face--f s18-face--${n}"><svg class="s18-art" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none" aria-hidden="true"><use href="#${uid}"/></svg><span class="s18-shade"></span></div>`;
      const nameA = esc(names[0]), nameB = esc(names[1]);
      return `
      <div class="k-scene tone-mint s18">
        <svg class="s18-defs" width="0" height="0" aria-hidden="true">${mapSymbol(uid)}</svg>
        <div class="k-head-block s18-head">
          <p class="k-kicker">제${(d.chapterNo && d.chapterNo.s18) || 5}장</p>
          <p class="k-kicker s18-count">${esc(COPY.count(places.length))}</p>
        </div>
        <div class="s18-area" aria-hidden="true">
          <div class="s18-holder">
            <div class="s18-tilt">
              <div class="s18-sheet">
                <div class="s18-settle">
                  <div class="s18-panel s18-p1">${face(1)}
                    <div class="s18-panel s18-p2">${face(2)}
                      <div class="s18-face s18-face--b"><div class="s18-cover"><i></i><b>${esc(COPY.cover[0])}<br>${esc(COPY.cover[1])}</b><span>${nameA} &amp; ${nameB}</span></div><span class="s18-shade"></span></div>
                      <div class="s18-panel s18-p3">${face(3)}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="s18-overlay"><span class="s18-gloss k-shimmer" aria-hidden="true"></span>
                <svg class="s18-ink" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none">
                  <style>@keyframes ${uid}-route { 0% { stroke-dashoffset: 1; } ${kf} 100% { stroke-dashoffset: 0; } }
                    .st.is-in .s18-route-m-${uid} { animation: ${uid}-route ${dur}ms linear ${T_FIRST}ms both; }</style>
                  <defs><mask id="${uid}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}">
                    <path class="s18-route-m s18-route-m-${uid}" d="${rt.d}" pathLength="1" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/></mask></defs>
                  <g mask="url(#${uid}-m)" fill="none" stroke-linecap="round">
                    <path d="${rt.d}" stroke="#f6ecd6" stroke-width="10" opacity=".75"/>
                    <path d="${rt.d}" stroke="#b8322a" stroke-width="4.6" stroke-dasharray="15 10"/>
                  </g>
                  ${pins}
                </svg>
                ${stamps}
                <div class="s18-cart"${cs !== 1 ? ` style="--cs:${cs.toFixed(3)}"` : ''}><p class="s18-cart__names">${nameA} &amp; ${nameB}</p><p class="s18-cart__years">${y0} – ${y1}</p></div>
              </div>
            </div>
          </div>
        </div>
        <div class="k-foot-block s18-foot">
          <h2 class="k-title k-words s18-title" style="--wd:300ms;--ws:70ms" aria-label="${esc(COPY.titleAria)}">${LCKit.wordsHTML(COPY.title)}</h2>
          ${custom && places.length && (places.length < 2 || km < 1)
            ? `<p class="s18-km"><span class="s18-km__v"><span class="s18-km__n">${esc(cap(places[0].name, 8))}</span></span><span class="s18-km__l">여기서 시작된 우리 이야기.</span></p>`
            : `<p class="s18-km"><span class="s18-km__v"><span class="s18-km__n" data-km="${km}">${(d.fmt && d.fmt.nf ? d.fmt.nf(km) : LCKit.fmt(km))}</span><small> ${esc(COPY.kmUnit)}</small></span><span class="s18-km__l">${esc(COPY.kmLede)}</span></p>`}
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
      // the heart wipe into the map story blooms out of the first place (the camera opens there)
      const first = el.querySelector('.s18-pin');
      if (first) first.setAttribute('data-wipe-origin', '');
      // sound: the folded map opens on the table, the pins go in, each place is stamped when the route arrives
      // motion pass: 무궁화 petals drift over the table, the distance rolls up, the last stamp ends in a petal burst
      const kmEl = el.querySelector('.s18-km__n'), kmTo = kmEl ? +kmEl.getAttribute('data-km') || 0 : 0;
      const nf = (v) => (ctx.d && ctx.d.fmt && ctx.d.fmt.nf ? ctx.d.fmt.nf(v) : LCKit.fmt(v));
      if (!ctx.reduced) {
        const scene = el.querySelector('.s18');
        LCKit.kr.petals(scene, { n: 9, kind: 'mg', seed: 18, size: [1.8, 3.2], dur: [9, 14] });
        if (kmEl && kmTo) { kmEl.textContent = nf(0); ctx.later(() => LCKit.countUp(ctx, kmEl, { to: kmTo, dur: 1100, format: nf }), 3200); }
        ctx.later(() => {
          const pins = el.querySelectorAll('.s18-pin__in'), last = pins[pins.length - 1];
          if (!last || !scene) return;
          const a = last.getBoundingClientRect(), b = scene.getBoundingClientRect(), k = b.width / (scene.offsetWidth || b.width) || 1;
          LCKit.kr.burst(scene, { x: ((a.left + a.width / 2 - b.left) / k).toFixed(0) + 'px', y: ((a.top + a.height / 2 - b.top) / k).toFixed(0) + 'px', n: 18, kind: 'petal', spread: 22, ctx });
        }, T_LAST + 120);
        const at = (n) => parseFloat(n.style.getPropertyValue('--d')) || 0;
        ctx.later(() => ctx.sfx('unfold'), 280);
        el.querySelectorAll('.s18-pin').forEach((n) => ctx.later(() => ctx.sfx('pin', { gain: 0.45 }), at(n) + 60));
        el.querySelectorAll('.s18-stamp').forEach((n) => ctx.later(() => ctx.sfx('stamp', { gain: 0.5, rate: 1.1 }), at(n) + 60));
      }
    },
  });
})();
