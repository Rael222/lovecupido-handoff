/* Love Cupido · 연말결산 · s33 · 엔딩 크레딧 -> "절찬 상영 중" (auto, 8.2 s)
   한국판: 한국 영화 엔딩 크레딧 (주연·제작·각본·음악·촬영지…), 포스터는 "절찬 상영 중" + 관람 등급 배지 + K-드라마 글로우.
   (아래 원래 설명의 타이밍 그대로)
   The film of Bia & Léo ends like a film: the end credits roll up (cast, a strip of their photos, soundtrack,
   locations, scenes, chapters, premiere, running time, a closing line), fade, and the poster of the film that is
   still showing appears: "EM CARTAZ", a black-and-white still that zooms in a cinema screen opening from the
   middle, the handwritten dedication and the next session (the next anniversary).
   Motion (reference-measured, t = 0 = start of the circle wipe; all CSS, see s33.css):
     0 scene settles (scale 1.044 -> 1) · 0 / 150 star names rise from their masks · 0 "Estrelando" slides in
     420 "&" pops · 0-4300 film strip pans (linear) and the whole roll drifts in depth · 0-4100 projector flicker
     693 -> 4163 the roll scrolls up (in-out sine, 3470 ms) · 4098 credits fade (300)
     4230 title width opens (scaleX .74 -> 1, then slowly condenses) · 4259 / 4390 "EM" / "CARTAZ" rise
     4360 top row · 4480 screen opens from the middle (800, expo-out), still zooms 1.14 -> 1.08 -> 1.11
     4860 "Próxima sessão" · 5030 date · 5220 years · 5440 signature written (1130, .7,0,.2,1)
   The heart wipe into s34 grows from the title (data-wipe-origin). */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;

  /* ---------- copy (story-specific; names, dates and places come from LCStoriesData) ---------- */
  const COPY = {
    starring: '주연',
    giftBy: '제작',
    script: '각본',
    soundtrack: '음악',
    locations: '촬영지',
    scenes: '명장면',
    thanks: '특별히 감사한 분',
    premiere: '개봉',
    runtime: '상영 시간',
    closing: ['NG 없이.', '대역 없이.'],
    rating: '전체',
    ratingLabel: '전체 관람가',
    session: (t) => `${t} 상영`,
    sessionNone: '특별 상영',                  // a buyer's day one without a time of day
    since: (s) => `${s} 개봉`,
    title: ['절찬', '상영 중'],
    next: '다음 상영',
    together: (n) => `${n}주년 기념 상영`,
    morePlaces: (n) => `외 ${n}곳`,
    moreScenes: (n) => `외 ${n}장면`,
  };
  const credit = (d, role, alt) => { const r = (d.credits || []).find((c) => c[0] === role); return r ? r[1] : alt; };
  // the film strip: their story in five frames, in order (photo manifest, B&W on screen)
  const STRIP = [
    ['p02-festa-primeiro-oi.webp', '50% 24%'],
    ['p03-primeiro-cafe.webp', '50% 40%'],
    ['p04-praia-do-forte.webp', '50% 40%'],
    ['p12-show.webp', '50% 35%'],
    ['p19-selfie.webp', '50% 40%'],
  ];
  const STILL = ['p22-cinema.webp', '50% 52%', '비 오는 밤, 우산 하나를 같이 쓴 하린과 도윤'];

  /* a buyer's film: the strip and the still come from their photos (1-10, repeated in turn) */
  function reel(d) {
    if (!d || !d.custom) return { strip: STRIP.map(([f, pos]) => [PH + f, pos]), still: [PH + STILL[0], STILL[1], STILL[2]] };
    const PL = (d.photoList && d.photoList.length) ? d.photoList : [d.photos.casal];
    const strip = Array.from({ length: STRIP.length }, (_, i) => { const p = PL[i % PL.length]; return [p.src, p.focus || '50% 50%']; });
    const s = PL[PL.length - 1];
    return { strip, still: [s.src, s.focus || '50% 50%', s.alt || ''] };
  }
  /* the buyer's own credits (의상, 특수효과…): what d.credits has beyond the standard rows */
  const STD = ['제작', '주연', '각본', '음악', '촬영지', 'Love Cupido'];
  const extraCredits = (d) => (d.credits || []).filter((x) => x && x[0] && x[1] && STD.indexOf(x[0]) < 0).slice(0, 3);

  // warm the cache once the page is idle, so the strip and the still are decoded before the story is reached
  const preload = () => (window.LCStoriesData && window.LCStoriesData.custom) || STRIP.map((s) => s[0]).concat(STILL[0]).forEach((f) => { const i = new Image(); i.decoding = 'async'; i.src = PH + f; });
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 5000 }); else setTimeout(preload, 2500);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');

  function row(role, valueHTML, cls) {
    return `<div class="s33-row${cls ? ' ' + cls : ''}"><span class="s33-role">${esc(role)}</span><span class="s33-val">${valueHTML}</span></div>`;
  }
  const names = (list) => list.map((t) => `<span class="s33-name">${esc(t)}</span>`).join('');

  LCStories.define('s33', {
    title: '엔딩 크레딧',
    duration: 8200,
    bg: '#15131A', ink: '#FBF1E6', tone: 'light',
    band: '#C8283A', wipe: 'circle-tl', transition: 'wipe', controls: 'pause',
    kitTone: 'black',
    html(d) {
      const c = d.couple, n = d.n || {};
      const S = d.start;
      const sinceShort = d.fmt.full(S);
      const places = d.places || [];
      const pick = [0, 2, places.length - 1].filter((k, i, a) => a.indexOf(k) === i).map((k) => places[k]).filter(Boolean);
      // a buyer without the places chapter: the city of day one only
      const noPlaces = d.custom && d.enabled && !d.enabled.places;
      const placeNames = noPlaces ? [d.dayOne.city || d.couple.city] : pick.map((p) => `${p.name}${p.spot ? ' ' + p.spot : ''}`);
      const morePl = noPlaces ? 0 : places.length - pick.length;
      const tl = d.custom && d.enabled && !d.enabled.timeline ? [] : (d.timeline || []);
      const sceneTitles = [tl[0], tl[3], tl[6]].filter(Boolean).map((e) => e.title);
      const ann = n.anniversary || {};
      let nextDate = ann.nextDate ? d.fmt.long(ann.nextDate) : '';
      let nextYears = ann.nextYears || 0;
      if (d.custom && nextYears < 1) { nextYears = 1; nextDate = d.fmt.long(new Date(S.getFullYear() + 1, S.getMonth(), S.getDate(), 12)); }
      const R = reel(d);
      // star billing: the poster type shrinks past 3 syllables (long buyer names)
      const starFit = (s) => { const L = Array.from(String(s || '')).length; return L > 3 ? ` style="font-size:calc(${(23 * 3.2 / L).toFixed(2)} * var(--u))"` : ''; };
      const showSong = !(d.custom && d.song && d.song.none);
      const thanks = d.custom ? '' : credit(d, '특별히 감사한 분', '');
      const signTxt = d.outro && d.outro.from ? d.outro.from : `${(window.LCKit && LCKit.kr) ? LCKit.kr.josa(c.a, '이가/가') : c.a + '가'}, ${c.b}에게`;
      // the handwritten dedication stays on one line: long buyer names shrink the pen size
      const signEm = Array.from(signTxt).length * 0.8;
      const signFit = d.custom && signEm > 10.5 ? ` style="font-size:calc(${(10 * 10.5 / signEm).toFixed(2)} * var(--u))"` : '';
      const timeLabel = (d.dayOne && d.dayOne.time) || '';
      const strip = R.strip.map(([src, pos]) =>
        `<div class="s33-frame"><div class="s33-bw"><img src="${esc(src)}" alt="" style="object-position:${esc(pos)}" decoding="async"></div><span class="s33-fgrain"></span></div>`).join('');
      const hole = '<span class="s33-holes"></span>';
      return `
<div class="s33-scene">
  <div class="s33-bg"></div>
  <span class="s33-vig"></span>
  <div class="s33-settle">
    <div class="s33-credits" aria-hidden="true">
      <div class="s33-depth s33-depth--roll">
        <div class="s33-roll">
          <div class="s33-titlecard">
            <p class="s33-starring">${esc(COPY.starring)}</p>
            <span class="s33-mask s33-star s33-star--a"${starFit(c.a)}><span class="s33-mi">${esc(c.a)}</span></span>
            <span class="s33-amp">&amp;</span>
            <span class="s33-mask s33-star s33-star--b"${starFit(c.b)}><span class="s33-mi">${esc(c.b)}</span></span>
          </div>
          ${row(COPY.giftBy, `<span class="s33-name s33-name--l">${esc(credit(d, '제작', c.from || c.a))}</span>`, 's33-row--gift')}
          <div class="s33-striprow">
            <div class="s33-sdepth"><div class="s33-stripwrap"><div class="s33-strip">${hole}<div class="s33-frames">${strip}</div>${hole.replace('s33-holes', 's33-holes s33-holes--b')}</div></div></div>
          </div>
          ${row(COPY.script, names([credit(d, '각본', '진짜 일상')]))}
          ${showSong ? row(COPY.soundtrack, `${names([d.song.title])}${d.song.artist ? `<span class="s33-by">${esc(d.song.artist)}</span>` : ''}`) : ''}
          ${row(COPY.locations, names(placeNames) + (morePl > 0 ? `<span class="s33-by">${esc(COPY.morePlaces(morePl))}</span>` : ''))}
          ${sceneTitles.length ? row(COPY.scenes, names(sceneTitles) + (tl.length > sceneTitles.length ? `<span class="s33-by">${esc(COPY.moreScenes(tl.length - sceneTitles.length))}</span>` : '')) : ''}
          ${thanks ? row(COPY.thanks, names([thanks])) : ''}
          ${d.custom ? extraCredits(d).map((x) => row(x[0], names([x[1]]))).join('') : ''}
          ${row(COPY.premiere, names([d.startLabel]))}
          ${row(COPY.runtime, names([n.together || '']))}
          <p class="s33-cut">${COPY.closing.map(esc).join('<br>')}</p>
        </div>
      </div>
    </div>
    <div class="s33-flickwrap" aria-hidden="true"><span class="s33-beam k-flicker"></span><span class="s33-flicker"></span></div>

    <div class="s33-poster">
      <div class="s33-top"><span class="s33-sess"><b class="s33-rate" role="img" aria-label="${esc(COPY.ratingLabel)}">${esc(COPY.rating)}</b>${esc(timeLabel ? COPY.session(timeLabel) : COPY.sessionNone)}</span><span class="s33-acc">${esc(COPY.since(sinceShort))}</span></div>
      <span class="s33-rule"></span>
      <div class="s33-depth s33-depth--end">
        <h2 class="s33-title" data-wipe-origin aria-label="${esc(COPY.title.join(' '))}">
          <span class="s33-mask s33-tl s33-tl--1" aria-hidden="true"><span class="s33-mi">${esc(COPY.title[0])}</span></span>
          <span class="s33-mask s33-tl s33-tl--2" aria-hidden="true"><span class="s33-mi">${esc(COPY.title[1])}</span></span>
        </h2>
      </div>
      <div class="s33-depth s33-depth--screen">
        <div class="k-kglow s33-glow" aria-hidden="true"></div>
        <div class="s33-screen">
          <div class="s33-still"><div class="s33-bw"><img src="${esc(R.still[0])}" alt="${esc(R.still[2])}" style="object-position:${esc(R.still[1])}" decoding="async"></div></div>
          <span class="s33-fgrain"></span><span class="s33-shade"></span>
        </div>
        <i class="s33-ring" aria-hidden="true"></i>
        <p class="s33-sign"${signFit}>${esc(signTxt)}</p>
      </div>
      <div class="s33-depth s33-depth--next">
        <p class="s33-nextlabel">${esc((d.outro && d.outro.next) || COPY.next)}</p>
        <p class="s33-mask s33-ndate"><span class="s33-mi">${esc(nextDate)}</span></p>
        <p class="s33-mask s33-nyears"><span class="s33-mi">${esc(COPY.together(nextYears))}</span></p>
      </div>
    </div>
  </div>
  <span class="s33-u" aria-hidden="true"></span>
</div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      // sound: the projector runs while the credits roll (two overlapping takes, 0-4100 ms), a soft chime on "EM CARTAZ"
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('projector'), 0);
        ctx.later(() => ctx.sfx('projector', { gain: 0.9 }), 2300);
        ctx.later(() => ctx.sfx('chime', { gain: 0.6 }), 4390);
        // ambient: warm projector dust motes; payoff: gold sparks off the title as "상영 중" lands
        if (window.LCKit) {
          LCKit.kr.bokeh(el.querySelector('.s33-scene'), { n: 8, colors: ['rgba(255,214,190,.35)', 'rgba(246,179,197,.3)', 'rgba(255,240,214,.28)'], seed: 33, size: [6, 16] });
          ctx.later(() => {
            const t = el.querySelector('.s33-tl--2'), r = t.getBoundingClientRect(), b = el.getBoundingClientRect();
            LCKit.kr.burst(el, { x: ((r.left + r.width * .3 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - b.top) / b.height * 100).toFixed(1) + '%',
              n: 20, kind: 'spark', spread: 30, colors: ['#F6B3C5', '#FFE8B8', '#FFFFFF', '#F2BE3C'], ctx });
          }, 4700);
        }
      }
      // The roll ends with its closing line where the reference's lands (77.4u below the poster origin):
      // measured once here (layout read at set-up only), handed to the CSS animation as --roll-end.
      const roll = el.querySelector('.s33-roll'), cut = el.querySelector('.s33-cut'), probe = el.querySelector('.s33-u');
      if (!roll || !cut || !probe) return;
      const measure = () => {
        const u = probe.getBoundingClientRect().width / 100;
        if (!u) return;
        const target = 77.4 * u + 21.5 * u;               // cut top in the roll's frame of reference (origin = top0 - 21.5u)
        const end = target - cut.offsetTop;               // roll translateY so the cut lands there
        roll.style.setProperty('--roll-end', end.toFixed(1) + 'px');
      };
      measure();
      // the line heights change once the web fonts land and when the stage is resized: measure again then
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (roll.isConnected) measure(); });
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => measure());
        ro.observe(roll);
        ctx.on('leave', () => ro.disconnect());
      }
    },
  });
})();
