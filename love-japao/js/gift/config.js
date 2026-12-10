/* Love Cupido · gift builder · modelo de configuração do presente — edição japonesa
   Um único JSON descreve o presente que o cliente monta em criar.html. A retrospectiva em stories
   (presente/bia-e-leo.html) lê este JSON via js/gift/adapter.js, que monta o mesmo objeto `d` de js/stories/data.js.

   Regras do modelo (iguais às da versão em português — as CHAVES não mudam; só textos, padrões e listas)
   - Só guarda o que o cliente digitou/escolheu e os textos sugeridos que ele pode editar.
     Tudo o que dá para calcular (contadores, lua, estação, 二十四節気, 結婚記念日…) fica em js/gift/derive.js.
   - Textos sugeridos podem ter marcadores: {de} (quem dá), {para} (quem recebe), {cidade} (cidade do dia 1),
     {nele} / {dele} (em japonês: o nome de quem recebe). O adaptador troca os marcadores na hora de montar o presente.
   - Fotos: só referências. As imagens do cliente ficam no IndexedDB (js/gift/store.js), as do exemplo são URLs do site.
   - demo() devolve o casal de exemplo (ゆい & はると, 東京) com os mesmos valores de js/stories/data.js.
   - Chaves novas (opcionais, só nesta edição): couple.fromSeal / couple.toSeal (印鑑の文字, 1–2 caracteres),
     start.spot (bairro/lugar do dia 1, ex. 下北沢), secretWord.reading (leitura em kana, opcional).

   Uso: window.LCGiftConfig (navegador) ou require('./config.js') (Node). */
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

  /* ------------------------------------------------------------------ produtos */
  const PRODUCTS = {
    retro: { id: 'retro', label: 'ふりかえり', sub: 'ストーリーズで一枚ずつめくる、ふたりの映画', photoMin: 1, photoMax: 10, photoRec: 10, letterMax: 800 },
    livro: { id: 'livro', label: 'イラストの絵本', sub: 'ページをめくって楽しむ、ふたりの絵本', photoMin: 1, photoMax: 23, photoRec: 12, letterMax: 450 },
    both: { id: 'both', label: 'ふりかえり ＋ 絵本セット', sub: 'ふりかえりと絵本を、ひとつのリンクで', photoMin: 1, photoMax: 23, photoRec: 12, letterMax: 450 },
  };
  const productAlias = (p) => ({ filme: 'retro', retro: 'retro', retrospectiva: 'retro', stories: 'retro', furikaeri: 'retro', 'ふりかえり': 'retro',
    livro: 'livro', album: 'livro', book: 'livro', ehon: 'livro', '絵本': 'livro', both: 'both', ambos: 'both', 'os-dois': 'both', dois: 'both', set: 'both', 'セット': 'both' })[String(p || '').toLowerCase()] || null;
  const hasRetro = (cfg) => cfg.product === 'retro' || cfg.product === 'both';
  const hasLivro = (cfg) => cfg.product === 'livro' || cfg.product === 'both';

  /* ------------------------------------------------------------------ cidades (lista local de reserva, sem rede)
     O editor usa js/gift/places.js (LCGiftPlaces) quando existe; esta lista curta é o fallback.
     [nome, região/país, lat, lng, fuso IANA, país ISO, nomes alternativos para a busca (kana, romaji)].
     Fuso certo importa: a lua, o céu e o instante do dia 1 usam o fuso da cidade. */
  const TK = 'Asia/Tokyo';
  const CITIES = [
    ['東京', '東京都', 35.6812, 139.7671, TK, 'JP', 'とうきょう tokyo'], ['横浜', '神奈川県', 35.4437, 139.638, TK, 'JP', 'よこはま yokohama'],
    ['大阪', '大阪府', 34.6937, 135.5023, TK, 'JP', 'おおさか osaka'], ['京都', '京都府', 35.0116, 135.7681, TK, 'JP', 'きょうと kyoto'],
    ['名古屋', '愛知県', 35.1815, 136.9066, TK, 'JP', 'なごや nagoya'], ['札幌', '北海道', 43.0618, 141.3545, TK, 'JP', 'さっぽろ sapporo'],
    ['福岡', '福岡県', 33.5904, 130.4017, TK, 'JP', 'ふくおか fukuoka hakata 博多'], ['神戸', '兵庫県', 34.6901, 135.1955, TK, 'JP', 'こうべ kobe'],
    ['仙台', '宮城県', 38.2682, 140.8694, TK, 'JP', 'せんだい sendai'], ['広島', '広島県', 34.3853, 132.4553, TK, 'JP', 'ひろしま hiroshima'],
    ['那覇', '沖縄県', 26.2124, 127.6809, TK, 'JP', 'なは naha okinawa 沖縄'], ['金沢', '石川県', 36.5613, 136.6562, TK, 'JP', 'かなざわ kanazawa'],
    ['鎌倉', '神奈川県', 35.3192, 139.5467, TK, 'JP', 'かまくら kamakura'], ['奈良', '奈良県', 34.6851, 135.8048, TK, 'JP', 'なら nara'],
    ['長崎', '長崎県', 32.7503, 129.8777, TK, 'JP', 'ながさき nagasaki'], ['熊本', '熊本県', 32.8031, 130.7079, TK, 'JP', 'くまもと kumamoto'],
    ['鹿児島', '鹿児島県', 31.5966, 130.5571, TK, 'JP', 'かごしま kagoshima'], ['新潟', '新潟県', 37.9161, 139.0364, TK, 'JP', 'にいがた niigata'],
    ['静岡', '静岡県', 34.9756, 138.3828, TK, 'JP', 'しずおか shizuoka'], ['千葉', '千葉県', 35.6074, 140.1065, TK, 'JP', 'ちば chiba'],
    ['さいたま', '埼玉県', 35.8617, 139.6455, TK, 'JP', 'さいたま saitama'], ['函館', '北海道', 41.7687, 140.7288, TK, 'JP', 'はこだて hakodate'],
    ['河口湖', '山梨県', 35.517, 138.7518, TK, 'JP', 'かわぐちこ kawaguchiko fuji 富士山'], ['箱根', '神奈川県', 35.2324, 139.1069, TK, 'JP', 'はこね hakone'],
    ['日光', '栃木県', 36.7199, 139.6982, TK, 'JP', 'にっこう nikko'], ['軽井沢', '長野県', 36.3484, 138.597, TK, 'JP', 'かるいざわ karuizawa'],
    ['松本', '長野県', 36.238, 137.972, TK, 'JP', 'まつもと matsumoto'], ['岡山', '岡山県', 34.6551, 133.9195, TK, 'JP', 'おかやま okayama'],
    ['松山', '愛媛県', 33.8392, 132.7657, TK, 'JP', 'まつやま matsuyama'], ['高松', '香川県', 34.3428, 134.0466, TK, 'JP', 'たかまつ takamatsu'],
    ['石垣', '沖縄県', 24.3448, 124.1572, TK, 'JP', 'いしがき ishigaki'], ['宮古島', '沖縄県', 24.8055, 125.2811, TK, 'JP', 'みやこじま miyakojima'],
    ['ソウル', '韓国', 37.5665, 126.978, 'Asia/Seoul', 'KR', 'seoul 서울'], ['釜山', '韓国', 35.1796, 129.0756, 'Asia/Seoul', 'KR', 'ぷさん busan pusan 부산'],
    ['台北', '台湾', 25.033, 121.5654, 'Asia/Taipei', 'TW', 'たいぺい taipei'], ['香港', '香港', 22.3193, 114.1694, 'Asia/Hong_Kong', 'HK', 'ほんこん hongkong'],
    ['上海', '中国', 31.2304, 121.4737, 'Asia/Shanghai', 'CN', 'しゃんはい shanghai'], ['北京', '中国', 39.9042, 116.4074, 'Asia/Shanghai', 'CN', 'ぺきん beijing'],
    ['バンコク', 'タイ', 13.7563, 100.5018, 'Asia/Bangkok', 'TH', 'bangkok'], ['シンガポール', 'シンガポール', 1.3521, 103.8198, 'Asia/Singapore', 'SG', 'singapore'],
    ['ハノイ', 'ベトナム', 21.0278, 105.8342, 'Asia/Bangkok', 'VN', 'hanoi'], ['バリ島', 'インドネシア', -8.4095, 115.1889, 'Asia/Makassar', 'ID', 'bali'],
    ['ホノルル', 'アメリカ', 21.3069, -157.8583, 'Pacific/Honolulu', 'US', 'honolulu hawaii ハワイ'], ['グアム', 'グアム', 13.4443, 144.7937, 'Pacific/Guam', 'GU', 'guam'],
    ['ニューヨーク', 'アメリカ', 40.7128, -74.006, 'America/New_York', 'US', 'newyork ny'], ['ロサンゼルス', 'アメリカ', 34.0522, -118.2437, 'America/Los_Angeles', 'US', 'losangeles la'],
    ['パリ', 'フランス', 48.8566, 2.3522, 'Europe/Paris', 'FR', 'paris'], ['ロンドン', 'イギリス', 51.5074, -0.1278, 'Europe/London', 'GB', 'london'],
    ['ローマ', 'イタリア', 41.9028, 12.4964, 'Europe/Rome', 'IT', 'roma rome'], ['バルセロナ', 'スペイン', 41.3874, 2.1686, 'Europe/Madrid', 'ES', 'barcelona'],
    ['シドニー', 'オーストラリア', -33.8688, 151.2093, 'Australia/Sydney', 'AU', 'sydney'], ['メルボルン', 'オーストラリア', -37.8136, 144.9631, 'Australia/Melbourne', 'AU', 'melbourne'],
    ['オークランド', 'ニュージーランド', -36.8485, 174.7633, 'Pacific/Auckland', 'NZ', 'auckland'], ['サンパウロ', 'ブラジル', -23.5505, -46.6333, 'America/Sao_Paulo', 'BR', 'saopaulo'],
  ].map(([name, uf, lat, lng, tz, country, alt]) => ({ name, uf, lat, lng, tz, country, alt }));
  // busca sem caixa/largura e com katakana = hiragana
  const fold = (s) => String(s || '').normalize('NFKC').normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・·,，、]+/g, ' ').trim();
  const cityLabel = (c) => c ? `${c.name}${c.uf && c.uf !== c.name ? '（' + c.uf + '）' : ''}` : '';
  function searchCities(q, limit) {
    const f = fold(q).replace(/[（(].*$/, '').trim();
    if (!f) return [];
    const starts = [], has = [];
    CITIES.forEach((c) => {
      const n = fold(c.name), alts = fold(c.alt).split(' ');
      if (n.startsWith(f) || alts.some((a) => a.startsWith(f))) starts.push(c);
      else if (n.includes(f) || fold(c.uf) === f || alts.some((a) => a.includes(f))) has.push(c);
    });
    return starts.concat(has).slice(0, limit || 8);
  }
  const findCity = (label) => CITIES.find((c) => fold(cityLabel(c)) === fold(label) || fold(c.name) === fold(label) || fold(c.alt).split(' ').indexOf(fold(label)) >= 0) || null;

  /* ------------------------------------------------------------------ palavra secreta
     「いちばん好きなところ」をひとことで。A palavra fica como a pessoa escreveu (display: kana, kanji ou latim);
     o jogo (s21) é um Wordle de letras latinas, então a grafia do jogo (word) é romaji A–Z de 4 a 8 letras:
     vem de secretWord.input (romaji digitado) ou é convertida sozinha do kana (Hepburn). Kanji não tem leitura
     automática: precisa da grafia em romaji (ou de secretWord.reading em kana). */
  const WORD_MIN = 4, WORD_MAX = 8;
  const KANA = (() => {
    const t = {}, rows = {
      a: 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの', h: 'はひふへほ', m: 'まみむめも', y: 'や_ゆ_よ', r: 'らりるれろ', w: 'わゐ_ゑを',
      g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
    }, V = 'aiueo';
    Object.keys(rows).forEach((c) => rows[c].split('').forEach((k, i) => { if (k !== '_') t[k] = (c === 'a' ? '' : c) + V[i]; }));
    Object.assign(t, { し: 'shi', ち: 'chi', つ: 'tsu', ふ: 'fu', じ: 'ji', ぢ: 'ji', づ: 'zu', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゔ: 'vu' });
    return t;
  })();
  /** katakana → hiragana, largura normalizada (forma "normalizada" da palavra) */
  const toHiragana = (s) => String(s || '').normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  /** kana (ou latim) → romaji Hepburn em maiúsculas; null se houver kanji/símbolo sem leitura */
  function kanaToRomaji(str) {
    const s = toHiragana(str);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i], nx = s[i + 1];
      if (c === 'っ') { const r = KANA[nx] || ''; out += r ? (r.startsWith('ch') ? 't' : r[0]) : ''; continue; }
      if (c === 'ー') { const m = /[aiueo]$/.exec(out); out += m ? m[0] : ''; continue; }
      if (/[ゃゅょ]/.test(nx || '') && KANA[c] && /i$/.test(KANA[c])) {
        const base = KANA[c], v = { ゃ: 'a', ゅ: 'u', ょ: 'o' }[nx];
        out += /^(shi|chi|ji)$/.test(base) ? base.slice(0, -1) + v : base.slice(0, -1) + 'y' + v; i++; continue;
      }
      if (KANA[c] !== undefined) { out += KANA[c]; continue; }
      if (/[a-zA-Z]/.test(c)) { out += c; continue; }
      if (/[\s・]/.test(c)) continue;
      return null;
    }
    return out.toUpperCase();
  }
  /**
   * normalizeWord(input, display?, reading?) — input: a grafia do jogo (romaji) ou a própria palavra (kana/latim).
   * → { ok, word (A–Z do jogo), display (a palavra como foi escrita), kana (leitura em hiragana, se houver),
   *     normalized (NFKC + hiragana, para comparar), length, error }
   */
  function normalizeWord(input, display, reading) {
    const raw = String(input || '').normalize('NFKC').trim();
    const disp = String(display || raw).normalize('NFKC').trim();
    const isLatin = /^[\x00-\x7F]*$/.test(raw);
    let word = isLatin ? raw.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : kanaToRomaji(raw);
    if (!raw && disp) word = kanaToRomaji(reading || disp);
    if (word == null && reading) word = kanaToRomaji(reading);
    const kanaSrc = reading || (/^[぀-ヿー\s・]+$/.test(disp) ? disp : '');
    let error = null;
    if (!raw && !disp) error = 'ひみつの言葉を入れてください。';
    else if (word == null) error = `「${disp || raw}」の読みを、ローマ字で入れてください（例：笑顔 → EGAO）。`;
    else if (/\s/.test(word)) error = 'スペースなしの、ひとつの言葉にしてください。';
    else if (!/^[A-Z]+$/.test(word)) error = 'つづりはローマ字（A〜Z）だけで入力してください。数字や記号は使えません。';
    else if (word.length < WORD_MIN) error = `あと${WORD_MIN - word.length}文字。ゲームには${WORD_MIN}〜${WORD_MAX}文字が必要です。`;
    else if (word.length > WORD_MAX) error = `${word.length - WORD_MAX}文字オーバー。ローマ字で${WORD_MAX}文字までです。`;
    word = word || '';
    return { ok: !error, word, display: disp || word, kana: kanaSrc ? toHiragana(kanaSrc).replace(/\s/g, '') : '', normalized: toHiragana(disp || word).toLowerCase(), length: word.length, error };
  }

  /* ------------------------------------------------------------------ pronomes e marcadores
     Japonês não flexiona por gênero: {nele}/{dele} viram o nome de quem recebe. Os campos toPronoun/fromPronoun
     continuam no modelo (compatibilidade), mas não mudam nenhum texto. */
  function pron(cfg) {
    const to = (cfg.couple && cfg.couple.to) || '';
    const who = to || 'あなた';
    return { nele: who, dele: who, o: '', ele: who };
  }
  /** Troca {de} {para} {cidade} {nele} {dele} num texto (ou recursivamente em objetos/listas). */
  function fill(value, cfg) {
    if (value == null) return value;
    if (Array.isArray(value)) return value.map((v) => fill(v, cfg));
    if (typeof value === 'object') { const o = {}; Object.keys(value).forEach((k) => { o[k] = fill(value[k], cfg); }); return o; }
    if (typeof value !== 'string' || value.indexOf('{') < 0) return value;
    const c = cfg.couple || {}, P = pron(cfg), city = cfg.start && cfg.start.city ? cfg.start.city.name : '';
    return value.replace(/\{de\}/g, c.from || 'わたし').replace(/\{para\}/g, c.to || 'あなた').replace(/\{cidade\}/g, city || 'ふたりの街')
      .replace(/\{nele\}/g, P.nele).replace(/\{dele\}/g, P.dele);
  }

  /* ------------------------------------------------------------------ capítulos opcionais
     Catálogo usado pelo editor (cartões com liga/desliga + edição) e pelo adaptador.
     fields: campos de cada item (lista) ou do formulário. Tipos: text, textarea, number, date, city, select, photo. */
  const CHAPTERS = [
    // ---- ふりかえり (stories)
    { id: 'timeline', product: 'retro', title: 'ふたりの道のり', blurb: 'ふたりの大切なできごとを、順番に。', effort: 'ひとつからでOK · 約3分', feeds: 'timeline[], gallery[]',
      list: true, min: 1, max: 8, item: [{ k: 'date', label: '日付', type: 'date' }, { k: 'title', label: 'タイトル', type: 'text', max: 24 }, { k: 'text', label: 'どんなことがあった？', type: 'textarea', max: 70 }, { k: 'photo', label: '写真', type: 'photo' }] },
    { id: 'quiz', product: 'retro', title: 'はじまりの日クイズ', blurb: '「すべてが始まった日は？」— ちょっとしたクイズで幕を開けます。', effort: 'そのままでOK · 選択肢は日付から自動で', feeds: 'quiz.*',
      fields: [{ k: 'question', label: '問題', type: 'text', max: 30 }, { k: 'right', label: '正解のとき', type: 'text', max: 50 }, { k: 'wrong', label: 'まちがえたとき', type: 'text', max: 30 }] },
    { id: 'secrets', product: 'retro', title: 'ふたりだけのこと', blurb: 'ふたりにしかわからないことを、伏せた3枚のカードに。', effort: '3つのひとこと · 約2分', feeds: 'secrets[]',
      list: true, min: 3, max: 3, item: [{ k: 'front', label: 'カードのおもて', type: 'text', max: 20 }, { k: 'text', label: 'ないしょの話', type: 'textarea', max: 70 }] },
    { id: 'places', product: 'retro', title: 'ふたりの場所', blurb: 'ふたりで歩いた街を、地図の上の道のりに。', effort: '1〜12か所 · 約3分', feeds: 'places[], n.routeKm, credits ロケ地',
      list: true, min: 1, max: 12, item: [{ k: 'city', label: '街・場所', type: 'city' }, { k: 'spot', label: 'エリア・スポット', type: 'text', max: 20 }, { k: 'date', label: 'いつ', type: 'date' }, { k: 'title', label: 'タイトル', type: 'text', max: 30 }, { k: 'note', label: 'ひとこと', type: 'textarea', max: 60 }, { k: 'photo', label: '写真', type: 'photo' }] },
    { id: 'wheel', product: 'retro', title: '運だめしルーレット', blurb: 'まわして、次のデートを決めよう。', effort: 'そのままでOK · 変えてもOK', feeds: 'wheel.*',
      fields: [{ k: 'question', label: '問いかけ', type: 'text', max: 20 }], list: true, listKey: 'options', min: 6, max: 6, item: [{ k: 'label', label: '行き先・すること', type: 'text', max: 6 }, { k: 'line', label: 'ひとこと', type: 'text', max: 40 }] },
    { id: 'christmas', product: 'retro', title: '贈りものの木', blurb: 'ツリーの下に、約束をひとつずつ入れた3つの箱。', effort: 'そのままでOK · 約2分', feeds: 'christmas.*', seasonal: true,
      fields: [{ k: 'greeting', label: 'メッセージ', type: 'text', max: 24 }], list: true, listKey: 'gifts', min: 3, max: 3, item: [{ k: 'label', label: '贈りもの', type: 'text', max: 24 }, { k: 'note', label: '添えることば', type: 'text', max: 30 }] },
    { id: 'board', product: 'retro', title: 'これからの行き先', blurb: 'ふたりの計画を、空港の出発案内板に。', effort: '3つの計画 · 約2分', feeds: 'board.rows[]',
      list: true, listKey: 'rows', min: 3, max: 3, item: [{ k: 'dest', label: '計画', type: 'text', max: 10 }, { k: 'when', label: 'いつ', type: 'text', max: 6 }, { k: 'note', label: 'くわしく', type: 'text', max: 45 }] },
    { id: 'club', product: 'retro', title: 'ふたりの会員証', blurb: 'はじまりの日から会員。番号と有効期限つき。', effort: 'そのままでOK', feeds: 'club.*',
      fields: [{ k: 'name', label: '倶楽部の名前', type: 'text', max: 16 }, { k: 'category', label: '会員区分', type: 'text', max: 10 }, { k: 'line', label: 'ひとこと', type: 'textarea', max: 60 }] },
    { id: 'credits', product: 'retro', title: 'エンドロール', blurb: '映画のおわりのように。衣装、特殊効果、協力…', effort: 'おもしろい3行 · 約1分', feeds: 'credits[5..7]',
      list: true, min: 3, max: 3, item: [{ k: 'role', label: '役割', type: 'text', max: 12 }, { k: 'name', label: '担当', type: 'text', max: 30 }] },
    // ---- 絵本
    { id: 'reasons', product: 'livro', title: '好きの理由の庭', blurb: '七つの花に、七つの「だって…」。', effort: '7つのひとこと · 約3分', feeds: 'book.reasons[7] (p07–p08)',
      list: true, min: 7, max: 7, item: [{ k: 'text', label: 'だって…', type: 'text', max: 50 }] },
    { id: 'dictionary', product: 'livro', title: 'ふたりの辞書', blurb: 'ふたりにとっては、別の意味をもつ言葉。', effort: '6つの見出し語 · 約3分', feeds: 'book.dictionary[] (p15)',
      list: true, min: 6, max: 6, item: [{ k: 'word', label: '言葉', type: 'text', max: 10 }, { k: 'cls', label: '品詞', type: 'text', max: 4 }, { k: 'def', label: '意味', type: 'text', max: 45 }] },
    { id: 'dates', product: 'livro', title: 'ふたりのデートプラン', blurb: 'これから過ごしたいデートを、八枚の絵はがきに。', effort: 'そのままでOK', feeds: 'book.dates[] (p17–p18)',
      list: true, min: 8, max: 8, item: [{ k: 'title', label: 'プラン', type: 'text', max: 20 }, { k: 'note', label: 'くわしく', type: 'text', max: 40 }] },
    { id: 'jar', product: 'livro', title: '好きの小びん', blurb: 'ひとつずつ取りだす、小さなメモ。', effort: '短いひとこと8つ', feeds: 'book.jar[] (p21)',
      list: true, min: 8, max: 8, item: [{ k: 'text', label: 'メモ', type: 'text', max: 40 }] },
    { id: 'envelopes', product: 'livro', title: '〇〇なときに開けてね', blurb: 'その日のための、六通の封筒。', effort: 'そのままでOK · 調整は約3分', feeds: 'book.envelopes[] (p23)',
      list: true, min: 6, max: 6, item: [{ k: 'when', label: '開けるとき', type: 'text', max: 24 }, { k: 'text', label: '封筒の中身', type: 'textarea', max: 70 }] },
    { id: 'prizes', product: 'livro', title: 'スクラッチくじ', blurb: '指でけずると出てくる、四つのごほうび。', effort: 'そのままでOK', feeds: 'book.prizes[] (p25)',
      list: true, min: 4, max: 4, item: [{ k: 'title', label: 'ごほうび', type: 'text', max: 24 }, { k: 'note', label: '注意書き', type: 'text', max: 24 }] },
    { id: 'lantern', product: 'livro', title: '暗闇がしまっていること', blurb: 'ライトを当てたときだけ見える、八つのひみつ。', effort: '8つのひとこと · 約3分', feeds: 'book.secrets[] (p27–p28)',
      list: true, min: 8, max: 8, item: [{ k: 'text', label: 'ひみつ', type: 'text', max: 45 }] },
    { id: 'nextPlaces', product: 'livro', title: 'ふたりで行きたい場所', blurb: 'まだ知らない、四つの行き先。', effort: '4か所 · 約2分', feeds: 'book.nextPlaces[] (p30), board',
      list: true, min: 4, max: 4, item: [{ k: 'name', label: '行き先', type: 'text', max: 14 }, { k: 'note', label: '何をする？', type: 'text', max: 35 }, { k: 'when', label: 'いつ', type: 'text', max: 6 }] },
    { id: 'coupons', product: 'livro', title: 'ごほうび交換所', blurb: '遊園地のコインと交換できる、ふたりのクーポン。', effort: 'そのままでOK', feeds: 'book.coupons[] (p32)',
      list: true, min: 4, max: 4, item: [{ k: 'cost', label: 'コイン', type: 'number', min: 1, max: 20 }, { k: 'title', label: 'クーポン', type: 'text', max: 18 }] },
    { id: 'coupleQuiz', product: 'livro', title: 'どっちがどっち？', blurb: 'ふたりについての五つの質問、答えは三択。', effort: '5問 · 約4分', feeds: 'book.quiz[] (p34)',
      list: true, min: 5, max: 5, item: [{ k: 'q', label: '質問', type: 'text', max: 40 }, { k: 'a0', label: '正解', type: 'text', max: 16 }, { k: 'a1', label: 'はずれ 1', type: 'text', max: 16 }, { k: 'a2', label: 'はずれ 2', type: 'text', max: 16 }] },
    { id: 'year', product: 'livro', title: '来年のこよみ', blurb: '月ごとにひとつの計画と、ふたりの誕生日。', effort: '12の計画 · 約4分', feeds: 'book.year[12] (p37–p38)',
      fields: [{ k: 'birthdayFrom', label: '{de}の誕生日（日/月）', type: 'text', max: 5, placeholder: '23/08' }, { k: 'birthdayTo', label: '{para}の誕生日（日/月）', type: 'text', max: 5, placeholder: '23/08' }],
      list: true, min: 12, max: 12, item: [{ k: 'text', label: 'その月の計画', type: 'text', max: 26 }], monthLabels: true },
    { id: 'capsule', product: 'livro', title: 'タイムカプセル', blurb: '十年後に開ける、四つの宝もの。', effort: 'そのままでOK', feeds: 'book.capsule[] (p39–p40)',
      list: true, min: 4, max: 4, item: [{ k: 'item', label: 'しまうもの', type: 'text', max: 20 }, { k: 'note', label: 'くわしく', type: 'text', max: 24 }] },
    { id: 'story', product: 'livro', title: 'むかしむかし', blurb: 'ふたりの物語を、飛びだす絵本の四つの場面で。', effort: '4つの文 · 約2分', feeds: 'book.story[] (p41)',
      list: true, min: 4, max: 4, item: [{ k: 'text', label: '場面', type: 'text', max: 50 }] },
    { id: 'question', product: 'livro', title: 'ひとつの質問', blurb: '絵本のおわりに、答えは「はい」しかない質問を。', effort: 'そのままでOK', feeds: 'book.question (p42)',
      fields: [{ k: 'q', label: '質問', type: 'text', max: 40 }, { k: 'yes', label: '「はい」のボタン', type: 'text', max: 12 }, { k: 'no', label: '「いいえ」のボタン（指から逃げます）', type: 'text', max: 8 }, { k: 'after', label: '「はい」のあと', type: 'text', max: 35 }] },
    { id: 'clauses', product: 'livro', title: 'ふたりの契約書', blurb: '指でサインする、五つの条項。', effort: 'そのままでOK', feeds: 'book.clauses[] (p43)',
      list: true, min: 5, max: 5, item: [{ k: 'text', label: '条項', type: 'text', max: 60 }] },
    { id: 'padlock', product: 'livro', title: '橋の上の南京錠', blurb: 'ふたりのイニシャルを錠に、鍵は海へ。', effort: 'そのままでOK', feeds: 'book.padlock (p44)',
      fields: [{ k: 'line', label: 'ひとこと', type: 'text', max: 40 }] },
  ];
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;
  const chaptersFor = (product) => CHAPTERS.filter((c) => product === 'both' || c.product === product);

  /* ------------------------------------------------------------------ textos sugeridos para quem começa do zero */
  const T = (arr) => arr.map((text) => ({ text }));
  function chapterDefaults() {
    return {
      timeline: { on: true, items: [] },             // preenchida com o dia 1 + fotos quando o cliente chega no "完成"
      quiz: { on: true, question: 'すべてが始まった日は？', right: '正解！この日が、ふたりの記念日になった。', wrong: 'おしい…もう一回！' },
      secrets: { on: true, items: [
        { front: 'あなたの好きなところ…', text: 'なにかたくらんでいるときの、あの顔。' },
        { front: 'ふたりのお決まり…', text: '映画を30分かけて選んで、最初の10分で寝ちゃうこと。' },
        { front: 'ずっと忘れないのは…', text: 'はじめて会った日の、あなたの笑顔。' },
      ] },
      places: { on: true, items: [] },               // começa com a cidade do dia 1
      wheel: { on: true, question: '今日はどこへ行く？', options: [
        { label: '映画', line: 'キャラメルポップコーンと、こわい場面でにぎる手。' },
        { label: '海', line: '砂浜を歩いて、ゆっくり沈む夕日を見よう。' },
        { label: '寿司', line: 'いつも食べすぎちゃう、あの回転寿司。' },
        { label: 'おうち', line: 'こたつと配信ドラマ。スマホはおやすみモード。' },
        { label: 'さんぽ', line: 'あてもなく歩いて、気になったお店に入ろう。' },
        { label: 'ラーメン', line: '替え玉はいつも、ふたりで半分こ。' },
      ] },
      christmas: { on: false, greeting: 'メリークリスマス、大好きなあなたへ', gifts: [
        { label: '月にいちどの、ベッドで朝ごはん', note: 'あなたの好きなものだけ、ゆっくりと' },
        { label: '行き先ないしょのおでかけ', note: '言えるのはひとつ。まる一日あけておいて' },
        { label: 'ふたりの、もう一年', note: 'これだけは、どんな箱にも入らない' },
      ] },
      board: { on: true, rows: [
        { dest: 'ふたり旅', when: 'もうすぐ', note: '荷物は少なめ、予定はなし、写真はたくさん。' },
        { dest: 'いっしょに暮らす', when: 'いつか', note: 'ちょっと散らかった、ふたりだけの部屋。' },
        { dest: 'もう一年', when: 'ずっと', note: 'そのあとも、またその次も。' },
      ] },
      club: { on: true, name: '離れられないふたり倶楽部', category: '一心同体', line: '毎日、おたがいを選びつづけている。この会員証に、有効期限はありません。' },
      credits: { on: true, items: [
        { role: '衣装', name: '返ってこなかった、あのパーカー' },
        { role: '特殊効果', name: '朝いちばんの、{para}の笑顔' },
        { role: '協力', name: 'ふたりを出会わせてくれた人' },
      ] },
      reasons: { on: true, items: T([
        'だって、自分の冗談を言い終わる前に笑っちゃうから。', 'だって、あなたのハグはちょうどいい大きさだから。', 'だって、わたしが言わない小さなことまで覚えてるから。',
        'だって、つらい日はなにも直そうとせず、そばにいてくれるから。', 'だって、あなたとなら行列も楽しいから。', 'だって、もっといい自分になりたいと思わせてくれるから。', 'だって、あなただから。それだけ。',
      ]) },
      dictionary: { on: true, items: [
        { word: 'おうち', cls: '名', def: 'あなたがパジャマでいる場所なら、どこでも。' },
        { word: '日曜日', cls: '名', def: 'ふたりでなにもしない、公式の日。' },
        { word: 'さみしい', cls: '形', def: 'あなたがコンビニに行っているあいだの気持ち。' },
        { word: 'ずっと', cls: '副', def: 'あなたのとなりにいたい時間。' },
        { word: 'おはよう', cls: '感', def: '毎朝いちばんに届くメッセージ。' },
        { word: 'ふたり', cls: '名', def: 'あなたとわたし。順番はどちらでも。' },
      ] },
      dates: { on: true, items: [
        { title: '夕日とポップコーン', note: '沈んだら拍手。それがお約束。' }, { title: 'おうちで鍋の夜', note: 'しめは雑炊か、うどんか、それが問題。' },
        { title: '朝いちばんの市場', note: '冷蔵庫に入りきらないほど買って帰る。' }, { title: 'ちょっとだけ山歩き', note: '今度こそ日焼け止めを忘れずに。' },
        { title: '夜7時の映画', note: 'こっそりチョコをかばんに。' }, { title: 'ダンス教室', note: '愛をこめて、あなたの足をふむ。' },
        { title: 'ベッドで朝ごはん', note: '焼きたてのパンと、急がない朝。' }, { title: 'スマホなしの夜', note: 'ふたりとトランプと、あのプレイリスト。' },
      ] },
      jar: { on: true, items: T([
        'あなたといると、世界にやさしくなれる。', 'わたしの上着に残る、あなたの匂い。', '寝ぼけたままの「おはよう」。', '最後のひと口を、いつもゆずってくれる。',
        '映画の途中の、あなたの笑い声。', 'わたしがしゃべりつづけても、聞いてくれる。', 'あなたの「だいじょうぶ」は、ほんとうになる。', 'ダンスは下手でも、ちゃんと踊る。',
      ]) },
      envelopes: { on: true, items: [
        { when: 'さみしくなったら開けてね', text: '目を閉じて、さいごのハグを思いだして。ほら、わたしはここにいるよ。' },
        { when: 'つらい日に開けてね', text: 'もっと大変なことも乗りこえてきたよね。わたしはずっととなりにいる。深呼吸。' },
        { when: '笑いたくなったら開けてね', text: 'ふたりで笑いがとまらなくなった、あの日を覚えてる？また笑っていいよ。' },
        { when: '眠れない夜に開けてね', text: 'いっしょに数えよう。キスがひとつ、ふたつ、みっつ…眠れた？' },
        { when: 'けんかしたら開けてね', text: 'もう会いたくなってる。ふたりはいつも、同じ場所に帰ってくるね。' },
        { when: '好きかどうか知りたくなったら開けてね', text: 'うん。きのうも、今日も、いちばんつまらない冗談の日も。' },
      ] },
      prizes: { on: true, items: [
        { title: 'なでなで無制限券', note: '試合の日も有効' }, { title: '映画を選べる券', note: '文句はなしで' },
        { title: 'サプライズディナー券', note: '予約はわたし、あなたは来るだけ' }, { title: 'まる一日「いいよ」券', note: 'ほどほどの範囲で。たぶん' },
      ] },
      lantern: { on: true, items: T([
        'はじめてのメッセージ、スクショして取ってある。', '寝る前に、あなたに言うことを練習してる。', 'あなたを思いだして、ひとりでにやけてる。', 'ふたりで飼う動物の名前、もう決めてる。',
        'あなたのとなりだと、よく眠れる。', 'はじめてのデートのもの、こっそりしまってある。', 'みんなにあなたの話をしてる。', 'どこで出会っても、またあなたを選ぶ。',
      ]) },
      nextPlaces: { on: true, items: [
        { name: 'アイスランド', note: '手をつないで、オーロラを見る', when: 'いつか' }, { name: '沖縄', note: 'ウミガメと泳ぐ', when: 'いつか' },
        { name: '台北', note: '夜市で食べ歩き', when: 'もうすぐ' }, { name: '北海道', note: '雪の中で、あったかいスープカレー', when: '冬に' },
      ] },
      coupons: { on: true, items: [{ cost: 3, title: '10分マッサージ' }, { cost: 5, title: 'ベッドで朝ごはん' }, { cost: 8, title: 'ピザとゲームの夜' }, { cost: 12, title: 'サプライズ週末旅' }] },
      coupleQuiz: { on: true, items: [
        { q: '先に「好き」と言ったのは？', a0: '{de}', a1: '{para}', a2: 'ふたり同時' },
        { q: 'したくに時間がかかるのは？', a0: '{para}', a1: '{de}', a2: '引き分け' },
        { q: 'すべてが始まった街は？', a0: '{cidade}', a1: 'ちがう惑星', a2: '夢の中' },
        { q: 'ふたりのお気に入りの過ごし方は？', a0: 'ソファで映画', a1: '早起き', a2: '銀行の行列' },
        { q: 'お店を決めるのは？', a0: '{de}（さんざん迷って）', a1: '{para}（即決）', a2: 'じゃんけん' },
      ] },
      year: { on: true, birthdayFrom: '', birthdayTo: '', items: T([
        'ふたりで初詣', 'バレンタインのチョコ', 'ふたりの記念日', '桜の下でお花見', 'ゴールデンウィークの小旅行', '新しいレシピに挑戦',
        '七夕の短冊に同じ願いごと', '花火大会にゆかたで', 'お月見だんご', '紅葉を見にドライブ', 'ホラー映画マラソン', 'クリスマスの夜はふたりで',
      ]) },
      capsule: { on: true, items: [{ item: '映画の半券', note: 'しまいすぎて、くしゃくしゃ' }, { item: 'ふたりの写真', note: 'いちばん変な顔のやつ' }, { item: 'メモ', note: 'はじめてのデートで書いた' }, { item: '十年後へ宛てた手紙', note: 'まだ開けちゃだめ' }] },
      story: { on: true, items: T([
        'むかしむかし、{cidade}の、なんでもない一日。', 'ふたりの目が合って、どちらも先のことは知らなかった。', '一回会って、二回会って、それが毎日になった。', 'それからずっと、物語はふたりで書いている。',
      ]) },
      question: { on: true, q: '{para}、この絵本のつづきを、いっしょに書いてくれる？', yes: 'はい、毎日', no: 'いいえ', after: '知ってた。サインして、はんこも押したよ。' },
      clauses: { on: true, items: T([
        '{de}は、最後のひと切れを（しぶしぶ）半分こすることを約束する。', '{para}は、{de}の冗談に、くりかえしでも笑うことを約束する。',
        '雨の日曜日は、この家の祝日とする。', 'けんかは寝る前に、おそくとも朝ごはんまでに終わらせる。', 'この契約は毎日自動で更新され、期限も違約金もない。',
      ]) },
      padlock: { on: true, line: 'カチッ。鍵は、ふたりで海に投げよう。' },
    };
  }

  /* ------------------------------------------------------------------ rascunho em branco */
  function blank(product) {
    const p = productAlias(product) || 'both';
    return {
      schema: SCHEMA_VERSION,
      product: p,
      couple: { from: '', to: '', fromFull: '', toFull: '', fromPronoun: 'neutro', toPronoun: 'neutro', fromSeal: '', toSeal: '' },
      start: { date: '', time: '', city: null, spot: '', venue: '', line: '', detail: '' },
      song: { title: '', artist: '', url: '', length: '', seconds: 0, audio: null, playlist: '毎日、あなたを選ぶ', line: '再生中 · ふたりのためだけに' },
      photos: [],
      letter: { text: '', sign: '' },
      secretWord: { input: '', word: '', display: '', reading: '', hint: '{para}の、いちばん好きなところは？', win: '大正解！それが、わたしのいちばん好きなところ。', lose: '' },
      chapters: chapterDefaults(),
      meta: { createdAt: new Date().toISOString(), demo: false, edition: 'ja' },
    };
  }

  /* ------------------------------------------------------------------ exemplo: ゆい & はると (= js/stories/data.js) */
  function demo() {
    const c = blank('both');
    c.couple = { from: 'ゆい', to: 'はると', fromFull: '結衣', toFull: '陽翔', fromPronoun: 'neutro', toPronoun: 'neutro', fromSeal: '結', toSeal: '陽' };
    c.start = {
      date: '2023-03-14', time: '21:30',
      city: { name: '東京', uf: '東京都', country: 'JP', lat: 35.6613, lng: 139.6680, tz: 'Asia/Tokyo' },
      spot: '下北沢',
      venue: '下北沢の小さなバー、ミカの誕生日会',
      line: 'なんでもない誕生日会。ぎこちない「こんばんは」。そこから、すべてが動きだした。',
      detail: 'あなたがわたしのスニーカーにレモンサワーをこぼして、5回くらい「ごめんね」って言ったよね。',
    };
    c.song = { title: 'ふたりの歌', artist: 'オルゴール · Love Cupido', url: '', length: '3:02', seconds: 182, audio: { src: 'assets/audio/musica.mp3', store: 'url' }, playlist: '毎日、あなたを選ぶ', line: '再生中 · ふたりのためだけに' };
    // 10 fotos do exemplo (assets/img/), id = papel usado pelas telas
    c.photos = [
      ['casal', 'casal.jpg', '2026-03-14', '寄りそうゆいとはると', '三年目も、この肩がわたしの特等席。', '東京'],
      ['selfie', 'selfie.jpg', '2025-12-31', 'ゆいとはるとの自撮り', '富士山の見える年越し。', '河口湖'],
      ['festa', 'festa.jpg', '2023-03-14', 'ミカの誕生日会', 'ここからすべてが始まった。まだ、ふたりとも知らずに', '下北沢'],
      ['cafe', 'cafe.jpg', '2023-03-18', 'はじめてのカフェ', '「ちょっとだけ」のはずが、気づけば夕方', '下北沢'],
      ['praia', 'praia.jpg', '2023-04-09', '由比ヶ浜の日曜日', '潮風と、わたしの麦わら帽子に笑うあなた', '鎌倉・由比ヶ浜'],
      ['cozinha', 'cozinha.jpg', '2023-06-12', 'キッチンでの晩ごはん', 'ピザの途中で「付き合ってください」。', '東京'],
      ['viagem', 'viagem.jpg', '2024-07-20', '旅の途中', 'ふたりきりの、はじめての京都', '京都・祇園'],
      ['show', 'show.jpg', '2024-11-09', 'ライブ会場で', 'ふたりして歌詞をまちがえて、それでも最高だった', '大阪'],
      ['sofa', 'sofa.jpg', '2025-02-02', 'ソファでのんびりする日曜日', '世界でいちばん好きな場所', '東京'],
      ['cartao', 'cartao.jpg', '2026-02-14', '手書きのカード', 'バレンタインの、手書きのカード。', '東京'],
    ].map(([id, file, date, alt, caption, place]) => ({ id, store: 'url', src: 'assets/img/' + file, aspect: '4:5', date, focus: { x: 50, y: 45 }, caption, place, alt }));
    // as telas do exemplo usam estas 10 fotos com os alts de js/stories/data.js
    c.legacyStoryPhotos = {
      casal: { src: 'assets/img/casal.jpg', alt: '寄りそうゆいとはると' }, selfie: { src: 'assets/img/selfie.jpg', alt: 'ゆいとはるとの自撮り' },
      festa: { src: 'assets/img/festa.jpg', alt: 'ミカの誕生日会' }, cafe: { src: 'assets/img/cafe.jpg', alt: 'はじめてのカフェ' },
      praia: { src: 'assets/img/praia.jpg', alt: '由比ヶ浜の日曜日' }, cozinha: { src: 'assets/img/cozinha.jpg', alt: 'キッチンでの晩ごはん' },
      viagem: { src: 'assets/img/viagem.jpg', alt: '旅の途中' }, show: { src: 'assets/img/show.jpg', alt: 'ライブ会場で' },
      sofa: { src: 'assets/img/sofa.jpg', alt: 'ソファでのんびりする日曜日' }, cartao: { src: 'assets/img/cartao.jpg', alt: '手書きのカード' },
    };
    c.legacyGallery = [
      { key: 'festa', title: 'ミカの誕生日会', caption: 'ここからすべてが始まった。まだ、ふたりとも知らずに', date: '2023-03-14' },
      { key: 'cafe', title: 'はじめてのカフェ', caption: '「ちょっとだけ」のはずが、気づけば夕方', date: '2023-03-18' },
      { key: 'praia', title: '由比ヶ浜の日曜日', caption: '潮風と、わたしの麦わら帽子に笑うあなた', date: '2023-04-09' },
      { key: 'show', title: 'あのライブ', caption: 'ふたりして歌詞をまちがえて、それでも最高だった', date: '2024-11-09' },
      { key: 'viagem', title: 'はじめてのふたり旅', caption: 'ふたりきりの、はじめての京都', date: '2024-07-20' },
      { key: 'sofa', title: 'ソファの日曜日', caption: '世界でいちばん好きな場所', date: '2025-02-02' },
    ];
    c.letter = {
      text: ['はるとへ。きれいな言葉は書けないけれど、', 'この気持ちだけは、ちゃんとわかってる。', 'あなたは、なんでもない毎日を', 'いちばん好きな毎日に変えてくれた。',
        'コーヒーも、笑い声も、', '何もしない日曜日も、ぜんぶありがとう。', 'わたしが見てないと思ってるときの', 'あなたのまなざしが、大好き。',
        '今日も、明日も、', 'これから先のどの日も、あなたを選ぶよ。', 'ありったけの愛をこめて', 'ゆい'].join('\n'),
      sign: 'だいすきだよ、はると',
    };
    c.secretWord = { input: 'LEMON', word: 'LEMON', display: 'レモン', reading: 'れもん', hint: 'わたしのスニーカーにこぼれたのは？', win: '大正解！はじまりの日の、あのレモンサワー。', lose: '答えは「LEMON（レモン）」。はじまりの日に、わたしのスニーカーにこぼれたあれ。' };
    const ch = c.chapters;
    ch.timeline.items = [
      { date: '2023-03-14', title: 'はじめての「こんばんは」', text: 'ミカの誕生日会で。スニーカーにレモンサワー、そして5回の「ごめんね」。', photo: 'festa' },
      { date: '2023-03-18', title: 'はじめてのカフェ', text: '「ちょっとだけ」のはずが、閉店まで話しこんだ。', photo: 'cafe' },
      { date: '2023-04-09', title: 'はじめての海', text: '鎌倉・由比ヶ浜。日焼け止めを忘れて、わたしの帽子にずっと笑ってた。', photo: 'praia' },
      { date: '2023-06-12', title: '告白', text: 'ピザを食べている途中、指輪も計画もなく「付き合ってください」。', photo: 'cozinha' },
      { date: '2024-07-20', title: 'はじめてのふたり旅', text: '京都で三日間。祇園祭の人波と、帰りの新幹線でふたりとも爆睡。', photo: 'viagem' },
      { date: '2024-11-09', title: 'あのライブ', text: '大阪で、歌詞をまちがえて全力で歌った。最高の夜。', photo: 'show' },
      { date: '2025-12-31', title: '富士山の見える年越し', text: '河口湖で年越しそばをすすって、ふたりで初日の出を待った。', photo: 'selfie' },
      { date: '2026-03-14', title: '三年目', text: 'いまでも、ピザの最後のひと切れを取り合ってる。', photo: 'casal' },
    ];
    ch.quiz = { on: true, question: 'すべてが始まった日は？', right: '正解！なんでもない火曜日が、ふたりの記念日になった。', wrong: 'おしい…もう一回！' };
    ch.secrets.items = [
      { front: 'あなたの好きなところ…', text: '車の中で、どの歌も自信たっぷりにまちがえて歌うところ。' },
      { front: 'ふたりのお決まり…', text: 'ピザを頼んで、映画を40分かけて選んで、最初の10分で寝ちゃうこと。' },
      { front: 'ずっと忘れないのは…', text: 'カフェに行こうって言ったときの、あなたの笑顔。' },
    ];
    const CITY = (name, uf, lat, lng) => ({ name, uf, country: 'JP', lat, lng, tz: 'Asia/Tokyo' });
    ch.places.items = [
      { city: CITY('東京', '東京都', 35.6613, 139.6680), spot: '下北沢', date: '2023-03-14', title: 'すべてが始まった場所', note: 'ミカの誕生日会。なんでもない火曜日の夜。', photo: 'festa' },
      { city: CITY('鎌倉', '神奈川県', 35.3087, 139.5410), spot: '由比ヶ浜', date: '2023-04-09', title: 'はじめて、ふたりで海へ', note: '一日じゅう潮風と、ひどい麦わら帽子。', photo: 'praia' },
      { city: CITY('京都', '京都府', 35.0037, 135.7788), spot: '祇園', date: '2024-07-20', title: 'はじめてのふたり旅', note: '祇園祭の提灯、鴨川の夕暮れ、それから冷たいかき氷。', photo: 'viagem' },
      { city: CITY('大阪', '大阪府', 34.6694, 135.4761), spot: '京セラドーム', date: '2024-11-09', title: 'あのライブ', note: '次の日は声がガラガラ。でも一曲残らず、来てよかった。', photo: 'show' },
      { city: CITY('河口湖', '山梨県', 35.5170, 138.7518), spot: '富士山のふもと', date: '2025-12-31', title: 'ふたりの年越し', note: '初日の出に、願いはひとつ。「来年も、ふたりで」。', photo: 'selfie' },
    ];
    ch.wheel = { on: true, question: '今日はどこへ行く？', options: [
      { label: '海', line: 'レジャーシートとラムネ。日なたでうとうとするあなた。' }, { label: '映画', line: 'キャラメルポップコーン。そしてまたラストで泣くあなた。' },
      { label: '寿司', line: 'いつも食べすぎちゃう、あの回転寿司。' }, { label: 'おうち', line: 'こたつと配信ドラマ。スマホはおやすみモード。' },
      { label: 'ライブ', line: 'チケットを握りしめて、まちがえて歌う準備は万端。' }, { label: 'ラーメン', line: '替え玉はいつも、ふたりで半分こ。' },
    ] };
    ch.christmas = { on: true, greeting: 'メリークリスマス、大好きなあなたへ', gifts: [
      { label: '一年分の、休日の朝ごはん', note: '日曜日の朝、焼きたてのパンといっしょに' }, { label: '行き先ないしょの旅', note: '荷物は少なめに。言えるのはそれだけ' },
      { label: 'ふたりの、もう一年', note: 'これだけは、どんな箱にも入らない' },
    ] };
    ch.board = { on: true, rows: [
      { dest: 'いっしょに暮らす', when: '2027', note: '小さくて、ちょっと散らかってて、ふたりの写真だらけの部屋。' },
      { dest: 'オーロラを見る', when: '2028', note: 'アイスランドで、手をつないで、凍えながら。' },
      { dest: '猫をむかえる', when: 'まもなく', note: '名前は「おもち」。これは決定事項です。' },
    ] };
    ch.club = { on: true, name: '離れられないふたり倶楽部', category: '一心同体', line: '千日以上、おたがいを選びつづけてきた。この会員証に、有効期限はありません。' };
    ch.credits.items = [{ role: '衣装', name: '彼のものだった、グレーのパーカー' }, { role: '特殊効果', name: '朝いちばんの、彼女の笑顔' }, { role: '協力', name: '誕生日会をひらいてくれたミカ' }];
    ch.year.birthdayTo = '23/08';
    c.extras = {   // valores do exemplo que ainda não têm passo próprio no editor
      dedicationLine: 'ゆいが書いて、そっとしまっておいた本',
      closingLine: 'まだ白いページがたくさん。あなたとでよかった。',
      cosmosArm: 'オリオン腕',
      heartBpm: 72,
      creditsLocations: '下北沢・鎌倉・京都・大阪・河口湖',
      creditsScript: '三年分の、ほんとうの毎日',
    };
    c.meta = { createdAt: '2026-12-06T00:00:00.000Z', demo: true, edition: 'ja' };
    return c;
  }

  /* ------------------------------------------------------------------ prefill dependente de respostas anteriores */
  /** Completa capítulos vazios com base nas respostas (cidade do dia 1 nos lugares, dia 1 + fotos na linha do tempo). */
  function prefillChapters(cfg) {
    const ch = cfg.chapters || (cfg.chapters = chapterDefaults());
    const city = cfg.start && cfg.start.city;
    const ph = cfg.photos || [];
    if (city && ch.places && !ch.places.items.length) {
      ch.places.items.push({ city: clone(city), spot: (cfg.start && cfg.start.spot) || '', date: cfg.start.date || '', title: 'すべてが始まった場所', note: 'ふたりの物語が始まった場所。', photo: ph[1] ? ph[1].id : (ph[0] ? ph[0].id : '') });
    }
    if (ch.timeline && !ch.timeline.items.length && cfg.start && cfg.start.date) {
      ch.timeline.items.push({ date: cfg.start.date, title: 'はじめての「こんばんは」', text: 'すべてが始まった日。', photo: ph[1] ? ph[1].id : (ph[0] ? ph[0].id : '') });
      ph.slice(2, 6).forEach((p) => { if (p.date && p.caption) ch.timeline.items.push({ date: p.date, title: p.caption.slice(0, 24), text: p.place || '', photo: p.id }); });
    }
    return cfg;
  }

  /* ------------------------------------------------------------------ validação por passo */
  const todayISO = (now) => { const d = now || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 1930;
  }
  /** Erros de um passo do editor: [] = pode seguir. */
  function validateStep(cfg, step, now) {
    const e = [];
    const prod = PRODUCTS[cfg.product] || PRODUCTS.both;
    if (step === 'names') {
      if (!String(cfg.couple.from || '').trim()) e.push({ k: 'from', msg: 'あなたのお名前（呼び名）を入れてください。' });
      if (!String(cfg.couple.to || '').trim()) e.push({ k: 'to', msg: '贈る相手のお名前を入れてください。' });
    } else if (step === 'start') {
      const s = cfg.start;
      if (!s.date) e.push({ k: 'date', msg: 'はじまりの日を選んでください。' });
      else if (!validDate(s.date)) e.push({ k: 'date', msg: 'その日付は存在しません。月と日をたしかめてください。' });
      else if (s.date > todayISO(now)) e.push({ k: 'date', msg: 'はじまりの日に、未来の日付は選べません。' });
      if (s.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)) e.push({ k: 'time', msg: '時刻の形式が正しくありません。' });
      if (!s.city || typeof s.city.lat !== 'number' || !s.city.tz) e.push({ k: 'city', msg: '街の名前を入れて、候補の中から選んでください。' });
    } else if (step === 'song') {
      if (!String(cfg.song.title || '').trim()) e.push({ k: 'title', msg: 'ふたりの曲を教えてください。' });
    } else if (step === 'photos') {
      if (cfg.photos.length < prod.photoMin) e.push({ k: 'photos', msg: '写真を1枚以上えらんでください（1枚目が表紙になります）。' });
      if (cfg.photos.length > prod.photoMax) e.push({ k: 'photos', msg: `写真は${prod.photoMax}枚までです。` });
    } else if (step === 'letter') {
      const t = String(cfg.letter.text || '').trim();
      if (t.length < 10) e.push({ k: 'text', msg: 'ひとことだけでも書いてください（10文字以上）。' });
      if (t.length > prod.letterMax) e.push({ k: 'text', msg: `手紙が${prod.letterMax}文字をこえています。` });
    } else if (step === 'secret') {
      const W = cfg.secretWord || {};
      const n = normalizeWord(W.input, W.display, W.reading);
      if (!n.ok) e.push({ k: 'word', msg: n.error });
    }
    return e;
  }
  const STEPS = ['names', 'start', 'song', 'photos', 'letter', 'secret'];
  function validate(cfg, now) {
    const errors = [];
    if (!cfg || cfg.schema !== SCHEMA_VERSION) errors.push({ step: 'schema', k: 'schema', msg: 'データの形式が古いか、読みこめません。' });
    if (!PRODUCTS[cfg && cfg.product]) errors.push({ step: 'product', k: 'product', msg: '贈りものを選んでください。' });
    if (errors.length) return { ok: false, errors };
    STEPS.forEach((s) => validateStep(cfg, s, now).forEach((x) => errors.push({ step: s, ...x })));
    return { ok: !errors.length, errors };
  }

  /** Atualiza rascunhos de versões antigas e completa campos que faltam (nunca apaga o que o cliente escreveu). */
  function migrate(cfg) {
    if (!cfg || typeof cfg !== 'object') return blank('both');
    const base = blank(cfg.product || 'both');
    const out = Object.assign({}, base, cfg);
    ['couple', 'start', 'song', 'letter', 'secretWord', 'meta'].forEach((k) => { out[k] = Object.assign({}, base[k], cfg[k] || {}); });
    out.chapters = Object.assign({}, base.chapters);
    Object.keys(cfg.chapters || {}).forEach((k) => { out.chapters[k] = Object.assign({}, base.chapters[k] || {}, cfg.chapters[k]); });
    out.photos = Array.isArray(cfg.photos) ? cfg.photos : [];
    out.schema = SCHEMA_VERSION;
    out.product = productAlias(out.product) || 'both';
    return out;
  }

  return {
    SCHEMA_VERSION, PRODUCTS, CITIES, CHAPTERS, STEPS, WORD_MIN, WORD_MAX,
    productAlias, hasRetro, hasLivro, chapterById, chaptersFor, chapterDefaults,
    searchCities, findCity, cityLabel, fold,
    normalizeWord, kanaToRomaji, toHiragana, pron, fill,
    blank, demo, prefillChapters, validate, validateStep, validDate, migrate, todayISO,
    clone, uid,
  };
});
