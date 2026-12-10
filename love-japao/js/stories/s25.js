/* Love Cupido · Retrospectiva · s25 · 贈りものの木 (gated, 常磐)
   In Japan, Christmas Eve is the couples' night: a quiet, elegant tree drawn in gold line — scalloped tiers in
   deep green, beaded gold garlands, warm lights that breathe, origami ornaments (折り鶴 and paper lucky stars) and a
   faceted origami star on top. Three washi-wrapped boxes tied with 水引 (あわじ結び) fall one by one under it.
   Tap a box: it rocks, the lid and knot lift away, petals and gold leaf open, and a card rises (photo, title,
   note, signature). The kicker counts 「一つめ」…; after the third the pill appears. Own SVG art; photos from
   assets/stories/photos. Pause-safe: CSS animations + ctx.later. */
(() => {
  'use strict';

  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';

  const KAN = ['一', '二', '三'];
  const COPY = {
    kicker: (to) => `${to}への贈りもの、三つ`,
    count: ['一つめ、ひらいたね', '二つめ、ひらいたね', '三つとも、ひらいた！'],
    head: 'メリークリスマス、\n大好きなあなたへ',
    hint: '箱をタップして、ひらいてね',
    hintMore: 'まだ、待ってるよ',
    band: (i) => `贈りもの　${KAN[i]}`,
    open: (i) => `贈りもの${KAN[i]}をひらく`,
    again: (i, t) => `贈りもの${KAN[i]}をもう一度見る：${t}`,
    close: '閉じる',
    pill: 'つづける',
    sign: (from) => `${from}より`,
    // fallback if data.js has no christmas block
    gifts: [
      { label: '一年分の、休日の朝ごはん', note: '日曜日の朝、焼きたてのパンといっしょに' },
      { label: '行き先ないしょの旅', note: '荷物は少なめに。言えるのはそれだけ' },
      { label: 'ふたりの、もう一年', note: 'これだけは、どんな箱にも入らない' },
    ],
    // one photo per gift (manifest: file + focus)
    photos: [
      { file: 'p15-domingo-sofa.webp', focus: '60% 35%', alt: '日曜日、ソファで毛布にくるまってくつろぐふたり' },
      { file: 'p10-mirante.webp', focus: '45% 50%', alt: '夕暮れの丘の上で、笑いあうふたり' },
      { file: 'p16-chuva-janela.webp', focus: '55% 40%', alt: '雨の日、くもった窓にハートを描く彼女と、うしろから抱きしめる彼' },
    ],
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sentence = (s) => { const t = String(s).trim(); return /[。！？…!?.]$/.test(t) ? t : t + '。'; };
  const f1 = (n) => +n.toFixed(1);

  /* ======================================================== tree (own drawing, viewBox 200 x 262) */
  const KIN = '#C9A24A', KIN_L = '#F2D58A', KIN_D = '#9C7A2E', SHU = '#D9452B', KINARI = '#F3ECDF', SAKURA = '#F1BCC6', AI = '#1D4E7E';
  const GARLANDS = [
    [[66, 88], [100, 104], [134, 86]],
    [[44, 146], [100, 168], [157, 142]],
    [[24, 205], [100, 232], [177, 202]],
  ];
  function qpt(g, t) {
    const [a, b, c] = g, u = 1 - t;
    return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
  }
  function starPts(cx, cy, R, r) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      p.push([f1(cx + rr * Math.cos(a)), f1(cy + rr * Math.sin(a))]);
    }
    return p;
  }
  /* origami star: ten facets, light and dark, like folded gold paper */
  function origamiStar(cx, cy, R, r, light, dark, cls) {
    const p = starPts(cx, cy, R, r);
    let f = '';
    for (let i = 0; i < 10; i++) { const a = p[i], b = p[(i + 1) % 10]; f += `<path d="M${cx} ${cy}L${a[0]} ${a[1]}L${b[0]} ${b[1]}Z" fill="${i % 2 ? dark : light}"/>`; }
    return `<g class="${cls || ''}">${f}<path d="M${p.map((q) => q.join(' ')).join('L')}Z" fill="none" stroke="${KIN_D}" stroke-width="${f1(R * .05)}" stroke-linejoin="round"/></g>`;
  }
  /* 折り鶴, side view, about 20 units wide, hung from a gold thread */
  function crane(x, y, s, c, d) {
    s *= 1.3;
    const P = (pts) => 'M' + pts.map(([a, b]) => `${f1(x + a * s)} ${f1(y + b * s)}`).join('L') + 'Z';
    return `<path d="M${x} ${f1(y - 13 * s)}V${f1(y - 4 * s)}" stroke="${KIN}" stroke-width=".6" opacity=".8"/>` +
      `<path d="${P([[-1, 1], [-8, -5], [-9.8, -4.2], [-8.3, -4.5], [-2.6, 2.6]])}" fill="${c}"/>` +
      `<path d="${P([[1, 1], [9, -5.6], [2.6, 2.6]])}" fill="${d}"/>` +
      `<path d="${P([[-2.2, 1.2], [1.6, -9.4], [3, 1.2]])}" fill="${d}"/>` +
      `<path d="${P([[-3.2, 1.6], [-1.2, -8.2], [1.8, 1.6]])}" fill="${c}"/>` +
      `<path d="${P([[-4.2, 1.6], [0, 4.6], [4.2, 1.6], [0, .6]])}" fill="${d}"/>`;
  }
  function luckyStar(x, y, s, c, d) {
    s *= 1.25;
    return `<path d="M${x} ${f1(y - 10 * s)}V${f1(y - 5 * s)}" stroke="${KIN}" stroke-width=".6" opacity=".8"/>` + origamiStar(x, y, 5.2 * s, 2.6 * s, c, d);
  }
  /* tier: concave sides from the apex, a scalloped hem (the boughs) */
  function tier(ax, ay, w, by, n) {
    let d = `M${ax} ${ay}Q${f1(ax - w * .3)} ${f1(ay + (by - ay) * .62)} ${f1(ax - w)} ${by}`;
    const step = 2 * w / n;
    for (let i = 0; i < n; i++) { const x0 = ax - w + i * step; d += `Q${f1(x0 + step / 2)} ${f1(by + 7.5)} ${f1(x0 + step)} ${by}`; }
    return d + `Q${f1(ax + w * .3)} ${f1(ay + (by - ay) * .62)} ${ax} ${ay}Z`;
  }
  function hem(ax, w, by, n) {
    let d = '';
    const step = 2 * w / n;
    for (let i = 0; i < n; i++) { const x0 = ax - w + i * step + 3; d += `M${f1(x0)} ${f1(by - 3)}Q${f1(x0 + step / 2 - 3)} ${f1(by + 2.6)} ${f1(x0 + step - 6)} ${f1(by - 3)}`; }
    return d;
  }
  function tree() {
    const T = [[100, 100, 90, 226, 7], [100, 64, 69, 166, 6], [100, 34, 46, 104, 4]];
    let bulbs = '', i = 0;
    GARLANDS.forEach((g) => {
      [0.1, 0.3, 0.5, 0.7, 0.9].forEach((t) => {
        const [x, y] = qpt(g, t);
        bulbs += `<g class="s25-bulb" style="--i:${i}"><circle cx="${f1(x)}" cy="${f1(y + 1)}" r="6.5" fill="#FFE2A0" opacity=".2"/><circle cx="${f1(x)}" cy="${f1(y + 1)}" r="2.3" fill="#FFF1C8"/></g>`;
        i++;
      });
    });
    const garl = GARLANDS.map(([a, b, c]) => `M${a[0]} ${a[1]}Q${b[0]} ${b[1]} ${c[0]} ${c[1]}`);
    const orn = [
      crane(70, 124, 1, SHU, '#A8301D'), crane(140, 186, 1.05, KINARI, '#D9CDB4'), crane(117, 72, .8, KIN_L, KIN),
      crane(54, 196, .9, SAKURA, '#DE7D97'), crane(122, 140, .85, AI, '#14365A'),
      luckyStar(84, 160, 1, KIN_L, KIN), luckyStar(146, 128, .9, SAKURA, '#DE7D97'), luckyStar(98, 204, 1, SHU, '#A8301D'), luckyStar(80, 82, .75, KINARI, '#D9CDB4'),
    ].join('');
    return `<svg class="s25-tree__svg" viewBox="0 0 200 262" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="s25tg" x1="0" x2="200" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2C7353"/><stop offset=".5" stop-color="#225E44"/><stop offset=".5" stop-color="#1A4E37"/><stop offset="1" stop-color="#143D2B"/></linearGradient>
        <linearGradient id="s25tv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".06"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#02140C" stop-opacity=".35"/></linearGradient>
      </defs>
      <path d="M91 226V244Q100 247 109 244V226Z" fill="#4A2E1C" stroke="${KIN}" stroke-width="1" stroke-linejoin="round"/>
      ${T.map(([ax, ay, w, by, n]) => { const d = tier(ax, ay, w, by, n); return `<path d="${d}" fill="url(#s25tg)"/><path d="${d}" fill="url(#s25tv)"/><path d="${d}" fill="none" stroke="${KIN}" stroke-width="1.2" stroke-linejoin="round" opacity=".9"/><path d="${hem(ax, w, by, n)}" fill="none" stroke="${KIN}" stroke-width=".6" opacity=".4"/>`; }).join('')}
      <g fill="none" stroke-linecap="round">${garl.map((d) => `<path d="${d}" stroke="${KIN}" stroke-width=".5" opacity=".55"/><path d="${d}" stroke="${KIN_L}" stroke-width="1.9" stroke-dasharray=".1 4.2"/>`).join('')}</g>
      ${bulbs}
      ${orn}
      <g class="s25-star">${origamiStar(100, 24, 21, 9.6, KIN_L, KIN)}</g>
    </svg>`;
  }

  /* ======================================================== gift boxes (viewBox 120 x 120), washi + 水引 */
  const AWAJI = 'M40 117Q60 96 78 74C100 57 133 50 129 68C125 85 96 83 82 62C70 44 67 21 80 21C93 21 90 44 78 62C64 83 35 85 31 68C27 50 60 57 82 74Q100 96 120 117';
  const GIFTS = [
    { body: '#D9452B', lid: '#E15A40', cords: [KIN, KINARI], pat: 'asanoha' },   // 一 朱 washi, 金銀 cords
    { body: '#F3ECDF', lid: '#F8F3EA', cords: ['#C1272D', '#FBF8F1'], pat: 'seigaiha' }, // 二 生成り, 紅白 cords
    { body: '#1D4E7E', lid: '#25609A', cords: [KIN, KIN_L], pat: 'arare' },       // 三 藍, gold cords
  ];
  function pattern(id, kind) {
    if (kind === 'asanoha') return `<pattern id="${id}" width="12" height="20.8" patternUnits="userSpaceOnUse"><path d="M6 0L6 10.4L0 13.9M6 10.4L12 13.9M6 10.4L0 6.9M6 10.4L12 6.9M0 0V20.8M12 0V20.8M6 10.4V20.8M0 13.9L6 20.8L12 13.9M0 6.9L6 0L12 6.9" fill="none" stroke="#FBF8F1" stroke-width=".45" opacity=".35"/></pattern>`;
    if (kind === 'seigaiha') return `<pattern id="${id}" width="16" height="8" patternUnits="userSpaceOnUse"><g fill="none" stroke="#DE7D97" stroke-width=".55" opacity=".55"><path d="M0 8A8 8 0 0 1 16 8M3 8A5 5 0 0 1 13 8M6 8A2 2 0 0 1 10 8"/><path d="M-8 4A8 8 0 0 1 8 4M8 4A8 8 0 0 1 24 4" opacity=".7"/></g></pattern>`;
    return `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.2" cy="2.2" r=".9" fill="${KIN_L}" opacity=".7"/><circle cx="6.7" cy="6.7" r=".9" fill="${KIN_L}" opacity=".7"/></pattern>`;
  }
  const cordBand = (x, y, w, h, c) => {                      // five vertical cords
    const s = w / 5; let o = '';
    for (let k = 0; k < 5; k++) o += `<rect x="${f1(x + k * s)}" y="${y}" width="${f1(s)}" height="${h}" fill="${c[k % 2]}"/>`;
    return o + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#s25cs)"/>`;
  };
  function giftSvg(i) {
    const g = GIFTS[i], pid = `s25gp${i}`;
    const k = .34, kx = 60 - 80 * k, ky = 40 - 66 * k;
    const lay = (w, c, o) => `<path d="${AWAJI}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ''}/>`;
    return `<svg class="s25-gift__svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>${pattern(pid, g.pat)}<linearGradient id="s25cg"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient><pattern id="s25cs" x="54" width="2.4" height="10" patternUnits="userSpaceOnUse"><rect width="2.4" height="10" fill="url(#s25cg)"/></pattern></defs>
      <g class="s25-gbody">
        <rect x="11" y="54" width="98" height="63" rx="1.6" fill="${g.body}"/>
        <rect x="11" y="54" width="98" height="63" rx="1.6" fill="url(#${pid})"/>
        <rect x="70" y="54" width="39" height="63" fill="#000" opacity=".12"/>
        <rect x="11" y="54" width="98" height="8" fill="#000" opacity=".3"/>
        ${cordBand(54, 54, 12, 63, g.cords)}
        <rect x="11" y="54" width="98" height="63" rx="1.6" fill="none" stroke="${KIN}" stroke-width="1.2" opacity=".85"/>
      </g>
      <g class="s25-glid">
        <rect x="6" y="39" width="108" height="17" rx="1.6" fill="${g.lid}"/>
        <rect x="6" y="39" width="108" height="17" rx="1.6" fill="url(#${pid})"/>
        <rect x="6" y="50" width="108" height="6" fill="#000" opacity=".14"/>
        ${cordBand(54, 39, 12, 17, g.cords)}
        <rect x="6" y="39" width="108" height="17" rx="1.6" fill="none" stroke="${KIN}" stroke-width="1.2" opacity=".85"/>
      </g>
      <g class="s25-gbow"><g transform="translate(${f1(kx)} ${f1(ky)}) scale(${k})">
        <g transform="translate(1.5 3)">${lay(8.6, '#000', '.25')}</g>${lay(7.8, '#3B2410', '.55')}${lay(6.8, g.cords[0])}${lay(4.4, g.cords[1])}${lay(2, g.cords[0])}
      </g></g>
      <g class="s25-badge">
        <circle class="s25-badge__c" cx="97" cy="103" r="10.4" fill="#FBF8F1" stroke="${KIN}" stroke-width="1.4"/>
        <text class="s25-badge__n" x="97" y="107.4" text-anchor="middle">${['壱', '弐', '参'][i]}</text>
      </g>
    </svg>`;
  }
  /* petals + gold leaf: deterministic spray (12 pieces per box), fanned upward from the lid */
  const CONF_COL = ['#F1BCC6', '#C9A24A', '#FBF8F1', '#DE7D97', '#E2C27A', '#F1BCC6'];
  function confetti(i) {
    let s = '', seed = 7 + i * 13;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let k = 0; k < 12; k++) {
      const a = (-162 + (k + rnd() * 0.8) * (144 / 12)) * Math.PI / 180;
      const dist = 15 + rnd() * 17;
      const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - 4;
      const rot = (rnd() > 0.5 ? 1 : -1) * (120 + rnd() * 260);
      const kind = k % 3 === 0 ? 'leaf' : 'petal';
      s += `<span class="s25-cf s25-cf--${kind}" style="--dx:${f1(dx)};--dy:${f1(dy)};--r:${Math.round(rot)}deg;--c:${CONF_COL[(k + i) % CONF_COL.length]};--cd:${Math.round(rnd() * 60)}ms"></span>`;
    }
    return s;
  }

  const XICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  LCStories.define('s25', {
    title: '贈りものの木',
    duration: 0,
    bg: '#1E4B37', ink: '#F3ECDF', tone: 'light',
    kitTone: 'green',
    controls: 'skip',
    html(d) {
      const first = (s) => { const t = String(s || '').trim(); return [...t].length > 10 ? t.split(/[\s・]+/)[0] : t; };
      const to = first((d.couple && d.couple.to) || 'はると'), from = first((d.couple && d.couple.from) || 'ゆい');
      const greet = (d.christmas && d.christmas.greeting) ? String(d.christmas.greeting).replace('、', '、'+String.fromCharCode(10)) : COPY.head;
      // a buyer's tree: their gifts (fewer than three are completed with the last, generic box) and their photos
      const own = d.custom && d.christmas && (d.christmas.gifts || []).filter((g) => g && String(g.label || '').trim());
      const list = own && own.length ? [0, 1, 2].map((i) => own[i] || (i === 2 ? COPY.gifts[2] : COPY.gifts[i])) :
        (d.christmas && d.christmas.gifts && d.christmas.gifts.length >= 3 ? d.christmas.gifts : COPY.gifts).slice(0, 3);
      const cover = (d.photos && d.photos.casal) || {};
      const photos = d.custom
        ? list.map((g, i) => {
          const PLi = d.photoList && d.photoList.length ? d.photoList[(i + 1) % d.photoList.length] : null;
          const x = g.photo ? { src: g.photo, focus: g.focus, alt: g.alt } : PLi || cover;
          return { src: x.src, focus: x.focus || '50% 50%', alt: x.alt || '' };
        })
        : COPY.photos.map((p) => ({ src: PH + p.file, focus: p.focus, alt: p.alt }));
      const order = [0, 1, 2];
      const gifts = order.map((i) => `
        <button class="s25-gift s25-gift--${i + 1}" type="button" data-i="${i}" aria-label="${esc(COPY.open(i))}">
          <span class="s25-gift__in">${giftSvg(i)}<span class="s25-glow" aria-hidden="true"></span></span>
          <span class="s25-confetti" aria-hidden="true">${confetti(i)}</span>
        </button>`);
      const cards = list.map((g, i) => {
        const ph = photos[i];
        return `
        <div class="s25-card" role="dialog" aria-modal="true" aria-labelledby="s25-ct${i}" data-i="${i}">
          <div class="s25-band">
            <span class="s25-band__k">${esc(COPY.band(i))}</span>
            <button class="s25-x" type="button" aria-label="${COPY.close}">${XICON}</button>
          </div>
          <div class="s25-cbody">
            <div class="s25-photo"><img src="${esc(ph.src)}" alt="${esc(ph.alt)}" style="object-position:${esc(ph.focus)}" decoding="async" draggable="false"></div>
            <h3 class="s25-ct" id="s25-ct${i}">${esc(g.label)}</h3>
            <p class="s25-msg">${g.note ? esc(sentence(g.note)) : ''}</p>
            <p class="s25-sign">${esc(COPY.sign(from))}</p>
          </div>
        </div>`;
      }).join('');
      return `
      <div class="k-scene tone-green s25">
        <div class="s25-bgpat" aria-hidden="true"></div>
        ${LCKit.petalsHTML ? LCKit.petalsHTML({ count: 14, seed: 25, size: [.45, .8], dur: [13, 20], wind: -6, sway: 3, colors: ['#F3ECDF', '#E2C27A', '#F3ECDF'], opacity: .55, cls: 's25-snow', z: 1 }) : ''}
        <div class="s25-fx" aria-hidden="true"></div>
        ${(window.LCKit && LCKit.seasonHTML ? LCKit.seasonHTML(new Date(2000, 11, 24), { seed: 25, z: 0, cls: 's25-season' }) : '')}
        <div class="s25-head">
          <p class="k-kicker k-up s25-kick" style="--d:0ms">${esc(COPY.kicker(to))}</p>
          <h2 class="k-title k-words s25-title" style="--wd:55ms;--ws:70ms" aria-label="${esc(greet.split(String.fromCharCode(10)).join(''))}">${LCKit.wordsHTML(greet)}</h2>
          <div class="s25-handwrap k-up" style="--d:470ms"><p class="s25-hand">${esc(COPY.sign(from))}</p></div>
        </div>
        <div class="s25-pile">
          <span class="s25-halo" aria-hidden="true"></span>
          <div class="s25-tree">${tree()}</div>
          <span class="s25-floor" aria-hidden="true"></span>
          ${gifts[2]}${gifts[0]}${gifts[1]}
        </div>
        <p class="k-kicker s25-hint" aria-hidden="true">${esc(COPY.hint)}</p>
        <button class="k-pill s25-pill" type="button" tabindex="-1" aria-hidden="true">${esc(COPY.pill)}</button>
        <div class="s25-ovl" data-nonav aria-hidden="true">${cards}</div>
        <p class="s25-live" aria-live="polite"></p>
      </div>`;
    },
    enter(el, ctx) {
      const K = LCKit.init(ctx, el);
      // holding freezes the scene (tree, falling boxes, lights)
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      const R = !!ctx.reduced;
      const T = { open: R ? 140 : 688, closeOut: R ? 200 : 470, hintOut: R ? 140 : 688, pill: R ? 200 : 1100 };
      const gifts = [...el.querySelectorAll('.s25-gift')].sort((a, b) => a.dataset.i - b.dataset.i);
      const cards = [...el.querySelectorAll('.s25-card')];
      const ovl = el.querySelector('.s25-ovl');
      const kick = el.querySelector('.s25-kick');
      const hint = el.querySelector('.s25-hint');
      const pill = el.querySelector('.s25-pill');
      const live = el.querySelector('.s25-live');
      const fx = el.querySelector('.s25-fx');
      let opened = 0, cur = -1, busy = false, pillReady = false;

      function showCard(i) {
        cur = i;
        cards.forEach((c) => c.classList.toggle('is-cur', +c.dataset.i === i));
        ovl.classList.remove('is-hiding');
        void ovl.offsetWidth;                       // restart the entrance if a card was closing
        ovl.classList.add('is-shown');
        ovl.setAttribute('aria-hidden', 'false');
        busy = false;
        const x = cards[i].querySelector('.s25-x');
        if (x) x.focus({ preventScroll: true });
      }
      function closeCard() {
        if (cur < 0 || ctx.paused) return;
        const i = cur, card = cards[i];
        cur = -1;
        ovl.classList.remove('is-shown');
        ovl.classList.add('is-hiding');
        ctx.sfx('deal', { gain: 0.6 });                                     // the card goes back in its box
        // payoff: once all three are open, one quiet hanabi blooms over the star as the last card goes back
        if (opened === 3 && !fx.firstChild && !R && LCKit.hanabiHTML) fx.innerHTML = LCKit.hanabiHTML({ x: '50%', y: '74cqw', size: '62cqw', color: '#F2D58A', color2: '#F1BCC6', count: 24, d: '260ms', seed: 25 });
        ctx.later(() => {
          if (cur >= 0) return;                     // a new card is already on its way
          ovl.classList.remove('is-hiding');
          ovl.setAttribute('aria-hidden', 'true');
          card.classList.remove('is-cur');
        }, T.closeOut);
        gifts[i].focus({ preventScroll: true });
      }
      function count() {
        K.swap(kick, COPY.count[opened - 1], { dur: 420 });
        if (opened === 1) K.swap(hint, COPY.hintMore, { dur: 420 });
        live.textContent = COPY.count[opened - 1];
      }
      function open(i) {
        if (busy || cur >= 0 || ctx.paused) return;
        const g = gifts[i];
        const label = cards[i].querySelector('.s25-ct').textContent;
        if (g.classList.contains('is-open')) { busy = true; ctx.later(() => showCard(i), R ? 0 : 120); return; }
        busy = true;
        g.classList.add('is-open');
        g.setAttribute('aria-label', COPY.again(i, label));
        opened++;
        ctx.sfx('wrap', { gain: 0.6 });                                      // the paper gives
        ctx.later(() => ctx.sfx('box'), R ? 0 : 355);                        // the lid pops off
        ctx.later(() => { showCard(i); count(); }, T.open);
        if (opened === 3) {
          ctx.later(() => { hint.classList.add('is-gone'); ctx.sfx('chime'); }, T.hintOut);
          ctx.later(() => {
            pill.classList.add('is-shown');
            pill.removeAttribute('tabindex'); pill.removeAttribute('aria-hidden');
            pillReady = true;
          }, T.pill);
        }
      }

      gifts.forEach((g, i) => g.addEventListener('click', (e) => { e.stopPropagation(); open(i); }));
      cards.forEach((c) => c.querySelector('.s25-x').addEventListener('click', (e) => { e.stopPropagation(); closeCard(); }));
      ovl.addEventListener('click', (e) => { if (e.target === ovl) closeCard(); });
      // Esc fecha o cartão aberto (e não a retrospectiva inteira): o player ouve keydown na captura do document,
      // então este ouvinte fica na captura do window, só age com um cartão aberto e sai junto com a tela
      const onEsc = (e) => {
        if (e.key !== 'Escape' || cur < 0 || ctx.paused || !el.isConnected) return;
        e.preventDefault(); e.stopImmediatePropagation();
        closeCard();
      };
      window.addEventListener('keydown', onEsc, true);
      ctx.on('leave', () => window.removeEventListener('keydown', onEsc, true));
      pill.addEventListener('click', () => { if (pillReady && !ctx.paused) ctx.done(); });
    },
  });
})();
