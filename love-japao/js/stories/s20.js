/* s20 · 第六章 · ひとつの挑戦
   生成り chapter card that already plays the game of the next screen: a miniature secret-word board (原稿用紙
   cells, washi cards) solves itself — each row is placed card by card, then turns over tile by tile into karuta
   colours (鼠 = not in the word, 山吹 = elsewhere, 常磐 = right place), quicker as the guesses get closer, until
   the last row is all 常磐 and lifts in a quiet wave.
   The chapter number is the first tile ever solved: in the vertical chapter label 「第六章」 the 六 is a washi
   tile that drops in, then turns 常磐. Then the clue (d.secretWord.hint) as the title.
   Geometry is the one of s21 (same shell padding, 36fs head, 41.5fs keyboard band, mid = board + 4.4fs foot), so
   the board sits exactly where the next screen's grid is; the sakura wipe into s21 blooms from the board.
   Timeline (ms on the story clock):
     50    kicker + sub fade + rise 1.8cqw (700 house) · 60 chapter label fades
     90    「六」 tile drops: y -12cqw (420 house) · scale 1.2 -> 1 · rotate -6 -> 0deg · opacity (120)
     505   row 1 placed, +60 ms per card (y -2.4cqw + scale 1.1 -> 1, 260 ms house)
     775   「六」 turns 常磐 (rotateX 180, 460 ms (.65,0,.35,1))
     900   row 1 turns, +110 ms per card, 300 ms (.65,0,.35,1)
     1100  ヒント chip fades (700 house) · 1210 title phrases rise, +61 ms per phrase (700 house)
     1575  row 2 placed +45 · 1860 turns +92 (270 ms)
     2360  row 3 placed +38 · 2600 turns +80 (250 ms)
     3008  row 4 placed +48 · 3330 turns +85 (280 ms) · 3990 winning wave, +90 ms per card (520 ms, lift 2.6cqw)
     idle  board drifts in 3D (rotateX ~-1deg, rotateY 0.4..1.4deg); the 六 tile floats a hair.            */
