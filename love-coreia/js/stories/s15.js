/* Love Cupido · Retrospectiva · tela 15 · "우리만 아는 세 가지" (gated, controls 'skip')
   Violet "top 3" section: a pack of three 한지 envelopes (the ones dealt in tela 14), each tied with a 매듭 cord and
   sealed with 다홍 wax pressed with a 무궁화. Tap the seal: the wax cracks in two halves that fall, chips fly, the cord
   lets go, the flap swings back and the letter appears handwritten word by word (Gaegu), while the big numeral fills.
   Tap the open letter: it slides out to the right and back to the bottom of the pack, the next one comes up. Opening
   one already shows the pill; opening all three swaps the hint for a closing line.
   All CSS animation triggered by class (free pause) + ctx.later for state; no transitions. */
(() => {
  'use strict';

  const COPY = {
    kicker: '우리만 아는 세 가지',
    of: '/3',
    hintSeal: '봉인을 눌러서 열어봐',
    hintCard: '편지를 눌러서 넘겨봐',
    end: '세상에 딱 두 사람만\n쓰는 언어.',
    pill: '다음으로',
    deck: '봉인된 편지 세 통',
    seal: (k) => `${k + 1}번째 편지 봉인 열기`,
    hit: '다음 편지 보기',
    live: (k) => `편지 ${k + 1} / 3`,
    to: (d) => `${(d && d.couple && d.couple.to) || '도윤'}에게`,
  };
  /* our own closing lines under each letter (the fronts and the quotes come from d.secrets) */
  const NOTES = ['— 계속 그렇게 틀리게 불러줘.', '— 그 10분이 제일 행복해.', '— 그 커피, 아직도 고마워.'];
  const FALLBACK = [
    { front: '네가 이럴 때 너무 좋아…', text: '차에서 노래 가사를 다 틀리게, 그것도 엄청 당당하게 부를 때.' },
    { front: '정말 우리다운 것…', text: '치킨 시켜놓고 영화 고르는 데 40분, 시작하고 10분 만에 둘 다 잠들기.' },
    { front: '절대 못 잊어…', text: '내가 커피 한잔하자고 했을 때 네가 지었던 그 미소.' },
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

  /* ---------- wax seal (same drawing as tela 14): irregular 다홍 wax blob, pressed disc, 무궁화 relief ---------- */
  const BLOB = (() => {
    const n = 26, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 44 + 2.3 * Math.sin(5 * a + 0.6) + 1.5 * Math.sin(9 * a + 1.9) + 1.1 * Math.sin(13 * a + 0.4);
      pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
    }
    const f = (v) => v.toFixed(2);
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {                        // Catmull-Rom -> cubic Bézier
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d + 'Z';
  })();
  const PETAL = 'M0,-4C-10,-14 -24,-33 -12,-44C-6,-49 6,-49 12,-44C24,-33 10,-14 0,-4Z';
  const FLOWER = `${[0, 1, 2, 3, 4].map((i) => `<path d="${PETAL}" transform="rotate(${i * 72})"/>`).join('')}<circle r="10"/>`;
  function seal(uid) {
    const g = `lc15w${uid}`, d = `lc15d${uid}`, e = `lc15e${uid}`;
    return `<svg class="s15-seal__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${g}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="#F0606A"/><stop offset=".42" stop-color="#C8283A"/><stop offset=".82" stop-color="#8E1424"/><stop offset="1" stop-color="#6E0E1A"/></radialGradient>
        <radialGradient id="${d}" cx="50%" cy="46%" r="58%"><stop offset="0" stop-color="#BE2232"/><stop offset="1" stop-color="#9C1626"/></radialGradient>
        <linearGradient id="${e}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5A0A14" stop-opacity=".75"/><stop offset=".55" stop-color="#5A0A14" stop-opacity="0"/><stop offset="1" stop-color="#FFA0A6" stop-opacity=".55"/></linearGradient>
      </defs>
      <path d="${BLOB}" fill="#3A0610" opacity=".22" transform="translate(1.6 3.8)"/>
      <path d="${BLOB}" fill="url(#${g})"/>
      <path d="${BLOB}" fill="none" stroke="#FFB4B8" stroke-opacity=".32" stroke-width=".9"/>
      <circle cx="50" cy="50" r="30.5" fill="url(#${d})"/>
      <circle cx="50" cy="50" r="30.5" fill="none" stroke="url(#${e})" stroke-width="2.6"/>
      <circle cx="50" cy="50" r="27" fill="none" stroke="#FFC2C5" stroke-opacity=".24" stroke-width=".8" stroke-dasharray="1.4 1.6"/>
      <g transform="translate(50 52) scale(.46)" fill="#5A0A14" opacity=".7">${FLOWER}</g>
      <g transform="translate(49.5 49.3) scale(.46)" fill="#FF9DA3" opacity=".45">${FLOWER}</g>
      <g transform="translate(50 50.5) scale(.46)" fill="#D8303F">${FLOWER}</g>
      <circle cx="50" cy="50.5" r="3.2" fill="#F2BE3C" opacity=".85"/>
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
      html: words.map((w, i) => (i ? (i === words.length - 1 && words.length > 3 ? '&nbsp;' : ' ') : '') + `<span class="s15-w" style="--i:${i}">${esc(w)}</span>`).join(''),   // last two words stay together (no lone word on the last line)
      label: `“${t}”`,
    };
  }

  function cardHTML(k, sec, custom) {
    const q = quoteHTML(sec.text);
    const note = custom ? '' : (NOTES[k] || '');      // our closing lines belong to the demo letters
    /* a buyer's words can be long: the quote and the flap line shrink (and the flap line wraps) to stay on the paper */
    const qlen = Array.from(q.label).length, flen = Array.from(sec.front || '').length;
    const qst = custom && qlen > 50 ? ` style="font-size:calc(${Math.max(4.2, Math.sqrt(3000 / qlen)).toFixed(2)} * var(--du))"` : '';
    const fst = !custom || flen <= 11 ? '' : flen <= 18 ? ` style="font-size:calc(${(6.6 * 11 / flen).toFixed(2)} * var(--du))"`
      : ` style="white-space:normal;word-break:keep-all;font-size:calc(${Math.min(6.6, Math.max(3.6, 6.6 * 11 / Math.min(flen, 40) * 1.7)).toFixed(2)} * var(--du))"`;
    const front = sec.front || '';
    return `
      <div class="s15-card s15-c${k}${k === 0 ? ' is-front' : ''}" data-k="${k}" style="${tf(SLOTS[k])};--ry:${RISE[k].y};--rr:${RISE[k].r};--od:${RISE[k].at}ms;--nd:${700 + 50 * (q.n - 1) + 250}ms">
        <span class="s15-paper"></span>
        <span class="s15-frameline"></span>
        <span class="s15-ruled"><span class="s15-to"${Array.from(sec.to).length > 7 ? ` style="font-size:calc(${(7.2 * Math.max(0.5, 7 / Array.from(sec.to).length)).toFixed(2)} * var(--du))"` : ''}>${esc(sec.to)}</span></span>
        <div class="s15-letter" aria-hidden="true">
          <p class="s15-prompt">${esc(front)}</p>
          <p class="s15-quote"${qst} aria-label="${esc(q.label)}"><span aria-hidden="true">${q.html}</span></p>
          <p class="s15-note">${esc(note)}</p>
        </div>
        <span class="s15-flap" aria-hidden="true"><span class="s15-flap__shade"></span><span class="s15-flap__face"><span class="s15-flap__txt"${fst}>${esc(front)}</span></span></span>
        <span class="s15-cord s15-cord--l" aria-hidden="true"></span><span class="s15-cord s15-cord--r" aria-hidden="true"></span>
        <button class="s15-seal" type="button" aria-label="${esc(COPY.seal(k))}"${k === 0 ? '' : ' tabindex="-1"'}>
          <span class="s15-seal__whole">${seal(`${k}a`)}</span>
          <span class="s15-half s15-half--l">${seal(`${k}b`)}</span>
          <span class="s15-half s15-half--r">${seal(`${k}c`)}</span>
          <span class="s15-shards" aria-hidden="true">${shards(k)}</span>
        </button>
        <span class="s15-shade" aria-hidden="true"></span>
        <button class="s15-hit" type="button" tabindex="-1" aria-label="${esc(COPY.hit)}"></button>
      </div>`;
  }

  LCStories.define('s15', {
    title: '우리만 아는 세 가지',
    html(d) {
      const custom = !!(d && d.custom);
      const to = COPY.to(d);
      let secs;
      if (custom) {                                   // the buyer's three secrets (never the demo's); a missing one repeats the last
        const L = (Array.isArray(d.secrets) ? d.secrets : []).filter((x) => x && String(x.text || '').trim());
        const pool = L.length ? L : [{ front: '', text: '…' }];
        secs = [0, 1, 2].map((k) => { const x = pool[Math.min(k, pool.length - 1)]; return { front: String(x.front || '').trim(), text: String(x.text).trim(), to }; });
      } else {
        const src = (d && Array.isArray(d.secrets) && d.secrets.length >= 3) ? d.secrets : FALLBACK;
        secs = [0, 1, 2].map((k) => ({ front: src[k].front || FALLBACK[k].front, text: src[k].text || FALLBACK[k].text, to }));
      }
      const nums = [0, 1, 2].map((k) => `<span class="s15-n s15-n${k}${k === 0 ? ' is-cur' : ''}"><span class="s15-n__o">${k + 1}</span><span class="s15-n__f">${k + 1}</span></span>`).join('');
      return `
      <div class="k-scene tone-violet s15">
        <span class="s15-tex" aria-hidden="true"></span>
        <div class="s15-head">
          <p class="k-kicker s15-kick">${esc(COPY.kicker)}</p>
          <div class="s15-count" aria-hidden="true">${nums}<span class="s15-of">${esc(COPY.of)}</span></div>
        </div>
        <div class="s15-deck" data-nonav role="group" aria-label="${esc(COPY.deck)}">${secs.map((s, k) => cardHTML(k, s, custom)).join('')}</div>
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
      if (!ctx.reduced) LCKit.kr.petals(el.querySelector('.s15'), { n: 8, kind: 'mg', seed: 15, z: 1, size: [1.8, 3] });
      /* payoff: wax petals / sparks burst from the seal as it cracks (screen position of that seal) */
      function burstAt(node, o) {
        const sc = el.querySelector('.s15'), r = sc.getBoundingClientRect(), q = node.getBoundingClientRect();
        if (!r.width) return;
        LCKit.kr.burst(sc, Object.assign({ x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((q.top + q.height / 2 - r.top) / r.height * 100).toFixed(1) + '%', ctx }, o));
      }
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
        burstAt(sealBtn, { n: 16, kind: 'petal', spread: 26, colors: ['#F6B9CB', '#F9D3DE', '#E0364A', '#F2BE3C'] });
        ctx.later(() => LCKit.kr.bounce(nums[k]), R ? 0 : 600);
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
          ctx.later(() => burstAt(endLine, { n: 26, kind: 'ribbon', spread: 46 }), R ? 0 : T.hand + 120);   // all three read: 색동 ribbons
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
        live.textContent = COPY.live(order[0]);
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
