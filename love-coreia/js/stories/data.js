/* Love Cupido · 연말결산 stories · 커플 콘텐츠 (하린 & 도윤, 서울)
   36개 화면이 보여주는 모든 내용이 여기 한 곳에 있습니다. 화면은 이 객체를 `d`로 받습니다
   (html(d)와 ctx.d). 시작일에서 계산되는 숫자는 `d.n`에 있고, 플레이어가 열릴 때마다
   다시 계산됩니다 (LCStoriesData.refresh()).
   한국 커플은 사귄 날을 1일로 세기 때문에, N일 기념일 = 시작일 + (N - 1)일 입니다. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;                 // 사이트 루트 (js/stories/data.js -> /)
  const img = (n) => ROOT + 'assets/img/' + n;
  const retro = (n) => ROOT + 'assets/retro/' + n;
  const book = (n) => ROOT + 'assets/livro/' + n;

  // js/presente.js와 같은 날짜와 시간 (현지 시각): 2023년 3월 14일 화요일 (화이트데이), 오후 9시 30분
  const START = new Date(2023, 2, 14, 21, 30);

  const MONTHS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
  const MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];   // 영문 약자 (티켓·스탬프 장식용)
  const DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const DAYS1 = ['일', '월', '화', '수', '목', '금', '토'];
  const nf = (n, dig = 0) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const ampm = (dt) => { const h = dt.getHours(), m = dt.getMinutes(), h12 = h % 12 || 12; return `${h < 12 ? '오전' : '오후'} ${h12}시${m ? ' ' + m + '분' : ''}`; };
  const fmt = {
    nf,
    pad,
    long: (dt) => `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일`,             // 2023년 3월 14일
    dm: (dt) => `${dt.getMonth() + 1}월 ${dt.getDate()}일`,                                       // 3월 14일
    short: (dt) => `${String(dt.getFullYear()).slice(2)}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`, // 23.03.14
    full: (dt) => `${dt.getFullYear()}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`,            // 2023.03.14
    mon: (dt) => MONTHS[dt.getMonth()],                                                           // 3월
    mon3: (dt) => MON3[dt.getMonth()],                                                            // MAR (장식용)
    month: (dt) => MONTHS[dt.getMonth()],
    weekday: (dt) => DAYS[dt.getDay()],                                                           // 화요일
    wd: (dt) => DAYS1[dt.getDay()],                                                               // 화
    withDay: (dt) => `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일 ${DAYS[dt.getDay()]}`,
    time: ampm,                                                                                   // 오후 9시 30분
    // 한국어는 단/복수 구분이 없다: plural(3, '년') -> '3년' (세 번째 인자는 호환용, 무시)
    plural: (n, unit) => `${nf(n)}${unit}`,
    months: MONTHS, mon3s: MON3, days: DAYS, days1: DAYS1,
  };

  const D = {
    brand: 'Love Cupido',
    year: 2026,
    title: '2026 우리의 연말결산',
    lang: 'ko',

    couple: {
      a: '하린', b: '도윤', full: ['김하린', '이도윤'],
      names: '하린 & 도윤', initials: ['H', 'D'],
      from: '하린', to: '도윤',                    // 하린이 도윤에게 주는 선물
      // 호격 (부를 때): 받침 있으면 '아', 없으면 '야'
      callA: '하린아', callB: '도윤아',
      city: '서울',
      cover: img('casal.jpg'),
      tagline: '분과 장소와 순간으로 다시 보는 우리 이야기.',
    },

    start: START,
    startLabel: fmt.long(START),                  // 2023년 3월 14일
    dayOne: {
      date: START,
      time: '오후 9시 30분', time24: '21:30',
      place: '서울 마포구 연남동',
      venue: '연남동, 지수의 생일파티',
      lat: 37.5626, lng: 126.9254,                 // 연남동 (경의선숲길 근처)
      line: '친구 생일파티, 어색한 인사 한마디. 그리고 모든 게 달라졌어.',
      detail: '네가 내 운동화에 딸기우유를 쏟고 다섯 번이나 미안하다고 했잖아. 그러고는 주머니에서 화이트데이 사탕을 꺼내 줬지.',
      tag: '오늘부터 1일',
    },

    // 선물의 음악 (선물 페이지 플레이어와 같은 곡)
    song: {
      title: '우리의 노래',
      artist: '오르골 · Love Cupido',
      playlist: '매일 너를 고를게',
      length: '3:02', seconds: 182,
      line: '지금 재생 중 · 우리 둘만을 위해',
    },

    photos: {
      casal: { src: img('casal.jpg'), alt: '꼭 끌어안은 하린과 도윤' },
      selfie: { src: img('selfie.jpg'), alt: '셀카를 찍는 하린과 도윤' },
      festa: { src: img('festa.jpg'), alt: '연남동 지수의 생일파티' },
      cafe: { src: img('cafe.jpg'), alt: '성수동에서의 첫 카페 데이트' },
      praia: { src: img('praia.jpg'), alt: '강릉 안목해변' },
      cozinha: { src: img('cozinha.jpg'), alt: '100일 저녁, 집에서 차린 식탁' },
      viagem: { src: img('viagem.jpg'), alt: '제주 해안도로 위에서' },
      show: { src: img('show.jpg'), alt: '콘서트에서' },
      sofa: { src: img('sofa.jpg'), alt: '소파에서 보내는 일요일' },
      cartao: { src: img('cartao.jpg'), alt: '손으로 쓴 카드' },
    },
    art: {
      vinyl: retro('vinyl.webp'), heart: retro('heart.webp'), hearts: retro('hearts.jpg'),
      holo: retro('holo.jpg'), paper: retro('paper.jpg'), sky: retro('sky.jpg'),
      lanterns: book('lanternas.jpg'), road: book('estrada.jpg'), moon: book('lua.jpg'), skyBook: book('ceu.jpg'),
    },

    // 2장 · 사진 (인생네컷 순서와 캡션)
    gallery: [
      { key: 'festa', title: '지수의 생일파티', caption: '모든 게 시작된 곳, 우리만 몰랐지', date: '2023-03-14' },
      { key: 'cafe', title: '첫 카페 데이트', caption: '커피 한 잔만 하자더니, 마감까지 있었지', date: '2023-03-18' },
      { key: 'praia', title: '강릉 바다', caption: '바닷바람에 날아간 내 모자, 그걸 보고 웃던 너', date: '2023-04-09' },
      { key: 'show', title: '그 콘서트', caption: '떼창하다 목이 다 쉬었는데, 완벽했어', date: '2024-11-09' },
      { key: 'viagem', title: '제주 해안도로', caption: '우리 둘만의 첫 여행', date: '2024-07-20' },
      { key: 'sofa', title: '일요일 소파', caption: '세상에서 제일 좋아하는 내 자리', date: '2025-02-02' },
    ],

    // 1장 · 우리의 여정 (타임라인)
    timeline: [
      { date: '2023-03-14', title: '오늘부터 1일', text: '지수 생일파티. 운동화에 쏟아진 딸기우유, 다섯 번의 사과, 그리고 사탕 하나.', photo: 'festa' },
      { date: '2023-03-18', title: '첫 카페 데이트', text: '성수동에서 커피 한 잔만 하자더니, 카페 문 닫을 때까지 있었어.', photo: 'cafe' },
      { date: '2023-04-09', title: '처음 같이 본 바다', text: 'KTX 타고 강릉. 바닷바람에 날아간 내 모자를 쫓아 뛰던 너.', photo: 'praia' },
      { date: '2023-06-21', title: '우리의 100일', text: '몰래 반지 사이즈를 재려고 내 손가락에 실을 감던 너. 다 티 났어.', photo: 'cozinha' },
      { date: '2024-07-20', title: '첫 여행, 제주', text: '렌터카로 해안도로 3일, 돌아올 땐 귤 한 박스.', photo: 'viagem' },
      { date: '2024-11-09', title: '그 콘서트', text: 'KTX 타고 부산까지 가서 목이 쉬도록 떼창. 가사는 다 틀렸는데 완벽했어.', photo: 'show' },
      { date: '2026-01-01', title: '호미곶 첫 해돋이', text: '덜덜 떨면서 본 새해 첫 해. 소원은 하나, 올해도 우리.', photo: 'selfie' },
      { date: '2026-03-14', title: '3주년', text: '그리고 우린 아직도 마지막 떡볶이 하나를 두고 싸워.', photo: 'casal' },
    ],

    // 5장 · 장소 (지도). lat/lng 십진수 도. region = 시·도, spot = 동네
    places: [
      { name: '서울', uf: '마포구', region: '서울특별시', spot: '연남동', date: '2023-03-14', lat: 37.5626, lng: 126.9254, title: '모든 게 시작된 곳', note: '지수의 생일파티, 평범한 화요일 밤.', photo: 'festa' },
      { name: '강릉', uf: '강원', region: '강원특별자치도', spot: '안목해변', date: '2023-04-09', lat: 37.7718, lng: 128.9479, title: '처음 같이 본 바다', note: '커피거리, 바닷바람, 그리고 날아간 모자.', photo: 'praia' },
      { name: '제주', uf: '제주', region: '제주특별자치도', spot: '애월 해안도로', date: '2024-07-20', lat: 33.4633, lng: 126.3094, title: '우리 둘만의 첫 여행', note: '노을 진 해안도로, 귤 한 박스, 그리고 펑크 난 타이어.', photo: 'viagem' },
      { name: '부산', uf: '해운대구', region: '부산광역시', spot: '벡스코', date: '2024-11-09', lat: 35.1690, lng: 129.1360, title: '그 콘서트', note: '다음 날 목소리가 안 나왔지만, 한 곡도 후회 없어.', photo: 'show' },
      { name: '포항', uf: '남구', region: '경상북도', spot: '호미곶', date: '2026-01-01', lat: 36.0766, lng: 129.5683, title: '새해 첫 해돋이', note: '상생의 손 너머로 뜬 첫 해. 소원은 하나: 올해도 우리.', photo: 'selfie' },
    ],

    // 화면 01 · 퀴즈 "우리의 1일은 언제였을까?" (정답이 첫 번째)
    quiz: {
      kicker: '깜짝 퀴즈',
      question: '우리의 1일은 언제였을까?',
      options: [
        { label: '2023년 3월 14일', day: 14, month: '3월', mon3: 'MAR', year: 2023, weekday: '화요일', right: true },
        { label: '2023년 4월 14일', day: 14, month: '4월', mon3: 'APR', year: 2023, weekday: '금요일' },
        { label: '2023년 3월 3일', day: 3, month: '3월', mon3: 'MAR', year: 2023, weekday: '금요일' },
      ],
      hint: '정답 티켓을 눌러줘',
      right: '정답! 평범했던 화이트데이가 우리 기념일이 됐지.',
      wrong: '아깝다… 다시 골라봐.',
    },

    // 3장 · 우리만 아는 것 (세 가지 비밀)
    secrets: [
      { front: '네가 이럴 때 너무 좋아…', text: '차에서 노래 가사를 다 틀리게, 그것도 엄청 당당하게 부를 때.' },
      { front: '정말 우리다운 것…', text: '치킨 시켜놓고 영화 고르는 데 40분, 시작하고 10분 만에 둘 다 잠들기.' },
      { front: '절대 못 잊어…', text: '내가 커피 한잔하자고 했을 때 네가 지었던 그 미소.' },
    ],

    // 6장 · 비밀 단어 (자모 단어 맞히기: ㅅㅏㅌㅏㅇ)
    secretWord: {
      word: '사탕', jamo: ['ㅅ', 'ㅏ', 'ㅌ', 'ㅏ', 'ㅇ'], display: '사탕', rows: 6,
      hint: '그날 밤, 미안하다며 네가 내 손에 쥐여준 건?',
      win: '정답! 그날 네가 준 화이트데이 사탕.',
      lose: '정답은 사탕. 딸기우유 쏟고 미안하다며 준 그 사탕.',
    },

    // 7장 · 룰렛 "오늘 우리 어디 갈까?"
    wheel: {
      question: '오늘 우리 어디 갈까?',
      hint: '룰렛을 눌러서 돌려봐',
      options: [
        { label: '한강', line: '돗자리 펴고 치킨에 맥주, 해 질 때까지.' },
        { label: '영화', line: '팝콘은 반반, 그리고 마지막엔 또 우는 너.' },
        { label: '노래방', line: '네 18번 나오면 탬버린은 내 담당.' },
        { label: '집콕', line: '이불 속 넷플릭스, 휴대폰은 무음으로.' },
        { label: '포차', line: '떡볶이에 어묵 국물, 오늘도 과식 예약.' },
        { label: '카페', line: '디저트 두 개 시켜놓고 수다 세 시간.' },
      ],
    },

    // 8장 · 트리 아래 선물
    christmas: {
      greeting: '메리 크리스마스, 내 사랑',
      tag: { to: '도윤', from: '하린' },
      gifts: [
        { label: '1년 동안 주말 아침 브런치', note: '일요일마다, 네가 좋아하는 크로플이랑' },
        { label: '목적지 비밀 여행', note: '짐은 가볍게. 지금 말해줄 수 있는 건 이것뿐' },
        { label: '우리 둘의 1년 더', note: '이건 어떤 상자에도 안 들어가' },
      ],
    },

    // 화면 31 · 다음 정류장 (남산 사랑의 자물쇠 / 출발 안내판)
    board: {
      title: '다음 목적지',
      header: '출발',
      time: '21:30',
      rows: [
        { n: '01', dest: '같이 살기', when: '2027', gate: 'A1', status: '확정', note: '작고 정신없지만, 벽에 우리 사진이 가득한 집.' },
        { n: '02', dest: '오로라 보기', when: '2028', gate: 'B3', status: '탑승 중', note: '아이슬란드에서, 손 꼭 잡고 덜덜 떨면서.' },
        { n: '03', dest: '고양이 입양', when: '곧', gate: 'C2', status: '정시', note: '이름은 호떡이. 이건 협상 불가야.' },
      ],
    },

    // 화면 32 · 편지 (선물 페이지의 "특별한 메시지"와 같은 내용)
    letter: {
      from: '하린', to: '도윤',
      lines: ['도윤아, 나 글 예쁘게 못 쓰는 거 알지?', '그래도 내 마음은 정확히 알아.', '너는 내 평범한 하루들을', '제일 좋아하는 하루들로 바꿔줬어.',
        '같이 마신 커피, 같이 웃은 밤,', '아무것도 안 한 일요일까지 다 고마워.', '내가 안 보는 줄 알고', '날 바라보는 네 눈빛을 사랑해.',
        '오늘도, 내일도,', '앞으로의 모든 날에도 너를 고를게.', '내 모든 마음을 담아,', '하린이가.'],
      sign: '사랑해, 도윤아',
    },

    // 화면 29 · 클럽 (선물 페이지와 같은 회원증)
    club: { name: '찰떡 커플 클럽', since: '23.03.14', number: 'No. HD-230314', category: '찰떡궁합', validity: '평생',
      line: '천 일 넘게 서로를 골랐어. 이 회원증엔 유효기간이 없어.' },

    // 화면 30 · 기념일 여권 스탬프 (일 = 1일부터 센 날짜, 주년 = 같은 날짜 N년 뒤)
    milestones: [
      { days: 22, big: '22', label: '투투 22일' }, { days: 100, big: '100', label: '100일' }, { days: 200, big: '200', label: '200일' },
      { days: 300, big: '300', label: '300일' }, { years: 1, big: '1', label: '1주년' }, { days: 500, big: '500', label: '500일' },
      { years: 2, big: '2', label: '2주년' }, { days: 1000, big: '1000', label: '1000일' }, { years: 3, big: '3', label: '3주년' },
    ],

    // 화면 28 · 우리가 지나온 기념일 (한국식: 100일 단위 + 주년)
    // 화면은 d.n.dayMarks (날짜·도달 여부 계산됨)를 쓰면 된다. 문구가 없는 날은 lineDefault.
    anniversaries: [
      { days: 100, label: '100일', line: '처음으로 커플링을 나눠 낀 날.' },
      { days: 200, label: '200일', line: '서로의 사소한 습관까지 알아버린 날들.' },
      { days: 300, label: '300일', line: '어느새 계절이 세 번 바뀌었어.' },
      { years: 1, label: '1주년', line: '우리의 첫 번째 생일. 365일 내내 너였어.' },
      { days: 500, label: '500일', line: '반쯤 왔다고 하기엔, 아직 시작이야.' },
      { days: 700, label: '700일', line: '익숙한데도 여전히 설레.' },
      { years: 2, label: '2주년', line: '두 번째 봄, 두 번째 화이트데이.' },
      { days: 1000, label: '1000일', line: '천 일. 매일 너를 골랐어.' },
      { years: 3, label: '3주년', line: '세 번째 3월 14일. 아직도 마지막 떡볶이로 싸우는 우리.' },
      { days: 1500, label: '1500일', line: '천오백 번의 하루, 천오백 번의 너.' },
      { years: 4, label: '4주년', line: '네 번째 봄도 같이 걷자.' },
      { days: 2000, label: '2000일', line: '이천 일째에도 손잡고 있을 거야.' },
      { years: 5, label: '5주년', line: '다섯 번째 화이트데이, 사탕은 여전히 네 몫.' },
    ],
    lineDefault: '또 하루, 또 너.',

    heart: { bpm: 72, line: '두 사람의 심장, 지금 이 순간' },
    cosmos: { line: '이 모든 일이 우리 은하의 작은 구석, 바로 여기서 일어났어.', arm: '오리온 팔' },

    // 화면 33 · 엔딩 크레딧
    credits: [
      ['제작', '하린'],
      ['주연', '도윤'],
      ['각본', '3년 동안의 진짜 일상'],
      ['음악', '우리의 노래'],
      ['촬영지', '서울 · 강릉 · 제주 · 부산 · 포항'],
      ['의상', '원래 그의 것이었던 회색 후드티'],
      ['특수효과', '아침마다 그녀의 미소'],
      ['특별히 감사한 분', '생일파티를 열어준 지수'],
      ['Love Cupido', '드림'],
    ],
    outro: { title: '상영 중', from: '하린이가, 도윤에게', next: '다음 상영' },

    yearCard: { title: '2026년의 카드', line: '우리의 한 해, 카드 한 장에.' },
    summary: { title: '스토리에 공유하기', share: '2026 우리의 연말결산 · 하린 & 도윤', link: 'lovecupido.com', again: '처음부터 다시 보기', save: '포스터 저장하기', copy: '링크 복사' },

    fmt,
    n: null,                                       // 계산된 숫자 (refresh()에서 채움)
  };


  /* ---------------- 시작일에서 계산되는 숫자 ----------------
     finish(D, o)는 예시(아래)와 구매자 선물(js/gift/adapter.js) 모두가 쓰는 공용 계산기입니다.
     D.start = 그 도시의 "벽시계" 시각 (화면은 getDate/getHours로 표시), D.startInstant = 실제 순간.
     js/gift/derive.js(LCGiftDerive)가 있으면 IANA 시간대와 Meeus 천문 계산(달의 위상, 보름달 수, 별자리)을 쓰고,
     없으면 (예: 책 페이지) 간단한 근사식으로 계산합니다. */
  const DAY = 864e5, SYN = 29.530588853;
  const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);           // 기준 삭(신월)
  const moonAgeLocal = (dt) => { let a = ((dt.getTime() - NEW_MOON_REF) / DAY) % SYN; if (a < 0) a += SYN; return a; };
  const MOON_NAMES = ['삭 (그믐 지난 새 달)', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'];
  const MOON_SHORT = ['삭', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'];
  const SEASONS = [
    { name: '겨울', key: 'winter' }, { name: '봄', key: 'spring' }, { name: '여름', key: 'summer' }, { name: '가을', key: 'autumn' },
  ];
  // 한국식 "~데이" (14일 시리즈 + 몇몇 날)
  const SPECIAL = {
    '1-1': '새해 첫날', '1-14': '다이어리데이', '2-14': '발렌타인데이', '3-14': '화이트데이', '4-14': '블랙데이', '5-14': '로즈데이',
    '6-14': '키스데이', '7-14': '실버데이', '8-14': '그린데이', '9-14': '포토데이', '10-14': '와인데이', '11-11': '빼빼로데이',
    '11-14': '무비데이', '12-14': '허그데이', '12-24': '크리스마스이브', '12-25': '크리스마스',
  };
  const rad = (x) => x * Math.PI / 180;
  const km = (a, b) => { const R = 6371, dl = rad(b.lat - a.lat), dg = rad(b.lng - a.lng);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const diffYMD = (a, b) => {
    if (b <= a) return { y: 0, m: 0, d: 0 };
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (b.getHours() * 60 + b.getMinutes() < a.getHours() * 60 + a.getMinutes()) d--;
    if (d < 0) { d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); m--; }
    if (m < 0) { m += 12; y--; }
    return { y: Math.max(0, y), m: y < 0 ? 0 : m, d: y < 0 ? 0 : d };
  };
  const midnight = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const num = (v, dflt) => (typeof v === 'number' && isFinite(v) ? v : dflt);

  /** 한국어 달력 (1일이 있는 달): { year, month, monthName, days, firstWeekday, weeks[][], highlight, weekdayLabels } */
  function calendarMonth(y, m, hl) {
    const first = new Date(y, m - 1, 1).getDay(), len = new Date(y, m, 0).getDate();
    const cells = Array(first).fill(null);
    for (let i = 1; i <= len; i++) cells.push(i);
    while (cells.length % 7) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return { year: y, month: m, monthName: MONTHS[m - 1], days: len, firstWeekday: first, weeks, highlight: hl || null, weekdayLabels: DAYS1.slice() };
  }

  /* 음력 (한국 단기력, Intl 'dangi' 달력): { month, day, leap, label: '음력 2월 23일' } */
  let dangiFmt = null;
  function lunar(dt) {
    try {
      dangiFmt = dangiFmt || new Intl.DateTimeFormat('ko-KR-u-ca-dangi', { year: 'numeric', month: 'numeric', day: 'numeric' });
      const o = {}; dangiFmt.formatToParts(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 12)).forEach((p) => { o[p.type] = p.value; });
      const leap = /윤/.test(o.month || ''), month = parseInt(String(o.month).replace(/\D/g, ''), 10), day = parseInt(o.day, 10);
      if (!month || !day) return null;
      return { month, day, leap, label: `음력 ${leap ? '윤' : ''}${month}월 ${day}일`, short: `${leap ? '윤' : ''}${month}.${day}` };
    } catch (e) { return null; }
  }
  /* 공휴일 (양력 고정 + 음력 설날·부처님오신날·추석) : 그 달의 [{ day, name }] */
  const SOLAR_HOL = { '1-1': '신정', '3-1': '삼일절', '5-5': '어린이날', '6-6': '현충일', '8-15': '광복절', '10-3': '개천절', '10-9': '한글날', '12-25': '크리스마스' };
  function holidays(y, m) {          // m: 1..12
    const out = [], len = new Date(y, m, 0).getDate();
    for (let d = 1; d <= len; d++) {
      const dt = new Date(y, m - 1, d, 12), lu = lunar(dt), nm = SOLAR_HOL[`${m}-${d}`];
      if (nm) out.push({ day: d, name: nm });
      if (lu && !lu.leap) {
        const next = lunar(new Date(y, m - 1, d + 1, 12)), prev = lunar(new Date(y, m - 1, d - 1, 12));
        if (lu.month === 1 && lu.day === 1) out.push({ day: d, name: '설날' });
        else if (next && !next.leap && next.month === 1 && next.day === 1) out.push({ day: d, name: '설 연휴' });
        else if (prev && !prev.leap && prev.month === 1 && prev.day === 1) out.push({ day: d, name: '설 연휴' });
        if (lu.month === 4 && lu.day === 8) out.push({ day: d, name: '부처님오신날' });
        if (lu.month === 8 && lu.day === 15) out.push({ day: d, name: '추석' });
        else if (lu.month === 8 && (lu.day === 14 || lu.day === 16)) out.push({ day: d, name: '추석 연휴' });
      }
    }
    return out;
  }
  /* 24절기 (태양 황경 15°마다, js/gift/derive.js가 있을 때): 그 달의 [{ day, name }] (한국 시간 기준) */
  const TERMS = ['춘분', '청명', '곡우', '입하', '소만', '망종', '하지', '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강', '입동', '소설', '대설', '동지', '소한', '대한', '입춘', '우수', '경칩'];
  function solarTerms(y, m) {
    const g = (typeof window !== 'undefined' && window.LCGiftDerive) || null;
    if (!g || !g.sunPosition || !g.jde) return [];
    const lam = (t) => g.sunPosition(g.jde(new Date(t))).lambda;
    const out = [], len = new Date(y, m, 0).getDate();
    for (let d = 1; d <= len; d++) {
      const a = Date.UTC(y, m - 1, d) - 9 * 36e5, b = a + DAY;          // 한국 시간 0시 ~ 다음 날 0시
      const la = lam(a), lb = lam(b), ka = Math.floor(la / 15), kb = Math.floor((lb < la ? lb + 360 : lb) / 15);
      if (kb !== ka) out.push({ day: d, name: TERMS[kb % 24] });
    }
    return out;
  }

  function finish(D, o) {
    o = o || {};
    const START = D.start;
    const g = (typeof window !== 'undefined' && window.LCGiftDerive) || null;
    const tz = o.tz || (D.dayOne && D.dayOne.tz) || null;
    const lat = num(D.dayOne && D.dayOne.lat, 37.5665), lng = num(D.dayOne && D.dayOne.lng, 126.978);
    const custom = !!D.custom;
    const iso = `${START.getFullYear()}-${pad(START.getMonth() + 1)}-${pad(START.getDate())}`, hm = `${pad(START.getHours())}:${pad(START.getMinutes())}`;
    const START_INSTANT = D.startInstant || (g && tz ? g.zonedToInstant(iso, hm, tz) : new Date(+START));
    D.startInstant = START_INSTANT;
    if (D.dayOne && tz) D.dayOne.tz = tz;
    // 지금 이 순간, 그 도시의 벽시계
    const wall = (now) => { if (!g || !tz) return new Date(+now); const w = g.wallClock(now, tz); return new Date(w.y, w.m - 1, w.d, w.h, w.mi, w.s); };

    // 한국식: 시작일 = 1일. N일 = 시작일 + (N-1)일, N주년 = 같은 월·일 N년 뒤
    const markDate = (m) => m.years
      ? new Date(START.getFullYear() + m.years, START.getMonth(), START.getDate(), 12)
      : new Date(START.getFullYear(), START.getMonth(), START.getDate() + m.days - 1, 12);
    const dayNumber = (dt) => Math.round((midnight(dt) - midnight(START)) / DAY) + 1;   // 그날이 "몇 일째"인지

    const moonInfo = (instant) => {
      if (g) {
        const m = g.moonPhase(instant, lat), k = m.index;
        return { age: m.age, name: MOON_SHORT[k], longName: MOON_NAMES[k], illumination: m.illumination, waxing: m.waxing,
          fraction: m.fraction, p: m.p, index: k, southern: m.southern, litSide: m.litSide };
      }
      const age = moonAgeLocal(instant), illum = (1 - Math.cos(2 * Math.PI * age / SYN)) / 2, k = Math.round(age / SYN * 8) % 8;
      const waxing = age < SYN / 2, southern = lat < 0;
      return { age: +age.toFixed(2), name: MOON_SHORT[k], longName: MOON_NAMES[k], illumination: Math.round(illum * 100), waxing,
        fraction: illum, p: age / SYN, index: k, southern, litSide: waxing !== southern ? 'right' : 'left' };
    };
    // 기상학적 계절 (북반구: 봄 3~5월, 여름 6~8월, 가을 9~11월, 겨울 12~2월). 남반구는 반대
    const seasonInfo = (dt) => {
      const southern = lat < 0;
      const y = dt.getFullYear(), m = dt.getMonth();
      const q = m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3;           // 0 겨울(12~2) 1 봄 2 여름 3 가을 (북반구 기준 달 묶음)
      const fromMonth = [11, 2, 5, 8][q], fromYear = q === 0 && m < 2 ? y - 1 : y;
      const from = new Date(fromYear, fromMonth, 1), to = new Date(fromYear, fromMonth + 3, 1);
      const s = SEASONS[southern ? (q + 2) % 4 : q];
      return { name: s.name, key: s.key, day: Math.floor((midnight(dt) - from) / DAY) + 1, hemisphere: southern ? '남반구' : '북반구', from, to };
    };
    const special = SPECIAL[`${START.getMonth() + 1}-${START.getDate()}`] || '';

    function nextMilestone(m, now) {
      if (!m) return null;
      const dt = m.date, iso2 = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
      const at = g && tz ? g.zonedToInstant(iso2, '00:00', tz) : new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const ms = Math.max(0, at - now);
      return { kind: 'ko', label: m.label, days: m.days, years: m.years, at, ms, daysLeft: Math.ceil(ms / DAY),
        countdown: { d: Math.floor(ms / DAY), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 } };
    }

    function derive(now = new Date()) {
      const nowW = wall(now);
      const ms = Math.max(0, now - START_INSTANT);
      const days = Math.floor(ms / DAY), hours = Math.floor(ms / 36e5), minutes = Math.floor(ms / 6e4), seconds = Math.floor(ms / 1e3);
      const t = diffYMD(START, nowW);
      const dDay = Math.max(1, dayNumber(nowW));          // 오늘은 D+? (1일부터 센 날 수)
      // 주말 = 함께 보낸 토요일 수 (벽시계 기준)
      const firstSat = new Date(START); firstSat.setHours(12, 0, 0, 0); firstSat.setDate(firstSat.getDate() + ((6 - firstSat.getDay() + 7) % 7));
      const weekends = nowW < firstSat ? 0 : Math.floor((nowW - firstSat) / (7 * DAY)) + 1;
      // 1일 이후 보름달 수
      let moons;
      if (g) moons = g.phasesBetween(START_INSTANT, now, 'full').length;
      else {
        const toFull = ((SYN / 2 - moonAgeLocal(START_INSTANT)) + SYN) % SYN, firstFull = START_INSTANT.getTime() + toFull * DAY;
        moons = now.getTime() < firstFull ? 0 : Math.floor((now.getTime() - firstFull) / (SYN * DAY)) + 1;
      }
      let next = new Date(START); next.setFullYear(nowW.getFullYear()); if (next <= nowW) next.setFullYear(nowW.getFullYear() + 1);
      const nextYears = next.getFullYear() - START.getFullYear();
      const places = D.places || [];
      const route = places.slice(1).reduce((s, p, i) => s + km(places[i], p), 0);
      const years = ms / (365.2422 * DAY);
      // 기념일 (100일 단위 + 주년), 날짜순
      const today = midnight(nowW);
      const dayMarks = (D.anniversaries || []).map(a => {
        const date = markDate(a), n = dayNumber(date);
        return { ...a, date, dayNumber: n, reached: midnight(date) <= today, isToday: +midnight(date) === +today,
          daysLeft: Math.max(0, Math.round((midnight(date) - today) / DAY)), line: a.line || D.lineDefault };
      }).sort((x, y) => x.date - y.date);
      const marksReached = dayMarks.filter(m => m.reached);
      const nextMark = dayMarks.find(m => !m.reached) || null;
      const lastMark = marksReached[marksReached.length - 1] || null;
      // 다음 100일 단위 (예: 오늘 D+1363 -> 1400일)
      const next100 = Math.floor(dDay / 100) * 100 + 100;
      const next100Date = markDate({ days: next100 });
      // "커플 100쌍 중": 각 시점까지 함께인 커플 수 (유지 곡선)
      const keep = (yy) => Math.max(6, Math.round(100 * Math.exp(-0.62 * Math.pow(yy, 0.75))));
      const steps = custom
        ? [{ label: '1일', left: 100 }].concat([[0.5, '6개월'], [1, '1년'], [2, '2년'], [3, '3년']].filter((x) => years >= x[0]).map((x) => ({ label: x[1], left: keep(x[0]) })))
          .concat([{ label: '오늘', left: keep(years) }])
        : [{ label: '1일', left: 100 }, { label: '6개월', left: keep(0.5) }, { label: '1년', left: keep(1) }, { label: '2년', left: keep(2) }]
          .concat(t.y >= 3 ? [{ label: '3년', left: keep(3) }] : []).concat([{ label: '오늘', left: keep(years) }]);
      const ann = dayMarks.filter(m => m.years && m.reached).pop() || null;
      const nextAnn = dayMarks.find(m => m.years && !m.reached) || null;
      const parts = [[t.y, '년'], [t.m, '개월'], [t.d, '일']];
      const together = custom
        ? (parts.filter((x) => x[0] > 0).map((x) => nf(x[0]) + x[1]).join(' ') || '오늘부터 1일')
        : `${nf(t.y)}년 ${nf(t.m)}개월 ${nf(t.d)}일`;
      const bpm = (D.heart && D.heart.bpm) || 72;
      return {
        now, nowWall: nowW, ms, days, hours, minutes, seconds, dDay,
        weeks: Math.floor(days / 7), weekends,
        months: t.y * 12 + t.m, years: t.y, ymd: t,
        together,
        moons, seasons: Math.floor(days / 91.3106),
        laps: +years.toFixed(2),                                  // 태양을 돈 횟수
        kmSpace: Math.round(days * 2572992),                      // 1일 이후 지구가 공전 궤도에서 달린 km
        heartbeats: minutes * bpm,                                // 각자의 심장이 뛴 횟수 (72 bpm)
        heartbeatsMi: Math.round(minutes * bpm / 1e6),            // 백만 단위
        heartbeatsEok: +(minutes * bpm / 1e8).toFixed(1),         // 억 단위 (한국식)
        songPlays: Math.round(days * 0.87),                       // "우리의 노래"를 들은 횟수 (거의 매일)
        routeKm: Math.round(route),
        percentile: { steps, top: steps[steps.length - 1].left },
        dayOne: {
          weekday: DAYS[START.getDay()],                          // 화요일
          weekdayShort: DAYS1[START.getDay()],                    // 화
          weekdayIndex: START.getDay(),
          dayOfYear: Math.floor((START - new Date(START.getFullYear(), 0, 0)) / DAY),
          moon: moonInfo(START_INSTANT),
          season: seasonInfo(START),                              // 봄, 14번째 날
          label: fmt.long(START),
          special,                                                // '화이트데이' 또는 ''
          hasTime: D.dayOne ? D.dayOne.time !== '' : true,
          lunar: lunar(START),                                    // { month, day, leap, label: '음력 2월 23일' }
        },
        today: { moon: moonInfo(now), season: seasonInfo(nowW) },
        dayMarks, marksReached, nextMark, lastMark, next100, next100Date,
        next100Left: Math.max(0, Math.round((midnight(next100Date) - today) / DAY)),
        anniversary: { current: ann, next: nextAnn, nextDate: next, nextYears, daysLeft: Math.ceil((next - nowW) / DAY) },
        milestones: (D.milestones || []).map(m => { const date = markDate(m); return { ...m, date, reached: midnight(date) <= today }; }),
        milestonesReached: (D.milestones || []).filter(m => midnight(markDate(m)) <= today).length,
        nextMilestone: nextMilestone(nextMark, now),             // 다음 기념일 (카운트다운용: at = 그날 0시의 실제 순간)
        starMap: g ? g.starMap(START_INSTANT, lat, lng) : null,   // 1일 그 순간 그 도시의 실제 하늘 (lst, zenith, sun, moon)
        calendar: calendarMonth(START.getFullYear(), START.getMonth() + 1, START.getDate()),
        tz: tz || '',
      };
    }

    D.derive = derive;
    D.refresh = (now) => { D.n = derive(now || new Date()); return D; };
    D.ymd = ymd;
    D.lunar = lunar;                // 양력 Date → 음력 { month, day, leap, label }
    D.holidays = holidays;          // (연, 월 1..12) → [{ day, name }] 공휴일
    D.solarTerms = solarTerms;      // (연, 월 1..12) → [{ day, name }] 24절기
    D.markDate = markDate;
    D.dayNumber = dayNumber;
    D.refresh(o.now);
    return D;
  }

  // 예시 (손으로 쓴 하린 & 도윤): 서울 시간
  D.custom = false;
  D.startInstant = null;
  D.dayOne.tz = 'Asia/Seoul';
  D.enabled = { timeline: true, quiz: true, secrets: true, places: true, wheel: true, christmas: true, board: true, club: true, credits: true };
  finish(D, { tz: 'Asia/Seoul' });
  window.LCKoStories = { finish, lunar, holidays, solarTerms, fmt, ymd, calendarMonth, MONTHS, MON3, DAYS, DAYS1, MOON_NAMES, MOON_SHORT, SPECIAL, ROOT };
  // 구매자 선물이 이미 설치되어 있으면 (어댑터가 먼저 실행된 경우) 덮어쓰지 않는다
  if (!(window.LCStoriesData && window.LCStoriesData.custom)) window.LCStoriesData = D;
})();
