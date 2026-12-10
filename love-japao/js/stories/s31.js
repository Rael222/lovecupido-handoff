/* Love Cupido · Retrospectiva · tela 31 · "これからの行き先" (seção, gated, controls 'skip')
   和 · edição japonesa: o quadro de partidas vira um 発車標 de estação japonesa (o velho パタパタ,反転フラップ式):
   linha "ふたり線" partindo de 下北沢 (onde tudo começou), colunas 発車 / 行先 / 番線 / 備考, plaquinhas que viram
   por um pequeno conjunto de kana/kanji (dígitos para os números), letreiro de LED que corre na base
   ("黄色い線の内側で…"). Abaixo, um 乗車券 (bilhete de trem) com o bilhete escrito à mão do destino escolhido;
   quando a linha termina de virar, o carimbo vermelho 約束 desce. Tocar outra linha: ela acende, re-vira, o bilhete
   sai e o novo entra, o carimbo bate de novo. 「旅をつづける」 segue (como o >>).
   Tempo: t = 0 = início da onda (wave-up). Tudo é CSS por classe + um relógio local em ctx.frame que para na
   pausa e enquanto o dedo segura a tela (hold congela a cena inteira). */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    title: 'これからの\n行き先',
    kicker: 'ここから先へ',
    line: 'ふたり線',
    from: '下北沢',
    fromSuffix: '発',
    code: 'YH',
    time: '21:30',                                     // a hora em que tudo começou
    cols: ['発車', '行先', '番線', '備考'],
    ticker: 'まもなく、ふたりの未来行きが発車いたします　黄色い線の内側で、手をつないでお待ちください',
    ticketKind: '乗車券',
    valid: '有効期限　なし',
    stamp: ['約', '束'],
    pill: '旅をつづける',
    board: '発車標：行き先をタップすると、きっぷが見られます',
    nth: (k) => `${k + 1}番目の行き先`,
    status: { '搭乗中': '準備中' },                    // trem, não avião
    rows: [
      { dest: 'いっしょに暮らす', when: '2027', gate: 'A1', status: '決定', note: '小さくて、ちょっと散らかってて、ふたりの写真だらけの部屋。' },
      { dest: 'オーロラを見る', when: '2028', gate: 'B3', status: '準備中', note: 'アイスランドで、手をつないで、凍えながら。' },
      { dest: '猫をむかえる', when: 'まもなく', gate: 'C2', status: '定刻', note: '名前は「おもち」。これは決定事項です。' },
    ],
  };

  /* ------------------------------------------------------------------ timing (ms) */
  const T = {
    rows: [840, 1175, 1495],   // first flip of each row (entrance)
    step: 46,                  // delay between successive tiles of a row (reading order: time, destination, platform)
    flip: 42,                  // ms per flip (パタパタ: a little slower than the Latin board, kanji need a beat to read)
    flips: [11, 9, 10, 8],     // flips per tile, by tile index mod 4
    stamp0: 2050,              // entrance: the default destination gets stamped once its row has settled
    reflip: 8,                 // tap -> first re-flip
    swap: 285,                 // tap -> new ticket mounted (old one leaves in 150 ms)
    slam: 1128,                // tap -> stamp starts falling (222 ms)
    slamDur: 222,
  };
  const DEST = 8, WHEN = 4;
  /* the flap drum: a small, calm set of kana and station kanji (digits for numeric tiles) */
  const KANA = 'あかさたなはまやらわいきしちにひみりうくすつぬふむゆるえけせてねへめれおこそとのほもよろを東西南北京都駅線発着行急快';
  const DIGITS = '0123456789';
  const SEL0 = 0;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* deterministic pseudo-random (frames replay identically) */
  const rnd = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const wrapJa = (s) => LCKit.phrases(String(s)).map(esc).join('<wbr>');
  const cells = (s, n) => { const a = Array.from(String(s)).slice(0, n); while (a.length < n) a.push(' '); return a; };

  /* rows: the couple's data when present (d.board), copy as fallback; status re-worded for a train.
     A buyer's gift shows only the plans they wrote (1–3 rows; one generic row if none). */
  const GENERIC = [{ dest: 'もう一年', when: 'ずっと', gate: 'A1', status: '定刻', note: 'そのつぎも、またそのつぎも。' }];
  function rowsOf(d) {
    let src = (d && d.board && Array.isArray(d.board.rows) && d.board.rows.length) ? d.board.rows : COPY.rows;
    if (d && d.custom) { src = src.filter((r) => r && String(r.dest || '').trim()); if (!src.length) src = GENERIC; }
    return src.slice(0, 3).map((r, k) => ({
      dest: String(r.dest || (COPY.rows[k] || GENERIC[0]).dest).trim(), when: String(r.when || '').trim(), note: r.note || '',
      track: String(r.gate || k + 1).replace(/\D/g, '').slice(-1) || String(k + 1),
      status: COPY.status[r.status] || r.status || '',
    }));
  }

  const tile = (cls, ch) => `<span class="s31-t${cls}" data-c="${esc(ch)}"><b></b></span>`;
  const clockTile = (ch) => `<span class="s31-t s31-t--clock"><b>${esc(ch)}</b></span>`;

  function rowsHTML(rows) {
    return rows.map((r, k) => {
      const when = cells(r.when, WHEN).map((ch) => tile(' s31-t--when', ch)).join('');
      const dest = cells(Array.from(r.dest).length > DEST ? Array.from(r.dest).slice(0, DEST - 1).join('') + '…' : r.dest, DEST).map((ch) => tile('', ch)).join('');   // a long buyer destination
      return `<button class="s31-row wa-tap${k === SEL0 ? ' is-sel' : ''}" type="button" data-k="${k}" aria-pressed="${k === SEL0}"
          aria-label="${esc(COPY.nth(k))}：${esc(r.dest)}、${esc(r.when)}、${esc(r.track)}番線、${esc(r.status)}">
          <span class="s31-when">${when}</span>
          <span class="s31-dest">${dest}</span>
          <span class="s31-track">${tile(' s31-t--track', r.track)}</span>
          <span class="s31-note s31-note--${k}">${esc(r.status)}</span>
        </button>`;
    }).join('');
  }
  /* the station they leave from, the line code, the clock and the ticket number: the couple's own on a buyer's gift */
  function boardOf(d) {
    if (!d || !d.custom) return { from: COPY.from, code: COPY.code, time: COPY.time, no: '230314' };
    const place = String((d.dayOne && d.dayOne.place) || '');
    const spot = place.split('・').pop().trim() || (d.couple && d.couple.city) || '';
    const from = Array.from(spot).length > 6 ? String((d.couple && d.couple.city) || spot) : spot;
    const code = ((d.couple && d.couple.initials) || []).join('').slice(0, 2) || COPY.code;
    let time = '';
    const m = /(\d{1,2})時(\d{2})分/.exec((d.dayOne && d.dayOne.time) || '');
    if (m) time = `${m[1].padStart(2, '0')}:${m[2]}`;
    else {
      try {
        time = new Intl.DateTimeFormat('en-GB', { timeZone: (d.dayOne && d.dayOne.tzName) || undefined, hour: '2-digit', minute: '2-digit', hour12: false }).format((d.n && d.n.now) || new Date());
      } catch (e) { time = COPY.time; }
    }
    if (!/^\d\d:\d\d$/.test(time)) time = COPY.time;
    const st = d.start instanceof Date ? d.start : new Date();
    const no = `${String(st.getFullYear()).slice(2)}${String(st.getMonth() + 1).padStart(2, '0')}${String(st.getDate()).padStart(2, '0')}`;
    return { from: Array.from(from).slice(0, 8).join(''), code, time, no };
  }
  const routeText = (r, B) => `${(B || COPY).from} → ${r.dest}`;
  const kickText = (k, r) => (r.when ? `${COPY.nth(k)} · ${r.when}` : COPY.nth(k));

  LCStories.define('s31', {
    title: COPY.title.replace('\n', ''),
    html(d) {
      const rows = rowsOf(d), B = boardOf(d);
      const r0 = rows[SEL0];
      const tm = B.time.split('');
      return `
      <div class="k-scene tone-cream s31">
        <i class="wa-washi"></i>
        <div class="s31-shell">
          <header class="s31-head">
            <p class="k-kicker s31-kick k-up" style="--d:300ms;--k-dy:2.15cqw">${esc(COPY.kicker)}</p>
            <h2 class="k-title s31-title k-words" style="--wd:310ms;--ws:60ms" aria-label="${esc(COPY.title.replace('\n', ''))}">${LCKit.wordsHTML(COPY.title)}</h2>
          </header>
          <div class="s31-stage">
            <div class="s31-board" data-nonav role="group" aria-label="${esc(COPY.board)}">
              <div class="s31-bhead">
                <span class="s31-line"><span class="s31-code" aria-hidden="true">${esc(B.code)}</span><span class="s31-lname">${esc(COPY.line)}</span><span class="s31-from">${esc(B.from)}<small>${esc(COPY.fromSuffix)}</small></span></span>
                <span class="s31-clock" aria-label="${esc(B.time)}">${clockTile(tm[0])}${clockTile(tm[1])}<span class="s31-colon" aria-hidden="true">:</span>${clockTile(tm[3])}${clockTile(tm[4])}</span>
              </div>
              <div class="s31-cols" aria-hidden="true">${COPY.cols.map((c, i) => `<span class="s31-col s31-col--${i}">${esc(c)}</span>`).join('')}</div>
              <div class="s31-rows">${rowsHTML(rows)}</div>
              <div class="s31-ticker" aria-hidden="true"><i class="s31-ledglow wa-glow" style="--t:3.2s"></i><div class="s31-tk-mq"><span class="s31-tk-txt">${esc(COPY.ticker)}<i class="s31-dot">◆</i></span></div></div>
            </div>
            <div class="s31-slot">
              <div class="s31-ticket" aria-live="polite">
                <i class="s31-tk-pat" aria-hidden="true"></i>
                <p class="s31-tk-top"><span class="s31-tk-kind">${esc(COPY.ticketKind)}</span><span class="s31-tk-kick">${esc(kickText(SEL0, r0))}</span></p>
                <p class="s31-tk-route">${esc(routeText(r0, B))}</p>
                <p class="s31-tk-note">${wrapJa(r0.note)}</p>
                <p class="s31-tk-foot" aria-hidden="true"><span>${esc(COPY.valid)}</span><span>No. ${esc(B.no)}</span></p>
                <span class="s31-stamp" aria-hidden="true">${LCKit.hanko(COPY.stamp, { size: 'calc(15 * var(--k-fs))', round: true, rot: 0 })}</span>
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
      const data = rowsOf(ctx.d), B = boardOf(ctx.d);
      const rows = Array.from(el.querySelectorAll('.s31-row'));
      const ticket = $('.s31-ticket'), stamp = $('.s31-stamp'), kick = $('.s31-tk-kick'), route = $('.s31-tk-route'), note = $('.s31-tk-note');
      const fill = (k) => { kick.textContent = kickText(k, data[k]); route.textContent = routeText(data[k], B); note.innerHTML = wrapJa(data[k].note); };
      let sel = SEL0, swapId = null, slamId = null, soundId = null;

      /* local clock: ctx.frame stops on pause; this one also stops while the screen is held */
      let lt = 0;
      const queue = [];
      const after = (fn, ms) => { const o = { at: lt + ms, fn }; queue.push(o); return o; };
      const cancel = (o) => { const i = queue.indexOf(o); if (i >= 0) queue.splice(i, 1); };
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));

      /* tiles per row in reading order (time, destination, platform) */
      const rowTiles = rows.map((row, k) => Array.from(row.querySelectorAll('.s31-t')).map((t, i) => {
        const final = t.dataset.c === ' ' ? '' : t.dataset.c;
        return { el: t, b: t.firstElementChild, final, drum: /^\d$/.test(final) ? DIGITS : KANA, i, k, n: 0, start: 0, shown: -1, on: false, alt: false };
      }));
      const active = new Set();

      function schedule(k, t0, phase) {
        rowTiles[k].forEach((tl) => {
          tl.start = t0 + tl.i * T.step; tl.n = T.flips[(tl.i + phase) % 4]; tl.shown = 0; tl.on = true; tl.salt = (tl.salt || 0) + 97;
          if (!tl.final) tl.n = Math.max(3, tl.n - 5);                       // blank flaps settle sooner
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
          else ch = tl.drum[Math.floor(rnd(tl.k * 64 + tl.i + tl.salt, n) * tl.drum.length)];
          tl.b.textContent = ch;
          tl.alt = !tl.alt;
          tl.b.className = tl.alt ? 'f1' : 'f2';
        });
      });

      /* LED message along the bottom edge of the board */
      K.marquee($('.s31-tk-mq'), { dir: 'left', speed: 6.2 });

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
