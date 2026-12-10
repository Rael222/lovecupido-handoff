/* s21 · 비밀 단어 (gated section, '>>' in the chrome) — a 꼬들 (Kordle) style jamo word game
   The board of the chapter card, now playable: 6 tries at a 5-jamo word (ㅅㅏㅌㅏㅇ = 사탕, the White Day candy),
   on-screen 두벌식 keyboard (a hardware keyboard works too, by key position, with or without the Korean IME).
   Each guess flips tile by tile (먹 grey = not in the word, 치자 yellow = elsewhere, 단청 jade = right place) and
   recolours the keys; a short row shakes; the right word makes the row jump in a wave, then the board clears
   the stage for a result card (red 낙관 seal slams, the answer jamo flip jade and compose into "사탕", note, pill).
   Out of tries: "아깝다" card with "다시 도전" (fresh board) and "정답 보기" (answer card).
   Timeline (ms; t = 0 = the moment the story becomes current):
     300   secret-word line fades (500 house) · 340 clue chip (500) · 500 legend fade + rise 2cqw (450)
     type  tile pops in: y -4.1cqw + scale 1.18 -> 1 (268 ms, small overshoot), opacity 70 ms; ring + caret jump
     del   tile leaves: y -2.6cqw, scale .86, opacity 0 (130 ms)
     short row shakes 460 ms (±2cqw)
     enter flips start 72 ms after, +300 ms per tile, 510 ms each (.5,.05,.22,1); keys recolour at 1862
     win   wave from 1915, +95 ms per tile (470 ms, up 4.65cqw then a 1cqw rebound) · result at 3100
     lose  result at 2320
     result T: keyboard drops 7.7cqw + fades (300) · spare rows and legend fade · board glides to the free space
            T+330 card springs up 11.8cqw / -2.5deg (700 spring) · answer tiles pop
            T+640 seal slams from 2.6x / -10deg to 8deg (240 ease-in), card squashes .975 on impact
            T+913 answer tiles flip jade, +100 ms each (400) · T+1500 "= 사탕" composes · T+1130 note / pill */
