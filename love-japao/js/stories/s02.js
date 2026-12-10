/* Love Cupido · Retrospectiva · tela 02 · ふたりの時間 (edição japonesa)
   Todos os minutos desde o dia 1, ao vivo, escritos à japonesa: 「196万3443分」. Sete tambores de
   caça-níquel caem como riscos de 紅, giram 2 a 5 voltas e travam um a um, da esquerda para a direita
   (125 ms entre eles), cada um com um clique; quando o último trava, o número inteiro bate no chão.
   Depois: a legenda, o selo (円相 + anel de texto girando + flor de sakura que enche a cada minuto real)
   e a nota que transforma o número numa data. Faixa vertical 縦書き 「一分一秒、ふたりで」 à direita.
   Tempos medidos na referência (spec story-02.md, t = 0 no início da onda). */
(() => {
  'use strict';

  const COPY = {
    title: 'ふたりの時間',
    kicker: 'ふたりの時計',
    lead: 'あの火曜日の夜から、\nふたりで重ねた時間は',
    unit: 'いまも一分ずつ、増えていく',
    band: '一分一秒、ふたりで',
    ring: 'いまも、ふたりの時を刻んでいます・ゆい＆はると・',
    plus: '＋1分',
    aria: (n) => `${n}分、いまも数えています`,
    // footnote: the next round milestone if it is close, otherwise the last one already lived
    // <wbr> = where a line may break (the note uses word-break: keep-all, so phrases stay whole)
    sayNext: (m, date, time) => `ふたりの<wbr><b>${m}分目</b>は、<wbr>${date}の<wbr>${time}。<wbr>その瞬間も、<wbr>となりに<wbr>いようね。`,
    sayPast: (m, date, time) => `ふたりの<wbr><b>${m}分目</b>は、<wbr>${date}の<wbr>${time}<wbr>だったよ。`,
  };

  // timeline (ms from t = 0), reference clean run
  const LINE_DROP = [500, 660, 820];        // line falls in as a stretched streak
  const LINE_ROLL = [620, 780, 935];        // its strips start spinning
  const LAND0 = 1450, LAND_STEP = 125;      // digit k lands at 1450 + 125 k
  const DETENT = 170;                       // detent click after landing
  const LOOPS = [2, 3, 3, 4, 4, 5, 5, 5, 5];
  const THUD = 2560, THUD_STEP = 18, SLAM = 2400;
  const DROP_SFX = [589, 762, 911];

  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  const PETAL = 'M10 23.5C3.2 19 .2 11.6 3.1 5.2 4.6 1.8 8 1.2 10 4.3 12 1.2 15.4 1.8 16.9 5.2 19.8 11.6 16.8 19 10 23.5Z';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nf = (n) => Number(n).toLocaleString('ja-JP');
  const pad = (n) => String(n).padStart(2, '0');
  // 1963443 -> "196万3,443" (for text) · milestones: 2000000 -> "200万"
  const man = (n) => (n >= 1e4 ? Math.floor(n / 1e4) + '万' + (n % 1e4 ? nf(n % 1e4) : '') : nf(n));
  let uid = 0;

  // speed profile of cubic-bezier(.4,0,.12,1) (slope at x = .1 .2 .27 .4 .5 .6 .8), max 3.19 at x = .27
  const SLOPE = [0.62, 2.12, 3.19, 1.77, 1.04, 0.64, 0.22];

  function startOf(d) { return (d && d.start instanceof Date) ? d.start : new Date(2023, 2, 14, 21, 30); }
  // real instant of day one (city time zone, buyer gift); the live clock counts from it, like d.n.minutes
  function instantOf(d) { return (d && d.startInstant instanceof Date) ? d.startInstant : startOf(d); }
  function minutesNow(d) { return Math.max(0, Math.floor((Date.now() - instantOf(d).getTime()) / 6e4)); }
  // the city's wall clock at an instant (to show the day/time of the round minute)
  function wallAt(d, t) {
    const G = window.LCGiftDerive, tz = d && d.dayOne && d.dayOne.tzName;
    if (G && G.wallClock && tz && d.startInstant instanceof Date) {
      const w = G.wallClock(new Date(t), tz);
      return new Date(w.y, w.m - 1, w.d, w.h, w.mi);
    }
    return new Date(startOf(d).getTime() + (t - instantOf(d).getTime()));
  }
  // "あの火曜日の夜から、" — weekday and part of day of day one (buyer gift); the demo keeps the written line
  function leadText(d) {
    if (!d || !d.custom) return COPY.lead;
    const wd = (d.n && d.n.dayOne && d.n.dayOne.weekday) || '';
    const st = startOf(d), h = st.getHours();
    const part = !(d.dayOne && d.dayOne.time) ? '' : h < 4 ? '夜' : h < 11 ? '朝' : h < 17 ? '昼' : h < 19 ? '夕方' : '夜';
    return `あの${wd || '日'}${part ? 'の' + part : ''}から、\nふたりで重ねた時間は`;
  }
  // ring: "いまも、ふたりの時を刻んでいます・A＆B・" — long names shrink the letters to fit the circle
  function ringText(d) {
    const c = (d && d.couple) || {};
    if (!d || !d.custom || !c.a) return { text: COPY.ring, fs: 9.6 };
    const text = `いまも、ふたりの時を刻んでいます・${c.a}＆${c.b}・`;
    const len = Array.from(text).length, ref = Array.from(COPY.ring).length;
    return { text, fs: len > ref ? +(9.6 * ref / len).toFixed(2) : 9.6 };
  }

  function sayText(d, minutes) {
    const start = instantOf(d).getTime();
    const step = minutes >= 1e6 ? 1e6 : 1e5;
    const next = Math.ceil((minutes + 1) / step) * step;
    const nextAt = new Date(start + next * 6e4);
    const useNext = nextAt - Date.now() <= 60 * 864e5 || minutes < step;
    const m = useNext ? next : Math.floor(minutes / step) * step;
    const at = wallAt(d, useNext ? +nextAt : start + m * 6e4);
    const date = `<b>${at.getFullYear()}年${at.getMonth() + 1}月${at.getDate()}日（${WD[at.getDay()]}）</b>`;
    const time = `${at.getHours()}時${pad(at.getMinutes())}分`;
    return useNext ? COPY.sayNext(man(m), date, time) : COPY.sayPast(man(m), date, time);
  }

  // 1963443 -> line 1: reels 1 9 6 + 「万」, line 2: reels 3 4 4 3 + 「分」 (the odometer keeps the zeros)
  function numberHTML(minutes) {
    const hi = Math.floor(minutes / 1e4), lo = minutes % 1e4;
    const groups = hi > 0 ? [[String(hi), '万'], [String(lo).padStart(4, '0'), '分']] : [[String(lo), '分']];
    let k = 0;
    const lines = groups.map(([g, unit], li) => {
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
      const sep = `<span class="m-sep m-sep--${li}"><span>${unit}</span></span>`;
      return `<span class="m-line" style="--ld:${drop}ms"><span class="m-thud" style="--td:${THUD + THUD_STEP * li}ms">${reels}${sep}</span></span>`;
    });
    return { html: lines.join(''), digits: k };
  }

  function blossomPaths() {
    return [0, 1, 2, 3, 4].map((i) => `<path d="${PETAL}" transform="rotate(${i * 72}) translate(-10 -23.5)"/>`).join('');
  }

  function bandHTML() {
    const one = `<span class="m-band__t">${esc(COPY.band)}<i class="m-band__h" aria-hidden="true"><svg viewBox="-25 -25 50 50">${blossomPaths()}</svg></i></span>`;
    return one + one;
  }

  LCStories.define('s02', {
    title: COPY.title,
    duration: 9500,
    bg: '#F3ECDF', ink: '#171412', tone: 'dark',
    controls: 'pause',
    kitTone: 'cream',

    html(d) {
      const minutes = (d && d.n && d.n.minutes) || minutesNow(d);
      const num = numberHTML(minutes);
      const id = 'm-hc-' + (++uid);
      const K = window.LCKit;
      const leadT = leadText(d);
      const ring = ringText(d);
      const lead = K ? K.wordsHTML(leadT) : esc(leadT).replace(/\n/g, '<br>');
      const enso = K && K.enso ? K.enso({ size: '100%', seed: 11, start: -100, gap: 30, weight: 0.8, cls: 'm-enso', d: '2600ms', dur: '1.4s' }) : '';
      return `
        <div class="m-cam">
          <i class="wa-washi"></i>
          <div class="m-band" aria-hidden="true"><div class="m-band__in">${bandHTML()}</div></div>
          <div class="m-frame">
            <p class="m-kick k-kicker wa-ink-in" style="--d:120ms;--k-dur:1s">${esc(COPY.kicker)}</p>
            <h2 class="m-lead k-head k-words" style="--wd:190ms;--ws:60ms;--k-wdur:800ms" aria-label="${esc(leadT.replace('\n', ''))}">${lead}</h2>
            <div class="m-mid">
              <i class="m-pat wa-asanoha wa-patfade wa-reveal" aria-hidden="true" style="--d:1100ms;--rx:38%;--ry:50%"></i>
              <p class="m-num" role="img" aria-label="${esc(COPY.aria(man(minutes)))}">${num.html}</p>
              <p class="m-unit"><span class="m-unit__in">${esc(COPY.unit)}</span></p>
            </div>
            <div class="m-foot">
              <div class="m-badge" aria-hidden="true">
                <svg class="m-ring" viewBox="0 0 100 100"><path id="${id}-r" d="M50,50 m-41,0 a41,41 0 1,1 82,0 a41,41 0 1,1 -82,0" fill="none"/>
                  <text font-size="${ring.fs}" textLength="252" lengthAdjust="spacing"><textPath href="#${id}-r">${esc(ring.text)}</textPath></text></svg>
                <span class="m-enso-w">${enso}</span>
                <svg class="m-heart" viewBox="0 0 24 24">
                  <defs><clipPath id="${id}"><g transform="translate(12 12.6) scale(.45)">${blossomPaths()}</g></clipPath></defs>
                  <g class="m-heart__back" transform="translate(12 12.6) scale(.45)">${blossomPaths()}</g>
                  <g clip-path="url(#${id})"><g class="m-heart__lvl"><path class="m-heart__wave" d="M-12 0q1.5-.9 3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0t3 0V26H-12z"/></g></g>
                  <circle class="m-heart__c" cx="12" cy="12.6" r="1.5"/>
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
      if (K) K.marquee(band, { dir: 'up', speed: 30 });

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

      // the blossom fills over each real minute
      const level = (snap) => {
        const s = new Date().getSeconds();
        if (snap) lvl.classList.add('is-snap');
        lvl.style.translate = `0 ${(22.4 - 0.33 * s).toFixed(2)}px`;
        if (snap) ctx.later(() => lvl.classList.remove('is-snap'), 60);
      };
      level(true);

      // live minute: roll only the digits that changed (+1, carries roll too), 「＋1分」 floats up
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
        el.querySelector('.m-num').setAttribute('aria-label', COPY.aria(man(m)));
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
