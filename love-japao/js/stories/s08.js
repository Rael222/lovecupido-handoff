/* Love Cupido · stories · s08 "はじまりの日の季節" (和 edition)
   和: Japan's seasons (north: 春 = March-May). The find on the beach is a pair of 桜貝 (cherry-blossom shells of
   由比ヶ浜 — two halves that only fit each other, like 貝合わせ); the tide comes in with 青海波 scales, sakura
   petals drift; the answer is a brush 「春」 with its day count and 二十四節気; the cursor runs 春・夏・秋・冬.
   (original notes:)
   A maré sobe sobre o achado da praia (um coração de vidro do mar) e, ao voltar, desenrola o tempo:
   a data recua um ano inteiro de semana em semana (o dia da semana nunca muda), o cursor dá uma volta
   completa pelas quatro estações e trava na estação do dia 1. As palavras-fantasma só existem na areia
   que a água descobre; a areia molhada seca devagar. Depois: anel dourado, título letra a letra.
   Relógio local: pausa no hold e na pausa (o CSS da cena pausa junto, classe .is-held). */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    title: 'はじまりの日の季節',
    kicker: 'はじまりの日の、季節',
    head: (pos) => pos === 'end' ? '終わりかけの' : pos === 'start' ? 'はじまったばかりの' : 'あの日の季節は',
    factsA: (day, name) => `${name}の${day}日目`,
    factsB: (sk) => sk ? `二十四節気・${sk.name}（${sk.kana}）` : '',
    since: (n) => (!n ? 'ふたりではじめての季節がわりは、これから。' : `季節は${n}回めぐって、ふたりは今もいっしょ。`),
    aria: '由比ヶ浜の砂の上に、ふたつの桜貝',
    ariaAny: '砂の上に、ふたつの桜貝',
  };
  const NAMES = ['春', '夏', '秋', '冬'];
  const KANA = ['はる', 'なつ', 'あき', 'ふゆ'];

  /* ------------------------------------------------------------------ timeline (ms) */
  const T = {
    tick0: 740, tickDur: 1725,          // ticker: 52 semanas, bezier(.65,0,.4,1)
    riseEnd: 800,                        // maré sobe 100 % -> 23.7 % H (bezier(.25,.46,.45,.94), 10..810)
    drainDur: 1600,                      // e desce 23.7 % -> 103 % H (bezier(.4,0,.6,1), 800..2400)
    ghostIn: 860,
    lock: 2562,
  };
  const HW = 23.7;                       // marca da maré cheia (% H)
  const DAY = 864e5;

  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = X(t) - x, s = dX(t); if (Math.abs(e) < 1e-6 || Math.abs(s) < 1e-6) break; t -= e / s; }
      if (Math.abs(X(t) - x) > 1e-5) { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } }
      return Y(t);
    };
  }
  const E_RISE = bezier(0.25, 0.46, 0.45, 0.94), E_DRAIN = bezier(0.4, 0, 0.6, 1), E_TICK = bezier(0.65, 0, 0.4, 1);
  const crestPct = (t) => t < T.riseEnd ? 100 - (100 - HW) * E_RISE((t - 10) / (T.riseEnd - 10)) : HW + (103.2 - HW) * E_DRAIN((t - T.riseEnd) / T.drainDur);

  /* ------------------------------------------------------------------ 季節 (Japan, northern hemisphere; same months as data.js:
     春 3-5月 · 夏 6-8月 · 秋 9-11月 · 冬 12-2月) */
  const noon = (y, m, d) => new Date(y, m, d, 12);
  function seasonStarts(y) { return [[3, noon(y - 1, 11, 1)], [0, noon(y, 2, 1)], [1, noon(y, 5, 1)], [2, noon(y, 8, 1)], [3, noon(y, 11, 1)], [0, noon(y + 1, 2, 1)]]; }
  // southern hemisphere (buyer gift, d.n.dayOne.season.hemisphere = 南): same month boundaries, names shifted by two
  let SHIFT = 0;
  function seasonAt(dt) {
    const s = seasonStarts(dt.getFullYear());
    for (let k = 0; k < 5; k++) {
      if (dt >= s[k][1] && dt < s[k + 1][1]) {
        const len = Math.round((s[k + 1][1] - s[k][1]) / DAY);
        return { i: (s[k][0] + SHIFT) % 4, day: Math.floor((dt - s[k][1]) / DAY) + 1, frac: (dt - s[k][1]) / (s[k + 1][1] - s[k][1]), len };
      }
    }
    return { i: 0, day: 1, frac: 0, len: 90 };
  }
  function seasonsSince(from, to) {
    let n = 0;
    for (let y = from.getFullYear(); y <= to.getFullYear() + 1; y++) {
      seasonStarts(y).slice(1, 5).forEach(([, s]) => { if (s > from && s <= to) n++; });
    }
    return n;
  }

  /* ------------------------------------------------------------------ 季節の和 icons (own SVG): 桜 · 朝顔 · 紅葉 · 雪 */
  const ICON = [
    // 春: 桜 — five notched petals
    '<svg viewBox="0 0 40 40" aria-hidden="true"><g style="fill:var(--wa-shironeri);stroke:var(--ink);stroke-width:1.4;stroke-linejoin:round">' +
      [0, 72, 144, 216, 288].map((a) => `<path d="M20 20C15.6 17 14.4 11 17.2 6.6L20 9.2 22.8 6.6C25.6 11 24.4 17 20 20Z" transform="rotate(${a} 20 20)" style="fill:#F6C7D1"/>`).join('') +
      '</g><circle cx="20" cy="20" r="2.4" style="fill:var(--wa-nadeshiko);stroke:var(--ink);stroke-width:1.1"/></svg>',
    // 夏: 朝顔 — a morning glory in 藍 with its pale star
    '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13.2" style="fill:var(--wa-ai);stroke:var(--ink);stroke-width:1.4"/>' +
      '<path d="M20 9.6L22.4 17.4 30 15.6 24.2 21 27.8 28.2 20 24.6 12.2 28.2 15.8 21 10 15.6 17.6 17.4Z" style="fill:#DCE6F5;opacity:.9"/>' +
      '<circle cx="20" cy="20" r="3.2" style="fill:#FBF8F1;stroke:var(--ink);stroke-width:1"/></svg>',
    // 秋: 紅葉 — a seven-point maple leaf
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4.5l2.6 7.4 4.6-3-.6 6.6 7-1.6-3.6 6.2 4.4 1.6-7.4 4.6 1.2 3.2-7.2-1.4L20 35l-1-6.8-7.2 1.4 1.2-3.2-7.4-4.6 4.4-1.6-3.6-6.2 7 1.6-.6-6.6 4.6 3z" style="fill:var(--wa-shu);stroke:var(--ink);stroke-width:1.3;stroke-linejoin:round"/>' +
      '<path d="M20 12v24" style="fill:none;stroke:var(--ink);stroke-width:1.1;stroke-linecap:round;opacity:.7"/></svg>',
    // 冬: 雪の結晶 — a six-armed snow crystal
    '<svg viewBox="0 0 40 40" aria-hidden="true"><g style="fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linecap:round">' +
      [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 20 20)"><path d="M20 20V5.5"/><path d="M20 10.5l-3.4-3M20 10.5l3.4-3M20 15l-2.4-2.2M20 15l2.4-2.2"/></g>`).join('') +
      '</g><circle cx="20" cy="20" r="2.2" style="fill:var(--wa-ai)"/></svg>',
  ];

  /* 桜貝 pair (two halves of one shell, laid side by side) — world 200 x 162 */
  const SHELL = 'M50,7 C68,5 92,17 97,36 C100,52 86,65 53,66.5 C21,68 3,57 3.5,40 C4,23 30,9 50,7 Z';
  function shellsSVG(aria) {
    const one = (tx, ty, rot, sc, id) => {
      let lines = '';
      [0.28, 0.42, 0.56, 0.7, 0.83, 0.93].forEach((k, i) => {
        lines += `<path d="${SHELL}" transform="translate(${(50 * (1 - k)).toFixed(2)} ${(7 * (1 - k)).toFixed(2)}) scale(${k})" fill="none" stroke="#FFF7F8" stroke-width="${(0.9 / k).toFixed(2)}" opacity="${(0.22 + i * 0.05).toFixed(2)}"/>`;
      });
      return `<g transform="translate(${tx} ${ty}) rotate(${rot} 50 36) scale(${sc})">
          <path d="${SHELL}" fill="rgba(90,22,34,.22)" transform="translate(3.5 5)" filter="url(#st08-b)"/>
          <path d="${SHELL}" fill="url(#st08-sg)" opacity=".96"/>
          <path d="${SHELL}" fill="url(#st08-sh)"/>
          ${lines}
          <path d="M50,7 C66,6 86,15 93,30" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
          <ellipse cx="34" cy="26" rx="13" ry="5" transform="rotate(-24 34 26)" fill="#FFFFFF" opacity=".5"/>
          <path d="${SHELL}" fill="none" stroke="rgba(126,38,53,.35)" stroke-width=".8"/>
        </g>`;
    };
    return `<svg class="st08-heart" viewBox="0 0 200 162" role="img" aria-label="${esc(aria || COPY.aria)}">
      <defs>
        <radialGradient id="st08-sg" cx="50%" cy="8%" r="95%" fx="50%" fy="6%">
          <stop offset="0" stop-color="#C9506C"/><stop offset=".22" stop-color="#E7889E"/><stop offset=".58" stop-color="#F7C3CE"/><stop offset="1" stop-color="#FFEFF2"/>
        </radialGradient>
        <linearGradient id="st08-sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#7E2635" stop-opacity=".12"/></linearGradient>
        <filter id="st08-b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>
      </defs>
      ${one(4, 52, -16, 0.98, 'a')}${one(92, 40, 18, 0.9, 'b')}
    </svg>`;
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function info(d) {
    const ds = d.n && d.n.dayOne && d.n.dayOne.season;
    SHIFT = ds && ds.hemisphere === '南' ? 2 : 0;
    const st = d.start, s = seasonAt(st);
    if (ds && NAMES.indexOf(ds.name) >= 0) { s.i = NAMES.indexOf(ds.name); s.day = ds.day; }   // data.js is the source of truth
    const left = s.len - s.day + 1;   // days to the next season (counting day one)
    const pos = left <= 15 ? 'end' : s.day <= 15 ? 'start' : 'mid';
    const now = (d.n && d.n.now) || new Date();
    return { s, left, pos, word: NAMES[s.i], kana: KANA[s.i], sekki: ds && ds.sekki, since: seasonsSince(st, now) };
  }

  LCStories.define('s08', {
    title: COPY.title,
    duration: 7600,
    bg: '#F1BCC6', ink: '#3A1418', tone: 'dark',
    kitTone: 'coral',

    html(d) {
      const I = info(d);
      const from = new Date(d.start.getTime() + 364 * DAY);
      const rowText = (I.word + '　' + I.kana + '　').repeat(5);
      const rows = [];
      for (let k = 0; k < 5; k++) rows.push(`<div class="st08-row${k % 2 ? ' is-rev' : ''}" style="--o:${[-32, -128, -224, -60, -156][k] / 26 * 1}em"><div class="st08-rt"><span>${rowText}</span><span>${rowText}</span></div></div>`);
      const slots = NAMES.map((n, i) => `<div class="st08-slot${i === I.s.i ? ' is-day' : ''}" style="--i:${i}"><i class="st08-ic">${ICON[i]}</i><b class="st08-nm${i === 0 ? ' is-on' : ''}">${n}</b></div>`).join('');
      const tracks = [0, 1, 2].map((i) => `<s class="st08-tr" style="--i:${i}"></s>`).join('');
      return `
      <div class="st08-in">
        <i class="wa-washi"></i>
        <div class="st08-ghost" aria-hidden="true">${rows.join('')}</div>
        <div class="st08-sei" aria-hidden="true"><i class="wa-seigaiha wa-drift"></i></div>
        <div class="st08-tilt">
          <div class="st08-obj">
            ${shellsSVG(d.custom ? COPY.ariaAny : COPY.aria)}
            <span class="st08-glint" aria-hidden="true"></span>
          </div>
          <canvas class="st08-water" aria-hidden="true"></canvas>
        </div>
        ${LCKit.petalsHTML({ count: 12, seed: 8, size: [.8, 1.35], dur: [10, 16], wind: -14, sway: 4, opacity: [.7, .92], cls: 'st08-petals', z: 3 })}
        <p class="k-kicker st08-k k-up">${esc(COPY.kicker)}</p>
        <div class="st08-info">
          <p class="k-kicker k-kicker--over st08-head k-up">${esc(COPY.head(I.pos))}</p>
          <h2 class="st08-title k-chars" aria-label="${esc(I.word)}">${LCKit.wordsHTML(I.word, { chars: true })}</h2>
          <p class="st08-kana k-up" aria-hidden="true">${esc(I.kana)}</p>
          <p class="st08-facts k-up"><b>${esc(COPY.factsA(I.s.day, I.word))}</b><span>${esc(COPY.factsB(I.sekki))}</span></p>
          <p class="st08-date k-up">${esc(d.fmt.longWd(from))}</p>
          <p class="st08-since wa-ink-in" style="--d:2924ms;--k-dur:1100ms">${esc(COPY.since(I.since))}</p>
          <div class="st08-strip" aria-hidden="true" style="--a:${I.s.i}">
            ${tracks}${slots}
            <div class="st08-lane"><span class="st08-car"></span><span class="st08-car"></span></div>
            <span class="st08-ring"></span>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, I = info(d), reduced = !!ctx.reduced, start = d.start;
      const cv = el.querySelector('.st08-water'), g = cv.getContext('2d');
      const ghost = el.querySelector('.st08-ghost');
      const tilt = el.querySelector('.st08-tilt');
      const dateEl = el.querySelector('.st08-date');
      const cars = el.querySelectorAll('.st08-car');
      const names = el.querySelectorAll('.st08-nm');
      const rowsEl = el.querySelectorAll('.st08-rt');
      const stage = ctx.stage || el;

      // ---- layout, read once (and on resize)
      let SW = 390, SH = 844, offX = 0, offY = 0, dpr = 1, gTop = 0, gBot = 0, laneW = 0, heart = null;
      const bubbles = [];
      for (let i = 0; i < 20; i++) bubbles.push({ x: Math.random(), dy: Math.random(), r: 0.25 + Math.random() * 0.42, a: 0.55 + Math.random() * 0.35, ph: Math.random() * 6.28 });
      function measure() {
        const sr = stage.getBoundingClientRect(); SW = sr.width || 390; SH = sr.height || 844;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        offX = (cv.offsetWidth - SW) / 2; offY = (cv.offsetHeight - SH) / 2;
        const w = Math.round(cv.offsetWidth * dpr), h = Math.round(cv.offsetHeight * dpr);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gTop = ghost.offsetTop; gBot = gTop + ghost.offsetHeight;
        const ob = el.querySelector('.st08-obj');
        heart = { x: ob.offsetLeft + ob.offsetWidth / 2 - offX, top: ob.offsetTop - offY, h: ob.offsetHeight, w: ob.offsetWidth };
        const lane = el.querySelector('.st08-lane'); laneW = lane ? lane.offsetWidth : 0;
        rowsEl.forEach((rt) => {
          const half = rt.firstElementChild ? rt.firstElementChild.offsetWidth : 0;
          if (half && SW) rt.style.setProperty('--dur', (half / (0.063 * SW)).toFixed(2) + 's');
        });
      }

      // ---- water (canvas 2D, drawn in stage px; canvas is oversized for the tilt)
      const cq = (n) => SW * n / 100, ch = (n) => SH * n / 100;
      function waveY(x, base, t, amp) {
        const ph = t * 0.0006 * 1.0;
        return base + amp * Math.sin(2 * Math.PI * x / cq(52) + ph) + amp * 0.45 * Math.sin(2 * Math.PI * x / cq(23) - ph * 1.7 + 1.3);
      }
      function bump(x, crest) {
        // water climbs the object while the crest crosses it
        if (!heart) return 0;
        const a = heart.top + heart.h * 0.15, b = heart.top + heart.h * 1.02;
        if (crest < a - ch(3) || crest > b + ch(3)) return 0;
        const s = Math.min(1, Math.max(0, Math.min((crest - (a - ch(3))) / ch(4), ((b + ch(3)) - crest) / ch(4))));
        const k = (x - heart.x) / (heart.w * 0.42);
        return -ch(2.4) * s * Math.exp(-k * k);
      }
      function wetAlpha(t) { return t < 2300 ? 0.09 : Math.max(0.025, 0.08 - 0.055 * (t - 2300) / 4700); }
      function draw(t) {
        g.setTransform(dpr, 0, 0, dpr, offX * dpr, offY * dpr);
        g.clearRect(-offX, -offY, cv.width / dpr, cv.height / dpr);
        if (reduced) return;
        const crest = ch(crestPct(t)), hw = ch(HW);
        const x0 = -offX, x1 = SW + offX, stepX = Math.max(4, SW / 48);
        const amp = cq(1.2);
        const path = (base, a, extra) => { g.moveTo(x0, waveY(x0, base, t, a) + extra(x0)); for (let x = x0 + stepX; x <= x1 + stepX; x += stepX) g.lineTo(x, waveY(x, base, t, a) + extra(x)); };
        const none = () => 0, bmp = (x) => bump(x, crest);
        // wet sand: between the high-water mark and the receding crest
        if (t > T.riseEnd) {
          const a = wetAlpha(t);
          const gr = g.createLinearGradient(0, hw, 0, Math.max(hw + 1, crest));
          gr.addColorStop(0, `rgba(126,38,53,${(a * 0.7).toFixed(3)})`); gr.addColorStop(1, `rgba(126,38,53,${(a * 1.25).toFixed(3)})`);
          g.fillStyle = gr; g.beginPath(); path(hw, amp * 0.6, none); g.lineTo(x1 + stepX, Math.min(crest, SH + offY)); g.lineTo(x0, Math.min(crest, SH + offY)); g.closePath(); g.fill();
          // high-water line
          const la = Math.min(1, (t - T.riseEnd) / 300) * 0.26;
          g.strokeStyle = `rgba(255,246,234,${la.toFixed(3)})`; g.lineWidth = cq(0.3); g.beginPath(); path(hw + cq(0.2), amp * 0.6, none); g.stroke();
        }
        if (crest >= SH + offY + cq(3)) return;
        // water body
        const gb = g.createLinearGradient(0, crest, 0, SH + offY);
        gb.addColorStop(0, 'rgba(226,238,242,.46)'); gb.addColorStop(0.3, 'rgba(206,226,236,.36)'); gb.addColorStop(1, 'rgba(186,212,228,.3)');
        g.fillStyle = gb; g.beginPath(); path(crest, amp, bmp); g.lineTo(x1 + stepX, SH + offY); g.lineTo(x0, SH + offY); g.closePath(); g.fill();
        // 青海波: scale pattern inside the water, drifting with the swell
        const pat = seigaiha();
        if (pat) {
          g.save(); g.clip(); g.globalAlpha = 0.2;
          if (pat.setTransform) pat.setTransform(new DOMMatrix().translateSelf((t * 0.012) % (cq(8.5) * 2), 0).scaleSelf(1 / dpr, 1 / dpr));
          g.fillStyle = pat; g.fillRect(x0, crest - cq(4), x1 - x0 + stepX, SH + offY - crest + cq(4));
          g.restore();
        }
        // ripple lines
        g.lineWidth = cq(0.25); g.strokeStyle = 'rgba(255,246,234,.24)';
        for (let k = 1; k <= 6; k++) { const yb = crest + ch(7) * k; if (yb > SH + offY) break; g.beginPath(); path(yb, amp * 0.5, none); g.stroke(); }
        // bubbles riding under the crest
        for (const b of bubbles) {
          const bx = x0 + b.x * (x1 - x0), by = waveY(bx, crest, t, amp) + bump(bx, crest) + cq(2.2) + b.dy * ch(7) + Math.sin(t * 0.004 + b.ph) * cq(0.3);
          g.fillStyle = `rgba(255,255,255,${(b.a * (1 - b.dy * 0.5)).toFixed(3)})`;
          g.beginPath(); g.arc(bx, by, cq(b.r), 0, 6.283); g.fill();
        }
        // foam: thick crest band + a thinner line under it
        g.fillStyle = 'rgba(255,255,255,.97)';
        g.beginPath(); path(crest, amp, bmp);
        for (let x = x1 + stepX; x >= x0; x -= stepX) g.lineTo(x, waveY(x, crest, t, amp) + bmp(x) + cq(1.25) + cq(0.6) * Math.sin(x / cq(9) + t * 0.002));
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = cq(0.6);
        g.beginPath(); path(crest + cq(3.4), amp * 0.8, (x) => bmp(x) * 0.8); g.stroke();
      }

      /* 青海波 tile (drawn once per size): concentric half-rings in rows offset by half a scale */
      let patKey = '', patObj = null;
      function seigaiha() {
        const R = Math.max(8, Math.round(cq(8.5) * dpr)) / dpr, key = R + '@' + dpr;
        if (key === patKey) return patObj;
        patKey = key; patObj = null;
        try {
          const tc = document.createElement('canvas'), W = 2 * R, Hh = R;
          tc.width = Math.round(W * dpr); tc.height = Math.round(Hh * dpr);
          const x = tc.getContext('2d'); x.scale(dpr, dpr);
          const scale = (cx, cy) => {
            x.fillStyle = 'rgb(170,204,222)'; x.beginPath(); x.arc(cx, cy, R, 0, 2 * Math.PI); x.fill();
            x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(0.8, R * 0.07);
            [0.9, 0.66, 0.42, 0.18].forEach((k) => { x.beginPath(); x.arc(cx, cy, R * k, 0, 2 * Math.PI); x.stroke(); });
          };
          // rows top to bottom (each covers the lower half of the row above): seamless with period 2R x R
          x.beginPath(); x.rect(0, 0, W, Hh); x.clip();
          [[0, 0], [W, 0], [R, R / 2], [0, R], [W, R], [R, R * 1.5]].forEach(([cx, cy]) => scale(cx, cy));
          patObj = g.createPattern(tc, 'repeat');
          if (patObj && patObj.setTransform) patObj.setTransform(new DOMMatrix().scaleSelf(1 / dpr, 1 / dpr));
        } catch (e) { patObj = null; }
        return patObj;
      }

      // ---- ticker + caret + ghost clip
      let lt = 0, lastShown = null, lastAct = -1, locked = false, lastDraw = -1e9, lastTk = -1e9;
      const slotL = 12.3, slotW = 18.85;   // cqw (centres 21.7 / 40.5 / 59.4 / 78.2)
      function placeCaret(dt) {
        const s = seasonAt(dt);
        const xc = (s.i + s.frac) * slotW;                 // cqw from lane left (= slot 0 left)
        const px = (xc - 0.0) * SW / 100;
        const L = 4 * slotW * SW / 100;
        cars[0].style.transform = `translate3d(${px.toFixed(2)}px,0,0)`;
        cars[1].style.transform = `translate3d(${(px < L / 2 ? px + L : px - L).toFixed(2)}px,0,0)`;
        if (s.i !== lastAct) { names.forEach((n, i) => n.classList.toggle('is-on', i === s.i)); lastAct = s.i; }
      }
      function step(t) {
        const p = reduced ? 1 : E_TICK((t - T.tick0) / T.tickDur);
        const cont = 364 * (1 - p);
        const shown = 7 * Math.ceil(52 * (1 - p) - 1e-9);
        if (shown !== lastShown && lastShown !== null && !reduced && t - lastTk > 45) { lastTk = t; ctx.sfx('tick', { gain: 0.32 }); }   // a soft tick per week
        if (shown !== lastShown) { lastShown = shown; dateEl.textContent = d.fmt.longWd(new Date(start.getTime() + shown * DAY)); }
        placeCaret(new Date(start.getTime() + cont * DAY));
        // ghost words live only on the sand the water uncovers
        if (reduced) ghost.style.clipPath = 'none';
        else if (t < T.ghostIn) ghost.style.clipPath = 'inset(0 0 100% 0)';
        else {
          const crest = ch(crestPct(t));
          const cut = Math.max(0, Math.min(gBot - gTop, gBot - crest));
          ghost.style.clipPath = `inset(0 0 ${cut.toFixed(1)}px 0)`;
        }
        // water: every frame while the tide moves, ~12 fps while the sand dries
        const moving = t < 2450;
        if (moving || t - lastDraw > 80 || reduced) { if (t < 7600 || lastDraw < 0) { draw(t); lastDraw = t; } }
        if (!locked && t >= (reduced ? 0 : T.lock)) { locked = true; if (!reduced) ctx.sfx('chime', { gain: 0.8 }); }
      }

      // ---- tilt: pointer (window) or device orientation, smoothed (tau 250 ms); keeps going during hold
      let ry = 0, rx = 0, try_ = 0, trx = 0;
      const onMove = (e) => {
        const w = window.innerWidth || SW, h = window.innerHeight || SH;
        try_ = (0.5 - e.clientX / w) * 7.4; trx = (0.5 - e.clientY / h) * 7.4;
      };
      const onTilt = (e) => {
        if (e.gamma == null || e.beta == null) return;
        try_ = -Math.max(-1, Math.min(1, e.gamma / 30)) * 3.7;
        trx = -Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 3.4;
      };
      const onResize = () => { measure(); draw(lt); };
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('deviceorientation', onTilt, { passive: true });
      window.addEventListener('resize', onResize);
      ctx.on('leave', () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('deviceorientation', onTilt);
        window.removeEventListener('resize', onResize);
      });
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));

      measure();
      step(0);
      ctx.frame((dt) => {
        if (!ctx.holding) { lt += dt; step(lt); }
        if (reduced) return;
        const k = 1 - Math.exp(-dt / 250);
        ry += (try_ - ry) * k; rx += (trx - rx) * k;
        if (Math.abs(ry) + Math.abs(rx) > 0.002) {
          tilt.style.transform = `perspective(230cqw) translate3d(${(-ry * 0.64).toFixed(3)}cqw,${(rx * 0.64).toFixed(3)}cqw,0) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        }
      });
    },
  });
})();
