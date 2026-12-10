/* Love Cupido · 연말결산 · 화면 31 · "다음 목적지" (섹션, gated, controls 'skip')
   남산 사랑의 자물쇠: 한지 미색 바탕, 오른쪽 뒤로 N서울타워 실루엣과 노을빛. 난간이 왼쪽에서 펼쳐지고,
   작은 자물쇠들이 걸린 뒤 소원 자물쇠 세 개가 위에서 떨어져 난간에 걸리며 흔들린다 (840 / 1175 / 1495 ms).
   자물쇠마다 소원이 새겨진다 (clip-path로 한 번 새김). 아래 한지 쪽지에 고른 약속의 메모, 첫 자물쇠가
   자리를 잡으면 붉은 낙관 "약속"이 찍힌다 (1850 ms). 다른 자물쇠를 누르면: 흔들리며 빛이 스치고, 쪽지가
   나가고 (150 ms) 새 쪽지가 들어오고 (285 ms), 낙관이 다시 찍힌다 (1128 ms 뒤). 버튼은 다음으로 (>>와 같음).
   시간: 로컬 시계 (ctx.frame) — 일시정지와 홀드에서 멈춘다 (홀드는 장면 전체를 얼린다). */
(() => {
  'use strict';

  /* rows: read from `d` at html() time (the buyer's config may be installed after this file loads) */
  let ROWS = [];
  const GENERIC = [{ dest: '1년 더', when: '언제나', note: '그리고 또 1년, 그다음에도 또 1년.' }];
  function boardRows(d) {
    const rows = ((d && d.board && d.board.rows) || []).filter((r) => r && String(r.dest || '').trim()).slice(0, 3)
      .map((r) => ({ dest: String(r.dest).trim(), when: String(r.when || '').trim(), note: String(r.note || '').trim() }));
    return rows.length ? rows : (d && d.custom ? GENERIC : rows);
  }
  const COPY = {
    title: '다음 목적지',
    kicker: '앞으로 같이 갈 곳',
    stamp: ['약', '속'],
    pill: '약속하고 다음으로',
    hint: '다른 자물쇠도 눌러 봐',
    board: '남산 사랑의 자물쇠: 자물쇠를 눌러 약속을 확인해 봐',
    nth: ['첫 번째 약속', '두 번째 약속', '세 번째 약속'],
  };

  /* timing (ms, local clock) */
  const T = {
    drops: [840, 1175, 1495],  // each wish lock drops onto the rail
    stamp0: 1850,              // entrance: the default wish gets its seal
    settle: 2150,              // the other locks step back
    swap: 285,                 // tap -> new note mounted (old one leaves in 150 ms)
    slam: 1128,                // tap -> seal starts falling (222 ms)
    slamDur: 222,
  };
  const SEL0 = 0;
  /* lock looks (한복 파스텔): body, deep tone (engraving), tilt, vertical offset (fs) */
  const LOOK = [
    { b: '#F4B6C6', b2: '#E58FA9', ink: '#8E2B4C', r: -5, y: 0 },
    { b: '#A9D8C5', b2: '#6DB39C', ink: '#1E5146', r: 3.5, y: 3.4 },
    { b: '#F8E3A3', b2: '#E2B95A', ink: '#7A5512', r: -2, y: 1.2 },
  ];
  /* little background locks on the two rails: [x% of the full-bleed fence, rail 0|1, colour, size fs, tilt] */
  const SMALL = [
    [2.5, 0, '#D8C7E8', 8.4, 6], [27, 0, '#BFD8EE', 7, 7], [32.8, 0, '#F6CDB0', 7.6, -8], [62.8, 0, '#C8283A', 7, -4], [69, 0, '#D8C7E8', 7.6, 9],
    [97, 0, '#F4B6C6', 8.2, -6],
    [2, 1, '#F8E3A3', 7.2, -7], [33, 1, '#CFE8D8', 7.2, 5], [48, 1, '#F4B6C6', 6.4, 8], [63.5, 1, '#F6CDB0', 6.6, 6], [79, 1, '#D9A93F', 6.4, 4],
    [96, 1, '#BFD8EE', 7, -9],
  ];

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* a destination engraved in up to 3 lines (long buyer text: words merged, font shrinks with the longest line) */
  function destLines(s) {
    let w = String(s).trim().split(/\s+/);
    while (w.length > 3) { let k = 0, best = 1e9; for (let i = 0; i < w.length - 1; i++) { const L = Array.from(w[i] + w[i + 1]).length; if (L < best) { best = L; k = i; } } w.splice(k, 2, w[k] + ' ' + w[k + 1]); }
    return w;
  }
  const destHTML = (s) => destLines(s).map((w) => `<span>${esc(w)}</span>`).join('');
  const destScale = (s) => { const L = Math.max(...destLines(s).map((w) => Array.from(w).length)); return L <= 4 ? 1 : Math.max(0.5, 4.4 / L); };
  const kickText = (k) => { const w = ROWS[k] ? ROWS[k].when : ''; return w ? `${COPY.nth[k] || ''} · ${w}` : (COPY.nth[k] || ''); };

  /* N서울타워 on Namsan (silhouette, viewBox 100 x 220; base hidden behind the top rail) */
  const TOWER = `<svg class="s31-tower" viewBox="0 0 100 220" aria-hidden="true">
      <circle class="s31-halo k-glowpulse" cx="50" cy="66" r="46"/><circle class="s31-sun" cx="50" cy="66" r="34"/>
      <path class="s31-tw" d="M49.2 4h1.6v30h-1.6zM47.6 33h4.8l.8 12h-6.4zM45.6 45h8.8v4h-8.8zM44 49h12l-1 7H45z"/>
      <path class="s31-tw" d="M34 58h32c2.2 0 3.4 1.6 3 3.6l-1.4 8.4c-.4 2-2 3-4 3H36.4c-2 0-3.6-1-4-3L31 61.6c-.4-2 .8-3.6 3-3.6z"/>
      <path class="s31-tw" d="M37 75h26l-2 4H39zM45.2 79h9.6l1.2 108h-12z"/>
      <rect class="s31-win" x="35" y="63" width="30" height="2.2" rx="1.1"/>
      <path class="s31-tw" d="M38 182h24l4 14H34z"/>
      <path class="s31-hill" d="M-30 220V204C-8 196 6 186 22 184c8-6 16-6 22-2 6-3 14-3 20 1 14-2 30 6 44 14 10 4 22 6 30 8V220z"/>
      <circle class="s31-beacon" cx="50" cy="4" r="2.2"/>
    </svg>`;

  function locksHTML() {
    return ROWS.map((r, k) => {
      const L = LOOK[k % LOOK.length], num = String(k + 1).padStart(2, '0');
      return `<button class="s31-lock${k === SEL0 ? ' is-sel' : ''}" type="button" data-k="${k}" aria-pressed="${k === SEL0}"
          style="--lk:${L.b};--lk2:${L.b2};--lki:${L.ink};--r:${L.r}deg;--y:${L.y};--d:${T.drops[k] || 0}ms;--dz:${destScale(r.dest).toFixed(3)}"
          aria-label="${esc(COPY.nth[k])}: ${esc(r.dest)}${r.when ? ', ' + esc(r.when) : ''}">
          <span class="s31-lk-in"><span class="s31-lk-swing">
            <span class="s31-lk-halo" aria-hidden="true"></span>
            <span class="s31-lk-shackle" aria-hidden="true"></span>
            <span class="s31-lk-body" aria-hidden="true">
              <span class="s31-lk-txt">
                <span class="s31-lk-n">${num}</span>
                <span class="s31-lk-dest">${destHTML(r.dest)}</span>
                ${r.when ? `<span class="s31-lk-when">${esc(r.when)}</span>` : ''}
              </span>
              <span class="s31-lk-hole"></span>
              <i class="s31-lk-shine"></i>
            </span>
          </span></span>
        </button>`;
    }).join('');
  }
  function smallHTML() {
    const svg = LCKit.kr.svg.lock;
    return SMALL.map(([x, rail, c, s, r], i) =>
      `<i class="s31-sm s31-sm--r${rail}" style="--x:${x}%;--lk-b:${c};--s:${s};--r:${r}deg;--i:${i}">${svg}</i>`).join('');
  }

  LCStories.define('s31', {
    title: COPY.title,
    html(d) {
      ROWS = boardRows(d);
      const r0 = ROWS[SEL0] || { note: '' };
      return `
      <div class="k-scene tone-cream k-hanji s31">
        <div class="k-kglow s31-glow" aria-hidden="true"></div>
        <div class="s31-shell">
          <header class="s31-head">
            <p class="k-kicker s31-kick k-up" style="--d:300ms;--k-dy:2.15cqw">${esc(COPY.kicker)}</p>
            <h2 class="k-title s31-title k-words" style="--wd:310ms;--ws:60ms" aria-label="${esc(COPY.title)}">${LCKit.wordsHTML(COPY.title)}</h2>
          </header>
          <div class="s31-stage">
            <div class="s31-fence" data-nonav role="group" aria-label="${esc(COPY.board)}">
              ${TOWER}
              <div class="s31-rail s31-rail--0" aria-hidden="true"></div>
              <div class="s31-bars" aria-hidden="true"></div>
              <div class="s31-rail s31-rail--1" aria-hidden="true"></div>
              <div class="s31-smalls" aria-hidden="true">${smallHTML()}</div>
              <div class="s31-locks">${locksHTML()}</div>
            </div>
            <div class="s31-slot">
              <div class="s31-note" aria-live="polite">
                <i class="s31-knot" aria-hidden="true">${LCKit.kr.svg.knot}</i>
                <p class="s31-nt-kick">${esc(kickText(SEL0))}</p>
                <p class="s31-nt-note">${esc(r0.note)}</p>
                <p class="s31-nt-hint">${esc(COPY.hint)}</p>
                <span class="s31-seal" aria-hidden="true"><b>${COPY.stamp[0]}</b><b>${COPY.stamp[1]}</b></span><i class="s31-ring" aria-hidden="true"></i>
              </div>
            </div>
          </div>
          <button class="k-pill k-pill--inline s31-pill k-up" style="--d:1400ms;--k-dy:2.56cqw" type="button">${esc(COPY.pill)}</button>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const R = !!ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const locks = Array.from(el.querySelectorAll('.s31-lock'));
      const wrap = $('.s31-locks');
      const note = $('.s31-note'), seal = $('.s31-seal'), kick = $('.s31-nt-kick'), text = $('.s31-nt-note');
      const ring = $('.s31-ring'), scene = $('.s31');
      /* ambient: a few cherry petals drifting behind the fence (kit hides them in reduced motion) */
      if (!R) LCKit.kr.petals(scene, { n: 10, kind: 'cherry', seed: 31, size: [1.8, 3.2], dur: [10, 15], z: 0 });
      /* payoff helpers: confetti from the centre of a node (layout read once, at the moment of the hit) */
      const at = (node) => { const r = node.getBoundingClientRect(), b = el.getBoundingClientRect();
        return { x: ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - b.top) / b.height * 100).toFixed(1) + '%' }; };
      const sealHit = () => { if (R) return; play(ring, 'is-go'); LCKit.kr.burst(el, Object.assign(at(seal), { n: 18, kind: 'petal', spread: 26, ctx })); };
      const fill = (k) => { if (!ROWS[k]) return; kick.textContent = kickText(k); text.textContent = ROWS[k].note; };
      let sel = SEL0, swapId = null, slamId = null, soundId = null;

      /* local clock: ctx.frame stops on pause; this one also stops while the screen is held */
      let lt = 0;
      const queue = [];
      const after = (fn, ms) => { const o = { at: lt + ms, fn }; queue.push(o); return o; };
      const cancel = (o) => { const i = queue.indexOf(o); if (i >= 0) queue.splice(i, 1); };
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      ctx.frame((dt) => {
        if (ctx.holding) return;
        lt += dt;
        for (let i = 0; i < queue.length; i++) if (queue[i].at <= lt) { const o = queue.splice(i--, 1)[0]; o.fn(); }
      });

      if (R) wrap.classList.add('is-settled');
      else {
        T.drops.forEach((t0, k) => { if (locks[k]) after(() => ctx.sfx('click', { gain: 0.8 }), t0 + 260); });   // each lock clicks onto the rail
        after(() => wrap.classList.add('is-settled'), T.settle);
      }

      /* restart a class-driven animation */
      const play = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

      function choose(k) {
        if (k === sel) return;
        sel = k;
        wrap.classList.add('is-settled', 'is-live');
        locks.forEach((l, j) => { l.classList.toggle('is-sel', j === k); l.setAttribute('aria-pressed', String(j === k)); });
        ctx.sfx('click', { gain: 0.9 });
        if (R) { fill(k); seal.className = 's31-seal is-shown'; return; }
        play(locks[k], 'do-swing');
        LCKit.kr.burst(el, Object.assign(at(locks[k].querySelector('.s31-lk-body')), { n: 14, kind: 'spark', spread: 18, colors: ['#F2BE3C', '#FFF4D6', '#F08CAB'], ctx }));
        cancel(swapId); cancel(slamId); cancel(soundId);
        note.classList.remove('is-new'); play(note, 'is-out');
        swapId = after(() => {
          fill(k);
          note.classList.remove('is-out'); play(note, 'is-new');
          seal.className = 's31-seal is-armed';
        }, T.swap);
        slamId = after(() => { seal.className = 's31-seal'; play(seal, 'is-slam'); after(sealHit, 150); }, T.slam);
        soundId = after(() => ctx.sfx('stamp'), T.slam + T.slamDur);
      }
      locks.forEach((l, k) => l.addEventListener('click', () => { if (!ctx.paused) choose(k); }));

      /* entrance seal: thud when it lands */
      if (!R) { soundId = after(() => ctx.sfx('stamp'), T.stamp0 + T.slamDur); after(sealHit, T.stamp0 + 150); }

      $('.s31-pill').addEventListener('click', () => { if (!ctx.paused) ctx.done(); });
    },
  });
})();
