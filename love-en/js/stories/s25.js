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
    kicker: (to, pro) => `3 presentes ${pro || 'pro '}${to}`,
    count: ['Abriu 1 de 3', 'Abriu 2 de 3', 'Abriu os 3!'],
    head: 'Feliz Natal,\nmeu bem',
    headLabel: 'Feliz Natal, meu bem',
    hint: 'Toque numa caixinha pra abrir',
    hintMore: 'Tem mais te esperando',
    band: (i) => `Presente ${String(i + 1).padStart(2, '0')} de 03`,
    open: (i) => `Abrir o presente ${i + 1} de 3`,
    again: (i, t) => `Rever o presente ${i + 1}: ${t}`,
    close: 'Fechar',
    pill: 'Continuar',
    // fallback if data.js has no christmas block
    gifts: [
      { label: 'Um ano de cafés da manhã na cama', note: 'aos domingos, com aquele pão de queijo' },
      { label: 'Uma viagem com destino surpresa', note: 'faça a mala leve. só isso que eu posso dizer' },
      { label: 'Mais um ano de nós dois', note: 'esse não cabe em caixa nenhuma' },
    ],
    // one photo per gift (manifest: file + focus)
    photos: [
      { file: 'p15-domingo-sofa.webp', focus: '60% 35%', alt: 'Bia e Léo abraçados no sofá num domingo, com a Paçoca dormindo aos pés' },
      { file: 'p14-itacare.webp', focus: '50% 30%', alt: 'Bia e Léo de mãos dadas na areia de Itacaré, mar verde e mata ao fundo' },
      { file: 'p16-chuva-janela.webp', focus: '55% 40%', alt: 'Léo abraça a Bia por trás enquanto ela desenha um coração no vidro embaçado' },
    ],
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sentence = (s) => {
    const t = String(s).trim().replace(/(^|[.!?]\s+)([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase());
    return /[.!?…]$/.test(t) ? t : t + '.';
  };
  const f1 = (n) => +n.toFixed(1);

  /* ======================================================== tree (own drawing, viewBox 200 x 262) */
  const INK = '#0F0B10';
  const BULB = ['#E8202D', '#FFD84D', '#FBF1E6', '#FF8FAB'];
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
    const hearts = [[72, 120, 0.95], [137, 182, 1.05], [118, 66, 0.8]].map(([x, y, s]) =>
      `<path d="M${x} ${f1(y - 9)}V${f1(y + 3 * s)}" stroke="${INK}" stroke-width="1.4" opacity=".7"/><path d="${HEART(x, y, s)}" fill="#E8202D" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${f1(x - 3.4 * s)} ${f1(y + 3.6 * s)}c.5-1.2 1.6-1.7 2.6-1.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`).join('');
    return `<svg class="s25-tree__svg" viewBox="0 0 200 262" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="s25tg" x1="0" x2="200" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3A9A6B"/><stop offset=".53" stop-color="#2F8A5E"/><stop offset=".53" stop-color="#22704C"/><stop offset="1" stop-color="#1D6343"/></linearGradient>
        <linearGradient id="s25tv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#03140D" stop-opacity=".3"/></linearGradient>
        <radialGradient id="s25sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF1A8"/><stop offset=".55" stop-color="#FFD84D"/><stop offset="1" stop-color="#F2B52E"/></radialGradient>
      </defs>
      <path d="M89 224V243Q100 246.5 111 243V224Z" fill="#6E3B1F" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      ${tiers.map((d) => `<path d="${d}" fill="url(#s25tg)"/><path d="${d}" fill="url(#s25tv)"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>`).join('')}
      <g fill="none" stroke-linecap="round">${garl.map((d) => `<path d="${d}" stroke="${INK}" stroke-width="6.6"/><path d="${d}" stroke="#FBF1E6" stroke-width="3.4"/>`).join('')}</g>
      ${hearts}
      ${bulbs}
      <g class="s25-star"><path d="${star(100, 24, 23, 10.6)}" fill="url(#s25sg)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="M93.5 17.5L97.2 12.8" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/></g>
    </svg>`;
  }

  /* ======================================================== gift boxes (viewBox 120 x 120) */
  const GIFTS = [
    { body: '#E1202F', lid: '#EC3341', rib: '#FBF1E6', pat: 'hearts' },     // 01 red, cream ribbon
    { body: '#FBF1E6', lid: '#FFF6EC', rib: '#E1202F', pat: 'stripes' },    // 02 cream with pink stripes, red ribbon
    { body: '#1C1828', lid: '#26213A', rib: '#FFD84D', pat: 'dots' },       // 03 night with gold dots, gold ribbon
  ];
  function pattern(id, kind) {
    if (kind === 'hearts') return `<pattern id="${id}" width="15" height="15" patternUnits="userSpaceOnUse"><path d="${HEART(4, 1.6, .42)}" fill="#FBF1E6" opacity=".62"/><path d="${HEART(11.5, 9.1, .42)}" fill="#FBF1E6" opacity=".62"/></pattern>`;
    if (kind === 'stripes') return `<pattern id="${id}" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="5.2" height="11" fill="#F6AFC0"/></pattern>`;
    return `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.45" fill="#FFD84D"/><circle cx="9" cy="9" r="1.45" fill="#FFD84D"/></pattern>`;
  }
  function giftSvg(i) {
    const g = GIFTS[i], pid = `s25gp${i}`, n = String(i + 1).padStart(2, '0');
    const bowHalf = `<path d="M60 37.5C53.5 27 42 18.5 33.5 21.5 26.5 24 27 33.5 35.5 37 43 40 52.5 39.6 60 38.6Z" fill="${g.rib}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M56 36.6C50 31 43 27.4 38.6 28.4" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="1.5" stroke-linecap="round"/><path d="M57.5 40.5L49.5 51.5 54.6 50.6 55.6 55.6 61.5 41.2Z" fill="${g.rib}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    return `<svg class="s25-gift__svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>${pattern(pid, g.pat)}</defs>
      <g class="s25-gbody">
        <rect x="11" y="54" width="98" height="63" rx="3" fill="${g.body}"/>
        <rect x="11" y="54" width="98" height="63" rx="3" fill="url(#${pid})"/>
        <rect x="70" y="54" width="39" height="63" fill="#000" opacity=".1"/>
        <rect x="11" y="54" width="98" height="9" fill="#000" opacity=".38"/>
        <rect x="52" y="54" width="16" height="63" fill="${g.rib}"/>
        <rect x="52" y="54" width="16" height="9" fill="#000" opacity=".25"/>
        <path d="M52 54V117M68 54V117" stroke="${INK}" stroke-width="1.6" opacity=".55"/>
        <rect x="11" y="54" width="98" height="63" rx="3" fill="none" stroke="${INK}" stroke-width="2.6"/>
      </g>
      <g class="s25-glid">
        <rect x="5" y="38" width="110" height="18" rx="3" fill="${g.lid}"/>
        <rect x="5" y="38" width="110" height="18" rx="3" fill="url(#${pid})"/>
        <rect x="5" y="49" width="110" height="7" fill="#000" opacity=".14"/>
        <rect x="50" y="38" width="20" height="18" fill="${g.rib}"/>
        <path d="M50 38V56M70 38V56" stroke="${INK}" stroke-width="1.6" opacity=".55"/>
        <rect x="5" y="38" width="110" height="18" rx="3" fill="none" stroke="${INK}" stroke-width="2.6"/>
      </g>
      <g class="s25-gbow">
        <g>${bowHalf}</g><g transform="matrix(-1 0 0 1 120 0)">${bowHalf}</g>
        <rect x="53.5" y="31" width="13" height="10.5" rx="3.2" fill="${g.rib}" stroke="${INK}" stroke-width="2.4"/>
      </g>
      <g class="s25-badge">
        <circle cx="97" cy="103" r="10.8" fill="#FBF1E6" stroke="${INK}" stroke-width="2.4"/>
        <text class="s25-badge__n" x="97" y="107.1" text-anchor="middle" fill="${INK}">${n}</text>
        <path class="s25-badge__ok" d="M91.6 103.4L95.6 107.4 103 99.4" fill="none" stroke="#E1202F" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>`;
  }
  /* confetti: deterministic spray (12 pieces per box), fanned upward from the lid */
  const CONF_COL = ['#FFD84D', '#E1202F', '#FBF1E6', '#FF8FAB', '#8FE8D0', '#FFD84D'];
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
    title: 'A árvore dos presentes',
    duration: 0,
    bg: '#123F30', ink: '#FBF1E6', tone: 'light',
    kitTone: 'green',
    controls: 'skip',
    html(d) {
      const first = (s) => { const t = String(s || '').trim(); return t.length > 14 ? t.split(/\s+/)[0] : t; };
      const to = first((d.couple && d.couple.to) || 'Léo'), from = first((d.couple && d.couple.from) || 'Bia');
      const pro = (d.couple && d.couple.toG && d.couple.toG.pro) || 'pro ';
      const list = (d.christmas && d.christmas.gifts && d.christmas.gifts.length >= 3 ? d.christmas.gifts : COPY.gifts).slice(0, 3);
      // a client's tree: the greeting and the photos come from the gift config (the example keeps its own)
      const greet = d.custom && d.christmas && String(d.christmas.greeting || '').trim();
      const head = greet ? greet.replace(/,\s*/, ',\n') : COPY.head;
      const headLabel = greet || COPY.headLabel;
      const photos = d.custom
        ? list.map((g, i) => {
          const x = (d.christmas.gifts[i] && d.christmas.gifts[i].photo) ? d.christmas.gifts[i] : { photo: d.photos.casal.src, focus: d.photos.casal.focus, alt: d.photos.casal.alt };
          return { src: x.photo, focus: x.focus || '50% 50%', alt: x.alt || '' };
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
            <p class="s25-msg">${esc(sentence(g.note))}</p>
            <p class="s25-sign">— ${esc(from)}</p>
          </div>
        </div>`;
      }).join('');
      return `
      <div class="k-scene tone-green s25">
        <div class="s25-bgpat" aria-hidden="true"></div>
        <div class="s25-head">
          <p class="k-kicker k-up s25-kick" style="--d:0ms">${esc(COPY.kicker(to, pro))}</p>
          <h2 class="k-title k-words s25-title" style="--wd:55ms;--ws:70ms" aria-label="${esc(headLabel)}">${LCKit.wordsHTML(head)}</h2>
          <div class="s25-handwrap k-up" style="--d:470ms"><p class="s25-hand">— ${esc(from)}</p></div>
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
