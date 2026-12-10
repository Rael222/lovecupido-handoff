/* Love Cupido · Retrospectiva em stories · conteúdo do casal — edição japonesa (ゆい & はると, 東京)
   Um único lugar para tudo o que as 36 telas mostram. As telas recebem este objeto como `d`
   (html(d) e ctx.d); os números derivados da data de início ficam em `d.n` e são recalculados
   pelo player a cada abertura (LCStoriesData.refresh()).
   Fonte: o que já existe no presente (js/presente.js, js/retro.js, presente/bia-e-leo.html);
   o resto foi escrito para combinar com essa história. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;                 // raiz do site (js/stories/data.js -> /)
  const img = (n) => ROOT + 'assets/img/' + n;
  const retro = (n) => ROOT + 'assets/retro/' + n;
  const book = (n) => ROOT + 'assets/livro/' + n;

  // mesma data e hora de js/presente.js (horário local): 2023年3月14日（火）21時30分 — ホワイトデーの夜
  const START = new Date(2023, 2, 14, 21, 30);

  const MESES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const MES3 = MESES;                                              // (era a sigla do mês; em japonês o próprio "3月")
  const MES_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];  // só para detalhes gráficos (carimbos)
  const WAFU = ['睦月', '如月', '弥生', '卯月', '皐月', '水無月', '文月', '葉月', '長月', '神無月', '霜月', '師走'];   // 和風月名
  const DIAS = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  const DIA1 = ['日', '月', '火', '水', '木', '金', '土'];
  const nf = (n, dig = 0) => Number(n).toLocaleString('ja-JP', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmt = {
    nf,
    pad,
    long: (dt) => `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`,                 // 2023年3月14日
    dm: (dt) => `${dt.getMonth() + 1}月${dt.getDate()}日`,                                         // 3月14日
    short: (dt) => `${String(dt.getFullYear()).slice(2)}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`, // 23.03.14
    full: (dt) => `${dt.getFullYear()}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`,            // 2023.03.14
    mon: (dt) => MES3[dt.getMonth()],                                                              // 3月
    monEn: (dt) => MES_EN[dt.getMonth()],                                                          // MAR (só decoração)
    month: (dt) => MESES[dt.getMonth()],                                                           // 3月
    wafu: (dt) => WAFU[dt.getMonth()],                                                             // 弥生
    weekday: (dt) => DIAS[dt.getDay()],                                                            // 火曜日
    wd: (dt) => DIA1[dt.getDay()],                                                                 // 火
    longWd: (dt) => `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日（${DIA1[dt.getDay()]}）`, // 2023年3月14日（火）
    time: (dt) => `${dt.getHours()}時${pad(dt.getMinutes())}分`,                                   // 21時30分
    // Japanese counters: plural(3, '年') -> "3年"; the third argument is ignored (kept for old call sites)
    plural: (n, unit, unit2) => `${nf(n)}${unit}`,
    kanji: (n) => (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : String(n)),               // 3 -> 三
  };

  const D = {
    brand: 'Love Cupido',
    year: 2026,
    title: 'ふたりの2026',
    titleLong: '2026年 ふたりのふりかえり',

    couple: {
      a: 'ゆい', b: 'はると', full: ['結衣', '陽翔'], kanji: ['結', '陽'],
      names: 'ゆい & はると', initials: ['Y', 'H'],
      from: 'ゆい', to: 'はると',                 // ゆいから、はるとへの贈りもの
      city: '東京',
      cover: img('casal.jpg'),
      tagline: 'ふたりの物語を、時間と場所と思い出で。',
    },

    start: START,
    startLabel: fmt.long(START),                  // 2023年3月14日
    dayOne: {
      date: START,
      time: '21時30分',
      place: '東京・下北沢',
      venue: '下北沢の小さなバー、ミカの誕生日会',
      lat: 35.6613, lng: 139.6680, tz: 9,          // 下北沢 (UTC+9)
      // the real instant of 21:30 in Tokyo, whatever the visitor's time zone (use this for sky / moon / sun maths)
      instant: new Date(Date.UTC(START.getFullYear(), START.getMonth(), START.getDate(), START.getHours() - 9, START.getMinutes())),
      line: 'なんでもない誕生日会。ぎこちない「こんばんは」。そこから、すべてが動きだした。',
      detail: 'あなたがわたしのスニーカーにレモンサワーをこぼして、5回くらい「ごめんね」って言ったよね。',
    },

    // a música do presente (mesma do player do presente)
    song: {
      title: 'ふたりの歌',
      artist: 'オルゴール · Love Cupido',
      playlist: '毎日、あなたを選ぶ',
      length: '3:02', seconds: 182,
      line: '再生中 · ふたりのためだけに',
    },

    photos: {
      casal: { src: img('casal.jpg'), alt: '寄りそうゆいとはると' },
      selfie: { src: img('selfie.jpg'), alt: 'ゆいとはるとの自撮り' },
      festa: { src: img('festa.jpg'), alt: 'ミカの誕生日会' },
      cafe: { src: img('cafe.jpg'), alt: 'はじめてのカフェ' },
      praia: { src: img('praia.jpg'), alt: '由比ヶ浜の日曜日' },
      cozinha: { src: img('cozinha.jpg'), alt: 'キッチンでの晩ごはん' },
      viagem: { src: img('viagem.jpg'), alt: '旅の途中' },
      show: { src: img('show.jpg'), alt: 'ライブ会場で' },
      sofa: { src: img('sofa.jpg'), alt: 'ソファでのんびりする日曜日' },
      cartao: { src: img('cartao.jpg'), alt: '手書きのカード' },
    },
    art: {                                        // texturas próprias já usadas na retrospectiva antiga
      vinyl: retro('vinyl.webp'), heart: retro('heart.webp'), hearts: retro('hearts.jpg'),
      holo: retro('holo.jpg'), paper: retro('paper.jpg'), sky: retro('sky.jpg'),
      lanterns: book('lanternas.jpg'), road: book('estrada.jpg'), moon: book('lua.jpg'), skyBook: book('ceu.jpg'),
    },

    // 第二章 · 写真 (6 fotos, mesma ordem)
    gallery: [
      { key: 'festa', title: 'ミカの誕生日会', caption: 'ここからすべてが始まった。まだ、ふたりとも知らずに', date: '2023-03-14' },
      { key: 'cafe', title: 'はじめてのカフェ', caption: '「ちょっとだけ」のはずが、気づけば夕方', date: '2023-03-18' },
      { key: 'praia', title: '由比ヶ浜の日曜日', caption: '潮風と、わたしの麦わら帽子に笑うあなた', date: '2023-04-09' },
      { key: 'show', title: 'あのライブ', caption: 'ふたりして歌詞をまちがえて、それでも最高だった', date: '2024-11-09' },
      { key: 'viagem', title: 'はじめてのふたり旅', caption: 'ふたりきりの、はじめての京都', date: '2024-07-20' },
      { key: 'sofa', title: 'ソファの日曜日', caption: '世界でいちばん好きな場所', date: '2025-02-02' },
    ],

    // 第一章 · ふたりの道のり (linha do tempo)
    timeline: [
      { date: '2023-03-14', title: 'はじめての「こんばんは」', text: 'ミカの誕生日会で。スニーカーにレモンサワー、そして5回の「ごめんね」。', photo: 'festa' },
      { date: '2023-03-18', title: 'はじめてのカフェ', text: '「ちょっとだけ」のはずが、閉店まで話しこんだ。', photo: 'cafe' },
      { date: '2023-04-09', title: 'はじめての海', text: '鎌倉・由比ヶ浜。日焼け止めを忘れて、わたしの帽子にずっと笑ってた。', photo: 'praia' },
      { date: '2023-06-12', title: '告白', text: 'ピザを食べている途中、指輪も計画もなく「付き合ってください」。', photo: 'cozinha' },
      { date: '2024-07-20', title: 'はじめてのふたり旅', text: '京都で三日間。祇園祭の人波と、帰りの新幹線でふたりとも爆睡。', photo: 'viagem' },
      { date: '2024-11-09', title: 'あのライブ', text: '大阪で、歌詞をまちがえて全力で歌った。最高の夜。', photo: 'show' },
      { date: '2025-12-31', title: '富士山の見える年越し', text: '河口湖で年越しそばをすすって、ふたりで初日の出を待った。', photo: 'selfie' },
      { date: '2026-03-14', title: '三年目', text: 'いまでも、ピザの最後のひと切れを取り合ってる。', photo: 'casal' },
    ],

    // 第五章 · ふたりの場所 (mapa). lat/lng em graus decimais
    places: [
      { name: '東京', uf: '東京都', spot: '下北沢', date: '2023-03-14', lat: 35.6613, lng: 139.6680, title: 'すべてが始まった場所', note: 'ミカの誕生日会。なんでもない火曜日の夜。', photo: 'festa' },
      { name: '鎌倉', uf: '神奈川県', spot: '由比ヶ浜', date: '2023-04-09', lat: 35.3087, lng: 139.5410, title: 'はじめて、ふたりで海へ', note: '一日じゅう潮風と、ひどい麦わら帽子。', photo: 'praia' },
      { name: '京都', uf: '京都府', spot: '祇園', date: '2024-07-20', lat: 35.0037, lng: 135.7788, title: 'はじめてのふたり旅', note: '祇園祭の提灯、鴨川の夕暮れ、それから冷たいかき氷。', photo: 'viagem' },
      { name: '大阪', uf: '大阪府', spot: '京セラドーム', date: '2024-11-09', lat: 34.6694, lng: 135.4761, title: 'あのライブ', note: '次の日は声がガラガラ。でも一曲残らず、来てよかった。', photo: 'show' },
      { name: '河口湖', uf: '山梨県', spot: '富士山のふもと', date: '2025-12-31', lat: 35.5170, lng: 138.7518, title: 'ふたりの年越し', note: '初日の出に、願いはひとつ。「来年も、ふたりで」。', photo: 'selfie' },
    ],

    // 画面01 · クイズ「すべてが始まった日は？」 (a certa é a primeira, como na referência)
    quiz: {
      kicker: 'ちょっとクイズ',
      question: 'すべてが始まった日は？',
      options: [
        { label: '2023年3月14日', day: 14, month: '3月', year: 2023, weekday: '火曜日', right: true },
        { label: '2023年4月14日', day: 14, month: '4月', year: 2023, weekday: '金曜日' },
        { label: '2023年3月3日', day: 3, month: '3月', year: 2023, weekday: '金曜日' },
      ],
      hint: '正しいチケットをタップしてね',
      right: '正解！なんでもない火曜日が、ふたりの記念日になった。',
      wrong: 'おしい…もう一回！',
    },

    // 第三章 · ふたりだけのこと (3 segredos)
    secrets: [
      { front: 'あなたの好きなところ…', text: '車の中で、どの歌も自信たっぷりにまちがえて歌うところ。' },
      { front: 'ふたりのお決まり…', text: 'ピザを頼んで、映画を40分かけて選んで、最初の10分で寝ちゃうこと。' },
      { front: 'ずっと忘れないのは…', text: 'カフェに行こうって言ったときの、あなたの笑顔。' },
    ],

    // 第六章 · ひみつの言葉 (s20/s21 trazem o texto completo no próprio COPY; estes campos ficam alinhados com eles)
    secretWord: {
      word: 'LEMON', display: 'レモン', rows: 6,
      hint: 'わたしのスニーカーにこぼれたのは？',
      win: '大正解！はじまりの日の、あのレモンサワー。',
      lose: '答えは「LEMON（レモン）」。はじまりの日に、わたしのスニーカーにこぼれたあれ。',
    },

    // 第七章 · 運だめし「今日はどこへ行く？」
    wheel: {
      question: '今日はどこへ行く？',
      hint: 'タップして、運だめし',
      options: [
        { label: '海', line: 'レジャーシートとラムネ。日なたでうとうとするあなた。' },
        { label: '映画', line: 'キャラメルポップコーン。そしてまたラストで泣くあなた。' },
        { label: '寿司', line: 'いつも食べすぎちゃう、あの回転寿司。' },
        { label: 'おうち', line: 'こたつと配信ドラマ。スマホはおやすみモード。' },
        { label: 'ライブ', line: 'チケットを握りしめて、まちがえて歌う準備は万端。' },
        { label: 'ラーメン', line: '替え玉はいつも、ふたりで半分こ。' },
      ],
    },

    // 第八章 · 贈りものの木 (no Japão, a noite de Natal é a noite dos casais)
    christmas: {
      greeting: 'メリークリスマス、大好きなあなたへ',
      tag: { to: 'はると', from: 'ゆい' },
      gifts: [
        { label: '一年分の、休日の朝ごはん', note: '日曜日の朝、焼きたてのパンといっしょに' },
        { label: '行き先ないしょの旅', note: '荷物は少なめに。言えるのはそれだけ' },
        { label: 'ふたりの、もう一年', note: 'これだけは、どんな箱にも入らない' },
      ],
    },

    // 画面31 · これからの行き先 (quadro de partidas)
    board: {
      title: 'これからの行き先',
      header: '出発',
      time: '21:30',
      rows: [
        { n: '01', dest: 'いっしょに暮らす', when: '2027', gate: 'A1', status: '決定', note: '小さくて、ちょっと散らかってて、ふたりの写真だらけの部屋。' },
        { n: '02', dest: 'オーロラを見る', when: '2028', gate: 'B3', status: '搭乗中', note: 'アイスランドで、手をつないで、凍えながら。' },
        { n: '03', dest: '猫をむかえる', when: 'まもなく', gate: 'C2', status: '定刻', note: '名前は「おもち」。これは決定事項です。' },
      ],
    },

    // 画面32 · 手紙 (mesmo texto da "メッセージ" do presente)
    letter: {
      from: 'ゆい', to: 'はると',
      lines: ['はるとへ。きれいな言葉は書けないけれど、', 'この気持ちだけは、ちゃんとわかってる。', 'あなたは、なんでもない毎日を', 'いちばん好きな毎日に変えてくれた。',
        'コーヒーも、笑い声も、', '何もしない日曜日も、ぜんぶありがとう。', 'わたしが見てないと思ってるときの', 'あなたのまなざしが、大好き。',
        '今日も、明日も、', 'これから先のどの日も、あなたを選ぶよ。', 'ありったけの愛をこめて', 'ゆい'],
      sign: 'だいすきだよ、はると',
    },

    // 画面29 · 倶楽部 (mesma carteirinha do presente)
    club: { name: '離れられないふたり倶楽部', since: '2023.03.14', number: 'No. YH-230314', category: '一心同体', validity: '無期限',
      line: '千日以上、おたがいを選びつづけてきた。この会員証に、有効期限はありません。' },

    // 画面30 · ふたりの御朱印帳 (marcos)
    milestones: [
      { days: 30, big: '1', label: 'はじめての1か月' }, { days: 100, big: '100', label: '100日' }, { days: 365, big: '1', label: '1周年' },
      { days: 500, big: '500', label: '500日' }, { days: 730, big: '2', label: '2周年' }, { days: 1000, big: '千', label: '1000日' },
      { days: 1095, big: '3', label: '3周年' }, { days: 1826, big: '5', label: '5周年' }, { days: 3652, big: '10', label: '10周年' },
    ],

    // 画面28 · 結婚記念日の名前 (como "bodas": 紙婚式, 綿婚式…)
    anniversaries: [
      { years: 1, name: '紙婚式', kanji: '紙', line: 'まだ真っ白。これから、ふたりで書いていく。' },
      { years: 2, name: '綿婚式', kanji: '綿', line: 'やわらかくて、心地よくて、ふたりにちょうどいい。' },
      { years: 3, name: '革婚式', kanji: '革', line: 'しなやかで丈夫。時間がたつほど、味が出る。ふたりみたいに。' },
      { years: 4, name: '花婚式', kanji: '花', line: 'ふたりで蒔いた種が、花をひらきはじめる。' },
      { years: 5, name: '木婚式', kanji: '木', line: '根はしっかり。もう、ちょっとやそっとじゃ揺るがない。' },
      { years: 6, name: '鉄婚式', kanji: '鉄', line: 'つらい日も、かたく結ばれたまま。' },
      { years: 7, name: '銅婚式', kanji: '銅', line: '寒い日も、ふたりならあたたかい。' },
      { years: 10, name: '錫婚式', kanji: '錫', line: 'ふたりの十年。やわらかく、光りつづける。' },
    ],

    heart: { bpm: 72, line: 'ふたりの鼓動、いま' },
    cosmos: { line: 'そして、このすべては天の川のかたすみで起きたこと。', arm: 'オリオン腕' },

    // 画面33 · エンドロール
    credits: [
      ['制作', 'ゆい'],
      ['主演', 'はると'],
      ['脚本', '三年分の、ほんとうの毎日'],
      ['音楽', 'ふたりの歌'],
      ['ロケ地', '下北沢・鎌倉・京都・大阪・河口湖'],
      ['衣装', '彼のものだった、グレーのパーカー'],
      ['特殊効果', '朝いちばんの、彼女の笑顔'],
      ['協力', '誕生日会をひらいてくれたミカ'],
      ['Love Cupido', '提供'],
    ],
    outro: { title: '上映中', from: 'ゆいから、はるとへ', next: '次回上映' },

    yearCard: { title: '2026年のカード', line: 'ふたりの一年を、一枚に。' },
    summary: { title: 'ストーリーズでシェア', share: 'ふたりの2026 · ゆい & はると', link: 'lovecupido.com', again: 'もう一度見る', save: 'ポスターを保存', copy: 'リンクをコピー' },

    fmt,
    n: null,                                       // números derivados (preenchidos em refresh())
  };

  /* ---------------- números derivados da data de início ---------------- */
  const DAY = 864e5, SYN = 29.530588853;
  const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);           // lua nova de referência
  const moonAge = (dt) => { let a = ((dt.getTime() - NEW_MOON_REF) / DAY) % SYN; if (a < 0) a += SYN; return a; };
  const MOON_NAMES = ['新月', '三日月', '上弦の月', '十三夜', '満月', '寝待月', '下弦の月', '有明月'];   // nomes tradicionais japoneses
  const MOON_KANA = ['しんげつ', 'みかづき', 'じょうげんのつき', 'じゅうさんや', 'まんげつ', 'ねまちづき', 'かげんのつき', 'ありあけづき'];
  const moonInfo = (dt) => {
    const age = moonAge(dt);
    const illum = (1 - Math.cos(2 * Math.PI * age / SYN)) / 2;
    const k = Math.round(age / SYN * 8) % 8;
    return { age: +age.toFixed(2), name: MOON_NAMES[k], kana: MOON_KANA[k], illumination: Math.round(illum * 100), waxing: age < SYN / 2 };
  };
  // 季節 do Japão (hemisfério norte; estações meteorológicas: 春 = março-maio…) + 二十四節気 (24 termos solares)
  const SEKKI = [[1, 5, '小寒', 'しょうかん'], [1, 20, '大寒', 'だいかん'], [2, 4, '立春', 'りっしゅん'], [2, 19, '雨水', 'うすい'], [3, 5, '啓蟄', 'けいちつ'],
    [3, 20, '春分', 'しゅんぶん'], [4, 4, '清明', 'せいめい'], [4, 20, '穀雨', 'こくう'], [5, 5, '立夏', 'りっか'], [5, 21, '小満', 'しょうまん'], [6, 5, '芒種', 'ぼうしゅ'],
    [6, 21, '夏至', 'げし'], [7, 7, '小暑', 'しょうしょ'], [7, 22, '大暑', 'たいしょ'], [8, 7, '立秋', 'りっしゅう'], [8, 23, '処暑', 'しょしょ'], [9, 7, '白露', 'はくろ'],
    [9, 23, '秋分', 'しゅうぶん'], [10, 8, '寒露', 'かんろ'], [10, 23, '霜降', 'そうこう'], [11, 7, '立冬', 'りっとう'], [11, 22, '小雪', 'しょうせつ'], [12, 7, '大雪', 'たいせつ'], [12, 22, '冬至', 'とうじ']];
  const sekkiInfo = (dt) => {
    const md = (dt.getMonth() + 1) * 100 + dt.getDate();
    let cur = SEKKI[SEKKI.length - 1];
    SEKKI.forEach((x) => { if (md >= x[0] * 100 + x[1]) cur = x; });
    return { name: cur[2], kana: cur[3] };
  };
  const seasonInfo = (dt) => {
    const y = dt.getFullYear(), at = (m, d, yy = y) => new Date(yy, m, d);
    const marks = [
      { name: '冬', kana: 'ふゆ', from: at(11, 1, y - 1), to: at(2, 1) },
      { name: '春', kana: 'はる', from: at(2, 1), to: at(5, 1) },
      { name: '夏', kana: 'なつ', from: at(5, 1), to: at(8, 1) },
      { name: '秋', kana: 'あき', from: at(8, 1), to: at(11, 1) },
      { name: '冬', kana: 'ふゆ', from: at(11, 1), to: at(2, 1, y + 1) },
    ];
    const s = marks.find(m => dt >= m.from && dt < m.to) || marks[0];
    return { name: s.name, kana: s.kana, day: Math.floor((dt - s.from) / DAY) + 1, hemisphere: '北', sekki: sekkiInfo(dt) };
  };
  const rad = (x) => x * Math.PI / 180;
  const km = (a, b) => { const R = 6371, dl = rad(b.lat - a.lat), dg = rad(b.lng - a.lng);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const diffYMD = (a, b) => {
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (b.getHours() * 60 + b.getMinutes() < a.getHours() * 60 + a.getMinutes()) d--;
    if (d < 0) { d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); m--; }
    if (m < 0) { m += 12; y--; }
    return { y, m, d };
  };

  function derive(now = new Date()) {
    const ms = Math.max(0, now - START);
    const days = Math.floor(ms / DAY), hours = Math.floor(ms / 36e5), minutes = Math.floor(ms / 6e4), seconds = Math.floor(ms / 1e3);
    const t = diffYMD(START, now);
    // fins de semana = sábados vividos juntos
    const firstSat = new Date(START); firstSat.setHours(12, 0, 0, 0); firstSat.setDate(firstSat.getDate() + ((6 - firstSat.getDay() + 7) % 7));
    const weekends = now < firstSat ? 0 : Math.floor((now - firstSat) / (7 * DAY)) + 1;
    // luas cheias desde o dia 1
    const toFull = ((SYN / 2 - moonAge(START)) + SYN) % SYN;
    const firstFull = START.getTime() + toFull * DAY;
    const moons = now.getTime() < firstFull ? 0 : Math.floor((now.getTime() - firstFull) / (SYN * DAY)) + 1;
    let next = new Date(START); next.setFullYear(now.getFullYear()); if (next <= now) next.setFullYear(now.getFullYear() + 1);
    const nextYears = next.getFullYear() - START.getFullYear();
    const route = D.places.slice(1).reduce((s, p, i) => s + km(D.places[i], p), 0);
    const ann = D.anniversaries.filter(a => a.years <= t.y).pop() || null;
    const nextAnn = D.anniversaries.find(a => a.years > t.y) || null;
    const years = ms / (365.2422 * DAY);
    // "entre 100 casais": quantos ainda estariam juntos em cada marco (curva de permanência)
    const keep = (yy) => Math.max(6, Math.round(100 * Math.exp(-0.62 * Math.pow(yy, 0.75))));
    const steps = [{ label: '出会った日', left: 100 }, { label: '半年', left: keep(0.5) }, { label: '1年', left: keep(1) }, { label: '2年', left: keep(2) }]
      .concat(t.y >= 3 ? [{ label: '3年', left: keep(3) }] : []).concat([{ label: '今日', left: keep(years) }]);
    return {
      now, ms, days, hours, minutes, seconds,
      weeks: Math.floor(days / 7), weekends,
      months: t.y * 12 + t.m, years: t.y, ymd: t,
      together: `${nf(t.y)}年${nf(t.m)}か月${nf(t.d)}日`,
      moons, seasons: Math.floor(days / 91.3106),
      laps: +years.toFixed(2),                                  // voltas ao redor do Sol
      kmSpace: Math.round(days * 2572992),                      // km que a Terra andou na órbita desde o dia 1
      heartbeats: minutes * D.heart.bpm,                        // batidas de cada coração (72 bpm)
      heartbeatsMi: Math.round(minutes * D.heart.bpm / 1e6),
      songPlays: Math.round(days * 0.87),                       // vezes que "a nossa música" tocou (uma quase todo dia)
      routeKm: Math.round(route),
      percentile: { steps, top: steps[steps.length - 1].left },
      dayOne: {
        weekday: DIAS[START.getDay()],                          // 火曜日
        weekdayShort: DIA1[START.getDay()],                     // 火
        dayOfYear: Math.floor((START - new Date(START.getFullYear(), 0, 0)) / DAY),
        moon: moonInfo(START),                                  // 下弦の月, ~52%
        season: seasonInfo(START),                              // 春, 14日目 · 啓蟄
        label: fmt.long(START),
      },
      today: { moon: moonInfo(now), season: seasonInfo(now) },
      anniversary: { current: ann, next: nextAnn, nextDate: next, nextYears, daysLeft: Math.ceil((next - now) / DAY) },
      milestones: D.milestones.map(m => ({ ...m, date: new Date(START.getTime() + m.days * DAY), reached: days >= m.days })),
      milestonesReached: D.milestones.filter(m => days >= m.days).length,
    };
  }

  D.derive = derive;
  D.refresh = (now) => { D.n = derive(now || new Date()); return D; };
  D.ymd = ymd;
  D.refresh();
  window.LCStoriesData = D;
})();
