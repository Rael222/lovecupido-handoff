/* Love Cupido · Retrospectiva · tela 01 · クイズ「すべてが始まった日は？」 (edição japonesa: 入場券 de cinema japonês)
   Quiz de três ingressos de cinema distribuídos na mesa. Um toque: o ingresso certo é validado
   (canhoto rasgado, carimbo, furo de coração) e a data aparece por extenso; o errado leva um "OPS!",
   balança que não e cai, e a revelação é a mesma. Sempre avança sozinha (4,45 s / 5,25 s).
   Tempos medidos na referência (spec story-01.md, t = 0 no clique). */
(() => {
  'use strict';

  const COPY = {
    title: 'すべてが始まった日は？',
    kicker: 'ちょっとクイズ・当たったらキスひとつ',
    ask: 'すべてが\n*始まった日*は？',
    right: '正解。\n*さすが*だね。',
    wrong: 'ざんねん！\n*正解はこれ。*',
    say: (date) => `<b>${date}</b><br>なんでもない火曜日が、<br>ふたりの記念日になった。`,
    hint: 'チケットをタップ・チャンスは一回だけ',
    group: 'はじまりの日のチケットを選んでね',
    admit: '入場券',
    show: '21:30 上映',
    half: '半券',
    seats: 'ふたり席',
    theater: '下北沢・ふたりの映画館',
    side: 'ふたりの映画館　本日上映',
    stampRight: ['解', '正'],   // the seal lays columns right-to-left: this order reads 正解 like a modern stamp
    stampWrong: 'ざんねん',
  };

  // times in ms from the click (reference, clean runs)
  const T = {
    right: { hint: 15, tear: 90, sweep: 330, vstamp: 360, squash: 455, ding: 515, hero: 800, words: 1010, say: 1070, punch: 1100, pop: 1130, exit: 4450 },
    wrong: { hint: 15, thud: 65, stamp: 80, shake: 100, other: 800, drop: 820, tear: 990, vstamp: 1260, squash: 1355, ding: 1400, hero: 1620, words: 1850, say: 1910, punch: 1950, pop: 1980, exit: 5250 },
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function tickets(d) {
    const q = (d && d.quiz) || {};
    let opts = (q.options || []).slice(0, 3);
    if (opts.length < 3) {
      opts = [
        { label: '2023年3月14日', day: 14, month: '3月', year: 2023, weekday: '火曜日', right: true },
        { label: '2023年4月14日', day: 14, month: '4月', year: 2023, weekday: '金曜日' },
        { label: '2023年3月3日', day: 3, month: '3月', year: 2023, weekday: '金曜日' },
      ];
    }
    // the right ticket always sits on top (reference)
    opts = opts.slice().sort((a, b) => (b.right ? 1 : 0) - (a.right ? 1 : 0));
    return opts.map((o) => {
      const mi = parseInt(o.month, 10) || 1;
      const no = String(mi).padStart(2, '0') + String(o.day).padStart(2, '0');
      const wd = String(o.weekday || '');
      return { label: o.label, day: o.day, month: o.month || mi + '月', year: o.year, wd, wd1: wd.charAt(0), right: !!o.right, no };
    });
  }

  const PETAL = 'M10 23.5C3.2 19 .2 11.6 3.1 5.2 4.6 1.8 8 1.2 10 4.3 12 1.2 15.4 1.8 16.9 5.2 19.8 11.6 16.8 19 10 23.5Z';
  const blossom = (cls) => `<svg class="${cls}" viewBox="-25 -25 50 50" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<path d="${PETAL}" transform="rotate(${i * 72}) translate(-10 -23.5)"/>`).join('')}</svg>`;

  // buyer gift: show time = the day-one time ("21:30 上映"; no time → "本日上映"), theater = the day-one spot/city
  function showLabel(d) {
    if (!d || !d.custom) return COPY.show;
    const st = d.start instanceof Date ? d.start : null;
    return (d.dayOne && d.dayOne.time && st) ? `${st.getHours()}:${String(st.getMinutes()).padStart(2, '0')} 上映` : '本日上映';
  }
  function theaterLabel(d) {
    if (!d || !d.custom) return COPY.theater;
    const pl = String((d.dayOne && d.dayOne.place) || (d.couple && d.couple.city) || '').split('・').filter(Boolean);
    const spot = Array.from(pl.length ? pl[pl.length - 1] : '').slice(0, 9).join('');
    return spot ? `${spot}・ふたりの映画館` : 'ふたりの映画館';
  }

  function ticketHTML(t, i, show, theater) {
    return `
      <button class="tk tk--${i + 1}" type="button" aria-label="${esc(t.label + '（' + t.wd1 + '）')}" data-i="${i}">
        <span class="tk__float k-float" style="--k-phase:${(-1.7 * i).toFixed(1)}s">
          <span class="tk__body">
            <span class="tk__main"><i class="wa-washi"></i>
              <span class="tk__top"><span class="tk__adm">${esc(COPY.admit)}</span><span class="tk__show">${esc(show || COPY.show)}</span><span class="tk__no">No.${t.no}</span></span>
              <span class="tk__date">
                <span class="tk__ym"><span class="tk__yr">${t.year}年</span><span class="tk__mon">${esc(t.month)}</span></span>
                <span class="tk__day">${t.day}</span>
                <span class="tk__dw"><span class="tk__ni">日</span><span class="tk__wd">（${esc(t.wd1)}）</span></span>
              </span>
              <span class="tk__foot">${esc(theater || COPY.theater)}</span>
            </span>
            <span class="tk__stub" aria-hidden="true"><i class="wa-washi"></i>
              <span class="tk__half">${esc(COPY.half)}</span>
              ${blossom('tk__bl')}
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
    bg: '#171412', ink: '#F3ECDF', tone: 'light',
    controls: 'min', bgTap: true,
    kitTone: 'black',

    html(d) {
      const tk = tickets(d);
      const right = tk.find((t) => t.right) || tk[0];
      const K = window.LCKit;
      const words = (s) => (K ? K.wordsHTML(s) : esc(s.replace(/\*/g, '')).replace(/\n/g, '<br>'));
      const q = (d && d.quiz) || {};
      const custom = !!(d && d.custom);
      const show = showLabel(d), theater = theaterLabel(d);
      // question: the buyer's own (if changed from the default) instead of the drawn 「すべてが始まった日は？」
      const DEFAULT_Q = 'すべてが始まった日は？';
      const qText = custom && q.question && q.question.trim() !== DEFAULT_Q ? q.question.trim() : '';
      const askHTML = qText ? esc(qText) : esc(COPY.ask).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
      const askCls = qText ? (qText.length > 22 ? ' q-ask--long q-ask--xl' : qText.length > 12 ? ' q-ask--long' : '') : '';
      // reveal: the date of day one + the buyer's quiz texts (no "try again": there is no second chance here)
      const date = esc(right.label + '（' + right.wd1 + '）');
      const dayLine = `なんでもない${esc(right.wd || '一日')}が、<br>ふたりの記念日になった。`;
      const okText = custom && q.right ? esc(String(q.right).replace(/^正解[！!。、]?\s*/, '')) : '';
      const badText = custom && q.wrong && !/もう一回|もう一度|もういちど|再挑戦|リトライ/.test(q.wrong) ? esc(q.wrong) : '';
      const sayRight = custom ? `<b>${date}</b><br>${okText || dayLine}` : COPY.say(date);
      const sayWrong = custom ? `<b>${date}</b><br>${badText || dayLine}` : sayRight;
      return `
        <div class="q-cam">
          <i class="q-beam" aria-hidden="true"></i>
          <p class="q-side wa-tate" aria-hidden="true">${esc(COPY.side)}</p>
          <p class="q-kick k-kicker">${esc(COPY.kicker)}</p>
          <div class="q-head">
            <h2 class="q-h q-ask${askCls}" aria-label="${esc(qText || COPY.title)}"><span aria-hidden="true">${askHTML}</span></h2>
            <h2 class="q-h q-ans q-ans--right" aria-hidden="true">${words(COPY.right)}</h2>
            <h2 class="q-h q-ans q-ans--wrong" aria-hidden="true">${words(COPY.wrong)}</h2>
          </div>
          <div class="q-deck" role="group" aria-label="${esc(COPY.group)}">
            ${tk.map((t, i) => ticketHTML(t, i, show, theater)).join('')}
          </div>
          <p class="q-say" aria-hidden="true" data-wrong="${esc(sayWrong).replace(/"/g, '&quot;')}">${sayRight}</p>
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

      const buzz = (n) => { try { if (navigator.vibrate && matchMedia('(pointer: coarse)').matches) navigator.vibrate(n); } catch (e) { /* sem vibração */ } };
      const add = (node, cls) => node && node.classList.add(cls);
      let answered = false;

      // press state (scale .965 while held; the answer fires on click = release / Enter)
      tks.forEach((b) => {
        const up = () => b.classList.remove('is-press');
        b.addEventListener('pointerdown', (e) => {
          if (answered) return;
          b.classList.add('is-press');
          // a drop of ink spreads where the finger touched the paper
          if (ctx.reduced) return;
          const body = b.querySelector('.tk__main'), r = body.getBoundingClientRect();
          if (!r.width) return;
          const ink = document.createElement('i');
          ink.className = 'tk__ink'; ink.setAttribute('aria-hidden', 'true');
          ink.style.left = ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%';
          ink.style.top = ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%';
          body.appendChild(ink);
          ctx.later(() => ink.remove(), 800);
        });
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        b.addEventListener('pointerleave', up);
        b.addEventListener('click', () => answer(b));
      });

      function stampOn(b, kind) {
        const main = b.querySelector('.tk__main');
        if (kind === 'right' && window.LCKit && LCKit.hanko) {
          main.insertAdjacentHTML('beforeend', LCKit.hanko(COPY.stampRight, { size: 'calc(15.5 * var(--k-fs))', round: true, rot: -12, cls: 'tk__seal wa-stamp' }));
          return main.lastElementChild;
        }
        const s = document.createElement('span');
        s.className = 'tk__stamp'; s.setAttribute('aria-hidden', 'true'); s.textContent = kind === 'right' ? COPY.stampRight.slice().reverse().join('') : COPY.stampWrong;
        main.appendChild(s);
        return s;
      }
      function punchOn(b) {
        const main = b.querySelector('.tk__main');
        main.insertAdjacentHTML('beforeend', blossom('tk__punch'));
      }

      // the validation chain on the right ticket (shared by both paths, shifted on the wrong one)
      function validate(win, t, sweepOthers) {
        ctx.later(() => { add(win, 'is-torn'); buzz(12); ctx.sfx('tear'); }, t.tear);
        if (sweepOthers) ctx.later(() => sweepOthers.forEach((o) => add(o, +o.dataset.i === 1 ? 'is-out-r' : 'is-out-l')), t.sweep);
        ctx.later(() => { stampOn(win, 'right'); add(win, 'is-stamped'); ctx.sfx('stamp'); buzz(10); }, t.vstamp);
        ctx.later(() => add(win, 'is-squash'), t.squash);
        ctx.later(() => ctx.sfx('success'), t.ding);
        ctx.later(() => { add(el.querySelector('.q-ask'), 'is-out'); add(win, 'is-win'); }, t.hero);
        // the win gets one quiet 花火 behind the hero ticket (only when she got it right)
        if (sweepOthers && !ctx.reduced && window.LCKit && LCKit.hanabiHTML) {
          ctx.later(() => {
            deck.insertAdjacentHTML('beforebegin', LCKit.hanabiHTML({ x: '58%', y: 'calc(var(--y0) + 112 * var(--k-fs))', size: '78cqw', color: '#E8C872', color2: '#F1BCC6', count: 24, d: '0ms', seed: 14, cls: 'q-hanabi' }));
          }, t.hero + 120);
        }
        ctx.later(() => punchOn(win), t.punch - 1);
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
        add(b, 'is-pick');
        ctx.sfx('tap'); buzz(30);
        const win = tks.find((x) => x.classList.contains('tk--1'));
        const right = b === win;
        el.classList.add(right ? 'q-right' : 'q-wrong');
        const t = right ? T.right : T.wrong;
        if (!right) { const say = el.querySelector('.q-say'); if (say && say.dataset.wrong) say.innerHTML = say.dataset.wrong; }
        ctx.later(() => add(el.querySelector('.q-hint'), 'is-gone'), t.hint);
        const ans = el.querySelector(right ? '.q-ans--right' : '.q-ans--wrong');
        ans.removeAttribute('aria-hidden');
        ctx.later(() => add(ans, 'is-on'), t.words);

        if (right) {
          validate(win, t, tks.filter((x) => x !== win));
        } else {
          ctx.later(() => ctx.sfx('stamp', { gain: 0.9 }), t.thud);
          ctx.later(() => { stampOn(b, 'wrong'); add(b, 'is-stamped'); buzz(10); }, t.stamp);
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
