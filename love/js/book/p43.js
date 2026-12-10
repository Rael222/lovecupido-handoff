/* p43 · Cláusulas do amor — um contrato em pergaminho com as cinco cláusulas do casal, o selo de cera e duas linhas
   de assinatura: a da Bia já está lá (desenha-se sozinha), a do Léo fica em branco. Assina-se com o dedo num <canvas>
   (data-nodrag); quando a assinatura tem corpo, o carimbo "VÁLIDO PARA SEMPRE" bate no papel. "Limpar" refaz.
   Estado: ctx.store.strokes (pontos normalizados 0..1, redesenhados em init) e ctx.store.signed. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var ORD = ['1ª', '2ª', '3ª', '4ª', '5ª', '6ª', '7ª'];
  var INK = '#7E1F3D';

  function drawAll(cv, strokes) {
    var w = cv.width, h = cv.height, g = cv.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK;
    (strokes || []).forEach(function (s) { stroke(g, s, w, h, 0); });
  }
  // traço suave: quadráticas pelos pontos médios; espessura cai um pouco com a velocidade (caneta-tinteiro)
  function stroke(g, s, w, h, from) {
    if (!s || s.length < 2) {
      if (s && s.length === 1 && !from) { g.beginPath(); g.fillStyle = INK; g.arc(s[0][0] * w, s[0][1] * h, w * .006, 0, 7); g.fill(); }
      return;
    }
    var start = Math.max(1, from || 1);
    for (var j = start; j < s.length; j++) {
      var p0 = s[j - 2] || s[j - 1], p1 = s[j - 1], p2 = s[j];
      var m0x = (p0[0] + p1[0]) / 2 * w, m0y = (p0[1] + p1[1]) / 2 * h, m1x = (p1[0] + p2[0]) / 2 * w, m1y = (p1[1] + p2[1]) / 2 * h;
      var v = Math.hypot((p2[0] - p1[0]) * w, (p2[1] - p1[1]) * h) / w;
      g.lineWidth = w * Math.max(.0085, .016 - v * .05);
      g.beginPath(); g.moveTo(j === 1 ? p1[0] * w : m0x, j === 1 ? p1[1] * h : m0y); g.quadraticCurveTo(p1[0] * w, p1[1] * h, m1x, m1y); g.stroke();
    }
  }
  function length(strokes) {   // em larguras do campo
    var L = 0;
    (strokes || []).forEach(function (s) { for (var j = 1; j < s.length; j++) L += Math.hypot(s[j][0] - s[j - 1][0], (s[j][1] - s[j - 1][1]) * .45); });
    return L;
  }
  function size(cv) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(10, Math.round(cv.offsetWidth * dpr)), h = Math.max(10, Math.round(cv.offsetHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
    return false;
  }

  var fold = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };
  // presente de cliente: "<b>Nome Completo</b>, dita Bia" (sem o "dita" quando o nome completo é o próprio apelido)
  function part(full, w) {
    var f = K.esc(full || w.name), out = '<b>' + f + '</b>';
    if (fold(full) && fold(full) !== fold(w.name)) out += ', ' + (w.dito ? w.dito + ' ' : 'ou ') + K.esc(w.name);
    return out;
  }
  // linha "NOME COMPLETO · a parte Bia" cabendo na largura da assinatura (cqw)
  function whoLine(full, name, avail, ord) {
    // nome completo igual ao apelido: "· primeira/segunda parte" em vez de repetir o nome
    if (fold(full) === fold(name)) name = null;
    var tail = name ? ' · a parte ' + name : ' · ' + ord + ' parte', need = .82 * String(full).length + .6 * tail.length;
    var fs = Math.min(2.65, avail / Math.max(1, need));
    return '<p class="x43-who"' + (fs < 2.65 ? ' style="font-size:' + fs.toFixed(2) + 'cqw"' : '') + '>' + K.esc(full) + ' <span' + (fs < 2.65 ? ' style="font-size:' + (fs * 1.13).toFixed(2) + 'cqw"' : '') + '>· ' + (name ? 'a parte ' + K.esc(name) : ord + ' parte') + '</span></p>';
  }
  // assinatura já feita de quem dá o livro: no exemplo, o traço desenhado da Bia; no cliente, o nome à mão (Caveat)
  function handSig(name) {
    var n = String(name || ''), len = Math.max(2, n.length), fs = Math.min(30, 200 / len), fit = len * fs * .42 > 100;
    return '<svg class="x43-bia k-draw" viewBox="0 0 120 50" aria-label="Assinatura de ' + K.esc(n) + '" role="img">' +
      '<text x="' + (fit ? 8 : 10) + '" y="33" font-family="Caveat, cursive" font-weight="600" font-size="' + fs.toFixed(1) + '" fill="currentColor"' + (fit ? ' textLength="104" lengthAdjust="spacingAndGlyphs"' : '') + '>' + K.esc(n) + '</text>' +
      '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M8 44C40 40 78 43 112 35" stroke-width="1.3"/></g></svg>';
  }

  LCBook.define('p43', {
    title: 'Cláusulas do amor',
    paper: 'parch',
    html: function (d) {
      var c = d.couple, cl = d.book.clauses, cu = K.custom(), w = d.book.who;
      var rows = cl.map(function (t, j) {
        return '<li class="x43-cl" style="--d:' + (420 + j * 120) + 'ms"><b>Cláusula ' + ORD[j] + '</b> ' + K.esc(t) + '</li>';
      }).join('');
      return '' +
        '<div class="x43-frame" aria-hidden="true"></div>' +
        '<i class="x43-ring" aria-hidden="true"></i>' +
        '<p class="k-eyebrow x43-eb k-in" style="--d:80ms">Cláusulas do amor</p>' +
        '<h2 class="k-title x43-title k-in" style="--d:160ms">Contrato de amor eterno</h2>' +
        (cu
          ? '<p class="x43-parts k-in k-in--fade" style="--d:300ms">Entre as partes ' + part(c.full[0], w.from) + (part(c.full[0], w.from).indexOf('</b>,') > 0 ? ', e ' : ' e ') + part(c.full[1], w.to) + ', ' +
            (c.city ? 'firmado em ' + K.esc(c.city) + ', ' : '') + 'valendo desde ' + d.fmt.long(d.start) + '.</p>'
          : '<p class="x43-parts k-in k-in--fade" style="--d:300ms">Entre as partes <b>' + c.full[0] + '</b>, dita Bia, e <b>' + c.full[1] + '</b>, dito Léo, ' +
            'firmado em ' + c.city + ', valendo desde ' + d.fmt.long(d.start) + '.</p>') +
        '<ol class="x43-list">' + rows + '</ol>' +
        '<div class="x43-sig x43-sig--a">' + (cu ? handSig(w.from.name) : '' +
          '<svg class="x43-bia k-draw" viewBox="0 0 120 50" aria-label="Assinatura da Bia" role="img"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M17 8C16 18 15 30 14 41"/>' +
            '<path d="M9 12C22 3 37 7 29 17C25 21 19 23 16 23C30 21 39 28 31 36C25 42 15 42 10 38"/>' +
            '<path d="M31 36C36 33 39 28 41 27C42 31 40 36 44 37C47 38 50 34 53 30"/>' +
            '<path d="M53 30C49 26 58 23 60 30C61 35 56 39 53 36C51 33 55 28 60 28C60 33 61 37 65 37C70 37 74 33 77 30"/>' +
            '<path d="M41.6 19.5l.8 1.2" stroke-width="2.6"/>' +
            '<path d="M8 46C40 42 78 45 112 37" stroke-width="1.3"/>' +
          '</g></svg>') +
          '<i class="x43-line"></i>' + (cu ? whoLine(c.full[0] || w.from.name, w.from.name, 33, 'primeira') : '<p class="x43-who">' + c.full[0] + ' <span>· a parte Bia</span></p>') +
        '</div>' +
        '<div class="x43-sig x43-sig--b">' +
          '<canvas class="x43-pad" data-nodrag aria-label="Campo de assinatura ' + (cu ? K.esc(w.to.de + w.to.name) : 'do Léo') + ': assine arrastando o dedo" role="img"></canvas>' +
          '<span class="x43-here k-hand k-in k-in--fade" style="--d:2600ms" aria-hidden="true">assine aqui<svg viewBox="0 0 40 20"><path d="M2 4c10 2 22 6 30 12M32 16l-8 0M32 16l-3-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>' +
          '<i class="x43-line"></i>' + (cu ? whoLine(c.full[1] || w.to.name, w.to.name, 43, 'segunda') : '<p class="x43-who">' + c.full[1] + ' <span>· a parte Léo</span></p>') +
          '<div class="x43-stamp" aria-hidden="true"><span>Válido</span><b>para sempre</b><span>' + d.fmt.full(d.start) + '</span></div>' +
          '<button class="x43-clear" aria-label="Limpar a assinatura ' + (cu ? K.esc(w.to.de + w.to.name) : 'do Léo') + ' para assinar de novo">limpar</button>' +
        '</div>' +
        K.seal(K.ini().join('&amp;'), { x: '21cqw', y: '124cqw', w: '13cqw', r: -10, cls: 'x43-seal k-in k-in--pop' }).replace(/<\/span>$/, K.sheen({ every: 8, delay: 2600 }) + '</span>') +
        K.hint('Assine com o dedo', 2800).replace('k-hint', 'k-hint x43-hint') +
        '<p class="x43-done k-hand" aria-live="polite"></p>';
    },
    init: function (el, ctx) {
      K.draw(el.querySelector('.x43-bia'), { start: 1600, stagger: 150, min: 90, max: 330 });
      var s = ctx.store, cv = el.querySelector('.x43-pad');
      size(cv); drawAll(cv, s.strokes);
      el.classList.toggle('is-signed', !!s.signed);
      el.classList.toggle('has-ink', !!(s.strokes && s.strokes.length));
      if (s.signed) el.querySelector('.x43-done').textContent = 'Assinado. Sem volta, sem multa, sem prazo.';
    },
    enter: function (el, ctx) {
      var s = ctx.store, cv = el.querySelector('.x43-pad'), done = el.querySelector('.x43-done');
      if (size(cv)) drawAll(cv, s.strokes);
      var cur = null, lastSfx = -1e9;
      var g = function () { return cv.getContext('2d'); };
      function pt(e) { var q = K.local(e, cv); return [Math.max(0, Math.min(1, q.fx)), Math.max(0, Math.min(1, q.fy))]; }
      ctx.on(cv, 'pointerdown', function (e) {
        if (e.button > 0) return;
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
        ctx.lock(true);
        size(cv);
        s.strokes = s.strokes || [];
        cur = [pt(e)]; s.strokes.push(cur);
        el.classList.add('has-ink');
        var c2 = g(); c2.lineCap = 'round'; c2.lineJoin = 'round'; c2.strokeStyle = INK;
        stroke(c2, cur, cv.width, cv.height, 0);
      });
      ctx.on(cv, 'pointermove', function (e) {
        if (!cur) return;
        var p = pt(e), l = cur[cur.length - 1];
        if (Math.hypot(p[0] - l[0], (p[1] - l[1]) * .45) < .006) return;
        cur.push(p);
        var c2 = g(); c2.lineCap = 'round'; c2.lineJoin = 'round'; c2.strokeStyle = INK;
        stroke(c2, cur, cv.width, cv.height, cur.length - 1);
        if (ctx.t - lastSfx > 160) { ctx.sfx('pencil', { volume: .5 }); lastSfx = ctx.t; }
      });
      function up() {
        if (!cur) return;
        cur = null; ctx.lock(false);
        if (!s.signed && length(s.strokes) > 1.15) {
          s.signed = true;
          ctx.later(function () {
            el.classList.add('is-signed', 'is-slam');
            ctx.sfx('seal');
            ctx.later(function () {
              var st = el.querySelector('.x43-stamp'), q = K.pos(st, el);
              K.burst(el, q.cx, q.cy, { n: 10, kind: 'spark', color: '#C2405F', spread: el.offsetWidth * .14, ctx: ctx });
              done.textContent = 'Assinado. Sem volta, sem multa, sem prazo.';
              ctx.sfx('success');
            }, ctx.reduced ? 0 : 260);
          }, 260);
        }
      }
      ctx.on(cv, 'pointerup', up);
      ctx.on(cv, 'pointercancel', up);
      ctx.on(cv, 'lostpointercapture', up);
      ctx.on('.x43-clear', 'click', function () {
        s.strokes = []; s.signed = false;
        drawAll(cv, []);
        el.classList.remove('is-signed', 'is-slam', 'has-ink');
        done.textContent = '';
        ctx.sfx('paper');
      });
    },
    leave: function (el) { el.classList.remove('is-slam'); }
  });
})();
