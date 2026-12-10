/* ---------- s22 · 제7장 · 룰렛이 정해줄게 (chapter card, auto 5300 ms, black + 오방색 wheel, 복주머니 hub) ----------
   The chapter card already is the roulette scene of s23 (which takes over with no wipe).
   Timeline (t = 0 = start of the circle wipe from s21), measured on the reference:
     0      wheel spins 901.5 deg in 3300 ms (cubic-out) and grows .9 -> 1 (910 ms, cubic-out); the rings of
            words turn with it (geared) and keep drifting; the arrow is jostled and the pegs flick it
    100     kicker rises 2fs and fades in (700 ms, house ease)
    390     the question is typed, one character slot (spaces too) every 33.3 ms, a caret bar follows;
            last letter ~1220, caret blinks and is gone ~1040 ms later
   3700     "제7장 · ..." rises (700 ms); 3950 the sentence */
/* @shared-begin: LCRoulette (keep identical in s22.js and s23.js) */
/* ---------- LCRoulette: the wheel scene shared by s22 (chapter card) and s23 (the game) ----------
   This block is identical in s22.js and s23.js (whichever loads first defines it), so each story also works
   on its own in the lab. All sizes are in fs units (1fs = var(--k-fs) = 1cqw on a 390 x 844 stage).
   Motion model (measured on the reference):
   - wheel: cubic-out spins (chapter: 901.5 deg in 3300 ms; tap: 1000-1300 deg in 3400 ms)
   - rings: geared to the wheel (+.35 / +.17 / -.055 of its rotation) plus a slow drift (+3.1 / +2.5 / -1.9 deg/s)
   - pointer: a cupid-arrow flapper; the six pegs on the rim push its heart tip (contact ramp -2..12 deg,
     11 deg max, softer when the wheel is very fast), a spring brings it back; a damped wobble on landing. */
