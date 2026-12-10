/* Love Cupido · Retrospectiva · tela 32 · "A carta" (gated, controls 'min', bgTap)
   Vinho, como a tela de letra de um player: capinha com o vinil espiando e um equalizador, a carta em versos
   grandes que acendem palavra por palavra (varredura com borda suave), rolando sozinha para manter o verso da vez
   a 30 % da altura; versos lidos ficam rosados (.58) e os antigos somem (.22). Barra de progresso com tempo
   decorrido / total. Tocar num verso volta (ou pula) para ele. No fim a assinatura é escrita à mão, grande,
   com um traço embaixo, e aparece "Toque para seguir" na barra. Nunca avança sozinha.
   Tempo: t = 0 = início da onda (wave-down). A leitura começa em 1174 ms. Tudo no ctx.frame (pausa grátis);
   entradas e a assinatura são animações CSS por classe. */
(() => {
  'use strict';
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const PHOTOS = new URL('../../assets/stories/photos/', SRC).href;

  /* ------------------------------------------------------------------ copy (pt-BR, nosso) */
  const COPY = {
    title: 'Uma carta da Bia',
    sub: 'Para o Léo',
    cover: 'p16-chuva-janela.webp',
    region: 'A carta, verso por verso. Toque num verso para voltar a ele.',
    next: 'Toque para seguir',
    sig: '— Bia',
    fallback: ['Léo, eu não sei escrever bonito,', 'mas sei exatamente o que sinto.', 'Com todo o meu amor,'],
    // a client's letter: titles with the articles of their pronouns ("da Bia", "do Rui", "de Sam")
    titleC: (G, from) => `Uma carta ${(G && G.do) || 'de '}${from}`,
    subC: (G, to) => `Para ${(G && G.o) || ''}${to}`,
    fallbackC: (to) => [`${to}, eu não sei escrever bonito,`, 'mas sei exatamente o que sinto.', 'Com todo o meu amor,'],
  };
  const first = (s) => String(s || '').trim().split(/\s+/)[0];

  /* ------------------------------------------------------------------ timing (reference, ms) */
  const T = {
    play0: 1174,        // reading starts (clock 0:00 -> 0:01 one second later)
    wordBase: 60,       // word sweep = base + perChar * letters (ref: "Você" 225, "é" 99, "minha" 250)
    perChar: 38,
    minLine: 1250,      // shortest line hold
    gap: 450,           // breath after the last word of a line
    comma: 150, stop: 350,
    scroll: 730,        // cubic-bezier(.35, 0, .3, 1)
    fade: 600,          // line opacity (ease)
    scale: 700,         // line scale (house ease)
    pastKeep: 3,        // lines right above the current one stay at .58, older ones drop to .22
    anchor: 0.3,        // current line top at 30 % of the lyrics area
    endAnchor: 0.86,    // signature bottom on the 86 % line (where the bottom fade starts)
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const bez = (x1, y1, x2, y2) => (LCKit && LCKit.bezier) ? LCKit.bezier(x1, y1, x2, y2) : ((x) => x);
  const EASE_SCROLL = bez(.35, 0, .3, 1);
  const EASE_HOUSE = bez(.16, 1, .3, 1);
  const EASE_CSS = bez(.25, .1, .25, 1);

  function letterLines(d) {
    const has = d && d.letter && Array.isArray(d.letter.lines) && d.letter.lines.filter((l) => String(l).trim()).length;
    const L = has ? d.letter.lines.filter((l) => String(l).trim()).slice()
      : d && d.custom ? COPY.fallbackC(first(d.couple.to)) : COPY.fallback.slice();
    const from = (d && d.letter && d.letter.from) || 'Bia';
    // the closing name becomes the hand-drawn signature (full name or first name)
    const key = (s) => String(s).replace(/[^\p{L}]/gu, '').toLowerCase();
    if (L.length > 1 && (key(L[L.length - 1]) === key(from) || key(L[L.length - 1]) === key(first(from)))) L.pop();
    // a client's own closing line (the editor's "assinatura") comes last, if it is not in the text already
    const sign = d && d.custom && d.config && d.config.letter && String(d.config.letter.sign || '').trim() && String(d.letter.sign || '').trim();
    if (sign && key(L[L.length - 1] || '') !== key(sign)) L.push(sign);
    return L;
  }
  function lineHTML(text, k) {
    const words = text.split(/\s+/).filter(Boolean).map((w) =>
      `<span class="s32-word">${esc(w)}<span class="s32-sweep" aria-hidden="true"><span class="s32-sin">${esc(w)}</span></span></span>`).join(' ');
    return `<div class="s32-lw" style="--i:${Math.min(k, 9)}"><p class="s32-line is-future" data-k="${k}" data-nonav>${words}</p></div>`;
  }
  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  LCStories.define('s32', {
    title: 'A carta',
    bg: '#8C1832',   /* the letter's crimson: a step brighter than the burgundy of s28, as on the reference */
    html(d) {
      const lines = letterLines(d);
      const from = (d && d.letter && d.letter.from) || 'Bia';
      const to = (d && d.letter && d.letter.to) || 'Léo';
      const sig = COPY.sig.replace('Bia', d && d.custom && from.length > 12 ? first(from) : from);
      const title = d && d.custom ? COPY.titleC(d.couple.fromG, from) : COPY.title.replace('Bia', from);
      const sub = d && d.custom ? COPY.subC(d.couple.toG, to) : COPY.sub.replace('Léo', to);
      const cover = d && d.custom ? (d.photos.cartao || d.photos.casal) : { src: PHOTOS + COPY.cover };
      return `
      <div class="k-scene tone-burgundy s32">
        <div class="s32-frame">
          <header class="s32-head"><div class="s32-float"><div class="s32-float2">
            <div class="s32-art" aria-hidden="true">
              <span class="s32-vinyl"><span class="s32-grooves"><span class="s32-label"></span></span><span class="s32-sheen"></span></span>
              <span class="s32-cover"><img src="${esc(cover.src)}" alt="" decoding="async"${cover.focus ? ` style="object-position:${esc(cover.focus)}"` : ''}><span class="s32-tint"></span><span class="s32-gloss"></span></span>
            </div>
            <div class="s32-titles">
              <p class="s32-title">${esc(title)}</p>
              <p class="s32-sub"><span class="s32-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${esc(sub)}</p>
            </div>
          </div></div></header>
          <div class="s32-stage">
            <div class="s32-lyrics" role="region" aria-label="${esc(COPY.region)}">
              <div class="s32-list">
                ${lines.map(lineHTML).join('')}
                <div class="s32-sigslot" aria-label="${esc(sig)}">
                  <span class="s32-sig">
                    <span class="s32-sig-ghost" aria-hidden="true">${esc(sig)}</span>
                    <span class="s32-sig-win" aria-hidden="true"><span class="s32-sig-txt">${esc(sig)}</span></span>
                    <svg class="s32-swash" viewBox="0 0 220 28" aria-hidden="true"><path pathLength="1" d="M5 19 C 38 25, 84 9, 128 12 C 160 14, 188 21, 215 7"/></svg>
                    <i class="s32-spark" style="--x:-4%;--y:22%;--sd:80ms"></i><i class="s32-spark" style="--x:34%;--y:-6%;--sd:330ms"></i>
                    <i class="s32-spark" style="--x:63%;--y:12%;--sd:560ms"></i><i class="s32-spark" style="--x:93%;--y:38%;--sd:790ms"></i>
                    <i class="s32-spark" style="--x:78%;--y:86%;--sd:1020ms"></i>
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div class="s32-transport">
            <div class="s32-track"><span class="s32-fill"></span><span class="s32-rail"><span class="s32-knob"></span></span></div>
            <div class="s32-times">
              <span class="s32-time s32-time--el">0:00</span>
              <button class="s32-next" type="button" tabindex="-1">${esc(COPY.next)}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M9 4.2 12.8 8 9 11.8"/></svg></button>
              <span class="s32-time s32-time--tot">0:00</span>
            </div>
          </div>
        </div>
      </div>`;
    },
    enter(el, ctx) {
      LCKit.init(ctx, el);
      const R = !!ctx.reduced;
      // sound: only the letter being unfolded; the verses themselves stay quiet over the song
      if (!R) ctx.later(() => ctx.sfx('envelope', { gain: 0.7 }), 180);
      const $ = (s) => el.querySelector(s);
      const root = $('.s32'), list = $('.s32-list'), lyr = $('.s32-lyrics'), eq = $('.s32-eq');
      const fill = $('.s32-fill'), rail = $('.s32-rail'), tEl = $('.s32-time--el'), tTot = $('.s32-time--tot');
      const next = $('.s32-next'), slot = $('.s32-sigslot');

      /* ---- timing model per line / word */
      let acc = 0;
      const lines = Array.from(el.querySelectorAll('.s32-line')).map((p, k) => {
        let ws = 0;
        const words = Array.from(p.querySelectorAll('.s32-word')).map((w) => {
          const letters = (w.firstChild.textContent || '').replace(/[^\p{L}\p{N}]/gu, '').length;
          const dur = T.wordBase + T.perChar * Math.max(1, letters);
          const o = { sw: w.querySelector('.s32-sweep'), sin: w.querySelector('.s32-sin'), start: ws, dur, p: -1 };
          ws += dur; return o;
        });
        const text = p.textContent.trim();
        const tail = /[,;:]$/.test(text) ? T.comma : /[.!?…]$/.test(text) ? T.stop : 0;
        const interval = Math.round((Math.max(T.minLine, ws + T.gap) + tail) / 50) * 50;
        const L = { p, wrap: p.parentElement, words, start: acc, sweep: ws, interval, state: '', op: tw(1), sc: tw(0.955) };
        acc += interval; return L;
      });
      const TOTAL = acc;
      tTot.textContent = mmss(TOTAL + 499);   // rounded, like a track length

      function tw(v) { return { v, from: v, to: v, t0: 0, dur: 0, ease: null }; }
      function go(tween, to, dur, ease, now) {
        if (tween.to === to && (tween.dur ? now - tween.t0 < tween.dur : tween.v === to)) return;
        tween.from = tween.v; tween.to = to; tween.t0 = now; tween.dur = R ? 0 : dur; tween.ease = ease;
        if (!tween.dur) tween.v = to;
      }
      function stepTw(tween, now) {
        if (!tween.dur) return tween.v;
        const k = Math.min(1, (now - tween.t0) / tween.dur);
        tween.v = tween.from + (tween.to - tween.from) * tween.ease(k);
        if (k >= 1) tween.dur = 0;
        return tween.v;
      }
      function setSweep(w, p) {
        if (w.p === p) return; w.p = p;
        w.sw.style.transform = `translateX(${((p - 1) * 100).toFixed(2)}%)`;
        w.sin.style.transform = `translateX(${((1 - p) * 100).toFixed(2)}%)`;
      }

      /* ---- scroll: transform on the list, targets read from layout once per line change */
      const scroll = tw(0);
      let H = lyr.clientHeight, listTop = list.offsetTop;
      const lineY = (L) => Math.max(0, listTop + L.wrap.offsetTop - T.anchor * H);
      /* the ending eases back so the signature's bottom rests on the 86 % line (the reading lines settle lower, as on the ref) */
      const endY = () => Math.max(0, listTop + slot.offsetTop + slot.offsetHeight - T.endAnchor * H);

      /* ---- state */
      let base = T.play0, cur = -1, ended = false, lastSec = -1, lastFill = -1;
      /* local clock: stops on pause (ctx.frame) and while the screen is held (the whole scene freezes) */
      let lt = 0;
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      function applyStates(k, now, snapScroll) {
        H = lyr.clientHeight; listTop = list.offsetTop;
        lines.forEach((L, j) => {
          const st = j < k ? (k - j <= T.pastKeep ? 'past' : 'done') : j === k ? 'current' : 'future';
          if (st !== L.state) {
            L.p.className = 's32-line is-' + st;
            L.state = st;
            if (st === 'past' || st === 'done') L.words.forEach((w) => setSweep(w, 1));
            if (st === 'future') L.words.forEach((w) => setSweep(w, 0));
          }
          go(L.op, st === 'past' ? 0.58 : st === 'done' ? 0.22 : 1, T.fade, EASE_CSS, now);
          go(L.sc, st === 'current' ? 1 : 0.955, T.scale, EASE_HOUSE, now);
        });
        const y = ended ? endY() : lineY(lines[k]);
        if (snapScroll || R) { scroll.v = scroll.to = y; scroll.dur = 0; } else go(scroll, y, T.scroll, EASE_SCROLL, now);
      }
      function setEnded(on, now) {
        if (on === ended) return;
        ended = on;
        root.classList.toggle('is-sig', on);
        eq.classList.toggle('is-play', !on && now >= base);
        next.tabIndex = on ? 0 : -1;
        go(scroll, on ? endY() : lineY(lines[cur]), T.scroll, EASE_SCROLL, now);
      }

      lines.forEach((L) => L.words.forEach((w) => setSweep(w, 0)));
      cur = 0; applyStates(0, 0, true);
      lines.forEach((L) => { L.op.v = L.op.to; L.sc.v = L.sc.to; L.op.dur = L.sc.dur = 0; });

      ctx.frame((dt) => {
        if (ctx.holding) return;
        lt += dt;
        const t = lt;
        const P = Math.min(TOTAL, Math.max(0, t - base));
        const playing = t >= base;
        if (playing && !ended && !eq.classList.contains('is-play')) eq.classList.add('is-play');
        /* current line */
        let k = 0;
        while (k < lines.length - 1 && lines[k + 1].start <= P) k++;
        if (k !== cur) { cur = k; applyStates(k, t, false); }
        if (playing && P >= TOTAL && !ended) setEnded(true, t);
        /* word sweeps of the current line */
        const L = lines[cur], lp = P - L.start;
        L.words.forEach((w) => {
          let p = playing ? Math.min(1, Math.max(0, (lp - w.start) / w.dur)) : 0;
          if (R) p = p > 0 ? 1 : 0;
          setSweep(w, p);
        });
        /* line opacity / scale tweens */
        lines.forEach((Ln) => {
          if (Ln.op.dur || Ln.sc.dur || Ln.dirty !== false) {
            const o = stepTw(Ln.op, t), s = stepTw(Ln.sc, t);
            Ln.p.style.opacity = o.toFixed(3);
            Ln.p.style.transform = `scale(${s.toFixed(4)})`;
            Ln.dirty = !!(Ln.op.dur || Ln.sc.dur);
          }
        });
        /* scroll */
        if (scroll.dur || scroll.last !== scroll.v) {
          const y = stepTw(scroll, t); scroll.last = y;
          list.style.transform = `translate3d(0, ${(-y).toFixed(2)}px, 0)`;
        }
        /* transport */
        const f = P / TOTAL;
        if (f !== lastFill) {
          lastFill = f;
          fill.style.transform = `scaleX(${f.toFixed(4)})`;
          rail.style.transform = `translateX(${(f * 100).toFixed(2)}%)`;
        }
        const sec = Math.floor(P / 1000);
        if (sec !== lastSec) { lastSec = sec; tEl.textContent = mmss(P); }
      });

      /* tap a line: read from there (seek) */
      lines.forEach((L, j) => L.p.addEventListener('click', () => {
        if (ctx.paused) return;
        ctx.sfx('tap', { gain: 0.5 });
        const t = lt;
        base = t - L.start;
        setEnded(false, t);
        eq.classList.add('is-play');
        cur = j;
        L.words.forEach((w) => setSweep(w, 0));
        applyStates(j, t, false);
      }));
      next.addEventListener('click', () => { if (ended && !ctx.paused) ctx.done(); });
    },
  });
})();
