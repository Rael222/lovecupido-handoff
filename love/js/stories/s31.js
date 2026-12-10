/* Love Cupido · Retrospectiva · tela 31 · "Próximos destinos" (seção, gated, controls 'skip')
   Creme: kicker + título que sobe das máscaras; um quadro de partidas split-flap entra deitado e levanta numa
   mola (perspective + rotateX), as linhas se apagam menos a escolhida, e as plaquinhas viram letra por letra
   (cada plaquinha gira 10-16 vezes, 25 ms por virada, 32,5 ms de atraso entre colunas, linhas a 840 / 1175 /
   1495 ms). Lâmpada vermelha pisca na linha escolhida, os dois pontos do relógio piscam, um letreiro corre na
   base. Abaixo, um bilhete escrito à mão do destino escolhido; quando a linha termina de virar o carimbo
   "Confirmado" desce com tudo. Tocar outra linha: ela acende, re-vira, o bilhete sai (150 ms) e o novo entra
   (285 ms), o carimbo bate de novo (1128 ms depois do toque). "Seguir viagem" segue (como o >>).
   Tempo: t = 0 = início da onda (wave-up). Tudo é CSS por classe + um relógio local em ctx.frame que para na
   pausa e enquanto o dedo segura a tela (hold congela a cena inteira, como na referência). */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (pt-BR, nosso) */
  const COPY = {
    title: 'Próximos destinos',
    kicker: 'Daqui pra frente',
    header: 'Partidas',
    time: '21:30',                                     // a hora em que tudo começou
    ticker: 'Embarque imediato para o resto da vida',
    stamp: 'Confirmado',
    pill: 'Seguir viagem',
    board: 'Quadro de partidas: toque num destino para ver o bilhete',
    nth: (k) => `${k + 1}º destino`,
    rows: [
      { dest: 'MORAR JUNTOS', when: '2027', note: 'Uma chave pra cada um e um sofá que é dos dois.' },
      { dest: 'VER A AURORA BOREAL', when: '2028', note: 'Islândia, de mãos dadas e morrendo de frio.' },
      { dest: 'ADOTAR UM GATINHO', when: 'em breve', note: 'Ele vai se chamar Pastel. Isso não está em discussão.' },
    ],
  };

  /* ------------------------------------------------------------------ timing (reference, ms) */
  const T = {
    rows: [840, 1175, 1495],   // first flip of each row (entrance)
    step: 32.5,                // delay between successive tiles of a row (reading order: number, line 1, line 2)
    flip: 25,                  // ms per flip
    flips: [16, 14, 12, 10],   // flips per tile, by tile index mod 4
    stamp0: 1850,              // entrance: the default destination gets stamped once its row has settled
    reflip: 8,                 // tap -> first re-flip
    swap: 285,                 // tap -> new ticket mounted (old one leaves in 150 ms)
    slam: 1128,                // tap -> stamp starts falling (222 ms)
    slamDur: 222,
  };
  const COLS = 15;
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const SEL0 = 0;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* deterministic pseudo-random (frames replay identically) */
  const rnd = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  /* greedy word wrap into board lines of COLS tiles */
  function wrap(text) {
    const out = []; let cur = '';
    String(text).toUpperCase().split(/\s+/).forEach((w) => {
      if (!cur) cur = w;
      else if ((cur + ' ' + w).length <= COLS) cur += ' ' + w;
      else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    if (out.length > 2) out[1] = (out[1].length < COLS ? out[1] : out[1].slice(0, COLS - 1)) + '…';   // a long client destination
    return out.slice(0, 2).map((l) => l.slice(0, COLS).padEnd(COLS, ' '));
  }
  /* the board's rows: the example keeps its own three; a client's come from d.board (1-3 rows) */
  const GENERIC = [{ dest: 'MAIS UM ANO', when: 'sempre', note: 'E mais outro, e mais outro depois desse.' }];
  function boardRows(d) {
    if (!d || !d.custom) return COPY.rows;
    const rows = ((d.board && d.board.rows) || []).filter((r) => r && String(r.dest || '').trim()).slice(0, 3).map((r) => {
      const when = String(r.when || '').trim();
      return { dest: String(r.dest).trim().toLocaleUpperCase('pt-BR'), when: /\d/.test(when) ? when : when.toLocaleLowerCase('pt-BR'), note: String(r.note || '').trim() };
    });
    return rows.length ? rows : GENERIC;
  }
  /* the clock: the time of day one; without one, the time now in their city */
  function boardTime(d) {
    if (!d || !d.custom) return COPY.time;
    const t = String((d.dayOne && d.dayOne.time) ? (d.board && d.board.time) || d.dayOne.time.replace('h', ':') : '').trim();
    if (/^\d{1,2}:\d{2}$/.test(t)) return t.padStart(5, '0');
    try {
      return new Intl.DateTimeFormat('pt-BR', { timeZone: (d.dayOne && d.dayOne.tz) || undefined, hour: '2-digit', minute: '2-digit', hour12: false }).format((d.n && d.n.now) || new Date());
    } catch (e) { return COPY.time; }
  }
  const tile = (cls, ch) => `<span class="s31-t${cls}" data-c="${esc(ch)}"><b></b></span>`;
  const clockTile = (ch) => `<span class="s31-t s31-t--amber s31-t--clock"><b>${esc(ch)}</b></span>`;

  function rowsHTML(ROWS) {
    return ROWS.map((r, k) => {
      const num = String(k + 1).padStart(2, '0');
      const lines = wrap(r.dest).map((l) => `<span class="s31-line">${Array.from(l).map((ch) => tile('', ch)).join('')}</span>`).join('');
      return `<button class="s31-row${k === SEL0 ? ' is-sel' : ''}" type="button" data-k="${k}" aria-pressed="${k === SEL0}"
          aria-label="${esc(COPY.nth(k))}: ${esc(r.dest.toLowerCase())}, ${esc(r.when)}">
          <span class="s31-num">${tile(' s31-t--amber', num[0])}${tile(' s31-t--amber', num[1])}</span>
          <span class="s31-lines">${lines}</span>
          <span class="s31-lamp${k === SEL0 ? ' is-on' : ''}"></span>
        </button>`;
    }).join('');
  }
  const kickText = (ROWS, k) => (ROWS[k].when ? `${COPY.nth(k)} · ${ROWS[k].when}` : COPY.nth(k));

  LCStories.define('s31', {
    title: COPY.title,
    html(d) {
      const ROWS = boardRows(d), time = boardTime(d);
      const tm = time.split('');
      return `
      <div class="k-scene tone-cream s31">
        <div class="s31-shell">
          <header class="s31-head">
            <p class="k-kicker s31-kick k-up" style="--d:300ms;--k-dy:2.15cqw">${esc(COPY.kicker)}</p>
            <h2 class="k-title s31-title k-words" style="--wd:310ms;--ws:50ms" aria-label="${esc(COPY.title)}">${LCKit.wordsHTML(COPY.title)}</h2>
          </header>
          <div class="s31-stage">
            <div class="s31-board" data-nonav role="group" aria-label="${esc(COPY.board)}">
              <i class="s31-screw s31-screw--tl"></i><i class="s31-screw s31-screw--tr"></i><i class="s31-screw s31-screw--bl"></i><i class="s31-screw s31-screw--br"></i>
              <div class="s31-bhead">
                <span class="s31-btitle">${esc(COPY.header)}</span>
                <span class="s31-clock" aria-label="${esc(time)}">${clockTile(tm[0])}${clockTile(tm[1])}<span class="s31-colon" aria-hidden="true">:</span>${clockTile(tm[3])}${clockTile(tm[4])}</span>
              </div>
              <div class="s31-rows">${rowsHTML(ROWS)}</div>
              <div class="s31-ticker" aria-hidden="true"><div class="s31-tk-mq"><span class="s31-tk-txt">${esc(COPY.ticker)}<i class="s31-dot">·</i></span></div></div>
            </div>
            <div class="s31-slot">
              <div class="s31-ticket" aria-live="polite">
                <p class="s31-tk-kick">${esc(kickText(ROWS, SEL0))}</p>
                <p class="s31-tk-note">${esc(ROWS[SEL0].note)}</p>
                <span class="s31-stamp" aria-hidden="true">${esc(COPY.stamp)}</span>
              </div>
            </div>
          </div>
          <button class="k-pill k-pill--inline s31-pill k-up" style="--d:1400ms;--k-dy:2.56cqw" type="button">${esc(COPY.pill)}</button>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      const K = LCKit.init(ctx, el);
      const R = !!ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const rows = Array.from(el.querySelectorAll('.s31-row'));
      const ticket = $('.s31-ticket'), stamp = $('.s31-stamp'), kick = $('.s31-tk-kick'), note = $('.s31-tk-note');
      const ROWS = boardRows(ctx.d);
      const fill = (k) => { kick.textContent = kickText(ROWS, k); note.textContent = ROWS[k].note; };
      let sel = SEL0, swapId = null, slamId = null, soundId = null;

      /* local clock: ctx.frame stops on pause; this one also stops while the screen is held */
      let lt = 0;
      const queue = [];
      const after = (fn, ms) => { const o = { at: lt + ms, fn }; queue.push(o); return o; };
      const cancel = (o) => { const i = queue.indexOf(o); if (i >= 0) queue.splice(i, 1); };
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));

      /* tiles per row in reading order (number, line 1, line 2) */
      const rowTiles = rows.map((row, k) => Array.from(row.querySelectorAll('.s31-t')).map((t, i) => ({
        el: t, b: t.firstElementChild, final: t.dataset.c === ' ' ? '' : t.dataset.c, i, k, n: 0, start: 0, shown: -1, on: false, alt: false,
      })));
      const active = new Set();

      function schedule(k, t0, phase) {
        rowTiles[k].forEach((tl) => {
          tl.start = t0 + tl.i * T.step; tl.n = T.flips[(tl.i + phase) % 4]; tl.shown = 0; tl.on = true; tl.salt = (tl.salt || 0) + 97;
          active.add(tl);
        });
      }
      function settle(k) { rowTiles[k].forEach((tl) => { tl.b.textContent = tl.final; tl.on = false; active.delete(tl); }); }

      ctx.frame((dt) => {
        if (ctx.holding) return;
        lt += dt;
        const t = lt;
        for (let i = 0; i < queue.length; i++) if (queue[i].at <= t) { const o = queue.splice(i--, 1)[0]; o.fn(); }
        if (!active.size) return;
        active.forEach((tl) => {
          if (t < tl.start) return;
          const n = Math.min(tl.n, Math.floor((t - tl.start) / T.flip) + 1);
          if (n === tl.shown) return;
          tl.shown = n;
          let ch;
          if (n >= tl.n) { ch = tl.final; tl.on = false; active.delete(tl); }
          else ch = CHARS[Math.floor(rnd(tl.k * 64 + tl.i + tl.salt, n) * CHARS.length)];
          tl.b.textContent = ch;
          tl.alt = !tl.alt;
          tl.b.className = tl.alt ? 'f1' : 'f2';
        });
      });

      /* marquee along the bottom edge of the board (16 s per loop on the reference) */
      K.marquee($('.s31-tk-mq'), { dir: 'left', speed: 6.74 });

      if (R) { rows.forEach((r, k) => settle(k)); }
      else T.rows.slice(0, rows.length).forEach((t0, k) => { schedule(k, t0, 0); after(() => ctx.sfx('flap', { gain: 0.8 }), t0); });   // each row clatters in

      /* restart a class-driven animation */
      const play = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

      function choose(k) {
        if (k === sel) return;
        const prev = sel; sel = k;
        el.querySelector('.s31-rows').classList.add('is-live');
        rows.forEach((r, j) => {
          r.classList.toggle('is-sel', j === k);
          r.setAttribute('aria-pressed', String(j === k));
          r.querySelector('.s31-lamp').classList.toggle('is-on', j === k);
          r.classList.remove('do-dim', 'do-lit');
        });
        play(rows[prev], 'do-dim'); play(rows[k], 'do-lit');
        ctx.sfx('tap');
        if (!R) ctx.sfx('flap', { gain: 0.9, at: 0.01 });                  // the row re-flips
        if (R) { settle(k); fill(k); stamp.className = 's31-stamp is-shown'; return; }
        schedule(k, lt + T.reflip, 3);
        cancel(swapId); cancel(slamId); cancel(soundId);
        ticket.classList.remove('is-new'); play(ticket, 'is-out');
        swapId = after(() => {
          fill(k);
          ticket.classList.remove('is-out'); play(ticket, 'is-new');
          stamp.className = 's31-stamp is-armed';
        }, T.swap);
        slamId = after(() => { stamp.className = 's31-stamp'; play(stamp, 'is-slam'); }, T.slam);
        soundId = after(() => ctx.sfx('stamp'), T.slam + T.slamDur);
      }
      rows.forEach((r, k) => r.addEventListener('click', () => { if (!ctx.paused) choose(k); }));

      /* entrance stamp: thud when it lands */
      if (!R) soundId = after(() => ctx.sfx('stamp'), T.stamp0 + T.slamDur);

      $('.s31-pill').addEventListener('click', () => { if (!ctx.paused) ctx.done(); });
    },
  });
})();
