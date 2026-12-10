/* Love Cupido · Nosso livro · kit das páginas (window.LCBookKit, também em ctx.kit)
   Ajudantes que devolvem HTML (para usar em html(d, ctx)) e alguns efeitos (para usar em enter()).
   Sem estado global além das <defs> SVG compartilhadas. Nada aqui usa id dentro da página:
   gradientes/filtros/máscaras vão para as <defs> globais via K.def(). */
(function () {
  'use strict';
  var DOC = document, W = window;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var data = function () { return W.LCBookData || W.LCStoriesData || {}; };
  var ROMAN = [['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]];

  /* <defs> globais: símbolos de uso comum + o que as páginas registrarem com K.def() */
  var SYMBOLS = {
    'k-orn': '<symbol id="k-orn" viewBox="0 0 120 12"><g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"><path d="M2 6h40M78 6h40"/><path d="M60 3.4c-1.4-2.3-4.7-1.4-4.7 1.1 0 2.4 4.7 4.8 4.7 4.8s4.7-2.4 4.7-4.8c0-2.5-3.3-3.4-4.7-1.1z" fill="currentColor"/><path d="M44 6c4-3.5 7-3.5 9 0M76 6c-4-3.5-7-3.5-9 0"/><circle cx="48" cy="6" r=".9" fill="currentColor"/><circle cx="72" cy="6" r=".9" fill="currentColor"/></g></symbol>',
    'k-heart': '<symbol id="k-heart" viewBox="0 0 24 24"><path d="M12 21s-8.5-5.3-8.5-11.2A4.8 4.8 0 0112 6.6a4.8 4.8 0 018.5 3.2C20.5 15.7 12 21 12 21z" fill="currentColor"/></symbol>',
    'k-spark': '<symbol id="k-spark" viewBox="0 0 24 24"><path d="M12 2l1.9 7.1L21 12l-7.1 1.9L12 22l-1.9-8.1L3 12l7.1-2.9z" fill="currentColor"/></symbol>',
    'k-star': '<symbol id="k-star" viewBox="0 0 24 24"><path d="M12 2.5l2.8 6 6.6.7-4.9 4.5 1.4 6.5L12 16.9l-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7z" fill="currentColor"/></symbol>',
    'k-cupid': '<symbol id="k-cupid" viewBox="0 0 200 150"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M100 118S58 92 58 62a22 22 0 0142-10 22 22 0 0142 10c0 30-42 56-42 56z"/><path d="M58 70C36 56 20 60 10 74c14-2 22 4 30 12M50 84c-16-2-26 4-32 14 10-4 20-2 30 4M142 70c22-14 38-10 48-4-14-2-22 4-30 12M150 84c16-2 26 4 32 14-10-4-20-2-30 4"/><path d="M40 132L160 34M160 34l-13 1M160 34l-2 13M40 132l10-2M40 132l3-10M48 126l8 0M54 120l8 0"/></g></symbol>',
    'k-logo': '<symbol id="k-logo" viewBox="0 0 32 32"><path d="M16 27S4.5 20 4.5 11.8A6.3 6.3 0 0116 8.2a6.3 6.3 0 0111.5 3.6C27.5 20 16 27 16 27z" fill="currentColor"/><path d="M3 25L26 5M26 5h-6M26 5v6" fill="none" stroke="#FFF3E4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>',
    'k-flourish': '<symbol id="k-flourish" viewBox="0 0 170 28"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M4 14h52c8 0 10-8 18-8 6 0 9 4 11 8 2-4 5-8 11-8 8 0 10 8 18 8h52" stroke-width="1"/><path d="M85 22c-1.6-2.6-5.4-1.6-5.4 1.2 0 2.7 5.4 5.4 5.4 5.4" stroke-width="1" transform="translate(0 -6)"/><path d="M85 22c1.6-2.6 5.4-1.6 5.4 1.2 0 2.7-5.4 5.4-5.4 5.4" stroke-width="1" transform="translate(0 -6)"/><circle cx="40" cy="14" r="1.3" fill="currentColor"/><circle cx="130" cy="14" r="1.3" fill="currentColor"/></g></symbol>'
  };
  var extra = {}, holder = null;
  function installDefs() {
    if (holder) return holder;
    holder = DOC.createElementNS('http://www.w3.org/2000/svg', 'svg');
    holder.setAttribute('width', '0'); holder.setAttribute('height', '0'); holder.setAttribute('aria-hidden', 'true');
    holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    holder.innerHTML = '<defs>' + Object.keys(SYMBOLS).map(function (k) { return SYMBOLS[k]; }).join('') + Object.keys(extra).map(function (k) { return extra[k]; }).join('') + '</defs>';
    (DOC.body || DOC.documentElement).appendChild(holder);
    return holder;
  }
  /* K.def('p05-glow', '<radialGradient id="p05-glow">…</radialGradient>') → 'url(#p05-glow)'
     o id precisa começar com o id da página (p05-...) para não colidir. Registre no topo do módulo. */
  function def(id, markup) {
    if (!extra[id]) {
      extra[id] = markup;
      if (holder) { var d = holder.querySelector('defs'); var t = DOC.createElementNS('http://www.w3.org/2000/svg', 'g'); t.innerHTML = markup; while (t.firstChild) d.appendChild(t.firstChild); }
    }
    return 'url(#' + id + ')';
  }

  /* ---------------------------------------------------------------- HTML */
  function attrs(o) { var s = ''; for (var k in o) if (o[k] != null && o[k] !== false) s += ' ' + k + '="' + esc(o[k]) + '"'; return s; }
  function style(o) { var s = ''; for (var k in o) if (o[k] != null) s += k + ':' + o[k] + ';'; return s; }
  // cabeçalho padrão da página: sobrancelha + título + (sub) + dica. d0 = atraso inicial em ms.
  function head(o) {
    o = o || {};
    var d0 = o.d0 || 0, cls = 'k-head' + (o.pos === 'low' ? ' k-head--low' : '') + (o.align === 'left' ? ' k-head--left' : '') + (o.cls ? ' ' + o.cls : '');
    var h = '<header class="' + cls + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>';
    if (o.eyebrow) h += '<p class="k-eyebrow k-in" style="--d:' + d0 + 'ms">' + o.eyebrow + '</p>';
    if (o.title) h += '<h2 class="k-title k-in" style="--d:' + (d0 + 80) + 'ms">' + o.title + '</h2>';
    if (o.orn) h += '<svg class="k-orn k-in k-in--fade" style="--d:' + (d0 + 160) + 'ms" viewBox="0 0 120 12" aria-hidden="true"><use href="#k-orn"/></svg>';
    if (o.sub) h += '<p class="k-sub k-in" style="--d:' + (d0 + 200) + 'ms">' + o.sub + '</p>';
    if (o.hint) h += hint(o.hint, d0 + 300);
    return h + '</header>';
  }
  function hint(text, d) { return '<p class="k-hint k-in" style="--d:' + (d || 300) + 'ms">' + text + '</p>'; }
  function orn(cls, d) { return '<svg class="k-orn' + (cls ? ' ' + cls : '') + '" viewBox="0 0 120 12" aria-hidden="true"' + (d != null ? ' style="--d:' + d + 'ms"' : '') + '><use href="#k-orn"/></svg>'; }
  function icon(name, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#k-' + name + '"/></svg>'; }
  function pic(key) { var D = data(); return typeof key === 'string' ? (D.pics && D.pics[key]) || null : key; }
  // <div class="k-photo"><img></div> — key = nome curto de d.pics (ou objeto {src, alt, focus})
  function photo(key, o) {
    o = o || {}; var p = pic(key);
    if (!p) return '<div class="k-photo ' + (o.cls || '') + '"></div>';
    return '<div class="k-photo ' + (o.cls || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '><img src="' + esc(p.src) + '" alt="' + esc(o.alt != null ? o.alt : p.alt || '') + '" loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async" draggable="false" style="object-position:' + (o.focus || p.focus || '50% 50%') + '"></div>';
  }
  // polaroide. o: {x,y,w (css), r (graus), ar ('4/5'), caption, tape (true|'gold'|'sage'|'plum'), pin, d (ms), drop (bool), back (texto do verso → vira com toque), cls}
  function polaroid(key, o) {
    o = o || {}; var p = pic(key) || {};
    var st = style({ '--x': o.x, '--y': o.y, '--w': o.w, '--r': o.r != null ? o.r + 'deg' : null, '--ar': o.ar || (p.aspect ? p.aspect.replace(':', '/') : null), '--d': o.d != null ? o.d + 'ms' : null });
    var cap = o.caption != null ? o.caption : '';
    var tape = o.tape ? '<i class="k-tape' + (typeof o.tape === 'string' ? ' k-tape--' + o.tape : '') + '" style="--r:' + ((o.r || 0) * -1.4 - 3).toFixed(1) + 'deg"></i>' : '';
    var pin = o.pin ? '<i class="k-pin"></i>' : '';
    var anim = o.d != null ? ' k-in' + (o.drop === false ? '' : ' k-in--drop') : '';
    if (o.back) {
      return '<figure class="k-pola k-pola--flip' + anim + (o.cls ? ' ' + o.cls : '') + '" style="' + st + '"><button class="k-pola__in" data-flip aria-label="Virar a foto">' +
        '<div class="k-pola__f">' + photo(p, { alt: o.alt }) + '<figcaption>' + cap + '</figcaption></div>' +
        '<div class="k-pola__b">' + o.back + '</div></button>' + tape + pin + '</figure>';
    }
    return '<figure class="k-pola' + anim + (o.cls ? ' ' + o.cls : '') + '" style="' + st + '">' + photo(p, { alt: o.alt }) + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + tape + pin + '</figure>';
  }
  function tape(o) { o = o || {}; return '<i class="k-tape' + (o.color ? ' k-tape--' + o.color : '') + '" style="' + style({ '--x': o.x, '--y': o.y, '--w': o.w, '--r': o.r != null ? o.r + 'deg' : null }) + '"></i>'; }
  function stamp(key, o) { o = o || {}; return '<div class="k-stamp' + (o.cls ? ' ' + o.cls : '') + '" style="' + style({ '--x': o.x, '--y': o.y, '--w': o.w, '--r': o.r != null ? o.r + 'deg' : null }) + '"><div>' + photo(key) + (o.label ? '<b>' + o.label + '</b>' : '') + '</div></div>'; }
  function seal(text, o) { o = o || {}; return '<span class="k-seal' + (o.cls ? ' ' + o.cls : '') + '" style="' + style({ '--x': o.x, '--y': o.y, '--w': o.w, '--r': o.r != null ? o.r + 'deg' : null }) + '">' + (text || ini().join('&amp;')) + '</span>'; }
  function art(src, o) { o = o || {}; return '<div class="k-art' + (o.kb ? ' k-art--kb' : '') + (o.cls ? ' ' + o.cls : '') + '" style="--img:url(\'' + esc(src) + '\')' + (o.pos ? ';background-position:' + o.pos : '') + '" role="presentation"></div>'; }
  function roman(n) { var s = ''; ROMAN.forEach(function (r) { while (n >= r[1]) { s += r[0]; n -= r[1]; } }); return s; }

  /* ---------------------------------------------------------------- efeitos (use dentro de enter(el, ctx)) */
  // números que sobem até o valor. node.textContent vira o número formatado. Pausa junto com a página.
  function countUp(node, to, o) {
    o = o || {}; var ctx = o.ctx, ms = o.ms || 1400, from = o.from || 0, fmt = o.fmt || function (v) { return Math.round(v).toLocaleString('pt-BR'); };
    if (!node) return;
    if (!ctx || ctx.reduced) { node.textContent = fmt(to); return; }
    var t0 = ctx.t + (o.delay || 0);
    node.textContent = fmt(from);
    var id = ctx.frame(function (dt, t) {
      var e = Math.min(1, Math.max(0, (t - t0) / ms)), k = 1 - Math.pow(1 - e, 3);
      node.textContent = fmt(from + (to - from) * k);
      if (e >= 1) ctx.clear(id);
    });
  }
  // prepara um <svg class="k-draw"> para ser desenhado traço a traço: mede cada caminho e escalona atrasos.
  // o: {start (ms), stagger (ms), min/max duração por traço}
  function draw(svg, o) {
    o = o || {}; if (!svg) return;
    var start = o.start || 0, stagger = o.stagger == null ? 90 : o.stagger, min = o.min || 30, max = o.max || 285;
    var shapes = svg.querySelectorAll('path,circle,line,polyline');
    for (var j = 0; j < shapes.length; j++) {
      var s = shapes[j], len = 100;
      try { len = Math.ceil(s.getTotalLength()) + 1; } catch (e) { /* nada */ }
      s.style.setProperty('--len', len);
      s.style.setProperty('--dur', Math.round(Math.max(min, Math.min(max, len * 1.6))) + 'ms');
      s.style.setProperty('--d', Math.round(start + j * stagger) + 'ms');
    }
  }
  // explosão de corações/faíscas em (x,y) relativos ao elemento (px). o: {n, kind:'heart'|'spark'|'star', color, size (cqw), spread (px)}
  function burst(host, x, y, o) {
    o = o || {}; if (!host || (o.ctx && o.ctx.reduced)) return;
    var n = o.n || 10, b = DOC.createElement('span'); b.className = 'k-burst'; b.style.left = x + 'px'; b.style.top = y + 'px';
    var spread = o.spread || 60, h = '';
    for (var j = 0; j < n; j++) {
      var a = (j / n) * Math.PI * 2 + Math.random() * .5, r = spread * (.6 + Math.random() * .6);
      h += '<i style="--dx:' + (Math.cos(a) * r).toFixed(0) + 'px;--dy:' + (Math.sin(a) * r - spread * .3).toFixed(0) + 'px;--s:' + (o.size || 3) * (.7 + Math.random() * .6) + 'cqw;--c:' + (o.color || (j % 3 ? '#E9A6B4' : '#E7C27A')) + ';--t:' + (700 + Math.random() * 500).toFixed(0) + 'ms;--rot:' + (Math.random() * 120 - 60).toFixed(0) + 'deg">' + icon(o.kind || 'heart') + '</i>';
    }
    b.innerHTML = h; host.appendChild(b);
    setTimeout(function () { b.remove(); }, 1400);
  }
  // posição do ponteiro em coordenadas DA PÁGINA (px de layout, sem a perspectiva do livro) relativa a `node`.
  // Use num elemento-alvo dedicado (ex.: uma camada transparente com data-nodrag) e, ao arrastar, setPointerCapture
  // nele: assim e.target === node e e.offsetX/Y já vêm desfeitos da inclinação 3D (o Chrome inverte a transformação).
  function local(e, node) {
    var w = node.offsetWidth || 1, h = node.offsetHeight || 1, x, y;
    if (e.target === node && typeof e.offsetX === 'number') { x = e.offsetX; y = e.offsetY; }
    else {   // alvo diferente: soma o offset do alvo dentro de node (se for descendente), senão aproxima pelo retângulo
      var t = e.target, ox = 0, oy = 0, ok = false;
      while (t && t.nodeType === 1 && typeof t.offsetLeft === 'number') { if (t === node) { ok = true; break; } ox += t.offsetLeft; oy += t.offsetTop; t = t.offsetParent; }
      if (ok && typeof e.offsetX === 'number') { x = ox + e.offsetX; y = oy + e.offsetY; }
      else { var r = node.getBoundingClientRect(); x = (e.clientX - r.left) * w / (r.width || 1); y = (e.clientY - r.top) * h / (r.height || 1); }
    }
    return { x: x, y: y, fx: x / w, fy: y / h, w: w, h: h };
  }
  // posição de um elemento dentro de `root` em px de layout (para K.burst e afins)
  function pos(node, root) {
    var x = 0, y = 0, n = node;
    while (n && n !== root && typeof n.offsetLeft === 'number') { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: node.offsetWidth || 0, h: node.offsetHeight || 0, cx: x + (node.offsetWidth || 0) / 2, cy: y + (node.offsetHeight || 0) / 2 };
  }
  // vira as polaroides com verso (data-flip) desta página. Chame em enter(): K.flips(el, ctx)
  function flips(el, ctx) {
    ctx.on(el, 'click', function (e) {
      var b = e.target.closest && e.target.closest('[data-flip]'); if (!b || !el.contains(b)) return;
      var f = b.closest('.k-pola--flip'); f.classList.toggle('is-flipped'); ctx.sfx('paper');
    });
  }
  // escolhe sem repetir (embaralha uma cópia com semente opcional)
  function shuffle(list, seed) {
    var a = list.slice(), s = seed || Date.now() % 2147483647;
    var rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)); var t = a[j]; a[j] = a[k]; a[k] = t; }
    return a;
  }

  /* ---------------------------------------------------------------- vida ambiente (só CSS; toca só com a página pousada,
     para nos clones e em movimento reduzido). Posições em cqw da página. Sementes fixas: o mesmo desenho a cada visita. */
  function seeded(s) { s = (s | 0) % 2147483647 || 7; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function box(cls, o, inner) {
    return '<div class="' + cls + (o.cls ? ' ' + o.cls : '') + '" aria-hidden="true" style="left:' + o.x + 'cqw;top:' + o.y + 'cqw;width:' + o.w + 'cqw;height:' + o.h + 'cqw' +
      (o.z != null ? ';z-index:' + o.z : '') + (o.color ? ';--c:' + o.color : '') + '">' + inner + '</div>';
  }
  // poeira na luz (abajur, janela, lanterna): o = {x, y, w, h, n=9, size=.9 (cqw), seed, color, z, cls}
  function motes(o) {
    var r = seeded(o.seed || (o.x * 131 + o.y * 17 + 3)), n = o.n || 9, h = '';
    for (var j = 0; j < n; j++) {
      var s = (o.size || .9) * (.55 + r() * .9);
      h += '<i style="--x:' + (r() * 100).toFixed(1) + '%;--y:' + (20 + r() * 75).toFixed(1) + '%;--s:' + s.toFixed(2) + 'cqw;--t:' + (7 + r() * 7).toFixed(1) + 's;--dl:' + (-r() * 12).toFixed(1) +
        's;--dx:' + (r() * 8 - 4).toFixed(1) + 'cqw;--dy:' + (-6 - r() * 10).toFixed(1) + 'cqw;--a:' + (.45 + r() * .5).toFixed(2) + '"></i>';
    }
    return box('k-motes', o, h);
  }
  // brilhos na água (riscos que acendem e somem): o = {x, y, w, h, n=8, seed, color, z, cls}
  function glints(o) {
    var r = seeded(o.seed || (o.x * 71 + o.y * 29 + 5)), n = o.n || 8, h = '';
    for (var j = 0; j < n; j++) {
      h += '<i style="--x:' + (r() * 92).toFixed(1) + '%;--y:' + (r() * 100).toFixed(1) + '%;--l:' + (1.4 + r() * 2.6).toFixed(1) + 'cqw;--t:' + (1.7 + r() * 2.1).toFixed(2) + 's;--dl:' + (-r() * 4).toFixed(2) + 's"></i>';
    }
    return box('k-glints', o, h);
  }
  // halo quente que respira/tremula (vela, lampião): o = {x, y (centro, cqw), s (diâmetro cqw), color, z, cls, slow}
  function glow(o) {
    return '<i class="k-glow' + (o.slow ? ' k-glow--slow' : '') + (o.cls ? ' ' + o.cls : '') + '" aria-hidden="true" style="left:' + (o.x - o.s / 2) + 'cqw;top:' + (o.y - o.s / 2) + 'cqw;width:' + o.s + 'cqw;height:' + o.s + 'cqw' +
      (o.z != null ? ';z-index:' + o.z : '') + (o.color ? ';--c:' + o.color : '') + ';--dl:' + (-((o.x * 7 + o.y * 3) % 30) / 10).toFixed(1) + 's"></i>';
  }
  // reflexo que atravessa uma peça brilhante (vidro, metal, cera). Coloque DENTRO do elemento (posicionado; o raio é herdado).
  // o = {every (s, padrão 7), delay (ms, padrão 1600)}
  function sheen(o) {
    o = o || {};
    return '<i class="k-sheen" aria-hidden="true" style="--sp:' + (o.every || 7) + 's;--sd:' + (o.delay != null ? o.delay : 1600) + 'ms"></i>';
  }

  /* ---------------------------------------------------------------- dados do presente (exemplo x cliente) */
  // presente de cliente? (false no exemplo Bia & Léo: as páginas mantêm as falas do exemplo)
  function custom() { var B = data().book; return !!(B && B.custom); }
  // fotos de uma página sem repetir: no exemplo devolve d.pics; num presente de cliente as chaves da página
  // (na ordem) recebem fotos seguidas da lista, começando onde a 1ª chave cairia — assim páginas vizinhas variam
  // e nenhuma foto se repete na mesma página enquanto houver fotos suficientes.
  function slots(keys) {
    var D = data(), L = D.picList || [], n = L.length;
    if (!custom() || !n) return D.pics || {};
    var BK = (W.LCGiftAdapter && W.LCGiftAdapter.BOOK_KEYS) || [];
    var k0 = BK.indexOf(keys[0]), start = k0 >= 0 ? k0 % n : 0, out = {};
    for (var k in D.pics) out[k] = D.pics[k];
    keys.forEach(function (key, j) { out[key] = L[(start + j) % n]; });
    return out;
  }
  // sobrancelha "Capítulo N" com o número renumerado do manifesto (capítulos desligados somem do sumário)
  function chap(ctx, rest) {
    var m = ctx && ctx.manifest, r = m && m.roman ? m.roman : '';
    return (r ? 'Capítulo ' + r : '') + (rest ? (r ? ' · ' : '') + rest : '');
  }
  // iniciais do casal ("B", "L"), escapadas
  function ini() { var c = data().couple || {}; var I = c.initials || [String(c.a || 'B').charAt(0), String(c.b || 'L').charAt(0)]; return [esc(I[0]), esc(I[1])]; }

  W.LCBookKit = {
    custom: custom, slots: slots, chap: chap, ini: ini,
    esc: esc, attrs: attrs, style: style, head: head, hint: hint, orn: orn, icon: icon, photo: photo, polaroid: polaroid, tape: tape, stamp: stamp, seal: seal, art: art,
    roman: roman, countUp: countUp, draw: draw, burst: burst, local: local, pos: pos, flips: flips, shuffle: shuffle, def: def, installDefs: installDefs, pic: pic,
    motes: motes, glints: glints, glow: glow, sheen: sheen
  };
})();
