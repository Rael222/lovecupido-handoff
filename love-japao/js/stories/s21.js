/* s21 · ひみつの言葉 (gated section, '>>' in the chrome)
   The board of the chapter card s20, now playable: 6 tries at a 5-letter word (d.secretWord: LEMON — the
   レモンサワー he spilled on her sneakers on day one). Latin-letter Wordle (Japanese players know the English
   game), QWERTY on-screen keyboard with Japanese action keys (決定 / 消す); a hardware keyboard works too.
   和 art direction: empty cells are a 原稿用紙 grid (vermilion hairlines on 生成り), typed letters are 白練 washi
   cards, flipped cards turn into karuta colours with a thin inner frame — 常磐 = right place, 山吹 = elsewhere,
   鼠 = not in the word. Motion is calm and precise (間): soft placement, measured flips, a quiet win wave.
   A short row trembles and a sumi slip says 「5文字で入力してね」 where the legend is.
   Result: the keyboard sinks away, the board glides up, a washi card rises with a vermilion 印 stamp
   (大正解 / 惜しい / 種明かし); lose card offers もう一度 (fresh board) and 答えを見る (answer card).
   Timeline (ms; t = 0 = the moment the story becomes current):
     300   kicker fades (500 house) · 340 hint chip (500) · 500 legend fade + rise 2cqw (450)
     type  card placed: y -2.4cqw + scale 1.1 -> 1 (260 ms, house ease), opacity 90 ms; ring + caret jump
     del   card lifts away: y -2cqw, scale .9, opacity 0 (140 ms)
     short row trembles 420 ms (±1.4cqw) · slip shows 1600 ms
     enter flips start 72 ms after, +230 ms per tile, 520 ms each (.65,0,.35,1); keys recolour at 1520
     win   wave from 1580, +90 ms per tile (520 ms, lift 3cqw) · result at 2900
     lose  result at 2100
     result T: keyboard sinks 7.7cqw + fades (300) · spare rows and legend fade · board glides to the free space
            T+330 card rises 9cqw / -1.5deg (700 house) · answer cards pop
            T+640 stamp presses from 1.9x / -14deg (240 ease-in), card dips .985 on impact
            T+913 answer cards flip 常磐, +100 ms each (400) · T+1130 pill fades up (500 house)            */
