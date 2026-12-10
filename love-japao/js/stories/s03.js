/* Love Cupido · stories · s03 「100組のふたりのなかで」 (edição japonesa: 100 flores de sakura sobre 瑠璃,
   a de vocês em 山吹; rótulos 「1か月後」…「今日」; final 「上位◯%」 em 山吹 sobre ondas 青海波)
   Original: "Entre 100 casais"
   Cem corações, um por casal que começou no mesmo dia que vocês. O tempo pula em seis saltos
   (1 mês ... hoje): a cada salto o rótulo e o contador viram como um letreiro e alguns corações
   se esvaziam (viram do avesso, não somem). Pausa curta, o contador sai e entra o TOP N% em lima;
   os corações que ficaram batem juntos até o fim.
   Tempo: CSS (textos, a partir de .is-in = t 0) + um relógio JS (ctx.frame) para o canvas.
   Segurar a tela congela a cena inteira (como na referência): o relógio para e o CSS pausa. */
(() => {
  'use strict';

  /* ---------------------------------------------------------------- texto desta tela */
  const COPY = {
    title: '100組のふたりのなかで',
    kickStart: 'はじまりの日',
    kickStep: 'それから',
    kickToday: 'そして',
    after: (label) => (/今日/.test(label) ? '今日' : label + '後'),
    unitStart: ['組のふたりが', '同じ日に', 'はじまった'],
    unitStep: ['組が', 'いまも', '手をつないで'],
    top: '上位',
    cap1: 'ひとつだけ金色の花が、ふたり。',
    cap2: '時が流れて、\n別々の道を選んだふたりもいる。',
    cap3All: 'いまはまだ、100組みんな一緒。\nふたりの花が、いちばん明るい。',
    cap3: (n) => `ここまで来られたのは、100組中${n}組。\nふたりは、そのなかにいる。`,
    sr: (n, names) => `同じ日にはじまった100組のふたりのうち、今日まで続いているのは${n}組。${names}は上位${n}%。`,
  };

  /* ---------------------------------------------------------------- relógio (ms, referência medida) */
  const BEATS = [998, 1482, 1956, 2438, 2946, 3388];   // os seis saltos
  const T_LOCK1 = 1206;        // contador "N casais ainda de mãos dadas" entra
  const T_CAP1 = 470, T_CAP1_OUT = 1000, T_CAP2 = 1051;
  const T_BOOM = 4180, T_FIN = 4201, T_RIPPLE = 4250, T_TOP = 4406, T_CAP3 = 4481, T_CHIME = 4577;
  const T_BEAT = 4740, BEAT_EVERY = 1250;

  /* ---------------------------------------------------------------- dados */
  const keep = (yy) => Math.max(6, Math.round(100 * Math.exp(-0.62 * Math.pow(yy, 0.75))));   // mesma curva de data.js
  function steps(d) {
    const src = (d && d.n && d.n.percentile && d.n.percentile.steps) || [{ label: '出会った日', left: 100 }, { label: '半年', left: 69 }, { label: '1年', left: 54 }, { label: '2年', left: 35 }, { label: '今日', left: 24 }];
    let st = src.map((s) => ({ label: String(s.label), left: Math.max(1, Math.min(100, Math.round(+s.left))) }));
    st[0] = { label: '出会った日', left: 100 };
    // only the milestones the couple has already lived (a couple that started 9 days ago never passed 半年 or 1年)
    const lived = d && d.n && typeof d.n.months === 'number' ? d.n.months : Infinity;
    const monthsOf = (label) => {
      if (label === '半年') return 6;
      const m = /^(\d+)\s*(か月|ヶ月|カ月|年)$/.exec(label);
      return m ? (+m[1]) * (m[2] === '年' ? 12 : 1) : 0;
    };
    st = st.filter((s, i) => i === 0 || monthsOf(s.label) <= lived);
    // a referência dá seis saltos: entra "1か月" (mesma curva) se a lista não tiver
    if (lived >= 1 && st.length < 7 && !st.some((s) => /^1(か|ヶ|カ)月$/.test(s.label))) {
      const nx = st[1] ? st[1].left : 100;
      st.splice(1, 0, { label: '1か月', left: Math.max(nx, Math.min(100, keep(1 / 12))) });
    }
    st = st.slice(0, BEATS.length + 1);
    for (let i = 1; i < st.length; i++) st[i].left = Math.min(st[i].left, st[i - 1].left);   // nunca sobe
    return st;
  }

  /* 桜: five petals (the kit's petal) around (50, 43) in the old heart's 100 x 86 box, radius ~41 */
  const PETAL = 'M10 23.5C3.2 19 .2 11.6 3.1 5.2 4.6 1.8 8 1.2 10 4.3 12 1.2 15.4 1.8 16.9 5.2 19.8 11.6 16.8 19 10 23.5Z';
  const PT = (i) => `translate(50 44.5) rotate(${i * 72}) scale(1.62 1.7) translate(-10 -23.5)`;
  const FLOWER_SVG = [0, 1, 2, 3, 4].map((i) => `<path d="${PETAL}" transform="${PT(i)}"/>`).join('');
  function flowerPath() {
    const P = new Path2D(), one = new Path2D(PETAL);
    for (let i = 0; i < 5; i++) {
      const m = new DOMMatrix().translate(50, 44.5).rotate(i * 72).scale(1.62, 1.7).translate(-10, -23.5);
      if (P.addPath) P.addPath(one, m);
    }
    return P;
  }
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* item de um letreiro (flip box): in/out em ms */
  const fi = (txt, i, inT, outT) => {
    const v = [];
    if (inT != null) v.push(`--in:${inT}ms`);
    if (outT != null) v.push(`--out:${outT}ms`);
    return `<span class="s3-fi${i === 0 ? ' is-first' : ''}"${inT != null ? ' data-in' : ''}${outT != null ? ' data-out' : ''}${v.length ? ` style="${v.join(';')}"` : ''}>${esc(txt)}</span>`;
  };

  function gridSVG() {
    // quadro t = 0 (cartão de prévia no arrasto, antes do canvas desenhar): 100 corações cheios a .88
    let u = '';
    for (let i = 0; i < 100; i++) {
      const r = Math.floor(i / 10), c = i % 10;
      const cx = c * 10 + 5, cy = r * 10 + 5, s = 0.081 * 0.88;
      u += `<use href="#s3-h" transform="translate(${(cx - 50 * s).toFixed(3)} ${(cy - 43 * s).toFixed(3)}) scale(${s.toFixed(4)})"${i === 0 ? ' class="is-you"' : ''}/>`;
    }
    return `<svg class="s3-still" viewBox="0 0 100 100" aria-hidden="true"><defs><g id="s3-h">${FLOWER_SVG}</g></defs>${u}</svg>`;
  }

  LCStories.define('s03', {
    title: COPY.title,
    duration: 7600,
    bg: '#1F4FA0', ink: '#FBF8F1', tone: 'light', kitTone: 'blue',

    html(d) {
      const st = steps(d), n = st[st.length - 1].left, last = st.length - 1;
      const today = /今日/.test(st[last].label);
      const sd = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const date = `${sd.getFullYear()}年${sd.getMonth() + 1}月${sd.getDate()}日`;
      const B = (i) => BEATS[i - 1];   // salto que leva ao passo i

      // rótulo de cima: "O dia 1" -> "Após" -> "Até" (no passo "hoje")
      const kick = [fi(COPY.kickStart, 0, null, last >= 1 ? B(1) : null)];
      if (last === 1 && today) kick.push(fi(COPY.kickToday, 1, B(1), null));      // just started: はじまりの日 -> そして
      else if (last >= 1) kick.push(fi(COPY.kickStep, 1, B(1), today && last > 1 ? B(last) : null));
      if (today && last > 1) kick.push(fi(COPY.kickToday, 2, B(last), null));
      // carimbo: data do dia 1 -> marcos
      const stamp = st.map((s, i) => fi(i === 0 ? date : COPY.after(s.label), i, i ? B(i) : null, i < last ? B(i + 1) : null));
      // contador dos passos (o primeiro chega com o bloco às 1206 ms)
      const nums = st.slice(1).map((s, j) => fi(String(s.left), j, j ? B(j + 1) : null, j + 1 < last ? B(j + 2) : null));
      const unit = (a) => a.map((w) => `<span>${esc(w)}</span>`).join('');
      const cap = (txt, cls, wd, ws, dur) => `<p class="s3-capl ${cls} k-words" style="--wd:${wd}ms;--ws:${ws}ms;--k-wdur:${dur}ms" aria-hidden="true">${LCKit.wordsHTML(txt)}</p>`;
      const names = (d.couple && d.couple.names) || 'ふたり';

      return `
      <div class="s3" data-n="${n}">
        ${(window.LCKit && LCKit.seasonHTML ? LCKit.seasonHTML(new Date(), { seed: 3, z: 0, density: .45 }) : '')}
        <i class="s3-clock" aria-hidden="true"></i>
        <i class="wa-washi wa-washi--light" aria-hidden="true"></i>
        <div class="s3-wave" aria-hidden="true"><i class="s3-wave__p wa-seigaiha wa-drift"></i></div>
        ${LCKit.hanabiHTML ? LCKit.hanabiHTML({ x: '64%', y: '76%', size: '84cqw', color: '#F2C75C', color2: '#F1BCC6', count: 26, d: `${T_TOP + 140}ms`, seed: 19, cls: 's3-hanabi' }) : ''}
        <p class="s3-sr">${esc(COPY.sr(n, names))}</p>
        <header class="s3-head" aria-hidden="true">
          <p class="s3-kick"><span class="s3-fb">${kick.join('')}</span></p>
          <p class="s3-stamp"><span class="s3-fb">${stamp.join('')}</span></p>
        </header>
        <div class="s3-well" aria-hidden="true">
          <div class="s3-tilt"><div class="s3-grid">${gridSVG()}<canvas class="s3-cv"></canvas></div></div>
        </div>
        <div class="s3-lk" aria-hidden="true">
          <div class="s3-lock s3-lock--0"><span class="s3-num">100</span><span class="s3-unit">${unit(COPY.unitStart)}</span></div>
          ${last >= 1 ? `<div class="s3-lock s3-lock--n"><span class="s3-num s3-fb">${nums.join('')}</span><span class="s3-unit">${unit(COPY.unitStep)}</span></div>` : ''}
          <div class="s3-lock s3-lock--top${n >= 100 ? ' s3-lock--3d' : ''}"><span class="s3-top">${esc(COPY.top)}</span><span class="s3-pct">${n}<small>%</small></span></div>
        </div>
        <div class="s3-cap">
          ${cap(COPY.cap1, 's3-capl--1', T_CAP1, 33, 550)}
          ${last >= 1 && n < 100 ? cap(COPY.cap2, 's3-capl--2', T_CAP2, 33, 550) : ''}
          ${cap(n >= 100 ? COPY.cap3All : COPY.cap3(n), 's3-capl--3', T_CAP3, 28, 520)}
        </div>
      </div>`;
    },

    enter(el, ctx) {
      LCKit.init(ctx, el);
      const root = el.querySelector('.s3'), box = el.querySelector('.s3-grid'), cv = el.querySelector('.s3-cv'), tilt = el.querySelector('.s3-tilt');
      if (!root || !cv) return;
      const g = cv.getContext('2d');
      const st = steps(ctx.d), N = st[st.length - 1].left, red = !!ctx.reduced;
      const path = flowerPath();

      /* corações: estado por célula; quem morre em cada salto sai de um embaralhamento fixo
         (sobreviventes = as N primeiras na ordem de leitura, o fim é um bloco limpo) */
      const cells = [];
      for (let i = 0; i < 100; i++) {
        const r = Math.floor(i / 10), c = i % 10;
        cells.push({ i, r, c, dist: Math.hypot(r, c), kill: Infinity });
      }
      let seed = 14032023;
      const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const dying = cells.slice(N).map((c) => c.i);
      for (let i = dying.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [dying[i], dying[j]] = [dying[j], dying[i]]; }
      const events = [];   // [t, fn] sons
      let k = 0;
      for (let b = 1; b < st.length; b++) {
        const cnt = st[b - 1].left - st[b].left, t0 = BEATS[b - 1];
        events.push([t0, () => ctx.sfx('flap', { gain: 0.55 })]);                 // label + counter flip like a board
        for (let q = 0; q < cnt && k < dying.length; q++, k++) {
          const at = t0 + 36 + q * (400 / cnt);
          cells[dying[k]].kill = at;
          if (q === 0 || (cnt > 2 && q === Math.floor(cnt / 2))) events.push([at, () => ctx.sfx('tick', { gain: 0.3 + 0.1 * Math.random() })]);   // max 2 soft ticks per jump
        }
      }
      events.push([420, () => ctx.sfx('pop', { gain: 0.6 })], [T_BOOM, () => ctx.sfx('thud')], [T_CHIME, () => ctx.sfx('chime')]);
      events.sort((a, b) => a[0] - b[0]);
      let ev = 0, nextBeat = T_BEAT, nextDub = T_BEAT + 200;

      /* medidas (uma vez; de novo se a coluna mudar de tamanho) */
      let size = 0, dpr = 1;
      function measure() {
        const w = box.clientWidth;
        if (!w) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        size = w;
        cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
      }
      measure();
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (box.clientWidth && Math.abs(box.clientWidth - size) > 0.5) { measure(); draw(T); } }); ro.observe(box); }
      ctx.on('leave', () => { if (ro) ro.disconnect(); });

      const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
      const expo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
      const eio = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
      const eout = (x) => 1 - (1 - x) * (1 - x);
      const ink = getComputedStyle(root).getPropertyValue('--s3-ink').trim() || '#FBF8F1';
      const acc = getComputedStyle(root).getPropertyValue('--s3-gold').trim() || '#EDB12A';

      function heartScale(c, T) {
        let s = red ? 1 : 0.88 + 0.12 * expo(clamp((T - 15 - 29 * (c.r + c.c)) / 400));
        if (red) return s;
        if (c.i === 0 && T > 420 && T < 870) s *= T < 600 ? 1 + 0.26 * eout((T - 420) / 180) : 1 + 0.26 * (1 - eio((T - 600) / 270));
        if (c.i < N) {
          const p = T - (T_RIPPLE + 38 * c.dist);      // "aplauso" radial a partir do coração aceso
          if (p > 0 && p < 310) s *= p < 60 ? 1 + 0.12 * eout(p / 60) : p < 210 ? 1.12 : 1 + 0.12 * (1 - eio((p - 210) / 100));
          const q = T - T_BEAT - 42 * c.dist;          // tum-tum: lub 170 ms, dub +218 ms 185 ms
          if (q > 0) {
            const l = q % BEAT_EVERY, you = c.i === 0;
            if (l < 170) s *= 1 + (you ? 0.15 : 0.08) * Math.sin(Math.PI * l / 170);
            else if (l > 218 && l < 403) s *= 1 + (you ? 0.11 : 0.05) * Math.sin(Math.PI * (l - 218) / 185);
          }
        }
        return s;
      }

      function draw(T) {
        if (!size) return;
        const pitch = size / 10, base = 0.9 * pitch / 100;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        g.lineJoin = 'round';
        for (let n = 0; n < 100; n++) {
          const c = cells[n];
          const s = heartScale(c, T);
          let sx = 1, hollow = false;
          if (T >= c.kill) {
            const p = clamp((T - c.kill) / 260);
            if (red) hollow = p >= 0.5;
            else { const e = eio(p); sx = Math.abs(Math.cos(Math.PI * e)); hollow = e >= 0.5; }
          }
          const k = base * s * dpr, cx = (c.c + 0.5) * pitch * dpr, cy = (c.r + 0.5) * pitch * dpr;
          g.setTransform(k * Math.max(sx, 0.001), 0, 0, k, cx - 50 * k * sx, cy - 43 * k);
          if (hollow) {
            g.globalAlpha = 0.45; g.strokeStyle = ink; g.lineWidth = (1.5 / 346) * size * dpr / k * 1.0;
            g.stroke(path); g.globalAlpha = 1;
          } else {
            g.fillStyle = c.i === 0 ? acc : ink; g.fill(path);
            g.strokeStyle = g.fillStyle; g.lineWidth = 2.2; g.stroke(path);   // ponta arredondada
          }
        }
      }

      /* deriva 3D do grid: lenta, em Lissajous (px medidos a 390 de largura -> cqw) */
      function drift(T) {
        if (red) return;
        const x = 6 * Math.sin(2 * Math.PI * T / 14000), y = 1.6 * Math.sin(2 * Math.PI * T / 10000 + 1.1);
        tilt.style.transform = `perspective(230cqw) translate(${(x / 3.9).toFixed(3)}cqw, ${(y / 3.9).toFixed(3)}cqw) rotateX(${(-0.36 * y).toFixed(3)}deg) rotateY(${(0.25 * x).toFixed(3)}deg)`;
      }

      /* relógio da cena = a linha do tempo do CSS (uma animação infinita que começa com .is-in):
         textos e corações nunca se desencontram, nem com quadros lentos, pausa, segurar ou o relógio de teste */
      const clk = el.querySelector('.s3-clock');
      let clock = null;
      try { clock = clk && clk.getAnimations ? clk.getAnimations()[0] || null : null; } catch (e) { clock = null; }
      let T = 0;
      draw(0); drift(0);
      el.classList.add('s3-live');                // o canvas assume o lugar do quadro estático
      ctx.on('hold', () => el.classList.add('is-hfz'));
      ctx.on('release', () => el.classList.remove('is-hfz'));
      ctx.frame((dt) => {
        if (ctx.holding) return;                  // segurar congela a cena (referência)
        if (!clock && clk && clk.getAnimations) clock = clk.getAnimations()[0] || null;
        const ct = clock ? clock.currentTime : null;
        T = ct != null && ct >= 0 ? +ct : T + dt;
        while (ev < events.length && events[ev][0] <= T) { const f = events[ev++][1]; if (T - events[ev - 1][0] < 120) f(); }
        // one recorded lub-dub per beat (rate 1.25 puts its dub ~280 ms after the lub, close to the visual dub)
        if (T >= nextBeat) { if (T - nextBeat < 120) ctx.sfx('heart', { gain: 0.7, rate: 1.25 }); nextBeat += BEAT_EVERY; }   // lub
        if (T >= nextDub) nextDub += BEAT_EVERY;                                                                              // dub
        draw(T); drift(T);
      });
    },
  });
})();
