/* s30 · Passaporte de marcos (9,3 s, entra com a onda descendo)
   Narrativa: o passaporte do casal cai na mesa fechado, a capa abre (página de identificação dos dois), cada marco
   vivido entra como um carimbo batido na página (e o contador sobe a cada batida), a folha vira e mais carimbos,
   o visto do marco mais recente é colado, o carimbo de borracha desce e bate a ENTRADA, e o rodapé conta quanto
   falta para o próximo carimbo. Tempos medidos na referência (ver ref-s30.md); arte, textos e carimbos nossos.
   Só transform/opacity animam; tudo em animações CSS (param no pause) + ctx.later/ctx.frame. */
(() => {
  'use strict';

    /* ------------------------------------------------------------------ copy (한국어, 반말 · 우리) */
  const COPY = {
    title: '우리의 기념일 여권',
    kicker: (names) => `${names}의 기념일 여권`,
    unit: '번의 기념일',
    sub: (dt, fmt) => `${(fmt.long || fmt.full)(dt)}부터`,
    next: (label, date) => `다음 도장 · ${label} · ${date}`,
    left: '일 남았어',
    coverTitle: '기념일 여권', coverSub: '우리 둘만의 나라', coverEn: 'ANNIVERSARY PASSPORT',
    idHead: '인적사항', idNo: '여권번호', holders: '성명', issued: '발급일',
    validity: '유효기간', forever: '평생', signature: '소지인 서명',
    visa: '비자', visaKind: ['평생 체류', '허가'], visaMark: '기념일', visaIssued: '발급일', visaDays: '함께한 날',
    entry: '입국 허가', nextStamp: '다음 도장', ringTop: '국경 없는 사랑', arrival: '도착', mark: '기념일',
    first: { big: '1', unit: '일', label: '1일' },
    aria: (n, names, visa, next, left) => `${names}의 기념일 여권: 지나온 기념일 도장 ${n}개. 가장 최근 비자: ${visa}. 다음 도장: ${next}, ${left}일 남았어.`,
  };

  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;
  const AS = new URL('../../assets/stories/', SRC).href;
  const DAY = 864e5;

  /* ------------------------------------------------------------------ timeline (ms, t = 0 no início da onda) */
  const T = {
    leaf0: 760, leaf1: 2768,
    stamps: [1484, 1704, 1931, 2126, 2333, 3325, 3552, 3739, 3974, 4188],   // início de cada batida
    land: 137,                                                               // a tinta toca o papel
    visa: 4500, visaPress: 4935, rubber: 5045, press: 5469, foot: 5838, countdown: 500,
  };
  // vagas dos carimbos (% da página): x, y (centro), altura, proporção, giro. Página 3 = linha de cima e depois a
  // de baixo; página 4 = de baixo e depois a de cima (a ordem em que a mão bate)
  const SLOTS = [
    [20.5, 30.9, 40.7, 1, -11], [47.9, 31.9, 41.4, 1, 13], [78.5, 31.4, 39.4, 1.32, 7], [33.4, 72.7, 40.0, 1.3, 5], [66.7, 76.9, 41.2, 1, -11],
    [17.5, 67.9, 38.5, 1, 13], [49.1, 68.3, 39.6, 1.32, -6], [79.0, 67.2, 37.9, 1.3, 4], [30.7, 25.4, 40.2, 1, -11], [66.0, 28.2, 38.4, 1, 9],
  ];
  const SHAPES = ['ring', 'heart', 'rect', 'oval', 'octa', 'octa', 'rect', 'oval', 'heart', 'ring'];
  const INKS = ['blue', 'red', 'violet', 'green', 'blue', 'violet', 'green', 'red', 'blue', 'violet'];
  const OPAC = [0.88, 0.82, 0.9, 0.86, 0.93, 0.85, 0.91, 0.84, 0.89, 0.8];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plain = (s) => String(s);                // (Hangul: sem maiúsculas nem NFD — NFD separaria as sílabas em jamo)
  let UID = 0;

  /* ------------------------------------------------------------------ marcos (한국식): d.n.milestones (투투 22일, 100일 … 1주년 …)
     já calculados a partir de d.start (N일 = start + N-1 dias; N주년 = mesma data N anos depois). O próximo: o primeiro
     marco ainda não vivido; se todos já foram, o próximo 기념일 de d.n.dayMarks (d.n.nextMark) ou o próximo 100일. */
  function milestones(d) {
    const nf = d.fmt.nf, start = d.start, n = d.n || {};
    const mid = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
    const dayNo = (dt) => (d.dayNumber ? d.dayNumber(dt) : Math.round((mid(dt) - mid(start)) / DAY) + 1);
    const mk = (m) => {
      const dt = m.date instanceof Date ? m.date : (d.markDate ? d.markDate(m) : new Date(start.getTime() + ((m.days || 1) - 1) * DAY));
      const years = m.years || 0;
      return { dt, years, days: dayNo(dt), big: years ? String(years) : nf(m.days || dayNo(dt)), unit: years ? '주년' : '일',
        label: m.label || (years ? `${years}주년` : `${nf(m.days)}일`), reached: m.reached != null ? !!m.reached : mid(dt) <= mid(n.now || new Date()) };
    };
    const list = (n.milestones || d.milestones || []).map(mk).sort((a, b) => a.dt - b.dt);
    const reached = list.filter((m) => m.reached);
    let next = list.find((m) => !m.reached);
    if (!next && n.nextMark) next = mk({ ...n.nextMark, reached: false });
    if (!next && n.next100Date) next = mk({ days: n.next100, date: n.next100Date, label: `${nf(n.next100)}일`, reached: false });
    return { reached, next };
  }

  /* ------------------------------------------------------------------ arte: carimbos (SVG, tinta = currentColor) */
  function bigSize(txt, base) { const n = String(txt).length; return n <= 1 ? base : n === 2 ? base * 0.9 : n === 3 ? base * 0.7 : n === 4 ? base * 0.56 : base * 0.5; }
  function heartPath(cx, cy, s) {
    // coração clássico centrado em (cx, cy), largura ~ 2s
    return `M${cx} ${cy + s * 0.92}C${cx - s * 0.2} ${cy + s * 0.72} ${cx - s} ${cy + s * 0.2} ${cx - s} ${cy - s * 0.3}` +
      `C${cx - s} ${cy - s * 0.78} ${cx - s * 0.6} ${cy - s * 0.98} ${cx - s * 0.3} ${cy - s * 0.98}C${cx - s * 0.06} ${cy - s * 0.98} ${cx} ${cy - s * 0.74} ${cx} ${cy - s * 0.6}` +
      `C${cx} ${cy - s * 0.74} ${cx + s * 0.06} ${cy - s * 0.98} ${cx + s * 0.3} ${cy - s * 0.98}C${cx + s * 0.6} ${cy - s * 0.98} ${cx + s} ${cy - s * 0.78} ${cx + s} ${cy - s * 0.3}` +
      `C${cx + s} ${cy + s * 0.2} ${cx + s * 0.2} ${cy + s * 0.72} ${cx} ${cy + s * 0.92}Z`;
  }
  function polyPts(cx, cy, r, n, rot) {
    const p = [];
    for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; p.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`); }
    return p.join(' ');
  }
  function stampSVG(shape, m, opts) {
    const id = 'c30s' + (++UID), top = opts.top || '', date = opts.date || '';
    const big = esc(m.big), unit = esc(plain(m.unit));
    if (shape === 'ring') {
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="${id}a" d="M9 50a41 41 0 1 1 82 0"/><path id="${id}b" d="M13 50a37 37 0 0 0 74 0"/></defs>
        <circle cx="50" cy="50" r="47" class="c30-sk" stroke-width="3.4"/><circle cx="50" cy="50" r="33.5" class="c30-sk" stroke-width="1.3"/>
        <text class="c30-tr"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${esc(plain(top))}</textPath></text>
        <text class="c30-tr"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${esc(date)}</textPath></text>
        <path d="${heartPath(14.5, 50, 2.6)}" class="c30-fl"/><path d="${heartPath(85.5, 50, 2.6)}" class="c30-fl"/>
        ${m.big === '♥' ? `<path d="${heartPath(50, 47, 11)}" class="c30-fl"/>` : `<text x="50" y="56" class="c30-tb" font-size="${bigSize(m.big, 34)}" text-anchor="middle">${big}</text>`}
        <text x="50" y="69" class="c30-tu" text-anchor="middle">${unit}</text></svg>`;
    }
    if (shape === 'octa') {
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${polyPts(50, 50, 47, 8, Math.PI / 8)}" class="c30-sk" stroke-width="3.4" stroke-linejoin="round"/>
        <polygon points="${polyPts(50, 50, 40, 8, Math.PI / 8)}" class="c30-sk" stroke-width="1.3" stroke-linejoin="round"/>
        <text x="50" y="27" class="c30-ts" text-anchor="middle">${esc(plain(top))}</text>
        <text x="50" y="58" class="c30-tb" font-size="${bigSize(m.big, 34)}" text-anchor="middle">${big}</text>
        <text x="50" y="70" class="c30-tu" text-anchor="middle">${unit}</text>
        <line x1="30" y1="75" x2="70" y2="75" class="c30-sk" stroke-width="1.1"/>
        <text x="50" y="84" class="c30-td" text-anchor="middle">${esc(date)}</text></svg>`;
    }
    if (shape === 'heart') {
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${heartPath(50, 52, 46)}" class="c30-sk" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="${heartPath(50, 52, 38)}" class="c30-sk" stroke-width="1.3" stroke-linejoin="round"/>
        <text x="50" y="57" class="c30-tb" font-size="${bigSize(m.big, 30)}" text-anchor="middle">${big}</text>
        <text x="50" y="68" class="c30-tu" text-anchor="middle">${unit}</text>
        <text x="50" y="78" class="c30-td" text-anchor="middle">${esc(date)}</text></svg>`;
    }
    if (shape === 'rect') {
      return `<svg viewBox="0 0 132 100" aria-hidden="true"><rect x="3.5" y="3.5" width="125" height="93" rx="9" class="c30-sk" stroke-width="3.4"/>
        <rect x="10" y="10" width="112" height="80" rx="5" class="c30-sk" stroke-width="1.3"/>
        <text x="18" y="26" class="c30-ts">${esc(plain(top))}</text>
        <path d="M98 21.5h14m-4.5-4.5 4.5 4.5-4.5 4.5" class="c30-sk" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="10" y1="33" x2="122" y2="33" class="c30-sk" stroke-width="1.1"/>
        <text x="${m.big.length > 2 ? 46 : 40}" y="74" class="c30-tb" font-size="${bigSize(m.big, 40) * 0.95}" text-anchor="middle">${big}</text>
        <text x="${m.big.length > 2 ? 80 : 66}" y="56" class="c30-tu">${unit}</text>
        <rect x="${m.big.length > 2 ? 78 : 64}" y="62" width="${m.big.length > 2 ? 38 : 50}" height="15" rx="2.5" class="c30-sk" stroke-width="1.2"/>
        <text x="${m.big.length > 2 ? 97 : 89}" y="73" class="c30-td" text-anchor="middle">${esc(date)}</text></svg>`;
    }
    // oval
    return `<svg viewBox="0 0 130 100" aria-hidden="true"><defs><path id="${id}a" d="M15 52a50 39 0 0 1 100 0"/></defs>
      <ellipse cx="65" cy="50" rx="61" ry="46" class="c30-sk" stroke-width="3.4"/><ellipse cx="65" cy="50" rx="44" ry="31" class="c30-sk" stroke-width="1.3"/>
      <text class="c30-tr"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${esc(plain(top))}</textPath></text>
      <text x="65" y="56" class="c30-tb" font-size="${bigSize(m.big, 30)}" text-anchor="middle">${big}</text>
      <text x="65" y="67" class="c30-tu" text-anchor="middle">${unit}</text>
      <text x="65" y="91" class="c30-td" text-anchor="middle">${esc(date)}</text></svg>`;
  }

  function rosette(n, r0, r1, k) {
    // roseta de segurança (guilhoché): n curvas senoidais em volta do centro
    let d = '';
    for (let j = 0; j < n; j++) {
      const ph = j * 2 * Math.PI / n;
      let s = '';
      for (let i = 0; i <= 120; i++) {
        const a = i * 2 * Math.PI / 120, r = r0 + (r1 - r0) * (0.5 + 0.5 * Math.sin(k * a + ph));
        s += (i ? 'L' : 'M') + (100 + r * Math.cos(a)).toFixed(1) + ' ' + (100 + r * Math.sin(a)).toFixed(1);
      }
      d += s + 'Z';
    }
    return d;
  }
  function waves(rows, amp) {
    let d = '';
    for (let j = 0; j < rows; j++) {
      const y0 = 8 + j * (184 / (rows - 1));
      let s = '';
      for (let i = 0; i <= 50; i++) { const x = i * 4, y = y0 + amp * Math.sin(i * 0.42 + j * 0.9); s += (i ? 'L' : 'M') + x + ' ' + y.toFixed(1); }
      d += s;
    }
    return d;
  }
  const ROS = rosette(14, 34, 64, 6);
  const WAV = waves(16, 2.4);
  function paperArt(cls) {
    return `<svg class="c30-gu ${cls}" viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden="true"><path d="${WAV}"/></svg>` +
      `<svg class="c30-ros ${cls}" viewBox="0 0 200 200" aria-hidden="true"><path d="${ROS}"/></svg>`;
  }

  // 표지 금박: 무궁화 (LCKit.kr.svg.mugunghwa, 금박 선화) 를 두 겹 원과 하트 두 개가 감싼다 — 공식 문장이 아닌 우리만의 표식
  const emblem = () => {
    const mg = window.LCKit && LCKit.kr ? LCKit.kr.svg.mugunghwa.replace(/^<svg([^>]*)>/, '<svg x="22" y="22" width="76" height="76" viewBox="-50 -50 100 100">') : '';
    return `<svg class="c30-cover__emb" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="2.6"/>
      <circle cx="60" cy="60" r="46.5" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 3"/>
      <path d="${heartPath(60, 9.5, 3.6)}" fill="currentColor"/><path d="${heartPath(60, 111, 3.6)}" fill="currentColor"/>
      ${mg}</svg>`;
  };
  const CHIP = `<svg class="c30-cover__chip" viewBox="0 0 40 26" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="23" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="13" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M1.5 13h12.9M25.6 13h12.9" stroke="currentColor" stroke-width="2"/></svg>`;
  const RUBBER = `<svg viewBox="0 0 100 150" aria-hidden="true"><defs>
      <linearGradient id="c30wood" x1="0" x2="1"><stop offset="0" stop-color="#6B3B1F"/><stop offset=".35" stop-color="#B9773F"/><stop offset=".6" stop-color="#9A5C2C"/><stop offset="1" stop-color="#4E2913"/></linearGradient>
      <radialGradient id="c30knob" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#D99A5B"/><stop offset=".55" stop-color="#9A5C2C"/><stop offset="1" stop-color="#4E2913"/></radialGradient>
      <linearGradient id="c30metal" x1="0" x2="1"><stop offset="0" stop-color="#7C7F88"/><stop offset=".45" stop-color="#E9EBEF"/><stop offset="1" stop-color="#6A6D75"/></linearGradient></defs>
      <ellipse cx="50" cy="24" rx="23" ry="21" fill="url(#c30knob)"/>
      <path d="M41 42h18l3 40H38z" fill="url(#c30wood)"/>
      <rect x="33" y="80" width="34" height="8" rx="2" fill="url(#c30metal)"/>
      <path d="M12 92q0-5 5-5h66q5 0 5 5v26H12z" fill="url(#c30wood)"/>
      <rect x="12" y="104" width="76" height="3" fill="#3A1D0C" opacity=".35"/>
      <rect x="9" y="118" width="82" height="12" rx="2" fill="var(--rub, #8E1B2A)"/>
      <rect x="9" y="126" width="82" height="4" rx="1.5" fill="#000" opacity=".25"/></svg>`;

  /* ------------------------------------------------------------------ story */
  LCStories.define('s30', {
    title: COPY.title,
    duration: 9300,
    bg: '#F2BE3C', ink: '#1B1714', tone: 'dark', controls: 'pause', kitTone: 'yellow',

    html(d) {
      const fmt = d.fmt, now = (d.n && d.n.now) || new Date(), start = d.start;
      const M = milestones(d);
      let reached = M.reached;
      if (!reached.length) reached = [{ dt: new Date(start), days: 1, years: 0, big: COPY.first.big, unit: COPY.first.unit, label: COPY.first.label }];
      const next = M.next || { dt: new Date(now.getTime() + DAY), days: 0, years: 0, big: '♥', unit: '', label: '내일' };
      const visa = reached[reached.length - 1];
      const before = reached.slice(0, -1);
      const stamps = before.slice(-10);
      const base = before.length - stamps.length;           // marcos que não cabem nas duas páginas
      const total = reached.length;
      const mid = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
      const daysLeft = Math.max(1, Math.round((mid(next.dt) - mid(now)) / DAY));
      const names = d.couple.names;
      // small spaces (stamp rings, cover, signature): long buyer names fall back to the first syllables (민 ♥ 서)
      const iko = d.couple.initialsKo;
      const short = d.custom && Array.from(names).length > 13 && iko ? `${iko[0]} ♥ ${iko[1]}` : names;
      const longCls = Array.from(short).length > 11 ? ' is-long' : '';
      const ph = d.custom
        ? { visa: d.photos.selfie || d.photos.casal, id: d.photos.casal }
        : { visa: { src: PH + 'p19-selfie.webp' }, id: { src: PH + 'p21-passaporte.webp' } };
      const phImg = (p) => `<img src="${esc(p.src)}" alt="" decoding="async" draggable="false"${d.custom && p.focus ? ` style="object-position:${esc(p.focus)}"` : ''}>`;
      const ini = (d.couple.initials || ['A', 'B']).join('');
      const ymd8 = `${start.getFullYear()}${fmt.pad(start.getMonth() + 1)}${fmt.pad(start.getDate())}`;
      const startNo = `${ini}${ymd8.slice(2)}`;              // HD230314
      const digits = String(total).length;
      this._s = { stamps, base, total, daysLeft, nextLabel: next.label };

      const stampHTML = (m, i) => {
        const [x, y, h, a, r] = SLOTS[i];
        const top = SHAPES[i] === 'ring' ? short : SHAPES[i] === 'oval' ? COPY.ringTop : SHAPES[i] === 'rect' ? COPY.arrival : COPY.mark;
        return `<div class="c30-st c30-ink--${INKS[i]}" style="--x:${x}%;--y:${y}%;--h:${h}%;--a:${a};--r:${r}deg;--o:${OPAC[i]};--d:${T.stamps[i]}ms;--mx:${(i * 37) % 100}%;--my:${(i * 61) % 100}%">${stampSVG(SHAPES[i], m, { top, date: fmt.short(m.dt) })}</div>`;
      };
      const p3 = stamps.slice(0, 5).map((m, i) => stampHTML(m, i)).join('');
      const p4 = stamps.slice(5, 10).map((m, i) => stampHTML(m, i + 5)).join('');
      const mrz1 = `P<LOVE<${ini}<<${d.couple.initials ? d.couple.initials.join('<<') : 'A<<B'}`.padEnd(34, '<').slice(0, 34);
      const mrz2 = `${startNo}<<${ymd8}<FOREVER`.padEnd(34, '<').slice(0, 34);
      const vmrz = `V<LOVE<${ini}<<${visa.years ? visa.years + 'Y' : visa.days + 'D'}<<${fmt.short(visa.dt).replace(/\./g, '')}`.padEnd(34, '<').slice(0, 34);
      const idDate = fmt.long(start);

      return `
        <div class="k-scene tone-yellow c30" role="img" aria-label="${esc(COPY.aria(total, names, visa.label, next.label, fmt.nf(daysLeft)))}">
          <div class="c30-head" aria-hidden="true">
            <p class="k-kicker c30-kick k-spring-in" style="--d:120ms;--k-dy:3cqw">${esc(COPY.kicker(short))}</p>
            <div class="c30-row k-spring-in" style="--d:260ms;--k-dy:6cqw;--k-dur:1.1s">
              <span class="c30-num" style="--dg:${digits}">${base > 0 ? String(base).split('').map((c) => `<i class="c30-dg">${c}</i>`).join('') : ''}</span>
              <span class="c30-col"><b class="c30-unit">${esc(COPY.unit)}</b><span class="k-kicker c30-sub">${esc(COPY.sub(start, fmt))}</span></span>
            </div>
          </div>

          <div class="c30-hero" aria-hidden="true">
            <div class="c30-drop"><div class="c30-jolt"><div class="c30-book">
              <i class="c30-dsh c30-dsh--bot"></i><i class="c30-dsh c30-dsh--top"></i>
              <div class="c30-board"><i class="c30-edges"></i></div>

              <div class="c30-leaf c30-leaf--2">
                <div class="c30-face c30-page c30-page--b c30-page--5">
                  ${paperArt('is-b')}
                  <div class="c30-visa"><div class="c30-visa__in">
                    <div class="c30-visa__top"><b>${esc(COPY.visa)}</b><span>${esc(COPY.visaKind[0])}<br>${esc(COPY.visaKind[1])}</span></div>
                    <div class="c30-visa__ph">${phImg(ph.visa)}</div>
                    <dl class="c30-visa__f">
                      <dt>${esc(COPY.visaMark)}</dt><dd class="c30-visa__big">${esc(visa.big)} <small>${esc(visa.unit)}</small></dd>
                      <dt>${esc(COPY.visaIssued)}</dt><dd>${esc(fmt.short(visa.dt))}</dd>
                      <dt>${esc(COPY.visaDays)}</dt><dd>${esc(fmt.nf(visa.days))}일</dd>
                    </dl>
                    <p class="c30-visa__mrz">${esc(vmrz)}</p>
                    <i class="c30-visa__holo"><i class="c30-holo"></i></i>
                    <i class="k-hit-ring c30-ering"></i><div class="c30-entry">${stampSVG('ring', { big: '♥', unit: fmt.short(visa.dt) }, { top: COPY.entry, date: short })}</div>
                  </div></div>
                  <div class="c30-ghost">${stampSVG('ring', next, { top: COPY.nextStamp, date: fmt.short(next.dt) })}</div>
                  <i class="c30-pno">5</i>
                  <i class="c30-cast c30-cast--0"></i>
                </div>
              </div>

              <div class="c30-leaf c30-leaf--1">
                <div class="c30-face c30-front c30-page c30-page--b">${paperArt('is-b')}${p3}<i class="c30-pno">3</i><i class="c30-shade c30-shade--1f"></i></div>
                <div class="c30-face c30-back c30-page c30-page--t">${paperArt('is-t')}<i class="c30-perf"></i>${p4}<i class="c30-pno">4</i><i class="c30-shade c30-shade--1b"></i></div>
              </div>

              <div class="c30-leaf c30-leaf--0">
                <div class="c30-face c30-front c30-cover">
                  <i class="c30-cover__grain"></i><i class="c30-cover__light"><i class="c30-light"></i></i>
                  <div class="c30-cover__foil">
                    <p class="c30-cover__names${longCls}">${esc(short)}</p>
                    ${emblem()}
                    <p class="c30-cover__title">${esc(COPY.coverTitle)}</p>
                    <p class="c30-cover__sub">${esc(COPY.coverSub)}</p><p class="c30-cover__en">${esc(COPY.coverEn)}</p>
                    ${CHIP}
                  </div>
                  <i class="c30-shade c30-shade--0f"></i>
                </div>
                <div class="c30-face c30-back c30-inside">
                  <div class="c30-page c30-page--t c30-page--id">
                    ${paperArt('is-t')}
                    <p class="c30-id__hd"><span>${esc(COPY.idHead)}</span><span>${esc(COPY.idNo)} <b>${esc(startNo)}</b></span></p>
                    <div class="c30-id__ph">${phImg(ph.id)}</div>
                    <div class="c30-id__f">
                      <p class="c30-id__l">${esc(COPY.holders)}</p><p class="c30-id__name${Array.from(names).length > 9 ? ' is-long' : ''}">${esc(names)}</p>
                      <div class="c30-id__row"><div><p class="c30-id__l">${esc(COPY.issued)}</p><p class="c30-id__v">${esc(idDate)}</p></div>
                        <div><p class="c30-id__l">${esc(COPY.validity)}</p><p class="c30-id__v">${esc(COPY.forever)}</p></div></div>
                      <p class="c30-id__l">${esc(COPY.signature)}</p><p class="c30-id__sig${longCls}">${esc(short)}</p>
                    </div>
                    <div class="c30-id__ghost">${phImg(ph.id)}</div>
                    <p class="c30-id__mrz">${esc(mrz1)}<br>${esc(mrz2)}</p>
                    <i class="c30-perf"></i>
                    <i class="c30-cast c30-cast--1"></i>
                  </div>
                  <i class="c30-shade c30-shade--0b"></i>
                </div>
              </div>

              <div class="c30-ranc"><i class="c30-rsh"></i><div class="c30-rub">${RUBBER}</div></div>
            </div></div></div>
          </div>

          <div class="c30-foot" aria-hidden="true">
            <p class="k-kicker c30-fk">${esc(COPY.next(next.label, fmt.long(next.dt)))}</p>
            <p class="c30-close"><span class="c30-cnum">${fmt.nf(daysLeft + 24)}</span>${esc(COPY.left)}</p>
          </div>
        </div>`;
    },

    enter(el, ctx) {
      const K = window.LCKit;
      if (K && K.init) K.init(ctx, el);
      const s = this._s || { stamps: [], base: 0, total: 0, daysLeft: 1 };
      const nf = (ctx.d && ctx.d.fmt && ctx.d.fmt.nf) || ((n) => Number(n).toLocaleString('ko-KR'));
      const $ = (q) => el.querySelector(q);
      const scene = $('.c30'), head = $('.c30-head'), hero = $('.c30-hero'), foot = $('.c30-foot');
      const num = $('.c30-num'), unit = $('.c30-unit'), cnum = $('.c30-cnum'), jolt = $('.c30-jolt');
      const holo = $('.c30-holo'), light = $('.c30-light');
      if (!scene || !hero) return;

      /* -- fit: o passaporte ocupa o vão entre o cabeçalho e o rodapé (proporção da referência a 390x844) */
      const fit = () => {
        const W = el.clientWidth || 390;
        const hb = head.offsetTop + head.offsetHeight, ft = foot.offsetTop;
        const slot = Math.max(80, ft - hb);
        const hu = Math.min(W / 100, slot / 146.3);
        const hh = 117.3 * hu, top = hb + (slot - hh) * (12 / 29);
        hero.style.setProperty('--hw', (84.4 * hu).toFixed(2) + 'px');
        hero.style.setProperty('--hx', ((W - 84.4 * hu) / 2).toFixed(2) + 'px');
        hero.style.setProperty('--hy', top.toFixed(2) + 'px');
      };
      fit();
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(el); ctx.on('leave', () => ro && ro.disconnect()); }

      /* -- contador (troca dígito a dígito, como um carimbo de número) */
      let shown = s.base > 0 ? String(s.base) : '';          // começa vazio: o primeiro número chega com a primeira batida
      const setCount = (n, animate) => {
        const a = shown, b = String(n);
        if (a === b) return;
        const len = Math.max(a.length, b.length);
        const A = a.padStart(len, ' '), B = b.padStart(len, ' ');
        num.innerHTML = '';
        for (let i = 0; i < len; i++) {
          const g = document.createElement('i'); g.className = 'c30-dg';
          if (A[i] === B[i] || !animate) { g.textContent = B[i].trim(); }
          else {
            g.classList.add('is-swap');
            g.innerHTML = `<b class="c30-dg__out">${A[i].trim()}</b><b class="c30-dg__in">${B[i].trim()}</b>`;
          }
          if (B[i] !== ' ') num.appendChild(g);
        }
        shown = b;
      };

      const reduced = ctx.reduced;
      if (reduced) {
        scene.classList.add('is-final');
        setCount(s.total, false);
        cnum.textContent = nf(s.daysLeft);
        return;
      }

      if (K && K.kr) K.kr.petals(scene, { n: 12, kind: 'mg', seed: 30, size: [2, 3.6], dur: [11, 17], z: 1 });

      /* -- batidas: contador + tranco no livro + som */
      let jk = 0;
      const thud = () => { jk = 1 - jk; jolt.classList.remove('is-j0', 'is-j1'); jolt.classList.add('is-j' + jk); };
      s.stamps.forEach((m, i) => {
        ctx.later(() => { setCount(s.base + i + 1, true); thud(); ctx.sfx('stamp', { gain: 0.85 }); }, T.stamps[i] + T.land);
      });
      ctx.later(() => ctx.sfx('page'), T.leaf0 + 60);                                   // the passport page turns
      if (s.stamps.length > 5) ctx.later(() => ctx.sfx('page'), T.leaf1 + 60);
      ctx.later(() => ctx.sfx('photo', { gain: 0.6 }), T.visa + 110);                   // the visa sticker lands
      ctx.later(() => { setCount(s.total, true); ctx.sfx('tap', { gain: 0.7 }); }, T.visaPress);   // pressed flat
      ctx.later(() => { ctx.sfx('stamp', { gain: 1.3, rate: 0.85 }); thud(); }, T.press);          // the big rubber stamp
      // payoff: 무궁화 petals burst out of the 입국 stamp the moment the rubber hits (position read at that moment)
      const entryEl = $('.c30-entry');
      ctx.later(() => {
        if (!K || !entryEl || !scene.isConnected) return;
        const r = scene.getBoundingClientRect(), q = entryEl.getBoundingClientRect();
        if (!r.width) return;
        K.kr.burst(scene, { x: ((q.left + q.width / 2 - r.left) / r.width * 100).toFixed(1) + '%', y: ((q.top + q.height / 2 - r.top) / r.height * 100).toFixed(1) + '%',
          n: 24, kind: 'petal', spread: 34, colors: ['#F6B9CB', '#F9D3DE', '#E58FA9', '#C8283A', '#FCE6EC'], ctx, seed: 30 });
      }, T.press + 40);

      /* -- contagem regressiva do rodapé (daysLeft + 24 -> daysLeft, ease-out) */
      let cd = -1;
      ctx.later(() => { cd = 0; }, T.foot);

      /* -- deriva lenta (o passaporte "respira" na mesa; reflexos do holograma e da capa acompanham) */
      ctx.frame((dt, t) => {
        const ts = (t || 0) / 1000;
        const tx = 3.4 * Math.sin(0.4217 * ts + 2.414), ty = 3.8 * Math.sin(0.194 * ts + 2.773);   // px a 390
        const k = (el.clientWidth || 390) / 390;
        hero.style.transform = `translate(${(tx * k).toFixed(2)}px, ${(ty * k).toFixed(2)}px) rotateX(${(-0.714 * ty).toFixed(3)}deg) rotateY(${(0.5 * tx).toFixed(3)}deg)`;
        head.style.transform = `translate(${(-0.6 * tx * k).toFixed(2)}px, ${(-0.6 * ty * k).toFixed(2)}px)`;
        if (holo) holo.style.transform = `translate(${(-33 + 2.2 * tx).toFixed(2)}%, ${(1.43 * ty).toFixed(2)}%)`;
        if (light) light.style.transform = `translate(${(2.8 * tx).toFixed(2)}%, ${(3.14 * ty).toFixed(2)}%)`;
        if (cd >= 0 && cd < 1) {
          cd = Math.min(1, cd + (dt || 0) / T.countdown);
          const e = 1 - Math.pow(1 - cd, 3);
          cnum.textContent = nf(Math.round(s.daysLeft + 24 * (1 - e)));
        }
      });
    },
  });
})();
