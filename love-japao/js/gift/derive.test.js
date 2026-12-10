/* Love Cupido · gift builder · testes (Node, sem dependências) — edição japonesa
   node js/gift/derive.test.js
   1. motor de derivados (js/gift/derive.js) contra valores conhecidos: exemplos do livro de Meeus,
      fases da Lua reais (eclipses), equinócios publicados, tempo sidéreo, fusos, 二十四節気 publicados.
   2. nomes japoneses: lua (新月…有明月), estações 春夏秋冬 por hemisfério, 結婚記念日, contadores.
   3. adaptador (js/gift/adapter.js): o exemplo ゆい & はると gerado a partir do config tem as mesmas chaves
      (e os mesmos valores) que js/stories/data.js; configs de cliente (大阪/ソウル, 札幌) saem corretos. */
'use strict';
process.env.TZ = 'Asia/Tokyo';            // data.js usa o relógio local (JST): rodar o teste no fuso do exemplo
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const G = require('./derive.js');
const C = require('./config.js');
const A = require('./adapter.js');

let pass = 0, fail = 0;
const info = [];
function ok(cond, name, detail) {
  if (cond) { pass++; console.log('  ok  ' + name); } else { fail++; console.log('  FAIL ' + name + (detail !== undefined ? '  → ' + detail : '')); }
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const minutesApart = (a, b) => Math.abs(+a - +b) / 6e4;
const iso = (d) => d.toISOString().replace('.000', '');

console.log('\n# 月: 位置と輝面比 (Meeus)');
{
  const m = G.moonPosition(2448724.5);
  ok(near(m.lambda, 133.162655, 0.002), 'Ex. 47.a longitude 133.162655°', m.lambda.toFixed(6));
  ok(near(m.beta, -3.229126, 0.002), 'Ex. 47.a latitude −3.229126°', m.beta.toFixed(6));
  ok(near(m.delta, 368409.7, 5), 'Ex. 47.a distância 368409,7 km', m.delta.toFixed(1));
  ok(near(G.moonPhaseJDE(2448724.5).fraction, 0.6786, 0.002), 'Ex. 48.a fração iluminada 0,6786');
}

console.log('\n# 月: 朔望の瞬間 (Meeus 49 + 実際の日時)');
{
  ok(near(G.phaseJDE(-283), 2443192.65118, 0.00002), 'Ex. 49.a lua nova 1977-02-18');
  [['full', '2024-03-25T07:00:00Z', '満月 2024-03-25 07:00 UTC'], ['new', '2024-04-08T18:21:00Z', '新月 2024-04-08 18:21 UTC (皆既日食)'],
    ['full', '2022-11-08T11:02:00Z', '満月 2022-11-08 11:02 UTC (皆既月食)'], ['last', '2023-03-15T02:08:00Z', '下弦 2023-03-15 02:08 UTC (見本の夜)']].forEach(([type, t, label]) => {
    const want = new Date(t), got = G.nextPhase(new Date(+want - 5 * 864e5), type);
    ok(got && minutesApart(got, want) <= 3, label, got && iso(got));
  });
  const full = G.moonPhase(new Date('2024-03-25T07:00:00Z'), 35);
  ok(full.illumination >= 99 && full.name === '満月' && full.kana === 'まんげつ', '満月 ≈100%', full.illuminationPrecise + '% ' + full.name);
  const nw = G.moonPhase(new Date('2024-04-08T18:21:00Z'), 35);
  ok(nw.illumination <= 1 && nw.name === '新月', '新月 ≈0%', nw.name);
  const fq = G.moonPhase(G.nextPhase(new Date('2024-04-10T00:00:00Z'), 'first'), 35);
  ok(near(fq.fraction, 0.5, 0.012) && fq.name === '上弦の月', '上弦の月 ≈50%', fq.name);
  // 十三夜 (lua do 13º dia, ~p 0,4) e 三日月 (~3 dias)
  const nm = G.nextPhase(new Date('2024-04-01T00:00:00Z'), 'new');
  ok(G.moonPhase(new Date(+nm + 2.6 * 864e5), 35).name === '三日月', '新月 + 2,6日 = 三日月');
  ok(G.moonPhase(new Date(+nm + 11.3 * 864e5), 35).name === '十三夜', '新月 + 11,3日 = 十三夜');
  ok(G.moonPhase(new Date(+nm + 18.5 * 864e5), 35).name === '寝待月', '新月 + 18,5日 = 寝待月');
  ok(G.moonPhase(new Date(+nm + 26 * 864e5), 35).name === '有明月', '新月 + 26日 = 有明月');
}

console.log('\n# 見本: 2023年3月14日 21時30分, 東京・下北沢');
{
  const t = G.zonedToInstant('2023-03-14', '21:30', 'Asia/Tokyo');
  ok(iso(t) === '2023-03-14T12:30:00Z', 'Asia/Tokyo (UTC+9) → 2023-03-14 12:30 UTC', iso(t));
  const m = G.moonPhase(t, 35.6613);
  ok(m.name === '下弦の月' && m.kana === 'かげんのつき', '月: 下弦の月', m.name);
  ok(m.southern === false && m.litSide === 'left' && m.waxing === false, '北半球: 欠けていく月は左側が光る', m.litSide);
  const s = G.season(t, 35.6613, 'Asia/Tokyo');
  ok(s.name === '春' && s.kana === 'はる' && s.day === 14 && s.hemisphere === '北', '季節: 春・14日目・北', `${s.name} ${s.day}日目`);
  ok(s.sekki.name === '啓蟄' && s.sekki.kana === 'けいちつ', '二十四節気: 啓蟄', s.sekki.name + ' λ=' + s.sekki.longitude);
  const all = G.derive({ date: '2023-03-14', time: '21:30', tz: 'Asia/Tokyo', lat: 35.6613, lng: 139.668 }, new Date('2026-12-06T15:00:00Z'));
  ok(all.dayOne.weekday === '火曜日' && all.dayOne.weekdayShort === '火', '曜日: 火曜日', all.dayOne.weekday);
  ok(all.dayOne.label === '2023年3月14日', 'ラベル 2023年3月14日', all.dayOne.label);
  ok(all.elapsed.together === '3年8か月22日', 'いっしょに: 3年8か月22日 (2026-12-07 0時 JST)', all.elapsed.together);
  ok(all.calendar.monthName === '3月' && all.calendar.wafu === '弥生' && all.calendar.weekdayLabels.join('') === '日月火水木金土', 'カレンダー: 3月・弥生・日月火…');
  const a3 = all.anniversaries[2];
  ok(a3.years === 3 && a3.name === '革婚式' && a3.kanji === '革', '3周年 = 革婚式', a3.name);
  ok(/^4周年 · 花婚式$/.test(all.nextMilestone.label), '次の節目: 4周年 · 花婚式', all.nextMilestone.label);
}

console.log('\n# 季節 (北/南) と二十四節気');
{
  const sp = G.season(G.zonedToInstant('2024-07-04', '09:00', 'America/Sao_Paulo'), -23.55, 'America/Sao_Paulo');
  ok(sp.name === '冬' && sp.hemisphere === '南', '南半球の7月 = 冬', sp.name);
  const syd = G.season(G.zonedToInstant('2024-10-10', '12:00', 'Australia/Sydney'), -33.87, 'Australia/Sydney');
  ok(syd.name === '春' && syd.day === 40, 'シドニーの10月10日 = 春・40日目', `${syd.name} ${syd.day}`);
  const dec = G.season(G.zonedToInstant('2025-01-15', '12:00', 'Asia/Tokyo'), 35, 'Asia/Tokyo');
  ok(dec.name === '冬' && dec.day === 46, '1月15日 = 冬・46日目 (12月1日から)', `${dec.name} ${dec.day}`);
  // 二十四節気: 国立天文台の暦要項 (JST)
  [['2024-02-04', '17:50', '立春'], ['2024-02-04', '17:00', '大寒'], ['2024-03-20', '12:06', '春分'], ['2024-06-21', '05:51', '夏至'],
    ['2024-08-07', '09:09', '立秋'], ['2024-12-21', '18:21', '冬至'], ['2025-01-05', '12:00', '小寒'], ['2025-01-05', '11:00', '冬至']].forEach(([d, tm, want]) => {
    const got = G.sekki(G.zonedToInstant(d, tm, 'Asia/Tokyo')).name;
    ok(got === want, `${d} ${tm} JST = ${want}`, got);
  });
}

console.log('\n# 恒星時・分点 (Meeus)');
{
  ok(near(G.gmst(new Date(Date.UTC(1987, 3, 10, 0, 0, 0))), 197.693195, 0.0005), 'Ex. 12.a');
  const e = G.equinoxes(2024);
  ok(minutesApart(e.march, new Date('2024-03-20T03:06:00Z')) < 2, '春分 2024 03:06 UTC', iso(e.march));
  ok(minutesApart(e.december, new Date('2024-12-21T09:21:00Z')) < 2, '冬至 2024 09:21 UTC', iso(e.december));
}

console.log('\n# タイムゾーン');
{
  ok(iso(G.zonedToInstant('2021-11-02', '07:15', 'Asia/Tokyo')) === '2021-11-01T22:15:00Z', '大阪 2021-11-02 07:15 JST → 前日 22:15 UTC');
  ok(iso(G.zonedToInstant('2024-07-04', '09:00', 'Europe/Lisbon')) === '2024-07-04T08:00:00Z', 'リスボン夏時間 (UTC+1)');
  ok(iso(G.zonedToInstant('2015-01-01', '20:00', 'America/Sao_Paulo')) === '2015-01-01T22:00:00Z', 'サンパウロ夏時間 2015 (UTC−2)');
}

console.log('\n# ひみつの言葉');
{
  const a = C.normalizeWord('', 'レモン');
  ok(a.ok && a.word === 'REMON' && a.display === 'レモン' && a.kana === 'れもん', 'カタカナは自動でローマ字に: レモン → REMON', JSON.stringify(a));
  const b = C.normalizeWord('EGAO', '笑顔');
  ok(b.ok && b.word === 'EGAO' && b.display === '笑顔', '漢字 + つづり: 笑顔 / EGAO');
  ok(!C.normalizeWord('', '笑顔').ok, '漢字だけ (読みなし) はエラー');
  ok(C.normalizeWord('', '笑顔', 'えがお').word === 'EGAO', '漢字 + 読み (えがお) → EGAO');
  ok(C.normalizeWord('', 'ほっぺ').word === 'HOPPE' && C.normalizeWord('', 'きゅんきゅん').word === 'KYUNKYUN', '促音・拗音: ほっぺ → HOPPE, きゅんきゅん → KYUNKYUN');
  ok(C.normalizeWord('', 'しゃしん').word === 'SHASHIN', 'しゃしん → SHASHIN', C.normalizeWord('', 'しゃしん').word);
  ok(!C.normalizeWord('AMO').ok && !C.normalizeWord('NUKUMORII').ok, '3文字・9文字はエラー');
}

/* ------------------------------------------------------------------ adaptador x data.js */
console.log('\n# アダプター: 見本 (config) × js/stories/data.js');
const ROOT = 'http://127.0.0.1:5181/';
const NOW = new Date('2026-12-06T15:00:00Z');
{
  const sandbox = { console, URL, Date, Math, Intl, Number, String, Object, Array, JSON };
  sandbox.window = sandbox;
  sandbox.location = { href: ROOT + 'presente/bia-e-leo.html', search: '' };
  sandbox.document = { currentScript: { src: ROOT + 'js/stories/data.js' } };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'stories', 'data.js'), 'utf8'), sandbox, { filename: 'data.js' });
  const realS = sandbox.LCStoriesData;
  realS.refresh(NOW);
  const S = A.install(C.demo(), { root: ROOT, now: NOW }).stories;

  const missing = [], extra = [];
  function shape(real, mine, p) {
    if (real === null || typeof real !== 'object' || real instanceof Date || typeof real === 'function') return;
    const rk = Array.isArray(real) ? (real.length ? ['0'] : []) : Object.keys(real);
    rk.forEach((k) => {
      const key = p ? p + '.' + k : k;
      if (mine == null || !(k in Object(mine))) { missing.push(key); return; }
      shape(real[k], mine[k], key);
    });
    if (mine && typeof mine === 'object' && !Array.isArray(mine) && !(mine instanceof Date)) Object.keys(mine).forEach((k) => { if (!(k in real)) extra.push(p ? p + '.' + k : k); });
  }
  shape(realS, S, '');
  ok(missing.length === 0, 'data.js のキーはすべてある', missing.join(', '));
  if (extra.length) info.push('追加キー: ' + Array.from(new Set(extra.map((k) => k.replace(/\.\d+\./g, '.*.')))).join(', '));

  const diffs = [];
  const IGNORE = /^(n\.|start$|dayOne\.date$|dayOne\.instant$|startInstant)/;
  function same(real, mine, p) {
    if (IGNORE.test(p) || typeof real === 'function') return;
    if (real instanceof Date) { if (!(mine instanceof Date) || +real !== +mine) diffs.push(p); return; }
    if (real === null || typeof real !== 'object') { if (real !== mine) diffs.push(`${p}: ${JSON.stringify(real)} ≠ ${JSON.stringify(mine)}`); return; }
    Object.keys(real).forEach((k) => { if (mine && k in Object(mine)) same(real[k], mine[k], p ? p + '.' + k : k); });
  }
  Object.keys(realS).filter((k) => k !== 'n' && k !== 'fmt').forEach((k) => same(realS[k], S[k], k));
  ok(diffs.length === 0, '内容の値はすべて data.js と同じ (名前・日付・写真・文・場所…)', diffs.slice(0, 12).join(' | '));
  ok(+S.start === +realS.start && +S.dayOne.instant === +realS.dayOne.instant, 'start と dayOne.instant が同じ', iso(S.dayOne.instant));
  const dt = new Date(2023, 2, 14, 21, 30);
  const fd = Object.keys(realS.fmt).filter((k) => typeof realS.fmt[k] === 'function' && k !== 'plural' && k !== 'kanji' && k !== 'nf' && k !== 'pad').filter((k) => realS.fmt[k](dt) !== S.fmt[k](dt));
  ok(fd.length === 0 && S.fmt.plural(3, '年') === '3年', 'fmt (long, dm, short, full, mon, monEn, wafu, weekday, wd, longWd, time, plural) が同じ', fd.join(','));

  const nKeys = ['days', 'hours', 'minutes', 'weeks', 'weekends', 'months', 'years', 'together', 'seasons', 'laps', 'kmSpace', 'heartbeats', 'songPlays', 'routeKm', 'milestonesReached'];
  const nd = nKeys.filter((k) => JSON.stringify(realS.n[k]) !== JSON.stringify(S.n[k])).map((k) => `${k}: ${realS.n[k]} ≠ ${S.n[k]}`);
  ok(nd.length === 0, 'n.*: 日数・時間・週・月・年・together・km・鼓動… が同じ', nd.join(' | '));
  ok(Math.abs(realS.n.moons - S.n.moons) <= 1, `n.moons (data.js ${realS.n.moons}, Meeus ${S.n.moons})`);
  ok(S.n.dayOne.moon.name === realS.n.dayOne.moon.name && S.n.dayOne.moon.kana === realS.n.dayOne.moon.kana, `月の名前 ${S.n.dayOne.moon.name}`);
  info.push(`はじまりの日の輝面比: data.js ${realS.n.dayOne.moon.illumination}% · Meeus ${S.n.dayOne.moon.illumination}%`);
  const sa = S.n.dayOne.season, sb = realS.n.dayOne.season;
  ok(sa.name === sb.name && sa.kana === sb.kana && sa.day === sb.day && sa.hemisphere === sb.hemisphere && sa.sekki.name === sb.sekki.name, `季節 ${sa.name}・${sa.day}日目・${sa.sekki.name}`);
  ok(S.n.dayOne.weekday === realS.n.dayOne.weekday && S.n.dayOne.dayOfYear === realS.n.dayOne.dayOfYear, '曜日・年間通算日');
  ok(+S.n.anniversary.nextDate === +realS.n.anniversary.nextDate && S.n.anniversary.daysLeft === realS.n.anniversary.daysLeft && S.n.anniversary.current.name === '革婚式', 'n.anniversary');
  ok(JSON.stringify(S.n.percentile) === JSON.stringify(realS.n.percentile), 'n.percentile', JSON.stringify(S.n.percentile));
}

