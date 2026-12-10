/* Love Cupido · previa.html · draft preview
   Reads the draft (editor sessionStorage or ?d=<id>), runs it through the adapter and shows everything the gift
   will tell: live numbers, day one (weekday, moon with hemisphere orientation, season, calendar),
   anniversaries, next milestone, that night's sky, photos, letter and chapters. Buttons open the real gift with the
   draft (presente/rascunho.html). */
(async function () {
  'use strict';
  const C = window.LCGiftConfig, G = window.LCGiftDerive, S = window.LCGiftStore, A = window.LCGiftAdapter, U = window.LCGiftUI;
  const { esc, icon, nf } = U;
  const ROOT = new URL('./', location.href).href;
  const main = document.getElementById('main');
  const q = new URLSearchParams(location.search);
  const got = S.readPreview(q.get('d'));
  if (!got) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">No draft here</h1><p class="cr-lead">The preview opens from the editor, in the same browser where the gift was built.</p><a class="btn btn--primary" href="criar.html">Go to the editor ${icon('arrow')}</a></section>`;
    return;
  }
  const id = got.id;
  if (window.LCDB) { LCDB.track('view_previa'); LCDB.notice(); }
  // link disabled/expired in the admin panel (?adm=1 = opened from the panel itself)
  const linkSt = S.linkStatus ? S.linkStatus(id) : 'active';
  if (linkSt !== 'active' && !q.has('adm')) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">This gift isn't available</h1><p class="cr-lead">${linkSt === 'expired' ? 'This link has expired.' : 'This link has been turned off.'} If you're the one who gave this gift, please contact support.</p><a class="btn btn--primary" href="index.html">Go to the homepage ${icon('arrow')}</a></section>`;
    return;
  }
  document.getElementById('pv-back').href = 'criar.html?d=' + encodeURIComponent(id) + '#pronto';
  const cfg = await S.hydrate(got.config, ROOT);
  const v = C.validate(cfg);
  const D = A.toStories(cfg, { root: ROOT });
  const B = C.hasLivro(cfg) ? A.toBook(cfg, { root: ROOT }, D) : null;
  const n = D.n, c = cfg.couple, city = cfg.start.city;
  const P = C.PRODUCTS[cfg.product];
  document.title = `Preview · For ${c.to || '…'}, with love — from ${c.from || '…'}`;

  const startLabel = U.dateLabel(cfg.start.date) || D.startLabel;
  const timeLabel = cfg.start.time ? U.timeLabel(cfg.start.time) : '';
  const WD_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const m = n.dayOne.moon, se = n.dayOne.season, cal = n.calendar, sky = n.starMap, nm = n.nextMilestone;
  const anns = G.anniversaries(cfg.start.date, cfg.start.time || '12:00', city && city.tz, new Date(), Math.max(10, n.years + 3));
  const enabled = C.chaptersFor(cfg.product).filter((d) => cfg.chapters[d.id] && cfg.chapters[d.id].on);
  const open = (p) => `presente/rascunho.html?p=${p}&d=${encodeURIComponent(id)}${q.has('adm') ? '&adm=1' : ''}`;

  main.innerHTML = `
  ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} A few details are missing in the editor: ${esc(v.errors.map((e) => e.msg).join(' · '))}</div>`}
  <section class="pv-hero">
    <div class="pv-hero__photo"${cfg.photos[0] ? ` style="background-image:url('${esc(cfg.photos[0].url)}');background-position:${cfg.photos[0].focus.x}% ${cfg.photos[0].focus.y}%"` : ''}></div>
    <div class="pv-hero__copy">
      <p class="cr-kicker">${icon(cfg.product === 'livro' ? 'book' : cfg.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p>
      <h1 class="cr-title" tabindex="-1">For ${esc(c.to)}, <em>with love</em></h1>
      <p class="cr-lead">From ${esc(c.from)} · since ${esc(startLabel)}${city ? ', in ' + esc(city.name) : ''}</p>
      <div class="pv-open">
        ${C.hasRetro(cfg) ? `<a class="btn btn--primary btn--lg" href="${open('retro')}" target="_blank" rel="opener">${icon('play')} Open the Story Recap</a>` : ''}
        ${C.hasLivro(cfg) ? `<a class="btn btn--${C.hasRetro(cfg) ? 'ghost' : 'primary'} btn--lg" href="${open('livro')}" target="_blank" rel="opener">${icon('book')} Open the Love Book</a>` : ''}
      </div>
      <p class="cr-help">The preview opens the real gift with your answers. Some screens still show the sample couple until the final integration.</p>
    </div>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-count">
    <h2 id="pv-h-count" class="pv-h">Together for</h2>
    <div class="pv-count cr-card cr-card--night"><div class="cr-stars"></div>
      <div class="pv-count__big"><b data-c="y">${n.ymd.y}</b><span>${n.ymd.y === 1 ? 'year' : 'years'}</span><b data-c="m">${n.ymd.m}</b><span>${n.ymd.m === 1 ? 'month' : 'months'}</span><b data-c="d">${n.ymd.d}</b><span>${n.ymd.d === 1 ? 'day' : 'days'}</span></div>
      <p class="pv-count__live" aria-live="off"><span data-c="min">${nf(n.minutes)}</span> minutes · <span data-c="sec">${nf(n.seconds)}</span> seconds</p>
    </div>
    <ul class="pv-nums">
      ${[[nf(n.days), 'days'], [nf(n.weeks), 'weeks'], [nf(n.weekends), 'weekends'], [nf(n.moons), 'full moons'], [nf(n.heartbeatsMi) + 'M', 'heartbeats'],
        [nf(n.laps, 2), 'trips around the Sun'], [nf(Math.round(n.kmSpace / 1e6)) + 'M', 'km Earth has traveled'], [nf(n.songPlays), `plays of “${esc(cfg.song.title)}”`]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}
    </ul>
  </section>

  <section class="pv-sec pv-grid" aria-labelledby="pv-h-day">
    <h2 id="pv-h-day" class="pv-h">Day one</h2>
    <article class="cr-card pv-day">
      <p class="cr-card__kicker">${icon('calendar')} ${esc(D.dayOne.place)}</p>
      <p class="pv-day__wd">On a ${esc(U.WEEKDAYS[n.dayOne.weekdayIndex] || U.weekdayOf(cfg.start.date))}</p>
      <p class="pv-day__date">${esc(startLabel)}${timeLabel ? ', at ' + esc(timeLabel) : ''}</p>
      <table class="pv-cal" aria-label="Calendar for ${esc(U.MESES[cal.month - 1])} ${cal.year}">
        <caption>${esc(U.MESES[cal.month - 1])} ${cal.year}</caption>
        <thead><tr>${WD_EN.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead>
        <tbody>${cal.weeks.map((w) => `<tr>${w.map((d) => `<td${d === cal.highlight ? ' class="is-day" aria-current="date"' : ''}>${d || ''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      <p class="cr-help">Day ${nf(n.dayOne.dayOfYear)} of the year.</p>
    </article>
    <article class="cr-card cr-card--night pv-moon"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('star')} The moon that night</p>
      ${U.moonSVG(m.fraction, m.litSide, 150, `${U.moonName(m)}, ${m.illumination}% illuminated`)}
      <p class="pv-moon__name">${esc(U.moonName(m))}</p>
      <p class="pv-moon__pct">${m.illumination}% illuminated · ${nf(m.age, 1)} days old</p>
      <p class="cr-help pv-moon__note">${m.southern ? 'Drawn as seen from the Southern Hemisphere (lit side mirrored compared to the north).' : 'Drawn as seen from the Northern Hemisphere.'}</p>
    </article>
    <article class="cr-card pv-season">
      <p class="cr-card__kicker">${icon('sparkle')} Season</p>
      <p class="pv-big">${esc(U.seasonName(se))}</p>
      <p class="cr-help">Day ${se.day} of ${esc(U.seasonName(se).toLowerCase())} in the ${esc(U.hemisphereName(se))}.</p>
      <p class="cr-card__kicker" style="margin-top:18px">${icon('star')} The sky over ${esc(city ? city.name : 'your city')}</p>
      <dl class="pv-dl">
        <div><dt>Local sidereal time</dt><dd>${esc(sky.lst.text)}</dd></div>
        <div><dt>Zenith</dt><dd>RA ${nf(sky.zenith.ra / 15, 2)} h · Dec ${nf(sky.zenith.dec, 2)}°</dd></div>
        <div><dt>Moon</dt><dd>${sky.moonUp ? `in the sky, ${nf(sky.moon.alt, 0)}° high` : 'below the horizon'}</dd></div>
        <div><dt>Sun</dt><dd>${sky.night ? 'already night' : sky.sun.alt > 0 ? 'still daytime' : 'at twilight'}</dd></div>
      </dl>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ann">
    <h2 id="pv-h-ann" class="pv-h">Anniversaries and milestones</h2>
    ${nm ? `<div class="cr-card pv-next"><p class="cr-card__kicker">${icon('clock')} Next milestone</p><p class="pv-big">${esc(U.milestoneLabel(nm))}</p>
      <p class="pv-countdown" aria-live="off"><b data-cd="d">${nm.countdown.d}</b> days <b data-cd="h">${nm.countdown.h}</b> h <b data-cd="m">${nm.countdown.m}</b> min <b data-cd="s">${nm.countdown.s}</b> s</p></div>` : ''}
    <ol class="pv-anns">${anns.map((a) => `<li class="${a.past ? 'is-past' : ''}"><b>${a.years}</b><span>${a.years === 1 ? 'year' : 'years'}</span><em>${esc(U.annivName(a.years))}</em><small>${a.past ? 'celebrated' : `in ${nf(a.daysLeft)} days`}</small></li>`).join('')}</ol>
  </section>

  ${cfg.photos.length ? `<section class="pv-sec" aria-labelledby="pv-h-ph"><h2 id="pv-h-ph" class="pv-h">The photos</h2>
    <ul class="pv-photos">${cfg.photos.map((p, i) => `<li><img src="${esc(p.url)}" alt="${esc(p.alt || p.caption || 'Photo ' + (i + 1))}" style="object-position:${p.focus.x}% ${p.focus.y}%" loading="lazy">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</li>`).join('')}</ul></section>` : ''}

  <section class="pv-sec pv-grid pv-grid--2" aria-labelledby="pv-h-letter">
    <h2 id="pv-h-letter" class="pv-h">The letter and the game</h2>
    <div class="cr-letter"><p class="cr-letter__to">Dear ${esc(c.to)},</p><div class="cr-letter__lines">${D.letter.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div><p class="cr-letter__sign">${esc(D.letter.sign)}</p></div>
    <article class="cr-card cr-card--night"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('lock')} Secret word</p>
      <p class="pv-secret__hint">${esc(D.secretWord.hint)}</p>
      <div class="cr-board"><div class="cr-board__row">${D.secretWord.word.split('').map(() => '<span class="x"></span>').join('')}</div></div>
      <p class="cr-help" style="color:#E8B9C6;margin-top:14px">${D.secretWord.word.length} letters · ${esc(c.to)} gets 6 tries.</p>
      <p class="cr-card__kicker" style="margin-top:22px">${icon('music')} The song</p>
      <p class="pv-big" style="color:#fff">${esc(D.song.title)}</p><p class="cr-help" style="color:#E8B9C6">${esc(D.song.artist)}</p>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ch">
    <h2 id="pv-h-ch" class="pv-h">Chapters turned on <small>${enabled.length}</small></h2>
    <ul class="pv-chips">${enabled.map((d) => `<li>${icon('check')} ${esc(d.title)}</li>`).join('')}</ul>
    ${B ? `<p class="cr-help" style="margin-top:10px">Love Book: ${B.picList.length} photos placed across the pages · dedication “${esc(B.book.dedication.line)}”.</p>` : ''}
  </section>

  <section class="pv-sec pv-final">
    <h2 class="cr-title" style="font-size:clamp(26px,3.4vw,36px)">Like what you see?</h2>
    <p class="cr-lead">Choose how long the gift stays online, then get the link and QR code to share it.</p>
    <div class="pv-open"><a class="btn btn--primary btn--lg" href="checkout.html?d=${encodeURIComponent(id)}">Choose a plan ${icon('arrow')}</a>
      <a class="btn btn--ghost btn--lg" href="criar.html?d=${encodeURIComponent(id)}#pronto">${icon('edit')} Keep editing</a></div>
  </section>`;

  // live
  const set = (sel, val) => { const el = main.querySelector(sel); if (el && el.textContent !== String(val)) el.textContent = val; };
  setInterval(() => {
    if (document.hidden) return;
    D.refresh();
    set('[data-c=min]', nf(D.n.minutes)); set('[data-c=sec]', nf(D.n.seconds));
    set('[data-c=y]', D.n.ymd.y); set('[data-c=m]', D.n.ymd.m); set('[data-c=d]', D.n.ymd.d);
    if (nm) {
      const ms = Math.max(0, +nm.at - Date.now());
      set('[data-cd=d]', Math.floor(ms / 864e5)); set('[data-cd=h]', Math.floor(ms / 36e5) % 24); set('[data-cd=m]', Math.floor(ms / 6e4) % 60); set('[data-cd=s]', Math.floor(ms / 1e3) % 60);
    }
  }, 1000);
  const h = main.querySelector('.cr-title'); if (h) h.focus({ preventScroll: true });
})();
