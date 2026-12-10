/* Love Cupido · Nosso livro · efeitos sonoros
   Gravações reais (assets/sfx/*.mp3: páginas de livro grosso, capa dura, papel, sino, moeda...; origem e
   licença em scratchpad audio/sources.md). Nada é baixado antes do primeiro gesto do leitor; depois disso
   os arquivos são buscados e decodificados uma vez só. Tudo passa por uma barra (compressor suave + limitador),
   e cada toque sorteia uma variação (sem repetir a anterior) e mexe um pouco no tom e no volume.
   API (a mesma do substituto sintetizado):
     LCBookAudio.play(name, opts)   toca um efeito; nomes desconhecidos são ignorados sem erro
                                    opts: gain (0..3, 1), rate (0.25..4, 1), at (s, 0), n (riffle: quantas folhas)
     LCBookAudio.unlock()           primeiro gesto (botão "Abrir o livro"): cria o áudio e começa a baixar
     LCBookAudio.setEnabled(bool)   botão de som do rodapé (desligar corta o que estiver soando)
   Nomes do motor: flip (folha levanta), land (folha pousa), coverOpen, coverClose, riffle {n}, drawer (sumário),
   tick (tira de capítulos). Nomes para as páginas: ver BANK abaixo (e LCBookAudio.names).
   Movimento reduzido: sem sopros (whoosh). A música do site (MusicBox) fica a ~35% enquanto o livro está aberto. */
