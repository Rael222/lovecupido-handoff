/* Love Cupido · criar.html · gift editor
   Flow: choose the gift → names → day one (date, time, city) → song → photos → letter → secret word → ready
   (optional chapters pre-filled) → preview / checkout. One question per screen, autosave,
   pick up where you left off. Depends on: config.js, derive.js, adapter.js, store.js, ui.js. */
(function () {
  'use strict';
  const C = window.LCGiftConfig, G = window.LCGiftDerive, S = window.LCGiftStore, U = window.LCGiftUI;
  const { $, $$, esc, icon } = U;
  const ROOT = new URL('./', location.href).href;

  const STEPS = [
    { id: 'product', part: 0, hash: 'presente' },
    { id: 'names', part: 1, hash: 'nomes' },
    { id: 'start', part: 1, hash: 'dia-1' },
    { id: 'song', part: 1, hash: 'musica' },
    { id: 'photos', part: 2, hash: 'fotos' },
    { id: 'letter', part: 2, hash: 'carta' },
    { id: 'secret', part: 2, hash: 'palavra' },
    { id: 'ready', part: 3, hash: 'pronto' },
  ];
  const PARTS = { 1: ['names', 'start', 'song'], 2: ['photos', 'letter', 'secret'], 3: ['ready'] };
  const stepIndex = (id) => STEPS.findIndex((s) => s.id === id);

  let draft = null;          // { id, config, step, ... }
  let pending = null;        // produto escolhido antes de existir rascunho
  let stepId = 'product';
  let liveTimer = null;
  const photoURL = {};       // id → URL exibível

  const stage = $('#cr-stage'), nextBtn = $('#cr-next'), altBtn = $('#cr-alt'), hint = $('#cr-hint');
  const cfg = () => draft.config;
  const prod = () => C.PRODUCTS[(draft ? cfg().product : pending) || 'both'];
  const toName = () => (draft && cfg().couple.to.trim()) || 'the one you love';
  const fromName = () => (draft && cfg().couple.from.trim()) || 'you';

  /* ------------------------------------------------------------------ salvar */
  const savedEl = $('#cr-saved');
  let savedT;
  S.on('saved', () => {
    savedEl.innerHTML = `${icon('check')}<span>Saved</span>`; savedEl.classList.add('is-on');
    clearTimeout(savedT); savedT = setTimeout(() => savedEl.classList.remove('is-on'), 1800);
  });
  S.on('error', (e) => U.toast(e.message));
  function changed(opts) {
    if (!draft) return;
    S.saveSoon(draft);
    if (!opts || opts.cta !== false) updateCTA();
  }

  /* ------------------------------------------------------------------ fotos: URLs */
  async function urlFor(p) {
    if (!p) return '';
    if (photoURL[p.id]) return photoURL[p.id];
    const u = await S.resolveURL(p, ROOT);
    photoURL[p.id] = u;
    return u;
  }
  function paintImgs(scope) {
    $$('[data-photo-id]', scope || document).forEach(async (el) => {
      const p = cfg().photos.find((x) => x.id === el.dataset.photoId);
      if (!p) return;
      const u = await urlFor(p);
      if (el.tagName === 'IMG') { if (el.src !== u) el.src = u; } else el.style.backgroundImage = `url("${u}")`;
      if (el.dataset.focus !== undefined) el.style[el.tagName === 'IMG' ? 'objectPosition' : 'backgroundPosition'] = `${p.focus.x}% ${p.focus.y}%`;
    });
  }

  /* ------------------------------------------------------------------ navegação */
  function goTo(id, opts) {
    opts = opts || {};
    const prevIdx = stepIndex(stepId), idx = stepIndex(id);
    stepId = id;
    clearInterval(liveTimer); liveTimer = null;
    if (draft && id !== 'product') { draft.step = id; S.saveSoon(draft, 0); }
    document.body.classList.toggle('is-intro', id === 'product');
    stage.innerHTML = '';
    const el = RENDER[id]();
    el.classList.add('cr-step');
    if (!opts.instant) el.classList.add(idx < prevIdx ? 'is-enter-back' : 'is-enter');
    stage.appendChild(el);
    el.addEventListener('animationend', () => el.classList.remove('is-enter', 'is-enter-back'), { once: true });
    if (draft) paintImgs(el);
    updateProgress(); updateCTA();
    if (opts.push !== false) {
      const url = new URL(location.href); url.hash = STEPS[idx].hash;
      if (draft) url.searchParams.set('d', draft.id);
      history[opts.replace ? 'replaceState' : 'pushState']({ step: id }, '', url);
    }
    if (!opts.noFocus) {
      const h = $('.cr-title', el); if (h) h.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: U.reduceMotion() ? 'auto' : 'smooth' });
    }
  }
  addEventListener('popstate', (e) => {
    const st = e.state && e.state.step;
    const want = st || (STEPS.find((s) => '#' + s.hash === location.hash) || {}).id || 'product';
    if (want !== 'product' && !draft) return;
    goTo(want, { push: false });
  });
  function updateProgress() {
    const st = STEPS[stepIndex(stepId)];
    $$('#cr-progress li').forEach((li) => {
      const part = +li.dataset.part;
      const steps = PARTS[part];
      let f = 0;
      if (st.part > part) f = 1;
      else if (st.part === part) f = (steps.indexOf(stepId) + 1) / steps.length;
      $('i', li).style.transform = `scaleX(${f})`;
      li.classList.toggle('is-current', st.part === part);
      li.toggleAttribute('aria-current', st.part === part);
    });
  }
  function errors() {
    if (stepId === 'product') return (draft || pending) ? [] : [{ k: 'product', msg: 'Pick one of the gifts to get started.' }];
    if (stepId === 'ready') return C.validate(cfg()).errors;
    return C.validateStep(cfg(), stepId);
  }
  function updateCTA() {
    const errs = errors();
    const label = stepId === 'product' ? (draft ? 'Continue' : 'Get started') : stepId === 'ready' ? 'Choose a plan' : stepId === 'secret' ? 'See your finished gift' : 'Continue';
    $('span', nextBtn).textContent = label;
    nextBtn.setAttribute('aria-disabled', errs.length ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = errs.length ? errs[0].msg : stepId === 'ready' ? 'You only pay after you see the preview and choose a plan.' : '';
    altBtn.hidden = stepId !== 'ready';
    if (stepId === 'ready') altBtn.innerHTML = `${icon('eye')} See preview`;
  }
  nextBtn.addEventListener('click', () => {
    const errs = errors();
    if (errs.length) {
      hint.textContent = errs[0].msg; hint.classList.add('is-error');
      const f = errs[0].k && $(`[data-k="${errs[0].k}"]`, stage);
      if (f) { const fld = f.closest('.cr-field'); if (fld) fld.classList.add('is-invalid'); f.focus(); }
      nextBtn.classList.remove('cr-shake'); void nextBtn.offsetWidth; nextBtn.classList.add('cr-shake');
      if (errs[0].step && errs[0].step !== stepId && stepId === 'ready') goTo(errs[0].step);
      return;
    }
    if (stepId === 'product') {
      if (!draft) startDraft(pending);
      goTo('names'); return;
    }
    if (stepId === 'ready') { S.flush(draft); let plan = ''; try { plan = sessionStorage.getItem('lc.gift.v1.plan') || ''; } catch (er) { plan = ''; } location.href = 'checkout.html?d=' + encodeURIComponent(draft.id) + (plan ? '&plano=' + encodeURIComponent(plan) : ''); return; }
    if (stepId === 'secret') C.prefillChapters(cfg());
    goTo(STEPS[stepIndex(stepId) + 1].id);
  });
  altBtn.addEventListener('click', openPreview);
  $('#cr-back').addEventListener('click', () => {
    const i = stepIndex(stepId);
    if (i <= 0) { location.href = 'index.html'; return; }
    goTo(STEPS[i - 1].id);
  });
  function openPreview() {
    if (!draft) return;
    S.flush(draft); S.handoff(draft);
    window.open('previa.html?d=' + encodeURIComponent(draft.id), '_blank');
  }

  function startDraft(product) {
    const c = C.blank(product || 'both');
    if (new Date().getMonth() >= 10) c.chapters.christmas.on = true;      // November/December: Christmas chapter already on
    draft = S.create(c, 'names');
  }
  function openDraft(d, step) {
    draft = d; S.setCurrent(d.id);
    Object.keys(photoURL).forEach((k) => delete photoURL[k]);
    goTo(step || d.step || 'names', { replace: true });
  }

  /* ------------------------------------------------------------------ form helpers */
  function section(html) { const s = document.createElement('section'); s.innerHTML = html; return s; }
  const kicker = (part) => `<p class="cr-kicker">${icon('heart')} Part ${part} of 3 · ${['', 'The two of you', 'Your memories', 'Done'][part]}</p>`;
  function bindInput(el, getter, setter, opts) {
    el.value = getter() || '';
    el.addEventListener('input', () => {
      setter(el.value);
      const fld = el.closest('.cr-field'); if (fld) fld.classList.remove('is-invalid');
      if (opts && opts.counter) counter(el, opts.counter);
      if (opts && opts.after) opts.after();
      changed();
    });
    if (opts && opts.counter) counter(el, opts.counter);
  }
  function counter(el, max) {
    const c = el.closest('.cr-field').querySelector('.cr-count'); if (!c) return;
    const n = el.value.length; c.textContent = `${U.nf(n)} / ${U.nf(max)}`;
    c.classList.toggle('is-near', n > max * 0.9 && n <= max); c.classList.toggle('is-over', n > max);
  }

  /* combobox de cidade/lugar
     1) built-in list (js/gift/places.js: ~900 places, accent-insensitive, fuzzy, by popularity);
     2) no good match: online search on OpenStreetMap (Nominatim; waits for the person to stop typing, 1 request/s, 4 s max);
     3) still nothing: drop a pin on the map or type the coordinates. None of this blocks saving. */
  const PL = window.LCGiftPlaces;
  const ccName = (() => {
    let dn = null; try { dn = new Intl.DisplayNames(['en-US'], { type: 'region' }); } catch (e) { /* navegador antigo */ }
    return (cc) => { if (!cc) return ''; try { return (dn && dn.of(cc)) || cc; } catch (e) { return cc; } };
  })();
  // search result -> the object stored in the draft ({ name, uf, country, lat, lng, tz }); outside Brazil/US, uf = country name
  const toCity = (p) => ({ name: p.name, uf: (p.cc === 'BR' || p.cc === 'US') ? (p.admin || '') : ccName(p.cc), country: p.cc || '', lat: p.lat, lng: p.lng, tz: p.tz || (PL ? PL.guessTz(p.lat, p.lng, p.cc) : 'America/Sao_Paulo') });
  const ONLINE = new Map();                       // cache of this session's online searches

  /* small map to mark a place: tap marks, drag moves, + / − zoom; known places as reference */
  function pinMap(box, onPin) {
    box.innerHTML = `<div class="cr-pinmap"><canvas aria-label="Map: tap to mark the place" role="img"></canvas>
      <div class="cr-pinmap__zoom"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button></div></div>`;
    const cv = $('canvas', box), g = cv.getContext('2d'), T = 256, D2R = Math.PI / 180;
    const wx = (lng) => (lng + 180) / 360 * T, wy = (lat) => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * D2R); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T; };
    const lngOf = (X) => X / T * 360 - 180, latOf = (Y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / T))) / D2R;
    const st = { X: wx(-98), Y: wy(39), z: 3, pin: null };
    let W = 0, H = 0, raf = 0;
    const size = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width || 320; H = r.height || 220; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const scr = (X, Y) => { const s = Math.pow(2, st.z); return [(X - st.X) * s + W / 2, (Y - st.Y) * s + H / 2]; };
    const draw = () => {
      raf = 0; if (!W) size();
      const s = Math.pow(2, st.z), W0 = window.LCWorld;
      g.fillStyle = '#E7F0F3'; g.fillRect(0, 0, W, H);
      if (W0) {
        for (let k = -1; k <= 1; k++) {
          const ox = (k * T - st.X) * s + W / 2, oy = -st.Y * s + H / 2;
          if (ox + T * s < 0 || ox > W) continue;
          const path = (list) => { g.beginPath(); list.forEach((f) => { for (let i = 0; i < f.length; i += 2) { const x = ox + wx(f[i]) * s, y = oy + wy(f[i + 1]) * s; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }); };
          path(W0.polys); g.fillStyle = '#FBF5EE'; g.fill(); g.strokeStyle = '#CDBBAA'; g.lineWidth = 1; g.stroke();
          path(W0.lakes || []); g.fillStyle = '#E7F0F3'; g.fill(); g.stroke();
        }
      }
      // known places (most popular first; more places the closer you zoom)
      if (PL) {
        const min = st.z < 3.5 ? 9 : st.z < 5 ? 8 : st.z < 6.5 ? 6 : 3, boxes = [];
        g.font = '600 11px Figtree, system-ui, sans-serif'; g.textBaseline = 'middle';
        PL.nearest(latOf(st.Y), lngOf(st.X), { limit: 140, lang: 'en' }).filter((p) => p.pop >= min).sort((a, b) => b.pop - a.pop).slice(0, 40).forEach((p) => {
          const q = scr(wx(p.lng), wy(p.lat)); if (q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) return;
          const w = g.measureText(p.name).width, b = [q[0] - 3, q[1] - 7, q[0] + 8 + w, q[1] + 7];
          if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return; boxes.push(b);
          g.fillStyle = '#9C8A92'; g.beginPath(); g.arc(q[0], q[1], 2.2, 0, 6.3); g.fill();
          g.fillStyle = '#6B5A62'; g.fillText(p.name, q[0] + 5, q[1]);
        });
      }
      if (st.pin) {
        const q = scr(wx(st.pin.lng), wy(st.pin.lat));
        g.fillStyle = '#E11D48'; g.strokeStyle = '#fff'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(q[0], q[1]); g.bezierCurveTo(q[0] - 10, q[1] - 13, q[0] - 9, q[1] - 26, q[0], q[1] - 26); g.bezierCurveTo(q[0] + 9, q[1] - 26, q[0] + 10, q[1] - 13, q[0], q[1]); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(q[0], q[1] - 17, 3.4, 0, 6.3); g.fill();
      }
    };
    const redraw = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const zoomBy = (dz, cx, cy) => {
      const z1 = Math.max(1.5, Math.min(15, st.z + dz)), s0 = Math.pow(2, st.z), s1 = Math.pow(2, z1);
      if (cx != null) { const X = st.X + (cx - W / 2) / s0, Y = st.Y + (cy - H / 2) / s0; st.X = X - (cx - W / 2) / s1; st.Y = Y - (cy - H / 2) / s1; }
      st.z = z1; redraw();
    };
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, X: st.X, Y: st.Y, moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.moved) { const s = Math.pow(2, st.z); st.X = down.X - dx / s; st.Y = Math.max(0, Math.min(T, down.Y - dy / s)); redraw(); }
    });
    cv.addEventListener('pointerup', (e) => {
      if (!down) return; const was = down; down = null;
      if (was.moved) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = Math.pow(2, st.z);
      let lng = lngOf(st.X + (x - W / 2) / s); while (lng > 180) lng -= 360; while (lng < -180) lng += 360;
      st.pin = { lat: Math.round(latOf(st.Y + (y - H / 2) / s) * 1e4) / 1e4, lng: Math.round(lng * 1e4) / 1e4 };
      if (st.z < 7) zoomBy(Math.min(3, 7 - st.z), x, y); else redraw();      // from far away, the first tap zooms in
      onPin(st.pin.lat, st.pin.lng);
    });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomBy(e.deltaY < 0 ? .5 : -.5, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (b) zoomBy(+b.dataset.z); });
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => { size(); redraw(); }).observe(cv);
    return {
      set(lat, lng, z) { st.pin = isFinite(lat) && isFinite(lng) ? { lat, lng } : null; if (st.pin) { st.X = wx(lng); st.Y = wy(lat); if (z) st.z = z; } redraw(); },
      center(lat, lng, z) { st.X = wx(lng); st.Y = wy(lat); st.z = z || st.z; redraw(); },
      redraw,
    };
  }

  function mountCity(wrap, get, set, after) {
    const id = 'cb' + Math.random().toString(36).slice(2, 7);
    wrap.innerHTML = `<div class="cr-combo">
        <input type="text" class="cr-input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Start typing: Austin, Lisbon…" data-k="city">
        <ul class="cr-combo__list" role="listbox" id="${id}" hidden></ul>
      </div>
      <p class="cr-help cr-city-status" aria-live="polite"></p>
      <div class="cr-manual" hidden>
        <p class="cr-help cr-manual__msg"></p>
        <div class="cr-pinbox"></div>
        <div class="cr-grid2">
          <label class="cr-field cr-field--full"><span class="cr-field__label">Place name</span><input type="text" maxlength="40" data-m="name"></label>
          <label class="cr-field"><span class="cr-field__label">Latitude</span><input type="text" inputmode="decimal" data-m="lat" placeholder="-12.97"></label>
          <label class="cr-field"><span class="cr-field__label">Longitude</span><input type="text" inputmode="decimal" data-m="lng" placeholder="-38.50"></label>
          <label class="cr-field cr-field--full"><span class="cr-field__label">Time zone</span><select data-m="tz"></select></label>
        </div>
      </div>`;
    const input = $('input[role=combobox]', wrap), list = $('ul', wrap), status = $('.cr-city-status', wrap), manual = $('.cr-manual', wrap);
    let opts = [], active = -1, online = null, seq = 0, timer = 0, pm = null;   // online: null | 'busy' | [] | [places]
    const q = () => input.value.trim();
    const showStatus = () => {
      const c = get();
      status.innerHTML = c && typeof c.lat === 'number'
        ? `<span class="cr-city-ok">${icon('check')} ${esc(C.cityLabel(c))} · time zone ${esc(c.tz)}</span>`
        : `Can't find it? <button type="button" class="cr-linkbtn" data-manual>Drop a pin on the map or enter coordinates</button>`;
    };
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
    const sub = (p) => p.source === 'osm'
      ? [(p.cc === 'BR' || p.cc === 'US') ? p.admin : '', ccName(p.cc)].filter(Boolean).join(' · ') + ' · OpenStreetMap'
      : (p.cc === 'BR' || p.cc === 'US') ? p.admin : [p.admin && p.admin !== p.name ? p.admin : '', ccName(p.cc)].filter(Boolean).join(' · ');
    const local = (text) => {
      if (!PL) return C.searchCities(text, 8).map((c) => ({ name: c.name, admin: c.uf, cc: c.country, lat: c.lat, lng: c.lng, tz: c.tz, match: 1000, source: 'list' }));
      return PL.search(text, { lang: 'en', cc: 'US', limit: 8 });
    };
    // online search only when the list doesn't have what was typed (no name starts with the whole text)
    const wantOnline = (text, found) => PL && text.length >= 3 && !(found.length && found[0].match >= 800);
    const askOnline = (text) => {
      clearTimeout(timer);
      const key = PL.fold(text);
      if (ONLINE.has(key)) { online = ONLINE.get(key); return; }
      online = 'busy';
      const my = ++seq;
      timer = setTimeout(() => {
        PL.onlineSearch(text, { lang: 'en', limit: 5, timeout: 4000 }).then((res) => {
          ONLINE.set(key, res);
          if (my !== seq || PL.fold(q()) !== key) return;
          online = res; render(true);
        });
      }, 650);
    };
    const render = (keepOnline) => {
      const text = q();
      const found = text ? local(text) : [];
      if (!keepOnline) { online = null; if (wantOnline(text, found)) askOnline(text); else { clearTimeout(timer); seq++; } }
      let extra = Array.isArray(online) ? online.filter((o) => !found.some((f) => PL.fold(f.name) === PL.fold(o.name) && Math.abs(f.lat - o.lat) + Math.abs(f.lng - o.lng) < 0.3)) : [];
      opts = found.concat(extra);
      const none = !opts.length && online !== 'busy';
      if (none || (opts.length && Array.isArray(online))) opts.push({ pin: true });
      if (active >= opts.length) active = -1;
      list.innerHTML = opts.map((c, i) => c.pin
        ? `<li role="option" id="${id}-${i}" aria-selected="${i === active}" data-i="${i}" class="cr-combo__act">${none ? `<span>We couldn't find “${esc(text.slice(0, 40))}”. <b>Drop a pin on the map</b></span>` : '<span><b>None of these? Drop a pin on the map</b></span>'}</li>`
        : `<li role="option" id="${id}-${i}" aria-selected="${i === active}" data-i="${i}"><span>${esc(c.name)}</span><small>${esc(sub(c))}</small></li>`).join('')
        + (online === 'busy' ? `<li class="cr-combo__empty" role="option" aria-disabled="true">${opts.length ? 'Looking for more places on the online map…' : `Searching the online map for “${esc(text.slice(0, 40))}”…`}</li>` : '');
      list.hidden = !text; input.setAttribute('aria-expanded', String(!list.hidden));
      if (active >= 0) input.setAttribute('aria-activedescendant', `${id}-${active}`); else input.removeAttribute('aria-activedescendant');
    };
    const pick = (c) => {
      if (c.pin) { close(); openManual(); return; }
      const v = toCity(c);
      set(v); input.value = C.cityLabel(v); close(); manual.hidden = true; showStatus(); changed(); if (after) after();
    };
    input.value = get() ? C.cityLabel(get()) : '';
    input.addEventListener('input', () => { active = -1; render(); if (get() && input.value !== C.cityLabel(get())) { set(null); showStatus(); changed(); if (after) after(); } });
    input.addEventListener('focus', () => { if (input.value && !get()) render(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(); if (!opts.length) return; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; render(true); }
      else if (e.key === 'Enter') { if (!list.hidden && opts.length) { e.preventDefault(); pick(opts[Math.max(0, active)]); } }
      else if (e.key === 'Escape') close();
    });
    // left the field without choosing, but the text is exactly a place in the list: it gets selected
    input.addEventListener('blur', () => setTimeout(() => {
      if (!get() && opts[0] && !opts[0].pin && opts[0].match >= 1000 && document.activeElement !== input && list.hidden === false) pick(opts[0]); else close();
    }, 180));
    list.addEventListener('mousedown', (e) => e.preventDefault());
    list.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) pick(opts[+li.dataset.i]); });

    /* manual: small map + coordinates + time zone */
    const fld = (k) => $(`[data-m=${k}]`, manual);
    const num = (s) => parseFloat(String(s).replace(',', '.'));
    function openManual() {
      manual.hidden = false;
      const sel = fld('tz');
      if (!sel.options.length) {
        const zones = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['America/New_York']).filter((z) => /^(America|Europe|Africa|Asia|Atlantic|Australia|Pacific|Indian)\//.test(z));
        sel.innerHTML = zones.map((z) => `<option${z === 'America/New_York' ? ' selected' : ''}>${esc(z)}</option>`).join('');
      }
      if (!fld('name').value) fld('name').value = q().replace(/,.*$/, '');
      $('.cr-manual__msg', manual).textContent = 'Tap the map to mark the place (drag to move, + and − to zoom) or enter the latitude and longitude. You can save and come back later.';
      if (!pm) pm = pinMap($('.cr-pinbox', manual), (lat, lng) => { fld('lat').value = lat; fld('lng').value = lng; autoTz(lat, lng); update(); });
      const c = get(), lat = num(fld('lat').value), lng = num(fld('lng').value);
      if (isFinite(lat) && isFinite(lng)) pm.set(lat, lng, 9);
      else if (c && typeof c.lat === 'number') pm.set(c.lat, c.lng, 9);
      else { const near = PL && q() ? PL.search(q(), { limit: 1 })[0] : null; if (near) pm.center(near.lat, near.lng, 6); else pm.center(39, -98, 3); }
      setTimeout(() => { pm.redraw(); const bx = $('.cr-pinbox', manual); if (bx.scrollIntoView) bx.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
    }
    const autoTz = (lat, lng) => {
      if (!PL) return;
      const tz = PL.guessTz(lat, lng), sel = fld('tz');
      if (tz && ![...sel.options].some((o) => o.value === tz)) sel.insertAdjacentHTML('afterbegin', `<option>${esc(tz)}</option>`);
      if (tz) sel.value = tz;
    };
    function update() {
      const name = fld('name').value.trim() || q().replace(/,.*$/, ''), lat = num(fld('lat').value), lng = num(fld('lng').value), tz = fld('tz').value;
      if (name && isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        const n = PL ? PL.nearest(lat, lng)[0] : null;                    // country (and state, if very close) from the nearest known place
        const cc = n && n.km < 300 ? n.cc : '', uf = (cc === 'BR' || cc === 'US') ? (n.km < 40 ? n.admin : '') : ccName(cc);
        set({ name, uf, country: cc, lat, lng, tz: tz || 'America/New_York' }); input.value = name;
      } else set(null);
      showStatus(); changed(); if (after) after();
    }
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-manual]')) openManual(); });
    manual.addEventListener('input', (e) => {
      const k = e.target.dataset.m;
      if (k === 'lat' || k === 'lng') { const lat = num(fld('lat').value), lng = num(fld('lng').value); if (isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) { autoTz(lat, lng); if (pm) pm.set(lat, lng); } }
      update();
    });
    manual.addEventListener('change', (e) => { if (e.target.dataset.m === 'tz') update(); });
    showStatus();
  }

  /* ================================================================== steps */
  const RENDER = {};

  RENDER.product = () => {
    const cur = draft ? cfg().product : pending;
    const card = (id, ic, tags, flag) => {
      const p = C.PRODUCTS[id];
      return `<button type="button" role="radio" class="cr-product cr-product--${id}" data-product="${id}" aria-checked="${cur === id}">
        ${flag ? `<span class="cr-product__flag">${flag}</span>` : ''}
        <span class="cr-product__art">${icon(ic)}</span>
        <span><span class="cr-product__name">${p.label}</span><span class="cr-product__sub">${p.sub}</span>
          <span class="cr-product__tags">${tags.map((t) => `<span>${t}</span>`).join('')}</span></span>
        <span class="cr-product__radio">${icon('check')}</span></button>`;
    };
    const drafts = S.list().filter((d) => !draft || d.id !== draft.id).slice(0, 3);
    const s = section(`<div class="cr-step__main">
        <p class="cr-kicker">${icon('sparkle')} Let's build it together</p>
        <h1 class="cr-title" tabindex="-1">Which gift do <em>you two</em> deserve?</h1>
        <p class="cr-lead">Six quick questions, one per screen. Everything is saved in this browser while you build, and you only pay after you see the preview.</p>
        <div class="cr-products" role="radiogroup" aria-label="Choose your gift">
          ${card('retro', 'film', ['36 animated screens', 'up to 10 photos', 'with your song'])}
          ${card('livro', 'book', ['44 illustrated pages', 'up to 23 photos', 'to flip through'])}
          ${card('both', 'stack', ['both, in one link', 'up to 23 photos'], 'Most complete')}
        </div>
        ${drafts.length ? `<div class="cr-resume"><h2>Or pick up where you left off</h2><ul class="cr-drafts">${drafts.map(draftRow).join('')}</ul></div>` : ''}
      </div>
      <aside class="cr-step__side" aria-label="What comes with each gift">
        <div class="cr-card">
          <p class="cr-card__kicker">${icon('gift')} How it works</p>
          <ol class="cr-explain" style="border:0;padding:0;margin-top:14px;background:none">
            <li><b>1</b><span>You tell us who you two are, your day one and your song, and pick your photos.</span></li>
            <li><b>2</b><span>We build the gift on the spot, with the moon that night, your anniversaries, your numbers…</span></li>
            <li><b>3</b><span>You see the preview, choose a plan, and get the link and QR code to share.</span></li>
          </ol>
        </div>
      </aside>`);
    $$('.cr-product', s).forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.product;
      $$('.cr-product', s).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      if (draft) { cfg().product = p; changed(); } else { pending = p; updateCTA(); }
    }));
    $$('.cr-product', s).forEach((b, i, all) => b.addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault(); const n = all[(i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); n.click();
    }));
    bindDraftRows(s);
    return s;
  };

  RENDER.names = () => {
    const c = cfg().couple;
    const seg = (key, val) => ['ele', 'ela', 'neutro'].map((v) => `<button type="button" role="radio" data-pron="${key}" data-v="${v}" aria-checked="${val === v}">${v === 'ele' ? 'he' : v === 'ela' ? 'she' : 'by name'}</button>`).join('');
    const s = section(`<div class="cr-step__main">
        ${kicker(1)}
        <h1 class="cr-title" tabindex="-1">Who's giving and <em>who's receiving</em>?</h1>
        <p class="cr-lead">Use the names you call each other every day. They appear on the cover, in the letter and on many screens.</p>
        <div class="cr-form">
          <label class="cr-field"><span class="cr-field__label">Your name or nickname</span><input type="text" maxlength="40" autocomplete="given-name" placeholder="E.g. Emma" data-k="from"></label>
          <label class="cr-field"><span class="cr-field__label">Who is the gift for?</span><input type="text" maxlength="40" placeholder="E.g. Liam" data-k="to"></label>
          <div class="cr-field"><span class="cr-field__label" id="pr-to">When the text talks about the recipient, use</span><div class="cr-seg" role="radiogroup" aria-labelledby="pr-to">${seg('toPronoun', c.toPronoun)}</div>
            <span class="cr-help" data-pron-help></span></div>
          <div class="cr-field"><span class="cr-field__label" id="pr-from">And when it talks about you</span><div class="cr-seg" role="radiogroup" aria-labelledby="pr-from">${seg('fromPronoun', c.fromPronoun)}</div></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="Cover preview"><div class="cr-card cr-cover" aria-live="polite">
        <div><svg class="cr-cover__heart" aria-hidden="true"><use href="#i-heart"/></svg>
        <p class="cr-cover__to">For</p><p class="cr-cover__name" data-v="to"></p><p class="cr-cover__from" data-v="from"></p>
        <p class="cr-cover__date">${cfg().start.date ? esc(U.dateLabel(cfg().start.date)) : 'your gift cover'}</p></div>
      </div></aside>`);
    const paint = () => {
      const to = c.to.trim(), from = c.from.trim();
      $('[data-v=to]', s).innerHTML = to ? esc(to) : '<span class="cr-placeholder">the one you love</span>';
      $('[data-v=from]', s).textContent = from ? `with love, from ${from}` : 'with love, from you';
      const pw = c.toPronoun === 'ele' ? 'him' : c.toPronoun === 'ela' ? 'her' : (to || 'them');
      $('[data-pron-help]', s).textContent = `E.g. “what I love most about ${pw}”.`;
    };
    bindInput($('[data-k=from]', s), () => c.from, (v) => { c.from = v; }, { after: paint });
    bindInput($('[data-k=to]', s), () => c.to, (v) => { c.to = v; }, { after: paint });
    $$('[data-pron]', s).forEach((b) => b.addEventListener('click', () => {
      c[b.dataset.pron] = b.dataset.v;
      $$(`[data-pron="${b.dataset.pron}"]`, s).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      paint(); changed();
    }));
    paint();
    return s;
  };

  RENDER.start = () => {
    const st = cfg().start;
    const s = section(`<div class="cr-step__main">
        ${kicker(1)}
        <h1 class="cr-title" tabindex="-1">When did <em>it all begin</em>?</h1>
        <p class="cr-lead">The first date, the first kiss, or the day you became a couple: you choose what counts as day one.</p>
        <div class="cr-form">
          <div class="cr-grid2">
            <label class="cr-field"><span class="cr-field__label">Date</span><input type="date" data-k="date" max="${C.todayISO()}" min="1930-01-01"></label>
            <label class="cr-field"><span class="cr-field__label">Time <small>(if you remember)</small></span><input type="time" data-k="time"></label>
          </div>
          <div class="cr-field"><span class="cr-field__label" id="lb-city">In which city?</span><div data-city aria-labelledby="lb-city"></div>
            <span class="cr-help">The city and time get the moon and sky of that night right.</span></div>
          <details class="cr-more"${st.venue || st.detail ? ' open' : ''}><summary>Tell how it happened <small style="font:500 13px var(--f-body);color:var(--ink-3)">(optional)</small> ${icon('chev-down')}</summary>
            <div class="cr-form">
              <label class="cr-field"><span class="cr-field__label">Where was it?</span><input type="text" maxlength="60" data-k="venue" placeholder="E.g. at a friend's party, in the West Village"></label>
              <label class="cr-field"><span class="cr-field__label">A detail only the two of you remember</span><textarea maxlength="140" data-k="detail" style="min-height:96px" placeholder="E.g. you spilled soda on my sneakers and apologized five times."></textarea>
                <span class="cr-field__meta"><span></span><span class="cr-count"></span></span></label>
            </div></details>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="What that day already tells"><div class="cr-card cr-card--night"><div class="cr-stars"></div><div class="cr-live" data-live aria-live="polite"></div></div></aside>`);
    const live = $('[data-live]', s);
    let last = {};
    const paint = () => {
      const city = st.city;
      if (!st.date || !C.validDate(st.date) || st.date > C.todayISO()) {
        live.innerHTML = `<div class="cr-empty-live">${U.moonSVG(0.35, 'right', 84, 'Moon')}<p>Pick the date to see what that day already tells: how long ago it was, what day of the week, and how the moon looked.</p></div>`;
        last = {}; return;
      }
      const tz = city ? city.tz : 'America/Sao_Paulo', lat = city ? city.lat : -15, lng = city ? city.lng : -47;
      const d = G.derive({ date: st.date, time: st.time, tz, lat, lng }, new Date());
      const e = d.elapsed, m = d.dayOne.moon, se = d.dayOne.season;
      const tick = (k, v) => { const changedV = last[k] !== undefined && last[k] !== v; last[k] = v; return changedV ? `<span class="cr-tick">${v}</span>` : v; };
      const p2 = (n) => String(n).padStart(2, '0');
      const rem = new Date(); const secs = Math.floor((rem - d.instant) / 1000);
      const hh = Math.floor(secs / 3600) % 24, mm = Math.floor(secs / 60) % 60, ss = secs % 60;
      live.innerHTML = `<p class="cr-card__kicker">${icon('clock')} Together for</p>
        <div class="cr-counter"><div><b>${tick('y', e.ymd.y)}</b><span>${e.ymd.y === 1 ? 'year' : 'years'}</span></div><div><b>${tick('m', e.ymd.m)}</b><span>${e.ymd.m === 1 ? 'month' : 'months'}</span></div><div><b>${tick('d', e.ymd.d)}</b><span>${e.ymd.d === 1 ? 'day' : 'days'}</span></div></div>
        <p class="cr-clock" aria-hidden="true">${p2(hh)}<i>:</i>${p2(mm)}<i>:</i><span data-ss>${p2(ss)}</span></p>
        <div class="cr-facts">
          <div class="cr-fact"><span class="cr-fact__ic">${icon('calendar')}</span><span><b>It was a ${esc(U.WEEKDAYS[d.dayOne.weekdayIndex] || U.weekdayOf(st.date))}</b><small>${esc(U.dateLabel(st.date))}${st.time ? ', at ' + esc(U.timeLabel(st.time)) : ''} · ${U.nf(e.days)} days ago</small></span></div>
          <div class="cr-fact">${U.moonSVG(m.fraction, m.litSide, 58, `${U.moonName(m)}, ${m.illumination}% illuminated`)}<span><b>${esc(U.moonName(m))} · ${m.illumination}%</b><small>${city ? `as seen from ${esc(city.name)}` : 'choose a city to get the moon right'}${m.southern ? ' (in the south, the moon appears mirrored)' : ''}</small></span></div>
          <div class="cr-fact"><span class="cr-fact__ic">${icon('sparkle')}</span><span><b>${esc(U.seasonName(se))}, day ${se.day}</b><small>${U.nf(d.fullMoons)} full moons since then · ${U.nf(e.weekends)} weekends together</small></span></div>
          ${d.nextMilestone ? `<div class="cr-fact"><span class="cr-fact__ic">${icon('star')}</span><span><b>Next milestone: ${esc(U.milestoneLabel(d.nextMilestone))}</b><small>${d.nextMilestone.daysLeft === 1 ? 'in 1 day' : `in ${U.nf(d.nextMilestone.daysLeft)} days`}</small></span></div>` : ''}
        </div>`;
    };
    bindInput($('[data-k=date]', s), () => st.date, (v) => { st.date = v; }, { after: paint });
    bindInput($('[data-k=time]', s), () => st.time, (v) => { st.time = v; }, { after: paint });
    bindInput($('[data-k=venue]', s), () => st.venue, (v) => { st.venue = v; });
    bindInput($('[data-k=detail]', s), () => st.detail, (v) => { st.detail = v; }, { counter: 140 });
    mountCity($('[data-city]', s), () => st.city, (v) => { st.city = v; }, paint);
    paint();
    liveTimer = setInterval(() => { if (document.hidden) return; const ss = $('[data-ss]', live); if (ss) paint(); }, 1000);
    return s;
  };

  RENDER.song = () => {
    const sg = cfg().song;
    const s = section(`<div class="cr-step__main">
        ${kicker(1)}
        <h1 class="cr-title" tabindex="-1">What's <em>your song</em>?</h1>
        <p class="cr-lead">The one that plays and you look at each other. It names one of the screens and appears in the credits.</p>
        <div class="cr-form">
          <label class="cr-field"><span class="cr-field__label">Song title</span><input type="text" maxlength="80" data-k="title" placeholder="E.g. Can't Help Falling in Love"></label>
          <label class="cr-field"><span class="cr-field__label">Artist <small>(optional)</small></span><input type="text" maxlength="60" data-k="artist" placeholder="E.g. Elvis Presley"></label>
          <label class="cr-field"><span class="cr-field__label">Link to listen <small>(optional)</small></span><input type="url" maxlength="300" data-k="url" placeholder="https://… (YouTube, Spotify…)" inputmode="url"></label>
          <div class="cr-field"><span class="cr-field__label">Audio file <small>(optional)</small></span>
            <div data-audio></div>
            <span class="cr-help">If you upload the audio, it plays inside the gift. Without a file, the gift uses our music box.</span></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="Song preview"><div class="cr-card"><div class="cr-record">
        <div class="cr-record__disc" aria-hidden="true"><span class="cr-record__label" ${cfg().photos[0] ? `data-photo-id="${esc(cfg().photos[0].id)}" data-focus` : ''}>${cfg().photos[0] ? '' : icon('music')}</span><span class="cr-record__hole"></span></div>
        <div><p class="cr-record__title" data-v="title"></p><p class="cr-record__artist" data-v="artist"></p></div>
        <p class="cr-stat" data-v="stat"></p>
      </div></div></aside>`);
    const paint = () => {
      $('[data-v=title]', s).innerHTML = sg.title.trim() ? esc(sg.title) : '<span class="cr-placeholder">your song</span>';
      $('[data-v=artist]', s).textContent = sg.artist || '';
      const st = cfg().start; const stat = $('[data-v=stat]', s);
      if (st.date && C.validDate(st.date)) {
        const d = G.elapsed(G.zonedToInstant(st.date, st.time || '12:00', st.city ? st.city.tz : null), new Date(), st.city ? st.city.tz : null);
        stat.innerHTML = `<b>${U.nf(d.days)}×</b><span>is how many times it would have played if you'd listened once a day since day one.</span>`;
      } else stat.hidden = true;
    };
    bindInput($('[data-k=title]', s), () => sg.title, (v) => { sg.title = v; }, { after: paint });
    bindInput($('[data-k=artist]', s), () => sg.artist, (v) => { sg.artist = v; }, { after: paint });
    bindInput($('[data-k=url]', s), () => sg.url, (v) => { sg.url = v.trim(); });
    const aw = $('[data-audio]', s);
    const paintAudio = async () => {
      if (sg.audio && sg.audio.store === 'idb') {
        const u = await S.mediaURL(sg.audio.id);
        aw.innerHTML = `<div class="cr-audio"><audio controls preload="metadata" src="${esc(u)}"></audio><button type="button" class="cr-iconbtn" data-rm aria-label="Remove audio">${icon('trash')}</button></div><span class="cr-help">${esc(sg.audio.name || 'audio')} · ${sg.length || ''}</span>`;
      } else {
        aw.innerHTML = `<label class="btn btn--ghost cr-file">${icon('upload')} Choose file<input type="file" accept="audio/*" data-k="audio"></label>${sg.audio && sg.audio.store === 'url' ? ' <span class="cr-help">using the sample music box</span>' : ''}`;
      }
    };
    aw.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try {
        aw.innerHTML = '<p class="cr-help">Saving the audio…</p>';
        const a = await S.addAudio(draft.id, f);
        if (sg.audio && sg.audio.store === 'idb') S.deleteMedia(sg.audio.id);
        sg.audio = a;
        if (a.seconds) { sg.seconds = a.seconds; sg.length = `${Math.floor(a.seconds / 60)}:${String(a.seconds % 60).padStart(2, '0')}`; }
        if (!sg.title.trim()) { sg.title = f.name.replace(/\.[^.]+$/, '').slice(0, 80); $('[data-k=title]', s).value = sg.title; paint(); }
        changed();
      } catch (err) { U.toast(err.message); }
      paintAudio();
    });
    aw.addEventListener('click', (e) => { if (e.target.closest('[data-rm]')) { S.deleteMedia(sg.audio.id); sg.audio = null; sg.seconds = 0; sg.length = ''; changed(); paintAudio(); } });
    paint(); paintAudio();
    return s;
  };

  RENDER.photos = () => {
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1">Now, <em>the photos</em></h1>
        <p class="cr-lead">The first one becomes the cover. Drag to reorder and tap a photo to set the focus point, caption and date.</p>
        <div class="cr-form" style="max-width:none">
          <label class="cr-drop" data-drop>
            <input type="file" accept="image/*" multiple data-k="photos" aria-describedby="ph-help">
            <span class="cr-drop__ic">${icon('image')}</span>
            <b>Choose photos</b>
            <small id="ph-help">or drag them here · JPG, PNG or WebP · we shrink them to 1600 px max</small>
          </label>
          <div>
            <div class="cr-photo-meta"><span data-count></span><span class="cr-meter" aria-hidden="true"><i data-meter></i></span></div>
            <ul class="cr-tiles" data-tiles aria-label="Photos, in the order they appear"></ul>
          </div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="How the cover looks"><div class="cr-card">
        <p class="cr-card__kicker">${icon('focus')} The cover in each format</p>
        <div class="cr-cover-crops" data-crops></div>
        <p class="cr-help" style="margin-top:12px">The crop follows the focus point you choose on each photo.</p>
      </div></aside>`);
    const tiles = $('[data-tiles]', s), P = prod();
    const busy = [];
    const paint = () => {
      const list = cfg().photos;
      $('[data-count]', s).innerHTML = `<b>${list.length}</b> of ${P.photoMax} photos${list.length < P.photoRec ? ` · we recommend ${P.photoRec}` : ''}`;
      $('[data-meter]', s).style.transform = `scaleX(${Math.min(1, list.length / P.photoMax)})`;
      tiles.innerHTML = list.map((p, i) => `<li class="cr-tile" data-id="${esc(p.id)}" tabindex="0" aria-label="Photo ${i + 1}${i === 0 ? ', cover' : ''}${p.caption ? ': ' + esc(p.caption) : ''}. Press Enter to adjust.">
          <img alt="" data-photo-id="${esc(p.id)}" data-focus>
          <span class="cr-tile__n">${i + 1}</span>
          ${i === 0 ? `<span class="cr-tile__badge">${icon('star')} Cover</span>` : ''}
          ${p.caption ? `<span class="cr-tile__cap">${esc(p.caption)}</span>` : ''}
          <span class="cr-tile__tools">
            <button type="button" data-act="edit" aria-label="Adjust focus and caption for photo ${i + 1}">${icon('focus')}</button>
            ${i > 0 ? `<button type="button" data-act="left" aria-label="Move photo ${i + 1} earlier">${icon('chev-l')}</button>` : ''}
            ${i < list.length - 1 ? `<button type="button" data-act="right" aria-label="Move photo ${i + 1} later">${icon('chev-r')}</button>` : ''}
          </span></li>`).join('') + busy.map(() => '<li class="cr-tile cr-tile--busy" aria-hidden="true"><span>Preparing…</span></li>').join('');
      paintImgs(tiles);
      const cov = list[0];
      $('[data-crops]', s).innerHTML = ['story', 'book', 'sq'].map((k, i) => `<figure><span class="cr-crop cr-crop--${k}"${cov ? ` data-photo-id="${esc(cov.id)}" data-focus` : ''}></span><figcaption>${['Stories', 'Book', 'Square'][i]}</figcaption></figure>`).join('');
      paintImgs($('[data-crops]', s));
    };
    async function addFiles(files) {
      const room = P.photoMax - cfg().photos.length;
      const arr = Array.from(files).slice(0, Math.max(0, room));
      if (files.length > arr.length) U.toast(`This gift holds up to ${P.photoMax} photos. ${files.length - arr.length} didn't fit.`);
      for (const f of arr) {
        busy.push(1); paint();
        try {
          const ph = await S.addPhoto(draft.id, f);
          cfg().photos.push(ph);
          changed();
        } catch (err) { U.toast(err.message || "We couldn't use that photo."); }
        busy.pop(); paint();
      }
      U.announce(`${cfg().photos.length} photos added.`);
    }
    $('[data-k=photos]', s).addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
    const drop = $('[data-drop]', s);
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });

    const move = (id, to) => {
      const list = cfg().photos, from = list.findIndex((p) => p.id === id);
      if (from < 0 || to < 0 || to >= list.length || from === to) return;
      U.flip(() => $$('.cr-tile', tiles), () => { const [p] = list.splice(from, 1); list.splice(to, 0, p); paint(); });
      changed();
    };
    tiles.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const id = b.closest('.cr-tile').dataset.id, i = cfg().photos.findIndex((p) => p.id === id);
      if (b.dataset.act === 'edit') openPhoto(id, paint);
      if (b.dataset.act === 'left') { move(id, i - 1); focusTile(id, 'left'); }
      if (b.dataset.act === 'right') { move(id, i + 1); focusTile(id, 'right'); }
    });
    const focusTile = (id, act) => requestAnimationFrame(() => { const t = $(`.cr-tile[data-id="${CSS.escape(id)}"]`, tiles); if (!t) return; (t.querySelector(`[data-act=${act}]`) || t).focus(); });
    tiles.addEventListener('keydown', (e) => {
      const t = e.target.closest('.cr-tile'); if (!t || e.target !== t) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPhoto(t.dataset.id, paint); }
    });

    // drag to reorder (mouse directly; touch with a 220 ms press so it doesn't fight scrolling)
    let drag = null;
    tiles.addEventListener('pointerdown', (e) => {
      const t = e.target.closest('.cr-tile'); if (!t || t.classList.contains('cr-tile--busy') || e.target.closest('button') || e.button > 0) return;
      const r = t.getBoundingClientRect();
      drag = { t, id: t.dataset.id, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, active: false, pid: e.pointerId, touch: e.pointerType === 'touch', ready: e.pointerType !== 'touch', timer: null };
      if (drag.touch) drag.timer = setTimeout(() => { if (drag) { drag.ready = true; if (navigator.vibrate) navigator.vibrate(8); } }, 220);
    });
    const startDrag = () => {
      drag.active = true; drag.t.classList.add('is-drag');
      try { drag.t.setPointerCapture(drag.pid); } catch (er) { /* ignore */ }
    };
    tiles.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.active) {
        if (Math.hypot(dx, dy) < 6) return;
        if (!drag.ready) { clearTimeout(drag.timer); drag = null; return; }      // turned into scrolling
        startDrag();
      }
      const base = drag.t.getBoundingClientRect();
      const cur = new DOMMatrixReadOnly(getComputedStyle(drag.t).transform);
      const bx = base.left - cur.m41, by = base.top - cur.m42;
      drag.t.style.transform = `translate(${e.clientX - drag.ox - bx}px,${e.clientY - drag.oy - by}px)`;
      const over = $$('.cr-tile:not(.cr-tile--busy)', tiles).find((o) => {
        if (o === drag.t) return false; const r = o.getBoundingClientRect();
        return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      });
      if (over) {
        const list = cfg().photos, from = list.findIndex((p) => p.id === drag.id), to = list.findIndex((p) => p.id === over.dataset.id);
        U.flip(() => $$('.cr-tile', tiles).filter((x) => x !== drag.t), () => {
          const [p] = list.splice(from, 1); list.splice(to, 0, p);
          if (to > from) over.after(drag.t); else over.before(drag.t);
        });
        const nb = drag.t.getBoundingClientRect(), nc = new DOMMatrixReadOnly(getComputedStyle(drag.t).transform);
        drag.t.style.transform = `translate(${e.clientX - drag.ox - (nb.left - nc.m41)}px,${e.clientY - drag.oy - (nb.top - nc.m42)}px)`;
      }
    });
    const endDrag = (e) => {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      clearTimeout(drag.timer);
      const d = drag; drag = null;
      if (!d.active) return;
      d.t.classList.remove('is-drag'); d.t.classList.add('is-settle'); d.t.style.transform = '';
      setTimeout(() => { d.t.classList.remove('is-settle'); paint(); }, 210);
      changed(); U.announce('Photo order updated.');
    };
    tiles.addEventListener('pointerup', endDrag);
    tiles.addEventListener('pointercancel', endDrag);
    tiles.addEventListener('touchmove', (e) => { if (drag && (drag.active || drag.ready)) e.preventDefault(); }, { passive: false });
    tiles.addEventListener('contextmenu', (e) => { if (e.target.closest('.cr-tile')) e.preventDefault(); });
    paint();
    return s;
  };

  /* dialog: focus, caption, date and place of a photo */
  const dlg = $('#cr-photo');
  let dlgPhoto = null, dlgAfter = null;
  async function openPhoto(id, after) {
    const p = cfg().photos.find((x) => x.id === id); if (!p) return;
    dlgPhoto = p; dlgAfter = after;
    const img = $('#cr-focus-img'); img.src = await urlFor(p);
    img.alt = p.alt || p.caption || 'Photo';
    $('#cr-ph-caption').value = p.caption || ''; $('#cr-ph-date').value = p.date || ''; $('#cr-ph-place').value = p.place || '';
    $('#cr-ph-date').max = C.todayISO();
    paintFocus();
    dlg.showModal();
  }
  function paintFocus() {
    const p = dlgPhoto; if (!p) return;
    const dot = $('#cr-focus-dot');
    dot.style.left = p.focus.x + '%'; dot.style.top = p.focus.y + '%';
    dot.setAttribute('aria-label', `Focus point: ${Math.round(p.focus.x)}% horizontal, ${Math.round(p.focus.y)}% vertical`);
    $$('[data-crop]', dlg).forEach((c) => { c.style.backgroundImage = `url("${photoURL[p.id]}")`; c.style.backgroundPosition = `${p.focus.x}% ${p.focus.y}%`; });
  }
  (function bindFocus() {
    const frame = $('#cr-focus-frame');
    let down = false;
    const setFrom = (e) => {
      const r = $('#cr-focus-img').getBoundingClientRect();
      dlgPhoto.focus = { x: Math.round(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))), y: Math.round(Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))) };
      paintFocus(); changed({ cta: false });
    };
    frame.addEventListener('pointerdown', (e) => { down = true; frame.classList.add('is-drag'); frame.setPointerCapture(e.pointerId); setFrom(e); });
    frame.addEventListener('pointermove', (e) => { if (down) setFrom(e); });
    const up = () => { down = false; frame.classList.remove('is-drag'); };
    frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
    $('#cr-focus-dot').addEventListener('keydown', (e) => {
      const k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!k) return;
      e.preventDefault(); const f = dlgPhoto.focus;
      dlgPhoto.focus = { x: Math.max(0, Math.min(100, f.x + k[0] * (e.shiftKey ? 5 : 1))), y: Math.max(0, Math.min(100, f.y + k[1] * (e.shiftKey ? 5 : 1))) };
      paintFocus(); changed({ cta: false });
    });
    [['#cr-ph-caption', 'caption'], ['#cr-ph-date', 'date'], ['#cr-ph-place', 'place']].forEach(([sel, k]) => $(sel).addEventListener('input', (e) => { dlgPhoto[k] = e.target.value; changed({ cta: false }); }));
    $('#cr-ph-remove').addEventListener('click', () => {
      const list = cfg().photos, i = list.indexOf(dlgPhoto);
      if (i >= 0) { list.splice(i, 1); if (dlgPhoto.store === 'idb') S.deleteMedia(dlgPhoto.id); }
      dlg.close(); changed(); U.toast('Photo removed.');
    });
    dlg.addEventListener('close', () => { if (dlgAfter) dlgAfter(); dlgPhoto = null; });
  })();
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $$('dialog.cr-dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  RENDER.letter = () => {
    const L = cfg().letter, max = prod().letterMax;
    const starters = ['I still remember when…', 'Thank you for every…', 'If I could go back in time…', 'With you I learned that…'];
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1">A letter <em>to ${esc(toName())}</em></h1>
        <p class="cr-lead">It doesn't have to be perfect, just yours. Each line break becomes a line of the letter in the gift.</p>
        <div class="cr-form">
          <div class="cr-field"><span class="cr-field__label" id="lb-start">Not sure where to start?</span>
            <div class="cr-chips" aria-labelledby="lb-start">${starters.map((t) => `<button type="button" class="cr-chip" data-start="${esc(t)}">${icon('plus')}${esc(t)}</button>`).join('')}</div></div>
          <label class="cr-field"><span class="cr-field__label">The letter</span><textarea data-k="text" maxlength="${max + 200}" placeholder="${esc(toName())}, …"></textarea>
            <span class="cr-field__meta"><span>Tip: short sentences look lovely on screen.</span><span class="cr-count"></span></span></label>
          <label class="cr-field"><span class="cr-field__label">Signature <small>(optional)</small></span><input type="text" maxlength="40" data-k="sign" placeholder="E.g. Love you, ${esc(fromName())}"></label>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="How the letter will look"><div class="cr-letter"><p class="cr-letter__to">Dear ${esc(toName())},</p><div class="cr-letter__lines" data-v="lines" aria-live="polite"></div><p class="cr-letter__sign" data-v="sign"></p></div></aside>`);
    const ta = $('[data-k=text]', s);
    const paint = () => {
      const lines = window.LCGiftAdapter.letterLines(L.text, 42);
      const box = $('[data-v=lines]', s), prevN = box.children.length;
      box.innerHTML = lines.length ? lines.map((l, i) => `<span${i < prevN ? ' style="animation:none"' : ''}>${esc(l)}</span>`).join('') : '<p class="cr-letter__empty">As soon as you start writing, the letter appears here, just as it will be read.</p>';
      $('[data-v=sign]', s).textContent = L.sign || (L.text.trim() ? `Love you, ${fromName()}` : '');
    };
    bindInput(ta, () => L.text, (v) => { L.text = v; }, { counter: max, after: paint });
    bindInput($('[data-k=sign]', s), () => L.sign, (v) => { L.sign = v; }, { after: paint });
    $$('[data-start]', s).forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.start.replace(/…$/, ' ');
      L.text = (L.text.trim() ? L.text.replace(/\s*$/, '\n') : '') + t;
      ta.value = L.text; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      counter(ta, max); paint(); changed();
    }));
    paint();
    return s;
  };

  RENDER.secret = () => {
    const W = cfg().secretWord, pn = cfg().couple.toPronoun, pword = pn === 'ele' ? 'him' : pn === 'ela' ? 'her' : (cfg().couple.to.trim() || 'them');
    if (!W.input && W.display) W.input = W.display;
    const ideas = ['SMILE', 'LAUGH', 'WARMTH', 'COURAGE', 'GENTLE', 'GLANCE', 'KINDNESS', 'PEACE', 'CHARM', 'EMBRACE'];
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1">What do you love most about <em>${esc(pword)}</em>?</h1>
        <p class="cr-lead">Answer with a single word, ${C.WORD_MIN} to ${C.WORD_MAX} letters. It becomes a game inside the gift.</p>
        <ol class="cr-explain">
          <li><b>1</b><span>${esc(toName())} sees the empty squares and a clue.</span></li>
          <li><b>2</b><span>They get six tries. With each guess, correct letters turn green; letters in the word but elsewhere turn yellow.</span></li>
          <li><b>3</b><span>When they get it, your message appears. Accents don't count in the game: “café” counts as CAFE.</span></li>
        </ol>
        <div class="cr-form">
          <div class="cr-field"><label class="cr-field__label" for="sw-in">The word</label><input id="sw-in" type="text" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" data-k="word" placeholder="E.g. SMILE" aria-describedby="sw-msg">
            <div class="cr-word" data-tiles aria-hidden="true"></div>
            <p class="cr-help" id="sw-msg" role="status" data-msg></p></div>
          <div class="cr-field"><span class="cr-field__label" id="lb-ideas">Ideas</span><div class="cr-chips" aria-labelledby="lb-ideas">${ideas.map((w) => `<button type="button" class="cr-chip" data-idea="${w}">${w}</button>`).join('')}</div></div>
          <details class="cr-more"><summary>Customize the clue and messages ${icon('chev-down')}</summary>
            <div class="cr-form">
              <label class="cr-field"><span class="cr-field__label">Clue</span><input type="text" maxlength="50" data-k="hint"></label>
              <label class="cr-field"><span class="cr-field__label">Message when they get it</span><input type="text" maxlength="100" data-k="win"></label>
              <label class="cr-field"><span class="cr-field__label">Message if they miss <small>(optional)</small></span><input type="text" maxlength="100" data-k="lose" placeholder="E.g. It was SMILE. Yours, the one I adore."></label>
            </div></details>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="How the game looks"><div class="cr-card cr-card--night"><div class="cr-stars"></div>
        <p class="cr-card__kicker">${icon('lock')} Secret word</p>
        <p style="margin:10px 0 16px;font:600 15px/1.4 var(--f-body);color:#FBEFF2" data-v="hint"></p>
        <div class="cr-board" data-board></div><p class="cr-board__msg" data-v="win"></p></div></aside>`);
    const inp = $('[data-k=word]', s);
    const paint = () => {
      const n = C.normalizeWord(W.input);
      const len = Math.max(C.WORD_MIN, Math.min(C.WORD_MAX, n.word.replace(/[^A-Z]/g, '').length || 5));
      const letters = n.display.replace(/\s/g, '').split('');
      $('[data-tiles]', s).innerHTML = Array.from({ length: Math.max(len, letters.length) }, (_, i) => `<span class="${letters[i] ? 'is-on' : ''}${n.ok ? ' is-ok' : ''}">${esc(letters[i] || '')}</span>`).join('');
      $('[data-tiles]', s).classList.toggle('is-bad', !!W.input && !n.ok);
      const msg = $('[data-msg]', s);
      msg.textContent = !W.input ? `Use ${C.WORD_MIN} to ${C.WORD_MAX} letters.` : n.ok ? `Perfect: ${n.length} letters. In the game: ${n.word}.` : n.error;
      msg.style.color = W.input && !n.ok ? '#B91C1C' : n.ok ? '#15803D' : '';
      if (n.ok) { W.word = n.word; W.display = n.display; } else { W.word = ''; W.display = ''; }
      // sample board: one wrong guess, one close, the answer
      const ans = n.ok ? n.word : 'SMILE'.padEnd(len, 'S').slice(0, len);
      const rows = [];
      const guess1 = ans.split('').map((ch, i) => (i % 3 === 0 ? ch : 'EIOUAN'[i % 6])).join('');
      [guess1, ans].forEach((g, ri) => rows.push(`<div class="cr-board__row">${g.split('').map((ch, i) => `<span class="${ri === 1 ? 'g' : ch === ans[i] ? 'g' : ans.includes(ch) ? 'y' : 'x'}">${ri === 1 && !n.ok ? '' : ch}</span>`).join('')}</div>`));
      for (let r = 0; r < 2; r++) rows.unshift(`<div class="cr-board__row">${ans.split('').map(() => '<span class="x"></span>').join('')}</div>`);
      $('[data-board]', s).innerHTML = rows.reverse().join('');
      $('[data-v=hint]', s).textContent = 'Clue: ' + C.fill(W.hint || '', cfg());
      $('[data-v=win]', s).textContent = n.ok ? C.fill(W.win || '', cfg()) : '';
    };
    bindInput(inp, () => W.input, (v) => { W.input = v; }, { after: paint });
    const fillBind = (k) => { const el = $(`[data-k=${k}]`, s); el.value = C.fill(W[k] || '', cfg()); el.addEventListener('input', () => { W[k] = el.value; paint(); changed(); }); };
    ['hint', 'win', 'lose'].forEach(fillBind);
    $$('[data-idea]', s).forEach((b) => b.addEventListener('click', () => { W.input = b.dataset.idea; inp.value = W.input; paint(); changed(); inp.focus(); }));
    paint();
    return s;
  };

  /* ------------------------------------------------------------------ ready + chapters */
  RENDER.ready = () => {
    const c = cfg(), P = C.PRODUCTS[c.product];
    C.prefillChapters(c);
    const chs = C.chaptersFor(c.product);
    const inc = [
      ['names', `${esc(c.couple.from)} for ${esc(c.couple.to)}`],
      ['start', c.start.date ? `Day one: ${esc(U.dateLabel(c.start.date))}${c.start.city ? ', ' + esc(c.start.city.name) : ''}` : 'Day one'],
      ['song', `Song: ${esc(c.song.title)}`],
      ['photos', `${c.photos.length} ${c.photos.length === 1 ? 'photo' : 'photos'}`],
      ['letter', 'The letter'],
      ['secret', `Secret word: ${esc(c.secretWord.display || '—')}`],
    ];
    const s = section(`<div class="cr-step__main">
        ${kicker(3)}
        <h1 class="cr-title" tabindex="-1">All set! <em>${esc(toName())}</em>'s gift is ready.</h1>
        <p class="cr-lead">We've already put everything together from your answers. Below are the bonus chapters: they all come pre-written, and you can turn them on or off or rewrite whatever you like.</p>
        <div class="cr-section">
          <h2>Bonus chapters <span class="cr-help" style="font-weight:500" data-oncount></span></h2>
          <div class="cr-chapters" data-chapters></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="Gift summary"><div class="cr-card">
        <div class="cr-summary"><span class="cr-summary__cover"${c.photos[0] ? ` data-photo-id="${esc(c.photos[0].id)}" data-focus` : ''}></span>
          <div><p class="cr-card__kicker">${icon(c.product === 'livro' ? 'book' : c.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p><h3>For ${esc(c.couple.to)}</h3><p>with love, from ${esc(c.couple.from)}</p></div></div>
        <ul class="cr-included">${inc.map(([st, t]) => `<li>${icon('check')}<span>${t}</span><button type="button" class="cr-linkbtn" data-goto="${st}">edit</button></li>`).join('')}</ul>
      </div></aside>`);
    const box = $('[data-chapters]', s);
    box.innerHTML = chs.map((d) => chapterCard(d)).join('');
    const count = () => { const n = chs.filter((d) => c.chapters[d.id] && c.chapters[d.id].on).length; $('[data-oncount]', s).textContent = `· ${n} of ${chs.length} turned on`; };
    count();
    $$('[data-goto]', s).forEach((b) => b.addEventListener('click', () => goTo(b.dataset.goto)));
    box.addEventListener('click', (e) => {
      const sw = e.target.closest('.cr-switch');
      if (sw) {
        const id = sw.dataset.ch, on = sw.getAttribute('aria-checked') !== 'true';
        c.chapters[id].on = on; sw.setAttribute('aria-checked', String(on));
        sw.closest('.cr-chapter').classList.toggle('is-on', on);
        count(); changed(); return;
      }
      const ed = e.target.closest('.cr-chapter__edit');
      if (ed) { toggleEditor(ed); return; }
      const add = e.target.closest('[data-add]');
      if (add) { const card = add.closest('.cr-chapter'); const d = C.chapterById(card.dataset.id); const arr = listOf(d); arr.push(blankItem(d)); changed(); rebuild(card); return; }
      const rm = e.target.closest('[data-rm]');
      if (rm) { const card = rm.closest('.cr-chapter'); const d = C.chapterById(card.dataset.id); listOf(d).splice(+rm.dataset.rm, 1); changed(); rebuild(card); }
    });
    box.addEventListener('input', (e) => {
      const el = e.target.closest('[data-path]'); if (!el) return;
      const card = el.closest('.cr-chapter'); const ch = c.chapters[card.dataset.id];
      setPath(ch, el.dataset.path, el.type === 'number' ? Number(el.value) : el.value);
      if (el.tagName === 'SELECT' && el.dataset.photoSel !== undefined) { const im = el.parentElement.querySelector('img'); if (im) { im.dataset.photoId = el.value; paintImgs(el.parentElement); } }
      changed({ cta: false });
    });
    return s;
  };
  const listOf = (d) => { const ch = cfg().chapters[d.id]; const k = d.listKey || 'items'; if (!ch[k]) ch[k] = []; return ch[k]; };
  const blankItem = (d) => Object.fromEntries(d.item.map((f) => [f.k, f.type === 'number' ? 1 : f.type === 'city' ? null : f.type === 'photo' ? (cfg().photos[0] ? cfg().photos[0].id : '') : '']));
  function setPath(obj, path, val) { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach((k) => { o = o[k]; }); o[ks[ks.length - 1]] = val; }
  function chapterCard(d) {
    const ch = cfg().chapters[d.id] || {};
    const today = new Date();
    return `<article class="cr-chapter${ch.on ? ' is-on' : ''}" data-id="${d.id}">
      <div class="cr-chapter__head">
        <div><h3 class="cr-chapter__title" id="cht-${d.id}">${esc(d.title)}${C.PRODUCTS[cfg().product].id === 'both' ? `<span class="cr-chapter__tag">${d.product === 'retro' ? 'Story Recap' : 'Love Book'}</span>` : ''}${d.seasonal && today.getMonth() >= 10 ? '<span class="cr-chapter__tag">Christmas season</span>' : ''}</h3>
          <p class="cr-chapter__blurb">${esc(d.blurb)}</p>
          <p class="cr-chapter__effort">${icon('clock')} ${esc(d.effort)}</p></div>
        <div class="cr-chapter__actions">
          <button type="button" class="cr-chapter__edit" aria-expanded="false" aria-controls="chb-${d.id}">Edit ${icon('chev-down')}</button>
          <button type="button" class="cr-switch" role="switch" aria-checked="${!!ch.on}" aria-labelledby="cht-${d.id}" data-ch="${d.id}"></button>
        </div>
      </div>
      <div class="cr-chapter__body" id="chb-${d.id}" hidden></div>
    </article>`;
  }
  function toggleEditor(btn) {
    const card = btn.closest('.cr-chapter'), body = $('.cr-chapter__body', card);
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
    if (open) { rebuild(card); const f = $('input,textarea,select', body); if (f) f.focus({ preventScroll: true }); }
  }
  function fieldHTML(f, value, path) {
    const label = C.fill(f.label, cfg());
    const v = typeof value === 'string' ? C.fill(value, cfg()) : value;
    if (f.type === 'textarea') return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><textarea maxlength="${f.max || 200}" data-path="${path}">${esc(v || '')}</textarea></label>`;
    if (f.type === 'number') return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><input type="number" min="${f.min || 0}" max="${f.max || 99}" value="${esc(v)}" data-path="${path}"></label>`;
    if (f.type === 'date') return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><input type="date" value="${esc(v || '')}" data-path="${path}"></label>`;
    if (f.type === 'city') return `<div class="cr-field"><span class="cr-field__label">${esc(label)}</span><div data-city-path="${path}"></div></div>`;
    if (f.type === 'photo') {
      const ph = cfg().photos;
      return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><span class="cr-photo-pick"><img alt="" ${v ? `data-photo-id="${esc(v)}" data-focus` : ''}><select data-path="${path}" data-photo-sel>${ph.map((p, i) => `<option value="${esc(p.id)}"${p.id === v ? ' selected' : ''}>Photo ${i + 1}${p.caption ? ' · ' + esc(p.caption.slice(0, 30)) : i === 0 ? ' · cover' : ''}</option>`).join('')}</select></span></label>`;
    }
    return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><input type="text" maxlength="${f.max || 80}" value="${esc(v || '')}" ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} data-path="${path}"></label>`;
  }
  function rebuild(card) {
    const d = C.chapterById(card.dataset.id), ch = cfg().chapters[d.id], body = $('.cr-chapter__body', card);
    let h = '';
    (d.fields || []).forEach((f) => { h += fieldHTML(f, ch[f.k], f.k); });
    if (d.list) {
      const arr = listOf(d), k = d.listKey || 'items';
      arr.forEach((it, i) => {
        h += `<div class="cr-item"><div class="cr-item__head"><span>${d.monthLabels ? U.MESES[i] : `${d.id === 'timeline' ? 'Moment' : 'Item'} ${i + 1}`}</span>${arr.length > d.min ? `<button type="button" class="cr-linkbtn" data-rm="${i}">remove</button>` : ''}</div>
          ${d.item.map((f) => fieldHTML(f, it[f.k], `${k}.${i}.${f.k}`)).join('')}</div>`;
      });
      if (arr.length < d.max) h += `<button type="button" class="btn btn--ghost" data-add style="--h:44px;justify-self:start">${icon('plus')} Add</button>`;
    }
    body.innerHTML = h;
    $$('[data-city-path]', body).forEach((w) => {
      const path = w.dataset.cityPath;
      const get = () => path.split('.').reduce((o, k) => (o ? o[k] : null), ch);
      mountCity(w, get, (v) => setPath(ch, path, v));
    });
    paintImgs(body);
  }

  /* ------------------------------------------------------------------ drafts */
  const draftsDlg = $('#cr-drafts');
  function draftRow(d) {
    const p = C.PRODUCTS[d.product] || C.PRODUCTS.both;
    const cur = draft && d.id === draft.id;
    return `<li class="cr-draft${cur ? ' is-current' : ''}" data-draft="${esc(d.id)}">
      <span class="cr-draft__cover" data-cover="${esc(d.id)}">${icon('heart')}</span>
      <span><b>${esc(d.name)}</b><small>${esc(p.label)} · ${d.photos} ${d.photos === 1 ? 'photo' : 'photos'} · ${esc(U.ago(d.updatedAt))}${cur ? ' · open now' : ''}</small></span>
      <span class="cr-draft__btns">
        ${cur ? '' : `<button type="button" class="cr-draft__open" data-open>Open</button>`}
        <button type="button" data-export aria-label="Export ${esc(d.name)}">${icon('download')}</button>
        <button type="button" data-del aria-label="Delete ${esc(d.name)}">${icon('trash')}</button>
      </span></li>`;
  }
  function bindDraftRows(scope) {
    $$('[data-cover]', scope).forEach(async (el) => {
      const sm = S.list().find((x) => x.id === el.dataset.cover);
      if (sm && sm.cover) { const u = await S.resolveURL(sm.cover, ROOT); if (u) { el.style.backgroundImage = `url("${u}")`; el.innerHTML = ''; } }
    });
  }
  function renderDrafts() {
    const all = S.list();
    $('#cr-drafts-list').innerHTML = all.length ? all.map(draftRow).join('') : '<li class="cr-empty">No drafts yet.</li>';
    bindDraftRows($('#cr-drafts-list'));
  }
  document.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-draft]'); if (!row) return;
    const id = row.dataset.draft;
    if (e.target.closest('[data-open]')) { const d = S.get(id); if (d) { if (draftsDlg.open) draftsDlg.close(); if (draft) S.flush(draft); openDraft(d); U.toast(`Opened the draft “${S.draftName(d.config)}”.`); } }
    if (e.target.closest('[data-export]')) {
      try { const blob = await S.exportDraft(id); U.download(blob, `gift-${S.draftName(S.get(id).config).replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.json`); }
      catch (err) { U.toast(err.message); }
    }
    if (e.target.closest('[data-del]')) {
      const name = S.draftName(S.get(id).config);
      if (!confirm(`Delete the draft “${name}” and its photos from this browser? This can't be undone.`)) return;
      await S.remove(id);
      if (draft && draft.id === id) { draft = null; pending = null; goTo('product', { replace: true }); }
      renderDrafts(); if (stepId === 'product') goTo('product', { push: false, instant: true, noFocus: true });
      U.toast('Draft deleted.');
    }
  });
  $('#cr-drafts-open').addEventListener('click', () => { renderDrafts(); draftsDlg.showModal(); });
  $('#cr-new').addEventListener('click', () => { if (draft) S.flush(draft); draft = null; pending = null; draftsDlg.close(); goTo('product'); });
  $('#cr-demo').addEventListener('click', () => { if (draft) S.flush(draft); const d = S.create(C.demo(), 'ready'); draftsDlg.close(); openDraft(d, 'ready'); U.toast('This is the sample couple, Bia and Léo. Change anything you like.'); });
  $('#cr-import').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = await S.importDraft(await f.text()); draftsDlg.close(); openDraft(d); U.toast('Draft imported.'); } catch (err) { U.toast(err.message); }
  });

  /* ------------------------------------------------------------------ start */
  function resumeMessage(c) {
    const done = [];
    if (c.couple.from && c.couple.to) done.push('your names');
    if (c.start.date) done.push('day one');
    if (c.song.title) done.push('your song');
    if (c.photos.length) done.push(`${c.photos.length} ${c.photos.length === 1 ? 'photo' : 'photos'}`);
    if (c.letter.text.trim()) done.push('your letter');
    if (!done.length) return 'Picking up where you left off.';
    const list = done.length > 1 ? done.slice(0, -1).join(', ') + ' and ' + done[done.length - 1] : done[0];
    return `Picking up where you left off: we already have ${list}.`;
  }
  function init() {
    if (window.LCDB) { LCDB.track('view_criar'); LCDB.notice(); }   // simple metric + maintenance banner (admin panel)
    const q = new URLSearchParams(location.search);
    const fromHash = (STEPS.find((s) => '#' + s.hash === location.hash) || {}).id;
    const wantProduct = C.productAlias(q.get('produto'));
    if (q.get('plano')) { try { sessionStorage.setItem('lc.gift.v1.plan', q.get('plano')); } catch (er) { /* ignore */ } }
    if (q.get('d')) {
      const d = S.get(q.get('d'));
      if (d) { draft = d; S.setCurrent(d.id); goTo(fromHash && fromHash !== 'product' ? fromHash : d.step || 'names', { replace: true, instant: true }); return; }
    }
    if (q.has('novo') || wantProduct) {
      pending = wantProduct;
      goTo('product', { replace: true, instant: true });
      return;
    }
    const cur = S.current();
    if (cur) {
      draft = cur;
      goTo(cur.step || 'names', { replace: true, instant: true });
      setTimeout(() => U.toast(resumeMessage(cur.config)), 400);
      return;
    }
    goTo('product', { replace: true, instant: true });
  }
  addEventListener('pagehide', () => { if (draft) S.flush(draft); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && draft) S.flush(draft); });
  init();
})();
