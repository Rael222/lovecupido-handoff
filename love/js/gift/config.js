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
    retro: { id: 'retro', label: 'Retrospectiva', sub: 'um filme em stories, tela por tela', photoMin: 1, photoMax: 10, photoRec: 10, letterMax: 1600 },
    livro: { id: 'livro', label: 'Livro', sub: 'um livro ilustrado para folhear', photoMin: 1, photoMax: 23, photoRec: 12, letterMax: 900 },
    both: { id: 'both', label: 'Os dois', sub: 'a retrospectiva e o livro, num link só', photoMin: 1, photoMax: 23, photoRec: 12, letterMax: 900 },
  };
  const productAlias = (p) => ({ filme: 'retro', retro: 'retro', retrospectiva: 'retro', stories: 'retro', livro: 'livro', album: 'livro', book: 'livro', both: 'both', ambos: 'both', 'os-dois': 'both', dois: 'both' })[String(p || '').toLowerCase()] || null;
  const hasRetro = (cfg) => cfg.product === 'retro' || cfg.product === 'both';
  const hasLivro = (cfg) => cfg.product === 'livro' || cfg.product === 'both';

  /* ------------------------------------------------------------------ cidades (lista local, sem rede)
     [nome, UF/país, lat, lng, fuso IANA]. Fuso certo importa: a lua e o céu usam o instante real. */
  const SP = 'America/Sao_Paulo', BA = 'America/Bahia', FO = 'America/Fortaleza', RE = 'America/Recife', MC = 'America/Maceio';
  const CITIES = [
    ['São Paulo', 'SP', -23.5505, -46.6333, SP], ['Rio de Janeiro', 'RJ', -22.9068, -43.1729, SP], ['Belo Horizonte', 'MG', -19.9167, -43.9345, SP],
    ['Brasília', 'DF', -15.7939, -47.8828, SP], ['Salvador', 'BA', -12.9714, -38.5014, BA], ['Fortaleza', 'CE', -3.7319, -38.5267, FO],
    ['Recife', 'PE', -8.0476, -34.877, RE], ['Porto Alegre', 'RS', -30.0346, -51.2177, SP], ['Curitiba', 'PR', -25.4284, -49.2733, SP],
    ['Manaus', 'AM', -3.119, -60.0217, 'America/Manaus'], ['Belém', 'PA', -1.4558, -48.4902, 'America/Belem'], ['Goiânia', 'GO', -16.6869, -49.2648, SP],
    ['Florianópolis', 'SC', -27.5954, -48.548, SP], ['Vitória', 'ES', -20.3155, -40.3128, SP], ['Natal', 'RN', -5.7945, -35.211, FO],
    ['João Pessoa', 'PB', -7.1195, -34.845, FO], ['Maceió', 'AL', -9.6498, -35.7089, MC], ['Aracaju', 'SE', -10.9472, -37.0731, MC],
    ['Teresina', 'PI', -5.0892, -42.8019, FO], ['São Luís', 'MA', -2.5307, -44.3068, FO], ['Cuiabá', 'MT', -15.6014, -56.0979, 'America/Cuiaba'],
    ['Campo Grande', 'MS', -20.4697, -54.6201, 'America/Campo_Grande'], ['Porto Velho', 'RO', -8.7612, -63.9004, 'America/Porto_Velho'],
    ['Rio Branco', 'AC', -9.9747, -67.81, 'America/Rio_Branco'], ['Macapá', 'AP', 0.0349, -51.0694, 'America/Belem'], ['Boa Vista', 'RR', 2.8235, -60.6758, 'America/Boa_Vista'],
    ['Palmas', 'TO', -10.184, -48.3336, 'America/Araguaina'], ['Campinas', 'SP', -22.9099, -47.0626, SP], ['Santos', 'SP', -23.9608, -46.3336, SP],
    ['Ribeirão Preto', 'SP', -21.1775, -47.8103, SP], ['Sorocaba', 'SP', -23.5015, -47.4526, SP], ['São José dos Campos', 'SP', -23.1896, -45.8841, SP],
    ['Niterói', 'RJ', -22.8832, -43.1034, SP], ['Petrópolis', 'RJ', -22.5112, -43.1779, SP], ['Paraty', 'RJ', -23.2178, -44.7131, SP],
    ['Búzios', 'RJ', -22.7469, -41.8817, SP], ['Juiz de Fora', 'MG', -21.7642, -43.3496, SP], ['Uberlândia', 'MG', -18.9186, -48.2772, SP],
    ['Ouro Preto', 'MG', -20.3856, -43.5035, SP], ['Londrina', 'PR', -23.3045, -51.1696, SP], ['Maringá', 'PR', -23.4205, -51.9333, SP],
    ['Foz do Iguaçu', 'PR', -25.5163, -54.5854, SP], ['Joinville', 'SC', -26.3045, -48.8487, SP], ['Balneário Camboriú', 'SC', -26.9906, -48.6352, SP],
    ['Caxias do Sul', 'RS', -29.1678, -51.1794, SP], ['Gramado', 'RS', -29.3789, -50.8737, SP], ['Pelotas', 'RS', -31.7654, -52.3376, SP],
    ['Feira de Santana', 'BA', -12.2664, -38.9663, BA], ['Porto Seguro', 'BA', -16.4435, -39.0643, BA], ['Ilhéus', 'BA', -14.7936, -39.0463, BA],
    ['Itacaré', 'BA', -14.2784, -38.9963, BA], ['Praia do Forte', 'BA', -12.5797, -38.0006, BA], ['Lençóis', 'BA', -12.5636, -41.3897, BA],
    ['Campina Grande', 'PB', -7.2307, -35.8817, FO], ['Caruaru', 'PE', -8.276, -35.9819, RE], ['Olinda', 'PE', -8.0089, -34.8553, RE],
    ['Petrolina', 'PE', -9.3891, -40.503, RE], ['Fernando de Noronha', 'PE', -3.8547, -32.4247, 'America/Noronha'], ['Jericoacoara', 'CE', -2.7975, -40.5137, FO],
    ['Bonito', 'MS', -21.1261, -56.4836, 'America/Campo_Grande'], ['Santarém', 'PA', -2.4385, -54.6996, 'America/Santarem'],
    ['Lisboa', 'Portugal', 38.7223, -9.1393, 'Europe/Lisbon'], ['Porto', 'Portugal', 41.1579, -8.6291, 'Europe/Lisbon'],
    ['Madri', 'Espanha', 40.4168, -3.7038, 'Europe/Madrid'], ['Barcelona', 'Espanha', 41.3874, 2.1686, 'Europe/Madrid'],
    ['Paris', 'França', 48.8566, 2.3522, 'Europe/Paris'], ['Londres', 'Reino Unido', 51.5074, -0.1278, 'Europe/London'],
    ['Dublin', 'Irlanda', 53.3498, -6.2603, 'Europe/Dublin'], ['Roma', 'Itália', 41.9028, 12.4964, 'Europe/Rome'], ['Milão', 'Itália', 45.4642, 9.19, 'Europe/Rome'],
    ['Berlim', 'Alemanha', 52.52, 13.405, 'Europe/Berlin'], ['Amsterdã', 'Holanda', 52.3676, 4.9041, 'Europe/Amsterdam'],
    ['Nova York', 'EUA', 40.7128, -74.006, 'America/New_York'], ['Boston', 'EUA', 42.3601, -71.0589, 'America/New_York'],
    ['Miami', 'EUA', 25.7617, -80.1918, 'America/New_York'], ['Orlando', 'EUA', 28.5384, -81.3789, 'America/New_York'],
    ['Los Angeles', 'EUA', 34.0522, -118.2437, 'America/Los_Angeles'], ['Toronto', 'Canadá', 43.6532, -79.3832, 'America/Toronto'],
    ['Buenos Aires', 'Argentina', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'], ['Santiago', 'Chile', -33.4489, -70.6693, 'America/Santiago'],
    ['Montevidéu', 'Uruguai', -34.9011, -56.1645, 'America/Montevideo'], ['Assunção', 'Paraguai', -25.2637, -57.5759, 'America/Asuncion'],
    ['Lima', 'Peru', -12.0464, -77.0428, 'America/Lima'], ['Bogotá', 'Colômbia', 4.711, -74.0721, 'America/Bogota'],
    ['Cidade do México', 'México', 19.4326, -99.1332, 'America/Mexico_City'], ['Cancún', 'México', 21.1619, -86.8515, 'America/Cancun'],
    ['Luanda', 'Angola', -8.839, 13.2894, 'Africa/Luanda'], ['Maputo', 'Moçambique', -25.9692, 32.5732, 'Africa/Maputo'],
    ['Tóquio', 'Japão', 35.6762, 139.6503, 'Asia/Tokyo'], ['Sydney', 'Austrália', -33.8688, 151.2093, 'Australia/Sydney'],
  ].map(([name, uf, lat, lng, tz]) => ({ name, uf, lat, lng, tz, country: uf.length === 2 ? 'BR' : uf }));
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const cityLabel = (c) => c ? `${c.name}${c.uf ? (c.country === 'BR' ? ', ' : ' · ') + c.uf : ''}` : '';
  function searchCities(q, limit) {
    const f = fold(q).replace(/,.*$/, '').trim();
    if (!f) return [];
    const starts = [], has = [];
    CITIES.forEach((c) => { const n = fold(c.name); if (n.startsWith(f)) starts.push(c); else if (n.includes(f) || fold(c.uf) === f) has.push(c); });
    return starts.concat(has).slice(0, limit || 8);
  }
  const findCity = (label) => CITIES.find((c) => fold(cityLabel(c)) === fold(label) || fold(c.name) === fold(label)) || null;

  /* ------------------------------------------------------------------ palavra secreta
     "O que você mais ama nele/nela": uma palavra só, 4 a 8 letras. Acentos e ç viram a letra base
     no jogo (GUARANÁ → GUARANA); a forma com acento fica em display para a revelação. */
  const WORD_MIN = 4, WORD_MAX = 8;
  function normalizeWord(input) {
    const raw = String(input || '').trim();
    const display = raw.toLocaleUpperCase('pt-BR');
    const word = display.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ç/g, 'C');
    let error = null;
    if (!raw) error = 'Escreva uma palavra.';
    else if (/\s/.test(raw)) error = 'Precisa ser uma palavra só, sem espaço.';
    else if (!/^[A-Z]+$/.test(word)) error = 'Use só letras (acentos podem). Sem números, hífen ou símbolos.';
    else if (word.length < WORD_MIN) error = `${WORD_MIN - word.length === 1 ? 'Falta 1 letra' : `Faltam ${WORD_MIN - word.length} letras`}: o jogo precisa de ${WORD_MIN} a ${WORD_MAX}.`;
    else if (word.length > WORD_MAX) error = `Passou ${word.length - WORD_MAX} ${word.length - WORD_MAX === 1 ? 'letra' : 'letras'}: o máximo é ${WORD_MAX}.`;
    return { ok: !error, word, display, length: word.length, error };
  }

  /* ------------------------------------------------------------------ pronomes e marcadores */
  function pron(cfg) {
    const p = (cfg.couple && cfg.couple.toPronoun) || 'neutro';
    const to = (cfg.couple && cfg.couple.to) || '';
    return p === 'ele' ? { nele: 'nele', dele: 'dele', o: 'o', ele: 'ele' }
      : p === 'ela' ? { nele: 'nela', dele: 'dela', o: 'a', ele: 'ela' }
        : { nele: to ? `em ${to}` : 'em quem você ama', dele: to ? `de ${to}` : 'de quem você ama', o: '', ele: to || 'quem você ama' };
  }
  /** Troca {de} {para} {cidade} {nele} {dele} num texto (ou recursivamente em objetos/listas). */
  function fill(value, cfg) {
    if (value == null) return value;
    if (Array.isArray(value)) return value.map((v) => fill(v, cfg));
    if (typeof value === 'object') { const o = {}; Object.keys(value).forEach((k) => { o[k] = fill(value[k], cfg); }); return o; }
    if (typeof value !== 'string' || value.indexOf('{') < 0) return value;
    const c = cfg.couple || {}, P = pron(cfg), city = cfg.start && cfg.start.city ? cfg.start.city.name : '';
    return value.replace(/\{de\}/g, c.from || 'eu').replace(/\{para\}/g, c.to || 'você').replace(/\{cidade\}/g, city || 'nossa cidade')
      .replace(/\{nele\}/g, P.nele).replace(/\{dele\}/g, P.dele);
  }

  /* ------------------------------------------------------------------ capítulos opcionais
     Catálogo usado pelo editor (cartões "pronto" com liga/desliga + edição) e pelo adaptador.
     fields: campos de cada item (lista) ou do formulário. Tipos: text, textarea, number, date, city, select, photo.
     feeds: onde o dado entra nos presentes (stories d.* / livro d.book.*), para a fase de integração. */
  const CHAPTERS = [
    // ---- retrospectiva (stories)
    { id: 'timeline', product: 'retro', title: 'Linha do tempo', blurb: 'Os momentos que marcaram vocês, em ordem.', effort: '1 momento já basta · ~3 min', feeds: 'timeline[], gallery[]',
      list: true, min: 1, max: 8, item: [{ k: 'date', label: 'Data', type: 'date' }, { k: 'title', label: 'Título', type: 'text', max: 40 }, { k: 'text', label: 'O que aconteceu', type: 'textarea', max: 120 }, { k: 'photo', label: 'Foto', type: 'photo' }] },
    { id: 'quiz', product: 'retro', title: 'Quiz do dia 1', blurb: 'Abre o presente com um desafio: em que dia tudo começou?', effort: 'vem pronto · as opções saem da data', feeds: 'quiz.*',
      fields: [{ k: 'question', label: 'Pergunta', type: 'text', max: 60 }, { k: 'right', label: 'Quando acerta', type: 'text', max: 90 }, { k: 'wrong', label: 'Quando erra', type: 'text', max: 60 }] },
    { id: 'secrets', product: 'retro', title: 'Só a gente entende', blurb: 'Três cartas viradas com coisas que só vocês dois sabem.', effort: '3 frases · ~2 min', feeds: 'secrets[]',
      list: true, min: 3, max: 3, item: [{ k: 'front', label: 'Frente da carta', type: 'text', max: 40 }, { k: 'text', label: 'O segredo', type: 'textarea', max: 120 }] },
    { id: 'places', product: 'retro', title: 'Nossos lugares', blurb: 'Um mapa com a rota de vocês, cidade por cidade.', effort: '1 a 12 lugares · ~3 min', feeds: 'places[], n.routeKm, credits Locações',
      list: true, min: 1, max: 12, item: [{ k: 'city', label: 'Cidade ou lugar', type: 'city' }, { k: 'spot', label: 'Bairro ou lugar', type: 'text', max: 40 }, { k: 'date', label: 'Quando', type: 'date' }, { k: 'title', label: 'Título', type: 'text', max: 60 }, { k: 'note', label: 'Uma frase', type: 'textarea', max: 100 }, { k: 'photo', label: 'Foto', type: 'photo' }] },
    { id: 'wheel', product: 'retro', title: 'Roleta do encontro', blurb: 'Gira e sorteia o próximo programa a dois.', effort: 'vem pronta · edite se quiser', feeds: 'wheel.*',
      fields: [{ k: 'question', label: 'Pergunta', type: 'text', max: 40 }], list: true, listKey: 'options', min: 6, max: 6, item: [{ k: 'label', label: 'Programa', type: 'text', max: 10 }, { k: 'line', label: 'Frase', type: 'text', max: 70 }] },
    { id: 'christmas', product: 'retro', title: 'Presentes na árvore', blurb: 'Três caixinhas embaixo da árvore, cada uma com uma promessa.', effort: 'vem pronto · ~2 min', feeds: 'christmas.*', seasonal: true,
      fields: [{ k: 'greeting', label: 'Mensagem', type: 'text', max: 40 }], list: true, listKey: 'gifts', min: 3, max: 3, item: [{ k: 'label', label: 'Presente', type: 'text', max: 50 }, { k: 'note', label: 'Bilhete', type: 'text', max: 60 }] },
    { id: 'board', product: 'retro', title: 'Próximas paradas', blurb: 'Um painel de embarque com os planos de vocês.', effort: '3 planos · ~2 min', feeds: 'board.rows[]',
      list: true, listKey: 'rows', min: 3, max: 3, item: [{ k: 'dest', label: 'Plano', type: 'text', max: 18 }, { k: 'when', label: 'Quando', type: 'text', max: 10 }, { k: 'note', label: 'Detalhe', type: 'text', max: 80 }] },
    { id: 'club', product: 'retro', title: 'Carteirinha do casal', blurb: 'Sócios desde o dia 1, com número e validade.', effort: 'vem pronta', feeds: 'club.*',
      fields: [{ k: 'name', label: 'Nome do clube', type: 'text', max: 30 }, { k: 'category', label: 'Categoria', type: 'text', max: 20 }, { k: 'line', label: 'Frase', type: 'textarea', max: 110 }] },
    { id: 'credits', product: 'retro', title: 'Créditos finais', blurb: 'Fim de filme: quem fez o figurino, os efeitos, os agradecimentos.', effort: '3 linhas engraçadas · ~1 min', feeds: 'credits[5..7]',
      list: true, min: 3, max: 3, item: [{ k: 'role', label: 'Crédito', type: 'text', max: 24 }, { k: 'name', label: 'Para', type: 'text', max: 50 }] },
    // ---- livro
    { id: 'reasons', product: 'livro', title: 'Jardim de motivos', blurb: 'Sete flores, sete “porque…”.', effort: '7 frases · ~3 min', feeds: 'book.reasons[7] (p07–p08)',
      list: true, min: 7, max: 7, item: [{ k: 'text', label: 'Porque…', type: 'text', max: 90 }] },
    { id: 'dictionary', product: 'livro', title: 'Dicionário do casal', blurb: 'Palavras que, para vocês, significam outra coisa.', effort: '6 verbetes · ~3 min', feeds: 'book.dictionary[] (p15)',
      list: true, min: 6, max: 6, item: [{ k: 'word', label: 'Palavra', type: 'text', max: 16 }, { k: 'cls', label: 'Classe', type: 'text', max: 6 }, { k: 'def', label: 'Definição', type: 'text', max: 80 }] },
    { id: 'dates', product: 'livro', title: 'Programas pra dois', blurb: 'Oito cartões-postais de encontros para viver.', effort: 'vem pronto', feeds: 'book.dates[] (p17–p18)',
      list: true, min: 8, max: 8, item: [{ k: 'title', label: 'Programa', type: 'text', max: 40 }, { k: 'note', label: 'Detalhe', type: 'text', max: 70 }] },
    { id: 'jar', product: 'livro', title: 'Pote de motivos', blurb: 'Bilhetinhos para tirar do pote, um de cada vez.', effort: '8 frases curtas', feeds: 'book.jar[] (p21)',
      list: true, min: 8, max: 8, item: [{ k: 'text', label: 'Bilhete', type: 'text', max: 70 }] },
    { id: 'envelopes', product: 'livro', title: 'Abra quando…', blurb: 'Seis envelopes para dias certos.', effort: 'vem pronto · ~3 min para ajustar', feeds: 'book.envelopes[] (p23)',
      list: true, min: 6, max: 6, item: [{ k: 'when', label: 'Abra quando', type: 'text', max: 44 }, { k: 'text', label: 'Dentro do envelope', type: 'textarea', max: 120 }] },
    { id: 'prizes', product: 'livro', title: 'Raspadinha', blurb: 'Quatro prêmios escondidos para raspar com o dedo.', effort: 'vem pronta', feeds: 'book.prizes[] (p25)',
      list: true, min: 4, max: 4, item: [{ k: 'title', label: 'Prêmio', type: 'text', max: 40 }, { k: 'note', label: 'Letra miúda', type: 'text', max: 40 }] },
    { id: 'lantern', product: 'livro', title: 'O que o escuro guarda', blurb: 'Oito segredos que só aparecem com a lanterna.', effort: '8 frases · ~3 min', feeds: 'book.secrets[] (p27–p28)',
      list: true, min: 8, max: 8, item: [{ k: 'text', label: 'Segredo', type: 'text', max: 80 }] },
    { id: 'nextPlaces', product: 'livro', title: 'Pra onde a gente vai', blurb: 'Quatro destinos que vocês ainda vão conhecer.', effort: '4 lugares · ~2 min', feeds: 'book.nextPlaces[] (p30), board',
      list: true, min: 4, max: 4, item: [{ k: 'name', label: 'Destino', type: 'text', max: 24 }, { k: 'note', label: 'Para fazer o quê', type: 'text', max: 60 }, { k: 'when', label: 'Quando', type: 'text', max: 10 }] },
    { id: 'coupons', product: 'livro', title: 'Balcão de prêmios', blurb: 'Cupons trocados por fichas do parquinho.', effort: 'vem pronto', feeds: 'book.coupons[] (p32)',
      list: true, min: 4, max: 4, item: [{ k: 'cost', label: 'Fichas', type: 'number', min: 1, max: 20 }, { k: 'title', label: 'Cupom', type: 'text', max: 32 }] },
    { id: 'coupleQuiz', product: 'livro', title: 'Quem conhece quem?', blurb: 'Cinco perguntas sobre vocês, com três respostas cada.', effort: '5 perguntas · ~4 min', feeds: 'book.quiz[] (p34)',
      list: true, min: 5, max: 5, item: [{ k: 'q', label: 'Pergunta', type: 'text', max: 80 }, { k: 'a0', label: 'Resposta certa', type: 'text', max: 30 }, { k: 'a1', label: 'Errada 1', type: 'text', max: 30 }, { k: 'a2', label: 'Errada 2', type: 'text', max: 30 }] },
    { id: 'year', product: 'livro', title: 'Folhinha do próximo ano', blurb: 'Um plano para cada mês, com os aniversários marcados.', effort: '12 planos · ~4 min', feeds: 'book.year[12] (p37–p38)',
      fields: [{ k: 'birthdayFrom', label: 'Aniversário de {de} (dia/mês)', type: 'text', max: 5, placeholder: 'dd/mm' }, { k: 'birthdayTo', label: 'Aniversário de {para} (dia/mês)', type: 'text', max: 5, placeholder: 'dd/mm' }],
      list: true, min: 12, max: 12, item: [{ k: 'text', label: 'Plano do mês', type: 'text', max: 50 }], monthLabels: true },
    { id: 'capsule', product: 'livro', title: 'Cápsula do tempo', blurb: 'Quatro coisas guardadas para abrir daqui a dez anos.', effort: 'vem pronta', feeds: 'book.capsule[] (p39–p40)',
      list: true, min: 4, max: 4, item: [{ k: 'item', label: 'Item', type: 'text', max: 40 }, { k: 'note', label: 'Detalhe', type: 'text', max: 40 }] },
    { id: 'story', product: 'livro', title: 'Era uma vez', blurb: 'A história de vocês contada em quatro cenas de livro pop-up.', effort: '4 frases · ~2 min', feeds: 'book.story[] (p41)',
      list: true, min: 4, max: 4, item: [{ k: 'text', label: 'Cena', type: 'text', max: 90 }] },
    { id: 'question', product: 'livro', title: 'Uma pergunta', blurb: 'Uma pergunta de sim ou sim no fim do livro.', effort: 'vem pronta', feeds: 'book.question (p42)',
      fields: [{ k: 'q', label: 'Pergunta', type: 'text', max: 80 }, { k: 'yes', label: 'Botão do sim', type: 'text', max: 20 }, { k: 'no', label: 'Botão do não (foge do dedo)', type: 'text', max: 12 }, { k: 'after', label: 'Depois do sim', type: 'text', max: 60 }] },
    { id: 'clauses', product: 'livro', title: 'Contrato do amor', blurb: 'Cinco cláusulas para assinar com o dedo.', effort: 'vem pronto', feeds: 'book.clauses[] (p43)',
      list: true, min: 5, max: 5, item: [{ k: 'text', label: 'Cláusula', type: 'text', max: 110 }] },
    { id: 'padlock', product: 'livro', title: 'Cadeado na ponte', blurb: 'As iniciais de vocês num cadeado, e a chave no mar.', effort: 'vem pronto', feeds: 'book.padlock (p44)',
      fields: [{ k: 'line', label: 'Frase', type: 'text', max: 70 }] },
  ];
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || null;
  const chaptersFor = (product) => CHAPTERS.filter((c) => product === 'both' || c.product === product);

  /* ------------------------------------------------------------------ textos sugeridos (S) para quem começa do zero */
  const T = (arr) => arr.map((text) => ({ text }));
  function chapterDefaults() {
    return {
      timeline: { on: true, items: [] },             // preenchida com o dia 1 + fotos quando o cliente chega no "pronto"
      quiz: { on: true, question: 'Em que dia tudo começou?', right: 'Acertou! Esse é o dia que mudou tudo.', wrong: 'Quase… tenta de novo.' },
      secrets: { on: true, items: [
        { front: 'Eu adoro quando você…', text: 'faz aquela cara de quem está aprontando alguma coisa.' },
        { front: 'Uma coisa muito nossa…', text: 'escolher o filme por meia hora e dormir nos primeiros dez minutos.' },
        { front: 'Eu nunca esqueço…', text: 'do jeito que você sorriu quando a gente se viu pela primeira vez.' },
      ] },
      places: { on: true, items: [] },               // começa com a cidade do dia 1
      wheel: { on: true, question: 'Pra onde a gente vai hoje?', options: [
        { label: 'CINEMA', line: 'Pipoca doce e a mão segurando a minha no susto.' },
        { label: 'PRAIA', line: 'Pé na areia e o sol indo embora devagar.' },
        { label: 'PIZZA', line: 'Metade de cada sabor, como sempre.' },
        { label: 'SOFÁ', line: 'Coberta, série e celular no silencioso.' },
        { label: 'PASSEIO', line: 'Andar sem rumo e parar onde der vontade.' },
        { label: 'JANTAR', line: 'Mesa pra dois e conversa até fechar.' },
      ] },
      christmas: { on: false, greeting: 'Feliz Natal, meu amor', gifts: [
        { label: 'Um café da manhã na cama por mês', note: 'com tudo o que você gosta, sem pressa' },
        { label: 'Um passeio surpresa', note: 'só posso dizer: separa um dia inteiro' },
        { label: 'Mais um ano de nós dois', note: 'esse não cabe em caixa nenhuma' },
      ] },
      board: { on: true, rows: [
        { dest: 'VIAJAR JUNTOS', when: 'EM BREVE', note: 'Mala pequena, roteiro nenhum e muita foto.' },
        { dest: 'MORAR JUNTOS', when: 'UM DIA', note: 'Um cantinho nosso, com a nossa bagunça.' },
        { dest: 'MAIS UM ANO', when: 'SEMPRE', note: 'E mais outro, e mais outro depois desse.' },
      ] },
      club: { on: true, name: 'Clube dos Inseparáveis', category: 'Inseparáveis', line: 'Escolhendo um ao outro todo dia. E essa carteirinha não tem data de validade.' },
      credits: { on: true, items: [
        { role: 'Figurino', name: 'aquele moletom que nunca mais voltou' },
        { role: 'Efeitos especiais', name: 'o sorriso de {para} de manhã' },
        { role: 'Agradecimentos', name: 'a quem apresentou a gente' },
      ] },
      reasons: { on: true, items: T([
        'Porque você ri antes de terminar as próprias piadas.', 'Porque o seu abraço tem o tamanho certo.', 'Porque você lembra dos detalhes que eu nem conto.',
        'Porque, no dia ruim, você não tenta consertar: só fica.', 'Porque com você até fila vira passeio.', 'Porque você me faz querer ser melhor.', 'Porque é você. Simples assim.',
      ]) },
      dictionary: { on: true, items: [
        { word: 'casa', cls: 's.f.', def: 'qualquer lugar onde você esteja de pijama.' },
        { word: 'domingo', cls: 's.m.', def: 'dia oficial de não fazer nada, juntos.' },
        { word: 'saudade', cls: 's.f.', def: 'o que eu sinto quando você sai pra comprar pão.' },
        { word: 'sempre', cls: 'adv.', def: 'o tempo que eu quero ficar do seu lado.' },
        { word: 'bom dia', cls: 'loc.', def: 'a primeira mensagem do meu celular, todo dia.' },
        { word: 'nós', cls: 'pron.', def: 'eu e você, em qualquer ordem.' },
      ] },
      dates: { on: true, items: [
        { title: 'Pôr do sol com pipoca', note: 'e aplauso no fim, como manda a tradição.' }, { title: 'Noite de fondue em casa', note: 'quem derrubar o morango lava a louça.' },
        { title: 'Feira cedinho', note: 'voltar com mais fruta do que cabe na geladeira.' }, { title: 'Uma trilha curta', note: 'mochila leve e protetor desta vez lembrado.' },
        { title: 'Cinema na sessão das sete', note: 'chocolate escondido na bolsa.' }, { title: 'Aula de dança', note: 'pisar no seu pé com muito amor.' },
        { title: 'Café da manhã na cama', note: 'pão quentinho e zero pressa.' }, { title: 'Uma noite sem celular', note: 'só a gente, um baralho e aquela playlist.' },
      ] },
      jar: { on: true, items: T([
        'Você me faz querer ser gentil com o mundo.', 'Seu cheiro no meu casaco.', 'O seu “bom dia” ainda dormindo.', 'Você sempre deixa o último pedaço pra mim.',
        'Seu riso no meio do filme.', 'Você me escuta até quando eu falo sem parar.', 'O seu “vai dar certo” que sempre dá.', 'Você dança mal e dança mesmo assim.',
      ]) },
      envelopes: { on: true, items: [
        { when: 'Abra quando estiver com saudade', text: 'Fecha o olho e lembra do nosso último abraço. Pronto: eu tô aí.' },
        { when: 'Abra quando o dia for difícil', text: 'Você já atravessou coisa pior, e eu estava do lado. Continuo. Respira.' },
        { when: 'Abra quando quiser rir', text: 'Lembra daquela vez que a gente não conseguia parar de rir? Pode rir de novo.' },
        { when: 'Abra quando não conseguir dormir', text: 'Conta comigo: um beijo, dois beijos, três beijos… dormiu?' },
        { when: 'Abra quando a gente brigar', text: 'Eu já estou com saudade. A gente sempre volta pro mesmo lugar: a gente.' },
        { when: 'Abra quando quiser saber se eu te amo', text: 'Sim. Ontem, hoje e no dia da sua pior piada.' },
      ] },
      prizes: { on: true, items: [
        { title: 'Vale um cafuné sem hora pra acabar', note: 'válido inclusive em dia de jogo' }, { title: 'Vale escolher o filme', note: 'sem direito a reclamação' },
        { title: 'Vale um jantar surpresa', note: 'eu reservo, você só aparece' }, { title: 'Vale um dia inteiro de sim', note: 'dentro do razoável. talvez.' },
      ] },
      lantern: { on: true, items: T([
        'Eu guardo o print da sua primeira mensagem.', 'Eu ensaio o que vou te dizer antes de dormir.', 'Eu sorrio sozinho quando lembro de você.', 'Eu já sei o nome do nosso primeiro bicho.',
        'Eu durmo melhor do seu lado.', 'Eu guardei uma coisinha do nosso primeiro encontro.', 'Eu conto de você pra todo mundo.', 'Eu escolheria você de novo, em qualquer lugar.',
      ]) },
      nextPlaces: { on: true, items: [
        { name: 'Lisboa', note: 'pastel de nata e bonde amarelo', when: 'um dia' }, { name: 'Fernando de Noronha', note: 'mergulhar com tartaruga', when: 'um dia' },
        { name: 'Buenos Aires', note: 'tango (você prometeu tentar)', when: 'em breve' }, { name: 'Gramado', note: 'chocolate quente e frio de verdade', when: 'no inverno' },
      ] },
      coupons: { on: true, items: [{ cost: 3, title: 'Massagem de 10 minutos' }, { cost: 5, title: 'Café da manhã na cama' }, { cost: 8, title: 'Noite de jogos com pizza' }, { cost: 12, title: 'Fim de semana surpresa' }] },
      coupleQuiz: { on: true, items: [
        { q: 'Quem disse “eu te amo” primeiro?', a0: '{de}', a1: '{para}', a2: 'Os dois juntos' },
        { q: 'Quem demora mais para ficar pronto?', a0: '{para}', a1: '{de}', a2: 'Empate técnico' },
        { q: 'Em que cidade tudo começou?', a0: '{cidade}', a1: 'Em outro planeta', a2: 'Num sonho' },
        { q: 'Qual é o programa preferido de vocês?', a0: 'Sofá e filme', a1: 'Acordar cedo', a2: 'Fila de banco' },
        { q: 'Quem escolhe o restaurante?', a0: '{de}, depois de muita discussão', a1: '{para}, sem discussão', a2: 'O cara ou coroa' },
      ] },
      year: { on: true, birthdayFrom: '', birthdayTo: '', items: T([
        'Começar o ano juntinhos', 'Um bloquinho de Carnaval', 'Comemorar o nosso dia', 'Um feriado longe de tudo', 'Aprender uma receita nova', 'Festa junina a caráter',
        'Férias: pra onde?', 'Um piquenique no parque', 'Plantar alguma coisa que sobreviva', 'Show daquela banda', 'Maratona de filmes de terror', 'Natal com quem a gente ama',
      ]) },
      capsule: { on: true, items: [{ item: 'um ingresso de cinema', note: 'amassado de tanto guardar' }, { item: 'uma foto nossa', note: 'a mais boba de todas' }, { item: 'um bilhete', note: 'escrito no primeiro encontro' }, { item: 'uma carta para daqui a 10 anos', note: 'abrir só lá na frente' }] },
      story: { on: true, items: T([
        'Era uma vez um dia qualquer, em {cidade}.', 'Duas pessoas se olharam, e nenhuma sabia o que vinha.', 'Um encontro virou dois, que viraram todos os dias.', 'E, desde então, a história é escrita a quatro mãos.',
      ]) },
      question: { on: true, q: '{para}, você topa escrever o resto desse livro comigo?', yes: 'Sim, todo dia', no: 'Não', after: 'Eu sabia. Assinado e carimbado.' },
      clauses: { on: true, items: T([
        'A parte {de} se compromete a dividir a última fatia, sob protesto.', 'A parte {para} se compromete a rir das piadas da parte {de}, inclusive das repetidas.',
        'Domingo de chuva é feriado nacional dentro desta casa.', 'Brigas terminam antes de dormir, ou no máximo no café da manhã.', 'Este contrato se renova automaticamente, todos os dias, sem multa e sem prazo.',
      ]) },
      padlock: { on: true, line: 'Fechado. A chave a gente joga no mar.' },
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
      song: { title: '', artist: '', url: '', length: '', seconds: 0, audio: null, playlist: 'Eu escolho você todo dia', line: 'tocando agora · só pra vocês dois' },
      photos: [],
      letter: { text: '', sign: '' },
      secretWord: { input: '', word: '', display: '', hint: 'O que eu mais amo {nele}?', win: 'Acertou! É isso que eu mais amo {nele}.', lose: '' },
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
      ch.places.items.push({ city: clone(city), spot: '', date: cfg.start.date || '', title: 'Onde tudo começou', note: 'O lugar em que a nossa história começou.', photo: cfg.photos[1] ? cfg.photos[1].id : (cfg.photos[0] ? cfg.photos[0].id : '') });
    }
    if (ch.timeline && !ch.timeline.items.length && cfg.start && cfg.start.date) {
      ch.timeline.items.push({ date: cfg.start.date, title: 'O primeiro oi', text: 'O dia em que tudo começou.', photo: cfg.photos[1] ? cfg.photos[1].id : (cfg.photos[0] ? cfg.photos[0].id : '') });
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
      if (!String(cfg.couple.from || '').trim()) e.push({ k: 'from', msg: 'Falta o seu nome (ou apelido).' });
      if (!String(cfg.couple.to || '').trim()) e.push({ k: 'to', msg: 'Falta o nome de quem vai receber.' });
    } else if (step === 'start') {
      const s = cfg.start;
      if (!s.date) e.push({ k: 'date', msg: 'Escolha a data do dia 1.' });
      else if (!validDate(s.date)) e.push({ k: 'date', msg: 'Essa data não existe. Confira o dia e o mês.' });
      else if (s.date > todayISO(now)) e.push({ k: 'date', msg: 'O dia 1 não pode estar no futuro.' });
      if (s.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)) e.push({ k: 'time', msg: 'Hora inválida.' });
      if (!s.city || typeof s.city.lat !== 'number' || !s.city.tz) e.push({ k: 'city', msg: 'Escolha a cidade na lista de sugestões.' });
    } else if (step === 'song') {
      if (!String(cfg.song.title || '').trim()) e.push({ k: 'title', msg: 'Diga qual é a música de vocês.' });
    } else if (step === 'photos') {
      if (cfg.photos.length < prod.photoMin) e.push({ k: 'photos', msg: 'Adicione pelo menos uma foto (ela vira a capa).' });
      if (cfg.photos.length > prod.photoMax) e.push({ k: 'photos', msg: `O máximo é ${prod.photoMax} fotos.` });
    } else if (step === 'letter') {
      const t = String(cfg.letter.text || '').trim();
      if (t.length < 20) e.push({ k: 'text', msg: 'Escreva pelo menos uma frase (20 letras).' });
      if (t.length > prod.letterMax) e.push({ k: 'text', msg: `A carta passou do limite de ${prod.letterMax} caracteres.` });
    } else if (step === 'secret') {
      const n = normalizeWord(cfg.secretWord.input || cfg.secretWord.display);
      if (!n.ok) e.push({ k: 'word', msg: n.error });
    }
    return e;
  }
  const STEPS = ['names', 'start', 'song', 'photos', 'letter', 'secret'];
  function validate(cfg, now) {
    const errors = [];
    if (!cfg || cfg.schema !== SCHEMA_VERSION) errors.push({ step: 'schema', k: 'schema', msg: 'Versão do modelo desconhecida.' });
    if (!PRODUCTS[cfg && cfg.product]) errors.push({ step: 'product', k: 'product', msg: 'Escolha o presente.' });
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
