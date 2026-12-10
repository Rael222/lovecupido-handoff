/* Love Cupido · stories · s34 · 今年のカード (auto, 9.1 s)
   和 · edição japonesa: o ano inteiro num cartão de 和紙 (papelaria fina) pousado sobre o 江戸紫 com 青海波: ele é
   distribuído na mesa e montado peça por peça — o painel 紺 com 麻の葉 em 金, a lua dourada, o ano 2026 em 明朝
   empilhado algarismo por algarismo (縦書き) com 「令和八年」 ao lado, a foto (花火) subindo na janela, as duas
   listas (名場面 · ふたりの場所) com números em kanji, os minutos contando, o 主題歌, o selo 結陽 e a linha da marca.
   Pronto, flutua em 3D e um brilho segue a inclinação, como um cartão de verdade na mão.
   Motion (t = 0 = start of the sakura wipe):
     0 card op 0 -> 1, translateY 20.5u rotate 4deg -> 0 / -1.5deg (spring ~800) · 0 scene settles
     50 kicker · 150 紺 panel (scale .94 -> 1) · 300/390/480/570 digits 2-0-2-6 drop into the column
     350 gold moon (scale 1.4 -> 1, 1100) · 550 photo rises in its window (800), image 1.17 -> 1 (4.5 s) · 700 令和八年
     1100 / 1200 list labels, 1200 + 70n / 1300 + 70n items · 1200 asanoha drifts (one tile / 14 s)
     1800 minutes block + count-up (1500, house) · 1950 song · 2200 foot · 2400 結陽 seal pressed
     2600 -> 3D float: rotateY ±6.4deg / rotateX -3.2..+1.2deg, 7.6 s period, gloss follows the tilt. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;

  /* ---------- copy (ja) ---------- */
  const COPY = {
    kicker: '今年のカード',
    moments: '名場面',
    places: 'ふたりの場所',
    minutes: 'いっしょにいた時間',
    unit: '分',
    song: '主題歌',
    line: 'ふたりの一年を、一枚に。',
    era: (y) => (y >= 2019 ? `令和${LCKit.kanjiNum(y - 2018)}年` : ''),
    card: (y, names) => `${names}の${y}年のカード`,
  };
  const PHOTO = ['p20-reveillon.webp', '50% 40%', '花火の下、おでこを寄せあうふたり'];
  const MOMENT_IDX = [0, 3, 4, 6];                       // timeline entries shown in 名場面
  const PLACE_IDX = [0, 2, 4];                           // places entries shown in ふたりの場所

  const preload = () => { if (window.LCStoriesData && window.LCStoriesData.custom) return; const i = new Image(); i.decoding = 'async'; i.src = PH + PHOTO[0]; };
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 5000 }); else setTimeout(preload, 2500);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HEART = 'M50 78 L27 55 A15.5 15.5 0 0 1 50 33.5 A15.5 15.5 0 0 1 73 55 Z';
  const kan = (n) => (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n));

  LCStories.define('s34', {
    title: '今年のカード',
    duration: 9100,
    bg: '#4F3A87', ink: '#FBF8F1', tone: 'light',
    band: '#2A1E4F', band2: '#B3A9D8', wipe: 'sakura', transition: 'wipe', controls: 'pause',
    kitTone: 'violet',
    html(d) {
      const tl = d.timeline || [], pl = d.places || [];
      // a buyer's lists: their first moments / places when they have fewer than the demo picks from
      const mIdx = d.custom && tl.length < 7 ? [0, 1, 2, 3] : MOMENT_IDX;
      const pIdx = d.custom && pl.length < 5 ? [0, 1, 2] : PLACE_IDX;
      const moments = mIdx.map((i) => tl[i]).filter((e) => e && e.title).map((e) => e.title);
      const places = pIdx.map((i) => pl[i]).filter(Boolean).map((p) => {
        const full = p.spot ? `${p.name}・${p.spot}` : p.name;
        return full.length <= 8 ? full : p.name;
      });
      const yearN = +(d.year || new Date().getFullYear());
      const year = String(yearN);
      const digits = year.split('').map((ch, i) => `<span class="s34-dg" style="--i:${i}">${esc(ch)}</span>`).join('');
      const list = (cls, label, items, d0) => `
        <div class="s34-list ${cls}">
          <p class="s34-label" style="--d:${d0}ms">${esc(label)}</p>
          <ol>${items.map((t, i) => `<li style="--d:${d0 + 100 + i * 70}ms"><span class="s34-rank">${esc(kan(i + 1))}</span><span class="s34-item">${esc(t)}</span></li>`).join('')}</ol>
        </div>`;
      const link = ((d.summary && d.summary.link) || 'lovecupido.com').toUpperCase();
      const kanji = (d.couple && d.couple.kanji) || ['結', '陽'];
      const mins = (d.n && d.n.minutes) || 0;
      const photo = d.custom && d.yearCard && d.yearCard.photo
        ? [d.yearCard.photo, d.yearCard.focus || '50% 40%', d.yearCard.alt || '']
        : [PH + PHOTO[0], PHOTO[1], PHOTO[2]];
      return `
<div class="s34-scene">
  <div class="s34-bg"></div>
  <div class="s34-wavebox" aria-hidden="true"><i class="s34-wave wa-seigaiha wa-drift"></i></div>
  ${window.LCKit && LCKit.petalsHTML ? LCKit.petalsHTML({ count: 9, seed: 34, size: [.6, 1.05], dur: [12, 18], wind: -12, opacity: [.55, .8], cls: 's34-petals', z: 0 }) : ''}
  <div class="s34-settle">
    <p class="s34-kicker">${esc((d.yearCard && d.yearCard.title) || COPY.kicker)}</p>
    <div class="s34-pos">
      <div class="s34-tilt">
        <div class="s34-wrap">
          <article class="s34-card" aria-label="${esc(COPY.card(year, d.couple.names))}">
            <i class="wa-washi"></i>
            <div class="s34-frame">
              <span class="s34-checker wa-asanoha"></span>
              <span class="s34-rings"></span>
            </div>
            <p class="s34-era" aria-hidden="true">${esc(COPY.era(yearN))}</p>
            <div class="s34-photo"><img src="${esc(photo[0])}" alt="${esc(photo[2])}" style="object-position:${esc(photo[1])}" decoding="async"></div>
            <div class="s34-year" aria-label="${esc(year + '年')}"><span class="s34-yeartext" aria-hidden="true">${digits}</span></div>
            <span class="s34-seal">${LCKit.hanko(kanji, { size: '13cqw', rot: -6, solid: true, cls: 'wa-stamp', d: '2400ms' })}</span>
            <div class="s34-lists">
              ${list('s34-list--a', COPY.moments, moments, 1100)}
              ${list('s34-list--b', COPY.places, places, 1200)}
            </div>
            <div class="s34-stats">
              <div class="s34-stat s34-stat--min"><p class="s34-slabel">${esc(COPY.minutes)}</p><p class="s34-big s34-count"><span class="s34-csz" aria-hidden="true">${esc(d.fmt.nf(mins))}<small>${esc(COPY.unit)}</small></span><span class="s34-cv-wrap"><span class="s34-cv">${esc(d.fmt.nf(mins))}</span><small>${esc(COPY.unit)}</small></span></p></div>
              <div class="s34-stat s34-stat--song"><p class="s34-slabel">${esc(COPY.song)}</p><p class="s34-big s34-songt">${esc(d.song.title)}</p></div>
            </div>
            <div class="s34-foot">
              <svg class="s34-mark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/><path d="${HEART}"/></svg>
              <span class="s34-line">${esc((d.yearCard && d.yearCard.line) || COPY.line)}</span>
              <span class="s34-link">${esc(link)}</span>
            </div>
            <span class="s34-gloss" aria-hidden="true"></span>
          </article>
        </div>
      </div>
    </div>
  </div>
</div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      // sound: the card is dealt onto the table, the year digits stack one by one, a faint gloss when it floats
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('deal', { gain: 0.95 }), 60);
        [300, 390, 480, 570].forEach((ms) => ctx.later(() => ctx.sfx('tile', { gain: 0.4 }), ms + 120));
        ctx.later(() => ctx.sfx('shimmer', { gain: 0.6 }), 2600);
      }
      // minutes count-up on the story clock (deterministic, pause-safe): 0 -> N from 1800 ms, 1500 ms, house ease
      const n = (ctx.d.n && ctx.d.n.minutes) || 0;
      const cv = el.querySelector('.s34-cv');
      const ease = (window.LCKit && LCKit.ease && LCKit.ease.out) || ((p) => 1 - Math.pow(1 - p, 4));
      if (cv && !ctx.reduced) {
        let last = '';
        const put = (v) => { const s = ctx.d.fmt.nf(Math.round(v)); if (s !== last) { cv.textContent = s; last = s; } };
        put(0);
        const id = ctx.frame((dt, t) => {
          const p = Math.min(1, Math.max(0, (t - 1800) / 1500));
          put(n * ease(p));
          if (p >= 1) ctx.clear(id);
        });
      }
      const tilt = el.querySelector('.s34-tilt'), gloss = el.querySelector('.s34-gloss');
      if (!tilt || !gloss || ctx.reduced) return;
      // 3D float from 2.6 s: amplitude eases in, rotateY leads, rotateX follows (reference Lissajous), gloss rides it
      const T0 = 2600, P = 7600, Z = 3850;
      const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
      ctx.frame((dt, t) => {
        if (t < T0) return;
        const env = smooth(T0, 5000, t);
        const s = Math.sin(2 * Math.PI * (t - Z) / P);
        const ry = -6.4 * s * env, rx = (-0.96 - 2.2 * s) * env;
        tilt.style.transform = `perspective(282cqw) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        gloss.style.opacity = (0.2 * env + 0.06 * Math.abs(ry)).toFixed(3);
        gloss.style.transform = `translateX(${(-0.75 * ry).toFixed(2)}%)`;
      });
    },
  });
})();
