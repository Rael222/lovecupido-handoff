/* Love Cupido · stories · s29 "찰떡 커플 클럽" (회원증: 다홍 비단 끈 + 매듭, 단청 머리띠, 한지 카드, 무궁화 금박 인장)
   A carteirinha de sócios cai do alto presa num cordão, estica o cordão, balança e vai assentando; o selo
   dourado bate em cima dela (e o tranco se vê no balanço); depois o texto conta que clube é esse.
   O cordão é físico: corpo rígido (a carteirinha) pendurado por um cordão inextensível (|pivô - âncora| <= L),
   parâmetros ajustados à curva medida na referência (queda ~540 u/s², balanço ±24° -> ±5° em 3,5 s, T ~0,9 s).
   Arraste a carteirinha: o ponto agarrado segue o dedo (mola), ela gira em torno do mosquetão e, ao soltar,
   balança de volta. O desenho do cordão é uma corrente de Verlet só visual (afrouxa e embola quando sobra).
   Unidades: "u" = 1cqw de um palco 390 px (a "plataforma" .c29-rig é escalada para caber em telas baixas).
   Tempo: só ctx.frame (para no pause; no hold continua, como na referência). */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (한국어, 반말 · 하린이 도윤에게) */
  const COPY = {
    title: '찰떡 커플 클럽',
    kicker: '가입을 축하해!',
    head: '우리, 오늘부로 정식 회원',
    display: (name) => String(name),           // '찰떡 커플 클럽' (한 줄; 길면 keep-all 로 어절 단위 줄바꿈)
    body: (tempo) => `${tempo}째, 매일 같은 사람을 골랐어.\n그래서 이 회원증엔 유효기간이 없어.`,
    chip: (dias) => `가입 ${dias}일째`,
    tap: '회원증 밖을 탭하면 다음으로 →',
    hint: '회원증을 당겨 봐',
    band: '회원증',
    since: '가입일', number: '회원번호', grade: '등급', expires: '유효기간',
    ribbon: (club, names) => `${club}   ·   ${names}   ·   `,
    seal: (y) => `찰떡 커플 클럽 ✦ ${y}년부터 ✦ 평생회원 ✦ `,
    // a buyer's club: its own name and the couple's initials around the seal
    sealC: (club, ini, y, valid) => `${club} ✦ ${ini} ✦ ${y}년부터 ✦ ${valid === '평생' ? '평생회원' : valid} ✦ `,
    cardLabel: (club, names, since, grade, valid) => `${club} 회원증: ${names}, 가입일 ${since}, 등급 ${grade}, 유효기간 ${valid}. 끌어서 흔들어 봐.`,
  };

  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;
  const PHOTO = { file: 'p01-retrato.webp', focus: '50% 40%' };

  /* ------------------------------------------------------------------ geometry (u) and physics (fitted) */
  const G = {
    A: [49.85, -10.26],      // âncora do cordão (acima do palco)
    L: 71,                   // comprimento do cordão: pivô em repouso em y 60.8
    cardW: 75.9, cardH: 47.95, cardTop: 5.3, // carteirinha 296x187 px a 390, pendurada logo abaixo do mosquetão
    hintBottom: 122.4,       // base da dica "puxe" (o que precisa caber acima do texto)
    cardTopY: 66.1,
  };
  const PHYS = {             // ajuste conjunto (entrada + arrasto) contra a referência, ver notes.md
    g: 577.6, dc: 10.9, I: 0.2412 * ((76 * 76 + 47.5 * 47.5) / 12), ld: 0.9955, ad: 1.0725, rest: 0.0265,
    // estado inicial (t = 69 ms): pivô (54.6, 26.1) caindo; v (-15.4, 26.5) u/s; 10.3°, -114°/s
    x0: 54.61, y0: 26.1, vx0: -15.4, vy0: 26.54, th0: 10.3, w0: -113.7, t0: 69,
    sealAt: 1880, sealJ: [6.83, -8.92],               // tranco do selo (impulso no canto de cima, à direita)
    breeze: 0.9,                                   // brisa de repouso (graus de amplitude, ~3.7 s)
    joint: { k: 900, c: 54, fmax: 3000, tq: 0.4, ak: 1300, ac: 52, lead: 0.7 },          // mola do dedo
  };
  const T = { kicker: 1100, head: 1120, display: 1500, seal: 1730, body: 1900, foot: 2120, hint: 3200 };
  const D2R = Math.PI / 180;
  let uid = 0;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // rough width in em (Hangul/CJK 1, Latin/digits/space ~.58) -> an inline font-size that keeps a nowrap line inside its room (cqw)
  const emW = (t) => Array.from(String(t)).reduce((w, c) => w + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/.test(c) ? 1 : .58), 0);
  const fitStyle = (t, base, room) => { const w = emW(t) * base; return w > room ? ` style="font-size:${(base * room / w).toFixed(2)}cqw"` : ''; };
  const first = (t) => String(t || '').trim().split(/\s+/)[0];

  /* ------------------------------------------------------------------ rope path (smooth through points) */
  function ropeD(P) {
    let d = `M${P[0][0].toFixed(2)} ${P[0][1].toFixed(2)}`;
    for (let i = 1; i < P.length - 1; i++) {
      const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2;
      d += ` Q${P[i][0].toFixed(2)} ${P[i][1].toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
    }
    const e = P[P.length - 1];
    return d + ` L${e[0].toFixed(2)} ${e[1].toFixed(2)}`;
  }
  const straight = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / (n - 1), a[1] + (b[1] - a[1]) * i / (n - 1)]);

  /* ------------------------------------------------------------------ art (svg, nossa) */
  function guilloche() {
    // linhas onduladas de segurança (duas senoides somadas, fase deslocada por linha)
    let p = '';
    for (let i = 0; i < 11; i++) {
      const y0 = 30 + i * 15.5;
      let d = '';
      for (let x = 0; x <= 320; x += 5) {
        const y = y0 + 4.2 * Math.sin(x / 23 + i * 0.9) + 2.4 * Math.sin(x / 9.5 - i * 1.7);
        d += (x ? ' L' : 'M') + x + ' ' + y.toFixed(1);
      }
      p += `<path d="${d}"/>`;
    }
    return `<svg class="c29-gui" viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true">${p}</svg>`;
  }
  function clipSVG(id) {
    return `<svg class="c29-clip" viewBox="0 0 40 30" aria-hidden="true">
      <defs><linearGradient id="${id}-m" x1="0" x2="1"><stop offset="0" stop-color="#8B8698"/><stop offset=".42" stop-color="#F4F1F8"/><stop offset=".6" stop-color="#CFCAD8"/><stop offset="1" stop-color="#77728A"/></linearGradient></defs>
      <ellipse cx="20" cy="4.6" rx="5.2" ry="4.4" fill="none" stroke="#0E0C13" stroke-width="4.6"/>
      <ellipse cx="20" cy="4.6" rx="5.2" ry="4.4" fill="none" stroke="url(#${id}-m)" stroke-width="2.2"/>
      <rect x="16.6" y="8" width="6.8" height="5" rx="1.6" fill="url(#${id}-m)" stroke="#0E0C13" stroke-width="1.6"/>
      <path d="M11.5 12.6 h17 l-1.6 14.2 q-.3 1.8 -2.2 1.8 h-9.4 q-1.9 0 -2.2 -1.8 z" fill="url(#${id}-m)" stroke="#0E0C13" stroke-width="2"/>
      <rect x="15" y="17.2" width="10" height="3.2" rx="1.6" fill="#0E0C13" opacity=".55"/>
      <circle cx="20" cy="24.2" r="1.3" fill="#0E0C13" opacity=".5"/>
    </svg>`;
  }
  // 금박 인장: 둘레 글씨 + 가운데 무궁화 (LCKit.kr.svg.mugunghwa, 중첩 svg) + 다홍 '찰떡' 도장 리본
  function sealSVG(id, year, mg, grade, sealText) {
    const r = 81, tl = (2 * Math.PI * r * 0.985).toFixed(1);
    const adj = sealText && emW(sealText) > emW(COPY.seal(year)) + 2 ? 'spacingAndGlyphs' : 'spacing';   // long club names: squeeze the glyphs too
    const flower = mg ? mg.replace(/^<svg([^>]*)>/, '<svg x="53" y="45" width="94" height="94" viewBox="-50 -50 100 100" class="c29-seal__mg">') : '';
    return `<svg viewBox="0 0 200 200" aria-hidden="true">
      <defs><path id="${id}-r" d="M100 100 m-${r} 0 a${r} ${r} 0 1 1 ${2 * r} 0 a${r} ${r} 0 1 1 -${2 * r} 0"/></defs>
      <circle cx="100" cy="100" r="97" fill="rgba(0,0,0,.28)" transform="translate(4 7)"/>
      <circle cx="100" cy="100" r="97" class="c29-seal__disc"/>
      <circle cx="100" cy="100" r="91" fill="none" class="c29-seal__dots"/>
      <text class="c29-seal__txt"><textPath href="#${id}-r" textLength="${tl}" lengthAdjust="${adj}">${esc(sealText || COPY.seal(year))}</textPath></text>
      <circle cx="100" cy="100" r="66" class="c29-seal__core"/>
      <circle cx="100" cy="100" r="60" fill="none" class="c29-seal__ring"/>
      ${flower}
      <g transform="rotate(-6 100 140)">
        <rect x="70" y="128" width="60" height="24" rx="4" class="c29-seal__tag"/>
        <text x="100" y="146.5" text-anchor="middle" class="c29-seal__chal"${emW(grade) > 3.4 ? ' textLength="52" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(grade)}</text>
      </g>
    </svg>`;
  }
  const handSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.6a1.6 1.6 0 0 1 3.2 0V10m0-.6V4.4a1.6 1.6 0 0 1 3.2 0V10m0-.4V6a1.6 1.6 0 0 1 3.2 0v7.4c0 4.3-3 7.6-7.1 7.6h-.6c-2.3 0-3.7-.8-5-2.3l-3-3.5a1.6 1.6 0 0 1 2.3-2.2L9 14.4V7.6a1.6 1.6 0 0 1 3.2 0"/></svg>';

  /* ------------------------------------------------------------------ physics */
  function makeCard(o) {
    const s = { c: [0, 0], v: [0, 0], th: 0, w: 0, drag: null, I: o.I };
    s.r = () => [o.dc * Math.sin(s.th), -o.dc * Math.cos(s.th)];
    s.pivot = () => { const r = s.r(); return [s.c[0] + r[0], s.c[1] + r[1]]; };
    s.setPivot = (px, py, th) => { s.th = th; const r = s.r(); s.c = [px - r[0], py - r[1]]; };
    s.setPivotVel = (vx, vy, w) => { s.w = w; const r = s.r(); s.v = [vx + w * r[1], vy - w * r[0]]; };
    s.impulse = (jx, jy, lx, ly) => {
      const cs = Math.cos(s.th), sn = Math.sin(s.th), rg = [lx * cs - ly * sn, lx * sn + ly * cs];
      s.v[0] += jx; s.v[1] += jy; s.w += (rg[0] * jy - rg[1] * jx) / s.I;
    };
    s.step = (dt, tau) => {
      s.v[1] += o.g * dt;
      s.w += tau * dt / s.I;
      const ld = Math.exp(-o.ld * dt), ad = Math.exp(-o.ad * dt);
      s.v[0] *= ld; s.v[1] *= ld; s.w *= ad;
      if (s.drag) {
        const d = s.drag, cs = Math.cos(s.th), sn = Math.sin(s.th);
        const rg = [d.local[0] * cs - d.local[1] * sn, d.local[0] * sn + d.local[1] * cs];
        const gp = [s.c[0] + rg[0], s.c[1] + rg[1]];
        const vg = [s.v[0] - s.w * rg[1], s.v[1] + s.w * rg[0]];
        let F = [d.k * (d.tx - gp[0]) - d.c * vg[0], d.k * (d.ty - gp[1]) - d.c * vg[1]];
        const fm = Math.hypot(F[0], F[1]); if (fm > d.fmax) F = [F[0] * d.fmax / fm, F[1] * d.fmax / fm];
        s.v[0] += F[0] * dt; s.v[1] += F[1] * dt;
        s.w += (d.tq == null ? 1 : d.tq) * (rg[0] * F[1] - rg[1] * F[0]) / s.I * dt;   // tq < 1: quem gira é a mira
        if (d.ak) {
          // a mão também "mira": a linha pivô→ponto pego segue o dedo e passa um pouco dele
          // (o cordão segura o pivô perto do centro, então a carteirinha gira mais que a corda, como na referência)
          const pr = s.r(), fx = d.tx - (s.c[0] + pr[0]), fy = d.ty - (s.c[1] + pr[1]);
          if (fx * fx + fy * fy > 16) {
            const beta = Math.atan2(-d.local[0], d.local[1] + o.dc);
            const tf = Math.atan2(-fx, fy);
            let e = tf + d.lead * Math.sin(tf) - (s.th + beta);
            e = Math.atan2(Math.sin(e), Math.cos(e));
            const wt = Math.max(0, Math.min(1, (Math.cos(tf) + 0.3) / 1.3));   // dedo acima do pivô: sem mira, ela vira e cai
            s.w += wt * (d.ak * e - d.ac * s.w) * dt;
          }
        }
      }
      s.c[0] += s.v[0] * dt; s.c[1] += s.v[1] * dt; s.th += s.w * dt;
      // cordão inextensível no pivô
      const r = s.r(), p = [s.c[0] + r[0], s.c[1] + r[1]];
      const dx = p[0] - G.A[0], dy = p[1] - G.A[1], dd = Math.hypot(dx, dy);
      if (dd > G.L) {
        const n = [dx / dd, dy / dd], rn = r[0] * n[1] - r[1] * n[0], k = 1 + rn * rn / s.I;
        const lam = -(dd - G.L) / k;
        s.c[0] += n[0] * lam; s.c[1] += n[1] * lam; s.th += rn * lam / s.I;
        const vp = [s.v[0] - s.w * r[1], s.v[1] + s.w * r[0]], vn = vp[0] * n[0] + vp[1] * n[1];
        if (vn > 0) { const j = -(1 + o.rest) * vn / k; s.v[0] += n[0] * j; s.v[1] += n[1] * j; s.w += rn * j / s.I; }
      }
    };
    return s;
  }

  // corrente visual do cordão (Verlet, só estica até o comprimento: afrouxa quando sobra)
  function makeRope(n, pivot) {
    const pts = [], seg = G.L / (n - 1);
    // começa embolado entre a âncora e o pivô (como um cordão recolhido), em zigue-zague leve
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const x = G.A[0] + (pivot[0] - G.A[0]) * f + (i % 2 ? 0.35 : -0.35) * (i && i < n - 1 ? 1 : 0);
      const y = G.A[1] + (pivot[1] - G.A[1]) * f;
      pts.push({ x, y, px: x, py: y });
    }
    return {
      pts, seg,
      step(dt, pv) {
        const g = 260 * dt * dt, damp = 0.985;
        for (let i = 1; i < n - 1; i++) {
          const p = pts[i], vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
          p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
        }
        const a = pts[0], b = pts[n - 1];
        a.x = a.px = G.A[0]; a.y = a.py = G.A[1];
        b.px = b.x; b.py = b.y; b.x = pv[0]; b.y = pv[1];
        for (let it = 0; it < 14; it++) {
          for (let i = 0; i < n - 1; i++) {
            const p = pts[i], q = pts[i + 1], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
            if (d <= seg || d === 0) continue;
            const diff = (d - seg) / d;
            const wp = i === 0 ? 0 : 0.5, wq = i + 1 === n - 1 ? 0 : 0.5, sum = wp + wq || 1;
            p.x += dx * diff * wp / sum; p.y += dy * diff * wp / sum;
            q.x -= dx * diff * wq / sum; q.y -= dy * diff * wq / sum;
          }
        }
      },
      list() { return pts.map((p) => [p.x, p.y]); },
    };
  }

  /* ------------------------------------------------------------------ story */
  LCStories.define('s29', {
    title: COPY.title,
    duration: 0,
    bg: '#3C2050', ink: '#F6DFA8', tone: 'light',
    controls: 'min', bgTap: true,
    kitTone: 'plum',

    html(d) {
      const K = window.LCKit, nf = (d.fmt && d.fmt.nf) || ((n) => Number(n).toLocaleString('ko-KR'));
      const id = 'c29-' + (++uid);
      const ymd = d.n.ymd, pl = d.fmt.plural;
      // "3년 8개월"; a young club: "8개월", "45일" (never "0년" / "0개월")
      const tempo = ymd.y && ymd.m ? `${pl(ymd.y, '년')} ${pl(ymd.m, '개월')}` : ymd.y ? pl(ymd.y, '년')
        : (ymd.m || !d.custom) ? pl(Math.max(1, ymd.m), '개월') : pl(Math.max(1, d.n.dDay || d.n.days || 1), '일');
      const club = d.club || {};
      const clubName = String(club.name || '').trim() || COPY.title;
      const since = club.since || d.fmt.short(d.start);
      const ini = (d.couple.initials || []).join('');
      const num = (club.number || (`${ini || 'NO'}-` + d.fmt.short(d.start).replace(/\./g, ''))).replace(/^N[ºo°]\.?\s*/i, '');
      const grade = club.category || '찰떡궁합';
      const valid = club.validity || '평생';
      const year = d.start.getFullYear();
      const names = d.couple.names;
      // the card is small: long names keep the first names (full names stay on the cord and in the label)
      const cardNames = d.custom && emW(names) > 9 && d.couple.a && d.couple.b ? `${first(d.couple.a)} & ${first(d.couple.b)}` : names;
      const sealText = d.custom ? COPY.sealC(clubName, (d.couple.initials || []).join(' & '), year, valid) : '';
      const photo = d.custom && d.photos && d.photos.casal
        ? { src: d.photos.casal.src, focus: d.photos.casal.focus || '50% 40%' } : { src: PH + PHOTO.file, focus: PHOTO.focus };
      // the second line of the text: the buyer's club line when there is one
      const line2 = d.custom && String(club.line || '').trim();
      const body = line2 ? `${tempo}째, 매일 같은 사람을 골랐어.\n${line2}` : COPY.body(tempo);
      const words = (s) => (K ? K.wordsHTML(s) : esc(s).replace(/\n/g, '<br>'));
      const rest = straight(G.A, [G.A[0], G.A[1] + G.L], 22);
      return `
        <div class="k-scene tone-plum c29">
          <i class="c29-probe" aria-hidden="true"></i>
          <div class="c29-glow" aria-hidden="true"></div>
          <div class="c29-rig">
            <svg class="c29-rope" viewBox="0 -40 100 280" preserveAspectRatio="none" aria-hidden="true">
              <defs><path id="${id}-rope" d="${ropeD(rest)}"/></defs>
              <path class="c29-rope__out" d="${ropeD(rest)}"/>
              <path class="c29-rope__gold" d="${ropeD(rest)}"/>
              <text class="c29-rope__txt" dy=".95"><textPath href="#${id}-rope" startOffset="2">${esc(COPY.ribbon(clubName, names).repeat(4))}</textPath></text>
            </svg>
            <div class="c29-hanger" style="transform: translate(${G.A[0]}cqw, ${G.A[1] + G.L}cqw) rotate(0deg)">
              <div class="c29-dip">
                <i class="c29-knot" aria-hidden="true">${K ? K.kr.svg.knot : ''}</i>
                ${clipSVG(id)}
                <div class="c29-tilt" data-nonav tabindex="0" role="button" aria-label="${esc(COPY.cardLabel(clubName, names, since, grade, valid))}">
                  <div class="c29-card k-shimmer">
                    ${guilloche()}
                    <i class="c29-wm" aria-hidden="true">${K ? K.kr.svg.mugunghwa : ''}</i>
                    <div class="c29-band"><span class="c29-slot"></span><span class="c29-band__k"${d.custom ? fitStyle(clubName + ' ' + COPY.band, 2.75, 41) : ''}>${esc(clubName)} <b>${esc(COPY.band)}</b></span></div>
                    <div class="c29-photo"><img src="${esc(photo.src)}" alt="" draggable="false" style="object-position:${esc(photo.focus)}"></div>
                    <div class="c29-body">
                      <p class="c29-name"${d.custom ? fitStyle(cardNames, 7.4, 41) : ''}>${esc(cardNames)}</p>
                      <div class="c29-fields">
                        <div><p class="c29-lab">${esc(COPY.since)}</p><p class="c29-val">${esc(since)}</p></div>
                        <div><p class="c29-lab">${esc(COPY.number)}</p><p class="c29-val"${d.custom ? fitStyle(num, 3.5, 18) : ''}>${esc(num)}</p></div>
                        <div><p class="c29-lab">${esc(COPY.grade)}</p><p class="c29-val c29-val--k"${d.custom ? fitStyle(grade, 3.9, 19) : ''}>${esc(grade)}</p></div>
                        <div><p class="c29-lab">${esc(COPY.expires)}</p><p class="c29-val c29-val--k c29-val--red"${d.custom ? fitStyle(valid, 3.9, 19) : ''}>${esc(valid)}</p></div>
                      </div>
                    </div>
                    <span class="c29-holo" aria-hidden="true"></span>
                    <span class="c29-shine" aria-hidden="true"></span>
                  </div>
                  <div class="c29-seal"><i class="k-hit-ring c29-ring"></i><div class="c29-seal__in">${sealSVG(id, year, K ? K.kr.svg.mugunghwa : '', grade, sealText)}</div></div>
                </div>
              </div>
            </div>
            <p class="c29-hint" aria-hidden="true">${handSVG}<span>${esc(COPY.hint)}</span></p>
          </div>
          <div class="c29-stack">
            <p class="k-kicker k-kicker--ink k-up c29-kick" style="--d:${T.kicker}ms">${esc(COPY.kicker)}</p>
            <h2 class="k-head c29-head k-words" style="--wd:${T.head}ms;--ws:65ms" aria-label="${esc(COPY.head)}">${words(COPY.head)}</h2>
            <p class="k-title k-title--m c29-display k-spring-in" style="--d:${T.display}ms;--k-dur:1s">${esc(COPY.display(clubName)).replace('\n', '<br>')}</p>
            <p class="k-body c29-text k-up" style="--d:${T.body}ms">${esc(body).replace('\n', '<br>')}</p>
            <div class="c29-foot k-up" style="--d:${T.foot}ms">
              <span class="c29-chip k-glowpulse">${esc(COPY.chip(nf(d.n.dDay || d.n.days)))}</span>
              <span class="c29-tap">${esc(COPY.tap)}</span>
            </div>
          </div>
        </div>`;
    },

    enter(el, ctx) {
      const K = window.LCKit ? LCKit.init(ctx, el) : null;
      const stage = ctx.stage || el.parentElement;
      const rig = el.querySelector('.c29-rig');
      const hanger = el.querySelector('.c29-hanger');
      const tilt = el.querySelector('.c29-tilt');
      const card = el.querySelector('.c29-card');
      const svg = el.querySelector('.c29-rope');
      const ropePaths = svg.querySelectorAll('path');      // defs path, outline, gold
      const hint = el.querySelector('.c29-hint');
      const stack = el.querySelector('.c29-stack');
      const probe = el.querySelector('.c29-probe');
      const sealEl = el.querySelector('.c29-seal');
      if (K && !ctx.reduced) K.kr.petals(el.querySelector('.c29'), { n: 10, kind: 'mg', seed: 291, size: [1.8, 3.2], dur: [10, 16], z: 1 });
      if (K && !ctx.reduced) K.kr.bokeh(el.querySelector('.c29'), { n: 7, colors: ['rgba(242,190,60,.55)', 'rgba(244,182,198,.5)', 'rgba(216,199,232,.45)'], seed: 29, size: [6, 14] });

      /* -- fit the rig above the text (layout read once) */
      const W = el.clientWidth || 390, H = el.clientHeight || 844;
      const fs = Math.min(1, 0.5 * H / W);
      const ST = stack.offsetTop / W * 100;                       // topo do bloco de texto (cqw)
      const chrome = (probe.offsetHeight || 57) / W * 100;
      const limit = ST - 2.4 * fs, topMin = chrome + 1.2;
      let rs = fs, ry = 0;
      if (G.hintBottom * rs > limit) {
        ry = limit - G.hintBottom * rs;
        if (ry + G.cardTopY * rs < topMin) { rs = Math.min(fs, (limit - topMin) / (G.hintBottom - G.cardTopY)); ry = topMin - G.cardTopY * rs; }
      }
      rig.style.setProperty('--rs', rs.toFixed(4));
      rig.style.setProperty('--ry', ry.toFixed(3) + 'cqw');

      const body = makeCard(PHYS);
      const rope = makeRope(22, [G.A[0], G.A[1] + G.L]);
      let tilted = 0, held = false, touched = false, sealHit = false, tLocal = 0;

      const place = () => {
        const pv = body.pivot(), deg = body.th / D2R;
        hanger.style.transform = `translate(${pv[0].toFixed(3)}cqw, ${pv[1].toFixed(3)}cqw) rotate(${deg.toFixed(2)}deg)`;
        tilt.style.transform = `rotateY(${tilted.toFixed(2)}deg)`;
        card.style.setProperty('--holo', Math.max(0, Math.min(100, 50 + 1.37 * deg)).toFixed(1) + '%');
        const dd = ropeD(rope.list());
        for (const p of ropePaths) p.setAttribute('d', dd);
      };

      if (ctx.reduced) {
        // repouso direto (sem queda nem balanço); o arrasto continua funcionando
        body.setPivot(G.A[0], G.A[1] + G.L, 0);
        rope.pts.forEach((p, i) => { p.x = p.px = G.A[0]; p.y = p.py = G.A[1] + G.L * i / 21; });
        el.classList.add('is-rest');
      } else {
        body.setPivot(PHYS.x0, PHYS.y0, PHYS.th0 * D2R);
        body.setPivotVel(PHYS.vx0, PHYS.vy0, PHYS.w0 * D2R);
        tLocal = PHYS.t0 / 1000;
      }
      const pv0 = body.pivot();
      rope.pts.forEach((p, i) => {      // cordão recolhido entre a âncora e o pivô inicial
        const f = i / 21;
        p.x = p.px = G.A[0] + (pv0[0] - G.A[0]) * f + (i % 2 ? 0.45 : -0.45) * (i && i < 21 ? 1 : 0);
        p.y = p.py = G.A[1] + (pv0[1] - G.A[1]) * f;
      });
      place();

      /* -- simulation on the story clock (fixed 1/480 s substeps) */
      const DT = 1 / 480;
      let acc = -tLocal;                 // o estado inicial é o de t0: a simulação só começa quando o relógio chega lá
      ctx.frame((dt) => {
        acc += Math.min(0.05, Math.max(0, dt || 0) / 1000);
        let steps = 0;
        while (acc >= DT && steps < 40) {
          acc -= DT; steps++; tLocal += DT;
          if (!sealHit && !ctx.reduced && tLocal * 1000 >= PHYS.sealAt) {
            sealHit = true;
            body.impulse(PHYS.sealJ[0], PHYS.sealJ[1], 25, -20);
            el.classList.add('is-sealed');
            // payoff: 색동 ribbons fly off the seal as it slams (position read now, in stage %)
            if (K) {
              const r = el.getBoundingClientRect(), q = sealEl.getBoundingClientRect();
              if (r.width) LCKit.kr.burst(el.querySelector('.c29'), { x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%',
                y: ((q.top + q.height / 2 - r.top) / r.height * 100).toFixed(1) + '%', n: 26, kind: 'ribbon', spread: 30, ctx, seed: 29 });
            }
          }
          // brisa de repouso: torque senoidal muito leve (a carteirinha nunca fica morta)
          const tau = held || ctx.reduced ? 0 : -PHYS.breeze * D2R * 6 * Math.sin(tLocal * 2 * Math.PI / 3.7) * body.I;
          body.step(DT, tau);
          if (steps % 4 === 0) rope.step(DT * 4, body.pivot());
        }
        const target = held ? 0 : Math.max(-5, Math.min(5, -0.013 * body.w / D2R));
        tilted += (target - tilted) * (1 - Math.exp(-Math.max(0, dt || 0) / 120));
        place();
      });

      /* -- drag */
      const toRig = (e) => {
        const r = el.getBoundingClientRect(), u = r.width / 100;
        const xs = (e.clientX - r.left) / u, ys = (e.clientY - r.top) / u;
        return [50 + (xs - 50) / rs, (ys - ry) / rs];
      };
      let pid = null, downAt = 0, downXY = null, moved = false;
      tilt.addEventListener('pointerdown', (e) => {
        if (pid !== null) return;
        pid = e.pointerId; held = true; moved = false; downAt = ctx.t; downXY = [e.clientX, e.clientY];
        try { tilt.setPointerCapture(pid); } catch (_) { /* ok */ }
        const p = toRig(e), cs = Math.cos(body.th), sn = Math.sin(body.th);
        const dx = p[0] - body.c[0], dy = p[1] - body.c[1];
        body.drag = { local: [dx * cs + dy * sn, -dx * sn + dy * cs], tx: p[0], ty: p[1], ...PHYS.joint };
        el.classList.add('is-holding');
        if (!touched) { touched = true; hint.classList.add('is-gone'); }
        e.preventDefault();
      });
      const move = (e) => {
        if (e.pointerId !== pid || !body.drag) return;
        const p = toRig(e); body.drag.tx = p[0]; body.drag.ty = p[1];
        if (downXY && Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 6) moved = true;
      };
      const up = (e) => {
        if (e.pointerId !== pid) return;
        pid = null; held = false; body.drag = null; el.classList.remove('is-holding');
        if (!moved && ctx.t - downAt < 260) nudge(1);      // toque na carteirinha: um empurrãozinho
      };
      tilt.addEventListener('pointermove', move);
      tilt.addEventListener('pointerup', up);
      tilt.addEventListener('pointercancel', up);
      tilt.addEventListener('lostpointercapture', up);
      const nudge = (dir) => { body.impulse(0, 0, 0, 0); body.w += dir * 2.4; ctx.sfx('lanyard', { gain: 0.5, rate: 1.1 }); if (K && !ctx.reduced) LCKit.kr.bounce(sealEl); };
      tilt.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); nudge(Math.random() < 0.5 ? -1 : 1); }
      });

      /* -- sound: the card drops on its lanyard (cord + ring rattle), then the golden seal slams onto it */
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('lanyard', { gain: 0.85 }), 260);
        ctx.later(() => ctx.sfx('stamp', { gain: 1, rate: 0.85 }), PHYS.sealAt - 20);
      }
      void K;
    },
  });
})();
