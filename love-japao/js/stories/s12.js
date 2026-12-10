/* Love Cupido · stories · s12 · 「第二章 · 心に残った瞬間」 (auto, 5 s, 和 edition: the starburst became a gold 円相
   with a soft disc and gold-leaf flecks; prints from d.gallery with mincho titles and Klee One notes)
   The chapter card is already the photo-deck scene of s13: the photos are dealt across the table, gathered
   into one deck over a starburst, and the chapter block sits where s13 will put its arrows. s13 takes over
   with no wipe ('hold'), so the head, star, deck and photo order here must stay identical to s13.
   Motion (reference-measured, t = 0 = start of the circle wipe):
     84 ms scene settles 1.041 -> 1 · 63-700 ms six prints dealt on springs onto the table at .74 ·
     250 ms head rises · 1204 ms star pops (back-out 510 ms) and turns one point per 3.85 s ·
     1402 + 100n ms each print lifts and lands on the deck (550 ms) · 1500 / 1602 / 1950 ms chapter kicker,
     title words, lede · 2454 ms deck thump (1.035). */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';

  /* ---------- copy (ja) ---------- */
  const COPY = {
    kicker: (n) => `写真 · ${n}枚`,
    title: '何度でも\n見返したい写真',
    chapter: '第二章',
    chapterSub: 'ふたりのアルバム',
    chapterTitle: '心に残った瞬間',
    lede: 'スマホを開くたび、何度でも笑顔になれる六枚。',
    ledeN: (n) => (n === 1 ? 'スマホを開くたび、何度でも笑顔になれる一枚。' : `スマホを開くたび、何度でも笑顔になれる${n <= 99 ? kan(n) : n}枚。`),
  };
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
  /* resting slot of a print rel places away from the current one (rel > 0 waits on the right, < 0 already seen,
     on the left); px measured at 390 wide -> deck units (cu) */
  const PX = 1 / 3.9;
  const HALO = '#C9A24A';                           // colour of photo 1 (= SCHEMES[0][1] in s13.js)
  function slot(rel) {
    if (rel === 0) return { x: 0, y: 0, r: 0, s: 1, z: 100, o: 1, sh: 0 };
    const side = rel > 0 ? 1 : -1, a = Math.abs(rel), d = Math.min(a, 3.6);
    return { x: side * 23.1 * PX * d, y: 4.3 * PX * d, r: side * 3.6 * d, s: 1 - 0.05 * d, z: 100 - 10 * Math.min(Math.ceil(a), 4),
      o: a <= 3 ? 1 : Math.max(0, 4 - a), sh: d <= 1 ? 0.2 * d : Math.min(0.32, 0.2 + 0.12 * (d - 1)) };
  }
  const tf = (x, y, r, s) => `translate(calc(var(--cu) * ${x.toFixed(3)}), calc(var(--cu) * ${y.toFixed(3)})) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;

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
    title: '第二章 · 心に残った瞬間',
    duration: 5000,
    html(d) {
      const P = deckOf(d), cards = [];
      for (let i = 0; i < 6; i++) {                     // deal order: deepest first, the top print (No. 1) last
        const k = 5 - i, p = dealPose(i, 0);
        if (!P.length) break;
        if (d && d.custom && k >= P.length) continue;   // buyer config with fewer than six photos: only those are dealt
        cards.push(cardHTML(P[k % P.length], k).replace('class="dk-card', `style="transform:${tf(p.x, p.y, p.r, p.s)};z-index:${10 + i}" class="dk-card`));
      }
      const no = (d && d.chapterNo && d.chapterNo.s12) || 2;
      const chapter = `第${kan(no)}章`;
      const lede = d && d.custom ? COPY.ledeN(P.length) : COPY.lede;
      return `
      <div class="s12-scene">
        <i class="wa-washi wa-washi--light" aria-hidden="true"></i>
        <header class="s12-head">
          <p class="k-kicker s12-kick">${esc(COPY.kicker(P.length))}</p>
          <h2 class="k-title k-title--s s12-title" aria-label="${esc(COPY.title.replace('\n', ''))}">${esc(COPY.title).replace('\n', '<br>')}</h2>
        </header>
        <p class="wa-chapter wa-tate-in s12-chap" style="--d:420ms;--k-dur:1200ms"><span class="wa-chapter__n">${chapter}</span></p>
        <div class="s12-deck" aria-hidden="true">
          <div class="s12-starw"><div class="s12-star">${ensoLayer('pa', HALO)}</div></div>
          <div class="s12-cards">${cards.join('')}</div>
        </div>
        <div class="s12-foot">
          <h3 class="s12-ft" aria-label="${esc(chapter + ' ' + COPY.chapterTitle)}">${LCKit.wordsHTML(COPY.chapterTitle)}</h3>
          ${LCKit.fude({ seed: 9, cls: 's12-fude', d: '2150ms', color: 'var(--wa-kin)' })}
          <p class="s12-fb">${window.LCKit && LCKit.jaWrap ? LCKit.jaWrap(lede) : esc(lede)}</p>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const cards = Array.from(el.querySelectorAll('.dk-card'));
      const shades = cards.map((c) => c.querySelector('.dk-shade'));
      const deal = cards.map((c) => 5 - +c.dataset.k);   // deal index of each print on the table (deck card k = deal 5 - k)
      const ease = LCKit.bezier(0.65, 0, 0.35, 1);
      const lerp = (a, b, p) => a + (b - a) * p;
      const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
      const END = GATHER0 + GATHER_STEP * 5 + GATHER_DUR + 20;
      // sound: each print lands on the table, the ensō is brushed in, the prints stack, the deck thumps
      if (!ctx.reduced) {
        deal.forEach((i) => ctx.later(() => ctx.sfx('photo', { gain: 0.5 + 0.04 * i }), DEAL[i][0] + 110));
        ctx.later(() => ctx.sfx('shimmer', { gain: 0.7 }), 1204);
        deal.forEach((i) => ctx.later(() => ctx.sfx('deal', { gain: 0.32 }), GATHER0 + GATHER_STEP * i + 380));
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
          const i = deal[j], q = pose(i, t), c = cards[j];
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
