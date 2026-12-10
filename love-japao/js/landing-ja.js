/* Love Cupido — 日本向けランディング（index.html 専用）
   ブラジル版の js/main.js をもとに、日本向けの設定・文言・記念日カレンダーを加えたものです。
   価格・リンク・表示の切り替えは、すべて下の CONFIG だけで変更できます（HTML に価格は書いていません）。 */
const CONFIG = {
  BUILDER_URL: 'criar.html',                    // 作成画面（同じフォルダの criar.html）
  PLAN_ID: 'sempre',                            // 作成画面に渡すプランID（&plano=）
  LANG: 'ja',                                   // 作成画面に渡す言語（&lang=）
  DEFAULT_PRODUCT: 'retro',                     // 商品を指定しないCTAの既定（日本語対応ずみの「ふりかえり」）
  CURRENCY: 'JPY',
  TAX_INCLUDED: true,                           // 総額表示（税込）
  ONE_TIME: true,                               // 買い切り（月額なし）
  BOOK_JA_READY: false,                         // 絵本の日本語版が完成したら true に
  GUARANTEE: '',                                // 返金保証の文言（空のあいだは「準備中」の表示）
  MAKE_MINUTES: 10,                             // 作成時間の目安（分）
  SAMPLE_START: [2023, 3, 14, 21, 30],          // 見本のふたり（ゆい & はると）のはじまり
  EVENTS: [                                     // 毎年の行事（月・日）
    { name: 'バレンタインデー', m: 2, d: 14 },
    { name: 'ホワイトデー', m: 3, d: 14 },
    { name: 'クリスマスイブ', m: 12, d: 24 },
  ],
  /* 料金はここだけ（円・税込）。景品表示法に配慮し、「通常価格」の二重価格表示はしません。
     比較に使うのは「単品2つの合計」だけです。 */
  PLANS: [
    { id: 'sempre', name: 'ずっと公開', kicker: 'シンプルな買い切り', icon: 'infinity', featured: true,
      desc: 'ずっと公開されて、ふたりと一緒に育ちます。写真もお手紙も、あとから足せます。',
      specs: [['公開期間', 'ずっと'], ['内容の編集', 'いつでも'], ['QRコード', '標準']],
      price: { retro: 980, livro: 980, both: 1480 } },
  ],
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
  // The entrances wait for the web fonts (1.1 s at most), so a headline is never seen changing typeface mid-fade.
  // If the fonts are slower than that, the metric-matched fallbacks in style.css keep every line where it is.
  const fontsReady = (document.fonts && document.fonts.load)
    ? Promise.race([
        Promise.all(['800 1em "Shippori Mincho B1"', '700 1em "Shippori Mincho B1"', '600 1em "Klee One"', '400 1em "Noto Sans JP"', '700 1em "Noto Sans JP"'].map(f => document.fonts.load(f))),
        new Promise(res => setTimeout(res, 1100))
      ]).catch(() => {})
    : Promise.resolve();
  fontsReady.then(() => $$('.reveal').forEach(el => revealIO.observe(el)));

  /* Flipbook */
  const book = $('#flipBook');
  if (book) {
    const leaves = $$('.leaf', book);
    const spreads = [
      ['表紙', '金色のイラストにかこまれた、ふたりの写真。名前と、はじまりの日が入ります。表紙の色と書体は選べます。'],
      ['献辞と最初の章', 'あなたが書く献辞と、ふたりの出会いの物語。あの日の写真もいっしょに。'],
      ['ふたりの場所と手紙', 'ふたりの思い出の場所と、気持ちを思いきり書ける手紙のページ。'],
      ['約束とサウンドトラック', 'ふたりの約束と、ページをめくるあいだ流れるプレイリスト。'],
      ['日数のカウントと、つづき', 'ふたりで過ごした日数が自動で増えていくカウンターと、いつでも足せる新しいページ。'],
      ['裏表紙', 'ひとまず、おしまい。受け取った人は、何度でもめくり直せます。']
    ];
    // Phones show one page at a time (.flip__stage in style.css pans to it), so there a step is a page, not a spread.
    const singles = [
      ['表紙', '金色のイラストにかこまれた、ふたりの写真。名前と日付が入ります。'],
      ['献辞', 'あなたの書いた献辞から、絵本がはじまります。'],
      ['最初の章', 'ふたりの出会いの物語。あの日の写真もいっしょに。'],
      ['ふたりの場所', 'ふたりの思い出の場所を、ひとつずつ。'],
      ['手紙', '気持ちを思いきり書ける、手紙のページ。'],
      ['ふたりの約束', 'ふたりの約束を、そのページだけに。'],
      ['サウンドトラック', 'ページをめくるあいだ流れる、ふたりのプレイリスト。'],
      ['日数のカウント', 'ふたりで過ごした日数が、自動で増えていきます。'],
      ['つづき', '絵本はひらいたまま。新しいページをあとから足せます。'],
      ['裏表紙', 'ひとまず、おしまい。いつでも、めくり直せます。']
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
        b.setAttribute('aria-label', `${s[0]} へ移動`);
        b.addEventListener('click', () => go(i));
        dots.appendChild(b);
      });
      $('#flipTotal').textContent = String(items().length).padStart(2, '0');
    };

    // live day counter
    const start = new Date(2023, 2, 14);
    const days = Math.max(1, Math.floor((Date.now() - start) / 864e5));
    const dEl = $('[data-days]', book);
    if (dEl) dEl.textContent = days.toLocaleString('ja-JP');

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

  /* 料金とプラン：CONFIG.PLANS だけが名前と価格の出どころです（HTML・JS に価格は直接書きません） */
  const PL = window.LCGiftPlans || null;   // js/gift/plans.js が価格の唯一の出どころ（読み込めない時だけ CONFIG.PLANS を使う）
  const yen = (v) => PL && PL.fmt ? PL.fmt(v) : '¥' + Number(v).toLocaleString('ja-JP');
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PROD_LABEL = { livro: '絵本', retro: 'ふりかえり', both: 'セット' };
  const PLAN_ICON = { clock: 'i-clock', infinity: 'i-infinity', gift: 'i-gift' };
  const taxWord = CONFIG.TAX_INCLUDED ? '税込' : '税別';
  const planList = (PL && Array.isArray(PL.plans) && PL.plans.length ? PL.plans : CONFIG.PLANS).filter(p => p && p.id && p.price);
  const priceOf = (p, prod) => (p && p.price && typeof p.price[prod] === 'number') ? p.price[prod] : null;
  const minPrice = (prods) => {
    const all = [];
    planList.forEach(p => prods.forEach(k => { const v = priceOf(p, k); if (v != null) all.push(v); }));
    return all.length ? Math.min(...all) : null;
  };
  // 作成画面へのリンク（BUILDER_URL は1か所だけ）。?produto=retro|livro|both&plano=sempre&lang=ja
  const createHref = (prod, plan) => {
    const base = CONFIG.BUILDER_URL, sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}produto=${encodeURIComponent(prod || CONFIG.DEFAULT_PRODUCT)}&plano=${encodeURIComponent(plan || CONFIG.PLAN_ID)}&lang=${encodeURIComponent(CONFIG.LANG)}`;
  };
  $$('a[href^="criar.html"]').forEach(a => {
    const q = new URL(a.getAttribute('href'), 'http://x/').searchParams;
    a.href = createHref(q.get('produto'), q.get('plano'));
  });

  const fromAll = minPrice(['livro', 'retro']);
  if (fromAll != null) {
    $$('[data-from-short]').forEach(el => { el.innerHTML = `<span>${yen(fromAll)}（${taxWord}）から</span>`; });
    $$('[data-from-line]').forEach(el => { el.textContent = `。料金は${yen(fromAll)}（${taxWord}）からです。`; });
    const fl = minPrice(['livro']), fr = minPrice(['retro']), fb = minPrice(['both']);
    const p0 = planList.find(x => x.id === CONFIG.PLAN_ID) || planList[0];
    const sum = (priceOf(p0, 'retro') || 0) + (priceOf(p0, 'livro') || 0), both = priceOf(p0, 'both');
    const parts = [];
    if (fr != null) parts.push(`ふりかえりが${yen(fr)}`);
    if (fl != null) parts.push(`絵本が${yen(fl)}`);
    if (fb != null) parts.push(`セットが${yen(fb)}`);
    $$('[data-faq-price]').forEach(el => { el.textContent = parts.length ? `${parts.join('、')}です（すべて${taxWord}）。${both != null && sum > both ? `セットは、単品ふたつの合計${yen(sum)}より${yen(sum - both)}おトクです。` : ''}` : ''; });
    if (both != null && sum > both) $$('[data-both-line]').forEach(el => { el.textContent = `セットなら${yen(both)}。単品ふたつの合計${yen(sum)}より${yen(sum - both)}おトクです。`; });
  }
  $$('[data-tax]').forEach(el => { el.textContent = CONFIG.TAX_INCLUDED ? '表示価格はすべて税込です。' : '表示価格は税別です。'; });
  $$('[data-make-min]').forEach(el => { el.textContent = CONFIG.MAKE_MINUTES; });
  if (!CONFIG.ONE_TIME) {
    $$('[data-onetime-line],[data-onetime-stat]').forEach(el => { el.textContent = 'お支払いについては、購入画面でご確認ください。'; });
    $$('[data-onetime-faq]').forEach(el => { const d = el.closest('details'); if (d) d.remove(); });
  }
  if (CONFIG.BOOK_JA_READY) {
    $$('[data-book-soon],[data-book-soon-fine]').forEach(el => el.remove());
    $$('[data-book-faq]').forEach(el => { el.textContent = 'はい。絵本も日本語でお届けします。'; });
  }
  // 返金保証：文言が決まるまでは「準備中」の表示のまま
  if (CONFIG.GUARANTEE) $$('[data-guarantee],#guarText').forEach(el => { el.textContent = CONFIG.GUARANTEE; });

  // プランのカード（CONFIG.PLANS から描画。プランを足してもこのページは触らなくてよい）
  const plansEl = $('#plans');
  const planCard = (p) => {
    const featured = !!p.featured;
    const specs = (p.specs || []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(p.id)}">
        <span class="hanko hanko--plan" aria-hidden="true">お<br>得</span>
        <p class="plan__kicker">${featured ? '<svg class="ic"><use href="#i-heart"/></svg> ' : ''}<span>${esc(p.kicker || '')}</span></p>
        <h3 class="plan__name"><span class="plan__ic"><svg class="ic"><use href="#${PLAN_ICON[p.icon] || 'i-heart'}"/></svg></span> <span>${esc(p.name)}</span></h3>
        <p class="plan__desc">${esc(p.desc || '')}</p>
        ${specs ? `<dl class="plan__specs">${specs}</dl>` : ''}
        ${p.warn ? `<p class="plan__warn">${esc(p.warn)}</p>` : ''}
        ${p.extra ? `<p class="plan__extra"><svg class="ic"><use href="#i-print"/></svg> <span>${esc(p.extra)}</span></p>` : ''}
        <p class="plan__soon plan__warn" data-book-soon hidden>絵本は日本語版を準備中です。</p>
        <div class="plan__price">
          <div><p class="plan__was"><s data-f="old"></s> <em class="plan__off" data-f="off"></em></p><p><b data-f="price">&nbsp;</b><small>（${taxWord}）</small></p></div>
          <p class="plan__pay"><b>買い切り</b><span data-f="parcel">月額なし</span></p>
        </div>
        <a href="${createHref('retro', p.id)}" class="btn ${featured ? 'btn--primary btn--shine' : 'btn--outline'} btn--block" data-create="${esc(p.id)}"><span><span data-pname>ふりかえり</span>を作る</span> <svg class="ic"><use href="#i-arrow"/></svg></a>
      </article>`;
  };
  if (plansEl && planList.length) {
    plansEl.innerHTML = planList.map(planCard).join('');
    plansEl.style.setProperty('--n', planList.length);
  }
  let planProduct = 'retro';
  const paintPlans = (animate) => {
    $$('.plan', plansEl).forEach(card => {
      const p = planList.find(x => x.id === card.dataset.plan);
      const v = priceOf(p, planProduct);
      const show = v != null;
      card.classList.toggle('is-na', !show);
      const b = $('[data-f="price"]', card);
      if (b) {
        b.textContent = show ? yen(v) : '—';
        if (animate) { b.classList.remove('is-swap'); void b.offsetWidth; b.classList.add('is-swap'); }
      }
      // 比較に使うのは「単品ふたつの本当の合計」だけ（架空の通常価格は使いません）
      const sum = (priceOf(p, 'retro') || 0) + (priceOf(p, 'livro') || 0);
      const hasSave = planProduct === 'both' && show && sum > v;
      const s = $('[data-f="old"]', card), off = $('[data-f="off"]', card);
      if (s) s.textContent = hasSave ? `単品ふたつの合計 ${yen(sum)}` : '';
      if (off) off.textContent = hasSave ? `${yen(sum - v)}おトク` : '';
      card.classList.toggle('has-hanko', hasSave);
      const par = $('[data-f="parcel"]', card); if (par && show) par.textContent = '月額なし';
      $$('[data-pname]', card).forEach(el => { el.textContent = PROD_LABEL[planProduct]; });
      const soon = $('.plan__soon', card); if (soon) soon.hidden = CONFIG.BOOK_JA_READY || planProduct === 'retro';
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
  setPlanProduct('retro', false);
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

  /* お問い合わせ窓口は準備中：メール送信はせず、案内だけ出す */
  $('#askForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#askInput');
    if (!input.value.trim()) { input.focus(); return; }
    input.value = '';
    showToast('お問い合わせ窓口は準備中です。公開前に、ご案内を掲載します。');
  });

  /* Product demos: one reversible "focus" state per card.
     .is-playing is set on hover/focus (desktop) or while the demo is in view (touch); CSS keys every motion off it.
     Nothing is restarted or torn down: the film resumes where it paused, the book closes as the exact reverse of its opening. */
  const countUp = (el, ms = 1100) => {
    const to = +el.dataset.countTo; const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('ja-JP'); if (k < 1) requestAnimationFrame(tick); };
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
    const titles = ['表紙', '献辞と目次', 'あなたへの手紙', 'あの夜の空', 'ふたりの場所', '日数のカウント'];
    const pages = ['表紙', 'p.2', 'p.4', 'p.6', 'p.8', 'p.10'];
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
    const titles = ['写真でたどる歩み', '心に残った瞬間', 'はじまりの日クイズ', 'はじまりの夜の月', 'ふたりの数字'];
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

  /* Days together (Bia & Léo, since 14/03/2023), shown in the stories mockups */
  const daysTogether = Math.max(1, Math.floor((Date.now() - new Date(2023, 2, 14)) / 864e5));
  $$('[data-days-live]').forEach(el => { el.textContent = daysTogether.toLocaleString('ja-JP'); });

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
    heroCta.href = createHref(show);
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
    x.type = 'button'; x.className = 'demo__close'; x.setAttribute('aria-label', '見本を閉じる');
    x.innerHTML = '<svg class="ic"><use href="#i-close"/></svg>';
    x.addEventListener('click', () => { f.remove(); x.remove(); screen.classList.remove('is-live'); btn.focus(); });
    screen.append(f, x);
    screen.classList.add('is-live');
    f.addEventListener('load', () => screen.classList.add('is-loaded'), { once: true });
  }));

  $('#year').textContent = new Date().getFullYear();


  /* ======================================================================
     日本向け：実際の日付のカウントダウン、記念日カレンダー、はんこ
     ====================================================================== */
  const DAY = 864e5;
  const nf = (n) => Number(n).toLocaleString('ja-JP');
  const DOW = ['日', '月', '火', '水', '木', '金', '土'];
  const mid = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = (a, b) => Math.round((mid(a) - mid(b)) / DAY);
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
  const addMonths = (d, k) => {                                          // 末日に丸める（1/31 → 2/28）
    const y = d.getFullYear(), m = d.getMonth() + k;
    const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
    return new Date(yy, mm, Math.min(d.getDate(), lastDay(yy, mm)));
  };
  const parseYmd = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  };
  const jdate = (d) => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${DOW[d.getDay()]}）`;
  const nextYearly = (m, d, today) => {
    let y = today.getFullYear();
    const at = (yy) => new Date(yy, m - 1, Math.min(d, lastDay(yy, m - 1)));
    if (at(y) < mid(today)) y++;
    return at(y);
  };
  function ymdSpan(start, today) {
    let months = (today.getFullYear() - start.getFullYear()) * 12 + today.getMonth() - start.getMonth();
    if (addMonths(start, months) > today) months--;
    return { y: Math.floor(months / 12), m: months % 12, d: diffDays(today, addMonths(start, months)) };
  }
  /* start = 付き合った日（1日目）、today = 今日。次の「Nか月」「N00日」「N周年」と、行事・誕生日を日付順に */
  function calc(startStr, todayStr, bday) {
    const start = typeof startStr === 'string' ? parseYmd(startStr) : startStr;
    const today = mid(todayStr ? (typeof todayStr === 'string' ? parseYmd(todayStr) : todayStr) : new Date());
    if (!start) return { error: '日付を正しく入力してください。' };
    if (start > today) return { error: '未来の日付です。付き合った日を入れてください。' };
    if (start.getFullYear() < 1900) return { error: '日付を正しく入力してください。' };
    const dayN = diffDays(today, start) + 1;
    const list = [];
    let k = 1;
    while (true) { const d = addMonths(start, k); if (d >= today && k % 12 !== 0) { list.push({ kind: 'month', name: `${k}か月記念日`, date: d }); break; } k++; }
    const n100 = Math.max(100, Math.ceil(dayN / 100) * 100);
    list.push({ kind: 'hundred', name: `${nf(n100)}日記念日`, date: addDays(start, n100 - 1) });
    let y = 1;
    while (addMonths(start, 12 * y) < today) y++;
    list.push({ kind: 'year', name: `${y}周年記念日`, date: addMonths(start, 12 * y) });
    CONFIG.EVENTS.forEach((e) => list.push({ kind: 'event', name: e.name, date: nextYearly(e.m, e.d, today) }));
    if (bday && bday.m && bday.d) list.push({ kind: 'birthday', name: '相手の誕生日', date: nextYearly(+bday.m, +bday.d, today) });
    list.forEach((it) => { it.left = diffDays(it.date, today); });
    list.sort((a, b) => a.left - b.left || (a.kind === 'event') - (b.kind === 'event'));
    return { dayN, span: ymdSpan(start, today), list, today };
  }
  function nextEvent(today = new Date()) {
    return CONFIG.EVENTS.map((e) => { const date = nextYearly(e.m, e.d, today); return { name: e.name, date, left: diffDays(date, today) }; })
      .sort((a, b) => a.left - b.left)[0];
  }

  /* 実際の行事日から：トップバーと最後のCTA（サービス開始前の架空の期限などは使いません） */
  (() => {
    const ev = nextEvent();
    const when = ev.left === 0 ? `今日は<b>${ev.name}</b>です。` : `<b>${ev.name}</b>まで、あと<b>${ev.left}</b>日。`;
    const tb = $('#topbarEvent'); if (tb) tb.innerHTML = `${when}写真がそろえば、${CONFIG.MAKE_MINUTES}分ほどで作れます。`;
    const fe = $('#finalEvent');
    if (fe) fe.innerHTML = ev.left === 0 ? `今日は${ev.name}。今からでも、間に合います。` : `${ev.name}（${ev.date.getMonth() + 1}月${ev.date.getDate()}日）まで、あと<b>${ev.left}日</b>。`;
  })();

  /* 記念日カレンダー */
  (() => {
    const form = $('#calc'); if (!form) return;
    const inp = $('#calcStart'), bm = $('#calcBm'), bd = $('#calcBd');
    const err = $('#calcErr'), days = $('#calcDays'), nEl = $('#calcN'), ymdEl = $('#calcYmd');
    const ring = $('#calcRing'), lab = $('#nextLabel'), leftEl = $('#nextLeft'), dateEl = $('#nextDate');
    const clock = $('#nextClock'), list = $('#calcList'), msg = $('#calcMsg');
    const C = 2 * Math.PI * 52;
    ring.style.strokeDasharray = String(C);
    for (let m = 1; m <= 12; m++) bm.add(new Option(`${m}月`, m));
    const fillDays = () => {
      const keep = bd.value, max = bm.value ? lastDay(2024, bm.value - 1) : 31;
      bd.length = 1; for (let d = 1; d <= max; d++) bd.add(new Option(`${d}日`, d));
      if (keep && keep <= max) bd.value = keep;
    };
    fillDays();
    const t0d = new Date();
    inp.max = `${t0d.getFullYear()}-${String(t0d.getMonth() + 1).padStart(2, '0')}-${String(t0d.getDate()).padStart(2, '0')}`;
    inp.min = '1950-01-01';

    let target = null, clockT = 0, lastN = 0;
    const tick = () => {
      clearTimeout(clockT);
      if (!target) { clock.textContent = ''; return; }
      const ms = target - Date.now();
      if (ms <= 0) { clock.textContent = ''; return; }
      const s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), mi = Math.floor((s % 3600) / 60), se = s % 60;
      clock.textContent = `当日0時まで ${dd ? dd + '日 ' : ''}${h}時間 ${String(mi).padStart(2, '0')}分 ${String(se).padStart(2, '0')}秒`;
      if (!document.hidden) clockT = setTimeout(tick, 1000);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    const showNext = (it, span) => {
      lab.textContent = it.name;
      leftEl.textContent = it.left === 0 ? '0' : nf(it.left);
      dateEl.textContent = it.left === 0 ? '今日です！' : jdate(it.date);
      const frac = it.left === 0 ? 1 : Math.max(0.04, 1 - it.left / span);
      ring.style.strokeDashoffset = String(C * (1 - frac));
      target = it.left > 0 ? it.date.getTime() : null; tick();
    };
    const paintList = (items) => {
      list.innerHTML = items.slice(0, 6).map((it, k) => `<li class="${k === 0 ? 'is-top' : ''}${it.left === 0 ? ' is-today' : ''}">
        <span class="m__name">${it.name}</span><span class="m__date">${jdate(it.date)}</span>
        <span class="m__left">${it.left === 0 ? '今日' : `あと${nf(it.left)}<small>日</small>`}</span></li>`).join('');
    };
    const animateNum = (el, a, b) => {
      const t0 = performance.now(), dur = 900;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = nf(Math.round(a + (b - a) * e)); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const render = () => {
      err.hidden = true;
      const b = bm.value && bd.value ? { m: bm.value, d: bd.value } : null;
      if (!inp.value) {                                                   // 入力前：行事（と誕生日）だけ
        days.hidden = true;
        const today = mid(new Date());
        const evs = CONFIG.EVENTS.map((e) => ({ name: e.name, date: nextYearly(e.m, e.d, today) }));
        if (b) evs.push({ name: '相手の誕生日', date: nextYearly(+b.m, +b.d, today) });
        evs.forEach((e) => { e.left = diffDays(e.date, today); });
        evs.sort((a, c) => a.left - c.left);
        showNext(evs[0], 365); paintList(evs); msg.textContent = '';
        return;
      }
      const r = calc(inp.value, null, b);
      if (r.error) { err.textContent = r.error; err.hidden = false; days.hidden = true; list.innerHTML = ''; return; }
      days.hidden = false;
      const from = lastN && !reduce ? lastN : 0; lastN = r.dayN;
      if (reduce) nEl.textContent = nf(r.dayN); else animateNum(nEl, from, r.dayN);
      const sp = r.span, parts = [];
      if (sp.y) parts.push(sp.y + '年');
      if (sp.m) parts.push(sp.m + 'か月');
      if (sp.d || !parts.length) parts.push(sp.d + '日');
      ymdEl.textContent = r.dayN === 1 ? '今日が、付き合った日です' : `${parts.join('')}、一緒に過ごしています`;
      const top = r.list[0];
      showNext(top, top.kind === 'month' ? 31 : top.kind === 'hundred' ? 100 : 365);
      paintList(r.list);
      msg.textContent = top.left === 0 ? `今日は${top.name}。今夜のうちに、物語にして贈れます。`
        : top.left <= 3 ? `${top.name}まであと${top.left}日。写真がそろえば、${CONFIG.MAKE_MINUTES}分ほどで作れます。`
        : `${top.name}まであと${top.left}日。思い出の写真を選ぶ時間も、じゅうぶんあります。`;
    };
    inp.addEventListener('change', render);
    inp.addEventListener('input', () => { if (parseYmd(inp.value)) render(); });
    bm.addEventListener('change', () => { fillDays(); render(); });
    bd.addEventListener('change', render);
    form.addEventListener('submit', e => { e.preventDefault(); render(); });
    render();
  })();

  window.LCJA = { CONFIG, calc, nextEvent, createHref };
})();
