/* s20 · Capítulo 06 · Um desafio
   Cream chapter card that already plays the game of the next screen: a miniature secret-word board solves itself
   (each row is typed in, then flips tile by tile: graphite = not in the word, gold = elsewhere, green = right
   place), getting faster as the guesses get closer, until the last row turns all green and does a little wave.
   The chapter number is the first tile ever solved: it drops in, then flips green. Then the clue as heavy title.
   The board sits exactly where the next screen's grid is; the heart wipe into it blooms from the board.
   Timeline (ms on the story clock, measured on the reference chapter card 06):
     50    kicker + secret-word line fade + rise 1.8cqw (700 house)
     90    "06" tile drops: y -15.4cqw spring (350) · scale 1.25 -> 1 (310) · rotate -5 -> 7deg (530) · opacity (95)
     505   row 1 typed, +45 ms per tile (pop: y -4.1cqw + scale 1.17 -> 1, 268 ms, opacity 85 ms)
     775   "06" flips green (rotateX 180, 392 ms, (.57,.12,.41,.93))
     916   row 1 flips, +89 ms per tile, 247 ms (.58,.08,.4,.95)
     1100  "PISTA" chip fades (700 house) · 1210 title words rise, +61 ms per word (700 house)
     1575  row 2 typed +31 · 1872 flips +66 (195 ms)
     2360  row 3 typed +25 · 2609 flips +50 (167 ms)
     3008  row 4 typed +33 · 3344 flips +72 (197 ms) · 3990 winning wave, +70 ms per tile (345 ms, 3.3cqw)
     idle  board drifts in 3D (rotateX ~-1deg, rotateY 1..1.6deg); the tile floats with it.            */
