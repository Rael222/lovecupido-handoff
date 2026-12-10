/* Love Cupido · Retrospectiva · tela 01 · "Qual foi o nosso dia 1?"
   Quiz de três ingressos de cinema distribuídos na mesa. Um toque: o ingresso certo é validado
   (canhoto rasgado, carimbo, furo de coração) e a data aparece por extenso; o errado leva um "OPS!",
   balança que não e cai, e a revelação é a mesma. Sempre avança sozinha (4,45 s / 5,25 s).
   Tempos medidos na referência (spec story-01.md, t = 0 no clique). */
(() => {
  'use strict';

  const COPY = {
    title: '우리의 1일은 언제였을까?',
    kicker: '깜짝 퀴즈 · 맞히면 뽀뽀 한 번',
    ask: '우리의\n*1일*은\n언제였을까?',
    right: '딩동댕!\n*역시 너야.*',
    wrong: '아깝다!\n*이 날이었어.*',
    say: (date, special) => `<b>${date}</b>, ${special} 밤.<br>그날부터 우리가 됐어.`,
    hint: '정답 티켓을 눌러줘 · 기회는 한 번뿐',
    group: '우리의 첫날을 골라줘',
    session: (time, hall) => `상영 ${time} · ${hall}`,
    hall: '3관',
    seat: 'H14',
    seats: '커플석',
    stampRight: '정답!',
    stampWrong: '땡!',
  };

  // times in ms from the click (reference, clean runs)
  const T = {
    right: { hint: 15, tear: 90, sweep: 330, vstamp: 360, squash: 455, ding: 515, hero: 800, words: 1010, say: 1070, punch: 1100, pop: 1130, exit: 4450 },
    wrong: { hint: 15, thud: 65, stamp: 80, shake: 100, other: 800, drop: 820, tear: 990, vstamp: 1260, squash: 1355, ding: 1400, hero: 1620, words: 1850, say: 1910, punch: 1950, pop: 1980, exit: 5250 },
  };

  const HEART = 'M12 21.2S2.6 15.3 2.6 8.6A5 5 0 0 1 12 6.1a5 5 0 0 1 9.4 2.5c0 6.7-9.4 12.6-9.4 12.6z';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const DEFAULT_Q = '우리의 1일은 언제였을까?';
  // 1일의 시간대 (구매자 선물): 새벽 / 아침 / 낮 / 저녁 / 밤
  const partOfDay = (h) => (h < 5 ? '새벽' : h < 11 ? '아침' : h < 17 ? '낮' : h < 21 ? '저녁' : '밤');
  // 구매자 이름이 길면 이름 첫 단어, 그래도 길면 첫 음절 (티켓 오른쪽 위 한 줄)
  function ticketNames(c) {
    const first = (s) => String(s || '').trim().split(/\s+/)[0];
    let n = c.names || `${c.from} & ${c.to}`;
    if (Array.from(n).length > 11) n = `${first(c.from)} & ${first(c.to)}`;
    if (Array.from(n).length > 11) n = `${Array.from(first(c.from))[0] || ''} & ${Array.from(first(c.to))[0] || ''}`;
    return n;
  }
  const right0 = (tk) => tk.find((t) => t.right) || tk[0];

  function tickets(d) {
    const q = (d && d.quiz) || {};
    let opts = (q.options || []).slice(0, 3);
    if (opts.length < 3) {
      opts = [
        { label: '2023년 3월 14일', day: 14, month: '3월', year: 2023, weekday: '화요일', right: true },
        { label: '2023년 4월 14일', day: 14, month: '4월', year: 2023, weekday: '금요일' },
        { label: '2023년 3월 3일', day: 3, month: '3월', year: 2023, weekday: '금요일' },
      ];
    }
    // the right ticket always sits on top (reference)
    opts.sort((a, b) => (b.right ? 1 : 0) - (a.right ? 1 : 0));
    return opts.map((o) => {
      const mi = parseInt(o.month, 10) || 1;
      const no = String(mi).padStart(2, '0') + String(o.day).padStart(2, '0');   // 0314 (월일)
      return { label: o.label, day: o.day, month: o.month || mi + '월', year: o.year, wd: String(o.weekday || ''), right: !!o.right, no };
    });
  }

  let sess = '', names = '', seat = COPY.seat;
  function ticketHTML(t, i) {
    return `
      <button class="tk tk--${i + 1}" type="button" aria-label="${esc(t.label + ' ' + t.wd)}" data-i="${i}">
        <span class="tk__float k-float" style="--k-phase:${(-1.7 * i).toFixed(1)}s">
          <span class="tk__body k-shimmer" style="--sh-dur:4.6s;--sh-delay:${(1.6 + 0.35 * i).toFixed(2)}s">
            <span class="tk__main">
              <span class="tk__top"><span>${esc(sess)}</span><span class="tk__no">${esc(names)}</span></span>
              <span class="tk__date">
                <span class="tk__day">${t.day}</span>
                <span class="tk__mw"><span class="tk__mon">${esc(t.month)}</span><span class="tk__wd">${esc(t.wd)} · ${t.year}</span></span>
              </span>
            </span>
            <span class="tk__stub" aria-hidden="true">
              <svg class="tk__heart" viewBox="0 0 24 24"><path d="${HEART}"/><path class="tk__arrow" d="M3.2 19.6 20.8 4.4"/><path class="tk__tip" d="M20.8 4.4l-4.3.5 1.5 2.4z"/></svg>
              <span class="tk__n">${esc(seat)}</span>
              <span class="tk__lbl">${esc(COPY.seats)}</span>
            </span>
          </span>
        </span>
      </button>`;
  }

  // torn edge: 11 teeth down the perforation; main keeps the zig-zag, the stub gets the mirror
  function tearPaths() {
    const n = 22, main = ['0 0', '100% 0'], stub = ['0 0'];
    for (let j = 1; j < n; j++) {
      const y = (j / n * 100).toFixed(2) + '%';
      const dep = (0.8 + Math.random() * 0.5).toFixed(2) + 'em';
      if (j % 2) { main.push(`calc(100% - ${dep}) ${y}`); stub.push(`0 ${y}`); }
      else { main.push(`100% ${y}`); stub.push(`${dep} ${y}`); }
    }
    main.push('100% 100%', '0 100%');
    stub.push('0 100%', '100% 100%', '100% 0');
    return { main: `polygon(${main.join(',')})`, stub: `polygon(${stub.join(',')})` };
  }

  LCStories.define('s01', {
    title: COPY.title,
    duration: 0,
    bg: '#120B0F', ink: '#FFF1E6', tone: 'light',
    controls: 'min', bgTap: true,
    kitTone: 'black',

    html(d) {
      const tk = tickets(d);
      const c = (d && d.couple) || {};
      const custom = !!(d && d.custom);
      const q = (d && d.quiz) || {};
      const withDay = (d && d.fmt && d.fmt.withDay && d.start) ? d.fmt.withDay(d.start) : right0(tk).label;
      let askHTML = esc(COPY.ask).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>'), askCls = '', askLabel = COPY.title;
      let say, sayWrong = '';
      if (!custom) {
        names = c.names || '하린 & 도윤';
        sess = COPY.session(((d && d.dayOne) || {}).time24 || '21:30', COPY.hall);
        seat = COPY.seat;
        const special = (d && d.n && d.n.dayOne && d.n.dayOne.special) || '화이트데이';
        say = COPY.say(esc(withDay), esc(special));
      } else {
        const t24 = ((d.dayOne || {}).time24) || '';
        names = ticketNames(c);
        sess = t24 ? COPY.session(t24, COPY.hall) : `단독 상영 · ${COPY.hall}`;
        // 좌석: 선물하는 사람의 이니셜 + 1일의 날짜 (예시의 H14와 같은 규칙)
        seat = `${((c.initials || [])[0]) || 'A'}${d.start.getDate()}`;
        // 질문: 구매자가 바꿨으면 그 문장 (마지막 단어 강조), 아니면 손으로 그린 3줄 그대로
        const qText = q.question && q.question.trim() !== DEFAULT_Q ? q.question.trim() : '';
        if (qText) {
          const len = Array.from(qText).length;
          askHTML = esc(qText).replace(/(\S+)$/, '<em>$1</em>');
          askCls = len > 30 ? ' q-ask--long q-ask--xl' : len > 20 ? ' q-ask--long' : '';
          askLabel = qText;
        }
        // 공개: 1일 날짜 + (~데이) + 시간대 (시간이 없으면 생략) + 구매자의 정답 문구
        const special = (d.n && d.n.dayOne && d.n.dayOne.special) || '';
        const pod = t24 ? partOfDay(d.start.getHours()) : '';
        const tail = special ? `, ${esc(special)}${pod ? ' ' + pod : ''}` : pod ? `, 그 ${pod}` : '';
        // 제목이 이미 "딩동댕!"이라 앞의 "정답!"은 뺀다
        const okRaw = String(q.right || '').trim().replace(/^정답\s*[!！.]*\s*/, '');
        const ok = okRaw ? esc(okRaw) : '그날부터 우리가 됐어.';
        say = `<b>${esc(withDay)}</b>${tail}.<br>${ok}`;
        sayWrong = `<b>${esc(withDay)}</b>${tail}.<br>그날부터 우리가 됐어.`;   // 틀렸을 땐 "맞아!" 같은 정답 문구 대신
      }
      const K = window.LCKit;
      const words = (s) => (K ? K.wordsHTML(s) : esc(s.replace(/\*/g, '')).replace(/\n/g, '<br>'));
      return `
        <div class="q-bg" aria-hidden="true"><i class="q-glow"></i><i class="q-paper"></i></div>
        <div class="q-cam">
          <p class="q-kick k-kicker">${esc(COPY.kicker)}</p>
          <div class="q-head">
            <h2 class="q-h q-ask${askCls}" aria-label="${esc(askLabel)}"><span class="q-ask__in" aria-hidden="true">${askHTML}</span></h2>
            <h2 class="q-h q-ans q-ans--right" aria-hidden="true">${words(COPY.right)}</h2>
            <h2 class="q-h q-ans q-ans--wrong" aria-hidden="true">${words(COPY.wrong)}</h2>
          </div>
          <div class="q-deck" role="group" aria-label="${esc(COPY.group)}">
            ${tk.map(ticketHTML).join('')}
          </div>
          <p class="q-say" aria-hidden="true"${sayWrong ? ` data-wrong="${esc(sayWrong)}"` : ''}>${say}</p>
          <p class="q-hint">${esc(COPY.hint)}</p>
        </div>`;
    },

    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      const deck = el.querySelector('.q-deck');
      const tks = Array.from(el.querySelectorAll('.tk'));
      const tear = tearPaths();
      tks.forEach((b) => { b.style.setProperty('--tear-main', tear.main); b.style.setProperty('--tear-stub', tear.stub); });

      // paper flicks as each ticket lands on the table
      if (!ctx.reduced) [740, 890, 1035].forEach((ms, i) => ctx.later(() => ctx.sfx('deal', { gain: 0.8 + 0.1 * i }), ms));
      // MOTION PASS ambient: warm projector bokeh drifting behind the deck
      if (!ctx.reduced && window.LCKit && LCKit.kr && LCKit.kr.bokeh) LCKit.kr.bokeh(el.querySelector('.q-bg'), { n: 7, seed: 21, size: [12, 30], colors: ['rgba(255,214,160,.16)', 'rgba(232,69,90,.14)', 'rgba(62,142,126,.14)'] });

      const buzz = (n) => { try { if (navigator.vibrate && matchMedia('(pointer: coarse)').matches) navigator.vibrate(n); } catch (e) { /* sem vibração */ } };
      const add = (node, cls) => node && node.classList.add(cls);
      let answered = false;

      // press state (scale .965 while held; the answer fires on click = release / Enter)
      tks.forEach((b) => {
        const up = () => b.classList.remove('is-press');
        b.addEventListener('pointerdown', () => { if (!answered) b.classList.add('is-press'); });
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        b.addEventListener('pointerleave', up);
        b.addEventListener('click', () => answer(b));
      });

      function stampOn(b, text) {
        const main = b.querySelector('.tk__main');
        const s = document.createElement('span');
        s.className = 'tk__stamp'; s.setAttribute('aria-hidden', 'true'); s.textContent = text;
        main.appendChild(s);
        return s;
      }
      function punchOn(b) {
        const main = b.querySelector('.tk__main');
        main.insertAdjacentHTML('beforeend', `<svg class="tk__punch" viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg>`);
      }

      // the validation chain on the right ticket (shared by both paths, shifted on the wrong one)
      function validate(win, t, sweepOthers) {
        ctx.later(() => { add(win, 'is-torn'); buzz(12); ctx.sfx('tear'); }, t.tear);
        if (sweepOthers) ctx.later(() => sweepOthers.forEach((o) => add(o, +o.dataset.i === 1 ? 'is-out-r' : 'is-out-l')), t.sweep);
        ctx.later(() => { stampOn(win, COPY.stampRight); add(win, 'is-stamped'); ctx.sfx('stamp'); buzz(10); }, t.vstamp);
        ctx.later(() => add(win, 'is-squash'), t.squash);
        ctx.later(() => ctx.sfx('success'), t.ding);
        ctx.later(() => { add(el.querySelector('.q-ask'), 'is-out'); add(win, 'is-win'); }, t.hero);
        ctx.later(() => punchOn(win), t.punch - 1);
        // MOTION PASS payoff: 색동 ribbons burst from the validated ticket, a few sparks on the heart punch
        ctx.later(() => {
          const kr = window.LCKit && LCKit.kr;
          if (!kr || !kr.burst || !ctx.current) return;
          const r = win.getBoundingClientRect(), b = el.getBoundingClientRect();
          const x = (((r.left + r.width / 2) - b.left) / b.width * 100).toFixed(1) + '%', y = (((r.top + r.height / 2) - b.top) / b.height * 100).toFixed(1) + '%';
          kr.burst(el, { x, y, n: 26, kind: 'ribbon', spread: 54, ctx });
          kr.burst(el, { x, y, n: 10, kind: 'spark', spread: 30, colors: ['#F2BE3C', '#F7F0E1', '#F6B9CB'], ctx, delay: 120 });
        }, t.punch);
        ctx.later(() => { add(win, 'is-punched'); }, t.punch);
        ctx.later(() => ctx.sfx('punch'), t.pop);
        ctx.later(() => {
          const say = el.querySelector('.q-say'); say.removeAttribute('aria-hidden'); say.setAttribute('role', 'status'); add(say, 'is-on');
        }, t.say);
        ctx.later(() => ctx.done(), t.exit);
      }

      function answer(b) {
        if (answered || !ctx.current) return;
        answered = true;
        b.classList.remove('is-press');
        // freeze every ticket where it is (also mid-deal), then let the answer moves take over
        tks.forEach((x) => {
          const cs = getComputedStyle(x);
          x.style.translate = cs.translate === 'none' ? '0px 0px' : cs.translate;
          x.style.rotate = cs.rotate === 'none' ? '0deg' : cs.rotate;
          x.disabled = true;
        });
        add(deck, 'is-done');
        tks.forEach((x) => { const bd = x.querySelector('.tk__body'); if (bd) bd.classList.remove('k-shimmer'); });   // the torn stub must fly free
        add(b, 'is-pick');
        ctx.sfx('tap'); buzz(30);
        const win = tks.find((x) => x.classList.contains('tk--1'));
        const right = b === win;
        el.classList.add(right ? 'q-right' : 'q-wrong');
        if (!right) { const say = el.querySelector('.q-say'); if (say && say.dataset.wrong) say.innerHTML = say.dataset.wrong; }
        const t = right ? T.right : T.wrong;
        ctx.later(() => add(el.querySelector('.q-hint'), 'is-gone'), t.hint);
        const ans = el.querySelector(right ? '.q-ans--right' : '.q-ans--wrong');
        ans.removeAttribute('aria-hidden');
        ctx.later(() => add(ans, 'is-on'), t.words);

        if (right) {
          validate(win, t, tks.filter((x) => x !== win));
        } else {
          ctx.later(() => ctx.sfx('stamp', { gain: 0.9 }), t.thud);
          ctx.later(() => { stampOn(b, COPY.stampWrong); add(b, 'is-stamped'); buzz(10); }, t.stamp);
          ctx.later(() => add(b, 'is-shake'), t.shake);
          ctx.later(() => ctx.sfx('wrong'), 200);
          const other = tks.find((x) => x !== win && x !== b);
          ctx.later(() => add(other, +other.dataset.i === 1 ? 'is-out-r' : 'is-out-l'), t.other);
          ctx.later(() => add(b, 'is-drop'), t.drop);
          validate(win, t, null);
        }
      }
    },
  });
})();
