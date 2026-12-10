/* p34 · Quem conhece quem? — o jogo da Bia & do Léo na mesa de feltro: caixa de cartões, ampulheta, placar de giz.
   Tocar na caixa: um cartão sobe com d.book.quiz[i] (pergunta + 3 respostas) e a ampulheta vira (whoosh) e corre 10 s.
   Tocar numa resposta: certo (success) / errado (tap) e a certa se acende. Placar: "+1 Bia", "+1 Léo", "um pra cada" (risquinhos de giz).
   Entrada: caixa e ampulheta deslizam (400/560), placar 720, caneca 860, dica 2200. Ambiente: areia escorrendo, vapor da caneca, luz da luminária.
   Estado: ctx.store.score {a,b}, ctx.store.q (próximo cartão). */
(function () {
  'use strict';
  var K = window.LCBookKit;
  var RUN = 10000;
  var TOP = K.def('p34-top', '<clipPath id="p34-top"><path d="M9 8h22c0 9-6 14-9.4 19h-3.2C15 22 9 17 9 8z"/></clipPath>');
  var BOT = K.def('p34-bot', '<clipPath id="p34-bot"><path d="M18.4 43h3.2C25 48 31 53 31 62H9c0-9 6-14 9.4-19z"/></clipPath>');
  var GLASS = 'M9 8h22c0 9-6 14-9.4 19 0 2 0 4 0 6v4c0 2 0 4 0 6C25 48 31 53 31 62H9c0-9 6-14 9.4-19 0-2 0-4 0-6v-4c0-2 0-4 0-6C15 22 9 17 9 8z';

  function tallies(n) {
    var s = '', shown = Math.min(n, 15);
    for (var j = 0; j < shown; j++) {
      var g = Math.floor(j / 5), k = j % 5, x0 = 4 + g * 20;
      s += k < 4 ? '<path d="M' + (x0 + k * 3.6) + ' 3.5l' + (k % 2 ? .5 : -.4) + ' 13"/>' : '<path d="M' + (x0 - 2) + ' 14.5L' + (x0 + 13.6) + ' 5"/>';
    }
    return s;
  }

  LCBook.define('p34', {
    title: 'Quem conhece quem?',
    paper: 'art',
    html: function (d) {
      var src = d.book.art.parque.replace('parque-noite.jpg', 'p34-mesa.jpg'), Q = d.book.quiz, a = K.esc(d.couple.a), b = K.esc(d.couple.b), w = d.book.who;
      var lg = Math.max(String(d.couple.a || '').length, String(d.couple.b || '').length);
      var lc = lg > 11 ? ' x34-xl' : lg > 7 ? ' x34-lg' : '';   // nomes compridos: placar com letra menor
      return '' +
        K.art(src) +
        K.motes({ x: 0, y: 20, w: 28, h: 40, n: 10, z: 2 }) +   // poeira dançando na luz do abajur
        '<div class="x34-lamp" aria-hidden="true"></div>' +
        K.head({ eyebrow: 'O jogo ' + w.from.de + a + ' &amp; ' + w.to.de + b, title: 'Quem conhece quem?', cls: 'x34-head' }) +
        // caixa de cartões
        '<button class="x34-box k-in" style="--d:400ms" aria-label="Tirar um cartão da caixa">' +
          '<span class="x34-cards" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="x34-front"><span class="x34-lbl"><b>Quem conhece quem?</b><small>' + Q.length + ' perguntas · edição única</small></span>' +
          '<svg class="x34-hearts" viewBox="0 0 40 12" aria-hidden="true"><use href="#k-heart" x="8" y="1" width="10" height="10"/><use href="#k-heart" x="22" y="1" width="10" height="10"/></svg></span>' +
        '</button>' +
        K.hint('Tire um cartão da caixa', 2200).replace('k-hint', 'k-hint x34-hint') +
        // ampulheta
        '<button class="x34-glass k-in" style="--d:560ms" aria-label="Virar a ampulheta"><svg viewBox="0 0 40 70" aria-hidden="true">' +
          '<rect x="4" y="2" width="32" height="6" rx="2" fill="#8A5632"/><rect x="4" y="62" width="32" height="6" rx="2" fill="#704226"/>' +
          '<path d="' + GLASS + '" fill="rgba(255,250,240,.28)"/>' +
          '<g clip-path="' + TOP + '"><rect class="x34-st" x="8" y="9" width="24" height="18" fill="#E9B7A8"/></g>' +
          '<g clip-path="' + BOT + '"><rect class="x34-sb" x="8" y="43" width="24" height="19" fill="#E9B7A8"/></g>' +
          '<line class="x34-stream" x1="20" y1="27" x2="20" y2="60" stroke="#E9B7A8" stroke-width="1" stroke-dasharray="1.6 1.4"/>' +
          '<path d="' + GLASS + '" fill="none" stroke="rgba(255,250,240,.75)" stroke-width=".8"/>' +
          '<path d="M12 11c1 5 3 8 5 10" fill="none" stroke="rgba(255,255,255,.6)" stroke-width=".9" stroke-linecap="round"/>' +
          '<rect x="5.4" y="8" width="2.2" height="54" rx="1" fill="#9C6C40"/><rect x="32.4" y="8" width="2.2" height="54" rx="1" fill="#9C6C40"/>' +
        '</svg><span class="x34-time k-hand" aria-live="polite"></span></button>' +
        // caneca
        '<svg class="x34-mug k-in" style="--d:860ms" viewBox="0 0 40 44" aria-hidden="true"><path class="x34-steam" d="M14 10c-2-3 2-4 0-8M21 11c-2-3 2-4 0-8"/>' +
          '<ellipse cx="18" cy="41" rx="15" ry="2.4" fill="rgba(30,20,10,.35)"/><path d="M6 15h24v18a7 7 0 01-7 7H13a7 7 0 01-7-7z" fill="#F4E9DA"/><path d="M30 19h3a5 5 0 010 10h-3" fill="none" stroke="#F4E9DA" stroke-width="3"/>' +
          '<ellipse cx="18" cy="15" rx="12" ry="2.6" fill="#6B3A22"/><use href="#k-heart" x="13" y="22" width="10" height="10" style="color:#B5304F"/></svg>' +
        // placar de giz
        '<div class="x34-slate' + lc + ' k-in" style="--d:720ms"><p class="x34-sh">Placar</p>' +
          '<div class="x34-cols"><div class="x34-col" data-who="a"><b>' + a + ' <span class="x34-n">0</span></b><svg class="x34-tal" viewBox="0 0 64 18" aria-hidden="true"></svg></div>' +
          '<div class="x34-col" data-who="b"><b>' + b + ' <span class="x34-n">0</span></b><svg class="x34-tal" viewBox="0 0 64 18" aria-hidden="true"></svg></div></div>' +
          '<div class="x34-btns"><button data-pt="a" aria-label="Marcar um ponto para ' + a + '">+1 ' + a + '</button><button data-pt="ab" aria-label="Um ponto para cada um">um pra cada</button><button data-pt="b" aria-label="Marcar um ponto para ' + b + '">+1 ' + b + '</button></div>' +
        '</div>' +
        // o cartão
        '<div class="x34-card" aria-live="polite" aria-hidden="true">' +
          '<p class="x34-ck">Pergunta <span class="x34-cn">1</span> de ' + Q.length + '</p>' +
          '<p class="x34-q"></p>' +
          '<div class="x34-ans"><button data-a="0"></button><button data-a="1"></button><button data-a="2"></button></div>' +
          '<p class="x34-fb k-hand"></p>' +
          '<button class="x34-more">próximo cartão →</button>' +
        '</div>';
    },
    init: function (el, ctx) {
      if (ctx.reduced) el.classList.add('x34-red');
      var s = ctx.store.score || { a: 0, b: 0 };
      paintScore(el, s, null);
    },
    enter: function (el, ctx) {
      var d = ctx.d, Q = d.book.quiz, card = el.querySelector('.x34-card'), glass = el.querySelector('.x34-glass');
      var st = el.querySelector('.x34-st'), sb = el.querySelector('.x34-sb'), timeEl = el.querySelector('.x34-time');
      var run = null, flipping = false, answered = false, cur = -1;
      var score = ctx.store.score = ctx.store.score || { a: 0, b: 0 };
      function sand(p) { st.style.transform = 'scaleY(' + (1 - p).toFixed(3) + ')'; sb.style.transform = 'scaleY(' + p.toFixed(3) + ')'; }
      sand(1); glass.classList.remove('is-run');
      function flip() {
        if (flipping) return;
        flipping = true; if (run) { ctx.clear(run); run = null; }
        timeEl.textContent = ''; glass.classList.remove('is-run', 'is-flip'); void glass.offsetWidth; glass.classList.add('is-flip');
        ctx.sfx('whoosh');
        ctx.later(function () {
          glass.classList.remove('is-flip'); sand(0); flipping = false; glass.classList.add('is-run');
          var t0 = ctx.t;
          run = ctx.frame(function (dt, t) {
            var p = Math.min(1, (t - t0) / RUN); sand(p);
            if (p >= 1) { ctx.clear(run); run = null; glass.classList.remove('is-run'); timeEl.textContent = 'tempo!'; ctx.sfx('tap'); }
          });
        }, ctx.reduced ? 0 : 620);
      }
      function draw() {
        var n = ctx.store.q || 0; cur = n % Q.length; ctx.store.q = n + 1;
        var q = Q[cur];
        el.querySelector('.x34-cn').textContent = cur + 1;
        el.querySelector('.x34-q').textContent = q.q;
        var bs = card.querySelectorAll('.x34-ans button');
        for (var j = 0; j < bs.length; j++) { bs[j].textContent = q.a[j]; bs[j].className = ''; bs[j].disabled = false; bs[j].setAttribute('aria-label', 'Responder: ' + q.a[j]); }
        el.querySelector('.x34-fb').textContent = n >= Q.length && cur === 0 ? 'Rodada nova, mesmas perguntas. Valendo!' : '';
        answered = false;
        card.classList.remove('is-on', 'is-done'); void card.offsetWidth; card.classList.add('is-on'); card.setAttribute('aria-hidden', 'false');
        el.querySelector('.x34-box').classList.remove('is-pull'); void card.offsetWidth; el.querySelector('.x34-box').classList.add('is-pull');
        ctx.sfx('card');
        flip();
      }
      function answer(i) {
        if (answered || cur < 0) return; answered = true;
        var q = Q[cur], bs = card.querySelectorAll('.x34-ans button'), ok = i === q.right;
        for (var j = 0; j < bs.length; j++) { bs[j].disabled = true; if (j === q.right) bs[j].classList.add('is-right'); }
        if (!ok) bs[i].classList.add('is-wrong');
        if (run) { ctx.clear(run); run = null; glass.classList.remove('is-run'); }
        el.querySelector('.x34-fb').textContent = ok ? 'Isso! Ponto pra quem acertou.' : 'Quase! Era “' + q.a[q.right] + '”.';
        card.classList.add('is-done');
        ctx.sfx(ok ? 'success' : 'tap');
        if (ok) { var p = K.pos(bs[i], el); K.burst(el, p.cx, p.cy, { n: 10, spread: el.offsetWidth * .14, ctx: ctx }); }
      }
      function point(who) {
        if (who.indexOf('a') >= 0) score.a++;
        if (who.indexOf('b') >= 0) score.b++;
        paintScore(el, score, who);
        ctx.sfx('pencil');
      }
      ctx.on(el, 'click', function (e) {
        var t = e.target, b;
        if (t.closest('.x34-box') || t.closest('.x34-more')) { draw(); return; }
        if (t.closest('.x34-glass')) { flip(); return; }
        if ((b = t.closest('.x34-ans button'))) { answer(+b.getAttribute('data-a')); return; }
        if ((b = t.closest('[data-pt]'))) { point(b.getAttribute('data-pt')); return; }
        if (t.closest('.x34-card')) e.stopPropagation();
      });
    },
    leave: function (el) {
      var c = el.querySelector('.x34-card'); c.classList.remove('is-on', 'is-done'); c.setAttribute('aria-hidden', 'true');
      var g = el.querySelector('.x34-glass'); g.classList.remove('is-run', 'is-flip');
      el.querySelector('.x34-time').textContent = '';
      el.querySelector('.x34-st').style.transform = 'scaleY(0)'; el.querySelector('.x34-sb').style.transform = 'scaleY(1)';
      el.querySelector('.x34-box').classList.remove('is-pull');
    }
  });

  function paintScore(el, s, fresh) {
    ['a', 'b'].forEach(function (w) {
      var col = el.querySelector('.x34-col[data-who="' + w + '"]');
      col.querySelector('.x34-n').textContent = s[w];
      var svg = col.querySelector('.x34-tal');
      svg.innerHTML = tallies(s[w]);
      if (fresh && fresh.indexOf(w) >= 0 && s[w] <= 15) { var last = svg.lastElementChild; if (last) last.setAttribute('class', 'is-new'); }
    });
  }
})();
