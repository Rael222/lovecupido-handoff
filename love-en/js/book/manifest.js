/* Love Cupido · Nosso livro (Bia & Léo) · manifesto das páginas
   Fonte única da ordem, títulos e capítulos. O motor (js/livro.js), o sumário, o cabeçalho e o
   plano (scratchpad/book/plan.md) leem daqui. Construtores de página NÃO editam este arquivo:
   título/capítulo mudam só por acordo (fale com quem mantém o motor).

   índice i: 0 = capa (p00) · 1..44 = páginas · 45 = contracapa (p45)
   lado: ímpar = página esquerda (L) · par = direita (R) · capa = R · contracapa = L
   folha k (0..22): frente = página 2k, verso = página 2k+1 (k=0: capa/p01 · k=22: p44/contracapa)
   ch: número do capítulo (romano no sumário); páginas de uma dupla compartilham o mesmo capítulo.
   g: grupo de construção (G1..G6) — ver plan.md */
(function () {
  'use strict';
  var P = [
    // id,   título no cabeçalho/sumário,           capítulo, grupo, tipo de cena
    ['p00', 'Capa',                                  0, 'E', 'capa'],
    ['p01', 'Exemplar único',                        0, 'E', 'ex-libris'],
    ['p02', 'Nossos capítulos',                      0, 'E', 'sumário'],
    ['p03', 'Aceso desde 14 de março',               1, 'G1', 'contador no farol'],
    ['p04', 'Correio aéreo',                         2, 'G1', 'carta trazida pelo aviãozinho'],
    ['p05', 'Lá em cima, no nosso dia',              3, 'G1', 'mapa do céu'],
    ['p06', 'A lua viu tudo',                        4, 'G1', 'fase da lua'],
    ['p07', 'Onde a gente floresce',                 5, 'G1', 'jardim (dupla, esq.)'],
    ['p08', 'Onde a gente floresce',                 5, 'G1', 'jardim (dupla, dir.)'],
    ['p09', 'Colcha de retalhos',                    6, 'G1', 'colagem montada peça a peça'],
    ['p10', 'Pregado na memória',                    7, 'G2', 'mural de cortiça'],
    ['p11', 'Cartas na mesa',                        8, 'G2', 'baralho do casal'],
    ['p12', 'Quatro poses, um flash',                9, 'G2', 'cabine de fotos'],
    ['p13', 'Cada lanterna, um desejo',             10, 'G2', 'lanternas (dupla, esq.)'],
    ['p14', 'Cada lanterna, um desejo',             10, 'G2', 'lanternas (dupla, dir.)'],
    ['p15', 'Verbetes só nossos',                   11, 'G2', 'dicionário com lupa'],
    ['p16', 'No varal do tempo',                    12, 'G2', 'varal de fotos datadas'],
    ['p17', 'Programas pra dois',                   13, 'G3', 'expositor de postais (dupla, esq.)'],
    ['p18', 'Programas pra dois',                   13, 'G3', 'expositor de postais (dupla, dir.)'],
    ['p19', 'Mesa de luz',                          14, 'G3', 'mesa de luz com slides (dupla, esq.)'],
    ['p20', 'Mesa de luz',                          14, 'G3', 'mesa de luz com slides (dupla, dir.)'],
    ['p21', 'Coisas que eu guardo',                 15, 'G3', 'guardados: pote de motivos (dupla, esq.)'],
    ['p22', 'Coisas que eu guardo',                 15, 'G3', 'guardados: caixinha de música (dupla, dir.)'],
    ['p23', 'Envelopes para dias certos',           16, 'G4', 'envelopes "abra quando"'],
    ['p24', 'Retrato a pinceladas',                 17, 'G4', 'cavalete: pintar o retrato'],
    ['p25', 'Bilhete premiado',                     18, 'G4', 'raspadinha'],
    ['p26', 'A trilha da gente',                    19, 'G4', 'a nossa música'],
    ['p27', 'O que o escuro guarda',                20, 'G4', 'quarto escuro com lanterna (dupla, esq.)'],
    ['p28', 'O que o escuro guarda',                20, 'G4', 'quarto escuro com lanterna (dupla, dir.)'],
    ['p29', 'Onde já fomos',                        21, 'G5', 'lugares visitados (dupla, esq.)'],
    ['p30', 'Pra onde a gente vai',                 21, 'G5', 'próximos destinos (dupla, dir.)'],
    ['p31', 'Parquinho de dois',                    22, 'G5', 'fliperama: dois minijogos (dupla, esq.)'],
    ['p32', 'Parquinho de dois',                    22, 'G5', 'balcão de prêmios (dupla, dir.)'],
    ['p33', 'Medalhas da gente',                    23, 'G5', 'colcha de conquistas'],
    ['p34', 'Quem conhece quem?',                   24, 'G5', 'quiz do casal'],
    ['p35', 'Natal de bermuda',                     25, 'G5', 'Natal (dupla, esq.)'],
    ['p36', 'Natal de bermuda',                     25, 'G5', 'Natal (dupla, dir.)'],
    ['p37', 'Folhinha de 2027',                     26, 'G6', 'calendário do ano (dupla, esq.)'],
    ['p38', 'Folhinha de 2027',                     26, 'G6', 'calendário do ano (dupla, dir.)'],
    ['p39', 'Cápsula do tempo',                     27, 'G6', 'cápsula do tempo (dupla, esq.)'],
    ['p40', 'Cápsula do tempo',                     27, 'G6', 'cápsula do tempo (dupla, dir.)'],
    ['p41', 'Era uma vez, numa terça',              28, 'G6', 'livro pop-up'],
    ['p42', 'Uma pergunta',                         29, 'G6', 'a grande pergunta'],
    ['p43', 'Cláusulas do amor',                    30, 'G6', 'contrato assinado com o dedo'],
    ['p44', 'Cadeado na ponte',                     31, 'G6', 'cadeado na ponte'],
    ['p45', 'Contracapa',                            0, 'E', 'contracapa']
  ];
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
    'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII'];
  var list = P.map(function (r, i) {
    return { i: i, id: r[0], title: r[1], ch: r[2], roman: ROMAN[r[2]] || '', group: r[3], type: r[4],
      side: i === 0 ? 'R' : i === P.length - 1 ? 'L' : (i % 2 ? 'L' : 'R'),
      folio: i > 0 && i < P.length - 1 ? i : null };
  });
  // primeira página de cada capítulo (para o sumário e para os tiques do rodapé)
  list.forEach(function (p, i) { p.chStart = i === 0 || i === list.length - 1 || p.ch !== list[i - 1].ch || p.ch === 0; });
  window.LCBookManifest = list;
})();