(() => {
  'use strict';

  const COPY = {
    kicker: 'Lembra da festa?',
    sub: 'Palavra secreta · 7 letras',
    chapter: '06',
    chip: 'Pista',
    title: 'O que caiu no\nmeu tênis?',
    titleAria: 'O que caiu no meu tênis?',
    boardAria: 'Um tabuleiro de palavra secreta se resolve sozinho, linha por linha, até ficar todo verde.',
  };

  // The miniature game is a real one: four guesses at the 7-letter word of the next screen (GUARANA),
  // scored the way the game scores them. Letters stay hidden (a dot), only the colours tell the story.
  //   CARINHO -> . y y . y . .   PANTERA -> . y y . . y g   QUARTAS -> . g g g . y .   GUARANA -> g g g g g g g
  const ROWS = ['myymymm', 'myymmyg', 'mgggmym', 'ggggggg'];
  const CLS = { g: 'is-hit', y: 'is-near', m: 'is-miss' };
  // per row: [first tile typed, typing step, first flip, flip step, flip duration] (ms, reference)
  const TIME = [[505, 45, 916, 89, 247], [1575, 31, 1872, 66, 195], [2360, 25, 2609, 50, 167], [3008, 33, 3344, 72, 197]];
  const WAVE = [3990, 70];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* a customer's word (4-8 letters): the same story in colours, built for its length — a few letters elsewhere,
     then one in place, then all but two, then all green. Positions are shuffled from the word itself. */
  function rowsFor(word) {
    const N = word.length;
    let seed = 17; for (const ch of word) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const order = () => { const a = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const row = (g, y) => { const o = order(), r = Array(N).fill('m'); o.forEach((i, k) => { if (k < g) r[i] = 'g'; else if (k < g + y) r[i] = 'y'; }); return r.join(''); };
    return [row(0, Math.ceil(N * 0.35)), row(1, Math.ceil(N * 0.3)), row(N - 2, 1), 'g'.repeat(N)];
  }

  function boardHTML(rows, N) {
    let s = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < N; c++) {
        const row = rows[r], t = TIME[r];
        if (!row) { s += '<span class="s20-slot"></span>'; continue; }
        const vars = `--a:${t[0] + t[1] * c}ms;--f:${t[2] + t[3] * c}ms;--fd:${t[4]}ms` + (r === 3 ? `;--h:${WAVE[0] + WAVE[1] * c}ms` : '');
        s += `<span class="s20-slot"><span class="s20-chip" style="${vars}"><span class="s20-hop${r === 3 ? ' is-wave' : ''}"><span class="s20-flip">` +
          `<i class="s20-face s20-face--p"><b></b></i><i class="s20-face s20-face--b ${CLS[row[c]]}"></i></span></span></span></span>`;
      }
    }
    return s;
  }

  LCStories.define('s20', {
    title: 'Capítulo 6 · Um desafio',
    duration: 5550,   // reference holds the solved board ~250 ms longer before the heart wipe
    kitTone: 'cream',
    html(d) {
      const sw = d && d.custom && d.secretWord && d.secretWord.word ? d.secretWord : null;
      const N = sw ? sw.word.length : 7;
      const rows = sw ? rowsFor(sw.word) : ROWS;
      const no = String((d && d.chapterNo && d.chapterNo.s20) || 6).padStart(2, '0');
      const kicker = sw ? 'Um desafio pra você' : COPY.kicker;
      const sub = `Palavra secreta · ${N} letras`;
      const hint = sw ? (sw.hint || 'Qual é a palavra?') : null;
      const title = hint || COPY.title, titleAria = hint || COPY.titleAria;
      // 8 letters: smaller tiles so the board keeps the width of the 7-letter one
      const vars = N === 7 ? '' : ` style="--n:${N}${N > 7 ? ';--tile:calc(9.48 * var(--k-fs))' : ''}"`;
      return `
      <div class="k-scene tone-cream s20"${vars}>
        <div class="k-head-block s20-head">
          <div class="s20-stack">
            <p class="k-kicker k-kicker--ink">${esc(kicker)}</p>
            <p class="k-kicker k-kicker--sub s20-sub">${esc(sub)}</p>
          </div>
        </div>
        <div class="s20-badge" aria-hidden="true">
          <div class="s20-badge__float"><div class="s20-badge__drop"><div class="s20-badge__flip">
            <span class="s20-bface s20-bface--p">${no}</span>
            <span class="s20-bface s20-bface--b">${no}</span>
          </div></div></div>
        </div>
        <div class="s20-body">
          <div class="s20-tilt" role="img" aria-label="${COPY.boardAria}">
            <div class="s20-board" data-wipe-origin>${boardHTML(rows, N)}</div>
          </div>
          <div class="s20-hint">
            <span class="k-chip s20-chip-tag">${COPY.chip}</span>
            <h2 class="k-title k-title--xs k-words s20-title" style="--wd:1210ms;--ws:61ms" aria-label="${esc(titleAria)}">${LCKit.wordsHTML(title)}</h2>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // hold = the whole card freezes, like the reference (the engine itself only stops the progress bar)
      ctx.on('hold', () => el.classList.add('s20-held'));
      ctx.on('release', () => el.classList.remove('s20-held'));
      // sound: the "06" tile drops and turns, every row is typed key by key and flips tile by tile, the win chimes
      if (!ctx.reduced) {
        const at = (ms, name, o) => ctx.later(() => ctx.sfx(name, o), ms);
        at(250, 'tile', { gain: 0.7 }); at(970, 'tile', { gain: 0.5, rate: 1.1 });
        TIME.forEach((t, r) => {
          // sparse: one key as the row is typed, two tile turns per row (not one per tile)
          at(t[0] + 30, 'key', { gain: 0.32 + 0.04 * r + 0.06 * Math.random() });
          [1, 5].forEach((c) => at(t[2] + t[3] * c + t[4] / 2, 'tile', { gain: 0.3 + 0.04 * r + 0.08 * Math.random(), rate: 1.15 }));
        });
        at(WAVE[0], 'success', { gain: 0.75 });
      }
    },
  });
})();
