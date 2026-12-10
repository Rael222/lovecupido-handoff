/* Love Cupido · stories · s13 · 「心に残った瞬間」: the photo deck (gated, controls 'skip', 和 edition: gold ensō
   instead of the starburst, traditional-colour schemes per photo, prints and captions from d.gallery)
   Takes over from s12 with no wipe ('hold'): head, starburst and deck are drawn exactly where s12 leaves them;
   the layer fades in at 124 ms (175 ms) so only the bottom block changes, chapter text -> arrows + counter.
   500 ms hint fades in · 809 ms the top print peeks to the left and back (drag hint, 345 + 41 + 555 ms).
   Drag the top print (1:1, rotates .19 deg per unit, commits at 12 % of the width or on a flick) or use the
   arrows: the print flings out (~100 ms) and parks behind the deck (spring), the next one jumps up (spring
   w 30), the rest step forward (w 18); base colour, ensō colour and ensō angle (+38 deg per photo) follow the
   deck (spring w 14). Seen prints wait on the left, the next ones on the right. The pill appears on the last
   photo and stays. Deck geometry and photo order are shared with s12.js. */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';

  /* ---------- copy (ja) ---------- */
  const COPY = {
    kicker: (n) => `写真 · ${n}枚`,
    title: '何度でも\n見返したい写真',
    chapter: '第二章',
    hint: '← スワイプして次へ →',
    pill: '次の章へ',
    prev: '前の写真',
    next: '次の写真',
    deck: 'ふたりの写真',
    live: (i, n, t) => `写真 ${i} / ${n}：${t}`,
  };
  /* colour scheme per photo (cycle of 6, 日本の伝統色): base colour of the screen, accent of the ensō + seal (= .sc-N in css).
     The first base is 臙脂, exactly the background s12 leaves on screen. */
  const SCHEMES = [
    ['#5A1622', '#C9A24A'],   // 臙脂 + 金
    ['#1B2A4E', '#F1BCC6'],   // 紺 + 桜
    ['#1E3D2F', '#B6C38A'],   // 常磐 + 抹茶
    ['#3A2440', '#B3A9D8'],   // 茄子紺 + 藤
    ['#3A2410', '#EDB12A'],   // 焦茶 + 山吹
    ['#16304F', '#C7C6C1'],   // 藍 + 銀
  ];
  /* ---------- the deck (built from d.gallery; same function in s13.js): each gallery key is drawn with the
     matching print of the story photo set (focus + Japanese alt); unknown keys fall back to d.photos */
  const PRINTS = {
    festa: { f: 'p02-festa-primeiro-oi.webp', pos: '50% 30%', alt: '誕生日会のテラスで、こぼれたレモンサワーに照れるはるとと、笑うゆい' },
    cafe: { f: 'p03-primeiro-cafe.webp', pos: '50% 40%', alt: 'カフェの窓ぎわで、ケーキをはさんで笑いあうふたり' },
    praia: { f: 'p04-praia-do-forte.webp', pos: '50% 30%', alt: '麦わら帽子のゆいと、となりで笑うはるとが浜辺に立つ' },
    show: { f: 'p12-show.webp', pos: '50% 30%', alt: 'ライブ会場で、はるとに肩車されて両手をあげるゆい' },
    viagem: { f: 'p10-mirante.webp', pos: '45% 50%', alt: '夕暮れの山の上で、寄りそって笑いあうふたり' },
    sofa: { f: 'p15-domingo-sofa.webp', pos: '60% 35%', alt: 'ソファでブランケットにくるまるふたりと、足もとで眠る子犬' },
  };
  function deckOf(d) {
    // buyer config: the couple's moments (d.moments, 1 to 9 of their photos with caption / place / date)
    if (d && d.custom && Array.isArray(d.moments) && d.moments.length) {
      return d.moments.slice(0, 9).map((m) => ({ src: m.src, pos: m.focus || '50% 50%', d: m.date || '', t: m.title || '', n: m.note && m.note !== m.title ? m.note : '', alt: m.alt || m.title || '' }));
    }
    const g = (d && d.gallery && d.gallery.length) ? d.gallery : [];
    return g.slice(0, 9).map((it) => {
      const pr = PRINTS[it.key] || {}, ph = (d.photos && d.photos[it.key]) || {};
      return { src: pr.f ? PH + pr.f : ph.src, pos: pr.pos || '50% 40%', d: it.date || '', t: it.title || '', n: it.caption || '', alt: pr.alt || ph.alt || it.title || '' };
    });
  }
  if (!(window.LCStoriesData && window.LCStoriesData.custom)) Object.keys(PRINTS).forEach((k) => { const i = new Image(); i.decoding = 'async'; i.src = PH + PRINTS[k].f; });

  /* ---------- shared deck drawing (identical in s13.js) ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const wbr = (t) => (LCKit.phrases ? LCKit.phrases(t).map(esc).join('<wbr>') : esc(t));   // break only between phrases
  const kan = (n) => (LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n));
  const imprint = (s) => { const p = String(s).split('-'); return p.length < 3 ? '' : '’' + p[0].slice(2) + ' ' + p[1] + ' ' + p[2]; };
  const tfs = (t) => Math.min(6.2, 66 / Math.max(1, Array.from(t).length)).toFixed(2);
  const nfs = (n) => (Array.from(n).length <= 32 ? 4.15 : 3.7);
  /* 円相 + a soft disc behind the deck, two stacked copies so the colour can cross-fade (s13 animates it) */
  const ensoLayer = (cls, color) => `<div class="dk-halo ${cls}" style="color:${color}"><i class="dk-disc"></i>${LCKit.enso({ seed: 11, start: -62, gap: 30, weight: 0.95, cls: 'dk-enso', d: '1204ms', dur: '1.5s' })}${FLECKS}</div>`;
  const FLECKS = (() => {                           // 金箔: a few gold-leaf flecks scattered around the ring
    let s = 17; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    let out = '';
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI * 2, rad = 31 + r() * 13, z = 0.5 + r() * 1.4;
      out += `<i class="dk-fleck" style="--i:${i};left:${(50 + Math.cos(a) * rad).toFixed(2)}%;top:${(50 + Math.sin(a) * rad).toFixed(2)}%;--z:${z.toFixed(2)};rotate:${Math.round(r() * 90)}deg"></i>`;
    }
    return out;
  })();
  function cardHTML(p, k) {
    return `<div class="dk-card sc-${(k % 6) + 1}" data-k="${k}">
      <div class="dk-paper"><i class="wa-washi"></i>
        <span class="dk-photo"><img src="${esc(p.src || '')}" alt="${esc(p.alt)}" style="object-position:${esc(p.pos)}" draggable="false">
          <span class="dk-stamp" aria-label="${esc('写真 ' + (k + 1))}">${kan(k + 1)}</span><span class="dk-date" aria-hidden="true">${imprint(p.d)}</span></span>
        <span class="dk-words"><span class="dk-t" style="--tfs:${tfs(p.t)}">${esc(p.t)}</span>${p.n ? `<span class="dk-n" style="--nfs:${nfs(p.n)}">${wbr(p.n)}</span>` : ''}</span>
      </div>
      <span class="dk-shade"></span>
    </div>`;
  }
  const PX = 1 / 3.9;
  const HALO = SCHEMES[0][1];
  function slot(rel) {
    if (rel === 0) return { x: 0, y: 0, r: 0, s: 1, z: 100, o: 1, sh: 0 };
    const side = rel > 0 ? 1 : -1, a = Math.abs(rel), d = Math.min(a, 3.6);
    return { x: side * 23.1 * PX * d, y: 4.3 * PX * d, r: side * 3.6 * d, s: 1 - 0.05 * d, z: 100 - 10 * Math.min(Math.ceil(a), 4),
      o: a <= 3 ? 1 : Math.max(0, 4 - a), sh: d <= 1 ? 0.2 * d : Math.min(0.32, 0.2 + 0.12 * (d - 1)) };
  }
  const tf = (x, y, r, s) => `translate(calc(var(--cu) * ${x.toFixed(3)}), calc(var(--cu) * ${y.toFixed(3)})) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;

  /* ---------- motion constants (reference-measured at 390 px; deck units cu) ---------- */
  const W_TOP = 30, W_DECK = 18, W_COLOR = 14, W_FOLLOW = 45;      // critically damped springs (rad/s)
  const STAR_STEP = 38;                                              // star turn per photo (deg)
  const SPAN = 153.8;                                                // drag distance (cu) = one whole photo of progress
  const FLING = { next: { x: -91.5, y: -4.2, r: -17.8, s: 1.022 }, prev: { x: 83.3, y: -3.5, r: 16.7, s: 1.008 }, dur: 99 };
  const PEEK = { at: 809, out: 345, hold: 41, back: 555, x: -23.8 };

  LCStories.define('s13', {
    title: '心に残った瞬間',
    html(d) {
      const PHOTOS = deckOf(d), N = PHOTOS.length;
      const chapter = `第${kan((d && d.chapterNo && d.chapterNo.s12) || 2)}章`;   // same number as the s12 cover
      const cards = PHOTOS.map((p, k) => {
        const q = slot(k);
        return cardHTML(p, k).replace('class="dk-card', `style="transform:${tf(q.x, q.y, q.r, q.s)};z-index:${q.z};opacity:${q.o}" class="dk-card`)
          .replace('<span class="dk-shade"></span>', `<span class="dk-shade" style="opacity:${q.sh}"></span>`);
      });
      return `
      <div class="s13-scene">
        <div class="s13-bg s13-bg--a" style="background:${SCHEMES[0][0]}"></div>
        <div class="s13-bg s13-bg--b"></div>
        <i class="wa-washi wa-washi--light" aria-hidden="true"></i>
        <header class="s13-head">
          <p class="k-kicker s13-kick">${esc(COPY.kicker(N))}</p>
          <h2 class="k-title k-title--s s13-title" aria-label="${esc(COPY.title.replace('\n', ''))}">${esc(COPY.title).replace('\n', '<br>')}</h2>
        </header>
        <p class="wa-chapter s13-chap"><span class="wa-chapter__n">${chapter}</span></p>
        <div class="s13-deck" data-nonav role="group" aria-roledescription="カルーセル" aria-label="${esc(COPY.deck)}">
          <div class="s13-starw" aria-hidden="true"><div class="s13-star">${ensoLayer('pa', HALO)}${ensoLayer('pb', SCHEMES[1][1])}</div></div>
          <div class="s13-cards">${cards.join('')}</div>
        </div>
        <div class="s13-below">
          <div class="s13-nav">
            <button class="s13-btn s13-prev" type="button" aria-label="${esc(COPY.prev)}" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
            <div class="s13-mid">
              <p class="s13-count" aria-hidden="true"><span class="s13-now">1</span><span class="s13-tot">/ ${N}</span></p>
              <p class="s13-hint"${N < 2 ? ' style="visibility:hidden"' : ''}>${esc(COPY.hint)}</p>
            </div>
            <button class="s13-btn s13-next" type="button" aria-label="${esc(COPY.next)}"${N < 2 ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
          </div>
          <button class="k-pill s13-pill" type="button" tabindex="-1">${esc(COPY.pill)}</button>
          <p class="s13-live" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">${esc(COPY.live(1, N, PHOTOS[0] ? PHOTOS[0].t : ''))}</p>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const PHOTOS = deckOf(ctx.d), N = PHOTOS.length;
      const $ = (s) => el.querySelector(s);
      const deck = $('.s13-deck'), bgA = $('.s13-bg--a'), bgB = $('.s13-bg--b');
      const star = $('.s13-star'), pa = $('.s13-star > .pa'), pb = $('.s13-star > .pb');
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
        const P = Math.max(0, Math.min(N - 1, col.p)), i0 = Math.max(0, Math.min(N - 2, Math.floor(P))), f = N > 1 ? Math.max(0, Math.min(1, P - i0)) : 0;
        if (i0 !== lastA) { bgA.style.background = SCHEMES[i0 % 6][0]; lastA = i0; }
        if (i0 + 1 !== lastB) { bgB.style.background = SCHEMES[(i0 + 1) % 6][0]; lastB = i0 + 1; }
        bgB.style.opacity = f.toFixed(4);
        const Q = Math.max(-0.5, Math.min(N - 0.5, rot.p)), j0 = Math.max(0, Math.min(N - 2, Math.floor(Q))), g = Math.max(0, Math.min(1, Q - j0));
        if (j0 !== lastPa) { pa.style.color = SCHEMES[j0 % 6][1]; lastPa = j0; }
        if (j0 + 1 !== lastPb) { pb.style.color = SCHEMES[(j0 + 1) % 6][1]; lastPb = j0 + 1; }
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
        if (c === N - 1 && !el.classList.contains('is-done')) { el.classList.add('is-done'); pill.tabIndex = 0; }
        live.textContent = COPY.live(c + 1, N, PHOTOS[c].t);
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
        const label = String(c + 1);
        ctx.later(() => LCKit.swap(now, label, { dur: 400, dir: 'up', ctx }), R ? 0 : 100);
        ctx.sfx('photo', { gain: 0.85 });
        wake();
      }
      function release() {                 // back to rest without changing photo
        mode = 'idle'; dragEx = 0; pressT = 0;
        S.forEach((s) => { s.w = W_DECK; });
        wake();
      }

      const ring = (b) => { b.classList.remove('is-tap'); void b.offsetWidth; b.classList.add('is-tap'); };   // tap: gold ink ring
      btnNext.addEventListener('click', () => { if (!ctx.paused) { ring(btnNext); go(1); } });
      btnPrev.addEventListener('click', () => { if (!ctx.paused) { ring(btnPrev); go(-1); } });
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