(() => {
  'use strict';

  const SW_DEFAULT = { word: 'LEMON', hint: 'わたしのスニーカーにこぼれたのは？' };
  const KANJI_NO = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const latin = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');

  // the game is played in romaji (A–Z, Latin keyboard, like s21): the buyer's d.secretWord.word is that spelling;
  // the word as typed (kana / kanji, d.secretWord.display) is only revealed on the answer card of s21
  function copyFor(d) {
    const custom = !!(d && d.custom);
    const sw = Object.assign({}, SW_DEFAULT, (d && d.secretWord) || {});
    const word = latin(sw.word) || latin(sw.display) || 'LEMON';
    const hint = String(sw.hint || 'ひみつの言葉は？');
    const romaji = custom && !/^[\x00-\x7F]*$/.test(String(sw.display || word));
    const no = (d && d.chapterNo && d.chapterNo.s20) || 6, num = KANJI_NO[no] || String(no);
    return {
      word,
      kicker: custom ? 'あなたへ、ひとつの挑戦' : 'あの夜のこと、覚えてる？',
      sub: `ひみつの言葉 · ${romaji ? 'ローマ字で' : ''}${word.length}文字`,
      chapter: `第${num}章`, chapterNum: num, chapterTitle: 'ひとつの挑戦',
      chip: 'ヒント',
      title: hint.includes('スニーカーに') ? hint.replace('スニーカーに', 'スニーカーに\n') : hint,
      titleAria: ('ヒント：' + hint).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'),
      boardAria: 'ひみつの言葉のボードが、一列ずつひとりでに解けていき、最後の列がすべて緑にそろう。',
    };
  }

  // The miniature game is a real one: four guesses at the word of the next screen, scored the way the game
  // scores them. Letters stay hidden (a sumi dot), only the colours tell the story.
  //   PIANO -> . . . y y   NOTES -> y y . y .   MELON -> y g y g g   LEMON -> g g g g g
  function score(guess, word) {
    const n = word.length, res = Array(n).fill('m'), left = {};
    for (let i = 0; i < n; i++) { if (guess[i] === word[i]) res[i] = 'g'; else left[word[i]] = (left[word[i]] || 0) + 1; }
    for (let i = 0; i < n; i++) if (res[i] !== 'g' && left[guess[i]] > 0) { res[i] = 'y'; left[guess[i]]--; }
    return res.join('');
  }
  function guessesFor(word) {
    if (word === 'LEMON') return ['PIANO', 'NOTES', 'MELON', word];
    // another (customised) word: three made-up guesses that get warmer, same length
    const n = word.length, rot = (s, k) => s.slice(k) + s.slice(0, k);
    const g1 = rot(word, 2).split('').map((c, i) => (i % 2 ? c : '#')).join('');
    const g2 = rot(word, 1).split('').map((c, i) => (i % 3 === 2 ? '#' : c)).join('');
    const g3 = word.split('').map((c, i) => (i === 1 || i === n - 2 ? '#' : c)).join('');
    return [g1, g2, g3, word];
  }
  const CLS = { g: 'is-hit', y: 'is-near', m: 'is-miss' };
  // per row: [first card placed, placing step, first turn, turn step, turn duration] (ms)
  const TIME = [[505, 60, 900, 110, 300], [1575, 45, 1860, 92, 270], [2360, 38, 2600, 80, 250], [3008, 48, 3330, 85, 280]];
  const WAVE = [3990, 90];

  function boardHTML(word) {
    const n = word.length, rows = guessesFor(word).map((g) => score(g, word));
    // a long customised word: keep the steps inside the row's time budget
    const k = Math.min(1, 4 / Math.max(1, n - 1));
    let s = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < n; c++) {
        const row = rows[r], t = TIME[r];
        if (!row) { s += '<span class="s20-slot"></span>'; continue; }
        const vars = `--a:${Math.round(t[0] + t[1] * k * c)}ms;--f:${Math.round(t[2] + t[3] * k * c)}ms;--fd:${t[4]}ms` +
          (r === 3 ? `;--h:${Math.round(WAVE[0] + WAVE[1] * k * c)}ms` : '');
        s += `<span class="s20-slot"><span class="s20-chip" style="${vars}"><span class="s20-hop${r === 3 ? ' is-wave' : ''}"><span class="s20-flip">` +
          `<i class="s20-face s20-face--p"><b></b></i><i class="s20-face s20-face--b ${CLS[row[c]]}"></i></span></span></span></span>`;
      }
    }
    return s;
  }

  LCStories.define('s20', {
    title: '第六章 · ひとつの挑戦',
    duration: 5300,
    kitTone: 'cream',
    html(d) {
      const C = copyFor(d);
      return `
      <div class="k-scene tone-cream s20" style="--n:${C.word.length}">
        <div class="s20-air">${LCKit.petalsHTML({ count: 6, seed: 20, size: [.55, .9], dur: [13, 19], opacity: [.32, .55], wind: -12, sway: 4, z: 0, cls: 's20-petals' })}</div>
        <p class="wa-chapter s20-chap" aria-label="${C.chapter} · ${C.chapterTitle}">
          <span class="wa-chapter__n s20-chap__n" aria-hidden="true"><span class="s20-chap__k">第</span><span class="s20-badge"><i class="s20-badge__spread"></i>
            <span class="s20-badge__float"><span class="s20-badge__drop"><span class="s20-badge__flip">
              <span class="s20-bface s20-bface--p">${C.chapterNum}</span>
              <span class="s20-bface s20-bface--b">${C.chapterNum}</span>
            </span></span></span>
          </span><span class="s20-chap__k">章</span></span>
          <span class="wa-chapter__t s20-chap__t" aria-hidden="true">${C.chapterTitle}</span>
        </p>
        <div class="s20-shell">
          <div class="s20-head">
            <div class="s20-stack">
              <p class="k-kicker k-kicker--ink s20-kick">${C.kicker}</p>
              <p class="k-kicker k-kicker--sub s20-sub">${C.sub}</p>
            </div>
          </div>
          <div class="s20-mid">
            <div class="s20-tilt" role="img" aria-label="${C.boardAria}">
              <div class="s20-board" data-wipe-origin>${boardHTML(C.word)}</div>
            </div>
            <div class="s20-foot" aria-hidden="true"></div>
          </div>
          <div class="s20-hint">
            <span class="k-chip s20-chip-tag">${C.chip}</span>
            <h2 class="k-title k-title--xs k-words wa-sumi s20-title" style="--wd:1210ms;--ws:61ms" aria-label="${C.titleAria}">${LCKit.wordsHTML(C.title)}</h2>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      // hold = the whole card freezes (the engine itself only stops the progress bar)
      ctx.on('hold', () => el.classList.add('s20-held'));
      ctx.on('release', () => el.classList.remove('s20-held'));
      // sound: the 六 tile drops and turns, every row is placed and turns over, the win chimes
      if (!ctx.reduced) {
        const at = (ms, name, o) => ctx.later(() => ctx.sfx(name, o), ms);
        at(250, 'tile', { gain: 0.7 }); at(1000, 'tile', { gain: 0.5, rate: 1.1 });
        TIME.forEach((t, r) => {
          // sparse: one key as the row is placed, two tile turns per row (not one per tile)
          at(t[0] + 30, 'key', { gain: 0.32 + 0.04 * r + 0.06 * Math.random() });
          [1, 3].forEach((c) => at(t[2] + t[3] * c + t[4] / 2, 'tile', { gain: 0.3 + 0.04 * r + 0.08 * Math.random(), rate: 1.15 }));
        });
        at(WAVE[0], 'success', { gain: 0.7 });
      }
    },
  });
})();
