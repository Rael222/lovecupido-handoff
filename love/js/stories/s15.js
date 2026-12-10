/* Love Cupido · Retrospectiva · tela 15 · "Três coisas só nossas" (gated, controls 'skip')
   Seção violeta "top 3": um maço de três cartas lacradas. Toque no lacre: a cera racha em duas metades que caem,
   lascas voam, o barbante se solta, a aba vira para trás e a carta aparece escrita à mão palavra por palavra,
   enquanto o número grande se enche de lima. Toque na carta aberta: ela sai pela direita e volta para o fundo
   do maço, a próxima sobe. Abrir uma já mostra "Continuar"; abrir as três troca a dica por uma frase final.
   Tudo é animação CSS disparada por classe (pausa grátis) + ctx.later para o estado; nada de transition. */
(() => {
  'use strict';

  const COPY = {
    kicker: 'Top 3 · Segredos nossos',
    of: '/3',
    hintSeal: 'Toque no lacre pra abrir',
    hintCard: 'Toque na carta pra trocar',
    end: 'Um idioma com só\ndois falantes.',
    pill: 'Continuar',
    deck: 'Três cartas lacradas',
  };
  /* our own envelope lines (the quotes themselves come from d.secrets) */
  const FRONTS = ['Me derreto quando você…', 'Nosso ritual de sexta…', 'Até hoje eu lembro…'];
  const NOTES = ['— Pode desafinar à vontade.', '— Os 10 minutos mais felizes.', '— Melhor sim da minha vida.'];
  const FALLBACK = [
    'canta errado todas as músicas no carro. E com toda a confiança do mundo.',
    'pedir pizza, escolher um filme por 40 minutos e dormir nos primeiros 10.',
    'do seu sorriso quando eu disse que topava aquele café.',
  ];

  /* deck slots (reference, in du / deg): front, second, third */
  const SLOTS = [
    { x: 0, y: 0, r: -1.5, s: 1, z: 10, sh: 0 },
    { x: 3.6, y: 4.1, r: 3.5, s: 0.955, z: 9, sh: 0.2 },
    { x: -2.56, y: 7.7, r: -4.5, s: 0.91, z: 8, sh: 0.3 },
  ];
  /* entrance: where each card rises from (du / deg) and when it fades in (ms from t = 0 = start of the heart wipe;
     the cards start rising at once, hidden, and fade in back to front while the heart opens) */
  const RISE = [
    { y: 41, r: 8, at: 490 },
    { y: 46.2, r: 2, at: 370 },
    { y: 51.3, r: -4, at: 250 },
  ];
  const T = {
    ready: 520,          // taps accepted once the front card is visible
    shuffle: 760,        // longest shuffle animation
    pill: 1300,          // pill appears (first open only)
    hand: 1460,          // closing hand line (third open)
    lift: 250,           // third open: the deck moves up to make room for the closing line (reference: ~260 ms)
    busyOpen: 650,       // seal animations far enough along to accept a shuffle tap
  };

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- wax seal (same drawing as tela 14: irregular blob, pressed disc, heart pierced by an arrow) ---------- */
  const BLOB = (() => {
    const n = 26, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 44 + 2.3 * Math.sin(5 * a + 0.6) + 1.5 * Math.sin(9 * a + 1.9) + 1.1 * Math.sin(13 * a + 0.4);
      pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
    }
    const f = (v) => v.toFixed(2);
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d + 'Z';
  })();
  const HEART = 'M50 63.5C41.2 57.6 34.6 52.2 34.6 45.4 34.6 40.6 38.2 37.2 42.6 37.2 45.9 37.2 48.6 39 50 41.8 51.4 39 54.1 37.2 57.4 37.2 61.8 37.2 65.4 40.6 65.4 45.4 65.4 52.2 58.8 57.6 50 63.5Z';
  const ARROW = 'M28.6 61.4L37.4 56.2M62.8 42L71.2 37M71.2 37L64.9 37.6 68.4 41.6Z'
    + 'M28.6 61.4L26.1 58.6M30.4 60.3L27.9 57.5M28.6 61.4L27.6 65M30.4 60.3L29.4 63.9';
  function seal(uid) {
    const g = `lc15w${uid}`, d = `lc15d${uid}`, e = `lc15e${uid}`;
    return `<svg class="s15-seal__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${g}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#F65461"/><stop offset=".42" stop-color="#D4192A"/><stop offset=".82" stop-color="#9C0C19"/><stop offset="1" stop-color="#7C0711"/></radialGradient>
        <radialGradient id="${d}" cx="50%" cy="46%" r="58%"><stop offset="0" stop-color="#C2131F"/><stop offset="1" stop-color="#A00E1A"/></radialGradient>
        <linearGradient id="${e}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E030B" stop-opacity=".75"/><stop offset=".55" stop-color="#5E030B" stop-opacity="0"/><stop offset="1" stop-color="#FF9AA0" stop-opacity=".55"/></linearGradient>
      </defs>
      <path d="${BLOB}" fill="#3A0610" opacity=".22" transform="translate(1.6 3.8)"/>
      <path d="${BLOB}" fill="url(#${g})"/>
      <path d="${BLOB}" fill="none" stroke="#FFB4B8" stroke-opacity=".32" stroke-width=".9"/>
      <circle cx="50" cy="50" r="30.5" fill="url(#${d})"/>
      <circle cx="50" cy="50" r="30.5" fill="none" stroke="url(#${e})" stroke-width="2.6"/>
      <circle cx="50" cy="50" r="25.8" fill="none" stroke="#FFC2C5" stroke-opacity=".26" stroke-width=".9"/>
      <g transform="translate(0 1.5)" opacity=".7" fill="#62040D" stroke="#62040D"><path d="${HEART}" stroke="none"/><path d="${ARROW}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="translate(-.5 -.7)" opacity=".45" fill="#FF9DA3" stroke="#FF9DA3"><path d="${HEART}" stroke="none"/><path d="${ARROW}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g fill="#DF2C3A" stroke="#DF2C3A"><path d="${HEART}" stroke="none"/><path d="${ARROW}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g>
      <path d="M43.4 41.2c-2.6.3-4.6 2.4-4.6 5" fill="none" stroke="#FFC9CC" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/>
      <ellipse cx="34" cy="27.5" rx="8.5" ry="4.2" transform="rotate(-32 34 27.5)" fill="#fff" opacity=".2"/>
      <ellipse cx="29.6" cy="33.8" rx="2.2" ry="1.2" transform="rotate(-32 29.6 33.8)" fill="#fff" opacity=".28"/>
    </svg>`;
  }

  /* ---------- wax chips that burst out when the seal cracks (deterministic per card) ---------- */
  function rng(seed) {                                   // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shards(k) {
    const r = rng(1507 + k * 97), out = [];
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;                       // alternate left / right of the crack
      const ox = side * (0.4 + r() * 4.2), oy = -7 + r() * 14;
      const sx = side * (3.2 + r() * 5.5);               // horizontal throw (reference ±34 px max)
      const su = 3.8 + r() * 5.9;                        // rise 15-38 px
      const sd = 9 + r() * 10.2;                         // fall 35-75 px
      const sr = side * (80 + r() * 60);                 // spin 80-140deg
      const w = 2.2 + r() * 2;
      out.push(`<span class="s15-sh s15-sh--${i % 3}" style="--ox:${ox.toFixed(2)};--oy:${oy.toFixed(2)};--sx:${sx.toFixed(2)};--su:${su.toFixed(2)};--sd:${sd.toFixed(2)};--sr:${sr.toFixed(0)};--w:${w.toFixed(2)}"><i><b></b></i></span>`);
    }
    return out.join('');
  }

  const tf = (q) => `--x:${q.x};--y:${q.y};--r:${q.r};--s:${q.s};--sh:${q.sh};z-index:${q.z}`;

  function quoteHTML(text) {
    let t = String(text).trim();
    t = t.charAt(0).toUpperCase() + t.slice(1);
    const words = `“${t}”`.split(/\s+/);
    return {
      n: words.length,
      html: words.map((w, i) => `<span class="s15-w" style="--i:${i}">${esc(w)}</span>`).join(' '),
      label: `“${t}”`,
    };
  }

  function cardHTML(k, sec, custom) {
    const q = quoteHTML(sec.text);
    // the example keeps our own envelope lines; a customer's card shows the opening line they wrote
    const front = custom ? (sec.front || FRONTS[k] || '') : (FRONTS[k] || sec.front || '');
    const note = custom ? '' : (NOTES[k] || '');
    return `
      <div class="s15-card s15-c${k}${k === 0 ? ' is-front' : ''}" data-k="${k}" style="${tf(SLOTS[k])};--ry:${RISE[k].y};--rr:${RISE[k].r};--od:${RISE[k].at}ms;--nd:${700 + 50 * (q.n - 1) + 250}ms">
        <span class="s15-paper"></span>
        <span class="s15-frameline"></span>
        <span class="s15-ruled"></span>
        <div class="s15-letter" aria-hidden="true">
          <p class="s15-prompt">${esc(front)}</p>
          <p class="s15-quote" aria-label="${esc(q.label)}"><span aria-hidden="true">${q.html}</span></p>
          <p class="s15-note">${esc(note)}</p>
        </div>
        <span class="s15-flap" aria-hidden="true"><span class="s15-flap__shade"></span><span class="s15-flap__face"><span class="s15-flap__txt">${esc(front)}</span></span></span>
        <span class="s15-cord s15-cord--l" aria-hidden="true"></span><span class="s15-cord s15-cord--r" aria-hidden="true"></span>
        <button class="s15-seal" type="button" aria-label="Abrir o lacre da carta ${k + 1}"${k === 0 ? '' : ' tabindex="-1"'}>
          <span class="s15-seal__whole">${seal(`${k}a`)}</span>
          <span class="s15-half s15-half--l">${seal(`${k}b`)}</span>
          <span class="s15-half s15-half--r">${seal(`${k}c`)}</span>
          <span class="s15-shards" aria-hidden="true">${shards(k)}</span>
        </button>
        <span class="s15-shade" aria-hidden="true"></span>
        <button class="s15-hit" type="button" tabindex="-1" aria-label="Ver a próxima carta"></button>
      </div>`;
  }

  LCStories.define('s15', {
    title: 'Três coisas só nossas',
    html(d) {
      const src = (d && Array.isArray(d.secrets) && d.secrets.length >= 3) ? d.secrets : FALLBACK.map((text) => ({ text }));
      const secs = [0, 1, 2].map((k) => ({ front: src[k].front, text: src[k].text || FALLBACK[k] }));
      const nums = [0, 1, 2].map((k) => `<span class="s15-n s15-n${k}${k === 0 ? ' is-cur' : ''}"><span class="s15-n__o">${k + 1}</span><span class="s15-n__f">${k + 1}</span></span>`).join('');
      return `
      <div class="k-scene tone-violet s15">
        <div class="s15-head">
          <p class="k-kicker s15-kick">${esc(COPY.kicker)}</p>
          <div class="s15-count" aria-hidden="true">${nums}<span class="s15-of">${esc(COPY.of)}</span></div>
        </div>
        <div class="s15-deck" data-nonav role="group" aria-label="${esc(COPY.deck)}">${secs.map((s, k) => cardHTML(k, s, !!(d && d.custom))).join('')}</div>
        <div class="s15-foot">
          <div class="s15-line">
            <p class="k-hint k-hint--strong s15-hint s15-hint--seal is-on">${esc(COPY.hintSeal)}</p>
            <p class="k-hint k-hint--strong s15-hint s15-hint--card" aria-hidden="true">${esc(COPY.hintCard)}</p>
          </div>
          <p class="k-hand s15-end" aria-hidden="true">${esc(COPY.end).replace('\n', '<br>')}</p>
          <button class="k-pill s15-pill" type="button" tabindex="-1" aria-hidden="true">${esc(COPY.pill)}</button>
        </div>
        <p class="s15-live" aria-live="polite"></p>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const R = ctx.reduced;
      const $ = (s) => el.querySelector(s);
      const cards = Array.from(el.querySelectorAll('.s15-card'));
      const nums = Array.from(el.querySelectorAll('.s15-n'));
      const foot = $('.s15-foot'), hintSeal = $('.s15-hint--seal'), hintCard = $('.s15-hint--card');
      const endLine = $('.s15-end'), pill = $('.s15-pill'), live = $('.s15-live'), scene = $('.s15');

      let order = [0, 1, 2];                             // order[0] = card on top
      let ready = false, busy = false, pillReady = false, opened = 0, ended = false;
      const flip = [0, 0, 0];                            // per card: alternates a/b animation names so they restart
      const numFlip = [0, 0, 0];

      ctx.later(() => { ready = true; }, R ? 0 : T.ready);

      function setHint(which) {                          // 'seal' | 'card' | null
        const on = which === 'seal' ? hintSeal : which === 'card' ? hintCard : null;
        [hintSeal, hintCard].forEach((h) => {
          const want = h === on;
          if (want === h.classList.contains('is-on')) return;
          h.classList.add('is-anim');
          h.classList.toggle('is-on', want);
          h.classList.toggle('is-off', !want);
          h.setAttribute('aria-hidden', want ? 'false' : 'true');
        });
      }

      function open(k) {
        const c = cards[k];
        if (!ready || busy || c.classList.contains('is-open') || order[0] !== k || ctx.paused) return;
        busy = true;
        c.classList.add('is-open');
        c.querySelector('.s15-letter').removeAttribute('aria-hidden');
        const sealBtn = c.querySelector('.s15-seal');
        sealBtn.setAttribute('tabindex', '-1');
        const hit = c.querySelector('.s15-hit');
        hit.removeAttribute('tabindex');
        nums[k].classList.add('is-filled');
        ctx.sfx('seal');                                                     // the wax cracks in two
        ctx.later(() => ctx.sfx('envelope'), 110);                           // the flap swings back (s15.css: 85 ms)
        opened++;
        live.textContent = `${c.querySelector('.s15-prompt').textContent} ${c.querySelector('.s15-quote').getAttribute('aria-label')}`;
        if (opened === 1) {
          foot.classList.add('is-up');
          ctx.later(() => {
            pill.classList.add('is-shown');
            pill.removeAttribute('tabindex'); pill.removeAttribute('aria-hidden');
            pillReady = true;
          }, R ? 0 : T.pill);
        }
        if (opened === 3) {
          ended = true;
          setHint(null);
          ctx.later(() => scene.classList.add('is-ended'), R ? 0 : T.lift);   // deck lifts to make room for the closing line
          ctx.later(() => { endLine.classList.add('is-shown'); endLine.removeAttribute('aria-hidden'); }, R ? 0 : T.hand);
        } else {
          setHint('card');
        }
        ctx.later(() => { busy = false; if (document.activeElement === sealBtn) hit.focus({ preventScroll: true }); }, R ? 0 : T.busyOpen);
      }

      function setVars(c, q, from) {
        c.style.setProperty('--fx', from.x); c.style.setProperty('--fy', from.y);
        c.style.setProperty('--fr', from.r); c.style.setProperty('--fs', from.s);
        c.style.setProperty('--fsh', from.sh);
        c.style.setProperty('--x', q.x); c.style.setProperty('--y', q.y);
        c.style.setProperty('--r', q.r); c.style.setProperty('--s', q.s);
        c.style.setProperty('--sh', q.sh);
        c.style.zIndex = q.z;
      }
      function play(c, kind) {                            // kind: 'mv' (slot to slot) | 'out' (front to back)
        const k = +c.dataset.k;
        flip[k] ^= 1;
        const ab = flip[k] ? 'a' : 'b';
        c.classList.remove('mv-a', 'mv-b', 'out-a', 'out-b');
        c.classList.add(`${kind}-${ab}`);
      }

      function shuffle() {
        if (!ready || busy || ctx.paused) return;
        const top = order[0];
        if (!cards[top].classList.contains('is-open')) return;
        busy = true;
        const next = [order[1], order[2], order[0]];
        next.forEach((k, slot) => {
          const c = cards[k], prev = SLOTS[order.indexOf(k)];
          setVars(c, SLOTS[slot], prev);
          play(c, k === top ? 'out' : 'mv');
          c.classList.toggle('is-front', slot === 0);
          if (slot === 0) c.style.setProperty('--bd', '760ms');   // the new top seal starts breathing once it has landed
          const sealBtn = c.querySelector('.s15-seal'), hit = c.querySelector('.s15-hit');
          const isOpen = c.classList.contains('is-open');
          if (slot === 0 && !isOpen) sealBtn.removeAttribute('tabindex'); else sealBtn.setAttribute('tabindex', '-1');
          if (slot === 0 && isOpen) hit.removeAttribute('tabindex'); else hit.setAttribute('tabindex', '-1');
        });
        const wasFocused = cards[top].contains(document.activeElement);
        order = next;
        /* numerals: the old one slides up and out, the new one rises in (250 ms later, 600 ms house) */
        const nOld = nums[top], nNew = nums[order[0]];
        [[nOld, 'out'], [nNew, 'in']].forEach(([n, kind]) => {
          const k = nums.indexOf(n);
          numFlip[k] ^= 1;
          n.classList.remove('in-a', 'in-b', 'out-a', 'out-b', 'is-cur');
          n.classList.add(`${kind}-${numFlip[k] ? 'a' : 'b'}`);
        });
        nNew.classList.add('is-cur');
        const front = cards[order[0]];
        if (!ended) setHint(front.classList.contains('is-open') ? 'card' : 'seal');
        live.textContent = `Carta ${order[0] + 1} de 3`;
        ctx.sfx('deal', { gain: 0.85 });                                     // the card slides back under the pack
        ctx.later(() => {
          busy = false;
          if (wasFocused) {
            const t = front.classList.contains('is-open') ? front.querySelector('.s15-hit') : front.querySelector('.s15-seal');
            t.focus({ preventScroll: true });
          }
        }, R ? 0 : T.shuffle);
      }

      cards.forEach((c, k) => {
        c.querySelector('.s15-seal').addEventListener('click', (e) => { e.stopPropagation(); open(k); });
        c.querySelector('.s15-hit').addEventListener('click', (e) => { e.stopPropagation(); if (order[0] === k) shuffle(); });
      });
      pill.addEventListener('click', () => { if (pillReady && !ctx.paused) ctx.done(); });
    },
  });
})();
