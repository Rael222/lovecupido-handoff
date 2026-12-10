/* Love Cupido · Retrospectiva · tela 25 · "A árvore dos presentes"
   Seção verde-escura: saudação + assinatura no topo, uma árvore de Natal desenhada (estrela que pulsa,
   pisca-pisca acendendo em sequência, corações pendurados) e três caixinhas numeradas que caem uma a uma
   embaixo dela. Toque numa caixinha: ela chacoalha, a tampa e o laço voam, sai confete e um cartão sobe
   da caixa (foto, título, recado, assinatura). O kicker conta "Abriu 1 de 3"; depois da terceira aparece
   o "Continuar". Arte em SVG desenhada aqui; fotos do casal (assets/stories/photos). Pausa-safe:
   animações CSS + ctx.later. */
(() => {
  'use strict';

  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';

  const COPY = {
    kicker: (to) => `${josaK(to, '을/를')} 위한 선물 세 개`,
    count: ['하나 열었어 · 1/3', '둘 열었어 · 2/3', '선물 세 개, 전부 열었어!'],
    head: '메리 크리스마스,\n내 사랑',
    hint: '보자기를 톡 눌러서 풀어 봐',
    hintMore: '아직 더 남았어',
    band: (i) => `선물 ${String(i + 1).padStart(2, '0')} · 03`,
    open: (i) => `선물 ${i + 1} 풀어 보기 (3개 중)`,
    again: (i, t) => `선물 ${i + 1} 다시 보기: ${t}`,
    close: '닫기',
    pill: '계속',
    // a buyer's tree with fewer than three gifts: neutral boxes fill the rest
    giftsC: [
      { label: '우리 둘의 하루 더', note: '내일도, 모레도, 계속' },
      { label: '목적지 비밀 여행', note: '짐은 가볍게. 지금 말해줄 수 있는 건 이것뿐' },
      { label: '우리 둘의 1년 더', note: '이건 어떤 상자에도 안 들어가' },
    ],
    // fallback if data.js has no christmas block
    gifts: [
      { label: '1년 동안 주말 아침 브런치', note: '일요일마다, 네가 좋아하는 크로플이랑' },
      { label: '목적지 비밀 여행', note: '짐은 가볍게. 지금 말해줄 수 있는 건 이것뿐' },
      { label: '우리 둘의 1년 더', note: '이건 어떤 상자에도 안 들어가' },
    ],
    // one photo per gift (manifest: file + focus)
    photos: [
      { file: 'p15-domingo-sofa.webp', focus: '60% 35%', alt: '담요를 덮고 소파에 꼭 붙어 누운 하린과 도윤' },
      { file: 'p14-itacare.webp', focus: '50% 30%', alt: '손을 잡고 웃으며 바다에서 걸어 나오는 하린과 도윤' },
      { file: 'p16-chuva-janela.webp', focus: '55% 40%', alt: '비 오는 창가, 김 서린 유리에 하트를 그리는 하린을 뒤에서 안아 주는 도윤' },
    ],
  };
  const josaK = (w, pair) => (window.LCKit && LCKit.kr && LCKit.kr.josa ? LCKit.kr.josa(w, pair) : w + pair.split('/')[0]);

  const first = (s) => { const t = String(s || '').trim(); return t.length > 8 && /\s/.test(t) ? t.split(/\s+/)[0] : t; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sentence = (s) => { const t = String(s).trim(); return /[.!?…~]$/.test(t) ? t : t + '.'; };
  const f1 = (n) => +n.toFixed(1);

  /* ======================================================== tree (own drawing, viewBox 200 x 262) */
  const INK = '#0F0B10';
  const BULB = ['#F4B6C6', '#F8D46A', '#FBF6EC', '#BFD8EE'];   // 한복 파스텔 + 금빛 꼬마전구
  const GARLANDS = [
    [[67, 87], [100, 103], [134, 84]],
    [[44, 147], [100, 168], [157, 142]],
    [[22, 207], [100, 233], [179, 202]],
  ];
  function qpt(g, t) {
    const [a, b, c] = g, u = 1 - t;
    return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
  }
  function star(cx, cy, R, r) {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      p.push(`${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))}`);
    }
    return 'M' + p.join('L') + 'Z';
  }
  const HEART = (x, y, s) => `M${x} ${f1(y + 3.2 * s)}C${f1(x - 1.6 * s)} ${f1(y + .6 * s)} ${f1(x - 5.4 * s)} ${f1(y + .9 * s)} ${f1(x - 5.4 * s)} ${f1(y + 4.1 * s)}C${f1(x - 5.4 * s)} ${f1(y + 7 * s)} ${f1(x - 2.3 * s)} ${f1(y + 9 * s)} ${x} ${f1(y + 11 * s)}C${f1(x + 2.3 * s)} ${f1(y + 9 * s)} ${f1(x + 5.4 * s)} ${f1(y + 7 * s)} ${f1(x + 5.4 * s)} ${f1(y + 4.1 * s)}C${f1(x + 5.4 * s)} ${f1(y + .9 * s)} ${f1(x + 1.6 * s)} ${f1(y + .6 * s)} ${x} ${f1(y + 3.2 * s)}Z`;
  function tree() {
    const tiers = [
      'M100 108L193 226Q100 246 7 226Z',
      'M100 70L170 166Q100 184 30 166Z',
      'M100 38L147 104Q100 117 53 104Z',
    ];
    let bulbs = '', i = 0;
    GARLANDS.forEach((g) => {
      [0.14, 0.38, 0.62, 0.86].forEach((t) => {
        const [x, y] = qpt(g, t);
        const c = BULB[i % 4];
        bulbs += `<g class="s25-bulb" style="--i:${i}"><circle cx="${f1(x)}" cy="${f1(y + 4.2)}" r="7.5" fill="${c}" opacity=".22" class="s25-bulb__halo"/><circle cx="${f1(x)}" cy="${f1(y + 4.2)}" r="4.6" fill="${c}" stroke="${INK}" stroke-width="1.9"/><circle cx="${f1(x - 1.5)}" cy="${f1(y + 2.7)}" r="1.25" fill="#fff" opacity=".85"/></g>`;
        i++;
      });
    });
    const garl = GARLANDS.map(([a, b, c]) => `M${a[0]} ${a[1]}Q${b[0]} ${b[1]} ${c[0]} ${c[1]}`);
    // 복주머니 (lucky pouches) hanging on the branches, 오방색 silk with a gold drawstring
    const POUCH = [[70, 116, 1, '#C8283A', '#F2BE3C'], [138, 178, 1.1, '#23439A', '#F4B6C6'], [117, 62, .85, '#F2BE3C', '#C8283A'], [56, 186, .9, '#3E8E7E', '#F2BE3C']];
    const hearts = POUCH.map(([x, y, s, c, k]) => {
      const p = (dx, dy) => `${f1(x + dx * s)} ${f1(y + dy * s)}`;
      return `<g class="s25-pouch" style="--pi:${POUCH.findIndex((q) => q[0] === x)}"><path d="M${x} ${f1(y - 10)}V${f1(y)}" stroke="#E2B54E" stroke-width="1.3"/>` +
        `<path d="M${p(-3.2, 1)}C${p(-3.6, 3)} ${p(-7.4, 4.2)} ${p(-7.4, 9)}C${p(-7.4, 13.4)} ${p(-3.8, 15)} ${p(0, 15)}C${p(3.8, 15)} ${p(7.4, 13.4)} ${p(7.4, 9)}C${p(7.4, 4.2)} ${p(3.6, 3)} ${p(3.2, 1)}Z" fill="${c}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M${p(-4.6, -1.2)}L${p(-3.2, 1.6)}L${p(3.2, 1.6)}L${p(4.6, -1.2)}C${p(1.6, .2)} ${p(-1.6, .2)} ${p(-4.6, -1.2)}Z" fill="${c}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
        `<path d="M${p(-3.6, 2.6)}L${p(3.6, 2.6)}" stroke="#E2B54E" stroke-width="${f1(1.6 * s)}" stroke-linecap="round"/>` +
        `<path d="M${p(-1, 3)}l${f1(-1.8 * s)} ${f1(4 * s)}M${p(1, 3)}l${f1(1.8 * s)} ${f1(4 * s)}" stroke="#E2B54E" stroke-width="1" stroke-linecap="round"/>` +
        `<circle cx="${x}" cy="${f1(y + 9.6 * s)}" r="${f1(2.4 * s)}" fill="${k}" opacity=".9"/>` +
        `<path d="M${p(-5, 7)}c.4-1.6 1.4-2.6 2.6-3" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".6"/></g>`;
    }).join('');
    return `<svg class="s25-tree__svg" viewBox="0 0 200 262" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="s25tg" x1="0" x2="200" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4FA58F"/><stop offset=".53" stop-color="#3E8E7E"/><stop offset=".53" stop-color="#2E7566"/><stop offset="1" stop-color="#276656"/></linearGradient>
        <linearGradient id="s25tv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#03140D" stop-opacity=".3"/></linearGradient>
        <radialGradient id="s25sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF4C4"/><stop offset=".55" stop-color="#F2CF6A"/><stop offset="1" stop-color="#D9A93F"/></radialGradient>
      </defs>
      <path d="M89 224V243Q100 246.5 111 243V224Z" fill="#6E3B1F" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      ${tiers.map((d) => `<path d="${d}" fill="url(#s25tg)"/><path d="${d}" fill="url(#s25tv)"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>`).join('')}
      <g fill="none" stroke-linecap="round">${garl.map((d) => `<path d="${d}" stroke="${INK}" stroke-width="5.6"/><path d="${d}" stroke="#E2B54E" stroke-width="3"/><path d="${d}" stroke="#FFF1B8" stroke-width="1" stroke-dasharray="2 3.2" opacity=".8"/>`).join('')}</g>
      ${hearts}
      ${bulbs}
      <g class="s25-star"><path d="${star(100, 24, 23, 10.6)}" fill="url(#s25sg)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="M93.5 17.5L97.2 12.8" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/></g>
    </svg>`;
  }

  /* ======================================================== gift boxes (viewBox 120 x 120) */
  /* 보자기 bundles: silk cloth over a box, gathered on top and tied in a knot with two ears (lining shows) */
  const GIFTS = [
    { body: '#C8283A', top: '#D8404F', lin: '#F2BE3C', knot: '#F2BE3C', pat: 'cloud' },   // 01 다홍 비단, 금빛 안감
    { body: '#F4B6C6', top: '#F8C8D4', lin: '#3E8E7E', knot: '#3E8E7E', pat: 'patch' },   // 02 분홍 조각보, 옥색 안감
    { body: '#23439A', top: '#2F52AE', lin: '#F4B6C6', knot: '#F4B6C6', pat: 'dots' },    // 03 쪽빛, 분홍 안감, 금박 점
  ];
  function pattern(id, kind) {
    if (kind === 'cloud') return `<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse"><g fill="#F2BE3C" opacity=".7"><circle cx="4" cy="2.6" r="1.1"/><circle cx="4" cy="5.4" r="1.1"/><circle cx="2.6" cy="4" r="1.1"/><circle cx="5.4" cy="4" r="1.1"/><circle cx="12" cy="12" r=".9" opacity=".7"/></g></pattern>`;   // 금박 꽃점
    if (kind === 'patch') return `<pattern id="${id}" width="40" height="34" patternUnits="userSpaceOnUse"><rect x="0" y="0" width="22" height="16" fill="#F8E3A3"/><rect x="22" y="0" width="18" height="21" fill="#D8C7E8"/><rect x="0" y="16" width="13" height="18" fill="#CFE8D8"/><rect x="13" y="21" width="27" height="13" fill="#BFD8EE" opacity=".8"/><path d="M0 16H22V0M22 21H40M13 16V34M13 21H22" fill="none" stroke="#FBF6EC" stroke-width="1.4"/></pattern>`;
    return `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#F2BE3C"/><circle cx="9" cy="9" r="1.2" fill="#F2BE3C" opacity=".7"/></pattern>`;
  }
  function giftSvg(i) {
    const g = GIFTS[i], pid = `s25gp${i}`, n = String(i + 1).padStart(2, '0');
    const ear = `<path d="M59.5 43C51 28.5 37 16.5 16 11C19 28 32 41.5 55 47Z" fill="${g.top}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M16 11C29.5 16.5 41 25 49.5 35.5C37.5 32.5 25.5 24.5 16 11Z" fill="${g.lin}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M53 43.5C45 38 37 31.5 31 25" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>`;
    const body = 'M15 57Q60 50.5 105 57L109.5 111.5Q60 120 10.5 111.5Z';
    return `<svg class="s25-gift__svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>${pattern(pid, g.pat)}</defs>
      <g class="s25-gbody">
        <path d="${body}" fill="${g.body}"/>
        <path d="${body}" fill="url(#${pid})"/>
        <path d="M60 56Q90 74 108 108L109.5 111.5Q86 117 70 117.4Q74 84 60 56Z" fill="#000" opacity=".12"/>
        <path d="M60 55L17 109M60 55L103 109M60 55V117" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M12 106Q60 114.5 108 106" fill="none" stroke="${g.lin}" stroke-width="2.6" opacity=".85"/>
        <path d="${body}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      </g>
      <g class="s25-glid">
        <path d="M24 58Q36 44 60 42Q84 44 96 58Q78 62.5 60 62.5Q42 62.5 24 58Z" fill="${g.top}"/>
        <path d="M24 58Q36 44 60 42Q84 44 96 58Q78 62.5 60 62.5Q42 62.5 24 58Z" fill="url(#${pid})" opacity=".7"/>
        <path d="M36 56Q46 49 58 47M84 56Q74 49 62 47" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M24 58Q36 44 60 42Q84 44 96 58Q78 62.5 60 62.5Q42 62.5 24 58Z" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      </g>
      <g class="s25-gbow">
        <g>${ear}</g><g transform="matrix(-1 0 0 1 120 0)">${ear}</g>
        <ellipse cx="60" cy="45" rx="7.6" ry="6.6" fill="${g.knot}" stroke="${INK}" stroke-width="2.2"/>
        <path d="M54 42.4C57.6 44 62.4 44 66 42.4M54 47.8C57.6 46.2 62.4 46.2 66 47.8" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M56.2 41.6c1-.8 2.2-1.1 3.4-1.1" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>
      </g>
      <g class="s25-badge">
        <circle cx="97" cy="103" r="10.8" fill="#FBF6EC" stroke="${INK}" stroke-width="2.4"/>
        <text class="s25-badge__n" x="97" y="107.1" text-anchor="middle" fill="${INK}">${n}</text>
        <path class="s25-badge__ok" d="M91.6 103.4L95.6 107.4 103 99.4" fill="none" stroke="#C8283A" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>`;
  }
  /* confetti: deterministic spray (12 pieces per box), fanned upward from the lid */
  const CONF_COL = ['#F2BE3C', '#C8283A', '#FBF6EC', '#F4B6C6', '#3E8E7E', '#23439A'];   // 오방색 + 분홍
  function confetti(i) {
    let s = '', seed = 7 + i * 13;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let k = 0; k < 12; k++) {
      const a = (-162 + (k + rnd() * 0.8) * (144 / 12)) * Math.PI / 180;
      const dist = 15 + rnd() * 17;
      const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - 4;
      const rot = (rnd() > 0.5 ? 1 : -1) * (160 + rnd() * 380);
      const kind = k % 3 === 0 ? 'dot' : 'bit';
      s += `<span class="s25-cf s25-cf--${kind}" style="--dx:${f1(dx)};--dy:${f1(dy)};--r:${Math.round(rot)}deg;--c:${CONF_COL[(k + i) % CONF_COL.length]};--cd:${Math.round(rnd() * 60)}ms"></span>`;
    }
    return s;
  }

  const XICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';

  LCStories.define('s25', {
    title: '선물 트리',
    duration: 0,
    bg: '#1E5146', ink: '#FBF6EC', tone: 'light',
    kitTone: 'green',
    controls: 'skip',
    html(d) {
      const tagN = (d.christmas && d.christmas.tag) || {};
      const to = first(tagN.to || (d.couple && d.couple.to) || '도윤'), from = first(tagN.from || (d.couple && d.couple.from) || '하린');
      const head = (d.christmas && d.christmas.greeting) ? d.christmas.greeting.replace(/,\s*/, ',\n') : COPY.head;
      const sign = josaK(from, '이가/가');
      const given = ((d.christmas && d.christmas.gifts) || []).filter((g) => g && String(g.label || '').trim());
      const list = d.custom
        ? [0, 1, 2].map((i) => given[i] || COPY.giftsC[i])
        : (given.length >= 3 ? given : COPY.gifts).slice(0, 3);
      // a buyer's photos ride on d.christmas.gifts[i].photo (rotated from their list); the example keeps its own
      const cg = (d.christmas && d.christmas.gifts) || [];
      const pool = (d.photoList && d.photoList.length) ? d.photoList : [d.photos && d.photos.casal].filter(Boolean);
      const photos = d.custom
        ? [0, 1, 2].map((i) => {
          const g = cg[i];
          if (g && g.photo) return { src: g.photo, focus: g.focus || '50% 50%', alt: g.alt || '' };
          const x = pool[(i + 1) % Math.max(1, pool.length)] || {};
          return { src: x.src || '', focus: x.focus || '50% 50%', alt: x.alt || '' };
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
            ${String(g.note || '').trim() ? `<p class="s25-msg">${esc(sentence(g.note))}</p>` : ''}
            <p class="s25-sign">— ${esc(sign)}</p>
          </div>
        </div>`;
      }).join('');
      return `
      <div class="k-scene tone-green s25">
        <div class="s25-bgpat" aria-hidden="true"></div>
        <div class="s25-head">
          <p class="k-kicker k-up s25-kick" style="--d:0ms">${esc(COPY.kicker(to))}</p>
          <h2 class="k-title k-words s25-title" style="--wd:55ms;--ws:70ms" aria-label="${esc(head.replace(/\n/g, ' '))}">${LCKit.wordsHTML(head)}</h2>
          <div class="s25-handwrap k-up" style="--d:470ms"><p class="s25-hand">— ${esc(sign)}</p></div>
        </div>
        <div class="s25-pile">
          <span class="s25-halo k-glowpulse" aria-hidden="true"></span>
          <span class="k-hit-ring s25-starring" aria-hidden="true"></span>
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
      const scene = el.querySelector('.s25');
      // 소복소복: soft snow behind the tree (kit layer, off for reduced motion)
      if (!ctx.reduced && K.kr && K.kr.petals) K.kr.petals(el.querySelector('.s25'), { kind: 'snow', n: 26, seed: 25, size: [.7, 1.9], dur: [9, 15], z: 0, colors: ['#FFFFFF', '#F3F6FF', '#FFF6E0'] });
      // segurar congela a cena (árvore, presentes caindo, luzes), como na referência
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
        if (g.classList.contains('is-open')) { busy = true; K.kr.bounce(g.querySelector('.s25-gift__svg')); ctx.later(() => showCard(i), R ? 0 : 160); return; }
        busy = true;
        g.classList.add('is-open');
        g.setAttribute('aria-label', COPY.again(i, label));
        opened++;
        ctx.sfx('wrap', { gain: 0.6 });                                      // the paper gives
        // payoff: 색동 ribbons + gold sparks fly out of the untied bundle
        if (!R) {
          const r = el.getBoundingClientRect(), b = g.getBoundingClientRect();
          const bx = ((b.left + b.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', by = ((b.top + b.height * .35 - r.top) / r.height * 100).toFixed(1) + '%';
          ctx.later(() => K.kr.burst(scene, { x: bx, y: by, n: 18, kind: 'ribbon', spread: 30, ctx }), 360);
          ctx.later(() => K.kr.burst(scene, { x: bx, y: by, n: 10, kind: 'spark', spread: 22, colors: ['#F2CF6A', '#FFF1B8', '#F4B6C6'], ctx }), 400);
        }
        ctx.later(() => ctx.sfx('box'), R ? 0 : 355);                        // the lid pops off
        ctx.later(() => { showCard(i); count(); }, T.open);
        if (opened === 3) {
          ctx.later(() => {
            hint.classList.add('is-gone'); ctx.sfx('chime');
            // finale: the star rings and showers petals of light
            el.querySelector('.s25').classList.add('is-all');
            if (!R) { const r = el.getBoundingClientRect(), st = el.querySelector('.s25-star').getBoundingClientRect();
              K.kr.burst(scene, { x: ((st.left + st.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((st.top + st.height / 2 - r.top) / r.height * 100).toFixed(1) + '%', n: 24, kind: 'spark', spread: 46, colors: ['#F2CF6A', '#FFF1B8', '#F4B6C6', '#BFD8EE'], ctx }); }
          }, T.hintOut);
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
