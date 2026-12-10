/* Love Cupido · Retrospectiva · tela 24 · Capítulo 08 · "Um presente com o seu nome"
   Cartão de capítulo vermelho: a tela vira um presente embrulhado. As fitas creme se esticam junto com a
   onda que entra, o laço estoura no cruzamento, a etiqueta "Para Léo / De Bia" cai do laço e balança até
   parar; o título sobe palavra por palavra. O nó do laço marca a origem do coração que abre a tela 25.
   Tudo em CSS (pausa grátis); o JS só monta o markup. Papel, fitas, laço e etiqueta desenhados em CSS/SVG. */
(() => {
  'use strict';

  const COPY = {
    kicker: 'Capítulo 08',
    num: '08',
    title: 'Embrulhei\num pedaço\nde nós',
    titleLabel: 'Embrulhei um pedaço de nós',
    lede: 'Três caixinhas com o seu nome, esperando debaixo da árvore.',
    tagTo: 'Para',
    tagFrom: 'De',
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // the tag is small: long names show only the first name, and the poster type shrinks past 6 letters
  const tagName = (s) => { const t = String(s || '').trim(); return t.length > 10 ? t.split(/\s+/)[0] : t; };
  const fit = (s, base, room) => (s.length > room ? ` style="font-size:calc(${(base * room / s.length).toFixed(2)} * var(--du));line-height:1.12"` : '');

  /* bow (own drawing, viewBox 160 x 120, knot centre at 80 / 69.6 = the ribbon crossing) */
  const LOOP = 'M79 65C68.5 46.5 49 29.5 32.5 30.5 17.5 31.5 12.5 47 19.5 59.5 27 72.5 52 76.5 79 72Z';
  const LOOP_IN = 'M72.5 66.5C63 53 48.5 41.5 36.5 41.8 27.5 42.2 25 50 28.6 57 33.4 65.4 51 69.2 72.5 68.6Z';
  const LOOP_FOLD = 'M76 68.2C64 62.5 46 55 31 50.5';
  const TAIL = 'M74 76C70 90 62.5 104 52 116.5L60.2 114.3 63 121.6C72 108.5 79 93 83 78Z';
  const TAIL_FOLD = 'M76.8 80.5C74 92 68.6 103 61.5 112';
  function bow() {
    const ink = '#17090D', cream = '#FBF1E6', shade = '#E9D9C6';
    const half = `
      <path d="${TAIL}" fill="${cream}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="${TAIL_FOLD}" fill="none" stroke="${ink}" stroke-opacity=".28" stroke-width="1.4" stroke-linecap="round"/>
      <path d="${LOOP}" fill="${cream}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="${LOOP_IN}" fill="${shade}"/>
      <path d="${LOOP_FOLD}" fill="none" stroke="${ink}" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M22 44C25.5 38 31.5 35.4 37.5 36" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <g>${half}</g>
      <g transform="matrix(-1 0 0 1 160 0)">${half}</g>
      <rect x="69" y="58.2" width="22" height="23" rx="5.5" fill="${cream}" stroke="${ink}" stroke-width="2.6"/>
      <path d="M73.5 64.5C77.5 66.4 82.5 66.4 86.5 64.5M73.5 75.2C77.5 73.4 82.5 73.4 86.5 75.2" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M74 63.2C75.6 62.2 77.6 61.8 79.4 61.9" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
  }
  const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true" focusable="false"><path d="M12 21C5 16.2 1.5 12.3 1.5 7.8 1.5 4.3 4.2 1.7 7.4 1.7c2 0 3.7 1 4.6 2.6.9-1.6 2.6-2.6 4.6-2.6 3.2 0 5.9 2.6 5.9 6.1 0 4.5-3.5 8.4-10.5 13.2Z" fill="#D81F33" stroke="#17090D" stroke-width="1.8" stroke-linejoin="round"/></svg>';

  LCStories.define('s24', {
    title: 'Capítulo 8 · Um presente com o seu nome',
    duration: 4500,
    bg: '#D81F33', ink: '#FBF1E6', tone: 'light',
    kitTone: 'red',
    html(d) {
      const tag0 = (d.christmas && d.christmas.tag) || { to: d.couple.to, from: d.couple.from };
      const tag = { to: tagName(tag0.to), from: tagName(tag0.from) };
      const num = String((d.chapterNo && d.chapterNo.s24) || 8).padStart(2, '0');
      return `
      <div class="k-scene tone-red s24">
        <div class="s24-cam">
          <div class="s24-paper" aria-hidden="true"></div>
          <p class="k-num-outline s24-num" aria-hidden="true">${num}</p>
          <div class="s24-rib s24-rib--v" aria-hidden="true"></div>
          <div class="s24-rib s24-rib--h" aria-hidden="true"></div>
          <div class="s24-frame">
            <p class="k-kicker k-up s24-kick" style="--d:50ms">${COPY.kicker.replace('08', num)}</p>
            <div class="s24-foot">
              <h2 class="k-title k-words s24-title" style="--wd:1930ms;--ws:80ms" aria-label="${esc(COPY.titleLabel)}">${LCKit.wordsHTML(COPY.title)}</h2>
              <p class="k-lede k-up s24-lede" style="--d:2400ms">${esc(COPY.lede)}</p>
            </div>
          </div>
          <div class="s24-hang" role="img" aria-label="${esc(`Etiqueta: ${COPY.tagTo} ${tag0.to}, ${COPY.tagFrom.toLowerCase()} ${tag0.from}`)}">
            <div class="s24-sway"><div class="s24-swing">
              <span class="s24-string"></span>
              <div class="s24-tag">
                <span class="s24-tag__shadow"></span>
                <div class="s24-tag__body">
                  <span class="s24-tag__hole"></span>
                  <p class="s24-tag__k">${COPY.tagTo}</p>
                  <p class="s24-tag__to"${fit(tag.to, 11, 3.2)}>${esc(tag.to)}</p>
                  <span class="s24-tag__rule"></span>
                  <p class="s24-tag__k">${COPY.tagFrom}</p>
                  <p class="s24-tag__from"${fit(tag.from, 8, 8)}>${esc(tag.from)}${HEART}</p>
                </div>
              </div>
            </div></div>
          </div>
          <div class="s24-bow" aria-hidden="true"><div class="s24-bow__pop">${bow()}</div></div>
          <span class="s24-knotpt" data-wipe-origin aria-hidden="true"></span>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // segurar congela a cena inteira (fitas, laço, etiqueta), como na referência
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      // sound (times of s24.css): wrapping paper as the ribbons stretch, the bow pops, the tag drops on its string
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('wrap', { gain: 0.8 }), 0);
        ctx.later(() => ctx.sfx('pop', { gain: 0.75, rate: 0.9 }), 540);
        ctx.later(() => ctx.sfx('photo', { gain: 0.4, rate: 1.1 }), 1260);
      }
    },
  });
})();
