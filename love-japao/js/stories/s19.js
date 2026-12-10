/* s19 · 地図でたどる、ふたりの旅 (gated section, 墨)
   A night street map fills the screen (our own cartography of central Honshu, drawn on a canvas: coastline, lakes,
   rivers, expressways and towns at country scale, 富士山 and 青海波 on the water; streets, blocks, parks and water
   generated per place at street scale). A vermilion seal pin and a polaroid mark the current place; a boarding pass
   (搭乗券) docked at the bottom tells its story. 「次の目的地」 flies the camera along the dashed route to the next
   place (zoom out, travel, zoom in: van Wijk & Nuij smooth zoom, the same law as a map flyTo) while the pass shows
   「移動中」; on arrival the polaroid pops.
   Timeline (390 x 844):
     t 20    pass rises 41fs -> 0 (840, .7,0,.3,1)  · 330 kicker fades + rises (650 house)
     360     title words rise, +40 ms each (560 house) · 470 lede fades to .8 + rises (480 house)
     ~1150   polaroid pops: translate(-4cqw) scale(.6) -> none, opacity 0 -> 1 (500, .34,1.56,.64,1)
     step    0 old text slides left 6cqw + fades (300) · 420 new text from +6cqw (380 house), 「移動中」
             flight 4000 ms ease(.25,.1,.25,1) · end: polaroid pops, label 「其の二 · 全五か所」 swaps in at +300 ms
     idle    pin pulse 1.8 s (scale .6 -> 2, .9 -> 0, ease-out)                                              */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';
  // simplified world outline (js/stories/world.js, shared with s18): coastlines outside our Honshu drawing
  if (!window.LCWorld && !document.querySelector('script[data-lc-world]')) {
    const ws = document.createElement('script'); ws.src = ROOT + 'js/stories/world.js'; ws.setAttribute('data-lc-world', ''); document.head.appendChild(ws);
  }
  const MAX_PLACES = 12;

  const KAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const kan = (n) => (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : (KAN[n] || String(n)));
  const COPY = {
    kicker: (n) => n + (n < 10 ? 'つの場所' : 'か所'),
    title: '地図でたどる、\nふたりの旅',
    titleAria: '地図でたどる、ふたりの旅',
    lede: 'どの場所にも、ふたりのかけらがある。',
    pass: (a, b) => '搭乗券 · ' + a + ' & ' + b,
    stop: (i, n) => '其の' + kan(i) + ' · 全' + kan(n) + 'か所',
    enRoute: '移動中',
    leg: (km) => '移動中 · ' + (km < 10 ? km.toLocaleString('ja-JP', { maximumFractionDigits: 1 }) : Math.round(km).toLocaleString('ja-JP')) + ' km',
    where: '目的地', when: '日付',
    next: '次の目的地', done: 'つぎへ', back: 'ひとつ戻る',
    // our own words for each stop (the pass title) and the photo of that day (photo manifest, "map" use)
    stops: {
      '東京': { where: '東京・下北沢', pol: '下北沢', title: 'すべてが始まった夜', photo: 'p02-festa-primeiro-oi.webp', focus: '50% 24%', seal: '東' },
      '鎌倉': { where: '神奈川・鎌倉', pol: '由比ヶ浜', title: 'はじめての、ふたりの海', photo: 'p04-praia-do-forte.webp', focus: '45% 28%', seal: '鎌' },
      '京都': { where: '京都・祇園', pol: '祇園', title: 'はじめてのふたり旅', photo: 'p09-cachoeira.webp', focus: '50% 55%', seal: '京' },
      '大阪': { where: '大阪・京セラドーム', pol: '京セラドーム', title: '声が枯れるまで歌った夜', photo: 'p12-show.webp', focus: '55% 40%', seal: '阪' },
      '河口湖': { where: '山梨・河口湖', pol: '河口湖', title: '富士山と迎えた年越し', photo: 'p20-reveillon.webp', focus: '50% 42%', seal: '富' },
    },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================================================================ projection */
  const TILE = 256, D2R = Math.PI / 180;
  const wx = (lng) => (lng + 180) / 360 * TILE;
  const wy = (lat) => { const s = Math.sin(lat * D2R); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE; };
  const OX = wx(137.5), OY = wy(35.2);                   // origin of the country layer (keeps numbers small)
  function gcKm(a, b) {
    const h = Math.sin((b.lat - a.lat) * D2R / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin((b.lng - a.lng) * D2R / 2) ** 2;
    return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // great circle a -> b as [lng, lat] samples, longitudes continuous from a.lng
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

  /* ================================================================ country-scale data (lng, lat), our drawing */
  // Honshu, from the north-east down the Pacific coast (Boso, Tokyo Bay, Miura, Sagami Bay, Izu, Suruga Bay, Enshu,
  // Atsumi, Ise Bay, Shima, Kii, Osaka Bay, the Inland Sea), closed over land in the west, then the Sea of Japan coast
  // (San'in, Wakasa, Echizen, Noto, Toyama, Niigata) and closed over land in the far north. Finer near our places.
  const LAND = [141.5, 40.55, 141.85, 40.2, 141.97, 39.64, 141.9, 39.27, 141.65, 38.9, 141.52, 38.28, 141.3, 38.42, 141.05, 38.25,
    140.95, 38.0, 140.97, 37.75, 141.03, 37.42, 140.95, 37.1, 140.9, 36.95, 140.75, 36.8, 140.62, 36.55, 140.58, 36.32, 140.7, 36.05,
    140.87, 35.72, 140.7, 35.63, 140.45, 35.45, 140.41, 35.3, 140.32, 35.15, 140.1, 35.08, 139.97, 34.95, 139.89, 34.9, 139.82, 34.96,
    139.85, 35.05, 139.83, 35.15, 139.86, 35.25, 139.79, 35.31, 139.9, 35.37, 139.95, 35.43, 140.03, 35.5, 140.1, 35.59, 140.04, 35.65,
    139.97, 35.68, 139.91, 35.66, 139.86, 35.645, 139.82, 35.64, 139.785, 35.635, 139.77, 35.62, 139.76, 35.6, 139.755, 35.575,
    139.77, 35.55, 139.75, 35.53, 139.72, 35.51, 139.69, 35.49, 139.665, 35.46, 139.645, 35.445, 139.65, 35.42, 139.635, 35.395,
    139.65, 35.36, 139.665, 35.325, 139.67, 35.29, 139.7, 35.275, 139.745, 35.255, 139.72, 35.23, 139.68, 35.2, 139.66, 35.17,
    139.62, 35.135, 139.61, 35.16, 139.6, 35.2, 139.585, 35.24, 139.578, 35.27, 139.58, 35.285, 139.574, 35.294, 139.565, 35.297,
    139.556, 35.3015, 139.548, 35.3045, 139.541, 35.3065, 139.535, 35.307, 139.529, 35.3055, 139.523, 35.3, 139.517, 35.3025,
    139.508, 35.3048, 139.498, 35.3062, 139.49, 35.3072, 139.48, 35.3095, 139.465, 35.313, 139.44, 35.317, 139.4, 35.318, 139.35, 35.315,
    139.3, 35.302, 139.25, 35.285, 139.18, 35.255, 139.15, 35.23, 139.14, 35.17, 139.12, 35.135, 139.09, 35.11, 139.075, 35.08,
    139.1, 34.99, 139.12, 34.92, 139.08, 34.83, 139.04, 34.77, 138.97, 34.68, 138.92, 34.64, 138.84, 34.6, 138.78, 34.67, 138.76, 34.75,
    138.76, 34.85, 138.78, 34.93, 138.8, 35.03, 138.86, 35.09, 138.82, 35.12, 138.74, 35.135, 138.63, 35.125, 138.56, 35.08, 138.52, 35.04,
    138.53, 35.0, 138.49, 35.0, 138.42, 34.96, 138.33, 34.88, 138.29, 34.8, 138.24, 34.68, 138.225, 34.6, 138.12, 34.64, 137.95, 34.66,
    137.75, 34.66, 137.6, 34.68, 137.45, 34.65, 137.27, 34.6, 137.1, 34.58, 137.02, 34.58, 137.1, 34.64, 137.22, 34.68, 137.33, 34.72,
    137.28, 34.76, 137.22, 34.81, 137.1, 34.8, 137.0, 34.84, 136.98, 34.78, 136.92, 34.7, 136.88, 34.69, 136.85, 34.76, 136.83, 34.88,
    136.85, 35.0, 136.87, 35.06, 136.8, 35.04, 136.7, 35.03, 136.63, 34.97, 136.58, 34.86, 136.53, 34.73, 136.56, 34.6, 136.65, 34.53,
    136.75, 34.5, 136.85, 34.47, 136.9, 34.37, 136.9, 34.28, 136.78, 34.27, 136.65, 34.24, 136.5, 34.2, 136.35, 34.12, 136.23, 34.05,
    136.1, 33.89, 136.0, 33.73, 135.94, 33.59, 135.85, 33.5, 135.76, 33.435, 135.65, 33.48, 135.5, 33.55, 135.38, 33.66, 135.34, 33.69,
    135.18, 33.85, 135.13, 33.95, 135.12, 34.07, 135.15, 34.2, 135.1, 34.27, 135.05, 34.29, 135.12, 34.33, 135.24, 34.36, 135.31, 34.41,
    135.37, 34.47, 135.42, 34.53, 135.45, 34.58, 135.44, 34.62, 135.43, 34.645, 135.425, 34.66, 135.42, 34.68, 135.41, 34.7, 135.38, 34.71,
    135.33, 34.715, 135.26, 34.705, 135.2, 34.685, 135.13, 34.66, 135.06, 34.63, 134.98, 34.65, 134.85, 34.72, 134.66, 34.78, 134.4, 34.73,
    134.15, 34.62, 133.93, 34.6, 133.8, 34.48, 133.55, 34.45, 133.35, 34.44, 133.1, 34.35, 132.8, 34.3, 132.45, 34.33, 132.2, 34.15,
    131.9, 34.6, 132.08, 34.9, 132.5, 35.17, 132.65, 35.43, 133.0, 35.57, 133.3, 35.57, 133.33, 35.47, 133.55, 35.5, 133.85, 35.51,
    134.22, 35.54, 134.45, 35.62, 134.8, 35.67, 135.05, 35.74, 135.2, 35.78, 135.3, 35.65, 135.19, 35.56, 135.33, 35.5, 135.5, 35.52,
    135.72, 35.5, 135.95, 35.62, 136.06, 35.66, 136.05, 35.76, 135.97, 35.98, 136.12, 36.2, 136.33, 36.37, 136.58, 36.6, 136.74, 36.87,
    136.73, 37.1, 136.87, 37.32, 137.1, 37.45, 137.35, 37.53, 137.27, 37.36, 137.02, 37.16, 136.95, 37.05, 137.0, 36.86, 137.22, 36.76,
    137.45, 36.89, 137.65, 36.98, 137.86, 37.05, 138.22, 37.18, 138.55, 37.39, 138.8, 37.65, 139.05, 37.93, 139.35, 38.1, 139.56, 38.5,
    139.75, 38.76, 139.85, 38.95, 139.95, 39.2, 140.05, 39.55, 139.75, 39.95, 140.0, 40.6];
  const ISLES = [
    [134.98, 34.6, 135.02, 34.57, 134.95, 34.46, 134.82, 34.22, 134.7, 34.18, 134.67, 34.26, 134.85, 34.47],      // 淡路島
    [134.62, 34.22, 134.58, 34.05, 134.68, 33.88, 134.18, 33.25, 133.55, 33.5, 133.0, 32.72, 132.7, 32.9, 132.55, 33.22, 132.0, 33.35,
      132.4, 33.45, 132.7, 33.85, 133.0, 34.07, 133.28, 33.97, 133.65, 34.12, 133.85, 34.32, 134.05, 34.35, 134.4, 34.23],  // 四国
    [131.0, 33.95, 131.6, 33.6, 131.7, 33.25, 131.9, 33.1, 131.85, 32.5, 131.45, 31.6, 131.2, 31.3, 130.7, 31.0, 130.2, 31.3,
      130.2, 32.1, 129.8, 32.8, 129.6, 33.3, 130.4, 33.6, 130.9, 33.9],                                         // 九州
    [139.35, 34.8, 139.44, 34.75, 139.42, 34.68, 139.35, 34.68, 139.33, 34.74],                                   // 伊豆大島
    [139.25, 34.41, 139.29, 34.38, 139.27, 34.33, 139.24, 34.36],                                                 // 新島
    [139.13, 34.24, 139.17, 34.21, 139.14, 34.18, 139.11, 34.21],                                                 // 神津島
    [139.5, 34.11, 139.56, 34.1, 139.55, 34.05, 139.5, 34.06],                                                    // 三宅島
    [139.77, 33.14, 139.83, 33.12, 139.82, 33.08, 139.76, 33.09],                                                 // 八丈島
    [139.4795, 35.3015, 139.4825, 35.3005, 139.4835, 35.298, 139.481, 35.2965, 139.478, 35.2985],                 // 江の島
    [138.22, 37.81, 138.32, 37.97, 138.25, 38.08, 138.33, 38.2, 138.5, 38.33, 138.55, 38.27, 138.5, 38.1, 138.53, 37.98, 138.4, 37.88]];  // 佐渡
  const LAKES = [
    [135.905, 34.98, 135.87, 35.02, 135.88, 35.08, 135.93, 35.13, 135.98, 35.22, 136.02, 35.33, 136.03, 35.41, 136.08, 35.5, 136.17, 35.52,
      136.25, 35.44, 136.27, 35.37, 136.24, 35.27, 136.15, 35.18, 136.07, 35.15, 135.98, 35.1, 135.95, 35.03],   // 琵琶湖
    [137.54, 34.82, 137.62, 34.8, 137.62, 34.7, 137.58, 34.69, 137.52, 34.74],                                    // 浜名湖
    [138.05, 36.07, 138.11, 36.06, 138.1, 36.03, 138.05, 36.04],                                                  // 諏訪湖
    [138.705, 35.527, 138.735, 35.527, 138.758, 35.523, 138.782, 35.519, 138.79, 35.512, 138.778, 35.505, 138.755, 35.512, 138.72, 35.519],  // 河口湖
    [138.665, 35.505, 138.705, 35.5, 138.7, 35.49, 138.67, 35.495],                                               // 西湖
    [138.57, 35.475, 138.6, 35.47, 138.595, 35.455, 138.57, 35.46],                                               // 本栖湖
    [138.84, 35.43, 138.9, 35.425, 138.885, 35.4, 138.85, 35.405],                                                // 山中湖
    [139.02, 35.24, 139.03, 35.22, 139.02, 35.19, 139.0, 35.18, 139.008, 35.21]];                                 // 芦ノ湖
  const RIVERS = [
    [137.55, 35.85, 137.2, 35.6, 136.95, 35.42, 136.75, 35.2, 136.7, 35.04],                 // 木曽川
    [138.08, 36.04, 137.95, 35.7, 137.85, 35.3, 137.8, 35.0, 137.82, 34.68],                 // 天竜川
    [138.55, 35.75, 138.45, 35.45, 138.52, 35.27, 138.63, 35.125],                           // 富士川
    [138.15, 35.45, 138.12, 35.1, 138.22, 34.8],                                             // 大井川
    [139.1, 35.62, 139.33, 35.5, 139.37, 35.32],                                             // 相模川
    [139.0, 35.77, 139.4, 35.67, 139.6, 35.6, 139.77, 35.54],                                // 多摩川
    [139.4, 36.0, 139.55, 35.9, 139.7, 35.78, 139.8, 35.64],                                 // 荒川
    [135.905, 34.98, 135.75, 34.88, 135.6, 34.78, 135.42, 34.7],                             // 淀川
    [135.77, 35.06, 135.771, 35.0, 135.76, 34.94],                                           // 鴨川
    [135.68, 35.02, 135.7, 34.95, 135.72, 34.9],                                             // 桂川
    [136.0, 34.38, 135.6, 34.3, 135.15, 34.22],                                              // 紀の川
    [138.95, 34.9, 138.93, 35.0, 138.88, 35.08],                                             // 狩野川
    [139.0, 36.45, 139.4, 36.2, 139.8, 36.02, 140.4, 35.88, 140.87, 35.72]];                 // 利根川
  const ROADS = [
    // 東名高速
    [139.63, 35.63, 139.45, 35.5, 139.35, 35.43, 139.2, 35.38, 138.95, 35.3, 138.86, 35.15, 138.66, 35.16, 138.5, 35.03, 138.38, 34.98,
      138.25, 34.86, 137.98, 34.77, 137.75, 34.75, 137.55, 34.77, 137.38, 34.82, 137.17, 34.95, 137.05, 35.12, 136.93, 35.28],
    // 新東名
    [139.38, 35.43, 139.0, 35.33, 138.8, 35.25, 138.6, 35.2, 138.42, 35.05, 138.25, 34.95, 137.9, 34.86, 137.65, 34.86, 137.45, 34.86, 137.2, 35.03],
    // 名神
    [136.93, 35.28, 136.75, 35.33, 136.6, 35.37, 136.45, 35.35, 136.27, 35.25, 136.08, 35.1, 135.92, 34.98, 135.78, 34.95, 135.65, 34.88,
      135.55, 34.82, 135.42, 34.75],
    // 中央道
    [139.62, 35.68, 139.33, 35.66, 139.15, 35.6, 138.95, 35.6, 138.72, 35.64, 138.56, 35.65, 138.35, 35.78, 138.15, 35.95, 138.08, 36.0,
      137.95, 35.85, 137.9, 35.6, 137.8, 35.48, 137.55, 35.4, 137.35, 35.42, 137.1, 35.35, 136.93, 35.28],
    [138.95, 35.6, 138.85, 35.52, 138.78, 35.5],                                             // 中央道 富士吉田線
    [139.8, 35.65, 140.1, 35.62, 140.4, 35.78],                                              // 東関東道
    [139.62, 35.75, 139.45, 35.9, 139.2, 36.15, 139.0, 36.38],                               // 関越道
    [139.8, 35.8, 139.75, 36.2, 139.88, 36.56],                                              // 東北道
    [136.3, 35.32, 136.2, 35.6, 136.07, 35.66, 136.2, 36.05, 136.62, 36.55, 137.0, 36.7, 137.21, 36.7],   // 北陸道
    [135.42, 34.75, 135.0, 34.75, 134.7, 34.83, 134.0, 34.68],                               // 山陽道
    [135.5, 34.66, 135.8, 34.66, 136.1, 34.76, 136.45, 34.86, 136.65, 34.98, 136.88, 35.1],  // 名阪・東名阪
    [135.5, 34.62, 135.4, 34.42, 135.25, 34.25],                                             // 阪和道
    [139.75, 35.62, 139.66, 35.45, 139.62, 35.33, 139.55, 35.31]];                           // 横浜横須賀道路 → 鎌倉
  // towns: name, lng, lat, zoom from which the label shows
  const TOWNS = [['東京', 139.767, 35.681, 5.2], ['大阪', 135.5, 34.69, 5.2], ['名古屋', 136.906, 35.17, 5.4], ['京都', 135.768, 35.011, 5.6],
    ['横浜', 139.638, 35.444, 6.2], ['神戸', 135.195, 34.69, 6], ['静岡', 138.383, 34.975, 6.2], ['浜松', 137.727, 34.71, 6.4],
    ['奈良', 135.805, 34.685, 6.6], ['甲府', 138.568, 35.662, 6.6], ['金沢', 136.66, 36.56, 6.6], ['新潟', 139.02, 37.92, 6.6],
    ['千葉', 140.12, 35.61, 6.6], ['富山', 137.21, 36.7, 6.8], ['長野', 138.19, 36.65, 6.8], ['さいたま', 139.645, 35.86, 6.8],
    ['岐阜', 136.76, 35.42, 7], ['福井', 136.22, 36.06, 7], ['松本', 137.97, 36.24, 7], ['和歌山', 135.17, 34.23, 7], ['宇都宮', 139.88, 36.56, 7],
    ['津', 136.508, 34.718, 7.2], ['姫路', 134.69, 34.82, 7.2], ['小田原', 139.16, 35.264, 7.2], ['前橋', 139.06, 36.39, 7.2], ['水戸', 140.47, 36.37, 7.2],
    ['鎌倉', 139.55, 35.32, 7.4], ['沼津', 138.86, 35.1, 7.4], ['豊橋', 137.39, 34.77, 7.4], ['大津', 135.868, 35.004, 7.4],
    ['富士吉田', 138.808, 35.487, 7.6], ['八王子', 139.32, 35.66, 7.6], ['四日市', 136.62, 34.965, 7.6], ['岡崎', 137.17, 34.95, 7.8],
    ['横須賀', 139.67, 35.28, 7.8], ['富士', 138.676, 35.161, 7.8], ['伊勢', 136.71, 34.49, 7.8], ['堺', 135.48, 34.57, 7.8], ['敦賀', 136.06, 35.65, 7.8],
    ['諏訪', 138.11, 36.04, 7.8], ['熱海', 139.077, 35.096, 8], ['飯田', 137.82, 35.51, 8], ['舞鶴', 135.39, 35.47, 8], ['彦根', 136.26, 35.27, 8],
    ['相模原', 139.37, 35.57, 8], ['藤沢', 139.49, 35.34, 8.4], ['伊東', 139.1, 34.966, 8.4], ['下田', 138.945, 34.68, 8.4], ['宇治', 135.8, 34.89, 8.4],
    ['箱根', 139.1, 35.23, 8.6], ['河口湖', 138.76, 35.5, 8.8], ['逗子', 139.58, 35.295, 9], ['茅ヶ崎', 139.4, 35.33, 9], ['山中湖', 138.87, 35.41, 9.2]];
  // big faint labels: seas and bays in 藍, regions in 金 ([text, lng, lat, zoom in, zoom out, water?])
  const AREAS = [['日本海', 136.4, 37.6, 4.2, 7.6, 1], ['太平洋', 138.4, 33.4, 4.2, 7.6, 1], ['関東', 139.5, 36.15, 4.8, 7.8], ['中部', 137.6, 36.0, 4.8, 7.8],
    ['近畿', 135.85, 34.25, 4.8, 7.8], ['遠州灘', 137.6, 34.42, 6.4, 9, 1], ['熊野灘', 136.45, 33.75, 6.4, 9, 1], ['駿河湾', 138.6, 34.86, 7, 9.6, 1],
    ['相模湾', 139.35, 35.13, 7.2, 9.8, 1], ['東京湾', 139.86, 35.47, 7.4, 10, 1], ['伊勢湾', 136.74, 34.76, 7, 9.6, 1], ['大阪湾', 135.25, 34.5, 7, 9.6, 1],
    ['琵琶湖', 136.13, 35.32, 7, 9.6, 1], ['若狭湾', 135.7, 35.62, 6.8, 9.2, 1]];
  const FUJI = { lng: 138.7274, lat: 35.3606, name: '富士山' };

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
  function inConvex(p, poly) {
    let area = 0; const n = poly.length; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) { const A = poly[i], B = poly[(i + 1) % n]; if (sgn * ((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) < 0) return false; }
    return true;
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

  /* ================================================================ street-scale generator (one per place) */
  const KIND = {
    '東京':   { coast: 1, core: 3200, outer: 7600, seeds: 44, sp: [62, 92, 96, 140], jit: .75, warp: 55, bld: 2000, seed: 7404 },
    '鎌倉':   { coast: 1, core: 900, outer: 3000, seeds: 14, sp: [58, 84, 130, 210], jit: .9, warp: 55, bld: 1150, seed: 7202 },
    '京都':   { coast: 0, core: 2600, outer: 6200, seeds: 30, sp: [86, 112, 112, 150], jit: .06, warp: 6, bld: 1900, seed: 7303, base: 0, grid: 1 },
    '大阪':   { coast: 1, core: 3000, outer: 7000, seeds: 40, sp: [72, 100, 105, 150], jit: .35, warp: 40, bld: 2000, seed: 7505 },
    '河口湖': { coast: 0, core: 700, outer: 2400, seeds: 11, sp: [62, 88, 170, 280], jit: .6, warp: 45, bld: 820, seed: 7606, rural: 1 },
  };
  // street-scale features in lng/lat: green (parks, shrine woods, hills), lakes, rivers (width m), labels (first = the place)
  const LOCAL = {
    '東京': {
      parks: [[139.6895, 35.6745, 139.7005, 35.6725, 139.7, 35.666, 139.6905, 35.6665], [139.655, 35.6655, 139.66, 35.6655, 139.66, 35.662, 139.655, 35.662],
        [139.6895, 35.6745, 139.6985, 35.684, 139.703, 35.678, 139.7005, 35.6725]],
      rivers: [[[139.6855, 35.6505, 139.69, 35.646, 139.696, 35.641, 139.703, 35.634, 139.712, 35.628], 18]],
      labels: [['下北沢', 139.668, 35.6613], ['代沢', 139.6725, 35.6555], ['北沢', 139.6655, 35.6668], ['池ノ上', 139.6735, 35.6603], ['東北沢', 139.6726, 35.6669],
        ['代々木上原', 139.6797, 35.6691], ['世田谷代田', 139.6615, 35.6584], ['三軒茶屋', 139.6703, 35.6437], ['羽根木公園', 139.6575, 35.6638], ['代々木公園', 139.6952, 35.6705]] },
    '鎌倉': {
      parks: [[139.552, 35.329, 139.561, 35.3295, 139.5605, 35.3235, 139.553, 35.3235], [139.538, 35.33, 139.548, 35.331, 139.547, 35.324, 139.539, 35.323],
        [139.528, 35.322, 139.537, 35.323, 139.538, 35.314, 139.53, 35.312], [139.56, 35.338, 139.58, 35.34, 139.578, 35.326, 139.562, 35.327],
        [139.514, 35.312, 139.526, 35.314, 139.527, 35.304, 139.517, 35.305]],
      rivers: [[[139.5525, 35.332, 139.551, 35.322, 139.548, 35.313, 139.5465, 35.3075], 14]],
      labels: [['由比ヶ浜', 139.5395, 35.3088], ['長谷', 139.5332, 35.3118], ['材木座', 139.5535, 35.3085], ['鎌倉駅', 139.5505, 35.319], ['鶴岡八幡宮', 139.5565, 35.3258],
        ['鎌倉大仏', 139.5357, 35.3167], ['稲村ヶ崎', 139.523, 35.3022], ['源氏山', 139.5435, 35.3275]] },
    '京都': {
      parks: [[135.7792, 35.0055, 135.7845, 35.0058, 135.7845, 35.0015, 135.7795, 35.0012],
        [135.785, 35.025, 135.8, 35.025, 135.8, 34.985, 135.789, 34.988, 135.786, 35.0], [135.7585, 35.0285, 135.7655, 35.0285, 135.7655, 35.0205, 135.7585, 35.0205]],
      lakes: [[135.905, 34.98, 135.87, 35.02, 135.88, 35.08, 135.93, 35.13, 135.98, 35.22, 136.05, 35.2, 135.98, 35.1, 135.95, 35.03]],
      rivers: [[[135.773, 35.06, 135.772, 35.04, 135.7715, 35.02, 135.7712, 35.0037, 135.7695, 34.99, 135.767, 34.975, 135.764, 34.96], 55],
        [[135.79, 35.015, 135.783, 35.011, 135.776, 35.0065, 135.7725, 35.0045], 8]],
      labels: [['祇園', 135.7788, 35.0037], ['八坂神社', 135.7797, 35.0052], ['鴨川', 135.7712, 35.0115], ['四条河原町', 135.7672, 35.0035], ['円山公園', 135.7832, 35.0022],
        ['清水寺', 135.785, 34.9949], ['先斗町', 135.7707, 35.0068], ['京都御所', 135.762, 35.0245]] },
    '大阪': {
      parks: [[135.4905, 34.6765, 135.4945, 34.6765, 135.4945, 34.6735, 135.4905, 34.6735]],
      rivers: [[[135.4895, 34.69, 135.484, 34.679, 135.48, 34.671, 135.4785, 34.662, 135.4755, 34.65, 135.47, 34.638, 135.462, 34.628], 120],
        [[135.505, 34.6685, 135.495, 34.6688, 135.486, 34.6705, 135.4805, 34.671], 50],
        [[135.4785, 34.666, 135.47, 34.66, 135.462, 34.652, 135.455, 34.64], 90],
        [[135.487, 34.688, 135.475, 34.683, 135.46, 34.677, 135.445, 34.668], 110]],
      labels: [['京セラドーム', 135.4761, 34.6694], ['九条', 135.4735, 34.6765], ['大正', 135.4725, 34.6595], ['弁天町', 135.4615, 34.6695], ['道頓堀', 135.5015, 34.6688],
        ['難波', 135.5005, 34.6645], ['西長堀', 135.4865, 34.6745], ['靱公園', 135.4925, 34.6775]] },
    '河口湖': {
      parks: [[138.73, 35.545, 138.76, 35.548, 138.765, 35.535, 138.735, 35.532], [138.79, 35.53, 138.81, 35.535, 138.81, 35.52, 138.795, 35.52]],
      lakes: [[138.705, 35.527, 138.712, 35.5295, 138.72, 35.5302, 138.728, 35.529, 138.735, 35.5272, 138.742, 35.5245, 138.75, 35.5228, 138.758, 35.5232,
        138.766, 35.5238, 138.772, 35.5232, 138.778, 35.5212, 138.784, 35.5185, 138.789, 35.5148, 138.787, 35.5105, 138.781, 35.5065, 138.775, 35.5058,
        138.768, 35.5082, 138.762, 35.5112, 138.755, 35.5125, 138.747, 35.5132, 138.74, 35.5148, 138.732, 35.517, 138.722, 35.5195, 138.712, 35.5222],
        [138.665, 35.505, 138.705, 35.5, 138.7, 35.49, 138.67, 35.495]],
      labels: [['河口湖', 138.7518, 35.517], ['河口湖大橋', 138.7665, 35.5185], ['大石', 138.735, 35.5335], ['船津', 138.772, 35.5005], ['河口湖駅', 138.7555, 35.4985],
        ['うぶや', 138.7385, 35.5228], ['富士山方面', 138.752, 35.488]] },
  };

  // our coast data covers central Honshu, Shikoku and Kyushu; outside this box the map is "world mode"
  const JP_BOX = [132.1, 30.8, 142.6, 40.5];             // lng0, lat0, lng1, lat1: our drawing wins inside it
  const inOurs = (p) => (p.lat > 30.9 && p.lat < 40.5 && p.lng > 132.1 && p.lng < 142.6) ||
    (p.lat > 31 && p.lat < 34 && p.lng > 129.6 && p.lng < 132.1);       // + Kyushu
  function nearCoast(p) {
    if (!inOurs(p)) return false;
    const near = (f) => { for (let i = 0; i < f.length; i += 2) if (Math.abs(f[i] - p.lng) < 0.12 && Math.abs(f[i + 1] - p.lat) < 0.12) return true; return false; };
    return near(LAND.slice(0, LAND.length - 4)) || ISLES.some(near);
  }
  // our hand-made streets and names belong to the example's own spots: a customer's 東京 elsewhere gets a generic town
  function ownOf(place) {
    const loc = LOCAL[place.name], l0 = loc && loc.labels && loc.labels[0];
    return l0 && gcKm(place, { lng: l0[1], lat: l0[2] }) < 3 ? place.name : null;
  }
  function genericKind(place) {
    let seed = 7900; for (const ch of String(place.name || '')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    return { coast: nearCoast(place) ? 1 : 0, core: 1200, outer: 3000, seeds: 16, sp: [80, 110, 120, 170], jit: .6, warp: 50, bld: 1200, seed: 7900 + (seed % 9973) };
  }
  function buildCity(place) {
    const own = ownOf(place);
    const cfg = (own && KIND[own]) || genericKind(place);
    const loc = (own && LOCAL[own]) || {};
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
        water.moveTo(out[0][0], out[0][1]); for (let i = 1; i < out.length; i++) water.lineTo(out[i][0], out[i][1]); water.closePath();
        rings.push(out);
      });
      // the place itself must be on land: a point that our coarse coast puts in the sea (a bay-side centre, a pier)
      // gets a town without water rather than a screen of open sea
      const onLand = rings.some((pl) => { let inside = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { if ((pl[i][1] > 0) !== (pl[j][1] > 0) && 0 < (pl[j][0] - pl[i][0]) * (0 - pl[i][1]) / (pl[j][1] - pl[i][1]) + pl[i][0]) inside = !inside; } return inside; });
      if (!onLand) { water = new Path2D(); coastLines = []; coastOn = false; }
    }
    (loc.lakes || []).forEach((f) => { const p = flat2(f); water.moveTo(p[0][0], p[0][1]); p.slice(1).forEach((q) => water.lineTo(q[0], q[1])); water.closePath(); });
    city.water = water; city.hasWater = !!(coastOn || loc.lakes); city.coast = coastOn;
    city.rivers = (loc.rivers || []).map(([f, w]) => { const p = new Path2D(); const q = flat2(f); p.moveTo(q[0][0], q[0][1]); q.slice(1).forEach((r) => p.lineTo(r[0], r[1])); return { p, w }; });

    /* ---- districts: Voronoi cells, each a slightly rotated, curved street grid ---- */
    const seeds = [];
    for (let i = 0; i < cfg.seeds; i++) {
      const r = cfg.outer * Math.pow(rng(), .72), a = rng() * Math.PI * 2;
      seeds.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * .95]);
    }
    seeds.push([0, 0]);
    const B = cfg.outer * 1.25, BOX = [[-B, -B], [B, -B], [B, B], [-B, B]];
    const base = cfg.base != null ? (rng(), cfg.base) : rng() * Math.PI;   // 京都: the north-south grid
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
      let sp = cfg.sp[0] + (cfg.sp[2] - cfg.sp[0]) * k + rng() * (cfg.sp[1] - cfg.sp[0]);
      let sp2 = sp * (1.15 + rng() * .55);
      let th = base + (rng() - .5) * cfg.jit * 1.6 + Math.sin(s[0] / 2600) * cfg.jit * .4;
      if (cfg.grid) { sp = cfg.sp[0]; sp2 = cfg.sp[0] * 1.08; th = base; }   // 京都: one city-wide 碁盤の目 grid
      const c = Math.cos(th), sn = Math.sin(th);
      const toW = (u, v) => [u * c - v * sn, u * sn + v * c];
      const loc2 = cell.map((p) => [p[0] * c + p[1] * sn, -p[0] * sn + p[1] * c]);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      loc2.forEach((p) => { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); });
      let pu = rng() * sp2, pv = rng() * sp;
      if (cfg.grid) { pu = 0; pv = 0; }
      const drop = cfg.rural ? .25 : .05 + k * .12;
      const us = [], vs = [];
      for (let u = Math.floor((u0 - pu) / sp2) * sp2 + pu; u <= u1; u += sp2) us.push(u);
      for (let v = Math.floor((v0 - pv) / sp) * sp + pv; v <= v1; v += sp) vs.push(v);
      vs.forEach((v) => { if (rng() < drop) return; const seg = clipSeg([u0 - 10, v], [u1 + 10, v], loc2); if (seg) addLine(minor, toW(seg[0][0], seg[0][1]), toW(seg[1][0], seg[1][1])); });
      us.forEach((u) => { if (rng() < drop) return; const seg = clipSeg([u, v0 - 10], [u, v1 + 10], loc2); if (seg) addLine(minor, toW(seg[0][0], seg[0][1]), toW(seg[1][0], seg[1][1])); });
      // avenues on the district borders
      if (dist < cfg.outer * 1.05 && !cfg.grid) for (let i = 0; i < cell.length; i++) {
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
    if (cfg.grid) {                                                          // the 条 avenues (east-west) and the north-south streets
      const ext = cfg.outer * 1.6, su = cfg.sp[0] * 1.08 * 6, sv = cfg.sp[0] * 5;
      for (let u = -Math.ceil(ext / su) * su; u <= ext; u += su) addLine(major, [u, -ext], [u, ext], 80);
      for (let v = -Math.ceil(ext / sv) * sv; v <= ext; v += sv) addLine(major, [-ext, v], [ext, v], 80);
    } else for (let i = 0; i < (cfg.rural ? 3 : 5); i++) {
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
  // 墨 land, 藍 night water, 金 expressways and town names, 朱 route (the story accent)
  const COL = { land: '#17130F', water: '#0E1B2D', park: '#16201A', bld: '#29221B', minor: '#3A3229', major: '#5A4E3E', hwy: '#9A7E48',
    river: '#16304C', coast: 'rgba(201,162,74,.28)', label: 'rgba(236,224,200,', town: 'rgba(222,196,140,', sea: 'rgba(134,170,214,' };
  const F_MIN = '"Shippori Mincho B1", "Zen Old Mincho", serif', F_GO = '"Zen Kaku Gothic New", system-ui, sans-serif';
  const LABEL_TEXT = TOWNS.map((t) => t[0]).join('') + AREAS.map((t) => t[0]).join('') + FUJI.name +
    Object.keys(LOCAL).map((k) => LOCAL[k].labels.map((l) => l[0]).join('')).join('');
  // 青海波 tile (screen pixels), painted faintly over open water
  function seigaihaTile(dpr) {
    const w = 30, h = 15, c = document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const scale = (x, y) => {
      g.fillStyle = COL.water; g.beginPath(); g.arc(x, y, w / 2, Math.PI, 0); g.fill();
      g.strokeStyle = 'rgba(120,160,212,.16)'; g.lineWidth = .9;
      [.92, .7, .48, .26].forEach((k) => { g.beginPath(); g.arc(x, y, w / 2 * k, Math.PI, 0); g.stroke(); });
    };
    for (let k = -2; k <= 4; k++) (k % 2 === 0 ? [0, w] : [w / 2]).forEach((x) => scale(x, k * h / 2));   // lower rows overlap upper ones
    return { c, w, h };
  }
  function createMap(canvas, places, ctx) {
    const g = canvas.getContext('2d');
    const country = { land: new Path2D(), lakes: new Path2D(), rivers: new Path2D(), roads: new Path2D() };
    const C = (lng, lat) => [wx(lng) - OX, wy(lat) - OY];
    const addPoly = (path, f, close) => { for (let i = 0; i < f.length; i += 2) { const p = C(f[i], f[i + 1]); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); } if (close) path.closePath(); };
    addPoly(country.land, LAND, true); ISLES.forEach((f) => addPoly(country.land, f, true));
    LAKES.forEach((f) => addPoly(country.lakes, f, true));
    RIVERS.forEach((f) => addPoly(country.rivers, f, false));
    ROADS.forEach((f) => addPoly(country.roads, f, false));
    // the rest of the world: simplified outline (lazy: world.js may still be loading); our drawing wins inside
    // JP_BOX (the world's land is not painted there, so our finer coast is the only one)
    const clamp85 = (lat) => clamp(lat, -85, 85);
    let world = null;
    const worldOf = () => {
      if (world || !window.LCWorld) return world;
      const W = window.LCWorld, land = new Path2D(), lakes = new Path2D(), outside = new Path2D();
      const add = (path, f) => { for (let i = 0; i < f.length; i += 2) { const p = C(f[i], clamp85(f[i + 1])); if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); } path.closePath(); };
      W.polys.forEach((f) => add(land, f));
      (W.lakes || []).forEach((f) => add(lakes, f));
      // clip region "everything but our box" (even-odd): a frame three worlds wide with the box as its hole
      outside.rect(-OX - TILE, -OY - TILE, TILE * 3, TILE * 3);
      const b0 = C(JP_BOX[0], JP_BOX[3]), b1 = C(JP_BOX[2], JP_BOX[1]);
      outside.rect(b0[0], b0[1], b1[0] - b0[0], b1[1] - b0[1]);
      world = { land, lakes, outside };
      return world;
    };
    // stops: longitudes unwrapped from one stop to the next, so a 東京 -> ロサンゼルス leg crosses the Pacific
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
    const fuji = { X: wx(FUJI.lng), Y: wy(FUJI.lat) };
    const M = { W: 390, H: 844, dpr: 1, fx: 150, fy: 433, cam: { X: stops[0].X, Y: stops[0].Y, z: 15.6 }, dirty: true, onDraw: null, pat: null };
    M.resize = (W, H, fx, fy) => {
      M.W = W; M.H = H; M.fx = fx; M.fy = fy; M.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * M.dpr); canvas.height = Math.round(H * M.dpr); M.dirty = true;
      const t = seigaihaTile(M.dpr); M.tile = t; M.pat = g.createPattern(t.c, 'repeat');
    };
    M.screen = (X, Y, cam) => { const s = Math.pow(2, (cam || M.cam).z), c = cam || M.cam; return [(X - c.X) * s + M.fx, (Y - c.Y) * s + M.fy]; };
    const lw = (z, stops2) => { for (let i = 0; i < stops2.length - 1; i++) { const a = stops2[i], b = stops2[i + 1]; if (z <= a[0]) return a[1]; if (z <= b[0]) return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return stops2[stops2.length - 1][1]; };
    // waves: fill the screen with the seigaiha pattern, anchored to the map so it travels with it
    const waves = (alpha) => {
      if (!M.pat || alpha < .01) return;
      const { W, H, dpr, cam } = M, s = Math.pow(2, cam.z);
      const ax = ((OX - cam.X) * s + M.fx) % M.tile.w, ay = ((OY - cam.Y) * s + M.fy) % M.tile.h;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (M.pat.setTransform && window.DOMMatrix) M.pat.setTransform(new DOMMatrix([1 / dpr, 0, 0, 1 / dpr, ax, ay]));
      g.globalAlpha = alpha; g.fillStyle = M.pat; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    };
    M.draw = () => {
      const { W, H, dpr, cam } = M, z = cam.z, s = Math.pow(2, z);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wd = worldOf();
      g.globalAlpha = 1; g.fillStyle = M.world && !wd ? COL.land : COL.water; g.fillRect(0, 0, W, H);   // no outline yet: all land
      if (!M.world || wd) waves(1);
      // country layer (world units around O)
      const tx = (OX - cam.X) * s + M.fx, ty = (OY - cam.Y) * s + M.fy;
      if (wd) {
        // world outline outside our box, with copies one world to each side when the camera is near the date line
        g.save();
        g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty); g.clip(wd.outside, 'evenodd');
        for (let k = -1; k <= 1; k++) {
          const ox = tx + k * TILE * s;
          if (ox + (TILE - OX) * s < 0 || ox - OX * s > W) continue;
          g.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * ty);
          g.fillStyle = COL.land; g.fill(wd.land);
          if (z < 11) { g.strokeStyle = COL.coast; g.lineJoin = 'round'; g.lineWidth = 1 / s; g.globalAlpha = 1 - smooth(9.5, 11, z); g.stroke(wd.land); g.globalAlpha = 1; }
          g.fillStyle = COL.water; g.fill(wd.lakes);
        }
        g.restore();
      }
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
      g.fillStyle = COL.land; g.fill(country.land);
      if (z < 11) { g.strokeStyle = COL.coast; g.lineJoin = 'round'; g.lineWidth = 1 / s; g.globalAlpha = 1 - smooth(9.5, 11, z); g.stroke(country.land); g.globalAlpha = 1; }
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
          rg.addColorStop(0, COL.land); rg.addColorStop(1, 'rgba(23,19,15,0)');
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
        if (c.hasWater) {
          g.fillStyle = COL.water; g.fill(c.water, 'evenodd');
          if (c.coast) { g.save(); g.clip(c.water, 'evenodd'); waves(a); g.restore(); g.setTransform(dpr * ppm, 0, 0, dpr * ppm, dpr * sx, dpr * sy); }
        }
        g.globalAlpha = 1;
      });
      // expressways
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = COL.hwy; g.globalAlpha = .5 + .4 * smooth(6, 10, z);
      g.lineWidth = lw(z, [[4, .5], [6, .8], [8, 1.1], [11, 1.8], [13, 3], [15, 7], [16, 11], [17, 18]]) / s; g.stroke(country.roads);
      g.globalAlpha = 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fsz = M.fs || 3.9;
      // 富士山: a small snow-capped cone in gold line, with its name
      const fa = smooth(5.4, 6, z) * (1 - smooth(11.2, 12.2, z));
      if (fa > .02) {
        const p = M.screen(fuji.X, fuji.Y), r = fsz * (2.2 + .25 * clamp(z - 6, 0, 4));
        g.globalAlpha = fa; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(p[0] - r * 1.5, p[1] + r * .55); g.lineTo(p[0] - r * .32, p[1] - r * .7); g.lineTo(p[0] + r * .32, p[1] - r * .7); g.lineTo(p[0] + r * 1.5, p[1] + r * .55); g.closePath();
        g.fillStyle = 'rgba(29,78,126,.55)'; g.fill(); g.strokeStyle = 'rgba(214,184,120,.85)'; g.lineWidth = 1.1; g.stroke();
        g.beginPath(); g.moveTo(p[0] - r * .32, p[1] - r * .7); g.lineTo(p[0] + r * .32, p[1] - r * .7); g.lineTo(p[0] + r * .66, p[1] - r * .25);
        g.lineTo(p[0] + r * .4, p[1] - r * .33); g.lineTo(p[0] + r * .2, p[1] - r * .16); g.lineTo(p[0], p[1] - r * .34); g.lineTo(p[0] - r * .22, p[1] - r * .14);
        g.lineTo(p[0] - r * .42, p[1] - r * .32); g.lineTo(p[0] - r * .66, p[1] - r * .25); g.closePath();
        g.fillStyle = 'rgba(243,236,223,.92)'; g.fill();
        g.font = '700 ' + (2.6 * fsz).toFixed(1) + 'px ' + F_MIN; g.letterSpacing = (0.2 * fsz).toFixed(1) + 'px';
        g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = COL.town + '0.9)'; g.fillText(FUJI.name, p[0], p[1] + r * .8);
        g.globalAlpha = 1;
      }
      // the route: dashed vermilion, in screen space
      // (clipped to the screen first: at street zoom a long leg is millions of pixels long and dashing all of it
      //  stalls the frame; each visible piece keeps its dash phase from the start of the route)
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
      g.strokeStyle = 'rgba(8,10,16,.6)'; g.lineWidth = 4.2; g.setLineDash([]); g.stroke();
      g.strokeStyle = M.acc || '#E5533D'; g.lineWidth = 2; g.setLineDash([7, 5.5]);
      pieces.forEach((pc) => { g.beginPath(); g.moveTo(pc[0][0], pc[0][1]); g.lineTo(pc[1][0], pc[1][1]); g.lineDashOffset = pc[2]; g.stroke(); });
      g.setLineDash([]); g.lineDashOffset = 0;
      // labels: seas and regions, towns (country scale) and neighbourhoods (street scale)
      g.textAlign = 'center'; g.textBaseline = 'middle';
      // our places by name at country / world scale: each label tries right, left, above, below of its dot and
      // is dropped if it would cover another (the current stop has the polaroid instead)
      const taken = [];
      const hit = (b, self) => taken.some((o) => o[4] !== self && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      const placeAl = 1 - smooth(10.2, 11.2, z);
      if (placeAl > .02 && stops.length > 1) {
        g.font = '700 ' + (2.75 * fsz).toFixed(1) + 'px ' + F_GO; g.letterSpacing = (0.06 * fsz).toFixed(1) + 'px';
        const seen = {};
        stops.forEach((t, i) => {                                  // dots, and the seal pin (bigger) on the current stop
          const p = M.screen(t.X, t.Y), r = i === (M.cur < 0 ? 0 : M.cur) ? 4.4 * fsz : 1.8 * fsz;
          taken.push([p[0] - r, p[1] - r * 1.2, p[0] + r, p[1] + r, i]);
        });
        stops.forEach((t, i) => {
          const name = String(t.p.name || ''); if (i === M.cur || !name || seen[name]) return; seen[name] = 1;
          const p = M.screen(t.X, t.Y); if (p[0] < -40 || p[0] > W + 40 || p[1] < -20 || p[1] > H + 20) return;
          const txt = [...name].length > 14 ? [...name].slice(0, 13).join('') + '…' : name, w = g.measureText(txt).width, h = 3.3 * fsz, gap = (i === (M.cur < 0 ? 0 : M.cur) ? 4.6 : 2.2) * fsz;
          const cand = [[p[0] + gap, p[1] - h / 2], [p[0] - gap - w, p[1] - h / 2], [p[0] - w / 2, p[1] - gap - h], [p[0] - w / 2, p[1] + gap]];
          for (const c of cand) {
            const b = [c[0] - 2, c[1] - 1, c[0] + w + 2, c[1] + h + 1];
            if (b[0] < 4 || b[2] > W - 4 || hit(b, i)) continue;
            taken.push(b);
            g.globalAlpha = placeAl * .95; g.textAlign = 'left';
            g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(14,11,8,.88)'; g.strokeText(txt, c[0], c[1] + h / 2);
            g.fillStyle = 'rgba(243,236,223,1)'; g.fillText(txt, c[0], c[1] + h / 2);
            break;
          }
        });
        g.textAlign = 'center'; g.globalAlpha = 1;
      }
      const free = (b) => { if (!taken.length) return true; if (hit(b, -1)) return false; taken.push(b); return true; };   // never on top of our places' names
      if (z < 10) AREAS.forEach(([t, lng, lat, z0, z1, wtr]) => {
        const al = smooth(z0, z0 + .6, z) * (1 - smooth(z1 - .6, z1, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat));
        const big = t.length <= 2 || t === '日本海' || t === '太平洋';
        g.font = '600 ' + ((big ? 3.3 : 2.6) * fsz).toFixed(1) + 'px ' + F_MIN; g.letterSpacing = ((big ? 1.3 : .7) * fsz).toFixed(1) + 'px';
        const hw = g.measureText(t).width / 2, hh = (big ? 1.8 : 1.4) * fsz;
        if (!free([p[0] - hw, p[1] - hh, p[0] + hw, p[1] + hh])) return;
        g.globalAlpha = al * (wtr ? .7 : .42);
        g.fillStyle = wtr ? COL.sea + '0.9)' : COL.label + '0.8)'; g.fillText(t, p[0], p[1]);
      });
      g.letterSpacing = '0px';
      if (z < 11.6) TOWNS.forEach(([t, lng, lat, z0]) => {
        const al = smooth(z0, z0 + .5, z) * (1 - smooth(10.6, 11.6, z)); if (al < .02) return;
        const p = M.screen(wx(lng), wy(lat)); if (p[0] < -60 || p[0] > W + 60 || p[1] < -20 || p[1] > H + 20) return;
        g.font = '700 ' + (2.75 * fsz).toFixed(1) + 'px ' + F_GO; g.letterSpacing = (0.08 * fsz).toFixed(1) + 'px';
        if (!free([p[0] - fsz, p[1] - 1.6 * fsz, p[0] + 1.6 * fsz + g.measureText(t).width, p[1] + 1.6 * fsz])) return;
        g.globalAlpha = al; g.fillStyle = COL.town + '0.9)'; g.beginPath(); g.arc(p[0], p[1], .55 * fsz, 0, 6.283); g.fill();
        g.textAlign = 'left';
        g.fillStyle = COL.town + '0.88)'; g.fillText(t, p[0] + 1.6 * fsz, p[1]); g.textAlign = 'center';
      });
      if (z > 12.4) cities.forEach((c, ci) => {
        if (!c) return;
        const sx = (c.X0 + stops[ci].dX - cam.X) * s + M.fx, sy = (c.Y0 - cam.Y) * s + M.fy, ppm = s / c.mpu;
        c.labels.forEach((l) => {
          const al = smooth(12.4, 13.4, z) * (l.main ? 1 : 1 - smooth(16.6, 17.4, z)); if (al < .02) return;
          const x = sx + l.p[0] * ppm, y = sy + l.p[1] * ppm + (l.main ? 7.6 * fsz : 0); if (x < -80 || x > W + 80 || y < -20 || y > H + 20) return;
          g.globalAlpha = al * (l.main ? .7 : .5);
          g.font = (l.main ? '800 ' : '600 ') + ((l.main ? 3.1 : 2.5) * fsz).toFixed(1) + 'px ' + (l.main ? F_MIN : F_GO);
          g.letterSpacing = ((l.main ? .45 : .2) * fsz).toFixed(1) + 'px';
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
    M.world = places.some((p) => !inOurs(p));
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
  const ZOOM = 15.75;

  LCStories.define('s19', {
    title: '地図でたどる、ふたりの旅',
    duration: 0,
    kitTone: 'black',
    html(d) {
      const places = (d.places || []).slice(0, MAX_PLACES);
      let a = (d.couple && d.couple.a) || 'ゆい', b = (d.couple && d.couple.b) || 'はると';
      if (a.length + b.length > 14) { a = a.split(/\s+/)[0]; b = b.split(/\s+/)[0]; }   // long names: first names on the pass
      const brand = a.length + b.length > 9 ? `${a} & ${b}` : COPY.pass(a, b);           // still long: without 「搭乗券 ·」
      return `
      <div class="k-scene tone-black s19" data-nonav>
        <div class="s19-mapwrap"><canvas class="s19-map" aria-hidden="true"></canvas></div>
        <div class="s19-marks" aria-hidden="true">
          ${places.map((p, i) => `<span class="s19-dot" data-i="${i}"></span>`).join('')}
          <div class="s19-pin"><span class="s19-pulse"></span><span class="s19-ink"></span><span class="s19-heart"><span class="s19-seal"><b>${esc(((!d.custom && COPY.stops[(places[0] || {}).name]) || {}).seal || [...String((places[0] || {}).name || '')][0] || '')}</b></span></span></div>
          <figure class="s19-pol"><div class="s19-card"><div class="s19-pol__ph"><img alt="" decoding="async"></div><figcaption><b></b><i></i></figcaption></div></figure>
        </div>
        <div class="s19-topfade"></div>
        <header class="s19-head">
          <p class="k-kicker s19-kick">${esc(COPY.kicker(places.length))}</p>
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
      const acc = getComputedStyle(el.querySelector('.s19')).getPropertyValue('--acc').trim() || '#E5533D';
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
      const fmtDate = (s) => { const [y, m, dd] = (s || '').split('-').map(Number); return y ? y + '年' + m + '月' + dd + '日' : ''; };
      const shortDate = (s) => { const [y, m, dd] = (s || '').split('-').map(Number); return y ? y + '.' + m + '.' + dd : ''; };
      const sealB = pin.querySelector('.s19-seal b');
      const passHTML = (i) => {
        const p = places[i], c = stopOf(p);
        return `<p class="s19-pt">${esc(c.title || p.title || p.name)}</p>
          <div class="s19-facts"><div><p class="s19-fl">${esc(COPY.where)}</p><p class="s19-fv">${esc(c.where || (p.spot ? p.name + '・' + p.spot : (p.uf && p.uf !== p.name ? p.uf + '・' + p.name : p.name)))}</p></div>
          <div><p class="s19-fl">${esc(COPY.when)}</p><p class="s19-fv">${esc(fmtDate(p.date))}</p></div></div>
          <p class="s19-note">${window.LCKit && LCKit.jaWrap ? LCKit.jaWrap(p.note || '') : esc(p.note || '')}</p>`;
      };
      const polaroid = (i) => {
        const p = places[i], c = stopOf(p);
        const src = c.photo ? PH + c.photo : (p.src || '');
        if (src) polImg.src = src; else polImg.removeAttribute('src');
        polImg.style.objectPosition = c.focus || p.focus || '50% 40%';
        polImg.alt = d.custom ? (p.alt || '') : '';
        pol.querySelector('b').textContent = c.pol || p.spot || p.name;
        pol.querySelector('i').textContent = shortDate(p.date);
        if (sealB) sealB.textContent = c.seal || [...String(p.name || '')][0] || '';
      };
      const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };
      const sealBox = pin.querySelector('.s19-seal'), inkRing = pin.querySelector('.s19-ink');
      const press = () => { if (reduced) return; restart(sealBox, 'is-press'); restart(inkRing, 'is-on'); };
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
            if (k >= 1) { ctx.clear(id); fly = null; M.cam = target; M.cur = 0; M.dirty = true; restart(pol, 'is-pop'); press(); ctx.sfx('photo', { gain: 0.7 }); }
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
        if (sealB) { const c = stopOf(places[to]); sealB.textContent = c.seal || [...String(places[to].name || '')][0] || ''; }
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
          polaroid(to); pol.classList.remove('is-gone'); restart(pol, 'is-pop'); press();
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
      // tap micro-interactions: an ink ripple from the finger on the pass buttons, the seal can be pressed
      const ripple = (btn, e) => {
        if (reduced) return;
        const r = btn.getBoundingClientRect(), k = btn.offsetWidth ? r.width / btn.offsetWidth : 1;
        const sp = document.createElement('span'); sp.className = 's19-ripple';
        sp.style.left = ((e.clientX - r.left) / k).toFixed(1) + 'px'; sp.style.top = ((e.clientY - r.top) / k).toFixed(1) + 'px';
        btn.appendChild(sp); sp.addEventListener('animationend', () => sp.remove());
      };
      [btnNext, btnBack].forEach((b) => b.addEventListener('pointerdown', (e) => ripple(b, e)));
      const seal = pin.querySelector('.s19-heart');
      seal.addEventListener('click', () => {
        if (fly) return;
        press(); ctx.sfx('stamp', { gain: 0.45, rate: 1.2 });
        restart(pol, 'is-pop');
      });
      btnNext.addEventListener('click', () => { if (idx === N - 1) { ctx.done(); return; } go(idx + 1); });
      btnBack.addEventListener('click', () => go(idx - 1));
      // fonts change the canvas labels: the japanese faces load lazily by unicode-range, so ask for our glyphs, redraw when in
      if (document.fonts && document.fonts.load) {
        Promise.all(['700 12px "Zen Kaku Gothic New"', '600 12px "Zen Kaku Gothic New"', '600 12px "Shippori Mincho B1"', '700 12px "Shippori Mincho B1"', '800 12px "Shippori Mincho B1"']
          .map((f) => document.fonts.load(f, LABEL_TEXT + places.map((p) => p.name).join("")).catch(() => null))).then(() => { M.dirty = true; });
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { M.dirty = true; });
    },
  });
})();
