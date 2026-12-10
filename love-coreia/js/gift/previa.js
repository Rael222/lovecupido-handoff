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
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">여기에는 임시 저장된 선물이 없어요</h1><p class="cr-lead">미리보기는 선물을 만든 브라우저의 편집 화면에서 열 수 있어요.</p><a class="btn btn--primary" href="criar.html">편집 화면으로 가기 ${icon('arrow')}</a></section>`;
    return;
  }
  const id = got.id;
  if (window.LCDB) { LCDB.track('view_previa'); LCDB.notice(); }
  // link desativado/expirado no painel admin (?adm=1 = aberto pelo próprio painel)
  const linkSt = S.linkStatus ? S.linkStatus(id) : 'active';
  if (linkSt !== 'active' && !q.has('adm')) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">지금은 볼 수 없는 선물이에요</h1><p class="cr-lead">${linkSt === 'expired' ? '이 링크의 공개 기간이 끝났어요.' : '이 링크는 비활성화됐어요.'} 선물을 보낸 분이라면 고객센터로 문의해 주세요.</p><a class="btn btn--primary" href="index.html">처음으로 ${icon('arrow')}</a></section>`;
    return;
  }
  document.getElementById('pv-back').href = 'criar.html?d=' + encodeURIComponent(id) + '#pronto';
  const cfg = await S.hydrate(got.config, ROOT);
  const v = C.validate(cfg);
  const D = A.toStories(cfg, { root: ROOT });
  const hasLivro = !!(C.PRODUCTS && C.PRODUCTS.livro && typeof C.hasLivro === 'function' && C.hasLivro(cfg) && typeof A.toBook === 'function');   // 한국판: 책 없음
  const hasRetro = typeof C.hasRetro === 'function' ? C.hasRetro(cfg) : true;
  const B = hasLivro ? A.toBook(cfg, { root: ROOT }, D) : null;
  const n = D.n, c = cfg.couple, city = cfg.start.city;
  const P = C.PRODUCTS[cfg.product] || C.PRODUCTS.retro || Object.values(C.PRODUCTS)[0] || { label: '' };
  document.title = `미리보기 · ${c.to || '…'}에게, 사랑을 담아 — ${c.from || '…'}`;
  const startLabel = cfg.start.date ? U.dateLabel(cfg.start.date) : (D.startLabel || '');
  const timeLabel = cfg.start.time ? U.timeLabel(cfg.start.time) : '';
  const swN = typeof C.normalizeWord === 'function' ? C.normalizeWord(String(cfg.secretWord.input || cfg.secretWord.display || cfg.secretWord.word || '')) : null;
  const swTiles = swN && Array.isArray(swN.jamo) && swN.jamo.length ? swN.jamo : String(D.secretWord.word || '').split('');
  const WD_KO = ['일', '월', '화', '수', '목', '금', '토'];

  const m = n.dayOne.moon, se = n.dayOne.season, cal = n.calendar, sky = n.starMap, nm = n.nextMilestone;
  const anns = G.anniversaries(cfg.start.date, cfg.start.time || '12:00', city && city.tz, new Date(), Math.max(10, n.years + 3));
  const enabled = C.chaptersFor(cfg.product).filter((d) => cfg.chapters[d.id] && cfg.chapters[d.id].on);
  const open = (p) => `presente/rascunho.html?p=${p}&d=${encodeURIComponent(id)}${q.has('adm') ? '&adm=1' : ''}`;

  main.innerHTML = `
  ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} 편집 화면에서 몇 가지를 더 채워 주세요: ${esc(v.errors.map((e) => e.msg).join(' · '))}</div>`}
  <section class="pv-hero">
    <div class="pv-hero__photo"${cfg.photos[0] ? ` style="background-image:url('${esc(cfg.photos[0].url)}');background-position:${cfg.photos[0].focus.x}% ${cfg.photos[0].focus.y}%"` : ''}></div>
    <div class="pv-hero__copy">
      <p class="cr-kicker">${icon(cfg.product === 'livro' ? 'book' : cfg.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p>
      <h1 class="cr-title" tabindex="-1">${esc(c.to)}에게, <em>사랑을 담아</em></h1>
      <p class="cr-lead">From. ${esc(c.from)} · ${esc(startLabel)}부터${city ? ', ' + esc(city.name) + '에서' : ''}</p>
      <div class="pv-open">
        ${hasRetro || !hasLivro ? `<a class="btn btn--primary btn--lg" href="${open('retro')}" target="_blank" rel="opener">${icon('play')} 연말결산 스토리 열기</a>` : ''}
        ${hasLivro ? `<a class="btn btn--ghost btn--lg" href="${open('livro')}" target="_blank" rel="opener">${icon('book')} 책 열기</a>` : ''}
      </div>
      <p class="cr-help">미리보기는 입력한 내용으로 실제 선물을 열어 보여 줘요.</p>
    </div>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-count">
    <h2 id="pv-h-count" class="pv-h">함께한 시간</h2>
    <div class="pv-count cr-card cr-card--night"><div class="cr-stars"></div>
      <div class="pv-count__big"><b data-c="y">${n.ymd.y}</b><span>년</span><b data-c="m">${n.ymd.m}</b><span>개월</span><b data-c="d">${n.ymd.d}</b><span>일</span></div>
      <p class="pv-count__live" aria-live="off"><span data-c="min">${nf(n.minutes)}</span>분 · <span data-c="sec">${nf(n.seconds)}</span>초</p>
    </div>
    <ul class="pv-nums">
      ${[[nf(n.days), '일'], [nf(n.weeks), '주'], [nf(n.weekends), '번의 주말'], [nf(n.moons), '번의 보름달'], [nf(n.heartbeatsMi * 100) + '만', '번의 심장 박동'],
        [nf(n.laps, 2), '바퀴, 태양 둘레를 돈 횟수'], [nf(Math.round(n.kmSpace / 1e4)) + '만', 'km, 지구가 달린 거리'], [nf(n.songPlays), `번 들은 ‘${esc(cfg.song.title)}’`]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}
    </ul>
  </section>

  <section class="pv-sec pv-grid" aria-labelledby="pv-h-day">
    <h2 id="pv-h-day" class="pv-h">우리의 1일</h2>
    <article class="cr-card pv-day">
      <p class="cr-card__kicker">${icon('calendar')} ${esc(city ? city.name : (D.dayOne.place || ''))}</p>
      <p class="pv-day__wd">${esc(U.WEEKDAYS[n.dayOne.weekdayIndex] || U.weekdayOf(cfg.start.date))}</p>
      <p class="pv-day__date">${esc(startLabel)}${timeLabel ? ' ' + esc(timeLabel) : ''}</p>
      <table class="pv-cal" aria-label="${cal.year}년 ${cal.month}월 달력">
        <caption>${cal.year}년 ${cal.month}월</caption>
        <thead><tr>${WD_KO.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead>
        <tbody>${cal.weeks.map((w) => `<tr>${w.map((d) => `<td${d === cal.highlight ? ' class="is-day" aria-current="date"' : ''}>${d || ''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      <p class="cr-help">그해의 ${nf(n.dayOne.dayOfYear)}번째 날이에요.</p>
    </article>
    <article class="cr-card cr-card--night pv-moon"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('star')} 그날 밤의 달</p>
      ${U.moonSVG(m.fraction, m.litSide, 150, `${U.moonName(m)}, ${m.illumination}% 밝음`)}
      <p class="pv-moon__name">${esc(U.moonName(m))}</p>
      <p class="pv-moon__pct">${m.illumination}% 밝음 · 월령 ${nf(m.age, 1)}일</p>
      <p class="cr-help pv-moon__note">${m.southern ? '남반구에서 보이던 모습으로 그렸어요 (북반구와 밝은 쪽이 반대예요).' : '북반구에서 보이던 모습 그대로 그렸어요.'}</p>
    </article>
    <article class="cr-card pv-season">
      <p class="cr-card__kicker">${icon('sparkle')} 계절</p>
      <p class="pv-big">${esc(U.seasonName(se))}</p>
      <p class="cr-help">${/sul|남/.test(se.hemisphere) ? '남반구' : '북반구'} ${esc(U.seasonName(se))}의 ${se.day}번째 날이었어요.</p>
      <p class="cr-card__kicker" style="margin-top:18px">${icon('star')} ${esc(city ? city.name : '그 도시')}의 하늘</p>
      <dl class="pv-dl">
        <div><dt>지방 항성시</dt><dd>${esc(String(sky.lst.text).replace(/(\d+)h(\d+)m(\d+)s/, '$1시 $2분 $3초'))}</dd></div>
        <div><dt>천정</dt><dd>적경 ${nf(sky.zenith.ra / 15, 2)}h · 적위 ${nf(sky.zenith.dec, 2)}°</dd></div>
        <div><dt>달</dt><dd>${sky.moonUp ? `하늘 위, 고도 ${nf(sky.moon.alt, 0)}°` : '지평선 아래'}</dd></div>
        <div><dt>해</dt><dd>${sky.night ? '이미 밤' : sky.sun.alt > 0 ? '아직 낮' : '해 질 무렵'}</dd></div>
      </dl>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ann">
    <h2 id="pv-h-ann" class="pv-h">기념일</h2>
    ${nm ? `<div class="cr-card pv-next"><p class="cr-card__kicker">${icon('clock')} 다음 기념일</p><p class="pv-big">${esc(U.milestoneLabel(nm))}</p>
      <p class="pv-countdown" aria-live="off"><b data-cd="d">${nm.countdown.d}</b>일 <b data-cd="h">${nm.countdown.h}</b>시간 <b data-cd="m">${nm.countdown.m}</b>분 <b data-cd="s">${nm.countdown.s}</b>초</p></div>` : ''}
    <ol class="pv-anns">${anns.map((a) => `<li class="${a.past ? 'is-past' : ''}"><b>${a.years}</b><span>주년</span><em></em><small>${a.past ? '지나왔어요' : `${nf(a.daysLeft)}일 남음`}</small></li>`).join('')}</ol>
  </section>

  ${cfg.photos.length ? `<section class="pv-sec" aria-labelledby="pv-h-ph"><h2 id="pv-h-ph" class="pv-h">사진</h2>
    <ul class="pv-photos">${cfg.photos.map((p, i) => `<li><img src="${esc(p.url)}" alt="${esc(p.alt || p.caption || '사진 ' + (i + 1))}" style="object-position:${p.focus.x}% ${p.focus.y}%" loading="lazy">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</li>`).join('')}</ul></section>` : ''}

  <section class="pv-sec pv-grid pv-grid--2" aria-labelledby="pv-h-letter">
    <h2 id="pv-h-letter" class="pv-h">편지와 게임</h2>
    <div class="cr-letter"><p class="cr-letter__to">${esc(c.to)}에게,</p><div class="cr-letter__lines">${D.letter.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div><p class="cr-letter__sign">${esc(D.letter.sign)}</p></div>
    <article class="cr-card cr-card--night"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('lock')} 비밀 단어</p>
      <p class="pv-secret__hint">${esc(D.secretWord.hint)}</p>
      <div class="cr-board"><div class="cr-board__row">${swTiles.map(() => '<span class="x"></span>').join('')}</div></div>
      <p class="cr-help" style="color:#E8B9C6;margin-top:14px">자모 ${swTiles.length}칸 · ${esc(c.to)}에게 기회는 여섯 번이에요.</p>
      <p class="cr-card__kicker" style="margin-top:22px">${icon('music')} 우리의 노래</p>
      <p class="pv-big" style="color:#fff">${esc(D.song.title)}</p><p class="cr-help" style="color:#E8B9C6">${esc(D.song.artist)}</p>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ch">
    <h2 id="pv-h-ch" class="pv-h">켜진 챕터 <small>${enabled.length}</small></h2>
    <ul class="pv-chips">${enabled.map((d) => `<li>${icon('check')} ${esc(d.title)}</li>`).join('')}</ul>
    ${B ? `<p class="cr-help" style="margin-top:10px">책: 사진 ${B.picList.length}장 · 헌사 ‘${esc(B.book.dedication.line)}’</p>` : ''}
  </section>

  <section class="pv-sec pv-final">
    <h2 class="cr-title" style="font-size:clamp(26px,3.4vw,36px)">마음에 드셨나요?</h2>
    <p class="cr-lead">플랜을 고르면 선물을 전할 링크와 QR 코드를 받을 수 있어요.</p>
    <div class="pv-open"><a class="btn btn--primary btn--lg" href="checkout.html?d=${encodeURIComponent(id)}">플랜 고르기 ${icon('arrow')}</a>
      <a class="btn btn--ghost btn--lg" href="criar.html?d=${encodeURIComponent(id)}#pronto">${icon('edit')} 계속 수정하기</a></div>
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
