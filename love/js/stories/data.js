/* Love Cupido · Retrospectiva em stories · conteúdo do casal (Bia & Léo)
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

  // mesma data e hora de js/presente.js (horário local): terça, 14/03/2023, 21h30
  const START = new Date(2023, 2, 14, 21, 30);

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MES3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const nf = (n, dig = 0) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const fmt = {
    nf,
    pad,
    long: (dt) => `${dt.getDate()} de ${MESES[dt.getMonth()]} de ${dt.getFullYear()}`,        // 14 de março de 2023
    dm: (dt) => `${dt.getDate()} de ${MESES[dt.getMonth()]}`,                                     // 14 de março
    short: (dt) => `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${String(dt.getFullYear()).slice(2)}`, // 14.03.23
    full: (dt) => `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${dt.getFullYear()}`,            // 14.03.2023
    mon: (dt) => MES3[dt.getMonth()],                                                              // MAR
    month: (dt) => MESES[dt.getMonth()],
    weekday: (dt) => DIAS[dt.getDay()],
    plural: (n, one, many) => `${nf(n)} ${n === 1 ? one : many}`,
  };

  const D = {
    brand: 'Love Cupido',
    year: 2026,
    title: 'Retrospectiva 2026',

    couple: {
      a: 'Bia', b: 'Léo', full: ['Beatriz', 'Leonardo'],
      names: 'Bia & Léo', initials: ['B', 'L'],
      from: 'Bia', to: 'Léo',                     // o presente é da Bia para o Léo
      city: 'Salvador',
      cover: img('casal.jpg'),
      tagline: 'A história de vocês em minutos, lugares e momentos.',
    },

    start: START,
    startLabel: fmt.long(START),                  // 14 de março de 2023
    dayOne: {
      date: START,
      time: '21h30',
      place: 'Salvador, BA',
      venue: 'a festa da Carol, no Rio Vermelho',
      lat: -13.0108, lng: -38.4906,
      line: 'Uma festa qualquer. Um oi meio sem jeito. E tudo mudou de lugar.',
      detail: 'Você derrubou guaraná no meu tênis e pediu desculpa umas cinco vezes.',
    },

    // a música do presente (mesma do player do presente)
    song: {
      title: 'A nossa música',
      artist: 'Caixinha de música · Love Cupido',
      playlist: 'Eu escolho você todo dia',
      length: '3:02', seconds: 182,
      line: 'tocando agora · só pra vocês dois',
    },

    photos: {
      casal: { src: img('casal.jpg'), alt: 'Bia e Léo abraçados' },
      selfie: { src: img('selfie.jpg'), alt: 'Bia e Léo numa selfie' },
      festa: { src: img('festa.jpg'), alt: 'A festa da Carol' },
      cafe: { src: img('cafe.jpg'), alt: 'O primeiro café' },
      praia: { src: img('praia.jpg'), alt: 'Domingo de praia' },
      cozinha: { src: img('cozinha.jpg'), alt: 'Jantar na cozinha' },
      viagem: { src: img('viagem.jpg'), alt: 'Na estrada' },
      show: { src: img('show.jpg'), alt: 'No show' },
      sofa: { src: img('sofa.jpg'), alt: 'Domingo no sofá' },
      cartao: { src: img('cartao.jpg'), alt: 'Cartão escrito à mão' },
    },
    art: {                                        // texturas próprias já usadas na retrospectiva antiga
      vinyl: retro('vinyl.webp'), heart: retro('heart.webp'), hearts: retro('hearts.jpg'),
      holo: retro('holo.jpg'), paper: retro('paper.jpg'), sky: retro('sky.jpg'),
      lanterns: book('lanternas.jpg'), road: book('estrada.jpg'), moon: book('lua.jpg'), skyBook: book('ceu.jpg'),
    },

    // capítulo 02 · as fotos (as 6 da retrospectiva antiga, mesma ordem e legendas)
    gallery: [
      { key: 'festa', title: 'A festa da Carol', caption: 'onde tudo começou, sem a gente saber', date: '2023-03-14' },
      { key: 'cafe', title: 'O primeiro café', caption: 'era pra ser rápido. durou a tarde toda', date: '2023-03-18' },
      { key: 'praia', title: 'Domingo de praia', caption: 'sol, sal e você rindo do meu chapéu', date: '2023-04-09' },
      { key: 'show', title: 'Aquele show', caption: 'a gente cantou tudo errado e foi perfeito', date: '2024-11-09' },
      { key: 'viagem', title: 'Pé na estrada', caption: 'a primeira viagem só nossa', date: '2024-07-20' },
      { key: 'sofa', title: 'Domingo no sofá', caption: 'meu lugar preferido no mundo', date: '2025-02-02' },
    ],

    // capítulo 01 · a jornada (linha do tempo)
    timeline: [
      { date: '2023-03-14', title: 'O primeiro oi', text: 'Na festa da Carol. Um guaraná no tênis e cinco pedidos de desculpa.', photo: 'festa' },
      { date: '2023-03-18', title: 'O primeiro café', text: 'Era pra ser rápido. A gente fechou a cafeteria.', photo: 'cafe' },
      { date: '2023-04-09', title: 'Primeiro domingo de praia', text: 'Praia do Forte, protetor esquecido e você rindo do meu chapéu.', photo: 'praia' },
      { date: '2023-06-12', title: 'O pedido', text: 'No meio da pizza, sem anel e sem plano: “e aí, vamos namorar?”', photo: 'cozinha' },
      { date: '2024-07-20', title: 'A primeira viagem', text: 'Chapada Diamantina: três dias de trilha e um pneu furado na volta.', photo: 'viagem' },
      { date: '2024-11-09', title: 'Aquele show', text: 'Cantamos tudo errado, no volume máximo, e foi perfeito.', photo: 'show' },
      { date: '2025-12-31', title: 'Virada no Rio', text: 'De branco, descalços, prometendo o ano inteiro um pro outro.', photo: 'selfie' },
      { date: '2026-03-14', title: 'Três anos', text: 'E a gente ainda disputa o último pedaço de pizza.', photo: 'casal' },
    ],

    // capítulo 05 · lugares (mapa). lat/lng em graus decimais
    places: [
      { name: 'Salvador', uf: 'BA', spot: 'Rio Vermelho', date: '2023-03-14', lat: -13.0108, lng: -38.4906, title: 'Onde tudo começou', note: 'A festa da Carol, numa terça qualquer.', photo: 'festa' },
      { name: 'Praia do Forte', uf: 'BA', spot: 'Mata de São João', date: '2023-04-09', lat: -12.5797, lng: -38.0006, title: 'Primeira vez que fomos juntos para a praia', note: 'Um dia inteiro de sol e um chapéu horrível.', photo: 'praia' },
      { name: 'Chapada Diamantina', uf: 'BA', spot: 'Lençóis', date: '2024-07-20', lat: -12.5636, lng: -41.3897, title: 'A primeira viagem só nossa', note: 'Cachoeira gelada, céu de estrela e um pneu furado.', photo: 'viagem' },
      { name: 'São Paulo', uf: 'SP', spot: 'Barra Funda', date: '2024-11-09', lat: -23.5275, lng: -46.6784, title: 'Aquele show', note: 'Rouco no dia seguinte. Valeu cada música.', photo: 'show' },
      { name: 'Rio de Janeiro', uf: 'RJ', spot: 'Copacabana', date: '2025-12-31', lat: -22.9711, lng: -43.1822, title: 'A nossa virada', note: 'Sete ondas puladas, um pedido só: mais um ano de nós.', photo: 'selfie' },
    ],

    // tela 01 · quiz "em que dia tudo começou?" (ordem fixa; a certa é a primeira, como na referência)
    quiz: {
      kicker: 'Pergunta rápida',
      question: 'Em que dia tudo começou?',
      options: [
        { label: '14 de março de 2023', day: 14, month: 'MAR', year: 2023, weekday: 'terça-feira', right: true },
        { label: '14 de abril de 2023', day: 14, month: 'ABR', year: 2023, weekday: 'sexta-feira' },
        { label: '3 de março de 2023', day: 3, month: 'MAR', year: 2023, weekday: 'sexta-feira' },
      ],
      hint: 'Toque no ingresso certo',
      right: 'Isso! Uma terça qualquer que virou a nossa data.',
      wrong: 'Quase… tenta de novo.',
    },

    // capítulo 03 · só a gente entende (os 3 segredos da retrospectiva antiga)
    secrets: [
      { front: 'Eu adoro quando você…', text: 'canta errado todas as músicas no carro. E com toda a confiança do mundo.' },
      { front: 'Uma coisa muito nossa…', text: 'pedir pizza, escolher um filme por 40 minutos e dormir nos primeiros 10.' },
      { front: 'Eu nunca esqueço…', text: 'do seu sorriso quando eu disse que topava aquele café.' },
    ],

    // capítulo 06 · palavra secreta
    // (s20/s21 trazem o texto completo no próprio COPY; estes campos ficam alinhados com eles)
    secretWord: {
      word: 'GUARANA', display: 'GUARANÁ', rows: 6,
      hint: 'O que caiu no meu tênis?',
      win: 'Na mosca! Foi o guaraná do primeiro dia.',
      lose: 'Era GUARANÁ. O do primeiro dia, que caiu no meu tênis.',
    },

    // capítulo 07 · roleta "pra onde a gente vai hoje?"
    wheel: {
      question: 'Pra onde a gente vai hoje?',
      hint: 'Toque na roleta para girar',
      options: [
        { label: 'PRAIA', line: 'Canga, água de coco e você cochilando no sol.' },
        { label: 'CINEMA', line: 'Pipoca doce, e você chorando no final de novo.' },
        { label: 'SUSHI', line: 'Aquele rodízio em que a gente sempre exagera.' },
        { label: 'SOFÁ', line: 'Coberta, série e celular no silencioso.' },
        { label: 'SHOW', line: 'Ingresso na mão e garganta pronta pra cantar errado.' },
        { label: 'PIZZA', line: 'Metade calabresa, metade a sua. Como sempre.' },
      ],
    },

    // capítulo 08 · presente na árvore
    christmas: {
      greeting: 'Feliz Natal, meu amor',
      tag: { to: 'Léo', from: 'Bia' },
      gifts: [
        { label: 'Um ano de cafés da manhã na cama', note: 'aos domingos, com aquele pão de queijo' },
        { label: 'Uma viagem com destino surpresa', note: 'faça a mala leve. só isso que eu posso dizer' },
        { label: 'Mais um ano de nós dois', note: 'esse não cabe em caixa nenhuma' },
      ],
    },

    // tela 31 · próximas paradas (quadro de partidas)
    board: {
      title: 'Próximas paradas',
      header: 'PARTIDAS',
      time: '21:30',
      rows: [
        { n: '01', dest: 'MORAR JUNTOS', when: '2027', gate: 'A1', status: 'CONFIRMADO', note: 'Um apê pequeno, bagunçado e cheio de foto nossa na parede.' },
        { n: '02', dest: 'VER A AURORA', when: '2028', gate: 'B3', status: 'EMBARQUE', note: 'Islândia, de mãos dadas e morrendo de frio.' },
        { n: '03', dest: 'ADOTAR UM GATO', when: 'EM BREVE', gate: 'C2', status: 'NO HORÁRIO', note: 'Ele vai se chamar Pastel. Isso não está em discussão.' },
      ],
    },

    // tela 32 · a carta (mesmo texto da "Mensagem especial" do presente)
    letter: {
      from: 'Bia', to: 'Léo',
      lines: ['Léo, eu não sei escrever bonito,', 'mas sei exatamente o que sinto.', 'Você transformou os meus dias comuns', 'nos meus dias preferidos.',
        'Obrigada por cada café, cada risada', 'e cada domingo sem fazer nada.', 'Eu amo o jeito que você me olha', 'quando acha que eu não estou vendo.',
        'Eu escolho você hoje,', 'amanhã e em todos os outros dias.', 'Com todo o meu amor,', 'Bia.'],
      sign: 'Te amo, Léo',
    },

    // tela 29 · clube (mesma carteirinha do presente)
    club: { name: 'Clube dos Inseparáveis', since: '14.03.23', number: 'Nº BL-140323', category: 'Inseparáveis', validity: 'Para sempre',
      line: 'Mais de mil dias escolhendo um ao outro. E essa carteirinha não tem data de validade.' },

    // tela 30 · passaporte de marcos (mesmos marcos do clube no presente)
    milestones: [
      { days: 30, big: '1º', label: 'Primeiro mês' }, { days: 100, big: '100', label: '100 dias' }, { days: 365, big: '1', label: 'Um ano' },
      { days: 500, big: '500', label: '500 dias' }, { days: 730, big: '2', label: 'Dois anos' }, { days: 1000, big: '1K', label: 'Mil dias' },
      { days: 1095, big: '3', label: 'Três anos' }, { days: 1826, big: '5', label: 'Cinco anos' }, { days: 3652, big: '10', label: 'Dez anos' },
    ],

    // tela 28 · as bodas (datas que vocês viveram)
    anniversaries: [
      { years: 1, name: 'papel', line: 'Tudo ainda em branco, pronto pra ser escrito.' },
      { years: 2, name: 'algodão', line: 'Macio, confortável e do jeito que a gente gosta.' },
      { years: 3, name: 'couro', line: 'Resistente, macio e fica mais bonito com o tempo. Igual a gente.' },
      { years: 4, name: 'flores', line: 'O que a gente plantou começa a florir.' },
      { years: 5, name: 'madeira', line: 'Raiz firme. Já é algo que não se quebra à toa.' },
      { years: 6, name: 'açúcar', line: 'Doce até nos dias difíceis.' },
      { years: 7, name: 'lã', line: 'Quentinho, mesmo quando lá fora esfria.' },
      { years: 10, name: 'estanho', line: 'Dez anos de nós. Brilhando.' },
    ],

    heart: { bpm: 72, line: 'O coração de vocês, ao vivo' },
    cosmos: { line: 'E tudo isso aconteceu aqui, num cantinho da Via Láctea.', arm: 'Braço de Órion' },

    // tela 33 · créditos finais
    credits: [
      ['Uma produção de', 'Bia'],
      ['Estrelando', 'Léo'],
      ['Roteiro', 'três anos de vida real'],
      ['Trilha sonora', 'A nossa música'],
      ['Locações', 'Salvador · Chapada · São Paulo · Rio'],
      ['Figurino', 'o moletom cinza que era dele'],
      ['Efeitos especiais', 'o sorriso dela de manhã'],
      ['Agradecimentos', 'Carol, que deu a festa'],
      ['Love Cupido', 'apresenta'],
    ],
    outro: { title: 'Em cartaz', from: 'De Bia, para Léo', next: 'Próxima sessão' },

    yearCard: { title: 'O cartão de 2026', line: 'O ano de vocês, num cartão só.' },
    summary: { title: 'Leve para os stories', share: 'Retrospectiva 2026 · Bia & Léo', link: 'lovecupido.com.br', again: 'Ver de novo', save: 'Salvar os pôsteres', copy: 'Copiar link' },

    fmt,
    n: null,                                       // números derivados (preenchidos em refresh())
  };

  /* ---------------- números derivados da data de início ---------------- */
  const DAY = 864e5, SYN = 29.530588853;
  const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);           // lua nova de referência
  const moonAge = (dt) => { let a = ((dt.getTime() - NEW_MOON_REF) / DAY) % SYN; if (a < 0) a += SYN; return a; };
  const MOON_NAMES = ['Lua nova', 'Lua crescente', 'Quarto crescente', 'Crescente gibosa', 'Lua cheia', 'Minguante gibosa', 'Quarto minguante', 'Lua minguante'];
  const moonInfo = (dt) => {
    const age = moonAge(dt);
    const illum = (1 - Math.cos(2 * Math.PI * age / SYN)) / 2;
    return { age: +age.toFixed(2), name: MOON_NAMES[Math.round(age / SYN * 8) % 8], illumination: Math.round(illum * 100), waxing: age < SYN / 2 };
  };
  // estações do hemisfério sul (datas aproximadas dos solstícios/equinócios)
  const seasonInfo = (dt) => {
    const y = dt.getFullYear(), at = (m, d, yy = y) => new Date(yy, m, d);
    const marks = [
      { name: 'Verão', from: at(11, 21, y - 1), to: at(2, 20) },
      { name: 'Outono', from: at(2, 20), to: at(5, 21) },
      { name: 'Inverno', from: at(5, 21), to: at(8, 22) },
      { name: 'Primavera', from: at(8, 22), to: at(11, 21) },
      { name: 'Verão', from: at(11, 21), to: at(2, 20, y + 1) },
    ];
    const s = marks.find(m => dt >= m.from && dt < m.to) || marks[0];
    return { name: s.name, day: Math.floor((dt - s.from) / DAY) + 1, hemisphere: 'sul' };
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
    const steps = [{ label: 'Dia 1', left: 100 }, { label: '6 meses', left: keep(0.5) }, { label: '1 ano', left: keep(1) }, { label: '2 anos', left: keep(2) }]
      .concat(t.y >= 3 ? [{ label: '3 anos', left: keep(3) }] : []).concat([{ label: 'hoje', left: keep(years) }]);
    return {
      now, ms, days, hours, minutes, seconds,
      weeks: Math.floor(days / 7), weekends,
      months: t.y * 12 + t.m, years: t.y, ymd: t,
      together: `${fmt.plural(t.y, 'ano', 'anos')}, ${fmt.plural(t.m, 'mês', 'meses')} e ${fmt.plural(t.d, 'dia', 'dias')}`,
      moons, seasons: Math.floor(days / 91.3106),
      laps: +years.toFixed(2),                                  // voltas ao redor do Sol
      kmSpace: Math.round(days * 2572992),                      // km que a Terra andou na órbita desde o dia 1
      heartbeats: minutes * D.heart.bpm,                        // batidas de cada coração (72 bpm)
      heartbeatsMi: Math.round(minutes * D.heart.bpm / 1e6),
      songPlays: Math.round(days * 0.87),                       // vezes que "a nossa música" tocou (uma quase todo dia)
      routeKm: Math.round(route),
      percentile: { steps, top: steps[steps.length - 1].left },
      dayOne: {
        weekday: DIAS[START.getDay()],                          // terça-feira
        weekdayShort: DIAS[START.getDay()].split('-')[0],       // terça
        dayOfYear: Math.floor((START - new Date(START.getFullYear(), 0, 0)) / DAY),
        moon: moonInfo(START),                                  // quarto minguante, ~52% iluminada
        season: seasonInfo(START),                              // verão, 84º dia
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
