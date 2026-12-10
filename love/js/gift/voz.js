(() => {
  'use strict';

  const directory = new URL('../../assets/audio/cupido/', document.currentScript.src);
  const synth = window.speechSynthesis;
  const audio = new Audio();
  audio.preload = 'none';

  function stop() {
    synth?.cancel();
    if (synth?.paused) synth.resume();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }

  function say(text, clip, onError) {
    stop();
    const voice = synth?.getVoices().find((entry) => entry.localService && /^pt[-_]BR$/i.test(entry.lang));
    if (voice && text) {
      const line = new SpeechSynthesisUtterance(text);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = 0.97;
      line.addEventListener('error', (event) => {
        if (event.error !== 'interrupted' && event.error !== 'canceled') playClip(clip, onError);
      });
      synth.speak(line);
    } else {
      playClip(clip, onError);
    }
  }

  function playClip(clip, onError) {
    if (!clip) return;
    audio.src = new URL(clip + '.mp3', directory).href;
    audio.play().catch((error) => {
      if (error.name !== 'AbortError') onError?.();
    });
  }

  function pause() {
    if (synth?.speaking) synth.pause();
    audio.pause();
  }

  function resume() {
    if (synth?.paused) synth.resume();
    if (audio.getAttribute('src')) audio.play().catch(() => {});
  }

  window.addEventListener('pagehide', stop);
  window.LCCupidoVoice = { say, stop, pause, resume };
})();
