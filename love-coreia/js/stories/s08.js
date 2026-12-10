/* Love Cupido · stories · s08 "1일의 계절" (A estação do dia 1) — edição coreana
   Uma janela redonda de hanok (월문, moldura de madeira com 창살) mostra a paisagem da estação. A data recua um
   ano inteiro de semana em semana (o dia da semana nunca muda); o cursor dá uma volta pelas quatro estações
   (estações meteorológicas coreanas: 봄 3~5, 여름 6~8, 가을 9~11, 겨울 12~2) e a paisagem da janela troca junto.
   Trava na estação do dia 1: no 봄 um galho de cerejeira floresce dentro da janela e pétalas caem pela cena.
   Depois: anel dourado, título sílaba a sílaba.
   Relógio local: pausa no hold e na pausa (o CSS da cena pausa junto, classe .is-held). */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (한국어) */
  const COPY = {
    title: '1일의 계절',
    kicker: '우리가 처음 만난 계절',
    head: (pos) => pos === 'end' ? '끝나가던' : pos === 'start' ? '이제 막 시작된' : '그날의 계절은',
    factsA: (day, name) => `${name}, ${day}번째 날`,
    factsB: (left, next, city) => left <= 15 ? ` · ${next}까지 ${left}일` : ` · ${city}`,
    since: (n) => n ? `그 뒤로 계절이 ${n}번 바뀌었어. 우린 그대로고.` : '우린 아직 그 계절 속이야.',
    aria: '둥근 한옥 창 너머, 벚꽃 가지에 꽃이 피어나',
    // 구매자 설정: 그 계절의 창 풍경 (i: 0 봄, 1 여름, 2 가을, 3 겨울)
    ariaBy: ['둥근 한옥 창 너머, 벚꽃 가지에 꽃이 피어나', '둥근 한옥 창 너머, 여름 해 아래 푸른 산', '둥근 한옥 창 너머, 단풍잎이 흩날리는 산', '둥근 한옥 창 너머, 눈 내리는 산'],
  };
  const KEY_I = { spring: 0, summer: 1, autumn: 2, winter: 3 };
  const NAMES = ['봄', '여름', '가을', '겨울'];

  /* ------------------------------------------------------------------ timeline (ms) */
  const T = {
    tick0: 740, tickDur: 1725,          // ticker: 52 semanas, bezier(.65,0,.4,1)
    lock: 2562,
  };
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
  const E_TICK = bezier(0.65, 0, 0.4, 1);

  /* ------------------------------------------------------------------ estações coreanas (= data.js seasonInfo) */
  // i: 0 봄, 1 여름, 2 가을, 3 겨울. Início à 0h do dia 1 do mês (봄 = 3/1 ...), como data.js
  const day0 = (y, m) => new Date(y, m, 1);
  function seasonStarts(y) { return [[3, day0(y - 1, 11)], [0, day0(y, 2)], [1, day0(y, 5)], [2, day0(y, 8)], [3, day0(y, 11)], [0, day0(y + 1, 2)]]; }
  let SOUTH = false;   // 남반구 (구매자의 도시): 같은 달 묶음, 계절은 반대 (data.js seasonInfo와 같음)
  function seasonAt(dt) {
    const s = seasonStarts(dt.getFullYear());
    for (let k = 0; k < 5; k++) {
      if (dt >= s[k][1] && dt < s[k + 1][1]) {
        const len = Math.round((s[k + 1][1] - s[k][1]) / DAY);
        return { i: SOUTH ? (s[k][0] + 2) % 4 : s[k][0], day: Math.floor((dt - s[k][1]) / DAY) + 1, frac: (dt - s[k][1]) / (s[k + 1][1] - s[k][1]), len };
      }
    }
    return { i: 0, day: 1, frac: 0, len: 92 };
  }
  function seasonsSince(from, to) {
    let n = 0;
    for (let y = from.getFullYear(); y <= to.getFullYear() + 1; y++) {
      seasonStarts(y).slice(1, 5).forEach(([, s]) => { if (s > from && s <= to) n++; });
    }
    return n;
  }

  /* ------------------------------------------------------------------ ícones das estações (SVG nosso) */
  const LINE = 'stroke:var(--ink);stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round';
  const ICON = [
    // 봄: 벚꽃 (pétalas com o entalhe)
    '<svg viewBox="0 0 40 40" aria-hidden="true"><g style="fill:var(--kr-pink);' + LINE + '">' +
      [0, 72, 144, 216, 288].map((a) => `<path d="M20 20C15.6 17 14.4 11 17 7.6L20 9.6 23 7.6C25.6 11 24.4 17 20 20Z" transform="rotate(${a} 20 20)"/>`).join('') +
      '</g><circle cx="20" cy="20" r="2.6" style="fill:#C8283A;stroke:none"/></svg>',
    // 여름: 수박 한 조각
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 15h30a15 15 0 0 1-30 0z" style="fill:#3E8E7E;' + LINE + '"/>' +
      '<path d="M8 15h24a12 12 0 0 1-24 0z" style="fill:#F06E7E;stroke:none"/><path d="M8 15h24" style="' + LINE + '"/>' +
      '<g style="fill:var(--ink)"><ellipse cx="15" cy="19.5" rx="1" ry="1.5"/><ellipse cx="20" cy="22" rx="1" ry="1.5"/><ellipse cx="25" cy="19.5" rx="1" ry="1.5"/></g></svg>',
    // 가을: 단풍잎
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l3 7 5-3-1 7 7-1-4 6 4 3-8 2 1 5-7-4-7 4 1-5-8-2 4-3-4-6 7 1-1-7 5 3z" style="fill:#D9502F;' + LINE + '"/>' +
      '<path d="M20 12v24" style="fill:none;' + LINE + '"/></svg>',
    // 겨울: 눈송이
    '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" style="fill:var(--kr-sky);stroke:none;opacity:.75"/><g style="fill:none;' + LINE + '">' +
      [0, 60, 120].map((a) => `<g transform="rotate(${a} 20 20)"><path d="M20 8v24"/><path d="M17 10.5l3 3 3-3M17 29.5l3-3 3 3"/></g>`).join('') + '</g></svg>',
  ];

  /* ------------------------------------------------------------------ a janela: paisagens + galho */
  // ridges of a 산수화 landscape (filled with currentColor; each season tints them)
  const HILLS = '<svg class="st08-hills" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M0 46C22 30 34 22 52 34S82 18 104 28 140 12 162 26 188 30 200 22V80H0Z" style="fill:currentColor;opacity:.42"/>' +
    '<path d="M0 62C18 52 36 46 60 56S98 42 124 52 168 44 200 50V80H0Z" style="fill:currentColor;opacity:.75"/></svg>';
  const SCENES = [
    `<div class="st08-scn st08-scn--0">${HILLS}</div>`,
    `<div class="st08-scn st08-scn--1"><i class="st08-sun"></i>${HILLS}</div>`,
    `<div class="st08-scn st08-scn--2">${HILLS}<i class="st08-leaf" style="--x:22%;--y:30%;--r:-20deg"></i><i class="st08-leaf" style="--x:64%;--y:20%;--r:35deg"></i><i class="st08-leaf" style="--x:44%;--y:44%;--r:10deg"></i></div>`,
    `<div class="st08-scn st08-scn--3">${HILLS}<i class="st08-snow"></i></div>`,
  ];
  // 벚꽃 branch: blossoms at fixed spots (they bloom one after another at the lock)
  function branchSVG() {
    const B = [[58, 64, 1.05], [92, 48, .95], [122, 70, 1.15], [146, 42, .85], [76, 96, .8], [162, 86, .9], [110, 104, .75], [38, 92, .7]];
    const flower = (x, y, s, k) => {
      let p = '';
      for (let a = 0; a < 360; a += 72) p += `<path d="M0 0C-5 -3.6 -6.4 -10 -3.4 -13.6L0 -11.4 3.4 -13.6C6.4 -10 5 -3.6 0 0Z" transform="rotate(${a})"/>`;
      return `<g class="st08-bl" style="--k:${k}" transform="translate(${x} ${y}) scale(${s})"><g class="st08-blin"><g class="st08-pt">${p}</g>` +
        '<circle r="2.6" class="st08-ctr"/><g class="st08-stm"><path d="M0 0L0 -6M0 0L5 -3.6M0 0L-5 -3.6M0 0L3.6 4.4M0 0L-3.6 4.4"/></g></g></g>';
    };
    return '<svg class="st08-branch" viewBox="0 0 200 200" aria-hidden="true">' +
      '<path class="st08-twig" d="M-6 122C30 108 56 86 84 74S132 58 150 44M84 74C92 88 104 98 112 104M58 92C66 82 70 70 58 64M120 64C132 70 150 80 162 86M150 44C156 36 164 32 170 30"/>' +
      '<g class="st08-buds"><circle cx="170" cy="30" r="2.6"/><circle cx="100" cy="62" r="2.2"/><circle cx="30" cy="112" r="2.4"/></g>' +
      B.map((b, k) => flower(b[0], b[1], b[2], k)).join('') + '</svg>';
  }
  // the 월문 frame: dark wood ring, 창살 lattice ticks, hanji inner line, jade 단청 thread
  function frameSVG() {
    let ticks = '';
    for (let i = 0; i < 36; i++) ticks += `<path d="M100 3.5V11" transform="rotate(${i * 10} 100 100)"/>`;
    return '<svg class="st08-frame" viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle cx="100" cy="100" r="95.5" style="fill:none;stroke:#4A2E22;stroke-width:9"/>' +
      `<g style="stroke:#7A5240;stroke-width:1.4">${ticks}</g>` +
      '<circle cx="100" cy="100" r="99.4" style="fill:none;stroke:#2E1C15;stroke-width:1.4"/>' +
      '<circle cx="100" cy="100" r="90.4" style="fill:none;stroke:#F5EDDD;stroke-width:2"/>' +
      '<circle cx="100" cy="100" r="88.6" style="fill:none;stroke:#3E8E7E;stroke-width:1"/></svg>';
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function info(d) {
    const ds = d.n && d.n.dayOne && d.n.dayOne.season;
    SOUTH = !!(d.custom && ds && ds.hemisphere === '남반구');
    const st = d.start, s = seasonAt(st);
    if (ds && ds.day) s.day = ds.day;               // data.js is the source of truth for "N번째 날"
    if (d.custom && ds && ds.key in KEY_I) s.i = KEY_I[ds.key];
    const left = s.len - s.day + 1;                  // dias até a próxima estação (contando o dia 1)
    const pos = left <= 15 ? 'end' : s.day <= 15 ? 'start' : 'mid';
    let now = (d.n && (d.custom ? d.n.nowWall : d.n.now)) || new Date();
    if (now < st) now = st;
    return { s, left, pos, word: (ds && ds.name) || NAMES[s.i], next: NAMES[(s.i + 1) % 4], since: seasonsSince(st, now) };
  }

  LCStories.define('s08', {
    title: COPY.title,
    duration: 7600,
    tone: 'dark',
    kitTone: 'coral',

    html(d) {
      const I = info(d);
      const city = (d.couple && d.couple.city) || '서울';
      const from = new Date(d.start.getTime() + 364 * DAY);
      const rowText = (I.word + ' ').repeat(10);
      const rows = [];
      const OFF = [-0.4, -1.6, -2.8, -0.9, -2.1];
      for (let k = 0; k < 5; k++) rows.push(`<div class="st08-row${k % 2 ? ' is-rev' : ''}" style="--o:${OFF[k]}em"><div class="st08-rt"><span>${rowText}</span><span>${rowText}</span></div></div>`);
      const slots = NAMES.map((n, i) => `<div class="st08-slot${i === I.s.i ? ' is-day' : ''}" style="--i:${i}"><i class="st08-ic">${ICON[i]}</i><b class="st08-nm">${n}</b></div>`).join('');
      const tracks = [0, 1, 2].map((i) => `<s class="st08-tr" style="--i:${i}"></s>`).join('');
      const wd = d.fmt.weekday(d.start);
      const spring = I.s.i === 0;
      return `
      <div class="st08-in${spring ? ' is-spring' : ''}">
        <div class="st08-ghost k-fade" aria-hidden="true">${rows.join('')}</div>
        <div class="st08-tilt"><div class="st08-float">
          <div class="st08-win" role="img" aria-label="${esc(d.custom ? COPY.ariaBy[I.s.i] : COPY.aria)}">
            <div class="st08-view">
              ${SCENES.join('')}
              ${spring ? branchSVG() : ''}
              <i class="st08-flash" aria-hidden="true"></i>
            </div>
            ${frameSVG()}
            <i class="st08-hitring" aria-hidden="true"></i>
          </div>
        </div></div>
        <p class="k-kicker st08-k k-up">${esc(COPY.kicker)}</p>
        <div class="st08-info">
          <p class="k-kicker k-kicker--over st08-head k-up">${esc(COPY.head(I.pos))}</p>
          <h2 class="k-title st08-title k-chars${[...I.word].length < 2 ? ' is-one' : ''}" aria-label="${esc(I.word)}">${LCKit.wordsHTML(I.word, { chars: true })}</h2>
          <p class="st08-facts k-up"><b>${esc(COPY.factsA(I.s.day, I.word))}</b><span>${esc(COPY.factsB(I.left, I.next, city))}</span></p>
          <p class="st08-date k-up" data-wd="${esc(wd)}">${esc(d.fmt.long(from) + ' ' + wd)}</p>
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
      const inner = el.querySelector('.st08-in');
      const tilt = el.querySelector('.st08-tilt');
      const dateEl = el.querySelector('.st08-date'), wd = dateEl.getAttribute('data-wd');
      const cars = el.querySelectorAll('.st08-car');
      const names = el.querySelectorAll('.st08-nm');
      const scenes = el.querySelectorAll('.st08-scn');
      const rowsEl = el.querySelectorAll('.st08-rt');
      const stage = ctx.stage || el;

      // falling 벚꽃 petals (only in spring; they show from the lock on)
      if (I.s.i === 0) {
        const pl = LCKit.kr.petals(inner, { n: 16, kind: 'cherry', seed: 8, colors: ['#FBE3EA', '#F6B9CB', '#FFF4F6', '#F4B6C6'], size: [2.2, 3.8], dur: [7, 11], z: 4 });
        pl.classList.add('st08-petals');
      }

      // ---- layout, read once (and on resize)
      let SW = 390;
      function measure() {
        const sr = stage.getBoundingClientRect(); SW = sr.width || 390;
        rowsEl.forEach((rt) => {
          const half = rt.firstElementChild ? rt.firstElementChild.offsetWidth : 0;
          if (half && SW) rt.style.setProperty('--dur', (half / (0.05 * SW)).toFixed(2) + 's');
        });
      }

      // ---- ticker + caret + window scene
      let lt = 0, lastShown = null, lastAct = -1, locked = false, lastTk = -1e9;
      const slotW = 18.85;   // cqw (centres 21.7 / 40.5 / 59.4 / 78.2)
      function placeCaret(dt) {
        const s = seasonAt(dt);
        const xc = (s.i + s.frac) * slotW;                 // cqw from lane left (= slot 0 left)
        const px = xc * SW / 100;
        const L = 4 * slotW * SW / 100;
        cars[0].style.transform = `translate3d(${px.toFixed(2)}px,0,0)`;
        cars[1].style.transform = `translate3d(${(px < L / 2 ? px + L : px - L).toFixed(2)}px,0,0)`;
        if (s.i !== lastAct) {
          names.forEach((n, i) => n.classList.toggle('is-on', i === s.i));
          scenes.forEach((n, i) => n.classList.toggle('is-on', i === s.i));
          lastAct = s.i;
        }
      }
      function step(t) {
        const p = reduced ? 1 : E_TICK((t - T.tick0) / T.tickDur);
        const cont = 364 * (1 - p);
        const shown = 7 * Math.ceil(52 * (1 - p) - 1e-9);
        if (shown !== lastShown && lastShown !== null && !reduced && t - lastTk > 45) { lastTk = t; ctx.sfx('tick', { gain: 0.32 }); }   // a soft tick per week
        if (shown !== lastShown) { lastShown = shown; dateEl.textContent = d.fmt.long(new Date(start.getTime() + shown * DAY)) + ' ' + wd; }
        placeCaret(new Date(start.getTime() + cont * DAY));
        if (!locked && t >= (reduced ? 0 : T.lock)) {
          locked = true; inner.classList.add('is-bloom');
          if (!reduced) {
            ctx.sfx('chime', { gain: 0.8 });
            // payoff: a puff of petals out of the window
            const win = el.querySelector('.st08-win'), r0 = el.getBoundingClientRect(), r = win.getBoundingClientRect();
            if (r0.width && r.width) LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - r0.left) / r0.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - r0.top) / r0.height * 100).toFixed(1) + '%',
              n: 24, kind: I.s.i === 0 ? 'petal' : 'ribbon', spread: 44, ctx });
          }
        }
      }

      // ---- tilt: pointer (window) or device orientation, smoothed (tau 250 ms); keeps going during hold
      let ry = 0, rx = 0, try_ = 0, trx = 0;
      const onMove = (e) => {
        const w = window.innerWidth || SW, h = window.innerHeight || 844;
        try_ = (0.5 - e.clientX / w) * 7.4; trx = (0.5 - e.clientY / h) * 7.4;
      };
      const onTilt = (e) => {
        if (e.gamma == null || e.beta == null) return;
        try_ = -Math.max(-1, Math.min(1, e.gamma / 30)) * 3.7;
        trx = -Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 3.4;
      };
      const onResize = () => measure();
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
