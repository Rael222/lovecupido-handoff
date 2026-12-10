/* Love Cupido · stories · s27 · "두 사람의 심장, 지금" (edição coreana: 다홍 ECG on 한지, 단청 trim) (auto, 7.6 s, wave-up wipe)
   Cream monitor. A halftone heart (drawn in code: a lit 3-D dome printed as dots) beats at 72 bpm over an
   ECG strip; the trace sweeps left -> right with the QRS spike landing on every beat, the live counter adds
   one beat each time, the giant "tum" behind it flashes with the beat. Then the total in millions rises,
   the caption and the footnote follow.
   Motion (reference-measured, t = 0 = start of the wave):
     0 content settles 1.045 / +1.9 % -> 1 (1140 house) · beats at 337 + 833 k: heart squeeze 1 -> .90 (70)
       -> 1.035 (150) -> .97 (230) -> 1 (310), counter +1, live dot pulse, "tum" flash
     ECG: head at 41fs/s, wraps; fresh trace black fading to grey over one sweep, small gap ahead of the head
     1080 total rises out of its own line (y 10.4fs, scale 1.05: 760 soft-out; op .1 -> 1: 380) · 2001 caption (2.6fs, 500)
     2551 footnote (op .72, 500) · slow 3-D drift of the heart and a counter-drift of the backdrop.
   Hold freezes everything (local clock + .is-held). */
