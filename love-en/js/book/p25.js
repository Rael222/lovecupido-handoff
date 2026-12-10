/* p25 · Bilhete premiado — raspadinha de barraca de festa de largo, em frente à barraca da quermesse.
   Pegue a moeda (ou já comece a raspar): o prateado sai com a moeda e revela 4 vales (d.book.prizes).
   Painel com 60 % raspado limpa sozinho com um brilho; os quatro → confete e carimbo. Estado: ctx.store.scratched[]. */
(function () {
  'use strict';
  var K = window.LCBookKit;
  // painéis em cqw relativos ao bilhete (x, y, w, h)
  var PW = 33.5, PH = 23, PAN = [[4, 19], [40.5, 19], [4, 46], [40.5, 46]];
  var PAD = { x: 4, y: 19, w: 70, h: 50 }, HOME = { x: 66.5, y: 74.5 }, GX = 10, GY = 7, CLEAR = .62;
  var ROM = ['I', 'II', 'III', 'IV'];

  function foil(cv, i) {
    var g = cv.getContext('2d'), w = cv.width, h = cv.height;
    var lg = g.createLinearGradient(0, 0, w, h);
    lg.addColorStop(0, '#AEB3BD'); lg.addColorStop(.38, '#E9ECF1'); lg.addColorStop(.5, '#C4C9D2'); lg.addColorStop(.62, '#EEF0F4'); lg.addColorStop(1, '#9EA4B0');
    g.globalCompositeOperation = 'source-over'; g.fillStyle = lg; g.fillRect(0, 0, w, h);
    var s = 7 + i * 13;   // grão metálico determinístico (o clone e a página batem)
    var rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (var j = 0; j < w * h / 90; j++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.18)' : 'rgba(60,64,74,.12)'; g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2); }
    // corações em relevo
    var u = w / 9;
    for (var y = 0, r = 0; y < h + u; y += u * .9, r++) for (var x = (r % 2) * u * .5; x < w + u; x += u) {
      heart(g, x + 1, y + 1, u * .22, 'rgba(255,255,255,.35)'); heart(g, x, y, u * .22, 'rgba(90,96,110,.16)');
    }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = Math.max(1, w / 160); g.strokeRect(w * .03, h * .045, w * .94, h * .91);
    g.fillStyle = 'rgba(60,62,72,.62)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 600 ' + Math.round(h * .2) + 'px "Cormorant Garamond", Georgia, serif';
    g.fillText('raspe aqui', w / 2, h * .5);
  }
  function heart(g, x, y, r, c) {
    g.fillStyle = c; g.beginPath(); g.moveTo(x, y + r * .9);
    g.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .7, y - r * 1.3, x, y - r * .45);
    g.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .1, x, y + r * .9); g.fill();
  }

  LCBook.define('p25', {
    title: 'Bilhete premiado',
    paper: 'art',
    html: function (d) {
      var P = d.book.prizes, h = K.art(d.book.art.parque, { cls: 'x25-art' });
      var cu = !!d.book.custom, w = d.book.who, city = d.book.city || {}, st = d.start || new Date(2023, 2, 14);
      var two = function (n) { return (n < 10 ? '0' : '') + n; };
      var serial = two(st.getDate()) + two(st.getMonth() + 1) + two(st.getFullYear() % 100);   // o dia de vocês: 140323
      var rib = cu ? 'Barraca ' + w.from.de + w.from.name + (city.name ? ' · ' + city.name : '') : 'Barraca da Bia · Rio Vermelho';
      if (cu && rib.length > 29) rib = 'Barraca ' + w.from.de + w.from.name;   // nome comprido: sem a cidade
      var ribFs = cu && rib.length > 22 ? ' style="font-size:' + Math.max(.55, 22 / rib.length).toFixed(2) + 'em;letter-spacing:.12em"' : '';
      h += '<div class="k-scrim k-scrim--t x25-scrim"></div><i class="x25-dim" aria-hidden="true"></i>';
      h += '<div class="x25-bulbs" aria-hidden="true">' + [[3, 18.5], [10.5, 17], [19, 15.4], [26.4, 13.6], [37.6, 10.2], [48.6, 8.4], [60.2, 5.6], [70.6, 2.4], [8.4, 22.6], [15.8, 21.6], [24.6, 20.4], [31.4, 19.6]].map(function (p, j) {
        return '<i style="left:' + p[0] + 'cqw;top:' + p[1] + 'cqw;--td:' + (-j * .41).toFixed(2) + 's"></i>';
      }).join('') + '</div>';
      h += K.head({ eyebrow: 'Sorte de quem tem você', title: 'Bilhete premiado', orn: true, cls: 'x25-head' })
        .replace('</header>', K.hint('Pegue a moeda e raspe o prateado', 2000) + '</header>');
      h += '<div class="x25-card k-in" style="--d:120ms">' +
        '<i class="x25-frame" aria-hidden="true"></i>' +
        '<p class="x25-rib"><span' + ribFs + '>' + K.esc(rib) + '</span></p>' +
        '<svg class="x25-orn" viewBox="0 0 170 28" aria-hidden="true"><use href="#k-flourish"/></svg>';
      PAN.forEach(function (p, i) {
        h += '<div class="x25-pan" style="left:' + p[0] + 'cqw;top:' + p[1] + 'cqw" data-i="' + i + '">' +
          '<div class="x25-prize"><b class="x25-pt">' + K.esc(P[i % P.length].title) + '</b><span class="x25-pn">' + K.esc(P[i % P.length].note) + '</span></div>' +
          '<canvas class="x25-foil" aria-hidden="true"></canvas><i class="x25-shine" aria-hidden="true"></i>' +
          '<span class="x25-num" aria-hidden="true">' + ROM[i] + '</span></div>';
      });
      h += '<div class="x25-pad" data-nodrag role="button" tabindex="0" aria-label="Raspar os prêmios (Enter raspa o próximo)"></div>' +
        '<div class="x25-dust" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<p class="x25-foot"><b>Nº ' + serial + '</b><span>Validade: para sempre · troca comigo</span></p>' +
        '<p class="x25-stamp" aria-hidden="true"><span>sorte<br>grande</span></p>' +
        '<button class="x25-coin" aria-label="Pegar a moeda"><i></i></button>' +
        '</div>';
      h += '<p class="x25-sr" aria-live="polite"></p>';
      return h;
    },
    init: function (el, ctx) {
      var done = ctx.store.scratched || [], cvs = el.querySelectorAll('.x25-foil');
      el._x25 = { cells: [], n: [0, 0, 0, 0] };
      for (var i = 0; i < 4; i++) el._x25.cells.push(new Uint8Array(GX * GY));
      function paint() {
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        for (var i = 0; i < 4; i++) {
          var c = cvs[i]; if (done.indexOf(i) >= 0) { c.parentNode.classList.add('is-clear'); continue; }
          if (el._x25.n[i]) continue;
          c.width = Math.max(30, Math.round(c.offsetWidth * dpr)); c.height = Math.max(20, Math.round(c.offsetHeight * dpr)); foil(c, i);
        }
      }
      el._x25.paint = paint;
      paint();
      if (document.fonts && document.fonts.load) document.fonts.load('italic 600 20px "Cormorant Garamond"').then(function () { if (el.isConnected) paint(); });
      if (done.length === 4) el.classList.add('x25-all');
    },
    enter: function (el, ctx) {
      var S = el._x25, card = el.querySelector('.x25-card'), pad = el.querySelector('.x25-pad'), coin = el.querySelector('.x25-coin');
      var pans = el.querySelectorAll('.x25-pan'), cvs = el.querySelectorAll('.x25-foil'), dust = el.querySelectorAll('.x25-dust i'), sr = el.querySelector('.x25-sr');
      var held = false, down = false, last = [null, null, null, null], lastSfx = -999, lastDust = -999, di = 0, idle = null;
      var store = ctx.store.scratched || (ctx.store.scratched = []);
      if (cvs[0].width < 40 || cvs[0].offsetWidth * Math.min(2, window.devicePixelRatio || 1) - cvs[0].width > 4) S.paint();
      function coinTo(x, y, lift) {
        coin.style.transform = 'translate(' + (x - HOME.x).toFixed(2) + 'cqw,' + (y - HOME.y).toFixed(2) + 'cqw)' + (lift ? ' rotate(-24deg) scale(1.1)' : '');
      }
      function hold(v) {
        held = v; el.classList.toggle('x25-held', v); coin.setAttribute('aria-label', v ? 'Devolver a moeda' : 'Pegar a moeda');
        if (!v) { coin.style.transform = ''; }
      }
      function relax() { if (idle) ctx.clear(idle); idle = ctx.later(function () { if (!down) hold(false); }, 3200); }
      function clearPanel(i, quiet) {
        if (store.indexOf(i) >= 0) return;
        store.push(i); pans[i].classList.add('is-clear');
        if (!quiet) {
          ctx.sfx('coin');
          var q = K.pos(pans[i], el); K.burst(el, q.cx, q.cy, { n: 9, kind: 'spark', color: '#F3DDA0', spread: el.offsetWidth * .12, ctx: ctx });
        }
        var pz = ctx.d.book.prizes[i % ctx.d.book.prizes.length];
        sr.textContent = 'Prêmio ' + ROM[i] + ': ' + pz.title + (pz.note ? ' (' + pz.note + ')' : '');
        if (store.length === 4) ctx.later(function () {
          el.classList.add('x25-all'); ctx.sfx('success');
          var q = K.pos(card, el); K.burst(el, q.cx, q.cy, { n: 18, kind: 'heart', spread: el.offsetWidth * .3, ctx: ctx });
          K.burst(el, q.cx, q.cy - q.h * .2, { n: 12, kind: 'star', color: '#E7C27A', spread: el.offsetWidth * .26, ctx: ctx });
        }, ctx.reduced ? 0 : 650);
      }
      function scratch(x, y) {   // x, y em cqw do bilhete
        var r = 3.4;
        for (var i = 0; i < 4; i++) {
          if (store.indexOf(i) >= 0) { last[i] = null; continue; }
          var px = PAN[i][0], py = PAN[i][1];
          if (x < px - r || x > px + PW + r || y < py - r || y > py + PH + r) { last[i] = null; continue; }
          var c = cvs[i], g = c.getContext('2d'), sx = c.width / PW, lx = (x - px) * sx, ly = (y - py) * sx;
          g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = r * 2 * sx;
          g.beginPath(); if (last[i]) g.moveTo(last[i][0], last[i][1]); else g.moveTo(lx - .1, ly); g.lineTo(lx, ly); g.stroke();
          last[i] = [lx, ly];
          var cells = S.cells[i], cw = PW / GX, ch = PH / GY, rr = r * .85;
          for (var a = 0; a < GY; a++) for (var b = 0; b < GX; b++) {
            var k = a * GX + b; if (cells[k]) continue;
            var ddx = px + (b + .5) * cw - x, ddy = py + (a + .5) * ch - y;
            if (ddx * ddx + ddy * ddy <= rr * rr) { cells[k] = 1; S.n[i]++; }
          }
          if (S.n[i] / (GX * GY) >= CLEAR) clearPanel(i);
        }
        if (ctx.t - lastSfx > 110) { ctx.sfx('scratch'); lastSfx = ctx.t; }
        if (!ctx.reduced && ctx.t - lastDust > 70) {
          lastDust = ctx.t; var dd = dust[di++ % dust.length];
          dd.style.left = x + 'cqw'; dd.style.top = y + 'cqw'; dd.style.setProperty('--dx', ((Math.random() - .5) * 5).toFixed(1) + 'cqw');
          dd.classList.remove('is-on'); void dd.offsetWidth; dd.classList.add('is-on');
        }
      }
      function pt(e) { var p = K.local(e, pad); return { x: PAD.x + p.fx * PAD.w, y: PAD.y + p.fy * PAD.h }; }
      ctx.on(coin, 'click', function () { ctx.sfx(held ? 'tap' : 'coin'); hold(!held); if (held) { coinTo(HOME.x - 4, HOME.y - 8, true); relax(); } });
      ctx.on(pad, 'pointerdown', function (e) {
        if (store.length === 4) return;
        try { pad.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        down = true; ctx.lock(true); if (!held) hold(true);
        last = [null, null, null, null];
        var q = pt(e); coinTo(q.x + 2.5, q.y + 2.5, true); scratch(q.x, q.y); e.preventDefault();
      });
      ctx.on(pad, 'pointermove', function (e) {
        if (!held && !down) return;
        var q = pt(e); coinTo(q.x + 2.5, q.y + 2.5, true);
        if (down) scratch(q.x, q.y);
        relax();
      });
      var up = function () { if (!down) return; down = false; last = [null, null, null, null]; ctx.lock(false); relax(); };
      ctx.on(pad, 'pointerup', up); ctx.on(pad, 'pointercancel', up);
      ctx.on(pad, 'keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault();
        for (var i = 0; i < 4; i++) if (store.indexOf(i) < 0) { clearPanel(i); break; }
      });
      ctx.on(pad, 'click', function () {
        if (store.length === 4) { ctx.sfx('chime'); sr.textContent = 'Os quatro vales são seus. Pode cobrar quando quiser.'; }
      });
    },
    leave: function (el) {
      el.classList.remove('x25-held');
      var c = el.querySelector('.x25-coin'); c.style.transform = ''; c.setAttribute('aria-label', 'Pegar a moeda');
    }
  });
})();
