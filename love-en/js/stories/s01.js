/* Love Cupido · Retrospectiva · tela 01 · "Qual foi o nosso dia 1?"
   Quiz de três ingressos de cinema distribuídos na mesa. Um toque: o ingresso certo é validado
   (canhoto rasgado, carimbo, furo de coração) e a data aparece por extenso; o errado leva um "OPS!",
   balança que não e cai, e a revelação é a mesma. Sempre avança sozinha (4,45 s / 5,25 s).
   Tempos medidos na referência (spec story-01.md, t = 0 no clique). */
(() => {
  'use strict';

  const COPY = {
    title: 'Qual foi o nosso dia 1?',
    kicker: 'Teste de memória · vale um beijo',
    ask: 'Qual foi\no nosso\n*dia 1?*',
    right: 'Na mosca,\n*amor.*',
    wrong: 'Por pouco!\n*Era este.*',
    say: (date) => `Terça, <b>${date}</b>. A noite em que virou nós dois.`,
    hint: 'Toque na data · só uma chance',
    group: 'Escolha a data do primeiro dia',
    session: 'Sessão 21h30 · Bia & Léo',
    seats: 'Lugares',
    stampRight: 'Certo!',
    stampWrong: 'Ops!',
  };

  // times in ms from the click (reference, clean runs)
  const T = {
    right: { hint: 15, tear: 90, sweep: 330, vstamp: 360, squash: 455, ding: 515, hero: 800, words: 1010, say: 1070, punch: 1100, pop: 1130, exit: 4450 },
    wrong: { hint: 15, thud: 65, stamp: 80, shake: 100, other: 800, drop: 820, tear: 990, vstamp: 1260, squash: 1355, ding: 1400, hero: 1620, words: 1850, say: 1910, punch: 1950, pop: 1980, exit: 5250 },
  };

  const HEART = 'M12 21.2S2.6 15.3 2.6 8.6A5 5 0 0 1 12 6.1a5 5 0 0 1 9.4 2.5c0 6.7-9.4 12.6-9.4 12.6z';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function tickets(d) {
    const q = (d && d.quiz) || {};
    let opts = (q.options || []).slice(0, 3);
    if (opts.length < 3) {
      opts = [
        { label: '14 de março de 2023', day: 14, year: 2023, weekday: 'terça-feira', right: true },
        { label: '14 de abril de 2023', day: 14, year: 2023, weekday: 'sexta-feira' },
        { label: '3 de março de 2023', day: 3, year: 2023, weekday: 'sexta-feira' },
      ];
    }
    // the right ticket always sits on top (reference)
    opts.sort((a, b) => (b.right ? 1 : 0) - (a.right ? 1 : 0));
    return opts.map((o) => {
      const parts = String(o.label).split(' de ');
      const month = parts[1] || '';
      const mi = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'].indexOf(month);
      const no = String(o.day).padStart(2, '0') + String(mi + 1).padStart(2, '0');
      return { label: o.label, day: o.day, month, year: o.year, wd: String(o.weekday || '').split('-')[0], right: !!o.right, no };
    });
  }

  // "Sessão 21h30 · Bia & Léo": hora do dia 1 (se houver) + nomes; nomes longos → primeiros nomes; sem hora → "Sessão única"
  function sessionLabel(d) {
    if (!d || !d.custom) return COPY.session;
    const c = d.couple || {}, time = (d.dayOne && d.dayOne.time) || '';
    const first = (s) => String(s || '').trim().split(/\s+/)[0];
    const base = time ? `Sessão ${time}` : 'Sessão única';
    let names = c.names || `${c.from} & ${c.to}`;
    if ((base + ' · ' + names).length > 26) names = `${first(c.from)} & ${first(c.to)}`;
    return (base + ' · ' + names).length > 26 ? names : `${base} · ${names}`;
  }

  function ticketHTML(t, i, session) {
    return `
      <button class="tk tk--${i + 1}" type="button" aria-label="${esc(t.label)}" data-i="${i}">
        <span class="tk__float k-float" style="--k-phase:${(-1.7 * i).toFixed(1)}s">
          <span class="tk__body">
            <span class="tk__main">
              <span class="tk__top"><span class="tk__ses">${esc(session)}</span><span class="tk__no">Nº ${t.no}</span></span>
              <span class="tk__date">
                <span class="tk__day">${t.day}</span>
                <span class="tk__mw"><span class="tk__mon">${esc(t.month)}</span><span class="tk__wd">${esc(t.wd)} · ${t.year}</span></span>
              </span>
            </span>
            <span class="tk__stub" aria-hidden="true">
              <svg class="tk__heart" viewBox="0 0 24 24"><path d="${HEART}"/><path class="tk__arrow" d="M3.2 19.6 20.8 4.4"/><path class="tk__tip" d="M20.8 4.4l-4.3.5 1.5 2.4z"/></svg>
              <span class="tk__n">2</span>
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
      const right = tk.find((t) => t.right) || tk[0];
      const K = window.LCKit;
      const words = (s) => (K ? K.wordsHTML(s) : esc(s.replace(/\*/g, '')).replace(/\n/g, '<br>'));
      const session = sessionLabel(d);
      const q = (d && d.quiz) || {};
      const custom = !!(d && d.custom);
      // pergunta: a do cliente (se ele trocou a padrão) no lugar do "Qual foi o nosso dia 1?" desenhado
      const DEFAULT_Q = 'Em que dia tudo começou?';
      const qText = custom && q.question && q.question.trim() !== DEFAULT_Q ? q.question.trim() : '';
      const askHTML = qText
        ? esc(qText).replace(/(\S+)$/, '<em>$1</em>')
        : esc(COPY.ask).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
      const askCls = qText ? (qText.length > 30 ? ' q-ask--long q-ask--xl' : qText.length > 18 ? ' q-ask--long' : '') : '';
      // revelação: dia da semana e data do dia 1 + textos do quiz do cliente (sem "tenta de novo": aqui não há segunda chance)
      const wd = right.wd ? cap(right.wd) : 'Terça';
      const date = esc(right.label);
      const okText = custom && q.right ? esc(q.right) : '';
      const badText = custom && q.wrong && !/de novo|outra vez|tenta|tente/i.test(q.wrong) ? esc(q.wrong) : '';
      const sayRight = custom ? `${wd}, <b>${date}</b>. ${okText || 'O dia em que virou nós dois.'}` : COPY.say(date);
      const sayWrong = custom ? `${wd}, <b>${date}</b>. ${badText || 'O dia em que tudo mudou.'}` : sayRight;
      return `
        <div class="q-cam">
          <p class="q-kick k-kicker">${esc(COPY.kicker)}</p>
          <div class="q-head">
            <h2 class="q-h q-ask${askCls}" aria-label="${esc(qText || COPY.title)}"><span aria-hidden="true">${askHTML}</span></h2>
            <h2 class="q-h q-ans q-ans--right" aria-hidden="true">${words(COPY.right)}</h2>
            <h2 class="q-h q-ans q-ans--wrong" aria-hidden="true">${words(COPY.wrong)}</h2>
          </div>
          <div class="q-deck" role="group" aria-label="${esc(COPY.group)}">
            ${tk.map((t, i) => ticketHTML(t, i, session)).join('')}
          </div>
          <p class="q-say" aria-hidden="true" data-wrong="${esc(sayWrong)}">${sayRight}</p>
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
