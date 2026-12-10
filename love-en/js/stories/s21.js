/* s21 · A palavra secreta (gated section, '>>' in the chrome)
   The board of the chapter card, now playable: 6 tries at a 7-letter word, on-screen keyboard (a hardware
   keyboard works too). Each guess flips tile by tile (graphite = not in the word, gold = elsewhere, green = right
   place) and recolours the keys; a short row shakes; the right word makes the row jump in a wave, then the
   board clears the stage for a result card (stamp slam, answer tiles flip green, handwritten note, pill).
   Out of tries: "Faltou pouquinho" card with "Tentar de novo" (fresh board) and "Ver a resposta" (answer card).
   Timeline (ms; measured on the reference section, t = 0 = the moment the story becomes current):
     300   secret-word line fades (500 house) · 340 clue chip (500) · 500 legend fade + rise 2cqw (450)
     type  tile pops in: y -4.1cqw + scale 1.18 -> 1 (268 ms, small overshoot), opacity 70 ms; ring + caret jump
     del   tile leaves: y -2.6cqw, scale .86, opacity 0 (130 ms)
     short row shakes 460 ms (±2cqw)
     enter flips start 72 ms after, +260 ms per tile, 510 ms each (.5,.05,.22,1); keys recolour at 2142
     win   wave from 2195, +83 ms per tile (470 ms, up 4.65cqw then a 1cqw rebound) · result at 3440
     lose  result at 2600
     result T: keyboard drops 7.7cqw + fades (300) · spare rows and legend fade · board glides to the free space
            T+330 card springs up 11.8cqw / -2.5deg (700 spring) · answer tiles pop
            T+640 stamp slams from 2.6x / -10deg to 8deg (240 ease-in), card squashes .975 on impact
            T+913 answer tiles flip green, +100 ms each (400) · T+1130 pill fades up (500 house)            */
