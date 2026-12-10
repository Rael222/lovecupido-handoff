/* Love Cupido · Retrospectiva · s05 "A música de vocês"
   Um fone dividido por dois. Close nos dois fones encostados (um com cada nome), a câmera abre e os
   fios caem num coração; a ponta do coração vira o divisor em Y, o cabo desce e o plugue encaixa
   bem em cima do título da música. Um pulso de sinal sobe pelo cabo, os fones balançam, os nomes
   aparecem dentro do coração e o letreiro gigante começa a correr: a música começou. Depois, a conta.
   Toda a cena é um SVG (mundo 390 x 844) desenhado por código e movido por um relógio próprio que
   para no pause e no segurar. */
(function () {
  'use strict';

  /* ------------------------------------------------------------ copy (한국어) */
  const COPY = {
    title: '우리의 사운드트랙',
    kicker: '우리 둘 사이에 흐르는 노래',
    rank: '위',
    chart: '우리 차트',
    now: '지금 재생 중',
    lead: (d) => `${d.fmt.dm(d.start)}부터 한 번도 안 멈추고 틀었다면`,
    unit: '번',
    aria: (d, title, plays) => `이어폰 한 쌍을 나눠 낀 우리의 노래, ${title}. 우리 차트 1위. ${d.startLabel}부터 쉬지 않고 틀었다면 ${plays}번.`,
  };
  const CHORUS = 65;                                   // the bar starts at the chorus (1:05)
  const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  /* ------------------------------------------------------------ helpers */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const f = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(f) < 1e-5 || Math.abs(d) < 1e-6) break; t -= f / d; }
      return ((ay * t + by) * t + cy) * t;
    };
  }
  const E_WIRE = bez(0.45, 0, 0.2, 1);
  const E_OUT = bez(0.16, 1, 0.3, 1);
  const outQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
  /* damped spring released from x0 (rest 0), zero start velocity */
  function spring(t, k, c) {
    if (t <= 0) return 1;
    const w0 = Math.sqrt(k), z = c / (2 * w0);
    if (z >= 1) return Math.exp(-w0 * t) * (1 + w0 * t);
    const wd = w0 * Math.sqrt(1 - z * z);
    return Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
  }
  /* a nod: eases out to the peak in `up` ms, then springs back with a small overshoot */
  function nod(t, up, k, c) {
    if (t <= 0) return 0;
    if (t < up) return Math.sin((t / up) * Math.PI / 2);
    return spring((t - up) / 1000, k, c);
  }
  /* monotone cubic (Fritsch-Carlson) through [t, v] keys */
  function monotone(keys) {
    const n = keys.length, xs = keys.map(k => k[0]), ys = keys.map(k => k[1]);
    const d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const tau = 3 / Math.sqrt(s); m[i] = tau * a * d[i]; m[i + 1] = tau * b * d[i]; }
    }
    return (x) => {
      if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  /* ------------------------------------------------------------ geometry (world 390 x 844) */
  const BUD = { lx: 173, rx: 217, y: 189, r: 22 };   // heads touch at x 195
  const STEM_END = 62;                                // stem end, from the head centre
  const SL = [BUD.lx - STEM_END, 192.5];              // left wire starts here
  const TIP = [195, 455];                             // heart tip = Y-splitter
  const NP = 58;                                      // points per wire
  // left lobe of the heart, from the stem end to the tip (Catmull-Rom through these)
  const LOBE = [[SL[0], SL[1]], [88, 186], [62, 184.5], [42, 202], [33.5, 236], [37, 278], [56, 323], [93, 370], [144, 417], [TIP[0], TIP[1]]];

  function crSample(pts, per) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        out.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }
  function resample(pts, n) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = L[L.length - 1], out = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
      const want = total * k / (n - 1);
      while (j < L.length - 2 && L[j + 1] < want) j++;
      const seg = (L[j + 1] - L[j]) || 1, f = clamp((want - L[j]) / seg);
      out.push([lerp(pts[j][0], pts[j + 1][0], f), lerp(pts[j][1], pts[j + 1][1], f)]);
    }
    return { pts: out, len: total };
  }
  const END = resample(crSample(LOBE, 24), NP);       // closed heart (left wire)
  const WIRE_LEN = END.len;
  const START = END.pts.map((_, i) => { const s = i / (NP - 1); return [SL[0] - 410 * s, SL[1] + 7 * s * s]; });
  const CORD = { top: TIP[1] + 17, bot: 500 };       // cord from under the splitter to the jack
  const CORD_LEN = CORD.bot - TIP[1];

  /* camera: scale track measured on the reference (close-up 1.93x -> 1x), rotation follows */
  const CAM_S = monotone([[0, 1.93], [670, 1.958], [810, 1.846], [950, 1.765], [1080, 1.694], [1210, 1.623], [1350, 1.553], [1480, 1.472],
    [1610, 1.361], [1750, 1.21], [1880, 1.1], [2010, 1.05], [2150, 1.02], [2280, 1.01], [2400, 1]]);
  const Y0 = 0.47 * 844, Y1 = 0.445 * 844;           // where the pair sits on screen during the close-up
  // the framing lags the zoom: the pair climbs to its rest height a little after the scale (measured)
  const CAM_Y = monotone([[670, 0], [800, 0.08], [900, 0.14], [1000, 0.18], [1100, 0.22], [1200, 0.265], [1300, 0.31], [1400, 0.37],
    [1500, 0.435], [1600, 0.5], [1700, 0.625], [1800, 0.74], [1900, 0.85], [2000, 0.905], [2100, 0.945], [2200, 0.975], [2400, 1]]);
  function camera(T) {
    const s = CAM_S(T);
    let r, cy;
    if (T < 670) { const p = T / 670; r = lerp(-5, -5.3, p); cy = lerp(Y0, Y1, E_OUT(clamp(T / 520))); }
    else { r = -5.3 * (1 - E_WIRE(clamp((T - 670) / 560))); cy = lerp(Y1, BUD.y, CAM_Y(T)); }
    return { s, r, cy };
  }
  const camAttr = (c) => `translate(195 ${c.cy.toFixed(2)}) rotate(${c.r.toFixed(3)}) scale(${c.s.toFixed(4)}) translate(-195 ${-BUD.y})`;

  /* wires: the straight cable droops, then each point swings down and in to the heart, far ends first.
     Measured on the reference: the free end drops down the outside of the lobe while the cable gathers toward
     the bud (radius ~0.6 of its final length at 45 %), cuts across ABOVE the final tip, the two ends cross
     for a moment (angle overshoot) and then the V sinks into place as the cable relaxes (~2.1 s) */
  const E_SWING = monotone([[0, 0], [0.2, 0.17], [0.45, 0.65], [0.65, 0.99], [0.8, 1.074], [1, 1]]);
  const E_REEL = monotone([[0, 0], [0.45, 0.45], [0.8, 0.9], [1, 1]]);
  function gather(x) {                              // how much the cable is bunched toward the bud (fraction of r)
    if (x <= 0 || x >= 1) return 0;
    if (x < 0.42) { const q = Math.sin(Math.PI / 2 * x / 0.42); return 0.55 * q * q; }
    return 0.55 * Math.pow(1 - (x - 0.42) / 0.58, 1.1);
  }
  const WIRE_T0 = 950, WIRE_STAG = 200, WIRE_DUR = 1120;
  function wire(T, out) {
    const dr = E_WIRE(clamp((T - 700) / 800)), sagL = 4 + 100 * dr, sagQ = 6 + 30 * dr;   // the held cable droops first
    for (let i = 0; i < NP; i++) {
      const s = i / (NP - 1), B = END.pts[i];
      const A0 = SL[0] - 410 * s, A1 = SL[1] + sagL * s + sagQ * s * s;
      const x = clamp((T - WIRE_T0 - (1 - s) * WIRE_STAG) / WIRE_DUR);
      const e = E_REEL(x), ea = E_SWING(x);
      const ax = A0 - SL[0], ay = A1 - SL[1], bx = B[0] - SL[0], by = B[1] - SL[1];
      const ra = Math.hypot(ax, ay), rb = Math.hypot(bx, by);
      const aa = Math.atan2(ay, ax);
      let da = Math.atan2(by, bx) - aa; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const ang = aa + da * ea, r = lerp(ra, rb, e) * (1 - gather(x) * Math.pow(s, 1.5));
      const px = SL[0] + Math.cos(ang) * r, py = SL[1] + Math.sin(ang) * r;
      const cx = lerp(A0, B[0], e), cy = lerp(A1, B[1], e);
      out[i][0] = lerp(px, cx, 0.1); out[i][1] = lerp(py, cy, 0.1);
    }
    return out;
  }
  function progressAvg(T) { return E_WIRE(clamp((T - WIRE_T0 - WIRE_STAG / 2) / WIRE_DUR)); }
  /* signal pulse: a gaussian bump runs from the jack up the cord, then up both wires to the buds */
  const PULSE = { at: 3300, dur: 380, amp: 4.4, sigma: 0.05 };
  function pulseCentre(T) {
    const total = CORD_LEN + WIRE_LEN, p = (T - PULSE.at) / PULSE.dur;
    return lerp(-0.12 * total, total * 1.06, p);
  }
  function bump(u, c, total) { const z = (u - c) / (PULSE.sigma * total); return PULSE.amp * Math.exp(-0.5 * z * z); }
  function applyPulse(T, pts, sign) {
    if (T < PULSE.at || T > PULSE.at + PULSE.dur + 60) return pts;
    const total = CORD_LEN + WIRE_LEN, c = pulseCentre(T);
    return pts.map((p, i) => {
      const s = i / (NP - 1), u = CORD_LEN + (1 - s) * WIRE_LEN, b = bump(u, c, total);
      if (b < 0.02) return p;
      const a = pts[Math.max(0, i - 1)], z = pts[Math.min(NP - 1, i + 1)];
      let tx = z[0] - a[0], ty = z[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      return [p[0] - ty * b * sign, p[1] + tx * b * sign];
    });
  }
  function cordPts(T) {
    const n = 14, pts = [], total = CORD_LEN + WIRE_LEN, live = T >= PULSE.at && T <= PULSE.at + PULSE.dur + 60, c = live ? pulseCentre(T) : -1e9;
    for (let k = 0; k < n; k++) {
      const y = lerp(CORD.top, CORD.bot, k / (n - 1)), u = CORD.bot - y;
      pts.push([195 + (live ? bump(u, c, total) * 0.8 : 0), y]);
    }
    return pts;
  }
  function pathD(pts) {
    const f = (v) => v.toFixed(1);
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }
  const mirror = (pts) => pts.map(p => [390 - p[0], p[1]]);

  /* earbud poses: splayed at t=0, settle by ~460 ms; nod when the signal arrives (3920) and a soft one on the punch */
  function budPose(T, side) {
    const k = side < 0 ? 10 : -21;
    let a = k * spring(T / 1000, 300, 20);
    const n1 = nod(T - 3920, 170, 420, 19), n2 = nod(T - 5880, 150, 380, 22);
    a += (side < 0 ? 1 : -1) * (5.8 * n1 + 1.1 * n2);
    const dy = 2 * n1 + 0.4 * n2;
    return { a, dy };
  }
  const budAttr = (x, p) => `translate(${x} ${(BUD.y + p.dy).toFixed(2)}) rotate(${p.a.toFixed(3)})`;

  /* ------------------------------------------------------------ markup */
  let uid = 0;
  function budShape(U, side, name) {
    // drawn as the LEFT bud (stem to the left); the right bud mirrors the shape but not the text
    const shape = `
      <path d="M-11,-4.6 C-24,-4 -44,-2.6 -57.5,-1.9 C-61.6,-1.7 -63.2,1.2 -63.2,3.6 C-63.2,6 -61.6,8.9 -57.5,9.1 C-44,9.8 -24,10.9 -11,11.4 Z" fill="url(#${U}-stem)"/>
      <path d="M-57.5,8.6 C-44,9.3 -24,10.3 -11,10.8" fill="none" stroke="rgba(23,9,13,.10)" stroke-width="1"/>
      <rect x="-51.5" y="-3.4" width="25" height="14" rx="3.4" fill="url(#${U}-tag)"/>
      <rect x="-51.5" y="-3.4" width="25" height="14" rx="3.4" fill="none" stroke="rgba(23,9,13,.12)" stroke-width=".6"/>
      <circle r="${BUD.r}" fill="url(#${U}-head)"/>
      <circle r="${BUD.r - 0.3}" fill="none" stroke="rgba(23,9,13,.13)" stroke-width=".6"/>
      <path d="M5.5,14.6 C11,13.6 15.8,10 18.6,5 C19.4,9.6 16.8,15 12,17.9 C9.5,19.3 7,18.8 5.5,14.6 Z" fill="url(#${U}-mesh)" opacity=".9"/>
      <path d="M5.5,14.6 C11,13.6 15.8,10 18.6,5 C19.4,9.6 16.8,15 12,17.9 C9.5,19.3 7,18.8 5.5,14.6 Z" fill="url(#${U}-dots)" opacity=".28"/>
      <path d="M21.2,4.5 A21.6,21.6 0 0 1 4.5,21.2" stroke="#FF8CC4" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".55"/>
      <path d="M-14,16.5 A21.4,21.4 0 0 0 4,21.2" stroke="rgba(31,7,18,.10)" stroke-width="2" stroke-linecap="round" fill="none"/>
      <path d="M-10.5,-14.5 L-5.2,-17.4" stroke="rgba(23,9,13,.42)" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="-7.5" cy="-9.5" rx="8.4" ry="4.6" transform="rotate(-32 -7.5 -9.5)" fill="#fff" opacity=".85"/>
      <ellipse cx="9" cy="-14" rx="3.2" ry="1.6" transform="rotate(28 9 -14)" fill="#fff" opacity=".6"/>`;
    // 이어폰 이름표 (약 22 단위): 한글 2~3자는 그대로, 긴 이름은 글자를 줄이고 끝에는 눌러 맞춘다
    const units = Array.from(String(name)).reduce((s, ch) => s + (/[ᄀ-ᇿ㄰-㆏가-힣一-鿿]/.test(ch) ? 1 : 0.62), 0);
    const fs = units * 6.3 <= 22 ? 6.3 : Math.max(3.4, 22 / units);
    const squeeze = units * fs > 22 ? ' textLength="22" lengthAdjust="spacingAndGlyphs"' : '';
    const text = `<text class="s5-tag" x="${side < 0 ? -39 : 39}" y="6.2" text-anchor="middle" font-size="${+fs.toFixed(2)}"${squeeze} fill="rgba(31,7,18,.74)">${esc(name)}</text>`;
    const shadow = `<g filter="url(#${U}-blur)" opacity=".34" transform="translate(${side < 0 ? 2.4 : -2.4} 3.4)">
        <path d="M-11,-4.6 C-24,-4 -44,-2.6 -57.5,-1.9 C-61.6,-1.7 -63.2,1.2 -63.2,3.6 C-63.2,6 -61.6,8.9 -57.5,9.1 C-44,9.8 -24,10.9 -11,11.4 Z" fill="#1F0712"/>
        <circle r="${BUD.r}" fill="#1F0712"/></g>`;
    const m = side < 0 ? '' : ' transform="scale(-1 1)"';
    return { shadow: `<g${m}>${shadow}</g>`, body: `<g${m}>${shape}</g>${text}` };
  }
  function sceneSVG(U, d) {
    const T = 0, c = camera(T);
    const wl = wire(T, START.map(p => p.slice())), wr = mirror(wl);
    const L = budShape(U, -1, shortName(d, d.couple.a)), R = budShape(U, 1, shortName(d, d.couple.b));
    const pl = budPose(T, -1), pr = budPose(T, 1);
    const tube = (id) => `
        <use href="#${U}-${id}" stroke="rgba(31,7,18,.07)" stroke-width="6.2" transform="translate(2.2 3.4)" class="s5-sh"/>
        <use href="#${U}-${id}" stroke="rgba(31,7,18,.2)" stroke-width="4.1" stroke-linecap="butt" transform="translate(1.5 2.5)" class="s5-sh"/>`;
    const tubeTop = (id) => `
        <use href="#${U}-${id}" stroke="#D3C3C8" stroke-width="3.3"/>
        <use href="#${U}-${id}" stroke="#FBF4F1" stroke-width="2.05"/>
        <use href="#${U}-${id}" stroke="#FFFFFF" stroke-width=".8" transform="translate(-.35 -.45)"/>`;
    return `
    <svg class="s5-scene" viewBox="0 0 390 844" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${U}-head" cx="38%" cy="32%" r="72%">
          <stop offset="0" stop-color="#FFFFFF"/><stop offset=".42" stop-color="#F8F3F4"/><stop offset=".78" stop-color="#E2D7DA"/><stop offset="1" stop-color="#C4B5BB"/>
        </radialGradient>
        <linearGradient id="${U}-stem" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#F3ECEE"/><stop offset="1" stop-color="#CDBFC4"/>
        </linearGradient>
        <linearGradient id="${U}-tag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFF8EE"/><stop offset="1" stop-color="#F1E2D4"/>
        </linearGradient>
        <linearGradient id="${U}-mesh" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#F3CDB9"/><stop offset=".55" stop-color="#D9A08A"/><stop offset="1" stop-color="#B9796A"/>
        </linearGradient>
        <pattern id="${U}-dots" width="2.2" height="2.2" patternUnits="userSpaceOnUse"><circle cx="1.1" cy="1.1" r=".55" fill="#5A2A22"/></pattern>
        <linearGradient id="${U}-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#B8893F"/><stop offset=".35" stop-color="#F7DB95"/><stop offset=".6" stop-color="#E7C27A"/><stop offset="1" stop-color="#A9772F"/>
        </linearGradient>
        <linearGradient id="${U}-plast" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#D9CDD1"/><stop offset=".3" stop-color="#FFFFFF"/><stop offset=".62" stop-color="#F4EDEF"/><stop offset="1" stop-color="#C9BBC0"/>
        </linearGradient>
        <filter id="${U}-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.7"/></filter>
        <path id="${U}-wl" d="${pathD(wl)}"/>
        <path id="${U}-wr" d="${pathD(wr)}"/>
        <path id="${U}-cord" d="${pathD(cordPts(T))}"/>
      </defs>
      <g class="s5-cam" transform="${camAttr(c)}" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <g class="s5-shadows" opacity=".4">${tube('wl')}${tube('wr')}<g class="s5-plugsh">${tube('cord')}</g></g>
        <g class="s5-bud s5-bud--l" transform="${budAttr(BUD.lx, pl)}">${L.shadow}</g>
        <g class="s5-bud s5-bud--r" transform="${budAttr(BUD.rx, pr)}">${R.shadow}</g>
        ${tubeTop('wl')}${tubeTop('wr')}
        <g class="s5-plug" opacity="0">
          ${tubeTop('cord')}
          <g stroke="none">
            <rect x="189.2" y="510" width="15.6" height="27" rx="3.6" fill="rgba(31,7,18,.22)" transform="translate(2 3)" filter="url(#${U}-blur)"/>
            <path d="M191.7,498 L198.3,498 L200.6,511 L189.4,511 Z" fill="url(#${U}-plast)"/>
            <rect x="188" y="509.5" width="14" height="26" rx="3.6" fill="url(#${U}-plast)"/>
            <path d="M190.5,513 L190.5,532" stroke="rgba(255,255,255,.95)" stroke-width="1.3" stroke-linecap="round" fill="none"/>
            <rect x="189.6" y="535" width="10.8" height="3.6" rx="1" fill="url(#${U}-metal)"/>
            <path d="M192.6,538.4 L197.4,538.4 L197.4,546.5 C197.4,548.7 196.4,550 195,550 C193.6,550 192.6,548.7 192.6,546.5 Z" fill="url(#${U}-metal)"/>
            <path d="M192.6,542.6 L197.4,542.6" stroke="rgba(60,30,10,.55)" stroke-width=".7"/>
            <path d="M192.6,545.6 L197.4,545.6" stroke="rgba(60,30,10,.45)" stroke-width=".6"/>
          </g>
        </g>
        <g class="s5-split" opacity="0" stroke="none">
          <rect x="190.2" y="451" width="9.6" height="22" rx="4.4" fill="rgba(31,7,18,.22)" transform="translate(1.8 2.6)" filter="url(#${U}-blur)"/>
          <rect x="190.2" y="451" width="9.6" height="22" rx="4.4" fill="url(#${U}-plast)"/>
          <rect x="190.2" y="455.4" width="9.6" height="2.8" fill="url(#${U}-metal)"/>
          <path d="M192,460.5 L192,470" stroke="rgba(255,255,255,.95)" stroke-width="1.1" stroke-linecap="round" fill="none"/>
        </g>
        <g class="s5-bud s5-bud--l" transform="${budAttr(BUD.lx, pl)}">${L.body}</g>
        <g class="s5-bud s5-bud--r" transform="${budAttr(BUD.rx, pr)}">${R.body}</g>
      </g>
    </svg>`;
  }
  const playsOf = (d) => Math.max(1, Math.floor(d.n.seconds / (d.song.seconds || 180)));
  // 구매자의 긴 이름 (띄어쓰기 있음): 첫 단어만. 예시(하린/도윤)는 그대로
  function shortName(d, name) {
    const s = String(name || '').trim();
    return d.custom && Array.from(s).length > 8 ? s.split(/\s+/)[0] : s;
  }
  // 가수 줄: 노래를 안 골랐거나 가수가 비어 있으면 빈 줄 대신 한 마디
  function artistOf(d, full) {
    const raw = String(d.song.artist || '').trim();
    const a = full ? raw : raw.split('·')[0].trim();
    if (a) return a;
    return d.song.none ? '우리 둘만 듣는 노래' : '우리 둘의 목소리로';
  }

  LCStories.define('s05', {
    title: COPY.title,
    duration: 9400,
    bg: '#F08CAB', ink: '#1B1714', tone: 'dark', kitTone: 'pink',
    html(d) {
      const U = 's5u' + (++uid);
      const artist = artistOf(d, false);
      const artistFull = artistOf(d, true);
      const plays = d.fmt.nf(playsOf(d));
      const len = d.song.seconds || 182;
      const tile = (txt) => `<span class="s5-mq__tile">${esc(txt)}<i>✦</i></span>`;
      return `
      <div class="s5 k-scene tone-pink" data-u="${U}" role="img" aria-label="${esc(COPY.aria(d, d.song.title, plays))}">
        <i class="s5-paper" aria-hidden="true"></i>
        <p class="s5-kick k-kicker">${esc(COPY.kicker)}</p>
        <div class="s5-mq s5-mq--1" aria-hidden="true"><div class="s5-mq__track">${tile(d.song.title)}</div></div>
        <div class="s5-mq s5-mq--2" aria-hidden="true"><div class="s5-mq__track">${tile(artist)}</div></div>
        ${sceneSVG(U, d)}
        <i class="s5-halo k-glowpulse" aria-hidden="true"></i>
        <span class="s5-charm" aria-hidden="true"><span class="k-tassel">${(window.LCKit && LCKit.kr && LCKit.kr.svg.norigae) || ''}</span></span>
        <div class="s5-names" aria-hidden="true">
          <span class="s5-m" style="--d:3922ms"><span>${esc(shortName(d, d.couple.a))}</span></span>
          <span class="s5-amp">&amp;</span>
          <span class="s5-m" style="--d:4085ms"><span>${esc(shortName(d, d.couple.b))}</span></span>
        </div>
        <div class="s5-chart" aria-hidden="true">
          <p class="s5-line"><span class="s5-rank" style="--d:2842ms"><b>1</b><small>${esc(COPY.rank)}</small></span><span class="s5-ttl" style="--d:2912ms">${esc(d.song.title)}</span></p>
          <p class="s5-artist s5-fade" style="--d:3200ms"><span class="s5-tagc">${esc(COPY.chart)}</span>${esc(artistFull)}</p>
          <div class="s5-player s5-fade" style="--d:3500ms">
            <span class="s5-bar"><i class="s5-bar__fill" style="--p0:${(CHORUS / len).toFixed(4)}"></i><i class="s5-bar__dot"></i></span>
            <span class="s5-times"><span class="s5-now"><i class="s5-eq"><i></i><i></i><i></i></i>${esc(COPY.now)}</span><span><b class="s5-cur">${mmss(CHORUS)}</b> / ${esc(d.song.length || mmss(len))}</span></span>
          </div>
        </div>
        <p class="s5-lead s5-fade" style="--d:4400ms" aria-hidden="true">${esc(COPY.lead(d))}</p>
        <p class="s5-count s5-fade" style="--d:4430ms;--dur:400ms;--dy:calc(2.6 * var(--fs))" aria-hidden="true">
          <span class="s5-num"><span class="s5-num__sizer">${plays}</span><span class="s5-num__val">0</span></span>
          <span class="s5-unit">${esc(COPY.unit)}</span>
        </p>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, root = el.querySelector('.s5'), U = root.dataset.u;
      const q = (s) => el.querySelector(s);
      const cam = q('.s5-cam'), shadows = q('.s5-shadows');
      const pWL = el.querySelector('#' + U + '-wl'), pWR = el.querySelector('#' + U + '-wr'), pCord = el.querySelector('#' + U + '-cord');
      const buds = el.querySelectorAll('.s5-bud--l'), budsR = el.querySelectorAll('.s5-bud--r');
      const split = q('.s5-split'), plug = q('.s5-plug'), plugSh = q('.s5-plugsh');
      const val = q('.s5-num__val'), cur = q('.s5-cur'), fill = q('.s5-bar__fill'), dot = q('.s5-bar__dot');
      const len = d.song.seconds || 182;
      const plays = playsOf(d), fmtN = d.fmt.nf;
      const rows = [q('.s5-mq--1'), q('.s5-mq--2')];
      const work = START.map(p => p.slice());

      /* title: one line next to the rank; shrink it if a longer song name would overflow */
      function fitTitle() {
        const ttl = q('.s5-ttl'), line = q('.s5-line');
        if (ttl && line) {
          ttl.style.fontSize = '';
          const room = line.clientWidth - q('.s5-rank').offsetWidth - parseFloat(getComputedStyle(line).columnGap || 0);
          if (ttl.offsetWidth > room && room > 0) ttl.style.fontSize = (parseFloat(getComputedStyle(ttl).fontSize) * room / ttl.offsetWidth / (el.clientWidth / 100)).toFixed(3) + 'cqw';
        }
        const names = q('.s5-names'), maxW = 0.37 * el.clientWidth;
        names.style.fontSize = '';
        const a = names.firstElementChild, z = names.lastElementChild, wN = z.offsetLeft + z.offsetWidth - a.offsetLeft;
        if (wN > maxW) names.style.fontSize = (parseFloat(getComputedStyle(names).fontSize) * maxW / wN / (el.clientWidth / 100)).toFixed(3) + 'cqw';
      }
      /* ghost marquee rows: tile width in cqw, enough copies to cover the stage */
      const mq = rows.map((row) => ({ row, track: row.firstElementChild, w: 0 }));
      function measureMq() {
        const cq = el.clientWidth / 100 || 1;
        mq.forEach((m) => {
          const tiles = m.track.children; while (tiles.length > 1) m.track.removeChild(m.track.lastElementChild);
          const w = tiles[0].offsetWidth / cq; m.w = w || 100;
          const n = Math.ceil(160 / m.w) + 2;
          for (let i = 1; i < n; i++) { const c = tiles[0].cloneNode(true); m.track.appendChild(c); }
        });
      }
      fitTitle(); measureMq();
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (el.isConnected) { fitTitle(); measureMq(); render(T, true); } });

      const MQ = { at: 3920, D: 110, tau: 250, v: 7.2 };
      let lastWire = -1, lastCount = '', lastTime = '';
      function render(T, force) {
        // camera
        cam.setAttribute('transform', camAttr(camera(T)));
        // wires (static once landed, except while the pulse runs)
        const pulsing = T >= PULSE.at && T <= PULSE.at + PULSE.dur + 60;
        const wireKey = T < 2300 ? T : pulsing ? T : (T < PULSE.at ? 2300 : 9999);
        if (force || wireKey !== lastWire) {
          lastWire = wireKey;
          const wl = applyPulse(T, wire(Math.min(T, 2300), work), 1);
          pWL.setAttribute('d', pathD(wl));
          pWR.setAttribute('d', pathD(applyPulse(T, mirror(wire(Math.min(T, 2300), work)), -1)));
          pCord.setAttribute('d', pathD(cordPts(T)));
          shadows.setAttribute('opacity', (0.4 + 0.6 * progressAvg(T)).toFixed(3));
        }
        // splitter, cord + jack
        const ps = clamp((T - 2300) / 120);
        split.setAttribute('opacity', ps.toFixed(3));
        split.setAttribute('transform', `translate(195 462) scale(${(0.6 + 0.4 * E_OUT(ps)).toFixed(4)}) translate(-195 -462)`);
        const pj = T - 2330;
        const jy = pj <= 0 ? -24 : -24 * spring(pj / 1000, 500, 22);
        const jo = clamp(pj / 90);
        plug.setAttribute('opacity', jo.toFixed(3)); plug.setAttribute('transform', `translate(0 ${jy.toFixed(2)})`);
        plugSh.setAttribute('opacity', jo.toFixed(3)); plugSh.setAttribute('transform', `translate(0 ${jy.toFixed(2)})`);
        // buds
        const pl = budPose(T, -1), pr = budPose(T, 1);
        buds.forEach(b => b.setAttribute('transform', budAttr(BUD.lx, pl)));
        budsR.forEach(b => b.setAttribute('transform', budAttr(BUD.rx, pr)));
        // ghost marquee: slams in, brakes exponentially, then drifts 7.2 cqw/s in opposite directions
        const tm = T - MQ.at;
        mq.forEach((m, i) => {
          if (tm < 0) { m.row.style.opacity = '0'; return; }
          const dir = i === 0 ? -1 : 1;
          const x = (i === 0 ? -0.18 : -0.62) * m.w - dir * MQ.D * Math.exp(-tm / MQ.tau) + dir * MQ.v * tm / 1000;
          const w = m.w, xm = ((x % w) + w) % w - w;
          m.track.style.transform = `translate3d(${xm.toFixed(3)}cqw,0,0)`;
          m.row.style.opacity = clamp(tm / 150).toFixed(3);
        });
        // play count: rolls up (ease-out quart), width locked by the sizer
        const pc = clamp((T - 4510) / 1340);
        const txt = fmtN(Math.round(plays * outQuart(pc)));
        if (txt !== lastCount) { val.textContent = txt; lastCount = txt; }
        // the player: plays from the chorus once the signal reaches the buds
        const sec = Math.min(len, CHORUS + Math.max(0, T - 3920) / 1000), p = sec / len;
        const tt = mmss(sec);
        if (tt !== lastTime) { cur.textContent = tt; lastTime = tt; }
        fill.style.transform = `scaleX(${p.toFixed(4)})`;
        dot.style.left = (p * 100).toFixed(2) + '%';
      }

      let T = 0;
      if (ctx.reduced) { T = 9400; render(T, true); return; }
      render(0, true);
      ctx.on('hold', () => el.classList.add('s5-held'));
      ctx.on('release', () => el.classList.remove('s5-held'));
      // sound: the jack seats in the socket, then the wires catch the signal
      const cues = [[2440, 'click', { gain: 1, rate: 0.8 }], [2470, 'tick', { gain: 0.5, rate: 0.7 }]];
      // MOTION PASS payoff: the signal reaches the buds -> a puff of 벚꽃 petals out of the heart, then petals keep drifting
      const kr = window.LCKit && LCKit.kr;
      if (kr && kr.burst) ctx.later(() => {
        const nm = q('.s5-names'); if (!nm || !ctx.current) return;
        const r = nm.getBoundingClientRect(), b = el.getBoundingClientRect();
        kr.burst(el, { x: '50%', y: ((r.top + r.height / 2 - b.top) / b.height * 100).toFixed(1) + '%', n: 24, kind: 'petal', spread: 44, ctx });
      }, 3940);
      if (kr && kr.petals) ctx.later(() => { if (ctx.current) kr.petals(root, { n: 12, kind: 'cherry', seed: 55, size: [2.2, 3.6], dur: [8, 12], z: 1 }); }, 4300);
      let cue = 0;
      ctx.frame((dt) => {
        if (ctx.holding) return;
        T += dt;
        while (cue < cues.length && T >= cues[cue][0]) { const c = cues[cue++]; if (T - c[0] < 120) ctx.sfx(c[1], c[2]); }
        render(T, false);
      });
    },
  });
})();
