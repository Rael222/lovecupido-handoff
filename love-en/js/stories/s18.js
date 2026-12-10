/* s18 · Capítulo 05 · Os nossos lugares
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
  // simplified world outline (js/stories/world.js, shared with s19): loaded once, used by the generic sheet
  if (!window.LCWorld && !document.querySelector('script[data-lc-world]')) {
    const ws = document.createElement('script'); ws.src = ROOT + 'js/stories/world.js'; ws.setAttribute('data-lc-world', ''); document.head.appendChild(ws);
  }
  const MAX_PLACES = 12;

  const COPY = {
    kicker: 'Capítulo 05',
    count: (n) => n + ' lugares',
    title: 'O mapa que\na gente\ndesenhou',
    titleAria: 'O mapa que a gente desenhou',
    kmUnit: 'km',
    kmLede: 'de estrada, mar e serra, sempre lado a lado.',
    cover: ['Mapa dos', 'nossos lugares'],
    stampNames: { 'Chapada Diamantina': ['Chapada', 'Diamantina'], 'Praia do Forte': ['Praia do', 'Forte'], 'Rio de Janeiro': ['Rio de', 'Janeiro'] },
    sea: ['Oceano', 'Atlântico'],
  };

  /* ---------------------------------------------------------------- map frame (viewBox 1000 x 1300, Mercator) */
  const VW = 1000, VH = 1300;
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  // the frame: our drawn map of the Bahia-to-São-Paulo coast (example) or, when the places do not fit in it,
  // a generic sheet fitted around the customer's places (set by html() before anything is drawn)
  const BR = { lng0: -48.6, k: VW / (-35.8 - -48.6), m0: merc(-9.8) };
  let LNG0 = BR.lng0, K = BR.k, M0 = BR.m0, GEN = null;
  const setFrame = (f) => { LNG0 = f.lng0; K = f.k; M0 = f.m0; };
  const P = (lng, lat) => [(lng - LNG0) * K, (M0 - merc(lat)) * K];
  const imerc = (m) => (2 * Math.atan(Math.exp(m * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
  const f1 = (v) => Math.round(v * 10) / 10;
  const poly = (flat, close) => {
    let s = '';
    for (let i = 0; i < flat.length; i += 2) { const p = P(flat[i], flat[i + 1]); s += (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]); }
    return s + (close ? 'Z' : '');
  };
  const smooth = (flat) => {                      // Catmull-Rom -> cubic, for rivers
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(P(flat[i], flat[i + 1]));
    let s = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      s += 'C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return s;
  };

  // east coast of Brazil (lng, lat), north -> south, closed far inland (our own simplified drawing)
  const COAST = [-34.8, -7.6, -34.88, -8.05, -34.95, -8.4, -35.1, -8.8, -35.4, -9.25, -35.72, -9.67, -35.95, -9.95,
    -36.17, -10.14, -36.4, -10.5, -36.7, -10.7, -37.03, -10.98, -37.2, -11.2, -37.37, -11.45, -37.6, -11.82, -37.82, -12.17,
    -37.995, -12.585, -38.17, -12.76, -38.36, -12.955, -38.49, -13.014, -38.533, -13.011, -38.505, -12.935, -38.455, -12.82,
    -38.54, -12.745, -38.66, -12.64, -38.78, -12.71, -38.92, -12.78, -38.89, -12.95, -38.86, -13.03, -38.93, -13.2,
    -38.97, -13.33, -38.92, -13.42, -38.97, -13.62, -38.98, -13.85, -39.0, -14.1, -38.99, -14.28, -39.04, -14.79, -39.0, -15.2,
    -38.96, -15.55, -38.92, -15.8, -38.98, -16.1, -39.07, -16.48, -39.16, -16.85, -39.22, -17.36, -39.25, -17.75, -39.6, -18.15,
    -39.73, -18.6, -39.8, -19.4, -39.81, -19.64, -40.15, -20.1, -40.3, -20.36, -40.62, -20.8, -40.98, -21.4, -41.02, -21.62,
    -40.97, -21.9, -40.99, -22.05, -41.6, -22.3, -41.95, -22.55, -41.87, -22.76, -42.03, -22.98, -42.5, -22.935, -43.04, -22.975,
    -43.13, -22.92, -43.07, -22.83, -43.08, -22.68, -43.22, -22.7, -43.24, -22.84, -43.17, -22.925, -43.19, -22.985,
    -43.3, -23.01, -43.58, -23.06, -44.02, -23.05, -43.7, -22.93, -44.04, -22.95, -44.32, -23.02, -44.7, -23.2, -44.72, -23.35,
    -45.07, -23.45, -45.41, -23.63, -45.42, -23.8, -46.14, -23.85, -46.33, -23.98, -46.79, -24.19, -47.2, -24.5, -47.93, -25.05,
    -48.35, -25.55, -48.55, -26.2, -48.62, -26.9, -50.5, -27.5, -50.5, -7.2, -34.8, -7.2];
  const ISLES = [
    [-38.62, -12.89, -38.7, -12.88, -38.77, -12.95, -38.8, -13.04, -38.78, -13.12, -38.72, -13.17, -38.66, -13.08, -38.61, -12.96],
    [-44.1, -23.1, -44.25, -23.08, -44.38, -23.15, -44.3, -23.2, -44.15, -23.2],
    [-45.25, -23.72, -45.35, -23.73, -45.45, -23.83, -45.38, -23.92, -45.25, -23.88]];
  const RIVERS = [
    [-46.3, -20.2, -45.6, -19.6, -45.1, -18.3, -44.95, -17.35, -45.07, -16.37, -44.36, -15.48, -43.77, -14.3, -43.42, -13.25, -43.2, -12.1, -43.14, -11.09, -42.5, -10.5, -41.6, -9.9, -41.2, -9.6],
    [-41.75, -12.6, -40.9, -12.65, -40.0, -12.45, -39.4, -12.55, -38.96, -12.6, -38.85, -12.72],
    [-41.9, -13.6, -41.0, -13.85, -40.3, -14.0, -39.6, -14.2, -38.99, -14.28],
    [-43.6, -18.2, -42.6, -17.1, -42.06, -16.85, -41.0, -16.43, -40.69, -16.18, -39.6, -15.95, -38.88, -15.86],
    [-42.95, -19.5, -41.95, -18.85, -41.0, -19.3, -40.07, -19.39, -39.81, -19.64],
    [-45.97, -23.3, -45.55, -23.03, -44.45, -22.47, -44.1, -22.52, -43.21, -22.12, -42.5, -21.95, -41.32, -21.75, -41.02, -21.62]];

  /* ---------------------------------------------------------------- generic sheet (any place in the world) */
  const nice = (v, steps) => { const e = Math.pow(10, Math.floor(Math.log10(v))); for (const k of steps) if (k * e >= v) return k * e; return 10 * e; };
  const degTxt = (v, pos, neg) => { const a = Math.abs(v); return (Math.round(a * 100) / 100).toLocaleString('pt-BR') + '°' + (v < 0 ? neg : pos); };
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
  function genericSymbol(id, G) {
    const lngA = LNG0, lngB = LNG0 + VW / K, mTop = M0, mBot = M0 - VH / K;
    const latTop = imerc(mTop), latBot = imerc(mBot), latMid = imerc((mTop + mBot) / 2);
    const step = nice((lngB - lngA) / 4.2, [1, 2, 2.5, 5]);
    let grat = '', glab = '';
    const T = 'font-family="Archivo, sans-serif" font-weight="700" font-stretch="112%" font-size="21" letter-spacing="1.8" fill="#2a1d14" opacity=".6"';
    for (let g = Math.ceil(lngA / step) * step; g < lngB; g += step) {
      const x = f1((g - LNG0) * K); if (x < 60 || x > VW - 60) continue;
      let gl = g; while (gl > 180) gl -= 360; while (gl < -180) gl += 360;
      grat += `<line x1="${x}" y1="0" x2="${x}" y2="${VH}"/>`; glab += `<text x="${x + 8}" y="44">${degTxt(gl, 'L', 'O')}</text>`;
    }
    const lstep = nice((latTop - latBot) / 4.6, [1, 2, 2.5, 5]);
    for (let g = Math.ceil(latBot / lstep) * lstep; g < latTop; g += lstep) {
      const y = f1(P(0, g)[1]); if (y < 240 || y > VH - 60) continue;                                   // (clear of the cartouche)
      grat += `<line x1="0" y1="${y}" x2="${VW}" y2="${y}"/>`; glab += `<text x="32" y="${y - 10}">${degTxt(g, 'N', 'S')}</text>`;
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
    const kmTxt = km >= 1 ? (Math.round(km * 10) / 10).toLocaleString('pt-BR') + ' KM' : Math.round(km * 1000) + ' M';
    const st = 'font-family="Archivo, sans-serif" font-weight="700" font-size="17" letter-spacing="1.5" fill="#2a1d14" opacity=".75"';
    let scale = `<g transform="translate(${f1(sb[0] - (sb[2] ? bw : 0))} ${f1(sb[1])})"><rect x="0" y="0" width="${f1(bw)}" height="9" fill="none" stroke="#2a1d14" stroke-width="1.6"/>`;
    for (let i = 0; i < 4; i += 2) scale += `<rect x="${f1(i * bw / 4)}" y="0" width="${f1(bw / 4)}" height="9" fill="#2a1d14"/>`;
    scale += `<text x="0" y="-9" ${st}>0</text><text x="${f1(bw)}" y="-9" text-anchor="end" ${st}>${kmTxt}</text></g>`;
    // land: the same engraved water-lining as our coast map (rings drawn from one shared path)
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
      <g fill="none" stroke="#7a5a35" stroke-width="1.6" opacity=".22" stroke-linejoin="round">${hills}</g>
      <g stroke="#2a1d14" stroke-width="1.1" opacity=".26">${grat}</g>
      <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" fill="none" stroke="#2a1d14" stroke-width="2" opacity=".5"/>
      <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="#2a1d14" stroke-width=".9" opacity=".4"/>
      <g ${T}>${glab}</g>
      ${scale}
      ${roseSVG(G.rose[0], G.rose[1])}
    </symbol>`;
  }
  // compass rose (our drawing): 8 points, alternating halves, ring with ticks
  function roseSVG(x, y) {
    const R = 78;
    let rose = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(-8)">` +
      `<circle r="${R + 14}" fill="none" stroke="#2a1d14" stroke-width="1.6" opacity=".55"/><circle r="${R + 8}" fill="none" stroke="#2a1d14" stroke-width="5" stroke-dasharray="1.6 7.1" opacity=".5"/>`;
    for (let i = 0; i < 8; i++) {
      const a = i * 45, L = i % 2 ? R * .58 : R, wv = i % 2 ? 9 : 14;
      rose += `<g transform="rotate(${a})"><path d="M0 ${-L} L${wv} 0 L0 0Z" fill="#2a1d14" opacity=".82"/><path d="M0 ${-L} L${-wv} 0 L0 0Z" fill="#f6ecd6" stroke="#2a1d14" stroke-width="1.4" opacity=".95"/></g>`;
    }
    return rose + `<circle r="6" fill="#b8322a"/><text font-family="Archivo, sans-serif" font-weight="900" font-stretch="80%" font-size="34" fill="#2a1d14" y="${-R - 22}" text-anchor="middle">N</text></g>`;
  }
  // long names go on two lines, broken where the two halves are most even ("São José | dos Campos")
  function splitName(name) {
    name = String(name || '').trim();
    const cap = (s) => (s.length > 18 ? s.slice(0, 17).trim() + '…' : s);   // very long names: cut, the stamp stays a stamp
    const w = name.split(/\s+/);
    if (name.length <= 10 || w.length < 2) return [cap(name)];
    let best = null;
    for (let i = 1; i < w.length; i++) {
      const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length);
      if (!best || m <= best.m) best = { m, l: [a, b] };
    }
    return best.l.map(cap);
  }
  // stamps of a customer's places: each one beside its pin, inside the border, clear of the others
  function placeStamps(pts, places, obst) {
    const SH = ['rect', 'oval', 'round', 'notch', 'rect'], INK = ['red', 'blue', 'green', 'violet', 'sepia'];
    const boxes = obst.slice(), out = [];
    pts.forEach((q) => boxes.push([q[0] - 22, q[1] - 22, q[0] + 22, q[1] + 22]));
    const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    // the same place twice (a return trip): one stamp, the first visit
    const dup = places.map((p, i) => places.findIndex((o, j) => j < i && o.name === p.name && Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) < 30) >= 0);
    // many places: smaller stamps (they still have to fit beside their pins without covering each other)
    const n = dup.filter((x) => !x).length, stampSc = n <= 5 ? 1 : n <= 7 ? .8 : n <= 9 ? .66 : .56;
    places.forEach((p, i) => {
      if (dup[i]) { out.push(null); return; }
      const lines = splitName(p.name), chars = Math.max(...lines.map((l) => l.length));
      let shape = SH[i % SH.length];
      if (shape === 'round' && chars > 9) shape = 'rect';
      let w = Math.max(chars * 26, 184) + 64, h = lines.length * 34 + 70;
      if (shape === 'oval') { w += 34; h += 20; }
      if (shape === 'round') { w = h = Math.max(236, w); }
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
      out.push({ dx: Math.round(best.dx), dy: Math.round(best.dy), r: [-6, 5, -3, 4, -2.5][i % 5], ink: INK[i % INK.length], shape, lines, sc: stampSc });
    });
    return out;
  }

  /* ---------------------------------------------------------------- the paper map, drawn once as a <symbol> */
  function mapSymbol(id) {
    if (GEN) return genericSymbol(id, GEN);
    const land = poly(COAST, true) + ISLES.map((p) => poly(p, true)).join('');
    let rings = '';
    for (let k = 7; k >= 1; k--) {                                     // engraved water-lining along the coast
      const w = k * 15;
      rings += `<path d="${land}" fill="none" stroke="#fff" stroke-width="${w + 2.4}" stroke-linejoin="round"/>` +
               `<path d="${land}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round"/>`;
    }
    let grat = '';
    [-48, -44, -40, -36].forEach((g) => { const x = f1(P(g, -10)[0]); grat += `<line x1="${x}" y1="0" x2="${x}" y2="${VH}"/>`; });
    [-12, -16, -20, -24].forEach((g) => { const y = f1(P(-40, g)[1]); grat += `<line x1="0" y1="${y}" x2="${VW}" y2="${y}"/>`; });
    let glab = '';
    [-48, -44, -40, -36].forEach((g) => { const x = f1(P(g, -10)[0]); glab += `<text x="${x + 8}" y="44">${-g}°O</text>`; });
    [-12, -16, -20, -24].forEach((g) => { const y = f1(P(-40, g)[1]); glab += `<text x="32" y="${y - 10}">${-g}°S</text>`; });
    // svg text is styled with attributes: css does not reach the <use> clones
    const T = {
      st: 'font-family="Archivo, sans-serif" font-weight="800" font-stretch="125%" font-size="34" letter-spacing="13" fill="#2a1d14" opacity=".42" text-anchor="middle"',
      sts: 'font-family="Archivo, sans-serif" font-weight="800" font-stretch="125%" font-size="22" letter-spacing="7" fill="#2a1d14" opacity=".38" text-anchor="middle"',
      sea: 'font-family="Caveat, cursive" font-weight="700" font-size="58" fill="#3e6170" opacity=".72" text-anchor="middle"',
    };
    const lbl = (txt, lng, lat, cls, extra) => { const p = P(lng, lat); return `<text ${T[cls]} x="${f1(p[0])}" y="${f1(p[1])}" ${extra || ''}>${txt}</text>`; };
    // little waves in the sea and a scale bar (300 km)
    const waves = [[-36.9, -12.9], [-36.6, -14.6], [-37.9, -17.9], [-36.5, -18.9], [-37.3, -22.6], [-39.6, -23.4], [-41.2, -24.4], [-36.8, -24.2]]
      .map((w) => { const p = P(w[0], w[1]); return `<path transform="translate(${f1(p[0])} ${f1(p[1])})" d="M-18 0q4.5-6 9 0t9 0t9 0t9 0M-12 9q4.5-6 9 0t9 0t9 0"/>`; }).join('');
    const kmU = K / 104.6, sb0 = P(-41.0, -25.05);
    let scale = `<g transform="translate(${f1(sb0[0])} ${f1(sb0[1])})"><rect x="0" y="0" width="${f1(300 * kmU)}" height="9" fill="none" stroke="#2a1d14" stroke-width="1.6"/>`;
    for (let i = 0; i < 3; i++) scale += `<rect x="${f1(i * 100 * kmU)}" y="0" width="${f1(50 * kmU)}" height="9" fill="#2a1d14"/>`;
    scale += `<text x="0" y="-9" ${'font-family="Archivo, sans-serif" font-weight="700" font-size="17" letter-spacing="1.5" fill="#2a1d14" opacity=".75"'}>0</text><text x="${f1(300 * kmU)}" y="-9" text-anchor="end" font-family="Archivo, sans-serif" font-weight="700" font-size="17" letter-spacing="1.5" fill="#2a1d14" opacity=".75">300 KM</text></g>`;
    // compass rose (our drawing): 8 points, alternating halves, ring with ticks
    const cr = P(-37.25, -17.3), R = 78;
    let rose = `<g transform="translate(${f1(cr[0])} ${f1(cr[1])}) rotate(-8)">` +
      `<circle r="${R + 14}" fill="none" stroke="#2a1d14" stroke-width="1.6" opacity=".55"/><circle r="${R + 8}" fill="none" stroke="#2a1d14" stroke-width="5" stroke-dasharray="1.6 7.1" opacity=".5"/>`;
    for (let i = 0; i < 8; i++) {
      const a = i * 45, L = i % 2 ? R * .58 : R, wv = i % 2 ? 9 : 14;
      rose += `<g transform="rotate(${a})"><path d="M0 ${-L} L${wv} 0 L0 0Z" fill="#2a1d14" opacity=".82"/><path d="M0 ${-L} L${-wv} 0 L0 0Z" fill="#f6ecd6" stroke="#2a1d14" stroke-width="1.4" opacity=".95"/></g>`;
    }
    rose += `<circle r="6" fill="#b8322a"/><text font-family="Archivo, sans-serif" font-weight="900" font-stretch="80%" font-size="34" fill="#2a1d14" y="${-R - 22}" text-anchor="middle">N</text></g>`;
    return `<symbol id="${id}" viewBox="0 0 ${VW} ${VH}">
      <defs><mask id="${id}-r" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#000"/>${rings}<path d="${land}" fill="#000"/></mask></defs>
      <rect width="${VW}" height="${VH}" fill="#5b7f8c" opacity=".1"/>
      <rect width="${VW}" height="${VH}" fill="#3e6170" opacity=".42" mask="url(#${id}-r)"/>
      <path d="${land}" fill="#c9a96e" opacity=".16"/>
      <g fill="none" stroke="#5b7f8c" stroke-width="2.2" opacity=".55" stroke-linecap="round">${RIVERS.map((r) => `<path d="${smooth(r)}"/>`).join('')}</g>
      <path d="${land}" fill="none" stroke="#2a1d14" stroke-width="2.6" stroke-linejoin="round" opacity=".78"/>
      <g stroke="#2a1d14" stroke-width="1.1" opacity=".26">${grat}</g>
      <rect x="12" y="12" width="${VW - 24}" height="${VH - 24}" fill="none" stroke="#2a1d14" stroke-width="2" opacity=".5"/>
      <rect x="22" y="22" width="${VW - 44}" height="${VH - 44}" fill="none" stroke="#2a1d14" stroke-width=".9" opacity=".4"/>
      <g font-family="Archivo, sans-serif" font-weight="700" font-stretch="112%" font-size="21" letter-spacing="1.8" fill="#2a1d14" opacity=".6">${glab}</g>
      <g fill="none" stroke="#3e6170" stroke-width="2.4" stroke-linecap="round" opacity=".5">${waves}</g>
      ${scale}
      ${lbl('BAHIA', -42.3, -15.25, 'st')}${lbl('MINAS GERAIS', -45.1, -17.9, 'st')}${lbl('GOIÁS', -47.6, -14.2, 'sts')}
      ${lbl('ESPÍRITO SANTO', -42.75, -19.7, 'sts')}${lbl('SÃO PAULO', -46.85, -21.25, 'sts')}
      ${lbl(COPY.sea[0], -38.2, -20.15, 'sea')}${lbl(COPY.sea[1], -37.85, -21.2, 'sea')}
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
    { dx: 18, dy: 150, r: -6, ink: 'red', shape: 'rect' },
    { dx: -50, dy: -110, r: 5, ink: 'blue', shape: 'oval' },
    { dx: -90, dy: 125, r: -3, ink: 'green', shape: 'round' },
    { dx: 75, dy: 100, r: 4, ink: 'violet', shape: 'notch' },
    { dx: 150, dy: 118, r: -2.5, ink: 'sepia', shape: 'rect' }];
  // pins: the later stops are marked while the ink layer fades in (spring pops 971 ms, +153 ms each);
  // the first stop gets its pin last, a short swell as the route leaves it (1315 ms), as on the reference
  const T_PIN0 = 1315, T_PINS = 971, PIN_STEP = 153;
  const T_FIRST = 1375, T_LAST = 3110;

  const PENDING = new Map();                     // sheets drawn before the world outline arrived (uid -> frame)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const two = (n) => String(n).padStart(2, '0');

  LCStories.define('s18', {
    title: 'Capítulo 5 · Os nossos lugares',
    duration: 4800,
    kitTone: 'mint',
    html(d) {
      const uid = 'm' + Math.random().toString(36).slice(2, 8);
      const places = (d.places || []).slice(0, MAX_PLACES);
      const custom = !!d.custom;
      setFrame(BR); GEN = null;
      let pts = places.map((p) => P(p.lng, p.lat));
      let stampLay = null;
      if (custom && places.length) {
        // our coast map only when every place sits well inside it; otherwise a sheet fitted to the places
        const fits = pts.every((q) => q[0] > 120 && q[0] < VW - 120 && q[1] > 260 && q[1] < VH - 230);
        if (!fits) {
          const F = fitFrame(places); setFrame(F);
          pts = places.map((p, i) => [(F.L[i] - LNG0) * K, (M0 - merc(Math.max(-80, Math.min(80, p.lat)))) * K]);
          // compass in the emptiest corner (not the cartouche's), scale bar at the bottom on the other side
          const corners = [[858, 1150], [858, 330], [142, 1150]];
          const rose = corners.map((c) => ({ c, m: Math.min(...pts.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) })).sort((a, b) => b.m - a.m)[0].c;
          const scale = rose[0] > 500 && rose[1] > 900 ? [60, 1250, 0] : [940, 1250, 1];
          let seed = 7; places.forEach((p) => { for (const ch of p.name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
          GEN = { pts, rose, scale, seed, geo: places.map((p, i) => ({ lat: p.lat, lng: F.L[i] })) };
        }
        const cartW = 120 + 40 * Math.min(18, ((d.couple && d.couple.a) || '').length + ((d.couple && d.couple.b) || '').length + 3);
        const obst = [[50, 40, 66 + cartW, 215]];
        if (GEN) obst.push([GEN.rose[0] - 100, GEN.rose[1] - 125, GEN.rose[0] + 100, GEN.rose[1] + 100], GEN.scale[2] ? [600, 1215, 960, 1270] : [40, 1215, 400, 1270]);
        else obst.push([P(-37.25, -17.3)[0] - 100, P(-37.25, -17.3)[1] - 125, P(-37.25, -17.3)[0] + 100, P(-37.25, -17.3)[1] + 100]);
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
      let names = d.couple ? [d.couple.a || 'Bia', d.couple.b || 'Léo'] : ['Bia', 'Léo'];
      if (names[0].length + names[1].length > 17) names = names.map((n) => n.split(/\s+/)[0]);   // long names: first names on the map
      const stamps = places.map((p, i) => {
        const s = stampLay ? stampLay[i] : STAMP[i % STAMP.length], q = pts[i];
        if (!s) return '';
        const nm = stampLay ? s.lines : (COPY.stampNames[p.name] || splitName(p.name));
        const dt = (p.date || '').split('-');
        const date = dt.length === 3 ? `${dt[2]}.${dt[1]}.${dt[0].slice(2)}` : '';
        return `<div class="s18-stamp s18-stamp--${s.shape} ink-${s.ink}" style="left:${f1((q[0] + s.dx) / 10)}%;top:${f1((q[1] + s.dy) / 13)}%;--r:${s.r}deg;--d:${Math.round(arrive[i])}ms${s.sc && s.sc !== 1 ? ';--sc:' + s.sc : ''}">
            <span class="s18-stamp__in"><b>${nm.map(esc).join('<br>')}</b><i>${date}</i></span></div>`;
      }).join('');
      const pins = pts.map((q, i) => `<g class="s18-pin${i ? '' : ' s18-pin--first'}" style="--d:${i ? T_PINS + PIN_STEP * (i - 1) : T_PIN0}ms" transform="translate(${f1(q[0])} ${f1(q[1])})"><g class="s18-pin__in"><circle r="13" fill="#f6ecd6" stroke="#b8322a" stroke-width="4.2"/><circle r="5" fill="#b8322a"/></g></g>`).join('');
      const face = (n) => `<div class="s18-face s18-face--f s18-face--${n}"><svg class="s18-art" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none" aria-hidden="true"><use href="#${uid}"/></svg><span class="s18-shade"></span></div>`;
      const nameA = esc(names[0]), nameB = esc(names[1]);
      return `
      <div class="k-scene tone-mint s18">
        <svg class="s18-defs" width="0" height="0" aria-hidden="true">${mapSymbol(uid)}</svg>
        <div class="k-head-block s18-head">
          <p class="k-kicker">Capítulo ${two((d.chapterNo && d.chapterNo.s18) || 5)}</p>
          <p class="k-kicker s18-count">${esc(places.length === 1 ? '1 lugar' : COPY.count(places.length))}</p>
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
              <div class="s18-overlay">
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
                <div class="s18-cart"><p class="s18-cart__names">${nameA} &amp; ${nameB}</p><p class="s18-cart__years">${y0} – ${y1}</p></div>
              </div>
            </div>
          </div>
        </div>
        <div class="k-foot-block s18-foot">
          <h2 class="k-title k-words s18-title" style="--wd:300ms;--ws:70ms" aria-label="${esc(COPY.titleAria)}">${LCKit.wordsHTML(COPY.title)}</h2>
          ${places.length < 2 || km < 1
            ? `<p class="s18-km"><span class="s18-km__v">${esc(places[0] ? places[0].name : '')}</span><span class="s18-km__l">${esc('O ponto de partida de tudo.')}</span></p>`
            : `<p class="s18-km"><span class="s18-km__v">${LCKit.fmt(km)} ${esc(COPY.kmUnit)}</span><span class="s18-km__l">${esc(COPY.kmLede)}</span></p>`}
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
      if (!ctx.reduced) {
        const at = (n) => parseFloat(n.style.getPropertyValue('--d')) || 0;
        ctx.later(() => ctx.sfx('unfold'), 280);
        el.querySelectorAll('.s18-pin').forEach((n) => ctx.later(() => ctx.sfx('pin', { gain: 0.45 }), at(n) + 60));
        el.querySelectorAll('.s18-stamp').forEach((n) => ctx.later(() => ctx.sfx('stamp', { gain: 0.5, rate: 1.1 }), at(n) + 60));
      }
    },
  });
})();
