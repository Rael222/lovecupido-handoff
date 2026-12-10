/* s19 · 지도 위의 우리 여행 (gated section, black) — Korean edition: our own drawing of Korea, 무궁화 pin,
   KTX / flight ticket (출발 -> 도착), stops keyed by spot. Original notes:
   A dark street map fills the screen (our own cartography, drawn on a canvas: coastline, rivers, highways and
   towns at country scale; streets, blocks, parks and water generated per place at street scale). A heart pin
   and a polaroid mark the current place; a boarding pass docked at the bottom tells its story. "다음 정류장"
   flies the camera along the dashed route to the next place (zoom out, travel, zoom in: van Wijk & Nuij smooth
   zoom, the same law as a map flyTo) while the pass shows "이동 중"; on arrival the polaroid pops.
   Timeline measured on the reference section (390 x 844):
     t 20    pass rises 41fs -> 0 (840, .7,0,.3,1)  · 330 kicker fades + rises (650 house)
     360     title words rise, +40 ms each (560 house) · 470 lede fades to .8 + rises (480 house)
     ~1150   polaroid pops: translate(-4cqw) scale(.6) -> none, opacity 0 -> 1 (500, .34,1.56,.64,1)
     step    0 old text slides left 6cqw + fades (300) · 420 new text from +6cqw (380 house), "이동 중"
             flight 4000 ms ease(.25,.1,.25,1) · end: polaroid pops, label "Parada 0X / 0N" swaps in at +300 ms
     idle    pin pulse 1.8 s (scale .6 -> 2, .9 -> 0, ease-out)                                              */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';
  // simplified world outline (js/stories/world.js, shared with s18): coastlines outside our drawing of Korea
  if (!window.LCWorld && !document.querySelector('script[data-lc-world]')) {
    const ws = document.createElement('script'); ws.src = ROOT + 'js/stories/world.js'; ws.setAttribute('data-lc-world', ''); document.head.appendChild(ws);
  }
  const MAX_PLACES = 12;

  const COPY = {
    kicker: (n) => n + '곳의 장소',
    title: '지도 위의\n우리 여행',
    titleAria: '지도 위의 우리 여행',
    lede: '정류장마다 우리 이야기가 하나씩.',
    pass: (a, b) => '탑승권 · ' + a + ' & ' + b,
    stop: (i, n) => '정류장 ' + String(i).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'),
    enRoute: '이동 중',
    leg: (km) => '이동 중 · ' + (km < 10 ? km.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) : Math.round(km).toLocaleString('ko-KR')) + ' km',
    from: '출발', to: '도착', origin: '1일',
    where: '어디서', when: '언제',
    next: '다음 정류장', done: '계속하기', back: '이전 정류장',
    // per stop (keyed by spot, fallback by index): the pass "어디서", the polaroid caption and the photo of that day
    stops: {
      '연남동': { where: '서울 마포구 연남동', pol: '서울 연남동', photo: 'p02-festa-primeiro-oi.webp', focus: '50% 24%' },
      '안목해변': { where: '강릉 안목해변', pol: '강릉 안목해변', photo: 'p04-praia-do-forte.webp', focus: '45% 28%' },
      '애월 해안도로': { where: '제주 애월 해안도로', pol: '제주 애월', photo: 'p19-selfie.webp', focus: '45% 38%' },
      '벡스코': { where: '부산 해운대구 벡스코', pol: '부산 벡스코', photo: 'p12-show.webp', focus: '55% 40%' },
      '호미곶': { where: '포항 호미곶', pol: '포항 호미곶', photo: 'p20-reveillon.webp', focus: '50% 42%' },
    },
  };
  // a buyer's stop: everything from the place itself (abroad places carry their country: "일본 오사카 도톤보리")
  const placeLine = (p) => [p.abroad && p.country && p.country !== p.name ? p.country : '', p.name, p.spot].filter(Boolean).join(' ');
  const stopCopy = (p, i, custom) => (custom
    ? { where: placeLine(p), pol: [p.name, p.spot].filter(Boolean).join(' '), src: p.src || '', focus: p.focus || '50% 40%' }
    : COPY.stops[p.spot] || Object.values(COPY.stops)[i] || {});
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================================================================ projection */
  const TILE = 256, D2R = Math.PI / 180;
  const wx = (lng) => (lng + 180) / 360 * TILE;
  const wy = (lat) => { const s = Math.sin(lat * D2R); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE; };
  const OX = wx(127.8), OY = wy(36);                     // origin of the country layer (keeps numbers small)

  /* ================================================================ country-scale data (lng, lat), our own drawing of Korea:
     the peninsula (south in detail, the north and the mainland as a plain outline), 제주 and the main islands,
     한강 · 북한강 · 낙동강 · 금강 · 영산강 · 섬진강, the expressways (경부, 영동, 서해안, 남해, 중부-통영대전, 호남, 광주대구,
     동해, 중앙, 서울양양) and a ring road on 제주 */
  const LAND = [121.2, 38.75, 121.6, 38.9, 122.3, 39.3, 122.9, 39.6, 123.6, 39.8, 124.3, 40.05, 124.55, 39.8, 124.7, 39.62, 124.95, 39.6, 125.2, 39.55, 125.45, 39.5, 125.55, 39.3,
    125.45, 39.1, 125.35, 38.95, 125.2, 38.8, 125.05, 38.7, 124.9, 38.62, 124.8, 38.45, 124.7, 38.25, 124.68, 38.12, 124.85, 38.05, 125.05, 37.95, 125.25, 37.88, 125.45, 37.75,
    125.6, 37.82, 125.75, 37.95, 125.9, 37.9, 126.05, 37.82, 126.2, 37.8, 126.35, 37.83, 126.47, 37.82, 126.6, 37.77, 126.565, 37.71, 126.56, 37.64, 126.6, 37.58, 126.62, 37.53,
    126.63, 37.47, 126.62, 37.4, 126.68, 37.35, 126.72, 37.3, 126.66, 37.25, 126.7, 37.18, 126.78, 37.1, 126.85, 37.02, 126.92, 36.96, 126.8, 36.93, 126.65, 36.98, 126.5, 37.02,
    126.38, 36.98, 126.25, 36.93, 126.15, 36.88, 126.13, 36.8, 126.18, 36.72, 126.25, 36.68, 126.32, 36.625, 126.42, 36.6, 126.48, 36.52, 126.5, 36.4, 126.52, 36.3, 126.55, 36.18,
    126.58, 36.08, 126.68, 36.03, 126.73, 36, 126.62, 35.98, 126.55, 35.92, 126.62, 35.82, 126.55, 35.72, 126.47, 35.65, 126.52, 35.58, 126.58, 35.53, 126.48, 35.48, 126.42, 35.4,
    126.35, 35.3, 126.38, 35.18, 126.32, 35.08, 126.4, 34.95, 126.38, 34.82, 126.45, 34.7, 126.4, 34.58, 126.48, 34.45, 126.53, 34.3, 126.62, 34.35, 126.7, 34.45, 126.78, 34.52,
    126.85, 34.45, 126.95, 34.48, 127.05, 34.55, 127.15, 34.58, 127.22, 34.5, 127.3, 34.45, 127.42, 34.48, 127.5, 34.55, 127.42, 34.62, 127.35, 34.72, 127.45, 34.82, 127.55, 34.8,
    127.62, 34.7, 127.68, 34.62, 127.78, 34.7, 127.75, 34.85, 127.72, 34.92, 127.82, 34.95, 127.9, 35.02, 127.98, 35, 128.05, 35.02, 128.08, 34.92, 128.2, 34.92, 128.3, 34.98,
    128.38, 34.88, 128.42, 34.82, 128.48, 34.88, 128.48, 35, 128.55, 35.1, 128.6, 35.08, 128.68, 35.05, 128.75, 35.08, 128.85, 35.08, 128.92, 35.05, 128.97, 35.05, 129, 35.05,
    129.02, 35.09, 129.04, 35.105, 129.08, 35.112, 129.1, 35.1, 129.12, 35.105, 129.125, 35.118, 129.115, 35.135, 129.11, 35.145, 129.12, 35.153, 129.13, 35.155, 129.14, 35.152, 129.15, 35.15,
    129.156, 35.156, 129.168, 35.1585, 129.175, 35.156, 129.185, 35.153, 129.195, 35.163, 129.205, 35.178, 129.225, 35.2, 129.24, 35.24, 129.28, 35.32, 129.33, 35.4, 129.36, 35.47, 129.43, 35.48,
    129.45, 35.58, 129.47, 35.68, 129.49, 35.78, 129.52, 35.88, 129.545, 35.95, 129.556, 35.99, 129.565, 36.03, 129.575, 36.06, 129.574, 36.075, 129.57, 36.0795, 129.56, 36.085, 129.54, 36.083,
    129.52, 36.075, 129.49, 36.07, 129.46, 36.06, 129.43, 36.04, 129.4, 36.025, 129.38, 36.03, 129.385, 36.06, 129.4, 36.1, 129.41, 36.2, 129.4, 36.3, 129.42, 36.42, 129.43, 36.55,
    129.42, 36.7, 129.42, 36.85, 129.4, 36.98, 129.36, 37.1, 129.3, 37.25, 129.22, 37.38, 129.17, 37.45, 129.11, 37.52, 129.05, 37.62, 129, 37.69, 128.97, 37.74, 128.958, 37.764,
    128.95, 37.7735, 128.937, 37.786, 128.922, 37.797, 128.905, 37.815, 128.87, 37.86, 128.83, 37.9, 128.75, 37.98, 128.68, 38.06, 128.6, 38.18, 128.52, 38.3, 128.45, 38.42, 128.38, 38.58,
    128.3, 38.75, 128.1, 38.95, 127.9, 39.08, 127.6, 39.15, 127.45, 39.3, 127.55, 39.55, 127.6, 39.75, 127.9, 39.85, 128.3, 40, 128.7, 40.25, 129, 40.48, 129.4, 40.7,
    129.75, 40.85, 129.8, 41.2, 130.1, 41.6, 130.4, 42, 130.7, 42.3, 131.2, 43.5, 119.5, 43.5, 119.5, 39.5];
  const ISLES = [
    [126.163, 33.3, 126.18, 33.36, 126.235, 33.405, 126.265, 33.445, 126.28, 33.462, 126.296, 33.468, 126.31, 33.467, 126.325, 33.472, 126.345, 33.476, 126.37, 33.482, 126.42, 33.5, 126.48, 33.515, 126.53, 33.52, 126.58, 33.525,
      126.65, 33.54, 126.72, 33.555, 126.78, 33.56, 126.85, 33.535, 126.9, 33.51, 126.935, 33.475, 126.94, 33.44, 126.9, 33.39, 126.85, 33.33, 126.78, 33.3, 126.7, 33.275, 126.6, 33.245, 126.5, 33.235, 126.43, 33.235,
      126.35, 33.23, 126.29, 33.205, 126.24, 33.22, 126.19, 33.26],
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
    [130.8, 37.52, 130.87, 37.55, 130.92, 37.5, 130.86, 37.47],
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
  const ROADS = [
    [127.03, 37.48, 127.1, 37.27, 127.07, 37.15, 127.15, 36.8, 127.3, 36.55, 127.4, 36.35, 127.6, 36.3, 127.8, 36.18, 128.1, 36.12, 128.35, 36.12, 128.6, 35.9, 128.95, 35.8, 129.2, 35.82, 129.1, 35.55,
      129.08, 35.25, 129.05, 35.15],
    [126.7, 37.45, 126.85, 37.33, 127, 37.27, 127.2, 37.25, 127.45, 37.25, 127.62, 37.3, 127.95, 37.35, 128.4, 37.6, 128.75, 37.68, 128.87, 37.75],
    [126.9, 37.45, 126.8, 37.3, 126.85, 37.1, 126.82, 36.95, 126.65, 36.88, 126.65, 36.6, 126.62, 36.35, 126.7, 36.1, 126.78, 35.95, 126.75, 35.72, 126.7, 35.45, 126.55, 35.25, 126.48, 35, 126.42, 34.82],
    [126.55, 34.82, 126.9, 34.85, 127.25, 34.95, 127.5, 34.97, 127.7, 35, 127.85, 35.07, 128.08, 35.18, 128.4, 35.27, 128.6, 35.25, 128.85, 35.22, 129, 35.18],
    [127.2, 37.53, 127.3, 37.38, 127.45, 37.22, 127.6, 36.95, 127.45, 36.85, 127.45, 36.6, 127.42, 36.4, 127.4, 36.3, 127.65, 36, 127.72, 35.52, 128.05, 35.2, 128.42, 34.85],
    [127.35, 36.35, 127.1, 36.2, 127.12, 35.83, 126.85, 35.55, 126.85, 35.18, 127.45, 34.98],
    [126.9, 35.15, 127, 35.32, 127.38, 35.42, 127.72, 35.52, 127.9, 35.68, 128.27, 35.72, 128.5, 35.82],
    [129.15, 35.25, 129.3, 35.55, 129.32, 36, 129.35, 36.4, 129.38, 36.9, 129.15, 37.4, 128.88, 37.75, 128.58, 38.18],
    [127.73, 37.88, 127.88, 37.7, 127.95, 37.35, 128.2, 37.13, 128.35, 36.98, 128.62, 36.82, 128.72, 36.57, 128.6, 35.95],
    [127.15, 37.6, 127.75, 37.85, 128.17, 38.07, 128.62, 38.07],
    [126.53, 33.5, 126.42, 33.49, 126.31, 33.462, 126.24, 33.4],
    [126.53, 33.5, 126.56, 33.25]];
  // towns: name, lng, lat, zoom from which the label shows
  const TOWNS = [['서울', 126.98, 37.57, 5.8], ['부산', 129.07, 35.18, 6.0], ['대구', 128.6, 35.87, 6.4], ['인천', 126.7, 37.46, 6.8],
    ['대전', 127.38, 36.35, 6.6], ['광주', 126.85, 35.16, 6.6], ['제주', 126.53, 33.5, 6.4], ['울산', 129.31, 35.54, 7.0],
    ['강릉', 128.88, 37.75, 6.8], ['포항', 129.36, 36.02, 7.0], ['춘천', 127.73, 37.88, 7.2], ['수원', 127.03, 37.26, 7.4],
    ['청주', 127.49, 36.64, 7.4], ['전주', 127.15, 35.82, 7.2], ['목포', 126.39, 34.81, 7.4], ['여수', 127.66, 34.76, 7.4],
    ['서귀포', 126.56, 33.25, 7.6], ['원주', 127.92, 37.34, 7.8], ['안동', 128.73, 36.57, 7.8], ['경주', 129.22, 35.86, 7.8],
    ['창원', 128.68, 35.23, 7.6], ['진주', 128.08, 35.18, 7.8], ['천안', 127.15, 36.81, 7.8], ['속초', 128.59, 38.2, 7.8],
    ['동해', 129.11, 37.52, 8.4], ['삼척', 129.17, 37.45, 8.8], ['군산', 126.71, 35.97, 8.0], ['순천', 127.49, 34.95, 8.2],
    ['통영', 128.43, 34.85, 8.2], ['거제', 128.62, 34.88, 8.4], ['김해', 128.88, 35.23, 8.6], ['평창', 128.39, 37.37, 8.6],
    ['양양', 128.62, 38.08, 8.6], ['충주', 127.93, 36.99, 8.2], ['구미', 128.34, 36.12, 8.4], ['보령', 126.61, 36.33, 8.6],
    ['태안', 126.3, 36.75, 8.8], ['해남', 126.6, 34.57, 8.8], ['남해', 127.89, 34.84, 8.8], ['영덕', 129.37, 36.41, 8.8],
    ['울진', 129.4, 36.99, 8.8], ['한림', 126.27, 33.41, 9.0], ['성산', 126.92, 33.46, 9.0], ['구룡포', 129.55, 35.99, 9.2],
    ['기장', 129.22, 35.24, 9.2]];
  // provinces (name, lng, lat, zoom in, zoom out) and seas (drawn in serif)
  const STATES = [['경기도', 127.25, 37.35, 6.0, 8.4],
    ['강원도', 128.3, 37.72, 6.0, 8.4],
    ['충청북도', 127.75, 36.78, 6.4, 8.6],
    ['충청남도', 126.88, 36.5, 6.4, 8.6],
    ['전라북도', 127.15, 35.7, 6.4, 8.6],
    ['전라남도', 126.95, 34.98, 6.4, 8.6],
    ['경상북도', 128.75, 36.35, 6.0, 8.4],
    ['경상남도', 128.25, 35.38, 6.4, 8.6],
    ['제주도', 126.55, 33.37, 6.8, 8.8]];
  const SEAS = [['서해', 125.25, 36.2, 5.0, 8.6], ['남해', 127.9, 34.15, 5.0, 8.6], ['동해', 130.1, 37.0, 5.0, 8.6]];

  // the hand-drawn outlines are coarse: two rounds of Chaikin corner cutting make them read as coast, not polygons
  // (shared by the country layer and the street-scale coast, so both stay in register)
  function chaikin(f, rounds) {
    let pts = []; for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]);
    for (let r = 0; r < (rounds || 2); r++) {
      const o = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
      pts = o;
    }
    const out = []; pts.forEach((q) => out.push(q[0], q[1])); return out;
  }
  const LAND_S = chaikin(LAND), ISLES_S = ISLES.map((f) => chaikin(f)), LAKES_S = LAKES.map((f) => chaikin(f));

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
  const EASE_FLY = bez(0.4, 0, 0.3, 1), EASE_OUT = bez(0.16, 1, 0.3, 1);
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
    '연남동':        { coast: 0, core: 2600, outer: 6500, seeds: 40, sp: [72, 100, 110, 160], jit: .9, warp: 55, bld: 2000, seed: 8101 },
    '안목해변':      { coast: 1, core: 900, outer: 3600, seeds: 16, sp: [70, 96, 140, 220], jit: .7, warp: 40, bld: 1300, seed: 8202 },
    '애월 해안도로': { coast: 1, core: 650, outer: 2600, seeds: 11, sp: [62, 88, 170, 280], jit: .6, warp: 35, bld: 850, seed: 8303, rural: 1 },
    '벡스코':        { coast: 1, core: 2400, outer: 6000, seeds: 34, sp: [76, 108, 118, 170], jit: .8, warp: 60, bld: 1900, seed: 8404 },
    '호미곶':        { coast: 1, core: 600, outer: 2400, seeds: 10, sp: [60, 86, 170, 280], jit: .6, warp: 35, bld: 700, seed: 8505, rural: 1 },
  };
  // street-scale features in lng/lat, keyed by spot: parks / green (polygons), lakes, rivers (width m), labels (first = the place)
  const LOCAL = {
    '연남동': {
      parks: [[126.92469, 37.55737, 126.91519, 37.56817, 126.91481, 37.56783, 126.92431, 37.55703],                 // 경의선숲길
        [126.875, 37.572, 126.89, 37.575, 126.895, 37.565, 126.88, 37.56]],                                           // 월드컵공원
      rivers: [[[126.86, 37.575, 126.885, 37.56, 126.905, 37.549, 126.93, 37.538, 126.955, 37.528, 126.975, 37.518, 127.0, 37.512], 850]],
      labels: [['연남동', 126.9254, 37.5626], ['홍대입구', 126.9237, 37.556], ['연희동', 126.933, 37.568], ['망원동', 126.905, 37.556],
        ['서교동', 126.918, 37.552], ['성산동', 126.91, 37.566], ['신촌', 126.937, 37.556], ['한강', 126.92, 37.5415]] },
    '안목해변': {
      parks: [[128.925, 37.79, 128.94, 37.778, 128.937, 37.776, 128.922, 37.788]],                                    // 송림
      lakes: [[128.893, 37.795, 128.9, 37.803, 128.91, 37.802, 128.913, 37.795, 128.906, 37.789, 128.897, 37.79]],    // 경포호
      rivers: [[[128.86, 37.752, 128.89, 37.758, 128.915, 37.762, 128.935, 37.766, 128.955, 37.769], 110]],           // 남대천
      labels: [['안목해변', 128.9479, 37.7718], ['강문해변', 128.917, 37.795], ['경포호', 128.903, 37.796], ['남항진', 128.951, 37.7625],
        ['송정동', 128.932, 37.779], ['강릉역', 128.897, 37.764]] },
    '애월 해안도로': {
      parks: [[126.32, 33.455, 126.33, 33.457, 126.333, 33.449, 126.322, 33.447], [126.29, 33.452, 126.3, 33.455, 126.302, 33.447, 126.292, 33.445]],
      labels: [['애월', 126.3094, 33.4633], ['애월항', 126.286, 33.461], ['곽지리', 126.3, 33.449], ['고내리', 126.338, 33.466], ['한담', 126.317, 33.4655]] },
    '벡스코': {
      parks: [[129.168, 35.19, 129.185, 35.196, 129.198, 35.188, 129.19, 35.176, 129.172, 35.178]],                  // 장산
      rivers: [[[129.115, 35.205, 129.122, 35.19, 129.128, 35.178, 129.131, 35.166, 129.132, 35.156], 170]],          // 수영강
      labels: [['벡스코', 129.136, 35.169], ['해운대', 129.16, 35.1625], ['광안리', 129.117, 35.1555], ['센텀시티', 129.128, 35.175],
        ['마린시티', 129.144, 35.1565], ['장산', 129.183, 35.187]] },
    '호미곶': {
      parks: [[129.55, 36.07, 129.56, 36.072, 129.562, 36.065, 129.552, 36.063]],
      labels: [['호미곶', 129.5683, 36.0766], ['대보리', 129.556, 36.0745], ['강사리', 129.552, 36.052], ['상생의 손', 129.5735, 36.0805]] },
  };
  const spotOf = (p, map) => map[p.spot] || map[p.name] || null;

  // our coast data covers Korea (the peninsula's south, 제주 and the main islands); outside it the map is "world mode"
  const inKorea = (p) => p.lat > 32.9 && p.lat < 38.9 && p.lng > 124.4 && p.lng < 131;
  function nearCoast(p) {
    if (!inKorea(p)) return false;
    const near = (f) => { for (let i = 0; i < f.length; i += 2) if (Math.abs(f[i] - p.lng) < 0.12 && Math.abs(f[i + 1] - p.lat) < 0.12) return true; return false; };
    return near(LAND.slice(0, LAND.length - 8)) || ISLES.some(near);
  }
  // a buyer's place: its own town (seeded by its name), with the coast when it sits by our sea
  function genericKind(place) {
    let seed = 7900; for (const ch of String(place.name || '') + String(place.spot || '')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    return { coast: nearCoast(place) ? 1 : 0, core: 1200, outer: 3000, seeds: 16, sp: [80, 110, 120, 170], jit: .6, warp: 50, bld: 1200, seed: 7900 + (seed % 9973) };
  }
  function buildCity(place) {
    const cfg = spotOf(place, KIND) || genericKind(place);
    const loc = spotOf(place, LOCAL) || {};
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
      const polys = [flat2(LAND_S)].concat(ISLES_S.map(flat2));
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
      // the place itself must be on land: a point that our coarse coast puts in the sea (a beach, a pier, 해안도로)
      // gets a town without water rather than a screen of open sea
      const onLand = rings.some((pl) => { let inside = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { if ((pl[i][1] > 0) !== (pl[j][1] > 0) && 0 < (pl[j][0] - pl[i][0]) * (0 - pl[i][1]) / (pl[j][1] - pl[i][1]) + pl[i][0]) inside = !inside; } return inside; });
      if (!onLand && !spotOf(place, KIND)) { water = new Path2D(); coastLines = []; coastOn = false; }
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
    // a place we have no street notes for (a buyer's place): its own name under the pin
    const labs = loc.labels || [[place.spot || place.name || '', lng0, lat0]];
    city.labels = labs.filter((l) => l[0]).map(([t, lng, lat], i) => ({ t, p: L(lng, lat), main: i === 0 }));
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
  // night palette: 감청 sea, ink land, dark 옥색 parks, expressways in a dim 치자 gold, coast lined in jade
  const COL = { land: '#121016', water: '#1B2639', park: '#14201B', bld: '#26222E', minor: '#373245', major: '#4D475F', hwy: '#7E6B44',
    river: '#1F2A3B', coast: 'rgba(98,160,148,', label: 'rgba(216,208,228,', town: 'rgba(196,188,212,', sea: 'rgba(118,176,164,' };
  // canvas fonts (Korean faces from the page's Google Fonts; loaded explicitly before the labels are trusted)
  const FONT_UI = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', FONT_SERIF = '"Gowun Batang", "Nanum Myeongjo", serif';
  function createMap(canvas, places, ctx) {
    const g = canvas.getContext('2d');
    const country = { land: new Path2D(), lakes: new Path2D(), rivers: new Path2D(), roads: new Path2D() };
    const C = (lng, lat) => [wx(lng) - OX, wy(lat) - OY];
    const addPoly = (path, f, close) => { for (let i = 0; i < f.length; i += 2) { const p = C(f[i], f[i + 1]); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); } if (close) path.closePath(); };
    addPoly(country.land, LAND_S, true); ISLES_S.forEach((f) => addPoly(country.land, f, true));
    LAKES_S.forEach((f) => addPoly(country.lakes, f, true));
    RIVERS.forEach((f) => addPoly(country.rivers, f, false));
    ROADS.forEach((f) => addPoly(country.roads, f, false));
    // the coast line to stroke: our outline without its far-away closing edges through the mainland (they would
    // show as straight lines across China once the map zooms out to the world)
    country.coast = new Path2D();
    { let pen = false; for (let i = 0; i < LAND_S.length; i += 2) { const lng = LAND_S[i], lat = LAND_S[i + 1]; if (lat > 43 || lng < 121) { pen = false; continue; } const p = C(lng, lat); if (pen) country.coast.lineTo(p[0], p[1]); else country.coast.moveTo(p[0], p[1]); pen = true; } }
    ISLES_S.forEach((f) => addPoly(country.coast, f, true));
    // the rest of the world: simplified outline (lazy: world.js may still be loading); our drawing of Korea wins
    // inside its own area (the sea side of our coastline is cleared before our land is painted)
    const clamp85 = (lat) => clamp(lat, -85, 85);
    let world = null;
    const worldOf = () => {
      if (world || !window.LCWorld) return world;
      const W = window.LCWorld, land = new Path2D(), lakes = new Path2D(), krSea = new Path2D();
      const add = (path, f) => { for (let i = 0; i < f.length; i += 2) { const p = C(f[i], clamp85(f[i + 1])); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); } path.closePath(); };
      W.polys.forEach((f) => add(land, f));
      (W.lakes || []).forEach((f) => add(lakes, f));
      // our coastline (without its far-away closing points) closed through the open sea around the peninsula:
      // 동해 off 블라디보스토크, west of 혼슈 and 대마도, south of 제주, the 서해 east of 산둥, the 보하이 strait
      addPoly(krSea, LAND.slice(0, LAND.length - 4).concat([131.5, 42.6, 133.5, 40, 130.8, 36.2, 129.9, 34.9, 128.8, 33.9, 127, 32.6, 124.5, 32.6, 122.5, 34, 123.3, 37.2, 121.5, 38.3]), true);
      world = { land, lakes, krSea };
      return world;
    };
    // stops: longitudes unwrapped from one stop to the next, so a 서울 -> 로스앤젤레스 leg crosses the Pacific
    let prevLng = null;
    const stops = places.map((p) => {
      let lng = p.lng; if (prevLng != null) { while (lng - prevLng > 180) lng -= 360; while (prevLng - lng > 180) lng += 360; }
      prevLng = lng;
      return { X: wx(lng), Y: wy(p.lat), p, dX: wx(lng) - wx(p.lng) };
    });
    // legs (world units): under ~900 km a gentle bow (alternate sides, like a flight line on a travel map),
    // longer ones sampled along the great circle
    const legs = stops.slice(1).map((b, i) => {
      const a = stops[i], km = gcKm(a.p, b.p);
      if (km < 900) {
        const dx = b.X - a.X, dy = b.Y - a.Y, k = ((i + 1) % 2 ? .16 : -.16), cx = (a.X + b.X) / 2 - dy * k, cy = (a.Y + b.Y) / 2 + dx * k, pts = [];
        for (let j = 0; j <= 16; j++) { const t = j / 16, u = 1 - t; pts.push([u * u * a.X + 2 * u * t * cx + t * t * b.X, u * u * a.Y + 2 * u * t * cy + t * t * b.Y]); }
        return { km, pts };
      }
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
        g.fillStyle = COL.water; g.fill(wd.krSea);
      }
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
      g.fillStyle = COL.land; g.fill(country.land);
      g.fillStyle = COL.water; g.fill(country.lakes);
      if (M.world && z < 11.5) grid(z, s);
      if (z < 10.6) { g.globalAlpha = 1 - smooth(9.4, 10.6, z); g.strokeStyle = COL.coast + '.5)'; g.lineJoin = 'round'; g.lineWidth = lw(z, [[5, .7], [8, 1], [10, 1.4]]) / s; g.stroke(country.coast); g.globalAlpha = 1; }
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
          // no water of its own (inland, abroad, or a spot our coast puts in the sea): a soft disc of land under the town
          const rg = g.createRadialGradient(0, 0, c.R * .45, 0, 0, c.R);
          rg.addColorStop(0, COL.land); rg.addColorStop(1, 'rgba(18,16,22,0)');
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
      g.lineCap = 'butt'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(18,11,15,.55)'; g.lineWidth = 4.2; g.setLineDash([]); g.stroke();
      g.strokeStyle = M.acc || '#E8475A'; g.lineWidth = 2; g.setLineDash([7, 5.5]);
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
        g.font = '800 ' + (2.6 * fsz).toFixed(1) + 'px ' + FONT_UI; g.letterSpacing = '0px';
        const seen = {};
        stops.forEach((t, i) => {                                  // dots, and the pin (bigger) on the current stop
          const p = M.screen(t.X, t.Y), r = i === (M.cur < 0 ? 0 : M.cur) ? 4.4 * fsz : 1.8 * fsz;
          taken.push([p[0] - r, p[1] - r * 1.2, p[0] + r, p[1] + r, i]);
        });
        stops.forEach((t, i) => {
          const name = String(t.p.name || ''); if (i === M.cur || !name || seen[name]) return; seen[name] = 1;
          const p = M.screen(t.X, t.Y); if (p[0] < -40 || p[0] > W + 40 || p[1] < -20 || p[1] > H + 20) return;
          const ch = [...name], txt = ch.length > 14 ? ch.slice(0, 13).join('') + '…' : name, w = g.measureText(txt).width, h = 3.2 * fsz, gap = (i === (M.cur < 0 ? 0 : M.cur) ? 4.6 : 2.2) * fsz;
          const cand = [[p[0] + gap, p[1] - h / 2], [p[0] - gap - w, p[1] - h / 2], [p[0] - w / 2, p[1] - gap - h], [p[0] - w / 2, p[1] + gap]];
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
      if (z < 9 && !M.world) SEAS.forEach(([t, lng, lat, z0, z1]) => {
        const al = smooth(z0, z0 + .6, z) * (1 - smooth(z1 - .6, z1, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat)); g.globalAlpha = al * .8;
        g.font = '700 ' + (3.9 * fsz).toFixed(1) + 'px ' + FONT_SERIF; g.letterSpacing = (0.8 * fsz).toFixed(1) + 'px';
        g.fillStyle = COL.sea + '0.9)'; g.fillText(t, p[0], p[1]);
      });
      if (z < 9 && !M.world) STATES.forEach(([t, lng, lat, z0, z1]) => {
        const al = smooth(z0, z0 + .6, z) * (1 - smooth(z1 - .6, z1, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat)); g.globalAlpha = al * .5;
        g.font = '800 ' + (2.5 * fsz).toFixed(1) + 'px ' + FONT_UI; g.letterSpacing = (0.2 * fsz).toFixed(1) + 'px';
        g.fillStyle = COL.label + '0.75)'; g.fillText(t, p[0], p[1]);
      });
      g.letterSpacing = '0px';
      if (z < 11.6) TOWNS.forEach(([t, lng, lat, z0]) => {
        const al = smooth(z0, z0 + .5, z) * (1 - smooth(10.6, 11.6, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat)); if (p[0] < -60 || p[0] > W + 60 || p[1] < -20 || p[1] > H + 20) return;
        g.font = '700 ' + (2.9 * fsz).toFixed(1) + 'px ' + FONT_UI;
        if (taken.length) {                                          // never on top of our places' names
          const b = [p[0] - fsz, p[1] - 1.6 * fsz, p[0] + 1.6 * fsz + g.measureText(t).width, p[1] + 1.6 * fsz];
          if (hit(b, -1)) return; taken.push(b);
        }
        g.globalAlpha = al; g.fillStyle = COL.town + '0.9)'; g.beginPath(); g.arc(p[0], p[1], .55 * fsz, 0, 6.283); g.fill();
        g.textAlign = 'left';
        g.fillStyle = COL.town + '0.88)'; g.fillText(t, p[0] + 1.6 * fsz, p[1]); g.textAlign = 'center';
      });
      if (z > 12.4) cities.forEach((c, ci) => {
        if (!c) return;
        const sx = (c.X0 + stops[ci].dX - cam.X) * s + M.fx, sy = (c.Y0 - cam.Y) * s + M.fy, ppm = s / c.mpu;
        c.labels.forEach((l) => {
          const al = smooth(12.4, 13.4, z) * (l.main ? 1 : 1 - smooth(16.6, 17.4, z)); if (al < .02) return;
          // the place's own name sits just under the pin instead of beneath it
          const x = sx + l.p[0] * ppm, y = sy + l.p[1] * ppm + (l.main ? 6.6 * fsz : 0); if (x < -80 || x > W + 80 || y < -20 || y > H + 20) return;
          g.globalAlpha = al * (l.main ? .78 : .46);
          g.font = (l.main ? '800 ' : '700 ') + ((l.main ? 3.1 : 2.6) * fsz).toFixed(1) + 'px ' + FONT_UI; g.letterSpacing = (0.12 * fsz).toFixed(1) + 'px';
          g.fillStyle = COL.label + '1)'; g.fillText(l.t, x, y);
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
    M.world = places.some((p) => !inKorea(p));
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
  const TRAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2c-4.3 0-7.2.6-7.2 4.1v9.1a3.4 3.4 0 0 0 2.9 3.4L6.2 20.6v.6h2.2l1.9-1.9h3.4l1.9 1.9h2.2v-.6l-1.5-1.8a3.4 3.4 0 0 0 2.9-3.4V6.3c0-3.5-2.9-4.1-7.2-4.1zM7.1 6.8h9.8v4.3H7.1zm1.4 6.9a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm7 0a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z"/></svg>';
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.2s-8.4-5-9.9-10.3C1 7.1 3.4 3.8 6.9 3.8c2.2 0 3.9 1.2 5.1 3 1.2-1.8 2.9-3 5.1-3 3.5 0 5.9 3.3 4.8 7.1C20.4 16.2 12 21.2 12 21.2z"/></svg>';
  // car, drawn nose-up like the plane (the label turns its icon 90° to face the route)
  const CAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8.2 2.6h7.6c1.3 0 2.3 1 2.4 2.3l.4 5.1h.9v1.8h-.8l.3 7.9c0 1-.8 1.7-1.7 1.7H6.7c-1 0-1.7-.8-1.7-1.7l.3-7.9h-.8V10h.9l.4-5.1c.1-1.3 1.1-2.3 2.4-2.3zm.3 2.2-.4 4.6h7.8l-.4-4.6H8.5zm-.6 9.9a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm8.2 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>';
  const DRIVE_KM = 350;                                  // legs up to this distance go by land, longer ones are flown
  // the example: legs that touch 제주 are flights, the others go by KTX. A buyer's legs: over DRIVE_KM, to or from
  // 제주 (across the sea) or between countries, a flight; on land in Korea the KTX, elsewhere the car
  const isJeju = (p) => p.lat < 34 && p.lat > 33 && p.lng > 126 && p.lng < 127.1;
  const legIcon = (a, b, custom) => {
    if (!a || !b) return 'heart';
    if (!custom) return a.lat < 34 || b.lat < 34 || a.abroad || b.abroad ? 'plane' : 'train';
    const km = gcKm(a, b);
    if (km > DRIVE_KM || isJeju(a) !== isJeju(b) || !!a.abroad !== !!b.abroad || (a.abroad && b.abroad && a.country !== b.country)) return 'plane';
    return inKorea(a) && inKorea(b) ? 'train' : 'car';
  };
  const ICON = { plane: PLANE, train: TRAIN, car: CAR, heart: HEART };
  const ZOOM = 15.75;

  LCStories.define('s19', {
    title: '지도 위의 우리 여행',
    duration: 0,
    kitTone: 'black',
    html(d) {
      const places = (d.places || []).slice(0, MAX_PLACES);
      let a = (d.couple && d.couple.a) || '하린', b = (d.couple && d.couple.b) || '도윤';
      if ([...a].length + [...b].length > 14) { a = a.split(/\s+/)[0]; b = b.split(/\s+/)[0]; }   // long names: first names on the pass
      const mg = (window.LCKit && LCKit.kr && LCKit.kr.svg && LCKit.kr.svg.mugunghwa) || HEART;
      return `
      <div class="k-scene tone-black s19" data-nonav>
        <div class="s19-mapwrap"><canvas class="s19-map" aria-hidden="true"></canvas></div>
        <div class="s19-marks" aria-hidden="true">
          ${places.map((p, i) => `<span class="s19-dot" data-i="${i}" style="--i:${i}"></span>`).join('')}
          <div class="s19-pin"><span class="s19-pulse"></span><span class="s19-heart"><span class="s19-mg">${mg}</span></span></div>
          <figure class="s19-pol"><div class="s19-card"><div class="s19-pol__ph"><img alt="" decoding="async"></div><figcaption><b></b><i></i></figcaption></div></figure>
        </div>
        <div class="s19-topfade"></div>
        <header class="s19-head">
          <p class="k-kicker s19-kick">${esc(COPY.kicker(places.length))}</p>
          <h2 class="k-title k-words s19-title" style="--wd:360ms;--ws:40ms;--k-wdur:560ms" aria-label="${esc(COPY.titleAria)}">${LCKit.wordsHTML(COPY.title)}</h2>
          <p class="s19-lede">${esc(COPY.lede)}</p>
        </header>
        <section class="s19-pass" aria-live="polite">
          <div class="s19-pass__top"><span class="s19-pass__brand"><i class="s19-seal" aria-hidden="true">${HEART}</i>${esc(COPY.pass(a, b))}</span><span class="s19-pass__state"><span class="s19-lab"></span></span></div>
          <div class="s19-pass__stripe" aria-hidden="true"></div>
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
      const d = ctx.d, places = (d.places || []).slice(0, MAX_PLACES), N = places.length, custom = !!d.custom;
      if (!N) return;
      const $ = (s) => el.querySelector(s);
      const canvas = $('.s19-map'), wrap = $('.s19-mapwrap'), pin = $('.s19-pin'), pol = $('.s19-pol'), polImg = pol.querySelector('img');
      const dots = [...el.querySelectorAll('.s19-dot')], body = $('.s19-pass__body'), lab = $('.s19-lab'), stateBox = $('.s19-pass__state');
      const btnNext = $('.s19-next'), btnBack = $('.s19-back'), nextLabel = btnNext.querySelector('span');
      const reduced = !!ctx.reduced;
      const acc = getComputedStyle(el.querySelector('.s19')).getPropertyValue('--acc').trim() || '#E8475A';
      const M = createMap(canvas, places, ctx);
      M.acc = acc;
      places.forEach((p, i) => { if (i) ctx.later(() => M.ensure(i), 1900 + i * 220); });
      let idx = 0, fly = null, token = 0;

      // ---- layout: focus point of the camera (where the pin sits) ----
      const layout = () => {
        const W = Math.max(1, el.clientWidth || 390), H = Math.max(1, el.clientHeight || 844);   // layout size (ignores engine scale transforms)
        const fs = Math.min(W / 100, H / 200);
        M.fs = fs;
        M.resize(W, H, W * .385, Math.min(H * .5, H - 100 * fs));   // squat stages: keep the polaroid clear of the lede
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

      // ---- pass content (a KTX / flight ticket: 출발 -> 도착, the stop's title, 어디서 / 언제, a hand note) ----
      const ymd = (str) => (str || '').split('-').map(Number);
      const fmtDate = (str) => { const [y, m, dd] = ymd(str); return y ? y + '년 ' + m + '월 ' + dd + '일' : ''; };
      const shortDate = (str) => { const [y, m, dd] = (str || '').split('-'); return y ? y.slice(2) + '.' + m + '.' + dd : ''; };
      const passHTML = (i) => {
        const p = places[i], c = stopCopy(p, i, custom), prev = i ? places[i - 1] : null;
        const icon = prev ? legIcon(prev, p, custom) : 'heart';
        return `<div class="s19-leg"><div class="s19-st"><p class="s19-fl">${esc(COPY.from)}</p><p class="s19-sn">${esc(prev ? prev.name : COPY.origin)}</p></div>
          <div class="s19-legline s19-legline--${icon}"><i></i>${ICON[icon]}<i></i></div>
          <div class="s19-st s19-st--to"><p class="s19-fl">${esc(COPY.to)}</p><p class="s19-sn">${esc(p.name)}</p></div></div>
          <p class="s19-pt">${esc(p.title || c.title || p.name)}</p>
          <div class="s19-facts"><div><p class="s19-fl">${esc(COPY.where)}</p><p class="s19-fv">${esc(c.where || [p.name, p.spot].filter(Boolean).join(' '))}</p></div>
          <div><p class="s19-fl">${esc(COPY.when)}</p><p class="s19-fv">${esc(fmtDate(p.date))}</p></div></div>
          <p class="s19-note">${esc(p.note || '')}</p>`;
      };
      const polaroid = (i) => {
        const p = places[i], c = stopCopy(p, i, custom);
        const src = custom ? c.src : (c.photo ? PH + c.photo : '');
        if (src) polImg.src = src; else polImg.removeAttribute('src');
        polImg.style.objectPosition = c.focus || '50% 40%';
        polImg.alt = '';
        pol.querySelector('b').textContent = c.pol || [p.name, p.spot].filter(Boolean).join(' ');
        pol.querySelector('i').textContent = shortDate(p.date);
      };
      const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };
      // ---- motion pass: arrival payoffs (a 도착 stamp hits the ticket, a burst themed per stop), ambient petals ----
      const scene = $('.s19'), pass = $('.s19-pass'), heart = $('.s19-heart');
      const BURST = [
        { kind: 'petal', n: 16 },                                                                    // 연남동: 벚꽃 petals
        { kind: 'spark', n: 20, colors: ['#BFE3F2', '#FFFFFF', '#7FB8E6', '#F2BE3C'] },              // 강릉: sea spray
        { kind: 'petal', n: 18, colors: ['#F59B2B', '#FFB347', '#F7D26A', '#7CB66B'] },              // 제주: 귤 colours
        { kind: 'spark', n: 24, colors: ['#F26D7D', '#F2BE3C', '#A9C1F2', '#FFFFFF', '#C9A0F0'] },   // 부산: concert lights
        { kind: 'ribbon', n: 28, colors: ['#F2BE3C', '#E8475A', '#F59B2B', '#FFF1C9'] }];           // 포항: first sunrise
      let mark = null;
      const payoff = (i) => {
        const p = places[i];
        if (mark) { const old = mark; old.classList.add('is-off'); ctx.later(() => old.remove(), 400); }
        mark = document.createElement('div');
        mark.className = 's19-arrive k-hit'; mark.setAttribute('aria-hidden', 'true');
        mark.innerHTML = '<i class="k-hit-ring"></i><b>' + esc(COPY.to) + '</b><span>' + esc(shortDate(p.date)) + '</span>';
        pass.appendChild(mark);
        ctx.sfx('stamp', { gain: 0.45, rate: 1.15 });
        if (!reduced) {
          const q = M.screen(M.stops[i].X, M.stops[i].Y), o = BURST[i % BURST.length];
          LCKit.kr.burst(scene, { x: q[0].toFixed(0) + 'px', y: q[1].toFixed(0) + 'px', n: o.n, kind: o.kind, colors: o.colors, spread: 26, ctx });
        }
      };
      if (!reduced) LCKit.kr.petals(scene, { n: 8, kind: 'mg', seed: 19, size: [1.8, 3], dur: [11, 16], z: 1 });
      // tap the polaroid: a little sticker bounce
      pol.querySelector('.s19-card').addEventListener('click', () => LCKit.kr.bounce(pol));
      const setLabel = (txt, mode) => { lab.innerHTML = (mode ? ICON[mode] : '') + esc(txt); stateBox.classList.toggle('is-route', !!mode); stateBox.classList.toggle('is-plane', mode === 'plane' || mode === 'car'); };
      const buttons = () => {
        btnBack.hidden = idx === 0;
        nextLabel.textContent = idx === N - 1 ? COPY.done : COPY.next + ' · ' + places[idx + 1].name;
        btnNext.classList.toggle('is-last', idx === N - 1);
      };
      body.innerHTML = passHTML(0); setLabel(COPY.stop(1, N)); polaroid(0); buttons();
      // preload the other photos
      places.forEach((p, i) => { const c = stopCopy(p, i, custom), u = custom ? c.src : (c && c.photo ? PH + c.photo : ''); if (u) { const im = new Image(); im.src = u; } });

      // ---- intro: a buyer's map with several places opens on the whole route (fitted to the free window between
      //      the title and the pass), then the camera flies down to the first place; the example and one place:
      //      the map fades in and the camera lands on the first place ----
      const freeBox = () => [M.W * .12, M.H * .3, M.W * .88, Math.min(M.H * .6, M.fy + 40 * M.fs)];
      const overview = custom && N > 1 && !reduced;
      M.cam = overview ? M.fit(freeBox()) : { X: M.stops[0].X, Y: M.stops[0].Y, z: reduced ? ZOOM : ZOOM - .55 };
      M.cur = overview ? -1 : 0;                                             // overview: every place gets its name
      if (overview) { pol.classList.add('is-gone'); heart.classList.add('is-away'); pin.classList.add('is-away'); }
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
            if (k >= 1) {
              ctx.clear(id); fly = null; M.cam = target; M.cur = 0;
              pol.classList.remove('is-gone'); restart(pol, 'is-pop'); heart.classList.remove('is-away'); pin.classList.remove('is-away'); restart(heart, 'is-drop');
              ctx.sfx('photo', { gain: 0.7 }); ctx.later(() => { if (my === token) payoff(0); }, 260);
            }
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
        ctx.later(() => payoff(0), reduced ? 250 : 1500);
      }
      ctx.later(() => restart(body, 'is-in'), reduced ? 0 : 520);           // the ticket's lines arrive one by one
      ctx.frame(() => { if (M.dirty) { M.dirty = false; M.draw(); } });

      // ---- going to another place ----
      const go = (to) => {
        if (to < 0 || to >= N || to === idx) return;
        M.ensure();
        const my = ++token, from = { ...M.cam }, from_i = idx;
        idx = to; M.cur = to; buttons();
        // the leg: by land up to DRIVE_KM, flown beyond (icon and, for a buyer, the distance on the pass)
        const legKm = gcKm(places[from_i], places[to]), mode = legIcon(places[from_i], places[to], custom);
        ctx.sfx('page', { gain: 0.6, rate: 1.1 });                           // the boarding pass turns to the next leg
        pol.classList.remove('is-pop'); pol.classList.add('is-gone'); heart.classList.add('is-away'); pin.classList.add('is-away');
        // pass: old text out (300), new text in from +6cqw at 420 (380 house); label -> "이동 중"
        restart(body, 'is-out'); restart(stateBox, 'is-out');
        ctx.later(() => {
          if (my !== token) return;
          body.innerHTML = passHTML(to); body.classList.remove('is-out'); restart(body, 'is-in');
          setLabel(custom && legKm >= 0.05 ? COPY.leg(legKm) : COPY.enRoute, mode);
          // the names on the pass must not be cut: if they are, the label keeps only the distance
          const brandEl = $('.s19-pass__brand');
          if (custom && legKm >= 0.05 && brandEl && brandEl.scrollWidth > brandEl.clientWidth + 1) setLabel(COPY.leg(legKm).replace(/^.*·\s*/, ''), mode);
          stateBox.classList.remove('is-out'); restart(stateBox, 'is-in');
        }, reduced ? 0 : 420);
        const target = { X: M.stops[to].X, Y: M.stops[to].Y, z: ZOOM };
        const arrive = () => {
          if (my !== token) return;
          fly = null; M.cam = target; M.dirty = true;
          polaroid(to); pol.classList.remove('is-gone'); restart(pol, 'is-pop');
          heart.classList.remove('is-away'); pin.classList.remove('is-away'); restart(heart, 'is-drop');
          ctx.later(() => { if (my === token) payoff(to); }, reduced ? 0 : 260);
          ctx.sfx('pin', { gain: 0.6 }); ctx.sfx('photo', { gain: 0.65, at: 0.08 });   // the pin lands, the polaroid pops
          ctx.later(() => { if (my !== token) return; restart(stateBox, 'is-out'); ctx.later(() => { if (my !== token) return; setLabel(COPY.stop(to + 1, N), false); stateBox.classList.remove('is-out'); restart(stateBox, 'is-in'); }, 260); }, 300);
        };
        if (reduced) { M.cam = target; M.dirty = true; ctx.later(arrive, 450); return; }
        // rho 1.95: the camera climbs high enough that each leg fits the screen at its peak (서울-강릉 at ~z8,
        // 강릉-제주 at ~z6.7 with the whole peninsula in view); the flights to and from 제주 get a little more time
        const F = flight(from, target, M.W, M.H, 1.95);
        // a hop across town (short smooth-zoom path) takes less than a flight across the sea
        const dur = custom ? clamp(F.S * 700, 1600, mode === 'plane' ? 4600 : 4000) : (mode === 'plane' ? 4600 : 4000);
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
      // fonts change the canvas labels: the Korean faces are split in unicode-range slices that a canvas does not
      // request by itself, so ask for exactly the glyphs the map uses, then redraw
      if (document.fonts && document.fonts.load) {
        const txt = (list) => list.map((r) => r[0]).join('');
        const local = places.map((p) => (spotOf(p, LOCAL) || { labels: [[p.spot || p.name || '']] }).labels.map((l) => l[0]).join('')).join('');
        const ui = txt(TOWNS) + txt(STATES) + local, serif = txt(SEAS);
        Promise.all([document.fonts.load('700 16px ' + FONT_UI, ui), document.fonts.load('800 16px ' + FONT_UI, ui), document.fonts.load('700 16px ' + FONT_SERIF, serif)])
          .catch(() => {}).then(() => { M.dirty = true; });
        if (document.fonts.ready) document.fonts.ready.then(() => { M.dirty = true; });
      }
    },
  });
})();
