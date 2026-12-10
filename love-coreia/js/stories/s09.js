/* Love Cupido · stories · s09 "Todos os dias, um por um"
   Cada dia juntos vira um ponto. Os pontos enchem um calendário (um bloco por ano, de 14 de março a 14 de março),
   o ano do topo vira no odômetro a cada 1º de janeiro, o "hoje" pulsa em lima; depois os pontos incham, partem em
   espiral (horária, em volta do centro) e pousam como quadradinhos formando um coração de anéis: uma volta por ano,
   o primeiro dia no miolo, hoje na beirada. O total em lima sobe largo e condensa, "dias" encaixa, os anéis piscam
   do miolo para fora e dois cartões contam o primeiro dia e o último aniversário.
   Tempo (ms, t = 0 = início da onda): kicker 90 (+27/palavra) · enchimento 415-4055 (.45,0,.55,1) · parado até 4488 ·
   inchaço 4488 (+216) · partida 4704 + 840·sen(pi/2·i/N), voo 850 (.61,1,.88,1) · ano sai 5060 · total entra 5060,
   condensa 5165 (1120) · "dias" 5382 · coração pousa 6039 · legenda sai / título 6357 · legenda 6957 ·
   cartão 1 6457-7960 · anéis piscam 6540 (+203/anel, 360) · respira 6770 · cartão 2 8103-9620.
   Segurar congela a cena (relógio local + .is-held). Movimento reduzido: coração final parado. */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (한국어) */
  const COPY = {
    title: '하루하루, 모든 날',
    kicker: '우리의 모든 날',
    caption: (d) => `하루, 또 하루. ${d.fmt.dm(d.start)}부터 지금까지.`,
    headline: '그리고 전부 하트가 됐어.',
    legend: (d, total) => `1년에 한 바퀴씩. 한가운데가 ${d.fmt.dm(d.start)}, 맨 바깥이 오늘이야. D+${total}.`,
    unit: '일',
    card1: (d) => ({ date: d.startLabel, title: d.dayOne.tag || '오늘부터 1일',
      // 예시: '연남동, 지수의 생일파티' -> '지수의 생일파티, 오후 9시 30분'. 구매자: 장소 그대로 (+ 시간이 있으면)
      sub: d.custom
        ? [d.dayOne.venue || d.dayOne.place || d.couple.city || '', d.dayOne.time || ''].filter(Boolean).join(', ')
        : `${d.dayOne.venue.replace(/^.*?,\s*/, '')}, ${d.dayOne.time}` }),
    card2: (years, dateLabel, dayNo) => ({ date: dateLabel, title: `우리의 ${years}주년`, sub: `함께한 지 ${dayNo}일째 되는 날` }),
    aria: (n) => `함께한 ${n}일, 하루가 점 하나씩 모여 하트가 돼`,
  };

  /* linha do tempo (ms) */
  const T = {
    fill0: 415, fill: 3640, swell: 4488, swellDur: 216, fly: 4704, spread: 840, flyDur: 850,
    out: 5060, morph: 5165, unit: 5382, land: 6039, foot: 6357, legend: 6957,
    c1: 6457, c1out: 7960, c2: 8103, c2out: 9620, flash: 6540, flashStep: 203, flashDur: 360, breathe: 6770, ping: 1600,
  };
  const DAY = 864e5;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtInt = (n) => (LCKit.fmt ? LCKit.fmt(n, 0) : String(n));
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const lerp = (a, b, p) => a + (b - a) * p;

  /* cubic-bezier como no CSS, com inversa (para achar o tempo de cada 1º de janeiro) */
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    const solve = (x) => {
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-6) return t; if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      while (hi - lo > 1e-6) { if (X(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return t;
    };
    const f = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Y(solve(x)));
    f.inv = (y) => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
    return f;
  }
  const E_FILL = bez(0.45, 0, 0.55, 1), E_FLY = bez(0.61, 1, 0.88, 1);

  /* dados derivados (iguais em html() e enter()) */
  function model(d) {
    const N = Math.max(1, d.n.dDay || d.n.days + 1);      // 한국식: 1일부터 센 날 수 (D+N)
    const start = new Date(d.start);
    const dayOf = (dt) => Math.round((new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 12) - new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12)) / DAY);
    const dateOf = (i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
    const Y = Math.ceil(N / 365);
    // viradas de ano (1º de janeiro) dentro do enchimento
    const years = [start.getFullYear()], cross = [];
    for (let y = start.getFullYear() + 1; ; y++) {
      const c = dayOf(new Date(y, 0, 1));
      if (c >= N) break;
      years.push(y); cross.push(Math.round(T.fill0 + T.fill * E_FILL.inv(c / N)));
    }
    const tToday = Math.round(T.fill0 + T.fill * E_FILL.inv(Math.min(1, N / N)));
    // marcos: dia 1, aniversários, datas da linha do tempo, hoje
    const marks = new Set([0, N - 1]);
    for (let k = 365; k < N; k += 365) marks.add(k);
    (d.timeline || []).forEach((m) => { const [yy, mm, dd] = String(m.date).split('-').map(Number); const i = dayOf(new Date(yy, mm - 1, dd)); if (i >= 0 && i < N) marks.add(i); });
    // 구매자: 실제로 지난 주년 (d.n.years); 예시는 그대로
    const ann = d.custom ? Math.max(0, d.n.years || 0) : Math.floor((N - 1) / 365);
    // N주년 = same month/day N years later (Korean); its day number counted from 1일
    const annDate = new Date(start.getFullYear() + ann, start.getMonth(), start.getDate(), 12);
    const annNo = ann ? Math.min(N, dayOf(annDate) + 1) : 1;
    return { N, Y, start, years, cross, tToday, marks, ann, annDay: Math.min(N - 1, annNo - 1), annDate, annNo, dateOf };
  }

  /* odômetro do ano: só o dígito que muda rola (o antigo sobe, o novo vem de baixo) */
  function yearHTML(M) {
    const ys = M.years.map(String), L = ys[0].length;
    let out = '';
    for (let j = 0; j < L; j++) {
      const states = [{ ch: ys[0][j], tin: null }];
      for (let k = 1; k < ys.length; k++) if (ys[k][j] !== ys[k - 1][j]) states.push({ ch: ys[k][j], tin: M.cross[k - 1] });
      out += '<span class="s09-dg"><span class="s09-dg__z">0</span>' + states.map((s, i) => {
        const nx = states[i + 1];
        const cls = (s.tin != null ? ' has-in' : '') + (nx ? ' has-out' : '');
        const st = (s.tin != null ? `--tin:${s.tin}ms;` : '') + (nx ? `--tout:${nx.tin}ms;` : '');
        return `<span class="s09-dv${cls}"${st ? ` style="${st}"` : ''}>${s.ch}</span>`;
      }).join('') + '</span>';
    }
    return out;
  }

  const cardHTML = (c, k) => `<div class="s09-card s09-card--${k}" aria-hidden="true"><div class="s09-card__in">
      <p class="s09-card__d">${esc(c.date)}</p><p class="s09-card__t">${esc(c.title)}</p><p class="s09-card__s">${esc(c.sub)}</p></div></div>`;

  LCStories.define('s09', {
    title: COPY.title,
    html(d) {
      const M = model(d);
      const total = fmtInt(M.N);
      const c2 = COPY.card2(M.ann, d.fmt.long(M.annDate), fmtInt(M.annNo));
      return `
      <div class="k-scene tone-violet s09">
        <div class="s09-cam">
          <div class="s09-plane">
            <i class="s09-glow" aria-hidden="true"></i>
            <canvas class="s09-cv" role="img" aria-label="${esc(COPY.aria(total))}"></canvas>
            ${cardHTML(COPY.card1(d), 1)}
            ${M.ann >= 1 ? cardHTML(c2, 2) : ''}
          </div>
          <div class="s09-text">
            <p class="k-kicker k-words s09-kick" style="--wd:90ms;--ws:27ms;--k-wdur:700ms" aria-label="${esc(COPY.kicker)}">${LCKit.wordsHTML(COPY.kicker)}</p>
            <div class="s09-row">
              <p class="s09-year" aria-hidden="true">${yearHTML(M)}</p>
              <p class="s09-tot" aria-label="${esc(total + ' ' + COPY.unit)}">
                <span class="s09-tn" aria-hidden="true">${total}</span><span class="s09-tw" aria-hidden="true">${total}</span><span class="s09-unit" aria-hidden="true">${esc(COPY.unit)}</span>
              </p>
            </div>
            <p class="k-lede s09-cap">${esc(COPY.caption(d))}</p>
            <div class="k-foot-block s09-foot">
              <h2 class="k-words s09-head" style="--wd:${T.foot}ms;--ws:49ms;--k-wdur:780ms" aria-label="${esc(COPY.headline)}">${LCKit.wordsHTML(COPY.headline)}</h2>
              <p class="k-up s09-leg" style="--d:${T.legend}ms;--k-dy:calc(2.6 * var(--k-fs))">${esc(COPY.legend(d, total))}</p>
            </div>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      LCKit.init(ctx, el);
      const M = model(ctx.d), N = M.N;
      const cv = el.querySelector('.s09-cv'), g = cv.getContext('2d');
      const cards = [el.querySelector('.s09-card--1'), el.querySelector('.s09-card--2')];
      const css = getComputedStyle(el);
      const hex = (v, fb) => { const s = (css.getPropertyValue(v) || '').trim(); return /^#[0-9a-f]{6}$/i.test(s) ? s : fb; };
      const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const cCream = rgb(hex('--c-cream', '#FBF1E6')), cViolet = rgb(hex('--c-violet', '#5C38F3')), cLime = hex('--c-lime', '#D6F84B');
      const mix = (a, b, p) => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i], p))).join(',')})`;
      // 색동 rings: one 한복 pastel per year (미색 / 분홍 / 치자 / 옥색 / 하늘), like the stripes of a 색동 sleeve
      const COL = [mix(cCream, cCream, 0), hex('--kr-pink', '#F4B6C6'), hex('--kr-butter', '#F8E3A3'), hex('--kr-mint', '#CFE8D8'), hex('--kr-sky', '#BFD8EE')];
      const NC = COL.length;
      const GHOST = `rgba(${cCream.join(',')},.17)`, WHITE = '#fff', VIOLET = mix(cViolet, cViolet, 0);

      /* largura do total largo vs condensado (o condensar é escala, nunca layout) */
      const tn = el.querySelector('.s09-tn'), tw = el.querySelector('.s09-tw');
      const measure = () => { if (tw.offsetWidth) el.style.setProperty('--s09-k', (tn.offsetWidth / tw.offsetWidth).toFixed(4)); };
      measure();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

      /* ---------------------------------------------------------------- geometria */
      // contorno do coração (x²+y²-1)³ - x²y³ = 0: raio por ângulo, a partir da origem
      const hf = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y; };
      const RN = 720, RT = new Float32Array(RN);
      for (let k = 0; k < RN; k++) {
        const th = (k / RN) * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th);
        let lo = 0, hi = 2;
        for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (hf(m * c, m * s) <= 0) lo = m; else hi = m; }
        RT[k] = lo;
      }
      const Rof = (th) => { let u = (th / (2 * Math.PI)) % 1; if (u < 0) u += 1; const f = u * RN, i = Math.floor(f) % RN, w = f - Math.floor(f); return RT[i] * (1 - w) + RT[(i + 1) % RN] * w; };
      let bb = { x0: 9, x1: -9, y0: 9, y1: -9 };
      for (let k = 0; k < RN; k++) { const th = (k / RN) * 2 * Math.PI, x = RT[k] * Math.cos(th), y = RT[k] * Math.sin(th); bb = { x0: Math.min(bb.x0, x), x1: Math.max(bb.x1, x), y0: Math.min(bb.y0, y), y1: Math.max(bb.y1, y) }; }

      let L = null;            // layout atual (px de CSS)
      function layout() {
        const W = cv.clientWidth, H = cv.clientHeight;
        if (!W || !H) return false;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        // calendário: C colunas (30-46) com o maior passo; empate fica com mais colunas
        let best = null;
        for (let C = 30; C <= 46; C++) {
          const R = Math.ceil(365 / C), p = Math.min(W / C, H / (M.Y * R + (M.Y - 1) * 0.72));
          if (!best || p >= best.p - 1e-9) best = { C, R, p };
        }
        const { C, R, p } = best, r = 0.367 * p;
        const gx = (W - C * p) / 2, gy = 0;
        const gxy = new Float32Array(N * 2);
        for (let i = 0; i < N; i++) {
          const k = Math.floor(i / 365), j = i % 365;
          gxy[2 * i] = gx + ((j % C) + 0.5) * p; gxy[2 * i + 1] = gy + (k * (R + 0.72) + Math.floor(j / C) + 0.5) * p;
        }
        const ghost = new Float32Array(M.Y * 365 * 2);
        for (let i = 0; i < M.Y * 365; i++) {
          const k = Math.floor(i / 365), j = i % 365;
          ghost[2 * i] = gx + ((j % C) + 0.5) * p; ghost[2 * i + 1] = gy + (k * (R + 0.72) + Math.floor(j / C) + 0.5) * p;
        }
        // caixa do coração (fração do quadro da referência), proporção do próprio contorno
        const bx0 = 0.016 * W, bx1 = 0.989 * W, by0 = 0.144 * H, by1 = 0.858 * H;
        const S = Math.min((bx1 - bx0) / (bb.x1 - bb.x0), (by1 - by0) / (bb.y1 - bb.y0));
        const ox = (bx0 + bx1) / 2 - ((bb.x0 + bb.x1) / 2) * S, oy = (by0 + by1) / 2 + ((bb.y0 + bb.y1) / 2) * S;
        // rede de tijolos: maior passo q com pelo menos N células dentro (s <= 1)
        const cells = (q) => {
          const out = [];
          const rows = Math.ceil((by1 - by0) / q) + 2, cols = Math.ceil((bx1 - bx0) / q) + 2;
          for (let rr = 0; rr < rows; rr++) {
            const y = by0 + rr * q, off = (rr % 2) * 0.5 * q;
            for (let cc = 0; cc < cols; cc++) {
              const x = bx0 + cc * q + off, hx = (x - ox) / S, hy = (oy - y) / S;
              const s = Math.hypot(hx, hy) / Rof(Math.atan2(hy, hx));
              if (s <= 1) out.push({ x, y, s });
            }
          }
          return out;
        };
        let lo = 1, hi = 60;
        for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (cells(m).length >= N) lo = m; else hi = m; }
        const q = lo;
        const pool = cells(q).sort((a, b) => a.s - b.s).slice(0, N);
        // anéis de 365: o 1º pelo raio (dia 1 no miolo); os outros em sentido horário a partir das 10 h (-150 graus)
        const hxy = new Float32Array(N * 2);
        const A0 = (-150 * Math.PI) / 180;
        for (let k = 0; k * 365 < N; k++) {
          let ring = pool.slice(k * 365, Math.min(N, (k + 1) * 365));
          if (k > 0) {
            const key = (c) => { let a = Math.atan2(c.y - oy, c.x - ox) - A0; a %= 2 * Math.PI; if (a < 0) a += 2 * Math.PI; return a; };
            ring = ring.map((c) => ({ c, a: key(c) })).sort((a, b) => a.a - b.a).map((o) => o.c);
          }
          ring.forEach((c, j) => { const i = k * 365 + j; hxy[2 * i] = c.x; hxy[2 * i + 1] = c.y; });
        }
        // voo polar em volta do centro do quadro
        const cx = W / 2, cy = H / 2, pol = new Float32Array(N * 4), dly = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          const x0 = gxy[2 * i] - cx, y0 = gxy[2 * i + 1] - cy, x1 = hxy[2 * i] - cx, y1 = hxy[2 * i + 1] - cy;
          const a0 = Math.atan2(y0, x0); let da = Math.atan2(y1, x1) - a0;
          da %= 2 * Math.PI; if (da < 0) da += 2 * Math.PI;                       // sempre horário (y para baixo)
          pol[4 * i] = a0; pol[4 * i + 1] = da; pol[4 * i + 2] = Math.hypot(x0, y0); pol[4 * i + 3] = Math.hypot(x1, y1);
          dly[i] = T.spread * Math.sin((Math.PI / 2) * (i / N));
        }
        L = { W, H, p, r, gxy, ghost, hxy, q, cell: q * 0.8, cx, cy, pol, dly };
        // cartões: 1 no miolo (dia 1), 2 no começo do anel do último aniversário (lá em cima, à esquerda)
        const place = (card, i) => {
          if (!card) return;
          const cw = 0.53 * (el.clientWidth || W) / W * 100 / 2;                 // meia largura do cartão em % do quadro
          const x = Math.max(cw, Math.min(100 - cw, (hxy[2 * i] / W) * 100)), y = Math.max(12, Math.min(88, (hxy[2 * i + 1] / H) * 100));
          card.style.left = x.toFixed(2) + '%'; card.style.top = y.toFixed(2) + '%';
        };
        place(cards[0], 0); place(cards[1], Math.min(N - 1, M.annDay));
        return true;
      }

      /* ---------------------------------------------------------------- desenho */
      const TAU = Math.PI * 2;
      const dot = (x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
      const sq = (x, y, h, rad) => { if (g.roundRect) g.roundRect(x - h, y - h, 2 * h, 2 * h, rad); else g.rect(x - h, y - h, 2 * h, 2 * h); };
      const isMark = (i) => M.marks.has(i);
      const blk = (i) => Math.floor(i / 365) % NC;

      function draw(t) {
        if (!L) return;
        const { W, H, r, gxy, ghost, hxy, cell, cx, cy, pol, dly } = L;
        g.clearRect(0, 0, W, H);
        // grade fantasma (todas as casas do calendário) até o inchaço
        const ga = t < T.swell ? 1 : 1 - clamp01((t - T.swell) / 150);
        if (ga > 0) {
          g.globalAlpha = ga; g.fillStyle = GHOST; g.beginPath();
          for (let i = 0; i < ghost.length; i += 2) dot(ghost[i], ghost[i + 1], 0.45 * r);
          g.fill(); g.globalAlpha = 1;
        }
        const head = N * E_FILL(clamp01((t - T.fill0) / T.fill)), trail = Math.max(1, 0.04 * N);
        const sw = t < T.swell ? 1 : 1 + 0.19 * Math.pow(clamp01((t - T.swell) / T.swellDur), 2);
        const filled = Math.min(N, Math.ceil(head - 1e-9));
        if (t < T.fly) {
          // calendário enchendo: cor do ano; cauda branca crescendo nos últimos 4 %
          for (let b = 0; b < NC; b++) {
            g.fillStyle = COL[b]; g.beginPath();
            for (let i = 0; i < filled; i++) if (blk(i) === b && head - i >= trail && !(isMark(i) && sw === 1)) dot(gxy[2 * i], gxy[2 * i + 1], r * sw);
            g.fill();
          }
          g.fillStyle = WHITE; g.beginPath();
          for (let i = Math.max(0, Math.floor(head - trail)); i < filled; i++) if (head - i < trail) dot(gxy[2 * i], gxy[2 * i + 1], r * lerp(0.43, 1, clamp01((head - i) / trail)));
          g.fill();
          if (sw === 1) {                                    // marcos: lima com halo violeta
            g.fillStyle = VIOLET; g.beginPath();
            M.marks.forEach((i) => { if (i < filled && head - i >= trail) dot(gxy[2 * i], gxy[2 * i + 1], 1.67 * r); }); g.fill();
            g.fillStyle = cLime; g.beginPath();
            M.marks.forEach((i) => { if (i < filled && head - i >= trail) dot(gxy[2 * i], gxy[2 * i + 1], 1.27 * r); }); g.fill();
          }
          if (t >= M.tToday && t < T.swell) ping(gxy[2 * (N - 1)], gxy[2 * (N - 1) + 1], r, t - M.tToday);
          return;
        }
        // voo: cada ponto sai na sua hora, gira em volta do centro e vira quadradinho
        const flashK = t >= T.flash ? Math.floor((t - T.flash) / T.flashStep) : -1;
        const fills = COL.map(() => []).concat([[]]);       // one list per year colour + white (ring flashing)
        for (let i = 0; i < N; i++) {
          const e = E_FLY(clamp01((t - T.fly - dly[i]) / T.flyDur));
          const k = Math.floor(i / 365);
          let b = k % NC;
          if (flashK >= 0 && k <= flashK && t - (T.flash + k * T.flashStep) < T.flashDur) b = NC;
          fills[b].push(i, e);
        }
        for (let b = 0; b <= NC; b++) {
          const list = fills[b]; if (!list.length) continue;
          g.fillStyle = b === NC ? WHITE : COL[b]; g.beginPath();
          for (let n = 0; n < list.length; n += 2) {
            const i = list[n], e = list[n + 1];
            if (e <= 0) { dot(gxy[2 * i], gxy[2 * i + 1], r * sw); continue; }
            if (e >= 1) { sq(hxy[2 * i], hxy[2 * i + 1], cell / 2, cell * 0.14); continue; }
            const a = pol[4 * i] + pol[4 * i + 1] * e, rr = lerp(pol[4 * i + 2], pol[4 * i + 3], e);
            const h = lerp(r * sw, cell / 2, e);
            sq(cx + rr * Math.cos(a), cy + rr * Math.sin(a), h, lerp(h, cell * 0.14, e));
          }
          g.fill();
        }
        // depois de pousar: miolo (dia 1) e hoje em lima; hoje pulsa na beirada
        const land = T.fly + T.spread + T.flyDur;
        if (t >= land) {
          const pa = clamp01((t - land) / 300);
          g.globalAlpha = pa; g.fillStyle = cLime; g.beginPath();
          sq(hxy[0], hxy[1], cell / 2, cell * 0.14); sq(hxy[2 * (N - 1)], hxy[2 * (N - 1) + 1], cell / 2, cell * 0.14);
          g.fill(); g.globalAlpha = 1;
          ping(hxy[2 * (N - 1)], hxy[2 * (N - 1) + 1], cell * 0.55, t - land);
        }
      }
      function ping(x, y, r, dt) {
        const ph = (dt % T.ping) / T.ping;
        g.strokeStyle = cLime; g.globalAlpha = 0.9 * (1 - ph); g.lineWidth = Math.max(1, r * 0.32);
        g.beginPath(); g.arc(x, y, r * lerp(1.7, 4.6, ph), 0, TAU); g.stroke(); g.globalAlpha = 1;
      }

      /* ---------------------------------------------------------------- relógio local (para no segurar) */
      const reduced = ctx.reduced;
      let t = reduced ? 1e6 : 0;
      // sound: odometer detent per year, the dots take off, the heart lands, each card is dealt
      const cues = reduced ? [] : M.cross.map((c) => ({ at: c, s: 'click', o: { gain: 0.55 } }))
        .concat([{ at: 4723, s: 'whoosh', o: { gain: 0.8 } }, { at: T.land, s: 'heart', o: { gain: 0.85 } }, { at: 6440, s: 'deal', o: { gain: 0.8 } }])
        .concat(cards[1] ? [{ at: 8087, s: 'deal', o: { gain: 0.8 } }] : []);
      if (layout()) draw(t);
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => { if (layout()) draw(t); });
        ro.observe(cv); ctx.on('leave', () => ro.disconnect());
      }
      if (!reduced) {
        ctx.frame((dt) => {
          if (ctx.holding) return;
          const t0 = t; t += dt;
          cues.forEach((c) => { if (c.at > t0 && c.at <= t) ctx.sfx(c.s, c.o); });
          if (T.land > t0 && T.land <= t) {          // payoff: 색동 ribbons burst as the heart lands
            const r0 = el.getBoundingClientRect(), r = cv.getBoundingClientRect();
            if (r0.width && r.width) LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - r0.left) / r0.width * 100).toFixed(1) + '%', y: ((r.top + r.height * 0.48 - r0.top) / r0.height * 100).toFixed(1) + '%', n: 26, kind: 'ribbon', spread: 50, ctx });
            el.classList.add('s09-landed');
          }
          if (!L && !layout()) return;
          draw(t);
        });
      }
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
    },
  });
})();
