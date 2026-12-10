/* Love Cupido · criar.html · editor do presente
   Fluxo: escolha do presente → nomes → dia 1 (data, hora, cidade) → música → fotos → carta → palavra secreta → pronto
   (capítulos opcionais já preenchidos) → prévia / checkout. Uma pergunta por tela, salvamento automático,
   retomada de onde parou. Depende de: config.js, derive.js, adapter.js, store.js, ui.js. */
(function () {
  'use strict';
  const C = window.LCGiftConfig, G = window.LCGiftDerive, S = window.LCGiftStore, U = window.LCGiftUI;
  const { $, $$, esc, icon } = U;
  const ROOT = new URL('./', location.href).href;

  /* ------------------------------------------------------------------ edição japonesa: formatos
     Tudo o que a pessoa lê sai daqui (não depende de ui.js estar traduzido). */
  const nf = (n) => Number(n || 0).toLocaleString('ja-JP');
  const isoParts = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').map(Number) : null);
  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  const jdate = (iso, wd) => { const p = isoParts(iso); if (!p) return ''; const w = new Date(p[0], p[1] - 1, p[2]).getDay(); return `${p[0]}年${p[1]}月${p[2]}日${wd ? `（${WD[w]}）` : ''}`; };
  const wareki = (y) => { const f = (era, n) => `${era}${n === 1 ? '元' : n}年`; return y >= 2019 ? f('令和', y - 2018) : y >= 1989 ? f('平成', y - 1988) : y >= 1926 ? f('昭和', y - 1925) : ''; };
  const p2 = (n) => String(n).padStart(2, '0');
  // fuso legível: 「日本時間（UTC+9）」「Europe/Paris（UTC+1）」
  const tzLabel = (z) => {
    if (!z) return '';
    let off = '';
    try { off = new Intl.DateTimeFormat('en-US', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find((x) => x.type === 'timeZoneName').value.replace('GMT', 'UTC'); } catch (e) { off = ''; }
    if (off === 'UTC') off = 'UTC+0';
    return z === 'Asia/Tokyo' ? '日本時間（UTC+9）' : `${z.replace(/_/g, ' ')}${off ? `（${off}）` : ''}`;
  };
  // reservas para o caso de derive.js ainda devolver textos em português (lua, estação, marcos)
  const MOON_JA = ['新月', '三日月', '上弦の月', '十三夜', '満月', '十八夜', '下弦の月', '有明月'];
  const moonJa = (m) => MOON_JA[(m && m.index) | 0] || '月';
  const seasonJa = (month, lat) => { const n = (lat || 35) >= 0; const k = [3, 4, 5].includes(month) ? 0 : [6, 7, 8].includes(month) ? 1 : [9, 10, 11].includes(month) ? 2 : 3; return (n ? ['春', '夏', '秋', '冬'] : ['秋', '冬', '春', '夏'])[k]; };
  const milestoneJa = (ms) => {
    if (!ms) return '';
    if (/[぀-ヿ一-鿿]/.test(ms.label || '')) return ms.label;
    if (ms.years) return `${ms.years}周年`;
    if (ms.days) return ms.days === 30 ? '1か月' : ms.days === 1000 ? '千日' : `${nf(ms.days)}日`;
    return ms.label || '';
  };
  const kanjiNum = (n) => { const d = '〇一二三四五六七八九'; if (n <= 10) return n === 10 ? '十' : d[n]; if (n < 20) return '十' + d[n - 10]; return String(n); };
  const agoJa = (isoStr) => {
    const s = (Date.now() - new Date(isoStr).getTime()) / 1000;
    if (!(s >= 0)) return '';
    if (s < 60) return 'たったいま';
    if (s < 3600) return `${Math.floor(s / 60)}分前`;
    if (s < 86400) return `${Math.floor(s / 3600)}時間前`;
    const d = Math.floor(s / 86400); return d === 1 ? 'きのう' : `${d}日前`;
  };
  const DEMO_CITY = { name: '東京', uf: '日本', country: 'JP', lat: 35.6812, lng: 139.7671, tz: 'Asia/Tokyo' };

  /* datas e horas em selects japoneses (年・月・日 / 時・分): o valor real fica num <input type=hidden>
     (ISO yyyy-mm-dd e HH:MM), que dispara 'input' como um campo comum. */
  function datePickHTML(attr, opts) {
    opts = opts || {};
    const now = new Date(), maxY = opts.future ? now.getFullYear() + 10 : now.getFullYear(), minY = opts.minYear || 1930;
    const ys = []; for (let y = maxY; y >= minY; y--) ys.push(`<option value="${y}">${y}年${wareki(y) ? `（${wareki(y).replace(/年$/, '')}）` : ''}</option>`);
    const ms = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}月</option>`).join('');
    return `<span class="cr-jdate" data-jdate${opts.future ? ' data-future' : ''}>
      <input type="hidden" ${attr}>
      <span class="cr-sel cr-sel--y"><select data-part="y" aria-label="年"><option value="">年</option>${ys.join('')}</select></span>
      <span class="cr-sel cr-sel--m"><select data-part="m" aria-label="月"><option value="">月</option>${ms}</select></span>
      <span class="cr-sel cr-sel--d"><select data-part="d" aria-label="日"><option value="">日</option></select></span>
    </span>`;
  }
  function timePickHTML(attr) {
    const hs = Array.from({ length: 24 }, (_, h) => `<option value="${p2(h)}">${h}時</option>`).join('');
    const ms = Array.from({ length: 60 }, (_, m) => `<option value="${p2(m)}">${p2(m)}分</option>`).join('');
    return `<span class="cr-jdate cr-jtime" data-jtime>
      <input type="hidden" ${attr}>
      <span class="cr-sel cr-sel--h"><select data-part="h" aria-label="時"><option value="">--時</option>${hs}</select></span>
      <span class="cr-sel cr-sel--mi"><select data-part="mi" aria-label="分"><option value="">--分</option>${ms}</select></span>
    </span>`;
  }
  // liga os selects ao hidden: pinta o valor atual e reescreve o ISO a cada mudança
  function bindPickers(scope) {
    $$('[data-jdate]:not([data-bound])', scope).forEach((w) => {
      w.dataset.bound = '1';
      const hid = $('input[type=hidden]', w), sy = $('[data-part=y]', w), sm = $('[data-part=m]', w), sd = $('[data-part=d]', w);
      if (!sy) return;                                                // é um seletor de hora
      const days = () => {
        const y = +sy.value || 2000, m = +sm.value || 1, n = new Date(y, m, 0).getDate(), keep = sd.value;
        sd.innerHTML = '<option value="">日</option>' + Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${i + 1}日</option>`).join('');
        if (keep && +keep <= n) sd.value = keep;
      };
      const paint = () => { const p = isoParts(hid.value); sy.value = p ? String(p[0]) : ''; sm.value = p ? String(p[1]) : ''; days(); sd.value = p ? String(p[2]) : ''; };
      paint();
      w._paint = paint;
      w.addEventListener('change', (e) => {
        if (e.target === sy || e.target === sm) days();
        const v = sy.value && sm.value && sd.value ? `${sy.value}-${p2(sm.value)}-${p2(sd.value)}` : '';
        if (v === hid.value) return;
        hid.value = v; hid.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    $$('[data-jtime]:not([data-bound])', scope).forEach((w) => {
      w.dataset.bound = '1';
      const hid = $('input[type=hidden]', w), sh = $('[data-part=h]', w), smi = $('[data-part=mi]', w);
      const paint = () => { const m = /^(\d{2}):(\d{2})$/.exec(hid.value || ''); sh.value = m ? m[1] : ''; smi.value = m ? m[2] : ''; };
      paint();
      w._paint = paint;
      w.addEventListener('change', (e) => {
        if (e.target === sh && sh.value && !smi.value) smi.value = '00';
        if (e.target === sh && !sh.value) smi.value = '';
        const v = sh.value ? `${sh.value}:${smi.value || '00'}` : '';
        if (v === hid.value) return;
        hid.value = v; hid.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }
  const repaintPicker = (hid) => { const w = hid && hid.closest('[data-jdate],[data-jtime]'); if (w && w._paint) w._paint(); };

  /* palavra secreta: o jogo (s21) é um Wordle de letras latinas; a pessoa escreve a palavra em japonês
     (kana, kanji ou latim) e a grafia do jogo sai em romaji (Hepburn) — kana é convertido sozinho. */
  const KANA = (() => {
    const t = {}, rows = {
      a: 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの', h: 'はひふへほ', m: 'まみむめも', y: 'や_ゆ_よ', r: 'らりるれろ', w: 'わゐ_ゑを',
      g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
    }, V = 'aiueo';
    Object.keys(rows).forEach((c) => rows[c].split('').forEach((k, i) => { if (k !== '_') t[k] = (c === 'a' ? '' : c) + V[i]; }));
    Object.assign(t, { し: 'shi', ち: 'chi', つ: 'tsu', ふ: 'fu', じ: 'ji', ぢ: 'ji', づ: 'zu', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゔ: 'vu' });
    return t;
  })();
  function kanaToRomaji(str) {
    const s = String(str || '').normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i], nx = s[i + 1];
      if (c === 'っ') { const r = KANA[nx] || ''; out += r ? (r.startsWith('ch') ? 't' : r[0]) : ''; continue; }
      if (c === 'ー') { const m = /[aiueo]$/.exec(out); out += m ? m[0] : ''; continue; }
      if (/[ゃゅょ]/.test(nx || '') && KANA[c] && /i$/.test(KANA[c])) {
        const base = KANA[c], v = { ゃ: 'a', ゅ: 'u', ょ: 'o' }[nx];
        out += /^(shi|chi|ji)$/.test(base) ? base.slice(0, -1) + v : base.slice(0, -1) + 'y' + v; i++; continue;
      }
      if (KANA[c] !== undefined) { out += KANA[c]; continue; }
      if (/[a-zA-Z]/.test(c)) { out += c; continue; }
      if (/[\s・]/.test(c)) continue;
      return null;                                                    // kanji ou símbolo: não dá para adivinhar a leitura
    }
    return out.toUpperCase();                                         // ん fica sempre "n" (como se digita no celular)
  }
  function gameWord(input) {
    const raw = String(input || '').normalize('NFKC').trim().toUpperCase();
    const word = raw.normalize('NFD').replace(/[̀-ͯ]/g, '');
    let error = null;
    if (!raw) error = 'ローマ字でつづりを入れてください。';
    else if (/\s/.test(raw)) error = 'スペースなしの、ひとつの言葉にしてください。';
    else if (!/^[A-Z]+$/.test(word)) error = 'つづりはローマ字（A〜Z）だけで入力してください。';
    else if (word.length < (C.WORD_MIN || 4)) error = `あと${(C.WORD_MIN || 4) - word.length}文字。ゲームには${C.WORD_MIN || 4}〜${C.WORD_MAX || 8}文字が必要です。`;
    else if (word.length > (C.WORD_MAX || 8)) error = `${word.length - (C.WORD_MAX || 8)}文字オーバー。ローマ字で${C.WORD_MAX || 8}文字までです。`;
    return { ok: !error, word, length: word.length, error };
  }

  const STEPS = [
    { id: 'product', part: 0, hash: 'okurimono' },
    { id: 'names', part: 1, hash: 'namae' },
    { id: 'start', part: 1, hash: 'hajimari' },
    { id: 'song', part: 1, hash: 'kyoku' },
    { id: 'photos', part: 2, hash: 'shashin' },
    { id: 'letter', part: 2, hash: 'tegami' },
    { id: 'secret', part: 2, hash: 'kotoba' },
    { id: 'ready', part: 3, hash: 'kansei' },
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
  const toName = () => (draft && (cfg().couple.to || '').trim()) || 'たいせつな人';
  const fromName = () => (draft && (cfg().couple.from || '').trim()) || 'あなた';

  /* ------------------------------------------------------------------ salvar */
  const savedEl = $('#cr-saved');
  let savedT;
  S.on('saved', () => {
    savedEl.innerHTML = `${icon('check')}<span>保存しました</span>`; savedEl.classList.add('is-on');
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
    bindPickers(el);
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
    if (stepId === 'product') return (draft || pending) ? [] : [{ k: 'product', msg: 'まずは、贈りものをひとつ選んでください。' }];
    // a palavra secreta é validada aqui (romaji do jogo), com mensagens próprias; o resto vem do config
    const own = (st) => {
      if (st !== 'secret') return null;
      const W = cfg().secretWord || {};
      if (!String(W.display || '').trim()) return [{ k: 'jword', msg: 'ひみつの言葉を入れてください。' }];
      const g = gameWord(W.input);
      return g.ok ? [] : [{ k: 'word', msg: g.error }];
    };
    if (stepId === 'ready') {
      const all = C.validate(cfg()).errors.filter((e) => e.step !== 'secret');
      const sw = own('secret'); if (sw.length) all.push(Object.assign({ step: 'secret' }, sw[0]));
      return all;
    }
    return own(stepId) || C.validateStep(cfg(), stepId);
  }
  function updateCTA() {
    const errs = errors();
    const label = stepId === 'product' ? (draft ? 'つづける' : 'はじめる') : stepId === 'ready' ? 'プランを選ぶ' : stepId === 'secret' ? '完成した贈りものを見る' : 'つづける';
    $('span', nextBtn).textContent = label;
    nextBtn.setAttribute('aria-disabled', errs.length ? 'true' : 'false');
    hint.classList.remove('is-error');
    hint.textContent = errs.length ? errs[0].msg : stepId === 'ready' ? 'お支払いは、プレビューを見てプランを選んだあとです。' : '';
    altBtn.hidden = stepId !== 'ready';
    if (stepId === 'ready') altBtn.innerHTML = `${icon('eye')} プレビュー`;
  }
  nextBtn.addEventListener('click', () => {
    const errs = errors();
    if (errs.length) {
      hint.textContent = errs[0].msg; hint.classList.add('is-error');
      let f = errs[0].k && $(`[data-k="${errs[0].k}"]`, stage);
      if (f && f.type === 'hidden') { const w = f.closest('.cr-jdate'); f = (w && ($$('select', w).find((x) => !x.value) || $('select', w))) || null; }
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
    if (new Date().getMonth() >= 10) c.chapters.christmas.on = true;      // novembro/dezembro: capítulo de Natal já ligado
    draft = S.create(c, 'names');
  }
  function openDraft(d, step) {
    draft = d; S.setCurrent(d.id);
    Object.keys(photoURL).forEach((k) => delete photoURL[k]);
    goTo(step || d.step || 'names', { replace: true });
  }

  /* ------------------------------------------------------------------ helpers de formulário */
  function section(html) { const s = document.createElement('section'); s.innerHTML = html; return s; }
  const kicker = (part) => `<p class="cr-kicker"><span class="cr-kicker__n">${['', '一', '二', '三'][part]}</span>${['', 'ふたりのこと', '思い出', 'できあがり'][part]}<span class="cr-kicker__of">${part} / 3</span></p>`;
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
    const n = el.value.length; c.textContent = `${nf(n)} / ${nf(max)}字`;
    c.classList.toggle('is-near', n > max * 0.9 && n <= max); c.classList.toggle('is-over', n > max);
  }

  /* combobox de cidade/lugar
     1) lista embutida (js/gift/places.js: ~900 lugares, sem acento, aproximada, por popularidade);
     2) não achou bem: busca online no OpenStreetMap (Nominatim; espera a pessoa parar de digitar, 1 pedido/s, 4 s no máximo);
     3) nem assim: marcar no mapa ou digitar as coordenadas. Nada disso trava o salvamento. */
  const PL = window.LCGiftPlaces;
  const ccName = (() => {
    let dn = null; try { dn = new Intl.DisplayNames(['ja-JP'], { type: 'region' }); } catch (e) { /* navegador antigo */ }
    return (cc) => { if (!cc) return ''; try { return (dn && dn.of(cc)) || cc; } catch (e) { return cc; } };
  })();
  // 都道府県 (o gazetteer guarda a região em romaji)
  const PREF = { Hokkaido: '北海道', Aomori: '青森県', Iwate: '岩手県', Miyagi: '宮城県', Akita: '秋田県', Yamagata: '山形県', Fukushima: '福島県', Ibaraki: '茨城県', Tochigi: '栃木県', Gunma: '群馬県', Saitama: '埼玉県', Chiba: '千葉県', Tokyo: '東京都', Kanagawa: '神奈川県', Niigata: '新潟県', Toyama: '富山県', Ishikawa: '石川県', Fukui: '福井県', Yamanashi: '山梨県', Nagano: '長野県', Gifu: '岐阜県', Shizuoka: '静岡県', Aichi: '愛知県', Mie: '三重県', Shiga: '滋賀県', Kyoto: '京都府', Osaka: '大阪府', Hyogo: '兵庫県', Nara: '奈良県', Wakayama: '和歌山県', Tottori: '鳥取県', Shimane: '島根県', Okayama: '岡山県', Hiroshima: '広島県', Yamaguchi: '山口県', Tokushima: '徳島県', Kagawa: '香川県', Ehime: '愛媛県', Kochi: '高知県', Fukuoka: '福岡県', Saga: '佐賀県', Nagasaki: '長崎県', Kumamoto: '熊本県', Oita: '大分県', Miyazaki: '宮崎県', Kagoshima: '鹿児島県', Okinawa: '沖縄県' };
  const prefName = (p) => (p.cc === 'JP' ? (PREF[p.admin] || /[^\x00-\x7F]/.test(p.admin || '') && p.admin || '') : '');
  // lugar da busca -> o objeto guardado no rascunho ({ name, uf, country, lat, lng, tz }); no Japão, uf = 都道府県; fora, uf = nome do país
  const toCity = (p) => ({ name: p.name, uf: p.cc === 'JP' ? prefName(p) : ccName(p.cc), country: p.cc || '', lat: p.lat, lng: p.lng, tz: p.tz || (PL ? PL.guessTz(p.lat, p.lng, p.cc) : 'Asia/Tokyo') });
  // rótulo do lugar escolhido: 「下北沢（東京都）」「ソウル（韓国）」 — o cityLabel do config é do formato brasileiro
  const cityLabel = (c) => (c ? `${c.name}${c.uf && c.uf.indexOf(c.name) !== 0 ? `（${c.uf}）` : ''}` : '');
  const ONLINE = new Map();                       // cache das buscas online desta sessão

  /* mapinha para marcar um lugar: toque marca, arrastar move, + / − aproximam; lugares conhecidos como referência */
  function pinMap(box, onPin) {
    box.innerHTML = `<div class="cr-pinmap"><canvas aria-label="地図：タップして場所に印をつける" role="img"></canvas>
      <div class="cr-pinmap__zoom"><button type="button" data-z="1" aria-label="拡大">+</button><button type="button" data-z="-1" aria-label="縮小">−</button></div></div>`;
    const cv = $('canvas', box), g = cv.getContext('2d'), T = 256, D2R = Math.PI / 180;
    const wx = (lng) => (lng + 180) / 360 * T, wy = (lat) => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * D2R); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T; };
    const lngOf = (X) => X / T * 360 - 180, latOf = (Y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / T))) / D2R;
    const st = { X: wx(137.5), Y: wy(37), z: 4.3, pin: null };          // começa no Japão
    let W = 0, H = 0, raf = 0;
    const size = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width || 320; H = r.height || 220; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const scr = (X, Y) => { const s = Math.pow(2, st.z); return [(X - st.X) * s + W / 2, (Y - st.Y) * s + H / 2]; };
    const draw = () => {
      raf = 0; if (!W) size();
      const s = Math.pow(2, st.z), W0 = window.LCWorld;
      g.fillStyle = '#DCE4E6'; g.fillRect(0, 0, W, H);                  // 水浅葱 claro
      if (W0) {
        for (let k = -1; k <= 1; k++) {
          const ox = (k * T - st.X) * s + W / 2, oy = -st.Y * s + H / 2;
          if (ox + T * s < 0 || ox > W) continue;
          const path = (list) => { g.beginPath(); list.forEach((f) => { for (let i = 0; i < f.length; i += 2) { const x = ox + wx(f[i]) * s, y = oy + wy(f[i + 1]) * s; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }); };
          path(W0.polys); g.fillStyle = '#F7F1E6'; g.fill(); g.strokeStyle = '#C9B79C'; g.lineWidth = 1; g.stroke();
          path(W0.lakes || []); g.fillStyle = '#DCE4E6'; g.fill(); g.stroke();
        }
      }
      // lugares conhecidos (mais populares primeiro; mais lugares quanto mais perto)
      if (PL) {
        const min = st.z < 3.5 ? 9 : st.z < 5 ? 8 : st.z < 6.5 ? 6 : 3, boxes = [];
        g.font = '500 11px "Zen Kaku Gothic New", system-ui, sans-serif'; g.textBaseline = 'middle';
        PL.nearest(latOf(st.Y), lngOf(st.X), { limit: 140, lang: 'ja' }).filter((p) => p.pop >= min).sort((a, b) => b.pop - a.pop).slice(0, 40).forEach((p) => {
          const q = scr(wx(p.lng), wy(p.lat)); if (q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) return;
          const w = g.measureText(p.name).width, b = [q[0] - 3, q[1] - 7, q[0] + 8 + w, q[1] + 7];
          if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return; boxes.push(b);
          g.fillStyle = '#9A8B7C'; g.beginPath(); g.arc(q[0], q[1], 2.2, 0, 6.3); g.fill();
          g.fillStyle = '#5A4E45'; g.fillText(p.name, q[0] + 5, q[1]);
        });
      }
      if (st.pin) {
        const q = scr(wx(st.pin.lng), wy(st.pin.lat));
        g.fillStyle = '#C1272D'; g.strokeStyle = '#FBF8F1'; g.lineWidth = 2.5;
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
      if (st.z < 7) zoomBy(Math.min(3, 7 - st.z), x, y); else redraw();      // de longe, o primeiro toque aproxima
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
        <input type="text" class="cr-input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" lang="ja" placeholder="例：大阪、さっぽろ、ソウル、Paris" data-k="city">
        <ul class="cr-combo__list" role="listbox" id="${id}" hidden></ul>
      </div>
      <p class="cr-help cr-city-status" aria-live="polite"></p>
      <div class="cr-manual" hidden>
        <p class="cr-help cr-manual__msg"></p>
        <div class="cr-pinbox"></div>
        <div class="cr-grid2">
          <label class="cr-field cr-field--full"><span class="cr-field__label">場所の名前</span><input type="text" maxlength="40" data-m="name"></label>
          <label class="cr-field"><span class="cr-field__label">緯度</span><input type="text" inputmode="decimal" data-m="lat" placeholder="35.68"></label>
          <label class="cr-field"><span class="cr-field__label">経度</span><input type="text" inputmode="decimal" data-m="lng" placeholder="139.76"></label>
          <label class="cr-field cr-field--full"><span class="cr-field__label">タイムゾーン</span><select data-m="tz"></select></label>
        </div>
      </div>`;
    const input = $('input[role=combobox]', wrap), list = $('ul', wrap), status = $('.cr-city-status', wrap), manual = $('.cr-manual', wrap);
    let opts = [], active = -1, online = null, seq = 0, timer = 0, pm = null;   // online: null | 'busy' | [] | [lugares]
    const q = () => input.value.trim();
    const showStatus = () => {
      const c = get();
      status.innerHTML = c && typeof c.lat === 'number'
        ? `<span class="cr-city-ok">${icon('check')} ${esc(cityLabel(c))}<span class="cr-city-tz">${esc(tzLabel(c.tz))}</span></span>`
        : `見つからないときは <button type="button" class="cr-linkbtn" data-manual>地図で選ぶ・緯度経度を入れる</button>`;
    };
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
    const sub = (p) => p.source === 'osm'
      ? [p.cc === 'JP' ? (prefName(p) || p.admin) : '', ccName(p.cc)].filter(Boolean).join('・') + '・OpenStreetMap'
      : p.cc === 'JP' ? (prefName(p) || '日本') : ccName(p.cc);
    const local = (text) => {
      if (!PL) return C.searchCities(text, 8).map((c) => ({ name: c.name, admin: c.uf, cc: c.country, lat: c.lat, lng: c.lng, tz: c.tz, match: 1000, source: 'list' }));
      return PL.search(text, { lang: 'ja', cc: 'JP', ccBonus: 90, limit: 8 });     // 日本の地名を優先
    };
    // busca online só quando a lista não tem o que foi digitado (nenhum nome começa com o texto inteiro)
    const wantOnline = (text, found) => PL && text.length >= (/[^\x00-\x7F]/.test(text) ? 2 : 3) && !(found.length && found[0].match >= 800);
    const askOnline = (text) => {
      clearTimeout(timer);
      const key = PL.fold(text);
      if (ONLINE.has(key)) { online = ONLINE.get(key); return; }
      online = 'busy';
      const my = ++seq;
      timer = setTimeout(() => {
        PL.onlineSearch(text, { lang: 'ja', limit: 5, timeout: 4000 }).then((res) => {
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
        ? `<li role="option" id="${id}-${i}" aria-selected="${i === active}" data-i="${i}" class="cr-combo__act">${none ? `<span>「${esc(text.slice(0, 40))}」は見つかりませんでした。<b>地図で選ぶ</b></span>` : '<span><b>この中にないときは、地図で選ぶ</b></span>'}</li>`
        : `<li role="option" id="${id}-${i}" aria-selected="${i === active}" data-i="${i}"><span>${esc(c.name)}</span><small>${esc(sub(c))}</small></li>`).join('')
        + (online === 'busy' ? `<li class="cr-combo__empty" role="option" aria-disabled="true">${opts.length ? 'オンラインの地図でほかの場所も探しています…' : `「${esc(text.slice(0, 40))}」をオンラインの地図で探しています…`}</li>` : '');
      list.hidden = !text; input.setAttribute('aria-expanded', String(!list.hidden));
      if (active >= 0) input.setAttribute('aria-activedescendant', `${id}-${active}`); else input.removeAttribute('aria-activedescendant');
    };
    const pick = (c) => {
      if (c.pin) { close(); openManual(); return; }
      const v = toCity(c);
      set(v); input.value = cityLabel(v); close(); manual.hidden = true; showStatus(); changed(); if (after) after();
    };
    input.value = get() ? cityLabel(get()) : '';
    input.addEventListener('input', () => { active = -1; render(); if (get() && input.value !== cityLabel(get())) { set(null); showStatus(); changed(); if (after) after(); } });
    input.addEventListener('focus', () => { if (input.value && !get()) render(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(); if (!opts.length) return; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; render(true); }
      else if (e.key === 'Enter') { if (!list.hidden && opts.length) { e.preventDefault(); pick(opts[Math.max(0, active)]); } }
      else if (e.key === 'Escape') close();
    });
    // saiu do campo sem escolher, mas o texto é exatamente um lugar da lista: fica escolhido
    input.addEventListener('blur', () => setTimeout(() => {
      if (!get() && opts[0] && !opts[0].pin && opts[0].match >= 1000 && document.activeElement !== input && list.hidden === false) pick(opts[0]); else close();
    }, 180));
    list.addEventListener('mousedown', (e) => e.preventDefault());
    list.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) pick(opts[+li.dataset.i]); });

    /* manual: mapinha + coordenadas + fuso */
    const fld = (k) => $(`[data-m=${k}]`, manual);
    const num = (s) => parseFloat(String(s).replace(',', '.'));
    function openManual() {
      manual.hidden = false;
      const sel = fld('tz');
      if (!sel.options.length) {
        const zones = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['Asia/Tokyo']).filter((z) => /^(America|Europe|Africa|Asia|Atlantic|Australia|Pacific|Indian)\//.test(z));
        sel.innerHTML = zones.map((z) => `<option value="${esc(z)}"${z === 'Asia/Tokyo' ? ' selected' : ''}>${esc(tzLabel(z))}</option>`).join('');
      }
      if (!fld('name').value) fld('name').value = q().replace(/,.*$/, '');
      $('.cr-manual__msg', manual).textContent = '地図をタップして場所に印をつけてください（ドラッグで移動、＋／−で拡大・縮小）。緯度と経度を直接入れることもできます。あとから直しても大丈夫です。';
      if (!pm) pm = pinMap($('.cr-pinbox', manual), (lat, lng) => { fld('lat').value = lat; fld('lng').value = lng; autoTz(lat, lng); update(); });
      const c = get(), lat = num(fld('lat').value), lng = num(fld('lng').value);
      if (isFinite(lat) && isFinite(lng)) pm.set(lat, lng, 9);
      else if (c && typeof c.lat === 'number') pm.set(c.lat, c.lng, 9);
      else { const near = PL && q() ? PL.search(q(), { limit: 1, cc: 'JP' })[0] : null; if (near) pm.center(near.lat, near.lng, 6); else pm.center(37, 137.5, 4.3); }
      setTimeout(() => { pm.redraw(); const bx = $('.cr-pinbox', manual); if (bx.scrollIntoView) bx.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
    }
    const autoTz = (lat, lng) => {
      if (!PL) return;
      const tz = PL.guessTz(lat, lng), sel = fld('tz');
      if (tz && ![...sel.options].some((o) => o.value === tz)) sel.insertAdjacentHTML('afterbegin', `<option value="${esc(tz)}">${esc(tzLabel(tz))}</option>`);
      if (tz) sel.value = tz;
    };
    function update() {
      const name = fld('name').value.trim() || q().replace(/,.*$/, ''), lat = num(fld('lat').value), lng = num(fld('lng').value), tz = fld('tz').value;
      if (name && isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        const n = PL ? PL.nearest(lat, lng, { lang: 'ja' })[0] : null;   // país (e 都道府県, se bem perto) pelo lugar conhecido mais próximo
        const cc = n && n.km < 300 ? n.cc : '', uf = cc === 'JP' ? (n.km < 40 ? prefName(n) : '') : ccName(cc);
        set({ name, uf, country: cc, lat, lng, tz: tz || 'Asia/Tokyo' }); input.value = name;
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
      return `<button type="button" role="radio" class="cr-product cr-product--${id}" data-product="${id}" aria-checked="${cur === id}">
        ${flag ? `<span class="cr-product__flag">${flag}</span>` : ''}
        <span class="cr-product__art">${icon(ic)}</span>
        <span><span class="cr-product__name">${p.label}</span><span class="cr-product__sub">${p.sub}</span>
          <span class="cr-product__tags">${tags.map((t) => `<span>${t}</span>`).join('')}</span></span>
        <span class="cr-product__radio">${icon('check')}</span></button>`;
    };
    const drafts = S.list().filter((d) => !draft || d.id !== draft.id).slice(0, 3);
    const s = section(`<div class="cr-step__main">
        <p class="cr-kicker"><span class="cr-kicker__n">始</span>いっしょに作りましょう</p>
        <h1 class="cr-title" tabindex="-1">ふたりに贈る、<br><em>どんなかたちに</em>しますか？</h1>
        <p class="cr-lead">質問は6つだけ。1画面にひとつずつ答えていきます。入力した内容はこのブラウザに自動で保存され、お支払いはプレビューを見たあとです。</p>
        <div class="cr-products" role="radiogroup" aria-label="贈りものを選ぶ">
          ${card('retro', 'film', ['36画面のアニメーション', '写真は10枚まで', 'ふたりの曲つき'])}
          ${card('livro', 'book', ['44ページの絵本', '写真は23枚まで', 'めくって楽しむ'])}
          ${card('both', 'stack', ['ふたつをひとつのリンクで', '写真は23枚まで'], 'いちばん充実')}
        </div>
        ${drafts.length ? `<div class="cr-resume"><h2>つづきから作る</h2><ul class="cr-drafts">${drafts.map(draftRow).join('')}</ul></div>` : ''}
      </div>
      <aside class="cr-step__side" aria-label="作り方">
        <div class="cr-card cr-card--how">
          <p class="cr-card__kicker">${icon('gift')} 作り方</p>
          <ol class="cr-explain cr-explain--plain">
            <li><b>一</b><span>ふたりの名前、はじまりの日、ふたりの曲、写真を入れます。</span></li>
            <li><b>二</b><span>その夜の月、結婚記念日の名前、ふたりの数字まで、贈りものがその場でできあがります。</span></li>
            <li><b>三</b><span>プレビューを見てプランを選ぶと、渡すためのリンクとQRコードが届きます。</span></li>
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

  // 印鑑の文字: o que a pessoa escreveu ou, sem isso, o 1º kanji do nome completo (ou a 1ª letra do nome)
  const sealOf = (c, who) => {
    const own = String(c[who + 'Seal'] || '').trim(); if (own) return own.slice(0, 2);
    const full = String(c[who + 'Full'] || '').trim(), nick = String(c[who] || '').trim();
    const k = /[㐀-鿿豈-﫿]/.exec(full) || /[㐀-鿿豈-﫿]/.exec(nick);
    return k ? k[0] : (full || nick).slice(0, 1).toUpperCase();
  };
  const hankoHTML = (ch, cls) => `<span class="cr-hanko${cls ? ' ' + cls : ''}${ch.length > 1 ? ' cr-hanko--2' : ''}" aria-hidden="true"><span>${esc(ch || '　')}</span></span>`;

  RENDER.names = () => {
    const c = cfg().couple;
    const person = (who, title, ph) => `<fieldset class="cr-person">
        <legend class="cr-person__legend">${title}</legend>
        <label class="cr-field"><span class="cr-field__label">呼び名 <small>（贈りものに表示されます）</small></span><input type="text" maxlength="20" lang="ja" ${who === 'from' ? 'autocomplete="nickname"' : 'autocomplete="off"'} placeholder="例：${ph[0]}" data-k="${who}"></label>
        <div class="cr-grid2 cr-grid2--keep">
          <label class="cr-field"><span class="cr-field__label">お名前（漢字） <small>任意</small></span><input type="text" maxlength="20" lang="ja" autocomplete="off" placeholder="例：${ph[1]}" data-k="${who}Full"></label>
          <label class="cr-field"><span class="cr-field__label">印鑑の文字 <small>1〜2字</small></span><input type="text" maxlength="2" lang="ja" autocomplete="off" data-k="${who}Seal" data-seal></label>
        </div>
      </fieldset>`;
    const s = section(`<div class="cr-step__main">
        ${kicker(1)}
        <h1 class="cr-title" tabindex="-1">贈る人と、<br><em>受けとる人</em>のお名前は？</h1>
        <p class="cr-lead">ふだん呼びあっている名前で大丈夫です。呼び名は表紙や手紙、いろいろな画面に入ります。漢字のお名前と印鑑の文字は、落款（はんこ）のデザインに使います。</p>
        <div class="cr-form">
          ${person('from', 'あなた（贈る人）', ['ゆい', '結衣'])}
          ${person('to', '贈る相手', ['はると', '陽翔'])}
        </div>
      </div>
      <aside class="cr-step__side" aria-label="表紙のプレビュー"><div class="cr-card cr-cover" aria-live="polite">
        <i class="cr-washi" aria-hidden="true"></i>
        <div class="cr-cover__in">
          <p class="cr-cover__kick">贈りもの</p>
          <p class="cr-cover__name"><span data-v="to"></span><span class="cr-cover__he">へ</span></p>
          <div class="cr-cover__seals" data-v="seals"></div>
          <p class="cr-cover__from" data-v="from"></p>
          <p class="cr-cover__date">${cfg().start.date ? esc(jdate(cfg().start.date)) + 'から' : '贈りものの表紙'}</p>
        </div>
      </div></aside>`);
    const paint = () => {
      const to = (c.to || '').trim(), from = (c.from || '').trim();
      $('[data-v=to]', s).innerHTML = to ? esc(to) : '<span class="cr-placeholder">たいせつな人</span>';
      $('[data-v=from]', s).textContent = `${from || 'あなた'}より、愛をこめて`;
      $('[data-v=seals]', s).innerHTML = hankoHTML(sealOf(c, 'from')) + '<span class="cr-cover__knot" aria-hidden="true"></span>' + hankoHTML(sealOf(c, 'to'));
      $$('[data-seal]', s).forEach((el) => { const who = el.dataset.k.replace('Seal', ''); el.placeholder = `例：${(c[who + 'Seal'] || '').trim() ? '' : sealOf(c, who) || (who === 'from' ? '結' : '陽')}`; });
    };
    ['from', 'to', 'fromFull', 'toFull', 'fromSeal', 'toSeal'].forEach((k) => bindInput($(`[data-k=${k}]`, s), () => c[k], (v) => { c[k] = /Seal$/.test(k) ? v.trim().slice(0, 2) : v; }, { after: paint }));
    paint();
    return s;
  };

  RENDER.start = () => {
    const st = cfg().start;
    const s = section(`<div class="cr-step__main">
        ${kicker(1)}
        <h1 class="cr-title" tabindex="-1">ふたりの物語は、<br><em>いつ始まりましたか？</em></h1>
        <p class="cr-lead">はじめて会った日、はじめてのキス、つきあい始めた日。どの日を「はじまりの日」にするかは、ふたりで決めてください。</p>
        <div class="cr-form">
          <div class="cr-field"><span class="cr-field__label" id="lb-date">日付</span>${datePickHTML('data-k="date" aria-labelledby="lb-date"')}</div>
          <div class="cr-field"><span class="cr-field__label" id="lb-time">時刻 <small>（覚えていれば）</small></span>${timePickHTML('data-k="time" aria-labelledby="lb-time"')}</div>
          <div class="cr-field"><span class="cr-field__label" id="lb-city">どの街で？</span><div data-city aria-labelledby="lb-city"></div>
            <span class="cr-help">街と時刻で、その夜の月と星空を正確に描きます。</span></div>
          <details class="cr-more"${st.venue || st.detail || st.spot ? ' open' : ''}><summary>その日のことを書く <small>（任意）</small> ${icon('chev-down')}</summary>
            <div class="cr-form">
              <label class="cr-field"><span class="cr-field__label">エリア・スポット</span><input type="text" maxlength="20" lang="ja" data-k="spot" placeholder="例：下北沢"></label>
              <label class="cr-field"><span class="cr-field__label">どこで？</span><input type="text" maxlength="60" lang="ja" data-k="venue" placeholder="例：下北沢の小さなバー、友だちの誕生日会"></label>
              <label class="cr-field"><span class="cr-field__label">ふたりだけが覚えていること</span><textarea maxlength="140" lang="ja" data-k="detail" style="min-height:96px" placeholder="例：あなたがわたしのスニーカーにレモンサワーをこぼして、5回も「ごめんね」って言ったこと。"></textarea>
                <span class="cr-field__meta"><span></span><span class="cr-count"></span></span></label>
            </div></details>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="その日がもう語っていること"><div class="cr-card cr-card--night"><div class="cr-stars"></div><div class="cr-live" data-live aria-live="polite"></div></div></aside>`);
    const live = $('[data-live]', s);
    let last = {};
    const paint = () => {
      const city = st.city;
      if (!st.date || !C.validDate(st.date) || st.date > C.todayISO()) {
        live.innerHTML = `<div class="cr-empty-live">${U.moonSVG(0.35, 'right', 84, '月')}<p>日付を選ぶと、その日から何日たったか、何曜日だったか、どんな月が出ていたかがわかります。</p></div>`;
        last = {}; return;
      }
      const tz = city ? city.tz : DEMO_CITY.tz, lat = city ? city.lat : DEMO_CITY.lat, lng = city ? city.lng : DEMO_CITY.lng;
      const d = G.derive({ date: st.date, time: st.time, tz, lat, lng }, new Date());
      const e = d.elapsed, m = d.dayOne.moon, se = d.dayOne.season;
      const tick = (k, v) => { const changedV = last[k] !== undefined && last[k] !== v; last[k] = v; return changedV ? `<span class="cr-tick">${v}</span>` : v; };
      const rem = new Date(); const secs = Math.floor((rem - d.instant) / 1000);
      const hh = Math.floor(secs / 3600) % 24, mm = Math.floor(secs / 60) % 60, ss = secs % 60;
      const pd = isoParts(st.date), wd = WD[new Date(pd[0], pd[1] - 1, pd[2]).getDay()];
      const jp = /[぀-ヿ一-鿿]/;
      const moonName = jp.test(m.name || '') ? m.name : moonJa(m);
      const season = jp.test(se.name || '') ? se.name : seasonJa(pd[1], lat);
      live.innerHTML = `<p class="cr-card__kicker">${icon('clock')} ふたりで過ごした時間</p>
        <div class="cr-counter"><div><b>${tick('y', e.ymd.y)}</b><span>年</span></div><div><b>${tick('m', e.ymd.m)}</b><span>か月</span></div><div><b>${tick('d', e.ymd.d)}</b><span>日</span></div></div>
        <p class="cr-clock" aria-hidden="true">${p2(hh)}<i>:</i>${p2(mm)}<i>:</i><span data-ss>${p2(ss)}</span></p>
        <div class="cr-facts">
          <div class="cr-fact"><span class="cr-fact__ic cr-fact__ic--k" aria-hidden="true">${wd}</span><span><b>${wd}曜日でした</b><small>${esc(jdate(st.date))}${st.time ? ' ' + esc(st.time) : ''}・${nf(e.days)}日前</small></span></div>
          <div class="cr-fact">${U.moonSVG(m.fraction, m.litSide, 58, `${moonName}、${m.illumination}%`)}<span><b>${esc(moonName)}・${m.illumination}%</b><small>${city ? `${esc(city.name)}から見えた月` : '街を選ぶと、月の形が正確になります'}${m.southern ? '（南半球では左右が反対に見えます）' : ''}</small></span></div>
          <div class="cr-fact"><span class="cr-fact__ic cr-fact__ic--k" aria-hidden="true">${esc(season.slice(0, 1))}</span><span><b>${esc(season)}・${se.day}日目</b><small>それから満月は${nf(d.fullMoons)}回・ふたりの週末は${nf(e.weekends)}回</small></span></div>
          ${d.nextMilestone ? `<div class="cr-fact"><span class="cr-fact__ic">${icon('star')}</span><span><b>次の記念日：${esc(milestoneJa(d.nextMilestone))}</b><small>あと${nf(d.nextMilestone.daysLeft)}日</small></span></div>` : ''}
        </div>`;
    };
    bindInput($('[data-k=date]', s), () => st.date, (v) => { st.date = v; }, { after: paint });
    bindInput($('[data-k=time]', s), () => st.time, (v) => { st.time = v; }, { after: paint });
    bindInput($('[data-k=venue]', s), () => st.venue, (v) => { st.venue = v; });
    bindInput($('[data-k=spot]', s), () => st.spot, (v) => { st.spot = v; });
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
        <h1 class="cr-title" tabindex="-1">ふたりの<em>思い出の曲</em>は？</h1>
        <p class="cr-lead">流れてくると、思わず顔を見あわせてしまう一曲。画面のタイトルやエンドロールに使われます。</p>
        <div class="cr-form">
          <label class="cr-field"><span class="cr-field__label">曲名</span><input type="text" maxlength="80" lang="ja" data-k="title" placeholder="例：ふたりの歌"></label>
          <label class="cr-field"><span class="cr-field__label">アーティスト <small>任意</small></span><input type="text" maxlength="60" lang="ja" data-k="artist" placeholder="例：歌っている人の名前"></label>
          <label class="cr-field"><span class="cr-field__label">曲のリンク <small>任意</small></span><input type="url" maxlength="300" data-k="url" placeholder="https://…（YouTube、Spotify、Apple Music など）" inputmode="url"></label>
          <div class="cr-field"><span class="cr-field__label">音声ファイル <small>任意</small></span>
            <div data-audio></div>
            <span class="cr-help">音声ファイルを入れると、贈りものの中で流れます。ファイルがなければ、オルゴールの音色が流れます。</span></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="曲のプレビュー"><div class="cr-card"><div class="cr-record">
        <div class="cr-record__disc" aria-hidden="true"><span class="cr-record__label" ${cfg().photos[0] ? `data-photo-id="${esc(cfg().photos[0].id)}" data-focus` : ''}>${cfg().photos[0] ? '' : icon('music')}</span><span class="cr-record__hole"></span></div>
        <div><p class="cr-record__title" data-v="title"></p><p class="cr-record__artist" data-v="artist"></p></div>
        <p class="cr-stat" data-v="stat"></p>
      </div></div></aside>`);
    const paint = () => {
      $('[data-v=title]', s).innerHTML = sg.title.trim() ? esc(sg.title) : '<span class="cr-placeholder">ふたりの曲</span>';
      $('[data-v=artist]', s).textContent = sg.artist || '';
      const st = cfg().start; const stat = $('[data-v=stat]', s);
      if (st.date && C.validDate(st.date)) {
        const d = G.elapsed(G.zonedToInstant(st.date, st.time || '12:00', st.city ? st.city.tz : null), new Date(), st.city ? st.city.tz : null);
        stat.innerHTML = `<b>${nf(d.days)}回</b><span>はじまりの日から毎日1回ずつ流したら、もうこれだけ聴いたことになります。</span>`;
      } else stat.hidden = true;
    };
    bindInput($('[data-k=title]', s), () => sg.title, (v) => { sg.title = v; }, { after: paint });
    bindInput($('[data-k=artist]', s), () => sg.artist, (v) => { sg.artist = v; }, { after: paint });
    bindInput($('[data-k=url]', s), () => sg.url, (v) => { sg.url = v.trim(); });
    const aw = $('[data-audio]', s);
    const paintAudio = async () => {
      if (sg.audio && sg.audio.store === 'idb') {
        const u = await S.mediaURL(sg.audio.id);
        aw.innerHTML = `<div class="cr-audio"><audio controls preload="metadata" src="${esc(u)}"></audio><button type="button" class="cr-iconbtn" data-rm aria-label="音声を削除">${icon('trash')}</button></div><span class="cr-help">${esc(sg.audio.name || '音声')}・${sg.length || ''}</span>`;
      } else {
        aw.innerHTML = `<label class="btn btn--ghost cr-file">${icon('upload')} ファイルを選ぶ<input type="file" accept="audio/*" data-k="audio"></label>${sg.audio && sg.audio.store === 'url' ? ' <span class="cr-help">いまは見本のオルゴールが流れます</span>' : ''}`;
      }
    };
    aw.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try {
        aw.innerHTML = '<p class="cr-help">音声を保存しています…</p>';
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
        <h1 class="cr-title" tabindex="-1">つぎは、<em>写真</em>を。</h1>
        <p class="cr-lead">1枚目が表紙になります。ドラッグで並べかえ、写真をタップすると、見せたい位置やひとこと、日付を決められます。</p>
        <div class="cr-form" style="max-width:none">
          <label class="cr-drop" data-drop>
            <input type="file" accept="image/*" multiple data-k="photos" aria-describedby="ph-help">
            <span class="cr-drop__ic">${icon('image')}</span>
            <b>写真を選ぶ</b>
            <small id="ph-help">ここにドラッグしてもOK・JPG／PNG／WebP・長い辺1600pxまで自動で縮小します</small>
          </label>
          <div>
            <div class="cr-photo-meta"><span data-count></span><span class="cr-meter" aria-hidden="true"><i data-meter></i></span></div>
            <ul class="cr-tiles" data-tiles aria-label="写真（表示される順）"></ul>
          </div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="表紙の見え方"><div class="cr-card">
        <p class="cr-card__kicker">${icon('focus')} 形ごとの表紙の見え方</p>
        <div class="cr-cover-crops" data-crops></div>
        <p class="cr-help" style="margin-top:12px">切りぬきは、写真ごとに選んだ「見せたい位置」に合わせて調整されます。</p>
      </div></aside>`);
    const tiles = $('[data-tiles]', s), P = prod();
    const busy = [];
    const paint = () => {
      const list = cfg().photos;
      $('[data-count]', s).innerHTML = `<b>${list.length}</b>／${P.photoMax}枚${list.length < P.photoRec ? `・おすすめは${P.photoRec}枚` : ''}`;
      $('[data-meter]', s).style.transform = `scaleX(${Math.min(1, list.length / P.photoMax)})`;
      tiles.innerHTML = list.map((p, i) => `<li class="cr-tile" data-id="${esc(p.id)}" tabindex="0" aria-label="写真${i + 1}${i === 0 ? '（表紙）' : ''}${p.caption ? '：' + esc(p.caption) : ''}。Enterで調整">
          <img alt="" data-photo-id="${esc(p.id)}" data-focus>
          <span class="cr-tile__n">${i + 1}</span>
          ${i === 0 ? `<span class="cr-tile__badge">表紙</span>` : ''}
          ${p.caption ? `<span class="cr-tile__cap">${esc(p.caption)}</span>` : ''}
          <span class="cr-tile__tools">
            <button type="button" data-act="edit" aria-label="写真${i + 1}の位置とひとことを調整">${icon('focus')}</button>
            ${i > 0 ? `<button type="button" data-act="left" aria-label="写真${i + 1}をひとつ前へ">${icon('chev-l')}</button>` : ''}
            ${i < list.length - 1 ? `<button type="button" data-act="right" aria-label="写真${i + 1}をひとつ後ろへ">${icon('chev-r')}</button>` : ''}
          </span></li>`).join('') + busy.map(() => '<li class="cr-tile cr-tile--busy" aria-hidden="true"><span>準備中…</span></li>').join('');
      paintImgs(tiles);
      const cov = list[0];
      $('[data-crops]', s).innerHTML = ['story', 'book', 'sq'].map((k, i) => `<figure><span class="cr-crop cr-crop--${k}"${cov ? ` data-photo-id="${esc(cov.id)}" data-focus` : ''}></span><figcaption>${['ふりかえり', '絵本', '正方形'][i]}</figcaption></figure>`).join('');
      paintImgs($('[data-crops]', s));
    };
    async function addFiles(files) {
      const room = P.photoMax - cfg().photos.length;
      const arr = Array.from(files).slice(0, Math.max(0, room));
      if (files.length > arr.length) U.toast(`この贈りものに入る写真は${P.photoMax}枚までです。${files.length - arr.length}枚は追加されませんでした。`);
      for (const f of arr) {
        busy.push(1); paint();
        try {
          const ph = await S.addPhoto(draft.id, f);
          cfg().photos.push(ph);
          changed();
        } catch (err) { U.toast(err.message || 'この写真は使えませんでした。'); }
        busy.pop(); paint();
      }
      U.announce(`写真は${cfg().photos.length}枚になりました。`);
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
      changed(); U.announce('写真の順番を変えました。');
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
    img.alt = p.alt || p.caption || '写真';
    $('#cr-ph-caption').value = p.caption || ''; $('#cr-ph-date').value = p.date || ''; repaintPicker($('#cr-ph-date')); $('#cr-ph-place').value = p.place || '';
    paintFocus();
    dlg.showModal();
  }
  function paintFocus() {
    const p = dlgPhoto; if (!p) return;
    const dot = $('#cr-focus-dot');
    dot.style.left = p.focus.x + '%'; dot.style.top = p.focus.y + '%';
    dot.setAttribute('aria-label', `見せたい位置：横${Math.round(p.focus.x)}%、縦${Math.round(p.focus.y)}%`);
    $$('[data-crop]', dlg).forEach((c) => { c.style.backgroundImage = `url("${photoURL[p.id]}")`; c.style.backgroundPosition = `${p.focus.x}% ${p.focus.y}%`; });
  }
  (function bindFocus() {
    const pd = $('#cr-ph-date');                                      // data da foto: selects japoneses no lugar do input date
    if (pd && pd.type !== 'hidden') { pd.outerHTML = datePickHTML('id="cr-ph-date"'); bindPickers(dlg); }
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
      dlg.close(); changed(); U.toast('写真を削除しました。');
    });
    dlg.addEventListener('close', () => { if (dlgAfter) dlgAfter(); dlgPhoto = null; });
  })();
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $$('dialog.cr-dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  RENDER.letter = () => {
    const L = cfg().letter, max = prod().letterMax;
    const starters = ['いまでも覚えているのは…', 'いつもありがとう。とくに…', 'もしあの日に戻れるなら…', 'あなたといて知ったのは…'];
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1">${esc(toName())}への<em>手紙</em></h1>
        <p class="cr-lead">上手に書かなくて大丈夫。あなたの言葉であることが、いちばん大切です。改行したところが、そのまま手紙の行になります。</p>
        <div class="cr-form">
          <div class="cr-field"><span class="cr-field__label" id="lb-start">書き出しに迷ったら</span>
            <div class="cr-chips" aria-labelledby="lb-start">${starters.map((t) => `<button type="button" class="cr-chip" data-start="${esc(t)}">${icon('plus')}${esc(t)}</button>`).join('')}</div></div>
          <label class="cr-field"><span class="cr-field__label">手紙</span><textarea data-k="text" lang="ja" maxlength="${max + 200}" placeholder="${esc(toName())}へ&#10;…"></textarea>
            <span class="cr-field__meta"><span>短い文で区切ると、画面で美しく見えます。</span><span class="cr-count"></span></span></label>
          <label class="cr-field"><span class="cr-field__label">結びのことば <small>任意</small></span><input type="text" maxlength="40" lang="ja" data-k="sign" placeholder="例：これからも、ずっと。${esc(fromName() === 'あなた' ? '' : fromName())}"></label>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="手紙の見え方"><div class="cr-letter"><i class="cr-washi" aria-hidden="true"></i><p class="cr-letter__to">${esc(toName())}へ</p><div class="cr-letter__lines" data-v="lines" aria-live="polite"></div><p class="cr-letter__sign" data-v="sign"></p></div></aside>`);
    const ta = $('[data-k=text]', s);
    const paint = () => {
      const lines = String(L.text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const box = $('[data-v=lines]', s), prevN = box.children.length;
      box.innerHTML = lines.length ? lines.map((l, i) => `<span${i < prevN ? ' style="animation:none"' : ''}>${esc(l)}</span>`).join('') : '<p class="cr-letter__empty">書きはじめると、ここに手紙があらわれます。受けとる人が読むのと同じ姿で。</p>';
      $('[data-v=sign]', s).textContent = L.sign || ((L.text || '').trim() ? `${fromName() === 'あなた' ? '' : fromName() + 'より'}` : '');
    };
    bindInput(ta, () => L.text, (v) => { L.text = v; }, { counter: max, after: paint });
    bindInput($('[data-k=sign]', s), () => L.sign, (v) => { L.sign = v; }, { after: paint });
    $$('[data-start]', s).forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.start.replace(/…$/, '');
      L.text = ((L.text || '').trim() ? L.text.replace(/\s*$/, '\n') : '') + t;
      ta.value = L.text; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      counter(ta, max); paint(); changed();
    }));
    paint();
    return s;
  };

  RENDER.secret = () => {
    const W = cfg().secretWord;
    // display = a palavra em japonês (o que aparece na revelação); input/word = a grafia do jogo, em romaji
    if (W.display && !/[^\x00-\x7F]/.test(W.display) && !W.input) W.input = W.display;
    const ideas = [['笑顔', 'EGAO'], ['えくぼ', 'EKUBO'], ['寝顔', 'NEGAO'], ['ほほえみ', 'HOHOEMI'], ['ぬくもり', 'NUKUMORI'], ['まっすぐ', 'MASSUGU'], ['笑い声', 'WARAIGOE'], ['指先', 'YUBISAKI'], ['レモン', 'LEMON'], ['SMILE', 'SMILE']];
    const s = section(`<div class="cr-step__main">
        ${kicker(2)}
        <h1 class="cr-title" tabindex="-1">${esc(toName())}の、<br><em>いちばん好きなところ</em>は？</h1>
        <p class="cr-lead">ひとことで答えてください。ひらがな・カタカナ・漢字・英語、どれでも大丈夫。その言葉が、贈りものの中の「ことば当てゲーム」になります。</p>
        <ol class="cr-explain">
          <li><b>一</b><span>${esc(toName())}には、空のマスとヒントが表示されます。</span></li>
          <li><b>二</b><span>答えはローマ字で6回まで。合っている文字は常磐色、ほかの場所にある文字は山吹色に変わります。</span></li>
          <li><b>三</b><span>当たると、あなたの言葉（たとえば「笑顔」）とメッセージがあらわれます。</span></li>
        </ol>
        <div class="cr-form">
          <div class="cr-field"><label class="cr-field__label" for="sw-jp">ひみつの言葉</label><input id="sw-jp" type="text" maxlength="12" lang="ja" autocomplete="off" spellcheck="false" data-k="jword" placeholder="例：笑顔、えくぼ、レモン"></div>
          <div class="cr-field"><label class="cr-field__label" for="sw-in">ゲームでのつづり <small>ローマ字・${C.WORD_MIN || 4}〜${C.WORD_MAX || 8}文字</small></label><input id="sw-in" type="text" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="latin" lang="en" data-k="word" placeholder="例：EGAO" aria-describedby="sw-msg">
            <div class="cr-word" data-tiles aria-hidden="true"></div>
            <p class="cr-help" id="sw-msg" role="status" data-msg></p></div>
          <div class="cr-field"><span class="cr-field__label" id="lb-ideas">ヒントにどうぞ</span><div class="cr-chips" aria-labelledby="lb-ideas">${ideas.map(([d, w]) => `<button type="button" class="cr-chip" data-idea="${esc(d)}" data-w="${w}">${esc(d)}</button>`).join('')}</div></div>
          <details class="cr-more"><summary>ヒントとメッセージを変える ${icon('chev-down')}</summary>
            <div class="cr-form">
              <label class="cr-field"><span class="cr-field__label">ヒント</span><input type="text" maxlength="50" lang="ja" data-k="hint"></label>
              <label class="cr-field"><span class="cr-field__label">当たったときのメッセージ</span><input type="text" maxlength="100" lang="ja" data-k="win"></label>
              <label class="cr-field"><span class="cr-field__label">当たらなかったときのメッセージ <small>任意</small></span><input type="text" maxlength="100" lang="ja" data-k="lose" placeholder="例：答えは「笑顔」。わたしの大好きな、あなたの笑顔。"></label>
            </div></details>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="ゲームの見え方"><div class="cr-card cr-card--night"><div class="cr-stars"></div>
        <p class="cr-card__kicker">${icon('lock')} ひみつの言葉</p>
        <p class="cr-board__hint" data-v="hint"></p>
        <div class="cr-board" data-board></div><p class="cr-board__msg" data-v="win"></p></div></aside>`);
    const jin = $('[data-k=jword]', s), inp = $('[data-k=word]', s);
    let auto = W.input && W.display && kanaToRomaji(W.display) === String(W.input).toUpperCase();   // a grafia segue a palavra enquanto ninguém mexer nela
    const paint = () => {
      const n = gameWord(W.input);
      const len = Math.max(C.WORD_MIN || 4, Math.min(C.WORD_MAX || 8, n.word.replace(/[^A-Z]/g, '').length || 5));
      const letters = n.word.split('');
      $('[data-tiles]', s).innerHTML = Array.from({ length: Math.max(len, letters.length) }, (_, i) => `<span class="${letters[i] ? 'is-on' : ''}${n.ok ? ' is-ok' : ''}">${esc(letters[i] || '')}</span>`).join('');
      $('[data-tiles]', s).classList.toggle('is-bad', !!W.input && !n.ok);
      const msg = $('[data-msg]', s);
      const jp = String(W.display || '').trim();
      msg.textContent = !W.input
        ? (jp && kanaToRomaji(jp) === null ? `「${jp}」の読みを、ローマ字で入れてください（例：笑顔 → EGAO）。` : `ローマ字で${C.WORD_MIN || 4}〜${C.WORD_MAX || 8}文字にしてください。`)
        : n.ok ? `ばっちりです：${n.length}文字。ゲームでは ${n.word}${jp && jp.toUpperCase() !== n.word ? `、当たると「${jp}」があらわれます` : ''}。` : n.error;
      msg.classList.toggle('is-bad', !!W.input && !n.ok); msg.classList.toggle('is-ok', n.ok);
      if (n.ok) { W.word = n.word; W.input = n.word; if (!jp) W.display = n.word; } else { W.word = ''; }
      // tabuleiro de exemplo: um palpite errado, um quase, a resposta
      const ans = n.ok ? n.word : 'EGAOSORA'.slice(0, len);
      const rows = [];
      const guess1 = ans.split('').map((ch, i) => (i % 3 === 0 ? ch : 'EIOUAN'[i % 6])).join('');
      [guess1, ans].forEach((g, ri) => rows.push(`<div class="cr-board__row">${g.split('').map((ch, i) => `<span class="${ri === 1 ? 'g' : ch === ans[i] ? 'g' : ans.includes(ch) ? 'y' : 'x'}">${ri === 1 && !n.ok ? '' : ch}</span>`).join('')}</div>`));
      for (let r = 0; r < 2; r++) rows.unshift(`<div class="cr-board__row">${ans.split('').map(() => '<span class="x"></span>').join('')}</div>`);
      $('[data-board]', s).innerHTML = rows.reverse().join('');
      $('[data-v=hint]', s).textContent = 'ヒント：' + (C.fill(W.hint || '', cfg()) || '…');
      $('[data-v=win]', s).textContent = n.ok ? (jp ? `「${jp}」　` : '') + C.fill(W.win || '', cfg()) : '';
    };
    jin.value = W.display || '';
    inp.value = W.input || '';
    jin.addEventListener('input', () => {
      W.display = jin.value.trim();
      const r = kanaToRomaji(W.display);
      if (auto || !W.input) { if (r !== null) { W.input = r; inp.value = r; auto = true; } else if (auto) { W.input = ''; inp.value = ''; } }
      jin.closest('.cr-field').classList.remove('is-invalid');
      paint(); changed();
    });
    inp.addEventListener('input', () => {
      W.input = inp.value.toUpperCase(); auto = false;
      inp.closest('.cr-field').classList.remove('is-invalid');
      paint(); changed();
    });
    const fillBind = (k) => { const el = $(`[data-k=${k}]`, s); el.value = C.fill(W[k] || '', cfg()); el.addEventListener('input', () => { W[k] = el.value; paint(); changed(); }); };
    ['hint', 'win', 'lose'].forEach(fillBind);
    $$('[data-idea]', s).forEach((b) => b.addEventListener('click', () => {
      W.display = b.dataset.idea; W.input = b.dataset.w; auto = kanaToRomaji(W.display) === W.input;
      jin.value = W.display; inp.value = W.input; paint(); changed(); jin.focus();
    }));
    paint();
    return s;
  };

  /* ------------------------------------------------------------------ pronto + capítulos */
  RENDER.ready = () => {
    const c = cfg(), P = C.PRODUCTS[c.product];
    C.prefillChapters(c);
    const chs = C.chaptersFor(c.product);
    const inc = [
      ['names', `${esc(c.couple.from)}から${esc(c.couple.to)}へ`],
      ['start', c.start.date ? `はじまりの日：${esc(jdate(c.start.date))}${c.start.city ? '・' + esc(c.start.city.name) : ''}` : 'はじまりの日'],
      ['song', `ふたりの曲：${esc(c.song.title)}`],
      ['photos', `写真${c.photos.length}枚`],
      ['letter', '手紙'],
      ['secret', `ひみつの言葉：${esc(c.secretWord.display || '—')}`],
    ];
    const s = section(`<div class="cr-step__main">
        ${kicker(3)}
        <h1 class="cr-title" tabindex="-1">できあがりました。<br><em>${esc(toName())}</em>への贈りものです。</h1>
        <p class="cr-lead">いただいた答えで、もう全部組みあがっています。下は追加の章です。どれも文章入りで、オン・オフの切りかえも、書きかえも自由です。</p>
        <div class="cr-section">
          <h2>追加の章 <span class="cr-help" style="font-weight:500" data-oncount></span></h2>
          <div class="cr-chapters" data-chapters></div>
        </div>
      </div>
      <aside class="cr-step__side" aria-label="贈りものの内容"><div class="cr-card">
        <div class="cr-summary"><span class="cr-summary__cover"${c.photos[0] ? ` data-photo-id="${esc(c.photos[0].id)}" data-focus` : ''}></span>
          <div><p class="cr-card__kicker">${icon(c.product === 'livro' ? 'book' : c.product === 'retro' ? 'film' : 'stack')} ${esc(P.label)}</p><h3>${esc(c.couple.to)}へ</h3><p>${esc(c.couple.from)}より、愛をこめて</p></div></div>
        <ul class="cr-included">${inc.map(([st, t]) => `<li>${icon('check')}<span>${t}</span><button type="button" class="cr-linkbtn" data-goto="${st}">直す</button></li>`).join('')}</ul>
      </div></aside>`);
    const box = $('[data-chapters]', s);
    box.innerHTML = chs.map((d) => chapterCard(d)).join('');
    const count = () => { const n = chs.filter((d) => c.chapters[d.id] && c.chapters[d.id].on).length; $('[data-oncount]', s).textContent = `・${chs.length}章中${n}章がオン`; };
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
        <div><h3 class="cr-chapter__title" id="cht-${d.id}">${esc(d.title)}${cfg().product === 'both' ? `<span class="cr-chapter__tag">${d.product === 'retro' ? 'ふりかえり' : '絵本'}</span>` : ''}${d.seasonal && today.getMonth() >= 10 ? '<span class="cr-chapter__tag">クリスマスの季節</span>' : ''}</h3>
          <p class="cr-chapter__blurb">${esc(d.blurb)}</p>
          <p class="cr-chapter__effort">${icon('clock')} ${esc(d.effort)}</p></div>
        <div class="cr-chapter__actions">
          <button type="button" class="cr-chapter__edit" aria-expanded="false" aria-controls="chb-${d.id}">編集 ${icon('chev-down')}</button>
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
    if (f.type === 'textarea') return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><textarea maxlength="${f.max || 200}" lang="ja" data-path="${path}">${esc(v || '')}</textarea></label>`;
    if (f.type === 'number') return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><input type="number" min="${f.min || 0}" max="${f.max || 99}" value="${esc(v)}" data-path="${path}"></label>`;
    if (f.type === 'date') return `<div class="cr-field"><span class="cr-field__label">${esc(label)}</span>${datePickHTML(`value="${esc(v || '')}" data-path="${path}" aria-label="${esc(label)}"`, { future: /next|capsule|year|futur/i.test(path) })}</div>`;
    if (f.type === 'city') return `<div class="cr-field"><span class="cr-field__label">${esc(label)}</span><div data-city-path="${path}"></div></div>`;
    if (f.type === 'photo') {
      const ph = cfg().photos;
      return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><span class="cr-photo-pick"><img alt="" ${v ? `data-photo-id="${esc(v)}" data-focus` : ''}><select data-path="${path}" data-photo-sel>${ph.map((p, i) => `<option value="${esc(p.id)}"${p.id === v ? ' selected' : ''}>写真${i + 1}${p.caption ? '・' + esc(p.caption.slice(0, 30)) : i === 0 ? '・表紙' : ''}</option>`).join('')}</select></span></label>`;
    }
    return `<label class="cr-field"><span class="cr-field__label">${esc(label)}</span><input type="text" lang="ja" maxlength="${f.max || 80}" value="${esc(v || '')}" ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} data-path="${path}"></label>`;
  }
  function rebuild(card) {
    const d = C.chapterById(card.dataset.id), ch = cfg().chapters[d.id], body = $('.cr-chapter__body', card);
    let h = '';
    (d.fields || []).forEach((f) => { h += fieldHTML(f, ch[f.k], f.k); });
    if (d.list) {
      const arr = listOf(d), k = d.listKey || 'items';
      arr.forEach((it, i) => {
        h += `<div class="cr-item"><div class="cr-item__head"><span>${d.monthLabels ? `${i + 1}月` : `${d.id === 'places' ? '場所' : d.id === 'timeline' ? 'できごと' : '項目'} ${kanjiNum(i + 1)}`}</span>${arr.length > d.min ? `<button type="button" class="cr-linkbtn" data-rm="${i}">削除</button>` : ''}</div>
          ${d.item.map((f) => fieldHTML(f, it[f.k], `${k}.${i}.${f.k}`)).join('')}</div>`;
      });
      if (arr.length < d.max) h += `<button type="button" class="btn btn--ghost" data-add style="--h:44px;justify-self:start">${icon('plus')} 追加する<small class="cr-add-n">${arr.length}／${d.max}</small></button>`;
      else h += `<p class="cr-help">${d.max}件まで入れられます。</p>`;
    }
    body.innerHTML = h;
    bindPickers(body);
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
    const p = C.PRODUCTS[d.product] || C.PRODUCTS.both;
    const cur = draft && d.id === draft.id;
    return `<li class="cr-draft${cur ? ' is-current' : ''}" data-draft="${esc(d.id)}">
      <span class="cr-draft__cover" data-cover="${esc(d.id)}">${icon('heart')}</span>
      <span><b>${esc(d.name)}</b><small>${esc(p.label)}・写真${d.photos}枚・${esc(agoJa(d.updatedAt))}${cur ? '・編集中' : ''}</small></span>
      <span class="cr-draft__btns">
        ${cur ? '' : `<button type="button" class="cr-draft__open" data-open>開く</button>`}
        <button type="button" data-export aria-label="${esc(d.name)}を書き出す">${icon('download')}</button>
        <button type="button" data-del aria-label="${esc(d.name)}を削除">${icon('trash')}</button>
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
    $('#cr-drafts-list').innerHTML = all.length ? all.map(draftRow).join('') : '<li class="cr-empty">下書きはまだありません。</li>';
    bindDraftRows($('#cr-drafts-list'));
  }
  document.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-draft]'); if (!row) return;
    const id = row.dataset.draft;
    if (e.target.closest('[data-open]')) { const d = S.get(id); if (d) { if (draftsDlg.open) draftsDlg.close(); if (draft) S.flush(draft); openDraft(d); U.toast(`下書き「${S.draftName(d.config)}」を開きました。`); } }
    if (e.target.closest('[data-export]')) {
      try { const blob = await S.exportDraft(id); U.download(blob, `okurimono-${S.draftName(S.get(id).config).replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.json`); }
      catch (err) { U.toast(err.message); }
    }
    if (e.target.closest('[data-del]')) {
      const name = S.draftName(S.get(id).config);
      if (!confirm(`下書き「${name}」とその写真を、このブラウザから削除しますか？　元には戻せません。`)) return;
      await S.remove(id);
      if (draft && draft.id === id) { draft = null; pending = null; goTo('product', { replace: true }); }
      renderDrafts(); if (stepId === 'product') goTo('product', { push: false, instant: true, noFocus: true });
      U.toast('下書きを削除しました。');
    }
  });
  $('#cr-drafts-open').addEventListener('click', () => { renderDrafts(); draftsDlg.showModal(); });
  $('#cr-new').addEventListener('click', () => { if (draft) S.flush(draft); draft = null; pending = null; draftsDlg.close(); goTo('product'); });
  $('#cr-demo').addEventListener('click', () => { if (draft) S.flush(draft); const d = S.create(C.demo(), 'ready'); draftsDlg.close(); openDraft(d, 'ready'); U.toast(`${d.config.couple.from || 'ゆい'}と${d.config.couple.to || 'はると'}の見本です。自由に書きかえてください。`); });
  $('#cr-import').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = await S.importDraft(await f.text()); draftsDlg.close(); openDraft(d); U.toast('下書きを読みこみました。'); } catch (err) { U.toast(err.message); }
  });

  /* ------------------------------------------------------------------ início */
  function resumeMessage(c) {
    const done = [];
    if (c.couple.from && c.couple.to) done.push('名前');
    if (c.start.date) done.push('はじまりの日');
    if (c.song.title) done.push('ふたりの曲');
    if (c.photos.length) done.push(`写真${c.photos.length}枚`);
    if ((c.letter.text || '').trim()) done.push('手紙');
    if (!done.length) return '前回のつづきから始めます。';
    return `前回のつづきから。${done.join('、')}は入力ずみです。`;
  }
  function init() {
    if (window.LCDB) { LCDB.track('view_criar'); LCDB.notice(); }   // métrica simples + faixa de manutenção (painel admin)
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
