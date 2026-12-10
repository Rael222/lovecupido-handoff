/* Love Cupido · stories · s26 · 太陽をめぐった回数 (auto, 9 s, circle-bl wipe)
   Japanese edition: gold Sun, silver orbit, the orbit ring marked with the 二十四節気 (24 solar terms) as fine
   ticks (春分 / 夏至 / 秋分 / 冬至 longer and the last three named); 「出会った日」 sits at 啓蟄, the wedge is 「告白」.
   Night space. The Sun with the orbit seen in perspective; the Earth leaves the "Dia 1" point and runs the
   laps since the party (one thin ring per lap, creeping outward), the big lap counter ticks on every lap and
   the km line counts with it, then keeps counting live. A yellow wedge marks where the Earth was on the day
   of the "pedido" (a quarter of a lap). The camera pulls out: the orbit shrinks into the Sun, the stars fly
   away and a spiral galaxy lands, with the Sun as a tiny ring on one of its arms.
   Motion (reference-measured, t = 0 = start of the wipe):
     0 content settles 1.045 -> 1 (1140) · 274 unit slides in (-2.6cqw, 600 house)
     620 -> 3020 Earth travels laps x 360 deg ccw, cubic-bezier(.45,0,.1,1); km follows, then +29.78 km/s
     699 Earth tag fades in (year = start year + whole laps; "Hoje" at the end) · lap numeral pops each lap
     memory tag appears when the Earth passes the memory date · 3100 -> 3550 yellow line top -> Sun -> memory,
       3450 arc + wedge fill · 3300 line 1 words (48 ms/word) · 4385 tags converge and fade
     4650 -> 5450 orbit shrinks into the Sun (log scale, ease-in) · 4769 near stars scale .45 + fade (1390)
     4869 head block leaves (-6.2fs, 750) · 5100 far stars come in · 5784 Sun ring travels to its arm
     6469 galaxy lands: scale 20x -> 1 in log space (800, .35,.45,.7,1), opacity 450 · line 1 out (450)
     6600 line 2 words · 6887 Sun tag · then the galaxy turns slowly (-2 deg/s). Hold freezes everything. */
