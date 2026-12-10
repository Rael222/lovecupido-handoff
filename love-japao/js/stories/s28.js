/* Love Cupido · stories · s28 · 「ふたりが重ねた記念日」 (auto, 10.6 s) — JA edition: 日めくり calendar (ホワイトデー = day one,
   月記念日 counted from the 告白), then the 結婚記念日 name (紙婚式, 綿婚式, 革婚式…) with its kanji pressed in brush into the sample.
   orig. "As datas que vocês viveram"
   Act 1 · a tear-off wall calendar hangs from a brass nail. Its top leaf is the first Dia dos Namorados of the
   couple (which was also the day of the pedido); the big pink figure counts how many of them they have had.
   The leaf is torn off and lands on the left; the leaf under it is their first mesversário and the figure
   rises again, counting up to every month they have completed.
   Act 2 · the calendar slides away; the anniversary they have reached arrives as a material sample (a stitched
   leather tag for "couro", drawn in code) tumbling in from the right, the years and the date are written on the
   left, a swatch fan of the anniversaries already lived opens on its rivet, and the tag flips to a paper note
   that says why that material, then flips back.
   Motion (reference-measured, t = 0 = start of the wave; everything in CSS except the count-up):
     0      content settles 1.045 / -1.9 % -> 1 (1140 house) · calendar sways on the nail (+-.5 deg)
     2200   figure + noun drop into their mask (260 in)
     2250   top leaf peels from the right edge (330 in), torn at 2580, flies to the left pile (620, arc,
            scale .65, -6 deg) · the calendar takes the tug (-1.1 deg) and settles by ~4000
     2403   new figure rises out of its mask (630 house) counting up to the total (700 expo-out)
     2560   new noun rises (450 house)
     4100   calendar + torn leaf slide out left (300 in) · 4400 figure + noun leave left (280 in)
     4489   kicker rolls to act 2 (420 house) · "Bodas de" slides in from +17.9fs (580 house)
     4560   material name letters rise from their mask (+30 ms each, 520 house)
     4580   sample tumbles in from the right (x 90cqw, y 15.9fs, -60 deg, 3-D, scale .88; 900 in-out + small overshoot)
     4950   contact shadow (600) · 5433 fan appears and opens on its rivet (+90 ms per strip)
     5485   sheen sweeps the tag once (1080 out) · 5633 rivet pops (350 spring)
     5600   years block (700 house) · 5985 bottom line (700 house) · 6150 date underline draws (600)
     6860   tag flips to the note (rotateY 180, 420 in-out + settle) · 9500 flips back (350)
   Hold freezes everything (local clock + .is-held). */
