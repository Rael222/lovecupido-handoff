/* s20 · 제6장 · 작은 도전 (chapter card, cream / 한지)
   Cream chapter card that already plays the game of the next screen (a 꼬들-style jamo word game): a miniature
   board of 5 jamo x 6 tries solves itself (each row is typed in, then flips tile by tile: 먹 grey = not in the
   word, 치자 yellow = elsewhere, 단청 jade = right place), getting faster as the guesses get closer, until the
   last row turns all jade and does a little wave. The jamo stay hidden (a dot) so the answer is not spoiled.
   The chapter number is the first tile ever solved: it drops in (a 노리개 tassel swings under it), then flips jade.
   Then the chapter title in Black Han Sans and the clue (d.secretWord.hint).
   The board sits where the next screen's grid is; the 무궁화 wipe into it blooms from the board.
   Timeline (ms on the story clock):
     50    kicker + "비밀 단어 · 자모 5개 · 기회 6번" fade + rise 1.8cqw (700 house)
     90    "06" tile drops: y -15.4cqw spring (350) · scale 1.25 -> 1 (310) · rotate -5 -> 7deg (530) · opacity (95)
     505   row 1 typed, +55 ms per tile (pop: y -4.1cqw + scale 1.17 -> 1, 268 ms, opacity 85 ms)
     775   "06" flips jade (rotateX 180, 392 ms, (.57,.12,.41,.93))
     916   row 1 flips, +105 ms per tile, 247 ms (.58,.08,.4,.95)
     1100  chip "힌트" fades (700 house) · 1210 title words rise, +61 ms per word (700 house) · 1500 clue
     1575  row 2 typed +38 · 1872 flips +80 (195 ms)
     2360  row 3 typed +30 · 2609 flips +62 (167 ms)
     3008  row 4 typed +40 · 3344 flips +88 (197 ms) · 3990 winning wave, +85 ms per tile (345 ms, 3.3cqw)
     idle  board drifts in 3D (rotateX ~-1deg, rotateY 1..1.6deg); the tile floats with it, the tassel sways. */
