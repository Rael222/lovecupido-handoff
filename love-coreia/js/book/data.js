/* Love Cupido · Nosso livro (Bia & Léo) · conteúdo do livro
   Estende js/stories/data.js (LCStoriesData: datas, lugares, carta, quiz, marcos, números derivados em d.n)
   com o que só o livro usa. As páginas recebem este objeto como `d` em html(d, ctx) e ctx.d.
   Regras: texto nosso, em português do Brasil, na voz da Bia falando com o Léo (eu → você).
   Datas e fatos batem com assets/stories/photos/manifest.json e com js/stories/data.js.
   Quem constrói uma página pode ter cópia local no próprio módulo; o que for compartilhado mora aqui. */
(function () {
  'use strict';
  var S = window.LCStoriesData;
  if (!S) { console.warn('[livro] js/stories/data.js precisa carregar antes de js/book/data.js'); return; }
  var SRC = (document.currentScript && document.currentScript.src) || location.href;
  var ROOT = new URL('../../', SRC).href;
  var ph = function (f) { return ROOT + 'assets/stories/photos/' + f; };
  var art = function (f) { return ROOT + 'assets/livro/' + f; };
  var bk = function (f) { return ROOT + 'assets/book/' + f; };

  /* As 23 fotos do casal (mesmas pessoas em todas). key = nome curto para K.photo(key).
     focus = object-position sugerido. aspect = proporção do arquivo. */
  var PICS = [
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
    ['pastel', 'p23-pastel.webp', '1:1', '2026-11-21', '50% 45%', 'Conhecemos o Pastel. Ainda não está em casa, mas já é nosso.', 'Salvador · abrigo de animais', 'O gatinho Pastel no colo do casal']
  ];
  var pics = {}, picList = [];
  PICS.forEach(function (r) {
    var o = { key: r[0], src: ph(r[1]), aspect: r[2], date: r[3], focus: r[4], caption: r[5], place: r[6], alt: r[7] };
    var p = r[3].split('-').map(Number); o.dt = new Date(p[0], p[1] - 1, p[2], 12);
    pics[r[0]] = o; picList.push(o);
  });

  var B = {
    // cenas pintadas (estilo guache, ver scratchpad/book/style-guide.md)
    art: {
      farol: art('farol.jpg'), aviao: art('aviao.jpg'), ceu: art('ceu.jpg'), lua: art('lua.jpg'), jardim: art('jardim.jpg'),
      buque: art('buque.jpg'), mural: art('mural.jpg'), varal: art('varal.jpg'), lanternas: art('lanternas.jpg'), estrada: art('estrada.jpg'),
      // conjunto de referência gerado para o livro (assets/book/)
      quarto: bk('quarto-noite.jpg'), mesa: bk('mesa-luz.jpg'), ponte: bk('ponte.jpg'), colina: bk('colina-arvore.jpg'),
      parque: bk('parque-noite.jpg'), natal: bk('janela-natal.jpg')
    },

    dedication: { to: 'Léo', from: 'Bia', line: 'escrito e guardado pela Bia', copy: 'Exemplar único · 1 de 1' },

    // p07–p08 · sete flores, sete motivos
    reasons: [
      'Porque você ri antes de terminar as próprias piadas.',
      'Porque o seu abraço tem o tamanho exato da minha cabeça.',
      'Porque você lembra como eu gosto do café sem eu pedir.',
      'Porque você canta errado no carro com a confiança de um astro.',
      'Porque, no dia ruim, você não tenta consertar: só fica.',
      'Porque você trata a Paçoca como se ela entendesse tudo. E ela entende.',
      'Porque com você até fila de banco vira passeio.'
    ],

    // p15 · dicionário
    dictionary: [
      { word: 'guaraná', cls: 's.m.', def: 'bebida que, derramada no tênis certo, muda uma vida inteira.' },
      { word: 'casa', cls: 's.f.', def: 'qualquer lugar onde você esteja de pijama.' },
      { word: 'domingo', cls: 's.m.', def: 'dia oficial de não fazer nada, juntos, de preferência no sofá.' },
      { word: 'saudade', cls: 's.f.', def: 'o que eu sinto quando você desce pra comprar pão.' },
      { word: 'paçoca', cls: 's.f.', def: '1. doce. 2. a cachorra mais mimada de Salvador.' },
      { word: 'nós', cls: 'pron.', def: 'eu e você, em qualquer ordem.' }
    ],

    // p17–p18 · programas pra dois (postais)
    dates: [
      { title: 'Pôr do sol no Farol da Barra', note: 'pipoca, canga e aplauso no fim, como manda a tradição.' },
      { title: 'Noite de fondue em casa', note: 'eu derrubo o morango, você finge que não viu.' },
      { title: 'Feira de São Joaquim cedinho', note: 'voltar com mais fruta do que cabe na geladeira.' },
      { title: 'Trilha em Morro de São Paulo', note: 'mochila leve, protetor desta vez lembrado.' },
      { title: 'Cinema de rua no Glauber', note: 'sessão das sete, chocolate contrabandeado na bolsa.' },
      { title: 'Aula de forró', note: 'pisar no seu pé com muito amor.' },
      { title: 'Café da manhã na cama', note: 'pão de queijo, suco e zero pressa.' },
      { title: 'Uma noite sem celular', note: 'só a gente, um baralho e aquela playlist.' }
    ],

    // p21 · pote de motivos (frases curtas para tirar do pote)
    jar: [
      'Você me faz querer ser gentil com o mundo.', 'Seu cheiro no meu moletom.', 'O jeito que você fala “bom dia, amor” ainda dormindo.',
      'Você sempre deixa o último pedaço pra mim (mesmo querendo).', 'Seu riso de criança no cinema.', 'Você me escuta até quando eu falo sem parar.',
      'O seu “vai dar certo” que sempre dá.', 'Você dança mal e dança mesmo assim.'
    ],

    // p23 · envelopes
    envelopes: [
      { when: 'Abra quando estiver com saudade', text: 'Fecha o olho. Lembra do cheiro de pastel na feira e do meu riso. Pronto: eu tô aí.' },
      { when: 'Abra quando o dia for difícil', text: 'Você já atravessou coisa pior e eu estava do lado. Continuo. Respira, que amanhã é outro dia.' },
      { when: 'Abra quando quiser rir', text: 'Lembra do meu grito na cachoeira da Chapada? Você ri disso até hoje. Pode rir de novo.' },
      { when: 'Abra quando não conseguir dormir', text: 'Conta comigo: um café, uma praia, uma pizza, um “vamos namorar?”... dormiu?' },
      { when: 'Abra quando a gente brigar', text: 'Eu já estou com saudade. Me liga. A gente sempre volta pro mesmo lugar: a gente.' },
      { when: 'Abra quando quiser saber se eu te amo', text: 'Sim. Ontem, hoje e no dia da sua pior piada.' }
    ],

    // p25 · raspadinha (quatro prêmios)
    prizes: [
      { title: 'Vale um cafuné sem hora pra acabar', note: 'válido inclusive em dia de jogo' },
      { title: 'Vale escolher o filme', note: 'sem direito a reclamação minha' },
      { title: 'Vale um jantar surpresa', note: 'eu reservo, você só aparece' },
      { title: 'Vale um dia inteiro de sim', note: 'dentro do razoável. talvez.' }
    ],

    // p27–p28 · o que o escuro guarda (8 segredos achados com a lanterna)
    secrets: [
      'Eu guardei o canudo do nosso primeiro café.', 'Eu ensaiei o “sim” do pedido no espelho, mesmo sem saber que viria.',
      'Eu tenho um print da sua primeira mensagem.', 'Eu choro em todo vídeo seu com a Paçoca.',
      'Eu já sei o nome dos nossos netos. Não vou contar.', 'Eu durmo melhor quando você ronca baixinho.',
      'Eu ainda tenho o tênis manchado de guaraná.', 'Eu escolheria você em qualquer festa, de novo.'
    ],

    // p29–p30 · lugares (visitados vêm de LCStoriesData.places) e próximos
    nextPlaces: [
      { name: 'Islândia', note: 'ver a aurora de mão dada, morrendo de frio', when: '2028' },
      { name: 'Lisboa', note: 'pastel de nata e bonde amarelo', when: '2027' },
      { name: 'Fernando de Noronha', note: 'mergulhar com tartaruga', when: 'um dia' },
      { name: 'Buenos Aires', note: 'tango (você prometeu tentar)', when: '2027' }
    ],

    // p32 · cupons do balcão de prêmios
    coupons: [
      { cost: 3, title: 'Massagem de 10 minutos' }, { cost: 5, title: 'Café da manhã na cama' },
      { cost: 8, title: 'Noite de jogos com pizza' }, { cost: 12, title: 'Fim de semana surpresa' }
    ],

    // p34 · quiz do casal
    quiz: [
      { q: 'O que caiu no meu tênis no dia em que a gente se conheceu?', a: ['Guaraná', 'Cerveja', 'Água de coco'], right: 0 },
      { q: 'Onde foi o pedido de namoro?', a: ['Na praia', 'No meio de uma pizza', 'No cinema'], right: 1 },
      { q: 'Qual foi a primeira viagem só nossa?', a: ['Chapada Diamantina', 'Itacaré', 'Rio de Janeiro'], right: 0 },
      { q: 'Como se chama a nossa cachorra?', a: ['Pipoca', 'Paçoca', 'Cocada'], right: 1 },
      { q: 'Qual o nome do gatinho que vai morar com a gente?', a: ['Pastel', 'Pudim', 'Biscoito'], right: 0 }
    ],

    // p37–p38 · folhinha de 2027 (um plano por mês)
    year: ['Praia no primeiro dia do ano', 'Carnaval de fantasia combinando', 'Quatro anos de nós (14/03)', 'Feriado na Chapada de novo',
      'Aprender a fazer pão', 'São João em Cachoeira', 'Férias: Lisboa?', 'Seu aniversário (23/08)', 'Plantar um pé de manjericão que sobreviva',
      'Show daquela banda', 'Maratona de filmes de terror (eu escondida)', 'Natal de bermuda, de novo'],

    // p39–p40 · cápsula do tempo
    capsule: [
      { item: 'o ingresso do show em SP', note: 'rasgado e grudado com durex' }, { item: 'uma foto de passaporte', note: 'a sua, séria demais' },
      { item: 'a rolha do vinho de um ano', note: 'com a data escrita a caneta' }, { item: 'uma carta para 2036', note: 'abrir só daqui a dez anos' }
    ],

    // p41 · pop-up: a história em quatro cenas
    story: [
      'Era uma vez uma terça qualquer, numa festa no Rio Vermelho.',
      'Um guaraná voou, um tênis branco nunca mais foi o mesmo.',
      'Um café que era pra ser rápido fechou a cafeteria.',
      'E, no meio de uma pizza, alguém perguntou: “vamos namorar?”'
    ],

    // p42 · a grande pergunta
    question: { q: 'Léo, você topa escrever o resto desse livro comigo?', yes: 'Sim, todo dia', no: 'Não', after: 'Eu sabia. Assinado e carimbado.' },

    // p43 · contrato (cláusulas)
    clauses: [
      'A parte Bia se compromete a dividir a última fatia de pizza, sob protesto.',
      'A parte Léo se compromete a rir das piadas da parte Bia, inclusive das repetidas.',
      'Domingo de chuva é feriado nacional dentro desta casa.',
      'Brigas terminam antes de dormir, ou no máximo no café da manhã.',
      'Este contrato se renova automaticamente, todos os dias, sem multa e sem prazo.'
    ],

    // p44 · cadeado
    padlock: { line: 'Fechado. A chave a gente joga no mar da Baía.', initials: 'B + L' },

    // contracapa
    closing: { line: 'Ainda tem muita página em branco. Que bom que é com você.', credit: 'Encadernado com carinho pela Love Cupido' }
  };

  var D = Object.create(S);           // herda tudo de LCStoriesData (d.couple, d.start, d.n, d.fmt, d.letter, d.places...)
  D.pics = pics;
  D.picList = picList;
  D.book = B;
  D.refresh = function (now) { S.refresh(now); return D; };
  window.LCBookData = D;
})();
