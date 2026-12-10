/* s19 · A nossa viagem no mapa (gated section, black)
   A dark street map fills the screen (our own cartography, drawn on a canvas: coastline, rivers, highways and
   towns at country scale; streets, blocks, parks and water generated per place at street scale). A heart pin
   and a polaroid mark the current place; a boarding pass docked at the bottom tells its story. "Próxima parada"
   flies the camera along the dashed route to the next place (zoom out, travel, zoom in: van Wijk & Nuij smooth
   zoom, the same law as a map flyTo) while the pass shows "a caminho"; on arrival the polaroid pops.
   Timeline measured on the reference section (390 x 844):
     t 20    pass rises 41fs -> 0 (840, .7,0,.3,1)  · 330 kicker fades + rises (650 house)
     360     title words rise, +40 ms each (560 house) · 470 lede fades to .8 + rises (480 house)
     ~1150   polaroid pops: translate(-4cqw) scale(.6) -> none, opacity 0 -> 1 (500, .34,1.56,.64,1)
     step    0 old text slides left 6cqw + fades (300) · 420 new text from +6cqw (380 house), "a caminho"
             flight 4000 ms ease(.25,.1,.25,1) · end: polaroid pops, label "Parada 0X / 0N" swaps in at +300 ms
     idle    pin pulse 1.8 s (scale .6 -> 2, .9 -> 0, ease-out)                                              */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';
  // simplified world outline (js/stories/world.js, shared with s18): coastlines outside our Brazil drawing
  if (!window.LCWorld && !document.querySelector('script[data-lc-world]')) {
    const ws = document.createElement('script'); ws.src = ROOT + 'js/stories/world.js'; ws.setAttribute('data-lc-world', ''); document.head.appendChild(ws);
  }
  const MAX_PLACES = 12;

  const COPY = {
    kicker: (n) => n + ' lugares',
    title: 'A nossa viagem\nno mapa',
    titleAria: 'A nossa viagem no mapa',
    lede: 'Cada parada guarda um pedaço da gente.',
    pass: (a, b) => 'Embarque · ' + a + ' & ' + b,
    stop: (i, n) => 'Parada ' + String(i).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'),
    enRoute: 'A caminho',
    leg: (km) => 'A caminho · ' + (km < 10 ? km.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : Math.round(km).toLocaleString('pt-BR')) + ' km',
    where: 'Onde', when: 'Quando',
    next: 'Próxima parada', done: 'Continuar', back: 'Voltar uma parada',
    // our own words for each stop (the pass title) and the photo of that day (photo manifest, "map" use)
    stops: {
      'Salvador': { where: 'Salvador, BA', pol: 'Rio Vermelho, Salvador', title: 'A festa onde tudo começou', photo: 'p02-festa-primeiro-oi.webp', focus: '50% 24%' },
      'Praia do Forte': { where: 'Praia do Forte, BA', pol: 'Praia do Forte', title: 'O nosso primeiro domingo de praia', photo: 'p04-praia-do-forte.webp', focus: '45% 28%' },
      'Chapada Diamantina': { where: 'Lençóis, BA', pol: 'Chapada Diamantina', title: 'A primeira viagem só nossa', photo: 'p09-cachoeira.webp', focus: '50% 55%' },
      'São Paulo': { where: 'São Paulo, SP', pol: 'Barra Funda, SP', title: 'O show que a gente cantou inteiro', photo: 'p12-show.webp', focus: '55% 40%' },
      'Rio de Janeiro': { where: 'Rio de Janeiro, RJ', pol: 'Copacabana, Rio', title: 'A virada de ano mais bonita', photo: 'p20-reveillon.webp', focus: '50% 42%' },
    },
  };
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================================================================ projection */
  const TILE = 256, D2R = Math.PI / 180;
  const wx = (lng) => (lng + 180) / 360 * TILE;
  const wy = (lat) => { const s = Math.sin(lat * D2R); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE; };
  const OX = wx(-42), OY = wy(-16);                      // origin of the country layer (keeps numbers small)

  /* ================================================================ country-scale data (lng, lat), our drawing */
  const LAND = [-50, -0.2, -48.5, -1.25, -47, -0.65, -45.5, -1.25, -44.4, -2.45, -43.3, -2.4, -41.8, -2.85, -40.5, -2.82, -39, -3.3,
    -38.45, -3.7, -37.4, -4.55, -36.5, -5.05, -35.5, -5.15, -35.26, -5.45, -35.18, -5.85, -35.05, -6.5, -34.88, -7.1, -34.82, -7.6,
    -34.88, -8.05, -34.95, -8.4, -35.1, -8.8, -35.4, -9.25, -35.72, -9.67, -35.95, -9.95, -36.17, -10.14, -36.4, -10.5, -36.7, -10.7,
    -37.03, -10.98, -37.2, -11.2, -37.37, -11.45, -37.6, -11.82, -37.82, -12.17, -37.93, -12.42, -37.995, -12.585, -38.08, -12.67,
    -38.17, -12.76, -38.27, -12.86, -38.36, -12.955, -38.41, -12.985, -38.455, -13.003, -38.475, -13.011, -38.49, -13.0145,
    -38.51, -13.012, -38.533, -13.011, -38.524, -12.99, -38.513, -12.968, -38.505, -12.935, -38.49, -12.905, -38.47, -12.86,
    -38.455, -12.82, -38.49, -12.78, -38.54, -12.745, -38.6, -12.71, -38.66, -12.64, -38.72, -12.66, -38.78, -12.71, -38.86, -12.74,
    -38.92, -12.78, -38.93, -12.86, -38.89, -12.95, -38.86, -13.03, -38.88, -13.12, -38.93, -13.2, -38.97, -13.33, -38.92, -13.42,
    -38.97, -13.62, -38.98, -13.85, -39, -14.1, -38.99, -14.28, -39.03, -14.5, -39.04, -14.79, -39, -15.2, -38.96, -15.55, -38.92, -15.8,
    -38.98, -16.1, -39.03, -16.3, -39.07, -16.48, -39.11, -16.62, -39.16, -16.85, -39.18, -17.1, -39.22, -17.36, -39.2, -17.55,
    -39.25, -17.75, -39.45, -17.95, -39.6, -18.15, -39.73, -18.6, -39.76, -18.9, -39.8, -19.4, -39.81, -19.64, -40, -19.88, -40.15, -20.1,
    -40.27, -20.28, -40.3, -20.36, -40.45, -20.6, -40.62, -20.8, -40.83, -21.05, -40.98, -21.4, -41.02, -21.62, -40.97, -21.9,
    -40.99, -22.05, -41.3, -22.2, -41.6, -22.3, -41.78, -22.39, -41.95, -22.55, -41.98, -22.68, -41.87, -22.76, -41.97, -22.83,
    -42.02, -22.9, -42.03, -22.98, -42.2, -22.95, -42.5, -22.935, -42.82, -22.97, -43.04, -22.975, -43.1, -22.955, -43.125, -22.93,
    -43.13, -22.905, -43.1, -22.88, -43.07, -22.83, -43.05, -22.75, -43.08, -22.68, -43.15, -22.66, -43.22, -22.7, -43.26, -22.76,
    -43.24, -22.84, -43.215, -22.88, -43.2, -22.9, -43.17, -22.925, -43.155, -22.945, -43.158, -22.957, -43.166, -22.964,
    -43.171, -22.9685, -43.176, -22.972, -43.182, -22.978, -43.188, -22.984, -43.192, -22.989, -43.205, -22.987, -43.225, -22.988,
    -43.24, -22.995, -43.26, -23, -43.3, -23.01, -43.37, -23.012, -43.47, -23.03, -43.52, -23.05, -43.58, -23.06, -43.8, -23.065,
    -44.02, -23.05, -43.95, -23.02, -43.8, -22.96, -43.7, -22.93, -43.85, -22.9, -44.04, -22.95, -44.2, -22.98, -44.32, -23.02,
    -44.48, -23.02, -44.7, -23.2, -44.72, -23.35, -44.95, -23.38, -45.07, -23.45, -45.25, -23.55, -45.41, -23.63, -45.42, -23.8,
    -45.7, -23.78, -46, -23.8, -46.14, -23.85, -46.25, -23.99, -46.33, -23.98, -46.42, -24.02, -46.62, -24.1, -46.79, -24.19, -47, -24.33,
    -47.2, -24.5, -47.45, -24.68, -47.65, -24.82, -47.93, -25.05, -48.2, -25.3, -48.35, -25.55, -48.45, -25.85, -48.55, -26.2,
    -48.62, -26.7, -48.62, -27.1, -48.55, -27.4, -48.6, -27.85, -48.75, -28.4, -49.1, -28.75, -49.7, -29.33, -50.1, -29.9, -50.4, -30.4,
    -51, -31.2, -52.1, -32.2, -53.3, -33.7, -62, -34.5, -62, -0.2];
  const ISLES = [
    [-38.62, -12.89, -38.7, -12.88, -38.77, -12.95, -38.8, -13.04, -38.78, -13.12, -38.72, -13.17, -38.67, -13.12, -38.64, -13.03, -38.61, -12.96],
    [-38.9, -13.36, -38.93, -13.4, -38.92, -13.55, -38.95, -13.62, -38.91, -13.6, -38.88, -13.45],
    [-44.1, -23.1, -44.25, -23.08, -44.38, -23.15, -44.3, -23.2, -44.15, -23.2],
    [-45.25, -23.72, -45.35, -23.73, -45.45, -23.83, -45.38, -23.92, -45.25, -23.88],
    [-43.16, -22.79, -43.25, -22.78, -43.27, -22.81, -43.2, -22.83],
    [-48.42, -27.4, -48.5, -27.38, -48.56, -27.6, -48.55, -27.85, -48.45, -27.75]];
  const LAKES = [
    [-42.2, -10.35, -41.6, -9.95, -41.0, -9.45, -40.85, -9.55, -41.4, -10.05, -42.0, -10.5],
    [-45.32, -18.05, -45.18, -18.22, -45.05, -18.45, -45.12, -18.55, -45.26, -18.36, -45.38, -18.18],
    [-46.45, -20.55, -46.1, -20.62, -45.8, -20.75, -45.95, -20.85, -46.25, -20.72, -46.5, -20.66]];
  const RIVERS = [
    [-46.3, -20.2, -45.6, -19.6, -45.1, -18.3, -44.95, -17.35, -45.07, -16.37, -44.36, -15.48, -43.77, -14.3, -43.42, -13.25, -43.2, -12.1, -43.14, -11.09, -42.5, -10.5, -42.1, -10.4],
    [-40.85, -9.5, -40.5, -9.41, -39.6, -8.9, -38.6, -9.3, -38, -9.5, -37.6, -9.7, -37, -10, -36.6, -10.3, -36.4, -10.5],
    [-41.75, -12.6, -40.9, -12.65, -40, -12.45, -39.4, -12.55, -38.96, -12.6, -38.85, -12.72],
    [-41.9, -13.6, -41, -13.85, -40.3, -14, -39.6, -14.2, -38.99, -14.28],
    [-43.6, -18.2, -42.6, -17.1, -42.06, -16.85, -41, -16.43, -40.69, -16.18, -39.6, -15.95, -38.88, -15.86],
    [-42.95, -19.5, -41.95, -18.85, -41, -19.3, -40.07, -19.39, -39.81, -19.64],
    [-45.97, -23.3, -45.55, -23.03, -44.45, -22.47, -44.1, -22.52, -43.21, -22.12, -42.5, -21.95, -41.32, -21.75, -41.02, -21.62],
    [-45.85, -23.55, -46.2, -23.55, -46.45, -23.5, -46.75, -23.513, -47.2, -23.25, -47.9, -22.85, -48.6, -22.5, -49.5, -21.5, -51, -20.7]];
  const ROADS = [
    [-38.97, -12.27, -39.3, -12.9, -39.9, -13.5, -40.08, -13.86, -40.84, -14.86, -41.3, -16, -41.5, -17.86, -41.95, -18.85, -42.14, -19.79, -42.37, -21.13, -42.7, -21.87, -42.97, -22.41, -43.3, -22.86],
    [-43.3, -22.86, -43.6, -22.75, -44.1, -22.52, -44.45, -22.47, -45.19, -22.81, -45.55, -23.03, -45.88, -23.18, -46.3, -23.4, -46.6, -23.5],
    [-38.45, -12.95, -38.43, -12.86, -38.52, -12.7, -38.7, -12.55, -38.97, -12.27],
    [-39.6, -12.6, -40.31, -12.53, -41.3, -12.5, -41.77, -12.42, -43.22, -12.18, -45, -12.15, -45.8, -12.1, -47, -12.5],
    [-37.07, -10.91, -37.44, -11.27, -38.08, -11.94, -38.42, -12.13, -38.97, -12.27, -39.1, -12.67, -39.26, -12.97, -39.48, -13.74, -39.28, -14.79, -39.4, -15.6, -39.58, -16.38, -39.74, -17.54, -39.85, -18.2, -39.86, -18.72, -40.07, -19.39, -40.34, -20.32, -40.5, -20.6, -41.1, -20.85, -41.32, -21.75, -41.8, -22.35, -42.6, -22.7, -43.08, -22.88],
    [-38.36, -12.92, -38.18, -12.75, -38.02, -12.565, -37.8, -12.2, -37.45, -11.55],
    [-43.3, -22.86, -43.18, -22.5, -43.35, -21.76, -43.77, -21.22, -43.94, -19.92, -44.25, -19.46, -45.24, -18.2, -46.87, -17.22, -47.88, -15.79],
    [-43.94, -19.92, -44.2, -19.97, -44.9, -20.6, -45, -21.24, -45.94, -22.23, -46.55, -23.12, -46.6, -23.5],
    [-40.34, -20.32, -41, -20.3, -41.9, -20.2, -42.8, -20, -43.94, -19.92],
    [-43.94, -19.92, -42.53, -19.47, -41.95, -18.85],
    [-46.6, -23.5, -47.84, -24.49, -49.27, -25.43],
    [-46.6, -23.5, -47.06, -22.9, -47.81, -21.18, -47.93, -19.75, -48.28, -18.92, -48.95, -16.33, -49.25, -16.68],
    [-48.95, -16.33, -47.88, -15.79],
    [-46.6, -23.55, -46.45, -23.8, -46.33, -23.96],
    [-41.3, -12.5, -41.36, -12.53, -41.39, -12.563]];
  // towns: name, lng, lat, zoom from which the label shows
  const TOWNS = [['Salvador', -38.5, -12.97, 4.6], ['Rio de Janeiro', -43.2, -22.9, 4.2], ['São Paulo', -46.63, -23.55, 4.2],
    ['Belo Horizonte', -43.94, -19.92, 4.8], ['Brasília', -47.88, -15.79, 4.6], ['Recife', -34.9, -8.05, 4.8], ['Vitória', -40.31, -20.32, 5.6],
    ['Feira de Santana', -38.97, -12.27, 6.2], ['Vitória da Conquista', -40.84, -14.86, 6.3], ['Aracaju', -37.07, -10.91, 6], ['Maceió', -35.73, -9.65, 6],
    ['Ilhéus', -39.04, -14.79, 6.6], ['Porto Seguro', -39.06, -16.45, 6.6], ['Montes Claros', -43.86, -16.73, 6.5], ['Juiz de Fora', -43.35, -21.76, 6.6],
    ['Campinas', -47.06, -22.9, 6.2], ['Santos', -46.33, -23.96, 6.6], ['Goiânia', -49.25, -16.68, 5.6], ['Curitiba', -49.27, -25.43, 5.2],
    ['Uberlândia', -48.28, -18.92, 6.2], ['Gov. Valadares', -41.95, -18.85, 6.7], ['Teófilo Otoni', -41.5, -17.86, 7], ['Barreiras', -45, -12.15, 6.6],
    ['Juazeiro', -40.5, -9.41, 6.6], ['Itabuna', -39.28, -14.79, 7.2], ['Jequié', -40.08, -13.86, 7], ['Seabra', -41.77, -12.42, 7.6],
    ['Itaberaba', -40.31, -12.53, 7.5], ['Camaçari', -38.32, -12.7, 8.2], ['Lauro de Freitas', -38.33, -12.89, 8.8], ['Mata de São João', -38.3, -12.53, 8.6],
    ['Petrópolis', -43.18, -22.5, 7.6], ['Niterói', -43.1, -22.88, 7.8], ['São José dos Campos', -45.88, -23.18, 7], ['Taubaté', -45.55, -23.03, 7.6],
    ['Volta Redonda', -44.1, -22.52, 7.6], ['Angra dos Reis', -44.32, -23, 7.6], ['Paraty', -44.71, -23.22, 8], ['Ubatuba', -45.07, -23.43, 8],
    ['Sorocaba', -47.45, -23.5, 7], ['Jundiaí', -46.88, -23.19, 7.6], ['Guarulhos', -46.53, -23.45, 8.6], ['Cachoeira', -38.96, -12.6, 8.6],
    ['Santo Antônio de Jesus', -39.26, -12.97, 8.2], ['Valença', -39.07, -13.37, 8.2], ['Palmeiras', -41.58, -12.51, 8.8], ['Andaraí', -41.33, -12.8, 8.8],
    ['Mucugê', -41.37, -13.0, 8.8], ['Itacaré', -38.99, -14.28, 8]];
  const STATES = [['BAHIA', -41.6, -12.0, 4.6, 7.4], ['MINAS GERAIS', -44.6, -18.2, 4.6, 7.4], ['SÃO PAULO', -48.6, -22.2, 4.8, 7.4],
    ['GOIÁS', -49.4, -15.4, 4.6, 7], ['ESPÍRITO SANTO', -40.7, -19.5, 5.4, 7.6], ['RIO DE JANEIRO', -42.4, -22.25, 5.6, 7.8],
    ['OCEANO ATLÂNTICO', -36.4, -18.8, 4.2, 7.2]];

  /* ================================================================ small math helpers */
  function rngOf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function noise1(rng, n) { const v = []; for (let i = 0; i <= n; i++) v.push(rng() * 2 - 1); return (x) => { const i = Math.floor(x), f = x - i, a = v[((i % n) + n) % n], b = v[(((i + 1) % n) + n) % n], u = f * f * (3 - 2 * f); return a + (b - a) * u; }; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t, dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-6) break; if (Math.abs(d) < 1e-6) break; t -= e / d; } return sy(clamp(t, 0, 1)); };
  }
  const EASE_FLY = bez(0.25, 0.1, 0.25, 1), EASE_OUT = bez(0.16, 1, 0.3, 1);
  function gcKm(a, b) {
    const h = Math.sin((b.lat - a.lat) * D2R / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin((b.lng - a.lng) * D2R / 2) ** 2;
    return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // great circle a -> b as [lng, lat] samples, longitudes continuous from a.lng
  function gcPoints(a, b, n) {
    const v = (p) => [Math.cos(p.lat * D2R) * Math.cos(p.lng * D2R), Math.cos(p.lat * D2R) * Math.sin(p.lng * D2R), Math.sin(p.lat * D2R)];
    const A = v(a), B = v(b), om = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)), so = Math.sin(om) || 1;
    const out = []; let prev = a.lng;
    for (let k = 0; k <= n; k++) {
      const t = k / n, s1 = Math.sin((1 - t) * om) / so, s2 = Math.sin(t * om) / so;
      const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
      let lng = Math.atan2(y, x) / D2R; while (lng - prev > 180) lng -= 360; while (prev - lng > 180) lng += 360; prev = lng;
      out.push([lng, Math.atan2(z, Math.hypot(x, y)) / D2R]);
    }
    return out;
  }
  // Sutherland-Hodgman: clip polygon to a convex polygon (both arrays of [x, y], clip counter-clockwise or not: uses sign test)
  function clipPoly(subject, clip) {
    let out = subject;
    const n = clip.length;
    let area = 0; for (let i = 0; i < n; i++) { const a = clip[i], b = clip[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1;
    for (let i = 0; i < n && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % n], inp = out; out = [];
      const side = (p) => sgn * ((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) >= 0;
      for (let j = 0; j < inp.length; j++) {
        const P = inp[j], Q = inp[(j + 1) % inp.length], pin = side(P), qin = side(Q);
        if (pin) out.push(P);
        if (pin !== qin) {
          const x1 = P[0], y1 = P[1], x2 = Q[0], y2 = Q[1], x3 = A[0], y3 = A[1], x4 = B[0], y4 = B[1];
          const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
          if (Math.abs(den) > 1e-12) { const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den; out.push([x1 + t * (x2 - x1), y1 + t * (y2 - y1)]); }
        }
      }
    }
    return out;
  }
  // clip a segment to a convex polygon (Cyrus-Beck); returns [p, q] or null
  function clipSeg(p, q, poly) {
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1], n = poly.length;
    let area = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const A = poly[i], B = poly[(i + 1) % n];
      const nx = -sgn * (B[1] - A[1]), ny = sgn * (B[0] - A[0]);       // inward normal
      const num = nx * (p[0] - A[0]) + ny * (p[1] - A[1]), den = nx * dx + ny * dy;
      if (Math.abs(den) < 1e-12) { if (num < 0) return null; continue; }
      const t = -num / den;
      if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 > t1) return null;
    }
    return [[p[0] + dx * t0, p[1] + dy * t0], [p[0] + dx * t1, p[1] + dy * t1]];
  }
  // Liang-Barsky: segment a-b clipped to a box; returns [p, q, t0] or null
  function clipView(a, b, x0, y0, x1, y1) {
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
    const P = [-dx, dx, -dy, dy], Q = [a[0] - x0, x1 - a[0], a[1] - y0, y1 - a[1]];
    for (let i = 0; i < 4; i++) {
      if (P[i] === 0) { if (Q[i] < 0) return null; continue; }
      const r = Q[i] / P[i];
      if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1], t0];
  }
  function inConvex(p, poly) {
    let area = 0; const n = poly.length; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) { const A = poly[i], B = poly[(i + 1) % n]; if (sgn * ((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) < 0) return false; }
    return true;
  }

  /* ================================================================ street-scale generator (one per place) */
  const KIND = {
    'Salvador':           { coast: 1, core: 2300, outer: 6200, seeds: 36, sp: [78, 112, 120, 175], jit: .95, warp: 70, bld: 1900, seed: 7101 },
    'Praia do Forte':     { coast: 1, core: 650, outer: 2600, seeds: 11, sp: [62, 88, 170, 280], jit: .5, warp: 35, bld: 850, seed: 7202, rural: 1 },
    'Chapada Diamantina': { coast: 0, core: 560, outer: 1500, seeds: 9, sp: [55, 80, 110, 160], jit: 1.2, warp: 45, bld: 760, seed: 7303, rural: 1 },
    'São Paulo':          { coast: 0, core: 3200, outer: 7600, seeds: 44, sp: [82, 108, 105, 150], jit: .45, warp: 50, bld: 2000, seed: 7404 },
    'Rio de Janeiro':     { coast: 1, core: 1900, outer: 5200, seeds: 26, sp: [76, 102, 115, 160], jit: .35, warp: 40, bld: 1700, seed: 7505 },
  };
  // street-scale features in lng/lat: hills/parks (polygons), lakes, rivers (width m), labels
  const LOCAL = {
    'Salvador': {
      parks: [[-38.476, -12.993, -38.468, -12.988, -38.462, -12.995, -38.47, -13.0], [-38.505, -12.99, -38.498, -12.985, -38.493, -12.992, -38.5, -12.996]],
      labels: [['Rio Vermelho', -38.4885, -13.006], ['Ondina', -38.508, -13.004], ['Barra', -38.528, -13.003], ['Amaralina', -38.471, -13.004], ['Pituba', -38.455, -12.996], ['Federação', -38.503, -12.997]] },
    'Praia do Forte': {
      parks: [[-38.03, -12.55, -38.012, -12.545, -38.006, -12.566, -38.024, -12.574], [-37.99, -12.565, -37.975, -12.556, -37.968, -12.566, -37.983, -12.575], [-38.02, -12.6, -38.005, -12.592, -37.998, -12.605, -38.012, -12.612]],
      lakes: [[-38.011, -12.574, -38.006, -12.571, -38.003, -12.575, -38.008, -12.578]],
      labels: [['Praia do Forte', -37.999, -12.5785], ['Reserva Sapiranga', -38.021, -12.558], ['Vila', -37.994, -12.584]] },
    'Chapada Diamantina': {
      parks: [[-41.43, -12.53, -41.405, -12.535, -41.398, -12.552, -41.41, -12.57, -41.44, -12.575, -41.45, -12.55], [-41.37, -12.545, -41.35, -12.55, -41.355, -12.585, -41.375, -12.585], [-41.41, -12.575, -41.39, -12.58, -41.385, -12.6, -41.41, -12.605]],
      rivers: [[[-41.418, -12.552, -41.405, -12.558, -41.395, -12.5615, -41.388, -12.565, -41.378, -12.572, -41.365, -12.58], 26]],
      labels: [['Lençóis', -41.3897, -12.5605], ['Serrano', -41.402, -12.556], ['Parque Nacional', -41.425, -12.585]] },
    'São Paulo': {
      parks: [[-46.6935, -23.526, -46.6885, -23.5245, -46.687, -23.5285, -46.692, -23.53]],
      rivers: [[[-46.74, -23.507, -46.71, -23.512, -46.69, -23.5155, -46.67, -23.5165, -46.645, -23.514, -46.62, -23.511], 95]],
      labels: [['Barra Funda', -46.6765, -23.5255], ['Perdizes', -46.68, -23.538], ['Água Branca', -46.695, -23.522], ['Santa Cecília', -46.652, -23.536], ['Bom Retiro', -46.641, -23.527], ['Lapa', -46.707, -23.523]] },
    'Rio de Janeiro': {
      parks: [[-43.19, -22.968, -43.185, -22.962, -43.178, -22.958, -43.172, -22.961, -43.18, -22.966], [-43.198, -22.98, -43.193, -22.974, -43.188, -22.976, -43.192, -22.982],
        [-43.172, -22.955, -43.166, -22.952, -43.16, -22.957, -43.166, -22.96], [-43.157, -22.952, -43.152, -22.948, -43.15, -22.953, -43.154, -22.956]],
      lakes: [[-43.197, -22.968, -43.205, -22.96, -43.215, -22.962, -43.222, -22.97, -43.217, -22.982, -43.205, -22.983, -43.198, -22.977]],
      labels: [['Copacabana', -43.181, -22.9705], ['Leme', -43.17, -22.9635], ['Ipanema', -43.205, -22.9845], ['Lagoa', -43.21, -22.966], ['Botafogo', -43.184, -22.951]] },
  };

  // our coast data covers Brazil from the Amazon mouth to Rio Grande do Sul; outside it the map is "world mode"
  const inBrazil = (p) => p.lat < -0.5 && p.lat > -33.5 && p.lng > -61.5 && p.lng < -34.5;
  function nearCoast(p) {
    if (!inBrazil(p)) return false;
    for (let i = 0; i < LAND.length - 8; i += 2) if (Math.abs(LAND[i] - p.lng) < 0.12 && Math.abs(LAND[i + 1] - p.lat) < 0.12) return true;
    return false;
  }
  function genericKind(place) {
    let seed = 7900; for (const ch of String(place.name || '')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    return { coast: nearCoast(place) ? 1 : 0, core: 1200, outer: 3000, seeds: 16, sp: [80, 110, 120, 170], jit: .6, warp: 50, bld: 1200, seed: 7900 + (seed % 9973) };
  }
  function buildCity(place) {
    const cfg = KIND[place.name] || genericKind(place);
    const loc = LOCAL[place.name] || {};
    const rng = rngOf(cfg.seed);
    const lat0 = place.lat, lng0 = place.lng, X0 = wx(lng0), Y0 = wy(lat0);
    const mpu = 40075016.686 * Math.cos(lat0 * D2R) / TILE;                 // metres per world unit
    const L = (lng, lat) => [(wx(lng) - X0) * mpu, (wy(lat) - Y0) * mpu];
    const flat2 = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push(L(f[i], f[i + 1])); return o; };
    const city = { name: place.name, X0, Y0, mpu, R: 15000, labels: [] };
    // smooth warp shared by streets and buildings: gentle curvature
    const ph = [rng() * 6.3, rng() * 6.3, rng() * 6.3, rng() * 6.3];
    const W = (p) => [p[0] + cfg.warp * (Math.sin(p[1] / 760 + ph[0]) + .55 * Math.sin(p[0] / 410 + ph[1])), p[1] + cfg.warp * (Math.cos(p[0] / 690 + ph[2]) + .55 * Math.sin(p[1] / 380 + ph[3]))];

    /* ---- land / water inside a square of half side R: the country coast, refined with tapered noise ---- */
    const R = city.R, SQ = [[-R, -R], [R, -R], [R, R], [-R, R]];
    city.square = SQ;
    let water = new Path2D(), coastOn = !!cfg.coast;
    let coastLines = [];
    const rings = [];
    if (cfg.coast) {
      const nz1 = noise1(rngOf(cfg.seed + 1), 64), nz2 = noise1(rngOf(cfg.seed + 2), 64), nz3 = noise1(rngOf(cfg.seed + 3), 64);
      water.rect(-R, -R, 2 * R, 2 * R);
      const polys = [flat2(LAND)].concat(ISLES.map(flat2));
      polys.forEach((pg) => {
        const c = clipPoly(pg, SQ);
        if (c.length < 3) return;
        const out = []; let s = 0; const line = [];
        for (let i = 0; i < c.length; i++) {
          const a = c[i], b = c[(i + 1) % c.length];
          const onEdge = (Math.abs(a[0]) > R - 1 && Math.abs(b[0]) > R - 1 && Math.sign(a[0]) === Math.sign(b[0])) || (Math.abs(a[1]) > R - 1 && Math.abs(b[1]) > R - 1 && Math.sign(a[1]) === Math.sign(b[1]));
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const n = onEdge ? 1 : Math.max(1, Math.ceil(len / 70));
          const nx = -(b[1] - a[1]) / (len || 1), ny = (b[0] - a[0]) / (len || 1);
          for (let k = 0; k < n; k++) {
            const t = k / n; let x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
            if (!onEdge) {
              const ss = s + len * t;
              const taper = smooth(0, 3500, R - Math.max(Math.abs(x), Math.abs(y))) * smooth(250, 1100, Math.hypot(x, y));
              const d = (nz1(ss / 1500) * 120 + nz2(ss / 380) * 42 + nz3(ss / 110) * 12) * taper;
              x += nx * d; y += ny * d;
              line.push([x, y]);
            } else if (line.length) { coastLines.push(line.splice(0)); }
            out.push([x, y]);
          }
          s += len;
        }
        if (line.length) coastLines.push(line.splice(0));
        rings.push(out);
        water.moveTo(out[0][0], out[0][1]); for (let i = 1; i < out.length; i++) water.lineTo(out[i][0], out[i][1]); water.closePath();
      });
      // the place itself must be on land: a point that our coarse coast puts in the sea (a bay-side centre, a pier)
      // gets a town without water rather than a screen of open sea
      const onLand = rings.some((pl) => { let inside = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { if ((pl[i][1] > 0) !== (pl[j][1] > 0) && 0 < (pl[j][0] - pl[i][0]) * (0 - pl[i][1]) / (pl[j][1] - pl[i][1]) + pl[i][0]) inside = !inside; } return inside; });
      if (!onLand) { water = new Path2D(); coastLines = []; coastOn = false; }
    }
    (loc.lakes || []).forEach((f) => { const p = flat2(f); water.moveTo(p[0][0], p[0][1]); p.slice(1).forEach((q) => water.lineTo(q[0], q[1])); water.closePath(); });
    city.water = water; city.hasWater = !!(coastOn || loc.lakes);
    city.rivers = (loc.rivers || []).map(([f, w]) => { const p = new Path2D(); const q = flat2(f); p.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((r) => p.lineTo(r[0], r[1])); return { p, w }; });

    /* ---- districts: Voronoi cells, each a slightly rotated, curved street grid ---- */
    const seeds = [];
    for (let i = 0; i < cfg.seeds; i++) {
      const r = cfg.outer * Math.pow(rng(), .72), a = rng() * Math.PI * 2;
      seeds.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * .95]);
    }
    seeds.push([0, 0]);
    const B = cfg.outer * 1.25, BOX = [[-B, -B], [B, -B], [B, B], [-B, B]];
    const base = rng() * Math.PI;
    const minor = new Path2D(), major = new Path2D(), bld = new Path2D(), parks = new Path2D();
    let nb = 0;
    const addLine = (path, p, q, step) => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]); const n = Math.max(1, Math.ceil(len / (step || 60)));
      let a = W(p); path.moveTo(a[0], a[1]);
      for (let k = 1; k <= n; k++) { const t = k / n; a = W([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); path.lineTo(a[0], a[1]); }
    };
    seeds.forEach((s, si) => {
      let cell = BOX;
      seeds.forEach((o, oi) => {
        if (oi === si) return;
        const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2, dx = o[0] - s[0], dy = o[1] - s[1];
        const far = 1e6, px = -dy, py = dx;                                    // half-plane as a huge quad on s's side
        const hp = [[mx + px * far, my + py * far], [mx - px * far, my - py * far], [mx - px * far - dx * far, my - py * far - dy * far], [mx + px * far - dx * far, my + py * far - dy * far]];
        cell = clipPoly(cell, hp);
      });
      if (cell.length < 3) return;
      const dist = Math.hypot(s[0], s[1]);
      const k = smooth(cfg.core * .5, cfg.outer, dist);
      if (cfg.rural && dist > cfg.core * 1.6 && rng() < .55) return;           // fields: no streets
      const sp = cfg.sp[0] + (cfg.sp[2] - cfg.sp[0]) * k + rng() * (cfg.sp[1] - cfg.sp[0]);
      const sp2 = sp * (1.15 + rng() * .55);
      const th = base + (rng() - .5) * cfg.jit * 1.6 + Math.sin(s[0] / 2600) * cfg.jit * .4;
      const c = Math.cos(th), sn = Math.sin(th);
      const toW = (u, v) => [u * c - v * sn, u * sn + v * c];
      const loc2 = cell.map((p) => [p[0] * c + p[1] * sn, -p[0] * sn + p[1] * c]);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      loc2.forEach((p) => { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); });
      const pu = rng() * sp2, pv = rng() * sp;
      const drop = cfg.rural ? .25 : .05 + k * .12;
      const us = [], vs = [];
      for (let u = Math.floor((u0 - pu) / sp2) * sp2 + pu; u <= u1; u += sp2) us.push(u);
      for (let v = Math.floor((v0 - pv) / sp) * sp + pv; v <= v1; v += sp) vs.push(v);
      vs.forEach((v) => { if (rng() < drop) return; const seg = clipSeg([u0 - 10, v], [u1 + 10, v], loc2); if (seg) addLine(minor, toW(seg[0][0], seg[0][1]), toW(seg[1][0], seg[1][1])); });
      us.forEach((u) => { if (rng() < drop) return; const seg = clipSeg([u, v0 - 10], [u, v1 + 10], loc2); if (seg) addLine(minor, toW(seg[0][0], seg[0][1]), toW(seg[1][0], seg[1][1])); });
      // avenues on the district borders
      if (dist < cfg.outer * 1.05) for (let i = 0; i < cell.length; i++) {
        const a = cell[i], b = cell[(i + 1) % cell.length];
        if (Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(b[0]), Math.abs(b[1])) > B - 1) continue;
        if (Math.hypot(a[0], a[1]) > cfg.outer * 1.15 && Math.hypot(b[0], b[1]) > cfg.outer * 1.15) continue;
        addLine(major, a, b, 50);
      }
      // blocks -> buildings (or a small park)
      if (dist > cfg.bld + 600) return;
      for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
        const ua = us[i], ub = us[i + 1], va = vs[j], vb = vs[j + 1];
        const cs = [[ua, va], [ub, va], [ub, vb], [ua, vb]];
        if (!cs.every((p) => inConvex(p, loc2))) continue;
        const cw = toW((ua + ub) / 2, (va + vb) / 2);
        if (Math.hypot(cw[0], cw[1]) > cfg.bld * (0.85 + rng() * .3)) continue;
        if (rng() < .05) { const q = [[ua + 9, va + 9], [ub - 9, va + 9], [ub - 9, vb - 9], [ua + 9, vb - 9]].map((p) => W(toW(p[0], p[1]))); parks.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((p) => parks.lineTo(p[0], p[1])); parks.closePath(); continue; }
        const inset = 10.5, A0 = ua + inset, A1 = ub - inset, Bv0 = va + inset, Bv1 = vb - inset;
        if (A1 - A0 < 14 || Bv1 - Bv0 < 14) continue;
        const rows = (Bv1 - Bv0) > 46 ? 2 : 1, rh = (Bv1 - Bv0) / rows;
        for (let r = 0; r < rows; r++) {
          let u = A0;
          while (u < A1 - 6) {
            const wv = Math.min(A1 - u, 12 + rng() * 26);
            if (rng() > .12) {
              const g1 = 1.2 + rng() * 2.2, g2 = 1.2 + rng() * 2.6, dpt = rh * (.62 + rng() * .36);
              const yA = r === 0 ? Bv0 + g2 : Bv1 - dpt + g2, yB = r === 0 ? Bv0 + dpt - g2 : Bv1 - g2;
              const q = [[u + g1, yA], [u + wv - g1, yA], [u + wv - g1, yB], [u + g1, yB]].map((p) => W(toW(p[0], p[1])));
              bld.moveTo(q[0][0], q[0][1]); bld.lineTo(q[1][0], q[1][1]); bld.lineTo(q[2][0], q[2][1]); bld.lineTo(q[3][0], q[3][1]); nb++;   /* fill() closes each quad itself (closePath per building cost ~0.3 s) */
            }
            u += wv;
          }
        }
      }
    });
    // radial roads out of town (they meet the highways)
    for (let i = 0; i < (cfg.rural ? 3 : 5); i++) {
      const a = base + i * (Math.PI * 2 / (cfg.rural ? 3 : 5)) + rng() * .6; let p = [0, 0];
      const steps = 26, Lr = cfg.outer * 2.2 / steps; let ang = a;
      for (let k = 0; k < steps; k++) { ang += (rng() - .5) * .35; const q = [p[0] + Math.cos(ang) * Lr, p[1] + Math.sin(ang) * Lr]; addLine(major, p, q, 80); p = q; }
    }
    coastLines.forEach((ln) => { if (ln.length < 2) return; major.moveTo(ln[0][0], ln[0][1]); for (let i = 1; i < ln.length; i++) major.lineTo(ln[i][0], ln[i][1]); });
    (loc.parks || []).forEach((f) => {
      const p = flat2(f); const n = p.length; const sm = [];
      for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; sm.push([(a[0] * 3 + b[0]) / 4, (a[1] * 3 + b[1]) / 4], [(a[0] + b[0] * 3) / 4, (a[1] + b[1] * 3) / 4]); }
      parks.moveTo(sm[0][0], sm[0][1]); sm.slice(1).forEach((q) => parks.lineTo(q[0], q[1])); parks.closePath();
    });
    city.minor = minor; city.major = major; city.bld = bld; city.parks = parks; city.nb = nb;
    city.labels = (loc.labels || []).map(([t, lng, lat], i) => ({ t, p: L(lng, lat), main: i === 0 }));
    return city;
  }

  /* QA (perf): building a city costs ~60-90 ms of main thread (all 8 together froze the heart wipe into this
     story for ~0.6 s). Cities are pure data (Path2D + labels), so they are cached across mounts; the first one is
     prebuilt on idle after this file loads, the others are built one by one after the wipe has covered. */
  const CITY_CACHE = new Map();
  const cityKey = (p) => p.name + '|' + p.lat + '|' + p.lng;
  function cityOf(p) { const k = cityKey(p); let c = CITY_CACHE.get(k); if (!c) { c = buildCity(p); CITY_CACHE.set(k, c); } return c; }
  (function prebuildFirst() {
    const run = () => { try { const p = ((window.LCStoriesData || {}).places || [])[0]; if (p) cityOf(p); } catch (e) { /* the story builds it on enter */ } };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 6000 }); else setTimeout(run, 1500);
  })();

  /* ================================================================ the map renderer */
  const COL = { land: '#120E12', water: '#25222D', park: '#18161C', bld: '#28242F', minor: '#3A3546', major: '#544D66', hwy: '#6A6182',
    river: '#2B2835', label: 'rgba(196,186,210,', town: 'rgba(160,150,176,' };
  function createMap(canvas, places, ctx) {
    const g = canvas.getContext('2d');
    const country = { land: new Path2D(), lakes: new Path2D(), rivers: new Path2D(), roads: new Path2D() };
    const C = (lng, lat) => [wx(lng) - OX, wy(lat) - OY];
    const addPoly = (path, f, close) => { for (let i = 0; i < f.length; i += 2) { const p = C(f[i], f[i + 1]); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); } if (close) path.closePath(); };
    addPoly(country.land, LAND, true); ISLES.forEach((f) => addPoly(country.land, f, true));
    LAKES.forEach((f) => addPoly(country.lakes, f, true));
    RIVERS.forEach((f) => addPoly(country.rivers, f, false));
    ROADS.forEach((f) => addPoly(country.roads, f, false));
    // the rest of the world: simplified outline (lazy: world.js may still be loading); our Brazil coast wins
    // inside its own area (the ocean side of our coastline is cleared before our land is painted)
    const clamp85 = (lat) => clamp(lat, -85, 85);
    let world = null;
    const worldOf = () => {
      if (world || !window.LCWorld) return world;
      const W = window.LCWorld, land = new Path2D(), lakes = new Path2D(), small = new Path2D(), brSea = new Path2D();
      const add = (path, f) => { for (let i = 0; i < f.length; i += 2) { const p = C(f[i], clamp85(f[i + 1])); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); } path.closePath(); };
      W.polys.forEach((f) => {
        add(land, f);
        let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity;
        for (let i = 0; i < f.length; i += 2) { a = Math.min(a, f[i]); b = Math.max(b, f[i]); c = Math.min(c, f[i + 1]); e = Math.max(e, f[i + 1]); }
        if (b - a < 1 && e - c < 1 && a > -40 && b < -28 && c > -36 && e < 1) add(small, f);   // Noronha & co. stay
      });
      (W.lakes || []).forEach((f) => add(lakes, f));
      addPoly(brSea, LAND.slice(0, LAND.length - 4).concat([-50, -36, -28, -36, -28, -0.2]), true);
      world = { land, lakes, small, brSea };
      return world;
    };
    // stops: longitudes unwrapped from one stop to the next, so a Tokyo -> Los Angeles leg crosses the Pacific
    let prevLng = null;
    const stops = places.map((p) => {
      let lng = p.lng; if (prevLng != null) { while (lng - prevLng > 180) lng -= 360; while (prevLng - lng > 180) lng += 360; }
      prevLng = lng;
      return { X: wx(lng), Y: wy(p.lat), p, dX: wx(lng) - wx(p.lng) };
    });
    // legs: straight under ~900 km, otherwise sampled along the great circle (world units)
    const legs = stops.slice(1).map((b, i) => {
      const a = stops[i], km = gcKm(a.p, b.p);
      if (km < 900) return { km, pts: [[a.X, a.Y], [b.X, b.Y]] };
      const pts = gcPoints({ lat: a.p.lat, lng: a.p.lng + (a.dX / TILE) * 360 }, { lat: b.p.lat, lng: b.p.lng + (b.dX / TILE) * 360 }, 48).map((q) => [wx(q[0]), wy(clamp85(q[1]))]);
      pts[0] = [a.X, a.Y]; pts[pts.length - 1] = [b.X, b.Y];
      return { km, pts };
    });
    const cities = places.map((p, i) => (i === 0 ? cityOf(p) : CITY_CACHE.get(cityKey(p)) || null));
    const M = { W: 390, H: 844, dpr: 1, fx: 150, fy: 433, cam: { X: stops[0].X, Y: stops[0].Y, z: 15.6 }, dirty: true, onDraw: null };
    M.resize = (W, H, fx, fy) => {
      M.W = W; M.H = H; M.fx = fx; M.fy = fy; M.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * M.dpr); canvas.height = Math.round(H * M.dpr); M.dirty = true;
    };
    M.screen = (X, Y, cam) => { const s = Math.pow(2, (cam || M.cam).z), c = cam || M.cam; return [(X - c.X) * s + M.fx, (Y - c.Y) * s + M.fy]; };
    const lw = (z, stops2) => { for (let i = 0; i < stops2.length - 1; i++) { const a = stops2[i], b = stops2[i + 1]; if (z <= a[0]) return a[1]; if (z <= b[0]) return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return stops2[stops2.length - 1][1]; };
    M.draw = () => {
      const { W, H, dpr, cam } = M, z = cam.z, s = Math.pow(2, z);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wd = worldOf();
      g.globalAlpha = 1; g.fillStyle = M.world && !wd ? COL.land : COL.water; g.fillRect(0, 0, W, H);   // no outline yet: all land
      // country layer (world units around O)
      const tx = (OX - cam.X) * s + M.fx, ty = (OY - cam.Y) * s + M.fy;
      if (wd) {
        // world outline, with copies one world to each side when the camera is near the date line
        g.fillStyle = COL.land;
        for (let k = -1; k <= 1; k++) {
          const ox = tx + k * TILE * s;
          if (ox + (TILE - OX) * s < 0 || ox - OX * s > W) continue;
          g.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * ty);
          g.fill(wd.land); g.fillStyle = COL.water; g.fill(wd.lakes); g.fillStyle = COL.land;
        }
        g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
        g.fillStyle = COL.water; g.fill(wd.brSea); g.fillStyle = COL.land; g.fill(wd.small);
      }
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
      g.fillStyle = COL.land; g.fill(country.land);
      g.fillStyle = COL.water; g.fill(country.lakes);
      if (M.world && z < 11.5) grid(z, s);
      if (z < 12.5) { g.strokeStyle = COL.river; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw(z, [[4, .8], [8, 1.6], [12, 3]]) / s; g.globalAlpha = 1 - smooth(10, 12.5, z); g.stroke(country.rivers); g.globalAlpha = 1; }
      // street-scale layers
      cities.forEach((c, ci) => {
        if (!c || z < 9.2) return;
        const a = smooth(9.2, 10.4, z);
        const sx = (c.X0 + stops[ci].dX - cam.X) * s + M.fx, sy = (c.Y0 - cam.Y) * s + M.fy, ppm = s / c.mpu;
        const half = c.R * ppm;
        if (sx + half < 0 || sx - half > W || sy + half < 0 || sy - half > H) return;
        g.setTransform(dpr * ppm, 0, 0, dpr * ppm, dpr * sx, dpr * sy);
        g.globalAlpha = a;
        if (c.hasWater) { g.save(); g.beginPath(); g.rect(-c.R, -c.R, 2 * c.R, 2 * c.R); g.clip(); g.fillStyle = COL.land; g.fillRect(-c.R, -c.R, 2 * c.R, 2 * c.R); g.restore(); }
        else {
          // no water of its own (inland, abroad, or a centre our coast puts in the sea): a soft disc of land under the town
          const rg = g.createRadialGradient(0, 0, c.R * .45, 0, 0, c.R);
          rg.addColorStop(0, COL.land); rg.addColorStop(1, 'rgba(18,14,18,0)');
          g.fillStyle = rg; g.fillRect(-c.R, -c.R, 2 * c.R, 2 * c.R);
        }
        const pz = smooth(10.6, 12.2, z) * a;
        if (pz > 0.01) { g.globalAlpha = pz; g.fillStyle = COL.park; g.fill(c.parks); }
        const mz = smooth(11.4, 13.1, z) * a;
        g.lineCap = 'round'; g.lineJoin = 'round';
        if (mz > 0.01) { g.globalAlpha = mz; g.strokeStyle = COL.minor; g.lineWidth = lw(z, [[11.5, .35], [13, .7], [14, 1.3], [15, 3.2], [16, 6.4], [17, 11]]) / ppm; g.stroke(c.minor); }
        const bz = smooth(14.2, 15.2, z) * a;
        if (bz > 0.01) { g.globalAlpha = bz; g.fillStyle = COL.bld; g.fill(c.bld); }
        const az = smooth(10.2, 11.6, z) * a;
        if (az > 0.01) { g.globalAlpha = az; g.strokeStyle = COL.major; g.lineWidth = lw(z, [[10, .5], [12, .9], [13, 1.5], [14, 2.6], [15, 5], [16, 9], [17, 15]]) / ppm; g.stroke(c.major); }
        g.globalAlpha = a;
        c.rivers.forEach((r) => { g.strokeStyle = COL.water; g.lineWidth = Math.max(r.w, 1.2 / ppm); g.stroke(r.p); });
        if (c.hasWater) { g.fillStyle = COL.water; g.fill(c.water, 'evenodd'); }
        g.globalAlpha = 1;
      });
      // highways
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = COL.hwy; g.globalAlpha = .55 + .45 * smooth(6, 10, z);
      g.lineWidth = lw(z, [[4, .5], [6, .8], [8, 1.1], [11, 1.8], [13, 3], [15, 7], [16, 11], [17, 18]]) / s; g.stroke(country.roads);
      g.globalAlpha = 1;
      // the route: dashed, in screen space
      // (clipped to the screen first: at street zoom a long leg is millions of pixels long and dashing all of it
      //  stalls the frame; each visible piece keeps its dash phase from the start of the route)
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pieces = []; let along = 0;
      legs.forEach((lg) => {
        let a = M.screen(lg.pts[0][0], lg.pts[0][1]);
        for (let i = 1; i < lg.pts.length; i++) {
          const b = M.screen(lg.pts[i][0], lg.pts[i][1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const c = clipView(a, b, -40, -40, W + 40, H + 40);
          if (c) pieces.push([c[0], c[1], (along + c[2] * len) % 12.5]);
          along += len; a = b;
        }
      });
      g.beginPath(); pieces.forEach((pc) => { g.moveTo(pc[0][0], pc[0][1]); g.lineTo(pc[1][0], pc[1][1]); });
      g.strokeStyle = 'rgba(18,11,15,.55)'; g.lineWidth = 4.2; g.setLineDash([]); g.stroke();
      g.strokeStyle = M.acc || '#FF2D55'; g.lineWidth = 2; g.setLineDash([7, 5.5]);
      pieces.forEach((pc) => { g.beginPath(); g.moveTo(pc[0][0], pc[0][1]); g.lineTo(pc[1][0], pc[1][1]); g.lineDashOffset = pc[2]; g.stroke(); });
      g.setLineDash([]); g.lineDashOffset = 0;
      // labels: states, towns (country scale) and neighbourhoods (street scale)
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const fsz = M.fs || 3.9;
      // our places by name at country / world scale: each label tries right, left, above, below of its dot and
      // is dropped if it would cover another (the current stop has the polaroid instead)
      const taken = [];
      const hit = (b, self) => taken.some((o) => o[4] !== self && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      const placeAl = 1 - smooth(10.2, 11.2, z);
      if (placeAl > .02 && stops.length > 1) {
        g.font = '800 ' + (2.6 * fsz).toFixed(1) + 'px Figtree, system-ui, sans-serif'; g.letterSpacing = '0px';
        const seen = {};
        stops.forEach((t, i) => {                                  // dots, and the heart pin (bigger) on the current stop
          const p = M.screen(t.X, t.Y), r = i === (M.cur < 0 ? 0 : M.cur) ? 4.4 * fsz : 1.8 * fsz;
          taken.push([p[0] - r, p[1] - r * 1.2, p[0] + r, p[1] + r, i]);
        });
        stops.forEach((t, i) => {
          const name = String(t.p.name || ''); if (i === M.cur || !name || seen[name]) return; seen[name] = 1;
          const p = M.screen(t.X, t.Y); if (p[0] < -40 || p[0] > W + 40 || p[1] < -20 || p[1] > H + 20) return;
          const txt = name.length > 22 ? name.slice(0, 21) + '…' : name, w = g.measureText(txt).width, h = 3.2 * fsz, gap = (i === (M.cur < 0 ? 0 : M.cur) ? 4.6 : 2.2) * fsz;
          const cand = [[p[0] + gap, p[1] - h / 2, 'left'], [p[0] - gap - w, p[1] - h / 2, 'left'], [p[0] - w / 2, p[1] - gap - h, 'left'], [p[0] - w / 2, p[1] + gap, 'left']];
          for (const c of cand) {
            const b = [c[0] - 2, c[1] - 1, c[0] + w + 2, c[1] + h + 1];
            if (b[0] < 4 || b[2] > W - 4 || hit(b, i)) continue;
            taken.push(b);
            g.globalAlpha = placeAl * .92; g.textAlign = 'left';
            g.lineWidth = 3; g.strokeStyle = 'rgba(18,14,18,.85)'; g.strokeText(txt, c[0], c[1] + h / 2);
            g.fillStyle = 'rgba(236,228,244,1)'; g.fillText(txt, c[0], c[1] + h / 2);
            break;
          }
        });
        g.textAlign = 'center'; g.globalAlpha = 1;
      }
      if (z < 8.2 && !M.world) STATES.forEach(([t, lng, lat, z0, z1]) => {
        const al = smooth(z0, z0 + .6, z) * (1 - smooth(z1 - .6, z1, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat)); g.globalAlpha = al * .5;
        g.font = '800 ' + (2.5 * fsz).toFixed(1) + 'px Archivo, Figtree, sans-serif'; g.letterSpacing = (0.42 * fsz).toFixed(1) + 'px';
        g.fillStyle = COL.label + '0.7)'; g.fillText(t, p[0], p[1]);
      });
      if (z < 11.6) TOWNS.forEach(([t, lng, lat, z0]) => {
        const al = smooth(z0, z0 + .5, z) * (1 - smooth(10.6, 11.6, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat)); if (p[0] < -60 || p[0] > W + 60 || p[1] < -20 || p[1] > H + 20) return;
        g.font = '700 ' + (2.75 * fsz).toFixed(1) + 'px Figtree, system-ui, sans-serif'; g.letterSpacing = '0px';
        if (taken.length) {                                          // never on top of our places' names
          const b = [p[0] - fsz, p[1] - 1.6 * fsz, p[0] + 1.6 * fsz + g.measureText(t).width, p[1] + 1.6 * fsz];
          if (hit(b, -1)) return; taken.push(b);
        }
        g.globalAlpha = al; g.fillStyle = COL.town + '0.9)'; g.beginPath(); g.arc(p[0], p[1], .55 * fsz, 0, 6.283); g.fill();
        g.textAlign = 'left';
        g.fillStyle = COL.town + '0.85)'; g.fillText(t, p[0] + 1.6 * fsz, p[1]); g.textAlign = 'center';
      });
      if (z > 12.4) cities.forEach((c, ci) => {
        if (!c) return;
        const sx = (c.X0 + stops[ci].dX - cam.X) * s + M.fx, sy = (c.Y0 - cam.Y) * s + M.fy, ppm = s / c.mpu;
        c.labels.forEach((l) => {
          const al = smooth(12.4, 13.4, z) * (l.main ? 1 : 1 - smooth(16.6, 17.4, z)); if (al < .02) return;
          const x = sx + l.p[0] * ppm, y = sy + l.p[1] * ppm; if (x < -80 || x > W + 80 || y < -20 || y > H + 20) return;
          g.globalAlpha = al * (l.main ? .62 : .42);
          g.font = '800 ' + ((l.main ? 2.7 : 2.35) * fsz).toFixed(1) + 'px Archivo, Figtree, sans-serif'; g.letterSpacing = (0.22 * fsz).toFixed(1) + 'px';
          g.fillStyle = COL.label + '1)'; g.fillText(l.t.toUpperCase(), x, y);
        });
      });
      g.globalAlpha = 1; g.letterSpacing = '0px';
      if (M.onDraw) M.onDraw();
    };
    // world mode: a faint graticule (meridians / parallels) so long flights still read as movement
    function grid(z, s) {
      const { W, H, cam, dpr } = M, ppd = s * TILE / 360;
      const step = (() => { const v = 120 / ppd, e = Math.pow(10, Math.floor(Math.log10(v))); for (const k of [1, 2, 5]) if (k * e >= v) return k * e; return 10 * e; })();
      const X0 = cam.X - M.fx / s, X1 = cam.X + (W - M.fx) / s, Y0 = cam.Y - M.fy / s, Y1 = cam.Y + (H - M.fy) / s;
      const lngOf = (X) => X / TILE * 360 - 180, latOf = (Y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / TILE))) / D2R;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalAlpha = .55 * (1 - smooth(10, 11.5, z)); g.strokeStyle = COL.minor; g.lineWidth = 1; g.beginPath();
      for (let l = Math.ceil(lngOf(X0) / step) * step, n = 0; l <= lngOf(X1) && n < 80; l += step, n++) { const x = (wx(l) - cam.X) * s + M.fx; g.moveTo(x, 0); g.lineTo(x, H); }
      const la = Math.max(-84, latOf(Y1)), lb = Math.min(84, latOf(Y0));
      for (let l = Math.ceil(la / step) * step, n = 0; l <= lb && n < 80; l += step, n++) { const y = (wy(l) - cam.Y) * s + M.fy; g.moveTo(0, y); g.lineTo(W, y); }
      g.stroke(); g.globalAlpha = 1;
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * ((OX - cam.X) * s + M.fx), dpr * ((OY - cam.Y) * s + M.fy));
    }
    M.world = places.some((p) => !inBrazil(p));
    M.stops = stops; M.cities = cities; M.legs = legs; M.cur = 0;
    // camera that shows every stop with padding inside the free window (between the title and the pass)
    M.fit = (box) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      legs.forEach((lg) => lg.pts.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }));
      stops.forEach((t) => { x0 = Math.min(x0, t.X); x1 = Math.max(x1, t.X); y0 = Math.min(y0, t.Y); y1 = Math.max(y1, t.Y); });
      const bw = box[2] - box[0], bh = box[3] - box[1];
      const z = clamp(Math.log2(Math.min(bw / Math.max(x1 - x0, 1e-9), bh / Math.max(y1 - y0, 1e-9))), 0.2, 14.5);
      const s = Math.pow(2, z), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      // camera centre such that the box centre lands on the box middle (the focus point is elsewhere)
      return { X: cx - ((box[0] + box[2]) / 2 - M.fx) / s, Y: cy - ((box[1] + box[3]) / 2 - M.fy) / s, z };
    };
    /* ensure(i): build city i now if missing; ensure(): build all that are missing */
    M.ensure = (i) => {
      places.forEach((p, k) => { if ((i == null || k === i) && !cities[k]) { cities[k] = cityOf(p); M.dirty = true; } });
    };
    return M;
  }

  /* van Wijk & Nuij smooth zoom (the law behind a map flyTo); centres in world units, zoom levels */
  function flight(a, b, W, H, rho) {
    rho = rho || 1.42;
    const w0 = Math.max(W, H), w1 = w0 / Math.pow(2, b.z - a.z);
    const u1 = Math.hypot(b.X - a.X, b.Y - a.Y) * Math.pow(2, a.z);
    const r2 = rho * rho;
    const bf = (i) => { const w = i ? w1 : w0; return (w1 * w1 - w0 * w0 + (i ? -1 : 1) * r2 * r2 * u1 * u1) / (2 * w * r2 * u1); };
    const rr = (i) => { const bb = bf(i); return Math.log(Math.sqrt(bb * bb + 1) - bb); };
    let S, wAt, uAt;
    if (u1 < 1e-6) { S = Math.abs(Math.log(w1 / w0)) / rho; const k = w1 < w0 ? -1 : 1; wAt = (s) => Math.exp(k * rho * s); uAt = () => 0; }
    else {
      const r0 = rr(0), r1 = rr(1); S = (r1 - r0) / rho;
      wAt = (s) => Math.cosh(r0) / Math.cosh(r0 + rho * s);
      uAt = (s) => w0 * ((Math.cosh(r0) * Math.tanh(r0 + rho * s) - Math.sinh(r0)) / r2) / u1;
    }
    return { S, at: (k) => { const s = k * S, u = Math.min(1, uAt(s)); return { X: a.X + (b.X - a.X) * u, Y: a.Y + (b.Y - a.Y) * u, z: a.z + Math.log2(1 / wAt(s)) }; } };
  }

  const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.5 15.6v-1.8L13.4 9V3.6a1.4 1.4 0 0 0-2.8 0V9l-8.1 4.8v1.8l8.1-2.5v5.1l-2.1 1.6v1.4l3.5-1 3.5 1v-1.4l-2.1-1.6v-5.1z"/></svg>';
  // car, drawn nose-up like the plane (the label turns its icon 90° to face the route)
  const CAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8.2 2.6h7.6c1.3 0 2.3 1 2.4 2.3l.4 5.1h.9v1.8h-.8l.3 7.9c0 1-.8 1.7-1.7 1.7H6.7c-1 0-1.7-.8-1.7-1.7l.3-7.9h-.8V10h.9l.4-5.1c.1-1.3 1.1-2.3 2.4-2.3zm.3 2.2-.4 4.6h7.8l-.4-4.6H8.5zm-.6 9.9a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm8.2 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>';
  const DRIVE_KM = 350;                                  // legs up to this distance are driven, longer ones flown
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2s-8.4-5-9.9-10.3C1 7.1 3.4 3.8 6.9 3.8c2.2 0 3.9 1.2 5.1 3 1.2-1.8 2.9-3 5.1-3 3.5 0 5.9 3.3 4.8 7.1C20.4 16.2 12 21.2 12 21.2z"/></svg>';
  const ZOOM = 15.75;

  LCStories.define('s19', {
    title: 'A nossa viagem no mapa',
    duration: 0,
    kitTone: 'black',
    html(d) {
      const places = (d.places || []).slice(0, MAX_PLACES);
      let a = (d.couple && d.couple.a) || 'Bia', b = (d.couple && d.couple.b) || 'Léo';
      if (a.length + b.length > 18) { a = a.split(/\s+/)[0]; b = b.split(/\s+/)[0]; }   // long names: first names on the pass
      const brand = a.length + b.length > 13 ? `${a} & ${b}` : COPY.pass(a, b);          // still long: without "Embarque ·"
      return `
      <div class="k-scene tone-black s19" data-nonav>
        <div class="s19-mapwrap"><canvas class="s19-map" aria-hidden="true"></canvas></div>
        <div class="s19-marks" aria-hidden="true">
          ${places.map((p, i) => `<span class="s19-dot" data-i="${i}"></span>`).join('')}
          <div class="s19-pin"><span class="s19-pulse"></span><span class="s19-heart">${HEART}</span></div>
          <figure class="s19-pol"><div class="s19-card"><div class="s19-pol__ph"><img alt="" decoding="async"></div><figcaption><b></b><i></i></figcaption></div></figure>
        </div>
        <div class="s19-topfade"></div>
        <header class="s19-head">
          <p class="k-kicker s19-kick">${esc(places.length === 1 ? '1 lugar' : COPY.kicker(places.length))}</p>
          <h2 class="k-title k-words s19-title" style="--wd:360ms;--ws:40ms;--k-wdur:560ms" aria-label="${esc(COPY.titleAria)}">${LCKit.wordsHTML(COPY.title)}</h2>
          <p class="s19-lede">${esc(COPY.lede)}</p>
        </header>
        <section class="s19-pass" aria-live="polite">
          <div class="s19-pass__top"><span class="s19-pass__brand">${esc(brand)}</span><span class="s19-pass__state"><span class="s19-lab"></span></span></div>
          <div class="s19-pass__body"></div>
          <div class="s19-pass__tear"></div>
          <div class="s19-pass__act">
            <button class="s19-back" type="button" aria-label="${esc(COPY.back)}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            <button class="s19-next" type="button"><span>${esc(COPY.next)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>
        </section>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const d = ctx.d, places = (d.places || []).slice(0, MAX_PLACES), N = places.length;
      if (!N) return;
      const $ = (s) => el.querySelector(s);
      const canvas = $('.s19-map'), wrap = $('.s19-mapwrap'), pin = $('.s19-pin'), pol = $('.s19-pol'), polImg = pol.querySelector('img');
      const dots = [...el.querySelectorAll('.s19-dot')], body = $('.s19-pass__body'), lab = $('.s19-lab'), stateBox = $('.s19-pass__state');
      const btnNext = $('.s19-next'), btnBack = $('.s19-back'), nextLabel = btnNext.querySelector('span');
      const reduced = !!ctx.reduced;
      const stopOf = (p) => (d.custom ? {} : (COPY.stops[p.name] || {}));   // our own words and photos: the example only
      const acc = getComputedStyle(el.querySelector('.s19')).getPropertyValue('--acc').trim() || '#FF2D55';
      const M = createMap(canvas, places, ctx);
      M.acc = acc;
      places.forEach((p, i) => { if (i) ctx.later(() => M.ensure(i), 1900 + i * 220); });
      let idx = 0, fly = null, token = 0;

      // ---- layout: focus point of the camera (where the pin sits) ----
      const layout = () => {
        const W = Math.max(1, el.clientWidth || 390), H = Math.max(1, el.clientHeight || 844);   // layout size (ignores engine scale transforms)
        const fs = Math.min(W / 100, H / 200);
        M.fs = fs;
        M.resize(W, H, W * .385, Math.min(H * .513, H - 96 * fs));   // squat stages: keep the polaroid clear of the lede
        M.dirty = true;
      };
      layout();
      const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { layout(); place(); }) : null;
      if (ro) ro.observe(el);
      ctx.on('leave', () => { if (ro) ro.disconnect(); });

      // ---- markers follow the camera (transforms only) ----
      const place = () => {
        const s = M.stops;
        dots.forEach((dt, i) => { const p = M.screen(s[i].X, s[i].Y); dt.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`; dt.classList.toggle('is-on', i === idx); });
        const p = M.screen(s[idx].X, s[idx].Y);
        pin.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`;
        pol.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`;
      };
      M.onDraw = place;

      // ---- pass content ----
      const fmtDate = (s) => { const [y, m, dd] = (s || '').split('-').map(Number); return y ? dd + ' ' + MES[m - 1] + ' ' + y : ''; };
      const shortDate = (s) => { const [y, m, dd] = (s || '').split('-'); return y ? dd + '.' + m + '.' + y.slice(2) : ''; };
      const passHTML = (i) => {
        const p = places[i], c = stopOf(p);
        return `<p class="s19-pt">${esc(c.title || p.title || p.name)}</p>
          <div class="s19-facts"><div><p class="s19-fl">${esc(COPY.where)}</p><p class="s19-fv">${esc(c.where || (p.name + (p.uf ? ', ' + p.uf : '')))}</p></div>
          <div><p class="s19-fl">${esc(COPY.when)}</p><p class="s19-fv">${esc(fmtDate(p.date))}</p></div></div>
          <p class="s19-note">${esc(p.note || '')}</p>`;
      };
      const polaroid = (i) => {
        const p = places[i], c = stopOf(p);
        const src = c.photo ? PH + c.photo : (p.src || '');
        if (src) polImg.src = src; else polImg.removeAttribute('src');
        polImg.style.objectPosition = c.focus || p.focus || '50% 40%';
        polImg.alt = d.custom ? (p.alt || '') : '';
        pol.querySelector('b').textContent = c.pol || (p.spot ? p.spot + ', ' + p.name : p.name);
        pol.querySelector('i').textContent = shortDate(p.date);
      };
      const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };
      const setLabel = (txt, icon) => { lab.innerHTML = (icon || '') + esc(txt); stateBox.classList.toggle('is-route', !!icon); };
      const buttons = () => {
        btnBack.hidden = idx === 0;
        nextLabel.textContent = idx === N - 1 ? COPY.done : COPY.next;
        btnNext.classList.toggle('is-last', idx === N - 1);
      };
      body.innerHTML = passHTML(0); setLabel(COPY.stop(1, N)); polaroid(0); buttons();
      // preload the other photos
      places.forEach((p) => { const c = stopOf(p), src = c.photo ? PH + c.photo : p.src; if (src) { const im = new Image(); im.src = src; } });

      // ---- intro: with several places the map opens on the whole route (fitted to the free window between
      //      the title and the pass), then the camera flies down to the first place; one place: a short zoom ----
      const freeBox = () => [M.W * .12, M.H * .3, M.W * .88, Math.min(M.H * .6, M.fy + 40 * M.fs)];
      const overview = N > 1 && !reduced;
      M.cam = overview ? M.fit(freeBox()) : { X: M.stops[0].X, Y: M.stops[0].Y, z: reduced ? ZOOM : ZOOM - .55 };
      M.cur = overview ? -1 : 0;                                             // overview: every place gets its name
      M.draw();
      const intro = { t0: 300, dur: 1500 };
      if (overview) {
        ctx.later(() => {
          if (token) return;                                                 // the visitor already moved on
          const my = token, from = { ...M.cam }, target = { X: M.stops[0].X, Y: M.stops[0].Y, z: ZOOM };
          const F = flight(from, target, M.W, M.H), dur = clamp(F.S * 520, 1800, 3200), t0 = ctx.t;
          fly = { F, dur, t0 };
          const id = ctx.frame((dt, t) => {
            if (my !== token) { ctx.clear(id); return; }
            const k = clamp((t - t0) / dur, 0, 1);
            M.cam = F.at(EASE_FLY(k)); M.dirty = true;
            if (k >= 1) { ctx.clear(id); fly = null; M.cam = target; M.cur = 0; restart(pol, 'is-pop'); ctx.sfx('photo', { gain: 0.7 }); }
          });
        }, 1100);
      } else {
        if (!reduced) {
          ctx.frame((dt, t) => {
            if (fly) return;
            if (t < intro.t0 + intro.dur + 40) { const k = EASE_OUT(clamp((t - intro.t0) / intro.dur, 0, 1)); M.cam.z = ZOOM - .55 * (1 - k); M.dirty = true; }
          });
        }
        ctx.later(() => { restart(pol, 'is-pop'); ctx.sfx('photo', { gain: 0.7 }); }, reduced ? 200 : 1150);
      }
      ctx.frame(() => { if (M.dirty) { M.dirty = false; M.draw(); } });

      // ---- going to another place ----
      const go = (to) => {
        if (to < 0 || to >= N || to === idx) return;
        M.ensure();
        const my = ++token, from = { ...M.cam }, fromIdx = idx;
        idx = to; M.cur = to; buttons();
        // the leg: driven up to DRIVE_KM, flown beyond (icon and distance on the pass)
        const legKm = gcKm(places[fromIdx], places[to]), legIcon = legKm > DRIVE_KM ? PLANE : CAR;
        ctx.sfx('page', { gain: 0.6, rate: 1.1 });                           // the boarding pass turns to the next leg
        pol.classList.remove('is-pop'); pol.classList.add('is-gone');
        // pass: old text out (300), new text in from +6cqw at 420 (380 house); label -> "a caminho"
        restart(body, 'is-out'); restart(stateBox, 'is-out');
        ctx.later(() => {
          if (my !== token) return;
          body.innerHTML = passHTML(to); body.classList.remove('is-out'); restart(body, 'is-in');
          setLabel(legKm >= 0.05 ? COPY.leg(legKm) : COPY.enRoute, legIcon);
          // the names on the pass must not be cut: if they are, the label keeps only the distance
          const brandEl = $('.s19-pass__brand');
          if (legKm >= 0.05 && brandEl && brandEl.scrollWidth > brandEl.clientWidth + 1) setLabel(COPY.leg(legKm).replace(/^.*·\s*/, ''), legIcon);
          stateBox.classList.remove('is-out'); restart(stateBox, 'is-in');
        }, reduced ? 0 : 420);
        const target = { X: M.stops[to].X, Y: M.stops[to].Y, z: ZOOM };
        const arrive = () => {
          if (my !== token) return;
          fly = null; M.cam = target; M.dirty = true;
          polaroid(to); pol.classList.remove('is-gone'); restart(pol, 'is-pop');
          ctx.sfx('pin', { gain: 0.6 }); ctx.sfx('photo', { gain: 0.65, at: 0.08 });   // the pin lands, the polaroid pops
          ctx.later(() => { if (my !== token) return; restart(stateBox, 'is-out'); ctx.later(() => { if (my !== token) return; setLabel(COPY.stop(to + 1, N), false); stateBox.classList.remove('is-out'); restart(stateBox, 'is-in'); }, 260); }, 300);
        };
        if (reduced) { M.cam = target; M.dirty = true; ctx.later(arrive, 450); return; }
        const F = flight(from, target, M.W, M.H);
        // the reference flies every leg in ~4 s; a hop across town (short smooth-zoom path) takes less
        const dur = clamp(F.S * 700, 1600, 4000);
        const t0 = ctx.t;
        fly = { F, dur, t0 };
        const id = ctx.frame((dt, t) => {
          if (my !== token) { ctx.clear(id); return; }
          const k = clamp((t - t0) / dur, 0, 1);
          M.cam = F.at(EASE_FLY(k)); M.dirty = true;
          if (k >= 1) { ctx.clear(id); arrive(); }
        });
      };
      btnNext.addEventListener('click', () => { if (idx === N - 1) { ctx.done(); return; } go(idx + 1); });
      btnBack.addEventListener('click', () => go(idx - 1));
      // fonts change the canvas labels: redraw once they are in
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { M.dirty = true; });
    },
  });
})();
