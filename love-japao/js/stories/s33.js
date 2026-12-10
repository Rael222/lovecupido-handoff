/* Love Cupido · stories · s33 · エンドロール -> 「上映中」 (auto, 8.2 s)
   和 · edição japonesa: o filme de ゆい & はると termina como um filme japonês — a エンドロール em 縦書き corre da
   esquerda para a direita (as colunas entram pela esquerda, lidas da direita para a esquerda): 出演 com os dois nomes
   grandes em 明朝, os créditos de d.credits (制作, 主演, 脚本, 音楽, ロケ地…), uma película vertical com as fotos em
   P&B, e o fecho 「ノーカット。代役なし。」. Depois, o cartaz do filme que segue em cartaz: 「ロングラン 上映中」,
   a cena em P&B (相合傘, um guarda-chuva para dois) abrindo do meio como uma tela de cinema, a dedicatória escrita à
   mão e o 次回上映 (o próximo aniversário, em data japonesa).
   Motion (t = 0 = start of the circle wipe; all CSS, see s33.css):
     0 scene settles · 0 / 150 star names descend from their masks · 400 "と" · 0-4300 film strip pans
     560 -> 4100 the roll travels right (in-out sine) · 4098 credits fade (300)
     4230 / 4330 / 4430 「上」「映」「中」 rise · 4300 「ロングラン」 · 4360 top row · 4480 screen opens from the middle
     4860 次回上映 · 5030 date · 5220 anniversary · 5440 dedication written
   The sakura wipe into s34 grows from the title (data-wipe-origin). */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PH = new URL('../../assets/stories/photos/', SRC).href;

  /* ---------- copy (ja) ---------- */
  const COPY = {
    cast: '出演',
    and: 'と',
    closing: ['ノーカット。', '代役なし。'],
    session: (t) => `${t}の回`,
    since: (s) => `${s} 公開`,
    longrun: 'ロングラン',
    title: ['上', '映', '中'],
    next: '次回上映',
    sessionNone: '特別上映',
    years: (n) => `${n}周年記念上映`,
    from: (a, b) => `${a}から、${b}へ`,
    credits: [['制作', 'ゆい'], ['主演', 'はると'], ['脚本', '三年分の、ほんとうの毎日'], ['音楽', 'ふたりの歌'], ['提供', 'Love Cupido']],
  };
  // the film strip: their story in five frames, in order (B&W on screen)
  const STRIP = [
    ['p02-festa-primeiro-oi.webp', '50% 24%'],
    ['p03-primeiro-cafe.webp', '50% 40%'],
    ['p06-pedido-pizza.webp', '50% 35%'],
    ['p12-show.webp', '50% 30%'],
    ['p19-selfie.webp', '50% 40%'],
  ];
  const STILL = ['p22-cinema.webp', '50% 52%', '雨の夜、ひとつの傘の下で寄りそうふたり'];

  // warm the cache once the page is idle, so the strip and the still are decoded before the story is reached
  const preload = () => (window.LCStoriesData && window.LCStoriesData.custom) || STRIP.map((s) => s[0]).concat(STILL[0]).forEach((f) => { const i = new Image(); i.decoding = 'async'; i.src = PH + f; });
  /* a buyer's film: the strip and the still come from their own photos (1-10, repeated in turn) */
  function reel(d) {
    if (!d || !d.custom) return { strip: STRIP.map(([f, pos]) => [PH + f, pos]), still: [PH + STILL[0], STILL[1], STILL[2]] };
    const PL = (d.photoList && d.photoList.length) ? d.photoList : [d.photos.casal];
    const strip = STRIP.map((_, i) => { const q = PL[i % PL.length]; return [q.src, q.focus || '50% 50%']; });
    const q = PL[PL.length - 1];
    return { strip, still: [q.src, q.focus || '50% 50%', q.alt || ''] };
  }
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 5000 }); else setTimeout(preload, 2500);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* d.credits rows are [role, name]; the sponsor line comes as ['Love Cupido', '提供'] -> role 提供, name Love Cupido */
  function creditRows(d) {
    const src = (d && Array.isArray(d.credits) && d.credits.length) ? d.credits : COPY.credits;
    return src.map(([a, b]) => (/^[A-Za-z]/.test(a) && !/^[A-Za-z]/.test(b) ? [b, a] : [a, b]));
  }
  const row = (role, name) =>
    `<div class="s33-row"><span class="s33-role">${esc(role)}</span><span class="s33-name">${esc(name)}</span></div>`;

  LCStories.define('s33', {
    title: 'エンドロール',
    duration: 8200,
    bg: '#171412', ink: '#F3ECDF', tone: 'light',
    band: '#C9A24A', wipe: 'circle-tl', transition: 'wipe', controls: 'pause',
    kitTone: 'black',
    html(d) {
      const c = d.couple, n = d.n || {};
      const S = d.start;
      const ann = n.anniversary || {};
      const nextDate = ann.nextDate ? (d.fmt.longWd ? d.fmt.longWd(ann.nextDate) : d.fmt.long(ann.nextDate)) : '';
      let nextYears = ann.nextYears || 0;
      let nextDateX = nextDate;
      // a day one "later today" in a city ahead of this device can come back as year 0: the next showing is a year on
      if (d.custom && nextYears < 1) { nextYears = 1; const nd = new Date(S.getFullYear() + 1, S.getMonth(), S.getDate(), 12); nextDateX = d.fmt.longWd ? d.fmt.longWd(nd) : d.fmt.long(nd); }
      // a buyer's day one without a time of day: a special showing
      const timeLabel = (d.dayOne && d.dayOne.time) || (d.custom ? '' : '21時30分');
      const credits = creditRows(d);
      const R = reel(d);
      const strip = R.strip.map(([src, pos]) =>
        `<div class="s33-frame"><div class="s33-bw"><img src="${esc(src)}" alt="" style="object-position:${esc(pos)}" decoding="async"></div><span class="s33-fgrain"></span></div>`).join('');
      // star billing in 縦書き: long names step down so they stay inside the roll
      const starFit = (name, room) => { const n = Array.from(String(name || '')).length; const f = Math.min(19, room / (Math.max(1, n) * 1.08)); return f < 19 ? ` style="font-size:calc(${f.toFixed(2)} * var(--u))"` : ''; };
      const filmstrip = `<div class="s33-striprow"><div class="s33-sdepth"><div class="s33-stripwrap"><div class="s33-strip">
            <span class="s33-holes"></span><div class="s33-frames">${strip}</div><span class="s33-holes s33-holes--b"></span></div></div></div></div>`;
      const sinceTxt = d.fmt.full ? d.fmt.full(S) : '';
      return `
<div class="s33-scene">
  <div class="s33-bg"></div>
  <span class="s33-vig"></span>
  <div class="s33-settle">
    <div class="s33-credits" aria-hidden="true">
      <div class="s33-depth s33-depth--roll">
        <div class="s33-roll">
          <div class="s33-titlecard">
            <p class="s33-starring">${esc(COPY.cast)}</p>
            <span class="s33-mask s33-star s33-star--a"${starFit(c.a, 140)}><span class="s33-mi">${esc(c.a)}</span></span>
            <span class="s33-amp">${esc(COPY.and)}</span>
            <span class="s33-mask s33-star s33-star--b"${starFit(c.b, 106)}><span class="s33-mi">${esc(c.b)}</span></span>
          </div>
          ${credits.slice(0, 2).map(([r, v]) => row(r, v)).join('')}
          ${filmstrip}
          ${credits.slice(2).map(([r, v]) => row(r, v)).join('')}
          <p class="s33-cut">${COPY.closing.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
        </div>
      </div>
    </div>
    <div class="s33-flickwrap" aria-hidden="true"><span class="s33-flicker"></span></div>

    <div class="s33-poster">
      <div class="s33-top"><span>${esc(timeLabel ? COPY.session(timeLabel) : COPY.sessionNone)}</span><span class="s33-acc">${esc(COPY.since(sinceTxt))}</span></div>
      <span class="s33-rule"></span>
      <div class="s33-burst" aria-hidden="true">${LCKit.hanabiHTML ? LCKit.hanabiHTML({ x: '30%', y: '17%', size: '44cqw', color: '#F2D58A', color2: '#F7E7B8', count: 24, d: '4500ms', seed: 33 }) + LCKit.hanabiHTML({ x: '76%', y: '13%', size: '32cqw', color: '#F1BCC6', color2: '#F2D58A', count: 18, d: '4950ms', seed: 7 }) : ''}</div>
      <div class="s33-depth s33-depth--end">
        <p class="s33-longrun" aria-hidden="true">${esc(COPY.longrun)}</p>
        <h2 class="s33-title" data-wipe-origin aria-label="${esc(COPY.longrun + COPY.title.join(''))}">
          ${COPY.title.map((ch, i) => `<span class="s33-mask s33-tl s33-tl--${i + 1}" aria-hidden="true"><span class="s33-mi">${esc(ch)}</span></span>`).join('')}
        </h2>
      </div>
      <div class="s33-depth s33-depth--screen">
        <div class="s33-screen">
          <div class="s33-still"><div class="s33-bw"><img src="${esc(R.still[0])}" alt="${esc(R.still[2])}" style="object-position:${esc(R.still[1])}" decoding="async"></div></div>
          <span class="s33-fgrain"></span><span class="s33-shade"></span>
        </div>
        ${window.LCKit && LCKit.hanko ? LCKit.hanko(['大', '入'], { size: 'calc(13.6 * var(--u))', cls: 'wa-stamp s33-ooiri', d: '5900ms', rot: 9, label: '大入（満員御礼）' }) : ''}
        <p class="s33-sign">${esc(d.outro && d.outro.from ? d.outro.from : COPY.from(c.a, c.b))}</p>
      </div>
      <div class="s33-depth s33-depth--next">
        <p class="s33-nextlabel">${esc((d.outro && d.outro.next) || COPY.next)}</p>
        <p class="s33-mask s33-ndate"><span class="s33-mi">${esc(nextDateX)}</span></p>
        <p class="s33-mask s33-nyears"><span class="s33-mi">${esc(COPY.years(nextYears))}</span></p>
      </div>
    </div>
  </div>
  <span class="s33-u" aria-hidden="true"></span>
</div>`;
    },
    enter(el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      // sound: the projector runs while the credits roll (two overlapping takes, 0-4100 ms), a soft chime on 「上映中」
      if (!ctx.reduced) {
        ctx.later(() => ctx.sfx('projector'), 0);
        ctx.later(() => ctx.sfx('projector', { gain: 0.9 }), 2300);
        ctx.later(() => ctx.sfx('chime', { gain: 0.6 }), 4330);
      }
      // 大入: the full-house seal pressed on the poster corner (a long-run hit), with the seal's own sound
      ctx.later(() => ctx.sfx('stamp', { gain: 0.8 }), ctx.reduced ? 4650 : 6150);
      // The roll starts with the title card centred and ends with the closing lines centred: measured here (layout read
      // at set-up only, before the roll moves) and handed to the CSS animation as --roll-x0 / --roll-x1.
      const roll = el.querySelector('.s33-roll'), card = el.querySelector('.s33-titlecard'), cut = el.querySelector('.s33-cut');
      const scene = el.querySelector('.s33-scene');
      if (!roll || !card || !cut || !scene) return;
      const measure = () => {
        const W = scene.clientWidth;
        if (!W) return;
        const left = roll.offsetLeft;                       // roll's left edge in the scene (untransformed)
        const cx = (node) => left + node.offsetLeft + node.offsetWidth / 2;
        roll.style.setProperty('--roll-x0', (W * 0.5 - cx(card)).toFixed(1) + 'px');
        roll.style.setProperty('--roll-x1', (W * 0.5 - cx(cut)).toFixed(1) + 'px');
      };
      measure();
      // the column widths change once the web fonts land and when the stage is resized: measure again then
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (roll.isConnected) measure(); });
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => measure());
        ro.observe(scene);
        ctx.on('leave', () => ro.disconnect());
      }
    },
  });
})();