(function () {
  'use strict';
  var W = window, DOC = document;
  var DIR = (function () {
    var s = DOC.currentScript && DOC.currentScript.src;
    if (s && /\/js\/book\/audio\.js/.test(s)) return s.replace(/\/js\/book\/audio\.js.*$/, '/assets/sfx/');
    return '../assets/sfx/';
  })();
  /* name: [arquivos (variações), ganho base, variação de tom (fração)] */
  var BANK = {
    // motor do livro (gravações novas: book-*)
    flip: [['book-flip_1', 'book-flip_2', 'book-flip_3'], 1, 0.04],      // folha grossa levantando e varrendo
    land: [['book-land_1', 'book-land_2', 'book-land_3'], 0.9, 0.05],    // folha pousando (pat)
    coverOpen: [['book-open'], 1, 0.02],                                  // capa dura abrindo + tábua assentando
    coverClose: [['book-close_1', 'book-close_2'], 0.85, 0.02],         // capa dura fechando (tum)
    riffle: [['book-riffle'], 0.9, 0.03],                                 // folhear várias páginas
    drawer: [['book-drawer'], 1.1, 0.03],                                 // sumário deslizando
    tick: [['tick_1', 'tick_2', 'tick_3'], 0.55, 0.05],                  // tique pequeno (tira de capítulos, placas)
    // páginas
    tap: [['key_1', 'key_2', 'key_3'], 1, 0.05],
    click: [['click_1', 'click_2', 'click_3'], 0.8, 0.04],
    paper: [['book-paper', 'book-flip_3'], 0.9, 0.05],                    // cartão/polaroide virando
    pop: [['pop'], 0.9, 0.05],
    chime: [['chime'], 1.2, 0.01],
    bell: [['book-bell'], 0.9, 0.01],                                     // sino de navio (farol)
    sparkle: [['shimmer'], 0.75, 0.02],
    success: [['success'], 1.1, 0.01],
    whoosh: [['whoosh_1', 'whoosh_2'], 0.7, 0.04],
    scratch: [['book-scratch_1', 'book-scratch_2', 'book-scratch_3'], 0.8, 0.05], // raspadinha
    pencil: [['book-pencil_1', 'book-pencil_2', 'book-pencil_3'], 0.8, 0.05],     // lápis no papel
    seal: [['seal'], 1.9, 0.04],                                          // lacre de cera estalando
    lock: [['book-lock'], 0.9, 0.03],                                     // fecho / cadeado
    unfold: [['unfold'], 1.4, 0.03],
    shuffle: [['book-shuffle'], 1, 0.03],                                 // embaralhar cartas
    card: [['deal_1', 'deal_2', 'deal_3'], 1.6, 0.05],
    camera: [['shutter'], 1.7, 0.02],
    lantern: [['book-match'], 1, 0.03],                                   // fósforo acendendo
    coin: [['book-coin'], 1, 0.03],
    music: [['book-crank'], 1, 0.02],                                     // manivela da caixinha de música
    // mesmos nomes das histórias (arquivos já existentes)
    stamp: [['stamp_1', 'stamp_2'], 0.9, 0.03],
    envelope: [['envelope'], 1.8, 0.04],
    tear: [['tear'], 1.3, 0.04],
    photo: [['photo_1', 'photo_2'], 1.8, 0.05],
    deal: [['deal_1', 'deal_2', 'deal_3'], 1.6, 0.05],
    shutter: [['shutter'], 1.7, 0.02],
    shimmer: [['shimmer'], 0.75, 0.01],
    heart: [['heart'], 0.6, 0.015],
    thud: [['thud_1', 'thud_2'], 1.2, 0.04],
    slam: [['slam'], 1.1, 0.03],
    key: [['key_1', 'key_2', 'key_3'], 1.2, 0.06],
    tile: [['tile_1', 'tile_2'], 1.4, 0.05],
    ratchet: [['ratchet_1', 'ratchet_2', 'ratchet_3'], 0.7, 0.04],
    flap: [['flap_1', 'flap_2'], 1.4, 0.03],
    wrap: [['wrap'], 1.2, 0.03],
    box: [['box'], 1, 0.03],
    pin: [['pin'], 0.8, 0.05],
    punch: [['punch'], 1.1, 0.04],
    pagetear: [['pagetear'], 1, 0.04],
    page: [['book-flip_1', 'book-flip_2', 'book-flip_3'], 1, 0.04],
    needle: [['needle'], 1, 0.01],
    wrong: [['wrong'], 0.9, 0.03],
    projector: [['projector'], 0.7, 0.01],
    lanyard: [['lanyard'], 1.5, 0.03]
  };
  var ALIAS = { polaroid: 'photo', ticket: 'tear', musicbox: 'music', crank: 'music', match: 'lantern', bookOpen: 'coverOpen', bookClose: 'coverClose', beat: 'heart', sweep: 'flip', pat: 'land' };
  var NO_REDUCED = { whoosh: 1 };                                  // movimento reduzido: sem sopros
  var RMQ = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return (RMQ && RMQ.matches) || /[?&]reduced=1/.test(location.search); }
  var MUSIC_LEVEL = 0.35;

  var AC = null, BUS = null, BUF = {}, FAIL = {}, LOADING = false, PENDING = [], VOICES = [], LASTV = {}, LASTT = {};
  var on = true, gestured = false;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function now() { return (W.performance && performance.now) ? performance.now() : Date.now(); }
  function files() {
    var seen = {};
    Object.keys(BANK).forEach(function (k) { BANK[k][0].forEach(function (f) { seen[f] = 1; }); });
    return Object.keys(seen);
  }
  function audio() {
    if (AC || !gestured) return AC;
    try { AC = new (W.AudioContext || W.webkitAudioContext)(); } catch (e) { AC = null; }
    if (AC) load();
    return AC;
  }
  function wake() {
    var a = audio();
    if (a && a.state === 'suspended' && a.resume) { try { var p = a.resume(); if (p && p.catch) p.catch(function () { /* nada */ }); } catch (e) { /* nada */ } }
    return a;
  }
  function bus(a) {
    if (BUS) return BUS;
    var inG = a.createGain(), comp = a.createDynamicsCompressor(), out = a.createGain(), lim = a.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 2.2; comp.attack.value = 0.012; comp.release.value = 0.2;   // suave: deixa o ataque passar
    out.gain.value = 0.65;   // um pouco mais baixo (pedido do cliente)
    lim.threshold.value = -3.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;      // nada passa de ~-1 dBFS
    inG.connect(comp); comp.connect(out); out.connect(lim); lim.connect(a.destination);
    return (BUS = inG);
  }
  function decode(a, ab) {
    return new Promise(function (res, rej) { var p = a.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
  }
  /* início do som no buffer (o MP3 traz alguns ms de silêncio do codificador) */
  function lead(b) {
    var d = b.getChannelData(0), n = d.length, i = 0;
    while (i < n && Math.abs(d[i]) < 0.004) i++;
    return i >= n ? 0 : Math.max(0, i - Math.round(b.sampleRate * 0.0005)) / b.sampleRate;
  }
  function load() {
    if (LOADING || !AC || !W.fetch) return;
    LOADING = true;
    // os do motor primeiro: a primeira folha vira logo depois do gesto
    var first = ['book-open', 'book-flip_1', 'book-flip_2', 'book-flip_3', 'book-land_1', 'book-land_2', 'book-land_3', 'book-close_1', 'book-riffle'];
    var all = first.concat(files().filter(function (f) { return first.indexOf(f) < 0; }));
    all.forEach(function (f) {
      fetch(DIR + f + '.mp3').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(function (ab) { return decode(AC, ab); })
        .then(function (b) { BUF[f] = { b: b, off: lead(b) }; flush(); })
        .catch(function (e) { FAIL[f] = (e && e.message) || 'erro'; if (W.console && console.warn) console.warn('[livro] efeito sonoro não carregou:', f, FAIL[f]); });
    });
  }
  /* pedidos feitos enquanto os arquivos chegavam: tocam se ainda estiverem no tempo */
  function flush() {
    var t = now(), keep = [];
    PENDING.forEach(function (p) {
      if (t - p.t > 220) return;
      if (has(p.n)) voice(p.n, p.o); else keep.push(p);
    });
    PENDING = keep;
  }
  function has(name) { var fs = BANK[name][0]; for (var i = 0; i < fs.length; i++) if (BUF[fs[i]]) return true; return false; }
  function pick(name) {
    var fs = BANK[name][0], ok = [];
    for (var i = 0; i < fs.length; i++) if (BUF[fs[i]]) ok.push(i);
    if (!ok.length) return null;
    var k = ok[0];
    if (ok.length > 1) {
      var c = ok.filter(function (j) { return j !== LASTV[name]; });
      k = c[Math.floor(Math.random() * c.length)];
    }
    LASTV[name] = k;
    return BUF[fs[k]];
  }
  function voice(name, o) {
    var a = AC, e = BANK[name], buf = pick(name);
    if (!a || !buf) return;
    o = o || {};
    var g0 = o.gain != null ? clamp(+o.gain || 0, 0, 3) : 1;
    var r0 = o.rate != null ? clamp(+o.rate || 1, 0.25, 4) : 1;
    if (name === 'flip' && o.drag) { g0 *= 0.85; r0 *= 0.96; }      // folha puxada com o dedo: um pouco mais lenta
    var at = a.currentTime + (o.at > 0 ? +o.at : 0);
    var src = a.createBufferSource(), g = a.createGain();
    src.buffer = buf.b;
    src.playbackRate.value = r0 * (1 + (Math.random() * 2 - 1) * e[2]);
    var lv = e[1] * g0 * (0.9 + Math.random() * 0.2);
    g.gain.setValueAtTime(lv, at);
    src.connect(g); g.connect(bus(a));
    var v = { s: src, g: g, n: name };
    VOICES.push(v);
    src.onended = function () { var i = VOICES.indexOf(v); if (i >= 0) VOICES.splice(i, 1); try { g.disconnect(); } catch (er) { /* nada */ } };
    src.start(at, buf.off);
    // folhear: o som acompanha quantas folhas passam (130 ms entre elas + a última)
    if (name === 'riffle') {
      var n = clamp(Math.round(+o.n || 4), 1, 12), len = Math.min(buf.b.duration - buf.off, 0.13 * (n - 1) + 0.5);
      g.gain.setValueAtTime(lv, at + Math.max(0.05, len - 0.14));
      g.gain.linearRampToValueAtTime(0.0001, at + len);
      try { src.stop(at + len + 0.02); } catch (er) { /* nada */ }
    }
    // muitas vozes ao mesmo tempo (raspar, rabiscar): solta a mais antiga
    if (VOICES.length > 14) { var old = VOICES[0]; try { old.g.gain.setTargetAtTime(0, a.currentTime, 0.02); old.s.stop(a.currentTime + 0.08); } catch (er) { /* nada */ } }
  }
  function stopAll(ms) {
    if (!AC) return;
    var t = AC.currentTime, k = (ms || 80) / 3000;
    VOICES.slice().forEach(function (v) {
      try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, k); v.s.stop(t + (ms || 80) / 1000 + 0.05); } catch (e) { /* nada */ }
    });
    PENDING = [];
  }
  /* a música do site fica por baixo dos efeitos enquanto o livro está aberto */
  function duck() { try { if (W.MusicBox && typeof MusicBox.setLevel === 'function') MusicBox.setLevel(MUSIC_LEVEL, 700); } catch (e) { /* nada */ } }

  function play(name, o) {
    try {
      if (!on || typeof name !== 'string') return;
      if (!BANK[name] && ALIAS[name]) name = ALIAS[name];
      if (!BANK[name] || (NO_REDUCED[name] && reduced()) || DOC.hidden) return;
      var t = now();
      if (LASTT[name] && t - LASTT[name] < 35 && !(o && o.at)) return;   // o mesmo som duas vezes no mesmo instante
      LASTT[name] = t;
      var a = wake(); if (!a) return;
      if (has(name)) voice(name, o);
      else if (LOADING) PENDING.push({ n: name, o: o, t: t });
    } catch (e) { /* sem áudio */ }
  }
  function unlock() {
    gestured = true;
    // iPhone: com a chave de silencioso ligada o Safari cala o Web Audio; a sessão "playback" mantém o livro com som
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* nada */ }
    try { wake(); } catch (e) { /* nada */ }
    duck();
  }
  // qualquer primeiro toque/tecla também vale como gesto (laboratório, links diretos)
  ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) {
    DOC.addEventListener(ev, function first() { DOC.removeEventListener(ev, first, true); if (!gestured) unlock(); else wake(); }, true);
  });
  DOC.addEventListener('visibilitychange', function () { if (DOC.hidden) stopAll(60); });

  W.LCBookAudio = {
    play: play,
    unlock: unlock,
    setEnabled: function (v) { on = !!v; if (!on) stopAll(90); else if (gestured) duck(); },
    names: Object.keys(BANK).concat(Object.keys(ALIAS)),
    // diagnóstico (testes): quantos arquivos chegaram / falharam
    status: function () { return { files: files().length, loaded: Object.keys(BUF).length, failed: Object.keys(FAIL), ctx: AC ? AC.state : 'none', on: on }; }
  };
})();
