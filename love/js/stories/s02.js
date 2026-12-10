/* Love Cupido · Retrospectiva · tela 02 · "Minutos de nós"
   Todos os minutos desde o dia 1, ao vivo. Sete tambores de caça-níquel caem como riscos vermelhos,
   giram 2 a 5 voltas e travam um a um, da esquerda para a direita (125 ms entre eles), cada um com um
   clique; quando o último trava, o número inteiro bate no chão. Depois: a legenda, o selo giratório
   com o coração que enche a cada minuto real, e a nota que transforma o número numa data.
   Tempos medidos na referência (spec story-02.md, t = 0 no início da onda). */
(() => {
  'use strict';

  const COPY = {
    title: 'Minutos de nós',
    kicker: 'O relógio de vocês',
    lead: 'Desde aquela terça,\nvocês já somaram',
    unit: 'Minutos de nós',
    unitOne: 'Minuto de nós',
    band: 'Minuto a minuto',
    ring: 'Ainda contando ✦ Bia & Léo ✦ ',
    plus: '+1 minuto de nós',
    // footnote: the next round million if it is close, otherwise the last one already lived
    sayNext: (m, when, time) => `O minuto <b>${m}</b> cai ${when}, às ${time}. Já tem plano?`,
    sayPast: (m, when, time) => `O minuto <b>${m}</b> de vocês foi ${when}, às ${time}.`,
  };

  // timeline (ms from t = 0), reference clean run
  const LINE_DROP = [500, 660, 820];        // line falls in as a stretched streak
  const LINE_ROLL = [620, 780, 935];        // its strips start spinning
  const LAND0 = 1450, LAND_STEP = 125;      // digit k lands at 1450 + 125 k
  const DETENT = 170;                       // detent click after landing
  const LOOPS = [2, 3, 3, 4, 4, 5, 5, 5, 5];
  const THUD = 2560, THUD_STEP = 18, SLAM = 2400;
  const DROP_SFX = [589, 762, 911];

  const HEART = 'M12 21.2S2.6 15.3 2.6 8.6A5 5 0 0 1 12 6.1a5 5 0 0 1 9.4 2.5c0 6.7-9.4 12.6-9.4 12.6z';
  const WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nf = (n) => Number(n).toLocaleString('pt-BR');
  const pad = (n) => String(n).padStart(2, '0');
  let uid = 0;

  // speed profile of cubic-bezier(.4,0,.12,1) (slope at x = .1 .2 .27 .4 .5 .6 .8), max 3.19 at x = .27
  const SLOPE = [0.62, 2.12, 3.19, 1.77, 1.04, 0.64, 0.22];

  function startOf(d) { return (d && d.start instanceof Date) ? d.start : new Date(2023, 2, 14, 21, 30); }
  // instante real do dia 1 (fuso da cidade); o relógio ao vivo conta a partir dele, como d.n.minutes
  function instantOf(d) { return (d && d.startInstant instanceof Date) ? d.startInstant : startOf(d); }
  function minutesNow(d) { return Math.max(0, Math.floor((Date.now() - instantOf(d).getTime()) / 6e4)); }
  // relógio de parede da cidade num instante (para mostrar o dia/hora do minuto redondo)
  function wallAt(d, t) {
    const G = window.LCGiftDerive, tz = d && d.dayOne && d.dayOne.tz;
    if (G && tz && d.startInstant instanceof Date) {
      const w = G.wallClock(new Date(t), tz);
      return new Date(w.y, w.m - 1, w.d, w.h, w.mi);
    }
    return new Date(startOf(d).getTime() + (t - instantOf(d).getTime()));
  }
  // "Desde aquela terça," / "Desde aquele sábado," — dia da semana do dia 1 (d.n.dayOne)
  function leadText(d) {
    const wd = d && d.n && d.n.dayOne && d.n.dayOne.weekdayShort;
    if (!wd) return COPY.lead;
    return `Desde ${/^(sábado|domingo)$/.test(wd) ? 'aquele' : 'aquela'} ${wd},\nvocês já somaram`;
  }
  // selo giratório: "Ainda contando ✦ Ana & Rui ✦ " — nomes longos viram primeiros nomes e a letra encolhe para caber na volta
  function ringText(d) {
    const c = (d && d.couple) || {};
    if (!d || !d.custom || !c.from) return { text: COPY.ring, fs: 10.6 };
    const first = (s) => String(s || '').trim().split(/\s+/)[0];
    let names = c.names || `${c.from} & ${c.to}`;
    if (names.length > 13) names = `${first(c.from)} & ${first(c.to)}`;
    const text = `Ainda contando ✦ ${names} ✦ `;
    const len = Array.from(text).length, ref = Array.from(COPY.ring).length;
    return { text, fs: len > ref ? +(10.6 * ref / len).toFixed(2) : 10.6 };
  }

  function sayText(d, minutes) {
    const start = instantOf(d).getTime();
    const step = minutes >= 1e6 ? 1e6 : 1e5;
    const next = Math.ceil((minutes + 1) / step) * step;
    const nextAt = new Date(start + next * 6e4);
    const useNext = nextAt - Date.now() <= 60 * 864e5 || minutes < step;
    const m = useNext ? next : Math.floor(minutes / step) * step;
    const at = wallAt(d, useNext ? +nextAt : start + m * 6e4);
    const wd = WD[at.getDay()], fem = at.getDay() > 0 && at.getDay() < 6;
    const day = at.getDate() === 1 ? '1º' : at.getDate();
    const date = `<b>${wd}, ${day} de ${MES[at.getMonth()]} de ${at.getFullYear()}</b>`;
    const time = `${pad(at.getHours())}h${pad(at.getMinutes())}`;
    return useNext ? COPY.sayNext(nf(m), (fem ? 'numa ' : 'num ') + date, time)
      : COPY.sayPast(nf(m), (fem ? 'numa ' : 'num ') + date, time);
  }

  // "1.962.720" -> [["1","."],["9","6","2","."],["7","2","0"]]
  function numberHTML(minutes) {
    const groups = nf(minutes).split('.');
    let k = 0;
    const lines = groups.map((g, li) => {
      const drop = LINE_DROP[Math.min(li, 2)] + Math.max(0, li - 2) * 160;
      const roll = LINE_ROLL[Math.min(li, 2)] + Math.max(0, li - 2) * 155;
      const reels = Array.from(g).map((ch) => {
        const target = +ch, loops = LOOPS[Math.min(k, LOOPS.length - 1)];
        const n = loops * 10 + target;
        const land = LAND0 + LAND_STEP * k;
        const dur = land - roll;
        const avg = n / (dur / 1000);
        const s = SLOPE.map((sl) => (1 + Math.min(0.5, 0.004 * avg * sl)).toFixed(3));
        let cells = '';
        for (let j = 0; j <= n; j++) cells += `<span>${j % 10}</span>`;
        const html = `<span class="m-reel" style="--rd:${roll}ms;--rt:${dur}ms;--n:${n};--dt:${land + DETENT}ms;` +
          s.map((v, i) => `--s${i + 1}:${v}`).join(';') + `" data-d="${target}"><span class="m-drum"><span class="m-det"><span class="m-strip">${cells}</span></span></span></span>`;
        k++;
        return html;
      }).join('');
      const sep = li < groups.length - 1 ? '<span class="m-sep">.</span>' : '';
      return `<span class="m-line" style="--ld:${drop}ms"><span class="m-thud" style="--td:${THUD + THUD_STEP * li}ms">${reels}${sep}</span></span>`;
    });
    return { html: lines.join(''), digits: k };
  }

  function bandHTML() {
    const one = `<span class="m-band__t">${esc(COPY.band)}<i class="m-band__h" aria-hidden="true">♥</i></span>`;
    return one + one;
  }

  LCStories.define('s02', {
    title: COPY.title,
    duration: 9500,
    bg: '#FBF1E6', ink: '#17090D', tone: 'dark',
    controls: 'pause',
    kitTone: 'cream',

    html(d) {
      const minutes = (d && d.n && d.n.minutes) || minutesNow(d);
      const num = numberHTML(minutes);
      const id = 'm-hc-' + (++uid);
      const K = window.LCKit;
      const leadT = leadText(d);
      const lead = K ? K.wordsHTML(leadT) : esc(leadT).replace(/\n/g, '<br>');
      const ring = ringText(d);
      return `
        <div class="m-cam">
          <div class="m-band" aria-hidden="true"><div class="m-band__in">${bandHTML()}</div></div>
          <div class="m-frame">
            <p class="m-kick k-kicker">${esc(COPY.kicker)}</p>
            <h2 class="m-lead k-head k-words" style="--wd:190ms;--ws:47ms;--k-wdur:750ms" aria-label="${esc(leadT.replace('\n', ' '))}">${lead}</h2>
            <div class="m-mid">
              <p class="m-num" role="img" aria-label="${nf(minutes)} minutos, contando ao vivo">${num.html}</p>
              <p class="m-unit"><span class="m-unit__in">${esc(minutes === 1 ? COPY.unitOne : COPY.unit)}</span></p>
            </div>
            <div class="m-foot">
              <div class="m-badge" aria-hidden="true">
                <svg class="m-ring" viewBox="0 0 100 100"><path id="${id}-r" d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" fill="none"/>
                  <text font-size="${ring.fs}" textLength="241.4" lengthAdjust="spacing"><textPath href="#${id}-r">${esc(ring.text)}</textPath></text></svg>
                <svg class="m-heart" viewBox="0 0 24 24">
                  <defs><clipPath id="${id}"><path d="${HEART}"/></clipPath></defs>
                  <path class="m-heart__back" d="${HEART}"/>
                  <g clip-path="url(#${id})"><g class="m-heart__lvl"><path class="m-heart__wave" d="M-12 0q1.5-.9 3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0V26H-12z"/></g></g>
                  <path class="m-heart__line" d="${HEART}"/>
                </svg>
              </div>
              <p class="m-say">${sayText(d, minutes)}</p>
            </div>
          </div>
        </div>`;
    },

    enter(el, ctx) {
      const K = window.LCKit ? LCKit.init(ctx, el) : null;
      const band = el.querySelector('.m-band__in');
      if (K) K.marquee(band, { dir: 'up', speed: 47.2 });

      const reels = Array.from(el.querySelectorAll('.m-reel'));
      const lvl = el.querySelector('.m-heart__lvl');
      const foot = el.querySelector('.m-foot');
      let shown = +reels.map((r) => r.dataset.d).join('') || 0;

      // sound on every physical beat of the machine
      if (!ctx.reduced) {
        DROP_SFX.slice(0, el.querySelectorAll('.m-line').length).forEach((ms) => ctx.later(() => ctx.sfx('thud', { gain: 0.5 }), ms));
        reels.forEach((r, k) => ctx.later(() => ctx.sfx('click', { gain: 0.7 + 0.6 * k / Math.max(1, reels.length - 1) }), LAND0 + LAND_STEP * k + DETENT));   // crescendo per digit
        ctx.later(() => ctx.sfx('slam'), SLAM);
      }

      // heart fills over each real minute
      const level = (snap) => {
        const s = new Date().getSeconds();
        if (snap) lvl.classList.add('is-snap');
        lvl.style.translate = `0 ${(21.7 - 0.3 * s).toFixed(2)}px`;
        if (snap) ctx.later(() => lvl.classList.remove('is-snap'), 60);
      };
      level(true);

      // live minute: roll only the digits that changed (+1, carries roll too), "+1" floats up
      function tick() {
        const m = minutesNow(ctx.d);
        level(false);
        if (m <= shown) return;
        const digits = String(m).padStart(reels.length, '0');
        if (digits.length !== reels.length) { shown = m; return; }
        reels.forEach((r, i) => {
          const nd = +digits[i], od = +r.dataset.d;
          if (nd === od) return;
          r.dataset.d = nd;
          const det = r.querySelector('.m-det');
          det.innerHTML = `<span class="m-strip is-tick"><span>${od}</span><span>${nd}</span></span>`;
          r.classList.add('is-ticked');
        });
        el.querySelector('.m-num').setAttribute('aria-label', `${nf(m)} minutos, contando ao vivo`);
        const unitEl = el.querySelector('.m-unit__in');
        if (unitEl) unitEl.textContent = m === 1 ? COPY.unitOne : COPY.unit;
        shown = m;
        level(true);
        const p = document.createElement('span');
        p.className = 'm-plus'; p.setAttribute('aria-hidden', 'true'); p.textContent = COPY.plus;
        foot.appendChild(p);
        ctx.later(() => p.remove(), 2100);
        ctx.sfx('click', { gain: 0.7 });
      }
      // the entrance roll owns the digits until the slam; then the clock takes over
      ctx.later(() => { tick(); ctx.every(tick, 1000); }, SLAM + 400);
      ctx.every(() => { if (ctx.t < SLAM + 400) level(false); }, 1000);
    },
  });
})();
