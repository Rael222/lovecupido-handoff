/* Love Cupido · stories · s07 "あの夜の月" (和 edition: 月見)
   和: moon-viewing — the WebGL moon (lit as seen from Japan, phase from d.dayOne.instant) beside the phase
   name set vertically in Mincho (下弦の月 + kana), susuki grass swaying in silhouette and a 三方 of 月見団子
   in the foreground, dates rolling back in Japanese, full moons counted since.
   (original notes:)
   A data começa 30 dias depois do dia 1 e volta dia por dia (um tique por dia): a lua passa por um ciclo
   inteiro e pousa na fase exata daquela noite. Só então a resposta aparece (título letra a letra, %,
   contagem de luas cheias, anel na fase do dia 1, palavras-fantasma ao fundo).
   Lua: textura própria (assets/stories/s07-moon.webp) iluminada em WebGL (terminador suave com relevo,
   luz da Terra no lado escuro, escurecimento da borda); fallback em Canvas 2D.
   Tempo: um relógio local que só anda quando a cena não está segurada (hold) nem pausada; o CSS da cena
   pausa junto (classe .is-held), então o JS e as entradas em CSS nunca se desencontram. */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    title: 'あの夜の月',
    kicker: 'はじまりの夜の、月',
    head: (wd, city, part) => (part === '日' ? `${wd}、${city}の空に` : `${wd}の${part || '夜'}、${city}の空に`),
    facts: (pct) => `${pct}%`,
    factsUnit: 'の月あかり',
    since: (n) => (n > 0 ? `あれから、ふたりで迎えた満月は${n}回。` : 'ふたりではじめての満月は、もうすぐ。'),
    aria: (date, name, kana, pct) => `${date}の夜の月。${name}（${kana}）、${pct}%が光っていた。`,
  };
  // the 8 traditional names, in the order of the phase strip (0 = new moon); same list as data.js
  const MOON_NAMES = ['新月', '三日月', '上弦の月', '十三夜', '満月', '寝待月', '下弦の月', '有明月'];
  const MOON_KANA = ['しんげつ', 'みかづき', 'じょうげんのつき', 'じゅうさんや', 'まんげつ', 'ねまちづき', 'かげんのつき', 'ありあけづき'];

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

  const R = { img: null, ready: false, gl: null, cv: null, u: null, failed: false, icons: null, iconsSouth: null, south: false, waiters: [] };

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

  // draws the moon of phase p (0..1) into a 2D canvas (size px). south = mirrored lighting (lit right when waning)
  function drawMoon(out, p, sizePx) {
    const x = out.getContext('2d');
    if (!R.ready && !R.failed) { x.clearRect(0, 0, out.width, out.height); return; }
    const gl = R.failed ? null : initGL();
    const th = 2 * Math.PI * p;
    if (gl) {
      if (R.cv.width !== sizePx) { R.cv.width = R.cv.height = sizePx; }
      gl.viewport(0, 0, sizePx, sizePx);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(R.u.L, (R.south ? -1 : 1) * Math.sin(th), 0.0, -Math.cos(th));   // seen from Japan (north): waxing lit on the right; south sky mirrored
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
    // dark half: northern hemisphere -> waxing lit on the right, so the dark half is on the left
    const darkRight = R.south ? waxing : !waxing;   // southern sky (buyer gift, d.n.dayOne.moon.litSide): mirrored
    x.arc(r, r, r + 1, -Math.PI / 2, Math.PI / 2, !darkRight);
    x.ellipse(r, r, Math.abs(k) * r, r + 1, 0, Math.PI / 2, -Math.PI / 2, (k > 0) !== darkRight);
    x.fill(); x.filter = 'none';
    const g = x.createRadialGradient(r, r, r * 0.62, r, r, r);
    g.addColorStop(0, 'rgba(10,14,40,0)'); g.addColorStop(1, 'rgba(10,14,40,.28)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.restore();
  }

  function makeIcons() {
    const key = R.south ? 'iconsSouth' : 'icons';
    if (R[key]) return R[key];
    const c = document.createElement('canvas'); c.width = c.height = 72;
    const list = [];
    for (let i = 0; i < 8; i++) { drawMoon(c, i / 8, 72); list.push(c.toDataURL('image/png')); }
    R[key] = list;
    return list;
  }

  if (/[?&]moon2d=1/.test(location.search)) R.noGL = true;   // teste do fallback 2D
  loadTex();

  /* ------------------------------------------------------------------ helpers */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function facts(d) {
    const start = d.start, inst = (d.dayOne && d.dayOne.instant) || start;   // the real instant of 21:30 JST
    const ph = moonPhase(inst);
    const dm = d.n && d.n.dayOne && d.n.dayOne.moon;
    let idx = dm ? MOON_NAMES.indexOf(dm.name) : -1;
    if (idx < 0) idx = Math.round(ph.p * 8) % 8;
    const pct = dm && dm.illumination != null ? dm.illumination : Math.round(ph.f * 100);
    const dd = `${start.getMonth() + 1}/${start.getDate()}`;
    // southern sky: waxing lit on the left (adapter: litSide/southern); Japan and the demo stay northern
    const south = !!(dm && dm.southern === true);
    return { south, ph, idx, pct, dd, name: (dm && dm.name) || MOON_NAMES[idx], kana: (dm && dm.kana) || MOON_KANA[idx], moons: (d.n && d.n.moons) || 0, inst };
  }

  /* 月見 foreground: susuki (pampas grass) in silhouette + a 三方 of 月見団子. World 390 x 250, seeded. */
  function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e6) / 1e6; }; }
  function susukiSVG() {
    const r = rng(20230314), f = (v) => v.toFixed(1), H = 300;
    const stalk = (bx, ang, len, lean, k) => {
      const a = ang * RAD, x1 = bx + Math.cos(a) * len, y1 = H + Math.sin(a) * len;
      const cx = bx + Math.cos(a) * len * 0.55 - lean * 0.35, cy = H + Math.sin(a) * len * 0.5;
      let g = `<path d="M${f(bx)},${H} Q${f(cx)},${f(cy)} ${f(x1)},${f(y1)}" stroke-width="${f(1 + r() * 0.5)}" fill="none"/>`;
      // plume: a soft body along the top quarter of the stem, then loose drooping strands toward the lean side
      const at = (t) => { const mt = 1 - t; return [mt * mt * bx + 2 * mt * t * cx + t * t * x1, mt * mt * H + 2 * mt * t * cy + t * t * y1]; };
      const body = []; for (let i = 0; i <= 8; i++) { const q = at(0.74 + 0.26 * i / 8); body.push(f(q[0] + (lean >= 0 ? 1.6 : -1.6)) + ',' + f(q[1] + 1.5)); }
      g += `<polyline points="${body.join(' ')}" stroke-width="${f(2.2 + r() * 1.1)}" fill="none" opacity=".85"/>`;
      const n = 24 + Math.floor(r() * 10);
      for (let i = 0; i < n; i++) {
        const t = 0.68 + 0.32 * (i / n), [px, py] = at(t);
        const sl = 12 + r() * 20 * (1.25 - (t - 0.68)), dir = (lean >= 0 ? 1 : -1) * (0.2 + r() * 0.95) * (r() < 0.18 ? -0.6 : 1);
        const ex = px + dir * sl, ey = py + sl * (0.6 + r() * 0.55);
        g += `<path d="M${f(px)},${f(py)} Q${f(px + dir * sl * 0.7)},${f(py - 2 + r() * 3)} ${f(ex)},${f(ey)}" stroke-width="${f(0.6 + r() * 0.7)}" fill="none" opacity="${(0.75 + r() * 0.25).toFixed(2)}"/>`;
      }
      const d = (4.5 + r() * 3).toFixed(2), am = (1.1 + r() * 1.3).toFixed(2), dl = (-r() * 6).toFixed(2);
      return `<g class="st07-sw" style="transform-origin:${f(bx)}px ${H}px;--sd:${d}s;--sa:${am}deg;--sdl:${dl}s">${g}</g>`;
    };
    const blade = (bx, ang, len, w) => {
      const a = ang * RAD, x1 = bx + Math.cos(a) * len, y1 = H + Math.sin(a) * len * 0.62;
      const side = Math.cos(a) >= 0 ? 1 : -1, cx = bx + Math.cos(a) * len * 0.25, cy = H - len * 0.62;
      return `<path d="M${f(bx - w)},${H} Q${f(cx)},${f(cy)} ${f(x1 + side * 8)},${f(y1 + 6)} Q${f(cx + side * w * 1.4)},${f(cy + w * 3)} ${f(bx + w)},${H} Z"/>`;
    };
    const clump = (bx, n, spread, lens, leanSign) => {
      let g = '';
      for (let i = 0; i < 6; i++) g += blade(bx + (r() - 0.5) * 14, -90 + (r() - 0.5) * 120, 70 + r() * 70, 1.6 + r() * 1.6);
      for (let i = 0; i < n; i++) {
        const ang = -90 + (i / (n - 1) - 0.5) * spread + (r() - 0.5) * 8;
        g += stalk(bx + (r() - 0.5) * 10, ang, lens[0] + r() * (lens[1] - lens[0]), leanSign * (6 + r() * 14), i);
      }
      return g;
    };
    const left = clump(58, 7, 46, [200, 292], 1) + clump(128, 4, 30, [130, 196], 1);
    const right = clump(356, 5, 34, [150, 226], -1);
    // 三方 (sanpo) with fifteen dango, stacked 9 · 4 · 1 seen from the front as 3 · 2 · 1
    const sx = 262, base = H;
    const dango = [[-12.4, 0], [0, 0], [12.4, 0], [-6.2, 1], [6.2, 1], [0, 2]].map(([dx, row]) =>
      `<circle cx="${f(sx + dx)}" cy="${f(base - 31 - row * 10.6)}" r="6.4" fill="url(#st07-dg)"/>`).join('');
    const sanpo = `<g class="st07-sanpo">
        <path d="M${sx - 17},${base} L${sx - 13},${base - 17} L${sx + 13},${base - 17} L${sx + 17},${base} Z" class="st07-wood"/>
        <path d="M${sx - 5.5},${base} A5.5 5.5 0 0 1 ${sx + 5.5},${base}" fill="#05081A" opacity=".55"/>
        <path d="M${sx - 26},${base - 17} L${sx + 26},${base - 17} L${sx + 23},${base - 24} L${sx - 23},${base - 24} Z" class="st07-wood"/>
        <path d="M${sx - 23},${base - 24} L${sx + 23},${base - 24}" class="st07-rim"/>
        <path d="M${sx - 19},${base - 24.5} L${sx + 19},${base - 24.5} L${sx + 14},${base - 26} L${sx - 14},${base - 26} Z" fill="#E9E1CC" opacity=".85"/>
        ${dango}
      </g>`;
    // 鳥居 on the far hill, behind the susuki: a small shrine gate standing against the moon (LCKit.torii)
    const torii = window.LCKit && LCKit.torii ? LCKit.torii({ cls: 'st07-torii' }).replace('<svg ', `<svg x="144" y="${H - 62}" width="56" height="49" `) : '';
    return `<svg class="st07-grass" viewBox="0 0 390 ${H}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs><radialGradient id="st07-dg" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#FBF6E8"/><stop offset=".65" stop-color="#E4DAC2"/><stop offset="1" stop-color="#B9AE95"/></radialGradient></defs>
      <path class="st07-hill" d="M0,${H - 14} C70,${H - 26} 150,${H - 18} 230,${H - 12} C300,${H - 7} 350,${H - 16} 390,${H - 20} L390,${H} L0,${H} Z"/>
      ${torii}
      <g class="st07-ink" stroke-linecap="round">${left}${right}</g>
      ${sanpo}
    </svg>`;
  }

  LCStories.define('s07', {
    title: COPY.title,
    duration: 7000,
    bg: '#1B2A4E', ink: '#ECE8F5', tone: 'light',
    kitTone: 'navy',

    html(d) {
      const F = facts(d);
      const wd = (d.n && d.n.dayOne && d.n.dayOne.weekday) || '';
      const city = (d.couple && d.couple.city) || '東京';
      R.south = F.south;
      // part of day of day one (buyer gift: from the start time; no time → 日); the demo is 21:30, 夜
      const h = d.start.getHours();
      const part = !d.custom ? '夜' : !(d.dayOne && d.dayOne.time) ? '日' : h >= 4 && h < 11 ? '朝' : h >= 11 && h < 17 ? '昼' : h >= 17 && h < 19 ? '夕方' : '夜';
      const from = new Date(d.start.getTime() + T.back * DAY);
      const rows = [];
      const rowText = (F.name + '　').repeat(6);
      for (let k = 0; k < 6; k++) {
        rows.push(`<div class="st07-row${k % 2 ? ' is-rev' : ''}" style="--o:${-((k * 3.7) % 10).toFixed(1)}em"><div class="st07-rt"><span>${rowText}</span><span>${rowText}</span></div></div>`);
      }
      const icons = [];
      for (let i = 0; i < 8; i++) {
        icons.push(`<i class="st07-ic" style="--i:${i}"></i>`);
        if (i < 7) icons.push(`<s class="st07-hl" style="--i:${i}"></s>`);
      }
      return `
      <div class="st07-sky" aria-hidden="true"></div>
      <div class="st07-in">
        <div class="st07-ghost k-fade" aria-hidden="true">${rows.join('')}</div>
        <div class="st07-stars" aria-hidden="true">${[[8, 14], [22, 6], [41, 11], [57, 4], [71, 16], [88, 9], [93, 30], [14, 33], [64, 27], [35, 24]].map(([x, y], i) =>
          `<i style="left:${x}%;top:${y}%;--s:${(0.5 + (i * 37 % 10) / 14).toFixed(2)}"><b class="wa-glow" style="--t:${(2.6 + (i * 53 % 17) / 7).toFixed(2)}s;--k-phase:${(-(i * 71 % 23) / 7).toFixed(2)}s"></b></i>`).join('')}</div>
        <p class="k-kicker st07-k k-up">${esc(part === '夜' ? COPY.kicker : `はじまりの${part}の、月`)}</p>
        <div class="st07-moon" data-wipe-origin>
          <div class="st07-tilt">
            <div class="st07-riseY"><div class="st07-riseS"><div class="st07-thump">
              <canvas class="st07-cv" role="img" aria-label="${esc(COPY.aria(d.fmt.long(d.start), F.name, F.kana, F.pct).replace('の夜の月', `の${part}の月`))}"></canvas>
            </div></div></div>
          </div>
        </div>
        <div class="st07-name" aria-hidden="true">
          <h2 class="st07-title wa-tate k-chars wa-sumi">${LCKit.wordsHTML(F.name, { chars: true })}</h2>
          <p class="st07-kana wa-tate wa-tate-in" style="--d:3500ms;--k-dur:1100ms">${esc(F.kana)}</p>
        </div>
        <div class="st07-mist" aria-hidden="true"><i class="wa-mist"></i></div>
        ${susukiSVG()}
        <div class="st07-info">
          <p class="k-kicker k-kicker--over st07-head k-up">${esc(COPY.head(wd, city, part))}</p>
          <p class="st07-facts k-up"><b>${esc(COPY.facts(F.pct))}</b><span>${esc(COPY.factsUnit)}</span></p>
          <p class="st07-date k-up" aria-live="off">${esc(d.fmt.longWd(from))}</p>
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
      R.south = F.south;
      const reduced = !!ctx.reduced;
      const cv = el.querySelector('.st07-cv');
      const tilt = el.querySelector('.st07-tilt');
      const dateEl = el.querySelector('.st07-date');
      const curs = el.querySelectorAll('.st07-cur');
      const icons = el.querySelectorAll('.st07-ic');
      const rowsEl = el.querySelectorAll('.st07-rt');
      const stage = ctx.stage || el;
      const start = d.start, inst = F.inst;   // dates count on the wall clock, the sky on the real instant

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
      const ageAt = (rem) => moonPhase(new Date(inst.getTime() + rem * DAY)).p;
      const fmtDate = (k) => d.fmt.longWd(new Date(start.getTime() + k * DAY));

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
        if (!revealed && t >= (reduced ? T.R * 0.35 : T.R)) { revealed = true; if (!reduced) ctx.sfx('shimmer'); }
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
        }, R[R.south ? 'iconsSouth' : 'icons'] ? 0 : 1100);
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
