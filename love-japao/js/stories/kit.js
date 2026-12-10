/* =====================================================================
   Love Cupido - retrospective stories KIT helpers  ->  window.LCKit
   Pause-safe: every timed thing runs on the story ctx (ctx.later / ctx.frame) or on
   CSS animations (the engine pauses those with animation-play-state).
   Layout is read once at set-up; per frame only text, opacity or transforms change.
   Reduced motion (ctx.reduced or the media query): helpers jump to their final state.
   ===================================================================== */
(function () {
  'use strict';

  var uid = 0;
  var MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  var MON = MONTHS;
  var DAY = 864e5;
  var WEEK = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  var WEEK1 = ['日', '月', '火', '水', '木', '金', '土'];

  /* ---------------------------------------------------------------- Japanese text: phrase (文節) splitting
     CJK has no spaces, so word reveals split by Intl.Segmenter('ja') (falls back to characters) and glue the
     pieces back into phrases: short hiragana runs (particles, okurigana) stick to the word before them,
     closing punctuation never starts a phrase, opening brackets never end one. Between phrases a <wbr> gives
     the line breaker a clean opening, so titles wrap at natural phrase boundaries. */
  var CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
  var SEGMENTER = null;
  try { if (typeof Intl !== 'undefined' && Intl.Segmenter) SEGMENTER = new Intl.Segmenter('ja', { granularity: 'word' }); } catch (e) { SEGMENTER = null; }
  var CLOSE_RE = /^[、。，．・：；？！ー〜…‥」』）】〕〉》”’!?.,:;)\]}%％]+$/;
  var OPEN_RE = /[「『（【〔〈《“‘(\[]$/;
  var GLUE_RE = /^[ぁ-ゖゝゞー]{1,3}$/;
  function isCJK(t) { return CJK.test(String(t)); }
  function phrases(txt) {
    txt = String(txt);
    var segs = SEGMENTER ? Array.from(SEGMENTER.segment(txt), function (x) { return x.segment; }) : Array.from(txt);
    var out = [];
    segs.forEach(function (sg) {
      if (!sg) return;
      var prev = out.length ? out[out.length - 1] : null;
      var glue = prev !== null && !/\s$/.test(prev) && !/^\s/.test(sg) &&
        (CLOSE_RE.test(sg) || OPEN_RE.test(prev) || (GLUE_RE.test(sg) && CJK.test(prev.slice(-1))));
      if (glue) out[out.length - 1] = prev + sg; else out.push(sg);
    });
    return out;
  }
  /* jaWrap(text) -> escaped HTML with <wbr> only between 文節 (pair with word-break: keep-all). On top of
     phrases(), never opens a break inside a kanji or katakana compound (Intl.Segmenter splits 何|度, 誕生|日, スマ|ホ). */
  var KAN = /[㐀-鿿豈-﫿々]/, KATA = /[゠-ヿ]/;
  function jaWrap(txt) {
    var out = [];
    phrases(txt).forEach(function (ph) {
      var prev = out.length ? out[out.length - 1] : '', a = prev.slice(-1), b = ph.charAt(0);
      if (prev && ((KAN.test(a) && KAN.test(b)) || (KATA.test(a) && KATA.test(b)))) out[out.length - 1] = prev + ph; else out.push(ph);
    });
    return out.map(esc).join('<wbr>');
  }
  function kanjiNum(n) {
    var D = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    n = Math.floor(Math.abs(n));
    if (n < 10) return D[n];
    if (n < 100) return (n >= 20 ? D[Math.floor(n / 10)] : '') + '十' + (n % 10 ? D[n % 10] : '');
    if (n < 1000) return (n >= 200 ? D[Math.floor(n / 100)] : '') + '百' + (n % 100 ? kanjiNum(n % 100) : '');
    return String(n);
  }

  /* ---------------------------------------------------------------- easing */
  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    function dx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, d, x2v;
      for (i = 0; i < 8; i++) {
        x2v = sx(t) - x; if (Math.abs(x2v) < 1e-5) return sy(t);
        d = dx(t); if (Math.abs(d) < 1e-6) break;
        t -= x2v / d;
      }
      var lo = 0, hi = 1; t = x;
      for (i = 0; i < 30; i++) { x2v = sx(t); if (Math.abs(x2v - x) < 1e-5) break; if (x > x2v) lo = t; else hi = t; t = (lo + hi) / 2; }
      return sy(t);
    };
  }
  var ease = {
    out: bezier(0.16, 1, 0.3, 1),        // house ease: entrances, count-ups (reference 900 ms)
    io: bezier(0.7, 0, 0.2, 1),          // long date scrub today -> day one (reference story 16: 2.3 s)
    scrub: bezier(0.65, 0, 0.35, 1),     // short readable scrub, one day per step (reference story 07: 1.94 s)
    scrubW: bezier(0.65, 0, 0.4, 1),     // week steps (reference story 08: 1.725 s)
    inOutCubic: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    slide: bezier(0.5, 0, 0.3, 1),
    linear: function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  };

  /* ---------------------------------------------------------------- env */
  function reduced(ctx) {
    if (ctx && typeof ctx.reduced === 'boolean') return ctx.reduced;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function isPaused(ctx) {
    if (!ctx) return false;
    var p = ctx.paused;
    return typeof p === 'function' ? !!p.call(ctx) : !!p;
  }
  /* pausable timeout */
  function later(ctx, fn, ms) {
    ms = ms || 0;
    if (ctx && typeof ctx.later === 'function') return ctx.later(fn, ms);
    return setTimeout(fn, ms);
  }
  /* pausable frame loop: step(elapsedMs, dtMs) -> return false to stop.
     Elapsed time only grows while frames run and the story is not paused.
     Under the engine (ctx.frame passes (dt, storyT)) the loop follows the STORY CLOCK: elapsed = ctx.t - ctx.t at
     start, so counters stay in step with the CSS timeline under frame drops and under LCStories._clock.step(). */
  function loop(ctx, step) {
    var t = 0, last = 0, stopped = false, handle = null;
    var t0 = ctx && typeof ctx.t === 'number' ? ctx.t : null, lastT = t0;
    function stop() {
      if (stopped) return; stopped = true;
      if (typeof handle === 'function') { try { handle(); } catch (e) {} }
      else if (typeof handle === 'number' && ctx && typeof ctx.clear === 'function') ctx.clear(handle);
      else if (handle && typeof handle.cancel === 'function') handle.cancel();
      else if (handle && typeof handle.stop === 'function') handle.stop();
    }
    function frame(fdt, ft) {
      if (stopped) return false;
      var dt;
      if (t0 !== null && typeof ft === 'number') {
        dt = Math.max(0, ft - lastT); lastT = ft; t = ft - t0;
      } else {
        var now = performance.now();
        dt = last ? now - last : 0;
        last = now;
        if (dt > 120) dt = 16.7;          // resumed after a pause / hidden tab: continue, never jump
        else if (dt > 64) dt = 64;
        if (isPaused(ctx)) return true;
        t += dt;
      }
      if (step(t, dt) === false) { stop(); return false; }
      return true;
    }
    if (ctx && typeof ctx.frame === 'function') {
      handle = ctx.frame(frame);
    } else {
      var raf = function () { if (frame() !== false && !stopped) requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    return stop;
  }
  /* run [ms, fn] pairs on ctx timers */
  function timeline(ctx, steps) {
    steps.forEach(function (s) { later(ctx, s[1], s[0]); });
  }
  /* style="--d:..ms" on a list, every `step` ms from `start` */
  function stagger(els, start, step, prop) {
    var list = typeof els === 'string' ? document.querySelectorAll(els) : els;
    Array.prototype.forEach.call(list, function (el, i) { el.style.setProperty(prop || '--d', Math.round((start || 0) + i * (step == null ? 420 : step)) + 'ms'); });
    return list;
  }

  /* ---------------------------------------------------------------- formatting */
  function fmt(n, decimals) {
    decimals = decimals || 0;
    var neg = n < 0; n = Math.abs(n);
    var s = n.toFixed(decimals), parts = s.split('.');
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + int + (decimals ? '.' + parts[1] : '');
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  /* one layout read: px per 1cqw inside `host` */
  function cqPx(host) {
    var p = el('i');
    p.style.cssText = 'position:absolute;left:0;top:0;width:100cqw;height:0;visibility:hidden;pointer-events:none';
    host.appendChild(p);
    var w = p.offsetWidth / 100;
    host.removeChild(p);
    return w || (window.innerWidth / 100);
  }

  /* ---------------------------------------------------------------- words(el, opts)
     Splits text into masked words (.k-w > .k-wi) or chars (.k-c) and sets --i on each.
     CSS (kit.css) animates them when the story gets .is-in:
       words: rise from 150% inside a clip, 700 ms house ease, stagger --ws (default 70 ms)
       chars: opacity + .5em rise, 600 ms, stagger 45 ms
     opts: { stagger: ms, delay: ms, chars: bool, dur: ms }  -> returns the count */
  function words(root, o) {
    o = o || {};
    if (root.__kWords) return root.__kWords;
    var chars = !!o.chars, i = 0;
    var label = root.textContent.replace(/\s+/g, ' ').trim();
    function wrapText(node) {
      var parts = splitWords(node.textContent), frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (p === '\u200b') { frag.appendChild(el('wbr')); return; }
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        if (chars) {
          var w = el('span', 'k-cw'); w.style.cssText = 'display:inline-block;white-space:nowrap';
          Array.from(p).forEach(function (ch) { var c = el('span', 'k-c', ch); c.style.setProperty('--i', i++); w.appendChild(c); });
          frag.appendChild(w);
        } else {
          var m = el('span', 'k-w'), inner = el('span', 'k-wi', p);
          inner.style.setProperty('--i', i++);
          m.appendChild(inner); frag.appendChild(m);
        }
      });
      node.parentNode.replaceChild(frag, node);
    }
    (function walk(n) {
      Array.from(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) { if (c.textContent.length) wrapText(c); }
        else if (c.nodeType === 1 && c.tagName !== 'BR' && !c.classList.contains('k-w')) walk(c);
      });
    })(root);
    root.classList.add(chars ? 'k-chars' : 'k-words');
    if (o.stagger != null) root.style.setProperty('--ws', o.stagger + 'ms');
    if (o.delay != null) root.style.setProperty('--wd', o.delay + 'ms');
    if (o.dur != null) root.style.setProperty('--k-wdur', o.dur + 'ms');
    if (label && !root.hasAttribute('aria-label')) root.setAttribute('aria-label', label);
    Array.from(root.children).forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });
    root.__kWords = i;
    return i;
  }

  /* ---------------------------------------------------------------- wordsHTML(text, opts)
     Same split as words(), but as a markup string for html(d), so the words exist (hidden) before the
     engine adds .is-in and their delays count from the same moment as every other entrance.
     '\n' -> line break, *word* -> <em> (accent colour). opts: { chars: bool, start: first --i }
     Put class "k-words" (or "k-chars") and an aria-label on the parent yourself:
       `<h2 class="k-title k-words" style="--wd:900ms;--ws:68ms" aria-label="O caminho até aqui">${LCKit.wordsHTML('O caminho\naté aqui')}</h2>` */
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* split a run of text into words (Latin: by spaces) or phrases (Japanese); '\u200b' marks a <wbr> */
  function splitWords(txt) {
    var out = [];
    String(txt).split(/(\s+)/).forEach(function (w) {
      if (!w) return;
      if (/^\s+$/.test(w) || !isCJK(w)) { out.push(w); return; }
      phrases(w).forEach(function (ph, k) { if (k) out.push('\u200b'); out.push(ph); });
    });
    return out;
  }
  function wordsHTML(text, o) {
    o = o || {};
    var i = o.start || 0, out = [];
    String(text).split('\n').forEach(function (line, li) {
      if (li) out.push('<br>');
      var parts = line.split(/(\*[^*]+\*)/);
      var lineOut = [];
      parts.forEach(function (part) {
        if (!part) return;
        var hot = /^\*[^*]+\*$/.test(part), txt = hot ? part.slice(1, -1) : part;
        splitWords(txt).forEach(function (w) {
          if (!w) return;
          if (w === '\u200b') { lineOut.push('<wbr>'); return; }
          if (/^\s+$/.test(w)) { lineOut.push(' '); return; }
          var inner;
          if (o.chars) inner = '<span class="k-cw" style="display:inline-block;white-space:nowrap">' + Array.from(w).map(function (ch) { return '<span class="k-c" style="--i:' + (i++) + '">' + esc(ch) + '</span>'; }).join('') + '</span>';
          else inner = '<span class="k-w"><span class="k-wi" style="--i:' + (i++) + '">' + esc(w) + '</span></span>';
          lineOut.push(hot ? '<em>' + inner + '</em>' : inner);
        });
      });
      out.push(lineOut.join(''));
    });
    return '<span aria-hidden="true">' + out.join('') + '</span>';
  }

  /* ---------------------------------------------------------------- fit(el, opts)
     Sets font-size (in cqw) so the element's text fits its own box width on one line.
     el must be block-level (or have a width). opts: { max: cqw, min: cqw, wrap: false }
     Accepts a single element, a NodeList or an array. Re-runs once when web fonts finish. */
  function fit(target, o) {
    o = o || {};
    var list = target && target.length != null && !target.tagName ? Array.from(target) : [target];
    function run() {
      list.forEach(function (e) {
        if (!e || !e.isConnected) return;
        if (o.wrap !== true) e.style.whiteSpace = 'nowrap';
        var cur = parseFloat(getComputedStyle(e).fontSize);
        var box = e.getBoundingClientRect().width;
        var r = document.createRange(); r.selectNodeContents(e);
        var need = r.getBoundingClientRect().width;
        if (!cur || !box || !need) return;
        // box and need are both measured in screen px, so ancestor transforms (engine zoom) cancel out
        var px = cur * (box / need) * 0.995;
        var cq = px / cqPx(e.parentElement || e);
        if (o.max) cq = Math.min(cq, o.max);
        if (o.min) cq = Math.max(cq, o.min);
        e.style.fontSize = cq.toFixed(3) + 'cqw';
      });
    }
    run();
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(run);
    return target;
  }

  /* ---------------------------------------------------------------- marquee(el, opts)
     Turns el's children into an endless marquee: [seq][seq copy] translated -50% by CSS.
     opts: { dir: 'left'|'right'|'up'|'down', speed: cqw per second, dur: seconds per loop,
             offset: 0..1 phase, reps: force repetitions }
     Reference speeds: ribbons 11.5 cqw/s (19 s loops), ghost numerals / words 6.4 cqw/s (34 s),
     vertical band 23.6 cqw/s (9 s). */
  function marquee(root, o) {
    o = o || {};
    if (root.__kMq) return root.__kMq;
    var dir = o.dir || 'left', vertical = dir === 'up' || dir === 'down';
    root.classList.add('k-marquee', 'k-marquee--' + dir);
    var track = el('div', 'k-mq__track'), seq = el('div', 'k-mq__seq');
    Array.from(root.childNodes).forEach(function (n) { seq.appendChild(n); });
    track.appendChild(seq); root.appendChild(track);
    var originals = Array.from(seq.childNodes);
    /* layout px (offsetWidth / scrollWidth), not getBoundingClientRect: immune to ancestor transforms, so a
       marquee built inside a layer that starts at scaleX(0) (unrolling ribbons) or inside a settle scale still
       measures its real width */
    function measure() {
      var box = vertical ? root.offsetHeight : root.offsetWidth;
      var size = vertical ? Math.max(seq.offsetHeight, seq.scrollHeight) : Math.max(seq.offsetWidth, seq.scrollWidth);
      return { box: box, size: size, scale: 1, cq: cqPx(root) };
    }
    var m = measure(), reps = o.reps || (m.size > 0 && m.box > 0 ? Math.max(1, Math.ceil(m.box / m.size)) : 3);
    for (var r = 1; r < reps; r++) originals.forEach(function (n) { var c = n.cloneNode(true); if (c.setAttribute) c.setAttribute('aria-hidden', 'true'); seq.appendChild(c); });
    var copy = seq.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); track.appendChild(copy);
    var sizeCq = m.size > 0 ? (m.size * reps) / m.scale / m.cq : 0;
    var dur = o.dur || (sizeCq ? sizeCq / (o.speed || 11.5) : 20);
    track.style.setProperty('--k-mq-dur', dur.toFixed(2) + 's');
    if (o.offset) track.style.animationDelay = (-o.offset * dur).toFixed(2) + 's';
    var api = { el: root, track: track, dur: dur, reps: reps };
    root.__kMq = api;
    return api;
  }

  /* ---------------------------------------------------------------- countUp(ctx, el, opts)
     Reference: rAF updates, cubic-bezier(.16,1,.3,1), 900 ms, pt-BR grouping, rows 420 ms apart.
     opts: { to, from=0, dur=900, delay=0, ease, decimals=0, format(n)->string, onTick(v,p), onDone }
     The final value is laid out invisibly underneath so the width never jumps. */
  function countUp(ctx, root, o) {
    o = o || {};
    var to = +o.to, from = +(o.from || 0), dur = o.dur == null ? 900 : o.dur, dec = o.decimals || 0;
    var e = o.ease || ease.out, f = o.format || function (v) { return fmt(v, dec); };
    root.classList.add('k-count');
    root.textContent = '';
    var sizer = el('span', 'k-count__sizer', f(to)); sizer.setAttribute('aria-hidden', 'true');
    var val = el('span', 'k-count__val');
    root.appendChild(sizer); root.appendChild(val);
    var last = null;
    function set(v) { var s = f(dec ? +v.toFixed(dec) : Math.round(v)); if (s !== last) { val.textContent = s; last = s; } }
    var api = { el: root, done: false, set: set };
    function finish() { set(to); api.done = true; if (o.onDone) o.onDone(); }
    if (reduced(ctx) || dur <= 0) { finish(); return api; }
    set(from);
    later(ctx, function () {
      loop(ctx, function (t) {
        var p = Math.min(1, t / dur), v = from + (to - from) * e(p);
        set(v);
        if (o.onTick) o.onTick(v, p);
        if (p >= 1) { finish(); return false; }
      });
    }, o.delay || 0);
    return api;
  }

  /* ---------------------------------------------------------------- slot(ctx, el, opts)
     Slot-machine digit roller. Every digit is a reel (.k-slot__reel > __drum > __strip) that spins
     `turns` full turns and lands on its digit with a small overshoot; the drum is stretched
     scaleY 1.5 -> 1 while it spins (reads as motion blur). Lines ('\n' in the value) start
     `lineStagger` ms apart and fade in over 180 ms. All CSS animations (pause-safe).
     Reference: lines 160 ms apart, ~1000 ms spin, stretch 1.5, overshoot ~9% of a cell.
     opts: { value, dur=1000, delay=0, lineStagger=160, digitStagger=0, turns=2, stretch=1.5, over=.09 }
     returns { set(value, {dur, delay, turns, stretch}) }  - set() rolls only the digits that changed
     (forward), e.g. for a live minute counter. */
  function slot(ctx, root, o) {
    o = o || {};
    var red = reduced(ctx);
    var dur = o.dur == null ? 1000 : o.dur, lineStagger = o.lineStagger == null ? 160 : o.lineStagger;
    var digitStagger = o.digitStagger || 0, turns = o.turns == null ? 2 : o.turns;
    var stretch = o.stretch == null ? 1.5 : o.stretch, over = o.over == null ? 0.09 : o.over;
    var reels = [];
    root.classList.add('k-slot');
    root.style.setProperty('--k-dur', dur + 'ms');

    function strip(reel, fromD, toD, nTurns, delay, rdur, rstretch) {
      var steps = nTurns * 10 + ((toD - fromD + 10) % 10);
      var cells = steps + 2, frag = document.createDocumentFragment();
      for (var k = 0; k < cells; k++) frag.appendChild(el('span', null, String((fromD + k) % 10)));
      var s = reel.strip;
      s.textContent = ''; s.appendChild(frag);
      var pct = function (x) { return (-x / cells * 100).toFixed(4) + '%'; };
      s.style.setProperty('--k-from', '0%');
      s.style.setProperty('--k-to', pct(steps));
      s.style.setProperty('--k-over', pct(steps + (steps ? over : 0)));
      reel.digit = toD;
      if (red || steps === 0) return;
      reel.flip = !reel.flip;
      reel.node.style.setProperty('--k-anim', reel.flip ? 'k-reel-b' : 'k-reel-a');
      reel.node.style.setProperty('--k-anim2', reel.flip ? 'k-drum-b' : 'k-drum-a');
      reel.node.style.setProperty('--k-delay', Math.round(delay) + 'ms');
      if (rdur != null) reel.node.style.setProperty('--k-dur', rdur + 'ms');
      reel.node.style.setProperty('--k-stretch', rstretch);
    }

    function build(value) {
      root.textContent = ''; reels = [];
      var text = String(value), lines = text.split('\n');
      root.setAttribute('aria-label', text.replace(/\n/g, ''));
      lines.forEach(function (line, li) {
        var L = el('span', 'k-slot__line');
        L.setAttribute('aria-hidden', 'true');
        L.style.setProperty('--k-delay', Math.round((o.delay || 0) + li * lineStagger) + 'ms');
        var di = 0;
        Array.from(line).forEach(function (ch) {
          if (/\d/.test(ch)) {
            var node = el('span', 'k-slot__reel'), drum = el('span', 'k-slot__drum'), s = el('span', 'k-slot__strip');
            drum.appendChild(s); node.appendChild(drum); L.appendChild(node);
            var reel = { node: node, strip: s, digit: 0, flip: false };
            reels.push(reel);
            var d = +ch;
            var delay = (o.delay || 0) + li * lineStagger + di * digitStagger;
            reel.flip = true; // first roll uses k-reel-a
            strip(reel, 0, d, turns, delay, null, stretch);
            di++;
          } else {
            L.appendChild(el('span', 'k-slot__sep', ch));
          }
        });
        root.appendChild(L);
      });
      if (!red) {
        // first roll: per-line delay comes from the line (reels inherit), so drop the reel-level one
        reels.forEach(function (r) { r.node.style.removeProperty('--k-delay'); });
        if (digitStagger) {
          var idx = 0;
          Array.from(root.children).forEach(function (L, li) {
            Array.from(L.querySelectorAll('.k-slot__reel')).forEach(function (n, di) {
              n.style.setProperty('--k-delay', Math.round((o.delay || 0) + li * lineStagger + di * digitStagger) + 'ms'); idx++;
            });
          });
        }
        root.classList.add('is-rolling');
      }
    }

    function digitsOf(v) { return String(v).replace(/\D/g, ''); }
    build(o.value == null ? 0 : o.value);

    return {
      el: root,
      set: function (value, so) {
        so = so || {};
        var nd = digitsOf(value), cur = reels.map(function (r) { return r.digit; }).join('');
        var shape = String(value).replace(/\d/g, '0'), oldShape = root.getAttribute('aria-label').replace(/\d/g, '0');
        if (nd.length !== cur.length || shape.replace(/\n/g, '') !== oldShape) { o.value = value; o.delay = so.delay || 0; build(value); return; }
        root.setAttribute('aria-label', String(value).replace(/\n/g, ''));
        reels.forEach(function (r, i) {
          var d = +nd[i];
          if (d === r.digit) return;
          strip(r, r.digit, d, so.turns || 0, so.delay || 0, so.dur == null ? 620 : so.dur, so.stretch == null ? 1.18 : so.stretch);
        });
        if (!red) root.classList.add('is-rolling');
      }
    };
  }

  /* ---------------------------------------------------------------- ticker(ctx, el, from, to, opts)
     Date that scrubs from `from` to `to` (usually back in time), one value per frame, with
     motion blur while it runs fast (a pre-blurred copy cross-fades in with speed: opacity only).
     Reference: 2.3 s, cubic-bezier(.7,0,.2,1), blur only during the fast middle part.
     opts: { dur=2300, delay=0, ease, format: 'long'|'short'|'numeric'|'weekday'|fn(Date)->string|string[],
             step=0 (days per visible step: 0 = whatever the frame lands on, 1 = every day readable,
             7 = whole weeks so the weekday never changes), blur=true, onStep(date) (fires when the shown
             value changes: hook a tick sound here), onTick(date, p), onDone(date) }
     Reference presets: story 16 (today -> day one, digits blur): defaults.
       story 07 (moon, D+30 -> D, every day): { dur:1940, delay:760, ease: LCKit.ease.scrub, step:1 }
       story 08 (season, D+364 -> D, by weeks): { dur:1725, delay:740, ease: LCKit.ease.scrubW, step:7 }
     'long'  -> "12 de fevereiro de 2021" (one text)
     'short' -> parts "12" "FEV" "2021" in .k-tick__d / .k-tick__m / .k-tick__y (style the year with
                --k-tick-y) */
  function toDay(d) {
    if (typeof d === 'string') { var m = d.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY; d = new Date(d); }
    if (typeof d === 'number') return d;
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
  }
  function fromDay(n) { var x = new Date(n * DAY); return { d: x.getUTCDate(), m: x.getUTCMonth(), y: x.getUTCFullYear(), date: new Date(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()) }; }
  var FORMATS = {
    long: function (p) { return p.y + '年' + (p.m + 1) + '月' + p.d + '日'; },
    short: function (p) { return [String(p.y) + '年', MON[p.m], p.d + '日']; },          /* parts in Japanese order: 年 月 日 */
    numeric: function (p) { return p.y + '.' + String(p.m + 1).padStart(2, '0') + '.' + String(p.d).padStart(2, '0'); },
    weekday: function (p) { return p.y + '年' + (p.m + 1) + '月' + p.d + '日（' + WEEK1[p.date.getDay()] + '）'; }
  };
  var FORMAT_CLS = { short: ['k-tick__y', 'k-tick__m', 'k-tick__d'] };
  function ticker(ctx, root, from, to, o) {
    o = o || {};
    var a = toDay(from), b = toDay(to), span = b - a;
    var dur = o.dur == null ? 2300 : o.dur, e = o.ease || ease.io;
    var fmtr = typeof o.format === 'function' ? function (p) { return o.format(p.date, p); } : (FORMATS[o.format || 'long']);
    var useBlur = o.blur !== false;
    root.classList.add('k-tick');
    root.textContent = '';
    var sharp = el('span', 'k-tick__l k-tick__sharp'), blur = useBlur ? el('span', 'k-tick__l k-tick__blur') : null;
    if (blur) blur.setAttribute('aria-hidden', 'true');
    root.appendChild(sharp); if (blur) root.appendChild(blur);
    var cls = FORMAT_CLS[o.format] || ['k-tick__d', 'k-tick__m', 'k-tick__y'];
    var slots = null, lastKey = null, lastOp = -1;
    function render(v) {
      var key = Array.isArray(v) ? v.join('|') : v;
      if (key === lastKey) return; lastKey = key;
      if (!Array.isArray(v)) { sharp.textContent = v; if (blur) blur.textContent = v; root.setAttribute('aria-label', v); return; }
      if (!slots) {
        slots = [[], []];
        [sharp, blur].forEach(function (layer, li) {
          if (!layer) return;
          v.forEach(function (_, i) { if (i) layer.appendChild(document.createTextNode(' ')); var s = el('span', 'k-tick__p ' + (cls[i] || '')); layer.appendChild(s); slots[li].push(s); });
        });
      }
      v.forEach(function (txt, i) { if (slots[0][i].textContent !== txt) { slots[0][i].textContent = txt; if (slots[1][i]) slots[1][i].textContent = txt; } });
      root.setAttribute('aria-label', v.join(' '));
    }
    function opac(k) {
      if (!blur) return;
      k = Math.round(k * 20) / 20;
      if (k === lastOp) return; lastOp = k;
      blur.style.opacity = k; sharp.style.opacity = (1 - 0.85 * k).toFixed(2);
    }
    var api = { el: root, done: false };
    var step = o.step || 0, shown = null;
    function at(p) {
      if (!step) return fromDay(Math.round(a + span * p));
      var rem = span * (1 - p), k = Math.abs(rem) / step;   // distance still to travel, in steps
      k = step === 1 ? Math.floor(k + 1e-9) : Math.ceil(k - 1e-9);
      return fromDay(b - (rem < 0 ? -1 : 1) * k * step);
    }
    function finish() { render(fmtr(at(1))); opac(0); api.done = true; if (o.onDone) o.onDone(at(1).date); }
    if (reduced(ctx) || dur <= 0 || span === 0) { finish(); return api; }
    render(fmtr(at(0)));
    var prev = 0;
    later(ctx, function () {
      loop(ctx, function (t, dt) {
        var p = Math.min(1, t / dur), q = e(p);
        var cur = at(q); render(fmtr(cur));
        if (o.onStep && cur.date.getTime() !== shown) { if (shown !== null) o.onStep(cur.date); shown = cur.date.getTime(); }
        if (dt > 0) { var speed = Math.abs((q - prev) * span) / (dt / 1000); opac(Math.max(0, Math.min(1, (speed - 60) / 420))); }
        prev = q;
        if (o.onTick) o.onTick(cur.date, p);
        if (p >= 1) { finish(); return false; }
      });
    }, o.delay || 0);
    return api;
  }

  /* ---------------------------------------------------------------- swap(el, text, opts)
     Replaces a short text with a vertical roll (old goes up and out, new comes in from below).
     Pure CSS animations; the old node is removed on a ctx timer. Used for stepping labels
     ("dia 1" -> "6 meses" -> "1 ano"), kicker changes ("HOJE" -> "REBOBINANDO") and
     stepped counters (100 -> 52 -> 38).  opts: { dur=420, dir: 'up'|'down', ctx } */
  function swap(root, text, o) {
    o = o || {};
    var dur = o.dur == null ? 420 : o.dur;
    root.classList.add('k-swap');
    var old = root.querySelector('.k-swap__cur');
    if (!old) { old = el('span', 'k-swap__cur', root.textContent); root.textContent = ''; root.appendChild(old); }
    if (old.textContent === String(text)) return;
    var nw = el('span', 'k-swap__cur', String(text));
    root.style.setProperty('--k-swap-dur', dur + 'ms');
    if (reduced(o.ctx)) { root.replaceChild(nw, old); return; }
    old.className = 'k-swap__out' + (o.dir === 'down' ? ' is-down' : '');
    nw.className = 'k-swap__cur k-swap__in' + (o.dir === 'down' ? ' is-down' : '');
    root.appendChild(nw);
    later(o.ctx, function () { if (old.parentNode) old.parentNode.removeChild(old); nw.classList.remove('k-swap__in'); }, dur + 30);
  }

  /* ---------------------------------------------------------------- ring(el, text, opts)
     Text on a circle (round stamps / seals). Builds an svg.k-ring inside el (el should be a
     square, e.g. .k-seal). opts: { size: font size in % of the diameter (10), inset: % (9),
     start: degrees offset (0 = starts at 9 o'clock going over the top) } */
  function ring(root, text, o) {
    o = o || {};
    var id = 'k-ring-' + (++uid), r = 50 - (o.inset == null ? 9 : o.inset);
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'k-ring'); svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('id', id); path.setAttribute('fill', 'none');
    path.setAttribute('d', 'M50,50 m-' + r + ',0 a' + r + ',' + r + ' 0 1,1 ' + 2 * r + ',0 a' + r + ',' + r + ' 0 1,1 -' + 2 * r + ',0');
    var t = document.createElementNS(NS, 'text');
    t.setAttribute('font-size', o.size || 10);
    t.setAttribute('textLength', (2 * Math.PI * r * 0.985).toFixed(2));
    t.setAttribute('lengthAdjust', 'spacing');
    var tp = document.createElementNS(NS, 'textPath');
    tp.setAttribute('href', '#' + id); tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id);
    tp.setAttribute('startOffset', ((o.start || 0) / 360 * 100) + '%');
    tp.textContent = text;
    t.appendChild(tp); svg.appendChild(path); svg.appendChild(t);
    if (o.rotate) svg.style.rotate = o.rotate + 'deg';
    root.insertBefore(svg, root.firstChild);
    if (!root.hasAttribute('aria-label')) root.setAttribute('aria-label', text);
    return svg;
  }

  /* =====================================================================
     和 · JAPANESE MOTIF BUILDERS (markup strings for html(d); styles in kit.css "JAPANESE MOTIFS")
     ===================================================================== */
  function rng(seed) { var x = (seed >>> 0) || 1; return function () { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e6) / 1e6; }; }

  /* petalsHTML({ count=14, seed=7, size=[.7,1.25], dur=[9,15], wind=-16 (cqw drift over the fall), sway=5,
                  colors=[[light, dark], ...], opacity=[.75,.95], cls='', z })
     Drifting sakura petals for a full-bleed layer. Negative delays: the sky is already full at t = 0.
     Pure CSS (pauses with the story); reduced motion: petals rest, scattered (is-static is added by CSS hooks). */
  var PETAL_COLS = [['#FBE3E8', '#F0A9B8'], ['#F9D5DD', '#E58FA3'], ['#FFF1F3', '#F4BCC8'], ['#F6C9D3', '#DC7F96']];
  function petalsHTML(o) {
    o = o || {};
    var n = Math.min(28, o.count == null ? 14 : o.count), r = rng(o.seed || 7), out = [];   // capped for phones
    var sz = o.size || [0.7, 1.25], du = o.dur || [9, 15], cols = o.colors || PETAL_COLS, op = o.opacity || [0.75, 0.95];
    var wind = o.wind == null ? -16 : o.wind, sway = o.sway == null ? 5 : o.sway;
    for (var i = 0; i < n; i++) {
      // depth z (0 far .. 1 near): near petals are bigger, faster, more opaque and drift wider (parallax)
      var z = r(), c = cols[i % cols.length], dur = du[1] - (du[1] - du[0]) * z * (0.75 + r() * 0.25);
      var st = '--x:' + (r() * 112 - 6).toFixed(1) + '%;--y:' + (8 + r() * 84).toFixed(1) + '%;--s:' + (sz[0] + z * (sz[1] - sz[0])).toFixed(2) +
        ';--dur:' + dur.toFixed(2) + 's;--del:' + (-r() * dur).toFixed(2) + 's;--dx:' + (wind * (0.5 + z * 0.9)).toFixed(1) + 'cqw;--sw:' + (sway * (0.4 + z * 0.9)).toFixed(1) +
        'cqw;--r0:' + Math.round(r() * 360) + 'deg;--fl:' + (2.2 + r() * 2.4).toFixed(2) + 's;--o:' + (op[0] + z * (op[1] - op[0])).toFixed(2) + ';--c1:' + c[0] + ';--c2:' + c[1];
      var shp = o.shapes ? o.shapes[i % o.shapes.length] : o.shape;
      out.push('<span class="wa-petal' + (shp ? ' wa-petal--' + shp : '') + (z < 0.3 ? ' is-far' : '') + '" style="' + st + '"><i></i></span>');
    }
    var red = false; try { red = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]reduced=1/.test(location.search); } catch (e) { /* */ }
    return '<div class="wa-petals' + (red ? ' is-static' : '') + (o.cls ? ' ' + o.cls : '') + '" aria-hidden="true"' + (o.z != null ? ' style="--wa-petals-z:' + o.z + '"' : '') + '>' + out.join('') + '</div>';
  }
  function petals(ctx, host, o) {
    o = o || {};
    if (reduced(ctx)) o.cls = (o.cls ? o.cls + ' ' : '') + 'is-static';
    host.insertAdjacentHTML('beforeend', petalsHTML(o));
    return host.lastElementChild;
  }

  /* hanko(['結','陽'] | '結陽', { size: '16cqw', round, solid, cls: 'k-up'/'wa-stamp', d: '900ms', rot: -4, label })
     A vermilion seal. 1 char = big single glyph; 2-4 chars = columns read right-to-left (Japanese order). */
  function hanko(chars, o) {
    o = o || {};
    var list = Array.isArray(chars) ? chars : Array.from(String(chars));
    var st = (o.size ? '--s:' + o.size + ';' : '') + (o.d ? '--d:' + o.d + ';' : '') + (o.rot != null ? '--wa-hanko-r:' + o.rot + 'deg;' : '') + (o.color ? '--wa-hanko-c:' + o.color + ';' : '');
    var cls = 'wa-hanko' + (list.length === 1 ? ' wa-hanko--1' : '') + (o.round ? ' wa-hanko--round' : '') + (o.solid ? ' wa-hanko--solid' : '') + (o.cls ? ' ' + o.cls : '');
    var cols = list.length > 2 ? [list.slice(0, 2).join(''), list.slice(2).join('')] : list;
    return '<span class="' + cls + '"' + (st ? ' style="' + st + '"' : '') + (o.label ? ' role="img" aria-label="' + esc(o.label) + '"' : ' aria-hidden="true"') + '><b class="wa-hanko__ink"></b><span class="wa-hanko__in">' +
      cols.map(function (c) { return '<i>' + esc(c) + '</i>'; }).join('') + '</span></span>';
  }

  /* enso({ size: '60cqw', start: -70 (deg, 0 = 3 o'clock, clockwise), gap: 34 (deg left open), weight: 1 (stroke),
            seed: 3, cls, d: '400ms' (draw delay), dur: '1.6s', label })
     円相: a single brush circle, thick where the brush lands, thinning to a dry, streaky tail. Built as a filled
     shape and revealed by a masked stroke that draws itself when the story enters. */
  function enso(o) {
    o = o || {};
    var id = 'wa-enso-' + (++uid), r = rng(o.seed || 3), cx = 100, cy = 100, R = 74, W = 11 * (o.weight || 1);
    var a0 = (o.start == null ? -70 : o.start) * Math.PI / 180, sweep = (360 - (o.gap == null ? 34 : o.gap)) * Math.PI / 180;
    var ph1 = r() * 6.28, ph2 = r() * 6.28, n = 120, outer = [], inner = [];
    function wob(t) { return 2.4 * Math.sin(3 * t + ph1) + 1.3 * Math.sin(7 * t + ph2); }
    for (var i = 0; i <= n; i++) {
      var u = i / n, a = a0 + sweep * u;
      var w = W * (0.62 + 0.55 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5)) * (1 - 0.86 * Math.pow(u, 2.6));
      if (u < 0.04) w *= 0.75 + 6 * u;
      var rr = R + wob(a) - 3 * u, f = function (v) { return v.toFixed(2); };
      outer.push(f(cx + Math.cos(a) * (rr + w)) + ' ' + f(cy + Math.sin(a) * (rr + w)));
      inner.push(f(cx + Math.cos(a) * (rr - w * 0.9)) + ' ' + f(cy + Math.sin(a) * (rr - w * 0.9)));
    }
    var ink = 'M' + outer.join('L') + 'L' + inner.reverse().join('L') + 'Z';
    var a1 = a0 + sweep, large = sweep > Math.PI ? 1 : 0;
    var p0 = (cx + Math.cos(a0) * R).toFixed(2) + ' ' + (cy + Math.sin(a0) * R).toFixed(2), p1 = (cx + Math.cos(a1) * R).toFixed(2) + ' ' + (cy + Math.sin(a1) * R).toFixed(2);
    var reveal = 'M' + p0 + 'A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + p1;
    var streaks = '';
    for (var k = 0; k < 5; k++) {                       // かすれ: dry-brush gaps along the tail
      var off = (r() - 0.5) * W * 1.1, s0 = a0 + sweep * (0.5 + r() * 0.2), s1 = a0 + sweep * (0.9 + r() * 0.1), rk = R + off;
      streaks += '<path d="M' + (cx + Math.cos(s0) * rk).toFixed(2) + ' ' + (cy + Math.sin(s0) * rk).toFixed(2) + 'A' + rk.toFixed(2) + ' ' + rk.toFixed(2) + ' 0 0 1 ' +
        (cx + Math.cos(s1) * rk).toFixed(2) + ' ' + (cy + Math.sin(s1) * rk).toFixed(2) + '" fill="none" stroke="#000" stroke-width="' + (0.5 + r() * 1.1).toFixed(2) + '"/>';
    }
    var st = (o.size ? '--s:' + o.size + ';' : '') + (o.d ? '--d:' + o.d + ';' : '') + (o.dur ? '--wa-enso-dur:' + o.dur + ';' : '');
    return '<svg class="wa-enso' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 200 200"' + (st ? ' style="' + st + '"' : '') + (o.label ? ' role="img" aria-label="' + esc(o.label) + '"' : ' aria-hidden="true"') + '>' +
      '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="240"><path class="wa-enso__m" d="' + reveal + '" pathLength="1" stroke-width="' + (W * 2.9).toFixed(1) + '"/>' + streaks + '</mask>' +
      '<path class="wa-enso__ink" d="' + ink + '" mask="url(#' + id + ')"/></svg>';
  }


  /* hanabiHTML({ x:'50%', y:'40%', size:'46cqw', color:'#F2D58A', color2:'#F1BCC6', count:22 (max 32), d:'1200ms', cls, seed })
     花火: a one-shot chrysanthemum burst (pure CSS, transform/opacity): sparks fly out, sag with gravity and fade,
     with a soft flash at the core. Starts when the story enters, after --d. Several bursts = several calls. */
  function hanabiHTML(o) {
    o = o || {};
    var n = Math.min(32, o.count || 22), r = rng(o.seed || 11), sp = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 360 + (r() - 0.5) * 8, len = 0.78 + r() * 0.22;
      sp.push('<i style="--a:' + a.toFixed(1) + 'deg;--l:' + len.toFixed(2) + ';--c:' + (i % 3 === 2 && o.color2 ? o.color2 : (o.color || '#F2D58A')) + '"></i>');
    }
    var st = '--x:' + (o.x || '50%') + ';--y:' + (o.y || '40%') + ';--s:' + (o.size || '46cqw') + ';--d:' + (o.d || '0ms') + ';';
    return '<div class="wa-hanabi' + (o.cls ? ' ' + o.cls : '') + '" style="' + st + '" aria-hidden="true"><b></b>' + sp.join('') + '</div>';
  }
  /* fude({ seed, cls, d, color }) -> a tapered brush swash (viewBox 200 x 24) that sweeps in left to right */
  function fude(o) {
    o = o || {};
    var r = rng(o.seed || 5), n = 60, top = [], bot = [];
    for (var i = 0; i <= n; i++) {
      var u = i / n, x = 3 + 194 * u, mid = 13 - 3.2 * Math.sin(u * Math.PI * 0.9) + (r() - 0.5) * 0.5;
      var w = 8.5 * (0.55 + 0.6 * Math.min(1, u * 5)) * (1 - 0.88 * Math.pow(u, 3));
      top.push(x.toFixed(1) + ' ' + (mid - w / 2).toFixed(2)); bot.push(x.toFixed(1) + ' ' + (mid + w / 2 + (r() - 0.5) * 0.6).toFixed(2));
    }
    var st = (o.d ? '--d:' + o.d + ';' : '') + (o.color ? '--wa-fude-c:' + o.color + ';' : '');
    return '<svg class="wa-fude' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"' + (st ? ' style="' + st + '"' : '') + '><path d="M' + top.join('L') + 'L' + bot.reverse().join('L') + 'Z"/></svg>';
  }

  /* torii({ cls, color, label }) -> 鳥居 silhouette (明神鳥居: upturned 笠木, 島木, 額束, 貫, leaning pillars).
     viewBox 60 x 52, base line at y = 52, filled with currentColor (or --wa-torii-c). */
  function torii(o) {
    o = o || {};
    var d = 'M1 4.2Q30 9.4 59 4.2L57.6 8.6Q30 12.4 2.4 8.6Z' +          // 笠木 (kasagi), ends swept up
      'M7.5 9.6H52.5V12.6H7.5Z' +                                       // 島木 (shimaki)
      'M28.3 12.6H31.7V19.4H28.3Z' +                                    // 額束 (gakuzuka)
      'M5 19.4H55V22.6H5Z' +                                            // 貫 (nuki)
      'M13.2 11.2H17.6L18.8 52H12Z' +                                   // pillars, wider at the foot
      'M42.4 11.2H46.8L48 52H41.2Z';
    var st = (o.size ? '--s:' + o.size + ';' : '') + (o.color ? '--wa-torii-c:' + o.color + ';' : '');
    return '<svg class="wa-torii' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 60 52"' + (st ? ' style="' + st + '"' : '') +
      (o.label ? ' role="img" aria-label="' + esc(o.label) + '"' : ' aria-hidden="true"') + '><path d="' + d + '"/></svg>';
  }

  /* sensu({ leaves: 15, spread: 160, paper, paper2, rib, edge, cls, d, size }) -> 扇子 that opens on entry.
     viewBox 200 x 108, rivet (要) at 100,100. Paper between radius 36 and 94, alternate pleats shaded. */
  function sensu(o) {
    o = o || {};
    var n = o.leaves || 15, spread = (o.spread || 160) * Math.PI / 180, a0 = -Math.PI / 2 - spread / 2, step = spread / n;
    var R = 94, r = 36, cx = 100, cy = 100, f = function (v) { return v.toFixed(2); }, out = [];
    var paper = o.paper || '#F4E9D2', paper2 = o.paper2 || '#E6D6B6', rib = o.rib || '#4A2E1C', edge = o.edge || '#B08A3E';
    for (var i = 0; i < n; i++) {
      var a = a0 + i * step, b = a + step;
      var P = function (ang, rad) { return f(cx + Math.cos(ang) * rad) + ' ' + f(cy + Math.sin(ang) * rad); };
      var wedge = 'M' + P(a, r) + 'L' + P(a, R) + 'A' + R + ' ' + R + ' 0 0 1 ' + P(b, R) + 'L' + P(b, r) + 'A' + r + ' ' + r + ' 0 0 0 ' + P(a, r) + 'Z';
      var deg = -(i * step) * 180 / Math.PI;
      out.push('<g class="wa-sensu__leaf" style="--i:' + i + ';--r0:' + f(deg) + 'deg">' +
        '<path d="' + wedge + '" fill="' + (i % 2 ? paper2 : paper) + '"/>' +
        '<path d="M' + P(b, R) + 'A' + R + ' ' + R + ' 0 0 0 ' + P(a, R) + '" fill="none" stroke="' + edge + '" stroke-width="1.4"/>' +
        '<path d="M' + P(a, 4) + 'L' + P(a, r + 4) + '" stroke="' + rib + '" stroke-width="2.4" stroke-linecap="round"/></g>');
    }
    var last = a0 + spread;
    out.push('<g class="wa-sensu__leaf" style="--i:' + n + ';--r0:' + f(-spread * 180 / Math.PI) + 'deg"><path d="M' + f(cx + Math.cos(last) * 4) + ' ' + f(cy + Math.sin(last) * 4) + 'L' +
      f(cx + Math.cos(last) * (R + 1)) + ' ' + f(cy + Math.sin(last) * (R + 1)) + '" stroke="' + rib + '" stroke-width="3" stroke-linecap="round"/></g>');
    var st = (o.size ? '--s:' + o.size + ';' : '') + (o.d ? '--d:' + o.d + ';' : '');
    return '<svg class="wa-sensu' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 200 108"' + (st ? ' style="' + st + '"' : '') + ' aria-hidden="true">' +
      '<path d="M' + f(cx + Math.cos(a0) * 4) + ' ' + f(cy + Math.sin(a0) * 4) + 'L' + f(cx + Math.cos(a0) * (R + 1)) + ' ' + f(cy + Math.sin(a0) * (R + 1)) + '" stroke="' + rib + '" stroke-width="3" stroke-linecap="round"/>' +
      out.join('') + '<circle cx="100" cy="100" r="3.2" fill="' + edge + '" stroke="' + rib + '" stroke-width="1"/></svg>';
  }

  /* ---------------------------------------------------------------- 季節 seasonal layer
     seasonHTML(dateOrMonth, { seed, count, z, cls, density }) -> a full-bleed motif layer for the season of that
     date (Japan, northern hemisphere): 春 Mar-May sakura · 夏 Jun-Aug 蛍 fireflies · 秋 Sep-Nov 紅葉 momiji ·
     冬 Dec-Feb snow with a few 山茶花 (sasanqua camellia) petals. Pure CSS loops (pause with the story);
     reduced motion: everything rests in place. */
  var MOMIJI_COLS = [['#F08A4B', '#C2391F'], ['#F4B04A', '#D1622A'], ['#E0503A', '#8E1F14'], ['#F2C65A', '#D98A2B']];
  var SAZANKA_COLS = [['#F4A3B4', '#C8324A'], ['#F7C1CB', '#D94F68']];
  function seasonOf(x) {
    var m = typeof x === 'number' ? x : (x instanceof Date ? x.getMonth() : new Date().getMonth());
    return m >= 2 && m <= 4 ? 'haru' : m >= 5 && m <= 7 ? 'natsu' : m >= 8 && m <= 10 ? 'aki' : 'fuyu';
  }
  function hotaruHTML(o) {
    o = o || {};
    var n = o.count == null ? 12 : o.count, r = rng(o.seed || 11), out = [];
    for (var i = 0; i < n; i++) {
      var st = '--x:' + (4 + r() * 92).toFixed(1) + '%;--y:' + (30 + r() * 64).toFixed(1) + '%;--s:' + (0.7 + r() * 0.7).toFixed(2) +
        ';--dx:' + ((r() - 0.5) * 18).toFixed(1) + 'cqw;--dy:' + (-(4 + r() * 10)).toFixed(1) + 'cqw;--dur:' + (5 + r() * 5).toFixed(2) + 's;--del:' + (-r() * 8).toFixed(2) +
        's;--bl:' + (1.8 + r() * 2.2).toFixed(2) + 's;--bd:' + (-r() * 4).toFixed(2) + 's';
      out.push('<span class="wa-ho" style="' + st + '"><i></i></span>');
    }
    return out.join('');
  }
  function seasonHTML(x, o) {
    o = o || {};
    var key = seasonOf(x), k = o.density || 1, seed = o.seed || 5, inner;
    if (key === 'haru') inner = petalsHTML({ count: Math.round(10 * k), seed: seed, cls: 'wa-season__in' });
    else if (key === 'aki') inner = petalsHTML({ count: Math.round(9 * k), seed: seed, shape: 'momiji', colors: MOMIJI_COLS, size: [1.3, 2], dur: [10, 16], wind: -20, sway: 7, cls: 'wa-season__in' });
    else if (key === 'fuyu') inner = petalsHTML({ count: Math.round(40 * k), seed: seed, shape: 'snow', size: [0.5, 1.15], dur: [11, 19], wind: -7, sway: 3, opacity: [0.55, 0.95], cls: 'wa-season__in' }) +
      petalsHTML({ count: Math.max(1, Math.round(3 * k)), seed: seed + 9, shape: 'sazanka', colors: SAZANKA_COLS, size: [0.8, 1.05], dur: [14, 20], wind: -12, cls: 'wa-season__in' });
    else inner = '<div class="wa-hotaru wa-season__in" aria-hidden="true">' + hotaruHTML({ count: Math.round(12 * k), seed: seed }) + '</div>';
    var red = false; try { red = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]reduced=1/.test(location.search); } catch (e) { /* */ }
    return '<div class="wa-season wa-season--' + key + (red ? ' is-static' : '') + (o.cls ? ' ' + o.cls : '') + '" data-season="' + key + '" aria-hidden="true"' +
      (o.z != null ? ' style="--wa-season-z:' + o.z + '"' : '') + '>' + inner + '</div>';
  }

  /* tsuru({ cls, d, paper, shade, deep }) -> 折り鶴 origami crane (viewBox 120 x 80) whose facets unfold from the
     crease on entry (each facet scales out of the body's fold line, staggered), then it rests. */
  function tsuru(o) {
    o = o || {};
    var paper = o.paper || '#D9452B', shade = o.shade || '#B0301F', deep = o.deep || '#7E1F14', light = o.light || '#EC6A4E';
    var F = [
      [deep, 'M54 45 L28 6 L66 41 Z'],            // far wing
      [shade, 'M34 52 L60 41 L60 62 Z'],          // body, left facet
      [paper, 'M60 41 L86 52 L60 62 Z'],          // body, right facet
      [shade, 'M42 51 L20 20 L47 48 Z'],          // neck
      [deep, 'M20 20 L11 29 L23 25 Z'],           // head
      [paper, 'M79 50 L106 22 L85 48 Z'],         // tail
      [light, 'M58 46 L92 4 L72 44 Z']            // near wing
    ];
    var g = F.map(function (f, i) { return '<path class="wa-tsuru__f" style="--i:' + i + '" fill="' + f[0] + '" d="' + f[1] + '"/>'; }).join('');
    var st = (o.size ? '--s:' + o.size + ';' : '') + (o.d ? '--d:' + o.d + ';' : '');
    return '<svg class="wa-tsuru' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 120 80"' + (st ? ' style="' + st + '"' : '') + (o.label ? ' role="img" aria-label="' + esc(o.label) + '"' : ' aria-hidden="true"') +
      '><g class="wa-tsuru__body">' + g + '<path d="M60 41 L60 62" stroke="rgba(0,0,0,.18)" stroke-width=".6"/></g></svg>';
  }

  /* ---------------------------------------------------------------- init(ctx, root)
     Optional: marks the story for reduced motion and returns the helpers bound to ctx. */
  function init(ctx, root) {
    if (root && reduced(ctx)) root.classList.add('k-reduced');
    return {
      countUp: function (e, o) { return countUp(ctx, e, o); },
      slot: function (e, o) { return slot(ctx, e, o); },
      ticker: function (e, a, b, o) { return ticker(ctx, e, a, b, o); },
      swap: function (e, t, o) { o = o || {}; o.ctx = ctx; return swap(e, t, o); },
      loop: function (fn) { return loop(ctx, fn); },
      later: function (fn, ms) { return later(ctx, fn, ms); },
      timeline: function (s) { return timeline(ctx, s); },
      words: words, wordsHTML: wordsHTML, fit: fit, marquee: marquee, ring: ring, stagger: stagger, fmt: fmt, ease: ease,
      petals: function (host, o) { return petals(ctx, host, o); }, petalsHTML: petalsHTML, hanko: hanko, enso: enso, fude: fude, hanabiHTML: hanabiHTML, torii: torii, sensu: sensu, seasonHTML: seasonHTML, seasonOf: seasonOf, tsuru: tsuru,
      phrases: phrases, isCJK: isCJK, kanjiNum: kanjiNum
    };
  }

  window.LCKit = {
    version: '1.1.0-ja',
    init: init,
    words: words, wordsHTML: wordsHTML, fit: fit, marquee: marquee,
    countUp: countUp, slot: slot, ticker: ticker, swap: swap, ring: ring,
    stagger: stagger, timeline: timeline, loop: loop, later: later,
    fmt: fmt, ease: ease, bezier: bezier, reduced: reduced,
    months: MONTHS, mon: MON, weekdays: WEEK, weekdays1: WEEK1,
    /* 和 · Japanese edition */
    petals: petals, petalsHTML: petalsHTML, hanko: hanko, enso: enso, fude: fude, hanabiHTML: hanabiHTML, torii: torii, sensu: sensu,
    seasonHTML: seasonHTML, seasonOf: seasonOf, tsuru: tsuru,
    phrases: phrases, jaWrap: jaWrap, isCJK: isCJK, kanjiNum: kanjiNum, splitWords: splitWords
  };
})();
