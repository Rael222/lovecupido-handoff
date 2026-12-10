/* Love Cupido · 연말결산 · s35 · 스토리에 공유하기 (last story: gated 'min', the section scrolls)
   한국판: 모든 문구 한국어, 포스터 15장도 한국 이야기 (기념일·D-day·억 km·화이트데이), 내보내기 PNG는 포스터에 쓰인
   글자만 담은 한글 웹폰트 (Google Fonts text= 서브셋)를 넣어 그린다. 파일 이름은 lovecupido-2026-01-yearcard.png 식.
   The share kit. A headline, the lime share card of the couple (deals in tilted, settles, floats in 3D, a sheen
   crosses it once), the kit carousel of 15 mini posters (13 posters + 2 animated) that open full size in a viewer
   with share / previous / next, "Baixar os 13 cartazes", "Copiar link", "Ver de novo" (restart with the splash)
   and, further down, the give-back card for the one who received the gift.
   Motion (reference-measured, t = 0 = start of the wave wipe):
     0 kicker (600) · 0 / 67 / 124 title words rise (700) · 67 share card op 0 -> 1, y 15cqw rot 2.9deg -> 0 / -1.5deg
     (spring ~1250) · 550 kit block (780) · 700 actions (630) · 1000 sheen sweeps the card (700)
     idle: float wrapper 3D sway (8 s) · scroll: thumbs rise as they enter (600, +60 ms each), give-back card (700).
   Posters are drawn in HTML/CSS (each poster is its own container: units = poster cqw). Export to PNG: the poster
   is serialised into an SVG foreignObject with the story CSS, fonts and photos inlined, drawn on a canvas. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;
  const PH = ROOT + 'assets/stories/photos/';

  /* ---------- copy ---------- */
  const batchim = (w) => { const ch = String(w).trim().slice(-1).charCodeAt(0); return ch >= 0xAC00 && ch <= 0xD7A3 && (ch - 0xAC00) % 28 !== 0; };
  const callI = (w) => (batchim(w) ? w + '이' : w);              // 하린 -> 하린이 (이가 / 이를 / 이에게 앞)
  const SUM = (window.LCStoriesData && window.LCStoriesData.summary) || {};
  const COPY = {
    title: ['온', '세상에', '자랑하기'],         // two lines: "온 세상에 / 자랑하기"
    days: (n) => `D+${n}`,
    started: '처음 만난 날', song: 'BGM', club: '클럽', season: '그날의 계절', minutes: '함께한 시간 · 분',
    makeYours: '나만의 카드 만들기 →',
    kit: '스토리 키트', kitCount: '포스터 15장 · 움직이는 2장',
    hint: '포스터를 눌러서 한 장씩 올려 봐.',
    save: SUM.save || '포스터 저장하기', saving: '포스터 만드는 중…', saved: '포스터 준비 완료',
    copy: SUM.copy || '링크 복사', copied: '링크 복사됨', again: SUM.again || '처음부터 다시 보기',
    share: '공유하기', download: '포스터 저장', back: '키트로 돌아가기', prev: '이전 포스터', next: '다음 포스터',
    open: (label) => `${label} 포스터 열기`,
    shot: '여기서는 이미지를 만들 수 없었어. 화면을 캡처해서 포스터를 저장해 줘.',
    give: {
      kicker: '너를 위한 아이디어',
      title: () => '이번엔\n네 차례',
      body: (to) => `여기 있는 화면 하나하나, ${callI(to)}가 너를 생각하면서 직접 만들었어. 이제 네가 ${callI(to)}를 감동시킬 차례야. 두 사람다운 선물로.`,
      products: [['커플 포토북', '같이 넘겨 보는 우리 책', 'book'], ['커플 무비', '소파에서 같이 재생', 'film']],
      cta: (to) => `${callI(to)}에게 줄 선물 만들기`,
      note: '추억만 골라 줘. 나머지는 우리가 만들게.',
      to: 'To.', from: 'From.',
    },
    foot: '사랑을 담아 · Love Cupido',
  };
  const HERO_PHOTO = ['p01-retrato.webp', '50% 42%', '볼을 맞대고 웃는 하린과 도윤'];
  const HEART = 'M50 80 L25.5 55.5 A17 17 0 0 1 50 31.5 A17 17 0 0 1 74.5 55.5 Z';
  const ICON = {
    book: '<svg class="s35-pic" viewBox="0 0 40 40" aria-hidden="true"><rect class="s35-pic-a" x="6" y="4" width="28" height="32" rx="3.5"/><path class="s35-pic-b" d="M11 4v32"/><path class="s35-pic-c" d="M22.5 26.5 17.6 21.6a3.4 3.4 0 0 1 4.9-4.7 3.4 3.4 0 0 1 4.9 4.7Z"/></svg>',
    film: '<svg class="s35-pic" viewBox="0 0 40 40" aria-hidden="true"><rect class="s35-pic-d" x="3" y="7" width="34" height="26" rx="4"/><path class="s35-pic-e" d="M3 13h34M3 27h34"/><path class="s35-pic-f" d="M17 16.5v7l6-3.5Z"/></svg>',
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const mark = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/><path d="${HEART}"/></svg>`;
  const img = (f, pos, alt) => `<img src="${PH + f}" alt="${esc(alt || '')}" style="object-position:${pos}" decoding="async" draggable="false">`;
  /* a demo photo (assets/stories/photos) or, in a buyer's gift, one of theirs (photoList, in turn) */
  const pic = (d, f, pos, alt, k) => {
    const PL = d.custom ? ((d.photoList && d.photoList.length) ? d.photoList : [d.photos.casal]) : null;
    const p = PL && PL[(k || 0) % PL.length];
    return p ? `<img src="${esc(p.src)}" alt="${esc(alt == null ? '' : p.alt || '')}" style="object-position:${esc(p.focus || pos)}" decoding="async" draggable="false">` : img(f, pos, alt);
  };
  const josa = (w, pair) => ((window.LCKit && LCKit.kr && LCKit.kr.josa) ? LCKit.kr.josa(w, pair) : w + pair.split('/')[1]);
  /* rough width of a line in em (Hangul = 1, Latin ~ .58): names shrink to fit `room` em on one poster line */
  const emW = (s) => Array.from(String(s)).reduce((a, ch) => a + (/[\u3131-\uD7A3]/.test(ch) ? 1 : ch === ' ' ? 0.3 : ch === '&' ? 0.6 : 0.58), 0);
  const fitK = (s, room) => Math.min(1, room / Math.max(1, emW(s)));
  const on = (d, id) => !(d.custom && d.enabled && d.enabled[id] === false);   // chapters turned off in a buyer's gift
  // time of day of day one (buyer): 새벽 / 아침 / 낮 / 저녁 / 밤; no time given -> 하루
  const partOfDay = (d) => { if (!d.dayOne || !d.dayOne.time) return '하루'; const h = d.start.getHours(); return h < 5 ? '새벽' : h < 11 ? '아침' : h < 17 ? '낮' : h < 20 ? '저녁' : '밤'; };

  /* ---------- the lime share card (its own container: units = card cqw) ---------- */
  function heroCard(d) {
    const n = d.n || {}, S = d.start;
    const start = d.fmt.long(S);
    const season = (n.dayOne && n.dayOne.season && n.dayOne.season.name) || '봄';
    const nk = d.custom ? fitK(d.couple.names, 7.4) : 1;
    // buyer: no song -> the moon of day one; club chapter off -> the weekday of day one
    const cellSong = d.custom && d.song.none ? ['그날의 달', (n.dayOne && n.dayOne.moon && n.dayOne.moon.name) || '달'] : [COPY.song, d.song.title];
    const cellClub = on(d, 'club') ? [COPY.club, (d.club && d.club.category) || '찰떡궁합'] : ['그날의 요일', (n.dayOne && n.dayOne.weekday) || d.fmt.weekday(S)];
    return `
<div class="s35-card">
  <div class="s35-cbrand">${mark('s35-cmark')}<span>${esc(d.title)}</span><span class="s35-cdays">${esc(COPY.days(d.fmt.nf(n.dDay || n.days || 0)))}</span></div>
  <div class="s35-cphoto">${pic(d, HERO_PHOTO[0], HERO_PHOTO[1], HERO_PHOTO[2], 0)}<svg class="s35-csticker" viewBox="0 0 100 100" aria-hidden="true"><path d="${HEART}"/></svg></div>
  <p class="s35-cnames"${nk < 1 ? ` style="font-size:${(11 * nk).toFixed(2)}cqw;padding-top:${(1.6 + 11 * (1 - nk) * 0.55).toFixed(2)}cqw"` : ''}>${esc(d.couple.names)}</p>
  <div class="s35-crule"><p class="s35-clabel">${esc(COPY.minutes)}</p><p class="s35-cmin" data-live-min>${esc(d.fmt.nf(n.minutes || 0))}</p></div>
  <div class="s35-crule s35-cgrid">
    <div><p class="s35-clabel">${esc(COPY.started)}</p><p class="s35-cval">${esc(start)}</p></div>
    <div><p class="s35-clabel">${esc(cellSong[0])}</p><p class="s35-cval">${esc(cellSong[1])}</p></div>
    <div><p class="s35-clabel">${esc(cellClub[0])}</p><p class="s35-cval">${esc(cellClub[1])}</p></div>
    <div><p class="s35-clabel">${esc(COPY.season)}</p><p class="s35-cval">${esc(season)}</p></div>
  </div>
  <p class="s35-cfoot"><span>${esc(COPY.makeYours)}</span><span>${esc((d.summary && d.summary.link) || 'lovecupido.com')}</span></p>
  <span class="s35-cstripe" aria-hidden="true"></span>
</div>`;
  }

  /* ---------- the 15 posters (each a 9:16 container; units = poster cqw) ---------- */
  function posters(d) {
    const n = d.n || {}, c = d.couple, S = d.start, nf = d.fmt.nf;
    const link = (d.summary && d.summary.link) || 'lovecupido.com';
    const since = d.fmt.full(S);
    const mast = `<div class="pm">${mark('pm-mark')}<span>${esc(d.title)}</span></div>`;
    const puK = d.custom ? fitK(c.names, 17) : 1;
    const url = `<div class="pu"><span${puK < 1 ? ` style="font-size:${(2.7 * puK).toFixed(2)}cqw"` : ''}>${esc(c.names)}</span><span>${esc(link)}</span></div>`;
    const last = n.lastMark || null, nxt = n.nextMark || null;
    const moon = (n.dayOne && n.dayOne.moon) || { name: '초승달', illumination: 50, waxing: true };
    const season = (n.dayOne && n.dayOne.season) || { name: '봄', day: 1 };
    const wd = (n.dayOne && n.dayOne.weekday) || d.fmt.weekday(S);
    const special = (n.dayOne && n.dayOne.special) || '';
    const party = String((d.dayOne && d.dayOne.venue) || '').split(',').pop().trim() || '그날 밤';
    const km = n.kmSpace || 0;
    const kmEok = !d.custom || km >= 1e8;                    // a very recent buyer couple: 만 km
    const kmTxt = kmEok ? nf(Math.round(km / 1e8)) : nf(Math.max(1, Math.round(km / 1e4)));   // 억 km
    const top = (n.percentile && n.percentile.top) || 20;
    const dd = n.dDay || n.days || 0;
    const mins = nf(n.minutes || 0);
    const minPad = mins.length < 2 ? '0' + mins : mins;      // the two reels always get a digit each
    const minHead = minPad.slice(0, -2), minTail = minPad.slice(-2);
    const laps = n.laps || 0;
    const lapsTxt = d.custom && laps < 1 ? `지구가 우리 둘을 태우고 태양을 벌써 ${Math.max(1, Math.round(laps * 100))}%쯤 돌았어.` : `지구가 우리 둘을 태우고 태양을 ${String(laps)}바퀴 돌았어.`;
    const place0 = (d.dayOne && d.dayOne.place) || c.city;
    const seasonLine = d.custom
      ? `${season.name}이 시작되고 ${season.day}번째 날, ${place0}의 ${wd} ${partOfDay(d)}.${special ? ` 마침 ${josa(special, '이었어/였어')}.` : ''}`
      : `${season.name}이 시작되고 ${season.day}번째 날, ${c.city || '서울'}의 ${wd} 밤.${special ? ` 마침 ${josa(special, '이었어/였어')}.` : ''}`;
    const moonLine = d.custom
      ? `${moon.illumination}% 밝기로 ${josa((d.dayOne && d.dayOne.venue) || place0, '을/를')} 내려다보고 있었어.`
      : `${moon.illumination}% 밝기로 ${party}를 내려다보고 있었어.`;
    const coverK = d.custom ? fitK(`${c.a} & ${c.b}`, 5.4) : 1;
    const clubName = (d.club && d.club.name) || '찰떡 커플 클럽';
    const clubK = d.custom ? fitK(clubName, 12) : 1;
    const noSong = d.custom && d.song.none;
    const ycRow2 = noSong ? ['함께한 날', `D+${nf(dd)}`] : [COPY.song, d.song.title];
    const dots = Array.from({ length: 100 }, (_, i) => `<i style="--k:${i}"${i < top ? ' class="on"' : ''}></i>`).join('');
    const places = (d.places || []).slice(0, 5);
    const lat = places.map((p) => p.lat), lng = places.map((p) => p.lng);
    const [la0, la1, lo0, lo1] = [Math.min(...lat), Math.max(...lat), Math.min(...lng), Math.max(...lng)];
    const pts = places.map((p) => [12 + 76 * (p.lng - lo0) / ((lo1 - lo0) || 1), 10 + 64 * (la1 - p.lat) / ((la1 - la0) || 1)]);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const reel = (digit, k) => `<span class="pr"><span class="pr-s" style="--to:${digit};--k:${k}">${'01234567890123456789'.split('').map((ch) => `<b>${ch}</b>`).join('')}</span></span>`;
    const span = last && nxt ? Math.max(1, Math.round((nxt.date - last.date) / 864e5)) : 365;
    const lived = nxt ? Math.max(0, Math.min(100, Math.round(100 - 100 * nxt.daysLeft / span))) : 100;
    const list = [
      ['올해의 카드', 'yearcard', `${mast}
        <div class="py-card"><div class="py-frame"><span class="py-chk"></span><span class="py-rings">${LCKit.kr.svg.mugunghwa}</span></div>
          <div class="py-photo">${d.custom && d.yearCard && d.yearCard.photo ? `<img src="${esc(d.yearCard.photo)}" alt="" style="object-position:${esc(d.yearCard.focus || '50% 45%')}" decoding="async" draggable="false">` : img('p10-mirante.webp', '50% 45%')}</div><span class="py-year">${esc(d.year)}</span>
          <div class="py-rows"><div><p>${esc(COPY.minutes)}</p><b>${esc(mins)}</b></div><div><p>${esc(ycRow2[0])}</p><b>${esc(ycRow2[1])}</b></div></div>
        </div>${url}`],
      ['요약', 'resumo', `<div class="pr-wrap">${heroCard(d)}</div>`],
      ['100쌍 중에', 'top', `${mast}<p class="pk">같은 날 시작한 커플 100쌍 중</p><div class="pd">${dots}</div>
        <p class="pt pt--acc">${top}쌍</p><p class="pl">만 지금도 함께야. 그리고 우리도 그중 하나.</p>${url}`, true],
      ['하루하루', 'days', `${mast}<span class="pdays" style="--rows:${Math.floor(dd / 42)};--rest:${dd % 42}" aria-hidden="true"></span><p class="pk">하루도 빠짐없이</p><p class="pt pt--xl">${esc(nf(dd))}</p><p class="pt pt--s">일째 함께</p>
        <span class="pg"></span><p class="pl">${esc(since)}부터 오늘까지, 하루에 점 하나씩. 반짝이는 점이 오늘이야.</p>${url}`],
      ['기념일', 'bodas', `${mast}<p class="pk">우리가 지나온 기념일</p><p class="pt pt--xl pt--fit">${esc(last ? last.label : '1일')}</p>
        <p class="pl">${esc(last ? last.line : (d.dayOne && d.dayOne.line) || '')}</p>${nxt ? `<p class="pn">다음은 <b>${esc(nxt.label)}</b> · ${esc(d.fmt.long(nxt.date))}</p>` : ''}${url}`],
      ['우주 여행', 'space', `${mast}<div class="po"><span class="po-ring"></span><span class="po-sun"></span><span class="po-earth"></span></div>
        <p class="pk">둘이 같이 날아온 거리</p><p class="pt pt--xl">${esc(kmTxt)}</p><p class="pt pt--s">${kmEok ? '억 km' : '만 km'}</p>
        <p class="pl">${esc(lapsTxt)}</p>${url}`],
      ['실시간', 'live', `${mast}<p class="pk">${esc(COPY.minutes)}</p><p class="pt pt--l pv"><span>${esc(minHead)}</span>${reel(minTail[0], 0)}${reel(minTail[1], 1)}</p>
        <p class="ph">지금도 세는 중…</p><span class="pheart"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></span>${url}`, true],
      ['표지', 'cover', `${mast}<div class="pc-photo">${pic(d, 'p01-retrato.webp', '50% 42%', null, 0)}</div>
        <p class="pt pt--l pc-names"${coverK < 1 ? ` style="font-size:${(14.5 * coverK).toFixed(2)}cqw"` : ''}>${esc(c.a)} <em>&amp;</em> ${esc(c.b)}</p><p class="pk pc-k">스토리로 다시 보는 우리 이야기</p>${url}`],
      ['함께한 분', 'mins', `${mast}<p class="pk">우리가 함께한 지</p><p class="pt pt--l">${esc(mins)}</p><p class="pt pt--s">분</p>
        <span class="pheart pheart--s"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></span><p class="pl">그 1분 1분이 다 서로를 고른 시간이야.</p>${url}`],
      ['우리의 노래', 'song', `${mast}<div class="pv-disc"><span class="pv-label">${pic(d, 'p19-selfie.webp', '45% 38%', null, 1)}</span></div>
        <p class="pk">우리의 BGM</p><p class="pt pt--m">${esc(d.song.title)}</p><p class="pl">1일부터 지금까지 ${esc(nf(n.songPlays || 0))}번쯤 들었을 거야.</p>${url}`],
      ['그날의 달', 'moon', `${mast}<div class="pmn" style="--lit:${moon.illumination}%"><span class="pmn-sh${moon.waxing ? ' is-wax' : ''}"></span></div>
        <p class="pk">${esc(since)}의 달</p><p class="pt pt--m">${esc(moon.name)}</p><p class="pl">${esc(moonLine)}</p>${url}`],
      ['우리가 간 곳', 'map', `${mast}<svg class="pmap" viewBox="0 0 100 84" aria-hidden="true"><path d="${path}"/>${pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join('')}${pts.map((p, i) => `<text x="${(p[0] + (p[0] > 60 ? -4 : 4)).toFixed(1)}" y="${(p[1] + (i % 2 ? -4.2 : 7)).toFixed(1)}" text-anchor="${p[0] > 60 ? 'end' : 'start'}">${esc(places[i].name)}</text>`).join('')}</svg>
        ${places.length > 1 || !d.custom ? `<p class="pk">${places.length}곳을 잇는 하나의 길</p><p class="pt pt--l">${esc(nf(n.routeKm || 0))}km</p>`
    : `<p class="pk">모든 게 시작된 곳</p><p class="pt pt--l">${esc((places[0] && places[0].name) || c.city || '')}</p>`}
        <p class="pl">${d.custom && places.length < 2 ? '출발점은 여기. 나머지 지도는 이제부터 같이 그려 가자.' : places.map((p) => esc(p.name)).join(' · ')}</p>${url}`],
      ['클럽', 'club', `${mast}<div class="pcl"><p class="pcl-k">공식 회원증</p><p class="pcl-t"${clubK < 1 ? ` style="font-size:${Math.max(4.6, 7.6 * clubK).toFixed(2)}cqw"` : ''}>${esc(clubName)}</p>
        <p class="pcl-n">${esc((d.club && d.club.number) || '')}</p><div class="pcl-row"><span>가입일<b>${esc(since)}</b></span><span>유효기간<b>${esc((d.club && d.club.validity) || '평생')}</b></span></div>
        <span class="pcl-seal">${esc(Array.from(c.a)[0] + Array.from(c.b)[0])}</span></div><p class="pl">${esc((d.club && d.club.line) || '')}</p>${url}`],
      ['그날의 계절', 'season', `${mast}<span class="ps-sun"></span><p class="pk">우리의 1일은</p><p class="pt pt--xl pt--fit">${esc(season.name)}</p>
        <p class="pl">${esc(seasonLine)}</p>${url}`],
      ['다음 기념일', 'next', `${mast}<p class="pk">다음 기념일까지</p><p class="pt pt--xl">D-${esc(nxt ? nxt.daysLeft : 0)}</p>
        <p class="pt pt--s">${esc(nxt ? nxt.label : '')}</p><p class="pl">${nxt ? esc(d.fmt.long(nxt.date)) + '.' : ''} 슬슬 뭐 입을지 골라 둬.</p>${url}`, false, `--lived:${lived}`],
    ];
    // a buyer's kit leaves out what is not in their gift: chapters turned off, a song they did not pick
    const skip = { club: !on(d, 'club'), map: !on(d, 'places'), song: noSong };
    return list.filter(([, id]) => !skip[id]).map(([label, id, inner, anim, style], i) => ({ label, id, n: i + 1, anim: !!anim, html: `<div class="s35-pst s35-pst--${id}"${style ? ` style="${style}"` : ''}><div class="pbody">${inner}</div></div>` }));
  }

  /* ---------- PNG export (SVG foreignObject -> canvas) ---------- */
  /* fonts for the PNG: Archivo (Latin digits, unicode-range blocks) + the Korean faces, each subset by Google Fonts
     to exactly the characters the posters use (css2?...&text=), so a whole Hangul face is a few KB, not megabytes */
  const FONT_URL = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&display=swap';
  const KR_FAMILIES = ['Black+Han+Sans', 'Noto+Sans+KR:wght@500;600;700;800', 'Nanum+Pen+Script', 'Gaegu:wght@700', 'Do+Hyeon', 'Nanum+Myeongjo:wght@800'];
  let assetCache = null, assetKey = '', glyphs = '';
  const toDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  async function inlineFaces(cssText, keep) {
    let out = '';
    for (const b of cssText.split('@font-face').slice(1).filter(keep)) {
      const m = b.match(/url\(([^)]+)\)/);
      if (!m) continue;
      try { const data = await toDataURL(await (await fetch(m[1])).blob()); out += '@font-face' + b.replace(m[1], data); } catch (e) { /* font missing: fallback face */ }
    }
    return out;
  }
  async function assets() {
    // the subset depends on the characters on the posters (buyer names / words): rebuild when they change
    if (assetCache && assetKey === glyphs) return assetCache;
    const get = (u) => fetch(u).then((r) => (r.ok ? r.text() : ''));
    const text = Array.from(new Set(glyphs + '0123456789,.·&+-:%→…' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')).join('');
    const krURL = 'https://fonts.googleapis.com/css2?' + KR_FAMILIES.map((f) => 'family=' + f).join('&') + '&display=swap&text=' + encodeURIComponent(text);
    const [kit, own, fonts, kr] = await Promise.all([get(ROOT + 'css/stories/kit.css'), get(ROOT + 'css/stories/s35.css'), get(FONT_URL).catch(() => ''), get(krURL).catch(() => '')]);
    let krCSS = await inlineFaces(kr, () => true);
    // a subset that failed (e.g. one face refused): at least Noto Sans KR, which has every Hangul syllable
    if (!krCSS) krCSS = await inlineFaces(await get('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500;700;800&display=swap&text=' + encodeURIComponent(text)).catch(() => ''), () => true);
    const fontCSS = (await inlineFaces(fonts, (b) => /U\+0000-00FF/.test(b) || /U\+0100-02BA/.test(b))) + krCSS;
    assetCache = { css: fontCSS + kit + own }; assetKey = glyphs;
    return assetCache;
  }
  async function renderPNG(node) {
    const { css } = await assets();
    const clone = node.cloneNode(true);
    for (const im of clone.querySelectorAll('img')) {
      try { im.setAttribute('src', await toDataURL(await (await fetch(im.src)).blob())); } catch (e) { im.remove(); }
    }
    const W = 1080, H = 1920;
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 360 640"><foreignObject x="0" y="0" width="360" height="640">` +
      `<div xmlns="http://www.w3.org/1999/xhtml" class="st st-35 s35-export"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xhtml}</div></foreignObject></svg>`;
    const im = new Image();
    im.decoding = 'sync';
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await im.decode();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.drawImage(im, 0, 0, W, H);
    await new Promise((r) => setTimeout(r, 60));
    g.drawImage(im, 0, 0, W, H);                       // second pass: Safari paints foreignObject images late
    return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
  }
  // ASCII file names (Hangul would be decomposed / mangled by some share targets): lovecupido-2026-01-yearcard.png
  const SLUG = { resumo: 'summary', top: 'top-100', days: 'every-day', bodas: 'anniversary', live: 'minutes-live', mins: 'minutes', next: 'd-day' };
  const fileName = (p, year) => `lovecupido-${year}-${String(p.n).padStart(2, '0')}-${SLUG[p.id] || p.id}.png`;
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  LCStories.define('s35', {
    title: '스토리에 공유하기',
    duration: 0,
    bg: '#15131A', ink: '#FBF1E6', tone: 'light',
    band: '#CBB7E3', band2: '#5A3D8F', wipe: 'roof', transition: 'wipe', controls: 'min',
    bgTap: false, scroll: true, kitTone: 'black',
    html(d) {
      const P = posters(d);
      const thumbs = P.map((p, i) => `
        <button class="s35-thumb${p.anim ? ' is-anim' : ''}" type="button" data-i="${i}" style="--k:${i}" aria-label="${esc(COPY.open(p.label))}">
          <span class="s35-tscale">${p.html}</span>${p.anim ? '<span class="s35-play" aria-hidden="true"></span>' : ''}
          <span class="s35-tlabel">${esc(p.label)}</span></button>`).join('');
      const g = COPY.give, to = d.couple.from || d.couple.a, from = d.couple.to || d.couple.b;
      const kitCount = d.custom ? `포스터 ${P.length}장 · 움직이는 ${P.filter((p) => p.anim).length}장` : COPY.kitCount;
      const tagK = (s) => { const k = fitK(s, 4.2); return d.custom && k < 1 ? ` style="font-size:${(7.6 * Math.max(0.45, k)).toFixed(2)}cqw"` : ''; };
      const words = COPY.title.map((w, i) => `${i === 2 ? '<br>' : ''}<span class="s35-w"><span class="s35-wi" style="--i:${i}">${esc(w)}</span></span>`).join(' ');
      return `
<div class="s35-page">
  <div class="s35-band" aria-hidden="true"></div>
  <header class="s35-head">
    <p class="s35-kicker">${esc(d.title)}</p>
    <h2 class="s35-title" aria-label="${esc(COPY.title.join(' '))}">${words}</h2>
  </header>
  <div class="s35-float"><div class="s35-hero">${heroCard(d)}<span class="s35-sheen" aria-hidden="true"></span></div></div>
  <section class="s35-kit" aria-label="${esc(COPY.kit)}">
    <div class="s35-kithead"><p class="s35-kicker">${esc(COPY.kit)}</p><p class="s35-kitcount">${esc(kitCount)}</p></div>
    <div class="s35-thumbs" data-nonav>${thumbs}</div>
    <p class="s35-hint">${esc(COPY.hint)}</p>
    <button class="s35-pill s35-save" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><span>${esc(COPY.save)}</span></button>
  </section>
  <div class="s35-actions">
    <button class="s35-pill s35-pill--line s35-copy" type="button"><svg class="i-link" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8"/></svg><svg class="i-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${esc(COPY.copy)}</span></button>
    <button class="s35-pill s35-pill--line s35-again" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8M3 3v5h5"/></svg><span>${esc(COPY.again)}</span></button>
  </div>
  <aside class="s35-give">
    <div class="s35-gtop">
      <div class="s35-tag"><svg class="s35-tagbg" viewBox="0 0 120 146" preserveAspectRatio="none" aria-hidden="true"><path d="M24 1.5 H96 L118.5 24 V144.5 H1.5 V24 Z"/><path class="s35-tagcut" d="M10 86 H110"/></svg><span class="s35-hole"></span><span class="s35-tk">${esc(g.to)}</span><b${tagK(to)}>${esc(to)}</b><span class="s35-tk">${esc(g.from)}</span><i${tagK(from)}>${esc(from)}</i></div>
      <div><p class="s35-gk">${esc(g.kicker)}</p><h3 class="s35-gt">${esc(g.title(to)).replace('\n', '<br>')}</h3></div>
    </div>
    <p class="s35-gb">${esc(g.body(to))}</p>
    <div class="s35-prods">${g.products.map(([t, s, ic]) => `<a class="s35-prod" href="${ROOT}index.html#presentes" target="_blank" rel="noopener">${ICON[ic]}<b>${esc(t)}</b><small>${esc(s)}</small><svg class="s35-ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`).join('')}</div>
    <a class="s35-cta" href="${ROOT}index.html#presentes" target="_blank" rel="noopener"><span>${esc(g.cta(to))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
    <p class="s35-gn">${esc(g.note)}</p>
  </aside>
  <p class="s35-foot">${esc(COPY.foot)}</p>
</div>
<div class="s35-viewer" role="dialog" aria-modal="true" aria-hidden="true" data-nonav hidden>
  <div class="s35-vhead"><button class="s35-round s35-vback" type="button" aria-label="${esc(COPY.back)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><p class="s35-vtitle"></p></div>
  <div class="s35-vstage"><div class="s35-vposter"></div></div>
  <div class="s35-vbar">
    <button class="s35-round s35-vprev" type="button" aria-label="${esc(COPY.prev)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="s35-pill s35-vshare" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>${esc(COPY.share)}</span></button>
    <button class="s35-round s35-vnext" type="button" aria-label="${esc(COPY.next)}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
  <p class="s35-vnote" aria-live="polite"></p>
</div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      if (!ctx.reduced) ctx.later(() => ctx.sfx('deal', { gain: 0.8 }), 150);   // the share card is dealt in
      /* motion pass: cherry petals over the headline, 색동 ribbons when the share card lands (UI only: posters / PNG export untouched) */
      const burstAt = (node, o) => { const r = node.getBoundingClientRect(), b = el.getBoundingClientRect();
        LCKit.kr.burst(el, Object.assign({ x: ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + el.scrollTop + r.height / 2 - b.top) / b.height * 100).toFixed(1) + '%', ctx }, o)); };
      if (!ctx.reduced) {
        const head = el.querySelector('.s35-head');
        LCKit.kr.petals(head, { n: 9, kind: 'cherry', seed: 35, size: [1.8, 3], dur: [9, 14], z: 0 });
        ctx.later(() => burstAt(el.querySelector('.s35-hero'), { n: 26, kind: 'ribbon', spread: 46, y: '42%' }), 1150);
      }
      const d = ctx.d, P = posters(d);
      /* every character the posters can show (for the subset web fonts of the PNG export) */
      { const tmp = document.createElement('div'); tmp.innerHTML = P.map((p) => p.html).join(''); glyphs = tmp.textContent.replace(/\s+/g, ''); }
      const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];

      /* live minutes on the share card */
      const live = $('[data-live-min]');
      if (live) ctx.every(() => { live.textContent = d.fmt.nf(Math.max(0, Math.floor((Date.now() - (d.custom && d.startInstant ? d.startInstant : d.start)) / 6e4))); }, 60000);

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
        LCKit.kr.bounce(copyBtn);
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
          const file = new File([blob], fileName(p, d.year), { type: 'image/png' });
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
            files.push(new File([blob], fileName(p, d.year), { type: 'image/png' }));
          }
          if (navigator.canShare && navigator.canShare({ files })) await navigator.share({ files, title: d.title });
          else files.forEach((f, i) => setTimeout(() => download(f, f.name), i * 250));
          saveLabel.textContent = COPY.saved;
          LCKit.kr.bounce(save);
          if (!ctx.reduced) { const r = save.getBoundingClientRect(), b = el.getBoundingClientRect();
            LCKit.kr.burst(el, { x: '50%', y: ((r.top - b.top + r.height / 2) / b.height * 100).toFixed(1) + '%', n: 20, kind: 'spark', spread: 30, colors: ['#F6C2CF', '#FFE8B8', '#FFFFFF', '#F2BE3C'], ctx }); }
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
