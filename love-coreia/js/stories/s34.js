/* Love Cupido · 연말결산 · s34 · 올해의 카드 (auto, 9.1 s)
   한국판: 색동 테두리 (천천히 흐름), 액자 뒤로 피어나는 무궁화, 다홍 연도, 금박·연분홍 붓선, 한국어 목록과 ko-KR 숫자.
   The whole year in one share card: it is dealt onto the violet table (rises, overshoots a hair, settles tilted),
   then gets built piece by piece: the op-art frame, the red year stacked digit by digit, the rings, the photo rising
   inside the frame, the two top lists, the minutes counting up, the song, the brand line. Once complete it floats
   in 3D and a gloss streak follows the tilt, like a real card in the hand.
   Motion (reference-measured, t = 0 = start of the heart wipe):
     0 card op 0 -> 1, translateY 20.5u rotate 4deg -> 0 / -1.5deg (spring ~800, 2 % overshoot) · 0 scene settles
     50 kicker · 150 op-art frame (scale .94 -> 1) · 300/390/480/570 digits 2-0-2-6 (spring 750)
     350 rings (scale 1.56 -> 1, 1100) · 550 photo rises in its window (800, .76,0,.24,1), image 1.17 -> 1 (4.5 s)
     1100 / 1200 list labels, 1200 + 70n / 1300 + 70n items · 1200 checker starts drifting (7.2cw / 6 s)
     1800 minutes block + count-up (1500, house) · 1950 song · 2200 foot
     2600 -> 3D float: rotateY ±6.4deg / rotateX -3.2..+1.2deg, 7.6 s period, gloss follows the tilt. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;

  /* ---------- copy ---------- */
  const COPY = {
    moments: '올해의 순간들',
    places: '우리가 간 곳',
    minutes: '함께한 시간 · 분',
    song: '올해의 BGM',
    days: '함께한 날',
    card: (year, names) => `${year}년의 카드 · ${names}`,
  };
  const PHOTO = ['p01-retrato.webp', '50% 38%', '볼을 맞대고 웃는 하린과 도윤'];
  const MOMENT_IDX = [0, 3, 4, 6];                       // timeline entries shown in "Melhores momentos"
  const PLACE_IDX = [0, 2, 4];                           // places entries shown in "Nossos lugares"

  const preload = () => { if (window.LCStoriesData && window.LCStoriesData.custom) return; const i = new Image(); i.decoding = 'async'; i.src = PH + PHOTO[0]; };
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 5000 }); else setTimeout(preload, 2500);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HEART = 'M50 78 L27 55 A15.5 15.5 0 0 1 50 33.5 A15.5 15.5 0 0 1 73 55 Z';

  LCStories.define('s34', {
    title: '올해의 카드',
    duration: 9100,
    bg: '#5A3D8F', ink: '#FBF1E6', tone: 'light',
    band: '#2A1A4A', band2: '#CBB7E3', wipe: 'flower', transition: 'wipe', controls: 'pause',
    kitTone: 'violet',
    html(d) {
      const tl = d.timeline || [], pl = d.places || [];
      const C = !!d.custom, on = d.enabled || {};
      const place = (p) => (p.spot ? `${p.name} ${p.spot.split(' ')[0]}` : p.name);
      // a buyer's lists: their first moments / places (the demo picks its own highlights); chapters off -> photo moments / the city
      const moments = !C ? MOMENT_IDX.map((i) => tl[i]).filter(Boolean).map((e) => e.title)
        : (on.timeline !== false ? tl.slice(0, 4).map((e) => e.title) : (d.moments || []).slice(0, 4).map((m) => m.title)).filter(Boolean);
      const places = !C ? PLACE_IDX.map((i) => pl[i]).filter(Boolean).map(place)
        : on.places !== false ? pl.slice(0, 3).map(place) : [d.dayOne.city || d.couple.city];
      const photo = C && d.yearCard && d.yearCard.photo
        ? [d.yearCard.photo, d.yearCard.focus || '50% 40%', d.yearCard.alt || '']
        : [PH + PHOTO[0], PHOTO[1], PHOTO[2]];
      // no song in the buyer's gift: the second stat becomes the day count
      const noSong = C && d.song && d.song.none;
      const stat2 = noSong ? [COPY.days, `D+${d.fmt.nf((d.n && d.n.dDay) || 1)}`] : [COPY.song, d.song.title];
      const year = String(d.year || new Date().getFullYear());
      const digits = year.split('').map((ch, i) => `<span class="s34-dg" style="--i:${i}">${esc(ch)}</span>`).join('');
      const list = (cls, label, items, d0) => `
        <div class="s34-list ${cls}">
          <p class="s34-label" style="--d:${d0}ms">${esc(label)}</p>
          <ol>${items.map((t, i) => `<li style="--d:${d0 + 100 + i * 70}ms"><span class="s34-rank">${i + 1}</span><span class="s34-item">${esc(t)}</span></li>`).join('')}</ol>
        </div>`;
      const link = ((d.summary && d.summary.link) || 'lovecupido.com').toUpperCase();
      return `
<div class="s34-scene">
  <div class="s34-bg"></div>
  <div class="s34-settle">
    <div class="s34-kickrow"><p class="s34-kicker">${esc((d.yearCard && d.yearCard.title) || `${year}년의 카드`)}</p><p class="s34-kline">${esc((d.yearCard && d.yearCard.line) || '')}</p></div>
    <div class="s34-pos">
      <div class="s34-tilt">
        <div class="s34-wrap">
          <article class="s34-card" aria-label="${esc(COPY.card(year, d.couple.names))}">
            <div class="s34-frame">
              <span class="s34-checker"></span>
              <span class="s34-rings"><span class="s34-mg">${LCKit.kr.svg.mugunghwa}</span></span>
            </div>
            <div class="s34-photo"><img src="${esc(photo[0])}" alt="${esc(photo[2])}" style="object-position:${esc(photo[1])}" decoding="async"></div>
            <div class="s34-year" aria-label="${esc(year)}"><span class="s34-yeartext" aria-hidden="true">${digits}</span>
              <svg class="s34-scrib" viewBox="0 0 90 600" aria-hidden="true" preserveAspectRatio="none">
                <path class="s34-sd" d="M14 132 C 50 170, 28 248, 64 314 S 26 436, 58 528"/>
                <path class="s34-sc" d="M60 84 C 16 136, 84 206, 38 270 S 74 390, 24 476"/>
                <path class="s34-sd" d="M8 392 C 44 352, 82 424, 42 470"/>
                <path class="s34-sc" d="M24 52 C 66 38, 46 112, 78 142"/>
              </svg>
            </div>
            <div class="s34-lists">
              ${list('s34-list--a', COPY.moments, moments, 1100)}
              ${list('s34-list--b', COPY.places, places, 1200)}
            </div>
            <div class="s34-stats">
              <div class="s34-stat s34-stat--min"><p class="s34-slabel">${esc(COPY.minutes)}</p><p class="s34-big s34-count"><span class="s34-csz" aria-hidden="true">${esc(d.fmt.nf((d.n && d.n.minutes) || 0))}</span><span class="s34-cv">${esc(d.fmt.nf((d.n && d.n.minutes) || 0))}</span></p></div>
              <div class="s34-stat s34-stat--song"><p class="s34-slabel">${esc(stat2[0])}</p><p class="s34-big s34-songt">${esc(stat2[1])}</p></div>
            </div>
            <div class="s34-foot">
              <svg class="s34-mark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/><path d="${HEART}"/></svg>
              <span>${esc(link)}</span>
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
        // ambient: 무궁화 petals drifting over the violet table, behind the card
        LCKit.kr.petals(el.querySelector('.s34-scene'), { n: 10, kind: 'mg', seed: 34, size: [1.8, 3.2], dur: [10, 15], z: 0 });
        // payoff: when the minutes stop rolling, 색동 ribbons pop out of the number
        ctx.later(() => {
          const m = el.querySelector('.s34-stat--min'), r = m.getBoundingClientRect(), b = el.getBoundingClientRect();
          LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height * .6 - b.top) / b.height * 100).toFixed(1) + '%', n: 24, kind: 'ribbon', spread: 34, ctx });
          ctx.sfx('pop', { gain: 0.5 });
        }, 3250);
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
