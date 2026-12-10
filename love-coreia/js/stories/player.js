/* Love Cupido · Retrospectiva em stories · player (engine)  ->  window.LCStories
   Contrato completo: scratchpad/rebuild/contract.md. Resumo:
   - cada tela é registrada com LCStories.define('sNN', {...}) em js/stories/sNN.js (+ css/stories/sNN.css)
   - o player monta <section class="st st-NN"> a partir de html(d) toda vez que a tela fica atual,
     adiciona .is-in no t = 0 (início da transição) e chama enter(el, ctx)
   - transições medidas na referência: wipe em 3 camadas (círculo de canto / onda de cima / onda de baixo / coração),
     voltar = cartão que desce, arrasto vertical com cartão ao vivo, 'hold' sem wipe, splash da marca na tela 0. */
(function () {
  'use strict';
  if (window.LCStories && window.LCStories.__engine) return;

  var SRC = (document.currentScript && document.currentScript.src) || location.href;
  var ROOT = new URL('../../', SRC).href;
  var DOC = document.documentElement;

  /* ------------------------------------------------------------------ manifest
     id, título, duração (ms, 0 = espera o visitante), base, tinta do topo, tom, botões, toque no fundo,
     transição de entrada ('hold' ou forma do wipe), faixa 1 (frente), faixa 2, tom do kit */
  var ROWS = [
    ['s00', '오프닝', 6850, '#C8283A', '#F7F0E1', 'light', 'pause', false, 'splash', '#5A1424', '#F7F0E1', 'red'],
    ['s01', '우리의 1일은 언제였을까?', 0, '#15131A', '#F7F0E1', 'light', 'min', true, 'fan', '#23439A', '#F2BE3C', 'black'],
    ['s02', '함께한 시간, 분으로', 9500, '#F5EDDD', '#1B1714', 'dark', 'pause', false, 'bojagi', '#C8283A', '#F2BE3C', 'cream'],
    ['s03', '커플 100쌍 중에', 7600, '#1F4AA8', '#F7F0E1', 'light', 'pause', false, 'roof', '#0E1B3D', '#3E8E7E', 'blue'],
    ['s04', '숫자로 보는 우리의 사랑', 8600, '#F5EDDD', '#1B1714', 'dark', 'pause', false, 'saekdong', '', '', 'cream'],
    ['s05', '우리의 사운드트랙', 9400, '#F08CAB', '#1B1714', 'dark', 'pause', false, 'flower', '#7D1F3C', '#F7C9D3', 'pink'],
    ['s06', '달력 속 우리의 1일', 8700, '#F2BE3C', '#1B1714', 'dark', 'pause', false, 'bojagi', '#C8283A', '#23439A', 'yellow'],
    ['s07', '그날 밤의 달', 7000, '#0E1B3D', '#F7F0E1', 'light', 'pause', false, 'circle-tr', '#23439A', '', 'navy'],
    ['s08', '1일의 계절', 7600, '#EE8D6C', '#1B1714', 'dark', 'pause', false, 'flower', '#F7C9D3', '#7D1F3C', 'coral'],
    ['s09', '하루하루, 모든 날', 10300, '#5A3D8F', '#F7F0E1', 'light', 'pause', false, 'roof', '#2A1A4A', '#CBB7E3', 'violet'],
    ['s10', '1장 · 우리의 여정', 4500, '#F2BE3C', '#1B1714', 'dark', 'pause', false, 'saekdong', '', '', 'yellow'],
    ['s11', '우리의 여정', 0, '#F5EDDD', '#1B1714', 'dark', 'skip', false, 'flower', '#F7C9D3', '#C8283A', 'cream'],
    ['s12', '2장 · 남겨진 순간들', 5000, '#4B1527', '#F7F0E1', 'light', 'pause', false, 'fan', '#C8283A', '#F2BE3C', 'wine'],
    ['s13', '남겨진 순간들', 0, '#4B1527', '#F7F0E1', 'light', 'skip', false, 'hold', '', '', 'wine'],
    ['s14', '3장 · 우리 둘만', 4500, '#CBB7E3', '#1B1714', 'dark', 'pause', false, 'bojagi', '#5A3D8F', '#F7C9D3', 'lilac'],
    ['s15', '우리만 아는 세 가지', 0, '#5A3D8F', '#F7F0E1', 'light', 'skip', false, 'flower', '#F7F0E1', '#2A1A4A', 'violet'],
    ['s16', '4장 · 별에 새겨진 이야기', 5200, '#070A18', '#F7F0E1', 'light', 'pause', false, 'circle-bl', '#23439A', '', 'night'],
    ['s17', '1일의 밤하늘', 0, '#070A18', '#F7F0E1', 'light', 'skip', false, 'flower', '#BFD3F2', '#23439A', 'night'],
    ['s18', '5장 · 우리의 장소', 4800, '#A6DCC6', '#1B1714', 'dark', 'pause', false, 'roof', '#1E5146', '#3E8E7E', 'mint'],
    ['s19', '지도 위의 우리 여행', 0, '#15131A', '#F7F0E1', 'light', 'skip', false, 'flower', '#3E8E7E', '#A6DCC6', 'black'],
    ['s20', '6장 · 작은 도전', 5300, '#F5EDDD', '#1B1714', 'dark', 'pause', false, 'saekdong', '', '', 'cream'],
    ['s21', '비밀 단어', 0, '#F5EDDD', '#1B1714', 'dark', 'skip', false, 'flower', '#F2BE3C', '#C8283A', 'cream'],
    ['s22', '7장 · 룰렛이 정해줄게', 5300, '#15131A', '#F7F0E1', 'light', 'pause', false, 'fan', '#C8283A', '#F2BE3C', 'black'],
    ['s23', '오늘 우리 어디 갈까?', 0, '#15131A', '#F7F0E1', 'light', 'skip', false, 'hold', '', '', 'black'],
    ['s24', '8장 · 너의 이름이 적힌 선물', 4500, '#C8283A', '#F7F0E1', 'light', 'pause', false, 'bojagi', '#5A1424', '#F7C9D3', 'red'],
    ['s25', '선물 트리', 0, '#1E5146', '#F7F0E1', 'light', 'skip', false, 'flower', '#3E8E7E', '#F2BE3C', 'green'],
    ['s26', '태양을 돈 횟수', 9000, '#070A18', '#F7F0E1', 'light', 'pause', false, 'circle-bl', '#23439A', '', 'night'],
    ['s27', '두 사람의 심장, 지금', 7600, '#F5EDDD', '#1B1714', 'dark', 'pause', false, 'wave-up', '#7D1F3C', '#F7C9D3', 'cream'],
    ['s28', '우리가 지나온 기념일', 10600, '#6F1A35', '#F7F0E1', 'light', 'pause', false, 'saekdong', '', '', 'burgundy'],
    ['s29', '찰떡 커플 클럽', 0, '#3C2050', '#F6DFA8', 'light', 'min', true, 'bojagi', '#5A3D8F', '#F2BE3C', 'plum'],
    ['s30', '우리의 기념일 여권', 9300, '#F2BE3C', '#1B1714', 'dark', 'pause', false, 'roof', '#C8283A', '#23439A', 'yellow'],
    ['s31', '다음 목적지', 0, '#F5EDDD', '#1B1714', 'dark', 'skip', false, 'fan', '#3E8E7E', '#F7C9D3', 'cream'],
    ['s32', '편지', 0, '#7D1F3C', '#F7F0E1', 'light', 'min', true, 'bojagi', '#F7C9D3', '#4B1527', 'burgundy'],
    ['s33', '엔딩 크레딧', 8200, '#15131A', '#F7F0E1', 'light', 'pause', false, 'circle-tl', '#C8283A', '', 'black'],
    ['s34', '올해의 카드', 9100, '#5A3D8F', '#F7F0E1', 'light', 'pause', false, 'flower', '#2A1A4A', '#CBB7E3', 'violet'],
    ['s35', '스토리에 공유하기', 0, '#15131A', '#F7F0E1', 'light', 'min', false, 'roof', '#CBB7E3', '#5A3D8F', 'black']
  ];
  /* 에디터의 선택 챕터 (D.enabled, js/gift/adapter.js): 꺼진 챕터는 표지와 화면을 함께 빼고 ORDER를 만든다
     (진행 바와 "N / M"은 켜진 화면만 센다). D.enabled가 없거나 키가 없으면 모두 켜짐. 켜진 장 표지는 다시 번호를 매긴다 (CHNO). */
  var CH_OF = { s01: 'quiz', s10: 'timeline', s11: 'timeline', s14: 'secrets', s15: 'secrets', s18: 'places', s19: 'places',
    s22: 'wheel', s23: 'wheel', s24: 'christmas', s25: 'christmas', s29: 'club', s31: 'board', s33: 'credits' };
  var CARDS = ['s10', 's12', 's14', 's16', 's18', 's20', 's22', 's24'];
  var EN = (window.LCStoriesData && window.LCStoriesData.enabled) || {};
  function isOn(id) { var c = CH_OF[id]; return !c || EN[c] !== false; }
  ROWS = ROWS.filter(function (r) { return isOn(r[0]); });
  var CHNO = {}, chN = 0;
  CARDS.forEach(function (id) { if (isOn(id)) CHNO[id] = ++chN; });
  CHNO.total = chN;
  ROWS.forEach(function (r) { if (CHNO[r[0]] && /^\d+장/.test(r[1])) r[1] = r[1].replace(/^\d+장/, CHNO[r[0]] + '장'); });
  var ORDER = [], MAN = {};
  ROWS.forEach(function (r, i) {
    ORDER.push(r[0]);
    MAN[r[0]] = { id: r[0], n: i, title: r[1], duration: r[2], bg: r[3], ink: r[4], tone: r[5], controls: r[6], bgTap: r[7],
      transition: r[8] === 'hold' ? 'hold' : 'wipe', wipe: r[8] === 'hold' ? null : r[8], band: r[9], band2: r[10], kitTone: r[11], enterDelay: 0 };
  });
  var N = ORDER.length;

  /* ------------------------------------------------------------------ numbers measured on the reference (390x844) */
  var T = {
    tapMax: 200,          // press <= 200 ms = toque (180 navega, 220 não)
    holdAt: 220,          // a partir daqui: segurar (progresso congela, topo some)
    moveSlop: 10,         // px antes de decidir arrasto
    swipeFrac: 1 / 6,     // arrasto lento confirma a partir de H/6 (135 px não, 150 px sim em 844)
    swipeVel: 0.25,       // ou um flick: velocidade na soltura > .25 px/ms (flick de 40 px confirma; soltar parado não)
    dismissFrac: 0.142,   // tela 0: arrastar para baixo fecha a partir de ~120 px em 844
    cardR: 40 / 390,      // raio do cartão (fração da largura)
    wave: { dur: 700, ease: [0.7, 0, 0.2, 1], amp: 0.0434, over: 0.1, off1: 0.12, off2: 0.06, lam: 1.2 },
    circle: { echo: 590, slideDelay: 64, slide: 530, ease: [0.6, 0, 0.4, 1] },
    heart: { dur: 800, ease: [0.7, 0, 0.2, 1], r0: 0.02, r1: 2.56, stagger: 70 },
    flower: { dur: 860, ease: [0.7, 0, 0.2, 1], r0: 0.02, stagger: 75, spin: 0.62 },        // 무궁화: 다섯 꽃잎이 피면서 살짝 돈다
    bojagi: { piece: 430, spread: 380, lag: 120, ease: [0.6, 0, 0.25, 1] },                  // 보자기: 조각마다 색이 먼저, 이야기가 뒤따라
    saek: { travel: 470, strip: 34, layer: 38, lag: 34, n: 7, ease: [0.62, 0, 0.3, 1],     // 색동: 세로 띠가 무지개 줄을 앞세우고 내려온다
      colors: ['#C8283A', '#F2BE3C', '#3E8E7E', '#23439A', '#F08CAB'] },
    roof: { dur: 760, ease: [0.7, 0, 0.2, 1], amp: 0.085, off1: 0.13, off2: 0.065, over: 0.14, pow: 2.3 }, // 한옥 처마 곡선
    fan: { dur: 760, lead: 85, ease: [0.65, 0, 0.25, 1], pleats: 14 },                       // 합죽선이 펼쳐진다
    old: { dur: 800, ease: [0.45, 0, 0.2, 1], circle: [0.03, 0.035], wave: 0.056, heart: 1.0286 },
    back: { dur: 700, ease: [0.7, 0.1, 0.1, 1], fadeEase: [0.8, 0, 0.2, 1], scale: 0.9, dy: 0.08 },
    swipe: { commit: 550, cancel: 450, dim: 0.55, chrome: 1.78, rDrop: 0.0245 / 40 },
    splash: { iris: [690, 770, 850], dur: 800, ease: [0.7, 0, 0.2, 1], r0: 0.0349, cx: 0.5, cy: 0.451, end: 1660, delay: 900 },
    open: { curtainIn: 260, black: 120, curtainOut: 300 },
    close: { curtainIn: 300, black: 150, curtainOut: 300 },
    holdSwap: 450
  };

  /* ------------------------------------------------------------------ utils */
  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    function dx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x, i, e, d;
      for (i = 0; i < 8; i++) { e = sx(t) - x; if (Math.abs(e) < 1e-5) return sy(t); d = dx(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      var lo = 0, hi = 1; t = x;
      for (i = 0; i < 24; i++) { e = sx(t); if (Math.abs(e - x) < 1e-5) break; if (x > e) lo = t; else hi = t; t = (lo + hi) / 2; }
      return sy(t);
    };
  }
  var EZ = {};
  function ez(a) { var k = a.join(','); return EZ[k] || (EZ[k] = bezier(a[0], a[1], a[2], a[3])); }
  function backOut(x, k) { k = k == null ? 1.35 : k; var u = x - 1; return 1 + (k + 1) * u * u * u + k * u * u; }
  function expoOut(x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function reduced() { return !!RM.matches || /[?&]reduced=1/.test(location.search); }
  function warn() { try { console.warn.apply(console, ['[LCStories]'].concat([].slice.call(arguments))); } catch (e) { /* nada */ } }

  /* heart path (losango + 2 semicírculos), centro do losango em (cx, cy) */
  function heartPath(cx, cy, r) {
    var d = r * Math.SQRT2, f = function (v) { return v.toFixed(1); };
    return 'path("M ' + f(cx) + ' ' + f(cy + d) + ' L ' + f(cx - d) + ' ' + f(cy) + ' A ' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(cx) + ' ' + f(cy - d) +
      ' A ' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(cx + d) + ' ' + f(cy) + ' Z")';
  }
  function inHeart(px, py, cx, cy, r) {
    var d = r * Math.SQRT2;
    if (Math.abs(px - cx) + Math.abs(py - cy) <= d) return true;
    var lx = cx - d / 2, rx = cx + d / 2, ly = cy - d / 2;
    return Math.hypot(px - lx, py - ly) <= r || Math.hypot(px - rx, py - ly) <= r;
  }
  function heartCover(cx, cy, W, H) {
    var lo = 1, hi = 4 * (W + H), pts = [[0, 0], [W, 0], [0, H], [W, H]];
    for (var i = 0; i < 30; i++) {
      var mid = (lo + hi) / 2;
      if (pts.every(function (p) { return inHeart(p[0], p[1], cx, cy, mid); })) hi = mid; else lo = mid;
    }
    return hi * 1.01 + 2;
  }

  /* 무궁화 다섯 꽃잎: r(θ) = r · (0.66 + 0.34 · |cos(2.5(θ − rot))|^0.55), 중심 (cx, cy) */
  var FLOWER_MIN = 0.66;
  function flowerPath(cx, cy, r, rot) {
    var n = 90, pts = [], i, th, k, rr;
    for (i = 0; i < n; i++) {
      th = i / n * 2 * Math.PI;
      k = Math.pow(Math.abs(Math.cos(2.5 * (th - rot))), 0.55);
      rr = r * (FLOWER_MIN + (1 - FLOWER_MIN) * k);
      pts.push((cx + rr * Math.cos(th)).toFixed(1) + ' ' + (cy + rr * Math.sin(th)).toFixed(1));
    }
    return 'path("M ' + pts.join(' L ') + ' Z")';
  }
  function flowerCover(cx, cy, W, H) {
    var m = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
    return m / FLOWER_MIN + 4;
  }
  /* 보자기 조각보: 화면을 불규칙한 직사각형으로 나눈다 (고정 시드, 매번 같은 무늬) */
  function bojagiPieces(w, hh, seed) {
    var st = seed || 7, rnd = function () { st = (st * 16807) % 2147483647; return (st - 1) / 2147483646; };
    var out = [], q = [[0, 0, w, hh, 0]];
    while (q.length) {
      var r = q.shift(), rw = r[2] - r[0], rh = r[3] - r[1], dep = r[4];
      var area = rw * rh;
      if (dep >= 5 || area < w * hh / 16 || (dep >= 3 && rnd() < 0.25)) { out.push(r); continue; }
      var vert = rw / rh > 0.85 ? true : rw / rh < 0.55 ? false : rnd() < 0.5;
      var f = 0.32 + rnd() * 0.36;
      if (vert) { var x = r[0] + rw * f; q.push([r[0], r[1], x, r[3], dep + 1], [x, r[1], r[2], r[3], dep + 1]); }
      else { var y = r[1] + rh * f; q.push([r[0], r[1], r[2], y, dep + 1], [r[0], y, r[2], r[3], dep + 1]); }
    }
    return out;
  }
  function rectsPath(list) {
    if (!list.length) return 'inset(0 0 100% 0)';
    var f = function (v) { return v.toFixed(1); };
    return 'path("' + list.map(function (r) { return 'M ' + f(r[0]) + ' ' + f(r[1]) + ' H ' + f(r[2]) + ' V ' + f(r[3]) + ' H ' + f(r[0]) + ' Z'; }).join(' ') + '")';
  }
  /* 한옥 처마: 가운데는 낮고 양 끝이 들린 곡선, 그 아래가 드러난다 */
  function roofPath(base, A, w, hh, pow) {
    var pts = [], n = 32, x, u, y;
    for (var i = 0; i <= n; i++) {
      x = -2 + (w + 4) * i / n; u = Math.abs(2 * x / w - 1);
      y = base - A * Math.pow(Math.min(u, 1.05), pow);
      pts.push(x.toFixed(1) + ' ' + y.toFixed(1));
    }
    return 'path("M -2 ' + (hh + 4) + ' L ' + pts.join(' L ') + ' L ' + (w + 2) + ' ' + (hh + 4) + ' Z")';
  }
  /* 합죽선: 화면 아래 가운데를 축으로 왼쪽에서 오른쪽으로 펼쳐지는 부채꼴 (바깥 테두리는 주름) */
  function fanPath(px, py, R, a0, a1, pleats) {
    var pts = [px.toFixed(1) + ' ' + py.toFixed(1)], n = 48, a, rr;
    for (var i = 0; i <= n; i++) {
      a = a0 + (a1 - a0) * i / n;
      rr = R * (1 - 0.02 * (Math.round(i * pleats / n) % 2));
      pts.push((px + rr * Math.cos(a)).toFixed(1) + ' ' + (py - rr * Math.sin(a)).toFixed(1));
    }
    return 'path("M ' + pts.join(' L ') + ' Z")';
  }

  /* ------------------------------------------------------------------ registry + loader */
  var DEFS = {}, LOAD = {};   // LOAD[id] = 'loading' | 'ok' | 'missing'
  var waiters = [];
  function define(id, def) {
    if (!MAN[id]) { if (!CH_OF[id]) warn('id desconhecido', id); return; }
    DEFS[id] = def || {};
    if (LOAD[id] !== 'ok') LOAD[id] = LOAD[id] === 'loading' ? 'loading' : 'ok';
    flushWaiters();
  }
  function flushWaiters() { waiters = waiters.filter(function (w) { if (ready(w.id)) { w.fn(); return false; } return true; }); }
  function ready(id) { return LOAD[id] === 'ok' || LOAD[id] === 'missing' || (DEFS[id] && LOAD[id] !== 'loading'); }
  function getDef(k) {
    var id = ORDER[k], man = MAN[id], def = DEFS[id], o = {}, key;
    for (key in man) o[key] = man[key];
    if (def) for (key in def) if (def[key] !== undefined) o[key] = def[key];
    if (typeof o.title === 'string' && CHNO[id] && /^\d+장/.test(o.title)) o.title = o.title.replace(/^\d+장/, CHNO[id] + '장');
    o.missing = !def;
    if (!o.duration || o.duration < 0) o.duration = 0;
    if (!o.controls) o.controls = o.duration ? 'pause' : 'min';
    if (o.controls === 'pause' && !o.duration) o.controls = 'min';
    return o;
  }
  function loadStory(id) {
    if (LOAD[id]) return;
    if (DEFS[id]) { LOAD[id] = 'ok'; return; }
    LOAD[id] = 'loading';
    var n = id.slice(1), left = 2, okJs = false;
    function one() { if (--left) return; LOAD[id] = okJs || DEFS[id] ? 'ok' : 'missing'; flushWaiters(); }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'css/stories/s' + n + '.css';
    l.onload = one; l.onerror = function () { l.remove(); one(); };
    document.head.appendChild(l);
    var s = document.createElement('script'); s.src = ROOT + 'js/stories/s' + n + '.js'; s.async = false;
    s.onload = function () { okJs = true; one(); }; s.onerror = function () { s.remove(); one(); };
    document.head.appendChild(s);
  }
  function loadAll(first, mode) {
    var list = [];
    if (first != null) for (var j = 0; j < 3; j++) if (first + j < N) list.push(ORDER[first + j]);
    if (mode !== 'near') ORDER.forEach(function (id) { if (list.indexOf(id) < 0) list.push(id); });
    list.forEach(loadStory);
  }
  function whenReady(id, fn, timeout) {
    if (ready(id)) { fn(); return; }
    var done = false, w = { id: id, fn: function () { if (!done) { done = true; fn(); } } };
    waiters.push(w);
    setTimeout(function () { if (!done) { done = true; waiters = waiters.filter(function (x) { return x !== w; }); fn(); } }, timeout || 1500);
  }

  /* ------------------------------------------------------------------ data */
  function data() {
    var D = window.LCStoriesData || {};
    try { if (D.refresh) D.refresh(); } catch (e) { warn('data.refresh', e); }
    // 켜진 장 표지(s10…s24)의 번호와 켜진 화면 목록: 화면이 "N장"을 여기서 읽는다
    try { D.chapterNo = CHNO; D.activeStories = ORDER; } catch (e) { /* 얼린 객체 */ }
    return D;
  }

  /* ------------------------------------------------------------------ icons + brand */
  var IC = {
    mark: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 34S6 25.5 6 15.5A7.5 7.5 0 0 1 20 11a7.5 7.5 0 0 1 14 4.5C34 25.5 20 34 20 34z" fill="currentColor"/><path d="M4 30.5 36 8.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".55"/><path d="M36 8.5l-6.4.7 2.4 3.5z" fill="currentColor" opacity=".55"/></svg>',
    pause: '<svg class="ic-pause" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.2" y="2.2" width="3.4" height="11.6" rx="1.1" fill="currentColor"/><rect x="9.4" y="2.2" width="3.4" height="11.6" rx="1.1" fill="currentColor"/></svg>',
    play: '<svg class="ic-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.4 2.6v10.8c0 .7.8 1.2 1.4.8l8.2-5.4a1 1 0 0 0 0-1.6L5.8 1.8c-.6-.4-1.4.1-1.4.8z" fill="currentColor"/></svg>',
    skip: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 3.2v9.6c0 .6.7 1 1.2.6L8.6 9a.8.8 0 0 0 0-1.3L3 2.6c-.5-.4-1.2 0-1.2.6zM8 3.2v9.6c0 .6.7 1 1.2.6L14.8 9a.8.8 0 0 0 0-1.3L9.2 2.6c-.5-.4-1.2 0-1.2.6z" fill="currentColor"/></svg>',
    sound: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h2.4L8 3v10L4.4 10H2z" fill="currentColor"/><path class="ic-wave" d="M10.6 5.4a3.6 3.6 0 0 1 0 5.2M12.4 3.6a6.2 6.2 0 0 1 0 8.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path class="ic-cross" d="M10.5 6l4 4m0-4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    x: '<svg class="ic-x" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9m0-9-9 9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };
  var SPLASH_MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#F7F0E1"/>' +
    '<path d="M32 49S13.5 38.6 13.5 25.6A9.6 9.6 0 0 1 32 20.4a9.6 9.6 0 0 1 18.5 5.2C50.5 38.6 32 49 32 49z" fill="#C8283A"/>' +
    '<path d="M11 45.5 52 17" stroke="#2A0E18" stroke-width="3" stroke-linecap="round"/><path d="M52 17l-8.4.9 3.2 4.6z" fill="#2A0E18"/>' +
    '<path d="M11 45.5l1.5-5.6M11 45.5l5.6-1.5M14.6 43l1.5-5.6M14.6 43l5.6-1.5" stroke="#E7A93B" stroke-width="2.4" stroke-linecap="round"/></svg>';

  /* ------------------------------------------------------------------ sound
     Efeitos gravados de verdade (assets/sfx/*.mp3: papel, carimbo, catraca, vinil...; origem e licença em
     scratchpad audio/sources.md), baixados e decodificados uma vez, depois do primeiro gesto do visitante.
     Tocam por uma barra só (compressor suave + ganho), bem acima da música, que o player abaixa enquanto as
     histórias estão abertas. API: sfx(name, { gain = 1 (0..3), rate = 1 (0.25..4), at = 0 (s) }); cada toque
     sorteia a variação (sem repetir a anterior) e mexe um pouco no tom e no volume, para não soar como máquina.
     Silencia com o botão de som, na pausa, enquanto segura a tela e com a aba escondida. */
  var SFX_DIR = ROOT + 'assets/sfx/';
  /* name: [arquivos (variações), ganho base, variação de tom (fração)] */
  var BANK = {
    tick: [['tick_1', 'tick_2', 'tick_3'], 1, 0.05],         // relojoaria: tique pequeno e seco
    click: [['click_1', 'click_2', 'click_3'], 0.85, 0.04],     // trava de metal (tambores, contador)
    tap: [['key_1', 'key_2', 'key_3'], 1.2, 0.05],             // toque leve de botão
    key: [['key_1', 'key_2', 'key_3'], 1.3, 0.06],             // tecla
    tile: [['tile_1', 'tile_2'], 1.5, 0.05],                   // peça de madeira na mesa (letra virando)
    deal: [['deal_1', 'deal_2', 'deal_3'], 1.75, 0.05],         // carta / ingresso dado na mesa
    photo: [['photo_1', 'photo_2'], 1.9, 0.05],                 // foto impressa caindo na mesa
    stamp: [['stamp_1', 'stamp_2'], 0.9, 0.03],                // carimbo de borracha
    thud: [['thud_1', 'thud_2'], 1.3, 0.04],                    // objeto pesado pousando
    slam: [['slam'], 1.15, 0.03],                                // pancada final (pilha de livros)
    heart: [['heart'], 0.6, 0.015],                             // batida de coração (tum-tum)
    pop: [['pop'], 0.9, 0.05],                                  // rolha pequena
    punch: [['punch'], 1.2, 0.04],                             // furador / grampeador
    tear: [['tear'], 1.4, 0.04],                                // ingresso de cinema rasgado no picote
    pagetear: [['pagetear'], 1, 0.04],                        // folha de bloco arrancada
    page: [['page'], 1, 0.04],                                // página virando
    envelope: [['envelope'], 1.9, 0.04],                       // aba do envelope abrindo
    seal: [['seal'], 2, 0.04],                               // lacre de cera estalando
    shutter: [['shutter'], 1.9, 0.02],                          // obturador de câmera analógica
    unfold: [['unfold'], 1.5, 0.03],                           // mapa de papel desdobrando
    pin: [['pin'], 0.8, 0.05],                                 // alfinete / ponta na folha
    ratchet: [['ratchet_1', 'ratchet_2', 'ratchet_3'], 0.75, 0.04], // catraca da roleta
    wrap: [['wrap'], 1.3, 0.03],                                // papel de presente
    box: [['box'], 1, 0.03],                                  // tampa de caixinha
    flap: [['flap_1', 'flap_2'], 1.5, 0.03],                   // painel de plaquinhas virando
    lanyard: [['lanyard'], 1.6, 0.03],                          // cordão e argola balançando
    projector: [['projector'], 0.75, 0.01],                     // projetor de filme
    whoosh: [['whoosh_1', 'whoosh_2'], 0.7, 0.04],              // ar (troca de tela)
    wrong: [['wrong'], 0.9, 0.03],                              // toque surdo na madeira (errou)
    success: [['success'], 1.2, 0.01],                          // glockenspiel curto
    chime: [['chime'], 1.3, 0.01],                             // sino de vento suave
    shimmer: [['shimmer'], 0.75, 0.01],                         // brilho bem discreto
    needle: [['needle'], 1.1, 0.01]                            // agulha no vinil + chiado
  };
  BANK.beat = BANK.heart;                                       // nome antigo
  var NO_REDUCED = { whoosh: 1 };                               // movimento reduzido: sem sopros
  var AC = null, gestured = false, BUS = null, BUF = {}, LOADING = false, PENDING = [], VOICES = [], LASTV = {};
  function audio() {
    if (AC || !gestured) return AC;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    if (AC) loadSfx();
    return AC;
  }
  /* chamado em todo gesto (toque, tecla, abrir): cria/acorda o contexto e começa a baixar os efeitos */
  function audioGesture() {
    gestured = true;
    var a = audio();
    if (a && a.state === 'suspended' && a.resume) { try { a.resume(); } catch (e) { /* nada */ } }
  }
  function busIn(a) {
    var inG = a.createGain(), comp = a.createDynamicsCompressor(), out = a.createGain();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 2.5; comp.attack.value = 0.012; comp.release.value = 0.18;   // suave: deixa o ataque passar
    out.gain.value = 0.65;   // um pouco mais baixo (pedido do cliente)
    var lim = a.createDynamicsCompressor();                     // rede de segurança: nada passa de ~-1 dBFS
    lim.threshold.value = -3.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    inG.connect(comp); comp.connect(out); out.connect(lim); lim.connect(a.destination);
    return inG;
  }
  function bus(a) { return BUS || (BUS = busIn(a)); }
  function decode(a, ab) {
    return new Promise(function (res, rej) { var p = a.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
  }
  /* início do som no buffer (o MP3 pode trazer alguns ms de silêncio do codificador) */
  function lead(b) {
    var d = b.getChannelData(0), n = d.length, i = 0;
    while (i < n && Math.abs(d[i]) < 0.004) i++;
    return i >= n ? 0 : Math.max(0, i - Math.round(b.sampleRate * 0.0005)) / b.sampleRate;
  }
  function loadSfx() {
    if (LOADING || !AC || !window.fetch) return;
    LOADING = true;
    var seen = {};
    Object.keys(BANK).forEach(function (k) { BANK[k][0].forEach(function (f) { seen[f] = 1; }); });
    Object.keys(seen).forEach(function (f) {
      fetch(SFX_DIR + f + '.mp3').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(function (ab) { return decode(AC, ab); })
        .then(function (b) { BUF[f] = { b: b, off: lead(b) }; flush(); })
        .catch(function (e) { warn('efeito sonoro não carregou:', f, e && e.message); });
    });
  }
  /* pedidos feitos enquanto os arquivos chegavam: tocam se ainda estiverem no tempo (até 150 ms) */
  function flush() {
    var now = performance.now(), keep = [];
    PENDING.forEach(function (p) {
      if (now - p.t > 150) return;
      if (fileOf(p.n, false)) voice(p.n, p.o); else keep.push(p);
    });
    PENDING = keep;
  }
  function fileOf(name, pick) {
    var e = BANK[name], fs = e[0], k = 0;
    if (fs.length > 1 && pick) { k = Math.floor(Math.random() * (fs.length - 1)); if (k >= (LASTV[name] || 0)) k++; LASTV[name] = k; }
    else if (fs.length > 1) k = LASTV[name] == null ? 0 : LASTV[name];
    return BUF[fs[k]] || BUF[fs[0]] || null;
  }
  function voice(name, o) {
    var a = AC, e = BANK[name], buf = fileOf(name, true);
    if (!a || !buf) return;
    var g0 = o && o.gain != null ? clamp(+o.gain || 0, 0, 3) : 1;
    var r0 = o && o.rate != null ? clamp(+o.rate || 1, 0.25, 4) : 1;
    var at = a.currentTime + (o && o.at > 0 ? +o.at : 0);
    var src = a.createBufferSource(), g = a.createGain();
    src.buffer = buf.b;
    src.playbackRate.value = r0 * (1 + (Math.random() * 2 - 1) * e[2]);
    g.gain.value = e[1] * g0 * (0.9 + Math.random() * 0.2);
    src.connect(g); g.connect(bus(a));
    var v = { s: src, g: g, n: name };
    VOICES.push(v);
    src.onended = function () { var i = VOICES.indexOf(v); if (i >= 0) VOICES.splice(i, 1); try { g.disconnect(); } catch (er) { /* nada */ } };
    src.start(at, buf.off);
  }
  /* corta o que estiver soando (mudo, pausa, fechar), com uma queda curta para não estalar */
  function stopSfx(ms) {
    if (!AC) return;
    var t = AC.currentTime, k = (ms || 80) / 3000;
    VOICES.slice().forEach(function (v) {
      try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, k); v.s.stop(t + (ms || 80) / 1000 + 0.05); } catch (e) { /* nada */ }
    });
  }
  function sfx(name, o) {
    if (S.muted || paused() || S.holding || !BANK[name]) return;
    if (NO_REDUCED[name] && reduced()) return;
    var a = audio(); if (!a) return;
    if (a.state === 'suspended' && a.resume) { try { a.resume(); } catch (e) { /* nada */ } }
    if (fileOf(name, false)) voice(name, o);
    else if (LOADING) PENDING.push({ n: name, o: o, t: performance.now() });
  }
  /* vozes cruas para as histórias (ctx.tone / ctx.noise; nenhuma usa hoje), pela mesma barra e o mesmo mudo */
  function tone(f0, f1, dur, type, vol, at) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.12), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus(a)); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, f0, f1, vol, at) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (at || 0), len = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; fl.type = 'bandpass'; fl.Q.value = 0.8; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol || 0.05, t);
    s.connect(fl); fl.connect(g); g.connect(bus(a)); s.start(t);
  }
  function rawTone(f0, f1, dur, type, vol, at) { if (S.muted || paused()) return; try { tone(f0, f1, dur || 0.1, type, vol, at); } catch (e) { /* sem áudio */ } }
  function rawNoise(dur, f0, f1, vol, at) { if (S.muted || paused()) return; try { noise(dur || 0.1, f0 || 800, f1 || f0 || 800, vol, at); } catch (e) { /* sem áudio */ } }
  /* teste/mixagem: LCStories._sfx.render('stamp') mede o efeito saindo da barra (OfflineAudioContext) */
  function sfxRender(name, gain) {
    var e = BANK[name], buf = e && BUF[e[0][0]];
    if (!buf) return Promise.resolve(null);
    var sr = 44100, oc = new OfflineAudioContext(1, Math.ceil((buf.b.duration + 0.8) * sr), sr), src = oc.createBufferSource(), g = oc.createGain();
    src.buffer = buf.b; g.gain.value = e[1] * (gain == null ? 1 : gain); src.connect(g); g.connect(busIn(oc)); src.start(0.4, buf.off);   // after the compressor has settled
    return oc.startRendering().then(function (r) {
      var d = r.getChannelData(0), w = Math.round(sr * 0.05), acc = 0, best = 0, pk = 0;
      for (var i = 0; i < d.length; i++) { acc += d[i] * d[i]; if (i >= w) acc -= d[i - w] * d[i - w]; if (i >= w - 1 && acc > best) best = acc; if (Math.abs(d[i]) > pk) pk = Math.abs(d[i]); }
      return { name: name, rms50: 10 * Math.log10(best / w + 1e-12), peak: 20 * Math.log10(pk + 1e-9) };
    });
  }

  /* ------------------------------------------------------------------ state */
  var S = {
    open: false, root: null, col: null, stage: null, chrome: null, prog: null, segs: [], btn: {}, live: null, curtain: null,
    cur: null, idx: -1, tr: null, drag: null, gest: null, sting: null,
    userPaused: false, hidden: false, holding: false, muted: false,
    raf: 0, last: 0, opener: null, scrollY: 0, saved: null, opts: {}, closing: false, keyHandler: null, visHandler: null
  };

  /* relógio de teste (lab / capturas quadro a quadro): LCStories._clock.freeze(); ._clock.step(50) */
  var DBG = { frozen: false, pending: 0, log: null };
  /* debug clock: CSS animations a story froze itself (animation-play-state: paused, e.g. its own hold freeze) are
     not advanced; tick() also pauses animations born between two steps, so frozen captures stay repeatable */
  function cssHeld(a) {
    try {
      var t = a.effect && a.effect.target;
      if (!t || typeof a.animationName !== 'string') return false;
      return getComputedStyle(t, a.effect.pseudoElement || null).animationPlayState.indexOf('paused') >= 0;
    } catch (e) { return false; }
  }
  function dbgCss(ms) {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) { try { a.pause(); if (ms && !cssHeld(a)) a.currentTime = (a.currentTime || 0) + ms; } catch (e) { /* nada */ } });
  }
  function dbgHoldNew() {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) { try { if (a.playState === 'running') a.pause(); } catch (e) { /* nada */ } });
  }

  function W() { return S.stage ? S.stage.clientWidth : 390; }
  function H() { return S.stage ? S.stage.clientHeight : 844; }
  function paused() { return S.userPaused || S.hidden; }
  function syncPauseClass() {
    if (!S.stage) return;
    S.stage.classList.toggle('is-paused', paused());
  }

  /* ------------------------------------------------------------------ DOM build */
  function build() {
    var root = h('div', 'lcs');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '연말결산 스토리'); root.tabIndex = -1;
    var col = h('div', 'lcs-col'), stage = h('div', 'lcs-stage');
    var dim = h('div', 'lcs-dim'), grain = h('div', 'lcs-grain');
    var chrome = h('div', 'lcs-chrome');
    var prog = h('div', 'lcs-prog'); prog.setAttribute('role', 'progressbar'); prog.setAttribute('aria-valuemin', '1'); prog.setAttribute('aria-valuemax', String(N));
    var segs = [];
    for (var i = 0; i < N; i++) { var sg = h('div', 'lcs-seg', '<i></i>'); prog.appendChild(sg); segs.push(sg); }
    var row = h('div', 'lcs-row');
    var brand = h('div', 'lcs-brand', IC.mark + '<span>Love Cupido<i> · </i><b>연말결산</b></span>');
    var btns = h('div', 'lcs-btns');
    function B(cls, label, html, fn) { var b = h('button', 'lcs-btn ' + cls, html); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', fn); btns.appendChild(b); return b; }
    S.btn.pause = B('lcs-btn--pause', '일시정지', IC.pause + IC.play, function () { setUserPause(!S.userPaused); });
    S.btn.skip = B('lcs-btn--skip', '다음 화면으로 건너뛰기', IC.skip, function () { next(); });
    S.btn.sound = B('lcs-btn--sound', '소리 끄기', IC.sound, function () { setMuted(!S.muted); });
    S.btn.close = B('lcs-btn--close', '닫기', IC.x, function () { close(); });
    row.appendChild(brand); row.appendChild(btns);
    chrome.appendChild(prog); chrome.appendChild(row);
    stage.appendChild(dim); stage.appendChild(grain); stage.appendChild(chrome);
    col.appendChild(stage); root.appendChild(col);
    var live = h('div', 'lcs-sr'); live.setAttribute('aria-live', 'polite'); root.appendChild(live);
    grain.style.setProperty('--lcs-noise', 'url(' + noiseURL() + ')');
    S.root = root; S.col = col; S.stage = stage; S.chrome = chrome; S.prog = prog; S.segs = segs; S.dim = dim; S.live = live; S.brand = brand;
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onCancel);
    stage.addEventListener('lostpointercapture', function (e) { if (S.gest && S.gest.id === e.pointerId && S.gest.alive) onUp(e); });
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('pointerdown', function () { audioGesture(); musicGesture(); }, true);
    return root;
  }
  var NOISE = null;
  function noiseURL() {
    if (NOISE) return NOISE;
    try {
      var c = document.createElement('canvas'); c.width = c.height = 160;
      var x = c.getContext('2d'), im = x.createImageData(160, 160), d = im.data;
      for (var i = 0; i < d.length; i += 4) { var v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(im, 0, 0); NOISE = c.toDataURL('image/png');
    } catch (e) { NOISE = ''; }
    return NOISE;
  }

  /* ------------------------------------------------------------------ mounting a story */
  function phHTML(def, k) {
    var gated = !def.duration;
    return '<div class="lcs-ph"><p class="lcs-ph__n">' + String(k).padStart(2, '0') + ' / ' + String(N - 1).padStart(2, '0') + '</p>' +
      '<h2 class="lcs-ph__t">' + esc(def.title) + '</h2><p class="lcs-ph__s">' + (def.missing ? '준비 중인 화면이에요' : '이 화면을 표시할 수 없어요') + '</p>' +
      (gated && k < N - 1 ? '<button class="lcs-ph__go" type="button" data-lcs-done>계속하기</button>' : '') + '</div>';
  }
  function renderSection(k, def, D, opt) {
    var id = ORDER[k], el = h('section', 'st st-' + id.slice(1));
    el.setAttribute('data-story', id);
    el.setAttribute('role', 'group'); el.setAttribute('aria-roledescription', '화면'); el.setAttribute('aria-label', def.title);
    el.dataset.tone = def.tone === 'dark' ? 'dark' : 'light';
    if (def.kitTone) el.classList.add('tone-' + def.kitTone);
    if (reduced()) el.classList.add('k-reduced');
    el.style.setProperty('--st-bg', def.bg); el.style.setProperty('--st-ink', def.ink);
    el.style.setProperty('--st-band', def.band || def.bg); el.style.setProperty('--st-band2', def.band2 || def.band || def.bg);
    el.style.setProperty('--lcs-splash', (opt && opt.splash ? T.splash.delay : 0) + 'ms');
    var html = null, failed = false;
    if (!def.missing && typeof def.html === 'function') {
      try { html = def.html(D); } catch (e) { failed = true; warn('html() falhou em', id, e); }
    } else if (!def.missing && typeof def.html === 'string') html = def.html;
    if (html == null) { el.classList.add('is-ph'); el.innerHTML = phHTML(failed ? Object.assign({}, def, { missing: false }) : def, k); }
    else el.innerHTML = html;
    if (def.scroll) el.setAttribute('data-scroll', '');
    return el;
  }

  function Mount(k, opt) {
    var m = this;
    m.k = k; m.id = ORDER[k]; m.def = getDef(k); m.opt = opt || {};
    m.D = data();
    m.el = renderSection(k, m.def, m.D, m.opt);
    m.ph = m.el.classList.contains('is-ph');
    m.t = 0; m.pt = 0; m.alive = true; m.entered = false; m.covered = false; m.started = false;
    m.timers = []; m.frames = []; m.ev = {}; m.tid = 0;
    m.auto = m.def.duration > 0;
    m.ctx = makeCtx(m);
  }
  function makeCtx(m) {
    var ctx = {
      id: m.id, index: m.k, d: m.D, el: m.el, stage: S.stage, def: m.def,
      dir: m.opt.dir || 0, from: m.opt.from || null, splash: !!m.opt.splash,
      get t() { return m.t; },
      get paused() { return paused(); },
      get holding() { return S.holding; },
      get covered() { return m.covered; },
      get current() { return S.cur === m && m.alive; },
      reduced: reduced(),
      later: function (fn, ms) { if (!m.alive) return 0; var id = ++m.tid; m.timers.push({ id: id, at: m.t + (ms || 0), fn: fn }); return id; },
      every: function (fn, ms) { if (!m.alive) return 0; var id = ++m.tid; ms = Math.max(16, ms || 16); m.timers.push({ id: id, at: m.t + ms, every: ms, fn: fn }); return id; },
      frame: function (fn) { if (!m.alive) return 0; var id = ++m.tid; m.frames.push({ id: id, fn: fn }); return id; },
      clear: function (id) { m.timers = m.timers.filter(function (x) { return x.id !== id; }); m.frames = m.frames.filter(function (x) { return x.id !== id; }); },
      next: function () { if (S.cur === m && m.alive) next(); },
      prev: function () { if (S.cur === m && m.alive) prev(); },
      done: function () { if (S.cur === m && m.alive) next({ fromStory: true }); },
      close: function () { if (S.cur === m && m.alive) close(); },
      restart: function () { if (S.cur === m && m.alive) restart(); },
      on: function (name, fn) { (m.ev[name] = m.ev[name] || []).push(fn); },
      sfx: function (name, o) { if (S.cur === m && m.alive) sfx(name, o); },
      tone: function (f0, f1, dur, type, vol, at) { if (S.cur === m && m.alive) rawTone(f0, f1, dur, type, vol, at); },
      noise: function (dur, f0, f1, vol, at) { if (S.cur === m && m.alive) rawNoise(dur, f0, f1, vol, at); },
      /* setBg: base colour of this mount (stage + bleed + page); setBleed: only the area around the column.
         Neither touches the chrome or the aria-live "Tela N de M" text, so a story may call them per panel. */
      setBg: function (c) { m.def.bg = c; if (S.cur === m) applyBg(c, true); },
      setBleed: function (c) { if (S.cur === m) applyBg(c || m.def.bg, false); }
    };
    return ctx;
  }
  function emit(m, name, arg) { (m.ev[name] || []).slice().forEach(function (fn) { try { fn(arg); } catch (e) { warn(name, m.id, e); } }); }
  function doEnter(m) {
    if (m.entered || !m.alive) return;
    m.entered = true;
    var b = m.el.querySelector('[data-lcs-done]');
    if (b) b.addEventListener('click', function () { m.ctx.done(); });
    if (m.ph || typeof m.def.enter !== 'function') return;
    try { m.def.enter(m.el, m.ctx); } catch (e) { warn('enter() falhou em', m.id, e); }
  }
  function startMount(m) {               // t = 0 of the story
    m.started = true;
    m.el.classList.add('is-in');
    var dl = m.def.enterDelay;
    if (dl === 'covered') { if (m.covered) doEnter(m); }
    else if (dl > 0) m.ctx.later(function () { doEnter(m); }, dl);
    else doEnter(m);
  }
  function markCovered(m) {
    if (!m || m.covered) return;
    m.covered = true; m.el.classList.add('is-covered');
    emit(m, 'covered');
    if (m.def.enterDelay === 'covered' && m.started) doEnter(m);
  }
  function leaveMount(m) {
    if (!m || !m.alive) return;
    m.alive = false;
    m.el.classList.add('is-old'); m.el.setAttribute('aria-hidden', 'true'); m.el.inert = true;
    emit(m, 'leave');
    if (!m.ph && typeof m.def.leave === 'function') { try { m.def.leave(m.el, m.ctx); } catch (e) { warn('leave() falhou em', m.id, e); } }
    m.timers = []; m.frames = [];
  }
  function removeEl(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }

  /* ------------------------------------------------------------------ chrome (tone, buttons, progress, bleed) */
  function applyBg(c, stage) {
    S.root.style.setProperty('--lcs-bleed', c);
    if (stage) S.stage.style.setProperty('--lcs-bg', c);
    DOC.style.backgroundColor = c; document.body.style.backgroundColor = c;
  }
  function applyChrome(m) {
    var d = m.def;
    S.root.style.setProperty('--lcs-bleed', d.bg);
    S.stage.style.setProperty('--lcs-bg', d.bg);
    S.chrome.style.color = d.ink;
    S.root.dataset.tone = d.tone === 'dark' ? 'dark' : 'light';
    S.btn.pause.hidden = !(d.controls === 'pause' && m.auto);
    S.btn.skip.hidden = !(d.controls === 'skip' && m.k < N - 1);
    if (S.btn.pause.hidden && S.userPaused) setUserPause(false);
    DOC.style.backgroundColor = d.bg; document.body.style.backgroundColor = d.bg;
    S.prog.setAttribute('aria-valuenow', String(m.k + 1)); S.prog.setAttribute('aria-label', '화면 ' + (m.k + 1) + ' / ' + N);
    S.live.textContent = '화면 ' + (m.k + 1) + ' / ' + N + ': ' + d.title;
    for (var i = 0; i < N; i++) {
      var sg = S.segs[i];
      sg.classList.toggle('is-done', i < m.k);
      sg.classList.toggle('is-full', i === m.k && !m.auto);
      sg.firstChild.style.transform = i === m.k && m.auto ? 'scaleX(0)' : '';
    }
  }
  function drawProgress() {
    var m = S.cur; if (!m || !m.auto) return;
    var p = clamp(m.pt / m.def.duration, 0, 1);
    S.segs[m.k].firstChild.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  function setUserPause(v) {
    S.userPaused = !!v;
    if (S.userPaused) stopSfx(80);
    S.btn.pause.classList.toggle('is-play', S.userPaused);
    S.btn.pause.setAttribute('aria-label', S.userPaused ? '계속 보기' : '일시정지');
    syncPauseClass();
    if (S.cur) emit(S.cur, S.userPaused ? 'pause' : 'resume');
  }
  function setMuted(v) {
    S.muted = !!v; S.musicPending = false;
    if (S.muted) stopSfx(60);
    S.btn.sound.classList.toggle('is-muted', S.muted);
    S.btn.sound.setAttribute('aria-label', S.muted ? '소리 켜기' : '소리 끄기');
    if (window.MusicBox && S.opts.music !== false) { try { if (S.muted) MusicBox.pause(); else MusicBox.play(); } catch (e) { /* sem áudio */ } }
  }
  function musicGesture() {
    if (!S.musicPending) return;
    S.musicPending = false;
    if (S.open && !S.muted && window.MusicBox && S.opts.music !== false) { try { if (!MusicBox.playing) MusicBox.play(); } catch (e) { /* sem áudio */ } }
  }
  function setHolding(v) {
    if (S.holding === v) return;
    S.holding = v;
    S.root.classList.toggle('is-holding', v);
    if (S.cur) emit(S.cur, v ? 'hold' : 'release');
  }

  /* ------------------------------------------------------------------ main loop */
  function tick(now) {
    if (!S.open) return;
    var dt = Math.min(64, Math.max(0, now - S.last)); S.last = now;
    if (DBG.frozen) { dt = DBG.pending; DBG.pending = 0; }
    if (S.tr && !paused()) S.tr.step(dt);
    var m = S.cur;
    if (m && m.alive && !paused()) {
      m.t += dt;
      if (m.timers.length) {
        var due = m.timers.filter(function (x) { return x.at <= m.t; });
        due.forEach(function (x) {
          if (!m.alive || m.timers.indexOf(x) < 0) return;   // ctx.clear() feito por outro timer do mesmo quadro
          if (x.every) x.at += x.every; else m.timers = m.timers.filter(function (y) { return y !== x; });
          try { x.fn(); } catch (e) { warn('later/every em', m.id, e); }
        });
      }
      for (var i = 0; i < m.frames.length && m.alive; i++) { try { m.frames[i].fn(dt, m.t); } catch (e) { warn('frame em', m.id, e); m.frames.splice(i--, 1); } }
      if (m.alive && m.auto && m.started && !S.holding && !S.drag) {
        m.pt += dt;
        if (m.pt >= m.def.duration) { m.pt = m.def.duration; if (m.k < N - 1) next({ auto: true }); }
      }
    }
    drawProgress();
    if (DBG.frozen) dbgHoldNew();
    S.raf = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------ transitions */
  function finishTr() { if (S.tr) { var t = S.tr; S.tr = null; t.end(); } }
  function clearLayer(el) { if (!el) return; el.style.clipPath = ''; el.style.transform = ''; el.style.opacity = ''; el.style.borderRadius = ''; el.style.zIndex = ''; el.classList.remove('is-swipe', 'is-entering'); }
  function echo(color) { var e = h('div', 'lcs-echo'); e.style.background = color; return e; }
  function insertUnderChrome(el) { S.stage.insertBefore(el, S.dim); }

  function wavePath(base, A, c, up, w, hh, lam) {
    var pts = [], n = 24, x, y;
    for (var i = 0; i <= n; i++) {
      x = -2 + (w + 4) * i / n;
      y = up ? base - A * Math.cos(2 * Math.PI * (x / w - c) / lam) : base + A * Math.cos(2 * Math.PI * (x / w - c) / lam);
      pts.push(x.toFixed(1) + ' ' + y.toFixed(1));
    }
    var edge = up ? hh + 4 : -4;
    return 'path("M -2 ' + edge + ' L ' + pts.join(' L ') + ' L ' + (w + 2) + ' ' + edge + ' Z")';
  }

  /* forward wipe: echo layers + new story clipped by the same growing shape; old story drifts away */
  function Wipe(old, m, shape) {
    var w = W(), hh = H(), t = 0, self = this, D = m.def;
    var oldEl = old ? old.el : null, layers = [], kind = shape || 'wave-down';
    var red = reduced();
    if (red) kind = 'fade';
    if (!red && kind !== 'fade') { m.el.classList.remove('lcs-arrive'); void m.el.offsetWidth; m.el.classList.add('lcs-arrive'); }
    if (oldEl) { oldEl.style.zIndex = '1'; }
    m.el.style.zIndex = '3';
    var KRP = ['#C8283A', '#F2BE3C', '#23439A', '#3E8E7E', '#F08CAB', '#F7F0E1', '#5A3D8F'];
    if (kind === 'fade') { m.el.style.opacity = '0'; }
    else if (kind.indexOf('circle') === 0) layers = [echo(D.band || D.bg)];
    else if (kind === 'saekdong') layers = T.saek.colors.map(echo);
    else if (kind === 'bojagi') layers = [echo(D.band || D.bg), echo(D.band2 || D.band || D.bg), echo(KRP[(m.k * 3 + 1) % KRP.length]), echo(KRP[(m.k * 5 + 4) % KRP.length])];
    else layers = [echo(D.band || D.bg), echo(D.band2 || D.band || D.bg)];
    layers.forEach(function (e) { insertUnderChrome(e); });
    insertUnderChrome(m.el);
    var setClip = function (el, v) { el.style.clipPath = v; };
    // geometry
    var corner = { 'circle-tl': [-0.349 * w, -0.22 * hh, 1, 1], 'circle-bl': [-0.349 * w, 1.22 * hh, 1, -1], 'circle-tr': [1.349 * w, -0.22 * hh, -1, 1] }[kind];
    var r0, r1, ox, oy, cover;
    if (corner) {
      var ds = [[0, 0], [w, 0], [0, hh], [w, hh]].map(function (p) { return Math.hypot(p[0] - corner[0], p[1] - corner[1]); });
      r0 = Math.min.apply(null, ds) + 0.12 * w; r1 = Math.max.apply(null, ds) + 0.017 * w;
    }
    if (kind === 'heart' || kind === 'flower') {
      var o = origin(old, w, hh); ox = o[0]; oy = o[1]; cover = kind === 'flower' ? flowerCover(ox, oy, w, hh) : heartCover(ox, oy, w, hh);
      if (oldEl) oldEl.style.transformOrigin = ox + 'px ' + oy + 'px';
    }
    var pieces = null, colorOf = null, strips = null, fanR = 0, fanX = 0, fanY = 0;
    if (kind === 'bojagi') {
      pieces = bojagiPieces(w, hh, 11 + m.k * 7);
      // 시작점: 이전 화면의 [data-wipe-origin] 또는 위쪽 가운데. 가까운 조각부터 펼쳐진다
      var bo = origin(old, w, hh), dmax = 0;
      pieces.forEach(function (r, i) { r.d = Math.hypot((r[0] + r[2]) / 2 - bo[0], (r[1] + r[3]) / 2 - bo[1]); r.c = i % 4; if (r.d > dmax) dmax = r.d; });
      pieces.forEach(function (r) { r.delay = (r.d / (dmax || 1)) * T.bojagi.spread; });
      if (oldEl) oldEl.style.transformOrigin = bo[0] + 'px ' + bo[1] + 'px';
    }
    if (kind === 'saekdong') { strips = []; for (var si = 0; si < T.saek.n; si++) strips.push([w * si / T.saek.n - 0.5, w * (si + 1) / T.saek.n + 0.5]); }
    if (kind === 'fan') { fanX = 0.5 * w; fanY = hh * 1.06; fanR = Math.hypot(0.5 * w, fanY) + 0.04 * w; }
    var hidden = kind === 'fade' ? null : (corner ? 'circle(0px at ' + corner[0] + 'px ' + corner[1] + 'px)' : kind === 'heart' ? heartPath(ox, oy, 0.5) : kind === 'flower' ? flowerPath(ox, oy, 0.5, 0) : 'inset(0 0 100% 0)');
    if (hidden) { layers.forEach(function (e) { setClip(e, hidden); }); setClip(m.el, hidden); }
    var done = { slide: false };
    this.step = function (dt) {
      t += dt;
      var p, ease;
      if (kind === 'fade') {
        p = clamp(t / 250, 0, 1); m.el.style.opacity = String(p);
        if (p >= 1) return self.finish();
        return;
      }
      // old drift
      if (oldEl) {
        var q = ez(T.old.ease)(clamp(t / T.old.dur, 0, 1));
        if (corner) oldEl.style.transform = 'translate(' + (corner[2] * T.old.circle[0] * w * q).toFixed(2) + 'px,' + (corner[3] * T.old.circle[1] * hh * q).toFixed(2) + 'px)';
        else if (kind === 'heart' || kind === 'flower' || kind === 'bojagi') oldEl.style.transform = 'scale(' + (1 + (T.old.heart - 1) * ez([0.45, 0, 0.55, 1])(clamp(t / 1000, 0, 1))).toFixed(4) + ')';
        else if (kind === 'saekdong') oldEl.style.transform = 'translateY(' + (T.old.wave * hh * q).toFixed(2) + 'px)';
        else if (kind === 'fan') oldEl.style.transform = 'translateX(' + (0.03 * w * q).toFixed(2) + 'px)';
        else oldEl.style.transform = 'translateY(' + ((kind === 'wave-up' ? -1 : 1) * T.old.wave * hh * q).toFixed(2) + 'px)';
      }
      if (corner) {
        ease = ez(T.circle.ease);
        var re = lerp(r0, r1, ease(clamp(t / T.circle.echo, 0, 1)));
        setClip(layers[0], 'circle(' + re.toFixed(1) + 'px at ' + corner[0].toFixed(1) + 'px ' + corner[1].toFixed(1) + 'px)');
        var ps = clamp((t - T.circle.slideDelay) / T.circle.slide, 0, 1);
        var rs = t < T.circle.slideDelay ? 0 : lerp(r0, r1, ease(ps));
        setClip(m.el, 'circle(' + rs.toFixed(1) + 'px at ' + corner[0].toFixed(1) + 'px ' + corner[1].toFixed(1) + 'px)');
        if (ps >= 1 && t >= T.circle.echo) return self.finish();
      } else if (kind === 'flower') {
        ease = ez(T.flower.ease);
        var allF = layers.concat([m.el]), finF = true;
        allF.forEach(function (el, i) {
          if (el.__done) return;
          var u = clamp((t - i * T.flower.stagger) / T.flower.dur, 0, 1), e = ease(u);
          var r = lerp(T.flower.r0 * w, cover * 1.02, e);
          if (u >= 1) { el.__done = true; el.style.clipPath = 'none'; if (el !== m.el) el.style.visibility = 'hidden'; }
          else { finF = false; setClip(el, flowerPath(ox, oy, r, -Math.PI / 2 + T.flower.spin * backOut(u, 1.6) + i * 0.21)); }
        });
        if (finF) return self.finish();
      } else if (kind === 'bojagi') {
        ease = ez(T.bojagi.ease);
        var B = T.bojagi, endB = true;
        var grow = function (r, lag) {
          var u = clamp((t - r.delay - lag) / B.piece, 0, 1);
          if (u < 1) endB = false;
          if (u <= 0) return null;
          var e = backOut(ease(u) * 0.35 + u * 0.65, 1.25), cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, hw = (r[2] - r[0]) / 2 + 0.8, hh2 = (r[3] - r[1]) / 2 + 0.8;
          return [cx - hw * e, cy - hh2 * e, cx + hw * e, cy + hh2 * e];
        };
        layers.forEach(function (el, li) {
          var list = [];
          pieces.forEach(function (r) { if (r.c === li) { var g = grow(r, 0); if (g) list.push(g); } });
          setClip(el, rectsPath(list));
        });
        var mine = [];
        pieces.forEach(function (r) { var g = grow(r, B.lag); if (g) mine.push(g); });
        setClip(m.el, rectsPath(mine));
        if (endB) return self.finish();
      } else if (kind === 'saekdong') {
        ease = ez(T.saek.ease);
        var Sd = T.saek, endS = true, nL = layers.length;
        var stripClip = function (lag) {
          var list = [];
          strips.forEach(function (sp, i) {
            var u = clamp((t - i * Sd.strip - 26 * Math.sin(i * 1.7) - 26 - lag) / Sd.travel, 0, 1);
            if (u < 1) endS = false;
            if (u > 0) list.push([sp[0], -2, sp[1], -2 + (hh + 4) * ease(u)]);
          });
          return rectsPath(list);
        };
        layers.forEach(function (el, li) { setClip(el, stripClip(li * Sd.layer)); });
        setClip(m.el, stripClip(nL * Sd.layer + Sd.lag));
        if (endS) return self.finish();
      } else if (kind === 'roof') {
        var Rf = T.roof, u3 = clamp(t / Rf.dur, 0, 1), e3 = ez(Rf.ease)(u3);
        var Ar = Rf.amp * hh * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, e3 * 1.08)) + 0.12 * Math.sin(Math.PI * 3 * u3) * (1 - u3));
        var start3 = hh + Ar + Rf.off1 * hh + 4, base3 = start3 - (start3 + Rf.over * hh) * e3;
        setClip(layers[0], roofPath(base3 - Rf.off1 * hh, Ar, w, hh, Rf.pow));
        setClip(layers[1], roofPath(base3 - Rf.off2 * hh, Ar, w, hh, Rf.pow));
        setClip(m.el, roofPath(base3, Ar, w, hh, Rf.pow));
        if (u3 >= 1) return self.finish();
      } else if (kind === 'fan') {
        ease = ez(T.fan.ease);
        var Fn = T.fan, a0 = Math.PI + 0.22, a1 = -0.22, finFan = true;
        var all3 = layers.concat([m.el]);
        all3.forEach(function (el, i) {
          var lead = (all3.length - 1 - i) * Fn.lead;
          var u = clamp((t + lead - Fn.lead * (all3.length - 1)) / Fn.dur, 0, 1);
          if (u < 1) finFan = false;
          setClip(el, u <= 0 ? 'inset(0 0 100% 0)' : fanPath(fanX, fanY, fanR, a0, lerp(a0, a1 - 0.18, Math.min(1.08, backOut(ease(u) * 0.5 + u * 0.5, 1.1))), Fn.pleats));
        });
        if (finFan) return self.finish();
      } else if (kind === 'heart') {
        ease = ez(T.heart.ease);
        var all = layers.concat([m.el]), fin = true;
        all.forEach(function (el, i) {
          if (el.__done) return;
          var u = clamp((t - i * T.heart.stagger) / T.heart.dur, 0, 1);
          var r = lerp(T.heart.r0 * w, T.heart.r1 * w, ease(u));
          if (r >= cover || u >= 1) { el.__done = true; el.style.clipPath = 'none'; if (el !== m.el) el.style.visibility = 'hidden'; }
          else { fin = false; setClip(el, heartPath(ox, oy, r)); }
        });
        if (fin) return self.finish();
      } else {
        var up = kind === 'wave-up', u2 = clamp(t / T.wave.dur, 0, 1), e2 = ez(T.wave.ease)(u2);
        var travel = hh * (1 + T.wave.over), base = up ? hh - travel * e2 : travel * e2;
        var A = T.wave.amp * hh * Math.sin(Math.PI * e2), c = (up ? 0.1 : 0.4) + 0.75 * u2, s = up ? -1 : 1;
        setClip(layers[0], wavePath(base + s * T.wave.off1 * hh, A, c, up, w, hh, T.wave.lam));
        setClip(layers[1], wavePath(base + s * T.wave.off2 * hh, A, c, up, w, hh, T.wave.lam));
        setClip(m.el, wavePath(base, A, c, up, w, hh, T.wave.lam));
        if (u2 >= 1) return self.finish();
      }
    };
    this.finish = function () { if (S.tr === self) S.tr = null; self.end(); };
    this.end = function () {
      if (done.slide) return; done.slide = true;
      layers.forEach(removeEl);
      clearLayer(m.el);
      if (oldEl) removeEl(oldEl);
      markCovered(m);
    };
  }
  function origin(old, w, hh) {
    if (old && old.el) {
      var o = old.el.querySelector('[data-wipe-origin]');
      if (o) {
        var a = o.getBoundingClientRect(), b = S.stage.getBoundingClientRect();
        if (a.width || a.height) return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top];
      }
    }
    var d = S.cur && S.cur.def && S.cur.def.origin;
    if (d && d.length === 2) return [d[0] * w, d[1] * hh];
    return [0.5 * w, 0.444 * hh];
  }

  /* back: the previous story drops from the top as a card, the current one shrinks, sinks and fades */
  function Card(old, m, from) {    // from: {y (px), r (px), t0} for swipe commits; dir: -1 = comes from top, 1 = from bottom
    var w = W(), hh = H(), t = 0, self = this, R = T.cardR * w, ended = false;
    var dirSign = from && from.dir ? from.dir : -1;  // -1 from top (back), 1 from bottom (swipe next)
    var swipe = !!(from && from.swipe);
    var dur = swipe ? T.swipe.commit : T.back.dur;
    var y0 = from ? from.y : dirSign * hh, rr0 = from ? from.r : R;
    var oldEl = old ? old.el : null, red = reduced();
    var ol0 = from && from.old ? from.old : { s: 1, y: 0, o: 1, r: 0 };
    var dim0 = from && from.dim != null ? from.dim : 0;
    if (oldEl) { oldEl.style.zIndex = '1'; oldEl.style.transformOrigin = '50% 50%'; }
    m.el.style.zIndex = '6';
    if (!m.el.parentNode) insertUnderChrome(m.el);
    if (red) { m.el.style.transform = ''; m.el.style.opacity = '0'; m.el.style.borderRadius = ''; }
    else { m.el.style.transform = 'translateY(' + y0 + 'px)'; m.el.style.borderRadius = rr0 + 'px'; }
    this.step = function (dt) {
      t += dt;
      if (red) {
        var pf = clamp(t / 250, 0, 1); m.el.style.opacity = String(pf);
        if (pf >= 1) self.finish(); return;
      }
      var u = clamp(t / dur, 0, 1), p = swipe ? expoOut(u) : ez(T.back.ease)(u);
      var po = swipe ? p : ez(T.back.fadeEase)(clamp((t + 60) / (T.back.dur + 20), 0, 1));
      m.el.style.transform = 'translateY(' + lerp(y0, 0, p).toFixed(2) + 'px)';
      m.el.style.borderRadius = lerp(rr0, 0, p).toFixed(2) + 'px';
      if (oldEl) {
        var s = lerp(ol0.s, T.back.scale, p), y = lerp(ol0.y, -dirSign * T.back.dy * hh, p);
        oldEl.style.transform = 'translateY(' + y.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
        oldEl.style.opacity = lerp(ol0.o, 0, po).toFixed(3);
        oldEl.style.borderRadius = lerp(ol0.r, R, p).toFixed(2) + 'px';
      }
      S.dim.style.opacity = dim0 ? lerp(dim0, 0, p).toFixed(3) : '';
      if (u >= 1) self.finish();
    };
    this.finish = function () { if (S.tr === self) S.tr = null; self.end(); };
    this.end = function () {
      if (ended) return; ended = true;
      clearLayer(m.el);
      if (oldEl) removeEl(oldEl);
      S.dim.style.opacity = '';
      markCovered(m);
    };
  }

  /* 'hold': no wipe, the new story draws the same scene and swaps its content; the old one waits underneath */
  function Hold(old, m) {
    var t = 0, self = this, ended = false, oldEl = old ? old.el : null;
    if (oldEl) oldEl.style.zIndex = '1';
    m.el.style.zIndex = '3'; m.el.classList.add('is-hold');
    insertUnderChrome(m.el);
    markCovered(m);
    this.step = function (dt) { t += dt; if (t >= T.holdSwap) self.finish(); };
    this.finish = function () { if (S.tr === self) S.tr = null; self.end(); };
    this.end = function () { if (ended) return; ended = true; clearLayer(m.el); if (oldEl) removeEl(oldEl); };
  }

  /* brand splash over story 0: near-black base, mark + wordmark + caption, then a 3-layer heart iris */
  function Splash(m, old) {          // old: when coming back from story 1 the whole splash drops in as a card
    var w = W(), hh = H(), t = 0, self = this, ended = false, red = reduced();
    var oldEl = old ? old.el : null, R0 = T.cardR * w, dropped = !oldEl;
    var base = h('div', 'lcs-sbase'), e1 = echo(m.def.band || '#5C0A22'), e2 = echo(m.def.band2 || '#FFF3E4');
    var cx = T.splash.cx * w, cy = T.splash.cy * hh, R = flowerCover(cx, cy, w, hh), r0 = T.splash.r0 * w;
    var word = 'love cupido'.split('').map(function (ch, i) {
      return ch === ' ' ? '<span class="lcs-sting__sp"> </span>' : '<span class="lcs-sting__l" style="--i:' + i + '"><i>' + ch + '</i></span>';
    }).join('');
    var sting = h('div', 'lcs-sting' + (red ? ' is-reduced' : ''),
      '<div class="lcs-sting__in"><div class="lcs-sting__mark"><div class="lcs-sting__beat">' + SPLASH_MARK + '</div></div>' +
      '<div class="lcs-sting__txt"><div class="lcs-sting__word" aria-hidden="true">' + word + '</div><div class="lcs-sting__cap">선물합니다</div></div></div>');
    sting.setAttribute('aria-hidden', 'true');
    S.stage.insertBefore(base, S.stage.firstChild);
    [e1, e2].forEach(function (e) { insertUnderChrome(e); e.style.clipPath = flowerPath(cx, cy, 0.5, 0); });
    m.el.style.zIndex = '3'; m.el.style.clipPath = flowerPath(cx, cy, 0.5, 0);
    insertUnderChrome(m.el);
    S.stage.insertBefore(sting, S.dim);
    S.brand.classList.remove('is-beat'); void S.brand.offsetWidth; S.brand.classList.add('is-beat');
    S.sting = sting;
    if (red) { e1.style.display = e2.style.display = 'none'; }
    var group = [base, e1, e2, m.el, sting];
    if (oldEl) {
      oldEl.style.zIndex = '1'; oldEl.style.transformOrigin = '50% 50%';
      S.stage.insertBefore(oldEl, base);            // the old story sinks under the dropping splash
      base.style.zIndex = '1';
      group.forEach(function (el) { el.style.transform = 'translateY(' + (-hh) + 'px)'; });
      base.style.borderRadius = R0 + 'px';
    }
    function drop() {
      var u = clamp(t / T.back.dur, 0, 1), p = ez(T.back.ease)(u), po = ez(T.back.fadeEase)(clamp((t + 60) / (T.back.dur + 20), 0, 1));
      var y = lerp(-hh, 0, p).toFixed(2) + 'px';
      group.forEach(function (el) { el.style.transform = u >= 1 ? '' : 'translateY(' + y + ')'; });
      base.style.borderRadius = u >= 1 ? '' : lerp(R0, 0, p).toFixed(2) + 'px';
      oldEl.style.transform = 'translateY(' + lerp(0, T.back.dy * hh, p).toFixed(2) + 'px) scale(' + lerp(1, T.back.scale, p).toFixed(4) + ')';
      oldEl.style.opacity = lerp(1, 0, po).toFixed(3);
      oldEl.style.borderRadius = lerp(0, R0, p).toFixed(2) + 'px';
      if (u >= 1) { removeEl(oldEl); dropped = true; }
    }
    this.step = function (dt) {
      t += dt;
      if (!dropped) drop();
      if (red) {
        if (t > 650) m.el.style.clipPath = 'none';
        var f = clamp((t - 650) / 300, 0, 1); sting.style.opacity = String(1 - f); base.style.opacity = String(1 - f);
        if (f >= 1) self.finish(); return;
      }
      var ease = ez(T.splash.ease), all = [e1, e2, m.el], fin = true;
      all.forEach(function (el, i) {
        if (el.__done) return;
        var u = clamp((t - T.splash.iris[i]) / T.splash.dur, 0, 1), r = t < 180 ? 0.5 : lerp(r0, R, ease(u));   // escondido até o selo cobrir
        if (u >= 1) { el.__done = true; el.style.clipPath = 'none'; if (el !== m.el) el.style.visibility = 'hidden'; }
        else { fin = false; el.style.clipPath = flowerPath(cx, cy, r, -Math.PI / 2 + 0.7 * ease(u) + i * 0.2); }
      });
      if (fin && t >= T.splash.end) self.finish();
    };
    this.finish = function () { if (S.tr === self) S.tr = null; self.end(); };
    this.end = function () {
      if (ended) return; ended = true;
      [base, e1, e2, sting].forEach(removeEl);
      if (oldEl) removeEl(oldEl);
      if (S.sting === sting) S.sting = null;
      clearLayer(m.el);
      markCovered(m);
    };
    this.isSplash = true;
  }

  /* ------------------------------------------------------------------ navigation */
  function go(k, o) {
    o = o || {};
    if (!S.open || k < 0 || k >= N || S.closing) return;
    var old = S.cur, via = o.via || 'wipe';
    /* navegar retoma: com a pausa ligada a transição (S.tr) e o relógio da tela nova ficavam parados, a tela nova
       nascia recortada (invisível) por baixo da antiga e o toque parecia não fazer nada */
    if (S.userPaused) setUserPause(false);
    if (S.tr && S.tr.isSplash && via !== 'splash') { finishTr(); }
    finishTr();
    if (S.drag) cancelDragNow();
    var m = new Mount(k, { dir: o.dir || 0, from: old ? old.id : null, splash: via === 'splash' });
    if (o.el) { removeEl(m.el); m.el = o.el; m.ctx.el = o.el; m.el.classList.remove('is-frozen'); m.el.removeAttribute('aria-hidden'); m.el.inert = false; }
    if (old) leaveMount(old);
    S.cur = m; S.idx = k;
    applyChrome(m);
    if (via === 'wipe' && m.def.transition === 'hold' && o.dir === 1 && old && old.k === k - 1) via = 'hold';
    if (via === 'wipe' && !old) via = 'instant';
    if (via === 'instant') {
      insertUnderChrome(m.el); m.el.style.zIndex = '3';
      if (old) removeEl(old.el);
      markCovered(m);
    } else if (via === 'splash') {
      var keep = o.dir === -1 && old ? old : null;
      if (old && !keep) removeEl(old.el);
      S.stage.querySelectorAll('.st').forEach(function (e) { if (e !== m.el && (!keep || e !== keep.el)) removeEl(e); });
      S.tr = new Splash(m, keep);
      if (keep) sfx('whoosh');
    } else if (via === 'hold') {
      S.tr = new Hold(old, m);
    } else if (via === 'back') {
      S.tr = new Card(old, m, null);
      sfx('whoosh');
    } else if (via === 'swipe') {
      S.tr = new Card(old, m, o.from);
    } else {
      S.tr = new Wipe(old, m, m.def.wipe);
      sfx('whoosh');
    }
    startMount(m);
    S.root.setAttribute('aria-label', '연말결산 · ' + m.def.title);
    if (!ready(m.id) && !DEFS[m.id]) {
      var mk = m;
      whenReady(m.id, function () { if (S.cur === mk && mk.alive && mk.ph && DEFS[mk.id]) go(mk.k, { via: 'instant', dir: mk.opt.dir }); });
    }
  }
  function next(o) {
    var m = S.cur; if (!m) return;
    if (m.k >= N - 1) return;
    go(m.k + 1, { dir: 1, via: 'wipe', auto: o && o.auto });
  }
  function prev() {
    var m = S.cur; if (!m) return;
    if (m.k <= 0) return;
    go(m.k - 1, { dir: -1, via: m.k === 1 ? 'splash' : 'back' });   // voltar para a abertura repete o splash
  }
  function restart() { setUserPause(false); go(0, { via: 'splash', dir: 0 }); }
  function skipSplash() {
    if (!S.tr || !S.tr.isSplash) return;
    finishTr();
    go(0, { via: 'instant', dir: 0 });
  }

  /* ------------------------------------------------------------------ gestures */
  var INTERACTIVE = 'button, a[href], input, textarea, select, label, summary, [contenteditable=""], [contenteditable="true"], [role="button"], [role="slider"], [data-nonav]';
  function onDown(e) {
    if (!S.open || S.closing || S.gest) return;
    if (e.button != null && e.button > 0) return;
    audioGesture();
    var tgt = e.target;
    if (tgt.closest && (tgt.closest('.lcs-chrome .lcs-btn') || tgt.closest(INTERACTIVE))) return;
    var rect = S.stage.getBoundingClientRect();
    var g = S.gest = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), rect: rect, mode: 'press', alive: true, pts: [[e.clientX, e.clientY, performance.now()]],
      scroll: !!(S.cur && S.cur.el.hasAttribute('data-scroll')) };
    try { S.stage.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
    g.timer = setTimeout(function () {
      if (S.gest === g && g.mode === 'press') { g.mode = 'hold'; setHolding(true); }
    }, T.holdAt);
  }
  function onMove(e) {
    var g = S.gest; if (!g || g.id !== e.pointerId) return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0, now = performance.now();
    g.pts.push([e.clientX, e.clientY, now]); if (g.pts.length > 8) g.pts.shift();
    if (g.mode === 'press' || g.mode === 'hold') {
      if (Math.abs(dy) > T.moveSlop && Math.abs(dy) > Math.abs(dx) && !g.scroll) {
        clearTimeout(g.timer);
        if (g.mode === 'hold') setHolding(false);
        g.mode = 'drag'; startDrag(dy > 0 ? -1 : 1, g);
      } else if (Math.abs(dx) > T.moveSlop && Math.abs(dx) >= Math.abs(dy)) {
        clearTimeout(g.timer);
        if (g.mode === 'hold') setHolding(false);
        g.mode = 'none';
      } else if (g.scroll && Math.abs(dy) > T.moveSlop) { clearTimeout(g.timer); if (g.mode === 'hold') setHolding(false); g.mode = 'none'; }
    }
    if (g.mode === 'drag' && S.drag) moveDrag(dy);
  }
  function onUp(e) {
    var g = S.gest; if (!g || (e.pointerId != null && g.id !== e.pointerId)) return;
    g.alive = false; S.gest = null; clearTimeout(g.timer);
    try { S.stage.releasePointerCapture(g.id); } catch (er) { /* nada */ }
    var dt = performance.now() - g.t0;
    if (g.mode === 'hold') { setHolding(false); return; }
    if (g.mode === 'drag') { endDrag(g); return; }
    if (g.mode !== 'press' || dt > T.tapMax) return;
    if (S.tr && S.tr.isSplash) { skipSplash(); return; }
    var fx = (g.x0 - g.rect.left) / g.rect.width;
    tap(fx < 0.3 ? -1 : 1);
  }
  function onCancel(e) {
    var g = S.gest; if (!g || g.id !== e.pointerId) return;
    g.alive = false; S.gest = null; clearTimeout(g.timer);
    if (g.mode === 'hold') setHolding(false);
    if (g.mode === 'drag' && S.drag) cancelDrag();
  }
  function tap(side) {
    var m = S.cur; if (!m) return;
    var d = m.def;
    if (d.controls === 'skip') return;                       // seções interativas: só os próprios botões, >> ou →
    if (!m.auto && !d.bgTap) return;                        // ex.: resumo final
    if (side < 0) { if (m.k > 0) prev(); return; }
    next();
  }

  /* live drag: the neighbour story follows the finger as a rounded card, the current one dims */
  function startDrag(dir, g) {               // dir 1 = next (finger up), -1 = previous (finger down)
    finishTr();
    var m = S.cur; if (!m) return;
    var target = m.k + dir;
    var dismiss = dir < 0 && m.k === 0;
    if (!dismiss && (target < 0 || target >= N)) { g.mode = 'none'; return; }
    var dg = S.drag = { dir: dir, dist: 0, dismiss: dismiss, target: target, el: null };
    if (!dismiss) {
      var def = getDef(target), el = renderSection(target, def, data(), { splash: false });
      el.classList.add('is-in', 'is-frozen', 'is-swipe'); el.setAttribute('aria-hidden', 'true'); el.inert = true;
      el.style.zIndex = '6'; el.style.transform = 'translateY(' + (dir * H()) + 'px)'; el.style.borderRadius = (T.cardR * W()) + 'px';
      insertUnderChrome(el);
      dg.el = el;
      if (!ready(ORDER[target])) loadStory(ORDER[target]);
    }
    S.chrome.classList.add('is-drag');
  }
  function moveDrag(dy) {
    var dg = S.drag, hh = H(), w = W(); if (!dg) return;
    var dist = Math.max(0, -dg.dir * dy);
    dg.dist = dist;
    var f = dist / hh;
    S.chrome.style.opacity = clamp(1 - T.swipe.chrome * f, 0, 1).toFixed(3);
    if (dg.dismiss) {
      var s = 1 - 0.06 * clamp(f / 0.3, 0, 1);
      S.cur.el.style.transformOrigin = '50% 50%';
      S.cur.el.style.transform = 'translateY(' + (dist * 0.35).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
      S.cur.el.style.borderRadius = (T.cardR * w * clamp(f / 0.3, 0, 1)).toFixed(1) + 'px';
      S.dim.style.opacity = (0.5 * clamp(f / 0.3, 0, 1)).toFixed(3);
      S.cur.el.style.zIndex = '5';
      return;
    }
    S.dim.style.opacity = clamp(T.swipe.dim * f, 0, 0.9).toFixed(3);
    dg.el.style.transform = 'translateY(' + (dg.dir * (hh - dist)).toFixed(1) + 'px)';
    dg.el.style.borderRadius = Math.max(0, T.cardR * w - T.swipe.rDrop * w * dist).toFixed(1) + 'px';
  }
  function velocity(g) {
    var p = g.pts, a = p[0], b = p[p.length - 1];
    for (var i = p.length - 1; i >= 0; i--) { if (b[2] - p[i][2] > 90) break; a = p[i]; }
    var dt = b[2] - a[2]; return dt > 0 ? (b[1] - a[1]) / dt : 0;
  }
  function endDrag(g) {
    var dg = S.drag; if (!dg) return;
    var hh = H(), v = velocity(g) * -dg.dir;     // >0 = moving in the drag direction
    if (dg.dismiss) {
      if (dg.dist > T.dismissFrac * hh || (v > T.swipeVel && dg.dist > 24)) { S.drag = null; S.chrome.classList.remove('is-drag'); S.chrome.style.opacity = ''; close(); return; }
      return cancelDrag();
    }
    var commit = dg.dist > T.swipeFrac * hh || (v > T.swipeVel && dg.dist > 24);
    if (DBG.log) DBG.log.push({ dist: Math.round(dg.dist), v: +v.toFixed(3), commit: commit, n: g.pts.length });
    if (!commit) return cancelDrag();
    var el = dg.el, y = dg.dir * (hh - dg.dist), r = parseFloat(el.style.borderRadius) || 0, dim = parseFloat(S.dim.style.opacity) || 0;
    S.drag = null;
    S.chrome.classList.remove('is-drag'); S.chrome.style.opacity = '';
    el.classList.remove('is-swipe');
    go(dg.target, { dir: dg.dir, via: dg.dir > 0 ? 'swipe' : 'swipe', el: el, from: { y: y, r: r, dir: dg.dir, swipe: true, dim: dim } });
  }
  function cancelDrag() {
    var dg = S.drag; if (!dg) return;
    S.drag = null;
    S.chrome.classList.remove('is-drag'); S.chrome.style.opacity = '';
    var hh = H(), w = W(), t = 0, el = dg.el, cur = S.cur, d0 = parseFloat(S.dim.style.opacity) || 0, dist0 = dg.dist;
    var tr = {
      step: function (dt) {
        t += dt; var p = expoOut(clamp(t / T.swipe.cancel, 0, 1)), dist = dist0 * (1 - p);
        S.dim.style.opacity = (d0 * (1 - p)).toFixed(3);
        if (dg.dismiss) {
          var f = dist / hh, s = 1 - 0.06 * clamp(f / 0.3, 0, 1);
          cur.el.style.transform = 'translateY(' + (dist * 0.35).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
          cur.el.style.borderRadius = (T.cardR * w * clamp(f / 0.3, 0, 1)).toFixed(1) + 'px';
        } else {
          el.style.transform = 'translateY(' + (dg.dir * (hh - dist)).toFixed(1) + 'px)';
        }
        if (p >= 1) tr.finish();
      },
      finish: function () { if (S.tr === tr) S.tr = null; tr.end(); },
      end: function () { if (el) removeEl(el); S.dim.style.opacity = ''; if (dg.dismiss && cur) { cur.el.style.transform = ''; cur.el.style.borderRadius = ''; cur.el.style.zIndex = '3'; } }
    };
    S.tr = tr;
  }
  function cancelDragNow() { var dg = S.drag; if (!dg) return; S.drag = null; if (dg.el) removeEl(dg.el); S.dim.style.opacity = ''; S.chrome.classList.remove('is-drag'); S.chrome.style.opacity = ''; if (S.cur) { S.cur.el.style.transform = ''; S.cur.el.style.borderRadius = ''; } }

  /* ------------------------------------------------------------------ keyboard + focus */
  function onKey(e) {
    if (!S.open || S.closing) return;
    var tg = e.target, typing = tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') { trap(e); return; }
    if (typing || S.drag) return;
    audioGesture(); musicGesture();
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === ' ' || e.key === 'Spacebar') {
      if (tg && tg.closest && tg.closest('button, a[href], [role="button"]')) return;
      e.preventDefault();
      if (S.cur && S.cur.auto) setUserPause(!S.userPaused);
    }
  }
  function trap(e) {
    var f = [].slice.call(S.root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function (x) { return !x.hidden && !x.disabled && x.offsetParent !== null && !x.closest('[inert], [aria-hidden="true"]'); });
    if (!f.length) { e.preventDefault(); S.root.focus(); return; }
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
  }

  /* ------------------------------------------------------------------ open / close */
  function curtain() {
    if (!S.curtain) { S.curtain = h('div', 'lcs-curtain'); document.body.appendChild(S.curtain); }
    return S.curtain;
  }
  /* while open, the host page behind is inert (no focus, no screen-reader reading under the dialog); only the
     elements the player made inert are restored, before focus goes back to the opener */
  function setPageInert(on) {
    if (on) {
      S.inerted = [].slice.call(document.body.children).filter(function (e) {
        return e !== S.root && e !== S.curtain && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName) && !e.inert;
      });
      S.inerted.forEach(function (e) { e.inert = true; });
    } else {
      (S.inerted || []).forEach(function (e) { e.inert = false; });
      S.inerted = null;
    }
  }
  function fade(el, to, ms, cb) {
    el.style.transition = 'opacity ' + ms + 'ms cubic-bezier(.45,0,.55,1)';
    void el.offsetWidth; el.style.opacity = String(to);
    setTimeout(function () { if (cb) cb(); }, ms + 20);
  }
  function open(o) {
    o = o || {};
    if (S.closing) { S.reopen = o; return; }          // aberto durante a cortina de fechar: abre logo depois dela
    if (S.open || S.opening) return;
    S.opening = true; S.abortOpen = false;
    S.opts = o;
    /* Esc (ou LCStories.close()) durante a cortina de abrir cancela a abertura; sem isto o Esc ia para a página de
       baixo (fechava a folha aberta) e os stories abriam assim mesmo */
    S.openEsc = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); S.abortOpen = true; } };
    document.addEventListener('keydown', S.openEsc, true);
    var from = o.from || null;
    var start = clamp(o.start | 0, 0, N - 1);
    var splash = o.splash !== false && start === 0;
    S.opener = from || document.activeElement;
    loadAll(start, o.load);
    var cu = curtain(), red = reduced(), instant = !!o.instant;
    if (from && from.animate && !red) { try { from.animate([{ transform: 'scale(1)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); } catch (e) { /* nada */ } }
    var mount = function () {
      whenReady(ORDER[start], function () {
        S.opening = false;
        document.removeEventListener('keydown', S.openEsc, true);
        if (S.abortOpen) {
          S.abortOpen = false;
          fade(cu, 0, red ? 120 : T.close.curtainOut, function () { cu.classList.remove('is-on'); });
          return;
        }
        doOpen(start, splash);
        if (instant) { cu.style.transition = 'none'; cu.style.opacity = '0'; cu.classList.remove('is-on'); }
        else fade(cu, 0, T.open.curtainOut, function () { cu.classList.remove('is-on'); });
      }, 900);
    };
    cu.classList.add('is-on');
    if (instant) { cu.style.transition = 'none'; cu.style.opacity = '1'; mount(); }
    else fade(cu, 1, red ? 120 : T.open.curtainIn, function () { setTimeout(mount, T.open.black); });
  }
  function doOpen(start, splash) {
    if (!S.root) build();
    S.saved = { html: DOC.style.backgroundColor, body: document.body.style.backgroundColor, scroll: window.scrollY };
    S.scrollY = window.scrollY;
    DOC.classList.add('lcs-lock');
    if (!S.root.parentNode) document.body.appendChild(S.root);
    S.root.hidden = false;
    S.open = true; S.closing = false; S.userPaused = false; S.hidden = !!document.hidden; S.holding = false;
    setUserPause(false); syncPauseClass();
    S.root.classList.remove('is-holding');
    /* one source of music: the host page's MusicBox. If it is already playing, the stories adopt it (sound on);
       otherwise the stories start it unless the visitor muted them last time. close() puts it back (teardown). */
    var mb = window.MusicBox && S.opts.music !== false ? window.MusicBox : null;
    S.musicWas = !!(mb && mb.playing);
    if (S.musicWas) S.muted = false;
    S.btn.sound.classList.toggle('is-muted', S.muted);
    S.btn.sound.setAttribute('aria-label', S.muted ? '소리 켜기' : '소리 끄기');
    /* opened without any user gesture (e.g. #retrospectiva on load): the browser would keep the AudioContext
       suspended and the page would show the song as playing in silence, so the music waits for the first tap/key */
    var act = navigator.userActivation;
    S.musicPending = !!(mb && !S.muted && !mb.playing && act && !act.hasBeenActive);
    if (mb && !S.muted && !S.musicPending) { try { if (!mb.playing) mb.play(); } catch (e) { /* sem áudio */ } }
    /* a música fica mais baixa que os efeitos enquanto a retrospectiva está aberta (volta ao normal no close) */
    /* a música vira um fundo (~33 %, -9.6 dB) para os efeitos ficarem 6-9 dB acima dela; volta no close */
    if (mb) { try { mb.setLevel(0.33, 400); } catch (e) { /* sem áudio */ } }
    var ua = navigator.userActivation;
    if (!ua || ua.isActive) audioGesture();       // aberto por um clique: já prepara os efeitos
    setPageInert(true);
    S.keyHandler = onKey; document.addEventListener('keydown', S.keyHandler, true);
    S.visHandler = function () { S.hidden = document.hidden; if (S.hidden) stopSfx(60); syncPauseClass(); }; document.addEventListener('visibilitychange', S.visHandler);
    S.last = performance.now();
    cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(tick);
    go(start, { via: splash ? 'splash' : 'instant', dir: 0 });
    try { S.root.focus({ preventScroll: true }); } catch (e) { S.root.focus(); }
  }
  function close() {
    if (S.opening) { S.abortOpen = true; return; }
    if (!S.open || S.closing) return;
    S.closing = true;
    var cu = curtain(), red = reduced();
    cu.classList.add('is-on');
    fade(cu, 1, red ? 120 : T.close.curtainIn, function () {
      teardown();
      var again = S.reopen; S.reopen = null;
      if (again) { open(Object.assign({}, again, { instant: true })); return; }   // a cortina já está fechada
      setTimeout(function () { fade(cu, 0, red ? 120 : T.close.curtainOut, function () { cu.classList.remove('is-on'); }); }, T.close.black);
    });
  }
  function teardown() {
    finishTr();
    if (S.drag) cancelDragNow();
    if (S.gest) { clearTimeout(S.gest.timer); S.gest = null; }
    if (S.cur) leaveMount(S.cur);
    S.cur = null; S.idx = -1;
    cancelAnimationFrame(S.raf);
    document.removeEventListener('keydown', S.keyHandler, true);
    document.removeEventListener('visibilitychange', S.visHandler);
    if (S.root) { S.root.querySelectorAll('.st, .lcs-echo, .lcs-sbase, .lcs-sting').forEach(removeEl); removeEl(S.root); }
    S.open = false; S.closing = false; S.holding = false; S.userPaused = false;
    DOC.classList.remove('lcs-lock');
    setPageInert(false);
    /* the page's music was playing before the stories opened: it keeps playing after them, even if the visitor
       muted the stories (that button is the stories' sound). Music the stories started keeps going while their
       sound is on: it is the same song the page plays, and the page's own controls show it. */
    if (window.MusicBox && S.opts.music !== false && S.musicWas && !MusicBox.playing) { try { MusicBox.play(); } catch (e) { /* sem áudio */ } }
    S.musicWas = false; S.musicPending = false;
    stopSfx(200);
    if (window.MusicBox && S.opts.music !== false) { try { MusicBox.setLevel(1, 400); } catch (e) { /* sem áudio */ } }
    if (S.saved) { DOC.style.backgroundColor = S.saved.html; document.body.style.backgroundColor = S.saved.body; window.scrollTo(0, S.saved.scroll); }
    var op = S.opener; S.opener = null;
    if (op && op.focus && document.contains(op)) { try { op.focus({ preventScroll: true }); } catch (e) { /* nada */ } }
    if (typeof S.opts.onClose === 'function') { try { S.opts.onClose(); } catch (e) { /* nada */ } }
  }

  /* preload on idle after the host page loads */
  function idle(fn) { (window.requestIdleCallback || function (f) { return setTimeout(f, 1200); })(fn, { timeout: 4000 }); }
  if (!window.LCStoriesNoPreload) {
    if (document.readyState === 'complete') idle(function () { if (!S.open && !S.opening) loadAll(0); });
    else window.addEventListener('load', function () { idle(function () { if (!S.open && !S.opening) loadAll(0); }); });
  }

  window.LCStories = {
    __engine: true,
    define: define,
    open: open,
    close: close,
    next: function () { next(); },
    prev: function () { prev(); },
    goto: function (n, via) { if (S.open) go(clamp(n | 0, 0, N - 1), { via: via || 'instant', dir: 0 }); },
    restart: function () { if (S.open) restart(); },
    pause: function (v) { setUserPause(v !== false); },
    state: function () {
      var m = S.cur;
      return { open: S.open, idx: S.idx, id: m ? m.id : null, t: m ? Math.round(m.t) : 0, progress: m && m.auto ? m.pt / m.def.duration : (m ? 1 : 0),
        paused: paused(), holding: S.holding, transitioning: !!S.tr, splash: !!(S.tr && S.tr.isSplash), dragging: !!S.drag, placeholder: m ? m.ph : false };
    },
    order: ORDER.slice(),
    manifest: MAN,
    timing: T,
    load: loadAll,
    /* preload(id | index): fetch one story's files now (capture tools: wait for LCStories.loaded[id] === 'ok') */
    preload: function (x) { var id = typeof x === 'number' ? ORDER[x] : x; if (MAN[id]) loadStory(id); return id; },
    _clock: {
      freeze: function () { DBG.frozen = true; DBG.pending = 0; dbgCss(0); },
      step: function (ms) { DBG.pending += ms; dbgCss(ms); },
      log: function (on) { if (on) DBG.log = []; return DBG.log; },
      thaw: function () { DBG.frozen = false; if (document.getAnimations) document.getAnimations().forEach(function (a) { try { if (a.playState === 'paused') a.play(); } catch (e) { /* nada */ } }); }
    },
    _sfx: { render: sfxRender, names: function () { return Object.keys(BANK); }, ready: function () { return Object.keys(BUF).length; } },
    get loaded() { var o = {}; for (var k in LOAD) o[k] = LOAD[k]; return o; }
  };
})();
