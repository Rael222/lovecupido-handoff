/* Love Cupido · stories · s28 · "As datas que vocês viveram" (auto, 10.6 s, wave-down wipe)
   Act 1 · a tear-off wall calendar hangs from a brass nail. Its top leaf is the first Dia dos Namorados of the
   couple (which was also the day of the pedido); the big pink figure counts how many of them they have had.
   The leaf is torn off and lands on the left; the leaf under it is their first mesversário and the figure
   rises again, counting up to every month they have completed.
   Act 2 · the calendar slides away; the anniversary they have reached arrives as a material sample (a stitched
   leather tag for "couro", drawn in code) tumbling in from the right, the years and the date are written on the
   left, a swatch fan of the anniversaries already lived opens on its rivet, and the tag flips to a paper note
   that says why that material, then flips back.
   Motion (reference-measured, t = 0 = start of the wave; everything in CSS except the count-up):
     0      content settles 1.045 / -1.9 % -> 1 (1140 house) · calendar sways on the nail (+-.5 deg)
     2200   figure + noun drop into their mask (260 in)
     2250   top leaf peels from the right edge (330 in), torn at 2580, flies to the left pile (620, arc,
            scale .65, -6 deg) · the calendar takes the tug (-1.1 deg) and settles by ~4000
     2403   new figure rises out of its mask (630 house) counting up to the total (700 expo-out)
     2560   new noun rises (450 house)
     4100   calendar + torn leaf slide out left (300 in) · 4400 figure + noun leave left (280 in)
     4489   kicker rolls to act 2 (420 house) · "Bodas de" slides in from +17.9fs (580 house)
     4560   material name letters rise from their mask (+30 ms each, 520 house)
     4580   sample tumbles in from the right (x 90cqw, y 15.9fs, -60 deg, 3-D, scale .88; 900 in-out + small overshoot)
     4950   contact shadow (600) · 5433 fan appears and opens on its rivet (+90 ms per strip)
     5485   sheen sweeps the tag once (1080 out) · 5633 rivet pops (350 spring)
     5600   years block (700 house) · 5985 bottom line (700 house) · 6150 date underline draws (600)
     6860   tag flips to the note (rotateY 180, 420 in-out + settle) · 9500 flips back (350)
   Hold freezes everything (local clock + .is-held). */
