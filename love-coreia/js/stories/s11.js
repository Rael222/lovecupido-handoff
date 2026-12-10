/* Love Cupido · stories · s11 "우리의 여정" (A nossa jornada) — edição coreana: linha de metrô de Seul (paginador vertical, uma estação por tela)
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

  /* ------------------------------------------------------------------ copy (한국어) — 서울 지하철 노선 컨셉
     Cada cena é uma estação do "우리선" (linha 다홍): placa de estação no estilo do metrô de Seul (número da
     estação no círculo da cor da linha, nome grande, barra com ← estação anterior | próxima estação →).
     O fechamento é o mapa da linha (estações = cenas, "오늘" = estação atual) e "아직 종점은 없어". */
  const COPY = {
    title: '우리의 여정',
    aria: '우리의 여정, 위로 밀어서 한 역씩 봐',
    line: '우리선',
    cover: {
      kicker: (n) => `우리선 · ${n}개 역`,
      title: '추억행\n열차', titleAria: '추억행 열차',
      lede: '1일역에서 출발해서 오늘까지, 한 정거장씩.',
      hint: '위로 밀어서 출발',
    },
    sceneKicker: (i, n) => `이번 역 · ${pad(i)}/${pad(n)}`,
    gap: (m) => m >= 12 && m % 12 === 0 ? `${m / 12}년 뒤` : `${m}개월 뒤`,
    first: '출발',
    open: '사진 크게 보기',
    end: {
      kicker: (d) => `오늘 · ${d}`,
      unit: '일째, 같은 열차에 타고 있어',
      title: '그리고 아직\n종점은 없어.', titleAria: '그리고 아직 종점은 없어.',
      now: '오늘',
      pill: '다음 역으로',
    },
    photo: '사진',
    close: '사진 닫기',
  };
  /* as seis estações (mesmas fotos e ordem da tira do capítulo, s10). Título e texto vêm de d.timeline pela data;
     note = legenda curta escrita à mão na polaroide (o texto completo aparece na foto grande) */
  const IMG = new URL('../../assets/img/', SRC).href;
  const STOPS = [
    { date: '2023-03-14', src: PHOTOS + 'p02-festa-primeiro-oi.webp', focus: '50% 24%', note: '딸기우유 쏟고 다섯 번 사과한 너',
      alt: '지수의 생일파티에서 머쓱하게 이마를 짚은 도윤과 웃음이 터진 하린' },
    { date: '2023-04-09', src: PHOTOS + 'p19-selfie.webp', focus: '50% 40%', note: '날아간 모자 쫓아 뛰던 너',
      alt: '바닷바람을 맞으며 셀카를 찍는 하린과 도윤' },
    { date: '2023-06-21', src: PHOTOS + 'p08-um-ano.webp', focus: '50% 42%', note: '실로 몰래 반지 사이즈 재던 밤',
      alt: '촛불 켜진 식탁에서 잔을 부딪치는 하린과 도윤' },
    { date: '2024-07-20', src: IMG + 'viagem.jpg', focus: '50% 40%', note: '해안도로 3일, 귤 한 박스',
      alt: '렌터카 안에서 활짝 웃는 하린과 도윤' },
    { date: '2026-01-01', src: PHOTOS + 'p10-mirante.webp', focus: '50% 45%', note: '덜덜 떨면서 빈 소원, 올해도 우리',
      alt: '언덕 위에 나란히 앉아 하늘을 바라보는 하린과 도윤' },
    { date: '2026-03-14', src: PHOTOS + 'p01-retrato.webp', focus: '50% 42%', note: '아직도 마지막 떡볶이로 싸우는 중',
      alt: '볼을 맞대고 웃는 하린과 도윤' },
  ];
  function moments(d) {
    const tl = (d && d.timeline) || [];
    // 구매자 설정: d.timeline 그대로 (1~8개, 날짜순, 사진 d.timeline[i].src/focus/alt)
    if (d && d.custom) {
      const who = (d.couple && d.couple.names) || '';
      const M = tl.filter((t) => t && t.date).map((t) => {
        const dt = parse(t.date), title = t.title || dot(dt);
        return { date: t.date, src: t.src || '', focus: t.focus || '50% 50%', title, text: t.text || title,
          note: t.text || title, alt: t.alt || [who, title].filter(Boolean).join(' · '),
          fit: [...title].length > 16 ? ' is-xlong' : [...title].length > 10 ? ' is-long' : '' };
      });
      if (M.length) return M;
    }
    return STOPS.map((s) => {
      const t = tl.find((x) => x.date === s.date) || {};
      return Object.assign({}, s, { title: t.title || s.date, text: t.text || s.note });
    });
  }
  /* o monte da capa: de baixo para cima (a de cima é o 1일). x / y em fs a partir do centro, giro final */
  const DECK = [
    { m: 5, x: 2.5, y: -0.35, r: 5 },
    { m: 3, x: -2.8, y: -6.25, r: -3 },
    { m: 1, x: 9.1, y: -3.95, r: 8 },
    { m: 0, x: -9.5, y: 0.2, r: -8 },
  ];

  const DAY = 864e5;
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmtInt = (n) => (LCKit.fmt ? LCKit.fmt(n, 0) : String(n));
  const dot = (dt) => `${dt.getFullYear()}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`;

  function sceneHTML(M, mo, i) {
    const n = M.length, dt = parse(mo.date);
    const red = i % 2 === 0;
    const prev = i ? parse(M[i - 1].date) : null;
    const gap = prev ? Math.max(1, Math.round((dt - prev) / DAY / 30.44)) : 0;
    const tilt = red ? 2.4 : -2.4;
    const pName = i ? M[i - 1].title : COPY.first, nName = i < n - 1 ? M[i + 1].title : COPY.end.now;
    return `
    <div class="s11-p s11-scene ${red ? 's11-p--red' : 's11-p--cream'}" role="group" aria-label="${esc(COPY.sceneKicker(i + 1, n) + ': ' + mo.title)}">
      <p class="s11-ghost" aria-hidden="true">${dt.getFullYear()}</p>
      <div class="s11-mhead">
        <div class="s11-krow">
          <p class="k-kicker s11-r s11-r--kick">${esc(COPY.sceneKicker(i + 1, n))}</p>
          ${gap ? `<p class="s11-chip s11-r s11-r--chip">${esc(COPY.gap(gap))}</p>` : ''}
        </div>
        <p class="s11-date s11-r s11-r--date">${dt.getFullYear()}<span>.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}</span></p>
      </div>
      <div class="s11-stage">
        <button class="s11-pol" type="button" style="--tilt:${tilt}deg" data-i="${i}" aria-label="${esc(COPY.open + ': ' + mo.title)}">
          <span class="s11-pol__ph"><img src="${esc(mo.src)}" alt="${esc(mo.alt)}" decoding="async" draggable="false" style="object-position:${mo.focus}"></span>
          <span class="s11-pol__note">${esc(mo.note)}</span>
        </button>
      </div>
      <div class="s11-sign">
        <div class="s11-sign__top">
          <i class="s11-sign__no s11-r s11-r--no" aria-hidden="true">${pad(i + 1)}</i>
          <h3 class="s11-ttl s11-words${mo.fit || ''}" aria-label="${esc(mo.title)}">${LCKit.wordsHTML(mo.title)}</h3>
        </div>
        <div class="s11-sign__bar s11-r s11-r--bar" aria-hidden="true"><span>${esc(pName)}</span><span>${esc(nName)}</span></div>
      </div>
    </div>`;
  }

  function endHTML(d, M) {
    const now = (d.custom ? d.n.nowWall : d.n.now) || d.n.now, days = d.n.dDay || d.n.days + 1;
    const t0 = parse(M[0].date).getTime(), tn = now.getTime();
    const X0 = 10.6, X1 = 87.7;
    const x = (t) => X0 + (Math.min(tn, Math.max(t0, t)) - t0) / Math.max(1, tn - t0) * (X1 - X0);
    let lastX = -99, lifted = false;
    const pts = M.map((mo, i) => {
      const px = x(parse(mo.date).getTime());
      lifted = px - lastX < 5 ? !lifted : false; lastX = px;
      return `<span class="s11-pt${lifted ? ' is-up' : ''}" style="--x:${px.toFixed(2)};--d:${850 + i * 120}ms"><b>${pad(i + 1)}</b><i></i></span>`;
    }).join('');
    const yrs = [];
    for (let y = new Date(t0).getFullYear() + 1; y <= now.getFullYear(); y++) {
      const tx = new Date(y, 0, 1).getTime();
      if (tx > t0 && tx < tn) yrs.push(`<span class="s11-yr" style="--x:${x(tx).toFixed(2)};--d:${800 + yrs.length * 50}ms">${y}</span>`);
    }
    const today = dot(now);
    return `
    <div class="s11-p s11-end s11-p--red" role="group" aria-label="${esc(COPY.end.kicker(today))}">
      <div class="s11-ehead">
        <p class="k-kicker k-kicker--ink">${esc(COPY.end.kicker(today))}</p>
        <div class="s11-stat s11-r s11-r--stat">
          <p class="s11-num" aria-label="${esc(fmtInt(days) + COPY.end.unit)}"><span class="s11-num__v" aria-hidden="true">${fmtInt(days)}</span></p>
          <p class="s11-unit" aria-hidden="true">${esc(COPY.end.unit)}</p>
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

  function coverHTML(M) {
    const c = COPY.cover;
    const deck = DECK.map((k, j) => {
      const mo = M[k.m % M.length];
      return `<div class="s11-dk${j % 2 ? ' is-ink' : ''}" style="--x:${k.x};--y:${k.y};--r:${k.r}deg;--d:${380 + j * 130}ms">
          <span class="s11-pr"><img src="${esc(mo.src)}" alt="" decoding="async" draggable="false" style="object-position:${mo.focus}"></span>
        </div>`;
    }).join('');
    return `
    <div class="s11-p s11-cover" role="group" aria-label="${esc(c.titleAria)}">
      <div class="k-head-block s11-head">
        <p class="k-kicker k-up" style="--d:150ms;--k-dy:1.9cqw">${esc(c.kicker(M.length))}</p>
        <h2 class="k-title k-words s11-ctitle" style="--wd:100ms;--ws:48ms;--k-wdur:750ms" aria-label="${esc(c.titleAria)}">${LCKit.wordsHTML(c.title)}</h2>
        <p class="k-lede k-lede--soft k-up" style="--d:320ms;--k-dy:2.5cqw">${esc(c.lede)}</p>
        <div class="s11-route" aria-hidden="true"><b>${esc(COPY.line)}</b><span class="s11-route__track">${M.map((mo, i) => `<i style="--i:${i}"></i>`).join('')}<s class="s11-train"><b></b></s></span><em>${esc(COPY.end.now)}</em></div>
      </div>
      <div class="s11-deck" aria-hidden="true">${deck}</div>
      <button class="k-hint k-hint--strong k-swipe s11-hint" type="button">${esc(c.hint)}</button>
    </div>`;
  }

  LCStories.define('s11', {
    title: COPY.title,
    html(d) {
      const M = moments(d);
      return `
      <div class="k-scene tone-cream s11">
        <div class="s11-sc" data-nonav tabindex="0" aria-label="${esc(COPY.aria)}">
          ${coverHTML(M)}
          ${M.map((mo, i) => sceneHTML(M, mo, i)).join('')}
          ${endHTML(d, M)}
        </div>
        <div class="s11-lb" data-nonav role="dialog" aria-modal="true" aria-hidden="true" aria-label="${esc(COPY.photo)}">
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
      const days = ctx.d.n.dDay || ctx.d.n.days + 1;
      const M = moments(ctx.d);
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
            // payoff: 색동 ribbons pop off the day count
            const r0 = end.getBoundingClientRect(), r = v.getBoundingClientRect();
            if (r0.height && r.width) LCKit.kr.burst(end, { x: ((r.left + r.width / 2 - r0.left) / r0.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - r0.top) / r0.height * 100).toFixed(1) + '%', n: 26, kind: 'ribbon', spread: 46, ctx });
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
        const mo = M[+btn.dataset.i];
        opener = btn;
        lbImg.src = mo.src; lbImg.alt = mo.alt; lbCap.textContent = mo.text;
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
      sc.addEventListener('click', (e) => {
        const b = e.target.closest('.s11-pol');
        if (!b) return;
        if (ctx.reduced) { openLb(b); return; }
        LCKit.kr.bounce(b); ctx.later(() => openLb(b), 220);          // the polaroid hops, then opens
      });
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
