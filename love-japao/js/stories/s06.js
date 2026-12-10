/* Love Cupido · Retrospectiva · s06 "カレンダーの「はじまりの日」" (和 edition)
   和: the desk calendar is a 日めくりカレンダー (daily tear-off pad) under a 蘇芳 header: each sheet is one day
   (big Mincho numeral, 和風月名, 令和, weekday — 日 in 朱, 土 in 藍 — 旧暦 date, 六曜 and 二十四節気, all computed).
   It starts on today's sheet, rewinds through the months, and the last three days are torn off by hand until
   the first day, which gets an ensō circle, a handwritten note and the couple's seal.
   (original notes:)
   Um calendário de mesa abre no mês de hoje (com o dia de hoje marcado) e volta no tempo:
   a primeira folha é arrancada devagar (o canto dobra, a folha força a espiral, rasga e cai virando),
   depois os anos passam em folhas jogadas por cima da espiral, cada vez mais rápido, a última mais lenta,
   e três folhas finais são arrancadas com calma até o mês do primeiro oi. O calendário pousa (tranco,
   o ano fantasma assenta) e é marcado como a gente marcaria: marca-texto na coluna do dia da semana,
   caneta circulando o dia, bilhete com a hora. Então a frase. Um relógio próprio move tudo: para no
   pause e no segurar. */
