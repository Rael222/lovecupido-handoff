/* Love Cupido · Retrospectiva · tela 14 · 제3장 · "우리 둘만"
   Lilac chapter card: three 한지 envelopes (연분홍 / 미색 / 옥색) are dealt one by one from the corner, each gets a
   다홍 wax seal pressed with a 무궁화 that stamps down on its 매듭 cord, and a little 노리개 tassel sways under it;
   then the title rises word by word.
   The front seal marks the origin of the 무궁화 (flower) wipe that opens tela 15 (data-wipe-origin).
   Everything in CSS (free pause); the JS only builds the markup (envelopes and seals drawn in SVG/CSS). */
(() => {
  'use strict';

  const COPY = {
    kicker: (n) => `제${n}장`,
    num: (n) => String(n).padStart(2, '0'),
    title: '우리 둘만\n아는 이야기',
    titleLabel: '우리 둘만 아는 이야기',
    lede: '한지 봉투 세 통, 그 안에 우리만 아는 비밀이 하나씩.',
    to: (d) => `${(d && d.couple && d.couple.to) || '도윤'}에게`,
  };
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- wax seal (same drawing in tela 15): irregular 다홍 wax blob, pressed disc, 무궁화 relief ---------- */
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
  const PETAL = 'M0,-4C-10,-14 -24,-33 -12,-44C-6,-49 6,-49 12,-44C24,-33 10,-14 0,-4Z';
  const FLOWER = `${[0, 1, 2, 3, 4].map((i) => `<path d="${PETAL}" transform="rotate(${i * 72})"/>`).join('')}<circle r="10"/>`;
  function seal(uid) {
    const g = `lc14w${uid}`, d = `lc14d${uid}`, e = `lc14e${uid}`;
    return `<svg class="s14-seal__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${g}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#F0606A"/><stop offset=".42" stop-color="#C8283A"/><stop offset=".82" stop-color="#8E1424"/><stop offset="1" stop-color="#6E0E1A"/></radialGradient>
        <radialGradient id="${d}" cx="50%" cy="46%" r="58%"><stop offset="0" stop-color="#BE2232"/><stop offset="1" stop-color="#9C1626"/></radialGradient>
        <linearGradient id="${e}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5A0A14" stop-opacity=".75"/><stop offset=".55" stop-color="#5A0A14" stop-opacity="0"/><stop offset="1" stop-color="#FFA0A6" stop-opacity=".55"/></linearGradient>
      </defs>
      <path d="${BLOB}" fill="#3A0610" opacity=".22" transform="translate(1.6 3.8)"/>
      <path d="${BLOB}" fill="url(#${g})"/>
      <path d="${BLOB}" fill="none" stroke="#FFB4B8" stroke-opacity=".32" stroke-width=".9"/>
      <circle cx="50" cy="50" r="30.5" fill="url(#${d})"/>
      <circle cx="50" cy="50" r="30.5" fill="none" stroke="url(#${e})" stroke-width="2.6"/>
      <circle cx="50" cy="50" r="27" fill="none" stroke="#FFC2C5" stroke-opacity=".24" stroke-width=".8" stroke-dasharray="1.4 1.6"/>
      <g transform="translate(50 52) scale(.46)" fill="#5A0A14" opacity=".7">${FLOWER}</g>
      <g transform="translate(49.5 49.3) scale(.46)" fill="#FF9DA3" opacity=".45">${FLOWER}</g>
      <g transform="translate(50 50.5) scale(.46)" fill="#D8303F">${FLOWER}</g>
      <circle cx="50" cy="50.5" r="3.2" fill="#F2BE3C" opacity=".85"/>
      <ellipse cx="34" cy="27.5" rx="8.5" ry="4.2" transform="rotate(-32 34 27.5)" fill="#fff" opacity=".2"/>
      <ellipse cx="29.6" cy="33.8" rx="2.2" ry="1.2" transform="rotate(-32 29.6 33.8)" fill="#fff" opacity=".28"/>
    </svg>`;
  }

  function letter(i, to) {
    // long names: the pen line shrinks so it stays on the envelope, left of the seal
    const len = Array.from(to).length, fs = len > 6 ? ` style="font-size:calc(var(--ew) * ${(0.118 * Math.max(0.5, 6 / len)).toFixed(3)})"` : '';
    return `<div class="s14-letter s14-l${i}">
      <div class="s14-env">
        <span class="s14-paper"></span>
        <span class="s14-frameline"></span>
        <span class="s14-to"${fs}>${esc(to)}</span>
        <span class="s14-flap"><span class="s14-flap__shade"></span><span class="s14-flap__face"></span></span>
        <span class="s14-cord s14-cord--l"></span><span class="s14-cord s14-cord--r"></span>
        <span class="s14-tassel"><span class="k-tassel" style="--k-phase:${-0.7 * i}s">${LCKit.kr.svg.norigae}</span></span>
        <span class="s14-seal s14-seal--${i}"${i === 2 ? ' data-wipe-origin' : ''}>${seal(i)}</span>
      </div>
    </div>`;
  }

  LCStories.define('s14', {
    title: '3장 · 우리 둘만',
    duration: 4500,
    bg: '#B8A2FF', ink: '#150838', tone: 'dark',
    kitTone: 'lilac',
    html(d) {
      const to = COPY.to(d), no = (d && d.chapterNo && d.chapterNo.s14) || 3;
      return `
      <div class="k-scene tone-lilac s14">
        <span class="s14-tex" aria-hidden="true"></span>
        <span class="k-kglow s14-glow" aria-hidden="true"></span>
        <p class="k-num-outline k-card-num s14-num" aria-hidden="true">${COPY.num(no)}</p>
        <div class="s14-frame">
          <p class="k-kicker k-kicker--ink k-fade s14-kick" style="--d:50ms">${esc(COPY.kicker(no))}</p>
          <div class="s14-table" aria-hidden="true"><div class="s14-float">${letter(0, to)}${letter(1, to)}${letter(2, to)}</div></div>
          <div class="s14-foot">
            <h2 class="k-title s14-title k-words" style="--wd:1456ms;--ws:67ms" aria-label="${esc(COPY.titleLabel)}">${LCKit.wordsHTML(COPY.title)}</h2>
            <p class="k-lede s14-lede k-fade" style="--d:1950ms">${esc(COPY.lede)}</p>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      /* motion pass: 무궁화 petals drift over the lilac; when the front seal lands, petals burst from it */
      if (!ctx.reduced) {
        LCKit.kr.petals(el.querySelector('.s14'), { n: 9, kind: 'mg', seed: 14, z: 1, size: [2, 3.4] });
        ctx.later(() => {
          const sc = el.querySelector('.s14'), o = el.querySelector('.s14-seal--2'), r = sc.getBoundingClientRect(), q = o.getBoundingClientRect();
          if (!r.width) return;
          LCKit.kr.burst(sc, { x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((q.top + q.height / 2 - r.top) / r.height * 100).toFixed(1) + '%', n: 18, kind: 'petal', spread: 30, colors: ['#F6B9CB', '#F9D3DE', '#EE9AB4', '#F2BE3C'], ctx });
        }, 1200);
      }
      // sound (times of s14.css): each envelope is dealt from the corner, each wax seal stamps down on it
      if (!ctx.reduced) {
        [10, 315, 638].forEach((d, i) => ctx.later(() => ctx.sfx('deal', { gain: 0.8 + 0.08 * i }), d + 140));
        [445, 768, 1083].forEach((d) => ctx.later(() => ctx.sfx('stamp', { gain: 0.7, rate: 0.85 }), d + 100));
      }
    },
  });
})();
