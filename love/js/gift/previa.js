/* Love Cupido · previa.html · prévia do rascunho
   Lê o rascunho (sessionStorage do editor ou ?d=<id>), passa pelo adaptador e mostra tudo o que o presente vai
   contar: números ao vivo, o dia 1 (dia da semana, lua com a orientação do hemisfério, estação, calendário),
   bodas, próximo marco, o céu daquela noite, fotos, carta e capítulos. Botões abrem o presente real com o
   rascunho (presente/rascunho.html). */
(async function () {
  'use strict';
  const C = window.LCGiftConfig, G = window.LCGiftDerive, S = window.LCGiftStore, A = window.LCGiftAdapter, U = window.LCGiftUI;
  const { esc, icon, nf } = U;
  const ROOT = new URL('./', location.href).href;
  const main = document.getElementById('main');
  const q = new URLSearchParams(location.search);
  const got = S.readPreview(q.get('d'));
  if (!got) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">Nenhum rascunho por aqui</h1><p class="cr-lead">A prévia abre a partir do editor, no mesmo navegador em que o presente foi montado.</p><a class="btn btn--primary" href="criar.html">Ir para o editor ${icon('arrow')}</a></section>`;
    return;
  }
  const id = got.id;
  if (window.LCDB) { LCDB.track('view_previa'); LCDB.notice(); }
  // link desativado/expirado no painel admin (?adm=1 = aberto pelo próprio painel)
  const linkSt = S.linkStatus ? S.linkStatus(id) : 'active';
  if (linkSt !== 'active' && !q.has('adm')) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">Este presente não está disponível</h1><p class="cr-lead">${linkSt === 'expired' ? 'O prazo deste link terminou.' : 'Este link foi desativado.'} Se você é quem deu o presente, fale com o suporte.</p><a class="btn btn--primary" href="index.html">Ir para o início ${icon('arrow')}</a></section>`;
    return;
  }
  const editorQuery = new URLSearchParams({ d: id });
  if (q.get('modo') === 'guiado') editorQuery.set('modo', 'guiado');
  const editorHref = 'criar.html?' + editorQuery + '#pronto';
  const checkoutQuery = new URLSearchParams(editorQuery);
  if (q.has('plano')) checkoutQuery.set('plano', q.get('plano'));
  document.getElementById('pv-back').href = editorHref;
  const cfg = await S.hydrate(got.config, ROOT);
  const v = C.validate(cfg);
  const D = A.toStories(cfg, { root: ROOT });
  const B = C.hasLivro(cfg) ? A.toBook(cfg, { root: ROOT }, D) : null;
  const n = D.n, c = cfg.couple, city = cfg.start.city;
  const P = C.PRODUCTS[cfg.product];
  document.title = `Prévia · Para ${c.to || '…'}, com amor — de ${c.from || '…'}`;

  const m = n.dayOne.moon, se = n.dayOne.season, cal = n.calendar, sky = n.starMap, nm = n.nextMilestone;
  const anns = G.anniversaries(cfg.start.date, cfg.start.time || '12:00', city && city.tz, new Date(), Math.max(10, n.years + 3));
  const enabled = C.chaptersFor(cfg.product).filter((d) => cfg.chapters[d.id] && cfg.chapters[d.id].on);
  const open = (p) => `presente/rascunho.html?p=${p}&d=${encodeURIComponent(id)}${q.has('adm') ? '&adm=1' : ''}`;

  main.innerHTML = `
  ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} Faltam alguns detalhes no editor: ${esc(v.errors.map((e) => e.msg).join(' · '))}</div>`}
  <section class="pv-hero">
    <div class="pv-hero__photo"${cfg.photos[0] ? ` style="background-image:url('${esc(cfg.photos[0].url)}');background-position:${cfg.photos[0].focus.x}% ${cfg.photos[0].focus.y}%"` : ''}></div>
    <div class="pv-hero__copy">
      <p class="cr-kicker">${icon(cfg.product === 'livro' ? 'book' : cfg.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p>
      <h1 class="cr-title" tabindex="-1">Para ${esc(c.to)}, <em>com amor</em></h1>
      <p class="cr-lead">De ${esc(c.from)} · desde ${esc(D.startLabel)}${city ? ', em ' + esc(city.name) : ''}</p>
      <div class="pv-open">
        ${C.hasRetro(cfg) ? `<a class="btn btn--primary btn--lg" href="${open('retro')}" target="_blank" rel="opener">${icon('play')} Abrir a retrospectiva</a>` : ''}
        ${C.hasLivro(cfg) ? `<a class="btn btn--${C.hasRetro(cfg) ? 'ghost' : 'primary'} btn--lg" href="${open('livro')}" target="_blank" rel="opener">${icon('book')} Abrir o livro</a>` : ''}
      </div>
      <p class="cr-help">A prévia abre o presente de verdade com as suas respostas. Algumas telas ainda mostram o casal de exemplo até a integração final.</p>
    </div>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-count">
    <h2 id="pv-h-count" class="pv-h">Juntos há</h2>
    <div class="pv-count cr-card cr-card--night"><div class="cr-stars"></div>
      <div class="pv-count__big"><b data-c="y">${n.ymd.y}</b><span>${n.ymd.y === 1 ? 'ano' : 'anos'}</span><b data-c="m">${n.ymd.m}</b><span>${n.ymd.m === 1 ? 'mês' : 'meses'}</span><b data-c="d">${n.ymd.d}</b><span>${n.ymd.d === 1 ? 'dia' : 'dias'}</span></div>
      <p class="pv-count__live" aria-live="off"><span data-c="min">${nf(n.minutes)}</span> minutos · <span data-c="sec">${nf(n.seconds)}</span> segundos</p>
    </div>
    <ul class="pv-nums">
      ${[[nf(n.days), 'dias'], [nf(n.weeks), 'semanas'], [nf(n.weekends), 'fins de semana'], [nf(n.moons), 'luas cheias'], [nf(n.heartbeatsMi) + ' mi', 'batidas de coração'],
        [nf(n.laps, 2), 'voltas ao redor do Sol'], [nf(Math.round(n.kmSpace / 1e6)) + ' mi', 'km que a Terra andou'], [nf(n.songPlays), `vezes “${esc(cfg.song.title)}”`]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}
    </ul>
  </section>

  <section class="pv-sec pv-grid" aria-labelledby="pv-h-day">
    <h2 id="pv-h-day" class="pv-h">O dia 1</h2>
    <article class="cr-card pv-day">
      <p class="cr-card__kicker">${icon('calendar')} ${esc(D.dayOne.place)}</p>
      <p class="pv-day__wd">${n.dayOne.weekdayShort === 'sábado' || n.dayOne.weekdayShort === 'domingo' ? 'Num' : 'Numa'} ${esc(n.dayOne.weekday)}</p>
      <p class="pv-day__date">${esc(D.startLabel)}${D.dayOne.time ? ', às ' + esc(D.dayOne.time) : ''}</p>
      <table class="pv-cal" aria-label="Calendário de ${esc(cal.monthName)} de ${cal.year}">
        <caption>${esc(cal.monthName)} ${cal.year}</caption>
        <thead><tr>${cal.weekdayLabels.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead>
        <tbody>${cal.weeks.map((w) => `<tr>${w.map((d) => `<td${d === cal.highlight ? ' class="is-day" aria-current="date"' : ''}>${d || ''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      <p class="cr-help">${nf(n.dayOne.dayOfYear)}º dia do ano.</p>
    </article>
    <article class="cr-card cr-card--night pv-moon"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('star')} A lua daquela noite</p>
      ${U.moonSVG(m.fraction, m.litSide, 150, `${m.name}, ${m.illumination}% iluminada`)}
      <p class="pv-moon__name">${esc(m.name)}</p>
      <p class="pv-moon__pct">${m.illumination}% iluminada · ${nf(m.age, 1)} dias de lua</p>
      <p class="cr-help pv-moon__note">${m.southern ? 'Desenhada como se via do hemisfério sul (lado iluminado espelhado em relação ao norte).' : 'Desenhada como se via do hemisfério norte.'}</p>
    </article>
    <article class="cr-card pv-season">
      <p class="cr-card__kicker">${icon('sparkle')} Estação</p>
      <p class="pv-big">${esc(se.name)}</p>
      <p class="cr-help">${se.day}º dia ${esc(se.name === 'Verão' || se.name === 'Outono' || se.name === 'Inverno' ? 'do' : 'da')} ${esc(se.name.toLowerCase())} no hemisfério ${esc(se.hemisphere)}.</p>
      <p class="cr-card__kicker" style="margin-top:18px">${icon('star')} O céu sobre ${esc(city ? city.name : 'a cidade')}</p>
      <dl class="pv-dl">
        <div><dt>Tempo sidéreo local</dt><dd>${esc(sky.lst.text)}</dd></div>
        <div><dt>Zênite</dt><dd>AR ${nf(sky.zenith.ra / 15, 2)} h · Dec ${nf(sky.zenith.dec, 2)}°</dd></div>
        <div><dt>Lua</dt><dd>${sky.moonUp ? `no céu, ${nf(sky.moon.alt, 0)}° de altura` : 'abaixo do horizonte'}</dd></div>
        <div><dt>Sol</dt><dd>${sky.night ? 'já era noite' : sky.sun.alt > 0 ? 'ainda de dia' : 'no crepúsculo'}</dd></div>
      </dl>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ann">
    <h2 id="pv-h-ann" class="pv-h">Bodas e marcos</h2>
    ${nm ? `<div class="cr-card pv-next"><p class="cr-card__kicker">${icon('clock')} Próximo marco</p><p class="pv-big">${esc(nm.label)}</p>
      <p class="pv-countdown" aria-live="off"><b data-cd="d">${nm.countdown.d}</b> dias <b data-cd="h">${nm.countdown.h}</b> h <b data-cd="m">${nm.countdown.m}</b> min <b data-cd="s">${nm.countdown.s}</b> s</p></div>` : ''}
    <ol class="pv-anns">${anns.map((a) => `<li class="${a.past ? 'is-past' : ''}"><b>${a.years}</b><span>${a.years === 1 ? 'ano' : 'anos'}</span><em>${esc(a.name || '')}</em><small>${a.past ? 'vivido' : `em ${nf(a.daysLeft)} dias`}</small></li>`).join('')}</ol>
  </section>

  ${cfg.photos.length ? `<section class="pv-sec" aria-labelledby="pv-h-ph"><h2 id="pv-h-ph" class="pv-h">As fotos</h2>
    <ul class="pv-photos">${cfg.photos.map((p, i) => `<li><img src="${esc(p.url)}" alt="${esc(p.alt || p.caption || 'Foto ' + (i + 1))}" style="object-position:${p.focus.x}% ${p.focus.y}%" loading="lazy">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</li>`).join('')}</ul></section>` : ''}

  <section class="pv-sec pv-grid pv-grid--2" aria-labelledby="pv-h-letter">
    <h2 id="pv-h-letter" class="pv-h">A carta e o jogo</h2>
    <div class="cr-letter"><p class="cr-letter__to">Para ${esc(c.to)},</p><div class="cr-letter__lines">${D.letter.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div><p class="cr-letter__sign">${esc(D.letter.sign)}</p></div>
    <article class="cr-card cr-card--night"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('lock')} Palavra secreta</p>
      <p class="pv-secret__hint">${esc(D.secretWord.hint)}</p>
      <div class="cr-board"><div class="cr-board__row">${D.secretWord.word.split('').map(() => '<span class="x"></span>').join('')}</div></div>
      <p class="cr-help" style="color:#E8B9C6;margin-top:14px">${D.secretWord.word.length} letras · ${esc(c.to)} tem 6 tentativas.</p>
      <p class="cr-card__kicker" style="margin-top:22px">${icon('music')} A música</p>
      <p class="pv-big" style="color:#fff">${esc(D.song.title)}</p><p class="cr-help" style="color:#E8B9C6">${esc(D.song.artist)}</p>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ch">
    <h2 id="pv-h-ch" class="pv-h">Capítulos ligados <small>${enabled.length}</small></h2>
    <ul class="pv-chips">${enabled.map((d) => `<li>${icon('check')} ${esc(d.title)}</li>`).join('')}</ul>
    ${B ? `<p class="cr-help" style="margin-top:10px">Livro: ${B.picList.length} fotos distribuídas nas páginas · dedicatória “${esc(B.book.dedication.line)}”.</p>` : ''}
  </section>

  <section class="pv-sec pv-final">
    <h2 class="cr-title" style="font-size:clamp(26px,3.4vw,36px)">Gostou do que viu?</h2>
    <p class="cr-lead">Escolha por quanto tempo o presente fica no ar e receba o link e o QR Code para entregar.</p>
    <div class="pv-open"><a class="btn btn--primary btn--lg" href="checkout.html?${esc(checkoutQuery.toString())}">${q.get('modo') === 'guiado' ? 'Revisar o plano' : 'Escolher o plano'} ${icon('arrow')}</a>
      <a class="btn btn--ghost btn--lg" href="${esc(editorHref)}">${icon('edit')} Continuar editando</a></div>
  </section>`;

  // ao vivo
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
