/* Love Cupido · Retrospectiva · tela 15 「ふたりだけの三つのこと」 (gated, controls 'skip') — 和 edition
   江戸紫 section, "top 3": a pack of three washi envelopes, each closed with a 水引 cord (gold / white) and a round
   vermilion paper seal brushed with 「〆」. Tap the seal: the paper tears in two along a ragged line (washi flecks fly),
   the mizuhiki slips off, the flap swings back and the letter appears written by hand in vertical lines (縦書き,
   Klee One) phrase by phrase, while the big brush numeral 一・二・三 is written in gold. Tap the open letter: it slides
   out to the right and tucks in at the back of the pack, the next one comes up. Opening one already shows the pill;
   opening all three swaps the hint for a closing line.
   Everything is CSS animation triggered by class (free pause) + ctx.later for the state; no transitions. */
(() => {
  'use strict';

  const COPY = {
    kicker: 'ふたりだけの三つのこと',
    of: '／三',
    nums: ['一', '二', '三'],
    hintSeal: '〆の封をタップしてひらいてね',
    hintCard: '手紙をタップすると次の一通へ',
    end: '話し手がふたりだけの、\nちいさなことば。',
    pill: '次の章へ',
    deck: '封をした三通の手紙',
    from: 'ゆいより',
    sealLabel: (k) => `${k + 1}通目の封をひらく`,
    hitLabel: '次の手紙へ',
    live: (k) => `${k + 1}通目（全3通）`,
    shime: '〆',
  };
  /* envelope fronts / closing asides (the letters themselves come from d.secrets) */
  const FRONTS = ['あなたの好きなところ…', 'ふたりのお決まり…', 'ずっと忘れないのは…'];
  const NOTES = ['音痴でも、ずっと聴いていたい。', '人生でいちばん幸せな10分間。', 'あれが、ふたりのはじまり。'];
  const FALLBACK = [
    '車の中で、どの歌も自信たっぷりにまちがえて歌うところ。',
    'ピザを頼んで、映画を40分かけて選んで、最初の10分で寝ちゃうこと。',
    'カフェに行こうって言ったときの、あなたの笑顔。',
  ];

  /* deck slots (reference, in du / deg): front, second, third */
  const SLOTS = [
    { x: 0, y: 0, r: -1.5, s: 1, z: 10, sh: 0 },
    { x: 3.6, y: 4.1, r: 3.5, s: 0.955, z: 9, sh: 0.2 },
    { x: -2.56, y: 7.7, r: -4.5, s: 0.91, z: 8, sh: 0.3 },
  ];
  /* entrance: where each card rises from (du / deg) and when it fades in (ms from t = 0 = start of the wipe;
     the cards start rising at once, hidden, and fade in back to front while the sakura iris opens) */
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
    lift: 250,           // third open: the deck moves up to make room for the closing line
    busyOpen: 650,       // seal animations far enough along to accept a shuffle tap
  };

  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* digits inside vertical text stand upright (縦中横) */
  const tcy = (s) => esc(s).replace(/\d{1,3}/g, (m) => `<span class="wa-tcy">${m}</span>`);

  /* ---------- paper seal: a hand-cut vermilion washi disc with a thin gold ring and a brushed 〆 ---------- */
  const DISC = (() => {
    const n = 30, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 45 + 1.1 * Math.sin(7 * a + 0.6) + 0.7 * Math.sin(13 * a + 1.9) + 0.5 * Math.sin(19 * a + 0.4);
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
  function seal(uid) {
    const g = `lc15p${uid}`;
    return `<svg class="s15-seal__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs><radialGradient id="${g}" cx="40%" cy="34%" r="74%"><stop offset="0" stop-color="#E05A3C"/><stop offset=".55" stop-color="#C8321E"/><stop offset="1" stop-color="#9E2416"/></radialGradient></defs>
      <path d="${DISC}" fill="#3A0E08" opacity=".2" transform="translate(1.2 3)"/>
      <path d="${DISC}" fill="url(#${g})"/>
      <circle cx="50" cy="50" r="37" fill="none" stroke="#E9C877" stroke-opacity=".85" stroke-width="1.3"/>
      <circle cx="50" cy="50" r="34.2" fill="none" stroke="#E9C877" stroke-opacity=".45" stroke-width=".6"/>
      <path d="M22 30c10 3 20 1 31 4M60 70c8-2 14 0 20 3M30 66c5 1 8 3 11 6M66 26c3 2 7 3 10 2" fill="none" stroke="#F4B49F" stroke-opacity=".16" stroke-width=".8" stroke-linecap="round"/>
    </svg><span class="s15-seal__g">${COPY.shime}</span>`;
  }

  /* ---------- washi flecks that fly out when the seal tears (deterministic per card) ---------- */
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
      const side = i % 2 ? 1 : -1;                       // alternate left / right of the tear
      const ox = side * (0.4 + r() * 4.2), oy = -7 + r() * 14;
      const sx = side * (3.2 + r() * 5.5);
      const su = 3.8 + r() * 5.9;
      const sd = 9 + r() * 10.2;
      const sr = side * (80 + r() * 60);
      const w = 1.8 + r() * 1.8;
      out.push(`<span class="s15-sh s15-sh--${i % 3}" style="--ox:${ox.toFixed(2)};--oy:${oy.toFixed(2)};--sx:${sx.toFixed(2)};--su:${su.toFixed(2)};--sd:${sd.toFixed(2)};--sr:${sr.toFixed(0)};--w:${w.toFixed(2)}"><i><b></b></i></span>`);
    }
    return out.join('');
  }

  const tf = (q) => `--x:${q.x};--y:${q.y};--r:${q.r};--s:${q.s};--sh:${q.sh};z-index:${q.z}`;

  /* the letter, phrase by phrase (vertical writing) */
  function quoteHTML(text) {
    const t = String(text).trim();
    const ph = LCKit.phrases(t);
    return {
      n: ph.length,
      html: ph.map((w, i) => `<span class="s15-w" style="--i:${i}">${tcy(w)}</span>`).join('<wbr>'),
      label: t,
    };
  }

  function cardHTML(k, sec, from, custom) {
    const q = quoteHTML(sec.text);
    const front = sec.front || FRONTS[k] || '';
    const note = custom ? '' : (NOTES[k] || '');     // our closing asides belong to the demo letters only
    return `
      <div class="s15-card s15-c${k}${k === 0 ? ' is-front' : ''}" data-k="${k}" style="${tf(SLOTS[k])};--ry:${RISE[k].y};--rr:${RISE[k].r};--od:${RISE[k].at}ms;--nd:${700 + 70 * (q.n - 1) + 300}ms">
        <span class="s15-paper"><i class="wa-washi"></i></span>
        <span class="s15-frameline"></span>
        <span class="s15-ruled"></span>
        <span class="s15-from" aria-hidden="true">${esc(from)}</span>
        <div class="s15-letter" aria-hidden="true">
          <p class="s15-prompt">${esc(front)}</p>
          <p class="s15-quote" aria-label="${esc(q.label)}"><span aria-hidden="true">${q.html}</span></p>
          <p class="s15-note">${tcy(note)}</p>
        </div>
        <span class="s15-flap" aria-hidden="true"><span class="s15-flap__shade"></span><span class="s15-flap__face"><span class="s15-flap__txt">${esc(front)}</span></span></span>
        <span class="s15-cord s15-cord--l" aria-hidden="true"></span><span class="s15-cord s15-cord--r" aria-hidden="true"></span>
        <button class="s15-seal wa-tap" type="button" aria-label="${esc(COPY.sealLabel(k))}"${k === 0 ? '' : ' tabindex="-1"'}>
          <span class="s15-seal__whole">${seal(`${k}a`)}</span>
          <span class="s15-half s15-half--l">${seal(`${k}b`)}</span>
          <span class="s15-half s15-half--r">${seal(`${k}c`)}</span>
          <span class="s15-shards" aria-hidden="true">${shards(k)}</span>
        </button>
        <span class="s15-shade" aria-hidden="true"></span>
        <button class="s15-hit" type="button" tabindex="-1" aria-label="${esc(COPY.hitLabel)}"></button>
      </div>`;
  }

  LCStories.define('s15', {
    title: 'ふたりだけの三つのこと',
    html(d) {
      const src = (d && Array.isArray(d.secrets) && d.secrets.length >= 3) ? d.secrets : FALLBACK.map((text) => ({ text }));
      const secs = [0, 1, 2].map((k) => ({ front: src[k].front, text: src[k].text || FALLBACK[k] }));
      const kanji = (d && d.couple && d.couple.kanji) || ['結', '陽'];
      const custom = !!(d && d.custom);
      const from = custom && d.couple && d.couple.from ? `${d.couple.from}より` : COPY.from;
      const nums = [0, 1, 2].map((k) => `<span class="s15-n s15-n${k}${k === 0 ? ' is-cur' : ''}"><span class="s15-n__o">${COPY.nums[k]}</span><span class="s15-n__f">${COPY.nums[k]}</span></span>`).join('');
      return `
      <div class="k-scene tone-violet s15">
        <i class="wa-washi s15-washi" aria-hidden="true"></i>
        <div class="s15-mistw" aria-hidden="true"><i class="wa-mist s15-mist"></i></div>
        <div class="s15-head">
          <p class="k-kicker s15-kick">${esc(COPY.kicker)}</p>
          <div class="s15-count" aria-hidden="true">${nums}<span class="s15-of">${esc(COPY.of)}</span></div>
        </div>
        <div class="s15-deck" data-nonav role="group" aria-label="${esc(COPY.deck)}">${secs.map((s, k) => cardHTML(k, s, from, custom)).join('')}</div>
        <div class="s15-foot">
          <div class="s15-line">
            <p class="k-hint k-hint--strong s15-hint s15-hint--seal is-on">${esc(COPY.hintSeal)}</p>
            <p class="k-hint k-hint--strong s15-hint s15-hint--card" aria-hidden="true">${esc(COPY.hintCard)}</p>
          </div>
          <p class="k-hand s15-end" aria-hidden="true"><span class="s15-end__t">${esc(COPY.end).replace('\n', '<br>')}</span>${LCKit.hanko(kanji, { size: '12cqw', cls: 's15-endseal', rot: -6, solid: true })}</p>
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
        ctx.sfx('tear', { gain: 0.8 });                                      // the paper seal tears in two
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
          if (!R) ctx.later(() => ctx.sfx('stamp', { gain: 0.6 }), T.hand + 1150);   // the closing seal is pressed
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
        ctx.sfx('deal', { gain: 0.85 });                                     // the letter slides back under the pack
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
