/* Love Cupido · stories · s03 "Entre 100 casais"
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
    kickStart: '우리의 1일',
    kickStep: '사귄 지',
    kickToday: '그리고',
    unitStart: ['쌍의 커플이', '같은 날', '시작했어'],
    unitStep: ['쌍이 지금도', '손잡고 있어'],
    top: '상위',
    cap1: '반짝이는 하트 하나, 그게 바로 우리야.',
    cap2: '시간이 흐르면서 많은 커플이 각자의 길로 떠났어.',
    cap3: (n) => `100쌍 중 지금도 함께인 건 단 ${n}쌍.\n그중 하나가 우리야.`,
    cap2Soon: '며칠 사이에도 몇 쌍은 벌써 각자의 길로 떠났어.',
    cap3All: '아직은 100쌍 모두 함께야.\n그중 제일 반짝이는 하트가 우리.',
    sr: (n, names) => `같은 날 시작한 커플 100쌍 중 오늘까지 함께인 커플은 ${n}쌍. ${names} 상위 ${n}%.`,
  };
  // 마지막 박수 때 남은 하트들이 한복 파스텔로 물든다 (우리 하트는 치자색)
  const HANBOK = ['#F7C9D3', '#F9D3B8', '#F8E3A3', '#CFE8D8', '#BFD8EE', '#D8C7E8'];

  /* ---------------------------------------------------------------- relógio (ms, referência medida) */
  const BEATS = [998, 1482, 1956, 2438, 2946, 3388];   // os seis saltos
  const T_LOCK1 = 1206;        // contador "N casais ainda de mãos dadas" entra
  const T_CAP1 = 470, T_CAP1_OUT = 1000, T_CAP2 = 1051;
  const T_BOOM = 4180, T_FIN = 4201, T_RIPPLE = 4250, T_TOP = 4406, T_CAP3 = 4481, T_CHIME = 4577;
  const T_BEAT = 4740, BEAT_EVERY = 1250;

  /* ---------------------------------------------------------------- dados */
  const keep = (yy) => Math.max(6, Math.round(100 * Math.exp(-0.62 * Math.pow(yy, 0.75))));   // mesma curva de data.js
  function steps(d) {
    const src = (d && d.n && d.n.percentile && d.n.percentile.steps) || [{ label: '1일', left: 100 }, { label: '6개월', left: 69 }, { label: '1년', left: 54 }, { label: '2년', left: 35 }, { label: '오늘', left: 24 }];
    let st = src.map((s) => ({ label: String(s.label), left: Math.max(1, Math.min(100, Math.round(+s.left))) }));
    st[0] = { label: '1일', left: 100 };
    // 구매자 선물: 이미 지나온 마디만 (9일 된 커플은 "6개월"도 "1년"도 안 지났다)
    const lived = d && d.custom && d.n && typeof d.n.months === 'number' ? d.n.months : Infinity;
    const monthsOf = (label) => { const m = /^(\d+)\s*(개월|년)$/.exec(label); return m ? (+m[1]) * (m[2] === '년' ? 12 : 1) : 0; };
    st = st.filter((s, i) => i === 0 || monthsOf(s.label) <= lived);
    // a referência dá seis saltos: entra "1개월" (mesma curva) se a lista não tiver
    if (lived >= 1 && st.length < 7 && !st.some((s) => /^1\s?개월$/.test(s.label))) {
      const nx = st[1] ? st[1].left : 100;
      st.splice(1, 0, { label: '1개월', left: Math.max(nx, Math.min(100, keep(1 / 12))) });
    }
    st = st.slice(0, BEATS.length + 1);
    for (let i = 1; i < st.length; i++) st[i].left = Math.min(st[i].left, st[i - 1].left);   // nunca sobe
    return st;
  }

  /* coração Love Cupido: lóbulos cheios e ponta macia, caixa 100 x 86 */
  const HEART = 'M50 83C44 79 3 56 3 29.5C3 13.5 15 2.5 29 2.5C38.5 2.5 45.5 8 50 15.5C54.5 8 61.5 2.5 71 2.5C85 2.5 97 13.5 97 29.5C97 56 56 79 50 83Z';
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
    return `<svg class="s3-still" viewBox="0 0 100 100" aria-hidden="true"><defs><path id="s3-h" d="${HEART}"/></defs>${u}</svg>`;
  }

  LCStories.define('s03', {
    title: '커플 100쌍 중에',
    duration: 7600,
    bg: '#1F4AA8', ink: '#F7F0E1', tone: 'light', kitTone: 'blue',

    html(d) {
      const st = steps(d), n = st[st.length - 1].left, last = st.length - 1;
      const today = /오늘/.test(st[last].label);
      const sd = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      const date = d.fmt && d.fmt.full ? d.fmt.full(sd) : `${sd.getFullYear()}.${String(sd.getMonth() + 1).padStart(2, '0')}.${String(sd.getDate()).padStart(2, '0')}`;
      const B = (i) => BEATS[i - 1];   // salto que leva ao passo i

      // rótulo de cima: "O dia 1" -> "Após" -> "Até" (no passo "hoje")
      const kick = [fi(COPY.kickStart, 0, null, last >= 1 ? B(1) : null)];
      if (last === 1 && today) kick.push(fi(COPY.kickToday, 1, B(1), null));       // 막 시작한 커플: "우리의 1일" -> "그리고 오늘"
      else if (last >= 1) kick.push(fi(COPY.kickStep, 1, B(1), today && last > 1 ? B(last) : null));
      if (today && last > 1) kick.push(fi(COPY.kickToday, 2, B(last), null));
      // carimbo: data do dia 1 -> marcos
      const stamp = st.map((s, i) => fi(i === 0 ? date : s.label, i, i ? B(i) : null, i < last ? B(i + 1) : null));
      // contador dos passos (o primeiro chega com o bloco às 1206 ms)
      const nums = st.slice(1).map((s, j) => fi(String(s.left), j, j ? B(j + 1) : null, j + 1 < last ? B(j + 2) : null));
      const unit = (a) => a.map((w) => `<span>${esc(w)}</span>`).join('');
      const cap = (txt, cls, wd, ws, dur) => `<p class="s3-capl ${cls} k-words" style="--wd:${wd}ms;--ws:${ws}ms;--k-wdur:${dur}ms" aria-hidden="true">${LCKit.wordsHTML(txt)}</p>`;
      const nm = (d.couple && d.couple.names) || '하린 & 도윤';
      const names = window.LCKit && LCKit.kr ? LCKit.kr.josa(nm, '은/는') : nm + '은';

      return `
      <div class="s3" data-n="${n}">
        <i class="s3-clock" aria-hidden="true"></i>
        <i class="s3-dan k-shimmer" aria-hidden="true" style="--sh-dur:4.4s;--sh-delay:1.2s"></i>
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
          <div class="s3-lock s3-lock--top${n >= 100 ? ' s3-lock--3d' : ''}"><span class="s3-top">${esc(COPY.top)}</span><span class="s3-pct">${n}%</span></div>
        </div>
        <div class="s3-cap">
          ${cap(COPY.cap1, 's3-capl--1', T_CAP1, 33, 550)}
          ${last >= 1 ? cap(d.custom && last === 1 ? COPY.cap2Soon : COPY.cap2, 's3-capl--2', T_CAP2, 33, 550) : ''}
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
      const path = new Path2D(HEART);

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
      // MOTION PASS payoff: TOP N% lands -> 색동 ribbons from the number, then 무궁화 petals drift down over the grid
      const kr = LCKit.kr;
      if (!red && kr && kr.burst) events.push([T_TOP + 40, () => {
        const pc = el.querySelector('.s3-pct'); if (!pc) return;
        const r = pc.getBoundingClientRect(), b = el.getBoundingClientRect();
        kr.burst(el, { x: ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height * 0.4 - b.top) / b.height * 100).toFixed(1) + '%', n: 26, kind: 'ribbon', spread: 56, ctx });
      }]);
      if (!red && kr && kr.petals) events.push([T_TOP + 300, () => kr.petals(root, { n: 12, kind: 'mg', seed: 1903, size: [2.2, 3.8], dur: [7, 10], z: 1 })]);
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
      const ink = getComputedStyle(root).getPropertyValue('--ink').trim() || '#FBF1E6';
      const acc = getComputedStyle(root).getPropertyValue('--acc').trim() || '#D6F84B';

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
        const pitch = size / 10, base = 0.81 * pitch / 100;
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
            const dyed = !red && c.i > 0 && c.i < N && T > T_RIPPLE + 38 * c.dist + 40;   // 박수와 함께 파스텔로
            g.fillStyle = c.i === 0 ? acc : dyed ? HANBOK[(c.r + c.c * 2) % HANBOK.length] : ink; g.fill(path);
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
