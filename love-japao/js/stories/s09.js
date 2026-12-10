/* Love Cupido · stories · s09 「一日ずつ、毎日を」 (和 edition)
   Every day together is a dot. The dots fill a calendar (one block per year, 3/14 to 3/14), the year at the top
   turns on the odometer at every 1 January, "today" pings in gold; then the dots swell, take off in a clockwise
   spiral and land as little squares forming 年輪 — tree rings: one ring per year, day one at the heart, today on
   the bark. The total rises, 「日」 settles, the rings flash from the heart outwards and two washi cards tell the
   first day and the last anniversary.
   Time (ms, t = 0 = start of the wipe): kicker 90 (+27/phrase) · fill 415-4055 (.45,0,.55,1) · still until 4488 ·
   swell 4488 (+216) · take-off 4704 + 840·sin(pi/2·i/N), flight 850 (.61,1,.88,1) · year out 5060 · total in 5060 ·
   「日」 5382 · rings land 6039 · caption out / title 6357 · legend 6957 ·
   card 1 6457-7960 · rings flash 6540 (+203/ring, 360) · breathe 6770 · card 2 8103-9620.
   Holding freezes the scene (local clock + .is-held). Reduced motion: final rings, still. */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    kicker: 'ふたりの毎日',
    caption: (dm) => `一日ずつ、あの${dm}から。`,
    headline: 'そして、ふたりの年輪に。',
    legend: (dm) => `一年でひと回り。中心はあの${dm}、いちばん外側が今日。`,
    legendNew: (dm) => `一日でひとつ。中心はあの${dm}、いちばん外側が今日。`,
    legendOne: (dm) => `たくさんの毎日の、最初のひとつ。${dm}、今日。`,
    unit: '日',
    // demo: ミカの誕生日会; buyer config: the day-one venue (d.dayOne.venue, default = city) and the time, if any
    card1: (d) => {
      if (!d.custom) return { date: d.startLabel, title: 'はじめての「こんばんは」', sub: `ミカの誕生日会、${d.dayOne.time}` };
      const venue = String(d.dayOne.venue || d.couple.city || '').trim(), time = d.dayOne.time || '';
      const sub = venue ? `${venue}${time ? `、${time}` : ''}` : (time || 'すべてが始まった日');
      return { date: d.startLabel, title: 'はじめての日', sub };
    },
    card2: (years, dateLabel, dayNo) => ({ date: dateLabel, title: `ふたりで${years}年`, sub: `ふたりの${dayNo}日目` }),
    aria: (n) => `いっしょに過ごした${n}日。一日ずつの点が、ふたりの年輪になる`,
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
    const N = Math.max(1, d.n.days);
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
    // last anniversary: whole years from d.n and the real date (3/14 + n years; 2/29 falls on 2/28), not 365 days a year
    const ann = d.n && typeof d.n.years === 'number' ? Math.max(0, d.n.years) : Math.floor((N - 1) / 365);
    const ay = start.getFullYear() + ann, alen = new Date(ay, start.getMonth() + 1, 0).getDate();
    const annDate = new Date(ay, start.getMonth(), Math.min(start.getDate(), alen), 12);
    const annDay = Math.max(0, Math.min(N - 1, dayOf(annDate)));
    return { N, Y, start, years, cross, tToday, marks, ann, annDay, annDate, dateOf };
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
      <p class="s09-card__d">${esc(c.date)}</p><p class="s09-card__t">${LCKit.phrases ? LCKit.phrases(c.title).map(esc).join('<wbr>') : esc(c.title)}</p><p class="s09-card__s">${esc(c.sub)}</p></div></div>`;

  LCStories.define('s09', {
    html(d) {
      const M = model(d);
      const total = fmtInt(M.N);
      // the real anniversary date (3/14 + n years, leap days included), not day 365·n
      const ad = M.annDate;
      const adNo = M.annDay + 1;
      const dm = d.fmt && d.fmt.dm ? d.fmt.dm(M.start) : `${M.start.getMonth() + 1}月${M.start.getDate()}日`;
      const c2 = COPY.card2(M.ann, `${ad.getFullYear()}年${ad.getMonth() + 1}月${ad.getDate()}日`, fmtInt(adNo));
      return `
      <div class="k-scene tone-violet s09">
        <i class="wa-washi wa-washi--light" aria-hidden="true"></i>
        ${LCKit.hanabiHTML ? LCKit.hanabiHTML({ x: '50%', y: 'calc(var(--s09-k0) + 19cqw)', size: '78cqw', color: '#F2D58A', color2: '#F1BCC6', count: 26, d: '5300ms', seed: 9, cls: 's09-hanabi' }) : ''}
        <div class="s09-cam">
          <div class="s09-plane">
            <canvas class="s09-cv" role="img" aria-label="${esc(COPY.aria(total))}"></canvas>
            ${cardHTML(COPY.card1(d), 1)}
            ${M.ann >= 1 ? cardHTML(c2, 2) : ''}
          </div>
          <div class="s09-text">
            <p class="k-kicker k-words s09-kick" style="--wd:90ms;--ws:27ms;--k-wdur:700ms" aria-label="${esc(COPY.kicker)}">${LCKit.wordsHTML(COPY.kicker)}</p>
            <div class="s09-row">
              <p class="s09-year" aria-hidden="true">${yearHTML(M)}</p>
              <p class="s09-tot" aria-label="${esc(total + COPY.unit)}">
                <span class="s09-tn" aria-hidden="true">${total}</span><span class="s09-tw" aria-hidden="true">${total}</span><span class="s09-unit" aria-hidden="true">${esc(COPY.unit)}</span>
              </p>
            </div>
            ${window.LCKit && LCKit.hanko ? LCKit.hanko(['毎', '日'], { size: 'calc(12.5 * var(--k-fs))', cls: 'wa-stamp s09-seal', d: '7250ms', rot: -5, color: '#E0533A' }) : ''}
            <p class="k-lede s09-cap">${esc(COPY.caption(dm))}</p>
            <div class="k-foot-block s09-foot">
              <h2 class="k-words wa-sumi s09-head" style="--wd:${T.foot}ms;--ws:49ms;--k-wdur:780ms" aria-label="${esc(COPY.headline)}">${LCKit.wordsHTML(COPY.headline)}</h2>
              <p class="k-up s09-leg" style="--d:${T.legend}ms;--k-dy:calc(2.6 * var(--k-fs))">${esc(M.N <= 1 ? COPY.legendOne(dm) : M.ann >= 1 ? COPY.legend(dm) : COPY.legendNew(dm))}</p>
            </div>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      ctx.later(() => ctx.sfx('stamp', { gain: 0.7 }), ctx.reduced ? 2600 : 7450);   // 毎日 seal pressed beside the day count
      LCKit.init(ctx, el);
      const M = model(ctx.d), N = M.N;
      const cv = el.querySelector('.s09-cv'), g = cv.getContext('2d');
      const cards = [el.querySelector('.s09-card--1'), el.querySelector('.s09-card--2')];
      const css = getComputedStyle(el);
      const hex = (v, fb) => { const s = (css.getPropertyValue(v) || '').trim(); return /^#[0-9a-f]{6}$/i.test(s) ? s : fb; };
      const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const cCream = rgb(hex('--wa-shironeri', '#FBF8F1')), cViolet = rgb(hex('--wa-murasaki', '#4F3A87'));
      const cGold = hex('--wa-kin', '#C9A24A'), cSakura = hex('--wa-sakura', '#F1BCC6');
      const mix = (a, b, p) => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i], p))).join(',')})`;
      const COL = [mix(cCream, cCream, 0), mix(cViolet, cCream, 0.42)];    // 白練 / 藤 (42 % shironeri over 江戸紫), alternate years
      const GHOST = `rgba(${cCream.join(',')},.15)`, WHITE = mix(cCream, cCream, 0), VIOLET = mix(cViolet, cViolet, 0);

      /* largura do total largo vs condensado (o condensar é escala, nunca layout) */
      const tn = el.querySelector('.s09-tn'), tw = el.querySelector('.s09-tw');
      const measure = () => { if (tw.offsetWidth) el.style.setProperty('--s09-k', (tn.offsetWidth / tw.offsetWidth).toFixed(4)); };
      measure();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

      /* ---------------------------------------------------------------- geometria */
      // 年輪 outline: a circle with a gentle organic wobble (a cross-section of a tree), radius per angle
      const RN = 720, RT = new Float32Array(RN);
      for (let k = 0; k < RN; k++) {
        const th = (k / RN) * 2 * Math.PI;
        RT[k] = 1 + 0.014 * Math.sin(3 * th + 0.7) + 0.009 * Math.sin(5 * th + 2.1) + 0.005 * Math.sin(8 * th + 4.0);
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
        // box of the rings (fraction of the frame), keeping the outline's own proportion
        const bx0 = 0.03 * W, bx1 = 0.97 * W, by0 = 0.08 * H, by1 = 0.92 * H;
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
          const cw = 0.60 * (el.clientWidth || W) / W * 100 / 2;                 // meia largura do cartão em % do quadro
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
      const blk = (i) => Math.floor(i / 365) % 2;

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
          for (let b = 0; b < 2; b++) {
            g.fillStyle = COL[b]; g.beginPath();
            for (let i = 0; i < filled; i++) if (blk(i) === b && head - i >= trail && !(isMark(i) && sw === 1)) dot(gxy[2 * i], gxy[2 * i + 1], r * sw);
            g.fill();
          }
          g.fillStyle = WHITE; g.beginPath();
          for (let i = Math.max(0, Math.floor(head - trail)); i < filled; i++) if (head - i < trail) dot(gxy[2 * i], gxy[2 * i + 1], r * lerp(0.43, 1, clamp01((head - i) / trail)));
          g.fill();
          if (sw === 1) {                                    // milestones: gold with a 江戸紫 halo
            g.fillStyle = VIOLET; g.beginPath();
            M.marks.forEach((i) => { if (i < filled && head - i >= trail) dot(gxy[2 * i], gxy[2 * i + 1], 1.67 * r); }); g.fill();
            g.fillStyle = cGold; g.beginPath();
            M.marks.forEach((i) => { if (i < filled && head - i >= trail) dot(gxy[2 * i], gxy[2 * i + 1], 1.27 * r); }); g.fill();
          }
          if (t >= M.tToday && t < T.swell) ping(gxy[2 * (N - 1)], gxy[2 * (N - 1) + 1], r, t - M.tToday);
          return;
        }
        // voo: cada ponto sai na sua hora, gira em volta do centro e vira quadradinho
        const flashK = t >= T.flash ? Math.floor((t - T.flash) / T.flashStep) : -1;
        const fills = [[], [], []];                          // creme, lilás, branco (anel piscando)
        for (let i = 0; i < N; i++) {
          const e = E_FLY(clamp01((t - T.fly - dly[i]) / T.flyDur));
          const k = Math.floor(i / 365);
          let b = k % 2;
          if (flashK >= 0 && k <= flashK && t - (T.flash + k * T.flashStep) < T.flashDur) b = 2;
          fills[b].push(i, e);
        }
        for (let b = 0; b < 3; b++) {
          const list = fills[b]; if (!list.length) continue;
          g.fillStyle = b === 2 ? WHITE : COL[b]; g.beginPath();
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
          g.globalAlpha = pa; g.fillStyle = cSakura; g.beginPath();
          sq(hxy[0], hxy[1], cell / 2, cell * 0.14); g.fill();
          g.fillStyle = cGold; g.beginPath(); sq(hxy[2 * (N - 1)], hxy[2 * (N - 1) + 1], cell / 2, cell * 0.14);
          g.fill(); g.globalAlpha = 1;
          ping(hxy[2 * (N - 1)], hxy[2 * (N - 1) + 1], cell * 0.55, t - land);
        }
      }
      function ping(x, y, r, dt) {
        const ph = (dt % T.ping) / T.ping;
        g.strokeStyle = cGold; g.globalAlpha = 0.9 * (1 - ph); g.lineWidth = Math.max(1, r * 0.32);
        g.beginPath(); g.arc(x, y, r * lerp(1.7, 4.6, ph), 0, TAU); g.stroke(); g.globalAlpha = 1;
      }

      /* ---------------------------------------------------------------- relógio local (para no segurar) */
      const reduced = ctx.reduced;
      let t = reduced ? 1e6 : 0;
      // sound: odometer detent per year, the dots take off, the rings land (soft chime), each card is dealt
      const cues = reduced ? [] : M.cross.map((c) => ({ at: c, s: 'click', o: { gain: 0.55 } }))
        .concat([{ at: 4723, s: 'whoosh', o: { gain: 0.8 } }, { at: T.land, s: 'chime', o: { gain: 0.7 } }, { at: 6440, s: 'deal', o: { gain: 0.8 } }])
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
          if (!L && !layout()) return;
          draw(t);
        });
      }
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
    },
  });
})();
