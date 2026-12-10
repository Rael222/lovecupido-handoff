/* Love Cupido · Retrospectiva · tela 24 · 제8장 · "너의 이름이 적힌 선물" (edição coreana: 보자기 + 노리개)
   Cartão de capítulo vermelho: a tela vira um presente embrulhado. As fitas creme se esticam junto com a
   onda que entra, o laço estoura no cruzamento, a etiqueta "Para Léo / De Bia" cai do laço e balança até
   parar; o título sobe palavra por palavra. O nó do laço marca a origem do coração que abre a tela 25.
   Tudo em CSS (pausa grátis); o JS só monta o markup. Papel, fitas, laço e etiqueta desenhados em CSS/SVG. */
(() => {
  'use strict';

  const COPY = {
    kicker: '제8장',
    num: '08',
    title: '너의 이름이\n적힌 선물',
    titleLabel: '너의 이름이 적힌 선물',
    lede: '네 이름표를 단 상자\n세 개가 트리 아래에서\n기다리고 있어.',
    ledeLabel: '네 이름표를 단 상자 세 개가 트리 아래에서 기다리고 있어.',
    tagLabel: (to, from) => `노리개 이름표: ${to}, ${from}`,
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 받침에 맞춘 호칭: 하린 -> 하린이가, 지수 -> 지수가 / 도윤 -> 도윤에게
  const fromName = (n) => (LCKit.kr && LCKit.kr.josa ? LCKit.kr.josa(n, '이가/가') : n + '이가');
  // the plaque is small: long names keep the first name, and the type shrinks past what fits (width in em, Hangul 1 / Latin ~.58)
  const tagName = (s) => { const t = String(s || '').trim(); return t.length > 8 && /\s/.test(t) ? t.split(/\s+/)[0] : t; };
  const emW = (t) => Array.from(String(t)).reduce((w, c) => w + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7a3]/.test(c) ? 1 : .58), 0);
  const fit = (t, base, room) => (emW(t) > room ? ` style="font-size:calc(${(base * room / emW(t)).toFixed(2)} * var(--du))"` : '');

  /* 보자기 매듭 (own drawing, viewBox 160 x 120, knot centre at 80 / 69.6 = the band crossing):
     two silk "ears" (the tied corners) rise from the knot, two short tails lie on the box; each corner shows its lining. */
  const EAR = 'M78 59.5C66 40 45 19 13 6C13.5 31 27 55 47 68.5C57 75 66.5 78 73 78Z';
  const EAR_LINE = 'M13 6C31 14.5 47 27 61 43.5C45 38 27.5 26 13 6Z';
  const EAR_FOLD = 'M71 71C55 60 39 43 25 22M66 75.5C50 67 34 50 21 33';
  const EAR_SHINE = 'M28.5 22.5C36 28 42.5 33.5 48 39.5';
  const TAIL = 'M73 75.5C61.5 85 45.5 96.5 27 104.5C35.5 109.5 47 110 55.5 105C63.5 99 71 89.5 79.5 80.5Z';
  const TAIL_FOLD = 'M74.5 79.5C64 89.5 51.5 98.5 38 104.5';
  function bow() {
    const ink = '#3A0A14';
    const half = (silk, lining, tail) => `
      <path d="${TAIL}" fill="${tail}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="${TAIL_FOLD}" fill="none" stroke="${ink}" stroke-opacity=".25" stroke-width="1.3" stroke-linecap="round"/>
      <path d="${EAR}" fill="${silk}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="${EAR_LINE}" fill="${lining}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="${EAR_FOLD}" fill="none" stroke="${ink}" stroke-opacity=".28" stroke-width="1.3" stroke-linecap="round"/>
      <path d="${EAR_SHINE}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <g>${half('#F4B6C6', '#3E8E7E', '#CFE8D8')}</g>
      <g transform="matrix(-1 0 0 1 160 0)">${half('#CFE8D8', '#C8283A', '#F4B6C6')}</g>
      <ellipse cx="80" cy="69.6" rx="13.6" ry="12" fill="#F8E3A3" stroke="${ink}" stroke-width="2.2"/>
      <path d="M68.6 64.2C75 67.6 85 67.6 91.4 64.2M68.6 75C75 71.6 85 71.6 91.4 75" fill="none" stroke="${ink}" stroke-opacity=".38" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M73 62.6C75 61.4 77.4 60.9 79.6 61" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="80" cy="69.6" r="2.1" fill="#D9A93F"/>
    </svg>`;
  }
  const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true" focusable="false"><path d="M12 21C5 16.2 1.5 12.3 1.5 7.8 1.5 4.3 4.2 1.7 7.4 1.7c2 0 3.7 1 4.6 2.6.9-1.6 2.6-2.6 4.6-2.6 3.2 0 5.9 2.6 5.9 6.1 0 4.5-3.5 8.4-10.5 13.2Z" fill="#C8283A"/></svg>';
  /* 술 (tassel) under the plaque: gold cap + red silk threads, viewBox 30 x 64 */
  const TASSEL = `<svg viewBox="0 0 30 64" aria-hidden="true" focusable="false">
    <path d="M15 0V7" stroke="#C8283A" stroke-width="2"/>
    <circle cx="15" cy="10.5" r="4.4" fill="#D9A93F" stroke="#3A0A14" stroke-width="1.3"/>
    <rect x="8.6" y="14.4" width="12.8" height="5.2" rx="1.8" fill="#D9A93F" stroke="#3A0A14" stroke-width="1.3"/>
    <path d="M9.4 19.6h11.2l3.6 42.4H5.8z" fill="#C8283A" stroke="#3A0A14" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M11 21l-2.6 40M13.4 21l-1.2 40.6M15 21v40.8M16.6 21l1.2 40.6M19 21l2.6 40" stroke="#000" stroke-width=".6" opacity=".2"/>
    <path d="M12 21.5l-1 14" stroke="#fff" stroke-width="1" opacity=".35" stroke-linecap="round"/>
  </svg>`;

  LCStories.define('s24', {
    title: '8장 · 너의 이름이 적힌 선물',               // "N장" at the start: the player renumbers it (d.chapterNo)
    duration: 4500,
    bg: '#C8283A', ink: '#FFF6EA', tone: 'light',
    kitTone: 'red',
    html(d) {
      const tag0 = (d.christmas && d.christmas.tag) || { to: d.couple.to, from: d.couple.from };
      const tag = { to: tagName(tag0.to), from: tagName(tag0.from) };
      const toTxt = `${tag.to}에게`, fromTxt = fromName(tag.from);
      const no = (d.chapterNo && d.chapterNo.s24) || 8, num = String(no).padStart(2, '0');
      const knot = (LCKit.kr && LCKit.kr.svg && LCKit.kr.svg.knot) || '';
      return `
      <div class="k-scene tone-red s24">
        <div class="s24-cam">
          <div class="s24-paper" aria-hidden="true"></div>
          <div class="k-kglow s24-glow" aria-hidden="true"></div>
          <p class="k-num-outline s24-num" aria-hidden="true">${num}</p>
          <div class="s24-rib s24-rib--v" aria-hidden="true"></div>
          <div class="s24-rib s24-rib--h" aria-hidden="true"></div>
          <div class="s24-shade" aria-hidden="true"></div>
          <div class="s24-frame">
            <p class="k-kicker k-up s24-kick" style="--d:50ms">${COPY.kicker.replace('8', no)}</p>
            <div class="s24-foot">
              <h2 class="k-title k-words s24-title" style="--wd:1930ms;--ws:80ms" aria-label="${esc(COPY.titleLabel)}">${LCKit.wordsHTML(COPY.title)}</h2>
              <p class="k-lede k-up s24-lede" style="--d:2400ms" aria-label="${esc(COPY.ledeLabel)}"><span aria-hidden="true">${COPY.lede.split('\n').map(esc).join('<br>')}</span></p>
            </div>
          </div>
          <div class="s24-hang" role="img" aria-label="${esc(COPY.tagLabel(`${tag0.to}에게`, fromName(tag0.from)))}">
            <div class="s24-sway"><div class="s24-swing">
              <span class="s24-string"></span>
              <span class="s24-mae">${knot}</span>
              <div class="s24-tag">
                <div class="s24-tassel"><div class="s24-tassel__in">${TASSEL}</div></div>
                <span class="s24-tag__shadow"></span>
                <div class="s24-tag__body">
                  <span class="s24-tag__hole"></span>
                  <p class="s24-tag__to"${fit(toTxt, 7.3, 4.6)}>${esc(toTxt)}</p>
                  <span class="s24-tag__rule"></span>
                  <p class="s24-tag__from"${fit(fromTxt, 8.6, 3.9)}>${esc(fromTxt)}${HEART}</p>
                </div>
              </div>
            </div></div>
          </div>
          <div class="s24-bow" aria-hidden="true"><span class="k-hit-ring s24-ring"></span><div class="s24-bow__pop">${bow()}</div></div>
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
        const scene = el.querySelector('.s24-cam');
        // 무궁화 꽃잎이 천천히 (ambient, kit layer under the type)
        LCKit.kr.petals(scene, { kind: 'mg', n: 11, seed: 24, size: [2, 3.4], dur: [10, 15], z: 1, colors: ['#F6B9CB', '#F9D3DE', '#FCE6EC'] });
        // payoff: the knot is tied -> gold sparks + silk ribbons out of the knot
        const kx = () => { const r = el.getBoundingClientRect(), k = el.querySelector('.s24-knotpt').getBoundingClientRect(); return { x: ((k.left - r.left) / r.width * 100).toFixed(1) + '%', y: ((k.top - r.top) / r.height * 100).toFixed(1) + '%' }; };
        ctx.later(() => { const p = kx(); LCKit.kr.burst(scene, { x: p.x, y: p.y, n: 14, kind: 'spark', spread: 26, colors: ['#F2CF6A', '#FFF1B8', '#E2B54E'], ctx }); }, 560);
        ctx.later(() => { const p = kx(); LCKit.kr.burst(scene, { x: p.x, y: p.y, n: 12, kind: 'ribbon', spread: 34, ctx }); }, 640);
        ctx.later(() => ctx.sfx('wrap', { gain: 0.8 }), 0);
        ctx.later(() => ctx.sfx('pop', { gain: 0.75, rate: 0.9 }), 540);
        ctx.later(() => ctx.sfx('photo', { gain: 0.4, rate: 1.1 }), 1260);
      }
    },
  });
})();
