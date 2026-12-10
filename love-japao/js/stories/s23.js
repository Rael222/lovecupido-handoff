/* ---------- s23 · 今日はどこへ行く？ (gated game) ----------
   Takes over s22's 和傘 scene live (LCRoulette.state). Tap the umbrella: it spins, the みくじ棒 clicks on the
   rib caps, and an おみくじ slip comes out of the hub and unrolls: 大吉, the destination and its line, the
   couple's seal. Sakura petals and gold leaf drift down. "もう一回" spins again; the pill goes on. */
/* @shared-begin: LCRoulette (keep identical in s22.js and s23.js) */
/* ---------- LCRoulette: the 和傘 (janome paper umbrella) scene shared by s22 (chapter card) and s23 (the game) ----------
   This block is identical in s22.js and s23.js (whichever loads first defines it), so each story also works
   on its own in the lab. All sizes are in fs units (1fs = var(--k-fs) = 1cqw on a 390 x 844 stage).
   The "wheel" is a 和傘 seen from above: six washi panels (朱 / 生成り / 藍) on 48 bamboo ribs, a 蛇の目 ring,
   the paper sagging between the rib tips, a 轆轤 hub. The pointer is a みくじ棒 (omikuji stick) on a red cord.
   Motion model (unchanged):
   - umbrella: cubic-out spins (chapter: 901.5 deg in 3300 ms; tap: 1000-1300 deg in 3400 ms)
   - rings: geared to the umbrella (+.35 / +.17 / -.055 of its rotation) plus a slow drift (+3.1 / +2.5 / -1.9 deg/s)
   - pointer: the six rib caps (露先) on the rim push the stick's tip (contact ramp -2..12 deg, 11 deg max, softer
     when the umbrella is very fast), a spring brings it back; a damped wobble on landing. */
