/* Love Cupido · Retrospectiva · tela 02 · "Minutos de nós"
   Todos os minutos desde o dia 1, ao vivo. Sete tambores de caça-níquel caem como riscos vermelhos,
   giram 2 a 5 voltas e travam um a um, da esquerda para a direita (125 ms entre eles), cada um com um
   clique; quando o último trava, o número inteiro bate no chão. Depois: a legenda, o selo giratório
   com o coração que enche a cada minuto real, e a nota que transforma o número numa data.
   Tempos medidos na referência (spec story-02.md, t = 0 no início da onda). */
(() => {
  'use strict';

  const COPY = {
    title: '함께한 시간, 분으로',
    kicker: '우리 둘의 시계',
    lead: (wd) => `그 ${wd} 밤부터\n지금까지 우리는`,
    unit: '분을 함께했어',
    band: '1분 1초도 빠짐없이',
    ring: '아직도 세는 중 ✦ {names} ✦ ',
    plus: '+1분',
    aria: (n) => `${n}분, 실시간으로 세는 중`,
    // footnote: the next round million if it is close, otherwise the last one already lived
    sayNext: (m, date, time) => `우리의 <b>${m} 번째 1분</b>은 <b>${date}</b> ${String(time).replace(/ /g, '\u00A0')}에 찾아와. 그때 뭐 할래?`,
    sayPast: (m, date, time, josa) => `우리의 <b>${m} 번째 1분</b>은 <b>${date}</b> ${josa(time, '이었어/였어')}.`,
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
  const WD = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nf = (n) => Number(n).toLocaleString('ko-KR');
  // 2000000 -> '200만' (한국식 만 단위, 딱 떨어질 때만)
  const man = (n) => (n >= 1e4 && n % 1e4 === 0 ? nf(n / 1e4) + '만' : nf(n));
  const josa = (w, p) => (window.LCKit && LCKit.kr && LCKit.kr.josa ? LCKit.kr.josa(w, p) : w + p.split('/')[0]);
  const pad = (n) => String(n).padStart(2, '0');
  let uid = 0;

  // speed profile of cubic-bezier(.4,0,.12,1) (slope at x = .1 .2 .27 .4 .5 .6 .8), max 3.19 at x = .27
  const SLOPE = [0.62, 2.12, 3.19, 1.77, 1.04, 0.64, 0.22];

  function startOf(d) { return (d && d.start instanceof Date) ? d.start : new Date(2023, 2, 14, 21, 30); }
  // 1일의 실제 순간 (도시 시간대): 실시간 시계는 d.n.minutes와 같은 기준으로 센다
  function instantOf(d) { return (d && d.startInstant instanceof Date) ? d.startInstant : startOf(d); }
  function minutesNow(d) { return Math.max(0, Math.floor((Date.now() - instantOf(d).getTime()) / 6e4)); }
  // 어떤 순간의 그 도시 벽시계 (몇 번째 1분이 "언제"인지 보여줄 때)
  function wallAt(d, t) {
    const G = window.LCGiftDerive, tz = d && d.dayOne && d.dayOne.tz;
    if (d && d.custom && G && G.wallClock && tz) { const w = G.wallClock(new Date(t), tz); return new Date(w.y, w.m - 1, w.d, w.h, w.mi); }
    return new Date(startOf(d).getTime() + (t - instantOf(d).getTime()));
  }
  const partOfDay = (h) => (h < 5 ? '새벽' : h < 11 ? '아침' : h < 17 ? '낮' : h < 21 ? '저녁' : '밤');

  function sayText(d, minutes) {
    const start = instantOf(d).getTime();
    const step = minutes >= 1e6 ? 1e6 : 1e5;
    const next = Math.ceil((minutes + 1) / step) * step;
    const nextAt = start + next * 6e4;
    const useNext = nextAt - Date.now() <= 60 * 864e5 || minutes < step;
    const m = useNext ? next : Math.floor(minutes / step) * step;
    const at = wallAt(d, useNext ? nextAt : start + m * 6e4);
    const f = (d && d.fmt) || {};
    const date = f.long ? f.long(at) : `${at.getFullYear()}년 ${at.getMonth() + 1}월 ${at.getDate()}일`;
    const h = at.getHours(), mi = at.getMinutes();
    // 1일의 시간을 모르면 (구매자가 비워 둠) 분 단위 시각은 지어낸 숫자라 요일만
    const noTime = !!(d && d.custom && d.dayOne && d.dayOne.time === '');
    const time = WD[at.getDay()] + (noTime ? '' : ' ' + (f.time ? f.time(at) : `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${mi ? ' ' + mi + '분' : ''}`));
    return useNext ? COPY.sayNext(man(m), date, time) : COPY.sayPast(man(m), date, time, josa);
  }
  // 이름이 길면 반지 글자가 눌리지 않게 첫 단어 → 첫 음절
  function ringNames(c) {
    const first = (s) => String(s || '').trim().split(/\s+/)[0];
    let n = c.names || `${c.from} & ${c.to}`;
    if (Array.from(n).length > 11) n = `${first(c.from)} & ${first(c.to)}`;
    if (Array.from(n).length > 11) n = `${Array.from(first(c.from))[0] || ''} & ${Array.from(first(c.to))[0] || ''}`;
    return n;
  }

  // "1,962,720" -> [["1",","],["9","6","2",","],["7","2","0"]]
  function numberHTML(minutes) {
    const groups = nf(minutes).split(',');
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
      const sep = li < groups.length - 1 ? '<span class="m-sep">,</span>' : '';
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
      const wd = (d && d.n && d.n.dayOne && d.n.dayOne.weekday) || WD[startOf(d).getDay()];
      // 구매자 선물: 1일의 요일 + 시간대 (시간이 없으면 요일만)
      const leadTxt = !(d && d.custom) ? COPY.lead(wd)
        : (d.dayOne && d.dayOne.time) ? `그 ${wd} ${partOfDay(startOf(d).getHours())}부터\n지금까지 우리는` : `그 ${wd}부터\n지금까지 우리는`;
      const lead = K ? K.wordsHTML(leadTxt) : esc(leadTxt).replace(/\n/g, '<br>');
      const ring = COPY.ring.replace('{names}', d && d.custom ? ringNames(d.couple || {}) : (((d && d.couple) || {}).names || '하린 & 도윤'));
      return `
        <i class="m-paper" aria-hidden="true"></i>
        <div class="m-cam">
          <div class="m-band" aria-hidden="true"><div class="m-band__in k-shimmer" style="--sh-dur:5s;--sh-delay:1.6s">${bandHTML()}</div></div>
          <div class="m-frame">
            <p class="m-kick k-kicker">${esc(COPY.kicker)}</p>
            <h2 class="m-lead k-head k-words" style="--wd:190ms;--ws:47ms;--k-wdur:750ms" aria-label="${esc(leadTxt.replace('\n', ' '))}">${lead}</h2>
            <div class="m-mid">
              <p class="m-num" role="img" aria-label="${esc(COPY.aria(nf(minutes)))}">${num.html}</p>
              <p class="m-unit"><span class="m-unit__in">${esc(COPY.unit)}</span></p>
            </div>
            <div class="m-foot">
              <div class="m-badge" aria-hidden="true">
                <svg class="m-ring" viewBox="0 0 100 100"><path id="${id}-r" d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" fill="none"/>
                  <text font-size="10.6" textLength="241.4" lengthAdjust="spacing"><textPath href="#${id}-r">${esc(ring)}</textPath></text></svg>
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
        // MOTION PASS payoff: the number lands -> sparks off the digits; then 무궁화 petals drift over the hanji
        const kr = window.LCKit && LCKit.kr;
        if (kr && kr.burst) ctx.later(() => { const n = el.querySelector('.m-num'); if (!n || !ctx.current) return;
          const r = n.getBoundingClientRect(), b = el.getBoundingClientRect();
          kr.burst(el, { x: ((r.left + r.width * 0.45 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height * 0.6 - b.top) / b.height * 100).toFixed(1) + '%', n: 24, kind: 'ribbon', spread: 46, ctx }); }, SLAM + 60);
        if (kr && kr.petals) ctx.later(() => { if (ctx.current) kr.petals(el.querySelector('.m-cam'), { n: 10, kind: 'mg', seed: 52, size: [2.2, 3.8], dur: [8, 12], z: 1 }); }, 900);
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
        el.querySelector('.m-num').setAttribute('aria-label', COPY.aria(nf(m)));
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
