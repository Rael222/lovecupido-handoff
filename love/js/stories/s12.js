/* Love Cupido · stories · s12 · Capítulo 02 "Nosso álbum" (auto, 5 s)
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

  /* ---------- copy (Bia para o Léo) ---------- */
  const COPY = {
    kicker: '9 fotos',
    title: 'Fotos que\nninguém apaga',
    chapter: 'Capítulo 02',
    chapterTitle: 'Nosso álbum',
    lede: 'Nove fotos que a gente abre no celular só pra sorrir de novo.',
  };
  /* the deck (same order and text in s13.js): photo, focus, title, handwritten note, date */
  const PHOTOS = [
    { f: 'p19-selfie.webp', pos: '45% 38%', d: '2025-10-11', t: 'Rumo a Morro', n: 'o vento bagunçou tudo, menos a gente',
      alt: 'Selfie da Bia no convés da lancha, rindo com o vento no cabelo enquanto Léo beija a testa dela' },
    { f: 'p05-rio-vermelho.webp', pos: '55% 40%', d: '2023-05-06', t: 'Ladeira do Rio Vermelho', n: 'você reclamando da subida, sem soltar a minha mão',
      alt: 'Bia puxa Léo pela mão numa rua de casinhas coloridas e murais, olhando para trás e rindo' },
    { f: 'p07-piquenique.webp', pos: '60% 45%', d: '2023-08-19', t: 'Piquenique sem celular', n: 'ficou na bolsa e ninguém sentiu falta',
      alt: 'Léo deitado no colo da Bia numa toalha xadrez enquanto ela lhe dá um morango, embaixo de uma árvore' },
    { f: 'p10-mirante.webp', pos: '45% 50%', d: '2024-07-21', t: 'Lá de cima do Pai Inácio', n: 'o pôr do sol lá embaixo e eu só olhando pra você',
      alt: 'Bia e Léo sentados no alto do morro, rindo um para o outro, com os paredões da Chapada ao pôr do sol' },
    { f: 'p11-mudanca.webp', pos: '50% 40%', d: '2024-10-05', t: 'A cópia da chave', n: 'pizza no chão do apê novo e uma chave só minha',
      alt: 'Bia ergue uma chave sorrindo, sentada no chão com Léo entre caixas de mudança e uma caixa de pizza' },
    { f: 'p13-pacoca.webp', pos: '50% 40%', d: '2024-11-23', t: 'Chegou a Paçoca!', n: 'ela te escolheu primeiro. eu deixei',
      alt: 'Bia e Léo sentados no chão da sala com uma cachorrinha caramelo de coleira vermelha lambendo o queixo dele' },
    { f: 'p14-itacare.webp', pos: '50% 30%', d: '2025-01-18', t: 'Itacaré', n: 'mar verdinho e você fugindo da água gelada',
      alt: 'Bia e Léo saindo do mar de mãos dadas, rindo, numa praia cercada de mata' },
    { f: 'p16-chuva-janela.webp', pos: '55% 40%', d: '2025-05-17', t: 'Coração no vidro', n: '',
      alt: 'Bia desenha um coração no vidro embaçado pela chuva enquanto Léo a abraça por trás' },
    { f: 'p15-domingo-sofa.webp', pos: '60% 35%', d: '2025-02-02', t: 'Domingo de sofá', n: 'o melhor plano é plano nenhum',
      alt: 'Bia deitada no peito do Léo sob uma manta de tricô no sofá, com a cachorrinha caramelo dormindo aos pés' },
  ];
  if (!(window.LCStoriesData && window.LCStoriesData.custom)) PHOTOS.slice(0, 6).forEach((p) => { const i = new Image(); i.decoding = 'async'; i.src = PH + p.f; });
  const UMA = ['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove'];

  /* ---------- shared deck drawing (identical in s13.js) ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = (n) => String(n).padStart(2, '0');
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6s-7.4-4.5-9.5-9C1 8.2 3.1 4.4 6.8 4.4c2.1 0 3.6 1.2 5.2 3.1 1.6-1.9 3.1-3.1 5.2-3.1 3.7 0 5.8 3.8 4.3 7.2-2.1 4.5-9.5 9-9.5 9z"/></svg>';
  const starPts = (() => { const n = 14, out = []; for (let j = 0; j < n * 2; j++) { const a = j * Math.PI / n - Math.PI / 2, r = j % 2 ? 36.5 : 50; out.push((r * Math.cos(a)).toFixed(2) + ',' + (r * Math.sin(a)).toFixed(2)); } return out.join(' '); })();
  const imprint = (s) => { const p = String(s || '').split('-'); return p.length === 3 ? '’' + p[0].slice(2) + ' ' + p[1] + ' ' + p[2] : ''; };
  const tfs = (t) => Math.min(6.2, 64 / (Math.max(1, t.length) * 0.56)).toFixed(2);
  /* the deck: Bia & Léo's nine prints (example) or the customer's moments (d.moments, 1 to 9, same keys) */
  const deckOf = (d) => (d && d.custom && Array.isArray(d.moments) && d.moments.length
    ? d.moments.slice(0, 9).map((m) => ({ src: m.src, pos: m.focus || '50% 50%', d: m.date, t: m.title || '', n: m.note || '', alt: m.alt || m.title || '' }))
    : PHOTOS);
  const nfs = (n) => (n.length <= 30 ? 5.9 : 4.85);
  function cardHTML(p, k) {
    return `<div class="dk-card sc-${(k % 6) + 1}" data-k="${k}">
      <div class="dk-paper">
        <span class="dk-photo"><img src="${esc(p.src || PH + p.f)}" alt="${esc(p.alt)}" style="object-position:${esc(p.pos)}" draggable="false">
          <span class="dk-stamp" aria-label="Foto ${k + 1}">${HEART}${pad(k + 1)}</span><span class="dk-date" aria-hidden="true">${imprint(p.d)}</span></span>
        <span class="dk-words"><span class="dk-t" style="--tfs:${tfs(p.t)}">${esc(p.t)}</span>${p.n ? `<span class="dk-n" style="--nfs:${nfs(p.n)}">${esc(p.n)}</span>` : ''}</span>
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
    title: 'Capítulo 2 · Nosso álbum',
    duration: 5000,
    html(d) {
      const deck = deckOf(d), n = deck.length;
      const cards = [];
      for (let i = 0; i < 6; i++) {                     // deal order: deepest first, the top print (Nº 1) last
        const k = 5 - i, p = dealPose(i, 0);
        if (k >= n) continue;                           // fewer than six moments: only those are dealt
        cards.push(cardHTML(deck[k], k).replace('class="dk-card', `style="transform:${tf(p.x, p.y, p.r, p.s)};z-index:${10 + i}" class="dk-card`));
      }
      const no = (d && d.chapterNo && d.chapterNo.s12) || 2;
      const chapter = `Capítulo ${String(no).padStart(2, '0')}`;
      const custom = deck !== PHOTOS;
      const kicker = custom ? (n === 1 ? '1 foto' : `${n} fotos`) : COPY.kicker;
      const lede = custom ? (n === 1 ? 'A foto que a gente abre no celular só pra sorrir de novo.' : `${UMA[n] || n} fotos que a gente abre no celular só pra sorrir de novo.`) : COPY.lede;
      return `
      <div class="s12-scene">
        <header class="s12-head">
          <p class="k-kicker s12-kick">${esc(kicker)}</p>
          <h2 class="k-title k-title--s s12-title">${esc(COPY.title).replace('\n', '<br>')}</h2>
        </header>
        <div class="s12-deck" aria-hidden="true">
          <div class="s12-starw sc-1"><svg class="s12-star" viewBox="-50 -50 100 100"><polygon points="${starPts}" style="fill:var(--st-acc)"/></svg></div>
          <div class="s12-cards">${cards.join('')}</div>
        </div>
        <div class="s12-foot">
          <p class="s12-fk">${esc(chapter)}</p>
          <h3 class="s12-ft" aria-label="${esc(COPY.chapterTitle)}">${LCKit.wordsHTML(COPY.chapterTitle)}</h3>
          <p class="s12-fb">${esc(lede)}</p>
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
      // sound: each print lands on the table, the star flashes like a shutter, the prints stack, the deck thumps
      if (!ctx.reduced) {
        deal.forEach((i) => ctx.later(() => ctx.sfx('photo', { gain: 0.5 + 0.04 * i }), DEAL[i][0] + 110));
        ctx.later(() => ctx.sfx('shutter', { gain: 0.8 }), 1204);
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
