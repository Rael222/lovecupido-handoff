/* Love Cupido · 연말결산 · 화면 32 · "편지" (gated, controls 'min', bgTap)
   한국판: 자주색 바탕 위 커플 다이어리 한 장 (한지 미색, 줄 노트, 압화 무궁화와 마스킹 테이프), 나눔펜 손글씨가
   연필 자국에서 진한 잉크로 한 어절씩 써지고, 끝에 "사랑해, 도윤아" 서명과 붉은 낙관.
   (아래 원래 설명은 엔진 동작 그대로)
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

  /* ------------------------------------------------------------------ copy (한국어) */
  const COPY = {
    title: (from) => `${from}${batchim(from) ? '이' : ''}의 편지`,
    sub: (to) => `${to}에게`,
    cover: 'p16-chuva-janela.webp',
    region: '편지, 한 줄씩. 줄을 누르면 거기서부터 다시 읽어 줄게.',
    next: '눌러서 다음으로',
    sig: '사랑해, 도윤아',
    from: (from) => `${from}${batchim(from) ? '이' : ''}가`,
    fallback: ['도윤아, 나 글 예쁘게 못 쓰는 거 알지?', '그래도 내 마음은 정확히 알아.', '내 모든 마음을 담아,'],
    fallbackC: (call) => [`${call}, 나 글 예쁘게 못 쓰는 거 알지?`, '그래도 내 마음은 정확히 알아.', '내 모든 마음을 담아,'],
  };
  function batchim(w) { const c = String(w).trim().slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; }

  /* ------------------------------------------------------------------ timing (reference, ms) */
  const T = {
    play0: 1174,        // reading starts (clock 0:00 -> 0:01 one second later)
    wordBase: 60,       // word sweep = base + perChar * letters (ref: "Você" 225, "é" 99, "minha" 250)
    perChar: 64,        // 한글 한 음절 = 손글씨 한 글자 (라틴 문자보다 느리게)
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

  const key = (s) => String(s || '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  function letterLines(d) {
    const custom = !!(d && d.custom);
    const lines = (d && d.letter && Array.isArray(d.letter.lines)) ? d.letter.lines.filter((l) => String(l).trim()) : [];
    const L = lines.length ? lines.slice() : custom ? COPY.fallbackC(d.couple.callB || d.couple.to) : COPY.fallback.slice();
    const from = (d && d.letter && d.letter.from) || '하린';
    const sign = (d && d.letter && d.letter.sign) || '';
    // the closing name ("하린이가.") becomes the signature block
    if (L.length > 1) { const last = key(L[L.length - 1]), f = key(from); if (last.indexOf(f) === 0 && last.length <= f.length + 2) L.pop(); }
    // the buyer's sign-off is drawn as the signature: don't write it twice if the letter already ends with it
    if (custom && L.length > 1 && sign && key(L[L.length - 1]) === key(sign)) L.pop();
    return L;
  }
  function lineHTML(text, k) {
    const words = text.split(/\s+/).filter(Boolean).map((w) =>
      `<span class="s32-word">${esc(w)}<span class="s32-sweep" aria-hidden="true"><span class="s32-sin">${esc(w)}</span></span></span>`).join(' ');
    return `<div class="s32-lw" style="--i:${Math.min(k, 9)}"><p class="s32-line is-future" data-k="${k}" data-nonav>${words}</p></div>`;
  }
  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  LCStories.define('s32', {
    title: '편지',
    bg: '#7D1F3C',   /* 자주 (player ROW base) */
    html(d) {
      const lines = letterLines(d);
      const from = (d && d.letter && d.letter.from) || '하린';
      const to = (d && d.letter && d.letter.to) || '도윤';
      const sig = (d && d.letter && d.letter.sign) || (d && d.custom && d.couple.callB ? `사랑해, ${d.couple.callB}` : COPY.sig);
      const sigLen = Array.from(sig).length;
      const sigZ = sigLen > 8 ? Math.max(0.42, 8 / sigLen) : 1;
      // 낙관 (seal): a long buyer name keeps its first syllable
      const sealTxt = d && d.custom && Array.from(from).length > 3 ? ((d.couple.initialsKo && d.couple.initialsKo[0]) || Array.from(from)[0]) : from;
      const cover = d && d.custom ? (d.photos.cartao || d.photos.casal) : { src: PHOTOS + COPY.cover };
      const mg = LCKit.kr.svg.mugunghwa;
      return `
      <div class="k-scene tone-burgundy s32">
        <div class="s32-frame">
          <header class="s32-head"><div class="s32-float"><div class="s32-float2">
            <div class="s32-art" aria-hidden="true">
              <span class="s32-cover"><img src="${esc(cover.src)}" alt="" decoding="async"${d && d.custom && cover.focus ? ` style="object-position:${esc(cover.focus)}"` : ''}><span class="s32-tint"></span><span class="s32-gloss"></span></span>
              <span class="s32-heart">${LCKit.kr.svg.heart}</span>
            </div>
            <div class="s32-titles">
              <p class="s32-title">${esc(COPY.title(from))}</p>
              <p class="s32-sub"><span class="s32-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${esc(COPY.sub(to))}</p>
            </div>
          </div></div></header>
          <div class="s32-stage">
            <div class="s32-paper k-hanji" aria-hidden="true">
              <span class="s32-margin"></span>
              <span class="s32-press">${mg}</span><span class="s32-tape"></span>
            </div>
            <div class="s32-lyrics" role="region" aria-label="${esc(COPY.region)}">
              <div class="s32-list">
                ${lines.map(lineHTML).join('')}
                <div class="s32-sigslot" aria-label="${esc(sig)}, ${esc(COPY.from(from))}">
                  <span class="s32-sig"${sigZ < 1 ? ` style="--sz:${sigZ.toFixed(3)}"` : ''}>
                    <span class="s32-sig-ghost" aria-hidden="true">${esc(sig)}</span>
                    <span class="s32-sig-win" aria-hidden="true"><span class="s32-sig-txt">${esc(sig)}</span></span>
                    <span class="s32-from" aria-hidden="true">${esc(COPY.from(from))}<span class="s32-seal">${esc(sealTxt)}</span></span>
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
      /* ambient: 무궁화 petals drifting down the burgundy, behind the diary page */
      if (!R) LCKit.kr.petals(root, { n: 12, kind: 'mg', seed: 32, size: [1.8, 3.4], dur: [11, 16], z: 0 });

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
        // payoff: the signature lands -> a puff of 무궁화 petals around it, the seal thuds a beat later
        if (on && !R) {
          ctx.later(() => { const r = slot.querySelector('.s32-sig').getBoundingClientRect(), b = el.getBoundingClientRect();
            LCKit.kr.burst(el, { x: ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%', y: ((r.top + r.height / 2 - b.top) / b.height * 100).toFixed(1) + '%',
              n: 22, kind: 'petal', spread: 34, ctx }); }, 1150);
          ctx.later(() => ctx.sfx('stamp', { gain: 0.55 }), 2100);
        }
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