(() => {
  'use strict';

  const COPY = {
    word: ['ㅅ', 'ㅏ', 'ㅌ', 'ㅏ', 'ㅇ'],  // fallback: d.secretWord.jamo
    shown: '사탕',                      // fallback: d.secretWord.display
    kicker: (n) => `비밀 단어 · 자모 ${n}개 · 기회 6번`,
    chip: '힌트',
    clue: '그날 밤, 미안하다며\n네가 내 손에 쥐여준 건?',
    legend: ['자리 맞음', '다른 자리', '없음'],
    answerKicker: '정답은',
    winStamp: '딩동댕',
    revealStamp: '정답 공개',
    loseStamp: '아깝다',
    loseTitle: '아깝다, 거의 다 왔는데…',
    retry: '다시 도전',
    reveal: '정답 보기',
    winNote: '정답! 그날 네가 준 화이트데이 사탕.',
    revealNote: '딸기우유 쏟고 미안하다며 준 그 사탕.',
    pill: '다음 장으로',
    enter: '입력', back: '지우기',
    gridAria: (n) => `자모 ${n}개, 기회 6번인 단어 판`,
    short: (n) => `자모가 모자라. ${({ 4: '네', 5: '다섯', 6: '여섯', 7: '일곱', 8: '여덟' })[n] || n} 개를 다 채워 줘.`,
    row: (n, g, y) => `${n}번째 시도: 자리 맞음 ${g}개, 다른 자리 ${y}개.`,
    won: (w) => `정답! ${(window.LCKit && LCKit.kr && LCKit.kr.josa) ? LCKit.kr.josa(w, '이었어/였어') : w + '였어'}.`,   // 받침: 사탕이었어 / 하트였어
    lost: '기회를 다 썼어.',
  };
  // the word length N comes from the secret (4-8 basic jamo for a buyer's word, 5 for the demo 사탕)
  const ROWS = 6;
  // 두벌식 (2-beolsik) layout, the way Korean phones and keyboards print it
  const KEYS = [['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'], ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'], ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ']];
  // hardware keys by position (e.code), so it works with the Korean IME on or off
  const CODE = {};
  'QWERTYUIOP'.split('').forEach((c, i) => { CODE['Key' + c] = KEYS[0][i]; });
  'ASDFGHJKL'.split('').forEach((c, i) => { CODE['Key' + c] = KEYS[1][i]; });
  'ZXCVBNM'.split('').forEach((c, i) => { CODE['Key' + c] = KEYS[2][i]; });
  const ALL = new Set([].concat(KEYS[0], KEYS[1], KEYS[2]));
  const T = {
    flip0: 72, flipStep: 300, flipDur: 510, keys: 1862,
    wave0: 1915, waveStep: 95, waveDur: 470, winResult: 3100, loseResult: 2320,
    card: 330, stamp: 640, impact: 880, tiles: 913, tileStep: 100, tileDur: 400, pill: 1130,
  };
  const STATE_CLS = { g: 'is-hit', y: 'is-near', m: 'is-miss' };
  const RANK = { m: 1, y: 2, g: 3 };

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ICON = {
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
  const secret = (d) => {
    const sw = (d && d.secretWord) || {};
    // any word the keyboard can type: 4-8 basic jamo, every one on the 두벌식 keys
    const ok = Array.isArray(sw.jamo) && sw.jamo.length >= 4 && sw.jamo.length <= 8 && sw.jamo.every((j) => ALL.has(j));
    const jamo = ok ? sw.jamo.slice() : COPY.word.slice();
    const shown = ok ? (sw.display || sw.word || jamo.join('')) : COPY.shown;
    return { jamo, shown, hint: sw.hint, win: sw.win, lose: sw.lose, custom: !!(d && d.custom) };
  };
  // board size per word length: up to 5 jamo the demo tiles; 6-8 jamo smaller tiles in about the same width
  const sizeVars = (N) => {
    if (N <= 5) return N === 5 ? '' : `--n:${N};`;
    const gap = 1.5, tile = (75.2 - gap * (N - 1)) / N, a = Math.min(10, (72 - 1.3 * (N - 1)) / N);
    return `--n:${N};--tile:calc(${tile.toFixed(2)} * var(--k-fs));--gap:calc(${gap} * var(--k-fs));--jfs:calc(${(tile * .55).toFixed(2)} * var(--k-fs));` +
      `--aw:calc(${a.toFixed(2)} * var(--k-fs));--agap:calc(1.3 * var(--k-fs));--afs:calc(${(a * .56).toFixed(2)} * var(--k-fs));`;
  };
  // the hint in two balanced lines: break at the space that best evens out the two halves
  const clueText = (h) => {
    if (!h) return COPY.clue;
    const w = String(h).split(' ');
    if (w.length < 3) return String(h);
    let best = 1, bestD = Infinity;
    for (let i = 1; i < w.length; i++) {
      const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
      if (d < bestD) { bestD = d; best = i; }
    }
    return w.slice(0, best).join(' ') + '\n' + w.slice(best).join(' ');
  };

  LCStories.define('s21', {
    title: '비밀 단어',
    duration: 0,
    kitTone: 'cream',
    controls: 'skip',
    html(d) {
      const sec = secret(d), N = sec.jamo.length;
      const clue = clueText(sec.hint || (sec.custom ? '어떤 단어일까?' : ''));
      const sv = sizeVars(N);
      let grid = '';
      for (let r = 0; r < ROWS; r++) {
        grid += `<div class="s21-row" role="row">`;
        for (let c = 0; c < N; c++) grid += `<span class="s21-slot" role="gridcell" style="--si:${200 + r * 45 + c * 22}ms"></span>`;
        grid += `</div>`;
      }
      const key = (k) => `<button class="s21-key" type="button" data-k="${k}">${k}</button>`;
      const kb = [
        `<div class="s21-krow k-spring-in" style="--d:520ms;--k-dy:6cqw">${KEYS[0].map(key).join('')}</div>`,
        `<div class="s21-krow k-spring-in" style="--d:600ms;--k-dy:6cqw">${KEYS[1].map(key).join('')}</div>`,
        `<div class="s21-krow k-spring-in" style="--d:680ms;--k-dy:6cqw"><button class="s21-key s21-key--wide s21-key--enter" type="button" data-k="ENTER">${COPY.enter}</button>` +
          `${KEYS[2].map(key).join('')}<button class="s21-key s21-key--wide" type="button" data-k="BACK" aria-label="${COPY.back}">${ICON.back}</button></div>`,
      ].join('');
      return `
      <div class="k-scene tone-cream k-hanji s21"${sv ? ` style="${sv}"` : ''}>
        <div class="s21-shell">
          <header class="s21-head">
            <p class="k-kicker k-kicker--ink s21-kick">${esc(COPY.kicker(N))}</p>
            <span class="k-chip s21-tag">${esc(COPY.chip)}</span>
            <h2 class="k-title k-title--xs k-words s21-title" style="--wd:360ms;--ws:55ms" aria-label="${esc(COPY.chip + ': ' + clue.replace('\n', ' '))}">${LCKit.wordsHTML(clue)}</h2>
          </header>
          <div class="s21-mid">
            <div class="s21-glide">
              <div class="s21-grid" role="grid" aria-label="${esc(COPY.gridAria(N))}" data-nonav>${grid}</div>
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
      const sec = secret(ctx.d || {});
      const word = sec.jamo, N = word.length;
      // long words: the flip and wave steps shrink so a row still resolves in the time of 5 jamo
      const stepK = Math.min(1, 4 / Math.max(1, N - 1)), FLIP_STEP = T.flipStep * stepK, WAVE_STEP = T.waveStep * stepK;
      let row = 0, typed = [], busy = false, status = 'play', keyState = {}, card = null;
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
        typed.push(ch);
        ctx.sfx('key');
        placeRing();
      }
      function back() {
        if (status !== 'play' || busy || !typed.length) return;
        const s = slots[row][typed.length - 1];
        const chip = s.querySelector('.s21-chip:not(.is-gone)');
        if (chip) { chip.classList.add('is-gone'); ctx.later(() => chip.remove(), 150); }
        typed.pop();
        ctx.sfx('key', { gain: 0.7, rate: 0.9 });
        placeRing();
      }
      function shake() {
        const r = rowsEl[row];
        r.classList.remove('is-shake'); void r.offsetWidth; r.classList.add('is-shake');
        ctx.later(() => r.classList.remove('is-shake'), 480);
        ctx.sfx('wrong', { gain: 0.7 });
        say(COPY.short(N));
      }
      function submit() {
        if (status !== 'play' || busy) return;
        if (typed.length < N) { shake(); return; }
        ctx.sfx('key', { gain: 0.9, rate: 0.85 });                         // enter
        const guess = typed.slice(), res = score(guess, word), r = row;
        busy = true; ring.classList.remove('is-on');
        const chips = slots[r].map((s) => s.querySelector('.s21-chip:not(.is-gone)'));
        chips.forEach((chip, i) => {
          chip.classList.remove('is-new');
          chip.querySelector('.s21-face--b').classList.add(STATE_CLS[res[i]]);
          chip.style.setProperty('--fdel', Math.round(T.flip0 + FLIP_STEP * i) + 'ms');
          chip.classList.add('is-flip');
          ctx.later(() => ctx.sfx('tile', { gain: 0.75 + 0.04 * Math.min(i, 5) }), T.flip0 + FLIP_STEP * i + 120);
        });
        const win = res.every((x) => x === 'g');
        ctx.later(() => {
          guess.forEach((ch, i) => { if (!keyState[ch] || RANK[res[i]] > RANK[keyState[ch]]) keyState[ch] = res[i]; });
          Object.keys(keyState).forEach((ch) => { const b = keyEls[ch]; if (!b) return; b.classList.remove('is-hit', 'is-near', 'is-miss'); b.classList.add(STATE_CLS[keyState[ch]]); });
          say(COPY.row(r + 1, res.filter((x) => x === 'g').length, res.filter((x) => x === 'y').length));
          if (win) {
            status = 'won';
            chips.forEach((chip, i) => { chip.style.setProperty('--hdel', Math.round(T.wave0 - T.keys + WAVE_STEP * i) + 'ms'); chip.classList.add('is-hop'); });
            ctx.later(() => ctx.sfx('success'), T.wave0 - T.keys);
            ctx.later(() => result('win'), T.winResult - T.keys);
          } else if (r === ROWS - 1) {
            status = 'lost';
            ctx.later(() => result('lose'), T.loseResult - T.keys);
          } else {
            row = r + 1; typed = []; busy = false; placeRing();
          }
        }, T.keys);
      }

      /* ------------------------------------------------------------ result card */
      function answerTiles() {
        return word.map((ch) => `<span class="s21-aslot">${chipHTML(ch, '')}</span>`).join('');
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
        const note = kind === 'win' ? (sec.win || COPY.winNote) : (sec.lose || COPY.revealNote);
        return `<div class="s21-card is-answer" role="group" aria-label="${esc(COPY.answerKicker + ' ' + sec.shown)}"><div class="s21-card__body">
            <i class="s21-card__band k-dancheong k-shimmer" aria-hidden="true"></i>
            <p class="k-kicker k-kicker--sub s21-card__kick">${esc(COPY.answerKicker)}</p>
            <div class="s21-answer" aria-hidden="true">${answerTiles()}</div>
            <p class="s21-word" aria-hidden="true"><span class="s21-word__eq">=</span><span class="s21-word__w">${esc(sec.shown)}</span>${(window.LCKit && LCKit.kr) ? `<span class="s21-word__sp s21-word__sp--a">${LCKit.kr.svg.sparkle}</span><span class="s21-word__sp s21-word__sp--b">${LCKit.kr.svg.sparkle}</span>` : ''}</p>
            <p class="s21-note">${esc(note)}</p>
            <button class="k-pill k-pill--inline s21-pill" type="button" data-act="next">${esc(COPY.pill)}</button>
          </div>
          <span class="s21-stamp"><span>${esc(stamp)}</span><i class="s21-ring2"></i></span></div>`;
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
          // payoff: 색동 ribbons + sparks burst from the composed word
          ctx.later(() => {
            const w = c.querySelector('.s21-word'), r = el.getBoundingClientRect(), q = w && w.getBoundingClientRect();
            if (!q || !r.height || !c.isConnected) return;
            const at = { x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((q.top + q.height / 2 - r.top) / r.height * 100).toFixed(1) + '%' };
            LCKit.kr.burst(scene, Object.assign({ n: 22, kind: 'ribbon', spread: 50, ctx }, at));
            LCKit.kr.burst(scene, Object.assign({ n: 8, kind: 'spark', spread: 26, ctx }, at));
            if (kind === 'win') ctx.sfx('success', { gain: 0.5, rate: 1.2 });
          }, delay + 1300 - T.card);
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
        say(kind === 'win' ? COPY.won(sec.shown) : COPY.lost);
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
        keyState = {}; row = 0; typed = []; status = 'play';
        ctx.later(() => { busy = false; placeRing(); }, 160);
      }

      /* ------------------------------------------------------------ input */
      kb.addEventListener('mousedown', (e) => { if (e.target.closest('.s21-key')) e.preventDefault(); });
      kb.addEventListener('click', (e) => {
        const b = e.target.closest('.s21-key'); if (!b) return;
        const k = b.dataset.k;
        b.classList.add('k-bounce'); b.classList.remove('is-bounce'); void b.offsetWidth; b.classList.add('is-bounce');
        if (k === 'ENTER') submit(); else if (k === 'BACK') back(); else type(k);
      });
      const onKey = (e) => {
        if (!ctx.current || e.ctrlKey || e.metaKey || e.altKey || status !== 'play') return;
        const a = document.activeElement;
        if (a && a !== document.body && !el.contains(a) && /^(BUTTON|A|INPUT|TEXTAREA)$/.test(a.tagName)) return;
        if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
        if (e.key === 'Backspace') { e.preventDefault(); back(); return; }
        // by key position first (두벌식), then a bare jamo the IME may send
        const ch = CODE[e.code] || (e.key && ALL.has(e.key) ? e.key : '');
        if (ch) { e.preventDefault(); type(ch); }
      };
      document.addEventListener('keydown', onKey);
      // living middle: a few drifting petals behind everything
      if (!ctx.reduced) LCKit.kr.petals(scene, { n: 7, kind: 'mg', seed: 21, size: [2, 3.2], dur: [10, 15], colors: ['#F6C9D6', '#F9DCE4', '#EFB3C5'], z: 0 });
      ctx.on('leave', () => document.removeEventListener('keydown', onKey));
      void reduced;
      placeRing();
    },
  });
})();
