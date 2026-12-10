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
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">下書きが見つかりません</h1><p class="cr-lead">プレビューは、ギフトを作ったのと同じブラウザで、エディターから開けます。</p><a class="btn btn--primary" href="criar.html">エディターへ ${icon('arrow')}</a></section>`;
    return;
  }
  const id = got.id;
  if (window.LCDB) { LCDB.track('view_previa'); LCDB.notice(); }
  // link desativado/expirado no painel admin (?adm=1 = aberto pelo próprio painel)
  const linkSt = S.linkStatus ? S.linkStatus(id) : 'active';
  if (linkSt !== 'active' && !q.has('adm')) {
    main.innerHTML = `<section class="pv-empty"><h1 class="cr-title">このギフトは現在ご覧いただけません</h1><p class="cr-lead">${linkSt === 'expired' ? 'このリンクの公開期間は終了しました。' : 'このリンクは無効になっています。'}ギフトを贈った方は、サポートまでお問い合わせください。</p><a class="btn btn--primary" href="index.html">トップページへ ${icon('arrow')}</a></section>`;
    return;
  }
  document.getElementById('pv-back').href = 'criar.html?d=' + encodeURIComponent(id) + '#pronto';
  const cfg = await S.hydrate(got.config, ROOT);
  const v = C.validate(cfg);
  const D = A.toStories(cfg, { root: ROOT });
  const B = C.hasLivro(cfg) ? A.toBook(cfg, { root: ROOT }, D) : null;
  const n = D.n, c = cfg.couple, city = cfg.start.city;
  const P = C.PRODUCTS[cfg.product];
  document.title = `プレビュー｜${c.from || '…'}から${c.to || '…'}へ — Love Cupido`;

  const m = n.dayOne.moon, se = n.dayOne.season, cal = n.calendar, sky = n.starMap, nm = n.nextMilestone;
  const anns = G.anniversaries(cfg.start.date, cfg.start.time || '12:00', city && city.tz, new Date(), Math.max(10, n.years + 3));
  const enabled = C.chaptersFor(cfg.product).filter((d) => cfg.chapters[d.id] && cfg.chapters[d.id].on);
  // 日本版の表示用ヘルパー
  const isDate = (x) => x instanceof Date && !isNaN(x);
  const F = D.fmt || {};
  const startWd = F.longWd && isDate(D.start) ? F.longWd(D.start) : (cfg.start.date ? U.dateLabel(cfg.start.date) : D.startLabel);
  const ruby = (txt, kana) => kana ? `<ruby>${esc(txt)}<rt>${esc(kana)}</rt></ruby>` : esc(txt);
  const hemi = /南|sul|south/i.test(String((se && se.hemisphere) || '')) ? '南半球' : '北半球';
  const moonFrac = m.fraction != null ? m.fraction : (m.illumination || 0) / 100;
  const moonSide = m.litSide || (m.southern ? (m.waxing ? 'left' : 'right') : (m.waxing ? 'right' : 'left'));
  const man = (x) => x >= 1e8 ? nf(x / 1e8, 1) + '億' : nf(Math.round(x / 1e4)) + '万';   // 1万 = 10,000 · 1億 = 10^8
  const beats = n.heartbeats != null ? man(n.heartbeats) : man((n.heartbeatsMi || 0) * 1e6);
  const open = (p) => `presente/rascunho.html?p=${p}&d=${encodeURIComponent(id)}${q.has('adm') ? '&adm=1' : ''}`;

  main.innerHTML = `
  ${v.ok ? '' : `<div class="pv-warn" role="status">${icon('sparkle')} エディターで、まだ入力されていない項目があります：${esc(v.errors.map((e) => e.msg).join(' · '))}</div>`}
  <section class="pv-hero">
    <div class="pv-hero__photo"${cfg.photos[0] ? ` style="background-image:url('${esc(cfg.photos[0].url)}');background-position:${cfg.photos[0].focus.x}% ${cfg.photos[0].focus.y}%"` : ''}></div>
    <div class="pv-hero__copy">
      <p class="cr-kicker">${icon(cfg.product === 'livro' ? 'book' : cfg.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p>
      <h1 class="cr-title" tabindex="-1">${esc(c.to)}へ、<wbr><em>愛をこめて</em></h1>
      <p class="cr-lead">${esc(c.from)}より · ${esc(D.startLabel)}${city ? `、${esc(city.name)}で` : 'に'}はじまったふたり</p>
      <div class="pv-open">
        ${C.hasRetro(cfg) ? `<a class="btn btn--primary btn--lg" href="${open('retro')}" target="_blank" rel="opener">${icon('play')} ふりかえりを開く</a>` : ''}
        ${C.hasLivro(cfg) ? `<a class="btn btn--${C.hasRetro(cfg) ? 'ghost' : 'primary'} btn--lg" href="${open('livro')}" target="_blank" rel="opener">${icon('book')} 絵本を開く</a>` : ''}
      </div>
      <p class="cr-help">プレビューでは、あなたの入力内容で実際のギフトを開きます。仕上げの調整が終わるまで、一部の画面には見本のふたりが表示されることがあります。</p>
    </div>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-count">
    <h2 id="pv-h-count" class="pv-h">ふたりで過ごした時間</h2>
    <div class="pv-count cr-card cr-card--night"><div class="cr-stars"></div>
      <div class="pv-count__big"><b data-c="y">${n.ymd.y}</b><span>年</span><b data-c="m">${n.ymd.m}</b><span>か月</span><b data-c="d">${n.ymd.d}</b><span>日</span></div>
      <p class="pv-count__live" aria-live="off"><span data-c="min">${nf(n.minutes)}</span> 分 · <span data-c="sec">${nf(n.seconds)}</span> 秒</p>
    </div>
    <ul class="pv-nums">
      ${[[nf(n.days), '日をいっしょに'], [nf(n.weeks), '週間'], [nf(n.weekends), '回の週末'], [nf(n.moons), '回の満月'], [beats, '回の鼓動'],
        [nf(n.laps, 2), '周、太陽のまわりを'], [man(n.kmSpace), 'km、地球が宇宙を進んだ距離'], [nf(n.songPlays), `回、「${esc(cfg.song.title)}」が流れた計算`]].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}
    </ul>
  </section>

  <section class="pv-sec pv-grid" aria-labelledby="pv-h-day">
    <h2 id="pv-h-day" class="pv-h">はじまりの日</h2>
    <article class="cr-card pv-day">
      <p class="cr-card__kicker">${icon('calendar')} ${esc(D.dayOne.place)}</p>
      <p class="pv-day__wd">あの日は${esc(n.dayOne.weekday)}</p>
      <p class="pv-day__date">${esc(startWd)}${D.dayOne.time ? ' ' + esc(D.dayOne.time) : ''}</p>
      <table class="pv-cal" aria-label="${cal.year}年${esc(cal.monthName)}のカレンダー">
        <caption>${cal.year}年 ${esc(cal.monthName)}</caption>
        <thead><tr>${cal.weekdayLabels.map((w) => `<th scope="col">${w}</th>`).join('')}</tr></thead>
        <tbody>${cal.weeks.map((w) => `<tr>${w.map((d) => `<td${d === cal.highlight ? ' class="is-day" aria-current="date"' : ''}>${d || ''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      <p class="cr-help">その年の${nf(n.dayOne.dayOfYear)}日目でした。</p>
    </article>
    <article class="cr-card cr-card--night pv-moon"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('star')} あの夜の月</p>
      ${U.moonSVG(moonFrac, moonSide, 150, `${m.name}${m.kana ? `（${m.kana}）` : ''}・${m.illumination}%が輝く月`)}
      <p class="pv-moon__name">${ruby(m.name, m.kana)}</p>
      <p class="pv-moon__pct">輝いている面 ${m.illumination}% · 月齢 ${nf(m.age, 1)}</p>
      <p class="cr-help pv-moon__note">${m.southern ? '南半球から見た姿で描いています（北半球とは光る側が左右逆になります）。' : '北半球から見た姿で描いています。'}</p>
    </article>
    <article class="cr-card pv-season">
      <p class="cr-card__kicker">${icon('sparkle')} 季節</p>
      <p class="pv-big pv-season__name">${ruby(se.name, se.kana)}</p>
      <p class="cr-help">${hemi}の${esc(se.name)}、${nf(se.day)}日目。${se.sekki && se.sekki.name ? `二十四節気では「${ruby(se.sekki.name, se.sekki.kana)}」のころでした。` : ''}</p>
      <p class="cr-card__kicker" style="margin-top:18px">${icon('star')} ${esc(city ? city.name : 'その街')}の空</p>
      <dl class="pv-dl">
        <div><dt>地方恒星時</dt><dd>${esc(sky.lst.text)}</dd></div>
        <div><dt>天頂</dt><dd>赤経 ${nf(sky.zenith.ra / 15, 2)}h · 赤緯 ${nf(sky.zenith.dec, 2)}°</dd></div>
        <div><dt>月</dt><dd>${sky.moonUp ? `空に、高度 ${nf(sky.moon.alt, 0)}°` : '地平線の下'}</dd></div>
        <div><dt>太陽</dt><dd>${sky.night ? 'すでに夜でした' : sky.sun.alt > 0 ? 'まだ昼間でした' : '薄明のころでした'}</dd></div>
      </dl>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ann">
    <h2 id="pv-h-ann" class="pv-h">記念日と節目</h2>
    ${nm ? `<div class="cr-card pv-next"><p class="cr-card__kicker">${icon('clock')} 次の節目</p><p class="pv-big">${esc(nm.label)}</p>
      <p class="pv-countdown" aria-live="off">あと <b data-cd="d">${nm.countdown.d}</b>日 <b data-cd="h">${nm.countdown.h}</b>時間 <b data-cd="m">${nm.countdown.m}</b>分 <b data-cd="s">${nm.countdown.s}</b>秒</p></div>` : ''}
    <ol class="pv-anns">${anns.map((a) => `<li class="${a.past ? 'is-past' : ''}"><b>${a.years}</b><span>周年</span><em>${esc(a.name || '')}</em><small>${a.past ? '迎えました' : `あと${nf(a.daysLeft)}日`}</small></li>`).join('')}</ol>
  </section>

  ${cfg.photos.length ? `<section class="pv-sec" aria-labelledby="pv-h-ph"><h2 id="pv-h-ph" class="pv-h">ふたりの写真</h2>
    <ul class="pv-photos">${cfg.photos.map((p, i) => `<li><img src="${esc(p.url)}" alt="${esc(p.alt || p.caption || '写真 ' + (i + 1))}" style="object-position:${p.focus.x}% ${p.focus.y}%" loading="lazy">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</li>`).join('')}</ul></section>` : ''}

  <section class="pv-sec pv-grid pv-grid--2" aria-labelledby="pv-h-letter">
    <h2 id="pv-h-letter" class="pv-h">手紙とゲーム</h2>
    <div class="cr-letter"><p class="cr-letter__to">${esc(c.to)}へ</p><div class="cr-letter__lines">${D.letter.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div><p class="cr-letter__sign">${esc(D.letter.sign)}</p></div>
    <article class="cr-card cr-card--night"><div class="cr-stars"></div>
      <p class="cr-card__kicker">${icon('lock')} ひみつの言葉</p>
      <p class="pv-secret__hint">${esc(D.secretWord.hint)}</p>
      <div class="cr-board"><div class="cr-board__row">${D.secretWord.word.split('').map(() => '<span class="x"></span>').join('')}</div></div>
      <p class="cr-help pv-night-note" style="margin-top:14px">${D.secretWord.word.length}文字 · ${esc(c.to)}のチャンスは6回。</p>
      <p class="cr-card__kicker" style="margin-top:22px">${icon('music')} ふたりの曲</p>
      <p class="pv-big pv-night-title">${esc(D.song.title)}</p><p class="cr-help pv-night-note">${esc(D.song.artist)}</p>
    </article>
  </section>

  <section class="pv-sec" aria-labelledby="pv-h-ch">
    <h2 id="pv-h-ch" class="pv-h">収録する章 <small>${enabled.length}</small></h2>
    <ul class="pv-chips">${enabled.map((d) => `<li>${icon('check')} ${esc(d.title)}</li>`).join('')}</ul>
    ${B ? `<p class="cr-help" style="margin-top:10px">絵本：写真${B.picList.length}枚をページに配置 · 献辞「${esc(B.book.dedication.line)}」</p>` : ''}
  </section>

  <section class="pv-sec pv-final">
    <h2 class="cr-title" style="font-size:clamp(26px,3.4vw,36px)">気に入っていただけましたか？</h2>
    <p class="cr-lead">公開期間を選ぶと、手渡し用のリンクとQRコードがすぐに届きます。</p>
    <div class="pv-open"><a class="btn btn--primary btn--lg" href="checkout.html?d=${encodeURIComponent(id)}">プランを選ぶ ${icon('arrow')}</a>
      <a class="btn btn--ghost btn--lg" href="criar.html?d=${encodeURIComponent(id)}#pronto">${icon('edit')} 編集を続ける</a></div>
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