console.log('\n# 設定 A: 2021-11-02 07:15 大阪, 4か所 (ソウルを含む)');
const CFG_A = (() => {
  const c = C.blank('retro');
  Object.assign(c.couple, { from: 'さくら', to: 'りょう', fromFull: '佐倉', toFull: '涼介' });
  Object.assign(c.start, { date: '2021-11-02', time: '07:15', city: C.findCity('大阪'), spot: '梅田' });
  c.song.title = '366日';
  c.photos = [1, 2, 3].map((i) => ({ id: 'ph_' + i, store: 'idb', focus: { x: 50, y: 40 }, caption: '写真' + i, place: '大阪', date: '2022-0' + i + '-10', url: 'blob:x/' + i }));
  c.letter.text = 'りょうへ。\nいつもそばにいてくれて、ほんとうにありがとう。これからも、ずっといっしょに笑っていようね。';
  c.secretWord = Object.assign(c.secretWord, { display: 'えくぼ', input: 'EKUBO' });
  c.chapters.places.items = [
    { city: C.findCity('大阪'), spot: '梅田', date: '2021-11-02', title: 'はじまり', note: '', photo: 'ph_1' },
    { city: C.findCity('京都'), spot: '嵐山', date: '2022-04-03', title: '桜', note: '', photo: 'ph_2' },
    { city: C.findCity('ソウル'), spot: '明洞', date: '2023-09-20', title: 'はじめての海外', note: '', photo: 'ph_3' },
    { city: C.findCity('那覇'), spot: '国際通り', date: '2024-07-15', title: '夏休み', note: '', photo: 'ph_1' },
  ];
  return c;
})();
const CFG_B = (() => {
  const c = C.blank('retro');
  Object.assign(c.couple, { from: 'Mika', to: 'そうた', toSeal: '颯' });
  Object.assign(c.start, { date: '2025-08-30', time: '23:50', city: C.findCity('札幌') });
  c.song.title = 'ふたりの歌';
  c.photos = [{ id: 'ph_1', store: 'idb', focus: { x: 50, y: 50 }, caption: '', date: '2025-08-30', url: 'blob:y/1' }];
  c.letter.text = 'そうたへ。出会ってくれてありがとう。';
  c.secretWord = Object.assign(c.secretWord, { display: 'ほっぺ' });
  c.chapters.places.items = [{ city: C.findCity('札幌'), spot: 'すすきの', date: '2025-08-30', title: 'はじまり', note: '', photo: 'ph_1' }];
  return c;
})();
{
  const S = A.toStories(CFG_A, { root: ROOT, now: NOW });
  ok(S.custom === true && S.couple.names === 'さくら & りょう' && S.couple.kanji.join('') === '佐涼' && S.couple.initials.join('') === 'SR', '名前・印鑑 (佐/涼)・イニシャル SR', S.couple.kanji + ' ' + S.couple.initials);
  ok(iso(S.dayOne.instant) === '2021-11-01T22:15:00Z' && S.dayOne.tz === 9 && S.dayOne.tzName === 'Asia/Tokyo', 'dayOne.instant 2021-11-01T22:15Z (JST)', iso(S.dayOne.instant));
  ok(S.startLabel === '2021年11月2日' && S.dayOne.time === '7時15分' && S.fmt.longWd(S.start) === '2021年11月2日（火）' && S.dayOne.place === '大阪・梅田', '日付・時刻・場所', `${S.startLabel} ${S.dayOne.time} ${S.dayOne.place}`);
  const m = S.n.dayOne.moon, se = S.n.dayOne.season;
  const mRef = G.moonPhase(new Date('2021-11-01T22:15:00Z'), 34.69);
  ok(m.name === mRef.name && m.name === '有明月' && m.illumination <= 15, `月: ${m.name}（${m.kana}）${m.illumination}% (新月 11/4 の2日前)`);
  ok(se.name === '秋' && se.day === 63 && se.sekki.name === '霜降', `季節: ${se.name}・${se.day}日目・${se.sekki.name}`);
  ok(S.n.together === '5年1か月4日' && S.n.days === 1860, `together ${S.n.together} · ${S.n.days}日`);
  ok(S.n.percentile.steps.map((x) => x.label).join(',') === '出会った日,半年,1年,2年,3年,今日', 'percentile steps', S.n.percentile.steps.map((x) => x.label + x.left).join(' '));
  ok(S.places.length === 4 && S.places[2].name === 'ソウル' && S.places[2].uf === '韓国' && S.places[2].src === 'blob:x/3' && S.n.routeKm > 2000, `場所 4か所 (ソウル) · ${S.n.routeKm}km`);
  ok(S.secretWord.word === 'EKUBO' && S.secretWord.display === 'えくぼ' && S.secretWord.kana === 'えくぼ', 'ひみつの言葉 えくぼ / EKUBO');
  ok(S.quiz.options[0].right && S.quiz.options[0].label === '2021年11月2日' && S.quiz.options[0].weekday === '火曜日' && S.quiz.options[1].label === '2021年12月2日' && S.quiz.options[2].label === '2021年11月13日', 'クイズ: 正解 + 2つの日付', S.quiz.options.map((o) => o.label + o.weekday).join(' / '));
  ok(S.letter.lines.length >= 3 && S.letter.lines.every((l) => l.length <= 24), '手紙の行 (≤24字)', JSON.stringify(S.letter.lines));
  ok(S.club.number === 'No. SR-211102' && S.club.since === '2021.11.02', '会員証', S.club.number);
  ok(S.credits[2][1] === '五年分の、ほんとうの毎日' && S.credits[4][1].includes('ソウル'), 'エンドロール', JSON.stringify(S.credits.slice(0, 5)));
  ok(S.n.anniversary.current.name === '木婚式' && S.n.nextMilestone && S.n.nextMilestone.daysLeft > 0, '記念日: 5周年 木婚式', S.n.nextMilestone && S.n.nextMilestone.label);
  info.push(`A: ${S.n.dayOne.weekday} ${S.n.dayOne.moon.name} ${S.n.dayOne.moon.illumination}% · ${se.name}${se.day}日目 ${se.sekki.name} · ${S.n.together} · top ${S.n.percentile.top}`);
}
{
  const S = A.toStories(CFG_B, { root: ROOT, now: NOW });
  ok(S.couple.kanji.join('') === 'M颯' && S.couple.initials.join('') === 'MS', '印鑑: Mika→M, そうた→颯 (toSeal)', S.couple.kanji);
  ok(iso(S.dayOne.instant) === '2025-08-30T14:50:00Z' && S.dayOne.time === '23時50分' && S.dayOne.place === '札幌', 'dayOne 2025-08-30 23:50 JST = 14:50Z', iso(S.dayOne.instant));
  const m = S.n.dayOne.moon, se = S.n.dayOne.season;
  ok(m.name === '三日月' || m.name === '上弦の月', `月: ${m.name} ${m.illumination}% (上弦 8/31 15:25 JST の前夜)`);
  ok(se.name === '夏' && se.day === 91 && se.sekki.name === '処暑', `季節: ${se.name}・${se.day}日目・${se.sekki.name}`);
  ok(S.n.together === '1年3か月6日', 'together 1年3か月6日 (7日目まであと10分)', S.n.together);
  ok(S.n.percentile.steps.map((x) => x.label).join(',') === '出会った日,半年,1年,今日', 'percentile (1年)', S.n.percentile.steps.map((x) => x.label).join(','));
  ok(S.places.length === 1 && S.places[0].spot === 'すすきの' && S.n.routeKm === 0, '場所 1か所');
  ok(S.secretWord.word === 'HOPPE' && S.secretWord.display === 'ほっぺ', 'ほっぺ → HOPPE', S.secretWord.word);
  ok(S.photoList.length === 1 && S.christmas.gifts[0].photo === 'blob:y/1', '写真 1枚');
  info.push(`B: ${S.n.dayOne.weekday} ${m.name} ${m.illumination}% · ${se.name}${se.day}日目 ${se.sekki.name} · ${S.n.together}`);
}

console.log('\n' + info.map((s) => '  · ' + s).join('\n'));
console.log(`\n${pass} ok, ${fail} falha(s)`);
process.exitCode = fail ? 1 : 0;
module.exports = { CFG_A, CFG_B };
