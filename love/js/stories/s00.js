/* Love Cupido · Retrospectiva em stories · s00 Abertura
   A capa do disco de Bia & Léo. O splash da marca (selo, "love cupido", íris de corações) é do player;
   esta tela é o pôster que a íris revela: iniciais gigantes caindo com rastro, o vinil com a foto rolando
   até o centro, a batida do "play" (câmera, anéis, som), as duas fitas cruzadas e, por último, as palavras.
   Tempos: sempre a partir do início da tela; sob o splash tudo é deslocado por --lcs-splash (900 ms). */
(function () {
  'use strict';

  var COPY = {
    kicker: 'Retrospectiva {year}',
    tapeA: ['{names}', 'Retrospectiva {year}', 'Lado A'],                    // fita creme (grande), corre para a esquerda
    tapeB: ['{days} {dayWord} no repeat', 'desde {date}', 'a trilha de nós dois'],  // fita escura (pequena), corre para a direita
    intro: 'Põe o fone e aperta o play: este é o lado A de nós dois.',
    photoAlt: 'Bia e Léo de rosto colado no rótulo do disco'
  };

  // reference speeds (cqw per second of marquee travel), measured on the reference at 390 px
  var SPEED_A = 27.6, SPEED_B = 19.4;

  var SRC = (document.currentScript && document.currentScript.src) || '';
  var ROOT = SRC ? new URL('../../', SRC).href : '';
  var PHOTO = ROOT + 'assets/stories/photos/p01-retrato.webp';
  try { if (ROOT) { var pre = new Image(); pre.decoding = 'async'; pre.src = PHOTO; } } catch (e) { /* sem pré-carga */ }

  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(s, v) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ''; }); }
  function pad(n) { return String(n).padStart(2, '0'); }

  // one giant initial: three outlined echoes (trail) under the solid glyph
  function initial(ch, side) {
    var g = esc(ch);
    return '<span class="s0-ini s0-ini--' + side + '">' +
      '<span class="s0-g s0-g--echo" style="--e:3">' + g + '</span>' +
      '<span class="s0-g s0-g--echo" style="--e:2">' + g + '</span>' +
      '<span class="s0-g s0-g--echo" style="--e:1">' + g + '</span>' +
      '<span class="s0-g s0-g--solid">' + g + '</span></span>';
  }
  // marquee track: two identical sequences, each with the phrase list repeated 3x (always wider than the 130cqw tape)
  function track(list, sep) {
    var one = list.map(function (p) { return '<span class="s0-ph">' + esc(p) + '</span><span class="s0-sep">' + sep + '</span>'; }).join('');
    var seq = one + one + one;
    return '<div class="s0-mq"><div class="s0-seq">' + seq + '</div><div class="s0-seq" aria-hidden="true">' + seq + '</div></div>';
  }
  function kickerHTML(text) {
    return Array.from(text).map(function (ch, i) {
      return '<span class="s0-ch" style="--i:' + i + '">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>';
    }).join('');
  }

  LCStories.define('s00', {
    title: 'Abertura',
    duration: 6850,
    bg: '#D81F33', ink: '#FBF1E6', tone: 'light',
    band: '#5C0A22', band2: '#FFF3E4',
    kitTone: 'red',
    controls: 'pause',

    html: function (d) {
      var c = d.couple || {}, n = d.n || {}, start = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      var ini = c.initials || ['B', 'L'];
      // letras gigantes: sem acento (o agudo de um "Í" de 2/3 da tela subiria por cima da marca no topo)
      ini = ini.map(function (ch) { return String(ch).normalize('NFD').replace(/[\u0300-\u036f]/g, '') || ch; });
      var v = {
        year: d.year || new Date().getFullYear(),
        names: c.names || 'Bia & Léo',
        days: (n.days || 0).toLocaleString('pt-BR'),
        dayWord: (n.days || 0) === 1 ? 'dia' : 'dias',
        date: pad(start.getDate()) + '.' + pad(start.getMonth() + 1) + '.' + start.getFullYear()
      };
      var kick = fill(COPY.kicker, v);
      var tapeA = COPY.tapeA.map(function (s) { return fill(s, v); });
      var tapeB = COPY.tapeB.map(function (s) { return fill(s, v); });
      if (!(n.days >= 1)) tapeB[0] = 'o dia 1 no repeat';      // começou hoje: nada de "0 dias"
      // foto do rótulo: a do casal no presente de cliente; a fixa do exemplo no demo
      var cas = (d.custom && d.photos && d.photos.casal) || null;
      var photo = cas && cas.src ? cas.src : PHOTO;
      var focus = cas && cas.focus ? ' style="object-position:' + esc(cas.focus) + '"' : '';
      var alt = d.custom ? ((c.from && c.to) ? c.from + ' e ' + c.to + ' no rótulo do disco' : (cas && cas.alt) || 'O casal no rótulo do disco') : COPY.photoAlt;
      var intro = fill(COPY.intro, v);
      return '' +
        '<div class="s0-world" aria-hidden="true">' +
          '<div class="s0-cam"><div class="s0-thump">' +
            '<div class="s0-plane s0-plane--back">' + initial(ini[0], 'a') + initial(ini[1], 'b') + '</div>' +
            '<div class="s0-plane s0-plane--mid">' +
              '<div class="s0-slot s0-slot--rings"><i class="s0-ring"></i><i class="s0-ring s0-ring--2"></i></div>' +
              '<div class="s0-slot"><div class="s0-pulse"><div class="s0-rollx">' +
                '<div class="s0-rollr"><div class="s0-disc">' +
                  '<span class="s0-label"><img class="s0-photo" src="' + esc(photo) + '"' + focus + ' alt="" decoding="async" draggable="false"><i class="s0-tint"></i></span>' +
                  '<i class="s0-spindle"></i>' +
                '</div></div>' +
                '<i class="s0-grooves"></i><i class="s0-sheen"></i><i class="s0-rim"></i>' +
              '</div></div></div>' +
            '</div>' +
            '<div class="s0-plane s0-plane--front">' +
              '<div class="s0-tape s0-tape--a"><div class="s0-tape__body">' + track(tapeA, '✦') + '</div></div>' +
              '<div class="s0-tape s0-tape--b"><div class="s0-tape__body">' + track(tapeB, '♥') + '</div></div>' +
            '</div>' +
          '</div></div>' +
        '</div>' +
        '<p class="s0-kick" aria-label="' + esc(kick) + '"><span aria-hidden="true">' + kickerHTML(kick) + '</span></p>' +
        '<p class="s0-intro k-words" aria-label="' + esc(intro) + '">' + LCKit.wordsHTML(intro) + '</p>' +
        '<span class="lcs-sr">' + esc(alt) + '. ' + esc(tapeA.join(', ')) + '.</span>';
    },

    enter: function (el, ctx) {
      if (window.LCKit) LCKit.init(ctx, el);
      var lead = ctx.splash ? 900 : 0;

      // marquee speed: loop length measured with offsetWidth (layout px, immune to the tapes' scaleX(0) at t = 0)
      function speeds() {
        var cq = (ctx.stage && ctx.stage.clientWidth ? ctx.stage.clientWidth : el.clientWidth) / 100;
        [['.s0-tape--a', SPEED_A], ['.s0-tape--b', SPEED_B]].forEach(function (p) {
          var seq = el.querySelector(p[0] + ' .s0-seq'), mq = el.querySelector(p[0] + ' .s0-mq');
          if (!seq || !mq || !cq) return;
          var w = seq.offsetWidth / cq;                       // one sequence = the -50% loop distance, in cqw
          if (w > 0) mq.style.setProperty('--mq-dur', (w / p[1]).toFixed(2) + 's');
        });
      }
      speeds();
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(function () { if (ctx.current) speeds(); });

      // sound map (muted by the sound button; only after a user gesture)
      if (ctx.reduced) return;
      var cues = [];
      if (ctx.splash) cues.push([90, 'pop', 0.7], [490, 'heart', 0.9], [770, 'heart', 0.75]);   // the brand mark pops and beats twice
      cues.push(
        [lead + 350, 'thud', 0.8],     // B hits the floor
        [lead + 500, 'thud', 0.95],    // L hits the floor
        [lead + 1480, 'needle', 1]     // needle drop: the record lands (camera thump + rings), then a little crackle
      );
      cues.forEach(function (q) { ctx.later(function () { ctx.sfx(q[1], { gain: q[2] }); }, q[0]); });
    }
  });
})();