(function () {
  'use strict';

  /* ------------------------------------------------------------ copy (ja) */
  const WAFU = ['睦月', '如月', '弥生', '卯月', '皐月', '水無月', '文月', '葉月', '長月', '神無月', '霜月', '師走'];
  const WDAY = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  /* part of day of day one (buyer gift: from the start time; no time → "日"); the demo is the 21:30 night */
  function dayPart(d) {
    if (!d.custom) return { part: '夜', hello: 'こんばんは' };
    if (!d.dayOne.time) return { part: '日', hello: 'はじめまして' };
    const h = d.start.getHours();
    return h >= 4 && h < 11 ? { part: '朝', hello: 'おはよう' } : h >= 11 && h < 17 ? { part: '昼', hello: 'こんにちは' }
      : h >= 17 && h < 19 ? { part: '夕方', hello: 'こんばんは' } : { part: '夜', hello: 'こんばんは' };
  }
  const hhmm = (d) => `${d.start.getHours()}:${String(d.start.getMinutes()).padStart(2, '0')}`;
  const COPY = {
    title: 'カレンダーの「はじまりの日」',
    kicker: 'はじまりの日まで、めくり戻して',
    header: 'ふたりの暦',
    // note on the sheet: "はじめての夜 21:30" in the demo; buyer gift: part of day + time, or a short venue
    note: (d) => {
      if (!d.custom) return `はじめての夜 ${String(d.dayOne.time || '').replace(/時/, ':').replace(/分/, '')}`;
      const p = dayPart(d), venue = String(d.dayOne.venue || '').trim();
      if (d.dayOne.time) return `はじめての${p.part} ${hhmm(d)}`;
      return venue && Array.from(venue).length <= 9 ? venue : 'ふたりの記念日';
    },
    date: (d) => `${d.start.getFullYear()}年${d.start.getMonth() + 1}月${d.start.getDate()}日`,
    say: (d) => [`ただの${d.n.dayOne.weekday}だった。`, `あの${dayPart(d).part}までは。`],
    since: (d) => {
      if (!d.custom) return `${d.dayOne.time}の「こんばんは」から、\n${d.n.together}。`;
      const p = dayPart(d), t = d.n.ymd || {};
      const from = d.dayOne.time ? `${d.dayOne.time}の「${p.hello}」から、` : `あの日の「${p.hello}」から、`;
      return !t.y && !t.m && !t.d ? `${from}\nまだ一日目。でも、もう永遠。` : `${from}\n${d.n.together}。`;
    },
    kyu: (L) => `旧暦 ${L.leap ? '閏' : ''}${L.m}月${L.d}日`,
    aria: (d) => `日めくりカレンダーが今日から${d.start.getFullYear()}年${d.start.getMonth() + 1}月${d.start.getDate()}日（${d.n.dayOne.weekdayShort}）までさかのぼり、${d.dayOne.time ? d.dayOne.time + 'の' : ''}はじめての${dayPart(d).part}に印をつける。ただの${d.n.dayOne.weekday}だった。あの${dayPart(d).part}までは。`,
  };
  /* 和暦: 令和 from 2019-05-01, 平成 before */
  function era(dt) {
    const y = dt.getFullYear(), k = (n) => (n === 1 ? '元' : (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n)));
    if (y > 2019 || (y === 2019 && dt.getMonth() >= 4)) return `令和${k(y - 2018)}年`;
    return `平成${k(y - 1988)}年`;
  }

  /* ------------------------------------------------------------ 旧暦 · 六曜 · 二十四節気 (computed, JST)
     new moons: Meeus ch. 49 (main periodic terms, ~1 min); sun: Meeus ch. 25 low precision (~0.01 deg).
     Lunar months start on the JST day of the new moon; the month holding the winter solstice is the 11th;
     in a 13-month year the first month without a principal term (中気) is the leap month. */
  const KOYOMI = (() => {
    const R = Math.PI / 180, DAYMS = 864e5;
    const jstDay = (jd) => Math.floor(jd - 2440587.5 + 9 / 24);              // JD (UT) -> JST day number (days since 1970-01-01)
    function newMoonJD(k) {
      const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
      let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T2 * T2;
      const E = 1 - 0.002516 * T - 0.0000074 * T2;
      const M = (2.5534 + 29.1053567 * k - 0.0000014 * T2) * R;
      const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3) * R;
      const F = (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3) * R;
      const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2) * R;
      const s = Math.sin;
      jde += -0.40720 * s(Mp) + 0.17241 * E * s(M) + 0.01608 * s(2 * Mp) + 0.01039 * s(2 * F) + 0.00739 * E * s(Mp - M)
        - 0.00514 * E * s(Mp + M) + 0.00208 * E * E * s(2 * M) - 0.00111 * s(Mp - 2 * F) - 0.00057 * s(Mp + 2 * F)
        + 0.00056 * E * s(2 * Mp + M) - 0.00042 * s(3 * Mp) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F)
        - 0.00024 * E * s(2 * Mp - M) - 0.00017 * s(Om) - 0.00007 * s(Mp + 2 * M) + 0.00004 * s(2 * Mp - 2 * F)
        + 0.00004 * s(3 * M) + 0.00003 * s(Mp + M - 2 * F) + 0.00003 * s(2 * Mp + 2 * F) - 0.00003 * s(Mp + M + 2 * F)
        + 0.00003 * s(Mp - M + 2 * F) - 0.00002 * s(Mp - M - 2 * F) - 0.00002 * s(3 * Mp + M) + 0.00002 * s(4 * Mp);
      const A = [[299.77, 0.107408, 0.000325], [251.88, 0.016321, 0.000165], [251.83, 26.651886, 0.000164], [349.42, 36.412478, 0.000126],
        [84.66, 18.206239, 0.00011], [141.74, 53.303771, 0.000062], [207.14, 2.453732, 0.00006], [154.84, 7.30686, 0.000056],
        [34.52, 27.261239, 0.000047], [207.19, 0.121824, 0.000042], [291.34, 1.844379, 0.00004], [161.72, 24.198154, 0.000037],
        [239.56, 25.513099, 0.000035], [331.55, 3.592518, 0.000023]];
      A.forEach((a, i) => { jde += a[2] * Math.sin((a[0] + a[1] * k - (i === 0 ? 0.009173 * T2 : 0)) * R); });
      return jde - 70 / 86400;                                                // TT -> UT (ΔT ≈ 70 s)
    }
    function sunLon(jd) {                                                     // apparent longitude, degrees [0, 360)
      const T = (jd - 2451545) / 36525;
      const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * R;
      const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
      const l = L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * R);
      return ((l % 360) + 360) % 360;
    }
    const dayJD = (day) => day + 2440587.5 - 9 / 24;                          // JD (UT) of 00:00 JST of a JST day
    const zone = (day) => Math.floor(sunLon(dayJD(day)) / 30);               // principal-term zone at the start of a day
    const mStart = {}; const ms = (k) => (k in mStart ? mStart[k] : (mStart[k] = jstDay(newMoonJD(k))));
    const hasSolstice = (k) => zone(ms(k)) === 8 && zone(ms(k + 1)) === 9;   // 冬至 (270°) falls inside month k
    const noChuki = (k) => zone(ms(k)) === zone(ms(k + 1));
    function lunar(day) {
      let k = Math.floor((day - 10962.5) / 29.530588861);                    // 2000-01-06 ≈ k 0
      while (ms(k) > day) k--; while (ms(k + 1) <= day) k++;
      let a = k; while (!hasSolstice(a)) a--;                                // the 11th month at or before
      let b = a + 1; while (!hasSolstice(b)) b++;                            // the next 11th month
      let leap = -1;
      if (b - a === 13) for (let j = a + 1; j < b; j++) if (noChuki(j)) { leap = j; break; }
      let m = 11, isLeap = false;
      for (let j = a + 1; j <= k; j++) { if (j === leap) { isLeap = true; continue; } isLeap = false; m = m % 12 + 1; }
      return { m, d: day - ms(k) + 1, leap: isLeap };
    }
    const ROKUYO = [['大安', 'たいあん'], ['赤口', 'しゃっこう'], ['先勝', 'せんしょう'], ['友引', 'ともびき'], ['先負', 'せんぶ'], ['仏滅', 'ぶつめつ']];
    const SEKKI = ['春分', '清明', '穀雨', '立夏', '小満', '芒種', '夏至', '小暑', '大暑', '立秋', '処暑', '白露',
      '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '啓蟄'];
    function info(dt) {                                                       // dt = local wall-clock date (y, m, d)
      const day = Math.round((Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) ) / DAYMS);
      const L = lunar(day), r = ROKUYO[(L.m + L.d) % 6];
      const sk = SEKKI[Math.floor(sunLon(dayJD(day) + 0.5) / 15) % 24];      // term in effect at noon JST
      return { lunar: L, rokuyo: r[0], rokuyoKana: r[1], sekki: sk };
    }
    return { info, lunar, sunLon };
  })();

  /* ------------------------------------------------------------ helpers */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const RAD = Math.PI / 180;
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const f = ((ax * t + bx) * t + cx) * t - x, dd = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(f) < 1e-5 || Math.abs(dd) < 1e-6) break; t -= f / dd; }
      return ((ay * t + by) * t + cy) * t;
    };
  }
  const E_OUT = bez(0.16, 1, 0.3, 1);
  const E_FLIP = bez(0.42, 0, 1, 1);
  function spring(t, k, c) {
    if (t <= 0) return 1;
    const w0 = Math.sqrt(k), z = c / (2 * w0);
    if (z >= 1) return Math.exp(-w0 * t) * (1 + w0 * t);
    const wd = w0 * Math.sqrt(1 - z * z);
    return Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
  }

  /* ------------------------------------------------------------ the months to show */
  function monthsList(start, now) {
    const G = Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth());
    if (G <= 5) { const a = []; for (let k = G; k >= 0; k--) a.push(k); return a; }
    const nf = Math.min(7, G - 4), hi = G - 1, lo = 3, a = [G, G - 1];
    for (let j = 1; j <= nf; j++) a.push(Math.round(hi - (hi - lo) * j / nf));
    a.push(2, 1, 0);
    return a.filter((v, i) => i === 0 || v < a[i - 1]);
  }
  /* removal schedule (ms, measured on the reference): slow first tear, accelerating flips, a slow last flip,
     three deliberate tears; the last one lands on the first month at ~4.56 s */
  /* curl = ms for the corner to reach 14.2 em (ease-out quad), strain = last ms before the tear in which the
     sheet rotates about its top-right corner (quadratic), tear = ms from the start, fall = ms (all from the DOM log) */
  const P1 = { kind: 'peel', at: 613, curl: 345, strain: 261, tear: 652, fall: 962, first: true };
  const PEELS = [{ kind: 'peel', at: 2784, curl: 195, strain: 180, tear: 381, fall: 572 }, { kind: 'peel', at: 3370, curl: 225, strain: 181, tear: 449, fall: 673 }, { kind: 'peel', at: 3937, curl: 270, strain: 220, tear: 530, fall: 750 }];
  const FLIPS = [[1553, 274], [1751, 244], [1933, 214], [2083, 210], [2214, 209], [2364, 234], [2569, 393]];
  function schedule(removals) {
    const s = [];
    if (removals >= 4) {
      s.push(Object.assign({}, P1));
      const nf = removals - 4, fl = FLIPS.slice(FLIPS.length - nf);
      fl.forEach((f) => s.push({ kind: 'flip', at: f[0], dur: f[1] }));
      PEELS.forEach((p) => s.push(Object.assign({}, p)));
    } else {
      PEELS.slice(3 - removals).forEach((p, i) => s.push(Object.assign({}, p, i === 0 ? { first: true } : {})));
    }
    return s;
  }

  /* ------------------------------------------------------------ sheet geometry (em; 1em = 10 world px) */
  const SW = 28.76, SH = 33.1, COLW = 24.66 / 7;   // sheet 288 x 331 world px (reference 285 x 331)
  const pct = (x, y) => `${(x / SW * 100).toFixed(2)}% ${(y / SH * 100).toFixed(2)}%`;
  /* sheet rectangle clipped by the fold line; keep = +1 far side (stays flat), -1 corner side */
  function clipRect(nx, ny, half, keep) {
    const P = [[0, 0], [SW, 0], [SW, SH], [0, SH]], out = [];
    const f = (p) => keep * ((p[0] - 0) * nx + (p[1] - SH) * ny - half);
    for (let i = 0; i < 4; i++) {
      const a = P[i], b = P[(i + 1) % 4], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }
    }
    return out;
  }
  const poly = (pts) => pts.length >= 3 ? `polygon(${pts.map(p => pct(p[0], p[1])).join(',')})` : 'polygon(0 0,0 0,0 0)';
  /* a gradient that starts on the fold line and runs toward the pulled corner */
  function foldGradient(nx, ny, half, stops) {
    const gx = -nx, gy = -ny, a = Math.atan2(gx, -gy) / RAD;
    const L = Math.abs(SW * Math.sin(a * RAD)) + Math.abs(SH * Math.cos(a * RAD));
    const Mx = nx * half, My = SH + ny * half, Sx = SW / 2 - gx * L / 2, Sy = SH / 2 - gy * L / 2;
    const pos = (Mx - Sx) * gx + (My - Sy) * gy;
    return `linear-gradient(${a.toFixed(2)}deg, ${stops.map(s => `${s[1]} ${(pos + s[0]).toFixed(3)}em`).join(', ')})`;
  }

  /* ------------------------------------------------------------ markup */
  let uid = 0;
  const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21.2 C9.6 19.1 1.4 13.4 1.4 7.2 C1.4 3.6 4.2 1.2 7.2 1.2 C9.4 1.2 11.2 2.6 12 4.4 C12.8 2.6 14.6 1.2 16.8 1.2 C19.8 1.2 22.6 3.6 22.6 7.2 C22.6 13.4 14.4 19.1 12 21.2 Z"/></svg>';
  function sheetHTML(dt, o) {
    const wd = dt.getDay(), K = KOYOMI.info(dt), cls = wd === 0 ? ' is-sun' : wd === 6 ? ' is-sat' : '';
    const mark = o.target
      ? `<div class="s6-enso">${LCKit.enso({ size: '100%', start: -100, gap: 30, weight: .9, seed: 11, d: '5327ms', dur: '900ms' })}</div>
         <p class="s6-note">${esc(o.note)}${HEART}</p>
         <div class="s6-seal">${LCKit.hanko(o.kanji, { size: '3.4em', d: '6420ms', rot: -6, cls: 'wa-stamp' })}</div>` : '';
    return `<div class="s6-top"><p class="s6-mon"><b>${dt.getMonth() + 1}</b>月<span class="s6-wafu">${WAFU[dt.getMonth()]}</span></p>
        <p class="s6-yr"><span class="s6-yr__n">${dt.getFullYear()}</span><span class="s6-yr__e">${era(dt)}</span></p></div>
      <i class="s6-rule"></i>
      <p class="s6-num${cls}"><b>${dt.getDate()}</b></p>${mark}
      <p class="s6-wd${cls}">${WDAY[wd]}</p>
      <div class="s6-foot"><span class="s6-roku">${K.rokuyo}</span><span class="s6-kyu">${esc(COPY.kyu(K.lunar))}</span><span class="s6-sekki">${K.sekki}</span></div>`;
  }

  /* header of the pad: a 蘇芳 board with gold rules, two eyelets and the pad's name */
  function headerSVG(U) {
    return `<svg class="s6-wire" viewBox="0 0 300 56" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${U}-hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A3445"/><stop offset=".55" stop-color="#7E2635"/><stop offset="1" stop-color="#5A1622"/></linearGradient>
        <linearGradient id="${U}-gd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B8893F"/><stop offset=".45" stop-color="#F2D58A"/><stop offset="1" stop-color="#A9772F"/></linearGradient>
      </defs>
      <rect x="2" y="9" width="296" height="45" rx="3.2" fill="rgba(23,9,13,.35)" transform="translate(1.5 2)"/>
      <rect x="2" y="7" width="296" height="45" rx="3.2" fill="url(#${U}-hg)"/>
      <rect x="2" y="7" width="296" height="10" rx="3.2" fill="rgba(255,255,255,.1)"/>
      <rect x="7.5" y="12.5" width="285" height="34" rx="1.6" fill="none" stroke="url(#${U}-gd)" stroke-width=".9"/>
      <rect x="10" y="15" width="280" height="29" rx="1" fill="none" stroke="url(#${U}-gd)" stroke-width=".45" opacity=".8"/>
      ${[30, 270].map(x => `<circle cx="${x}" cy="29.5" r="4.6" fill="url(#${U}-gd)"/><circle cx="${x}" cy="29.5" r="2.6" fill="#2A0E14"/>`).join('')}
      <text x="150" y="35.6" text-anchor="middle" class="s6-htxt" fill="url(#${U}-gd)">${esc(COPY.header)}</text>
      <path d="M92 29.5 H112 M188 29.5 H208" stroke="url(#${U}-gd)" stroke-width=".7"/>
      <path d="M2 50 H298" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
    </svg>`;
  }

  function build(d) {
    // "today" on the wall clock of the day-one city (buyer gift): the pad opens on today's date there
    const inst = d.n.now || new Date(), start = d.start, G = window.LCGiftDerive, tz = d.dayOne && d.dayOne.tzName;
    let now = inst;
    if (G && G.wallClock && tz && d.custom) { const w = G.wallClock(inst, tz); now = new Date(w.y, w.m - 1, w.d, w.h, w.mi); }
    if (now < start) now = new Date(start);
    const offs = monthsList(start, now);
    /* one day per sheet: today on top, then one day in each month passed, the last three days by hand */
    const L = offs.length, sd = start.getDate();
    const leaves = offs.map((k, i) => {
      let dt;
      if (i === 0 && L > 1) dt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      else if (i >= L - 3) dt = new Date(start.getFullYear(), start.getMonth(), sd + (L - 1 - i));
      else { const dim = new Date(start.getFullYear(), start.getMonth() + k + 1, 0).getDate(); dt = new Date(start.getFullYear(), start.getMonth() + k, Math.min(sd, dim)); }
      return { y: dt.getFullYear(), m: dt.getMonth(), dt, k };
    });
    return { leaves, sched: schedule(leaves.length - 1), now };
  }

  LCStories.define('s06', {
    title: COPY.title,
    duration: 8700,
    bg: '#EDB12A', ink: '#2A1A07', tone: 'dark', kitTone: 'yellow',
    html(d) {
      const U = 's6u' + (++uid), B = build(d), L = B.leaves.length;
      const start = d.start;
      const leavesHTML = B.leaves.map((lf, k) => {
        const o = { target: k === L - 1, note: COPY.note(d), kanji: (d.couple.kanji && d.couple.kanji.length ? d.couple.kanji : ['結', '陽']).slice(0, 2) };
        return `<div class="s6-leaf${o.target ? ' is-target' : ''}" style="z-index:${40 - k}" data-k="${k}">
          <div class="s6-cast"></div><div class="s6-under"></div>
          <div class="s6-face">${sheetHTML(lf.dt, o)}<i class="s6-shade"></i><i class="s6-lift"></i></div>
          <div class="s6-flapwrap"><div class="s6-flap"></div></div>
          <div class="s6-back"><i class="s6-shade"></i></div>
        </div>`;
      }).join('');
      const date = COPY.date(d);
      const say = COPY.say(d);
      return `
      <div class="s6 k-scene tone-yellow" data-u="${U}" role="img" aria-label="${esc(COPY.aria(d))}">
        <i class="wa-washi"></i>
        ${(window.LCKit && LCKit.seasonHTML ? LCKit.seasonHTML(d.start, { seed: 6, z: 0, density: .7, cls: 's6-season' }) : '')}
        <p class="s6-kick k-kicker">${esc(COPY.kicker)}</p>
        <div class="s6-world" aria-hidden="true">
          <div class="s6-ghostwrap"><b class="s6-ghost">${B.leaves[0].y}</b></div>
          <div class="s6-drift"><div class="s6-block">
            <div class="s6-contact"></div><div class="s6-board"></div><div class="s6-pad"></div><div class="s6-stub"></div>
            <div class="s6-stack">${leavesHTML}</div>
            <div class="s6-fringe"><i></i></div>
            ${headerSVG(U)}
          </div></div>
        </div>
        <p class="s6-date k-words" aria-hidden="true">${LCKit.wordsHTML(date)}</p>
        <p class="s6-say k-words" aria-hidden="true">${LCKit.wordsHTML(say.join('\n'))}</p>
        <p class="s6-since wa-ink-in" style="--d:6120ms;--k-dur:1100ms" aria-hidden="true">${esc(COPY.since(d))}</p>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, B = build(d), L = B.leaves.length, S = B.sched;
      const q = (s) => el.querySelector(s);
      const world = q('.s6-world'), drift = q('.s6-drift'), block = q('.s6-block'), ghostWrap = q('.s6-ghostwrap'), ghost = q('.s6-ghost');
      const fringe = q('.s6-fringe');
      const leaves = Array.from(el.querySelectorAll('.s6-leaf')).map((n) => ({
        n, face: n.querySelector('.s6-face'), flap: n.querySelector('.s6-flap'), under: n.querySelector('.s6-under'), cast: n.querySelector('.s6-cast'),
        shade: n.querySelector('.s6-face .s6-shade'), lift: n.querySelector('.s6-face .s6-lift'), state: '',
      }));

      /* fit: the ghost year to the stage width, the sentence to one line each */
      function fit() {
        const em = parseFloat(getComputedStyle(world).fontSize) || 10;
        const inkW = () => { const r = document.createRange(); r.selectNodeContents(ghost); return r.getBoundingClientRect().width; };
        ghost.style.fontSize = '20.6em';
        const gw = inkW(), gmax = 37.4 * em;
        ghost.style.fontSize = '';
        ghost.style.setProperty('--s6-gk', gw ? Math.min(1, gmax / gw).toFixed(4) : '1');
        const say = q('.s6-say'), maxW = q('.s6-since').clientWidth;
        say.style.fontSize = '';
        const sw = say.scrollWidth;
        if (sw > maxW && maxW) say.style.fontSize = (parseFloat(getComputedStyle(say).fontSize) * maxW / sw / (el.clientWidth / 100)).toFixed(3) + 'cqw';
        const dl = q('.s6-date'); dl.style.fontSize = '';
        if (dl.scrollWidth > maxW && maxW) dl.style.fontSize = (parseFloat(getComputedStyle(dl).fontSize) * maxW / dl.scrollWidth / (el.clientWidth / 100)).toFixed(3) + 'cqw';
      }
      fit();
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (el.isConnected) fit(); });

      /* ---------- per-frame scene */
      const STRAIN = 3.5, FK = 1.8;
      const TC = { x: SW / 2 * (1 - Math.cos(-STRAIN * RAD)), y: -SW / 2 * Math.sin(-STRAIN * RAD) };
      /* fold line: normal (cos b, -sin b) from the bottom-left corner, at distance `half` (em) from it.
         The flap is the corner reflected across the fold and foreshortened to 80 % (it curls up off the page). */
      function setPeel(lf, half, beta) {
        if (half < 0.03) {
          if (lf.curled) { lf.face.style.clipPath = ''; lf.cast.style.clipPath = ''; lf.flap.style.visibility = 'hidden'; lf.under.style.visibility = 'hidden'; lf.curled = false; }
          return;
        }
        lf.curled = true;
        const nx = Math.cos(beta * RAD), ny = -Math.sin(beta * RAD);
        lf.face.style.clipPath = lf.cast.style.clipPath = poly(clipRect(nx, ny, half, 1));   // the curled corner casts no flat shadow
        const near = poly(clipRect(nx, ny, half, -1));
        // reflection across the fold line, foreshortened: p' = p - 1.8((p - M).n) n
        const a = 1 - FK * nx * nx, b = -FK * nx * ny, dd = 1 - FK * ny * ny;
        const Mn = nx * (nx * half) + ny * (SH + ny * half);
        const tx = FK * Mn * nx, ty = FK * Mn * ny;
        const fl = lf.flap.style;
        fl.visibility = 'visible'; fl.clipPath = near;
        fl.transform = `translate(${tx.toFixed(3)}em, ${ty.toFixed(3)}em) matrix(${a.toFixed(4)}, ${b.toFixed(4)}, ${b.toFixed(4)}, ${dd.toFixed(4)}, 0, 0)`;
        fl.backgroundImage = foldGradient(nx, ny, half, [[0, 'rgba(255,255,255,.62)'], [Math.min(1.5, half * 0.3), 'rgba(255,255,255,0)'], [half * 1.5 + 0.5, 'rgba(70,35,10,.13)']]);
        const un = lf.under.style;
        un.visibility = 'visible'; un.clipPath = near;
        un.backgroundImage = foldGradient(nx, ny, half, [[0, 'rgba(60,30,8,.2)'], [Math.max(0.6, half * 0.07), 'rgba(60,30,8,.06)'], [Math.max(1, half * 0.22), 'rgba(60,30,8,0)']]);
      }
      /* curl (angle 68 -> 52 deg, fold out to 14.2 em, ease-out quad), creep to 15.8 em while the sheet strains
         against the spiral (rotation grows with the square of time, as the fringe tears), tear; while it falls
         the curl relaxes to ~7.8 em and vanishes as the sheet turns edge-on (curve values from the DOM log) */
      function peelFrame(lf, P, u) {
        let half = 0, beta = 52, rot = 0, fall = -1;
        const s0 = P.tear - P.strain, sp = clamp((u - s0) / P.strain), sq = sp * sp;
        if (u < P.curl) { const p = 1 - Math.pow(1 - u / P.curl, 2); half = 14.2 * p; beta = lerp(68, 52, p); }
        else if (u < P.tear) { half = lerp(14.2, 15.8, (u - P.curl) / (P.tear - P.curl)); rot = -STRAIN * sq; }
        else { fall = (u - P.tear) / P.fall; half = lerp(15.8, 7.8, smooth((u - P.tear) / (0.29 * P.fall))); }
        if (P.first && fringe) fringe.style.clipPath = `inset(0 ${(100 - 100 * (u >= P.tear ? 1 : sq)).toFixed(2)}% 0 0)`;
        const st = lf.n.style;
        if (fall < 0) {
          setPeel(lf, half, beta);
          // strain: rotate about the top-right corner (origin is top-centre: compensate)
          const tx = SW / 2 * (1 - Math.cos(rot * RAD)), ty = -SW / 2 * Math.sin(rot * RAD);
          st.transform = rot ? `translate(${tx.toFixed(3)}em, ${ty.toFixed(3)}em) rotate(${rot.toFixed(3)}deg)` : '';
          return true;
        }
        if (fall >= 1) return false;
        const v = fall;
        /* fitted to the reference's fall (em = 10 px at 390): the torn sheet recoils up ~2.3 em, then drops on a
           gravity curve; turns over about its vertical axis (edge-on at 49 %), comes toward the camera and flutters */
        const recoil = v < 0.55 ? -2.3 * Math.sin(Math.PI * v / 0.55) : 1.4 * Math.sin(Math.PI * (v - 0.55) / 0.45);
        const X = 17.1 * (0.4 * v + 0.6 * v * v), Y = 71.2 * Math.pow(v, 2.5) + recoil;
        const r = -STRAIN + 23.7 * Math.pow(v, 1.95);
        const sx = 1 - 2.15 * smooth((v - 0.255) / 0.5), sy = 1 + 0.115 * Math.pow(v, 0.8);
        setPeel(lf, half * clamp(sx / 0.2), 52);
        const k = 4.23 * Math.sin(2 * Math.PI * v / 0.49) * Math.exp(-1.54 * v) * (1 - v * v * v * v);
        st.transform = `translate(${(TC.x + X).toFixed(3)}em, ${(TC.y + Y).toFixed(3)}em) rotate(${r.toFixed(3)}deg) skewY(${k.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        lf.n.classList.toggle('is-over', sx < 0);
        lf.cast.style.opacity = (0.34 * (1 - clamp((u - P.tear) / 380))).toFixed(3);
        return true;
      }
      function flipFrame(lf, P, u, below) {
        if (u >= P.dur) return false;
        /* lifts 1.2 % of its height in the first 60 ms while it already starts turning over the rings */
        const ty = -0.4 * E_OUT(clamp(u / 60)), r = 118 * E_FLIP(clamp(u / P.dur));
        lf.n.style.transform = `perspective(170em) translateY(${ty.toFixed(3)}em) rotateX(${r.toFixed(2)}deg)`;
        lf.shade.style.opacity = (0.42 * r / 118).toFixed(3);
        // the sheet underneath darkens as the flyer lifts off it (peak at ~35 %), then clears
        const lp = u / P.dur, lift = lp < 0.35 ? Math.sin(Math.PI / 2 * lp / 0.35) : Math.cos(Math.PI / 2 * clamp((lp - 0.35) / 0.65));
        if (below) below.lift.style.opacity = (0.3 * lift).toFixed(3);
        return true;
      }
      const lastTear = S.length ? S[S.length - 1].at + (S[S.length - 1].tear || 0) : 0;
      const LAND = S.length ? lastTear + 104 : 300;
      let landed = false, ghostYear = B.leaves[0].y;
      function setGhost(y) { if (y !== ghostYear) { ghostYear = y; ghost.textContent = y; } }

      function render(T) {
        // slow drift of the easel (lissajous) with counter-parallax on the ghost year
        const w1 = 2 * Math.PI * T / 18000, w2 = 2 * Math.PI * T / 22000;
        const dx = 0.65 * Math.sin(w1), dy = 0.4 * Math.sin(w2 + 1), rx = 3 * Math.sin(w2), ry = 3.2 * Math.sin(w1 + 0.6);
        drift.style.transform = `perspective(90em) translate(${dx.toFixed(3)}em, ${dy.toFixed(3)}em) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        ghostWrap.style.transform = `translate(${(-0.8 * dx).toFixed(3)}em, ${(-0.8 * dy).toFixed(3)}em)`;
        // removals
        for (let k = 0; k < S.length; k++) {
          const P = S[k], lf = leaves[k], u = T - P.at;
          if (lf.state === 'gone') continue;
          if (u < 0) break;
          if (lf.state === '') {
            lf.state = 'on';
            if (P.kind === 'flip') { lf.n.classList.add('is-flip'); ctx.sfx('page', { gain: 0.45, rate: 1.15 }); }
          }
          // the ghost year follows the sheet that is revealed: a flipped sheet uncovers it at ~80 % of its turn
          // (reference: 200 ms into a 244 ms flip), a torn one when it tears
          if (!lf.ghosted && u >= (P.kind === 'flip' ? 0.8 * P.dur : P.tear)) { lf.ghosted = true; setGhost(B.leaves[k + 1].y); }
          if (P.kind !== 'flip' && !lf.torn && u >= P.tear) { lf.torn = true; if (u - P.tear < 120) ctx.sfx('pagetear'); }   // the sheet rips off the spiral
          const alive = P.kind === 'flip' ? flipFrame(lf, P, u, leaves[k + 1]) : peelFrame(lf, P, u);
          if (!alive) {
            lf.state = 'gone'; lf.n.classList.add('is-gone');
            if (P.kind === 'flip' && leaves[k + 1]) leaves[k + 1].lift.style.opacity = '0';
          }
        }
        // landing: chime, the ghost year settles (squash), the easel thuds
        if (!landed && T >= LAND) { landed = true; ctx.sfx('thud', { gain: 0.7 }); ctx.sfx('chime', { gain: 0.6, at: 0.06 }); }
        const tg = T - (LAND + 6);
        if (tg >= 0 && tg < 900) {
          const e = Math.exp(-tg / 125), sq = 1 + 0.115 * e * Math.cos(2 * Math.PI * tg / 330);
          ghost.style.transform = `translateY(${(-2.9 * e * Math.cos(2 * Math.PI * tg / 330)).toFixed(3)}%) scaleY(${sq.toFixed(4)})`;
        } else if (tg >= 900 && ghost.style.transform) ghost.style.transform = '';
        const tb = T - (LAND + 70);
        let ax = 0, ay = 0;
        if (tb >= 0 && tb < 700) {
          const a = tb < 120 ? Math.sin((tb / 120) * Math.PI / 2) : spring((tb - 120) / 1000, 260, 17);
          ax = -2 * a; ay = 0.3 * a;
        }
        block.style.transform = `perspective(110em) rotateX(${(13 + ax).toFixed(3)}deg) translateY(${ay.toFixed(3)}em)`;
      }

      let T = 0;
      if (ctx.reduced) {
        leaves.forEach((lf, k) => { if (k < L - 1) lf.n.classList.add('is-gone'); });
        setGhost(B.leaves[L - 1].y);
        if (fringe) fringe.style.clipPath = 'none';
        return;
      }
      render(0);
      ctx.on('hold', () => el.classList.add('s6-held'));
      ctx.on('release', () => el.classList.remove('s6-held'));
      ctx.frame((dt) => {
        if (ctx.holding) return;
        T += dt;
        render(T);
      });
    },
  });
})();
