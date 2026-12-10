/* Love Cupido · stories · s10 "Capítulo 1 · A nossa jornada"
   Cartão de capítulo: kicker, numeral vazado, uma tira de filme inclinada com as seis cenas da jornada
   (datas na borda do filme, fotos em duotone vermelho) que entra deslizando e continua correndo,
   depois o título pesado e uma frase. Narrativa: a tira é a jornada que a próxima seção abre cena a cena.
   Tempo (ms, t = 0 = início da onda): numeral desliza 0-800, tira entra 0-1090 e corre 19,2 s por volta,
   kicker 50, título 880 (+80 por palavra), frase 1400. Segurar congela a cena (como na referência). */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PHOTOS = new URL('../../assets/stories/photos/', SRC).href;

  /* ------------------------------------------------------------------ copy (pt-BR, nossa) */
  const COPY = {
    kicker: 'Capítulo 01',
    num: '01',
    title: 'Rebobina\ncomigo',
    titleAria: 'Rebobina comigo',
    lede: 'Seis cenas que fizeram de nós dois uma história.',
  };
  /* as mesmas seis cenas da seção seguinte (s11), na ordem do filme */
  const FRAMES = [
    { date: '2023-03-14', file: 'p02-festa-primeiro-oi.webp', focus: '50% 24%' },
    { date: '2023-06-12', file: 'p06-pedido-pizza.webp', focus: '50% 35%' },
    { date: '2024-03-14', file: 'p08-um-ano.webp', focus: '50% 42%' },
    { date: '2024-07-20', file: 'p09-cachoeira.webp', focus: '50% 55%' },
    { date: '2025-12-31', file: 'p20-reveillon.webp', focus: '50% 42%' },
    { date: '2026-03-14', file: 'p01-retrato.webp', focus: '50% 42%' },
  ];

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const edgeDate = (s) => { const [y, m, d] = String(s || '').split('-'); return y ? `${d}.${m}.${y.slice(2)}` : ''; };
  const UMA = ['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];

  /* presente de cliente: as cenas da linha do tempo (1 a 8), repetidas em rodízio até encher a tira (6 quadros) */
  function framesOf(d) {
    if (!d || !d.custom || !Array.isArray(d.timeline) || !d.timeline.length) return null;
    const tl = d.timeline, n = tl.length, out = [];
    for (let i = 0; i < Math.max(6, n); i++) { const t = tl[i % n]; out.push({ date: t.date, src: t.src, focus: t.focus || '50% 50%', k: (i % n) + 1 }); }
    return { list: out, n };
  }

  function frameHTML(f, i, hidden) {
    const n = String(f.k || i + 1).padStart(2, '0');
    return `<div class="s10-fr"${hidden ? ' aria-hidden="true"' : ''}>
        <div class="s10-edge"><span>&#9656; ${esc(edgeDate(f.date))}</span><span>${n}A</span></div>
        <div class="s10-ph"><img src="${esc(f.src || PHOTOS + f.file)}" alt="" decoding="async" draggable="false" style="object-position:${esc(f.focus)}"></div>
      </div>`;
  }

  LCStories.define('s10', {
    duration: 4500,
    html(d) {
      const cf = framesOf(d), frames = cf ? cf.list : FRAMES;
      const seq = frames.map((f, i) => frameHTML(f, i, false)).join('');
      const copy = frames.map((f, i) => frameHTML(f, i, true)).join('');
      // número do capítulo (o player renumera quando há capítulos desligados): o último dígito rola de +5 até ele
      const no = (d && d.chapterNo && d.chapterNo.s10) || 1, num = String(no).padStart(2, '0'), last = no % 10;
      const roll = [5, 4, 3, 2, 1, 0].map((k) => (last + k) % 10);
      const kicker = `Capítulo ${num}`;
      const lede = cf ? `${UMA[cf.n] || cf.n} ${cf.n === 1 ? 'cena que fez' : 'cenas que fizeram'} de nós dois uma história.` : COPY.lede;
      // mais de 6 quadros: a volta da tira demora o mesmo por quadro
      const reelStyle = frames.length > 6 ? ` style="animation-duration:1350ms, ${(19.2 * frames.length / 6).toFixed(1)}s"` : '';
      return `
      <div class="k-scene tone-yellow s10">
        <div class="s10-cam">
          <div class="k-head-block s10-head"><p class="k-kicker k-kicker--ink k-up s10-kick" style="--d:50ms;--k-dy:2cqw">${esc(kicker)}</p></div>
          <p class="k-num-outline s10-num" aria-hidden="true">${num.slice(0, -1)}<span class="s10-dg"><span class="s10-dg__c">${roll.map((n) => `<span>${n}</span>`).join('')}</span></span></p>
          <div class="s10-strip" aria-hidden="true">
            <div class="s10-film"><div class="s10-reel"${reelStyle}>${seq}${copy}</div></div>
          </div>
          <div class="k-foot-block s10-foot">
            <h2 class="k-title k-words s10-title" style="--wd:880ms;--ws:80ms;--k-wdur:750ms" aria-label="${esc(COPY.titleAria)}">${LCKit.wordsHTML(COPY.title)}</h2>
            <p class="k-lede k-up s10-lede" style="--d:1400ms;--k-dy:2.6cqw">${esc(lede)}</p>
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
      if (!ctx.reduced) ctx.later(() => ctx.sfx('projector', { gain: 0.75 }), 120);
    },
  });
})();