(() => {
  'use strict';

  const COPY = {
    word: 'GUARANA',                // what is typed (no accents on the keyboard)
    shown: 'GUARANÁ',               // how the answer card spells it
    kicker: 'Palavra secreta · 7 letras',
    chip: 'Pista',
    title: 'O que caiu no\nmeu tênis?',
    titleAria: 'Pista: o que caiu no meu tênis?',
    legend: ['Lugar certo', 'Outro lugar', 'Não tem'],
    answerKicker: 'A palavra era',
    winStamp: 'Na mosca!',
    revealStamp: 'Abri o jogo',
    loseStamp: 'Por pouco!',
    loseTitle: 'Faltou pouquinho…',
    retry: 'Tentar de novo',
    reveal: 'Ver a resposta',
    winNote: '“Um tênis melado e cinco desculpas. Foi ali.”',
    revealNote: '“Tênis melado, cinco desculpas… lembrou?”',
    pill: 'Próximo capítulo',
    enter: 'Enviar', back: 'Apagar',
    gridAria: 'Tabuleiro: 6 tentativas de 7 letras',
    short: 'Faltam letras: a palavra tem 7.',
    row: (n, g, y) => `Tentativa ${n}: ${g} no lugar certo, ${y} em outro lugar.`,
    won: 'Acertou! A palavra era guaraná.',
    lost: 'Acabaram as tentativas.',
  };
  const ROWS = 6;
  const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const T = {
    flip0: 72, flipStep: 260, flipDur: 510, keys: 2142,
    wave0: 2195, waveStep: 83, waveDur: 470, winResult: 3440, loseResult: 2600,
    card: 330, stamp: 640, impact: 880, tiles: 913, tileStep: 100, tileDur: 400, pill: 1130,
  };
  const STATE_CLS = { g: 'is-hit', y: 'is-near', m: 'is-miss' };
  const RANK = { m: 1, y: 2, g: 3 };

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ICON = {
    enter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5.5v6a2.5 2.5 0 0 1-2.5 2.5H5.5"/><path d="M9.5 10 5.5 14l4 4"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.5H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8.6L3 12z"/><path d="m11.3 9.3 5.4 5.4M16.7 9.3l-5.4 5.4"/></svg>',
    retry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 12.4a7.5 7.5 0 1 0 2.3-5.6"/><path d="M4.4 4.3v3.9h3.9"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.9"/></svg>',
  };

  function score(guess, word) {
    const N = word.length, res = Array(N).fill('m'), left = {};
    for (let i = 0; i < N; i++) { if (guess[i] === word[i]) res[i] = 'g'; else left[word[i]] = (left[word[i]] || 0) + 1; }
    for (let i = 0; i < N; i++) if (res[i] !== 'g' && left[guess[i]] > 0) { res[i] = 'y'; left[guess[i]]--; }
    return res;
  }
  const chipHTML = (ch, cls) =>
    `<span class="s21-chip${cls ? ' ' + cls : ''}"><span class="s21-hop"><span class="s21-flip">` +
    `<span class="s21-face s21-face--p"><b>${esc(ch)}</b></span><span class="s21-face s21-face--b"><b>${esc(ch)}</b></span>` +
    `</span></span></span>`;

  /* the game for this gift: the example's word and lines, or the customer's word (4-8 letters), clue and notes */
  function gameOf(d) {
    const sw = d && d.custom && d.secretWord && d.secretWord.word ? d.secretWord : null;
    if (!sw) return Object.assign({ N: COPY.word.length }, COPY);
    const word = String(sw.word).toUpperCase(), N = word.length;
    let shown = Array.from(String(sw.display || word).normalize('NFC'));
    if (shown.length !== N) shown = Array.from(word);
    const hint = sw.hint || 'Qual é a palavra?';
    const q = (t) => (t ? `“${String(t).replace(/^[“"]|[”"]$/g, '')}”` : '');
    return Object.assign({}, COPY, {
      N, word, shown: shown.join(''),
      kicker: `Palavra secreta · ${N} letras`,
      title: hint, titleAria: `Pista: ${hint}`,
      winNote: q(sw.win), revealNote: q(sw.lose),
      gridAria: `Tabuleiro: 6 tentativas de ${N} letras`,
      short: `Faltam letras: a palavra tem ${N}.`,
      won: `Acertou! A palavra era ${shown.join('').toLocaleLowerCase('pt-BR')}.`,
    });
  }

  LCStories.define('s21', {
    title: 'A palavra secreta',
    duration: 0,
    kitTone: 'cream',
    controls: 'skip',
    html(d) {
      const G = gameOf(d), N = G.N;
      let grid = '';
      for (let r = 0; r < ROWS; r++) {
        grid += `<div class="s21-row" role="row">`;
        for (let c = 0; c < N; c++) grid += `<span class="s21-slot" role="gridcell"></span>`;
        grid += `</div>`;
      }
      const key = (k) => `<button class="s21-key" type="button" data-k="${k}">${k}</button>`;
      const kb = [
        `<div class="s21-krow">${KEYS[0].split('').map(key).join('')}</div>`,
        `<div class="s21-krow">${KEYS[1].split('').map(key).join('')}</div>`,
        `<div class="s21-krow"><button class="s21-key s21-key--wide" type="button" data-k="ENTER" aria-label="${COPY.enter}">${ICON.enter}</button>` +
          `${KEYS[2].split('').map(key).join('')}<button class="s21-key s21-key--wide" type="button" data-k="BACK" aria-label="${COPY.back}">${ICON.back}</button></div>`,
      ].join('');
      return `
      <div class="k-scene tone-cream s21"${N === 7 ? '' : ` style="--n:${N}${N > 7 ? ';--tile:calc(9.48 * var(--k-fs));--tk:.86' : ''}"`}>
        <div class="s21-shell">
          <header class="s21-head">
            <p class="k-kicker k-kicker--ink s21-kick">${esc(G.kicker)}</p>
            <span class="k-chip s21-tag">${esc(COPY.chip)}</span>
            <h2 class="k-title k-title--xs s21-title" aria-label="${esc(G.titleAria)}">${LCKit.wordsHTML(G.title)}</h2>
          </header>
          <div class="s21-mid">
            <div class="s21-glide">
              <div class="s21-grid" role="grid" aria-label="${esc(G.gridAria)}" data-nonav>${grid}</div>
            </div>
            <p class="s21-legend" aria-hidden="true">
              <span><i class="is-hit"></i>${esc(COPY.legend[0])}</span><span><i class="is-near"></i>${esc(COPY.legend[1])}</span><span><i class="is-miss"></i>${esc(COPY.legend[2])}</span>
            </p>
          </div>
          <div class="s21-kb" data-nonav>${kb}</div>
        </div>
        <span class="s21-ring" aria-hidden="true"><i class="s21-caret"></i></span>
        <div class="s21-host"></div>
        <p class="s21-live" aria-live="polite"></p>
        <div class="s21-veil" aria-hidden="true"></div>
      </div>`;
    },

    enter(el, ctx) {
      const K = LCKit.init(ctx, el);
      void K;
      const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
      const scene = $('.s21'), rowsEl = $$('.s21-row'), slots = rowsEl.map((r) => [...r.children]);
      const ring = $('.s21-ring'), kb = $('.s21-kb'), legend = $('.s21-legend'), host = $('.s21-host');
      const glide = $('.s21-glide'), live = $('.s21-live'), head = $('.s21-head');
      const keyEls = {}; $$('.s21-key').forEach((b) => { keyEls[b.dataset.k] = b; });
      const G = gameOf(ctx.d), N = G.N;
      const word = G.word;
      let row = 0, typed = '', busy = false, status = 'play', keyState = {}, card = null;
      const reduced = !!ctx.reduced;
      const say = (t) => { live.textContent = ''; ctx.later(() => { live.textContent = t; }, 30); };

      // ring + caret live inside the active slot (moving it restarts the blink, as on the reference)
      function placeRing() {
        if (status !== 'play' || busy || row >= ROWS || typed.length >= N) { ring.classList.remove('is-on'); return; }
        const s = slots[row][typed.length];
        s.appendChild(ring); ring.classList.add('is-on');
      }

      function type(ch) {
        if (status !== 'play' || busy || typed.length >= N) return;
        const s = slots[row][typed.length];
        s.insertAdjacentHTML('beforeend', chipHTML(ch, 'is-new'));
        typed += ch;
        ctx.sfx('key');
        placeRing();
      }
      function back() {
        if (status !== 'play' || busy || !typed.length) return;
        const s = slots[row][typed.length - 1];
        const chip = s.querySelector('.s21-chip:not(.is-gone)');
        if (chip) { chip.classList.add('is-gone'); ctx.later(() => chip.remove(), 150); }
        typed = typed.slice(0, -1);
        ctx.sfx('key', { gain: 0.7, rate: 0.9 });
        placeRing();
      }
      function shake() {
        const r = rowsEl[row];
        r.classList.remove('is-shake'); void r.offsetWidth; r.classList.add('is-shake');
        ctx.later(() => r.classList.remove('is-shake'), 480);
        ctx.sfx('wrong', { gain: 0.7 });
        say(G.short);
      }
      function submit() {
        if (status !== 'play' || busy) return;
        if (typed.length < N) { shake(); return; }
        ctx.sfx('key', { gain: 0.9, rate: 0.85 });                         // enter
        const guess = typed, res = score(guess, word), r = row;
        busy = true; ring.classList.remove('is-on');
        const chips = slots[r].map((s) => s.querySelector('.s21-chip:not(.is-gone)'));
        chips.forEach((chip, i) => {
          chip.classList.remove('is-new');
          chip.querySelector('.s21-face--b').classList.add(STATE_CLS[res[i]]);
          chip.style.setProperty('--fdel', (T.flip0 + T.flipStep * i) + 'ms');
          chip.classList.add('is-flip');
          ctx.later(() => ctx.sfx('tile', { gain: 0.75 + 0.04 * i }), T.flip0 + T.flipStep * i + 120);
        });
        const win = res.every((x) => x === 'g');
        ctx.later(() => {
          guess.split('').forEach((ch, i) => { if (!keyState[ch] || RANK[res[i]] > RANK[keyState[ch]]) keyState[ch] = res[i]; });
          Object.keys(keyState).forEach((ch) => { const b = keyEls[ch]; b.classList.remove('is-hit', 'is-near', 'is-miss'); b.classList.add(STATE_CLS[keyState[ch]]); });
          say(COPY.row(r + 1, res.filter((x) => x === 'g').length, res.filter((x) => x === 'y').length));
          if (win) {
            status = 'won';
            chips.forEach((chip, i) => { chip.style.setProperty('--hdel', (T.wave0 - T.keys + T.waveStep * i) + 'ms'); chip.classList.add('is-hop'); });
            ctx.later(() => ctx.sfx('success'), T.wave0 - T.keys);
            ctx.later(() => result('win'), T.winResult - T.keys);
          } else if (r === ROWS - 1) {
            status = 'lost';
            ctx.later(() => result('lose'), T.loseResult - T.keys);
          } else {
            row = r + 1; typed = ''; busy = false; placeRing();
          }
        }, T.keys);
      }

      /* ------------------------------------------------------------ result card */
      function answerTiles() {
        return Array.from(G.shown).map((ch) => `<span class="s21-aslot">${chipHTML(ch, '')}</span>`).join('');
      }
      function cardHTML(kind) {
        if (kind === 'lose') {
          return `<div class="s21-card is-lose" role="group" aria-label="${esc(COPY.loseTitle)}"><div class="s21-card__body">
              <p class="s21-card__title">${esc(COPY.loseTitle)}</p>
              <div class="s21-card__acts">
                <button class="s21-btn s21-btn--solid" type="button" data-act="retry">${ICON.retry}<span>${esc(COPY.retry)}</span></button>
                <button class="s21-btn s21-btn--line" type="button" data-act="reveal">${ICON.eye}<span>${esc(COPY.reveal)}</span></button>
              </div></div>
            <span class="s21-stamp s21-stamp--ink"><span>${esc(COPY.loseStamp)}</span></span></div>`;
        }
        const stamp = kind === 'win' ? COPY.winStamp : COPY.revealStamp;
        const note = kind === 'win' ? G.winNote : G.revealNote;
        return `<div class="s21-card is-answer" role="group" aria-label="${esc(COPY.answerKicker + ' ' + G.shown)}"><div class="s21-card__body">
            <p class="k-kicker k-kicker--sub s21-card__kick">${esc(COPY.answerKicker)}</p>
            <div class="s21-answer" aria-hidden="true"${N > 7 ? ' style="--ak:.84"' : ''}>${answerTiles()}</div>
            ${note ? `<p class="s21-note">${esc(note)}</p>` : ''}
            <button class="k-pill k-pill--inline s21-pill" type="button" data-act="next">${esc(COPY.pill)}</button>
          </div>
          <span class="s21-stamp"><span>${esc(stamp)}</span></span></div>`;
      }
      // glide (and if needed shrink) the board so that the played rows sit centred between the clue and the card
      function setGlide(dy, sc) {
        const w = el.clientWidth || 390;
        const cur = parseFloat(glide.dataset.gy || '0'), curS = parseFloat(glide.dataset.gs || '1');
        glide.style.setProperty('--gy0', (cur / w * 100).toFixed(3) + 'cqw');
        glide.style.setProperty('--gy1', (dy / w * 100).toFixed(3) + 'cqw');
        glide.style.setProperty('--gs0', curS.toFixed(4));
        glide.style.setProperty('--gs1', sc.toFixed(4));
        glide.dataset.gy = String(dy); glide.dataset.gs = String(sc);
        glide.classList.remove('is-glide'); void glide.offsetWidth; glide.classList.add('is-glide');
      }
      function centreBoard(cardEl, rowsUsed) {
        const w = el.clientWidth || 390, h = el.clientHeight || 844, fs = Math.min(w / 100, h / 200);
        const natTop = glide.getBoundingClientRect().top - parseFloat(glide.dataset.gy || '0');
        const rowH = rowsEl[0].offsetHeight, pitch = rowsEl[1].offsetTop - rowsEl[0].offsetTop;
        const blockH = (rowsUsed - 1) * pitch + rowH;
        // the stamp straddles the card's top edge: keep the board clear of it too
        const stamp = cardEl.querySelector('.s21-stamp');
        const hb = head.getBoundingClientRect().bottom, m = 3 * fs;
        const ct = Math.min(cardEl.getBoundingClientRect().top, stamp ? stamp.getBoundingClientRect().top + fs : Infinity);
        const avail = ct - hb - 2 * m, sc = Math.max(.6, Math.min(1, avail / blockH));
        setGlide(hb + m + (avail - blockH * sc) / 2 - natTop, sc);
      }
      function showCard(kind, delay) {
        host.insertAdjacentHTML('beforeend', cardHTML(kind));
        const c = host.lastElementChild; card = c;
        const used = status === 'won' ? row + 1 : ROWS;
        centreBoard(c, used);
        ctx.later(() => {
          c.classList.add('is-on');
          if (kind !== 'lose') c.querySelectorAll('.s21-chip').forEach((x) => x.classList.add('is-new'));
        }, delay);
        ctx.later(() => ctx.sfx('stamp'), delay + T.stamp - T.card + 230);
        if (kind !== 'lose') {
          c.querySelectorAll('.s21-chip').forEach((x, i) => {
            x.querySelector('.s21-face--b').classList.add('is-hit');
            x.style.setProperty('--fdel', (delay + T.tiles - T.card + T.tileStep * i) + 'ms');
            x.style.setProperty('--fdur', T.tileDur + 'ms');
            x.classList.add('is-flip', 'is-late');
          });
        }
        c.style.setProperty('--cd', delay + 'ms');
        c.addEventListener('click', (e) => {
          const b = e.target.closest('[data-act]'); if (!b || !c.classList.contains('is-on')) return;
          if (b.dataset.act === 'next') ctx.done();
          else if (b.dataset.act === 'retry') retry();
          else if (b.dataset.act === 'reveal') swapCard('reveal');
        });
        return c;
      }
      function result(kind) {
        busy = true; ring.classList.remove('is-on');
        scene.classList.remove('is-back'); scene.classList.add('is-result');
        rowsEl.forEach((r, i) => { if (kind === 'win' && i > row) r.classList.add('is-spare'); });
        showCard(kind, T.card);
        say(kind === 'win' ? G.won : COPY.lost);
        if (kind === 'lose') ctx.sfx('wrong');
      }
      function dropCard(c) {
        if (!c) return;
        c.classList.add('is-leaving');
        ctx.later(() => c.remove(), 260);
      }
      function swapCard(kind) {
        const old = card; card = null;
        dropCard(old);
        ctx.later(() => showCard(kind, 0), 140);
      }
      function retry() {
        dropCard(card); card = null;
        scene.classList.remove('is-result');
        setGlide(0, 1);
        scene.classList.add('is-back'); // stays until the next result, so the legend does not replay its entrance
        $$('.s21-grid .s21-chip').forEach((x) => { x.classList.add('is-gone'); ctx.later(() => x.remove(), 150); });
        rowsEl.forEach((r) => r.classList.remove('is-spare'));
        Object.values(keyEls).forEach((b) => b.classList.remove('is-hit', 'is-near', 'is-miss'));
        keyState = {}; row = 0; typed = ''; status = 'play';
        ctx.later(() => { busy = false; placeRing(); }, 160);
      }

      /* ------------------------------------------------------------ input */
      kb.addEventListener('mousedown', (e) => { if (e.target.closest('.s21-key')) e.preventDefault(); });
      kb.addEventListener('click', (e) => {
        const b = e.target.closest('.s21-key'); if (!b) return;
        const k = b.dataset.k;
        if (k === 'ENTER') submit(); else if (k === 'BACK') back(); else type(k);
      });
      const onKey = (e) => {
        if (!ctx.current || e.ctrlKey || e.metaKey || e.altKey || status !== 'play') return;
        const a = document.activeElement;
        if (a && a !== document.body && !el.contains(a) && /^(BUTTON|A|INPUT|TEXTAREA)$/.test(a.tagName)) return;
        if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
        if (e.key === 'Backspace') { e.preventDefault(); back(); return; }
        if (e.key && e.key.length === 1) {
          const ch = e.key.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
          if (/^[A-Z]$/.test(ch)) { e.preventDefault(); type(ch); }
        }
      };
      document.addEventListener('keydown', onKey);
      ctx.on('leave', () => document.removeEventListener('keydown', onKey));
      void reduced;
      placeRing();
    },
  });
})();
