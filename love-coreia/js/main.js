(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Toast */
  const toast = $('#toast');
  let toastT;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 3200);
  };
  $$('[data-toast]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); showToast(a.dataset.toast); }));

  /* Header */
  const header = $('#header');
  // Hysteresis: compact after 24px, back to full only under 8px, so the state can never flap around one threshold.
  let compact = false;
  const onScroll = () => {
    const y = scrollY;
    const next = compact ? y > 8 : y > 24;
    if (next !== compact) { compact = next; header.classList.toggle('is-scrolled', compact); }
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  /* Current nav section */
  const navLinks = $$('.nav a');
  const navTargets = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const link = navLinks.find(a => a.getAttribute('href') === '#' + en.target.id);
      if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-current', a === link));
      else if (link) link.classList.remove('is-current');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navTargets.forEach(t => navIO.observe(t));

  /* Drawer */
  const drawer = $('#drawer'), burger = $('#burger');
  const openDrawer = () => {
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    burger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    $('#drawerClose').focus();
  };
  const closeDrawer = () => {
    drawer.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(() => { drawer.hidden = true; }, 300);
  };
  burger.addEventListener('click', openDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('a')) closeDrawer(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });

  /* Reveal */
  // When the entrance has finished, drop .reveal and the inline stagger delay (keep .is-in as a marker):
  // otherwise .reveal's transition list and delay would keep overriding each component's own hover transitions.
  const revealDone = (el) => {
    el.classList.remove('reveal');
    el.style.transitionDelay = '';
    if (!el.getAttribute('style')) el.removeAttribute('style');
  };
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('is-in');
      revealIO.unobserve(el);
      let t;
      const fin = () => { clearTimeout(t); el.removeEventListener('transitionend', onEnd); revealDone(el); };
      const onEnd = (e) => { if (e.target === el && e.propertyName === 'opacity') fin(); };
      el.addEventListener('transitionend', onEnd);
      t = setTimeout(fin, (parseFloat(el.style.transitionDelay) || 0) + 1100);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('.reveal').forEach((el, i) => {
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains('reveal')) : [];
    el.style.transitionDelay = Math.min(sib.indexOf(el), 4) * 80 + 'ms';
  });
  // The entrances wait for the web fonts (900ms at most), so a headline is never seen changing typeface mid-fade.
  // If the fonts are slower than that, the metric-matched fallbacks in style.css keep every line where it is.
  const fontsReady = (document.fonts && document.fonts.load)
    ? Promise.race([
        Promise.all(['800 1em "Bricolage Grotesque"', '700 1em "Bricolage Grotesque"', '700 1em "Caveat"', '400 1em "Figtree"', '600 1em "Figtree"', 'italic 700 1em "Cormorant Garamond"'].map(f => document.fonts.load(f))),
        new Promise(res => setTimeout(res, 900))
      ]).catch(() => {})
    : Promise.resolve();
  fontsReady.then(() => $$('.reveal').forEach(el => revealIO.observe(el)));

  /* Flipbook */
  const book = $('#flipBook');
  if (book) {
    const leaves = $$('.leaf', book);
    const spreads = [
      ['A capa', 'Tecido com ilustrações douradas em volta da foto de vocês, os nomes e o dia em que tudo começou. Você escolhe a cor e a letra.'],
      ['Dedicatória e primeiro capítulo', 'Uma dedicatória escrita por você e a história de como vocês se conheceram, com a foto daquele dia.'],
      ['Lugares e carta', 'Os lugares que marcaram o casal e uma carta com espaço para escrever tudo o que você sente.'],
      ['Promessas e trilha sonora', 'As promessas de vocês e a playlist do casal, que toca enquanto as páginas viram.'],
      ['Contador e continuação', 'Um contador de dias juntos que atualiza sozinho e páginas novas quando vocês quiserem.'],
      ['A contracapa', 'Fim do livro, por enquanto. Quem recebe pode folhear de novo quantas vezes quiser.']
    ];
    // Phones show one page at a time (.flip__stage in style.css pans to it), so there a step is a page, not a spread.
    const singles = [
      ['A capa', 'Ilustrações douradas em volta da foto de vocês, com os nomes e a data.'],
      ['Dedicatória', 'Uma dedicatória escrita por você abre o livro.'],
      ['Primeiro capítulo', 'A história de como vocês se conheceram, com a foto daquele dia.'],
      ['Os lugares de vocês', 'Os lugares que marcaram o casal, cada um com a sua lembrança.'],
      ['A carta', 'Uma carta com espaço para escrever tudo o que você sente.'],
      ['As promessas', 'As promessas de vocês, numa página só delas.'],
      ['Trilha sonora', 'A playlist do casal, que toca enquanto as páginas viram.'],
      ['Contador de dias', 'Um contador de dias juntos que atualiza sozinho.'],
      ['Continuação', 'O livro continua aberto: dá para acrescentar páginas depois.'],
      ['A contracapa', 'Fim do livro, por enquanto. Dá para folhear de novo quando quiser.']
    ];
    const mqOne = matchMedia('(max-width:640px)');
    let one = mqOne.matches;
    let step = 0; // index into `singles` (one-page mode) or `spreads` (two-page mode)
    const items = () => one ? singles : spreads;
    // one-page mode: step 0 is the cover, then left page / right page of each spread, and the back cover last
    const spreadOf = (s) => one ? Math.ceil(s / 2) : s;
    const dots = $('#flipDots');
    const buildDots = () => {
      dots.textContent = '';
      items().forEach((s, i) => {
        const b = document.createElement('button');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', `Ir para: ${s[0]}`);
        b.addEventListener('click', () => go(i));
        dots.appendChild(b);
      });
      $('#flipTotal').textContent = String(items().length).padStart(2, '0');
    };

    // live day counter
    const start = new Date(2023, 2, 14);
    const days = Math.max(1, Math.floor((Date.now() - start) / 864e5));
    const dEl = $('[data-days]', book);
    if (dEl) dEl.textContent = days.toLocaleString('pt-BR');

    const render = () => {
      const list = items(), page = spreadOf(step);
      leaves.forEach((leaf, i) => {
        const flipped = i < page;
        leaf.classList.toggle('is-flipped', flipped);
        leaf.style.zIndex = flipped ? i + 1 : leaves.length - i;
      });
      book.dataset.page = page;
      if (one) book.dataset.side = step % 2 ? 'l' : 'r'; else delete book.dataset.side;
      book.classList.toggle('is-end', page === spreads.length - 1);
      $('#flipNum').textContent = String(step + 1).padStart(2, '0');
      $('#flipTitle').textContent = list[step][0];
      $('#flipDesc').textContent = list[step][1];
      $$('button', dots).forEach((d, i) => { d.classList.toggle('is-active', i === step); d.setAttribute('aria-selected', i === step); });
      $('#flipPrev').disabled = step === 0;
      $('#flipNext').disabled = step === list.length - 1;
    };
    const go = (s) => { step = Math.max(0, Math.min(items().length - 1, s)); render(); };
    $('#flipPrev').addEventListener('click', () => go(step - 1));
    $('#flipNext').addEventListener('click', () => go(step + 1));
    leaves.forEach((leaf, i) => leaf.addEventListener('click', () => { if (!one) go(leaf.classList.contains('is-flipped') ? i : i + 1); }));
    // one page at a time: a tap goes on; a tap on the left edge of the screen (where the previous page peeks in) goes back
    $('.flip__stage').addEventListener('click', e => { if (one) go(step + (e.clientX < innerWidth * .18 ? -1 : 1)); });
    $('#flip').addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') go(step + 1);
      if (e.key === 'ArrowLeft') go(step - 1);
    });
    // swipe
    let sx = null;
    book.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    book.addEventListener('touchend', e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(step + (dx < 0 ? 1 : -1));
      sx = null;
    });
    // rotating the phone / resizing across the breakpoint keeps the reader on the same spread
    mqOne.addEventListener('change', e => {
      const page = spreadOf(step);
      one = e.matches;
      step = one ? (page ? 2 * page - 1 : 0) : page;
      buildDots(); render();
    });
    buildDots();
    render();
  }

  /* Steps autoplay */
  const steps = $('#steps');
  if (steps) {
    const tabs = $$('[data-step]', steps);
    const copies = $$('[data-step-copy]', steps);
    const screens = $$('[data-screen]', steps);
    const bars = $$('.app__progress i', steps);
    const DUR = 6000;
    steps.style.setProperty('--step-ms', DUR + 'ms');
    let cur = 0, timer = null, visible = false;
    const set = (n) => {
      cur = n;
      tabs.forEach((t, i) => {
        t.classList.remove('is-active');
        t.classList.toggle('is-done', i < n);
        t.setAttribute('aria-selected', i === n);
      });
      void tabs[n].offsetWidth; // restart bar animation
      tabs[n].classList.add('is-active');
      copies.forEach((c, i) => c.classList.toggle('is-active', i === n));
      screens.forEach((s, i) => s.classList.toggle('is-active', i === n));
      bars.forEach((b, i) => b.classList.toggle('on', i <= n));
      schedule();
    };
    const schedule = () => {
      clearTimeout(timer);
      if (!visible || reduce) return;
      timer = setTimeout(() => set((cur + 1) % tabs.length), DUR);
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => set(i)));
    // a batch can carry several entries for one target (first observation + a scroll): only the latest one is the truth
    new IntersectionObserver(entries => {
      const en = entries[entries.length - 1];
      visible = en.isIntersecting;
      steps.classList.toggle('is-paused', !visible);
      if (visible) set(cur); else clearTimeout(timer);
    }, { threshold: .3 }).observe(steps);
  }

  /* Testimonials: duplicate each column so the -50% loop lands on an identical frame (no holes, no jump) */
  if (!reduce) {
    $$('.testi__track').forEach(track => {
      [...track.children].forEach(card => {
        const copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        track.appendChild(copy);
      });
      track.classList.add('is-loop');
      track.closest('.testi__cols').classList.add('is-loop');
    });
  }

  /* Plans switch */
  const sw = $('.switch');
  let product = 'livro';
  const names = { livro: 'nosso livro', filme: 'nosso filme' };
  const moveThumb = () => {
    const active = $('button.is-active', sw);
    const thumb = $('.switch__thumb', sw);
    thumb.style.width = active.offsetWidth + 'px';
    thumb.style.transform = `translateX(${active.offsetLeft - 5}px)`;
  };
  const setProduct = (p, animate = true) => {
    product = p;
    $$('button', sw).forEach(b => {
      const on = b.dataset.product === p;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on);
    });
    const idx = p === 'livro' ? 0 : 1;
    $$('[data-price]').forEach(el => {
      el.textContent = el.dataset.price.split('|')[idx];
      if (animate) { el.classList.remove('is-swap'); void el.offsetWidth; el.classList.add('is-swap'); }
    });
    $$('[data-old]').forEach(el => { el.textContent = 'R$ ' + el.dataset.old.split('|')[idx]; });
    $$('[data-pname]').forEach(el => { el.textContent = names[p]; });
    moveThumb();
  };
  $$('button', sw).forEach(b => b.addEventListener('click', () => setProduct(b.dataset.product)));
  addEventListener('resize', moveThumb);
  document.fonts && document.fonts.ready.then(moveThumb);
  $$('[data-plan-product]').forEach(a => a.addEventListener('click', () => {
    if (a.getAttribute('href') === '#planos') setProduct(a.dataset.planProduct, false);
  }));
  setProduct('livro', false);

  $$('[data-create]').forEach(a => a.addEventListener('click', () => {
    const plan = a.closest('.plan').querySelector('.plan__name').textContent.trim();
    showToast(`${product === 'livro' ? 'Livro' : 'Filme'} do Casal · ${plan}: vamos começar!`);
  }));

  /* FAQ: smooth accordion + topic highlight */
  $$('.faq__list details').forEach(d => {
    const sum = $('summary', d), body = $('.faq__a', d);
    sum.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        body.style.height = body.scrollHeight + 'px';
        body.classList.add('is-anim');
        requestAnimationFrame(() => { body.style.height = '0px'; });
        body.addEventListener('transitionend', () => { d.open = false; body.style.height = ''; body.classList.remove('is-anim'); }, { once: true });
      } else {
        d.open = true;
        const h = body.scrollHeight;
        body.style.height = '0px';
        body.classList.add('is-anim');
        requestAnimationFrame(() => { body.style.height = h + 'px'; });
        body.addEventListener('transitionend', () => { body.style.height = ''; body.classList.remove('is-anim'); }, { once: true });
      }
    });
  });
  const topics = $$('.faq__topics a');
  const topicIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) topics.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  $$('.faq__group').forEach(g => topicIO.observe(g));

  /* Ask form → e-mail */
  $('#askForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#askInput');
    const q = input.value.trim();
    if (!q) { input.focus(); return; }
    location.href = `mailto:contato@lovecupido.com.br?subject=${encodeURIComponent('Dúvida pelo site')}&body=${encodeURIComponent(q)}`;
    input.value = '';
    showToast('Abrimos seu e-mail com a pergunta. É só enviar.');
  });

  /* Product demos: one reversible "focus" state per card.
     .is-playing is set on hover/focus (desktop) or while the demo is in view (touch); CSS keys every motion off it.
     Nothing is restarted or torn down: the film resumes where it paused, the book closes as the exact reverse of its opening. */
  const countUp = (el, ms = 1100) => {
    const to = +el.dataset.countTo; const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR'); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  // step < 0: nothing running (first segment shown full); otherwise segment `step` fills over `ms`
  const setCard = (vis, title, page, step, ms) => {
    const b = $('[data-demo-title]', vis);
    if (b.textContent !== title) { b.textContent = title; b.classList.remove('is-swap'); void b.offsetWidth; b.classList.add('is-swap'); }
    const pEl = $('[data-demo-page]', vis); if (pEl) pEl.textContent = page;
    $$('[data-demo-steps] i', vis).forEach((i, n) => {
      i.classList.remove('run');
      i.classList.toggle('on', step < 0 ? n === 0 : n < step);
      if (n === step) { if (ms) i.style.setProperty('--dur', ms + 'ms'); void i.offsetWidth; i.classList.add('run'); }
    });
  };

  const makeBook = (vis) => {
    const book = $('[data-pbook]', vis);
    const L = $$('[data-l]', book), R = $$('[data-r]', book);
    const leaf = $('.pbook__leaf', book), lf = $('.pbook__leaf-front', book), lb = $('.pbook__leaf-back', book);
    const titles = ['A capa', 'Dedicatória e sumário', 'Uma carta pra você', 'O céu daquela noite', 'Nossos lugares', 'Contando os dias'];
    const pages = ['capa', 'p. 2', 'p. 4', 'p. 6', 'p. 8', 'p. 10'];
    const OPEN = 1000, TURN = 900, DWELL = 2600, SWAP = .45; // ms; SWAP = share of a move after which the new spread is what you see
    book.style.setProperty('--book-ms', OPEN + 'ms');
    leaf.style.setProperty('--leaf-ms', TURN + 'ms');
    // state: 0 closed, n = spread n-1 open. leafOut: a leaf is in the air. closing: the cover is on its way back.
    let state = 0, last = 0, shown = 0, playing = false, leafOut = false, closing = false, timers = [];
    const later = (fn, ms) => { const t = setTimeout(() => { timers = timers.filter(x => x !== t); fn(); }, ms); timers.push(t); };
    const clearAll = () => { timers.forEach(clearTimeout); timers = []; };
    const show = (l, r, count = true) => {
      L.forEach((e, i) => e.classList.toggle('is-on', i === l));
      R.forEach((e, i) => e.classList.toggle('is-on', i === r));
      if (count) [L[l], R[r]].forEach(pg => pg && $$('[data-count-to]', pg).forEach(c => countUp(c)));
    };
    // the float card follows what is on screen: `shown` is the state its title currently names
    const card = (ms) => { shown = state; setCard(vis, titles[state], pages[state], state === 0 ? -1 : state, ms); };
    // a page that takes over from its copy on the landed leaf must be at the same point of its entrance, not replay it
    const settle = (pg, ms) => {
      if (!pg.getAnimations) return;
      void pg.offsetWidth;
      pg.getAnimations({ subtree: true }).forEach(a => { try { a.currentTime = (a.currentTime || 0) + ms; } catch (e) { /* not seekable */ } });
    };
    const resetLeaf = () => {
      leaf.classList.add('is-reset');
      leaf.classList.remove('is-turning', 'is-out');
      void leaf.offsetWidth;
      leaf.classList.remove('is-reset');
      leafOut = false;
    };
    const open = () => {
      clearAll(); closing = false;
      state = 1; show(0, 0);
      book.classList.add('is-open');
      later(() => card(OPEN * (1 - SWAP) + DWELL), OPEN * SWAP);
      later(next, OPEN + DWELL);
    };
    const turn = () => {
      const a = state - 1, b = state; // from spread a to spread b
      leafOut = true;
      lf.replaceChildren(R[a].cloneNode(true)); lb.replaceChildren(L[b].cloneNode(true));
      $$('.pg', leaf).forEach(p => p.classList.add('is-on'));
      R.forEach((e, i) => e.classList.toggle('is-on', i === b));
      $$('[data-count-to]', R[b]).forEach(c => countUp(c));
      leaf.classList.add('is-out'); void leaf.offsetWidth; leaf.classList.add('is-turning');
      state = b + 1;
      later(() => card(TURN * (1 - SWAP) + DWELL), TURN * SWAP);
      later(() => { show(b, b, false); settle(L[b], TURN); $$('[data-count-to]', L[b]).forEach(c => countUp(c)); resetLeaf(); }, TURN);
      later(next, TURN + DWELL);
    };
    const close = () => {
      clearAll(); closing = true;
      if (leafOut) { leaf.classList.remove('is-turning'); state -= 1; } // a leaf in the air falls back, just ahead of the cover
      last = state;
      book.classList.remove('is-open');
      state = 0;
      later(card, OPEN * SWAP); // "A capa" only once the cover has swung back over the page
      later(() => {
        closing = false; resetLeaf(); show(0, 0, false);
        if (playing) later(next, 700);
      }, OPEN + 40);
    };
    // the pointer came back while the cover was still closing: reverse it and carry on from the same spread
    const reopen = () => {
      clearAll(); closing = false;
      state = last;
      book.classList.add('is-open');
      if (shown === state) card(DWELL);               // the title never left: just restart the page clock
      else later(() => card(DWELL), OPEN * SWAP * .7); // the cover was most of the way back: wait until the page shows again
      later(next, DWELL);
    };
    const next = () => {
      if (!playing) return;
      if (state === 0) open();
      else if (state < titles.length - 1) turn();
      else close();
    };
    show(0, 0, false);
    card();
    return {
      play() {
        if (playing) return;
        playing = true; vis.classList.remove('is-idle'); vis.classList.add('is-playing');
        if (closing && leafOut) return;      // let the leaf land first; the close handler reopens the book
        if (closing && last > 0) reopen();
        else if (state === 0) open();
      },
      pause() {
        if (!playing) return;
        playing = false; vis.classList.remove('is-playing');
        if (state !== 0) close();
      }
    };
  };

  const makeFilm = (vis) => {
    const scenes = $$('[data-scene]', vis), bars = $$('[data-reel-bars] i', vis);
    const titles = ['A linha do tempo', 'Os momentos que ficaram', 'Pra onde a gente vai hoje?', 'O céu daquela noite', 'Nosso ano em números'];
    const DUR = 3000; vis.style.setProperty('--dur', DUR + 'ms');
    let cur = 0, timer = null, playing = false, t0 = 0, elapsed = 0;
    const go = (n) => {
      cur = n; elapsed = 0;
      scenes.forEach((s, i) => {
        const on = i === n;
        if (!on) s.classList.remove('is-active', 'is-still');
        else if (!s.classList.contains('is-active')) { s.classList.add('is-active'); $$('[data-count-to]', s).forEach(c => countUp(c, 1400)); }
      });
      bars.forEach((b, i) => { b.classList.remove('run'); b.classList.toggle('done', i < n); });
      void bars[n].offsetWidth; bars[n].classList.add('run');
      setCard(vis, titles[n], '', n);
    };
    // the scene clock survives a pause: on resume only the remaining time is waited
    const arm = () => {
      clearTimeout(timer);
      t0 = performance.now() - elapsed;
      timer = setTimeout(() => { go((cur + 1) % scenes.length); arm(); }, Math.max(0, DUR - elapsed));
    };
    bars[0].classList.add('run');
    setCard(vis, titles[0], '', 0);
    return {
      play() { if (playing) return; playing = true; vis.classList.remove('is-idle'); vis.classList.add('is-playing'); arm(); },
      pause() { if (!playing) return; playing = false; vis.classList.remove('is-playing'); clearTimeout(timer); elapsed = Math.min(DUR, performance.now() - t0); }
    };
  };

  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  $$('[data-demo]').forEach(vis => {
    const ctl = vis.dataset.demo === 'book' ? makeBook(vis) : makeFilm(vis);
    if (reduce) return;
    const card = vis.closest('.product');
    if (canHover) {
      card.addEventListener('mouseenter', ctl.play);
      card.addEventListener('mouseleave', ctl.pause);
      card.addEventListener('focusin', ctl.play);
      card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget) && !card.matches(':hover')) ctl.pause(); });
    } else {
      // read the latest entry of the batch: when the page opens already scrolled to the card, the first batch is [out, in]
      new IntersectionObserver(entries => entries[entries.length - 1].isIntersecting ? ctl.play() : ctl.pause(), { threshold: .6 }).observe(vis);
    }
  });

  $('#year').textContent = new Date().getFullYear();
})();