(() => {
  'use strict';

  const COPY = {
    kicker: '제6장',
    sub: '비밀 단어 · 자모 5개 · 기회 6번',
    chapter: '06',
    title: '작은 도전',
    chip: '힌트',
    clue: '그날 밤, 미안하다며 네가 내 손에 쥐여준 건?',
    boardAria: '비밀 단어 판이 한 줄씩 저절로 풀리다가, 마지막 줄이 전부 초록색이 돼요.',
  };

  // The miniature game is a real one: four guesses at the 5-jamo word of the next screen (사탕 = ㅅㅏㅌㅏㅇ),
  // scored the way the game scores them. Jamo stay hidden (a dot), only the colours tell the story.
  //   노을 ㄴㅗㅇㅡㄹ -> . . y . .   가방 ㄱㅏㅂㅏㅇ -> . g . g g   사랑 ㅅㅏㄹㅏㅇ -> g g . g g   사탕 -> g g g g g
  const ROWS = ['mmymm', 'mgmgg', 'ggmgg', 'ggggg'];
  const COLS = 5;
  const CLS = { g: 'is-hit', y: 'is-near', m: 'is-miss' };
  // per row: [first tile typed, typing step, first flip, flip step, flip duration] (ms)
  const TIME = [[505, 55, 916, 105, 247], [1575, 38, 1872, 80, 195], [2360, 30, 2609, 62, 167], [3008, 40, 3344, 88, 197]];
  const WAVE = [3990, 85];
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* a buyer's word (4-8 jamo): the same story in colours, built for its length — a few jamo elsewhere, then one in
     place, then all but two, then all jade. Positions are shuffled from the word itself (stable per word). */
  function rowsFor(jamo) {
    const N = jamo.length;
    let seed = 17; jamo.join('').split('').forEach((ch) => { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const order = () => { const a = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const row = (g, y) => { const o = order(), r = Array(N).fill('m'); o.forEach((i, k) => { if (k < g) r[i] = 'g'; else if (k < g + y) r[i] = 'y'; }); return r.join(''); };
    return [row(0, Math.ceil(N * 0.35)), row(1, Math.ceil(N * 0.3)), row(Math.max(1, N - 2), 1), 'g'.repeat(N)];
  }

  function boardHTML(ROWS, COLS) {
    let s = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < COLS; c++) {
        const row = ROWS[r], t = TIME[r];
        const sv = `--si:${(r * 45 + c * 22) + 120}ms`;     // slots assemble row by row before the first guess
        if (!row) { s += `<span class="s20-slot" style="${sv}"></span>`; continue; }
        // long words: the per-tile steps shrink so a row still types and flips in the same time as 5 jamo
        const k = Math.min(1, 4 / Math.max(1, COLS - 1)), ms = (v) => Math.round(v * k);
        const vars = `--a:${t[0] + ms(t[1] * c)}ms;--f:${t[2] + ms(t[3] * c)}ms;--fd:${t[4]}ms` + (r === 3 ? `;--h:${WAVE[0] + ms(WAVE[1] * c)}ms` : '');
        s += `<span class="s20-slot" style="${sv}"><span class="s20-chip" style="${vars}"><span class="s20-hop${r === 3 ? ' is-wave' : ''}"><span class="s20-flip">` +
          `<i class="s20-face s20-face--p"><b></b></i><i class="s20-face s20-face--b ${CLS[row[c]]}"></i></span></span></span></span>`;
      }
    }
    return s;
  }

  LCStories.define('s20', {
    title: '6장 · 작은 도전',
    duration: 5550,   // holds the solved board ~250 ms longer before the wipe
    kitTone: 'cream',
    html(d) {
      const sw = (d && d.secretWord) || {};
      const custom = !!(d && d.custom);
      const jamo = custom && Array.isArray(sw.jamo) && sw.jamo.length ? sw.jamo : null;
      const N = jamo ? jamo.length : COLS;
      const rows = jamo ? rowsFor(jamo) : ROWS;
      const clue = sw.hint || (custom ? '어떤 단어일까?' : COPY.clue);
      const no = String((d && d.chapterNo && d.chapterNo.s20) || 6).padStart(2, '0');
      const kicker = '제' + Number(no) + '장';
      const sub = custom ? `비밀 단어 · 자모 ${N}개 · 기회 ${sw.rows || 6}번` : COPY.sub;
      // tile size per word length: up to 5 jamo the demo board; 6-8 jamo smaller tiles in about the same width
      const gap = N > 5 ? 1.5 : 1.85, tile = N > 5 ? (75.2 - gap * (N - 1)) / N : 11.6;
      const vars = N === COLS ? '' : ` style="--n:${N};--tile:calc(${tile.toFixed(2)} * var(--k-fs));--gap:calc(${gap} * var(--k-fs))"`;
      const nor = (window.LCKit && LCKit.kr && LCKit.kr.svg.norigae) || '';
      return `
      <div class="k-scene tone-cream k-hanji s20"${vars}>
        <div class="k-head-block s20-head">
          <div class="s20-stack">
            <p class="k-kicker k-kicker--ink s20-kick">${esc(kicker)}</p>
            <p class="k-kicker k-kicker--sub s20-sub">${esc(sub)}</p>
          </div>
        </div>
        <div class="s20-badge" aria-hidden="true">
          <div class="s20-badge__float"><div class="s20-badge__drop">
            <div class="s20-norigae"><div class="s20-norigae__sway">${nor}</div></div>
            <div class="s20-badge__flip">
              <span class="s20-bface s20-bface--p">${no}</span>
              <span class="s20-bface s20-bface--b">${no}<i class="s20-gloss k-shimmer"></i></span>
            </div>
            <i class="k-hit-ring s20-bring" style="--d:900ms"></i>
          </div></div>
        </div>
        <div class="s20-body">
          <div class="s20-tilt" role="img" aria-label="${COPY.boardAria}">
            <div class="s20-board" data-wipe-origin>${boardHTML(rows, N)}</div>
          </div>
          <div class="s20-hint">
            <h2 class="k-title k-words s20-title" style="--wd:1210ms;--ws:61ms" aria-label="${COPY.title}">${LCKit.wordsHTML(COPY.title)}</h2>
            <p class="s20-clue"><span class="k-chip s20-chip-tag">${COPY.chip}</span><span class="s20-clue__t">${esc(clue)}</span></p>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // living middle: a few pale 무궁화 petals drift down behind the board (kit skips them on reduced motion)
      if (!ctx.reduced) LCKit.kr.petals(el.querySelector('.s20'), { n: 9, kind: 'mg', seed: 20, size: [2.2, 3.6], dur: [9, 14], colors: ['#F6C9D6', '#F9DCE4', '#EFB3C5'], z: 0 });
      // payoff: when the last row turns jade, 색동 ribbons burst from the board
      ctx.later(() => {
        const b = el.querySelector('.s20-board'), r = el.getBoundingClientRect(), q = b && b.getBoundingClientRect();
        if (!q || !r.height) return;
        LCKit.kr.burst(el.querySelector('.s20'), { x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((q.top + q.height * .55 - r.top) / r.height * 100).toFixed(1) + '%', n: 24, kind: 'ribbon', spread: 46, ctx });
      }, WAVE[0] + 120);
      // hold = the whole card freezes (the engine itself only stops the progress bar)
      ctx.on('hold', () => el.classList.add('s20-held'));
      ctx.on('release', () => el.classList.remove('s20-held'));
      // sound: the "06" tile drops and turns, every row is typed key by key and flips tile by tile, the win chimes
      if (!ctx.reduced) {
        const at = (ms, name, o) => ctx.later(() => ctx.sfx(name, o), ms);
        at(250, 'tile', { gain: 0.7 }); at(970, 'tile', { gain: 0.5, rate: 1.1 });
        TIME.forEach((t, r) => {
          // sparse: one key as the row is typed, two tile turns per row (not one per tile)
          at(t[0] + 30, 'key', { gain: 0.32 + 0.04 * r + 0.06 * Math.random() });
          const N = el.querySelectorAll('.s20-board .s20-slot').length / 6 || COLS, k = Math.min(1, 4 / Math.max(1, N - 1));
          [1, N - 1].forEach((c) => at(t[2] + Math.round(t[3] * c * k) + t[4] / 2, 'tile', { gain: 0.3 + 0.04 * r + 0.08 * Math.random(), rate: 1.15 }));
        });
        at(WAVE[0], 'success', { gain: 0.75 });
      }
    },
  });
})();
