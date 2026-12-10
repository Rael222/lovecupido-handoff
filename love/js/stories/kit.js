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
  var MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MON = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  var DAY = 864e5;
  var WEEK = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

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
    var int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + int + (decimals ? ',' + parts[1] : '');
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
      var parts = node.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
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
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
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
    long: function (p) { return p.d + ' de ' + MONTHS[p.m] + ' de ' + p.y; },
    short: function (p) { return [String(p.d).padStart(2, '0'), MON[p.m], String(p.y)]; },
    numeric: function (p) { return String(p.d).padStart(2, '0') + '.' + String(p.m + 1).padStart(2, '0') + '.' + p.y; },
    weekday: function (p) { return WEEK[p.date.getDay()] + ', ' + p.d + ' de ' + MONTHS[p.m] + ' de ' + p.y; }
  };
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
    var cls = ['k-tick__d', 'k-tick__m', 'k-tick__y'];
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
      words: words, wordsHTML: wordsHTML, fit: fit, marquee: marquee, ring: ring, stagger: stagger, fmt: fmt, ease: ease
    };
  }

  window.LCKit = {
    version: '1.0.0',
    init: init,
    words: words, wordsHTML: wordsHTML, fit: fit, marquee: marquee,
    countUp: countUp, slot: slot, ticker: ticker, swap: swap, ring: ring,
    stagger: stagger, timeline: timeline, loop: loop, later: later,
    fmt: fmt, ease: ease, bezier: bezier, reduced: reduced,
    months: MONTHS, mon: MON, weekdays: WEEK
  };
})();
