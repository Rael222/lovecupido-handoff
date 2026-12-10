/* Love Cupido · gift builder · motor de dados derivados (funções puras, sem DOM) — edição japonesa
   Nomes em japonês: lua (新月…有明月 + kana), estações 春夏秋冬 (meteorológicas, invertidas no hemisfério sul),
   二十四節気 pela longitude real do Sol (sekki), 結婚記念日 (紙婚式…), contadores 3年8か月21日.
   Tudo o que dá para calcular a partir do "dia 1" (data + hora + cidade) sem perguntar nada ao cliente.

   Astronomia (Jean Meeus, "Astronomical Algorithms", 2ª ed.):
   - posição da Lua: cap. 47 (termos principais das tabelas 47.A/47.B, erro < 0,01°)
   - posição do Sol: cap. 25 (baixa precisão, erro ~0,01°)
   - fração iluminada / ângulo de fase: cap. 48
   - instantes das fases (nova, quartos, cheia): cap. 49 (com as 14 correções planetárias)
   - equinócios e solstícios: cap. 27 (tabela B + 24 termos periódicos)
   - tempo sidéreo: cap. 12
   - ΔT (TD − UT): polinômios de Espenak & Meeus (NASA, 2006)
   Fusos: IANA via Intl.DateTimeFormat (funciona no navegador e no Node com ICU completo).

   Uso: window.LCGiftDerive (navegador) ou require('./derive.js') (Node). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LCGiftDerive = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DAY = 864e5;
  const RAD = Math.PI / 180;
  const SYNODIC = 29.530588861;
  const J2000 = 2451545.0;
  const AU_KM = 149597870.7;

  // edição japonesa: meses, dias da semana, nomes da lua, estações, 二十四節気 e 結婚記念日 em japonês
  const MESES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const WAFU = ['睦月', '如月', '弥生', '卯月', '皐月', '水無月', '文月', '葉月', '長月', '神無月', '霜月', '師走'];   // 和風月名
  const DIAS = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  const DIAS_CURTOS = ['日', '月', '火', '水', '木', '金', '土'];
  // mesma ordem de js/stories/data.js (MOON_NAMES) e js/stories/s07.js: índice = round(p * 8) % 8
  const MOON_NAMES = ['新月', '三日月', '上弦の月', '十三夜', '満月', '寝待月', '下弦の月', '有明月'];
  const MOON_KANA = ['しんげつ', 'みかづき', 'じょうげんのつき', 'じゅうさんや', 'まんげつ', 'ねまちづき', 'かげんのつき', 'ありあけづき'];

  /* 結婚記念日 (nomes japoneses mais comuns; a tradição tem variantes, usamos a forma mais difundida).
     BODAS[n] = nome, BODAS_KANJI[n] = um caractere para o selo/ornamento. */
  const BODAS = [null, '紙婚式', '綿婚式', '革婚式', '花婚式', '木婚式', '鉄婚式', '銅婚式', '青銅婚式', '陶器婚式', '錫婚式',
    '鋼鉄婚式', '絹婚式', 'レース婚式', '象牙婚式', '水晶婚式', null, null, null, null, '磁器婚式',
    null, null, null, null, '銀婚式', null, null, null, null, '真珠婚式',
    null, null, null, null, '珊瑚婚式', null, null, null, null, 'ルビー婚式',
    null, null, null, null, 'サファイア婚式', null, null, null, null, '金婚式',
    null, null, null, null, 'エメラルド婚式', null, null, null, null, 'ダイヤモンド婚式'];
  const BODAS_KANJI = [null, '紙', '綿', '革', '花', '木', '鉄', '銅', '青', '陶', '錫', '鋼', '絹', '糸', '象', '晶', null, null, null, null, '磁',
    null, null, null, null, '銀', null, null, null, null, '珠', null, null, null, null, '珊', null, null, null, null, '紅',
    null, null, null, null, '碧', null, null, null, null, '金', null, null, null, null, '翠', null, null, null, null, '剛'];

  /* 二十四節気: cada um começa quando a longitude eclíptica aparente do Sol atinge um múltiplo de 15° (0° = 春分).
     [nome, kana], índice = floor(λ / 15). */
  const SEKKI = [['春分', 'しゅんぶん'], ['清明', 'せいめい'], ['穀雨', 'こくう'], ['立夏', 'りっか'], ['小満', 'しょうまん'], ['芒種', 'ぼうしゅ'],
    ['夏至', 'げし'], ['小暑', 'しょうしょ'], ['大暑', 'たいしょ'], ['立秋', 'りっしゅう'], ['処暑', 'しょしょ'], ['白露', 'はくろ'],
    ['秋分', 'しゅうぶん'], ['寒露', 'かんろ'], ['霜降', 'そうこう'], ['立冬', 'りっとう'], ['小雪', 'しょうせつ'], ['大雪', 'たいせつ'],
    ['冬至', 'とうじ'], ['小寒', 'しょうかん'], ['大寒', 'だいかん'], ['立春', 'りっしゅん'], ['雨水', 'うすい'], ['啓蟄', 'けいちつ']];

  const norm360 = (x) => ((x % 360) + 360) % 360;
  const sinD = (x) => Math.sin(x * RAD);
  const cosD = (x) => Math.cos(x * RAD);
  const pad = (n) => String(n).padStart(2, '0');
  const nf = (n, dig = 0) => Number(n).toLocaleString('ja-JP', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  // contadores japoneses: plural(3, '年') → "3年" (o 3º argumento é ignorado, compatível com chamadas antigas)
  const plural = (n, unit) => `${nf(n)}${unit}`;

  /* ------------------------------------------------------------------ fusos horários */
  const dtfCache = {};
  function dtf(tz) {
    if (!dtfCache[tz]) {
      dtfCache[tz] = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
      });
    }
    return dtfCache[tz];
  }
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  /** Relógio de parede de um instante num fuso: { y, m (1..12), d, h, mi, s, weekday (0 = domingo) } */
  function wallClock(instant, tz) {
    const t = instant instanceof Date ? instant : new Date(instant);
    if (!tz) return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate(), h: t.getHours(), mi: t.getMinutes(), s: t.getSeconds(), weekday: t.getDay() };
    const o = {};
    dtf(tz).formatToParts(t).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, weekday: WD[o.weekday] };
  }
  /** Diferença (min) entre o relógio do fuso e UTC naquele instante. Salvador = −180. */
  function tzOffsetMinutes(instant, tz) {
    const w = wallClock(instant, tz);
    const asUtc = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s);
    return Math.round((asUtc - Math.floor(+instant / 1000) * 1000) / 6e4);
  }
  /** Data/hora de parede num fuso → instante (Date). date 'AAAA-MM-DD', time 'HH:MM' (opcional, padrão 12:00). */
  function zonedToInstant(date, time, tz) {
    const [y, m, d] = String(date).split('-').map(Number);
    const [h, mi] = String(time || '12:00').split(':').map(Number);
    const guess = Date.UTC(y, m - 1, d, h || 0, mi || 0);
    if (!tz) return new Date(y, m - 1, d, h || 0, mi || 0);
    let t = guess - tzOffsetMinutes(guess, tz) * 6e4;
    t = guess - tzOffsetMinutes(t, tz) * 6e4;            // 2ª passada acerta transições de horário de verão
    return new Date(t);
  }
  /** Date "flutuante": mostra, no fuso do navegador, o mesmo relógio de parede da cidade (para telas que usam getDate/getHours). */
  function floatingDate(date, time) {
    const [y, m, d] = String(date).split('-').map(Number);
    const [h, mi] = String(time || '12:00').split(':').map(Number);
    return new Date(y, m - 1, d, h || 0, mi || 0);
  }

  /* ------------------------------------------------------------------ tempo astronômico */
  const julianDay = (instant) => +instant / DAY + 2440587.5;
  const fromJulianDay = (jd) => new Date((jd - 2440587.5) * DAY);
  /** ΔT em segundos (Espenak & Meeus). */
  function deltaT(year) {
    const y = year;
    if (y >= 2005 && y < 2050) { const t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
    if (y >= 1986 && y < 2005) { const t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
    if (y >= 1961 && y < 1986) { const t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718; }
    if (y >= 1941 && y < 1961) { const t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547; }
    if (y >= 1920 && y < 1941) { const t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3; }
    if (y >= 1900 && y < 1920) { const t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
    if (y >= 2050 && y < 2150) return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
    const u = (y - 1820) / 100; return -20 + 32 * u * u;
  }
  const yearOf = (instant) => new Date(instant).getUTCFullYear() + new Date(instant).getUTCMonth() / 12;
  /** JDE (tempo dinâmico) de um instante UT. */
  const jde = (instant) => julianDay(instant) + deltaT(yearOf(instant)) / 86400;

  /* ------------------------------------------------------------------ Sol (cap. 25) */
  function sunPosition(JDE) {
    const T = (JDE - J2000) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sinD(M) + (0.019993 - 0.000101 * T) * sinD(2 * M) + 0.000289 * sinD(3 * M);
    const trueLong = L0 + C, nu = M + C;
    const R = 1.000001018 * (1 - e * e) / (1 + e * cosD(nu));
    const omega = 125.04 - 1934.136 * T;
    const lambda = norm360(trueLong - 0.00569 - 0.00478 * sinD(omega));   // longitude aparente
    return { lambda, beta: 0, R, T };
  }

  /* ------------------------------------------------------------------ Lua (cap. 47) */
  // D, M, M', F, Σl (1e-6 °), Σr (1e-3 km)
  const MOON_LR = [
    [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
    [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
    [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
    [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
    [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
    [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
    [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003],
    [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
    [0, 1, 2, 0, -2120, 5751], [0, 2, 0, 0, -2069, 0], [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130],
    [2, 0, 0, 2, -1595, 0], [4, -1, -1, 0, 1215, -3958], [0, 0, 2, 2, -1110, 0], [3, 0, -1, 0, -892, 3258],
    [2, 1, 1, 0, -810, 2616], [4, -1, -2, 0, 759, -1897], [0, 2, -1, 0, -713, -2117], [2, 2, -1, 0, -700, 2354],
    [2, 1, -2, 0, 691, 0], [2, -1, 0, -2, 596, 0], [4, 0, 1, 0, 549, -1423], [0, 0, 4, 0, 537, -1117],
    [4, -1, 0, 0, 520, -1571], [1, 0, -2, 0, -487, -1739], [2, 1, 0, -2, -399, 0], [0, 0, 2, -2, -381, -4421],
    [1, 1, 1, 0, 351, 0], [3, 0, -2, 0, -340, 0], [4, 0, -3, 0, 330, 0], [2, -1, 2, 0, 327, 0],
    [0, 2, 1, 0, -323, 1165], [1, 1, -1, 0, 299, 0], [2, 0, 3, 0, 294, 0], [2, 0, -1, -2, 0, 8752],
  ];
  // D, M, M', F, Σb (1e-6 °) — os 30 maiores termos da tabela 47.B
  const MOON_B = [
    [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413],
    [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822],
    [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463],
    [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794],
    [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475], [0, 1, 1, -1, -1410],
    [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107], [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833],
  ];
  function moonPosition(JDE) {
    const T = (JDE - J2000) / 36525, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
    const A1 = norm360(119.75 + 131.849 * T), A2 = norm360(53.09 + 479264.290 * T), A3 = norm360(313.45 + 481266.484 * T);
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    let sl = 0, sr = 0, sb = 0;
    for (const [d, m, mp, f, l, r] of MOON_LR) {
      const arg = d * D + m * M + mp * Mp + f * F;
      const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
      sl += l * e * sinD(arg); sr += r * e * cosD(arg);
    }
    for (const [d, m, mp, f, b] of MOON_B) {
      const e = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1;
      sb += b * e * sinD(d * D + m * M + mp * Mp + f * F);
    }
    sl += 3958 * sinD(A1) + 1962 * sinD(Lp - F) + 318 * sinD(A2);
    sb += -2235 * sinD(Lp) + 382 * sinD(A3) + 175 * sinD(A1 - F) + 175 * sinD(A1 + F) + 127 * sinD(Lp - Mp) - 115 * sinD(Lp + Mp);
    return { lambda: norm360(Lp + sl / 1e6), beta: sb / 1e6, delta: 385000.56 + sr / 1000, T };
  }

  /* ------------------------------------------------------------------ fase / iluminação (cap. 48) */
  /**
   * Fase da Lua num instante. lat (opcional) define a orientação vista do hemisfério.
   * p: 0 = nova, 0,25 = quarto crescente, 0,5 = cheia, 0,75 = quarto minguante (fração do ciclo pela elongação em longitude)
   * litSide: lado iluminado visto a olho nu ('right' | 'left'). No sul é invertido em relação ao norte.
   */
  function moonPhase(instant, lat) { return moonPhaseJDE(jde(instant), lat); }
  function moonPhaseJDE(J, lat) {
    const s = sunPosition(J), m = moonPosition(J);
    const dl = norm360(m.lambda - s.lambda);
    const cosPsi = cosD(m.beta) * cosD(dl);
    const psi = Math.acos(Math.max(-1, Math.min(1, cosPsi)));                       // elongação (rad)
    const Rkm = s.R * AU_KM;
    const i = Math.atan2(Rkm * Math.sin(psi), m.delta - Rkm * Math.cos(psi));        // ângulo de fase (rad)
    const fraction = (1 + Math.cos(i)) / 2;
    const p = dl / 360;
    const index = Math.round(p * 8) % 8;
    const waxing = dl < 180;
    const southern = typeof lat === 'number' && lat < 0;
    const litSide = waxing !== southern ? 'right' : 'left';
    return {
      fraction, illumination: Math.round(fraction * 100), illuminationPrecise: +(fraction * 100).toFixed(1),
      phaseAngle: i / RAD, elongation: psi / RAD, p, age: +(p * SYNODIC).toFixed(2),
      index, name: MOON_NAMES[index], kana: MOON_KANA[index], waxing, southern, litSide,
      distanceKm: Math.round(m.delta), moonLambda: m.lambda, moonBeta: m.beta, sunLambda: s.lambda,
    };
  }

  /* ------------------------------------------------------------------ instantes das fases (cap. 49) */
  const PHASE_FRAC = { new: 0, first: 0.25, full: 0.5, last: 0.75 };
  /** JDE da fase: k inteiro (+0 nova, +.25 quarto crescente, +.5 cheia, +.75 quarto minguante). */
  function phaseJDE(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    let J = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.000000150 * T3 + 0.00000000073 * T4;
    const E = 1 - 0.002516 * T - 0.0000074 * T2, E2 = E * E;
    const M = norm360(2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3);
    const Mp = norm360(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4);
    const F = norm360(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4);
    const O = norm360(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3);
    const frac = Math.round((k - Math.floor(k)) * 4) / 4;
    const S = sinD;
    let c;
    if (frac === 0 || frac === 0.5) {
      const nw = frac === 0;
      c = (nw ? -0.40720 : -0.40614) * S(Mp) + (nw ? 0.17241 : 0.17302) * E * S(M) + (nw ? 0.01608 : 0.01614) * S(2 * Mp)
        + (nw ? 0.01039 : 0.01043) * S(2 * F) + (nw ? 0.00739 : 0.00734) * E * S(Mp - M) - (nw ? 0.00514 : 0.00515) * E * S(Mp + M)
        + (nw ? 0.00208 : 0.00209) * E2 * S(2 * M) - 0.00111 * S(Mp - 2 * F) - 0.00057 * S(Mp + 2 * F) + 0.00056 * E * S(2 * Mp + M)
        - 0.00042 * S(3 * Mp) + 0.00042 * E * S(M + 2 * F) + 0.00038 * E * S(M - 2 * F) - 0.00024 * E * S(2 * Mp - M)
        - 0.00017 * S(O) - 0.00007 * S(Mp + 2 * M) + 0.00004 * S(2 * Mp - 2 * F) + 0.00004 * S(3 * M) + 0.00003 * S(Mp + M - 2 * F)
        + 0.00003 * S(2 * Mp + 2 * F) - 0.00003 * S(Mp + M + 2 * F) + 0.00003 * S(Mp - M + 2 * F) - 0.00002 * S(Mp - M - 2 * F)
        - 0.00002 * S(3 * Mp + M) + 0.00002 * S(4 * Mp);
    } else {
      c = -0.62801 * S(Mp) + 0.17172 * E * S(M) - 0.01183 * E * S(Mp + M) + 0.00862 * S(2 * Mp) + 0.00804 * S(2 * F)
        + 0.00454 * E * S(Mp - M) + 0.00204 * E2 * S(2 * M) - 0.00180 * S(Mp - 2 * F) - 0.00070 * S(Mp + 2 * F) - 0.00040 * S(3 * Mp)
        - 0.00034 * E * S(2 * Mp - M) + 0.00032 * E * S(M + 2 * F) + 0.00032 * E * S(M - 2 * F) - 0.00028 * E2 * S(Mp + 2 * M)
        + 0.00027 * E * S(2 * Mp + M) - 0.00017 * S(O) - 0.00005 * S(Mp - M - 2 * F) + 0.00004 * S(2 * Mp + 2 * F)
        - 0.00004 * S(Mp + M + 2 * F) + 0.00004 * S(Mp - 2 * M) + 0.00003 * S(Mp + M - 2 * F) + 0.00003 * S(3 * M)
        + 0.00002 * S(2 * Mp - 2 * F) + 0.00002 * S(Mp - M + 2 * F) - 0.00002 * S(3 * Mp + M);
      const W = 0.00306 - 0.00038 * E * cosD(M) + 0.00026 * cosD(Mp) - 0.00002 * cosD(Mp - M) + 0.00002 * cosD(Mp + M) + 0.00002 * cosD(2 * F);
      c += frac === 0.25 ? W : -W;
    }
    const A = [
      [299.77 + 0.107408 * k - 0.009173 * T2, 325], [251.88 + 0.016321 * k, 165], [251.83 + 26.651886 * k, 164],
      [349.42 + 36.412478 * k, 126], [84.66 + 18.206239 * k, 110], [141.74 + 53.303771 * k, 62], [207.14 + 2.453732 * k, 60],
      [154.84 + 7.306860 * k, 56], [34.52 + 27.261239 * k, 47], [207.19 + 0.121824 * k, 42], [291.34 + 1.844379 * k, 40],
      [161.72 + 24.198154 * k, 37], [239.56 + 25.513099 * k, 35], [331.55 + 3.592518 * k, 23],
    ];
    let add = 0; for (const [a, coef] of A) add += coef * 1e-6 * sinD(a);
    J += c + add;
    return J;
  }
  /** JDE (TD) → instante UT. */
  function jdeToInstant(J) {
    const approx = fromJulianDay(J);
    return new Date(+approx - deltaT(yearOf(approx)) * 1000);
  }
  /** Instantes de um tipo de fase ('new'|'first'|'full'|'last') entre dois instantes (inclusive a, exclusive b). */
  function phasesBetween(a, b, type) {
    const f = PHASE_FRAC[type || 'full'];
    const ya = (+a / DAY / 365.2425) + 1970;
    let k = Math.floor((ya - 2000) * 12.3685) - 1 + f;
    const out = [];
    for (let guard = 0; guard < 5000; guard++, k++) {
      const t = jdeToInstant(phaseJDE(k));
      if (+t >= +b) break;
      if (+t >= +a) out.push(t);
    }
    return out;
  }
  /** Próxima fase de um tipo a partir de um instante. */
  function nextPhase(from, type) {
    const r = phasesBetween(from, new Date(+from + 40 * DAY), type);
    return r[0] || null;
  }

  /* ------------------------------------------------------------------ equinócios / solstícios (cap. 27) */
  const SEASON_TERMS = [
    [485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112], [156, 73.14, 45036.886],
    [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906], [70, 243.58, 9037.513], [58, 119.81, 33718.147],
    [52, 297.17, 150.678], [50, 21.02, 2281.226], [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417],
    [18, 155.12, 67555.328], [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848],
    [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074],
  ];
  const SEASON_MEAN = [
    [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
    [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.00030],
    [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
    [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032],
  ];
  const equinoxCache = {};
  /** { march, june, september, december } como instantes UT (válido para os anos 1000–3000). */
  function equinoxes(year) {
    if (equinoxCache[year]) return equinoxCache[year];
    const Y = (year - 2000) / 1000;
    const out = SEASON_MEAN.map((c) => {
      const J0 = c[0] + c[1] * Y + c[2] * Y * Y + c[3] * Y ** 3 + c[4] * Y ** 4;
      const T = (J0 - J2000) / 36525;
      const W = 35999.373 * T - 2.47;
      const dl = 1 + 0.0334 * cosD(W) + 0.0007 * cosD(2 * W);
      let S = 0; for (const [A, B, C] of SEASON_TERMS) S += A * cosD(B + C * T);
      return jdeToInstant(J0 + 0.00001 * S / dl);
    });
    equinoxCache[year] = { march: out[0], june: out[1], september: out[2], december: out[3] };
    return equinoxCache[year];
  }
  const SEASON_JA = [['春', 'はる', 'haru'], ['夏', 'なつ', 'natsu'], ['秋', 'あき', 'aki'], ['冬', 'ふゆ', 'fuyu']];
  /** Estação astronômica (equinócios/solstícios) para o hemisfério da latitude (padrão: norte). */
  function astroSeason(instant, lat) {
    const southern = typeof lat === 'number' && lat < 0;
    const t = +instant, y = new Date(t).getUTCFullYear();
    const marks = [];
    [y - 1, y, y + 1].forEach((yy) => { const e = equinoxes(yy); marks.push(e.march, e.june, e.september, e.december); });
    let idx = 0;
    for (let i = 0; i < marks.length - 1; i++) if (t >= +marks[i] && t < +marks[i + 1]) { idx = i; break; }
    const k = (idx + (southern ? 2 : 0)) % 4;                    // a partir do equinócio de março: 春 no norte, 秋 no sul
    return { name: SEASON_JA[k][0], kana: SEASON_JA[k][1], key: SEASON_JA[k][2], from: marks[idx], to: marks[idx + 1], day: Math.floor((t - marks[idx]) / DAY) + 1, hemisphere: southern ? '南' : '北' };
  }
  /** 二十四節気 do instante, pela longitude aparente real do Sol (independe do lugar). */
  function sekki(instant) {
    const lambda = sunPosition(jde(instant)).lambda;
    const i = Math.floor(norm360(lambda) / 15) % 24;
    return { name: SEKKI[i][0], kana: SEKKI[i][1], index: i, longitude: +lambda.toFixed(3) };
  }
  /**
   * 季節 como se fala no Japão (estações meteorológicas pelo mês do relógio de parede da cidade):
   * norte 春 = mar–mai, 夏 = jun–ago, 秋 = set–nov, 冬 = dez–fev; no hemisfério sul, invertido (春 = set–nov…).
   * day = dia da estação (1 = primeiro dia do mês de início), from/to = instantes (meia-noite local) do início e do fim.
   * Inclui o 二十四節気 real (sekki) e a estação astronômica (astro).
   */
  function season(instant, lat, tz) {
    const southern = typeof lat === 'number' && lat < 0;
    const w = wallClock(instant, tz);
    const idxN = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][w.m - 1];           // por mês (1..12), hemisfério norte
    const k = southern ? (idxN + 2) % 4 : idxN;
    const startMonth = [3, 6, 9, 12][idxN];                              // mês de início no calendário (mesmo para os dois hemisférios)
    const sy = (startMonth === 12 && w.m < 12) ? w.y - 1 : w.y;
    const fromISO = `${sy}-${pad(startMonth)}-01`;
    const toY = startMonth === 12 ? sy + 1 : sy, toM = startMonth === 12 ? 3 : startMonth + 3;
    const from = zonedToInstant(fromISO, '00:00', tz), to = zonedToInstant(`${toY}-${pad(toM)}-01`, '00:00', tz);
    const day = Math.floor((Date.UTC(w.y, w.m - 1, w.d) - Date.UTC(sy, startMonth - 1, 1)) / DAY) + 1;
    return {
      name: SEASON_JA[k][0], kana: SEASON_JA[k][1], key: SEASON_JA[k][2],
      from, to, day, hemisphere: southern ? '南' : '北',
      sekki: sekki(instant), astro: astroSeason(instant, lat),
    };
  }

  /* ------------------------------------------------------------------ tempo sidéreo, céu (cap. 12, 13) */
  function gmst(instant) {
    const JD = julianDay(instant), T = (JD - J2000) / 36525;
    return norm360(280.46061837 + 360.98564736629 * (JD - J2000) + 0.000387933 * T * T - T ** 3 / 38710000);
  }
  const degToHms = (deg) => {
    const h = norm360(deg) / 15, H = Math.floor(h), mm = (h - H) * 60, M = Math.floor(mm), s = (mm - M) * 60;
    return { h: H, m: M, s: +s.toFixed(2), text: `${pad(H)}h${pad(M)}m${pad(Math.floor(s))}s` };
  };
  function eclToEq(lambda, beta, T) {
    const eps = 23.4392911 - 0.0130042 * T;
    const ra = Math.atan2(sinD(lambda) * cosD(eps) - Math.tan(beta * RAD) * sinD(eps), cosD(lambda)) / RAD;
    const dec = Math.asin(sinD(beta) * cosD(eps) + cosD(beta) * sinD(eps) * sinD(lambda)) / RAD;
    return { ra: norm360(ra), dec };
  }
  function altAz(ra, dec, lstDeg, lat) {
    const H = norm360(lstDeg - ra);
    const alt = Math.asin(sinD(lat) * sinD(dec) + cosD(lat) * cosD(dec) * cosD(H)) / RAD;
    const az = norm360(Math.atan2(sinD(H), cosD(H) * sinD(lat) - Math.tan(dec * RAD) * cosD(lat)) / RAD + 180);   // a partir do norte
    return { alt: +alt.toFixed(2), az: +az.toFixed(2) };
  }
  /** Entradas para um mapa do céu real: zênite (AR = tempo sidéreo local, Dec = latitude) + Sol e Lua no céu da cidade. */
  function starMap(instant, lat, lng) {
    const g = gmst(instant), lst = norm360(g + lng);
    const J = jde(instant);
    const s = sunPosition(J), m = moonPosition(J);
    const sEq = eclToEq(s.lambda, 0, s.T), mEq = eclToEq(m.lambda, m.beta, m.T);
    const sun = { ...sEq, ...altAz(sEq.ra, sEq.dec, lst, lat) };
    const moon = { ...mEq, ...altAz(mEq.ra, mEq.dec, lst, lat) };
    return {
      jd: +julianDay(instant).toFixed(5), gmstDeg: +g.toFixed(4), lstDeg: +lst.toFixed(4), lstHours: +(lst / 15).toFixed(4),
      lst: degToHms(lst), lat, lng, zenith: { ra: +lst.toFixed(4), dec: lat },
      sun, moon, night: sun.alt < -6, moonUp: moon.alt > 0,
      // rotação do disco do céu: com o norte para cima, AR cresce para a esquerda; um mapa "olhando para cima" gira por −LST
      rotationDeg: +(-lst).toFixed(3),
    };
  }

  /* ------------------------------------------------------------------ tempo juntos */
  function diffYMD(a, b) {   // a, b: relógios de parede {y,m,d,h,mi}
    let y = b.y - a.y, m = b.m - a.m, d = b.d - a.d;
    if (b.h * 60 + b.mi < a.h * 60 + a.mi) d--;
    if (d < 0) { d += new Date(Date.UTC(b.y, b.m - 1, 0)).getUTCDate(); m--; }
    if (m < 0) { m += 12; y--; }
    return { y: Math.max(0, y), m: y < 0 ? 0 : m, d: y < 0 ? 0 : d };
  }
  /** Tempo decorrido do instante inicial até agora (horas/minutos exatos; anos/meses/dias pelo calendário do fuso). */
  function elapsed(start, now, tz) {
    const ms = Math.max(0, +now - +start);
    const days = Math.floor(ms / DAY);
    const a = wallClock(start, tz), b = wallClock(now, tz);
    const t = +now >= +start ? diffYMD(a, b) : { y: 0, m: 0, d: 0 };
    // fins de semana = sábados vividos juntos (mesma regra de js/stories/data.js)
    const toSat = (6 - a.weekday + 7) % 7;
    const firstSat = Date.UTC(a.y, a.m - 1, a.d + toSat, 12) - tzOffsetMinutes(+start, tz) * 6e4;
    const weekends = +now < firstSat ? 0 : Math.floor((+now - firstSat) / (7 * DAY)) + 1;
    return {
      ms, seconds: Math.floor(ms / 1e3), minutes: Math.floor(ms / 6e4), hours: Math.floor(ms / 36e5), days,
      weeks: Math.floor(days / 7), weekends, months: t.y * 12 + t.m, years: t.y, ymd: t,
      together: `${nf(t.y)}年${nf(t.m)}か月${nf(t.d)}日`,                 // 3年8か月21日 (como js/stories/data.js)
    };
  }

  /* ------------------------------------------------------------------ calendário do mês do dia 1 */
  function calendarMonth(y, m, highlightDay) {
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const len = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = Array(first).fill(null);
    for (let d = 1; d <= len; d++) cells.push(d);
    while (cells.length % 7) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return { year: y, month: m, monthName: MESES[m - 1], wafu: WAFU[m - 1], days: len, firstWeekday: first, weeks, highlight: highlightDay || null, weekdayLabels: DIAS_CURTOS.slice() };
  }

  /* ------------------------------------------------------------------ bodas e marcos */
  const addYearsWall = (w, n) => {   // aniversário de 29/02 cai em 28/02 nos anos comuns
    const y = w.y + n, len = new Date(Date.UTC(y, w.m, 0)).getUTCDate();
    return { y, m: w.m, d: Math.min(w.d, len), h: w.h, mi: w.mi };
  };
  /** Lista de aniversários de 1 a upTo anos, com nome das bodas, data, se já passou e quantos dias faltam. */
  function anniversaries(date, time, tz, now, upTo) {
    const start = zonedToInstant(date, time, tz);
    const w = wallClock(start, tz);
    const list = [];
    for (let n = 1; n <= (upTo || 60); n++) {
      const a = addYearsWall(w, n);
      const iso = `${a.y}-${pad(a.m)}-${pad(a.d)}`;
      const at = zonedToInstant(iso, `${pad(a.h)}:${pad(a.mi)}`, tz);
      list.push({ years: n, name: BODAS[n] || null, kanji: BODAS_KANJI[n] || null, date: iso, at, past: +at <= +now, daysLeft: Math.max(0, Math.ceil((+at - +now) / DAY)) });
    }
    return list;
  }
  const DEFAULT_MILESTONES = [
    { days: 30, big: '1', label: 'はじめての1か月' }, { days: 100, big: '100', label: '100日' }, { days: 365, big: '1', label: '1周年' },
    { days: 500, big: '500', label: '500日' }, { days: 730, big: '2', label: '2周年' }, { days: 1000, big: '千', label: '1000日' },
    { days: 1095, big: '3', label: '3周年' }, { days: 1826, big: '5', label: '5周年' }, { days: 3652, big: '10', label: '10周年' },
  ];
  /** Próximo marco: o mais próximo entre os marcos em dias (100, 500, 1000, 5000…) e os aniversários. */
  function nextMilestone(date, time, tz, now, milestones) {
    const start = zonedToInstant(date, time, tz);
    const days = Math.floor(Math.max(0, +now - +start) / DAY);
    const roundDays = [100, 200, 300, 500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 7500, 8000, 9000, 10000, 12000, 15000, 20000, 25000, 30000];
    const cands = [];
    (milestones || DEFAULT_MILESTONES).forEach((m) => cands.push({ kind: 'dias', label: m.label, days: m.days, at: new Date(+start + m.days * DAY) }));
    roundDays.forEach((d) => cands.push({ kind: 'dias', label: `${d}日`, days: d, at: new Date(+start + d * DAY) }));
    anniversaries(date, time, tz, now, 80).forEach((a) => cands.push({ kind: 'bodas', label: `${a.years}周年${a.name ? ` · ${a.name}` : ''}`, name: a.name, kanji: a.kanji, years: a.years, at: a.at }));
    const next = cands.filter((c) => +c.at > +now).sort((x, y) => +x.at - +y.at)[0] || null;
    if (!next) return null;
    const ms = +next.at - +now;
    return { ...next, daysLeft: Math.ceil(ms / DAY), ms, countdown: { d: Math.floor(ms / DAY), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 }, daysTogether: days };
  }

  /* ------------------------------------------------------------------ curiosidades */
  const SIDEREAL_YEAR_DAYS = 365.256363;
  const EARTH_ORBIT_KM_PER_DAY = 2572992;            // ~940 milhões de km por volta / 365,26 dias (mesma constante de data.js)
  const heartbeats = (minutes, bpm) => Math.round(minutes * (bpm || 72));
  const orbitLaps = (ms) => +(ms / (SIDEREAL_YEAR_DAYS * DAY)).toFixed(2);
  const earthKm = (days) => Math.round(days * EARTH_ORBIT_KM_PER_DAY);
  function haversineKm(a, b) {
    const R = 6371, dl = (b.lat - a.lat) * RAD, dg = (b.lng - a.lng) * RAD;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dg / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const routeKm = (places) => Math.round((places || []).slice(1).reduce((s, p, i) => s + haversineKm(places[i], p), 0));
  const dayOfYear = (w) => Math.floor((Date.UTC(w.y, w.m - 1, w.d) - Date.UTC(w.y, 0, 0)) / DAY);

  /* ------------------------------------------------------------------ tudo de uma vez */
  /**
   * start: { date: 'AAAA-MM-DD', time: 'HH:MM' | '', tz: 'America/Bahia', lat, lng }
   * now: Date (padrão: agora). opts: { bpm, milestones, places }
   */
  function derive(start, now, opts) {
    now = now || new Date(); opts = opts || {};
    const tz = start.tz || null;
    const time = start.time || '12:00';
    const instant = zonedToInstant(start.date, time, tz);
    const w = wallClock(instant, tz);
    const lat = typeof start.lat === 'number' ? start.lat : 35.6812;      // padrão: 東京
    const lng = typeof start.lng === 'number' ? start.lng : 139.7671;
    const el = elapsed(instant, now, tz);
    const fulls = phasesBetween(instant, now, 'full');
    const moon = moonPhase(instant, lat);
    return {
      instant, wall: w, tz, now,
      elapsed: el,
      dayOne: {
        weekday: DIAS[w.weekday], weekdayIndex: w.weekday, weekdayShort: DIAS_CURTOS[w.weekday],
        label: `${w.y}年${w.m}月${w.d}日`, dayOfYear: dayOfYear(w),
        moon, season: season(instant, lat, tz), hasTime: !!start.time,
      },
      today: { moon: moonPhase(now, lat), season: season(now, lat, tz) },
      fullMoons: fulls.length, firstFullMoon: fulls[0] || null, nextFullMoon: nextPhase(now, 'full'),
      calendar: calendarMonth(w.y, w.m, w.d),
      anniversaries: anniversaries(start.date, time, tz, now, Math.max(10, el.years + 5)),
      nextMilestone: nextMilestone(start.date, time, tz, now, opts.milestones),
      heartbeats: heartbeats(el.minutes, opts.bpm), orbitLaps: orbitLaps(el.ms), earthKm: earthKm(el.days),
      routeKm: routeKm(opts.places),
      starMap: starMap(instant, lat, lng),
    };
  }

  return {
    // constantes
    MESES, WAFU, DIAS, DIAS_CURTOS, MOON_NAMES, MOON_KANA, BODAS, BODAS_KANJI, SEKKI, SYNODIC, DEFAULT_MILESTONES,
    // fusos
    wallClock, tzOffsetMinutes, zonedToInstant, floatingDate,
    // astronomia
    julianDay, fromJulianDay, deltaT, jde, sunPosition, moonPosition, moonPhase, moonPhaseJDE, phaseJDE, jdeToInstant, phasesBetween, nextPhase,
    equinoxes, season, astroSeason, sekki, gmst, starMap, degToHms,
    // tempo juntos
    elapsed, diffYMD, calendarMonth, anniversaries, nextMilestone, heartbeats, orbitLaps, earthKm, haversineKm, routeKm, dayOfYear,
    derive,
    fmt: { nf, pad, plural },
  };
});
