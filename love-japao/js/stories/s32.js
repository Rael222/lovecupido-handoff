/* Love Cupido · Retrospectiva · tela 32 · "手紙" (gated, controls 'min', bgTap)
   和 · edição japonesa: sobre o 蘇芳, um 便箋 de washi com pautas verticais (縦罫); a carta da ゆい é escrita em
   縦書き, da direita para a esquerda, e cada verso acende frase por frase como um karaokê (a tinta 墨 desce sobre o
   rascunho claro). O papel corre sozinho para a direita para manter a coluna da vez à vista. Barra de progresso
   com tempo decorrido / total. Tocar num verso volta (ou pula) para ele. No fim, o nome ゆい no pé da coluna,
   o carimbo 結 e, ao lado, 「だいすきだよ、はると」 escrito à mão; aparece 「タップしてつぎへ」. Nunca avança sozinha.
   Tempo: t = 0 = início da onda (noren). A leitura começa em 1174 ms. Tudo no ctx.frame (pausa grátis);
   entradas e a assinatura são animações CSS por classe. */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ copy (ja) */
  const COPY = {
    title: (from) => `${from}からの手紙`,
    sub: (to) => `${to}へ`,
    region: '手紙を一行ずつ。行をタップすると、そこから読みなおせます。',
    next: 'タップしてつぎへ',
    sign: 'だいすきだよ、はると',
    fallback: ['はるとへ。きれいな言葉は書けないけれど、', 'この気持ちだけは、ちゃんとわかってる。', 'ありったけの愛をこめて'],
    fallbackC: (to) => [`${to}へ。きれいな言葉は書けないけれど、`, 'この気持ちだけは、ちゃんとわかってる。', 'ありったけの愛をこめて'],
  };

  /* ------------------------------------------------------------------ timing (ms) */
  const T = {
    play0: 1174,        // reading starts
    wordBase: 70,       // phrase sweep = base + perChar * characters (a calm Japanese reading pace)
    perChar: 88,
    minLine: 1400,      // shortest line hold
    gap: 480,           // breath after the last phrase of a line
    comma: 160, stop: 380,
    scroll: 900,        // cubic-bezier(.65, 0, .35, 1)
    fade: 600,
    anchor: 0.64,       // the current column never goes further left than 64 % of the sheet (from the right edge)
  };

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const bez = (x1, y1, x2, y2) => (LCKit && LCKit.bezier) ? LCKit.bezier(x1, y1, x2, y2) : ((x) => x);
  const EASE_SCROLL = bez(.65, 0, .35, 1);
  const EASE_CSS = bez(.25, .1, .25, 1);

  const fromOf = (d) => (d && d.letter && d.letter.from) || (d && d.couple && d.couple.from) || 'ゆい';
  const toOf = (d) => (d && d.letter && d.letter.to) || (d && d.couple && d.couple.to) || 'はると';
  function letterLines(d) {
    const own = (d && d.letter && Array.isArray(d.letter.lines)) ? d.letter.lines.filter((l) => String(l).trim()) : [];
    // a buyer's gift without a letter: the short fallback, addressed to their own person
    const L = own.length ? own.slice() : d && d.custom ? COPY.fallbackC(toOf(d)) : COPY.fallback.slice();
    const from = fromOf(d);
    // the closing name becomes the signature at the foot of the last column
    if (L.length > 1 && L[L.length - 1].replace(/[\s、。—-]/g, '') === String(from).replace(/\s/g, '')) L.pop();
    return L;
  }
  function lineHTML(text, k) {
    const parts = String(text).split(/(?<=[、。！？])/).reduce((a, seg) => a.concat(LCKit.phrases(seg)), []).filter((w) => w.trim());
    const words = parts.map((w) =>
      `<span class="s32-word">${esc(w)}<span class="s32-sweep" aria-hidden="true"><span class="s32-sin">${esc(w)}</span></span></span>`).join('<wbr>');
    return `<div class="s32-lw" style="--i:${Math.min(k, 9)}"><p class="s32-line is-future" data-k="${k}" data-nonav>${words}</p></div>`;
  }
  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  LCStories.define('s32', {
    title: '手紙',
    html(d) {
      const lines = letterLines(d);
      const from = fromOf(d), to = toOf(d);
      const sign = (d && d.letter && d.letter.sign) || COPY.sign;
      const seal = (d && d.couple && d.couple.kanji && d.couple.kanji[0]) || '結';
      return `
      <div class="k-scene tone-burgundy s32">
        <i class="wa-washi wa-washi--light"></i>
        ${LCKit.petalsHTML ? LCKit.petalsHTML({ count: 10, seed: 32, size: [.6, 1.05], dur: [12, 18], wind: -10, opacity: [.35, .6], cls: 's32-petals' }) : ''}
        <div class="s32-frame">
          <header class="s32-head">
            <div class="s32-art" aria-hidden="true"><div class="s32-swing wa-sway" style="--amp:2.4deg;--t:4.8s">
              <svg class="s32-env" viewBox="0 0 36 56"><rect class="s32-env-b" x="1" y="1" width="34" height="54" rx="1.6"/><path class="s32-env-f" d="M1 13.5h34"/><text class="s32-env-m" x="18" y="19" text-anchor="middle">〆</text></svg></div>
            </div>
            <div class="s32-titles">
              <p class="s32-title">${esc(COPY.title(from))}</p>
              <p class="s32-sub"><span class="s32-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${esc(COPY.sub(to))}</p>
            </div>
            ${window.LCKit && LCKit.tsuru ? LCKit.tsuru({ cls: 's32-crane', d: '250ms', paper: '#E7C77A', shade: '#C9A24A', deep: '#9C7A30', light: '#F3DFA6' }) : ''}
          </header>
          <div class="s32-stage">
            <div class="s32-paper">
              <i class="wa-washi"></i>
              <div class="s32-lyrics" role="region" aria-label="${esc(COPY.region)}">
                <div class="s32-list">
                  ${lines.map(lineHTML).join('')}
                  <div class="s32-sigslot" aria-label="${esc(from)}　${esc(sign)}">
                    <div class="s32-name" aria-hidden="true"><span class="s32-name-t">${esc(from)}</span>${LCKit.hanko(seal, { size: 'calc(8.6 * var(--k-fs))', rot: -3, cls: 's32-seal' })}</div>
                    <div class="s32-sign" aria-hidden="true">
                      <span class="s32-sig-ghost">${esc(sign)}</span>
                      <span class="s32-sig-win"><span class="s32-sig-txt">${esc(sign)}</span></span>
                    </div>
                  </div>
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

      /* ---- timing model per line / phrase */
      let acc = 0;
      const lines = Array.from(el.querySelectorAll('.s32-line')).map((p) => {
        let ws = 0;
        const words = Array.from(p.querySelectorAll('.s32-word')).map((w) => {
          const letters = (w.firstChild.textContent || '').replace(/[^\p{L}\p{N}]/gu, '').length;
          const dur = T.wordBase + T.perChar * Math.max(1, letters);
          const o = { sw: w.querySelector('.s32-sweep'), sin: w.querySelector('.s32-sin'), start: ws, dur, p: -1 };
          ws += dur; return o;
        });
        const text = p.textContent.trim();
        const tail = /[、,]$/.test(text) ? T.comma : /[。！？…!?]$/.test(text) ? T.stop : 0;
        const interval = Math.round((Math.max(T.minLine, ws + T.gap) + tail) / 50) * 50;
        const L = { p, wrap: p.parentElement, words, start: acc, sweep: ws, interval, state: '', op: tw(1) };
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
      /* vertical karaoke: the sumi copy is revealed from the top of the phrase down */
      function setSweep(w, p) {
        if (w.p === p) return; w.p = p;
        w.sw.style.transform = `translateY(${((p - 1) * 100).toFixed(2)}%)`;
        w.sin.style.transform = `translateY(${((1 - p) * 100).toFixed(2)}%)`;
      }

      /* ---- scroll: the sheet slides to the right (縦書き reads right -> left) */
      const scroll = tw(0);
      let W = lyr.clientWidth;
      const fromRight = (node) => list.offsetWidth - (node.offsetLeft + node.offsetWidth);
      const lineY = (L) => Math.max(0, fromRight(L.wrap) + L.wrap.offsetWidth - T.anchor * W);
      /* the ending: the signature columns come fully into view, resting on the sheet's left margin */
      const endY = () => Math.max(0, fromRight(slot) + slot.offsetWidth - (W - 2 * parseFloat(getComputedStyle(list).right || 0)));

      /* ---- state */
      let base = T.play0, cur = -1, ended = false, lastSec = -1, lastFill = -1;
      let lt = 0;
      ctx.on('hold', () => el.classList.add('is-held'));
      ctx.on('release', () => el.classList.remove('is-held'));
      function applyStates(k, now, snapScroll) {
        W = lyr.clientWidth;
        lines.forEach((L, j) => {
          const st = j < k ? (k - j <= 4 ? 'past' : 'done') : j === k ? 'current' : 'future';
          if (st !== L.state) {
            L.p.className = 's32-line is-' + st;
            L.state = st;
            if (st === 'past' || st === 'done') L.words.forEach((w) => setSweep(w, 1));
            if (st === 'future') L.words.forEach((w) => setSweep(w, 0));
          }
          go(L.op, st === 'done' ? 0.72 : 1, T.fade, EASE_CSS, now);
        });
        const y = ended ? endY() : lineY(lines[k]);
        if (snapScroll || R) { scroll.v = scroll.to = y; scroll.dur = 0; } else go(scroll, y, T.scroll, EASE_SCROLL, now);
      }
      const crane = el.querySelector('.s32-crane');
      function setEnded(on, now) {
        if (on === ended) return;
        ended = on;
        root.classList.toggle('is-sig', on);
        if (on && crane) crane.classList.add('is-open');            // 折り鶴: a gold paper crane folds itself open when the letter is done
        eq.classList.toggle('is-play', !on && now >= base);
        next.tabIndex = on ? 0 : -1;
        if (on && !R) ctx.later(() => ctx.sfx('stamp', { gain: 0.6 }), 900);
        go(scroll, on ? endY() : lineY(lines[cur]), T.scroll, EASE_SCROLL, now);
      }

      lines.forEach((L) => L.words.forEach((w) => setSweep(w, 0)));
      cur = 0; applyStates(0, 0, true);
      lines.forEach((L) => { L.op.v = L.op.to; L.op.dur = 0; });

      ctx.frame((dt) => {
        if (ctx.holding) return;
        lt += dt;
        const t = lt;
        const P = Math.min(TOTAL, Math.max(0, t - base));
        const playing = t >= base;
        if (playing && !ended && !eq.classList.contains('is-play')) eq.classList.add('is-play');
        let k = 0;
        while (k < lines.length - 1 && lines[k + 1].start <= P) k++;
        if (k !== cur) { cur = k; applyStates(k, t, false); }
        if (playing && P >= TOTAL && !ended) setEnded(true, t);
        /* phrase sweeps of the current line */
        const L = lines[cur], lp = P - L.start;
        L.words.forEach((w) => {
          let p = playing ? Math.min(1, Math.max(0, (lp - w.start) / w.dur)) : 0;
          if (R) p = p > 0 ? 1 : 0;
          setSweep(w, p);
        });
        lines.forEach((Ln) => {
          if (Ln.op.dur || Ln.dirty !== false) {
            Ln.p.style.opacity = stepTw(Ln.op, t).toFixed(3);
            Ln.dirty = !!Ln.op.dur;
          }
        });
        if (scroll.dur || scroll.last !== scroll.v) {
          const y = stepTw(scroll, t); scroll.last = y;
          list.style.transform = `translate3d(${y.toFixed(2)}px, 0, 0)`;
        }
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