(() => {
  'use strict';
  if (window.LCRoulette) return;
  const RAD = Math.PI / 180;
  const cubicOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  const R = {
    REST: 1.5,                                   // wheel angle where the chapter spin lands
    SPIN22: { total: 901.5, dur: 3300 },
    TAP: { dur: 3400, min: 1010, max: 1300 },
    WR: 43.6,                                    // slice radius
    CY: 123.6,                                   // wheel centre from the top of the stage
    RINGS: [
      { r: 60.5, c: 0.35, v: 3.1, phase: 0 },
      { r: 81.3, c: 0.17, v: 2.5, phase: 14 },
      { r: 103.6, c: -0.055, v: -1.9, phase: -9 },
    ],
    RING_FS: 8.4,
    // slice look (오방색 / 단청), clockwise from the separator under the pointer (rest pose)
    SLICES: [
      { fill: 'red', ink: 'cream' }, { fill: 'cream', ink: 'red' }, { fill: 'jade', ink: 'cream' },
      { fill: 'yellow', ink: 'ink' }, { fill: 'blue', ink: 'cream' }, { fill: 'pink', ink: 'wine' },
    ],
    HEART: 'M0 1.55C-.2 1.3-1.75.3-1.75-.55-1.75-1.25-1.2-1.7-.62-1.7-.27-1.7 0-1.45 0-1.2 0-1.45.27-1.7.62-1.7 1.2-1.7 1.75-1.25 1.75-.55 1.75.3.2 1.3 0 1.55Z',
    state: null,                                 // live hand-over from s22 to s23
    cubicOut,
  };

  /* the wheel always has six slices: fewer options (1-5) are repeated in turn; R.count is the number of distinct plans */
  R.opts = (d) => ((d && d.wheel && d.wheel.options) || []).filter((o) => o && String(o.label || '').trim()).slice(0, 6);
  R.count = (d) => R.opts(d).length;
  R.labels = (d) => {
    const L = R.opts(d).map((o) => String(o.label).trim());
    return L.length ? Array.from({ length: 6 }, (_, i) => L[i % L.length]) : [];
  };
  R.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ring words: widths are fixed with textLength so the layout never depends on font metrics */
  const wordW = (s, fs) => [...s].reduce((a, ch) => a + (/[\u3131-\u318E\uAC00-\uD7A3]/.test(ch) ? .9 : /[IJ1]/.test(ch) ? .42 : /[MW]/.test(ch) ? .98 : .74), 0) * fs + ([...s].length - 1) * .08 * fs;
  function ringRow(words, r, fs, cls) {
    const C = 2 * Math.PI * r, GAP = fs * 1.5;
    const ws = words.map((w) => wordW(w, fs));
    const used = ws.reduce((a, b) => a + b, 0);
    const g = (C - used) / words.length;                 // >= GAP by construction
    let s = 0, out = '';
    words.forEach((w, i) => {
      out += `<path class="lcr-rh" d="${R.HEART}" transform="rotate(${(s / C * 360).toFixed(2)}) translate(0 ${(-r).toFixed(2)}) scale(${(fs * .17).toFixed(3)})"/>`;
      s += g / 2;
      out += `<text class="lcr-rw ${typeof cls === 'function' ? cls(i) : cls}" dy=".36em"><textPath href="#__PID__" startOffset="${s.toFixed(2)}" textLength="${ws[i].toFixed(2)}" lengthAdjust="spacing">${R.esc(w)}</textPath></text>`;
      s += ws[i] + g / 2;
    });
    return { html: out, gap: g, min: GAP };
  }
  function fillRing(labels, j, r, fs) {
    const C = 2 * Math.PI * r, GAP = fs * 1.5;
    const out = []; let len = 0, k = j * 2 + 1;
    for (;;) {
      const w = labels[k % labels.length]; const add = wordW(w, fs) + GAP;
      if (len + add > C && out.length >= 3) break;
      out.push(w); len += add; k++;
      if (out.length > 40) break;
    }
    return out;
  }
  R.winRow = (word, j) => {
    const g = R.RINGS[j], fs = R.RING_FS; const C = 2 * Math.PI * g.r;
    const n = Math.max(3, Math.floor(C / (wordW(word, fs) + fs * 1.9)));
    return ringRow(Array(n).fill(word), g.r, fs, (i) => (i % 2 ? 'is-line' : 'is-fill')).html;
  };
  R.ringsHTML = (sid, labels, phis) => R.RINGS.map((g, j) => {
    const S = Math.ceil(g.r + R.RING_FS + 2); const pid = `lcr${sid}r${j}`;
    const row = ringRow(fillRing(labels, j, g.r, R.RING_FS), g.r, R.RING_FS, 'is-line');
    return `<svg class="lcr-ring lcr-ring--${j}" viewBox="${-S} ${-S} ${2 * S} ${2 * S}" style="--rs:${2 * S};transform:rotate(${(phis[j] || 0).toFixed(3)}deg)" aria-hidden="true">` +
      `<defs><path id="${pid}" d="M0 ${-g.r}A${g.r} ${g.r} 0 1 1 0 ${g.r}A${g.r} ${g.r} 0 1 1 0 ${-g.r}"/></defs>` +
      `<g class="lcr-ring__opt">${row.html.split('__PID__').join(pid)}</g><g class="lcr-ring__win" data-pid="${pid}"></g></svg>`;
  }).join('');

  /* wheel: rotating svg (slices, labels, dim layer, separators, rim, pegs) + static hub */
  R.wheelHTML = (labels, theta) => {
    const r = R.WR, P = (a, rr) => [(rr * Math.sin(a * RAD)).toFixed(3), (-rr * Math.cos(a * RAD)).toFixed(3)];
    const slice = (i) => { const a = P(i * 60, r), b = P(i * 60 + 60, r); return `M0 0L${a[0]} ${a[1]}A${r} ${r} 0 0 1 ${b[0]} ${b[1]}Z`; };
    let sl = '', dim = '', sep = '', peg = '', lab = '';
    for (let i = 0; i < 6; i++) {
      const L = labels[i] || '', n = Math.max(1, [...L].length), c = i * 60 + 30, rot = c < 180 ? c - 90 : c + 90, p = P(c, r * .65);
      const fs = Math.min(7.4, 22.5 / (n * .98));             // Hangul label: fits ~23 units along the radius
      sl += `<path class="lcr-sl lcr-sl--${R.SLICES[i].fill}" d="${slice(i)}"/>`;
      dim += `<path data-i="${i}" d="${slice(i)}"/>`;
      lab += `<text class="lcr-lab lcr-lab--${R.SLICES[i].ink}" data-i="${i}" transform="translate(${p[0]} ${p[1]}) rotate(${rot})" font-size="${fs.toFixed(2)}" text-anchor="middle" dy=".36em">${R.esc(L)}</text>`;
      const s0 = P(i * 60, 9.6), s1 = P(i * 60, r);
      sep += `<line x1="${s0[0]}" y1="${s0[1]}" x2="${s1[0]}" y2="${s1[1]}"/>`;
      const pg = P(i * 60, 44.1); peg += `<circle cx="${pg[0]}" cy="${pg[1]}" r=".78"/>`;
    }
    return `<div class="lcr-wheel-in"><i class="lcr-halo k-glowpulse" aria-hidden="true"></i>` +
      `<svg class="lcr-wheel__rot" viewBox="-48.2 -48.2 96.4 96.4" style="transform:rotate(${theta.toFixed(3)}deg)" aria-hidden="true">` +
      `<circle class="lcr-outline" r="45.7"/>${sl}<g class="lcr-labs">${lab}</g><g class="lcr-dim">${dim}</g>` +
      `<g class="lcr-seps">${sep}</g><circle class="lcr-rim" r="44"/><circle class="lcr-gold" r="42.7"/><circle class="lcr-gold" r="45.3"/><g class="lcr-pegs">${peg}</g></svg>` +
      `<svg class="lcr-wheel__hub" viewBox="-48.2 -48.2 96.4 96.4" aria-hidden="true"><circle class="lcr-hub-o" r="10.1"/><circle class="lcr-hub-i" r="8.45"/><circle class="lcr-hub-g" r="7.7"/>` +
      `<g class="lcr-pouch" transform="translate(0 .6)">` +                                     // 복주머니 (lucky pouch)
      `<path class="lcr-pouch__b" d="M-3.3-1.5C-5.9.2-5.9 5.4 0 5.5 5.9 5.4 5.9.2 3.3-1.5Z"/>` +
      `<path class="lcr-pouch__f" d="M-3.1-1.7L-4.5-4.7-2-3.7 0-5.5 2-3.7 4.5-4.7 3.1-1.7Z"/>` +
      `<rect class="lcr-pouch__t" x="-3.7" y="-2.35" width="7.4" height="1.25" rx=".6"/>` +
      `<path class="lcr-pouch__k" d="M-.9-1.7C-2.3-.6-2.4.9-2 2.1M.9-1.7C2.3-.6 2.4.9 2 2.1"/>` +
      `<text class="lcr-pouch__w" y="3.7" text-anchor="middle" font-size="3.6">복</text></g></svg></div>`;
  };

  /* two 연등 lanterns hanging in the top-right corner (sway + flicker; same markup in s22 and s23 so the hold is seamless) */
  R.lanternsHTML = () => {
    const svg = (window.LCKit && LCKit.kr && LCKit.kr.svg.lantern) || '';
    return `<div class="lcr-lanterns" aria-hidden="true">` +
      `<div class="lcr-ln lcr-ln--a"><div class="k-lantern" style="--k-phase:-1.3s"><div class="k-flicker" style="--k-phase:-.4s">${svg}</div></div></div>` +
      `<div class="lcr-ln lcr-ln--b"><div class="k-lantern" style="--k-phase:-2.9s"><div class="k-flicker" style="--k-phase:-1.7s">${svg}</div></div></div></div>`;
  };

  /* pointer: cupid arrow (fletching, shaft, heart head), pivot near the nock */
  R.pointerHTML = (p) => `<div class="lcr-ptr" style="transform:rotate(${(p || 0).toFixed(2)}deg)" aria-hidden="true"><svg viewBox="0 0 12 27.4">` +
    `<rect class="lcr-ptr__shaft" x="5.32" y="3.2" width="1.36" height="17.2" rx=".68"/>` +
    `<path class="lcr-ptr__fl" d="M6 12.4L1.2 8.2V.5L6 4.6Z"/><path class="lcr-ptr__fr" d="M6 12.4L10.8 8.2V.5L6 4.6Z"/>` +
    `<path class="lcr-ptr__st" d="M2.5 3.1L6 6.1M2.5 6.1L6 9.1M9.5 3.1L6 6.1M9.5 6.1L6 9.1"/>` +
    `<g transform="translate(6 22.3) scale(2.86)"><path class="lcr-ptr__h" d="${R.HEART}"/><path class="lcr-hl" d="M-1.12-1.08c.32-.28.72-.26.9.04-.32-.02-.62.1-.9.34Z"/></g></svg></div>`;

  /* controller: one frame loop drives wheel, rings and pointer */
  R.ctl = (el, ctx, init) => {
    const wheel = el.querySelector('.lcr-wheel__rot');
    const ptr = el.querySelector('.lcr-ptr');
    const rings = [...el.querySelectorAll('.lcr-ring')];
    const S = {
      theta: init.theta, theta0: init.theta, phi0: init.phi.slice(), ringT: 0, ringHold: init.ringHold || 0,
      p: init.p || 0, q: init.q || 0, spin: null, wob: null, onLand: null, sid: init.sid, extra: 0, t: 0,
    };
    const omega = () => {                                   // deg/ms
      const sp = S.spin; if (!sp) return 0;
      const x = (sp.t - sp.t0) / sp.dur; if (x >= 1 || x < 0) return 0;
      return sp.total * 3 * (1 - x) * (1 - x) / sp.dur;
    };
    const bound = (w) => {                                  // most negative push of the six pegs
      const att = w <= .45 ? 1 : Math.max(.18, 1 - (w - .45) / .4 * .82);
      let b = 0;
      for (let k = 0; k < 6; k++) {
        let a = ((S.theta + k * 60) % 360 + 540) % 360 - 180;
        if (a > -2 && a < 12) b = Math.min(b, -11 * (a + 2) / 14 * att);
      }
      return b;
    };
    let bPrev = bound(0);
    const K = .034 * .034, C = 2 * .8 * .034;               // spring 34 rad/s, zeta .8
    const api = {
      S,
      spin(total, dur, t, x0) {                             // cubic-out from the current angle
        S.spin = { from: S.theta, total, dur, t0: t - (x0 || 0) * dur, t };
        if (x0) S.spin.from = S.theta - total * cubicOut(x0);
      },
      wobble(t) { S.wob = { t0: t }; },
      get spinning() { return !!S.spin; },
      render() {
        const pw = S.wob ? (() => { const u = S.t - S.wob.t0; if (u < 0) return 0; if (u > 1600) { S.wob = null; return 0; } return 6.7 * Math.exp(-u / 350) * Math.sin(2 * Math.PI * u / 320); })() : 0;
        if (wheel) wheel.style.transform = `rotate(${S.theta.toFixed(3)}deg)`;
        if (ptr) ptr.style.transform = `rotate(${(S.p + pw + S.extra).toFixed(2)}deg)`;
        rings.forEach((rg, j) => {
          const g = R.RINGS[j];
          rg.style.transform = `rotate(${(S.phi0[j] + g.c * (S.theta - S.theta0) + g.v * S.ringT / 1000).toFixed(3)}deg)`;
        });
      },
      step(dt, t) {
        S.t = t;
        dt = Math.min(Math.max(dt, 0), 50);
        S.ringT = Math.max(0, t - S.ringHold);
        const sp = S.spin;
        if (sp) {
          sp.t = t;
          const x = (t - sp.t0) / sp.dur;
          S.theta = sp.from + sp.total * cubicOut(x);
          // ratchet: one click each time a peg passes the arrow (six pegs, every 60 deg), slowing with the wheel
          const pk = Math.floor((S.theta + 2) / 60);
          if (S.pk != null && pk !== S.pk && ctx.sfx) ctx.sfx('ratchet', { gain: 0.65 + 0.35 * Math.min(1, omega() / 0.5) });
          S.pk = pk;
          if (x >= 1) { S.spin = null; const f = S.onLand; S.onLand = null; if (f) f(t); }
        }
        const w = omega();
        const n = Math.max(1, Math.ceil(dt / 4)), h = dt / n;
        for (let i = 0; i < n; i++) {
          const b = bound(w), bv = (b - bPrev) / h; bPrev = b;
          S.q += (-K * S.p - C * S.q) * h; S.p += S.q * h;
          if (S.p > b) { S.p = b; S.q = Math.min(S.q, bv); }
        }
        api.render();
        R.state = { theta: S.theta, phi: rings.map((rg, j) => S.phi0[j] + R.RINGS[j].c * (S.theta - S.theta0) + R.RINGS[j].v * S.ringT / 1000),
          p: S.p, q: S.q, spin: S.spin ? { x: Math.min(1, (t - S.spin.t0) / S.spin.dur), total: S.spin.total, dur: S.spin.dur } : null,
          from: S.sid, at: performance.now() };
      },
    };
    return api;
  };
  window.LCRoulette = R;
})();
/* @shared-end */
(() => {
  'use strict';
  const COPY = {
    kicker: (n) => `룰렛 위의 데이트 ${n}가지`,
    title: '오늘 우리\n어디 갈까?',
    chapter: (n) => `제${n}장 · 룰렛이 정해줄게`,
    lede: '우리다운 데이트 여섯 가지. 오늘은 운에 맡겨 보자.',
    ledeN: (w) => `우리다운 데이트 ${w} 가지. 오늘은 운에 맡겨 보자.`,
  };
  const NUMW = ['', '한', '두', '세', '네', '다섯', '여섯'];
  const R = window.LCRoulette;
  /* the question of the wheel: the demo keeps its line break; a buyer's question is broken in two balanced lines */
  const question = (d) => {
    const q = d && d.custom && d.wheel && String(d.wheel.question || '').trim();
    if (!q || q === COPY.title.replace('\n', ' ')) return COPY.title;
    const w = q.split(/\s+/);
    if (w.length < 2 || q.length <= 7) return q;
    let best = 1, bd = Infinity;
    for (let i = 1; i < w.length; i++) { const dd = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (dd < bd) { bd = dd; best = i; } }
    return w.slice(0, best).join(' ') + '\n' + w.slice(best).join(' ');
  };

  /* every character, space and line break takes one typing slot (like the reference); the caret of a
     letter stays until the next letter shows (--c slots) */
  function typed(title) {
    const flat = [...title];
    const at = []; flat.forEach((ch, k) => { if (!/\s/.test(ch)) at.push(k); });
    let n = 0;
    const lines = title.split('\n').map((line) => line.split(' ').map((w) =>
      `<span class="lcr-wd">${[...w].map((ch) => {
        const k = at[n], c = n + 1 < at.length ? at[n + 1] - k : 1; n++;
        return `<span class="lcr-ch" style="--i:${k};--c:${c}">${R.esc(ch)}</span>`;
      }).join('')}</span>`).join(' '));
    return { html: lines.join('<br>'), last: at[at.length - 1] };
  }

  LCStories.define('s22', {
    title: '7장 · 룰렛이 정해줄게',
    duration: 5300,
    html(d) {
      const labels = R.labels(d);
      const theta0 = R.REST - R.SPIN22.total;
      const count = R.count(d) || 6;
      const chapNo = (d.chapterNo && d.chapterNo.s22) || 7;
      const title = question(d);
      const ty = typed(title);
      const lastI = ty.last;
      return `<div class="lcr-scene">
        <div class="lcr-rings">${R.ringsHTML('22', labels, R.RINGS.map((g) => g.phase))}</div>
        <div class="lcr-wheel" aria-hidden="true">${R.wheelHTML(labels, theta0)}<i class="k-hit-ring s22-ring" style="--d:3150ms"></i></div>
        ${R.lanternsHTML()}
        ${R.pointerHTML(-32)}
        <p class="k-kicker lcr-kick s22-kick">${R.esc(COPY.kicker(count))}</p>
        <h2 class="lcr-title s22-type" aria-label="${R.esc(title.replace('\n', ' '))}" style="--last:${lastI}">${ty.html.replace(`style="--i:${lastI};`, `data-end style="--i:${lastI};`)}</h2>
        <div class="s22-foot">
          <p class="k-kicker s22-foot__k"><i class="s22-foot__dot" aria-hidden="true"></i>${R.esc(COPY.chapter(chapNo))}</p>
          <p class="s22-foot__b">${R.esc(count === 6 ? COPY.lede : COPY.ledeN(NUMW[count]))}</p>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      const ctl = R.ctl(el, ctx, { theta: R.REST - R.SPIN22.total, phi: R.RINGS.map((g) => g.phase), p: -32, sid: 's22' });
      if (ctx.reduced) {
        ctl.S.theta = R.REST; ctl.S.ringT = 0;
        const b = -11 * (R.REST + 2) / 14; ctl.S.p = b;
        ctl.render();
        R.state = { theta: R.REST, phi: R.RINGS.map((g, j) => g.phase + g.c * R.SPIN22.total), p: b, q: 0, spin: null, from: 's22', at: performance.now() };
        return;
      }
      ctl.spin(R.SPIN22.total, R.SPIN22.dur, 0);
      // payoff: the wheel settles -> gold sparks pop at the arrow tip
      ctx.later(() => {
        const pt = el.querySelector('.lcr-ptr'), r = el.getBoundingClientRect(), q = pt && pt.getBoundingClientRect();
        if (q && r.height && window.LCKit && LCKit.kr.burst) LCKit.kr.burst(el.querySelector('.lcr-scene'), { x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((q.bottom - r.top) / r.height * 100).toFixed(1) + '%', n: 14, kind: 'spark', spread: 22, colors: ['#F2BE3C', '#FFE3A0', '#DDB25A', '#F7F0E1'], ctx });
      }, R.SPIN22.dur - 120);
      /* the arrow is jostled while the wheel starts (reference: -32 -> -46 -> back to ~0 by 560 ms) */
      const J = [[0, -32], [140, -46], [260, -25], [380, -15], [470, -7], [560, -1.5], [660, 0]];
      const jolt = (t) => {
        if (t >= J[J.length - 1][0]) return 0;
        let k = 0; while (J[k + 1][0] < t) k++;
        const [t0, a] = J[k], [t1, b] = J[k + 1], u = (t - t0) / (t1 - t0), s = u * u * (3 - 2 * u);
        return a + (b - a) * s;
      };
      ctl.S.p = 0;
      ctx.frame((dt, t) => { ctl.S.extra = jolt(t); ctl.step(dt, t); });
    },
  });
})();
