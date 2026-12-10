/* s30 · 「ふたりの御朱印帳」 (9,3 s) — JA edition: the passport became a 御朱印帳 with a 金襴 brocade cover; each milestone
   lived is a 御朱印 (red seal + black brush calligraphy + vertical date), the latest one a 書き置き sheet pasted in and sealed
   with 結陽; a faint ghost 御朱印 waits for the next one. orig. "Passaporte de marcos"
   Narrativa: o passaporte do casal cai na mesa fechado, a capa abre (página de identificação dos dois), cada marco
   vivido entra como um carimbo batido na página (e o contador sobe a cada batida), a folha vira e mais carimbos,
   o visto do marco mais recente é colado, o carimbo de borracha desce e bate a ENTRADA, e o rodapé conta quanto
   falta para o próximo carimbo. Tempos medidos na referência (ver ref-s30.md); arte, textos e carimbos nossos.
   Só transform/opacity animam; tudo em animações CSS (param no pause) + ctx.later/ctx.frame. */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    title: 'ふたりの御朱印帳',
    kicker: (names) => `${names}の御朱印帳`,
    unit: 'の御朱印',
    sub: (dt) => `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日から`,
    next: (label) => `つぎの御朱印 · ${label}`,
    left: ['あと', '日'],
    coverTitle: '御朱印帳', coverSub: 'ふたりの',
    idHead: 'ふたりの御朱印帳', idNo: '第一帳', holders: '持ち主', issued: 'はじまりの日',
    validity: '期限', forever: 'いつまでも', signature: 'ふたりの署名',
    idLine: 'ふたりで重ねた日々を、ひとつずつ。',
    hoshi: '奉拝', nextStamp: '次',
    together: (n) => `ふたりで${n}日`,
    first: { label: '一日目', brush: '一日' },
    aria: (n, names, visa, next, left) => `${names}の御朱印帳：これまでの記念日の御朱印は${n}つ。最新は「${visa}」。つぎは「${next}」、${left}。`,
    ariaPlaces: (n, names, places, visa, next, left) => `${names}の御朱印帳：ふたりで歩いた場所の御朱印は${n}つ（${places}）。最新の記念日は「${visa}」。つぎは「${next}」、${left}。`,
  };
  // a buyer's place as the brushed name of its 御朱印: the spot when it is short, else the city (at most 8 characters)
  const placeBrush = (p) => {
    const sp = String(p.spot || '').trim(), nm = String(p.name || '').trim();
    const pick = sp && Array.from(sp).length <= 5 ? sp : (nm || sp || '御朱印');
    return Array.from(pick.replace(/\s+/g, '')).slice(0, 8).join('');
  };
  const SEALS = ['縁', '結', '寿', '福', '愛', '祝', '絆', '幸', '恋', '誓'];

  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;
  const AS = new URL('../../assets/stories/', SRC).href;
  const DAY = 864e5;

  /* ------------------------------------------------------------------ timeline (ms, t = 0 no início da onda) */
  const T = {
    leaf0: 760, leaf1: 2768,
    stamps: [1484, 1704, 1931, 2126, 2333, 3325, 3552, 3739, 3974, 4188],   // início de cada batida
    land: 137,                                                               // a tinta toca o papel
    visa: 4500, visaPress: 4935, rubber: 5045, press: 5469, foot: 5838, countdown: 500,
  };
  // vagas dos 御朱印 (% da página): x, y (centro), altura, proporção, giro. Página 3: fileira de cima, depois a de baixo;
  // página 4: de baixo, depois a de cima (a ordem em que a mão carimba). Retratos estreitos, quase retos, como num 御朱印帳.
  const SLOTS = [
    [20.5, 28.6, 44, 0.62, -1.6], [50, 29.4, 44, 0.62, 1.2], [79.5, 28.8, 44, 0.62, -0.8], [35, 73.5, 44, 0.62, 1.8], [65, 74, 44, 0.62, -1.4],
    [35, 70.5, 44, 0.62, 1.4], [65, 71, 44, 0.62, -1.8], [20.5, 27.4, 44, 0.62, 0.9], [50, 28.2, 44, 0.62, -1.2], [79.5, 27.6, 44, 0.62, 1.6],
  ];
  const SHAPES = ['square', 'round', 'square2', 'octa', 'round', 'square', 'oval', 'square2', 'round', 'octa'];
  const OPAC = [0.9, 0.86, 0.92, 0.88, 0.94, 0.87, 0.92, 0.86, 0.9, 0.88];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let UID = 0;

  /* ------------------------------------------------------------------ numbers in kanji (一, 十二, 五百, 千五百…) and dates */
  const KD = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function K(n) {
    n = Math.floor(Math.abs(n));
    if (n < 10) return KD[n];
    if (n < 100) return (n >= 20 ? KD[Math.floor(n / 10)] : '') + '十' + (n % 10 ? KD[n % 10] : '');
    if (n < 1000) return (n >= 200 ? KD[Math.floor(n / 100)] : '') + '百' + (n % 100 ? K(n % 100) : '');
    if (n < 10000) return (n >= 2000 ? KD[Math.floor(n / 1000)] : '') + '千' + (n % 1000 ? K(n % 1000) : '');
    return String(n);
  }
  const era = (dt) => { const y = dt.getFullYear() - 2018; return y >= 1 ? `令和${y === 1 ? '元' : K(y)}年` : `${K(dt.getFullYear())}年`; };
  const jaDate = (dt) => `${era(dt)}${K(dt.getMonth() + 1)}月${K(dt.getDate())}日`;   // 令和五年六月二十二日 (written by hand in a 御朱印)

  /* ------------------------------------------------------------------ 記念日: 1か月, 100日, every half-year (半年, 1周年, 1年半…), 500日, 千日… */
  function milestones(start, nf) {
    const out = [];
    const addMonths = (m) => {
      const d = new Date(start), day = d.getDate();
      d.setDate(1); d.setMonth(d.getMonth() + m);
      d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
      return d;
    };
    out.push({ dt: addMonths(1), label: '1か月', brush: '一箇月' });
    for (let m = 6; m <= 600; m += 6) {
      const y = Math.floor(m / 12);
      if (m % 12 === 0) out.push({ dt: addMonths(m), label: `${y}周年`, brush: `${K(y)}周年` });
      else out.push({ dt: addMonths(m), label: y ? `${y}年半` : '半年', brush: y ? `${K(y)}年半` : '半年' });
    }
    for (let n = 100; n <= 18000; n = n === 100 ? 500 : n + 500) {
      out.push({ dt: new Date(start.getTime() + n * DAY), label: n === 1000 ? '千日' : `${nf(n)}日`, brush: `${K(n)}日` });
    }
    out.sort((a, b) => a.dt - b.dt);
    out.forEach((m) => { m.days = Math.round((m.dt - start) / DAY); });
    return out;
  }

  /* ------------------------------------------------------------------ arte: 御朱印 (SVG: brush = currentColor 墨, seal = 朱) */
  function sealShape(shape, cx, cy, r) {
    if (shape === 'round') return `<circle cx="${cx}" cy="${cy}" r="${r}" class="c30-sl" stroke-width="2.4"/><circle cx="${cx}" cy="${cy}" r="${r - 4}" class="c30-sl" stroke-width=".9"/>`;
    if (shape === 'oval') return `<ellipse cx="${cx}" cy="${cy}" rx="${r * .82}" ry="${r * 1.08}" class="c30-sl" stroke-width="2.4"/>`;
    if (shape === 'octa') return `<polygon points="${polyPts(cx, cy, r * 1.04, 8, Math.PI / 8)}" class="c30-sl" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (shape === 'square2') return `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" rx="2" class="c30-sl" stroke-width="2.4"/><rect x="${cx - r + 3.6}" y="${cy - r + 3.6}" width="${2 * r - 7.2}" height="${2 * r - 7.2}" class="c30-sl" stroke-width=".9"/>`;
    return `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" rx="3" class="c30-sl" stroke-width="2.6"/>`;
  }
  /* one 御朱印, viewBox 62 x 100: 奉拝 top right, a vermilion seal, the milestone brushed top to bottom over it, the date on the left */
  function goshuinSVG(shape, m, i, opts) {
    opts = opts || {};
    const chars = Array.from(m.brush), n = chars.length;
    const fsz = n <= 2 ? 24 : n === 3 ? 20.5 : Math.min(16.5, 84 / (n * 1.04)), step = fsz * 1.04, y0 = 55 - (n - 1) * step / 2;
    const seal = opts.seal || SEALS[i % SEALS.length];
    const brush = chars.map((c, k) => `<text x="33" y="${(y0 + k * step).toFixed(1)}" class="c30-gb" font-size="${fsz}" text-anchor="middle" dominant-baseline="central">${esc(c)}</text>`).join('');
    return `<svg viewBox="0 0 62 100" aria-hidden="true">
      <g class="c30-gs">${sealShape(shape, 31, 56, 21)}<text x="31" y="57" class="c30-gsk" font-size="${shape === 'round' || shape === 'octa' ? 22 : 25}" text-anchor="middle" dominant-baseline="central">${esc(seal)}</text></g>
      <rect x="49.5" y="3" width="9" height="9" rx="1" class="c30-gs c30-sl" stroke-width="1.2"/><text x="54" y="7.6" class="c30-gs c30-gsk" font-size="6.4" text-anchor="middle" dominant-baseline="central">${esc(opts.mini || '印')}</text>
      <text x="54" y="16" class="c30-gv" font-size="6.6" writing-mode="vertical-rl">${esc(opts.top || COPY.hoshi)}</text>
      ${brush}
      <text x="6.5" y="${opts.dateY || 22}" class="c30-gv c30-gd" font-size="4.9" writing-mode="vertical-rl">${esc(opts.date || '')}</text>
    </svg>`;
  }
  function polyPts(cx, cy, r, n, rot) {
    const p = [];
    for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; p.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`); }
    return p.join(' ');
  }

  function paperArt(cls) {   // 和紙: fibres + the crease of the accordion fold (蛇腹)
    return `<i class="c30-fold ${cls}" aria-hidden="true"></i>`;   // (washi fibres are a background layer of .c30-page: no blend modes inside the 3-D book)
  }
  /* 金襴 brocade cover: gold 麻の葉 on deep 紺, a 題簽 title slip with 御朱印帳 brushed vertically */
  const RUBBER = `<svg viewBox="0 0 100 150" aria-hidden="true"><defs>
      <linearGradient id="c30wood" x1="0" x2="1"><stop offset="0" stop-color="#6B3B1F"/><stop offset=".35" stop-color="#B9773F"/><stop offset=".6" stop-color="#9A5C2C"/><stop offset="1" stop-color="#4E2913"/></linearGradient>
      <radialGradient id="c30knob" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#D99A5B"/><stop offset=".55" stop-color="#9A5C2C"/><stop offset="1" stop-color="#4E2913"/></radialGradient>
      <linearGradient id="c30metal" x1="0" x2="1"><stop offset="0" stop-color="#7C7F88"/><stop offset=".45" stop-color="#E9EBEF"/><stop offset="1" stop-color="#6A6D75"/></linearGradient></defs>
      <ellipse cx="50" cy="24" rx="23" ry="21" fill="url(#c30knob)"/>
      <path d="M41 42h18l3 40H38z" fill="url(#c30wood)"/>
      <rect x="33" y="80" width="34" height="8" rx="2" fill="url(#c30metal)"/>
      <path d="M12 92q0-5 5-5h66q5 0 5 5v26H12z" fill="url(#c30wood)"/>
      <rect x="12" y="104" width="76" height="3" fill="#3A1D0C" opacity=".35"/>
      <rect x="9" y="118" width="82" height="12" rx="2" fill="var(--rub, #C8321E)"/>
      <rect x="9" y="126" width="82" height="4" rx="1.5" fill="#000" opacity=".25"/></svg>`;

  /* ------------------------------------------------------------------ story */
  LCStories.define('s30', {
    title: COPY.title,
    duration: 9300,
    bg: '#EDB12A', ink: '#2A1A07', tone: 'dark', controls: 'pause', kitTone: 'yellow',

    html(d) {
      const fmt = d.fmt, now = (d.n && d.n.now) || new Date(), start = d.start;
      const all = milestones(start, fmt.nf);
      let reached = all.filter((m) => m.dt <= now);
      const next = all.find((m) => m.dt > now);
      if (!reached.length) reached = [{ dt: new Date(start), days: 1, label: COPY.first.label, brush: COPY.first.brush }];
      const visa = reached[reached.length - 1];
      // a buyer's gift: the pages carry one 御朱印 per place the couple walked (1–12, by date); the pasted sheet stays the latest 記念日
      const usePlaces = !!d.custom && Array.isArray(d.places) && d.places.length > 0 && !(d.enabled && d.enabled.places === false);
      const placeList = usePlaces ? d.places.map((p, i) => ({ p, i, dt: p.date && d.ymd ? d.ymd(p.date) : new Date(start) }))
        .sort((a, b) => (a.dt - b.dt) || (a.i - b.i)).map(({ p, dt }) => ({ dt, label: p.name || p.spot || '', brush: placeBrush(p), top: COPY.hoshi })) : null;
      const before = usePlaces ? placeList : reached.slice(0, -1);
      const stamps = before.slice(-10);
      const base = before.length - stamps.length;           // 御朱印 que não cabem nas duas páginas
      const total = usePlaces ? before.length + 1 : reached.length;
      const daysLeft = Math.max(1, Math.ceil((next.dt - now) / DAY));
      const names = d.couple.names, full = d.couple.full || [d.couple.a, d.couple.b], kj = d.couple.kanji || ['結', '陽'];
      const longFull = (String(full[0]) + String(full[1])).length > 9;
      const idPhoto = d.custom && d.photos && d.photos.casal
        ? `<img src="${esc(d.photos.casal.src)}" alt="" decoding="async" draggable="false" style="object-position:${esc(d.photos.casal.focus || '50% 40%')}">`
        : `<img src="${PH}p21-passaporte.webp" alt="" decoding="async" draggable="false">`;
      const digits = String(total).length;
      this._s = { stamps, base, total, daysLeft, nextLabel: next.label };
      const hk = (chars, o) => (window.LCKit ? LCKit.hanko(chars, o) : '');

      const stampHTML = (m, i) => {
        const [x, y, h, a, r] = SLOTS[i];
        return `<div class="c30-st" style="--x:${x}%;--y:${y}%;--h:${h}%;--a:${a};--r:${r}deg;--o:${OPAC[i]};--d:${T.stamps[i]}ms;--mx:${(i * 37) % 100}%;--my:${(i * 61) % 100}%"><i class="c30-bloom"></i>${goshuinSVG(SHAPES[i], m, i, { date: jaDate(m.dt), mini: kj[i % 2] })}</div>`;
      };
      const p3 = stamps.slice(0, 5).map((m, i) => stampHTML(m, i)).join('');
      const p4 = stamps.slice(5, 10).map((m, i) => stampHTML(m, i + 5)).join('');
      const vChars = Array.from(visa.brush);
      const left = COPY.left;

      return `
        <div class="k-scene tone-yellow c30" role="img" aria-label="${esc(usePlaces ? COPY.ariaPlaces(before.length, names, before.map((m) => m.label).join('、'), visa.label, next.label, `${left[0]}${fmt.nf(daysLeft)}${left[1]}`) : COPY.aria(total, names, visa.label, next.label, `${left[0]}${fmt.nf(daysLeft)}${left[1]}`))}">
          <div class="c30-head" aria-hidden="true">
            <p class="k-kicker c30-kick wa-ink-in" style="--d:200ms">${esc(COPY.kicker(names))}</p>
            <div class="c30-row">
              <span class="c30-num" style="--dg:${digits}">${base > 0 ? String(base).split('').map((c) => `<i class="c30-dg">${c}</i>`).join('') : ''}</span>
              <span class="c30-col"><b class="c30-unit">${esc(COPY.unit)}</b><span class="k-kicker c30-sub wa-ink-in" style="--d:520ms">${esc(COPY.sub(start))}</span></span>
            </div>
          </div>

          <div class="c30-hero" aria-hidden="true">
            <div class="c30-drop"><div class="c30-jolt"><div class="c30-book">
              <i class="c30-dsh c30-dsh--bot"></i><i class="c30-dsh c30-dsh--top"></i>
              <div class="c30-board"><i class="c30-edges"></i></div>

              <div class="c30-leaf c30-leaf--2">
                <div class="c30-face c30-page c30-page--b c30-page--5">
                  ${paperArt('is-b')}
                  <div class="c30-visa"><div class="c30-visa__in">
                    <p class="c30-ko__top wa-tate">${esc(COPY.hoshi)}</p>
                    <span class="c30-ko__mini">${hk(kj, { size: '7cqw', rot: 0, solid: true })}</span>
                    <div class="c30-ko__seal">${hk(SEALS[(total + 3) % SEALS.length], { size: '25cqw', round: true, rot: 3 })}</div>
                    <p class="c30-ko__brush wa-tate" style="--n:${vChars.length}">${esc(visa.brush)}</p>
                    <p class="c30-ko__date wa-tate">${esc(jaDate(visa.dt))}</p>
                    <p class="c30-ko__days">${esc(COPY.together(fmt.nf(visa.days)))}</p>
                    <div class="c30-entry">${hk(kj, { size: '22cqw', rot: 0 })}</div>
                  </div></div>
                  <div class="c30-ghost">${goshuinSVG('square2', next, total, { top: COPY.nextStamp, date: jaDate(next.dt), mini: '次' })}</div>
                  <i class="c30-pno">五</i>
                  <i class="c30-cast c30-cast--0"></i>
                </div>
              </div>

              <div class="c30-leaf c30-leaf--1">
                <div class="c30-face c30-front c30-page c30-page--b">${paperArt('is-b')}${p3}<i class="c30-pno">三</i><i class="c30-shade c30-shade--1f"></i></div>
                <div class="c30-face c30-back c30-page c30-page--t">${paperArt('is-t')}<i class="c30-perf"></i>${p4}<i class="c30-pno">四</i><i class="c30-shade c30-shade--1b"></i></div>
              </div>

              <div class="c30-leaf c30-leaf--0">
                <div class="c30-face c30-front c30-cover">
                  <i class="c30-cover__grain"></i><i class="c30-cover__pat"></i><i class="c30-cover__light"><i class="c30-light"></i></i>
                  <div class="c30-cover__slip">
                    <p class="c30-cover__title wa-tate">${esc(COPY.coverTitle)}</p>
                    <p class="c30-cover__names wa-tate${longFull ? ' is-long' : ''}">${esc(full[0])}・${esc(full[1])}</p>
                  </div>
                  <i class="c30-cover__cord"></i>
                  <i class="c30-shade c30-shade--0f"></i>
                </div>
                <div class="c30-face c30-back c30-inside">
                  <div class="c30-page c30-page--t c30-page--id">
                    ${paperArt('is-t')}
                    <p class="c30-id__hd"><span>${esc(COPY.idHead)}</span><span>${esc(COPY.idNo)}</span></p>
                    <div class="c30-id__ph">${idPhoto}</div>
                    <div class="c30-id__f">
                      <p class="c30-id__l">${esc(COPY.holders)}</p><p class="c30-id__name${longFull ? ' is-long' : ''}">${esc(full[0])}<i>・</i>${esc(full[1])}</p>
                      <div class="c30-id__row"><div><p class="c30-id__l">${esc(COPY.issued)}</p><p class="c30-id__v">${esc(fmt.long(start))}</p></div>
                        <div><p class="c30-id__l">${esc(COPY.validity)}</p><p class="c30-id__v">${esc(COPY.forever)}</p></div></div>
                      <p class="c30-id__l">${esc(COPY.signature)}</p><p class="c30-id__sig${(String(d.couple.a) + String(d.couple.b)).length > 10 ? ' is-long' : ''}">${esc(d.couple.a)}・${esc(d.couple.b)}</p>
                    </div>
                    <div class="c30-id__ghost">${hk(kj, { size: '11cqw', rot: -5 })}</div>
                    <p class="c30-id__mrz">${esc(COPY.idLine)}</p>
                    <i class="c30-perf"></i>
                    <i class="c30-cast c30-cast--1"></i>
                  </div>
                  <i class="c30-shade c30-shade--0b"></i>
                </div>
              </div>

              <div class="c30-ranc"><i class="c30-rsh"></i><div class="c30-rub">${RUBBER}</div></div>
            </div></div></div>
          </div>

          <div class="c30-foot" aria-hidden="true">
            <p class="k-kicker c30-fk">${esc(COPY.next(next.label))}</p>
            <p class="c30-close">${esc(left[0])}<span class="c30-cnum">${fmt.nf(daysLeft + 24)}</span>${esc(left[1])}</p>
          </div>
        </div>`;
    },

    enter(el, ctx) {
      const K = window.LCKit;
      if (K && K.init) K.init(ctx, el);
      const s = this._s || { stamps: [], base: 0, total: 0, daysLeft: 1 };
      const nf = (n) => Number(n).toLocaleString('ja-JP');
      const $ = (q) => el.querySelector(q);
      const scene = $('.c30'), head = $('.c30-head'), hero = $('.c30-hero'), foot = $('.c30-foot');
      const num = $('.c30-num'), cnum = $('.c30-cnum'), jolt = $('.c30-jolt');
      const holo = $('.c30-holo'), light = $('.c30-light');
      if (!scene || !hero) return;

      /* -- fit: o passaporte ocupa o vão entre o cabeçalho e o rodapé (proporção da referência a 390x844) */
      const fit = () => {
        const W = el.clientWidth || 390;
        const hb = head.offsetTop + head.offsetHeight, ft = foot.offsetTop;
        const slot = Math.max(80, ft - hb);
        const hu = Math.min(W / 100, slot / 146.3);
        const hh = 117.3 * hu, top = hb + (slot - hh) * (12 / 29);
        hero.style.setProperty('--hw', (84.4 * hu).toFixed(2) + 'px');
        hero.style.setProperty('--hx', ((W - 84.4 * hu) / 2).toFixed(2) + 'px');
        hero.style.setProperty('--hy', top.toFixed(2) + 'px');
      };
      fit();
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(el); ctx.on('leave', () => ro && ro.disconnect()); }

      /* -- contador (troca dígito a dígito, como um carimbo de número) */
      let shown = s.base > 0 ? String(s.base) : '';          // começa vazio: o primeiro número chega com a primeira batida
      const setCount = (n, animate) => {
        const a = shown, b = String(n);
        if (a === b) return;
        const len = Math.max(a.length, b.length);
        const A = a.padStart(len, ' '), B = b.padStart(len, ' ');
        num.innerHTML = '';
        for (let i = 0; i < len; i++) {
          const g = document.createElement('i'); g.className = 'c30-dg';
          if (A[i] === B[i] || !animate) { g.textContent = B[i].trim(); }
          else {
            g.classList.add('is-swap');
            g.innerHTML = `<b class="c30-dg__out">${A[i].trim()}</b><b class="c30-dg__in">${B[i].trim()}</b>`;
          }
          if (B[i] !== ' ') num.appendChild(g);
        }
        shown = b;
      };

      const reduced = ctx.reduced;
      if (reduced) {
        scene.classList.add('is-final');
        setCount(s.total, false);
        cnum.textContent = nf(s.daysLeft);
        return;
      }

      /* -- batidas: contador + tranco no livro + som */
      let jk = 0;
      const thud = () => { jk = 1 - jk; jolt.classList.remove('is-j0', 'is-j1'); jolt.classList.add('is-j' + jk); };
      s.stamps.forEach((m, i) => {
        ctx.later(() => { setCount(s.base + i + 1, true); thud(); ctx.sfx('stamp', { gain: 0.85 }); }, T.stamps[i] + T.land);
      });
      ctx.later(() => ctx.sfx('page'), T.leaf0 + 60);                                   // the passport page turns
      if (s.stamps.length > 5) ctx.later(() => ctx.sfx('page'), T.leaf1 + 60);
      ctx.later(() => ctx.sfx('photo', { gain: 0.6 }), T.visa + 110);                   // the visa sticker lands
      ctx.later(() => { setCount(s.total, true); ctx.sfx('tap', { gain: 0.7 }); }, T.visaPress);   // pressed flat
      ctx.later(() => { ctx.sfx('stamp', { gain: 1.3, rate: 0.85 }); thud(); }, T.press);          // the big rubber stamp

      /* -- contagem regressiva do rodapé (daysLeft + 24 -> daysLeft, ease-out) */
      let cd = -1;
      ctx.later(() => { cd = 0; }, T.foot);

      /* -- deriva lenta (o passaporte "respira" na mesa; reflexos do holograma e da capa acompanham) */
      ctx.frame((dt, t) => {
        const ts = (t || 0) / 1000;
        const tx = 3.4 * Math.sin(0.4217 * ts + 2.414), ty = 3.8 * Math.sin(0.194 * ts + 2.773);   // px a 390
        const k = (el.clientWidth || 390) / 390;
        hero.style.transform = `translate(${(tx * k).toFixed(2)}px, ${(ty * k).toFixed(2)}px) rotateX(${(-0.714 * ty).toFixed(3)}deg) rotateY(${(0.5 * tx).toFixed(3)}deg)`;
        head.style.transform = `translate(${(-0.6 * tx * k).toFixed(2)}px, ${(-0.6 * ty * k).toFixed(2)}px)`;
        if (holo) holo.style.transform = `translate(${(-33 + 2.2 * tx).toFixed(2)}%, ${(1.43 * ty).toFixed(2)}%)`;
        if (light) light.style.transform = `translate(${(2.8 * tx).toFixed(2)}%, ${(3.14 * ty).toFixed(2)}%)`;
        if (cd >= 0 && cd < 1) {
          cd = Math.min(1, cd + (dt || 0) / T.countdown);
          const e = 1 - Math.pow(1 - cd, 3);
          cnum.textContent = nf(Math.round(s.daysLeft + 24 * (1 - e)));
        }
      });
    },
  });
})();
