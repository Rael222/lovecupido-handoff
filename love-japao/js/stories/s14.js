/* Love Cupido · Retrospectiva · tela 14 · 第三章「ふたりだけのこと」 (和 edition)
   Chapter card on 藤: three tall washi envelopes (和封筒, seen from the back: top flap, centre seam, the sender's
   name written vertically) are dealt one by one; on each, a brush writes 「〆」 across the flap — the way a Japanese
   letter is sealed — and the front one also receives ゆい's small vermilion seal. The
   vertical chapter label 「第三章」, then the Mincho title rises phrase by phrase.
   The 〆 of the front envelope marks the origin of the sakura iris that opens tela 15 (data-wipe-origin).
   Everything is CSS (free pause); the JS only builds the markup.
   Times (ms, t = 0 = start of the wipe): deal 10 / 315 / 638 · 〆 445 / 768 / 1083 · seal 1300 · title 1456 + 67n ·
   lede 1950. */
(() => {
  'use strict';

  const COPY = {
    chapter: '第三章',
    chapterSub: 'ふたりだけのこと',
    kicker: '三通の手紙',
    title: 'ふたりにしか\n通じないことば',
    titleLabel: '第三章 ふたりにしか通じないことば',
    lede: '封をしたのは、ふたりだけのひみつ。',
    shime: '〆',
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function letter(i, from, kanji) {
    return `<div class="s14-letter s14-l${i}">
      <div class="s14-env s14-env--${i}">
        <span class="s14-paper"><i class="wa-washi"></i></span>
        <span class="s14-seam"></span>
        <span class="s14-flap"><span class="s14-flap__face"></span></span>
        <span class="s14-from">${esc(from)}</span>
        <span class="s14-shime s14-shime--${i}" style="--bd:${[445, 768, 1083][i]}ms"${i === 2 ? ' data-wipe-origin' : ''}><span class="s14-shime__g">${COPY.shime}</span></span>
        ${i === 2 ? LCKit.hanko(kanji, { size: 'calc(var(--ew) * .16)', cls: 'wa-stamp s14-hanko', d: '1300ms', rot: -3 }) : ''}
      </div>
    </div>`;
  }

  LCStories.define('s14', {
    title: '第三章 · ふたりだけのこと',
    duration: 4500,
    bg: '#B3A9D8', ink: '#1D1438', tone: 'dark',
    kitTone: 'lilac',
    html(d) {
      const c = (d && d.couple) || {};
      const from = c.from || c.a || 'ゆい';
      const kanji = (c.kanji && c.kanji[0]) || '結';
      // chapter number (the player renumbers when chapters are switched off)
      const KAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
      const no = (d && d.chapterNo && d.chapterNo.s14) || 3;
      const chapter = `第${KAN[no] || no}章`;
      return `
      <div class="k-scene tone-lilac s14">
        <i class="wa-washi s14-washi" aria-hidden="true"></i>
        ${LCKit.petalsHTML({ count: 9, seed: 14, size: [0.55, 0.95], dur: [12, 18], wind: -10, opacity: [0.6, 0.92], colors: [['#FBF8FE', '#DCD0F2'], ['#FFFFFF', '#E6DCF5'], ['#F1EAFA', '#8E77C9']], cls: 's14-petals', z: 1 })}
        <p class="wa-chapter wa-tate-in s14-chap" style="--d:120ms;--k-dur:1.3s"><span class="wa-chapter__n">${chapter}</span><span class="wa-chapter__t">${COPY.chapterSub}</span></p>
        <div class="s14-frame">
          <p class="k-kicker k-kicker--ink wa-ink-in s14-kick" style="--d:200ms;--k-dur:1s"><span>${COPY.kicker}</span><i aria-hidden="true"></i></p>
          <div class="s14-table" aria-hidden="true"><div class="s14-float">${letter(0, from, kanji)}${letter(1, from, kanji)}${letter(2, from, kanji)}</div></div>
          <div class="s14-foot">
            <h2 class="k-title s14-title k-words wa-sumi" style="--wd:1456ms;--ws:67ms" aria-label="${esc(COPY.titleLabel.replace(COPY.chapter, chapter))}">${LCKit.wordsHTML(COPY.title)}</h2>
            <p class="k-lede s14-lede wa-ink-in" style="--d:1950ms;--k-dur:1.1s">${esc(COPY.lede)}</p>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // sound (times of s14.css): each envelope is dealt from the corner, a soft paper sound as each 〆 is brushed,
      // and the small seal is pressed on the front one
      if (!ctx.reduced) {
        [10, 315, 638].forEach((d, i) => ctx.later(() => ctx.sfx('deal', { gain: 0.8 + 0.08 * i }), d + 140));
        [445, 768, 1083].forEach((d) => ctx.later(() => ctx.sfx('page', { gain: 0.35, rate: 1.25 }), d + 40));
        ctx.later(() => ctx.sfx('stamp', { gain: 0.6, rate: 1.05 }), 1380);
      }
    },
  });
})();
