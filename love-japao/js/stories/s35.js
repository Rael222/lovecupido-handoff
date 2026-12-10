/* Love Cupido · stories · s35 · ストーリーズでシェア (last story: gated 'min', the section scrolls)
   和 · edição japonesa. O kit de compartilhar: uma manchete 「ふたりを、世界へ。」, o cartão 桜 do casal (entra
   inclinado, assenta, flutua em 3D, um brilho o cruza uma vez), o carrossel de 15 mini cartazes (13 + 2 animados)
   que abrem em tamanho grande num visualizador com シェア / anterior / próximo, 「ポスターを保存」, 「リンクをコピー」,
   「もう一度見る」 (recomeça com o splash) e, mais abaixo, o cartão de "retribuir" (熨斗 com 水引) para quem ganhou.
   Motion (t = 0 = start of the shoji wipe):
     0 kicker (600) · 0 / 67 title phrases rise (700) · 67 share card op 0 -> 1, y 15cqw rot 2.9deg -> 0 / -1.5deg
     (spring ~1250) · 550 kit block (780) · 700 actions (630) · 1000 sheen sweeps the card (700)
     idle: float wrapper 3D sway (8 s) · scroll: thumbs rise as they enter (600, +60 ms each), give-back card (700).
   Posters are drawn in HTML/CSS (each poster is its own container: units = poster cqw). Export to PNG: the poster
   is serialised into an SVG foreignObject with the story CSS, the Japanese web fonts (subset to the poster's own
   characters with Google Fonts' text= parameter, inlined as data URLs) and photos inlined, drawn on a canvas. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;
  const PH = ROOT + 'assets/stories/photos/';

  /* ---------- copy (ja) ---------- */
  const COPY = {
    title: ['ふたりを、', '世界へ。'],             // two lines
    days: (n) => `${n}日`,
    started: 'はじまりの日', song: '主題歌', club: '倶楽部', season: '季節', minutes: 'いっしょにいた時間', unitMin: '分',
    makeYours: 'あなたもつくる →',
    kit: 'ストーリーズ用キット', kitCount: 'ポスター15枚 · うち2枚は動く',
    hint: 'ポスターをタップすると、一枚ずつ投稿できます。',
    save: 'ポスターを保存', saving: 'ポスターを準備中…', saved: 'ポスターの準備ができました',
    copy: 'リンクをコピー', copied: 'コピーしました', again: 'もう一度見る',
    share: 'シェア', download: 'ポスターを保存', back: 'キットにもどる', prev: '前のポスター', next: '次のポスター',
    open: (label) => `「${label}」のポスターをひらく`,
    shot: 'ここでは画像をつくれませんでした。この画面をスクリーンショットして保存してください。',
    give: {
      kicker: 'あなたへの、ひとつの提案',
      title: (to) => `${to}に、\nお返しを。`,
      body: (to) => `ここにある画面はぜんぶ、${to}があなたを想ってつくったもの。今度は、あなたが${to}をよろこばせる番です。ふたりらしい贈りもので。`,
      products: [['ふたりの本', 'いっしょにページをめくって', 'book'], ['ふたりの映画', 'ソファで、再生ボタンを', 'film']],
      cta: (to) => `${to}への贈りものをつくる`,
      note: '思い出を選ぶだけ。あとは、わたしたちにおまかせください。',
      to: '贈る相手', from: '贈り主', noshi: '御礼',
    },
    foot: '愛をこめて · Love Cupido',
    poster: {
      yearcard: '今年のカード', resumo: 'まとめ', top: '100組のうち', days: '一日一日', bodas: '記念日の名前', space: '宇宙の旅',
      live: 'いまも刻む時間', cover: '表紙', mins: '分の数', song: 'ふたりの歌', moon: 'あの夜の月', map: '思い出の場所',
      club: '倶楽部', season: 'はじまりの季節', next: '次の記念日',
    },
  };
  const HERO_PHOTO = ['p01-retrato.webp', '50% 42%', '頬を寄せあって笑う、ゆいとはると'];
  const HEART = 'M50 80 L25.5 55.5 A17 17 0 0 1 50 31.5 A17 17 0 0 1 74.5 55.5 Z';
  const ICON = {
    book: '<svg class="s35-pic" viewBox="0 0 40 40" aria-hidden="true"><rect class="s35-pic-a" x="6" y="4" width="28" height="32" rx="3.5"/><path class="s35-pic-b" d="M11 4v32"/><path class="s35-pic-c" d="M22.5 26.5 17.6 21.6a3.4 3.4 0 0 1 4.9-4.7 3.4 3.4 0 0 1 4.9 4.7Z"/></svg>',
    film: '<svg class="s35-pic" viewBox="0 0 40 40" aria-hidden="true"><rect class="s35-pic-d" x="3" y="7" width="34" height="26" rx="4"/><path class="s35-pic-e" d="M3 13h34M3 27h34"/><path class="s35-pic-f" d="M17 16.5v7l6-3.5Z"/></svg>',
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const mark = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/><path d="${HEART}"/></svg>`;
  const img = (f, pos, alt) => `<img src="${PH + f}" alt="${esc(alt || '')}" style="object-position:${pos}" decoding="async" draggable="false">`;
  /* Japanese line breaking: <wbr> between phrases (文節) of plain-text paragraphs, so they never break mid-word */
  const unesc = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const wbr = (t) => (window.LCKit && LCKit.phrases ? LCKit.phrases(unesc(t)).map(esc).join('<wbr>') : t);
  const wbrText = (html) => html.replace(/(<p class="(?:pl|pk|pk pc-k|pcl-t|pn)">)([^<]+)(<\/p>)/g, (m, a, t, c) => a + wbr(t) + c);
  const seal = (d, size) => (window.LCKit && LCKit.hanko ? LCKit.hanko((d.couple && d.couple.kanji) || ['結', '陽'], { size, rot: -5, solid: true }) : '');
  /* a photo of the demo (file in assets/stories/photos) or, in a buyer's gift, one of theirs ({ src, focus, alt }) */
  const pic = (d, f, pos, alt, role) => {
    const p = d.custom && d.photos && ((role && d.photos[role]) || d.photos.casal);
    return p ? `<img src="${esc(p.src)}" alt="${esc(alt == null ? '' : p.alt || '')}" style="object-position:${esc(p.focus || pos)}" decoding="async" draggable="false">` : img(f, pos, alt);
  };
  /* width of a line in em (full-width 1, Latin / digits / spaces about .56) and the scale that fits it in `room` em */
  const ems = (t) => Array.from(String(t)).reduce((a, ch) => a + (/[\u0000-\u00ff]/.test(ch) ? 0.56 : 1), 0);
  const fitK = (t, room) => Math.min(1, room / Math.max(0.1, ems(t)));
  const first = (t) => String(t || '').trim().split(/\s+/)[0];
  const on = (d, id) => !(d.custom && d.enabled && d.enabled[id] === false);   // chapters turned off in a buyer's gift
  const dayCount = (d) => (d.custom ? Math.max(1, (d.n && d.n.days) || 0) : ((d.n && d.n.days) || 0));   // a buyer's first day is day 1
  /* when, in the day, day one happened (the demo: 21:30 -> 夜); '' when the buyer gave no time */
  const partOfDay = (d) => {
    if (d.custom && !(d.dayOne && d.dayOne.time)) return '';
    const h = d.start instanceof Date ? d.start.getHours() : 21;
    return h >= 5 && h < 10 ? '朝' : h < 16 && h >= 10 ? '昼' : h >= 16 && h < 19 ? '夕方' : '夜';
  };

  /* ---------- the 桜 share card (its own container: units = card cqw) ---------- */
  function heroCard(d) {
    const n = d.n || {}, S = d.start;
    const start = d.fmt.long ? d.fmt.long(S) : `${S.getFullYear()}年${S.getMonth() + 1}月${S.getDate()}日`;
    const season = (n.dayOne && n.dayOne.season && n.dayOne.season.name) || '春';
    const names = d.couple.names, nk = d.custom ? fitK(names, 8.2) : 1;
    // the club cell only when the club chapter is on; otherwise the moon of day one
    const cell4 = on(d, 'club') ? [COPY.club, (d.club && d.club.category) || '一心同体'] : ['あの夜の月', (n.dayOne && n.dayOne.moon && n.dayOne.moon.name) || '月'];
    return `
<div class="s35-card">
  <i class="wa-washi"></i>
  <div class="s35-cbrand">${mark('s35-cmark')}<span>${esc(d.title)}</span><span class="s35-cdays">${esc(COPY.days(d.fmt.nf(dayCount(d))))}</span></div>
  <div class="s35-cphoto">${pic(d, HERO_PHOTO[0], HERO_PHOTO[1], HERO_PHOTO[2], 'casal')}<span class="s35-csticker">${seal(d, '17.5cqw')}</span></div>
  <p class="s35-cnames"${nk < 1 ? ` style="font-size:${(10.6 * nk).toFixed(2)}cqw"` : ''}>${esc(names)}</p>
  <div class="s35-crule"><p class="s35-clabel">${esc(COPY.minutes)}</p><p class="s35-cmin"><span data-live-min>${esc(d.fmt.nf(n.minutes || 0))}</span><small>${esc(COPY.unitMin)}</small></p></div>
  <div class="s35-crule s35-cgrid">
    <div><p class="s35-clabel">${esc(COPY.started)}</p><p class="s35-cval">${esc(start)}</p></div>
    <div><p class="s35-clabel">${esc(COPY.song)}</p><p class="s35-cval">${esc(d.song.title)}</p></div>
    <div><p class="s35-clabel">${esc(cell4[0])}</p><p class="s35-cval">${esc(cell4[1])}</p></div>
    <div><p class="s35-clabel">${esc(COPY.season)}</p><p class="s35-cval">${esc(season)}</p></div>
  </div>
  <p class="s35-cfoot"><span>${esc(COPY.makeYours)}</span><span>${esc((d.summary && d.summary.link) || 'lovecupido.com')}</span></p>
</div>`;
  }

  /* ---------- the 15 posters (each a 9:16 container; units = poster cqw) ---------- */
  function posters(d) {
    const n = d.n || {}, c = d.couple, S = d.start, nf = d.fmt.nf, L = COPY.poster;
    const link = (d.summary && d.summary.link) || 'lovecupido.com';
    const since = d.fmt.full ? d.fmt.full(S) : `${S.getFullYear()}.${pad(S.getMonth() + 1)}.${pad(S.getDate())}`;
    const sinceJ = d.fmt.long ? d.fmt.long(S) : `${S.getFullYear()}年${S.getMonth() + 1}月${S.getDate()}日`;   // in sentences: 2023年3月14日
    const mast = `<div class="pm">${mark('pm-mark')}<span>${esc(d.title)}</span></div>`;
    const url = `<div class="pu"><span>${esc(d.custom && ems(c.names) > 14 ? `${first(c.a)} & ${first(c.b)}` : c.names)}</span><span>${esc(link)}</span></div>`;
    const ann = n.anniversary || {}, cur = ann.current || { years: n.years, name: '' }, nxt = ann.next || null;
    const days = dayCount(d);
    // 記念日の名前: the one they reached, or (a buyer's first year) the first one on its way
    const young = !!d.custom && !ann.current;
    const bodasK = young ? '最初の記念日 · その名前は' : `${cur.years || n.years}年目 · 記念日の名前は`;
    const bodasT = young ? (nxt ? nxt.name : '紙婚式') : (cur.name || '愛');
    const bodasL = young ? (nxt ? nxt.line || '' : '') : (cur.line || '');
    const bodasN = young ? `<p class="pn">あと<b>${esc(nf(Math.max(1, ann.daysLeft || 0)))}</b>日</p>` : (nxt ? `<p class="pn">次は<b>${esc(nxt.name)}</b>（${esc(nxt.years)}年目）</p>` : '');
    const laps = n.laps || 0;
    const lapsTxt = d.custom && laps < 1 ? `地球はふたりを乗せて、太陽のまわりをもう${Math.max(1, Math.round(laps * 100))}%進んだ。` : `地球はふたりを乗せて、太陽のまわりを${laps}周した。`;
    const pod = partOfDay(d);
    const cover = d.custom && ems(c.a + c.b) > 9 ? { a: first(c.a), b: first(c.b) } : { a: c.a, b: c.b };
    const coverK = d.custom ? fitK(cover.a + cover.b + 'と', 5.8) : 1;
    const clubName = (d.club && d.club.name) || '離れられないふたり倶楽部';
    const clubK = d.custom ? Math.max(0.62, fitK(clubName, 19)) : 1;
    const moon = (n.dayOne && n.dayOne.moon) || { name: '月', illumination: 50, waxing: false };
    const season = (n.dayOne && n.dayOne.season) || { name: '春', day: 1 };
    const sekki = season.sekki && season.sekki.name;
    const km = n.kmSpace || 0;
    const kmTxt = km >= 1e8 ? (Math.round(km / 1e7) / 10).toFixed(1) : nf(Math.round(km / 1e4));
    const kmUnit = km >= 1e8 ? '億km' : '万km';
    const top = (n.percentile && n.percentile.top) || 20;
    const mins = nf(n.minutes || 0);
    const minPad = mins.length < 2 ? '0' + mins : mins;                 // the two reels always have a digit each
    const minHead = minPad.slice(0, -2), minTail = minPad.slice(-2);
    const dots = Array.from({ length: 100 }, (_, i) => `<i style="--k:${i}"${i < top ? ' class="on"' : ''}></i>`).join('');
    const allPlaces = d.places || [];
    const places = d.custom ? allPlaces.slice(0, 12) : allPlaces.slice(0, 5);   // a buyer's 1–12 places
    const labelled = places.length <= 6;                                         // past six the dots stay unlabelled
    const placeNames = places.length > 6 ? places.slice(0, 6).map((p) => p.name).join('・') + ` ほか${places.length - 6}か所` : places.map((p) => p.name).join('・');
    const lat = places.map((p) => p.lat), lng = places.map((p) => p.lng);
    const [la0, la1, lo0, lo1] = [Math.min(...lat), Math.max(...lat), Math.min(...lng), Math.max(...lng)];
    const pts = places.map((p) => [12 + 76 * (p.lng - lo0) / ((lo1 - lo0) || 1), 10 + 64 * (la1 - p.lat) / ((la1 - la0) || 1)]);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const reel = (digit, k) => `<span class="pr"><span class="pr-s" style="--to:${digit};--k:${k}">${'01234567890123456789'.split('').map((ch) => `<b>${ch}</b>`).join('')}</span></span>`;
    const wd = (d.n && d.n.dayOne && d.n.dayOne.weekday) || '火曜日';
    const party = d.custom ? '' : (d.dayOne && d.dayOne.venue) ? 'ミカの誕生日会' : 'あの夜';
    const moonLine = d.custom ? `${moon.illumination}%の明るさで、${c.city || ''}の空にいた。` : `${moon.illumination}%の明るさで、${party}を見ていた。`;
    const list = [
      [L.yearcard, 'yearcard', `${mast}
        <div class="py-card"><div class="py-frame"><span class="py-chk"></span><span class="py-rings"></span></div>
          <div class="py-photo">${d.custom && d.yearCard && d.yearCard.photo ? `<img src="${esc(d.yearCard.photo)}" alt="" style="object-position:${esc(d.yearCard.focus || '50% 40%')}" decoding="async" draggable="false">` : img('p20-reveillon.webp', '50% 40%')}</div><span class="py-year">${esc(d.year)}</span>
          <div class="py-rows"><div><p>${esc(COPY.minutes)}</p><b>${esc(mins)}<small>分</small></b></div><div><p>${esc(COPY.song)}</p><b>${esc(d.song.title)}</b></div></div>
        </div>${url}`],
      [L.resumo, 'resumo', `<div class="pr-wrap">${heroCard(d)}</div>`],
      [L.top, 'top', `${mast}<p class="pk">同じころに付き合いはじめた100組のうち</p><div class="pd">${dots}</div>
        <p class="pt pt--acc">${esc(top)}<small>組</small></p><p class="pl">だけが、いまもいっしょ。ふたりは、そのひと組。</p>${url}`, true],
      [L.days, 'days', `${mast}<span class="pdays" style="--rows:${Math.floor(days / 42)};--rest:${days % 42}" aria-hidden="true"></span><p class="pk">どの一日も、大切だった</p><p class="pt pt--xl">${esc(nf(days))}</p><p class="pt pt--s">日、いっしょに</p>
        <span class="pg"></span><p class="pl">一日にひとつの点。${esc(sinceJ)}から今日まで。光っているのが、今日。</p>${url}`],
      [L.bodas, 'bodas', `${mast}<p class="pk">${esc(bodasK)}</p><p class="pt pt--xl pt--fit">${esc(bodasT)}</p>
        <p class="pl">${esc(bodasL)}</p>${bodasN}${url}`],
      [L.space, 'space', `${mast}<div class="po"><span class="po-ring"></span><span class="po-sun"></span><span class="po-earth"></span></div>
        <p class="pk">ふたりで、宇宙を旅した距離</p><p class="pt pt--xl">${esc(kmTxt)}</p><p class="pt pt--s">${esc(kmUnit)}</p>
        <p class="pl">${esc(lapsTxt)}</p>${url}`],
      [L.live, 'live', `${mast}<p class="pk">${esc(COPY.minutes)}</p><p class="pt pt--l pv"><span>${esc(minHead)}</span>${reel(minTail[0], 0)}${reel(minTail[1], 1)}</p>
        <p class="ph">分、いまもカウント中…</p><span class="pheart"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></span>${url}`, true],
      [L.cover, 'cover', `${mast}<div class="pc-photo">${pic(d, 'p01-retrato.webp', '50% 42%', null, 'casal')}</div>
        <p class="pt pt--l pc-names"${coverK < 1 ? ` style="font-size:${(15 * coverK).toFixed(2)}cqw"` : ''}>${esc(cover.a)}<em>と</em>${esc(cover.b)}</p><p class="pk pc-k">ふたりの物語を、画面に</p>${url}`],
      [L.mins, 'mins', `${mast}<p class="pk">いっしょにいた時間</p><p class="pt pt--l">${esc(mins)}</p><p class="pt pt--s">分</p>
        <span class="pheart pheart--s"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></span><p class="pl">その一分一分を、選んできた。</p>${url}`],
      [L.song, 'song', `${mast}<div class="pv-disc"><span class="pv-label">${pic(d, 'p19-selfie.webp', '45% 38%', null, 'selfie')}</span></div>
        <p class="pk">${esc(COPY.song)}</p><p class="pt pt--m">${esc(d.song.title)}</p><p class="pl">出会った日から、およそ${esc(nf(n.songPlays || 0))}回再生。</p>${url}`],
      [L.moon, 'moon', `${mast}<div class="pmn" style="--lit:${moon.illumination}%"><span class="pmn-sh${moon.waxing ? ' is-wax' : ''}"></span></div>
        <p class="pk">${esc(sinceJ)}の月</p><p class="pt pt--m">${esc(moon.name)}</p><p class="pl">${esc(moonLine)}</p>${url}`],
      [L.map, 'map', `${mast}<svg class="pmap" viewBox="0 0 100 84" aria-hidden="true"><path d="${path}"/>${pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join('')}${(labelled ? pts : []).map((p, i) => `<text x="${(p[0] + (p[0] > 60 ? -4 : 4)).toFixed(1)}" y="${(p[1] + (i % 2 ? -4.2 : 7)).toFixed(1)}" text-anchor="${p[0] > 60 ? 'end' : 'start'}">${esc(places[i].name)}</text>`).join('')}</svg>
        ${places.length > 1 || !d.custom ? `<p class="pk">${places.length}か所をめぐる、ひとつの道</p><p class="pt pt--l">${esc(nf(n.routeKm || 0))}<small>km</small></p>`
    : `<p class="pk">すべてが始まった場所</p><p class="pt pt--l">${esc((places[0] && places[0].name) || c.city || '')}</p>`}
        <p class="pl">${d.custom && places.length < 2 ? 'ここが出発点。地図の続きは、これからふたりで描いていく。' : esc(placeNames)}</p>${url}`],
      [L.club, 'club', `${mast}<div class="pcl"><p class="pcl-k">公式会員証</p><p class="pcl-t"${clubK < 1 ? ` style="font-size:${(6 * clubK).toFixed(2)}cqw"` : ''}>${esc(clubName)}</p>
        <p class="pcl-n">${esc((d.club && d.club.number) || '')}</p><div class="pcl-row"><span>入会<b>${esc(since)}</b></span><span>有効期限<b>${esc((d.club && d.club.validity) || '無期限')}</b></span></div>
        <span class="pcl-seal">${seal(d, '17cqw')}</span></div><p class="pl">${esc((d.club && d.club.line) || '')}</p>${url}`],
      [L.season, 'season', `${mast}<span class="ps-sun"></span><p class="pk">はじまりの日は</p><p class="pt pt--xl pt--fit">${esc(season.name)}</p>
        <p class="pl">${sekki ? `二十四節気は「${esc(sekki)}」。` : ''}季節の${esc(season.day)}日目、${esc(c.city || '東京')}の${esc(wd)}${pod ? 'の' + esc(pod) : ''}。</p>${url}`],
      [L.next, 'next', `${mast}<p class="pk">次の記念日まで、あと</p><p class="pt pt--xl">${esc(ann.daysLeft || 0)}</p>
        <p class="pt pt--s">日で${esc(ann.nextYears || '')}周年</p><p class="pl">${ann.nextDate ? esc(d.fmt.longWd ? d.fmt.longWd(ann.nextDate) : d.fmt.full(ann.nextDate)) + '。' : ''}そろそろ、何を着るか考えはじめて。</p>${url}`, false, `--lived:${Math.max(0, Math.min(100, Math.round(100 - (ann.daysLeft || 0) / 3.65)))}`],
    ];
    // a buyer's kit leaves out what is not in their gift: chapters turned off, a song they did not pick
    const skip = { club: !on(d, 'club'), map: !on(d, 'places'), song: !!(d.custom && d.song && d.song.none) };
    return list.filter(([, id]) => !skip[id]).map(([label, id, inner, anim, style]) => ({ label, id, anim: !!anim, html: `<div class="s35-pst s35-pst--${id}"${style ? ` style="${style}"` : ''}><div class="pbody">${wbrText(inner)}</div></div>` }));
  }

  /* ---------- PNG export (SVG foreignObject -> canvas) ----------
     The Japanese faces are large and split by unicode-range, so they are requested subset to the exact characters of
     the poster being exported (Google Fonts css2 `text=`), and inlined as data URLs (a foreignObject image cannot
     fetch anything itself). Same families as the hub page link. */
  const FONT_FAMILIES = 'family=Shippori+Mincho+B1:wght@500;600;700;800&family=Zen+Old+Mincho:wght@400;700;900&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&family=Klee+One:wght@400;600&family=Yuji+Syuku&family=Dela+Gothic+One&family=DM+Mono:wght@400;500';
  const FONT_URL = 'https://fonts.googleapis.com/css2?' + FONT_FAMILIES + '&display=block';
  const FONT_LOADS = ['800 40px "Shippori Mincho B1"', '700 40px "Shippori Mincho B1"', '500 40px "Shippori Mincho B1"', '700 20px "Zen Kaku Gothic New"',
    '500 20px "Zen Kaku Gothic New"', '600 20px "Klee One"', '400 20px "Yuji Syuku"', '500 20px "DM Mono"'];
  let cssCache = null;
  const fontCache = new Map();
  const toDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  async function storyCSS() {
    if (cssCache) return cssCache;
    const get = (u) => fetch(u).then((r) => (r.ok ? r.text() : ''));
    const [kit, own] = await Promise.all([get(ROOT + 'css/stories/kit.css'), get(ROOT + 'css/stories/s35.css')]);
    cssCache = kit + own;
    return cssCache;
  }
  async function fontCSSFor(text) {
    const chars = Array.from(new Set(Array.from(text + '0123456789,.:·%&/-→（）「」、。kmLoveCupidLOVECUPIDcom'))).filter((ch) => ch.trim()).sort().join('');
    if (fontCache.has(chars)) return fontCache.get(chars);
    let out = '';
    try {
      const css = await fetch(FONT_URL + '&text=' + encodeURIComponent(chars)).then((r) => (r.ok ? r.text() : ''));
      const blocks = css.split('@font-face').slice(1);
      for (const b of blocks) {
        const m = b.match(/url\(([^)]+)\)/);
        if (!m) continue;
        try { const data = await toDataURL(await (await fetch(m[1].replace(/['"]/g, ''))).blob()); out += '@font-face' + b.replace(m[1], data); } catch (e) { /* font missing: fallback face */ }
      }
    } catch (e) { /* offline: the system Japanese face draws it */ }
    fontCache.set(chars, out);
    return out;
  }
  async function renderPNG(node) {
    // make sure the page itself has the faces (they load lazily by unicode-range) before the poster is measured
    if (document.fonts && document.fonts.load) await Promise.all(FONT_LOADS.map((f) => document.fonts.load(f, 'あ漢2026').catch(() => null)));
    const [css, fontCSS] = await Promise.all([storyCSS(), fontCSSFor(node.textContent || '')]);
    const clone = node.cloneNode(true);
    for (const im of clone.querySelectorAll('img')) {
      try { im.setAttribute('src', await toDataURL(await (await fetch(im.src)).blob())); } catch (e) { im.remove(); }
    }
    const W = 1080, H = 1920;
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 360 640"><foreignObject x="0" y="0" width="360" height="640">` +
      `<div xmlns="http://www.w3.org/1999/xhtml" class="st st-35 s35-export"><style>${(fontCSS + css).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xhtml}</div></foreignObject></svg>`;
    const im = new Image();
    im.decoding = 'sync';
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await im.decode();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.drawImage(im, 0, 0, W, H);
    await new Promise((r) => setTimeout(r, 120));
    g.drawImage(im, 0, 0, W, H);                       // second pass: Safari paints foreignObject images / fonts late
    return await new Promise((res, rej) => cv.toBlob((bl) => (bl ? res(bl) : rej(new Error('blob'))), 'image/png'));
  }
  const fileName = (id, i) => `love-cupido-${String((i || 0) + 1).padStart(2, '0')}-${id}.png`;
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  LCStories.define('s35', {
    title: 'ストーリーズでシェア',
    duration: 0,
    bg: '#171412', ink: '#F3ECDF', tone: 'light',
    band: '#F1BCC6', band2: '#C1272D', wipe: 'shoji', transition: 'wipe', controls: 'min',
    bgTap: false, scroll: true, kitTone: 'black',
    html(d) {
      const P = posters(d);
      const thumbs = P.map((p, i) => `
        <button class="s35-thumb${p.anim ? ' is-anim' : ''}" type="button" data-i="${i}" style="--k:${i}" aria-label="${esc(COPY.open(p.label))}">
          <span class="s35-tscale">${p.html}</span>${p.anim ? '<span class="s35-play" aria-hidden="true"></span>' : ''}
          <span class="s35-tlabel">${esc(p.label)}</span></button>`).join('');
      const nm1 = (t) => (ems(t) > 10 ? first(t) : t);
      const g = COPY.give, to = nm1(d.couple.from || d.couple.a), from = nm1(d.couple.to || d.couple.b);
      const kitCount = d.custom ? `ポスター${P.length}枚 · うち${P.filter((p) => p.anim).length}枚は動く` : COPY.kitCount;
      const words = COPY.title.map((w, i) => `${i ? '<br>' : ''}<span class="s35-w"><span class="s35-wi" style="--i:${i}">${esc(w)}</span></span>`).join('');
      return `
<div class="s35-page">
  <div class="s35-band" aria-hidden="true"></div>
  <header class="s35-head">
    <p class="s35-kicker">${esc(d.title)}</p>
    <h2 class="s35-title" aria-label="${esc(COPY.title.join(''))}">${words}</h2>
    ${window.LCKit && LCKit.sensu ? LCKit.sensu({ cls: 's35-sensu', d: '520ms', leaves: 13, paper: '#CDA65E', paper2: '#B68D47', edge: '#EED69A', rib: '#8A6438' }) : ''}
  </header>
  <div class="s35-float"><div class="s35-hero">${heroCard(d)}<span class="s35-sheen" aria-hidden="true"></span></div></div>
  <section class="s35-kit" aria-label="${esc(COPY.kit)}">
    <div class="s35-kithead"><p class="s35-kicker">${esc(COPY.kit)}</p><p class="s35-kitcount">${esc(kitCount)}</p></div>
    <div class="s35-thumbs" data-nonav>${thumbs}</div>
    <p class="s35-hint">${wbr(esc(COPY.hint))}</p>
    <button class="s35-pill wa-tap s35-save" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><span>${esc(COPY.save)}</span></button>
  </section>
  <div class="s35-actions">
    <button class="s35-pill wa-tap s35-pill--line s35-copy" type="button"><svg class="i-link" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8"/></svg><svg class="i-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${esc(COPY.copy)}</span></button>
    <button class="s35-pill wa-tap s35-pill--line s35-again" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8M3 3v5h5"/></svg><span>${esc(COPY.again)}</span></button>
  </div>
  <aside class="s35-give">
    <div class="s35-gtop">
      <div class="s35-tagsway wa-sway" style="--amp:2.2deg;--t:5s"><div class="s35-tag"><svg class="s35-tagbg" viewBox="0 0 120 146" preserveAspectRatio="none" aria-hidden="true"><path d="M24 1.5 H96 L118.5 24 V144.5 H1.5 V24 Z"/><path class="s35-tagcut" d="M8 51 H112"/></svg><span class="s35-hole"></span><span class="s35-noshi" aria-hidden="true">${esc(g.noshi)}</span><span class="s35-tk">${esc(g.to)}</span><b>${esc(to)}</b><span class="s35-tk">${esc(g.from)}</span><i>${esc(from)}</i></div></div>
      <div><p class="s35-gk">${esc(g.kicker)}</p><h3 class="s35-gt">${esc(g.title(to)).replace('\n', '<br>')}</h3></div>
    </div>
    <p class="s35-gb">${wbr(esc(g.body(to)))}</p>
    <div class="s35-prods">${g.products.map(([t, s, ic]) => `<a class="s35-prod wa-tap" href="${ROOT}index.html#presentes" target="_blank" rel="noopener">${ICON[ic]}<b>${wbr(esc(t))}</b><small>${wbr(esc(s))}</small><svg class="s35-ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`).join('')}</div>
    <a class="s35-cta wa-tap" href="${ROOT}index.html#presentes" target="_blank" rel="noopener"><span>${esc(g.cta(to))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
    <p class="s35-gn">${wbr(esc(g.note))}</p>
  </aside>
  <p class="s35-foot">${esc(COPY.foot)}</p>
</div>
<div class="s35-viewer" role="dialog" aria-modal="true" aria-hidden="true" data-nonav hidden>
  <div class="s35-vhead"><button class="s35-round wa-tap s35-vback" type="button" aria-label="${esc(COPY.back)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><p class="s35-vtitle"></p></div>
  <div class="s35-vstage"><div class="s35-vposter"></div></div>
  <div class="s35-vbar">
    <button class="s35-round wa-tap s35-vprev" type="button" aria-label="${esc(COPY.prev)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="s35-pill wa-tap s35-vshare" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>${esc(COPY.share)}</span></button>
    <button class="s35-round wa-tap s35-vnext" type="button" aria-label="${esc(COPY.next)}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
  <p class="s35-vnote" aria-live="polite"></p>
</div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      if (!ctx.reduced) ctx.later(() => ctx.sfx('deal', { gain: 0.8 }), 150);   // the share card is dealt in
      const d = ctx.d, P = posters(d);
      const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];

      /* live minutes on the share card */
      const live = $('[data-live-min]');
      if (live) ctx.every(() => { live.textContent = d.fmt.nf(Math.max(0, Math.floor((Date.now() - (d.startInstant || d.start)) / 6e4))); }, 60000);

      /* reveal on scroll (class toggle only; the motion itself is CSS) */
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-vis'); io.unobserve(e.target); } }),
          { root: el, threshold: 0.18 });
        $$('.s35-thumb, .s35-give, .s35-foot').forEach((n) => io.observe(n));
        ctx.on('leave', () => io.disconnect());
      } else $$('.s35-thumb, .s35-give, .s35-foot').forEach((n) => n.classList.add('is-vis'));

      /* copy link */
      const copyBtn = $('.s35-copy');
      let copyT = 0;
      copyBtn.addEventListener('click', async () => {
        const url = location.href.split('#')[0];
        let ok = false;
        try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {
          const ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (x) { /* nada */ } ta.remove();
        }
        if (!ok) return;
        copyBtn.classList.add('is-done'); copyBtn.querySelector('span').textContent = COPY.copied;
        ctx.sfx('tap');
        if (copyT) ctx.clear(copyT);
        copyT = ctx.later(() => { copyBtn.classList.remove('is-done'); copyBtn.querySelector('span').textContent = COPY.copy; }, 2000);
      });
      $('.s35-again').addEventListener('click', () => ctx.restart());

      /* viewer */
      const V = $('.s35-viewer'), vp = $('.s35-vposter'), vt = $('.s35-vtitle'), note = $('.s35-vnote');
      const shareBtn = $('.s35-vshare'), prevBtn = $('.s35-vprev'), nextBtn = $('.s35-vnext');
      const canShareFiles = !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
      shareBtn.querySelector('span').textContent = (canShareFiles || navigator.share) ? COPY.share : COPY.download;
      let cur = -1, opener = null;
      function show(i, dir) {
        cur = Math.max(0, Math.min(P.length - 1, i));
        prevBtn.disabled = cur === 0; nextBtn.disabled = cur === P.length - 1;
        vt.textContent = `${P[cur].label} · ${cur + 1}/${P.length}`;
        vp.innerHTML = P[cur].html;
        vp.classList.remove('is-l', 'is-r', 'is-swap'); void vp.offsetWidth;
        vp.classList.add('is-swap', dir < 0 ? 'is-l' : 'is-r');
        note.textContent = '';
      }
      // the viewer is position: fixed; where the stage is narrower than the window (desktop, landscape) its containing
      // block is the window, so it is pinned onto the story column (layout read only when it opens / on resize)
      function fit() {
        if (V.hidden) return;
        V.style.inset = 'auto'; V.style.left = '0px'; V.style.top = '0px'; V.style.width = '0px'; V.style.height = '0px';
        const o = V.getBoundingClientRect(), r = el.getBoundingClientRect();
        V.style.left = (r.left - o.left) + 'px'; V.style.top = (r.top - o.top) + 'px';
        V.style.width = r.width + 'px'; V.style.height = r.height + 'px';
      }
      window.addEventListener('resize', fit);
      ctx.on('leave', () => window.removeEventListener('resize', fit));
      function open(i, from) {
        opener = from || null;
        V.hidden = false; V.setAttribute('aria-hidden', 'false');
        fit();
        void V.offsetWidth; V.classList.add('is-open');
        show(i, 1);
        ctx.later(() => { const b = $('.s35-vback'); if (b) b.focus({ preventScroll: true }); }, 30);
      }
      function close() {
        if (V.hidden) return;
        V.classList.remove('is-open'); V.setAttribute('aria-hidden', 'true');
        ctx.later(() => { if (!V.classList.contains('is-open')) { V.hidden = true; vp.innerHTML = ''; } }, 220);
        if (opener) opener.focus({ preventScroll: true });
      }
      $$('.s35-thumb').forEach((b) => b.addEventListener('click', () => open(+b.dataset.i, b)));
      V.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });   // the page under the viewer stays put
      $('.s35-vback').addEventListener('click', close);
      prevBtn.addEventListener('click', () => { if (cur > 0) show(cur - 1, -1); });
      nextBtn.addEventListener('click', () => { if (cur < P.length - 1) show(cur + 1, 1); });
      // horizontal swipe on the poster
      let sx = null;
      vp.addEventListener('pointerdown', (e) => { sx = e.clientX; });
      vp.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; const to = cur + (dx < 0 ? 1 : -1); if (Math.abs(dx) > 40 && to >= 0 && to < P.length) show(to, dx < 0 ? 1 : -1); });
      // keys while the viewer is open: Esc closes it (not the player), arrows change poster
      const onKey = (e) => {
        if (V.hidden || !ctx.current) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') { if (cur > 0) show(cur - 1, -1); }
        else if (e.key === 'ArrowRight') { if (cur < P.length - 1) show(cur + 1, 1); }
        else return;
        e.preventDefault(); e.stopImmediatePropagation();
      };
      window.addEventListener('keydown', onKey, true);
      ctx.on('leave', () => window.removeEventListener('keydown', onKey, true));

      async function shareOne() {
        const p = P[cur], node = vp.querySelector('.s35-pst');
        if (!node) return;
        shareBtn.disabled = true; note.textContent = '';
        try {
          const blob = await renderPNG(node);
          const file = new File([blob], fileName(p.id, cur), { type: 'image/png' });
          if (canShareFiles) await navigator.share({ files: [file], title: d.title, text: `${d.couple.names} · ${d.title}` });
          else download(blob, file.name);
        } catch (e) {
          if (e && e.name === 'AbortError') { /* user closed the share sheet */ }
          else if (navigator.share) { try { await navigator.share({ title: d.title, url: location.href.split('#')[0] }); } catch (x) { note.textContent = COPY.shot; } }
          else note.textContent = COPY.shot;
        }
        shareBtn.disabled = false;
      }
      shareBtn.addEventListener('click', shareOne);

      /* save the 13 still posters */
      const save = $('.s35-save'), saveLabel = save.querySelector('span');
      save.addEventListener('click', async () => {
        if (save.disabled) return;
        save.disabled = true; saveLabel.textContent = COPY.saving;
        const host = document.createElement('div'); host.className = 's35-offscreen'; host.setAttribute('aria-hidden', 'true'); el.appendChild(host);
        const files = [];
        try {
          for (const p of P.filter((x) => !x.anim)) {
            host.innerHTML = p.html;
            const blob = await renderPNG(host.firstElementChild);
            files.push(new File([blob], fileName(p.id, P.indexOf(p)), { type: 'image/png' }));
          }
          if (navigator.canShare && navigator.canShare({ files })) await navigator.share({ files, title: d.title });
          else files.forEach((f, i) => setTimeout(() => download(f, f.name), i * 250));
          saveLabel.textContent = COPY.saved;
        } catch (e) {
          saveLabel.textContent = COPY.save;
          if (!(e && e.name === 'AbortError')) open(0, save);
          if (!(e && e.name === 'AbortError')) note.textContent = COPY.shot;
        }
        host.remove();
        ctx.later(() => { save.disabled = false; saveLabel.textContent = COPY.save; }, 2600);
      });
    },
  });
})();
