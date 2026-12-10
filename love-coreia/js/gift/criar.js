/* Love Cupido · criar.html · editor do presente
   Fluxo: escolha do presente → nomes → dia 1 (data, hora, cidade) → música → fotos → carta → palavra secreta → pronto
   (capítulos opcionais já preenchidos) → prévia / checkout. Uma pergunta por tela, salvamento automático,
   retomada de onde parou. Depende de: config.js, derive.js, adapter.js, store.js, ui.js. */
(function () {
  'use strict';
  const C = window.LCGiftConfig, G = window.LCGiftDerive, S = window.LCGiftStore, U = window.LCGiftUI;
  const koCache = { key: '', n: null };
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
  let pending = 'retro';     // 한국판: 스토리(retro)만 판매
  let stepId = 'product';
  let liveTimer = null;
  const photoURL = {};       // id → URL exibível

  const stage = $('#cr-stage'), nextBtn = $('#cr-next'), altBtn = $('#cr-alt'), hint = $('#cr-hint');
  const cfg = () => draft.config;
  const prod = () => C.PRODUCTS[(draft ? cfg().product : pending) || 'retro'] || C.PRODUCTS.retro || Object.values(C.PRODUCTS)[0];
  const toName = () => (draft && cfg().couple.to.trim()) || '사랑하는 사람';
  const fromName = () => (draft && cfg().couple.from.trim()) || '나';

  /* ------------------------------------------------------------------ salvar */
  const savedEl = $('#cr-saved');
  let savedT;
  S.on('saved', () => {
    savedEl.innerHTML = `${icon('check')}<span>저장됨</span>`; savedEl.classList.add('is-on');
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
    if (stepId === 'product') return (draft || pending) ? [] : [{ k: 'product', msg: '시작하려면 선물을 골라 주세요.' }];
    if (stepId === 'ready') return C.validate(cfg()).errors;
    return C.validateStep(cfg(), stepId);
  }
  function updateCTA() {
    const errs = errors();
    const label = stepId === 'product' ? (draft ? '계속하기' : '시작하기') : stepId === 'ready' ? '플랜 고르기' : stepId === 'secret' ? '완성된 선물 보기' : '다음';
    $('span', nextBtn).textContent = label;
    nextBtn.setAttribute('aria-disabled', errs.length ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = errs.length ? errs[0].msg : stepId === 'ready' ? '미리보기를 확인하고 플랜을 고른 뒤에 결제해요.' : '';
    altBtn.hidden = stepId !== 'ready';
    if (stepId === 'ready') altBtn.innerHTML = `${icon('eye')} 미리보기`;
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
    const c = C.blank((product && C.PRODUCTS[product]) ? product : 'retro');
    if (new Date().getMonth() >= 10 && c.chapters && c.chapters.christmas) c.chapters.christmas.on = true;      // novembro/dezembro: capítulo de Natal já ligado
    draft = S.create(c, 'names');
  }
  function openDraft(d, step) {
    draft = d; S.setCurrent(d.id);
    Object.keys(photoURL).forEach((k) => delete photoURL[k]);
    goTo(step || d.step || 'names', { replace: true });
  }

  /* ------------------------------------------------------------------ helpers de formulário */
  function section(html) { const s = document.createElement('section'); s.innerHTML = html; return s; }
  const kicker = (part) => `<p class="cr-kicker">${icon('heart')} ${part} / 3단계 · ${['', '우리 둘', '추억', '완성'][part]}</p>`;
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

  /* 도시/장소 콤보박스
     1) 내장 목록: config.js의 한국 도시·여행지(한국어 지역명) + js/gift/places.js(오프라인 지명 사전, 한국어 이름, 한국 우선 순위);
     2) 잘 안 나오면: OpenStreetMap(Nominatim) 온라인 검색 (입력이 멈춘 뒤, 초당 1번, 최대 4초);
     3) 그래도 없으면: 지도에 직접 표시하거나 좌표 입력. 어느 경우에도 저장은 막히지 않음. */
  const PL = window.LCGiftPlaces;
  const ccName = (() => {
    let dn = null; try { dn = new Intl.DisplayNames(['ko-KR'], { type: 'region' }); } catch (e) { /* 오래된 브라우저 */ }
    return (cc) => { if (!cc) return ''; try { return (dn && dn.of(cc)) || cc; } catch (e) { return cc; } };
  })();
  // places.js의 한국 행정구역(영문) → 한국어 (짧은 이름, 전체 이름)
  const KR_ADMIN = {
    'Seoul': ['서울', '서울특별시'], 'Busan': ['부산', '부산광역시'], 'Incheon': ['인천', '인천광역시'], 'Daegu': ['대구', '대구광역시'], 'Daejeon': ['대전', '대전광역시'],
    'Gwangju': ['광주', '광주광역시'], 'Ulsan': ['울산', '울산광역시'], 'Sejong': ['세종', '세종특별자치시'], 'Gyeonggi': ['경기', '경기도'], 'Gangwon': ['강원', '강원특별자치도'],
    'North Chungcheong': ['충북', '충청북도'], 'South Chungcheong': ['충남', '충청남도'], 'North Jeolla': ['전북', '전북특별자치도'], 'South Jeolla': ['전남', '전라남도'],
    'North Gyeongsang': ['경북', '경상북도'], 'South Gyeongsang': ['경남', '경상남도'], 'Jeju': ['제주', '제주특별자치도'],
  };
  // 오프라인 사전은 영문 행정구역, 온라인(OSM, ko)은 '부산광역시'·'경상남도' 같은 한국어 이름
  const krAdmin = (a) => {
    const s = String(a || '').trim();
    const k = Object.keys(KR_ADMIN).find((x) => s.indexOf(x) === 0 || s === KR_ADMIN[x][1] || s === KR_ADMIN[x][0] || (s.length > 2 && KR_ADMIN[x][1].indexOf(s) === 0));
    return k ? KR_ADMIN[k] : [s, s];
  };
  // 검색 결과 → 초안에 저장되는 도시 객체 ({ name, uf, region, country, lat, lng, tz }). 한국: country 'KR', uf = 짧은 지역명. 해외: uf = country = 한국어 나라 이름
  const toCity = (p) => {
    if (p.city) return C.clone(p.city);
    const cc = p.cc || '', kr = cc === 'KR', ad = kr ? krAdmin(p.admin) : null;
    return { name: p.name, uf: kr ? ad[0] : ccName(cc), region: kr ? ad[1] : ccName(cc), country: kr ? 'KR' : ccName(cc), cc,
      lat: p.lat, lng: p.lng, tz: p.tz || (PL ? PL.guessTz(p.lat, p.lng, cc) : 'Asia/Seoul') };
  };
  const ONLINE = new Map();                       // 이번 세션의 온라인 검색 캐시

  /* 장소를 표시하는 작은 지도: 탭하면 핀, 끌면 이동, + / − 확대·축소. 알려진 장소가 참고로 보임 */
  function pinMap(box, onPin) {
    box.innerHTML = `<div class="cr-pinmap"><canvas aria-label="지도: 눌러서 장소를 표시하세요" role="img"></canvas>
      <div class="cr-pinmap__zoom"><button type="button" data-z="1" aria-label="확대">+</button><button type="button" data-z="-1" aria-label="축소">−</button></div></div>`;
    const cv = $('canvas', box), g = cv.getContext('2d'), T = 256, D2R = Math.PI / 180;
    const wx = (lng) => (lng + 180) / 360 * T, wy = (lat) => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * D2R); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T; };
    const lngOf = (X) => X / T * 360 - 180, latOf = (Y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / T))) / D2R;
    const st = { X: wx(127.8), Y: wy(36.3), z: 6, pin: null };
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
      // 알려진 장소 (인기순, 가까울수록 더 많이)
      if (PL) {
        const min = st.z < 3.5 ? 9 : st.z < 5 ? 8 : st.z < 6.5 ? 6 : 3, boxes = [];
        g.font = "600 11px 'Noto Sans KR', Figtree, system-ui, sans-serif"; g.textBaseline = 'middle';
        PL.nearest(latOf(st.Y), lngOf(st.X), { limit: 140, lang: 'ko' }).filter((p) => p.pop >= min).sort((a, b) => b.pop - a.pop).slice(0, 40).forEach((p) => {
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
      if (st.z < 7) zoomBy(Math.min(3, 7 - st.z), x, y); else redraw();      // 멀리서 처음 누르면 확대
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
        <input type="text" class="cr-input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="도시나 장소 이름을 입력해 보세요: 부산, 오사카…" data-k="city">
        <ul class="cr-combo__list" role="listbox" id="${id}" hidden></ul>
      </div>
      <p class="cr-help cr-city-status" aria-live="polite"></p>
      <div class="cr-manual" hidden>
        <p class="cr-help cr-manual__msg"></p>
        <div class="cr-pinbox"></div>
        <div class="cr-grid2">
          <label class="cr-field cr-field--full"><span class="cr-field__label">장소 이름</span><input type="text" maxlength="40" data-m="name"></label>
          <label class="cr-field"><span class="cr-field__label">위도</span><input type="text" inputmode="decimal" data-m="lat" placeholder="37.57"></label>
          <label class="cr-field"><span class="cr-field__label">경도</span><input type="text" inputmode="decimal" data-m="lng" placeholder="126.98"></label>
          <label class="cr-field cr-field--full"><span class="cr-field__label">시간대</span><select data-m="tz"></select></label>
        </div>
      </div>`;
    const input = $('input[role=combobox]', wrap), list = $('ul', wrap), status = $('.cr-city-status', wrap), manual = $('.cr-manual', wrap);
    let opts = [], active = -1, online = null, seq = 0, timer = 0, pm = null;   // online: null | 'busy' | [] | [장소]
    const q = () => input.value.trim();
    const showStatus = () => {
      const c = get();
      status.innerHTML = c && typeof c.lat === 'number'
        ? `<span class="cr-city-ok">${icon('check')} ${esc(C.cityLabel(c))} · 시간대: ${esc(c.tz)}</span>`
        : `찾는 곳이 없나요? <button type="button" class="cr-linkbtn" data-manual>지도에 표시하거나 좌표 입력하기</button>`;
    };
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
    const sub = (p) => {
      if (p.city) return p.city.country === 'KR' ? (p.city.region || p.city.uf || '') : (p.city.country || p.city.uf || '');
      const cc = p.cc || '';
      if (cc === 'KR') return krAdmin(p.admin)[1] + (p.source === 'osm' ? ' · OpenStreetMap' : '');
      return [ccName(cc), p.source === 'osm' ? 'OpenStreetMap' : ''].filter(Boolean).join(' · ');
    };
    const near = (a, b) => Math.abs(a.lat - b.lat) + Math.abs(a.lng - b.lng) < 0.3;
    // 1순위: config.js의 한국어 도시 목록, 2순위: places.js (한국 우선)
    const local = (text) => {
      const mine = C.searchCities(text, 8).map((c) => ({ city: c, name: c.name, lat: c.lat, lng: c.lng, match: (PL && PL.fold(c.name).indexOf(PL.fold(text)) === 0) || c.name.indexOf(text) === 0 ? 1000 : 600, source: 'list' }));
      if (!PL) return mine;
      const more = PL.search(text, { lang: 'ko', cc: 'KR', limit: 8 }).filter((p) => !mine.some((m) => near(m, p)));
      return mine.concat(more).slice(0, 8);
    };
    const wantOnline = (text, found) => PL && text.length >= 2 && !(found.length && found[0].match >= 800);
    const askOnline = (text) => {
      clearTimeout(timer);
      const key = PL.fold(text);
      if (ONLINE.has(key)) { online = ONLINE.get(key); return; }
      online = 'busy';
      const my = ++seq;
      timer = setTimeout(() => {
        PL.onlineSearch(text, { lang: 'ko', limit: 5, timeout: 4000 }).then((res) => {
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
      const extra = Array.isArray(online) ? online.filter((o) => !found.some((f) => near(f, o))) : [];
      opts = found.concat(extra);
      const none = !opts.length && online !== 'busy';
      if (none || (opts.length && Array.isArray(online))) opts.push({ pin: true });
      if (active >= opts.length) active = -1;
      list.innerHTML = opts.map((c, i) => c.pin
        ? `<li role="option" id="${id}-${i}" aria-selected="${i === active}" data-i="${i}" class="cr-combo__act">${none ? `<span>“${esc(text.slice(0, 40))}”을(를) 찾지 못했어요. <b>지도에 표시하기</b></span>` : '<span><b>여기에 없나요? 지도에 표시하기</b></span>'}</li>`
        : `<li role="option" id="${id}-${i}" aria-selected="${i === active}" data-i="${i}"><span>${esc(c.name)}</span><small>${esc(sub(c))}</small></li>`).join('')
        + (online === 'busy' ? `<li class="cr-combo__empty" role="option" aria-disabled="true">${opts.length ? '온라인 지도에서 더 찾는 중…' : `온라인 지도에서 “${esc(text.slice(0, 40))}” 찾는 중…`}</li>` : '');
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
      if (e.isComposing) return;                 // 한글 입력(IME) 조합 중에는 방향키/엔터를 가로채지 않음
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(); if (!opts.length) return; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; render(true); }
      else if (e.key === 'Enter') { if (!list.hidden && opts.length) { e.preventDefault(); pick(opts[Math.max(0, active)]); } }
      else if (e.key === 'Escape') close();
    });
    // 고르지 않고 나갔지만 입력이 목록의 이름과 정확히 같으면 선택된 것으로
    input.addEventListener('blur', () => setTimeout(() => {
      if (!get() && opts[0] && !opts[0].pin && opts[0].match >= 1000 && document.activeElement !== input && list.hidden === false) pick(opts[0]); else close();
    }, 180));
    list.addEventListener('mousedown', (e) => e.preventDefault());
    list.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) pick(opts[+li.dataset.i]); });

    /* 직접 입력: 작은 지도 + 좌표 + 시간대 */
    const fld = (k) => $(`[data-m=${k}]`, manual);
    const num = (s) => parseFloat(String(s).replace(',', '.'));
    function openManual() {
      manual.hidden = false;
      const sel = fld('tz');
      if (!sel.options.length) {
        const zones = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['Asia/Seoul']).filter((z) => /^(America|Europe|Africa|Asia|Atlantic|Australia|Pacific|Indian)\//.test(z));
        sel.innerHTML = zones.map((z) => `<option${z === 'Asia/Seoul' ? ' selected' : ''}>${esc(z)}</option>`).join('');
      }
      if (!fld('name').value) fld('name').value = q().replace(/[,·].*$/, '').trim();
      $('.cr-manual__msg', manual).textContent = '지도를 눌러 장소를 표시하거나(끌어서 이동, + / − 로 확대) 위도와 경도를 입력해 주세요. 저장해 두고 나중에 다시 와도 돼요.';
      if (!pm) pm = pinMap($('.cr-pinbox', manual), (lat, lng) => { fld('lat').value = lat; fld('lng').value = lng; autoTz(lat, lng); update(); });
      const c = get(), lat = num(fld('lat').value), lng = num(fld('lng').value);
      if (isFinite(lat) && isFinite(lng)) pm.set(lat, lng, 9);
      else if (c && typeof c.lat === 'number') pm.set(c.lat, c.lng, 9);
      else { const nr = PL && q() ? PL.search(q(), { limit: 1, lang: 'ko', cc: 'KR' })[0] : null; if (nr) pm.center(nr.lat, nr.lng, 6); else pm.center(36.3, 127.8, 6); }
      setTimeout(() => { pm.redraw(); const bx = $('.cr-pinbox', manual); if (bx.scrollIntoView) bx.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
    }
    const autoTz = (lat, lng) => {
      if (!PL) return;
      const tz = PL.guessTz(lat, lng), sel = fld('tz');
      if (tz && ![...sel.options].some((o) => o.value === tz)) sel.insertAdjacentHTML('afterbegin', `<option>${esc(tz)}</option>`);
      if (tz) sel.value = tz;
    };
    function update() {
      const name = fld('name').value.trim() || q().replace(/[,·].*$/, '').trim(), lat = num(fld('lat').value), lng = num(fld('lng').value), tz = fld('tz').value;
      if (name && isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        const n = PL ? PL.nearest(lat, lng)[0] : null;                    // 가장 가까운 알려진 장소로 나라(와 아주 가까우면 지역)
        const cc = n && n.km < 300 ? n.cc : '', kr = cc === 'KR', ad = kr ? krAdmin(n.admin) : null;
        set({ name, uf: kr ? (n.km < 60 ? ad[0] : '') : ccName(cc), region: kr ? (n.km < 60 ? ad[1] : '') : ccName(cc), country: kr || !cc ? 'KR' : ccName(cc), cc,
          lat, lng, tz: tz || 'Asia/Seoul' });
        input.value = name;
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

  /* ================================================================== passos */
  const RENDER = {};

  RENDER.product = () => {
    const cur = draft ? cfg().product : pending;
    const card = (id, ic, tags, flag) => {
      const p = C.PRODUCTS[id];
      if (!p) return '';      // edição coreana: só existe 'retro'
      return `<button type="button" role="radio" class="cr-product cr-product--${id}" data-product="${id}" aria-checked="${cur === id}">
        ${flag ? `<span class="cr-product__flag">${flag}</span>` : ''}
        <span class="cr-product__art">${icon(ic)}</span>
        <span><span class="cr-product__name">${p.label}</span><span class="cr-product__sub">${p.sub}</span>
          <span class="cr-product__tags">${tags.map((t) => `<span>${t}</span>`).join('')}</span></span>
        <span class="cr-product__radio">${icon('check')}</span></button>`;
    };
    const drafts = S.list().filter((d) => !draft || d.id !== draft.id).slice(0, 3);
    const s = section(`<div class="cr-step__main">
        <p class="cr-kicker">${icon('sparkle')} 함께 만들어요</p>
        <h1 class="cr-title" tabindex="-1"><em>우리 둘</em>의 한 해를 선물해요</h1>
        <p class="cr-lead">한 화면에 하나씩, 여섯 가지 간단한 질문이면 끝나요. 만드는 동안 모든 내용은 이 브라우저에 저장되고, 미리보기를 확인한 뒤에 결제해요.</p>
        <div class="cr-products" role="radiogroup" aria-label="선물 고르기">
          ${card('retro', 'film', ['애니메이션 화면 36장', '사진 최대 10장', '우리의 노래와 함께'])}
        </div>
        ${drafts.length ? `<div class="cr-resume"><h2>또는 이어서 만들기</h2><ul class="cr-drafts">${drafts.map(draftRow).join('')}</ul></div>` : ''}
      </div>
      <aside class="cr-step__side" aria-label="선물 안내">
        <div class="cr-card">
          <p class="cr-card__kicker">${icon('gift')} 이렇게 만들어져요</p>
          <ol class="cr-explain" style="border:0;padding:0;margin-top:14px;background:none">
            <li><b>1</b><span>두 사람의 이름, 처음 만난 날, 우리의 노래를 알려 주고 사진을 골라요.</span></li>
            <li><b>2</b><span>그날 밤의 달, 함께한 날수, 두 사람만의 숫자까지 담아 바로 선물을 만들어 드려요.</span></li>
            <li><b>3</b><span>미리보기를 보고 플랜을 고르면, 전할 링크와 QR 코드를 받아요.</span></li>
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
    const seg = (key, val) => ['ele', 'ela', 'neutro'].map((v) => `<button type="button" role="radio" data-pron="${key}" data-v="${v}" aria-checked="${val === v}">${v === 'neutro' ? '이름으로' : v}</button>`).join('');
    const s = section(`<div class="cr-step__main">
        ${kicker(1)}
        <h1 class="cr-title" tabindex="-1">누가 <em>누구에게</em> 주는 선물인가요?</h1>
        <p class="cr-lead">평소에 서로 부르는 이름을 써 주세요. 이름은 표지와 편지, 여러 화면에 나와요.</p>
        <div class="cr-form">
          <label class="cr-field"><span class="cr-field__label">내 이름 또는 애칭</span><input type="text" maxlength="40" autocomplete="given-name" placeholder="예: 하린" data-k="from"></label>
          <label class="cr-field"><span class="cr-field__label">누구에게 주는 선물인가요?</span><input type="text" maxlength="40" placeholder="예: 도윤" data-k="to"></label>
          <div class="cr-field" hidden><span class="cr-field__label" id="pr-to">받는 사람 호칭</span><div class="cr-seg" role="radiogroup" aria-labelledby="pr-to">${seg('toPronoun', c.toPronoun)}</div>
            <span class="cr-help" data-pron-help></span></div>
          <div class="cr-field" hidden><span class="cr-field__label" id="pr-from">내 호칭</span><div class="cr-seg" role="radiogroup" aria-labelledby="pr-from">${seg('fromPronoun', c.fromPronoun)}</div></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="표지 미리보기"><div class="cr-card cr-cover" aria-live="polite">
        <div><svg class="cr-cover__heart" aria-hidden="true"><use href="#i-heart"/></svg>
        <p class="cr-cover__to">To.</p><p class="cr-cover__name" data-v="to"></p><p class="cr-cover__from" data-v="from"></p>
        <p class="cr-cover__date">${cfg().start.date ? esc(U.dateLabel(cfg().start.date)) : '선물의 표지'}</p></div>
      </div></aside>`);
    const paint = () => {
      const to = c.to.trim(), from = c.from.trim();
      $('[data-v=to]', s).innerHTML = to ? esc(to) : '<span class="cr-placeholder">사랑하는 사람</span>';
      $('[data-v=from]', s).textContent = from ? `사랑을 담아, ${from}` : '사랑을 담아, 나';
      $('[data-pron-help]', s).textContent = '';      // 한국어: 호칭 선택 불필요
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
        <h1 class="cr-title" tabindex="-1"><em>모든 게 시작된</em> 날은 언제인가요?</h1>
        <p class="cr-lead">첫 만남, 첫 키스, 또는 사귀기 시작한 날. 어떤 날을 1일로 할지 두 사람이 정해요.</p>
        <div class="cr-form">
          <div class="cr-grid2">
            <label class="cr-field"><span class="cr-field__label">날짜</span><input type="date" data-k="date" max="${C.todayISO()}" min="1930-01-01"></label>
            <label class="cr-field"><span class="cr-field__label">시간 <small>(기억난다면)</small></span><input type="time" data-k="time"></label>
          </div>
          <div class="cr-field"><span class="cr-field__label" id="lb-city">어느 도시였나요?</span><div data-city aria-labelledby="lb-city"></div>
            <span class="cr-help">도시와 시간을 알려 주면 그날 밤의 달과 하늘을 정확히 그려요.</span></div>
          <details class="cr-more"${st.venue || st.detail ? ' open' : ''}><summary>그날 이야기 들려주기 <small style="font:500 13px var(--f-body);color:var(--ink-3)">(선택)</small> ${icon('chev-down')}</summary>
            <div class="cr-form">
              <label class="cr-field"><span class="cr-field__label">어디였나요?</span><input type="text" maxlength="60" data-k="venue" placeholder="예: 친구 생일 파티, 연남동의 작은 카페"></label>
              <label class="cr-field"><span class="cr-field__label">두 사람만 기억하는 작은 순간</span><textarea maxlength="140" data-k="detail" style="min-height:96px" placeholder="예: 네가 내 운동화에 커피를 쏟고 다섯 번이나 사과했지."></textarea>
                <span class="cr-field__meta"><span></span><span class="cr-count"></span></span></label>
            </div></details>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="그날이 알려 주는 것"><div class="cr-card cr-card--night"><div class="cr-stars"></div><div class="cr-live" data-live aria-live="polite"></div></div></aside>`);
    const live = $('[data-live]', s);
    let last = {};
    const paint = () => {
      const city = st.city;
      if (!st.date || !C.validDate(st.date) || st.date > C.todayISO()) {
        live.innerHTML = `<div class="cr-empty-live">${U.moonSVG(0.35, 'right', 84, '달')}<p>날짜를 고르면 그날이 들려주는 이야기를 볼 수 있어요. 함께한 시간, 무슨 요일이었는지, 그날의 달 모양까지요.</p></div>`;
        last = {}; return;
      }
      const tz = city ? city.tz : 'Asia/Seoul', lat = city ? city.lat : 37.57, lng = city ? city.lng : 126.98;
      const d = G.derive({ date: st.date, time: st.time, tz, lat, lng }, new Date());
      // 계절(기상학적)과 다음 기념일(1일 = 시작일, 100일 단위 + 주년)은 스토리와 같은 계산기(LCKoStories)로
      let kn = null;
      try { const key = [st.date, st.time, tz].join('|'); if (koCache.key !== key) { koCache.key = key; koCache.n = window.LCGiftAdapter.toStories(cfg()).n; } kn = koCache.n; } catch (err) { kn = null; }
      const e = d.elapsed, m = d.dayOne.moon, se = kn ? kn.dayOne.season : d.dayOne.season;
      if (kn) d.nextMilestone = kn.nextMilestone ? Object.assign({}, kn.nextMilestone, { daysLeft: Math.max(0, Math.ceil((kn.nextMilestone.at - Date.now()) / 864e5)) }) : null;
      const tick = (k, v) => { const changedV = last[k] !== undefined && last[k] !== v; last[k] = v; return changedV ? `<span class="cr-tick">${v}</span>` : v; };
      const p2 = (n) => String(n).padStart(2, '0');
      const rem = new Date(); const secs = Math.floor((rem - d.instant) / 1000);
      const hh = Math.floor(secs / 3600) % 24, mm = Math.floor(secs / 60) % 60, ss = secs % 60;
      live.innerHTML = `<p class="cr-card__kicker">${icon('clock')} 함께한 시간</p>
        <div class="cr-counter"><div><b>${tick('y', e.ymd.y)}</b><span>년</span></div><div><b>${tick('m', e.ymd.m)}</b><span>개월</span></div><div><b>${tick('d', e.ymd.d)}</b><span>일</span></div></div>
        <p class="cr-clock" aria-hidden="true">${p2(hh)}<i>:</i>${p2(mm)}<i>:</i><span data-ss>${p2(ss)}</span></p>
        <div class="cr-facts">
          <div class="cr-fact"><span class="cr-fact__ic">${icon('calendar')}</span><span><b>${esc(U.WEEKDAYS[d.dayOne.weekdayIndex] || U.weekdayOf(st.date))}이었어요</b><small>${esc(U.dateLabel(st.date))}${st.time ? ' ' + esc(U.timeLabel(st.time)) : ''} · ${U.nf(e.days)}일 전</small></span></div>
          <div class="cr-fact">${U.moonSVG(m.fraction, m.litSide, 58, `${U.moonName(m)}, ${m.illumination}% 밝음`)}<span><b>${esc(U.moonName(m))} · ${m.illumination}%</b><small>${city ? `${esc(city.name)}에서 본 달` : '도시를 고르면 달 모양이 정확해져요'}${m.southern ? ' (남반구에서는 달이 반대로 보여요)' : ''}</small></span></div>
          <div class="cr-fact"><span class="cr-fact__ic">${icon('sparkle')}</span><span><b>${esc(U.seasonName(se))}의 ${se.day}번째 날</b><small>그 뒤로 보름달 ${U.nf(d.fullMoons)}번 · 함께한 주말 ${U.nf(e.weekends)}번</small></span></div>
          ${d.nextMilestone ? `<div class="cr-fact"><span class="cr-fact__ic">${icon('star')}</span><span><b>다음 기념일: ${esc(U.milestoneLabel(d.nextMilestone))}</b><small>${U.nf(d.nextMilestone.daysLeft)}일 남았어요</small></span></div>` : ''}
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
        <h1 class="cr-title" tabindex="-1">두 사람의 <em>노래</em>는 무엇인가요?</h1>
        <p class="cr-lead">흘러나오면 서로를 바라보게 되는 그 노래요. 화면 하나의 제목이 되고, 엔딩 크레딧에도 나와요.</p>
        <div class="cr-form">
          <label class="cr-field"><span class="cr-field__label">노래 제목</span><input type="text" maxlength="80" data-k="title" placeholder="예: 너의 의미"></label>
          <label class="cr-field"><span class="cr-field__label">부른 사람 <small>(선택)</small></span><input type="text" maxlength="60" data-k="artist" placeholder="예: 아이유"></label>
          <label class="cr-field"><span class="cr-field__label">들을 수 있는 링크 <small>(선택)</small></span><input type="url" maxlength="300" data-k="url" placeholder="https://… (YouTube, 멜론, Spotify…)" inputmode="url"></label>
          <div class="cr-field"><span class="cr-field__label">오디오 파일 <small>(선택)</small></span>
            <div data-audio></div>
            <span class="cr-help">오디오를 올리면 선물 안에서 재생돼요. 파일이 없으면 기본 오르골 음악이 흘러나와요.</span></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="노래 미리보기"><div class="cr-card"><div class="cr-record">
        <div class="cr-record__disc" aria-hidden="true"><span class="cr-record__label" ${cfg().photos[0] ? `data-photo-id="${esc(cfg().photos[0].id)}" data-focus` : ''}>${cfg().photos[0] ? '' : icon('music')}</span><span class="cr-record__hole"></span></div>
        <div><p class="cr-record__title" data-v="title"></p><p class="cr-record__artist" data-v="artist"></p></div>
        <p class="cr-stat" data-v="stat"></p>
      </div></div></aside>`);
    const paint = () => {
      $('[data-v=title]', s).innerHTML = sg.title.trim() ? esc(sg.title) : '<span class="cr-placeholder">우리의 노래</span>';
      $('[data-v=artist]', s).textContent = sg.artist || '';
      const st = cfg().start; const stat = $('[data-v=stat]', s);
      if (st.date && C.validDate(st.date)) {
        const d = G.elapsed(G.zonedToInstant(st.date, st.time || '12:00', st.city ? st.city.tz : null), new Date(), st.city ? st.city.tz : null);
        stat.innerHTML = `<b>${U.nf(d.days)}×</b><span>1일부터 하루에 한 번씩 들었다면 이만큼 재생했을 거예요.</span>`;
      } else stat.hidden = true;
    };
    bindInput($('[data-k=title]', s), () => sg.title, (v) => { sg.title = v; }, { after: paint });
    bindInput($('[data-k=artist]', s), () => sg.artist, (v) => { sg.artist = v; }, { after: paint });
    bindInput($('[data-k=url]', s), () => sg.url, (v) => { sg.url = v.trim(); });
    const aw = $('[data-audio]', s);
    const paintAudio = async () => {
      if (sg.audio && sg.audio.store === 'idb') {
        const u = await S.mediaURL(sg.audio.id);
        aw.innerHTML = `<div class="cr-audio"><audio controls preload="metadata" src="${esc(u)}"></audio><button type="button" class="cr-iconbtn" data-rm aria-label="오디오 삭제">${icon('trash')}</button></div><span class="cr-help">${esc(sg.audio.name || '오디오')} · ${sg.length || ''}</span>`;
      } else {
        aw.innerHTML = `<label class="btn btn--ghost cr-file">${icon('upload')} 파일 선택<input type="file" accept="audio/*" data-k="audio"></label>${sg.audio && sg.audio.store === 'url' ? ' <span class="cr-help">예시의 오르골 음악을 사용 중</span>' : ''}`;
      }
    };
    aw.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try {
        aw.innerHTML = '<p class="cr-help">오디오를 저장하는 중…</p>';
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
        <h1 class="cr-title" tabindex="-1">이제 <em>사진</em>을 골라요</h1>
        <p class="cr-lead">첫 번째 사진이 표지가 돼요. 끌어서 순서를 바꾸고, 사진을 누르면 초점과 설명, 날짜를 정할 수 있어요.</p>
        <div class="cr-form" style="max-width:none">
          <label class="cr-drop" data-drop>
            <input type="file" accept="image/*" multiple data-k="photos" aria-describedby="ph-help">
            <span class="cr-drop__ic">${icon('image')}</span>
            <b>사진 고르기</b>
            <small id="ph-help">또는 여기로 끌어 놓기 · JPG, PNG, WebP · 최대 1600px로 줄여서 저장해요</small>
          </label>
          <div>
            <div class="cr-photo-meta"><span data-count></span><span class="cr-meter" aria-hidden="true"><i data-meter></i></span></div>
            <ul class="cr-tiles" data-tiles aria-label="사진 (보이는 순서대로)"></ul>
          </div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="표지 미리보기"><div class="cr-card">
        <p class="cr-card__kicker">${icon('focus')} 형식별 표지</p>
        <div class="cr-cover-crops" data-crops></div>
        <p class="cr-help" style="margin-top:12px">사진마다 고른 초점을 기준으로 잘라 보여 줘요.</p>
      </div></aside>`);
    const tiles = $('[data-tiles]', s), P = prod();
    const busy = [];
    const paint = () => {
      const list = cfg().photos;
      $('[data-count]', s).innerHTML = `사진 <b>${list.length}</b> / ${P.photoMax}장${list.length < P.photoRec ? ` · ${P.photoRec}장을 추천해요` : ''}`;
      $('[data-meter]', s).style.transform = `scaleX(${Math.min(1, list.length / P.photoMax)})`;
      tiles.innerHTML = list.map((p, i) => `<li class="cr-tile" data-id="${esc(p.id)}" tabindex="0" aria-label="사진 ${i + 1}${i === 0 ? ', 표지' : ''}${p.caption ? ': ' + esc(p.caption) : ''}. Enter를 눌러 조정하기.">
          <img alt="" data-photo-id="${esc(p.id)}" data-focus>
          <span class="cr-tile__n">${i + 1}</span>
          ${i === 0 ? `<span class="cr-tile__badge">${icon('star')} 표지</span>` : ''}
          ${p.caption ? `<span class="cr-tile__cap">${esc(p.caption)}</span>` : ''}
          <span class="cr-tile__tools">
            <button type="button" data-act="edit" aria-label="사진 ${i + 1}의 초점과 설명 조정">${icon('focus')}</button>
            ${i > 0 ? `<button type="button" data-act="left" aria-label="사진 ${i + 1}을 앞으로 이동">${icon('chev-l')}</button>` : ''}
            ${i < list.length - 1 ? `<button type="button" data-act="right" aria-label="사진 ${i + 1}을 뒤로 이동">${icon('chev-r')}</button>` : ''}
          </span></li>`).join('') + busy.map(() => '<li class="cr-tile cr-tile--busy" aria-hidden="true"><span>준비 중…</span></li>').join('');
      paintImgs(tiles);
      const cov = list[0];
      $('[data-crops]', s).innerHTML = ['story', 'book', 'sq'].map((k, i) => `<figure><span class="cr-crop cr-crop--${k}"${cov ? ` data-photo-id="${esc(cov.id)}" data-focus` : ''}></span><figcaption>${['스토리', '세로형', '정사각형'][i]}</figcaption></figure>`).join('');
      paintImgs($('[data-crops]', s));
    };
    async function addFiles(files) {
      const room = P.photoMax - cfg().photos.length;
      const arr = Array.from(files).slice(0, Math.max(0, room));
      if (files.length > arr.length) U.toast(`이 선물에는 사진을 ${P.photoMax}장까지 넣을 수 있어요. ${files.length - arr.length}장은 빠졌어요.`);
      for (const f of arr) {
        busy.push(1); paint();
        try {
          const ph = await S.addPhoto(draft.id, f);
          cfg().photos.push(ph);
          changed();
        } catch (err) { U.toast(err.message || '이 사진은 사용할 수 없어요.'); }
        busy.pop(); paint();
      }
      U.announce(`사진 ${cfg().photos.length}장이 추가됐어요.`);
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

    // arrastar para reordenar (mouse direto; toque com pressão de 220 ms para não brigar com a rolagem)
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
        if (!drag.ready) { clearTimeout(drag.timer); drag = null; return; }      // virou rolagem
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
      changed(); U.announce('사진 순서가 바뀌었어요.');
    };
    tiles.addEventListener('pointerup', endDrag);
    tiles.addEventListener('pointercancel', endDrag);
    tiles.addEventListener('touchmove', (e) => { if (drag && (drag.active || drag.ready)) e.preventDefault(); }, { passive: false });
    tiles.addEventListener('contextmenu', (e) => { if (e.target.closest('.cr-tile')) e.preventDefault(); });
    paint();
    return s;
  };

  /* diálogo: foco, legenda, data e lugar de uma foto */
  const dlg = $('#cr-photo');
  let dlgPhoto = null, dlgAfter = null;
  async function openPhoto(id, after) {
    const p = cfg().photos.find((x) => x.id === id); if (!p) return;
    dlgPhoto = p; dlgAfter = after;
    const img = $('#cr-focus-img'); img.src = await urlFor(p);
    img.alt = p.alt || p.caption || '사진';
    $('#cr-ph-caption').value = p.caption || ''; $('#cr-ph-date').value = p.date || ''; $('#cr-ph-place').value = p.place || '';
    $('#cr-ph-date').max = C.todayISO();
    paintFocus();
    dlg.showModal();
  }
  function paintFocus() {
    const p = dlgPhoto; if (!p) return;
    const dot = $('#cr-focus-dot');
    dot.style.left = p.focus.x + '%'; dot.style.top = p.focus.y + '%';
    dot.setAttribute('aria-label', `초점: 가로 ${Math.round(p.focus.x)}%, 세로 ${Math.round(p.focus.y)}%`);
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
      dlg.close(); changed(); U.toast('사진을 삭제했어요.');
    });
    dlg.addEventListener('close', () => { if (dlgAfter) dlgAfter(); dlgPhoto = null; });
  })();
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $$('dialog.cr-dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  RENDER.letter = () => {
    const L = cfg().letter, max = prod().letterMax;
    const starters = ['아직도 기억나, 그때…', '늘 고마워, 네가…', '시간을 되돌릴 수 있다면…', '너와 함께하면서 알게 된 건…'];
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1"><em>${esc(toName())}</em>에게 쓰는 편지</h1>
        <p class="cr-lead">완벽하지 않아도 괜찮아요. 내 마음이면 충분해요. 줄을 바꿀 때마다 선물 속 편지에서도 한 줄이 돼요.</p>
        <div class="cr-form">
          <div class="cr-field"><span class="cr-field__label" id="lb-start">어떻게 시작할지 고민되나요?</span>
            <div class="cr-chips" aria-labelledby="lb-start">${starters.map((t) => `<button type="button" class="cr-chip" data-start="${esc(t)}">${icon('plus')}${esc(t)}</button>`).join('')}</div></div>
          <label class="cr-field"><span class="cr-field__label">편지</span><textarea data-k="text" maxlength="${max + 200}" placeholder="${esc(toName())}에게, …"></textarea>
            <span class="cr-field__meta"><span>팁: 짧은 문장이 화면에서 더 예뻐 보여요.</span><span class="cr-count"></span></span></label>
          <label class="cr-field"><span class="cr-field__label">서명 <small>(선택)</small></span><input type="text" maxlength="40" data-k="sign" placeholder="예: 늘 사랑해, ${esc(fromName())}"></label>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="편지 미리보기"><div class="cr-letter"><p class="cr-letter__to">${esc(toName())}에게,</p><div class="cr-letter__lines" data-v="lines" aria-live="polite"></div><p class="cr-letter__sign" data-v="sign"></p></div></aside>`);
    const ta = $('[data-k=text]', s);
    const paint = () => {
      const lines = window.LCGiftAdapter.letterLines(L.text, 42);
      const box = $('[data-v=lines]', s), prevN = box.children.length;
      box.innerHTML = lines.length ? lines.map((l, i) => `<span${i < prevN ? ' style="animation:none"' : ''}>${esc(l)}</span>`).join('') : '<p class="cr-letter__empty">글을 쓰기 시작하면, 받는 사람이 읽게 될 모습 그대로 여기에 나타나요.</p>';
      $('[data-v=sign]', s).textContent = L.sign || (L.text.trim() ? `늘 사랑해, ${fromName()}` : '');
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
    const W = cfg().secretWord;
    const WMIN = C.WORD_MIN || 4, WMAX = C.WORD_MAX || 8;
    const jamoOf = (n) => (n && Array.isArray(n.jamo) && n.jamo.length ? n.jamo.slice() : String((n && (n.display || n.word)) || '').replace(/\s/g, '').split(''));
    const EXAMPLE = ['ㅁ', 'ㅣ', 'ㅅ', 'ㅗ', 'ㅇ', 'ㅓ', 'ㄹ', 'ㅡ'];      // 미소 + 채움
    if (!W.input && W.display) W.input = W.display;
    const ideas = ['미소', '웃음', '눈빛', '목소리', '다정함', '손길', '포옹', '향기', '용기', '배려'];
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1">${esc(toName())}에게서 <em>가장 사랑하는 것</em>은?</h1>
        <p class="cr-lead">그 사람에게서 가장 사랑하는 것을 한 단어로 적어 주세요 (한글 2~4글자 정도, 자모 ${WMIN}~${WMAX}개). 선물 안에서 작은 게임이 돼요.</p>
        <ol class="cr-explain">
          <li><b>1</b><span>${esc(toName())}에게 빈 칸과 힌트가 보여요.</span></li>
          <li><b>2</b><span>기회는 여섯 번이에요. 맞힌 자모는 초록색, 단어에 있지만 자리가 다른 자모는 노란색으로 표시돼요.</span></li>
          <li><b>3</b><span>정답을 맞히면 내 메시지가 나타나요. 게임은 자모 단위로 진행돼요: ‘미소’는 ㅁ ㅣ ㅅ ㅗ 네 칸이에요.</span></li>
        </ol>
        <div class="cr-form">
          <div class="cr-field"><label class="cr-field__label" for="sw-in">비밀 단어</label><input id="sw-in" type="text" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" lang="ko" data-k="word" placeholder="예: 미소" aria-describedby="sw-msg">
            <div class="cr-word" data-tiles aria-hidden="true"></div>
            <p class="cr-help" id="sw-msg" role="status" data-msg></p></div>
          <div class="cr-field"><span class="cr-field__label" id="lb-ideas">추천 단어</span><div class="cr-chips" aria-labelledby="lb-ideas">${ideas.map((w) => `<button type="button" class="cr-chip" data-idea="${w}">${w}</button>`).join('')}</div></div>
          <details class="cr-more"><summary>힌트와 메시지 바꾸기 ${icon('chev-down')}</summary>
            <div class="cr-form">
              <label class="cr-field"><span class="cr-field__label">힌트</span><input type="text" maxlength="50" data-k="hint"></label>
              <label class="cr-field"><span class="cr-field__label">맞혔을 때 메시지</span><input type="text" maxlength="100" data-k="win"></label>
              <label class="cr-field"><span class="cr-field__label">못 맞혔을 때 메시지 <small>(선택)</small></span><input type="text" maxlength="100" data-k="lose" placeholder="예: 정답은 ‘미소’였어. 내가 제일 좋아하는 너의 미소."></label>
            </div></details>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="게임 미리보기"><div class="cr-card cr-card--night"><div class="cr-stars"></div>
        <p class="cr-card__kicker">${icon('lock')} 비밀 단어</p>
        <p style="margin:10px 0 16px;font:600 15px/1.4 var(--f-body);color:#FBEFF2" data-v="hint"></p>
        <div class="cr-board" data-board></div><p class="cr-board__msg" data-v="win"></p></div></aside>`);
    const inp = $('[data-k=word]', s);
    const paint = () => {
      const n = C.normalizeWord(W.input);
      const letters = W.input ? jamoOf(n) : [];
      const len = Math.max(WMIN, Math.min(WMAX, letters.length || WMIN));
      $('[data-tiles]', s).innerHTML = Array.from({ length: Math.max(len, letters.length) }, (_, i) => `<span class="${letters[i] ? 'is-on' : ''}${n.ok ? ' is-ok' : ''}">${esc(letters[i] || '')}</span>`).join('');
      $('[data-tiles]', s).classList.toggle('is-bad', !!W.input && !n.ok);
      const msg = $('[data-msg]', s);
      msg.textContent = !W.input ? `한글 단어를 입력해 주세요 (자모 ${WMIN}~${WMAX}개).` : n.ok ? `좋아요! 자모 ${n.length || letters.length}개: ${letters.join(' ')}` : (n.error || '다른 단어를 입력해 주세요.');
      msg.style.color = W.input && !n.ok ? '#B91C1C' : n.ok ? '#15803D' : '';
      if (n.ok) { W.word = n.word; W.display = n.display; } else { W.word = ''; W.display = ''; }
      // tabuleiro de exemplo: um palpite errado, um quase, a resposta
      const ans = n.ok ? letters : EXAMPLE.slice(0, len);
      const rows = [];
      const FILL = ['ㅏ', 'ㄴ', 'ㅓ', 'ㄹ', 'ㅜ', 'ㅇ'];
      const guess1 = ans.map((ch, i) => (i % 3 === 0 ? ch : FILL[i % 6]));
      [guess1, ans].forEach((g, ri) => rows.push(`<div class="cr-board__row">${g.map((ch, i) => `<span class="${ri === 1 ? 'g' : ch === ans[i] ? 'g' : ans.includes(ch) ? 'y' : 'x'}">${ri === 1 && !n.ok ? '' : ch}</span>`).join('')}</div>`));
      for (let r = 0; r < 2; r++) rows.unshift(`<div class="cr-board__row">${ans.map(() => '<span class="x"></span>').join('')}</div>`);
      $('[data-board]', s).innerHTML = rows.reverse().join('');
      $('[data-v=hint]', s).textContent = '힌트: ' + C.fill(W.hint || '', cfg());
      $('[data-v=win]', s).textContent = n.ok ? C.fill(W.win || '', cfg()) : '';
    };
    bindInput(inp, () => W.input, (v) => { W.input = v; }, { after: paint });
    const fillBind = (k) => { const el = $(`[data-k=${k}]`, s); el.value = C.fill(W[k] || '', cfg()); el.addEventListener('input', () => { W[k] = el.value; paint(); changed(); }); };
    ['hint', 'win', 'lose'].forEach(fillBind);
    $$('[data-idea]', s).forEach((b) => b.addEventListener('click', () => { W.input = b.dataset.idea; inp.value = W.input; paint(); changed(); inp.focus(); }));
    paint();
    return s;
  };

  /* ------------------------------------------------------------------ pronto + capítulos */
  RENDER.ready = () => {
    const c = cfg(), P = C.PRODUCTS[c.product] || prod();
    C.prefillChapters(c);
    const chs = C.chaptersFor(c.product);
    const inc = [
      ['names', `${esc(c.couple.from)} → ${esc(c.couple.to)}`],
      ['start', c.start.date ? `1일: ${esc(U.dateLabel(c.start.date))}${c.start.city ? ', ' + esc(c.start.city.name) : ''}` : '1일'],
      ['song', `노래: ${esc(c.song.title)}`],
      ['photos', `사진 ${c.photos.length}장`],
      ['letter', '편지'],
      ['secret', `비밀 단어: ${esc(c.secretWord.display || '—')}`],
    ];
    const s = section(`<div class="cr-step__main">
        ${kicker(3)}
        <h1 class="cr-title" tabindex="-1">완성! <em>${esc(toName())}</em>에게 줄 선물이 만들어졌어요.</h1>
        <p class="cr-lead">입력한 답으로 선물을 모두 완성했어요. 아래는 추가 챕터예요. 내용이 미리 채워져 있으니 원하는 대로 켜고 끄거나 다시 써 보세요.</p>
        <div class="cr-section">
          <h2>추가 챕터 <span class="cr-help" style="font-weight:500" data-oncount></span></h2>
          <div class="cr-chapters" data-chapters></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="선물 요약"><div class="cr-card">
        <div class="cr-summary"><span class="cr-summary__cover"${c.photos[0] ? ` data-photo-id="${esc(c.photos[0].id)}" data-focus` : ''}></span>
          <div><p class="cr-card__kicker">${icon(c.product === 'livro' ? 'book' : c.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p><h3>To. ${esc(c.couple.to)}</h3><p>사랑을 담아, ${esc(c.couple.from)}</p></div></div>
        <ul class="cr-included">${inc.map(([st, t]) => `<li>${icon('check')}<span>${t}</span><button type="button" class="cr-linkbtn" data-goto="${st}">수정</button></li>`).join('')}</ul>
      </div></aside>`);
    const box = $('[data-chapters]', s);
    box.innerHTML = chs.map((d) => chapterCard(d)).join('');
    const count = () => { const n = chs.filter((d) => c.chapters[d.id] && c.chapters[d.id].on).length; $('[data-oncount]', s).textContent = `· ${chs.length}개 중 ${n}개 켜짐`; };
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
        <div><h3 class="cr-chapter__title" id="cht-${d.id}">${esc(d.title)}${cfg().product === 'both' ? `<span class="cr-chapter__tag">${d.product === 'retro' ? '스토리' : '책'}</span>` : ''}${d.seasonal && today.getMonth() >= 10 ? '<span class="cr-chapter__tag">크리스마스 시즌</span>' : ''}</h3>
          <p class="cr-chapter__blurb">${esc(d.blurb)}</p>
          <p class="cr-chapter__effort">${icon('clock')} ${esc(d.effort)}</p></div>
        <div class="cr-chapter__actions">
          <button type="button" class="cr-chapter__edit" aria-expanded="false" aria-controls="chb-${d.id}">수정하기 ${icon('chev-down')}</button>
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
      return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><span class="cr-photo-pick"><img alt="" ${v ? `data-photo-id="${esc(v)}" data-focus` : ''}><select data-path="${path}" data-photo-sel>${ph.map((p, i) => `<option value="${esc(p.id)}"${p.id === v ? ' selected' : ''}>사진 ${i + 1}${p.caption ? ' · ' + esc(p.caption.slice(0, 30)) : i === 0 ? ' · 표지' : ''}</option>`).join('')}</select></span></label>`;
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
        h += `<div class="cr-item"><div class="cr-item__head"><span>${d.monthLabels ? U.MESES[i] : `${d.itemLabel || '항목'} ${i + 1}`}</span>${arr.length > d.min ? `<button type="button" class="cr-linkbtn" data-rm="${i}">삭제</button>` : ''}</div>
          ${d.item.map((f) => fieldHTML(f, it[f.k], `${k}.${i}.${f.k}`)).join('')}</div>`;
      });
      if (arr.length < d.max) h += `<button type="button" class="btn btn--ghost" data-add style="--h:44px;justify-self:start">${icon('plus')} 추가하기</button>`;
    }
    body.innerHTML = h;
    $$('[data-city-path]', body).forEach((w) => {
      const path = w.dataset.cityPath;
      const get = () => path.split('.').reduce((o, k) => (o ? o[k] : null), ch);
      mountCity(w, get, (v) => setPath(ch, path, v));
    });
    paintImgs(body);
  }

  /* ------------------------------------------------------------------ rascunhos */
  const draftsDlg = $('#cr-drafts');
  function draftRow(d) {
    const p = C.PRODUCTS[d.product] || C.PRODUCTS.retro || Object.values(C.PRODUCTS)[0] || { label: '' };
    const cur = draft && d.id === draft.id;
    return `<li class="cr-draft${cur ? ' is-current' : ''}" data-draft="${esc(d.id)}">
      <span class="cr-draft__cover" data-cover="${esc(d.id)}">${icon('heart')}</span>
      <span><b>${esc(d.name)}</b><small>${esc(p.label)} · 사진 ${d.photos}장 · ${esc(U.ago(d.updatedAt))}${cur ? ' · 지금 열려 있음' : ''}</small></span>
      <span class="cr-draft__btns">
        ${cur ? '' : `<button type="button" class="cr-draft__open" data-open>열기</button>`}
        <button type="button" data-export aria-label="${esc(d.name)} 내보내기">${icon('download')}</button>
        <button type="button" data-del aria-label="${esc(d.name)} 삭제">${icon('trash')}</button>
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
    $('#cr-drafts-list').innerHTML = all.length ? all.map(draftRow).join('') : '<li class="cr-empty">아직 임시 저장된 선물이 없어요.</li>';
    bindDraftRows($('#cr-drafts-list'));
  }
  document.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-draft]'); if (!row) return;
    const id = row.dataset.draft;
    if (e.target.closest('[data-open]')) { const d = S.get(id); if (d) { if (draftsDlg.open) draftsDlg.close(); if (draft) S.flush(draft); openDraft(d); U.toast(`‘${S.draftName(d.config)}’ 임시 저장본을 열었어요.`); } }
    if (e.target.closest('[data-export]')) {
      try { const blob = await S.exportDraft(id); U.download(blob, `gift-${S.draftName(S.get(id).config).replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.json`); }
      catch (err) { U.toast(err.message); }
    }
    if (e.target.closest('[data-del]')) {
      const name = S.draftName(S.get(id).config);
      if (!confirm(`‘${name}’ 임시 저장본과 사진을 이 브라우저에서 삭제할까요? 삭제하면 되돌릴 수 없어요.`)) return;
      await S.remove(id);
      if (draft && draft.id === id) { draft = null; pending = 'retro'; goTo('product', { replace: true }); }
      renderDrafts(); if (stepId === 'product') goTo('product', { push: false, instant: true, noFocus: true });
      U.toast('임시 저장본을 삭제했어요.');
    }
  });
  $('#cr-drafts-open').addEventListener('click', () => { renderDrafts(); draftsDlg.showModal(); });
  $('#cr-new').addEventListener('click', () => { if (draft) S.flush(draft); draft = null; pending = 'retro'; draftsDlg.close(); goTo('product'); });
  $('#cr-demo').addEventListener('click', () => { if (draft) S.flush(draft); const d = S.create(C.demo(), 'ready'); draftsDlg.close(); openDraft(d, 'ready'); U.toast('하린과 도윤의 예시예요. 원하는 대로 바꿔 보세요.'); });
  $('#cr-import').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = await S.importDraft(await f.text()); draftsDlg.close(); openDraft(d); U.toast('임시 저장본을 불러왔어요.'); } catch (err) { U.toast(err.message); }
  });

  /* ------------------------------------------------------------------ início */
  function resumeMessage(c) {
    const done = [];
    if (c.couple.from && c.couple.to) done.push('이름');
    if (c.start.date) done.push('1일');
    if (c.song.title) done.push('노래');
    if (c.photos.length) done.push(`사진 ${c.photos.length}장`);
    if (c.letter.text.trim()) done.push('편지');
    if (!done.length) return '멈췄던 곳부터 이어서 만들어요.';
    const list = done.join(', ');
    return `멈췄던 곳부터 이어서 만들어요. 지금까지: ${list}`;
  }
  function init() {
    if (window.LCDB) { LCDB.track('view_criar'); LCDB.notice(); }   // métrica simples + faixa de manutenção (painel admin)
    const q = new URLSearchParams(location.search);
    const fromHash = (STEPS.find((s) => '#' + s.hash === location.hash) || {}).id;
    const alias = C.productAlias ? C.productAlias(q.get('produto')) : null;
    const wantProduct = alias && C.PRODUCTS[alias] ? alias : null;     // 한국판: 'retro'만 존재
    if (q.get('plano')) { try { sessionStorage.setItem('lc.gift.v1.plan', q.get('plano')); } catch (er) { /* ignore */ } }
    if (q.get('d')) {
      const d = S.get(q.get('d'));
      if (d) { draft = d; S.setCurrent(d.id); goTo(fromHash && fromHash !== 'product' ? fromHash : d.step || 'names', { replace: true, instant: true }); return; }
    }
    if (q.has('novo') || wantProduct) {
      pending = wantProduct || 'retro';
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
