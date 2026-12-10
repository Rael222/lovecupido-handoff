/* Love Cupido · stories · s11 "A nossa jornada" (paginador vertical, uma cena por tela)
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

  /* ------------------------------------------------------------------ copy (pt-BR, nossa) */
  const COPY = {
    aria: 'A nossa jornada, role para ver cada cena',
    cover: {
      kicker: '6 cenas',
      title: 'Quadro a\nquadro', titleAria: 'Quadro a quadro',
      lede: 'Do primeiro oi até hoje, cena por cena.',
      hint: 'Arraste para cima',
    },
    sceneKicker: (i, n) => `Cena ${pad(i)} de ${pad(n)}`,
    gap: (m) => `+${m} ${m === 1 ? 'mês' : 'meses'} depois`,
    open: 'Ver a foto maior',
    end: {
      kicker: (d) => `Hoje · ${d}`,
      unit: 'dias desde o primeiro oi',
      title: 'E a gente\nmal começou.', titleAria: 'E a gente mal começou.',
      now: 'Hoje',
      pill: 'Seguir a história',
    },
    close: 'Fechar a foto',
  };
  /* as seis cenas (mesmas fotos e ordem da tira do capítulo, s10) */
  const MOMENTS = [
    { date: '2023-03-14', title: 'O primeiro oi', file: 'p02-festa-primeiro-oi.webp', focus: '50% 24%',
      note: 'Guaraná no meu tênis e você vermelho de vergonha.',
      alt: 'Na festa da Carol, Léo com a mão na testa, sem graça, e Bia rindo do tênis molhado de guaraná' },
    { date: '2023-06-12', title: 'O pedido no meio da pizza', file: 'p06-pedido-pizza.webp', focus: '50% 35%',
      note: 'Farinha no nariz e um “vamos namorar?” sem anel nenhum.',
      alt: 'Bia e Léo abrindo massa de pizza na cozinha, ele sujando o rosto dela de farinha, os dois rindo' },
    { date: '2024-03-14', title: 'Um ano de nós', file: 'p08-um-ano.webp', focus: '50% 42%',
      note: 'Duas taças, uma rosa e a sua mão sem largar a minha.',
      alt: 'Bia e Léo brindando com vinho à luz de velas numa cantina de paredes de tijolo' },
    { date: '2024-07-20', title: 'A primeira viagem', file: 'p09-cachoeira.webp', focus: '50% 55%',
      note: 'Chapada: água gelada, meu grito e você rindo.',
      alt: 'Bia e Léo dentro do poço ao pé de uma cachoeira na Chapada Diamantina, ela agarrada ao braço dele' },
    { date: '2025-12-31', title: 'Virada no Rio', file: 'p20-reveillon.webp', focus: '50% 42%',
      note: 'De branco, descalços, prometendo o ano inteiro.',
      alt: 'Bia e Léo de branco na areia de Copacabana, testa com testa, com fogos sobre o mar' },
    { date: '2026-03-14', title: 'Três anos, e contando', file: 'p01-retrato.webp', focus: '50% 42%',
      note: 'Ainda escolho esse cantinho do seu ombro.',
      alt: 'Bia e Léo de rosto colado, sorrindo no fim de tarde, na varanda de casa' },
  ];
  /* o monte da capa: de baixo para cima (a de cima é o primeiro oi). x / y em fs a partir do centro, giro final */
  const DECK = [
    { m: 5, x: 2.5, y: -0.35, r: 5 },
    { m: 3, x: -2.8, y: -6.25, r: -3 },
    { m: 1, x: 9.1, y: -3.95, r: 8 },
    { m: 0, x: -9.5, y: 0.2, r: -8 },
  ];

  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const DAY = 864e5;
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmtInt = (n) => (LCKit.fmt ? LCKit.fmt(n, 0) : String(n));
  const UMA = ['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];

  /* as cenas: o exemplo usa as seis escritas acima; presente de cliente usa a linha do tempo (1 a 8, já ordenada) */
  function momentsOf(d) {
    if (d && d.custom && Array.isArray(d.timeline) && d.timeline.length) {
      return d.timeline.map((t) => ({ date: t.date, title: t.title || '', note: t.text || '', src: t.src, focus: t.focus || '50% 50%', alt: t.alt || t.title || '' }));
    }
    return MOMENTS.map((m) => Object.assign({ src: PHOTOS + m.file }, m));
  }
  /* o monte da capa (de baixo para cima, a de cima é a primeira cena): com menos de 4 cenas, menos fotos */
  function deckOf(list) {
    const n = list.length;
    if (n >= 6) return DECK.map((k) => ({ k, mo: list[k.m] }));
    const picks = n >= 4 ? [n - 1, Math.round((n - 1) * 2 / 3), Math.round((n - 1) / 3), 0] : Array.from({ length: n }, (_, j) => n - 1 - j);
    const base = DECK.slice(DECK.length - picks.length);
    return base.map((k, j) => ({ k, mo: list[picks[j]] }));
  }

  function sceneHTML(mo, i, n, list) {
    const dt = parse(mo.date);
    const red = i % 2 === 0;
    const prev = i ? parse(list[i - 1].date) : null;
    const gapDays = prev ? Math.round((dt - prev) / DAY) : -1;
    const gap = prev ? Math.max(1, Math.round((dt - prev) / DAY / 30.44)) : 0;
    const gapText = gapDays < 0 ? '' : gapDays === 0 ? 'No mesmo dia' : gapDays < 28 ? `+${gapDays} ${gapDays === 1 ? 'dia' : 'dias'} depois` : COPY.gap(gap);
    const tilt = red ? 2.4 : -2.4;
    return `
    <div class="s11-p s11-scene ${red ? 's11-p--red' : 's11-p--cream'}" role="group" aria-label="${esc(COPY.sceneKicker(i + 1, n) + ': ' + mo.title)}">
      <p class="s11-ghost" aria-hidden="true">${dt.getFullYear()}</p>
      <div class="s11-mhead">
        <div class="s11-krow">
          <p class="k-kicker s11-r s11-r--kick">${esc(COPY.sceneKicker(i + 1, n))}</p>
          ${gapText ? `<p class="s11-chip s11-r s11-r--chip">${esc(gapText)}</p>` : ''}
        </div>
        <p class="s11-date s11-r s11-r--date">${dt.getDate()} ${MES[dt.getMonth()]} <span>${dt.getFullYear()}</span></p>
      </div>
      <div class="s11-stage">
        <button class="s11-pol" type="button" style="--tilt:${tilt}deg" data-i="${i}" aria-label="${esc(COPY.open + ': ' + mo.title)}">
          <span class="s11-pol__ph"><img src="${esc(mo.src)}" alt="${esc(mo.alt)}" decoding="async" draggable="false" style="object-position:${esc(mo.focus)}"></span>
          <span class="s11-pol__note">${esc(mo.note)}</span>
        </button>
      </div>
      <h3 class="s11-ttl s11-words" aria-label="${esc(mo.title)}">${LCKit.wordsHTML(mo.title)}</h3>
    </div>`;
  }

  function endHTML(d, list) {
    const now = d.n.now, days = d.n.days;
    const t0 = Math.min(parse(list[0].date).getTime(), now.getTime()), tn = now.getTime();
    const X0 = 10.6, X1 = 87.7;
    const x = (t) => X0 + (Math.min(tn, Math.max(t0, t)) - t0) / Math.max(1, tn - t0) * (X1 - X0);
    let lastX = -99, lifted = false;
    const pts = list.map((mo, i) => {
      const px = x(parse(mo.date).getTime());
      lifted = px - lastX < 5 ? !lifted : false; lastX = px;
      return `<span class="s11-pt${lifted ? ' is-up' : ''}" style="--x:${px.toFixed(2)};--d:${850 + i * 120}ms"><b>${pad(i + 1)}</b><i></i></span>`;
    }).join('');
    const yrs = [];
    for (let y = new Date(t0).getFullYear() + 1; y <= now.getFullYear(); y++) {
      const tx = new Date(y, 0, 1).getTime();
      if (tx > t0 && tx < tn) yrs.push(`<span class="s11-yr" style="--x:${x(tx).toFixed(2)};--d:${800 + yrs.length * 50}ms">${y}</span>`);
    }
    const today = `${now.getDate()} ${MES[now.getMonth()]} ${now.getFullYear()}`;
    const unit = days === 1 ? 'dia desde o primeiro oi' : COPY.end.unit;
    return `
    <div class="s11-p s11-end s11-p--red" role="group" aria-label="${esc(COPY.end.kicker(today))}">
      <div class="s11-ehead">
        <p class="k-kicker k-kicker--ink">${esc(COPY.end.kicker(today))}</p>
        <div class="s11-stat s11-r s11-r--stat">
          <p class="s11-num" aria-label="${esc(fmtInt(days) + ' ' + unit)}"><span class="s11-num__v" aria-hidden="true">${fmtInt(days)}</span></p>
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

  function coverHTML(list, custom) {
    const c = COPY.cover;
    const n = list.length;
    const kicker = custom ? (n === 1 ? '1 cena' : `${n} cenas`) : c.kicker;
    const lede = custom && n === 1 ? 'O primeiro capítulo, cena por cena.' : c.lede;
    const deck = deckOf(list).map(({ k, mo }, j) => {
      return `<div class="s11-dk${j % 2 ? ' is-ink' : ''}" style="--x:${k.x};--y:${k.y};--r:${k.r}deg;--d:${380 + j * 130}ms">
          <span class="s11-pr"><img src="${esc(mo.src)}" alt="" decoding="async" draggable="false" style="object-position:${esc(mo.focus)}"></span>
        </div>`;
    }).join('');
    return `
    <div class="s11-p s11-cover" role="group" aria-label="${esc(c.titleAria)}">
      <div class="k-head-block s11-head">
        <p class="k-kicker k-up" style="--d:150ms;--k-dy:1.9cqw">${esc(kicker)}</p>
        <h2 class="k-title k-words" style="--wd:100ms;--ws:48ms;--k-wdur:750ms" aria-label="${esc(c.titleAria)}">${LCKit.wordsHTML(c.title)}</h2>
        <p class="k-lede k-lede--soft k-up" style="--d:320ms;--k-dy:2.5cqw">${esc(lede)}</p>
      </div>
      <div class="s11-deck" aria-hidden="true">${deck}</div>
      <button class="k-hint k-hint--strong k-swipe s11-hint" type="button">${esc(c.hint)}</button>
    </div>`;
  }

  LCStories.define('s11', {
    title: 'A nossa jornada',
    html(d) {
      const list = momentsOf(d), n = list.length;
      return `
      <div class="k-scene tone-cream s11">
        <div class="s11-sc" data-nonav tabindex="0" aria-label="${esc(COPY.aria)}">
          ${coverHTML(list, !!(d && d.custom))}
          ${list.map((mo, i) => sceneHTML(mo, i, n, list)).join('')}
          ${endHTML(d, list)}
        </div>
        <div class="s11-lb" data-nonav role="dialog" aria-modal="true" aria-hidden="true" aria-label="Foto">
          <figure class="s11-lb__fig"><img class="s11-lb__img" alt="" draggable="false"><figcaption class="s11-lb__cap"></figcaption></figure>
          <button class="s11-lb__x" type="button" aria-label="${esc(COPY.close)}"></button>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const sc = el.querySelector('.s11-sc');
      const panels = Array.from(el.querySelectorAll('.s11-p'));
      const end = el.querySelector('.s11-end');
      const lb = el.querySelector('.s11-lb');
      const lbImg = lb.querySelector('.s11-lb__img'), lbCap = lb.querySelector('.s11-lb__cap'), lbX = lb.querySelector('.s11-lb__x');
      const days = ctx.d.n.days;
      const list = momentsOf(ctx.d);
      const smooth = ctx.reduced ? 'auto' : 'smooth';
      let opener = null;

      /* revelação única de cada tela */
      function reveal(p, instant) {
        if (p.classList.contains('is-on')) return;
        p.classList.add('is-on');
        if (instant) { p.classList.add('is-static'); return; }
        if (p === end) {
          const v = end.querySelector('.s11-num__v');
          LCKit.countUp(ctx, v, { to: days, dur: 1500, delay: 200, ease: LCKit.ease.out, onDone: () => ctx.sfx('chime') });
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
        const mo = list[+btn.dataset.i];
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
