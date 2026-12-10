/* Love Cupido · livro ilustrado · liga o config do presente ao livro (presente/livro-bia-e-leo.html)
   Carrega depois de js/stories/data.js + js/book/manifest.js + js/book/data.js (ou do BOOT da prévia, que troca esses
   dois data.js pelo adaptador) e antes de js/book/kit.js / js/livro.js. Faz três coisas:
   1. resolve o config: prévia (window.__lcGiftPreview, já instalada pelo preview-loader) · produção
      (window.__LC_GIFT__ = config publicado, injetado antes deste script) · nada (exemplo Bia & Léo dos data.js);
   2. completa LCBookData.book com o que as páginas leem além do adaptador: book.custom (true = presente de cliente:
      as páginas trocam as falas do exemplo pelas genéricas), pronomes (book.who), cidade (book.city), anos derivados
      (book.nextYear, book.capsuleAt), rótulos das fotos, coordenadas dos próximos destinos (book.geo);
   3. refaz LCBookManifest só com as páginas dos capítulos ligados. As duplas (esq.|dir.) continuam frente a frente:
      quando sobra uma página ímpar antes de uma dupla (ou no fim), entra uma página de respiro (pf1, pf2…: foto do
      casal, js/book/pf.js). Capítulos e números de página são renumerados; o sumário e o rodapé leem daqui. */