(() => {
  'use strict';

  const COPY = {
    kick1: 'ふたりの記念日、もうこんなに',
    kick2: (y) => `ふたりの${kanji(y)}年目は`,
    kick2Soon: 'ふたりの最初の記念日は、もうすぐ',
    white: { noun: '回のホワイトデー', label: 'ホワイトデー', note: (same) => same ? 'はじめまして、の日' : 'ふたりで、はじめての' },
    meses: { noun: '回の月記念日', label: 'はじめての月記念日', note: '付き合って1か月' },
    bodas: '結婚記念日でいえば',
    years: '年目',
    why: (k) => `どうして、「${k}」？`,
    whyWhite: 'この日も、ホワイトデー。',
    next: (days, name, yrs) => days <= 1 ? `明日はもう、*${name}*。` : `あと${days}日で、\n${yrs ? kanji(yrs) + '年目の' : ''}*${name}*。`,
    nextNone: 'この先のページは、まだ真っ白。',
    soonCount: '日',
    blank: 'まだ真っ白。これから、ふたりで書いていく。',
    since: (s) => `${s} から`,
    // a buyer's gift that is still young: day one on the leaf instead of a ホワイトデー not lived yet,
    // and the days to the first 月記念日 instead of "0回の月記念日"
    dayOne: { label: 'はじまりの日', note: 'すべてが始まった日', noun: '日、ふたりで' },
    toMonth: '日で、月記念日',
  };
  const kanji = (n) => (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n));
  const DIAS = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  const WAFU = ['睦月', '如月', '弥生', '卯月', '皐月', '水無月', '文月', '葉月', '長月', '神無月', '霜月', '師走'];
  const FONT_JA = { mincho: '"Shippori Mincho B1", "Zen Old Mincho", serif', brush: '"Yuji Syuku", "Shippori Mincho B1", serif' };
  let FONTS = 0;                                     // 1 once the Japanese faces are loaded (part of the canvas cache keys)

  const T = { drop: 2200, peel: 2250, tear: 2580, rise: 2403, count: 700, act2: 4489, sample: 4580, rivet: 5633 };   // ms, as in the CSS
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const pad2 = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const accent = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
  const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  /* ---------------------------------------------------------------- the story's numbers */
  function facts(d) {
    const n = d.n || {}, now = n.now || new Date();
    const start = d.start instanceof Date ? d.start : new Date(2023, 2, 14, 21, 30);
    const day0 = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    // ホワイトデー (14 March) lived together; day one itself was one
    let y0 = start.getFullYear(); if (new Date(y0, 2, 14) < day0) y0++;
    let whiteCount = 0; for (let y = y0; new Date(y, 2, 14, 12) <= now; y++) whiteCount++;
    const whiteDate = new Date(y0, 2, 14);
    const same = whiteDate.getTime() === day0.getTime();
    // 月記念日: monthly anniversaries, counted (as couples in Japan do) from the 告白
    const kok = (d.timeline || []).find((m) => m && m.date && /告白/.test(m.title || ''));
    const base = kok && d.ymd ? d.ymd(kok.date) : day0;
    let months = (now.getFullYear() - base.getFullYear()) * 12 + (now.getMonth() - base.getMonth()) - (now.getDate() < base.getDate() ? 1 : 0);
    months = Math.max(0, months);
    const m1 = new Date(base.getFullYear(), base.getMonth() + 1, base.getDate());
    // anniversary reached (or the next one when there is none yet)
    const A = n.anniversary || {}, cur = A.current || null, nxt = A.next || null;
    const yrs = cur ? cur.years : 0;
    const annDate = cur ? new Date(start.getFullYear() + yrs, start.getMonth(), start.getDate()) : null;
    const lived = (d.anniversaries || []).filter((a) => cur && a.years <= cur.years).slice(-4);
    const leaf = (dt, label, note) => ({ month: `${dt.getMonth() + 1}月`, wafu: WAFU[dt.getMonth()], year: dt.getFullYear(),
      era: dt.getFullYear() >= 2019 ? `令和${dt.getFullYear() - 2018 === 1 ? '元' : dt.getFullYear() - 2018}年` : '', day: dt.getDate(), wd: DIAS[dt.getDay()], label, note });
    const pad = (x) => String(x).padStart(2, '0');
    const young = !!d.custom && whiteCount === 0;          // no ホワイトデー lived yet: the leaf is day one
    const days = Math.max(1, n.days || 0);
    const toM1 = Math.max(1, Math.ceil((m1 - now) / 864e5));
    const toMonth = !!d.custom && months === 0;
    const c = d.couple || {};
    const names0 = c.names || 'ゆい & はると';
    return {
      names: names0.length > 16 && c.a && c.b ? `${String(c.a).split(/\s+/)[0]} & ${String(c.b).split(/\s+/)[0]}` : names0,
      kanjiPair: (d.couple && d.couple.kanji) || ['結', '陽'],
      span: start.getFullYear() === now.getFullYear() ? String(now.getFullYear()) : `${start.getFullYear()}–${now.getFullYear()}`,
      leafA: young ? leaf(day0, COPY.dayOne.label, COPY.dayOne.note) : leaf(whiteDate, COPY.white.label, COPY.white.note(same)),
      leafB: leaf(m1, COPY.meses.label, COPY.meses.note),
      namCount: Math.max(1, whiteCount), months,
      aBig: young ? days : Math.max(1, whiteCount), aNoun: young ? COPY.dayOne.noun : COPY.white.noun,
      bBig: toMonth ? toM1 : months, bNoun: toMonth ? COPY.toMonth : COPY.meses.noun,
      cur, nxt, yrs, lived,
      annLabel: annDate ? `${annDate.getFullYear()}.${annDate.getMonth() + 1}.${annDate.getDate()}` : '',
      annWhite: !!annDate && annDate.getMonth() === 2 && annDate.getDate() === 14,
      daysLeft: Math.max(0, A.daysLeft || 0), nextYears: A.nextYears || 0,
      sinceLabel: COPY.since(`${start.getFullYear()}.${pad(start.getMonth() + 1)}.${pad(start.getDate())}`),
    };
  }

  /* ---------------------------------------------------------------- materials, drawn in code (cached per size) */
  const ART = (window.__lcS28Art = window.__lcS28Art || {});
  const MAT = {                                      // which recipe paints each anniversary material
    紙: 'paper', 綿: 'weave', 革: 'leather', 花: 'floral', 木: 'wood', 鉄: 'iron', 銅: 'copper', 錫: 'metal',
  };
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function valueNoise(W, H, cell, seed) {           // smooth value noise in [0,1], bilinear on a coarse grid
    const R = rng(seed), gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, G = new Float32Array(gw * gh);
    for (let i = 0; i < G.length; i++) G[i] = R();
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = G[iy * gw + ix], b = G[iy * gw + ix + 1], c = G[(iy + 1) * gw + ix], e = G[(iy + 1) * gw + ix + 1];
      return lerp(lerp(a, b, sx), lerp(c, e, sx), sy);
    };
  }
  /* paints a W x H texture of the given recipe into g (already sized); returns nothing */
  function paintTexture(g, W, H, kind, seed) {
    const img = g.createImageData(W, H), D = img.data, R = rng(seed);
    const n1 = valueNoise(W, H, Math.max(8, W / 6), seed + 1), n2 = valueNoise(W, H, Math.max(3, W / 40), seed + 2);
    const put = (i, r, gg, b) => { D[i] = clamp(r, 0, 255); D[i + 1] = clamp(gg, 0, 255); D[i + 2] = clamp(b, 0, 255); D[i + 3] = 255; };
    if (kind === 'leather') {
      // pebbled full-grain: Worley creases (F2 - F1) as a height field, lit from the top left
      const cell = Math.max(3.2, W / 58), gw = Math.ceil(W / cell) + 3, gh = Math.ceil(H / cell) + 3;
      const P = new Float32Array(gw * gh * 2);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { P[(j * gw + i) * 2] = (i - 1 + .15 + R() * .7) * cell; P[(j * gw + i) * 2 + 1] = (j - 1 + .15 + R() * .7) * cell; }
      const Hh = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        const cj = Math.floor(y / cell) + 1;
        for (let x = 0; x < W; x++) {
          const ci = Math.floor(x / cell) + 1; let f1 = 1e9, f2 = 1e9;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const k = ((cj + dj) * gw + ci + di) * 2, dx = P[k] - x, dy = P[k + 1] - y, dd = dx * dx + dy * dy;
            if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
          }
          const e = Math.sqrt(f2) - Math.sqrt(f1);
          Hh[y * W + x] = smooth(0, cell * .42, e) * .85 + n2(x, y) * .15;
        }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, xl = x ? i - 1 : i, xr = x < W - 1 ? i + 1 : i, yu = y ? i - W : i, yd = y < H - 1 ? i + W : i;
        const gx = Hh[xr] - Hh[xl], gy = Hh[yd] - Hh[yu];
        const lit = clamp(.6 - (gx * .75 + gy * .75) * 1.9, 0, 1.3);
        const v = n1(x, y), cx = x / W - .5, cy = y / H - .5, vig = 1 - (cx * cx + cy * cy) * .8;
        const hi = Math.max(0, 1 - Math.hypot(cx + .18, cy + .22) * 2.2);          // soft sheen where the light hits
        const base = [lerp(112, 146, v) + hi * 30, lerp(54, 74, v) + hi * 16, lerp(26, 36, v) + hi * 6];
        const k = (.66 + .5 * lit) * (.8 + .2 * Hh[i]) * vig;
        put(i * 4, base[0] * k, base[1] * k, base[2] * k);
      }
    } else if (kind === 'wood') {
      const nw = valueNoise(W, H, Math.max(6, W / 10), seed + 5);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, w = x + nw(x, y) * W * .09 + Math.sin(y / H * 5) * W * .02;
        const ring = .5 + .5 * Math.sin(w / W * 46), fine = n2(x, y * .2);
        const k = .84 + .1 * ring + .08 * fine;
        put(i * 4, 186 * k, 136 * k, 88 * k);
      }
    } else if (kind === 'weave' || kind === 'wool') {
      const p = Math.max(2.4, W / (kind === 'wool' ? 22 : 46)), tint = kind === 'wool' ? [236, 222, 204] : [244, 240, 232];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, cx = Math.floor(x / p), cy = Math.floor(y / p), up = (cx + cy) & 1;
        const tx = (x % p) / p, ty = (y % p) / p, th = up ? Math.sin(ty * Math.PI) : Math.sin(tx * Math.PI);
        const k = .8 + .2 * th + (n2(x, y) - .5) * .08;
        put(i * 4, tint[0] * k, tint[1] * k, tint[2] * k);
      }
    } else if (kind === 'metal' || kind === 'iron' || kind === 'copper') {
      const tint = kind === 'copper' ? [204, 128, 88] : kind === 'iron' ? [128, 130, 134] : [196, 200, 206];
      for (let y = 0; y < H; y++) { const line = R(); for (let x = 0; x < W; x++) {
        const i = y * W + x, k = .78 + .14 * (1 - y / H) + (line - .5) * .06 + (n1(x, y) - .5) * .1;
        put(i * 4, tint[0] * k, tint[1] * k, tint[2] * k);
      } }
    } else {                                          // paper (and the paper-based recipes)
      const tint = kind === 'sugar' ? [250, 248, 246] : [244, 236, 222];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, k = .93 + (n1(x, y) - .5) * .06 + (n2(x, y) - .5) * .05 + (R() - .5) * .035;
        put(i * 4, tint[0] * k, tint[1] * k, tint[2] * k);
      }
    }
    g.putImageData(img, 0, 0);
    if (kind === 'paper' || kind === 'floral') {     // a few long fibres
      g.save(); g.lineCap = 'round';
      for (let f = 0; f < W * .5; f++) {
        const x = R() * W, y = R() * H, a = R() * TAU, l = W * (.03 + R() * .06);
        g.strokeStyle = `rgba(150,120,90,${(.05 + R() * .08).toFixed(3)})`; g.lineWidth = Math.max(.6, W * .0025);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * l * .5, y + Math.sin(a + .6) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      g.restore();
    }
    if (kind === 'floral') {                         // small pressed flowers
      for (let f = 0; f < 7; f++) {
        const x = W * (.2 + R() * .6), y = H * (.25 + R() * .6), r = W * (.035 + R() * .03), col = R() < .5 ? '232,128,150' : '170,140,214';
        g.strokeStyle = 'rgba(96,130,80,.7)'; g.lineWidth = Math.max(1, W * .006);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - r, y + r * 3, x + r * .4, y + r * 5); g.stroke();
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.fillStyle = `rgba(${col},.85)`; g.beginPath(); g.arc(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .5, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(240,190,80,.95)'; g.beginPath(); g.arc(x, y, r * .3, 0, TAU); g.fill();
      }
    }
    if (kind === 'sugar') {                          // crystals catching light
      for (let f = 0; f < W * .8; f++) { const x = R() * W, y = R() * H, r = W * (.002 + R() * .006);
        g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '210,200,190'},${(.5 + R() * .5).toFixed(2)})`; g.fillRect(x, y, r, r); }
    }
  }
  /* letters pressed into the material: a dark lip on the top-left and a light lip on the bottom-right */
  function deboss(g, draw, d, dark, light, fill) {
    const W = g.canvas.width, H = g.canvas.height;
    const lip = (dx, dy, col) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d');
      q.fillStyle = col; draw(q, 0, 0); q.globalCompositeOperation = 'destination-out'; draw(q, dx, dy);
      g.drawImage(c, 0, 0);
    };
    g.save(); g.fillStyle = fill; draw(g, 0, 0); g.restore();
    lip(d, d, dark); lip(-d, -d, light);
  }
  /* the sample tag: S x S px; material, years numeral, monogram, stitching, brass eyelet */
  function buildSample(S, name, years, initials, since) {
    const key = ['tag', S, name, years, initials.join(''), since, FONTS].join('|');
    if (ART[key]) return ART[key];
    const kind = MAT[name] || 'paper', dark = kind === 'leather' || kind === 'wood' || kind === 'iron' || kind === 'copper';
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), r = S * .07;
    const tex = document.createElement('canvas'); tex.width = tex.height = S;
    paintTexture(tex.getContext('2d'), S, S, kind, 2800 + years * 17);
    g.save(); rrect(g, 0, 0, S, S, r); g.clip(); g.drawImage(tex, 0, 0);
    // burnished, slightly darker edge
    const eg = g.createRadialGradient(S * .45, S * .4, S * .3, S * .5, S * .5, S * .78);
    eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, dark ? 'rgba(25,8,2,.42)' : 'rgba(90,60,30,.16)');
    g.fillStyle = eg; g.fillRect(0, 0, S, S);
    g.lineWidth = S * .018; g.strokeStyle = dark ? 'rgba(30,10,3,.45)' : 'rgba(120,90,60,.22)'; rrect(g, S * .009, S * .009, S * .982, S * .982, r * .9); g.stroke();
    g.restore();
    // stitching on an inset rounded rect
    const ins = S * .062, sr = r * .7, per = 2 * (S - 2 * ins - 2 * sr) * 2 + TAU * sr;
    const stitch = (offx, offy, col, wid) => {
      g.save(); g.setLineDash([S * .028, S * .017]); g.lineDashOffset = S * .01; g.lineCap = 'round';
      g.strokeStyle = col; g.lineWidth = wid; rrect(g, ins + offx, ins + offy, S - 2 * ins, S - 2 * ins, sr); g.stroke(); g.restore();
    };
    if (kind !== 'metal') {
      stitch(S * .0035, S * .0045, dark ? 'rgba(20,6,0,.55)' : 'rgba(90,70,50,.28)', S * .009);
      stitch(0, 0, dark ? '#E9D4AE' : '#B98F6A', S * .0075);
    }
    void per;
    // numeral and monogram pressed in
    const ink = dark ? ['rgba(18,5,0,.62)', 'rgba(255,214,170,.26)', 'rgba(30,10,2,.24)'] : ['rgba(70,45,20,.38)', 'rgba(255,255,255,.55)', 'rgba(80,55,30,.12)'];
    // the material's kanji, brushed big and pressed in (革, 紙, 綿…)
    const big = S * .5;
    deboss(g, (q, dx, dy) => { q.font = `400 ${big}px ${FONT_JA.brush}`; q.textAlign = 'center'; q.textBaseline = 'middle';
      q.fillText(name, S * .62 + dx, S * .47 + dy); }, S * .007, ink[0], ink[1], dark ? 'rgba(20,6,0,.4)' : 'rgba(80,55,30,.2)');
    const mono = `${initials[0] || ''} ・ ${initials[1] || ''}`;
    deboss(g, (q, dx, dy) => { q.textAlign = 'left'; q.textBaseline = 'alphabetic';
      q.font = `700 ${S * .074}px ${FONT_JA.mincho}`; q.fillText(mono, S * .125 + dx, S * .8 + dy);
      q.font = `700 ${S * .046}px ${FONT_JA.mincho}`; q.fillText(since, S * .125 + dx, S * .878 + dy);
      if (years) { q.textAlign = 'right'; q.font = `700 ${S * .056}px ${FONT_JA.mincho}`; q.fillText(`${kanji(years)}年目`, S * .875 + dx, S * .878 + dy); } },
      S * .003, ink[0], ink[1], 'rgba(214,176,92,.92)');            // 箔押し: the small lines are gold-foil stamped
    // brass eyelet with a real hole
    const ex = S * .155, ey = S * .155, ro = S * .052, ri = S * .03;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = S * .012; g.shadowOffsetX = S * .004; g.shadowOffsetY = S * .006;
    const bg = g.createRadialGradient(ex - ro * .35, ey - ro * .4, ro * .1, ex, ey, ro);
    bg.addColorStop(0, '#FFF0B5'); bg.addColorStop(.45, '#D9A548'); bg.addColorStop(1, '#7A5212');
    g.fillStyle = bg; g.beginPath(); g.arc(ex, ey, ro, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = 'rgba(70,40,5,.55)'; g.lineWidth = S * .004; g.beginPath(); g.arc(ex, ey, ri + S * .004, 0, TAU); g.stroke();
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(ex, ey, ri, 0, TAU); g.fill(); g.restore();
    return (ART[key] = c);
  }
  /* a swatch strip: w x h px, numeral on top, material name, hole for the rivet */
  function buildStrip(w, h, a) {
    const key = ['strip', w, h, a.years, a.name, FONTS].join('|');
    if (ART[key]) return ART[key];
    const kind = MAT[a.kanji] || 'paper', dark = kind === 'leather' || kind === 'wood' || kind === 'iron' || kind === 'copper';
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = w * .1;
    const tex = document.createElement('canvas'); tex.width = w; tex.height = h;
    paintTexture(tex.getContext('2d'), w, h, kind, 900 + a.years * 31);
    g.save(); rrect(g, 0, 0, w, h, r); g.clip(); g.drawImage(tex, 0, 0);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)');
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.restore();
    g.fillStyle = dark ? 'rgba(251,240,222,.92)' : 'rgba(23,20,18,.86)';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = `800 ${w * .34}px ${FONT_JA.mincho}`; g.fillText(String(a.years), w * .46, w * .44);
    g.font = `700 ${w * .13}px ${FONT_JA.mincho}`; g.fillText('年', w * .78, w * .44);
    // the name, written top to bottom (縦書き): the kanji in brush, then 婚式
    g.textBaseline = 'middle';
    const chars = Array.from(a.name), step = w * .2, y0 = h * .38;
    chars.forEach((ch, i) => { g.font = i === 0 ? `400 ${w * .3}px ${FONT_JA.brush}` : `700 ${w * .15}px ${FONT_JA.mincho}`;
      g.fillText(ch, w / 2, i === 0 ? y0 : y0 + w * .12 + i * step); });
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(w / 2, h * .89, w * .09, 0, TAU); g.fill(); g.restore();
    return (ART[key] = c);
  }

  /* ---------------------------------------------------------------- markup */
  function leafHTML(o, cls) {
    return `<div class="s28-leaf ${cls}">
      <div class="s28-leaf__top"><span>${o.month}<small>${o.wafu}</small></span><span>${o.year}<small>${o.era}</small></span></div>
      <div class="s28-leaf__day">${o.day}</div>
      <div class="s28-leaf__wd">${o.wd}</div>
      <i class="s28-leaf__rule"></i>
      <div class="s28-leaf__label">${o.label}</div>
      <div class="s28-leaf__note">${o.note}</div>
      <i class="s28-leaf__shade"></i>
    </div>`;
  }

  LCStories.define('s28', {
    title: 'ふたりが重ねた記念日',
    duration: 10600,
    bg: '#7E2635', ink: '#F3ECDF', tone: 'light', kitTone: 'burgundy',
    html(d) {
      const F = facts(d);
      const has = !!F.cur;
      const matName = has ? F.cur.name : (F.nxt ? F.nxt.name : '紙婚式');
      const matKanji = has ? F.cur.kanji : (F.nxt ? F.nxt.kanji : '紙');
      const letters = matName.split('').map((ch, i) => `<span class="s28-mat__l" style="--i:${i}"><span>${esc(ch)}</span></span>`).join('');
      const line = has ? (F.nxt ? COPY.next(F.daysLeft, F.nxt.name, F.nextYears) : COPY.nextNone) : COPY.next(F.daysLeft, matName, F.nextYears);
      const strips = F.lived.map((a, i) => `<div class="s28-strip" style="--i:${i};--n:${F.lived.length}"><canvas data-strip="${i}"></canvas></div>`).join('');
      const why = has ? F.cur.line : COPY.blank;
      return `
      ${(window.LCKit && LCKit.seasonHTML ? LCKit.seasonHTML(d.start, { seed: 28, z: 0, density: .7, cls: 's28-season' }) : '')}
      <div class="s28-cam">
        <i class="s28-probe" aria-hidden="true"></i>
        <i class="wa-washi wa-washi--light" aria-hidden="true"></i>
        <i class="s28-wave wa-seigaiha wa-drift" style="--wa-pat-s:16cqw;--wa-drift-t:30s" aria-hidden="true"></i>
        <div class="s28-kick k-kicker" aria-label="${esc(COPY.kick1)}"><span class="s28-kick__in"><span>${esc(COPY.kick1)}</span><span>${esc(has ? COPY.kick2(F.yrs) : COPY.kick2Soon)}</span></span></div>

        <div class="s28-cal" aria-hidden="true">
          <div class="s28-sway">
            <svg class="s28-strings" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M63.2 29.3 L36.4 38.6 M63.2 29.3 L91.2 38.6"/></svg>
            <div class="s28-board">
              <div class="s28-board__head"><span>${esc(F.names)}</span><span>${F.span}</span></div>
            </div>
            <div class="s28-pad">
              <div class="s28-leafb">${leafHTML(F.leafB, 's28-leaf--b')}</div>
              <div class="s28-stub"></div>
            </div>
            <i class="s28-nail"></i>
          </div>
          <div class="s28-flya"><div class="s28-swa"><div class="s28-peela">${leafHTML(F.leafA, 's28-leaf--a')}</div></div></div>
        </div>

        <div class="s28-n1" role="img" aria-label="${F.aBig}${F.aNoun}、${F.bBig}${F.bNoun}">
          <div class="s28-big"><span class="s28-big__a">${F.aBig}</span><span class="s28-big__b">${F.bBig}</span></div>
          <div class="s28-noun"><span class="s28-noun__a">${F.aNoun}</span><span class="s28-noun__b">${F.bNoun}</span></div>
        </div>

        <div class="s28-p2">
          <h2 class="s28-title"><span class="s28-bodas">${COPY.bodas}</span><span class="s28-mat" aria-label="${esc(matName)}">${letters}</span></h2>
          <div class="s28-count">
            <span class="s28-count__n">${has ? F.yrs : F.daysLeft}</span>
            <span class="s28-count__u">${has ? COPY.years : COPY.soonCount}</span>
            ${has ? `<span class="s28-count__d">${F.annLabel}<svg viewBox="0 0 100 12" preserveAspectRatio="none"><path pathLength="1" d="M2 7 C 22 4, 48 10, 70 6 S 92 5, 98 8"/></svg></span>` : ''}
          </div>
          <div class="s28-sample">
            <i class="s28-contact"></i>
            <div class="s28-fly"><div class="s28-tilt"><div class="s28-card">
              <div class="s28-face s28-face--front"><canvas class="s28-tag"></canvas><i class="s28-sheen"></i></div>
              <div class="s28-face s28-face--back">
                <p class="s28-why">${esc(COPY.why(matKanji))}</p>
                <p class="s28-why__t">${esc(why)}</p>
                ${has ? `<p class="s28-why__d">${F.annLabel}</p>${F.annWhite ? `<p class="s28-why__w">${COPY.whyWhite}</p>` : ''}` : ''}
                <span class="s28-why__seal">${window.LCKit ? LCKit.hanko(F.kanjiPair, { size: 'calc(9 * var(--k-fs))', rot: -6, cls: 'wa-stamp', d: '7420ms' }) : ''}</span>
              </div>
            </div></div></div>
          </div>
          <div class="s28-fan" aria-hidden="true">${strips}<i class="s28-rivet"></i></div>
          <p class="s28-line">${accent(line)}</p>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, F = facts(d);
      if (window.LCKit) LCKit.init(ctx, el);
      const reduced = !!ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const bigB = $('.s28-big__b');
      const tag = $('.s28-tag'), stripCvs = [...el.querySelectorAll('[data-strip]')];
      const matKanji = F.cur ? F.cur.kanji : (F.nxt ? F.nxt.kanji : '紙');
      const from = F.bBig > 3 ? Math.max(1, Math.round(F.bBig * .62)) : 0;
      let L = null, artOK = false;

      function layout() {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const fs = Math.min(r.width / 100, r.height / 200), shift = ($('.s28-probe') || {}).offsetHeight || 0;
        const hs = (r.height - shift) / fs;              // usable height, in fs, below the chrome
        el.style.setProperty('--s28-q', clamp((216.4 - hs) / 24, 0, 1.4).toFixed(3));
        L = { fs };
        if (!artOK) return true;                     // the materials are painted once the wipe is over (no jank at t = 0)
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const tr = tag.getBoundingClientRect();
        const S = Math.round((tag.offsetWidth || tr.width) * dpr);
        if (S > 8) {
          const art = buildSample(S, matKanji, F.cur ? F.yrs : 0, F.kanjiPair, F.sinceLabel);
          tag.width = tag.height = S; tag.getContext('2d').drawImage(art, 0, 0);
        }
        stripCvs.forEach((cv, i) => {
          const a = F.lived[i]; if (!a) return;
          const w = Math.round(cv.offsetWidth * dpr), h = Math.round(cv.offsetHeight * dpr);
          if (w < 4 || h < 4) return;
          const art = buildStrip(w, h, a); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(art, 0, 0);
        });
        return true;
      }

      let shown = -1;
      function frame(t) {
        // count-up of the second figure, in step with its rise
        let v = F.bBig;
        if (!reduced) {
          const p = clamp((t - T.rise) / T.count, 0, 1), e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
          v = Math.round(lerp(from, F.bBig, e));
        }
        if (v !== shown) { shown = v; bigB.textContent = v; }
      }

      let t = 0;
      if (layout()) frame(0);
      // the canvas text is Japanese: load the faces (lazy, by unicode-range) and repaint once they are in
      if (!FONTS && document.fonts && document.fonts.load) {
        const txt = (F.lived.map((a) => a.name).join('') + matKanji + F.kanjiPair.join('') + '年目・から0123456789.');
        Promise.all([
          document.fonts.load(`400 40px ${FONT_JA.brush}`, txt),
          document.fonts.load(`800 40px ${FONT_JA.mincho}`, txt),
          document.fonts.load(`700 40px ${FONT_JA.mincho}`, txt),
          document.fonts.load(`600 40px ${FONT_JA.mincho}`, txt),
        ]).catch(() => null).then(() => { FONTS = 1; if (el.isConnected) layout(); });
      }
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => { if (layout()) frame(t); });
        ro.observe(el); ctx.on('leave', () => ro.disconnect());
      }
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      // sound: the leaf rips off the nail pad, the material sample lands, its rivet snaps, the tag turns over
      const cues = reduced ? [] : [[T.tear - 40, 'pagetear'], [4950, 'deal', { gain: 0.75 }], [T.rivet, 'click', { gain: 0.8, rate: 0.9 }], [6860, 'page', { gain: 0.4, rate: 1.2 }]];
      ctx.frame((dt) => {
        if (ctx.holding) return;
        const t0 = t; t += dt;
        cues.forEach(([at, s, o]) => { if (t0 < at && t >= at) ctx.sfx(s, o); });
        if (!L && !layout()) return;
        if (!artOK && t >= 1000) { artOK = true; layout(); }
        frame(t);
      });
    },
  });
})();
