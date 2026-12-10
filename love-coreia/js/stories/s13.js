/* Love Cupido · stories · s13 · "남겨진 순간들": the 네컷 photo-booth deck (gated, controls 'skip')
   Prints come from d.gallery (photo, title, handwritten caption, date); each one is a 2x2 booth frame with
   stickers, and the booth flash pops on the print that comes to the top.
   Takes over from s12 with no wipe ('hold'): head, starburst and deck are drawn exactly where s12 leaves them;
   the layer fades in at 124 ms (175 ms) so only the bottom block changes, chapter text -> arrows + counter.
   500 ms hint fades in · 809 ms the top print peeks to the left and back (drag hint, 345 + 41 + 555 ms).
   Drag the top print (1:1, rotates .19 deg per unit, commits at 12 % of the width or on a flick) or use the
   arrows: the print flings out (~100 ms) and parks behind the deck (spring), the next one jumps up (spring
   w 30), the rest step forward (w 18); base colour, star colour and star angle (+38 deg per photo) follow the
   deck (spring w 14). Seen prints wait on the left, the next ones on the right. The pill appears on the last
   photo and stays. Deck geometry and photo order are shared with s12.js. */
(() => {
  'use strict';

  /* ---------- copy (하린이 도윤에게) ---------- */
  const COPY = {
    kicker: (n) => `찰칵! · 우리네컷 ${n}장`,
    title: '지울 수 없는\n우리의 네컷',
    hint: '← 옆으로 넘겨봐 →',
    pill: '다음 장으로',
    prev: '이전 네컷',
    next: '다음 네컷',
    deck: '우리의 네컷 사진',
    live: (i, n, t) => `네컷 ${i} / ${n}: ${t}`,
  };
  /* colour scheme per print (cycle of 6): base colour of the screen, accent of the badge (= --st-acc of .sc-N in css).
     The first base colour is the 와인 of the chapter row, so the hand-over from s12 is invisible. */
  const SCHEMES = [
    ['#4B1527', '#E0364A'],
    ['#3E1530', '#F28FAE'],
    ['#14244A', '#6F9BE0'],
    ['#221A12', '#F2BE3C'],
    ['#123A33', '#F29A3C'],
    ['#2E2238', '#3E8E7E'],
  ];
  /* ---------- the 네컷 deck (identical in s12.js) ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = (n) => String(n).padStart(2, '0');
  const FOCUS = { festa: '50% 28%', cafe: '50% 34%', praia: '50% 32%', show: '50% 26%', viagem: '52% 40%', sofa: '45% 42%', selfie: '50% 35%', casal: '50% 30%', cozinha: '50% 40%' };
  /* the four cuts of one booth session: same pose, the camera a little closer / to the side each time */
  const CUTS = ['', 'scale(1.18) translate(-4%, 3%)', 'scale(1.08) translate(4.5%, -1.5%)', 'scale(1.3) translate(-1.5%, 6%)'];
  /* the deck: 하린 & 도윤's six prints (demo, d.gallery) or the buyer's moments (d.moments, 1 to 9) */
  function deckData(d) {
    if (d && d.custom && Array.isArray(d.moments) && d.moments.length) {
      return d.moments.slice(0, 9).map((m) => {
        const dt = m.date ? d.ymd(m.date) : d.start;
        return { src: m.src, alt: m.alt || m.title || '', pos: m.focus || '50% 50%', t: m.title || d.fmt.long(dt), n: m.note && m.note !== m.title ? m.note : '',
          full: d.fmt.full(dt), day: d.dayNumber(dt) >= 1 ? d.dayNumber(dt) : '' };   // a photo from before day one: no day sticker
      });
    }
    const G = (d && d.gallery) || [];
    return G.map((g) => {
      const ph = (d.photos && d.photos[g.key]) || {}, dt = d.ymd(g.date);
      return { src: ph.src, alt: ph.alt || g.title, pos: FOCUS[g.key] || '50% 35%', t: g.title, n: g.caption || '',
        full: d.fmt.full(dt), day: d.dayNumber(dt) };
    });
  }
  /* 14-lobe scalloped badge behind the deck (a soft flash burst); 14 lobes, so s12's slow turn of exactly one
     lobe hands over to s13's resting badge without a jump */
  const starPts = (() => { const n = 14, m = 12, out = []; for (let j = 0; j < n * m; j++) { const a = j * 2 * Math.PI / (n * m) - Math.PI / 2, r = 40 + 10 * Math.sin(Math.PI * (j % m) / m); out.push((r * Math.cos(a)).toFixed(2) + ',' + (r * Math.sin(a)).toFixed(2)); } return out.join(' '); })();
  function cardHTML(p, k) {
    const cells = CUTS.map((c, j) => `<span class="dk-cell"><img src="${esc(p.src)}" alt="${j ? '' : esc(`네컷 ${k + 1} · ${p.alt}`)}"${j ? ' aria-hidden="true"' : ''} style="object-position:${p.pos}${c ? `;transform:${c}` : ''}" draggable="false"></span>`).join('');
    return `<div class="dk-card sc-${(k % 6) + 1} lay-${k % 3}" data-k="${k}">
      <div class="dk-paper">
        <span class="dk-grid">${cells}</span>
        ${p.day !== '' ? `<span class="k-stk k-stk--label dk-day" aria-hidden="true">${esc(p.day)}일</span>` : ''}
        <span class="k-stk dk-heart" aria-hidden="true">${LCKit.kr.svg.heart}</span>
        <span class="k-stk dk-spark" aria-hidden="true">${LCKit.kr.svg.sparkle}</span>
        <span class="dk-words"><span class="dk-t">${esc(p.t)}</span>${p.n ? `<span class="dk-n">${esc(p.n)}</span>` : ''}</span>
        <span class="dk-brand" aria-hidden="true"><b>우리네컷</b><i>${esc(p.full)}</i></span>
        <span class="dk-flash"></span>
      </div>
      <span class="dk-shade"></span>
    </div>`;
  }
  /* resting slot of a print rel places away from the current one (rel > 0 waits on the right, < 0 already seen,
     on the left); px measured at 390 wide -> deck units (cu) */
  const PX = 1 / 3.9;
  function slot(rel) {
    if (rel === 0) return { x: 0, y: 0, r: 0, s: 1, z: 100, o: 1, sh: 0 };
    const side = rel > 0 ? 1 : -1, a = Math.abs(rel), d = Math.min(a, 3.6);
    return { x: side * 23.1 * PX * d, y: 4.3 * PX * d, r: side * 3.6 * d, s: 1 - 0.05 * d, z: 100 - 10 * Math.min(Math.ceil(a), 4),
      o: a <= 3 ? 1 : Math.max(0, 4 - a), sh: d <= 1 ? 0.2 * d : Math.min(0.32, 0.2 + 0.12 * (d - 1)) };
  }
  const tf = (x, y, r, s) => `translate(calc(var(--cu) * ${x.toFixed(3)}), calc(var(--cu) * ${y.toFixed(3)})) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;
  if (window.LCStoriesData) deckData(window.LCStoriesData).forEach((p) => { const i = new Image(); i.decoding = 'async'; i.src = p.src; });

  /* ---------- motion constants (reference-measured at 390 px; deck units cu) ---------- */
  let G = [], N = 6;                                                 // the prints (from d.gallery, set in html)
  const W_TOP = 30, W_DECK = 18, W_COLOR = 14, W_FOLLOW = 45;      // critically damped springs (rad/s)
  const STAR_STEP = 38;                                              // star turn per photo (deg)
  const SPAN = 153.8;                                                // drag distance (cu) = one whole photo of progress
  const FLING = { next: { x: -91.5, y: -4.2, r: -17.8, s: 1.022 }, prev: { x: 83.3, y: -3.5, r: 16.7, s: 1.008 }, dur: 99 };
  const PEEK = { at: 809, out: 345, hold: 41, back: 555, x: -23.8 };

  LCStories.define('s13', {
    title: '남겨진 순간들',
    html(d) {
      G = deckData(d); N = G.length;
      const cards = G.map((p, k) => {
        const q = slot(k);
        return cardHTML(p, k).replace('class="dk-card', `style="transform:${tf(q.x, q.y, q.r, q.s)};z-index:${q.z};opacity:${q.o}" class="dk-card`)
          .replace('<span class="dk-shade"></span>', `<span class="dk-shade" style="opacity:${q.sh}"></span>`);
      });
      return `
      <div class="s13-scene">
        <div class="s13-bg s13-bg--a" style="background:${SCHEMES[0][0]}"></div>
        <div class="s13-bg s13-bg--b"></div>
        <div class="s13-tex" aria-hidden="true"></div>
        <header class="s13-head">
          <p class="k-kicker s13-kick">${esc(COPY.kicker(N))}</p>
          <h2 class="k-title k-title--s s13-title">${esc(COPY.title).replace('\n', '<br>')}</h2>
        </header>
        <div class="s13-deck" data-nonav role="group" aria-roledescription="carrossel" aria-label="${esc(COPY.deck)}">
          <div class="s13-starw" aria-hidden="true"><svg class="s13-star" viewBox="-50 -50 100 100"><polygon class="pa" points="${starPts}" style="fill:${SCHEMES[0][1]}"/><polygon class="pb" points="${starPts}"/><circle r="33" fill="none" stroke="rgb(255 255 255 / .28)" stroke-width=".7" stroke-dasharray="1.6 2.2"/></svg></div>
          <div class="s13-cards">${cards.join('')}</div>
        </div>
        <div class="s13-below">
          <div class="s13-nav"${N === 1 ? ' style="visibility:hidden"' : ''}>
            <button class="s13-btn s13-prev" type="button" aria-label="${esc(COPY.prev)}" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
            <div class="s13-mid">
              <p class="s13-count" aria-hidden="true"><span class="s13-now">01</span><span class="s13-tot">/ ${pad(N)}</span></p>
              <p class="s13-hint">${esc(COPY.hint)}</p>
            </div>
            <button class="s13-btn s13-next" type="button" aria-label="${esc(COPY.next)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
          </div>
          <button class="k-pill s13-pill" type="button" tabindex="-1">${esc(COPY.pill)}</button>
          <p class="s13-live" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">${esc(COPY.live(1, N, G[0].t))}</p>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      if (!ctx.reduced) LCKit.kr.petals(el.querySelector('.s13-scene'), { n: 10, kind: 'cherry', seed: 12, z: 1, size: [1.8, 3.2] });
      const $ = (s) => el.querySelector(s);
      const deck = $('.s13-deck'), bgA = $('.s13-bg--a'), bgB = $('.s13-bg--b');
      const star = $('.s13-star'), pa = $('.s13-star .pa'), pb = $('.s13-star .pb');
      const btnPrev = $('.s13-prev'), btnNext = $('.s13-next'), now = $('.s13-now'), hint = $('.s13-hint');
      const pill = $('.s13-pill'), live = $('.s13-live');
      const els = Array.from(el.querySelectorAll('.dk-card'));
      const shades = els.map((c) => c.querySelector('.dk-shade'));
      const R = ctx.reduced;

      let c = 0;                         // current photo
      let mode = 'idle';                 // idle | peek | drag
      let dragEx = 0;                    // top print offset while dragging / peeking (cu)
      let press = 0, pressT = 0, pressV = 0;
      let touched = false, awake = true;
      const col = { p: 0, v: 0, t: 0 }, rot = { p: 0, v: 0, t: 0 };
      const S = els.map((e, k) => {
        const q = slot(k);
        return { k, x: q.x, y: q.y, r: q.r, s: q.s, o: q.o, sh: q.sh, z: q.z, vx: 0, vy: 0, vr: 0, vs: 0, vo: 0, vsh: 0, w: W_DECK, fling: null, last: '' };
      });
      const cuPx = () => (els[0].offsetWidth / 79) || 3.9;
      const W = () => el.clientWidth || 390;

      /* ---- targets ---- */
      function poseTop(ex) {             // the print under the finger (or peeking)
        const a = Math.abs(ex);
        return { x: ex, y: -a * 0.0485, r: ex * 0.19, s: 1 - 0.025 * press + a * 0.00031, o: 1, sh: 0 };
      }
      function progress() { return mode === 'idle' ? 0 : -dragEx / SPAN; }
      function target(k) {
        if (mode !== 'idle' && k === c) return poseTop(dragEx);
        return slot(k - (c + progress()));
      }

      /* ---- springs ---- */
      function spring(o, key, vkey, T, w, h) {
        const v = o[vkey] + (-2 * w * o[vkey] - w * w * (o[key] - T)) * h;
        o[vkey] = v; o[key] += v * h;
      }
      const PROPS = [['x', 'vx'], ['y', 'vy'], ['r', 'vr'], ['s', 'vs'], ['o', 'vo'], ['sh', 'vsh']];
      const quadOut = (u) => 1 - (1 - u) * (1 - u);

      function step(dtMs) {
        const dt = Math.min(dtMs, 48) / 1000;
        const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
        const q = progress();
        if (mode === 'peek') {
          const u = ctx.t - PEEK.at;
          if (u >= PEEK.out + PEEK.hold + PEEK.back) { mode = 'idle'; dragEx = 0; }
          else if (u < PEEK.out) dragEx = PEEK.x * Math.sin((u / PEEK.out) * Math.PI / 2);
          else if (u < PEEK.out + PEEK.hold) dragEx = PEEK.x;
          else dragEx = PEEK.x * (1 - (1 - Math.cos(((u - PEEK.out - PEEK.hold) / PEEK.back) * Math.PI)) / 2);
        }
        for (let i = 0; i < n; i++) {     // press feedback: the held print sinks to .975
          pressV += (-2 * W_TOP * pressV - W_TOP * W_TOP * (press - pressT)) * h; press += pressV * h;
        }
        for (const s of S) {
          const T = target(s.k);
          if (s.fling) {
            const F = s.fling, u = (ctx.t - F.t0) / F.dur;
            if (u < 1) {
              const e = quadOut(Math.max(0, u));
              s.x = F.fx + (F.px - F.fx) * e; s.y = F.fy + (F.py - F.fy) * e; s.r = F.fr + (F.pr - F.fr) * e; s.s = F.fs + (F.ps - F.fs) * e;
              s.vx = s.vy = s.vr = s.vs = 0; s.z = 101;
              for (let i = 0; i < n; i++) { spring(s, 'o', 'vo', T.o, W_DECK, h); spring(s, 'sh', 'vsh', T.sh, W_DECK, h); }
              continue;
            }
            s.fling = null;
          }
          if (mode !== 'idle' && s.k === c) {
            for (const [p] of PROPS) s[p] = T[p];
            s.vx = s.vy = s.vr = s.vs = s.vo = s.vsh = 0; s.z = 101;
            continue;
          }
          const w = mode === 'drag' ? W_FOLLOW : s.w;
          for (let i = 0; i < n; i++) for (const [p, v] of PROPS) spring(s, p, v, T[p], w, h);
          s.z = T.z;
        }
        // colour + star follow the deck
        if (mode === 'idle') {
          for (let i = 0; i < n; i++) { spring(col, 'p', 'v', c, W_COLOR, h); spring(rot, 'p', 'v', c, W_COLOR, h); }
        } else { col.p = c + q; col.v = 0; rot.p = c + q / 2; rot.v = 0; }
      }

      let lastA = -1, lastB = -1, lastPa = -1, lastPb = -1;
      function render() {
        for (const s of S) {
          const str = tf(s.x, s.y, s.r, s.s) + '|' + s.z + '|' + s.o.toFixed(3) + '|' + s.sh.toFixed(3);
          if (str === s.last) continue;
          s.last = str;
          const e = els[s.k];
          e.style.transform = tf(s.x, s.y, s.r, s.s);
          e.style.zIndex = String(s.z);
          e.style.opacity = Math.max(0, Math.min(1, s.o)).toFixed(3);
          shades[s.k].style.opacity = Math.max(0, s.sh).toFixed(3);
        }
        const P = Math.max(0, Math.min(N - 1, col.p)), i0 = Math.max(0, Math.min(N - 2, Math.floor(P))), f = Math.max(0, Math.min(1, P - i0));
        if (i0 !== lastA) { bgA.style.background = SCHEMES[i0 % 6][0]; lastA = i0; }
        if (i0 + 1 !== lastB) { bgB.style.background = SCHEMES[(i0 + 1) % 6][0]; lastB = i0 + 1; }
        bgB.style.opacity = f.toFixed(4);
        const Q = Math.max(-0.5, Math.min(N - 0.5, rot.p)), j0 = Math.max(0, Math.min(N - 2, Math.floor(Q))), g = Math.max(0, Math.min(1, Q - j0));
        if (j0 !== lastPa) { pa.style.fill = SCHEMES[j0 % 6][1]; lastPa = j0; }
        if (j0 + 1 !== lastPb) { pb.style.fill = SCHEMES[(j0 + 1) % 6][1]; lastPb = j0 + 1; }
        pb.style.opacity = g.toFixed(4);
        star.style.transform = `rotate(${(Q * STAR_STEP).toFixed(3)}deg)`;
      }
      function settled() {
        if (mode !== 'idle' || Math.abs(press - pressT) > 1e-3 || Math.abs(col.p - c) > 1e-4 || Math.abs(rot.p - c) > 1e-4) return false;
        for (const s of S) {
          if (s.fling) return false;
          const T = slot(s.k - c);
          if (Math.abs(s.x - T.x) > 1e-3 || Math.abs(s.s - T.s) > 1e-5 || Math.abs(s.o - T.o) > 1e-3 || Math.abs(s.vx) > 1e-3) return false;
        }
        return true;
      }
      function wake() { awake = true; }
      ctx.frame((dt) => {
        if (!awake) return;
        step(dt); render();
        if (settled()) {               // snap to the exact rest pose and sleep until the next input
          col.p = rot.p = c;
          for (const s of S) Object.assign(s, slot(s.k - c), { vx: 0, vy: 0, vr: 0, vs: 0, vo: 0, vsh: 0 });
          render(); awake = false;
        }
      });

      /* ---- ui state ---- */
      function interacted() {
        if (touched) return;
        touched = true; hint.classList.add('is-gone');
      }
      function syncUi() {
        btnPrev.disabled = c === 0;
        btnNext.disabled = c === N - 1;
        if (c === N - 1 && !el.classList.contains('is-done')) {
          el.classList.add('is-done'); pill.tabIndex = 0;
          // last print: a little shower of 색동 ribbons over the deck
          ctx.later(() => LCKit.kr.burst(el.querySelector('.s13-scene'), { x: '50%', y: '46%', n: 24, kind: 'ribbon', spread: 50, ctx }), 260);
          if (!R) ctx.later(() => ctx.sfx('shimmer', { gain: 0.6 }), 260);
        }
        live.textContent = COPY.live(c + 1, N, G[c].t);
      }
      function flash(k) {                  // the booth flash pops on the print that comes to the top
        if (R) return;
        const p = els[k].querySelector('.dk-paper');
        p.classList.remove('is-flash'); void p.offsetWidth; p.classList.add('is-flash');
        ctx.later(() => p.querySelectorAll('.k-stk').forEach((s, i) => ctx.later(() => LCKit.kr.bounce(s), i * 70)), 140);   // stickers wobble after the flash
      }
      function go(dir) {
        const nc = c + dir;
        if (nc < 0 || nc >= N) { release(); return; }
        interacted();
        const L = S[c], P0 = dir > 0 ? FLING.next : FLING.prev;
        const beyond = Math.sign(L.x) === Math.sign(P0.x) && Math.abs(L.x) > Math.abs(P0.x);
        const px = beyond ? L.x : P0.x;
        const dur = Math.max(45, FLING.dur * Math.abs(px - L.x) / Math.abs(P0.x));
        if (!R) L.fling = { t0: ctx.t, dur, fx: L.x, fy: L.y, fr: L.r, fs: L.s, px, py: P0.y, pr: beyond ? L.r : P0.r, ps: P0.s };
        c = nc; mode = 'idle'; dragEx = 0; pressT = 0;
        S.forEach((s) => { s.w = s.k === c ? W_TOP : W_DECK; });
        if (R) { S.forEach((s) => Object.assign(s, slot(s.k - c))); col.p = rot.p = c; }
        syncUi();
        flash(c);
        const label = pad(c + 1);
        ctx.later(() => LCKit.swap(now, label, { dur: 400, dir: 'up', ctx }), R ? 0 : 100);
        ctx.sfx('photo', { gain: 0.85 });
        wake();
      }
      function release() {                 // back to rest without changing photo
        mode = 'idle'; dragEx = 0; pressT = 0;
        S.forEach((s) => { s.w = W_DECK; });
        wake();
      }

      btnNext.addEventListener('click', () => { if (!ctx.paused) go(1); });
      btnPrev.addEventListener('click', () => { if (!ctx.paused) go(-1); });
      pill.addEventListener('click', () => { if (el.classList.contains('is-done')) ctx.done(); });

      /* ---- drag ---- */
      let g = null;
      deck.addEventListener('pointerdown', (e) => {
        if (ctx.paused || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const u = cuPx();
        const top = S[c];
        const ex0 = mode === 'peek' ? dragEx : (top.fling ? 0 : top.x);
        g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ex0px: ex0 * u, u, moved: false, hist: [[performance.now(), e.clientX]] };
        top.fling = null;
        mode = 'drag'; dragEx = ex0; pressT = 1;
        try { deck.setPointerCapture(e.pointerId); } catch (_) { /* no capture */ }
        deck.classList.add('is-grab');
        wake();
      });
      function rubber(dxPx) {
        const w = W(), knee = 0.41 * w;
        const ok = (dxPx < 0 && c < N - 1) || (dxPx > 0 && c > 0);
        if (!ok) return dxPx * 0.36;
        const a = Math.abs(dxPx);
        return a <= knee ? dxPx : Math.sign(dxPx) * (knee + (a - knee) * 0.78);
      }
      deck.addEventListener('pointermove', (e) => {
        if (!g || e.pointerId !== g.id) return;
        const dx = e.clientX - g.x0;
        if (!g.moved && Math.abs(dx) > 4) { g.moved = true; interacted(); }
        dragEx = rubber(g.ex0px + dx) / g.u;
        g.hist.push([performance.now(), e.clientX]); if (g.hist.length > 6) g.hist.shift();
        wake();
      });
      function end(e) {
        if (!g || (e && e.pointerId !== g.id)) return;
        const exPx = dragEx * g.u, w = W();
        const h = g.hist, a = h[0], b = h[h.length - 1];
        const v = b[0] - a[0] > 0 ? (b[1] - a[1]) / (b[0] - a[0]) : 0;          // px / ms
        deck.classList.remove('is-grab');
        g = null;
        const dir = exPx < 0 ? 1 : -1;
        const allowed = dir > 0 ? c < N - 1 : c > 0;
        const far = Math.abs(exPx) >= 0.12 * w, flick = Math.abs(v) > 0.45 && Math.abs(exPx) > 0.05 * w && Math.sign(v) === Math.sign(exPx);
        if (allowed && (far || flick)) go(dir); else release();
      }
      deck.addEventListener('pointerup', end);
      deck.addEventListener('pointercancel', end);
      deck.addEventListener('lostpointercapture', end);

      /* ---- the peek hint ---- */
      if (!R && N > 1) ctx.later(() => { if (!touched && mode === 'idle' && c === 0) { mode = 'peek'; wake(); } }, PEEK.at);
      syncUi();
      render();
    },
  });
})();
