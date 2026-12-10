/* Love Cupido · gift builder · 어댑터: 선물 설정 → 스토리 데이터 (한국어판)
   구매자의 설정(js/gift/config.js)으로 js/stories/data.js의 예시(window.LCStoriesData)와 똑같은 모양의 `d`를 만듭니다.
   숫자 계산은 data.js의 공용 계산기 LCKoStories.finish(D, { tz })가 하고, 그 안에서 js/gift/derive.js
   (IANA 시간대, Meeus 천문 계산)를 씁니다. 그래서 페이지는 derive.js → stories/data.js → config.js → adapter.js 순서로 읽어야 합니다.

   예시에는 없는 키 (구매자 선물에서만 쓰임): custom (true), enabled, startInstant, song.src/none, photos[*].focus,
   photos[<사진 id>], photoList, moments, places[i].src/focus/alt, timeline[i].src/focus/alt, christmas.gifts[i].photo/focus/alt,
   yearCard.photo/focus/alt, couple.initialsKo, dayOne.tz, config.
   opts: { root: 사이트 루트 URL (끝에 /), now: Date, resolve: (사진) => URL } */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LCGiftAdapter = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  const C = root.LCGiftConfig;
  const G = root.LCGiftDerive;
  const K = () => root.LCKoStories;

  const pad = (n) => String(n).padStart(2, '0');
  const nf = (n) => Number(n).toLocaleString('ko-KR');
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  // 화면이 요구하는 사진 역할 10개 (예시 data.js의 키). 구매자의 사진이 순서대로 돌아가며 채운다
  const STORY_ROLES = ['casal', 'selfie', 'festa', 'cafe', 'praia', 'cozinha', 'viagem', 'show', 'sofa', 'cartao'];
  const BOARD_GATES = ['A1', 'B3', 'C2'], BOARD_STATUS = ['확정', '탑승 중', '정시'];

  const isAbs = (s) => /^(https?:|blob:|data:)/.test(String(s || ''));
  const defaultRoot = () => {
    if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) return new URL('../../', document.currentScript.src).href;
    if (typeof location !== 'undefined') return new URL('./', location.href).href;
    return '/';
  };
  const SCRIPT_ROOT = defaultRoot();
  const focusStr = (f) => (f && typeof f.x === 'number') ? `${f.x}% ${f.y}%` : (typeof f === 'string' && f ? f : '50% 50%');
  const ampm = (h, m) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ' ' + m + '분' : ''}`;
  const subj = (name) => name ? `${name}${C.hasBatchim(name) ? '이가' : '가'}` : '';      // 하린이가 / 지수가
  const clip = (s, n) => { const a = Array.from(String(s || '')); return a.length > n ? a.slice(0, n).join('') : a.join(''); };

  /** 편지를 짧은 줄로 나눈다 (화면은 한 줄씩 보여줌). 한국어는 22자 안팎이 읽기 좋다. */
  function letterLines(text, width) {
    const W = width || 22, out = [];
    String(text || '').split(/\r?\n/).forEach((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) return;
      let line = '';
      words.forEach((w) => {
        if (line && (line + ' ' + w).length > W) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
      });
      if (line) out.push(line);
    });
    return out;
  }

  /** "우리의 1일은 언제였을까?" 보기: 정답 + 한 달 뒤 같은 날(미래면 한 달 전) + 11일 전(또는 뒤) */
  function quizOptions(start, now) {
    const k = K(), F = k.fmt;
    const mk = (dt, right) => {
      const o = { label: F.long(dt), day: dt.getDate(), month: F.month(dt), mon3: F.mon3(dt), year: dt.getFullYear(), weekday: F.weekday(dt) };
      if (right) o.right = true;
      return o;
    };
    const a = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);
    const len = new Date(a.getFullYear(), a.getMonth() + 2, 0).getDate();
    let b = new Date(a.getFullYear(), a.getMonth() + 1, Math.min(a.getDate(), len), 12);
    if (now && b > now) {
      const lp = new Date(a.getFullYear(), a.getMonth(), 0).getDate();
      b = new Date(a.getFullYear(), a.getMonth() - 1, Math.min(a.getDate(), lp), 12);
    }
    const c = new Date(a.getFullYear(), a.getMonth(), a.getDate() + (a.getDate() > 11 ? -11 : 11), 12);
    return [mk(a, true), mk(b), mk(c)];
  }

  function photoResolver(opts, rootUrl) {
    return (p) => {
      if (!p) return '';
      if (typeof opts.resolve === 'function') { const r = opts.resolve(p); if (r) return r; }
      if (p.url) return p.url;
      if (p.src) return isAbs(p.src) ? p.src : rootUrl + p.src.replace(/^\//, '');
      return rootUrl + 'assets/retro/paper.jpg';     // 아직 못 불러온 사진 (예: IndexedDB 사용 불가)
    };
  }

  /* 기념일 목록 (한국식: 100일 단위 + 주년). 예시와 같은 문구로 시작해 관계 길이에 맞게 늘린다. */
  const ANN_LINES = {
    d100: '처음으로 100을 센 날.', d200: '서로의 사소한 습관까지 알아버린 날들.', d300: '어느새 계절이 세 번 바뀌었어.',
    y1: '우리의 첫 번째 생일. 365일 내내 너였어.', d500: '반쯤 왔다고 하기엔, 아직 시작이야.', d700: '익숙한데도 여전히 설레.',
    y2: '두 번째 같은 날, 여전히 같은 마음.', d1000: '천 일. 매일 너를 골랐어.', y3: '세 번째 우리 날. 아직도 마지막 한 입으로 싸우는 우리.',
    d1500: '천오백 번의 하루, 천오백 번의 너.', y4: '네 번째 계절 한 바퀴도 같이 걷자.', d2000: '이천 일째에도 손잡고 있을 거야.', y5: '다섯 번째 우리 날, 여전히 너야.',
  };
  function anniversaryList(yearsDone, dDay) {
    const list = [];
    const dayMarks = [100, 200, 300, 500, 700, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7000, 8000, 9000, 10000];
    const maxDays = Math.max(2000, dDay + 800);
    dayMarks.filter((d) => d <= maxDays).forEach((d) => list.push({ days: d, label: `${d}일`, line: ANN_LINES['d' + d] || '' }));
    for (let y = 1; y <= Math.max(5, yearsDone + 2); y++) list.push({ years: y, label: `${y}주년`, line: ANN_LINES['y' + y] || '' });
    return list;
  }
  function milestoneList(yearsDone) {
    const base = [
      { days: 22, big: '22', label: '투투 22일' }, { days: 100, big: '100', label: '100일' }, { days: 200, big: '200', label: '200일' },
      { days: 300, big: '300', label: '300일' }, { years: 1, big: '1', label: '1주년' }, { days: 500, big: '500', label: '500일' },
      { years: 2, big: '2', label: '2주년' }, { days: 1000, big: '1000', label: '1000일' }, { years: 3, big: '3', label: '3주년' },
    ];
    if (yearsDone >= 3) {
      [1500, 2000, 2500, 3000, 4000, 5000].forEach((d) => { if (d <= (yearsDone + 2) * 365) base.push({ days: d, big: String(d), label: `${d}일` }); });
      for (let y = 4; y <= yearsDone + 1; y++) base.push({ years: y, big: String(y), label: `${y}주년` });
    }
    return base;
  }

  /* ================================================================== 스토리 데이터 */
  function toStories(input, opts) {
    opts = opts || {};
    const k = K();
    if (!k) throw new Error('LCKoStories (js/stories/data.js)가 먼저 로드되어야 합니다');
    const F = k.fmt;
    const cfg = C.fill(C.migrate(C.clone(input)), input);                 // {de} {para}… 표시자 바꿈
    const ROOT = opts.root || SCRIPT_ROOT;
    const retro = (n) => ROOT + 'assets/retro/' + n;
    const book = (n) => ROOT + 'assets/livro/' + n;
    const url = photoResolver(opts, ROOT);
    const ch = cfg.chapters;
    const ex = cfg.extras || {};
    const c = cfg.couple, s = cfg.start;
    const city = s.city || { name: '서울', uf: '서울', region: '서울특별시', country: 'KR', lat: 37.5665, lng: 126.978, tz: 'Asia/Seoul' };
    if (!city.tz) city.tz = 'Asia/Seoul';
    let time = s.time || '';
    const now0 = opts.now || new Date();
    // 미래의 1일(또는 잘못된 날짜)은 선물에 있을 수 없다: 에디터가 막지만, 여기서도 그 도시의 "오늘"로 고정한다.
    const tw = G.wallClock(now0, city.tz);
    const TODAY = `${tw.y}-${pad(tw.m)}-${pad(tw.d)}`, nowHM = `${pad(tw.h)}:${pad(tw.mi)}`;
    if (!C.validDate(s.date) || s.date > TODAY) { s.date = TODAY; if (time && time > nowHM) time = nowHM; }
    else if (s.date === TODAY && time && time > nowHM) time = nowHM;
    const START = G.floatingDate(s.date, time || '12:00');                    // 그 도시의 벽시계 (화면은 getDate/getHours)
    let START_INSTANT = G.zonedToInstant(s.date, time || '12:00', city.tz);    // 실제 순간 (천문, 카운터)
    if (START_INSTANT > now0) START_INSTANT = new Date(+now0);
    const pool = cfg.photos || [];
    const nameAlt = `${c.from}와 ${c.to}`.replace(/(.)와 /, (m, ch1) => C.hasBatchim(ch1) ? ch1 + '과 ' : m);

    // 역할별 사진 (구매자 사진을 순서대로 돌려 쓴다) + id로도 접근
    const photos = {};
    STORY_ROLES.forEach((role, i) => {
      const p = pool.length ? pool[i % pool.length] : null;
      photos[role] = { src: p ? url(p) : ROOT + 'assets/img/' + role + '.jpg', alt: p ? (p.alt || p.caption || nameAlt) : nameAlt, focus: focusStr(p && p.focus) };
    });
    pool.forEach((p) => { photos[p.id] = { src: url(p), alt: p.alt || p.caption || nameAlt, focus: focusStr(p.focus) }; });
    const photoKey = (id) => (id && photos[id]) ? id : (pool[0] ? pool[0].id : 'casal');

    const clampDate = (dt) => (!dt || !C.validDate(dt)) ? s.date : dt > TODAY ? TODAY : dt;
    // 장소
    let places = ((ch.places && ch.places.items) || []).filter((p) => p.city).map((p) => ({
      name: p.city.name, uf: p.city.uf || '', region: p.city.region || p.city.uf || '', country: p.city.country || 'KR', abroad: (p.city.country || 'KR') !== 'KR',
      spot: p.spot || '', date: clampDate(p.date || s.date), lat: p.city.lat, lng: p.city.lng,
      title: p.title || '', note: p.note || '', photo: photoKey(p.photo),
    }));
    if (!places.length) places = [{ name: city.name, uf: city.uf || '', region: city.region || '', country: city.country || 'KR', abroad: (city.country || 'KR') !== 'KR', spot: '', date: s.date, lat: city.lat, lng: city.lng, title: '모든 게 시작된 곳', note: '', photo: photoKey(pool[1] && pool[1].id) }];

    // 타임라인과 갤러리
    let timeline = ((ch.timeline && ch.timeline.items) || []).filter((t) => t.date).map((t) => ({ date: clampDate(t.date), title: t.title || '', text: t.text || '', photo: photoKey(t.photo) }));
    if (!timeline.length) timeline = [{ date: s.date, title: '오늘부터 1일', text: s.detail || '모든 게 시작된 날.', photo: photoKey(pool[1] && pool[1].id) }];
    timeline.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const gallery = (pool.length > 1 ? pool.slice(1, 7) : pool).map((p) => ({ key: p.id, title: clip((p.place || p.caption || '').split(' · ').pop(), 16), caption: p.caption || '', date: clampDate(p.date || s.date) }));

    const sw = C.normalizeWord(cfg.secretWord.input || cfg.secretWord.display || cfg.secretWord.word);
    const initials = [C.initialOf(c.from), C.initialOf(c.to)];
    const el = G.elapsed(START_INSTANT, now0, city.tz);
    const years0 = el.years, months0 = el.months, days0 = el.days;
    const roteiro = years0 >= 1 ? `${years0}년 동안의 진짜 일상` : months0 >= 1 ? `${months0}개월 동안의 진짜 일상` : days0 >= 1 ? `${days0}일 동안의 진짜 일상` : '오늘 하루의 진짜 일상';
    const uniq = []; places.forEach((p) => { if (uniq.indexOf(p.name) < 0) uniq.push(p.name); });
    const locations = uniq.slice(0, 5).join(' · ');
    const fun = ((ch.credits && ch.credits.items) || []).slice(0, 3);
    const YEAR = tw.y;
    const names = `${c.from} & ${c.to}`;
    const bpm = ex.heartBpm || 72;
    const songNone = !String(cfg.song.title || '').trim();
    const songTitle = songNone ? '우리의 노래' : cfg.song.title;
    const h = START.getHours(), mi = START.getMinutes();
    const placeLabel = city.country && city.country !== 'KR' ? `${city.country} ${city.name}` : (city.region && city.region !== city.name ? (city.region.startsWith(city.name) ? city.region : `${city.region} ${city.name}`) : city.name);
    const dDay0 = Math.max(1, Math.round((new Date(tw.y, tw.m - 1, tw.d) - new Date(START.getFullYear(), START.getMonth(), START.getDate())) / 864e5) + 1);

    const D = {
      brand: 'Love Cupido',
      year: YEAR,
      title: `${YEAR} 우리의 연말결산`,
      lang: 'ko',
      couple: {
        a: c.from, b: c.to, full: [c.fromFull || c.from, c.toFull || c.to],
        names, initials, initialsKo: [Array.from(c.from || '?')[0], Array.from(c.to || '?')[0]],
        from: c.from, to: c.to,
        callA: C.vocative(c.from), callB: C.vocative(c.to),
        city: city.name,
        cover: photos.casal.src,
        tagline: '분과 장소와 순간으로 다시 보는 우리 이야기.',
      },
      start: START,
      startInstant: START_INSTANT,
      startLabel: F.long(START),
      dayOne: {
        date: START,
        time: time ? ampm(h, mi) : '', time24: time || '',
        place: placeLabel,
        venue: s.venue || city.name,
        lat: city.lat, lng: city.lng,
        line: s.line || '평범한 하루, 어색한 인사 한마디. 그리고 모든 게 달라졌어.',
        detail: s.detail || '그날부터 같은 하루는 하나도 없었어.',
        tag: '오늘부터 1일',
        tz: city.tz,
        city: city.name, region: city.region || '', country: city.country || 'KR',
      },
      song: {
        title: songTitle, artist: cfg.song.artist || '',
        playlist: cfg.song.playlist || '매일 너를 고를게',
        length: cfg.song.length || '3:00', seconds: cfg.song.seconds || 180,
        line: cfg.song.line || '지금 재생 중 · 우리 둘만을 위해',
        src: cfg.song.audio ? url(cfg.song.audio) : '',
        link: cfg.song.url || '',
        none: songNone,
      },
      photos,
      art: {
        vinyl: retro('vinyl.webp'), heart: retro('heart.webp'), hearts: retro('hearts.jpg'),
        holo: retro('holo.jpg'), paper: retro('paper.jpg'), sky: retro('sky.jpg'),
        lanterns: book('lanternas.jpg'), road: book('estrada.jpg'), moon: book('lua.jpg'), skyBook: book('ceu.jpg'),
      },
      gallery,
      timeline,
      places,
      quiz: {
        kicker: '깜짝 퀴즈',
        question: (ch.quiz && ch.quiz.question) || '우리의 1일은 언제였을까?',
        options: quizOptions(START, G.floatingDate(TODAY, nowHM)),
        hint: '정답 티켓을 눌러줘',
        right: (ch.quiz && ch.quiz.right) || '정답!', wrong: (ch.quiz && ch.quiz.wrong) || '아깝다… 다시 골라봐.',
      },
      secrets: ((ch.secrets && ch.secrets.items) || []).map((x) => ({ front: x.front, text: x.text })),
      secretWord: {
        word: sw.ok ? sw.word : '사랑', jamo: sw.ok ? sw.jamo : C.toJamo('사랑'), display: sw.ok ? sw.display : '사랑', rows: 6,
        hint: cfg.secretWord.hint || '내가 가장 사랑하는 건?',
        win: cfg.secretWord.win || '정답!',
        lose: cfg.secretWord.lose || `정답은 ${sw.ok ? sw.display : '사랑'}!`,
      },
      wheel: { question: (ch.wheel && ch.wheel.question) || '오늘 우리 어디 갈까?', hint: '룰렛을 눌러서 돌려봐', options: ((ch.wheel && ch.wheel.options) || []).map((o) => ({ label: o.label, line: o.line })) },
      christmas: { greeting: (ch.christmas && ch.christmas.greeting) || '메리 크리스마스, 내 사랑', tag: { to: c.to, from: c.from }, gifts: ((ch.christmas && ch.christmas.gifts) || []).map((g) => ({ label: g.label, note: g.note })) },
      board: {
        title: '다음 목적지', header: '출발', time: time || '21:30',
        rows: ((ch.board && ch.board.rows) || []).map((r, i) => ({ n: pad(i + 1), dest: r.dest, when: r.when, gate: BOARD_GATES[i % 3], status: BOARD_STATUS[i % 3], note: r.note })),
      },
      letter: { from: c.from, to: c.to, lines: letterLines(cfg.letter.text), sign: cfg.letter.sign || `사랑해, ${C.vocative(c.to)}`, signed: !!String(cfg.letter.sign || '').trim() },
      club: {
        name: (ch.club && ch.club.name) || '찰떡 커플 클럽', since: F.short(START), number: `No. ${initials.join('')}-${String(START.getFullYear()).slice(2)}${pad(START.getMonth() + 1)}${pad(START.getDate())}`,
        category: (ch.club && ch.club.category) || '찰떡궁합', validity: '평생', line: (ch.club && ch.club.line) || '',
      },
      milestones: milestoneList(years0),
      anniversaries: anniversaryList(years0, dDay0),
      lineDefault: '또 하루, 또 너.',
      heart: { bpm, line: '두 사람의 심장, 지금 이 순간' },
      cosmos: { line: '이 모든 일이 우리 은하의 작은 구석, 바로 여기서 일어났어.', arm: ex.cosmosArm || '오리온 팔' },
      credits: [['제작', c.from], ['주연', c.to], ['각본', roteiro], ['음악', songTitle], ['촬영지', ex.creditsLocations || locations]]
        .concat(fun.map((f) => [f.role, f.name])).concat([['Love Cupido', '드림']]),
      outro: { title: '상영 중', from: `${subj(c.from)}, ${c.to}에게`, next: '다음 상영' },
      yearCard: { title: `${YEAR}년의 카드`, line: '우리의 한 해, 카드 한 장에.' },
      summary: { title: '스토리에 공유하기', share: `${YEAR} 우리의 연말결산 · ${names}`, link: 'lovecupido.com', again: '처음부터 다시 보기', save: '포스터 저장하기', copy: '링크 복사' },
      enabled: Object.fromEntries(C.CHAPTERS.map((x) => [x.id, !!(ch[x.id] && ch[x.id].on)])),
      config: input,
      custom: true,
      fmt: F,
      n: null,
    };

    // 구매자 사진 목록, 순간들(s12/s13), 사진이 붙는 항목들
    const ph = (key) => photos[key] || photos.casal;
    D.photoList = pool.map((p) => ({ id: p.id, src: url(p), alt: p.alt || p.caption || nameAlt, focus: focusStr(p.focus), caption: p.caption || '', place: p.place || '', date: clampDate(p.date || s.date) }));
    if (!D.photoList.length) D.photoList = [{ id: 'casal', src: photos.casal.src, alt: photos.casal.alt, focus: '50% 50%', caption: '', place: '', date: s.date }];
    const PL = D.photoList;
    D.moments = PL.slice(0, 9).map((p) => ({
      src: p.src, focus: p.focus, alt: p.alt, date: p.date,
      title: clip((p.place || '').split(' · ').pop(), 16) || clip(p.caption, 16) || F.long(ymd(p.date)),
      note: p.caption || p.place || '',
    }));
    D.places.forEach((pl) => { const x = ph(pl.photo); pl.src = x.src; pl.focus = x.focus || '50% 50%'; pl.alt = x.alt; });
    D.timeline.forEach((t) => { const x = ph(t.photo); t.src = x.src; t.focus = x.focus || '50% 50%'; t.alt = x.alt; });
    D.gallery.forEach((g) => { const x = ph(g.key); g.src = x.src; g.focus = x.focus; g.alt = x.alt; });
    D.christmas.gifts.forEach((g, i) => { const x = PL[(i + 1) % PL.length]; g.photo = x.src; g.focus = x.focus; g.alt = x.alt; });
    D.yearCard.photo = PL[0].src; D.yearCard.focus = PL[0].focus; D.yearCard.alt = PL[0].alt;

    k.finish(D, { tz: city.tz, now: opts.now });
    return D;
  }

  /** 스토리가 읽는 전역(window.LCStoriesData)으로 설치한다. */
  function install(cfg, opts) {
    const S = toStories(cfg, opts);
    if (typeof window !== 'undefined') window.LCStoriesData = S;
    return { stories: S };
  }

  return { toStories, install, letterLines, quizOptions, STORY_ROLES, get fmt() { return K() && K().fmt; } };
});
