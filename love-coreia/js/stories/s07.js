/* Love Cupido · stories · s07 "A lua daquela noite"
   A data começa 30 dias depois do dia 1 e volta dia por dia (um tique por dia): a lua passa por um ciclo
   inteiro e pousa na fase exata daquela noite. Só então a resposta aparece (título letra a letra, %,
   contagem de luas cheias, anel na fase do dia 1, palavras-fantasma ao fundo).
   Lua: textura própria (assets/stories/s07-moon.webp) iluminada em WebGL (terminador suave com relevo,
   luz da Terra no lado escuro, escurecimento da borda); fallback em Canvas 2D.
   Tempo: um relógio local que só anda quando a cena não está segurada (hold) nem pausada; o CSS da cena
   pausa junto (classe .is-held), então o JS e as entradas em CSS nunca se desencontram. */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (한국어) */
  const COPY = {
    title: '그날 밤의 달',
    kicker: '그날 밤, 우리 머리 위엔',
    head: (wd, pod) => `그 ${wd} ${pod}의 달은`,
    facts: (pct) => `밝기 ${pct}%`,
    factsDim: (city) => ` · ${city} 하늘`,
    since: (n) => n ? `그날 이후로 같이 본 보름달만 ${n}번.` : '우리의 첫 보름달은 곧이야.',
    aria: (date, name, pct, pod) => `${date} ${pod}의 달: ${name}, 밝기 ${pct}%.`,
  };
  // 8 phases (0 = 삭); fallback names when data has none (data: d.n.dayOne.moon.name)
  const PHASES = ['삭', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'].map((name) => ({ name, title: name }));

  /* ------------------------------------------------------------------ timeline (ms, story clock) */
  const T = {
    back: 30,                       // a data começa no dia 1 + 30 dias (~ uma lunação)
    scrub0: 475, scrubDur: 2565,    // rolagem: bezier(.75,0,.4,1), 30.6 "dias" (último tique ~2700, pousa em 3040)
    over: 30.6,
    R: 3046,                        // revelação
    cursorIn: 1000,
  };

  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const ROOT = new URL('../../', SRC).href;
  const TEX_URL = ROOT + 'assets/stories/s07-moon.webp';
  const DAY = 864e5, RAD = Math.PI / 180, J2000 = Date.UTC(2000, 0, 1, 12);

  /* ------------------------------------------------------------------ astronomy (baixa precisão, fórmulas de Meeus) */
  function moonPhase(date) {        // -> { p: 0..1 (0 nova, .5 cheia), f: fração iluminada }
    const d = (date.getTime() - J2000) / DAY, e = RAD * 23.4397;
    const M = RAD * (357.5291 + 0.98560028 * d);
    const Ls = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
    const Lm = RAD * (218.316 + 13.176396 * d), Mm = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
    const lm = Lm + RAD * 6.289 * Math.sin(Mm), bm = RAD * 5.128 * Math.sin(F), dm = 385001 - 20905 * Math.cos(Mm);
    const eq = (l, b) => ({
      ra: Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)),
      dec: Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)),
    });
    const s = eq(Ls, 0), m = eq(lm, bm), sd = 149598000;
    const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
    const inc = Math.atan2(sd * Math.sin(phi), dm - sd * Math.cos(phi));
    const ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra),
      Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
    return { f: (1 + Math.cos(inc)) / 2, p: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI };
  }

  /* ------------------------------------------------------------------ easing */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = X(t) - x, s = dX(t); if (Math.abs(e) < 1e-6 || Math.abs(s) < 1e-6) break; t -= e / s; }
      let lo = 0, hi = 1;
      if (Math.abs(X(t) - x) > 1e-5) { for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } }
      return Y(t);
    };
  }
  const SCRUB = bezier(0.75, 0, 0.4, 1);

  /* ------------------------------------------------------------------ moon renderer (um contexto WebGL compartilhado) */
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FS = [
    'precision highp float;',
    'varying vec2 v;uniform sampler2D tex;uniform vec3 L;uniform float aa;uniform float es;uniform float e1;uniform float bump;',
    'float lum(vec2 uv){return texture2D(tex,uv).r;}',
    'float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}',
    'void main(){',
    '  float r=length(v);',
    '  if(r>=1.0){gl_FragColor=vec4(0.0);return;}',
    '  float edge=1.0-smoothstep(1.0-aa,1.0,r);',
    '  vec2 uv=vec2(v.x,-v.y)*0.5+0.5;',
    '  float z=sqrt(max(1.0-r*r,0.0));',
    '  vec3 n=vec3(v,z);',
    '  float a=mix(lum(uv),texture2D(tex,uv,2.5).r,0.35);',
    '  float gx=lum(uv+vec2(e1,0.))-lum(uv-vec2(e1,0.));',
    '  float gy=lum(uv+vec2(0.,e1))-lum(uv-vec2(0.,e1));',
    '  float gx2=lum(uv+vec2(3.*e1,0.))-lum(uv-vec2(3.*e1,0.));',
    '  float gy2=lum(uv+vec2(0.,3.*e1))-lum(uv-vec2(0.,3.*e1));',
    '  vec3 nb=normalize(n+bump*vec3(-(gx+.7*gx2),(gy+.7*gy2),0.0)*(0.35+0.65*z));',
    '  float mus=dot(n,L);',
    '  float mu0=dot(nb,L);',
    '  float mu=max(z,0.06);',
    '  float m0=max(mu0,0.0);',
    '  float ls=m0/(m0+mu)*2.0;',
    '  float shade=mix(ls,m0*1.2,0.28);',
    '  shade*=smoothstep(-0.015,0.11,mu0);',
    '  shade*=smoothstep(-0.32,0.0,mus);',
    '  float ln=clamp((a-0.19)/0.50,0.0,1.0);',
    '  vec3 maria=vec3(0.47,0.44,0.535);',
    '  vec3 high=vec3(0.975,0.935,0.85);',
    '  vec3 alb=mix(maria,high,smoothstep(-0.12,0.95,ln));',
    '  alb=mix(alb,vec3(1.0,0.975,0.93),smoothstep(0.80,1.0,ln)*0.55);',
    '  vec3 col=alb*vec3(1.0,0.985,0.955)*shade;',
    '  col*=mix(0.76,1.0,pow(z,0.42));',
    '  float night=1.0-smoothstep(0.0,0.28,shade);',
    '  vec3 earth=vec3(0.085,0.105,0.215)*(0.5+0.65*ln)*es;',
    '  earth+=vec3(0.16,0.20,0.42)*smoothstep(0.86,1.0,r)*0.16*es;',
    '  col+=earth*night;',
    '  col+=(hash(gl_FragCoord.xy)-0.5)/255.0;',
    '  gl_FragColor=vec4(col*edge,edge);',
    '}',
  ].join('\n');

  // south = false: Seoul (북반구) -> a waxing moon is lit on the RIGHT, a waning one on the LEFT
  const R = { img: null, ready: false, gl: null, cv: null, u: null, failed: false, icons: null, waiters: [], south: false };
  function setHemisphere(d) {
    const lat = d && d.dayOne && typeof d.dayOne.lat === 'number' ? d.dayOne.lat : 37.5626;   // 연남동, 서울
    const dm = d && d.custom && d.n && d.n.dayOne && d.n.dayOne.moon;
    const s = dm && typeof dm.southern === 'boolean' ? dm.southern : lat < 0;
    if (s !== R.south) { R.south = s; R.icons = null; }
  }

  function loadTex() {
    if (R.img) return;
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { R.ready = true; const w = R.waiters.splice(0); w.forEach((f) => { try { f(); } catch (e) { /* nada */ } }); };
    im.onerror = () => { R.failed = true; R.noGL = true; const w = R.waiters.splice(0); w.forEach((f) => { try { f(); } catch (e) { /* nada */ } }); };
    im.src = TEX_URL;
    R.img = im;
  }
  function whenReady(fn) { if (R.ready || R.failed) fn(); else R.waiters.push(fn); }

  function initGL() {
    if (R.gl || R.noGL) return R.gl;
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('no webgl');
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, R.img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      R.u = {}; ['L', 'aa', 'es', 'e1', 'bump'].forEach((k) => { R.u[k] = gl.getUniformLocation(pr, k); });
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R.gl = null; R.cv = null; R.noGL = true; });
      R.gl = gl; R.cv = cv;
    } catch (e) { R.noGL = true; R.gl = null; }
    return R.gl;
  }

  // draws the moon of phase p (0..1) into a 2D canvas (size px). Northern sky by default (lit right when waxing);
  // R.south mirrors it (lit left when waxing)
  function drawMoon(out, p, sizePx) {
    const x = out.getContext('2d');
    if (!R.ready && !R.failed) { x.clearRect(0, 0, out.width, out.height); return; }
    const gl = R.failed ? null : initGL();
    const th = 2 * Math.PI * p;
    if (gl) {
      if (R.cv.width !== sizePx) { R.cv.width = R.cv.height = sizePx; }
      gl.viewport(0, 0, sizePx, sizePx);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(R.u.L, (R.south ? -1 : 1) * Math.sin(th), 0.0, -Math.cos(th));
      gl.uniform1f(R.u.aa, Math.min(0.08, 2.2 / sizePx));
      const lit = (1 - Math.cos(th)) / 2;
      gl.uniform1f(R.u.es, 0.62 + 0.3 * (1 - lit));   // luz da Terra: só o bastante pra lua nova ainda ter contorno
      gl.uniform1f(R.u.e1, sizePx > 200 ? 1.6 / 1024 : 6 / 1024);
      gl.uniform1f(R.u.bump, sizePx > 200 ? 1.5 : 0.9);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      x.clearRect(0, 0, out.width, out.height);
      x.drawImage(R.cv, 0, 0, out.width, out.height);
      return;
    }
    // ---- fallback 2D: textura + sombra da fase (meia-elipse do terminador), luz da Terra = sombra translúcida
    const w = out.width, r = w / 2;
    x.save(); x.clearRect(0, 0, w, w);
    x.beginPath(); x.arc(r, r, r - 0.5, 0, Math.PI * 2); x.clip();
    if (R.ready) {
      x.filter = 'grayscale(1) brightness(1.18) contrast(.9)'; x.drawImage(R.img, 0, 0, w, w); x.filter = 'none';
      x.globalCompositeOperation = 'multiply'; x.fillStyle = '#F6E7CB'; x.fillRect(0, 0, w, w); x.globalCompositeOperation = 'source-over';
    }
    else { const s = x.createRadialGradient(r * .8, r * .75, r * .1, r, r, r); s.addColorStop(0, '#F4ECDD'); s.addColorStop(1, '#BDB2A0'); x.fillStyle = s; x.fillRect(0, 0, w, w); }
    const k = Math.cos(th);                  // terminator half-width factor
    const waxing = p < 0.5;
    x.fillStyle = 'rgba(16, 22, 58, .86)';
    x.filter = 'blur(' + Math.max(0.6, w * 0.012) + 'px)';
    x.beginPath();
    // dark half: north (Seoul) -> waxing lit on the right, so the dark half is on the left; south mirrored
    const darkRight = R.south ? waxing : !waxing;
    x.arc(r, r, r + 1, -Math.PI / 2, Math.PI / 2, !darkRight);
    x.ellipse(r, r, Math.abs(k) * r, r + 1, 0, Math.PI / 2, -Math.PI / 2, (k > 0) !== darkRight);
    x.fill(); x.filter = 'none';
    const g = x.createRadialGradient(r, r, r * 0.62, r, r, r);
    g.addColorStop(0, 'rgba(10,14,40,0)'); g.addColorStop(1, 'rgba(10,14,40,.28)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.restore();
  }

  function makeIcons() {
    if (R.icons) return R.icons;
    const c = document.createElement('canvas'); c.width = c.height = 72;
    R.icons = [];
    for (let i = 0; i < 8; i++) { drawMoon(c, i / 8, 72); R.icons.push(c.toDataURL('image/png')); }
    return R.icons;
  }

  if (/[?&]moon2d=1/.test(location.search)) R.noGL = true;   // teste do fallback 2D
  loadTex();

  /* ------------------------------------------------------------------ helpers */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* 그날의 때: 예시는 '밤' 그대로, 구매자는 1일의 시각에서 (시간이 없으면 '그날') */
  function partOfDay(d) {
    if (!d.custom) return '밤';
    if (!d.dayOne || !d.dayOne.time) return '';
    const h = d.start.getHours();
    return h < 5 ? '새벽' : h < 11 ? '아침' : h < 17 ? '낮' : h < 21 ? '저녁' : '밤';
  }
  function facts(d) {
    const start = d.start;
    setHemisphere(d);
    const dm = d.n && d.n.dayOne && d.n.dayOne.moon;
    // 구매자: 실제 순간(d.startInstant)의 달; 그리는 위상은 d.n.dayOne.moon.p에 정확히 맞춘다
    const base = d.custom && d.startInstant ? d.startInstant : start;
    const ph = moonPhase(base);
    const custom = !!(d.custom && dm && typeof dm.p === 'number');
    const pOff = custom ? dm.p - ph.p : 0;
    const idx = custom && typeof dm.index === 'number' ? dm.index : Math.round(ph.p * 8) % 8;
    const P = { name: (dm && dm.name) || PHASES[idx].name };
    const pct = dm && typeof dm.illumination === 'number' ? dm.illumination : Math.round(ph.f * 100);
    const dd = `${start.getMonth() + 1}.${start.getDate()}`;   // 3.14
    return { ph, idx, P, pct, dd, word: P.name, moons: (d.n && d.n.moons) || 0, base, pOff, pod: partOfDay(d) };
  }

  LCStories.define('s07', {
    title: COPY.title,
    duration: 7000,
    tone: 'light',
    kitTone: 'navy',

    html(d) {
      const F = facts(d);
      const wd = (d.n && d.n.dayOne && d.n.dayOne.weekday) || d.fmt.weekday(d.start);
      const city = (d.couple && d.couple.city) || '서울';
      const from = new Date(d.start.getTime() + T.back * DAY);
      const rows = [];
      const rowText = (F.word + ' · ').repeat(5);
      for (let k = 0; k < 7; k++) {
        rows.push(`<div class="st07-row${k % 2 ? ' is-rev' : ''}" style="--o:${-((k * 3.7) % 10).toFixed(1)}em"><div class="st07-rt"><span>${rowText}</span><span>${rowText}</span></div></div>`);
      }
      const icons = [];
      for (let i = 0; i < 8; i++) {
        icons.push(`<i class="st07-ic" style="--i:${i}"></i>`);
        if (i < 7) icons.push(`<s class="st07-hl" style="--i:${i}"></s>`);
      }
      const titleAria = F.word;
      const cloud = LCKit.kr.svg.cloud;
      return `
      <div class="st07-sky" aria-hidden="true"></div>
      <div class="st07-stars" aria-hidden="true">${[[12, 22, 2.4, 0], [84, 17, 3.2, 1.1], [70, 31, 1.8, 2.3], [21, 41, 2, .6], [91, 47, 2.6, 1.7], [8, 58, 1.6, 2.9], [58, 14, 1.5, .3]].map((st) => `<i style="left:${st[0]}%;top:${st[1]}%;--s:${st[2]}cqw;--k-phase:-${st[3]}s">${LCKit.kr.svg.sparkle}</i>`).join('')}</div>
      <div class="st07-in">
        <div class="st07-ghost k-fade" aria-hidden="true">${rows.join('')}</div>
        <p class="k-kicker st07-k k-up">${esc(d.custom ? `그날${F.pod ? ' ' + F.pod : ''}, 우리 머리 위엔` : COPY.kicker)}</p>
        <div class="st07-moon">
          <div class="st07-tilt">
            <div class="st07-riseY"><div class="st07-riseS"><div class="st07-thump">
              <i class="st07-halo" aria-hidden="true"></i>
              <canvas class="st07-cv" role="img" aria-label="${esc(F.pod ? COPY.aria(d.fmt.long(d.start), F.P.name, F.pct, F.pod) : `${d.fmt.long(d.start)}의 달: ${F.P.name}, 밝기 ${F.pct}%.`)}"></canvas>
            </div></div></div>
          </div>
          <div class="st07-cloud st07-cloud--a" aria-hidden="true"><div class="st07-cdrift">${cloud}</div></div>
          <div class="st07-cloud st07-cloud--b" aria-hidden="true"><div class="st07-cdrift">${cloud}</div></div>
        </div>
        <div class="st07-info">
          <p class="k-kicker k-kicker--over st07-head k-up">${esc(F.pod ? COPY.head(wd, F.pod) : `그 ${wd}의 달은`)}</p>
          <h2 class="k-title st07-title k-chars" aria-label="${esc(titleAria)}">${LCKit.wordsHTML(F.word, { chars: true })}</h2>
          <p class="st07-facts k-up"><b>${esc(COPY.facts(F.pct))}</b><span>${esc(COPY.factsDim(city))}</span></p>
          <p class="st07-date k-up" aria-live="off">${esc(d.fmt.long(from))}</p>
          <p class="st07-since k-up">${esc(COPY.since(F.moons))}</p>
          <div class="st07-strip" aria-hidden="true" style="--a:${F.idx}">
            <div class="st07-icons">${icons.join('')}</div>
            <div class="st07-lane"><span class="st07-cur"></span><span class="st07-cur"></span></div>
            <span class="st07-ring"></span>
            <span class="st07-lbl k-down">${esc(F.dd)}</span>
          </div>
        </div>
      </div>`;
    },

    enter(el, ctx) {
      const d = ctx.d, F = facts(d);
      const reduced = !!ctx.reduced;
      const cv = el.querySelector('.st07-cv');
      const tilt = el.querySelector('.st07-tilt');
      const dateEl = el.querySelector('.st07-date');
      const curs = el.querySelectorAll('.st07-cur');
      const icons = el.querySelectorAll('.st07-ic');
      const rowsEl = el.querySelectorAll('.st07-rt');
      const stage = ctx.stage || el;
      const start = d.start;

      // ---- one-time layout read
      let W = 390, size = 0, iconsPx = 0, rect = null;
      function measure() {
        const r = stage.getBoundingClientRect(); rect = r; W = r.width || 390;
        const b = cv.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // the canvas sits inside scale(.9)/thump wrappers: use the layout size, not the transformed box
        size = Math.max(64, Math.round(cv.offsetWidth * dpr)) || Math.round(b.width * dpr);
        if (cv.width !== size) { cv.width = cv.height = size; lastP = -1; }
        // slot step (px) of the strip for the cursor
        const ics = el.querySelector('.st07-icons');
        iconsPx = ics ? ics.offsetWidth : 0;
        // ghost rows: 7.2cqw per second like the reference drift (34 s for its row set)
        rowsEl.forEach((rt) => {
          const half = rt.firstElementChild ? rt.firstElementChild.offsetWidth : 0;
          if (half && W) rt.style.setProperty('--dur', (half / (0.072 * W)).toFixed(2) + 's');
        });
      }

      // ---- local clock (stops while held; the engine clock already stops on pause)
      let lt = 0, lastDay = null, lastP = -1, lastTick = -1e9, revealed = false;
      const ageAt = (rem) => { const p = moonPhase(new Date(F.base.getTime() + rem * DAY)).p + F.pOff; return p - Math.floor(p); };
      const fmtDate = (k) => d.fmt.long(new Date(start.getTime() + k * DAY));

      function render(p) {
        if (!size) return;
        if (Math.abs(p - lastP) < 1e-4) return;
        lastP = p; drawMoon(cv, p, size);
      }
      function placeCursor(p) {
        // slot units: icon i centre at i; wrap lane is 8 slots wide, two cursors so the wrap slides through
        let s = p * 8; if (s >= 7.5) s -= 8;            // -0.5 .. 7.5
        const step = iconsPx / 8;                         // 11.2cqw per slot (icons box = 8 slots)
        const x0 = s * step;
        curs[0].style.transform = `translate3d(${x0.toFixed(2)}px,0,0)`;
        const alt = s < 0 ? x0 + 8 * step : x0 - 8 * step;
        curs[1].style.transform = `translate3d(${alt.toFixed(2)}px,0,0)`;
      }
      function scrubState(t) {
        // remaining days back (continuous) and the date shown (integer steps)
        if (reduced) return { rem: 0, shown: 0 };
        const e = SCRUB((t - T.scrub0) / T.scrubDur);
        const v = T.over * e;                              // days scrubbed (0 .. 30.6)
        return { rem: T.back * (1 - e), shown: T.back - Math.min(T.back, Math.floor(v)) };
      }
      function step(t) {
        const s = scrubState(t);
        const p = ageAt(s.rem);
        render(p);
        placeCursor(p);
        if (s.shown !== lastDay) {
          if (lastDay !== null && t - lastTick > 28) { ctx.sfx('tick', { gain: 0.4 }); lastTick = t; }
          lastDay = s.shown; dateEl.textContent = fmtDate(s.shown);
        }
        if (!revealed && t >= (reduced ? T.R * 0.35 : T.R)) {
          revealed = true;
          if (!reduced) {
            ctx.sfx('shimmer');
            // payoff: a soft burst of moonlight sparks around the moon as the answer lands
            const r0 = el.getBoundingClientRect(), r = cv.getBoundingClientRect();
            if (r0.width && r.width) LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - r0.left) / r0.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - r0.top) / r0.height * 100).toFixed(1) + '%',
              n: 22, kind: 'spark', spread: 46, colors: ['#F8DE9A', '#FFF4D6', '#E3BE6E', '#A9C1F2'], ctx });
          }
        }
      }

      // ---- tilt: slow 3D sway + pointer follow (spring); keeps following during hold like the reference
      let ry = 0, rx = 0, px = 0.5, py = 0.5, hasPtr = false;
      const onMove = (e) => {
        if (!rect) return;
        px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
        hasPtr = true;
      };
      const onResize = () => { measure(); lastP = -1; step(lt); };
      stage.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('resize', onResize);
      ctx.on('leave', () => { stage.removeEventListener('pointermove', onMove); window.removeEventListener('resize', onResize); });

      // ---- hold freezes the scene (CSS + local clock), pointer tilt stays alive
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));

      measure();
      dateEl.textContent = fmtDate(reduced ? 0 : T.back);
      lastDay = reduced ? 0 : T.back;
      // the 8 phase icons (8 GL renders + PNG encodes) are built after the wipe has covered, not during it:
      // the strip only shows from ~3.4 s, and a long task at t = 0 stutters the circle wipe on mid phones
      whenReady(() => {
        lastP = -1; step(lt);
        ctx.later(() => {
          const ic = makeIcons();
          icons.forEach((n, i) => { n.style.backgroundImage = `url(${ic[i]})`; });
        }, R.icons ? 0 : 1100);
      });
      step(0);

      ctx.frame((dt) => {
        if (!ctx.holding) { lt += dt; step(lt); }
        // tilt (time-based sway on the local clock + pointer target)
        const ts = lt / 1000;
        let ty = 3.4 * Math.sin(2 * Math.PI * ts / 23);
        let tx = 1.8 * Math.sin(2 * Math.PI * ts / 31 + 1.3);
        if (hasPtr) { ty += (0.5 - px) * 4; tx += (py - 0.5) * 3; }
        if (reduced) { ty = 0; tx = 0; }
        const k = 1 - Math.pow(1 - 0.06, dt / 16.67);
        ry += (ty - ry) * k; rx += (tx - rx) * k;
        tilt.style.transform = `perspective(230cqw) translate3d(${(ry * 0.513).toFixed(3)}cqw,0,0) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      });
    },
  });
})();
