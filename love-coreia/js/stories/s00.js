/* Love Cupido · Retrospectiva em stories · s00 Abertura
   A capa do disco de Bia & Léo. O splash da marca (selo, "love cupido", íris de corações) é do player;
   esta tela é o pôster que a íris revela: iniciais gigantes caindo com rastro, o vinil com a foto rolando
   até o centro, a batida do "play" (câmera, anéis, som), as duas fitas cruzadas e, por último, as palavras.
   Tempos: sempre a partir do início da tela; sob o splash tudo é deslocado por --lcs-splash (900 ms). */
(function () {
  'use strict';

  var COPY = {
    kicker: '{year} 연말결산',
    tapeA: ['{names}', '{year} 우리의 연말결산', 'A면'],                       // fita creme (grande), corre para a esquerda
    tapeB: ['{days}일째 반복 재생 중', '{date}부터', '우리 둘의 플레이리스트'],    // fita escura (pequena), corre para a direita
    intro: '이어폰 한쪽은 너한테 줄게.\n지금부터 우리 둘의 A면이야.',
    sticker: '오늘부터 1일',
    photoAlt: '레코드 라벨 속, 볼을 맞댄 {ab}'
  };
  var KR = function () { return (window.LCKit && LCKit.kr && LCKit.kr.svg) || {}; };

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
    title: '오프닝',
    duration: 6850,
    bg: '#C8283A', ink: '#F7F0E1', tone: 'light',
    band: '#5A1424', band2: '#F7F0E1',
    kitTone: 'red',
    controls: 'pause',

    html: function (d) {
      var c = d.couple || {}, n = d.n || {}, start = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      var a = c.a || '하린', b = c.b || '도윤';
      // 한글 이니셜: 이름의 첫 음절 (하 / 도)
      var ini = [Array.from(a)[0], Array.from(b)[0]];
      var josa = (window.LCKit && LCKit.kr && LCKit.kr.josa) || function (w, p) { return w + p.split('/')[0]; };
      var v = {
        year: d.year || new Date().getFullYear(),
        names: c.names || (a + ' & ' + b),
        days: (n.dDay || n.days || 1).toLocaleString('ko-KR'),
        date: d.fmt && d.fmt.full ? d.fmt.full(start) : start.getFullYear() + '.' + pad(start.getMonth() + 1) + '.' + pad(start.getDate()),
        a: a, b: b
      };
      var kick = fill(COPY.kicker, v);
      var tapeA = COPY.tapeA.map(function (s) { return fill(s, v); });
      var tapeB = COPY.tapeB.map(function (s) { return fill(s, v); });
      var intro = fill(COPY.intro, v);
      var alt = fill(COPY.photoAlt, { ab: josa(a, '과/와') + ' ' + b });
      // 라벨 사진: 구매자 선물이면 커플 사진 (focus 포함), 예시는 고정 사진
      var cas = (d.custom && d.photos && d.photos.casal) || null;
      var photo = cas && cas.src ? cas.src : PHOTO;
      var focus = cas && cas.focus ? ' style="object-position:' + esc(cas.focus) + '"' : '';
      var svg = KR();
      var stickers = '' +
        '<span class="s0-stk s0-stk--mg k-stk" style="--r:12deg"><span class="s0-idle">' + (svg.mugunghwa || '') + '</span></span>' +
        '<span class="s0-stk s0-stk--sp1">' + (svg.sparkle || '') + '</span>' +
        '<span class="s0-stk s0-stk--sp2">' + (svg.sparkle || '') + '</span>' +
        '<span class="s0-stk s0-stk--ht k-stk" style="--r:-14deg">' + (svg.heart || '') + '</span>' +
        '<span class="s0-stk s0-stk--tag k-stk k-stk--label" style="--r:-7deg">' + esc(COPY.sticker) + '</span>';
      return '' +
        '<div class="s0-world" aria-hidden="true">' +
          '<i class="s0-paper"></i><i class="s0-glow"></i>' +
          '<div class="s0-cam"><div class="s0-thump">' +
            '<div class="s0-plane s0-plane--back">' + initial(ini[0], 'a') + initial(ini[1], 'b') + '</div>' +
            '<div class="s0-plane s0-plane--mid">' +
              '<div class="s0-slot s0-slot--rings"><i class="s0-ring"></i><i class="s0-ring s0-ring--2"></i></div>' +
              '<div class="s0-slot"><div class="s0-pulse"><div class="s0-rollx">' +
                '<div class="s0-rollr"><div class="s0-disc">' +
                  '<i class="s0-dan"></i><span class="s0-label"><img class="s0-photo" src="' + esc(photo) + '"' + focus + ' alt="" decoding="async" draggable="false"><i class="s0-tint"></i></span>' +
                  '<i class="s0-spindle"></i>' +
                '</div></div>' +
                '<i class="s0-grooves"></i><i class="s0-sheen"></i><i class="s0-rim"></i>' +
              '</div></div>' +
              '<div class="s0-stks">' + stickers + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="s0-plane s0-plane--front">' +
              '<div class="s0-tape s0-tape--a"><div class="s0-tape__body k-shimmer" style="--sh-dur:4.2s;--sh-delay:2.6s">' + track(tapeA, '✦') + '</div></div>' +
              '<div class="s0-tape s0-tape--b"><div class="s0-tape__body">' + track(tapeB, '♥') + '</div></div>' +
            '</div>' +
          '</div></div>' +
        '</div>' +
        '<p class="s0-kick" aria-label="' + esc(kick) + '"><span aria-hidden="true">' + kickerHTML(kick) + '</span></p>' +
        '<p class="s0-intro k-words" aria-label="' + esc(intro.replace(/\n/g, ' ')) + '">' + LCKit.wordsHTML(intro) + '</p>' +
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
      // MOTION PASS: sparks fly off the record as the needle drops, then 무궁화 petals drift for the rest of the cover
      var kr = window.LCKit && LCKit.kr;
      if (kr && kr.burst) ctx.later(function () { kr.burst(el, { x: '50%', y: '46%', n: 22, kind: 'spark', spread: 50, colors: ['#F7F0E1', '#F2BE3C', '#F6B9CB', '#FFFFFF'], ctx: ctx }); }, lead + 1490);
      if (kr && kr.petals) ctx.later(function () { var w = el.querySelector('.s0-world'); if (w && ctx.current) kr.petals(w, { n: 12, kind: 'mg', seed: 314, size: [2.4, 4.2], dur: [7, 11] }); }, lead + 1700);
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
