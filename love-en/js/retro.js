(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const retro = $('#retro'); if (!retro) return;
  const { START, nf } = window.LC;
  const stage = $('#rStage'), slides = $$('.s', retro), barsEl = $('#rBars');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DAYS = Math.floor((Date.now() - START) / 864e5);
  const DATA = { days: DAYS, weekends: Math.floor(DAYS / 7), moons: Math.floor(DAYS / 29.53), seasons: Math.floor(DAYS / 91.31), years: Math.floor(DAYS / 365.25), km: DAYS * 2573000 };
  const DARK_TONE = new Set([2, 3, 4, 8, 9, 12, 14, 15]); // slides claros (e o rosa vivo da trilha, e o topo claro do final) → interface escura
  const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const ease = k => 1 - Math.pow(1 - k, 3);

  /* textos repetidos */
  $$('[data-marq]', retro).forEach(el => { const t = el.dataset.marq.repeat(5); el.innerHTML = `<span>${t}</span><span>${t}</span>`; });
  $$('[data-n]', retro).forEach(el => { el.textContent = nf(DATA[el.dataset.n]); });
  $('.s11__bg').innerHTML = Array.from({ length: 12 }, (_, i) => `<span>${(i % 2 ? 'PRAIA · CINEMA · SUSHI · ' : 'SOFÁ · SHOW · PIZZA · ').repeat(6)}</span>`).join('');

  /* calendário de março/2023 (começa numa quarta) */
  const cal = $('[data-cal]');
  cal.innerHTML = 'DSTQQSS'.split('').map((d, i) => `<i class="${i ? '' : 'sun'}">${d}</i>`).join('') + '<span></span>'.repeat(3) +
    Array.from({ length: 31 }, (_, i) => { const n = i + 1, sun = (i + 3) % 7 === 0; return n === 14 ? `<span class="day">14<svg viewBox="0 0 60 60"><path pathLength="1" d="M33 7C17 5 6 16 7 31s12 24 26 23 22-12 21-26S42 6 26 9"/></svg></span>` : `<span class="${sun ? 'sun' : ''}">${n}</span>`; }).join('');

  /* rastros de estrelas */
  const trails = $('.s8__trails'); let tr = '';
  for (let i = 0; i < 54; i++) { const r = 6 + i * 1.72 + Math.random(), c = 2 * Math.PI * r, a = c * (.08 + Math.random() * .3); tr += `<circle r="${r.toFixed(1)}" stroke-width="${(.25 + Math.random() * .7).toFixed(2)}" stroke-opacity="${(.25 + Math.random() * .75).toFixed(2)}" stroke-dasharray="${a.toFixed(1)} ${(c * (.1 + Math.random() * .5)).toFixed(1)}" stroke-dashoffset="${(Math.random() * c).toFixed(1)}"${Math.random() < .12 ? ' stroke="#F5C04E"' : ''}/>`; }
  trails.innerHTML = tr + '<circle r="1.4" fill="#fff" stroke="none"/>';
  $('.orbit__stars').innerHTML = Array.from({ length: 70 }, () => `<circle cx="${(Math.random() * 300).toFixed(0)}" cy="${(Math.random() * 300).toFixed(0)}" r="${(Math.random() * .9 + .2).toFixed(2)}" fill="#fff" opacity="${(Math.random() * .8 + .2).toFixed(2)}"/>`).join('');

  /* ---------- VFX ---------- */
  // grão de filme gerado uma vez
  try {
    const n = document.createElement('canvas'); n.width = n.height = 180;
    const g = n.getContext('2d'), im = g.createImageData(180, 180);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); retro.style.setProperty('--noise', `url(${n.toDataURL()})`); // no diálogo inteiro: o fundo do modo cartão usa o mesmo grão
  } catch (e) { /* sem canvas */ }
  // luz de fundo viva em cada tela
  slides.forEach(s => { const m = document.createElement('i'); m.className = 's__mesh'; m.setAttribute('aria-hidden', 'true'); s.prepend(m); });
  // títulos: cada palavra entra por baixo de uma máscara
  $$('.h', retro).forEach(h => {
    let wi = 0; const out = document.createDocumentFragment();
    const word = (node) => { const w = document.createElement('span'), inner = document.createElement('span'); w.className = 'w'; inner.style.setProperty('--wi', wi++); inner.append(node); w.append(inner); return w; };
    [...h.childNodes].forEach(node => {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(part => { if (!part) return; out.append(/^\s+$/.test(part) ? document.createTextNode(' ') : word(document.createTextNode(part))); });
      } else if (node.nodeName === 'BR') out.append(node);
      else out.append(word(node));
    });
    h.textContent = ''; h.append(out);
  });
  $$('.splash__word span', retro).forEach((l, i) => l.style.setProperty('--i', i));
  const sweep = $('.retro__sweep', retro), splash = $('#splash');
  const tint = (s) => {
    const cs = getComputedStyle(s), acc = cs.getPropertyValue('--acc').trim();
    if (acc) return acc;
    if (!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) return cs.backgroundColor;
    const m = cs.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i); return m ? m[0] : '#E11D48';
  };
  const runSweep = (s, back) => {
    if (reduce || !sweep) return;
    sweep.style.setProperty('--sw', tint(s));
    sweep.classList.remove('is-run'); sweep.classList.toggle('is-back', back); void sweep.offsetWidth; sweep.classList.add('is-run');
  };

  /* ---------- motor ---------- */
  slides.forEach(() => barsEl.appendChild(document.createElement('i')));
  const bars = $$('i', barsEl);
  let cur = -1, t0 = 0, acc = 0, raf = 0, paused = false, open = false, cleanup = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); cleanup.push(() => clearTimeout(id)); return id; };
  const every = (fn, ms) => { const id = setInterval(() => { if (!paused) fn(); }, ms); cleanup.push(() => clearInterval(id)); return id; };
  const countUp = (el, to, dur = 1600) => {
    const s = performance.now(); let id;
    const step = (t) => { const k = Math.min(1, (t - s) / dur); el.textContent = nf(Math.round(to * ease(k))); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); cleanup.push(() => cancelAnimationFrame(id));
  };

  const show = (i, back = false, cut = false) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    cleanup.forEach(f => f()); cleanup = [];
    const prev = slides[cur], s = slides[i]; cur = i; acc = 0; t0 = performance.now();
    // sem tela anterior por baixo (primeira tela, ou a mesma tela de novo) a cortina abriria sobre o preto: entra direto
    if (!prev || prev === s) cut = true;
    slides.forEach(x => { if (x === prev && prev !== s) x.classList.remove('is-back', 'is-cut'); else x.classList.remove('is-on', 'is-prev', 'is-back', 'is-cut'); });
    // a tela que sai continua montada (is-on) até o fim da troca, para não piscar
    if (prev && prev !== s) { prev.classList.add('is-prev'); later(() => prev.classList.remove('is-prev', 'is-on'), 660); runSweep(s, back); }
    void s.offsetWidth; s.classList.toggle('is-back', back); s.classList.toggle('is-cut', cut); s.classList.add('is-on');
    retro.style.setProperty('--tint', tint(s));
    const tone = DARK_TONE.has(i) ? 'dark' : 'light';
    if (prev && prev !== s && !reduce) later(() => { stage.dataset.tone = tone; }, 300); else stage.dataset.tone = tone;
    if (s.hasAttribute('data-hold')) stage.dataset.hold = ''; else delete stage.dataset.hold;
    bars.forEach((b, n) => b.style.setProperty('--k', n < i ? 1 : 0));
    if (s.hasAttribute('data-hold')) bars[i].style.setProperty('--k', 1);
    $$('[data-count]', s).forEach(el => countUp(el, DATA[el.dataset.count], el.dataset.count === 'km' ? 5000 : 1700));
    const h = hooks[s.dataset.hook]; h && h(s);
    retro.classList.toggle('is-first', i === 0); delete stage.dataset.holding;
    setPaused(false); syncLand();
  };
  const next = () => { if (skipSplash()) return; if (cur < slides.length - 1) show(cur + 1); else close(); };
  const prevS = () => { if (skipSplash()) return; show(cur - 1, true); };
  const loop = (t) => {
    if (open && !paused && cur >= 0) {
      const s = slides[cur];
      if (!s.hasAttribute('data-hold')) {
        const k = Math.min(1, (acc + t - t0) / +s.dataset.d);
        bars[cur].style.setProperty('--k', k);
        if (k >= 1) next();
      }
    }
    raf = requestAnimationFrame(loop);
  };
  const setPaused = (on) => {
    if (on === paused) return;
    if (on) acc += performance.now() - t0; else t0 = performance.now();
    paused = on; retro.classList.toggle('is-paused', on);
    $('#rPause').setAttribute('aria-label', on ? 'Continuar' : 'Pausar');
    const orb = $('.orbit'); try { on ? orb.pauseAnimations() : orb.unpauseAnimations(); } catch (e) { /* sem SMIL */ }
  };
  // foco: fica no próprio diálogo (nenhum anel preso no "Fechar") e a página de trás fica inerte enquanto a história está aberta
  retro.tabIndex = -1;
  // celular deitado: o aviso "Gire o celular" cobre o palco (CSS) e a história espera em pausa; ao voltar para a vertical ela continua sozinha
  const land = matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
  let landPaused = false;
  const syncLand = () => {
    if (!open) return;
    if (land.matches && !paused) { landPaused = true; setPaused(true); }
    else if (!land.matches && landPaused) { landPaused = false; setPaused(false); }
  };
  if (land.addEventListener) land.addEventListener('change', syncLand); else if (land.addListener) land.addListener(syncLand);
  let lastFocus = null, inerted = [];
  const setInert = (on) => {
    if (on) inerted = [...document.body.children].filter(el => el !== retro && !el.inert && !el.hasAttribute('aria-live') && !/^(script|style|svg)$/i.test(el.tagName));
    inerted.forEach(el => { el.inert = on; });
    if (!on) inerted = [];
  };
  const focusables = () => $$('button, a[href], [tabindex]:not([tabindex="-1"])', retro).filter(el => !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const openRetro = () => {
    if (open) return; open = true; lastFocus = document.activeElement;
    retro.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => retro.classList.add('is-open'));
    if (!MusicBox.playing) MusicBox.play();
    retro.classList.remove('is-muted'); resetWord();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    if (reduce || !splash) show(0); else playSplash();
    setInert(true); retro.focus({ preventScroll: true });
  };
  // abertura da marca: o coração vira a janela para a primeira tela
  let splashT = [];
  const endSplash = () => { splashT.forEach(clearTimeout); splashT = []; splash.hidden = true; splash.classList.remove('is-play', 'is-out', 'is-skip'); };
  const playSplash = () => {
    endSplash(); splash.hidden = false; void splash.offsetWidth; splash.classList.add('is-play');
    splashT.push(setTimeout(() => { splash.classList.add('is-out'); show(0, false, true); }, 2500));
    splashT.push(setTimeout(endSplash, 3500));
  };
  // pular a abertura: a primeira tela já entra inteira por baixo e o coração abre rápido por cima (nunca um quadro preto)
  const skipSplash = () => {
    if (!splash || splash.hidden) return false;
    // a janela já está abrindo sozinha sobre a primeira tela: o toque é absorvido, senão pularia essa tela antes de ela ser vista
    // (depois de um pulo explícito, um segundo toque avança normalmente)
    if (splash.classList.contains('is-out')) return !splash.classList.contains('is-skip');
    splashT.forEach(clearTimeout); splashT = [];
    show(0, false, true);
    splash.classList.add('is-out', 'is-skip');
    splashT.push(setTimeout(endSplash, 520));
    return true;
  };
  const close = () => {
    if (!open) return; open = false; landPaused = false; delete stage.dataset.holding;
    cleanup.forEach(f => f()); cleanup = [];
    retro.classList.remove('is-open'); cancelAnimationFrame(raf); if (splash) endSplash();
    if (!window.LC.stack.length) document.body.style.overflow = '';
    setTimeout(() => { retro.hidden = true; slides.forEach(x => x.classList.remove('is-on', 'is-prev')); cur = -1; }, 360);
    setInert(false);
    lastFocus && lastFocus.focus({ preventScroll: true });
  };
  $$('[data-open-retro]').forEach(b => b.addEventListener('click', openRetro));
  $('#rClose').addEventListener('click', close);
  $$('[data-r-close]', retro).forEach(b => b.addEventListener('click', close));
  $('#rPause').addEventListener('click', () => setPaused(!paused));
  $('#rMute').addEventListener('click', () => { const m = retro.classList.toggle('is-muted'); m ? MusicBox.pause() : MusicBox.play(); $('#rMute').setAttribute('aria-label', m ? 'Ligar o som' : 'Desligar o som'); });
  $$('[data-r-next]', retro).forEach(b => b.addEventListener('click', next));
  $$('[data-r-prev]', retro).forEach(b => b.addEventListener('click', prevS));
  $$('[data-r-again]', retro).forEach(b => b.addEventListener('click', () => { resetWord(); show(0); }));
  // segurar para pausar
  let holdT = 0, held = false;
  $$('.retro__tap').forEach(z => {
    z.addEventListener('pointerdown', () => { held = false; holdT = setTimeout(() => { held = true; setPaused(true); stage.dataset.holding = ''; }, 240); });
    const up = () => { clearTimeout(holdT); delete stage.dataset.holding; if (held) setPaused(false); };
    z.addEventListener('pointerup', up); z.addEventListener('pointerleave', up); z.addEventListener('pointercancel', up);
    z.addEventListener('click', e => { if (held) { e.stopImmediatePropagation(); held = false; } }, true);
    z.addEventListener('contextmenu', e => e.preventDefault());
  });
  let sx = null, sy = null;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => { if (sy === null) return; const dy = e.changedTouches[0].clientY - sy, dx = e.changedTouches[0].clientX - sx; if (dy > 110 && Math.abs(dx) < 70) close(); sy = null; });
  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') return close();
    if (e.key === 'Tab') {
      // Tab dá a volta dentro da história: do último controle para o primeiro, e vice-versa
      const f = focusables(), at = f.indexOf(document.activeElement);
      if (!f.length) e.preventDefault();
      else if (e.shiftKey ? at <= 0 : at === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus({ preventScroll: true }); }
      return;
    }
    if (e.key === 'ArrowRight') return next();
    if (e.key === 'ArrowLeft') return prevS();
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); return setPaused(!paused); }
    if (cur >= 0 && slides[cur].dataset.hook === 'word') {
      // Enter envia a palavra digitada e só isso: não aciona o botão que está com o foco, nem o "Continuar" que recebe o foco quando a palavra é a certa
      if (e.key === 'Enter' && !wdone && guess && !(e.target.closest && e.target.closest('.s10__skip'))) e.preventDefault();
      wordKey(e.key);
    }
  });
  document.addEventListener('visibilitychange', () => { if (open && document.hidden) setPaused(true); });

  /* ---------- slides com lógica ---------- */
  const hooks = {};

  // 2 · um ponto por dia, em forma de coração
  hooks.dots = (s) => {
    const cv = $('canvas', s), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const inside = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; };
    const size = Math.min(W, H * 1.12), pts = [];
    let step = size / 30;
    for (let tries = 0; tries < 40; tries++) {
      pts.length = 0;
      for (let py = 0; py * step < size / 1.12; py++) for (let px = 0; px * step < size; px++) {
        const x = (px * step / size - .5) * 2.7, y = -((py * step / (size / 1.12)) - .5) * 2.5 + .12;
        if (inside(x, y)) pts.push([px * step, py * step]);
      }
      if (Math.abs(pts.length - DAYS) / DAYS < .03) break;
      step *= Math.sqrt(pts.length / DAYS);
    }
    const ox = (W - size) / 2 + step / 2, oy = (H - size / 1.12) / 2 + step / 2, r = Math.max(1.1, step * .3);
    const start = performance.now(), dur = 3400; let id;
    const draw = (t) => {
      const k = reduce ? 1 : Math.min(1, (t - start) / dur), n = Math.floor(pts.length * ease(k));
      g.clearRect(0, 0, W, H);
      for (let i = 0; i < pts.length; i++) {
        g.beginPath(); g.arc(ox + pts[i][0], oy + pts[i][1], i < n ? r : r * .55, 0, 6.3);
        g.fillStyle = i === 0 ? '#D6FF3D' : i < n ? '#FFFFFF' : 'rgba(255,255,255,.2)'; g.fill();
      }
      if (n > 0) { const p = pts[Math.min(n, pts.length) - 1], pulse = 1.6 + Math.sin(t / 220) * .7; g.beginPath(); g.arc(ox + p[0], oy + p[1], r * pulse * 1.6, 0, 6.3); g.fillStyle = 'rgba(214,255,61,.9)'; g.fill(); }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw); cleanup.push(() => cancelAnimationFrame(id));
  };

  // 6 · baralho de fotos
  hooks.deck = (s) => {
    const cards = $$('.deck figure', s), lbl = $('[data-deck-n]', s); let top = 0;
    const lay = () => cards.forEach((c, i) => { const p = (i - top + cards.length) % cards.length; c.style.setProperty('--p', p); c.style.setProperty('--r', p === 0 ? -2 : [3, -4, 5, -3, 4][p % 5]); c.classList.remove('is-out'); });
    lay(); lbl.textContent = '01';
    every(() => {
      const c = cards[top]; c.classList.add('is-out');
      later(() => { top = (top + 1) % cards.length; lay(); lbl.textContent = String(top + 1).padStart(2, '0'); }, 520);
    }, 1600);
  };

  // 7 · envelopes
  const SECRETS = [['Eu adoro quando você…', 'canta errado todas as músicas no carro. E com toda a confiança do mundo.'], ['Uma coisa muito nossa…', 'pedir pizza, escolher um filme por 40 minutos e dormir nos primeiros 10.'], ['Eu nunca esqueço…', 'do seu sorriso quando eu disse que topava aquele café.']];
  hooks.env = (s) => {
    const env = $('.env', s), nextB = $('[data-sec-next]', s), hint = $('[data-sec-hint]', s); let i = 0;
    // frente (contador + frase do envelope) e carta são trocadas em momentos diferentes: a carta só muda de texto escondida dentro do envelope
    const face = () => { $('[data-sec-n]', s).textContent = i + 1; $('[data-sec-front]', s).textContent = SECRETS[i][0]; };
    const letter = () => { $('[data-sec-q]', s).textContent = SECRETS[i][0]; $('[data-sec-a]', s).textContent = SECRETS[i][1]; };
    env.classList.remove('is-open'); face(); letter(); nextB.hidden = true; hint.hidden = false;
    $('[data-sec-open]', s).onclick = () => { env.classList.add('is-open'); hint.hidden = true; try { MusicBox.chime(); } catch (e) { /* sem áudio */ } later(() => { nextB.hidden = false; $('span', nextB).textContent = i < SECRETS.length - 1 ? 'Próximo' : 'Continuar'; }, 900); };
    // próximo segredo: a carta desce, a aba fecha (CSS) e só então o texto da carta é trocado
    nextB.onclick = () => { if (i < SECRETS.length - 1) { i++; face(); env.classList.remove('is-open'); nextB.hidden = true; later(() => { letter(); if (!env.classList.contains('is-open')) hint.hidden = false; }, 900); } else next(); };
  };

  // 8 · voltando no tempo
  hooks.sky = (s) => {
    const lbl = $('[data-sky-lbl]', s), dt = $('[data-sky-date]', s), now = Date.now(), span = now - START;
    const fmt = (ms) => { const d = new Date(ms); return `${String(d.getDate()).padStart(2, '0')} ${MES[d.getMonth()]} ${d.getFullYear()}`; };
    dt.textContent = fmt(now); dt.classList.remove('is-day'); lbl.textContent = 'Hoje';
    const st = performance.now() + 700; let id, el = 0, last = performance.now();
    const step = (t) => {
      if (!paused) el += t - last; last = t;
      const k = Math.max(0, Math.min(1, (el - 700) / 4300)), e2 = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      if (k > 0) lbl.textContent = k < 1 ? 'Voltando no tempo' : 'Naquela noite';
      dt.textContent = fmt(now - span * e2);
      if (k >= 1) { dt.classList.add('is-day'); return; }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step); cleanup.push(() => cancelAnimationFrame(id));
  };

  // 10 · palavra secreta
  const WORD = 'SORRISO', ROWS = 5, wg = $('[data-wg]'), kb = $('[data-kb]'), wmsg = $('[data-wg-msg]');
  let row = 0, guess = '', wdone = false, kbT = [];
  wg.innerHTML = Array.from({ length: ROWS }, () => `<div>${'<span></span>'.repeat(WORD.length)}</div>`).join('');
  kb.innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', '⌫ZXCVBNM↵'].map(r => `<div>${r.split('').map(c => `<button data-key="${c}"${'⌫↵'.includes(c) ? ' class="w"' : ''} aria-label="${c === '⌫' ? 'Apagar' : c === '↵' ? 'Enviar' : c}">${c === '↵' ? 'OK' : c}</button>`).join('')}</div>`).join('');
  const paint = () => { const cs = wg.children[row].children; for (let i = 0; i < WORD.length; i++) { cs[i].textContent = guess[i] || ''; cs[i].classList.toggle('f', !!guess[i]); } };
  const submit = () => {
    if (guess.length < WORD.length) { const r = wg.children[row]; r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); wmsg.textContent = 'Faltam letras'; return; }
    const res = Array(WORD.length).fill('no'), left = {};
    for (let i = 0; i < WORD.length; i++) { if (guess[i] === WORD[i]) res[i] = 'ok'; else left[WORD[i]] = (left[WORD[i]] || 0) + 1; }
    for (let i = 0; i < WORD.length; i++) if (res[i] !== 'ok' && left[guess[i]]) { res[i] = 'has'; left[guess[i]]--; }
    const cs = wg.children[row].children, g2 = guess;
    res.forEach((r, i) => { cs[i].style.setProperty('--i', i); cs[i].classList.add('r', r); });
    kbT.push(setTimeout(() => res.forEach((r, i) => { const b = $(`[data-key="${g2[i]}"]`, kb); if (b.classList.contains('ok')) return; b.classList.remove('has', 'no'); b.classList.add(r); }), 900));
    if (guess === WORD) { wdone = true; wmsg.textContent = 'Acertou! É o seu sorriso. Sempre foi.'; $('[data-wg-skip]').textContent = 'Continuar'; try { MusicBox.chime(); } catch (e) { /* sem áudio */ } }
    else if (++row >= ROWS) { wdone = true; wmsg.textContent = 'Era SORRISO. O seu, claro.'; $('[data-wg-skip]').textContent = 'Continuar'; }
    else wmsg.textContent = '';
    guess = '';
    // fim de jogo pelo teclado: o foco vai para "Continuar", assim um novo Enter segue em frente em vez de acionar o Fechar
    if (wdone) { const a = document.activeElement; if (!a || a === document.body || a === retro || a.closest('.retro__top')) $('.s10__skip').focus({ preventScroll: true }); }
  };
  function wordKey(k) {
    if (wdone) return; k = k.toUpperCase();
    if (k === 'ENTER' || k === '↵') submit();
    else if (k === 'BACKSPACE' || k === '⌫') { guess = guess.slice(0, -1); paint(); }
    else if (/^[A-Z]$/.test(k) && guess.length < WORD.length) { guess += k; paint(); wmsg.textContent = ''; }
  }
  kb.addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) wordKey(b.dataset.key); });
  // a história recomeçou (abrir de novo / "Assistir de novo"): o jogo volta ao início, como o envelope e o baralho
  const resetWord = () => {
    kbT.forEach(clearTimeout); kbT = []; row = 0; guess = ''; wdone = false;
    $$('div', wg).forEach(r => r.classList.remove('shake'));
    $$('span', wg).forEach(c => { c.textContent = ''; c.className = ''; c.style.removeProperty('--i'); });
    $$('button', kb).forEach(b => b.classList.remove('ok', 'has', 'no'));
    wmsg.textContent = ''; $('[data-wg-skip]').textContent = 'Pular';
  };
  hooks.word = () => {};

  // 11 · roda
  const OPTS = ['PRAIA', 'CINEMA', 'SUSHI', 'SOFÁ', 'SHOW', 'PIZZA'], COL = [['#E11D48', '#FFF3E4'], ['#FFF3E4', '#7A0F2E'], ['#7A0F2E', '#FFF3E4'], ['#FF8FB1', '#7A0F2E'], ['#E11D48', '#FFF3E4'], ['#FFF3E4', '#7A0F2E']];
  const wsvg = $('.wheel__svg'), A = 360 / OPTS.length, rad = d => (d - 90) * Math.PI / 180;
  wsvg.innerHTML = OPTS.map((o, i) => { const a0 = i * A, a1 = a0 + A, x0 = 100 * Math.cos(rad(a0)), y0 = 100 * Math.sin(rad(a0)), x1 = 100 * Math.cos(rad(a1)), y1 = 100 * Math.sin(rad(a1)); return `<path d="M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A100 100 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z" fill="${COL[i][0]}" stroke="#17090D" stroke-width=".8"/><text text-anchor="middle" fill="${COL[i][1]}">${o}</text>`; }).join('') + Array.from({ length: 12 }, (_, i) => `<circle cx="${(95 * Math.cos(rad(i * 30))).toFixed(1)}" cy="${(95 * Math.sin(rad(i * 30))).toFixed(1)}" r="1.6" fill="#F5C04E"/>`).join('');
  // rótulos sempre legíveis: quem está na metade esquerda (para o ângulo em que a roda vai parar) é escrito de fora para dentro, nunca de cabeça para baixo
  const wlab = $$('text', wsvg);
  const orient = (r) => wlab.forEach((t, i) => { const m = i * A + A / 2, f = (((m + r) % 360) + 360) % 360; t.setAttribute('transform', f > 180.5 ? `rotate(${m + 90}) translate(-62 3.6)` : `rotate(${m - 90}) translate(62 3.6)`); });
  orient(0);
  let rot = 0, spinning = false;
  const spin = () => {
    if (spinning) return; spinning = true;
    const idx = Math.floor(Math.random() * OPTS.length), wheel = $('.wheel'), res = $('[data-wheel-res]');
    rot = Math.ceil(rot / 360) * 360 + 360 * 5 + (360 - (idx * A + A / 2));
    wsvg.style.setProperty('--rot', rot + 'deg'); wheel.classList.remove('is-spin'); void wheel.offsetWidth; wheel.classList.add('is-spin');
    res.textContent = 'Girando…';
    // a troca acontece no trecho mais rápido do giro, quando as letras são só um borrão
    setTimeout(() => orient(rot), reduce ? 0 : 240);
    setTimeout(() => { spinning = false; res.innerHTML = `hoje é dia de<b>${OPTS[idx]}</b>`; try { MusicBox.chime(); } catch (e) { /* sem áudio */ } }, reduce ? 50 : 4700);
  };
  $('[data-spin]').addEventListener('click', spin); wsvg.addEventListener('click', spin);
  hooks.wheel = () => { if (!spinning) $('[data-wheel-res]').textContent = 'Toque na roda para girar'; };

  // 13 · batidas
  hooks.beats = (s) => {
    const live = $('[data-beats]', s), big = $('[data-beats-m]', s);
    const upd = () => { const b = Math.floor((Date.now() - START) / 6e4 * 72); live.textContent = nf(b); big.textContent = (b / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }); };
    upd(); every(upd, 833);
  };

  // 15 · painel de partidas
  const BOARD = ['01 MORAR JUNTOS  ', '02 VER A AURORA  ', '03 ADOTAR UM GATO'], CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  $('.board__rows').innerHTML = BOARD.map(r => `<div>${r.split('').map((c, i) => `<span${i < 2 ? ' class="n"' : ''}></span>`).join('')}</div>`).join('');
  hooks.board = (s) => {
    const rows = $$('.board__rows div', s);
    rows.forEach((r, ri) => [...r.children].forEach((c, ci) => {
      const target = BOARD[ri][ci]; c.textContent = target === ' ' ? '' : CH[Math.floor(Math.random() * CH.length)];
      if (target === ' ' || reduce) { c.textContent = target.trim(); return; }
      const end = 700 + ri * 800 + ci * 70; let el = 0;
      const id = setInterval(() => { if (paused) return; el += 70; if (el >= end) { c.textContent = target; clearInterval(id); } else c.textContent = CH[Math.floor(Math.random() * CH.length)]; c.classList.remove('flap'); void c.offsetWidth; c.classList.add('flap'); }, 70);
      cleanup.push(() => clearInterval(id));
    }));
  };

  // 16 · fim
  hooks.end = (s) => {
    const box = $('.s16__hearts', s); box.innerHTML = '';
    const add = () => { const h = document.createElement('i'), sz = 4 + Math.random() * 7; h.innerHTML = '<svg><use href="#i-heart"/></svg>'; h.style.cssText = `left:${Math.random() * 92}%;width:${sz}cqw;height:${sz}cqw;animation-duration:${5 + Math.random() * 5}s`; box.appendChild(h); setTimeout(() => h.remove(), 10500); };
    for (let i = 0; i < 6; i++) later(add, i * 250); every(add, 700);
  };

  window.LC.openRetro = openRetro;
  if (location.hash === '#retrospectiva') setTimeout(openRetro, 300);
})();
