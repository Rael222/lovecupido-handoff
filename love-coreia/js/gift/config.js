/* Love Cupido · gift builder · 선물 설정 모델 (한국어판)
   구매자가 criar.html에서 만드는 선물을 JSON 하나로 표현합니다. 연말결산 스토리(presente/bia-e-leo.html)는
   js/gift/adapter.js를 통해 이 JSON을 읽습니다.

   모델 규칙
   - 구매자가 입력/선택한 것(E)과, 고칠 수 있는 추천 문구(S)만 저장합니다.
     계산 가능한 것(함께한 시간, 달, 계절, 기념일, 별자리…)은 js/gift/derive.js + js/stories/data.js(LCKoStories)가 계산합니다.
   - 추천 문구 안의 표시자: {de} (주는 사람), {para} (받는 사람), {부름} (받는 사람 부르는 말: 도윤아/하린아),
     {cidade} (1일의 도시), {nele}/{dele} (받는 사람 이름). 어댑터가 선물을 만들 때 바꿔 넣습니다.
   - 사진은 참조만. 구매자의 사진은 IndexedDB(js/gift/store.js), 예시 사진은 사이트 URL입니다.
   - demo()는 예시 커플(하린 & 도윤, 서울)을 js/stories/data.js와 같은 값으로 돌려줍니다.
   - 한국어판은 '연말결산 스토리'(retro) 상품만 판매합니다.

   사용: window.LCGiftConfig (브라우저) 또는 require('./config.js') (Node). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LCGiftConfig = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SCHEMA_VERSION = 1;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ------------------------------------------------------------------ 상품 (한국어판: 스토리만) */
  const PRODUCTS = {
    retro: { id: 'retro', label: '연말결산 스토리', sub: '한 화면씩 넘겨 보는 우리 둘의 영화', photoMin: 1, photoMax: 10, photoRec: 10, letterMax: 1200 },
  };
  const productAlias = (p) => (p == null || p === '' ? null : 'retro');
  const hasRetro = (cfg) => !!cfg;
  const hasLivro = () => false;

  /* ------------------------------------------------------------------ 도시 (로컬 목록, 네트워크 없음)
     [이름, 짧은 지역/나라, 전체 지역명, lat, lng, IANA 시간대, 영문 검색어]. 시간대가 중요: 달과 하늘은 실제 순간으로 계산. */
  const SEOUL = 'Asia/Seoul';
  const KR = [
    ['서울', '서울', '서울특별시', 37.5665, 126.9780, 'Seoul'], ['부산', '부산', '부산광역시', 35.1796, 129.0756, 'Busan'],
    ['인천', '인천', '인천광역시', 37.4563, 126.7052, 'Incheon'], ['대구', '대구', '대구광역시', 35.8714, 128.6014, 'Daegu'],
    ['대전', '대전', '대전광역시', 36.3504, 127.3845, 'Daejeon'], ['광주', '광주', '광주광역시', 35.1595, 126.8526, 'Gwangju'],
    ['울산', '울산', '울산광역시', 35.5384, 129.3114, 'Ulsan'], ['세종', '세종', '세종특별자치시', 36.4800, 127.2890, 'Sejong'],
    ['수원', '경기', '경기도', 37.2636, 127.0286, 'Suwon'], ['성남', '경기', '경기도', 37.4200, 127.1267, 'Seongnam'],
    ['고양', '경기', '경기도', 37.6584, 126.8320, 'Goyang'], ['용인', '경기', '경기도', 37.2411, 127.1776, 'Yongin'],
    ['부천', '경기', '경기도', 37.5034, 126.7660, 'Bucheon'], ['안양', '경기', '경기도', 37.3943, 126.9568, 'Anyang'],
    ['파주', '경기', '경기도', 37.7599, 126.7802, 'Paju'], ['가평', '경기', '경기도', 37.8315, 127.5105, 'Gapyeong'],
    ['춘천', '강원', '강원특별자치도', 37.8813, 127.7298, 'Chuncheon'], ['강릉', '강원', '강원특별자치도', 37.7519, 128.8761, 'Gangneung'],
    ['속초', '강원', '강원특별자치도', 38.2070, 128.5918, 'Sokcho'], ['양양', '강원', '강원특별자치도', 38.0754, 128.6190, 'Yangyang'],
    ['원주', '강원', '강원특별자치도', 37.3422, 127.9202, 'Wonju'], ['청주', '충북', '충청북도', 36.6424, 127.4890, 'Cheongju'],
    ['천안', '충남', '충청남도', 36.8151, 127.1139, 'Cheonan'], ['공주', '충남', '충청남도', 36.4465, 127.1190, 'Gongju'],
    ['태안', '충남', '충청남도', 36.7456, 126.2980, 'Taean'], ['전주', '전북', '전북특별자치도', 35.8242, 127.1480, 'Jeonju'],
    ['군산', '전북', '전북특별자치도', 35.9677, 126.7366, 'Gunsan'], ['여수', '전남', '전라남도', 34.7604, 127.6622, 'Yeosu'],
    ['순천', '전남', '전라남도', 34.9506, 127.4872, 'Suncheon'], ['목포', '전남', '전라남도', 34.8118, 126.3922, 'Mokpo'],
    ['담양', '전남', '전라남도', 35.3211, 126.9882, 'Damyang'], ['포항', '경북', '경상북도', 36.0190, 129.3435, 'Pohang'],
    ['경주', '경북', '경상북도', 35.8562, 129.2247, 'Gyeongju'], ['안동', '경북', '경상북도', 36.5684, 128.7294, 'Andong'],
    ['창원', '경남', '경상남도', 35.2280, 128.6811, 'Changwon'], ['통영', '경남', '경상남도', 34.8544, 128.4332, 'Tongyeong'],
    ['거제', '경남', '경상남도', 34.8806, 128.6211, 'Geoje'], ['남해', '경남', '경상남도', 34.8375, 127.8925, 'Namhae'],
    ['진주', '경남', '경상남도', 35.1800, 128.1076, 'Jinju'], ['제주', '제주', '제주특별자치도', 33.4996, 126.5312, 'Jeju'],
    ['서귀포', '제주', '제주특별자치도', 33.2541, 126.5600, 'Seogwipo'], ['울릉도', '경북', '경상북도', 37.4844, 130.9058, 'Ulleungdo'],
  ].map(([name, uf, region, lat, lng, en]) => ({ name, uf, region, lat, lng, tz: SEOUL, country: 'KR', en }));
  const ABROAD = [
    ['오사카', '일본', 34.6937, 135.5023, 'Asia/Tokyo', 'Osaka'], ['도쿄', '일본', 35.6762, 139.6503, 'Asia/Tokyo', 'Tokyo'],
    ['교토', '일본', 35.0116, 135.7681, 'Asia/Tokyo', 'Kyoto'], ['후쿠오카', '일본', 33.5904, 130.4017, 'Asia/Tokyo', 'Fukuoka'],
    ['삿포로', '일본', 43.0618, 141.3545, 'Asia/Tokyo', 'Sapporo'], ['오키나와', '일본', 26.2124, 127.6809, 'Asia/Tokyo', 'Okinawa Naha'],
    ['타이베이', '대만', 25.0330, 121.5654, 'Asia/Taipei', 'Taipei'], ['홍콩', '홍콩', 22.3193, 114.1694, 'Asia/Hong_Kong', 'Hong Kong'],
    ['상하이', '중국', 31.2304, 121.4737, 'Asia/Shanghai', 'Shanghai'], ['베이징', '중국', 39.9042, 116.4074, 'Asia/Shanghai', 'Beijing'],
    ['방콕', '태국', 13.7563, 100.5018, 'Asia/Bangkok', 'Bangkok'], ['다낭', '베트남', 16.0544, 108.2022, 'Asia/Ho_Chi_Minh', 'Da Nang'],
    ['하노이', '베트남', 21.0278, 105.8342, 'Asia/Ho_Chi_Minh', 'Hanoi'], ['나트랑', '베트남', 12.2388, 109.1967, 'Asia/Ho_Chi_Minh', 'Nha Trang'],
    ['세부', '필리핀', 10.3157, 123.8854, 'Asia/Manila', 'Cebu'], ['발리', '인도네시아', -8.4095, 115.1889, 'Asia/Makassar', 'Bali'],
    ['싱가포르', '싱가포르', 1.3521, 103.8198, 'Asia/Singapore', 'Singapore'], ['괌', '미국', 13.4443, 144.7937, 'Pacific/Guam', 'Guam'],
    ['하와이', '미국', 21.3069, -157.8583, 'Pacific/Honolulu', 'Hawaii Honolulu'], ['시드니', '호주', -33.8688, 151.2093, 'Australia/Sydney', 'Sydney'],
    ['파리', '프랑스', 48.8566, 2.3522, 'Europe/Paris', 'Paris'], ['런던', '영국', 51.5074, -0.1278, 'Europe/London', 'London'],
    ['로마', '이탈리아', 41.9028, 12.4964, 'Europe/Rome', 'Rome'], ['바르셀로나', '스페인', 41.3874, 2.1686, 'Europe/Madrid', 'Barcelona'],
    ['프라하', '체코', 50.0755, 14.4378, 'Europe/Prague', 'Prague'], ['뉴욕', '미국', 40.7128, -74.006, 'America/New_York', 'New York'],
    ['로스앤젤레스', '미국', 34.0522, -118.2437, 'America/Los_Angeles', 'Los Angeles LA'], ['밴쿠버', '캐나다', 49.2827, -123.1207, 'America/Vancouver', 'Vancouver'],
  ].map(([name, uf, lat, lng, tz, en]) => ({ name, uf, region: uf, lat, lng, tz, country: uf, en }));
  const CITIES = KR.concat(ABROAD);
  // NFD는 한글 음절을 자모로 풀어 주므로 "서" → "서울" 같은 부분 입력도 앞부분 일치로 찾을 수 있다
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const cityLabel = (c) => c ? (c.name + (c.uf && c.uf !== c.name ? ' · ' + c.uf : '')) : '';
  function searchCities(q, limit) {
    const f = fold(q).replace(/[,·].*$/, '').trim();
    if (!f) return [];
    const starts = [], has = [];
    CITIES.forEach((c) => {
      const n = fold(c.name), e = fold(c.en);
      if (n.startsWith(f) || e.startsWith(f)) starts.push(c);
      else if (n.includes(f) || e.includes(f) || fold(c.uf) === f || fold(c.region).startsWith(f)) has.push(c);
    });
    return starts.concat(has).slice(0, limit || 8).map(clone);
  }
  const findCity = (label) => { const c = CITIES.find((x) => fold(cityLabel(x)) === fold(label) || fold(x.name) === fold(label) || fold(x.en) === fold(label)); return c ? clone(c) : null; };

  /* ------------------------------------------------------------------ 한글 (자모 분해, 받침, 조사) */
  const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  // 게임 자판(두벌식 기본 자모만)에 맞게 쌍자음·겹모음·겹받침을 기본 자모로 푼다 (꼬들 방식)
  const SPLIT = {
    'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ',
    'ㅒ': 'ㅑㅣ', 'ㅖ': 'ㅕㅣ', 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ',
    'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ',
  };
  const isSyllable = (ch) => { const c = ch.charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3; };
  function syllableParts(ch) {
    const i = ch.charCodeAt(0) - 0xAC00;
    return [CHO[Math.floor(i / 588)], JUNG[Math.floor((i % 588) / 28)], JONG[i % 28]];
  }
  /** 한글 단어 → 기본 자모 배열 ('사탕' → ㅅㅏㅌㅏㅇ, '꽃' → ㄱㄱㅗㅊ) */
  function toJamo(word) {
    const out = [];
    Array.from(String(word || '')).forEach((ch) => {
      if (!isSyllable(ch)) return;
      syllableParts(ch).forEach((j) => { if (j) Array.from(SPLIT[j] || j).forEach((x) => out.push(x)); });
    });
    return out;
  }
  /** 마지막 글자에 받침이 있는지 (영문/숫자는 대략적으로) */
  function hasBatchim(word) {
    const s = String(word || '').trim(); if (!s) return false;
    const ch = s[s.length - 1];
    if (isSyllable(ch)) return (ch.charCodeAt(0) - 0xAC00) % 28 !== 0;
    if (/[0-9]/.test(ch)) return /[013678]/.test(ch);
    return /[lmnr]$/i.test(s);
  }
  const vocative = (name) => name ? `${name}${hasBatchim(name) ? '아' : '야'}` : '';
  // 이니셜: 한글 이름은 첫 음절의 초성을 로마자로 (하린 → H, 도윤 → D, 윤서 → Y)
  const ROM_CHO = { 'ㄱ': 'G', 'ㄲ': 'K', 'ㄴ': 'N', 'ㄷ': 'D', 'ㄸ': 'T', 'ㄹ': 'R', 'ㅁ': 'M', 'ㅂ': 'B', 'ㅃ': 'P', 'ㅅ': 'S', 'ㅆ': 'S', 'ㅈ': 'J', 'ㅉ': 'J', 'ㅊ': 'C', 'ㅋ': 'K', 'ㅌ': 'T', 'ㅍ': 'P', 'ㅎ': 'H' };
  const ROM_V = { 'ㅏ': 'A', 'ㅐ': 'A', 'ㅑ': 'Y', 'ㅒ': 'Y', 'ㅓ': 'E', 'ㅔ': 'E', 'ㅕ': 'Y', 'ㅖ': 'Y', 'ㅗ': 'O', 'ㅘ': 'W', 'ㅙ': 'W', 'ㅚ': 'O', 'ㅛ': 'Y', 'ㅜ': 'U', 'ㅝ': 'W', 'ㅞ': 'W', 'ㅟ': 'W', 'ㅠ': 'Y', 'ㅡ': 'E', 'ㅢ': 'U', 'ㅣ': 'I' };
  function initialOf(name) {
    const s = String(name || '').trim(); if (!s) return '?';
    const ch = s[0];
    if (isSyllable(ch)) { const [c, v] = syllableParts(ch); return c === 'ㅇ' ? ROM_V[v] : ROM_CHO[c]; }
    return ch.toLocaleUpperCase('ko-KR');
  }

  /* ------------------------------------------------------------------ 비밀 단어 (자모 게임)
     "그 사람에게서 가장 사랑하는 것": 한글 한 단어. 게임은 기본 자모 4~8개로 풀어서 진행 (사탕 = ㅅㅏㅌㅏㅇ, 5개). */
  const WORD_MIN = 4, WORD_MAX = 8;
  function normalizeWord(input) {
    const raw = String(input || '').trim();
    const display = raw;
    const jamo = toJamo(raw);
    let error = null;
    if (!raw) error = '단어를 하나 적어 주세요.';
    else if (/\s/.test(raw)) error = '띄어쓰기 없이 한 단어만 적어 주세요.';
    else if (!Array.from(raw).every(isSyllable)) error = '완성된 한글로만 적어 주세요. (숫자, 영어, 기호, ㅋㅋ 같은 낱자는 안 돼요)';
    else if (jamo.length < WORD_MIN) error = `조금 짧아요: 자모가 ${jamo.length}개예요. 게임에는 자모 ${WORD_MIN}~${WORD_MAX}개가 필요해요. (예: 사랑 = ㅅㅏㄹㅏㅇ, 5개)`;
    else if (jamo.length > WORD_MAX) error = `조금 길어요: 자모가 ${jamo.length}개예요. 최대 ${WORD_MAX}개까지 돼요. (겹받침·쌍자음은 2개로 셉니다)`;
    return { ok: !error, word: raw, display, jamo, length: jamo.length, error };
  }

  /* ------------------------------------------------------------------ 표시자 */
  function pron(cfg) {
    const to = (cfg.couple && cfg.couple.to) || '';
    return { nele: to || '너', dele: to || '너', o: '', ele: to || '너' };
  }
  /** {de} {para} {부름} {cidade} {nele} {dele}를 문자열(또는 객체/배열 안)에서 바꾼다. */
  function fill(value, cfg) {
    if (value == null) return value;
    if (Array.isArray(value)) return value.map((v) => fill(v, cfg));
    if (typeof value === 'object') { const o = {}; Object.keys(value).forEach((k) => { o[k] = fill(value[k], cfg); }); return o; }
    if (typeof value !== 'string' || value.indexOf('{') < 0) return value;
    const c = cfg.couple || {}, P = pron(cfg), city = cfg.start && cfg.start.city ? cfg.start.city.name : '';
    return value.replace(/\{de\}/g, c.from || '나').replace(/\{para\}/g, c.to || '너').replace(/\{부름\}/g, vocative(c.to) || '자기야')
      .replace(/\{cidade\}/g, city || '우리 동네').replace(/\{nele\}/g, P.nele).replace(/\{dele\}/g, P.dele);
  }

  /* ------------------------------------------------------------------ 선택 챕터
     에디터(켜기/끄기 + 편집 카드)와 어댑터가 쓰는 목록. fields: 각 항목(리스트) 또는 폼의 필드.
     타입: text, textarea, number, date, city, select, photo. feeds: 스토리의 어느 d.* 로 들어가는지. */
  const CHAPTERS = [
    { id: 'timeline', product: 'retro', title: '우리의 타임라인', blurb: '우리를 만든 순간들을 날짜순으로.', effort: '1개만 있어도 OK · 약 3분', feeds: 'timeline[]', itemLabel: '순간',
      list: true, min: 1, max: 8, item: [{ k: 'date', label: '날짜', type: 'date' }, { k: 'title', label: '제목', type: 'text', max: 20 }, { k: 'text', label: '무슨 일이 있었어?', type: 'textarea', max: 70 }, { k: 'photo', label: '사진', type: 'photo' }] },
    { id: 'quiz', product: 'retro', title: '1일 퀴즈', blurb: '“우리의 1일은 언제였을까?” 퀴즈로 선물이 시작돼요.', effort: '자동 완성 · 보기는 날짜에서 만들어져요', feeds: 'quiz.*',
      fields: [{ k: 'question', label: '질문', type: 'text', max: 30 }, { k: 'right', label: '맞혔을 때', type: 'text', max: 50 }, { k: 'wrong', label: '틀렸을 때', type: 'text', max: 30 }] },
    { id: 'secrets', product: 'retro', title: '우리만 아는 것', blurb: '둘만 아는 이야기 세 가지를 뒤집힌 카드에.', effort: '문장 3개 · 약 2분', feeds: 'secrets[]', itemLabel: '카드',
      list: true, min: 3, max: 3, item: [{ k: 'front', label: '카드 앞면', type: 'text', max: 20 }, { k: 'text', label: '비밀', type: 'textarea', max: 70 }] },
    { id: 'places', product: 'retro', title: '우리의 장소', blurb: '함께 간 도시들을 지도 위 경로로.', effort: '장소 1~12곳 · 약 3분', feeds: 'places[], n.routeKm, 크레딧 촬영지', itemLabel: '장소',
      list: true, min: 1, max: 12, item: [{ k: 'city', label: '도시', type: 'city' }, { k: 'spot', label: '동네나 장소', type: 'text', max: 16 }, { k: 'date', label: '언제', type: 'date' }, { k: 'title', label: '제목', type: 'text', max: 24 }, { k: 'note', label: '한 줄', type: 'textarea', max: 60 }, { k: 'photo', label: '사진', type: 'photo' }] },
    { id: 'wheel', product: 'retro', title: '데이트 룰렛', blurb: '돌리면 다음 데이트가 정해져요.', effort: '자동 완성 · 원하면 수정', feeds: 'wheel.*', itemLabel: '칸',
      fields: [{ k: 'question', label: '질문', type: 'text', max: 20 }], list: true, listKey: 'options', min: 6, max: 6, item: [{ k: 'label', label: '데이트', type: 'text', max: 5 }, { k: 'line', label: '한 줄', type: 'text', max: 40 }] },
    { id: 'christmas', product: 'retro', title: '트리 아래 선물', blurb: '트리 아래 상자 세 개, 상자마다 약속 하나.', effort: '자동 완성 · 약 2분', feeds: 'christmas.*', seasonal: true, itemLabel: '선물',
      fields: [{ k: 'greeting', label: '인사말', type: 'text', max: 20 }], list: true, listKey: 'gifts', min: 3, max: 3, item: [{ k: 'label', label: '선물', type: 'text', max: 24 }, { k: 'note', label: '쪽지', type: 'text', max: 30 }] },
    { id: 'board', product: 'retro', title: '다음 목적지', blurb: '우리의 계획을 출발 안내판에.', effort: '계획 3개 · 약 2분', feeds: 'board.rows[]', itemLabel: '계획',
      list: true, listKey: 'rows', min: 3, max: 3, item: [{ k: 'dest', label: '계획', type: 'text', max: 8 }, { k: 'when', label: '언제', type: 'text', max: 6 }, { k: 'note', label: '자세히', type: 'text', max: 40 }] },
    { id: 'club', product: 'retro', title: '커플 회원증', blurb: '1일부터 회원, 번호와 유효기간까지.', effort: '자동 완성', feeds: 'club.*',
      fields: [{ k: 'name', label: '클럽 이름', type: 'text', max: 14 }, { k: 'category', label: '등급', type: 'text', max: 8 }, { k: 'line', label: '한 줄', type: 'textarea', max: 60 }] },
    { id: 'credits', product: 'retro', title: '엔딩 크레딧', blurb: '영화의 끝: 의상, 특수효과, 감사한 분들.', effort: '재미있는 3줄 · 약 1분', feeds: 'credits[5..7]', itemLabel: '크레딧',
      list: true, min: 3, max: 3, item: [{ k: 'role', label: '역할', type: 'text', max: 10 }, { k: 'name', label: '누구/무엇', type: 'text', max: 26 }] },
  ];
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;
  const chaptersFor = () => CHAPTERS.slice();

  /* ------------------------------------------------------------------ 처음부터 시작하는 사람을 위한 추천 문구 (S) */
  function chapterDefaults() {
    return {
      timeline: { on: true, items: [] },             // 1일 + 사진으로 채워짐 (prefillChapters)
      quiz: { on: true, question: '우리의 1일은 언제였을까?', right: '정답! 그날부터 모든 게 달라졌지.', wrong: '아깝다… 다시 골라봐.' },
      secrets: { on: true, items: [
        { front: '네가 이럴 때 너무 좋아…', text: '무언가 꾸미는 것 같은 그 표정을 지을 때.' },
        { front: '정말 우리다운 것…', text: '영화 고르는 데 30분, 시작하고 10분 만에 둘 다 잠들기.' },
        { front: '절대 못 잊어…', text: '우리가 처음 만났을 때 네가 지었던 그 미소.' },
      ] },
      places: { on: true, items: [] },               // 1일의 도시로 시작
      wheel: { on: true, question: '오늘 우리 어디 갈까?', options: [
        { label: '영화', line: '팝콘은 반반, 무서운 장면엔 내 손 꼭 잡기.' },
        { label: '바다', line: '모래에 발 담그고 해 지는 거 끝까지 보기.' },
        { label: '치맥', line: '반반 치킨에 맥주 한 잔, 오늘도 과식 예약.' },
        { label: '집콕', line: '이불 속 넷플릭스, 휴대폰은 무음으로.' },
        { label: '산책', line: '목적지 없이 걷다가 마음에 드는 곳에서 멈추기.' },
        { label: '맛집', line: '웨이팅도 같이 하면 데이트야.' },
      ] },
      christmas: { on: false, greeting: '메리 크리스마스, 내 사랑', gifts: [
        { label: '한 달에 한 번 침대 위 아침밥', note: '네가 좋아하는 걸로, 천천히' },
        { label: '깜짝 나들이 하루', note: '말해줄 수 있는 건: 하루 통째로 비워 둬' },
        { label: '우리 둘의 1년 더', note: '이건 어떤 상자에도 안 들어가' },
      ] },
      board: { on: true, rows: [
        { dest: '같이 여행', when: '곧', note: '가방은 가볍게, 계획은 없이, 사진은 잔뜩.' },
        { dest: '같이 살기', when: '언젠가', note: '우리만의 작은 집, 우리만의 어수선함.' },
        { dest: '1년 더', when: '매일', note: '그리고 또 1년, 그다음에도 또.' },
      ] },
      club: { on: true, name: '찰떡 커플 클럽', category: '찰떡궁합', line: '매일 서로를 고르는 중. 이 회원증엔 유효기간이 없어.' },
      credits: { on: true, items: [
        { role: '의상', name: '빌려 가서 안 돌려준 그 후드티' },
        { role: '특수효과', name: '아침마다 {para}의 미소' },
        { role: '특별히 감사한 분', name: '우리를 소개해 준 사람' },
      ] },
    };
  }

  /* ------------------------------------------------------------------ 빈 초안 */
  function blank() {
    return {
      schema: SCHEMA_VERSION,
      product: 'retro',
      lang: 'ko',
      couple: { from: '', to: '', fromFull: '', toFull: '', fromPronoun: 'neutro', toPronoun: 'neutro' },
      start: { date: '', time: '', city: null, venue: '', line: '', detail: '' },
      song: { title: '', artist: '', url: '', length: '', seconds: 0, audio: null, playlist: '매일 너를 고를게', line: '지금 재생 중 · 우리 둘만을 위해' },
      photos: [],
      letter: { text: '', sign: '' },
      secretWord: { input: '', word: '', display: '', hint: '내가 {nele}에게서 가장 사랑하는 건?', win: '정답! 그게 내가 제일 사랑하는 거야.', lose: '' },
      chapters: chapterDefaults(),
      meta: { createdAt: new Date().toISOString(), demo: false },
    };
  }

  /* ------------------------------------------------------------------ 예시: 하린 & 도윤 (= js/stories/data.js) */
  function demo() {
    const c = blank();
    c.couple = { from: '하린', to: '도윤', fromFull: '김하린', toFull: '이도윤', fromPronoun: 'neutro', toPronoun: 'neutro' };
    c.start = {
      date: '2023-03-14', time: '21:30',
      city: { name: '서울', uf: '서울', region: '서울특별시', country: 'KR', lat: 37.5626, lng: 126.9254, tz: SEOUL },
      venue: '연남동, 지수의 생일파티',
      line: '친구 생일파티, 어색한 인사 한마디. 그리고 모든 게 달라졌어.',
      detail: '네가 내 운동화에 딸기우유를 쏟고 다섯 번이나 미안하다고 했잖아. 그러고는 주머니에서 화이트데이 사탕을 꺼내 줬지.',
    };
    c.song = { title: '우리의 노래', artist: '오르골 · Love Cupido', url: '', length: '3:02', seconds: 182, audio: { src: 'assets/audio/musica.mp3', store: 'url' }, playlist: '매일 너를 고를게', line: '지금 재생 중 · 우리 둘만을 위해' };
    // 스토리의 사진 10장 (assets/img/), 역할 순서대로. id = 화면에서 쓰는 키
    c.photos = [
      ['casal', 'casal.jpg', '2026-03-14', '50% 40%', '3주년, 여전히 제일 좋아하는 자리', '서울', '꼭 끌어안은 하린과 도윤'],
      ['selfie', 'selfie.jpg', '2026-01-01', '50% 40%', '호미곶 첫 해돋이', '포항 · 호미곶', '셀카를 찍는 하린과 도윤'],
      ['festa', 'festa.jpg', '2023-03-14', '50% 40%', '모든 게 시작된 곳, 우리만 몰랐지', '서울 · 연남동', '연남동 지수의 생일파티'],
      ['cafe', 'cafe.jpg', '2023-03-18', '50% 40%', '커피 한 잔만 하자더니, 마감까지 있었지', '서울 · 성수동', '성수동에서의 첫 카페 데이트'],
      ['praia', 'praia.jpg', '2023-04-09', '50% 40%', '바닷바람에 날아간 내 모자, 그걸 보고 웃던 너', '강릉 · 안목해변', '강릉 안목해변'],
      ['cozinha', 'cozinha.jpg', '2023-06-21', '50% 40%', '우리의 100일, 집에서 차린 식탁', '서울', '100일 저녁, 집에서 차린 식탁'],
      ['viagem', 'viagem.jpg', '2024-07-20', '50% 40%', '우리 둘만의 첫 여행', '제주 · 애월', '제주 해안도로 위에서'],
      ['show', 'show.jpg', '2024-11-09', '50% 40%', '떼창하다 목이 다 쉬었는데, 완벽했어', '부산 · 벡스코', '콘서트에서'],
      ['sofa', 'sofa.jpg', '2025-02-02', '50% 40%', '세상에서 제일 좋아하는 내 자리', '서울', '소파에서 보내는 일요일'],
      ['cartao', 'cartao.jpg', '2026-03-14', '50% 40%', '손으로 쓴 카드', '서울', '손으로 쓴 카드'],
    ].map(([id, file, date, focus, caption, place, alt]) => {
      const [x, y] = focus.split(' ').map((v) => parseFloat(v));
      return { id, store: 'url', src: 'assets/img/' + file, aspect: '4:5', date, focus: { x, y }, caption, place, alt };
    });
    c.letter = {
      text: ['도윤아, 나 글 예쁘게 못 쓰는 거 알지?', '그래도 내 마음은 정확히 알아.', '너는 내 평범한 하루들을', '제일 좋아하는 하루들로 바꿔줬어.',
        '같이 마신 커피, 같이 웃은 밤,', '아무것도 안 한 일요일까지 다 고마워.', '내가 안 보는 줄 알고', '날 바라보는 네 눈빛을 사랑해.',
        '오늘도, 내일도,', '앞으로의 모든 날에도 너를 고를게.', '내 모든 마음을 담아,', '하린이가.'].join('\n'),
      sign: '사랑해, 도윤아',
    };
    c.secretWord = { input: '사탕', word: '사탕', display: '사탕', hint: '그날 밤, 미안하다며 네가 내 손에 쥐여준 건?', win: '정답! 그날 네가 준 화이트데이 사탕.', lose: '정답은 사탕. 딸기우유 쏟고 미안하다며 준 그 사탕.' };
    const ch = c.chapters;
    ch.timeline.items = [
      { date: '2023-03-14', title: '오늘부터 1일', text: '지수 생일파티. 운동화에 쏟아진 딸기우유, 다섯 번의 사과, 그리고 사탕 하나.', photo: 'festa' },
      { date: '2023-03-18', title: '첫 카페 데이트', text: '성수동에서 커피 한 잔만 하자더니, 카페 문 닫을 때까지 있었어.', photo: 'cafe' },
      { date: '2023-04-09', title: '처음 같이 본 바다', text: 'KTX 타고 강릉. 바닷바람에 날아간 내 모자를 쫓아 뛰던 너.', photo: 'praia' },
      { date: '2023-06-21', title: '우리의 100일', text: '몰래 반지 사이즈를 재려고 내 손가락에 실을 감던 너. 다 티 났어.', photo: 'cozinha' },
      { date: '2024-07-20', title: '첫 여행, 제주', text: '렌터카로 해안도로 3일, 돌아올 땐 귤 한 박스.', photo: 'viagem' },
      { date: '2024-11-09', title: '그 콘서트', text: 'KTX 타고 부산까지 가서 목이 쉬도록 떼창. 가사는 다 틀렸는데 완벽했어.', photo: 'show' },
      { date: '2026-01-01', title: '호미곶 첫 해돋이', text: '덜덜 떨면서 본 새해 첫 해. 소원은 하나, 올해도 우리.', photo: 'selfie' },
      { date: '2026-03-14', title: '3주년', text: '그리고 우린 아직도 마지막 떡볶이 하나를 두고 싸워.', photo: 'casal' },
    ];
    ch.quiz = { on: true, question: '우리의 1일은 언제였을까?', right: '정답! 평범했던 화이트데이가 우리 기념일이 됐지.', wrong: '아깝다… 다시 골라봐.' };
    ch.secrets.items = [
      { front: '네가 이럴 때 너무 좋아…', text: '차에서 노래 가사를 다 틀리게, 그것도 엄청 당당하게 부를 때.' },
      { front: '정말 우리다운 것…', text: '치킨 시켜놓고 영화 고르는 데 40분, 시작하고 10분 만에 둘 다 잠들기.' },
      { front: '절대 못 잊어…', text: '내가 커피 한잔하자고 했을 때 네가 지었던 그 미소.' },
    ];
    const city = (name) => CITIES.find((x) => x.name === name);
    ch.places.items = [
      { city: Object.assign(clone(city('서울')), { lat: 37.5626, lng: 126.9254, uf: '마포구' }), spot: '연남동', date: '2023-03-14', title: '모든 게 시작된 곳', note: '지수의 생일파티, 평범한 화요일 밤.', photo: 'festa' },
      { city: Object.assign(clone(city('강릉')), { lat: 37.7718, lng: 128.9479 }), spot: '안목해변', date: '2023-04-09', title: '처음 같이 본 바다', note: '커피거리, 바닷바람, 그리고 날아간 모자.', photo: 'praia' },
      { city: Object.assign(clone(city('제주')), { lat: 33.4633, lng: 126.3094 }), spot: '애월 해안도로', date: '2024-07-20', title: '우리 둘만의 첫 여행', note: '노을 진 해안도로, 귤 한 박스, 그리고 펑크 난 타이어.', photo: 'viagem' },
      { city: Object.assign(clone(city('부산')), { lat: 35.1690, lng: 129.1360, uf: '해운대구' }), spot: '벡스코', date: '2024-11-09', title: '그 콘서트', note: '다음 날 목소리가 안 나왔지만, 한 곡도 후회 없어.', photo: 'show' },
      { city: Object.assign(clone(city('포항')), { lat: 36.0766, lng: 129.5683, uf: '남구' }), spot: '호미곶', date: '2026-01-01', title: '새해 첫 해돋이', note: '상생의 손 너머로 뜬 첫 해. 소원은 하나: 올해도 우리.', photo: 'selfie' },
    ];
    ch.wheel = { on: true, question: '오늘 우리 어디 갈까?', options: [
      { label: '한강', line: '돗자리 펴고 치킨에 맥주, 해 질 때까지.' }, { label: '영화', line: '팝콘은 반반, 그리고 마지막엔 또 우는 너.' },
      { label: '노래방', line: '네 18번 나오면 탬버린은 내 담당.' }, { label: '집콕', line: '이불 속 넷플릭스, 휴대폰은 무음으로.' },
      { label: '포차', line: '떡볶이에 어묵 국물, 오늘도 과식 예약.' }, { label: '카페', line: '디저트 두 개 시켜놓고 수다 세 시간.' },
    ] };
    ch.christmas = { on: true, greeting: '메리 크리스마스, 내 사랑', gifts: [
      { label: '1년 동안 주말 아침 브런치', note: '일요일마다, 네가 좋아하는 크로플이랑' }, { label: '목적지 비밀 여행', note: '짐은 가볍게. 지금 말해줄 수 있는 건 이것뿐' },
      { label: '우리 둘의 1년 더', note: '이건 어떤 상자에도 안 들어가' },
    ] };
    ch.board = { on: true, rows: [
      { dest: '같이 살기', when: '2027', note: '작고 정신없지만, 벽에 우리 사진이 가득한 집.' },
      { dest: '오로라 보기', when: '2028', note: '아이슬란드에서, 손 꼭 잡고 덜덜 떨면서.' },
      { dest: '고양이 입양', when: '곧', note: '이름은 호떡이. 이건 협상 불가야.' },
    ] };
    ch.club = { on: true, name: '찰떡 커플 클럽', category: '찰떡궁합', line: '천 일 넘게 서로를 골랐어. 이 회원증엔 유효기간이 없어.' };
    ch.credits.items = [{ role: '의상', name: '원래 그의 것이었던 회색 후드티' }, { role: '특수효과', name: '아침마다 그녀의 미소' }, { role: '특별히 감사한 분', name: '생일파티를 열어준 지수' }];
    c.extras = { heartBpm: 72, cosmosArm: '오리온 팔', creditsLocations: '서울 · 강릉 · 제주 · 부산 · 포항' };
    c.meta = { createdAt: '2026-12-06T00:00:00.000Z', demo: true };
    return c;
  }

  /* ------------------------------------------------------------------ 앞 단계 답에 따라 채우기 */
  /** 비어 있는 챕터를 앞의 답으로 채운다 (장소에 1일의 도시, 타임라인에 1일 + 사진). */
  function prefillChapters(cfg) {
    const ch = cfg.chapters || (cfg.chapters = chapterDefaults());
    const city = cfg.start && cfg.start.city;
    const ph = cfg.photos || [];
    const firstPhoto = ph[1] ? ph[1].id : (ph[0] ? ph[0].id : '');
    if (city && ch.places && !ch.places.items.length) {
      ch.places.items.push({ city: clone(city), spot: '', date: cfg.start.date || '', title: '모든 게 시작된 곳', note: '우리 이야기가 시작된 곳.', photo: firstPhoto });
    }
    if (ch.timeline && !ch.timeline.items.length && cfg.start && cfg.start.date) {
      ch.timeline.items.push({ date: cfg.start.date, title: '오늘부터 1일', text: '모든 게 시작된 날.', photo: firstPhoto });
      ph.slice(2, 6).forEach((p) => { if (p.date && p.caption) ch.timeline.items.push({ date: p.date, title: p.caption.slice(0, 20), text: p.place || '', photo: p.id }); });
    }
    return cfg;
  }

  /* ------------------------------------------------------------------ 단계별 검사 */
  const todayISO = (now) => { const d = now || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 1930;
  }
  /** 에디터 한 단계의 오류: [] = 다음으로 가도 됨. */
  function validateStep(cfg, step, now) {
    const e = [];
    const prod = PRODUCTS.retro;
    if (step === 'names') {
      if (!String(cfg.couple.from || '').trim()) e.push({ k: 'from', msg: '내 이름(또는 애칭)을 적어 주세요.' });
      if (!String(cfg.couple.to || '').trim()) e.push({ k: 'to', msg: '선물 받을 사람의 이름을 적어 주세요.' });
    } else if (step === 'start') {
      const s = cfg.start;
      if (!s.date) e.push({ k: 'date', msg: '1일 날짜를 골라 주세요.' });
      else if (!validDate(s.date)) e.push({ k: 'date', msg: '없는 날짜예요. 월과 일을 확인해 주세요.' });
      else if (s.date > todayISO(now)) e.push({ k: 'date', msg: '1일은 미래일 수 없어요.' });
      if (s.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)) e.push({ k: 'time', msg: '시간이 올바르지 않아요.' });
      if (!s.city || typeof s.city.lat !== 'number' || !s.city.tz) e.push({ k: 'city', msg: '추천 목록에서 도시를 골라 주세요.' });
    } else if (step === 'song') {
      if (!String(cfg.song.title || '').trim()) e.push({ k: 'title', msg: '우리 노래가 뭔지 알려 주세요.' });
    } else if (step === 'photos') {
      if (cfg.photos.length < prod.photoMin) e.push({ k: 'photos', msg: '사진을 한 장 이상 넣어 주세요. (첫 장이 표지가 돼요)' });
      if (cfg.photos.length > prod.photoMax) e.push({ k: 'photos', msg: `사진은 최대 ${prod.photoMax}장이에요.` });
    } else if (step === 'letter') {
      const t = String(cfg.letter.text || '').trim();
      if (t.length < 10) e.push({ k: 'text', msg: '한 문장 이상 적어 주세요. (10자 이상)' });
      if (t.length > prod.letterMax) e.push({ k: 'text', msg: `편지가 ${prod.letterMax.toLocaleString('ko-KR')}자를 넘었어요.` });
    } else if (step === 'secret') {
      const n = normalizeWord(cfg.secretWord.input || cfg.secretWord.display);
      if (!n.ok) e.push({ k: 'word', msg: n.error });
    }
    return e;
  }
  const STEPS = ['names', 'start', 'song', 'photos', 'letter', 'secret'];
  function validate(cfg, now) {
    const errors = [];
    if (!cfg || cfg.schema !== SCHEMA_VERSION) errors.push({ step: 'schema', k: 'schema', msg: '알 수 없는 설정 버전이에요.' });
    if (!PRODUCTS[cfg && cfg.product]) errors.push({ step: 'product', k: 'product', msg: '선물 종류를 골라 주세요.' });
    if (errors.length) return { ok: false, errors };
    STEPS.forEach((s) => validateStep(cfg, s, now).forEach((x) => errors.push({ step: s, ...x })));
    return { ok: !errors.length, errors };
  }

  /** 예전 초안을 최신 형태로 맞추고 빠진 필드를 채운다 (구매자가 쓴 건 절대 지우지 않음). */
  function migrate(cfg) {
    if (!cfg || typeof cfg !== 'object') return blank();
    const base = blank();
    const out = Object.assign({}, base, cfg);
    ['couple', 'start', 'song', 'letter', 'secretWord', 'meta'].forEach((k) => { out[k] = Object.assign({}, base[k], cfg[k] || {}); });
    out.chapters = Object.assign({}, base.chapters);
    Object.keys(cfg.chapters || {}).forEach((k) => { if (base.chapters[k]) out.chapters[k] = Object.assign({}, base.chapters[k], cfg.chapters[k]); });
    out.photos = Array.isArray(cfg.photos) ? cfg.photos : [];
    out.schema = SCHEMA_VERSION;
    out.product = 'retro';
    return out;
  }

  return {
    SCHEMA_VERSION, PRODUCTS, CITIES, CHAPTERS, STEPS, WORD_MIN, WORD_MAX,
    productAlias, hasRetro, hasLivro, chapterById, chaptersFor, chapterDefaults,
    searchCities, findCity, cityLabel, fold,
    normalizeWord, toJamo, hasBatchim, vocative, initialOf, isSyllable, pron, fill,
    blank, demo, prefillChapters, validate, validateStep, validDate, migrate, todayISO,
    clone, uid,
  };
});
