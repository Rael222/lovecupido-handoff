/* Love Cupido · Retrospectiva · tela 14 · Capítulo 03 · "Só nós dois"
   Cartão de capítulo lilás: três cartas são distribuídas uma a uma a partir do canto (como quem dá as cartas),
   cada uma recebe um lacre de cera que desce carimbando; depois o título sobe palavra por palavra.
   O lacre da carta da frente marca a origem do coração que abre a tela 15 (data-wipe-origin).
   Tudo em CSS (pausa grátis); o JS só monta o markup (envelopes e lacres desenhados em SVG/CSS). */
(() => {
  'use strict';

  const COPY = {
    kicker: 'Capítulo 03',
    num: '03',
    title: 'O idioma\nque só nós\ndois falamos',
    titleLabel: 'O idioma que só nós dois falamos',
    lede: 'Três cartas lacradas, cada uma com um segredo nosso.',
  };

  /* ---------- wax seal (own drawing): irregular wax blob, pressed disc, heart pierced by Cupid's arrow ---------- */
  const BLOB = (() => {
    const n = 26, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 44 + 2.3 * Math.sin(5 * a + 0.6) + 1.5 * Math.sin(9 * a + 1.9) + 1.1 * Math.sin(13 * a + 0.4);
      pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
    }
    const f = (v) => v.toFixed(2);
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {                        // Catmull-Rom -> cubic Bézier
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d + 'Z';
  })();
  const HEART = 'M50 63.5C41.2 57.6 34.6 52.2 34.6 45.4 34.6 40.6 38.2 37.2 42.6 37.2 45.9 37.2 48.6 39 50 41.8 51.4 39 54.1 37.2 57.4 37.2 61.8 37.2 65.4 40.6 65.4 45.4 65.4 52.2 58.8 57.6 50 63.5Z';
  const ARROW = 'M28.6 61.4L37.4 56.2M62.8 42L71.2 37'
    + 'M71.2 37L64.9 37.6 68.4 41.6Z'                    // head
    + 'M28.6 61.4L26.1 58.6M30.4 60.3L27.9 57.5M28.6 61.4L27.6 65M30.4 60.3L29.4 63.9'; // fletching
  function seal(uid) {
    const g = `lc14w${uid}`, d = `lc14d${uid}`, e = `lc14e${uid}`;
    return `<svg class="s14-seal__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${g}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#F65461"/><stop offset=".42" stop-color="#D4192A"/><stop offset=".82" stop-color="#9C0C19"/><stop offset="1" stop-color="#7C0711"/></radialGradient>
        <radialGradient id="${d}" cx="50%" cy="46%" r="58%"><stop offset="0" stop-color="#C2131F"/><stop offset="1" stop-color="#A00E1A"/></radialGradient>
        <linearGradient id="${e}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E030B" stop-opacity=".75"/><stop offset=".55" stop-color="#5E030B" stop-opacity="0"/><stop offset="1" stop-color="#FF9AA0" stop-opacity=".55"/></linearGradient>
      </defs>
      <path d="${BLOB}" fill="#3A0610" opacity=".22" transform="translate(1.6 3.8)"/>
      <path d="${BLOB}" fill="url(#${g})"/>
      <path d="${BLOB}" fill="none" stroke="#FFB4B8" stroke-opacity=".32" stroke-width=".9"/>
      <circle cx="50" cy="50" r="30.5" fill="url(#${d})"/>
      <circle cx="50" cy="50" r="30.5" fill="none" stroke="url(#${e})" stroke-width="2.6"/>
      <circle cx="50" cy="50" r="25.8" fill="none" stroke="#FFC2C5" stroke-opacity=".26" stroke-width=".9"/>
      <g transform="translate(0 1.5)" opacity=".7" fill="#62040D" stroke="#62040D"><path d="${HEART}" stroke="none"/><path d="${ARROW}" fill="#62040D" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="translate(-.5 -.7)" opacity=".45" fill="#FF9DA3" stroke="#FF9DA3"><path d="${HEART}" stroke="none"/><path d="${ARROW}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g fill="#DF2C3A" stroke="#DF2C3A"><path d="${HEART}" stroke="none"/><path d="${ARROW}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <path d="M43.4 41.2c-2.6.3-4.6 2.4-4.6 5" fill="none" stroke="#FFC9CC" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/>
      <ellipse cx="34" cy="27.5" rx="8.5" ry="4.2" transform="rotate(-32 34 27.5)" fill="#fff" opacity=".2"/>
      <ellipse cx="29.6" cy="33.8" rx="2.2" ry="1.2" transform="rotate(-32 29.6 33.8)" fill="#fff" opacity=".28"/>
    </svg>`;
  }

  function letter(i) {
    return `<div class="s14-letter s14-l${i}">
      <div class="s14-env">
        <span class="s14-paper"></span>
        <span class="s14-frameline"></span>
        <span class="s14-ruled"></span>
        <span class="s14-flap"><span class="s14-flap__shade"></span><span class="s14-flap__face"></span></span>
        <span class="s14-cord s14-cord--l"></span><span class="s14-cord s14-cord--r"></span>
        <span class="s14-seal s14-seal--${i}"${i === 2 ? ' data-wipe-origin' : ''}>${seal(i)}</span>
      </div>
    </div>`;
  }

  LCStories.define('s14', {
    title: 'Capítulo 3 · Só nós dois',
    duration: 4500,
    bg: '#B8A2FF', ink: '#150838', tone: 'dark',
    kitTone: 'lilac',
    html(d) {
      const num = String((d && d.chapterNo && d.chapterNo.s14) || 3).padStart(2, '0');
      return `
      <div class="k-scene tone-lilac s14">
        <p class="k-num-outline k-card-num s14-num" aria-hidden="true">${num}</p>
        <div class="s14-frame">
          <p class="k-kicker k-kicker--ink k-fade" style="--d:50ms">Capítulo ${num}</p>
          <div class="s14-table" aria-hidden="true"><div class="s14-float">${letter(0)}${letter(1)}${letter(2)}</div></div>
          <div class="s14-foot">
            <h2 class="k-title s14-title k-words" style="--wd:1456ms;--ws:67ms" aria-label="${COPY.titleLabel}">${LCKit.wordsHTML(COPY.title)}</h2>
            <p class="k-lede s14-lede k-fade" style="--d:1950ms">${COPY.lede}</p>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // sound (times of s14.css): each card is dealt from the corner, each wax seal stamps down on it
      if (!ctx.reduced) {
        [10, 315, 638].forEach((d, i) => ctx.later(() => ctx.sfx('deal', { gain: 0.8 + 0.08 * i }), d + 140));
        [445, 768, 1083].forEach((d) => ctx.later(() => ctx.sfx('stamp', { gain: 0.7, rate: 0.85 }), d + 100));
      }
    },
  });
})();
