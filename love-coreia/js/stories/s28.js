/* Love Cupido · stories · s28 · "우리가 지나온 기념일" (auto, 10.6 s)
   Korean couples count their love in days: 1일 (the first day counts), 100일, 200일, 300일, 1주년, 500일 …
   Composition (everything computed from d.start through d.n.dayMarks / d.n.dDay / d.n.nextMark / d.n.next100):
     header · "오늘, 우리 사귄 지" + a big D+N that counts up, the start date underneath, a 노리개 swaying on the right
     list   · a 색동 ribbon runs down the page; every mark already lived ties itself onto it, one by one
              (date on the left, a knot on the ribbon — a 무궁화 for each 주년 — label + its line on the right)
     card   · the next mark on a hanji diary card, with a red 도장 "D-○○" stamped onto it
   Motion: CSS animations on .is-in (transform/opacity only; one clip-path-free timeline), D+ count-up on the local
   clock (ctx.frame, frozen on hold). Reduced motion: final state, no count-up. */
(() => {
  'use strict';

  const COPY = {
    kick: '오늘, 우리 사귄 지',
    since: (withDay) => `${withDay}, 그날이 우리의 1일`,
    day1: { label: '1일', line: (o) => o && o.venue ? `${o.venue}. ${o.tag || '오늘부터 1일'}.` : '오늘부터 1일.' },
    today: '오늘',
    next: '다음 기념일',
    nextNone: '다음 100일',
    left: '남았어',
    dday: '디데이',
    before: (label, date, left) => `그 전에 ${label}이 먼저 와 · ${date} (D-${left})`,
    aria: (n) => `오늘은 사귄 지 ${n}일째`,
  };

  const T = { count: 300, countDur: 1500, row0: 1500, rowGap: 380, cardGap: 420, stampAfter: 700 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const WD = ['일', '월', '화', '수', '목', '금', '토'];

  /* ---------------------------------------------------------------- numbers (all from d.start) */
  function facts(d) {
    const n = d.n || {}, f = d.fmt, nf = f.nf || ((x) => Number(x).toLocaleString('ko-KR'));
    const start = d.start instanceof Date ? d.start : new Date(2023, 2, 14, 21, 30);
    const marks = (n.dayMarks || []).filter((m) => m.reached);
    // a buyer's day one with no venue: a Korean "~데이" it fell on (d.n.dayOne.special) becomes its line
    const sp = d.custom && !(d.dayOne && String(d.dayOne.venue || '').trim()) && n.dayOne && n.dayOne.special;
    const day1 = { label: COPY.day1.label, date: start, line: sp ? `${sp}, 오늘부터 1일.` : COPY.day1.line(d.dayOne), years: 0, first: true };
    let rows = [day1].concat(marks);
    // ten rows fit on one page: day one stays on top, then the latest nine marks (long couples: 5주년, 2000일 …)
    if (rows.length > 10) rows = [day1].concat(marks.slice(-9));
    const next = n.nextMark || null;
    const dDay = n.dDay || 1;
    // the next round hundred, when it comes before the next named mark
    let before = null;
    if (next && n.next100 && n.next100Date && n.next100 < next.dayNumber && n.next100Left > 0) {
      before = { label: `${nf(n.next100)}일`, date: f.long(n.next100Date), left: nf(n.next100Left) };
    }
    const nx = next
      ? { label: next.label, date: f.withDay(next.date), left: next.daysLeft, isYear: !!next.years }
      : { label: `${nf(n.next100 || 100)}일`, date: f.withDay(n.next100Date || start), left: n.next100Left || 0, isYear: false };
    return { start, rows, dDay, nx, before, nf, f };
  }

  function rowHTML(m, i, F) {
    const dt = m.date, f = F.f;
    const year = !!m.years, today = !!m.isToday;
    const node = year
      ? `<i class="s28-node s28-node--mg">${window.LCKit ? LCKit.kr.svg.mugunghwa : ''}</i>`
      : `<i class="s28-node s28-node--${m.first ? 'heart' : 'knot'}">${m.first && window.LCKit ? LCKit.kr.svg.heart : ''}</i>`;
    const label = esc(m.label);
    return `
      <li class="s28-mark${year ? ' is-year' : ''}${m.first ? ' is-first' : ''}${today ? ' is-today' : ''}" style="--i:${i}"
          aria-label="${label}, ${esc(f.long(dt))}. ${esc(m.line || '')}">
        <div class="s28-date" aria-hidden="true"><span class="s28-date__y">${dt.getFullYear()}년 · ${WD[dt.getDay()]}</span><span class="s28-date__md">${dt.getMonth() + 1}월 ${dt.getDate()}일</span></div>
        ${node}
        <div class="s28-txt" aria-hidden="true">
          <span class="s28-lab"><span>${label}${today ? ` <em>${COPY.today}</em>` : ''}</span></span>
          <span class="s28-line">${esc(m.line || '')}</span>
        </div>
      </li>`;
  }

  LCStories.define('s28', {
    title: '우리가 지나온 기념일',
    duration: 10600,
    bg: '#6F1A35', ink: '#F7F0E1', tone: 'light', kitTone: 'burgundy',
    html(d) {
      const F = facts(d), K = window.LCKit;
      const n = F.rows.length;
      const cardAt = T.row0 + (n - 1) * T.rowGap + T.cardGap + 400;
      const rows = F.rows.map((m, i) => rowHTML(m, i, F)).join('');
      return `
      <div class="s28-cam${F.before ? ' has-pre' : ''}" style="--n:${n};--rg:${T.rowGap}ms;--r0:${T.row0}ms;--card:${cardAt}ms;--stamp:${cardAt + T.stampAfter}ms">
        <i class="s28-glow k-glowpulse" aria-hidden="true"></i>
        <i class="s28-wm" aria-hidden="true">${K ? K.kr.svg.mugunghwa : ''}</i>
        <i class="s28-hanji" aria-hidden="true"></i>

        <header class="s28-head" role="img" aria-label="${esc(COPY.aria(F.nf(F.dDay)))}">
          <p class="k-kicker s28-kick" aria-hidden="true">${esc(COPY.kick)}</p>
          <div class="s28-dday" aria-hidden="true"><span class="s28-dday__d">D+</span><span class="s28-dday__n" data-dday>${F.nf(F.dDay)}</span></div>
          <p class="s28-since" aria-hidden="true">${esc(COPY.since(F.f.withDay(F.start)))}</p>
        </header>
        <div class="s28-ng" aria-hidden="true"><div class="k-tassel s28-ng__sw">${K ? K.kr.svg.norigae : ''}</div></div>

        <ol class="s28-list">
          <i class="s28-rib k-shimmer" aria-hidden="true"><i class="s28-rib__in"></i><i class="s28-rib__gloss"></i></i>
          <i class="s28-cord" aria-hidden="true"></i>
          ${rows}
        </ol>

        <div class="s28-card${F.nx.isYear ? ' is-year' : ''}" role="img" aria-label="${esc(COPY.next)}: ${esc(F.nx.label)}, ${esc(F.nx.date)}, D-${F.nx.left}">
          <i class="s28-card__sd" aria-hidden="true"></i><i class="s28-card__gl k-shimmer" aria-hidden="true"></i>
          <div class="s28-card__l" aria-hidden="true">
            <p class="s28-card__k">${esc(COPY.next)}</p>
            <p class="s28-card__big">${esc(F.nx.label)}</p>
            <p class="s28-card__date">${esc(F.nx.date)}</p>
          </div>
          <div class="s28-stamp" aria-hidden="true"><i class="k-hit-ring s28-ring"></i><div class="s28-stamp__in">
            <span class="s28-stamp__d">D-${F.nf(F.nx.left)}</span><span class="s28-stamp__s">${esc(COPY.left)}</span>
          </div></div>
          ${F.before ? `<p class="s28-card__pre" aria-hidden="true">${esc(COPY.before(F.before.label, F.before.date, F.before.left))}</p>` : ''}
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, F = facts(d);
      const K = window.LCKit ? LCKit.init(ctx, el) : null;
      const reduced = !!ctx.reduced;
      const num = el.querySelector('[data-dday]');
      const cam = el.querySelector('.s28-cam');
      if (K && !reduced) K.kr.petals(cam, { n: 9, kind: 'cherry', seed: 28, size: [1.6, 3], dur: [9, 14], z: 0 });
      const n = F.rows.length;

      // fit the line of each mark on one line (long lines shrink a little instead of wrapping)
      const fitLines = () => {
        // squat stages: shrink the rows (--s28-k) until every mark fits its slot on the ribbon
        el.style.setProperty('--s28-k', '1');
        let worst = 0;
        el.querySelectorAll('.s28-mark').forEach((m) => {
          const tx = m.querySelector('.s28-txt'), h = m.clientHeight;
          if (tx && h) worst = Math.max(worst, tx.offsetHeight / h);
        });
        if (worst > 1) el.style.setProperty('--s28-k', clamp(.97 / worst, .7, 1).toFixed(3));
        el.querySelectorAll('.s28-line').forEach((s) => {
          s.style.fontSize = '';
          const box = s.clientWidth, need = s.scrollWidth;
          if (box && need > box + 1) s.style.fontSize = (parseFloat(getComputedStyle(s).fontSize) * Math.max(.72, box / need)).toFixed(2) + 'px';
        });
      };
      fitLines();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (el.isConnected) fitLines(); });
      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(() => fitLines());
        ro.observe(el); ctx.on('leave', () => ro.disconnect());
      }

      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));

      const to = F.dDay, from = Math.max(1, Math.round(to * .62));
      let shown = -1;
      const show = (v) => { if (v !== shown) { shown = v; num.textContent = F.nf(v); } };
      if (reduced) { show(to); return; }
      show(from);

      // sound: a soft tick for each knot tied on the ribbon, a chime for the next card, the 도장 lands
      const cardAt = T.row0 + (n - 1) * T.rowGap + T.cardGap + 400;
      const cues = F.rows.map((m, i) => [T.row0 + i * T.rowGap + 80, m.years ? 'chime' : 'tick', m.years ? { gain: .35, rate: 1.15 } : { gain: .45 }])
        .concat([[cardAt + 60, 'deal', { gain: .6 }], [cardAt + T.stampAfter + 150, 'stamp', { gain: .9 }]]);
      // payoff: 색동 ribbons burst out of the 도장 the moment it lands (position read at that moment)
      const stampEl = el.querySelector('.s28-stamp');
      ctx.later(() => {
        if (!K || !stampEl || !cam.isConnected) return;
        const r = cam.getBoundingClientRect(), s = stampEl.getBoundingClientRect();
        if (!r.width) return;
        const x = ((s.left + s.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y = ((s.top + s.height / 2 - r.top) / r.height * 100).toFixed(1) + '%';
        LCKit.kr.burst(cam, { x, y, n: 26, kind: 'ribbon', spread: 46, ctx, seed: 28 });
      }, cardAt + T.stampAfter + 380);
      let t = 0;
      ctx.frame((dt) => {
        if (ctx.holding) return;
        const t0 = t; t += dt || 0;
        cues.forEach(([at, s, o]) => { if (t0 < at && t >= at) ctx.sfx(s, o); });
        const p = clamp((t - T.count) / T.countDur, 0, 1), e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
        show(Math.round(from + (to - from) * e));
      });
    },
  });
})();