(() => {
  'use strict';
  if (window.LCRoulette) return;
  const RAD = Math.PI / 180;
  const cubicOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  /* small five-petal sakura (±1.7 units), used between the words of the rings */
  const SAKURA = (() => {
    const r = 1.7, rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    const f = (p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2);
    let d = '';
    for (let k = 0; k < 5; k++) {
      const a = k * 72 * RAD, q = (x, y) => f(rot(x * r, y * r, a));
      d += `M0 0C${q(-.46, -.3)} ${q(-.6, -.8)} ${q(-.22, -1)}L${q(0, -.82)}L${q(.22, -1)}C${q(.6, -.8)} ${q(.46, -.3)} 0 0Z`;
    }
    return d;
  })();

  const R = {
    REST: 1.5,                                   // umbrella angle where the chapter spin lands
    SPIN22: { total: 901.5, dur: 3300 },
    TAP: { dur: 3400, min: 1010, max: 1300 },
    WR: 43.6,                                    // canopy radius
    CY: 123.6,                                   // umbrella centre from the top of the stage
    RINGS: [
      { r: 60.5, c: 0.35, v: 3.1, phase: 0 },
      { r: 81.3, c: 0.17, v: 2.5, phase: 14 },
      { r: 103.6, c: -0.055, v: -1.9, phase: -9 },
    ],
    RING_FS: 8.4,
    // washi panels, clockwise from the separator under the pointer (rest pose)
    SLICES: [
      { fill: 'shu', ink: 'kinari' }, { fill: 'kinari', ink: 'shu' }, { fill: 'ai', ink: 'kinari' },
      { fill: 'shu', ink: 'kinari' }, { fill: 'kinari', ink: 'ai' }, { fill: 'ai', ink: 'kinari' },
    ],
    MARK: SAKURA,
    state: null,                                 // live hand-over from s22 to s23
    cubicOut,
  };

  /* the umbrella always has six panels: fewer options (1-5) are repeated in turn; R.count = distinct plans */
  R.opts = (d) => ((d && d.wheel && d.wheel.options) || []).filter((o) => o && String(o.label || '').trim()).slice(0, 6);
  R.count = (d) => R.opts(d).length;
  R.labels = (d) => {
    const L = R.opts(d).map((o) => { const t = [...String(o.label).trim()]; return t.length > 8 ? t.slice(0, 7).join('') + '…' : t.join(''); });
    return L.length ? Array.from({ length: 6 }, (_, i) => L[i % L.length]) : [];
  };
  /* a buyer's question has no '\n': break it between phrases (~7 em per line, the title is nowrap) and shrink
     the type past three lines. → { text (with '\n'), style ('' or a font-size) } */
  R.titleFit = (q) => {
    q = String(q);
    if (q.indexOf('\n') >= 0) return { text: q, style: '' };
    const em = (t) => [...t].reduce((a, ch) => a + (/[ -~]/.test(ch) ? .62 : 1), 0);
    const total = em(q), cap = 7, base = 10.2;
    const per = total <= cap ? cap : Math.max(cap * .6, Math.ceil(total / Math.ceil(total / cap)));
    const ph = window.LCKit && LCKit.phrases ? LCKit.phrases(q) : [...q];
    const lines = [''];
    ph.forEach((p) => { const cur = lines[lines.length - 1]; if (cur && em(cur + p) > per + .5) lines.push(p); else lines[lines.length - 1] = cur + p; });
    const widest = Math.max(...lines.map(em));
    const fs = Math.min(base, base * cap / widest, lines.length > 3 ? base * 3 / lines.length : base);
    return { text: lines.join('\n'), style: fs < base ? `font-size:calc(${fs.toFixed(2)} * var(--k-fs))` : '' };
  };
  R.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ring words: widths are fixed with textLength so the layout never depends on font metrics (CJK = 1em) */
  const wordW = (s, fs) => [...s].reduce((a, ch) => a + (/[　-鿿＀-￯]/.test(ch) ? 1 : /[IJ1]/.test(ch) ? .42 : /[MW]/.test(ch) ? .98 : .74), 0) * fs + ([...s].length - 1) * .06 * fs;
  function ringRow(words, r, fs, cls) {
    const C = 2 * Math.PI * r, GAP = fs * 1.5;
    const ws = words.map((w) => wordW(w, fs));
    const used = ws.reduce((a, b) => a + b, 0);
    const g = (C - used) / words.length;                 // >= GAP by construction
    let s = 0, out = '';
    words.forEach((w, i) => {
      out += `<path class="lcr-rh" d="${R.MARK}" transform="rotate(${(s / C * 360).toFixed(2)}) translate(0 ${(-r).toFixed(2)}) scale(${(fs * .19).toFixed(3)})"/>`;
      s += g / 2;
      out += `<text class="lcr-rw ${typeof cls === 'function' ? cls(i) : cls}" dy=".36em"><textPath href="#__PID__" startOffset="${s.toFixed(2)}" textLength="${ws[i].toFixed(2)}" lengthAdjust="spacing">${R.esc(w)}</textPath></text>`;
      s += ws[i] + g / 2;
    });
    return { html: out, gap: g, min: GAP };
  }
  function fillRing(labels, j, r, fs) {
    const C = 2 * Math.PI * r, GAP = fs * 1.5;
    const out = []; let len = 0, k = j * 2 + 1;
    if (!labels.length) return out;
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

  /* umbrella: rotating svg (panels, ribs, janome ring, labels, dim layer, rib caps) + rotating washi + static dome/hub */
  R.wheelHTML = (labels, theta, sid) => {
    const r = R.WR, P = (a, rr) => [(rr * Math.sin(a * RAD)).toFixed(3), (-rr * Math.cos(a * RAD)).toFixed(3)];
    const RIBS = 8;                                          // ribs per panel (48 in all)
    const step = 60 / RIBS;
    const scallop = (a0, n) => {                             // paper sags a little between two rib tips
      let s = '';
      for (let j = 1; j <= n; j++) { const c = P(a0 + (j - .5) * step, r * .968), t = P(a0 + j * step, r); s += `Q${c[0]} ${c[1]} ${t[0]} ${t[1]}`; }
      return s;
    };
    const slice = (i) => { const a = P(i * 60, r); return `M0 0L${a[0]} ${a[1]}${scallop(i * 60, RIBS)}Z`; };
    const band = (i, r1, r2) => {
      const a = P(i * 60, r2), b = P(i * 60 + 60, r2), c = P(i * 60 + 60, r1), e = P(i * 60, r1);
      return `M${a[0]} ${a[1]}A${r2} ${r2} 0 0 1 ${b[0]} ${b[1]}L${c[0]} ${c[1]}A${r1} ${r1} 0 0 0 ${e[0]} ${e[1]}Z`;
    };
    let sl = '', bd = '', dim = '', sep = '', peg = '', lab = '', rib = '';
    for (let i = 0; i < 6; i++) {
      const L = [...(labels[i] || '')], c = i * 60 + 30, S = R.SLICES[i];
      sl += `<path class="lcr-sl lcr-sl--${S.fill}" d="${slice(i)}"/>`;
      bd += `<path class="lcr-band lcr-band--${S.ink}" d="${band(i, 36.2, 39.4)}"/><path class="lcr-band lcr-band--${S.ink} is-thin" d="${band(i, 33.9, 34.45)}"/>`;
      dim += `<path data-i="${i}" d="${slice(i)}"/>`;
      // the word is written down the panel (縦書き), from the rim towards the hub: upright when the panel is on top
      const n = Math.max(1, L.length), fs = n <= 2 ? 6.4 : n === 3 ? 5.7 : Math.min(5.1, 22.5 / (n * 1.05)), pitch = fs * 1.05, rc = 24.6;
      let chars = '';
      L.forEach((ch, k) => {
        const rr = rc + (n - 1) * pitch / 2 - k * pitch, p = P(c, rr), turn = /[ー〜―]/.test(ch) ? 90 : 0;
        chars += `<text transform="translate(${p[0]} ${p[1]}) rotate(${c + turn})" text-anchor="middle" dy=".36em">${R.esc(ch)}</text>`;
      });
      lab += `<g class="lcr-lab lcr-lab--${S.ink}" data-i="${i}" font-size="${fs.toFixed(2)}">${chars}</g>`;
      const s0 = P(i * 60, 10.4), s1 = P(i * 60, r);
      sep += `<line x1="${s0[0]}" y1="${s0[1]}" x2="${s1[0]}" y2="${s1[1]}"/>`;
      const pg = P(i * 60, 44.1); peg += `<circle cx="${pg[0]}" cy="${pg[1]}" r=".86"/>`;
      for (let j = 1; j < RIBS; j++) { const q0 = P(i * 60 + j * step, 10.6), q1 = P(i * 60 + j * step, r - .2); rib += `M${q0[0]} ${q0[1]}L${q1[0]} ${q1[1]}`; }
    }
    let edge = ''; { const a = P(0, r); edge = `M${a[0]} ${a[1]}${scallop(0, 6 * RIBS)}Z`; }
    const gid = `lcrdome${sid || ''}`;
    return `<div class="lcr-wheel-in">` +
      `<svg class="lcr-wheel__rot" viewBox="-48.2 -48.2 96.4 96.4" style="transform:rotate(${theta.toFixed(3)}deg)" aria-hidden="true">` +
      `<circle class="lcr-outline" r="46.4"/><path class="lcr-shadow" d="${edge}"/>${sl}<path class="lcr-ribs" d="${rib}"/><g class="lcr-bands">${bd}</g>` +
      `<circle class="lcr-tougami" r="14.6"/><g class="lcr-labs">${lab}</g><g class="lcr-dim">${dim}</g>` +
      `<g class="lcr-seps">${sep}</g><path class="lcr-edge" d="${edge}"/><g class="lcr-pegs">${peg}</g></svg>` +
      `<i class="lcr-wheel__tex" style="transform:rotate(${theta.toFixed(3)}deg)" aria-hidden="true"></i>` +
      `<svg class="lcr-wheel__hub" viewBox="-48.2 -48.2 96.4 96.4" aria-hidden="true">` +
      `<defs><radialGradient id="${gid}"><stop offset=".25" stop-color="#fff" stop-opacity=".1"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient></defs>` +
      `<circle r="${r}" fill="url(#${gid})"/>` +
      `<circle class="lcr-hub-o" r="10.1"/><circle class="lcr-hub-i" r="8.45"/>` +
      `<path class="lcr-hub-f" d="${Array.from({ length: 16 }, (_, k) => { const a = P(k * 22.5, 6.3), b = P(k * 22.5, 8.1); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }).join('')}"/>` +
      `<circle class="lcr-hub-c" r="5.5"/><circle class="lcr-hub-k" r="2"/><circle class="lcr-hl" cx="-.6" cy="-.7" r=".7"/></svg></div>`;
  };

  /* pointer: a みくじ棒 (omikuji stick, 「大吉」 brushed on it) hanging from a red cord knot; pivot at the knot */
  R.pointerHTML = (p) => `<div class="lcr-ptr" style="transform:rotate(${(p || 0).toFixed(2)}deg)" aria-hidden="true"><svg viewBox="0 0 12 27.4">` +
    `<path class="lcr-ptr__cord" d="M6 4.6C3.3 3 3.7-.4 6 .5 8.3-.4 8.7 3 6 4.6Z"/>` +
    `<rect class="lcr-ptr__stick" x="4.45" y="5.1" width="3.1" height="16.6" rx="1.1"/>` +
    `<path class="lcr-ptr__grain" d="M5.3 6.4V20M6.75 7.2V19.4"/>` +
    `<text class="lcr-ptr__t" x="6" y="10.9" text-anchor="middle">大</text><text class="lcr-ptr__t" x="6" y="14.3" text-anchor="middle">吉</text>` +
    `<rect class="lcr-ptr__band" x="4.45" y="19.5" width="3.1" height=".75"/>` +
    `<path class="lcr-ptr__tip" d="M4.45 20.9H7.55V23L6 27 4.45 23Z"/>` +
    `<circle class="lcr-ptr__knot" cx="6" cy="4.8" r="1.35"/><circle class="lcr-hl" cx="5.55" cy="4.35" r=".42"/></svg></div>`;

  /* controller: one frame loop drives umbrella, rings and pointer */
  R.ctl = (el, ctx, init) => {
    const wheels = [...el.querySelectorAll('.lcr-wheel__rot, .lcr-wheel__tex')];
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
    const bound = (w) => {                                  // most negative push of the six rib caps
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
        const tf = `rotate(${S.theta.toFixed(3)}deg)`;
        wheels.forEach((w) => { w.style.transform = tf; });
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
          // ratchet: one click each time a rib cap passes the stick (six caps, every 60 deg), slowing with the umbrella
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
    kicker: (n) => `行き先の候補は、${n}つ`,
    title: '今日は\nどこへ行く？',
    hint: 'タップして、運だめし',
    spinning: 'さて、どこへ…',
    head: 'おみくじ',
    luck: '大吉',
    dest: '行き先',
    again: 'もう一回',
    pill: '次の章へ',
    wheel: '和傘をまわして、今日の行き先を決める',
    result: (w, l) => `おみくじは大吉。今日の行き先は「${w}」。${l || ''}`,
    lineDefault: 'ふたりなら、どこへ行っても大吉。',
  };
  const R = window.LCRoulette;
  /* the question: the demo keeps its line break; a buyer's question (d.wheel.question) wraps on its own */
  const question = (d) => {
    const q = d && d.custom && d.wheel && String(d.wheel.question || '').trim();
    return q && q !== COPY.title.replace('\n', '') ? q : COPY.title;
  };
  /* sakura petals + gold leaf (金箔) */
  const PETAL = ['#F1BCC6', '#F6D3DA', '#DE7D97', '#FBF8F1', '#F1BCC6'];
  const GOLD = ['#C9A24A', '#E2C27A', '#B8902F'];

  function typed(title) {
    let i = 0;
    return title.split('\n').map((line) => `<span class="lcr-wd">${[...line].map((ch) => `<span class="lcr-ch" style="--i:${i++}">${R.esc(ch)}</span>`).join('')}</span>`).join('<br>');
  }
  /* where the scene starts: straight from s22 (live state) or at rest */
  function initState() {
    const live = document.querySelector('.st-22.is-in:not(.is-old):not(.is-out)');
    const st = R.state;
    if (live && st && st.from === 's22') return { theta: st.theta, phi: st.phi.slice(), p: st.p, q: st.q || 0, spin: st.spin, live: true };
    const b = -11 * (R.REST + 2) / 14;
    return { theta: R.REST, phi: R.RINGS.map((g) => g.phase + g.c * R.SPIN22.total + g.v * 5.3), p: b, q: 0, spin: null, live: false };
  }

  LCStories.define('s23', {
    title: '今日はどこへ行く？',
    duration: 0,
    html(d) {
      const labels = R.labels(d);
      const title = question(d), fit = R.titleFit(title);
      const s = initState(); R.pending = s;
      return `<div class="lcr-scene">
        <i class="wa-washi wa-washi--light lcr-washi" aria-hidden="true"></i>
        <div class="lcr-rings">${R.ringsHTML('23', labels, s.phi)}</div>
        <div class="lcr-wheel" role="button" tabindex="0" aria-label="${R.esc(COPY.wheel)}">${R.wheelHTML(labels, s.theta, '23')}</div>
        ${R.pointerHTML(s.p)}
        <p class="k-kicker lcr-kick">${R.esc(COPY.kicker(R.count(d) || 6))}</p>
        <h2 class="lcr-title" aria-label="${R.esc(title.replace('\n', ''))}"${fit.style ? ` style="${fit.style}"` : ''}>${typed(fit.text)}</h2>
        <div class="s23-hint">
          <p class="k-hand s23-hint__tap">${R.esc((d.wheel && d.wheel.hint) || COPY.hint)}</p>
          <p class="k-hand s23-hint__spin" aria-hidden="true">${R.esc(COPY.spinning)}</p>
        </div>
        <span class="s23-ripple" aria-hidden="true"></span>
        <div class="s23-fx" aria-hidden="true"></div>
        <div class="s23-slot"><div class="s23-card"></div></div>
        <p class="s23-live" aria-live="polite"></p>
        <div class="s23-actions">
          <button class="k-kicker s23-again wa-tap" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"/></svg>${R.esc(COPY.again)}</button>
          <button class="k-pill s23-pill" type="button">${R.esc(COPY.pill)}</button>
        </div>
        <canvas class="s23-confetti" aria-hidden="true"></canvas>
      </div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      const d = ctx.d || {};
      const labels = R.labels(d);
      const opts = R.opts(d);                                  // 1-6 buyer options; the six panels repeat them
      const kanji = (d.couple && d.couple.kanji) || ['結', '陽'];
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
      const fx = el.querySelector('.s23-fx');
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
        actions.classList.remove('is-live');
        fx.innerHTML = '';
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
      /* the result: an おみくじ slip comes out of the hub and unrolls downwards (大吉 + the destination + its line) */
      function land(t) {
        phase = 'result';
        const pick = opts.length ? opts[winner % opts.length] : null;
        const word = pick ? String(pick.label).trim() : (labels[winner] || '');
        const line = (pick && String(pick.line || '').trim()) || COPY.lineDefault;
        const long = [...word].length > 5 ? ` style="--dl:${[...word].length}"` : '';
        const seal = window.LCKit && LCKit.hanko ? LCKit.hanko(kanji, { size: 'calc(9.4 * var(--k-fs))', cls: 'wa-stamp s23-seal', d: '1580ms', rot: -6 }) : '';
        card.innerHTML = `<div class="s23-paper"><i class="wa-washi" aria-hidden="true"></i>` +
          `<p class="s23-head"><span>${R.esc(COPY.head)}</span><b>第${R.esc(window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(winner + 1) : winner + 1)}番</b></p>` +
          `<div class="s23-body wa-tate">` +
          `<p class="s23-luck">${R.esc(COPY.luck)}</p>` +
          `<p class="s23-dest"><span class="s23-dest__k">${R.esc(COPY.dest)}</span><span class="s23-dest__w"${long}>${R.esc(word)}</span></p>` +
          `<p class="s23-line">${R.esc(line)}</p></div>${seal}</div>` +
          `<span class="s23-roll" aria-hidden="true"></span>`;
        // payoff: one hanabi over the slip as 大吉 lands (gold + sakura)
        fx.innerHTML = window.LCKit && LCKit.hanabiHTML && !ctx.reduced ? LCKit.hanabiHTML({ x: '50%', y: '104cqw', size: '78cqw', color: '#F2D58A', color2: '#F1BCC6', count: 26, d: '1250ms', seed: 7 + winner }) : '';
        wins.forEach((g, j) => { g.innerHTML = R.winRow(labels[winner] || word, j).split('__PID__').join(g.dataset.pid); });
        dims.forEach((p) => p.classList.toggle('is-win', +p.dataset.i === winner));
        el.classList.remove('ph-again'); restart('ph-result');
        ctl.wobble(t + 300);
        ctx.later(() => { live.textContent = COPY.result(word, line); }, 600);
        ctx.later(() => { if (ctx.sfx) ctx.sfx('success'); }, 520);
        if (!ctx.reduced) ctx.later(() => conf.burst(), 1300);
        ctx.later(() => { if (phase === 'result') { actions.classList.add('is-live'); wheelBtn.removeAttribute('aria-disabled'); } }, ctx.reduced ? 300 : 1900);
      }

      wheelBtn.addEventListener('click', () => { if (phase === 'idle') spin(); });
      wheelBtn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && phase === 'idle') { e.preventDefault(); spin(); } });
      el.querySelector('.s23-again').addEventListener('click', () => { if (phase === 'result' && actions.classList.contains('is-live')) spin(); });
      el.querySelector('.s23-pill').addEventListener('click', () => { if (actions.classList.contains('is-live')) ctx.done(); });

      /* sakura petals and gold-leaf flecks open from behind the slip, drift and fall (canvas, ctx.frame) */
      const conf = (() => {
        const P = []; let W = 0, H = 0, fs = 1, dpr = 1, c2 = null, on = false;
        const setup = () => {
          const r = el.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return false;
          fs = Math.min(W / 100, H / 200); dpr = Math.min(2, window.devicePixelRatio || 1);
          cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c2 = cv.getContext('2d'); return true;
        };
        const petal = (g, s) => {
          g.beginPath(); g.moveTo(0, s * .5);
          g.bezierCurveTo(-s * .5, s * .22, -s * .42, -s * .42, -s * .13, -s * .5);
          g.lineTo(0, -s * .34); g.lineTo(s * .13, -s * .5);
          g.bezierCurveTo(s * .42, -s * .42, s * .5, s * .22, 0, s * .5); g.fill();
        };
        return {
          burst() {
            if (!c2 && !setup()) return;
            const sr = el.querySelector('.s23-slot').getBoundingClientRect(), er = el.getBoundingClientRect();
            const cx = W / 2, cy = sr.top - er.top + 4 * fs, u = fs / 3.9;
            for (let i = 0; i < 36; i++) {
              const side = i % 2 ? 1 : -1;
              const a = (-90 + side * (25 + Math.random() * 60)) * Math.PI / 180, sp = (.35 + Math.random() * .6) * u;
              const gold = i % 3 === 0;                                 // 24 petals + 12 gold flecks
              P.push({ x: cx + side * (6 + Math.random() * 16) * fs, y: cy + Math.random() * 30 * fs,
                vx: Math.cos(a) * sp * 1.6, vy: Math.sin(a) * sp, rot: Math.random() * 6.28, vr: (Math.random() * 2 - 1) * .006,
                flip: Math.random() * 6.28, vf: .003 + Math.random() * .006, sw: Math.random() * 6.28,
                w: gold ? (.8 + Math.random() * .9) * fs : (2 + Math.random() * 1.2) * fs, gold,
                col: gold ? GOLD[i % GOLD.length] : PETAL[i % PETAL.length], age: 0, life: 4600 + Math.random() * 2200 });
            }
            on = true;
          },
          step(dt) {
            if (!on || !c2) return;
            dt = Math.min(dt, 50);
            const g = c2; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
            const grav = .00028 * fs / 3.9, k = Math.exp(-.0032 * dt);
            let alive = 0;
            for (const p of P) {
              p.age += dt; if (p.age > p.life || p.y > H + 20) continue;
              alive++;
              p.vy += grav * dt; p.vx *= k; p.vy *= k;
              p.sw += .0022 * dt; p.x += (p.vx + Math.sin(p.sw) * .03 * fs / 3.9) * dt; p.y += p.vy * dt;
              p.rot += p.vr * dt; p.flip += p.vf * dt;
              const fade = Math.min(1, (p.life - p.age) / 700, p.age / 160);
              g.save(); g.globalAlpha = fade * (p.gold ? .95 : .9); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col;
              const c = Math.cos(p.flip);
              if (p.gold) { g.scale(1, Math.sign(c || 1) * (.25 + .75 * Math.abs(c))); g.fillRect(-p.w / 2, -p.w / 2, p.w, p.w * .8); }
              else { g.scale(.55 + .45 * Math.abs(c), 1); petal(g, p.w); }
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
