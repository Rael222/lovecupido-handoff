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
    kicker: (d) => `Desde ${d}`,
    head: 'A história de vocês,\nna ponta do lápis',
    rows: [
      { key: 'days', label: 'dias de nós dois', one: 'dia de nós dois' },
      { key: 'weekends', label: 'sábados a dois', one: 'sábado a dois' },
      { key: 'moons', label: 'vezes que a lua encheu', one: 'vez que a lua encheu' },
      { key: 'seasons', label: 'estações de mãos dadas', one: 'estação de mãos dadas' },
    ],
    // quem começou há pouco ainda não tem lua cheia/estação/sábado: a linha zerada dá lugar a uma conta que já andou
    spare: [
      { key: 'hours', label: 'horas lado a lado', one: 'hora lado a lado' },
      { key: 'minutes', label: 'minutos de nós', one: 'minuto de nós' },
      { key: 'seconds', label: 'segundos juntinhos', one: 'segundo juntinho' },
    ],
    note: '* e a conta segue aberta',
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
    const list = COPY.rows.map((r) => (valOf(d, r.key) > 0 || !spare.length ? r : spare.shift()))
      .map((r) => { const v = valOf(d, r.key); return { key: r.key, v, label: v === 1 ? r.one : r.label }; });
    const live = list.filter((r) => r.v > 0);                 // linha zerada que sobrou (dia 1 = hoje) sai do livro-caixa
    return live.length ? live : list.slice(0, 1);
  }
  const values = (d) => rowsOf(d).map((r) => r.v);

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
    title: 'O amor em números',
    duration: 8600,
    bg: '#FBF1E6', ink: '#17090D', tone: 'dark', kitTone: 'cream',

    html(d) {
      const v = values(d), f = LCKit.fmt;
      const sd = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const date = `${pad(sd.getDate())} · ${pad(sd.getMonth() + 1)} · ${sd.getFullYear()}`;
      const ghost = (arr) => arr.map((x) => `<span>${f(x)}</span>`).join('');
      const list = rowsOf(d);
      const rows = list.map((r, i) => {
        const o = i * BEAT;
        return `
          <li class="s4-row" style="--t-rule:${R.rule + o}ms;--t-bar:${R.bar + o}ms;--t-rise:${R.rise + o}ms;--t-pop:${R.pop + o}ms">
            <i class="s4-rule" aria-hidden="true"></i>
            <span class="s4-chip" aria-hidden="true"><i class="s4-bar"></i><span class="s4-mask"><span class="s4-size">${f(v[i])}</span><span class="s4-live" data-to="${v[i]}">0</span></span></span>
            <span class="s4-lab k-left" style="--d:${R.label + o}ms" aria-hidden="true">${esc(r.label)}</span>
            <span class="s4-sr">${f(v[i])} ${esc(r.label)}</span>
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
        <div class="s4-sticker" aria-hidden="true">
          <div class="s4-spring">
            <svg class="s4-burst k-spin" viewBox="0 0 100 100"><polygon points="${burst(16, 0.8)}"/><circle cx="50" cy="50" r="31.5"/></svg>
            <svg class="s4-heart" viewBox="0 0 100 86"><path d="${HEART}"/></svg>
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
