/* Love Cupido · Retrospectiva · s24 · 第八章 · あなたの名前の贈りもの (chapter card, auto 4500 ms)
   The screen becomes a gift wrapped the Japanese way: 紅 washi paper printed with 七宝 and flecks of gold leaf,
   a band of 金銀 水引 cords drawn across it, an あわじ結び knot that pops where the cords meet, and a 短冊 tag
   「はるとへ / ゆいより」 that drops from the knot on its cord and sways until it rests; the title rises phrase by
   phrase. The knot marks the origin of the sakura iris that opens s25 (data-wipe-origin).
   All motion is CSS (pause for free); the JS only builds the markup. */
(() => {
  'use strict';

  const COPY = {
    chapter: '第八章',
    chapterSub: '贈りもの',
    num: '八',
    title: 'ふたりのかけらを、\nそっと包みました',
    titleLabel: 'ふたりのかけらを、そっと包みました',
    lede: 'あなたの名前の贈りものが三つ、ツリーの下で待ってるよ。',
    to: (n) => `${n}へ`,
    from: (n) => `${n}より`,
    tagLabel: (to, from) => `札：${to}へ、${from}より`,
  };

  const KANJI_NO = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  // the 短冊 is small and vertical: long names keep only the first word, and the type shrinks to the column
  const tagName = (s) => { const t = String(s || '').trim(); return [...t].length > 8 ? t.split(/[\s・]+/)[0] : t; };
  const em = (t) => [...t].reduce((a, ch) => a + (/[ -~]/.test(ch) ? .62 : 1), 0);
  const fit = (t, base, room) => (em(t) > room ? ` style="font-size:calc(${(base * room / em(t)).toFixed(2)} * var(--du))"` : '');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* あわじ結び (own drawing, viewBox 160 x 120, knot centre at 80 / 66): one cord path stroked in nested widths,
     so it reads as five bundled cords — 金 / 白 / 金 / 白 / 金 — like the band it is tied from */
  const AWAJI = 'M40 117Q60 96 78 74C100 57 133 50 129 68C125 85 96 83 82 62C70 44 67 21 80 21C93 21 90 44 78 62C64 83 35 85 31 68C27 50 60 57 82 74Q100 96 120 117';
  function knot() {
    const layer = (w, c, o) => `<path d="${AWAJI}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` stroke-opacity="${o}"` : ''}/>`;
    return `<svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <g transform="translate(1.2 2.2)">${layer(8.2, '#3B0A10', '.35')}</g>
      ${layer(7.6, '#5A1622', '.9')}
      ${layer(6.6, '#C9A24A')}${layer(4.6, '#FBF8F1')}${layer(2.6, '#D8B45E')}${layer(1, '#FFF4D6', '.9')}
      <circle cx="80" cy="66" r="2.2" fill="#FFF4D6" opacity=".5"/>
    </svg>`;
  }

  LCStories.define('s24', {
    title: '第八章 · あなたの名前の贈りもの',
    duration: 4500,
    bg: '#C1272D', ink: '#FBF8F1', tone: 'light',
    kitTone: 'red',
    html(d) {
      const tag0 = (d.christmas && d.christmas.tag) || { to: d.couple.to, from: d.couple.from };
      const tag = { to: tagName(tag0.to), from: tagName(tag0.from) };
      const no = (d.chapterNo && d.chapterNo.s24) || 8, num = KANJI_NO[no] || String(no);
      const seal = LCKit.hanko ? LCKit.hanko((d.couple && d.couple.kanji && d.couple.kanji[0]) || '結', { size: 'calc(6.4 * var(--du))', rot: -6, cls: 'wa-stamp', d: '2350ms' }) : '';
      return `
      <div class="k-scene tone-red s24">
        <div class="s24-cam">
          <div class="s24-paper" aria-hidden="true"><i class="wa-washi"></i></div>
          <p class="s24-num" aria-hidden="true">${num}</p>
          <div class="s24-flecks" aria-hidden="true">${[[14, 52, 0], [33, 61, -1.2], [84, 49, -2.1], [72, 68, -.6], [9, 74, -2.8], [90, 80, -1.6], [46, 30, -3.3], [24, 22, -.9]].map(([x, y, ph]) => `<i style="left:${x}%;top:${y}%;--k-phase:${ph}s"></i>`).join('')}</div>
          <div class="s24-band" aria-hidden="true"><i class="s24-band__sheen"></i></div>
          <p class="wa-chapter wa-tate-in s24-chap" style="--d:160ms;--k-dur:1.3s"><span class="wa-chapter__n">第${num}章</span><span class="wa-chapter__t">${COPY.chapterSub}</span></p>
          <div class="s24-frame">
            <div class="s24-foot">
              <h2 class="k-title k-words wa-sumi s24-title" style="--wd:1930ms;--ws:90ms" aria-label="${esc(COPY.titleLabel)}">${LCKit.wordsHTML(COPY.title)}</h2>
              <p class="k-lede k-up s24-lede" style="--d:2500ms">${esc(COPY.lede)}</p>
            </div>
          </div>
          <div class="s24-hang" role="img" aria-label="${esc(COPY.tagLabel(tag0.to, tag0.from))}">
            <div class="s24-sway"><div class="s24-swing">
              <span class="s24-string"></span>
              <div class="s24-tag">
                <span class="s24-tag__shadow"></span>
                <div class="s24-tag__body">
                  <i class="wa-washi"></i>
                  <span class="s24-tag__hole"></span>
                  <div class="s24-tag__txt wa-tate">
                    <p class="s24-tag__to"${fit(COPY.to(tag.to), 7.4, 4)}>${esc(COPY.to(tag.to))}</p>
                    <p class="s24-tag__from"${fit(COPY.from(tag.from), 4.6, 6)}>${esc(COPY.from(tag.from))}</p>
                  </div>
                  <span class="s24-tag__seal">${seal}</span>
                </div>
              </div>
            </div></div>
          </div>
          <div class="s24-bow" aria-hidden="true"><div class="s24-bow__pop">${knot()}</div></div>
          <span class="s24-knotpt" data-wipe-origin aria-hidden="true"></span>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // holding freezes the whole scene (cords, knot, tag)
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      // sound (times of s24.css): paper as the cords are drawn, the knot pops, the tag drops on its cord
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('wrap', { gain: 0.8 }), 0);
        ctx.later(() => ctx.sfx('pop', { gain: 0.7, rate: 0.85 }), 540);
        ctx.later(() => ctx.sfx('photo', { gain: 0.4, rate: 1.1 }), 1260);
      }
    },
  });
})();
