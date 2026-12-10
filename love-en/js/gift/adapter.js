/* Love Cupido · gift builder · adaptador config → dados dos presentes
   Monta, a partir de um gift config (js/gift/config.js) + números derivados (js/gift/derive.js),
   objetos com o MESMO formato de:
     - window.LCStoriesData  (js/stories/data.js)   → toStories(cfg, opts)
     - window.LCBookData     (js/book/data.js)      → toBook(cfg, opts)   (herda do objeto da retrospectiva)
   Assim, na fase de integração, as páginas dos presentes trocam o <script src=".../data.js"> por
   LCGiftAdapter.install(cfg, opts) sem mudar a forma como as telas leem `d`.

   Chaves a mais (não existem em data.js, servem à integração): startInstant, enabled, song.src, photos[*].focus,
   photos[<id da foto>] (fotos do cliente endereçadas pelo id), pics[<id>], config.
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
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MES3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const NUM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];
  const nf = (n, dig = 0) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  // mesmo objeto fmt de js/stories/data.js
  const fmt = {
    nf, pad,
    long: (dt) => `${dt.getDate()} de ${MESES[dt.getMonth()]} de ${dt.getFullYear()}`,
    dm: (dt) => `${dt.getDate()} de ${MESES[dt.getMonth()]}`,
    short: (dt) => `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${String(dt.getFullYear()).slice(2)}`,
    full: (dt) => `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${dt.getFullYear()}`,
    mon: (dt) => MES3[dt.getMonth()],
    month: (dt) => MESES[dt.getMonth()],
    weekday: (dt) => DIAS[dt.getDay()],
    plural: (n, one, many) => `${nf(n)} ${n === 1 ? one : many}`,
  };

  // papéis das 10 fotos da retrospectiva (chaves usadas pelas telas hoje), na ordem em que o cliente as põe
  const STORY_ROLES = ['casal', 'selfie', 'festa', 'cafe', 'praia', 'cozinha', 'viagem', 'show', 'sofa', 'cartao'];
  // as 23 chaves de foto do livro (js/book/data.js), na ordem do arquivo
  const BOOK_KEYS = ['retrato', 'festa', 'cafe', 'praia', 'ladeira', 'pizza', 'piquenique', 'umano', 'cachoeira', 'mirante', 'mudanca', 'show',
    'pacoca', 'itacare', 'sofa', 'chuva', 'feira', 'aniversario', 'barco', 'reveillon', 'passaporte', 'pelo', 'pastel'];

  // constantes de tema (K) — iguais a js/stories/data.js
  const MILESTONES = G.DEFAULT_MILESTONES;
  const ANNIVERSARIES = [
    { years: 1, name: 'papel', line: 'Tudo ainda em branco, pronto pra ser escrito.' },
    { years: 2, name: 'algodão', line: 'Macio, confortável e do jeito que a gente gosta.' },
    { years: 3, name: 'couro', line: 'Resistente, macio e fica mais bonito com o tempo. Igual a gente.' },
    { years: 4, name: 'flores', line: 'O que a gente plantou começa a florir.' },
    { years: 5, name: 'madeira', line: 'Raiz firme. Já é algo que não se quebra à toa.' },
    { years: 6, name: 'açúcar', line: 'Doce até nos dias difíceis.' },
    { years: 7, name: 'lã', line: 'Quentinho, mesmo quando lá fora esfria.' },
    { years: 10, name: 'estanho', line: 'Dez anos de nós. Brilhando.' },
  ];
  const BOARD_GATES = ['A1', 'B3', 'C2'], BOARD_STATUS = ['CONFIRMADO', 'EMBARQUE', 'NO HORÁRIO'];

  const isAbs = (s) => /^(https?:|blob:|data:)/.test(String(s || ''));
  const defaultRoot = () => {
    if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) return new URL('../../', document.currentScript.src).href;
    if (typeof location !== 'undefined') return new URL('./', location.href).href;
    return '/';
  };
  const SCRIPT_ROOT = defaultRoot();
  const focusStr = (f) => (f && typeof f.x === 'number') ? `${f.x}% ${f.y}%` : '50% 50%';
  const initial = (s) => (String(s || '?').trim()[0] || '?').toLocaleUpperCase('pt-BR');
  const capWords = (s) => String(s || '').toLocaleUpperCase('pt-BR');

  /** quebra a carta em linhas curtas (as telas mostram uma linha por vez) */
  function letterLines(text, width) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) return;
      let line = '';
      words.forEach((w) => {
        if (line && (line + ' ' + w).length > (width || 42)) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
      });
      if (line) out.push(line);
    });
    return out;
  }

  /** decoys do quiz "em que dia tudo começou?": mesmo dia no mês seguinte e 11 dias antes (ou depois) */
  function quizOptions(start, now) {
    const mk = (dt, right) => {
      const o = { label: fmt.long(dt), day: dt.getDate(), month: MES3[dt.getMonth()], year: dt.getFullYear(), weekday: DIAS[dt.getDay()] };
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
    const img = (n) => ROOT + 'assets/img/' + n;
    const retro = (n) => ROOT + 'assets/retro/' + n;
    const book = (n) => ROOT + 'assets/livro/' + n;
    const url = photoResolver(opts, ROOT);
    const ch = cfg.chapters;
    const ex = cfg.extras || {};
    const c = cfg.couple, s = cfg.start, city = s.city || { name: '', uf: '', lat: -15, lng: -47, tz: 'America/Sao_Paulo' };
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
    if (START_INSTANT > now0) START_INSTANT = new Date(+now0);                  // dia 1 = hoje, sem hora: "12h" ainda não chegou
    const pool = cfg.photos || [];
    const byId = {}; pool.forEach((p) => { byId[p.id] = p; });

    // fotos por papel
    const photos = {};
    if (cfg.legacyStoryPhotos) {
      Object.keys(cfg.legacyStoryPhotos).forEach((k) => { const p = cfg.legacyStoryPhotos[k]; photos[k] = { src: url(p), alt: p.alt }; });
    } else {
      STORY_ROLES.forEach((role, i) => {
        const p = pool.length ? pool[i % pool.length] : null;
        photos[role] = { src: url(p), alt: p ? (p.alt || p.caption || `${c.from} e ${c.to}`) : `${c.from} e ${c.to}`, focus: focusStr(p && p.focus) };
      });
      pool.forEach((p) => { photos[p.id] = { src: url(p), alt: p.alt || p.caption || `${c.from} e ${c.to}`, focus: focusStr(p.focus) }; });
    }
    const photoKey = (id) => (id && photos[id]) ? id : (pool[0] && !cfg.legacyStoryPhotos ? pool[0].id : 'casal');

    // lugares
    const TODAY = (() => { const w = G.wallClock(now0, city.tz); return `${w.y}-${pad(w.m)}-${pad(w.d)}`; })();
    const clampDate = (dt) => (!dt || !C.validDate(dt)) ? s.date : dt > TODAY ? TODAY : dt;
    let places = (ch.places && ch.places.items || []).filter((p) => p.city).map((p) => ({
      name: p.city.name, uf: p.city.uf, spot: p.spot || '', date: clampDate(p.date || s.date), lat: p.city.lat, lng: p.city.lng,
      title: p.title || '', note: p.note || '', photo: photoKey(p.photo),
    }));
    if (!places.length) places = [{ name: city.name, uf: city.uf, spot: '', date: s.date, lat: city.lat, lng: city.lng, title: 'Onde tudo começou', note: '', photo: photoKey(pool[1] && pool[1].id) }];

    // linha do tempo e galeria
    let timeline = (ch.timeline && ch.timeline.items || []).filter((t) => t.date).map((t) => ({ date: clampDate(t.date), title: t.title || '', text: t.text || '', photo: photoKey(t.photo) }));
    if (!timeline.length) timeline = [{ date: s.date, title: 'O primeiro oi', text: s.detail || 'O dia em que tudo começou.', photo: photoKey(pool[1] && pool[1].id) }];
    timeline.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const gallery = cfg.legacyGallery ? C.clone(cfg.legacyGallery)
      : pool.slice(1, 7).map((p) => ({ key: p.id, title: (p.place || p.caption || '').split(' · ')[0].slice(0, 32), caption: (p.caption || '').toLocaleLowerCase('pt-BR'), date: p.date || s.date }));

    const sw = C.normalizeWord(cfg.secretWord.input || cfg.secretWord.display || cfg.secretWord.word);
    const initials = [initial(c.from), initial(c.to)];
    const years0 = G.elapsed(START_INSTANT, now0, city.tz).years;
    const months0 = G.elapsed(START_INSTANT, now0, city.tz).months;
    const days0 = G.elapsed(START_INSTANT, now0, city.tz).days;
    const roteiro = years0 >= 1 ? `${NUM[years0] || nf(years0)} ${years0 === 1 ? 'ano' : 'anos'} de vida real`
      : months0 >= 1 ? `${NUM[months0] || nf(months0)} ${months0 === 1 ? 'mês' : 'meses'} de vida real`
        : days0 >= 1 ? `${NUM[days0] || nf(days0)} ${days0 === 1 ? 'dia' : 'dias'} de vida real` : 'o primeiro dia de vida real';
    const uniq = []; places.forEach((p) => { if (uniq.indexOf(p.name) < 0) uniq.push(p.name); });
    const locations = ex.creditsLocations || uniq.slice(0, 4).join(' · ');
    const fun = (ch.credits && ch.credits.items || []).slice(0, 3);
    const YEAR = now0.getFullYear();
    const names = `${c.from} & ${c.to}`;
    const bpm = ex.heartBpm || 72;

    const anniversaries = C.clone(ANNIVERSARIES);
    for (let y = 11; y <= years0 + 1; y++) if (G.BODAS[y]) anniversaries.push({ years: y, name: G.BODAS[y], line: `${NUM[y] ? NUM[y][0].toUpperCase() + NUM[y].slice(1) : nf(y)} anos de nós.` });

    const D = {
      brand: 'Love Cupido',
      year: YEAR,
      title: `Retrospectiva ${YEAR}`,
      couple: {
        a: c.from, b: c.to, full: [c.fromFull || c.from, c.toFull || c.to],
        names, initials,
        from: c.from, to: c.to,
        city: city.name,
        cover: photos.casal.src,
        tagline: 'A história de vocês em minutos, lugares e momentos.',
      },
      start: START,
      startInstant: START_INSTANT,
      startLabel: fmt.long(START),
      dayOne: {
        date: START,
        time: time ? time.replace(':', 'h') : '',
        place: city.uf ? `${city.name}, ${city.uf}` : city.name,
        venue: s.venue || city.name,
        lat: city.lat, lng: city.lng,
        line: s.line || 'Um dia qualquer. Um oi meio sem jeito. E tudo mudou de lugar.',
        detail: s.detail || 'E, desde então, nenhum dia foi igual.',
        tz: city.tz,
      },
      song: {
        title: cfg.song.title, artist: cfg.song.artist || '',
        playlist: cfg.song.playlist || 'Eu escolho você todo dia',
        length: cfg.song.length || '3:00', seconds: cfg.song.seconds || 180,
        line: cfg.song.line || 'tocando agora · só pra vocês dois',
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
        kicker: 'Pergunta rápida',
        question: ch.quiz.question || 'Em que dia tudo começou?',
        options: quizOptions(START, now0),
        hint: 'Toque no ingresso certo',
        right: ch.quiz.right, wrong: ch.quiz.wrong,
      },
      secrets: (ch.secrets.items || []).map((x) => ({ front: x.front, text: x.text })),
      secretWord: {
        word: sw.word, display: sw.display, rows: 6,
        hint: cfg.secretWord.hint,
        win: cfg.secretWord.win,
        lose: cfg.secretWord.lose || `Era ${sw.display}. ${c.from ? 'Com amor, ' + c.from + '.' : ''}`.trim(),
      },
      wheel: { question: ch.wheel.question, hint: 'Toque na roleta para girar', options: (ch.wheel.options || []).map((o) => ({ label: capWords(o.label), line: o.line })) },
      christmas: { greeting: ch.christmas.greeting, tag: { to: c.to, from: c.from }, gifts: (ch.christmas.gifts || []).map((g) => ({ label: g.label, note: g.note })) },
      board: {
        title: 'Próximas paradas', header: 'PARTIDAS', time: time || '21:30',
        rows: (ch.board.rows || []).map((r, i) => ({ n: pad(i + 1), dest: capWords(r.dest), when: capWords(r.when), gate: BOARD_GATES[i % 3], status: BOARD_STATUS[i % 3], note: r.note })),
      },
      letter: { from: c.from, to: c.to, lines: letterLines(cfg.letter.text), sign: cfg.letter.sign || `Te amo, ${c.to}`, signed: !!String(cfg.letter.sign || '').trim() },
      club: {
        name: ch.club.name, since: fmt.short(START), number: `Nº ${initials.join('')}-${pad(START.getDate())}${pad(START.getMonth() + 1)}${String(START.getFullYear()).slice(2)}`,
        category: ch.club.category, validity: 'Para sempre', line: ch.club.line,
      },
      milestones: C.clone(MILESTONES),
      anniversaries,
      heart: { bpm, line: 'O coração de vocês, ao vivo' },
      cosmos: { line: 'E tudo isso aconteceu aqui, num cantinho da Via Láctea.', arm: ex.cosmosArm || 'Braço de Órion' },
      credits: [
        ['Uma produção de', c.from], ['Estrelando', c.to], ['Roteiro', roteiro], ['Trilha sonora', cfg.song.title], ['Locações', locations],
      ].concat(fun.map((f) => [f.role, f.name])).concat([['Love Cupido', 'apresenta']]),
      outro: { title: 'Em cartaz', from: `De ${c.from}, para ${c.to}`, next: 'Próxima sessão' },
      yearCard: { title: `O cartão de ${YEAR}`, line: 'O ano de vocês, num cartão só.' },
      summary: { title: 'Leve para os stories', share: `Retrospectiva ${YEAR} · ${names}`, link: 'lovecupido.com.br', again: 'Ver de novo', save: 'Salvar os pôsteres', copy: 'Copiar link' },
      enabled: Object.fromEntries(C.CHAPTERS.filter((x) => x.product === 'retro').map((x) => [x.id, !!(ch[x.id] && ch[x.id].on)])),
      config: input,
      fmt,
      n: null,
    };

    /* ---- chaves da integração (retrospectiva). D.custom = config de cliente (sem as fotos fixas do exemplo):
       as telas usam estas chaves só quando D.custom; o exemplo Bia & Léo continua com o que está escrito nelas. */
    const custom = !cfg.legacyStoryPhotos;
    D.custom = custom;
    const gram = (p, name) => p === 'ele' ? { o: 'o ', do: 'do ', pelo: 'pelo ', pro: 'pro ', ele: 'ele', dele: 'dele', nele: 'nele' }
      : p === 'ela' ? { o: 'a ', do: 'da ', pelo: 'pela ', pro: 'pra ', ele: 'ela', dele: 'dela', nele: 'nela' }
        : { o: '', do: 'de ', pelo: 'por ', pro: 'para ', ele: name, dele: 'de ' + name, nele: 'em ' + name };
    D.couple.toG = gram(c.toPronoun, c.to);
    D.couple.fromG = gram(c.fromPronoun, c.from);
    if (!String(cfg.song.title || '').trim()) { D.song.title = 'A nossa música'; D.song.none = true; }
    if (custom) {
      const ph = (key) => photos[key] || photos.casal;
      D.photoList = pool.map((p) => ({ id: p.id, src: url(p), alt: p.alt || p.caption || `${c.from} e ${c.to}`, focus: focusStr(p.focus), caption: p.caption || '', place: p.place || '', date: p.date || s.date }));
      if (!D.photoList.length) D.photoList = [{ id: 'casal', src: photos.casal.src, alt: photos.casal.alt, focus: '50% 50%', caption: '', place: '', date: s.date }];
      const PL = D.photoList;
      // momentos (s12/s13): até 9 fotos do cliente com legenda, lugar e data do editor
      D.moments = PL.slice(0, 9).map((p) => ({
        src: p.src, focus: p.focus, alt: p.alt, date: p.date,
        title: (p.place || '').split(' · ')[0].slice(0, 32) || (p.caption || '').slice(0, 32) || fmt.long(ymd(p.date)),
        note: p.caption || p.place || '',
      }));
      D.places.forEach((pl) => { const x = ph(pl.photo); pl.src = x.src; pl.focus = x.focus || '50% 50%'; pl.alt = x.alt; });
      D.timeline.forEach((t) => { const x = ph(t.photo); t.src = x.src; t.focus = x.focus || '50% 50%'; t.alt = x.alt; });
      D.christmas.gifts.forEach((g, i) => { const x = PL[(i + 1) % PL.length]; g.photo = x.src; g.focus = x.focus; g.alt = x.alt; });
      D.yearCard.photo = PL[0].src; D.yearCard.focus = PL[0].focus; D.yearCard.alt = PL[0].alt;
    }

    // "3 anos, 2 meses e 5 dias" sem as partes zeradas (cliente que começou há poucos dias); dia 1 = "hoje"
    function togetherText(t) {
      const parts = [[t.y, 'ano', 'anos'], [t.m, 'mês', 'meses'], [t.d, 'dia', 'dias']].filter((x) => x[0] > 0).map((x) => fmt.plural(x[0], x[1], x[2]));
      return !parts.length ? 'desde hoje' : parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' e ' + parts[parts.length - 1];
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
      const keep = (yy) => Math.max(6, Math.round(100 * Math.exp(-0.62 * Math.pow(yy, 0.75))));
      const steps = [{ label: 'Dia 1', left: 100 }].concat([[0.5, '6 meses'], [1, '1 ano'], [2, '2 anos']].filter((x) => years >= x[0]).map((x) => ({ label: x[1], left: keep(x[0]) })))
        .concat(t.y >= 3 ? [{ label: '3 anos', left: keep(3) }] : []).concat([{ label: 'hoje', left: keep(years) }]);
      const moonOut = (m) => ({ age: m.age, name: m.name, illumination: m.illumination, waxing: m.waxing, fraction: m.fraction, p: m.p, southern: m.southern, litSide: m.litSide });
      const seasonOut = (x) => ({ name: x.name, day: x.day, hemisphere: x.hemisphere, from: x.from, to: x.to });
      const w = G.wallClock(START_INSTANT, city.tz);
      return {
        now, ms, days, hours, minutes, seconds,
        weeks: Math.floor(days / 7), weekends: el.weekends,
        months: el.months, years: t.y, ymd: t,
        together: custom ? togetherText(t) : el.together,
        moons, seasons: Math.floor(days / 91.3106),
        laps: +years.toFixed(2),
        kmSpace: Math.round(days * 2572992),
        heartbeats: minutes * bpm,
        heartbeatsMi: Math.round(minutes * bpm / 1e6),
        songPlays: Math.round(days * 0.87),
        routeKm: G.routeKm(D.places),
        percentile: { steps, top: steps[steps.length - 1].left },
        dayOne: {
          weekday: DIAS[w.weekday],
          weekdayShort: DIAS[w.weekday].split('-')[0],
          dayOfYear: G.dayOfYear(w),
          moon: moonOut(G.moonPhase(START_INSTANT, city.lat)),
          season: seasonOut(G.season(START_INSTANT, city.lat)),
          label: fmt.long(START),
        },
        today: { moon: moonOut(G.moonPhase(now, city.lat)), season: seasonOut(G.season(now, city.lat)) },
        anniversary: { current: ann, next: nextAnn, nextDate: next, nextYears, daysLeft: Math.ceil((next - nowW) / DAY) },
        milestones: D.milestones.map((m) => ({ ...m, date: new Date(START.getTime() + m.days * DAY), reached: days >= m.days })),
        milestonesReached: D.milestones.filter((m) => days >= m.days).length,
        // extras para telas futuras (céu real, calendário, próximo marco)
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

  /* ================================================================== livro (LCBookData) */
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
      const o = { key, src: url(p), aspect: p.aspect || '4:5', date: p.date || cfg.start.date, focus: focusStr(p.focus), caption: p.caption || '', place: p.place || '', alt: p.alt || p.caption || `${c.from} e ${c.to}` };
      const q = o.date.split('-').map(Number); o.dt = new Date(q[0], q[1] - 1, q[2], 12);
      return o;
    };
    if (cfg.legacyStoryPhotos) {          // exemplo: ids das fotos = chaves do livro
      pool.forEach((p) => { const o = mkPic(p, p.id); pics[p.id] = o; picList.push(o); });
    } else if (pool.length) {
      pool.forEach((p, i) => { const o = mkPic(p, BOOK_KEYS[i] || p.id); picList.push(o); pics[p.id] = o; });
      BOOK_KEYS.forEach((k, i) => { if (!pics[k]) pics[k] = picList[i % picList.length]; });   // toda chave usada pelas páginas existe
    }

    const by = (cfg.couple.fromPronoun === 'ela') ? 'pela' : (cfg.couple.fromPronoun === 'ele') ? 'pelo' : 'por';
    const items = (id, f) => (ch[id] && ch[id].items || []).map(f);
    const B = {
      art: {
        farol: art('farol.jpg'), aviao: art('aviao.jpg'), ceu: art('ceu.jpg'), lua: art('lua.jpg'), jardim: art('jardim.jpg'),
        buque: art('buque.jpg'), mural: art('mural.jpg'), varal: art('varal.jpg'), lanternas: art('lanternas.jpg'), estrada: art('estrada.jpg'),
        quarto: bk('quarto-noite.jpg'), mesa: bk('mesa-luz.jpg'), ponte: bk('ponte.jpg'), colina: bk('colina-arvore.jpg'),
        parque: bk('parque-noite.jpg'), natal: bk('janela-natal.jpg'),
      },
      dedication: { to: c.to, from: c.from, line: ex.dedicationLine || `escrito e guardado ${by} ${c.from}`, copy: 'Exemplar único · 1 de 1' },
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
        // a0 = resposta certa no editor; posição final: a guardada (exemplo) ou uma posição estável por pergunta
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
      closing: { line: ex.closingLine || 'Ainda tem muita página em branco. Que bom que é com você.', credit: 'Encadernado com carinho pela Love Cupido' },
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

  /** Instala os dois objetos como globais (o que os presentes leem hoje). */
  function install(cfg, opts) {
    const S = toStories(cfg, opts);
    const B = toBook(cfg, opts, S);
    if (typeof window !== 'undefined') { window.LCStoriesData = S; window.LCBookData = B; }
    return { stories: S, book: B };
  }

  return { toStories, toBook, install, letterLines, quizOptions, STORY_ROLES, BOOK_KEYS, fmt };
});
