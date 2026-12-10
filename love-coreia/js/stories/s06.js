/* Love Cupido · Retrospectiva · s06 "O dia 1 no calendário"
   Um calendário de mesa abre no mês de hoje (com o dia de hoje marcado) e volta no tempo:
   a primeira folha é arrancada devagar (o canto dobra, a folha força a espiral, rasga e cai virando),
   depois os anos passam em folhas jogadas por cima da espiral, cada vez mais rápido, a última mais lenta,
   e três folhas finais são arrancadas com calma até o mês do primeiro oi. O calendário pousa (tranco,
   o ano fantasma assenta) e é marcado como a gente marcaria: marca-texto na coluna do dia da semana,
   caneta circulando o dia, bilhete com a hora. Então a frase. Um relógio próprio move tudo: para no
   pause e no segurar. */
(function () {
  'use strict';

  /* ------------------------------------------------------------ copy (한국어) */
  const EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];   // 장식용 영문
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  /* 양력 공휴일 (빨간 날) + 그 달에 인쇄되는 작은 글씨 (24절기·기념일) */
  const HOLI = { '1-1': '신정', '3-1': '삼일절', '5-5': '어린이날', '6-6': '현충일', '8-15': '광복절', '10-3': '개천절', '10-9': '한글날', '12-25': '성탄절' };
  const EVENTS = { '2023-3-6': '경칩', '2023-3-21': '춘분' };
  /* 음력: 2023년 음력 달의 시작 (양력). 2월 1일 = 2023-02-20, 윤2월 1일 = 2023-03-22, 3월 1일 = 2023-04-20 */
  const LUNAR = [[new Date(2023, 1, 20), '', 2], [new Date(2023, 2, 22), '윤', 2], [new Date(2023, 3, 20), '', 3], [new Date(2023, 4, 20), '', 4]];
  function lunar(y, m, dd) {
    const t = new Date(y, m, dd);
    for (let i = LUNAR.length - 2; i >= 0; i--) {
      if (t >= LUNAR[i][0] && t < LUNAR[i + 1][0]) return `${LUNAR[i][1]}${LUNAR[i][2]}.${Math.round((t - LUNAR[i][0]) / 864e5) + 1}`;
    }
    return '';
  }
  /* 구매자 설정 (d.custom): 그 달의 공휴일·절기·음력은 data.js 도우미에서 (예시는 위의 손으로 쓴 표 그대로) */
  function monthInfo(d, y, m) {
    if (!d.custom) return { holi: (dd) => HOLI[`${m + 1}-${dd}`], ev: (dd) => EVENTS[`${y}-${m + 1}-${dd}`], lu: (dd) => lunar(y, m, dd) };
    const H = {}, T = {};
    try { (d.holidays(y, m + 1) || []).forEach((h) => { if (!H[h.day]) H[h.day] = h.name; }); } catch (e) { /* 없음 */ }
    try { (d.solarTerms(y, m + 1) || []).forEach((t) => { if (!T[t.day]) T[t.day] = t.name; }); } catch (e) { /* 없음 */ }
    return { holi: (dd) => H[dd], ev: (dd) => T[dd], lu: (dd) => { const l = d.lunar && d.lunar(new Date(y, m, dd, 12)); return l ? l.short : ''; } };
  }
  /* 그날의 때 (구매자): 시간이 없으면 '' */
  function partOfDay(d) {
    if (!d.dayOne.time) return '';
    const h = d.start.getHours();
    return h < 5 ? '새벽' : h < 11 ? '아침' : h < 17 ? '낮' : h < 21 ? '저녁' : '밤';
  }
  const NB = (s) => String(s).replace(/ /g, '\u00A0');
  const COPY = {
    kicker: '처음으로 되감기',
    note: () => '오늘부터 1일',
    say: (d) => {
      if (!d.custom) return [`평범한 ${d.n.dayOne.weekday}이었어.`, '그날 밤 전까지는.'];
      const pod = partOfDay(d);
      return [`평범한 ${d.n.dayOne.weekday}이었어.`, pod ? `그날 ${pod} 전까지는.` : '그날 전까지는.'];
    },
    since: (d) => {
      if (!d.custom) return `그날 ${d.dayOne.time}의 어색한 첫인사부터, 벌써 ${NB(d.n.together)}.`;
      const head = d.dayOne.time ? `그날 ${d.dayOne.time}의 첫인사부터` : '그날의 첫인사부터';
      return d.n.dDay <= 1 ? `${head}, 오늘이 우리의 1일.` : `${head}, 벌써 ${NB(d.n.together)}.`;
    },
    aria: (d) => {
      const s = d.start;
      if (d.custom) {
        const lu = d.n.dayOne.lunar, sp = d.n.dayOne.special;
        const tail = [sp, lu && lu.label].filter(Boolean).join(', ');
        return `달력이 이번 달에서 ${s.getFullYear()}년 ${s.getMonth() + 1}월로 거꾸로 넘어가고, ${s.getDate()}일 ${d.n.dayOne.weekday}${d.dayOne.time ? ' ' + d.dayOne.time : ''}에 동그라미를 쳐.${tail ? ' ' + tail + '.' : ''}`;
      }
      const lu = lunar(s.getFullYear(), s.getMonth(), s.getDate());
      return `달력이 이번 달에서 ${s.getFullYear()}년 ${s.getMonth() + 1}월로 거꾸로 넘어가고, ${s.getDate()}일 ${d.n.dayOne.weekday} ${d.dayOne.time}에 동그라미를 쳐. ${d.n.dayOne.special}${lu ? `, 음력 ${lu.replace('.', '월 ')}일` : ''}.`;
    },
  };

  /* ------------------------------------------------------------ helpers */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const RAD = Math.PI / 180;
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const f = ((ax * t + bx) * t + cx) * t - x, dd = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(f) < 1e-5 || Math.abs(dd) < 1e-6) break; t -= f / dd; }
      return ((ay * t + by) * t + cy) * t;
    };
  }
  const E_OUT = bez(0.16, 1, 0.3, 1);
  const E_FLIP = bez(0.42, 0, 1, 1);
  function spring(t, k, c) {
    if (t <= 0) return 1;
    const w0 = Math.sqrt(k), z = c / (2 * w0);
    if (z >= 1) return Math.exp(-w0 * t) * (1 + w0 * t);
    const wd = w0 * Math.sqrt(1 - z * z);
    return Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
  }

  /* ------------------------------------------------------------ the months to show */
  function monthsList(start, now) {
    const G = Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth());
    if (G <= 5) { const a = []; for (let k = G; k >= 0; k--) a.push(k); return a; }
    const nf = Math.min(7, G - 4), hi = G - 1, lo = 3, a = [G, G - 1];
    for (let j = 1; j <= nf; j++) a.push(Math.round(hi - (hi - lo) * j / nf));
    a.push(2, 1, 0);
    return a.filter((v, i) => i === 0 || v < a[i - 1]);
  }
  /* removal schedule (ms, measured on the reference): slow first tear, accelerating flips, a slow last flip,
     three deliberate tears; the last one lands on the first month at ~4.56 s */
  /* curl = ms for the corner to reach 14.2 em (ease-out quad), strain = last ms before the tear in which the
     sheet rotates about its top-right corner (quadratic), tear = ms from the start, fall = ms (all from the DOM log) */
  const P1 = { kind: 'peel', at: 613, curl: 345, strain: 261, tear: 652, fall: 962, first: true };
  const PEELS = [{ kind: 'peel', at: 2784, curl: 195, strain: 180, tear: 381, fall: 572 }, { kind: 'peel', at: 3370, curl: 225, strain: 181, tear: 449, fall: 673 }, { kind: 'peel', at: 3937, curl: 270, strain: 220, tear: 530, fall: 750 }];
  const FLIPS = [[1553, 274], [1751, 244], [1933, 214], [2083, 210], [2214, 209], [2364, 234], [2569, 393]];
  function schedule(removals) {
    const s = [];
    if (removals >= 4) {
      s.push(Object.assign({}, P1));
      const nf = removals - 4, fl = FLIPS.slice(FLIPS.length - nf);
      fl.forEach((f) => s.push({ kind: 'flip', at: f[0], dur: f[1] }));
      PEELS.forEach((p) => s.push(Object.assign({}, p)));
    } else {
      PEELS.slice(3 - removals).forEach((p, i) => s.push(Object.assign({}, p, i === 0 ? { first: true } : {})));
    }
    return s;
  }

  /* ------------------------------------------------------------ sheet geometry (em; 1em = 10 world px) */
  const SW = 28.76, SH = 33.1, COLW = 24.66 / 7;   // sheet 288 x 331 world px (reference 285 x 331)
  const pct = (x, y) => `${(x / SW * 100).toFixed(2)}% ${(y / SH * 100).toFixed(2)}%`;
  /* sheet rectangle clipped by the fold line; keep = +1 far side (stays flat), -1 corner side */
  function clipRect(nx, ny, half, keep) {
    const P = [[0, 0], [SW, 0], [SW, SH], [0, SH]], out = [];
    const f = (p) => keep * ((p[0] - 0) * nx + (p[1] - SH) * ny - half);
    for (let i = 0; i < 4; i++) {
      const a = P[i], b = P[(i + 1) % 4], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }
    }
    return out;
  }
  const poly = (pts) => pts.length >= 3 ? `polygon(${pts.map(p => pct(p[0], p[1])).join(',')})` : 'polygon(0 0,0 0,0 0)';
  /* a gradient that starts on the fold line and runs toward the pulled corner */
  function foldGradient(nx, ny, half, stops) {
    const gx = -nx, gy = -ny, a = Math.atan2(gx, -gy) / RAD;
    const L = Math.abs(SW * Math.sin(a * RAD)) + Math.abs(SH * Math.cos(a * RAD));
    const Mx = nx * half, My = SH + ny * half, Sx = SW / 2 - gx * L / 2, Sy = SH / 2 - gy * L / 2;
    const pos = (Mx - Sx) * gx + (My - Sy) * gy;
    return `linear-gradient(${a.toFixed(2)}deg, ${stops.map(s => `${s[1]} ${(pos + s[0]).toFixed(3)}em`).join(', ')})`;
  }

  /* ------------------------------------------------------------ markup */
  let uid = 0;
  const TODAY_BOX = '<svg class="s6-today" viewBox="0 0 40 40" aria-hidden="true"><path d="M6.4,8.6 C14,7.1 26.5,6.5 34.2,7.6 C35.4,15.4 35.2,25.2 33.8,32.8 C25,33.9 14.2,34.2 6.6,33.1 C5.5,25 5.3,15.2 6.9,6.9"/></svg>';
  const CIRCLE = '<svg class="s6-circle" viewBox="0 0 40 40" aria-hidden="true"><path pathLength="1" d="M8.6,8.4 C15.6,2.8 29.2,2.7 35.1,10.2 C40.7,17.4 37.6,29.4 27.6,33.6 C18.8,37.3 6.4,34.2 3.3,25.4 C0.8,18.2 4.4,10.6 12.6,6.8 C17.2,4.8 22.8,4.8 26.4,6.1"/></svg>';
  const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21.2 C9.6 19.1 1.4 13.4 1.4 7.2 C1.4 3.6 4.2 1.2 7.2 1.2 C9.4 1.2 11.2 2.6 12 4.4 C12.8 2.6 14.6 1.2 16.8 1.2 C19.8 1.2 22.6 3.6 22.6 7.2 C22.6 13.4 14.4 19.1 12 21.2 Z"/></svg>';
  /* 화이트데이 사탕 스티커 (다홍 줄무늬 + 꼬인 포장지) */
  const CANDY = '<svg class="s6-candy" viewBox="0 0 64 34" aria-hidden="true"><g stroke="#fff" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke">' +
    '<path d="M18 17L3 6.5Q1.5 17 3 27.5Z" fill="#F7C9D3"/><path d="M46 17L61 6.5Q62.5 17 61 27.5Z" fill="#F7C9D3"/>' +
    '<circle cx="32" cy="17" r="14" fill="#FBF6EC"/></g>' +
    '<path d="M32 3a14 14 0 0 1 9.9 4.1L32 17ZM46 17a14 14 0 0 1-4.1 9.9L32 17ZM32 31a14 14 0 0 1-9.9-4.1L32 17ZM18 17a14 14 0 0 1 4.1-9.9L32 17Z" fill="#E0475C"/>' +
    '<circle cx="32" cy="17" r="4.2" fill="#FBF6EC"/><path d="M24.5 9.5a10 10 0 0 1 5-2.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M6 12l7 4M6 22l7-4M58 12l-7 4M58 22l-7-4" stroke="#E58FA9" stroke-width="1.4" stroke-linecap="round"/></svg>';
  /* 구매자용 스티커: 하트 (사탕은 예시의 화이트데이 이야기) */
  const HEART_STK = '<svg class="s6-candy" viewBox="0 0 64 34" aria-hidden="true">' +
    '<path d="M32 32C27.6 28.4 16.4 21 16.4 12.6C16.4 7.4 20.2 3.4 24.6 3.4C28 3.4 30.6 5.4 32 8C33.4 5.4 36 3.4 39.4 3.4C43.8 3.4 47.6 7.4 47.6 12.6C47.6 21 36.4 28.4 32 32Z" fill="#E0475C" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>' +
    '<path d="M22 9.5a5.6 5.6 0 0 1 4.4-2.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M8 12l6 2.5M8 22l6-2.5M56 12l-6 2.5M56 22l-6-2.5" stroke="#E58FA9" stroke-width="1.4" stroke-linecap="round"/></svg>';
  function sheetHTML(y, m, o) {
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    const MI = o.mi;
    let cells = '';
    WD.forEach((w, c) => { cells += `<span class="s6-wd${c === 0 ? ' is-sun' : c === 6 ? ' is-sat' : ''}${o.target && c === o.tcol ? ' is-tw' : ''}" style="grid-area:1/${c + 1}">${w}</span>`; });
    for (let dd = 1; dd <= days; dd++) {
      const slot = first + dd - 1, r = Math.floor(slot / 7), c = slot % 7;
      const isT = o.target && dd === o.tday, isToday = o.today && dd === o.todayDay;
      const holi = MI.holi(dd), red = c === 0 || holi;
      // 작은 글씨: 대상 달은 공휴일·절기·화이트데이 이름, 없으면 음력 날짜 (실제 탁상달력처럼)
      let sub = '';
      if (o.target) sub = (isT && o.special) || holi || MI.ev(dd) || MI.lu(dd);
      else if (holi) sub = holi;
      const subCls = sub && !/^[윤\d]/.test(sub) ? ' is-ev' : '';
      cells += `<span class="s6-d${red ? ' is-sun' : c === 6 ? ' is-sat' : ''}${isT ? ' is-t' : ''}" style="grid-area:${r + 2}/${c + 1}"><b>${dd}</b>${sub ? `<small class="s6-lu${subCls}">${sub}</small>` : ''}${isT ? CIRCLE : ''}${isToday ? TODAY_BOX : ''}</span>`;
    }
    let hl = '', note = '';
    if (o.target) {
      let last = 0;
      for (let dd = 1; dd <= days; dd++) { const slot = first + dd - 1; if (slot % 7 === o.tcol) last = Math.floor(slot / 7); }
      hl = `<i class="s6-hl" style="left:${(2.05 + o.tcol * COLW + 0.16).toFixed(3)}em;width:${(COLW - 0.32).toFixed(3)}em;height:${(2.1 + (last + 1) * 3.73 + 0.2).toFixed(2)}em"></i>`;
      note = `<p class="s6-note">${esc(o.note)}${HEART}</p><span class="s6-stk">${o.custom && o.special !== '화이트데이' ? HEART_STK : CANDY}</span>`;
    }
    return `<p class="s6-mon"><b>${m + 1}</b>월<small>${EN[m]}</small></p><p class="s6-yr">${y}</p><i class="s6-rule"></i>${hl}<div class="s6-grid">${cells}</div>${note}`;
  }

  function wireSVG(U) {
    let holes = '', loops = '', hi = '';
    for (let i = 0; i < 13; i++) {
      const x = 11.5 + i * (277 / 12);
      holes += `<rect x="${(x - 3.7).toFixed(1)}" y="49.4" width="7.4" height="4.8" rx="1.7"/>`;
      [-1.75, 1.75].forEach((dx) => {
        const X = x + dx;
        const dpath = `M${(X - 0.6).toFixed(2)},52 C${(X - 3.7).toFixed(2)},40 ${(X - 3.5).toFixed(2)},6.5 ${(X + 0.3).toFixed(2)},3.8 C${(X + 3.5).toFixed(2)},2 ${(X + 3.7).toFixed(2)},8.5 ${(X + 2.6).toFixed(2)},12.6`;
        loops += `<path d="${dpath}"/>`; hi += `<path d="${dpath}"/>`;
      });
    }
    return `<svg class="s6-wire" viewBox="0 0 300 56" aria-hidden="true" focusable="false">
      <defs><linearGradient id="${U}-wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E2E4"/><stop offset=".45" stop-color="#9C8C91"/><stop offset="1" stop-color="#4A3A3F"/></linearGradient></defs>
      <g fill="rgba(23,9,13,.82)">${holes}</g>
      <g fill="none" stroke="#1B1013" stroke-width="2.3" stroke-linecap="round">${loops}</g>
      <g fill="none" stroke="url(#${U}-wg)" stroke-width="1.05" stroke-linecap="round" transform="translate(-.25 -.2)">${hi}</g>
    </svg>`;
  }

  function build(d) {
    const start = d.start;
    // 예시는 그대로 (기기 시각), 구매자는 그 도시의 벽시계; 시작일보다 앞서면 시작일
    let now = (d.custom ? d.n.nowWall : d.n.now) || new Date();
    if (d.custom && now < start) now = new Date(start);
    const offs = monthsList(start, now);
    const leaves = offs.map((k) => { const dt = new Date(start.getFullYear(), start.getMonth() + k, 1); return { y: dt.getFullYear(), m: dt.getMonth(), k }; });
    return { leaves, sched: schedule(leaves.length - 1), now };
  }

  LCStories.define('s06', {
    duration: 8700,
    tone: 'dark', kitTone: 'yellow',
    html(d) {
      const U = 's6u' + (++uid), B = build(d), L = B.leaves.length;
      const start = d.start, tcol = start.getDay();
      const leavesHTML = B.leaves.map((lf, k) => {
        const o = { target: k === L - 1, tday: start.getDate(), tcol, note: COPY.note(d), special: d.n.dayOne.special, today: k === 0 && L > 1, todayDay: B.now.getDate(), custom: !!d.custom, mi: monthInfo(d, lf.y, lf.m) };
        return `<div class="s6-leaf${o.target ? ' is-target' : ''}" style="z-index:${40 - k}" data-k="${k}">
          <div class="s6-cast"></div><div class="s6-under"></div>
          <div class="s6-face">${sheetHTML(lf.y, lf.m, o)}<i class="s6-shade"></i><i class="s6-lift"></i></div>
          <div class="s6-flapwrap"><div class="s6-flap"></div></div>
          <div class="s6-back"><i class="s6-shade"></i></div>
        </div>`;
      }).join('');
      const date = d.fmt.long(start);
      const say = COPY.say(d);
      return `
      <div class="s6 k-scene tone-yellow" data-u="${U}" role="img" aria-label="${esc(COPY.aria(d))}">
        <p class="s6-kick k-kicker">${esc(COPY.kicker)}</p>
        <div class="s6-world" aria-hidden="true">
          <div class="s6-ghostwrap"><b class="s6-ghost">${B.leaves[0].y}</b></div>
          <div class="s6-drift"><div class="s6-block">
            <div class="s6-contact"></div><div class="s6-board"></div><div class="s6-pad"></div><div class="s6-stub"></div>
            <div class="s6-stack">${leavesHTML}</div>
            <div class="s6-fringe"><i></i></div>
            ${wireSVG(U)}
          </div></div>
        </div>
        <p class="s6-date k-words" aria-hidden="true">${LCKit.wordsHTML(date)}</p>
        <p class="s6-say k-words" aria-hidden="true">${LCKit.wordsHTML(say.join('\n'))}</p>
        <p class="s6-since" aria-hidden="true">${esc(COPY.since(d))}</p>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, B = build(d), L = B.leaves.length, S = B.sched;
      const q = (s) => el.querySelector(s);
      const world = q('.s6-world'), drift = q('.s6-drift'), block = q('.s6-block'), ghostWrap = q('.s6-ghostwrap'), ghost = q('.s6-ghost');
      const fringe = q('.s6-fringe');
      const leaves = Array.from(el.querySelectorAll('.s6-leaf')).map((n) => ({
        n, face: n.querySelector('.s6-face'), flap: n.querySelector('.s6-flap'), under: n.querySelector('.s6-under'), cast: n.querySelector('.s6-cast'),
        shade: n.querySelector('.s6-face .s6-shade'), lift: n.querySelector('.s6-face .s6-lift'), state: '',
      }));

      /* fit: month names to 52 % of the sheet, the ghost year to the stage width, the sentence to one line each */
      function fit() {
        const em = parseFloat(getComputedStyle(world).fontSize) || 10;
        el.querySelectorAll('.s6-mon').forEach((m) => {
          m.style.fontSize = '';
          const w = m.offsetWidth, max = 15.2 * em;
          if (w) m.style.fontSize = Math.min(3.9, 3.46 * max / w).toFixed(3) + 'em';
        });
        const inkW = () => { const r = document.createRange(); r.selectNodeContents(ghost); return r.getBoundingClientRect().width; };
        ghost.style.fontStretch = ''; ghost.style.fontSize = '20.6em';
        const gw = inkW(), gmax = 37.4 * em;
        ghost.style.fontSize = '';
        ghost.style.setProperty('--s6-gk', gw ? Math.min(1, gmax / gw).toFixed(4) : '1');
        // squat stages cap the year's height (it must not climb into the kicker): widen the face instead, so the
        // year still spans the stage as on the reference (Archivo width axis 74 -> 125 %)
        if (inkW() < gmax * 0.95) {
          let lo = 74, hi = 125;
          for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; ghost.style.fontStretch = mid + '%'; if (inkW() > gmax) hi = mid; else lo = mid; }
          ghost.style.fontStretch = lo.toFixed(1) + '%';
        }
        const say = q('.s6-say'), maxW = q('.s6-since').clientWidth;
        say.style.fontSize = '';
        const sw = say.scrollWidth;
        if (sw > maxW && maxW) say.style.fontSize = (parseFloat(getComputedStyle(say).fontSize) * maxW / sw / (el.clientWidth / 100)).toFixed(3) + 'cqw';
        const dl = q('.s6-date'); dl.style.fontSize = '';
        if (dl.scrollWidth > maxW && maxW) dl.style.fontSize = (parseFloat(getComputedStyle(dl).fontSize) * maxW / dl.scrollWidth / (el.clientWidth / 100)).toFixed(3) + 'cqw';
      }
      fit();
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (el.isConnected) fit(); });

      /* ---------- per-frame scene */
      const STRAIN = 3.5, FK = 1.8;
      const TC = { x: SW / 2 * (1 - Math.cos(-STRAIN * RAD)), y: -SW / 2 * Math.sin(-STRAIN * RAD) };
      /* fold line: normal (cos b, -sin b) from the bottom-left corner, at distance `half` (em) from it.
         The flap is the corner reflected across the fold and foreshortened to 80 % (it curls up off the page). */
      function setPeel(lf, half, beta) {
        if (half < 0.03) {
          if (lf.curled) { lf.face.style.clipPath = ''; lf.cast.style.clipPath = ''; lf.flap.style.visibility = 'hidden'; lf.under.style.visibility = 'hidden'; lf.curled = false; }
          return;
        }
        lf.curled = true;
        const nx = Math.cos(beta * RAD), ny = -Math.sin(beta * RAD);
        lf.face.style.clipPath = lf.cast.style.clipPath = poly(clipRect(nx, ny, half, 1));   // the curled corner casts no flat shadow
        const near = poly(clipRect(nx, ny, half, -1));
        // reflection across the fold line, foreshortened: p' = p - 1.8((p - M).n) n
        const a = 1 - FK * nx * nx, b = -FK * nx * ny, dd = 1 - FK * ny * ny;
        const Mn = nx * (nx * half) + ny * (SH + ny * half);
        const tx = FK * Mn * nx, ty = FK * Mn * ny;
        const fl = lf.flap.style;
        fl.visibility = 'visible'; fl.clipPath = near;
        fl.transform = `translate(${tx.toFixed(3)}em, ${ty.toFixed(3)}em) matrix(${a.toFixed(4)}, ${b.toFixed(4)}, ${b.toFixed(4)}, ${dd.toFixed(4)}, 0, 0)`;
        fl.backgroundImage = foldGradient(nx, ny, half, [[0, 'rgba(255,255,255,.62)'], [Math.min(1.5, half * 0.3), 'rgba(255,255,255,0)'], [half * 1.5 + 0.5, 'rgba(70,35,10,.13)']]);
        const un = lf.under.style;
        un.visibility = 'visible'; un.clipPath = near;
        un.backgroundImage = foldGradient(nx, ny, half, [[0, 'rgba(60,30,8,.2)'], [Math.max(0.6, half * 0.07), 'rgba(60,30,8,.06)'], [Math.max(1, half * 0.22), 'rgba(60,30,8,0)']]);
      }
      /* curl (angle 68 -> 52 deg, fold out to 14.2 em, ease-out quad), creep to 15.8 em while the sheet strains
         against the spiral (rotation grows with the square of time, as the fringe tears), tear; while it falls
         the curl relaxes to ~7.8 em and vanishes as the sheet turns edge-on (curve values from the DOM log) */
      function peelFrame(lf, P, u) {
        let half = 0, beta = 52, rot = 0, fall = -1;
        const s0 = P.tear - P.strain, sp = clamp((u - s0) / P.strain), sq = sp * sp;
        if (u < P.curl) { const p = 1 - Math.pow(1 - u / P.curl, 2); half = 14.2 * p; beta = lerp(68, 52, p); }
        else if (u < P.tear) { half = lerp(14.2, 15.8, (u - P.curl) / (P.tear - P.curl)); rot = -STRAIN * sq; }
        else { fall = (u - P.tear) / P.fall; half = lerp(15.8, 7.8, smooth((u - P.tear) / (0.29 * P.fall))); }
        if (P.first && fringe) fringe.style.clipPath = `inset(0 ${(100 - 100 * (u >= P.tear ? 1 : sq)).toFixed(2)}% 0 0)`;
        const st = lf.n.style;
        if (fall < 0) {
          setPeel(lf, half, beta);
          // strain: rotate about the top-right corner (origin is top-centre: compensate)
          const tx = SW / 2 * (1 - Math.cos(rot * RAD)), ty = -SW / 2 * Math.sin(rot * RAD);
          st.transform = rot ? `translate(${tx.toFixed(3)}em, ${ty.toFixed(3)}em) rotate(${rot.toFixed(3)}deg)` : '';
          return true;
        }
        if (fall >= 1) return false;
        const v = fall;
        /* fitted to the reference's fall (em = 10 px at 390): the torn sheet recoils up ~2.3 em, then drops on a
           gravity curve; turns over about its vertical axis (edge-on at 49 %), comes toward the camera and flutters */
        const recoil = v < 0.55 ? -2.3 * Math.sin(Math.PI * v / 0.55) : 1.4 * Math.sin(Math.PI * (v - 0.55) / 0.45);
        const X = 17.1 * (0.4 * v + 0.6 * v * v), Y = 71.2 * Math.pow(v, 2.5) + recoil;
        const r = -STRAIN + 23.7 * Math.pow(v, 1.95);
        const sx = 1 - 2.15 * smooth((v - 0.255) / 0.5), sy = 1 + 0.115 * Math.pow(v, 0.8);
        setPeel(lf, half * clamp(sx / 0.2), 52);
        const k = 4.23 * Math.sin(2 * Math.PI * v / 0.49) * Math.exp(-1.54 * v) * (1 - v * v * v * v);
        st.transform = `translate(${(TC.x + X).toFixed(3)}em, ${(TC.y + Y).toFixed(3)}em) rotate(${r.toFixed(3)}deg) skewY(${k.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        lf.n.classList.toggle('is-over', sx < 0);
        lf.cast.style.opacity = (0.34 * (1 - clamp((u - P.tear) / 380))).toFixed(3);
        return true;
      }
      function flipFrame(lf, P, u, below) {
        if (u >= P.dur) return false;
        /* lifts 1.2 % of its height in the first 60 ms while it already starts turning over the rings */
        const ty = -0.4 * E_OUT(clamp(u / 60)), r = 118 * E_FLIP(clamp(u / P.dur));
        lf.n.style.transform = `perspective(170em) translateY(${ty.toFixed(3)}em) rotateX(${r.toFixed(2)}deg)`;
        lf.shade.style.opacity = (0.42 * r / 118).toFixed(3);
        // the sheet underneath darkens as the flyer lifts off it (peak at ~35 %), then clears
        const lp = u / P.dur, lift = lp < 0.35 ? Math.sin(Math.PI / 2 * lp / 0.35) : Math.cos(Math.PI / 2 * clamp((lp - 0.35) / 0.65));
        if (below) below.lift.style.opacity = (0.3 * lift).toFixed(3);
        return true;
      }
      const lastTear = S.length ? S[S.length - 1].at + (S[S.length - 1].tear || 0) : 0;
      const LAND = S.length ? lastTear + 104 : 300;
      let landed = false, bloomed = false, burst = false, ghostYear = B.leaves[0].y;
      function setGhost(y) { if (y !== ghostYear) { ghostYear = y; ghost.textContent = y; } }

      function render(T) {
        // slow drift of the easel (lissajous) with counter-parallax on the ghost year
        const w1 = 2 * Math.PI * T / 18000, w2 = 2 * Math.PI * T / 22000;
        const dx = 0.65 * Math.sin(w1), dy = 0.4 * Math.sin(w2 + 1), rx = 3 * Math.sin(w2), ry = 3.2 * Math.sin(w1 + 0.6);
        drift.style.transform = `perspective(90em) translate(${dx.toFixed(3)}em, ${dy.toFixed(3)}em) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        ghostWrap.style.transform = `translate(${(-0.8 * dx).toFixed(3)}em, ${(-0.8 * dy).toFixed(3)}em)`;
        // removals
        for (let k = 0; k < S.length; k++) {
          const P = S[k], lf = leaves[k], u = T - P.at;
          if (lf.state === 'gone') continue;
          if (u < 0) break;
          if (lf.state === '') {
            lf.state = 'on';
            if (P.kind === 'flip') { lf.n.classList.add('is-flip'); ctx.sfx('page', { gain: 0.45, rate: 1.15 }); }
          }
          // the ghost year follows the sheet that is revealed: a flipped sheet uncovers it at ~80 % of its turn
          // (reference: 200 ms into a 244 ms flip), a torn one when it tears
          if (!lf.ghosted && u >= (P.kind === 'flip' ? 0.8 * P.dur : P.tear)) { lf.ghosted = true; setGhost(B.leaves[k + 1].y); }
          if (P.kind !== 'flip' && !lf.torn && u >= P.tear) { lf.torn = true; if (u - P.tear < 120) ctx.sfx('pagetear'); }   // the sheet rips off the spiral
          const alive = P.kind === 'flip' ? flipFrame(lf, P, u, leaves[k + 1]) : peelFrame(lf, P, u);
          if (!alive) {
            lf.state = 'gone'; lf.n.classList.add('is-gone');
            if (P.kind === 'flip' && leaves[k + 1]) leaves[k + 1].lift.style.opacity = '0';
          }
        }
        // landing: chime, the ghost year settles (squash), the easel thuds
        if (!landed && T >= LAND) { landed = true; ctx.sfx('thud', { gain: 0.7 }); ctx.sfx('chime', { gain: 0.6, at: 0.06 }); }
        // motion pass: spring petals start drifting after the landing; sparks burst when the pen closes the circle
        if (!bloomed && T >= LAND + 300) { bloomed = true; el.classList.add('s6-bloom'); }
        if (!burst && T >= 6080) {
          burst = true;
          const c = el.querySelector('.s6-leaf.is-target .s6-d.is-t'), r0 = el.getBoundingClientRect();
          if (c && r0.width) {
            const r = c.getBoundingClientRect();
            LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - r0.left) / r0.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - r0.top) / r0.height * 100).toFixed(1) + '%',
              n: 20, kind: 'spark', spread: 16, colors: ['#C8283A', '#F2BE3C', '#F7C9D3', '#FFFFFF', '#23439A'], ctx });
            ctx.sfx('shimmer', { gain: 0.9 });
          }
        }
        const tg = T - (LAND + 6);
        if (tg >= 0 && tg < 900) {
          const e = Math.exp(-tg / 125), sq = 1 + 0.115 * e * Math.cos(2 * Math.PI * tg / 330);
          ghost.style.transform = `translateY(${(-2.9 * e * Math.cos(2 * Math.PI * tg / 330)).toFixed(3)}%) scaleY(${sq.toFixed(4)})`;
        } else if (tg >= 900 && ghost.style.transform) ghost.style.transform = '';
        const tb = T - (LAND + 70);
        let ax = 0, ay = 0;
        if (tb >= 0 && tb < 700) {
          const a = tb < 120 ? Math.sin((tb / 120) * Math.PI / 2) : spring((tb - 120) / 1000, 260, 17);
          ax = -2 * a; ay = 0.3 * a;
        }
        block.style.transform = `perspective(110em) rotateX(${(13 + ax).toFixed(3)}deg) translateY(${ay.toFixed(3)}em)`;
      }

      let T = 0;
      if (ctx.reduced) {
        leaves.forEach((lf, k) => { if (k < L - 1) lf.n.classList.add('is-gone'); });
        setGhost(B.leaves[L - 1].y);
        if (fringe) fringe.style.clipPath = 'none';
        return;
      }
      LCKit.kr.petals(el, { n: 10, kind: 'cherry', seed: 6, size: [1.8, 3.2], dur: [8, 12], z: 5 }).classList.add('s6-petals');
      render(0);
      ctx.on('hold', () => el.classList.add('s6-held'));
      ctx.on('release', () => el.classList.remove('s6-held'));
      ctx.frame((dt) => {
        if (ctx.holding) return;
        T += dt;
        render(T);
      });
    },
  });
})();
