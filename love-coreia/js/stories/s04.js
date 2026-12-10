/* Love Cupido · stories · s04 "O amor em números"
   Um livro-caixa do amor: quatro linhas pautadas escritas uma depois da outra, num compasso de 420 ms
   (a régua risca, a tarja preta passa, o número sobe contando, o rótulo entra, a tarja carimba).
   Atrás, os mesmos números em contorno correm em duas faixas opostas, como se não coubessem na página.
   Por último, o selo laranja salta e começa a girar devagar, e a nota escrita à mão pisca o olho.
   Tempo: entradas em CSS (a partir de .is-in = t 0); contagens e sons num relógio JS (ctx.frame).
   Segurar a tela congela a cena inteira (relógio parado + CSS pausado). */
(() => {
  'use strict';

  /* ---------------------------------------------------------------- texto desta tela */
  const COPY = {
    kicker: (d) => `${d}부터 쓴 장부`,
    head: '연필로 꾹꾹 눌러 쓴\n우리의 숫자들',
    rows: [
      { key: 'dDay', label: '일째, 우리 둘' },
      { key: 'weekends', label: '번의 주말 데이트' },
      { key: 'moons', label: '번의 보름달 아래서' },
      { key: 'seasons', label: '번의 계절, 손잡고' },
    ],
    // 막 시작한 커플은 아직 주말·보름달·계절이 0: 0인 줄은 이미 흘러간 시간으로 바꾼다
    spare: [
      { key: 'hours', label: '시간, 나란히' },
      { key: 'minutes', label: '분, 같은 시계로' },
      { key: 'seconds', label: '초, 두근두근' },
    ],
    stamp: '참 잘했어요',
    note: '* 이 장부는 아직 쓰는 중이야',
  };

  /* ---------------------------------------------------------------- compasso (ms, referência medida) */
  const BEAT = 420;
  const R = { rule: 480, bar: 800, stamp: 870, count: 900, rise: 960, label: 1050, pop: 1815 };
  const COUNT_MS = 925, T_BLOOP = 2820;

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = (n) => String(n).padStart(2, '0');
  const valOf = (d, key) => Math.max(0, Math.round(+((d.n && d.n[key]) || 0)));
  function rowsOf(d) {
    const spare = COPY.spare.filter((r) => valOf(d, r.key) > 0);
    const list = COPY.rows.map((r) => (valOf(d, r.key) > 0 || !spare.length ? r : spare.shift()));
    const live = list.filter((r) => valOf(d, r.key) > 0);         // 그래도 0인 줄 (1일 = 오늘)은 장부에서 뺀다
    return live.length ? live : list.slice(0, 1);
  }
  const values = (d) => rowsOf(d).map((r) => valOf(d, r.key));

  /* selo: estrela de 16 pontas (raio interno .8) desenhada aqui */
  function burst(n, inner) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? 50 * inner : 50;
      pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
    }
    return pts.join(' ');
  }
  const HEART = 'M50 83C44 79 3 56 3 29.5C3 13.5 15 2.5 29 2.5C38.5 2.5 45.5 8 50 15.5C54.5 8 61.5 2.5 71 2.5C85 2.5 97 13.5 97 29.5C97 56 56 79 50 83Z';

  LCStories.define('s04', {
    title: '숫자로 보는 우리의 사랑',
    duration: 8600,
    bg: '#F5EDDD', ink: '#1B1714', tone: 'dark', kitTone: 'cream',

    html(d) {
      const v = values(d), f = LCKit.fmt;
      const sd = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const date = d.fmt && d.fmt.long ? d.fmt.long(sd) : `${sd.getFullYear()}.${pad(sd.getMonth() + 1)}.${pad(sd.getDate())}`;
      const ghost = (arr) => arr.map((x) => `<span>${f(x)}</span>`).join('');
      const list = rowsOf(d);
      const rows = list.map((r, i) => {
        const o = i * BEAT;
        return `
          <li class="s4-row" style="--t-rule:${R.rule + o}ms;--t-bar:${R.bar + o}ms;--t-rise:${R.rise + o}ms;--t-pop:${R.pop + o}ms">
            <i class="s4-rule" aria-hidden="true"></i>
            <span class="s4-chip k-shimmer" aria-hidden="true" style="--sh-dur:5s;--sh-delay:${(3.6 + i * 0.25).toFixed(2)}s"><i class="s4-bar"></i><span class="s4-mask"><span class="s4-size">${f(v[i])}</span><span class="s4-live" data-to="${v[i]}">0</span></span></span>
            <span class="s4-lab k-left" style="--d:${R.label + o}ms" aria-hidden="true">${esc(r.label)}</span>
            <span class="s4-sr">${f(v[i])}${esc(r.label)}</span>
          </li>`;
      }).join('');
      return `
      <div class="s4">
        <i class="s4-clock" aria-hidden="true"></i>
        <div class="k-head-block s4-head">
          <p class="k-kicker k-kicker--ink k-up" style="--d:50ms;--k-dy:2.05cqw">${esc(COPY.kicker(date))}</p>
          <h2 class="k-head k-words" style="--wd:150ms;--ws:55ms;--k-wdur:750ms" aria-label="${esc(COPY.head.replace('\n', ' '))}">${LCKit.wordsHTML(COPY.head)}</h2>
        </div>
        <div class="s4-band s4-band--a k-right" style="--d:350ms;--k-dx:15.4cqw;--k-dur:1.4s" aria-hidden="true"><div class="k-ghost s4-mq">${ghost(v)}</div></div>
        <ol class="s4-list">${rows}
          <li class="s4-end" aria-hidden="true" style="--t-rule:${R.rule + list.length * BEAT}ms"><i class="s4-rule"></i></li>
        </ol>
        <div class="s4-band s4-band--b k-left" style="--d:2480ms;--k-dx:15.4cqw;--k-dur:1.4s" aria-hidden="true"><div class="k-ghost s4-mq">${ghost(v.slice().reverse())}</div></div>
        <i class="s4-paper" aria-hidden="true"></i>
        <div class="s4-sticker" aria-hidden="true">
          <i class="k-hit-ring s4-ring" style="--d:3150ms"></i><i class="k-hit-ring s4-ring s4-ring--2" style="--d:3300ms"></i>
          <div class="s4-spring">
            <svg class="s4-seal" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" class="s4-seal__o"/><circle cx="50" cy="50" r="40.5" class="s4-seal__i"/>
              <path class="s4-seal__h" transform="translate(37 20) scale(.26)" d="${HEART}"/>
              <text class="s4-seal__t" x="50" y="55" text-anchor="middle" textLength="62" lengthAdjust="spacingAndGlyphs">${esc(COPY.stamp)}</text>
              <path class="s4-seal__s" d="M27 66q23 11 46 0"/>
            </svg>
          </div>
        </div>
        <p class="s4-note k-hand">${esc(COPY.note)}</p>
      </div>`;
    },

    enter(el, ctx) {
      const K = LCKit.init(ctx, el);
      const red = !!ctx.reduced;
      const bands = el.querySelectorAll('.s4-mq');
      if (bands[0]) K.marquee(bands[0], { dir: 'left', dur: 34, offset: 0.06 });
      if (bands[1]) K.marquee(bands[1], { dir: 'right', dur: 34, offset: 0.52 });

      /* contagens: 0 -> valor em 925 ms (expo-out da casa), uma por linha no compasso */
      const ease = LCKit.ease.out, f = LCKit.fmt;
      const counts = Array.from(el.querySelectorAll('.s4-live')).map((node, i) => ({ node, to: +node.dataset.to, at: R.count + i * BEAT, last: '' }));
      const events = [];
      counts.forEach((c, i) => {
        events.push([R.stamp + 20 + i * BEAT, () => ctx.sfx('stamp', { gain: 0.75 + 0.08 * i })]);   // the black bar stamps the row
      });
      events.push([T_BLOOP, () => ctx.sfx('pop', { gain: 0.7 })]);
      // MOTION PASS payoff: the "참 잘했어요" stamp hits -> thud + red/gold sparks around the seal
      if (!red && LCKit.kr && LCKit.kr.burst) events.push([3330, () => {
        ctx.sfx('stamp', { gain: 0.9 });
        const sk = el.querySelector('.s4-sticker'); if (!sk) return;
        const r = sk.getBoundingClientRect(), b = el.getBoundingClientRect();
        LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - b.top) / b.height * 100).toFixed(1) + '%', n: 18, kind: 'spark', spread: 30, colors: ['#C8283A', '#F2BE3C', '#E8455A'], ctx });
      }]);
      events.sort((a, b) => a[0] - b[0]);
      /* relógio = linha do tempo do CSS (animação infinita que começa com .is-in): contagem e tarjas sempre juntas */
      const clk = el.querySelector('.s4-clock');
      let clock = null;
      try { clock = clk && clk.getAnimations ? clk.getAnimations()[0] || null : null; } catch (e) { clock = null; }
      let ev = 0, T = 0;
      const paint = () => {
        counts.forEach((c) => {
          const p = red ? 1 : Math.max(0, Math.min(1, (T - c.at) / COUNT_MS));
          const s = f(Math.round(c.to * (p >= 1 ? 1 : ease(p))));
          if (s !== c.last) { c.node.textContent = s; c.last = s; }
        });
      };
      paint();
      ctx.on('hold', () => el.classList.add('is-hfz'));
      ctx.on('release', () => el.classList.remove('is-hfz'));
      ctx.frame((dt) => {
        if (ctx.holding) return;                  // segurar congela a cena
        if (!clock && clk && clk.getAnimations) clock = clk.getAnimations()[0] || null;
        const ct = clock ? clock.currentTime : null;
        T = ct != null && ct >= 0 ? +ct : T + dt;
        while (ev < events.length && events[ev][0] <= T) { const e = events[ev++]; if (T - e[0] < 120) e[1](); }
        if (T < R.count + 3 * BEAT + COUNT_MS + 50) paint();
      });
    },
  });
})();
