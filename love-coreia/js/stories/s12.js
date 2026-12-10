/* Love Cupido · stories · s12 · 제2장 "남겨진 순간들" (auto, 5 s)
   The chapter card is already the 네컷 deck scene of s13: six photo-booth prints (2x2 four-cut frames with
   stickers, a handwritten caption and the booth's brand/date line) are dealt across the table, gathered into one
   deck over a scalloped flash badge, and the chapter block sits where s13 will put its arrows. s13 takes over
   with no wipe ('hold'), so the head, badge, deck and print order here must stay identical to s13.
   Motion (t = 0 = start of the entry wipe):
     84 ms scene settles 1.041 -> 1 · 63-700 ms six prints dealt on springs onto the table at .74 ·
     250 ms head rises · 1204 ms camera flash + badge pops (back-out 510 ms) and turns one lobe per 3.85 s ·
     1402 + 100n ms each print lifts and lands on the deck (550 ms) · 1500 / 1602 / 1950 ms chapter kicker,
     title words, lede · 2454 ms deck thump (1.035). */
(() => {
  'use strict';

  /* ---------- copy (하린이 도윤에게) ---------- */
  const COPY = {
    kicker: (n) => `찰칵! · 우리네컷 ${n}장`,
    title: '지울 수 없는\n우리의 네컷',
    chapter: (n) => `제${n}장`,
    chapterTitle: '남겨진 순간들',
    lede: '찰칵, 하는 순간마다 우리가 조금씩 남았어.',
  };

  /* ---------- the 네컷 deck (identical in s13.js) ---------- */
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

  /* ---------- the deal (px at 390 wide, deg): spring start, first frame, pose at first frame, table pose,
     stiffness / damping of x-y-rotation, stiffness / damping of scale. Card i of the deal = deck card 5 - i. */
  const DEAL = [
    [63, 103, [149.8, 54.2, 79.9, 1.109], [12.3, -123.2, 7, 0.74], 170, 18, 400, 40],
    [174, 204, [-470.9, 792.8, -2.6, 1.119], [-110.9, 104.7, 14, 0.74], 170, 20, 250, 28],
    [290, 320, [480.3, 770.4, 18.5, 1.129], [110.9, 92.4, -10, 0.74], 150, 18, 250, 30],
    [421, 451, [-531.3, 253.9, -125.1, 1.139], [-123.2, -67.8, -17, 0.74], 150, 18, 250, 30],
    [580, 600, [520.8, 178.4, 119.9, 1.150], [117, -92.4, 15, 0.74], 300, 26, 500, 40],
    [680, 700, [-123.5, 431.8, -64, 1.062], [-9.2, 15.4, -5, 0.74], 200, 20, 300, 30],
  ];
  const GATHER0 = 1402, GATHER_STEP = 100, GATHER_DUR = 550, GATHER_Y = 420;
  function springF(t, w, z) {                       // remaining fraction of a spring released from rest
    if (t <= 0) return 1;
    if (z >= 1) return (1 + w * t) * Math.exp(-w * t);
    const wd = w * Math.sqrt(1 - z * z);
    return Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
  }
  const PLAN = DEAL.map(([ts, tf0, S0, T, k, c, ks, cs]) => {
    const w = Math.sqrt(k), z = c / (2 * w), ws = Math.sqrt(ks), zs = cs / (2 * ws);
    const f0 = springF((tf0 - ts) / 1000, w, z), fs0 = springF((tf0 - ts - 10) / 1000, ws, zs);
    return { ts, tf: tf0, T, w, z, ws, zs, A: [0, 1, 2].map((j) => (S0[j] - T[j]) / f0), As: (S0[3] - T[3]) / fs0 };
  });
  function dealPose(i, t) {
    const P = PLAN[i], f = springF((t - P.ts) / 1000, P.w, P.z), fs = springF((t - P.ts - 10) / 1000, P.ws, P.zs);
    return { x: (P.T[0] + P.A[0] * f) * PX, y: (P.T[1] + P.A[1] * f) * PX, r: P.T[2] + P.A[2] * f, s: P.T[3] + P.As * fs };
  }

  LCStories.define('s12', {
    title: '2장 · 남겨진 순간들',
    duration: 5000,
    html(d) {
      const G = deckData(d), cards = [];
      for (let i = 0; i < 6; i++) {                     // deal order: deepest first, the top print (Nº 1) last
        const k = 5 - i, p = dealPose(i, 0);
        if (k >= G.length) continue;                    // fewer than six prints (buyer): only those are dealt
        cards.push(cardHTML(G[k], k).replace('class="dk-card', `style="transform:${tf(p.x, p.y, p.r, p.s)};z-index:${10 + i}" class="dk-card`));
      }
      return `
      <div class="s12-scene">
        <div class="s12-tex" aria-hidden="true"></div>
        <header class="s12-head">
          <p class="k-kicker s12-kick">${esc(COPY.kicker(G.length))}</p>
          <h2 class="k-title k-title--s s12-title">${esc(COPY.title).replace('\n', '<br>')}</h2>
        </header>
        <div class="s12-deck" aria-hidden="true">
          <div class="s12-starw sc-1"><svg class="s12-star" viewBox="-50 -50 100 100"><polygon points="${starPts}" style="fill:var(--st-acc)"/><circle r="33" fill="none" stroke="rgb(255 255 255 / .28)" stroke-width=".7" stroke-dasharray="1.6 2.2"/></svg></div>
          <div class="s12-cards">${cards.join('')}</div>
        </div>
        <div class="s12-foot">
          <p class="s12-fk">${esc(COPY.chapter((d.chapterNo && d.chapterNo.s12) || 2))}</p>
          <h3 class="s12-ft" aria-label="${esc(COPY.chapterTitle)}">${LCKit.wordsHTML(COPY.chapterTitle)}</h3>
          <p class="s12-fb">${esc(COPY.lede)}</p>
        </div>
        <div class="s12-flash" aria-hidden="true"></div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      /* motion pass: cherry petals drifting behind the deck (same seed as s13, so the hand-over matches) and a
         spray of flash sparks when the shutter fires */
      const scene = el.querySelector('.s12-scene');
      if (!ctx.reduced) {
        LCKit.kr.petals(scene, { n: 10, kind: 'cherry', seed: 12, z: 1, size: [1.8, 3.2] });
        ctx.later(() => LCKit.kr.burst(scene, { x: '50%', y: '52%', n: 22, kind: 'spark', spread: 48, colors: ['#F7E3A3', '#FFF6EA', '#F4B6C6', '#E6C27A', '#FFFFFF'], ctx }), 1215);
      }
      const cards = Array.from(el.querySelectorAll('.dk-card'));
      const shades = cards.map((c) => c.querySelector('.dk-shade'));
      const dealt = cards.map((c) => 5 - Number(c.getAttribute('data-k')));   // deal index of each print on the table
      const ease = LCKit.bezier(0.65, 0, 0.35, 1);
      const lerp = (a, b, p) => a + (b - a) * p;
      const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
      const END = GATHER0 + GATHER_STEP * 5 + GATHER_DUR + 20;
      // sound: each print lands on the table, the star flashes like a shutter, the prints stack, the deck thumps
      if (!ctx.reduced) {
        DEAL.forEach((d, i) => { if (dealt.includes(i)) ctx.later(() => ctx.sfx('photo', { gain: 0.5 + 0.04 * i }), d[0] + 110); });
        ctx.later(() => ctx.sfx('shutter', { gain: 0.8 }), 1204);
        for (let i = 0; i < 6; i++) if (dealt.includes(i)) ctx.later(() => ctx.sfx('deal', { gain: 0.32 }), GATHER0 + GATHER_STEP * i + 380);
        ctx.later(() => ctx.sfx('thud', { gain: 0.5 }), 2454);
      }

      function pose(i, t) {
        const G = slot(5 - i), tg = GATHER0 + GATHER_STEP * i, D = dealPose(i, t);
        if (t < tg) return { x: D.x, y: D.y, r: D.r, s: D.s, z: 10 + i, o: t >= PLAN[i].tf - 17 ? 1 : 0, sh: 0 };
        const p = ease(clamp((t - tg) / GATHER_DUR)), py = ease(clamp((t - tg) / GATHER_Y));
        return {
          x: lerp(D.x, G.x, p), y: lerp(D.y, G.y, py), r: lerp(D.r, G.r, p),
          s: lerp(D.s, G.s, p) + 0.05 * Math.sin(Math.PI * p),
          z: t < tg + GATHER_DUR ? 200 + i : G.z, o: lerp(1, G.o, p), sh: lerp(0, G.sh, p),
        };
      }
      function draw(t) {
        for (let j = 0; j < cards.length; j++) {
          const i = dealt[j], q = pose(i, t), c = cards[j];
          c.style.transform = tf(q.x, q.y, q.r, q.s);
          c.style.zIndex = String(q.z);
          c.style.opacity = q.o.toFixed(3);
          shades[j].style.opacity = q.sh.toFixed(3);
        }
      }
      if (ctx.reduced) { draw(END + 1000); return; }
      draw(0);
      const id = ctx.frame(() => {
        const t = ctx.t;
        draw(Math.min(t, END));
        if (t >= END) ctx.clear(id);
      });
    },
  });
})();
