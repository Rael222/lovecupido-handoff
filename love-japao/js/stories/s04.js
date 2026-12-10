/* Love Cupido · stories · s04 「数字で見る、ふたりの愛」 (edição japonesa: 大福帳 — papel 和紙 pautado, tarjas de
   印泥 (vermelhão gasto) no lugar das pretas, contadores 日/回, numerais kanji fantasmas, o 印鑑 結・陽 carimba no fim)
   Original: "O amor em números"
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
    title: '数字で見る、ふたりの愛',
    kicker: (d) => `${d}から`,
    head: 'ふたりの物語を、\n帳簿につけてみた。',
    rows: [
      { key: 'days', ctr: '日', label: 'を、ふたりで' },
      { key: 'weekends', ctr: '回', label: 'の週末を、いっしょに' },
      { key: 'moons', ctr: '回', label: '、満月を見上げた' },
      { key: 'seasons', ctr: '回', label: '、季節がめぐった' },
    ],
    // a couple that started recently has no full moon / season / weekend yet: the zero row gives way to a count that moved
    spare: [
      { key: 'hours', ctr: '時間', label: 'を、となりで' },
      { key: 'minutes', ctr: '分', label: 'を、ふたりで重ねた' },
      { key: 'seconds', ctr: '秒', label: 'を、いっしょに' },
    ],
    sealLabel: (k) => `${k.join('・')}の印`,
    note: '※ この勘定は、まだまだ続く。',
  };
  // 1363 -> 千三百六十三 (decorative ghost numerals)
  const KD = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function kan(n) {
    n = Math.floor(n);
    if (n === 0) return '〇';
    if (n >= 1e4) return Math.floor(n / 1e4) + '万' + (n % 1e4 ? kan(n % 1e4) : '');
    let s = '';
    [[1000, '千'], [100, '百'], [10, '十']].forEach(([v, u]) => { const q = Math.floor(n / v); if (q) { s += (q > 1 ? KD[q] : '') + u; n %= v; } });
    return s + KD[n];
  }

  /* ---------------------------------------------------------------- compasso (ms, referência medida) */
  const BEAT = 420;
  const R = { rule: 480, bar: 800, stamp: 870, count: 900, rise: 960, label: 1050, pop: 1815 };
  const COUNT_MS = 925, T_BLOOP = 2820;

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = (n) => String(n).padStart(2, '0');
  const valOf = (d, key) => Math.max(0, Math.round(+((d.n && d.n[key]) || 0)));
  function rowsOf(d) {
    const spare = COPY.spare.filter((r) => valOf(d, r.key) > 0);
    const list = COPY.rows.map((r) => (valOf(d, r.key) > 0 || !spare.length ? r : spare.shift()))
      .map((r) => ({ key: r.key, v: valOf(d, r.key), ctr: r.ctr, label: r.label }));
    const live = list.filter((r) => r.v > 0);                 // a zero row left over (day one = today) leaves the ledger
    return live.length ? live : list.slice(0, 1);
  }
  const values = (d) => rowsOf(d).map((r) => r.v);

  LCStories.define('s04', {
    title: COPY.title,
    duration: 8600,
    bg: '#F3ECDF', ink: '#171412', tone: 'dark', kitTone: 'cream',

    html(d) {
      const v = values(d), f = LCKit.fmt;
      const sd = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const date = `${sd.getFullYear()}年${sd.getMonth() + 1}月${sd.getDate()}日`;
      const ghost = (arr) => arr.map((x) => `<span>${kan(x[0])}<small>${x[1]}</small></span>`).join('');
      const list = rowsOf(d);
      const gv = list.map((r) => [r.v, r.ctr]);
      const kj = (d.couple && d.couple.kanji && d.couple.kanji.length ? d.couple.kanji : ['結', '陽']).slice(0, 2);
      const seal = LCKit.hanko ? LCKit.hanko(kj, { size: 'min(calc(21 * var(--k-fs)), 10.5cqh)', cls: 's4-seal wa-stamp', rot: -8, d: '2780ms', label: COPY.sealLabel(kj) }) : '';
      const rows = list.map((r, i) => {
        const o = i * BEAT;
        return `
          <li class="s4-row" style="--t-rule:${R.rule + o}ms;--t-bar:${R.bar + o}ms;--t-rise:${R.rise + o}ms;--t-pop:${R.pop + o}ms">
            <i class="s4-rule" aria-hidden="true"></i>
            <span class="s4-chip" aria-hidden="true"><i class="s4-bar"></i><span class="s4-mask"><span class="s4-size">${f(v[i])}</span><span class="s4-live" data-to="${v[i]}">0</span></span></span>
            <span class="s4-lab k-left" style="--d:${R.label + o}ms" aria-hidden="true"><b class="s4-ctr">${esc(r.ctr)}</b>${esc(r.label)}</span>
            <span class="s4-sr">${f(v[i])}${esc(r.ctr + r.label)}</span>
          </li>`;
      }).join('');
      return `
      <div class="s4">
        <i class="s4-clock" aria-hidden="true"></i>
        <i class="wa-washi" aria-hidden="true"></i>
        <i class="s4-ruled" aria-hidden="true"></i>
        <div class="k-head-block s4-head">
          <p class="k-kicker k-kicker--ink wa-ink-in" style="--d:80ms;--k-dur:1s">${esc(COPY.kicker(date))}</p>
          <h2 class="k-head k-words" style="--wd:150ms;--ws:55ms;--k-wdur:750ms" aria-label="${esc(COPY.head.replace('\n', ''))}">${LCKit.wordsHTML(COPY.head)}</h2>
        </div>
        <div class="s4-band s4-band--a k-right" style="--d:350ms;--k-dx:15.4cqw;--k-dur:1.4s" aria-hidden="true"><div class="k-ghost s4-mq">${ghost(gv)}</div></div>
        <ol class="s4-list">${rows}
          <li class="s4-end" aria-hidden="true" style="--t-rule:${R.rule + list.length * BEAT}ms"><i class="s4-rule"></i></li>
        </ol>
        <div class="s4-band s4-band--b k-left" style="--d:2480ms;--k-dx:15.4cqw;--k-dur:1.4s" aria-hidden="true"><div class="k-ghost s4-mq">${ghost(gv.slice().reverse())}</div></div>
        <div class="s4-sticker">${seal}</div>
        <p class="s4-note k-hand wa-ink-in" style="--d:3150ms;--k-dur:1.2s">${esc(COPY.note)}</p>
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
