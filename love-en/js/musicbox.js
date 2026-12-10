/* Love Cupido — caixinha de música: toca assets/audio/musica.mp3 quando o arquivo existe;
   se não existir (ou não abrir), usa a melodia sintetizada (WebAudio), sem arquivos de áudio */
window.MusicBox = (() => {
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  // a música do presente (upload do editor, via LCStoriesData.song.src) quando houver; senão a caixinha de música
  const GIFT = window.LCStoriesData && window.LCStoriesData.song && window.LCStoriesData.song.src;
  const FILE = GIFT || new URL('../assets/audio/musica.mp3', SRC).href;

  let ctx, master, timer = null, playing = false, startAt = 0, step = 0, nextTime = 0;
  const listeners = new Set();
  const BPM = 84, BEAT = 60 / BPM, STEP = BEAT / 2; // colcheias
  // Melodia original (graus em Hz). 0 = pausa
  const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880 };
  const mel = [
    'E5','G5','C5','G5','D5','E5','G5','E5',  'C5','E5','A4','E5','B4','C5','E5','C5',
    'A4','C5','F4','C5','G4','A4','C5','A4',  'B4','D5','G4','D5','F5','E5','D5','B4',
    'E5','G5','C5','G5','A5','G5','E5','G5',  'F5','A5','D5','A5','G5','F5','E5','D5',
    'C5','E5','A4','E5','D5','C5','B4','D5',  'C5','G4','E4','G4','C5', 0 ,'C5', 0
  ].map(n => n ? N[n] : 0);
  const bass = ['C4','C4','A4','A4','F4','F4','G4','G4','C4','C4','D4','D4','A4','G4','C4','C4'].map(n => N[n] / 2);
  const LOOP = mel.length * STEP;
  let TOTAL = 182; // duração exibida (3:02); com o arquivo, vira a duração real

  // arquivo: null = ainda não sabemos, true = abriu, false = falhou (usa a melodia sintetizada)
  let audio = null, fileOK = null;
  let mode = null;            // 'file' | 'synth' — o que está (ou esteve) tocando
  let pausedAt = 0, uiTimer = null;
  // volume da música (0..1): a retrospectiva abre a música mais baixa, para os efeitos sonoros aparecerem por cima
  // BASE: volume normal do arquivo (o mp3 é masterizado bem alto); level: 1 = normal, a retrospectiva usa ~.33
  const BASE = .8;
  let level = 1, levelT = null;
  // iOS ignora audio.volume (fica sempre 1): lá o arquivo passa por um GainNode do WebAudio para o volume valer
  let fileGain = null;
  const volLocked = (() => { try { const t = new Audio(); t.volume = .5; return Math.abs(t.volume - .5) > .01; } catch (e) { return false; } })() || !!window.MusicBoxForceGraph;
  const routeFile = () => {
    if (fileGain || !volLocked || !audio) return;
    try {
      init();
      const src = ctx.createMediaElementSource(audio);
      fileGain = ctx.createGain(); fileGain.gain.value = BASE * level;
      src.connect(fileGain); fileGain.connect(ctx.destination);
    } catch (e) { fileGain = null; }
  };
  const applyLevel = () => {
    if (fileGain) { try { fileGain.gain.setTargetAtTime(BASE * level, ctx.currentTime, .03); } catch (e) { /* nada */ } }
    else if (audio) { try { audio.volume = BASE * level; } catch (e) { /* nada */ } }
    if (ctx && master && mode === 'synth' && playing) master.gain.setTargetAtTime(.9 * BASE * level, ctx.currentTime, .05);
  };
  const rampLevel = (to, ms) => {
    clearInterval(levelT);
    const from = level, n = Math.max(1, Math.round(ms / 30)); let i = 0;
    levelT = setInterval(() => { i++; level = from + (to - from) * Math.min(1, i / n); applyLevel(); if (i >= n) clearInterval(levelT); }, 30);
  };

  const init = () => {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    const delay = ctx.createDelay(); delay.delayTime.value = BEAT * .75;
    const fb = ctx.createGain(); fb.gain.value = .28;
    delay.connect(fb); fb.connect(delay);
    master.connect(lp); lp.connect(ctx.destination); lp.connect(delay); delay.connect(ctx.destination);
  };
  const bell = (f, t, vol = .18, len = 1.4) => {
    [[1, 'sine', vol], [2, 'sine', vol * .25], [3.01, 'triangle', vol * .08]].forEach(([m, type, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len / m);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + len);
    });
  };
  const schedule = () => {
    while (nextTime < ctx.currentTime + .25) {
      const i = step % mel.length;
      if (mel[i]) bell(mel[i], nextTime, .16, 1.6);
      if (i % 4 === 0) bell(bass[(i / 4) % bass.length], nextTime, .1, 2.6);
      nextTime += STEP; step++;
    }
  };
  const emit = () => listeners.forEach(fn => fn({ playing, elapsed: elapsed(), total: TOTAL }));
  const elapsed = () => {
    if (mode === 'file' && audio) return audio.currentTime;
    return playing ? ((ctx.currentTime - startAt) % TOTAL) : pausedAt;
  };

  const getAudio = () => {
    if (audio) return audio;
    audio = new Audio(FILE);
    audio.preload = 'auto';
    audio.volume = BASE * level;
    audio.addEventListener('loadedmetadata', () => {
      if (isFinite(audio.duration) && audio.duration > 0) TOTAL = audio.duration;
      fileOK = true; emit();
    });
    audio.addEventListener('error', fallback);
    audio.addEventListener('ended', () => {
      playing = false; pausedAt = 0; audio.currentTime = 0;
      clearInterval(uiTimer); emit();
    });
    return audio;
  };
  // o arquivo falhou: passa para a melodia sintetizada, do ponto em que estava
  function fallback() {
    fileOK = false;
    const wasPlaying = playing;
    if (mode === 'file' && audio) { pausedAt = audio.currentTime; try { audio.pause(); } catch (e) { /* nada */ } }
    playing = false; mode = null;
    clearInterval(uiTimer);
    if (wasPlaying) play(); else emit();
  }

  const play = () => {
    if (playing) return;
    if (fileOK !== false) {
      const a = getAudio();
      mode = 'file';
      playing = true;
      if (volLocked) { routeFile(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
      else a.volume = BASE * level;
      try { a.currentTime = pausedAt; } catch (e) { /* ainda sem metadados: ajusta ao abrir */ }
      clearInterval(uiTimer); uiTimer = setInterval(emit, 250);
      const p = a.play();
      if (p && p.catch) p.catch(() => { if (a.error || fileOK === false) fallback(); else { playing = false; clearInterval(uiTimer); emit(); } });
      emit();
      return;
    }
    // melodia sintetizada
    init(); ctx.resume();
    mode = 'synth';
    playing = true;
    startAt = ctx.currentTime - pausedAt;
    step = Math.floor((pausedAt % LOOP) / STEP); nextTime = ctx.currentTime + .05;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(.9 * BASE * level, ctx.currentTime, .3);
    timer = setInterval(schedule, 60); schedule();
    uiTimer = setInterval(emit, 250); emit();
  };
  const pause = () => {
    if (!playing) return;
    if (mode === 'file' && audio) {
      pausedAt = audio.currentTime; audio.pause(); playing = false;
      clearInterval(uiTimer); emit();
      return;
    }
    pausedAt = elapsed(); playing = false;
    master.gain.setTargetAtTime(0, ctx.currentTime, .15);
    clearInterval(timer); clearInterval(uiTimer); emit();
  };
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return {
    play, pause,
    // cria o AudioContext antes do clique (new AudioContext() custa de 20 a 500ms): quem chama faz isso no pointerdown,
    // e o play() do clique fica barato. Não toca nada: o contexto nasce mudo (master em 0) e o play() faz o resume().
    warm() { if (fileOK === false) init(); },
    toggle() { playing ? pause() : play(); },
    get playing() { return playing; },
    on(fn) { listeners.add(fn); fn({ playing, elapsed: elapsed(), total: TOTAL }); },
    seek(s) {
      s = Math.max(0, Math.min(TOTAL - 1, s));
      if (mode === 'file' && audio) { try { audio.currentTime = s; } catch (e) { /* nada */ } }
      else if (playing) { startAt = ctx.currentTime - s; step = Math.floor((s % LOOP) / STEP); nextTime = ctx.currentTime + .05; }
      pausedAt = s; emit();
    },
    fmt,
    // volume da música sem cortar: setLevel(0.4) abaixa suavemente; setLevel(1) volta ao normal
    setLevel(v, ms = 500) { rampLevel(Math.max(0, Math.min(1, +v || 0)), ms); },
    get level() { return level; },
    chime() { init(); ctx.resume(); const t = ctx.currentTime + .02; [N.C5, N.E5, N.G5, N.C5 * 2].forEach((f, i) => bell(f, t + i * .09, .12, 1.2)); master.gain.setTargetAtTime(.9, ctx.currentTime, .05); if (!playing) setTimeout(() => !playing && master.gain.setTargetAtTime(0, ctx.currentTime, .4), 1400); }
  };
})();
