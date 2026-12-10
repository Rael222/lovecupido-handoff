/* ---------- s23 · 오늘 우리 어디 갈까? (the roulette game, gated, controls '>>') ----------
   Takes over from s22 with no wipe ('hold'): wheel, rings, arrow and question are drawn exactly where s22 leaves
   them (live hand-over through LCRoulette.state, so even a half-finished spin carries on); the layer fades in at
   240 ms (180 ms), so only the bottom block changes: chapter text -> handwritten hint (d.wheel.hint).
   Tap the wheel: hint out (150 ms), "돌아가는 중…" in at 180 ms; the wheel spins 1010-1370 deg in 3400 ms
   (cubic-out) and stops anywhere inside a random slice; pegs flick the arrow; the rings accelerate with it.
   Landing (R0): +30 hint out · +280 the other slices go dark · +300 the arrow wobbles ·
   +340 the rings switch to the winning word (inner ring first, 35 ms apart) · +520 the result card springs out of
   the wheel (rotate -12 -> -2.2, scale .22 -> 1, peak 1.2 at +214 ms) · +705 its syllables rise, 40 ms apart ·
   +760 오방색 confetti · +1220 red "찜" seal thumps · +1370 the option's line (d.wheel.options[i].line) ·
   +1660 "한 번 더" + pill. "한 번 더": card out (220 ms ease-in), actions out and down (150 ms), dark slices back,
   new spin at once, "돌아가는 중…" in at +170, rings back to the six plans at +350. Pill = ctx.done(). */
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
    hint: '룰렛을 눌러서 돌려봐',
    spinning: '돌아가는 중…',
    chose: '룰렛의 선택은',
    again: '한 번 더',
    pill: '다음 장으로',
    wheel: '룰렛 돌리기',
    seal: '찜',
    result: (w) => `룰렛의 선택은 ${w}.`,
    noteDefault: '오늘은 여기로 결정!',
  };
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
  // 오방색 + 한복 pink confetti (paper bits and little hearts)
  const CONF = ['#C8283A', '#F2BE3C', '#23439A', '#F7F0E1', '#3E8E7E', '#F08CAB', '#D9A93F'];

  function typed(title) {
    let i = 0;
    return title.split('\n').map((line) => line.split(' ').map((w) =>
      `<span class="lcr-wd">${[...w].map((ch) => `<span class="lcr-ch" style="--i:${i++}">${R.esc(ch)}</span>`).join('')}</span>`).join(' ')).join('<br>');
  }
  /* where the scene starts: straight from s22 (live state) or at rest */
  function initState() {
    const live = document.querySelector('.st-22.is-in:not(.is-old):not(.is-out)');
    const st = R.state;
    if (live && st && st.from === 's22') return { theta: st.theta, phi: st.phi.slice(), p: st.p, q: st.q || 0, spin: st.spin, live: true };
    const b = -11 * (R.REST + 2) / 14;
    return { theta: R.REST, phi: R.RINGS.map((g) => g.phase + g.c * R.SPIN22.total + g.v * 5.3), p: b, q: 0, spin: null, live: false };
  }
  /* red 도장 seal with "찜" (= "dibs, it's ours"): a carved square with slightly worn edges */
  const SEAL = `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path class="s23-seal__wax" d="${(() => {
    let d = ''; const pts = 64;
    for (let i = 0; i <= pts; i++) {
      const a = i / pts * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const sq = 8.6 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(sn), 5), 1 / 5);   // superellipse
      const r = sq + .22 * Math.sin(a * 13) + .14 * Math.sin(a * 7 + 2);
      d += (i ? 'L' : 'M') + (r * c).toFixed(2) + ' ' + (r * sn).toFixed(2);
    }
    return d + 'Z';
  })()}"/><rect class="s23-seal__ring" x="-6.7" y="-6.7" width="13.4" height="13.4" rx="1.6"/>` +
    `<text class="s23-seal__t" y="3.9" text-anchor="middle" font-size="11">${COPY.seal}</text></svg>`;

  LCStories.define('s23', {
    title: '오늘 우리 어디 갈까?',
    duration: 0,
    html(d) {
      const labels = R.labels(d);
      const s = initState(); R.pending = s;
      const title = question(d);
      return `<div class="lcr-scene">
        <div class="lcr-rings">${R.ringsHTML('23', labels, s.phi)}</div>
        <div class="lcr-wheel" role="button" tabindex="0" aria-label="${R.esc(COPY.wheel)}">${R.wheelHTML(labels, s.theta)}</div>
        ${R.lanternsHTML()}
        ${R.pointerHTML(s.p)}
        <p class="k-kicker lcr-kick">${R.esc(COPY.kicker(R.count(d) || 6))}</p>
        <h2 class="lcr-title" aria-label="${R.esc(title.replace('\n', ' '))}">${typed(title)}</h2>
        <div class="s23-hint">
          <p class="k-hand s23-hint__tap">${R.esc((d.wheel && d.wheel.hint) || COPY.hint)}</p>
          <p class="k-hand s23-hint__spin" aria-hidden="true">${R.esc(COPY.spinning)}</p>
        </div>
        <div class="s23-slot"><div class="s23-card"></div></div>
        <p class="s23-live" aria-live="polite"></p>
        <div class="s23-actions">
          <button class="k-kicker s23-again" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"/></svg>${R.esc(COPY.again)}</button>
          <button class="k-pill s23-pill" type="button">${R.esc(COPY.pill)}</button>
        </div>
        <canvas class="s23-confetti" aria-hidden="true"></canvas>
      </div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      const d = ctx.d || {};
      const labels = R.labels(d);
      const opts = R.opts(d);
      const s = R.pending || initState(); R.pending = null;
      const fromHold = s.live && ctx.from === 's22' && ctx.dir === 1;
      const ctl = R.ctl(el, ctx, { theta: s.theta, phi: s.phi, p: s.p, q: s.q, sid: 's23', ringHold: fromHold && !s.spin ? 420 : 0 });
      const wheelBtn = el.querySelector('.lcr-wheel');
      const card = el.querySelector('.s23-card');
      const live = el.querySelector('.s23-live');
      const actions = el.querySelector('.s23-actions');
      const dims = [...el.querySelectorAll('.lcr-dim path')];
      const wins = [...el.querySelectorAll('.lcr-ring__win')];
      const cv = el.querySelector('.s23-confetti');
      let phase = 'idle', winner = -1;

      const restart = (cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
      if (fromHold && s.spin && s.spin.x < 1 && !ctx.reduced) {         // s22 was left mid-spin: finish it
        phase = 'intro';
        ctl.spin(s.spin.total, s.spin.dur, 0, s.spin.x);
        ctl.S.onLand = () => { phase = 'idle'; };
      }

      function spin() {
        if (phase !== 'idle' && phase !== 'result') return;
        const again = phase === 'result';
        winner = Math.floor(Math.random() * 6);
        const jitter = (Math.random() * 2 - 1) * 21;
        const target = -(winner * 60 + 30 + jitter);
        let total = ((target - ctl.S.theta) % 360 + 360) % 360;
        while (total < R.TAP.min) total += 360;
        phase = 'spin';
        wheelBtn.setAttribute('aria-disabled', 'true');
        if (!ctx.reduced && window.LCKit && LCKit.kr.bounce) LCKit.kr.bounce(wheelBtn.querySelector('.lcr-wheel-in'));
        actions.classList.remove('is-live');
        if (again) { el.classList.remove('ph-result'); restart('ph-again'); }
        else el.classList.add('ph-spin');
        live.textContent = '';
        if (ctx.reduced) {
          ctl.S.theta += total; ctl.render();
          ctx.later(() => land(ctx.t), 260);
          return;
        }
        ctl.spin(total, R.TAP.dur, ctx.t);
        ctl.S.onLand = land;
      }
      function land(t) {
        phase = 'result';
        const word = labels[winner] || '';
        const pick = opts.length ? opts[winner % opts.length] : null;
        const note = (pick && String(pick.line || '').trim()) || COPY.noteDefault;
        card.innerHTML = `<i class="s23-gloss k-shimmer" aria-hidden="true"></i><span class="s23-seal">${SEAL}<i class="s23-seal__ring2"></i></span><p class="s23-card__k">${R.esc(COPY.chose)}</p>` +
          `<p class="s23-card__w" aria-label="${R.esc(word)}"><span class="s23-card__m">${[...word].map((ch, i) => `<span class="s23-l" style="--i:${i}">${R.esc(ch)}</span>`).join('')}</span></p>` +
          `<p class="k-hand s23-card__n">${R.esc(note)}</p>`;
        wins.forEach((g, j) => { g.innerHTML = R.winRow(word, j).split('__PID__').join(g.dataset.pid); });
        dims.forEach((p) => p.classList.toggle('is-win', +p.dataset.i === winner));
        el.classList.remove('ph-again'); restart('ph-result');
        ctl.wobble(t + 300);
        ctx.later(() => { live.textContent = COPY.result(word) + ' ' + note; }, 600);
        ctx.later(() => { if (ctx.sfx) ctx.sfx('success'); }, 520);
        if (!ctx.reduced) ctx.later(() => conf.burst(), 760);
        ctx.later(() => { if (phase === 'result') { actions.classList.add('is-live'); wheelBtn.removeAttribute('aria-disabled'); } }, ctx.reduced ? 300 : 1660);
      }

      wheelBtn.addEventListener('click', () => { if (phase === 'idle') spin(); });
      wheelBtn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && phase === 'idle') { e.preventDefault(); spin(); } });
      el.querySelector('.s23-again').addEventListener('click', () => { if (phase === 'result' && actions.classList.contains('is-live')) spin(); });
      el.querySelector('.s23-pill').addEventListener('click', () => { if (actions.classList.contains('is-live')) ctx.done(); });

      /* confetti: paper bits and little hearts burst from the card, flutter and fall (canvas, ctx.frame) */
      const conf = (() => {
        const P = []; let W = 0, H = 0, fs = 1, dpr = 1, c2 = null, on = false;
        const setup = () => {
          const r = el.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return false;
          fs = Math.min(W / 100, H / 200); dpr = Math.min(2, window.devicePixelRatio || 1);
          cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c2 = cv.getContext('2d'); return true;
        };
        const heart = (g, s) => {
          g.beginPath(); g.moveTo(0, s * .45);
          g.bezierCurveTo(-s * .1, s * .35, -s * .55, s * .05, -s * .55, -s * .18);
          g.bezierCurveTo(-s * .55, -s * .42, -s * .32, -s * .55, -s * .18, -s * .55);
          g.bezierCurveTo(-s * .06, -s * .55, 0, -s * .45, 0, -s * .36);
          g.bezierCurveTo(0, -s * .45, s * .06, -s * .55, s * .18, -s * .55);
          g.bezierCurveTo(s * .32, -s * .55, s * .55, -s * .42, s * .55, -s * .18);
          g.bezierCurveTo(s * .55, s * .05, s * .1, s * .35, 0, s * .45); g.fill();
        };
        return {
          burst() {
            if (!c2 && !setup()) return;
            const wr = el.querySelector('.lcr-wheel').getBoundingClientRect(), er = el.getBoundingClientRect();
            const cx = W / 2, cy = wr.top + wr.height / 2 - er.top - 2 * fs, u = fs / 3.9;
            for (let i = 0; i < 90; i++) {
              const a = (-90 + (Math.random() * 2 - 1) * 82) * Math.PI / 180, sp = (.5 + Math.random() * .8) * u;
              P.push({ x: cx + (Math.random() * 2 - 1) * 16 * fs, y: cy + (Math.random() * 2 - 1) * 4 * fs,
                vx: Math.cos(a) * sp * 1.7, vy: Math.sin(a) * sp, rot: Math.random() * 6.28, vr: (Math.random() * 2 - 1) * .012,
                flip: Math.random() * 6.28, vf: .006 + Math.random() * .012, sw: Math.random() * 6.28,
                w: (1.5 + Math.random() * 1.1) * fs, h: (.8 + Math.random() * .5) * fs, heart: Math.random() < .26,
                col: CONF[i % CONF.length], age: 0, life: 4300 + Math.random() * 2000 });
            }
            on = true;
          },
          step(dt) {
            if (!on || !c2) return;
            dt = Math.min(dt, 50);
            const g = c2; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
            const grav = .0006 * fs / 3.9, k = Math.exp(-.0035 * dt);
            let alive = 0;
            for (const p of P) {
              p.age += dt; if (p.age > p.life || p.y > H + 20) continue;
              alive++;
              p.vy += grav * dt; p.vx *= k; p.vy *= k;
              p.sw += .004 * dt; p.x += (p.vx + Math.sin(p.sw) * .024 * fs / 3.9) * dt; p.y += p.vy * dt;
              p.rot += p.vr * dt; p.flip += p.vf * dt;
              const fade = Math.min(1, (p.life - p.age) / 600);
              g.save(); g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col;
              if (p.heart) { g.scale(1, .6 + .4 * Math.abs(Math.cos(p.flip))); heart(g, p.w * 1.3); }
              else { const c = Math.cos(p.flip); g.scale(1, Math.sign(c || 1) * (.3 + .7 * Math.abs(c))); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
              g.restore();
            }
            if (!alive) { P.length = 0; on = false; g.clearRect(0, 0, W, H); }
          },
        };
      })();
      ctx.frame((dt, t) => { ctl.step(dt, t); conf.step(dt); });
    },
  });
})();
