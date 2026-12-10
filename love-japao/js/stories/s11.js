/* Love Cupido · stories · s11 「ふたりの道のり」 (vertical pager, one scene per screen; 和 edition: 紅白 screens,
   washi paper, mincho dates, Klee One polaroid notes, sakura petals on the cover)
   Uma rolagem com encaixe (scroll-snap) e oito telas cheias: capa com o monte de fotos que cai na mesa,
   seis cenas da jornada (ano fantasma ao fundo, data grande, polaroide que cai e assenta, título embaixo)
   e o fechamento (contagem de dias, régua do tempo com as seis cenas e "hoje", botão para seguir).
   Cada tela revela uma vez quando passa de 50 % na vista (IntersectionObserver); voltar para cima mostra
   o estado final. Tocar na polaroide abre a foto grande. Tela travada: só segue pelo botão ou pelo ">>".
   Tempo (ms): capa a partir do início da onda (kicker 150, palavras 100 +48, frase 320, fotos 380 / 510 /
   640 / 770, dica 1700); cenas a partir da revelação T0 (ano 0, kicker 50, data 120, polaroide 190, selo 250,
   título 450 +60); fechamento (número 150 e conta 200-1700, régua 480, anos 800, pontos 850 +120, hoje 1400,
   título 480 +65, botão 900). */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PHOTOS = new URL('../../assets/stories/photos/', SRC).href;

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    aria: 'ふたりの道のり。スクロールして、場面をひとつずつ見てね',
    cover: {
      kicker: '六つの場面',
      title: 'ひとコマずつ、\nふり返ろう', titleAria: 'ひとコマずつ、ふり返ろう',
      lede: '出会った夜から今日まで、場面ごとに。',
      hint: '上にスワイプ',
    },
    sceneKicker: (i, n) => `場面 ${kan(i)}`,
    sceneOf: (i, n) => `${i} / ${n}`,
    gap: (m) => (m >= 12 ? `${Math.floor(m / 12)}年${m % 12 ? (m % 12) + 'か月' : ''}後` : `${m}か月後`),
    open: '写真を大きく見る',
    end: {
      kicker: (d) => `今日 · ${d}`,
      unitBig: '日',
      unit: 'はじめての「こんばんは」から',
      title: 'ふたりの物語は、\nまだ始まったばかり。', titleAria: 'ふたりの物語は、まだ始まったばかり。',
      now: '今日',
      pill: 'つぎへ',
    },
    photo: '写真',
    close: '写真を閉じる',
  };
  /* the six scenes (same photos and order as the chapter film strip, s10). Title comes from d.timeline when a
     timeline entry has the same date; the handwritten polaroid note is ours (short enough for two lines). */
  const MOMENTS = [
    { date: '2023-03-14', title: 'はじめての「こんばんは」', file: 'p02-festa-primeiro-oi.webp', focus: '50% 24%',
      note: 'スニーカーにレモンサワー。「ごめんね」が5回。',
      alt: '誕生日会のテラスで、額に手をあてて照れるはるとと、濡れたスニーカーに笑うゆい' },
    { date: '2023-06-12', title: '告白', file: 'p06-pedido-pizza.webp', focus: '50% 35%',
      note: '粉だらけの鼻で「付き合ってください」。',
      alt: 'キッチンでピザ生地をのばすふたり。はるとがゆいの頬に粉をつけて、ふたりで笑う' },
    { date: '2024-03-14', title: '一年目の記念日', file: 'p08-um-ano.webp', focus: '50% 42%',
      note: 'グラスがふたつと、バラが一輪。',
      alt: 'キャンドルの灯るレストランで、ワインで乾杯するふたり' },
    { date: '2024-07-20', title: 'はじめてのふたり旅', file: 'p09-cachoeira.webp', focus: '50% 55%',
      note: '冷たい滝つぼ。わたしの悲鳴と、あなたの笑い声。',
      alt: '滝つぼの水の中で、はるとの腕にしがみつくゆい' },
    { date: '2025-12-31', title: '富士山の見える年越し', file: 'p20-reveillon.webp', focus: '50% 42%',
      note: '夜空に花火。来年も、そのまた先も。',
      alt: '花火の上がる夜、白い服で額をよせあうふたり' },
    { date: '2026-03-14', title: '三年目', file: 'p01-retrato.webp', focus: '50% 42%',
      note: 'いまでも、あなたの肩がわたしの特等席。',
      alt: '夕暮れのベランダで、頬をよせて笑うふたり' },
  ];
  /* titles from the couple's timeline (data.js) win over ours when the date matches */
  function withData(d) {
    const tl = (d && d.timeline) || [];
    // buyer config: the couple's own timeline (1 to 8 scenes, already sorted), with their photos
    if (d && d.custom && tl.length) {
      return tl.map((t) => ({ date: t.date, title: t.title || '', note: t.text || '', src: t.src, focus: t.focus || '50% 50%', alt: t.alt || t.title || '' }));
    }
    return MOMENTS.map((mo) => { const t = tl.find((x) => x.date === mo.date); return Object.assign({ src: PHOTOS + mo.file }, mo, t && t.title ? { title: t.title } : {}); });
  }
  /* cover pile (bottom to top, the top one is the first scene): fewer than 4 scenes, fewer photos */
  function deckOf(list) {
    const n = list.length;
    if (n >= 6) return DECK.map((k) => ({ k, mo: list[k.m] }));
    const picks = n >= 4 ? [n - 1, Math.round((n - 1) * 2 / 3), Math.round((n - 1) / 3), 0] : Array.from({ length: n }, (_, j) => n - 1 - j);
    const base = DECK.slice(DECK.length - picks.length);
    return base.map((k, j) => ({ k, mo: list[picks[j]] }));
  }
  const KAN10 = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const tsu = (n) => (n >= 1 && n <= 9 ? `${KAN10[n]}つの` : `${n}の`);
  let SCENES = MOMENTS;
  /* o monte da capa: de baixo para cima (a de cima é o primeiro oi). x / y em fs a partir do centro, giro final */
  const DECK = [
    { m: 5, x: 2.5, y: -0.35, r: 5 },
    { m: 3, x: -2.8, y: -6.25, r: -3 },
    { m: 1, x: 9.1, y: -3.95, r: 8 },
    { m: 0, x: -9.5, y: 0.2, r: -8 },
  ];

  const kan = (n) => (LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n));
  const jDate = (dt) => `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`;
  const DAY = 864e5;
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const parse = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmtInt = (n) => (LCKit.fmt ? LCKit.fmt(n, 0) : String(n));

  function sceneHTML(mo, i, n) {
    const dt = parse(mo.date);
    const red = i % 2 === 0;
    const prev = i ? parse(SCENES[i - 1].date) : null;
    const gapDays = prev ? Math.round((dt - prev) / DAY) : -1;
    const gap = prev ? Math.max(1, Math.round((dt - prev) / DAY / 30.44)) : 0;
    const gapText = gapDays < 0 ? '' : gapDays === 0 ? '同じ日' : gapDays < 28 ? `${gapDays}日後` : COPY.gap(gap);
    const tilt = red ? 2.2 : -2.2;
    const long = Array.from(mo.title).length > 9;
    return `
    <div class="s11-p s11-scene ${red ? 's11-p--red' : 's11-p--cream'}" role="group" aria-label="${esc(COPY.sceneKicker(i + 1, n) + '：' + mo.title)}">
      <i class="wa-washi" aria-hidden="true"></i>
      <p class="s11-ghost" aria-hidden="true">${dt.getFullYear()}</p>
      <div class="s11-mhead">
        <div class="s11-krow">
          <p class="k-kicker s11-r s11-r--kick">${esc(COPY.sceneKicker(i + 1, n))}<span class="s11-of">${esc(COPY.sceneOf(i + 1, n))}</span></p>
          ${gapText ? `<p class="s11-chip s11-r s11-r--chip">${esc(gapText)}</p>` : ''}
        </div>
        <p class="s11-date s11-r s11-r--date" aria-label="${esc(jDate(dt))}"><b>${dt.getMonth() + 1}</b><small>月</small><b>${dt.getDate()}</b><small>日</small><span>${dt.getFullYear()}</span></p>
      </div>
      <div class="s11-stage">
        <button class="s11-pol wa-tap" type="button" style="--tilt:${tilt}deg" data-i="${i}" aria-label="${esc(COPY.open + '：' + mo.title)}">
          <span class="s11-pol__ph"><img src="${esc(mo.src)}" alt="${esc(mo.alt)}" decoding="async" draggable="false" style="object-position:${esc(mo.focus)}"></span>
          <span class="s11-pol__note">${LCKit.phrases ? LCKit.phrases(mo.note).map(esc).join('<wbr>') : esc(mo.note)}</span>
        </button>
      </div>
      <h3 class="s11-ttl s11-words${long ? ' is-long' : ''}" aria-label="${esc(mo.title)}">${LCKit.wordsHTML(mo.title)}</h3>
    </div>`;
  }

  function endHTML(d) {
    const now = d.n.now, days = d.n.days;
    const t0 = Math.min(parse(SCENES[0].date).getTime(), now.getTime()), tn = now.getTime();
    const unit = d.custom ? 'はじめての日から' : COPY.end.unit;
    const X0 = 10.6, X1 = 87.7;
    const x = (t) => X0 + (Math.min(tn, Math.max(t0, t)) - t0) / Math.max(1, tn - t0) * (X1 - X0);
    let lastX = -99, lifted = false;
    const pts = SCENES.map((mo, i) => {
      const px = x(parse(mo.date).getTime());
      lifted = px - lastX < 5 ? !lifted : false; lastX = px;
      return `<span class="s11-pt${lifted ? ' is-up' : ''}" style="--x:${px.toFixed(2)};--d:${850 + i * 120}ms"><b>${kan(i + 1)}</b><i></i></span>`;
    }).join('');
    const yrs = [];
    for (let y = new Date(t0).getFullYear() + 1; y <= now.getFullYear(); y++) {
      const tx = new Date(y, 0, 1).getTime();
      if (tx > t0 && tx < tn) yrs.push(`<span class="s11-yr" style="--x:${x(tx).toFixed(2)};--d:${800 + yrs.length * 50}ms">${y}</span>`);
    }
    const today = jDate(now);
    return `
    <div class="s11-p s11-end s11-p--red" role="group" aria-label="${esc(COPY.end.kicker(today))}">
      <i class="wa-washi" aria-hidden="true"></i>
      <div class="s11-ehead">
        <p class="k-kicker k-kicker--ink">${esc(COPY.end.kicker(today))}</p>
        <div class="s11-stat s11-r s11-r--stat">
          <p class="s11-num" aria-label="${esc(unit + ' ' + fmtInt(days) + COPY.end.unitBig)}"><span class="s11-num__v" aria-hidden="true">${fmtInt(days)}</span><span class="s11-num__u" aria-hidden="true">${esc(COPY.end.unitBig)}</span></p>
          <p class="s11-unit" aria-hidden="true">${esc(unit)}</p>
        </div>
      </div>
      <div class="s11-ruler" aria-hidden="true">
        <i class="s11-line"></i>${yrs.join('')}${pts}
        <span class="s11-now" style="--x:${X1}"><i></i><b>${esc(COPY.end.now)}</b></span>
      </div>
      <div class="s11-efoot">
        <h3 class="s11-etitle s11-words" aria-label="${esc(COPY.end.titleAria)}">${LCKit.wordsHTML(COPY.end.title)}</h3>
        <button class="k-pill k-pill--inline s11-pill s11-r s11-r--pill" type="button">${esc(COPY.end.pill)}</button>
      </div>
    </div>`;
  }

  function coverHTML(custom) {
    const c = COPY.cover;
    const n = SCENES.length;
    const kicker = custom ? `${tsu(n)}場面` : c.kicker;
    const lede = !custom ? c.lede : n === 1 ? 'はじまりの章を、ひとコマで。' : '出会った日から今日まで、場面ごとに。';
    const deck = deckOf(SCENES).map(({ k, mo }, j) => {
      return `<div class="s11-dk${j % 2 ? ' is-ink' : ''}" style="--x:${k.x};--y:${k.y};--r:${k.r}deg;--d:${380 + j * 130}ms">
          <span class="s11-pr"><img src="${esc(mo.src)}" alt="" decoding="async" draggable="false" style="object-position:${esc(mo.focus)}"></span>
        </div>`;
    }).join('');
    return `
    <div class="s11-p s11-cover" role="group" aria-label="${esc(c.titleAria)}">
      <i class="wa-washi" aria-hidden="true"></i>
      ${LCKit.petalsHTML({ count: 9, seed: 11, size: [0.85, 1.35], dur: [11, 17], opacity: [0.55, 0.85], cls: 's11-petals', z: 1 })}
      <div class="k-head-block s11-head">
        <p class="k-kicker k-up" style="--d:150ms;--k-dy:1.9cqw">${esc(kicker)}</p>
        <h2 class="k-title k-words" style="--wd:100ms;--ws:48ms;--k-wdur:750ms" aria-label="${esc(c.titleAria)}">${LCKit.wordsHTML(c.title)}</h2>
        <p class="k-lede k-lede--soft k-up" style="--d:320ms;--k-dy:2.5cqw">${esc(lede)}</p>
      </div>
      <div class="s11-deck" aria-hidden="true">${deck}</div>
      <button class="k-hint k-hint--strong k-swipe s11-hint wa-tap" type="button">${esc(c.hint)}</button>
    </div>`;
  }

  LCStories.define('s11', {
    title: 'ふたりの道のり',
    html(d) {
      SCENES = withData(d);
      const n = SCENES.length;
      return `
      <div class="k-scene tone-cream s11">
        <div class="s11-sc" data-nonav tabindex="0" aria-label="${esc(COPY.aria)}">
          ${coverHTML(!!(d && d.custom))}
          ${SCENES.map((mo, i) => sceneHTML(mo, i, n)).join('')}
          ${endHTML(d)}
        </div>
        <div class="s11-lb" data-nonav role="dialog" aria-modal="true" aria-hidden="true" aria-label="${esc(COPY.photo)}">
          <figure class="s11-lb__fig"><img class="s11-lb__img" alt="" draggable="false"><figcaption class="s11-lb__cap"></figcaption></figure>
          <button class="s11-lb__x" type="button" aria-label="${esc(COPY.close)}"></button>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      SCENES = withData(ctx.d);
      const sc = el.querySelector('.s11-sc');
      const panels = Array.from(el.querySelectorAll('.s11-p'));
      const end = el.querySelector('.s11-end');
      const lb = el.querySelector('.s11-lb');
      const lbImg = lb.querySelector('.s11-lb__img'), lbCap = lb.querySelector('.s11-lb__cap'), lbX = lb.querySelector('.s11-lb__x');
      const days = ctx.d.n.days;
      const smooth = ctx.reduced ? 'auto' : 'smooth';
      let opener = null;

      /* revelação única de cada tela */
      function reveal(p, instant) {
        if (p.classList.contains('is-on')) return;
        p.classList.add('is-on');
        if (instant) { p.classList.add('is-static'); return; }
        if (p === end) {
          const v = end.querySelector('.s11-num__v');
          LCKit.countUp(ctx, v, { to: days, dur: 1500, delay: 200, ease: LCKit.ease.out, onDone: () => {
            ctx.sfx('chime');
            // payoff: one quiet gold hanabi behind the day count as it lands (not under reduced motion)
            if (!ctx.reduced && LCKit.hanabiHTML && !end.querySelector('.wa-hanabi')) {
              end.insertAdjacentHTML('beforeend', LCKit.hanabiHTML({ x: '64%', y: 'calc(var(--s11-top) + 15cqw)', size: '62cqw', color: '#F2D58A', color2: '#F1BCC6', count: 24, d: '0ms', seed: 23, cls: 's11-hanabi' }));
              ctx.later(() => { const h = end.querySelector('.s11-hanabi'); if (h) h.remove(); }, 2400);
            }
          } });
        } else if (!ctx.reduced) {
          ctx.later(() => ctx.sfx('photo', { gain: 0.8 }), 300);                 // the polaroid drops and settles
          ctx.later(() => ctx.sfx('stamp', { gain: 0.45, rate: 1.15 }), 390);   // the little date seal
        }
      }
      // cover: the pile of photos falls on the table (380 / 510 / 640 / 770 ms)
      if (!ctx.reduced) [380, 510, 640, 770].forEach((ms, i) => ctx.later(() => ctx.sfx('photo', { gain: 0.55 + 0.05 * i }), ms + 120));
      let io = null;
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver((ents) => {
          ents.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.5) { reveal(e.target); io.unobserve(e.target); } });
        }, { root: sc, threshold: [0.5] });
        panels.slice(1).forEach((p) => io.observe(p));
      } else panels.slice(1).forEach((p) => reveal(p, true));

      /* voltando da tela seguinte: abre no fechamento, com as cenas já reveladas */
      if (ctx.dir < 0) {
        panels.slice(1, -1).forEach((p) => { reveal(p, true); if (io) io.unobserve(p); });
        const jump = () => { sc.scrollTop = end.offsetTop; };
        jump(); requestAnimationFrame(jump);
      }

      const goPanel = (k) => { k = Math.max(0, Math.min(panels.length - 1, k)); sc.scrollTo({ top: panels[k].offsetTop, behavior: smooth }); };
      const curPanel = () => Math.round(sc.scrollTop / Math.max(1, sc.clientHeight));

      /* a página em volta (desktop / celular deitado) acompanha a cor da tela atual */
      const bg0 = ctx.def && ctx.def.bg;
      let bgK = 0;
      const syncBg = () => {
        const k = Math.max(0, Math.min(panels.length - 1, curPanel()));
        if (k === bgK || !ctx.current) return;
        bgK = k;
        const c = getComputedStyle(panels[k]).backgroundColor;
        if (c) ctx.setBg(c);
      };
      sc.addEventListener('scroll', syncBg, { passive: true });
      ctx.on('leave', () => { if (bg0 && ctx.def) ctx.def.bg = bg0; });

      el.querySelector('.s11-hint').addEventListener('click', () => goPanel(1));
      el.querySelector('.s11-pill').addEventListener('click', () => ctx.done());

      /* foto grande */
      function openLb(btn) {
        const mo = SCENES[+btn.dataset.i];
        if (!mo) return;
        opener = btn;
        lbImg.src = mo.src; lbImg.alt = mo.alt; lbCap.textContent = mo.note;
        lb.setAttribute('aria-hidden', 'false'); lb.classList.add('is-open');
        ctx.sfx('photo', { gain: 0.7, rate: 1.1 });
        try { lbX.focus({ preventScroll: true }); } catch (e) { /* nada */ }
      }
      function closeLb() {
        if (!lb.classList.contains('is-open')) return;
        lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
        if (opener) { try { opener.focus({ preventScroll: true }); } catch (e) { /* nada */ } }
        opener = null;
      }
      sc.addEventListener('click', (e) => { const b = e.target.closest('.s11-pol'); if (b) openLb(b); });
      lb.addEventListener('click', closeLb);

      /* toque na esquerda da capa volta uma tela (o resto da rolagem não navega) */
      let tap = null;
      sc.addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; });
      sc.addEventListener('pointerup', (e) => {
        const g = tap; tap = null;
        if (!g || e.target.closest('button')) return;
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10 || performance.now() - g.t > 300) return;
        const r = sc.getBoundingClientRect();
        if ((g.x - r.left) / r.width < 0.3 && sc.scrollTop < sc.clientHeight * 0.5) ctx.prev();
      });

      /* teclado: setas / PageUp / PageDown trocam de tela; Esc fecha a foto antes de fechar o player */
      const onKey = (e) => {
        if (!ctx.current) return;
        if (lb.classList.contains('is-open')) {
          if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); closeLb(); }
          return;
        }
        const k = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
        if (k) { e.preventDefault(); goPanel(curPanel() + k); }
        else if (e.key === 'Home') { e.preventDefault(); goPanel(0); }
        else if (e.key === 'End') { e.preventDefault(); goPanel(panels.length - 1); }
      };
      window.addEventListener('keydown', onKey, true);
      ctx.on('leave', () => { window.removeEventListener('keydown', onKey, true); if (io) io.disconnect(); });
    },
  });
})();
