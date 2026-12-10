/* Love Cupido · stories · s13 · "Fotos que ninguém apaga": the photo deck (gated, controls 'skip')
   Takes over from s12 with no wipe ('hold'): head, starburst and deck are drawn exactly where s12 leaves them;
   the layer fades in at 124 ms (175 ms) so only the bottom block changes, chapter text -> arrows + counter.
   500 ms hint fades in · 809 ms the top print peeks to the left and back (drag hint, 345 + 41 + 555 ms).
   Drag the top print (1:1, rotates .19 deg per unit, commits at 12 % of the width or on a flick) or use the
   arrows: the print flings out (~100 ms) and parks behind the deck (spring), the next one jumps up (spring
   w 30), the rest step forward (w 18); base colour, star colour and star angle (+38 deg per photo) follow the
   deck (spring w 14). Seen prints wait on the left, the next ones on the right. The pill appears on the last
   photo and stays. Deck geometry and photo order are shared with s12.js. */
(() => {
  'use strict';
  const ROOT = new URL('../../', (document.currentScript && document.currentScript.src) || location.href).href;
  const PH = ROOT + 'assets/stories/photos/';

  /* ---------- copy (Bia para o Léo) ---------- */
  const COPY = {
    kicker: '9 fotos',
    title: 'Fotos que\nninguém apaga',
    hint: '← deslize as fotos →',
    pill: 'Próximo capítulo',
    prev: 'Foto anterior',
    next: 'Próxima foto',
    deck: 'Nossas fotos',
  };
  /* same deck as s12.js (photo, focus, title, handwritten note, date) */
  const PHOTOS = [
    { f: 'p19-selfie.webp', pos: '45% 38%', d: '2025-10-11', t: 'Rumo a Morro', n: 'o vento bagunçou tudo, menos a gente',
      alt: 'Selfie da Bia no convés da lancha, rindo com o vento no cabelo enquanto Léo beija a testa dela' },
    { f: 'p05-rio-vermelho.webp', pos: '55% 40%', d: '2023-05-06', t: 'Ladeira do Rio Vermelho', n: 'você reclamando da subida, sem soltar a minha mão',
      alt: 'Bia puxa Léo pela mão numa rua de casinhas coloridas e murais, olhando para trás e rindo' },
    { f: 'p07-piquenique.webp', pos: '60% 45%', d: '2023-08-19', t: 'Piquenique sem celular', n: 'ficou na bolsa e ninguém sentiu falta',
      alt: 'Léo deitado no colo da Bia numa toalha xadrez enquanto ela lhe dá um morango, embaixo de uma árvore' },
    { f: 'p10-mirante.webp', pos: '45% 50%', d: '2024-07-21', t: 'Lá de cima do Pai Inácio', n: 'o pôr do sol lá embaixo e eu só olhando pra você',
      alt: 'Bia e Léo sentados no alto do morro, rindo um para o outro, com os paredões da Chapada ao pôr do sol' },
    { f: 'p11-mudanca.webp', pos: '50% 40%', d: '2024-10-05', t: 'A cópia da chave', n: 'pizza no chão do apê novo e uma chave só minha',
      alt: 'Bia ergue uma chave sorrindo, sentada no chão com Léo entre caixas de mudança e uma caixa de pizza' },
    { f: 'p13-pacoca.webp', pos: '50% 40%', d: '2024-11-23', t: 'Chegou a Paçoca!', n: 'ela te escolheu primeiro. eu deixei',
      alt: 'Bia e Léo sentados no chão da sala com uma cachorrinha caramelo de coleira vermelha lambendo o queixo dele' },
    { f: 'p14-itacare.webp', pos: '50% 30%', d: '2025-01-18', t: 'Itacaré', n: 'mar verdinho e você fugindo da água gelada',
      alt: 'Bia e Léo saindo do mar de mãos dadas, rindo, numa praia cercada de mata' },
    { f: 'p16-chuva-janela.webp', pos: '55% 40%', d: '2025-05-17', t: 'Coração no vidro', n: '',
      alt: 'Bia desenha um coração no vidro embaçado pela chuva enquanto Léo a abraça por trás' },
    { f: 'p15-domingo-sofa.webp', pos: '60% 35%', d: '2025-02-02', t: 'Domingo de sofá', n: 'o melhor plano é plano nenhum',
      alt: 'Bia deitada no peito do Léo sob uma manta de tricô no sofá, com a cachorrinha caramelo dormindo aos pés' },
  ];
  /* colour scheme per photo (cycle of 6): base colour of the screen, accent of the star + badge (= .sc-N in css) */
  const SCHEMES = [
    ['#4C0A1A', '#E8203A'],
    ['#1E1252', '#5C38F3'],
    ['#1F2A07', '#D6F84B'],
    ['#4D0B30', '#FF5CAD'],
    ['#3A2B06', '#FFD64F'],
    ['#0E3A2C', '#8FE8D0'],
  ];
  if (!(window.LCStoriesData && window.LCStoriesData.custom)) PHOTOS.forEach((p) => { const i = new Image(); i.decoding = 'async'; i.src = PH + p.f; });

  /* ---------- shared deck drawing (identical in s12.js) ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = (n) => String(n).padStart(2, '0');
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6s-7.4-4.5-9.5-9C1 8.2 3.1 4.4 6.8 4.4c2.1 0 3.6 1.2 5.2 3.1 1.6-1.9 3.1-3.1 5.2-3.1 3.7 0 5.8 3.8 4.3 7.2-2.1 4.5-9.5 9-9.5 9z"/></svg>';
  const starPts = (() => { const n = 14, out = []; for (let j = 0; j < n * 2; j++) { const a = j * Math.PI / n - Math.PI / 2, r = j % 2 ? 36.5 : 50; out.push((r * Math.cos(a)).toFixed(2) + ',' + (r * Math.sin(a)).toFixed(2)); } return out.join(' '); })();
  const imprint = (s) => { const p = String(s || '').split('-'); return p.length === 3 ? '’' + p[0].slice(2) + ' ' + p[1] + ' ' + p[2] : ''; };
  const tfs = (t) => Math.min(6.2, 64 / (Math.max(1, t.length) * 0.56)).toFixed(2);
  /* the deck: Bia & Léo's nine prints (example) or the customer's moments (d.moments, 1 to 9, same keys) */
  const deckOf = (d) => (d && d.custom && Array.isArray(d.moments) && d.moments.length
    ? d.moments.slice(0, 9).map((m) => ({ src: m.src, pos: m.focus || '50% 50%', d: m.date, t: m.title || '', n: m.note || '', alt: m.alt || m.title || '' }))
    : PHOTOS);
  const nfs = (n) => (n.length <= 30 ? 5.9 : 4.85);
  function cardHTML(p, k) {
    return `<div class="dk-card sc-${(k % 6) + 1}" data-k="${k}">
      <div class="dk-paper">
        <span class="dk-photo"><img src="${esc(p.src || PH + p.f)}" alt="${esc(p.alt)}" style="object-position:${esc(p.pos)}" draggable="false">
          <span class="dk-stamp" aria-label="Foto ${k + 1}">${HEART}${pad(k + 1)}</span><span class="dk-date" aria-hidden="true">${imprint(p.d)}</span></span>
        <span class="dk-words"><span class="dk-t" style="--tfs:${tfs(p.t)}">${esc(p.t)}</span>${p.n ? `<span class="dk-n" style="--nfs:${nfs(p.n)}">${esc(p.n)}</span>` : ''}</span>
      </div>
      <span class="dk-shade"></span>
    </div>`;
  }
  const PX = 1 / 3.9;
  function slot(rel) {
    if (rel === 0) return { x: 0, y: 0, r: 0, s: 1, z: 100, o: 1, sh: 0 };
    const side = rel > 0 ? 1 : -1, a = Math.abs(rel), d = Math.min(a, 3.6);
    return { x: side * 23.1 * PX * d, y: 4.3 * PX * d, r: side * 3.6 * d, s: 1 - 0.05 * d, z: 100 - 10 * Math.min(Math.ceil(a), 4),
      o: a <= 3 ? 1 : Math.max(0, 4 - a), sh: d <= 1 ? 0.2 * d : Math.min(0.32, 0.2 + 0.12 * (d - 1)) };
  }
  const tf = (x, y, r, s) => `translate(calc(var(--cu) * ${x.toFixed(3)}), calc(var(--cu) * ${y.toFixed(3)})) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;

  /* ---------- motion constants (reference-measured at 390 px; deck units cu) ---------- */
  const W_TOP = 30, W_DECK = 18, W_COLOR = 14, W_FOLLOW = 45;      // critically damped springs (rad/s)
  const STAR_STEP = 38;                                              // star turn per photo (deg)
  const SPAN = 153.8;                                                // drag distance (cu) = one whole photo of progress
  const FLING = { next: { x: -91.5, y: -4.2, r: -17.8, s: 1.022 }, prev: { x: 83.3, y: -3.5, r: 16.7, s: 1.008 }, dur: 99 };
  const PEEK = { at: 809, out: 345, hold: 41, back: 555, x: -23.8 };

  LCStories.define('s13', {
    title: 'Fotos que ninguém apaga',
    html(d) {
      const deck = deckOf(d), N = deck.length;
      const kicker = deck === PHOTOS ? COPY.kicker : (N === 1 ? '1 foto' : `${N} fotos`);
      const cards = deck.map((p, k) => {
        const q = slot(k);
        return cardHTML(p, k).replace('class="dk-card', `style="transform:${tf(q.x, q.y, q.r, q.s)};z-index:${q.z};opacity:${q.o}" class="dk-card`)
          .replace('<span class="dk-shade"></span>', `<span class="dk-shade" style="opacity:${q.sh}"></span>`);
      });
      return `
      <div class="s13-scene">
        <div class="s13-bg s13-bg--a" style="background:${SCHEMES[0][0]}"></div>
        <div class="s13-bg s13-bg--b"></div>
        <header class="s13-head">
          <p class="k-kicker s13-kick">${esc(kicker)}</p>
          <h2 class="k-title k-title--s s13-title">${esc(COPY.title).replace('\n', '<br>')}</h2>
        </header>
        <div class="s13-deck" data-nonav role="group" aria-roledescription="carrossel" aria-label="${esc(COPY.deck)}">
          <div class="s13-starw" aria-hidden="true"><svg class="s13-star" viewBox="-50 -50 100 100"><polygon class="pa" points="${starPts}" style="fill:${SCHEMES[0][1]}"/><polygon class="pb" points="${starPts}"/></svg></div>
          <div class="s13-cards">${cards.join('')}</div>
        </div>
        <div class="s13-below">
          <div class="s13-nav">
            <button class="s13-btn s13-prev" type="button" aria-label="${esc(COPY.prev)}" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
            <div class="s13-mid">
              <p class="s13-count" aria-hidden="true"><span class="s13-now">01</span><span class="s13-tot">/ ${pad(N)}</span></p>
              <p class="s13-hint"${N < 2 ? ' style="visibility:hidden"' : ''}>${esc(COPY.hint)}</p>
            </div>
            <button class="s13-btn s13-next" type="button" aria-label="${esc(COPY.next)}"${N < 2 ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
          </div>
          <button class="k-pill s13-pill" type="button" tabindex="-1">${esc(COPY.pill)}</button>
          <p class="s13-live" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">Foto 1 de ${N}: ${esc(deck[0].t)}</p>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const $ = (s) => el.querySelector(s);
      const deck = $('.s13-deck'), bgA = $('.s13-bg--a'), bgB = $('.s13-bg--b');
      const star = $('.s13-star'), pa = $('.s13-star .pa'), pb = $('.s13-star .pb');
      const btnPrev = $('.s13-prev'), btnNext = $('.s13-next'), now = $('.s13-now'), hint = $('.s13-hint');
      const pill = $('.s13-pill'), live = $('.s13-live');
      const els = Array.from(el.querySelectorAll('.dk-card'));
      const shades = els.map((c) => c.querySelector('.dk-shade'));
      const R = ctx.reduced;
      const items = deckOf(ctx.d), N = items.length;

      let c = 0;                         // current photo
      let mode = 'idle';                 // idle | peek | drag
      let dragEx = 0;                    // top print offset while dragging / peeking (cu)
      let press = 0, pressT = 0, pressV = 0;
      let touched = false, awake = true;
      const col = { p: 0, v: 0, t: 0 }, rot = { p: 0, v: 0, t: 0 };
      const S = els.map((e, k) => {
        const q = slot(k);
        return { k, x: q.x, y: q.y, r: q.r, s: q.s, o: q.o, sh: q.sh, z: q.z, vx: 0, vy: 0, vr: 0, vs: 0, vo: 0, vsh: 0, w: W_DECK, fling: null, last: '' };
      });
      const cuPx = () => (els[0].offsetWidth / 79) || 3.9;
      const W = () => el.clientWidth || 390;

      /* ---- targets ---- */
      function poseTop(ex) {             // the print under the finger (or peeking)
        const a = Math.abs(ex);
        return { x: ex, y: -a * 0.0485, r: ex * 0.19, s: 1 - 0.025 * press + a * 0.00031, o: 1, sh: 0 };
      }
      function progress() { return mode === 'idle' ? 0 : -dragEx / SPAN; }
      function target(k) {
        if (mode !== 'idle' && k === c) return poseTop(dragEx);
        return slot(k - (c + progress()));
      }

      /* ---- springs ---- */
      function spring(o, key, vkey, T, w, h) {
        const v = o[vkey] + (-2 * w * o[vkey] - w * w * (o[key] - T)) * h;
        o[vkey] = v; o[key] += v * h;
      }
      const PROPS = [['x', 'vx'], ['y', 'vy'], ['r', 'vr'], ['s', 'vs'], ['o', 'vo'], ['sh', 'vsh']];
      const quadOut = (u) => 1 - (1 - u) * (1 - u);

      function step(dtMs) {
        const dt = Math.min(dtMs, 48) / 1000;
        const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
        const q = progress();
        if (mode === 'peek') {
          const u = ctx.t - PEEK.at;
          if (u >= PEEK.out + PEEK.hold + PEEK.back) { mode = 'idle'; dragEx = 0; }
          else if (u < PEEK.out) dragEx = PEEK.x * Math.sin((u / PEEK.out) * Math.PI / 2);
          else if (u < PEEK.out + PEEK.hold) dragEx = PEEK.x;
          else dragEx = PEEK.x * (1 - (1 - Math.cos(((u - PEEK.out - PEEK.hold) / PEEK.back) * Math.PI)) / 2);
        }
        for (let i = 0; i < n; i++) {     // press feedback: the held print sinks to .975
          pressV += (-2 * W_TOP * pressV - W_TOP * W_TOP * (press - pressT)) * h; press += pressV * h;
        }
        for (const s of S) {
          const T = target(s.k);
          if (s.fling) {
            const F = s.fling, u = (ctx.t - F.t0) / F.dur;
            if (u < 1) {
              const e = quadOut(Math.max(0, u));
              s.x = F.fx + (F.px - F.fx) * e; s.y = F.fy + (F.py - F.fy) * e; s.r = F.fr + (F.pr - F.fr) * e; s.s = F.fs + (F.ps - F.fs) * e;
              s.vx = s.vy = s.vr = s.vs = 0; s.z = 101;
              for (let i = 0; i < n; i++) { spring(s, 'o', 'vo', T.o, W_DECK, h); spring(s, 'sh', 'vsh', T.sh, W_DECK, h); }
              continue;
            }
            s.fling = null;
          }
          if (mode !== 'idle' && s.k === c) {
            for (const [p] of PROPS) s[p] = T[p];
            s.vx = s.vy = s.vr = s.vs = s.vo = s.vsh = 0; s.z = 101;
            continue;
          }
          const w = mode === 'drag' ? W_FOLLOW : s.w;
          for (let i = 0; i < n; i++) for (const [p, v] of PROPS) spring(s, p, v, T[p], w, h);
          s.z = T.z;
        }
        // colour + star follow the deck
        if (mode === 'idle') {
          for (let i = 0; i < n; i++) { spring(col, 'p', 'v', c, W_COLOR, h); spring(rot, 'p', 'v', c, W_COLOR, h); }
        } else { col.p = c + q; col.v = 0; rot.p = c + q / 2; rot.v = 0; }
      }

      let lastA = -1, lastB = -1, lastPa = -1, lastPb = -1;
      function render() {
        for (const s of S) {
          const str = tf(s.x, s.y, s.r, s.s) + '|' + s.z + '|' + s.o.toFixed(3) + '|' + s.sh.toFixed(3);
          if (str === s.last) continue;
          s.last = str;
          const e = els[s.k];
          e.style.transform = tf(s.x, s.y, s.r, s.s);
          e.style.zIndex = String(s.z);
          e.style.opacity = Math.max(0, Math.min(1, s.o)).toFixed(3);
          shades[s.k].style.opacity = Math.max(0, s.sh).toFixed(3);
        }
        const P = Math.max(0, Math.min(N - 1, col.p)), i0 = Math.max(0, Math.min(N - 2, Math.floor(P))), f = N > 1 ? Math.max(0, Math.min(1, P - i0)) : 0;
        if (i0 !== lastA) { bgA.style.background = SCHEMES[i0 % 6][0]; lastA = i0; }
        if (i0 + 1 !== lastB) { bgB.style.background = SCHEMES[(i0 + 1) % 6][0]; lastB = i0 + 1; }
        bgB.style.opacity = f.toFixed(4);
        const Q = Math.max(-0.5, Math.min(N - 0.5, rot.p)), j0 = Math.max(0, Math.min(N - 2, Math.floor(Q))), g = Math.max(0, Math.min(1, Q - j0));
        if (j0 !== lastPa) { pa.style.fill = SCHEMES[j0 % 6][1]; lastPa = j0; }
        if (j0 + 1 !== lastPb) { pb.style.fill = SCHEMES[(j0 + 1) % 6][1]; lastPb = j0 + 1; }
        pb.style.opacity = g.toFixed(4);
        star.style.transform = `rotate(${(Q * STAR_STEP).toFixed(3)}deg)`;
      }
      function settled() {
        if (mode !== 'idle' || Math.abs(press - pressT) > 1e-3 || Math.abs(col.p - c) > 1e-4 || Math.abs(rot.p - c) > 1e-4) return false;
        for (const s of S) {
          if (s.fling) return false;
          const T = slot(s.k - c);
          if (Math.abs(s.x - T.x) > 1e-3 || Math.abs(s.s - T.s) > 1e-5 || Math.abs(s.o - T.o) > 1e-3 || Math.abs(s.vx) > 1e-3) return false;
        }
        return true;
      }
      function wake() { awake = true; }
      ctx.frame((dt) => {
        if (!awake) return;
        step(dt); render();
        if (settled()) {               // snap to the exact rest pose and sleep until the next input
          col.p = rot.p = c;
          for (const s of S) Object.assign(s, slot(s.k - c), { vx: 0, vy: 0, vr: 0, vs: 0, vo: 0, vsh: 0 });
          render(); awake = false;
        }
      });

      /* ---- ui state ---- */
      function interacted() {
        if (touched) return;
        touched = true; hint.classList.add('is-gone');
      }
      function syncUi() {
        btnPrev.disabled = c === 0;
        btnNext.disabled = c === N - 1;
        if (c === N - 1 && !el.classList.contains('is-done')) { el.classList.add('is-done'); pill.tabIndex = 0; }
        live.textContent = `Foto ${c + 1} de ${N}: ${items[c].t}`;
      }
      function go(dir) {
        const nc = c + dir;
        if (nc < 0 || nc >= N) { release(); return; }
        interacted();
        const L = S[c], P0 = dir > 0 ? FLING.next : FLING.prev;
        const beyond = Math.sign(L.x) === Math.sign(P0.x) && Math.abs(L.x) > Math.abs(P0.x);
        const px = beyond ? L.x : P0.x;
        const dur = Math.max(45, FLING.dur * Math.abs(px - L.x) / Math.abs(P0.x));
        if (!R) L.fling = { t0: ctx.t, dur, fx: L.x, fy: L.y, fr: L.r, fs: L.s, px, py: P0.y, pr: beyond ? L.r : P0.r, ps: P0.s };
        c = nc; mode = 'idle'; dragEx = 0; pressT = 0;
        S.forEach((s) => { s.w = s.k === c ? W_TOP : W_DECK; });
        if (R) { S.forEach((s) => Object.assign(s, slot(s.k - c))); col.p = rot.p = c; }
        syncUi();
        const label = pad(c + 1);
        ctx.later(() => LCKit.swap(now, label, { dur: 400, dir: 'up', ctx }), R ? 0 : 100);
        ctx.sfx('photo', { gain: 0.85 });
        wake();
      }
      function release() {                 // back to rest without changing photo
        mode = 'idle'; dragEx = 0; pressT = 0;
        S.forEach((s) => { s.w = W_DECK; });
        wake();
      }

      btnNext.addEventListener('click', () => { if (!ctx.paused) go(1); });
      btnPrev.addEventListener('click', () => { if (!ctx.paused) go(-1); });
      pill.addEventListener('click', () => { if (el.classList.contains('is-done')) ctx.done(); });

      /* ---- drag ---- */
      let g = null;
      deck.addEventListener('pointerdown', (e) => {
        if (ctx.paused || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const u = cuPx();
        const top = S[c];
        const ex0 = mode === 'peek' ? dragEx : (top.fling ? 0 : top.x);
        g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ex0px: ex0 * u, u, moved: false, hist: [[performance.now(), e.clientX]] };
        top.fling = null;
        mode = 'drag'; dragEx = ex0; pressT = 1;
        try { deck.setPointerCapture(e.pointerId); } catch (_) { /* no capture */ }
        deck.classList.add('is-grab');
        wake();
      });
      function rubber(dxPx) {
        const w = W(), knee = 0.41 * w;
        const ok = (dxPx < 0 && c < N - 1) || (dxPx > 0 && c > 0);
        if (!ok) return dxPx * 0.36;
        const a = Math.abs(dxPx);
        return a <= knee ? dxPx : Math.sign(dxPx) * (knee + (a - knee) * 0.78);
      }
      deck.addEventListener('pointermove', (e) => {
        if (!g || e.pointerId !== g.id) return;
        const dx = e.clientX - g.x0;
        if (!g.moved && Math.abs(dx) > 4) { g.moved = true; interacted(); }
        dragEx = rubber(g.ex0px + dx) / g.u;
        g.hist.push([performance.now(), e.clientX]); if (g.hist.length > 6) g.hist.shift();
        wake();
      });
      function end(e) {
        if (!g || (e && e.pointerId !== g.id)) return;
        const exPx = dragEx * g.u, w = W();
        const h = g.hist, a = h[0], b = h[h.length - 1];
        const v = b[0] - a[0] > 0 ? (b[1] - a[1]) / (b[0] - a[0]) : 0;          // px / ms
        deck.classList.remove('is-grab');
        g = null;
        const dir = exPx < 0 ? 1 : -1;
        const allowed = dir > 0 ? c < N - 1 : c > 0;
        const far = Math.abs(exPx) >= 0.12 * w, flick = Math.abs(v) > 0.45 && Math.abs(exPx) > 0.05 * w && Math.sign(v) === Math.sign(exPx);
        if (allowed && (far || flick)) go(dir); else release();
      }
      deck.addEventListener('pointerup', end);
      deck.addEventListener('pointercancel', end);
      deck.addEventListener('lostpointercapture', end);

      /* ---- the peek hint ---- */
      if (!R && N > 1) ctx.later(() => { if (!touched && mode === 'idle' && c === 0) { mode = 'peek'; wake(); } }, PEEK.at);
      syncUi();
      render();
    },
  });
})();
