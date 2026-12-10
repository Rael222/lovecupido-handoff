/* Love Cupido · stories · s10 "1장 · 우리의 여정" (Capítulo 1 · A nossa jornada) — edição coreana
   Cartão de capítulo: kicker 제1장, numeral vazado, uma tira de filme inclinada (bordas em 색동) com as seis
   cenas da jornada (datas 23.03.14 na borda do filme, fotos em duotone 다홍) que entra deslizando e continua
   correndo, depois o título pesado (Black Han Sans) e uma frase. A tira é a jornada que a próxima seção (s11)
   abre estação por estação.
   Tempo (ms, t = 0 = início da onda): numeral desliza 0-800, tira entra 0-1090 e corre 19,2 s por volta,
   kicker 50, título 880 (+80 por palavra), frase 1400. Segurar congela a cena (como na referência). */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PHOTOS = new URL('../../assets/stories/photos/', SRC).href;
  const IMG = new URL('../../assets/img/', SRC).href;

  /* ------------------------------------------------------------------ copy (한국어) */
  const COPY = {
    title: '1장 · 우리의 여정',
    kicker: '제1장',
    num: '01',
    head: '같이\n되감아 볼래?',
    headAria: '같이 되감아 볼래?',
    lede: '여섯 장면이 모여서, 우리 이야기가 됐어.',
  };
  /* as mesmas seis cenas da seção seguinte (s11, datas de d.timeline), na ordem do filme */
  const FRAMES = [
    { date: '2023-03-14', src: PHOTOS + 'p02-festa-primeiro-oi.webp', focus: '50% 24%' },
    { date: '2023-04-09', src: PHOTOS + 'p19-selfie.webp', focus: '50% 40%' },
    { date: '2023-06-21', src: PHOTOS + 'p08-um-ano.webp', focus: '50% 42%' },
    { date: '2024-07-20', src: IMG + 'viagem.jpg', focus: '50% 40%' },
    { date: '2026-01-01', src: PHOTOS + 'p10-mirante.webp', focus: '50% 45%' },
    { date: '2026-03-14', src: PHOTOS + 'p01-retrato.webp', focus: '50% 42%' },
  ];

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const edgeDate = (s) => { const [y, m, d] = String(s).split('-'); return y && m && d ? `${y.slice(2)}.${m}.${d}` : ''; };   // 23.03.14

  const KNUM = ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];
  /* 구매자 설정: d.timeline의 사진과 날짜 (1~8개). 필름이 비지 않게 6칸이 될 때까지 되풀이 */
  function frames(d) {
    if (!d.custom) return FRAMES;
    const tl = (d.timeline || []).filter((t) => t && t.src);
    if (!tl.length) return FRAMES.slice(0, 0);
    const out = tl.map((t) => ({ date: String(t.date || ''), src: t.src, focus: t.focus || '50% 50%' }));
    for (let i = 0; out.length < 6; i++) out.push(out[i % tl.length]);
    return out;
  }
  function copyFor(d) {
    if (!d.custom) return COPY;
    const n = (d.chapterNo && d.chapterNo.s10) || 1, k = (d.timeline || []).length;
    return Object.assign({}, COPY, {
      kicker: `제${n}장`,
      num: String(n).padStart(2, '0'),
      lede: k <= 1 ? '그 한 장면에서, 우리 이야기가 시작됐어.' : `${KNUM[Math.min(k, 8) - 1]} 장면이 모여서, 우리 이야기가 됐어.`,
    });
  }
  function frameHTML(f, i, hidden) {
    const n = String(i + 1).padStart(2, '0');
    return `<div class="s10-fr"${hidden ? ' aria-hidden="true"' : ''}>
        <div class="s10-edge"><span>&#9656; ${edgeDate(f.date)}</span><span>${n}A</span></div>
        <div class="s10-ph"><img src="${esc(f.src)}" alt="" decoding="async" draggable="false" style="object-position:${f.focus}"></div>
      </div>`;
  }

  LCStories.define('s10', {
    title: COPY.title,
    duration: 4500,
    html(d) {
      const FR = frames(d), COPY = copyFor(d);
      const last = +COPY.num.slice(-1), roll = [5, 4, 3, 2, 1, 0].map((k) => (last + k) % 10);
      const seq = FR.map((f, i) => frameHTML(f, i, false)).join('');
      const copy = FR.map((f, i) => frameHTML(f, i, true)).join('');
      return `
      <div class="k-scene tone-yellow s10">
        <div class="s10-cam">
          <div class="k-head-block s10-head"><p class="k-kicker k-kicker--ink s10-kick"><span class="s10-seal k-hit" style="--d:260ms">${esc(COPY.kicker)}<i class="k-hit-ring" style="--d:260ms"></i></span></p></div>
          <p class="k-num-outline s10-num" aria-hidden="true">${COPY.num.slice(0, -1)}<span class="s10-dg"><span class="s10-dg__c">${roll.map((n) => `<span>${n}</span>`).join('')}</span></span></p>
          <div class="s10-strip" aria-hidden="true">
            <i class="s10-sd s10-sd--t k-shimmer" style="--sh-delay:2.4s"></i>
            <div class="s10-film"><div class="s10-reel">${seq}${copy}</div></div>
            <i class="s10-sd s10-sd--b k-shimmer" style="--sh-delay:2.7s"></i>
          </div>
          <div class="k-foot-block s10-foot">
            <h2 class="k-title k-words s10-title" style="--wd:880ms;--ws:80ms;--k-wdur:750ms" aria-label="${esc(COPY.headAria)}">${LCKit.wordsHTML(COPY.head)}</h2>
            <p class="k-lede k-up s10-lede" style="--d:1400ms;--k-dy:2.6cqw">${esc(COPY.lede)}</p>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // segurar congela tudo (a tira inclusive), como na referência
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      // sound: the film strip slides in with a projector's rattle
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('projector', { gain: 0.75 }), 120);
        ctx.later(() => ctx.sfx('stamp', { gain: 0.5 }), 420);                       // the 제1장 seal hits
        // payoff: the reel clicks to a stop on the first scene -> a burst of 색동 ribbons off the film
        ctx.later(() => { LCKit.kr.burst(el, { x: '50%', y: '42%', n: 24, kind: 'ribbon', spread: 48, ctx }); ctx.sfx('click', { gain: 0.6 }); }, 2120);
      }
    },
  });
})();