(function () {
  'use strict';
  var W = window;
  var SRC = (document.currentScript && document.currentScript.src) || location.href;
  var ROOT = new URL('../../', SRC).href;

  /* ---------------------------------------------------------------- 1. de onde vem o config */
  var preview = W.__lcGiftPreview || null, cfg = null;
  if (preview && preview.cfg) cfg = preview.cfg;                       // a prévia já instalou LCBookData
  else if (W.__LC_GIFT__ && W.LCGiftAdapter) {
    try {
      cfg = W.LCGiftConfig ? W.LCGiftConfig.migrate(W.__LC_GIFT__) : W.__LC_GIFT__;
      W.LCGiftAdapter.install(cfg, { root: ROOT });
    } catch (e) { try { console.warn('[livro] config do presente inválido; mostrando o exemplo', e); } catch (x) { /* nada */ } cfg = null; }
  }
  var D = W.LCBookData;
  if (!D || !D.book) return;
  var B = D.book, c = D.couple || {};
  var custom = !!(cfg && !(cfg.meta && cfg.meta.demo));
  var raw = cfg || {};

  /* ---------------------------------------------------------------- 2. o que as páginas leem */
  var fold = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };
  function P(p, name) {
    return p === 'ela' ? { name: name, a: 'a ', o: 'a', de: 'da ', por: 'pela ', pro: 'pra ', seu: 'sua ', dito: 'dita', ele: 'ela' }
      : p === 'ele' ? { name: name, a: 'o ', o: 'o', de: 'do ', por: 'pelo ', pro: 'pro ', seu: 'seu ', dito: 'dito', ele: 'ele' }
        : { name: name, a: '', o: '', de: 'de ', por: 'por ', pro: 'para ', seu: '', dito: '', ele: name };
  }
  var cp = (raw.couple) || {};
  B.custom = custom;
  B.who = {
    from: P(cfg ? cp.fromPronoun : 'ela', c.a || c.from || ''),
    to: P(cfg ? cp.toPronoun : 'ele', c.b || c.to || '')
  };

  var UF = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás',
    MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí',
    RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
  var city0 = (cfg && raw.start && raw.start.city) || { name: c.city || 'Salvador', uf: 'BA', country: 'BR' };
  var uf = city0.uf || '';
  var br = uf.length === 2 && (city0.country || 'BR') === 'BR';
  var day = D.dayOne || {};
  B.city = {
    name: city0.name || c.city || '',
    uf: uf,
    region: br ? (UF[uf] || uf) : uf,                              // "Bahia" / "Portugal"
    label: city0.name ? city0.name + (uf ? (br ? ', ' : ' · ') + uf : '') : '',
    lat: typeof day.lat === 'number' ? day.lat : (city0.lat || 0),
    lng: typeof day.lng === 'number' ? day.lng : (city0.lng || 0),
    south: (typeof day.lat === 'number' ? day.lat : (city0.lat || -1)) < 0
  };

  var now = (D.n && D.n.now) || new Date(), st = D.start || new Date();
  B.nowYear = now.getFullYear();
  B.startYear = st.getFullYear();
  B.nextYear = B.nowYear + 1;                                         // folhinha do próximo ano (p37–p38)
  B.capsuleAt = new Date(B.nowYear + 10, st.getMonth(), st.getDate(), 0, 0, 0);   // cápsula: no dia de vocês, daqui a 10 anos
  B.weekday = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][st.getDay()];
  B.weekdayNum = /^(segunda|terça|quarta|quinta|sexta)$/.test(B.weekday) ? 'numa ' + B.weekday : 'num ' + B.weekday;

  // rótulo curto de um texto (primeira oração, cortada numa palavra)
  function short(s, max) {
    s = String(s || '').replace(/\s+/g, ' ').trim(); max = max || 22;
    var a = s.split(/[.,;:!?(—–]/)[0].trim() || s;
    if (a.length <= max) return a;
    var cut = a.slice(0, max + 1), k = cut.lastIndexOf(' ');
    return (k > max * .5 ? cut.slice(0, k) : a.slice(0, max)).replace(/[\s,;:]+$/, '') + '…';
  }
  B.short = short;

  // fotos do cliente: legenda/rótulo de reserva (as páginas mostram legenda, lugar e data de cada foto)
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var CAPS = ['Mais um dia que eu guardaria de novo.', 'Eu e você, do jeito que eu mais gosto.', 'Esse dia mora em mim.', 'Um pedacinho da nossa história.',
    'Sorrindo à toa, como sempre com você.', 'Se eu pudesse, voltava pra esse dia.', 'A gente, sem pose nenhuma.', 'Foi bom. Foi nosso.'];
  if (custom) {
    (D.picList || []).forEach(function (p, i) {
      p.own = !!(p.caption && String(p.caption).trim());
      if (!p.own) p.caption = CAPS[i % CAPS.length];
      p.place = p.place || '';
      var dt = p.dt || st;
      p.when = MES[dt.getMonth()] + ' ' + dt.getFullYear();
      p.label = p.own ? short(p.caption, 16) : (p.place ? short(p.place, 16) : p.when);
    });
  }

  // próximos destinos: coordenadas para a distância (p30) — lista própria + cidades do editor
  var GEO = {
    'islandia': [64.15, -21.94, 'REY'], 'reykjavik': [64.15, -21.94, 'REY'], 'noruega': [59.91, 10.75, 'OSL'], 'japao': [35.68, 139.65, 'TYO'], 'grecia': [37.98, 23.73, 'ATH'],
    'santorini': [36.39, 25.46, 'JTR'], 'italia': [41.9, 12.5, 'FCO'], 'franca': [48.86, 2.35, 'CDG'], 'portugal': [38.72, -9.14, 'LIS'], 'espanha': [40.42, -3.7, 'MAD'],
    'chile': [-33.45, -70.67, 'SCL'], 'atacama': [-22.91, -68.2, 'CJC'], 'patagonia': [-50.34, -72.26, 'FTE'], 'bariloche': [-41.13, -71.31, 'BRC'], 'ushuaia': [-54.8, -68.3, 'USH'],
    'machu picchu': [-13.16, -72.55, 'CUZ'], 'cusco': [-13.53, -71.97, 'CUZ'], 'peru': [-12.05, -77.04, 'LIM'], 'disney': [28.39, -81.56, 'MCO'], 'egito': [30.04, 31.24, 'CAI'],
    'cairo': [30.04, 31.24, 'CAI'], 'dubai': [25.2, 55.27, 'DXB'], 'maldivas': [4.18, 73.51, 'MLE'], 'bali': [-8.34, 115.09, 'DPS'], 'tailandia': [13.76, 100.5, 'BKK'],
    'suica': [46.95, 7.45, 'ZRH'], 'escocia': [55.95, -3.19, 'EDI'], 'irlanda': [53.35, -6.26, 'DUB'], 'canada': [45.42, -75.7, 'YOW'], 'mexico': [19.43, -99.13, 'MEX'],
    'caribe': [18.47, -69.9, 'PUJ'], 'punta cana': [18.58, -68.4, 'PUJ'], 'aruba': [12.52, -70.03, 'AUA'], 'cartagena': [10.39, -75.48, 'CTG'], 'australia': [-33.87, 151.21, 'SYD'],
    'africa do sul': [-33.92, 18.42, 'CPT'], 'marrocos': [31.63, -7.99, 'RAK'], 'turquia': [41.01, 28.98, 'IST'], 'capadocia': [38.64, 34.83, 'NAV'], 'nova zelandia': [-36.85, 174.76, 'AKL'],
    'chapada diamantina': [-12.56, -41.39, 'LEC'], 'lencois maranhenses': [-2.52, -43.1, 'SLZ'], 'jalapao': [-10.4, -46.6, 'PMW'], 'pantanal': [-19.0, -56.6, 'CGR'],
    'amazonia': [-3.12, -60.02, 'MAO'], 'serra gaucha': [-29.38, -50.87, 'POA'], 'morro de sao paulo': [-13.38, -38.91, 'SSA'], 'trancoso': [-16.59, -39.1, 'BPS'],
    'arraial do cabo': [-22.97, -42.03, 'CFB'], 'ilha grande': [-23.15, -44.23, 'GIG'], 'maragogi': [-9.01, -35.22, 'MCZ'], 'porto de galinhas': [-8.5, -35.0, 'REC'],
    'campos do jordao': [-22.74, -45.59, 'SJK'], 'monte verde': [-22.86, -46.04, 'SJK'], 'nova york': [40.71, -74.0, 'JFK'], 'paris': [48.86, 2.35, 'CDG'], 'londres': [51.51, -0.13, 'LHR']
  };
  var IATA = { 'sao paulo': 'GRU', 'rio de janeiro': 'GIG', 'belo horizonte': 'CNF', 'brasilia': 'BSB', 'salvador': 'SSA', 'fortaleza': 'FOR', 'recife': 'REC', 'porto alegre': 'POA',
    'curitiba': 'CWB', 'manaus': 'MAO', 'belem': 'BEL', 'goiania': 'GYN', 'florianopolis': 'FLN', 'vitoria': 'VIX', 'natal': 'NAT', 'joao pessoa': 'JPA', 'maceio': 'MCZ',
    'aracaju': 'AJU', 'teresina': 'THE', 'sao luis': 'SLZ', 'cuiaba': 'CGB', 'campo grande': 'CGR', 'porto velho': 'PVH', 'rio branco': 'RBR', 'macapa': 'MCP', 'boa vista': 'BVB',
    'palmas': 'PMW', 'campinas': 'VCP', 'foz do iguacu': 'IGU', 'porto seguro': 'BPS', 'ilheus': 'IOS', 'fernando de noronha': 'FEN', 'jericoacoara': 'JJD', 'bonito': 'BYO',
    'lisboa': 'LIS', 'porto': 'OPO', 'madri': 'MAD', 'barcelona': 'BCN', 'roma': 'FCO', 'milao': 'MXP', 'berlim': 'BER', 'amsterda': 'AMS', 'dublin': 'DUB', 'boston': 'BOS',
    'miami': 'MIA', 'orlando': 'MCO', 'los angeles': 'LAX', 'toronto': 'YYZ', 'buenos aires': 'EZE', 'santiago': 'SCL', 'montevideu': 'MVD', 'assuncao': 'ASU', 'lima': 'LIM',
    'bogota': 'BOG', 'cidade do mexico': 'MEX', 'cancun': 'CUN', 'luanda': 'LAD', 'maputo': 'MPM', 'toquio': 'HND', 'sydney': 'SYD' };
  function code3(name) { var f = fold(name); return IATA[f] || ((GEO[f] || [])[2]) || f.replace(/[^a-z]/g, '').slice(0, 3).toUpperCase() || '???'; }
  B.code = code3;
  B.geo = function (name) {
    var f = fold(name).replace(/^(a|o|as|os)\s+/, '');
    var g = GEO[f];
    if (g) return { lat: g[0], lng: g[1], code: g[2] };
    var C = W.LCGiftConfig;
    var hit = C && C.findCity ? C.findCity(name) : null;
    if (!hit && C && C.searchCities) { var s = C.searchCities(name, 1); if (s.length && fold(s[0].name) === f) hit = s[0]; }
    if (hit) return { lat: hit.lat, lng: hit.lng, code: code3(hit.name) };
    for (var k in GEO) if (f.indexOf(k) >= 0) return { lat: GEO[k][0], lng: GEO[k][1], code: GEO[k][2] };
    return null;
  };

  // aonde volta o "x" do leitor (a retrospectiva do mesmo presente)
  var links = W.__LC_GIFT_LINKS__ || {};
  var back = 'bia-e-leo.html';
  if (preview) { var q = new URLSearchParams(location.search); q.set('p', 'retro'); back = location.pathname.replace(/^.*\//, '') + '?' + q.toString(); }
  if (links.retro) back = links.retro;
  if (cfg && raw.product === 'livro') back = links.back || null;   // só o livro: não há retrospectiva para voltar
  B.back = back;
  // marcador de leitura por presente (o exemplo mantém a chave antiga)
  var h = 0, sig = [c.a, c.b, raw.start && raw.start.date, raw.start && raw.start.time, (raw.meta && raw.meta.createdAt) || ''].join('|');
  for (var j = 0; j < sig.length; j++) h = (h * 31 + sig.charCodeAt(j)) | 0;
  B.storeKey = custom ? 'lc-livro-' + (h >>> 0).toString(36) + ':pagina' : null;

  /* ---------------------------------------------------------------- 3. páginas ligadas */
  var PAGE_CH = { p07: 'reasons', p08: 'reasons', p13: 'board', p14: 'board', p15: 'dictionary', p16: 'timeline', p17: 'dates', p18: 'dates', p21: 'jar',
    p23: 'envelopes', p25: 'prizes', p27: 'lantern', p28: 'lantern', p29: 'places', p30: 'nextPlaces', p31: 'coupons', p32: 'coupons', p34: 'coupleQuiz',
    p35: 'christmas', p36: 'christmas', p37: 'year', p38: 'year', p39: 'capsule', p40: 'capsule', p41: 'story', p42: 'question', p43: 'clauses', p44: 'padlock' };
  // listas que a página precisa ter (capítulo ligado mas vazio = página fora)
  var NEED = { reasons: B.reasons, dictionary: B.dictionary, dates: B.dates, jar: B.jar, envelopes: B.envelopes, prizes: B.prizes, lantern: B.secrets,
    nextPlaces: B.nextPlaces, coupons: B.coupons, coupleQuiz: B.quiz, year: B.year, capsule: B.capsule, story: B.story, clauses: B.clauses,
    board: D.board && D.board.rows, timeline: D.timeline, places: D.places, christmas: D.christmas && D.christmas.gifts };
  function chOn(id) {
    var a = B.enabled, b = D.enabled;
    if (a && Object.prototype.hasOwnProperty.call(a, id) && a[id] === false) return false;
    if (b && Object.prototype.hasOwnProperty.call(b, id) && b[id] === false) return false;
    if (NEED[id] !== undefined && !(NEED[id] && NEED[id].length)) return false;
    return true;
  }
  B.on = chOn;
  var pageOn = function (m) { return !PAGE_CH[m.id] || chOn(PAGE_CH[m.id]); };

  var M = W.LCBookManifest || [];
  var fm = function (s) { return D.fmt && D.fmt.dm ? D.fmt.dm(st) : s; };
  var TITLES = {
    p03: 'Aceso desde ' + fm('14 de março'),
    p35: B.city.south ? 'Natal de bermuda' : 'Natal de cachecol',
    p36: B.city.south ? 'Natal de bermuda' : 'Natal de cachecol',
    p37: 'Folhinha de ' + B.nextYear,
    p38: 'Folhinha de ' + B.nextYear,
    p41: 'Era uma vez, ' + B.weekdayNum
  };
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
    'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII'];
  if (M.length > 4) {
    var out = [], nf = 0, LASTM = M[M.length - 1];
    var copy = function (m) { var o = {}; for (var k in m) o[k] = m[k]; if (TITLES[o.id]) o.title = TITLES[o.id]; return o; };
    var filler = function () { nf++; return { id: 'pf' + nf, title: 'Entre capítulos', ch: -1, group: 'E', type: 'respiro (foto)', filler: nf }; };
    M.forEach(function (m, k) {
      if (k === M.length - 1 || !pageOn(m)) return;
      var nx = M[k + 1];
      var pairLeft = m.ch > 0 && k % 2 === 1 && nx && nx.ch === m.ch && nx !== LASTM && pageOn(nx);
      if (pairLeft && out.length % 2 === 0) out.push(filler());
      out.push(copy(m));
    });
    if (out.length % 2 === 0) out.push(filler());
    out.push(copy(LASTM));
    // renumera: índice, lado, fólio, capítulos em sequência
    var map = {}, seq = 0, prevCh = 0;
    out.forEach(function (m, i) {
      if (m.ch === -1) m.ch = prevCh;                                   // respiro herda o capítulo de antes (não entra no sumário)
      else if (m.ch > 0) { if (!(m.ch in map)) map[m.ch] = ++seq; m.ch = map[m.ch]; }
      prevCh = m.ch;
      m.i = i; m.roman = ROMAN[m.ch] || '';
      m.side = i === 0 ? 'R' : i === out.length - 1 ? 'L' : (i % 2 ? 'L' : 'R');
      m.folio = i > 0 && i < out.length - 1 ? i : null;
    });
    out.forEach(function (p, i) { p.chStart = !p.filler && (i === 0 || i === out.length - 1 || p.ch !== out[i - 1].ch || p.ch === 0); });
    W.LCBookManifest = out;
    B.pages = out.length - 2;
    B.fillers = nf;
  }
})();