(() => {
  'use strict';

  const COPY = {
    kick1: 'Datas que já são de vocês',
    kick2: (y) => `${y === 1 ? 'Um ano' : (WORD[y] || y) + ' anos'} juntos já são`,
    kick2Soon: 'A primeira de vocês vem aí:',
    namorados: { noun: 'Dias dos<br>Namorados', label: 'Dia dos<br>Namorados', note: (same) => same ? 'e logo no dia do pedido!' : 'o primeiro a dois' },
    meses: { noun: 'mesversários', nounOne: 'mesversário', label: '1º<br>mesversário', note: 'um mês de nós dois' },
    bodas: 'Bodas de',
    years: (y) => (y === 1 ? 'ano' : 'anos'),
    why: (name) => `Por que ${name}?`,
    next: (days, name) => days <= 1 ? `Amanhã já chegam as de *${name}*.` : `Daqui a ${days} dias, chegam as de *${name}*.`,
    nextNone: 'E o calendário de vocês segue em branco, esperando.',
    soonCount: 'dias',
    // a client's gift that is still young: day one on the leaf instead of a Dia dos Namorados not lived yet,
    // and the days to the first mesversário instead of "0 mesversários"
    dayOne: { label: 'Dia<br>1', note: 'onde tudo começou', noun: (n) => (n === 1 ? 'dia de<br>vocês' : 'dias de<br>vocês') },
    toMonth: (n) => (n === 1 ? 'dia pro 1º<br>mesversário' : 'dias pro 1º<br>mesversário'),
  };
  const DAY = 864e5;
  const WORD = ['', 'Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  const T = { drop: 2200, peel: 2250, tear: 2580, rise: 2403, count: 700, act2: 4489, sample: 4580, rivet: 5633 };   // ms, as in the CSS
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const pad2 = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const accent = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  /* ---------------------------------------------------------------- the story's numbers */
  function facts(d) {
    const n = d.n || {}, now = n.now || new Date();
    const start = d.start instanceof Date ? d.start : new Date(2023, 2, 14, 21, 30);
    const day0 = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    // Dia dos Namorados lived together, the first one on the leaf: 12 June in Brazil, 14 February elsewhere
    // (a client's city outside Brazil has a country, not a two-letter UF, after the comma)
    const place = (d.dayOne && d.dayOne.place) || '';
    const br = !d.custom || !/,/.test(place) || /,\s*[A-Z]{2}$/.test(place);
    const NM = br ? 5 : 1, ND = br ? 12 : 14;
    let y0 = start.getFullYear(); if (new Date(y0, NM, ND) < day0) y0++;
    let namCount = 0; for (let y = y0; new Date(y, NM, ND, 12) <= now; y++) namCount++;
    const namDate = new Date(y0, NM, ND);
    const ped = (d.timeline || []).find((m) => m && m.date && /pedido/i.test(m.title || ''));
    const pedSame = !!ped && ped.date === `${y0}-${pad2(NM + 1)}-${pad2(ND)}`;
    // mesversários: every month completed since day one; the leaf is the first one
    const months = Math.max(0, n.months || 0);
    const m1 = new Date(start.getFullYear(), start.getMonth() + 1, start.getDate());
    const young = !!d.custom && namCount === 0;          // no Dia dos Namorados lived yet: the leaf is day one
    const leafA = young
      ? { month: MONTHS[start.getMonth()], year: start.getFullYear(), day: start.getDate(), wd: DIAS[start.getDay()], label: COPY.dayOne.label, note: COPY.dayOne.note }
      : { month: MONTHS[namDate.getMonth()], year: namDate.getFullYear(), day: namDate.getDate(), wd: DIAS[namDate.getDay()], label: COPY.namorados.label, note: COPY.namorados.note(pedSame) };
    const days = Math.max(1, n.days || 0);
    const aBig = young ? days : Math.max(1, namCount);
    const aNoun = young ? COPY.dayOne.noun(days) : COPY.namorados.noun;
    const toM1 = Math.max(1, Math.ceil((m1 - now) / DAY));
    const bBig = d.custom && months === 0 ? toM1 : months;
    const bNoun = d.custom && months === 0 ? COPY.toMonth(toM1) : months === 1 ? COPY.meses.nounOne : COPY.meses.noun;
    // anniversary reached (or the next one when there is none yet)
    const A = n.anniversary || {}, cur = A.current || null, nxt = A.next || null;
    // a day one "later today" in a city ahead of this device can come back as the anniversary of year 0: the next one is a year on
    let left0 = A.daysLeft || 0;
    if (d.custom && !cur && A.nextYears != null && A.nextYears < 1) left0 = Math.max(1, Math.ceil((new Date(start.getFullYear() + 1, start.getMonth(), start.getDate(), start.getHours(), start.getMinutes()) - now) / DAY));
    const yrs = cur ? cur.years : 0;
    const annDate = cur ? new Date(start.getFullYear() + yrs, start.getMonth(), start.getDate()) : null;
    const lived = (d.anniversaries || []).filter((a) => cur && a.years <= cur.years).slice(-4);
    return {
      names: (d.couple && d.couple.names && d.couple.names.length > 20 && d.couple.a && d.couple.b)
        ? `${d.couple.a.split(/\s+/)[0]} & ${d.couple.b.split(/\s+/)[0]}` : (d.couple && d.couple.names) || 'Bia & Léo',
      initials: (d.couple && d.couple.initials) || ['B', 'L'],
      span: start.getFullYear() === now.getFullYear() ? String(now.getFullYear()) : `${start.getFullYear()}–${now.getFullYear()}`,
      leafA,
      leafB: { month: MONTHS[m1.getMonth()], year: m1.getFullYear(), day: m1.getDate(), wd: DIAS[m1.getDay()],
        label: COPY.meses.label, note: COPY.meses.note },
      namCount: Math.max(1, namCount), months, aBig, aNoun, bBig, bNoun,
      cur, nxt, yrs, lived,
      annLabel: annDate ? `${pad2(annDate.getDate())}.${pad2(annDate.getMonth() + 1)}.${String(annDate.getFullYear()).slice(2)}` : '',
      daysLeft: Math.max(0, left0),
      sinceLabel: `desde ${pad2(start.getDate())}.${pad2(start.getMonth() + 1)}.${String(start.getFullYear()).slice(2)}`,
    };
  }

  /* ---------------------------------------------------------------- materials, drawn in code (cached per size) */
  const ART = (window.__lcS28Art = window.__lcS28Art || {});
  const MAT = {                                      // which recipe paints each anniversary material
    papel: 'paper', algodão: 'weave', couro: 'leather', flores: 'floral', madeira: 'wood', açúcar: 'sugar', lã: 'wool', estanho: 'metal',
  };
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function valueNoise(W, H, cell, seed) {           // smooth value noise in [0,1], bilinear on a coarse grid
    const R = rng(seed), gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, G = new Float32Array(gw * gh);
    for (let i = 0; i < G.length; i++) G[i] = R();
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = G[iy * gw + ix], b = G[iy * gw + ix + 1], c = G[(iy + 1) * gw + ix], e = G[(iy + 1) * gw + ix + 1];
      return lerp(lerp(a, b, sx), lerp(c, e, sx), sy);
    };
  }
  /* paints a W x H texture of the given recipe into g (already sized); returns nothing */
  function paintTexture(g, W, H, kind, seed) {
    const img = g.createImageData(W, H), D = img.data, R = rng(seed);
    const n1 = valueNoise(W, H, Math.max(8, W / 6), seed + 1), n2 = valueNoise(W, H, Math.max(3, W / 40), seed + 2);
    const put = (i, r, gg, b) => { D[i] = clamp(r, 0, 255); D[i + 1] = clamp(gg, 0, 255); D[i + 2] = clamp(b, 0, 255); D[i + 3] = 255; };
    if (kind === 'leather') {
      // pebbled full-grain: Worley creases (F2 - F1) as a height field, lit from the top left
      const cell = Math.max(3.2, W / 58), gw = Math.ceil(W / cell) + 3, gh = Math.ceil(H / cell) + 3;
      const P = new Float32Array(gw * gh * 2);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { P[(j * gw + i) * 2] = (i - 1 + .15 + R() * .7) * cell; P[(j * gw + i) * 2 + 1] = (j - 1 + .15 + R() * .7) * cell; }
      const Hh = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        const cj = Math.floor(y / cell) + 1;
        for (let x = 0; x < W; x++) {
          const ci = Math.floor(x / cell) + 1; let f1 = 1e9, f2 = 1e9;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const k = ((cj + dj) * gw + ci + di) * 2, dx = P[k] - x, dy = P[k + 1] - y, dd = dx * dx + dy * dy;
            if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
          }
          const e = Math.sqrt(f2) - Math.sqrt(f1);
          Hh[y * W + x] = smooth(0, cell * .42, e) * .85 + n2(x, y) * .15;
        }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, xl = x ? i - 1 : i, xr = x < W - 1 ? i + 1 : i, yu = y ? i - W : i, yd = y < H - 1 ? i + W : i;
        const gx = Hh[xr] - Hh[xl], gy = Hh[yd] - Hh[yu];
        const lit = clamp(.6 - (gx * .75 + gy * .75) * 1.9, 0, 1.3);
        const v = n1(x, y), cx = x / W - .5, cy = y / H - .5, vig = 1 - (cx * cx + cy * cy) * .8;
        const hi = Math.max(0, 1 - Math.hypot(cx + .18, cy + .22) * 2.2);          // soft sheen where the light hits
        const base = [lerp(112, 146, v) + hi * 30, lerp(54, 74, v) + hi * 16, lerp(26, 36, v) + hi * 6];
        const k = (.66 + .5 * lit) * (.8 + .2 * Hh[i]) * vig;
        put(i * 4, base[0] * k, base[1] * k, base[2] * k);
      }
    } else if (kind === 'wood') {
      const nw = valueNoise(W, H, Math.max(6, W / 10), seed + 5);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, w = x + nw(x, y) * W * .09 + Math.sin(y / H * 5) * W * .02;
        const ring = .5 + .5 * Math.sin(w / W * 46), fine = n2(x, y * .2);
        const k = .84 + .1 * ring + .08 * fine;
        put(i * 4, 186 * k, 136 * k, 88 * k);
      }
    } else if (kind === 'weave' || kind === 'wool') {
      const p = Math.max(2.4, W / (kind === 'wool' ? 22 : 46)), tint = kind === 'wool' ? [236, 222, 204] : [244, 240, 232];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, cx = Math.floor(x / p), cy = Math.floor(y / p), up = (cx + cy) & 1;
        const tx = (x % p) / p, ty = (y % p) / p, th = up ? Math.sin(ty * Math.PI) : Math.sin(tx * Math.PI);
        const k = .8 + .2 * th + (n2(x, y) - .5) * .08;
        put(i * 4, tint[0] * k, tint[1] * k, tint[2] * k);
      }
    } else if (kind === 'metal') {
      for (let y = 0; y < H; y++) { const line = R(); for (let x = 0; x < W; x++) {
        const i = y * W + x, k = .78 + .14 * (1 - y / H) + (line - .5) * .06 + (n1(x, y) - .5) * .1;
        put(i * 4, 196 * k, 200 * k, 206 * k);
      } }
    } else {                                          // paper (and the paper-based recipes)
      const tint = kind === 'sugar' ? [250, 248, 246] : [244, 236, 222];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, k = .93 + (n1(x, y) - .5) * .06 + (n2(x, y) - .5) * .05 + (R() - .5) * .035;
        put(i * 4, tint[0] * k, tint[1] * k, tint[2] * k);
      }
    }
    g.putImageData(img, 0, 0);
    if (kind === 'paper' || kind === 'floral') {     // a few long fibres
      g.save(); g.lineCap = 'round';
      for (let f = 0; f < W * .5; f++) {
        const x = R() * W, y = R() * H, a = R() * TAU, l = W * (.03 + R() * .06);
        g.strokeStyle = `rgba(150,120,90,${(.05 + R() * .08).toFixed(3)})`; g.lineWidth = Math.max(.6, W * .0025);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * l * .5, y + Math.sin(a + .6) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      g.restore();
    }
    if (kind === 'floral') {                         // small pressed flowers
      for (let f = 0; f < 7; f++) {
        const x = W * (.2 + R() * .6), y = H * (.25 + R() * .6), r = W * (.035 + R() * .03), col = R() < .5 ? '232,128,150' : '170,140,214';
        g.strokeStyle = 'rgba(96,130,80,.7)'; g.lineWidth = Math.max(1, W * .006);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - r, y + r * 3, x + r * .4, y + r * 5); g.stroke();
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.fillStyle = `rgba(${col},.85)`; g.beginPath(); g.arc(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .5, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(240,190,80,.95)'; g.beginPath(); g.arc(x, y, r * .3, 0, TAU); g.fill();
      }
    }
    if (kind === 'sugar') {                          // crystals catching light
      for (let f = 0; f < W * .8; f++) { const x = R() * W, y = R() * H, r = W * (.002 + R() * .006);
        g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '210,200,190'},${(.5 + R() * .5).toFixed(2)})`; g.fillRect(x, y, r, r); }
    }
  }
  /* letters pressed into the material: a dark lip on the top-left and a light lip on the bottom-right */
  function deboss(g, draw, d, dark, light, fill) {
    const W = g.canvas.width, H = g.canvas.height;
    const lip = (dx, dy, col) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d');
      q.fillStyle = col; draw(q, 0, 0); q.globalCompositeOperation = 'destination-out'; draw(q, dx, dy);
      g.drawImage(c, 0, 0);
    };
    g.save(); g.fillStyle = fill; draw(g, 0, 0); g.restore();
    lip(d, d, dark); lip(-d, -d, light);
  }
  /* the sample tag: S x S px; material, years numeral, monogram, stitching, brass eyelet */
  function buildSample(S, name, years, initials, since) {
    const key = ['tag', S, name, years, initials.join(''), since].join('|');
    if (ART[key]) return ART[key];
    const kind = MAT[name] || 'paper', dark = kind === 'leather' || kind === 'wood';
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), r = S * .07;
    const tex = document.createElement('canvas'); tex.width = tex.height = S;
    paintTexture(tex.getContext('2d'), S, S, kind, 2800 + years * 17);
    g.save(); rrect(g, 0, 0, S, S, r); g.clip(); g.drawImage(tex, 0, 0);
    // burnished, slightly darker edge
    const eg = g.createRadialGradient(S * .45, S * .4, S * .3, S * .5, S * .5, S * .78);
    eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, dark ? 'rgba(25,8,2,.42)' : 'rgba(90,60,30,.16)');
    g.fillStyle = eg; g.fillRect(0, 0, S, S);
    g.lineWidth = S * .018; g.strokeStyle = dark ? 'rgba(30,10,3,.45)' : 'rgba(120,90,60,.22)'; rrect(g, S * .009, S * .009, S * .982, S * .982, r * .9); g.stroke();
    g.restore();
    // stitching on an inset rounded rect
    const ins = S * .062, sr = r * .7, per = 2 * (S - 2 * ins - 2 * sr) * 2 + TAU * sr;
    const stitch = (offx, offy, col, wid) => {
      g.save(); g.setLineDash([S * .028, S * .017]); g.lineDashOffset = S * .01; g.lineCap = 'round';
      g.strokeStyle = col; g.lineWidth = wid; rrect(g, ins + offx, ins + offy, S - 2 * ins, S - 2 * ins, sr); g.stroke(); g.restore();
    };
    if (kind !== 'metal') {
      stitch(S * .0035, S * .0045, dark ? 'rgba(20,6,0,.55)' : 'rgba(90,70,50,.28)', S * .009);
      stitch(0, 0, dark ? '#E9D4AE' : '#B98F6A', S * .0075);
    }
    void per;
    // numeral and monogram pressed in
    const ink = dark ? ['rgba(18,5,0,.62)', 'rgba(255,214,170,.26)', 'rgba(30,10,2,.24)'] : ['rgba(70,45,20,.38)', 'rgba(255,255,255,.55)', 'rgba(80,55,30,.12)'];
    const big = S * .36;
    deboss(g, (q, dx, dy) => { q.font = `900 ${big}px Archivo, "Arial Narrow", sans-serif`; q.textAlign = 'right'; q.textBaseline = 'alphabetic';
      try { q.fontStretch = 'condensed'; } catch (e) { /* older canvas */ }
      q.fillText(String(years), S * .88 + dx, S * .88 + dy); }, S * .006, ink[0], ink[1], ink[2]);
    const mono = `${initials[0] || ''} & ${initials[1] || ''}`;
    deboss(g, (q, dx, dy) => { q.font = `800 ${S * .064}px Archivo, sans-serif`; q.textAlign = 'left'; q.textBaseline = 'alphabetic';
      q.fillText(mono, S * .125 + dx, S * .815 + dy); q.font = `700 ${S * .036}px Archivo, sans-serif`; q.fillText(since.toUpperCase().split('').join(String.fromCharCode(8202)), S * .125 + dx, S * .878 + dy); }, S * .0045, ink[0], ink[1], ink[2]);
    // brass eyelet with a real hole
    const ex = S * .155, ey = S * .155, ro = S * .052, ri = S * .03;
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = S * .012; g.shadowOffsetX = S * .004; g.shadowOffsetY = S * .006;
    const bg = g.createRadialGradient(ex - ro * .35, ey - ro * .4, ro * .1, ex, ey, ro);
    bg.addColorStop(0, '#FFF0B5'); bg.addColorStop(.45, '#D9A548'); bg.addColorStop(1, '#7A5212');
    g.fillStyle = bg; g.beginPath(); g.arc(ex, ey, ro, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = 'rgba(70,40,5,.55)'; g.lineWidth = S * .004; g.beginPath(); g.arc(ex, ey, ri + S * .004, 0, TAU); g.stroke();
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(ex, ey, ri, 0, TAU); g.fill(); g.restore();
    return (ART[key] = c);
  }
  /* a swatch strip: w x h px, numeral on top, material name, hole for the rivet */
  function buildStrip(w, h, a) {
    const key = ['strip', w, h, a.years, a.name].join('|');
    if (ART[key]) return ART[key];
    const kind = MAT[a.name] || 'paper', dark = kind === 'leather' || kind === 'wood' || kind === 'metal';
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = w * .1;
    const tex = document.createElement('canvas'); tex.width = w; tex.height = h;
    paintTexture(tex.getContext('2d'), w, h, kind, 900 + a.years * 31);
    g.save(); rrect(g, 0, 0, w, h, r); g.clip(); g.drawImage(tex, 0, 0);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)');
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.restore();
    g.fillStyle = dark ? 'rgba(255,240,220,.92)' : 'rgba(23,9,13,.86)';
    g.font = `900 ${w * .34}px Archivo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(String(a.years), w / 2, w * .44);
    g.font = `800 ${w * .105}px Archivo, sans-serif`;
    g.save(); g.translate(w * .5, h * .56); g.rotate(-Math.PI / 2); g.textAlign = 'center';
    g.fillText(a.name.toUpperCase().split('').join(String.fromCharCode(8202)), 0, w * .04); g.restore();
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(w / 2, h * .89, w * .09, 0, TAU); g.fill(); g.restore();
    return (ART[key] = c);
  }

  /* ---------------------------------------------------------------- markup */
  function leafHTML(o, cls) {
    return `<div class="s28-leaf ${cls}">
      <div class="s28-leaf__top"><span>${o.month}</span><span>${o.year}</span></div>
      <div class="s28-leaf__day">${o.day}</div>
      <div class="s28-leaf__wd">${o.wd}</div>
      <i class="s28-leaf__rule"></i>
      <div class="s28-leaf__label">${o.label}</div>
      <div class="s28-leaf__note">${o.note}</div>
      <i class="s28-leaf__shade"></i>
    </div>`;
  }

  LCStories.define('s28', {
    title: 'As datas que vocês viveram',
    duration: 10600,
    bg: '#6E1028', ink: '#FFF1E6', tone: 'light', kitTone: 'burgundy',
    html(d) {
      const F = facts(d);
      const has = !!F.cur;
      const matName = has ? F.cur.name : (F.nxt ? F.nxt.name : 'papel');
      const letters = matName.split('').map((ch, i) => `<span class="s28-mat__l" style="--i:${i}"><span>${esc(ch)}</span></span>`).join('');
      const line = has ? (F.nxt ? COPY.next(F.daysLeft, F.nxt.name) : COPY.nextNone) : COPY.next(F.daysLeft, matName);
      const strips = F.lived.map((a, i) => `<div class="s28-strip" style="--i:${i};--n:${F.lived.length}"><canvas data-strip="${i}"></canvas></div>`).join('');
      const why = has ? F.cur.line : 'Tudo ainda em branco, pronto pra ser escrito.';
      return `
      <div class="s28-cam">
        <i class="s28-probe" aria-hidden="true"></i>
        <div class="s28-kick k-kicker" aria-label="${esc(COPY.kick1)}"><span class="s28-kick__in"><span>${esc(COPY.kick1)}</span><span>${esc(has ? COPY.kick2(F.yrs) : COPY.kick2Soon)}</span></span></div>

        <div class="s28-cal" aria-hidden="true">
          <div class="s28-sway">
            <svg class="s28-strings" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M63.2 29.3 L36.4 38.6 M63.2 29.3 L91.2 38.6"/></svg>
            <div class="s28-board">
              <div class="s28-board__head"><span>${esc(F.names)}</span><span>${F.span}</span></div>
            </div>
            <div class="s28-pad">
              <div class="s28-leafb">${leafHTML(F.leafB, 's28-leaf--b')}</div>
              <div class="s28-stub"></div>
            </div>
            <i class="s28-nail"></i>
          </div>
          <div class="s28-flya"><div class="s28-swa"><div class="s28-peela">${leafHTML(F.leafA, 's28-leaf--a')}</div></div></div>
        </div>

        <div class="s28-n1" role="img" aria-label="${F.aBig} ${F.aNoun.replace(/<br>/g, ' ')}, ${F.bBig} ${F.bNoun.replace(/<br>/g, ' ')}">
          <div class="s28-big"><span class="s28-big__a">${F.aBig}</span><span class="s28-big__b">${F.bBig}</span></div>
          <div class="s28-noun"><span class="s28-noun__a">${F.aNoun}</span><span class="s28-noun__b">${F.bNoun}</span></div>
        </div>

        <div class="s28-p2">
          <h2 class="s28-title"><span class="s28-bodas">${COPY.bodas}</span><span class="s28-mat" aria-label="${esc(matName)}">${letters}</span></h2>
          <div class="s28-count">
            <span class="s28-count__n">${has ? F.yrs : F.daysLeft}</span>
            <span class="s28-count__u">${has ? COPY.years(F.yrs) : F.daysLeft === 1 ? 'dia' : COPY.soonCount}</span>
            ${has ? `<span class="s28-count__d">${F.annLabel}<svg viewBox="0 0 100 12" preserveAspectRatio="none"><path pathLength="1" d="M2 7 C 22 4, 48 10, 70 6 S 92 5, 98 8"/></svg></span>` : ''}
          </div>
          <div class="s28-sample">
            <i class="s28-contact"></i>
            <div class="s28-fly"><div class="s28-tilt"><div class="s28-card">
              <div class="s28-face s28-face--front"><canvas class="s28-tag"></canvas><i class="s28-sheen"></i></div>
              <div class="s28-face s28-face--back">
                <p class="s28-why">${esc(COPY.why(matName))}</p>
                <p class="s28-why__t">${esc(why)}</p>
                ${has ? `<p class="s28-why__d">${F.annLabel}</p>` : ''}
              </div>
            </div></div></div>
          </div>
          <div class="s28-fan" aria-hidden="true">${strips}<i class="s28-rivet"></i></div>
          <p class="s28-line">${accent(line)}</p>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, F = facts(d);
      if (window.LCKit) LCKit.init(ctx, el);
      const reduced = !!ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const bigB = $('.s28-big__b');
      const tag = $('.s28-tag'), stripCvs = [...el.querySelectorAll('[data-strip]')];
      const matName = F.cur ? F.cur.name : (F.nxt ? F.nxt.name : 'papel');
      const from = F.bBig > 3 ? Math.max(1, Math.round(F.bBig * .62)) : 0;
      let L = null, artOK = false;

      function layout() {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const fs = Math.min(r.width / 100, r.height / 200), shift = ($('.s28-probe') || {}).offsetHeight || 0;
        const hs = (r.height - shift) / fs;              // usable height, in fs, below the chrome
        el.style.setProperty('--s28-q', clamp((216.4 - hs) / 24, 0, 1.4).toFixed(3));
        L = { fs };
        if (!artOK) return true;                     // the materials are painted once the wipe is over (no jank at t = 0)
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const tr = tag.getBoundingClientRect();
        const S = Math.round((tag.offsetWidth || tr.width) * dpr);
        if (S > 8) {
          const art = buildSample(S, matName, F.cur ? F.yrs : 0, F.initials, F.sinceLabel);
          tag.width = tag.height = S; tag.getContext('2d').drawImage(art, 0, 0);
        }
        stripCvs.forEach((cv, i) => {
          const a = F.lived[i]; if (!a) return;
          const w = Math.round(cv.offsetWidth * dpr), h = Math.round(cv.offsetHeight * dpr);
          if (w < 4 || h < 4) return;
          const art = buildStrip(w, h, a); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(art, 0, 0);
        });
        return true;
      }

      let shown = -1;
      function frame(t) {
        // count-up of the second figure, in step with its rise
        let v = F.bBig;
        if (!reduced) {
          const p = clamp((t - T.rise) / T.count, 0, 1), e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
          v = Math.round(lerp(from, F.bBig, e));
        }
        if (v !== shown) { shown = v; bigB.textContent = v; }
      }

      let t = 0;
      if (layout()) frame(0);
      // fonts may land after the first paint: redraw the canvases once they are ready
      if (document.fonts && document.fonts.status !== 'loaded' && document.fonts.ready) {
        document.fonts.ready.then(() => { if (!el.isConnected) return; Object.keys(ART).forEach((k) => { if (/^(tag|strip)/.test(k)) delete ART[k]; }); layout(); });
      }
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => { if (layout()) frame(t); });
        ro.observe(el); ctx.on('leave', () => ro.disconnect());
      }
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      // sound: the leaf rips off the nail pad, the material sample lands, its rivet snaps, the tag turns over
      const cues = reduced ? [] : [[T.tear - 40, 'pagetear'], [4950, 'deal', { gain: 0.75 }], [T.rivet, 'click', { gain: 0.8, rate: 0.9 }], [6860, 'page', { gain: 0.4, rate: 1.2 }]];
      ctx.frame((dt) => {
        if (ctx.holding) return;
        const t0 = t; t += dt;
        cues.forEach(([at, s, o]) => { if (t0 < at && t >= at) ctx.sfx(s, o); });
        if (!L && !layout()) return;
        if (!artOK && t >= 1000) { artOK = true; layout(); }
        frame(t);
      });
    },
  });
})();
