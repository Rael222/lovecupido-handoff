/* Love Cupido · gift builder · testes (Node, sem dependências)
   node js/gift/derive.test.js
   1. motor de derivados (js/gift/derive.js) contra valores conhecidos: exemplos do livro de Meeus,
      fases da Lua reais (eclipses), equinócios publicados, tempo sidéreo, fusos com horário de verão.
   2. adaptador (js/gift/adapter.js): o exemplo Bia & Léo gerado a partir do config tem as mesmas chaves
      (e os mesmos valores) que js/stories/data.js e js/book/data.js. */
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const G = require('./derive.js');
const C = require('./config.js');
const A = require('./adapter.js');

let pass = 0, fail = 0;
const info = [];
function ok(cond, name, detail) {
  if (cond) { pass++; console.log('  ok  ' + name); } else { fail++; console.log('  FAIL ' + name + (detail ? '  → ' + detail : '')); }
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const nf = (n) => Number(n).toLocaleString('pt-BR');
const minutesApart = (a, b) => Math.abs(+a - +b) / 6e4;
const iso = (d) => d.toISOString().replace('.000', '');

console.log('\n# Lua: posição e iluminação (Meeus)');
{
  const m = G.moonPosition(2448724.5);          // Ex. 47.a: 1992-04-12 0h TD
  ok(near(m.lambda, 133.162655, 0.002), 'Ex. 47.a longitude 133.162655°', m.lambda.toFixed(6));
  ok(near(m.beta, -3.229126, 0.002), 'Ex. 47.a latitude −3.229126°', m.beta.toFixed(6));
  ok(near(m.delta, 368409.7, 5), 'Ex. 47.a distância 368409,7 km', m.delta.toFixed(1));
  const k = G.moonPhaseJDE(2448724.5).fraction;   // Ex. 48.a: k = 0,6786
  ok(near(k, 0.6786, 0.002), 'Ex. 48.a fração iluminada 0,6786', k.toFixed(4));
}

console.log('\n# Lua: instantes das fases (Meeus cap. 49 + datas reais)');
{
  ok(near(G.phaseJDE(-283), 2443192.65118, 0.00002), 'Ex. 49.a lua nova 1977-02-18 JDE 2443192.65118', G.phaseJDE(-283).toFixed(5));
  const cases = [
    ['full', '2024-03-25T07:00:00Z', 'lua cheia do eclipse penumbral 25/03/2024 07:00 UTC'],
    ['new', '2024-04-08T18:21:00Z', 'lua nova do eclipse solar total 08/04/2024 18:21 UTC'],
    ['full', '2022-11-08T11:02:00Z', 'lua cheia do eclipse lunar total 08/11/2022 11:02 UTC'],
    ['new', '2017-08-21T18:30:00Z', 'lua nova do eclipse solar 21/08/2017 18:30 UTC'],
    ['full', '2019-01-21T05:16:00Z', 'lua cheia do eclipse lunar 21/01/2019 05:16 UTC'],
    ['last', '2023-03-15T02:08:00Z', 'quarto minguante 15/03/2023 02:08 UTC (noite do dia 1 do exemplo)'],
  ];
  cases.forEach(([type, t, label]) => {
    const want = new Date(t);
    const got = G.nextPhase(new Date(+want - 5 * 864e5), type);
    ok(got && minutesApart(got, want) <= 3, label, got && iso(got));
  });
  const full = G.moonPhase(new Date('2024-03-25T07:00:00Z'), -13);
  ok(full.illumination >= 99 && full.name === 'Lua cheia', 'iluminação ≈100% na lua cheia', full.illuminationPrecise + '% ' + full.name);
  const nw = G.moonPhase(new Date('2024-04-08T18:21:00Z'), 40);
  ok(nw.illumination <= 1 && nw.name === 'Lua nova', 'iluminação ≈0% na lua nova', nw.illuminationPrecise + '% ' + nw.name);
  const fq = G.moonPhase(G.nextPhase(new Date('2024-04-10T00:00:00Z'), 'first'), -23);
  ok(near(fq.fraction, 0.5, 0.012) && fq.name === 'Quarto crescente', 'quarto crescente ≈50%', fq.illuminationPrecise + '% ' + fq.name);
}

console.log('\n# Exemplo do site: 14/03/2023 21h30, Salvador');
{
  const t = G.zonedToInstant('2023-03-14', '21:30', 'America/Bahia');
  ok(iso(t) === '2023-03-15T00:30:00Z', 'fuso America/Bahia (UTC−3) → 2023-03-15 00:30 UTC', iso(t));
  const m = G.moonPhase(t, -13.0108);
  ok(m.name === 'Quarto minguante', 'fase: Quarto minguante (o que s07 mostra)', m.name);
  // valor astronômico: ~50,9% (1h38 antes do quarto minguante exato). s07 usa a fórmula curta (SunCalc) e mostra 49%.
  ok(near(m.illuminationPrecise, 50.9, 0.4), 'iluminação 50,9% ± 0,4 (Meeus)', m.illuminationPrecise + '%');
  ok(m.illumination >= 46 && m.illumination <= 52, 'iluminação na faixa esperada do s07 (46–52%)', m.illumination + '%');
  ok(m.southern === true && m.litSide === 'right' && m.waxing === false, 'hemisfério sul: minguante iluminada à direita', `${m.litSide}, waxing=${m.waxing}`);
  const mn = G.moonPhase(t, 40.7);
  ok(mn.litSide === 'left', 'hemisfério norte: minguante iluminada à esquerda', mn.litSide);
  const s = G.season(t, -13);
  ok(s.name === 'Verão' && s.hemisphere === 'sul', 'estação no sul: Verão', `${s.name} dia ${s.day}`);
  ok(G.season(t, 40).name === 'Inverno', 'mesma noite no norte: Inverno', G.season(t, 40).name);
  const all = G.derive({ date: '2023-03-14', time: '21:30', tz: 'America/Bahia', lat: -13.0108, lng: -38.4906 }, new Date('2026-12-06T15:00:00Z'));
  ok(all.dayOne.weekday === 'terça-feira', 'dia da semana: terça-feira', all.dayOne.weekday);
  ok(all.dayOne.dayOfYear === 73, 'dia do ano: 73', all.dayOne.dayOfYear);
  ok(all.elapsed.days === 1362 && all.elapsed.years === 3 && all.elapsed.ymd.m === 8 && all.elapsed.ymd.d === 21, 'tempo juntos em 06/12/2026 12h: 1362 dias = 3 anos, 8 meses e 21 dias', `${all.elapsed.days} dias, ${all.elapsed.together}`);
  ok(all.elapsed.weeks === 194, 'semanas: 194', all.elapsed.weeks);
  ok(all.elapsed.weekends === 195, 'fins de semana (sábados) vividos: 195', all.elapsed.weekends);
  ok(all.fullMoons === 46, 'luas cheias desde o dia 1: 46', all.fullMoons);
  ok(all.calendar.firstWeekday === 3 && all.calendar.days === 31 && all.calendar.weeks[2][2] === 14, 'calendário de março/2023: começa na quarta, dia 14 na 3ª semana', JSON.stringify(all.calendar.weeks[2]));
  const a3 = all.anniversaries[2];
  ok(a3.years === 3 && a3.name === 'couro' && a3.date === '2026-03-14' && a3.past, 'bodas: 3 anos = couro (14/03/2026, já passou)', JSON.stringify({ y: a3.years, n: a3.name, d: a3.date }));
  ok(all.anniversaries[3].daysLeft === 99, 'próximas bodas (flores, 4 anos) em 99 dias', all.anniversaries[3].daysLeft);
  ok(all.nextMilestone && all.nextMilestone.years === 4 && all.nextMilestone.daysLeft === 99, 'próximo marco: 4 anos (bodas de flores), daqui a 99 dias', all.nextMilestone && `${all.nextMilestone.label} em ${all.nextMilestone.daysLeft}`);
  ok(all.heartbeats === all.elapsed.minutes * 72, 'batimentos = minutos × 72', nf(all.heartbeats));
  ok(near(all.orbitLaps, 3.73, 0.01), 'voltas ao redor do Sol ≈ 3,73', all.orbitLaps);
  ok(near(all.starMap.lstDeg, (G.gmst(all.instant) - 38.4906 + 360) % 360, 1e-3) && all.starMap.zenith.dec === -13.0108, 'céu: zênite = (tempo sidéreo local, latitude)', all.starMap.lst.text);
}

console.log('\n# Tempo sidéreo (Meeus cap. 12)');
{
  const g1 = G.gmst(new Date(Date.UTC(1987, 3, 10, 0, 0, 0)));
  ok(near(g1, 197.693195, 0.0005), 'Ex. 12.a 1987-04-10 0h UT: 13h10m46,3668s', G.degToHms(g1).text);
  const g2 = G.gmst(new Date(Date.UTC(1987, 3, 10, 19, 21, 0)));
  ok(near(g2, 128.7378734, 0.0005), 'Ex. 12.b 1987-04-10 19h21 UT: 8h34m57,0896s', G.degToHms(g2).text);
  const sm = G.starMap(new Date(Date.UTC(1987, 3, 10, 19, 21, 0)), -13, -38.5);
  ok(near(sm.lstDeg, (128.7378734 - 38.5 + 360) % 360, 0.001), 'tempo sidéreo local = GMST + longitude', sm.lst.text);
}

console.log('\n# Equinócios e solstícios (Meeus cap. 27)');
{
  const e62 = G.equinoxes(1962);
  ok(minutesApart(e62.june, new Date(Date.UTC(1962, 5, 21, 21, 25, 8) - 34e3)) < 2, 'Ex. 27.a solstício de junho/1962: 21h25m08s TD', iso(e62.june));
  const e = G.equinoxes(2024);
  ok(minutesApart(e.march, new Date('2024-03-20T03:06:00Z')) < 2, 'equinócio de março/2024 03:06 UTC', iso(e.march));
  ok(minutesApart(e.june, new Date('2024-06-20T20:51:00Z')) < 2, 'solstício de junho/2024 20:51 UTC', iso(e.june));
  ok(minutesApart(e.september, new Date('2024-09-22T12:44:00Z')) < 2, 'equinócio de setembro/2024 12:44 UTC', iso(e.september));
  ok(minutesApart(e.december, new Date('2024-12-21T09:21:00Z')) < 2, 'solstício de dezembro/2024 09:21 UTC', iso(e.december));
}

console.log('\n# Fusos (IANA) e calendário');
{
  // 2015: horário de verão em São Paulo (UTC−2) — 1º de janeiro 20h → 22h UTC
  ok(iso(G.zonedToInstant('2015-01-01', '20:00', 'America/Sao_Paulo')) === '2015-01-01T22:00:00Z', 'São Paulo no horário de verão de 2015 (UTC−2)');
  ok(iso(G.zonedToInstant('2023-01-01', '20:00', 'America/Sao_Paulo')) === '2023-01-01T23:00:00Z', 'São Paulo sem horário de verão em 2023 (UTC−3)');
  ok(iso(G.zonedToInstant('2024-07-04', '09:00', 'Europe/Lisbon')) === '2024-07-04T08:00:00Z', 'Lisboa no verão (UTC+1)');
  ok(iso(G.zonedToInstant('2020-06-10', '18:00', 'America/Manaus')) === '2020-06-10T22:00:00Z', 'Manaus (UTC−4)');
  const w = G.wallClock(new Date('2023-03-15T00:30:00Z'), 'America/Bahia');
  ok(w.d === 14 && w.h === 21 && w.weekday === 2, 'relógio de parede em Salvador: 14, 21h, terça');
  const feb = G.anniversaries('2020-02-29', '10:00', 'America/Sao_Paulo', new Date('2026-12-06'), 3);
  ok(feb[0].date === '2021-02-28' && feb[3 - 1].date === '2023-02-28', 'aniversário de 29/02 cai em 28/02 nos anos comuns', feb.map((x) => x.date).join(', '));
  ok(G.calendarMonth(2024, 2).days === 29, 'fevereiro/2024 tem 29 dias');
}

console.log('\n# Palavra secreta');
{
  ok(C.normalizeWord('Guaraná').word === 'GUARANA' && C.normalizeWord('Guaraná').display === 'GUARANÁ', 'acentos: GUARANÁ → GUARANA');
  ok(C.normalizeWord('coração').word === 'CORACAO', 'ç e til: CORAÇÃO → CORACAO');
  ok(!C.normalizeWord('amo').ok, 'menos de 4 letras é recusado');
  ok(!C.normalizeWord('paciência').ok, 'mais de 8 letras é recusado');
  ok(!C.normalizeWord('meu amor').ok && !C.normalizeWord('abc1').ok, 'espaço e números são recusados');
}

/* ------------------------------------------------------------------ adaptador x data.js */
console.log('\n# Adaptador: exemplo gerado do config × js/stories/data.js e js/book/data.js');
{
  const ROOT = 'http://127.0.0.1:5173/';
  const sandbox = { console, URL, Date, Math, Intl, Number, String, Object, Array, JSON };
  sandbox.window = sandbox;
  sandbox.location = { href: ROOT + 'presente/bia-e-leo.html', search: '' };
  sandbox.document = { currentScript: { src: ROOT + 'js/stories/data.js' } };
  vm.createContext(sandbox);
  const run = (rel, src) => { sandbox.document.currentScript = { src: ROOT + rel }; vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', rel), 'utf8'), sandbox, { filename: rel }); };
  run('js/stories/data.js'); run('js/book/data.js');
  const realS = sandbox.LCStoriesData, realB = sandbox.LCBookData;
  const NOW = new Date('2026-12-06T15:00:00Z');
  realS.refresh(NOW);
  const gen = A.install(C.demo(), { root: ROOT, now: NOW });
  const S = gen.stories, B = gen.book;

  // chaves (recursivo): o que falta no gerado é falha; o que sobra é informação
  const missing = [], extra = [];
  const IGNORE_VALUES = /^(n\.|start$|dayOne\.date$|startInstant)/;
  function shape(real, mine, p) {
    if (real === null || typeof real !== 'object' || real instanceof Date) return;
    if (typeof real === 'function') return;
    const rk = Array.isArray(real) ? (real.length ? ['0'] : []) : Object.keys(real);
    rk.forEach((k) => {
      const key = p ? p + '.' + k : k;
      if (mine == null || !(k in Object(mine))) { missing.push(key); return; }
      shape(real[k], mine[k], key);
    });
    if (mine && typeof mine === 'object' && !Array.isArray(mine) && !(mine instanceof Date)) {
      Object.keys(mine).forEach((k) => { if (!(k in real)) extra.push(p ? p + '.' + k : k); });
    }
  }
  shape(realS, S, '');
  const bookOwn = { pics: realB.pics, picList: realB.picList, book: realB.book };
  shape(bookOwn, { pics: B.pics, picList: B.picList, book: B.book }, 'book');
  ok(missing.length === 0, 'nenhuma chave de data.js falta no objeto gerado', missing.join(', '));
  if (extra.length) info.push('chaves a mais (para a integração): ' + Array.from(new Set(extra.map((k) => k.replace(/\.\d+\./g, '.*.')))).join(', '));

  // valores: tudo o que não é número derivado deve ser igual
  const diffs = [];
  function same(real, mine, p) {
    if (IGNORE_VALUES.test(p)) return;
    if (typeof real === 'function') return;
    if (real instanceof Date) { if (!(mine instanceof Date) || +real !== +mine) diffs.push(p); return; }
    if (real === null || typeof real !== 'object') { if (real !== mine) diffs.push(`${p}: ${JSON.stringify(real)} ≠ ${JSON.stringify(mine)}`); return; }
    Object.keys(real).forEach((k) => { if (mine && k in Object(mine)) same(real[k], mine[k], p ? p + '.' + k : k); });
  }
  Object.keys(realS).filter((k) => k !== 'n' && k !== 'fmt').forEach((k) => same(realS[k], S[k], k));
  same(bookOwn, { pics: B.pics, picList: B.picList, book: B.book }, 'book');
  ok(diffs.length === 0, 'todos os valores de conteúdo iguais aos de data.js (nomes, datas, fotos, textos, livro)', diffs.slice(0, 12).join(' | '));
  ok(+S.start === +realS.start, 'start (relógio de parede) igual ao de data.js', S.start.toString());

  // números derivados: inteiros iguais; lua com o algoritmo novo (data.js usa uma média e dá ~52%)
  const nKeys = ['days', 'hours', 'minutes', 'weeks', 'weekends', 'months', 'years', 'together', 'seasons', 'laps', 'kmSpace', 'heartbeats', 'songPlays', 'routeKm', 'milestonesReached'];
  const nd = nKeys.filter((k) => JSON.stringify(realS.n[k]) !== JSON.stringify(S.n[k])).map((k) => `${k}: ${realS.n[k]} ≠ ${S.n[k]}`);
  ok(nd.length === 0, 'n.*: dias, horas, minutos, semanas, fins de semana, meses, anos, km, batimentos… iguais', nd.join(' | '));
  ok(Math.abs(realS.n.moons - S.n.moons) <= 1, `n.moons: luas cheias (data.js ${realS.n.moons}, motor novo ${S.n.moons}, diferença ≤ 1 pela média x instante real)`);
  ok(S.n.dayOne.moon.name === realS.n.dayOne.moon.name, `n.dayOne.moon.name igual (${S.n.dayOne.moon.name})`);
  info.push(`iluminação do dia 1: data.js (média) ${realS.n.dayOne.moon.illumination}% · s07 (SunCalc) 49% · motor novo (Meeus) ${S.n.dayOne.moon.illumination}%`);
  ok(S.n.dayOne.weekday === realS.n.dayOne.weekday && S.n.dayOne.dayOfYear === realS.n.dayOne.dayOfYear, 'n.dayOne: dia da semana e dia do ano iguais');
  ok(S.n.dayOne.season.name === realS.n.dayOne.season.name, `n.dayOne.season igual (${S.n.dayOne.season.name}; data.js dia ${realS.n.dayOne.season.day}, astronômico dia ${S.n.dayOne.season.day})`);
  ok(+S.n.anniversary.nextDate === +realS.n.anniversary.nextDate && S.n.anniversary.daysLeft === realS.n.anniversary.daysLeft, 'n.anniversary igual');
  ok(JSON.stringify(S.n.percentile) === JSON.stringify(realS.n.percentile), 'n.percentile (curva "entre 100 casais") igual');

  // um cliente novo (sem fotos do exemplo): o objeto também tem todas as chaves
  const cust = C.blank('both');
  Object.assign(cust.couple, { from: 'Ana', to: 'Rui', toPronoun: 'ele' });
  Object.assign(cust.start, { date: '2021-06-12', time: '19:00', city: C.findCity('Lisboa') });
  cust.song.title = 'Nossa canção';
  cust.photos = [1, 2, 3].map((i) => ({ id: 'ph_' + i, store: 'idb', focus: { x: 50, y: 40 }, caption: 'Foto ' + i, date: '2022-0' + i + '-10', url: 'blob:x/' + i }));
  cust.letter.text = 'Rui, obrigado por tudo. Você é o meu lugar preferido.';
  cust.secretWord.input = 'Sorriso';
  C.prefillChapters(cust);
  const g2 = A.install(cust, { root: ROOT, now: NOW });
  const miss2 = []; missing.length = 0; shape(realS, g2.stories, ''); shape(bookOwn, { pics: g2.book.pics, picList: g2.book.picList, book: g2.book.book }, 'book');
  ok(missing.length === 0, 'config de cliente novo também gera todas as chaves', missing.concat(miss2).join(', '));
  ok(g2.stories.secretWord.word === 'SORRISO' && g2.stories.photos.casal.src === 'blob:x/1' && g2.book.pics.pastel && g2.book.book.question.q.startsWith('Rui,'),
    'cliente novo: palavra, capa, fotos do livro por papel e marcadores {para} resolvidos');
  ok(g2.stories.dayOne.place === 'Lisboa · Portugal' || g2.stories.dayOne.place === 'Lisboa, Portugal', 'cidade fora do Brasil', g2.stories.dayOne.place);
  ok(g2.stories.n.dayOne.season.name === 'Primavera' && g2.stories.n.dayOne.season.hemisphere === 'norte', 'Lisboa em 12/06 (antes do solstício): primavera no hemisfério norte', g2.stories.n.dayOne.season.name);
}

console.log('\n' + info.map((s) => '  · ' + s).join('\n'));
console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exitCode = fail ? 1 : 0;
