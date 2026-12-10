/* Love Cupido · gift builder · modelo de configuração do presente
   Um único JSON descreve o presente que o cliente monta em criar.html. As duas experiências
   (retrospectiva em stories e livro ilustrado) passam a ler este JSON via js/gift/adapter.js.

   Regras do modelo
   - Só guarda o que o cliente digitou/escolheu (E) e os textos sugeridos que ele pode editar (S).
     Tudo o que dá para calcular (contadores, lua, estação, bodas, céu…) fica em js/gift/derive.js (D).
   - Textos sugeridos podem ter marcadores: {de} (quem dá), {para} (quem recebe), {cidade} (cidade do dia 1),
     {nele} ("nele" / "nela" / "em <nome>"). O adaptador troca os marcadores na hora de montar o presente.
   - Fotos: só referências. As imagens do cliente ficam no IndexedDB (js/gift/store.js), as do exemplo são URLs do site.
   - demo() devolve o casal de exemplo (Bia & Léo) com os mesmos valores de js/stories/data.js e js/book/data.js.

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
    retro: { id: 'retro', label: 'Story Recap', sub: 'a movie in stories, screen by screen', photoMin: 1, photoMax: 10, photoRec: 10, letterMax: 1600 },
    livro: { id: 'livro', label: 'Love Book', sub: 'an illustrated book to flip through', photoMin: 1, photoMax: 23, photoRec: 12, letterMax: 900 },
    both: { id: 'both', label: 'Story Recap + Love Book', sub: 'the recap and the book, in one link', photoMin: 1, photoMax: 23, photoRec: 12, letterMax: 900 },
  };
  const productAlias = (p) => ({ filme: 'retro', retro: 'retro', retrospectiva: 'retro', recap: 'retro', 'story-recap': 'retro', stories: 'retro', livro: 'livro', album: 'livro', book: 'livro', 'love-book': 'livro', both: 'both', ambos: 'both', 'os-dois': 'both', dois: 'both' })[String(p || '').toLowerCase()] || null;
  const hasRetro = (cfg) => cfg.product === 'retro' || cfg.product === 'both';
  const hasLivro = (cfg) => cfg.product === 'livro' || cfg.product === 'both';

  /* ------------------------------------------------------------------ cities (local list, no network) */
  const NY = 'America/New_York', CH = 'America/Chicago', DN = 'America/Denver', LA = 'America/Los_Angeles';
  /* [name, state or country, lat, lng, IANA time zone, country code (omitted: Brazil if the 2nd item is a 2-letter code, else the country name)] */
  const CITIES = [
    ['New York', 'NY', 40.7128, -74.006, NY, 'US'], ['Los Angeles', 'CA', 34.0522, -118.2437, LA, 'US'], ['Chicago', 'IL', 41.8781, -87.6298, CH, 'US'],
    ['Houston', 'TX', 29.7604, -95.3698, CH, 'US'], ['Dallas', 'TX', 32.7767, -96.797, CH, 'US'], ['Austin', 'TX', 30.2672, -97.7431, CH, 'US'],
    ['San Antonio', 'TX', 29.4241, -98.4936, CH, 'US'], ['Phoenix', 'AZ', 33.4484, -112.074, 'America/Phoenix', 'US'], ['Philadelphia', 'PA', 39.9526, -75.1652, NY, 'US'],
    ['San Diego', 'CA', 32.7157, -117.1611, LA, 'US'], ['San Francisco', 'CA', 37.7749, -122.4194, LA, 'US'], ['San Jose', 'CA', 37.3382, -121.8863, LA, 'US'],
    ['Seattle', 'WA', 47.6062, -122.3321, LA, 'US'], ['Portland', 'OR', 45.5152, -122.6784, LA, 'US'], ['Las Vegas', 'NV', 36.1699, -115.1398, LA, 'US'],
    ['Denver', 'CO', 39.7392, -104.9903, DN, 'US'], ['Salt Lake City', 'UT', 40.7608, -111.891, DN, 'US'], ['Boston', 'MA', 42.3601, -71.0589, NY, 'US'],
    ['Washington', 'DC', 38.9072, -77.0369, NY, 'US'], ['Atlanta', 'GA', 33.749, -84.388, NY, 'US'], ['Miami', 'FL', 25.7617, -80.1918, NY, 'US'],
    ['Orlando', 'FL', 28.5384, -81.3789, NY, 'US'], ['Tampa', 'FL', 27.9506, -82.4572, NY, 'US'], ['Charlotte', 'NC', 35.2271, -80.8431, NY, 'US'],
    ['Nashville', 'TN', 36.1627, -86.7816, CH, 'US'], ['New Orleans', 'LA', 29.9511, -90.0715, CH, 'US'], ['Minneapolis', 'MN', 44.9778, -93.265, CH, 'US'],
    ['Detroit', 'MI', 42.3314, -83.0458, NY, 'US'], ['Pittsburgh', 'PA', 40.4406, -79.9959, NY, 'US'], ['Honolulu', 'HI', 21.3069, -157.8583, 'Pacific/Honolulu', 'US'],
    ['Anchorage', 'AK', 61.2181, -149.9003, 'America/Anchorage', 'US'],
    ['Toronto', 'Canada', 43.6532, -79.3832, 'America/Toronto'], ['Vancouver', 'Canada', 49.2827, -123.1207, 'America/Vancouver'],
    ['Mexico City', 'Mexico', 19.4326, -99.1332, 'America/Mexico_City'], ['Cancun', 'Mexico', 21.1619, -86.8515, 'America/Cancun'],
    ['London', 'United Kingdom', 51.5074, -0.1278, 'Europe/London'], ['Dublin', 'Ireland', 53.3498, -6.2603, 'Europe/Dublin'],
    ['Paris', 'France', 48.8566, 2.3522, 'Europe/Paris'], ['Rome', 'Italy', 41.9028, 12.4964, 'Europe/Rome'], ['Milan', 'Italy', 45.4642, 9.19, 'Europe/Rome'],
    ['Barcelona', 'Spain', 41.3874, 2.1686, 'Europe/Madrid'], ['Madrid', 'Spain', 40.4168, -3.7038, 'Europe/Madrid'], ['Lisbon', 'Portugal', 38.7223, -9.1393, 'Europe/Lisbon'],
    ['Berlin', 'Germany', 52.52, 13.405, 'Europe/Berlin'], ['Amsterdam', 'Netherlands', 52.3676, 4.9041, 'Europe/Amsterdam'],
    ['Buenos Aires', 'Argentina', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'], ['Rio de Janeiro', 'Brazil', -22.9068, -43.1729, 'America/Sao_Paulo'],
    ['Sao Paulo', 'Brazil', -23.5505, -46.6333, 'America/Sao_Paulo'], ['Tokyo', 'Japan', 35.6762, 139.6503, 'Asia/Tokyo'], ['Sydney', 'Australia', -33.8688, 151.2093, 'Australia/Sydney'],
  ].map(([name, uf, lat, lng, tz, cc]) => ({ name, uf, lat, lng, tz, country: cc || (uf.length === 2 ? 'BR' : uf) }));
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const cityLabel = (c) => c ? `${c.name}${c.uf ? (c.country === 'BR' || c.country === 'US' ? ', ' : ' · ') + c.uf : ''}` : '';
  function searchCities(q, limit) {
    const f = fold(q).replace(/,.*$/, '').trim();
    if (!f) return [];
    const starts = [], has = [];
    CITIES.forEach((c) => { const n = fold(c.name); if (n.startsWith(f)) starts.push(c); else if (n.includes(f) || fold(c.uf) === f) has.push(c); });
    return starts.concat(has).slice(0, limit || 8);
  }
  const findCity = (label) => CITIES.find((c) => fold(cityLabel(c)) === fold(label) || fold(c.name) === fold(label)) || null;

  /* ------------------------------------------------------------------ secret word
     "What do you love most about them?": a single word, 4 to 8 letters. Accents and ç fold to the base letter
     in the game (GUARANÁ → GUARANA); the accented form stays in display for the reveal. */
  const WORD_MIN = 4, WORD_MAX = 8;
  function normalizeWord(input) {
    const raw = String(input || '').trim();
    const display = raw.toLocaleUpperCase('en-US');
    const word = display.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ç/g, 'C');
    let error = null;
    if (!raw) error = 'Write a word.';
    else if (/\s/.test(raw)) error = 'It has to be a single word, with no spaces.';
    else if (!/^[A-Z]+$/.test(word)) error = 'Letters only (accents are fine). No numbers, hyphens or symbols.';
    else if (word.length < WORD_MIN) error = `${WORD_MIN - word.length === 1 ? '1 letter short' : `${WORD_MIN - word.length} letters short`}: the game needs ${WORD_MIN} to ${WORD_MAX}.`;
    else if (word.length > WORD_MAX) error = `${word.length - WORD_MAX} ${word.length - WORD_MAX === 1 ? 'letter' : 'letters'} too long: the max is ${WORD_MAX}.`;
    return { ok: !error, word, display, length: word.length, error };
  }

  /* ------------------------------------------------------------------ pronouns and placeholders */
  function pron(cfg) {
    const p = (cfg.couple && cfg.couple.toPronoun) || 'neutro';
    const to = (cfg.couple && cfg.couple.to) || '';
    return p === 'ele' ? { nele: 'him', dele: 'his', o: '', ele: 'he' }
      : p === 'ela' ? { nele: 'her', dele: 'her', o: '', ele: 'she' }
        : { nele: to || 'the one you love', dele: to ? `${to}'s` : 'the one you love\'s', o: '', ele: to || 'the one you love' };
  }
  /** Swaps {de} {para} {cidade} {nele} {dele} in a text (or recursively in objects/lists). */
  function fill(value, cfg) {
    if (value == null) return value;
    if (Array.isArray(value)) return value.map((v) => fill(v, cfg));
    if (typeof value === 'object') { const o = {}; Object.keys(value).forEach((k) => { o[k] = fill(value[k], cfg); }); return o; }
    if (typeof value !== 'string' || value.indexOf('{') < 0) return value;
    const c = cfg.couple || {}, P = pron(cfg), city = cfg.start && cfg.start.city ? cfg.start.city.name : '';
    return value.replace(/\{de\}/g, c.from || 'me').replace(/\{para\}/g, c.to || 'you').replace(/\{cidade\}/g, city || 'our city')
      .replace(/\{nele\}/g, P.nele).replace(/\{dele\}/g, P.dele);
  }

  /* ------------------------------------------------------------------ capítulos opcionais
     Catálogo usado pelo editor (cartões "pronto" com liga/desliga + edição) e pelo adaptador.
     fields: campos de cada item (lista) ou do formulário. Tipos: text, textarea, number, date, city, select, photo.
     feeds: onde o dado entra nos presentes (stories d.* / livro d.book.*), para a fase de integração. */
  const CHAPTERS = [
    // ---- Story Recap
    { id: 'timeline', product: 'retro', title: 'Timeline', blurb: 'The moments that shaped you two, in order.', effort: '1 moment is enough · ~3 min', feeds: 'timeline[], gallery[]',
      list: true, min: 1, max: 8, item: [{ k: 'date', label: 'Date', type: 'date' }, { k: 'title', label: 'Title', type: 'text', max: 40 }, { k: 'text', label: 'What happened', type: 'textarea', max: 120 }, { k: 'photo', label: 'Photo', type: 'photo' }] },
    { id: 'quiz', product: 'retro', title: 'Day 1 quiz', blurb: 'Opens the gift with a challenge: what day did it all begin?', effort: 'comes ready · the options come from the date', feeds: 'quiz.*',
      fields: [{ k: 'question', label: 'Question', type: 'text', max: 60 }, { k: 'right', label: 'When they get it right', type: 'text', max: 90 }, { k: 'wrong', label: 'When they get it wrong', type: 'text', max: 60 }] },
    { id: 'secrets', product: 'retro', title: 'Just between us', blurb: 'Three flipped cards with things only the two of you know.', effort: '3 sentences · ~2 min', feeds: 'secrets[]',
      list: true, min: 3, max: 3, item: [{ k: 'front', label: 'Front of the card', type: 'text', max: 40 }, { k: 'text', label: 'The secret', type: 'textarea', max: 120 }] },
    { id: 'places', product: 'retro', title: 'Our places', blurb: 'A map with your route, city by city.', effort: '1 to 12 places · ~3 min', feeds: 'places[], n.routeKm, credits Locações',
      list: true, min: 1, max: 12, item: [{ k: 'city', label: 'City or place', type: 'city' }, { k: 'spot', label: 'Neighborhood or spot', type: 'text', max: 40 }, { k: 'date', label: 'When', type: 'date' }, { k: 'title', label: 'Title', type: 'text', max: 60 }, { k: 'note', label: 'One sentence', type: 'textarea', max: 100 }, { k: 'photo', label: 'Photo', type: 'photo' }] },
    { id: 'wheel', product: 'retro', title: 'Date night wheel', blurb: 'Spin it to pick your next date.', effort: 'comes ready · edit if you like', feeds: 'wheel.*',
      fields: [{ k: 'question', label: 'Question', type: 'text', max: 40 }], list: true, listKey: 'options', min: 6, max: 6, item: [{ k: 'label', label: 'Activity', type: 'text', max: 10 }, { k: 'line', label: 'Line', type: 'text', max: 70 }] },
    { id: 'christmas', product: 'retro', title: 'Presents under the tree', blurb: 'Three little boxes under the tree, each holding a promise.', effort: 'comes ready · ~2 min', feeds: 'christmas.*', seasonal: true,
      fields: [{ k: 'greeting', label: 'Message', type: 'text', max: 40 }], list: true, listKey: 'gifts', min: 3, max: 3, item: [{ k: 'label', label: 'Present', type: 'text', max: 50 }, { k: 'note', label: 'Little note', type: 'text', max: 60 }] },
    { id: 'board', product: 'retro', title: 'Next stops', blurb: 'A departure board with your plans.', effort: '3 plans · ~2 min', feeds: 'board.rows[]',
      list: true, listKey: 'rows', min: 3, max: 3, item: [{ k: 'dest', label: 'Plan', type: 'text', max: 18 }, { k: 'when', label: 'When', type: 'text', max: 10 }, { k: 'note', label: 'Detail', type: 'text', max: 80 }] },
    { id: 'club', product: 'retro', title: 'Couple\'s membership card', blurb: 'Members since day 1, with a number and an expiration date.', effort: 'comes ready', feeds: 'club.*',
      fields: [{ k: 'name', label: 'Club name', type: 'text', max: 30 }, { k: 'category', label: 'Category', type: 'text', max: 20 }, { k: 'line', label: 'Line', type: 'textarea', max: 110 }] },
    { id: 'credits', product: 'retro', title: 'End credits', blurb: 'The end of the movie: who did the costumes, the special effects, the thank-yous.', effort: '3 funny lines · ~1 min', feeds: 'credits[5..7]',
      list: true, min: 3, max: 3, item: [{ k: 'role', label: 'Credit', type: 'text', max: 24 }, { k: 'name', label: 'Goes to', type: 'text', max: 50 }] },
    // ---- Love Book
    { id: 'reasons', product: 'livro', title: 'Garden of reasons', blurb: 'Seven flowers, seven “because…”.', effort: '7 sentences · ~3 min', feeds: 'book.reasons[7] (p07–p08)',
      list: true, min: 7, max: 7, item: [{ k: 'text', label: 'Because…', type: 'text', max: 90 }] },
    { id: 'dictionary', product: 'livro', title: 'Our dictionary', blurb: 'Words that mean something else to the two of you.', effort: '6 entries · ~3 min', feeds: 'book.dictionary[] (p15)',
      list: true, min: 6, max: 6, item: [{ k: 'word', label: 'Word', type: 'text', max: 16 }, { k: 'cls', label: 'Part of speech', type: 'text', max: 6 }, { k: 'def', label: 'Definition', type: 'text', max: 80 }] },
    { id: 'dates', product: 'livro', title: 'Date ideas for two', blurb: 'Eight postcards of dates to live.', effort: 'comes ready', feeds: 'book.dates[] (p17–p18)',
      list: true, min: 8, max: 8, item: [{ k: 'title', label: 'Date idea', type: 'text', max: 40 }, { k: 'note', label: 'Detail', type: 'text', max: 70 }] },
    { id: 'jar', product: 'livro', title: 'Jar of reasons', blurb: 'Little notes to pull from the jar, one at a time.', effort: '8 short lines', feeds: 'book.jar[] (p21)',
      list: true, min: 8, max: 8, item: [{ k: 'text', label: 'Note', type: 'text', max: 70 }] },
    { id: 'envelopes', product: 'livro', title: 'Open when…', blurb: 'Six envelopes for all the right days.', effort: 'comes ready · ~3 min to tweak', feeds: 'book.envelopes[] (p23)',
      list: true, min: 6, max: 6, item: [{ k: 'when', label: 'Open when', type: 'text', max: 44 }, { k: 'text', label: 'Inside the envelope', type: 'textarea', max: 120 }] },
    { id: 'prizes', product: 'livro', title: 'Scratch-offs', blurb: 'Four hidden prizes to scratch off with your finger.', effort: 'comes ready', feeds: 'book.prizes[] (p25)',
      list: true, min: 4, max: 4, item: [{ k: 'title', label: 'Prize', type: 'text', max: 40 }, { k: 'note', label: 'Fine print', type: 'text', max: 40 }] },
    { id: 'lantern', product: 'livro', title: 'What the dark keeps', blurb: 'Eight secrets that only show up under the flashlight.', effort: '8 sentences · ~3 min', feeds: 'book.secrets[] (p27–p28)',
      list: true, min: 8, max: 8, item: [{ k: 'text', label: 'Secret', type: 'text', max: 80 }] },
    { id: 'nextPlaces', product: 'livro', title: 'Where we\'re going next', blurb: 'Four destinations you have yet to discover together.', effort: '4 places · ~2 min', feeds: 'book.nextPlaces[] (p30), board',
      list: true, min: 4, max: 4, item: [{ k: 'name', label: 'Destination', type: 'text', max: 24 }, { k: 'note', label: 'What to do there', type: 'text', max: 60 }, { k: 'when', label: 'When', type: 'text', max: 10 }] },
    { id: 'coupons', product: 'livro', title: 'Prize counter', blurb: 'Coupons you trade for arcade tokens.', effort: 'comes ready', feeds: 'book.coupons[] (p32)',
      list: true, min: 4, max: 4, item: [{ k: 'cost', label: 'Tokens', type: 'number', min: 1, max: 20 }, { k: 'title', label: 'Coupon', type: 'text', max: 32 }] },
    { id: 'coupleQuiz', product: 'livro', title: 'Who knows who?', blurb: 'Five questions about the two of you, with three answers each.', effort: '5 questions · ~4 min', feeds: 'book.quiz[] (p34)',
      list: true, min: 5, max: 5, item: [{ k: 'q', label: 'Question', type: 'text', max: 80 }, { k: 'a0', label: 'Right answer', type: 'text', max: 30 }, { k: 'a1', label: 'Wrong answer 1', type: 'text', max: 30 }, { k: 'a2', label: 'Wrong answer 2', type: 'text', max: 30 }] },
    { id: 'year', product: 'livro', title: 'Next year\'s calendar', blurb: 'A plan for every month, with birthdays marked.', effort: '12 plans · ~4 min', feeds: 'book.year[12] (p37–p38)',
      fields: [{ k: 'birthdayFrom', label: '{de}\'s birthday (dd/mm)', type: 'text', max: 5, placeholder: 'dd/mm' }, { k: 'birthdayTo', label: '{para}\'s birthday (dd/mm)', type: 'text', max: 5, placeholder: 'dd/mm' }],
      list: true, min: 12, max: 12, item: [{ k: 'text', label: 'Plan for the month', type: 'text', max: 50 }], monthLabels: true },
    { id: 'capsule', product: 'livro', title: 'Time capsule', blurb: 'Four things saved to open ten years from now.', effort: 'comes ready', feeds: 'book.capsule[] (p39–p40)',
      list: true, min: 4, max: 4, item: [{ k: 'item', label: 'Item', type: 'text', max: 40 }, { k: 'note', label: 'Detail', type: 'text', max: 40 }] },
    { id: 'story', product: 'livro', title: 'Once upon a time', blurb: 'Your story told in four pop-up book scenes.', effort: '4 sentences · ~2 min', feeds: 'book.story[] (p41)',
      list: true, min: 4, max: 4, item: [{ k: 'text', label: 'Scene', type: 'text', max: 90 }] },
    { id: 'question', product: 'livro', title: 'One question', blurb: 'A yes-or-yes question at the end of the book.', effort: 'comes ready', feeds: 'book.question (p42)',
      fields: [{ k: 'q', label: 'Question', type: 'text', max: 80 }, { k: 'yes', label: 'Yes button', type: 'text', max: 20 }, { k: 'no', label: 'No button (it runs away from the finger)', type: 'text', max: 12 }, { k: 'after', label: 'After the yes', type: 'text', max: 60 }] },
    { id: 'clauses', product: 'livro', title: 'Love contract', blurb: 'Five clauses to sign with your finger.', effort: 'comes ready', feeds: 'book.clauses[] (p43)',
      list: true, min: 5, max: 5, item: [{ k: 'text', label: 'Clause', type: 'text', max: 110 }] },
    { id: 'padlock', product: 'livro', title: 'Love lock on the bridge', blurb: 'Your initials on a padlock, and the key tossed into the sea.', effort: 'comes ready', feeds: 'book.padlock (p44)',
      fields: [{ k: 'line', label: 'Line', type: 'text', max: 70 }] },
  ];
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;
  const chaptersFor = (product) => CHAPTERS.filter((c) => product === 'both' || c.product === product);

  /* ------------------------------------------------------------------ suggested texts (S) for people starting from scratch */
  const T = (arr) => arr.map((text) => ({ text }));
  function chapterDefaults() {
    return {
      timeline: { on: true, items: [] },             // filled with day 1 + photos once the customer reaches "ready"
      quiz: { on: true, question: 'What day did it all begin?', right: 'You got it! That\'s the day that changed everything.', wrong: 'Close… try again.' },
      secrets: { on: true, items: [
        { front: 'I love it when you…', text: 'make that face that says you\'re up to something.' },
        { front: 'So us…', text: 'picking a movie for half an hour and falling asleep in the first ten minutes.' },
        { front: 'I\'ll never forget…', text: 'the way you smiled the first time we met.' },
      ] },
      places: { on: true, items: [] },               // starts with the day 1 city
      wheel: { on: true, question: 'Where are we going today?', options: [
        { label: 'MOVIES', line: 'Sweet popcorn and a hand gripping mine at the scary parts.' },
        { label: 'BEACH', line: 'Toes in the sand and the sun slowly going down.' },
        { label: 'PIZZA', line: 'Half and half, like always.' },
        { label: 'COUCH', line: 'Blanket, a show, and phones on silent.' },
        { label: 'STROLL', line: 'Wandering with no plan and stopping wherever we feel like.' },
        { label: 'DINNER', line: 'A table for two and talking until they close.' },
      ] },
      christmas: { on: false, greeting: 'Merry Christmas, my love', gifts: [
        { label: 'Breakfast in bed once a month', note: 'with everything you like, no rush' },
        { label: 'A surprise outing', note: 'all I can say is: clear your whole day' },
        { label: 'Another year of us', note: 'this one won\'t fit in any box' },
      ] },
      board: { on: true, rows: [
        { dest: 'TRAVEL TOGETHER', when: 'SOON', note: 'One small suitcase, no itinerary and a lot of photos.' },
        { dest: 'MOVE IN TOGETHER', when: 'SOMEDAY', note: 'A little place of our own, with all our mess.' },
        { dest: 'ANOTHER YEAR', when: 'ALWAYS', note: 'And another one after that, and another after that.' },
      ] },
      club: { on: true, name: 'The Inseparables Club', category: 'Inseparable', line: 'Choosing each other every day. And this card has no expiration date.' },
      credits: { on: true, items: [
        { role: 'Costume design', name: 'that sweatshirt that never came back' },
        { role: 'Special effects', name: '{para}\'s smile in the morning' },
        { role: 'Special thanks', name: 'whoever introduced us' },
      ] },
      reasons: { on: true, items: T([
        'Because you laugh before you finish your own jokes.', 'Because your hugs are exactly the right size.', 'Because you remember the details I never even mention.',
        'Because on a bad day you don\'t try to fix it: you just stay.', 'Because with you even waiting in line feels like an outing.', 'Because you make me want to be better.', 'Because it\'s you. Simple as that.',
      ]) },
      dictionary: { on: true, items: [
        { word: 'home', cls: 'n.', def: 'anywhere you are, in pajamas.' },
        { word: 'Sunday', cls: 'n.', def: 'the official day of doing nothing, together.' },
        { word: 'miss you', cls: 'phr.', def: 'what I feel when you step out to grab coffee.' },
        { word: 'always', cls: 'adv.', def: 'how long I want to stay by your side.' },
        { word: 'good morning', cls: 'phr.', def: 'the first text on my phone, every day.' },
        { word: 'us', cls: 'pron.', def: 'you and me, in any order.' },
      ] },
      dates: { on: true, items: [
        { title: 'Sunset with popcorn', note: 'and applause when it ends, as tradition demands.' }, { title: 'Fondue night at home', note: 'whoever drops the strawberry does the dishes.' },
        { title: 'Early-morning farmers market', note: 'coming home with more fruit than the fridge can hold.' }, { title: 'A short hike', note: 'light backpack, and sunscreen remembered this time.' },
        { title: 'Movie at the seven o\'clock show', note: 'chocolate smuggled in the bag.' }, { title: 'Dance class', note: 'stepping on your toes with lots of love.' },
        { title: 'Breakfast in bed', note: 'warm pastries and zero rush.' }, { title: 'A night without phones', note: 'just us, a deck of cards and that playlist.' },
      ] },
      jar: { on: true, items: T([
        'You make me want to be kind to the world.', 'Your scent on my jacket.', 'Your “good morning” when you\'re still asleep.', 'You always leave the last bite for me.',
        'Your laugh in the middle of a movie.', 'You listen to me even when I talk nonstop.', 'Your “it\'ll work out” that always does.', 'You dance badly and dance anyway.',
      ]) },
      envelopes: { on: true, items: [
        { when: 'Open when you miss me', text: 'Close your eyes and remember our last hug. There: I\'m right here.' },
        { when: 'Open when the day is hard', text: 'You\'ve gotten through worse, and I was by your side. I still am. Breathe.' },
        { when: 'Open when you need a laugh', text: 'Remember that time we couldn\'t stop laughing? You\'re allowed to laugh again.' },
        { when: 'Open when you can\'t sleep', text: 'Count with me: one kiss, two kisses, three kisses… asleep yet?' },
        { when: 'Open when we fight', text: 'I already miss you. We always find our way back to the same place: each other.' },
        { when: 'Open when you want to know if I love you', text: 'Yes. Yesterday, today, and the day of your worst joke.' },
      ] },
      prizes: { on: true, items: [
        { title: 'Good for a head scratch with no time limit', note: 'valid even on game day' }, { title: 'Good for picking the movie', note: 'no complaints allowed' },
        { title: 'Good for a surprise dinner', note: 'I\'ll book it, you just show up' }, { title: 'Good for a whole day of yes', note: 'within reason. maybe.' },
      ] },
      lantern: { on: true, items: T([
        'I kept a screenshot of your first message.', 'I rehearse what I\'ll tell you before I fall asleep.', 'I smile to myself when I think of you.', 'I already know the name of our first pet.',
        'I sleep better next to you.', 'I kept a little something from our first date.', 'I tell everyone about you.', 'I\'d choose you again, anywhere.',
      ]) },
      nextPlaces: { on: true, items: [
        { name: 'Lisbon', note: 'custard tarts and the yellow trams', when: 'someday' }, { name: 'Maui', note: 'snorkeling with sea turtles', when: 'someday' },
        { name: 'Buenos Aires', note: 'tango (you promised to try)', when: 'soon' }, { name: 'Banff', note: 'hot cocoa and real cold', when: 'winter' },
      ] },
      coupons: { on: true, items: [{ cost: 3, title: '10-minute massage' }, { cost: 5, title: 'Breakfast in bed' }, { cost: 8, title: 'Game night with pizza' }, { cost: 12, title: 'Surprise weekend' }] },
      coupleQuiz: { on: true, items: [
        { q: 'Who said “I love you” first?', a0: '{de}', a1: '{para}', a2: 'Both at once' },
        { q: 'Who takes longer to get ready?', a0: '{para}', a1: '{de}', a2: 'Too close to call' },
        { q: 'Which city did it all start in?', a0: '{cidade}', a1: 'On another planet', a2: 'In a dream' },
        { q: 'What\'s your favorite thing to do together?', a0: 'Couch and a movie', a1: 'Waking up early', a2: 'Waiting in line at the DMV' },
        { q: 'Who picks the restaurant?', a0: '{de}, after a lot of debate', a1: '{para}, no debate', a2: 'Rock, paper, scissors' },
      ] },
      year: { on: true, birthdayFrom: '', birthdayTo: '', items: T([
        'Start the year snuggled up', 'A Valentine\'s date night', 'Celebrate our anniversary', 'A long weekend away from it all', 'Learn a new recipe', 'Fourth of July fireworks',
        'Vacation: where to?', 'A picnic in the park', 'Plant something that survives', 'See that band live', 'Horror movie marathon', 'The holidays with the people we love',
      ]) },
      capsule: { on: true, items: [{ item: 'a movie ticket', note: 'crumpled from being kept so long' }, { item: 'a photo of us', note: 'the silliest one of all' }, { item: 'a note', note: 'written on our first date' }, { item: 'a letter to us in 10 years', note: 'open only way down the road' }] },
      story: { on: true, items: T([
        'Once upon a time there was an ordinary day, in {cidade}.', 'Two people looked at each other, and neither knew what was coming.', 'One date became two, which became every day.', 'And ever since, the story has been written by four hands.',
      ]) },
      question: { on: true, q: '{para}, will you write the rest of this book with me?', yes: 'Yes, every day', no: 'No', after: 'I knew it. Signed and sealed.' },
      clauses: { on: true, items: T([
        'The party of the first part, {de}, agrees to split the last slice, under protest.', 'The party of the second part, {para}, agrees to laugh at {de}\'s jokes, including the repeats.',
        'Rainy Sundays are a national holiday inside this home.', 'Fights end before bedtime, or at the latest at breakfast.', 'This contract renews automatically, every day, with no penalty and no end date.',
      ]) },
      padlock: { on: true, line: 'Locked. We\'re tossing the key into the sea.' },
    };
  }

  /* ------------------------------------------------------------------ rascunho em branco */
  function blank(product) {
    const p = productAlias(product) || 'both';
    return {
      schema: SCHEMA_VERSION,
      product: p,
      couple: { from: '', to: '', fromFull: '', toFull: '', fromPronoun: 'neutro', toPronoun: 'neutro' },
      start: { date: '', time: '', city: null, venue: '', line: '', detail: '' },
      song: { title: '', artist: '', url: '', length: '', seconds: 0, audio: null, playlist: 'I choose you every day', line: 'now playing · just for the two of you' },
      photos: [],
      letter: { text: '', sign: '' },
      secretWord: { input: '', word: '', display: '', hint: 'What do I love most about {nele}?', win: 'You got it! That\'s what I love most about {nele}.', lose: '' },
      chapters: chapterDefaults(),
      meta: { createdAt: new Date().toISOString(), demo: false },
    };
  }

  /* ------------------------------------------------------------------ exemplo: Bia & Léo (= js/stories/data.js + js/book/data.js) */
  function demo() {
    const c = blank('both');
    c.couple = { from: 'Bia', to: 'Léo', fromFull: 'Beatriz', toFull: 'Leonardo', toPronoun: 'ele' };
    c.start = {
      date: '2023-03-14', time: '21:30',
      city: { name: 'Salvador', uf: 'BA', country: 'BR', lat: -13.0108, lng: -38.4906, tz: 'America/Bahia' },
      venue: 'a festa da Carol, no Rio Vermelho',
      line: 'Uma festa qualquer. Um oi meio sem jeito. E tudo mudou de lugar.',
      detail: 'Você derrubou guaraná no meu tênis e pediu desculpa umas cinco vezes.',
    };
    c.song = { title: 'A nossa música', artist: 'Caixinha de música · Love Cupido', url: '', length: '3:02', seconds: 182, audio: { src: 'assets/audio/musica.mp3', store: 'url' }, playlist: 'Eu escolho você todo dia', line: 'tocando agora · só pra vocês dois' };
    // 23 fotos do livro (assets/stories/photos/), na ordem de js/book/data.js. id = chave usada pelas páginas.
    c.photos = [
      ['retrato', 'p01-retrato.webp', '1:1', '2026-03-14', '50% 42%', 'Três anos e eu ainda escolho esse cantinho do seu ombro.', 'Salvador · na varanda de casa', 'Bia e Léo de rosto colado, sorrindo no fim de tarde'],
      ['festa', 'p02-festa-primeiro-oi.webp', '4:5', '2023-03-14', '50% 24%', '21h30: você derrubou guaraná no meu tênis, e eu ri em vez de brigar.', 'Rio Vermelho · a festa da Carol', 'Léo sem graça depois de derrubar refrigerante no tênis da Bia, que ri'],
      ['cafe', 'p03-primeiro-cafe.webp', '4:5', '2023-03-18', '50% 40%', 'Era só um café. Saímos com as cadeiras já em cima das mesas.', 'Rio Vermelho', 'Bia e Léo rindo numa mesinha de café à noite'],
      ['praia', 'p04-praia-do-forte.webp', '4:5', '2023-04-09', '45% 28%', 'Meu chapéu gigante, o protetor esquecido e você rindo de mim a tarde toda.', 'Praia do Forte · BA', 'Bia com chapéu de palha enorme e Léo gargalhando na areia'],
      ['ladeira', 'p05-rio-vermelho.webp', '4:5', '2023-05-06', '55% 40%', 'Ladeira acima, de mão dada, sem nenhuma pressa de chegar.', 'Rio Vermelho', 'Bia puxa Léo pela mão numa rua de casinhas coloridas'],
      ['pizza', 'p06-pedido-pizza.webp', '4:5', '2023-06-12', '50% 40%', 'Farinha no nariz e, no meio da pizza, o “vamos namorar?”.', 'Salvador · em casa', 'Bia e Léo fazendo pizza, com farinha no rosto'],
      ['piquenique', 'p07-piquenique.webp', '1:1', '2023-08-19', '50% 45%', 'Toalha xadrez, morango na boca e o celular esquecido na bolsa.', 'Parque da Cidade', 'Piquenique numa toalha xadrez'],
      ['umano', 'p08-um-ano.webp', '4:5', '2024-03-14', '50% 40%', 'Um ano: duas taças, uma rosa e a sua mão sem largar a minha.', 'Santo Antônio Além do Carmo', 'Jantar de um ano, com taças e uma rosa'],
      ['cachoeira', 'p09-cachoeira.webp', '4:5', '2024-07-20', '50% 40%', 'Água gelada, meu grito e você rindo de mim. A primeira viagem só nossa.', 'Chapada Diamantina · Lençóis', 'Bia e Léo numa cachoeira'],
      ['mirante', 'p10-mirante.webp', '4:5', '2024-07-21', '50% 40%', 'O sol se pondo lá embaixo, e eu só conseguia olhar pra você.', 'Morro do Pai Inácio', 'O casal no alto do morro ao pôr do sol'],
      ['mudanca', 'p11-mudanca.webp', '3:4', '2024-10-05', '50% 40%', 'Seu apê novo, pizza no chão e a cópia da chave que você me deu.', 'Salvador · o apê novo do Léo', 'Pizza no chão entre caixas de mudança'],
      ['show', 'p12-show.webp', '4:5', '2024-11-09', '50% 35%', 'Nos seus ombros, sem voz e sem querer que acabasse.', 'Barra Funda · São Paulo', 'Bia nos ombros do Léo num show'],
      ['pacoca', 'p13-pacoca.webp', '1:1', '2024-11-23', '50% 45%', 'O dia em que a Paçoca chegou e lambeu a sua cara inteira.', 'Salvador · o apê do Léo', 'A cachorrinha Paçoca lambendo o Léo'],
      ['itacare', 'p14-itacare.webp', '4:5', '2025-01-18', '50% 40%', 'Mar verdinho, mata em volta e eu te puxando pra água.', 'Itacaré · BA', 'Bia puxando Léo para o mar'],
      ['sofa', 'p15-domingo-sofa.webp', '4:5', '2025-02-02', '50% 45%', 'Domingo perfeito: manta, pipoca e a Paçoca roncando nos nossos pés.', 'Salvador · o sofá do Léo', 'Domingo no sofá com manta e pipoca'],
      ['chuva', 'p16-chuva-janela.webp', '1:1', '2025-05-17', '50% 45%', 'Chuva lá fora, um coração no vidro e o seu abraço por trás.', 'Salvador', 'Abraço na janela com chuva'],
      ['feira', 'p17-feira.webp', '3:4', '2025-06-08', '50% 40%', 'Pastel quentinho, caldo de cana e você rindo da minha mordida.', 'Rio Vermelho', 'Pastel e caldo de cana na feira'],
      ['aniversario', 'p18-aniversario.webp', '4:5', '2025-08-23', '50% 40%', 'Velas sopradas, pedido feito. Spoiler: era você de novo.', 'Salvador · em casa', 'Bolo de aniversário com velas'],
      ['barco', 'p19-selfie.webp', '3:4', '2025-10-11', '50% 35%', 'Vento no cabelo, beijo na testa e o mar inteiro atrás da gente.', 'Baía de Todos-os-Santos', 'Selfie no barco com o mar atrás'],
      ['reveillon', 'p20-reveillon.webp', '4:5', '2025-12-31', '50% 40%', 'De branco, descalços, testa com testa, e os fogos de testemunha.', 'Copacabana · Rio de Janeiro', 'Réveillon de branco na praia com fogos'],
      ['passaporte', 'p21-passaporte.webp', '3:4', '2026-01-20', '50% 40%', 'Foto do passaporte novo: eu tentando não rir, você sério demais.', 'Salvador', 'Fotos de passaporte do casal'],
      ['pelo', 'p22-cinema.webp', '3:4', '2026-06-12', '50% 40%', 'Dia dos Namorados, chuva no Pelô e um guarda-chuva só pra dois.', 'Pelourinho · Salvador', 'Casal sob um guarda-chuva no Pelourinho'],
      ['pastel', 'p23-pastel.webp', '1:1', '2026-11-21', '50% 45%', 'Conhecemos o Pastel. Ainda não está em casa, mas já é nosso.', 'Salvador · abrigo de animais', 'O gatinho Pastel no colo do casal'],
    ].map(([id, file, aspect, date, focus, caption, place, alt]) => {
      const [x, y] = focus.split(' ').map((v) => parseFloat(v));
      return { id, store: 'url', src: 'assets/stories/photos/' + file, aspect, date, focus: { x, y }, caption, place, alt };
    });
    // a retrospectiva atual usa outro conjunto de 10 fotos (assets/img/); mantido só para o exemplo ficar idêntico
    c.legacyStoryPhotos = {
      casal: { src: 'assets/img/casal.jpg', alt: 'Bia e Léo abraçados' }, selfie: { src: 'assets/img/selfie.jpg', alt: 'Bia e Léo numa selfie' },
      festa: { src: 'assets/img/festa.jpg', alt: 'A festa da Carol' }, cafe: { src: 'assets/img/cafe.jpg', alt: 'O primeiro café' },
      praia: { src: 'assets/img/praia.jpg', alt: 'Domingo de praia' }, cozinha: { src: 'assets/img/cozinha.jpg', alt: 'Jantar na cozinha' },
      viagem: { src: 'assets/img/viagem.jpg', alt: 'Na estrada' }, show: { src: 'assets/img/show.jpg', alt: 'No show' },
      sofa: { src: 'assets/img/sofa.jpg', alt: 'Domingo no sofá' }, cartao: { src: 'assets/img/cartao.jpg', alt: 'Cartão escrito à mão' },
    };
    c.legacyGallery = [
      { key: 'festa', title: 'A festa da Carol', caption: 'onde tudo começou, sem a gente saber', date: '2023-03-14' },
      { key: 'cafe', title: 'O primeiro café', caption: 'era pra ser rápido. durou a tarde toda', date: '2023-03-18' },
      { key: 'praia', title: 'Domingo de praia', caption: 'sol, sal e você rindo do meu chapéu', date: '2023-04-09' },
      { key: 'show', title: 'Aquele show', caption: 'a gente cantou tudo errado e foi perfeito', date: '2024-11-09' },
      { key: 'viagem', title: 'Pé na estrada', caption: 'a primeira viagem só nossa', date: '2024-07-20' },
      { key: 'sofa', title: 'Domingo no sofá', caption: 'meu lugar preferido no mundo', date: '2025-02-02' },
    ];
    c.letter = {
      text: ['Léo, eu não sei escrever bonito,', 'mas sei exatamente o que sinto.', 'Você transformou os meus dias comuns', 'nos meus dias preferidos.',
        'Obrigada por cada café, cada risada', 'e cada domingo sem fazer nada.', 'Eu amo o jeito que você me olha', 'quando acha que eu não estou vendo.',
        'Eu escolho você hoje,', 'amanhã e em todos os outros dias.', 'Com todo o meu amor,', 'Bia.'].join('\n'),
      sign: 'Te amo, Léo',
    };
    c.secretWord = { input: 'GUARANÁ', word: 'GUARANA', display: 'GUARANÁ', hint: 'O que caiu no meu tênis?', win: 'Na mosca! Foi o guaraná do primeiro dia.', lose: 'Era GUARANÁ. O do primeiro dia, que caiu no meu tênis.' };
    const ch = c.chapters;
    ch.timeline.items = [
      { date: '2023-03-14', title: 'O primeiro oi', text: 'Na festa da Carol. Um guaraná no tênis e cinco pedidos de desculpa.', photo: 'festa' },
      { date: '2023-03-18', title: 'O primeiro café', text: 'Era pra ser rápido. A gente fechou a cafeteria.', photo: 'cafe' },
      { date: '2023-04-09', title: 'Primeiro domingo de praia', text: 'Praia do Forte, protetor esquecido e você rindo do meu chapéu.', photo: 'praia' },
      { date: '2023-06-12', title: 'O pedido', text: 'No meio da pizza, sem anel e sem plano: “e aí, vamos namorar?”', photo: 'cozinha' },
      { date: '2024-07-20', title: 'A primeira viagem', text: 'Chapada Diamantina: três dias de trilha e um pneu furado na volta.', photo: 'viagem' },
      { date: '2024-11-09', title: 'Aquele show', text: 'Cantamos tudo errado, no volume máximo, e foi perfeito.', photo: 'show' },
      { date: '2025-12-31', title: 'Virada no Rio', text: 'De branco, descalços, prometendo o ano inteiro um pro outro.', photo: 'selfie' },
      { date: '2026-03-14', title: 'Três anos', text: 'E a gente ainda disputa o último pedaço de pizza.', photo: 'casal' },
    ];
    ch.quiz = { on: true, question: 'Em que dia tudo começou?', right: 'Isso! Uma terça qualquer que virou a nossa data.', wrong: 'Quase… tenta de novo.' };
    ch.secrets.items = [
      { front: 'Eu adoro quando você…', text: 'canta errado todas as músicas no carro. E com toda a confiança do mundo.' },
      { front: 'Uma coisa muito nossa…', text: 'pedir pizza, escolher um filme por 40 minutos e dormir nos primeiros 10.' },
      { front: 'Eu nunca esqueço…', text: 'do seu sorriso quando eu disse que topava aquele café.' },
    ];
    const CITY = (name, uf, lat, lng) => ({ name, uf, country: 'BR', lat, lng, tz: uf === 'BA' ? 'America/Bahia' : 'America/Sao_Paulo' });
    ch.places.items = [
      { city: CITY('Salvador', 'BA', -13.0108, -38.4906), spot: 'Rio Vermelho', date: '2023-03-14', title: 'Onde tudo começou', note: 'A festa da Carol, numa terça qualquer.', photo: 'festa' },
      { city: CITY('Praia do Forte', 'BA', -12.5797, -38.0006), spot: 'Mata de São João', date: '2023-04-09', title: 'Primeira vez que fomos juntos para a praia', note: 'Um dia inteiro de sol e um chapéu horrível.', photo: 'praia' },
      { city: CITY('Chapada Diamantina', 'BA', -12.5636, -41.3897), spot: 'Lençóis', date: '2024-07-20', title: 'A primeira viagem só nossa', note: 'Cachoeira gelada, céu de estrela e um pneu furado.', photo: 'viagem' },
      { city: CITY('São Paulo', 'SP', -23.5275, -46.6784), spot: 'Barra Funda', date: '2024-11-09', title: 'Aquele show', note: 'Rouco no dia seguinte. Valeu cada música.', photo: 'show' },
      { city: CITY('Rio de Janeiro', 'RJ', -22.9711, -43.1822), spot: 'Copacabana', date: '2025-12-31', title: 'A nossa virada', note: 'Sete ondas puladas, um pedido só: mais um ano de nós.', photo: 'selfie' },
    ];
    ch.wheel = { on: true, question: 'Pra onde a gente vai hoje?', options: [
      { label: 'PRAIA', line: 'Canga, água de coco e você cochilando no sol.' }, { label: 'CINEMA', line: 'Pipoca doce, e você chorando no final de novo.' },
      { label: 'SUSHI', line: 'Aquele rodízio em que a gente sempre exagera.' }, { label: 'SOFÁ', line: 'Coberta, série e celular no silencioso.' },
      { label: 'SHOW', line: 'Ingresso na mão e garganta pronta pra cantar errado.' }, { label: 'PIZZA', line: 'Metade calabresa, metade a sua. Como sempre.' },
    ] };
    ch.christmas = { on: true, greeting: 'Feliz Natal, meu amor', gifts: [
      { label: 'Um ano de cafés da manhã na cama', note: 'aos domingos, com aquele pão de queijo' }, { label: 'Uma viagem com destino surpresa', note: 'faça a mala leve. só isso que eu posso dizer' },
      { label: 'Mais um ano de nós dois', note: 'esse não cabe em caixa nenhuma' },
    ] };
    ch.board = { on: true, rows: [
      { dest: 'MORAR JUNTOS', when: '2027', note: 'Um apê pequeno, bagunçado e cheio de foto nossa na parede.' },
      { dest: 'VER A AURORA', when: '2028', note: 'Islândia, de mãos dadas e morrendo de frio.' },
      { dest: 'ADOTAR UM GATO', when: 'EM BREVE', note: 'Ele vai se chamar Pastel. Isso não está em discussão.' },
    ] };
    ch.club = { on: true, name: 'Clube dos Inseparáveis', category: 'Inseparáveis', line: 'Mais de mil dias escolhendo um ao outro. E essa carteirinha não tem data de validade.' };
    ch.credits.items = [{ role: 'Figurino', name: 'o moletom cinza que era dele' }, { role: 'Efeitos especiais', name: 'o sorriso dela de manhã' }, { role: 'Agradecimentos', name: 'Carol, que deu a festa' }];
    ch.reasons.items = T(['Porque você ri antes de terminar as próprias piadas.', 'Porque o seu abraço tem o tamanho exato da minha cabeça.', 'Porque você lembra como eu gosto do café sem eu pedir.',
      'Porque você canta errado no carro com a confiança de um astro.', 'Porque, no dia ruim, você não tenta consertar: só fica.', 'Porque você trata a Paçoca como se ela entendesse tudo. E ela entende.', 'Porque com você até fila de banco vira passeio.']);
    ch.dictionary.items = [
      { word: 'guaraná', cls: 's.m.', def: 'bebida que, derramada no tênis certo, muda uma vida inteira.' }, { word: 'casa', cls: 's.f.', def: 'qualquer lugar onde você esteja de pijama.' },
      { word: 'domingo', cls: 's.m.', def: 'dia oficial de não fazer nada, juntos, de preferência no sofá.' }, { word: 'saudade', cls: 's.f.', def: 'o que eu sinto quando você desce pra comprar pão.' },
      { word: 'paçoca', cls: 's.f.', def: '1. doce. 2. a cachorra mais mimada de Salvador.' }, { word: 'nós', cls: 'pron.', def: 'eu e você, em qualquer ordem.' },
    ];
    ch.dates.items = [
      { title: 'Pôr do sol no Farol da Barra', note: 'pipoca, canga e aplauso no fim, como manda a tradição.' }, { title: 'Noite de fondue em casa', note: 'eu derrubo o morango, você finge que não viu.' },
      { title: 'Feira de São Joaquim cedinho', note: 'voltar com mais fruta do que cabe na geladeira.' }, { title: 'Trilha em Morro de São Paulo', note: 'mochila leve, protetor desta vez lembrado.' },
      { title: 'Cinema de rua no Glauber', note: 'sessão das sete, chocolate contrabandeado na bolsa.' }, { title: 'Aula de forró', note: 'pisar no seu pé com muito amor.' },
      { title: 'Café da manhã na cama', note: 'pão de queijo, suco e zero pressa.' }, { title: 'Uma noite sem celular', note: 'só a gente, um baralho e aquela playlist.' },
    ];
    ch.jar.items = T(['Você me faz querer ser gentil com o mundo.', 'Seu cheiro no meu moletom.', 'O jeito que você fala “bom dia, amor” ainda dormindo.',
      'Você sempre deixa o último pedaço pra mim (mesmo querendo).', 'Seu riso de criança no cinema.', 'Você me escuta até quando eu falo sem parar.', 'O seu “vai dar certo” que sempre dá.', 'Você dança mal e dança mesmo assim.']);
    ch.envelopes.items = [
      { when: 'Abra quando estiver com saudade', text: 'Fecha o olho. Lembra do cheiro de pastel na feira e do meu riso. Pronto: eu tô aí.' },
      { when: 'Abra quando o dia for difícil', text: 'Você já atravessou coisa pior e eu estava do lado. Continuo. Respira, que amanhã é outro dia.' },
      { when: 'Abra quando quiser rir', text: 'Lembra do meu grito na cachoeira da Chapada? Você ri disso até hoje. Pode rir de novo.' },
      { when: 'Abra quando não conseguir dormir', text: 'Conta comigo: um café, uma praia, uma pizza, um “vamos namorar?”... dormiu?' },
      { when: 'Abra quando a gente brigar', text: 'Eu já estou com saudade. Me liga. A gente sempre volta pro mesmo lugar: a gente.' },
      { when: 'Abra quando quiser saber se eu te amo', text: 'Sim. Ontem, hoje e no dia da sua pior piada.' },
    ];
    ch.prizes.items = [
      { title: 'Vale um cafuné sem hora pra acabar', note: 'válido inclusive em dia de jogo' }, { title: 'Vale escolher o filme', note: 'sem direito a reclamação minha' },
      { title: 'Vale um jantar surpresa', note: 'eu reservo, você só aparece' }, { title: 'Vale um dia inteiro de sim', note: 'dentro do razoável. talvez.' },
    ];
    ch.lantern.items = T(['Eu guardei o canudo do nosso primeiro café.', 'Eu ensaiei o “sim” do pedido no espelho, mesmo sem saber que viria.', 'Eu tenho um print da sua primeira mensagem.', 'Eu choro em todo vídeo seu com a Paçoca.',
      'Eu já sei o nome dos nossos netos. Não vou contar.', 'Eu durmo melhor quando você ronca baixinho.', 'Eu ainda tenho o tênis manchado de guaraná.', 'Eu escolheria você em qualquer festa, de novo.']);
    ch.nextPlaces.items = [
      { name: 'Islândia', note: 'ver a aurora de mão dada, morrendo de frio', when: '2028' }, { name: 'Lisboa', note: 'pastel de nata e bonde amarelo', when: '2027' },
      { name: 'Fernando de Noronha', note: 'mergulhar com tartaruga', when: 'um dia' }, { name: 'Buenos Aires', note: 'tango (você prometeu tentar)', when: '2027' },
    ];
    ch.coupons.items = [{ cost: 3, title: 'Massagem de 10 minutos' }, { cost: 5, title: 'Café da manhã na cama' }, { cost: 8, title: 'Noite de jogos com pizza' }, { cost: 12, title: 'Fim de semana surpresa' }];
    // quiz do livro: a resposta certa fica em a0 no editor; o adaptador recoloca na posição original (right)
    ch.coupleQuiz.items = [
      { q: 'O que caiu no meu tênis no dia em que a gente se conheceu?', a0: 'Guaraná', a1: 'Cerveja', a2: 'Água de coco', right: 0 },
      { q: 'Onde foi o pedido de namoro?', a0: 'No meio de uma pizza', a1: 'Na praia', a2: 'No cinema', right: 1 },
      { q: 'Qual foi a primeira viagem só nossa?', a0: 'Chapada Diamantina', a1: 'Itacaré', a2: 'Rio de Janeiro', right: 0 },
      { q: 'Como se chama a nossa cachorra?', a0: 'Paçoca', a1: 'Pipoca', a2: 'Cocada', right: 1 },
      { q: 'Qual o nome do gatinho que vai morar com a gente?', a0: 'Pastel', a1: 'Pudim', a2: 'Biscoito', right: 0 },
    ];
    ch.year = { on: true, birthdayFrom: '', birthdayTo: '23/08', items: T(['Praia no primeiro dia do ano', 'Carnaval de fantasia combinando', 'Quatro anos de nós (14/03)', 'Feriado na Chapada de novo',
      'Aprender a fazer pão', 'São João em Cachoeira', 'Férias: Lisboa?', 'Seu aniversário (23/08)', 'Plantar um pé de manjericão que sobreviva',
      'Show daquela banda', 'Maratona de filmes de terror (eu escondida)', 'Natal de bermuda, de novo']) };
    ch.capsule.items = [{ item: 'o ingresso do show em SP', note: 'rasgado e grudado com durex' }, { item: 'uma foto de passaporte', note: 'a sua, séria demais' },
      { item: 'a rolha do vinho de um ano', note: 'com a data escrita a caneta' }, { item: 'uma carta para 2036', note: 'abrir só daqui a dez anos' }];
    ch.story.items = T(['Era uma vez uma terça qualquer, numa festa no Rio Vermelho.', 'Um guaraná voou, um tênis branco nunca mais foi o mesmo.',
      'Um café que era pra ser rápido fechou a cafeteria.', 'E, no meio de uma pizza, alguém perguntou: “vamos namorar?”']);
    ch.question = { on: true, q: 'Léo, você topa escrever o resto desse livro comigo?', yes: 'Sim, todo dia', no: 'Não', after: 'Eu sabia. Assinado e carimbado.' };
    ch.clauses.items = T(['A parte Bia se compromete a dividir a última fatia de pizza, sob protesto.', 'A parte Léo se compromete a rir das piadas da parte Bia, inclusive das repetidas.',
      'Domingo de chuva é feriado nacional dentro desta casa.', 'Brigas terminam antes de dormir, ou no máximo no café da manhã.', 'Este contrato se renova automaticamente, todos os dias, sem multa e sem prazo.']);
    ch.padlock = { on: true, line: 'Fechado. A chave a gente joga no mar da Baía.' };
    c.extras = {   // valores do exemplo que ainda não têm passo próprio no editor (ver wiring.md)
      dedicationLine: 'escrito e guardado pela Bia',
      closingLine: 'Ainda tem muita página em branco. Que bom que é com você.',
      cosmosArm: 'Braço de Órion',
      heartBpm: 72,
      creditsLocations: 'Salvador · Chapada · São Paulo · Rio',
    };
    c.couple.fromPronoun = 'ela';
    c.meta = { createdAt: '2026-12-06T00:00:00.000Z', demo: true };
    return c;
  }

  /* ------------------------------------------------------------------ prefill dependente de respostas anteriores */
  /** Completa capítulos vazios com base nas respostas (cidade do dia 1 nos lugares, dia 1 + fotos na linha do tempo). */
  function prefillChapters(cfg) {
    const ch = cfg.chapters || (cfg.chapters = chapterDefaults());
    const city = cfg.start && cfg.start.city;
    if (city && ch.places && !ch.places.items.length) {
      ch.places.items.push({ city: clone(city), spot: '', date: cfg.start.date || '', title: 'Where it all began', note: 'The place where our story began.', photo: cfg.photos[1] ? cfg.photos[1].id : (cfg.photos[0] ? cfg.photos[0].id : '') });
    }
    if (ch.timeline && !ch.timeline.items.length && cfg.start && cfg.start.date) {
      ch.timeline.items.push({ date: cfg.start.date, title: 'The first hello', text: 'The day it all began.', photo: cfg.photos[1] ? cfg.photos[1].id : (cfg.photos[0] ? cfg.photos[0].id : '') });
      cfg.photos.slice(2, 6).forEach((p) => { if (p.date && p.caption) ch.timeline.items.push({ date: p.date, title: p.caption.slice(0, 40), text: p.place || '', photo: p.id }); });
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
      if (!String(cfg.couple.from || '').trim()) e.push({ k: 'from', msg: 'Add your name (or a nickname).' });
      if (!String(cfg.couple.to || '').trim()) e.push({ k: 'to', msg: 'Add the name of the person who will receive the gift.' });
    } else if (step === 'start') {
      const s = cfg.start;
      if (!s.date) e.push({ k: 'date', msg: 'Choose the date of day 1.' });
      else if (!validDate(s.date)) e.push({ k: 'date', msg: 'That date doesn\'t exist. Check the day and month.' });
      else if (s.date > todayISO(now)) e.push({ k: 'date', msg: 'Day 1 can\'t be in the future.' });
      if (s.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)) e.push({ k: 'time', msg: 'Invalid time.' });
      if (!s.city || typeof s.city.lat !== 'number' || !s.city.tz) e.push({ k: 'city', msg: 'Pick the city from the suggestions list.' });
    } else if (step === 'song') {
      if (!String(cfg.song.title || '').trim()) e.push({ k: 'title', msg: 'Tell us your song.' });
    } else if (step === 'photos') {
      if (cfg.photos.length < prod.photoMin) e.push({ k: 'photos', msg: 'Add at least one photo (it becomes the cover).' });
      if (cfg.photos.length > prod.photoMax) e.push({ k: 'photos', msg: `The maximum is ${prod.photoMax} photos.` });
    } else if (step === 'letter') {
      const t = String(cfg.letter.text || '').trim();
      if (t.length < 20) e.push({ k: 'text', msg: 'Write at least one sentence (20 characters).' });
      if (t.length > prod.letterMax) e.push({ k: 'text', msg: `The letter is over the ${prod.letterMax}-character limit.` });
    } else if (step === 'secret') {
      const n = normalizeWord(cfg.secretWord.input || cfg.secretWord.display);
      if (!n.ok) e.push({ k: 'word', msg: n.error });
    }
    return e;
  }
  const STEPS = ['names', 'start', 'song', 'photos', 'letter', 'secret'];
  function validate(cfg, now) {
    const errors = [];
    if (!cfg || cfg.schema !== SCHEMA_VERSION) errors.push({ step: 'schema', k: 'schema', msg: 'Unknown model version.' });
    if (!PRODUCTS[cfg && cfg.product]) errors.push({ step: 'product', k: 'product', msg: 'Choose your gift.' });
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
    normalizeWord, pron, fill,
    blank, demo, prefillChapters, validate, validateStep, validDate, migrate, todayISO,
    clone, uid,
  };
});
