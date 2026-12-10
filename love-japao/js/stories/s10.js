/* Love Cupido · stories · s10 「第一章 · ふたりの道のり」 (和 edition)
   Chapter card on 山吹: the vertical brush label 「第一章」 top right, a giant brush 「一」 written left to right
   (clip reveal, like a single stroke of the fude), a tilted film strip of the six scenes of the journey
   (Japanese dates printed on the film edge, photos in a gold-sumi duotone) that slides in and keeps running,
   then the Mincho title and a line. Narrative: the strip is the journey that the next section opens scene by scene.
   Time (ms, t = 0 = start of the wipe): 一 stroke 120-1220, strip in 0-1090 and runs 19.2 s per loop,
   chapter label 60, title 880 (+80 per phrase), line 1400, seal 1650. Holding freezes the scene. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PHOTOS = new URL('../../assets/stories/photos/', SRC).href;

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    chapter: '第一章',
    chapterSub: '六つの場面',
    num: '一',
    title: 'ふたりの道のり',
    titleAria: '第一章 ふたりの道のり',
    lede: '出会った夜から今日まで。\nふたりを物語にした、六つの場面。',
  };
  /* the same six scenes of the next section (s11), in film order */
  const FRAMES = [
    { date: '2023-03-14', file: 'p02-festa-primeiro-oi.webp', focus: '50% 24%' },
    { date: '2023-06-12', file: 'p06-pedido-pizza.webp', focus: '50% 35%' },
    { date: '2024-03-14', file: 'p08-um-ano.webp', focus: '50% 42%' },
    { date: '2024-07-20', file: 'p09-cachoeira.webp', focus: '50% 55%' },
    { date: '2025-12-31', file: 'p20-reveillon.webp', focus: '50% 42%' },
    { date: '2026-03-14', file: 'p01-retrato.webp', focus: '50% 42%' },
  ];

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const edgeDate = (s) => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? `${y}年${m}月${d}日` : ''; };
  const KAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const kan = (n) => KAN[n] || (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n));
  // 「六つ」: native counter up to 九つ; 10+ in plain digits
  const tsu = (n) => (n >= 1 && n <= 9 ? `${KAN[n]}つの` : `${n}の`);

  /* buyer config: the timeline scenes (1 to 8), repeated in turn until the strip is full (6 frames) */
  function framesOf(d) {
    if (!d || !d.custom || !Array.isArray(d.timeline) || !d.timeline.length) return null;
    const tl = d.timeline, n = tl.length, out = [];
    for (let i = 0; i < Math.max(6, n); i++) { const t = tl[i % n]; out.push({ date: t.date, src: t.src, focus: t.focus || '50% 50%', k: (i % n) + 1 }); }
    return { list: out, n };
  }

  function frameHTML(f, i, hidden) {
    return `<div class="s10-fr"${hidden ? ' aria-hidden="true"' : ''}>
        <div class="s10-edge"><span>&#9656; ${esc(edgeDate(f.date))}</span><span class="s10-edge__n">${kan(f.k || i + 1)}</span></div>
        <div class="s10-ph"><img src="${esc(f.src || PHOTOS + f.file)}" alt="" decoding="async" draggable="false" style="object-position:${esc(f.focus)}"></div>
      </div>`;
  }

  LCStories.define('s10', {
    duration: 4500,
    html(d) {
      const cf = framesOf(d), frames = cf ? cf.list : FRAMES;
      const seq = frames.map((f, i) => frameHTML(f, i, false)).join('');
      const copy = frames.map((f, i) => frameHTML(f, i, true)).join('');
      const kanji = (d && d.couple && d.couple.kanji) || ['結', '陽'];
      // chapter number (the player renumbers when chapters are switched off)
      const no = (d && d.chapterNo && d.chapterNo.s10) || 1;
      const chapter = `第${kan(no)}章`, num = kan(no);
      const sub = cf ? `${tsu(cf.n)}場面` : COPY.chapterSub;
      const lede = cf ? `出会った日から今日まで。
ふたりを物語にした、${tsu(cf.n)}場面。` : COPY.lede;
      const y0 = d && d.start ? new Date(d.start).getFullYear() : 2023, y1 = (d && d.year) || 2026;
      // more than 6 frames: one loop of the strip takes the same time per frame
      const reelStyle = frames.length > 6 ? ` style="animation-duration:${(19.2 * frames.length / 6).toFixed(1)}s"` : '';
      return `
      <div class="k-scene tone-yellow s10">
        <i class="wa-washi" aria-hidden="true"></i>
        <div class="s10-cam">
          <p class="k-kicker k-kicker--ink k-up s10-kick" style="--d:180ms;--k-dy:2cqw"><span>${y0}</span>${y1 > y0 ? `<i class="wa-ink-in" style="--d:520ms"></i><span>${y1}</span>` : ''}</p>
          <p class="wa-chapter wa-tate-in s10-chap" style="--d:260ms;--k-dur:1300ms"><span class="wa-chapter__n">${chapter}</span><span class="wa-chapter__t">${esc(sub)}</span></p>
          <p class="s10-num" aria-hidden="true"><span class="s10-num__g">${num}</span></p>
          <div class="s10-strip" aria-hidden="true">
            <div class="s10-film"><div class="s10-reel"${reelStyle}>${seq}${copy}</div></div>
          </div>
          <div class="k-foot-block s10-foot">
            <h2 class="k-title k-words wa-sumi s10-title" style="--wd:880ms;--ws:80ms;--k-wdur:750ms" aria-label="${esc(chapter + ' ' + COPY.title)}">${LCKit.wordsHTML(COPY.title)}</h2>
            <p class="k-lede k-up s10-lede" style="--d:1400ms;--k-dy:2.6cqw">${esc(lede).replace(/\n/g, '<br>')}</p>
            ${LCKit.hanko(kanji, { size: '12.5cqw', cls: 'wa-stamp s10-seal', d: '1650ms', rot: -5, solid: true })}
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // holding freezes everything (the strip too)
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      // sound: the film strip slides in with a projector's rattle; the seal is pressed
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('projector', { gain: 0.75 }), 120);
        ctx.later(() => ctx.sfx('stamp', { gain: 0.6 }), 1700);
      }
    },
  });
})();