(() => {
  'use strict';

  const COPY = {
    kicker: (d) => (d.heart && d.heart.line) || '두 사람의 심장, 지금 이 순간',
    beat: '두근',
    bpm: (bpm) => `분당 ${bpm}회`,
    counter: '번째 두근, 지금도 세는 중',
    unit: '번',
    caption: '<b>그 파티 이후로</b> 우리 심장이 각자 뛴 횟수야. 네가 오면 아직도 더 빨리 뛰어.',
    captionLabel: '그 파티 이후로 우리 심장이 각자 뛴 횟수야. 네가 오면 아직도 더 빨리 뛰어.',
    // a buyer's gift: counted from day one (no party to speak of)
    captionC: '<b>우리의 1일부터</b> 두 심장이 각자 뛴 횟수야. 네가 오면 아직도 더 빨리 뛰어.',
    captionCLabel: '우리의 1일부터 두 심장이 각자 뛴 횟수야. 네가 오면 아직도 더 빨리 뛰어.',
    note: (bpm) => `계산은 분당 ${bpm}회, 편안하게 쉴 때의 심장 박동 기준이야.`,
    heartLabel: (bpm) => `분당 ${bpm}회로 뛰는 심장`,
  };
  const BEAT0 = 337;

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const nf = (n, dig = 0) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  // 한국식 어림수: 141,306,554 -> [['1', '억'], ['4,130', '만']] (만 단위까지, 내림)
  function koParts(v, exact) {
    v = Math.max(0, Math.floor(v));
    if (exact && v < 1e4) return [[nf(v), '']];         // a buyer's very first hours: the beats themselves (no "0만")
    const eok = Math.floor(v / 1e8), man = Math.floor((v % 1e8) / 1e4), out = [];
    if (eok) out.push([nf(eok), '억']);
    if (man || !eok) out.push([nf(man), '만']);
    return out;
  }

  /* ---------------------------------------------------------------- the halftone heart (cached per size) */
  const ART = (window.__lcS27Art = window.__lcS27Art || {});
  function heartPath(g, cx, cy, s) {               // classic parametric heart, s = half width
    g.beginPath();
    for (let i = 0; i <= 240; i++) {
      const t = i / 240 * TAU, x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const px = cx + x / 16 * s, py = cy - (y + 2.2) / 16 * s;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  }
  /* w x h CSS px box, dpr; the heart fills ~ the box; returns a canvas */
  function buildHeart(w, h, dpr) {
    const key = [Math.round(w), Math.round(h), dpr].join('x');
    if (ART[key]) return ART[key];
    // drawn upright on a padded sheet, then tilted into the w x h output (nothing gets clipped by the tilt)
    const W0 = Math.round(w * dpr), H0 = Math.round(h * dpr), PAD = Math.round(W0 * .2);
    const W = W0 + 2 * PAD, H = H0 + 2 * PAD;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const s = W0 * .41, cx = W0 * .54 + PAD, cy = H0 * .97 - .925 * s + PAD;
    // 1. mask + height field on a small grid
    const GW = 250, GH = Math.round(GW * H / W), k = GW / W;
    const mc = document.createElement('canvas'); mc.width = GW; mc.height = GH;
    const mg = mc.getContext('2d'); mg.fillStyle = '#000'; heartPath(mg, cx * k, cy * k, s * k); mg.fill();
    const md = mg.getImageData(0, 0, GW, GH).data, M = new Float32Array(GW * GH);
    for (let i = 0; i < GW * GH; i++) M[i] = md[i * 4 + 3] / 255;
    let A = Float32Array.from(M), B = new Float32Array(GW * GH);
    const rad = 12;
    for (let pass = 0; pass < 3; pass++) {           // separable box blur x3 ~ gaussian
      for (let y = 0; y < GH; y++) { let acc = 0; for (let x = -rad; x <= rad; x++) acc += A[y * GW + clamp(x, 0, GW - 1)];
        for (let x = 0; x < GW; x++) { B[y * GW + x] = acc / (2 * rad + 1); acc += A[y * GW + clamp(x + rad + 1, 0, GW - 1)] - A[y * GW + clamp(x - rad, 0, GW - 1)]; } }
      for (let x = 0; x < GW; x++) { let acc = 0; for (let y = -rad; y <= rad; y++) acc += B[clamp(y, 0, GH - 1) * GW + x];
        for (let y = 0; y < GH; y++) { A[y * GW + x] = acc / (2 * rad + 1); acc += B[clamp(y + rad + 1, 0, GH - 1) * GW + x] - B[clamp(y - rad, 0, GH - 1) * GW + x]; } }
    }
    const Hf = (x, y) => { x = clamp(x, 0, GW - 1); y = clamp(y, 0, GH - 1); const i = (y | 0) * GW + (x | 0); return Math.sqrt(A[i]) ; };
    const Mf = (x, y) => { x = clamp(x | 0, 0, GW - 1); y = clamp(y | 0, 0, GH - 1); return M[y * GW + x]; };
    const L = (() => { const v = [-.52, -.66, .54], l = Math.hypot(...v); return v.map((q) => q / l); })();
    const shade = (X, Y) => {                         // X, Y in canvas px
      const x = X * k, y = Y * k, e = 1.5;
      const gx = (Hf(x + e, y) - Hf(x - e, y)) / (2 * e), gy = (Hf(x, y + e) - Hf(x, y - e)) / (2 * e);
      const S = 26, nx = -gx * S, ny = -gy * S, nz = 1, nl = Math.hypot(nx, ny, nz);
      const diff = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / nl);
      const hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.hypot(hx, hy, hz);
      const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / (nl * hl)), 38);
      return { lit: .08 + .92 * diff, spec, m: Mf(x, y), h: Hf(x, y) };
    };
    // 2. base: red with a soft light-to-shadow gradient, clipped to the heart
    g.save(); heartPath(g, cx, cy, s); g.clip();
    let gr = g.createLinearGradient(cx - s, cy - s, cx + s * .8, cy + s * 1.1);
    gr.addColorStop(0, '#E85A62'); gr.addColorStop(.42, '#D0303F'); gr.addColorStop(1, '#A81C2C');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.restore();
    // 3. halftone dots on a 45 deg grid
    const p = Math.max(3, w * .0148 * dpr), cos = Math.SQRT1_2, sin = Math.SQRT1_2;
    const span = Math.hypot(W, H);
    for (let u = -span; u < span; u += p) {
      for (let v = -span; v < span; v += p) {
        const X = W / 2 + u * cos - v * sin, Y = H / 2 + u * sin + v * cos;
        if (X < -p || Y < -p || X > W + p || Y > H + p) continue;
        const q = shade(X, Y);
        if (q.m > .5) {
          const D0 = clamp(1 - q.lit + (1 - Math.min(1, q.h * 1.6)) * .22, 0, 1);
          const D = D0 <= .22 ? 0 : D0 >= .92 ? 1 : ((x) => x * x * (3 - 2 * x))((D0 - .22) / .7);
          if (D > .04) {
            const r = p * .72 * Math.sqrt(D);
            g.fillStyle = D > .55 ? '#1E0508' : D > .3 ? '#5A0E18' : '#9C1626';
            g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
          }
          if (q.spec > .08) {
            g.fillStyle = `rgba(255,190,190,${clamp(q.spec * 1.4, 0, .95).toFixed(2)})`;
            g.beginPath(); g.arc(X, Y, p * .4 * Math.sqrt(q.spec), 0, TAU); g.fill();
          }
        } else {
          // dissolving fringe on the shadow side (lower right): dots fade out away from the edge
          const x = X * k, y = Y * k;
          let near = 0; for (let r2 = 1; r2 <= 6; r2++) { if (Mf(x - r2 * 1.1, y - r2 * 1.1) > .5) { near = 1 - (r2 - 1) / 6; break; } }
          if (near > 0) {
            const side = (X - cx) / s * .55 + (Y - cy) / s * .6;
            if (side > .15) { const r = p * .56 * near * clamp(side * 1.2, 0, 1); if (r > .4) { g.fillStyle = '#140205'; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); } }
          }
        }
      }
    }
    // tilt the heart 6 deg counter-clockwise about its tip (tip swings right, right lobe rides higher)
    const o = document.createElement('canvas'); o.width = W0; o.height = H0;
    const og = o.getContext('2d'), tipY = cy + .925 * s;
    og.translate(cx - PAD, tipY - PAD); og.rotate(-6 * Math.PI / 180); og.drawImage(c, -cx, -tipY);
    return (ART[key] = o);
  }
  function buildShadow(w, h, dpr) {                  // halftone contact shadow (ellipse of dots)
    const key = 'sh' + [Math.round(w), Math.round(h), dpr].join('x');
    if (ART[key]) return ART[key];
    const W = Math.round(w * dpr), H = Math.round(h * dpr), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), p = Math.max(2.6, W * .045);
    for (let y = p / 2; y < H; y += p * .5) {
      for (let x = (Math.round(y / (p * .5)) % 2) * p / 2; x < W; x += p) {
        const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), d = Math.hypot(dx, dy);
        if (d >= 1) continue;
        const r = p * .36 * Math.pow(1 - d, .9);
        if (r < .35) continue;
        g.fillStyle = 'rgba(23,9,13,.85)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
    }
    return (ART[key] = c);
  }

  /* ---------------------------------------------------------------- ECG */
  let PERIOD = 60000 / 72;                            // set from d.heart.bpm when the story mounts
  const gaussF = (x, mu, s) => Math.exp(-((x - mu) * (x - mu)) / (2 * s * s));
  function ecg(tm) {                                 // value in fs units (up = positive) at time tm (ms)
    let ph = (tm - BEAT0) % PERIOD; if (ph < 0) ph += PERIOD;
    if (ph > PERIOD - 260) ph -= PERIOD;             // P wave belongs to the next beat
    return 1.2 * gaussF(ph, -150, 24) - 1 * gaussF(ph, -16, 6) + 16.5 * gaussF(ph, 0, 6.5) - 3.4 * gaussF(ph, 17, 7) + 3 * gaussF(ph, 235, 46);
  }
  // heart scale for the time since the last beat (ms)
  const KEYS = [[0, 1], [70, .9], [150, 1.035], [230, .97], [310, 1]];
  const easeIO = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  function beatScale(tm) {
    let ph = (tm - BEAT0) % PERIOD; if (ph < 0 || tm < BEAT0) return 1;
    for (let i = 1; i < KEYS.length; i++) {
      if (ph <= KEYS[i][0]) { const a = KEYS[i - 1], b = KEYS[i]; return a[1] + (b[1] - a[1]) * easeIO((ph - a[0]) / (b[0] - a[0])); }
    }
    return 1;
  }

  LCStories.define('s27', {
    title: '두 사람의 심장, 지금',
    duration: 7600,
    bg: '#F5EDDD', ink: '#1B1714', tone: 'dark', kitTone: 'cream',
    html(d) {
      const n = d.n || {}, bpm = (d.heart && d.heart.bpm) || 72;
      const total = n.heartbeats || 0;
      const parts = koParts(total, d.custom);
      const big = parts.map(([v, u]) => `<span class="s27-num__d">${v}</span>${u ? `<span class="s27-num__u">${u}</span>` : ''}`).join('<span class="s27-num__sp"></span>');
      const bigLabel = `약 ${parts.map(([v, u]) => v + u).join(' ')} ${COPY.unit}`;
      const cap = d.custom ? COPY.captionC : COPY.caption, capLabel = d.custom ? COPY.captionCLabel : COPY.captionLabel;
      return `
      <div class="s27-cam">
        <div class="s27-back" aria-hidden="true"><span class="s27-tum">${COPY.beat}</span></div>
        <div class="s27-paper" aria-hidden="true"></div>
        <div class="s27-dan k-shimmer" aria-hidden="true" style="--sh-dur:4.6s;--sh-delay:1.4s"></div>
        <canvas class="s27-ecg" aria-hidden="true"></canvas>
        <div class="s27-heartbox" role="img" aria-label="${COPY.heartLabel(bpm)}">
          <span class="s27-glow" aria-hidden="true"></span>
          <div class="s27-tilt"><canvas class="s27-shadow"></canvas><canvas class="s27-heart"></canvas></div>
        </div>
        <div class="s27-top">
          <span class="k-kicker s27-live"><i class="s27-dot"></i>${COPY.kicker(d)}</span>
          <span class="k-kicker s27-bpm">${COPY.bpm(bpm)}</span>
        </div>
        <div class="s27-lower">
          <p class="s27-mon"><span class="s27-mon__v">${nf(total)}</span><span class="s27-mon__l">${COPY.counter}</span></p>
          <div class="s27-reveal">
            <p class="s27-num" aria-label="${bigLabel}"><span class="s27-num__ink"><span class="s27-num__about"><span class="s27-about__in">약</span><span class="k-hit-ring s27-ring"></span></span>${big}<span class="s27-num__u s27-num__u--n">${COPY.unit}</span></span></p>
            <p class="s27-cap" aria-label="${capLabel}">${cap}</p>
            <p class="s27-note">${COPY.note(bpm)}</p>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, n = d.n || {};
      if (window.LCKit) LCKit.init(ctx, el);
      PERIOD = 60000 / Math.min(140, Math.max(40, (d.heart && d.heart.bpm) || 72));
      const reduced = !!ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const ecgCv = $('.s27-ecg'), eg = ecgCv.getContext('2d');
      const heartCv = $('.s27-heart'), shCv = $('.s27-shadow'), box = $('.s27-heartbox');
      const monEl = $('.s27-mon__v'), dot = $('.s27-dot'), tum = $('.s27-tum'), glow = $('.s27-glow');
      if (!reduced && LCKit.kr) {
        LCKit.kr.petals(el.querySelector('.s27-cam'), { kind: 'cherry', n: 10, seed: 27, size: [1.8, 3], dur: [11, 16], z: 0 });
        // payoff: the 만 figure rolls up while it rises (the 억 part stays)
        const ds = el.querySelectorAll('.s27-num__d'), last = ds[ds.length - 1], tv = +String(last.textContent).replace(/[^0-9]/g, '');
        if (tv > 0) LCKit.countUp(ctx, last, { to: tv, from: 0, dur: 1100, delay: 1080, format: (v) => nf(v) });
      }
      const total0 = n.heartbeats || 0;
      let L = null;

      function layout() {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const W = r.width, H = r.height, fs = Math.min(W / 100, H / 200), dpr = Math.min(2, window.devicePixelRatio || 1);
        const br = box.getBoundingClientRect();
        // ECG canvas: full width, from 60fs to 116fs (stage px)
        const top = (parseFloat(getComputedStyle(ecgCv).top) || 0);
        const eh = ecgCv.getBoundingClientRect().height;
        L = { W, H, fs, dpr, eh, top, base: eh * .764 };
        ecgCv.width = Math.round(W * dpr); ecgCv.height = Math.round(eh * dpr);
        const hc = buildHeart(br.width, br.height, dpr);
        heartCv.width = hc.width; heartCv.height = hc.height; heartCv.getContext('2d').drawImage(hc, 0, 0);
        const sw = br.width * .52, sh = br.width * .085, sc = buildShadow(sw, sh, dpr);
        shCv.width = sc.width; shCv.height = sc.height; shCv.getContext('2d').drawImage(sc, 0, 0);
        // where the heart tip sits on the trace (for the tip spike alignment the trace is global; nothing to do)
        L.v = 41 * fs / 1000;                                   // px per ms
        return true;
      }

      function drawEcg(t) {
        if (!L) return;
        const { W, dpr, eh, base, fs, v } = L;
        eg.setTransform(1, 0, 0, 1, 0, 0); eg.clearRect(0, 0, ecgCv.width, ecgCv.height);
        eg.setTransform(dpr, 0, 0, dpr, 0, 0);
        const sweepMs = W / v, head = ((t * v) % W + W) % W;
        const gap = 7 * fs;                                       // erased just ahead of the head
        eg.lineJoin = 'round'; eg.lineCap = 'round';
        const STEP = 1;
        const yAt = (age) => base - ecg(t - age) * fs;
        // draw in buckets of constant alpha, from oldest to newest
        const buckets = 18;
        for (let b = buckets - 1; b >= 0; b--) {
          const a0 = b / buckets * sweepMs, a1 = (b + 1) / buckets * sweepMs;
          const alpha = b === 0 ? 1 : 1 - .56 * Math.pow(b / (buckets - 1), .7);
          eg.strokeStyle = `rgba(200,40,58,${alpha.toFixed(3)})`;
          eg.lineWidth = b === 0 ? 2.5 : 2.2;
          eg.beginPath();
          let started = false;
          for (let age = a0; age <= a1 + STEP / v; age += STEP / v) {
            let x = head - age * v; if (x < 0) x += W;
            const ahead = (head - x + W) % W;                   // distance behind the head
            if (W - ahead < gap) { started = false; continue; }
            const y = yAt(age);
            if (!started || (started && Math.abs(x - lastX) > W / 2)) { eg.moveTo(x, y); started = true; } else eg.lineTo(x, y);
            var lastX = x;
          }
          eg.stroke();
        }
        // head dot
        eg.fillStyle = 'rgba(200,40,58,.22)'; eg.beginPath(); eg.arc(head, yAt(0), 3 * fs, 0, TAU); eg.fill();
        eg.fillStyle = '#C8283A'; eg.beginPath(); eg.arc(head, yAt(0), 1.45 * fs, 0, TAU); eg.fill();
      }

      let lastBeat = -1;
      function frame(t) {
        drawEcg(reduced ? 2600 : t);
        const s = reduced ? 1 : beatScale(t);
        heartCv.style.transform = `scale(${s.toFixed(4)})`;
        shCv.style.transform = `translateX(-50%) scale(${(2 - s).toFixed(4)}, ${(1 + (1 - s) * .6).toFixed(4)})`;
        const k = t < BEAT0 ? -1 : Math.floor((t - BEAT0) / PERIOD);
        if (k !== lastBeat) {
          lastBeat = k;
          monEl.textContent = nf(total0 + Math.max(0, k + 1));
          if (k >= 0 && !reduced) {
            [dot, tum, glow].forEach((e) => { e.classList.remove(k % 2 ? 'is-b' : 'is-a'); e.classList.add(k % 2 ? 'is-a' : 'is-b'); });
          }
        }
      }

      let t = 0;
      if (layout()) frame(0);
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => { if (layout()) frame(t); });
        ro.observe(el); ctx.on('leave', () => ro.disconnect());
      }
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      ctx.frame((dt) => {
        if (ctx.holding) return;
        const t0 = t; t += dt;
        if (!reduced) {
          const k0 = t0 < BEAT0 ? -1 : Math.floor((t0 - BEAT0) / PERIOD), k1 = t < BEAT0 ? -1 : Math.floor((t - BEAT0) / PERIOD);
          if (k1 > k0 && k1 >= 1) ctx.sfx('heart');                   // a recorded lub-dub on every beat
        }
        if (!L && !layout()) return;
        frame(t);
      });
    },
  });
})();
