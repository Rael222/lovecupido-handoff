/* Love Cupido · Retrospectiva em stories · s00 オープニング (edição japonesa)
   A "capa do disco" de ゆい & はると, como um LP japonês: vinil com a foto rolando até o centro, os kanji
   結 e 陽 pousando a pincel ao fundo, as duas fitas cruzadas, o 帯 (obi) vertical entrando pela direita
   com o título 「ふたりの二〇二六」 e, por último, o 印鑑 結・陽 carimbado no pé do obi.
   O splash da marca (selo, íris de sakura) é do player; tempos sempre a partir do início da tela,
   deslocados por --lcs-splash (900 ms) quando a tela abre sob o splash. */
(function () {
  'use strict';

  var COPY = {
    kicker: 'ふたりのアルバム　{yearK}',
    tapeA: ['{names}', 'ふたりの{year}', 'A面'],                                   // fita creme (grande), corre para a esquerda
    tapeB: ['{days}日リピート中', '{date}から', 'ふたりのサウンドトラック'],         // fita escura (pequena), corre para a direita
    intro: 'イヤホンをつけて、再生を。\nここから、ふたりのA面。',
    obiTag: '永久保存版',
    obiTitle: 'ふたりの{yearK}',
    obiMeta: '全三十六曲収録',
    photoAlt: 'レコードのラベルに、頬を寄せて笑うゆいとはるとの写真'
  };

  // reference speeds (cqw per second of marquee travel), measured on the reference at 390 px
  var SPEED_A = 22, SPEED_B = 16;

  var SRC = (document.currentScript && document.currentScript.src) || '';
  var ROOT = SRC ? new URL('../../', SRC).href : '';
  var PHOTO = ROOT + 'assets/stories/photos/p01-retrato.webp';
  try { if (ROOT) { var pre = new Image(); pre.decoding = 'async'; pre.src = PHOTO; } } catch (e) { /* sem pré-carga */ }

  var KD = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(s, v) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ''; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function kanjiYear(y) { return String(y).split('').map(function (c) { return KD[+c] || c; }).join(''); }

  // a five-petal sakura blossom (same petal as the kit's --wa-petal), used as the tapes' separator
  var PETAL = 'M10 23.5C3.2 19 .2 11.6 3.1 5.2 4.6 1.8 8 1.2 10 4.3 12 1.2 15.4 1.8 16.9 5.2 19.8 11.6 16.8 19 10 23.5Z';
  function blossom() {
    var p = '';
    for (var i = 0; i < 5; i++) p += '<path d="' + PETAL + '" transform="rotate(' + (i * 72) + ') translate(-10 -23.5) scale(1 .96)"/>';
    return '<svg class="s0-bl" viewBox="-25 -25 50 50" aria-hidden="true">' + p + '<circle r="3.4" class="s0-bl__c"/></svg>';
  }

  // one giant brush kanji: three ghost echoes (ink spreading) under the solid glyph
  function initial(ch, side) {
    var g = esc(ch);
    return '<span class="s0-ini s0-ini--' + side + (Array.from(String(ch)).length > 1 ? ' s0-ini--two' : '') + '">' +
      '<span class="s0-g s0-g--echo" style="--e:3">' + g + '</span>' +
      '<span class="s0-g s0-g--echo" style="--e:2">' + g + '</span>' +
      '<span class="s0-g s0-g--echo" style="--e:1">' + g + '</span>' +
      '<span class="s0-g s0-g--solid">' + g + '</span></span>';
  }
  // marquee track: two identical sequences, each with the phrase list repeated 3x (always wider than the 130cqw tape)
  function track(list) {
    var one = list.map(function (p) { return '<span class="s0-ph">' + esc(p) + '</span><span class="s0-sep">' + blossom() + '</span>'; }).join('');
    var seq = one + one + one;
    return '<div class="s0-mq"><div class="s0-seq">' + seq + '</div><div class="s0-seq" aria-hidden="true">' + seq + '</div></div>';
  }
  function kickerHTML(text) {
    return Array.from(text).map(function (ch, i) {
      return '<span class="s0-ch" style="--i:' + i + '">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>';
    }).join('');
  }

  LCStories.define('s00', {
    title: 'オープニング',
    duration: 6850,
    bg: '#C1272D', ink: '#FBF8F1', tone: 'light',
    band: '#5A1622', band2: '#F3ECDF',
    kitTone: 'red',
    controls: 'pause',

    html: function (d) {
      var c = d.couple || {}, n = d.n || {}, start = d.start instanceof Date ? d.start : new Date(2023, 2, 14);
      var kan = (c.kanji && c.kanji.length ? c.kanji : ['結', '陽']).slice(0, 2);
      var year = d.year || new Date().getFullYear();
      var v = {
        year: year,
        yearK: kanjiYear(year),
        names: c.names || 'ゆい & はると',
        days: (window.LCKit && LCKit.fmt) ? LCKit.fmt(n.days || 0) : (n.days || 0).toLocaleString('ja-JP'),
        date: start.getFullYear() + '.' + pad(start.getMonth() + 1) + '.' + pad(start.getDate())
      };
      var kick = fill(COPY.kicker, v);
      var tapeA = COPY.tapeA.map(function (s) { return fill(s, v); });
      var tapeB = COPY.tapeB.map(function (s) { return fill(s, v); });
      if (!(n.days >= 1)) tapeB[0] = 'はじまりの日をリピート中';      // started today: never "0日"
      var intro = fill(COPY.intro, v);
      var obiTitle = fill(COPY.obiTitle, v);
      // "全三十六曲収録": one track per active screen (chapters switched off in the editor are not on the record)
      var tracks = (d.activeStories && d.activeStories.length) || 36;
      var obiMeta = tracks === 36 ? COPY.obiMeta : '全' + ((window.LCKit && LCKit.kanjiNum) ? LCKit.kanjiNum(tracks) : tracks) + '曲収録';
      // label photo: the couple's photo in a buyer gift; the fixed demo photo otherwise
      var cas = (d.custom && d.photos && d.photos.casal) || null;
      var photo = cas && cas.src ? cas.src : PHOTO;
      var focus = cas && cas.focus ? ' style="object-position:' + esc(cas.focus) + '"' : '';
      var alt = d.custom ? ((c.a && c.b) ? 'レコードのラベルに、' + c.a + 'と' + c.b + 'の写真' : (cas && cas.alt) || 'レコードのラベルに、ふたりの写真') : COPY.photoAlt;
      var seal = window.LCKit && LCKit.hanko ? LCKit.hanko(kan, { size: 'calc(12.4 * var(--u))', cls: 's0-seal wa-stamp', rot: -5, solid: true, label: kan.join('・') + 'の印' }) : '';
      return '' +
        '<div class="s0-world" aria-hidden="true">' +
          '<div class="s0-wave"><i class="s0-wave__p wa-seigaiha wa-drift"></i></div>' +
          '<div class="s0-cam"><div class="s0-thump">' +
            '<div class="s0-plane s0-plane--back">' + initial(kan[0], 'a') + initial(kan[1], 'b') + '</div>' +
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
              '<div class="s0-tape s0-tape--a"><div class="s0-tape__body">' + track(tapeA) + '</div></div>' +
              '<div class="s0-tape s0-tape--b"><div class="s0-tape__body">' + track(tapeB) + '</div></div>' +
            '</div>' +
          '</div></div>' +
        '</div>' +
        // 帯 obi: outside the camera (it is "printed" on the case, never zooms)
        '<div class="s0-obi" aria-hidden="true"><div class="s0-obi__body"><i class="wa-washi"></i>' +
          '<span class="s0-obi__tag wa-tate">' + esc(COPY.obiTag) + '</span>' +
          '<span class="s0-obi__title wa-tate wa-tate-in">' + esc(obiTitle) + '</span>' +
          '<i class="s0-obi__rule"></i>' +
          '<span class="s0-obi__names wa-tate wa-tate-in">' + esc((c.a || 'ゆい') + '・' + (c.b || 'はると')) + '</span>' +
          '<span class="s0-obi__meta wa-tate">' + esc(obiMeta) + '</span>' +
        '</div>' + seal + '</div>' +
        // a few petals drift across the cover once it has settled (ambient life)
        (LCKit.petalsHTML ? '<div class="s0-petals" aria-hidden="true">' + LCKit.petalsHTML({ count: 9, seed: 26, size: [.6, 1.05], dur: [11, 17], opacity: [.55, .85], z: 2 }) + '</div>' : '') +
        '<p class="s0-kick" aria-label="' + esc(kick) + '"><span aria-hidden="true">' + kickerHTML(kick) + '</span></p>' +
        '<p class="s0-intro k-words" aria-label="' + esc(intro.replace(/\n/g, '')) + '">' + LCKit.wordsHTML(intro) + '</p>' +
        '<span class="lcs-sr">' + esc(alt) + '。' + esc(obiTitle) + '、' + esc(tapeA[0]) + '。</span>';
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
        [lead + 350, 'thud', 0.55],    // 結 lands
        [lead + 500, 'thud', 0.65],    // 陽 lands
        [lead + 1480, 'needle', 1],    // needle drop: the record lands (camera thump + rings), then a little crackle
        [lead + 2150, 'wrap', 0.5],    // the obi slides onto the case
        [lead + 4100, 'stamp', 0.9]    // 印鑑 pressed
      );
      cues.forEach(function (q) { ctx.later(function () { ctx.sfx(q[1], { gain: q[2] }); }, q[0]); });
    }
  });
})();
