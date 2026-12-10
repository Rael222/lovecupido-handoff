/* Love Cupido · stories · s08 "A estação do dia 1"
   A maré sobe sobre o achado da praia (um coração de vidro do mar) e, ao voltar, desenrola o tempo:
   a data recua um ano inteiro de semana em semana (o dia da semana nunca muda), o cursor dá uma volta
   completa pelas quatro estações e trava na estação do dia 1. As palavras-fantasma só existem na areia
   que a água descobre; a areia molhada seca devagar. Depois: anel dourado, título letra a letra.
   Relógio local: pausa no hold e na pausa (o CSS da cena pausa junto, classe .is-held). */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (pt-BR, nossa) */
  const COPY = {
    kicker: 'A estação do primeiro oi',
    head: (pos) => pos === 'end' ? 'Era fim de' : pos === 'start' ? 'Era começo de' : 'Naquele dia, era',
    factsA: (day, name) => `${day}º dia ${name === 'Primavera' ? 'da' : 'do'} ${name.toLowerCase()}`,
    factsB: (left, next, city) => left <= 15 ? ` · faltavam ${left} pro ${next === 'Primavera' ? 'a primavera' : next.toLowerCase()}` : ` · em ${city}`,
    since: (n) => !n ? 'A primeira troca de estação de vocês ainda vem aí.' : n === 1 ? 'De lá pra cá, 1 estação passou. Vocês ficaram.' : `De lá pra cá, ${n} estações passaram. Vocês ficaram.`,
    aria: 'Um coração de vidro do mar na areia',
  };
  const NAMES = ['Verão', 'Outono', 'Inverno', 'Primavera'];

  /* ------------------------------------------------------------------ timeline (ms) */
  const T = {
    tick0: 740, tickDur: 1725,          // ticker: 52 semanas, bezier(.65,0,.4,1)
    riseEnd: 800,                        // maré sobe 100 % -> 23.7 % H (bezier(.25,.46,.45,.94), 10..810)
    drainDur: 1600,                      // e desce 23.7 % -> 103 % H (bezier(.4,0,.6,1), 800..2400)
    ghostIn: 860,
    lock: 2562,
  };
  const HW = 23.7;                       // marca da maré cheia (% H)
  const DAY = 864e5;

  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = X(t) - x, s = dX(t); if (Math.abs(e) < 1e-6 || Math.abs(s) < 1e-6) break; t -= e / s; }
      if (Math.abs(X(t) - x) > 1e-5) { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } }
      return Y(t);
    };
  }
  const E_RISE = bezier(0.25, 0.46, 0.45, 0.94), E_DRAIN = bezier(0.4, 0, 0.6, 1), E_TICK = bezier(0.65, 0, 0.4, 1);
  const crestPct = (t) => t < T.riseEnd ? 100 - (100 - HW) * E_RISE((t - 10) / (T.riseEnd - 10)) : HW + (103.2 - HW) * E_DRAIN((t - T.riseEnd) / T.drainDur);

  /* ------------------------------------------------------------------ estações: d.n.dayOne.season (js/gift/derive.js:
     equinócios/solstícios reais e o hemisfério da cidade — Lisboa no outono, Salvador na primavera, no mesmo dia).
     A ordem Verão → Outono → Inverno → Primavera vale nos dois hemisférios; só a data de cada uma muda. */
  const idxOf = (name) => Math.max(0, NAMES.indexOf(name));
  function seasonOf(x) {
    const from = +new Date(x.from), to = +new Date(x.to);
    const len = to > from ? Math.round((to - from) / DAY) : 91;
    const day = Math.max(1, x.day || 1);
    return { i: idxOf(x.name), day, frac: Math.min(0.999, (day - 0.5) / len), len };
  }
  // estação num instante qualquer da rolagem (o cursor dá a volta do ano): mesmo motor do d.n, na latitude do dia 1
  function seasonAtFactory(d, s0) {
    const G = window.LCGiftDerive, lat = d.dayOne && d.dayOne.lat, t0 = d.startInstant instanceof Date ? +d.startInstant : +d.start;
    return (off) => {
      if (G && G.season && typeof lat === 'number') {
        const x = G.season(new Date(t0 + off * DAY), lat), from = +x.from, to = +x.to;
        return { i: idxOf(x.name), frac: Math.min(0.999, Math.max(0, (t0 + off * DAY - from) / (to - from))) };
      }
      const pos = (s0.i + s0.frac + 4 * off / 365.2422) % 4;       // sem o motor: volta média do ano
      return { i: Math.floor(pos), frac: pos - Math.floor(pos) };
    };
  }

  /* ------------------------------------------------------------------ ícones das estações (SVG nosso) */
  const ICON = [
    // verão: sol
    '<svg viewBox="0 0 40 40" aria-hidden="true"><g style="stroke:var(--ink);stroke-width:1.6;stroke-linecap:round">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="20" y1="4.5" x2="20" y2="9" transform="rotate(${a} 20 20)"/>`).join('') +
      '</g><circle cx="20" cy="20" r="7.6" style="fill:var(--c-gold);stroke:var(--ink);stroke-width:1.6"/><circle cx="17.4" cy="17.6" r="2.2" style="fill:var(--c-cream);opacity:.7"/></svg>',
    // outono: folha de castanhola virando ferrugem
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4.5c7.5 4.4 10.6 11.2 9.2 18.4-1.1 5.7-4.8 9.4-9.2 10.6-4.4-1.2-8.1-4.9-9.2-10.6C9.4 15.7 12.5 8.9 20 4.5z" style="fill:var(--c-burgundy);stroke:var(--ink);stroke-width:1.6;stroke-linejoin:round"/>' +
      '<path d="M20 9v27M20 17l-4.6-3.4M20 17l4.6-3.4M20 23.5l-5.6-3.8M20 23.5l5.6-3.8" style="fill:none;stroke:var(--c-gold);stroke-width:1.3;stroke-linecap:round"/></svg>',
    // inverno: xícara fumegando (Salvador não tem neve)
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 12.5c-1.8-2 1.6-3.6 0-5.8M20.5 12.5c-1.8-2 1.6-3.6 0-5.8" style="fill:none;stroke:var(--ink);stroke-width:1.5;stroke-linecap:round"/>' +
      '<path d="M9 16h18v8.5c0 4.6-3.7 8.3-8.3 8.3h-1.4C12.7 32.8 9 29.1 9 24.5z" style="fill:var(--c-cream);stroke:var(--ink);stroke-width:1.6;stroke-linejoin:round"/>' +
      '<path d="M27 18.6h1.6a3.6 3.6 0 0 1 0 7.2H26.6" style="fill:none;stroke:var(--ink);stroke-width:1.6"/><path d="M9.6 20.4h16.8" style="stroke:var(--c-burgundy);stroke-width:2.2"/></svg>',
    // primavera: flor de ipê-amarelo
    '<svg viewBox="0 0 40 40" aria-hidden="true"><g style="fill:var(--c-yellow);stroke:var(--ink);stroke-width:1.5;stroke-linejoin:round">' +
      [0, 72, 144, 216, 288].map((a) => `<path d="M20 20c-4.6-3-5.4-9.6-.2-12.6 5.2 3 4.8 9.6.2 12.6z" transform="rotate(${a} 20 20)"/>`).join('') +
      '</g><circle cx="20" cy="20" r="2.6" style="fill:var(--c-orange);stroke:var(--ink);stroke-width:1.3"/></svg>',
  ];

  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;
  const IMG = ROOT + 'assets/stories/s08-seaglass.webp';
  (new Image()).src = IMG;                 // pré-carrega

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function info(d) {
    const sn = (d.n && d.n.dayOne && d.n.dayOne.season) || { name: 'Verão', day: 1 };
    const s = seasonOf(sn);
    const left = s.len - s.day + 1;   // dias até a próxima estação (contando o dia 1)
    const pos = left <= 15 ? 'end' : s.day <= 15 ? 'start' : 'mid';
    const since = Math.max(0, Math.floor(+((d.n && d.n.seasons) || 0)));
    return { s, left, pos, word: NAMES[s.i].toUpperCase(), next: NAMES[(s.i + 1) % 4], since, at: seasonAtFactory(d, s) };
  }

  LCStories.define('s08', {
    title: 'A estação do dia 1',
    duration: 7600,
    bg: '#F47A60', ink: '#2A0C04', tone: 'dark',
    kitTone: 'coral',

    html(d) {
      const I = info(d);
      const city = (d.couple && d.couple.city) || 'Salvador';
      const from = new Date(d.start.getTime() + 364 * DAY);
      const rowText = (I.word + ' ').repeat(6);
      const rows = [];
      for (let k = 0; k < 5; k++) rows.push(`<div class="st08-row${k % 2 ? ' is-rev' : ''}" style="--o:${[-32, -128, -224, -60, -156][k] / 26 * 1}em"><div class="st08-rt"><span>${rowText}</span><span>${rowText}</span></div></div>`);
      const slots = NAMES.map((n, i) => `<div class="st08-slot${i === I.s.i ? ' is-day' : ''}" style="--i:${i}"><i class="st08-ic">${ICON[i]}</i><b class="st08-nm${i === 0 ? ' is-on' : ''}">${n}</b></div>`).join('');
      const tracks = [0, 1, 2].map((i) => `<s class="st08-tr" style="--i:${i}"></s>`).join('');
      const wd = d.fmt.weekday(d.start).split('-')[0];
      return `
      <div class="st08-in">
        <div class="st08-ghost" aria-hidden="true">${rows.join('')}</div>
        <div class="st08-tilt">
          <div class="st08-obj">
            <img class="st08-heart" src="${IMG}" alt="${esc(COPY.aria)}" decoding="async" draggable="false">
            <span class="st08-glint" aria-hidden="true"></span>
          </div>
          <canvas class="st08-water" aria-hidden="true"></canvas>
        </div>
        <p class="k-kicker st08-k k-up">${esc(COPY.kicker)}</p>
        <div class="st08-info">
          <p class="k-kicker k-kicker--over st08-head k-up">${esc(COPY.head(I.pos))}</p>
          <h2 class="k-title st08-title k-chars" aria-label="${esc(NAMES[I.s.i])}">${LCKit.wordsHTML(I.word, { chars: true })}</h2>
          <p class="st08-facts k-up"><b>${esc(COPY.factsA(I.s.day, NAMES[I.s.i]))}</b><span>${esc(COPY.factsB(I.left, I.next, city))}</span></p>
          <p class="st08-date k-up" data-wd="${esc(wd)}">${esc(wd + ', ' + d.fmt.long(from))}</p>
          <p class="st08-since k-up">${esc(COPY.since(I.since))}</p>
          <div class="st08-strip" aria-hidden="true" style="--a:${I.s.i}">
            ${tracks}${slots}
            <div class="st08-lane"><span class="st08-car"></span><span class="st08-car"></span></div>
            <span class="st08-ring"></span>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, I = info(d), reduced = !!ctx.reduced, start = d.start;
      const cv = el.querySelector('.st08-water'), g = cv.getContext('2d');
      const ghost = el.querySelector('.st08-ghost');
      const tilt = el.querySelector('.st08-tilt');
      const dateEl = el.querySelector('.st08-date'), wd = dateEl.getAttribute('data-wd');
      const cars = el.querySelectorAll('.st08-car');
      const names = el.querySelectorAll('.st08-nm');
      const rowsEl = el.querySelectorAll('.st08-rt');
      const stage = ctx.stage || el;

      // ---- layout, read once (and on resize)
      let SW = 390, SH = 844, offX = 0, offY = 0, dpr = 1, gTop = 0, gBot = 0, laneW = 0, heart = null;
      const bubbles = [];
      for (let i = 0; i < 20; i++) bubbles.push({ x: Math.random(), dy: Math.random(), r: 0.25 + Math.random() * 0.42, a: 0.55 + Math.random() * 0.35, ph: Math.random() * 6.28 });
      function measure() {
        const sr = stage.getBoundingClientRect(); SW = sr.width || 390; SH = sr.height || 844;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        offX = (cv.offsetWidth - SW) / 2; offY = (cv.offsetHeight - SH) / 2;
        const w = Math.round(cv.offsetWidth * dpr), h = Math.round(cv.offsetHeight * dpr);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gTop = ghost.offsetTop; gBot = gTop + ghost.offsetHeight;
        const ob = el.querySelector('.st08-obj');
        heart = { x: ob.offsetLeft + ob.offsetWidth / 2 - offX, top: ob.offsetTop - offY, h: ob.offsetHeight, w: ob.offsetWidth };
        const lane = el.querySelector('.st08-lane'); laneW = lane ? lane.offsetWidth : 0;
        rowsEl.forEach((rt) => {
          const half = rt.firstElementChild ? rt.firstElementChild.offsetWidth : 0;
          if (half && SW) rt.style.setProperty('--dur', (half / (0.063 * SW)).toFixed(2) + 's');
        });
      }

      // ---- water (canvas 2D, drawn in stage px; canvas is oversized for the tilt)
      const cq = (n) => SW * n / 100, ch = (n) => SH * n / 100;
      function waveY(x, base, t, amp) {
        const ph = t * 0.0006 * 1.0;
        return base + amp * Math.sin(2 * Math.PI * x / cq(52) + ph) + amp * 0.45 * Math.sin(2 * Math.PI * x / cq(23) - ph * 1.7 + 1.3);
      }
      function bump(x, crest) {
        // water climbs the object while the crest crosses it
        if (!heart) return 0;
        const a = heart.top + heart.h * 0.15, b = heart.top + heart.h * 1.02;
        if (crest < a - ch(3) || crest > b + ch(3)) return 0;
        const s = Math.min(1, Math.max(0, Math.min((crest - (a - ch(3))) / ch(4), ((b + ch(3)) - crest) / ch(4))));
        const k = (x - heart.x) / (heart.w * 0.42);
        return -ch(2.4) * s * Math.exp(-k * k);
      }
      function wetAlpha(t) { return t < 2300 ? 0.09 : Math.max(0.025, 0.08 - 0.055 * (t - 2300) / 4700); }
      function draw(t) {
        g.setTransform(dpr, 0, 0, dpr, offX * dpr, offY * dpr);
        g.clearRect(-offX, -offY, cv.width / dpr, cv.height / dpr);
        if (reduced) return;
        const crest = ch(crestPct(t)), hw = ch(HW);
        const x0 = -offX, x1 = SW + offX, stepX = Math.max(4, SW / 48);
        const amp = cq(1.2);
        const path = (base, a, extra) => { g.moveTo(x0, waveY(x0, base, t, a) + extra(x0)); for (let x = x0 + stepX; x <= x1 + stepX; x += stepX) g.lineTo(x, waveY(x, base, t, a) + extra(x)); };
        const none = () => 0, bmp = (x) => bump(x, crest);
        // wet sand: between the high-water mark and the receding crest
        if (t > T.riseEnd) {
          const a = wetAlpha(t);
          const gr = g.createLinearGradient(0, hw, 0, Math.max(hw + 1, crest));
          gr.addColorStop(0, `rgba(75,18,6,${(a * 0.7).toFixed(3)})`); gr.addColorStop(1, `rgba(75,18,6,${(a * 1.25).toFixed(3)})`);
          g.fillStyle = gr; g.beginPath(); path(hw, amp * 0.6, none); g.lineTo(x1 + stepX, Math.min(crest, SH + offY)); g.lineTo(x0, Math.min(crest, SH + offY)); g.closePath(); g.fill();
          // high-water line
          const la = Math.min(1, (t - T.riseEnd) / 300) * 0.26;
          g.strokeStyle = `rgba(255,246,234,${la.toFixed(3)})`; g.lineWidth = cq(0.3); g.beginPath(); path(hw + cq(0.2), amp * 0.6, none); g.stroke();
        }
        if (crest >= SH + offY + cq(3)) return;
        // water body
        const gb = g.createLinearGradient(0, crest, 0, SH + offY);
        gb.addColorStop(0, 'rgba(214,146,132,.42)'); gb.addColorStop(0.3, 'rgba(205,135,120,.38)'); gb.addColorStop(1, 'rgba(200,128,112,.32)');
        g.fillStyle = gb; g.beginPath(); path(crest, amp, bmp); g.lineTo(x1 + stepX, SH + offY); g.lineTo(x0, SH + offY); g.closePath(); g.fill();
        // ripple lines
        g.lineWidth = cq(0.25); g.strokeStyle = 'rgba(255,246,234,.24)';
        for (let k = 1; k <= 6; k++) { const yb = crest + ch(7) * k; if (yb > SH + offY) break; g.beginPath(); path(yb, amp * 0.5, none); g.stroke(); }
        // bubbles riding under the crest
        for (const b of bubbles) {
          const bx = x0 + b.x * (x1 - x0), by = waveY(bx, crest, t, amp) + bump(bx, crest) + cq(2.2) + b.dy * ch(7) + Math.sin(t * 0.004 + b.ph) * cq(0.3);
          g.fillStyle = `rgba(255,255,255,${(b.a * (1 - b.dy * 0.5)).toFixed(3)})`;
          g.beginPath(); g.arc(bx, by, cq(b.r), 0, 6.283); g.fill();
        }
        // foam: thick crest band + a thinner line under it
        g.fillStyle = 'rgba(255,255,255,.97)';
        g.beginPath(); path(crest, amp, bmp);
        for (let x = x1 + stepX; x >= x0; x -= stepX) g.lineTo(x, waveY(x, crest, t, amp) + bmp(x) + cq(1.25) + cq(0.6) * Math.sin(x / cq(9) + t * 0.002));
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = cq(0.6);
        g.beginPath(); path(crest + cq(3.4), amp * 0.8, (x) => bmp(x) * 0.8); g.stroke();
      }

      // ---- ticker + caret + ghost clip
      let lt = 0, lastShown = null, lastAct = -1, locked = false, lastDraw = -1e9, lastTk = -1e9;
      const slotL = 12.3, slotW = 18.85;   // cqw (centres 21.7 / 40.5 / 59.4 / 78.2)
      function placeCaret(off) {
        const s = I.at(Math.max(0, off));
        const xc = (s.i + s.frac) * slotW;                 // cqw from lane left (= slot 0 left)
        const px = (xc - 0.0) * SW / 100;
        const L = 4 * slotW * SW / 100;
        cars[0].style.transform = `translate3d(${px.toFixed(2)}px,0,0)`;
        cars[1].style.transform = `translate3d(${(px < L / 2 ? px + L : px - L).toFixed(2)}px,0,0)`;
        if (s.i !== lastAct) { names.forEach((n, i) => n.classList.toggle('is-on', i === s.i)); lastAct = s.i; }
      }
      function step(t) {
        const p = reduced ? 1 : E_TICK((t - T.tick0) / T.tickDur);
        const cont = 364 * (1 - p);
        const shown = 7 * Math.ceil(52 * (1 - p) - 1e-9);
        if (shown !== lastShown && lastShown !== null && !reduced && t - lastTk > 45) { lastTk = t; ctx.sfx('tick', { gain: 0.32 }); }   // a soft tick per week
        if (shown !== lastShown) { lastShown = shown; dateEl.textContent = wd + ', ' + d.fmt.long(new Date(start.getTime() + shown * DAY)); }
        placeCaret(cont);
        // ghost words live only on the sand the water uncovers
        if (reduced) ghost.style.clipPath = 'none';
        else if (t < T.ghostIn) ghost.style.clipPath = 'inset(0 0 100% 0)';
        else {
          const crest = ch(crestPct(t));
          const cut = Math.max(0, Math.min(gBot - gTop, gBot - crest));
          ghost.style.clipPath = `inset(0 0 ${cut.toFixed(1)}px 0)`;
        }
        // water: every frame while the tide moves, ~12 fps while the sand dries
        const moving = t < 2450;
        if (moving || t - lastDraw > 80 || reduced) { if (t < 7600 || lastDraw < 0) { draw(t); lastDraw = t; } }
        if (!locked && t >= (reduced ? 0 : T.lock)) { locked = true; if (!reduced) ctx.sfx('chime', { gain: 0.8 }); }
      }

      // ---- tilt: pointer (window) or device orientation, smoothed (tau 250 ms); keeps going during hold
      let ry = 0, rx = 0, try_ = 0, trx = 0;
      const onMove = (e) => {
        const w = window.innerWidth || SW, h = window.innerHeight || SH;
        try_ = (0.5 - e.clientX / w) * 7.4; trx = (0.5 - e.clientY / h) * 7.4;
      };
      const onTilt = (e) => {
        if (e.gamma == null || e.beta == null) return;
        try_ = -Math.max(-1, Math.min(1, e.gamma / 30)) * 3.7;
        trx = -Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 3.4;
      };
      const onResize = () => { measure(); draw(lt); };
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('deviceorientation', onTilt, { passive: true });
      window.addEventListener('resize', onResize);
      ctx.on('leave', () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('deviceorientation', onTilt);
        window.removeEventListener('resize', onResize);
      });
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));

      measure();
      step(0);
      ctx.frame((dt) => {
        if (!ctx.holding) { lt += dt; step(lt); }
        if (reduced) return;
        const k = 1 - Math.exp(-dt / 250);
        ry += (try_ - ry) * k; rx += (trx - rx) * k;
        if (Math.abs(ry) + Math.abs(rx) > 0.002) {
          tilt.style.transform = `perspective(230cqw) translate3d(${(-ry * 0.64).toFixed(3)}cqw,${(rx * 0.64).toFixed(3)}cqw,0) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        }
      });
    },
  });
})();
