/* Love Cupido · gift builder · adaptador config → dados dos presentes — edição japonesa
   Monta, a partir de um gift config (js/gift/config.js) + números derivados (js/gift/derive.js),
   um objeto com o MESMO formato de window.LCStoriesData (js/stories/data.js da edição japonesa):
   mesmas chaves, mesmas funções fmt (2023年3月14日, 3月14日, 23.03.14, 弥生, 火曜日, 21時30分, plural(n,'日')…),
   `n` recalculado por refresh(now).
     - toStories(cfg, opts) → objeto `d` da retrospectiva
     - toBook(cfg, opts)    → herda do objeto acima (pics/picList/book) — o livro japonês ainda lê js/book/data.js
     - install(cfg, opts)   → window.LCStoriesData (+ window.LCBookData)
   O exemplo sem config continua vindo de js/stories/data.js (as páginas só chamam install quando há config).

   Chaves a mais (não existem em data.js; servem às telas quando d.custom):
     custom, startInstant, enabled, config, song.src/link/none, photos[*].focus, photos[<id da foto>],
     photoList[], moments[], places[i].src/focus/alt/country, timeline[i].src/focus/alt, christmas.gifts[i].photo/focus/alt,
     yearCard.photo/focus/alt, couple.seals (= couple.kanji), dayOne.tzName (IANA) e dayOne.tz (horas, como data.js),
     secretWord.kana / secretWord.normalized, letter.signed,
     n.dayOne.moon.{fraction,p,index,southern,litSide}, n.dayOne.season.{key,from,to,astro}, n.starMap, n.calendar, n.nextMilestone.
   opts: { root: URL da raiz do site (termina em /), now: Date, resolve: (foto) => URL } */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LCGiftAdapter = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  const C = (typeof module === 'object' && module.exports) ? require('./config.js') : root.LCGiftConfig;
  const G = (typeof module === 'object' && module.exports) ? require('./derive.js') : root.LCGiftDerive;

  const DAY = 864e5;
  const MESES = G.MESES;                                                     // 1月…12月
  const MES_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const WAFU = G.WAFU;
  const DIAS = G.DIAS, DIA1 = G.DIAS_CURTOS;
  const KAN = '〇一二三四五六七八九';
  const kanjiNum = (n) => {
    n = Math.floor(Number(n) || 0);
    if (n < 10) return KAN[n];
    if (n < 100) { const t = Math.floor(n / 10), u = n % 10; return (t > 1 ? KAN[t] : '') + '十' + (u ? KAN[u] : ''); }
    return String(n);
  };
  const nf = (n, dig = 0) => Number(n).toLocaleString('ja-JP', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  // mesmo objeto fmt de js/stories/data.js (edição japonesa)
  const fmt = {
    nf, pad,
    long: (dt) => `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日`,
    dm: (dt) => `${dt.getMonth() + 1}月${dt.getDate()}日`,
    short: (dt) => `${String(dt.getFullYear()).slice(2)}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`,
    full: (dt) => `${dt.getFullYear()}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`,
    mon: (dt) => MESES[dt.getMonth()],
    monEn: (dt) => MES_EN[dt.getMonth()],
    month: (dt) => MESES[dt.getMonth()],
    wafu: (dt) => WAFU[dt.getMonth()],
    weekday: (dt) => DIAS[dt.getDay()],
    wd: (dt) => DIA1[dt.getDay()],
    longWd: (dt) => `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日（${DIA1[dt.getDay()]}）`,
    time: (dt) => `${dt.getHours()}時${pad(dt.getMinutes())}分`,
    plural: (n, unit) => `${nf(n)}${unit}`,
    kanji: (n) => ((typeof window !== 'undefined' && window.LCKit && window.LCKit.kanjiNum) ? window.LCKit.kanjiNum(n) : kanjiNum(n)),
  };

  // papéis das 10 fotos da retrospectiva (chaves usadas pelas telas hoje), na ordem em que o cliente as põe
  const STORY_ROLES = ['casal', 'selfie', 'festa', 'cafe', 'praia', 'cozinha', 'viagem', 'show', 'sofa', 'cartao'];
  // as 23 chaves de foto do livro (js/book/data.js), na ordem do arquivo
  const BOOK_KEYS = ['retrato', 'festa', 'cafe', 'praia', 'ladeira', 'pizza', 'piquenique', 'umano', 'cachoeira', 'mirante', 'mudanca', 'show',
    'pacoca', 'itacare', 'sofa', 'chuva', 'feira', 'aniversario', 'barco', 'reveillon', 'passaporte', 'pelo', 'pastel'];

  // constantes de tema — iguais a js/stories/data.js
  const MILESTONES = G.DEFAULT_MILESTONES;
  const ANNIVERSARIES = [
    { years: 1, name: '紙婚式', kanji: '紙', line: 'まだ真っ白。これから、ふたりで書いていく。' },
    { years: 2, name: '綿婚式', kanji: '綿', line: 'やわらかくて、心地よくて、ふたりにちょうどいい。' },
    { years: 3, name: '革婚式', kanji: '革', line: 'しなやかで丈夫。時間がたつほど、味が出る。ふたりみたいに。' },
    { years: 4, name: '花婚式', kanji: '花', line: 'ふたりで蒔いた種が、花をひらきはじめる。' },
    { years: 5, name: '木婚式', kanji: '木', line: '根はしっかり。もう、ちょっとやそっとじゃ揺るがない。' },
    { years: 6, name: '鉄婚式', kanji: '鉄', line: 'つらい日も、かたく結ばれたまま。' },
    { years: 7, name: '銅婚式', kanji: '銅', line: '寒い日も、ふたりならあたたかい。' },
    { years: 10, name: '錫婚式', kanji: '錫', line: 'ふたりの十年。やわらかく、光りつづける。' },
  ];
  const BOARD_GATES = ['A1', 'B3', 'C2'], BOARD_STATUS = ['決定', '搭乗中', '定刻'];

  const isAbs = (s) => /^(https?:|blob:|data:)/.test(String(s || ''));
  const defaultRoot = () => {
    if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) return new URL('../../', document.currentScript.src).href;
    if (typeof location !== 'undefined') return new URL('./', location.href).href;
    return '/';
  };
  const SCRIPT_ROOT = defaultRoot();
  const focusStr = (f) => (f && typeof f.x === 'number') ? `${f.x}% ${f.y}%` : '50% 50%';
  const KANJI_RE = /[㐀-鿿豈-﫿]/;
  /** イニシャル (latina): romaji do nome em kana, a 1ª letra se for latim; senão o 1º caractere */
  function initial(name, full) {
    const s = String(name || '').trim(), f = String(full || '').trim();
    for (const x of [s, f]) {
      if (!x) continue;
      if (/^[A-Za-z]/.test(x)) return x[0].toUpperCase();
      const r = C.kanaToRomaji ? C.kanaToRomaji(x.slice(0, 2)) : null;
      if (r) return r[0];
    }
    return (s || f || '?')[0].toUpperCase();
  }
  /** 印鑑の文字: o campo do config (fromSeal/toSeal, 1–2 caracteres) ou o 1º kanji do nome completo/apelido, ou o 1º caractere */
  function seal(c, who) {
    const own = String(c[who + 'Seal'] || '').normalize('NFKC').trim();
    if (own) return Array.from(own).slice(0, 2).join('');
    const full = String(c[who + 'Full'] || '').trim(), nick = String(c[who] || '').trim();
    const k = KANJI_RE.exec(full) || KANJI_RE.exec(nick);
    return k ? k[0] : (Array.from(nick || full)[0] || '愛').toUpperCase();
  }

  /** quebra a carta em linhas curtas (as telas mostram uma linha por vez). Japonês: por 文節, até ~20 caracteres. */
  const segmenter = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
  function phrasesOf(text) {
    if (!segmenter) return String(text).split(/(?<=[、。！？」』）])/);
    const out = [];
    for (const s of segmenter.segment(String(text))) {
      const seg = s.segment;
      // partículas e pontuação ficam grudadas no pedaço anterior; nada começa com pontuação
      if (out.length && (!s.isWordLike || /^[ぁ-ゖー]{1,2}$/.test(seg) && /^(は|が|を|に|へ|と|で|も|の|や|ね|よ|な|か|から|まで|より|だけ|って|けど|けれど|ので|のに|し|て|た|だ|です|ます)$/.test(seg))) out[out.length - 1] += seg;
      else out.push(seg);
    }
    return out;
  }
  function letterLines(text, width) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach((para) => {
      const p = para.trim();
      if (!p) return;
      if (!/[　-鿿＀-￯]/.test(p)) {                // latim: por palavras
        let line = '';
        p.split(/\s+/).forEach((w) => { if (line && (line + ' ' + w).length > (width || 42)) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; });
        if (line) out.push(line);
        return;
      }
      const W = width || 20;
      if (p.length <= W + 2) { out.push(p); return; }
      // 1º por orações (、。！？ ficam no fim), juntando as curtas; oração maior que a linha é quebrada por 文節
      const clauses = p.split(/(?<=[、。！？!?」』）])/).filter(Boolean);
      let line = '';
      clauses.forEach((cl) => {
        if (!line || (line + cl).length <= W) { if ((line + cl).length <= W + 2) { line += cl; return; } }
        if (line) { out.push(line); line = ''; }
        if (cl.length <= W + 2) { line = cl; return; }
        phrasesOf(cl).forEach((ph) => {
          if (line && (line + ph).length > W && !/^[、。！？」』）…]/.test(ph)) { out.push(line); line = ph.replace(/^\s+/, ''); } else line += ph;
        });
      });
      if (line) out.push(line);
    });
    return out;
  }

  /** opções do quiz「すべてが始まった日は？」: a certa + mesmo dia no mês seguinte (ou anterior) + 11 dias antes (ou depois) */
  function quizOptions(start, now) {
    const mk = (dt, right) => {
      const o = { label: fmt.long(dt), day: dt.getDate(), month: MESES[dt.getMonth()], year: dt.getFullYear(), weekday: DIAS[dt.getDay()] };
      if (right) o.right = true;
      return o;
    };
    const a = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12);
    const len = new Date(a.getFullYear(), a.getMonth() + 2, 0).getDate();
    let b = new Date(a.getFullYear(), a.getMonth() + 1, Math.min(a.getDate(), len), 12);
    if (now && b > now) {                       // mês seguinte ainda não chegou: usa o mesmo dia do mês anterior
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
      return rootUrl + 'assets/retro/paper.jpg';     // foto ainda não carregada (ex.: IndexedDB indisponível)
    };
  }

  /* ================================================================== retrospectiva (LCStoriesData) */
  function toStories(input, opts) {
    opts = opts || {};
    const cfg = C.fill(C.migrate(C.clone(input)), input);                 // marcadores {de} {para}… resolvidos
    const ROOT = opts.root || SCRIPT_ROOT;
    const retro = (n) => ROOT + 'assets/retro/' + n;
    const book = (n) => ROOT + 'assets/livro/' + n;
    const url = photoResolver(opts, ROOT);
    const ch = cfg.chapters;
    const ex = cfg.extras || {};
    const c = cfg.couple, s = cfg.start;
    const city = s.city || { name: '東京', uf: '東京都', country: 'JP', lat: 35.6812, lng: 139.7671, tz: 'Asia/Tokyo' };
    if (!city.tz) city.tz = 'Asia/Tokyo';
    let time = s.time || '';
    const now0 = opts.now || new Date();
    // dia 1 no futuro (ou data inválida) não existe no presente: o editor recusa; aqui a data é presa em "hoje"
    // (relógio da cidade) para nenhuma conta dar negativo. Hora no futuro de hoje também é presa na hora atual.
    {
      const today = G.wallClock(now0, city.tz);
      const todayISO = `${today.y}-${pad(today.m)}-${pad(today.d)}`;
      const nowHM = `${pad(today.h)}:${pad(today.mi)}`;
      if (!C.validDate(s.date) || s.date > todayISO) { s.date = todayISO; if (time && time > nowHM) time = nowHM; }
      else if (s.date === todayISO && time && time > nowHM) time = nowHM;
    }
    const START = G.floatingDate(s.date, time || '12:00');                      // relógio de parede da cidade (telas usam getDate/getHours)
    let START_INSTANT = G.zonedToInstant(s.date, time || '12:00', city.tz);      // instante real (astronomia, contadores)
    if (START_INSTANT > now0) START_INSTANT = new Date(+now0);                  // dia 1 = hoje, sem hora: "12時" ainda não chegou
    const TZ_H = G.tzOffsetMinutes(START_INSTANT, city.tz) / 60;               // data.js: dayOne.tz = 9 (horas)
    const pool = cfg.photos || [];
    const byId = {}; pool.forEach((p) => { byId[p.id] = p; });
    const pairAlt = `${c.from}と${c.to}`;

    // fotos por papel
    const photos = {};
    if (cfg.legacyStoryPhotos) {
      Object.keys(cfg.legacyStoryPhotos).forEach((k) => { const p = cfg.legacyStoryPhotos[k]; photos[k] = { src: url(p), alt: p.alt }; });
    } else {
      STORY_ROLES.forEach((role, i) => {
        const p = pool.length ? pool[i % pool.length] : null;
        photos[role] = { src: url(p), alt: p ? (p.alt || p.caption || pairAlt) : pairAlt, focus: focusStr(p && p.focus) };
      });
      pool.forEach((p) => { photos[p.id] = { src: url(p), alt: p.alt || p.caption || pairAlt, focus: focusStr(p.focus) }; });
    }
    const photoKey = (id) => (id && photos[id]) ? id : (pool[0] && !cfg.legacyStoryPhotos ? pool[0].id : 'casal');

    // lugares
    const TODAY = (() => { const w = G.wallClock(now0, city.tz); return `${w.y}-${pad(w.m)}-${pad(w.d)}`; })();
    const clampDate = (dt) => (!dt || !C.validDate(dt)) ? s.date : dt > TODAY ? TODAY : dt;
    let places = (ch.places && ch.places.items || []).filter((p) => p.city && typeof p.city.lat === 'number').map((p) => ({
      name: p.city.name, uf: p.city.uf || '', country: p.city.country || '', spot: p.spot || '', date: clampDate(p.date || s.date), lat: p.city.lat, lng: p.city.lng,
      title: p.title || '', note: p.note || '', photo: photoKey(p.photo),
    }));
    if (!places.length) places = [{ name: city.name, uf: city.uf || '', country: city.country || '', spot: s.spot || '', date: s.date, lat: city.lat, lng: city.lng, title: 'すべてが始まった場所', note: '', photo: photoKey(pool[1] && pool[1].id) }];

    // linha do tempo e galeria
    let timeline = (ch.timeline && ch.timeline.items || []).filter((t) => t.date).map((t) => ({ date: clampDate(t.date), title: t.title || '', text: t.text || '', photo: photoKey(t.photo) }));
    if (!timeline.length) timeline = [{ date: s.date, title: 'はじめての「こんばんは」', text: s.detail || 'すべてが始まった日。', photo: photoKey(pool[1] && pool[1].id) }];
    timeline.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const gallery = cfg.legacyGallery ? C.clone(cfg.legacyGallery)
      : pool.slice(1, 7).map((p) => ({ key: p.id, title: (p.place || p.caption || '').split(/ · |・/)[0].slice(0, 20), caption: p.caption || '', date: p.date || s.date }));

    const W = cfg.secretWord || {};
    const sw = C.normalizeWord(W.input || W.word, W.display, W.reading);
    const swDisplay = String(W.display || '').trim() || sw.display || sw.word;
    const initials = [initial(c.from, c.fromFull), initial(c.to, c.toFull)];
    const kanji = [seal(c, 'from'), seal(c, 'to')];
    const el0 = G.elapsed(START_INSTANT, now0, city.tz);
    const years0 = el0.years, months0 = el0.months, days0 = el0.days;
    const script = ex.creditsScript || (years0 >= 1 ? `${fmt.kanji(years0)}年分の、ほんとうの毎日`
      : months0 >= 1 ? `${fmt.kanji(months0)}か月分の、ほんとうの毎日`
        : days0 >= 1 ? `${nf(days0)}日分の、ほんとうの毎日` : 'はじまったばかりの、ほんとうの毎日');
    const uniq = []; places.forEach((p) => { const nm = p.spot && p.name === city.name && places.length > 1 ? p.spot : p.name; if (uniq.indexOf(nm) < 0) uniq.push(nm); });
    const locations = ex.creditsLocations || uniq.slice(0, 5).join('・');
    const fun = (ch.credits && ch.credits.items || []).slice(0, 3);
    const YEAR = now0.getFullYear();
    const names = `${c.from} & ${c.to}`;
    const bpm = ex.heartBpm || 72;

    const anniversaries = C.clone(ANNIVERSARIES);
    for (let y = 11; y <= years0 + 1; y++) if (G.BODAS[y]) anniversaries.push({ years: y, name: G.BODAS[y], kanji: G.BODAS_KANJI[y] || G.BODAS[y][0], line: `ふたりの${fmt.kanji(y)}年。これからも、となりで。` });

    const place = s.spot ? `${city.name}・${s.spot}` : (city.uf && city.uf !== city.name && city.country && city.country !== 'JP' ? `${city.name}・${city.uf}` : city.name);
    const D = {
      brand: 'Love Cupido',
      year: YEAR,
      title: `ふたりの${YEAR}`,
      titleLong: `${YEAR}年 ふたりのふりかえり`,
      couple: {
        a: c.from, b: c.to, full: [c.fromFull || c.from, c.toFull || c.to], kanji, seals: kanji.slice(),
        names, initials,
        from: c.from, to: c.to,
        city: city.name,
        cover: photos.casal.src,
        tagline: 'ふたりの物語を、時間と場所と思い出で。',
      },
      start: START,
      startInstant: START_INSTANT,
      startLabel: fmt.long(START),
      dayOne: {
        date: START,
        time: time ? fmt.time(START) : '',
        place,
        venue: s.venue || place,
        lat: city.lat, lng: city.lng, tz: TZ_H, tzName: city.tz,
        instant: START_INSTANT,
        line: s.line || 'なんでもない一日。ぎこちない「こんにちは」。そこから、すべてが動きだした。',
        detail: s.detail || 'あの日から、同じ日はひとつもない。',
      },
      song: {
        title: cfg.song.title, artist: cfg.song.artist || '',
        playlist: cfg.song.playlist || '毎日、あなたを選ぶ',
        length: cfg.song.length || '3:00', seconds: cfg.song.seconds || 180,
        line: cfg.song.line || '再生中 · ふたりのためだけに',
        src: cfg.song.audio ? url(cfg.song.audio) : '',
        link: cfg.song.url || '',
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
        kicker: 'ちょっとクイズ',
        question: ch.quiz.question || 'すべてが始まった日は？',
        options: quizOptions(START, now0),
        hint: '正しいチケットをタップしてね',
        right: ch.quiz.right || '正解！この日が、ふたりの記念日になった。', wrong: ch.quiz.wrong || 'おしい…もう一回！',
      },
      secrets: (ch.secrets.items || []).map((x) => ({ front: x.front, text: x.text })),
      secretWord: {
        word: sw.word, display: swDisplay, kana: sw.kana, normalized: sw.normalized, rows: 6,
        hint: W.hint || `${c.to}の、いちばん好きなところは？`,
        win: W.win || '大正解！それが、わたしのいちばん好きなところ。',
        lose: W.lose || `答えは「${swDisplay}${sw.word && sw.word !== swDisplay ? '（' + sw.word + '）' : ''}」。${c.from ? c.from + 'より。' : ''}`,
      },
      wheel: { question: ch.wheel.question || '今日はどこへ行く？', hint: 'タップして、運だめし', options: (ch.wheel.options || []).map((o) => ({ label: o.label, line: o.line })) },
      christmas: { greeting: ch.christmas.greeting, tag: { to: c.to, from: c.from }, gifts: (ch.christmas.gifts || []).map((g) => ({ label: g.label, note: g.note })) },
      board: {
        title: 'これからの行き先', header: '出発', time: time || '21:30',
        rows: (ch.board.rows || []).map((r, i) => ({ n: pad(i + 1), dest: r.dest, when: r.when, gate: BOARD_GATES[i % 3], status: BOARD_STATUS[i % 3], note: r.note })),
      },
      letter: { from: c.from, to: c.to, lines: letterLines(cfg.letter.text), sign: cfg.letter.sign || `だいすきだよ、${c.to}`, signed: !!String(cfg.letter.sign || '').trim() },
      club: {
        name: ch.club.name, since: fmt.full(START), number: `No. ${initials.join('')}-${String(START.getFullYear()).slice(2)}${pad(START.getMonth() + 1)}${pad(START.getDate())}`,
        category: ch.club.category, validity: '無期限', line: ch.club.line,
      },
      milestones: C.clone(MILESTONES),
      anniversaries,
      heart: { bpm, line: 'ふたりの鼓動、いま' },
      cosmos: { line: 'そして、このすべては天の川のかたすみで起きたこと。', arm: ex.cosmosArm || 'オリオン腕' },
      credits: [
        ['制作', c.from], ['主演', c.to], ['脚本', script], ['音楽', cfg.song.title || 'ふたりの歌'], ['ロケ地', locations],
      ].concat(fun.map((f) => [f.role, f.name])).concat([['Love Cupido', '提供']]),
      outro: { title: '上映中', from: `${c.from}から、${c.to}へ`, next: '次回上映' },
      yearCard: { title: `${YEAR}年のカード`, line: 'ふたりの一年を、一枚に。' },
      summary: { title: 'ストーリーズでシェア', share: `ふたりの${YEAR} · ${names}`, link: 'lovecupido.com', again: 'もう一度見る', save: 'ポスターを保存', copy: 'リンクをコピー' },
      enabled: Object.fromEntries(C.CHAPTERS.filter((x) => x.product === 'retro').map((x) => [x.id, !!(ch[x.id] && ch[x.id].on)])),
      config: input,
      fmt,
      n: null,
    };

    /* ---- chaves da integração. D.custom = config de cliente (sem as fotos fixas do exemplo):
       as telas usam estas chaves só quando D.custom; o exemplo ゆい & はると continua com o que está escrito nelas. */
    const custom = !cfg.legacyStoryPhotos;
    D.custom = custom;
    const gram = (name) => ({ o: '', do: '', pelo: '', pro: '', ele: name, dele: name, nele: name });   // compatibilidade (PT)
    D.couple.toG = gram(c.to);
    D.couple.fromG = gram(c.from);
    if (!String(cfg.song.title || '').trim()) { D.song.title = 'ふたりの歌'; D.song.none = true; }
    if (custom) {
      const ph = (key) => photos[key] || photos.casal;
      D.photoList = pool.map((p) => ({ id: p.id, src: url(p), alt: p.alt || p.caption || pairAlt, focus: focusStr(p.focus), caption: p.caption || '', place: p.place || '', date: p.date || s.date }));
      if (!D.photoList.length) D.photoList = [{ id: 'casal', src: photos.casal.src, alt: photos.casal.alt, focus: '50% 50%', caption: '', place: '', date: s.date }];
      const PL = D.photoList;
      // momentos (s12/s13): até 9 fotos do cliente com legenda, lugar e data do editor
      D.moments = PL.slice(0, 9).map((p) => ({
        src: p.src, focus: p.focus, alt: p.alt, date: p.date,
        title: (p.place || '').split(/ · |・/)[0].slice(0, 20) || (p.caption || '').slice(0, 20) || fmt.long(ymd(p.date)),
        note: p.caption || p.place || '',
      }));
      D.places.forEach((pl) => { const x = ph(pl.photo); pl.src = x.src; pl.focus = x.focus || '50% 50%'; pl.alt = x.alt; });
      D.timeline.forEach((t) => { const x = ph(t.photo); t.src = x.src; t.focus = x.focus || '50% 50%'; t.alt = x.alt; });
      D.christmas.gifts.forEach((g, i) => { const x = PL[(i + 1) % PL.length]; g.photo = x.src; g.focus = x.focus; g.alt = x.alt; });
      D.yearCard.photo = PL[0].src; D.yearCard.focus = PL[0].focus; D.yearCard.alt = PL[0].alt;
    }

    // "3年8か月21日" sem as partes zeradas (cliente que começou há poucos日); dia 1 = "今日から"
    function togetherText(t) {
      const parts = [[t.y, '年'], [t.m, 'か月'], [t.d, '日']].filter((x) => x[0] > 0).map((x) => nf(x[0]) + x[1]);
      return parts.length ? parts.join('') : '今日から';
    }

    /* números derivados: mesmas chaves de derive() em js/stories/data.js, com a astronomia de js/gift/derive.js */
    function derive(now) {
      now = now || new Date();
      const el = G.elapsed(START_INSTANT, now, city.tz);
      const { ms, days, hours, minutes, seconds } = el;
      const t = el.ymd;
      const moons = G.phasesBetween(START_INSTANT, now, 'full').length;
      // próximo aniversário no relógio de parede da cidade (START é parede; "agora" também precisa ser)
      const wn = G.wallClock(now, city.tz), nowW = new Date(wn.y, wn.m - 1, wn.d, wn.h, wn.mi, wn.s);
      let next = new Date(START); next.setFullYear(nowW.getFullYear()); if (next <= nowW) next.setFullYear(nowW.getFullYear() + 1);
      const nextYears = next.getFullYear() - START.getFullYear();
      const ann = D.anniversaries.filter((a) => a.years <= t.y).pop() || null;
      const nextAnn = D.anniversaries.find((a) => a.years > t.y) || null;
      const years = ms / (365.2422 * DAY);
      // "entre 100 casais": quantos ainda estariam juntos em cada marco (curva de permanência, igual a data.js)
      const keep = (yy) => Math.max(6, Math.round(100 * Math.exp(-0.62 * Math.pow(yy, 0.75))));
      const steps = [{ label: '出会った日', left: 100 }]
        .concat([[0.5, '半年'], [1, '1年'], [2, '2年']].filter((x) => !custom || years >= x[0]).map((x) => ({ label: x[1], left: keep(x[0]) })))
        .concat(t.y >= 3 ? [{ label: '3年', left: keep(3) }] : []).concat([{ label: '今日', left: keep(years) }]);
      const moonOut = (m) => ({ age: m.age, name: m.name, kana: m.kana, illumination: m.illumination, waxing: m.waxing, fraction: m.fraction, p: m.p, index: m.index, southern: m.southern, litSide: m.litSide });
      const seasonOut = (x) => ({ name: x.name, kana: x.kana, key: x.key, day: x.day, hemisphere: x.hemisphere, sekki: { name: x.sekki.name, kana: x.sekki.kana }, from: x.from, to: x.to, astro: { name: x.astro.name, kana: x.astro.kana, day: x.astro.day } });
      const w = G.wallClock(START_INSTANT, city.tz);
      return {
        now, ms, days, hours, minutes, seconds,
        weeks: Math.floor(days / 7), weekends: el.weekends,
        months: el.months, years: t.y, ymd: t,
        together: custom ? togetherText(t) : el.together,
        moons, seasons: Math.floor(days / 91.3106),
        laps: +years.toFixed(2),                                  // voltas ao redor do Sol
        kmSpace: Math.round(days * 2572992),                      // km que a Terra andou na órbita desde o dia 1
        heartbeats: minutes * bpm,
        heartbeatsMi: Math.round(minutes * bpm / 1e6),
        songPlays: Math.round(days * 0.87),
        routeKm: G.routeKm(D.places),
        percentile: { steps, top: steps[steps.length - 1].left },
        dayOne: {
          weekday: DIAS[w.weekday],
          weekdayShort: DIA1[w.weekday],
          dayOfYear: G.dayOfYear(w),
          moon: moonOut(G.moonPhase(START_INSTANT, city.lat)),
          season: seasonOut(G.season(START_INSTANT, city.lat, city.tz)),
          label: fmt.long(START),
        },
        today: { moon: moonOut(G.moonPhase(now, city.lat)), season: seasonOut(G.season(now, city.lat, city.tz)) },
        anniversary: { current: ann, next: nextAnn, nextDate: next, nextYears, daysLeft: Math.ceil((next - nowW) / DAY) },
        milestones: D.milestones.map((m) => ({ ...m, date: new Date(START.getTime() + m.days * DAY), reached: days >= m.days })),
        milestonesReached: D.milestones.filter((m) => days >= m.days).length,
        // extras (céu real, calendário, próximo marco)
        starMap: G.starMap(START_INSTANT, city.lat, city.lng),
        calendar: G.calendarMonth(w.y, w.m, w.d),
        nextMilestone: G.nextMilestone(s.date, time || '12:00', city.tz, now, D.milestones),
      };
    }
    D.derive = derive;
    D.refresh = (now) => { D.n = derive(now || new Date()); return D; };
    D.ymd = ymd;
    D.refresh(opts.now);
    return D;
  }

  /* ================================================================== livro (LCBookData) — só dados; o livro japonês ainda lê js/book/data.js */
  function toBook(input, opts, storiesObj) {
    opts = opts || {};
    const S = storiesObj || toStories(input, opts);
    const cfg = C.fill(C.migrate(C.clone(input)), input);
    const ROOT = opts.root || SCRIPT_ROOT;
    const art = (f) => ROOT + 'assets/livro/' + f;
    const bk = (f) => ROOT + 'assets/book/' + f;
    const url = photoResolver(opts, ROOT);
    const ch = cfg.chapters, c = cfg.couple, ex = cfg.extras || {};
    const pool = cfg.photos || [];

    const pics = {}, picList = [];
    const mkPic = (p, key) => {
      const o = { key, src: url(p), aspect: p.aspect || '4:5', date: p.date || cfg.start.date, focus: focusStr(p.focus), caption: p.caption || '', place: p.place || '', alt: p.alt || p.caption || `${c.from}と${c.to}` };
      const q = String(o.date || '2023-01-01').split('-').map(Number); o.dt = new Date(q[0], q[1] - 1, q[2], 12);
      return o;
    };
    if (pool.length) {
      pool.forEach((p, i) => { const o = mkPic(p, BOOK_KEYS[i] || p.id); picList.push(o); pics[p.id] = o; });
      BOOK_KEYS.forEach((k, i) => { if (!pics[k]) pics[k] = picList[i % picList.length]; });   // toda chave usada pelas páginas existe
    }

    const items = (id, f) => (ch[id] && ch[id].items || []).map(f);
    const B = {
      art: {
        farol: art('farol.jpg'), aviao: art('aviao.jpg'), ceu: art('ceu.jpg'), lua: art('lua.jpg'), jardim: art('jardim.jpg'),
        buque: art('buque.jpg'), mural: art('mural.jpg'), varal: art('varal.jpg'), lanternas: art('lanternas.jpg'), estrada: art('estrada.jpg'),
        quarto: bk('quarto-noite.jpg'), mesa: bk('mesa-luz.jpg'), ponte: bk('ponte.jpg'), colina: bk('colina-arvore.jpg'),
        parque: bk('parque-noite.jpg'), natal: bk('janela-natal.jpg'),
      },
      dedication: { to: c.to, from: c.from, line: ex.dedicationLine || `${c.from}が書いて、そっとしまっておいた本`, copy: '世界に一冊 · 1/1' },
      reasons: items('reasons', (x) => x.text),
      dictionary: items('dictionary', (x) => ({ word: x.word, cls: x.cls, def: x.def })),
      dates: items('dates', (x) => ({ title: x.title, note: x.note })),
      jar: items('jar', (x) => x.text),
      envelopes: items('envelopes', (x) => ({ when: x.when, text: x.text })),
      prizes: items('prizes', (x) => ({ title: x.title, note: x.note })),
      secrets: items('lantern', (x) => x.text),
      nextPlaces: items('nextPlaces', (x) => ({ name: x.name, note: x.note, when: x.when })),
      coupons: items('coupons', (x) => ({ cost: Number(x.cost) || 1, title: x.title })),
      quiz: items('coupleQuiz', (x, i) => {
        const right = typeof x.right === 'number' ? x.right : (i * 2 + 1) % 3;
        const a = [x.a1, x.a2]; a.splice(right, 0, x.a0);
        return { q: x.q, a, right };
      }),
      year: items('year', (x) => x.text),
      capsule: items('capsule', (x) => ({ item: x.item, note: x.note })),
      story: items('story', (x) => x.text),
      question: { q: ch.question.q, yes: ch.question.yes, no: ch.question.no, after: ch.question.after },
      clauses: items('clauses', (x) => x.text),
      padlock: { line: ch.padlock.line, initials: `${S.couple.initials[0]} + ${S.couple.initials[1]}` },
      closing: { line: ex.closingLine || 'まだ白いページがたくさん。あなたとでよかった。', credit: 'Love Cupido が心をこめて製本しました' },
      birthdays: { from: ch.year.birthdayFrom || '', to: ch.year.birthdayTo || '' },
      enabled: Object.fromEntries(C.CHAPTERS.filter((x) => x.product === 'livro').map((x) => [x.id, !!(ch[x.id] && ch[x.id].on)])),
    };
    const D = Object.create(S);
    D.pics = pics;
    D.picList = picList;
    D.book = B;
    D.refresh = function (now) { S.refresh(now); return D; };
    return D;
  }

  /** Instala os objetos como globais (o que o presente lê). */
  function install(cfg, opts) {
    const S = toStories(cfg, opts);
    const B = toBook(cfg, opts, S);
    if (typeof window !== 'undefined') { window.LCStoriesData = S; window.LCBookData = B; }
    return { stories: S, book: B };
  }

  return { toStories, toBook, install, letterLines, quizOptions, STORY_ROLES, BOOK_KEYS, fmt, kanjiNum };
});