(() => {
  'use strict';

  const COPY = {
    kicker: 'あの夜から、地球は太陽のまわりを',
    kickerC: 'はじまりの日から、地球は太陽のまわりを',       // a buyer's gift (no "that night" to speak of)
    unitPart: '1周のうち',                                  // first year: the share of the first lap
    unitBig: '周',
    unitSub: 'ふたりを乗せて',
    km: '休まずに、宇宙を旅してきた',
    day1: '出会った日',
    today: '今日',
    memTitle: '告白',
    say1: (q) => `*告白の日、*地球はまだ*${q}*\nしか進んでいなかった。`,
    say1At: (title, q) => `*${title ? '「' + title + '」の日' : 'その日'}、*地球は*${q}*\nを進んでいた。`,
    say1None: (part) => part ? '*1周*に、ちょうど1年。\nふたりの旅は、まだはじまったばかり。' : '*1周*に、ちょうど1年。\nつぎの1周も、もう始まっている。',
    labelPart: (pct, km) => `はじまりの日から、地球は太陽のまわりを1周のうち${pct}%。ふたりを乗せて、${km}km、休まずに宇宙を旅してきた。`,
    say2: '遠くから見れば、ふたりは小さな点。\nでも、すべては*ここ*で起きた。',
    sun: '太陽',
    arm: 'オリオン腕',
    yr: (y) => `${y}年`,
    label: (laps, km) => `あの夜から、地球は太陽のまわりを${laps}周。ふたりを乗せて、${km}km、休まずに宇宙を旅してきた。`,
  };
  /* 二十四節気 from 春分 (solar longitude 0°), every 15° */
  const SEKKI = ['春分', '清明', '穀雨', '立夏', '小満', '芒種', '夏至', '小暑', '大暑', '立秋', '処暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '啓蟄'];
  const EQ2023 = Date.UTC(2023, 2, 20, 21, 24);                    // 春分 2023 (3月21日 06:24 JST)
  const YEAR_MS = 365.2422 * 864e5;
  const md = (dt) => `${dt.getMonth() + 1}月${dt.getDate()}日`;
  const TAU = Math.PI * 2;

  /* ---------------------------------------------------------------- helpers */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t, dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || !d) break; t -= e / d; }
      t = clamp(t, 0, 1); return sy(t);
    };
  }
  const E_ORBIT = bez(.45, 0, .1, 1), E_GAL = bez(.35, .45, .7, 1), E_LINE = bez(.65, 0, .35, 1), E_OUT = bez(.16, 1, .3, 1);
  const E_HERO = bez(.3, .55, .25, 1);
  const seeded = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const gauss = (rnd) => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  const nf = (n) => Math.round(n).toLocaleString('ja-JP');
  /* 2338401797 -> 23億3840万1797 (units as small spans) */
  const kmParts = (n) => {
    n = Math.max(0, Math.round(n));
    const oku = Math.floor(n / 1e8), man = Math.floor((n % 1e8) / 1e4), r = n % 1e4;
    if (!oku && !man) return String(r);
    return (oku ? `${oku}<small>億</small>` : '') + `${man}<small>万</small>` + String(r).padStart(4, '0');
  };
  const kmText = (n) => kmParts(n).replace(/<\/?small>/g, '');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lapsOf = (n) => Math.max(.2, typeof n.laps === 'number' ? n.laps : 3.5);
  /* the headline figure: whole laps, or (a buyer's first year) the share of the first lap, from d.n.laps */
  function lapFigure(d, n) {
    const laps = Math.max(0, typeof n.laps === 'number' ? n.laps : 3.5);
    if (d.custom && laps < 1) return { part: true, pct: Math.min(99, Math.max(1, Math.round(laps * 100))) };
    return { part: false, pct: 0 };
  }

  /* ---------------------------------------------------------------- cached art (built once per page) */
  const ART = (window.__lcS26Art = window.__lcS26Art || {});

  function sunSprite() {                       // disc radius 150 px inside a 760 px sprite (glow to ~2.5x)
    if (ART.sun) return ART.sun;
    const S = 760, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), m = S / 2, R = 150, rnd = seeded(2603);
    let gr = g.createRadialGradient(m, m, R * .7, m, m, R * 2.5);
    gr.addColorStop(0, 'rgba(255,206,110,.7)'); gr.addColorStop(.22, 'rgba(255,178,80,.26)');
    gr.addColorStop(.55, 'rgba(255,140,60,.06)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.save(); g.beginPath(); g.arc(m, m, R, 0, TAU); g.clip();
    gr = g.createRadialGradient(m - R * .28, m - R * .3, R * .05, m, m, R);
    gr.addColorStop(0, '#FFFBEA'); gr.addColorStop(.36, '#FFEAA6'); gr.addColorStop(.7, '#FFC867'); gr.addColorStop(1, '#F6A043');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {             // granulation
      const a = rnd() * TAU, rr = Math.sqrt(rnd()) * R, x = m + Math.cos(a) * rr, y = m + Math.sin(a) * rr, s = 2 + rnd() * 5;
      g.fillStyle = rnd() < .5 ? `rgba(255,250,225,${.05 + rnd() * .08})` : `rgba(190,90,20,${.04 + rnd() * .07})`;
      g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    }
    gr = g.createRadialGradient(m, m, R * .55, m, m, R);          // limb darkening
    gr.addColorStop(0, 'rgba(160,60,10,0)'); gr.addColorStop(.8, 'rgba(170,70,15,.18)'); gr.addColorStop(1, 'rgba(150,50,10,.5)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.restore();
    gr = g.createRadialGradient(m, m, R * .96, m, m, R * 1.12);   // soft rim
    gr.addColorStop(0, 'rgba(255,214,130,.55)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(m, m, R * 1.12, 0, TAU); g.fill();
    return (ART.sun = { c, R, S });
  }

  function starField(w, h, n, seed, big) {      // one canvas of stars (CSS px w x h, backing x dpr)
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d'), rnd = seeded(seed); g.scale(dpr, dpr);
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, k = rnd();
      const r = big ? (k < .82 ? .45 + rnd() * .5 : k < .97 ? .9 + rnd() * .6 : 1.4 + rnd() * .8) : .35 + rnd() * .5;
      const tint = rnd(), col = tint < .14 ? '255,218,175' : tint < .32 ? '196,214,255' : '255,255,255';
      const a = big ? (.45 + rnd() * .55) : (.3 + rnd() * .5);
      if (r > .95) {
        const gr = g.createRadialGradient(x, y, 0, x, y, r * 5);
        gr.addColorStop(0, `rgba(${col},${a * .55})`); gr.addColorStop(.3, `rgba(${col},${a * .16})`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 5, 0, TAU); g.fill();
      }
      g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    return c;
  }

  /* procedural spiral galaxy, face-on, 1400 px: built in chunks so no frame stalls */
  const GB = .28, GR0 = .12;                                         // log spiral r = GR0 R e^(GB th)
  function galaxyBuilder() {
    if (ART.gal) return { done: true, canvas: ART.gal };
    const N = 1400, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), m = N / 2, R = N * .46, rnd = seeded(140323);
    const R0 = R * GR0, TH = Math.log(1 / GR0) / GB;
    const armPt = (k, th) => [R0 * Math.exp(GB * th), th + k * Math.PI];
    const steps = [];
    steps.push(() => {                                               // diffuse disk + warm core haze
      let gr = g.createRadialGradient(m, m, 0, m, m, R * 1.05);
      gr.addColorStop(0, 'rgba(255,210,150,.42)'); gr.addColorStop(.12, 'rgba(240,196,150,.2)');
      gr.addColorStop(.35, 'rgba(170,178,215,.08)'); gr.addColorStop(.75, 'rgba(110,120,160,.035)'); gr.addColorStop(1, 'rgba(80,90,130,0)');
      g.fillStyle = gr; g.fillRect(0, 0, N, N);
    });
    for (let k = 0; k < 2; k++) {
      steps.push(() => {                                             // nebulous arm haze (soft blobs)
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 700; i++) {
          const th = Math.pow(rnd(), .8) * TH, [r, a] = armPt(k, th), s = (.045 + .08 * r / R) * R;
          const x = m + Math.cos(a) * r + gauss(rnd) * s * .45, y = m + Math.sin(a) * r + gauss(rnd) * s * .45, rad = s * (.7 + rnd() * .8);
          const gr = g.createRadialGradient(x, y, 0, x, y, rad), w = r / R;
          gr.addColorStop(0, w < .3 ? `rgba(230,205,170,${.04 + rnd() * .025})` : `rgba(196,204,228,${.03 + rnd() * .025})`); gr.addColorStop(1, 'rgba(180,190,220,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
        }
        g.globalCompositeOperation = 'source-over';
      });
      for (let part = 0; part < 3; part++) {
        steps.push(() => {                                           // arm stars
          g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 6500; i++) {
            const th = Math.pow(rnd(), .85) * TH, [r, a0] = armPt(k, th), sp = (.03 + .085 * r / R) * R;
            const off = gauss(rnd) * sp, a = a0 + gauss(rnd) * .06, x = m + Math.cos(a) * r - Math.sin(a) * off, y = m + Math.sin(a) * r + Math.cos(a) * off;
            const q = rnd(), w = r / R;
            if (q < .006) { g.fillStyle = `rgba(255,160,190,${.3 + rnd() * .25})`; g.beginPath(); g.arc(x, y, 1.4 + rnd() * 1.4, 0, TAU); g.fill(); continue; }
            if (q < .016) {
              const rad = 1.4 + rnd() * 1.8, gr = g.createRadialGradient(x, y, 0, x, y, rad * 2.4);
              gr.addColorStop(0, 'rgba(240,244,255,.75)'); gr.addColorStop(.4, 'rgba(210,220,250,.22)'); gr.addColorStop(1, 'rgba(190,205,250,0)');
              g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad * 2.4, 0, TAU); g.fill(); continue;
            }
            const s = .9 + rnd() * 1.4, v = (200 + rnd() * 40) | 0;
            g.fillStyle = w < .26 ? `rgba(255,${(214 + rnd() * 24) | 0},${(170 + rnd() * 30) | 0},${.07 + rnd() * .18})` : `rgba(${v},${(v + 6) | 0},${Math.min(255, v + 26)},${.05 + rnd() * .19})`;
            g.fillRect(x, y, s, s);
          }
          g.globalCompositeOperation = 'source-over';
        });
      }
    }
    steps.push(() => {                                               // field stars between the arms
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8000; i++) {
        const r = Math.min(R * 1.02, -Math.log(1 - rnd() * .985) * R * .28), a = rnd() * TAU, s = .8 + rnd() * 1.1;
        g.fillStyle = `rgba(220,224,245,${.05 + rnd() * .14})`; g.fillRect(m + Math.cos(a) * r, m + Math.sin(a) * r, s, s);
      }
      g.globalCompositeOperation = 'source-over';
    });
    steps.push(() => {                                               // dust lanes on the inner edge of each arm
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 1300; i++) {
          const th = .6 + rnd() * (TH - .6), [r, a0] = armPt(k, th), a = a0 - .17 - rnd() * .1, s = (.008 + .022 * r / R) * R;
          const x = m + Math.cos(a) * r + gauss(rnd) * s, y = m + Math.sin(a) * r + gauss(rnd) * s;
          g.fillStyle = `rgba(6,5,12,${.05 + rnd() * .09})`; g.beginPath(); g.arc(x, y, s * (.6 + rnd()), 0, TAU); g.fill();
        }
      }
    });
    steps.push(() => {                                               // bulge + bar
      g.globalCompositeOperation = 'lighter';
      g.save(); g.translate(m, m); g.rotate(.55);
      for (let i = 0; i < 11000; i++) {
        const x = gauss(rnd) * R * .11, y = gauss(rnd) * R * .062, s = .8 + rnd() * 1.4;
        g.fillStyle = `rgba(255,${(204 + rnd() * 30) | 0},${(140 + rnd() * 40) | 0},${.07 + rnd() * .2})`; g.fillRect(x, y, s, s);
      }
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * .24);
      gr.addColorStop(0, 'rgba(255,244,214,.9)'); gr.addColorStop(.2, 'rgba(255,212,145,.5)'); gr.addColorStop(.55, 'rgba(235,170,100,.15)'); gr.addColorStop(1, 'rgba(220,150,90,0)');
      g.scale(1.5, .78); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * .24, 0, TAU); g.fill();
      g.restore(); g.globalCompositeOperation = 'source-over';
    });
    steps.push(() => {                                               // soft glow pass (downsample -> upsample)
      const q = document.createElement('canvas'); q.width = q.height = N / 7;
      const qg = q.getContext('2d'); qg.drawImage(c, 0, 0, q.width, q.height);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .32; g.imageSmoothingQuality = 'high';
      g.drawImage(q, 0, 0, N, N); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    });
    let i = 0;
    return {
      done: false, canvas: null,
      step(n) { for (let j = 0; j < n && i < steps.length; j++) steps[i++](); if (i >= steps.length) { this.done = true; this.canvas = ART.gal = c; } return this.done; },
    };
  }
  // where the Sun sits in the face-on galaxy (fraction of the canvas from the centre): on arm 0 at ~.4 R
  const GAL_SUN = (() => { const R = .46, r = R * .44, th = Math.log(r / (R * GR0)) / GB; return { r, a: th + .02 }; })();

  /* ---------------------------------------------------------------- story */
  LCStories.define('s26', {
    title: '太陽をめぐった回数',
    duration: 9000,
    bg: '#0B0D16', ink: '#F3ECDF', tone: 'light', kitTone: 'night',
    html(d) {
      const n = d.n || {};
      const start = d.start || new Date(2023, 2, 14, 21, 30);
      const laps = lapsOf(n);
      const mem = memory(d, start);
      const fig = lapFigure(d, n);
      const kicker = d.custom ? COPY.kickerC : COPY.kicker;
      const say1 = mem.none ? COPY.say1None(fig.part) : mem.own ? COPY.say1At(mem.title, mem.phrase) : COPY.say1(mem.phrase);
      const sayLabel = (s) => esc(s.replace(/[*\n]/g, ''));
      const label = fig.part ? COPY.labelPart(fig.pct, kmText(n.kmSpace || 0)) : COPY.label(Math.floor(laps), kmText(n.kmSpace || 0));
      return `
      <div class="s26-cam">
        <div class="s26-sky s26-sky--far" aria-hidden="true"></div>
        <div class="s26-sky s26-sky--near" aria-hidden="true">
          ${[[12, 18, -.4], [83, 12, -1.6], [70, 31, -2.3], [9, 47, -.9], [91, 58, -2.8], [22, 76, -1.2], [64, 88, -2], [38, 6, -3]].map(([x, y, p]) =>
            `<i class="s26-tw" style="left:${x}%;top:${y}%;--k-phase:${p}s"></i>`).join('')}
        </div>
        <canvas class="s26-gal" aria-hidden="true"></canvas>
        <canvas class="s26-orb" aria-hidden="true"></canvas>
        <div class="s26-tags" aria-hidden="true">
          <span class="s26-tag s26-tag--day1"><b>${COPY.day1}</b><span>${start.getFullYear()}年${md(start)} · ${(n.dayOne && n.dayOne.season && n.dayOne.season.sekki && n.dayOne.season.sekki.name) || '啓蟄'}</span></span>
          <span class="s26-tag s26-tag--yr"></span>
          <span class="s26-tag s26-tag--earth"><span class="s26-pill">${COPY.yr(start.getFullYear())}</span></span>
          <span class="s26-tag s26-tag--mem"${mem.none ? ' hidden' : ''}>${mem.none ? '' : `<b>${esc(mem.tag || (mem.own ? '思い出' : COPY.memTitle))}</b><span>${mem.label}</span>`}</span>
          <span class="s26-tag s26-tag--sun"><span class="s26-sunin"><b>${COPY.sun}</b><span>${esc((d.cosmos && d.cosmos.arm) || COPY.arm)}</span></span></span>
        </div>
        <div class="s26-drift">
          <div class="s26-head" role="text" aria-label="${esc(d.custom ? label.replace(COPY.kicker, kicker) : label)}">
            <p class="k-kicker s26-kick wa-ink-in" style="--d:120ms;--k-dur:1.1s">${kicker}</p>
            <div class="s26-lap">
              <span class="s26-num"${String(fig.part ? fig.pct : Math.floor(laps)).length > 1 ? ' style="font-size:calc(29 * var(--k-fs))"' : ''}>${LCKit.hanabiHTML ? LCKit.hanabiHTML({ x: '50%', y: '52%', size: '52cqw', color: '#F2D58A', color2: '#FBF8F1', count: 22, d: '3060ms', seed: 26 }) : ''}<span class="s26-num__d">0</span></span>
              <span class="s26-unit"><b>${fig.part ? '%' : COPY.unitBig}</b><span>${fig.part ? COPY.unitPart + '、<br>' + COPY.unitSub : COPY.unitSub}</span></span>
            </div>
            <p class="s26-km wa-ink-in" style="--d:720ms;--k-dur:1.2s"><span class="s26-km__n">0</span><span class="s26-km__u">km</span><span class="s26-km__t">${COPY.km}</span></p>
          </div>
        </div>
        <div class="s26-drift s26-drift--foot">
          <div class="s26-foot">
            <p class="s26-say s26-say--1 k-words wa-sumi" style="--wd:3300ms;--ws:48ms" aria-label="${sayLabel(say1)}">${LCKit.wordsHTML(say1)}</p>
            <p class="s26-say s26-say--2 k-words wa-sumi" style="--wd:6600ms;--ws:46ms" aria-label="${sayLabel(COPY.say2)}">${LCKit.wordsHTML(COPY.say2)}</p>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, n = d.n || {};
      if (window.LCKit) LCKit.init(ctx, el);
      const start = d.start || new Date(2023, 2, 14, 21, 30);
      const LAPS = lapsOf(n), FIG = lapFigure(d, n), KM = n.kmSpace || 0, Y0 = start.getFullYear();
      const mem = memory(d, start);
      const reduced = !!ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const cv = $('.s26-orb'), g = cv.getContext('2d'), galCv = $('.s26-gal');
      const numEl = $('.s26-num__d'), kmEl = $('.s26-km__n');
      const T = { day1: $('.s26-tag--day1'), yr: $('.s26-tag--yr'), earth: $('.s26-tag--earth'), mem: $('.s26-tag--mem'), sun: $('.s26-tag--sun') };
      const pill = T.earth.firstElementChild;
      const sun = sunSprite();

      /* -------- layout (read once, again on resize) */
      let L = null;
      const TILT = 37 * Math.PI / 180, CT = Math.cos(TILT), ST = Math.sin(TILT);
      function layout() {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const W = r.width, H = r.height, fs = Math.min(W / 100, H / 200), dpr = Math.min(2, window.devicePixelRatio || 1);
        const hs = H / fs;
        // the Sun sits lower when the player chrome pushes the head block down (landscape / squat stages)
        const head = $('.s26-head'), headB = head ? head.offsetTop + head.offsetHeight : 0;
        const Sy = Math.max((113 + Math.min(0, hs - 216.4) * .5) * fs, headB + 38 * fs);
        L = { W, H, fs, dpr, Sx: W / 2, Sy, R0: 37.5 * fs, dR: 1.2 * fs, D: 80 * fs, sunR: 13.6 * fs, earthR: 2.5 * fs };
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        el.style.setProperty('--s26-ox', (L.Sx / W * 100).toFixed(2) + '%');
        el.style.setProperty('--s26-oy', (L.Sy / H * 100).toFixed(2) + '%');
        // star layers
        const near = $('.s26-sky--near'), far = $('.s26-sky--far');
        [[near, 820, 26, true], [far, 1300, 31, false]].forEach(([box, cnt, seed, big]) => {
          const old = box.querySelector('canvas'); if (old) old.remove();
          const bw = W * 1.3, bh = H * 1.3, s = starField(bw, bh, Math.round(cnt * (W * H) / (390 * 844)), seed, big);
          s.className = 's26-stars'; box.insertBefore(s, box.firstChild);
        });
        // galaxy element: 150fs square centred at (50 %, Gy)
        L.G = 168 * fs; L.Gx = W / 2; L.Gy = (125 + Math.min(0, hs - 216.4) * .45) * fs;
        galCv.style.width = galCv.style.height = L.G + 'px';
        if (ART.gal && !galCv.__drawn) paintGal();
        return true;
      }
      function paintGal() {
        if (!ART.gal) return;
        galCv.width = galCv.height = ART.gal.width;
        galCv.getContext('2d').drawImage(ART.gal, 0, 0); galCv.__drawn = true;
      }

      /* -------- projection of the orbit plane (top = far side) */
      const rOf = (th) => L.R0 + L.dR * th / TAU;                 // spiral: rings creep outward lap by lap
      function P(th, r) {                                          // th: 0 = top, ccw on screen
        const px = -r * Math.sin(th), py = r * Math.cos(th), Y = py * CT, Z = py * ST, k = L.D / (L.D + Z);
        return { x: L.Sx + px * k, y: L.Sy - Y * k, k };
      }
      const MEM_TH = mem.frac * TAU;
      const TOTAL = LAPS * TAU;
      // 二十四節気 on the orbit: angle 0 = day one; the solar longitude of day one comes from the real instant
      const inst = +((d.dayOne && d.dayOne.instant) || start);
      const lam0 = ((360 * (inst - EQ2023) / YEAR_MS) % 360 + 360) % 360;
      const sekki = SEKKI.map((name, k) => {
        const a = (((15 * k - lam0) % 360 + 360) % 360) * Math.PI / 180;
        return { name, a, major: k % 6 === 0, mid: k % 6 === 3, label: k % 6 === 0 && a > .35 && a < TAU - .35 };
      });
      const FONT = '"Shippori Mincho B1", "Zen Old Mincho", serif';
      if (document.fonts && document.fonts.load) document.fonts.load(`600 20px ${FONT}`, '夏至秋分冬至').catch(() => {});

      /* -------- the timeline as a pure function of the local clock */
      const orbitP = (t) => reduced ? 1 : E_ORBIT((t - 620) / 2400);
      const zoomZ = (t) => { if (reduced) return 1; const u = clamp((t - 4650) / 800, 0, 1); return Math.exp(-3.6 * Math.pow(u, 1.8)); };

      let lastLap = -1, lastYearTxt = '', lastYr = '', lastKm = '';
      function setTag(elT, x, y, ax, ay, op) {
        elT.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(${ax}%,${ay}%)`;
        elT.style.opacity = op.toFixed(3);
      }

      function draw(t) {
        if (!L) return;
        const { W, H, fs, dpr, Sx, Sy } = L;
        const p = orbitP(t), th = p * TOTAL, z = zoomZ(t);
        const lapsDone = Math.floor(p * LAPS + 1e-6);
        const landed = reduced || t >= 3020;
        // tags fade + converge (ref 4385 -> 5069)
        const tagOut = reduced ? (t >= 4800 ? clamp((t - 4800) / 400, 0, 1) : 0) : clamp((t - 4385) / 680, 0, 1);
        const tagA = 1 - tagOut * tagOut;
        const conv = (q) => ({ x: Sx + (q.x - Sx) * z, y: Sy + (q.y - Sy) * z });
        const orbA = reduced ? 1 - clamp((t - 4800) / 500, 0, 1) : 1;

        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
        g.setTransform(dpr * z, 0, 0, dpr * z, dpr * Sx * (1 - z), dpr * Sy * (1 - z));
        g.globalAlpha = orbA;
        const lw = (px) => px / Math.max(z, .05);

        if (z > .06) {
          g.globalAlpha = orbA * clamp((z - .06) / .2, 0, 1);
          // faint dotted guide + ticks
          const rOut = rOf(TOTAL) + 2.2 * fs;
          const ga = reduced ? .5 : clamp(t / 700, 0, 1);
          g.fillStyle = `rgba(243,241,255,${.2 * ga})`;
          for (let a = 0; a < TAU; a += TAU / 150) { const q = P(a, rOut - .9 * fs); g.fillRect(q.x - .6, q.y - .6, 1.2, 1.2); }
          g.lineWidth = lw(1);
          [false, true].forEach((gold) => {                           // 24 solar terms: fine silver ticks, the 4 seasons in gold
            g.strokeStyle = gold ? `rgba(229,194,122,${.9 * ga})` : `rgba(226,228,240,${.55 * ga})`; g.lineWidth = lw(gold ? 1.4 : 1);
            g.beginPath();
            sekki.forEach((s) => {
              if (s.major !== gold) return;
              const len = (s.major ? 3.2 : s.mid ? 2.1 : 1.2) * fs, q1 = P(s.a, rOut), q2 = P(s.a, rOut + len);
              g.moveTo(q1.x, q1.y); g.lineTo(q2.x, q2.y);
            });
            g.stroke();
          });
          g.font = `600 ${(2.55 * fs).toFixed(1)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillStyle = `rgba(229,194,122,${.82 * ga})`;
          sekki.forEach((s) => {
            if (!s.label) return;
            const q = P(s.a, rOut + 6.2 * fs), half = 2.8 * fs;
            g.fillText(s.name, clamp(q.x, half + 2.5 * fs, W - half - 2.5 * fs), q.y);
          });

          // spiral trail: older laps dimmer, the newest arc bright
          if (th > .002) {
            const seg = 6 * Math.PI / 180;
            for (let a = 0; a < th; a += seg) {
              const b = Math.min(th, a + seg + .002), age = th - b;
              const alpha = landed ? (.22 + .5 * Math.exp(-age / (TAU * .9))) : (.2 + .72 * Math.exp(-age / (TAU * .55)));
              g.strokeStyle = `rgba(250,248,255,${alpha.toFixed(3)})`;
              g.lineWidth = lw(age < TAU * .8 ? 1.5 : 1);
              g.beginPath();
              for (let s = a; s <= b + 1e-4; s += Math.PI / 90) { const q = P(s, rOf(s)); s === a ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y); }
              const qe = P(b, rOf(b)); g.lineTo(qe.x, qe.y); g.stroke();
            }
          }

          // memory wedge: line top -> Sun -> memory point, then the arc + fill
          const A = P(0, L.R0), B = P(MEM_TH, rOf(MEM_TH));
          const lp = reduced ? 1 : E_LINE((t - 3100) / 450);
          if (lp > 0 && !mem.none) {
            const l1 = Math.hypot(A.x - Sx, A.y - Sy), l2 = Math.hypot(B.x - Sx, B.y - Sy), want = lp * (l1 + l2);
            const fp = reduced ? 1 : E_OUT((t - 3450) / 700);
            if (fp > 0) {                                            // sector fill + highlighted arc
              g.fillStyle = `rgba(237,177,42,${(.13 * fp).toFixed(3)})`;
              g.beginPath(); g.moveTo(Sx, Sy);
              for (let s = 0; s <= MEM_TH * fp + 1e-4; s += Math.PI / 120) { const q = P(s, rOf(s)); g.lineTo(q.x, q.y); }
              g.closePath(); g.fill();
              g.strokeStyle = 'rgba(237,190,80,.95)'; g.lineWidth = lw(2);
              g.beginPath();
              for (let s = 0; s <= MEM_TH * fp + 1e-4; s += Math.PI / 120) { const q = P(s, rOf(s)); s === 0 ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y); }
              g.stroke();
            }
            g.strokeStyle = '#E5C27A'; g.lineWidth = lw(1.3);
            g.beginPath(); g.moveTo(A.x, A.y);
            if (want <= l1) g.lineTo(lerp(A.x, Sx, want / l1), lerp(A.y, Sy, want / l1));
            else { g.lineTo(Sx, Sy); const f = (want - l1) / l2; g.lineTo(lerp(Sx, B.x, f), lerp(Sy, B.y, f)); }
            g.stroke();
          }
          // memory dot once the Earth has passed it
          if (th >= MEM_TH && !mem.none) {
            const ma = reduced ? 1 : clamp((t - memAt) / 300, 0, 1);
            g.fillStyle = `rgba(237,190,80,${ma})`; g.beginPath(); g.arc(B.x, B.y, 1.25 * fs * B.k, 0, TAU); g.fill();
          }
          // Dia 1 point + leader, "+" marker
          g.fillStyle = 'rgba(250,248,255,.95)'; g.beginPath(); g.arc(A.x, A.y, .9 * fs * A.k, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(243,241,255,.55)'; g.lineWidth = lw(1);
          g.beginPath(); g.moveTo(A.x - 1.2 * fs, A.y - 7.4 * fs); g.lineTo(A.x - .1 * fs, A.y - 1.4 * fs); g.stroke();
          if (lapsDone >= 1) {
            const Aout = P(0, rOf(Math.min(th, TOTAL)));
            g.beginPath(); g.moveTo(Aout.x - 1.1 * fs, Aout.y); g.lineTo(Aout.x + 1.1 * fs, Aout.y); g.moveTo(Aout.x, Aout.y - 1.1 * fs); g.lineTo(Aout.x, Aout.y + 1.1 * fs); g.stroke();
          }
        }

        // the Sun (min 1.4 px dot when far away)
        const gal = galState(t);
        g.globalAlpha = orbA;
        const heroDot = reduced ? false : t >= 5450;
        if (!heroDot) {
          const sr = Math.max(L.sunR, 1.2 / z), sw = sr * sun.S / sun.R;
          g.drawImage(sun.c, Sx - sw / 2, Sy - sw / 2, sw, sw);
        }

        // the Earth, lit from the Sun
        if (z > .04) {
          const e = P(th, rOf(th)), er = L.earthR * e.k;
          const ux = Sx - e.x, uy = Sy - e.y, ul = Math.hypot(ux, uy) || 1;
          const lx = e.x + ux / ul * er * .5, ly = e.y + uy / ul * er * .5;
          const gr = g.createRadialGradient(lx, ly, er * .05, e.x, e.y, er * 1.05);
          gr.addColorStop(0, '#B9E0FF'); gr.addColorStop(.35, '#4C8EF0'); gr.addColorStop(.75, '#1D3F96'); gr.addColorStop(1, '#0A1838');
          g.fillStyle = gr; g.beginPath(); g.arc(e.x, e.y, er, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(150,200,255,.55)'; g.lineWidth = lw(.7); g.stroke();
          // Earth tag leader
          if (T.__eq) { g.strokeStyle = `rgba(243,241,255,${.5 * tagA * clamp((t - 699) / 75, 0, 1)})`; g.lineWidth = lw(1); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(T.__eq.x, T.__eq.y); g.stroke(); }
          T.__e = e;
        }
        g.globalAlpha = 1;
        g.setTransform(1, 0, 0, 1, 0, 0);

        // ---- the Sun ring after the pull-out, travelling to its arm, then riding the galaxy
        let hx = Sx, hy = Sy;
        if (gal) { hx = gal.sx; hy = gal.sy; }
        const ringA = reduced ? clamp((t - 5000) / 500, 0, 1) : clamp((t - 5250) / 350, 0, 1);
        if (ringA > 0) {
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (heroDot || (reduced && gal)) { const sw = .5 * fs * sun.S / sun.R; g.globalAlpha = reduced ? ringA : 1; g.drawImage(sun.c, hx - sw / 2, hy - sw / 2, sw, sw); g.globalAlpha = 1; }
          g.strokeStyle = `rgba(229,194,122,${ringA})`; g.lineWidth = 1.4;
          g.beginPath(); g.arc(hx, hy, 2.1 * fs, 0, TAU); g.stroke();
          if (t > 6700 || reduced) {                                 // leader to the Sun tag
            const la = reduced ? ringA : clamp((t - 6887) / 400, 0, 1);
            g.strokeStyle = `rgba(229,194,122,${la})`; g.lineWidth = 1.1;
            g.beginPath(); g.moveTo(hx - 1.5 * fs, hy + 1.5 * fs); g.lineTo(hx - 4.6 * fs, hy + 5.6 * fs); g.stroke();
          }
          g.setTransform(1, 0, 0, 1, 0, 0);
        }
        setTag(T.sun, hx - 4.6 * fs, hy + 6.2 * fs, -50, 0, 1);

        // ---- tags (DOM)
        const A = P(0, L.R0), a1 = conv({ x: A.x - 1.2 * fs, y: A.y - 7.6 * fs });
        setTag(T.day1, a1.x - 12 * fs, a1.y, 0, -100, tagA);
        const showYr = lapsDone >= 1 && z > .2;
        if (showYr) {
          const yrTxt = COPY.yr(Y0 + Math.min(lapsDone, Math.floor(LAPS)));
          if (yrTxt !== lastYr) { T.yr.textContent = yrTxt; lastYr = yrTxt; }
          const Ao = conv(P(0, rOf(th)));
          setTag(T.yr, Ao.x + 1.8 * fs, Ao.y - .9 * fs, 0, -100, tagA);
        } else T.yr.style.opacity = '0';
        if (T.__e) {
          const e = T.__e, ex = e.x - Sx, ey = e.y - Sy, el2 = Math.hypot(ex, ey) || 1;
          let tx = e.x + ex / el2 * 5.2 * fs, ty = e.y + ey / el2 * 4.4 * fs;
          const tw = 15 * fs;
          tx = clamp(tx, 4 * fs + tw / 2, W - 3.5 * fs - tw / 2);
          if (Math.abs(tx - e.x) < 2 * fs && Math.abs(ty - e.y) < 3 * fs) ty -= 4 * fs;
          T.__eq = { x: lerp(e.x, tx, .55), y: lerp(e.y, ty, .55) };
          const c = conv({ x: tx, y: ty });
          setTag(T.earth, c.x, c.y, -50, -50, tagA * (reduced ? 1 : clamp((t - 699) / 75, 0, 1)));
          const txt = landed && p >= .999 ? COPY.today : COPY.yr(Y0 + Math.min(lapsDone, Math.floor(LAPS)));
          if (txt !== lastYearTxt) { pill.textContent = txt; lastYearTxt = txt; }
        }
        // memory tag: inside the orbit, just under the radius drawn to the point (outside the wedge, clear of the line)
        if (th >= MEM_TH && !mem.none) {
          const B = P(MEM_TH, rOf(MEM_TH)), c = conv({ x: B.x + 2.4 * fs, y: B.y + 1.5 * fs });
          const ma = reduced ? 1 : clamp((t - memAt) / 300, 0, 1);
          setTag(T.mem, c.x, c.y + (1 - E_OUT(ma)) * 2 * fs, 0, 0, tagA * ma);
        } else T.mem.style.opacity = '0';

        // ---- numbers
        if (FIG.part) {                                            // first year: the share of the lap counts up
          const pc = Math.round(FIG.pct * p);
          if (pc !== lastLap) { numEl.textContent = String(pc); lastLap = pc; }
        } else if (lapsDone !== lastLap) {
          numEl.textContent = String(lapsDone);
          if (lastLap >= 0 && !reduced) { numEl.classList.remove(lastLap % 2 ? 'pop-a' : 'pop-b'); numEl.classList.add(lapsDone % 2 ? 'pop-a' : 'pop-b'); }
          lastLap = lapsDone;
        }
        const kmNow = landed ? KM + Math.max(0, t - 3020) / 1000 * 29.78 : KM * p;
        const kmS = kmParts(kmNow);
        if (kmS !== lastKm) { kmEl.innerHTML = kmS; lastKm = kmS; }

        // ---- galaxy
        if (gal) {
          galCv.style.opacity = gal.op.toFixed(3);
          galCv.style.transform = gal.tf;
        }
      }

      /* -------- galaxy transform: Sun point anchored on the travelling ring while it lands */
      const G_TILT = .6, G_ROT = -18 * Math.PI / 180;
      function galState(t) {
        if (!L) return null;
        if (!reduced && t < 5784) return null;
        const { fs, Sx, Sy } = L;
        const spin = (t - 6469) / 1000 * (-2 * Math.PI / 180);
        const s = reduced ? 1 : (t < 6469 ? 20 : 20 * Math.pow(1 / 20, E_GAL((t - 6469) / 800)));
        const Gpx = L.G;                                             // element size (px)
        // galaxy-local sun point (px from centre) after spin, tilt, rotation (at scale 1)
        const a0 = GAL_SUN.a + SPIN0 + spin, lx = Math.cos(a0) * GAL_SUN.r * Gpx, ly = Math.sin(a0) * GAL_SUN.r * Gpx * G_TILT;
        const vx = lx * Math.cos(G_ROT) - ly * Math.sin(G_ROT), vy = lx * Math.sin(G_ROT) + ly * Math.cos(G_ROT);
        // final position of the Sun point when the centre sits at (Gx, Gy) (with this spin)
        const fx = L.Gx + vx, fy = L.Gy + vy;
        let ax, ay;
        if (reduced) { ax = fx; ay = fy; }
        else { const u = E_HERO((t - 5784) / 3300); ax = lerp(Sx, fx, u); ay = lerp(Sy, fy, u); }
        const cx = ax - vx * s, cy = ay - vy * s;                    // centre so that the Sun point lands on the anchor
        const op = reduced ? clamp((t - 5000) / 600, 0, 1) : clamp((t - 6469) / 450, 0, 1);
        const deg = (r) => (r * 180 / Math.PI).toFixed(3);
        const tf = `translate3d(${(cx - Gpx / 2).toFixed(2)}px,${(cy - Gpx / 2).toFixed(2)}px,0) rotate(${deg(G_ROT)}deg) scale(${s.toFixed(4)},${(s * G_TILT).toFixed(4)}) rotate(${deg(SPIN0 + spin)}deg)`;
        return { sx: ax, sy: ay, op, tf, ready: op > 0 };
      }
      // initial spin chosen so the Sun ends up lower-left of the centre (screen angle ~ 200 deg)
      const SPIN0 = (() => {
        const want = 128 * Math.PI / 180;                            // desired screen direction of the Sun point
        let best = 0, err = 9;
        for (let s = 0; s < TAU; s += .01) {
          const a = GAL_SUN.a + s, lx = Math.cos(a), ly = Math.sin(a) * G_TILT;
          const vx = lx * Math.cos(G_ROT) - ly * Math.sin(G_ROT), vy = lx * Math.sin(G_ROT) + ly * Math.cos(G_ROT);
          let e = Math.abs(Math.atan2(vy, vx) - (want - TAU)); e = Math.min(e, Math.abs(Math.atan2(vy, vx) + TAU - want - TAU), Math.abs(Math.atan2(vy, vx) - (want - TAU) + TAU));
          const e2 = Math.abs(((Math.atan2(vy, vx) - want) % TAU + TAU + Math.PI) % TAU - Math.PI);
          if (e2 < err) { err = e2; best = s; }
        }
        return best;
      })();

      // when the Earth passes the memory angle (for its tag fade)
      const memAt = (() => {
        if (reduced) return 0;
        const target = MEM_TH / TOTAL; let lo = 620, hi = 3020;
        for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (E_ORBIT((mid - 620) / 2400) < target) lo = mid; else hi = mid; }
        return hi;
      })();

      /* -------- local clock: stops while the scene is held */
      let t = 0, built = null;
      if (layout()) draw(0);
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => { if (layout()) draw(t); });
        ro.observe(el); ctx.on('leave', () => ro.disconnect());
      }
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      const cues = reduced ? [] : [{ at: 3100, s: 'tick', o: { gain: 0.5 } }, { at: 4650, s: 'whoosh', o: { gain: 0.5 } }, { at: 6469, s: 'shimmer', o: { gain: 1 } }];   // line drawn, orbit pulls in, galaxy lands
      ctx.frame((dt) => {
        if (ctx.holding) return;
        const t0 = t; t += dt;
        cues.forEach((c) => { if (c.at > t0 && c.at <= t) ctx.sfx(c.s, c.o); });
        if (!ART.gal) {                                              // build the galaxy in small chunks (from ~1.2 s)
          if (t > 1200) { built = built || galaxyBuilder(); if (built.step(1)) paintGal(); }
        } else if (!galCv.__drawn) paintGal();
        if (!L && !layout()) return;
        draw(t);
      });
    },
  });

  /* the memory used by the wedge: 「告白」 from the timeline (fallback: the first dated moment after day one) */
  function memory(d, start) {
    const list = (d.timeline || []).filter((m) => m && m.date);
    const ymd = (s) => (d.ymd ? d.ymd(s) : new Date(s + 'T12:00'));
    const RX = /告白|付き合|pedido/i;
    let pick, own = false;
    if (d.custom) {
      // a buyer's gift: their 告白 / 付き合った日 if dated after day one, else the first moment at least a week after
      // day one; none yet (or only future ones): no wedge, no tag
      const now = (d.n && d.n.now) || new Date();
      const ok = (m) => ymd(m.date) > start && ymd(m.date) <= now;
      pick = list.find((m) => RX.test(m.title || '') && ok(m));
      if (!pick) { pick = list.find((m) => ymd(m.date) - start > 7 * 864e5 && ok(m)); own = !!pick; }
      if (!pick) return { none: true, frac: 0, phrase: '', label: '', title: '', tag: '' };
    } else pick = list.find((m) => RX.test(m.title || '')) || list.find((m) => ymd(m.date) > start) || { date: '2023-06-12' };
    const dt = ymd(pick.date);
    const laps = Math.max(0, (dt - start) / YEAR_MS), frac = laps - Math.floor(laps);
    const q = frac;
    let phrase = Math.abs(q - .25) < .06 ? '4分の1周' : Math.abs(q - .5) < .06 ? '半周' : Math.abs(q - .75) < .06 ? '4分の3周' : `1周の${Math.round(q * 100)}%`;
    let title = '', tag = '';
    if (d.custom) {
      const whole = Math.floor(laps);
      if (whole >= 1) phrase = `${whole}周` + (q < .06 ? '' : Math.abs(q - .25) < .06 ? 'と4分の1' : Math.abs(q - .5) < .06 ? '半' : Math.abs(q - .75) < .06 ? 'と4分の3' : `と${Math.round(q * 100)}%`);
      if (own) {
        const t = [...String(pick.title || '').trim()];
        title = t.length > 16 ? t.slice(0, 15).join('') + '…' : t.join('');
        tag = t.length > 8 ? t.slice(0, 7).join('') + '…' : t.join('');
      }
    }
    return {
      frac, phrase, title, tag, own,
      place: (d.couple && d.couple.city) || '東京',
      label: `${md(dt)}<br>${dt.getFullYear()}年`,     // two short lines: stays clear of the Sun
    };
  }
})();
