/* Love Cupido · stories · s35 · Leve para os stories (last story: gated 'min', the section scrolls)
   The share kit. A headline, the lime share card of the couple (deals in tilted, settles, floats in 3D, a sheen
   crosses it once), the kit carousel of 15 mini posters (13 posters + 2 animated) that open full size in a viewer
   with share / previous / next, "Baixar os 13 cartazes", "Copiar link", "Ver de novo" (restart with the splash)
   and, further down, the give-back card for the one who received the gift.
   Motion (reference-measured, t = 0 = start of the wave wipe):
     0 kicker (600) · 0 / 67 / 124 title words rise (700) · 67 share card op 0 -> 1, y 15cqw rot 2.9deg -> 0 / -1.5deg
     (spring ~1250) · 550 kit block (780) · 700 actions (630) · 1000 sheen sweeps the card (700)
     idle: float wrapper 3D sway (8 s) · scroll: thumbs rise as they enter (600, +60 ms each), give-back card (700).
   Posters are drawn in HTML/CSS (each poster is its own container: units = poster cqw). Export to PNG: the poster
   is serialised into an SVG foreignObject with the story CSS, fonts and photos inlined, drawn on a canvas. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;
  const PH = ROOT + 'assets/stories/photos/';

  /* ---------- copy ---------- */
  const COPY = {
    title: ['Mostra', 'pro', 'mundo'],             // two lines: "MOSTRA PRO / MUNDO"
    days: (n, k) => `${n} ${k === 1 ? 'dia' : 'dias'}`,
    started: 'Começou em', song: 'Trilha sonora', club: 'Clube', season: 'Estação', minutes: 'Minutos juntos',
    makeYours: 'Crie a sua →',
    kit: 'Seu kit de stories', kitCount: '15 cartazes · 2 animados',
    hint: 'Abra qualquer cartaz pra postar ele sozinho.',
    save: 'Baixar todos os cartazes', saving: 'Montando os cartazes…', saved: 'Cartazes prontos',
    copy: 'Copiar link', copied: 'Link copiado', again: 'Ver de novo',
    share: 'Compartilhar', download: 'Baixar cartaz', back: 'Voltar ao kit', prev: 'Cartaz anterior', next: 'Próximo cartaz',
    shot: 'Não deu pra gerar a imagem aqui. Tire um print desta tela pra salvar o cartaz.',
    give: {
      kicker: 'Uma ideia pra você',
      title: (to, G) => `Mime\n${G.o}${to}`,
      body: (to, G) => `Cada tela daqui foi ${G.o}${to} quem montou, pensando em você. Agora é você quem pode emocionar ${G.ele}, com um presente do jeitinho de vocês.`,
      products: [['Livro do Casal', 'Pra folhear juntinhos', 'book'], ['Filme do Casal', 'Pra dar o play no sofá', 'film']],
      cta: (to, G) => `Criar um presente ${G.pro}${to}`,
      note: 'Você escolhe as lembranças, e a gente monta o resto.',
      to: 'Para', from: 'De',
    },
    foot: 'Feito com amor · Love Cupido',
  };
  const HERO_PHOTO = ['p01-retrato.webp', '50% 42%', 'Bia e Léo de rosto colado, sorrindo na varanda'];
  const HEART = 'M50 80 L25.5 55.5 A17 17 0 0 1 50 31.5 A17 17 0 0 1 74.5 55.5 Z';
  const ICON = {
    book: '<svg class="s35-pic" viewBox="0 0 40 40" aria-hidden="true"><rect class="s35-pic-a" x="6" y="4" width="28" height="32" rx="3.5"/><path class="s35-pic-b" d="M11 4v32"/><path class="s35-pic-c" d="M22.5 26.5 17.6 21.6a3.4 3.4 0 0 1 4.9-4.7 3.4 3.4 0 0 1 4.9 4.7Z"/></svg>',
    film: '<svg class="s35-pic" viewBox="0 0 40 40" aria-hidden="true"><rect class="s35-pic-d" x="3" y="7" width="34" height="26" rx="4"/><path class="s35-pic-e" d="M3 13h34M3 27h34"/><path class="s35-pic-f" d="M17 16.5v7l6-3.5Z"/></svg>',
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const mark = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/><path d="${HEART}"/></svg>`;
  const img = (f, pos, alt) => `<img src="${PH + f}" alt="${esc(alt || '')}" style="object-position:${pos}" decoding="async" draggable="false">`;
  /* a photo of the example (file in assets/stories/photos) or, in a client's gift, one of theirs ({ src, focus, alt }) */
  const pic = (d, f, pos, alt, role) => {
    const p = d.custom && ((role && d.photos[role]) || d.photos.casal);
    return p ? `<img src="${esc(p.src)}" alt="${esc(alt == null ? '' : p.alt || '')}" style="object-position:${esc(p.focus || pos)}" decoding="async" draggable="false">` : img(f, pos, alt);
  };
  const first = (s) => String(s || '').trim().split(/\s+/)[0];
  /* names on a single poster line: long ones keep the first names, then the type shrinks to fit `room` letters */
  const fitNames = (c, room) => {
    const full = `${c.a} & ${c.b}`;
    const s = full.length > room ? `${first(c.a)} & ${first(c.b)}` : full;
    return { a: s.split(' & ')[0], b: s.split(' & ').slice(1).join(' & '), text: s, k: s.length > room ? room / s.length : 1 };
  };
  const on = (d, id) => !(d.custom && d.enabled && d.enabled[id] === false);   // chapters turned off in a client's gift
  const CLIMATE = { 'Verão': 'de calor', 'Inverno': 'de frio', 'Primavera': 'de primavera', 'Outono': 'de outono' };

  /* ---------- the lime share card (its own container: units = card cqw) ---------- */
  function heroCard(d) {
    const n = d.n || {}, S = d.start;
    const start = `${S.getDate()} de ${MES[S.getMonth()]} de ${S.getFullYear()}`;
    const season = (n.dayOne && n.dayOne.season && n.dayOne.season.name) || 'Verão';
    const nm = fitNames(d.couple, 14);
    // the club cell only when the club chapter is on; otherwise the moon of day one
    const cell4 = on(d, 'club') ? [COPY.club, (d.club && d.club.category) || 'Inseparáveis'] : ['Lua do dia 1', (n.dayOne && n.dayOne.moon && n.dayOne.moon.name) || 'Lua'];
    return `
<div class="s35-card">
  <div class="s35-cbrand">${mark('s35-cmark')}<span>${esc(d.title)}</span><span class="s35-cdays">${esc(COPY.days(d.fmt.nf(d.custom ? Math.max(1, n.days || 0) : n.days || 0), d.custom ? Math.max(1, n.days || 0) : n.days || 0))}</span></div>
  <div class="s35-cphoto">${pic(d, HERO_PHOTO[0], HERO_PHOTO[1], HERO_PHOTO[2], 'casal')}<svg class="s35-csticker" viewBox="0 0 100 100" aria-hidden="true"><path d="${HEART}"/></svg></div>
  <p class="s35-cnames"${nm.k < 1 ? ` style="font-size:${(12.2 * nm.k).toFixed(2)}cqw"` : ''}>${esc(d.custom ? nm.text : d.couple.names)}</p>
  <div class="s35-crule"><p class="s35-clabel">${esc(COPY.minutes)}</p><p class="s35-cmin" data-live-min>${esc(d.fmt.nf(n.minutes || 0))}</p></div>
  <div class="s35-crule s35-cgrid">
    <div><p class="s35-clabel">${esc(COPY.started)}</p><p class="s35-cval">${esc(start)}</p></div>
    <div><p class="s35-clabel">${esc(COPY.song)}</p><p class="s35-cval">${esc(d.song.title)}</p></div>
    <div><p class="s35-clabel">${esc(cell4[0])}</p><p class="s35-cval">${esc(cell4[1])}</p></div>
    <div><p class="s35-clabel">${esc(COPY.season)}</p><p class="s35-cval">${esc(season)}</p></div>
  </div>
  <p class="s35-cfoot"><span>${esc(COPY.makeYours)}</span><span>${esc((d.summary && d.summary.link) || 'lovecupido.com.br')}</span></p>
</div>`;
  }

  /* ---------- the 15 posters (each a 9:16 container; units = poster cqw) ---------- */
  function posters(d) {
    const n = d.n || {}, c = d.couple, S = d.start, nf = d.fmt.nf;
    const link = (d.summary && d.summary.link) || 'lovecupido.com.br';
    const since = `${pad(S.getDate())}.${pad(S.getMonth() + 1)}.${String(S.getFullYear()).slice(2)}`;
    const mast = `<div class="pm">${mark('pm-mark')}<span>${esc(d.title)}</span></div>`;
    const url = `<div class="pu"><span>${esc(d.custom && c.names.length > 22 ? `${first(c.a)} & ${first(c.b)}` : c.names)}</span><span>${esc(link)}</span></div>`;
    let ann = n.anniversary || {};
    // a day one "later today" in a city ahead of this device comes back as year 0: the next anniversary is a year on
    if (d.custom && !ann.current && ann.nextYears != null && ann.nextYears < 1) {
      const nd = new Date(S.getFullYear() + 1, S.getMonth(), S.getDate(), S.getHours(), S.getMinutes());
      ann = Object.assign({}, ann, { nextYears: 1, nextDate: nd, daysLeft: Math.max(1, Math.ceil((nd - (n.now || new Date())) / 864e5)) });
    }
    const cur = ann.current || { years: n.years, name: '' }, nxt = ann.next || null;
    const days = d.custom ? Math.max(1, n.days || 0) : (n.days || 0);     // a client's first day counts as day 1
    const moon = (n.dayOne && n.dayOne.moon) || { name: 'Lua', illumination: 50, waxing: false };
    const season = (n.dayOne && n.dayOne.season) || { name: 'Verão', day: 1 };
    const km = n.kmSpace || 0;
    const kmTxt = km >= 1e9 ? (km / 1e9).toFixed(1).replace('.', ',') : nf(Math.round(km / 1e6));
    const kmUnit = km >= 1e9 ? 'bilhões de km' : 'milhões de km';
    const top = (n.percentile && n.percentile.top) || 20;
    const mins = nf(n.minutes || 0);
    const minPad = mins.length < 2 ? '0' + mins : mins;                 // the two reels always have a digit each
    const minHead = minPad.slice(0, -2), minTail = minPad.slice(-2);
    const laps = n.laps || 0;
    const lapsTxt = d.custom && laps < 1 ? `A Terra já deu ${Math.max(1, Math.round(laps * 100))}% de uma volta no Sol com vocês dois a bordo.`
      : `A Terra deu ${String(laps).replace('.', ',')} voltas no Sol com vocês dois a bordo.`;
    const yrs = (y) => `${y} ${y === 1 ? 'ano' : 'anos'}`;
    // bodas: the one they reached, or (first year) the first one on its way
    const bodasK = ann.current ? `${yrs(cur.years || n.years)} · bodas de` : d.custom ? 'A primeira vem aí · bodas de' : `${cur.years || n.years} anos · bodas de`;
    const bodasT = ann.current || !d.custom ? (cur.name || 'amor') : (nxt ? nxt.name : 'papel');
    const bodasL = ann.current || !d.custom ? (cur.line || '') : (nxt ? nxt.line || '' : '');
    const bodasN = ann.current || !d.custom ? (nxt ? `<p class="pn">Próximas: <b>${esc(nxt.name)}</b>, aos ${esc(nxt.years)} anos</p>` : '')
      : `<p class="pn">${(ann.daysLeft || 0) === 1 ? 'Falta' : 'Faltam'} <b>${esc(nf(ann.daysLeft || 0))}</b> ${(ann.daysLeft || 0) === 1 ? 'dia' : 'dias'}</p>`;
    const wdS = (n.dayOne && n.dayOne.weekdayShort) || 'terça';
    const seasonLine = `${season.day}º dia da estação, ${/^(sábado|domingo)$/.test(wdS) ? 'num' : 'numa'} ${wdS} ${CLIMATE[season.name] || 'qualquer'} em ${c.city || 'Salvador'}.`;
    const moonLine = d.custom ? `${moon.illumination}% iluminada, no céu de ${c.city}.` : `${moon.illumination}% iluminada, olhando a festa da Carol.`;
    const cover = fitNames(c, 9);
    const nextY = ann.nextYears || '';
    const left = ann.daysLeft || 0;
    const dots = Array.from({ length: 100 }, (_, i) => `<i style="--k:${i}"${i < top ? ' class="on"' : ''}></i>`).join('');
    const places = (d.places || []).slice(0, 5);
    const lat = places.map((p) => p.lat), lng = places.map((p) => p.lng);
    const [la0, la1, lo0, lo1] = [Math.min(...lat), Math.max(...lat), Math.min(...lng), Math.max(...lng)];
    const pts = places.map((p) => [12 + 76 * (p.lng - lo0) / ((lo1 - lo0) || 1), 10 + 64 * (la1 - p.lat) / ((la1 - la0) || 1)]);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const reel = (digit, k) => `<span class="pr"><span class="pr-s" style="--to:${digit};--k:${k}">${'01234567890123456789'.split('').map((c) => `<b>${c}</b>`).join('')}</span></span>`;
    const list = [
      ['Cartão do ano', 'yearcard', `${mast}
        <div class="py-card"><div class="py-frame"><span class="py-chk"></span><span class="py-rings"></span></div>
          <div class="py-photo">${d.custom && d.yearCard && d.yearCard.photo ? `<img src="${esc(d.yearCard.photo)}" alt="" style="object-position:${esc(d.yearCard.focus || '50% 40%')}" decoding="async" draggable="false">` : img('p20-reveillon.webp', '50% 40%')}</div><span class="py-year">${esc(d.year)}</span>
          <div class="py-rows"><div><p>${esc(COPY.minutes)}</p><b>${esc(mins)}</b></div><div><p>${esc(COPY.song)}</p><b>${esc(d.song.title)}</b></div></div>
        </div>${url}`],
      ['Resumo', 'resumo', `<div class="pr-wrap">${heroCard(d)}</div>`],
      ['Entre 100 casais', 'top', `${mast}<p class="pk">De 100 casais que começaram junto com vocês</p><div class="pd">${dots}</div>
        <p class="pt pt--acc">Só ${top}</p><p class="pl">seguem juntos hoje. E vocês são um deles.</p>${url}`, true],
      ['Cada dia', 'days', `${mast}<span class="pdays" style="--rows:${Math.floor(days / 42)};--rest:${days % 42}" aria-hidden="true"></span><p class="pk">Cada dia contou</p><p class="pt pt--xl">${esc(nf(days))}</p><p class="pt pt--s">${days === 1 ? 'dia junto' : 'dias juntos'}</p>
        <span class="pg"></span><p class="pl">Um pontinho pra cada dia, de ${esc(since)} até hoje. O aceso é o de hoje.</p>${url}`],
      ['Bodas', 'bodas', `${mast}<p class="pk">${esc(bodasK)}</p><p class="pt pt--xl pt--fit">${esc(bodasT)}</p>
        <p class="pl">${esc(bodasL)}</p>${bodasN}${url}`],
      ['Pelo espaço', 'space', `${mast}<div class="po"><span class="po-ring"></span><span class="po-sun"></span><span class="po-earth"></span></div>
        <p class="pk">Juntos, pelo espaço</p><p class="pt pt--xl">${esc(kmTxt)}</p><p class="pt pt--s">${esc(kmUnit)}</p>
        <p class="pl">${esc(lapsTxt)}</p>${url}`],
      ['Minutos ao vivo', 'live', `${mast}<p class="pk">${esc(COPY.minutes)}</p><p class="pt pt--l pv"><span>${esc(minHead)}</span>${reel(minTail[0], 0)}${reel(minTail[1], 1)}</p>
        <p class="ph">e contando…</p><span class="pheart"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></span>${url}`, true],
      ['Capa', 'cover', `${mast}<div class="pc-photo">${pic(d, 'p01-retrato.webp', '50% 42%', null, 'casal')}</div>
        <p class="pt pt--l pc-names"${d.custom && cover.k < 1 ? ` style="font-size:${(19 * cover.k).toFixed(2)}cqw"` : ''}>${esc(d.custom ? cover.a : c.a)} <em>&amp;</em> ${esc(d.custom ? cover.b : c.b)}</p><p class="pk pc-k">A história de vocês, em telas</p>${url}`],
      ['Minutos', 'mins', `${mast}<p class="pk">Juntos há</p><p class="pt pt--l">${esc(mins)}</p><p class="pt pt--s">minutos</p>
        <span class="pheart pheart--s"><svg viewBox="0 0 100 100"><path d="${HEART}"/></svg></span><p class="pl">E cada um deles foi escolhido.</p>${url}`],
      ['Nossa música', 'song', `${mast}<div class="pv-disc"><span class="pv-label">${pic(d, 'p19-selfie.webp', '45% 38%', null, 'selfie')}</span></div>
        <p class="pk">${esc(COPY.song)}</p><p class="pt pt--m">${esc(d.song.title)}</p><p class="pl">Tocou umas ${esc(nf(n.songPlays || 0))} vezes desde o dia 1.</p>${url}`],
      ['A lua', 'moon', `${mast}<div class="pmn" style="--lit:${moon.illumination}%"><span class="pmn-sh${moon.waxing ? ' is-wax' : ''}"></span></div>
        <p class="pk">A lua de ${esc(since)}</p><p class="pt pt--m">${esc(moon.name)}</p><p class="pl">${esc(moonLine)}</p>${url}`],
      ['Lugares', 'map', `${mast}<svg class="pmap" viewBox="0 0 100 84" aria-hidden="true"><path d="${path}"/>${pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join('')}${pts.map((p, i) => `<text x="${(p[0] + (p[0] > 60 ? -4 : 4)).toFixed(1)}" y="${(p[1] + (i % 2 ? -4.2 : 7)).toFixed(1)}" text-anchor="${p[0] > 60 ? 'end' : 'start'}">${esc(places[i].name)}</text>`).join('')}</svg>
        ${places.length > 1 || !d.custom ? `<p class="pk">${places.length} lugares, uma rota só</p><p class="pt pt--l">${esc(nf(n.routeKm || 0))} km</p>`
    : `<p class="pk">Onde tudo começou</p><p class="pt pt--l">${esc((places[0] && places[0].name) || c.city || '')}</p>`}
        <p class="pl">${d.custom && places.length < 2 ? 'O ponto de partida. O resto do mapa vocês ainda vão desenhar.' : places.map((p) => esc(p.name)).join(' · ')}</p>${url}`],
      ['Clube', 'club', `${mast}<div class="pcl"><p class="pcl-k">Carteirinha oficial</p><p class="pcl-t"${d.custom && d.club && String(d.club.name || '').length > 24 ? ` style="font-size:${Math.max(5, 8.4 * 24 / String(d.club.name).length).toFixed(2)}cqw"` : ''}>${esc((d.club && d.club.name) || 'Clube dos Inseparáveis')}</p>
        <p class="pcl-n">${esc((d.club && d.club.number) || '')}</p><div class="pcl-row"><span>Sócios desde<b>${esc(since)}</b></span><span>Validade<b>${esc((d.club && d.club.validity) || 'Para sempre')}</b></span></div>
        <span class="pcl-seal">${esc(c.initials ? c.initials.join('') : 'BL')}</span></div><p class="pl">${esc((d.club && d.club.line) || '')}</p>${url}`],
      ['Estação', 'season', `${mast}<span class="ps-sun"></span><p class="pk">O dia 1 foi ${season.name === 'Primavera' ? 'na' : 'no'}</p><p class="pt pt--xl pt--fit">${esc(season.name)}</p>
        <p class="pl">${esc(seasonLine)}</p>${url}`],
      ['Próximo marco', 'next', `${mast}<p class="pk">${left === 1 ? 'Falta' : 'Faltam'}</p><p class="pt pt--xl">${esc(left)}</p>
        <p class="pt pt--s">${left === 1 ? 'dia' : 'dias'} ${nextY === 1 ? 'pro 1º ano' : `pros ${esc(nextY)} anos`}</p><p class="pl">${ann.nextDate ? esc(d.fmt.full(ann.nextDate)) : ''}. Pode ir separando a roupa.</p>${url}`, false, `--lived:${Math.max(0, Math.min(100, Math.round(100 - (ann.daysLeft || 0) / 3.65)))}`],
    ];
    // a client's kit leaves out what is not in their gift: chapters turned off, a song they did not pick
    const skip = { club: !on(d, 'club'), map: !on(d, 'places'), song: !!(d.custom && d.song && d.song.none) };
    return list.filter(([, id]) => !skip[id]).map(([label, id, inner, anim, style]) => ({ label, id, anim: !!anim, html: `<div class="s35-pst s35-pst--${id}"${style ? ` style="${style}"` : ''}><div class="pbody">${inner}</div></div>` }));
  }

  /* ---------- PNG export (SVG foreignObject -> canvas) ---------- */
  const FONT_URL = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..900&family=Caveat:wght@600;700&family=Figtree:wght@400..800&display=swap';
  let assetCache = null;
  const toDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  async function assets() {
    if (assetCache) return assetCache;
    const get = (u) => fetch(u).then((r) => (r.ok ? r.text() : ''));
    const [kit, own, fonts] = await Promise.all([get(ROOT + 'css/stories/kit.css'), get(ROOT + 'css/stories/s35.css'), get(FONT_URL).catch(() => '')]);
    let fontCSS = '';
    const blocks = fonts.split('@font-face').slice(1).filter((b) => /U\+0000-00FF/.test(b) || /U\+0100-02BA/.test(b));
    for (const b of blocks) {
      const m = b.match(/url\(([^)]+)\)/);
      if (!m) continue;
      try { const data = await toDataURL(await (await fetch(m[1])).blob()); fontCSS += '@font-face' + b.replace(m[1], data); } catch (e) { /* font missing: fallback face */ }
    }
    assetCache = { css: fontCSS + kit + own };
    return assetCache;
  }
  async function renderPNG(node) {
    const { css } = await assets();
    const clone = node.cloneNode(true);
    for (const im of clone.querySelectorAll('img')) {
      try { im.setAttribute('src', await toDataURL(await (await fetch(im.src)).blob())); } catch (e) { im.remove(); }
    }
    const W = 1080, H = 1920;
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 360 640"><foreignObject x="0" y="0" width="360" height="640">` +
      `<div xmlns="http://www.w3.org/1999/xhtml" class="st st-35 s35-export"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xhtml}</div></foreignObject></svg>`;
    const im = new Image();
    im.decoding = 'sync';
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await im.decode();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.drawImage(im, 0, 0, W, H);
    await new Promise((r) => setTimeout(r, 60));
    g.drawImage(im, 0, 0, W, H);                       // second pass: Safari paints foreignObject images late
    return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
  }
  const fileName = (label) => 'love-cupido-' + label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-') + '.png';
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  LCStories.define('s35', {
    title: 'Leve para os stories',
    duration: 0,
    bg: '#120B0F', ink: '#FBF1E6', tone: 'light',
    band: '#CDC0ED', band2: '#6139C6', wipe: 'wave-up', transition: 'wipe', controls: 'min',
    bgTap: false, scroll: true, kitTone: 'black',
    html(d) {
      const P = posters(d);
      const thumbs = P.map((p, i) => `
        <button class="s35-thumb${p.anim ? ' is-anim' : ''}" type="button" data-i="${i}" style="--k:${i}" aria-label="${esc(`Abrir o cartaz ${p.label}`)}">
          <span class="s35-tscale">${p.html}</span>${p.anim ? '<span class="s35-play" aria-hidden="true"></span>' : ''}
          <span class="s35-tlabel">${esc(p.label)}</span></button>`).join('');
      const g = COPY.give, G = d.couple.fromG || { o: 'a ', ele: 'ela', pro: 'pra ' };
      const nm1 = (s) => (String(s).length > 14 ? first(s) : s);
      const to = nm1(d.couple.from || d.couple.a), from = nm1(d.couple.to || d.couple.b);
      const kitCount = `${P.length} cartazes · ${P.filter((p) => p.anim).length} animados`;
      const words = COPY.title.map((w, i) => `${i === 2 ? '<br>' : ''}<span class="s35-w"><span class="s35-wi" style="--i:${i}">${esc(w)}</span></span>`).join(' ');
      return `
<div class="s35-page">
  <div class="s35-band" aria-hidden="true"></div>
  <header class="s35-head">
    <p class="s35-kicker">${esc(d.title)}</p>
    <h2 class="s35-title" aria-label="${esc(COPY.title.join(' '))}">${words}</h2>
  </header>
  <div class="s35-float"><div class="s35-hero">${heroCard(d)}<span class="s35-sheen" aria-hidden="true"></span></div></div>
  <section class="s35-kit" aria-label="${esc(COPY.kit)}">
    <div class="s35-kithead"><p class="s35-kicker">${esc(COPY.kit)}</p><p class="s35-kitcount">${esc(kitCount)}</p></div>
    <div class="s35-thumbs" data-nonav>${thumbs}</div>
    <p class="s35-hint">${esc(COPY.hint)}</p>
    <button class="s35-pill s35-save" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><span>${esc(COPY.save)}</span></button>
  </section>
  <div class="s35-actions">
    <button class="s35-pill s35-pill--line s35-copy" type="button"><svg class="i-link" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8"/></svg><svg class="i-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${esc(COPY.copy)}</span></button>
    <button class="s35-pill s35-pill--line s35-again" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8M3 3v5h5"/></svg><span>${esc(COPY.again)}</span></button>
  </div>
  <aside class="s35-give">
    <div class="s35-gtop">
      <div class="s35-tag"><svg class="s35-tagbg" viewBox="0 0 120 146" preserveAspectRatio="none" aria-hidden="true"><path d="M24 1.5 H96 L118.5 24 V144.5 H1.5 V24 Z"/><path class="s35-tagcut" d="M10 86 H110"/></svg><span class="s35-hole"></span><span class="s35-tk">${esc(g.to)}</span><b>${esc(to)}</b><span class="s35-tk">${esc(g.from)}</span><i>${esc(from)}</i></div>
      <div><p class="s35-gk">${esc(g.kicker)}</p><h3 class="s35-gt">${esc(g.title(to, G)).replace('\n', '<br>')}</h3></div>
    </div>
    <p class="s35-gb">${esc(g.body(to, G))}</p>
    <div class="s35-prods">${g.products.map(([t, s, ic]) => `<a class="s35-prod" href="${ROOT}index.html#presentes" target="_blank" rel="noopener">${ICON[ic]}<b>${esc(t)}</b><small>${esc(s)}</small><svg class="s35-ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`).join('')}</div>
    <a class="s35-cta" href="${ROOT}index.html#presentes" target="_blank" rel="noopener"><span>${esc(g.cta(to, G))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
    <p class="s35-gn">${esc(g.note)}</p>
  </aside>
  <p class="s35-foot">${esc(COPY.foot)}</p>
</div>
<div class="s35-viewer" role="dialog" aria-modal="true" aria-hidden="true" data-nonav hidden>
  <div class="s35-vhead"><button class="s35-round s35-vback" type="button" aria-label="${esc(COPY.back)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><p class="s35-vtitle"></p></div>
  <div class="s35-vstage"><div class="s35-vposter"></div></div>
  <div class="s35-vbar">
    <button class="s35-round s35-vprev" type="button" aria-label="${esc(COPY.prev)}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="s35-pill s35-vshare" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>${esc(COPY.share)}</span></button>
    <button class="s35-round s35-vnext" type="button" aria-label="${esc(COPY.next)}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
  <p class="s35-vnote" aria-live="polite"></p>
</div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      if (!ctx.reduced) ctx.later(() => ctx.sfx('deal', { gain: 0.8 }), 150);   // the share card is dealt in
      const d = ctx.d, P = posters(d);
      const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];

      /* live minutes on the share card */
      const live = $('[data-live-min]');
      if (live) ctx.every(() => { live.textContent = d.fmt.nf(Math.max(0, Math.floor((Date.now() - (d.startInstant || d.start)) / 6e4))); }, 60000);

      /* reveal on scroll (class toggle only; the motion itself is CSS) */
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-vis'); io.unobserve(e.target); } }),
          { root: el, threshold: 0.18 });
        $$('.s35-thumb, .s35-give, .s35-foot').forEach((n) => io.observe(n));
        ctx.on('leave', () => io.disconnect());
      } else $$('.s35-thumb, .s35-give, .s35-foot').forEach((n) => n.classList.add('is-vis'));

      /* copy link */
      const copyBtn = $('.s35-copy');
      let copyT = 0;
      copyBtn.addEventListener('click', async () => {
        const url = location.href.split('#')[0];
        let ok = false;
        try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {
          const ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (x) { /* nada */ } ta.remove();
        }
        if (!ok) return;
        copyBtn.classList.add('is-done'); copyBtn.querySelector('span').textContent = COPY.copied;
        ctx.sfx('tap');
        if (copyT) ctx.clear(copyT);
        copyT = ctx.later(() => { copyBtn.classList.remove('is-done'); copyBtn.querySelector('span').textContent = COPY.copy; }, 2000);
      });
      $('.s35-again').addEventListener('click', () => ctx.restart());

      /* viewer */
      const V = $('.s35-viewer'), vp = $('.s35-vposter'), vt = $('.s35-vtitle'), note = $('.s35-vnote');
      const shareBtn = $('.s35-vshare'), prevBtn = $('.s35-vprev'), nextBtn = $('.s35-vnext');
      const canShareFiles = !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
      shareBtn.querySelector('span').textContent = (canShareFiles || navigator.share) ? COPY.share : COPY.download;
      let cur = -1, opener = null;
      function show(i, dir) {
        cur = Math.max(0, Math.min(P.length - 1, i));
        prevBtn.disabled = cur === 0; nextBtn.disabled = cur === P.length - 1;
        vt.textContent = `${P[cur].label} · ${cur + 1}/${P.length}`;
        vp.innerHTML = P[cur].html;
        vp.classList.remove('is-l', 'is-r', 'is-swap'); void vp.offsetWidth;
        vp.classList.add('is-swap', dir < 0 ? 'is-l' : 'is-r');
        note.textContent = '';
      }
      // the viewer is position: fixed; where the stage is narrower than the window (desktop, landscape) its containing
      // block is the window, so it is pinned onto the story column (layout read only when it opens / on resize)
      function fit() {
        if (V.hidden) return;
        V.style.inset = 'auto'; V.style.left = '0px'; V.style.top = '0px'; V.style.width = '0px'; V.style.height = '0px';
        const o = V.getBoundingClientRect(), r = el.getBoundingClientRect();
        V.style.left = (r.left - o.left) + 'px'; V.style.top = (r.top - o.top) + 'px';
        V.style.width = r.width + 'px'; V.style.height = r.height + 'px';
      }
      window.addEventListener('resize', fit);
      ctx.on('leave', () => window.removeEventListener('resize', fit));
      function open(i, from) {
        opener = from || null;
        V.hidden = false; V.setAttribute('aria-hidden', 'false');
        fit();
        void V.offsetWidth; V.classList.add('is-open');
        show(i, 1);
        ctx.later(() => { const b = $('.s35-vback'); if (b) b.focus({ preventScroll: true }); }, 30);
      }
      function close() {
        if (V.hidden) return;
        V.classList.remove('is-open'); V.setAttribute('aria-hidden', 'true');
        ctx.later(() => { if (!V.classList.contains('is-open')) { V.hidden = true; vp.innerHTML = ''; } }, 220);
        if (opener) opener.focus({ preventScroll: true });
      }
      $$('.s35-thumb').forEach((b) => b.addEventListener('click', () => open(+b.dataset.i, b)));
      V.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });   // the page under the viewer stays put
      $('.s35-vback').addEventListener('click', close);
      prevBtn.addEventListener('click', () => { if (cur > 0) show(cur - 1, -1); });
      nextBtn.addEventListener('click', () => { if (cur < P.length - 1) show(cur + 1, 1); });
      // horizontal swipe on the poster
      let sx = null;
      vp.addEventListener('pointerdown', (e) => { sx = e.clientX; });
      vp.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; const to = cur + (dx < 0 ? 1 : -1); if (Math.abs(dx) > 40 && to >= 0 && to < P.length) show(to, dx < 0 ? 1 : -1); });
      // keys while the viewer is open: Esc closes it (not the player), arrows change poster
      const onKey = (e) => {
        if (V.hidden || !ctx.current) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') { if (cur > 0) show(cur - 1, -1); }
        else if (e.key === 'ArrowRight') { if (cur < P.length - 1) show(cur + 1, 1); }
        else return;
        e.preventDefault(); e.stopImmediatePropagation();
      };
      window.addEventListener('keydown', onKey, true);
      ctx.on('leave', () => window.removeEventListener('keydown', onKey, true));

      async function shareOne() {
        const p = P[cur], node = vp.querySelector('.s35-pst');
        if (!node) return;
        shareBtn.disabled = true; note.textContent = '';
        try {
          const blob = await renderPNG(node);
          const file = new File([blob], fileName(p.label), { type: 'image/png' });
          if (canShareFiles) await navigator.share({ files: [file], title: d.title, text: `${d.couple.names} · ${d.title}` });
          else download(blob, file.name);
        } catch (e) {
          if (e && e.name === 'AbortError') { /* user closed the share sheet */ }
          else if (navigator.share) { try { await navigator.share({ title: d.title, url: location.href.split('#')[0] }); } catch (x) { note.textContent = COPY.shot; } }
          else note.textContent = COPY.shot;
        }
        shareBtn.disabled = false;
      }
      shareBtn.addEventListener('click', shareOne);

      /* save the 13 still posters */
      const save = $('.s35-save'), saveLabel = save.querySelector('span');
      save.addEventListener('click', async () => {
        if (save.disabled) return;
        save.disabled = true; saveLabel.textContent = COPY.saving;
        const host = document.createElement('div'); host.className = 's35-offscreen'; host.setAttribute('aria-hidden', 'true'); el.appendChild(host);
        const files = [];
        try {
          for (const p of P.filter((x) => !x.anim)) {
            host.innerHTML = p.html;
            const blob = await renderPNG(host.firstElementChild);
            files.push(new File([blob], fileName(p.label), { type: 'image/png' }));
          }
          if (navigator.canShare && navigator.canShare({ files })) await navigator.share({ files, title: d.title });
          else files.forEach((f, i) => setTimeout(() => download(f, f.name), i * 250));
          saveLabel.textContent = COPY.saved;
        } catch (e) {
          saveLabel.textContent = COPY.save;
          if (!(e && e.name === 'AbortError')) open(0, save);
          if (!(e && e.name === 'AbortError')) note.textContent = COPY.shot;
        }
        host.remove();
        ctx.later(() => { save.disabled = false; saveLabel.textContent = COPY.save; }, 2600);
      });
    },
  });
})();