(() => {
  'use strict';

  const SW_DEFAULT = {
    word: 'LEMON', display: 'レモン', rows: 6,
    hint: 'わたしのスニーカーにこぼれたのは？',
    win: '大正解！はじまりの日の、あのレモンサワー。',
    lose: '答えは「LEMON（レモン）」。はじまりの日に、わたしのスニーカーにこぼれたあれ。',
  };
  const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const T = {
    flip0: 72, flipStep: 230, flipDur: 520, keys: 1520,
    wave0: 1580, waveStep: 90, waveDur: 520, winResult: 2900, loseResult: 2100,
    card: 330, stamp: 640, impact: 880, tiles: 913, tileStep: 100, tileDur: 400, pill: 1130,
  };
  const STATE_CLS = { g: 'is-hit', y: 'is-near', m: 'is-miss' };
  const RANK = { m: 1, y: 2, g: 3 };

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // Japanese line: phrases joined with <wbr> (used with word-break: keep-all → breaks only between phrases)
  const jp = (t) => LCKit.phrases(String(t)).map(esc).join('<wbr>');
  const ICON = {
    retry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 12.4a7.5 7.5 0 1 0 2.3-5.6"/><path d="M4.4 4.3v3.9h3.9"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.9"/></svg>',
  };

  const latin = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
  const hira = (s) => String(s || '').normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

  /* The grid is romaji (A–Z) whatever script the buyer typed: a kana keyboard would need ~50 keys and 濁点 /
     拗音 handling, and the gift editor already stores the romaji spelling (d.secretWord.word, 4–8 letters; any
     length still fits: the tiles and gaps shrink with --n). The word as typed (d.secretWord.display, plus its
     reading d.secretWord.kana when it is kanji) is shown under the answer tiles. */
  function copyFor(d) {
    const custom = !!(d && d.custom);
    const sw = Object.assign({}, SW_DEFAULT, (d && d.secretWord) || {});
    const word = latin(sw.word) || latin(sw.display) || SW_DEFAULT.word;
    const N = word.length, ROWS = Math.max(1, sw.rows | 0 || 6);
    const hint = String(sw.hint || 'ひみつの言葉は？');
    const disp = String(sw.display || '').trim() || word;
    const kana = String(sw.kana || '').trim();
    // 笑顔 → 「笑顔（えがお）」; レモン / れもん / LEMON stay as they are
    const display = kana && hira(kana) !== hira(disp) && latin(disp) !== word ? `${disp}（${kana}）` : disp;
    const romaji = custom && !/^[\x00-\x7F]*$/.test(disp);
    return {
      word, N, ROWS, display, same: latin(disp) === word,
      kicker: `ひみつの言葉 · ${romaji ? 'ローマ字で' : ''}${N}文字 · ${ROWS}回まで`,
      chip: 'ヒント',
      title: hint.includes('スニーカーに') ? hint.replace('スニーカーに', 'スニーカーに\n') : hint,
      titleAria: 'ヒント：' + hint,
      legend: ['ぴったり', '位置ちがい', 'ふくまれない'],
      answerKicker: '答えは',
      winStamp: '大正解',
      revealStamp: '種明かし',
      loseStamp: '惜しい',
      loseKick: `${ROWS}回、ぜんぶ使いきったね`,
      loseTitle: 'あと少し、だったね…',
      retry: 'もう一度',
      reveal: '答えを見る',
      // the stamp already says 大正解 / the tiles already show the answer: the note keeps the memory only
      winNote: String(sw.win).replace(/^大正解[！!]\s*/, '') || sw.win,
      revealNote: String(sw.lose).replace(/^答えは「[^」]*」。\s*/, '') || sw.lose,
      pill: '次の章へ',
      enter: '決定', back: '消す',
      gridAria: `ひみつの言葉のボード：${N}文字、${ROWS}回まで`,
      short: `${N}文字で入力してね`,
      row: (n, g, y) => `${n}回目：ぴったり${g}つ、位置ちがい${y}つ。`,
      won: String(sw.win),
      lost: String(sw.lose),
    };
  }

  function score(guess, word) {
    const n = word.length, res = Array(n).fill('m'), left = {};
    for (let i = 0; i < n; i++) { if (guess[i] === word[i]) res[i] = 'g'; else left[word[i]] = (left[word[i]] || 0) + 1; }
    for (let i = 0; i < n; i++) if (res[i] !== 'g' && left[guess[i]] > 0) { res[i] = 'y'; left[guess[i]]--; }
    return res;
  }
  const chipHTML = (ch, cls) =>
    `<span class="s21-chip${cls ? ' ' + cls : ''}"><span class="s21-hop"><span class="s21-flip">` +
    `<span class="s21-face s21-face--p"><b>${esc(ch)}</b></span><span class="s21-face s21-face--b"><b>${esc(ch)}</b></span>` +
    `</span></span></span>`;

  LCStories.define('s21', {
    title: 'ひみつの言葉',
    duration: 0,
    kitTone: 'cream',
    controls: 'skip',
    html(d) {
      const C = copyFor(d);
      let grid = '';
      for (let r = 0; r < C.ROWS; r++) {
        grid += `<div class="s21-row" role="row">`;
        for (let c = 0; c < C.N; c++) grid += `<span class="s21-slot" role="gridcell" style="--cd:${(r + c) * 34}ms"></span>`;
        grid += `</div>`;
      }
      const key = (k) => `<button class="s21-key" type="button" data-k="${k}">${k}</button>`;
      const kb = [
        `<div class="s21-krow">${KEYS[0].split('').map(key).join('')}</div>`,
        `<div class="s21-krow">${KEYS[1].split('').map(key).join('')}</div>`,
        `<div class="s21-krow"><button class="s21-key s21-key--wide s21-key--go" type="button" data-k="ENTER">${esc(C.enter)}</button>` +
          `${KEYS[2].split('').map(key).join('')}<button class="s21-key s21-key--wide s21-key--del" type="button" data-k="BACK">${esc(C.back)}</button></div>`,
      ].join('');
      return `
      <div class="k-scene tone-cream s21" style="--n:${C.N};--rows:${C.ROWS}">
        <div class="s21-air">${LCKit.petalsHTML({ count: 6, seed: 21, size: [.55, .9], dur: [13, 19], opacity: [.32, .55], wind: -12, sway: 4, z: 0, cls: 's21-petals' })}</div>
        <div class="s21-shell">
          <header class="s21-head">
            <p class="k-kicker k-kicker--ink s21-kick">${esc(C.kicker)}</p>
            <span class="k-chip s21-tag">${esc(C.chip)}</span>
            <h2 class="k-title k-title--xs k-words s21-title" style="--wd:380ms;--ws:55ms" aria-label="${esc(C.titleAria)}">${LCKit.wordsHTML(C.title)}</h2>
          </header>
          <div class="s21-mid">
            <div class="s21-glide">
              <div class="s21-grid" role="grid" aria-label="${esc(C.gridAria)}" data-nonav>${grid}</div>
            </div>
            <div class="s21-foot">
              <p class="s21-legend" aria-hidden="true">
                <span><i class="is-hit"></i>${esc(C.legend[0])}</span><span><i class="is-near"></i>${esc(C.legend[1])}</span><span><i class="is-miss"></i>${esc(C.legend[2])}</span>
              </p>
              <p class="s21-toast" aria-hidden="true">${esc(C.short)}</p>
            </div>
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
      LCKit.init(ctx, el);
      const C = copyFor(ctx.d);
      const N = C.N, ROWS = C.ROWS, word = C.word;
      const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
      const scene = $('.s21'), rowsEl = $$('.s21-row'), slots = rowsEl.map((r) => [...r.children]);
      const ring = $('.s21-ring'), kb = $('.s21-kb'), host = $('.s21-host'), toast = $('.s21-toast');
      const glide = $('.s21-glide'), live = $('.s21-live'), head = $('.s21-head');
      const keyEls = {}; $$('.s21-key').forEach((b) => { keyEls[b.dataset.k] = b; });
      let row = 0, typed = '', busy = false, status = 'play', keyState = {}, card = null, toastT = 0;
      const say = (t) => { live.textContent = ''; ctx.later(() => { live.textContent = t; }, 30); };

      // ring + caret live inside the active slot (moving it restarts the blink)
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
        if (chip) { chip.classList.add('is-gone'); ctx.later(() => chip.remove(), 160); }
        typed = typed.slice(0, -1);
        ctx.sfx('key', { gain: 0.7, rate: 0.9 });
        placeRing();
      }
      function showToast() {
        const id = ++toastT;
        scene.classList.remove('is-toast'); void toast.offsetWidth; scene.classList.add('is-toast');
        ctx.later(() => { if (id === toastT) scene.classList.remove('is-toast'); }, 1600);
      }
      function shake() {
        const r = rowsEl[row];
        r.classList.remove('is-shake'); void r.offsetWidth; r.classList.add('is-shake');
        ctx.later(() => r.classList.remove('is-shake'), 440);
        ctx.sfx('wrong', { gain: 0.6 });
        showToast();
        say(C.short);
      }
      function submit() {
        if (status !== 'play' || busy) return;
        if (typed.length < N) { shake(); return; }
        ctx.sfx('key', { gain: 0.9, rate: 0.85 });                         // enter
        toastT++; scene.classList.remove('is-toast');
        const guess = typed, res = score(guess, word), r = row;
        busy = true; ring.classList.remove('is-on');
        const chips = slots[r].map((s) => s.querySelector('.s21-chip:not(.is-gone)'));
        chips.forEach((chip, i) => {
          chip.classList.remove('is-new');
          chip.querySelector('.s21-face--b').classList.add(STATE_CLS[res[i]]);
          chip.style.setProperty('--fdel', (T.flip0 + T.flipStep * i) + 'ms');
          chip.classList.add('is-flip');
          ctx.later(() => ctx.sfx('tile', { gain: 0.7 + 0.04 * i }), T.flip0 + T.flipStep * i + T.flipDur / 2 - 20);
        });
        const win = res.every((x) => x === 'g');
        ctx.later(() => {
          guess.split('').forEach((ch, i) => { if (!keyState[ch] || RANK[res[i]] > RANK[keyState[ch]]) keyState[ch] = res[i]; });
          Object.keys(keyState).forEach((ch) => { const b = keyEls[ch]; if (!b) return; b.classList.remove('is-hit', 'is-near', 'is-miss'); b.classList.add(STATE_CLS[keyState[ch]]); });
          say(C.row(r + 1, res.filter((x) => x === 'g').length, res.filter((x) => x === 'y').length));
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
        return word.split('').map((ch) => `<span class="s21-aslot">${chipHTML(ch, '')}</span>`).join('');
      }
      function stampHTML(text, mod) {
        return `<span class="s21-stamp${mod ? ' s21-stamp--' + mod : ''}" aria-hidden="true"><i class="s21-stamp__spread"></i><span class="s21-stamp__ink">${esc(text)}</span></span>`;
      }
      function cardHTML(kind) {
        if (kind === 'lose') {
          return `<div class="s21-card is-lose" role="group" aria-label="${esc(C.loseTitle)}"><div class="s21-card__body">
              <p class="s21-card__kick">${esc(C.loseKick)}</p>
              <p class="s21-card__title">${jp(C.loseTitle)}</p>
              <div class="s21-card__acts">
                <button class="s21-btn s21-btn--solid" type="button" data-act="retry">${ICON.retry}<span>${esc(C.retry)}</span></button>
                <button class="s21-btn s21-btn--line" type="button" data-act="reveal">${ICON.eye}<span>${esc(C.reveal)}</span></button>
              </div></div>
            ${stampHTML(C.loseStamp, 'ink')}</div>`;
        }
        const win = kind === 'win';
        const note = win ? C.winNote : C.revealNote;
        return `<div class="s21-card is-answer" role="group" aria-label="${esc(C.answerKicker + '「' + (C.same ? C.display : word + '（' + C.display + '）') + '」')}"><div class="s21-card__body">
            <p class="s21-card__kick">${esc(C.answerKicker)}</p>
            <div class="s21-answer" aria-hidden="true">${answerTiles()}</div>
            ${C.same ? '' : `<p class="s21-kana">${esc(C.display)}</p>`}
            <p class="s21-note">${jp(note)}</p>
            <button class="k-pill k-pill--inline s21-pill" type="button" data-act="next">${esc(C.pill)}</button>
          </div>
          ${win ? LCKit.hanabiHTML({ x: '74%', y: '-2%', size: '42cqw', color: '#C9A24A', color2: '#D9452B', count: 22, seed: 6, d: (T.card + 560) + 'ms', cls: 's21-hanabi' }) : ''}
          ${stampHTML(win ? C.winStamp : C.revealStamp, win ? '' : 'ai')}</div>`;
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
        const rowH = rowsEl[0].offsetHeight, pitch = rowsEl.length > 1 ? rowsEl[1].offsetTop - rowsEl[0].offsetTop : rowH;
        const blockH = (rowsUsed - 1) * pitch + rowH;
        // the stamp straddles the card's top edge: keep the board clear of it too
        const stamp = cardEl.querySelector('.s21-stamp');
        const hb = head.getBoundingClientRect().bottom + fs, m = 3 * fs;
        const ct = Math.min(cardEl.getBoundingClientRect().top, stamp ? stamp.getBoundingClientRect().top + fs : Infinity);
        const avail = ct - hb - 2 * m, sc = Math.max(.5, Math.min(1, avail / blockH));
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
        scene.classList.remove('is-back', 'is-toast'); scene.classList.add('is-result');
        rowsEl.forEach((r, i) => { if (kind === 'win' && i > row) r.classList.add('is-spare'); });
        showCard(kind, T.card);
        say(kind === 'win' ? C.won : C.loseKick);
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
        ctx.later(() => { showCard(kind, 0); if (kind === 'reveal') say(C.lost); }, 140);
      }
      function retry() {
        dropCard(card); card = null;
        scene.classList.remove('is-result');
        setGlide(0, 1);
        scene.classList.add('is-back'); // stays until the next result, so the legend does not replay its entrance
        $$('.s21-grid .s21-chip').forEach((x) => { x.classList.add('is-gone'); ctx.later(() => x.remove(), 160); });
        rowsEl.forEach((r) => r.classList.remove('is-spare'));
        Object.values(keyEls).forEach((b) => b.classList.remove('is-hit', 'is-near', 'is-miss'));
        keyState = {}; row = 0; typed = ''; status = 'play';
        ctx.later(() => { busy = false; placeRing(); }, 170);
      }

      /* ------------------------------------------------------------ input */
      kb.addEventListener('mousedown', (e) => { if (e.target.closest('.s21-key')) e.preventDefault(); });
      kb.addEventListener('click', (e) => {
        const b = e.target.closest('.s21-key'); if (!b) return;
        const k = b.dataset.k;
        b.classList.remove('is-tap'); void b.offsetWidth; b.classList.add('is-tap');
        if (k === 'ENTER') submit(); else if (k === 'BACK') back(); else type(k);
      });
      const onKey = (e) => {
        if (!ctx.current || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || status !== 'play') return;
        const a = document.activeElement;
        // a focused text field elsewhere keeps its keys; a focused chrome button (mute, pause) only keeps Enter / Space
        if (a && a !== document.body && !el.contains(a) && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
        const outBtn = a && a !== document.body && !el.contains(a) && /^(BUTTON|A)$/.test(a.tagName);
        if (e.key === 'Enter') { if (outBtn) return; e.preventDefault(); submit(); return; }
        if (e.key === 'Backspace') { e.preventDefault(); back(); return; }
        if (e.key && e.key.length === 1) {
          // full-width letters (ＡＢＣ, typed with a Japanese IME) count too
          const ch = e.key.normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase();
          if (/^[A-Z]$/.test(ch)) { e.preventDefault(); type(ch); }
        }
      };
      document.addEventListener('keydown', onKey);
      ctx.on('leave', () => document.removeEventListener('keydown', onKey));
      placeRing();
    },
  });
})();
