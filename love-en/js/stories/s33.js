/* Love Cupido · stories · s33 · Créditos finais -> "Em cartaz" (auto, 8.2 s)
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
    starring: 'Estrelando',
    giftBy: 'Um presente de',
    soundtrack: 'Trilha sonora',
    locations: 'Locações',
    scenes: 'Cenas marcantes',
    chapters: 'Capítulos',
    premiere: 'Estreia',
    runtime: 'Duração',
    closing: ['Sem cortes.', 'Sem dublê.'],
    session: 'Sessão das',
    since: 'Desde',
    title: ['Em', 'cartaz'],
    next: 'Próxima sessão',
    together: (n) => `${n} ${n === 1 ? 'ano junto' : 'anos juntos'}`,
    more: (n) => `e mais ${n}`,
    sessionNone: 'Sessão especial',             // a client's day one without a time of day
  };
  /* a client's film: the strip and the still come from their photos (1-10, repeated in turn) */
  function reel(d) {
    if (!d || !d.custom) return { strip: STRIP.map(([f, pos]) => [PH + f, pos, '']), still: [PH + STILL[0], STILL[1], STILL[2]] };
    const PL = (d.photoList && d.photoList.length) ? d.photoList : [d.photos.casal];
    const strip = Array.from({ length: STRIP.length }, (_, i) => { const p = PL[i % PL.length]; return [p.src, p.focus || '50% 50%', '']; });
    const s = PL[PL.length - 1];
    return { strip, still: [s.src, s.focus || '50% 50%', s.alt || ''] };
  }
  /* the client's own credits (Figurino, Efeitos especiais…): what d.credits has beyond the standard rows */
  const STD = ['Uma produção de', 'Estrelando', 'Roteiro', 'Trilha sonora', 'Locações', 'Love Cupido'];
  const extraCredits = (d) => (d && d.custom ? (d.credits || []).filter((c) => c && c[0] && c[1] && STD.indexOf(c[0]) < 0).slice(0, 3) : []);
  // the film strip: their story in five frames, in order (photo manifest, B&W on screen)
  const STRIP = [
    ['p02-festa-primeiro-oi.webp', '50% 24%'],
    ['p03-primeiro-cafe.webp', '50% 40%'],
    ['p06-pedido-pizza.webp', '50% 35%'],
    ['p09-cachoeira.webp', '50% 50%'],
    ['p20-reveillon.webp', '50% 42%'],
  ];
  const STILL = ['p22-cinema.webp', '50% 52%', 'Bia e Léo sob um guarda-chuva só, na chuva do Pelourinho, no Dia dos Namorados'];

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
    title: 'Créditos finais',
    duration: 8200,
    bg: '#120B0F', ink: '#FBF1E6', tone: 'light',
    band: '#6139C6', wipe: 'circle-tl', transition: 'wipe', controls: 'pause',
    kitTone: 'black',
    html(d) {
      const c = d.couple, n = d.n || {};
      const S = d.start;
      const sinceShort = `${pad(S.getDate())}.${pad(S.getMonth() + 1)}.${String(S.getFullYear()).slice(2)}`;
      const places = d.places || [];
      const pick = [0, 2, places.length - 1].filter((k, i, a) => a.indexOf(k) === i).map((k) => places[k]).filter(Boolean);
      const placeNames = pick.map((p) => `${p.name}${p.uf ? ', ' + p.uf : ''}`);
      const tl = d.timeline || [];
      const sceneTitles = [tl[0], tl[3], tl[6]].filter(Boolean).map((e) => e.title);
      const ann = n.anniversary || {};
      let nextDate = ann.nextDate ? d.fmt.long(ann.nextDate) : '';
      let nextYears = ann.nextYears || 0;
      // a day one "later today" in a city ahead of this device comes back as year 0: the next session is a year on
      if (d.custom && nextYears < 1) { nextYears = 1; nextDate = d.fmt.long(new Date(S.getFullYear() + 1, S.getMonth(), S.getDate(), 12)); }
      // running time of a client's film: no "0 anos, 0 meses" (years / months / days that are zero are left out)
      const Y = n.ymd || {}, pl = d.fmt.plural;
      const runtime = !d.custom ? (n.together || '') : (() => {
        const parts = [Y.y ? pl(Y.y, 'ano', 'anos') : '', Y.m ? pl(Y.m, 'mês', 'meses') : '', Y.d ? pl(Y.d, 'dia', 'dias') : ''].filter(Boolean);
        return parts.length ? parts.length > 1 ? parts.slice(0, -1).join(', ') + ' e ' + parts[parts.length - 1] : parts[0] : 'o primeiro dia';
      })();
      const timeLabel = (d.dayOne && d.dayOne.time) || '';
      const R = reel(d);
      const strip = R.strip.map(([src, pos]) =>
        `<div class="s33-frame"><div class="s33-bw"><img src="${esc(src)}" alt="" style="object-position:${esc(pos)}" decoding="async"></div><span class="s33-fgrain"></span></div>`).join('');
      // star billing: long names keep the first name, and the poster type shrinks past 8 letters
      const star = (s) => { const t = String(s || '').trim(); return t.length > 12 ? t.split(/\s+/)[0] : t; };
      const starA = star(c.a), starB = star(c.b);
      const starFit = (s) => (s.length > 8 ? ` style="font-size:calc(${(25 * 8 / s.length).toFixed(2)} * var(--u))"` : '');
      const chapters = (d.chapterNo && d.chapterNo.total) || 8;
      const showSong = !(d.custom && d.song && d.song.none);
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
            <span class="s33-mask s33-star s33-star--a"${starFit(starA)}><span class="s33-mi">${esc(starA)}</span></span>
            <span class="s33-amp">&amp;</span>
            <span class="s33-mask s33-star s33-star--b"${starFit(starB)}><span class="s33-mi">${esc(starB)}</span></span>
          </div>
          ${row(COPY.giftBy, `<span class="s33-name s33-name--l">${esc(c.from || c.a)}</span>`, 's33-row--gift')}
          <div class="s33-striprow">
            <div class="s33-sdepth"><div class="s33-stripwrap"><div class="s33-strip">${hole}<div class="s33-frames">${strip}</div>${hole.replace('s33-holes', 's33-holes s33-holes--b')}</div></div></div>
          </div>
          ${showSong ? row(COPY.soundtrack, `${names([d.song.title])}${d.song.artist ? `<span class="s33-by">${esc(d.song.artist)}</span>` : ''}`) : ''}
          ${row(COPY.locations, names(placeNames) + (places.length > pick.length ? `<span class="s33-by">${esc(COPY.more(places.length - pick.length))}</span>` : ''))}
          ${row(COPY.scenes, names(sceneTitles) + (tl.length > sceneTitles.length ? `<span class="s33-by">${esc(COPY.more(tl.length - sceneTitles.length))}</span>` : ''))}
          ${extraCredits(d).map((x) => row(x[0], names([x[1]]))).join('')}
          ${row(COPY.chapters, `<span class="s33-num">${esc(chapters)}</span>`)}
          ${row(COPY.premiere, names([d.startLabel]))}
          ${row(COPY.runtime, names([runtime]))}
          <p class="s33-cut">${COPY.closing.map(esc).join('<br>')}</p>
        </div>
      </div>
    </div>
    <div class="s33-flickwrap" aria-hidden="true"><span class="s33-flicker"></span></div>

    <div class="s33-poster">
      <div class="s33-top"><span>${timeLabel ? `${esc(COPY.session)} ${esc(timeLabel)}` : esc(COPY.sessionNone)}</span><span class="s33-acc">${esc(COPY.since)} ${sinceShort}</span></div>
      <span class="s33-rule"></span>
      <div class="s33-depth s33-depth--end">
        <h2 class="s33-title" data-wipe-origin aria-label="${esc(COPY.title.join(' '))}">
          <span class="s33-mask s33-tl s33-tl--1" aria-hidden="true"><span class="s33-mi">${esc(COPY.title[0])}</span></span>
          <span class="s33-mask s33-tl s33-tl--2" aria-hidden="true"><span class="s33-mi">${esc(COPY.title[1])}</span></span>
        </h2>
      </div>
      <div class="s33-depth s33-depth--screen">
        <div class="s33-screen">
          <div class="s33-still"><div class="s33-bw"><img src="${esc(R.still[0])}" alt="${esc(R.still[2])}" style="object-position:${esc(R.still[1])}" decoding="async"></div></div>
          <span class="s33-fgrain"></span><span class="s33-shade"></span>
        </div>
        <p class="s33-sign">${esc(d.outro && d.outro.from ? d.outro.from : `De ${c.a}, para ${c.b}`)}.</p>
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
