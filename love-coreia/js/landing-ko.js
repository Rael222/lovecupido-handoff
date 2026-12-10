/* Love Cupido, Korean landing (index.html). Same page and same script as the Brazilian landing (love/js/main.js),
   adapted to Korea: copy, KRW, calendar-day hooks (occasion countdown + anniversary calculator), placeholders. */

/* =====================================================================
   CONFIG: the ONE place to edit links, the launch rule and the fallback prices.
   Names, specs and KRW prices of the plan cards come from js/gift/plans.js (window.LCGiftPlans), because that is
   what criar.html / checkout.html actually charge. If plans.js is missing, the single 'sempre' plan below is used.
   No price is hardcoded in index.html.
   ===================================================================== */
window.LC_KO = {
  BUILDER_URL: 'criar.html',                       // single constant: where every "만들기" button goes (?produto=&plano=)
  // Launch prices (KRW, VAT incl.). Only used when js/gift/plans.js is not loaded (fallback plan).
  prices: { retro: 9900, livro: 9900, both: 14900 },
  // Launch rule: the struck-through regular price (plans.js `old`, or `regular` here) is shown ONLY while today <= endsAt.
  // After that date the strike-through and the launch note disappear on their own.
  launch: { enabled: true, endsAt: '2027-01-31', regular: { retro: 14900, livro: 14900, both: 22900 } },
  // Support e-mail for the FAQ form. EMPTY = placeholder: the form only shows a notice until the real address is set.
  SUPPORT_EMAIL: '',
  // Real calendar occasions used for the top bar and the final call to action: month, day.
  occasions: [
    { name: '발렌타인데이', m: 2, d: 14 },
    { name: '화이트데이', m: 3, d: 14 },
    { name: '로즈데이', m: 5, d: 14 },
    { name: '빼빼로데이', m: 11, d: 11 },
    { name: '크리스마스', m: 12, d: 25 }
  ]
};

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
        Promise.all(['800 1em "Bricolage Grotesque"', '700 1em "Bricolage Grotesque"', '700 1em "Caveat"', '400 1em "Figtree"', '600 1em "Figtree"', 'italic 700 1em "Cormorant Garamond"', '700 1em "Nanum Pen Script"'].map(f => document.fonts.load(f))),
        new Promise(res => setTimeout(res, 900))
      ]).catch(() => {})
    : Promise.resolve();
  fontsReady.then(() => $$('.reveal').forEach(el => revealIO.observe(el)));

  /* Flipbook */
  const book = $('#flipBook');
  if (book) {
    const leaves = $$('.leaf', book);
    const spreads = [
      ['표지', '우리 사진을 둘러싼 금빛 일러스트, 두 사람의 이름, 그리고 모든 게 시작된 날짜. 표지 색과 글씨체는 직접 골라요.'],
      ['헌사와 첫 챕터', '내가 직접 쓴 헌사, 그리고 두 사람이 어떻게 만났는지를 그날의 사진과 함께 담아요.'],
      ['장소와 편지', '두 사람에게 의미 있는 장소들, 그리고 마음을 다 적을 수 있는 편지 페이지예요.'],
      ['약속과 사운드트랙', '두 사람의 약속과 커플 플레이리스트. 페이지가 넘어가는 동안 노래가 흘러요.'],
      ['일수 카운터와 이어짐', '함께한 날을 알아서 세어 주는 카운터, 그리고 원할 때 더하는 새 페이지.'],
      ['뒤표지', '책은 일단 여기까지예요. 받은 사람은 몇 번이고 다시 넘겨 볼 수 있어요.']
    ];
    // Phones show one page at a time (.flip__stage in style.css pans to it), so there a step is a page, not a spread.
    const singles = [
      ['표지', '우리 사진을 둘러싼 금빛 일러스트와 이름, 날짜.'],
      ['헌사', '내가 직접 쓴 헌사로 책이 열려요.'],
      ['첫 챕터', '두 사람이 어떻게 만났는지, 그날의 사진과 함께.'],
      ['우리의 장소들', '두 사람에게 의미 있는 장소마다 추억이 하나씩.'],
      ['편지', '마음을 다 적을 수 있는 편지 페이지예요.'],
      ['우리의 약속', '두 사람의 약속만 모은 한 페이지.'],
      ['사운드트랙', '페이지가 넘어가는 동안 커플 플레이리스트가 흘러요.'],
      ['일수 카운터', '함께한 날을 알아서 세어 줘요.'],
      ['이어짐', '책은 열려 있어요. 나중에 페이지를 더할 수 있어요.'],
      ['뒤표지', '책은 일단 여기까지예요. 원할 때 다시 넘겨 볼 수 있어요.']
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
        b.setAttribute('aria-label', `이동: ${s[0]}`);
        b.addEventListener('click', () => go(i));
        dots.appendChild(b);
      });
      $('#flipTotal').textContent = String(items().length).padStart(2, '0');
    };

    // live day counter
    const start = new Date(2023, 2, 14);
    const days = Math.max(1, Math.floor((Date.now() - start) / 864e5) + 1); // Korean count: the first day is day 1
    const dEl = $('[data-days]', book);
    if (dEl) dEl.textContent = days.toLocaleString('ko-KR');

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

  /* Money + plans. Names and KRW prices come from js/gift/plans.js (it is what criar/checkout charge); the launch rule
     (strike-through only until LC_KO.launch.endsAt) and the fallback prices live in LC_KO at the top. */
  const LK = window.LC_KO;
  const PL = window.LCGiftPlans || null;
  const num = (v) => PL && PL.num ? PL.num(v) : Number(v).toLocaleString('ko-KR');
  const won = (v) => PL && PL.fmt ? PL.fmt(v) : '₩' + num(v);
  const SYM = (PL && PL.symbol) || '₩';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PROD_LABEL = { livro: '포토북', retro: '회고', both: '둘 다' };
  const PLAN_ICON = { clock: 'i-clock', infinity: 'i-infinity', gift: 'i-gift' };
  const pad2 = (n) => String(n).padStart(2, '0');
  const todayIso = (() => { const n = new Date(); return n.getFullYear() + '-' + pad2(n.getMonth() + 1) + '-' + pad2(n.getDate()); })();
  // the admin (Settings > launch promo) can switch the rule off or change the end date
  if (PL && PL.promo && LK.launch) { LK.launch.enabled = LK.launch.enabled && PL.promo.on; if (PL.promo.endsAt) LK.launch.endsAt = PL.promo.endsAt; }
  const launchOn = !!(LK.launch && LK.launch.enabled && /^\d{4}-\d{2}-\d{2}$/.test(LK.launch.endsAt) && todayIso <= LK.launch.endsAt);
  const fallbackPlan = { id: 'sempre', name: '평생 소장', kicker: '가장 많이 골라요', icon: 'infinity', featured: true,
    desc: '계속 공개되고 두 사람과 함께 자라요. 원할 때 사진과 챕터, 편지를 더할 수 있어요.',
    specs: [['공개 기간', '평생'], ['수정', '언제든지'], ['QR 코드', '기본']],
    price: LK.prices, old: LK.launch && LK.launch.regular };
  const planList = (PL && Array.isArray(PL.plans) ? PL.plans.filter(p => p && p.id && p.price) : [fallbackPlan]);
  const priceOf = (p, prod) => (p && p.price && typeof p.price[prod] === 'number') ? p.price[prod] : null;
  const oldOf = (p, prod) => (launchOn && p && p.old && typeof p.old[prod] === 'number' && p.old[prod] > priceOf(p, prod)) ? p.old[prod] : null;
  const minPrice = (prods) => {
    const all = [];
    planList.forEach(p => prods.forEach(k => { const v = priceOf(p, k); if (v != null) all.push(v); }));
    return all.length ? Math.min(...all) : null;
  };
  // every "만들기" link goes through ONE constant (LC_KO.BUILDER_URL); produto/plano are the params criar.js reads
  const createHref = (prod, plan) => `${LK.BUILDER_URL}?produto=${encodeURIComponent(prod)}${plan ? '&plano=' + encodeURIComponent(plan) : ''}`;
  $$('a[href^="criar.html"]').forEach(a => a.setAttribute('href', LK.BUILDER_URL + a.getAttribute('href').slice('criar.html'.length)));

  // text that depends on the price list
  const fromAll = minPrice(['livro', 'retro']);
  if (fromAll != null) {
    $$('[data-from-short]').forEach(el => { el.innerHTML = `<span>시작가</span> ${won(fromAll)}`; });
    $$('[data-from-line]').forEach(el => { el.textContent = `요금은 ${won(fromAll)}부터예요.`; });
    const fl = minPrice(['livro']), fr = minPrice(['retro']);
    const parts = [];
    if (fr != null) parts.push(`회고는 ${won(fr)}부터`);
    if (fl != null) parts.push(`포토북은 ${won(fl)}부터`);
    $$('[data-faq-price]').forEach(el => { el.textContent = parts.length ? parts.join(', ') + '예요.' : ''; });
  }
  // maintenance strip set in the admin panel (same element id as LCDB.notice(), so it is never shown twice)
  const mt = PL && PL.settings && PL.settings.maintenance;
  if (mt && mt.on && mt.text && !document.getElementById('lc-notice')) {
    const el = document.createElement('div');
    el.id = 'lc-notice'; el.className = 'lc-notice'; el.setAttribute('role', 'status'); el.textContent = mt.text;
    document.body.insertBefore(el, document.body.firstChild);
  }
  if (PL && PL.guarantee) $$('[data-guarantee]').forEach(el => { el.textContent = PL.guarantee; });
  (() => {
    const p = planList.find(x => x.id === (PL && PL.defaultPlan)) || planList[0];
    if (!p) return;
    const both = priceOf(p, 'both'), sum = (priceOf(p, 'retro') || 0) + (priceOf(p, 'livro') || 0);
    if (both != null && sum > both) $$('[data-both-line]').forEach(el => { el.textContent = `${p.name} 요금제에서 둘 다 하면 ${won(both)}이에요. 따로 하면 ${won(sum)}이에요.`; });
  })();
  // launch note: only while the launch rule is on AND some struck-through price is really shown
  (() => {
    const el = $('#launchNote');
    if (!el || !launchOn) return;
    if (!planList.some(p => ['livro', 'retro', 'both'].some(k => oldOf(p, k) != null))) return;
    const [, m, d] = LK.launch.endsAt.split('-').map(Number);
    el.textContent = `오픈 기념가는 ${m}월 ${d}일까지예요. 취소선 가격은 정가예요.`;
    el.hidden = false;
  })();

  // plan cards, rendered from the plan list (a plan added in plans.js shows up here without touching this page)
  const plansEl = $('#plans');
  const parcelText = () => '카드 · 간편결제';
  const planCard = (p) => {
    const featured = !!p.featured;
    const specs = (p.specs || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(p.id)}">
        <p class="plan__kicker">${featured ? '<svg class="ic"><use href="#i-heart"/></svg> ' : ''}<span>${esc(p.kicker || '')}</span></p>
        <h3 class="plan__name"><span class="plan__ic"><svg class="ic"><use href="#${PLAN_ICON[p.icon] || 'i-heart'}"/></svg></span> <span>${esc(p.name)}</span></h3>
        <p class="plan__desc">${esc(p.desc || '')}</p>
        ${specs ? `<dl class="plan__specs">${specs}</dl>` : ''}
        ${p.warn ? `<p class="plan__warn">${esc(p.warn)}</p>` : ''}
        ${p.extra ? `<p class="plan__extra"><svg class="ic"><use href="#i-print"/></svg> <span>${esc(p.extra)}</span></p>` : ''}
        <div class="plan__price">
          <div><p class="plan__was"><s data-f="old"></s> <em class="plan__off" data-f="off"></em></p><p><small>${SYM}</small><b data-f="price">&nbsp;</b></p></div>
          <p class="plan__pay"><b>한 번 결제</b><span data-f="parcel">카드 · 간편결제</span></p>
        </div>
        <a href="${createHref('livro', p.id)}" class="btn ${featured ? 'btn--primary btn--shine' : 'btn--outline'} btn--block" data-create="${esc(p.id)}"><span><span data-pname>포토북</span> 만들기</span> <svg class="ic"><use href="#i-arrow"/></svg></a>
      </article>`;
  };
  if (plansEl && planList.length) {
    plansEl.innerHTML = planList.map(planCard).join('');
    plansEl.style.setProperty('--n', planList.length);
  }
  let planProduct = 'livro';
  const paintPlans = (animate) => {
    $$('.plan', plansEl).forEach(card => {
      const p = planList.find(x => x.id === card.dataset.plan);
      const v = priceOf(p, planProduct), old = oldOf(p, planProduct);
      const show = v != null;
      card.classList.toggle('is-na', !show);
      const b = $('[data-f="price"]', card);
      if (b) {
        b.textContent = show ? num(v) : '—';
        if (animate) { b.classList.remove('is-swap'); void b.offsetWidth; b.classList.add('is-swap'); }
      }
      const s = $('[data-f="old"]', card), off = $('[data-f="off"]', card);
      const hasOld = show && typeof old === 'number' && old > v;
      if (s) s.textContent = hasOld ? won(old) : '';
      if (off) off.textContent = hasOld ? `-${Math.round((1 - v / old) * 100)}%` : '';
      const par = $('[data-f="parcel"]', card); if (par && show) par.textContent = parcelText();
      $$('[data-pname]', card).forEach(el => { el.textContent = PROD_LABEL[planProduct]; });
      const a = $('[data-create]', card); if (a) a.href = createHref(planProduct, card.dataset.plan);
    });
  };

  /* Segmented switches (pricing, "por dentro"): one thumb that slides under the active button */
  const moveThumb = (sw) => {
    const active = $('button.is-active', sw), thumb = $('.switch__thumb, .hero-switch__thumb', sw);
    if (!active || !thumb || !sw.offsetParent) return;
    const left = parseFloat(getComputedStyle(thumb).left) || 0;
    thumb.style.width = active.offsetWidth + 'px';
    thumb.style.transform = `translateX(${active.offsetLeft - left}px)`;
  };
  const setSwitch = (sw, value) => {
    $$('button', sw).forEach(b => { const on = b.dataset.value === value || b.dataset.heroTab === value; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    moveThumb(sw);
  };
  const allSwitches = () => $$('.switch, .hero-switch');
  addEventListener('resize', () => allSwitches().forEach(moveThumb));
  if (window.ResizeObserver) { const ro = new ResizeObserver(ens => ens.forEach(en => moveThumb(en.target.closest('.switch, .hero-switch')))); allSwitches().forEach(sw => { ro.observe(sw); $$('button', sw).forEach(b => ro.observe(b)); }); }
  document.fonts && document.fonts.ready.then(() => allSwitches().forEach(moveThumb));

  const swPlans = $('[data-switch="plans"]');
  const setPlanProduct = (prod, animate = true) => {
    planProduct = prod;
    if (swPlans) setSwitch(swPlans, prod);
    paintPlans(animate);
  };
  if (swPlans) $$('button', swPlans).forEach(b => b.addEventListener('click', () => setPlanProduct(b.dataset.value)));
  setPlanProduct('livro', false);
  // any link to #planos that names a product opens the pricing on that product
  $$('a[href="#planos"][data-plan-product]').forEach(a => a.addEventListener('click', () => setPlanProduct(a.dataset.planProduct, false)));

  /* "Por dentro": livro / retrospectiva panels */
  const swInside = $('[data-switch="inside"]');
  if (swInside) {
    const panels = $$('[data-panel]');
    $$('button', swInside).forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.value;
      setSwitch(swInside, v);
      panels.forEach(p => {
        const on = p.dataset.panel === v;
        if (on) { p.hidden = false; requestAnimationFrame(() => p.classList.add('is-on')); }
        else { p.classList.remove('is-on'); p.hidden = true; }
      });
    }));
  }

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
    const to = LK.SUPPORT_EMAIL || (window.LCGiftPlans && LCGiftPlans.settings && LCGiftPlans.settings.supportEmail) || '';
    if (!to) { showToast('고객센터 이메일은 정식 오픈 전에 연결돼요. 지금은 질문이 전송되지 않아요.'); return; }
    location.href = `mailto:${to}?subject=${encodeURIComponent('사이트 문의')}&body=${encodeURIComponent(q)}`;
    input.value = '';
    showToast('이메일 앱이 열렸어요. 질문을 보내 주세요.');
  });

  /* Product demos: one reversible "focus" state per card.
     .is-playing is set on hover/focus (desktop) or while the demo is in view (touch); CSS keys every motion off it.
     Nothing is restarted or torn down: the film resumes where it paused, the book closes as the exact reverse of its opening. */
  const countUp = (el, ms = 1100) => {
    const to = +el.dataset.countTo; const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('ko-KR'); if (k < 1) requestAnimationFrame(tick); };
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
    const titles = ['표지', '헌사와 목차', '너에게 쓰는 편지', '그날 밤하늘', '우리의 장소들', '함께한 날들'];
    const pages = ['표지', '2쪽', '4쪽', '6쪽', '8쪽', '10쪽'];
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
    const titles = ['우리의 타임라인', '남겨 둔 순간들', '오늘은 어디 갈까?', '그날의 밤하늘', '숫자로 본 우리의 한 해'];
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

  /* Off-screen loops pause: every [data-loop] block stops its CSS animations while it is out of view */
  const loopIO = new IntersectionObserver(entries => entries.forEach(en => en.target.classList.toggle('is-off', !en.isIntersecting)), { rootMargin: '80px 0px' });
  $$('[data-loop], .ribbon-wrap, .testi__cols, #presentes, .proof').forEach(el => loopIO.observe(el));
  // a small helper: run cb(true/false) whenever el enters/leaves the viewport (latest entry of a batch wins)
  const watch = (el, cb, opts) => { if (!el) return; new IntersectionObserver(en => cb(en[en.length - 1].isIntersecting, en[en.length - 1]), opts || { threshold: .15 }).observe(el); };

  /* Top bar: three short messages take turns */
  const msgs = $$('#topbarMsgs p');
  if (msgs.length > 1 && !reduce) {
    let mi = 0, mt = null, on = true;
    const tickMsg = () => {
      clearTimeout(mt);
      if (!on || document.hidden) return;
      mt = setTimeout(() => {
        msgs[mi].classList.remove('is-on'); msgs[mi].classList.add('is-out');
        const prev = msgs[mi];
        setTimeout(() => prev.classList.remove('is-out'), 600);
        mi = (mi + 1) % msgs.length;
        msgs[mi].classList.add('is-on');
        tickMsg();
      }, 4600);
    };
    watch($('.topbar'), v => { on = v; tickMsg(); }, { threshold: 0 });
    document.addEventListener('visibilitychange', tickMsg);
  }

  /* Days together (하린 & 도윤, since 2023-03-14), shown in the stories mockups. Korean count: the first day is day 1 */
  const daysTogether = Math.max(1, Math.floor((Date.now() - new Date(2023, 2, 14)) / 864e5) + 1);
  $$('[data-days-live]').forEach(el => { el.textContent = daysTogether.toLocaleString('ko-KR'); });

  /* Stories mockups: slides advance with a progress bar; only while on screen */
  const stories = (root) => {
    const slides = $$('.st__slide', root), bars = $$('.st__bars i', root);
    const ms = +root.dataset.storiesMs || 3000;
    root.style.setProperty('--st-ms', ms + 'ms');
    const linked = root.dataset.storiesLink ? $$('[data-chapter]', $('#' + root.dataset.storiesLink)) : [];
    let cur = 0, timer = null, visible = false, loaded = false, touching = false;
    const load = () => { if (loaded) return; loaded = true; $$('[data-bg]', root).forEach(i => { i.style.backgroundImage = `url(${i.dataset.bg})`; }); };
    const paint = () => {
      slides.forEach((s, i) => s.classList.toggle('is-on', i === cur));
      bars.forEach((b, i) => { b.classList.remove('run'); b.classList.toggle('done', i < cur); });
      if (bars[cur] && !reduce) { void bars[cur].offsetWidth; bars[cur].classList.add('run'); }
      if (reduce && bars[cur]) bars[cur].classList.add('done');
      linked.forEach((b, i) => { b.classList.toggle('is-on', i === cur); b.setAttribute('aria-pressed', i === cur); });
      const row = linked.length && linked[0].closest('ol');
      if (row && row.scrollWidth > row.clientWidth + 4 && visible && !touching) {
        const li = linked[cur].parentElement;
        row.scrollTo({ left: li.offsetLeft - row.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
      }
    };
    const arm = () => { clearTimeout(timer); if (visible && !reduce) timer = setTimeout(() => go(cur + 1), ms); };
    const go = (n) => { cur = (n + slides.length) % slides.length; paint(); arm(); };
    linked.forEach((b, i) => b.addEventListener('click', () => { load(); go(i); }));
    if (linked.length) {
      const row = linked[0].closest('ol');
      row.addEventListener('pointerdown', () => { touching = true; });
      row.addEventListener('pointerup', () => { clearTimeout(row._t); row._t = setTimeout(() => { touching = false; }, 1500); });
      row.addEventListener('scroll', () => { clearTimeout(row._t); row._t = setTimeout(() => { touching = false; }, 1500); }, { passive: true });
    }
    root.addEventListener('click', e => { if (!e.target.closest('a,button')) go(cur + 1); });
    watch(root, v => { visible = v; if (v) { load(); paint(); arm(); } else clearTimeout(timer); }, { threshold: .25 });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (visible) arm(); });
    paint();
  };
  $$('[data-stories]').forEach(stories);

  /* Hero: book and phone trade places; the tabs choose, otherwise it alternates on its own while the hero is on screen */
  const stage = $('#heroStage');
  if (stage) {
    const sw = $('.hero-switch', stage), heroCta = $('#heroCta');
    let show = stage.dataset.show, auto = !reduce, heroOn = true, ht = null;
    const set = (v) => { show = v; stage.dataset.show = v; setSwitch(sw, v); };
    const cycle = () => { clearTimeout(ht); if (auto && heroOn && !document.hidden) ht = setTimeout(() => { set(show === 'livro' ? 'retro' : 'livro'); cycle(); }, 5200); };
    $$('[data-hero-tab]', sw).forEach(b => b.addEventListener('click', () => {
      auto = false; clearTimeout(ht);
      set(b.dataset.heroTab);
      heroCta.href = createHref(b.dataset.heroTab); // the visitor picked one: the builder opens with it selected
    }));
    // a click on the half-hidden mockup brings it forward
    $$('.hs', stage).forEach(h => h.addEventListener('click', () => {
      const v = h.classList.contains('hs--phone') ? 'retro' : 'livro';
      if (v !== show) $(`[data-hero-tab="${v}"]`, sw).click();
    }));
    stage.addEventListener('mouseenter', () => clearTimeout(ht));
    stage.addEventListener('mouseleave', cycle);
    watch(stage, v => { heroOn = v; cycle(); }, { threshold: .2 });
    document.addEventListener('visibilitychange', cycle);
    requestAnimationFrame(() => moveThumb(sw));
  }

  /* Counters in the proof strip: count up once, when first seen */
  const proofNums = $$('.proof [data-count-to]');
  if (proofNums.length && !reduce) {
    const below = proofNums[0].getBoundingClientRect().top > innerHeight;
    if (below) proofNums.forEach(el => { el.textContent = '0'; });
    const io = new IntersectionObserver(ens => {
      if (!ens.some(e => e.isIntersecting)) return;
      io.disconnect();
      if (below) proofNums.forEach((el, i) => setTimeout(() => countUp(el, 1200), i * 120));
    }, { threshold: .4 });
    io.observe($('.proof'));
  }

  let updSticky = () => {};
  /* Sticky call-to-action on phones: after the hero button scrolls away, until the final call-to-action shows up */
  const sticky = $('#stickyCta');
  if (sticky) {
    const heroBtn = $('#heroCta');
    let pastHero = false, nearEnd = false;
    const upd = updSticky = () => {
      const on = pastHero && !nearEnd && !document.body.classList.contains('has-modal');
      sticky.classList.toggle('is-on', on);
      sticky.setAttribute('aria-hidden', !on);
      $('a', sticky).tabIndex = on ? 0 : -1;
      document.body.classList.toggle('has-sticky', on);
    };
    watch(heroBtn, (v, en) => { pastHero = !v && en.boundingClientRect.top < 0; upd(); }, { threshold: 0 });
    const endEls = [$('#comecar'), $('.footer')].filter(Boolean);
    const endState = new Map();
    endEls.forEach(el => watch(el, v => { endState.set(el, v); nearEnd = [...endState.values()].some(Boolean); upd(); }, { threshold: 0 }));
  }


  /* Live examples: inline in the phone on large screens, in a full-screen sheet on phones */
  const modal = $('#demoModal');
  let lastFocus = null;
  const closeModal = () => {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('has-modal');
    updSticky();
    setTimeout(() => { modal.hidden = true; $('.demo-modal__frame', modal).textContent = ''; }, 280);
    if (lastFocus) lastFocus.focus();
  };
  const openModal = (src, title, btn) => {
    lastFocus = btn;
    $('#demoModalTitle').textContent = title;
    $('#demoModalFull').href = src;
    const f = document.createElement('iframe');
    f.src = src; f.title = title; f.setAttribute('allow', 'autoplay; fullscreen');
    $('.demo-modal__frame', modal).replaceChildren(f);
    modal.hidden = false;
    document.body.classList.add('has-modal');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    updSticky();
    $('#demoModalClose').focus();
  };
  if (modal) {
    $('#demoModalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  }
  const wide = matchMedia('(min-width:861px)');
  $$('.demo__play').forEach(btn => btn.addEventListener('click', () => {
    const src = btn.dataset.src, title = btn.dataset.title;
    if (!wide.matches) { openModal(src, title, btn); return; }
    const screen = btn.closest('.dphone__screen');
    if ($('iframe', screen)) return;
    const k = screen.clientWidth / 390;
    const f = document.createElement('iframe');
    f.src = src; f.title = title; f.setAttribute('allow', 'autoplay; fullscreen');
    f.style.cssText = `width:390px;height:${Math.round(screen.clientHeight / k)}px;transform:scale(${k})`;
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'demo__close'; x.setAttribute('aria-label', '예시 닫기');
    x.innerHTML = '<svg class="ic"><use href="#i-close"/></svg>';
    x.addEventListener('click', () => { f.remove(); x.remove(); screen.classList.remove('is-live'); btn.focus(); });
    screen.append(f, x);
    screen.classList.add('is-live');
    f.addEventListener('load', () => screen.classList.add('is-loaded'), { once: true });
  }));


  /* ===================== Korea-specific: calendar-day helpers ===================== */
  const DAY = 864e5, WD = ['일', '월', '화', '수', '목', '금', '토'];
  const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
  const todayNum = () => { const n = new Date(); return dayNum(n.getFullYear(), n.getMonth() + 1, n.getDate()); };
  const dparts = (dn) => { const t = new Date(dn * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
  const fmtDate = (dn, withYear) => { const p = dparts(dn); return (withYear ? p.y + '년 ' : '') + p.m + '월 ' + p.d + '일 (' + WD[p.w] + ')'; };
  const iso = (dn) => { const p = dparts(dn); return p.y + '-' + pad2(p.m) + '-' + pad2(p.d); };
  const parseIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const y = +m[1], mo = +m[2], d = +m[3]; const dn = dayNum(y, mo, d); const p = dparts(dn); return (p.y === y && p.m === mo && p.d === d) ? dn : null; };
  const anniv = (y, m, d) => { let dn = dayNum(y, m, d); if (dparts(dn).m !== m) dn = dayNum(y, m, 28); return dn; }; // Feb 29 -> Feb 28 in non-leap years
  const T0 = todayNum();

  /* ===================== Korea-specific: nearest real occasion (top bar + final call to action) ===================== */
  (() => {
    const y = dparts(T0).y; let best = null;
    LK.occasions.forEach(o => {
      let dn = dayNum(y, o.m, o.d); if (dn < T0) dn = dayNum(y + 1, o.m, o.d);
      if (!best || dn < best.dn) best = { o, dn, left: dn - T0 };
    });
    if (!best) return;
    const { o, left } = best;
    const top = $('#topOcc'), fin = $('[data-occ-final]');
    if (top) top.textContent = left === 0 ? `오늘은 ${o.name}! 지금 만들어도 오늘 안에 링크로 보낼 수 있어요.` : `${o.name}까지 D-${left}. 당일에도 10분이면 완성돼요.`;
    if (fin) fin.textContent = left === 0 ? `오늘은 ${o.name}, 지금 만들어도 늦지 않았어요. ` : `${o.name}까지 ${left}일 남았어요. `;
  })();

  /* ===================== Korea-specific: anniversary calculator (100일 단위, 22일, 50일, 주년) ===================== */
  (() => {
    const form = $('#calcForm'); if (!form) return;
    const input = $('#calcDate'), err = $('#calcErr'), card = $('#calcCard');
    const elToday = $('#cToday'), elName = $('#cName'), elDday = $('#cDday'), elDate = $('#cDate'), elLive = $('#cLive'),
          elList = $('#cList'), ring = $('#cRing'), cta = $('#cCta');
    const CIRC = 2 * Math.PI * 52;
    let liveTimer = null, target = null, cardVisible = false;
    input.max = iso(T0);

    const milestones = (S, T) => {
      const out = [], n = T - S + 1;
      [22, 50].forEach(d => out.push({ dn: S + d - 1, label: d + '일' }));
      for (let k = 100; k <= Math.max(n + 1200, 1100); k += 100) out.push({ dn: S + k - 1, label: k + '일', big: k % 1000 === 0 });
      const s = dparts(S);
      for (let y = 1; y <= Math.max(3, dparts(T).y - s.y + 3); y++) out.push({ dn: anniv(s.y + y, s.m, s.d), label: y + '주년', big: true });
      out.sort((a, b) => a.dn - b.dn || (b.big ? 1 : 0) - (a.big ? 1 : 0));
      const merged = [];
      out.forEach(m => { const last = merged[merged.length - 1]; if (last && last.dn === m.dn) { last.label += ' · ' + m.label; last.big = last.big || m.big; } else merged.push({ dn: m.dn, label: m.label, big: m.big }); });
      return merged;
    };
    const ddayTxt = (d) => d === 0 ? 'D-DAY' : 'D-' + d;
    const animateNum = (el, to, prefix) => {
      if (reduce) { el.textContent = prefix + to.toLocaleString('ko-KR'); return; }
      let t0 = null;
      requestAnimationFrame(function step(t) { if (!t0) t0 = t; const k = Math.min(1, (t - t0) / 800); el.textContent = prefix + Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('ko-KR'); if (k < 1) requestAnimationFrame(step); });
    };
    // a real countdown to the milestone day (local midnight); it only ticks while the card is on screen
    const tickLive = () => {
      clearTimeout(liveTimer);
      if (target === null) return;
      const p = dparts(target), ms = new Date(p.y, p.m - 1, p.d).getTime() - Date.now();
      if (ms <= 0) { elLive.textContent = '바로 오늘이에요! 지금 만들어 보내도 충분해요'; return; }
      const s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
      elLive.textContent = '남은 시간 ' + (dd ? dd + '일 ' : '') + pad2(hh) + ':' + pad2(mm) + ':' + pad2(ss);
      if (cardVisible && !document.hidden) liveTimer = setTimeout(tickLive, 1000);
    };
    watch(card, v => { cardVisible = v; tickLive(); }, { threshold: 0 });
    document.addEventListener('visibilitychange', tickLive);

    const run = (S) => {
      const T = todayNum(), n = T - S + 1;
      const ms = milestones(S, T); let next = null, prev = S; const after = [];
      ms.forEach(m => { if (m.dn >= T) { if (!next) next = m; else if (after.length < 3) after.push(m); } else prev = Math.max(prev, m.dn); });
      const left = next.dn - T;
      animateNum(elToday, n, 'D+');
      elName.textContent = next.label;
      elDday.textContent = ddayTxt(left);
      elDate.textContent = fmtDate(next.dn, true);
      elList.innerHTML = after.map(m => '<li><b>' + m.label + '</b><span>' + fmtDate(m.dn, true) + ' · ' + ddayTxt(m.dn - T) + '</span></li>').join('');
      const frac = next.dn === prev ? 1 : (T - prev) / (next.dn - prev);
      ring.style.strokeDashoffset = CIRC;
      card.setAttribute('data-state', 'done');
      requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.strokeDashoffset = CIRC * (1 - Math.max(0.03, Math.min(1, frac))); }));
      $('span', cta).textContent = left === 0 ? '오늘 ' + next.label + ', 지금 보낼 회고 만들기' : next.label.split(' · ')[0] + '에 보낼 회고 만들기';
      target = next.dn; tickLive();
      card.setAttribute('data-next', next.label); card.setAttribute('data-next-date', iso(next.dn)); card.setAttribute('data-today-n', n);
    };
    const submit = () => {
      const S = parseIso(input.value);
      err.hidden = true;
      if (S === null || S > todayNum() || S < dayNum(1950, 1, 1)) { card.setAttribute('data-state', 'empty'); target = null; }
      if (S === null) { err.textContent = '사귄 날을 선택해 주세요.'; err.hidden = false; return; }
      if (S > todayNum()) { err.textContent = '아직 오지 않은 날짜예요. 사귄 날은 오늘이거나 그 이전이어야 해요.'; err.hidden = false; return; }
      if (S < dayNum(1950, 1, 1)) { err.textContent = '날짜를 다시 확인해 주세요.'; err.hidden = false; return; }
      run(S);
      if (innerWidth < 900) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    };
    form.addEventListener('submit', e => { e.preventDefault(); submit(); });
    input.addEventListener('change', () => { if (input.value) submit(); });
    $$('[data-eg]').forEach(b => b.addEventListener('click', () => { input.value = iso(todayNum() - (+b.dataset.eg - 1)); submit(); }));
    LK._calc = { milestones, parseIso, iso, run };
  })();

  $('#year').textContent = new Date().getFullYear();
})();
